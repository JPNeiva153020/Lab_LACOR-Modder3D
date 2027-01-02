/** Uma peça da bancada que conversa com o código por um protocolo, e não por um nível fixo. */
export interface BenchDevice {
  id: string;
  /** Id da peça no catálogo. */
  kind: string;
  /** Pino da peça → pino do Arduino (14..19 = A0..A5) ligado nele. */
  pins: Record<string, number>;
  /** SDA e SCL chegam aos pinos de I²C da placa. */
  i2c: boolean;
  /** O que o aluno escolheu na peça. */
  attrs: Record<string, unknown>;
  /** Registrador em cascata: de qual peça vem o dado. */
  from?: string;
}

/** Um desenho de tela, com as cores já em CSS. */
export type ScreenOp =
  | { op: 'fill'; color: string }
  | { op: 'text'; x: number; y: number; size: number; color: string; text: string }
  | { op: 'line'; x: number; y: number; x2: number; y2: number; color: string }
  | { op: 'rect' | 'box'; x: number; y: number; w: number; h: number; color: string }
  | { op: 'circle' | 'disc'; x: number; y: number; r: number; color: string };

/** O que a peça mostra. `rev` muda quando o desenho precisa ser refeito. */
export type DeviceView = { rev: number } & (
  | { kind: 'text'; rows: string[]; light: boolean }
  | { kind: 'pixels'; colors: number[] }
  | { kind: 'screen'; w: number; h: number; ops: ScreenOp[] }
  | { kind: 'digits'; segments: number[] }
  | { kind: 'matrix'; rows: number[] }
  | { kind: 'angle'; deg: number }
);

export interface HostIo {
  /** Nível que a placa põe no pino; null quando o pino só lê. */
  drive: (pin: number) => boolean | null;
  /** Nível atual do pino. */
  read: (pin: number) => boolean;
  set: (pin: number, high: boolean) => void;
  volts: (pin: number, volts: number) => void;
  memory: () => Uint8Array;
  timeMs: () => number;
  /** Número do pino no código → pino do Arduino. */
  pin: (sketchPin: number) => number;
  note: (text: string) => void;
}

const num = (d: BenchDevice, key: string, fallback = 0): number => {
  const v = Number(d.attrs[key] ?? fallback);
  return Number.isFinite(v) ? v : fallback;
};
const rad = (deg: number) => (deg * Math.PI) / 180;
const word = (v: number): [number, number] => {
  const w = Math.max(-32768, Math.min(32767, Math.round(v))) & 0xffff;
  return [w >> 8, w & 0xff];
};
const bcd = (v: number) => (Math.floor(v / 10) << 4) | v % 10;

/** Aceleração em g, conforme a inclinação escolhida. */
export function gravity(d: BenchDevice): [number, number, number] {
  const x = Math.sin(rad(num(d, 'tiltXDeg')));
  const y = Math.sin(rad(num(d, 'tiltYDeg')));
  return [x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))];
}
/** Índices do teclado: linha e coluna de cada tecla. */
export const KEYPADS: Record<string, { rows: string[]; cols: string[] }> = {
  'input.keypad.4x4': { rows: ['R1', 'R2', 'R3', 'R4'], cols: ['C1', 'C2', 'C3', 'C4'] },
  'input.keypad.3x4': { rows: ['R1', 'R2', 'R3', 'R4'], cols: ['C1', 'C2', 'C3'] },
};
export const SURFACE_RGB: Record<string, [number, number, number]> = {
  branco: [0.95, 0.95, 0.95],
  preto: [0.08, 0.08, 0.08],
  verde: [0.12, 0.55, 0.22],
  vermelho: [0.7, 0.12, 0.1],
  azul: [0.1, 0.25, 0.65],
};

interface I2cChip {
  addresses: number[];
  write: (bytes: number[]) => void;
  read: () => number;
}

const STEP_DRIVERS = new Set(['driver.a4988', 'driver.tb6600']);
/** Chaves que escolhem um canal: cada parte liga o pino comum a um dos canais. */
export const MUXES: Record<string, { inhibit: string; sections: Array<{ common: string; selects: string[]; channels: string[] }> }> = {
  'ic.cd4051': { inhibit: 'INH', sections: [{ common: 'COM', selects: ['A', 'B', 'C'], channels: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `Y${i}`) }] },
  'ic.cd4052': { inhibit: 'INH', sections: ['X', 'Y'].map((s) => ({ common: `${s}COM`, selects: ['A', 'B'], channels: [0, 1, 2, 3].map((i) => `${s}${i}`) })) },
  'ic.cd4053': { inhibit: 'INH', sections: ['A', 'B', 'C'].map((s) => ({ common: `${s}COM`, selects: [s], channels: [`${s}X`, `${s}Y`] })) },
  'module.mux16': { inhibit: 'EN', sections: [{ common: 'SIG', selects: ['S0', 'S1', 'S2', 'S3'], channels: Array.from({ length: 16 }, (_, i) => `C${i}`) }] },
};
/** Peças que reagem a cada troca de pino. */
const PIN_LEVEL = (kind: string) => kind in KEYPADS || kind in MUXES || STEP_DRIVERS.has(kind) || ['ic.74hc595', 'ic.74hc165', 'actuator.stepper.28byj'].includes(kind);

interface ChipState {
  last: Record<string, boolean>;
  bits: number;
  deg: number;
}
/** Ordem das bobinas do 28BYJ-48 em meio passo. */
const COILS = [0b0001, 0b0011, 0b0010, 0b0110, 0b0100, 0b1100, 0b1000, 0b1001];

/** As peças da bancada vistas pelos pinos e pelo barramento I²C. */
export class BenchDevices {
  list: BenchDevice[] = [];
  /** Nível de cada saída das peças, de 0 a 1: `id/PINO`. */
  readonly outputs: Record<string, number> = {};
  /** Ângulo pedido por uma peça que comanda servos. */
  readonly servos: Record<string, number> = {};
  readonly views = new Map<string, DeviceView>();
  /** Tensão que chega a cada entrada das peças, vinda da bancada. */
  inputs: Record<string, number> = {};
  private watched: BenchDevice[] = [];
  private state = new Map<string, ChipState>();
  private chips = new Map<string, I2cChip>();
  private memories = new Map<string, Uint8Array>();
  private busy = false;
  private clockBase = Date.now();

  constructor(private readonly io: HostIo) {}

  set(list: BenchDevice[]): void {
    this.list = list;
    this.watched = list.filter((d) => PIN_LEVEL(d.kind)).sort((a, b) => Number(Boolean(a.from)) - Number(Boolean(b.from)));
    for (const id of this.views.keys()) if (!list.some((d) => d.id === id)) this.views.delete(id);
    for (const key of Object.keys(this.outputs)) if (!list.some((d) => key.startsWith(`${d.id}/`))) delete this.outputs[key];
    this.onPins();
  }

  get active(): boolean {
    return this.watched.length > 0;
  }

  reset(): void {
    this.state.clear();
    this.chips.clear();
    this.views.clear();
    for (const key of Object.keys(this.outputs)) delete this.outputs[key];
    for (const key of Object.keys(this.servos)) delete this.servos[key];
    this.clockBase = Date.now();
  }

  device(id: string): BenchDevice | undefined {
    return this.list.find((d) => d.id === id);
  }

  show(id: string, view: DeviceView extends infer V ? (V extends DeviceView ? Omit<V, 'rev'> : never) : never): void {
    this.views.set(id, { ...view, rev: (this.views.get(id)?.rev ?? 0) + 1 } as DeviceView);
  }

  volts(d: BenchDevice, pin: string): number {
    return this.inputs[`${d.id}/${pin}`] ?? 0;
  }

  now(): Date {
    return new Date(this.clockBase + this.io.timeMs());
  }

  // ---------- peças ligadas direto nos pinos ----------

  private chipState(d: BenchDevice): ChipState {
    let s = this.state.get(d.id);
    if (!s) this.state.set(d.id, (s = { last: {}, bits: 0, deg: 0 }));
    return s;
  }

  /** Leva a cada peça a troca que acabou de acontecer. */
  onPins(): void {
    if (this.busy) return;
    this.busy = true;
    // Uma tecla muda uma coluna sem mudar a linha: duas passadas bastam
    for (const d of this.watched) this.react(d);
    this.busy = false;
  }

  private react(d: BenchDevice): void {
    const { io } = this;
    const s = this.chipState(d);
    /** Pino solto: vale o nível de repouso. */
    const level = (pin: string, loose: boolean) => (d.pins[pin] === undefined ? loose : io.read(d.pins[pin]));
    const rising = (pin: string) => {
      const now = level(pin, false);
      const before = s.last[pin] ?? false;
      s.last[pin] = now;
      return now && !before;
    };

    if (d.kind in KEYPADS) {
      const { rows, cols } = KEYPADS[d.kind];
      const wires = [...rows, ...cols];
      const pressed = rows.flatMap((r, i) => cols.flatMap((c, j) => (d.attrs[`key${i * cols.length + j + 1}`] ? [[r, c]] : [])));
      for (const pin of wires) {
        const target = d.pins[pin];
        if (target === undefined || io.drive(target) !== null) continue;
        const others = pressed.flatMap(([r, c]) => (r === pin ? [c] : c === pin ? [r] : []));
        const driven = others.map((o) => (d.pins[o] === undefined ? null : io.drive(d.pins[o]))).filter((v) => v !== null);
        io.set(target, driven.length > 0 ? driven.every(Boolean) : true);
      }
      return;
    }
    if (d.kind in MUXES) {
      const { inhibit, sections } = MUXES[d.kind];
      for (const { common, selects, channels } of sections) {
        const target = d.pins[common];
        if (target === undefined || io.drive(target) !== null) continue;
        const index = selects.reduce((sum, pin, i) => sum + (level(pin, false) ? 1 << i : 0), 0);
        const volts = level(inhibit, false) ? 0 : this.volts(d, channels[index]);
        io.volts(target, volts);
        io.set(target, volts > 2.5);
      }
      return;
    }
    if (d.kind === 'ic.74hc595') {
      const source = d.from ? this.state.get(d.from) : undefined;
      if (!level('SRCLR', true)) s.bits = 0;
      if (rising('SRCLK')) {
        // Em cascata, entra o bit que o vizinho acabou de empurrar para fora
        const bit = source ? (source.bits >> 8) & 1 : Number(level('SER', false));
        s.bits = ((s.bits << 1) | bit) & 0x1ff;
      }
      if (rising('RCLK')) s.deg = s.bits & 0xff;
      const on = !level('OE', false);
      for (let i = 0; i < 8; i++) this.outputs[`${d.id}/Q${'ABCDEFGH'[i]}`] = on ? (s.deg >> i) & 1 : Number.NaN;
      return;
    }
    if (d.kind === 'ic.74hc165') {
      if (!level('PL', true)) {
        s.bits = 0;
        for (let i = 0; i < 8; i++) if (this.volts(d, `D${i}`) > 2.5) s.bits |= 1 << i;
        s.last.CP = level('CP', false);
      } else if (rising('CP') && !level('CE', false)) s.bits = (s.bits << 1) & 0xff;
      if (d.pins.Q7 !== undefined) io.set(d.pins.Q7, (s.bits & 0x80) !== 0);
      return;
    }
    if (STEP_DRIVERS.has(d.kind)) {
      const [step, dir, off] = d.kind === 'driver.a4988' ? ['STEP', 'DIR', 'EN'] : ['PUL+', 'DIR+', 'ENA+'];
      if (rising(step) && !level(off, false)) {
        // MS1 a MS3 dividem o passo; soltos, passo inteiro
        const micro = d.kind === 'driver.a4988' ? { 1: 2, 2: 4, 3: 8, 7: 16 }[Number(level('MS1', false)) + 2 * Number(level('MS2', false)) + 4 * Number(level('MS3', false))] ?? 1 : 1;
        s.deg += (level(dir, false) ? 1 : -1) * (1.8 / micro);
        this.show(d.id, { kind: 'angle', deg: s.deg });
      }
      return;
    }
    if (d.kind === 'actuator.stepper.28byj') {
      const now = COILS.indexOf([1, 2, 3, 4].reduce((sum, n) => sum + (level(`IN${n}`, false) ? 1 << (n - 1) : 0), 0));
      if (now < 0) return;
      const before = s.bits - 1;
      s.bits = now + 1;
      if (before < 0 || before === now) return;
      const move = ((now - before + 12) % 8) - 4;
      if (Math.abs(move) > 2) return;
      // 4096 meios passos por volta
      s.deg += (move * 360) / 4096;
      this.show(d.id, { kind: 'angle', deg: s.deg });
    }
  }

  // ---------- I²C ----------

  /** Quem responde neste endereço do barramento. */
  i2c(address: number): I2cChip | null {
    for (const d of this.list) {
      if (!d.i2c) continue;
      let chip = this.chips.get(d.id);
      if (!chip) {
        const made = this.makeI2c(d.id, d.kind);
        if (!made) continue;
        this.chips.set(d.id, (chip = made));
      }
      if (chip.addresses.includes(address)) return chip;
    }
    return null;
  }

  private makeI2c(id: string, kind: string): I2cChip | null {
    const dev = () => this.device(id)!;
    /** Peça com registradores: o primeiro byte escrito escolhe o registrador, e cada leitura anda um. */
    const registers = (addresses: number[], read: (reg: number) => number, write?: (reg: number, value: number) => void): I2cChip => {
      let at = 0;
      return {
        addresses,
        write: ([reg, ...values]) => {
          if (reg === undefined) return;
          at = reg;
          for (const v of values) write?.(at++, v);
        },
        read: () => read(at++) & 0xff,
      };
    };
    /** Peça que responde sempre o mesmo pacote. */
    const packet = (addresses: number[], make: () => number[]): I2cChip => {
      let queue: number[] = [];
      return { addresses, write: () => (queue = []), read: () => { if (queue.length === 0) queue = make(); return queue.shift() ?? 0xff; } };
    };
    const regs = (base: number, bytes: () => number[], others: Record<number, number> = {}) => (reg: number) => others[reg] ?? bytes()[reg - base] ?? 0;

    switch (kind) {
      case 'sensor.imu.mpu6050':
      case 'sensor.imu.9dof':
        return registers([0x68], regs(0x3b, () => {
          const d = dev();
          return [...gravity(d).map((g) => g * 16384), ((num(d, 'tempC', 25) - 36.53) * 340), 0, 0, num(d, 'spinDps') * 131].flatMap(word);
        }, { 0x75: 0x68 }));
      case 'sensor.compass':
        return registers([0x1e], regs(3, () => {
          const a = rad(num(dev(), 'headingDeg'));
          return [300 * Math.cos(a), -400, -300 * Math.sin(a)].flatMap(word);
        }, { 9: 1, 10: 0x48, 11: 0x34, 12: 0x33 }));
      case 'module.rtc':
        return registers([0x68], (reg) => {
          const t = this.now();
          return [t.getSeconds(), t.getMinutes(), t.getHours(), t.getDay() + 1, t.getDate(), t.getMonth() + 1, t.getFullYear() % 100].map(bcd)[reg] ?? (reg === 0x11 ? 24 : 0);
        });
      case 'sensor.light.i2c':
        return packet([0x23], () => { const raw = Math.min(65535, Math.round(num(dev(), 'lux') * 1.2)); return [raw >> 8, raw & 0xff]; });
      case 'sensor.temp.ir':
        return registers([0x5a], (() => {
          let high: number | null = null;
          return (reg: number) => {
            if (high !== null) { const h = high; high = null; return h; }
            const raw = Math.round(((reg === 7 ? num(dev(), 'objectC') : num(dev(), 'tempC', 25)) + 273.15) * 50);
            high = raw >> 8;
            return raw & 0xff;
          };
        })());
      case 'sensor.power.i2c': {
        let at = 0;
        return packetBy([0x40], (b) => (at = b), () => {
          const [v, a] = [num(dev(), 'busV'), num(dev(), 'currentMa')];
          return word(at === 1 ? a * 10 : at === 2 ? Math.round(v / 0.004) << 3 : at === 4 ? a * 10 : at === 3 ? (v * a) / 2 : 0);
        });
      }
      case 'module.expander': {
        let latch = 0xff;
        const put = (v: number) => {
          latch = v & 0xff;
          // Nível alto é fraco: quem manda é o botão ligado no pino
          for (let i = 0; i < 8; i++) this.outputs[`${id}/P${i}`] = (latch >> i) & 1;
        };
        put(0xff);
        return { addresses: [0x20], write: (bytes) => bytes.forEach(put), read: () => this.expanderPins(dev(), 'P', latch) };
      }
      case 'ic.mcp23017': {
        const reg = new Uint8Array(0x16);
        reg[0] = reg[1] = 0xff;
        const sync = () => {
          for (const [port, letter] of ['A', 'B'].entries()) {
            for (let i = 0; i < 8; i++) this.outputs[`${id}/GP${letter}${i}`] = (reg[port] >> i) & 1 ? Number.NaN : (reg[0x14 + port] >> i) & 1;
          }
        };
        return registers([0x20], (r) => (r === 0x12 || r === 0x13 ? this.expanderPins(dev(), r === 0x12 ? 'GPA' : 'GPB', 0xff) : (reg[r] ?? 0)), (r, v) => {
          if (r >= 0x16) return;
          reg[r === 0x12 || r === 0x13 ? r + 2 : r] = v;
          sync();
        });
      }
      case 'module.dac': {
        const put = (v: number) => (this.outputs[`${id}/OUT`] = (v & 0xfff) / 4095);
        put(0);
        return { addresses: [0x60, 0x62], write: (b) => { if (b.length >= 3 && b[0] >= 0x40) put((b[1] << 4) | (b[2] >> 4)); else if (b.length >= 2) put(((b[0] & 15) << 8) | b[1]); }, read: () => 0 };
      }
      case 'module.adc': {
        let [at, mux] = [0, 4];
        return packetBy([0x48], (reg, rest) => { at = reg; if (reg === 1 && rest.length > 0) mux = (rest[0] >> 4) & 7; }, () =>
          at === 0 ? word((this.volts(dev(), `A${Math.max(0, mux - 4)}`) / 6.144) * 32768) : [0x85 | (mux << 4), 0x83]);
      }
      case 'ic.eeprom': {
        const memory = this.memories.get(id) ?? new Uint8Array(32768).fill(0xff);
        this.memories.set(id, memory);
        let at = 0;
        return {
          addresses: [0x50],
          write: (b) => { if (b.length < 2) return; at = ((b[0] << 8) | b[1]) & 0x7fff; for (const v of b.slice(2)) memory[at++ & 0x7fff] = v; },
          read: () => memory[at++ & 0x7fff],
        };
      }
      case 'sensor.sht31':
        return packet([0x44], () => {
          const t = Math.round(((num(dev(), 'tempC') + 45) / 175) * 65535);
          const h = Math.round((num(dev(), 'humidityPct') / 100) * 65535);
          return [t >> 8, t & 255, 0, h >> 8, h & 255, 0];
        });
    }
    // As demais respondem no endereço, para o código que procura peças no barramento
    const address = { 'display.lcd1602': 0x27, 'display.lcd2004': 0x27, 'display.oled.ssd1306': 0x3c, 'sensor.pressure.bmp280': 0x76, 'sensor.tof.vl53l0x': 0x29, 'sensor.color.tcs34725': 0x29, 'driver.pca9685': 0x40, 'sensor.heart.i2c': 0x57, 'sensor.touch.i2c': 0x5a, 'sensor.air.i2c': 0x77, 'module.nfc': 0x24, 'module.i2cmux': 0x70 }[kind];
    return address === undefined ? null : { addresses: [address], write: () => {}, read: () => 0xff };
  }

  /** Botões ligados em um expansor: lê o fio, e o pino solto fica alto. */
  expanderPins(d: BenchDevice, prefix: string, latch: number): number {
    let value = 0;
    for (let i = 0; i < 8; i++) {
      const volts = this.inputs[`${d.id}/${prefix}${i}`];
      if ((latch >> i) & 1 && (volts === undefined || volts > 2)) value |= 1 << i;
    }
    return value;
  }
}

/** Como um pacote, mas o que foi escrito antes decide a resposta. */
function packetBy(addresses: number[], choose: (reg: number, rest: number[]) => void, make: () => number[]): I2cChip {
  let queue: number[] = [];
  return {
    addresses,
    write: ([reg, ...rest]) => { queue = []; if (reg !== undefined) choose(reg, rest); },
    read: () => { if (queue.length === 0) queue = make(); return queue.shift() ?? 0xff; },
  };
}
