import { Check, X } from 'lucide-react';
import { SUBJECT } from '../bank/subjects.js';
import type { Question } from '../bank/types.js';
import { Code, LevelTag } from '../ui.js';

const LETTERS = 'ABCD';

/** Uma questão. Com `reveal`, mostra a certa, a marcada e o porquê. */
export function QuestionCard({ q, picked, reveal, onPick, number }: { q: Question; picked: number | null; reveal: boolean; onPick?: (i: number) => void; number?: string }) {
  return (
    <article data-testid="question">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-2">
        {number && <span className="font-medium text-ink tabular-nums">{number}</span>}
        <span>{SUBJECT[q.subject].name}</span>
        <span>{q.topic}</span>
        <LevelTag level={q.level} />
      </div>
      <p className="mt-3 text-[17px] leading-relaxed whitespace-pre-line max-w-[75ch]">{q.ask}</p>
      {q.code && (
        <div className="mt-4">
          <Code lang={q.code.lang} text={q.code.text} />
        </div>
      )}
      <ol className="mt-5 space-y-2" role={reveal ? undefined : 'radiogroup'} aria-label="Alternativas">
        {q.options.map((text, i) => {
          const right = reveal && i === q.right;
          const wrong = reveal && i === picked && i !== q.right;
          const look = right ? 'border-ok bg-ok/12' : wrong ? 'border-danger bg-danger/12' : i === picked ? 'border-accent bg-accent/12' : 'border-line hover:bg-raised';
          return (
            <li key={text}>
              <button type="button" role={reveal ? undefined : 'radio'} aria-checked={reveal ? undefined : i === picked} disabled={reveal || !onPick} data-testid={`option-${i}`} onClick={() => onPick?.(i)} className={`w-full min-h-12 px-4 py-3 rounded-lg border text-left flex items-start gap-3 text-[15px] ${look}`}>
                <span className="font-semibold text-ink-2">{LETTERS[i]}</span>
                <span className="flex-1 whitespace-pre-line">{text}</span>
                {right && <Check aria-label="Certa" className="w-5 h-5 shrink-0 text-ok-ink" />}
                {wrong && <X aria-label="Errada" className="w-5 h-5 shrink-0 text-danger-ink" />}
              </button>
            </li>
          );
        })}
      </ol>
      {reveal && (
        <div className="mt-4 rounded-lg bg-raised p-4 text-[15px] leading-relaxed" role="status">
          <strong className="font-semibold">{picked === q.right ? 'Certo.' : picked === null ? 'Sem resposta.' : 'Não foi dessa vez.'}</strong> {q.why}
        </div>
      )}
    </article>
  );
}
