import { useMemo, useRef, useState } from 'react';
import { BTN, ON, Say, Slider, num, useLoop, useSteps } from './parts.js';

// Portas lógicas -----------------------------------------------------------------
const GATES: Record<string, (a: boolean, b: boolean) => boolean> = { E: (a, b) => a && b, OU: (a, b) => a || b, 'OU exclusivo': (a, b) => a !== b, 'NÃO E': (a, b) => !(a && b), 'NÃO OU': (a, b) => !(a || b) };
const Wire = ({ d, on }: { d: string; on: boolean }) => <path d={d} fill="none" stroke={on ? 'var(--color-ok)' : 'var(--color-ink-3)'} strokeWidth={on ? 4 : 2.5} />;
export function Portas() {
  const [a, setA] = useState(true);
  const [b, setB] = useState(false);
  const [gate, setGate] = useState('E');
  const adder = gate === 'Meio somador';
  const out = adder ? a !== b : GATES[gate](a, b);
  const carry = a && b;
  const names = [...Object.keys(GATES), 'Meio somador'];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {names.map((n) => (
          <button key={n} type="button" className={n === gate ? ON : BTN} aria-pressed={n === gate} onClick={() => setGate(n)}>
            {n}
          </button>
        ))}
      </div>
      <svg viewBox="0 0 560 210" className="w-full max-w-[640px]" role="img" aria-label={`Porta ${gate}: A ${Number(a)}, B ${Number(b)}, saída ${Number(out)}`}>
        <Wire d="M70 60H230" on={a} />
        <Wire d="M70 150H230" on={b} />
        {adder && <Wire d="M120 60V175H230M160 150V130H230" on={carry} />}
        {(adder ? [{ y: 30, t: 'OU exclusivo', v: out }, { y: 120, t: 'E', v: carry }] : [{ y: 45, t: gate, v: out }]).map(({ y, t, v }) => (
          <g key={t}>
            <rect x={230} y={y} width={140} height={adder ? 62 : 120} rx={10} fill="var(--color-raised)" stroke="var(--color-accent)" strokeWidth={2} />
            <text x={300} y={y + (adder ? 36 : 66)} textAnchor="middle" fill="var(--color-ink)" fontSize={16} fontWeight={600}>
              {t}
            </text>
            <Wire d={`M370 ${y + (adder ? 31 : 60)}H455`} on={v} />
            <circle cx={475} cy={y + (adder ? 31 : 60)} r={18} fill={v ? 'var(--color-ok)' : 'var(--color-input)'} stroke="var(--color-ink-3)" />
            <text x={475} y={y + (adder ? 36 : 65)} textAnchor="middle" fontSize={15} fill={v ? '#06281c' : 'var(--color-ink)'}>
              {Number(v)}
            </text>
            {adder && (
              <text x={502} y={y + 36} fontSize={14} fill="var(--color-ink-2)">
                {t === 'E' ? 'vai 1' : 'soma'}
              </text>
            )}
          </g>
        ))}
        {[{ n: 'A', v: a, y: 60, set: setA }, { n: 'B', v: b, y: 150, set: setB }].map(({ n, v, y, set }) => (
          <g key={n} role="switch" aria-checked={v} aria-label={`Entrada ${n}`} tabIndex={0} className="cursor-pointer" onClick={() => set(!v)} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), set(!v))}>
            <rect x={10} y={y - 22} width={60} height={44} rx={8} fill={v ? 'var(--color-ok)' : 'var(--color-input)'} stroke="var(--color-ink-3)" />
            <text x={40} y={y + 6} textAnchor="middle" fontSize={17} fill={v ? '#06281c' : 'var(--color-ink)'}>
              {n} {Number(v)}
            </text>
          </g>
        ))}
      </svg>
      <Say>{adder ? `${Number(a)} + ${Number(b)} = ${carry ? '10' : Number(out)} em binário. É assim que o processador começa a somar.` : `Clique em A e B. Agora ${Number(a)} ${gate} ${Number(b)} dá ${Number(out)}.`}</Say>
    </div>
  );
}

// Processador --------------------------------------------------------------------
const PROGRAM = ['CARREGA R1, [10]', 'CARREGA R2, [11]', 'SOMA R1, R2', 'GUARDA R1, [12]', 'PARA'];
export function Cpu() {
  const steps = useMemo(() => {
    const mem: Record<number, number> = { 10: 7, 11: 5, 12: 0 };
    const reg = { R1: 0, R2: 0 };
    const out: Array<{ pc: number; ir: string; phase: string; text: string; reg: typeof reg; mem: Record<number, number>; hot: string }> = [];
    let ir = '';
    PROGRAM.forEach((line, pc) => {
      const add = (phase: string, text: string, hot: string) => out.push({ pc, ir, phase, text, hot, reg: { ...reg }, mem: { ...mem } });
      ir = line;
      add('Buscar', `O contador aponta para ${pc}. A instrução vem da memória para o processador.`, 'ir');
      add('Decodificar', `A unidade de controle entende: ${line}.`, 'uc');
      if (pc === 0) reg.R1 = mem[10];
      if (pc === 1) reg.R2 = mem[11];
      if (pc === 2) reg.R1 += reg.R2;
      if (pc === 3) mem[12] = reg.R1;
      add('Executar', ['O valor da posição 10 vai para R1.', 'O valor da posição 11 vai para R2.', 'A unidade aritmética soma os dois registradores.', 'O resultado volta para a posição 12 da memória.', 'Fim do programa.'][pc], ['R1', 'R2', 'ula', '12', ''][pc]);
    });
    return out;
  }, []);
  const { at, controls } = useSteps(steps.length, 1300);
  const s = steps[at];
  const cell = (id: string, title: string, value: string | number) => (
    <div key={id} className={`px-3 py-2 rounded-md ${s.hot === id ? 'bg-accent-solid text-white' : 'bg-raised'}`}>
      <div className={`text-[12px] ${s.hot === id ? '' : 'text-ink-2'}`}>{title}</div>
      <div className="font-mono-tech text-[14px]">{value}</div>
    </div>
  );
  return (
    <div className="space-y-3">
      <div className="grid md:grid-cols-2 gap-4">
        <div className="rounded-lg border border-line p-4 space-y-3">
          <h4 className="text-[13px] font-medium">Processador</h4>
          <div className="grid grid-cols-2 gap-2">
            {cell('pc', 'Contador', s.pc)}
            {cell('ir', 'Instrução', s.ir)}
            {cell('R1', 'Registrador R1', s.reg.R1)}
            {cell('R2', 'Registrador R2', s.reg.R2)}
            {cell('uc', 'Controle', s.phase)}
            {cell('ula', 'Aritmética (ULA)', s.hot === 'ula' ? '7 + 5' : 'parada')}
          </div>
        </div>
        <div className="rounded-lg border border-line p-4">
          <h4 className="text-[13px] font-medium mb-2">Memória</h4>
          <ol className="text-[13px] font-mono-tech space-y-1">
            {PROGRAM.map((l, i) => (
              <li key={l} className={`px-2 py-0.5 rounded ${i === s.pc ? 'bg-accent/20' : ''}`}>
                {i}: {l}
              </li>
            ))}
            {[10, 11, 12].map((a) => (
              <li key={a} className={`px-2 py-0.5 rounded ${s.hot === String(a) ? 'bg-accent-solid text-white' : ''}`}>
                {a}: {s.mem[a]}
              </li>
            ))}
          </ol>
        </div>
      </div>
      <Say>
        <strong className="font-medium">{s.phase}.</strong> {s.text}
      </Say>
      {controls}
    </div>
  );
}

// Escalonador --------------------------------------------------------------------
const JOBS = [
  { name: 'P1', arrive: 0, burst: 6, color: '#3b82f6' },
  { name: 'P2', arrive: 1, burst: 3, color: '#10b981' },
  { name: 'P3', arrive: 2, burst: 1, color: '#f59e0b' },
  { name: 'P4', arrive: 4, burst: 4, color: '#ec4899' },
];
export function schedule(kind: string, quantum: number, jobs = JOBS): number[] {
  const left = jobs.map((j) => j.burst);
  const line: number[] = [];
  const queue: number[] = [];
  let run = -1;
  let used = 0;
  for (let t = 0; left.some((l) => l > 0) && t < 200; t++) {
    jobs.forEach((j, i) => j.arrive === t && queue.push(i));
    if (run >= 0 && (left[run] === 0 || (kind === 'Rodízio' && used === quantum))) {
      if (left[run] > 0) queue.push(run);
      run = -1;
    }
    if (run < 0 && queue.length) {
      const k = kind === 'Mais curto primeiro' ? queue.reduce((m, id, i) => (jobs[id].burst < jobs[queue[m]].burst ? i : m), 0) : 0;
      [run] = queue.splice(k, 1);
      used = 0;
    }
    line.push(run);
    if (run >= 0) {
      left[run]--;
      used++;
    }
  }
  return line;
}
export function Escalonador() {
  const [kind, setKind] = useState('Ordem de chegada');
  const [quantum, setQuantum] = useState(2);
  const line = schedule(kind, quantum);
  const waits = JOBS.map((j, i) => line.lastIndexOf(i) + 1 - j.arrive - j.burst);
  const mean = waits.reduce((a, b) => a + b, 0) / JOBS.length;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-2">
        {['Ordem de chegada', 'Mais curto primeiro', 'Rodízio'].map((k) => (
          <button key={k} type="button" className={k === kind ? ON : BTN} aria-pressed={k === kind} onClick={() => setKind(k)}>
            {k}
          </button>
        ))}
        {kind === 'Rodízio' && <Slider label="Fatia de tempo" value={quantum} min={1} max={5} show={(v) => `${v} ms`} onChange={setQuantum} />}
      </div>
      <div className="overflow-x-auto">
        <div className="min-w-[480px] space-y-1.5">
          {JOBS.map((j, i) => (
            <div key={j.name} className="flex items-center gap-2 text-[13px]">
              <span className="w-8">{j.name}</span>
              <div className="flex-1 grid gap-0.5" style={{ gridTemplateColumns: `repeat(${line.length}, 1fr)` }}>
                {line.map((r, t) => (
                  <span key={t} className="h-8 rounded-sm" style={{ background: r === i ? j.color : t >= j.arrive && t < line.lastIndexOf(i) ? 'var(--color-raised)' : 'transparent' }} />
                ))}
              </div>
              <span className="w-28 text-ink-2 tabular-nums">esperou {waits[i]} ms</span>
            </div>
          ))}
          <div className="flex text-[12px] text-ink-3 pl-10 pr-30">
            <span>0</span>
            <span className="ml-auto">{line.length} ms</span>
          </div>
        </div>
      </div>
      <Say>Espera média: {num(mean)} ms. A faixa clara é o tempo parado na fila.</Say>
    </div>
  );
}

// Seguidor de linha com PD ---------------------------------------------------------
const trackX = (y: number) => 280 + 70 * Math.sin(y / 60) + 25 * Math.sin(y / 23);
export function Pid() {
  const [kp, setKp] = useState(0.03);
  const [kd, setKd] = useState(0.06);
  const [on, setOn] = useState(false);
  const bot = useRef({ y: 0, x: 250, a: 0, last: 0, errors: [] as number[] });
  const [, redraw] = useState(0);
  useLoop(on, (dt) => {
    const b = bot.current;
    // O sensor lê 60 vezes por segundo, como em um Arduino com laço fixo
    const n = Math.max(1, Math.round(dt * 60));
    for (let i = 0; i < n; i++) {
      const e = trackX(b.y + 14) - (b.x + Math.sin(b.a) * 14);
      b.a += Math.max(-0.12, Math.min(0.12, kp * 0.12 * e + kd * 0.35 * (e - b.last)));
      b.a = Math.max(-1.3, Math.min(1.3, b.a));
      b.last = e;
      b.x += Math.sin(b.a) * 1.7;
      b.y += Math.cos(b.a) * 1.7;
      b.errors.push(e);
    }
    b.errors = b.errors.slice(-160);
    if (Math.abs(b.last) > 170) setOn(false);
    redraw((k) => k + 1);
  });
  const b = bot.current;
  const track = useMemo(() => {
    const top = Math.floor(b.y / 10) * 10 - 100;
    return `M${Array.from({ length: 40 }, (_, i) => top + i * 10).map((y) => `${trackX(y).toFixed(1)} ${y}`).join('L')}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Math.floor(b.y / 10)]);
  const lost = Math.abs(b.last) > 170;
  const mean = b.errors.reduce((s, e) => s + Math.abs(e), 0) / Math.max(1, b.errors.length);
  return (
    <div className="space-y-3">
      <svg viewBox={`40 0 480 250`} className="w-full max-w-[640px] rounded-lg bg-white" role="img" aria-label="Robô seguindo uma linha preta">
        <g transform={`translate(0 ${200 + b.y}) scale(1 -1)`}>
          <path d={track} fill="none" stroke="#111" strokeWidth={9} />
          <g transform={`translate(${b.x} ${b.y}) rotate(${(-b.a * 180) / Math.PI})`}>
            <rect x={-15} y={-20} width={30} height={34} rx={5} fill="#2563eb" />
            <rect x={-20} y={-14} width={6} height={18} rx={2} fill="#111" />
            <rect x={14} y={-14} width={6} height={18} rx={2} fill="#111" />
            <circle cy={14} r={4} fill={Math.abs(b.last) < 8 ? '#10b981' : '#ef4444'} />
          </g>
        </g>
      </svg>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
        <button type="button" className={ON} onClick={() => (lost && (bot.current = { y: 0, x: 250, a: 0, last: 0, errors: [] }), setOn(!on))}>
          {on ? 'Pausar' : lost ? 'Voltar à linha' : 'Ligar o robô'}
        </button>
        <Slider label="Proporcional (Kp)" value={kp} min={0} max={0.15} step={0.005} show={(v) => num(v, 3)} onChange={setKp} />
        <Slider label="Derivativo (Kd)" value={kd} min={0} max={0.2} step={0.005} show={(v) => num(v, 3)} onChange={setKd} />
      </div>
      <Say>{lost ? 'O robô perdeu a linha. Aumente o Kp.' : `Erro médio: ${num(mean, 1)}. ${kp > 0.08 && kd < 0.05 ? 'Kp alto sem Kd: o robô fica balançando.' : kp < 0.015 ? 'Kp baixo: ele reage tarde nas curvas.' : 'Kp puxa para a linha, e Kd freia o balanço.'}`}</Say>
    </div>
  );
}
