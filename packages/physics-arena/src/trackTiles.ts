import { RESCUE_MM, type RescueRoom } from './rescueRoom.js';
import type { TrackPoint2D } from './lineTrack.js';

// Pista por ladrilhos, nas medidas do manual da OBR 2026 (modalidade prática, regional e estadual):
// ladrilho de 30 × 30 cm, rampa de até 25°, gangorra de 20° com pivô no meio, lombada de até 1 cm,
// obstáculo de 15 cm de altura, passagem de 25 × 25 cm, marca verde de 25 mm e faixa vermelha na chegada.

export const TILE_MM = 300;
const HALF = TILE_MM / 2;
/** Folga em volta dos ladrilhos: o robô precisa dela para virar e desviar na beirada. */
const MARGIN_MM = 100;
export const TILE_GRID = { min: 3, maxCols: 12, maxRows: 9 } as const;
export const RAMP_DEGREES = [15, 20, 25] as const;
export const SEESAW = { deg: 20, thickMm: 12 } as const;
export const BUMP_MM = { height: 8, depth: 44, width: 280 } as const;
export const GATE_MM = { inside: 250, post: 20 } as const;
/** Graveto do ladrilho de detritos e parede do corredor. */
export const STICK_MM = { length: 60, width: 6, height: 3 } as const;
export const CORRIDOR_MM = { inside: 250, thick: 12, height: 80 } as const;
export const FINISH_STRIPE_MM = 25;

/** 0 para cima, 1 para a direita, 2 para baixo, 3 para a esquerda. */
export type Heading = 0 | 1 | 2 | 3;
export type TileKind =
  | 'start' | 'finish' | 'straight' | 'curve' | 'corner' | 'zigzag' | 'wave' | 'detour'
  | 'gap' | 'gaps' | 'obstacle' | 'bump' | 'bumps' | 'gate' | 'seesaw' | 'ramp' | 'cross' | 'tee'
  | 'saw' | 'arch' | 'spike' | 'gapCurve' | 'bumpCurve' | 'bumpSkew' | 'debris' | 'corridor'
  | 'sharpS' | 'crenel' | 'stairs' | 'arrow' | 'zigSoft' | 'zigTight' | 'weave'
  | 'diagonal' | 'chamfer' | 'step' | 'longWay'
  | 'twinCurve' | 'twinDiagonal' | 'twinMix'
  | 'gapShort' | 'gapLong' | 'gapMax' | 'gaps3' | 'gapOff'
  | 'roundRight' | 'roundAhead' | 'roundLong' | 'plaza'
  | 'rampGap' | 'bumpsSkew' | 'debrisCurve' | 'own';

export interface Tile {
  kind: TileKind;
  /** Quartos de volta no sentido do relógio. */
  rot: Heading;
  /** Só cruzamentos: um bit por canto do cruzamento, já girado com o ladrilho. */
  greens?: number;
  checkpoint?: boolean;
  /** Só no ladrilho criado pela pessoa: por onde a linha passa, de baixo até o lado `out`. */
  path?: OwnPath;
}

export interface OwnPath {
  out: 0 | 1 | 3;
  /** Milímetros a partir do meio, de 10 em 10. gap: sem linha até o ponto seguinte. */
  points: Array<{ x: number; z: number; gap?: boolean }>;
}
export const OWN_LIMIT_MM = 140;
export const MAX_OWN_POINTS = 12;

export interface TileBoard {
  cols: number;
  rows: number;
  rampDeg: (typeof RAMP_DEGREES)[number];
  /** Linha por linha, de cima para baixo. */
  cells: Array<Tile | null>;
  /** Canto de cima da Sala de Resgate, que ocupa 3 × 4 ladrilhos. flip: entra por baixo. */
  room: { col: number; row: number; flip: boolean } | null;
}

interface TileInfo {
  name: string;
  code: string;
  /** Por onde a linha entra ou sai, sem girar. */
  arms: readonly Heading[];
  points: number;
  /** Duas linhas que não se tocam: que lados cada uma liga. */
  links?: ReadonlyArray<readonly [Heading, Heading]>;
  ramp?: true;
  /** Maior trecho sem linha, em mm. */
  gapMm?: number;
  /** O manual não tem este ladrilho: serve para treinar. */
  training?: true;
}

const TWIN = [[2, 1], [0, 3]] as const;
export const TILES: Record<TileKind, TileInfo> = {
  start: { name: 'Partida', code: 'p', arms: [0, 2], points: 0 },
  finish: { name: 'Chegada', code: 'f', arms: [2], points: 60 },
  straight: { name: 'Reta', code: 'r', arms: [0, 2], points: 0 },
  curve: { name: 'Curva suave', code: 'c', arms: [1, 2], points: 0 },
  corner: { name: 'Curva de 90°', code: 'q', arms: [1, 2], points: 0 },
  zigzag: { name: 'Zigue-zague', code: 'z', arms: [0, 2], points: 0 },
  wave: { name: 'Curva em S', code: 'w', arms: [0, 2], points: 0 },
  detour: { name: 'Desvio quadrado', code: 'd', arms: [0, 2], points: 0 },
  gap: { name: 'Gap de 10 cm', code: 'g', arms: [0, 2], points: 10, gapMm: 100 },
  gaps: { name: 'Dois gaps', code: 'h', arms: [0, 2], points: 10, gapMm: 60 },
  obstacle: { name: 'Obstáculo', code: 'o', arms: [0, 2], points: 20 },
  bump: { name: 'Lombada', code: 'l', arms: [0, 2], points: 10 },
  bumps: { name: 'Várias lombadas', code: 'm', arms: [0, 2], points: 10 },
  gate: { name: 'Passagem', code: 'a', arms: [0, 2], points: 0 },
  seesaw: { name: 'Gangorra', code: 's', arms: [0, 2], points: 20 },
  ramp: { name: 'Rampa', code: 'u', arms: [0, 2], points: 10, ramp: true },
  cross: { name: 'Cruzamento', code: 'x', arms: [0, 1, 2, 3], points: 10 },
  tee: { name: 'Cruzamento em T', code: 't', arms: [1, 2, 3], points: 10 },
  // Variações para treinar. As que não estão no manual não valem pontos.
  saw: { name: 'Dente de serra', code: 'e', arms: [0, 2], points: 0 },
  arch: { name: 'Meia-lua', code: 'b', arms: [0, 2], points: 0 },
  spike: { name: 'Curva em V', code: 'v', arms: [0, 2], points: 0 },
  gapCurve: { name: 'Curva com gap', code: 'j', arms: [1, 2], points: 10, training: true },
  bumpCurve: { name: 'Lombada na curva', code: 'k', arms: [1, 2], points: 10 },
  bumpSkew: { name: 'Lombada torta', code: 'i', arms: [0, 2], points: 10 },
  debris: { name: 'Detritos', code: 'n', arms: [0, 2], points: 0, training: true },
  corridor: { name: 'Corredor', code: 'y', arms: [0, 2], points: 0, training: true },
  // Códigos de duas letras: as letras sozinhas acabaram, e as pistas já salvas continuam valendo
  sharpS: { name: 'S quadrado', code: 'sq', arms: [0, 2], points: 0 },
  crenel: { name: 'Muralha', code: 'mu', arms: [0, 2], points: 0 },
  stairs: { name: 'Escada', code: 'es', arms: [0, 2], points: 0 },
  arrow: { name: 'Seta', code: 'st', arms: [0, 2], points: 0 },
  zigSoft: { name: 'Zigue-zague leve', code: 'zl', arms: [0, 2], points: 0 },
  zigTight: { name: 'Zigue-zague fechado', code: 'zf', arms: [0, 2], points: 0 },
  weave: { name: 'Cobrinha', code: 'co', arms: [0, 2], points: 0 },
  diagonal: { name: 'Diagonal', code: 'di', arms: [1, 2], points: 0 },
  chamfer: { name: 'Curva cortada', code: 'cc', arms: [1, 2], points: 0 },
  step: { name: 'Curva em degrau', code: 'cd', arms: [1, 2], points: 0 },
  longWay: { name: 'Volta longa', code: 'vl', arms: [1, 2], points: 0 },
  twinCurve: { name: 'Duas curvas', code: 'dc', arms: [0, 1, 2, 3], points: 0, links: TWIN },
  twinDiagonal: { name: 'Duas diagonais', code: 'dd', arms: [0, 1, 2, 3], points: 0, links: TWIN },
  twinMix: { name: 'Curva e diagonal', code: 'dm', arms: [0, 1, 2, 3], points: 0, links: TWIN },
  gapShort: { name: 'Gap de 5 cm', code: 'ga', arms: [0, 2], points: 10, gapMm: 50 },
  gapLong: { name: 'Gap de 15 cm', code: 'gb', arms: [0, 2], points: 10, gapMm: 150 },
  gapMax: { name: 'Gap de 20 cm', code: 'gc', arms: [0, 2], points: 10, gapMm: 200 },
  gaps3: { name: 'Três gaps', code: 'gt', arms: [0, 2], points: 10, gapMm: 50 },
  gapOff: { name: 'Gap fora do meio', code: 'gf', arms: [0, 2], points: 10, gapMm: 100 },
  roundRight: { name: 'Rotatória, saída ao lado', code: 'ra', arms: [1, 2], points: 10 },
  roundAhead: { name: 'Rotatória, saída em frente', code: 'rb', arms: [0, 2], points: 10 },
  roundLong: { name: 'Rotatória, volta longa', code: 'rc', arms: [1, 2], points: 10 },
  plaza: { name: 'Praça quadrada', code: 'pr', arms: [0, 2], points: 10 },
  rampGap: { name: 'Rampa com gap', code: 'ug', arms: [0, 2], points: 20, ramp: true, gapMm: 100 },
  bumpsSkew: { name: 'Lombadas tortas', code: 'lt', arms: [0, 2], points: 10 },
  debrisCurve: { name: 'Curva com detritos', code: 'nc', arms: [1, 2], points: 0, training: true },
  own: { name: 'Ladrilho criado', code: 'zz', arms: [1, 2], points: 0 },
};
export const TILE_KINDS = Object.keys(TILES) as TileKind[];
export const isRamp = (kind: TileStep['kind']): boolean => kind !== 'room' && Boolean(TILES[kind].ramp);
const isCrossing = (kind: TileKind): boolean => kind === 'cross' || kind === 'tee';
const armsOf = (t: Tile): readonly Heading[] => (t.path ? [2, t.path.out] : TILES[t.kind].arms);
const pointsOf = (t: Tile): number => (t.path ? (t.path.points.some((p) => p.gap) ? 10 : 0) : TILES[t.kind].points);
/** Maior trecho sem linha do ladrilho, em mm. */
export const gapOf = (t: Tile): number => {
  if (!t.path) return TILES[t.kind].gapMm ?? 0;
  const ends = [...t.path.points, armEnd(t.path.out)].map((p) => ('at' in p ? { x: p.at[0], z: p.at[1] } : p));
  return Math.max(0, ...t.path.points.map((p, i) => (p.gap ? Math.round(Math.hypot(ends[i + 1].x - p.x, ends[i + 1].z - p.z)) : 0)));
};
/** Para que lado sai quem entra por este. Sem marca verde: vale para os ladrilhos de caminho único. */
const exitOf = (t: Tile, entry: Heading): Heading => {
  const pair = TILES[t.kind].links?.find((l) => l.includes(entry)) ?? armsOf(t);
  return pair.find((a) => a !== entry)!;
};

const AHEAD: Record<Heading, TrackPoint2D> = { 0: { x: 0, z: -1 }, 1: { x: 1, z: 0 }, 2: { x: 0, z: 1 }, 3: { x: -1, z: 0 } };
const turn = (h: number, by: number): Heading => ((((h + by) % 4) + 4) % 4) as Heading;
/** Direção no mesmo ângulo que o resto da arena usa. */
export const headingYaw = (h: Heading): number => (h === 0 ? 0 : -(h * Math.PI) / 2);

export const boardSize = (b: Pick<TileBoard, 'cols' | 'rows'>) => ({ width: b.cols * TILE_MM + 2 * MARGIN_MM, depth: b.rows * TILE_MM + 2 * MARGIN_MM });
export const tileCenter = (b: Pick<TileBoard, 'cols' | 'rows'>, cell: number): TrackPoint2D => ({
  x: ((cell % b.cols) - (b.cols - 1) / 2) * TILE_MM,
  z: (Math.floor(cell / b.cols) - (b.rows - 1) / 2) * TILE_MM,
});
const COLUMNS = 'ABCDEFGHIJKL';
export const cellName = (b: Pick<TileBoard, 'cols'>, cell: number): string => `${COLUMNS[cell % b.cols]}${Math.floor(cell / b.cols) + 1}`;
export const cellAt = (b: TileBoard, xMm: number, zMm: number): number => {
  const col = Math.floor(xMm / TILE_MM + b.cols / 2);
  const row = Math.floor(zMm / TILE_MM + b.rows / 2);
  return col < 0 || row < 0 || col >= b.cols || row >= b.rows ? -1 : row * b.cols + col;
};
const cellToward = (b: TileBoard, cell: number, h: Heading): number => {
  const [col, row] = [(cell % b.cols) + AHEAD[h].x, Math.floor(cell / b.cols) + AHEAD[h].z];
  return col < 0 || row < 0 || col >= b.cols || row >= b.rows ? -1 : row * b.cols + col;
};

export const ROOM_COLS = 3;
export const ROOM_ROWS = 4;
export const inRoom = (b: TileBoard, cell: number): boolean => {
  if (!b.room || cell < 0) return false;
  const [col, row] = [cell % b.cols, Math.floor(cell / b.cols)];
  return col >= b.room.col && col < b.room.col + ROOM_COLS && row >= b.room.row && row < b.room.row + ROOM_ROWS;
};

/** Ponto do ladrilho sem girar → posição na mesa. */
function place(center: TrackPoint2D, rot: Heading, [x, z]: readonly [number, number]): TrackPoint2D {
  const [ux, uz] = rot === 0 ? [x, z] : rot === 1 ? [-z, x] : rot === 2 ? [-x, -z] : [z, -x];
  return { x: center.x + ux + 0, z: center.z + uz + 0 };
}

type Stroke = Array<{ at: readonly [number, number]; hidden?: boolean }>;
const s = (x: number, z: number, hidden?: boolean) => ({ at: [x, z] as const, ...(hidden && { hidden }) });
const arc = Array.from({ length: 9 }, (_, i) => {
  const a = (i / 8) * (Math.PI / 2);
  return s(HALF - HALF * Math.cos(a), HALF - HALF * Math.sin(a));
});
/** Trecho de circunferência em volta do meio. Ângulo 0 é embaixo; cresce para a direita. */
const RING = 75;
const ring = (from: number, to: number): Stroke =>
  Array.from({ length: 9 }, (_, i) => {
    const a = ((from + ((to - from) * i) / 8) * Math.PI) / 180;
    return s(RING * Math.sin(a), RING * Math.cos(a));
  });
const wave = Array.from({ length: 17 }, (_, i) => s(55 * Math.sin((i / 16) * 2 * Math.PI) * Math.sin((i / 16) * Math.PI), HALF - (i / 16) * TILE_MM));
/** Os trechos com hidden não têm linha até o ponto seguinte. As pontas redondas comem 12 mm de cada lado. */
const SHAPES: Partial<Record<TileKind, Stroke>> = {
  curve: arc,
  corner: [s(0, HALF), s(0, 0), s(HALF, 0)],
  zigzag: [s(0, HALF), s(0, 110), s(60, 50), s(-60, -50), s(0, -110), s(0, -HALF)],
  wave,
  detour: [s(0, HALF), s(0, 80), s(75, 80), s(75, -80), s(0, -80), s(0, -HALF)],
  gap: [s(0, HALF), s(0, 56, true), s(0, -56), s(0, -HALF)],
  gaps: [s(0, HALF), s(0, 105, true), s(0, 30), s(0, -30, true), s(0, -105), s(0, -HALF)],
  finish: [s(0, HALF), s(0, 0)],
  saw: [s(0, HALF), s(0, 120), s(55, 80), s(0, 40), s(55, 0), s(0, -40), s(55, -80), s(0, -120), s(0, -HALF)],
  arch: [s(0, HALF), ...Array.from({ length: 13 }, (_, i) => s(90 * Math.sin((i / 12) * Math.PI), 90 * Math.cos((i / 12) * Math.PI))), s(0, -HALF)],
  spike: [s(0, HALF), s(0, 85), s(85, 0), s(0, -85), s(0, -HALF)],
  gapCurve: arc.map((p, i) => s(p.at[0], p.at[1], i === 3 || i === 4)),
  bumpCurve: arc,
  debrisCurve: arc,
  sharpS: [s(0, HALF), s(0, 95), s(-70, 95), s(-70, 0), s(70, 0), s(70, -95), s(0, -95), s(0, -HALF)],
  crenel: [s(0, HALF), s(0, 110), s(65, 110), s(65, 40), s(0, 40), s(0, -40), s(65, -40), s(65, -110), s(0, -110), s(0, -HALF)],
  stairs: [s(0, HALF), s(0, 100), s(-75, 100), s(-75, 33), s(0, 33), s(0, -33), s(75, -33), s(75, -100), s(0, -100), s(0, -HALF)],
  arrow: [s(0, HALF), s(0, 70), s(80, 70), s(0, -70), s(0, -HALF)],
  zigSoft: [s(0, HALF), s(0, 115), s(35, 60), s(-35, 0), s(35, -60), s(0, -115), s(0, -HALF)],
  zigTight: [s(0, HALF), s(0, 120), s(60, 75), s(-60, 0), s(60, -75), s(0, -120), s(0, -HALF)],
  weave: Array.from({ length: 25 }, (_, i) => s(40 * Math.sin((i / 24) * 4 * Math.PI) * Math.min(1, 3 * Math.sin((i / 24) * Math.PI)), HALF - (i / 24) * TILE_MM)),
  diagonal: [s(0, HALF), s(HALF, 0)],
  chamfer: [s(0, HALF), s(0, 70), s(70, 0), s(HALF, 0)],
  step: [s(0, HALF), s(0, 70), s(70, 70), s(70, 0), s(HALF, 0)],
  longWay: [s(0, HALF), s(0, 90), s(-85, 90), s(-85, -85), s(75, -85), s(75, 0), s(HALF, 0)],
  gapShort: [s(0, HALF), s(0, 31, true), s(0, -31), s(0, -HALF)],
  gapLong: [s(0, HALF), s(0, 81, true), s(0, -81), s(0, -HALF)],
  gapMax: [s(0, HALF), s(0, 106, true), s(0, -106), s(0, -HALF)],
  gaps3: [s(0, HALF), s(0, 131, true), s(0, 69), s(0, 31, true), s(0, -31), s(0, -69, true), s(0, -131), s(0, -HALF)],
  gapOff: [s(0, HALF), s(0, 10, true), s(0, -102), s(0, -HALF)],
  rampGap: [s(0, HALF), s(0, 56, true), s(0, -56), s(0, -HALF)],
  roundRight: [s(0, HALF), ...ring(0, 90), s(HALF, 0)],
  roundAhead: [s(0, HALF), ...ring(0, 180), s(0, -HALF)],
  roundLong: [s(0, HALF), ...ring(0, -270), s(HALF, 0)],
  plaza: [s(0, HALF), s(0, 75), s(75, 75), s(75, -75), s(0, -75), s(0, -HALF)],
};
/** A outra linha do ladrilho duplo, da entrada de cima para a esquerda. */
const flip = (line: Stroke): Stroke => line.map((p) => ({ ...p, at: [-p.at[0], -p.at[1]] as const }));
const straightCut: Stroke = [s(0, HALF), s(HALF, 0)];
const TWINS: Partial<Record<TileKind, readonly [Stroke, Stroke]>> = {
  twinCurve: [arc, flip(arc)],
  twinDiagonal: [straightCut, flip(straightCut)],
  twinMix: [arc, flip(straightCut)],
};
/** O resto da rotatória, que não é o caminho certo, e as marcas verdes que mostram qual é. */
const GREEN_OFF = 24.5;
const DECOYS: Partial<Record<TileKind, { line: Stroke; greens: Array<readonly [number, number]> }>> = {
  roundRight: { line: ring(90, 360), greens: [[GREEN_OFF, RING + GREEN_OFF], [RING + GREEN_OFF, GREEN_OFF]] },
  roundAhead: { line: ring(180, 360), greens: [[GREEN_OFF, RING + GREEN_OFF], [GREEN_OFF, -RING - GREEN_OFF]] },
  roundLong: { line: ring(0, 90), greens: [[-GREEN_OFF, RING + GREEN_OFF], [RING + GREEN_OFF, -GREEN_OFF]] },
  plaza: { line: [s(0, 75), s(-75, 75), s(-75, -75), s(0, -75)], greens: [[GREEN_OFF, 75 + GREEN_OFF], [GREEN_OFF, -75 - GREEN_OFF]] },
};
const STRAIGHT: Stroke = [s(0, HALF), s(0, -HALF)];
const armEnd = (h: Heading) => s(AHEAD[h].x * HALF, AHEAD[h].z * HALF);

/** A linha dentro do ladrilho, de um lado ao outro. Lados sem girar. */
function stroke(tile: Tile, from: Heading, to: Heading): Stroke {
  const { kind, path } = tile;
  if (isCrossing(kind)) return [armEnd(from), s(0, 0), armEnd(to)];
  const second = TWINS[kind] !== undefined && (from === 0 || from === 3);
  const shape = path ? [s(0, HALF), ...path.points.map((p) => s(p.x, p.z, p.gap)), armEnd(path.out)] : (TWINS[kind]?.[second ? 1 : 0] ?? SHAPES[kind] ?? STRAIGHT);
  if (from === (second ? 0 : 2)) return shape;
  // Ao contrário: o trecho sem linha passa a sair do outro ponto
  return [...shape].reverse().map((p, i, all) => s(p.at[0], p.at[1], Boolean(shape[all.length - 2 - i]?.hidden)));
}

/** Marcas verdes antes do cruzamento, para quem vem na direção h. Tudo sem girar. */
function chosenWay(tile: Tile, h: Heading): Heading {
  const green = (corner: number) => Boolean((tile.greens ?? 0) & (1 << turn(corner, 0)));
  const [right, left] = [green(h + 1), green(h + 2)];
  return turn(h, right && left ? 2 : right ? 1 : left ? 3 : 0);
}

export interface TileStep {
  /** -1 na Sala de Resgate. */
  cell: number;
  kind: TileKind | 'room';
  heading: Heading;
  /** Para onde sai. */
  out: Heading;
  /** Altura na entrada e na saída. */
  from: number;
  to: number;
  points: number;
  checkpoint: boolean;
}

export interface TileRoute {
  steps: TileStep[];
  /** A linha volta à partida, para treinar em voltas. */
  closed: boolean;
  /** Por que a linha não chega ao fim. */
  problem: string | null;
}

export const rampRise = (deg: number): number => Math.round(TILE_MM * Math.tan((deg * Math.PI) / 180));
const MAX_LEVEL = 2;
const routes = new WeakMap<TileBoard, TileRoute>();

/** Segue a linha desde a partida, como o robô deve seguir. */
export function tileRoute(b: TileBoard): TileRoute {
  const cached = routes.get(b);
  if (cached) return cached;
  const steps: TileStep[] = [];
  const done = (problem: string | null, closed = false): TileRoute => {
    const route = { steps, closed, problem };
    routes.set(b, route);
    return route;
  };
  const start = b.cells.findIndex((t) => t?.kind === 'start');
  if (start < 0) return done('Falta o ladrilho de partida.');
  const rise = rampRise(b.rampDeg);
  const heights = new Map<number, number>();
  const seen = new Set<string>();
  let cell = start;
  let heading = b.cells[start]!.rot;
  let height = 0;
  let roomUsed = false;
  for (;;) {
    const name = cellName(b, cell);
    if (inRoom(b, cell)) {
      const { row, flip } = b.room!;
      const door = flip ? row + ROOM_ROWS - 1 : row;
      if (heading !== 1 || Math.floor(cell / b.cols) !== door) return done(`${name}: a linha chega à Sala de Resgate fora da porta de entrada.`);
      if (roomUsed) return done('A linha passa duas vezes pela Sala de Resgate.');
      if (height !== 0) return done('A Sala de Resgate fica no piso: desça a rampa antes dela.');
      roomUsed = true;
      steps.push({ cell: -1, kind: 'room', heading: 1, out: 3, from: 0, to: 0, points: 0, checkpoint: false });
      cell = (flip ? row : row + ROOM_ROWS - 1) * b.cols + b.room!.col - 1;
      heading = 3;
      if (cell < 0 || b.room!.col === 0) return done('A saída da Sala de Resgate está fora da mesa.');
      continue;
    }
    const tile = b.cells[cell];
    if (!tile) return done(`${name}: a linha termina aqui, sem ladrilho.`);
    const [arms, points] = [armsOf(tile), pointsOf(tile)];
    const local = turn(heading, -tile.rot);
    if (!arms.includes(turn(local, 2))) return done(`${name}: a linha do ladrilho não encontra a do anterior. Gire o ladrilho.`);
    if (tile.kind === 'start' && steps.length > 0) {
      if (heading !== tile.rot) return done(`${name}: a linha volta à partida no sentido contrário.`);
      return height === 0 ? done(null, true) : done('A linha volta à partida em outra altura: falta descer uma rampa.');
    }
    const key = `${cell}:${heading}`;
    if (seen.has(key)) return done(`${name}: a linha fica dando voltas e nunca chega ao fim.`);
    seen.add(key);

    let out: Heading;
    if (tile.kind === 'finish') out = local;
    else if (isCrossing(tile.kind)) {
      out = chosenWay(tile, local);
      if (!arms.includes(out)) {
        return done(out === local ? `${name}: sem marca verde, o robô deve seguir reto, e aqui não há linha em frente. Ponha uma marca.` : `${name}: a marca verde aponta para um lado sem linha.`);
      }
    } else out = exitOf(tile, turn(local, 2));

    const from = height;
    if (isRamp(tile.kind)) height += local === 0 ? rise : -rise;
    if (height < 0) return done(`${name}: a rampa desce abaixo do piso. Gire a rampa.`);
    if (height > MAX_LEVEL * rise) return done(`${name}: a pista vai no máximo até dois andares.`);
    const low = Math.min(from, height);
    if ((heights.get(cell) ?? low) !== low) return done(`${name}: a linha passa aqui em duas alturas diferentes.`);
    heights.set(cell, low);
    heading = turn(out, tile.rot);
    steps.push({ cell, kind: tile.kind, heading: turn(local, tile.rot), out: heading, from, to: height, points, checkpoint: Boolean(tile.checkpoint) || tile.kind === 'start' });
    if (tile.kind === 'finish') return done(null);
    const next = cellToward(b, cell, heading);
    if (next < 0) return done(`${name}: a linha sai da mesa.`);
    cell = next;
  }
}

/** O que foge do manual. Dá para treinar assim mesmo. */
export function tileWarnings(b: TileBoard): string[] {
  const { steps, closed, problem } = tileRoute(b);
  if (problem) return [];
  const out: string[] = [];
  const used = new Set(steps.filter((t) => t.cell >= 0 && t.kind !== 'start' && t.kind !== 'finish').map((t) => t.cell));
  if (used.size < 8) out.push(`O manual pede pelo menos 8 ladrilhos além da partida e da chegada. A linha passa por ${used.size}.`);
  if (closed) out.push('A linha volta à partida: bom para treinar em voltas. Na prova, ela termina no ladrilho de chegada.');
  steps.forEach((t, i) => {
    const next = steps[i + 1];
    if (isRamp(t.kind) && next && isRamp(next.kind) && Math.sign(t.to - t.from) !== Math.sign(next.to - next.from)) {
      out.push(`${cellName(b, next.cell)}: o manual não deixa uma descida logo depois da subida. Ponha um ladrilho plano entre elas.`);
    }
    if (t.checkpoint && t.points > 0) out.push(`${cellName(b, t.cell)}: o marcador laranja não pode ficar em ladrilho que vale pontos.`);
  });
  const off = b.cells.flatMap((t, i) => (t && !inRoom(b, i) && !steps.some((p) => p.cell === i) ? [cellName(b, i)] : []));
  if (off.length > 0) out.push(`Fora do caminho do robô: ${off.join(', ')}.`);
  return [...new Set(out)];
}

/** Provas da OBR 2026. O gap máximo muda de uma para a outra. */
export const OBR_RULES = {
  livre: { name: 'Treino livre', maxGapMm: 200 },
  regional1: { name: 'Regional e estadual, nível 1', maxGapMm: 100 },
  regional2: { name: 'Regional e estadual, nível 2', maxGapMm: 150 },
  nacional1: { name: 'Nacional, nível 1', maxGapMm: 150 },
  nacional2: { name: 'Nacional, nível 2', maxGapMm: 200 },
} as const;
export type ObrRule = keyof typeof OBR_RULES;

/** O que não pode cair na prova escolhida. */
export function ruleWarnings(b: TileBoard, rule: ObrRule): string[] {
  if (rule === 'livre') return [];
  const { maxGapMm } = OBR_RULES[rule];
  const out: string[] = [];
  b.cells.forEach((t, i) => {
    if (!t || inRoom(b, i)) return;
    if (TILES[t.kind].training) out.push(`${cellName(b, i)}: ${TILES[t.kind].name} é só para treinar, não está no manual.`);
    if (gapOf(t) > maxGapMm) out.push(`${cellName(b, i)}: gap de ${Math.round(gapOf(t) / 10)} cm. Nesta prova o máximo é ${maxGapMm / 10} cm.`);
  });
  return out;
}

/** Cada perigo vale uma vez por direção. */
const stepKey = (t: TileStep) => `${t.cell}:${t.heading}`;
export const START_POINTS = 5;
/** Pontos por ladrilho até o marcador laranja, na 1ª, 2ª, 3ª e demais tentativas. */
export const TRY_POINTS = [5, 3, 1, 0] as const;
const tilesBetween = (steps: TileStep[], from: number, to: number) => steps.slice(from, to).filter((t) => t.cell >= 0).length;

/** Tudo o que dá para ganhar no percurso, sem falhas: perigos, ladrilhos até os marcadores, partida e chegada. */
export function maxTilePoints(b: TileBoard): number {
  const { steps } = tileRoute(b);
  const last = steps.reduce((at, t, i) => (t.checkpoint ? i : at), 0);
  return steps.reduce((n, t) => n + t.points, steps.length > 1 ? START_POINTS : 0) + TRY_POINTS[0] * tilesBetween(steps, 0, last);
}

export interface RaisedTile extends TrackPoint2D {
  heading: Heading;
  /** Altura no lado de quem vem na direção heading, e no lado oposto. */
  from: number;
  to: number;
}
type Placed = TrackPoint2D & { yawRad: number; y: number };
/** Quanto a lombada torta foge de ficar atravessada na linha. */
const BUMP_SKEW = Math.PI / 6;
/** Gravetos do ladrilho de detritos: lugar e giro, sem girar o ladrilho. */
const STICKS = [[-28, 105, 0.5], [34, 70, -0.9], [-12, 28, 1.3], [40, -8, 0.2], [-38, -30, -0.5], [8, -64, 0.9], [-24, -108, -1.2], [46, -100, 0.6]] as const;

export interface TileScene {
  board: TileBoard;
  route: TileRoute;
  raised: RaisedTile[];
  /** skew: quanto a lombada está torta em relação à linha. */
  bumps: Array<Placed & { skew?: number }>;
  gates: Placed[];
  sticks: Placed[];
  /** Paredes do corredor, uma por lado. */
  walls: Placed[];
  /** yawRad aponta para onde o robô segue: o lado de onde ele vem começa no chão. */
  seesaws: Placed[];
  finish: Placed | null;
  checkpoints: Placed[];
}

export interface TileLayout {
  points: TrackPoint2D[];
  visible: boolean[];
  obstacles: Placed[];
  branches: Array<[TrackPoint2D, TrackPoint2D]>;
  greens: Array<TrackPoint2D & { yawRad: number }>;
  room: RescueRoom | null;
  board: { width: number; depth: number };
  tiles: TileScene;
}

function roomOf(b: TileBoard): RescueRoom | null {
  if (!b.room) return null;
  const corner = tileCenter(b, b.room.row * b.cols + b.room.col);
  const [left, top] = [corner.x - HALF, corner.z - HALF];
  const { wall } = RESCUE_MM;
  const [minX, maxX, minZ, maxZ] = [left + wall, left + ROOM_COLS * TILE_MM - wall, top + wall, top + ROOM_ROWS * TILE_MM - wall];
  const [upper, lower] = [corner.z, corner.z + (ROOM_ROWS - 1) * TILE_MM];
  return {
    minX, maxX, minZ, maxZ,
    doors: [
      { z: b.room.flip ? lower : upper, tape: 'silver' },
      { z: b.room.flip ? upper : lower, tape: 'black' },
    ],
    zones: [
      { color: 'green', x: maxX, z: minZ, opensZ: 1 },
      { color: 'red', x: maxX, z: maxZ, opensZ: -1 },
    ],
  };
}

export function layoutTiles(b: TileBoard): TileLayout {
  const route = tileRoute(b);
  const room = roomOf(b);
  const points: TrackPoint2D[] = [];
  const visible: boolean[] = [];
  const drawn = new Set<string>();
  for (const step of route.steps) {
    if (step.kind === 'room') {
      const [enter, exit] = room!.doors;
      const left = room!.minX - RESCUE_MM.wall;
      for (const at of [{ x: left, z: enter.z }, { x: left + 440, z: enter.z }, { x: left + 440, z: exit.z }]) {
        points.push(at);
        visible.push(false);
      }
      continue;
    }
    const { rot } = b.cells[step.cell]!;
    const center = tileCenter(b, step.cell);
    const [inArm, outArm] = [turn(step.heading, 2 - rot), turn(step.out, -rot)];
    drawn.add(`${step.cell}:${inArm}`).add(`${step.cell}:${outArm}`);
    const line = stroke(b.cells[step.cell]!, inArm, outArm);
    // O último ponto é o primeiro do ladrilho seguinte
    for (const p of line.slice(0, -1)) {
      points.push(place(center, rot, p.at));
      visible.push(!p.hidden);
    }
    if (step.kind === 'finish') {
      points.push(center);
      visible.push(false);
    }
  }
  if (points.length === 0) {
    points.push({ x: 0, z: 0 });
    visible.push(false);
  } else if (!route.closed) {
    const last = route.steps.at(-1)!;
    // Pista incompleta: desenha até a borda do último ladrilho
    if (last.kind !== 'finish') {
      const [c, ahead] = [last.cell >= 0 ? tileCenter(b, last.cell) : points.at(-1)!, AHEAD[last.out]];
      points.push(last.cell >= 0 ? { x: c.x + ahead.x * HALF, z: c.z + ahead.z * HALF } : { ...c });
      visible.push(false);
    }
    visible[visible.length - 1] = false;
  }

  const branches: TileLayout['branches'] = [];
  const greens: TileLayout['greens'] = [];
  const heightOf = new Map<number, TileStep>();
  for (const step of route.steps) if (step.cell >= 0 && !heightOf.has(step.cell)) heightOf.set(step.cell, step);
  const scene: TileScene = { board: b, route, raised: [], bumps: [], gates: [], sticks: [], walls: [], seesaws: [], finish: null, checkpoints: [] };
  const obstacles: Placed[] = [];
  b.cells.forEach((tile, cell) => {
    if (!tile || inRoom(b, cell)) return;
    const center = tileCenter(b, cell);
    const step = heightOf.get(cell);
    const heading = step?.heading ?? tile.rot;
    const y = step ? Math.min(step.from, step.to) : 0;
    const at = (x = 0, z = 0): Placed => ({ ...place(center, tile.rot, [x, z]), yawRad: headingYaw(heading), y });
    const branch = (line: Stroke) =>
      line.slice(0, -1).forEach((p, i) => {
        if (!p.hidden) branches.push([place(center, tile.rot, p.at), place(center, tile.rot, line[i + 1].at)]);
      });
    const links = TILES[tile.kind].links;
    const decoy = DECOYS[tile.kind];
    if (decoy) {
      branch(decoy.line);
      for (const at of decoy.greens) greens.push({ ...place(center, tile.rot, at), yawRad: 0 });
    }
    if (links) {
      for (const [from, to] of links) if (!drawn.has(`${cell}:${from}`)) branch(stroke(tile, from, to));
    } else if (isCrossing(tile.kind)) {
      for (const arm of TILES[tile.kind].arms) {
        if (!drawn.has(`${cell}:${arm}`)) branches.push([center, place(center, tile.rot, armEnd(arm).at)]);
      }
      for (let q = 0; q < 4; q++) {
        if (!((tile.greens ?? 0) & (1 << q))) continue;
        const side = [[1, -1], [1, 1], [-1, 1], [-1, -1]][q];
        greens.push({ ...place(center, tile.rot, [side[0] * 24.5, side[1] * 24.5]), yawRad: 0 });
      }
    } else if (!step) {
      branch(stroke(tile, 2, 0));
    }
    if (step && (step.from > 0 || step.to > 0)) scene.raised.push({ ...center, heading, from: step.from, to: step.to });
    if (!step && isRamp(tile.kind)) scene.raised.push({ ...center, heading, from: 0, to: rampRise(b.rampDeg) });
    if (tile.kind === 'obstacle') obstacles.push(at());
    if (tile.kind === 'bump') scene.bumps.push(at());
    if (tile.kind === 'bumps') scene.bumps.push(at(0, 80), at(0, 0), at(0, -80));
    if (tile.kind === 'bumpCurve') {
      const middle = HALF - HALF * Math.SQRT1_2;
      scene.bumps.push({ ...at(middle, middle), yawRad: headingYaw(tile.rot) - Math.PI / 4 });
    }
    if (tile.kind === 'bumpSkew') scene.bumps.push({ ...at(), yawRad: headingYaw(tile.rot) + BUMP_SKEW, skew: BUMP_SKEW });
    if (tile.kind === 'bumpsSkew') for (const side of [-1, 1]) scene.bumps.push({ ...at(0, side * 75), yawRad: headingYaw(tile.rot) + side * BUMP_SKEW, skew: side * BUMP_SKEW });
    if (tile.kind === 'debris' || tile.kind === 'debrisCurve') for (const [sx, sz, angle] of STICKS) scene.sticks.push({ ...at(sx, sz), yawRad: headingYaw(tile.rot) + angle });
    if (tile.kind === 'corridor') for (const side of [-1, 1]) scene.walls.push(at((side * (CORRIDOR_MM.inside + CORRIDOR_MM.thick)) / 2));
    if (tile.kind === 'gate') scene.gates.push(at());
    if (tile.kind === 'seesaw') scene.seesaws.push(at());
    if (tile.kind === 'finish') scene.finish = at();
    if (tile.checkpoint) scene.checkpoints.push(at(118, 118));
  });
  return { points, visible, obstacles, branches, greens, room, board: boardSize(b), tiles: scene };
}

/** Cada ponto do ladrilho criado vira duas letras; "_" marca o trecho sem linha. */
const GRID = '0123456789abcdefghijklmnopqrs';
const encodePath = ({ out, points }: OwnPath): string => `=${out}${points.map((p) => `${GRID[p.x / 10 + 14]}${GRID[p.z / 10 + 14]}${p.gap ? '_' : ''}`).join('')}`;
const decodePath = (out: string, text: string): OwnPath => ({
  out: Number(out) as OwnPath['out'],
  points: [...text.matchAll(/([0-9a-s])([0-9a-s])(_?)/g)].map((m) => ({ x: (GRID.indexOf(m[1]) - 14) * 10, z: (GRID.indexOf(m[2]) - 14) * 10, ...(m[3] && { gap: true }) })),
});

/** Texto curto da pista: "obr8x5/15 A5p0 A4r0 B2x0:3 C1r1* R6,1,0". */
export function encodeTiles(b: TileBoard): string {
  const items = b.cells.flatMap((t, i) =>
    t ? [`${cellName(b, i)}${TILES[t.kind].code}${t.rot}${t.path ? encodePath(t.path) : ''}${t.greens ? `:${t.greens.toString(16)}` : ''}${t.checkpoint ? '*' : ''}`] : [],
  );
  if (b.room) items.push(`R${b.room.col},${b.room.row},${b.room.flip ? 1 : 0}`);
  return [`obr${b.cols}x${b.rows}/${b.rampDeg}`, ...items].join(' ');
}

export const emptyBoard = (cols = 7, rows = 5): TileBoard => ({ cols, rows, rampDeg: 15, cells: Array(cols * rows).fill(null), room: null });
export const roomFits = (b: Pick<TileBoard, 'cols' | 'rows'>, col: number, row: number): boolean => col >= 1 && row >= 0 && col + ROOM_COLS <= b.cols && row + ROOM_ROWS <= b.rows;

const BY_CODE = new Map(TILE_KINDS.map((k) => [TILES[k].code, k]));

export function decodeTiles(text: string): TileBoard | null {
  const [head, ...items] = text.trim().split(/\s+/);
  const size = /^obr(\d{1,2})x(\d)\/(15|20|25)$/.exec(head);
  if (!size || items.length > TILE_GRID.maxCols * TILE_GRID.maxRows + 1) return null;
  const [cols, rows, deg] = size.slice(1).map(Number);
  if (cols < TILE_GRID.min || rows < TILE_GRID.min || cols > TILE_GRID.maxCols || rows > TILE_GRID.maxRows) return null;
  const board: TileBoard = { ...emptyBoard(cols, rows), rampDeg: deg as TileBoard['rampDeg'] };
  for (const item of items) {
    const r = /^R(\d),(\d),([01])$/.exec(item);
    if (r) {
      const [col, row] = [Number(r[1]), Number(r[2])];
      if (board.room || !roomFits(board, col, row)) return null;
      board.room = { col, row, flip: r[3] === '1' };
      continue;
    }
    const m = /^([A-L])([1-9])([a-z]{1,2})([0-3])(?:=([013])((?:[0-9a-s]{2}_?){1,12}))?(?::([1-9a-f]))?(\*?)$/.exec(item);
    const kind = m && BY_CODE.get(m[3]);
    if (!m || !kind || (kind === 'own') !== Boolean(m[6])) return null;
    const [col, row] = [COLUMNS.indexOf(m[1]), Number(m[2]) - 1];
    const cell = row * cols + col;
    if (col >= cols || row >= rows || board.cells[cell]) return null;
    if (kind === 'start' && board.cells.some((t) => t?.kind === 'start')) return null;
    board.cells[cell] = {
      kind,
      rot: Number(m[4]) as Heading,
      ...(m[6] && { path: decodePath(m[5], m[6]) }),
      ...(m[7] && isCrossing(kind) && { greens: Number.parseInt(m[7], 16) }),
      ...(m[8] && { checkpoint: true }),
    };
  }
  return board;
}

export interface ObrRun {
  points: number;
  /** Quanto disso veio da partida e dos ladrilhos até os marcadores laranja. */
  tilePoints: number;
  /** Tentativa no trecho atual, contando de 1. */
  attempt: number;
  /** Ladrilhos com pontos já superados, pelo lugar no caminho. */
  scored: number[];
  step: number;
  steps: number;
  failures: number;
  finished: boolean;
  /** Parado na chegada: quanto falta para valer, em segundos. */
  finishWaitSec: number | null;
}

const FINISH_STOP_SEC = 5;

/** Acompanha o robô ladrilho por ladrilho e conta os pontos como o juiz. */
export class TileRun {
  readonly lapTimesSec: number[] = [];
  invalidLaps = 0;
  progress = 0;
  skipped = false;
  backwards = false;
  private step = 0;
  private readonly keys = new Set<string>();
  private readonly scored: number[] = [];
  private failures = 0;
  private tilePoints = 0;
  /** Último marcador que já valeu pontos, e as falhas desde ele. */
  private marker = 0;
  private tries = 0;
  private stillSec = 0;
  private finishPoints = 0;
  private offSec = 0;
  private startSec = 0;
  private lastSec = 0;

  constructor(private readonly board: TileBoard) {}

  private get route(): TileRoute {
    return tileRoute(this.board);
  }

  private isIn(step: TileStep | undefined, xMm: number, zMm: number): boolean {
    if (!step) return false;
    const cell = cellAt(this.board, xMm, zMm);
    return step.cell >= 0 ? cell === step.cell : inRoom(this.board, cell);
  }

  lapTimeSec(nowSec: number): number {
    const { closed } = this.route;
    return !closed && this.lapTimesSec.length > 0 ? this.lapTimesSec[0] : nowSec - this.startSec;
  }

  update(xMm: number, zMm: number, nowSec: number, speedMs = 0): void {
    const { steps, closed } = this.route;
    const dt = nowSec - this.lastSec;
    this.lastSec = nowSec;
    if (steps.length === 0) return;
    const here = steps[this.step];
    const following = this.step + 1 < steps.length ? steps[this.step + 1] : closed ? steps[0] : undefined;
    if (this.isIn(following, xMm, zMm) && !this.isIn(here, xMm, zMm)) {
      const key = stepKey(here);
      if (here.points > 0 && !this.keys.has(key)) {
        this.keys.add(key);
        this.scored.push(this.step);
      }
      if (this.step === 0 && this.tilePoints === 0) this.tilePoints = START_POINTS;
      this.step = (this.step + 1) % steps.length;
      if (this.step > this.marker && steps[this.step].checkpoint) {
        this.tilePoints += TRY_POINTS[Math.min(this.tries, 3)] * tilesBetween(steps, this.marker, this.step);
        this.marker = this.step;
        this.tries = 0;
      }
      if (this.step === 0) {
        this.lapTimesSec.push(nowSec - this.startSec);
        this.startSec = nowSec;
      }
    }
    const now = steps[this.step];
    this.offSec = this.isIn(now, xMm, zMm) ? 0 : this.offSec + dt;
    this.skipped = this.offSec > 0.5;
    this.backwards = this.skipped && this.step > 0 && this.isIn(steps[this.step - 1], xMm, zMm);
    this.progress = this.step / steps.length;
    if (now.kind !== 'finish') return;
    const { x, z } = tileCenter(this.board, now.cell);
    const near = Math.hypot(x - xMm, z - zMm) <= 110;
    if (!near) return;
    if (this.lapTimesSec.length === 0) this.lapTimesSec.push(nowSec - this.startSec);
    this.progress = 1;
    this.stillSec = Math.abs(speedMs) < 0.02 ? this.stillSec + dt : 0;
    if (this.stillSec >= FINISH_STOP_SEC && this.finishPoints === 0) this.finishPoints = Math.max(0, now.points - 5 * this.failures);
  }

  /** Falha de progresso: recomeça no último marcador, sem perder os pontos já ganhos. */
  retry(): { xMm: number; zMm: number; yawRad: number; yMm: number } | null {
    const { steps } = this.route;
    if (this.finishPoints > 0 || steps.length === 0) return null;
    this.failures++;
    this.tries++;
    while (this.step > 0 && !steps[this.step].checkpoint) this.step--;
    this.offSec = 0;
    this.stillSec = 0;
    const at = steps[this.step];
    const { x, z } = tileCenter(this.board, at.cell);
    return { xMm: x, zMm: z, yawRad: headingYaw(at.heading), yMm: Math.max(at.from, at.to) };
  }

  report(): ObrRun {
    const { steps } = this.route;
    const atFinish = steps[this.step]?.kind === 'finish' && this.lapTimesSec.length > 0;
    return {
      points: this.scored.reduce((n, i) => n + steps[i].points, 0) + this.tilePoints + this.finishPoints,
      tilePoints: this.tilePoints,
      attempt: this.tries + 1,
      scored: [...this.scored],
      step: this.step,
      steps: steps.length,
      failures: this.failures,
      finished: this.finishPoints > 0,
      finishWaitSec: atFinish && this.finishPoints === 0 ? Math.max(0, FINISH_STOP_SEC - this.stillSec) : null,
    };
  }
}
