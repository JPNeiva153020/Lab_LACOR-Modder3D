import type { DuelRobot } from '@lacor/schema';
import type { MatchResult } from './training.js';

/** Memória e processador de computador de escola: no máximo três lutas ao mesmo tempo. */
const PARALLEL = 3;

export interface OffscreenMatch {
  mine: DuelRobot;
  rival: DuelRobot;
  seed: number;
}

/** Roda as lutas fora da tela e avisa a cada resultado. Parar o sinal encerra todas. */
export async function runMatches(
  matches: OffscreenMatch[],
  signal: AbortSignal,
  onResult: (index: number, result: MatchResult) => void,
  parallel = PARALLEL,
): Promise<void> {
  let next = 0;
  const lane = () =>
    new Promise<void>((resolve, reject) => {
      const worker = new Worker(new URL('./trainWorker.ts', import.meta.url), { type: 'module' });
      let current = -1;
      const finish = (end: () => void) => {
        worker.terminate();
        signal.removeEventListener('abort', stop);
        end();
      };
      const stop = () => finish(() => reject(signal.reason));
      const take = () => {
        current = next++;
        if (current >= matches.length) finish(resolve);
        else worker.postMessage(matches[current]);
      };
      worker.onmessage = ({ data }: MessageEvent<{ result?: MatchResult; error?: string }>) => {
        if (!data.result) return finish(() => reject(new Error(data.error)));
        onResult(current, data.result);
        take();
      };
      worker.onerror = () => finish(() => reject(new Error('O treino não abriu neste navegador. Recarregue a página e tente de novo.')));
      signal.addEventListener('abort', stop);
      if (signal.aborted) stop();
      else take();
    });
  const lanes = Math.min(parallel, matches.length, Math.max(1, (navigator.hardwareConcurrency || 2) - 1));
  await Promise.all(Array.from({ length: lanes }, lane));
}

/** Um robô contra vários, sempre com o mesmo sorteio. */
export const trainAll = (mine: DuelRobot, rivals: DuelRobot[], seed: number, signal: AbortSignal, onResult: (index: number, result: MatchResult) => void): Promise<void> =>
  runMatches(
    rivals.map((rival) => ({ mine, rival, seed })),
    signal,
    onResult,
  );
