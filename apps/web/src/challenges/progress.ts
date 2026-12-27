import { create } from 'zustand';

const KEY = 'lacor_challenges_done';
const read = (): string[] => {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
};

interface ChallengeProgress {
  done: string[];
  finish: (id: string) => void;
}

/** Projetos de cenário que já passaram no teste, neste navegador. */
export const useChallengeProgress = create<ChallengeProgress>((set, get) => ({
  done: read(),
  finish: (id) => {
    if (get().done.includes(id)) return;
    set({ done: [...get().done, id] });
    try {
      localStorage.setItem(KEY, JSON.stringify(get().done));
    } catch {
      // Sem armazenamento, o selo vale até recarregar.
    }
  },
}));
