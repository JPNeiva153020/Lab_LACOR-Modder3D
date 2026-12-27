import { create } from 'zustand';

const KEY = 'lacor_study';
/** Acertos, de cinco, para o módulo contar como concluído. */
export const PASS = 4;

const read = (): Record<string, number> => {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    if (typeof value !== 'object' || value === null) return {};
    return Object.fromEntries(Object.entries(value).filter((e): e is [string, number] => typeof e[1] === 'number'));
  } catch {
    return {};
  }
};

interface StudyProgress {
  /** Melhor resultado no quiz de cada módulo. */
  best: Record<string, number>;
  record: (moduleId: string, score: number) => void;
}

export const useStudy = create<StudyProgress>((set, get) => ({
  best: read(),
  record: (moduleId, score) => {
    if ((get().best[moduleId] ?? -1) >= score) return;
    const best = { ...get().best, [moduleId]: score };
    set({ best });
    try {
      localStorage.setItem(KEY, JSON.stringify(best));
    } catch {
      // Sem armazenamento, o resultado vale até recarregar.
    }
  },
}));
