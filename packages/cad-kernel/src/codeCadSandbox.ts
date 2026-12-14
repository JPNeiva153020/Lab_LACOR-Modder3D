import type { Manifold, ManifoldToplevel, Vec3 } from 'manifold-3d';
import {
  ManifoldTracker,
  applySliceToManifold,
  buildElectronicMountCutout,
  createBoxYUp,
  createCylinderYUp,
  createRampYUp,
  createSphereYUp,
  finalizeCadEvalResult,
  initManifold,
  type ElectronicCutoutOptions,
} from './manifoldEngine.js';
import type { CadEvalResult, CadMaterialId, CadParamDef, CadVisualDoc } from './types.js';

const FORBIDDEN_IDENTIFIERS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\bwindow\b/, label: 'window' },
  { pattern: /\bdocument\b/, label: 'document' },
  { pattern: /\bglobalThis\b/, label: 'globalThis' },
  { pattern: /\bself\b/, label: 'self' },
  { pattern: /\bfetch\b/, label: 'fetch' },
  { pattern: /\bXMLHttpRequest\b/, label: 'XMLHttpRequest' },
  { pattern: /\bWebSocket\b/, label: 'WebSocket' },
  { pattern: /\bimportScripts\b/, label: 'importScripts' },
  { pattern: /\bFunction\b/, label: 'Function' },
  { pattern: /\beval\b/, label: 'eval' },
  { pattern: /\bconstructor\b/, label: 'constructor' },
  { pattern: /\b__proto__\b/, label: '__proto__' },
  { pattern: /\bprototype\b/, label: 'prototype' },
  { pattern: /\bprocess\b/, label: 'process' },
  { pattern: /\brequire\b/, label: 'require' },
  { pattern: /\bProxy\b/, label: 'Proxy' },
  { pattern: /\bReflect\b/, label: 'Reflect' },
  { pattern: /\bpostMessage\b/, label: 'postMessage' },
  { pattern: /\blocalStorage\b/, label: 'localStorage' },
  { pattern: /\bindexedDB\b/, label: 'indexedDB' },
  { pattern: /\bimport\s*\(/, label: 'dynamic import()' },
];

function stripCommentsAndStrings(code: string): string {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/[^\n]*/g, ' ');
}

export function validateCodeCadSecurity(code: string): { ok: true } | { ok: false; error: string } {
  const cleaned = stripCommentsAndStrings(code);
  for (const rule of FORBIDDEN_IDENTIFIERS) {
    if (rule.pattern.test(cleaned)) {
      return {
        ok: false,
        error: `Sandbox Code-CAD bloqueou identificador não permitido: "${rule.label}".`,
      };
    }
  }
  return { ok: true };
}

class SolidHandle {
  readonly manifold: Manifold;
  private readonly tracker: ManifoldTracker;
  readonly slicedParts?: Array<{ name: string; manifold: Manifold }>;

  constructor(
    manifold: Manifold,
    tracker: ManifoldTracker,
    slicedParts?: Array<{ name: string; manifold: Manifold }>,
  ) {
    this.manifold = manifold;
    this.tracker = tracker;
    this.slicedParts = slicedParts;
  }

  private wrap(next: Manifold): SolidHandle {
    return new SolidHandle(this.tracker.track(next), this.tracker);
  }

  move(x = 0, y = 0, z = 0): SolidHandle {
    return this.wrap(this.manifold.translate([x, y, z]));
  }

  translate(x = 0, y = 0, z = 0): SolidHandle {
    return this.move(x, y, z);
  }

  rotate(rxDeg = 0, ryDeg = 0, rzDeg = 0): SolidHandle {
    return this.wrap(this.manifold.rotate([rxDeg, ryDeg, rzDeg]));
  }

  scale(sx: number, sy?: number, sz?: number): SolidHandle {
    return this.wrap(this.manifold.scale([sx, sy ?? sx, sz ?? sx]));
  }

  mirror(axis: 'x' | 'y' | 'z'): SolidHandle {
    const n: Vec3 = axis === 'x' ? [1, 0, 0] : axis === 'y' ? [0, 1, 0] : [0, 0, 1];
    return this.wrap(this.manifold.mirror(n));
  }

  add(other: SolidHandle): SolidHandle {
    return this.wrap(this.manifold.add(other.manifold));
  }

  union(other: SolidHandle): SolidHandle {
    return this.add(other);
  }

  cut(other: SolidHandle): SolidHandle {
    return this.wrap(this.manifold.subtract(other.manifold));
  }

  subtract(other: SolidHandle): SolidHandle {
    return this.cut(other);
  }

  intersect(other: SolidHandle): SolidHandle {
    return this.wrap(this.manifold.intersect(other.manifold));
  }

  slice(axis: 'x' | 'y' | 'z' = 'x', offsetMm = 0, explodeMm = 8): SolidHandle {
    const parts = applySliceToManifold(this.tracker, this.manifold, {
      enabled: true,
      axis,
      offsetMm,
      explodeMm,
    });
    return new SolidHandle(this.manifold, this.tracker, parts);
  }
}

export interface EvaluateCodeCadOptions {
  paramOverrides?: Record<string, number>;
  materialId: CadMaterialId;
  wallMm: number;
  infillPct: number;
  previewComponentId?: string;
  previewOffsetMm?: [number, number, number];
  wasmUrl?: string;
}

export async function evaluateCodeCad(
  code: string,
  opts: EvaluateCodeCadOptions,
): Promise<CadEvalResult> {
  const startMs = performance.now();
  const sec = validateCodeCadSecurity(code);
  if (!sec.ok) {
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
      error: sec.error,
    };
  }

  const tracker = new ManifoldTracker();
  const collectedParams: CadParamDef[] = [];
  const seenParams = new Set<string>();

  try {
    const wasm: ManifoldToplevel = await initManifold(opts.wasmUrl);

    const cadApi = Object.freeze({
      box: (w: number, h: number, d: number, center = false) =>
        new SolidHandle(createBoxYUp(tracker, wasm, w, h, d, center), tracker),
      cylinder: (radius: number, height: number, segments = 36, center = false) =>
        new SolidHandle(createCylinderYUp(tracker, wasm, radius, height, segments, center), tracker),
      sphere: (radius: number, segments = 32, center = false) =>
        new SolidHandle(createSphereYUp(tracker, wasm, radius, segments, center), tracker),
      ramp: (width: number, height: number, depth: number) =>
        new SolidHandle(createRampYUp(tracker, wasm, width, height, depth), tracker),
      mountCutout: (componentId: string, cutOpts?: ElectronicCutoutOptions) =>
        new SolidHandle(buildElectronicMountCutout(tracker, wasm, componentId, cutOpts), tracker),
    });

    const paramFn = (
      name: string,
      defaultValue: number,
      meta: { min?: number; max?: number; step?: number; label?: string; unit?: string } = {},
    ): number => {
      const override = opts.paramOverrides?.[name];
      const val = typeof override === 'number' && Number.isFinite(override) ? override : defaultValue;
      if (!seenParams.has(name)) {
        seenParams.add(name);
        collectedParams.push({
          name,
          label: meta.label ?? name,
          defaultValue,
          min: meta.min ?? Math.min(0, defaultValue),
          max: meta.max ?? Math.max(defaultValue * 2, 100),
          step: meta.step ?? 1,
          unit: meta.unit ?? 'mm',
          value: val,
        });
      }
      return val;
    };

    // Execute user script with strict mode and shadowed unsafe globals
    // Note: `eval` is already blocked statically by validateCodeCadSecurity (cannot be a strict param name)
    const runner = new Function(
      'cad',
      'param',
      'Math',
      'window',
      'document',
      'globalThis',
      'self',
      'fetch',
      'Function',
      'process',
      'require',
      `"use strict";\n${code}`,
    );

    const returned = runner(
      cadApi,
      paramFn,
      Math,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
    );

    if (!(returned instanceof SolidHandle)) {
      throw new Error(
        'O script Code-CAD deve retornar um sólido (ex: `return base.cut(recorte);`).',
      );
    }

    const solids = returned.slicedParts ?? [{ name: 'Peça Code-CAD', manifold: returned.manifold }];
    return finalizeCadEvalResult(tracker, solids, {
      materialId: opts.materialId,
      wallMm: opts.wallMm,
      infillPct: opts.infillPct,
      previewComponentId: opts.previewComponentId,
      previewOffsetMm: opts.previewOffsetMm,
      params: collectedParams,
      startMs,
    });
  } catch (err) {
    return {
      ok: false,
      parts: [],
      params: collectedParams,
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

/**
 * Transpiles a Visual CSG Feature Tree (`CadVisualDoc`) into clean, readable LACOR Code-CAD JS.
 */
export function visualDocToCodeCad(doc: CadVisualDoc): string {
  const lines: string[] = [
    `// Gerado automaticamente a partir do Modo Visual: ${doc.name}`,
    `// Unidade: milímetros (mm) · Eixo Y-up (base em Y = 0)`,
    '',
  ];

  const enabled = doc.features.filter((f) => f.enabled);
  if (enabled.length === 0) {
    lines.push('return cad.box(40, 10, 40);');
    return lines.join('\n');
  }

  enabled.forEach((f, idx) => {
    const varName = `f${idx + 1}`;
    let expr = '';
    if (f.kind === 'box') {
      expr = `cad.box(${f.params.width ?? 20}, ${f.params.height ?? 10}, ${f.params.depth ?? 20})`;
    } else if (f.kind === 'cylinder') {
      expr = `cad.cylinder(${f.params.radius ?? 8}, ${f.params.height ?? 12}, ${f.params.segments ?? 36})`;
    } else if (f.kind === 'sphere') {
      expr = `cad.sphere(${f.params.radius ?? 10}, ${f.params.segments ?? 32})`;
    } else if (f.kind === 'ramp') {
      expr = `cad.ramp(${f.params.width ?? 60}, ${f.params.height ?? 20}, ${f.params.depth ?? 30})`;
    } else {
      expr = `cad.mountCutout(${JSON.stringify(f.params.componentId ?? 'actuator.servo.mg995')}, { cutHeightMm: ${f.params.cutHeightMm ?? 24}, toleranceMm: ${f.params.toleranceMm ?? 0.3}, includeHoles: ${f.params.includeHoles ?? true}, holesOnly: ${f.params.holesOnly ?? false} })`;
    }

    const [rx, ry, rz] = f.rotationDeg;
    if (rx !== 0 || ry !== 0 || rz !== 0) {
      expr += `.rotate(${rx}, ${ry}, ${rz})`;
    }
    const [x, y, z] = f.positionMm;
    if (x !== 0 || y !== 0 || z !== 0) {
      expr += `.move(${x}, ${y}, ${z})`;
    }

    lines.push(`// ${f.name}`);
    lines.push(`const ${varName} = ${expr};`);
  });

  lines.push('');
  let acc = 'f1';
  for (let i = 1; i < enabled.length; i++) {
    const f = enabled[i];
    const method = f.op === 'subtract' ? 'cut' : f.op === 'intersect' ? 'intersect' : 'add';
    acc = `${acc}.${method}(f${i + 1})`;
  }
  if (doc.slice.enabled) {
    acc = `${acc}.slice(${JSON.stringify(doc.slice.axis)}, ${doc.slice.offsetMm}, ${doc.slice.explodeMm})`;
  }
  lines.push(`return ${acc};`);
  return lines.join('\n');
}
