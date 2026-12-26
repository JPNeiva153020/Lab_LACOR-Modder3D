import { useCallback, useEffect, useState } from 'react';
import { cloudErrorText, wards, type Ward } from '../cloud/classes.js';
import { useCloudStore } from '../cloud/useCloudStore.js';
import { downloadJson } from '../project/downloadJson.js';
import { ConfirmButton } from './ConfirmButton.js';

const PLAIN = 'min-h-9 px-3 rounded bg-raised hover:bg-raised/70 disabled:opacity-60';
const PRIMARY = 'min-h-9 px-4 rounded bg-accent-solid text-white font-medium disabled:opacity-60';
const STATUS: Record<Ward['status'], string> = {
  waiting: 'Esperando sua autorização',
  active: 'Autorizada',
  paused: 'Pausada por você',
};

/** O que o responsável pode fazer pelas contas que dependem dele. */
export function Wards() {
  const [list, setList] = useState<Ward[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => wards.list().then(setList), []);
  useEffect(() => {
    load().catch((err: unknown) => setError(cloudErrorText(err)));
  }, [load]);

  const act = async (task: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await task();
      await load();
      await useCloudStore.getState().refreshProfile();
    } catch (err) {
      setError(cloudErrorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-3 border-b border-line pb-4" data-testid="wards" aria-busy={busy}>
      <h3 className="font-medium">Contas que dependem de você</h3>
      {error && (
        <p role="alert" className="text-warn-ink">
          {error}
        </p>
      )}
      {list.map((w) => (
        <article key={w.id} className="space-y-2">
          <p>
            <strong className="font-medium">{w.name}</strong> ({w.email})
            <span className="block text-ink-2">
              {STATUS[w.status]}
              {w.institutions.length > 0 && ` · ${w.institutions.join(', ')}`}
            </span>
          </p>
          {w.status !== 'active' && (
            <p className="text-ink-2">
              Ao autorizar, você declara que é responsável por esta pessoa e concorda, em nome dela, com o que a conta guarda,
              listado abaixo em Seus dados.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {w.status === 'active' ? (
              <button type="button" disabled={busy} className={PLAIN} onClick={() => void act(() => wards.answer(w.id, false))}>
                Pausar a conta
              </button>
            ) : (
              <button type="button" disabled={busy} className={PRIMARY} onClick={() => void act(() => wards.answer(w.id, true))}>
                Sou responsável e autorizo
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              className={PLAIN}
              onClick={() => void act(async () => downloadJson(await wards.data(w.id), 'dados-da-conta-lacor.json'))}
            >
              Baixar os dados
            </button>
            <ConfirmButton
              label="Já tem 17 anos"
              confirm="Encerrar o vínculo comigo"
              onConfirm={() => void act(() => wards.release(w.id))}
            />
            <ConfirmButton
              label="Apagar a conta"
              confirm="Apagar conta, projetos e entregas"
              onConfirm={() => void act(() => wards.remove(w.id))}
            />
          </div>
        </article>
      ))}
    </section>
  );
}
