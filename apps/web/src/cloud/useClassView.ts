import { create } from 'zustand';

interface ClassView {
  /** Turma aberta; sobrevive a abrir uma entrega e voltar. */
  classId: string | null;
  /** Sobe quando algo mudou fora da tela de turmas. */
  version: number;
  open: (classId: string | null) => void;
  bump: () => void;
}

export const useClassView = create<ClassView>((set) => ({
  classId: null,
  version: 0,
  open: (classId) => set({ classId }),
  bump: () => set((s) => ({ version: s.version + 1 })),
}));
