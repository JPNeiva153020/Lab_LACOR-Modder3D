import { describe, expect, it, vi } from 'vitest';
import { CATALOG_BY_ID, CATALOG_COMPONENTS } from '@lacor/catalog';
import { MASTER_LIST, SECTIONS, compatibility, inventoryCsv, searchModels } from '../apps/web/src/parts/masterList.js';
import { useLabStore } from '../apps/web/src/store/useLabStore.js';

describe('inventário mestre', () => {
  it('tem os 1.440 itens em 48 categorias, cada um com aplicação e chave única', () => {
    expect(SECTIONS).toHaveLength(48);
    expect(MASTER_LIST).toHaveLength(1440);
    expect(new Set(MASTER_LIST.map((i) => i.key)).size).toBe(1440);
    for (const i of MASTER_LIST) {
      expect(i.note?.length, i.name).toBeGreaterThan(5);
      if (i.componentId) expect(CATALOG_BY_ID[i.componentId], i.name).toBeDefined();
      expect(compatibility(i).length, i.name).toBeGreaterThan(10);
    }
  });

  it('toda peça mecânica é usada por algum modelo', () => {
    const used = new Set(MASTER_LIST.map((i) => i.componentId));
    expect(CATALOG_COMPONENTS.filter((c) => c.id.startsWith('mech.') && !used.has(c.id)).map((c) => c.id)).toEqual([]);
  });

  it('a busca aceita modelo e uso, sem acento', () => {
    expect(searchModels('bc547')[0].name).toBe('BC547');
    expect(searchModels('rele 1 canal')[0].name).toBe('Módulo relé de 1 canal');
    expect(searchModels('vazamento').map((i) => i.name)).toContain('MQ-2');
    expect(searchModels('xyzabc')).toEqual([]);
  });

  it('o modelo entra na bancada com o próprio nome e os ajustes', () => {
    const red = searchModels('LED vermelho')[0];
    useLabStore.getState().addPart(red.componentId!, { model: red.name, ...red.attrs });
    const part = useLabStore.getState().project.circuit.parts.slice(-1)[0];
    expect(part.label).toMatch(/^LED vermelho #/);
    expect(part.attrs).toMatchObject({ model: 'LED vermelho', color: 'red' });
  });

  it('a planilha leva quantidade, prioridade e compatibilidade', () => {
    const csv = inventoryCsv(MASTER_LIST, { [searchModels('bc547')[0].key]: 12 }).split('\r\n');
    expect(csv).toHaveLength(1441);
    expect(csv.find((l) => l.includes('"BC547"'))).toMatch(/"12"$/);
  });
});

describe('bancada sem placa', () => {
  it('bateria e chip rodam sem programa', () => {
    const lab = useLabStore.getState;
    for (const p of [...lab().project.circuit.parts]) lab().removePart(p.instanceId);
    lab().addPart('power.battery.9v');
    lab().addPart('ic.ne555', { model: 'NE555' });
    vi.stubGlobal('requestAnimationFrame', () => 1);
    vi.stubGlobal('cancelAnimationFrame', () => {});
    lab().startSimulation();
    expect(lab().compileStatus?.ok).toBe(true);
    expect(lab().simRunning).toBe(true);
    lab().stopSimulation();
    vi.unstubAllGlobals();
  });
});
