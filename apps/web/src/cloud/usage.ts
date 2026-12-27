import { create } from 'zustand';
import { useProjectStore } from '../project/useProjectStore.js';
import { useLabStore } from '../store/useLabStore.js';
import { useUiStore } from '../store/useUiStore.js';
import { cloudAvailable } from './config.js';
import { cloud, useCloudStore } from './useCloudStore.js';

const CHOICE_KEY = 'lacor_usage';
const VISITOR_KEY = 'lacor_usage_visitor';
const EVERY_MS = 60_000;
/** Aba aberta sem ninguém mexendo não conta como uso. */
const IDLE_MS = 3 * 60_000;

const AREAS = { electronics: 'eletronica', cad: 'cad', assembly: 'montagem', arena: 'arena', lego: 'lego' } as const;
type Area = (typeof AREAS)[keyof typeof AREAS] | 'inicio' | 'sumo';

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Sem armazenamento, vale até recarregar
  }
};

/** O que a pessoa decidiu sobre a contagem de uso; null enquanto não viu o aviso. */
export const useUsage = create<{ choice: 'yes' | 'no' | null; choose: (choice: 'yes' | 'no') => void }>((set) => ({
  choice: (['yes', 'no'] as const).find((c) => c === read(CHOICE_KEY)) ?? null,
  choose: (choice) => {
    write(CHOICE_KEY, choice);
    set({ choice });
  },
}));

/** Número sorteado que troca todo dia: não dá para seguir alguém sem conta de um dia para o outro. */
export function visitorOf(day: string): string {
  const [savedDay, saved] = (read(VISITOR_KEY) ?? '').split(' ');
  if (savedDay === day && saved) return saved;
  const id = crypto.randomUUID();
  write(VISITOR_KEY, `${day} ${id}`);
  return id;
}

export function currentArea(): Area {
  if (useUiStore.getState().duelOpen) return 'sumo';
  const { homeOpen, currentId } = useProjectStore.getState();
  return homeOpen || !currentId ? 'inicio' : AREAS[useLabStore.getState().workspaceTab];
}

function device(): 'computador' | 'tablet' | 'celular' {
  if (!matchMedia('(pointer: coarse)').matches) return 'computador';
  return Math.min(screen.width, screen.height) < 600 ? 'celular' : 'tablet';
}

/** Quem tem conta soube pela tela de aceite; sem conta, só depois do "Entendi". */
export const countsUse = (choice: 'yes' | 'no' | null, signedIn: boolean): boolean => choice === 'yes' || (choice === null && signedIn);

let started = false;
export function startUsage(): void {
  if (started || !cloudAvailable) return;
  started = true;
  let lastInput = Date.now();
  const touch = () => (lastInput = Date.now());
  for (const type of ['pointerdown', 'pointermove', 'keydown', 'wheel']) addEventListener(type, touch, { passive: true, capture: true });
  const beat = async () => {
    const signedIn = useCloudStore.getState().phase === 'ready';
    if (!countsUse(useUsage.getState().choice, signedIn)) return;
    if (document.visibilityState !== 'visible' || Date.now() - lastInput > IDLE_MS) return;
    const visitor = visitorOf(new Date().toDateString().replaceAll(' ', '-'));
    // Contagem que falha não atrapalha ninguém: tenta no próximo minuto
    await cloud().then((c) => c.recordUse(visitor, currentArea(), device())).catch(() => undefined);
  };
  setTimeout(() => void beat(), 10_000);
  setInterval(() => void beat(), EVERY_MS);
}
