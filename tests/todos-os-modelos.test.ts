import { describe, expect, it } from 'vitest';
import { CATALOG_BY_ID, CATALOG_COMPONENTS, LACOR_PRESETS } from '@lacor/catalog';
import {
  LACOR_ASSEMBLY_PRESETS,
  LACOR_CAD_PRESETS,
  evaluateCodeCad,
  evaluateVisualDoc,
  exportCadResultToBinaryStl,
} from '@lacor/cad-kernel';
import { runErc } from '@lacor/circuit-core';
import { ArenaPhysicsEngine, LINE_TRACK_TEMPLATES, sanitizeArenaConfig } from '@lacor/physics-arena';
import { CircuitPartInstanceSchema, LacorProjectV2Schema } from '@lacor/schema';
import { AvrSimulationRunner, FIRMWARE_PRESETS, compileArduinoSubsetToAvr, parsePython } from '@lacor/sim-kernel';
import { PROGRAMS, defaultLego } from '../apps/web/src/lego/config.js';
import { MISSIONS } from '../apps/web/src/project/missions.js';
import { PROJECT_TEMPLATES, buildProjectFromTemplate } from '../apps/web/src/project/templates.js';

const NOW = '2026-01-01T00:00:00.000Z';

/** Tudo o que se cria com um clique precisa abrir, salvar e funcionar. */
describe('todos os modelos', () => {
  it.each(PROJECT_TEMPLATES.map((t) => [t.id, t] as const))('%s abre, salva e volta igual', async (_id, template) => {
    const project = await buildProjectFromTemplate(template, { projectId: 'prj_teste', now: NOW });
    const saved = LacorProjectV2Schema.parse(JSON.parse(JSON.stringify(project)));
    expect(LacorProjectV2Schema.parse(project)).toEqual(saved);
    const { parts, wires, firmwaresByMcuId } = saved.electronics;
    for (const p of parts) expect(CATALOG_BY_ID[p.componentId], p.componentId).toBeDefined();
    const erc = runErc(parts, wires, CATALOG_BY_ID);
    // Cadeia de frio e a missão "encontre o erro" nascem com defeito de propósito.
    if (template.id !== 'cold-chain') expect(erc.summary.critical).toBe(0);
    else expect(erc.summary.critical).toBeGreaterThan(0);
    for (const { code } of Object.values(firmwaresByMcuId)) {
      const compiled = compileArduinoSubsetToAvr(code);
      expect(compiled.ok, compiled.ok ? '' : compiled.error).toBe(true);
    }
  });

  it.each(PROJECT_TEMPLATES.filter((t) => t.arenaScenario).map((t) => [t.id, t] as const))('%s anda na Arena', async (_id, template) => {
    const project = await buildProjectFromTemplate(template, { projectId: 'prj_teste', now: NOW });
    const engine = new ArenaPhysicsEngine({ ...sanitizeArenaConfig(project.arena.config), controlMode: 'auto' });
    await engine.init();
    const start = engine.step(1 / 60).posMm;
    let last = start;
    for (let i = 0; i < 90; i++) last = engine.step(1 / 60).posMm;
    expect(last.every(Number.isFinite)).toBe(true);
    expect(last).not.toEqual(start);
    engine.dispose();
  });
});

describe('todos os programas prontos', () => {
  it.each(FIRMWARE_PRESETS.map((f) => [f.id, f.code] as const))('%s compila e roda', (_id, code) => {
    const compiled = compileArduinoSubsetToAvr(code);
    if (!compiled.ok) throw new Error(compiled.error);
    const runner = new AvrSimulationRunner();
    runner.loadWords(compiled.flashWords);
    runner.stepCycles(1_600_000);
  });
  it.each(Object.entries(PROGRAMS))('EV3 e SPIKE: %s é Python válido', (_id, program) => {
    for (const hub of ['ev3', 'spike'] as const) expect(() => parsePython(program.code(defaultLego(hub)))).not.toThrow();
  });
});

describe('todas as peças', () => {
  it.each(LACOR_CAD_PRESETS.map((p) => [p.id, p] as const))('%s vira sólido fechado e STL, no visual e no código', async (_id, preset) => {
    const results = [await evaluateVisualDoc(preset.visualDoc)];
    if (preset.codeSource) results.push(await evaluateCodeCad(preset.codeSource, {}));
    for (const result of results) {
      expect(result.ok && result.watertight).toBe(true);
      expect(exportCadResultToBinaryStl(result).byteLength).toBeGreaterThan(84);
    }
  });

  it('o catálogo não tem pino ou peça repetidos, e as montagens só usam o que existe', () => {
    expect(new Set(CATALOG_COMPONENTS.map((c) => c.id)).size).toBe(CATALOG_COMPONENTS.length);
    for (const c of CATALOG_COMPONENTS) expect(new Set(c.pins.map((p) => p.id)).size, c.id).toBe(c.pins.length);
    expect(LACOR_ASSEMBLY_PRESETS.length).toBeGreaterThan(0);
    for (const preset of LACOR_PRESETS)
      for (const wire of preset.circuit.wires)
        for (const end of [wire.from, wire.to]) {
          const part = preset.circuit.parts.find((p) => p.instanceId === end.partId);
          expect(CATALOG_BY_ID[part?.componentId ?? '']?.pins.some((p) => p.id === end.pinId), `${preset.id} ${end.partId}:${end.pinId}`).toBe(true);
        }
  });

  it('cada peça do catálogo entra sozinha na bancada sem erro', () => {
    for (const c of CATALOG_COMPONENTS) {
      const part = CircuitPartInstanceSchema.parse({ instanceId: 'x', componentId: c.id, label: c.shortName, positionMm: [0, 0], attrs: c.defaultAttrs });
      expect(() => runErc([part], [], CATALOG_BY_ID), c.id).not.toThrow();
    }
  });
});

it('as missões e as pistas têm nome e não se repetem', () => {
  expect(new Set(MISSIONS.map((m) => m.id)).size).toBe(MISSIONS.length);
  for (const t of PROJECT_TEMPLATES) if (t.missionId) expect(MISSIONS.some((m) => m.id === t.missionId)).toBe(true);
  expect(Object.keys(LINE_TRACK_TEMPLATES).length).toBeGreaterThan(3);
});
