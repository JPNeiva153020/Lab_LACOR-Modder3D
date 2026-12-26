import { useProjectStore } from '../project/useProjectStore.js';
import { useUiStore } from '../store/useUiStore.js';

/** Faixa de quando se olha um projeto que não é seu. */
export function ViewBanner() {
  const viewing = useProjectStore((s) => s.viewing);
  const name = useProjectStore((s) => s.currentName);
  const busy = useProjectStore((s) => s.busy);
  const { keepViewed, closeViewed } = useProjectStore.getState();
  const touring = useUiStore((s) => s.tourStep !== null);
  if (!viewing || touring) return null;
  return (
    <div
      role="status"
      data-testid="view-banner"
      className="fixed bottom-10 left-1/2 -translate-x-1/2 z-30 w-max max-w-[calc(100vw-24px)] rounded-md bg-raised shadow-2xl px-4 py-2 flex flex-wrap items-center gap-3 text-[13px]"
    >
      <span>
        Vendo {viewing}: <strong className="font-medium">{name}</strong>. Você pode mexer e simular, mas nada é salvo.
      </span>
      <button type="button" disabled={busy} onClick={() => void keepViewed()} className="h-8 px-2.5 rounded bg-panel hover:bg-panel/70">
        Guardar uma cópia
      </button>
      <button type="button" onClick={closeViewed} className="h-8 px-2.5 rounded text-ink-2 hover:text-ink">
        Fechar
      </button>
    </div>
  );
}
