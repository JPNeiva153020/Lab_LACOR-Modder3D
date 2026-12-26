import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyProjectV2, type LacorProjectV2 } from '@lacor/schema';
import { projectRepository, useProjectStore } from '../apps/web/src/project/useProjectStore.js';
import { registerStudio } from '../apps/web/src/project/studioRegistry.js';

// O Node não tem quadros de animação; a bancada só os cancela aqui.
vi.stubGlobal('cancelAnimationFrame', () => undefined);
vi.stubGlobal('requestAnimationFrame', () => 0);

/** Estúdio de Montagem de mentira: basta para mexer e ver o que a tela mostraria. */
const NOW = '2026-12-25T00:00:00.000Z';
let assembly: LacorProjectV2['assembly'] = createEmptyProjectV2({ projectId: 'x', now: NOW }, { name: 'x' }).assembly;
let touch: () => void = () => undefined;
registerStudio('assembly', {
  capture: () => assembly,
  apply: (section) => {
    assembly = section;
  },
  subscribe: (onChange) => {
    touch = onChange;
  },
});
const drag = (name: string) => {
  assembly = { ...assembly, name };
  touch();
};
const store = useProjectStore.getState;

describe('projeto aberto quando chega mudança de fora', () => {
  let id: string;
  /** Grava por baixo, como a sincronização ou outra aba. */
  const outside = async (patch: Partial<LacorProjectV2>) => {
    const doc = (await projectRepository().get(id))!;
    await projectRepository().put(
      { ...doc, ...patch, metadata: { ...doc.metadata, updatedAt: new Date(Date.now() + 1000 + Math.random() * 1000).toISOString() } },
      doc.metadata.updatedAt,
    );
  };
  const saved = () => projectRepository().get(id);

  beforeEach(async () => {
    useProjectStore.setState({ notice: null });
    await store().createFromDoc(createEmptyProjectV2({ projectId: 'x', now: NOW }, { name: 'x' }), 'Robô');
    expect(store().notice).toBeNull();
    id = store().currentId!;
  });

  it('partes diferentes se juntam na tela e no salvo, sem cópia', async () => {
    const { arena } = (await saved())!;
    drag('meu chassi');
    await outside({ arena: { ...arena, activeArenaId: 'pista-do-colega' } });
    await store().flush();
    expect(store().currentId).toBe(id);
    expect(assembly.name).toBe('meu chassi');
    expect(await saved()).toMatchObject({ assembly: { name: 'meu chassi' }, arena: { activeArenaId: 'pista-do-colega' } });
  });

  it('continuar mexendo durante a junção não perde nada', async () => {
    const { arena } = (await saved())!;
    const before = (await projectRepository().list()).length;
    drag('passo 0');
    await outside({ arena: { ...arena, activeArenaId: 'pista-do-colega' } });
    // Mexe no instante em que o resultado da junção está sendo gravado.
    const repo = projectRepository();
    const put = repo.put.bind(repo);
    let calls = 0;
    const spy = vi.spyOn(repo, 'put').mockImplementation(async (...args) => {
      calls += 1;
      if (calls === 2) drag('passo 19');
      await put(...args);
      if (calls === 2) drag('passo 20');
    });
    await store().flush();
    spy.mockRestore();
    expect(calls).toBe(2);
    expect(assembly.name).toBe('passo 20');
    // E o colega grava de novo antes da minha próxima gravação.
    await outside({ arena: { ...arena, activeArenaId: 'pista-nova' } });
    await store().flush();
    expect((await projectRepository().list()).length).toBe(before);
    expect(store().currentId).toBe(id);
    expect(await saved()).toMatchObject({ assembly: { name: 'passo 20' }, arena: { activeArenaId: 'pista-nova' } });
  });

  it('mesma parte nos dois lados: o meu vira cópia e o do colega fica', async () => {
    drag('meu');
    await outside({ assembly: { ...assembly, name: 'do colega' } });
    await store().flush();
    expect(store().currentId).not.toBe(id);
    expect(store().notice).toContain('cópia separada');
    expect((await saved())?.assembly.name).toBe('do colega');
    expect((await projectRepository().get(store().currentId!))?.assembly.name).toBe('meu');
  });

  it('olhar a entrega de alguém não salva nada até guardar uma cópia', async () => {
    const count = async () => (await projectRepository().list()).length;
    const before = await count();
    await store().viewProject(createEmptyProjectV2({ projectId: id, now: NOW }, { name: 'Entrega' }), 'a entrega de Ana');
    drag('mexi');
    await store().flush();
    expect(await count()).toBe(before);
    expect((await saved())?.assembly.name).not.toBe('mexi');
    await store().keepViewed();
    expect(await count()).toBe(before + 1);
    expect(store()).toMatchObject({ viewing: null, currentName: 'Entrega' });
    expect(assembly.name).toBe('mexi');
    await store().viewProject({ nada: 1 }, 'x');
    expect(store().notice).toContain('não pôde ser aberto');
  });
});
