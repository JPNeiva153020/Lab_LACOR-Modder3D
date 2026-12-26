import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { cloudErrorText, sharing, showCode, type Sharing } from '../cloud/classes.js';
import { useCloudStore, viewLink } from '../cloud/useCloudStore.js';
import { useProjectStore } from '../project/useProjectStore.js';

const PLAIN = 'min-h-8 px-3 rounded bg-raised hover:bg-raised/70 disabled:opacity-60';

function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={PLAIN}
      onClick={() => void navigator.clipboard.writeText(text).then(() => setDone(true), () => undefined)}
    >
      {done ? 'Copiado' : label}
    </button>
  );
}

export function ShareDialog({ projectId, onClose }: { projectId: string; onClose: () => void }) {
  const name = useProjectStore((s) => s.projects.find((p) => p.projectId === projectId)?.name);
  const [state, setState] = useState<Sharing | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const change = (task: () => Promise<Sharing>) => {
    setBusy(true);
    setError(null);
    task()
      .then(setState)
      .catch((err: unknown) => setError(cloudErrorText(err)))
      .finally(() => setBusy(false));
  };
  useEffect(() => {
    const before = document.activeElement;
    rootRef.current?.focus();
    change(() => sharing.set(projectId));
    return () => (before instanceof HTMLElement ? before.focus() : undefined);
  }, [projectId]);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 grid place-items-center p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={rootRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Compartilhar"
        data-testid="share-dialog"
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Escape') onClose();
        }}
        className="w-full max-w-[460px] max-h-full overflow-y-auto bg-panel border border-line rounded-lg text-[13px] text-ink focus:outline-none"
      >
        <div className="flex items-center p-3 border-b border-line">
          <h2 className="text-[14px] font-medium mr-auto truncate">Compartilhar {name}</h2>
          <button type="button" aria-label="Fechar" onClick={onClose} className="w-8 h-8 grid place-items-center rounded hover:bg-raised">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-5">
          {error && (
            <p role="alert" className="text-warn-ink">
              {error}
            </p>
          )}
          {!state && !error && <p className="text-ink-2">Carregando…</p>}
          {state && (
            <>
              <section className="space-y-2">
                <h3 className="font-medium">Equipe</h3>
                <p className="text-ink-2">
                  Quem tem conta e entra com o código edita este mesmo projeto. Se cada um mexer em uma aba, tudo se
                  junta. Se dois mexerem na mesma aba ao mesmo tempo, um deles fica com uma cópia.
                </p>
                {state.teamCode ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <output data-testid="team-code" className="text-[18px] tracking-widest tabular-nums">
                      {showCode(state.teamCode)}
                    </output>
                    <CopyButton key={state.teamCode} text={showCode(state.teamCode)} label="Copiar código" />
                    <button type="button" disabled={busy} className={PLAIN} onClick={() => change(() => sharing.set(projectId, { team: false }))}>
                      Desligar código
                    </button>
                  </div>
                ) : (
                  <button type="button" disabled={busy} className={PLAIN} onClick={() => change(() => sharing.set(projectId, { team: true }))}>
                    Criar código da equipe
                  </button>
                )}
                {state.members.length > 0 && (
                  <ul className="divide-y divide-line">
                    {state.members.map((m) => (
                      <li key={m.id} className="flex items-center gap-2 py-1.5">
                        <span className="flex-1 truncate">{m.name}</span>
                        <button
                          type="button"
                          disabled={busy}
                          className={PLAIN}
                          onClick={() =>
                            change(async () => {
                              await sharing.removeMember(projectId, m.id);
                              void useCloudStore.getState().syncNow();
                              return sharing.set(projectId);
                            })
                          }
                        >
                          Tirar da equipe
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              <section className="space-y-2 border-t border-line pt-4">
                <h3 className="font-medium">Link só para ver</h3>
                <p className="text-ink-2">
                  Qualquer pessoa com o link vê a versão mais nova, mesmo sem conta, e pode guardar uma cópia. O seu
                  projeto não muda. Não coloque dados pessoais no projeto.
                </p>
                {state.viewToken ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      readOnly
                      aria-label="Link para ver"
                      data-testid="view-link"
                      value={viewLink(state.viewToken)}
                      onFocus={(e) => e.currentTarget.select()}
                      className="w-full h-9 px-2.5 rounded bg-input border border-line"
                    />
                    <CopyButton key={state.viewToken} text={viewLink(state.viewToken)} label="Copiar link" />
                    <button type="button" disabled={busy} className={PLAIN} onClick={() => change(() => sharing.set(projectId, { view: false }))}>
                      Desligar link
                    </button>
                  </div>
                ) : (
                  <button type="button" disabled={busy} className={PLAIN} onClick={() => change(() => sharing.set(projectId, { view: true }))}>
                    Criar link
                  </button>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
