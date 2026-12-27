import { RESCUE_MM, type RescueRoom } from './rescueRoom.js';
import type { TrackPoint2D } from './lineTrack.js';

// Pista por ladrilhos, nas medidas do manual da OBR 2026 (modalidade prática, regional e estadual):
// ladrilho de 30 × 30 cm, rampa de até 25°, gangorra de 20° com pivô no meio, lombada de até 1 cm,
// obstáculo de 15 cm de altura, passagem de 25 × 25 cm, marca verde de 25 mm e faixa vermelha na chegada.

export const TILE_MM = 300;
const HALF = TILE_MM / 2;
/** Folga em volta dos ladrilhos: o robô precisa dela para virar e desviar na beirada. */
const MARGIN_MM = 100;
export const TILE_GRID = { min: 3, maxCols: 8, maxRows: 6 } as const;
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
  | 'saw' | 'arch' | 'spike' | 'gapCurve' | 'bumpCurve' | 'bumpSkew' | 'debris' | 'corridor';

export interface Tile {
  kind: TileKind;
  /** Quartos de volta no sentido do relógio. */
  rot: Heading;
  /** Só cruzamentos: um bit por canto do cruzamento, já girado com o ladrilho. */
  greens?: number;
  checkpoint?: boolean;
}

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
}

export const TILES: Record<TileKind, TileInfo> = {
  start: { name: 'Partida', code: 'p', arms: [0, 2], points: 0 },
  finish: { name: 'Chegada', code: 'f', arms: [2], points: 60 },
  straight: { name: 'Reta', code: 'r', arms: [0, 2], points: 0 },
  curve: { name: 'Curva suave', code: 'c', arms: [1, 2], points: 0 },
  corner: { name: 'Curva de 90°', code: 'q', arms: [1, 2], points: 0 },
  zigzag: { name: 'Zigue-zague', code: 'z', arms: [0, 2], points: 0 },
  wave: { name: 'Curva em S', code: 'w', arms: [0, 2], points: 0 },
  detour: { name: 'Desvio quadrado', code: 'd', arms: [0, 2], points: 0 },
  gap: { name: 'Gap', code: 'g', arms: [0, 2], points: 10 },
  gaps: { name: 'Dois gaps', code: 'h', arms: [0, 2], points: 10 },
  obstacle: { name: 'Obstáculo', code: 'o', arms: [0, 2], points: 20 },
  bump: { name: 'Lombada', code: 'l', arms: [0, 2], points: 10 },
  bumps: { name: 'Várias lombadas', code: 'm', arms: [0, 2], points: 10 },
  gate: { name: 'Passagem', code: 'a', arms: [0, 2], points: 0 },
  seesaw: { name: 'Gangorra', code: 's', arms: [0, 2], points: 20 },
  ramp: { name: 'Rampa', code: 'u', arms: [0, 2], points: 10 },
  cross: { name: 'Cruzamento', code: 'x', arms: [0, 1, 2, 3], points: 10 },
  tee: { name: 'Cruzamento em T', code: 't', arms: [1, 2, 3], points: 10 },
  // Variações para treinar. As que não estão no manual não valem pontos.
  saw: { name: 'Dente de serra', code: 'e', arms: [0, 2], points: 0 },
  arch: { name: 'Meia-lua', code: 'b', arms: [0, 2], points: 0 },
  spike: { name: 'Curva em V', code: 'v', arms: [0, 2], points: 0 },
  gapCurve: { name: 'Curva com gap', code: 'j', arms: [1, 2], points: 10 },
  bumpCurve: { name: 'Lombada na curva', code: 'k', arms: [1, 2], points: 10 },
  bumpSkew: { name: 'Lombada torta', code: 'i', arms: [0, 2], points: 10 },
  debris: { name: 'Detritos', code: 'n', arms: [0, 2], points: 0 },
  corridor: { name: 'Corredor', code: 'y', arms: [0, 2], points: 0 },
};
export const TILE_KINDS = Object.keys(TILES) as TileKind[];

const AHEAD: Record<Heading, TrackPoint2D> = { 0: { x: 0, z: -1 }, 1: { x: 1, z: 0 }, 2: { x: 0, z: 1 }, 3: { x: -1, z: 0 } };
const turn = (h: number, by: number): Heading => ((((h + by) % 4) + 4) % 4) as Heading;
/** Direção no mesmo ângulo que o resto da arena usa. */
export const headingYaw = (h: Heading): number => (h === 0 ? 0 : -(h * Math.PI) / 2);

export const boardSize = (b: Pick<TileBoard, 'cols' | 'rows'>) => ({ width: b.cols * TILE_MM + 2 * MARGIN_MM, depth: b.rows * TILE_MM + 2 * MARGIN_MM });
export const tileCenter = (b: Pick<TileBoard, 'cols' | 'rows'>, cell: number): TrackPoint2D => ({
  x: ((cell % b.cols) - (b.cols - 1) / 2) * TILE_MM,
  z: (Math.floor(cell / b.cols) - (b.rows - 1) / 2) * TILE_MM,
});
export const cellName = (b: Pick<TileBoard, 'cols'>, cell: number): string => `${'ABCDEFGH'[cell % b.cols]}${Math.floor(cell / b.cols) + 1}`;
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
};
const STRAIGHT: Stroke = [s(0, HALF), s(0, -HALF)];
const armEnd = (h: Heading) => s(AHEAD[h].x * HALF, AHEAD[h].z * HALF);

/** A linha dentro do ladrilho, de um lado ao outro. Lados sem girar. */
function stroke(kind: TileKind, from: Heading, to: Heading): Stroke {
  if (kind === 'cross' || kind === 'tee') return [armEnd(from), s(0, 0), armEnd(to)];
  const shape = SHAPES[kind] ?? STRAIGHT;
  if (from === 2) return shape;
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
    const { arms, points } = TILES[tile.kind];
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
    else if (tile.kind === 'cross' || tile.kind === 'tee') {
      out = chosenWay(tile, local);
      if (!arms.includes(out)) {
        return done(out === local ? `${name}: sem marca verde, o robô deve seguir reto, e aqui não há linha em frente. Ponha uma marca.` : `${name}: a marca verde aponta para um lado sem linha.`);
      }
    } else out = arms.find((a) => a !== turn(local, 2))!;

    const from = height;
    if (tile.kind === 'ramp') height += local === 0 ? rise : -rise;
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

const SCORING = (k: TileStep['kind']) => k !== 'room' && k !== 'finish' && TILES[k].points > 0;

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
    if (t.kind === 'ramp' && next?.kind === 'ramp' && Math.sign(t.to - t.from) !== Math.sign(next.to - next.from)) {
      out.push(`${cellName(b, next.cell)}: o manual não deixa uma descida logo depois da subida. Ponha um ladrilho plano entre elas.`);
    }
    if (t.checkpoint && SCORING(t.kind)) out.push(`${cellName(b, t.cell)}: o marcador laranja não pode ficar em ladrilho que vale pontos.`);
  });
  const off = b.cells.flatMap((t, i) => (t && !inRoom(b, i) && !steps.some((p) => p.cell === i) ? [cellName(b, i)] : []));
  if (off.length > 0) out.push(`Fora do caminho do robô: ${off.join(', ')}.`);
  return [...new Set(out)];
}

/** Cada perigo vale uma vez por direção. */
const stepKey = (t: TileStep) => `${t.cell}:${t.heading}`;
export const maxTilePoints = (b: TileBoard): number => tileRoute(b).steps.reduce((n, t) => n + t.points, 0);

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
    const line = stroke(step.kind, inArm, outArm);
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
    const crossing = tile.kind === 'cross' || tile.kind === 'tee';
    if (crossing) {
      for (const arm of TILES[tile.kind].arms) {
        if (!drawn.has(`${cell}:${arm}`)) branches.push([center, place(center, tile.rot, armEnd(arm).at)]);
      }
      for (let q = 0; q < 4; q++) {
        if (!((tile.greens ?? 0) & (1 << q))) continue;
        const side = [[1, -1], [1, 1], [-1, 1], [-1, -1]][q];
        greens.push({ ...place(center, tile.rot, [side[0] * 24.5, side[1] * 24.5]), yawRad: 0 });
      }
    } else if (!step) {
      const line = stroke(tile.kind, 2, 0);
      line.slice(0, -1).forEach((p, i) => {
        if (!p.hidden) branches.push([place(center, tile.rot, p.at), place(center, tile.rot, line[i + 1].at)]);
      });
    }
    if (step && (step.from > 0 || step.to > 0)) scene.raised.push({ ...center, heading, from: step.from, to: step.to });
    if (!step && tile.kind === 'ramp') scene.raised.push({ ...center, heading, from: 0, to: rampRise(b.rampDeg) });
    if (tile.kind === 'obstacle') obstacles.push(at());
    if (tile.kind === 'bump') scene.bumps.push(at());
    if (tile.kind === 'bumps') scene.bumps.push(at(0, 80), at(0, 0), at(0, -80));
    if (tile.kind === 'bumpCurve') {
      const middle = HALF - HALF * Math.SQRT1_2;
      scene.bumps.push({ ...at(middle, middle), yawRad: headingYaw(tile.rot) - Math.PI / 4 });
    }
    if (tile.kind === 'bumpSkew') scene.bumps.push({ ...at(), yawRad: headingYaw(tile.rot) + BUMP_SKEW, skew: BUMP_SKEW });
    if (tile.kind === 'debris') for (const [sx, sz, angle] of STICKS) scene.sticks.push({ ...at(sx, sz), yawRad: headingYaw(tile.rot) + angle });
    if (tile.kind === 'corridor') for (const side of [-1, 1]) scene.walls.push(at((side * (CORRIDOR_MM.inside + CORRIDOR_MM.thick)) / 2));
    if (tile.kind === 'gate') scene.gates.push(at());
    if (tile.kind === 'seesaw') scene.seesaws.push(at());
    if (tile.kind === 'finish') scene.finish = at();
    if (tile.checkpoint) scene.checkpoints.push(at(118, 118));
  });
  return { points, visible, obstacles, branches, greens, room, board: boardSize(b), tiles: scene };
}

/** Texto curto da pista: "obr8x5/15 A5p0 A4r0 B2x0:3 C1r1* R6,1,0". */
export function encodeTiles(b: TileBoard): string {
  const items = b.cells.flatMap((t, i) =>
    t ? [`${cellName(b, i)}${TILES[t.kind].code}${t.rot}${t.greens ? `:${t.greens.toString(16)}` : ''}${t.checkpoint ? '*' : ''}`] : [],
  );
  if (b.room) items.push(`R${b.room.col},${b.room.row},${b.room.flip ? 1 : 0}`);
  return [`obr${b.cols}x${b.rows}/${b.rampDeg}`, ...items].join(' ');
}

export const emptyBoard = (cols = 7, rows = 5): TileBoard => ({ cols, rows, rampDeg: 15, cells: Array(cols * rows).fill(null), room: null });
export const roomFits = (b: Pick<TileBoard, 'cols' | 'rows'>, col: number, row: number): boolean => col >= 1 && row >= 0 && col + ROOM_COLS <= b.cols && row + ROOM_ROWS <= b.rows;

const BY_CODE = new Map(TILE_KINDS.map((k) => [TILES[k].code, k]));

export function decodeTiles(text: string): TileBoard | null {
  const [head, ...items] = text.trim().split(/\s+/);
  const size = /^obr(\d)x(\d)\/(15|20|25)$/.exec(head);
  if (!size || items.length > 60) return null;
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
    const m = /^([A-H])([1-6])([a-z])([0-3])(?::([1-9a-f]))?(\*?)$/.exec(item);
    const kind = m && BY_CODE.get(m[3]);
    if (!m || !kind) return null;
    const [col, row] = ['ABCDEFGH'.indexOf(m[1]), Number(m[2]) - 1];
    const cell = row * cols + col;
    if (col >= cols || row >= rows || board.cells[cell]) return null;
    if (kind === 'start' && board.cells.some((t) => t?.kind === 'start')) return null;
    board.cells[cell] = {
      kind,
      rot: Number(m[4]) as Heading,
      ...(m[5] && (kind === 'cross' || kind === 'tee') && { greens: Number.parseInt(m[5], 16) }),
      ...(m[6] && { checkpoint: true }),
    };
  }
  return board;
}

export interface ObrRun {
  points: number;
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
      this.step = (this.step + 1) % steps.length;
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
      points: this.scored.reduce((n, i) => n + steps[i].points, 0) + this.finishPoints,
      scored: [...this.scored],
      step: this.step,
      steps: steps.length,
      failures: this.failures,
      finished: this.finishPoints > 0,
      finishWaitSec: atFinish && this.finishPoints === 0 ? Math.max(0, FINISH_STOP_SEC - this.stillSec) : null,
    };
  }
}

export interface TileTemplate {
  id: string;
  name: string;
  code: string;
}

/** Pistas prontas para treinar, da mais simples à que tem de tudo. */
export const TILE_TEMPLATES: TileTemplate[] = [
  { id: 'facil', name: 'Fácil: gaps, lombadas e curvas', code: 'obr7x5/15 A5p0 A4g0 A3l0 A2r0* A1q0 B1r1 C1z1 D1q1 D2r0 D3q3 E3g1 F3r1* G3q1 G4l0 G5f2' },
  { id: 'medio', name: 'Médio: rampa, marca verde e gangorra', code: 'obr7x5/15 A5p0 A4u0 A3r0 A2u2 A1c0 B1r1* C1o1 D1t0:4 D2s0 D3r0* D4g0 D5q3 E5l1 F5w1 G5q2 G4r0 G3f0' },
  {
    id: 'dificil',
    name: 'Difícil: passagem, beco sem saída e obstáculo',
    code: 'obr8x6/20 A6p0 A5u0 A4l0 A3r0 A2u2 A1q0 B1h1 C1a1 D1r1* E1t0:4 E2s0 E3x0 E4r0* E5x0:2 E6t2:6 F5o1 G5r1* H5q2 H4g0 H3w0 H2r0* H1f0',
  },
  { id: 'curvas', name: 'Médio: serra, meia-lua e curva em V', code: 'obr7x5/15 A5p0 A4e0 A3b0 A2v0 A1j0 B1r1* C1k1 C2i0 C3n0 C4y0 C5c3 D5r1* E5k2 E4g0 E3b2 E2e0 E1f0' },
  { id: 'armadilhas', name: 'Difícil: detritos e corredor no alto', code: 'obr8x6/20 A6p0 A5i0 A4u0 A3r0* A2n0 A1q0 B1y1 C1u3 D1r1* E1k1 E2e0 E3m0 E4j3 F4i1 G4r1* H4q2 H3s0 H2r0* H1f0' },
  { id: 'resgate', name: 'Completa: percurso e Sala de Resgate', code: 'obr8x5/15 A5p0 A4g0 A3l0 A2r0* A1q0 B1o1 C1r1 D1r1* E1r1 E4r1* D4l1 C4g1 B4f3 R5,0,0' },
  { id: 'volta', name: 'Treino em voltas', code: 'obr5x4/15 A3p0 A2r0 A1c0 B1r1 C1g1 D1l1 E1c1 E2r0 E3s0 E4c2 D4z1 C4r1 B4d1 A4c3' },
  { id: 'volta-dificil', name: 'Treino em voltas, com lombadas', code: 'obr5x4/15 A3p0 A2e0 A1c0 B1i1 C1r1 D1m1 E1k1 E2b0 E3r0 E4c2 D4v1 C4n1 B4r1 A4c3' },
];
