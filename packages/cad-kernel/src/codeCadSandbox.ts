import type { Manifold, ManifoldToplevel, Vec3 } from 'manifold-3d';
import {
  ManifoldTracker,
  applySliceToManifold,
  buildElectronicMountCutout,
  createBoxYUp,
  createCylinderYUp,
  createRampYUp,
  createRoundedBoxYUp,
  createSketchExtrudeYUp,
  createSphereYUp,
  finalizeCadEvalResult,
  initManifold,
  type ElectronicCutoutOptions,
  type SketchExtrudeOptions,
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
];

/** Guardado antes do isolamento do worker, que desliga a compilação de texto para o script. */
const CompileFunction = Function;

/** Remove comentários sem se confundir com "//" dentro de textos. */
function stripComments(code: string): string {
  return code.replace(
    /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,
    (_match, text?: string) => text ?? ' ',
  );
}

export function validateCodeCadSecurity(code: string): { ok: true } | { ok: false; error: string } {
  // import() é sintaxe, não um objeto que o isolamento do worker possa remover:
  // vale para o texto inteiro, até em comentário.
  if (/\bimport\b/.test(code)) {
    return { ok: false, error: 'Sandbox Code-CAD bloqueou identificador não permitido: "import".' };
  }
  const cleaned = stripComments(code);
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
  private readonly wasm: ManifoldToplevel;
  readonly slicedParts?: Array<{ name: string; manifold: Manifold }>;

  constructor(
    manifold: Manifold,
    tracker: ManifoldTracker,
    wasm: ManifoldToplevel,
    slicedParts?: Array<{ name: string; manifold: Manifold }>,
  ) {
    this.manifold = manifold;
    this.tracker = tracker;
    this.wasm = wasm;
    this.slicedParts = slicedParts;
  }

  private wrap(next: Manifold): SolidHandle {
    return new SolidHandle(this.tracker.track(next), this.tracker, this.wasm);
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

  mirrorUnion(axis: 'x' | 'y' | 'z'): SolidHandle {
    const n: Vec3 = axis === 'x' ? [1, 0, 0] : axis === 'y' ? [0, 1, 0] : [0, 0, 1];
    const mirrored = this.tracker.track(this.manifold.mirror(n));
    return this.wrap(this.wasm.Manifold.union([this.manifold, mirrored]));
  }

  hullWith(other: SolidHandle): SolidHandle {
    return this.wrap(this.wasm.Manifold.hull([this.manifold, other.manifold]));
  }

  patternLinear(count: number, dx: number, dy = 0, dz = 0): SolidHandle {
    const n = Math.min(32, Math.max(1, Math.round(count)));
    if (n <= 1) return this;
    const copies: Manifold[] = [];
    for (let i = 0; i < n; i++) {
      copies.push(
        i === 0 ? this.manifold : this.tracker.track(this.manifold.translate([i * dx, i * dy, i * dz])),
      );
    }
    return this.wrap(this.wasm.Manifold.union(copies));
  }

  patternCircular(count: number, radiusMm = 18, axis: 'x' | 'y' | 'z' = 'y'): SolidHandle {
    const n = Math.min(32, Math.max(1, Math.round(count)));
    if (n <= 1) return this;
    const copies: Manifold[] = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const offset: Vec3 =
        axis === 'x'
          ? [0, Math.cos(a) * radiusMm, Math.sin(a) * radiusMm]
          : axis === 'z'
            ? [Math.cos(a) * radiusMm, Math.sin(a) * radiusMm, 0]
            : [Math.cos(a) * radiusMm, 0, Math.sin(a) * radiusMm];
      copies.push(this.tracker.track(this.manifold.translate(offset)));
    }
    return this.wrap(this.wasm.Manifold.union(copies));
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
    return new SolidHandle(this.manifold, this.tracker, this.wasm, parts);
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
  /** Recebe os sólidos exatos antes de a memória deles ser liberada. */
  onSolids?: (tracker: ManifoldTracker, wasm: ManifoldToplevel, solids: Manifold[]) => void,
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
        new SolidHandle(createBoxYUp(tracker, wasm, w, h, d, center), tracker, wasm),
      roundedBox: (w: number, h: number, d: number, radius = 3) =>
        new SolidHandle(createRoundedBoxYUp(tracker, wasm, w, h, d, radius), tracker, wasm),
      cylinder: (radius: number, height: number, segments = 36, center = false) =>
        new SolidHandle(createCylinderYUp(tracker, wasm, radius, height, segments, center), tracker, wasm),
      sphere: (radius: number, segments = 32, center = false) =>
        new SolidHandle(createSphereYUp(tracker, wasm, radius, segments, center), tracker, wasm),
      ramp: (width: number, height: number, depth: number) =>
        new SolidHandle(createRampYUp(tracker, wasm, width, height, depth), tracker, wasm),
      sketch: (points2d: Array<[number, number]>, height: number, sketchOpts?: SketchExtrudeOptions) =>
        new SolidHandle(createSketchExtrudeYUp(tracker, wasm, points2d, height, sketchOpts), tracker, wasm),
      hull: (...items: Array<SolidHandle | SolidHandle[]>) => {
        const flat = items.flat();
        if (flat.length === 0) throw new Error('cad.hull() exige ao menos 1 sólido.');
        return new SolidHandle(
          tracker.track(wasm.Manifold.hull(flat.map((s) => s.manifold))),
          tracker,
          wasm,
        );
      },
      mountCutout: (componentId: string, cutOpts?: ElectronicCutoutOptions) =>
        new SolidHandle(buildElectronicMountCutout(tracker, wasm, componentId, cutOpts), tracker, wasm),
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
    const runner = new CompileFunction(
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
    onSolids?.(tracker, wasm, solids.map((part) => part.manifold));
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
    } else if (f.kind === 'sketch') {
      const pts = JSON.stringify(f.params.points2d ?? [[-25, -20], [25, -20], [32, 0], [25, 20], [-25, 20], [-32, 0]]);
      expr = `cad.sketch(${pts}, ${f.params.height ?? 5}, { fillet2dMm: ${f.params.fillet2dMm ?? 3}, scaleTop: ${f.params.scaleTop ?? 1} })`;
    } else if (f.kind === 'stl_import') {
      expr = `cad.box(40, 10, 40) /* STL Importado: ${f.name} */`;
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
    if (f.pattern && f.pattern.kind === 'linear' && f.pattern.count > 1) {
      expr += `.patternLinear(${f.pattern.count}, ${f.pattern.stepMm ?? 12}, 0, 0)`;
    } else if (f.pattern && f.pattern.kind === 'circular' && f.pattern.count > 1) {
      expr += `.patternCircular(${f.pattern.count}, ${f.pattern.radiusMm ?? 18}, "y")`;
    }
    if (f.mirrorAxis === 'x' || f.mirrorAxis === 'z') {
      expr += `.mirrorUnion(${JSON.stringify(f.mirrorAxis)})`;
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
