/// <reference lib="webworker" />
import type { OffscreenMatch } from './trainAll.js';
import { trainMatch } from './training.js';

declare const self: DedicatedWorkerGlobalScope;

self.onmessage = async ({ data }: MessageEvent<OffscreenMatch>) => {
  try {
    self.postMessage({ result: await trainMatch(data.mine, data.rival, data.seed) });
  } catch (err) {
    self.postMessage({ error: err instanceof Error ? err.message : String(err) });
  }
};
