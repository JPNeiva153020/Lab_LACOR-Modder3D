import {
  AvrSimulationRunner,
  compileArduinoSubsetToAvr,
  type AvrRuntimeSnapshot,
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
};

/** Onde o código parou no passo a passo. */
export interface DebugStop {
  line: number;
  variables: Array<{ name: string; text: string; fixed: boolean }>;
}

/** Tempo simulado por quadro enquanto um comando demorado, como delay, não termina. */
const STEP_CYCLES_PER_FRAME = 1_600_000;

const formatValue = (value: number, type: string): string =>
  type === 'bool' ? (value ? 'true' : 'false') : type === 'float' ? String(Number(value.toFixed(4))) : String(value);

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
  /** null quando o programa veio de um .hex: não há linhas para mostrar. */
  private debugInfo: SketchDebugInfo | null = null;
  private stepRafId = 0;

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
    this.runner.loadWords(res.flashWords);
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

  setSensorInputs(inputs: SensorInputs): void {
    this.runner.setSensorInputs(inputs);
  }

  /** Avança o código junto com um passo de física da Arena. */
  step(dtSec: number): AvrRuntimeSnapshot {
    this.lastExternalStep = performance.now();
    return this.advance(Math.round(dtSec * 16_000_000));
  }

  private advance(cycles: number): AvrRuntimeSnapshot {
    const snap = this.runner.stepCycles(cycles);
    simLiveState.cycles = snap.cycles;
    simLiveState.simTimeMs = snap.simTimeMs;
    simLiveState.pins = snap.pins;
    simLiveState.servoAngleD9 = snap.servoAngleD9;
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
    const snap = this.runner.getState();
    simLiveState.cycles = snap.cycles;
    simLiveState.simTimeMs = snap.simTimeMs;
    simLiveState.pins = snap.pins;
    simLiveState.servoAngleD9 = snap.servoAngleD9;
    return snap;
  }
}

export const simController = new SimController();
