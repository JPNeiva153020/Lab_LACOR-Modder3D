import type { CadMaterialId, CadMaterialSpec } from './types.js';

export const CAD_MATERIALS: CadMaterialSpec[] = [
  {
    id: 'pla',
    name: 'PLA (Impressão 3D)',
    shortName: 'PLA',
    densityGCm3: 1.24,
    colorHex: '#38bdf8',
    metalness: 0.06,
    roughness: 0.42,
    opacity: 1.0,
    printable: true,
  },
  {
    id: 'petg',
    name: 'PETG (Estrutural)',
    shortName: 'PETG',
    densityGCm3: 1.27,
    colorHex: '#22c55e',
    metalness: 0.08,
    roughness: 0.34,
    opacity: 1.0,
    printable: true,
  },
  {
    id: 'abs',
    name: 'ABS (Alta Temp.)',
    shortName: 'ABS',
    densityGCm3: 1.04,
    colorHex: '#f97316',
    metalness: 0.05,
    roughness: 0.48,
    opacity: 1.0,
    printable: true,
  },
  {
    id: 'acrylic',
    name: 'Acrílico Laser (PMMA)',
    shortName: 'Acrílico',
    densityGCm3: 1.18,
    colorHex: '#7dd3fc',
    metalness: 0.04,
    roughness: 0.12,
    opacity: 0.78,
    printable: false,
  },
  {
    id: 'mdf',
    name: 'MDF Corte Laser',
    shortName: 'MDF',
    densityGCm3: 0.75,
    colorHex: '#b48a5a',
    metalness: 0.02,
    roughness: 0.85,
    opacity: 1.0,
    printable: false,
  },
  {
    id: 'aluminum',
    name: 'Alumínio 6061',
    shortName: 'Alumínio',
    densityGCm3: 2.7,
    colorHex: '#cbd5e1',
    metalness: 0.88,
    roughness: 0.28,
    opacity: 1.0,
    printable: false,
  },
  {
    id: 'steel',
    name: 'Aço / Lastro Sumô',
    shortName: 'Aço',
    densityGCm3: 7.85,
    colorHex: '#64748b',
    metalness: 0.9,
    roughness: 0.32,
    opacity: 1.0,
    printable: false,
  },
];

export const CAD_MATERIAL_BY_ID: Record<CadMaterialId, CadMaterialSpec> = Object.fromEntries(
  CAD_MATERIALS.map((m) => [m.id, m]),
) as Record<CadMaterialId, CadMaterialSpec>;

/**
 * Computes realistic mass in grams using shell + infill volume for 3D-printed parts
 * or full solid volume for sheet/machined materials (or 100% infill).
 */
export function calculatePrintedMassGrams(
  volumeMm3: number,
  surfaceAreaMm2: number,
  materialId: CadMaterialId,
  wallMm: number,
  infillPct: number,
): number {
  if (volumeMm3 <= 0) return 0;
  const mat = CAD_MATERIAL_BY_ID[materialId] ?? CAD_MATERIAL_BY_ID.pla;
  const clampedInfill = Math.max(0, Math.min(100, infillPct)) / 100;

  let effectiveVolumeMm3 = volumeMm3;
  if (mat.printable && clampedInfill < 0.999) {
    const safeWall = Math.max(0.4, wallMm);
    const vShell = Math.min(volumeMm3, Math.max(0, surfaceAreaMm2) * safeWall);
    effectiveVolumeMm3 = vShell + clampedInfill * (volumeMm3 - vShell);
  }

  // 1 cm³ = 1000 mm³
  return Number(((effectiveVolumeMm3 / 1000) * mat.densityGCm3).toFixed(3));
}

export function combineCenterOfMass(
  items: Array<{ massGrams: number; comMm: [number, number, number] }>,
): [number, number, number] {
  let totalM = 0;
  let sx = 0;
  let sy = 0;
  let sz = 0;

  for (const item of items) {
    if (item.massGrams <= 0) continue;
    totalM += item.massGrams;
    sx += item.massGrams * item.comMm[0];
    sy += item.massGrams * item.comMm[1];
    sz += item.massGrams * item.comMm[2];
  }

  if (totalM <= 0) return [0, 0, 0];
  return [
    Number((sx / totalM).toFixed(2)),
    Number((sy / totalM).toFixed(2)),
    Number((sz / totalM).toFixed(2)),
  ];
}
