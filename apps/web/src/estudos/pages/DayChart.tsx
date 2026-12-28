import { useState } from 'react';
import { lastDays, percent, type Day } from '../data.js';

const short = (day: string) => `${day.slice(8)}/${day.slice(5, 7)}`;

/** Questões por dia nas últimas semanas. Passe o mouse ou use as setas para ver cada dia. */
export function DayChart({ days, n = 21 }: { days: Day[]; n?: number }) {
  const list = lastDays(days, n);
  const top = Math.max(10, ...list.map((d) => d.total));
  const [at, setAt] = useState(n - 1);
  const d = list[at];
  return (
    <div>
      <p className="text-[14px] mb-3 tabular-nums" role="status">
        <span className="text-ink-2">{at === n - 1 ? 'Hoje' : short(d.day)}: </span>
        {d.total === 0 ? 'nenhuma questão' : `${d.total} ${d.total === 1 ? 'questão' : 'questões'}, ${percent(d)}% certas`}
      </p>
      <div
        tabIndex={0}
        role="group"
        aria-label={`Questões por dia nos últimos ${n} dias. Use as setas para mudar o dia.`}
        className="h-28 flex items-end border-b border-line"
        onPointerLeave={() => setAt(n - 1)}
        onKeyDown={(e) => {
          const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
          if (step) setAt(Math.min(n - 1, Math.max(0, at + step)));
        }}
      >
        {list.map((x, i) => (
          <div key={x.day} className="flex-1 h-full flex items-end px-px" onPointerEnter={() => setAt(i)} onPointerDown={() => setAt(i)}>
            <div className={`w-full rounded-t-[3px] ${i === at ? 'bg-accent-ink' : 'bg-accent'}`} style={{ height: x.total ? `${Math.max(4, (x.total / top) * 100)}%` : 2, opacity: x.total ? 1 : 0.35 }} />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[12px] text-ink-2 tabular-nums">
        <span>{short(list[0].day)}</span>
        <span>hoje</span>
      </div>
    </div>
  );
}
