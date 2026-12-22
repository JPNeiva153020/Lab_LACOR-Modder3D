import { describe, expect, it } from 'vitest';
import { LACOR_PRESETS } from '@lacor/catalog';
import { LACOR_ASSEMBLY_PRESETS, LACOR_CAD_PRESETS } from '@lacor/cad-kernel';
import {
  CadFeatureSchema,
  LacorProjectV2Schema,
  createEmptyProjectV2,
  parseProjectFile,
} from '@lacor/schema';

const stamp = { projectId: 'prj_teste', now: '2026-12-22T12:00:00.000Z' };

describe('.lacorproj.json v2', () => {
  it('migra todos os presets de circuito v1 sem perder peças nem fios', () => {
    for (const preset of LACOR_PRESETS) {
      const res = parseProjectFile(JSON.stringify(preset), stamp);
      if (!res.ok) throw new Error(`${preset.id}: ${res.error}`);
      expect(res.migratedFrom).toBe('circuit-1.0');
      expect(res.project.electronics.parts).toEqual(preset.circuit.parts);
      expect(res.project.electronics.wires).toEqual(preset.circuit.wires);
      expect(LacorProjectV2Schema.safeParse(res.project).success).toBe(true);
    }
  });

  it('migra todas as montagens .assembly.json v1', () => {
    for (const preset of LACOR_ASSEMBLY_PRESETS) {
      const res = parseProjectFile(JSON.stringify(preset), stamp);
      if (!res.ok) throw new Error(`${preset.id}: ${res.error}`);
      expect(res.migratedFrom).toBe('assembly-1.0');
      expect(res.project.assembly.parts).toEqual(preset.parts);
      expect(res.project.assembly.mates).toEqual(preset.mates);
    }
  });

  it('o schema de features não descarta nenhum campo usado pelos presets CAD', () => {
    for (const preset of LACOR_CAD_PRESETS) {
      for (const feature of preset.visualDoc.features) {
        expect(CadFeatureSchema.parse(feature)).toEqual(feature);
      }
    }
  });

  it('faz ida e volta de um v2 sem alterações', () => {
    const project = createEmptyProjectV2(stamp, { name: 'Vazio', category: 'blank' });
    const res = parseProjectFile(JSON.stringify(project), { projectId: 'outro', now: 'x' });
    expect(res).toEqual({ ok: true, project, migratedFrom: null });
  });

  it('v1 com nome longo ou vazio continua gerando v2 válido', () => {
    for (const name of ['x'.repeat(400), '   ']) {
      const res = parseProjectFile(JSON.stringify({ ...LACOR_PRESETS[0], name }), stamp);
      expect(res.ok && LacorProjectV2Schema.safeParse(res.project).success).toBe(true);
    }
  });

  it('recusa arquivos inválidos com motivo legível', () => {
    const cases: [string, RegExp][] = [
      ['{', /JSON válido/],
      ['[]', /não é um projeto/],
      ['{"a":1}', /não é um projeto/],
      ['{"schemaVersion":"3.0"}', /não suportada: 3.0/],
      ['{"schemaVersion":"2.0"}', /v2 inválido/],
      ['{"schemaVersion":"1.0","circuit":{}}', /v1 inválido/],
    ];
    for (const [text, reason] of cases) {
      const res = parseProjectFile(text, stamp);
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.error).toMatch(reason);
    }
  });
});
