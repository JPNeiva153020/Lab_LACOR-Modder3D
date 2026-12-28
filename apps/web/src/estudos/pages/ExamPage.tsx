import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Check, Clock, Copy, Flag, Heart } from 'lucide-react';
import { ESSAYS } from '../bank/discursivas.js';
import { DEGREES, DEGREE_IDS, subjectsOf, type CourseId } from '../bank/grades.js';
import { AREAS, SUBJECT, SUBJECTS, isSubject, type AreaId } from '../bank/subjects.js';
import type { Lang, Level, SubjectId } from '../bank/types.js';
import { percent, type ExamKind } from '../data.js';
import { ALL_LANGS, ALL_SUBJECTS, DAILY, ENADE, FULL, ofPeriod, LANGS, LIVES, OF_SUBJECT, POSCOMP, buildEssays, buildExam, buildPractice, examTag, examTitle, fromCode, modelOf, newSeed, ofArea, ofModel, ofYear, preset, toCode, type ExamConfig } from '../exam.js';
import { weakList } from '../progress.js';
import { answer, recordExam, today, useDegree, user, useStudyStore } from '../store.js';
import { Bar, CARD, FIELD, PLAIN, PRIMARY, Title, go, useRoute } from '../ui.js';
import { EssayAnswer, EssayReview } from './Essay.js';
import { ProblemPanel } from './ProblemPanel.js';
import { QuestionCard } from './QuestionCard.js';
import { Langs, Levels, SubjectPicker } from './Train.js';

export const KIND_NAME: Record<ExamKind, string> = { livre: 'Simulado montado', completo: 'Simulado completo', materia: 'Prova da matéria', pratico: 'Simulado de código' };
const linkOf = (c: ExamConfig) => `${location.origin}${location.pathname}#/simulado?prova=${toCode(c)}`;
export const clock = (s: number) => `${s >= 3600 ? `${Math.floor(s / 3600)}:` : ''}${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
export const spent = (s: number) => (s < 60 ? 'menos de 1 min' : s < 3600 ? `${Math.round(s / 60)} min` : `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`);

function CopyLink({ config, label = 'Copiar link da prova' }: { config: ExamConfig; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className={PLAIN} onClick={() => void navigator.clipboard.writeText(linkOf(config)).then(() => setDone(true), () => prompt('Copie o link:', linkOf(config)))}>
      {done ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
      {done ? 'Link copiado' : label}
    </button>
  );
}

/** A prova aberta fica guardada: recarregar a página não apaga as respostas nem zera o relógio. */
interface Running {
  code: string;
  id: string;
  began: number;
  picked: Record<number, number>;
  flags: number[];
  passed: number[];
  /** Respostas escritas e os pontos que a pessoa se deu, por questão. */
  texts?: Record<number, string>;
  points?: Record<number, number[]>;
  /** Segundos gastos: a prova foi entregue e falta a pessoa se corrigir. */
  ended?: number;
}
const KEY = `lacor_prova_${user?.id ?? 'local'}`;
const load = (): Running | null => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Running | null;
  } catch {
    return null;
  }
};
const store = (r: Running | null) => {
  try {
    if (r) sessionStorage.setItem(KEY, JSON.stringify(r));
    else sessionStorage.removeItem(KEY);
  } catch {
    // Sem armazenamento, a prova vale até recarregar
  }
};

/** Um jeito de fazer prova. Com `options`, a pessoa escolhe antes de começar. */
function Way({ id, name, text, size, make, options, off }: { id: string; name: string; text: ReactNode; size: string; make: (choice: string) => ExamConfig; options?: { label: string; list: Array<[string, string]> }; off?: string }) {
  const [choice, setChoice] = useState(options?.list[0][0] ?? '');
  return (
    <li className={`${CARD} flex flex-col`}>
      <h3 className="text-[16px] font-medium">{name}</h3>
      <p className="mt-1 text-[14px] text-ink-2 leading-relaxed">{text}</p>
      <p className="mt-2 mb-4 text-[13px] tabular-nums">{size}</p>
      <div className="mt-auto flex flex-wrap gap-2">
        {options && (
          <select aria-label={options.label} value={choice} onChange={(e) => setChoice(e.target.value)} className={`${FIELD} flex-1`}>
            {options.list.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        )}
        {off ? (
          <p className="text-[13px] text-ink-2">{off}</p>
        ) : (
          <button type="button" className={PLAIN} data-testid={`way-${id}`} onClick={() => go(`/simulado?prova=${toCode(make(choice))}`)}>
            Começar
          </button>
        )}
      </div>
    </li>
  );
}

const GRID = 'mt-3 grid sm:grid-cols-2 xl:grid-cols-3 gap-4';
function Ways() {
  const study = useStudyStore((s) => s.study);
  const wrong = useStudyStore((s) => s.wrong);
  const course = useDegree();
  const mine = subjectsOf(course);
  const weak = weakList(study, mine).slice(0, 5);
  return (
    <>
      <section className="mt-8" aria-labelledby="reais">
        <h2 id="reais" className="text-[18px] font-medium">
          No formato das provas nacionais
        </h2>
        <ul className={GRID}>
          <Way key={course} id="enade" name="ENADE" text="A parte específica do seu curso, com o conteúdo que o Inep publicou para 2026: questões de marcar e uma para escrever, que você corrige com a resposta modelo." size="30 de marcar e 1 discursiva, 2 h 40 min" make={(c) => ENADE(c as CourseId)} options={{ label: 'Curso', list: [...DEGREE_IDS].sort((a, b) => Number(b === course) - Number(a === course)).map((id) => [id, DEGREES[id].name]) }} />
          <Way id="poscomp" name="POSCOMP" text={`O exame de entrada no mestrado: ${POSCOMP.map(([name, n]) => `${n} de ${name.toLowerCase()}`).join(', ').replace(/, (?=[^,]*$)/, ' e ')}.`} size="70 questões, 4 horas" make={() => ofModel('poscomp')} />
          <Way id="escrita" name="Prova discursiva" text={`Escreva, compare com a resposta modelo e marque os pontos que acertou. São ${ESSAYS.length} questões no banco.`} size="3 questões, 1 hora" make={() => ofModel('escrita', undefined, { count: 3, minutes: 60 })} />
        </ul>
      </section>
      <section className="mt-8" aria-labelledby="recorte">
        <h2 id="recorte" className="text-[18px] font-medium">
          Por parte do curso
        </h2>
        <ul className={GRID}>
          <Way id="area" name="De uma área" text="Todas as matérias da área, misturadas." size="20 questões, 50 min" make={(a) => ofArea(a as AreaId)} options={{ label: 'Área', list: Object.entries(AREAS).map(([id, a]) => [id, a.name]) }} />
          {course ? (
            <Way key={course} id="periodo" name="De um período" text={`As matérias daquele período de ${DEGREES[course].name}, misturadas.`} size="20 questões, 50 min" make={(p) => ofPeriod(course, Number(p))} options={{ label: 'Período', list: DEGREES[course].periods.map((_, i) => [String(i + 1), `${i + 1}º período`]) }} />
          ) : (
            <Way id="ano" name="De um ano do curso" text="As matérias daquele ano do curso, misturadas." size="20 questões, 50 min" make={(y) => ofYear(Number(y))} options={{ label: 'Ano', list: [1, 2, 3, 4].map((y) => [String(y), `${y}º ano`]) }} />
          )}
          <Way id="leitura" name="Leitura de código" text="Leia o programa e diga o que ele mostra, sem rodar." size="10 questões, 20 min" make={(l) => ofModel('leitura', undefined, { count: 10, minutes: 20, langs: [l as Lang] })} options={{ label: 'Linguagem', list: Object.entries(LANGS) }} />
        </ul>
      </section>
      <section className="mt-8" aria-labelledby="ritmo">
        <h2 id="ritmo" className="text-[18px] font-medium">
          Pelo que você precisa agora
        </h2>
        <ul className={GRID}>
          <Way id="fracos" name="Meus pontos fracos" text={weak.length ? `Onde você mais errou até aqui: ${weak.map((s) => s.name).join(', ')}.` : 'As matérias em que você mais erra, escolhidas pelo seu histórico.'} size="20 questões, 50 min" make={() => preset({ count: 20, minutes: 50, subjects: weak.map((s) => s.id) })} off={weak.length ? undefined : 'Abre quando houver uma matéria com 5 respostas e menos de 80% de acerto.'} />
          <Way id="erros" name="Revisão dos meus erros" text="As últimas questões que você errou, em forma de prova. As certas saem da lista." size={wrong.length ? `${Math.min(20, wrong.length)} ${wrong.length === 1 ? 'questão' : 'questões'}, sem limite de tempo` : 'Até 20 questões, sem limite de tempo'} make={() => ofModel('erros', undefined, { minutes: 0, ids: wrong.slice(0, 20) })} off={wrong.length ? undefined : 'Nenhum erro guardado neste navegador.'} />
          <Way id="vidas" name="Três vidas" text="Uma questão por vez, cada vez mais difícil. A prova acaba no terceiro erro." size="Até 60 questões, sem limite de tempo" make={() => ofModel('vidas')} />
          <Way id="desafio" name="Desafio do dia" text="As mesmas cinco questões para todo mundo do seu curso. Combine com a turma e compare." size="5 questões, 10 min" make={() => DAILY(today(), course)} />
          <Way id="relampago" name="Relâmpago" text="Para o intervalo: menos de um minuto por questão." size="10 questões, 8 min" make={() => preset({ count: 10, minutes: 8, subjects: mine })} />
          <Way id="dificeis" name="Só as difíceis" text="Questões de análise, com afirmações para julgar e contas." size="20 questões, 1 hora" make={() => preset({ count: 20, minutes: 60, levels: [3], subjects: mine })} />
          <Way id="maratona" name="Maratona" text="Todas as matérias do curso e todos os níveis, para treinar o fôlego." size="100 questões, 5 horas" make={() => preset({ count: 100, minutes: 300, subjects: mine })} />
        </ul>
      </section>
    </>
  );
}

function Setup() {
  const exams = useStudyStore((s) => s.study.exams);
  const course = useDegree();
  const [practical, setPractical] = useState(false);
  const [subjects, setSubjects] = useState<SubjectId[]>(() => subjectsOf(course));
  const [levels, setLevels] = useState<Level[]>([1, 2, 3]);
  const [langs, setLangs] = useState<Lang[]>(ALL_LANGS);
  const [count, setCount] = useState(20);
  const [codes, setCodes] = useState(3);
  const [minutes, setMinutes] = useState(40);
  const [seed] = useState(newSeed);
  const [one, setOne] = useState<SubjectId>('algoritmos');
  const config: ExamConfig = practical ? { kind: 'pratico', subjects: ALL_SUBJECTS, levels, langs, count: codes, minutes, seed } : { kind: 'livre', subjects, levels, langs, count, minutes, seed };
  const fine = config.subjects.length > 0 && levels.length > 0 && langs.length > 0;
  const open = (c: ExamConfig) => go(`/simulado?prova=${toCode(c)}`);
  const running = load();
  return (
    <>
      <Title lead="Provas de marcar, de escrever e de código. Cada uma é sorteada na hora.">Simulados</Title>
      {running && fromCode(running.code) && (
        <div className={`${CARD} mb-5 flex flex-wrap items-center gap-4`}>
          <p className="flex-1 text-[15px]">Você tem uma prova aberta: {examTitle(fromCode(running.code)!)}.</p>
          <a className={PRIMARY} href={`#/simulado?prova=${running.code}`}>
            Continuar a prova
          </a>
        </div>
      )}
      <div className="grid lg:grid-cols-2 gap-5">
        <section className={CARD}>
          <h2 className="text-[18px] font-medium">Simulado completo</h2>
          <p className="mt-1.5 text-[15px] text-ink-2">40 questões de {course ? DEGREES[course].name : 'todas as matérias'}, em 3 horas. Com 70% de acerto, vale certificado.</p>
          <button type="button" className={`${PRIMARY} mt-4`} data-testid="exam-full" onClick={() => open(FULL(undefined, course))}>
            Começar o completo
          </button>
        </section>
        <section className={CARD}>
          <h2 className="text-[18px] font-medium">Prova de uma matéria</h2>
          <p className="mt-1.5 text-[15px] text-ink-2">10 questões em 30 minutos. Com 70% e 10 aulas terminadas, vale o certificado da matéria.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <select aria-label="Matéria" value={one} onChange={(e) => isSubject(e.target.value) && setOne(e.target.value)} className={`${FIELD} flex-1`}>
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <button type="button" className={PRIMARY} onClick={() => open(OF_SUBJECT(one))}>
              Começar
            </button>
          </div>
        </section>
      </div>
      <Ways />
      <section className={`${CARD} mt-8 space-y-6`} aria-labelledby="montar">
        <div className="flex flex-wrap items-center gap-4">
          <h2 id="montar" className="text-[18px] font-medium flex-1">
            Montar um simulado
          </h2>
          <div className="flex gap-2">
            {[false, true].map((p) => (
              <button key={String(p)} type="button" aria-pressed={practical === p} className={practical === p ? PRIMARY : PLAIN} onClick={() => setPractical(p)}>
                {p ? 'De código' : 'De marcar'}
              </button>
            ))}
          </div>
        </div>
        {!practical && <SubjectPicker value={subjects} onChange={setSubjects} />}
        <div className="flex flex-wrap gap-8">
          <Levels value={levels} onChange={setLevels} />
          <Langs value={langs} onChange={setLangs} label={practical ? 'Linguagens da prova' : undefined} />
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <label className="text-[13px]">
            <span className="block text-ink-2 mb-2">{practical ? 'Exercícios' : 'Questões'}</span>
            <select value={practical ? codes : count} onChange={(e) => (practical ? setCodes : setCount)(Number(e.target.value))} className={FIELD}>
              {(practical ? [2, 3, 5, 8] : [5, 10, 20, 35, 50, 80]).map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <label className="text-[13px]">
            <span className="block text-ink-2 mb-2">Tempo</span>
            <select value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className={FIELD}>
              {[0, 10, 20, 40, 60, 90, 120, 180].map((n) => (
                <option key={n} value={n}>
                  {n ? `${n} minutos` : 'Sem limite'}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className={PRIMARY} disabled={!fine} data-testid="exam-start" onClick={() => open(config)}>
            Começar
          </button>
          {fine && <CopyLink config={config} label="Copiar link para a turma" />}
        </div>
        <p className="text-[13px] text-ink-2">Quem abre o mesmo link faz a mesma prova. O professor vê o resultado de cada aluno no painel dele.</p>
      </section>
      {exams.length > 0 && (
        <section className={`${CARD} mt-5`} aria-labelledby="feitos">
          <h2 id="feitos" className="text-[18px] font-medium mb-3">
            Simulados feitos
          </h2>
          <ExamList exams={exams.slice(0, 15)} />
        </section>
      )}
    </>
  );
}

export function ExamList({ exams }: { exams: ReturnType<typeof useStudyStore.getState>['study']['exams'] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[480px] text-left text-[14px] tabular-nums">
        <thead className="text-ink-2 text-[13px]">
          <tr>
            {['Prova', 'Acertos', 'Nota', 'Tempo', 'Quando'].map((h) => (
              <th key={h} className="font-normal py-2 pr-4">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {exams.map((e) => (
            <tr key={e.id} className="border-t border-line">
              <td className="py-2.5 pr-4">
                {modelOf(e.subject) ?? KIND_NAME[e.kind]}
                {e.subject && isSubject(e.subject) ? `: ${SUBJECT[e.subject].name}` : ''}
              </td>
              <td className="pr-4">
                {e.hits} de {e.total}
              </td>
              <td className="pr-4">{percent(e)}%</td>
              <td className="pr-4">{spent(e.seconds)}</td>
              <td>{new Date(e.at).toLocaleDateString('pt-BR')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Exam({ config, code }: { config: ExamConfig; code: string }) {
  const practical = config.kind === 'pratico';
  const questions = useMemo(() => (practical ? [] : buildExam(config)), [config, practical]);
  const items = useMemo(() => (practical ? buildPractice(config) : []), [config, practical]);
  const essays = useMemo(() => buildEssays(config), [config]);
  const lives = config.model === 'vidas';
  const written = config.model === 'escrita';
  const total = practical ? items.length : questions.length + essays.length;
  const [run, setRun] = useState<Running | null>(() => {
    const old = load();
    return old?.code === code ? old : null;
  });
  const [at, setAt] = useState(() => (lives && run ? Object.keys(run.picked).length : 0));
  const [now, setNow] = useState(Date.now());
  const [result, setResult] = useState<{ hits: number; seconds: number } | null>(run?.ended === undefined ? null : { hits: 0, seconds: run.ended });
  const [saved, setSaved] = useState(false);
  const [asking, setAsking] = useState(false);
  const change = (r: Running) => (setRun(r), store(r));

  const seconds = run ? Math.max(0, Math.floor((now - run.began) / 1000)) : 0;
  const left = config.minutes * 60 - seconds;
  const answeredIn = (r: Running) => questions.filter((_, i) => r.picked[i] !== undefined).length;
  const hitsOf = (r: Running) => questions.filter((q, i) => r.picked[i] === q.right).length;
  const finishExam = () => {
    if (!run || result) return;
    const used = Math.min(seconds, config.minutes ? config.minutes * 60 : 86_400);
    // A discursiva só tem nota depois que a pessoa se corrige
    if (written) {
      change({ ...run, ended: used });
      setResult({ hits: 0, seconds: used });
      document.querySelector('[data-scroll]')?.scrollTo(0, 0);
      return;
    }
    const hits = practical ? run.passed.length : hitsOf(run);
    if (!practical) questions.forEach((q, i) => run.picked[i] !== undefined && answer(q, run.picked[i] === q.right));
    recordExam({ id: run.id, kind: config.kind, subject: examTag(config), hits, total: practical ? total : lives ? answeredIn(run) : questions.length, seconds: used });
    setResult({ hits, seconds: used });
    store(null);
    document.querySelector('[data-scroll]')?.scrollTo(0, 0);
  };
  useEffect(() => {
    if (!run || result) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [run, result]);
  useEffect(() => {
    if (run && !result && config.minutes && left <= 0) finishExam();
  });

  if (!total) {
    return (
      <>
        <Title>Prova vazia</Title>
        <p className="text-[15px]">Nenhuma questão combina com esse filtro.</p>
        <a href="#/simulado" className={`${PLAIN} mt-4`}>
          Montar outra
        </a>
      </>
    );
  }
  if (!run) {
    const other = load();
    return (
      <>
        <Title>{examTitle(config)}</Title>
        <div className={`${CARD} max-w-[640px] space-y-4 text-[15px]`}>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              {practical && `${total} ${total === 1 ? 'exercício' : 'exercícios de código'} em ${[...new Set(items.map((i) => LANGS[i.lang]))].join(', ')}.`}
              {!practical && [questions.length && `${lives ? 'Até ' : ''}${questions.length} ${questions.length === 1 ? 'questão' : 'questões'} de marcar`, essays.length && `${essays.length} ${essays.length === 1 ? 'questão' : 'questões'} de escrever`].filter(Boolean).join(' e ') + '.'}
            </li>
            <li>{config.minutes ? `${config.minutes} minutos. O relógio não para se você sair da página.` : 'Sem limite de tempo.'}</li>
            <li>{practical ? 'Rode quantas vezes quiser. Vale o exercício que passar em todos os testes.' : lives ? 'A explicação aparece logo depois de cada resposta. O terceiro erro encerra a prova.' : 'As respostas e as explicações aparecem no final.'}</li>
            {essays.length > 0 && <li>Na questão de escrever, você se corrige: compara com a resposta modelo e marca os pontos que acertou.</li>}
          </ul>
          {other && other.code !== code && <p className="text-warn-ink">Há outra prova aberta. Começar esta descarta a outra.</p>}
          <div className="flex flex-wrap gap-3">
            <button type="button" className={PRIMARY} data-testid="exam-go" onClick={() => (setNow(Date.now()), change({ code, id: crypto.randomUUID(), began: Date.now(), picked: {}, flags: [], passed: [] }))}>
              Começar agora
            </button>
            <CopyLink config={config} />
          </div>
        </div>
      </>
    );
  }
  if (result) {
    const marked = questions.map((q, i) => ({ q, i })).filter(({ i }) => !lives || run.picked[i] !== undefined);
    const given = (i: number) => run.points?.[i]?.length ?? 0;
    const maxPoints = essays.reduce((s, e) => s + e.points.length, 0);
    const myPoints = essays.reduce((s, _, i) => s + given(i), 0);
    const of = practical ? total : written ? maxPoints : marked.length;
    const hits = written ? myPoints : result.hits;
    const score = percent({ hits, total: of });
    const bySubject = [...new Set(marked.map(({ q }) => q.subject))].map((s) => {
      const mine = marked.filter((x) => x.q.subject === s);
      return { s, total: mine.length, hits: mine.filter(({ q, i }) => run.picked[i] === q.right).length };
    });
    const pass = score >= 70 && (config.kind === 'completo' || config.kind === 'materia');
    return (
      <>
        {written && !saved ? (
          <Title lead="Leia a resposta modelo de cada questão e marque os pontos que a sua resposta cobriu. Seja justo: a nota é para você.">Hora de corrigir</Title>
        ) : (
          <Title lead={`${hits} de ${of}${written ? ' pontos' : ''} em ${spent(result.seconds)}.${pass ? ' Nota suficiente para o certificado.' : ''}`}>{lives ? `Você acertou ${hits}` : `Você fez ${score}%`}</Title>
        )}
        <div className={`flex flex-wrap gap-3 mb-6 ${written && !saved ? 'hidden' : ''}`}>
          {pass && (
            <a href="#/medalhas" className={PRIMARY}>
              Ver certificado
            </a>
          )}
          {!config.ids && (
            <button type="button" className={pass ? PLAIN : PRIMARY} onClick={() => go(`/simulado?prova=${toCode({ ...config, seed: newSeed() })}`)}>
              Fazer outra igual
            </button>
          )}
          <CopyLink config={config} />
          <a href="#/simulado" className={PLAIN}>
            Voltar aos simulados
          </a>
        </div>
        {bySubject.length > 1 && (
          <section className={`${CARD} mb-6`}>
            <h2 className="text-[17px] font-medium mb-4">Por matéria</h2>
            <ul className="grid sm:grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-3">
              {bySubject.map((b) => (
                <li key={b.s} className="text-[14px]">
                  <div className="flex justify-between gap-3 mb-1">
                    <a href={`#/materias/${b.s}`} className="hover:underline">
                      {SUBJECT[b.s].name}
                    </a>
                    <span className="tabular-nums text-ink-2">
                      {b.hits} de {b.total}
                    </span>
                  </div>
                  <Bar label={SUBJECT[b.s].name} value={b.hits / b.total} />
                </li>
              ))}
            </ul>
          </section>
        )}
        {!practical && (
          <section className="space-y-5" aria-label="Correção">
            {marked.map(({ q, i }) => (
              <div key={q.id} className={CARD}>
                <QuestionCard q={q} picked={run.picked[i] ?? null} reveal number={`Questão ${i + 1}`} />
              </div>
            ))}
            {essays.map((e, i) => (
              <div key={e.title} className={CARD}>
                <EssayReview essay={e} text={run.texts?.[i] ?? ''} ticks={run.points?.[i] ?? []} number={`Questão ${questions.length + i + 1}`} onChange={saved ? undefined : (list) => {
                  const next = { ...run, points: { ...run.points, [i]: list } };
                  setRun(next);
                  if (written) store(next);
                }} />
              </div>
            ))}
            {essays.length > 0 && !written && (
              <p className="text-[14px] text-ink-2 tabular-nums" role="status">
                Na discursiva, você se deu {myPoints} de {maxPoints} pontos. Essa parte não entra na porcentagem.
              </p>
            )}
            {written && !saved && (
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  className={PRIMARY}
                  data-testid="essay-save"
                  onClick={() => {
                    recordExam({ id: run.id, kind: config.kind, subject: examTag(config), hits: myPoints, total: maxPoints, seconds: result.seconds });
                    setSaved(true);
                    store(null);
                    document.querySelector('[data-scroll]')?.scrollTo(0, 0);
                  }}
                >
                  Guardar a nota
                </button>
                <span className="text-[14px] text-ink-2 tabular-nums" role="status">
                  {myPoints} de {maxPoints} pontos
                </span>
              </div>
            )}
          </section>
        )}
      </>
    );
  }

  if (lives) {
    const lost = answeredIn(run) - hitsOf(run);
    const q = questions[at];
    const mine = q && run.picked[at];
    const over = lost >= LIVES || at >= questions.length - 1;
    return (
      <div>
        <div className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-2">
          <h1 className="text-[20px] font-semibold flex-1">{examTitle(config)}</h1>
          <span className="text-[15px] tabular-nums" role="status">
            {hitsOf(run)} {hitsOf(run) === 1 ? 'certa' : 'certas'}
          </span>
          <span className="flex gap-1" role="img" aria-label={`${LIVES - lost} de ${LIVES} vidas`}>
            {Array.from({ length: LIVES }, (_, i) => (
              <Heart key={i} className={`w-5 h-5 ${i < LIVES - lost ? 'text-danger-ink fill-current' : 'text-ink-3'}`} />
            ))}
          </span>
        </div>
        {q && (mine !== undefined || lost < LIVES) && (
          <div className={CARD}>
            <QuestionCard key={q.id} q={q} picked={mine ?? null} reveal={mine !== undefined} number={`Questão ${at + 1}`} onPick={(i) => mine === undefined && change({ ...run, picked: { ...run.picked, [at]: i } })} />
          </div>
        )}
        <div className="mt-4 flex flex-wrap gap-3">
          {(mine !== undefined || !q || lost >= LIVES) && (
            <button type="button" className={PRIMARY} data-testid="lives-next" onClick={() => (over ? finishExam() : setAt(at + 1))}>
              {over ? 'Ver o resultado' : 'Próxima'}
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
          {!over && answeredIn(run) > 0 && (
            <button type="button" className={PLAIN} onClick={finishExam}>
              Parar aqui
            </button>
          )}
        </div>
      </div>
    );
  }

  const essayDone = (i: number) => (run.texts?.[i] ?? '').trim().length > 0;
  const answered = practical ? run.passed.length : Object.keys(run.picked).length + essays.filter((_, i) => essayDone(i)).length;
  const essayAt = at - questions.length;
  return (
    <div>
      <div className="sticky top-0 z-10 -mx-5 lg:-mx-8 px-5 lg:px-8 py-3 mb-5 bg-canvas border-b border-line flex flex-wrap items-center gap-x-5 gap-y-2">
        <span className="text-[15px] font-medium flex-1">{examTitle(config)}</span>
        <span className="text-[14px] text-ink-2 tabular-nums">
          {answered} de {total} {practical ? 'resolvidos' : 'respondidas'}
        </span>
        <span className={`text-[15px] tabular-nums inline-flex items-center gap-1.5 ${config.minutes && left < 300 ? 'text-warn-ink' : ''}`} role="timer" aria-label={config.minutes ? 'Tempo que falta' : 'Tempo de prova'}>
          <Clock className="w-4 h-4" />
          {clock(config.minutes ? Math.max(0, left) : seconds)}
        </span>
        {asking ? (
          <span className="flex items-center gap-2">
            <span className="text-[14px]">{answered < total ? `Faltam ${total - answered}.` : 'Tudo respondido.'}</span>
            <button type="button" className={PRIMARY} data-testid="exam-end-yes" onClick={finishExam}>
              Entregar
            </button>
            <button type="button" className={PLAIN} onClick={() => setAsking(false)}>
              Continuar
            </button>
          </span>
        ) : (
          <button type="button" className={PLAIN} data-testid="exam-end" onClick={() => setAsking(true)}>
            Entregar a prova
          </button>
        )}
      </div>
      <nav aria-label="Questões" className="flex flex-wrap gap-1.5 mb-5">
        {Array.from({ length: total }, (_, i) => {
          const done = practical ? run.passed.includes(i) : i >= questions.length ? essayDone(i - questions.length) : run.picked[i] !== undefined;
          return (
            <button key={i} type="button" aria-current={i === at ? 'step' : undefined} aria-label={`${practical ? 'Exercício' : 'Questão'} ${i + 1}${done ? ', feita' : ''}${run.flags.includes(i) ? ', marcada para rever' : ''}`} onClick={() => setAt(i)} className={`relative w-9 h-9 rounded-md text-[13px] tabular-nums ${i === at ? 'ring-2 ring-accent' : ''} ${done ? 'bg-accent-solid text-white' : 'bg-raised'}`}>
              {i + 1}
              {run.flags.includes(i) && <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-warn" />}
            </button>
          );
        })}
      </nav>
      <div className={CARD}>
        {practical ? (
          items.map((item, i) => (
            <div key={i} hidden={i !== at}>
              <h2 className="text-[19px] font-medium mb-3">
                {item.problem.title} em {LANGS[item.lang]}
              </h2>
              <ProblemPanel item={item} exam onResult={(ok) => ok && !run.passed.includes(i) && change({ ...run, passed: [...run.passed, i] })} />
            </div>
          ))
        ) : essayAt >= 0 ? (
          <EssayAnswer key={essayAt} essay={essays[essayAt]} number={`Questão ${at + 1}`} text={run.texts?.[essayAt] ?? ''} onChange={(text) => change({ ...run, texts: { ...run.texts, [essayAt]: text } })} />
        ) : (
          <QuestionCard q={questions[at]} picked={run.picked[at] ?? null} reveal={false} number={`Questão ${at + 1}`} onPick={(i) => change({ ...run, picked: { ...run.picked, [at]: i } })} />
        )}
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" className={PLAIN} disabled={at === 0} onClick={() => setAt(at - 1)}>
          <ArrowLeft className="w-4 h-4" />
          Anterior
        </button>
        <button type="button" className={PLAIN} aria-pressed={run.flags.includes(at)} onClick={() => change({ ...run, flags: run.flags.includes(at) ? run.flags.filter((x) => x !== at) : [...run.flags, at] })}>
          <Flag className="w-4 h-4" />
          {run.flags.includes(at) ? 'Tirar a marca' : 'Marcar para rever'}
        </button>
        <button type="button" className={at === total - 1 ? PLAIN : PRIMARY} disabled={at === total - 1} data-testid="exam-next" onClick={() => setAt(at + 1)}>
          Próxima
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export function ExamPage() {
  const { query } = useRoute();
  const code = query.get('prova');
  const config = useMemo(() => (code ? fromCode(code) : null), [code]);
  if (code && config) return <Exam key={code} code={code} config={config} />;
  return (
    <>
      {code && <p className="mb-4 text-[15px] text-warn-ink">Este link de prova está incompleto. Peça de novo ou monte uma prova aqui.</p>}
      <Setup />
    </>
  );
}
