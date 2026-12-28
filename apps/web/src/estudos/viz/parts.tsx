import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';

export const BTN = 'min-h-9 px-3 rounded-md bg-raised hover:bg-raised/70 text-[13px] inline-flex items-center gap-1.5 disabled:opacity-40';
export const ON = 'min-h-9 px-3 rounded-md bg-accent-solid text-white text-[13px] inline-flex items-center gap-1.5';
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Slider({ label, value, min, max, step = 1, onChange, show = String }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; show?: (v: number) => string }) {
  return (
    <label className="block text-[13px] min-w-[150px] flex-1">
      <span className="flex justify-between gap-3">
        <span className="text-ink-2">{label}</span>
        <output className="tabular-nums">{show(value)}</output>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full h-8" />
    </label>
  );
}

/** Passo a passo: anterior, próximo e tocar sozinho. */
export function useSteps(total: number, ms = 700) {
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const last = Math.max(0, total - 1);
  const now = Math.min(at, last);
  useEffect(() => {
    if (!playing) return;
    if (now >= last) return setPlaying(false);
    const t = setTimeout(() => setAt(now + 1), ms);
    return () => clearTimeout(t);
  }, [playing, now, last, ms]);
  const controls = (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className={ON} onClick={() => (now >= last && setAt(0), setPlaying(!playing))}>
        {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        {playing ? 'Pausar' : 'Tocar'}
      </button>
      <button type="button" className={BTN} aria-label="Passo anterior" disabled={now === 0} onClick={() => (setPlaying(false), setAt(now - 1))}>
        <ChevronLeft className="w-4 h-4" />
      </button>
      <button type="button" className={BTN} aria-label="Próximo passo" disabled={now >= last} onClick={() => (setPlaying(false), setAt(now + 1))}>
        <ChevronRight className="w-4 h-4" />
      </button>
      <button type="button" className={BTN} aria-label="Voltar ao começo" disabled={now === 0} onClick={() => (setPlaying(false), setAt(0))}>
        <RotateCcw className="w-4 h-4" />
      </button>
      <span className="text-[13px] text-ink-2 tabular-nums">
        Passo {now + 1} de {last + 1}
      </span>
    </div>
  );
  return { at: now, setAt, setPlaying, controls };
}

export function Say({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="text-[14px] min-h-[1.5em]">
      {children}
    </p>
  );
}

/** Chama a cada quadro enquanto estiver ligado e a aba visível. */
export function useLoop(on: boolean, step: (dt: number) => void) {
  const latest = useRef(step);
  latest.current = step;
  useEffect(() => {
    if (!on) return;
    let id = 0;
    let last = 0;
    const frame = (t: number) => {
      latest.current(Math.min(0.05, last ? (t - last) / 1000 : 0.016));
      last = t;
      id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [on]);
}

export const num = (n: number, digits = 2) => n.toLocaleString('pt-BR', { maximumFractionDigits: digits });
