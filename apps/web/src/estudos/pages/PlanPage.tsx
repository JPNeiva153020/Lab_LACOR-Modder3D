import { useMemo, useState } from 'react';
import { DEGREES, subjectsOf } from '../bank/grades.js';
import { SUBJECT } from '../bank/subjects.js';
import type { SubjectId } from '../bank/types.js';
import { today } from '../data.js';
import { buildPlan, forReview, isPlan, type Plan } from '../plan.js';
import { addDays } from '../review.js';
import { keep, kept, useDegree, useStudyStore } from '../store.js';
import { CARD, Chips, FIELD, PLAIN, PRIMARY, Title } from '../ui.js';
import { SubjectPicker } from './Train.js';

const WEEK: Array<[number, string]> = [[1, 'Seg'], [2, 'Ter'], [3, 'Qua'], [4, 'Qui'], [5, 'Sex'], [6, 'Sáb'], [0, 'Dom']];
const date = (day: string, options: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' }) => new Date(`${day}T12:00:00Z`).toLocaleDateString('pt-BR', { ...options, timeZone: 'UTC' });
const hours = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`);

function Form({ start, onSave, onCancel }: { start: Plan; onSave: (p: Plan) => void; onCancel?: () => void }) {
  const course = useDegree();
  const study = useStudyStore((s) => s.study);
  const [plan, setPlan] = useState(start);
  const set = (p: Partial<Plan>) => setPlan({ ...plan, ...p });
  const ready = isPlan(plan) && plan.until > today();
  const preview = ready ? buildPlan(plan, study) : null;
  return (
    <div className={`${CARD} space-y-7`}>
      <div>
        <h2 className="text-[17px] font-medium mb-3">O que você vai estudar</h2>
        {course && (
          <div className="flex flex-wrap gap-2 mb-4">
            {DEGREES[course].periods.map((p, i) => (
              <button key={i} type="button" className={PLAIN} onClick={() => set({ subjects: [...new Set(p.flatMap(([, , s]) => s))] })}>
                {i + 1}º período
              </button>
            ))}
          </div>
        )}
        <SubjectPicker value={plan.subjects} onChange={(subjects) => set({ subjects })} />
      </div>
      <div className="flex flex-wrap gap-x-10 gap-y-6">
        <Chips label="Em que dias" options={WEEK} value={plan.days} onChange={(days) => set({ days })} />
        <label className="block text-[13px]">
          <span className="block text-ink-2 mb-2">Tempo em cada dia</span>
          <select value={plan.minutes} onChange={(e) => set({ minutes: Number(e.target.value) })} className={FIELD} data-testid="plan-minutes">
            {[20, 30, 45, 60, 90, 120, 180, 240].map((m) => (
              <option key={m} value={m}>
                {hours(m)}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-[13px]">
          <span className="block text-ink-2 mb-2">Data da prova</span>
          <input type="date" value={plan.until} min={addDays(today(), 1)} onChange={(e) => set({ until: e.target.value })} className={FIELD} data-testid="plan-until" />
        </label>
      </div>
      {preview && (
        <p className="text-[15px]" role="status">
          São {preview.lessons} aulas, cerca de {hours(preview.minutes)}.{' '}
          {preview.fits ? preview.end && `Nesse ritmo, você termina em ${date(preview.end, { day: 'numeric', month: 'long' })}.` : preview.needed ? `Não cabe até a data. Seriam ${hours(preview.needed)} em cada dia, ou menos matérias.` : 'Nenhum dos dias marcados cai antes da prova.'}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="button" className={PRIMARY} disabled={!ready} data-testid="plan-save" onClick={() => onSave(plan)}>
          Salvar o plano
        </button>
        {onCancel && (
          <button type="button" className={PLAIN} onClick={onCancel}>
            Cancelar
          </button>
        )}
      </div>
      {!ready && <p className="text-[13px] text-warn-ink">Marque pelo menos uma matéria e um dia, e escolha uma data que ainda não passou.</p>}
    </div>
  );
}

export function PlanPage() {
  const study = useStudyStore((s) => s.study);
  const saved = useStudyStore((s) => kept(s.vault, 'plan'));
  const course = useDegree();
  const plan = isPlan(saved) ? saved : null;
  const [editing, setEditing] = useState(false);
  const [weeks, setWeeks] = useState(2);
  const now = today();
  const s = useMemo(() => (plan ? buildPlan(plan, study, now) : null), [plan, study, now]);
  if (!plan || !s || editing) {
    const first: SubjectId[] = course ? [...new Set(DEGREES[course].periods[0].flatMap(([, , x]) => x))] : subjectsOf(null).slice(0, 4);
    return (
      <>
        <Title lead="Diga o que vai cair, quando é a prova e quanto tempo você tem. O plano reparte as aulas pelos dias e se ajusta sozinho quando você atrasa ou adianta.">Plano de estudo</Title>
        <Form start={plan ?? { subjects: first, days: [1, 2, 3, 4, 5], minutes: 60, until: addDays(now, 60) }} onSave={(p) => (keep('plan', p), setEditing(false))} onCancel={plan ? () => setEditing(false) : undefined} />
      </>
    );
  }
  const until = addDays(now, weeks * 7);
  const shown = s.days.filter((d) => d.day <= until);
  const total = plan.subjects.length;
  return (
    <>
      <Title
        lead={`${total} ${total === 1 ? 'matéria' : 'matérias'} até ${date(plan.until, { day: 'numeric', month: 'long' })}, ${hours(plan.minutes)} por dia, com ${forReview(plan.minutes)} min para a revisão.`}
        side={
          <button type="button" className={PLAIN} onClick={() => setEditing(true)} data-testid="plan-edit">
            Mudar o plano
          </button>
        }
      >
        Plano de estudo
      </Title>
      {s.lessons === 0 ? (
        <div className={CARD}>
          <p className="text-[17px] mb-4">Você terminou todas as aulas do plano. Até a prova, faça simulados e mantenha a revisão em dia.</p>
          <a href="#/simulado" className={PRIMARY}>
            Fazer um simulado
          </a>
        </div>
      ) : (
        <>
          <p className={`mb-5 text-[15px] ${s.fits ? '' : 'text-warn-ink'}`}>
            Faltam {s.lessons} aulas, cerca de {hours(s.minutes)}. {s.fits ? `A última fica para ${date(s.end!)}.` : `Nesse ritmo, a última fica para ${date(s.end!, { day: 'numeric', month: 'long', year: 'numeric' })}, depois da prova.${s.needed ? ` Para caber, seriam ${hours(s.needed)} por dia.` : ''}`}
          </p>
          <ol className="grid md:grid-cols-2 xl:grid-cols-3 gap-4" data-testid="plan-days">
            {shown.map((d) => (
              <li key={d.day} className={`${CARD} ${d.day === now ? 'ring-2 ring-accent' : ''}`}>
                <h2 className="text-[15px] font-medium first-letter:uppercase">{d.day === now ? 'Hoje' : date(d.day)}</h2>
                <ul className="mt-2 space-y-1">
                  {d.items.map(({ subject, lesson }) => (
                    <li key={`${subject}${lesson.id}`}>
                      <a href={`#/materias/${subject}/${lesson.id}`} className="block -mx-2 px-2 py-1.5 rounded-md hover:bg-raised">
                        <span className="block text-[15px] leading-snug">{lesson.title}</span>
                        <span className="text-[13px] text-ink-2 tabular-nums">
                          {SUBJECT[subject].name}, {lesson.minutes} min
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
          {shown.length < s.days.length && (
            <button type="button" className={`${PLAIN} mt-5`} onClick={() => setWeeks(weeks + 4)}>
              Ver mais dias
            </button>
          )}
        </>
      )}
    </>
  );
}
