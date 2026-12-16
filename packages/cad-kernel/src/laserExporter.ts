import type { CrossSection, Manifold, ManifoldToplevel } from 'manifold-3d';
import {
  ManifoldTracker,
  buildVisualManifold,
  initManifold,
} from './manifoldEngine.js';
import { evaluateCodeCad, type EvaluateCodeCadOptions } from './codeCadSandbox.js';
import type { CadVisualDoc, LaserExportResult, LaserSheet2D } from './types.js';

export interface LaserExportOptions {
  mode: 'auto_sheets' | 'top_projection';
  kerfMm: number;
  docName: string;
}

function signedPolygonArea(pts: Array<[number, number]>): number {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    a += x1 * y2 - x2 * y1;
  }
  return a * 0.5;
}

function crossSectionToSheet(
  tracker: ManifoldTracker,
  rawSection: CrossSection,
  name: string,
  sliceYMm: number,
  kerfMm: number,
): LaserSheet2D | null {
  if (rawSection.isEmpty()) return null;

  let section = rawSection;
  if (kerfMm > 0.005) {
    const offsetSec = tracker.trackSection(section.offset(kerfMm / 2, 'Round', 2, 16));
    if (!offsetSec.isEmpty()) {
      section = offsetSec;
    }
  }

  const polys = section.toPolygons();
  if (polys.length === 0) return null;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const poly of polys) {
    for (const [x, y] of poly) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (!Number.isFinite(minX) || !Number.isFinite(maxX)) return null;

  const contours = polys
    .filter((p) => p.length >= 3)
    .map((poly) => {
      const shifted: Array<[number, number]> = poly.map(([x, y]) => [
        Number((x - minX).toFixed(3)),
        Number((y - minY).toFixed(3)),
      ]);
      // In Manifold CrossSection, CCW (>0) is outer boundary and CW (<0) is inner hole
      return {
        points: shifted,
        isHole: signedPolygonArea(shifted) < 0,
      };
    });

  if (contours.length === 0) return null;

  return {
    name,
    sliceYMm: Number(sliceYMm.toFixed(2)),
    widthMm: Number((maxX - minX).toFixed(2)),
    heightMm: Number((maxY - minY).toFixed(2)),
    offsetXMm: 0,
    offsetYMm: 0,
    contours,
  };
}

/**
 * Generates an AutoCAD R12/2000 compatible ASCII `.DXF` in millimeters (`$INSUNITS = 4`)
 * with `CUT` (red, ACI 1) closed polylines and `ENGRAVE` (blue, ACI 5) bounding markers.
 */
export function exportLaserSheetsToDxf(sheets: LaserSheet2D[]): string {
  const lines: string[] = [
    '0',
    'SECTION',
    '2',
    'HEADER',
    '9',
    '$INSUNITS',
    '70',
    '4', // millimeters
    '0',
    'ENDSEC',
    '0',
    'SECTION',
    '2',
    'TABLES',
    '0',
    'TABLE',
    '2',
    'LAYER',
    '70',
    '2',
    '0',
    'LAYER',
    '2',
    'CUT',
    '70',
    '0',
    '62',
    '1', // Red
    '6',
    'CONTINUOUS',
    '0',
    'LAYER',
    '2',
    'ENGRAVE',
    '70',
    '0',
    '62',
    '5', // Blue
    '6',
    'CONTINUOUS',
    '0',
    'ENDTAB',
    '0',
    'ENDSEC',
    '0',
    'SECTION',
    '2',
    'ENTITIES',
  ];

  for (const sheet of sheets) {
    for (const c of sheet.contours) {
      if (c.points.length < 3) continue;
      lines.push('0', 'POLYLINE', '8', 'CUT', '62', '1', '66', '1', '70', '1');
      for (const [px, py] of c.points) {
        lines.push(
          '0',
          'VERTEX',
          '8',
          'CUT',
          '10',
          (px + sheet.offsetXMm).toFixed(3),
          '20',
          (py + sheet.offsetYMm).toFixed(3),
          '30',
          '0.000',
        );
      }
      lines.push('0', 'SEQEND');
    }

    // Subtle engrave label at bottom-left of each nested sheet
    lines.push(
      '0',
      'TEXT',
      '8',
      'ENGRAVE',
      '62',
      '5',
      '10',
      (sheet.offsetXMm + 2).toFixed(3),
      '20',
      (sheet.offsetYMm + 2).toFixed(3),
      '30',
      '0.000',
      '40',
      '3.0',
      '1',
      sheet.name.replace(/[^\x20-\x7E]/g, ''),
    );
  }

  lines.push('0', 'ENDSEC', '0', 'EOF', '');
  return lines.join('\n');
}

/**
 * Generates an exact physical-millimeter `.SVG` ready for LightBurn / Inkscape / laser cutters.
 */
export function exportLaserSheetsToSvg(
  sheets: LaserSheet2D[],
  totalWidthMm: number,
  totalHeightMm: number,
  docName: string,
): string {
  const pad = 6;
  const w = Number((totalWidthMm + pad * 2).toFixed(2));
  const h = Number((totalHeightMm + pad * 2).toFixed(2));

  const paths: string[] = [];
  for (const sheet of sheets) {
    const ox = sheet.offsetXMm + pad;
    const oy = sheet.offsetYMm + pad;
    const dParts: string[] = [];
    for (const c of sheet.contours) {
      if (c.points.length < 3) continue;
      const cmds = c.points.map(
        ([px, py], i) => `${i === 0 ? 'M' : 'L'}${(px + ox).toFixed(3)},${(h - (py + oy)).toFixed(3)}`,
      );
      dParts.push(`${cmds.join(' ')} Z`);
    }
    paths.push(
      `  <g id="${sheet.name.replace(/[^a-zA-Z0-9_-]/g, '_')}">`,
      `    <path d="${dParts.join(' ')}" fill="none" stroke="#ff0000" stroke-width="0.15" />`,
      `    <text x="${(ox + 2).toFixed(2)}" y="${(h - oy + 4.2).toFixed(2)}" font-family="monospace" font-size="3.2" fill="#0066ff">${sheet.name}</text>`,
      `  </g>`,
    );
  }

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}">`,
    `  <title>${docName} — Lab LACOR Laser Cut</title>`,
    ...paths,
    `</svg>`,
    '',
  ].join('\n');
}

export function extractAndExportLaser(
  tracker: ManifoldTracker,
  solidYUp: Manifold,
  opts: LaserExportOptions,
): LaserExportResult {
  const kerfMm = Math.max(0, Math.min(1.0, opts.kerfMm));
  // Rotate +90 around X so Y-up height maps to Manifold's +Z slicing axis
  const solidZUp = tracker.track(solidYUp.rotate([90, 0, 0]));
  const bbox = solidZUp.boundingBox();
  const zMin = bbox.min[2];
  const zMax = bbox.max[2];
  const zSpan = zMax - zMin;

  const sheets: LaserSheet2D[] = [];

  if (opts.mode === 'auto_sheets' && zSpan > 4.0) {
    // Sample 24 horizontal heights to detect distinct flat plate slabs (e.g. Drone MDF lower + upper decks!)
    const sampleCount = 24;
    const samples: Array<{ z: number; area: number }> = [];
    let maxArea = 0;

    for (let i = 0; i < sampleCount; i++) {
      const z = zMin + ((i + 0.5) / sampleCount) * zSpan;
      const sec = tracker.trackSection(solidZUp.slice(z));
      const area = sec.isEmpty() ? 0 : sec.area();
      if (area > maxArea) maxArea = area;
      samples.push({ z, area });
    }

    const plateThreshold = maxArea * 0.22;
    const bands: Array<{ zStart: number; zEnd: number }> = [];
    let inBand = false;
    let bandStart = 0;
    let bandEnd = 0;

    for (const s of samples) {
      if (s.area >= plateThreshold) {
        if (!inBand) {
          inBand = true;
          bandStart = s.z;
        }
        bandEnd = s.z;
      } else if (inBand) {
        bands.push({ zStart: bandStart, zEnd: bandEnd });
        inBand = false;
      }
    }
    if (inBand) {
      bands.push({ zStart: bandStart, zEnd: bandEnd });
    }

    if (bands.length >= 2) {
      bands.forEach((b, idx) => {
        const midZ = (b.zStart + b.zEnd) / 2;
        const sec = tracker.trackSection(solidZUp.slice(midZ));
        const sh = crossSectionToSheet(
          tracker,
          sec,
          `Chapa_${idx + 1}_Y${midZ.toFixed(1)}mm`,
          midZ,
          kerfMm,
        );
        if (sh) sheets.push(sh);
      });
    }
  }

  // Fallback or explicit top_projection mode: full top-down silhouette
  if (sheets.length === 0) {
    const proj = tracker.trackSection(solidZUp.project());
    const sh = crossSectionToSheet(tracker, proj, 'Chapa_1_Projecao', zMin, kerfMm);
    if (sh) sheets.push(sh);
  }

  if (sheets.length === 0) {
    return {
      ok: false,
      mode: opts.mode,
      kerfMm,
      sheets: [],
      totalWidthMm: 0,
      totalHeightMm: 0,
      dxfContent: '',
      svgContent: '',
      error: 'Nenhum contorno 2D válido encontrado para corte laser.',
    };
  }

  // Auto-nest sheets side-by-side with 10 mm kerf-safe gap
  const gapMm = 10;
  let cursorX = 0;
  let maxH = 0;
  for (const sh of sheets) {
    sh.offsetXMm = Number(cursorX.toFixed(2));
    sh.offsetYMm = 0;
    cursorX += sh.widthMm + gapMm;
    if (sh.heightMm > maxH) maxH = sh.heightMm;
  }
  const totalWidthMm = Number(Math.max(0, cursorX - gapMm).toFixed(2));
  const totalHeightMm = Number(maxH.toFixed(2));

  const dxfContent = exportLaserSheetsToDxf(sheets);
  const svgContent = exportLaserSheetsToSvg(sheets, totalWidthMm, totalHeightMm, opts.docName);

  return {
    ok: true,
    mode: opts.mode,
    kerfMm,
    sheets,
    totalWidthMm,
    totalHeightMm,
    dxfContent,
    svgContent,
  };
}

export async function evaluateLaserExportFromVisualDoc(
  doc: CadVisualDoc,
  opts: LaserExportOptions,
  wasmUrl?: string,
): Promise<LaserExportResult> {
  const tracker = new ManifoldTracker();
  try {
    const wasm: ManifoldToplevel = await initManifold(wasmUrl);
    const solid = buildVisualManifold(tracker, wasm, doc);
    if (!solid || solid.isEmpty()) {
      return {
        ok: false,
        mode: opts.mode,
        kerfMm: opts.kerfMm,
        sheets: [],
        totalWidthMm: 0,
        totalHeightMm: 0,
        dxfContent: '',
        svgContent: '',
        error: 'Não há geometria CAD ativa para exportar para corte laser.',
      };
    }
    return extractAndExportLaser(tracker, solid, opts);
  } catch (err) {
    return {
      ok: false,
      mode: opts.mode,
      kerfMm: opts.kerfMm,
      sheets: [],
      totalWidthMm: 0,
      totalHeightMm: 0,
      dxfContent: '',
      svgContent: '',
      error: err instanceof Error ? err.message : String(err),
    };
  } finally {
    tracker.disposeAll();
  }
}

export async function evaluateLaserExportFromCodeCad(
  code: string,
  evalOpts: EvaluateCodeCadOptions,
  laserOpts: LaserExportOptions,
): Promise<LaserExportResult> {
  const evalRes = await evaluateCodeCad(code, evalOpts);
  if (!evalRes.ok || evalRes.parts.length === 0) {
    return {
      ok: false,
      mode: laserOpts.mode,
      kerfMm: laserOpts.kerfMm,
      sheets: [],
      totalWidthMm: 0,
      totalHeightMm: 0,
      dxfContent: '',
      svgContent: '',
      error: evalRes.error ?? 'Peça Code-CAD vazia.',
    };
  }

  const tracker = new ManifoldTracker();
  try {
    const wasm = await initManifold(evalOpts.wasmUrl);
    const manifolds: Manifold[] = [];
    for (const part of evalRes.parts) {
      const mesh = new wasm.Mesh({
        numProp: 3,
        vertProperties: part.positions,
        triVerts: part.indices,
      });
      mesh.merge();
      manifolds.push(tracker.track(new wasm.Manifold(mesh)));
    }
    const combined =
      manifolds.length === 1 ? manifolds[0] : tracker.track(wasm.Manifold.union(manifolds));
    return extractAndExportLaser(tracker, combined, laserOpts);
  } catch (err) {
    return {
      ok: false,
      mode: laserOpts.mode,
      kerfMm: laserOpts.kerfMm,
      sheets: [],
      totalWidthMm: 0,
      totalHeightMm: 0,
      dxfContent: '',
      svgContent: '',
      error: err instanceof Error ? err.message : String(err),
    };
  } finally {
    tracker.disposeAll();
  }
}
