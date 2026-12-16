import type { CadEvalResult, LaserExportResult } from '@lacor/cad-kernel';
import type {
  CadWorkerLaserPayload,
  CadWorkerPayload,
  CadWorkerRequest,
  CadWorkerResponse,
} from './cadWorker.js';

const WATCHDOG_TIMEOUT_MS = 4500;

class CadWorkerClient {
  private worker: Worker | null = null;
  private seq = 0;
  private pendingEval = new Map<
    number,
    { resolve: (res: CadEvalResult) => void; timer: ReturnType<typeof setTimeout> }
  >();
  private pendingLaser = new Map<
    number,
    { resolve: (res: LaserExportResult) => void; timer: ReturnType<typeof setTimeout> }
  >();

  private ensureWorker(): Worker {
    if (!this.worker) {
      this.worker = new Worker(new URL('./cadWorker.ts', import.meta.url), {
        type: 'module',
      });
      this.worker.onmessage = (ev: MessageEvent<CadWorkerResponse>) => {
        const msg = ev.data;
        if (msg.kind === 'laser') {
          const entry = this.pendingLaser.get(msg.seq);
          if (!entry) return;
          clearTimeout(entry.timer);
          this.pendingLaser.delete(msg.seq);
          entry.resolve(msg.result);
          return;
        }
        const entry = this.pendingEval.get(msg.seq);
        if (!entry) return;
        clearTimeout(entry.timer);
        this.pendingEval.delete(msg.seq);
        entry.resolve(msg.result);
      };
      this.worker.onerror = (err) => {
        this.rejectAll(`Erro interno no Web Worker CAD: ${err.message}`);
        this.resetWorker();
      };
    }
    return this.worker;
  }

  private resetWorker(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
  }

  private rejectAll(errorMsg: string): void {
    for (const [, entry] of this.pendingEval) {
      clearTimeout(entry.timer);
      entry.resolve({
        ok: false,
        parts: [],
        params: [],
        totalVolumeMm3: 0,
        totalSurfaceAreaMm2: 0,
        cadMassGrams: 0,
        electronicsMassGrams: 0,
        totalMassGrams: 0,
        centerOfMassMm: [0, 0, 0],
        bboxSizeMm: [0, 0, 0],
        watertight: false,
        evalMs: 0,
        error: errorMsg,
      });
    }
    this.pendingEval.clear();

    for (const [, entry] of this.pendingLaser) {
      clearTimeout(entry.timer);
      entry.resolve({
        ok: false,
        mode: 'auto_sheets',
        kerfMm: 0.15,
        sheets: [],
        totalWidthMm: 0,
        totalHeightMm: 0,
        dxfContent: '',
        svgContent: '',
        error: errorMsg,
      });
    }
    this.pendingLaser.clear();
  }

  evaluate(payload: CadWorkerPayload): Promise<CadEvalResult> {
    const seq = ++this.seq;
    const worker = this.ensureWorker();

    return new Promise<CadEvalResult>((resolve) => {
      const timer = setTimeout(() => {
        this.pendingEval.delete(seq);
        this.resetWorker();
        resolve({
          ok: false,
          parts: [],
          params: [],
          totalVolumeMm3: 0,
          totalSurfaceAreaMm2: 0,
          cadMassGrams: 0,
          electronicsMassGrams: 0,
          totalMassGrams: 0,
          centerOfMassMm: [0, 0, 0],
          bboxSizeMm: [0, 0, 0],
          watertight: false,
          evalMs: WATCHDOG_TIMEOUT_MS,
          error: `Execução interrompida por timeout de segurança (${WATCHDOG_TIMEOUT_MS} ms). Verifique loops infinitos no script Code-CAD.`,
        });
      }, WATCHDOG_TIMEOUT_MS);

      this.pendingEval.set(seq, { resolve, timer });
      worker.postMessage({ ...payload, seq } as CadWorkerRequest);
    });
  }

  exportLaser(payload: CadWorkerLaserPayload): Promise<LaserExportResult> {
    const seq = ++this.seq;
    const worker = this.ensureWorker();

    return new Promise<LaserExportResult>((resolve) => {
      const timer = setTimeout(() => {
        this.pendingLaser.delete(seq);
        this.resetWorker();
        resolve({
          ok: false,
          mode: payload.mode,
          kerfMm: payload.kerfMm,
          sheets: [],
          totalWidthMm: 0,
          totalHeightMm: 0,
          dxfContent: '',
          svgContent: '',
          error: `Timeout na exportação laser (${WATCHDOG_TIMEOUT_MS} ms).`,
        });
      }, WATCHDOG_TIMEOUT_MS);

      this.pendingLaser.set(seq, { resolve, timer });
      worker.postMessage({ ...payload, seq } as CadWorkerRequest);
    });
  }
}

export const cadWorkerClient = new CadWorkerClient();
