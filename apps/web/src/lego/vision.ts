import {
  CORRIDOR_MM, GATE_MM, TILE_MM,
  TRACK_OBSTACLE_MM,
  getTrackLayout,
  roomWalls,
  sampleTrackColor,
  type ArenaObject,
  type Box,
  type Rgb,
  type TrackRef,
} from '@lacor/physics-arena';
import type { LegoCamera } from './config.js';
import { CAMERA_AHEAD_MM } from './parts.js';

export const FRAME_W = 48;
export const FRAME_H = 36;
/** Quanto a câmera fica à frente do centro do robô. */
const AHEAD_MM = 70;
/** O mesmo, para uma câmera que a montagem empurrou para a frente. */
export const viewAheadMm = (cameraAheadMm: number): number => AHEAD_MM + cameraAheadMm - CAMERA_AHEAD_MM;
const MM_PER_CELL = 4;
const gridOf = (track: TrackRef): [cols: number, rows: number] => {
  const { board } = getTrackLayout(track);
  return [Math.round(board.width / MM_PER_CELL), Math.round(board.depth / MM_PER_CELL)];
};
const OUTSIDE: Rgb = [0.6, 0.62, 0.66];
const OBSTACLE: Rgb = [0.9, 0.35, 0.05];
const WALL: Rgb = [0.84, 0.85, 0.87];
const VICTIM_COLOR: Record<ArenaObject['kind'], Rgb> = { live: [0.66, 0.68, 0.72], dead: [0.07, 0.07, 0.08] };
/** Menos pontos que isto e a esfera ainda está longe demais para ser reconhecida. */
const MIN_BALL_PIXELS = 4;

export interface Pose {
  xMm: number;
  zMm: number;
  yawRad: number;
}

/** Cores de 0 a 1, três números por ponto, da esquerda para a direita e de cima para baixo. */
export type Frame = Float32Array;

const boards = new WeakMap<object, Float32Array>();
/** A mesa vista de cima, desenhada uma vez por pista. */
function boardOf(track: TrackRef): Float32Array {
  const key = getTrackLayout(track);
  let board = boards.get(key);
  if (board) return board;
  const [cols, rows] = gridOf(track);
  board = new Float32Array(cols * rows * 3);
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const color = sampleTrackColor(
        (col + 0.5) * MM_PER_CELL - key.board.width / 2,
        (row + 0.5) * MM_PER_CELL - key.board.depth / 2,
        track,
      );
      board.set(color, (row * cols + col) * 3);
    }
  }
  boards.set(key, board);
  return board;
}

/** Distância até a caixa, ou null se o raio passa longe. */
function hitBox(
  origin: [number, number, number],
  dir: [number, number, number],
  box: Box,
): number | null {
  const [sin, cos] = [Math.sin(box.yawRad), Math.cos(box.yawRad)];
  const [dx, dz] = [origin[0] - box.x, origin[2] - box.z];
  // Vira tudo para o ponto de vista da caixa
  const from = [dx * cos - dz * sin, origin[1], dx * sin + dz * cos];
  const to = [dir[0] * cos - dir[2] * sin, dir[1], dir[0] * sin + dir[2] * cos];
  const [w, h, d] = box.size;
  const low = [-w / 2, 0, -d / 2];
  const high = [w / 2, h, d / 2];
  let [near, far] = [0, Infinity];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(to[i]) < 1e-9) {
      if (from[i] < low[i] || from[i] > high[i]) return null;
      continue;
    }
    const a = (low[i] - from[i]) / to[i];
    const b = (high[i] - from[i]) / to[i];
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
  }
  return near <= far && far > 0 ? near : null;
}

/** Distância até a esfera e quanto o ponto olha para cima, para o sombreado. */
function hitBall(origin: [number, number, number], dir: [number, number, number], { posMm, radiusMm }: ArenaObject): [distance: number, up: number] | null {
  const from = origin.map((v, i) => v - posMm[i]);
  const a = dir[0] ** 2 + dir[1] ** 2 + dir[2] ** 2;
  const b = from[0] * dir[0] + from[1] * dir[1] + from[2] * dir[2];
  const inside = b * b - a * (from[0] ** 2 + from[1] ** 2 + from[2] ** 2 - radiusMm ** 2);
  if (inside < 0) return null;
  const distance = (-b - Math.sqrt(inside)) / a;
  return distance > 0 ? [distance, (from[1] + dir[1] * distance) / radiusMm] : null;
}

/** Vítimas que a câmera pode ver: a que está na garra e as que o juiz já retirou ficam de fora. */
const visibleVictims = (objects: ArenaObject[]) => objects.filter((o) => !o.held && !o.rescued);

/** Tudo que fica em pé na pista: obstáculos, passagens, corredores e a sala. */
function solidsOn(track: TrackRef): Array<[Box, Rgb]> {
  const { obstacles, room, tiles } = getTrackLayout(track);
  const { side, height } = TRACK_OBSTACLE_MM;
  const solids: Array<[Box, Rgb]> = [
    ...obstacles.map((o): [Box, Rgb] => [{ ...o, size: [side, height, side] }, OBSTACLE]),
    // Da passagem, a câmera baixa vê as duas colunas
    ...(tiles?.gates ?? []).flatMap((g) =>
      [-1, 1].map((s): [Box, Rgb] => {
        const aside = (s * (GATE_MM.inside + GATE_MM.post)) / 2;
        return [{ x: g.x + aside * Math.cos(g.yawRad), z: g.z - aside * Math.sin(g.yawRad), yawRad: g.yawRad, size: [GATE_MM.post, GATE_MM.inside, GATE_MM.post] }, OBSTACLE];
      }),
    ),
    ...(tiles?.walls ?? []).map((w): [Box, Rgb] => [{ ...w, size: [CORRIDOR_MM.thick, CORRIDOR_MM.height, TILE_MM] }, WALL]),
    ...(room ? roomWalls(room).map((w): [Box, Rgb] => [w, WALL]) : []),
  ];
  return solids;
}
/** Do ponto até a primeira coisa em pé na direção dada, em mm; null sem nada no alcance. */
export function rangeMm(track: TrackRef, from: [x: number, y: number, z: number], yawRad: number, maxMm: number): number | null {
  const dir: [number, number, number] = [-Math.sin(yawRad), 0, -Math.cos(yawRad)];
  const hits = solidsOn(track).flatMap(([box]) => hitBox(from, dir, box) ?? []);
  const near = Math.min(...hits);
  return near <= maxMm ? near : null;
}

/**
 * Tira uma foto: um raio por ponto da imagem, até o chão, um obstáculo, uma parede ou uma vítima.
 * Em labels, se vier, fica o número da vítima vista em cada ponto (0 = nenhuma).
 */
export function renderFrame(track: TrackRef, pose: Pose, camera: LegoCamera, objects: ArenaObject[] = [], labels?: Uint8Array, aheadMm = AHEAD_MM): Frame {
  const board = boardOf(track);
  const { board: size } = getTrackLayout(track);
  const [cols, rows] = gridOf(track);
  const solids = solidsOn(track);
  const balls = visibleVictims(objects);
  const frame = new Float32Array(FRAME_W * FRAME_H * 3);
  const tilt = (camera.tiltDeg * Math.PI) / 180;
  const spanX = Math.tan((camera.fovDeg * Math.PI) / 360);
  const spanY = (spanX * FRAME_H) / FRAME_W;
  const [sinY, cosY] = [Math.sin(pose.yawRad), Math.cos(pose.yawRad)];
  const origin: [number, number, number] = [pose.xMm - sinY * aheadMm, camera.heightMm, pose.zMm - cosY * aheadMm];
  for (let row = 0; row < FRAME_H; row++) {
    const v = (1 - (2 * (row + 0.5)) / FRAME_H) * spanY;
    const forward = Math.cos(tilt) + v * Math.sin(tilt);
    const up = -Math.sin(tilt) + v * Math.cos(tilt);
    for (let col = 0; col < FRAME_W; col++) {
      const u = ((2 * (col + 0.5)) / FRAME_W - 1) * spanX;
      const dir: [number, number, number] = [-sinY * forward + cosY * u, up, -cosY * forward - sinY * u];
      let distance = up < -1e-3 ? camera.heightMm / -up : Infinity;
      let color: ArrayLike<number> = OUTSIDE;
      if (distance < Infinity) {
        const c = Math.floor((origin[0] + dir[0] * distance + size.width / 2) / MM_PER_CELL);
        const r = Math.floor((origin[2] + dir[2] * distance + size.depth / 2) / MM_PER_CELL);
        if (c >= 0 && c < cols && r >= 0 && r < rows) color = board.subarray((r * cols + c) * 3, (r * cols + c) * 3 + 3);
      }
      for (const [box, paint] of solids) {
        const hit = hitBox(origin, dir, box);
        if (hit !== null && hit < distance) [distance, color] = [hit, paint];
      }
      let label = 0;
      for (const ball of balls) {
        const hit = hitBall(origin, dir, ball);
        if (!hit || hit[0] >= distance) continue;
        distance = hit[0];
        label = ball.id;
        color = VICTIM_COLOR[ball.kind].map((v) => v * (0.8 + 0.3 * hit[1]));
      }
      if (labels) labels[row * FRAME_W + col] = label;
      frame.set([color[0], color[1], color[2]], (row * FRAME_W + col) * 3);
    }
  }
  return frame;
}

/** Quanto cada ponto é claro, de 0 a 100. */
export const brightnessAt = (frame: Frame, i: number): number =>
  (frame[i * 3] * 0.3 + frame[i * 3 + 1] * 0.59 + frame[i * 3 + 2] * 0.11) * 100;

export type ColorName = 'BLACK' | 'WHITE' | 'GREEN' | 'RED' | 'YELLOW' | 'BLUE' | 'GRAY';

/** Nome da cor de um ponto, pelo matiz e pelo brilho. */
export function nameColor([r, g, b]: Float32Array | Rgb): ColorName {
  const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
  if (max - min > 0.2 && max > 0.2) {
    const hue =
      (max === r ? ((g - b) / (max - min) + 6) % 6 : max === g ? (b - r) / (max - min) + 2 : (r - g) / (max - min) + 4) * 60;
    if (hue < 35 || hue >= 330) return 'RED';
    if (hue < 75) return 'YELLOW';
    return hue < 175 ? 'GREEN' : 'BLUE';
  }
  return max < 0.35 ? 'BLACK' : max > 0.7 ? 'WHITE' : 'GRAY';
}

/** Pontos escuros: 1 onde pode haver linha. */
export function thresholdMask(frame: Frame, threshold: number): Uint8Array {
  return Uint8Array.from({ length: FRAME_W * FRAME_H }, (_, i) => {
    const color = nameColor(frame.subarray(i * 3, i * 3 + 3));
    return (color === 'BLACK' || color === 'GRAY') && brightnessAt(frame, i) < threshold ? 1 : 0;
  });
}

export interface LineView {
  /** Onde a linha está: -100 na borda esquerda da imagem, 100 na direita. */
  offset: number;
  /** Para onde ela vai: graus, positivo para a direita. */
  angle: number;
  /** Centro em cada faixa da imagem, para desenhar. */
  points: Array<[x: number, y: number]>;
}

/** Centro da linha em faixas da imagem, de baixo (perto do robô) para cima. */
export function findLine(mask: Uint8Array): LineView | null {
  const bands = 6;
  const points: LineView['points'] = [];
  let near = FRAME_W / 2;
  for (let band = bands - 1; band >= 0; band--) {
    const runs: Array<{ center: number; size: number }> = [];
    const columns = Array.from({ length: FRAME_W }, (_, x) => {
      let dark = 0;
      for (let y = (band * FRAME_H) / bands; y < ((band + 1) * FRAME_H) / bands; y++) dark += mask[y * FRAME_W + x];
      return dark;
    });
    let [sum, weight] = [0, 0];
    for (let x = 0; x <= FRAME_W; x++) {
      if (x < FRAME_W && columns[x] > 1) {
        sum += (x + 0.5) * columns[x];
        weight += columns[x];
      } else if (weight > 0) {
        if (weight >= 4) runs.push({ center: sum / weight, size: weight });
        [sum, weight] = [0, 0];
      }
    }
    if (runs.length === 0) continue;
    // Com mais de uma linha na imagem, continua na que já vinha seguindo
    const best = runs.reduce((a, b) => (Math.abs(b.center - near) < Math.abs(a.center - near) ? b : a));
    near = best.center;
    points.push([best.center, ((band + 0.5) * FRAME_H) / bands]);
  }
  if (points.length === 0) return null;
  const last = points[points.length - 1];
  return {
    offset: Math.round((points[0][0] / FRAME_W) * 200 - 100),
    angle: points.length < 2 ? 0 : Math.round((Math.atan2(last[0] - points[0][0], points[0][1] - last[1]) * 180) / Math.PI),
    points,
  };
}

export interface Blob {
  /** Centro, de -100 a 100 na largura e de 0 (longe) a 100 (perto) na altura. */
  x: number;
  y: number;
  /** Parte da imagem ocupada, em %. */
  area: number;
  box: [x0: number, y0: number, x1: number, y1: number];
}

export interface BallView extends Blob {
  kind: ArenaObject['kind'];
}

/** Vítima que ocupa mais a imagem, a mais próxima. Faz o papel do detector treinado que as equipes põem na câmera. */
export function findBall(labels: Uint8Array, objects: ArenaObject[]): BallView | null {
  let best: BallView | null = null;
  for (const { id, kind } of visibleVictims(objects)) {
    const spots = [...labels.keys()].filter((i) => labels[i] === id);
    if (spots.length >= MIN_BALL_PIXELS && spots.length / labels.length > (best?.area ?? 0) / 100) best = { ...describe(spots), kind };
  }
  return best;
}

/** Maior mancha de uma cor: junta os pontos vizinhos da mesma cor. */
export function findBlob(frame: Frame, color: ColorName): Blob | null {
  const same = Uint8Array.from({ length: FRAME_W * FRAME_H }, (_, i) => (nameColor(frame.subarray(i * 3, i * 3 + 3)) === color ? 1 : 0));
  let best: number[] = [];
  for (let start = 0; start < same.length; start++) {
    if (!same[start]) continue;
    const group = [start];
    same[start] = 0;
    for (let k = 0; k < group.length; k++) {
      const [x, y] = [group[k] % FRAME_W, Math.floor(group[k] / FRAME_W)];
      for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
        const next = ny * FRAME_W + nx;
        if (nx < 0 || nx >= FRAME_W || ny < 0 || ny >= FRAME_H || !same[next]) continue;
        same[next] = 0;
        group.push(next);
      }
    }
    if (group.length > best.length) best = group;
  }
  return best.length < 4 ? null : describe(best);
}

/** Centro, área e contorno de um grupo de pontos. */
function describe(best: number[]): Blob {
  const xs = best.map((i) => i % FRAME_W);
  const ys = best.map((i) => Math.floor(i / FRAME_W));
  const mean = (all: number[]) => all.reduce((a, b) => a + b, 0) / all.length + 0.5;
  return {
    x: Math.round((mean(xs) / FRAME_W) * 200 - 100),
    y: Math.round((mean(ys) / FRAME_H) * 100),
    area: Number(((best.length / (FRAME_W * FRAME_H)) * 100).toFixed(1)),
    box: [Math.min(...xs), Math.min(...ys), Math.max(...xs) + 1, Math.max(...ys) + 1],
  };
}
