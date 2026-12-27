import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error script em JS puro
import { asRole, callRpc, createDatabase } from '../scripts/nuvem-ensaio.mjs';

const people = { prof: randomUUID(), outroProf: randomUUID(), ana: randomUUID(), beto: randomUUID(), caio: randomUUID() };
type Person = keyof typeof people;
const doc = (id: string, extra = {}) => ({ schemaVersion: '2.0', projectId: id, metadata: { name: `Projeto ${id}` }, ...extra });

let db: any;
const rpc = (who: Person | null, name: string, args = {}) =>
  callRpc(db, who ? 'authenticated' : 'anon', who && people[who], name, args);
const sql = (who: Person, text: string, params: unknown[] = []) =>
  asRole(db, 'authenticated', people[who], (tx: any) => tx.query(text, params));
const put = (who: Person, id: string, rev: number, extra = {}) =>
  rpc(who, 'put_project', { p_id: id, p_doc: doc(id, extra), p_expected_rev: rev });
const share = (who: Person, id: string, team: boolean | null, view: boolean | null = null) =>
  rpc(who, 'share_project', { p_id: id, p_team: team, p_view: view });
const join = (who: Person, code: string) => rpc(who, 'join_with_code', { p_code: code });

beforeAll(async () => {
  db = await createDatabase();
  for (const [name, id] of Object.entries(people)) {
    await db.query('insert into auth.users values ($1, $2)', [id, `${name}@x.test`]);
    await db.query('insert into private.invites (email, teacher) values ($1, $2)', [`${name.toLowerCase()}@x.test`, /prof/i.test(name)]);
    await rpc(name as Person, 'accept_terms', { p_terms_version: '2', p_adult: true, p_name: name });
  }
}, 30_000);
afterAll(() => db.close());

describe('equipe no mesmo projeto', () => {
  it('quem tem o código lê e grava; quem não tem, não', async () => {
    await put('ana', 'robo', 0);
    const { teamCode } = await share('ana', 'robo', true);
    expect(teamCode).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
    expect(await rpc('beto', 'get_project', { p_id: 'robo' })).toBeNull();
    expect(await join('beto', `${teamCode.slice(0, 4)}-${teamCode.slice(4)}`.toLowerCase())).toEqual({
      kind: 'project', id: 'robo', name: 'Projeto robo',
    });
    expect(await rpc('beto', 'list_projects')).toEqual([{ projectId: 'robo', rev: 1, team: 'member' }]);
    expect(await rpc('ana', 'list_projects')).toEqual([{ projectId: 'robo', rev: 1, team: 'owner' }]);
    expect(await put('beto', 'robo', 1, { de: 'beto' })).toBe(2);
    expect((await rpc('ana', 'get_project', { p_id: 'robo' })).doc.de).toBe('beto');
    expect(await put('ana', 'robo', 1)).toBeNull();
    expect(await rpc('caio', 'list_projects')).toEqual([]);
    expect(await put('caio', 'robo', 2)).toBeNull();
    // Mesmo id em outra conta é outro projeto, e não dá acesso ao da equipe.
    expect(await put('beto', 'robo', 0)).toBeNull();
    expect((await share('ana', 'robo', null)).members).toEqual([{ id: people.beto, name: 'beto' }]);
  });

  it('colega não toma, não compartilha e não exclui o projeto do dono', async () => {
    await expect(sql('beto', "update public.projects set user_id = $1 where project_id = 'robo'", [people.beto])).rejects.toThrow('permission denied');
    expect((await sql('beto', "delete from public.projects where project_id = 'robo'")).affectedRows).toBe(0);
    await expect(share('beto', 'robo', true)).rejects.toThrow('not_owner');
    await expect(sql('caio', 'insert into public.project_members (user_id, project_id, owner_id) values ($1, $2, $3)', [people.caio, 'robo', people.ana])).rejects.toThrow('permission denied');
    await rpc('beto', 'remove_teammate', { p_id: 'robo', p_user: people.beto });
    expect(await rpc('beto', 'list_projects')).toHaveLength(1);
    // "Excluir" para o colega é sair.
    expect(await rpc('beto', 'delete_project', { p_id: 'robo', p_expected_rev: 2 })).toBe(true);
    expect(await rpc('beto', 'list_projects')).toEqual([]);
    expect((await rpc('ana', 'get_project', { p_id: 'robo' })).rev).toBe(2);
  });

  it('dono tira colega, troca o código e excluir leva a equipe junto', async () => {
    const first = (await share('ana', 'robo', true)).teamCode;
    await join('beto', first);
    await rpc('ana', 'remove_teammate', { p_id: 'robo', p_user: people.beto });
    expect(await put('beto', 'robo', 2)).toBeNull();
    const second = (await share('ana', 'robo', true)).teamCode;
    expect(await join('beto', first)).toEqual({ kind: 'none' });
    expect((await join('beto', second)).kind).toBe('project');
    expect(await join('ana', second)).toEqual({ kind: 'own' });
    expect(await rpc('ana', 'delete_project', { p_id: 'robo', p_expected_rev: 2 })).toBe(true);
    expect(await rpc('beto', 'list_projects')).toEqual([]);
    expect((await db.query('select 1 from private.project_shares')).rows).toEqual([]);
  });

  it('link de leitura abre sem conta e para de abrir quando desligado', async () => {
    await put('ana', 'mostra', 0);
    const { viewToken, teamCode } = await share('ana', 'mostra', null, true);
    expect(viewToken).toMatch(/^[0-9a-f]{32}$/);
    expect(teamCode).toBeNull();
    expect((await rpc(null, 'view_project', { p_token: viewToken })).projectId).toBe('mostra');
    for (const bad of ['', null, 'x', viewToken.slice(0, 31)]) {
      expect(await rpc(null, 'view_project', { p_token: bad })).toBeNull();
    }
    await share('ana', 'mostra', null, false);
    expect(await rpc(null, 'view_project', { p_token: viewToken })).toBeNull();
  });

  it('chutar códigos trava por uma hora', async () => {
    for (let i = 0; i < 20; i += 1) expect(await join('outroProf', `ERRADO${i}`)).toEqual({ kind: 'none' });
    expect(await join('outroProf', 'QUALQUER')).toEqual({ kind: 'blocked' });
    await db.query("update private.code_misses set at = now() - interval '2 hours'");
    expect(await join('outroProf', '')).toEqual({ kind: 'none' });
  });
});

describe('turma, entrega e correção', () => {
  let turma: string;
  let atividade: string;
  const detail = (who: Person) => rpc(who, 'class_detail', { p_class: turma });
  const review = (who: Person, at: string, status: string) =>
    rpc(who, 'review_submission', { p_id: atividade, p_user: people.ana, p_submitted_at: at, p_status: status, p_feedback: 'veja o fio' });

  it('só professor cria; aluno entra pelo código e não vê os colegas', async () => {
    await expect(rpc('ana', 'create_class', { p_name: 'Minha turma', p_institution: null })).rejects.toThrow('not_teacher');
    turma = await rpc('prof', 'create_class', { p_name: '  Robótica   2A ', p_institution: null });
    const { code, name } = await detail('prof');
    expect(name).toBe('Robótica 2A');
    await expect(detail('ana')).rejects.toThrow('not_in_class');
    for (const who of ['ana', 'beto'] as const) expect((await join(who, code)).kind).toBe('class');
    atividade = await rpc('prof', 'save_activity', {
      p_class: turma, p_id: null, p_title: 'Pisca LED', p_instructions: 'Faça piscar', p_due: null, p_template: doc('modelo'),
    });
    await rpc('beto', 'submit_activity', { p_id: atividade, p_doc: doc('do-beto') });
    const seen = await detail('ana');
    expect(seen).toMatchObject({ teaching: false, code: null, students: [] });
    expect(seen.activities[0]).toMatchObject({ title: 'Pisca LED', hasTemplate: true, submissions: [] });
    expect((await detail('prof')).students.map((s: any) => s.name)).toEqual(['ana', 'beto']);
    expect((await rpc('ana', 'activity_template', { p_id: atividade })).projectId).toBe('modelo');
    expect(await rpc('caio', 'activity_template', { p_id: atividade })).toBeNull();
    expect(await rpc('ana', 'my_classes')).toEqual([{ id: turma, name: 'Robótica 2A', teaching: false, teacher: 'prof', institution: null }]);
  });

  it('entrega só é vista pelo aluno e pelo professor da turma', async () => {
    const get = (who: Person) => rpc(who, 'get_submission', { p_id: atividade, p_user: people.beto });
    expect((await get('beto')).projectId).toBe('do-beto');
    expect((await get('prof')).projectId).toBe('do-beto');
    for (const who of ['ana', 'caio', 'outroProf'] as const) expect(await get(who)).toBeNull();
    await expect(rpc('caio', 'submit_activity', { p_id: atividade, p_doc: doc('x') })).rejects.toThrow('not_in_class');
    await expect(rpc('ana', 'submit_activity', { p_id: atividade, p_doc: { schemaVersion: '1.0' } })).rejects.toThrow('check constraint');
  });

  it('devolver, reenviar e aprovar, sem corrigir versão antiga por engano', async () => {
    await rpc('ana', 'submit_activity', { p_id: atividade, p_doc: doc('v1') });
    const mine = async () => (await detail('ana')).activities[0].submissions[0];
    const first = (await mine()).submittedAt;
    for (const who of ['ana', 'outroProf'] as const) expect(await review(who, first, 'approved')).toBe(false);
    expect(await review('prof', first, 'returned')).toBe(true);
    expect(await mine()).toMatchObject({ status: 'returned', feedback: 'veja o fio' });
    await rpc('ana', 'submit_activity', { p_id: atividade, p_doc: doc('v2') });
    expect(await review('prof', first, 'approved')).toBe(false);
    const second = await mine();
    expect(second.status).toBe('sent');
    expect(await review('prof', second.submittedAt, 'approved')).toBe(true);
    await expect(rpc('ana', 'submit_activity', { p_id: atividade, p_doc: doc('v3') })).rejects.toThrow('already_approved');
    await expect(review('prof', second.submittedAt, 'sent')).rejects.toThrow('bad_status');
  });

  it('outro professor e aluno não mexem na turma', async () => {
    for (const who of ['outroProf', 'ana'] as const) {
      await expect(rpc(who, 'delete_class', { p_class: turma })).rejects.toThrow('not_teacher');
      await expect(rpc(who, 'renew_class_code', { p_class: turma })).rejects.toThrow('not_teacher');
      await expect(rpc(who, 'delete_activity', { p_class: turma, p_id: atividade })).rejects.toThrow('not_teacher');
      await expect(rpc(who, 'leave_class', { p_class: turma, p_user: people.beto })).rejects.toThrow('not_teacher');
      await expect(rpc(who, 'save_activity', { p_class: turma, p_id: atividade, p_title: 'xx', p_instructions: '', p_due: null, p_template: null })).rejects.toThrow('not_teacher');
    }
    // Professor de outra turma não edita atividade passando a própria turma.
    const other = await rpc('outroProf', 'create_class', { p_name: 'Outra', p_institution: null });
    await rpc('outroProf', 'save_activity', { p_class: other, p_id: atividade, p_title: 'invadida', p_instructions: '', p_due: null, p_template: null });
    await rpc('outroProf', 'delete_activity', { p_class: other, p_id: atividade });
    expect((await detail('prof')).activities[0].title).toBe('Pisca LED');
  });

  it('ninguém lê as tabelas direto e quem não entrou só usa o link de leitura e a contagem de uso', async () => {
    for (const table of ['classes', 'class_members', 'activities', 'submissions']) {
      await expect(sql('ana', `select * from public.${table}`), table).rejects.toThrow('permission denied');
    }
    for (const table of ['project_shares', 'code_misses', 'invites']) {
      await expect(sql('ana', `select * from private.${table}`), table).rejects.toThrow('permission denied');
    }
    const open = await db.query(`
      select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname in ('public', 'private') and has_function_privilege('anon', p.oid, 'execute')
       order by p.proname`);
    expect(open.rows).toEqual([{ proname: 'record_use' }, { proname: 'report_copy' }, { proname: 'view_project' }]);
    const definer = await db.query(`
      select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname in ('public', 'private') and p.prosecdef and p.proconfig is null`);
    expect(definer.rows).toEqual([]);
  });

  it('baixar os dados traz as entregas; sair da turma e apagar a conta levam as entregas', async () => {
    const data = await rpc('ana', 'export_my_data');
    expect(data.submissions).toMatchObject([{ activity: 'Pisca LED', status: 'approved', project: { projectId: 'v2' } }]);
    const count = async () => (await db.query('select count(*)::int as n from public.submissions')).rows[0].n;
    expect(await count()).toBe(2);
    await rpc('beto', 'leave_class', { p_class: turma, p_user: people.beto });
    expect(await count()).toBe(1);
    await rpc('ana', 'delete_my_account');
    expect(await count()).toBe(0);
    await rpc('prof', 'delete_my_account');
    expect((await db.query('select name from public.classes')).rows).toEqual([{ name: 'Outra' }]);
  });
});
