import type { Vault } from './store.js';

/** Caixa do cartão e o dia em que ele volta. */
export type Card = [box: number, due: string];
/** Dias até a próxima vez, conforme a caixa: cada acerto espaça mais; um erro volta ao começo. */
export const GAPS = [1, 3, 7, 16, 35, 90];

export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

export function schedule(card: Card | null, hit: boolean, now: string): Card {
  if (!card || !hit) return [0, addDays(now, GAPS[0])];
  // Acertar antes da hora não vale como lembrança
  if (card[1] > now) return card;
  const box = Math.min(card[0] + 1, GAPS.length - 1);
  return [box, addDays(now, GAPS[box])];
}

export function cardsOf(vault: Vault): Array<{ id: string; box: number; due: string }> {
  return Object.entries(vault).flatMap(([key, [, value]]) => (key.startsWith('card:') && Array.isArray(value) ? [{ id: key.slice(5), box: Number(value[0]), due: String(value[1]) }] : []));
}
/** As que venceram, das mais atrasadas para as de hoje. */
export const dueCards = (vault: Vault, now: string) => cardsOf(vault).filter((c) => c.due <= now).sort((a, b) => a.due.localeCompare(b.due) || a.box - b.box);
