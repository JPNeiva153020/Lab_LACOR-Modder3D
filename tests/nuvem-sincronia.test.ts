import { IDBFactory } from 'fake-indexeddb';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyProjectV2, type LacorProjectV2 } from '@lacor/schema';
import { createCloudClient, type CloudClient } from '../apps/web/src/cloud/client.js';
import { RemoteError, syncProjects, type RemoteProjects } from '../apps/web/src/cloud/syncEngine.js';
import { openIndexedDbRepository, summarize, type ProjectRepository } from '../apps/web/src/project/projectDb.js';
// @ts-expect-error script em JS puro
import { startCloud } from '../scripts/nuvem-ensaio.mjs';

let clock = 0;
const stamp = () => new Date(1_800_000_000_000 + (clock += 1000)).toISOString();
let ids = 0;
const newId = () => `copia-${(ids += 1)}`;

/** Um navegador com seu próprio banco local, ligado à mesma nuvem que os outros. */
class Device {
  constructor(
    readonly repo: ProjectRepository,
    readonly remote: RemoteProjects,
    readonly userId = 'u',
  ) {}
  async create(id: string, linked = true) {
    await this.repo.put(createEmptyProjectV2({ projectId: id, now: stamp() }, { name: id }), null);
    if (linked) await this.repo.editLink(id, () => ({ projectId: id, userId: this.userId, rev: 0, syncedAt: null }));
  }
  async rename(id: string, name: string) {
    const doc = (await this.repo.get(id))!;
    await this.repo.put({ ...doc, metadata: { ...doc.metadata, name, updatedAt: stamp() } }, doc.metadata.updatedAt);
  }
  async remove(id: string) {
    await this.repo.editLink(id, (l) => l && { ...l, deleted: true });
    await this.repo.remove(id);
  }
  sync = () => syncProjects(this.repo, this.remote, this.userId, newId);
  names = async () => (await this.repo.list()).map((p) => p.name).sort();
}

class FakeCloud implements RemoteProjects {
  rows = new Map<string, { rev: number; doc: LacorProjectV2 }>();
  /** Chamado depois de gravar e antes de responder: simula a resposta perdida. */
  afterPut: () => void = () => undefined;
  list = async () => [...this.rows].map(([projectId, r]) => ({ projectId, rev: r.rev }));
  get = async (id: string) => structuredClone(this.rows.get(id) ?? null);
  put = async (doc: LacorProjectV2, expected: number) => {
    const rev = this.rows.get(doc.projectId)?.rev ?? 0;
    if (rev !== expected) return null;
    this.rows.set(doc.projectId, { rev: rev + 1, doc: structuredClone(doc) });
    this.afterPut();
    return rev + 1;
  };
  remove = async (id: string, expected: number) => {
    if (this.rows.get(id)?.rev === expected) this.rows.delete(id);
    return !this.rows.has(id);
  };
}

describe('sincronização', () => {
  let cloud: FakeCloud;
  let casa: Device;
  let escola: Device;
  const device = async (userId?: string) => new Device(await openIndexedDbRepository(new IDBFactory()), cloud, userId);
  beforeEach(async () => {
    cloud = new FakeCloud();
    casa = await device();
    escola = await device();
  });

  it('leva o projeto de um aparelho ao outro e depois não reenvia nada', async () => {
    await casa.create('robo');
    await casa.sync();
    expect((await escola.sync()).pulled).toEqual(['robo']);
    await escola.rename('robo', 'robo novo');
    await escola.sync();
    await casa.sync();
    expect(await casa.names()).toEqual(['robo novo']);
    for (const d of [casa, escola]) expect(await d.sync()).toEqual({ pulled: [], moved: {}, removed: [], failed: [] });
    expect(cloud.rows.get('robo')?.rev).toBe(2);
  });

  it('mudou nos dois lados: ninguém perde nada', async () => {
    await casa.create('robo');
    await casa.sync();
    await escola.sync();
    await casa.rename('robo', 'feito em casa');
    await escola.rename('robo', 'feito na escola');
    await casa.sync();
    const { moved } = await escola.sync();
    expect(Object.keys(moved)).toEqual(['robo']);
    await casa.sync();
    const both = ['feito em casa', 'feito na escola (cópia deste aparelho)'];
    expect(await escola.names()).toEqual(both);
    expect(await casa.names()).toEqual(both);
  });

  it('exclusão vale nos outros aparelhos, mas não apaga trabalho novo', async () => {
    await casa.create('a');
    await casa.create('b');
    await casa.create('c');
    await casa.sync();
    await escola.sync();
    await escola.rename('b', 'b editado');
    await casa.remove('a');
    await casa.remove('b');
    await casa.sync();
    expect((await escola.sync()).removed.sort()).toEqual(['a', 'b']);
    expect(await escola.names()).toEqual(['b editado (cópia deste aparelho)', 'c']);
    // Editado lá antes de a exclusão daqui chegar: o projeto volta.
    await escola.rename('c', 'c editado');
    await escola.sync();
    await casa.remove('c');
    expect((await casa.sync()).pulled).toContain('c');
    expect(await casa.names()).toContain('c editado');
  });

  it('mudanças em partes diferentes se juntam nos dois aparelhos', async () => {
    await casa.create('robo');
    await casa.sync();
    await escola.sync();
    const edit = async (d: Device, patch: Partial<LacorProjectV2>) => {
      const doc = (await d.repo.get('robo'))!;
      await d.repo.put({ ...doc, ...patch, metadata: { ...doc.metadata, updatedAt: stamp() } }, doc.metadata.updatedAt);
    };
    const doc = (await casa.repo.get('robo'))!;
    await edit(casa, { assembly: { ...doc.assembly, name: 'chassi de casa' } });
    await edit(escola, { arena: { ...doc.arena, activeArenaId: 'pista' } });
    await casa.sync();
    // Como o banco faz: devolve as chaves em outra ordem.
    const row = cloud.rows.get('robo')!;
    row.doc = Object.fromEntries(Object.entries(row.doc).reverse()) as never;
    expect(await escola.sync()).toMatchObject({ pulled: ['robo'], moved: {} });
    await casa.sync();
    for (const d of [casa, escola]) {
      expect(await d.repo.get('robo')).toMatchObject({ assembly: { name: 'chassi de casa' }, arena: { activeArenaId: 'pista' } });
      expect(await d.names()).toEqual(['robo']);
    }
    // A mesma parte nos dois lados continua virando cópia.
    await edit(casa, { assembly: { ...doc.assembly, name: 'A' } });
    await edit(escola, { assembly: { ...doc.assembly, name: 'B' } });
    await casa.sync();
    expect(Object.keys((await escola.sync()).moved)).toEqual(['robo']);
  });

  it('não troca o projeto que está simulando até a simulação parar', async () => {
    await casa.create('robo');
    await casa.sync();
    await escola.sync();
    await escola.rename('robo', 'novo');
    await escola.sync();
    const held = await syncProjects(casa.repo, cloud, 'u', newId, 'robo');
    expect(held.pulled).toEqual([]);
    expect(await casa.names()).toEqual(['robo']);
    await casa.sync();
    expect(await casa.names()).toEqual(['novo']);
  });

  it('resposta perdida não gera cópia', async () => {
    await casa.create('robo');
    cloud.afterPut = () => {
      throw new RemoteError('offline');
    };
    await expect(casa.sync()).rejects.toThrow('offline');
    cloud.afterPut = () => undefined;
    expect(await casa.sync()).toEqual({ pulled: [], moved: {}, removed: [], failed: [] });

    await casa.rename('robo', 'segunda');
    cloud.afterPut = () => {
      throw new RemoteError('offline');
    };
    await expect(casa.sync()).rejects.toThrow('offline');
    cloud.afterPut = () => undefined;
    await casa.rename('robo', 'terceira');
    expect((await casa.sync()).moved).toEqual({});
    expect(await casa.names()).toEqual(['terceira']);
    expect(cloud.rows.get('robo')?.doc.metadata.name).toBe('terceira');
  });

  it('nuvem fora do ar ou entrada vencida nunca apaga o que está aqui', async () => {
    await casa.create('robo');
    await casa.sync();
    for (const kind of ['offline', 'auth', 'no_profile'] as const) {
      const broken = new Device(casa.repo, { ...cloud, list: async () => { throw new RemoteError(kind); } });
      await expect(broken.sync()).rejects.toThrow(kind);
      expect(await casa.names()).toEqual(['robo']);
    }
  });

  it('não envia projeto sem conta nem toca nos de outra pessoa', async () => {
    await casa.create('de-ninguem', false);
    await casa.create('da-ana');
    const beto = new Device(casa.repo, new FakeCloud(), 'beto');
    await beto.create('do-beto');
    await beto.sync();
    expect([...(beto.remote as FakeCloud).rows.keys()]).toEqual(['do-beto']);
    await casa.sync();
    expect([...cloud.rows.keys()]).toEqual(['da-ana']);
    expect(await casa.names()).toEqual(['da-ana', 'de-ninguem', 'do-beto']);
  });

  it('um projeto recusado não trava os outros, e documento estranho não entra', async () => {
    await casa.create('grande');
    await casa.create('normal');
    const put = cloud.put;
    cloud.put = async (doc, rev) => {
      if (doc.projectId === 'grande') throw new RemoteError('too_large');
      return put(doc, rev);
    };
    cloud.rows.set('futuro', { rev: 1, doc: { schemaVersion: '9.0', projectId: 'futuro' } as never });
    const { failed } = await casa.sync();
    expect(failed).toEqual([
      { projectId: 'grande', kind: 'too_large' },
      { projectId: 'futuro', kind: 'other' },
    ]);
    expect(cloud.rows.has('normal')).toBe(true);
    expect(await casa.names()).toEqual(['grande', 'normal']);
  });

  it('excluir durante o envio não ressuscita o projeto', async () => {
    await casa.create('robo');
    let removal: Promise<void> | null = null;
    const put = cloud.put;
    cloud.put = async (doc, rev) => {
      removal = casa.remove('robo');
      await removal;
      return put(doc, rev);
    };
    await casa.sync();
    await casa.sync();
    expect(await casa.names()).toEqual([]);
    expect(cloud.rows.size).toBe(0);
  });
});

it('banco local da versão anterior abre com os projetos no lugar', async () => {
  const factory = new IDBFactory();
  const doc = createEmptyProjectV2({ projectId: 'antigo', now: stamp() }, { name: 'antigo' });
  await new Promise<void>((resolve, reject) => {
    const opening = factory.open('lacor_modder3d', 1);
    opening.onerror = () => reject(opening.error);
    opening.onupgradeneeded = () => {
      opening.result.createObjectStore('docs', { keyPath: 'projectId' }).put(doc);
      opening.result.createObjectStore('summaries', { keyPath: 'projectId' }).put(summarize(doc));
    };
    opening.onsuccess = () => {
      opening.result.close();
      resolve();
    };
  });
  const repo = await openIndexedDbRepository(factory);
  expect((await repo.list()).map((p) => p.name)).toEqual(['antigo']);
  expect(await repo.get('antigo')).toEqual(doc);
  expect(await repo.links()).toEqual([]);
});

describe('do navegador ao banco, com o cliente de verdade', () => {
  let server: any;
  const codes = new Map<string, string>();
  beforeAll(async () => {
    server = await startCloud({ port: 0, invites: ['ana@x.test'], onCode: (e: string, c: string) => codes.set(e, c) });
  }, 30_000);
  afterAll(() => server.close());

  const connect = async (): Promise<{ api: CloudClient; id: string }> => {
    const api = createCloudClient(server.url, 'sb_publishable_teste');
    await api.sendCode('ana@x.test');
    return { api, id: (await api.verifyCode('ana@x.test', codes.get('ana@x.test')!)).id };
  };

  it('falha no envio do e-mail não vira falta de internet', async () => {
    const answer = (status: number) =>
      vi.stubGlobal('fetch', async () => Response.json({ code: status, msg: 'Error sending confirmation email' }, { status }));
    const visitor = createCloudClient(server.url, 'sb_publishable_teste');
    try {
      answer(500);
      await expect(visitor.sendCode('ana@x.test')).rejects.toThrow('não conseguiu enviar');
      answer(503);
      await expect(visitor.sendCode('ana@x.test')).rejects.toThrow('Sem conexão');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('convite, código, aceite, sincronização e conta apagada', async () => {
    const visitor = createCloudClient(server.url, 'sb_publishable_teste');
    await expect(visitor.sendCode('estranho@x.test')).rejects.toThrow('convite');
    await expect(visitor.projects.list()).rejects.toMatchObject({ kind: 'auth' });

    const { api, id } = await connect();
    await expect(api.verifyCode('ana@x.test', '000')).rejects.toThrow('Código errado');
    expect(await api.profile()).toBeNull();
    await expect(api.projects.list()).rejects.toMatchObject({ kind: 'no_profile' });
    await expect(api.acceptTerms('1', 'x', true)).rejects.toThrow('bad_name');
    await api.acceptTerms('1', 'Ana', true);
    expect((await api.profile())?.termsVersion).toBe('1');

    const casa = new Device(await openIndexedDbRepository(new IDBFactory()), api.projects, id);
    await casa.create('robo');
    expect((await casa.sync()).failed).toEqual([]);
    const other = await connect();
    const escola = new Device(await openIndexedDbRepository(new IDBFactory()), other.api.projects, id);
    await escola.sync();
    expect(await escola.repo.get('robo')).toEqual(await casa.repo.get('robo'));

    await api.deleteAccount();
    await expect(escola.sync()).rejects.toMatchObject({ kind: 'no_profile' });
    expect(await escola.names()).toEqual(['robo']);
  });

  it('servidor fora do ar vira "sem conexão"', async () => {
    const { api } = await connect();
    await server.close();
    await expect(api.projects.list()).rejects.toMatchObject({ kind: 'offline' });
    server.close = async () => undefined;
  });
});
