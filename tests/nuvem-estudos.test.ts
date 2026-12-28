import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, expect, it } from 'vitest';
// @ts-expect-error script em JS puro
import { callRpc, createDatabase } from '../scripts/nuvem-ensaio.mjs';

const people = { prof: randomUUID(), outroprof: randomUUID(), ana: randomUUID(), beto: randomUUID(), dona: randomUUID() };
type Person = keyof typeof people;
let db: any;
let turma = '';
const rpc = (who: Person | null, name: string, args = {}) => callRpc(db, who ? 'authenticated' : 'anon', who && people[who], name, args);
const device = randomUUID();
const save = (who: Person, p: object, batch = randomUUID()) => rpc(who, 'save_study', { p: { device, batch, ...p } });

beforeAll(async () => {
  db = await createDatabase();
  for (const [name, id] of Object.entries(people)) {
    await db.query('insert into auth.users values ($1, $2)', [id, `${name}@x.test`]);
    await db.query('insert into private.invites (email, teacher) values ($1, $2)', [`${name}@x.test`, /prof/.test(name)]);
    await rpc(name as Person, 'accept_terms', { p_terms_version: '7', p_adult: true, p_name: name });
  }
  await db.query("insert into private.site_admins (email) values ('dona@x.test')");
  turma = await rpc('prof', 'create_class', { p_name: 'Turma A', p_institution: null });
  const { code } = await rpc('prof', 'class_detail', { p_class: turma });
  await rpc('ana', 'join_with_code', { p_code: code });
}, 30_000);
afterAll(() => db.close());

it('soma as respostas e não conta duas vezes o envio repetido', async () => {
  const batch = randomUUID();
  const answers = [{ subject: 'redes', level: 1, hits: 3, total: 4 }];
  await save('ana', { answers }, batch);
  await save('ana', { answers }, batch);
  const study = await save('ana', { answers: [{ subject: 'redes', level: 1, hits: 1, total: 2 }], done: [{ kind: 'aula', item: 'redes:0' }] });
  expect(study.answers).toEqual([{ subject: 'redes', level: 1, hits: 4, total: 6 }]);
  expect(study.days).toHaveLength(1);
  expect(study.done).toHaveLength(1);
});

it('recusa dado inventado e tamanho exagerado', async () => {
  await expect(save('ana', { done: [{ kind: 'outra', item: 'x' }] })).rejects.toThrow('check');
  await expect(save('ana', { done: [{ kind: 'aula', item: '<script>' }] })).rejects.toThrow('check');
  await expect(save('ana', { exams: [{ id: randomUUID(), kind: 'livre', hits: 9, total: 5, seconds: 1 }] })).rejects.toThrow('check');
  await expect(save('ana', { lixo: 'x'.repeat(200_001) })).rejects.toThrow('too_many');
  expect((await save('ana', { answers: [{ subject: 'redes', level: 1, hits: 9, total: 2 }] })).answers[0].total).toBe(6);
});

it('certificado só sai com o requisito cumprido, um por trilha, e é conferido pelo código', async () => {
  await expect(rpc('ana', 'issue_certificate', { p_track: 'materia:redes' })).rejects.toThrow('not_earned');
  await expect(rpc('ana', 'issue_certificate', { p_track: 'qualquer' })).rejects.toThrow('not_earned');
  await save('ana', { exams: [{ id: randomUUID(), kind: 'materia', subject: 'redes', hits: 7, total: 10, seconds: 300 }] });
  await expect(rpc('ana', 'issue_certificate', { p_track: 'materia:redes' })).rejects.toThrow('not_earned');
  await save('ana', { done: Array.from({ length: 8 }, (_, i) => ({ kind: 'aula', item: `redes:${i + 1}` })) });
  await expect(rpc('ana', 'issue_certificate', { p_track: 'materia:redes' })).rejects.toThrow('not_earned');
  await save('ana', { done: [{ kind: 'aula', item: 'redes:9' }] });
  const cert = await rpc('ana', 'issue_certificate', { p_track: 'materia:redes' });
  expect(cert).toMatchObject({ name: 'ana', track: 'materia:redes', code: expect.stringMatching(/^[A-Z2-9]{10}$/) });
  expect((await rpc('ana', 'issue_certificate', { p_track: 'materia:redes' })).code).toBe(cert.code);
  expect(await rpc('beto', 'check_certificate', { p_code: `${cert.code.slice(0, 5)}-${cert.code.slice(5)}`.toLowerCase() })).toEqual(cert);
  expect(await rpc('beto', 'check_certificate', { p_code: 'AAAAAAAAAA' })).toBeNull();
  await save('ana', { done: Array.from({ length: 25 }, (_, i) => ({ kind: 'projeto', item: `p${i}` })) });
  expect((await rpc('ana', 'issue_certificate', { p_track: 'projetos-25' })).track).toBe('projetos-25');
  await expect(rpc('ana', 'issue_certificate', { p_track: 'projetos-60' })).rejects.toThrow('not_earned');
});

it('professor vê só a própria turma; aluno não vê ninguém; sem conta nada abre', async () => {
  expect((await rpc('prof', 'study_classes')).map((c: any) => c.name)).toEqual(['Turma A']);
  expect(await rpc('prof', 'class_study', { p_class: turma })).toMatchObject([{ name: 'ana', hits: 4, total: 6, exams: 1, examScore: 70, certificates: 2 }]);
  expect((await rpc('prof', 'student_study', { p_class: turma, p_user: people.ana })).name).toBe('ana');
  await expect(rpc('prof', 'student_study', { p_class: turma, p_user: people.beto })).rejects.toThrow('not_teacher');
  expect(await rpc('outroprof', 'study_classes')).toEqual([]);
  for (const who of ['outroprof', 'ana', 'beto'] as const) {
    await expect(rpc(who, 'class_study', { p_class: turma })).rejects.toThrow('not_teacher');
    await expect(rpc(who, 'student_study', { p_class: turma, p_user: people.ana })).rejects.toThrow('not_teacher');
    await expect(rpc(who, 'admin_study')).rejects.toThrow('not_admin');
    await expect(rpc(who, 'admin_person_study', { p_user: people.ana })).rejects.toThrow('not_admin');
  }
  for (const [name, args] of [['my_study', {}], ['save_study', { p: {} }], ['study_classes', {}], ['admin_study', {}], ['check_certificate', { p_code: 'A' }]] as const)
    await expect(rpc(null, name, args)).rejects.toThrow('permission denied');
});

it('a administração vê todas as turmas e pessoas, pode criar turma, e a consulta fica registrada', async () => {
  expect((await rpc('dona', 'study_classes')).map((c: any) => [c.name, c.mine])).toEqual([['Turma A', false]]);
  expect(await rpc('dona', 'class_study', { p_class: turma })).toHaveLength(1);
  expect(await rpc('dona', 'admin_study')).toHaveLength(5);
  expect((await rpc('dona', 'admin_person_study', { p_user: people.ana })).exams).toHaveLength(1);
  expect((await rpc('dona', 'admin_overview', { p_days: 7 })).log[0]).toMatchObject({ action: 'study', target: 'ana@x.test' });
  expect((await rpc('dona', 'my_profile')).canTeach).toBe(true);
  expect(await rpc('dona', 'create_class', { p_name: 'Turma da dona', p_institution: null })).toBeTruthy();
});

it('cofre: a mudança mais nova vence, tem limite, e só a própria pessoa lê', async () => {
  const now = Date.now();
  await rpc('ana', 'save_vault', { p: { course: [now - 5000, 'si'], 'note:redes:1': [now - 5000, 'minha anotação'] } });
  await rpc('ana', 'save_vault', { p: { course: [now - 9000, 'cc'], 'card:q:redes:3': [now, [1, '2027-01-08']] } });
  expect(await rpc('ana', 'my_vault')).toEqual({ course: [now - 5000, 'si'], 'note:redes:1': [now - 5000, 'minha anotação'], 'card:q:redes:3': [now, [1, '2027-01-08']] });
  // Relógio adiantado não trava a chave para sempre
  await rpc('beto', 'save_vault', { p: { course: [now + 9e9, 'cc'] } });
  expect((await rpc('beto', 'my_vault')).course[0]).toBeLessThan(Date.now() + 120_000);
  await expect(rpc('ana', 'save_vault', { p: { '<x>': [now, 1] } })).rejects.toThrow('check');
  await expect(rpc('ana', 'save_vault', { p: { 'note:a': [now, 'x'.repeat(20_001)] } })).rejects.toThrow('check');
  await expect(rpc('ana', 'save_vault', { p: Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`note:${i}`, [now, 'x'.repeat(16_000)]])) })).rejects.toThrow('too_many');
  for (const [name, args] of [['my_vault', {}], ['save_vault', { p: {} }]] as const) await expect(rpc(null, name, args)).rejects.toThrow('permission denied');
  // Nem o professor nem a administração recebem as anotações
  for (const seen of [await rpc('prof', 'student_study', { p_class: turma, p_user: people.ana }), await rpc('dona', 'admin_person_study', { p_user: people.ana }), await rpc('dona', 'admin_study')]) expect(JSON.stringify(seen)).not.toContain('minha anotação');
  expect((await rpc('ana', 'export_my_data')).studyNotes['note:redes:1'][1]).toBe('minha anotação');
});

it('o estudo sai na exportação e some com a conta', async () => {
  expect((await rpc('ana', 'export_my_data')).study.certificates).toHaveLength(2);
  await rpc('ana', 'record_use', { p_visitor: randomUUID(), p_area: 'estudos', p_device: 'computador' });
  await rpc('ana', 'delete_my_account');
  for (const t of ['study_days', 'study_done', 'study_exams', 'study_batches', 'certificates', 'study_vault'])
    expect((await db.query(`select count(*)::int as n from private.${t} where user_id = $1`, [people.ana])).rows[0].n).toBe(0);
});
