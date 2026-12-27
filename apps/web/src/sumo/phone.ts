import { create } from 'zustand';
import type { DuelSide } from '@lacor/physics-arena';
import { cloudAvailable } from '../cloud/config.js';
import { cloud } from '../cloud/useCloudStore.js';

/**
 * Celular como controle. O celular e o computador se encontram num canal da nuvem com um código sorteado,
 * que só existe enquanto a tela do duelo está aberta. Por ele passam a posição da alavanca e o placar, nada mais.
 */
export const phoneAvailable = cloudAvailable;

/** Sem 0, O, 1, I e L, para poder ser digitado. */
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 10;
const LINK = new RegExp(`^#controle=([${LETTERS}]{${CODE_LENGTH}})-([ab])$`);

export function newPhoneCode(): string {
  // O resto da divisão favorece as primeiras letras: sorteia de novo os números de cima
  const out: string[] = [];
  while (out.length < CODE_LENGTH) {
    for (const n of crypto.getRandomValues(new Uint8Array(32))) if (n < LETTERS.length * 8 && out.length < CODE_LENGTH) out.push(LETTERS[n % LETTERS.length]);
  }
  return out.join('');
}
export const phoneLink = (code: string, side: DuelSide) => `${location.origin}${location.pathname}#controle=${code}-${side}`;
export function readPhoneLink(hash: string): { code: string; side: DuelSide } | null {
  const found = LINK.exec(hash);
  return found && { code: found[1], side: found[2] as DuelSide };
}
export const phoneTopic = (code: string) => `controle-${code}`;

export interface Stick {
  /** De -1 (ré, esquerda) a 1 (frente, direita). */
  forward: number;
  turn: number;
}
/** O celular repete a posição enquanto está ligado; calado por este tempo, o robô para. */
export const PHONE_BEAT_MS = 1000;
const SILENT_MS = 2500;
/** Oito posições para cada lado: a mão não sente a diferença e vão poucas mensagens. */
const STEPS = 8;
export const quantize = (v: number) => Math.round(Math.max(-1, Math.min(1, v)) * STEPS) / STEPS + 0;

/** O que chega de fora: só passa o que tem a forma certa. */
export function readStick(payload: unknown): (Stick & { side: DuelSide }) | null {
  if (typeof payload !== 'object' || payload === null) return null;
  const { side, f, t } = payload as Record<string, unknown>;
  if ((side !== 'a' && side !== 'b') || typeof f !== 'number' || typeof t !== 'number' || !Number.isFinite(f) || !Number.isFinite(t)) return null;
  return { side, forward: quantize(f), turn: quantize(t) };
}

/** O que o computador conta ao celular. */
export interface PhoneNews {
  names: Record<DuelSide, string>;
  a: number;
  b: number;
  text: string;
  /** Quem ganhou a última rodada, para o celular vibrar. */
  last: DuelSide | null;
}
export function readNews(payload: unknown): PhoneNews | null {
  const p = payload as Partial<PhoneNews> | null;
  if (typeof p !== 'object' || p === null || typeof p.names?.a !== 'string' || typeof p.names.b !== 'string') return null;
  if (typeof p.a !== 'number' || typeof p.b !== 'number' || typeof p.text !== 'string') return null;
  return { names: { a: p.names.a.slice(0, 80), b: p.names.b.slice(0, 80) }, a: p.a, b: p.b, text: p.text.slice(0, 160), last: p.last === 'a' || p.last === 'b' ? p.last : null };
}

interface PhoneState {
  code: string | null;
  status: 'off' | 'opening' | 'ready' | 'failed';
  /** Celulares que mandaram sinal há pouco. */
  on: Record<DuelSide, boolean>;
  open: () => void;
  close: () => void;
}

const sticks: Record<DuelSide, Stick & { at: number }> = { a: { forward: 0, turn: 0, at: -Infinity }, b: { forward: 0, turn: 0, at: -Infinity } };
let channel: { send: (event: string, payload: object) => void; close: () => void } | null = null;
let watch: ReturnType<typeof setInterval> | undefined;
let news: PhoneNews | null = null;

/** Posição da alavanca do celular; parada quando ele some. */
export function phoneStick(side: DuelSide): Stick {
  const s = sticks[side];
  return performance.now() - s.at < SILENT_MS ? s : { forward: 0, turn: 0 };
}

export function tellPhones(next: PhoneNews | null): void {
  news = next;
  if (next && channel) channel.send('news', next);
}

export const usePhone = create<PhoneState>((set, get) => {
  const refresh = () => {
    const now = performance.now();
    const on = { a: now - sticks.a.at < SILENT_MS, b: now - sticks.b.at < SILENT_MS };
    if (on.a !== get().on.a || on.b !== get().on.b) set({ on });
  };
  return {
    code: null,
    status: 'off',
    on: { a: false, b: false },
    open: () => {
      if (get().status === 'opening' || get().status === 'ready') return;
      const code = get().code ?? newPhoneCode();
      set({ code, status: 'opening' });
      channel?.close();
      channel = null;
      cloud()
        .then((api) => {
          if (get().code !== code) return;
          channel = api.live(
            phoneTopic(code),
            (event, payload) => {
              if (event !== 'stick') return;
              const stick = readStick(payload);
              if (!stick) return;
              const fresh = performance.now() - sticks[stick.side].at >= SILENT_MS;
              Object.assign(sticks[stick.side], { forward: stick.forward, turn: stick.turn, at: performance.now() });
              // Celular que acabou de entrar recebe o placar
              if (fresh && news) channel?.send('news', news);
              refresh();
            },
            (ok) => get().code === code && set({ status: ok ? 'ready' : 'failed' }),
          );
        })
        .catch(() => get().code === code && set({ status: 'failed' }));
      clearInterval(watch);
      watch = setInterval(refresh, 500);
    },
    close: () => {
      clearInterval(watch);
      channel?.send('bye', {});
      channel?.close();
      channel = null;
      news = null;
      for (const s of Object.values(sticks)) Object.assign(s, { forward: 0, turn: 0, at: -Infinity });
      set({ code: null, status: 'off', on: { a: false, b: false } });
    },
  };
});
