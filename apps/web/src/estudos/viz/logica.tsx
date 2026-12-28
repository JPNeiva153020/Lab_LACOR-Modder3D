import { useMemo, useState } from 'react';
import { BTN, ON, Say, Slider, num, useSteps } from './parts.js';

// Rastreio de um laço -------------------------------------------------------------
const TRACE = ['total = 0', 'for x in [4, 7, 2, 9]:', '    if x > 3:', '        total = total + x', 'print(total)'];
export function Rastreio() {
  const steps = useMemo(() => {
    const out: Array<{ line: number; x: number | null; total: number; text: string }> = [{ line: 0, x: null, total: 0, text: 'A variável total nasce com 0.' }];
    let total = 0;
    for (const x of [4, 7, 2, 9]) {
      out.push({ line: 1, x, total, text: `x recebe ${x}, o próximo da lista.` });
      out.push({ line: 2, x, total, text: `${x} é maior que 3? ${x > 3 ? 'Sim, entra.' : 'Não, pula a linha de dentro.'}` });
      if (x > 3) out.push({ line: 3, x, total: (total += x), text: `total passa a valer ${total}.` });
    }
    return [...out, { line: 4, x: 9, total, text: `A lista acabou. Mostra ${total}.` }];
  }, []);
  const { at, controls } = useSteps(steps.length, 1000);
  const s = steps[at];
  return (
    <div className="space-y-3">
      <div className="grid sm:grid-cols-[1fr_200px] gap-4">
        <ol className="rounded-md bg-[#111317] text-[#c9d1d9] py-3 text-[14px] font-mono-tech">
          {TRACE.map((l, i) => (
            <li key={l} className="px-4 py-1 whitespace-pre" style={i === s.line ? { background: 'rgb(59 130 246 / 0.35)' } : undefined}>
              {l}
            </li>
          ))}
        </ol>
        <dl className="rounded-md bg-raised p-4 text-[14px] space-y-3">
          {[['x', s.x ?? 'não existe'], ['total', s.total]].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3">
              <dt className="text-ink-2">{k}</dt>
              <dd className="font-mono-tech text-[18px]">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <Say>{s.text}</Say>
      {controls}
    </div>
  );
}

// Tabela verdade -------------------------------------------------------------------
const OPS: Record<string, (p: boolean, q: boolean) => boolean> = { 'P e Q': (p, q) => p && q, 'P ou Q': (p, q) => p || q, 'se P, então Q': (p, q) => !p || q, 'P se e só se Q': (p, q) => p === q, 'não (P e Q)': (p, q) => !(p && q), 'não P ou não Q': (p, q) => !p || !q };
export function Verdade() {
  const [a, setA] = useState('se P, então Q');
  const [b, setB] = useState('não P ou não Q');
  const rows = [[true, true], [true, false], [false, true], [false, false]] as const;
  const equal = rows.every(([p, q]) => OPS[a](p, q) === OPS[b](p, q));
  const cell = (v: boolean) => <td className={`px-4 py-2 border-t border-line ${v ? 'text-ok-ink' : 'text-danger-ink'}`}>{v ? 'V' : 'F'}</td>;
  const choose = (value: string, set: (v: string) => void, name: string) => (
    <select aria-label={name} value={value} onChange={(e) => set(e.target.value)} className="h-9 px-2 rounded-md bg-input border border-line text-[13px]">
      {Object.keys(OPS).map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  );
  return (
    <div className="space-y-3">
      <div className="overflow-x-auto">
        <table className="text-[15px] text-left">
          <thead>
            <tr>
              <th className="px-4 py-2 font-medium">P</th>
              <th className="px-4 py-2 font-medium">Q</th>
              <th className="px-2 py-2">{choose(a, setA, 'Primeira expressão')}</th>
              <th className="px-2 py-2">{choose(b, setB, 'Segunda expressão')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([p, q]) => (
              <tr key={`${p}${q}`}>
                {cell(p)}
                {cell(q)}
                {cell(OPS[a](p, q))}
                {cell(OPS[b](p, q))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Say>{equal ? 'As duas colunas são iguais: as expressões são equivalentes.' : 'As colunas diferem em pelo menos uma linha: as expressões não são equivalentes.'}</Say>
    </div>
  );
}

// Reta tangente e área --------------------------------------------------------------
const f = (x: number) => 0.12 * x ** 3 - 0.9 * x + 3;
const F = (x: number) => 0.03 * x ** 4 - 0.45 * x * x + 3 * x;
const d = (x: number) => 0.36 * x * x - 0.9;
const X = (x: number) => 40 + (x + 1) * 90;
const Y = (y: number) => 250 - y * 38;
export function Calculo({ area = false }: { area?: boolean }) {
  const [mode, setMode] = useState(area);
  const [x, setX] = useState(2.5);
  const [n, setN] = useState(6);
  const curve = `M${Array.from({ length: 81 }, (_, i) => -1 + (i / 80) * 5).map((v) => `${X(v)} ${Y(f(v))}`).join('L')}`;
  const m = d(x);
  const w = 4 / n;
  const bars = Array.from({ length: n }, (_, i) => i * w);
  const sum = bars.reduce((s, b) => s + f(b) * w, 0);
  const exact = F(4) - F(0);
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <button type="button" className={mode ? BTN : ON} aria-pressed={!mode} onClick={() => setMode(false)}>
          Derivada
        </button>
        <button type="button" className={mode ? ON : BTN} aria-pressed={mode} onClick={() => setMode(true)}>
          Integral
        </button>
      </div>
      <svg viewBox="0 0 540 280" className="w-full max-w-[640px]" role="img" aria-label={mode ? `Área com ${n} retângulos` : `Reta tangente em x igual a ${num(x)}`}>
        <path d={`M40 ${Y(0)}H500M${X(0)} 10V270`} stroke="var(--color-ink-3)" />
        {[0, 1, 2, 3, 4].map((v) => (
          <text key={v} x={X(v)} y={Y(0) + 18} fontSize={12} textAnchor="middle" fill="var(--color-ink-2)">
            {v}
          </text>
        ))}
        {mode && bars.map((b) => <rect key={b} x={X(b)} y={Y(f(b))} width={w * 90} height={Math.max(0, Y(0) - Y(f(b)))} fill="var(--color-accent)" fillOpacity={0.35} stroke="var(--color-accent)" />)}
        <path d={curve} fill="none" stroke="var(--color-ink)" strokeWidth={2.5} />
        {!mode && (
          <>
            <path d={`M${X(x - 1.4)} ${Y(f(x) - 1.4 * m)}L${X(x + 1.4)} ${Y(f(x) + 1.4 * m)}`} stroke="var(--color-warn)" strokeWidth={3} />
            <circle cx={X(x)} cy={Y(f(x))} r={7} fill="var(--color-warn)" />
          </>
        )}
      </svg>
      {mode ? <Slider label="Retângulos" value={n} min={2} max={60} onChange={setN} /> : <Slider label="Ponto x" value={x} min={-0.9} max={3.9} step={0.02} show={(v) => num(v)} onChange={setX} />}
      <Say>
        {mode
          ? `Soma dos retângulos: ${num(sum, 3)}. Área exata: ${num(exact, 3)}. Mais retângulos, menos erro.`
          : `Inclinação: ${num(m)}. ${Math.abs(m) < 0.06 ? 'Quase zero: ponto de mínimo.' : m > 0 ? 'Positiva: a função está subindo.' : 'Negativa: a função está descendo.'}`}
      </Say>
    </div>
  );
}

// Dados e curva normal ----------------------------------------------------------------
export function Dados() {
  const [dice, setDice] = useState(2);
  const [counts, setCounts] = useState<number[]>([]);
  const total = counts.reduce((a, b) => a + (b ?? 0), 0);
  const roll = (n: number) => {
    const next = Array.from({ length: dice * 6 + 1 }, (_, i) => counts[i] ?? 0);
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let k = 0; k < dice; k++) s += 1 + Math.floor(Math.random() * 6);
      next[s]++;
    }
    setCounts(next);
  };
  const sums = Array.from({ length: dice * 5 + 1 }, (_, i) => i + dice);
  const top = Math.max(1, ...sums.map((s) => counts[s] ?? 0));
  const mean = total ? sums.reduce((a, s) => a + s * (counts[s] ?? 0), 0) / total : 0;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        {[1, 100, 2000].map((n) => (
          <button key={n} type="button" className={n === 100 ? ON : BTN} onClick={() => roll(n)}>
            Jogar {n.toLocaleString('pt-BR')} {n === 1 ? 'vez' : 'vezes'}
          </button>
        ))}
        <Slider label="Dados em cada jogada" value={dice} min={1} max={6} onChange={(v) => (setDice(v), setCounts([]))} />
      </div>
      <div className="h-52 flex items-end gap-0.5 border-b border-line" role="img" aria-label="Quantas vezes saiu cada soma">
        {sums.map((s) => (
          <div key={s} className="flex-1 min-w-0 rounded-t-[4px] bg-accent" title={`Soma ${s}: ${counts[s] ?? 0}`} style={{ height: `${((counts[s] ?? 0) / top) * 100}%` }} />
        ))}
      </div>
      <div className="flex gap-0.5 text-[12px] text-ink-2 tabular-nums" aria-hidden>
        {sums.map((s, i) => (
          <span key={s} className="flex-1 min-w-0 text-center">
            {sums.length < 17 || i % 3 === 0 ? s : ''}
          </span>
        ))}
      </div>
      <Say>{total ? `${total.toLocaleString('pt-BR')} jogadas. Média ${num(mean)}, e o esperado é ${num(dice * 3.5, 1)}. ${dice > 2 ? 'Somando vários dados, o desenho vira um sino.' : ''}` : 'Jogue os dados e veja o desenho aparecer.'}</Say>
    </div>
  );
}

// Crescimento --------------------------------------------------------------------------
const COSTS: Array<[string, (n: number) => number, string]> = [
  ['O(log n)', (n) => Math.log2(n), '#10b981'],
  ['O(n)', (n) => n, '#3b82f6'],
  ['O(n log n)', (n) => n * Math.log2(n), '#06b6d4'],
  ['O(n²)', (n) => n * n, '#f59e0b'],
  ['O(2ⁿ)', (n) => 2 ** n, '#ec4899'],
];
/** Um bilhão de passos por segundo. */
const time = (ops: number) => {
  const s = ops / 1e9;
  if (s < 1e-6) return 'menos de 1 microssegundo';
  if (s < 1e-3) return `${num(s * 1e6, 0)} microssegundos`;
  if (s < 1) return s < 0.0015 ? '1 milissegundo' : `${num(s * 1e3, 0)} milissegundos`;
  if (s < 120) return `${num(s, 1)} segundos`;
  if (s < 7200) return `${num(s / 60, 0)} minutos`;
  if (s < 172800) return `${num(s / 3600, 0)} horas`;
  const years = s / 31_557_600;
  if (years < 2) return `${num(s / 86400, 0)} dias`;
  return years < 13.8e9 ? `${years.toLocaleString('pt-BR', { notation: 'compact', maximumFractionDigits: 0 })} anos` : 'mais que a idade do universo';
};
export function Crescimento() {
  const [p, setP] = useState(20);
  const n = p <= 50 ? p : Math.round(50 * 10 ** ((p - 50) / 10));
  const logs = COSTS.map(([, g]) => (g(n) === Infinity ? 40 : Math.log10(Math.max(1.05, g(n)))));
  return (
    <div className="space-y-3">
      <Slider label="Tamanho da entrada (n)" value={p} min={2} max={93} show={() => n.toLocaleString('pt-BR')} onChange={setP} />
      <ul className="space-y-2">
        {COSTS.map(([name, g, color], i) => (
          <li key={name} className="grid grid-cols-[84px_1fr_190px] max-sm:grid-cols-[84px_1fr] items-center gap-3 text-[13px]">
            <span className="font-mono-tech">{name}</span>
            <span className="h-5 rounded-[4px]" style={{ width: `${Math.min(100, (logs[i] / 18) * 100)}%`, minWidth: 4, background: color }} />
            <span className="text-ink-2 max-sm:col-start-2">{time(g(n))}</span>
          </li>
        ))}
      </ul>
      <Say>Computador de 1 bilhão de passos por segundo. Cada barra usa escala de potências de 10, senão a última não caberia na tela.</Say>
    </div>
  );
}

// Funções que transformam listas ----------------------------------------------------------
export function Funil() {
  const [min, setMin] = useState(4);
  const [times, setTimes] = useState(2);
  const list = [3, 8, 1, 6, 5, 9];
  const kept = list.filter((x) => x > min);
  const mapped = kept.map((x) => x * times);
  const row = (title: string, code: string, items: number[], faded: (x: number) => boolean = () => false) => (
    <div className="grid sm:grid-cols-[210px_1fr] gap-2 items-center">
      <div>
        <div className="text-[13px] font-medium">{title}</div>
        <code className="text-[12px] text-ink-2 font-mono-tech">{code}</code>
      </div>
      <div className="flex flex-wrap gap-2">
        {items.map((x, i) => (
          <span key={i} className={`w-11 h-11 grid place-items-center rounded-lg text-[15px] ${faded(x) ? 'bg-raised text-ink-3 line-through' : 'bg-accent-solid text-white'}`}>
            {x}
          </span>
        ))}
        {!items.length && <span className="text-[13px] text-ink-2">Lista vazia</span>}
      </div>
    </div>
  );
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-6">
        <Slider label="Só maiores que" value={min} min={0} max={9} onChange={setMin} />
        <Slider label="Multiplicar por" value={times} min={1} max={5} onChange={setTimes} />
      </div>
      {row('Começo', 'lista', list, (x) => x <= min)}
      {row('Filtrar', `filter(x => x > ${min})`, kept)}
      {row('Transformar', `map(x => x * ${times})`, mapped)}
      {row('Juntar', 'reduce((a, b) => a + b, 0)', [mapped.reduce((a, b) => a + b, 0)])}
      <Say>A lista do começo nunca muda. Cada função devolve uma lista nova.</Say>
    </div>
  );
}

// Autômato ------------------------------------------------------------------------------
export function Automato() {
  const [word, setWord] = useState('1011');
  const states = useMemo(() => {
    const out = [0];
    for (const c of word) out.push((out[out.length - 1] * 2 + Number(c)) % 3);
    return out;
  }, [word]);
  const { at, setAt, controls } = useSteps(states.length, 800);
  const s = states[at];
  const spots = [[90, 110], [270, 110], [450, 110]];
  const value = Number.parseInt(word || '0', 2);
  return (
    <div className="space-y-3">
      <label className="block text-[13px]">
        <span className="text-ink-2">Número em binário</span>
        <input value={word} inputMode="numeric" maxLength={16} onChange={(e) => (setWord(e.target.value.replace(/[^01]/g, '')), setAt(0))} className="block mt-1 h-10 px-3 rounded-md bg-input border border-line font-mono-tech text-[16px]" />
      </label>
      <p className="font-mono-tech text-[22px] tracking-[0.3em]" aria-hidden>
        {[...word].map((c, i) => (
          <span key={i} className={i < at ? 'text-ink-3' : i === at ? 'text-warn-ink underline' : ''}>
            {c}
          </span>
        ))}
      </p>
      <svg viewBox="0 0 540 220" className="w-full max-w-[640px]" role="img" aria-label={`Autômato no estado ${s}`}>
        <defs>
          <marker id="seta" viewBox="0 0 10 10" refX={9} refY={5} markerWidth={7} markerHeight={7} orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill="var(--color-ink-2)" />
          </marker>
        </defs>
        <g fill="none" stroke="var(--color-ink-2)" strokeWidth={1.8} markerEnd="url(#seta)">
          <path d="M115 86Q180 50 244 86" />
          <path d="M244 134Q180 170 116 134" />
          <path d="M295 86Q360 50 424 86" />
          <path d="M424 134Q360 170 296 134" />
          <path d="M72 80C50 20 130 20 108 78" />
          <path d="M432 80C410 20 490 20 468 78" />
        </g>
        {[['1', 180, 58], ['1', 180, 172], ['0', 360, 58], ['0', 360, 172], ['0', 90, 24], ['1', 450, 24]].map(([t, x, y], i) => (
          <text key={i} x={x} y={y} textAnchor="middle" fontSize={15} fill="var(--color-ink)">
            {t}
          </text>
        ))}
        {spots.map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r={34} fill={i === s ? 'var(--color-accent-solid)' : 'var(--color-raised)'} stroke="var(--color-ink-2)" />
            {i === 0 && <circle cx={x} cy={y} r={28} fill="none" stroke={i === s ? '#fff' : 'var(--color-ink-2)'} />}
            <text x={x} y={y + 5} textAnchor="middle" fontSize={14} fill={i === s ? '#fff' : 'var(--color-ink)'}>
              resto {i}
            </text>
          </g>
        ))}
      </svg>
      <Say>{at < word.length ? `Estado atual: resto ${s}. Falta ler ${word.length - at} ${word.length - at === 1 ? 'símbolo' : 'símbolos'}.` : `Terminou no resto ${s}: ${value} ${s === 0 ? 'é' : 'não é'} múltiplo de 3, e a palavra é ${s === 0 ? 'aceita' : 'recusada'}.`}</Say>
      {controls}
    </div>
  );
}

// Tokens e árvore ---------------------------------------------------------------------------
type Node = { v: string; a?: Node; b?: Node };
export function parse(text: string): { tokens: string[]; tree: Node | null; error?: string } {
  const tokens = text.match(/\d+(?:\.\d+)?|[a-z]\w*|[-+*/()]|\S/gi) ?? [];
  let i = 0;
  const atom = (): Node => {
    const t = tokens[i++];
    if (t === '(') {
      const n = add();
      if (tokens[i++] !== ')') throw new Error('Faltou fechar o parêntese.');
      return n;
    }
    if (!t || !/^\w/.test(t)) throw new Error(t ? `Não era esperado "${t}" aqui.` : 'A expressão acabou antes da hora.');
    return { v: t };
  };
  const level = (ops: string, next: () => Node) => () => {
    let n = next();
    while (tokens[i] && ops.includes(tokens[i])) n = { v: tokens[i++], a: n, b: next() };
    return n;
  };
  const mul = level('*/', atom);
  const add: () => Node = level('+-', mul);
  try {
    const tree = add();
    if (i < tokens.length) throw new Error(`Não era esperado "${tokens[i]}" aqui.`);
    return { tokens, tree };
  } catch (e) {
    return { tokens, tree: null, error: (e as Error).message };
  }
}
export function Tokens() {
  const [text, setText] = useState('total + 3 * (x - 1)');
  const { tokens, tree, error } = parse(text);
  const spots: Array<{ v: string; x: number; y: number; from?: [number, number] }> = [];
  let col = 0;
  const lay = (n: Node, depth: number): number => {
    const left = n.a ? lay(n.a, depth + 1) : null;
    const x = col++ * 62 + 40;
    const right = n.b ? lay(n.b, depth + 1) : null;
    const y = depth * 62 + 30;
    for (const c of [left, right]) if (c !== null) spots.find((s) => s.x === c && s.y === y + 62)!.from = [x, y];
    spots.push({ v: n.v, x, y });
    return x;
  };
  if (tree) lay(tree, 0);
  const h = Math.max(80, ...spots.map((s) => s.y + 34));
  const kind = (t: string) => (/^\d/.test(t) ? 'número' : /^\w/.test(t) ? 'nome' : /[()]/.test(t) ? 'pontuação' : 'operador');
  return (
    <div className="space-y-3">
      <input aria-label="Expressão" value={text} maxLength={40} onChange={(e) => setText(e.target.value)} className="w-full max-w-[420px] h-10 px-3 rounded-md bg-input border border-line font-mono-tech text-[15px]" />
      <ul className="flex flex-wrap gap-2">
        {tokens.map((t, i) => (
          <li key={i} className="px-3 py-1.5 rounded-md bg-raised text-center">
            <span className="block font-mono-tech text-[15px]">{t}</span>
            <span className="block text-[12px] text-ink-2">{kind(t)}</span>
          </li>
        ))}
      </ul>
      {tree ? (
        <div className="overflow-x-auto">
          <svg width={col * 62 + 20} height={h} role="img" aria-label="Árvore da expressão">
            {spots.map((s, i) => s.from && <path key={`l${i}`} d={`M${s.from[0]} ${s.from[1]}L${s.x} ${s.y}`} stroke="var(--color-ink-3)" strokeWidth={2} />)}
            {spots.map((s, i) => (
              <g key={i}>
                <circle cx={s.x} cy={s.y} r={22} fill={/^\w/.test(s.v) ? 'var(--color-raised)' : 'var(--color-accent-solid)'} />
                <text x={s.x} y={s.y + 5} textAnchor="middle" fontSize={13} fill={/^\w/.test(s.v) ? 'var(--color-ink)' : '#fff'}>
                  {s.v}
                </text>
              </g>
            ))}
          </svg>
        </div>
      ) : (
        <p className="text-[14px] text-danger-ink">{error}</p>
      )}
      <Say>{tree ? 'O que está mais fundo na árvore é calculado primeiro.' : 'O analisador sintático acusa o erro no ponto em que a regra quebra.'}</Say>
    </div>
  );
}

