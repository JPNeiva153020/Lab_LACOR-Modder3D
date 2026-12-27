import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
// @ts-expect-error script em JS puro
import { callRpc, createDatabase } from '../scripts/nuvem-ensaio.mjs';
import { peopleCsv, showMinutes, type AdminPerson } from '../apps/web/src/cloud/admin.js';
import { countsUse } from '../apps/web/src/cloud/usage.js';

const [chefe, ana, menor] = [randomUUID(), randomUUID(), randomUUID()];
const mail = (id: string) => `${id}@x.test`;
let db: any;
const rpc = (who: string | null, name: string, args = {}) => callRpc(db, who ? 'authenticated' : 'anon', who, name, args);
const use = (who: string | null, visitor: string = randomUUID(), p_area = 'arena', p_device = 'computador') =>
  rpc(who, 'record_use', { p_visitor: visitor, p_area, p_device });
const overview = (days = 7) => rpc(chefe, 'admin_overview', { p_days: days });
const rewind = () => db.query("update private.usage_daily set last_at = last_at - interval '1 minute'");

beforeAll(async () => {
  db = await createDatabase();
  for (const id of [chefe, ana, menor]) {
    await db.query('insert into private.invites (email, guardian_email) values ($1, $2)', [mail(id), id === menor ? 'mae@x.test' : null]);
    await db.query('insert into auth.users values ($1, $2)', [id, mail(id)]);
    await rpc(id, 'accept_terms', { p_terms_version: '5', p_adult: id !== menor, p_name: 'Fulana' });
  }
  await db.query('insert into private.site_admins (email) values ($1)', [mail(chefe)]);
}, 30_000);
afterAll(() => db.close());
beforeEach(() => db.query('delete from private.usage_daily'));

describe('contagem de uso', () => {
  it('soma um minuto por vez, por área, com e sem conta', async () => {
    const visitor = randomUUID();
    await use(null, visitor);
    await use(null, visitor);
    await rewind();
    await use(null, visitor);
    await use(ana, visitor, 'cad');
    const { days, areas, onlineAccounts, onlineVisitors, activeAccounts } = await overview();
    expect(days).toHaveLength(7);
    expect(days.at(-1)).toMatchObject({ accounts: 1, visitors: 1, minutes: 3 });
    expect(areas).toEqual([{ id: 'arena', minutes: 2 }, { id: 'cad', minutes: 1 }]);
    expect([onlineAccounts, onlineVisitors, activeAccounts]).toEqual([1, 1, 1]);
  });

  it('recusa área inventada e apaga o que passou de 90 dias', async () => {
    await expect(use(null, randomUUID(), '<script>')).rejects.toThrow('check constraint');
    await use(ana);
    await db.query("update private.usage_daily set day = day - 91");
    await use(null);
    expect((await db.query('select count(*)::int as n from private.usage_daily')).rows[0].n).toBe(1);
  });

  it('um dia tem teto para quem não tem conta, e quem tem conta continua contando', async () => {
    await db.query(`insert into private.usage_daily (day, who, area, device)
      select private.today(), gen_random_uuid(), 'cad', 'computador' from generate_series(1, 20000)`);
    await use(null);
    await use(ana);
    expect((await db.query('select count(*)::int as n from private.usage_daily')).rows[0].n).toBe(20001);
  });

  it('menor sem autorização conta como visitante, sem ligação com a conta', async () => {
    await use(menor);
    expect((await db.query('select user_id from private.usage_daily')).rows).toEqual([{ user_id: null }]);
  });

  it('vai em "Baixar meus dados" e some com a conta', async () => {
    const id = randomUUID();
    await db.query('insert into private.invites (email) values ($1)', [mail(id)]);
    await db.query('insert into auth.users values ($1, $2)', [id, mail(id)]);
    await rpc(id, 'accept_terms', { p_terms_version: '5', p_adult: true, p_name: 'Beto' });
    await use(id);
    const data = await rpc(id, 'export_my_data');
    expect(data.usage).toMatchObject([{ area: 'arena', device: 'computador', minutes: 1 }]);
    expect(data).toHaveProperty('sumoRobots');
    await rpc(id, 'delete_my_account');
    expect((await db.query('select * from private.usage_daily')).rows).toEqual([]);
  });

  it('só conta com aviso: visitante depois do sim, conta até dizer não', () => {
    expect([countsUse(null, false), countsUse('yes', false), countsUse('no', false)]).toEqual([false, true, false]);
    expect([countsUse(null, true), countsUse('no', true)]).toEqual([true, false]);
  });
});

describe('painel de administração', () => {
  it('só abre para quem administra', async () => {
    const calls = {
      admin_overview: { p_days: 7 },
      admin_people: {},
      admin_invite: { p_email: 'z@x.test', p_teacher: true },
      admin_cancel_invite: { p_email: mail(ana) },
      admin_create_institution: { p_name: 'Escola', p_email: 'z@x.test' },
    };
    for (const [name, args] of Object.entries(calls)) {
      await expect(rpc(ana, name, args), name).rejects.toThrow('not_admin');
      await expect(rpc(menor, name, args), name).rejects.toThrow('guardian_pending');
      await expect(rpc(null, name, args), name).rejects.toThrow('permission denied');
    }
    for (const table of ['site_admins', 'usage_daily', 'admin_log']) {
      await expect(
        db.transaction(async (tx: any) => {
          await tx.exec('set local role authenticated');
          await tx.query(`select * from private.${table}`);
        }),
      ).rejects.toThrow('permission denied');
    }
    expect((await rpc(chefe, 'my_profile')).siteAdmin).toBe(true);
    expect(await rpc(ana, 'my_profile')).toMatchObject({ siteAdmin: false, state: 'ok', name: 'Fulana' });
    expect(await rpc(randomUUID(), 'my_profile')).toBeNull();
  });

  it('convida, vira professor, cancela só o convite não usado e registra tudo', async () => {
    await rpc(chefe, 'admin_invite', { p_email: ' Novo@X.test ', p_teacher: false });
    await rpc(chefe, 'admin_invite', { p_email: 'novo@x.test', p_teacher: true });
    const people = async (): Promise<AdminPerson[]> => rpc(chefe, 'admin_people');
    expect((await people()).find((p) => p.email === 'novo@x.test')).toMatchObject({ teacher: true, state: 'invited', name: null, minutes: 0 });
    await rpc(chefe, 'admin_cancel_invite', { p_email: 'novo@x.test' });
    expect((await people()).some((p) => p.email === 'novo@x.test')).toBe(false);
    await expect(rpc(chefe, 'admin_cancel_invite', { p_email: mail(ana) })).rejects.toThrow('has_account');
    await expect(rpc(chefe, 'admin_invite', { p_email: 'nada', p_teacher: false })).rejects.toThrow('bad_email');
    await expect(rpc(chefe, 'admin_invite', { p_email: mail(menor), p_teacher: true })).rejects.toThrow('has_guardian');
    await rpc(chefe, 'admin_create_institution', { p_name: 'Escola Nova', p_email: 'diretora@x.test' });
    const { log, totals } = await overview();
    expect(log.map((l: { action: string }) => l.action)).toEqual(['institution', 'cancel_invite', 'invite_teacher', 'invite']);
    expect(totals).toMatchObject({ accounts: 3, institutions: 1 });
  });

  it('mostra o uso de cada pessoa, sem conteúdo de projeto', async () => {
    await use(ana);
    await use(ana, randomUUID(), 'cad');
    const [first] = await rpc(chefe, 'admin_people');
    expect(first).toMatchObject({ email: mail(ana), minutes: 2, days: 1, state: 'ok', projects: 0 });
    expect(Object.keys(first)).not.toContain('doc');
  });

  it('textos e planilha', () => {
    expect([showMinutes(5), showMinutes(60), showMinutes(135)]).toEqual(['5 min', '1 h', '2 h 15 min']);
    const csv = peopleCsv([{ email: 'a@x', name: '=HYPERLINK("x")', teacher: false, invitedAt: '', state: 'ok', hasGuardian: false, siteAdmin: false, projects: 1, lastUse: null, minutes: 3, days: 1 }]);
    expect(csv.split('\r\n')[1]).toBe(`"'=HYPERLINK(""x"")";"a@x";"ok";"não";"1";"1";"3";""`);
  });
});
