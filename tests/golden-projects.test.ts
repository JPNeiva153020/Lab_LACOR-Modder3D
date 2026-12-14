import { describe, expect, it } from 'vitest';
import { ProjectDocumentSchema } from '@lacor/schema';
import { CATALOG_BY_ID, LACOR_PRESETS, calculateTotalMassGrams } from '@lacor/catalog';
import { generatePrePowerChecklist, runErc } from '@lacor/circuit-core';
import {
  AvrSimulationRunner,
  FIRMWARE_PRESETS,
  compileArduinoSubsetToAvr,
} from '@lacor/sim-kernel';
import {
  LACOR_CAD_PRESETS,
  evaluateCodeCad,
  evaluateVisualDoc,
  exportCadResultToBinaryStl,
  validateCodeCadSecurity,
} from '@lacor/cad-kernel';

describe('Golden Projects & SecOps Regression Suite (v0.1)', () => {
  it('Golden 1: Blink Seguro + Protoboard Auto-Coupling + Real ATmega328P avr8js execution', () => {
    const preset = LACOR_PRESETS.find((p) => p.id === 'preset-blink-safe')!;
    const erc = runErc(preset.circuit.parts, preset.circuit.wires, CATALOG_BY_ID);
    expect(erc.summary.critical).toBe(0);
    expect(erc.summary.warning).toBe(0);
    expect(erc.ledStates['led_1'].burning).toBe(false);
    expect(erc.ledStates['led_1'].currentMa).toBeCloseTo(13.6, 1);
    expect(calculateTotalMassGrams(preset.circuit.parts, CATALOG_BY_ID)).toBeCloseTo(139.8, 0);

    // Execute real Blink + Serial firmware on avr8js
    const fw = FIRMWARE_PRESETS.find((f) => f.id === 'fw-blink-serial')!;
    const compiled = compileArduinoSubsetToAvr(fw.code);
    expect(compiled.ok).toBe(true);
    if (!compiled.ok) return;
    const runner = new AvrSimulationRunner();
    let serialOut = '';
    runner.onSerialByte((b) => {
      serialOut += String.fromCharCode(b);
    });
    runner.loadWords(compiled.flashWords);
    const seenD13 = new Set<boolean>();
    for (let i = 0; i < 22; i++) {
      const snap = runner.stepCycles(800_000);
      seenD13.add(Boolean(snap.pins.D13));
    }
    expect(seenD13.has(true)).toBe(true);
    expect(seenD13.has(false)).toBe(true);
    expect(serialOut).toContain('LACOR');
  });

  it('Golden 2: LED sem resistor + MG995 em 5V dispara ERC e gera checklist pré-energização', () => {
    const preset = LACOR_PRESETS.find((p) => p.id === 'preset-led-burn')!;
    const erc = runErc(preset.circuit.parts, preset.circuit.wires, CATALOG_BY_ID);
    const codes = erc.issues.map((i) => i.code);
    expect(codes).toContain('ERC_LED_NO_RESISTOR');
    expect(codes).toContain('ERC_HIGH_CURRENT_ON_MCU');
    expect(erc.partAlerts['led_1']).toBe('burn');

    const checklist = generatePrePowerChecklist(preset, erc, CATALOG_BY_ID);
    expect(checklist).toContain('Checklist Pré-Energização');
    expect(checklist).toContain('LED');
  });

  it('Golden 3: Caso Real MNR 2026 (5V vs 3.3V, IOREF, GPIO17) + conflito direto 5V ↔ 3.3V', () => {
    const preset = LACOR_PRESETS.find((p) => p.id === 'preset-mnr-level-mismatch')!;
    const erc = runErc(preset.circuit.parts, preset.circuit.wires, CATALOG_BY_ID);
    const codes = erc.issues.map((i) => i.code);
    expect(codes).toContain('ERC_LOGIC_LEVEL_MISMATCH');
    expect(codes).toContain('ERC_IOREF_MISUSE');
    expect(codes).toContain('ERC_RESERVED_PIN');

    // Direct 5V <-> 3.3V power rail bridge must trigger ERC_POWER_RAIL_CONFLICT
    const safePreset = LACOR_PRESETS[0];
    const railConflictReport = runErc(
      safePreset.circuit.parts,
      [
        ...safePreset.circuit.wires,
        {
          id: 'w_rail_conflict',
          from: { partId: 'uno_1', pinId: '5V' },
          to: { partId: 'heltec_1', pinId: '3V3' },
          color: '#ef4444',
        },
      ],
      CATALOG_BY_ID,
    );
    expect(railConflictReport.issues.some((i) => i.code === 'ERC_POWER_RAIL_CONFLICT')).toBe(true);
  });

  it('Golden 4: Presets CAD LACOR (MG995, Uno R3, Mini-Sumô) com massa, splitByPlane e STL', async () => {
    const mg995Preset = LACOR_CAD_PRESETS.find((p) => p.id === 'cad-servo-bracket')!;
    const mgRes = await evaluateVisualDoc(mg995Preset.visualDoc);
    expect(mgRes.ok && mgRes.watertight).toBe(true);
    expect(mgRes.cadMassGrams).toBeCloseTo(15.17, 0);
    expect(mgRes.electronicsMassGrams).toBeCloseTo(55.0, 0);
    expect(mgRes.totalMassGrams).toBeCloseTo(70.17, 0);

    // Sliced MG995 bracket preserves exact total volume
    const mgSliced = await evaluateVisualDoc({
      ...mg995Preset.visualDoc,
      slice: { enabled: true, axis: 'x', offsetMm: 0, explodeMm: 12 },
    });
    expect(mgSliced.ok && mgSliced.watertight).toBe(true);
    expect(mgSliced.parts).toHaveLength(2);
    expect(mgSliced.totalVolumeMm3).toBeCloseTo(mgRes.totalVolumeMm3, 0);

    const unoPreset = LACOR_CAD_PRESETS.find((p) => p.id === 'cad-uno-tray')!;
    const unoRes = await evaluateVisualDoc(unoPreset.visualDoc);
    expect(unoRes.ok && unoRes.watertight).toBe(true);
    expect(unoRes.totalMassGrams).toBeCloseTo(48.42, 0);

    const sumoPreset = LACOR_CAD_PRESETS.find((p) => p.id === 'cad-sumo-chassis')!;
    const sumoSteel = await evaluateVisualDoc(sumoPreset.visualDoc);
    const sumoPla = await evaluateVisualDoc({
      ...sumoPreset.visualDoc,
      materialId: 'pla',
      infillPct: 35,
    });
    expect(sumoSteel.cadMassGrams).toBeGreaterThan(700);
    expect(sumoPla.cadMassGrams).toBeLessThan(200);

    const stl = exportCadResultToBinaryStl(mgRes);
    const triCount = new DataView(stl.buffer, stl.byteOffset, stl.byteLength).getUint32(80, true);
    expect(stl.byteLength).toBe(84 + triCount * 50);
  });

  it('Golden 5 (SecOps): Sandbox Code-CAD bloqueia vetores de escape e Zod rejeita projetos malformados', async () => {
    const attackVectors = [
      'fetch("https://exfil.test")',
      'window.alert(1)',
      'document.cookie',
      'globalThis.process',
      'eval("1+1")',
      'new Function("return 1")()',
      '({}).constructor.constructor("return 1")()',
      'import("node:fs")',
      'new Proxy({}, {})',
      'new XMLHttpRequest()',
      'new WebSocket("wss://evil")',
      'postMessage("leak")',
      'localStorage.getItem("token")',
      'const a = {}; a.__proto__.polluted = true;',
    ];

    for (const vec of attackVectors) {
      const check = validateCodeCadSecurity(`${vec}; return cad.box(10,10,10);`);
      expect(check.ok, `Vector should be blocked: ${vec}`).toBe(false);
      const res = await evaluateCodeCad(`${vec}; return cad.box(10,10,10);`, {
        materialId: 'pla',
        wallMm: 1.6,
        infillPct: 100,
      });
      expect(res.ok).toBe(false);
    }

    // Strict Zod rejection on malformed project payload
    const badParse = ProjectDocumentSchema.safeParse({
      schemaVersion: '9.9',
      id: '',
      name: '',
      circuit: { parts: [{ instanceId: 'x', rotationDeg: 45 }], wires: [] },
    });
    expect(badParse.success).toBe(false);
  });
});
