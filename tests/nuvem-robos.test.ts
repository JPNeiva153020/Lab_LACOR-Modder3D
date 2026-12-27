import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
// @ts-expect-error script em JS puro
import { callRpc, createDatabase } from '../scripts/nuvem-ensaio.mjs';

const memory = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => memory.get(k) ?? null,
  setItem: (k: string, v: string) => void memory.set(k, v),
  removeItem: (k: string) => void memory.delete(k),
});
const { useGarage } = await import('../apps/web/src/sumo/useGarage.js');
const { HOUSE_ROBOTS } = await import('../apps/web/src/sumo/robots.js');
const { syncGarage } = await import('../apps/web/src/cloud/syncGarage.js');
const { RemoteError } = await import('../apps/web/src/cloud/syncEngine.js');
type Remote = import('../apps/web/src/cloud/syncGarage.js').RemoteRobots;

const [ana, beto] = [randomUUID(), randomUUID()];
let db: any;
const rpc = (who: string | null, name: string, args = {}) => callRpc(db, who ? 'authenticated' : 'anon', who, name, args);
const remoteOf = (who: string): Remote => ({
  list: () => rpc(who, 'list_sumo_robots'),
  get: (id) => rpc(who, 'get_sumo_robot', { p_id: id }),
  put: async (robot, rev) => {
    const v = await rpc(who, 'put_sumo_robot', { p_id: robot.id, p_doc: robot, p_expected_rev: rev });
    return v === null ? null : Number(v);
  },
  remove: (id, rev) => rpc(who, 'delete_sumo_robot', { p_id: id, p_expected_rev: rev }),
});
const robot = (id: string, name = id) => {
  const { build, strategy } = HOUSE_ROBOTS[0];
  return { id, name, build, strategy, code: null };
};
const garage = useGarage.getState;
/** Cada aparelho tem o próprio armazenamento. */
const device = (saved: Map<string, string> | null, owner: string | null) => {
  const before = new Map(memory);
  memory.clear();
  saved?.forEach((v, k) => memory.set(k, v));
  garage().setOwner(owner);
  return before;
};
const names = () => garage().robots.map((r) => r.name).sort();

beforeAll(async () => {
  db = await createDatabase();
  for (const id of [ana, beto]) {
    await db.query('insert into private.invites (email) values ($1)', [`${id}@x.test`]);
    await db.query('insert into auth.users values ($1, $2)', [id, `${id}@x.test`]);
    await rpc(id, 'accept_terms', { p_terms_version: '4', p_adult: true, p_name: 'Fulana' });
  }
}, 30_000);
afterAll(() => db.close());

describe('robôs na conta: banco', () => {
  beforeEach(() => db.query('delete from private.sumo_robots'));

  it('cada pessoa só mexe nos seus, e quem não entrou não mexe em nada', async () => {
    expect(await remoteOf(ana).put(robot('r1'), 0)).toBe(1);
    expect(await remoteOf(beto).list()).toEqual([]);
    expect(await remoteOf(beto).get('r1')).toBeNull();
    expect(await remoteOf(beto).put(robot('r1', 'roubado'), 1)).toBeNull();
    await remoteOf(beto).remove('r1', 1);
    expect((await remoteOf(ana).get('r1'))!.doc).toEqual(robot('r1'));
    for (const [name, args] of Object.entries({
      list_sumo_robots: {}, get_sumo_robot: { p_id: 'r1' },
      put_sumo_robot: { p_id: 'r1', p_doc: robot('r1'), p_expected_rev: 1 }, delete_sumo_robot: { p_id: 'r1', p_expected_rev: 1 },
    })) await expect(rpc(null, name, args), name).rejects.toThrow('permission denied');
    await expect(
      db.transaction(async (tx: any) => {
        await tx.exec('set local role authenticated');
        await tx.query('select * from private.sumo_robots');
      }),
    ).rejects.toThrow('permission denied');
  });

  it('limites, exportação e apagar', async () => {
    const call = (p_id: string, p_doc: unknown) => rpc(ana, 'put_sumo_robot', { p_id, p_doc, p_expected_rev: 0 });
    await expect(call('a', robot('b'))).rejects.toThrow('check constraint');
    await expect(call('../a', robot('../a'))).rejects.toThrow('check constraint');
    await expect(call('a', { id: 'a', x: 'y'.repeat(100_001) })).rejects.toThrow('check constraint');
    for (let i = 0; i < 24; i++) await call(`n${i}`, robot(`n${i}`));
    await expect(call('mais', robot('mais'))).rejects.toThrow('garage_full');
    expect((await rpc(ana, 'export_my_data')).sumoRobots).toHaveLength(24);
    expect(await rpc(ana, 'export_my_data')).toHaveProperty('classes');
  });
});

describe('robôs na conta: aparelhos', () => {
  beforeEach(async () => {
    await db.query('delete from private.sumo_robots');
    device(null, ana);
  });
  const sync = () => syncGarage(remoteOf(ana), ana);

  it('o robô criado em um computador abre, muda e some no outro', async () => {
    garage().put(robot('r', 'Tatu'));
    await sync();
    expect(garage().entries).toMatchObject([{ rev: 1, dirty: false }]);
    const first = device(null, ana);
    await sync();
    expect(names()).toEqual(['Tatu']);
    garage().put(robot('r', 'Tatu 2'));
    await sync();
    const second = device(first, ana);
    await sync();
    expect(names()).toEqual(['Tatu 2']);
    garage().remove('r');
    expect(names()).toEqual([]);
    await sync();
    expect(garage().entries).toEqual([]);
    device(second, ana);
    await sync();
    expect(names()).toEqual([]);
  });

  it('mudou nos dois: os dois robôs ficam', async () => {
    garage().put(robot('r', 'Tatu'));
    await sync();
    const first = device(new Map(memory), ana);
    garage().put(robot('r', 'Do segundo'));
    await sync();
    device(first, ana);
    garage().put(robot('r', 'Do primeiro'));
    await sync();
    await sync();
    expect(names()).toEqual(['Do primeiro (deste aparelho)', 'Do segundo']);
    expect(await remoteOf(ana).list()).toHaveLength(2);
  });

  it('mexer enquanto sobe não perde a mudança', async () => {
    garage().put(robot('r', 'v1'));
    const slow = remoteOf(ana);
    await syncGarage({ ...slow, put: async (r, rev) => {
      const saved = await slow.put(r, rev);
      garage().put(robot('r', 'v2'));
      return saved;
    } }, ana);
    expect(garage().entries).toMatchObject([{ rev: 1, dirty: true }]);
    await sync();
    expect(((await slow.get('r'))!.doc as { name: string }).name).toBe('v2');
    expect(await slow.list()).toHaveLength(1);
  });

  it('trocar de conta no meio não mistura robôs', async () => {
    garage().put(robot('r', 'Da Ana'));
    const slow = remoteOf(ana);
    await syncGarage({ ...slow, put: async (r, rev) => {
      const saved = await slow.put(r, rev);
      garage().setOwner(beto);
      return saved;
    } }, ana);
    expect(names()).toEqual([]);
    await syncGarage(remoteOf(beto), beto);
    expect(await remoteOf(beto).list()).toEqual([]);
  });

  it('com a conta cheia, apagar um abre lugar e o recusado não segura os outros', async () => {
    for (let i = 0; i < 24; i++) garage().put(robot(`n${i}`));
    await sync();
    const real = remoteOf(ana);
    const remote: Remote = { ...real, put: (r, rev) => real.put(r, rev).catch(() => Promise.reject(new RemoteError('full'))) };
    garage().put(robot('extra'));
    garage().put(robot('n3', 'mudou'));
    await expect(syncGarage(remote, ana)).rejects.toThrow();
    expect((await real.get('n3'))!.rev).toBe(2);
    garage().remove('n0');
    await syncGarage(remote, ana);
    expect((await real.list()).map((r) => r.id)).toContain('extra');
    expect(garage().entries.some((e) => e.dirty)).toBe(false);
  });

  it('ao sair, só o que não subiu fica; entrar não leva o robô de outra pessoa sozinho', async () => {
    garage().put(robot('a', 'Na nuvem'));
    await sync();
    garage().put(robot('b', 'Não subiu'));
    garage().release(false);
    expect(garage().owner).toBeNull();
    expect(names()).toEqual(['Não subiu']);
    garage().setOwner(beto);
    await syncGarage(remoteOf(beto), beto);
    expect(names()).toEqual([]);
    expect(garage().loose).toHaveLength(1);
    garage().adopt();
    expect(names()).toEqual(['Não subiu']);
    expect(garage().loose).toEqual([]);
    await syncGarage(remoteOf(beto), beto);
    expect(await remoteOf(beto).list()).toHaveLength(1);
  });
});
