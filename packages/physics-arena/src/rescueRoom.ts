import type { Rgb } from './types.js';

// Sala de Resgate nas medidas do manual da OBR 2026 (modalidade prática):
// 120 × 90 cm, portas de 25 cm com fita de 25 mm, triângulos de 30 × 30 cm nos cantos,
// duas vítimas vivas (prateadas) e uma morta (escura), esferas de 4 a 5 cm com até 80 g.

export type VictimKind = 'live' | 'dead';
export type RescueZone = 'green' | 'red';

export interface RescueRoom {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** Portas na parede da esquerda. A fita prateada marca a entrada; a preta, a saída. */
  doors: Array<{ z: number; tape: 'silver' | 'black' }>;
  /** Triângulos nos cantos da direita: canto e para que lado ele abre em z. */
  zones: Array<{ color: RescueZone; x: number; z: number; opensZ: 1 | -1 }>;
}

export const RESCUE_MM = { wallHeight: 150, wall: 12, door: 250, tape: 25, zone: 300 } as const;
export const VICTIM = { radiusMm: 22.5, grams: 60 } as const;

export const RESCUE_ROOM: RescueRoom = {
  minX: 120,
  maxX: 1020,
  minZ: -600,
  maxZ: 600,
  doors: [
    { z: -440, tape: 'silver' },
    { z: 440, tape: 'black' },
  ],
  zones: [
    { color: 'green', x: 1020, z: -600, opensZ: 1 },
    { color: 'red', x: 1020, z: 600, opensZ: -1 },
  ],
};

export interface Box {
  x: number;
  z: number;
  yawRad: number;
  /** Medidas de lado a lado. */
  size: [x: number, y: number, z: number];
}

/** As paredes, já com as aberturas das portas. */
export function roomWalls({ minX, maxX, minZ, maxZ, doors }: RescueRoom): Box[] {
  const { wall, wallHeight, door } = RESCUE_MM;
  const box = (x0: number, x1: number, z0: number, z1: number): Box => ({
    x: (x0 + x1) / 2,
    z: (z0 + z1) / 2,
    yawRad: 0,
    size: [x1 - x0, wallHeight, z1 - z0],
  });
  const walls = [
    box(minX - wall, maxX + wall, minZ - wall, minZ),
    box(minX - wall, maxX + wall, maxZ, maxZ + wall),
    box(maxX, maxX + wall, minZ, maxZ),
  ];
  let from = minZ;
  for (const { z } of [...doors].sort((a, b) => a.z - b.z)) {
    walls.push(box(minX - wall, minX, from, z - door / 2));
    from = z + door / 2;
  }
  walls.push(box(minX - wall, minX, from, maxZ));
  return walls;
}

/** Quanto um ponto está para dentro do triângulo; negativo quando está fora. */
function insideZone({ x, z, opensZ }: RescueRoom['zones'][number], px: number, pz: number): number {
  const [a, b] = [x - px, (pz - z) * opensZ];
  return Math.min(a, b, (RESCUE_MM.zone - a - b) / Math.SQRT2);
}

/** Em que área a esfera está inteira, como o manual pede. */
export const zoneOf = (room: RescueRoom, xMm: number, zMm: number, radiusMm = 0): RescueZone | null =>
  room.zones.find((zone) => insideZone(zone, xMm, zMm) >= radiusMm)?.color ?? null;

/** Fita prateada devolve mais luz que o branco: é assim que o sensor a reconhece. */
const SILVER: Rgb = [1.15, 1.15, 1.15];
const FLOOR_COLOR: Record<RescueZone, Rgb> = { green: [0.12, 0.55, 0.22], red: [0.78, 0.12, 0.12] };

/** Cor que a sala põe no piso, ou null onde ela não muda nada. */
export function roomFloorColor(room: RescueRoom, xMm: number, zMm: number): Rgb | null {
  const { door, tape } = RESCUE_MM;
  if (Math.abs(xMm - (room.minX - RESCUE_MM.wall / 2)) <= tape / 2) {
    const at = room.doors.find(({ z }) => Math.abs(zMm - z) <= door / 2);
    if (at) return at.tape === 'silver' ? SILVER : [0.08, 0.08, 0.08];
  }
  const zone = zoneOf(room, xMm, zMm);
  return zone && FLOOR_COLOR[zone];
}

/** Multiplicador do manual: 1,3 na área certa e 1,1 na trocada, um em cima do outro. */
export const rescueMultiplier = (objects: Array<{ kind: VictimKind; rescued: RescueZone | null }>): number =>
  objects.reduce((m, { kind, rescued }) => (rescued ? m * ((kind === 'live') === (rescued === 'green') ? 1.3 : 1.1) : m), 1);

export interface VictimSpot {
  id: number;
  kind: VictimKind;
  xMm: number;
  zMm: number;
}

/** Sorteio repetível: o mesmo número dá sempre as mesmas posições. */
function randomFrom(seed: number): () => number {
  let state = (seed * 2654435761) >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 2 ** 32;
  };
}

/** Duas vivas e uma morta, longe das portas, das áreas e umas das outras. Rodada 0 é a de treino. */
export function placeVictims(room: RescueRoom, round = 0): VictimSpot[] {
  const kinds: VictimKind[] = ['live', 'live', 'dead'];
  // As posições de treino valem para a sala onde ela estiver
  const [offX, offZ] = [room.minX - RESCUE_ROOM.minX, room.minZ - RESCUE_ROOM.minZ];
  const training: Array<[number, number]> = [[560, -260], [420, 60], [640, 300]];
  const chosen: Array<[number, number]> = round === 0 ? training.map(([x, z]) => [Math.round(x + offX), Math.round(z + offZ)]) : [];
  const random = randomFrom(round);
  const margin = 130;
  for (let tries = 0; chosen.length < kinds.length && tries < 2000; tries++) {
    const x = room.minX + margin + random() * (room.maxX - room.minX - 2 * margin);
    const z = room.minZ + margin + random() * (room.maxZ - room.minZ - 2 * margin);
    const free =
      room.zones.every((zone) => insideZone(zone, x, z) < -90) &&
      room.doors.every((d) => Math.hypot(x - room.minX, z - d.z) > 260) &&
      chosen.every(([a, b]) => Math.hypot(x - a, z - b) > 220);
    if (free) chosen.push([Math.round(x), Math.round(z)]);
  }
  return chosen.map(([xMm, zMm], i) => ({ id: i + 1, kind: kinds[i], xMm, zMm }));
}
