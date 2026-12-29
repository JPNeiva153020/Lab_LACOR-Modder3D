import { Suspense, lazy, useMemo } from 'react';
import { ArrowRight, Check, Circle } from 'lucide-react';
import { ART } from '../../art/index.js';
import { COUNTS } from '../bank/index.js';
import { DEGREES, subjectsOf } from '../bank/grades.js';
import { SUBJECT, SUBJECTS } from '../bank/subjects.js';
import { medals } from '../awards.js';
import { count, ofSubject, percent, streak, sum, today } from '../data.js';
import { DAILY, toCode } from '../exam.js';
import { OUTLINE } from '../lessons/outline.js';
import { buildPlan, isPlan } from '../plan.js';
import { nextLesson, progressOf, weakest } from '../progress.js';
import { dueCards } from '../review.js';
import { kept, useDegree, useStudyStore, user } from '../store.js';
import { CARD, PRIMARY, Title } from '../ui.js';
import { DayChart } from './DayChart.js';
import { DegreeSelect, DegreeWelcome, SubjectGrid } from './Degree.js';

const CourseMap = lazy(() => import('../viz/CourseMap.js'));

/** Botão sobre a arte, que é escura nos dois temas. */
const GLASS = 'min-h-10 px-4 rounded-md bg-white/10 hover:bg-white/20 text-[14px] inline-flex items-center';

const DAY = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('pt-BR', { weekday: 'long', timeZone: 'UTC' });

/** O que fazer hoje: revisão, aulas do plano e o desafio. */
function Today() {
  const study = useStudyStore((s) => s.study);
  const vault = useStudyStore((s) => s.vault);
  const course = useDegree();
  const now = today();
  const due = useMemo(() => dueCards(vault, now).length, [vault, now]);
  const saved = kept(vault, 'plan');
  const plan = useMemo(() => (isPlan(saved) ? buildPlan(saved, study, now) : null), [saved, study, now]);
  const dayPlan = plan?.days[0];
  const challenge = study.exams.some((e) => e.subject === 'modelo-desafio' && today(new Date(e.at)) === now);
  const item = 'flex items-center gap-3 min-h-12 px-3 -mx-3 rounded-md hover:bg-raised text-[15px]';
  const Mark = ({ ok }: { ok: boolean }) => (ok ? <Check aria-label="Feito" className="w-5 h-5 shrink-0 text-ok-ink" /> : <Circle aria-hidden className="w-5 h-5 shrink-0 text-ink-3" />);
  return (
    <section className={CARD} aria-labelledby="hoje" data-testid="today">
      <h2 id="hoje" className="text-[17px] font-medium mb-2">
        Para hoje
      </h2>
      <ul>
        <li>
          <a href="#/revisao" className={item}>
            <Mark ok={due === 0} />
            <span className="flex-1">{due ? `Revisar ${due} ${due === 1 ? 'questão' : 'questões'}` : 'Revisão em dia'}</span>
          </a>
        </li>
        {dayPlan?.items.map(({ subject, lesson }) => (
          <li key={`${subject}:${lesson.id}`}>
            <a href={`#/materias/${subject}/${lesson.id}`} className={item}>
              <Mark ok={false} />
              <span className="flex-1">
                {lesson.title}
                <span className="block text-[13px] text-ink-2">
                  {SUBJECT[subject].name}
                  {dayPlan.day !== now && `, ${DAY(dayPlan.day)}`}
                </span>
              </span>
              <span className="text-[13px] text-ink-2 tabular-nums">{lesson.minutes} min</span>
            </a>
          </li>
        ))}
        {!plan && (
          <li>
            <a href="#/plano" className={item}>
              <Mark ok={false} />
              <span className="flex-1">Montar um plano até a prova</span>
            </a>
          </li>
        )}
        <li>
          <a href={challenge ? '#/simulado' : `#/simulado?prova=${toCode(DAILY(now, course))}`} className={item} data-testid="daily">
            <Mark ok={challenge} />
            <span className="flex-1">{challenge ? 'Desafio do dia feito' : 'Desafio do dia: 5 questões'}</span>
          </a>
        </li>
      </ul>
    </section>
  );
}

export function HomePage() {
  const study = useStudyStore((s) => s.study);
  const wrong = useStudyStore((s) => s.wrong.length);
  const progress = useMemo(() => Object.fromEntries(SUBJECTS.map((s) => [s.id, progressOf(study, s.id)])), [study]);
  const all = sum(study.answers);
  const course = useDegree();
  const mine = useMemo(() => subjectsOf(course), [course]);
  const next = nextLesson(study, mine);
  const weak = weakest(study, mine);
  const run = streak(study.days);
  const won = medals(study).filter((m) => m.have >= m.need).length;
  const first = user?.name.split(' ')[0];
  const numbers: Array<[string, string, string]> = [
    [all.total.toLocaleString('pt-BR'), all.total === 1 ? 'questão respondida' : 'questões respondidas', '#/treino'],
    [all.total ? `${percent(all)}%` : '0%', 'de acerto', '#/simulado'],
    [String(run), run === 1 ? 'dia seguido' : 'dias seguidos', '#/treino'],
    [String(count(study, 'codigo')), 'códigos resolvidos', '#/codigo'],
    [String(won), won === 1 ? 'medalha' : 'medalhas', '#/medalhas'],
  ];
  return (
    <>
      <Title lead={course ? `${DEGREES[course].name}: ${mine.length} matérias e ${mine.reduce((s, id) => s + OUTLINE[id].length, 0)} aulas.` : 'Aulas, questões, código e simulados dos cursos de computação.'} side={<DegreeSelect />}>{first ? `Olá, ${first}` : 'Estudos'}</Title>
      <DegreeWelcome />
      <div className="grid lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-5">
        <section className="art-card art-banner min-h-[260px] p-6 flex flex-col items-start gap-4" aria-labelledby="continuar">
          <img src={ART.estudos} alt="" draggable={false} />
          {next ? (
            <>
              <div>
                <h2 id="continuar" className="font-sans text-[14px] text-[#7fdcff]">
                  {all.total + study.done.length ? 'Continue por aqui' : 'Comece por aqui'}
                </h2>
                <p className="mt-1 max-w-[18ch] sm:max-w-[24ch] font-display text-[28px] font-bold leading-tight">{next.lesson.title}</p>
                <p className="mt-2 text-[15px] text-[#b9c9dc]">
                  {next.subject.name}, aula {OUTLINE[next.subject.id].indexOf(next.lesson) + 1} de {OUTLINE[next.subject.id].length}
                </p>
              </div>
              <a href={`#/materias/${next.subject.id}/${next.lesson.id}`} className={PRIMARY} data-testid="continue">
                Abrir a aula
                <ArrowRight className="w-4 h-4" />
              </a>
            </>
          ) : (
            <>
              <h2 id="continuar" className="text-[22px] font-medium">
                Você terminou todas as aulas do curso
              </h2>
              <a href="#/simulado" className={PRIMARY}>
                Fazer um simulado
              </a>
            </>
          )}
          <div className="mt-auto flex flex-wrap gap-2">
            {weak && (
              <a href={`#/treino?materia=${weak.id}`} className={GLASS}>
                Reforçar {weak.name} ({percent(ofSubject(study, weak.id))}%)
              </a>
            )}
            {wrong > 0 && (
              <a href="#/treino/erros" className={GLASS}>
                Rever {wrong} {wrong === 1 ? 'erro' : 'erros'}
              </a>
            )}
          </div>
        </section>
        <Today />
      </div>
      <ul className="my-7 flex flex-wrap gap-x-10 gap-y-4">
        {numbers.map(([n, text, to]) => (
          <li key={text}>
            <a href={to} className="block hover:underline underline-offset-4">
              <span className="block font-display text-[32px] font-bold leading-tight tabular-nums">{n}</span>
              <span className="text-[14px] text-ink-2">{text}</span>
            </a>
          </li>
        ))}
      </ul>
      <section className={`${CARD} mb-8`} aria-label="Atividade">
        <DayChart days={study.days} />
      </section>
      <section aria-labelledby="mapa" className="mt-2">
        <h2 id="mapa" className="text-[20px] font-medium">
          Mapa do curso
        </h2>
        <p className="mt-1 text-[14px] text-ink-2">A torre de cada matéria cresce conforme você avança. As linhas ligam a matéria ao que ela pede antes. Arraste para girar e clique para abrir.</p>
        <div className="mt-3 rounded-lg bg-panel overflow-hidden" data-testid="course-map">
          <Suspense fallback={<div className="h-[300px] md:h-[460px]" />}>
            <CourseMap course={course} progress={progress} />
          </Suspense>
        </div>
      </section>
      <section className="mt-8" aria-label="Matérias">
        <SubjectGrid />
      </section>
      <p className="mt-10 text-[13px] text-ink-2">
        O banco tem {COUNTS.fixed.toLocaleString('pt-BR')} questões escritas, {COUNTS.statements.toLocaleString('pt-BR')} combinações de afirmações e {COUNTS.generators} modelos que sorteiam números e códigos novos a cada vez.
      </p>
    </>
  );
}
