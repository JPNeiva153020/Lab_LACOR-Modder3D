import type { Essay } from '../bank/discursivas.js';
import { SUBJECT } from '../bank/subjects.js';
import { Code } from '../ui.js';

function Ask({ essay, number }: { essay: Essay; number: string }) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-2">
        <span className="font-medium text-ink tabular-nums">{number}</span>
        <span>{SUBJECT[essay.subject].name}</span>
        <span>Discursiva</span>
      </div>
      <h2 className="mt-3 text-[18px] font-medium">{essay.title}</h2>
      <p className="mt-2 text-[16px] leading-relaxed whitespace-pre-line max-w-[75ch]">{essay.ask}</p>
      {essay.code && (
        <div className="mt-4">
          <Code lang={essay.code[0]} text={essay.code[1]} />
        </div>
      )}
    </>
  );
}

export function EssayAnswer({ essay, number, text, onChange }: { essay: Essay; number: string; text: string; onChange: (text: string) => void }) {
  return (
    <article data-testid="essay">
      <Ask essay={essay} number={number} />
      <label className="block mt-5">
        <span className="block text-[13px] text-ink-2 mb-2">Sua resposta</span>
        <textarea value={text} maxLength={6000} rows={12} onChange={(e) => onChange(e.target.value)} className="w-full rounded-lg bg-input border border-line p-4 text-[16px] leading-relaxed" />
      </label>
    </article>
  );
}

/** Correção feita pela própria pessoa. Sem `onChange`, a nota já foi guardada. */
export function EssayReview({ essay, number, text, ticks, onChange }: { essay: Essay; number: string; text: string; ticks: number[]; onChange?: (ticks: number[]) => void }) {
  return (
    <article>
      <Ask essay={essay} number={number} />
      <div className="mt-5 grid lg:grid-cols-2 gap-5">
        <div>
          <h3 className="text-[14px] font-medium mb-2">Sua resposta</h3>
          <p className="text-[15px] leading-relaxed whitespace-pre-line break-words">{text.trim() || 'Em branco.'}</p>
        </div>
        <div className="rounded-lg bg-raised p-4">
          <h3 className="text-[14px] font-medium mb-2">Resposta modelo</h3>
          <p className="text-[15px] leading-relaxed">{essay.answer}</p>
        </div>
      </div>
      <fieldset className="mt-5" disabled={!onChange}>
        <legend className="text-[14px] font-medium mb-1">O que a sua resposta tem?</legend>
        {essay.points.map((point, i) => (
          <label key={point} className="flex items-start gap-3 py-2 text-[15px] cursor-pointer">
            <input type="checkbox" className="w-4 h-4 mt-1 shrink-0" checked={ticks.includes(i)} onChange={(e) => onChange?.(e.target.checked ? [...ticks, i] : ticks.filter((x) => x !== i))} />
            {point}
          </label>
        ))}
      </fieldset>
    </article>
  );
}
