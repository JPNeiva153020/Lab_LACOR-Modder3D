import { describe, expect, it } from 'vitest';
import {
  LACOR_CAD_PRESETS,
  calculatePrintedMassGrams,
  evaluateCodeCad,
  evaluateVisualDoc,
  exportCadResultToBinaryStl,
  validateCodeCadSecurity,
  visualDocToCodeCad,
} from '../index.js';

describe('@lacor/cad-kernel (Manifold-3D Apache-2.0)', () => {
  it('computes exact volume, solid PLA mass (1.24 g) and CoM for a 10x10x10 mm cube', async () => {
    const res = await evaluateCodeCad('return cad.box(10, 10, 10);', {
      materialId: 'pla',
      wallMm: 1.6,
      infillPct: 100,
    });
    expect(res.ok).toBe(true);
    expect(res.watertight).toBe(true);
    expect(res.totalVolumeMm3).toBeCloseTo(1000, 0);
    expect(res.totalSurfaceAreaMm2).toBeCloseTo(600, 0);
    expect(res.cadMassGrams).toBeCloseTo(1.24, 2);
    expect(res.centerOfMassMm[0]).toBeCloseTo(0, 1);
    expect(res.centerOfMassMm[1]).toBeCloseTo(5, 1);
    expect(res.centerOfMassMm[2]).toBeCloseTo(0, 1);
  });

  it('reduces mass accurately with shell + infill formula on larger printed parts', () => {
    // 40x40x40 mm cube: V = 64,000 mm3, A = 9,600 mm2, wall = 1.6 mm -> V_shell = 15,360 mm3
    // At 20% infill: V_eff = 15360 + 0.2*(64000 - 15360) = 25088 mm3 -> PLA mass = 25.088 * 1.24 = 31.109 g
    const mSolid = calculatePrintedMassGrams(64000, 9600, 'pla', 1.6, 100);
    const m20 = calculatePrintedMassGrams(64000, 9600, 'pla', 1.6, 20);
    expect(mSolid).toBeCloseTo(79.36, 1);
    expect(m20).toBeCloseTo(31.11, 1);
    expect(m20).toBeLessThan(mSolid);
  });

  it('slices a solid with splitByPlane into 2 watertight halves conserving total volume', async () => {
    const res = await evaluateCodeCad('return cad.box(40, 20, 30).slice("x", 0, 10);', {
      materialId: 'pla',
      wallMm: 1.6,
      infillPct: 100,
    });
    expect(res.ok).toBe(true);
    expect(res.watertight).toBe(true);
    expect(res.parts).toHaveLength(2);
    expect(res.parts[0].volumeMm3).toBeCloseTo(12000, 0);
    expect(res.parts[1].volumeMm3).toBeCloseTo(12000, 0);
    expect(res.totalVolumeMm3).toBeCloseTo(24000, 0);
  });

  it('evaluates all 3 LACOR CAD presets (MG995 bracket, Uno tray, Sumo chassis) in both Visual and Code-CAD modes', async () => {
    expect(LACOR_CAD_PRESETS).toHaveLength(3);
    for (const preset of LACOR_CAD_PRESETS) {
      const vRes = await evaluateVisualDoc(preset.visualDoc);
      expect(vRes.ok, `Visual preset ${preset.id} failed: ${vRes.error}`).toBe(true);
      expect(vRes.watertight).toBe(true);
      expect(vRes.totalVolumeMm3).toBeGreaterThan(1000);
      expect(vRes.cadMassGrams).toBeGreaterThan(1);

      const cRes = await evaluateCodeCad(preset.codeSource, {
        materialId: preset.visualDoc.materialId,
        wallMm: preset.visualDoc.wallMm,
        infillPct: preset.visualDoc.infillPct,
        previewComponentId: preset.visualDoc.previewComponentId,
        previewOffsetMm: preset.visualDoc.previewOffsetMm,
      });
      expect(cRes.ok, `Code preset ${preset.id} failed: ${cRes.error}`).toBe(true);
      expect(cRes.watertight).toBe(true);
      expect(cRes.params.length).toBeGreaterThanOrEqual(3);

      // Visual -> Code transpiler round-trip
      const generatedCode = visualDocToCodeCad(preset.visualDoc);
      const rtRes = await evaluateCodeCad(generatedCode, {
        materialId: preset.visualDoc.materialId,
        wallMm: preset.visualDoc.wallMm,
        infillPct: preset.visualDoc.infillPct,
      });
      expect(rtRes.ok).toBe(true);
      expect(rtRes.totalVolumeMm3).toBeCloseTo(vRes.totalVolumeMm3, 0);
    }
  });

  it('exports a valid binary STL buffer with exact byte size and zero NaN floats', async () => {
    const preset = LACOR_CAD_PRESETS[0];
    const res = await evaluateVisualDoc(preset.visualDoc);
    const stl = exportCadResultToBinaryStl(res);
    const view = new DataView(stl.buffer, stl.byteOffset, stl.byteLength);
    const triCount = view.getUint32(80, true);
    expect(triCount).toBeGreaterThan(50);
    expect(stl.byteLength).toBe(84 + triCount * 50);

    // Spot-check first 10 triangles for finite normals and vertices
    for (let t = 0; t < Math.min(10, triCount); t++) {
      const off = 84 + t * 50;
      for (let f = 0; f < 12; f++) {
        expect(Number.isFinite(view.getFloat32(off + f * 4, true))).toBe(true);
      }
    }
  });

  it('passes 50 consecutive WASM CSG rebuilds cleanly with explicit .delete() cleanup', async () => {
    const code = `
      const w = param("w", 60, { min: 40, max: 90, step: 1 });
      const base = cad.box(w, 6, 30);
      const cut = cad.mountCutout("actuator.servo.mg995", { cutHeightMm: 14, toleranceMm: 0.3 }).move(0, 3, 0);
      return base.cut(cut);
    `;
    let lastVol = 0;
    for (let i = 0; i < 50; i++) {
      const w = 50 + (i % 25);
      const res = await evaluateCodeCad(code, {
        paramOverrides: { w },
        materialId: 'pla',
        wallMm: 1.6,
        infillPct: 30,
      });
      expect(res.ok).toBe(true);
      expect(res.watertight).toBe(true);
      lastVol = res.totalVolumeMm3;
    }
    expect(lastVol).toBeGreaterThan(1000);
  }, 15000);

  it('blocks sandbox escape attempts (fetch, window, globalThis, eval, constructor)', async () => {
    const maliciousSnippets = [
      'fetch("https://evil.test"); return cad.box(10,10,10);',
      'const x = window.location; return cad.box(10,10,10);',
      'const g = globalThis; return cad.box(10,10,10);',
      'eval("1+1"); return cad.box(10,10,10);',
      'const p = ({}).constructor.constructor("return process")(); return cad.box(10,10,10);',
    ];
    for (const snippet of maliciousSnippets) {
      expect(validateCodeCadSecurity(snippet).ok).toBe(false);
      const res = await evaluateCodeCad(snippet, {
        materialId: 'pla',
        wallMm: 1.6,
        infillPct: 100,
      });
      expect(res.ok).toBe(false);
      expect(res.error).toContain('Sandbox Code-CAD bloqueou');
    }
  });
});
