import { beforeEach, describe, expect, it } from 'vitest';
import { CATALOG_BY_ID, LACOR_PRESETS, setCustomParts } from '@lacor/catalog';
import { runErc } from '@lacor/circuit-core';
import { CustomPartSchema, createEmptyProjectV2, parseProjectFile, type CustomPart } from '@lacor/schema';
import { EMPTY_FORM, buildPart, formOf, layoutPins, type PartForm } from '../apps/web/src/parts/partForm.js';
import { countUses, customPartsOf, mergeParts, usePartsStore } from '../apps/web/src/parts/usePartsStore.js';

const form = (patch: Partial<PartForm> = {}): PartForm => ({ ...EMPTY_FORM, name: 'Sensor de chama KY-026', maxV: '5,5', ...patch });
const make = (patch: Partial<PartForm> = {}, id = 'custom.chama', previous?: CustomPart): CustomPart => {
  const result = buildPart(form(patch), id, previous);
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.part;
};
const errorsOf = (patch: Partial<PartForm>) => {
  const result = buildPart(form(patch), 'custom.x');
  return result.ok ? {} : result.errors;
};
const stamp = { projectId: 'p', now: '2026-12-24T00:00:00.000Z' };

beforeEach(() => usePartsStore.setState({ library: [], projectParts: [], stock: {} }));

describe('formulário de peças', () => {
  it('monta uma peça válida e volta para o formulário sem perder nada', () => {
    const part = make({ mass: '3,5' });
    expect(CustomPartSchema.parse(part)).toEqual(part);
    expect(formOf(part)).toMatchObject({ mass: '3,5', maxV: '5,5', pins: EMPTY_FORM.pins });
    expect(make({}, part.id, part).version).toBe('2');
  });

  it('explica o que falta', () => {
    expect(errorsOf({ name: ' ' }).name).toBeTruthy();
    expect(errorsOf({ width: 'abc' }).width).toContain('mm');
    expect(errorsOf({ maxV: '' }).maxV).toBeTruthy();
    expect(errorsOf({ minV: '9' }).minV).toBeTruthy();
    expect(errorsOf({ pins: [] }).pins).toBeTruthy();
    expect(errorsOf({ pins: [{ name: 'a', role: 'signal' }, { name: 'A', role: 'signal' }] }).pins).toContain('mesmo nome');
    expect(errorsOf({ width: '3', depth: '3', pins: Array.from({ length: 9 }, (_, i) => ({ name: `P${i}`, role: 'signal' as const })) }).pins).toContain('cabem');
  });

  it('os pinos ficam dentro da peça e sem repetir lugar', () => {
    const spots = layoutPins(14, 20, 12, 5);
    expect(new Set(spots.map(String)).size).toBe(14);
    for (const [x, , z] of spots) {
      expect(Math.abs(x)).toBeLessThanOrEqual(10);
      expect(Math.abs(z)).toBeLessThanOrEqual(6);
    }
  });
});

describe('peça cadastrada no projeto', () => {
  const uno = LACOR_PRESETS[0].circuit.parts.find((p) => p.componentId === 'board.arduino.uno')!;
  const circuit = (supply: string) => {
    const parts = [uno, { ...uno, instanceId: 'ch', componentId: 'custom.chama', label: 'Chama', attrs: {} }];
    const wire = { id: 'w', from: { partId: uno.instanceId, pinId: supply }, to: { partId: 'ch', pinId: 'VCC' }, color: '#f00' };
    return runErc(parts, [wire], CATALOG_BY_ID).issues.filter((i) => i.code === 'ERC_SUPPLY_RANGE');
  };

  it('acusa tensão fora da faixa', () => {
    setCustomParts([make({ maxV: '3,6' })]);
    expect(circuit('5V')[0]).toMatchObject({ severity: 'CRITICAL' });
    expect(circuit('3V3')).toEqual([]);
    setCustomParts([make({ minV: '4,5' })]);
    expect(circuit('3V3')[0]).toMatchObject({ severity: 'WARNING' });
  });

  it('viaja no arquivo e abre em outro computador', () => {
    usePartsStore.getState().savePart(make());
    usePartsStore.getState().savePart(make({}, 'custom.solta'));
    const project = createEmptyProjectV2(stamp, { name: 'Teste' });
    project.electronics.parts = [{ ...uno, instanceId: 'ch', componentId: 'custom.chama' }];
    project.customParts = customPartsOf(project);
    expect(project.customParts.map((p) => p.id)).toEqual(['custom.chama']);
    expect(parseProjectFile(JSON.stringify(project), stamp)).toMatchObject({ ok: true, project: { customParts: [{ id: 'custom.chama' }] } });
  });

  it('projeto antigo abre sem a lista, e arquivo não troca peça do catálogo', () => {
    const { customParts: _none, ...old } = createEmptyProjectV2(stamp, { name: 'Antigo' });
    expect(parseProjectFile(JSON.stringify(old), stamp)).toMatchObject({ ok: true, project: { customParts: [] } });
    const evil = { ...old, customParts: [{ ...make(), id: 'board.arduino.uno' }] };
    expect(parseProjectFile(JSON.stringify(evil), stamp).ok).toBe(false);
    const before = CATALOG_BY_ID['board.arduino.uno'];
    setCustomParts([{ ...make(), id: 'board.arduino.uno' }]);
    expect(CATALOG_BY_ID['board.arduino.uno']).toBe(before);
  });
});

describe('lista da equipe', () => {
  it('exporta, junta com a de outra pessoa e guarda a versão mais nova', () => {
    const store = usePartsStore.getState();
    const first = make();
    store.savePart(make({ name: 'Nova' }, first.id, first));
    store.setStock('board.arduino.uno', 3);
    const file = usePartsStore.getState().exportFile();

    usePartsStore.setState({ library: [first, make({}, 'custom.minha')], stock: { 'custom.minha': 1 } });
    expect(usePartsStore.getState().importFile(file)).toEqual({ ok: true, added: 0, updated: 1 });
    const after = usePartsStore.getState();
    expect(after.library.map((p) => p.name)).toEqual(['Nova', 'Sensor de chama KY-026']);
    expect(after.stock).toEqual({ 'custom.minha': 1, 'board.arduino.uno': 3 });
    expect(CATALOG_BY_ID[first.id].name).toBe('Nova');
  });

  it('recusa arquivo estranho e ignora peça estragada', () => {
    const { importFile } = usePartsStore.getState();
    for (const text of ['oi', 'null', '[]', '{"format":"outro"}']) expect(importFile(text).ok).toBe(false);
    const mixed = JSON.stringify({ format: 'lacor-parts', parts: [make(), { id: 'custom.ruim' }], stock: { a: -1, b: 2, c: 'x' } });
    expect(importFile(mixed)).toEqual({ ok: true, added: 1, updated: 0 });
    expect(usePartsStore.getState().stock).toEqual({ b: 2 });
  });

  it('conta os usos', () => {
    expect(countUses([{ componentId: 'a' }, { componentId: 'a' }])).toEqual({ a: 2 });
    expect(mergeParts([make()], [make()])).toHaveLength(1);
  });
});
