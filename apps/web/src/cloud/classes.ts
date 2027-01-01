import { RemoteError } from './syncEngine.js';
import { cloud } from './useCloudStore.js';

export type SubmissionStatus = 'sent' | 'returned' | 'approved';

export interface ClassSummary {
  id: string;
  name: string;
  teaching: boolean;
  teacher: string;
  institution: string | null;
}

export interface Submission {
  userId: string;
  status: SubmissionStatus;
  feedback: string;
  submittedAt: string;
}

export interface Activity {
  id: string;
  title: string;
  instructions: string;
  dueAt: string | null;
  hasTemplate: boolean;
  /** O professor recebe as de todos; o aluno, só a própria. */
  submissions: Submission[];
}

export interface ClassDetail {
  id: string;
  name: string;
  teaching: boolean;
  code: string | null;
  students: Array<{ id: string; name: string }>;
  activities: Activity[];
}

export interface Sharing {
  teamCode: string | null;
  viewToken: string | null;
  members: Array<{ id: string; name: string }>;
}

export interface JoinResult {
  kind: 'class' | 'project' | 'own' | 'full' | 'blocked' | 'outside' | 'none';
  id?: string;
  name?: string;
}

const call = async <T>(name: string, args?: Record<string, unknown>) => (await cloud()).call<T>(name, args);

export const classes = {
  list: () => call<ClassSummary[]>('my_classes'),
  detail: (id: string) => call<ClassDetail>('class_detail', { p_class: id }),
  create: (name: string, institution: string | null) => call<string>('create_class', { p_name: name, p_institution: institution }),
  renewCode: (id: string) => call<string>('renew_class_code', { p_class: id }),
  remove: (id: string) => call<null>('delete_class', { p_class: id }),
  leave: (id: string, userId: string) => call<null>('leave_class', { p_class: id, p_user: userId }),
  saveActivity: (classId: string, a: { id: string | null; title: string; instructions: string; dueAt: string | null; template: unknown }) =>
    call<string>('save_activity', {
      p_class: classId,
      p_id: a.id,
      p_title: a.title,
      p_instructions: a.instructions,
      p_due: a.dueAt,
      p_template: a.template,
    }),
  removeActivity: (classId: string, id: string) => call<null>('delete_activity', { p_class: classId, p_id: id }),
  template: (id: string) => call<unknown>('activity_template', { p_id: id }),
  submit: (id: string, doc: unknown) => call<null>('submit_activity', { p_id: id, p_doc: doc }),
  submission: (id: string, userId: string) => call<unknown>('get_submission', { p_id: id, p_user: userId }),
  review: (id: string, s: Submission, status: 'returned' | 'approved', feedback: string) =>
    call<boolean>('review_submission', {
      p_id: id,
      p_user: s.userId,
      p_submitted_at: s.submittedAt,
      p_status: status,
      p_feedback: feedback,
    }),
  join: (code: string) => call<JoinResult>('join_with_code', { p_code: code }),
};

export const sharing = {
  /** null deixa como está; true liga ou sorteia outro; false desliga. */
  set: (projectId: string, change: { team?: boolean; view?: boolean } = {}) =>
    call<Sharing>('share_project', { p_id: projectId, p_team: change.team ?? null, p_view: change.view ?? null }),
  removeMember: (projectId: string, userId: string) => call<null>('remove_teammate', { p_id: projectId, p_user: userId }),
};

export type Role = 'admin' | 'teacher' | 'student';
export interface InstitutionPerson {
  email: string;
  role: Role;
  /** Só depois que a pessoa entrou e aceitou. */
  userId: string | null;
  name: string | null;
  guardian: string | null;
  status: 'invited' | 'waiting' | 'active';
}
export interface Institution {
  id: string;
  name: string;
  people: InstitutionPerson[];
  classes: Array<{ id: string; name: string; teacherId: string; teacher: string; students: number }>;
}
export interface NewPerson {
  email: string;
  role: Role;
  guardian: string | null;
}
export interface AddResult {
  added: number;
  refused: Array<{ email: string; reason: string }>;
}

export const institutions = {
  detail: (id: string) => call<Institution>('institution_detail', { p_id: id }),
  answer: (id: string, accept: boolean) => call<null>('answer_institution', { p_id: id, p_accept: accept }),
  add: (id: string, people: NewPerson[]) => call<AddResult>('add_people', { p_id: id, p_people: people }),
  remove: (id: string, email: string) => call<null>('remove_person', { p_id: id, p_email: email }),
  transfer: (classId: string, to: string) => call<null>('transfer_class', { p_class: classId, p_to: to }),
};

/** Uma pessoa por linha: "email" ou "email; email do responsável" (vírgula e tabulação também valem). */
export function parsePeople(text: string, role: Role): NewPerson[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.split(/[;,\t]/).map((part) => part.trim().toLowerCase()))
    .filter(([email]) => email)
    .map(([email, guardian]) => ({ email, role, guardian: guardian || null }));
}

export interface Ward {
  id: string;
  name: string;
  email: string;
  status: 'waiting' | 'active' | 'paused';
  institutions: string[];
}
export const wards = {
  list: () => call<Ward[]>('my_wards'),
  answer: (id: string, allow: boolean) => call<null>('answer_ward', { p_user: id, p_allow: allow }),
  release: (id: string) => call<null>('release_ward', { p_user: id }),
  remove: (id: string) => call<null>('delete_ward', { p_user: id }),
  data: async (id: string) => {
    const { projectIds, ...rest } = await call<{ projectIds: string[] }>('ward_data', { p_user: id });
    const projects = [];
    for (const projectId of projectIds) projects.push(await call<unknown>('ward_project', { p_user: id, p_id: projectId }));
    return { exportedAt: new Date().toISOString(), ...rest, projects };
  },
};

export interface HistoryEntry {
  id: string;
  name: string;
}
export const history = {
  versions: (projectId: string) => call<Array<HistoryEntry & { savedAt: string; by: string | null }>>('project_versions', { p_id: projectId }),
  trash: () => call<Array<HistoryEntry & { trashedAt: string }>>('my_trash'),
  doc: (id: string) => call<unknown>('history_doc', { p_id: id }),
  /** null esvazia tudo. */
  erase: (id: string | null) => call<null>('empty_trash', { p_id: id }),
};

const MESSAGES: Record<string, string> = {
  not_teacher: 'Só um professor pode fazer isso.',
  not_admin: 'Só quem cuida da instituição pode fazer isso.',
  not_guardian: 'Esta conta não depende mais de você.',
  guardian_pending: 'Falta a autorização do responsável.',
  minor_no_link: 'Conta com responsável não cria link público. Use o código da equipe.',
  has_classes: 'Esta pessoa ainda tem turmas na instituição. Passe as turmas para outro professor antes.',
  last_admin: 'Você é a única pessoa que cuida desta instituição. Convide outra antes de sair.',
  yourself: 'Peça a outra pessoa que cuida da instituição para tirar você.',
  no_duel: 'Esta sala não existe mais.',
  no_race: 'Esta sala não existe mais.',
  track_changed: 'A pista da sala mudou enquanto o robô corria. Corra de novo.',
  bad_run: 'Esta corrida não pôde ser enviada. Recarregue a página e tente de novo.',
  no_challenge: 'Este desafio não existe mais.',
  challenge_closed: 'O prazo deste desafio terminou.',
  bad_due: 'Escolha um prazo entre cinco minutos e 120 dias.',
  too_many_challenges: 'O limite é de 100 desafios. Exclua um antigo para lançar outro.',
  bad_robot: 'O programa do robô é grande demais para o duelo.',
  not_in_class: 'Você não está mais nesta turma.',
  not_owner: 'Só quem criou o projeto pode compartilhar.',
  too_many: 'O limite de turmas ou de atividades foi atingido.',
  bad_name: 'O nome precisa ter de 2 a 60 letras.',
  already_approved: 'Esta entrega já foi aprovada e não pode mais ser trocada.',
  project_too_large: 'O projeto passa de 5 MB. Peças STL grandes costumam ser a causa.',
  account_full: 'O limite de espaço da conta foi atingido.',
};

export function cloudErrorText(err: unknown): string {
  if (err instanceof RemoteError) {
    if (err.kind === 'offline') return 'Sem conexão com a nuvem. Tente de novo em instantes.';
    if (err.kind === 'auth') return 'Sua entrada venceu. Entre de novo.';
    return MESSAGES[err.message] ?? 'A nuvem não respondeu como esperado. Tente de novo.';
  }
  return err instanceof Error ? err.message : String(err);
}

/** ABCD2345 → ABCD-2345, mais fácil de ditar. */
export const showCode = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`;
