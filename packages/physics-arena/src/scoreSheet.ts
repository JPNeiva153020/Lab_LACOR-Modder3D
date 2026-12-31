import { START_POINTS, TILES, TRY_POINTS, tileRoute, type TileBoard, type TileKind } from './trackTiles.js';

// Súmula da rodada, com as contas do manual da OBR 2026 (modalidade prática, regional e estadual).

export const SHEET_HAZARDS = {
  crossing: { name: 'Interseções e becos sem saída', points: 10 },
  gap: { name: 'Ladrilhos com gap', points: 10 },
  bump: { name: 'Ladrilhos com lombada', points: 10 },
  ramp: { name: 'Ladrilhos de rampa', points: 10 },
  obstacle: { name: 'Obstáculos desviados', points: 20 },
  seesaw: { name: 'Gangorras', points: 20 },
} as const;
export type SheetHazard = keyof typeof SHEET_HAZARDS;

export interface SheetSection {
  /** Ladrilhos entre um marcador laranja e o seguinte. */
  tiles: number;
  /** Em que tentativa chegou, de 1 a 4. 0: não chegou. */
  attempt: 0 | 1 | 2 | 3 | 4;
}

export interface ScoreSheet {
  start: boolean;
  sections: SheetSection[];
  hazards: Record<SheetHazard, number>;
  finish: boolean;
  /** Falhas depois do último marcador. */
  lateFailures: number;
  /** Vítimas na área certa e na área trocada. */
  rescued: number;
  swapped: number;
  surprise: boolean;
}

export const VICTIMS_IN_ROOM = 3;
export const emptySheet = (): ScoreSheet => ({
  start: false,
  sections: [],
  hazards: { crossing: 0, gap: 0, bump: 0, ramp: 0, obstacle: 0, seesaw: 0 },
  finish: false,
  lateFailures: 0,
  rescued: 0,
  swapped: 0,
  surprise: false,
});

export interface SheetTotal {
  failures: number;
  tiles: number;
  hazards: number;
  finish: number;
  multiplier: number;
  total: number;
}

/** Arredonda para cima, sem deixar a conta do computador criar um ponto a mais. */
export const roundUp = (n: number): number => Math.ceil(n - 1e-6);

export function sheetTotal(s: ScoreSheet): SheetTotal {
  const failures = s.lateFailures + s.sections.reduce((n, q) => n + Math.max(0, q.attempt - 1), 0);
  const tiles = (s.start ? START_POINTS : 0) + s.sections.reduce((n, q) => n + (q.attempt === 0 ? 0 : TRY_POINTS[q.attempt - 1] * q.tiles), 0);
  const hazards = (Object.keys(SHEET_HAZARDS) as SheetHazard[]).reduce((n, h) => n + SHEET_HAZARDS[h].points * s.hazards[h], 0);
  const finish = s.finish ? Math.max(0, TILES.finish.points - 5 * failures) : 0;
  const multiplier = 1.3 ** s.rescued * 1.1 ** s.swapped * (s.surprise ? 1.5 : 1);
  return { failures, tiles, hazards, finish, multiplier, total: roundUp((tiles + hazards + finish) * multiplier) };
}

const HAZARD_OF: Partial<Record<TileKind, SheetHazard>> = {
  cross: 'crossing', tee: 'crossing', roundRight: 'crossing', roundAhead: 'crossing', roundLong: 'crossing', plaza: 'crossing',
  bump: 'bump', bumps: 'bump', bumpCurve: 'bump', bumpSkew: 'bump', bumpsSkew: 'bump',
  obstacle: 'obstacle', seesaw: 'seesaw',
};

/** Súmula de uma rodada perfeita nesta pista, para só descontar o que deu errado. */
export function sheetOf(b: TileBoard): ScoreSheet {
  const { steps, problem, closed } = tileRoute(b);
  const sheet = emptySheet();
  sheet.start = steps.length > 1;
  sheet.finish = problem === null && !closed;
  sheet.rescued = b.room && steps.some((t) => t.kind === 'room') ? VICTIMS_IN_ROOM : 0;
  let tiles = 0;
  steps.forEach((t, i) => {
    if (t.checkpoint && i > 0) {
      sheet.sections.push({ tiles, attempt: 1 });
      tiles = 0;
    }
    if (t.kind === 'room') return;
    tiles++;
    if (t.kind === 'finish' || t.points === 0) return;
    if (TILES[t.kind].ramp) sheet.hazards.ramp++;
    if (TILES[t.kind].gapMm || t.kind === 'gapCurve' || t.kind === 'own') sheet.hazards.gap++;
    const hazard = HAZARD_OF[t.kind];
    if (hazard) sheet.hazards[hazard]++;
  });
  return sheet;
}

export const ROUND_MINUTES = { regional: 5, nacional: 8 } as const;
export type RoundLength = keyof typeof ROUND_MINUTES;
