import { calm, usePrefs } from '../store/prefs.js';

/** Enquanto a abertura passa, a cena do robô é dela. As telas esperam a vez. */
let release: () => void = () => undefined;
let over: Promise<void> = Promise.resolve();

const KEY = 'lacor_opening';

/** Uma vez por visita, e nunca para quem pediu menos movimento no aparelho. */
export function wantsOpening(): boolean {
  try {
    return !calm() && sessionStorage.getItem(KEY) === null;
  } catch {
    return false;
  }
}
export function holdStage(): void {
  over = new Promise((resolve) => (release = resolve));
}
export function openingDone(): void {
  release();
  try {
    sessionStorage.setItem(KEY, '1');
  } catch {
    // Sem armazenamento, wantsOpening já respondeu que não
  }
}
export const stageFree = () => over;

export function replayOpening(): void {
  // Quem pede a abertura quer vê-la, mesmo com as animações do computador desligadas
  if (calm()) usePrefs.getState().set({ motion: 'on' });
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    return;
  }
  location.reload();
}
