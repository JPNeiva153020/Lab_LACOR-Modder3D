import type { Job, Outcome, RunLang } from './engine.js';

/** Depois da primeira vez, nada que se treina aqui leva mais que isso. */
const LIMIT_MS = 8000;
/** A primeira vez ainda baixa a linguagem. */
const FIRST_MS = 40_000;

let worker: Worker | null = null;
let ready: Promise<void> = Promise.resolve();
const warm = new Set<RunLang>();
let queue: Promise<unknown> = Promise.resolve();

function open(): Worker {
  if (worker) return worker;
  const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  ready = new Promise((resolve, reject) => {
    w.addEventListener('message', () => resolve(), { once: true });
    w.addEventListener('error', () => reject(new Error('load')), { once: true });
  });
  ready.catch(() => undefined);
  return (worker = w);
}
function kill(): void {
  worker?.terminate();
  worker = null;
  warm.clear();
}

async function once(job: Job): Promise<Outcome> {
  const w = open();
  try {
    await ready;
  } catch {
    kill();
    return { output: '', error: { message: 'Não foi possível carregar a linguagem. Confira a internet e tente de novo.' } };
  }
  return new Promise((resolve) => {
    const timer = setTimeout(
      () => {
        kill();
        resolve({ output: '', error: { message: 'O programa passou do tempo e foi parado. Confira se algum laço nunca termina.' } });
      },
      warm.has(job.lang) ? LIMIT_MS : FIRST_MS,
    );
    w.addEventListener(
      'message',
      (e: MessageEvent<{ outcome: Outcome }>) => {
        clearTimeout(timer);
        warm.add(job.lang);
        resolve(e.data.outcome);
      },
      { once: true },
    );
    w.postMessage(job);
  });
}

/** Roda fora da página: um laço sem fim nunca trava a tela. */
export function runCode(job: Job): Promise<Outcome> {
  const next = queue.then(() => once(job));
  queue = next.catch(() => undefined);
  return next;
}
