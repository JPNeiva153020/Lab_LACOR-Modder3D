import { CAD_MATERIAL_BY_ID } from './materials.js';
import type { CadDfmReport, CadMaterialId, CadMeshPart } from './types.js';

const MAX_OVERLAY_TRIS = 2000;
const OVERHANG_NY_THRESHOLD = -Math.SQRT1_2; // -cos(45 deg) ~= -0.7071
const FILAMENT_175_AREA_MM2 = Math.PI * 0.875 * 0.875; // 2.40528 mm²

/**
 * Fast Design-for-Manufacturing (DFM) analyzer for 3D printing:
 * detects >45° overhangs above the build plate, thin walls, filament length, print time & cost.
 */
export function analyzeCadDfm(
  parts: CadMeshPart[],
  cadMassGrams: number,
  materialId: CadMaterialId,
  wallMm: number,
  bboxSizeMm: [number, number, number],
): CadDfmReport {
  const mat = CAD_MATERIAL_BY_ID[materialId] ?? CAD_MATERIAL_BY_ID.pla;
  let globalMinY = Infinity;
  let totalAreaMm2 = 0;

  for (const p of parts) {
    if (p.bboxMin[1] < globalMinY) globalMinY = p.bboxMin[1];
    totalAreaMm2 += p.surfaceAreaMm2;
  }
  if (!Number.isFinite(globalMinY)) globalMinY = 0;

  let overhangAreaMm2 = 0;
  let overhangTriangleCount = 0;
  const overhangPositions: number[] = [];

  for (const p of parts) {
    const pos = p.positions;
    const idx = p.indices;
    for (let i = 0; i + 2 < idx.length; i += 3) {
      const i0 = idx[i] * 3;
      const i1 = idx[i + 1] * 3;
      const i2 = idx[i + 2] * 3;

      const x0 = pos[i0];
      const y0 = pos[i0 + 1];
      const z0 = pos[i0 + 2];
      const x1 = pos[i1];
      const y1 = pos[i1 + 1];
      const z1 = pos[i1 + 2];
      const x2 = pos[i2];
      const y2 = pos[i2 + 1];
      const z2 = pos[i2 + 2];

      const avgY = (y0 + y1 + y2) / 3;
      if (avgY <= globalMinY + 0.6) continue; // resting directly on build plate

      const ux = x1 - x0;
      const uy = y1 - y0;
      const uz = z1 - z0;
      const vx = x2 - x0;
      const vy = y2 - y0;
      const vz = z2 - z0;

      const cx = uy * vz - uz * vy;
      const cy = uz * vx - ux * vz;
      const cz = ux * vy - uy * vx;
      const len = Math.hypot(cx, cy, cz);
      if (len < 1e-8) continue;

      const ny = cy / len;
      if (ny < OVERHANG_NY_THRESHOLD) {
        const triArea = len * 0.5;
        overhangAreaMm2 += triArea;
        overhangTriangleCount++;
        if (overhangTriangleCount <= MAX_OVERLAY_TRIS) {
          // Slight outward offset along normal (-0.08 mm) to prevent Z-fighting in Three.js
          const nx = (cx / len) * 0.08;
          const nyo = ny * 0.08;
          const nz = (cz / len) * 0.08;
          overhangPositions.push(
            x0 + nx,
            y0 + nyo,
            z0 + nz,
            x1 + nx,
            y1 + nyo,
            z1 + nz,
            x2 + nx,
            y2 + nyo,
            z2 + nz,
          );
        }
      }
    }
  }

  const overhangPct =
    totalAreaMm2 > 0 ? Number(((overhangAreaMm2 / totalAreaMm2) * 100).toFixed(1)) : 0;
  const needsSupports = overhangAreaMm2 > 45; // > 0.45 cm² unsupported overhang
  const minDimensionMm =
    parts.length > 0 ? Number(Math.min(...bboxSizeMm).toFixed(2)) : 0;
  const thinWallWarning = (mat.printable && wallMm < 1.2) || (minDimensionMm > 0 && minDimensionMm < 1.2);

  // Filament meters (Ø1.75 mm), print time (~1.8 min/g + 6 min warmup) & BRL estimate (R$ 110/kg)
  const effectiveVolMm3 = mat.densityGCm3 > 0 ? (cadMassGrams / mat.densityGCm3) * 1000 : 0;
  const filamentMeters = mat.printable
    ? Number((effectiveVolMm3 / FILAMENT_175_AREA_MM2 / 1000).toFixed(2))
    : 0;
  const estimatedPrintMinutes =
    mat.printable && cadMassGrams > 0 ? Math.round(6 + cadMassGrams * 1.85) : 0;
  const estimatedCostBrl = Number(((cadMassGrams / 1000) * (mat.printable ? 115 : 65)).toFixed(2));

  return {
    printable: mat.printable,
    needsSupports,
    overhangAreaMm2: Number(overhangAreaMm2.toFixed(1)),
    overhangPct,
    overhangTriangleCount,
    overhangPositions,
    thinWallWarning,
    minDimensionMm,
    filamentMeters,
    estimatedPrintMinutes,
    estimatedCostBrl,
  };
}
