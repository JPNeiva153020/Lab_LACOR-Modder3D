import { useMemo, useState } from 'react';
import { SCHEMA, TABLES } from '../code/sql.js';
import { Runnable } from '../ui.js';
import { BTN, ON, Say, Slider, num, useSteps } from './parts.js';

// Árvore de busca ------------------------------------------------------------------
interface Leaf {
  k: number;
  l?: Leaf;
  r?: Leaf;
}
const insert = (t: Leaf | undefined, k: number): Leaf => (!t ? { k } : k < t.k ? { ...t, l: insert(t.l, k) } : k > t.k ? { ...t, r: insert(t.r, k) } : t);
export function Arvore() {
  const [keys, setKeys] = useState([50, 30, 70, 20, 40, 60, 80]);
  const [value, setValue] = useState('45');
  const [path, setPath] = useState<number[]>([]);
  const tree = keys.reduce<Leaf | undefined>(insert, undefined);
  const spots: Array<{ k: number; x: number; y: number; px?: number; py?: number }> = [];
  const walk = (t: Leaf | undefined, x: number, y: number, w: number, px?: number, py?: number) => {
    if (!t) return;
    spots.push({ k: t.k, x, y, px, py });
    walk(t.l, x - w, y + 56, w / 2, x, y);
    walk(t.r, x + w, y + 56, w / 2, x, y);
  };
  walk(tree, 300, 28, 148);
  const depth = Math.max(0, ...spots.map((s) => (s.y - 28) / 56 + 1));
  const n = Number(value);
  const ok = value !== '' && Number.isInteger(n) && n >= 0 && n <= 999;
  const track = (): number[] => {
    const seen: number[] = [];
    for (let t = tree; t; t = n < t.k ? t.l : t.r) {
      seen.push(t.k);
      if (t.k === n) break;
    }
    return seen;
  };
  return (
    <div className="space-y-3">
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!ok) return;
          setPath([...track(), n]);
          if (keys.length < 20 && !keys.includes(n)) setKeys([...keys, n]);
        }}
      >
        <input aria-label="Valor" value={value} inputMode="numeric" onChange={(e) => setValue(e.target.value.replace(/\D/g, '').slice(0, 3))} className="w-24 h-9 px-3 rounded-md bg-input border border-line" />
        <button className={ON} disabled={!ok}>
          Inserir
        </button>
        <button type="button" className={BTN} disabled={!ok} onClick={() => setPath(track())}>
          Buscar
        </button>
        <button type="button" className={BTN} onClick={() => (setKeys([]), setPath([]))}>
          Esvaziar
        </button>
        <button type="button" className={BTN} onClick={() => (setKeys([10, 20, 30, 40, 50]), setPath([]))}>
          Inserir já em ordem
        </button>
      </form>
      <svg viewBox={`0 0 600 ${Math.max(120, depth * 56 + 10)}`} className="w-full max-w-[720px]" role="img" aria-label={`Árvore com ${keys.length} valores`}>
        {spots.map((s) => s.px !== undefined && <path key={`l${s.k}`} d={`M${s.px} ${s.py}L${s.x} ${s.y}`} stroke="var(--color-ink-3)" strokeWidth={2} />)}
        {spots.map((s) => (
          <g key={s.k}>
            <circle cx={s.x} cy={s.y} r={19} fill={path.includes(s.k) ? 'var(--color-warn)' : 'var(--color-accent-solid)'} />
            <text x={s.x} y={s.y + 5} textAnchor="middle" fontSize={13} fontWeight={600} fill={path.includes(s.k) ? '#241a02' : '#fff'}>
              {s.k}
            </text>
          </g>
        ))}
      </svg>
      <Say>
        {keys.length} valores em {depth} níveis. {path.length ? `Caminho: ${path.join(' → ')}.` : 'Menor vai para a esquerda, maior para a direita.'} {depth >= 5 && keys.length <= depth ? 'Em ordem, a árvore vira uma lista, e a busca fica lenta.' : ''}
      </Say>
    </div>
  );
}

// Grafo ------------------------------------------------------------------------------
const NODES: Record<string, [number, number]> = { A: [60, 120], B: [190, 45], C: [190, 200], D: [330, 45], E: [330, 200], F: [470, 120] };
const EDGES: Array<[string, string, number]> = [['A', 'B', 4], ['A', 'C', 2], ['B', 'C', 1], ['B', 'D', 5], ['C', 'E', 8], ['D', 'E', 2], ['D', 'F', 6], ['E', 'F', 3]];
const near = (n: string) => EDGES.flatMap(([a, b, w]) => (a === n ? [[b, w] as const] : b === n ? [[a, w] as const] : []));
export function Grafo() {
  const [kind, setKind] = useState('Largura');
  const steps = useMemo(() => {
    const out: Array<{ seen: string[]; now: string; text: string; dist: Record<string, number> }> = [];
    if (kind === 'Dijkstra') {
      const dist: Record<string, number> = { A: 0 };
      const seen: string[] = [];
      while (seen.length < 6) {
        const now = Object.keys(dist).filter((n) => !seen.includes(n)).sort((a, b) => dist[a] - dist[b])[0];
        seen.push(now);
        const better = near(now).filter(([n, w]) => !seen.includes(n) && dist[now] + w < (dist[n] ?? Infinity));
        for (const [n, w] of better) dist[n] = dist[now] + w;
        out.push({ seen: [...seen], now, dist: { ...dist }, text: `${now} é o mais perto ainda aberto, com custo ${dist[now]}. ${better.length ? `Melhora ${better.map(([n]) => `${n} para ${dist[n]}`).join(' e ')}.` : 'Nada melhora.'}` });
      }
      return out;
    }
    const line = ['A'];
    const seen: string[] = [];
    while (line.length) {
      const now = kind === 'Largura' ? line.shift()! : line.pop()!;
      if (seen.includes(now)) continue;
      seen.push(now);
      const next = near(now).map(([n]) => n).filter((n) => !seen.includes(n) && (kind !== 'Largura' || !line.includes(n))).sort();
      line.push(...(kind === 'Largura' ? next : next.reverse()));
      out.push({ seen: [...seen], now, dist: {}, text: `Visita ${now}. ${kind === 'Largura' ? 'Fila' : 'Pilha'}: ${line.join(', ') || 'vazia'}.` });
    }
    return out;
  }, [kind]);
  const { at, setAt, controls } = useSteps(steps.length, 1100);
  const s = steps[at];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {['Largura', 'Profundidade', 'Dijkstra'].map((k) => (
          <button key={k} type="button" className={k === kind ? ON : BTN} aria-pressed={k === kind} onClick={() => (setKind(k), setAt(0))}>
            {k}
          </button>
        ))}
      </div>
      <svg viewBox="0 0 530 250" className="w-full max-w-[640px]" role="img" aria-label={`Grafo, visitando ${s.now}`}>
        {EDGES.map(([a, b, w]) => {
          const [x1, y1] = NODES[a];
          const [x2, y2] = NODES[b];
          return (
            <g key={a + b}>
              <path d={`M${x1} ${y1}L${x2} ${y2}`} stroke="var(--color-ink-3)" strokeWidth={2} />
              <text x={(x1 + x2) / 2 + 8} y={(y1 + y2) / 2 - 6} fontSize={14} fill="var(--color-ink-2)">
                {w}
              </text>
            </g>
          );
        })}
        {Object.entries(NODES).map(([n, [x, y]]) => {
          const hot = n === s.now;
          const done = s.seen.includes(n);
          return (
            <g key={n}>
              <circle cx={x} cy={y} r={24} fill={hot ? 'var(--color-warn)' : done ? 'var(--color-accent-solid)' : 'var(--color-raised)'} stroke="var(--color-ink-3)" />
              <text x={x} y={y + 5} textAnchor="middle" fontSize={16} fontWeight={600} fill={hot ? '#241a02' : done ? '#fff' : 'var(--color-ink)'}>
                {n}
              </text>
              {kind === 'Dijkstra' && (
                <text x={x} y={y + 42} textAnchor="middle" fontSize={13} fill="var(--color-ink)">
                  {s.dist[n] ?? '∞'}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <Say>{s.text}</Say>
      {controls}
    </div>
  );
}

// Camadas da rede ------------------------------------------------------------------------
const LAYERS = [
  { name: 'Aplicação', add: 'Mensagem', color: '#3b82f6', text: 'O navegador escreve o pedido: GET /estudos, em HTTP.' },
  { name: 'Transporte', add: 'TCP', color: '#8b5cf6', text: 'O TCP põe as portas e um número de ordem, para nada se perder.' },
  { name: 'Rede', add: 'IP', color: '#ec4899', text: 'O IP põe os endereços de origem e de destino.' },
  { name: 'Enlace', add: 'Quadro', color: '#f59e0b', text: 'O Wi-Fi ou o cabo põe o endereço MAC do próximo aparelho.' },
  { name: 'Física', add: 'Bits', color: '#10b981', text: 'Tudo vira sinal elétrico, luz ou onda de rádio.' },
];
export function Camadas() {
  const { at, controls } = useSteps(10, 1200);
  const down = at < 5;
  const depth = down ? at : 9 - at;
  const wrapped = LAYERS.slice(0, depth + 1);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-[1fr_1.4fr_1fr] gap-3 items-center max-w-[720px]">
        {[true, false].map((side, k) => (
          <ol key={String(side)} className={`space-y-1.5 ${k ? 'order-3' : ''}`} aria-label={side ? 'Seu computador' : 'Servidor'}>
            <li className="text-[13px] font-medium pb-1">{side ? 'Seu computador' : 'Servidor'}</li>
            {LAYERS.map((l, i) => (
              <li key={l.name} className="px-3 py-2 rounded-md text-[13px]" style={side === down && i === depth ? { background: l.color, color: '#0b0f1a' } : { background: 'var(--color-raised)' }}>
                {l.name}
              </li>
            ))}
          </ol>
        ))}
        <div className="order-2 grid place-items-center min-h-[210px]">
          {wrapped.reduce<React.ReactNode>(
            (inside, l) => (
              <div className="rounded-lg p-2 text-[12px] text-center font-medium" style={{ background: l.color, color: '#0b0f1a' }}>
                {l.add}
                {inside && <div className="mt-1">{inside}</div>}
              </div>
            ),
            null,
          )}
        </div>
      </div>
      <Say>{down ? LAYERS[depth].text : ['O servidor lê a mensagem e prepara a resposta.', 'O TCP confere a ordem e avisa que chegou.', 'O IP confere se o destino é este mesmo.', 'O quadro é conferido e aberto.', 'O sinal chega e volta a ser bits.'][depth]}</Say>
      {controls}
    </div>
  );
}

// Réplicas -------------------------------------------------------------------------------
export function Replicas() {
  const [up, setUp] = useState([true, true, true, true, true]);
  const [cut, setCut] = useState(false);
  const alive = up.filter(Boolean).length;
  const left = up.slice(0, 2).filter(Boolean).length;
  const right = up.slice(2).filter(Boolean).length;
  const works = cut ? Math.max(left, right) >= 3 : alive >= 3;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        {up.map((on, i) => (
          <div key={i} className="flex items-center gap-3">
            {cut && i === 2 && <span className="h-24 border-l-2 border-dashed border-danger" aria-hidden />}
            <button type="button" aria-pressed={on} aria-label={`Servidor ${i + 1}, ${on ? 'ligado' : 'caído'}`} onClick={() => setUp(up.map((x, k) => (k === i ? !x : x)))} className={`w-20 h-24 rounded-lg grid place-items-center text-[13px] ${on ? 'bg-accent-solid text-white' : 'bg-raised text-ink-3'}`}>
              <span>
                Servidor {i + 1}
                <br />
                {on ? 'ligado' : 'caído'}
              </span>
            </button>
          </div>
        ))}
      </div>
      <button type="button" className={cut ? ON : BTN} aria-pressed={cut} onClick={() => setCut(!cut)}>
        Cortar a rede entre 2 e 3
      </button>
      <Say>
        {works
          ? cut
            ? 'O lado com 3 servidores continua. O outro lado para de gravar, para não criar duas verdades.'
            : `${alive} de 5 no ar. A maioria (3) concorda, e o sistema continua gravando.`
          : 'Nenhum grupo tem 3 dos 5. O sistema para de gravar em vez de arriscar dados diferentes.'}
      </Say>
    </div>
  );
}

// Cifra -----------------------------------------------------------------------------------
export function Cifra() {
  const [text, setText] = useState('LABORATORIO');
  const [k, setK] = useState(3);
  const out = [...text].map((c) => (/[A-Z]/.test(c) ? String.fromCharCode(((c.charCodeAt(0) - 65 + k) % 26) + 65) : c)).join('');
  const letters = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i));
  const ring = (r: number, turn: number, inner: boolean) =>
    letters.map((l, i) => {
      const a = ((i - turn) / 26) * 2 * Math.PI - Math.PI / 2;
      return (
        <text key={l} x={130 + r * Math.cos(a)} y={135 + r * Math.sin(a)} textAnchor="middle" fontSize={13} fontWeight={600} fill={inner ? '#fff' : 'var(--color-ink)'}>
          {l}
        </text>
      );
    });
  return (
    <div className="grid sm:grid-cols-[260px_1fr] gap-5 items-center">
      <svg viewBox="0 0 260 260" className="w-full max-w-[260px]" role="img" aria-label={`Disco com deslocamento ${k}`}>
        <circle cx={130} cy={130} r={126} fill="var(--color-raised)" />
        <circle cx={130} cy={130} r={94} fill="var(--color-accent-solid)" />
        {ring(110, 0, false)}
        {ring(78, k, true)}
        <path d="M130 4v22" stroke="var(--color-warn)" strokeWidth={4} />
      </svg>
      <div className="space-y-3">
        <label className="block text-[13px]">
          <span className="text-ink-2">Mensagem</span>
          <input value={text} maxLength={30} onChange={(e) => setText(e.target.value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase())} className="block mt-1 w-full h-10 px-3 rounded-md bg-input border border-line" />
        </label>
        <Slider label="Chave" value={k} min={0} max={25} onChange={setK} />
        <p className="font-mono-tech text-[20px] break-all">{out}</p>
        <Say>São só 25 chaves: um computador testa todas na hora. O AES de 128 bits tem um número de chaves com 39 dígitos.</Say>
      </div>
    </div>
  );
}

// SQL ---------------------------------------------------------------------------------------
export function Tabelas({ start = 'SELECT a.nome, e.nome AS equipe\nFROM aluno a\nJOIN equipe e ON e.id = a.equipe_id\nORDER BY e.nome;' }: { start?: string }) {
  return (
    <div className="space-y-3">
      <SchemaList />
      <Runnable lang="sql" setup={SCHEMA} start={start} height="h-[150px]" />
    </div>
  );
}
export function SchemaList() {
  return (
    <ul className="flex flex-wrap gap-2 text-[13px]">
      {TABLES.map(([t, columns]) => (
        <li key={t} className="px-3 py-2 rounded-md bg-raised">
          <span className="font-medium">{t}</span>
          <span className="block text-ink-2 font-mono-tech text-[12px]">{columns.join(', ')}</span>
        </li>
      ))}
    </ul>
  );
}

// HTML ao vivo --------------------------------------------------------------------------------
const PAGE = `<style>
  body { font-family: sans-serif; padding: 16px; }
  .cartao { background: #dbeafe; border-radius: 12px; padding: 16px; }
  h1 { color: #1d4ed8; margin: 0; }
</style>
<div class="cartao">
  <h1>Meu robô</h1>
  <p>Ele segue linha e desvia de obstáculo.</p>
</div>`;
export function Pagina() {
  const [html, setHtml] = useState(PAGE);
  return (
    <div className="space-y-3">
      <div className="grid md:grid-cols-2 gap-3">
        <textarea aria-label="Código da página" spellCheck={false} value={html} onChange={(e) => setHtml(e.target.value)} className="h-[260px] p-3 rounded-md bg-[#111317] text-[#c9d1d9] text-[13px] font-mono-tech resize-none" />
        <iframe title="Resultado da página" sandbox="" srcDoc={html} className="w-full h-[260px] rounded-md bg-white" />
      </div>
      <Say>Mude a cor #dbeafe ou o texto do título e veja o resultado ao lado.</Say>
    </div>
  );
}

// Contraste ------------------------------------------------------------------------------------
export const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
export function Contraste() {
  const [ink, setInk] = useState('#8aa0b8');
  const [paper, setPaper] = useState('#ffffff');
  const c = contrast(ink, paper);
  const tag = (ok: boolean, text: string) => <li className={ok ? 'text-ok-ink' : 'text-danger-ink'}>{ok ? 'Passa' : 'Não passa'}: {text}</li>;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-4">
        {([['Texto', ink, setInk], ['Fundo', paper, setPaper]] as const).map(([name, v, set]) => (
          <label key={name} className="flex items-center gap-2 text-[13px]">
            <input type="color" value={v} onChange={(e) => set(e.target.value)} className="w-12 h-9 bg-transparent" />
            {name}
          </label>
        ))}
      </div>
      <div className="rounded-lg p-6" style={{ background: paper, color: ink }}>
        <p className="text-[26px] font-semibold">Título grande</p>
        <p className="text-[14px]">Texto comum: alguém com vista cansada consegue ler isto no sol?</p>
      </div>
      <Say>Contraste: {num(c, 1)} para 1.</Say>
      <ul className="text-[14px] space-y-1">
        {tag(c >= 4.5, 'texto comum, nível AA (4,5)')}
        {tag(c >= 3, 'texto grande, nível AA (3)')}
        {tag(c >= 7, 'texto comum, nível AAA (7)')}
      </ul>
    </div>
  );
}

// Classe e objetos --------------------------------------------------------------------------------
export function Classes() {
  const [bots, setBots] = useState([{ nome: 'Trovão', cor: '#3b82f6', bateria: 80 }, { nome: 'Raio', cor: '#f59e0b', bateria: 45 }]);
  const names = ['Tatu', 'Boto', 'Lince', 'Arara'];
  const colors = ['#10b981', '#ec4899', '#8b5cf6', '#06b6d4'];
  return (
    <div className="grid md:grid-cols-[240px_1fr] gap-5">
      <div className="rounded-lg border-2 border-dashed border-line p-4 self-start">
        <h4 className="text-[14px] font-medium">Classe Robo</h4>
        <p className="mt-2 text-[12px] text-ink-2">Atributos</p>
        <p className="font-mono-tech text-[13px]">nome, cor, bateria</p>
        <p className="mt-2 text-[12px] text-ink-2">Métodos</p>
        <p className="font-mono-tech text-[13px]">andar(), carregar()</p>
        <button type="button" className={`${ON} mt-4`} disabled={bots.length >= 6} onClick={() => setBots([...bots, { nome: names[bots.length - 2], cor: colors[bots.length - 2], bateria: 100 }])}>
          new Robo(…)
        </button>
      </div>
      <ul className="grid grid-cols-2 xl:grid-cols-3 gap-3">
        {bots.map((b, i) => {
          const set = (bateria: number) => setBots(bots.map((x, k) => (k === i ? { ...x, bateria: Math.max(0, Math.min(100, bateria)) } : x)));
          return (
            <li key={b.nome} className="rounded-lg bg-raised p-3 text-[13px]">
              <svg viewBox="0 0 100 66" className="w-full max-w-[130px]" aria-hidden>
                <rect x={20} y={14} width={60} height={36} rx={9} fill={b.cor} />
                <circle cx={40} cy={30} r={5} fill="#0b0f1a" />
                <circle cx={60} cy={30} r={5} fill="#0b0f1a" />
                <path d="M50 14V5" stroke={b.cor} strokeWidth={4} />
                <circle cx={32} cy={55} r={8} fill="#334155" />
                <circle cx={68} cy={55} r={8} fill="#334155" />
              </svg>
              <div className="font-medium">{b.nome}</div>
              <div className="text-ink-2 tabular-nums">bateria = {b.bateria}</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button type="button" className={`${BTN} bg-panel`} disabled={b.bateria === 0} onClick={() => set(b.bateria - 15)}>
                  andar()
                </button>
                <button type="button" className={`${BTN} bg-panel`} onClick={() => set(100)}>
                  carregar()
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// Quadro kanban --------------------------------------------------------------------------------------
export function Quadro() {
  const names = ['A fazer', 'Fazendo', 'Testando', 'Pronto'];
  const [cards, setCards] = useState(['Tela de login', 'Ler o sensor', 'Salvar projeto', 'Corrigir o motor', 'Relatório'].map((t) => ({ t, at: 0 })));
  const [limit, setLimit] = useState(2);
  const [text, setText] = useState('Clique em um cartão para ele avançar.');
  return (
    <div className="space-y-3">
      <Slider label="Limite de cartões em Fazendo e em Testando" value={limit} min={1} max={5} onChange={setLimit} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {names.map((name, col) => {
          const here = cards.filter((c) => c.at === col);
          const tight = (col === 1 || col === 2) && here.length >= limit;
          return (
            <section key={name} aria-label={name} className="rounded-lg bg-input border border-line p-3 min-h-[190px]">
              <h4 className={`text-[13px] font-medium mb-2 ${tight ? 'text-warn-ink' : ''}`}>
                {name} {col === 1 || col === 2 ? `${here.length}/${limit}` : here.length}
              </h4>
              <div className="space-y-2">
                {here.map((c) => (
                  <button
                    key={c.t}
                    type="button"
                    disabled={col === 3}
                    className="w-full text-left px-3 py-2 rounded-md bg-raised hover:bg-raised/70 text-[13px]"
                    onClick={() => {
                      const next = col + 1;
                      if (next < 3 && cards.filter((x) => x.at === next).length >= limit) return setText(`${names[next]} está cheio. Termine algo antes de puxar mais trabalho.`);
                      setCards(cards.map((x) => (x === c ? { ...x, at: next } : x)));
                      setText(next === 3 ? `"${c.t}" ficou pronto.` : `"${c.t}" foi para ${names[next]}.`);
                    }}
                  >
                    {c.t}
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </div>
      <Say>{text}</Say>
    </div>
  );
}

// LGPD ------------------------------------------------------------------------------------------------
const FACTS: Array<[string, 'comum' | 'sensivel' | 'anonimo', string]> = [
  ['E-mail de um aluno', 'comum', 'Identifica a pessoa, mas não está na lista de dados sensíveis.'],
  ['Laudo médico', 'sensivel', 'Saúde é dado sensível e pede cuidado maior.'],
  ['Impressão digital da catraca', 'sensivel', 'Biometria que identifica alguém é dado sensível.'],
  ['Média de notas de 5 mil alunos', 'anonimo', 'Não aponta para ninguém: não é dado pessoal.'],
  ['Endereço de casa', 'comum', 'É dado pessoal comum.'],
  ['Religião declarada na matrícula', 'sensivel', 'Convicção religiosa está na lista de dados sensíveis.'],
];
export function Lgpd() {
  const [picked, setPicked] = useState<Record<number, string>>({});
  const right = FACTS.filter(([, kind], i) => picked[i] === kind).length;
  return (
    <div className="space-y-3">
      <ul className="divide-y divide-line">
        {FACTS.map(([text, kind, why], i) => (
          <li key={text} className="py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex-1 min-w-[180px] text-[14px]">{text}</span>
              {([['comum', 'Pessoal'], ['sensivel', 'Sensível'], ['anonimo', 'Não é pessoal']] as const).map(([id, name]) => (
                <button key={id} type="button" aria-pressed={picked[i] === id} onClick={() => setPicked({ ...picked, [i]: id })} className={picked[i] === id ? ON : BTN}>
                  {name}
                </button>
              ))}
            </div>
            {picked[i] && <p className={`mt-1.5 text-[13px] ${picked[i] === kind ? 'text-ok-ink' : 'text-danger-ink'}`}>{picked[i] === kind ? 'Certo. ' : 'Não. '}{why}</p>}
          </li>
        ))}
      </ul>
      <Say>{right} de {FACTS.length} certas.</Say>
    </div>
  );
}
