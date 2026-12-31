import { ROOM_COLS, ROOM_ROWS, TILES, emptyBoard, inRoom, tileRoute, type Heading, type Tile, type TileBoard, type TileKind } from './trackTiles.js';

// Sorteia uma pista inteira, como a que a equipe só conhece na hora da prova.

export type DrawLevel = 'facil' | 'medio' | 'dificil' | 'completa';
export const DRAW_LEVELS: Record<DrawLevel, string> = {
  facil: 'Fácil',
  medio: 'Média',
  dificil: 'Difícil',
  completa: 'Com Sala de Resgate',
};

interface Recipe {
  cols: number;
  rows: number;
  /** Ladrilhos no caminho, do menor ao maior. */
  length: readonly [number, number];
  lines: TileKind[];
  curves: TileKind[];
  hazards: TileKind[];
  /** De cada dez lugares possíveis, quantos levam um perigo. */
  density: number;
  ramps: number;
  crossings: number;
}

const RECIPES: Record<DrawLevel, Recipe> = {
  facil: { cols: 6, rows: 5, length: [13, 17], lines: ['straight', 'straight', 'wave', 'zigSoft', 'detour'], curves: ['curve', 'curve', 'chamfer', 'corner'], hazards: ['gapShort', 'gap', 'bump', 'gate'], density: 5, ramps: 0, crossings: 1 },
  medio: { cols: 7, rows: 6, length: [19, 25], lines: ['straight', 'straight', 'zigzag', 'arch', 'stairs', 'weave', 'arrow'], curves: ['curve', 'corner', 'corner', 'chamfer', 'step'], hazards: ['gap', 'gaps', 'gapOff', 'bump', 'bumps', 'bumpSkew', 'obstacle', 'gate', 'seesaw'], density: 6, ramps: 1, crossings: 2 },
  dificil: { cols: 9, rows: 7, length: [30, 38], lines: ['straight', 'saw', 'spike', 'sharpS', 'crenel', 'stairs', 'zigTight'], curves: ['corner', 'corner', 'step', 'longWay', 'diagonal', 'curve'], hazards: ['gap', 'gaps3', 'gaps', 'bumps', 'bumpsSkew', 'obstacle', 'seesaw', 'gate', 'roundAhead'], density: 7, ramps: 2, crossings: 4 },
  completa: { cols: 9, rows: 6, length: [15, 22], lines: ['straight', 'straight', 'zigzag', 'arch', 'stairs'], curves: ['curve', 'corner', 'corner', 'chamfer'], hazards: ['gap', 'gaps', 'bump', 'bumps', 'obstacle', 'seesaw', 'gate'], density: 6, ramps: 1, crossings: 2 },
};

/** Números de 0 a 1 que dependem só da semente: a mesma semente dá a mesma pista. */
function dice(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CALM_CURVES: TileKind[] = ['curve', 'corner'];
const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
interface Stop {
  cell: number;
  /** Direção em que a linha entra. */
  heading: Heading;
}

/** Caminho que não se cruza, da entrada até `ends` aceitar. Null quando não acha em pouco tempo. */
function walk(b: TileBoard, from: Stop, busy: Set<number>, ends: (path: Stop[]) => boolean, longest: number, rnd: () => number): Stop[] | null {
  let budget = 4000;
  const path: Stop[] = [];
  const go = (at: Stop): boolean => {
    if (budget-- <= 0) return false;
    path.push(at);
    busy.add(at.cell);
    if (ends(path)) return true;
    if (path.length < longest) {
      const turns = [0, 0, 1, 3].map((t) => ({ t, w: rnd() })).sort((p, q) => p.w - q.w);
      const tried = new Set<number>();
      for (const { t } of turns) {
        if (tried.has(t)) continue;
        tried.add(t);
        const heading = ((at.heading + t) % 4) as Heading;
        const [col, row] = [(at.cell % b.cols) + STEP[heading][0], Math.floor(at.cell / b.cols) + STEP[heading][1]];
        const cell = row * b.cols + col;
        if (col < 0 || row < 0 || col >= b.cols || row >= b.rows || busy.has(cell) || inRoom(b, cell)) continue;
        if (go({ cell, heading })) return true;
      }
    }
    path.pop();
    busy.delete(at.cell);
    return false;
  };
  return go(from) ? path : null;
}

/** O ladrilho que liga a entrada à saída, no giro certo. */
const placed = (kind: TileKind, heading: Heading, out: Heading): Tile => {
  // Os ladrilhos retos entram por baixo sem girar; as curvas saem para a direita
  const right = (out - heading + 4) % 4 === 1;
  return { kind, rot: (out === heading || right ? heading : (heading + 1) % 4) as Heading };
};

function fill(b: TileBoard, stops: Stop[], r: Recipe, rnd: () => number, first: boolean, last: boolean): void {
  const pick = <T,>(list: readonly T[]): T => list[Math.floor(rnd() * list.length)];
  const n = stops.length;
  const outOf = (i: number): Heading => stops[i + 1]?.heading ?? stops[i].heading;
  const straight = (i: number) => outOf(i) === stops[i].heading;
  const free = (i: number) => i > (first ? 0 : -1) && i < n - (last ? 1 : 0) && !b.cells[stops[i].cell];
  const put = (i: number, kind: TileKind, more: Partial<Tile> = {}) => (b.cells[stops[i].cell] = { ...placed(kind, stops[i].heading, outOf(i)), ...more });
  // A partida já aponta para o segundo ladrilho
  if (first) b.cells[stops[0].cell] = { kind: 'start', rot: outOf(0) };
  if (last) b.cells[stops[n - 1].cell] = { kind: 'finish', rot: stops[n - 1].heading };

  // Rampas em pares: sobe, anda no alto e desce, sempre com um ladrilho plano no meio
  let from = 1;
  for (let k = 0; k < r.ramps; k++) {
    const pairs: Array<[number, number]> = [];
    for (let i = from; i < n - 3; i++) for (let j = i + 2; j < Math.min(i + 5, n - 1); j++) if (free(i) && free(j) && straight(i) && straight(j)) pairs.push([i, j]);
    if (pairs.length === 0) break;
    const [i, j] = pick(pairs);
    put(i, 'ramp');
    // De quem desce, a rampa está virada ao contrário
    b.cells[stops[j].cell] = { kind: 'ramp', rot: ((stops[j].heading + 2) % 4) as Heading };
    for (let m = i + 1; m < j; m++) put(m, straight(m) ? 'straight' : 'corner');
    from = j + 2;
  }

  // Cruzamentos: nas curvas, a marca verde mostra o lado; nas retas, sem marca, segue em frente
  const special = (i: number) => i >= 0 && i < n && b.cells[stops[i].cell] !== null;
  const room = stops.map((_, i) => i).filter((i) => free(i) && i > 1);
  for (let k = 0; k < r.crossings && room.length > 0; k++) {
    const i = room.splice(Math.floor(rnd() * room.length), 1)[0];
    if (!free(i) || special(i - 1) || special(i + 1)) continue;
    const turn = (outOf(i) - stops[i].heading + 4) % 4;
    // Sem girar o ladrilho: canto 1 é a direita de quem sobe, canto 2 é a esquerda
    b.cells[stops[i].cell] = { kind: 'cross', rot: stops[i].heading, ...(turn && { greens: turn === 1 ? 2 : 4 }) };
  }

  let plain = 0;
  let sinceMark = 0;
  for (let i = 0; i < n; i++) {
    sinceMark++;
    if (!free(i)) continue;
    const before = i > 0 ? b.cells[stops[i - 1].cell] : null;
    const afterHazard = before !== null && (TILES[before.kind].points > 0 || before.kind === 'gate');
    // Antes de rampa ou cruzamento e logo depois de um perigo, o robô precisa de um ladrilho para se acertar na linha
    const nextHard = special(i + 1) && b.cells[stops[i + 1].cell]!.kind !== 'finish';
    const lined = i === 0 || straight(i - 1);
    if (straight(i) && !afterHazard && !nextHard && rnd() * 10 < r.density) {
      const kind = pick(r.hazards);
      // Gap só depois de uma reta: o manual pede linha reta antes dele
      put(i, TILES[kind].gapMm && !lined ? 'straight' : kind);
      continue;
    }
    // Um marcador laranja a cada quatro ladrilhos, mais ou menos, e sempre em ladrilho sem pontos
    const mark = sinceMark >= 4 && i < n - 1;
    if (mark) sinceMark = 0;
    const calm = mark || nextHard || afterHazard || plain++ % 2 === 0;
    put(i, straight(i) ? (calm ? 'straight' : pick(r.lines)) : nextHard ? pick(CALM_CURVES) : pick(r.curves), mark ? { checkpoint: true } : {});
  }
}

/** Pista sorteada, sempre completa e dentro do manual. */
export function drawTiles(level: DrawLevel, seed: number): TileBoard {
  const r = RECIPES[level];
  const rnd = dice(seed);
  for (;;) {
    const b: TileBoard = { ...emptyBoard(r.cols, r.rows), rampDeg: level === 'dificil' ? 20 : 15 };
    const any = () => Math.floor(rnd() * r.cols * r.rows);
    const length = r.length[0] + Math.floor(rnd() * (r.length[1] - r.length[0] + 1));
    const busy = new Set<number>();
    if (level === 'completa') {
      const flip = rnd() < 0.5;
      const row = Math.floor(rnd() * (r.rows - ROOM_ROWS + 1));
      b.room = { col: r.cols - ROOM_COLS, row, flip };
      const [top, bottom] = [row * r.cols + b.room.col - 1, (row + ROOM_ROWS - 1) * r.cols + b.room.col - 1];
      const [enter, leave] = flip ? [bottom, top] : [top, bottom];
      busy.add(leave);
      const start = any();
      if (inRoom(b, start) || busy.has(start)) continue;
      // Entra na sala andando para a direita
      const to = walk(b, { cell: start, heading: Math.floor(rnd() * 4) as Heading }, busy, (p) => p.length >= length && p.at(-1)!.cell === enter && p.at(-1)!.heading === 1, r.length[1], rnd);
      if (!to) continue;
      const back = walk(b, { cell: leave, heading: 3 }, busy, (p) => p.length >= 4, 6, rnd);
      if (!back) continue;
      fill(b, to, r, rnd, true, false);
      fill(b, back, { ...r, ramps: 0, crossings: 0 }, rnd, false, true);
    } else {
      const path = walk(b, { cell: any(), heading: Math.floor(rnd() * 4) as Heading }, busy, (p) => p.length >= length, r.length[1], rnd);
      if (!path) continue;
      fill(b, path, r, rnd, true, true);
    }
    if (tileRoute(b).problem === null) return b;
  }
}
