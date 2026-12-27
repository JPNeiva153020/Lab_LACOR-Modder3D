/// <reference lib="webworker" />
import type { DuelRobot } from '@lacor/schema';
import { trainMatch } from './training.js';

declare const self: DedicatedWorkerGlobalScope;

self.onmessage = async ({ data }: MessageEvent<{ mine: DuelRobot; rival: DuelRobot; seed: number }>) => {
  try {
    self.postMessage({ result: await trainMatch(data.mine, data.rival, data.seed) });
  } catch (err) {
    self.postMessage({ error: err instanceof Error ? err.message : String(err) });
  }
};
