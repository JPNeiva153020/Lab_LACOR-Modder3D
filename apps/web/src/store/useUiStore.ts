import { create } from 'zustand';

interface UiState {
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  partsOpen: boolean;
  setPartsOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  paletteOpen: false,
  setPaletteOpen: (paletteOpen) => set({ paletteOpen }),
  partsOpen: false,
  setPartsOpen: (partsOpen) => set({ partsOpen }),
}));
