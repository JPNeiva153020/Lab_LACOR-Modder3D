import type { LegoSlot } from '@lacor/schema';

type Vec = [number, number, number];

/** Volta de um vetor por quartos de volta em X, depois Y, depois Z (ordem XYZ do Three.js). */
export function turnVec([x, y, z]: Vec, [rx, ry, rz]: Vec): Vec {
  // No Euler XYZ, a matriz é Rx·Ry·Rz: o giro em Z age primeiro
  for (let i = 0; i < rz; i++) [x, y] = [-y, x];
  for (let i = 0; i < ry; i++) [x, z] = [z, -x];
  for (let i = 0; i < rx; i++) [y, z] = [-z, y];
  return [x, y, z];
}
const QUARTERS = [0, 1, 2, 3];
const TURNS = QUARTERS.flatMap((x) => QUARTERS.flatMap((y) => QUARTERS.map((z): Vec => [x, y, z])));
const same = (a: Vec, b: Vec) => a.every((v, i) => v === b[i] || Math.abs(v - b[i]) < 1e-9);

/** Gira mais um quarto em volta de um eixo do robô, a partir da posição em que a peça já está. */
export function addTurn(turn: Vec, axis: 0 | 1 | 2): Vec {
  const quarter: Vec = [0, 0, 0];
  quarter[axis] = 1;
  const goal = ([[1, 0, 0], [0, 1, 0]] as Vec[]).map((v) => turnVec(turnVec(v, turn), quarter));
  return TURNS.find((t) => same(turnVec([1, 0, 0], t), goal[0]) && same(turnVec([0, 1, 0], t), goal[1]))!;
}

/** Giro que leva o comprimento (Z) e os furos (Y) de uma peça para estes eixos. */
export const turnFor = (along: 0 | 1 | 2, through: 0 | 1 | 2): Vec =>
  TURNS.find((t) => Math.abs(turnVec([0, 0, 1], t)[along]) === 1 && Math.abs(turnVec([0, 1, 0], t)[through]) === 1)!;

export interface Solid {
  at: Vec;
  size: Vec;
}
export const extraSize = (size: Vec, turn: Vec = [0, 0, 0]): Vec => turnVec(size, turn).map(Math.abs) as Vec;

/** Quanto duas caixas entram uma na outra no eixo em que menos entram; negativo é a folga. */
export const overlap = (a: Solid, b: Solid): number =>
  Math.min(...[0, 1, 2].map((k) => (a.size[k] + b.size[k]) / 2 - Math.abs(a.at[k] - b.at[k])));

/** Altura do centro com a peça encostada no que estiver embaixo dela, ou no chão. Se ela estiver dentro de outra, sobe até caber. */
export function restingY(piece: Solid, others: Solid[]): number {
  const half = piece.size[1] / 2;
  const bottom = piece.at[1] - half;
  const crosses = (y: number) => others.some((o) => overlap({ ...piece, at: [piece.at[0], y, piece.at[2]] }, o) > 0.5);
  const tops = others
    .filter((o) => [0, 2].every((k) => (piece.size[k] + o.size[k]) / 2 - Math.abs(piece.at[k] - o.at[k]) > 0.5))
    .map((o) => o.at[1] + o.size[1] / 2);
  if (bottom >= -0.5 && !crosses(piece.at[1])) return Math.max(0, ...tops.filter((top) => top <= bottom + 0.5)) + half;
  const fits = [0, ...tops].filter((top) => top >= bottom && !crosses(top + half));
  return Math.min(...fits) + half;
}

/** Para onde cada peça do robô pode ir, em mm a partir do lugar dela. */
const SLOT_LIMITS: Record<LegoSlot, [x: Vec2, y: Vec2, z: Vec2]> = {
  hub: [[-32, 32], [0, 40], [-40, 40]],
  // A esfera tem de continuar no chão
  caster: [[0, 0], [0, 0], [0, 60]],
  color_center: [[-60, 60], [-12, 40], [-60, 60]],
  color_left: [[-60, 60], [-12, 40], [-60, 60]],
  color_right: [[-60, 60], [-12, 40], [-60, 60]],
  // Os dois leem o que está bem na frente do robô: não saem para o lado
  distance: [[0, 0], [-60, 60], [-60, 60]],
  touch: [[0, 0], [-10, 60], [-60, 60]],
  gyro: [[-60, 60], [-60, 60], [-60, 60]],
  hub2: [[-60, 60], [-60, 60], [-60, 60]],
  board: [[-60, 60], [-60, 60], [-60, 60]],
  // A altura da câmera se ajusta no painel dela
  camera: [[0, 0], [0, 0], [-60, 60]],
  line8: [[0, 0], [0, 20], [-60, 60]],
  tof_left: [[-60, 60], [-60, 60], [-60, 60]],
  tof_right: [[-60, 60], [-60, 60], [-60, 60]],
};
/** Sem as vigas de fábrica, nada prende a peça perto do lugar dela. */
const WIDE: [x: Vec2, y: Vec2, z: Vec2] = [[-90, 90], [-90, 160], [-130, 130]];
export const slotLimits = (slot: LegoSlot, bare = false): [x: Vec2, y: Vec2, z: Vec2] => {
  const near = SLOT_LIMITS[slot];
  if (!bare) return near;
  if (slot === 'caster') return [[0, 0], [0, 0], [-30, 90]];
  return near.map((range, k) => (range[0] === range[1] ? range : WIDE[k])) as [Vec2, Vec2, Vec2];
};
type Vec2 = [number, number];
export const clampMove = (slot: LegoSlot, move: Vec, bare = false): Vec => {
  const limits = slotLimits(slot, bare);
  return move.map((v, k) => Math.min(limits[k][1], Math.max(limits[k][0], v))) as Vec;
};

export const SLOT_NAME: Record<LegoSlot, string> = {
  hub: 'Hub e bateria',
  caster: 'Esfera de apoio de trás',
  color_center: 'Sensor de cor do centro',
  color_left: 'Sensor de cor esquerdo',
  color_right: 'Sensor de cor direito',
  distance: 'Sensor de distância',
  touch: 'Sensor de toque',
  gyro: 'Giroscópio',
  hub2: 'Segunda central e bateria',
  board: 'Placa de eletrônica',
  camera: 'Câmera',
  line8: 'Barra de 8 sensores de linha',
  tof_left: 'Distância a laser, à esquerda',
  tof_right: 'Distância a laser, à direita',
};

/** Peça escolhida na tela: do robô, pelo nome, ou solta, pela posição na lista. */
export type Pick = LegoSlot | number;
export const pickId = (pick: Pick): string => (typeof pick === 'number' ? `extra:${pick}` : pick);
export const parsePick = (id: string): Pick => (id.startsWith('extra:') ? Number(id.slice(6)) : (id as LegoSlot));
