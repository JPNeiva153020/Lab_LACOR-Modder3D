import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Clock, Copy, Flag } from 'lucide-react';
import { SUBJECT, SUBJECTS, isSubject } from '../bank/subjects.js';
import type { Lang, Level, SubjectId } from '../bank/types.js';
import { percent, type ExamKind } from '../data.js';
import { ALL_LANGS, ALL_SUBJECTS, FULL, LANGS, OF_SUBJECT, buildExam, buildPractice, fromCode, newSeed, toCode, type ExamConfig } from '../exam.js';
import { answer, recordExam, user, useStudyStore } from '../store.js';
import { Bar, CARD, FIELD, PLAIN, PRIMARY, Title, go, useRoute } from '../ui.js';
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

function Setup() {
  const exams = useStudyStore((s) => s.study.exams);
  const [practical, setPractical] = useState(false);
  const [subjects, setSubjects] = useState<SubjectId[]>(ALL_SUBJECTS);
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
      <Title lead="Provas de marcar no estilo do ENADE e provas de código. Cada prova é sorteada na hora.">Simulados</Title>
      {running && fromCode(running.code) && (
        <div className={`${CARD} mb-5 flex flex-wrap items-center gap-4`}>
          <p className="flex-1 text-[15px]">Você tem uma prova aberta: {KIND_NAME[fromCode(running.code)!.kind].toLowerCase()}.</p>
          <a className={PRIMARY} href={`#/simulado?prova=${running.code}`}>
            Continuar a prova
          </a>
        </div>
      )}
      <div className="grid lg:grid-cols-2 gap-5">
        <section className={CARD}>
          <h2 className="text-[18px] font-medium">Simulado completo</h2>
          <p className="mt-1.5 text-[15px] text-ink-2">35 questões de todas as matérias da grade, em 2 horas e meia. Com 70% de acerto, vale certificado.</p>
          <button type="button" className={`${PRIMARY} mt-4`} data-testid="exam-full" onClick={() => open(FULL())}>
            Começar o completo
          </button>
        </section>
        <section className={CARD}>
          <h2 className="text-[18px] font-medium">Prova de uma matéria</h2>
          <p className="mt-1.5 text-[15px] text-ink-2">10 questões em 30 minutos. Com 70% e as três aulas terminadas, vale o certificado da matéria.</p>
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
      <section className={`${CARD} mt-5 space-y-6`} aria-labelledby="montar">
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
                {KIND_NAME[e.kind]}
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
  const total = practical ? items.length : questions.length;
  const [run, setRun] = useState<Running | null>(() => {
    const old = load();
    return old?.code === code ? old : null;
  });
  const [at, setAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [result, setResult] = useState<{ hits: number; seconds: number } | null>(null);
  const [asking, setAsking] = useState(false);
  const change = (r: Running) => (setRun(r), store(r));

  const seconds = run ? Math.max(0, Math.floor((now - run.began) / 1000)) : 0;
  const left = config.minutes * 60 - seconds;
  const finishExam = () => {
    if (!run || result) return;
    const hits = practical ? run.passed.length : questions.filter((q, i) => run.picked[i] === q.right).length;
    const used = Math.min(seconds, config.minutes ? config.minutes * 60 : 86_400);
    if (!practical) questions.forEach((q, i) => run.picked[i] !== undefined && answer(q, run.picked[i] === q.right));
    recordExam({ id: run.id, kind: config.kind, subject: config.kind === 'materia' ? config.subjects[0] : null, hits, total, seconds: used });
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
        <Title>{config.kind === 'materia' ? `Prova de ${SUBJECT[config.subjects[0]].name}` : KIND_NAME[config.kind]}</Title>
        <div className={`${CARD} max-w-[640px] space-y-4 text-[15px]`}>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              {total} {practical ? (total === 1 ? 'exercício' : 'exercícios de código') : 'questões de marcar'}
              {practical ? ` em ${[...new Set(items.map((i) => LANGS[i.lang]))].join(', ')}` : ''}.
            </li>
            <li>{config.minutes ? `${config.minutes} minutos. O relógio não para se você sair da página.` : 'Sem limite de tempo.'}</li>
            <li>{practical ? 'Rode quantas vezes quiser. Vale o exercício que passar em todos os testes.' : 'As respostas e as explicações aparecem no final.'}</li>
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
    const score = percent({ hits: result.hits, total });
    const bySubject = [...new Set(questions.map((q) => q.subject))].map((s) => {
      const mine = questions.map((q, i) => ({ q, i })).filter((x) => x.q.subject === s);
      return { s, total: mine.length, hits: mine.filter(({ q, i }) => run.picked[i] === q.right).length };
    });
    const pass = score >= 70 && (config.kind === 'completo' || config.kind === 'materia');
    return (
      <>
        <Title lead={`${result.hits} de ${total} em ${spent(result.seconds)}.${pass ? ' Nota suficiente para o certificado.' : ''}`}>Você fez {score}%</Title>
        <div className="flex flex-wrap gap-3 mb-6">
          {pass && (
            <a href="#/medalhas" className={PRIMARY}>
              Ver certificado
            </a>
          )}
          <button type="button" className={pass ? PLAIN : PRIMARY} onClick={() => go(`/simulado?prova=${toCode({ ...config, seed: newSeed() })}`)}>
            Fazer outra igual
          </button>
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
            {questions.map((q, i) => (
              <div key={q.id} className={CARD}>
                <QuestionCard q={q} picked={run.picked[i] ?? null} reveal number={`Questão ${i + 1}`} />
              </div>
            ))}
          </section>
        )}
      </>
    );
  }

  const answered = practical ? run.passed.length : Object.keys(run.picked).length;
  return (
    <div>
      <div className="sticky top-0 z-10 -mx-5 lg:-mx-8 px-5 lg:px-8 py-3 mb-5 bg-canvas border-b border-line flex flex-wrap items-center gap-x-5 gap-y-2">
        <span className="text-[15px] font-medium flex-1">{config.kind === 'materia' ? SUBJECT[config.subjects[0]].name : KIND_NAME[config.kind]}</span>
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
          const done = practical ? run.passed.includes(i) : run.picked[i] !== undefined;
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
