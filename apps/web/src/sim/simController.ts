import {
  AvrSimulationRunner,
  compileArduinoSubsetToAvr,
  type AnalogVolts,
  type AvrRuntimeSnapshot,
} from '@lacor/sim-kernel';
import { audioEngine } from './audioEngine.js';

export interface SimLiveRef {
  running: boolean;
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
  cycles: 0,
  simTimeMs: 0,
  pins: { D13: false, D9: false },
  servoAngleD9: null,
};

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

  stop(): void {
    simLiveState.running = false;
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

  setSensorInputs(inputs: { distanceCm?: number; analogVolts?: AnalogVolts }): void {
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
