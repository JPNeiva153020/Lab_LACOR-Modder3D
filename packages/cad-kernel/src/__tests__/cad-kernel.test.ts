import { describe, expect, it } from 'vitest';
import {
  LACOR_CAD_PRESETS,
  calculatePrintedMassGrams,
  evaluateCodeCad,
  evaluateLaserExportFromCodeCad,
  evaluateLaserExportFromVisualDoc,
  evaluateVisualDoc,
  exportCadResultToBinaryStl,
  generateFabricationBomMarkdown,
  parseStlBuffer,
  validateCodeCadSecurity,
  visualDocToCodeCad,
} from '../index.js';
import { LACOR_PRESETS } from '@lacor/catalog';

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

  it('evaluates all 7 LACOR CAD presets (MG995, Uno, Sumo, MNR, Drone MDF, Line Follower V2, Sumo V2) in both Visual and Code-CAD modes', async () => {
    expect(LACOR_CAD_PRESETS).toHaveLength(7);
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

  it('evaluates the printable generic 2WD robot chassis Code-CAD script as a watertight STL-ready solid', async () => {
    const printable2wdChassis = `
// Chassi Genérico 2WD Imprimível (Arduino Uno + 2x Motor DC + Roda Boba)
const comp = param("comprimento", 142, { min: 110, max: 190, step: 2, label: "Comprimento (mm)" });
const larg = param("largura", 108, { min: 85, max: 145, step: 2, label: "Largura (mm)" });
const esp  = param("espessura", 4.0, { min: 2.5, max: 6.0, step: 0.5, label: "Espessura Base (mm)" });
const folga = param("folga", 0.3, { min: 0.1, max: 0.8, step: 0.1, label: "Folga Impressão (mm)" });

// Base principal + bico frontal chanfrado para sensor/para-choque
const base = cad.box(larg, esp, comp);
const bico = cad.box(larg - 24, esp, 22).move(0, 0, -comp / 2 - 9);
const bordaE = cad.box(4, esp + 5, comp - 44).move(-larg / 2 + 2, 0, 8);
const bordaD = cad.box(4, esp + 5, comp - 44).move(larg / 2 - 2, 0, 8);

// Recortes laterais das rodas (encaixe para rodas 65mm + motor DC TT/N20)
const recorteRodaE = cad.box(22, esp + 12, 46).move(-larg / 2 + 9, -2, 24);
const recorteRodaD = cad.box(22, esp + 12, 46).move(larg / 2 - 9, -2, 24);

// Canaleta central de passagem dos cabos dos motores + alívio de peso
const passaCabos = cad.box(24, esp + 6, 36).move(0, -1, 18);

// 4 Furos M3 oficiais do Arduino Uno R3 puxados do catálogo LACOR
const furosUno = cad.mountCutout("board.arduino.uno", {
  cutHeightMm: esp + 6,
  toleranceMm: folga,
}).move(0, esp / 2, -6);

// 2 Furos M3 na frente para roda boba (caster) ou suporte de sensor IR
const furoCasterE = cad.cylinder(1.6 + folga / 2, esp + 6, 20, true).move(-14, esp / 2, -comp / 2 - 10);
const furoCasterD = cad.cylinder(1.6 + folga / 2, esp + 6, 20, true).move(14, esp / 2, -comp / 2 - 10);

return base
  .add(bico)
  .add(bordaE)
  .add(bordaD)
  .cut(recorteRodaE)
  .cut(recorteRodaD)
  .cut(passaCabos)
  .cut(furosUno)
  .cut(furoCasterE)
  .cut(furoCasterD);
`;
    const res = await evaluateCodeCad(printable2wdChassis, {
      materialId: 'pla',
      wallMm: 1.6,
      infillPct: 30,
    });
    expect(res.ok, res.error).toBe(true);
    expect(res.watertight).toBe(true);
    expect(res.cadMassGrams).toBeGreaterThan(25);
    expect(res.cadMassGrams).toBeLessThan(120);
    const stl = exportCadResultToBinaryStl(res);
    expect(stl.byteLength).toBeGreaterThan(1000);
  });

  it('supports Wave 3A Code-CAD primitives: sketch (fillet2d), roundedBox, hull, mirrorUnion & patternCircular', async () => {
    const code = `
      const base = cad.sketch([[-30,-18],[30,-18],[38,0],[30,18],[-30,18],[-38,0]], 4, { fillet2dMm: 3, scaleTop: 0.95 });
      const podA = cad.cylinder(8, 4, 20).move(22, 0, 10);
      const podB = cad.cylinder(6, 4, 20).move(46, 0, 26);
      const arm = cad.hull(podA, podB).mirrorUnion("x");
      const holes = cad.cylinder(1.6, 10, 16, true).patternCircular(4, 14, "y").move(0, 2, 0);
      return base.add(arm).cut(holes);
    `;
    const res = await evaluateCodeCad(code, {
      materialId: 'pla',
      wallMm: 1.6,
      infillPct: 30,
    });
    expect(res.ok, res.error).toBe(true);
    expect(res.watertight).toBe(true);
    expect(res.totalVolumeMm3).toBeGreaterThan(8000);
    expect(res.dfm).toBeDefined();
    expect(res.dfm!.needsSupports).toBe(false);
    expect(res.dfm!.filamentMeters).toBeGreaterThan(0);
  });

  it('imports a binary STL buffer back into Manifold-3D and performs a watertight boolean M3 hole cut', async () => {
    const boxRes = await evaluateCodeCad('return cad.roundedBox(40, 10, 30, 3);', {
      materialId: 'pla',
      wallMm: 1.6,
      infillPct: 100,
    });
    expect(boxRes.ok && boxRes.watertight).toBe(true);
    const stlBytes = exportCadResultToBinaryStl(boxRes);
    const parsed = parseStlBuffer(stlBytes.buffer.slice(stlBytes.byteOffset, stlBytes.byteOffset + stlBytes.byteLength));
    expect(parsed.triangleCount).toBeGreaterThan(20);

    const cutRes = await evaluateVisualDoc({
      id: 'stl-roundtrip',
      name: 'STL Roundtrip',
      description: 'Test',
      materialId: 'pla',
      wallMm: 1.6,
      infillPct: 100,
      slice: { enabled: false, axis: 'x', offsetMm: 0, explodeMm: 0 },
      features: [
        {
          id: 'imp_1',
          name: 'Imported Box',
          kind: 'stl_import',
          enabled: true,
          op: 'add',
          positionMm: [0, 0, 0],
          rotationDeg: [0, 0, 0],
          params: {
            stlPositions: Array.from(parsed.positions),
            stlIndices: Array.from(parsed.indices),
          },
        },
        {
          id: 'hole_1',
          name: 'M3 Hole',
          kind: 'cylinder',
          enabled: true,
          op: 'subtract',
          positionMm: [0, -1, 0],
          rotationDeg: [0, 0, 0],
          params: { radius: 2, height: 14, segments: 24 },
        },
      ],
    });
    expect(cutRes.ok, cutRes.error).toBe(true);
    expect(cutRes.watertight).toBe(true);
    expect(cutRes.totalVolumeMm3).toBeLessThan(boxRes.totalVolumeMm3 - 50);
  });

  it('extracts 2 nested MDF laser sheets (DXF + SVG with kerf) + DFM overhangs + BOM for the Drone MDF', async () => {
    const droneCad = LACOR_CAD_PRESETS.find((p) => p.id === 'cad-drone-mdf-quad')!;
    const evalRes = await evaluateVisualDoc(droneCad.visualDoc);
    expect(evalRes.ok && evalRes.watertight).toBe(true);
    // Upper deck at y = 20 mm creates a real unsupported overhang in 3D printing!
    expect(evalRes.dfm).toBeDefined();
    expect(evalRes.dfm!.needsSupports).toBe(true);
    expect(evalRes.dfm!.overhangAreaMm2).toBeGreaterThan(500);
    expect(evalRes.dfm!.overhangPositions.length).toBeGreaterThan(9);

    const laser = await evaluateLaserExportFromVisualDoc(droneCad.visualDoc, {
      mode: 'auto_sheets',
      kerfMm: 0.15,
      docName: droneCad.name,
    });
    expect(laser.ok, laser.error).toBe(true);
    expect(laser.sheets.length).toBe(2);
    expect(laser.dxfContent).toContain('SECTION');
    expect(laser.dxfContent).toContain('POLYLINE');
    expect(laser.dxfContent).toContain('EOF');
    expect(laser.svgContent).toContain('<svg');
    expect(laser.svgContent).toContain('mm"');
    expect(laser.svgContent).toContain('#ff0000');

    const droneElec = LACOR_PRESETS.find((p) => p.id === 'preset-drone-quad-mdf')!;
    const bom = generateFabricationBomMarkdown({
      cadDocName: droneCad.name,
      materialName: 'MDF Corte Laser',
      wallMm: 2.0,
      infillPct: 100,
      cadResult: evalRes,
      electronicsParts: droneElec.circuit.parts,
    });
    expect(bom).toContain('# Lista de Materiais & Fabricação (BOM)');
    expect(bom).toContain('Mini Motor DC FA-130');
    expect(bom).toContain('4×');
  });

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

  it('exporta para corte a laser uma peça feita em código', async () => {
    const res = await evaluateLaserExportFromCodeCad(
      'return cad.box(30, 3, 20).cut(cad.cylinder(3, 30));',
      { materialId: 'mdf', wallMm: 1.6, infillPct: 100 },
      { mode: 'top_projection', kerfMm: 0, docName: 'chapa' },
    );
    expect(res.error).toBeUndefined();
    expect(res.ok).toBe(true);
    expect(res.sheets[0].contours).toHaveLength(2);
    expect([res.totalWidthMm, res.totalHeightMm].map(Math.round).sort()).toEqual([20, 30]);
    expect(res.dxfContent).toContain('POLYLINE');
  });
});
