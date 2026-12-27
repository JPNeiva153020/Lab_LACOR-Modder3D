import { create } from 'zustand';
import {
  type CircuitPartInstance,
  type ElectronicsSection,
  type FirmwareLanguage,
  type PinRef,
  type ProjectDocument,
  type RotationDeg,
  type Wire,
} from '@lacor/schema';
import { CATALOG_BY_ID } from '@lacor/catalog';
import { runErc, type ErcReport } from '@lacor/circuit-core';
import { FIRMWARE_PRESETS, pythonToArduino } from '@lacor/sim-kernel';
import { feedBenchInputs } from '../sim/benchInputs.js';
import { programOf } from '../sim/program.js';
import { serialHistory } from '../sim/signals.js';
import { simController, type DebugStop } from '../sim/simController.js';
import { findFreeSpot } from './freeSpot.js';
import { registerStudio, setHistoryStatus } from '../project/studioRegistry.js';

const MAX_HISTORY = 100;
const BREADBOARD_MOUNTABLE_CATS = new Set(['passive', 'indicator', 'sensor']);

function isPartSeatedOnBreadboard(
  part: CircuitPartInstance,
  bb: CircuitPartInstance,
): boolean {
  if (part.instanceId === bb.instanceId) return false;
  const manifest = CATALOG_BY_ID[part.componentId];
  if (!manifest || !BREADBOARD_MOUNTABLE_CATS.has(manifest.category)) return false;
  const dx = Math.abs(part.positionMm[0] - bb.positionMm[0]);
  const dz = Math.abs(part.positionMm[1] - bb.positionMm[1]);
  const swapped = bb.rotationDeg === 90 || bb.rotationDeg === 270;
  const halfW = swapped ? 27.5 : 41.0;
  const halfD = swapped ? 41.0 : 27.5;
  return dx <= halfW && dz <= halfD;
}

export type WorkspaceTab = 'electronics' | 'cad' | 'assembly' | 'arena' | 'lego';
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

interface FirmwareSlot {
  firmwareId: string;
  code: string;
  blocks?: string;
  /** Programa em Python; code guarda a tradução para C++. */
  python?: string;
  language?: FirmwareLanguage;
}

interface LabState {
  workspaceTab: WorkspaceTab;
  project: ProjectDocument;
  ercReport: ErcReport;
  historyPast: ProjectDocument[];
  historyFuture: ProjectDocument[];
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
  activeMcuPartId: string | null;
  firmwareByPartId: Record<string, FirmwareSlot>;
  firmwareId: string;
  firmwareCode: string;
  /** Passo a passo aberto; stop é null enquanto o comando atual não termina. */
  debug: { stop: DebugStop | null } | null;
  /** Dá um passo sozinho a cada meio segundo. */
  slowMotion: boolean;
  compileStatus: CompileStatus;
  drawerOpen: boolean;

  setWorkspaceTab: (tab: WorkspaceTab) => void;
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
  /** Põe várias peças e fios de uma vez, em um só passo de desfazer. */
  addCircuit: (parts: CircuitPartInstance[], wires: ProjectDocument['circuit']['wires']) => void;
  duplicateSelectedPart: () => void;
  movePart: (partId: string, pos: [number, number], exact?: boolean) => void;
  rotatePart: (partId: string, deltaDeg?: number) => void;
  /** Relê o catálogo depois que uma peça cadastrada mudou. */
  refreshCatalog: () => void;
  updatePartAttr: (partId: string, key: string, value: string | number | boolean) => void;
  removePart: (partId: string) => void;
  startOrFinishWire: (ref: PinRef) => void;
  addWiringWaypoint: (pt: [number, number]) => void;
  popWiringWaypoint: () => void;
  cancelWiring: () => void;
  removeWire: (wireId: string) => void;
  insertWireWaypoint: (wireId: string, segmentIndex: number, pt: [number, number]) => number;
  moveWireWaypoint: (wireId: string, wpIndex: number, pt: [number, number]) => void;
  removeWireWaypoint: (wireId: string, wpIndex: number) => void;
  updateWireColor: (wireId: string, color: string) => void;
  clearWireWaypoints: (wireId: string) => void;

  pushHistorySnapshot: () => void;
  undo: () => void;
  redo: () => void;
  loadElectronics: (section: ElectronicsSection) => void;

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
  setActiveMcuPartId: (partId: string) => void;
  selectFirmwarePreset: (firmwareId: string) => void;
  /** blocks acompanha o código quando ele veio dos blocos. */
  setFirmwareCode: (code: string, blocks?: string) => void;
  setPythonCode: (python: string) => void;
  /** Troca uma peça por outra no mesmo lugar. Os fios da antiga saem. */
  swapPart: (part: CircuitPartInstance, wires: ProjectDocument['circuit']['wires']) => void;
  startSimulation: () => void;
  stepSimulation: () => void;
  toggleSlowMotion: () => void;
  /** Sai do passo a passo e segue na velocidade normal. */
  continueSimulation: () => void;
  stopSimulation: () => void;
  resetSimulation: () => void;
  loadExternalHex: (fileName: string, hexText: string) => void;
  clearSerial: () => void;
}

function cloneProject(doc: ProjectDocument): ProjectDocument {
  return JSON.parse(JSON.stringify(doc)) as ProjectDocument;
}

const HELTEC_MNR_STARTER_CODE = `// Lab LACOR Modder3D — Heltec WiFi LoRa 32 V3 (ESP32-S3 · 3,3V)
// Projeto Cadeia de Frio MNR: SHT31 em GPIO4 (SDA) / GPIO5 (SCL) + LoRa 915MHz
void setup() {
  Serial.begin(115200);
  pinMode(35, OUTPUT); // LED onboard Heltec V3
  Serial.println("[HELTEC-V3] Boot ESP32-S3 + LoRa SX1262 (915MHz) OK");
  Serial.println("[HELTEC-V3] I2C Externo: SDA=GPIO4, SCL=GPIO5 (3.3V)");
}

void loop() {
  digitalWrite(35, HIGH);
  Serial.println("[MNR-TX] SHT31=3.8C | UMID=54% | RSSI=-62dBm | BAT=3.9V");
  delay(600);

  digitalWrite(35, LOW);
  delay(600);
}
`;

function buildInitialFirmwareMap(
  parts: CircuitPartInstance[],
  defaultUnoFw = FIRMWARE_PRESETS[0],
): {
  activeMcuPartId: string | null;
  firmwareByPartId: Record<string, FirmwareSlot>;
  firmwareId: string;
  firmwareCode: string;
} {
  const mcus = parts.filter((p) => CATALOG_BY_ID[p.componentId]?.category === 'mcu');
  const map: Record<string, FirmwareSlot> = {};
  for (const mcu of mcus) {
    if (mcu.componentId === 'board.heltec.lora32_v3') {
      map[mcu.instanceId] = { firmwareId: 'heltec-mnr-lora', code: HELTEC_MNR_STARTER_CODE };
    } else {
      map[mcu.instanceId] = { firmwareId: defaultUnoFw.id, code: defaultUnoFw.code };
    }
  }
  const active = mcus[0]?.instanceId ?? null;
  const activeSlot = active ? map[active] : { firmwareId: defaultUnoFw.id, code: defaultUnoFw.code };
  return {
    activeMcuPartId: active,
    firmwareByPartId: map,
    firmwareId: activeSlot.firmwareId,
    firmwareCode: activeSlot.code,
  };
}

/** Só um valor inicial: o projeto real chega pelo registro de estúdios. */
const initialProject: ProjectDocument = {
  schemaVersion: '1.0',
  id: 'bench_0',
  name: 'Bancada',
  description: '',
  circuit: { parts: [], wires: [] },
};
const initialErc = runErc(
  initialProject.circuit.parts,
  initialProject.circuit.wires,
  CATALOG_BY_ID,
);
const initialFwState = buildInitialFirmwareMap(initialProject.circuit.parts, FIRMWARE_PRESETS[0]);

let cmdSeq = 1;
let serialSeq = 1;
const SLOW_STEP_MS = 500;
let slowTimer: ReturnType<typeof setTimeout> | undefined;

export const useLabStore = create<LabState>((set, get) => {
  simController.setUiHandler((snap, newLines) => {
    serialHistory.add(newLines);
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

  let lineOf = (line: number) => line;

  /** Grava o código na placa, sem ligar. */
  const flash = (): boolean => {
    const program = programOf({ ...get().firmwareByPartId[get().activeMcuPartId ?? ''], code: get().firmwareCode });
    const res = program.ok ? simController.compileAndLoadSource(program.code) : program;
    if (!res.ok) {
      set({
        simRunning: false,
        debug: null,
        slowMotion: false,
        compileStatus: {
          ok: false,
          byteLength: 0,
          instructionCount: 0,
          sourceLabel: 'Erro de compilação',
          error: res.error,
        },
        drawerOpen: true,
      });
      return false;
    }
    if (program.ok) lineOf = program.lineOf;
    serialHistory.clear();
    set({
      simRunning: false,
      debug: null,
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
    feedBenchInputs(simController, get().project.circuit.parts, get().ercReport.netlist);
    return true;
  };

  return {
    workspaceTab: 'electronics',
    project: initialProject,
    ercReport: initialErc,
    historyPast: [],
    historyFuture: [],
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
    activeMcuPartId: initialFwState.activeMcuPartId,
    firmwareByPartId: initialFwState.firmwareByPartId,
    firmwareId: initialFwState.firmwareId,
    firmwareCode: initialFwState.firmwareCode,
    compileStatus: {
      ok: true,
      byteLength: 0,
      instructionCount: 0,
      sourceLabel: 'Pronto para compilar (ATmega328P)',
    },
    drawerOpen: false,
    debug: null,
    slowMotion: false,

    setWorkspaceTab: (workspaceTab) => set({ workspaceTab }),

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

    pushHistorySnapshot: () => {
      const { project, historyPast } = get();
      const nextPast = [...historyPast, cloneProject(project)].slice(-MAX_HISTORY);
      set({ historyPast: nextPast, historyFuture: [] });
    },

    undo: () => {
      const { historyPast, historyFuture, project } = get();
      if (historyPast.length === 0) return;
      const previous = historyPast[historyPast.length - 1];
      const nextPast = historyPast.slice(0, -1);
      const nextFuture = [cloneProject(project), ...historyFuture].slice(0, MAX_HISTORY);
      set({
        project: previous,
        ercReport: runErc(previous.circuit.parts, previous.circuit.wires, CATALOG_BY_ID),
        historyPast: nextPast,
        historyFuture: nextFuture,
        wiringStart: null,
        wiringWaypoints: [],
      });
    },

    redo: () => {
      const { historyPast, historyFuture, project } = get();
      if (historyFuture.length === 0) return;
      const nextDoc = historyFuture[0];
      const nextFuture = historyFuture.slice(1);
      const nextPast = [...historyPast, cloneProject(project)].slice(-MAX_HISTORY);
      set({
        project: nextDoc,
        ercReport: runErc(nextDoc.circuit.parts, nextDoc.circuit.wires, CATALOG_BY_ID),
        historyPast: nextPast,
        historyFuture: nextFuture,
        wiringStart: null,
        wiringWaypoints: [],
      });
    },

    loadElectronics: (section) => {
      simController.stop();
      const project: ProjectDocument = {
        schemaVersion: '1.0',
        // Id novo a cada carga: a bancada reenquadra a câmera quando ele muda.
        id: `bench_${cmdSeq}`,
        name: 'Bancada',
        description: '',
        circuit: { parts: section.parts, wires: section.wires },
      };
      const ercReport = runErc(section.parts, section.wires, CATALOG_BY_ID);
      const defaults = buildInitialFirmwareMap(section.parts);
      const firmwareByPartId = { ...defaults.firmwareByPartId, ...section.firmwaresByMcuId };
      const activeMcuPartId =
        section.activeMcuPartId && firmwareByPartId[section.activeMcuPartId]
          ? section.activeMcuPartId
          : defaults.activeMcuPartId;
      const slot = activeMcuPartId ? firmwareByPartId[activeMcuPartId] : null;
      const snap = simController.reset();
      set({
        project,
        ercReport,
        historyPast: [],
        historyFuture: [],
        simRunning: false,
        simTimeMs: snap.simTimeMs,
        simCycles: snap.cycles,
        simPinStates: snap.pins,
        simServoAngleDeg: null,
        serialLogs: [],
        selectedPartId: null,
        selectedWireId: null,
        wiringStart: null,
        wiringWaypoints: [],
        toolMode: 'select',
        activeMcuPartId,
        firmwareByPartId,
        firmwareId: slot?.firmwareId ?? defaults.firmwareId,
        firmwareCode: slot?.code ?? defaults.firmwareCode,
        debug: null,
        slowMotion: false,
        rightTab: ercReport.issues.length > 0 ? 'erc' : 'inspector',
        cameraCommand: { seq: cmdSeq++, kind: 'fit' },
      });
    },

    addPart: (componentId) => {
      const manifest = CATALOG_BY_ID[componentId];
      if (!manifest) return;
      get().pushHistorySnapshot();
      const { project } = get();
      const count = project.circuit.parts.filter((p) => p.componentId === componentId).length + 1;
      const instanceId = `${componentId.split('.').pop()}_${Date.now().toString(36).slice(-4)}`;
      const newPart: CircuitPartInstance = {
        instanceId,
        componentId,
        label: `${manifest.shortName} #${count}`,
        positionMm: findFreeSpot(project.circuit.parts, componentId, [0, 55]),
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
        selectedWireId: null,
        rightTab: 'inspector',
      });
      // Sem isto, o código digitado antes de escolher uma placa não teria dono e se perderia.
      if (manifest.category === 'mcu' && !get().activeMcuPartId) {
        get().setActiveMcuPartId(instanceId);
      }
    },

    addCircuit: (newParts, newWires) => {
      get().pushHistorySnapshot();
      const { project } = get();
      const parts = [...project.circuit.parts, ...newParts];
      const wires = [...project.circuit.wires, ...newWires];
      set({
        project: { ...project, circuit: { parts, wires } },
        ercReport: runErc(parts, wires, CATALOG_BY_ID),
        selectedPartId: null,
        selectedWireId: null,
      });
      const mcu = newParts.find((p) => CATALOG_BY_ID[p.componentId]?.category === 'mcu');
      if (mcu && !get().activeMcuPartId) get().setActiveMcuPartId(mcu.instanceId);
      get().requestFitAll();
    },

    swapPart: (part, newWires) => {
      get().pushHistorySnapshot();
      const { project } = get();
      const old = project.circuit.parts.find((p) => p.instanceId === part.instanceId);
      const parts = [
        ...project.circuit.parts.filter((p) => p !== old),
        { ...part, positionMm: old?.positionMm ?? part.positionMm, rotationDeg: old?.rotationDeg ?? part.rotationDeg },
      ];
      const wires = [...project.circuit.wires.filter((w) => w.from.partId !== part.instanceId && w.to.partId !== part.instanceId), ...newWires];
      set({
        project: { ...project, circuit: { parts, wires } },
        ercReport: runErc(parts, wires, CATALOG_BY_ID),
        selectedPartId: null,
        selectedWireId: null,
      });
    },

    duplicateSelectedPart: () => {
      const { selectedPartId, project } = get();
      if (!selectedPartId) return;
      const source = project.circuit.parts.find((p) => p.instanceId === selectedPartId);
      if (!source) return;
      const manifest = CATALOG_BY_ID[source.componentId];
      get().pushHistorySnapshot();
      const count =
        project.circuit.parts.filter((p) => p.componentId === source.componentId).length + 1;
      const instanceId = `${source.componentId.split('.').pop()}_${Date.now().toString(36).slice(-4)}`;
      const copy: CircuitPartInstance = {
        ...source,
        instanceId,
        label: `${manifest?.shortName ?? source.label} #${count}`,
        positionMm: findFreeSpot(
          project.circuit.parts,
          source.componentId,
          source.positionMm,
          source.rotationDeg,
        ),
        attrs: { ...source.attrs },
      };
      const parts = [...project.circuit.parts, copy];
      const next: ProjectDocument = { ...project, circuit: { ...project.circuit, parts } };
      set({
        project: next,
        ercReport: runErc(parts, next.circuit.wires, CATALOG_BY_ID),
        selectedPartId: instanceId,
        selectedWireId: null,
        rightTab: 'inspector',
      });
    },

    movePart: (partId, pos, exact = false) => {
      const { project } = get();
      const targetPart = project.circuit.parts.find((p) => p.instanceId === partId);
      if (!targetPart) return;

      const nextPos: [number, number] = exact
        ? [Number(pos[0].toFixed(2)), Number(pos[1].toFixed(2))]
        : [
            Number((Math.round(pos[0] / 2.54) * 2.54).toFixed(2)),
            Number((Math.round(pos[1] / 2.54) * 2.54).toFixed(2)),
          ];

      const dx = Number((nextPos[0] - targetPart.positionMm[0]).toFixed(2));
      const dz = Number((nextPos[1] - targetPart.positionMm[1]).toFixed(2));
      if (dx === 0 && dz === 0) return;

      // Rigid breadboard attachment: move all seated THT components + internal breadboard jumper waypoints together!
      const isBreadboard = targetPart.componentId === 'base.breadboard.400';
      const attachedIds = new Set<string>();
      if (isBreadboard) {
        attachedIds.add(partId);
        for (const p of project.circuit.parts) {
          if (isPartSeatedOnBreadboard(p, targetPart)) {
            attachedIds.add(p.instanceId);
          }
        }
      }

      const parts = project.circuit.parts.map((p) => {
        if (p.instanceId === partId) {
          return { ...p, positionMm: nextPos };
        }
        if (attachedIds.has(p.instanceId)) {
          return {
            ...p,
            positionMm: [
              Number((p.positionMm[0] + dx).toFixed(2)),
              Number((p.positionMm[1] + dz).toFixed(2)),
            ] as [number, number],
          };
        }
        return p;
      });

      const wires = isBreadboard
        ? project.circuit.wires.map((w) => {
            if (
              w.waypoints &&
              w.waypoints.length > 0 &&
              attachedIds.has(w.from.partId) &&
              attachedIds.has(w.to.partId)
            ) {
              return {
                ...w,
                waypoints: w.waypoints.map(([wx, wz]) => [
                  Number((wx + dx).toFixed(2)),
                  Number((wz + dz).toFixed(2)),
                ]) as [number, number][],
              };
            }
            return w;
          })
        : project.circuit.wires;

      const next: ProjectDocument = { ...project, circuit: { parts, wires } };
      set({
        project: next,
        ercReport: runErc(parts, wires, CATALOG_BY_ID),
      });
    },

    rotatePart: (partId, deltaDeg = 90) => {
      get().pushHistorySnapshot();
      const { project } = get();
      const targetPart = project.circuit.parts.find((p) => p.instanceId === partId);
      if (!targetPart) return;

      const isBreadboard = targetPart.componentId === 'base.breadboard.400';
      const attachedIds = new Set<string>();
      if (isBreadboard) {
        for (const p of project.circuit.parts) {
          if (isPartSeatedOnBreadboard(p, targetPart)) {
            attachedIds.add(p.instanceId);
          }
        }
      }

      const rad = (-deltaDeg * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const [cx, cz] = targetPart.positionMm;

      const parts = project.circuit.parts.map((p) => {
        if (p.instanceId === partId) {
          const nextRot = (((p.rotationDeg + deltaDeg) % 360) + 360) % 360;
          return { ...p, rotationDeg: nextRot as RotationDeg };
        }
        if (attachedIds.has(p.instanceId)) {
          const rx = p.positionMm[0] - cx;
          const rz = p.positionMm[1] - cz;
          const nx = cx + rx * cos + rz * sin;
          const nz = cz - rx * sin + rz * cos;
          const nextRot = (((p.rotationDeg + deltaDeg) % 360) + 360) % 360;
          return {
            ...p,
            positionMm: [Number(nx.toFixed(2)), Number(nz.toFixed(2))] as [number, number],
            rotationDeg: nextRot as RotationDeg,
          };
        }
        return p;
      });
      const next: ProjectDocument = { ...project, circuit: { ...project.circuit, parts } };
      set({
        project: next,
        ercReport: runErc(parts, next.circuit.wires, CATALOG_BY_ID),
      });
    },

    refreshCatalog: () => {
      const { project } = get();
      const circuit = { parts: [...project.circuit.parts], wires: [...project.circuit.wires] };
      set({ project: { ...project, circuit }, ercReport: runErc(circuit.parts, circuit.wires, CATALOG_BY_ID) });
    },

    updatePartAttr: (partId, key, value) => {
      get().pushHistorySnapshot();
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
      feedBenchInputs(simController, parts, get().ercReport.netlist);
    },

    removePart: (partId) => {
      get().pushHistorySnapshot();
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
      if (get().activeMcuPartId === partId) {
        const nextMcu = parts.find((p) => CATALOG_BY_ID[p.componentId]?.category === 'mcu');
        if (nextMcu) get().setActiveMcuPartId(nextMcu.instanceId);
        else set({ activeMcuPartId: null });
      }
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
      get().pushHistorySnapshot();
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
        selectedWireId: newWire.id,
        selectedPartId: null,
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
      get().pushHistorySnapshot();
      const { project } = get();
      const wires = project.circuit.wires.filter((w) => w.id !== wireId);
      const next: ProjectDocument = { ...project, circuit: { ...project.circuit, wires } };
      set({
        project: next,
        ercReport: runErc(next.circuit.parts, wires, CATALOG_BY_ID),
        selectedWireId: null,
      });
    },

    insertWireWaypoint: (wireId, segmentIndex, pt) => {
      const { project } = get();
      const snapped: [number, number] = [
        Number((Math.round(pt[0] / 2.54) * 2.54).toFixed(2)),
        Number((Math.round(pt[1] / 2.54) * 2.54).toFixed(2)),
      ];
      let insertedIdx = segmentIndex;
      const wires = project.circuit.wires.map((w) => {
        if (w.id !== wireId) return w;
        const list = [...(w.waypoints ?? [])];
        const idx = Math.max(0, Math.min(list.length, segmentIndex));
        list.splice(idx, 0, snapped);
        insertedIdx = idx;
        return { ...w, waypoints: list };
      });
      const next: ProjectDocument = { ...project, circuit: { ...project.circuit, wires } };
      set({ project: next });
      return insertedIdx;
    },

    moveWireWaypoint: (wireId, wpIndex, pt) => {
      const { project } = get();
      const snapped: [number, number] = [
        Number((Math.round(pt[0] / 2.54) * 2.54).toFixed(2)),
        Number((Math.round(pt[1] / 2.54) * 2.54).toFixed(2)),
      ];
      const wires = project.circuit.wires.map((w) => {
        if (w.id !== wireId || !w.waypoints || !w.waypoints[wpIndex]) return w;
        const curr = w.waypoints[wpIndex];
        if (curr[0] === snapped[0] && curr[1] === snapped[1]) return w;
        const nextWps = [...w.waypoints];
        nextWps[wpIndex] = snapped;
        return { ...w, waypoints: nextWps };
      });
      const next: ProjectDocument = { ...project, circuit: { ...project.circuit, wires } };
      set({ project: next });
    },

    removeWireWaypoint: (wireId, wpIndex) => {
      get().pushHistorySnapshot();
      const { project } = get();
      const wires = project.circuit.wires.map((w) => {
        if (w.id !== wireId || !w.waypoints) return w;
        const nextWps = w.waypoints.filter((_, i) => i !== wpIndex);
        return { ...w, waypoints: nextWps.length > 0 ? nextWps : undefined };
      });
      const next: ProjectDocument = { ...project, circuit: { ...project.circuit, wires } };
      set({ project: next });
    },

    updateWireColor: (wireId, color) => {
      get().pushHistorySnapshot();
      const { project } = get();
      const wires = project.circuit.wires.map((w) => (w.id === wireId ? { ...w, color } : w));
      const next: ProjectDocument = { ...project, circuit: { ...project.circuit, wires } };
      set({ project: next });
    },

    clearWireWaypoints: (wireId) => {
      get().pushHistorySnapshot();
      const { project } = get();
      const wires = project.circuit.wires.map((w) =>
        w.id === wireId ? { ...w, waypoints: undefined } : w,
      );
      const next: ProjectDocument = { ...project, circuit: { ...project.circuit, wires } };
      set({ project: next });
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

    setActiveMcuPartId: (partId) => {
      const s = get();
      const part = s.project.circuit.parts.find((p) => p.instanceId === partId);
      if (!part) return;
      const existing = s.firmwareByPartId[partId];
      const slot =
        existing ??
        (part.componentId === 'board.heltec.lora32_v3'
          ? { firmwareId: 'heltec-mnr-lora', code: HELTEC_MNR_STARTER_CODE }
          : { firmwareId: FIRMWARE_PRESETS[0].id, code: FIRMWARE_PRESETS[0].code });
      set({
        activeMcuPartId: partId,
        firmwareByPartId: { ...s.firmwareByPartId, [partId]: slot },
        firmwareId: slot.firmwareId,
        firmwareCode: slot.code,
      });
    },

    selectFirmwarePreset: (firmwareId) => {
      const found = FIRMWARE_PRESETS.find((f) => f.id === firmwareId);
      if (!found) return;
      simController.stop();
      const s = get();
      const nextMap = s.activeMcuPartId
        ? { ...s.firmwareByPartId, [s.activeMcuPartId]: { ...s.firmwareByPartId[s.activeMcuPartId], firmwareId: found.id, code: found.code, language: 'cpp' as const } }
        : s.firmwareByPartId;
      set({
        firmwareByPartId: nextMap,
        firmwareId: found.id,
        firmwareCode: found.code,
        simRunning: false,
        debug: null,
        slowMotion: false,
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

    setFirmwareCode: (firmwareCode, blocks) => {
      // O editor também avisa quando só mostrou o código que já era este
      if (firmwareCode === get().firmwareCode && blocks === undefined) return;
      // A placa roda o que foi gravado: código editado só vale ao ligar de novo.
      if ((get().simRunning || get().debug) && firmwareCode !== get().firmwareCode) get().stopSimulation();
      set((s) => ({
        firmwareCode,
        firmwareByPartId: s.activeMcuPartId
          ? {
              ...s.firmwareByPartId,
              [s.activeMcuPartId]: {
                ...s.firmwareByPartId[s.activeMcuPartId],
                firmwareId: s.firmwareId,
                code: firmwareCode,
                blocks: blocks ?? s.firmwareByPartId[s.activeMcuPartId]?.blocks,
                language: blocks === undefined ? ('cpp' as const) : ('blocks' as const),
              },
            }
          : s.firmwareByPartId,
      }));
    },

    setPythonCode: (python) => {
      if (get().simRunning || get().debug) get().stopSimulation();
      const made = pythonToArduino(python);
      set((s) => {
        if (!s.activeMcuPartId) return s;
        // Com erro no Python, fica a última tradução que funcionou; o erro aparece ao simular
        const code = made.ok ? made.code : s.firmwareCode;
        const slot = { ...s.firmwareByPartId[s.activeMcuPartId], firmwareId: s.firmwareId, code, python, language: 'python' as const };
        return { firmwareCode: code, firmwareByPartId: { ...s.firmwareByPartId, [s.activeMcuPartId]: slot } };
      });
    },

    startSimulation: () => {
      if (get().simRunning || !flash()) return;
      set({ simRunning: true, slowMotion: false });
      simController.start();
    },

    stepSimulation: () => {
      const { simRunning, debug } = get();
      // Já esperando o comando atual terminar
      if (debug && !debug.stop) return;
      if (!simRunning && !debug && !flash()) return;
      if (!simController.canStep) return;
      set({ simRunning: false, debug: { stop: null } });
      simController.stepStatement((stop) => set({ debug: { stop: stop && { ...stop, line: lineOf(stop.line) } } }));
    },

    toggleSlowMotion: () => {
      clearTimeout(slowTimer);
      set((s) => ({ slowMotion: !s.slowMotion }));
      const tick = () => {
        if (!get().slowMotion) return;
        get().stepSimulation();
        // Erro de compilação ou programa .hex: não há o que mostrar devagar
        if (!get().debug) set({ slowMotion: false });
        else slowTimer = setTimeout(tick, SLOW_STEP_MS);
      };
      if (get().slowMotion) tick();
    },

    continueSimulation: () => {
      if (!get().debug) return;
      simController.stop();
      set({ debug: null, slowMotion: false, simRunning: true });
      simController.start();
    },

    stopSimulation: () => {
      simController.stop();
      set({ simRunning: false, debug: null, slowMotion: false });
    },

    resetSimulation: () => {
      const snap = simController.reset();
      set({
        simRunning: false,
        debug: null,
        slowMotion: false,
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
        debug: null,
        slowMotion: false,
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
      feedBenchInputs(simController, get().project.circuit.parts, get().ercReport.netlist);
      simController.start();
    },

    clearSerial: () => {
      serialHistory.clear();
      set({ serialLogs: [] });
    },
  };
});

registerStudio('electronics', {
  capture: () => {
    const s = useLabStore.getState();
    const { parts, wires } = s.project.circuit;
    const ids = new Set(parts.map((p) => p.instanceId));
    return {
      parts,
      wires,
      firmwaresByMcuId: Object.fromEntries(
        Object.entries(s.firmwareByPartId).filter(([id]) => ids.has(id)),
      ),
      activeMcuPartId: s.activeMcuPartId,
    };
  },
  apply: (section) => useLabStore.getState().loadElectronics(section),
  subscribe: (onChange) => {
    useLabStore.subscribe((s, prev) => {
      if (
        s.project !== prev.project ||
        s.firmwareByPartId !== prev.firmwareByPartId ||
        s.activeMcuPartId !== prev.activeMcuPartId
      ) {
        onChange();
      }
      if (s.historyPast !== prev.historyPast || s.historyFuture !== prev.historyFuture) {
        setHistoryStatus('electronics', {
          canUndo: s.historyPast.length > 0,
          canRedo: s.historyFuture.length > 0,
        });
      }
    });
  },
  undo: () => useLabStore.getState().undo(),
  redo: () => useLabStore.getState().redo(),
});
