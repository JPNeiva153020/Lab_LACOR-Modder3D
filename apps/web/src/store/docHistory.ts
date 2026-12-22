import type { StoreApi } from 'zustand';

export interface HistoryStatus {
  canUndo: boolean;
  canRedo: boolean;
}

export interface DocHistory {
  undo: () => void;
  redo: () => void;
  clear: () => void;
  /** Aplica mudanças automáticas (não feitas pelo usuário) sem criar passo de desfazer. */
  silent: (fn: () => void) => void;
}

interface Options<S, D extends object> {
  pick: (state: S) => D;
  restore: (doc: D) => void;
  onStatus: (status: HistoryStatus) => void;
  /** Mudanças em que só estes campos mudam não criam passo (ex.: trocar de modo). */
  ignoreAlone?: (keyof D)[];
  limit?: number;
  coalesceMs?: number;
  now?: () => number;
}

const isNumberArray = (v: unknown): v is number[] =>
  Array.isArray(v) && v.length <= 4 && v.every((n) => typeof n === 'number');

/**
 * Caminho do único valor contínuo (número, vetor ou texto) que mudou, ou null quando a
 * mudança é discreta. Permite juntar o arraste de um slider em um só passo.
 */
export function continuousChangePath(a: unknown, b: unknown, path = ''): string | null {
  if (typeof a === 'number' && typeof b === 'number') return path;
  if (typeof a === 'string' && typeof b === 'string') return path;
  if (isNumberArray(a) && isNumberArray(b) && a.length === b.length) return path;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return null;
  if (Array.isArray(a) !== Array.isArray(b)) return null;
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = Object.keys(left);
  if (keys.length !== Object.keys(right).length) return null;
  const changed = keys.filter((k) => !Object.is(left[k], right[k]));
  if (changed.length !== 1 || !(changed[0] in right)) return null;
  return continuousChangePath(left[changed[0]], right[changed[0]], `${path}/${changed[0]}`);
}

/**
 * Observa um store e guarda versões anteriores do documento. Os estados são imutáveis, então
 * a pilha guarda referências e não duplica malhas STL em memória.
 */
export function attachDocHistory<S, D extends object>(
  store: Pick<StoreApi<S>, 'getState' | 'subscribe'>,
  options: Options<S, D>,
): DocHistory {
  const { pick, restore, onStatus, ignoreAlone = [], limit = 100, coalesceMs = 500 } = options;
  const now = options.now ?? Date.now;
  let past: D[] = [];
  let future: D[] = [];
  let paused = false;
  let lastPath: string | null = null;
  let lastAt = 0;

  const emit = () => onStatus({ canUndo: past.length > 0, canRedo: future.length > 0 });
  const silent = (fn: () => void) => {
    const before = paused;
    paused = true;
    try {
      fn();
    } finally {
      paused = before;
    }
  };

  store.subscribe((state, prevState) => {
    if (paused) return;
    const before = pick(prevState);
    const after = pick(state);
    const changed = (Object.keys(after) as (keyof D)[]).filter(
      (k) => !Object.is(before[k], after[k]),
    );
    if (changed.every((k) => ignoreAlone.includes(k))) return;

    const path = continuousChangePath(before, after);
    const t = now();
    const merge =
      path !== null && path === lastPath && t - lastAt <= coalesceMs && past.length > 0;
    if (!merge) past = [...past, before].slice(-limit);
    future = [];
    lastPath = path;
    lastAt = t;
    emit();
  });

  const travel = (from: 'undo' | 'redo') => {
    const target = from === 'undo' ? past[past.length - 1] : future[0];
    if (!target) return;
    const current = pick(store.getState());
    if (from === 'undo') {
      past = past.slice(0, -1);
      future = [current, ...future];
    } else {
      future = future.slice(1);
      past = [...past, current];
    }
    lastPath = null;
    silent(() => restore(target));
    emit();
  };

  return {
    undo: () => travel('undo'),
    redo: () => travel('redo'),
    clear: () => {
      past = [];
      future = [];
      lastPath = null;
      emit();
    },
    silent,
  };
}
