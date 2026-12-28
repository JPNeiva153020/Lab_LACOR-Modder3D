import { useEffect, useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { draw, question, topicsOf } from '../bank/index.js';
import { AREAS, SUBJECTS, isSubject } from '../bank/subjects.js';
import type { Lang, Level, Question, SubjectId } from '../bank/types.js';
import { ALL_LANGS, ALL_SUBJECTS, LANGS, LEVELS, newSeed } from '../exam.js';
import { answer, courseOf, useStudyStore } from '../store.js';
import { subjectsOf } from '../bank/grades.js';
import { CARD, Chips, FIELD, PLAIN, PRIMARY, Title, useRoute } from '../ui.js';
import { QuestionCard } from './QuestionCard.js';

export function SubjectPicker({ value, onChange }: { value: SubjectId[]; onChange: (v: SubjectId[]) => void }) {
  const all = value.length === ALL_SUBJECTS.length;
  return (
    <fieldset>
      <legend className="text-[13px] text-ink-2 mb-2">Matérias</legend>
      <div className="flex gap-2 mb-3">
        <button type="button" className={PLAIN} onClick={() => onChange(all ? [] : ALL_SUBJECTS)}>
          {all ? 'Desmarcar todas' : 'Marcar todas'}
        </button>
        <span className="self-center text-[13px] text-ink-2 tabular-nums">
          {value.length} de {ALL_SUBJECTS.length}
        </span>
      </div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-4">
        {Object.entries(AREAS).map(([id, area]) => (
          <div key={id}>
            <div className="text-[13px] font-medium flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full" style={{ background: area.color }} aria-hidden />
              {area.name}
            </div>
            {SUBJECTS.filter((s) => s.area === id).map((s) => (
              <label key={s.id} className="flex items-center gap-2.5 min-h-8 text-[14px] cursor-pointer">
                <input type="checkbox" className="w-4 h-4" checked={value.includes(s.id)} onChange={(e) => onChange(e.target.checked ? [...value, s.id] : value.filter((x) => x !== s.id))} />
                {s.name}
              </label>
            ))}
          </div>
        ))}
      </div>
    </fieldset>
  );
}

const LEVEL_OPTIONS = Object.entries(LEVELS).map(([k, v]) => [Number(k), v] as [Level, string]);
const LANG_OPTIONS = Object.entries(LANGS) as Array<[Lang, string]>;
export const Levels = (p: { value: Level[]; onChange: (v: Level[]) => void }) => <Chips label="Nível" options={LEVEL_OPTIONS} {...p} />;
export const Langs = ({ label = 'Linguagem das questões com código', ...p }: { value: Lang[]; onChange: (v: Lang[]) => void; label?: string }) => <Chips label={label} options={LANG_OPTIONS} {...p} />;

export function Train() {
  const { path, query } = useRoute();
  const mistakes = path[1] === 'erros';
  const asked = query.get('materia') ?? '';
  const wrong = useStudyStore((s) => s.wrong);
  const [subjects, setSubjects] = useState<SubjectId[]>(isSubject(asked) ? [asked] : subjectsOf(courseOf(useStudyStore.getState().vault)));
  const [levels, setLevels] = useState<Level[]>([1, 2, 3]);
  const [langs, setLangs] = useState<Lang[]>(ALL_LANGS);
  const [topic, setTopic] = useState('');
  const [running, setRunning] = useState(isSubject(asked) || mistakes);
  const [list, setList] = useState<Question[]>([]);
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState({ hits: 0, total: 0 });

  const more = () => draw({ subjects, levels, langs, ...(topic && { topic }) }, 20, newSeed(), new Set([...useStudyStore.getState().seen, ...list.map((q) => q.id)]));
  // A lista de erros fica parada durante a revisão, mesmo com acertos saindo dela
  useEffect(() => {
    if (!running) return;
    setAt(0);
    setPicked(null);
    setScore({ hits: 0, total: 0 });
    setList(mistakes ? wrong.map(question).filter((q): q is Question => q !== null) : more());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, mistakes]);

  const q = list[at];
  const pick = (i: number) => {
    if (!q || picked !== null) return;
    setPicked(i);
    const hit = i === q.right;
    setScore((s) => ({ hits: s.hits + Number(hit), total: s.total + 1 }));
    answer(q, hit);
  };
  const next = () => {
    if (!mistakes && at + 1 >= list.length) setList([...list, ...more()]);
    setPicked(null);
    setAt(at + 1);
  };
  useEffect(() => {
    if (!running) return;
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input, select, textarea')) return;
      const i = '1234'.indexOf(e.key) >= 0 ? Number(e.key) - 1 : 'abcd'.indexOf(e.key.toLowerCase());
      if (e.key.length === 1 && i >= 0) pick(i);
      else if (e.key === 'Enter' && picked !== null && !(e.target as HTMLElement).closest('button, a')) next();
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  });
  const topics = useMemo(() => (subjects.length === 1 ? topicsOf(subjects[0]) : []), [subjects]);

  if (!running) {
    const fine = subjects.length > 0 && levels.length > 0 && langs.length > 0;
    return (
      <>
        <Title lead="Uma questão por vez, com a explicação logo depois da resposta. Não tem fim: pare quando quiser.">Treinar questões</Title>
        <div className={`${CARD} space-y-6`}>
          <SubjectPicker value={subjects} onChange={(v) => (setSubjects(v), setTopic(''))} />
          {topics.length > 0 && (
            <label className="block text-[13px]">
              <span className="block text-ink-2 mb-2">Assunto</span>
              <select value={topic} onChange={(e) => setTopic(e.target.value)} className={FIELD}>
                <option value="">Todos os assuntos</option>
                {topics.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
          )}
          <div className="flex flex-wrap gap-8">
            <Levels value={levels} onChange={setLevels} />
            <Langs value={langs} onChange={setLangs} />
          </div>
          <button type="button" className={PRIMARY} disabled={!fine} onClick={() => setRunning(true)}>
            Começar
          </button>
          {!fine && <p className="text-[13px] text-warn-ink">Marque pelo menos uma matéria, um nível e uma linguagem.</p>}
        </div>
      </>
    );
  }
  return (
    <>
      <Title
        side={
          <div className="flex items-center gap-4">
            <span className="text-[14px] text-ink-2 tabular-nums" role="status">
              {score.hits} certas de {score.total}
            </span>
            {!mistakes && (
              <button type="button" className={PLAIN} onClick={() => setRunning(false)}>
                Mudar o filtro
              </button>
            )}
          </div>
        }
      >
        {mistakes ? 'Rever meus erros' : 'Treinar questões'}
      </Title>
      {q ? (
        <div className={CARD}>
          <QuestionCard key={q.id} q={q} picked={picked} reveal={picked !== null} onPick={pick} number={mistakes ? `${at + 1} de ${list.length}` : undefined} />
          {picked !== null && (
            <button type="button" autoFocus data-testid="next" className={`${PRIMARY} mt-5`} onClick={next}>
              Próxima
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      ) : (
        <div className={CARD}>
          <p className="text-[15px]">
            {mistakes ? (list.length ? `Fim da revisão. Você acertou ${score.hits} de ${score.total}, e as certas saíram da lista.` : 'Nenhum erro para rever. As questões que você errar aparecem aqui.') : 'Nenhuma questão com esse filtro. Marque mais níveis ou outro assunto.'}
          </p>
          <a href="#/treino" className={`${PLAIN} mt-4`} onClick={() => setRunning(false)}>
            Escolher um treino
          </a>
        </div>
      )}
    </>
  );
}
