import { sparseTimer } from './sparseTimer.js';
import {
  AVRADC,
  AVRClock,
  AVRIOPort,
  AVRTWI,
  AVRTimer,
  AVRUSART,
  CPU,
  PinState,
  adcConfig,
  avrInstruction,
  clockConfig,
  portBConfig,
  portCConfig,
  portDConfig,
  timer0Config,
  timer1Config,
  timer2Config,
  twiConfig,
  usart0Config,
} from 'avr8js';
import type { DebugVariable, ServoSlot } from './arduinoCompiler.js';
import { BenchDevices, type BenchDevice, type DeviceView, type HostIo } from './benchDevices.js';
import { HOST, HostBridge, heartWave } from './hostLibraries.js';
import { parseIntelHex } from './intelHex.js';

export const ATMEGA328P_FREQ_HZ = 16_000_000;

const DATA_GPIOR0 = 0x3e; // Live HC-SR04 Ultrasonic Distance (0..255 cm)
const DATA_GPIOR1 = 0x4a;
const DATA_GPIOR2 = 0x4b;

/** Tensões de A0..A5, em volts. Canais omitidos ficam como estão. */
export type AnalogVolts = Partial<Record<number, number>>;

/** HC-SR04 ligado a dois pinos do Arduino (14..19 = A0..A5). */
export interface SonarInput {
  trig: number;
  echo: number;
  distanceCm: number;
}

/** Nível fixo do fio, ou o pino do Arduino que manda nele. */
export type WireLevel = boolean | number;

/** TCS3200: transforma a cor em uma onda quadrada no pino OUT. */
export interface ColorInput {
  s0: WireLevel;
  s1: WireLevel;
  s2: WireLevel;
  s3: WireLevel;
  out: number;
  /** Quanto a superfície reflete de vermelho, verde e azul, de 0 a 1. */
  rgb: readonly [number, number, number];
}

/** O sensor de cor em funcionamento: o ritmo de agora e quando o OUT vira. */
interface ColorPulse extends ColorInput {
  high: boolean;
  hz: number;
  due: number;
  flip: (() => void) | null;
}

/** O que o código do aluno enxerga do lado de fora da placa. */
export interface SensorInputs {
  /** Vale para todos os sensores ultrassônicos. */
  distanceCm?: number;
  analogVolts?: AnalogVolts;
  /** Troca a lista de sensores ultrassônicos ligados. */
  sonars?: SonarInput[];
  /** Troca a lista de sensores de cor ligados. */
  colors?: ColorInput[];
  /** Muda só a cor vista, na ordem da lista. */
  colorValues?: Array<ColorInput['rgb'] | undefined>;
}

const CYCLES_PER_US = ATMEGA328P_FREQ_HZ / 1_000_000;
/** O sensor espera 10 µs em nível alto no TRIG; aceita um pouco menos. */
const SONAR_TRIGGER_US = 8;
/** Tempo dos 8 pulsos de 40 kHz e do circuito até o ECHO subir. */
const SONAR_BURST_US = 460;
const SONAR_US_PER_CM = 58.3;
const SONAR_MAX_CM = 400;
/** Sem eco, o ECHO fica alto por cerca de 38 ms. */
const SONAR_NO_ECHO_US = 38_000;
/** Saída do sensor de cor com o filtro cheio de luz e escala de 100%. */
const COLOR_FULL_HZ = 100_000;

/** Trecho do sinal de um pino digital: nível no começo e cada troca, em milissegundos simulados. */
export interface PinTrace {
  fromMs: number;
  toMs: number;
  startHigh: boolean;
  edges: Array<{ ms: number; high: boolean }>;
}

const TRACE_EDGES = 16_384;
const CYCLES_PER_MS = ATMEGA328P_FREQ_HZ / 1000;

/** Últimas trocas de nível de um pino, em memória fixa. */
class EdgeRing {
  private readonly cycles = new Float64Array(TRACE_EDGES);
  private readonly levels = new Uint8Array(TRACE_EDGES);
  private count = 0;

  push(cycle: number, high: boolean): void {
    this.cycles[this.count % TRACE_EDGES] = cycle;
    this.levels[this.count % TRACE_EDGES] = high ? 1 : 0;
    this.count++;
  }

  read(from: number, now: number, currentHigh: boolean): PinTrace {
    const edges: PinTrace['edges'] = [];
    const oldest = Math.max(0, this.count - TRACE_EDGES);
    let i = this.count - 1;
    for (; i >= oldest && this.cycles[i % TRACE_EDGES] >= from; i--) {
      edges.push({ ms: this.cycles[i % TRACE_EDGES] / CYCLES_PER_MS, high: this.levels[i % TRACE_EDGES] === 1 });
    }
    edges.reverse();
    // Sinal rápido demais para a memória: mostra só o trecho que restou
    const lost = i < oldest && oldest > 0 && edges.length > 0;
    return {
      fromMs: lost ? edges[0].ms : from / CYCLES_PER_MS,
      toMs: now / CYCLES_PER_MS,
      startHigh: edges.length > 0 ? !edges[0].high : currentHigh,
      edges,
    };
  }
}

export interface AvrRuntimeSnapshot {
  cycles: number;
  simTimeMs: number;
  pins: Record<string, boolean>;
  /** Fração do último passo em que o pino ficou em nível alto (0..1): é o PWM que o motor sente. */
  duty: Record<string, number>;
  servoAngleD9: number | null;
  /** Ângulo pedido a cada servo, pelo pino do Arduino. */
  servos: Record<string, number>;
}

/** Sensores que entregam uma onda: pino, o que o aluno escolhe e a tensão em cada instante. */
const WAVES: Record<string, { pin: string; attr: string; volts: (ms: number, value: number) => number }> = {
  'sensor.heart': { pin: 'S', attr: 'bpm', volts: (ms, bpm) => 2 + 1.5 * heartWave(ms, bpm) },
  // Rede de 60 Hz, com a onda em volta de 2,5 V
  'sensor.voltage.ac': { pin: 'OUT', attr: 'mainsV', volts: (ms, mains) => 2.5 + (2 * mains * Math.sin((ms / 1000) * 60 * 2 * Math.PI)) / 240 },
};

/** Laço de espera do delay: subi r26,1 · sbci r27,0 · brne volta. Cada volta leva 4 ciclos. */
const WAIT_LOOP = [0x50a1, 0x40b0, 0xf7e9] as const;
const WAIT_CYCLES = 4;
/** Esperas do analogRead e da Serial: leem o mesmo aviso até o relógio mudar o valor dele. */
const POLL_LOOPS = [
  { words: [0x9180, 0x007a, 0x7480, 0xf7e1], address: 0x7a, mask: 0x40, waitsWhile: 0x40, cycles: 5 },
  { words: [0x9120, 0x00c0, 0x7220, 0xf411, 0x940c], address: 0xc0, mask: 0x20, waitsWhile: 0, cycles: 7 },
] as const;

const UCSR0A = 0xc0;
const RX_COMPLETE = 0x80;
const SERIAL_QUEUE = 256;

export class AvrSimulationRunner {
  private readonly flashBytes = new Uint8Array(0x8000); // 32 KB ATmega328P Flash
  private readonly flashWords = new Uint16Array(this.flashBytes.buffer);
  private cpu: CPU;
  private portB!: AVRIOPort;
  private portC!: AVRIOPort;
  private portD!: AVRIOPort;
  private adc!: AVRADC;
  private usart!: AVRUSART;

  private readonly pins: Record<string, boolean> = {
    D2: false,
    D3: false,
    D4: false,
    D5: false,
    D6: false,
    D7: false,
    D8: false,
    D9: false,
    D10: false,
    D11: false,
    D12: false,
    D13: false,
    A0: false,
    A1: false,
    A2: false,
    A3: false,
    A4: false,
    A5: false,
  };

  private servoAngleD9: number | null = null;
  private servoSlots: ServoSlot[] = [];
  private distanceCm = 50;
  private sonars: Array<SonarInput & { highSince: number | null; busy: boolean }> = [];
  private colors: ColorPulse[] = [];
  private readonly analogVolts: number[] = [0, 0, 0, 0, 0, 0];
  private readonly highSince: Record<string, number> = {};
  private readonly highCycles: Record<string, number> = {};
  private duty: Record<string, number> = {};
  private readonly traces = new Map<string, EdgeRing>();
  /** Letras digitadas no monitor serial que a placa ainda não leu. */
  private serialQueue: number[] = [];
  private serialCallback: ((byte: number) => void) | null = null;
  private noteCallback: ((text: string) => void) | null = null;
  private readonly io: HostIo = {
    drive: (pin) => {
      const state = this.stateOf(pin);
      return state === PinState.High ? true : state === PinState.Low ? false : null;
    },
    read: (pin) => {
      // O registrador PIN só muda depois do aviso de troca; se a placa manda no pino, vale o que ela pôs
      const state = this.stateOf(pin);
      if (state === PinState.High || state === PinState.Low) return state === PinState.High;
      const [address, bit] = pin < 8 ? [0x29, pin] : pin < 14 ? [0x23, pin - 8] : [0x26, pin - 14];
      return (this.cpu.data[address] & (1 << bit)) !== 0;
    },
    set: (pin, high) => this.setExternalPinInput(pin, high),
    volts: (pin, volts) => {
      if (pin >= 14) this.setSensorInputs({ analogVolts: { [pin - 14]: volts } });
    },
    memory: () => this.cpu.data,
    timeMs: () => this.cpu.cycles / CYCLES_PER_MS,
    pin: (sketchPin) => sketchPin,
    note: (text) => this.noteCallback?.(text),
  };
  private waves: Array<{ channel: number; volts: (ms: number) => number }> = [];
  private flow: { pin: number; hz: number } | null = null;
  private readonly devices = new BenchDevices(this.io);
  private readonly host = new HostBridge(this.io, this.devices);

  constructor() {
    this.cpu = new CPU(this.flashWords);
    this.initPeripherals();
  }

  private initPeripherals(): void {
    this.cpu = new CPU(this.flashWords);
    new AVRClock(this.cpu, ATMEGA328P_FREQ_HZ, clockConfig);
    this.portB = new AVRIOPort(this.cpu, portBConfig);
    this.portC = new AVRIOPort(this.cpu, portCConfig);
    this.portD = new AVRIOPort(this.cpu, portDConfig);
    sparseTimer(this.cpu, new AVRTimer(this.cpu, timer0Config), timer0Config);
    sparseTimer(this.cpu, new AVRTimer(this.cpu, timer1Config), timer1Config);
    sparseTimer(this.cpu, new AVRTimer(this.cpu, timer2Config), timer2Config);
    this.adc = new AVRADC(this.cpu, adcConfig);
    this.analogVolts.forEach((volts, channel) => (this.adc.channelValues[channel] = volts));
    this.usart = new AVRUSART(this.cpu, usart0Config, ATMEGA328P_FREQ_HZ);

    this.host.reset();
    this.connectHost();
    this.connectWaves();
    if (this.flow) this.pulseFlow(false);

    this.portB.addListener(() => {
      for (let bit = 0; bit <= 5; bit++) {
        this.trackPin(`D${8 + bit}`, this.portB.pinState(bit) === PinState.High);
      }
      this.watchSonars();
      this.retuneColors();
      if (this.devices.active) this.devices.onPins();
    });

    this.portD.addListener(() => {
      for (let bit = 2; bit <= 7; bit++) {
        this.trackPin(`D${bit}`, this.portD.pinState(bit) === PinState.High);
      }
      this.watchSonars();
      this.retuneColors();
      if (this.devices.active) this.devices.onPins();
    });
    this.portC.addListener(() => {
      for (let bit = 0; bit <= 5; bit++) this.trackPin(`A${bit}`, this.portC.pinState(bit) === PinState.High);
      this.watchSonars();
      this.retuneColors();
      if (this.devices.active) this.devices.onPins();
    });
    for (const sonar of this.sonars) Object.assign(sonar, { highSince: null, busy: false });

    for (const color of this.colors) this.pulseColor(color);

    this.serialQueue = [];
    this.usart.onByteTransmit = (byte: number) => {
      this.serialCallback?.(byte);
    };

    for (const key of Object.keys(this.pins)) {
      this.pins[key] = false;
      this.highCycles[key] = 0;
      this.duty[key] = 0;
    }
    for (const key of this.traces.keys()) this.traces.set(key, new EdgeRing());
    this.servoAngleD9 = null;
    this.cpu.data[DATA_GPIOR0] = this.distanceCm;
    this.devices.onPins();
  }

  /** As chamadas das bibliotecas e o barramento I²C chegam às peças da bancada. */
  private connectHost(): void {
    const { cpu, host, devices } = this;
    cpu.writeHooks[HOST.op] = (op) => {
      host.call(op);
      return true;
    };
    cpu.writeHooks[HOST.char] = (code) => {
      host.char(code);
      return true;
    };
    cpu.writeHooks[HOST.out] = () => {
      host.flush();
    };
    const twi = new AVRTWI(cpu, twiConfig, ATMEGA328P_FREQ_HZ);
    let chip: ReturnType<BenchDevices['i2c']> = null;
    let sent: number[] = [];
    const close = () => {
      if (sent.length > 0) chip?.write(sent);
      sent = [];
    };
    twi.eventHandler = {
      start: () => {
        close();
        twi.completeStart();
      },
      stop: () => {
        close();
        twi.completeStop();
      },
      connectToSlave: (address) => {
        chip = devices.i2c(address);
        twi.completeConnect(chip !== null);
      },
      writeByte: (value) => {
        sent.push(value);
        twi.completeWrite(chip !== null);
      },
      readByte: () => twi.completeRead(chip?.read() ?? 0xff),
    };
  }

  /** Troca as peças da bancada que conversam por protocolo. */
  setDevices(list: BenchDevice[]): void {
    this.devices.set(list);
    this.waves = list.flatMap((d) => {
      const wave = WAVES[d.kind];
      const pin = wave && d.pins[wave.pin];
      return wave && pin !== undefined && pin >= 14 ? [{ channel: pin - 14, volts: (ms: number) => wave.volts(ms, Number(d.attrs[wave.attr])) }] : [];
    });
    const flow = list.find((d) => d.kind === 'sensor.flow' && d.pins.SIG !== undefined);
    const wasOff = this.flow === null;
    // YF-S201: 7,5 pulsos por segundo a cada litro por minuto
    this.flow = flow ? { pin: flow.pins.SIG, hz: 7.5 * Number(flow.attrs.litersMin ?? 0) } : null;
    if (wasOff && this.flow) this.pulseFlow(false);
  }

  private pulseFlow(high: boolean): void {
    const { flow } = this;
    if (!flow) return;
    if (flow.hz > 0) this.setExternalPinInput(flow.pin, high);
    this.cpu.addClockEvent(() => this.pulseFlow(flow.hz > 0 && !high), Math.round(flow.hz > 0 ? ATMEGA328P_FREQ_HZ / flow.hz / 2 : CYCLES_PER_MS * 20));
  }

  /** A tensão dessas peças muda o tempo todo: vale a do momento da leitura. */
  private connectWaves(): void {
    const { adc } = this;
    const read = adc.onADCRead;
    adc.onADCRead = (input) => {
      for (const { channel, volts } of this.waves) adc.channelValues[channel] = volts(this.cpu.cycles / CYCLES_PER_MS);
      read.call(adc, input);
    };
  }

  /** Tensão em cada entrada dessas peças: `id/PINO` → volts. */
  setDeviceVolts(volts: Record<string, number>): void {
    this.devices.inputs = volts;
    if (this.devices.active) this.devices.onPins();
  }

  /** O que essas peças mostram e põem nos fios. */
  get deviceState(): { views: ReadonlyMap<string, DeviceView>; outputs: Readonly<Record<string, number>>; servos: Readonly<Record<string, number>> } {
    return this.devices;
  }

  /** Recados das peças: fio que falta, mensagem que chegou ao celular. */
  onNote(cb: (text: string) => void): void {
    this.noteCallback = cb;
  }

  private trackPin(key: string, high: boolean): void {
    if (this.pins[key] === high) return;
    this.traces.get(key)?.push(this.cpu.cycles, high);
    if (high) this.highSince[key] = this.cpu.cycles;
    else this.highCycles[key] += this.cpu.cycles - this.highSince[key];
    this.pins[key] = high;
  }

  /** Um pulso no TRIG faz o ECHO ficar alto pelo tempo que o som leva para ir e voltar. */
  private watchSonars(): void {
    for (const sonar of this.sonars) {
      const high = this.readPin(sonar.trig);
      if (high) {
        sonar.highSince ??= this.cpu.cycles;
        continue;
      }
      const width = sonar.highSince === null ? 0 : this.cpu.cycles - sonar.highSince;
      sonar.highSince = null;
      if (sonar.busy || width < SONAR_TRIGGER_US * CYCLES_PER_US) continue;
      sonar.busy = true;
      const { cpu } = this;
      cpu.addClockEvent(() => {
        const inRange = sonar.distanceCm <= SONAR_MAX_CM;
        const us = inRange ? Math.max(2, sonar.distanceCm) * SONAR_US_PER_CM : SONAR_NO_ECHO_US;
        this.setExternalPinInput(sonar.echo, true);
        cpu.addClockEvent(() => {
          this.setExternalPinInput(sonar.echo, false);
          sonar.busy = false;
        }, Math.round(us * CYCLES_PER_US));
      }, SONAR_BURST_US * CYCLES_PER_US);
    }
  }

  /** Quantas vezes por segundo o OUT pisca com o filtro que S2 e S3 pedem agora. Zero é desligado. */
  private colorHz(color: ColorInput): number {
    const on = (wire: WireLevel) => (typeof wire === 'number' ? this.readPin(wire) : wire);
    const scale = on(color.s0) ? (on(color.s1) ? 1 : 0.2) : on(color.s1) ? 0.02 : 0;
    const [r, g, b] = color.rgb;
    const light = on(color.s2) ? (on(color.s3) ? g : r + g + b) : on(color.s3) ? b : r;
    return COLOR_FULL_HZ * scale * Math.max(0.01, light);
  }

  /** Inverte o OUT e marca a próxima inversão, no ritmo da cor escolhida por S2 e S3. */
  private pulseColor(color: ColorPulse): void {
    if (!this.colors.includes(color)) return;
    color.hz = this.colorHz(color);
    if (color.hz > 0) {
      color.high = !color.high;
      this.setExternalPinInput(color.out, color.high);
    }
    this.scheduleColor(color, color.hz > 0 ? ATMEGA328P_FREQ_HZ / color.hz / 2 : CYCLES_PER_US * 500);
  }

  private scheduleColor(color: ColorPulse, wait: number): void {
    color.due = this.cpu.cycles + wait;
    color.flip = this.cpu.addClockEvent(() => this.pulseColor(color), Math.round(wait));
  }

  /** Trocou o filtro no meio de um pulso: o que falta dele passa a correr no ritmo da cor nova. */
  private retuneColors(): void {
    for (const color of this.colors) {
      if (!color.flip || color.hz <= 0) continue;
      const hz = this.colorHz(color);
      if (hz <= 0 || hz === color.hz) continue;
      const left = Math.max(0, color.due - this.cpu.cycles) * (color.hz / hz);
      this.cpu.clearClockEvent(color.flip);
      color.hz = hz;
      this.scheduleColor(color, left);
    }
  }

  /** Escolhe os pinos digitais do osciloscópio. Os demais não gastam nada. */
  watchPins(keys: string[]): void {
    for (const key of this.traces.keys()) if (!keys.includes(key)) this.traces.delete(key);
    for (const key of keys) if (key in this.pins && !this.traces.has(key)) this.traces.set(key, new EdgeRing());
  }

  readTrace(key: string, windowMs: number): PinTrace | null {
    const { cycles } = this.cpu;
    return this.traces.get(key)?.read(Math.max(0, cycles - windowMs * CYCLES_PER_MS), cycles, this.pins[key]) ?? null;
  }

  readAnalogVolts(channel: number): number {
    return this.analogVolts[channel] ?? 0;
  }

  private stateOf(pin: number): PinState {
    const [port, bit] = pin < 8 ? [this.portD, pin] : pin < 14 ? [this.portB, pin - 8] : [this.portC, pin - 14];
    return port.pinState(bit);
  }

  private readPin(pin: number): boolean {
    return this.stateOf(pin) === PinState.High;
  }

  /** Manda texto para a placa, no ritmo da Serial. O que ela não ler a tempo espera na fila. */
  sendSerial(text: string): void {
    this.host.typed(text);
    for (const c of text.slice(0, SERIAL_QUEUE - this.serialQueue.length)) this.serialQueue.push(c.charCodeAt(0) & 0xff);
  }

  /** Como sendSerial, mas só se a placa já leu tudo: quem manda sempre, como a câmera, não acumula atraso. */
  offerSerial(text: string): void {
    if (this.serialQueue.length === 0) this.sendSerial(text);
  }

  /** A próxima letra só entra depois que o código leu a anterior. */
  private feedSerial(): void {
    if (this.usart.rxBusy || (this.cpu.data[UCSR0A] & RX_COMPLETE) !== 0) return;
    if (this.usart.writeByte(this.serialQueue[0])) this.serialQueue.shift();
  }

  onSerialByte(cb: (byte: number) => void): void {
    this.serialCallback = cb;
  }

  loadWords(words: Uint16Array, servos: ServoSlot[] = []): number {
    this.servoSlots = servos;
    this.flashBytes.fill(0);
    this.flashWords.set(words.subarray(0, this.flashWords.length));
    this.initPeripherals();
    return words.length * 2;
  }

  loadIntelHex(hex: string): number {
    this.servoSlots = [];
    this.flashBytes.fill(0);
    const bytes = parseIntelHex(hex, this.flashBytes);
    this.initPeripherals();
    return bytes;
  }

  reset(): void {
    this.initPeripherals();
  }

  setExternalPinInput(arduinoPin: number, high: boolean): void {
    if (arduinoPin >= 2 && arduinoPin <= 7) {
      this.portD.setPin(arduinoPin, high);
      this.trackPin(`D${arduinoPin}`, high);
    } else if (arduinoPin >= 8 && arduinoPin <= 13) {
      this.portB.setPin(arduinoPin - 8, high);
      this.trackPin(`D${arduinoPin}`, high);
    } else if (arduinoPin >= 14 && arduinoPin <= 19) {
      this.portC.setPin(arduinoPin - 14, high);
    }
  }

  setSensorInputs(inputs: SensorInputs): void {
    if (inputs.sonars) {
      this.sonars = inputs.sonars.map((s) => ({ ...s, highSince: null, busy: false }));
    }
    if (inputs.colors) {
      this.colors = inputs.colors.map((c) => ({ ...c, high: false, hz: 0, due: 0, flip: null }));
      for (const color of this.colors) this.pulseColor(color);
    }
    inputs.colorValues?.forEach((rgb, i) => {
      if (rgb && this.colors[i]) this.colors[i].rgb = rgb;
    });
    if (inputs.distanceCm !== undefined) {
      this.distanceCm = Math.max(0, Math.min(255, Math.round(inputs.distanceCm)));
      this.cpu.data[DATA_GPIOR0] = this.distanceCm;
      for (const sonar of this.sonars) sonar.distanceCm = inputs.distanceCm;
    }
    for (const [channel, volts] of Object.entries(inputs.analogVolts ?? {})) {
      const index = Number(channel);
      if (volts === undefined || !(index in this.analogVolts)) continue;
      this.analogVolts[index] = Math.max(0, Math.min(5, volts));
      this.adc.channelValues[index] = this.analogVolts[index];
    }
  }

  /**
   * Anda até o começo de um dos comandos. Para antes se gastar os ciclos: um delay longo
   * leva vários pedidos, para a tela não travar.
   */
  stepToStatement(statements: ReadonlyMap<number, number>, maxCycles: number): { pc: number | null } {
    let first = true;
    const reached = () => {
      if (first) {
        first = false;
        return false;
      }
      return statements.has(this.cpu.pc);
    };
    this.run(maxCycles, reached);
    return { pc: statements.has(this.cpu.pc) ? this.cpu.pc : null };
  }

  /** Valor de uma variável do código, lido da memória da placa. */
  readVariable({ address, type, length, stride, constant }: DebugVariable): number | string | Array<number | string> {
    if (constant !== null) return constant;
    const { dataView } = this.cpu;
    const text = (a: number, max: number) => {
      let out = '';
      for (let i = a; i < a + max && dataView.getUint8(i) !== 0; i++) out += String.fromCharCode(dataView.getUint8(i));
      return `"${out}"`;
    };
    if (type === 'char' && length !== null) return text(address, length);
    const at = (a: number) => {
      if (type === 'string') return text(a, stride);
      if (type === 'char') return `'${String.fromCharCode(dataView.getUint8(a))}'`;
      if (type === 'float') return dataView.getFloat32(a, true);
      if (type === 'long') return dataView.getInt32(a, true);
      if (type === 'ulong') return dataView.getUint32(a, true);
      return type === 'uint' ? dataView.getUint16(a, true) : dataView.getInt16(a, true);
    };
    return length === null ? at(address) : Array.from({ length }, (_, i) => at(address + i * stride));
  }

  stepCycles(cyclesToRun: number): AvrRuntimeSnapshot {
    this.run(cyclesToRun);
    return this.getState();
  }

  private run(cyclesToRun: number, stop?: () => boolean): void {
    const start = this.cpu.cycles;
    const target = start + cyclesToRun;
    for (const key of Object.keys(this.pins)) {
      this.highCycles[key] = 0;
      this.highSince[key] = start;
    }
    // tick() só faz algo com um evento de relógio vencido ou uma interrupção na fila; os dois
    // campos são privados no avr8js, e olhar daqui evita milhões de chamadas à toa por segundo
    const { cpu } = this;
    const queue = cpu as unknown as { nextClockEvent: { cycles: number } | null; nextInterrupt: number };
    const execute = avrInstruction;
    const code = this.flashWords;
    while (cpu.cycles < target && !stop?.()) {
      const word = code[cpu.pc];
      if ((word === 0x9180 || word === 0x9120) && queue.nextInterrupt < 0 && this.serialQueue.length === 0) {
        this.skipPoll(word === 0x9180 ? POLL_LOOPS[0] : POLL_LOOPS[1], Math.min(target, queue.nextClockEvent?.cycles ?? target));
      } else if (word === WAIT_LOOP[0] && code[cpu.pc + 1] === WAIT_LOOP[1] && code[cpu.pc + 2] === WAIT_LOOP[2] && queue.nextInterrupt < 0 && this.serialQueue.length === 0) {
        this.skipWait(Math.min(target, queue.nextClockEvent?.cycles ?? target));
      }
      execute(cpu);
      if (queue.nextInterrupt >= 0 || (queue.nextClockEvent !== null && queue.nextClockEvent.cycles <= cpu.cycles)) cpu.tick();
      if (this.serialQueue.length > 0) this.feedSerial();
    }
    const elapsed = Math.max(1, this.cpu.cycles - start);
    for (const [key, high] of Object.entries(this.pins)) {
      const cycles = this.highCycles[key] + (high ? this.cpu.cycles - this.highSince[key] : 0);
      this.duty[key] = cycles / elapsed;
    }

    // Read ATmega328P GPIOR1/GPIOR2 registers written alongside Timer1 OCR1AL for D9 Servo
    const slot = this.servoSlots.find((s) => s.pin === 9);
    if (slot) {
      if (this.cpu.data[slot.address + 1] === 0xa5) this.servoAngleD9 = this.cpu.data[slot.address];
    } else if (this.servoSlots.length === 0 && this.cpu.data[DATA_GPIOR2] === 0xa5) {
      this.servoAngleD9 = Math.max(0, Math.min(180, this.cpu.data[DATA_GPIOR1]));
    }
  }

  /** Dá de uma vez as voltas do delay em que nada acontece, sem passar do próximo evento do relógio. */
  private skipWait(limit: number): void {
    const { cpu } = this;
    const left = cpu.data[26] | (cpu.data[27] << 8);
    const turns = Math.min(left - 1, Math.floor((limit - cpu.cycles) / WAIT_CYCLES) - 1);
    if (turns <= 0) return;
    cpu.data[26] = (left - turns) & 0xff;
    cpu.data[27] = (left - turns) >> 8;
    cpu.cycles += turns * WAIT_CYCLES;
  }

  /** Dá de uma vez as voltas em que o aviso ainda não pode mudar. */
  private skipPoll({ words, address, mask, waitsWhile, cycles }: (typeof POLL_LOOPS)[number], limit: number): void {
    const { cpu, flashWords: code } = this;
    if (limit - cpu.cycles < 2 * cycles || (cpu.data[address] & mask) !== waitsWhile) return;
    for (let i = 1; i < words.length; i++) if (code[cpu.pc + i] !== words[i]) return;
    cpu.cycles += (Math.floor((limit - cpu.cycles) / cycles) - 1) * cycles;
  }

  private readServos(): Record<string, number> {
    const { data } = this.cpu;
    if (this.servoSlots.length === 0) return this.servoAngleD9 === null ? {} : { D9: this.servoAngleD9 };
    return Object.fromEntries(
      this.servoSlots.flatMap(({ pin, address }) => (data[address + 1] === 0xa5 ? [[pin >= 14 ? `A${pin - 14}` : `D${pin}`, data[address]]] : [])),
    );
  }

  getState(): AvrRuntimeSnapshot {
    return {
      cycles: this.cpu.cycles,
      simTimeMs: Number((this.cpu.cycles / (ATMEGA328P_FREQ_HZ / 1000)).toFixed(1)),
      pins: { ...this.pins },
      duty: { ...this.duty },
      servoAngleD9: this.servoAngleD9,
      servos: this.readServos(),
    };
  }
}
