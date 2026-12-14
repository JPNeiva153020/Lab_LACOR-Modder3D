import { create } from 'zustand';
import type {
  CircuitPartInstance,
  PinRef,
  ProjectDocument,
  RotationDeg,
  Wire,
} from '@lacor/schema';
import { CATALOG_BY_ID, LACOR_PRESETS } from '@lacor/catalog';
import { runErc, type ErcReport } from '@lacor/circuit-core';

export type ViewMode = '3d' | '2d';
export type ToolMode = 'select' | 'wire' | 'delete_wire';
export type RightTab = 'inspector' | 'erc';

export interface HoveredPinInfo {
  partId: string;
  partLabel: string;
  pinId: string;
  pinName: string;
  pinType: string;
  voltageLabel: string;
  netId?: string;
  reservedReason?: string;
  screenX: number;
  screenY: number;
}

export interface CameraCommand {
  seq: number;
  kind: 'fit' | 'focus_part' | 'preset';
  partId?: string;
  preset?: 'iso' | 'top' | 'closeup';
}

interface LabState {
  project: ProjectDocument;
  ercReport: ErcReport;
  viewMode: ViewMode;
  toolMode: ToolMode;
  selectedPartId: string | null;
  selectedWireId: string | null;
  wiringStart: PinRef | null;
  wireColor: string;
  hoveredPin: HoveredPinInfo | null;
  cursorMm: [number, number];
  rightTab: RightTab;
  leftOpen: boolean;
  rightOpen: boolean;
  cameraCommand: CameraCommand | null;

  loadPreset: (presetId: string) => void;
  setViewMode: (mode: ViewMode) => void;
  toggleViewMode: () => void;
  setToolMode: (mode: ToolMode) => void;
  setWireColor: (color: string) => void;
  selectPart: (partId: string | null) => void;
  selectWire: (wireId: string | null) => void;
  setHoveredPin: (info: HoveredPinInfo | null) => void;
  setCursorMm: (pos: [number, number]) => void;
  setRightTab: (tab: RightTab) => void;
  toggleLeft: () => void;
  toggleRight: () => void;

  addPart: (componentId: string) => void;
  movePart: (partId: string, pos: [number, number]) => void;
  rotatePart: (partId: string, deltaDeg?: number) => void;
  updatePartAttr: (partId: string, key: string, value: string | number | boolean) => void;
  removePart: (partId: string) => void;
  startOrFinishWire: (ref: PinRef) => void;
  cancelWiring: () => void;
  removeWire: (wireId: string) => void;

  requestFitAll: () => void;
  requestFocusPart: (partId: string) => void;
  requestCameraPreset: (preset: 'iso' | 'top' | 'closeup') => void;
}

function cloneProject(doc: ProjectDocument): ProjectDocument {
  return JSON.parse(JSON.stringify(doc)) as ProjectDocument;
}

const initialProject = cloneProject(LACOR_PRESETS[0]);
const initialErc = runErc(
  initialProject.circuit.parts,
  initialProject.circuit.wires,
  CATALOG_BY_ID,
);

let cmdSeq = 1;

export const useLabStore = create<LabState>((set, get) => ({
  project: initialProject,
  ercReport: initialErc,
  viewMode: '3d',
  toolMode: 'select',
  selectedPartId: initialProject.circuit.parts[0]?.instanceId ?? null,
  selectedWireId: null,
  wiringStart: null,
  wireColor: '#38bdf8',
  hoveredPin: null,
  cursorMm: [0, 0],
  rightTab: 'erc',
  leftOpen: true,
  rightOpen: true,
  cameraCommand: null,

  loadPreset: (presetId) => {
    const found = LACOR_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    const next = cloneProject(found);
    const ercReport = runErc(next.circuit.parts, next.circuit.wires, CATALOG_BY_ID);
    set({
      project: next,
      ercReport,
      selectedPartId: next.circuit.parts[0]?.instanceId ?? null,
      selectedWireId: null,
      wiringStart: null,
      rightTab: ercReport.issues.length > 0 ? 'erc' : 'inspector',
      cameraCommand: { seq: cmdSeq++, kind: 'fit' },
    });
  },

  setViewMode: (viewMode) => set({ viewMode }),
  toggleViewMode: () => set((s) => ({ viewMode: s.viewMode === '3d' ? '2d' : '3d' })),
  setToolMode: (toolMode) => set({ toolMode, wiringStart: null }),
  setWireColor: (wireColor) => set({ wireColor }),
  selectPart: (selectedPartId) =>
    set((s) => ({
      selectedPartId,
      selectedWireId: null,
      rightTab: selectedPartId ? 'inspector' : s.rightTab,
    })),
  selectWire: (selectedWireId) => set({ selectedWireId, selectedPartId: null }),
  setHoveredPin: (hoveredPin) => set({ hoveredPin }),
  setCursorMm: (cursorMm) => set({ cursorMm }),
  setRightTab: (rightTab) => set({ rightTab }),
  toggleLeft: () => set((s) => ({ leftOpen: !s.leftOpen })),
  toggleRight: () => set((s) => ({ rightOpen: !s.rightOpen })),

  addPart: (componentId) => {
    const manifest = CATALOG_BY_ID[componentId];
    if (!manifest) return;
    const { project } = get();
    const count = project.circuit.parts.filter((p) => p.componentId === componentId).length + 1;
    const instanceId = `${componentId.split('.').pop()}_${Date.now().toString(36).slice(-4)}`;
    const offset = ((project.circuit.parts.length % 5) - 2) * 18;
    const newPart: CircuitPartInstance = {
      instanceId,
      componentId,
      label: `${manifest.shortName} #${count}`,
      positionMm: [offset, 55],
      rotationDeg: 0,
      attrs: { ...manifest.defaultAttrs },
    };
    const parts = [...project.circuit.parts, newPart];
    const next: ProjectDocument = {
      ...project,
      circuit: { ...project.circuit, parts },
    };
    set({
      project: next,
      ercReport: runErc(parts, next.circuit.wires, CATALOG_BY_ID),
      selectedPartId: instanceId,
      rightTab: 'inspector',
    });
  },

  movePart: (partId, pos) => {
    const { project } = get();
    const snapped: [number, number] = [
      Number((Math.round(pos[0] / 2.54) * 2.54).toFixed(2)),
      Number((Math.round(pos[1] / 2.54) * 2.54).toFixed(2)),
    ];
    const parts = project.circuit.parts.map((p) =>
      p.instanceId === partId ? { ...p, positionMm: snapped } : p,
    );
    const next: ProjectDocument = {
      ...project,
      circuit: { ...project.circuit, parts },
    };
    set({ project: next });
  },

  rotatePart: (partId, deltaDeg = 90) => {
    const { project } = get();
    const parts = project.circuit.parts.map((p) => {
      if (p.instanceId !== partId) return p;
      const nextRot = (((p.rotationDeg + deltaDeg) % 360) + 360) % 360;
      return { ...p, rotationDeg: nextRot as RotationDeg };
    });
    set({ project: { ...project, circuit: { ...project.circuit, parts } } });
  },

  updatePartAttr: (partId, key, value) => {
    const { project } = get();
    const parts = project.circuit.parts.map((p) =>
      p.instanceId === partId ? { ...p, attrs: { ...p.attrs, [key]: value } } : p,
    );
    const next: ProjectDocument = {
      ...project,
      circuit: { ...project.circuit, parts },
    };
    set({
      project: next,
      ercReport: runErc(parts, next.circuit.wires, CATALOG_BY_ID),
    });
  },

  removePart: (partId) => {
    const { project } = get();
    const parts = project.circuit.parts.filter((p) => p.instanceId !== partId);
    const wires = project.circuit.wires.filter(
      (w) => w.from.partId !== partId && w.to.partId !== partId,
    );
    const next: ProjectDocument = { ...project, circuit: { parts, wires } };
    set({
      project: next,
      ercReport: runErc(parts, wires, CATALOG_BY_ID),
      selectedPartId: null,
    });
  },

  startOrFinishWire: (ref) => {
    const { wiringStart, project, wireColor } = get();
    if (!wiringStart) {
      set({ wiringStart: ref });
      return;
    }
    if (wiringStart.partId === ref.partId && wiringStart.pinId === ref.pinId) {
      set({ wiringStart: null });
      return;
    }
    const newWire: Wire = {
      id: `w_${Date.now().toString(36).slice(-5)}`,
      from: wiringStart,
      to: ref,
      color: wireColor,
    };
    const wires = [...project.circuit.wires, newWire];
    const next: ProjectDocument = { ...project, circuit: { ...project.circuit, wires } };
    set({
      project: next,
      ercReport: runErc(next.circuit.parts, wires, CATALOG_BY_ID),
      wiringStart: null,
    });
  },

  cancelWiring: () => set({ wiringStart: null }),

  removeWire: (wireId) => {
    const { project } = get();
    const wires = project.circuit.wires.filter((w) => w.id !== wireId);
    const next: ProjectDocument = { ...project, circuit: { ...project.circuit, wires } };
    set({
      project: next,
      ercReport: runErc(next.circuit.parts, wires, CATALOG_BY_ID),
      selectedWireId: null,
    });
  },

  requestFitAll: () => set({ cameraCommand: { seq: cmdSeq++, kind: 'fit' } }),
  requestFocusPart: (partId) =>
    set({
      selectedPartId: partId,
      cameraCommand: { seq: cmdSeq++, kind: 'focus_part', partId },
    }),
  requestCameraPreset: (preset) =>
    set({ cameraCommand: { seq: cmdSeq++, kind: 'preset', preset } }),
}));
