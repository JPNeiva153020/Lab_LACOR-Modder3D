import { create } from 'zustand';

export const GARAGE_MAX = 24;
/** O que todo robô guardado tem. */
export interface Kept {
  id: string;
  name: string;
}

/** Robô de uma conta, com o que falta contar para a nuvem. */
export interface GarageEntry<T extends Kept> {
  robot: T;
  /** Revisão da nuvem; 0 enquanto não subiu. */
  rev: number;
  dirty: boolean;
  deleted: boolean;
}

export interface Garage<T extends Kept> {
  owner: string | null;
  /** O que aparece na oficina: os da conta, ou os deste navegador quando ninguém entrou. */
  robots: T[];
  /** Com a conta aberta, os que ficaram só neste navegador. */
  loose: T[];
  entries: GarageEntry<T>[];
  /** Falso quando o navegador não deixou guardar. */
  saved: boolean;
  put: (robot: T) => void;
  remove: (id: string) => void;
  setOwner: (owner: string | null) => void;
  /** Leva para a conta os que estão só neste navegador. */
  adopt: () => void;
  /** Troca uma entrada só se ela ainda é a que a sincronização leu; null tira. */
  settle: (before: GarageEntry<T> | null, after: GarageEntry<T> | null) => boolean;
  /** Ao sair: o que não subiu, ou tudo, fica neste navegador sem dono. */
  release: (keepAll: boolean) => void;
}

let onChange: () => void = () => undefined;
export const setGarageListener = (listener: () => void): void => {
  onChange = listener;
};

/** Robôs guardados neste navegador e na conta. `parse` devolve undefined para um robô estragado. */
export function createGarage<T extends Kept>(key: string, parse: (raw: unknown) => T | undefined) {
  const keyOf = (owner: string | null) => (owner ? `${key}:${owner}` : key);

  /** Um robô estragado não leva os outros junto. */
  function readList(owner: string | null): unknown[] {
    try {
      const raw: unknown = JSON.parse(localStorage.getItem(keyOf(owner)) ?? '[]');
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  }
  const readLoose = (): T[] => readList(null).flatMap((r) => parse(r) ?? []);
  const readEntries = (owner: string): GarageEntry<T>[] =>
    readList(owner).flatMap((raw) => {
      const e = raw as Partial<GarageEntry<T>> | null;
      const robot = parse(e?.robot);
      return robot ? [{ robot, rev: Number(e?.rev) || 0, dirty: e?.dirty !== false, deleted: e?.deleted === true }] : [];
    });

  const useStore = create<Garage<T>>((set, get) => {
    const write = (owner: string | null, list: unknown[]): boolean => {
      try {
        if (list.length > 0) localStorage.setItem(keyOf(owner), JSON.stringify(list));
        else localStorage.removeItem(keyOf(owner));
        return true;
      } catch {
        return false;
      }
    };
    const showLoose = (robots: T[]) => {
      const saved = write(null, robots);
      set(get().owner ? { loose: robots, saved } : { robots, saved });
    };
    const showEntries = (entries: GarageEntry<T>[]) =>
      set({ entries, robots: entries.filter((e) => !e.deleted).map((e) => e.robot), saved: write(get().owner, entries) });
    const replaceIn = <X,>(list: X[], at: number, next: X): X[] => (at < 0 ? [next, ...list] : list.map((x, i) => (i === at ? next : x)));

    return {
      owner: null,
      robots: readLoose(),
      loose: [],
      entries: [],
      saved: true,
      put: (robot) => {
        const { owner, robots, entries } = get();
        if (!owner) return showLoose(replaceIn(robots, robots.findIndex((r) => r.id === robot.id), robot));
        const at = entries.findIndex((e) => e.robot.id === robot.id);
        showEntries(replaceIn(entries, at, { robot, rev: entries[at]?.rev ?? 0, dirty: true, deleted: false }));
        onChange();
      },
      remove: (id) => {
        const { owner, robots, entries } = get();
        if (!owner) return showLoose(robots.filter((r) => r.id !== id));
        // O envio pode estar a caminho: a marca fica até a nuvem confirmar
        showEntries(entries.map((e) => (e.robot.id === id ? { ...e, dirty: true, deleted: true } : e)));
        onChange();
      },
      setOwner: (owner) => {
        const entries = owner ? readEntries(owner) : [];
        const loose = readLoose();
        set({
          owner,
          entries,
          robots: owner ? entries.filter((e) => !e.deleted).map((e) => e.robot) : loose,
          loose: owner ? loose : [],
        });
      },
      adopt: () => {
        const { owner, loose, robots } = get();
        if (!owner) return;
        const moving = loose.slice(0, Math.max(0, GARAGE_MAX - robots.length));
        moving.forEach((r) => get().put(r));
        if (get().saved) showLoose(loose.slice(moving.length));
      },
      settle: (before, after) => {
        const { entries } = get();
        if (!before) {
          if (!after || entries.some((e) => e.robot.id === after.robot.id)) return false;
          showEntries([...entries, after]);
          return true;
        }
        const at = entries.indexOf(before);
        if (at < 0) return false;
        showEntries(after ? replaceIn(entries, at, after) : entries.filter((_, i) => i !== at));
        return true;
      },
      release: (keepAll) => {
        const { owner, entries, loose } = get();
        if (!owner) return;
        const kept = entries.filter((e) => !e.deleted && (keepAll || e.dirty)).map((e) => e.robot);
        const ids = new Set(kept.map((r) => r.id));
        if (write(null, [...kept, ...loose.filter((r) => !ids.has(r.id))])) write(owner, []);
        get().setOwner(null);
      },
    };
  });

  // Outra aba mexeu nos robôs
  if (typeof window !== 'undefined') {
    window.addEventListener?.('storage', (e) => {
      const { owner, setOwner } = useStore.getState();
      if (e.key === keyOf(owner) || e.key === key) setOwner(owner);
    });
  }
  return Object.assign(useStore, { parse });
}
export type GarageStore<T extends Kept> = ReturnType<typeof createGarage<T>>;
