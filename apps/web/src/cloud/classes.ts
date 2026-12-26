import { RemoteError } from './syncEngine.js';
import { cloud } from './useCloudStore.js';

export type SubmissionStatus = 'sent' | 'returned' | 'approved';

export interface ClassSummary {
  id: string;
  name: string;
  teaching: boolean;
  teacher: string;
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
  kind: 'class' | 'project' | 'own' | 'full' | 'blocked' | 'none';
  id?: string;
  name?: string;
}

const call = async <T>(name: string, args?: Record<string, unknown>) => (await cloud()).call<T>(name, args);

export const classes = {
  list: () => call<ClassSummary[]>('my_classes'),
  detail: (id: string) => call<ClassDetail>('class_detail', { p_class: id }),
  create: (name: string) => call<string>('create_class', { p_name: name }),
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

const MESSAGES: Record<string, string> = {
  not_teacher: 'Só o professor da turma pode fazer isso.',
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
