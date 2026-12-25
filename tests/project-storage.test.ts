import { IDBFactory } from 'fake-indexeddb';
import { describe, expect, it } from 'vitest';
import { createStore } from 'zustand/vanilla';
import { DEFAULT_ARENA_CONFIG, sanitizeArenaConfig, serializeArenaConfig } from '@lacor/physics-arena';
import { LacorProjectV2Schema, createEmptyProjectV2, parseProjectFile } from '@lacor/schema';
import {
  ProjectConflictError,
  createMemoryRepository,
  openIndexedDbRepository,
} from '../apps/web/src/project/projectDb.js';
import { PROJECT_TEMPLATES, buildProjectFromTemplate } from '../apps/web/src/project/templates.js';
import { MISSIONS } from '../apps/web/src/project/missions.js';
import { attachDocHistory } from '../apps/web/src/store/docHistory.js';

const make = (projectId: string, now: string) =>
  createEmptyProjectV2({ projectId, now }, { name: projectId });

describe.each([
  ['IndexedDB', () => openIndexedDbRepository(new IDBFactory())],
  ['memória', async () => createMemoryRepository()],
])('repositório de projetos (%s)', (_name, open) => {
  it('grava, lista do mais recente ao mais antigo, lê e remove', async () => {
    const repo = await open();
    const a = make('a', '2026-01-01T00:00:00.000Z');
    await repo.put(a, null);
    await repo.put(make('b', '2026-02-01T00:00:00.000Z'), null);
    expect((await repo.list()).map((p) => p.projectId)).toEqual(['b', 'a']);
    expect(await repo.get('a')).toEqual(a);
    await repo.remove('a');
    expect(await repo.get('a')).toBeNull();
    expect(await repo.list()).toHaveLength(1);
  });

  it('não sobrescreve o que outra aba gravou', async () => {
    const repo = await open();
    const v1 = make('p', 't1');
    await repo.put(v1, null);
    const v2 = { ...v1, metadata: { ...v1.metadata, updatedAt: 't2', name: 'aba 1' } };
    await repo.put(v2, 't1');
    await expect(
      repo.put({ ...v1, metadata: { ...v1.metadata, updatedAt: 't3', name: 'aba 2' } }, 't1'),
    ).rejects.toBeInstanceOf(ProjectConflictError);
    expect((await repo.get('p'))?.metadata.name).toBe('aba 1');
  });
});

describe('modelos de projeto', () => {
  it.each([...PROJECT_TEMPLATES, ...MISSIONS])('$id gera um v2 válido que sobrevive ao JSON', async (template) => {
    const project = await buildProjectFromTemplate(template, { projectId: 'p', now: 't' });
    expect(LacorProjectV2Schema.parse(JSON.parse(JSON.stringify(project)))).toEqual(project);
    expect(project.electronics.parts.length > 0).toBe(Boolean(template.circuitId));
    expect(Boolean(project.lego)).toBe(Boolean(template.lego));
    expect(project.cad.documents.length > 0).toBe(Boolean(template.cadId));
    expect(project.assembly.parts.length > 0).toBe(Boolean(template.assemblyId));
    expect(Object.keys(project.electronics.firmwaresByMcuId)).toHaveLength(
      template.firmwareId ? 1 : 0,
    );
  });
});

it('os blocos voltam junto com o código no arquivo do projeto', async () => {
  const template = PROJECT_TEMPLATES.find((t) => t.id === 'line-follower')!;
  const stamp = { projectId: 'p1', now: '2026-12-24T00:00:00.000Z' };
  const project = await buildProjectFromTemplate(template, stamp);
  const [slot] = Object.values(project.electronics.firmwaresByMcuId);
  slot.blocks = '{"blocks":{}}';
  const parsed = parseProjectFile(JSON.stringify(project), stamp);
  if (!parsed.ok) throw new Error(parsed.error);
  expect(Object.values(parsed.project.electronics.firmwaresByMcuId)).toEqual([slot]);
});

describe('ajustes da arena vindos de arquivo', () => {
  it('ida e volta preserva a configuração', () => {
    const config = { ...DEFAULT_ARENA_CONFIG, scenario: 'sumo_push' as const, pidKp: 0.5 };
    expect(sanitizeArenaConfig(serializeArenaConfig(config))).toEqual(config);
  });

  it('descarta ids e números inválidos', () => {
    expect(
      sanitizeArenaConfig({ scenario: 'x', motorId: 'toString', pidKp: NaN, rampAngleDeg: 900 }),
    ).toEqual(DEFAULT_ARENA_CONFIG);
  });
});

describe('histórico de desfazer', () => {
  interface Doc {
    mode: string;
    items: { id: string; size: number; on: boolean }[];
  }
  const setup = () => {
    let t = 0;
    const store = createStore<Doc>(() => ({
      mode: 'a',
      items: [
        { id: '1', size: 1, on: true },
        { id: '2', size: 1, on: true },
      ],
    }));
    let status = { canUndo: false, canRedo: false };
    const history = attachDocHistory(store, {
      pick: (s) => ({ mode: s.mode, items: s.items }),
      restore: (d) => store.setState(d),
      onStatus: (s) => (status = s),
      ignoreAlone: ['mode'],
      limit: 5,
      now: () => t,
    });
    const patch = (index: number, change: Partial<Doc['items'][0]>) =>
      store.setState((s) => ({
        items: s.items.map((it, i) => (i === index ? { ...it, ...change } : it)),
      }));
    const sizes = () => store.getState().items.map((i) => i.size);
    return { store, history, patch, sizes, tick: (ms: number) => (t += ms), status: () => status };
  };

  it('junta o arraste de um slider em um passo só', () => {
    const h = setup();
    for (let i = 2; i <= 20; i++) {
      h.tick(16);
      h.patch(0, { size: i });
    }
    h.history.undo();
    expect(h.sizes()).toEqual([1, 1]);
    h.history.redo();
    expect(h.sizes()).toEqual([20, 1]);
    expect(h.status()).toEqual({ canUndo: true, canRedo: false });
  });

  it('separa pausas, itens diferentes e cliques liga/desliga', () => {
    const h = setup();
    h.patch(0, { size: 2 });
    h.tick(900);
    h.patch(0, { size: 3 });
    h.patch(1, { size: 5 });
    h.patch(1, { on: false });
    h.patch(1, { on: true });
    h.history.undo();
    expect(h.store.getState().items[1].on).toBe(false);
    h.history.undo();
    h.history.undo();
    expect(h.sizes()).toEqual([3, 1]);
    h.history.undo();
    expect(h.sizes()).toEqual([2, 1]);
  });

  it('nova edição apaga o refazer, e modo sozinho ou mudança silenciosa não contam', () => {
    const h = setup();
    h.patch(0, { size: 2 });
    h.history.undo();
    expect(h.status().canRedo).toBe(true);
    h.store.setState({ mode: 'b' });
    h.history.silent(() => h.patch(1, { size: 9 }));
    expect(h.status()).toEqual({ canUndo: false, canRedo: true });
    h.patch(0, { size: 7 });
    expect(h.status()).toEqual({ canUndo: true, canRedo: false });
  });

  it('respeita o limite de níveis', () => {
    const h = setup();
    for (let i = 2; i <= 10; i++) {
      h.tick(1000);
      h.patch(0, { size: i });
    }
    for (let i = 0; i < 20; i++) h.history.undo();
    expect(h.sizes()[0]).toBe(5);
  });
});
