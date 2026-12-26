import { create } from 'zustand';

interface UiState {
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  partsOpen: boolean;
  setPartsOpen: (open: boolean) => void;
  appearanceOpen: boolean;
  setAppearanceOpen: (open: boolean) => void;
  aiOpen: boolean;
  setAiOpen: (open: boolean) => void;
  duelOpen: boolean;
  setDuelOpen: (open: boolean) => void;
  /** Passo do tutorial; null quando fechado. */
  tourStep: number | null;
  setTourStep: (step: number | null) => void;
}

export const useUiStore = create<UiState>((set) => ({
  paletteOpen: false,
  setPaletteOpen: (paletteOpen) => set({ paletteOpen }),
  partsOpen: false,
  setPartsOpen: (partsOpen) => set({ partsOpen }),
  appearanceOpen: false,
  setAppearanceOpen: (appearanceOpen) => set({ appearanceOpen }),
  aiOpen: false,
  setAiOpen: (aiOpen) => set({ aiOpen }),
  duelOpen: false,
  setDuelOpen: (duelOpen) => set({ duelOpen }),
  tourStep: null,
  setTourStep: (tourStep) => set({ tourStep }),
}));
