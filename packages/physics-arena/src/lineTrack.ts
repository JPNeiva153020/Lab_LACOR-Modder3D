import { RESCUE_ROOM, roomFloorColor, type RescueRoom } from './rescueRoom.js';
import { FINISH_STRIPE_MM, TILE_MM, decodeTiles, encodeTiles, headingYaw, layoutTiles, tileCenter, type TileBoard, type TileScene } from './trackTiles.js';
import type { LineTrackTemplateId, Rgb } from './types.js';

export interface TrackPoint2D {
  x: number; // mm
  z: number; // mm
}

export interface TrackControlPoint extends TrackPoint2D {
  /** Canto vivo, como as curvas de 90° da OBR. */
  sharp?: boolean;
  /** A linha some por uns 6 cm no meio do trecho que sai deste ponto. */
  gap?: boolean;
  /** Uma caixa em cima da linha, no meio do trecho que sai deste ponto. */
  obstacle?: boolean;
  /** Vira um cruzamento, com a marca verde do lado para onde o robô deve ir. Só em canto vivo. */
  green?: boolean;
  /** Uma rampa que sobe e desce, no meio do trecho reto que sai deste ponto. */
  ramp?: boolean;
  /** Sem linha no trecho todo que sai deste ponto, como dentro da Sala de Resgate. */
  hidden?: boolean;
}

export interface CustomTrack {
  points: TrackControlPoint[];
  /** Pista montada por ladrilhos: quando existe, vale no lugar dos pontos. */
  tiles?: TileBoard;
}

/** Uma pista pronta ou uma desenhada. */
export type TrackRef = LineTrackTemplateId | CustomTrack;

export const TRACK_BOARD_WIDTH_MM = 2200;
export const TRACK_BOARD_DEPTH_MM = 1500;
export const TRACK_LINE_WIDTH_MM = 24;

type ReadyTrackId = Exclude<LineTrackTemplateId, 'custom'>;

export const LINE_TRACK_TEMPLATES: Record<
  ReadyTrackId,
  { id: ReadyTrackId; name: string; controlPoints: TrackControlPoint[]; room?: RescueRoom }
> = {
  chicane_s: {
    id: 'chicane_s',
    name: 'Chicanes & S Técnico (Padrão)',
    controlPoints: [
      { x: -620, z: 240 },
      { x: -620, z: 0 },
      { x: -620, z: -260 },
      { x: -520, z: -490 },
      { x: -160, z: -530 },
      { x: 240, z: -500 },
      { x: 580, z: -420 },
      { x: 640, z: -180 },
      { x: 400, z: -40 },
      { x: 380, z: 140 },
      { x: 640, z: 280 },
      { x: 560, z: 480 },
      { x: 160, z: 530 },
      { x: -280, z: 520 },
      { x: -550, z: 450 },
    ],
  },
  oval_fast: {
    id: 'oval_fast',
    name: 'Oval Alta Velocidade (Treino PID)',
    controlPoints: [
      { x: -620, z: 260 },
      { x: -620, z: 0 },
      { x: -620, z: -260 },
      { x: -460, z: -510 },
      { x: 0, z: -540 },
      { x: 460, z: -510 },
      { x: 680, z: -260 },
      { x: 700, z: 0 },
      { x: 680, z: 260 },
      { x: 460, z: 510 },
      { x: 0, z: 540 },
      { x: -460, z: 510 },
    ],
  },
  mnr_challenge: {
    id: 'mnr_challenge',
    name: 'Desafio MNR (Curvas Fechadas)',
    controlPoints: [
      { x: -620, z: 240 },
      { x: -620, z: 0 },
      { x: -620, z: -260 },
      { x: -480, z: -500 },
      { x: -160, z: -440 },
      { x: 0, z: -180 },
      { x: 240, z: -480 },
      { x: 640, z: -440 },
      { x: 680, z: -80 },
      { x: 360, z: 60 },
      { x: 660, z: 320 },
      { x: 420, z: 530 },
      { x: -40, z: 360 },
      { x: -320, z: 530 },
      { x: -560, z: 440 },
    ],
  },
  obr_90: {
    id: 'obr_90',
    name: 'Curvas de 90° e falhas na linha (estilo OBR)',
    controlPoints: [
      { x: -620, z: 240, sharp: true },
      { x: -620, z: -440, sharp: true, gap: true },
      { x: -60, z: -440, sharp: true },
      { x: -60, z: -60, sharp: true },
      { x: 320, z: -60, sharp: true },
      { x: 320, z: -440, sharp: true },
      { x: 720, z: -440, sharp: true, gap: true },
      { x: 720, z: 440, sharp: true },
      { x: -620, z: 440, sharp: true },
    ],
  },
  obr_completa: {
    id: 'obr_completa',
    name: 'Cruzamento, falhas e obstáculo (estilo OBR)',
    controlPoints: [
      { x: -620, z: 240, sharp: true },
      { x: -620, z: -440, sharp: true, gap: true },
      { x: -100, z: -440, sharp: true },
      { x: -100, z: 440, sharp: true },
      { x: 700, z: 440, sharp: true, obstacle: true },
      { x: 700, z: -200, sharp: true },
      { x: -360, z: -200, sharp: true, gap: true },
      { x: -360, z: 440, sharp: true },
      { x: -620, z: 440, sharp: true },
    ],
  },
  obr_verde: {
    id: 'obr_verde',
    name: 'Marca verde e rampa (estilo OBR)',
    controlPoints: [
      { x: -620, z: 240, sharp: true },
      { x: -620, z: -440, sharp: true, green: true, ramp: true },
      { x: 700, z: -440, sharp: true },
      { x: 700, z: 0, sharp: true, green: true },
      { x: 0, z: 0, sharp: true, green: true },
      { x: 0, z: 440, sharp: true, gap: true },
      { x: -620, z: 440, sharp: true },
    ],
  },
  obr_resgate: {
    id: 'obr_resgate',
    name: 'Sala de Resgate com vítimas (estilo OBR)',
    room: RESCUE_ROOM,
    controlPoints: [
      { x: -620, z: 240, sharp: true },
      { x: -620, z: -440, sharp: true },
      { x: 108, z: -440, sharp: true, hidden: true },
      { x: 560, z: -440, sharp: true, hidden: true },
      { x: 560, z: 440, sharp: true, hidden: true },
      { x: 108, z: 440, sharp: true },
      { x: -620, z: 440, sharp: true },
    ],
  },
};

/** Pistas só de linha. A Sala de Resgate precisa de um robô com garra. */
export const LINE_ONLY_TRACKS = Object.values(LINE_TRACK_TEMPLATES).filter((t) => !t.room);

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

export interface TrackLayout {
  /** Centro da linha, em ordem de percurso. A pista é fechada. */
  points: TrackPoint2D[];
  /** false no trecho i → i+1 onde a linha some. */
  visible: boolean[];
  /** Caixas no caminho; yawRad acompanha a direção da linha. */
  obstacles: Array<TrackPoint2D & { yawRad: number; y?: number }>;
  /** Braços sem saída dos cruzamentos com marca verde. */
  branches: Array<[TrackPoint2D, TrackPoint2D]>;
  /** Centro de cada quadrado verde; yawRad acompanha a linha de chegada. */
  greens: Array<TrackPoint2D & { yawRad: number }>;
  /** Centro de cada rampa; yawRad aponta para onde o robô segue. */
  ramps: Array<TrackPoint2D & { yawRad: number }>;
  room: RescueRoom | null;
  /** Tamanho da mesa. */
  board: { width: number; depth: number };
  /** Só nas pistas por ladrilhos. */
  tiles: TileScene | null;
}

/** Medidas da rampa: subida, topo plano e descida. Dá uma inclinação de 15°. */
export const TRACK_RAMP_MM = { slope: 240, top: 100, height: 64, width: 240 } as const;
export const TRACK_RAMP_LENGTH_MM = TRACK_RAMP_MM.slope * 2 + TRACK_RAMP_MM.top;
/** Trecho reto mínimo para caber uma rampa. */
export const MIN_RAMP_SEGMENT_MM = 640;
export const TRACK_GREEN_MM = 25;
const BRANCH_MM = 130;

/** Lado e altura da caixa que serve de obstáculo. */
export const TRACK_OBSTACLE_MM = { side: 100, height: 150 } as const;

const SAMPLES_PER_SEGMENT = 16;
/** Metade do trecho apagado; as pontas arredondadas da linha comem 12 mm de cada lado. */
const GAP_HALF_MM = 42;

const layouts = new Map<LineTrackTemplateId, TrackLayout>();
const customLayouts = new WeakMap<CustomTrack, TrackLayout>();

const controlPointsOf = (track: TrackRef): TrackControlPoint[] => {
  if (typeof track !== 'string') return track.points;
  return (track === 'custom' ? LINE_TRACK_TEMPLATES.chicane_s : LINE_TRACK_TEMPLATES[track]).controlPoints;
};

const roomOf = (track: TrackRef): RescueRoom | null =>
  typeof track === 'string' && track !== 'custom' ? (LINE_TRACK_TEMPLATES[track].room ?? null) : null;

/** Cruzamento em que a linha segue reto e para os dois lados; o verde diz qual lado vale. */
function greenCrossing(from: TrackPoint2D, at: TrackPoint2D, to: TrackPoint2D) {
  const length = Math.hypot(at.x - from.x, at.z - from.z);
  if (length < 1) return null;
  const ahead = { x: (at.x - from.x) / length, z: (at.z - from.z) / length };
  // Positivo quando a saída fica à direita de quem chega
  const turn = ahead.x * (to.z - at.z) - ahead.z * (to.x - at.x);
  if (Math.abs(turn) < 0.3 * Math.hypot(to.x - at.x, to.z - at.z)) return null;
  const sign = Math.sign(turn);
  const side = { x: -ahead.z * sign, z: ahead.x * sign };
  const end = (dir: TrackPoint2D, mm: number) => ({ x: at.x + dir.x * mm, z: at.z + dir.z * mm });
  const offset = (TRACK_LINE_WIDTH_MM + TRACK_GREEN_MM) / 2;
  const branches: TrackLayout['branches'] = [
    [at, end(ahead, BRANCH_MM)],
    [at, end(side, -BRANCH_MM)],
  ];
  return {
    branches,
    green: {
      x: at.x + (side.x - ahead.x) * offset,
      z: at.z + (side.z - ahead.z) * offset,
      yawRad: Math.atan2(-ahead.x, -ahead.z),
    },
  };
}

export function getTrackLayout(track: TrackRef = 'chicane_s'): TrackLayout {
  const cached = typeof track === 'string' ? layouts.get(track) : customLayouts.get(track);
  if (cached) return cached;
  if (typeof track !== 'string' && track.tiles) {
    const made: TrackLayout = { ...layoutTiles(track.tiles), ramps: [] };
    customLayouts.set(track, made);
    return made;
  }

  const control = controlPointsOf(track);
  const n = control.length;
  const points: TrackPoint2D[] = [];
  const visible: boolean[] = [];
  const obstacles: TrackLayout['obstacles'] = [];
  const branches: TrackLayout['branches'] = [];
  const greens: TrackLayout['greens'] = [];
  const ramps: TrackLayout['ramps'] = [];
  /** Vizinho espelhado: a curva sai do canto vivo em linha reta. */
  const mirror = (corner: TrackPoint2D, other: TrackPoint2D) => ({
    x: 2 * corner.x - other.x,
    z: 2 * corner.z - other.z,
  });
  for (let i = 0; i < n; i++) {
    const p1 = control[i];
    const p2 = control[(i + 1) % n];
    const p0 = p1.sharp ? mirror(p1, p2) : control[(i - 1 + n) % n];
    const p3 = p2.sharp ? mirror(p2, p1) : control[(i + 2) % n];
    const segment = Array.from({ length: SAMPLES_PER_SEGMENT + 1 }, (_, s) => {
      const t = s / SAMPLES_PER_SEGMENT;
      return { x: catmullRom(p0.x, p1.x, p2.x, p3.x, t), z: catmullRom(p0.z, p1.z, p2.z, p3.z, t) };
    });
    const reach = [0];
    for (let s = 1; s < segment.length; s++) {
      reach.push(reach[s - 1] + Math.hypot(segment[s].x - segment[s - 1].x, segment[s].z - segment[s - 1].z));
    }
    const middle = reach[SAMPLES_PER_SEGMENT] / 2;
    if (p1.obstacle) {
      const s = reach.findIndex((r) => r >= middle);
      const [a, b] = [segment[s - 1] ?? segment[0], segment[s]];
      obstacles.push({ ...b, yawRad: Math.atan2(a.x - b.x, a.z - b.z) });
    }
    const chord = Math.hypot(p2.x - p1.x, p2.z - p1.z);
    const straight = chord >= MIN_RAMP_SEGMENT_MM && middle * 2 < chord * 1.01;
    if (p1.ramp && !p1.obstacle && straight) {
      ramps.push({ x: (p1.x + p2.x) / 2, z: (p1.z + p2.z) / 2, yawRad: Math.atan2(p1.x - p2.x, p1.z - p2.z) });
    }
    const crossing = p1.green && p1.sharp ? greenCrossing(control[(i - 1 + n) % n], p1, p2) : null;
    if (crossing) {
      branches.push(...crossing.branches);
      greens.push(crossing.green);
    }
    for (let s = 0; s < SAMPLES_PER_SEGMENT; s++) {
      points.push(segment[s]);
      visible.push(!p1.hidden && (!p1.gap || Math.abs((reach[s] + reach[s + 1]) / 2 - middle) > GAP_HALF_MM));
    }
  }
  const board = { width: TRACK_BOARD_WIDTH_MM, depth: TRACK_BOARD_DEPTH_MM };
  const layout: TrackLayout = { points, visible, obstacles, branches, greens, ramps, room: roomOf(track), board, tiles: null };
  if (typeof track === 'string') layouts.set(track, layout);
  else customLayouts.set(track, layout);
  return layout;
}

export function getTrackStartPose(track: TrackRef = 'chicane_s'): {
  xMm: number;
  zMm: number;
  yawRad: number;
} {
  // As pistas prontas têm a mesma reta à esquerda; a desenhada larga no primeiro ponto.
  if (typeof track === 'string') return { xMm: -620, zMm: 140, yawRad: 0 };
  if (track.tiles) {
    const { cells } = track.tiles;
    const at = Math.max(0, cells.findIndex((t) => t?.kind === 'start'));
    const { x, z } = tileCenter(track.tiles, at);
    return { xMm: x, zMm: z, yawRad: headingYaw(cells[at]?.rot ?? 0) };
  }
  const { points } = getTrackLayout(track);
  const [from, to] = [points[0], points[3]];
  return { xMm: from.x, zMm: from.z, yawRad: Math.atan2(from.x - to.x, from.z - to.z) };
}

/** O mesmo limite que o projeto salvo aceita. */
export const MAX_TRACK_TEXT = 2000;
export const MIN_TRACK_POINTS = 4;
export const MAX_TRACK_POINTS = 40;
/** Até onde a linha pode ir, para o robô não bater na borda da mesa. */
export const TRACK_LIMIT_MM = { x: 960, z: 620 } as const;

/** Cópia editável de qualquer pista. */
export const toCustomTrack = (track: TrackRef): CustomTrack => ({
  points: controlPointsOf(track).map((p) => ({ ...p })),
});

/** Pista em texto curto, para salvar no projeto ou mandar para a equipe: "-620,240 0,100c 300,0g". */
export const encodeTrack = ({ points, tiles }: CustomTrack): string =>
  tiles ? encodeTiles(tiles) : points.map((p) => `${Math.round(p.x)},${Math.round(p.z)}${p.sharp ? 'c' : ''}${p.gap ? 'g' : ''}${p.obstacle ? 'o' : ''}${p.green ? 'v' : ''}${p.ramp ? 'r' : ''}`).join(' ');

export function decodeTrack(text: string): CustomTrack | null {
  if (text.length > MAX_TRACK_TEXT) return null;
  if (text.trim().startsWith('obr')) {
    const tiles = decodeTiles(text);
    return tiles && { points: [], tiles };
  }
  const items = text.trim().split(/\s+/);
  if (items.length < MIN_TRACK_POINTS || items.length > MAX_TRACK_POINTS) return null;
  const points: TrackControlPoint[] = [];
  for (const item of items) {
    const m = /^(-?\d{1,4}),(-?\d{1,4})(c?)(g?)(o?)(v?)(r?)$/.exec(item);
    if (!m) return null;
    const [x, z] = [Number(m[1]), Number(m[2])];
    if (Math.abs(x) > TRACK_LIMIT_MM.x || Math.abs(z) > TRACK_LIMIT_MM.z) return null;
    points.push({
      x,
      z,
      ...(m[3] && { sharp: true }),
      ...(m[4] && { gap: true }),
      ...(m[5] && { obstacle: true }),
      ...(m[6] && { green: true }),
      ...(m[7] && { ramp: true }),
    });
  }
  return { points };
}

function pointToSegmentDistSq(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) {
    const ex = px - ax;
    const ez = pz - az;
    return ex * ex + ez * ez;
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  const cx = ax + t * dx;
  const cz = az + t * dz;
  const ex = px - cx;
  const ez = pz - cz;
  return ex * ex + ez * ez;
}

export function sampleTrackReflectance(
  xMm: number,
  zMm: number,
  track: TrackRef = 'chicane_s',
  /** Conta também os braços sem saída dos cruzamentos. */
  withBranches = true,
): { onBlack: number; distToLineMm: number } {
  const { points: pts, visible, branches } = getTrackLayout(track);
  let minSq = Infinity;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    if (!visible[i]) continue;
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const dSq = pointToSegmentDistSq(xMm, zMm, a.x, a.z, b.x, b.z);
    if (dSq < minSq) minSq = dSq;
  }
  if (withBranches) {
    for (const [a, b] of branches) minSq = Math.min(minSq, pointToSegmentDistSq(xMm, zMm, a.x, a.z, b.x, b.z));
  }
  const dist = Math.sqrt(minSq);
  const halfW = TRACK_LINE_WIDTH_MM / 2;
  if (dist <= halfW - 1.5) return { onBlack: 1, distToLineMm: dist };
  if (dist >= halfW + 2.5) return { onBlack: 0, distToLineMm: dist };
  const t = 1 - (dist - (halfW - 1.5)) / 4.0;
  return { onBlack: Math.max(0, Math.min(1, t)), distToLineMm: dist };
}

const WHITE: Rgb = [0.95, 0.95, 0.95];
const BLACK: Rgb = [0.08, 0.08, 0.08];
const GREEN: Rgb = [0.12, 0.55, 0.22];
const RED: Rgb = [0.78, 0.12, 0.12];

/** Faixa vermelha de ponta a ponta, no meio do ladrilho de chegada. */
function onFinishStripe({ x, z, yawRad }: TrackPoint2D & { yawRad: number }, xMm: number, zMm: number): boolean {
  const [dx, dz] = [xMm - x, zMm - z];
  const along = dx * Math.sin(yawRad) + dz * Math.cos(yawRad);
  const across = dx * Math.cos(yawRad) - dz * Math.sin(yawRad);
  return Math.abs(along) <= FINISH_STRIPE_MM / 2 && Math.abs(across) <= TILE_MM / 2;
}

/** Cor do piso em um ponto: branco, linha preta, marca verde ou o que há na Sala de Resgate. */
export function sampleTrackColor(xMm: number, zMm: number, track: TrackRef = 'chicane_s'): Rgb {
  const inGreen = getTrackLayout(track).greens.some(({ x, z, yawRad }) => {
    const [dx, dz] = [xMm - x, zMm - z];
    const along = dx * Math.sin(yawRad) + dz * Math.cos(yawRad);
    const across = dx * Math.cos(yawRad) - dz * Math.sin(yawRad);
    return Math.max(Math.abs(along), Math.abs(across)) <= TRACK_GREEN_MM / 2;
  });
  if (inGreen) return GREEN;
  const { room, tiles } = getTrackLayout(track);
  if (tiles?.finish && onFinishStripe(tiles.finish, xMm, zMm)) return RED;
  const painted = room && roomFloorColor(room, xMm, zMm);
  if (painted) return painted;
  const { onBlack } = sampleTrackReflectance(xMm, zMm, track);
  return WHITE.map((w, i) => w + (BLACK[i] - w) * onBlack) as Rgb;
}

export interface IrArraySample {
  irSensors: number[]; // 8 values 0..1 (1 = black line)
  irBinary: boolean[]; // 8 LEDs ON when > 0.45
  lineError: number; // -3.5 (line left) .. +3.5 (line right)
  onLine: boolean;
}

const NOSE_DIST_MM = 76;
/** Distância entre os sensores da barra de 5 canais. */
const LINE_BAR_PITCH_MM = 14;

/** Onde fica cada sensor de uma barra à frente do robô, da esquerda para a direita. */
function rowPositions(count: number, pitchMm: number, xMm: number, zMm: number, yawRad: number): TrackPoint2D[] {
  const sinY = Math.sin(yawRad);
  const cosY = Math.cos(yawRad);
  return Array.from({ length: count }, (_, i) => {
    const lateralMm = (i - (count - 1) / 2) * pitchMm;
    return {
      x: xMm - sinY * NOSE_DIST_MM + cosY * lateralMm,
      z: zMm - cosY * NOSE_DIST_MM - sinY * lateralMm,
    };
  });
}

export const lineBarPositions = (xMm: number, zMm: number, yawRad: number): TrackPoint2D[] =>
  rowPositions(5, LINE_BAR_PITCH_MM, xMm, zMm, yawRad);

/** Ruído repetível entre -0,5 e 0,5. */
const noiseAt = (seed: number): number => {
  const n = Math.sin(seed) * 43758.5453;
  return n - Math.floor(n) - 0.5;
};

/** Leitura do ultrassom: treme alguns centímetros e, com muito ruído, às vezes o eco não volta. */
export function sampleSonarCm(distanceCm: number, noisePct: number, seed: number): number {
  const strength = Math.max(0, noisePct) / 100;
  if (noiseAt(seed * 7.13) + 0.5 < (strength - 0.1) * 0.08) return SONAR_NO_ECHO_CM;
  return Math.max(2, distanceCm + noiseAt(seed * 3.31) * strength * 12);
}
/** Acima do alcance do HC-SR04. */
const SONAR_NO_ECHO_CM = 500;

/** Lê count sensores alinhados à frente do robô, da esquerda para a direita. */
function sampleRow(
  count: number,
  pitchMm: number,
  robotXMm: number,
  robotZMm: number,
  yawRad: number,
  noisePct: number,
  seed: number,
  track: TrackRef,
  withBranches = true,
): number[] {
  const strength = Math.max(0, noisePct) / 100;
  /** A luz do ambiente muda devagar e pega a barra toda. */
  const ambient = Math.sin(seed * 0.013) * strength * 0.25;
  return rowPositions(count, pitchMm, robotXMm, robotZMm, yawRad).map(({ x, z }, i) => {
    const { onBlack } = sampleTrackReflectance(x, z, track, withBranches);
    if (noisePct <= 0) return onBlack;
    // Nenhum sensor sai de fábrica igual ao outro: cada um enxerga o preto com uma força
    const gain = 1 - (noiseAt(i * 3.7) + 0.5) * strength * 0.5;
    return Math.max(0, Math.min(1, onBlack * gain + ambient + noiseAt(seed * 12.9898 + i * 78.233) * strength * 0.9));
  });
}

/** Barra de 5 canais (S1..S5) que o código do aluno lê. */
export function sampleLineBar(
  robotXMm: number,
  robotZMm: number,
  yawRad: number,
  noisePct: number,
  seed = 0,
  track: TrackRef = 'chicane_s',
): number[] {
  return sampleRow(5, LINE_BAR_PITCH_MM, robotXMm, robotZMm, yawRad, noisePct, seed, track);
}

/** Os sensores de cor ficam logo atrás da barra, um de cada lado da linha. */
const COLOR_AHEAD_MM = 60;
const COLOR_SIDE_MM = 25;

/** O que os sensores de cor da esquerda e da direita enxergam. */
export function sampleColorPair(
  xMm: number,
  zMm: number,
  yawRad: number,
  noisePct: number,
  seed: number,
  track: TrackRef,
): { left: Rgb; right: Rgb } {
  const [sinY, cosY] = [Math.sin(yawRad), Math.cos(yawRad)];
  const strength = Math.max(0, noisePct) / 100;
  const read = (side: number): Rgb => {
    const color = sampleTrackColor(
      xMm - sinY * COLOR_AHEAD_MM + cosY * COLOR_SIDE_MM * side,
      zMm - cosY * COLOR_AHEAD_MM - sinY * COLOR_SIDE_MM * side,
      track,
    );
    return color.map((c, i) =>
      Math.max(0.03, Math.min(1, c * (1 + noiseAt(seed * 9.17 + i * 31.7 + side * 5.3) * strength * 0.6))),
    ) as Rgb;
  };
  return { left: read(-1), right: read(1) };
}

export function sampleIrSensorArray(
  robotXMm: number,
  robotZMm: number,
  yawRad: number,
  noisePct: number,
  deterministicSeed = 0,
  track: TrackRef = 'chicane_s',
  withBranches = true,
): IrArraySample {
  const values = sampleRow(8, 9.5, robotXMm, robotZMm, yawRad, noisePct, deterministicSeed, track, withBranches);
  const irSensors: number[] = [];
  const irBinary: boolean[] = [];

  let weightedSum = 0;
  let totalWeight = 0;

  values.forEach((val, i) => {
    irSensors.push(Number(val.toFixed(2)));
    const active = val >= 0.42;
    irBinary.push(active);
    if (val > 0.15) {
      weightedSum += (i - 3.5) * val;
      totalWeight += val;
    }
  });

  const onLine = totalWeight > 0.35;
  const lineError = onLine ? Number((weightedSum / totalWeight).toFixed(3)) : 0;
  return { irSensors, irBinary, lineError, onLine };
}
