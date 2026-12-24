import Module, {
  type CrossSection,
  type Manifold,
  type ManifoldToplevel,
  type Vec3,
} from 'manifold-3d';
import { CATALOG_BY_ID } from '@lacor/catalog';
import { analyzeCadDfm } from './dfmAnalyzer.js';
import { calculatePrintedMassGrams, combineCenterOfMass } from './materials.js';
import { createManifoldFromStlData } from './stlImporter.js';
import type {
  CadEvalResult,
  CadFeatureNode,
  CadFeatureShape,
  CadMaterialId,
  CadMeshPart,
  CadParamDef,
  CadSliceConfig,
  CadVisualDoc,
} from './types.js';

let wasmPromise: Promise<ManifoldToplevel> | null = null;

/**
 * Lazily initializes the manifold-3d WASM module once per process/worker.
 * In Browser/Vite Web Worker, pass the resolved `manifold.wasm?url` string.
 */
export function initManifold(wasmUrl?: string): Promise<ManifoldToplevel> {
  if (!wasmPromise) {
    wasmPromise = Module(
      wasmUrl
        ? {
            locateFile: () => wasmUrl,
          }
        : undefined,
    ).then((wasm) => {
      wasm.setup();
      return wasm;
    });
  }
  return wasmPromise;
}

/**
 * Tracks every Manifold and CrossSection allocated during an evaluation run
 * and guarantees explicit `.delete()` in `finally` for zero WASM heap leaks.
 */
export class ManifoldTracker {
  private readonly manifolds = new Set<Manifold>();
  private readonly sections = new Set<CrossSection>();

  track<T extends Manifold>(m: T): T {
    this.manifolds.add(m);
    return m;
  }

  trackSection<T extends CrossSection>(s: T): T {
    this.sections.add(s);
    return s;
  }

  disposeAll(): void {
    for (const m of this.manifolds) {
      try {
        m.delete();
      } catch {
        // already deleted
      }
    }
    this.manifolds.clear();

    for (const s of this.sections) {
      try {
        s.delete();
      } catch {
        // already deleted
      }
    }
    this.sections.clear();
  }
}

export function createBoxYUp(
  tracker: ManifoldTracker,
  wasm: ManifoldToplevel,
  width: number,
  height: number,
  depth: number,
  center = false,
): Manifold {
  const w = Math.max(0.2, width);
  const h = Math.max(0.2, height);
  const d = Math.max(0.2, depth);
  const base = tracker.track(wasm.Manifold.cube([w, h, d], true));
  if (center) return base;
  return tracker.track(base.translate([0, h / 2, 0]));
}

export function createCylinderYUp(
  tracker: ManifoldTracker,
  wasm: ManifoldToplevel,
  radius: number,
  height: number,
  segments = 36,
  center = false,
): Manifold {
  const r = Math.max(0.2, radius);
  const h = Math.max(0.2, height);
  const seg = Math.max(8, Math.round(segments));
  const raw = tracker.track(wasm.Manifold.cylinder(h, r, r, seg, true));
  const upright = tracker.track(raw.rotate([-90, 0, 0]));
  if (center) return upright;
  return tracker.track(upright.translate([0, h / 2, 0]));
}

export function createSphereYUp(
  tracker: ManifoldTracker,
  wasm: ManifoldToplevel,
  radius: number,
  segments = 32,
  center = false,
): Manifold {
  const r = Math.max(0.2, radius);
  const seg = Math.max(8, Math.round(segments));
  const s = tracker.track(wasm.Manifold.sphere(r, seg));
  if (center) return s;
  return tracker.track(s.translate([0, r, 0]));
}

/**
 * Creates a right-triangular wedge/ramp (e.g. Sumo robot front blade) resting on Y = 0.
 * High edge is at -Z (back), low sharp edge slopes down to +Z (front).
 */
export function createRampYUp(
  tracker: ManifoldTracker,
  wasm: ManifoldToplevel,
  width: number,
  height: number,
  depth: number,
): Manifold {
  const w = Math.max(0.5, width);
  const h = Math.max(0.5, height);
  const d = Math.max(0.5, depth);
  const poly: Array<[number, number]> = [
    [-d / 2, 0],
    [d / 2, 0],
    [-d / 2, h],
  ];
  const cs = tracker.trackSection(new wasm.CrossSection([poly]));
  const extruded = tracker.track(cs.extrude(w, 1, 0, [1, 1], true));
  // Extrude is along Z; rotating -90 around Y maps X->Z and Z->-X, so width is along X and slope along +Z
  return tracker.track(extruded.rotate([0, -90, 0]));
}

export interface SketchExtrudeOptions {
  fillet2dMm?: number;
  scaleTop?: number;
  twistDeg?: number;
  divisions?: number;
}

/**
 * Extrudes a 2D polygon contour (in XZ coordinates) upward along +Y (base at Y = 0),
 * with optional 2D corner rounding via CrossSection.offset (-r then +r) and draft/twist.
 */
export function createSketchExtrudeYUp(
  tracker: ManifoldTracker,
  wasm: ManifoldToplevel,
  points2d: Array<[number, number]>,
  height: number,
  opts: SketchExtrudeOptions = {},
): Manifold {
  if (points2d.length < 3) {
    throw new Error('Sketch 2D precisa de pelo menos 3 pontos para formar um polígono fechado.');
  }
  const h = Math.max(0.4, height);
  // Flip Z -> -Y so rotating -90 around X maps 2D (x, y) cleanly to 3D (x, z),
  // and guarantee CCW positive winding so CrossSection never treats the contour as a hole!
  const poly: Array<[number, number]> = points2d.map(([x, z]) => [x, -z]);
  let area2 = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, y1] = poly[i];
    const [x2, y2] = poly[(i + 1) % poly.length];
    area2 += x1 * y2 - x2 * y1;
  }
  if (area2 < 0) poly.reverse();
  let cs = tracker.trackSection(new wasm.CrossSection([poly]));

  const r = Math.max(0, opts.fillet2dMm ?? 0);
  if (r > 0.05) {
    const eroded = tracker.trackSection(cs.offset(-r, 'Round', 2, 16));
    if (!eroded.isEmpty()) {
      const rounded = tracker.trackSection(eroded.offset(r, 'Round', 2, 16));
      if (!rounded.isEmpty()) {
        cs = rounded;
      }
    }
  }

  const scaleTop = Math.max(0.05, opts.scaleTop ?? 1);
  const twistDeg = opts.twistDeg ?? 0;
  const nDiv = opts.divisions ?? (Math.abs(twistDeg) > 0.1 ? 16 : 1);
  const extruded = tracker.track(cs.extrude(h, nDiv, twistDeg, [scaleTop, scaleTop], false));
  // Extrude goes along +Z; rotate -90 around X maps +Z -> +Y and +Y -> -Z (restoring our original XZ)
  return tracker.track(extruded.rotate([-90, 0, 0]));
}

export function createRoundedBoxYUp(
  tracker: ManifoldTracker,
  wasm: ManifoldToplevel,
  width: number,
  height: number,
  depth: number,
  radius = 3,
): Manifold {
  const hw = Math.max(1, width) / 2;
  const hd = Math.max(1, depth) / 2;
  const safeR = Math.min(Math.max(0, radius), Math.min(hw, hd) * 0.45);
  return createSketchExtrudeYUp(
    tracker,
    wasm,
    [
      [-hw, -hd],
      [hw, -hd],
      [hw, hd],
      [-hw, hd],
    ],
    height,
    { fillet2dMm: safeR },
  );
}

export interface ElectronicCutoutOptions {
  cutHeightMm?: number;
  toleranceMm?: number;
  includeHoles?: boolean;
  holesOnly?: boolean;
}

/**
 * Builds a watertight boolean cutout solid (pocket + real mounting holes)
 * directly from the physical datasheet manifest in `@lacor/catalog`.
 */
export function buildElectronicMountCutout(
  tracker: ManifoldTracker,
  wasm: ManifoldToplevel,
  componentId: string,
  opts: ElectronicCutoutOptions = {},
): Manifold {
  const manifest = CATALOG_BY_ID[componentId];
  if (!manifest) {
    throw new Error(`Componente desconhecido para recorte CAD: "${componentId}"`);
  }

  const cutH = Math.max(2, opts.cutHeightMm ?? 24);
  const tol = Math.max(0, opts.toleranceMm ?? manifest.physical.cadCutoutProfile?.toleranceMm ?? 0.3);
  const includeHoles = opts.includeHoles ?? true;
  const holesOnly = opts.holesOnly ?? false;

  const solids: Manifold[] = [];

  if (!holesOnly) {
    const profile = manifest.physical.cadCutoutProfile;
    const baseW = (profile?.widthMm ?? manifest.physical.dimensionsMm.width) + tol * 2;
    const baseD = (profile?.depthMm ?? manifest.physical.dimensionsMm.depth) + tol * 2;
    if (profile?.type === 'circle') {
      solids.push(createCylinderYUp(tracker, wasm, baseW / 2, cutH, 36, true));
    } else {
      solids.push(createBoxYUp(tracker, wasm, baseW, cutH, baseD, true));
    }
  }

  if (includeHoles && manifest.physical.mountHoles.length > 0) {
    for (const hole of manifest.physical.mountHoles) {
      const r = (hole.diameterMm + tol) / 2;
      const cyl = createCylinderYUp(tracker, wasm, r, cutH + 2, 24, true);
      solids.push(tracker.track(cyl.translate([hole.posMm[0], 0, hole.posMm[2]])));
    }
  }

  if (solids.length === 0) {
    return createBoxYUp(tracker, wasm, 10, cutH, 10, true);
  }
  if (solids.length === 1) {
    return solids[0];
  }
  return tracker.track(wasm.Manifold.union(solids));
}

function applyTransform(
  tracker: ManifoldTracker,
  solid: Manifold,
  pos: [number, number, number],
  rot: [number, number, number],
): Manifold {
  let curr = solid;
  if (rot[0] !== 0 || rot[1] !== 0 || rot[2] !== 0) {
    curr = tracker.track(curr.rotate(rot));
  }
  if (pos[0] !== 0 || pos[1] !== 0 || pos[2] !== 0) {
    curr = tracker.track(curr.translate(pos));
  }
  return curr;
}

/**
 * Exact volumetric center of mass via signed tetrahedron integration over closed triangle mesh.
 */
function computeVolumetricCoM(
  positions: Float32Array,
  indices: Uint32Array,
): [number, number, number] {
  let volSum = 0;
  let cx = 0;
  let cy = 0;
  let cz = 0;

  for (let i = 0; i + 2 < indices.length; i += 3) {
    const i0 = indices[i] * 3;
    const i1 = indices[i + 1] * 3;
    const i2 = indices[i + 2] * 3;

    const x0 = positions[i0];
    const y0 = positions[i0 + 1];
    const z0 = positions[i0 + 2];
    const x1 = positions[i1];
    const y1 = positions[i1 + 1];
    const z1 = positions[i1 + 2];
    const x2 = positions[i2];
    const y2 = positions[i2 + 1];
    const z2 = positions[i2 + 2];

    const v6 =
      x0 * (y1 * z2 - z1 * y2) -
      y0 * (x1 * z2 - z1 * x2) +
      z0 * (x1 * y2 - y1 * x2);

    volSum += v6;
    cx += v6 * (x0 + x1 + x2);
    cy += v6 * (y0 + y1 + y2);
    cz += v6 * (z0 + z1 + z2);
  }

  if (Math.abs(volSum) < 1e-9) return [0, 0, 0];
  const denom = 4 * volSum;
  return [
    Number((cx / denom).toFixed(2)),
    Number((cy / denom).toFixed(2)),
    Number((cz / denom).toFixed(2)),
  ];
}

export function extractMeshPart(
  tracker: ManifoldTracker,
  solid: Manifold,
  name: string,
  featureIds?: Map<number, string>,
): CadMeshPart | null {
  if (solid.isEmpty()) return null;

  const withNormals = tracker.track(solid.calculateNormals(35));
  const mesh = withNormals.getMesh();
  const numProp = mesh.numProp;
  const vertCount = Math.floor(mesh.vertProperties.length / numProp);
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);

  for (let i = 0; i < vertCount; i++) {
    const src = i * numProp;
    const dst = i * 3;
    positions[dst] = mesh.vertProperties[src];
    positions[dst + 1] = mesh.vertProperties[src + 1];
    positions[dst + 2] = mesh.vertProperties[src + 2];
    if (numProp >= 6) {
      normals[dst] = mesh.vertProperties[src + 3];
      normals[dst + 1] = mesh.vertProperties[src + 4];
      normals[dst + 2] = mesh.vertProperties[src + 5];
    } else {
      normals[dst] = 0;
      normals[dst + 1] = 1;
      normals[dst + 2] = 0;
    }
  }

  const indices = new Uint32Array(mesh.triVerts);
  const featureRuns = featureIds && Array.from(mesh.runOriginalID).flatMap((id, i) => {
    const featureId = featureIds.get(id);
    return featureId ? [{ featureId, start: mesh.runIndex[i], end: mesh.runIndex[i + 1] }] : [];
  });
  const volumeMm3 = Number(solid.volume().toFixed(2));
  const surfaceAreaMm2 = Number(solid.surfaceArea().toFixed(2));
  const bbox = solid.boundingBox();
  const com = computeVolumetricCoM(positions, indices);

  return {
    name,
    positions,
    normals,
    indices,
    triangleCount: Math.floor(indices.length / 3),
    volumeMm3,
    surfaceAreaMm2,
    centerOfMassMm: com,
    bboxMin: [
      Number(bbox.min[0].toFixed(2)),
      Number(bbox.min[1].toFixed(2)),
      Number(bbox.min[2].toFixed(2)),
    ],
    bboxMax: [
      Number(bbox.max[0].toFixed(2)),
      Number(bbox.max[1].toFixed(2)),
      Number(bbox.max[2].toFixed(2)),
    ],
    ...(featureRuns && { featureRuns }),
  };
}

export function applySliceToManifold(
  tracker: ManifoldTracker,
  solid: Manifold,
  slice: CadSliceConfig,
): Array<{ name: string; manifold: Manifold }> {
  if (!slice.enabled) {
    return [{ name: 'Peça Principal', manifold: solid }];
  }

  const normal: Vec3 =
    slice.axis === 'x' ? [1, 0, 0] : slice.axis === 'y' ? [0, 1, 0] : [0, 0, 1];
  const [posHalf, negHalf] = solid.splitByPlane(normal, slice.offsetMm);
  tracker.track(posHalf);
  tracker.track(negHalf);

  const halfGap = Math.max(0, slice.explodeMm) / 2;
  const shiftPos: Vec3 = [normal[0] * halfGap, normal[1] * halfGap, normal[2] * halfGap];
  const shiftNeg: Vec3 = [-normal[0] * halfGap, -normal[1] * halfGap, -normal[2] * halfGap];

  const out: Array<{ name: string; manifold: Manifold }> = [];
  if (!posHalf.isEmpty()) {
    out.push({
      name: `Metade +${slice.axis.toUpperCase()}`,
      manifold: halfGap > 0 ? tracker.track(posHalf.translate(shiftPos)) : posHalf,
    });
  }
  if (!negHalf.isEmpty()) {
    out.push({
      name: `Metade -${slice.axis.toUpperCase()}`,
      manifold: halfGap > 0 ? tracker.track(negHalf.translate(shiftNeg)) : negHalf,
    });
  }
  return out;
}

export function finalizeCadEvalResult(
  tracker: ManifoldTracker,
  solids: Array<{ name: string; manifold: Manifold }>,
  opts: {
    materialId: CadMaterialId;
    wallMm: number;
    infillPct: number;
    previewComponentId?: string;
    previewOffsetMm?: [number, number, number];
    params?: CadParamDef[];
    features?: FeatureTrace;
    startMs: number;
  },
): CadEvalResult {
  const parts: CadMeshPart[] = [];
  let totalVolumeMm3 = 0;
  let totalSurfaceAreaMm2 = 0;
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  let watertight = true;

  for (const item of solids) {
    if (item.manifold.isEmpty()) continue;
    const st = item.manifold.status();
    if (st !== 'NoError' && (st as unknown) !== 0) watertight = false;
    const part = extractMeshPart(tracker, item.manifold, item.name, opts.features?.ids);
    if (!part) continue;
    parts.push(part);
    totalVolumeMm3 += part.volumeMm3;
    totalSurfaceAreaMm2 += part.surfaceAreaMm2;
    minX = Math.min(minX, part.bboxMin[0]);
    minY = Math.min(minY, part.bboxMin[1]);
    minZ = Math.min(minZ, part.bboxMin[2]);
    maxX = Math.max(maxX, part.bboxMax[0]);
    maxY = Math.max(maxY, part.bboxMax[1]);
    maxZ = Math.max(maxZ, part.bboxMax[2]);
  }

  const cadMassGrams = calculatePrintedMassGrams(
    totalVolumeMm3,
    totalSurfaceAreaMm2,
    opts.materialId,
    opts.wallMm,
    opts.infillPct,
  );

  const comItems: Array<{ massGrams: number; comMm: [number, number, number] }> = parts.map(
    (p) => ({
      massGrams: calculatePrintedMassGrams(
        p.volumeMm3,
        p.surfaceAreaMm2,
        opts.materialId,
        opts.wallMm,
        opts.infillPct,
      ),
      comMm: p.centerOfMassMm,
    }),
  );

  let electronicsMassGrams = 0;
  if (opts.previewComponentId) {
    const manifest = CATALOG_BY_ID[opts.previewComponentId];
    if (manifest) {
      electronicsMassGrams = manifest.physical.massGrams;
      const off = opts.previewOffsetMm ?? [0, 0, 0];
      comItems.push({
        massGrams: electronicsMassGrams,
        comMm: [
          manifest.physical.centerOfMassMm[0] + off[0],
          manifest.physical.centerOfMassMm[1] + off[1],
          manifest.physical.centerOfMassMm[2] + off[2],
        ],
      });
    }
  }

  const bboxSizeMm: [number, number, number] =
    parts.length > 0
      ? [
          Number((maxX - minX).toFixed(2)),
          Number((maxY - minY).toFixed(2)),
          Number((maxZ - minZ).toFixed(2)),
        ]
      : [0, 0, 0];

  const dfm = analyzeCadDfm(parts, cadMassGrams, opts.materialId, opts.wallMm, bboxSizeMm);

  return {
    ok: true,
    parts,
    ...(opts.features && { shapes: opts.features.shapes }),
    params: opts.params ?? [],
    totalVolumeMm3: Number(totalVolumeMm3.toFixed(2)),
    totalSurfaceAreaMm2: Number(totalSurfaceAreaMm2.toFixed(2)),
    cadMassGrams: Number(cadMassGrams.toFixed(2)),
    electronicsMassGrams: Number(electronicsMassGrams.toFixed(2)),
    totalMassGrams: Number((cadMassGrams + electronicsMassGrams).toFixed(2)),
    centerOfMassMm: combineCenterOfMass(comItems),
    bboxSizeMm,
    watertight: watertight && parts.length > 0,
    evalMs: Number((performance.now() - opts.startMs).toFixed(1)),
    dfm,
  };
}

/** Rastro das formas durante a avaliação: id de cada sólido e malha original. */
interface FeatureTrace {
  ids: Map<number, string>;
  shapes: CadFeatureShape[];
}

function traceFeature(tracker: ManifoldTracker, solid: Manifold, featureId: string, trace: FeatureTrace): Manifold {
  const original = tracker.track(solid.asOriginal());
  trace.ids.set(original.originalID(), featureId);
  const { numProp, vertProperties, triVerts } = original.getMesh();
  const positions = new Float32Array((vertProperties.length / numProp) * 3);
  for (let i = 0; i < positions.length; i++) {
    positions[i] = vertProperties[Math.floor(i / 3) * numProp + (i % 3)];
  }
  trace.shapes.push({ featureId, positions, indices: new Uint32Array(triVerts) });
  return original;
}

function buildFeatureSolid(
  tracker: ManifoldTracker,
  wasm: ManifoldToplevel,
  node: CadFeatureNode,
  trace?: FeatureTrace,
): Manifold {
  let solid: Manifold;
  switch (node.kind) {
    case 'box':
      solid = createBoxYUp(
        tracker,
        wasm,
        node.params.width ?? 20,
        node.params.height ?? 10,
        node.params.depth ?? 20,
      );
      break;
    case 'cylinder':
      solid = createCylinderYUp(
        tracker,
        wasm,
        node.params.radius ?? 8,
        node.params.height ?? 12,
        node.params.segments ?? 36,
      );
      break;
    case 'sphere':
      solid = createSphereYUp(
        tracker,
        wasm,
        node.params.radius ?? 10,
        node.params.segments ?? 32,
      );
      break;
    case 'ramp':
      solid = createRampYUp(
        tracker,
        wasm,
        node.params.width ?? 60,
        node.params.height ?? 20,
        node.params.depth ?? 30,
      );
      break;
    case 'sketch':
      solid = createSketchExtrudeYUp(
        tracker,
        wasm,
        node.params.points2d ?? [
          [-25, -20],
          [25, -20],
          [32, 0],
          [25, 20],
          [-25, 20],
          [-32, 0],
        ],
        node.params.height ?? 5,
        {
          fillet2dMm: node.params.fillet2dMm ?? 3,
          scaleTop: node.params.scaleTop ?? 1,
          twistDeg: node.params.twistDeg ?? 0,
        },
      );
      break;
    case 'stl_import':
      if (!node.params.stlPositions || !node.params.stlIndices) {
        throw new Error('Peça STL importada está sem malha válida.');
      }
      solid = createManifoldFromStlData(
        tracker,
        wasm,
        node.params.stlPositions,
        node.params.stlIndices,
      );
      break;
    case 'mount_cutout':
      solid = buildElectronicMountCutout(
        tracker,
        wasm,
        node.params.componentId ?? 'actuator.servo.mg995',
        {
          cutHeightMm: node.params.cutHeightMm ?? 24,
          toleranceMm: node.params.toleranceMm,
          includeHoles: node.params.includeHoles ?? true,
          holesOnly: node.params.holesOnly ?? false,
        },
      );
      break;
  }

  if (trace) solid = traceFeature(tracker, solid, node.id, trace);
  let transformed = applyTransform(tracker, solid, node.positionMm, node.rotationDeg);

  // Optional linear or circular array repetition
  if (node.pattern && node.pattern.kind !== 'none' && node.pattern.count > 1) {
    const count = Math.min(24, Math.max(2, Math.round(node.pattern.count)));
    const copies: Manifold[] = [];
    if (node.pattern.kind === 'linear') {
      const step = node.pattern.stepMm ?? 12;
      for (let i = 0; i < count; i++) {
        copies.push(i === 0 ? transformed : tracker.track(transformed.translate([i * step, 0, 0])));
      }
    } else if (node.pattern.kind === 'circular') {
      const r = node.pattern.radiusMm ?? 18;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2;
        const shifted = tracker.track(transformed.translate([Math.cos(ang) * r, 0, Math.sin(ang) * r]));
        copies.push(shifted);
      }
    }
    if (copies.length > 1) {
      transformed = tracker.track(wasm.Manifold.union(copies));
    }
  }

  // Optional symmetric mirror union across X or Z plane
  if (node.mirrorAxis === 'x' || node.mirrorAxis === 'z') {
    const normal: Vec3 = node.mirrorAxis === 'x' ? [1, 0, 0] : [0, 0, 1];
    const mirrored = tracker.track(transformed.mirror(normal));
    transformed = tracker.track(wasm.Manifold.union([transformed, mirrored]));
  }

  return transformed;
}

export function buildVisualManifold(
  tracker: ManifoldTracker,
  wasm: ManifoldToplevel,
  doc: CadVisualDoc,
  trace?: FeatureTrace,
): Manifold | null {
  let current: Manifold | null = null;
  for (const feat of doc.features) {
    if (!feat.enabled) continue;
    const shape = buildFeatureSolid(tracker, wasm, feat, trace);
    if (!current) {
      if (feat.op === 'add') {
        current = shape;
      }
      continue;
    }

    if (feat.op === 'add') {
      current = tracker.track(current.add(shape));
    } else if (feat.op === 'subtract') {
      current = tracker.track(current.subtract(shape));
    } else if (feat.op === 'intersect') {
      current = tracker.track(current.intersect(shape));
    }
  }
  return current;
}

export async function evaluateVisualDoc(
  doc: CadVisualDoc,
  wasmUrl?: string,
): Promise<CadEvalResult> {
  const startMs = performance.now();
  const tracker = new ManifoldTracker();
  try {
    const wasm = await initManifold(wasmUrl);
    const features: FeatureTrace = { ids: new Map(), shapes: [] };
    const current = buildVisualManifold(tracker, wasm, doc, features);

    if (!current || current.isEmpty()) {
      return {
        ok: true,
        parts: [],
        shapes: features.shapes,
        params: [],
        totalVolumeMm3: 0,
        totalSurfaceAreaMm2: 0,
        cadMassGrams: 0,
        electronicsMassGrams: 0,
        totalMassGrams: 0,
        centerOfMassMm: [0, 0, 0],
        bboxSizeMm: [0, 0, 0],
        watertight: false,
        evalMs: Number((performance.now() - startMs).toFixed(1)),
      };
    }

    const sliced = applySliceToManifold(tracker, current, doc.slice);
    return finalizeCadEvalResult(tracker, sliced, {
      materialId: doc.materialId,
      wallMm: doc.wallMm,
      infillPct: doc.infillPct,
      previewComponentId: doc.previewComponentId,
      previewOffsetMm: doc.previewOffsetMm,
      features,
      startMs,
    });
  } catch (err) {
    return {
      ok: false,
      parts: [],
      params: [],
      totalVolumeMm3: 0,
      totalSurfaceAreaMm2: 0,
      cadMassGrams: 0,
      electronicsMassGrams: 0,
      totalMassGrams: 0,
      centerOfMassMm: [0, 0, 0],
      bboxSizeMm: [0, 0, 0],
      watertight: false,
      evalMs: Number((performance.now() - startMs).toFixed(1)),
      error: err instanceof Error ? err.message : String(err),
    };
  } finally {
    tracker.disposeAll();
  }
}
