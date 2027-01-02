import {
  AvrSimulationRunner,
  compileArduinoSubsetToAvr,
  type AvrRuntimeSnapshot,
  type BenchDevice,
  type DeviceView,
  type PinTrace,
  type SketchDebugInfo,
  type SensorInputs,
} from '@lacor/sim-kernel';
import { audioEngine } from './audioEngine.js';

export interface SimLiveRef {
  running: boolean;
  /** Parado no meio do código, no passo a passo: a bancada continua mostrando os pinos. */
  stepping: boolean;
  cycles: number;
  simTimeMs: number;
  pins: Record<string, boolean>;
  servoAngleD9: number | null;
  /** Fração do tempo em nível alto, por pino: é o brilho do LED e a força do motor. */
  duty: Record<string, number>;
  servos: Record<string, number>;
  /** Saídas das peças que o código comanda por protocolo. */
  devices: Readonly<Record<string, number>>;
}

/**
 * High-frequency mutable state read directly by Three.js at 60 FPS without React re-renders.
 */
export const simLiveState: SimLiveRef = {
  running: false,
  stepping: false,
  cycles: 0,
  simTimeMs: 0,
  pins: { D13: false, D9: false },
  servoAngleD9: null,
  duty: {},
  servos: {},
  devices: {},
};

/** Amostras analógicas guardadas por canal. */
const MAX_ANALOG = 3000;

/** Onde o código parou no passo a passo. */
export interface DebugStop {
  line: number;
  variables: Array<{ name: string; text: string; fixed: boolean }>;
}

/** Tempo simulado por quadro enquanto um comando demorado, como delay, não termina. */
const STEP_CYCLES_PER_FRAME = 1_600_000;

const formatValue = (value: number | string, type: string): string =>
  typeof value === 'string' ? value : type === 'bool' ? (value ? 'true' : 'false') : type === 'float' ? String(Number(value.toFixed(4))) : String(value);

type UiTickHandler = (snap: AvrRuntimeSnapshot, newLines: Array<{ tsMs: number; line: string }>) => void;

class SimController {
  private readonly runner = new AvrSimulationRunner();
  private rafId = 0;
  private serialBuffer = '';
  private pendingLines: Array<{ tsMs: number; line: string }> = [];
  private lastUiSync = 0;
  private lastFrameTime = 0;
  /** Última vez em que a Arena conduziu o relógio do código. */
  private lastExternalStep = -Infinity;
  private uiHandler: UiTickHandler | null = null;
  /** Leva à placa o que os chips da bancada estão fazendo. */
  private feeder: (() => void) | null = null;
  /** null quando o programa veio de um .hex: não há linhas para mostrar. */
  private debugInfo: SketchDebugInfo | null = null;
  private stepRafId = 0;
  private readonly analog = new Map<number, Array<[ms: number, volts: number]>>();

  /** Pinos do osciloscópio: D2 a D13 e A0 a A5. */
  watchPins(pins: string[]): void {
    this.runner.watchPins(pins.filter((p) => p.startsWith('D')));
    const channels = pins.filter((p) => p.startsWith('A')).map((p) => Number(p.slice(1)));
    for (const channel of this.analog.keys()) if (!channels.includes(channel)) this.analog.delete(channel);
    for (const channel of channels) if (!this.analog.has(channel)) this.analog.set(channel, []);
  }

  readTrace(pin: string, windowMs: number): PinTrace | null {
    return this.runner.readTrace(pin, windowMs);
  }

  readAnalog(pin: string): ReadonlyArray<[ms: number, volts: number]> {
    return this.analog.get(Number(pin.slice(1))) ?? [];
  }

  private sampleAnalog(ms: number): void {
    for (const [channel, samples] of this.analog) {
      // Código reiniciado: o relógio voltou
      if (samples.length > 0 && samples[samples.length - 1][0] > ms) samples.length = 0;
      samples.push([ms, this.runner.readAnalogVolts(channel)]);
      if (samples.length > MAX_ANALOG) samples.splice(0, MAX_ANALOG / 2);
    }
  }

  constructor() {
    this.runner.onSerialByte((byte) => {
      const ch = String.fromCharCode(byte);
      if (ch === '\n') {
        const line = this.serialBuffer.replace(/\r$/, '');
        this.serialBuffer = '';
        if (line.length > 0) {
          this.pendingLines.push({
            tsMs: Math.round(this.runner.getState().simTimeMs),
            line,
          });
        }
      } else if (ch !== '\r') {
        this.serialBuffer += ch;
      }
    });
    this.runner.onNote((line) => this.pendingLines.push({ tsMs: Math.round(this.runner.getState().simTimeMs), line: `[bancada] ${line}` }));
  }

  /** O que as telas, fitas e motores de passo mostram agora. */
  get deviceViews(): ReadonlyMap<string, DeviceView> {
    return this.runner.deviceState.views;
  }

  setDevices(list: BenchDevice[]): void {
    this.runner.setDevices(list);
  }

  setDeviceVolts(volts: Record<string, number>): void {
    this.runner.setDeviceVolts(volts);
  }

  setFeeder(feeder: () => void): void {
    this.feeder = feeder;
  }

  setUiHandler(handler: UiTickHandler): void {
    this.uiHandler = handler;
  }

  compileAndLoadSource(code: string):
    | { ok: true; byteLength: number; instructionCount: number; features: string[] }
    | { ok: false; error: string } {
    const res = compileArduinoSubsetToAvr(code);
    if (!res.ok) return res;
    this.serialBuffer = '';
    this.pendingLines = [];
    this.runner.loadWords(res.flashWords, res.debug.servos);
    this.debugInfo = res.debug;
    this.syncLiveFromRunner();
    return {
      ok: true,
      byteLength: res.byteLength,
      instructionCount: res.instructionCount,
      features: res.detectedFeatures,
    };
  }

  loadExternalHex(hexText: string): { ok: true; byteLength: number } | { ok: false; error: string } {
    try {
      this.serialBuffer = '';
      this.pendingLines = [];
      const byteLength = this.runner.loadIntelHex(hexText);
      this.debugInfo = null;
      this.syncLiveFromRunner();
      return { ok: true, byteLength };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Erro ao ler arquivo Intel HEX.',
      };
    }
  }

  start(): void {
    if (simLiveState.running) return;
    simLiveState.running = true;
    simLiveState.stepping = false;
    const t0 = performance.now();
    this.lastUiSync = t0;
    this.lastFrameTime = t0;

    const loop = (now: number) => {
      if (!simLiveState.running) return;
      // Delta-time real-time scaling (16 MHz = 16,000 cycles/ms), capped at 55ms/frame
      // Ensures 1:1 real-time Blink & Servo Sweep even in low-FPS headless capture
      const dtMs = Math.min(55, Math.max(8, now - this.lastFrameTime));
      this.lastFrameTime = now;
      const cycles = Math.round(dtMs * 16_000);
      // Quando a Arena conduz, o código avança junto com a física e não aqui.
      const driven = now - this.lastExternalStep < 250;
      const snap = driven ? this.runner.getState() : this.advance(cycles);

      if (now - this.lastUiSync >= 50 || this.pendingLines.length > 0) {
        this.lastUiSync = now;
        const lines = this.pendingLines.splice(0, this.pendingLines.length);
        this.uiHandler?.(snap, lines);
      }

      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  get canStep(): boolean {
    return this.debugInfo !== null;
  }

  /** Anda até o próximo comando do código e avisa onde parou. */
  stepStatement(onStop: (stop: DebugStop) => void): void {
    const info = this.debugInfo;
    if (!info) return;
    this.stop();
    simLiveState.stepping = true;
    const run = () => {
      this.stepRafId = 0;
      const { pc } = this.runner.stepToStatement(info.lines, STEP_CYCLES_PER_FRAME);
      this.uiHandler?.(this.syncLiveFromRunner(), this.pendingLines.splice(0));
      if (pc === null) {
        this.stepRafId = requestAnimationFrame(run);
        return;
      }
      onStop({
        line: info.lines.get(pc)!,
        variables: info.variables
          .filter((v) => v.from <= pc && pc < v.to)
          .map((v) => {
            const value = this.runner.readVariable(v);
            const text = Array.isArray(value)
              ? value.map((item) => formatValue(item, v.type)).join(', ')
              : formatValue(value, v.type);
            return { name: v.name, text, fixed: v.constant !== null };
          }),
      });
    };
    run();
  }

  stop(): void {
    simLiveState.running = false;
    simLiveState.stepping = false;
    cancelAnimationFrame(this.stepRafId);
    this.stepRafId = 0;
    audioEngine.setBuzzerActive(false);
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  setExternalPinInput(arduinoPin: number, high: boolean): void {
    this.runner.setExternalPinInput(arduinoPin, high);
    simLiveState.pins[`D${arduinoPin}`] = high;
  }

  /** Texto digitado no monitor serial, com Enter no fim. */
  sendSerial(text: string): void {
    this.runner.sendSerial(`${text}\n`);
  }

  /** Uma linha de uma peça que manda sempre, como a câmera. */
  offerSerial(text: string): void {
    this.runner.offerSerial(`${text}\n`);
  }

  setSensorInputs(inputs: SensorInputs): void {
    this.runner.setSensorInputs(inputs);
  }

  /** Avança o código junto com um passo de física da Arena. */
  step(dtSec: number): AvrRuntimeSnapshot {
    this.lastExternalStep = performance.now();
    return this.advance(Math.round(dtSec * 16_000_000));
  }

  private advance(cycles: number): AvrRuntimeSnapshot {
    this.feeder?.();
    const snap = this.runner.stepCycles(cycles);
    this.sampleAnalog(snap.simTimeMs);
    return this.show(snap);
  }

  private show(snap: AvrRuntimeSnapshot): AvrRuntimeSnapshot {
    const { outputs, servos } = this.runner.deviceState;
    simLiveState.cycles = snap.cycles;
    simLiveState.simTimeMs = snap.simTimeMs;
    simLiveState.pins = snap.pins;
    simLiveState.servoAngleD9 = snap.servoAngleD9;
    simLiveState.duty = snap.duty;
    simLiveState.servos = { ...snap.servos, ...servos };
    simLiveState.devices = outputs;
    return snap;
  }

  reset(): AvrRuntimeSnapshot {
    this.stop();
    this.serialBuffer = '';
    this.pendingLines = [];
    this.runner.reset();
    return this.syncLiveFromRunner();
  }

  private syncLiveFromRunner(): AvrRuntimeSnapshot {
    return this.show(this.runner.getState());
  }
}

export const simController = new SimController();
