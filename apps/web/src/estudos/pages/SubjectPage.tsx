import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Circle } from 'lucide-react';
import { AREAS, SUBJECT, SUBJECTS, isSubject } from '../bank/subjects.js';
import type { SubjectId } from '../bank/types.js';
import { PROBLEMS } from '../code/problems.js';
import { isDone, ofSubject, percent, sum } from '../data.js';
import { LEVELS, OF_SUBJECT, toCode } from '../exam.js';
import { loadCourse } from '../lessons/index.js';
import { OUTLINE } from '../lessons/outline.js';
import type { Course } from '../lessons/parse.js';
import { lessonsDone } from '../progress.js';
import { useStudyStore } from '../store.js';
import { Bar, CARD, PLAIN, PRIMARY, Title, go, useRoute } from '../ui.js';
import { DegreeSelect, SubjectGrid } from './Degree.js';
import { Inline, LessonPage } from './LessonPage.js';

const Back = ({ to, children }: { to: string; children: string }) => (
  <a href={to} className="inline-flex items-center gap-1.5 text-[14px] text-ink-2 hover:text-ink mb-3">
    <ArrowLeft className="w-4 h-4" />
    {children}
  </a>
);

function Overview({ id, course }: { id: SubjectId; course: Course | null }) {
  const study = useStudyStore((s) => s.study);
  const s = SUBJECT[id];
  const lessons = OUTLINE[id];
  const done = lessonsDone(study, id);
  const minutes = lessons.reduce((sum, l) => sum + l.minutes, 0);
  const all = ofSubject(study, id);
  const leads = SUBJECTS.filter((x) => x.needs.includes(id));
  const problems = PROBLEMS.filter((p) => p.subject === id);
  return (
    <>
      <Back to="#/materias">Matérias</Back>
      <Title lead={s.summary}>{s.name}</Title>
      <div className="grid lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-6 items-start">
        <div className="space-y-6 min-w-0">
          <div>
            <p className="mb-3 text-[15px] text-ink-2">
              {done} de {lessons.length} aulas terminadas. O curso todo leva cerca de {Math.max(1, Math.round(minutes / 60))} horas.
            </p>
            <ol className="rounded-lg bg-panel divide-y divide-line overflow-hidden">
              {lessons.map(({ id: n, title, minutes: m }, i) => (
                <li key={title}>
                  <a href={`#/materias/${id}/${n}`} data-testid={`lesson-${n}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-raised">
                    {isDone(study, 'aula', `${id}:${n}`) ? <Check aria-label="Terminada" className="w-5 h-5 text-ok-ink shrink-0" /> : <Circle aria-hidden className="w-5 h-5 text-ink-3 shrink-0" />}
                    <span className="w-5 text-right text-[14px] text-ink-2 tabular-nums">{i + 1}</span>
                    <span className="flex-1 text-[16px] font-medium">{title}</span>
                    <span className="text-[13px] text-ink-2 tabular-nums whitespace-nowrap">{m} min</span>
                  </a>
                </li>
              ))}
            </ol>
          </div>
          <section>
            <h2 className="text-[18px] font-medium">No mercado</h2>
            <p className="mt-2 text-[16px] leading-relaxed max-w-[70ch] min-h-[3em]">{course?.market}</p>
            <a href="#/mercado" className="inline-block mt-2 text-[14px] text-accent-ink hover:underline">
              Ver as áreas de trabalho
            </a>
          </section>
          {course && course.references.length > 0 && (
            <section>
              <h2 className="text-[18px] font-medium">Para ir além</h2>
              <ul className="mt-2 text-[15px] leading-relaxed list-disc pl-5 space-y-1.5 marker:text-ink-3 max-w-[70ch]">
                {course.references.map((r) => (
                  <li key={r}>
                    <Inline text={r} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <aside className="space-y-5">
          <div className={`${CARD} space-y-4`}>
            <h2 className="text-[17px] font-medium">Treinar esta matéria</h2>
            <ul className="space-y-3">
              {([1, 2, 3] as const).map((l) => {
                const x = sum(study.answers.filter((a) => a.subject === id && a.level === l));
                return (
                  <li key={l} className="text-[14px]">
                    <div className="flex justify-between mb-1">
                      {LEVELS[l]}
                      <span className="text-ink-2 tabular-nums">{x.total ? `${x.hits} de ${x.total}` : 'sem respostas'}</span>
                    </div>
                    <Bar label={LEVELS[l]} value={x.total ? x.hits / x.total : 0} color={AREAS[s.area].color} />
                  </li>
                );
              })}
            </ul>
            {all.total > 0 && <p className="text-[14px] text-ink-2">No total, {percent(all)}% de acerto.</p>}
            <div className="flex flex-wrap gap-2">
              <a href={`#/treino?materia=${id}`} className={PRIMARY}>
                Treinar questões
              </a>
              <button type="button" className={PLAIN} onClick={() => go(`/simulado?prova=${toCode(OF_SUBJECT(id))}`)}>
                Fazer a prova
              </button>
            </div>
          </div>
          {(problems.length > 0 || id === 'banco') && (
            <div className={CARD}>
              <h2 className="text-[17px] font-medium mb-2">Exercícios de código</h2>
              <ul className="text-[15px]">
                {id === 'banco' ? (
                  <li>
                    <a className="block py-1.5 text-accent-ink hover:underline" href="#/codigo/sql">
                      Consultas em SQL
                    </a>
                  </li>
                ) : (
                  problems.slice(0, 6).map((p) => (
                    <li key={p.id}>
                      <a className="block py-1.5 text-accent-ink hover:underline" href={`#/codigo/python/${p.id}`}>
                        {p.title}
                      </a>
                    </li>
                  ))
                )}
              </ul>
            </div>
          )}
          {(s.needs.length > 0 || leads.length > 0) && (
            <div className="px-1 text-[14px] space-y-3">
              {s.needs.length > 0 && <Links title="Ajuda saber antes" ids={s.needs} />}
              {leads.length > 0 && <Links title="Leva para" ids={leads.map((x) => x.id)} />}
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
const Links = ({ title, ids }: { title: string; ids: SubjectId[] }) => (
  <p>
    <span className="text-ink-2">{title}: </span>
    {ids.map((id, i) => (
      <span key={id}>
        {i > 0 && ', '}
        <a href={`#/materias/${id}`} className="text-accent-ink hover:underline">
          {SUBJECT[id].name}
        </a>
      </span>
    ))}
  </p>
);

/** Baixa o texto do curso; se a internet cair, deixa tentar de novo. */
function useCourse(id: SubjectId): { course: Course | null; failed: boolean; retry: () => void } {
  const [state, setState] = useState<{ id: SubjectId; course: Course | null; failed: boolean }>({ id, course: null, failed: false });
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    let alive = true;
    setState((s) => ({ id, course: s.id === id ? s.course : null, failed: false }));
    loadCourse(id).then(
      (course) => alive && setState({ id, course, failed: false }),
      () => alive && setState({ id, course: null, failed: true }),
    );
    return () => {
      alive = false;
    };
  }, [id, turn]);
  return { course: state.id === id ? state.course : null, failed: state.failed, retry: () => setTurn((t) => t + 1) };
}

function Subject({ id, n }: { id: SubjectId; n: number }) {
  const { course, failed, retry } = useCourse(id);
  if (!OUTLINE[id].some((l) => l.id === n)) return <Overview id={id} course={course} />;
  if (course) return <LessonPage key={`${id}:${n}`} id={id} n={n} course={course} />;
  if (!failed) return <p className="text-[15px] text-ink-2">Abrindo a aula…</p>;
  return (
    <div className="space-y-3" role="alert">
      <p className="text-[15px]">Não foi possível baixar esta aula. Confira a internet.</p>
      <button type="button" className={PRIMARY} onClick={retry}>
        Tentar de novo
      </button>
    </div>
  );
}

export function SubjectPage() {
  const { path } = useRoute();
  const id = path[1] ?? '';
  if (!isSubject(id))
    return (
      <>
        <Title lead={`${SUBJECTS.length} matérias e ${SUBJECTS.reduce((sum, s) => sum + OUTLINE[s.id].length, 0)} aulas, com questões e uma prova no fim de cada matéria.`} side={<DegreeSelect />}>Matérias</Title>
        <SubjectGrid />
      </>
    );
  return <Subject id={id} n={Number(path[2])} />;
}
