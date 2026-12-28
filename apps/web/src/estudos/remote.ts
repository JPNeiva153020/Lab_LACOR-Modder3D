import { useEffect, useState } from 'react';
import { RemoteError } from '../cloud/remoteError.js';

export interface Remote<T> {
  data: T | null;
  error: string | null;
  again: () => void;
}
export const explain = (e: unknown): string =>
  e instanceof RemoteError && e.kind !== 'offline' && e.kind !== 'other'
    ? 'Sua entrada venceu ou você não tem acesso a isto. Volte ao laboratório e entre de novo.'
    : 'Não foi possível buscar os dados. Confira a internet e tente de novo.';

/** Busca no banco sempre que `key` muda; resposta velha é jogada fora. */
export function useRemote<T>(key: string, load: () => Promise<T>): Remote<T> {
  const [state, setState] = useState<{ key: string; data: T | null; error: string | null }>({ key, data: null, error: null });
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    let live = true;
    setState({ key, data: null, error: null });
    load().then(
      (data) => live && setState({ key, data, error: null }),
      (e: unknown) => live && setState({ key, data: null, error: explain(e) }),
    );
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, turn]);
  return { data: state.key === key ? state.data : null, error: state.error, again: () => setTurn(turn + 1) };
}
