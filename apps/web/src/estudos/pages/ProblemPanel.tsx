import { useState } from 'react';
import { Check, LoaderCircle, Play, X } from 'lucide-react';
import type { Outcome, Table } from '../code/engine.js';
import { argsFor, equal, solution, starter, type CodeLang, type Problem } from '../code/problems.js';
import { runCode } from '../code/run.js';
import { SCHEMA, type SqlProblem } from '../code/sql.js';
import type { Practice } from '../exam.js';
import { finish, saveCode, useStudyStore } from '../store.js';
import { Code, EditorBox, LevelTag, OutcomeView, PLAIN, PRIMARY, ResultTable } from '../ui.js';
import { SchemaList } from '../viz/sistemas.js';

interface Report {
  ok: boolean;
  error?: string;
  line?: number | null;
  output?: string;
  cases?: Array<{ ok: boolean; args: string; got: string; want: string; error?: string }>;
  tables?: { got: Table | null; want: Table };
}
const text = (v: unknown): string => (typeof v === 'string' ? `"${v}"` : typeof v === 'boolean' ? (v ? 'verdadeiro' : 'falso') : v === undefined ? 'nada' : JSON.stringify(v));

async function check(problem: Problem, lang: CodeLang, code: string): Promise<Report> {
  const out = await runCode({ lang, code, call: { fn: problem.fn, inPlace: problem.inPlace, cases: problem.tests.map((t) => argsFor(lang, t)) } });
  if (out.error) return { ok: false, error: out.error.message, line: out.error.line ?? null, output: out.output };
  const cases = problem.tests.map((t, i) => {
    const want = problem.answer(...structuredClone(t));
    const got = out.results?.[i];
    const boolean = typeof want === 'boolean' && typeof got?.value === 'number' ? Boolean(got.value) : got?.value;
    return { ok: !got?.error && equal(got?.value, want), args: t.map(text).join(', '), got: text(boolean), want: text(want), error: got?.error };
  });
  const bad = out.results?.find((r) => r.error);
  return { ok: cases.every((c) => c.ok), cases, line: bad?.line ?? null, output: out.output };
}
const rows = (t: Table, ordered: boolean) => {
  const list = t.rows.map((r) => JSON.stringify(r));
  return JSON.stringify(ordered ? list : list.sort());
};
async function checkSql(problem: SqlProblem, code: string): Promise<Report> {
  const [mine, right]: Outcome[] = [await runCode({ lang: 'sql', code, setup: SCHEMA }), await runCode({ lang: 'sql', code: problem.solution, setup: SCHEMA })];
  const want = right.tables![0];
  if (mine.error) return { ok: false, error: mine.error.message };
  const got = mine.tables?.at(-1) ?? null;
  return { ok: got !== null && got.columns.length === want.columns.length && rows(got, !!problem.ordered) === rows(want, !!problem.ordered), tables: { got, want } };
}

/** Exercício com editor e testes. No simulado, não mostra dica nem solução. */
export function ProblemPanel({ item, exam = false, onResult }: { item: Practice; exam?: boolean; onResult?: (ok: boolean) => void }) {
  const { problem, lang } = item;
  const key = `${problem.id}:${lang}`;
  const start = lang === 'sql' ? '' : starter(problem as Problem, lang);
  const [code, setCode] = useState(() => (exam ? start : (useStudyStore.getState().code[key] ?? start)));
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<Report | null>(null);
  const [help, setHelp] = useState<'tip' | 'solution' | null>(null);
  const run = async () => {
    if (busy) return;
    setBusy(true);
    const r = lang === 'sql' ? await checkSql(problem as SqlProblem, code) : await check(problem as Problem, lang, code);
    setReport(r);
    setBusy(false);
    if (r.ok) finish('codigo', key);
    onResult?.(r.ok);
  };
  return (
    <div className="grid xl:grid-cols-[minmax(280px,1fr)_minmax(0,1.5fr)] gap-6">
      <div className="space-y-4 min-w-0">
        <LevelTag level={problem.level} />
        <p className="text-[16px] leading-relaxed">{problem.ask}</p>
        {lang === 'sql' ? (
          <SchemaList />
        ) : (
          <div className="text-[14px]">
            <p className="text-ink-2 mb-1">Exemplos</p>
            <ul className="font-mono-tech text-[13px] space-y-1">
              {(problem as Problem).tests.slice(0, 2).map((t, i) => (
                <li key={i} className="break-words">
                  {(problem as Problem).fn}({t.map(text).join(', ')}) → {text((problem as Problem).answer(...structuredClone(t)))}
                </li>
              ))}
            </ul>
            {lang === 'c' && (problem as Problem).params.some(([, t]) => t === 'int[]') && <p className="mt-2 text-ink-2 text-[13px]">Em C, n é o tamanho do vetor.{(problem as Problem).inPlace ? ' Mude o próprio vetor, sem devolver nada.' : ''}</p>}
          </div>
        )}
        {!exam && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <button type="button" className={PLAIN} aria-expanded={help === 'tip'} onClick={() => setHelp(help === 'tip' ? null : 'tip')}>
                Dica
              </button>
              <button type="button" className={PLAIN} aria-expanded={help === 'solution'} onClick={() => setHelp(help === 'solution' ? null : 'solution')}>
                Ver uma solução
              </button>
            </div>
            {help === 'tip' && <p className="text-[14px] rounded-lg bg-raised p-4">{problem.tip}</p>}
            {help === 'solution' && <Code lang={lang} text={lang === 'sql' ? (problem as SqlProblem).solution : solution(problem as Problem, lang)} />}
          </div>
        )}
      </div>
      <div className="min-w-0 space-y-3">
        <EditorBox
          lang={lang}
          code={code}
          line={report?.line ?? null}
          onChange={(c) => {
            setCode(c);
            if (!exam) saveCode(key, c);
          }}
          onRun={() => void run()}
        />
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" data-testid="run-tests" className={PRIMARY} disabled={busy || !code.trim()} onClick={() => void run()}>
            {busy ? <LoaderCircle className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            Rodar e conferir
          </button>
          <button type="button" className={PLAIN} onClick={() => (setCode(start), setReport(null), exam || saveCode(key, start))}>
            Recomeçar
          </button>
          <span className="text-[13px] text-ink-2 max-md:hidden">Ctrl + Enter também roda</span>
        </div>
        {report && (
          <div role="status" data-testid="report" className="space-y-3">
            <p className={`text-[16px] font-medium flex items-center gap-2 ${report.ok ? 'text-ok-ink' : 'text-danger-ink'}`}>
              {report.ok ? <Check className="w-5 h-5" /> : <X className="w-5 h-5" />}
              {report.ok ? 'Passou em todos os testes.' : report.error ? 'O programa não rodou.' : 'Ainda não.'}
            </p>
            {report.error && (
              <p className="text-[14px]">
                {report.line ? `Linha ${report.line}: ` : ''}
                {report.error}
              </p>
            )}
            {report.cases && (
              <ul className="text-[13px] font-mono-tech space-y-2">
                {report.cases.map((c, i) => (
                  <li key={i} className="flex gap-2">
                    {c.ok ? <Check aria-label="Passou" className="w-4 h-4 mt-0.5 shrink-0 text-ok-ink" /> : <X aria-label="Falhou" className="w-4 h-4 mt-0.5 shrink-0 text-danger-ink" />}
                    <span className="break-words min-w-0">
                      {(problem as Problem).fn}({c.args}) {c.ok ? `→ ${c.got}` : c.error ? `: ${c.error}` : `deu ${c.got}, e o certo é ${c.want}`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {report.tables && (
              <div className="grid sm:grid-cols-2 gap-6">
                <div>
                  <p className="text-[13px] text-ink-2 mb-1">Sua consulta</p>
                  {report.tables.got ? <ResultTable table={report.tables.got} /> : <p className="text-[13px]">Nenhuma tabela devolvida.</p>}
                </div>
                {!report.ok && (
                  <div>
                    <p className="text-[13px] text-ink-2 mb-1">O esperado</p>
                    <ResultTable table={report.tables.want} />
                  </div>
                )}
              </div>
            )}
            {report.output && <OutcomeView outcome={{ output: report.output }} />}
          </div>
        )}
      </div>
    </div>
  );
}
