import { useEffect, useState } from 'react';
import { Minus, Pause, Play, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react';
import { ROUND_MINUTES, SHEET_HAZARDS, VICTIMS_IN_ROOM, emptySheet, sheetOf, sheetTotal, type RoundLength, type ScoreSheet, type SheetHazard, type SheetSection, type TileBoard } from '@lacor/physics-arena';

interface SavedRound {
  team: string;
  total: number;
  seconds: number;
  at: string;
}
const KEY = 'lacor-rodadas';
const MAX_ROUNDS = 50;
const readRounds = (): SavedRound[] => {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(value) ? value.filter((r): r is SavedRound => typeof r?.team === 'string' && Number.isFinite(r?.total) && Number.isFinite(r?.seconds) && typeof r?.at === 'string').slice(0, MAX_ROUNDS) : [];
  } catch {
    return [];
  }
};
const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
const TRIES = ['Não chegou', '1ª', '2ª', '3ª', '4ª ou mais'] as const;
const button = 'min-h-9 px-3 rounded text-ink bg-raised hover:bg-raised/70 disabled:opacity-40 inline-flex items-center gap-1.5';

function Stepper({ id, label, hint, value, max = 60, onChange }: { id: string; label: string; hint?: string; value: number; max?: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center gap-2 min-h-10">
      <span className="mr-auto text-ink">
        {label}
        {hint && <span className="block text-[11px] text-ink-2">{hint}</span>}
      </span>
      <button type="button" aria-label={`Menos: ${label}`} disabled={value === 0} onClick={() => onChange(value - 1)} className={`${button} px-2`}><Minus className="w-3.5 h-3.5" /></button>
      <output data-testid={`sheet-${id}`} className="w-7 text-center tabular-nums text-ink text-[14px]">{value}</output>
      <button type="button" aria-label={`Mais: ${label}`} data-testid={`sheet-${id}-more`} disabled={value >= max} onClick={() => onChange(value + 1)} className={`${button} px-2`}><Plus className="w-3.5 h-3.5" /></button>
    </div>
  );
}

function Check({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 min-h-10 text-ink">
      <input type="checkbox" data-testid={`sheet-${id}`} checked={checked} onChange={(e) => onChange(e.target.checked)} /> {label}
    </label>
  );
}

/** Súmula do juiz: cronômetro e contas da rodada, para o robô de verdade ou o do simulador. */
export function ObrScoreSheet({ board, onClose }: { board: TileBoard | null; onClose: () => void }) {
  const [sheet, setSheet] = useState<ScoreSheet>(emptySheet);
  const [length, setLength] = useState<RoundLength>('regional');
  /** Tempo já contado, em ms, e quando o cronômetro foi ligado. */
  const [spent, setSpent] = useState(0);
  const [since, setSince] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [rounds, setRounds] = useState(readRounds);
  const [team, setTeam] = useState('');
  const limit = ROUND_MINUTES[length] * 60;
  const elapsed = Math.min(limit, (spent + (since === null ? 0 : Math.max(0, now - since))) / 1000);
  const over = elapsed >= limit;
  useEffect(() => {
    if (since === null || over) return;
    const timer = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(timer);
  }, [since, over]);

  const total = sheetTotal(sheet);
  const set = (patch: Partial<ScoreSheet>) => setSheet((s) => ({ ...s, ...patch }));
  const setSection = (i: number, patch: Partial<SheetSection>) => set({ sections: sheet.sections.map((q, k) => (k === i ? { ...q, ...patch } : q)) });
  const toggle = () => {
    const t = Date.now();
    if (since === null) setSince(t);
    else {
      setSpent(spent + t - since);
      setSince(null);
    }
    setNow(t);
  };
  const keep = (next: SavedRound[]) => {
    setRounds(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // Sem espaço: só não fica guardada
    }
  };
  const box = 'rounded-lg border border-line p-3';
  const title = 'text-[13px] font-medium text-ink mb-1';

  return (
    <div role="dialog" aria-label="Súmula do juiz" data-testid="obr-sheet" onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Escape') onClose(); }} className="absolute inset-0 z-20 bg-panel text-[12px] flex flex-col overflow-y-auto">
      <div className="sticky top-0 z-10 bg-panel border-b border-line p-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="text-[14px] font-medium text-ink mr-auto">Súmula do juiz</h2>
        <strong data-testid="sheet-clock" className={`tabular-nums text-[22px] ${over ? 'text-danger-ink' : 'text-ink'}`}>{clock(limit - elapsed)}</strong>
        <button type="button" data-testid="sheet-play" disabled={over} onClick={toggle} className="min-h-9 px-3 rounded bg-accent-solid hover:bg-accent-solid/85 text-white inline-flex items-center gap-1.5 disabled:opacity-50">
          {since === null || over ? <><Play className="w-3.5 h-3.5" /> Iniciar</> : <><Pause className="w-3.5 h-3.5" /> Pausar</>}
        </button>
        <button type="button" aria-label="Zerar o tempo" title="Zerar o tempo" onClick={() => { setSpent(0); setSince(null); }} className={button}><RotateCcw className="w-3.5 h-3.5" /></button>
        <span className="text-ink">Total <strong data-testid="sheet-total" className="text-[22px] tabular-nums text-accent-ink">{total.total}</strong></span>
        <button type="button" autoFocus aria-label="Fechar" onClick={onClose} className={button}><X className="w-4 h-4" /></button>
      </div>

      <div className="p-3 grid gap-3 grid-cols-[repeat(auto-fit,minmax(min(100%,290px),1fr))] items-start">
        <div className="space-y-3">
          <section className={box}>
            <h3 className={title}>Rodada</h3>
            <label className="flex items-center gap-2 min-h-10 text-ink">
              <span className="mr-auto">Etapa</span>
              <select value={length} onChange={(e) => setLength(e.target.value as RoundLength)} className="h-9 bg-input border border-line rounded px-2 text-ink">
                <option value="regional">Regional ou estadual, 5 min</option>
                <option value="nacional">Nacional, 8 min</option>
              </select>
            </label>
            <div className="flex flex-wrap gap-2 pt-1">
              <button type="button" data-testid="sheet-from-track" disabled={!board} onClick={() => board && setSheet(sheetOf(board))} className={button}>Preencher com a pista montada</button>
              <button type="button" onClick={() => setSheet(emptySheet())} className={button}>Limpar</button>
            </div>
            <p className="mt-2 text-ink-2">{board ? 'Preenche como uma rodada perfeita. Depois é só tirar o que o robô não fez.' : 'Escolha uma pista por ladrilhos para preencher sozinho.'}</p>
          </section>
          <section className={box}>
            <h3 className={title}>Percurso</h3>
            <Check id="start" label="Saiu do ladrilho de partida (5 pontos)" checked={sheet.start} onChange={(start) => set({ start })} />
            {sheet.sections.map((q, i) => (
              <div key={i} className="flex items-center gap-2 min-h-11 border-t border-line">
                <span className="text-ink mr-auto whitespace-nowrap">Marcador {i + 1}</span>
                <input type="number" min={0} max={40} aria-label={`Ladrilhos até o marcador ${i + 1}`} title="Ladrilhos desde o marcador anterior" value={q.tiles} onChange={(e) => setSection(i, { tiles: Math.max(0, Math.min(40, Math.round(Number(e.target.value) || 0))) })} className="w-12 h-8 bg-input border border-line rounded px-1.5 text-ink text-right" />
                
                <select aria-label={`Tentativa do marcador ${i + 1}`} data-testid={`sheet-try-${i}`} value={q.attempt} onChange={(e) => setSection(i, { attempt: Number(e.target.value) as SheetSection['attempt'] })} className="h-8 bg-input border border-line rounded px-1.5 text-ink">
                  {TRIES.map((label, v) => <option key={v} value={v}>{label}</option>)}
                </select>
                <button type="button" aria-label={`Tirar o marcador ${i + 1}`} onClick={() => set({ sections: sheet.sections.filter((_, k) => k !== i) })} className="p-1.5 text-ink-2 hover:text-ink"><X className="w-3.5 h-3.5" /></button>
              </div>
            ))}
            <button type="button" data-testid="sheet-add" disabled={sheet.sections.length >= 12} onClick={() => set({ sections: [...sheet.sections, { tiles: 4, attempt: 1 }] })} className={`${button} mt-1`}><Plus className="w-3.5 h-3.5" /> Marcador laranja</button>
            <p className="mt-2 text-ink-2">O número é quantos ladrilhos há até o marcador. Cada um vale 5, 3, 1 ou 0 pontos, conforme a tentativa.</p>
          </section>
        </div>

        <section className={box}>
          <h3 className={title}>Desafios superados</h3>
          {(Object.keys(SHEET_HAZARDS) as SheetHazard[]).map((h) => (
            <Stepper key={h} id={h} label={SHEET_HAZARDS[h].name} hint={`${SHEET_HAZARDS[h].points} pontos cada`} value={sheet.hazards[h]} onChange={(v) => set({ hazards: { ...sheet.hazards, [h]: v } })} />
          ))}
        </section>

        <div className="space-y-3">
          <section className={box}>
            <h3 className={title}>Resgate e chegada</h3>
            <Stepper id="rescued" label="Vítimas na área certa" hint="× 1,3 cada" max={VICTIMS_IN_ROOM - sheet.swapped} value={sheet.rescued} onChange={(rescued) => set({ rescued })} />
            <Stepper id="swapped" label="Vítimas na área trocada" hint="× 1,1 cada" max={VICTIMS_IN_ROOM - sheet.rescued} value={sheet.swapped} onChange={(swapped) => set({ swapped })} />
            <Check id="surprise" label="Desafio surpresa, na estadual (× 1,5)" checked={sheet.surprise} onChange={(surprise) => set({ surprise })} />
            <Check id="finish" label="Parou 5 s na chegada (60 pontos)" checked={sheet.finish} onChange={(finish) => set({ finish })} />
            <Stepper id="late" label="Falhas depois do último marcador" hint="Cada falha tira 5 pontos da chegada" value={sheet.lateFailures} onChange={(lateFailures) => set({ lateFailures })} />
          </section>
          <section className={box} data-testid="sheet-math">
            <h3 className={title}>Conta</h3>
            {(
              [
                ['Partida e ladrilhos', total.tiles],
                ['Desafios', total.hazards],
                [`Chegada${total.failures ? `, com ${total.failures} falha${total.failures > 1 ? 's' : ''}` : ''}`, total.finish],
                ['Multiplicador', `× ${total.multiplier.toFixed(2).replace('.', ',')}`],
                ['Total, arredondado para cima', total.total],
              ] as const
            ).map(([label, value]) => (
              <p key={label} className="flex justify-between gap-3 min-h-7 text-ink-2"><span>{label}</span><strong className="font-medium text-ink tabular-nums">{value}</strong></p>
            ))}
          </section>
          <section className={box}>
            <h3 className={title}>Rodadas guardadas</h3>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                keep([{ team: team.trim().slice(0, 40) || 'Minha equipe', total: total.total, seconds: Math.round(elapsed), at: new Date().toISOString() }, ...rounds].slice(0, MAX_ROUNDS));
              }}
            >
              <input value={team} maxLength={40} onChange={(e) => setTeam(e.target.value)} placeholder="Nome da equipe" aria-label="Nome da equipe" className="flex-1 min-w-0 h-9 bg-input border border-line rounded px-2 text-ink" />
              <button type="submit" data-testid="sheet-save" className={button}><Save className="w-3.5 h-3.5" /> Guardar</button>
            </form>
            <ul className="mt-2">
              {rounds.map((r, i) => (
                <li key={`${r.at}${i}`} className="flex items-center gap-2 min-h-9 border-t border-line text-ink-2">
                  <span className="mr-auto min-w-0 truncate text-ink">{r.team}</span>
                  <span>{new Date(r.at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</span>
                  <span className="tabular-nums">{clock(r.seconds)}</span>
                  <strong className="font-medium text-ink tabular-nums w-10 text-right">{r.total}</strong>
                  <button type="button" aria-label={`Apagar rodada de ${r.team}`} onClick={() => keep(rounds.filter((_, k) => k !== i))} className="p-1.5 hover:text-danger-ink"><Trash2 className="w-3.5 h-3.5" /></button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
      <p className="px-3 pb-3 text-ink-2">Contas do manual da OBR 2026, etapas regional e estadual. Confira sempre o manual da sua etapa.</p>
    </div>
  );
}
