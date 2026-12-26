import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { cloudOriginOf } from '../apps/web/cloudOrigin.js';
// @ts-expect-error script em JS puro
import { asRole, callRpc, createDatabase } from '../scripts/nuvem-ensaio.mjs';

const ana = randomUUID();
const beto = randomUUID();
const intrusa = randomUUID();
const doc = (id: string, extra = {}) => ({ schemaVersion: '2.0', projectId: id, ...extra });

let db: any;
const rpc = (user: string | null, name: string, args = {}) =>
  callRpc(db, user ? 'authenticated' : 'anon', user, name, args);
const sql = (user: string | null, text: string, params: unknown[] = []) =>
  asRole(db, user ? 'authenticated' : 'anon', user, (tx: any) => tx.query(text, params));
const put = (user: string, id: string, rev: number, extra = {}) =>
  rpc(user, 'put_project', { p_id: id, p_doc: doc(id, extra), p_expected_rev: rev });

beforeAll(async () => {
  db = await createDatabase();
  for (const [id, email] of [[ana, 'ana@x.test'], [beto, 'beto@x.test'], [intrusa, 'intrusa@x.test']]) {
    await db.query('insert into auth.users values ($1, $2)', [id, email]);
  }
  await db.query("insert into private.invites (email) values ('ana@x.test'), ('beto@x.test')");
  await rpc(ana, 'accept_terms', { p_terms_version: '1', p_adult: true, p_name: 'Fulana' });
  await rpc(beto, 'accept_terms', { p_terms_version: '1', p_adult: true, p_name: 'Fulana' });
}, 30_000);
afterAll(() => db.close());

describe('banco da nuvem', () => {
  it('só convidado cria conta, e só com a declaração de idade', async () => {
    const hook = (email: string) =>
      asRole(db, 'supabase_auth_admin', null, (tx: any) =>
        tx.query('select public.hook_only_invited($1) as r', [{ user: { email } }]),
      ).then((r: any) => r.rows[0].r);
    expect(await hook('ANA@x.test')).toEqual({});
    expect((await hook('intrusa@x.test')).error.http_code).toBe(403);
    expect((await hook('')).error.http_code).toBe(403);
    await expect(rpc(intrusa, 'accept_terms', { p_terms_version: '1', p_adult: true, p_name: 'Fulana' })).rejects.toThrow('invite_required');
    await expect(rpc(ana, 'accept_terms', { p_terms_version: '1', p_adult: false, p_name: 'Fulana' })).rejects.toThrow('adult_required');
    await expect(rpc(ana, 'accept_terms', { p_terms_version: '1', p_adult: null, p_name: 'Fulana' })).rejects.toThrow('adult_required');
    await expect(rpc(intrusa, 'list_projects')).rejects.toThrow('no_profile');
    await expect(put(intrusa, 'x', 0)).rejects.toThrow();
  });

  it('quem não entrou não executa nada nem lê tabela nenhuma', async () => {
    for (const [name, args] of Object.entries({
      accept_terms: { p_terms_version: '1', p_adult: true, p_name: 'Fulana' },
      my_profile: {}, list_projects: {}, get_project: { p_id: 'a' },
      put_project: { p_id: 'a', p_doc: doc('a'), p_expected_rev: 0 },
      delete_project: { p_id: 'a', p_expected_rev: 1 }, delete_my_account: {},
    })) await expect(rpc(null, name, args), name).rejects.toThrow('permission denied');
    for (const table of ['public.projects', 'public.profiles', 'private.invites', 'auth.users']) {
      await expect(sql(null, `select * from ${table}`), table).rejects.toThrow('permission denied');
    }
  });

  it('uma pessoa não vê, altera nem apaga o projeto da outra', async () => {
    expect(await put(ana, 'segredo', 0)).toBe(1);
    expect(await rpc(beto, 'get_project', { p_id: 'segredo' })).toBeNull();
    expect(await rpc(beto, 'list_projects')).toEqual([]);
    expect(await put(beto, 'segredo', 1)).toBeNull();
    await rpc(beto, 'delete_project', { p_id: 'segredo', p_expected_rev: 1 });
    expect((await sql(beto, 'select * from public.projects')).rows).toEqual([]);
    expect((await sql(beto, 'select * from public.profiles')).rows).toHaveLength(1);
    expect((await sql(beto, "update public.projects set doc = doc where project_id = 'segredo'")).affectedRows).toBe(0);
    await expect(sql(beto, 'update public.projects set rev = 9')).rejects.toThrow('permission denied');
    await expect(
      sql(beto, 'insert into public.projects (user_id, project_id, doc) values ($1, $2, $3)', [ana, 'z', doc('z')]),
    ).rejects.toThrow('row-level security');
    await expect(sql(beto, 'update public.projects set user_id = $1', [ana])).rejects.toThrow('permission denied');
    expect((await rpc(ana, 'get_project', { p_id: 'segredo' })).rev).toBe(1);
    await expect(sql(beto, 'select * from private.invites')).rejects.toThrow('permission denied');
    await expect(sql(beto, "update public.profiles set terms_version = 'x'")).rejects.toThrow('permission denied');
    await expect(sql(beto, 'select public.hook_only_invited($1)', [{}])).rejects.toThrow('permission denied');
  });

  it('não sobrescreve nem apaga o que outro aparelho gravou depois', async () => {
    expect(await put(ana, 'p', 0)).toBe(1);
    expect(await put(ana, 'p', 0)).toBeNull();
    expect(await put(ana, 'p', 1, { n: 2 })).toBe(2);
    expect(await put(ana, 'p', 1, { n: 3 })).toBeNull();
    expect(await rpc(ana, 'delete_project', { p_id: 'p', p_expected_rev: 1 })).toBe(false);
    expect((await rpc(ana, 'get_project', { p_id: 'p' })).doc.n).toBe(2);
    expect(await rpc(ana, 'delete_project', { p_id: 'p', p_expected_rev: 2 })).toBe(true);
    expect(await rpc(ana, 'delete_project', { p_id: 'p', p_expected_rev: 2 })).toBe(true);
  });

  it('recusa documento estranho, grande demais e conta cheia', async () => {
    await expect(rpc(ana, 'put_project', { p_id: 'q', p_doc: [], p_expected_rev: 0 })).rejects.toThrow('check constraint');
    await expect(rpc(ana, 'put_project', { p_id: 'q', p_doc: doc('outro'), p_expected_rev: 0 })).rejects.toThrow('check constraint');
    await expect(rpc(ana, 'put_project', { p_id: '../q', p_doc: doc('../q'), p_expected_rev: 0 })).rejects.toThrow('check constraint');
    await expect(put(ana, 'q', 0, { x: 'a'.repeat(5 * 1024 * 1024) })).rejects.toThrow('project_too_large');
    await sql(
      beto,
      `insert into public.projects (user_id, project_id, doc)
       select $1, 'n' || i, jsonb_build_object('schemaVersion', '2.0', 'projectId', 'n' || i) from generate_series(1, 200) i`,
      [beto],
    );
    await expect(put(beto, 'mais-um', 0)).rejects.toThrow('account_full');
    expect(await put(beto, 'n1', 1)).toBe(2);
  });

  it('apagar a conta leva perfil e projetos, só de quem pediu', async () => {
    await rpc(beto, 'delete_my_account');
    const left = await db.query('select distinct user_id from public.projects');
    expect(left.rows).toEqual([{ user_id: ana }]);
    expect((await db.query('select 1 from auth.users where id = $1', [beto])).rows).toEqual([]);
    // O token antigo ainda vale por até uma hora, mas não grava nem lê mais nada.
    await expect(put(beto, 'volta', 0)).rejects.toThrow();
    await expect(rpc(beto, 'accept_terms', { p_terms_version: '1', p_adult: true, p_name: 'Fulana' })).rejects.toThrow('not_signed_in');
  });
});

describe('endereço da nuvem no build', () => {
  const build = (url: string, key: string) => cloudOriginOf({ VITE_CLOUD_URL: url, VITE_CLOUD_KEY: key });
  const jwt = (role: string) => `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ role })).toString('base64url')}.x`;
  it('aceita só a chave pública e https', () => {
    expect(cloudOriginOf({})).toBe('');
    expect(build('https://abc.supabase.co/', 'sb_publishable_x')).toBe('https://abc.supabase.co');
    expect(build('https://abc.supabase.co', jwt('anon'))).toBe('https://abc.supabase.co');
    for (const key of ['sb_secret_x', jwt('service_role'), 'qualquer']) {
      expect(() => build('https://abc.supabase.co', key)).toThrow('chave pública');
    }
    expect(() => build('http://abc.supabase.co', 'sb_publishable_x')).toThrow('https');
    expect(() => build('https://abc.supabase.co', '')).toThrow('juntas');
  });
});
