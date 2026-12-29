import { Suspense, lazy, useEffect, useState, type ReactNode } from 'react';
import { LoaderCircle, Play } from 'lucide-react';
import type { Lang, Level } from './bank/types.js';
import type { Outcome, RunLang, Table } from './code/engine.js';
import { runCode } from './code/run.js';
import { LANGS, LEVELS } from './exam.js';
import type { ShowLang } from './lessons/parse.js';

export const PRIMARY = 'min-h-10 px-4 rounded-md bg-accent-solid hover:bg-accent-solid/85 text-white text-[14px] font-medium inline-flex items-center justify-center gap-2 disabled:opacity-50';
export const PLAIN = 'min-h-10 px-4 rounded-md bg-raised hover:bg-raised/70 text-[14px] inline-flex items-center justify-center gap-2 disabled:opacity-50';
export const FIELD = 'h-10 min-w-0 px-3 rounded-md bg-input border border-line text-[14px]';
export const CARD = 'rounded-lg bg-panel border border-line p-5 min-w-0';

export const go = (to: string) => {
  location.hash = to;
};

/** Parte do endereço depois do #, sem a barra: ['materias', 'redes']. */
export function useRoute(): { path: string[]; query: URLSearchParams } {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const on = () => setHash(location.hash);
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  const [path, query] = hash.replace(/^#\/?/, '').split('?');
  return { path: path.split('/').filter(Boolean), query: new URLSearchParams(query) };
}

export function Title({ children, lead, side }: { children: ReactNode; lead?: ReactNode; side?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end gap-x-6 gap-y-3">
      <div className="flex-1 min-w-[260px]">
        <h1 className="text-[34px] leading-[1.1] font-bold tracking-tight">{children}</h1>
        {lead && <p className="mt-1.5 text-[15px] text-ink-2 max-w-[70ch]">{lead}</p>}
      </div>
      {side}
    </header>
  );
}

export function Chips<T extends string | number>({ label, options, value, onChange }: { label: string; options: Array<[T, string]>; value: T[]; onChange: (v: T[]) => void }) {
  return (
    <fieldset>
      <legend className="text-[13px] text-ink-2 mb-2">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([id, text]) => {
          const on = value.includes(id);
          return (
            <button
              key={id}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? value.filter((v) => v !== id) : [...value, id])}
              className={`min-h-9 px-3 rounded-full text-[13px] border ${on ? 'bg-accent/15 border-accent text-ink' : 'border-line text-ink-2 hover:bg-raised'}`}
            >
              {text}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function Pick<T extends string | number>({ label, options, value, onChange }: { label: string; options: Array<[T, string]>; value: T; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap gap-1 p-1 rounded-lg bg-input border border-line">
      {options.map(([id, text]) => (
        <button key={id} type="button" role="radio" aria-checked={value === id} onClick={() => onChange(id)} className={`min-h-8 px-3 rounded-md text-[13px] ${value === id ? 'bg-accent-solid text-white' : 'text-ink-2 hover:text-ink'}`}>
          {text}
        </button>
      ))}
    </div>
  );
}

export function LevelTag({ level }: { level: Level }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] text-ink-2">
      <span className="flex gap-0.5 items-end" aria-hidden>
        {[1, 2, 3].map((n) => (
          <span key={n} className={`w-1 rounded-sm ${n <= level ? 'bg-accent' : 'bg-raised'}`} style={{ height: 4 + n * 3 }} />
        ))}
      </span>
      {LEVELS[level]}
    </span>
  );
}

export function Bar({ value, color = 'var(--color-accent)', label }: { value: number; color?: string; label: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100} className="h-1.5 rounded-full bg-raised overflow-hidden">
      <div className="h-full rounded-full" style={{ width: `${Math.min(1, value) * 100}%`, background: color }} />
    </div>
  );
}

const KEYWORDS: Record<Lang, RegExp> = {
  python: /\b(def|class|return|if|elif|else|for|while|in|not|and|or|import|from|lambda|nonlocal|None|True|False|print|range|try|except|raise|with|as|is|break|continue|pass)\b/,
  javascript: /\b(function|const|let|var|return|if|else|for|while|of|in|class|extends|new|this|true|false|null|undefined|async|await|try|catch|throw|break|continue|typeof|super)\b/,
  c: /\b(int|char|double|float|void|return|if|else|for|while|do|struct|const|sizeof|break|continue|switch|case|long|unsigned)\b/,
  java: /\b(int|char|double|boolean|void|return|if|else|for|while|class|interface|extends|implements|new|public|private|static|final|this|super|true|false|null|String|abstract|break)\b/,
  sql: /\b(SELECT|FROM|WHERE|GROUP|BY|ORDER|HAVING|JOIN|LEFT|INNER|ON|AS|COUNT|SUM|AVG|MIN|MAX|DISTINCT|LIMIT|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|PRIMARY|KEY|REFERENCES|NOT|NULL|AND|OR|IN|EXISTS|DESC|ASC|BEGIN|COMMIT|INDEX|IS|INTEGER|TEXT)\b/,
};
const SHOW: Partial<Record<ShowLang, string>> = {
  typescript: 'TypeScript', cpp: 'C++', csharp: 'C#', go: 'Go', rust: 'Rust', php: 'PHP', kotlin: 'Kotlin', swift: 'Swift', ruby: 'Ruby', r: 'R', html: 'HTML', css: 'CSS',
  bash: 'Terminal', prolog: 'Prolog', haskell: 'Haskell', json: 'JSON', yaml: 'YAML', assembly: 'Assembly',
};
/** Palavras comuns às linguagens que só aparecem para leitura. */
const COMMON =
  /\b(?:abstract|as|async|await|bool|boolean|break|case|catch|char|class|const|continue|data|def|default|defer|do|double|echo|else|end|enum|extends|false|final|float|fn|for|foreach|fun|func|function|go|guard|if|impl|implements|import|in|int|interface|let|long|match|mut|namespace|new|nil|null|override|package|private|protected|protocol|pub|public|range|readonly|record|return|static|std|string|String|struct|switch|this|throw|trait|true|try|type|union|unsafe|use|using|val|var|vector|virtual|void|when|where|while|yield)\b/;
const PLAIN_TEXT: ShowLang[] = ['texto', 'html', 'css', 'json', 'yaml', 'bash'];
/** Código só para ler, com cores. Não precisa carregar o editor. */
export function Code({ lang, text }: { lang: ShowLang; text: string }) {
  const words = (KEYWORDS as Partial<Record<ShowLang, RegExp>>)[lang] ?? (PLAIN_TEXT.includes(lang) ? /(?!)/ : COMMON);
  const comment = ['python', 'ruby', 'r', 'yaml', 'bash'].includes(lang) ? '#[^\\n]*' : lang === 'sql' || lang === 'haskell' ? '--[^\\n]*' : lang === 'prolog' ? '%[^\\n]*' : lang === 'assembly' ? ';[^\\n]*' : lang === 'texto' ? '(?!)' : '//[^\\n]*';
  const parts = text.split(new RegExp(`(${comment}|"(?:[^"\\\\\\n]|\\\\.)*"|'(?:[^'\\\\\\n]|\\\\.)*'|${words.source.replace(/^\\b\((?!\?)/, '\\b(?:')}|\\b\\d+(?:\\.\\d+)?\\b)`));
  return (
    <pre tabIndex={0} aria-label={lang === 'texto' ? 'Desenho' : `Código em ${(LANGS as Partial<Record<ShowLang, string>>)[lang] ?? SHOW[lang]}`} className="rounded-md bg-[#111317] text-[#c9d1d9] p-4 text-[13px] leading-relaxed overflow-x-auto font-mono-tech">
      <code>
        {parts.map((part, i) => {
          if (i % 2 === 0) return part;
          const color = /^(#|\/\/|--|%|;)/.test(part) ? '#8b949e' : /^["']/.test(part) ? '#a5d6a7' : /^\d/.test(part) ? '#f0b37e' : '#7fb0fb';
          return (
            <span key={i} style={{ color }}>
              {part}
            </span>
          );
        })}
      </code>
    </pre>
  );
}

const Editor = lazy(() => import('./code/Editor.js'));
export function EditorBox(props: { lang: RunLang; code: string; line?: number | null; onChange: (c: string) => void; onRun: () => void; height?: string }) {
  return (
    <div className={`${props.height ?? 'h-[340px]'} rounded-md overflow-hidden bg-[#111317]`}>
      <Suspense fallback={<p className="p-4 text-[13px] text-[#8b949e]">Abrindo o editor…</p>}>
        <Editor {...props} />
      </Suspense>
    </div>
  );
}

export function ResultTable({ table }: { table: Table }) {
  return (
    <div className="overflow-x-auto">
      <table className="text-[13px] tabular-nums text-left">
        <thead>
          <tr>
            {table.columns.map((c, i) => (
              <th key={i} className="font-medium pr-6 py-1.5 border-b border-line">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, i) => (
            <tr key={i}>
              {row.map((v, k) => (
                <td key={k} className="pr-6 py-1.5 border-b border-line">
                  {v === null ? <span className="text-ink-3">NULL</span> : String(v)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!table.rows.length && <p className="py-2 text-[13px] text-ink-2">Nenhuma linha.</p>}
    </div>
  );
}

export function OutcomeView({ outcome }: { outcome: Outcome }) {
  return (
    <div className="space-y-3" role="status">
      {outcome.error && (
        <p className="text-[13px] text-danger-ink">
          {outcome.error.line ? `Linha ${outcome.error.line}: ` : ''}
          {outcome.error.message}
        </p>
      )}
      {outcome.output && <pre className="text-[13px] font-mono-tech whitespace-pre-wrap break-words max-h-72 overflow-y-auto">{outcome.output}</pre>}
      {outcome.tables?.map((t, i) => <ResultTable key={i} table={t} />)}
      {!outcome.error && !outcome.output && !outcome.tables?.length && !outcome.results && <p className="text-[13px] text-ink-2">Terminou sem mostrar nada na tela.</p>}
    </div>
  );
}

/** Editor com botão de rodar, usado nas aulas e no espaço livre. */
export function Runnable({ lang, start, initial, setup, height, onChange }: { lang: RunLang; start: string; initial?: string; setup?: string; height?: string; onChange?: (code: string) => void }) {
  const [code, setCode] = useState(initial ?? start);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const run = async () => {
    setBusy(true);
    setOutcome(await runCode({ lang, code, ...(setup && { setup }) }));
    setBusy(false);
  };
  return (
    <div className="rounded-lg border border-line overflow-hidden">
      <EditorBox
        lang={lang}
        code={code}
        line={outcome?.error?.line ?? null}
        onChange={(c) => {
          setCode(c);
          onChange?.(c);
        }}
        onRun={() => void run()}
        height={height ?? 'h-[230px]'}
      />
      <div className="p-3 flex items-center gap-3">
        <button type="button" onClick={() => void run()} disabled={busy} className={PRIMARY}>
          {busy ? <LoaderCircle className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
          Rodar
        </button>
        {code !== start && (
          <button type="button" className={PLAIN} onClick={() => (setCode(start), onChange?.(start), setOutcome(null))}>
            Voltar ao original
          </button>
        )}
        <span className="ml-auto text-[13px] text-ink-2">{LANGS[lang]}</span>
      </div>
      {outcome && (
        <div className="px-4 pb-4">
          <OutcomeView outcome={outcome} />
        </div>
      )}
    </div>
  );
}
