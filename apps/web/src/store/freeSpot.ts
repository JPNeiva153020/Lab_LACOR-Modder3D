import type { CircuitPartInstance } from '@lacor/schema';
import { CATALOG_BY_ID } from '@lacor/catalog';

const PITCH_MM = 2.54;
const STEP_MM = PITCH_MM * 2;
const CLEARANCE_MM = 4;
const MAX_RINGS = 120;

/** Largura e profundidade reais quando abas ou hélice passam do corpo descrito no catálogo. */
const OVERHANG_MM: Record<string, { width: number; depth: number }> = {
  'actuator.servo.mg995': { width: 55, depth: 24 },
  'actuator.motor.fa130': { width: 44, depth: 52 },
};

function halfFootprint(componentId: string, rotationDeg: number): [number, number] {
  const size = OVERHANG_MM[componentId] ?? CATALOG_BY_ID[componentId]?.physical.dimensionsMm;
  if (!size) return [10, 10];
  const sideways = rotationDeg % 180 !== 0;
  return sideways ? [size.depth / 2, size.width / 2] : [size.width / 2, size.depth / 2];
}

const onGrid = (mm: number) => Number((Math.round(mm / PITCH_MM) * PITCH_MM).toFixed(2));

/** Posição livre mais próxima de `near`, varrendo a bancada em anéis quadrados. */
export function findFreeSpot(
  parts: CircuitPartInstance[],
  componentId: string,
  near: [number, number],
  rotationDeg = 0,
): [number, number] {
  const [hw, hd] = halfFootprint(componentId, rotationDeg);
  const taken = parts.map((p) => {
    const [w, d] = halfFootprint(p.componentId, p.rotationDeg);
    return { x: p.positionMm[0], z: p.positionMm[1], w, d };
  });
  const isFree = (x: number, z: number) =>
    taken.every(
      (t) =>
        Math.abs(x - t.x) >= hw + t.w + CLEARANCE_MM || Math.abs(z - t.z) >= hd + t.d + CLEARANCE_MM,
    );

  const origin: [number, number] = [onGrid(near[0]), onGrid(near[1])];
  for (let ring = 0; ring <= MAX_RINGS; ring++) {
    let best: [number, number] | null = null;
    let bestDist = Infinity;
    for (let i = -ring; i <= ring; i++) {
      for (let j = -ring; j <= ring; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== ring) continue;
        const x = origin[0] + i * STEP_MM;
        const z = origin[1] + j * STEP_MM;
        const dist = i * i + j * j;
        if (dist < bestDist && isFree(x, z)) {
          best = [onGrid(x), onGrid(z)];
          bestDist = dist;
        }
      }
    }
    if (best) return best;
  }
  return origin;
}
