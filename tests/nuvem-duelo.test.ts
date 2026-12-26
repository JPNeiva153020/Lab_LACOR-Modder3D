import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, expect, it } from 'vitest';
// @ts-expect-error script em JS puro
import { callRpc, createDatabase } from '../scripts/nuvem-ensaio.mjs';

const ids: Record<string, string> = { ana: randomUUID(), beto: randomUUID(), eva: randomUUID() };
let db: any;
const rpc = (who: string, name: string, args = {}) => callRpc(db, 'authenticated', ids[who], name, args);
const state = (who: string, id: string, bout = 0) => rpc(who, 'duel_state', { p_id: id, p_bout: bout });
const report = (who: string, id: string, bout: number, result: string) =>
  rpc(who, 'report_duel', { p_id: id, p_bout: bout, p_result: result });

beforeAll(async () => {
  db = await createDatabase();
  for (const [name, id] of Object.entries(ids)) {
    await db.query('insert into private.invites (email) values ($1)', [`${name}@x.test`]);
    await db.query('insert into auth.users values ($1, $2)', [id, `${name}@x.test`]);
    await rpc(name, 'accept_terms', { p_terms_version: '3', p_adult: true, p_name: name });
  }
}, 30_000);
afterAll(() => db.close());

it('uma sala do começo à revanche', async () => {
  const id = await rpc('ana', 'open_duel', { p_robot: { r: 'ana1' } });
  const { code } = await state('ana', id);
  expect(await state('ana', id)).toMatchObject({ side: 'a', bout: 0, robots: null, names: { b: null } });
  await expect(state('eva', id)).rejects.toThrow('no_duel');
  expect((await rpc('ana', 'join_duel', { p_code: code, p_robot: {} })).kind).toBe('own');
  expect((await rpc('beto', 'join_duel', { p_code: 'XXXX', p_robot: {} })).kind).toBe('none');
  const typed = `${code.slice(0, 4)}-${code.slice(4)}`.toLowerCase();
  expect(await rpc('beto', 'join_duel', { p_code: typed, p_robot: { r: 'beto1' } })).toEqual({ kind: 'joined', id });
  expect((await rpc('eva', 'join_duel', { p_code: code, p_robot: {} })).kind).toBe('full');

  const [a, b] = [await state('ana', id), await state('beto', id)];
  expect(a.robots).toEqual({ a: { r: 'ana1' }, b: { r: 'beto1' } });
  expect(b).toMatchObject({ side: 'b', seed: a.seed, bout: 1, names: { a: 'ana', b: 'beto' } });
  expect((await state('ana', id, 1)).robots).toBeNull();

  await report('ana', id, 1, 'a');
  expect((await state('ana', id)).wins).toEqual({ a: 0, b: 0 });
  await report('beto', id, 1, 'a');
  await report('beto', id, 1, 'a'); // repetido não conta
  expect((await state('ana', id)).wins).toEqual({ a: 1, b: 0 });

  // O robô da revanche só aparece para o outro quando os dois mandaram.
  await rpc('beto', 'send_duel_robot', { p_id: id, p_robot: { r: 'segredo' } });
  expect(JSON.stringify(await state('ana', id))).not.toContain('segredo');
  expect((await state('ana', id)).waiting).toEqual({ a: false, b: true });
  await rpc('ana', 'send_duel_robot', { p_id: id, p_robot: { r: 'ana2' } });
  expect(await state('ana', id, 1)).toMatchObject({ bout: 2, robots: { b: { r: 'segredo' } }, results: { a: null, b: null } });

  // Resultados diferentes: ninguém pontua. Luta velha não conta.
  await report('ana', id, 2, 'a');
  await report('beto', id, 2, 'b');
  await report('beto', id, 1, 'b');
  expect((await state('beto', id)).wins).toEqual({ a: 1, b: 0 });
  await expect(report('eva', id, 2, 'a')).rejects.toThrow('no_duel');
  await expect(report('ana', id, 2, 'x')).rejects.toThrow('bad_result');
  await rpc('eva', 'leave_duel', { p_id: id });
  await rpc('beto', 'leave_duel', { p_id: id });
  await expect(state('ana', id)).rejects.toThrow('no_duel');
});

it('limita tamanho, salas abertas e chutes de código', async () => {
  await expect(rpc('ana', 'open_duel', { p_robot: { r: 'x'.repeat(70_000) } })).rejects.toThrow('bad_robot');
  for (let i = 0; i < 7; i++) await rpc('ana', 'open_duel', { p_robot: { i } });
  expect((await db.query('select count(*)::int as n from private.duels')).rows[0].n).toBe(5);
  for (let i = 0; i < 20; i++) await rpc('eva', 'join_duel', { p_code: 'NADA', p_robot: {} });
  expect((await rpc('eva', 'join_duel', { p_code: 'NADA', p_robot: {} })).kind).toBe('blocked');
  await rpc('ana', 'delete_my_account');
  expect((await db.query('select 1 from private.duels')).rows).toEqual([]);
});
