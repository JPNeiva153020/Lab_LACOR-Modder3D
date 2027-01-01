import { useSyncExternalStore, type ReactNode } from 'react';

/** Um valor que muda muitas vezes por segundo. Quem o lê por <Live> redesenha sozinho, sem a tela em volta. */
export interface Feed<T> {
  get: () => T;
  set: (next: T) => void;
  listen: (redraw: () => void) => () => void;
}

export function createFeed<T>(first: T): Feed<T> {
  let value = first;
  const readers = new Set<() => void>();
  return {
    get: () => value,
    set: (next) => {
      if (Object.is(next, value)) return;
      value = next;
      readers.forEach((redraw) => redraw());
    },
    listen: (redraw) => {
      readers.add(redraw);
      return () => void readers.delete(redraw);
    },
  };
}

/** Só isto redesenha quando o valor muda. */
export function Live<T>({ feed, children }: { feed: Feed<T>; children: (value: T) => ReactNode }) {
  return children(useSyncExternalStore(feed.listen, feed.get));
}

/** Uma parte do valor. A tela só redesenha quando esta parte muda; ela precisa ser um número, texto ou sim/não. */
export const useFeed = <T, P extends string | number | boolean | null>(feed: Feed<T>, pick: (value: T) => P): P => useSyncExternalStore(feed.listen, () => pick(feed.get()));
