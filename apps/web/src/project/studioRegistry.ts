import { create } from 'zustand';
import type { LacorProjectV2 } from '@lacor/schema';
import { customPartsOf, usePartsStore } from '../parts/usePartsStore.js';
import type { HistoryStatus } from '../store/docHistory.js';

export type StudioKey = 'electronics' | 'cad' | 'assembly' | 'arena' | 'lego';

export interface StudioAdapter<K extends StudioKey> {
  capture: () => LacorProjectV2[K];
  apply: (section: LacorProjectV2[K]) => void;
  /** Chama `onChange` quando algo que vai para o arquivo muda. */
  subscribe: (onChange: () => void) => void;
  undo?: () => void;
  redo?: () => void;
}

type AdapterMap = { [K in StudioKey]?: StudioAdapter<K> };

const adapters: AdapterMap = {};
let current: LacorProjectV2 | null = null;
let applying = false;
let onDirty: () => void = () => undefined;

const NO_HISTORY: HistoryStatus = { canUndo: false, canRedo: false };

export const useStudioHistory = create<Record<StudioKey, HistoryStatus>>(() => ({
  electronics: NO_HISTORY,
  cad: NO_HISTORY,
  assembly: NO_HISTORY,
  arena: NO_HISTORY,
  lego: NO_HISTORY,
}));

export function setHistoryStatus(key: StudioKey, status: HistoryStatus): void {
  const prev = useStudioHistory.getState()[key];
  if (prev.canUndo === status.canUndo && prev.canRedo === status.canRedo) return;
  useStudioHistory.setState({ [key]: status });
}

export const undoStudio = (key: StudioKey) => adapters[key]?.undo?.();
export const redoStudio = (key: StudioKey) => adapters[key]?.redo?.();

function applySection<K extends StudioKey>(key: K, project: LacorProjectV2): void {
  const adapter = adapters[key] as StudioAdapter<K> | undefined;
  if (!adapter) return;
  applying = true;
  try {
    adapter.apply(project[key]);
  } finally {
    applying = false;
  }
}

/**
 * Cada estúdio se registra quando seu código é carregado. CAD, Montagem e Arena são chunks
 * sob demanda; até abrirem, a seção deles permanece intacta no projeto atual.
 */
export function registerStudio<K extends StudioKey>(key: K, adapter: StudioAdapter<K>): void {
  (adapters as Record<string, unknown>)[key] = adapter;
  if (current) applySection(key, current);
  adapter.subscribe(() => {
    if (!applying && current) onDirty();
  });
}

export function setDirtyListener(listener: () => void): void {
  onDirty = listener;
}

export function loadIntoStudios(project: LacorProjectV2): void {
  current = project;
  // Antes dos estúdios: a bancada procura cada peça no catálogo ao abrir
  usePartsStore.getState().setProjectParts(project.customParts);
  applySection('electronics', project);
  applySection('cad', project);
  applySection('assembly', project);
  applySection('arena', project);
  applySection('lego', project);
}

export function captureFromStudios(): LacorProjectV2 | null {
  if (!current) return null;
  const next = {
    ...current,
    electronics: adapters.electronics?.capture() ?? current.electronics,
    cad: adapters.cad?.capture() ?? current.cad,
    assembly: adapters.assembly?.capture() ?? current.assembly,
    arena: adapters.arena?.capture() ?? current.arena,
    lego: adapters.lego?.capture() ?? current.lego,
  };
  current = { ...next, customParts: customPartsOf(next) };
  return current;
}

export function getCurrentProject(): LacorProjectV2 | null {
  return current;
}

export function updateCurrentProject(
  patch: Partial<Pick<LacorProjectV2, 'projectId' | 'metadata'>>,
): void {
  if (current) current = { ...current, ...patch };
}

export function closeCurrentProject(): void {
  usePartsStore.getState().setProjectParts([]);
  current = null;
}
