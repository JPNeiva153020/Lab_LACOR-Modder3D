import type { SumoBuild, SumoEyeId } from './sumoBuild.js';

/** Os sete sensores que a placa de sumô aceita, cada um no seu pino. */
export type SumoEyeSlot = 'frontL' | 'frontR' | 'diagL' | 'diagR' | 'sideL' | 'sideR' | 'rear';
export const SUMO_EYE_SLOTS: Record<SumoEyeSlot, { name: string; group: SumoEyeId; turn: number }> = {
  frontL: { name: 'Frente esquerda', group: 'front', turn: 0 },
  frontR: { name: 'Frente direita', group: 'front', turn: 0 },
  diagL: { name: 'Diagonal esquerda', group: 'diagonal', turn: 21 },
  diagR: { name: 'Diagonal direita', group: 'diagonal', turn: 3 },
  sideL: { name: 'Lateral esquerda', group: 'side', turn: 18 },
  sideR: { name: 'Lateral direita', group: 'side', turn: 6 },
  rear: { name: 'Atrás', group: 'rear', turn: 12 },
};

/** Milímetros a partir do centro do robô: x para a direita, z para trás. */
export interface SumoSpot {
  x: number;
  z: number;
}

/** Onde a pessoa pôs cada peça. Sem isto, a oficina arruma as peças sozinha. */
export interface SumoMounts {
  motors: boolean;
  battery: SumoSpot | null;
  board: SumoSpot | null;
  driver: SumoSpot | null;
  weights: (SumoSpot & { grams: number })[];
  /** turn: em passos de 15°, no sentido do relógio; 0 olha para a frente. */
  eyes: Partial<Record<SumoEyeSlot, SumoSpot & { turn: number }>>;
}

export const SUMO_WEIGHTS_MAX = 4;
export const SUMO_WEIGHT_GRAMS = [10, 150] as const;
const WHEEL_ROOM_MM = 15;

/** Direção de cada passo de 15°, escrita por extenso: os dois computadores do duelo usam o mesmo número. */
const QUARTER = [
  [0, -1],
  [0.258819, -0.965926],
  [0.5, -0.866025],
  [0.707107, -0.707107],
  [0.866025, -0.5],
  [0.965926, -0.258819],
] as const;
export function turnDirection(turn: number): { dx: number; dz: number } {
  let [dx, dz]: [number, number] = [...QUARTER[turn % 6]];
  for (let q = Math.floor(turn / 6) % 4; q > 0; q--) [dx, dz] = [-dz, dx];
  return { dx: dx + 0, dz: dz + 0 };
}

export type SumoPieceId = 'motors' | 'battery' | 'board' | 'driver' | `weight:${number}` | `eye:${SumoEyeSlot}`;
/** Andares do robô: peças do mesmo andar não podem ficar uma em cima da outra. */
export type SumoFloor = 'base' | 'middle' | 'top';
export interface SumoPiece extends SumoSpot {
  id: SumoPieceId;
  name: string;
  floor: SumoFloor;
  w: number;
  d: number;
  /** Só sensores. */
  turn?: number;
}

/** Largura livre entre as rodas. */
export const innerWidth = (b: SumoBuild) => b.widthMm - 2 * WHEEL_ROOM_MM;
export const weightDepth = (grams: number) => Math.max(8, Math.min(26, grams / 5));

/** As peças colocadas, com o tamanho visto de cima. */
export function sumoPieces(b: SumoBuild, m: SumoMounts): SumoPiece[] {
  const inner = innerWidth(b);
  const out: SumoPiece[] = [];
  if (m.motors) {
    const radius = b.wheelMm / 2;
    const axles = b.motorCount === 4 ? [-b.lengthMm / 2 + radius + 4, b.lengthMm / 2 - radius - 4] : [b.axleMm];
    for (const z of axles) out.push({ id: 'motors', name: 'Motores', floor: 'base', x: 0, z, w: inner, d: 12 });
  }
  if (m.battery) out.push({ id: 'battery', name: 'Bateria', floor: 'middle', ...m.battery, w: Math.min(46, inner - 6), d: 22 });
  if (m.driver) out.push({ id: 'driver', name: 'Ponte H', floor: 'middle', ...m.driver, w: 18, d: 18 });
  if (m.board) out.push({ id: 'board', name: 'Placa Arduino', floor: 'top', ...m.board, w: Math.min(54, inner - 4), d: 38 });
  m.weights.forEach((w, i) => out.push({ id: `weight:${i}`, name: `Lastro ${i + 1}`, floor: 'base', x: w.x, z: w.z, w: 30, d: weightDepth(w.grams) }));
  for (const slot of Object.keys(SUMO_EYE_SLOTS) as SumoEyeSlot[]) {
    const e = m.eyes[slot];
    if (e) out.push({ id: `eye:${slot}`, name: `Sensor ${SUMO_EYE_SLOTS[slot].name.toLowerCase()}`, floor: 'top', x: e.x, z: e.z, w: 10, d: 8, turn: e.turn });
  }
  return out;
}

/** Quanto cabe dentro do robô, em cada direção. */
export const sumoRoom = (b: SumoBuild) => ({ x: b.widthMm / 2 - 1, z: b.lengthMm / 2 - 2 });
const HAIR = 0.01;
const clash = (p: SumoPiece, q: SumoPiece) => p.floor === q.floor && Math.abs(p.x - q.x) < (p.w + q.w) / 2 - HAIR && Math.abs(p.z - q.z) < (p.d + q.d) / 2 - HAIR;

export function fits(b: SumoBuild, piece: SumoPiece, others: SumoPiece[]): boolean {
  const room = sumoRoom(b);
  if (Math.abs(piece.x) + piece.w / 2 > room.x + HAIR || Math.abs(piece.z) + piece.d / 2 > room.z + HAIR) return false;
  return others.every((o) => o === piece || !clash(piece, o));
}

/** O que falta ou não cabe na montagem feita à mão. */
export function mountProblems(b: SumoBuild, m: SumoMounts): string[] {
  const problems: string[] = [];
  if (!m.motors) problems.push('Faltam os motores com as rodas.');
  if (!m.battery) problems.push('Falta a bateria.');
  if (!m.board) problems.push('Falta a placa Arduino.');
  if (!m.driver) problems.push('Falta a ponte H, que liga a placa aos motores.');
  const pieces = sumoPieces(b, m);
  const room = sumoRoom(b);
  for (const [i, p] of pieces.entries()) {
    if (Math.abs(p.x) + p.w / 2 > room.x + HAIR || Math.abs(p.z) + p.d / 2 > room.z + HAIR) problems.push(`${p.name}: está para fora do chassi.`);
    const other = pieces.slice(i + 1).find((q) => clash(p, q));
    if (other) problems.push(`${p.name} e ${other.name.toLowerCase()} estão no mesmo lugar.`);
  }
  return problems;
}

/** Procura um lugar livre, do mais perto do ponto pedido ao mais longe. */
export function freeSpot(b: SumoBuild, piece: SumoPiece, others: SumoPiece[]): SumoSpot | null {
  const room = sumoRoom(b);
  let best: (SumoSpot & { far: number }) | null = null;
  for (let x = -Math.floor(room.x); x <= room.x; x += 2) {
    for (let z = -Math.floor(room.z); z <= room.z; z += 2) {
      const far = (x - piece.x) * (x - piece.x) + (z - piece.z) * (z - piece.z);
      if (best && far >= best.far) continue;
      if (fits(b, { ...piece, x, z }, others)) best = { x, z, far };
    }
  }
  return best && { x: best.x, z: best.z };
}

/** Os grupos de sensores que o programa pronto deve ler. */
export const eyeGroups = (m: SumoMounts): Record<SumoEyeId, boolean> => {
  const on = (id: SumoEyeId) => (Object.keys(m.eyes) as SumoEyeSlot[]).some((s) => m.eyes[s] && SUMO_EYE_SLOTS[s].group === id);
  return { front: on('front'), diagonal: on('diagonal'), side: on('side'), rear: on('rear') };
};

export const EMPTY_MOUNTS: SumoMounts = { motors: false, battery: null, board: null, driver: null, weights: [], eyes: {} };

/** Onde cada sensor costuma ficar. */
export function usualEyeSpot(b: SumoBuild, slot: SumoEyeSlot): SumoSpot & { turn: number } {
  const [nose, side] = [-b.lengthMm / 2 + 8, b.widthMm / 2 - 8];
  const at: Record<SumoEyeSlot, SumoSpot> = {
    frontL: { x: -12, z: nose },
    frontR: { x: 12, z: nose },
    diagL: { x: -side, z: nose },
    diagR: { x: side, z: nose },
    sideL: { x: -side, z: nose + 14 },
    sideR: { x: side, z: nose + 14 },
    rear: { x: 0, z: -nose },
  };
  return { ...at[slot], turn: SUMO_EYE_SLOTS[slot].turn };
}

/** As peças do robô, soltas para a pessoa mexer. */
export function looseMounts(b: SumoBuild): SumoMounts {
  const m: SumoMounts = { ...EMPTY_MOUNTS, motors: true, weights: [], eyes: {} };
  for (const slot of Object.keys(SUMO_EYE_SLOTS) as SumoEyeSlot[]) if (b.eyes[SUMO_EYE_SLOTS[slot].group]) m.eyes[slot] = usualEyeSpot(b, slot);
  const put = (id: SumoPieceId, set: (at: SumoSpot) => void) => {
    const all = sumoPieces(b, m);
    const piece = all.find((p) => p.id === id)!;
    const spot = freeSpot(b, piece, all.filter((p) => p.id !== id));
    if (spot) set(spot);
  };
  m.board = { x: 0, z: 14 };
  put('board', (at) => (m.board = at));
  m.battery = { x: 0, z: 10 };
  put('battery', (at) => (m.battery = at));
  m.driver = { x: 0, z: -14 };
  put('driver', (at) => (m.driver = at));
  let left = b.ballastG;
  while (left >= SUMO_WEIGHT_GRAMS[0] && m.weights.length < SUMO_WEIGHTS_MAX) {
    const grams = Math.min(left, SUMO_WEIGHT_GRAMS[1]);
    const i = m.weights.push({ x: 0, z: b.ballastMm, grams }) - 1;
    put(`weight:${i}`, (at) => (m.weights[i] = { ...at, grams }));
    left -= grams;
  }
  return m;
}
