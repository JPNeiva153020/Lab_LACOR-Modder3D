import { ArrowLeft, House } from 'lucide-react';

export const WAY = 'min-h-10 px-3.5 rounded-md bg-panel border border-line hover:border-accent hover:bg-raised flex items-center gap-2 text-[14px]';

/** Voltar para a tela anterior ou ir direto para o começo. Fica no alto e no fim das páginas. */
export function WayBack({ from, onBack, onStart, startLabel = 'Início', end = false }: { from: string | null; onBack: () => void; onStart: () => void; startLabel?: string; end?: boolean }) {
  return (
    <div role="group" aria-label={end ? 'Voltar, no fim da página' : 'Voltar'} data-testid={end ? 'way-back-end' : 'way-back'} className={`flex flex-wrap gap-2 ${end ? 'mt-12' : 'mb-5'}`}>
      {from !== null && (
        <button type="button" data-testid={end ? undefined : 'go-back'} onClick={onBack} className={WAY}>
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>
            Voltar<span className="text-ink-2">: {from}</span>
          </span>
        </button>
      )}
      {from !== startLabel && (
        <button type="button" data-testid={end ? undefined : 'go-start'} onClick={onStart} className={WAY}>
          <House className="w-4 h-4 shrink-0" />
          {startLabel}
        </button>
      )}
    </div>
  );
}
