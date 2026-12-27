import { CupSchema, LeagueSchema, TrophiesSchema, type Cup, type League, type Trophy } from '@lacor/schema';

const CUP = 'lacor_sumo_cup';
const LEAGUE = 'lacor_sumo_league';
const TROPHIES = 'lacor_sumo_trophies';
const TROPHIES_MAX = 30;

function read<T>(key: string, schema: { safeParse: (v: unknown) => { data?: T } }): T | null {
  try {
    return schema.safeParse(JSON.parse(localStorage.getItem(key) ?? 'null')).data ?? null;
  } catch {
    return null;
  }
}

/** Falso quando o navegador não deixou guardar. */
function write(key: string, value: unknown): boolean {
  try {
    if (value) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export const readCup = () => read<Cup>(CUP, CupSchema);
export const writeCup = (cup: Cup | null) => write(CUP, cup);
export const readLeague = () => read<League>(LEAGUE, LeagueSchema);
export const writeLeague = (league: League | null) => write(LEAGUE, league);
export const readTrophies = () => read<Trophy[]>(TROPHIES, TrophiesSchema) ?? [];
/** O mais novo primeiro. */
export const addTrophy = (trophy: Trophy) => write(TROPHIES, [trophy, ...readTrophies()].slice(0, TROPHIES_MAX));
