import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  classes,
  cloudErrorText,
  showCode,
  type Activity,
  type ClassDetail,
  type ClassSummary,
  type Submission,
} from '../cloud/classes.js';
import { useClassView } from '../cloud/useClassView.js';
import { useCloudStore } from '../cloud/useCloudStore.js';
import { projectRepository, useProjectStore } from '../project/useProjectStore.js';
import { ConfirmButton } from './ConfirmButton.js';
import { InstitutionArea } from './InstitutionArea.js';
import { JoinForm } from './JoinForm.js';

const PLAIN = 'min-h-9 px-3 rounded bg-raised hover:bg-raised/70 disabled:opacity-60';
const PRIMARY = 'min-h-9 px-4 rounded bg-accent-solid text-white font-medium disabled:opacity-60';
const FIELD = 'w-full px-2.5 rounded bg-input border border-line text-[13px]';
const STATUS: Record<Submission['status'], string> = {
  sent: 'Aguardando correção',
  returned: 'Devolvida para ajustar',
  approved: 'Aprovada',
};
const when = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const date = (iso: string) => when.format(new Date(iso));
const isLate = (a: Activity, s: Submission) => a.dueAt !== null && Date.parse(s.submittedAt) > Date.parse(a.dueAt);

/** Executa, mostra o erro em português e recarrega. */
export type Act = (task: () => Promise<unknown>) => Promise<boolean>;

function ProjectSelect({ value, onChange, empty }: { value: string; onChange: (id: string) => void; empty: string }) {
  const projects = useProjectStore((s) => s.projects);
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={`${FIELD} h-9`}>
      <option value="">{empty}</option>
      {projects.map((p) => (
        <option key={p.projectId} value={p.projectId}>
          {p.name}
        </option>
      ))}
    </select>
  );
}

const readDoc = async (projectId: string) => {
  await useProjectStore.getState().flush();
  const doc = await projectRepository().get(projectId);
  if (!doc) throw new Error('Projeto não encontrado neste computador.');
  return doc;
};

function ActivityForm({ classId, activity, act, onDone }: { classId: string; activity: Activity | null; act: Act; onDone: () => void }) {
  const [title, setTitle] = useState(activity?.title ?? '');
  const [instructions, setInstructions] = useState(activity?.instructions ?? '');
  // datetime-local trabalha no fuso do computador
  const [due, setDue] = useState(() => {
    if (!activity?.dueAt) return '';
    const d = new Date(activity.dueAt);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  });
  const [from, setFrom] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await act(async () =>
      classes.saveActivity(classId, {
        id: activity?.id ?? null,
        title,
        instructions,
        dueAt: due ? new Date(due).toISOString() : null,
        template: from ? await readDoc(from) : null,
      }),
    );
    if (ok) onDone();
  };
  return (
    <form onSubmit={(e) => void submit(e)} className="p-4 rounded-md bg-panel space-y-3" data-testid="activity-form">
      <label className="block space-y-1">
        <span>Título</span>
        <input required minLength={2} maxLength={60} value={title} onChange={(e) => setTitle(e.target.value)} className={`${FIELD} h-9`} />
      </label>
      <label className="block space-y-1">
        <span>O que o aluno deve fazer</span>
        <textarea rows={4} maxLength={4000} value={instructions} onChange={(e) => setInstructions(e.target.value)} className={`${FIELD} py-2`} />
      </label>
      <label className="block space-y-1">
        <span>Prazo (opcional)</span>
        <input type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} className={`${FIELD} h-9`} />
      </label>
      {!activity && (
        <label className="block space-y-1">
          <span>Projeto de partida (opcional)</span>
          <ProjectSelect value={from} onChange={setFrom} empty="Nenhum: o aluno escolhe o projeto" />
          <span className="block text-ink-2">Cada aluno começa com uma cópia dele.</span>
        </label>
      )}
      <div className="flex gap-2">
        <button type="submit" className={PRIMARY}>
          {activity ? 'Salvar' : 'Passar atividade'}
        </button>
        <button type="button" onClick={onDone} className={PLAIN}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

function Review({ activity, submission, student, act }: { activity: Activity; submission: Submission; student: string; act: Act }) {
  const [feedback, setFeedback] = useState(submission.feedback);
  const review = (status: 'returned' | 'approved') =>
    act(async () => {
      if (!(await classes.review(activity.id, submission, status, feedback))) {
        throw new Error('O aluno enviou uma versão mais nova. Abra e confira antes de responder.');
      }
    });
  return (
    <div className="space-y-2">
      <button
        type="button"
        className={PLAIN}
        onClick={() =>
          void act(async () => {
            const doc = await classes.submission(activity.id, submission.userId);
            await useProjectStore.getState().viewProject(doc, `a entrega de ${student}`);
          })
        }
      >
        Abrir projeto
      </button>
      <label className="block space-y-1">
        <span>Comentário para {student}</span>
        <textarea rows={2} maxLength={4000} value={feedback} onChange={(e) => setFeedback(e.target.value)} className={`${FIELD} py-2`} />
      </label>
      <div className="flex gap-2">
        <button type="button" className={PLAIN} onClick={() => void review('returned')}>
          Devolver para ajustar
        </button>
        <button type="button" className={PRIMARY} onClick={() => void review('approved')}>
          Aprovar
        </button>
      </div>
    </div>
  );
}

function TeacherActivity({ detail, activity, act }: { detail: ClassDetail; activity: Activity; act: Act }) {
  const [editing, setEditing] = useState(false);
  const of = new Map(activity.submissions.map((s) => [s.userId, s]));
  const waiting = activity.submissions.filter((s) => s.status === 'sent').length;
  if (editing) return <ActivityForm classId={detail.id} activity={activity} act={act} onDone={() => setEditing(false)} />;
  return (
    <details className="rounded-md bg-panel">
      <summary className="p-4 cursor-pointer">
        <span className="font-medium">{activity.title}</span>
        <span className="block text-ink-2">
          {activity.submissions.length} de {detail.students.length} entregaram
          {waiting > 0 && ` · ${waiting} para corrigir`}
          {activity.dueAt && ` · prazo ${date(activity.dueAt)}`}
        </span>
      </summary>
      <div className="px-4 pb-4 space-y-3">
        {activity.instructions && <p className="whitespace-pre-wrap text-ink-2">{activity.instructions}</p>}
        <ul className="divide-y divide-line">
          {detail.students.map((student) => {
            const s = of.get(student.id);
            if (!s) {
              return (
                <li key={student.id} className="py-2 flex gap-3">
                  <span className="flex-1">{student.name}</span>
                  <span className="text-ink-2">Não entregou</span>
                </li>
              );
            }
            return (
              <li key={student.id} className="py-2">
                <details>
                  <summary className="cursor-pointer">
                    {student.name}
                    <span className="text-ink-2">
                      {' '}
                      · {STATUS[s.status]} · {date(s.submittedAt)}
                    </span>
                    {isLate(activity, s) && <span className="text-warn-ink"> · atrasada</span>}
                  </summary>
                  <div className="pt-2">
                    <Review key={s.submittedAt} activity={activity} submission={s} student={student.name} act={act} />
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={PLAIN} onClick={() => setEditing(true)}>
            Editar atividade
          </button>
          <ConfirmButton
            label="Excluir atividade"
            confirm="Excluir com as entregas"
            onConfirm={() => void act(() => classes.removeActivity(detail.id, activity.id))}
          />
        </div>
      </div>
    </details>
  );
}

function StudentActivity({ activity, act }: { activity: Activity; act: Act }) {
  const [projectId, setProjectId] = useState('');
  const mine = activity.submissions.at(0);
  return (
    <article className="p-4 rounded-md bg-panel space-y-3">
      <div>
        <h3 className="font-medium">{activity.title}</h3>
        <p className="text-ink-2">
          {mine ? `${STATUS[mine.status]} · enviada em ${date(mine.submittedAt)}` : 'Ainda não entregue'}
          {activity.dueAt && ` · prazo ${date(activity.dueAt)}`}
        </p>
      </div>
      {activity.instructions && <p className="whitespace-pre-wrap">{activity.instructions}</p>}
      {mine?.feedback && (
        <p className="whitespace-pre-wrap border-l-2 border-accent pl-3">
          <span className="block text-ink-2">Comentário do professor</span>
          {mine.feedback}
        </p>
      )}
      {mine?.status !== 'approved' && (
        <div className="flex flex-wrap items-center gap-2">
          {activity.hasTemplate && (
            <button
              type="button"
              className={PLAIN}
              onClick={() =>
                void act(async () => {
                  const doc = await classes.template(activity.id);
                  await useProjectStore.getState().createFromDoc(doc, activity.title);
                })
              }
            >
              Começar pelo projeto do professor
            </button>
          )}
          <label className="flex items-center gap-2">
            <span className="shrink-0">Entregar</span>
            <ProjectSelect value={projectId} onChange={setProjectId} empty="Escolha o projeto" />
          </label>
          <button
            type="button"
            disabled={!projectId}
            className={PRIMARY}
            onClick={() => void act(async () => classes.submit(activity.id, await readDoc(projectId)))}
          >
            {mine ? 'Entregar de novo' : 'Entregar'}
          </button>
        </div>
      )}
    </article>
  );
}

function ClassPage({ detail, act, onBack }: { detail: ClassDetail; act: Act; onBack: () => void }) {
  const [adding, setAdding] = useState(false);
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Voltar às turmas" title="Voltar às turmas" onClick={onBack} className="w-9 h-9 rounded grid place-items-center hover:bg-raised">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <h2 className="text-[16px] font-medium">{detail.name}</h2>
      </div>

      {detail.teaching && detail.code && (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-ink-2">Código para os alunos</span>
          <output data-testid="class-code" className="text-[18px] tracking-widest tabular-nums">
            {showCode(detail.code)}
          </output>
          <button type="button" className={PLAIN} onClick={() => void act(() => classes.renewCode(detail.id))}>
            Trocar código
          </button>
        </div>
      )}

      <section aria-label="Atividades" className="space-y-3">
        {detail.teaching &&
          (adding ? (
            <ActivityForm classId={detail.id} activity={null} act={act} onDone={() => setAdding(false)} />
          ) : (
            <button type="button" className={PRIMARY} onClick={() => setAdding(true)}>
              Nova atividade
            </button>
          ))}
        {detail.activities.length === 0 && !adding && (
          <p className="text-ink-2">
            {detail.teaching ? 'Passe a primeira atividade para a turma.' : 'O professor ainda não passou atividades.'}
          </p>
        )}
        {detail.activities.map((a) =>
          detail.teaching ? (
            <TeacherActivity key={a.id} detail={detail} activity={a} act={act} />
          ) : (
            <StudentActivity key={a.id} activity={a} act={act} />
          ),
        )}
      </section>

      {detail.teaching ? (
        <section className="space-y-2">
          <h3 className="font-medium">Alunos ({detail.students.length})</h3>
          {detail.students.length === 0 && <p className="text-ink-2">Passe o código acima. Cada aluno entra com a própria conta.</p>}
          <ul className="divide-y divide-line">
            {detail.students.map((s) => (
              <li key={s.id} className="py-1.5 flex items-center gap-3">
                <span className="flex-1 truncate">{s.name}</span>
                <ConfirmButton
                  label="Tirar da turma"
                  confirm="Tirar e apagar as entregas"
                  onConfirm={() => void act(() => classes.leave(detail.id, s.id))}
                />
              </li>
            ))}
          </ul>
          <ConfirmButton
            label="Excluir turma"
            confirm="Excluir turma, atividades e entregas"
            onConfirm={() => void act(() => classes.remove(detail.id).then(onBack))}
          />
        </section>
      ) : (
        <LeaveClass classId={detail.id} act={act} onBack={onBack} />
      )}
    </div>
  );
}

function LeaveClass({ classId, act, onBack }: { classId: string; act: Act; onBack: () => void }) {
  const userId = useCloudStore((s) => s.userId);
  if (!userId) return null;
  return (
    <ConfirmButton
      label="Sair da turma"
      confirm="Sair e apagar minhas entregas"
      onConfirm={() => void act(() => classes.leave(classId, userId).then(onBack))}
    />
  );
}

export function ClassesArea() {
  const { classId, version, open } = useClassView();
  const canTeach = useCloudStore((s) => s.canTeach);
  const profile = useCloudStore((s) => s.profile);
  const teachesAt = (profile?.institutions ?? []).filter((i) => i.accepted && i.role !== 'student');
  /** Vazio é turma por conta própria. */
  const places = [...(profile && !profile.ownClasses ? [] : [{ id: '', name: 'Fora de instituição' }]), ...teachesAt];
  const [pickedPlace, setPlace] = useState<string | null>(null);
  const place = places.find((p) => p.id === pickedPlace)?.id ?? places.at(-1)?.id ?? '';
  const [list, setList] = useState<ClassSummary[] | null>(null);
  const [detail, setDetail] = useState<ClassDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    // Lido na hora: a ação que acabou de rodar pode ter aberto ou fechado a turma.
    const id = useClassView.getState().classId;
    try {
      if (id) {
        const next = await classes.detail(id);
        if (useClassView.getState().classId === id) setDetail(next);
      } else setList(await classes.list());
    } catch (err) {
      setError(cloudErrorText(err));
      if (id) useClassView.getState().open(null);
    }
  }, []);

  useEffect(() => {
    setDetail(null);
    void load();
  }, [load, classId, version]);

  const act: Act = async (task) => {
    if (busy) return false;
    setBusy(true);
    setError(null);
    try {
      await task();
      await load();
      return true;
    } catch (err) {
      setError(cloudErrorText(err));
      return false;
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-4 space-y-5 text-[13px]" aria-busy={busy} data-testid="classes-area">
      {error && (
        <p role="alert" className="text-warn-ink">
          {error}
        </p>
      )}
      {classId ? (
        detail ? (
          <ClassPage detail={detail} act={act} onBack={() => open(null)} />
        ) : (
          <p className="text-ink-2">Abrindo a turma…</p>
        )
      ) : (
        <>
          <InstitutionArea act={act} busy={busy} version={version} />
          <JoinForm />
          {canTeach && (
            <form
              className="flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void act(async () => {
                  const id = await classes.create(name, place || null);
                  setName('');
                  open(id);
                });
              }}
            >
              <input
                required
                minLength={2}
                maxLength={60}
                aria-label="Nome da turma"
                placeholder="Nome da nova turma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-9 w-52 px-2.5 rounded bg-input border border-line placeholder:text-ink-3"
              />
              {places.length > 1 && (
                <select aria-label="Instituição da turma" value={place} onChange={(e) => setPlace(e.target.value)} className="h-9 px-2.5 rounded bg-input border border-line">
                  {places.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              )}
              <button type="submit" disabled={busy} className={PLAIN}>
                Criar turma
              </button>
            </form>
          )}
          {list?.length === 0 && (
            <p className="text-ink-2">
              Você ainda não está em nenhuma turma. {canTeach ? 'Crie uma acima e passe o código aos alunos.' : 'Peça o código ao professor.'}
            </p>
          )}
          <ul className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {list?.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => open(c.id)} className="w-full p-4 rounded-md bg-panel hover:bg-raised text-left">
                  <span className="block font-medium">{c.name}</span>
                  <span className="text-ink-2">{c.teaching ? 'Você ensina' : `Com ${c.teacher}`}</span>
                  {c.institution && <span className="block text-ink-2">{c.institution}</span>}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
