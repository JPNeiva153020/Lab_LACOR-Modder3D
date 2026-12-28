import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Circle } from 'lucide-react';
import { AREAS, SUBJECT, SUBJECTS, isSubject } from '../bank/subjects.js';
import type { SubjectId } from '../bank/types.js';
import { isDone, ofSubject, percent, sum } from '../data.js';
import { LEVELS, OF_SUBJECT, newSeed, toCode } from '../exam.js';
import { LESSONS, parseLesson } from '../lessons/index.js';
import { QUIZ_PASS, QUIZ_SIZE, lessonQuiz } from '../lessons/quiz.js';
import { answer, finish, useStudyStore } from '../store.js';
import { Bar, CARD, Code, PLAIN, PRIMARY, Runnable, Title, go, useRoute } from '../ui.js';
import { Viz } from '../viz/index.js';
import { PROBLEMS } from '../code/problems.js';
import { QuestionCard } from './QuestionCard.js';
import { SubjectGrid } from './HomePage.js';

const Back = ({ to, children }: { to: string; children: string }) => (
  <a href={to} className="inline-flex items-center gap-1.5 text-[14px] text-ink-2 hover:text-ink mb-3">
    <ArrowLeft className="w-4 h-4" />
    {children}
  </a>
);

function Overview({ id }: { id: SubjectId }) {
  const study = useStudyStore((s) => s.study);
  const s = SUBJECT[id];
  const { lessons, market } = LESSONS[id];
  const all = ofSubject(study, id);
  const leads = SUBJECTS.filter((x) => x.needs.includes(id));
  const problems = PROBLEMS.filter((p) => p.subject === id);
  return (
    <>
      <Back to="#/materias">Matérias</Back>
      <Title lead={s.summary}>{s.name}</Title>
      <div className="grid lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-6 items-start">
        <div className="space-y-6 min-w-0">
          <ol className="rounded-lg bg-panel divide-y divide-line overflow-hidden">
            {lessons.map(([title], i) => {
              const done = isDone(study, 'aula', `${id}:${i + 1}`);
              return (
                <li key={title}>
                  <a href={`#/materias/${id}/${i + 1}`} data-testid={`lesson-${i + 1}`} className="flex items-center gap-4 p-5 hover:bg-raised">
                    {done ? <Check aria-label="Terminada" className="w-5 h-5 text-ok-ink shrink-0" /> : <Circle aria-hidden className="w-5 h-5 text-ink-3 shrink-0" />}
                    <span className="flex-1">
                      <span className="block text-[13px] text-ink-2">Aula {i + 1}</span>
                      <span className="block text-[18px] font-medium">{title}</span>
                    </span>
                    <ArrowRight className="w-5 h-5 text-ink-2" />
                  </a>
                </li>
              );
            })}
          </ol>
          <section>
            <h2 className="text-[18px] font-medium">No mercado</h2>
            <p className="mt-2 text-[16px] leading-relaxed max-w-[70ch]">{market}</p>
            <a href="#/mercado" className="inline-block mt-2 text-[14px] text-accent-ink hover:underline">
              Ver as áreas de trabalho
            </a>
          </section>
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

function Quiz({ id, n }: { id: SubjectId; n: number }) {
  const done = useStudyStore((s) => isDone(s.study, 'aula', `${id}:${n}`));
  const [list, setList] = useState(() => lessonQuiz(id, n, newSeed()));
  const [shown, setShown] = useState<string[]>([]);
  const [picked, setPicked] = useState<number[]>([]);
  const hits = picked.filter((p, i) => p === list[i].right).length;
  const over = picked.length === QUIZ_SIZE;
  const pick = (i: number) => {
    const q = list[picked.length];
    const next = [...picked, i];
    answer(q, i === q.right);
    setPicked(next);
    if (next.length === QUIZ_SIZE && next.filter((p, k) => p === list[k].right).length >= QUIZ_PASS) finish('aula', `${id}:${n}`);
  };
  return (
    <section className="mt-10 max-w-[860px]" aria-labelledby="conferir" data-testid="lesson-quiz">
      <h2 id="conferir" className="text-[20px] font-medium">
        Confira o que ficou
      </h2>
      <p className="mt-1 mb-4 text-[15px] text-ink-2">{done && !picked.length ? 'Aula terminada. Responda de novo se quiser treinar.' : `Acerte ${QUIZ_PASS} de ${QUIZ_SIZE} para terminar a aula.`}</p>
      <div className="space-y-4">
        {list.slice(0, Math.min(QUIZ_SIZE, picked.length + 1)).map((q, i) => (
          <div key={q.id} className={CARD}>
            <QuestionCard q={q} number={`${i + 1} de ${QUIZ_SIZE}`} picked={picked[i] ?? null} reveal={i < picked.length} onPick={pick} />
          </div>
        ))}
      </div>
      {over && (
        <div className="mt-5 flex flex-wrap items-center gap-3" role="status">
          <p className="text-[16px] w-full">{hits >= QUIZ_PASS ? `Você acertou ${hits} de ${QUIZ_SIZE}. Aula terminada.` : `Você acertou ${hits} de ${QUIZ_SIZE}. Releia a parte que ficou difícil e tente outras três.`}</p>
          {hits >= QUIZ_PASS &&
            (n < 3 ? (
              <a href={`#/materias/${id}/${n + 1}`} className={PRIMARY} data-testid="next-lesson">
                Próxima aula
                <ArrowRight className="w-4 h-4" />
              </a>
            ) : (
              <button type="button" className={PRIMARY} onClick={() => go(`/simulado?prova=${toCode(OF_SUBJECT(id))}`)}>
                Fazer a prova da matéria
              </button>
            ))}
          <button
            type="button"
            className={hits >= QUIZ_PASS ? PLAIN : PRIMARY}
            onClick={() => {
              const before = [...shown, ...list.map((q) => q.id)];
              setShown(before);
              setList(lessonQuiz(id, n, newSeed(), new Set(before)));
              setPicked([]);
            }}
          >
            Tentar outras três
          </button>
        </div>
      )}
    </section>
  );
}

function Lesson({ id, n }: { id: SubjectId; n: number }) {
  const [title, body] = LESSONS[id].lessons[n - 1];
  return (
    <article data-testid="lesson">
      <Back to={`#/materias/${id}`}>{SUBJECT[id].name}</Back>
      <Title lead={`Aula ${n} de 3`}>{title}</Title>
      <div className="space-y-5 max-w-[860px]">
        {parseLesson(body).map((b, i) =>
          b.kind === 'text' ? (
            <p key={i} className="text-[17px] leading-[1.7] max-w-[68ch]">
              {b.text}
            </p>
          ) : b.kind === 'title' ? (
            <h2 key={i} className="text-[20px] font-medium pt-3">
              {b.text}
            </h2>
          ) : b.kind === 'list' ? (
            <ul key={i} className="text-[17px] leading-[1.7] max-w-[68ch] list-disc pl-6 space-y-1.5 marker:text-ink-3">
              {b.items.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          ) : b.kind === 'viz' ? (
            <Viz key={i} id={b.id} />
          ) : b.run ? (
            <Runnable key={i} lang={b.lang} start={b.text} height={b.text.split('\n').length > 12 ? 'h-[380px]' : 'h-[250px]'} />
          ) : (
            <Code key={i} lang={b.lang} text={b.text} />
          ),
        )}
      </div>
      <Quiz id={id} n={n} />
    </article>
  );
}

export function SubjectPage() {
  const { path } = useRoute();
  const id = path[1] ?? '';
  if (!isSubject(id))
    return (
      <>
        <Title lead="26 matérias, cada uma com três aulas, questões e uma prova.">Matérias</Title>
        <SubjectGrid />
      </>
    );
  const n = Number(path[2]);
  return n >= 1 && n <= 3 && Number.isInteger(n) ? <Lesson key={`${id}:${n}`} id={id} n={n} /> : <Overview id={id} />;
}
