import { create } from 'zustand';

/** Páginas da tela inicial. */
export type HomePage = 'start' | 'scenarios' | 'learn' | 'training' | 'events' | 'classes' | 'projects' | 'admin';
const PAGES: HomePage[] = ['start', 'scenarios', 'learn', 'training', 'events', 'classes', 'projects', 'admin'];
const PAGE_KEY = 'lacor_home_area';
const readPage = (): HomePage => {
  try {
    return PAGES.find((p) => p === localStorage.getItem(PAGE_KEY)) ?? 'start';
  } catch {
    return 'start';
  }
};

/** Cenário 3D aberto: escolher peça e lugar, ou ver o projeto funcionando. */
export interface Stage {
  challengeId: string;
  mode: 'plan' | 'test';
}

interface UiState {
  stage: Stage | null;
  setStage: (stage: Stage | null) => void;
  /** Módulo, peça ou projeto aberto na área de aprender. */
  lesson: string | null;
  openLesson: (id: string | null) => void;
  homeArea: HomePage;
  setHomeArea: (area: HomePage) => void;
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  partsOpen: boolean;
  setPartsOpen: (open: boolean) => void;
  /** Inventário mestre aberto, com a busca com que ele começa. */
  inventory: { query?: string; works?: 'sim' | 'wiring' | 'assembly' | 'sheet'; /** Abre nos kits: de um cenário, ou do projeto aberto com ''. */ kit?: string } | null;
  setInventory: (inventory: UiState['inventory']) => void;
  appearanceOpen: boolean;
  setAppearanceOpen: (open: boolean) => void;
  /** Painel dos assistentes. */
  aiOpen: boolean;
  setAiOpen: (open: boolean) => void;
  manualOpen: boolean;
  setManualOpen: (open: boolean) => void;
  /** Título do passo aberto no manual, para o assistente saber do que se fala. */
  manualStep: string | null;
  duelOpen: boolean;
  setDuelOpen: (open: boolean) => void;
  raceOpen: boolean;
  setRaceOpen: (open: boolean) => void;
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
  stage: null,
  setStage: (stage) => set({ stage }),
  lesson: null,
  openLesson: (lesson) => set({ lesson }),
  paletteOpen: false,
  setPaletteOpen: (paletteOpen) => set({ paletteOpen }),
  partsOpen: false,
  setPartsOpen: (partsOpen) => set({ partsOpen }),
  inventory: null,
  setInventory: (inventory) => set({ inventory }),
  appearanceOpen: false,
  setAppearanceOpen: (appearanceOpen) => set({ appearanceOpen }),
  aiOpen: false,
  setAiOpen: (aiOpen) => set({ aiOpen }),
  manualOpen: false,
  setManualOpen: (manualOpen) => set({ manualOpen, manualStep: null }),
  manualStep: null,
  duelOpen: false,
  setDuelOpen: (duelOpen) => set({ duelOpen }),
  raceOpen: false,
  setRaceOpen: (raceOpen) => set({ raceOpen }),
  tourStep: null,
  setTourStep: (tourStep) => set({ tourStep }),
}));
