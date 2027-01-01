import { useState } from 'react';
import type { LegoSection } from '@lacor/schema';
import { useCloudStore } from '../cloud/useCloudStore.js';
import { HUBS, sanitizeLego } from '../lego/config.js';
import { useLegoGarage } from '../lego/useLegoGarage.js';
import { GARAGE_MAX } from '../project/garage.js';
import { useLegoStore } from '../store/useLegoStore.js';
import { useUiStore } from '../store/useUiStore.js';
import { ConfirmButton } from './ConfirmButton.js';

const BUTTON = 'min-h-8 px-2.5 rounded bg-raised hover:bg-raised/70 disabled:text-ink-3';
/** O banco aceita até 300 mil caracteres por robô. */
const MAX_TEXT = 280_000;

/** Robôs guardados na conta: servem em qualquer projeto e nas corridas. */
export function RobotShelf({ config }: { config: LegoSection }) {
  const robots = useLegoGarage((s) => s.robots);
  const saved = useLegoGarage((s) => s.saved);
  const loose = useLegoGarage((s) => s.loose.length);
  const signedIn = useCloudStore((s) => s.phase === 'ready');
  const [name, setName] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [before, setBefore] = useState<LegoSection | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const current = robots.find((r) => r.id === openId);
  const full = robots.length >= GARAGE_MAX;

  const put = (id: string, label: string) => {
    if (JSON.stringify(config).length > MAX_TEXT) return setMessage('Este robô é grande demais para guardar. Programas em blocos muito longos costumam ser a causa.');
    useLegoGarage.getState().put({ id, name: label, lego: config });
    setOpenId(id);
    setBefore(null);
    setMessage(`“${label}” guardado.`);
  };
  const load = (lego: LegoSection) => useLegoStore.setState((s) => ({ config: { ...sanitizeLego(lego), track: s.config.track }, touched: true, past: [], future: [] }));

  return (
    <section data-testid="robot-shelf" className="space-y-2 border-t border-line pt-3">
      <h3 className="text-ink">Meus robôs</h3>
      <form
        className="flex gap-1.5"
        onSubmit={(e) => {
          e.preventDefault();
          put(crypto.randomUUID(), name.trim() || `Robô ${HUBS[config.hub].name}`);
          setName('');
        }}
      >
        <input data-testid="shelf-name" aria-label="Nome do robô" placeholder="Nome do robô" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} className="w-full min-w-0 h-8 bg-input border border-line rounded px-2 text-ink" />
        <button type="submit" data-testid="shelf-save" disabled={full} className={BUTTON}>
          Guardar
        </button>
      </form>
      {current && (
        <button type="button" data-testid="shelf-update" onClick={() => put(current.id, current.name)} className={`w-full ${BUTTON}`}>
          Salvar mudanças em “{current.name}”
        </button>
      )}
      {message && (
        <p role="status" className="text-ink-2">
          {message}
        </p>
      )}
      {before && (
        <button
          type="button"
          data-testid="shelf-undo"
          className={`w-full ${BUTTON}`}
          onClick={() => {
            load(before);
            setBefore(null);
            setOpenId(null);
            setMessage(null);
          }}
        >
          Voltar ao robô que estava aberto
        </button>
      )}
      {!saved && (
        <p role="alert" className="text-warn-ink">
          O navegador não deixou guardar. {signedIn ? 'O robô ainda vai para a sua conta se esta página ficar aberta.' : 'O robô some quando esta página fechar.'}
        </p>
      )}
      <ul className="space-y-1.5">
        {robots.map((r) => (
          <li key={r.id} className="p-2 rounded bg-input">
            <p className="text-ink truncate">{r.name}</p>
            <p className="text-ink-2">{HUBS[r.lego.hub].name}{r.lego.second ? ', duas centrais' : ''}</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <button
                type="button"
                className={BUTTON}
                onClick={() => {
                  setBefore(config);
                  load(r.lego);
                  setOpenId(r.id);
                  setMessage(`“${r.name}” aberto.`);
                }}
              >
                Abrir
              </button>
              <ConfirmButton label="Apagar" confirm="Apagar de vez" onConfirm={() => useLegoGarage.getState().remove(r.id)} />
            </div>
          </li>
        ))}
      </ul>
      {signedIn && loose > 0 && (
        <button type="button" data-testid="shelf-adopt" disabled={full} className={`w-full ${BUTTON}`} onClick={() => useLegoGarage.getState().adopt()}>
          Levar {loose === 1 ? 'o robô' : `os ${loose} robôs`} deste computador para a conta
        </button>
      )}
      <p className="text-[11px] text-ink-2 leading-snug">
        {full ? `O limite é de ${GARAGE_MAX} robôs. Apague um para guardar outro.` : signedIn ? 'Ficam na sua conta e abrem em qualquer computador.' : 'Ficam neste navegador. Entre na conta para não perder.'}
      </p>
      <button type="button" data-testid="open-race" onClick={() => useUiStore.getState().setRaceOpen(true)} className="w-full min-h-8 rounded bg-accent-solid text-white font-medium">
        Correr contra outra equipe
      </button>
    </section>
  );
}
