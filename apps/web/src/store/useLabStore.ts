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
import { FIRMWARE_PRESETS } from '@lacor/sim-kernel';
import { simController } from '../sim/simController.js';

export type WorkspaceTab = 'electronics' | 'cad';
export type ViewMode = '3d' | '2d';
export type Theme2d = 'dark' | 'light';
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
  breadboardGroup?: string;
  breadboardGroupLabel?: string;
  reservedReason?: string;
  ercPreview?: {
    severity: 'CRITICAL' | 'WARNING';
    title: string;
  } | null;
  screenX: number;
  screenY: number;
}

export interface HoveredPartInfo {
  partId: string;
  shortName: string;
  summary: string;
  tip: string;
}

export interface CameraCommand {
  seq: number;
  kind: 'fit' | 'focus_part' | 'preset';
  partId?: string;
  preset?:
    | 'iso'
    | 'top'
    | 'closeup'
    | 'closeup_uno'
    | 'closeup_heltec'
    | 'closeup_breadboard'
    | 'closeup_servo';
}

export interface SerialLogEntry {
  id: number;
  tsMs: number;
  line: string;
}

export interface CompileStatus {
  ok: boolean;
  byteLength: number;
  instructionCount: number;
  sourceLabel: string;
  error?: string;
}

interface LabState {
  workspaceTab: WorkspaceTab;
  project: ProjectDocument;
  ercReport: ErcReport;
  viewMode: ViewMode;
  theme2d: Theme2d;
  toolMode: ToolMode;
  selectedPartId: string | null;
  selectedWireId: string | null;
  wiringStart: PinRef | null;
  wiringWaypoints: [number, number][];
  wireColor: string;
  hoveredPin: HoveredPinInfo | null;
  hoveredPart: HoveredPartInfo | null;
  cursorMm: [number, number];
  rightTab: RightTab;
  leftOpen: boolean;
  rightOpen: boolean;
  cameraCommand: CameraCommand | null;

  // Simulation & Firmware state (avr8js real ATmega328P)
  simRunning: boolean;
  simTimeMs: number;
  simCycles: number;
  simPinStates: Record<string, boolean>;
  simServoAngleDeg: number | null;
  serialLogs: SerialLogEntry[];
  firmwareId: string;
  firmwareCode: string;
  compileStatus: CompileStatus;
  drawerOpen: boolean;

  setWorkspaceTab: (tab: WorkspaceTab) => void;
  loadPreset: (presetId: string) => void;
  setViewMode: (mode: ViewMode) => void;
  toggleViewMode: () => void;
  setTheme2d: (theme: Theme2d) => void;
  toggleTheme2d: () => void;
  setToolMode: (mode: ToolMode) => void;
  setWireColor: (color: string) => void;
  selectPart: (partId: string | null) => void;
  selectWire: (wireId: string | null) => void;
  setHoveredPin: (info: HoveredPinInfo | null) => void;
  setHoveredPart: (info: HoveredPartInfo | null) => void;
  setCursorMm: (pos: [number, number]) => void;
  setRightTab: (tab: RightTab) => void;
  toggleLeft: () => void;
  toggleRight: () => void;

  addPart: (componentId: string) => void;
  movePart: (partId: string, pos: [number, number], exact?: boolean) => void;
  rotatePart: (partId: string, deltaDeg?: number) => void;
  updatePartAttr: (partId: string, key: string, value: string | number | boolean) => void;
  removePart: (partId: string) => void;
  startOrFinishWire: (ref: PinRef) => void;
  addWiringWaypoint: (pt: [number, number]) => void;
  popWiringWaypoint: () => void;
  cancelWiring: () => void;
  removeWire: (wireId: string) => void;

  requestFitAll: () => void;
  requestFocusPart: (partId: string) => void;
  requestCameraPreset: (
    preset:
      | 'iso'
      | 'top'
      | 'closeup'
      | 'closeup_uno'
      | 'closeup_heltec'
      | 'closeup_breadboard'
      | 'closeup_servo',
  ) => void;

  // Simulation actions
  toggleDrawer: () => void;
  setDrawerOpen: (open: boolean) => void;
  selectFirmwarePreset: (firmwareId: string) => void;
  setFirmwareCode: (code: string) => void;
  startSimulation: () => void;
  stopSimulation: () => void;
  resetSimulation: () => void;
  loadExternalHex: (fileName: string, hexText: string) => void;
  clearSerial: () => void;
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
const initialFw = FIRMWARE_PRESETS[0];

let cmdSeq = 1;
let serialSeq = 1;

export const useLabStore = create<LabState>((set, get) => {
  simController.setUiHandler((snap, newLines) => {
    set((s) => {
      const appended =
        newLines.length > 0
          ? [
              ...s.serialLogs,
              ...newLines.map((l) => ({ id: serialSeq++, tsMs: l.tsMs, line: l.line })),
            ].slice(-120)
          : s.serialLogs;
      return {
        simTimeMs: snap.simTimeMs,
        simCycles: snap.cycles,
        simPinStates: snap.pins,
        simServoAngleDeg: snap.servoAngleD9,
        serialLogs: appended,
      };
    });
  });

  return {
    workspaceTab: 'electronics',
    project: initialProject,
    ercReport: initialErc,
    viewMode: '3d',
    theme2d: 'dark',
    toolMode: 'select',
    selectedPartId: initialProject.circuit.parts[0]?.instanceId ?? null,
    selectedWireId: null,
    wiringStart: null,
    wiringWaypoints: [],
    wireColor: '#38bdf8',
    hoveredPin: null,
    hoveredPart: null,
    cursorMm: [0, 0],
    rightTab: 'erc',
    leftOpen: true,
    rightOpen: true,
    cameraCommand: null,

    simRunning: false,
    simTimeMs: 0,
    simCycles: 0,
    simPinStates: { D13: false, D9: false },
    simServoAngleDeg: null,
    serialLogs: [],
    firmwareId: initialFw.id,
    firmwareCode: initialFw.code,
    compileStatus: {
      ok: true,
      byteLength: 0,
      instructionCount: 0,
      sourceLabel: 'Pronto para compilar (ATmega328P)',
    },
    drawerOpen: false,

    setWorkspaceTab: (workspaceTab) => set({ workspaceTab }),

    loadPreset: (presetId) => {
      simController.stop();
      const found = LACOR_PRESETS.find((p) => p.id === presetId);
      if (!found) return;
      const next = cloneProject(found);
      const ercReport = runErc(next.circuit.parts, next.circuit.wires, CATALOG_BY_ID);
      set({
        project: next,
        ercReport,
        simRunning: false,
        selectedPartId: next.circuit.parts[0]?.instanceId ?? null,
        selectedWireId: null,
        wiringStart: null,
        wiringWaypoints: [],
        rightTab: ercReport.issues.length > 0 ? 'erc' : 'inspector',
        cameraCommand: { seq: cmdSeq++, kind: 'fit' },
      });
    },

    setViewMode: (viewMode) => set({ viewMode }),
    toggleViewMode: () => set((s) => ({ viewMode: s.viewMode === '3d' ? '2d' : '3d' })),
    setTheme2d: (theme2d) => set({ theme2d }),
    toggleTheme2d: () => set((s) => ({ theme2d: s.theme2d === 'dark' ? 'light' : 'dark' })),
    setToolMode: (toolMode) => set({ toolMode, wiringStart: null, wiringWaypoints: [] }),
    setWireColor: (wireColor) => set({ wireColor }),
    selectPart: (selectedPartId) =>
      set((s) => ({
        selectedPartId,
        selectedWireId: null,
        rightTab: selectedPartId ? 'inspector' : s.rightTab,
      })),
    selectWire: (selectedWireId) => set({ selectedWireId, selectedPartId: null }),
    setHoveredPin: (hoveredPin) => set({ hoveredPin }),
    setHoveredPart: (hoveredPart) => set({ hoveredPart }),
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

    movePart: (partId, pos, exact = false) => {
      const { project } = get();
      const nextPos: [number, number] = exact
        ? [Number(pos[0].toFixed(2)), Number(pos[1].toFixed(2))]
        : [
            Number((Math.round(pos[0] / 2.54) * 2.54).toFixed(2)),
            Number((Math.round(pos[1] / 2.54) * 2.54).toFixed(2)),
          ];
      const parts = project.circuit.parts.map((p) =>
        p.instanceId === partId ? { ...p, positionMm: nextPos } : p,
      );
      const next: ProjectDocument = { ...project, circuit: { ...project.circuit, parts } };
      set({
        project: next,
        ercReport: runErc(parts, next.circuit.wires, CATALOG_BY_ID),
      });
    },

    rotatePart: (partId, deltaDeg = 90) => {
      const { project } = get();
      const parts = project.circuit.parts.map((p) => {
        if (p.instanceId !== partId) return p;
        const nextRot = (((p.rotationDeg + deltaDeg) % 360) + 360) % 360;
        return { ...p, rotationDeg: nextRot as RotationDeg };
      });
      const next: ProjectDocument = { ...project, circuit: { ...project.circuit, parts } };
      set({
        project: next,
        ercReport: runErc(parts, next.circuit.wires, CATALOG_BY_ID),
      });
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
      const { wiringStart, wiringWaypoints, project, wireColor } = get();
      if (!wiringStart) {
        set({ wiringStart: ref, wiringWaypoints: [] });
        return;
      }
      if (wiringStart.partId === ref.partId && wiringStart.pinId === ref.pinId) {
        set({ wiringStart: null, wiringWaypoints: [] });
        return;
      }
      const newWire: Wire = {
        id: `w_${Date.now().toString(36).slice(-5)}`,
        from: wiringStart,
        to: ref,
        color: wireColor,
        ...(wiringWaypoints.length > 0 ? { waypoints: [...wiringWaypoints] } : {}),
      };
      const wires = [...project.circuit.wires, newWire];
      const next: ProjectDocument = { ...project, circuit: { ...project.circuit, wires } };
      set({
        project: next,
        ercReport: runErc(next.circuit.parts, wires, CATALOG_BY_ID),
        wiringStart: null,
        wiringWaypoints: [],
      });
    },

    addWiringWaypoint: (pt) => {
      const snapped: [number, number] = [
        Number((Math.round(pt[0] / 2.54) * 2.54).toFixed(2)),
        Number((Math.round(pt[1] / 2.54) * 2.54).toFixed(2)),
      ];
      set((s) => ({ wiringWaypoints: [...s.wiringWaypoints, snapped] }));
    },

    popWiringWaypoint: () => {
      set((s) => {
        if (s.wiringWaypoints.length === 0) {
          return { wiringStart: null, wiringWaypoints: [] };
        }
        return { wiringWaypoints: s.wiringWaypoints.slice(0, -1) };
      });
    },

    cancelWiring: () => set({ wiringStart: null, wiringWaypoints: [] }),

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

    toggleDrawer: () => set((s) => ({ drawerOpen: !s.drawerOpen })),
    setDrawerOpen: (drawerOpen) => set({ drawerOpen }),

    selectFirmwarePreset: (firmwareId) => {
      const found = FIRMWARE_PRESETS.find((f) => f.id === firmwareId);
      if (!found) return;
      simController.stop();
      set({
        firmwareId: found.id,
        firmwareCode: found.code,
        simRunning: false,
        simTimeMs: 0,
        simCycles: 0,
        simServoAngleDeg: null,
        serialLogs: [],
        compileStatus: {
          ok: true,
          byteLength: 0,
          instructionCount: 0,
          sourceLabel: found.name,
        },
      });
    },

    setFirmwareCode: (firmwareCode) => set({ firmwareCode }),

    startSimulation: () => {
      const { firmwareCode, simRunning } = get();
      if (simRunning) return;
      const res = simController.compileAndLoadSource(firmwareCode);
      if (!res.ok) {
        set({
          simRunning: false,
          compileStatus: {
            ok: false,
            byteLength: 0,
            instructionCount: 0,
            sourceLabel: 'Erro de compilação',
            error: res.error,
          },
          drawerOpen: true,
        });
        return;
      }
      set({
        simRunning: true,
        simTimeMs: 0,
        simCycles: 0,
        serialLogs: [],
        compileStatus: {
          ok: true,
          byteLength: res.byteLength,
          instructionCount: res.instructionCount,
          sourceLabel: `ATmega328P · ${res.byteLength} B · ${res.instructionCount} instr`,
        },
      });
      simController.start();
    },

    stopSimulation: () => {
      simController.stop();
      set({ simRunning: false });
    },

    resetSimulation: () => {
      const snap = simController.reset();
      set({
        simRunning: false,
        simTimeMs: snap.simTimeMs,
        simCycles: snap.cycles,
        simPinStates: snap.pins,
        simServoAngleDeg: null,
        serialLogs: [],
      });
    },

    loadExternalHex: (fileName, hexText) => {
      simController.stop();
      const res = simController.loadExternalHex(hexText);
      if (!res.ok) {
        set({
          compileStatus: {
            ok: false,
            byteLength: 0,
            instructionCount: 0,
            sourceLabel: fileName,
            error: res.error,
          },
        });
        return;
      }
      set({
        simRunning: true,
        simTimeMs: 0,
        simCycles: 0,
        serialLogs: [],
        compileStatus: {
          ok: true,
          byteLength: res.byteLength,
          instructionCount: Math.floor(res.byteLength / 2),
          sourceLabel: `HEX externo (${fileName}) · ${res.byteLength} B`,
        },
      });
      simController.start();
    },

    clearSerial: () => set({ serialLogs: [] }),
  };
});
