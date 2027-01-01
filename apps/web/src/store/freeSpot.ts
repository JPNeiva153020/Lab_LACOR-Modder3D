import type { CircuitPartInstance } from '@lacor/schema';
import { CATALOG_BY_ID } from '@lacor/catalog';

const PITCH_MM = 2.54;
const STEP_MM = PITCH_MM * 2;
const CLEARANCE_MM = 4;
const MAX_RINGS = 400;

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
  // Quem tapou o ponto anterior quase sempre tapa o vizinho: perguntar a ele primeiro poupa a lista toda
  let last: (typeof taken)[number] | undefined;
  const hits = (t: (typeof taken)[number], x: number, z: number) =>
    Math.abs(x - t.x) < hw + t.w + CLEARANCE_MM && Math.abs(z - t.z) < hd + t.d + CLEARANCE_MM;
  const blockerAt = (x: number, z: number) => (last && hits(last, x, z) ? last : (last = taken.find((t) => hits(t, x, z))));

  const origin: [number, number] = [onGrid(near[0]), onGrid(near[1])];
  for (let ring = 0; ring <= MAX_RINGS; ring++) {
    let best: [number, number] | null = null;
    let bestDist = Infinity;
    // Os quatro lados do anel. O ponto livre mais perto do meio do lado ganha
    for (const side of [-1, 1]) {
      for (const upright of [true, false]) {
        for (let k = -ring; k <= ring; k++) {
          const [i, j] = upright ? [side * ring, k] : [k, side * ring];
          const x = origin[0] + i * STEP_MM;
          const z = origin[1] + j * STEP_MM;
          const t = blockerAt(x, z);
          if (t) {
            // Salta direto para depois da peça que está no caminho
            const end = upright ? t.z + hd + t.d - origin[1] : t.x + hw + t.w - origin[0];
            k = Math.max(k, Math.ceil((end + CLEARANCE_MM) / STEP_MM - 1e-9) - 1);
            continue;
          }
          const dist = i * i + j * j;
          if (dist < bestDist) {
            best = [onGrid(x), onGrid(z)];
            bestDist = dist;
          }
        }
      }
    }
    if (best) return best;
  }
  return origin;
}
