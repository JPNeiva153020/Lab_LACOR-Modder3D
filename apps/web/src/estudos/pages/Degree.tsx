import { useState } from 'react';
import { DEGREES, DEGREE_IDS, subjectsOf, type CourseId } from '../bank/grades.js';
import { AREAS, SUBJECT, SUBJECTS } from '../bank/subjects.js';
import type { SubjectId } from '../bank/types.js';
import { ofSubject, percent } from '../data.js';
import { OUTLINE } from '../lessons/outline.js';
import { lessonsDone, progressOf } from '../progress.js';
import { keep, useDegree, useStudyStore } from '../store.js';
import { Bar, CARD, FIELD, Pick } from '../ui.js';

const ALL = 'todas';
const choose = (id: string) => keep('course', id);

/** Aparece uma vez, até a pessoa dizer que curso faz. */
export function DegreeWelcome() {
  const asked = useStudyStore((s) => s.vault.course === undefined && s.ready);
  if (!asked) return null;
  return (
    <section className={`${CARD} mb-6`} aria-labelledby="qual-curso" data-testid="degree-ask">
      <h2 id="qual-curso" className="text-[20px] font-medium">
        Qual é o seu curso?
      </h2>
      <p className="mt-1 text-[15px] text-ink-2">O painel, o mapa e os simulados passam a seguir a grade dele. Dá para trocar quando quiser.</p>
      <div className="mt-4 grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {[...DEGREE_IDS.map((id) => [id, DEGREES[id].name, `${DEGREES[id].periods.length} períodos, ${subjectsOf(id).length} matérias`]), [ALL, 'Outro curso', `Ver as ${SUBJECTS.length} matérias`]].map(([id, name, text]) => (
          <button key={id} type="button" data-testid={`degree-${id}`} onClick={() => choose(id)} className="rounded-md border border-line hover:bg-raised hover:border-accent p-4 text-left">
            <span className="block text-[16px] font-medium leading-snug">{name}</span>
            <span className="block mt-1 text-[14px] text-ink-2">{text}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function DegreeSelect() {
  const course = useDegree();
  return (
    <label className="text-[13px] text-ink-2">
      <span className="block mb-1">Seu curso</span>
      <select data-testid="degree" value={course ?? ALL} onChange={(e) => choose(e.target.value)} className={`${FIELD} text-ink max-w-full`}>
        {DEGREE_IDS.map((id) => (
          <option key={id} value={id}>
            {DEGREES[id].name}
          </option>
        ))}
        <option value={ALL}>Todas as matérias</option>
      </select>
    </label>
  );
}

function Row({ id, name }: { id: SubjectId; name?: string }) {
  const study = useStudyStore((s) => s.study);
  const s = SUBJECT[id];
  const x = ofSubject(study, id);
  return (
    <a href={`#/materias/${id}`} data-testid={`subject-${id}`} className="block -mx-3 px-3 py-2.5 rounded-md hover:bg-raised/60">
      <span className="flex justify-between gap-3 text-[15px]">
        {name ?? s.name}
        <span className="text-[13px] text-ink-2 tabular-nums whitespace-nowrap">
          {lessonsDone(study, id)} de {OUTLINE[id].length} aulas{x.total > 0 && `, ${percent(x)}%`}
        </span>
      </span>
      <span className="block mt-1.5">
        <Bar label={`Avanço em ${s.name}`} value={progressOf(study, id)} color={AREAS[s.area].color} />
      </span>
    </a>
  );
}

function Periods({ course }: { course: CourseId }) {
  const degree = DEGREES[course];
  return (
    <>
      <ol className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
        {degree.periods.map((list, i) => (
          <li key={i} className={CARD}>
            <h3 className="text-[17px] font-medium mb-3">{i + 1}º período</h3>
            <ul className="space-y-4">
              {list.map(([name, hours, subjects]) => (
                <li key={name}>
                  <p className="text-[13px] text-ink-2">
                    {name}, {hours}{'\u00a0'}h
                  </p>
                  {subjects.map((s) => (
                    <Row key={s} id={s} />
                  ))}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-[13px] text-ink-2 max-w-[90ch]">
        Grade publicada pela {degree.source}. Se a sua for outra, os períodos podem mudar. Ficam de fora daqui: {degree.outside.join(', ')}.
      </p>
    </>
  );
}

function Areas({ ids }: { ids: SubjectId[] }) {
  return (
    <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-8">
      {Object.entries(AREAS).map(([id, area]) => {
        const list = ids.filter((s) => SUBJECT[s].area === id);
        return list.length ? (
          <section key={id} aria-labelledby={`area-${id}`}>
            <h3 id={`area-${id}`} className="text-[16px] font-medium flex items-center gap-2.5 mb-2">
              <span className="w-3 h-3 rounded-full" style={{ background: area.color }} aria-hidden />
              {area.name}
            </h3>
            <ul>
              {list.map((s) => (
                <li key={s}>
                  <Row id={s} />
                </li>
              ))}
            </ul>
          </section>
        ) : null;
      })}
    </div>
  );
}

export function SubjectGrid() {
  const course = useDegree();
  const [by, setBy] = useState<'periodo' | 'area' | 'todas'>('periodo');
  if (!course) return <Areas ids={subjectsOf(null)} />;
  return (
    <>
      <div className="mb-5">
        <Pick label="Organizar as matérias" value={by} onChange={setBy} options={[['periodo', 'Por período'], ['area', 'Por área'], ['todas', 'De todos os cursos']]} />
      </div>
      {by === 'periodo' ? <Periods course={course} /> : <Areas ids={subjectsOf(by === 'area' ? course : null)} />}
    </>
  );
}
