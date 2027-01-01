import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, expect, it } from 'vitest';
// @ts-expect-error script em JS puro
import { callRpc, createDatabase } from '../scripts/nuvem-ensaio.mjs';

const ids: Record<string, string> = Object.fromEntries(['ana', 'beto', 'eva', 'prof', 'dona'].map((n) => [n, randomUUID()]));
let db: any;
const rpc = (who: string | null, name: string, args = {}) => callRpc(db, who ? 'authenticated' : 'anon', who ? ids[who] : null, name, args);
const state = (who: string, id: string, round = 0) => rpc(who, 'race_state', { p_id: id, p_round: round });
const run = (ms: number | null, progress = ms === null ? 400 : 1000, extra = {}) => ({
  ms, progress, look: {}, trace: Array(ms === null ? 30 : Math.ceil((ms * 6) / 1000) + 1).fill([0, 0, 0, 0, 0, 0, 1000, 0, 0]), ...extra,
});
const send = (who: string, id: string, r: unknown, track = 'oval') => rpc(who, 'send_race_run', { p_id: id, p_track: track, p_run: r });
const robot = (name: string) => ({ id: 'r1', name, lego: { code: 'x = 1' } });
const soon = () => new Date(Date.now() + 86_400_000).toISOString();
const table = async (who: string, month = true) => ((await rpc(who, 'race_table', { p_month: month })) as any[]).map((r) => [r.place, r.name, Number(r.points), Number(r.wins), Number(r.podiums)]);

beforeAll(async () => {
  db = await createDatabase();
  for (const [name, id] of Object.entries(ids)) {
    await db.query('insert into private.invites (email, teacher) values ($1, $2)', [`${name}@x.test`, name === 'prof']);
    await db.query('insert into auth.users values ($1, $2)', [id, `${name}@x.test`]);
    await rpc(name, 'accept_terms', { p_terms_version: '8', p_adult: true, p_name: name });
  }
  await db.query("insert into private.site_admins (email) values ('dona@x.test')");
}, 30_000);
afterAll(() => db.close());

it('quem não entrou não chama nada, e as tabelas não abrem direto', async () => {
  for (const name of ['list_lego_robots', 'race_challenges']) await expect(rpc(null, name)).rejects.toThrow();
  for (const t of ['lego_robots', 'races', 'race_points', 'race_challenges', 'challenge_runs', 'challenge_places']) {
    const { rows } = await db.query("select has_table_privilege('authenticated', $1, 'select') as ok", [`private.${t}`]);
    expect(rows[0].ok, t).toBe(false);
  }
});

it('robôs LEGO: cada pessoa só mexe nos seus', async () => {
  const put = (who: string, rev: number, name = 'A') => rpc(who, 'put_lego_robot', { p_id: 'r1', p_doc: robot(name), p_expected_rev: rev });
  expect(Number(await put('ana', 0))).toBe(1);
  expect(await put('ana', 0)).toBeNull();
  expect(Number(await put('ana', 1, 'B'))).toBe(2);
  expect(await rpc('beto', 'list_lego_robots')).toEqual([]);
  expect(await rpc('beto', 'get_lego_robot', { p_id: 'r1' })).toBeNull();
  expect((await rpc('ana', 'get_lego_robot', { p_id: 'r1' })).doc.name).toBe('B');
  await expect(rpc('ana', 'put_lego_robot', { p_id: 'r9', p_doc: { id: 'r9', x: 'x'.repeat(310_000) }, p_expected_rev: 0 })).rejects.toThrow();
  expect((await rpc('ana', 'export_my_data')).legoRobots).toHaveLength(1);
  expect(await rpc('ana', 'delete_lego_robot', { p_id: 'r1', p_expected_rev: 2 })).toBe(true);
});

it('uma sala do começo à revanche, com pontos', async () => {
  const id = await rpc('ana', 'open_race', { p_track: 'oval' });
  const { code } = await state('ana', id);
  await expect(state('eva', id)).rejects.toThrow('no_race');
  expect((await rpc('ana', 'join_race', { p_code: code })).kind).toBe('own');
  expect((await rpc('beto', 'join_race', { p_code: 'XXXX' })).kind).toBe('none');
  expect(await rpc('beto', 'join_race', { p_code: `${code.slice(0, 4)}-${code.slice(4)}`.toLowerCase() })).toEqual({ kind: 'joined', id });
  expect((await rpc('eva', 'join_race', { p_code: code })).kind).toBe('full');

  // A corrida de um só aparece para o outro quando os dois mandaram
  await send('ana', id, run(9000, 1000, { name: 'segredo' }));
  expect(JSON.stringify(await state('beto', id))).not.toContain('segredo');
  expect((await state('beto', id)).waiting).toEqual({ a: true, b: false });
  await send('beto', id, run(8000));
  expect(await state('ana', id)).toMatchObject({ round: 1, winner: 'b', wins: { a: 0, b: 1 }, runs: { a: { ms: 9000 }, b: { ms: 8000 } } });
  expect((await state('ana', id, 1)).runs).toBeNull();
  expect(await table('ana')).toEqual([[1, 'beto', 3, 1, 0], [2, 'ana', 1, 0, 0]]);

  // Trocar a pista zera o que estava na mesa; só quem criou troca
  await send('ana', id, run(9000));
  await expect(rpc('beto', 'set_race_track', { p_id: id, p_track: 'nova' })).rejects.toThrow('no_race');
  await rpc('ana', 'set_race_track', { p_id: id, p_track: 'nova' });
  expect((await state('ana', id, 1)).waiting).toEqual({ a: false, b: false });
  await expect(send('beto', id, run(8000), 'oval')).rejects.toThrow('track_changed');

  // Sem ninguém completar, vence quem andou mais, mas não há ponto
  await send('ana', id, run(null, 500), 'nova');
  await send('beto', id, run(null, 400), 'nova');
  expect(await state('ana', id, 1)).toMatchObject({ round: 2, winner: 'a', wins: { a: 1, b: 1 } });
  expect((await table('ana')).map((r) => r[2])).toEqual([3, 1]);

  // A mesma dupla pontua até três vezes por dia
  for (let i = 0; i < 4; i++) {
    await send('ana', id, run(7000), 'nova');
    await send('beto', id, run(7000 + (i === 3 ? 0 : 1)), 'nova');
  }
  expect((await state('ana', id)).winner).toBe('draw');
  expect((await table('ana')).map((r) => [r[1], r[2]])).toEqual([['ana', 7], ['beto', 5]]);
  await rpc('beto', 'leave_race', { p_id: id });
  await expect(state('ana', id)).rejects.toThrow('no_race');
});

it('recusa corrida impossível', async () => {
  const id = await rpc('eva', 'open_race', { p_track: 'oval' });
  const bad = [null, [], {}, run(500), run(9000, 900), run(8000.5), run(null, 1001), run(null, 10.5), run(null, 10, { ms: '9000' }), run(null, 10, { ms: 'x' }), run(60_000, 1000, { trace: [[0]] }), run(null, 1, { trace: [] }), run(null, 1, { look: null }), run(null, 1, { x: 'x'.repeat(160_000) })];
  for (const r of bad) await expect(send('eva', id, r), JSON.stringify(r)?.slice(0, 80)).rejects.toThrow('bad_run');
  await send('eva', id, run(9000));
});

it('desafio aberto a todos: melhor tempo fica, e os pontos saem no fim', async () => {
  const create = (who: string, due = soon(), klass: string | null = null) => rpc(who, 'create_race_challenge', { p_title: 'Grande prêmio', p_track: 'oval', p_due: due, p_class: klass });
  await expect(create('ana')).rejects.toThrow('not_admin');
  await expect(create('prof')).rejects.toThrow('not_admin');
  await expect(create('dona', new Date().toISOString())).rejects.toThrow('bad_due');
  const id = await create('dona');
  const submit = (who: string, ms: number | null, progress?: number) => rpc(who, 'send_challenge_run', { p_id: id, p_run: { ms, progress: progress ?? (ms === null ? 300 : 1000) }, p_robot: robot(`de ${who}`) });
  expect(await submit('ana', null)).toBe(true);
  expect(await submit('ana', 9000)).toBe(true);
  expect(await submit('ana', 9500)).toBe(false);
  expect(await submit('ana', null, 999)).toBe(false);
  await submit('beto', 8000);
  await submit('eva', null, 800);
  const seen = await rpc('ana', 'race_challenge', { p_id: id });
  expect(seen.manages).toBe(false);
  expect(seen.ranking.map((r: any) => [r.place, r.name, r.ms, r.tries, r.me, r.userId])).toEqual([[1, 'beto', 8000, 1, false, null], [2, 'ana', 9000, 4, true, null], [3, 'eva', null, 1, false, null]]);
  expect(JSON.stringify(seen)).not.toContain('x = 1');
  expect((await rpc('dona', 'race_challenge', { p_id: id })).ranking[0].userId).toBe(ids.beto);

  // Só quem organiza vê o robô e tira uma corrida; cada pessoa tira a própria
  await expect(rpc('ana', 'challenge_robot', { p_id: id, p_user: ids.beto })).rejects.toThrow('not_teacher');
  await expect(rpc('ana', 'remove_challenge_run', { p_id: id, p_user: ids.beto })).rejects.toThrow('not_teacher');
  expect((await rpc('dona', 'challenge_robot', { p_id: id, p_user: ids.beto })).lego.code).toBe('x = 1');

  const before = await table('ana');
  await expect(rpc('ana', 'close_race_challenge', { p_id: id })).rejects.toThrow('not_teacher');
  await rpc('dona', 'close_race_challenge', { p_id: id });
  await expect(submit('beto', 7000)).rejects.toThrow('challenge_closed');
  const points = (rows: any[]) => Object.fromEntries(rows.map((r) => [r[1], r[2]]));
  expect(points(before)).toEqual({ ana: 7, beto: 5 });
  // Quem não completou não pontua
  expect(points(await table('ana'))).toEqual({ ana: 14, beto: 15 });
  expect((await rpc('ana', 'export_my_data')).challengeRuns[0]).toMatchObject({ challenge: 'Grande prêmio', ms: 9000, robot: { name: 'de ana' } });
  await rpc('eva', 'remove_challenge_run', { p_id: id, p_user: ids.eva });
  expect((await rpc('eva', 'race_challenges'))[0]).toMatchObject({ open: false, runs: 2, place: null, className: null });
});

it('desafio de turma fica na turma e não soma na tabela de todos', async () => {
  const klass = await rpc('prof', 'create_class', { p_name: 'Robótica', p_institution: null });
  const { code } = await rpc('prof', 'class_detail', { p_class: klass });
  await rpc('ana', 'join_with_code', { p_code: code });
  const id = await rpc('prof', 'create_race_challenge', { p_title: 'Da turma', p_track: 'oval', p_due: soon(), p_class: klass });
  await expect(rpc('beto', 'race_challenge', { p_id: id })).rejects.toThrow('no_challenge');
  await expect(rpc('dona', 'create_race_challenge', { p_title: 'Da turma', p_track: 'oval', p_due: soon(), p_class: klass })).rejects.toThrow('not_teacher');
  expect((await rpc('beto', 'race_challenges')).map((c: any) => c.title)).toEqual(['Grande prêmio']);
  expect((await rpc('ana', 'race_challenges')).map((c: any) => c.title)).toEqual(['Da turma', 'Grande prêmio']);
  const before = await table('ana');
  await rpc('ana', 'send_challenge_run', { p_id: id, p_run: { ms: 9000, progress: 1000 }, p_robot: robot('A') });
  await rpc('prof', 'close_race_challenge', { p_id: id });
  expect(await table('ana')).toEqual(before);
  await rpc('prof', 'delete_race_challenge', { p_id: id });
  await rpc('beto', 'delete_my_account');
  expect((await table('ana')).map((r) => r[1])).toEqual(['ana']);
});
