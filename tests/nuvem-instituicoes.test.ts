import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error script em JS puro
import { asRole, callRpc, createDatabase } from '../scripts/nuvem-ensaio.mjs';

const ids = new Map<string, string>();
const mail = (who: string) => `${who}@x.test`;
const doc = (id: string, extra = {}) => ({ schemaVersion: '2.0', projectId: id, metadata: { name: `Projeto ${id}` }, ...extra });

let db: any;
let escola: string;
const rpc = (who: string, name: string, args = {}) => callRpc(db, 'authenticated', ids.get(who), name, args);
const sql = (who: string, text: string, params: unknown[] = []) =>
  asRole(db, 'authenticated', ids.get(who), (tx: any) => tx.query(text, params));
const put = (who: string, id: string, rev: number, extra = {}) =>
  rpc(who, 'put_project', { p_id: id, p_doc: doc(id, extra), p_expected_rev: rev });
const signUp = async (who: string) => {
  ids.set(who, randomUUID());
  await db.query('insert into auth.users values ($1, $2)', [ids.get(who), mail(who)]);
};
const accept = (who: string, adult = true) =>
  rpc(who, 'accept_terms', { p_terms_version: '3', p_adult: adult, p_name: `Nome ${who}` });
const enter = async (who: string, adult = true) => {
  await signUp(who);
  return accept(who, adult);
};
const add = (who: string, people: unknown[], inst = escola) => rpc(who, 'add_people', { p_id: inst, p_people: people });
const person = async (email: string) =>
  (await rpc('diretora', 'institution_detail', { p_id: escola })).people.find((p: any) => p.email === email);
const consent = (who: string, ward: string, allow = true) => rpc(who, 'answer_ward', { p_user: ids.get(ward), p_allow: allow });

beforeAll(async () => {
  db = await createDatabase();
  escola = (await db.query("select private.create_institution('Escola X', 'Diretora@x.test') as id")).rows[0].id;
  await enter('diretora');
  await db.query("insert into private.invites (email) values ('avulsa@x.test')");
  await enter('avulsa');
}, 30_000);
afterAll(() => db.close());

describe('instituição', () => {
  it('só quem cuida dela convida, e cada recusa vem com o motivo', async () => {
    await expect(add('avulsa', [])).rejects.toThrow('not_admin');
    await expect(rpc('avulsa', 'institution_detail', { p_id: escola })).rejects.toThrow('not_admin');
    const result = await add('diretora', [
      { email: ' PROF@x.test ', role: 'teacher' },
      { email: mail('prof2'), role: 'teacher' },
      { email: mail('menor'), role: 'student', guardian: mail('mae') },
      { email: mail('maior'), role: 'student' },
      { email: mail('avulsa'), role: 'student' },
      { email: 'sem-arroba', role: 'student' },
      { email: null, role: 'student' },
      { email: mail('q'), role: 'dono' },
      { email: mail('q'), role: 'student', guardian: mail('q') },
      { email: mail('q'), role: 'teacher', guardian: mail('mae') },
      { email: mail('diretora'), role: 'student' },
    ]);
    expect(result.added).toBe(5);
    expect(result.refused.map((r: any) => r.reason)).toEqual([
      'bad_email', 'bad_email', 'bad_email', 'bad_guardian', 'bad_guardian', 'yourself',
    ]);
    await expect(add('diretora', Array(201).fill({}))).rejects.toThrow('too_many');
  });

  it('quem já tinha conta só aparece com nome depois de aceitar', async () => {
    expect(await person(mail('avulsa'))).toMatchObject({ status: 'invited', name: null, userId: null });
    await expect(rpc('avulsa', 'create_class', { p_name: 'Turma', p_institution: escola })).rejects.toThrow('not_teacher');
    await rpc('avulsa', 'answer_institution', { p_id: escola, p_accept: true });
    expect(await person(mail('avulsa'))).toMatchObject({ status: 'active', name: 'Nome avulsa' });
    await rpc('avulsa', 'answer_institution', { p_id: escola, p_accept: false });
    expect(await person(mail('avulsa'))).toBeUndefined();
  });

  it('turma da instituição só recebe gente dela', async () => {
    await enter('prof');
    await enter('maior');
    const turma = await rpc('prof', 'create_class', { p_name: 'Turma A', p_institution: escola });
    await expect(rpc('prof', 'create_class', { p_name: 'Avulsa', p_institution: null })).rejects.toThrow('not_teacher');
    const { code } = await rpc('prof', 'class_detail', { p_class: turma });
    expect(await rpc('avulsa', 'join_with_code', { p_code: code })).toEqual({ kind: 'outside', name: 'Escola X' });
    expect((await rpc('maior', 'join_with_code', { p_code: code })).kind).toBe('class');
    expect(await rpc('maior', 'my_classes')).toMatchObject([{ name: 'Turma A', institution: 'Escola X' }]);
  });

  it('passar a turma adiante, e professor com turma não sai antes disso', async () => {
    await enter('prof2');
    const [turma] = (await rpc('diretora', 'institution_detail', { p_id: escola })).classes;
    expect(turma).toMatchObject({ teacher: 'Nome prof', students: 1 });
    await expect(rpc('diretora', 'remove_person', { p_id: escola, p_email: mail('prof') })).rejects.toThrow('has_classes');
    expect((await add('diretora', [{ email: mail('prof'), role: 'student' }])).refused[0].reason).toBe('has_classes');
    const move = (who: string, to: string) => rpc(who, 'transfer_class', { p_class: turma.id, p_to: ids.get(to) });
    await expect(move('prof', 'prof')).rejects.toThrow('not_admin');
    await expect(move('diretora', 'maior')).rejects.toThrow('not_teacher');
    await expect(move('diretora', 'avulsa')).rejects.toThrow('not_teacher');
    await move('diretora', 'prof2');
    await expect(rpc('prof', 'renew_class_code', { p_class: turma.id })).rejects.toThrow('not_teacher');
    await rpc('diretora', 'remove_person', { p_id: escola, p_email: mail('prof') });
    expect((await rpc('prof', 'my_profile')).canTeach).toBe(false);
    // Tirar o aluno da instituição tira também da turma.
    await rpc('diretora', 'remove_person', { p_id: escola, p_email: mail('maior') });
    expect(await rpc('maior', 'my_classes')).toEqual([]);
    // Conta do professor apagada: a turma fica com quem cuida da instituição.
    await rpc('prof2', 'delete_my_account');
    expect((await rpc('diretora', 'my_classes')).map((c: any) => c.name)).toEqual(['Turma A']);
    await expect(rpc('diretora', 'answer_institution', { p_id: escola, p_accept: false })).rejects.toThrow('last_admin');
  });

  it('convite tirado antes do uso deixa de valer, junto com o do responsável', async () => {
    await add('diretora', [{ email: mail('sumiu'), role: 'student', guardian: mail('pai-sumiu') }]);
    await rpc('diretora', 'remove_person', { p_id: escola, p_email: mail('sumiu') });
    expect((await db.query("select email from private.invites where email like '%sumiu%'")).rows).toEqual([]);
  });
});

describe('responsável', () => {
  it('conta do aluno não faz nada até o responsável autorizar', async () => {
    await signUp('menor');
    expect(await rpc('menor', 'my_invite')).toEqual({ guardian: mail('mae'), institutions: ['Escola X'] });
    expect(await accept('menor', true)).toMatchObject({ state: 'guardian_pending', guardian: mail('mae'), adultDeclaredAt: null });
    for (const [name, args] of Object.entries({
      list_projects: {}, my_classes: {}, my_trash: {}, join_with_code: { p_code: 'X' }, export_my_data: {},
      share_project: { p_id: 'a', p_team: true, p_view: null },
    })) await expect(rpc('menor', name, args), name).rejects.toThrow('guardian_pending');
    await expect(put('menor', 'a', 0)).rejects.toThrow('row-level security');
    expect(await person(mail('menor'))).toMatchObject({ status: 'waiting', guardian: mail('mae') });
    await expect(consent('avulsa', 'menor')).rejects.toThrow('not_guardian');
    await expect(consent('menor', 'menor')).rejects.toThrow('guardian_pending');

    await enter('mae');
    expect(await rpc('mae', 'my_wards')).toMatchObject([{ name: 'Nome menor', status: 'waiting', institutions: ['Escola X'] }]);
    await consent('mae', 'menor');
    expect(await put('menor', 'a', 0)).toBe(1);
    expect((await rpc('menor', 'my_profile')).state).toBe('ok');
  });

  it('menor não cria link público e não autoriza outra pessoa', async () => {
    await expect(rpc('menor', 'share_project', { p_id: 'a', p_team: null, p_view: true })).rejects.toThrow('minor_no_link');
    await add('diretora', [{ email: mail('irmao'), role: 'student', guardian: mail('menor') }]);
    await enter('irmao', false);
    await expect(consent('menor', 'irmao')).rejects.toThrow('not_guardian');
    expect(await rpc('menor', 'my_wards')).toEqual([]);
  });

  it('a escola não troca o responsável depois, nem põe um em conta de adulto', async () => {
    const refused = async (email: string, guardian: string) =>
      (await add('diretora', [{ email, role: 'student', guardian }])).refused[0]?.reason;
    expect(await refused(mail('menor'), mail('golpe'))).toBe('guardian_locked');
    expect(await refused(mail('avulsa'), mail('golpe'))).toBe('guardian_locked');
    // Errou o e-mail e ninguém autorizou ainda: pode corrigir.
    expect(await refused(mail('irmao'), mail('mae'))).toBeUndefined();
    expect((await rpc('mae', 'my_wards')).map((w: any) => w.name)).toEqual(['Nome irmao', 'Nome menor']);
    // Outra instituição não apaga o vínculo nem vê o e-mail do responsável.
    const outra = (await db.query("select private.create_institution('Outra', 'avulsa@x.test') as id")).rows[0].id;
    await rpc('avulsa', 'answer_institution', { p_id: outra, p_accept: true });
    await add('avulsa', [{ email: mail('menor'), role: 'student' }], outra);
    const seen = (await rpc('avulsa', 'institution_detail', { p_id: outra })).people.find((p: any) => p.email === mail('menor'));
    expect(seen).toMatchObject({ guardian: null, name: null, status: 'invited' });
    expect((await rpc('menor', 'my_profile')).guardian).toBe(mail('mae'));
  });

  it('o responsável vê, pausa, libera aos 17 e apaga', async () => {
    const ward = { p_user: ids.get('menor') };
    expect(await rpc('mae', 'ward_data', ward)).toMatchObject({ projectIds: ['a'], guardianConsent: { revokedAt: null } });
    expect((await rpc('mae', 'ward_project', { ...ward, p_id: 'a' })).projectId).toBe('a');
    for (const name of ['ward_data', 'delete_ward', 'release_ward']) {
      await expect(rpc('avulsa', name, ward), name).rejects.toThrow('not_guardian');
    }
    await consent('mae', 'menor', false);
    await expect(rpc('menor', 'list_projects')).rejects.toThrow('guardian_pending');
    expect((await sql('menor', 'select * from public.projects')).rows).toEqual([]);
    await consent('mae', 'menor');
    await rpc('mae', 'release_ward', ward);
    await expect(rpc('menor', 'list_projects')).rejects.toThrow('no_profile');
    await expect(accept('menor', false)).rejects.toThrow('adult_required');
    await accept('menor');
    expect(await rpc('menor', 'list_projects')).toHaveLength(1);
    await consent('mae', 'irmao');
    await rpc('mae', 'delete_ward', { p_user: ids.get('irmao') });
    expect((await db.query("select 1 from auth.users where email = 'irmao@x.test'")).rows).toEqual([]);
  });

  it('responsável sem conta: o aluno volta a esperar', async () => {
    await add('diretora', [{ email: mail('neto'), role: 'student', guardian: mail('avo') }]);
    await enter('neto', false);
    await enter('avo');
    await consent('avo', 'neto');
    expect(await rpc('neto', 'list_projects')).toEqual([]);
    await rpc('avo', 'delete_my_account');
    await expect(rpc('neto', 'list_projects')).rejects.toThrow('guardian_pending');
  });
});

describe('lixeira e versões', () => {
  const age = (minutes: number) =>
    db.query(`update public.projects set updated_at = now() - interval '${minutes} minutes' where project_id = 'v'`);

  it('guarda uma versão por meia hora, e sempre que o projeto encolhe muito', async () => {
    // A gravação refaz updated_at; para envelhecer é preciso desligar os gatilhos.
    const quiet = async (task: () => Promise<unknown>) => {
      await db.exec('alter table public.projects disable trigger user');
      await task();
      await db.exec('alter table public.projects enable trigger user');
    };
    const list = () => rpc('avulsa', 'project_versions', { p_id: 'v' });
    await put('avulsa', 'v', 0, { n: 'a'.repeat(1000) });
    await put('avulsa', 'v', 1, { n: 'b'.repeat(1000) });
    await put('avulsa', 'v', 2, { n: 'c'.repeat(1000) });
    expect(await list()).toHaveLength(1);
    await put('avulsa', 'v', 3, {});
    const [latest] = await list();
    expect(await list()).toHaveLength(2);
    expect(latest.by).toBe('Nome avulsa');
    expect((await rpc('avulsa', 'history_doc', { p_id: latest.id })).n).toBe('c'.repeat(1000));
    await put('avulsa', 'v', 4, { n: 1 });
    expect(await list()).toHaveLength(2);
    await quiet(() => age(-40));
    await put('avulsa', 'v', 5, { n: 2 });
    expect(await list()).toHaveLength(3);
    // Colega vê as versões; estranho não.
    const { teamCode } = await rpc('avulsa', 'share_project', { p_id: 'v', p_team: true, p_view: null });
    expect(await rpc('menor', 'history_doc', { p_id: latest.id })).toBeNull();
    await rpc('menor', 'join_with_code', { p_code: teamCode });
    expect(await rpc('menor', 'project_versions', { p_id: 'v' })).toHaveLength(3);
    expect(await rpc('mae', 'project_versions', { p_id: 'v' })).toEqual([]);
  });

  it('excluir manda para a lixeira do dono por 30 dias', async () => {
    await rpc('avulsa', 'delete_project', { p_id: 'v', p_expected_rev: 6 });
    const [item] = await rpc('avulsa', 'my_trash');
    expect(item.name).toBe('Projeto v');
    expect(await rpc('avulsa', 'project_versions', { p_id: 'v' })).toEqual([]);
    expect(await rpc('menor', 'my_trash')).toEqual([]);
    expect(await rpc('menor', 'history_doc', { p_id: item.id })).toBeNull();
    await rpc('menor', 'empty_trash', { p_id: item.id });
    expect((await rpc('avulsa', 'history_doc', { p_id: item.id })).n).toBe(2);
    await db.query("update private.project_history set trashed_at = now() - interval '31 days'");
    expect(await rpc('avulsa', 'my_trash')).toEqual([]);
    await put('avulsa', 'w', 0);
    await rpc('avulsa', 'delete_project', { p_id: 'w', p_expected_rev: 1 });
    expect((await db.query('select project_id from private.project_history')).rows).toEqual([{ project_id: 'w' }]);
    await rpc('avulsa', 'empty_trash', { p_id: null });
    expect(await rpc('avulsa', 'my_trash')).toEqual([]);
  });

  it('apagar a conta não deixa nada na lixeira', async () => {
    await put('avulsa', 'x', 0);
    await put('avulsa', 'x', 1, { n: 1 });
    await put('avulsa', 'y', 0);
    await rpc('avulsa', 'delete_project', { p_id: 'y', p_expected_rev: 1 });
    await rpc('avulsa', 'delete_my_account');
    expect((await db.query('select project_id from private.project_history where project_id in (\'x\', \'y\')')).rows).toEqual([]);
  });
});
