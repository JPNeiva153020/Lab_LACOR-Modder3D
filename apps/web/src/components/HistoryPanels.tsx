import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { cloudErrorText, history } from '../cloud/classes.js';
import { useCloudStore } from '../cloud/useCloudStore.js';
import { useProjectStore } from '../project/useProjectStore.js';
import { ConfirmButton } from './ConfirmButton.js';

const PLAIN = 'min-h-9 px-3 rounded bg-raised hover:bg-raised/70 disabled:opacity-60';
const when = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const date = (iso: string) => when.format(new Date(iso));
const DAY_MS = 86_400_000;

type Trash = Awaited<ReturnType<typeof history.trash>>;
type Versions = Awaited<ReturnType<typeof history.versions>>;

/** O que foi excluído da conta nos últimos 30 dias. */
export function TrashPanel() {
  const root = useRef<HTMLDetailsElement>(null);
  const sync = useCloudStore((s) => s.sync);
  const [items, setItems] = useState<Trash | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = async () => {
    setError(null);
    try {
      setItems(await history.trash());
    } catch (err) {
      setError(cloudErrorText(err));
    }
  };
  // Aberta, acompanha o que acabou de ser excluído e só agora chegou à conta.
  useEffect(() => {
    if (sync === 'synced' && root.current?.open) void load();
  }, [sync]);
  const erase = async (id: string | null) => {
    try {
      await history.erase(id);
      await load();
    } catch (err) {
      setError(cloudErrorText(err));
    }
  };
  const restore = async (id: string, name: string) => {
    try {
      // Volta como projeto novo; o da lixeira continua lá até vencer.
      await useProjectStore.getState().createFromDoc(await history.doc(id), name);
    } catch (err) {
      setError(cloudErrorText(err));
    }
  };
  return (
    <details ref={root} data-testid="trash" className="mt-6 text-[13px]" onToggle={(e) => e.currentTarget.open && void load()}>
      <summary className="cursor-pointer text-ink-2 hover:text-ink">Lixeira da conta</summary>
      <div className="pt-3 space-y-2">
        {error && (
          <p role="alert" className="text-warn-ink">
            {error}
          </p>
        )}
        {items?.length === 0 && <p className="text-ink-2">Vazia. O que você excluir da conta fica aqui por 30 dias.</p>}
        <ul className="divide-y divide-line">
          {items?.map((t) => {
            const days = Math.max(1, Math.ceil(30 - (Date.now() - Date.parse(t.trashedAt)) / DAY_MS));
            return (
              <li key={t.id} className="py-1.5 flex flex-wrap items-center gap-2">
                <span className="flex-1 min-w-[160px]">
                  {t.name}
                  <span className="block text-ink-2">
                    Excluído em {date(t.trashedAt)} · some em {days === 1 ? '1 dia' : `${days} dias`}
                  </span>
                </span>
                <button type="button" className={PLAIN} onClick={() => void restore(t.id, t.name)}>
                  Restaurar
                </button>
                <ConfirmButton label="Apagar" confirm="Apagar de vez" onConfirm={() => void erase(t.id)} />
              </li>
            );
          })}
        </ul>
        {(items?.length ?? 0) > 1 && <ConfirmButton label="Esvaziar lixeira" confirm="Apagar tudo de vez" onConfirm={() => void erase(null)} />}
      </div>
    </details>
  );
}

/** Versões que a nuvem guardou de um projeto. Abrir uma não mexe no projeto atual. */
export function VersionsDialog({ projectId, name, onClose }: { projectId: string; name: string; onClose: () => void }) {
  const [items, setItems] = useState<Versions | null>(null);
  const [error, setError] = useState<string | null>(null);
  const root = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const before = document.activeElement;
    root.current?.focus();
    history
      .versions(projectId)
      .then(setItems)
      .catch((err: unknown) => setError(cloudErrorText(err)));
    return () => (before instanceof HTMLElement ? before.focus() : undefined);
  }, [projectId]);
  const open = async (id: string, savedAt: string) => {
    try {
      await useProjectStore.getState().viewProject(await history.doc(id), `a versão de ${date(savedAt)}`);
      onClose();
    } catch (err) {
      setError(cloudErrorText(err));
    }
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/60 grid place-items-center p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={root}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={`Versões anteriores de ${name}`}
        data-testid="versions"
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Escape') onClose();
        }}
        className="w-full max-w-[440px] max-h-full overflow-y-auto bg-panel border border-line rounded-lg text-[13px] focus:outline-none"
      >
        <div className="flex items-center gap-2 p-3 border-b border-line">
          <h2 className="flex-1 min-w-0 truncate text-[14px] font-medium">Versões anteriores de {name}</h2>
          <button type="button" aria-label="Fechar" onClick={onClose} className="w-8 h-8 grid place-items-center rounded hover:bg-raised">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-3">
          {error && (
            <p role="alert" className="text-warn-ink">
              {error}
            </p>
          )}
          <p className="text-ink-2">Abra uma versão para olhar. Para voltar a ela, use “Guardar uma cópia”.</p>
          {!items && !error && <p className="text-ink-2">Procurando…</p>}
          {items?.length === 0 && <p>Ainda não há versões. A conta guarda uma a cada meia hora de trabalho.</p>}
          <ul className="divide-y divide-line">
            {items?.map((v) => (
              <li key={v.id} className="py-1.5 flex items-center gap-2">
                <span className="flex-1">
                  {date(v.savedAt)}
                  {v.by && <span className="block text-ink-2">Por {v.by}</span>}
                </span>
                <button type="button" className={PLAIN} onClick={() => void open(v.id, v.savedAt)}>
                  Abrir
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
