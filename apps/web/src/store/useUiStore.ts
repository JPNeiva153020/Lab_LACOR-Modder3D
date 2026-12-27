import { create } from 'zustand';

/** Páginas da tela inicial. */
export type HomePage = 'start' | 'training' | 'events' | 'classes' | 'projects' | 'admin';
const PAGES: HomePage[] = ['start', 'training', 'events', 'classes', 'projects', 'admin'];
const PAGE_KEY = 'lacor_home_area';
const readPage = (): HomePage => {
  try {
    return PAGES.find((p) => p === localStorage.getItem(PAGE_KEY)) ?? 'start';
  } catch {
    return 'start';
  }
};

interface UiState {
  homeArea: HomePage;
  setHomeArea: (area: HomePage) => void;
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
  homeArea: readPage(),
  setHomeArea: (homeArea) => {
    set({ homeArea });
    try {
      localStorage.setItem(PAGE_KEY, homeArea);
    } catch {
      // Sem localStorage, a escolha vale só até recarregar.
    }
  },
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
