import { Suspense, lazy, useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { COUNTS } from '../bank/index.js';
import { AREAS, SUBJECTS } from '../bank/subjects.js';
import { medals } from '../awards.js';
import { count, ofSubject, percent, streak, sum } from '../data.js';
import { OUTLINE } from '../lessons/outline.js';
import { lessonsDone, nextLesson, progressOf, weakest } from '../progress.js';
import { useStudyStore, user } from '../store.js';
import { Bar, CARD, PLAIN, PRIMARY, Title } from '../ui.js';
import { DayChart } from './DayChart.js';

const CourseMap = lazy(() => import('../viz/CourseMap.js'));

export function SubjectGrid() {
  const study = useStudyStore((s) => s.study);
  return (
    <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-8">
      {Object.entries(AREAS).map(([id, area]) => (
        <section key={id} aria-labelledby={`area-${id}`}>
          <h3 id={`area-${id}`} className="text-[16px] font-medium flex items-center gap-2.5 mb-2">
            <span className="w-3 h-3 rounded-full" style={{ background: area.color }} aria-hidden />
            {area.name}
          </h3>
          <ul>
            {SUBJECTS.filter((s) => s.area === id).map((s) => {
              const x = ofSubject(study, s.id);
              return (
                <li key={s.id}>
                  <a href={`#/materias/${s.id}`} data-testid={`subject-${s.id}`} className="block -mx-3 px-3 py-2.5 rounded-md hover:bg-panel">
                    <span className="flex justify-between gap-3 text-[15px]">
                      {s.name}
                      <span className="text-[13px] text-ink-2 tabular-nums whitespace-nowrap">
                        {lessonsDone(study, s.id)} de {OUTLINE[s.id].length} aulas{x.total > 0 && `, ${percent(x)}%`}
                      </span>
                    </span>
                    <span className="block mt-1.5">
                      <Bar label={`Avanço em ${s.name}`} value={progressOf(study, s.id)} color={area.color} />
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function HomePage() {
  const study = useStudyStore((s) => s.study);
  const wrong = useStudyStore((s) => s.wrong.length);
  const progress = useMemo(() => Object.fromEntries(SUBJECTS.map((s) => [s.id, progressOf(study, s.id)])), [study]);
  const all = sum(study.answers);
  const next = nextLesson(study);
  const weak = weakest(study);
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
      <Title lead="Aulas, questões, código e simulados das matérias de Ciência da Computação.">{first ? `Olá, ${first}` : 'Estudos'}</Title>
      <div className="grid lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-5">
        <section className={`${CARD} flex flex-col items-start gap-4`} aria-labelledby="continuar">
          {next ? (
            <>
              <div>
                <h2 id="continuar" className="text-[14px] text-ink-2">
                  {all.total + study.done.length ? 'Continue por aqui' : 'Comece por aqui'}
                </h2>
                <p className="mt-1 text-[22px] font-medium leading-snug">{OUTLINE[next.subject.id][next.n - 1].title}</p>
                <p className="mt-1 text-[15px] text-ink-2">
                  {next.subject.name}, aula {next.n} de {OUTLINE[next.subject.id].length}
                </p>
              </div>
              <a href={`#/materias/${next.subject.id}/${next.n}`} className={PRIMARY} data-testid="continue">
                Abrir a aula
                <ArrowRight className="w-4 h-4" />
              </a>
            </>
          ) : (
            <>
              <h2 id="continuar" className="text-[22px] font-medium">
                Você terminou todas as aulas
              </h2>
              <a href="#/simulado" className={PRIMARY}>
                Fazer um simulado
              </a>
            </>
          )}
          <div className="mt-auto flex flex-wrap gap-2">
            {weak && (
              <a href={`#/treino?materia=${weak.id}`} className={PLAIN}>
                Reforçar {weak.name} ({percent(ofSubject(study, weak.id))}%)
              </a>
            )}
            {wrong > 0 && (
              <a href="#/treino/erros" className={PLAIN}>
                Rever {wrong} {wrong === 1 ? 'erro' : 'erros'}
              </a>
            )}
          </div>
        </section>
        <section className={CARD} aria-label="Atividade">
          <DayChart days={study.days} />
        </section>
      </div>
      <ul className="my-7 flex flex-wrap gap-x-10 gap-y-4">
        {numbers.map(([n, text, to]) => (
          <li key={text}>
            <a href={to} className="block hover:underline underline-offset-4">
              <span className="block text-[26px] font-semibold leading-tight tabular-nums">{n}</span>
              <span className="text-[14px] text-ink-2">{text}</span>
            </a>
          </li>
        ))}
      </ul>
      <section aria-labelledby="mapa" className="mt-2">
        <h2 id="mapa" className="text-[20px] font-medium">
          Mapa do curso
        </h2>
        <p className="mt-1 text-[14px] text-ink-2">A torre de cada matéria cresce conforme você avança. As linhas ligam a matéria ao que ela pede antes. Arraste para girar e clique para abrir.</p>
        <div className="mt-3 rounded-lg bg-panel overflow-hidden" data-testid="course-map">
          <Suspense fallback={<div className="h-[300px] md:h-[460px]" />}>
            <CourseMap progress={progress} />
          </Suspense>
        </div>
      </section>
      <section className="mt-8" aria-label="Matérias">
        <SubjectGrid />
      </section>
      <p className="mt-10 text-[13px] text-ink-2">
        O banco tem {COUNTS.fixed} questões escritas, {COUNTS.statements.toLocaleString('pt-BR')} combinações de afirmações e {COUNTS.generators} modelos que sorteiam números e códigos novos a cada vez.
      </p>
    </>
  );
}
