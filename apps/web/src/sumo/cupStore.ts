import { CupSchema, type Cup } from '@lacor/schema';

const KEY = 'lacor_sumo_cup';

export function readCup(): Cup | null {
  try {
    return CupSchema.safeParse(JSON.parse(localStorage.getItem(KEY) ?? 'null')).data ?? null;
  } catch {
    return null;
  }
}

/** Falso quando o navegador não deixou guardar. */
export function writeCup(cup: Cup | null): boolean {
  try {
    if (cup) localStorage.setItem(KEY, JSON.stringify(cup));
    else localStorage.removeItem(KEY);
    return true;
  } catch {
    return false;
  }
}
