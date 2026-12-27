import { isSimulatedBoard } from '@lacor/catalog';
import { useEffect, useMemo, useState } from 'react';
import { Download, Pause, Play } from 'lucide-react';
import type { PinTrace } from '@lacor/sim-kernel';
import { digitalPath, measureSignal, serialHistory, triggerView } from '../sim/signals.js';
import { simController } from '../sim/simController.js';
import { useLabStore } from '../store/useLabStore.js';

const SERIES = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'];
const W = 600;
const number = (value: number, digits = 2) => String(Number(value.toFixed(digits))).replace('.', ',');

/** Redesenha poucas vezes por segundo, só enquanto está na tela. */
function useTicker(paused: boolean): number {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => setTick((n) => n + 1), 120);
    return () => clearInterval(timer);
  }, [paused]);
  return tick;
}

const SPANS = [5, 15, 60];

/** Números que o código escreve na Serial, ao longo do tempo. */
export function SerialPlot() {
  const [paused, setPaused] = useState(false);
  const [span, setSpan] = useState(15);
  const [hidden, setHidden] = useState<string[]>([]);
  const [cursor, setCursor] = useState<number | null>(null);
  const tick = useTicker(paused);
  const view = useMemo(() => {
    const { samples, names } = serialHistory;
    const end = samples.at(-1)?.ms ?? 0;
    return { samples: samples.filter((s) => s.ms >= end - span * 1000), names: [...names], end };
  }, [tick, span]);

  const shown = view.names.filter((n) => !hidden.includes(n));
  const values = view.samples.flatMap((s) => shown.flatMap((n) => (n in s.values ? [s.values[n]] : [])));
  if (view.samples.length === 0) {
    return (
      <p className="p-3 text-[12px] text-ink-2 leading-snug">
        Ligue o código. Cada número escrito com Serial.println vira uma linha aqui, como em &quot;Distancia: 28&quot; ou
        &quot;512,498,30&quot;.
      </p>
    );
  }
  let [low, high] = values.length > 0 ? [Math.min(...values), Math.max(...values)] : [0, 1];
  if (high - low < 1e-6) [low, high] = [low - 1, high + 1];
  const start = view.end - span * 1000;
  const x = (ms: number) => ((ms - start) / (span * 1000)) * W;
  const y = (v: number) => 96 - ((v - low) / (high - low)) * 92;
  const at =
    cursor === null
      ? view.samples[view.samples.length - 1]
      : view.samples.reduce((a, b) =>
          Math.abs(x(b.ms) - cursor * W) < Math.abs(x(a.ms) - cursor * W) ? b : a,
        );

  const download = () => {
    const url = URL.createObjectURL(new Blob([serialHistory.toCsv()], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'serial.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div data-testid="serial-plot" className="h-full min-h-[150px] flex flex-col gap-1 p-2 text-[11px]">
      <div className="flex items-center gap-1">
        <PauseButton paused={paused} onClick={() => setPaused(!paused)} />
        <select aria-label="Tempo mostrado" value={span} onChange={(e) => setSpan(Number(e.target.value))} className="h-7 bg-panel border border-line rounded px-1 text-ink">
          {SPANS.map((s) => (
            <option key={s} value={s}>
              {s} s
            </option>
          ))}
        </select>
        <button type="button" onClick={download} title="Baixar os números em CSV" aria-label="Baixar CSV" className="h-7 w-7 grid place-items-center rounded text-ink-2 hover:text-ink hover:bg-raised">
          <Download className="w-3.5 h-3.5" />
        </button>
        <span className="ml-auto text-ink-2 tabular-nums">em {number(at.ms / 1000, 1)} s</span>
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-0.5">
        {view.names.map((name, i) => (
          <button
            key={name}
            type="button"
            aria-pressed={!hidden.includes(name)}
            title="Mostrar ou esconder"
            onClick={() => setHidden(hidden.includes(name) ? hidden.filter((n) => n !== name) : [...hidden, name])}
            className={`min-h-6 flex items-center gap-1.5 text-ink tabular-nums ${hidden.includes(name) ? 'opacity-40' : ''}`}
          >
            <span className="w-3 h-0.5" style={{ background: SERIES[i] }} />
            {name} {name in at.values ? number(at.values[name]) : '–'}
          </button>
        ))}
      </div>
      <div className="flex-1 min-h-[80px] flex gap-1.5">
        <div className="flex flex-col justify-between text-right text-ink-2 tabular-nums">
          <span>{number(high, 1)}</span>
          <span>{number(low, 1)}</span>
        </div>
        <svg
          viewBox={`0 0 ${W} 100`}
          preserveAspectRatio="none"
          role="img"
          aria-label={`Gráfico da Serial: ${view.names.join(', ')}`}
          className="flex-1 min-w-0 h-full bg-canvas rounded"
          onPointerMove={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            setCursor((e.clientX - box.left) / box.width);
          }}
          onPointerLeave={() => setCursor(null)}
        >
          {view.names.map((name, i) =>
            hidden.includes(name) ? null : (
              <polyline
                key={name}
                points={view.samples.filter((s) => name in s.values).map((s) => `${x(s.ms).toFixed(1)},${y(s.values[name]).toFixed(1)}`).join(' ')}
                fill="none"
                stroke={SERIES[i]}
                strokeWidth={2}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            ),
          )}
          {cursor !== null && <line x1={x(at.ms)} x2={x(at.ms)} y1={0} y2={100} stroke="var(--color-ink-3)" vectorEffect="non-scaling-stroke" />}
        </svg>
      </div>
    </div>
  );
}

function PauseButton({ paused, onClick }: { paused: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="h-7 px-2 rounded bg-raised text-ink flex items-center gap-1">
      {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
      {paused ? 'Seguir' : 'Pausar'}
    </button>
  );
}

const PINS = [...Array.from({ length: 12 }, (_, i) => `D${i + 2}`), ...Array.from({ length: 6 }, (_, i) => `A${i}`)];
const WINDOWS: Array<[number, string]> = [
  [2, '2 ms'],
  [10, '10 ms'],
  [50, '50 ms'],
  [500, '0,5 s'],
  [4000, '4 s'],
];

/** Sinal elétrico dos pinos, como em um osciloscópio de três canais. */
export function PinScope() {
  const parts = useLabStore((s) => s.project.circuit.parts);
  const netlist = useLabStore((s) => s.ercReport.netlist);
  /** Peça ligada a cada pino do Uno. */
  const wired = useMemo(() => {
    const uno = parts.find((p) => isSimulatedBoard(p.componentId));
    const names: Record<string, string> = {};
    for (const net of netlist.nets) {
      const other = net.pins.find((p) => p.partId !== uno?.instanceId && p.manifest.category !== 'base');
      for (const pin of net.pins) {
        if (other && pin.partId === uno?.instanceId && PINS.includes(pin.pinId)) names[pin.pinId] = `${other.part.label} ${other.pinId}`;
      }
    }
    return names;
  }, [parts, netlist]);

  const [chosen, setChosen] = useState<string[] | null>(null);
  const [windowMs, setWindowMs] = useState(50);
  const [paused, setPaused] = useState(false);
  const pins = chosen ?? [...PINS.filter((p) => wired[p]), 'D13', 'D9', 'A0'].filter((p, i, all) => all.indexOf(p) === i).slice(0, 3);
  const key = pins.join();
  useEffect(() => {
    simController.watchPins(key.split(','));
    return () => simController.watchPins([]);
  }, [key]);

  const tick = useTicker(paused);
  const lanes = useMemo(() => {
    const traces = pins.map((pin) => simController.readTrace(pin, Math.max(windowMs * 3, 60)));
    const first = traces.find((t): t is PinTrace => t !== null);
    const analogEnd = Math.max(0, ...pins.map((p) => (p.startsWith('A') ? (simController.readAnalog(p).at(-1)?.[0] ?? 0) : 0)));
    const view: [number, number] = first ? triggerView(first, windowMs) : [analogEnd - windowMs, analogEnd];
    return pins.map((pin, i) => {
      const trace = traces[i];
      if (trace) {
        const m = measureSignal(trace);
        return {
          pin,
          path: digitalPath(trace, view, W, 40),
          text: m
            ? `${number(m.hz, m.hz < 10 ? 1 : 0)} Hz, ${Math.round(m.duty * 100)}% em alto, pulso de ${m.pulseUs >= 10_000 ? `${number(m.pulseUs / 1000, 1)} ms` : `${Math.round(m.pulseUs)} µs`}`
            : (trace.edges.at(-1)?.high ?? trace.startHigh)
              ? 'parado em alto'
              : 'parado em baixo',
        };
      }
      const samples = simController.readAnalog(pin);
      const visible = samples.filter(([ms]) => ms >= view[0] - 100 && ms <= view[1] + 100);
      return {
        pin,
        path: visible
          .map(([ms, v], k) => `${k ? 'L' : 'M'}${(((ms - view[0]) / windowMs) * W).toFixed(1)} ${(38 - (v / 5) * 36).toFixed(1)}`)
          .join(''),
        text: samples.length > 0 ? `${number(samples[samples.length - 1][1])} V` : 'sem leitura',
      };
    });
  }, [tick, key, windowMs]);

  return (
    <div data-testid="pin-scope" className="h-full min-h-[170px] flex flex-col gap-1 p-2 text-[11px]">
      <div className="flex items-center gap-1">
        <PauseButton paused={paused} onClick={() => setPaused(!paused)} />
        <select aria-label="Tempo na tela" value={windowMs} onChange={(e) => setWindowMs(Number(e.target.value))} className="h-7 bg-panel border border-line rounded px-1 text-ink">
          {WINDOWS.map(([ms, label]) => (
            <option key={ms} value={ms}>
              {label}
            </option>
          ))}
        </select>
        <span className="text-ink-2">de sinal na tela</span>
      </div>
      {lanes.map(({ pin, path, text }, i) => (
        <div key={i} className="flex-1 min-h-[40px] flex items-stretch gap-1.5">
          <div className="w-[112px] shrink-0">
            <select
              aria-label={`Pino do canal ${i + 1}`}
              value={pin}
              onChange={(e) => setChosen(pins.map((p, k) => (k === i ? e.target.value : p)))}
              className="w-full h-6 bg-panel border border-line rounded px-1 text-ink"
            >
              {PINS.map((p) => (
                <option key={p} value={p}>
                  {p}
                  {wired[p] ? ` · ${wired[p]}` : ''}
                </option>
              ))}
            </select>
            <p className="text-ink-2 leading-tight tabular-nums">{text}</p>
          </div>
          <svg viewBox={`0 0 ${W} 40`} preserveAspectRatio="none" role="img" aria-label={`Sinal de ${pin}: ${text}`} className="flex-1 min-w-0 bg-canvas rounded">
            <path d={path || 'M0 0'} fill="none" stroke="var(--color-accent)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
      ))}
    </div>
  );
}
