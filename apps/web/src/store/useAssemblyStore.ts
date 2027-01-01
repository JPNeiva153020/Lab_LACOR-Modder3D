import { create } from 'zustand';
import { assemblyDocToSection } from '@lacor/schema';
import type {
  AssemblyGaugeId,
  AssemblyJointKind,
  AssemblyPartNode,
  CircuitPartInstance,
  RobotAssemblyDocument,
} from '@lacor/schema';
import {
  compileAssemblyForArena,
  type CompiledArenaRobotSpec,
} from '@lacor/physics-arena';
import { CATALOG_BY_ID } from '@lacor/catalog';
import {
  LACOR_ASSEMBLY_PRESETS,
  analyzeRobotAssembly,
  type AssemblyAnalysisReport,
  type CadEvalResult,
} from '@lacor/cad-kernel';

import { shifted, toggleSelected, type Moves } from '../scene/align.js';
import { registerStudio, setHistoryStatus } from '../project/studioRegistry.js';
import { attachDocHistory } from './docHistory.js';

function cloneAssembly(doc: RobotAssemblyDocument): RobotAssemblyDocument {
  return JSON.parse(JSON.stringify(doc)) as RobotAssemblyDocument;
}

const initialPreset = LACOR_ASSEMBLY_PRESETS[0];

/** Peças escolhidas que ainda existem; a primeira é a referência. */
export const selectedIds = (s: Pick<AssemblyState, 'doc' | 'selectedPartId' | 'extraIds'>): string[] =>
  [s.selectedPartId, ...s.extraIds].filter((id): id is string => s.doc.parts.some((p) => p.id === id));

interface AssemblyState {
  presetId: string;
  doc: RobotAssemblyDocument;
  analysis: AssemblyAnalysisReport;
  selectedPartId: string | null;
  /** Outras peças escolhidas junto, com Shift. */
  extraIds: string[];
  showGauge: boolean;
  showCom: boolean;
  showMates: boolean;
  spinPreview: boolean;
  activeCadMesh: CadEvalResult | null;

  loadAssemblyPreset: (presetId: string) => void;
  newBlankAssembly: () => void;
  setGaugeId: (gaugeId: AssemblyGaugeId) => void;
  selectPart: (id: string | null) => void;
  toggleSelect: (id: string) => void;
  moveParts: (moves: Moves) => void;
  removeSelected: () => void;
  duplicateSelected: () => void;

  addCatalogPart: (componentId: string, name?: string) => void;
  addWheelPart: (kind: 'wheel.slick' | 'wheel.offroad' | 'wheel.mecanum') => void;
  addPropellerPart: (direction: 'CW' | 'CCW') => void;
  addActiveCadChassis: (cadResult: CadEvalResult, docName: string, colorHex: string) => void;

  setActiveCadMesh: (mesh: CadEvalResult) => void;
  updatePart: (id: string, patch: Partial<AssemblyPartNode>) => void;
  removePart: (id: string) => void;
  snapSelectedPartToChassis: () => void;

  toggleGauge: () => void;
  toggleCom: () => void;
  toggleMates: () => void;
  toggleSpinPreview: () => void;
  exportAssemblyJson: () => { ok: boolean; fileName: string; bytes: number };
  importWorkbenchElectronics: (
    parts: CircuitPartInstance[],
    customPoses: Record<string, { positionMm: [number, number, number]; rotationDeg: [number, number, number] }>,
  ) => number;
  compiledArenaSpec: CompiledArenaRobotSpec | null;
  arenaLaunchSeq: number;
  sendAssemblyToArena: () => CompiledArenaRobotSpec;
  clearCompiledArenaSpec: () => void;
}

export const useAssemblyStore = create<AssemblyState>((set, get) => ({
  presetId: initialPreset.id,
  doc: cloneAssembly(initialPreset),
  analysis: analyzeRobotAssembly(initialPreset),
  selectedPartId: initialPreset.parts[0]?.id ?? null,
  extraIds: [],
  showGauge: true,
  showCom: true,
  showMates: true,
  spinPreview: true,
  activeCadMesh: null,

  loadAssemblyPreset: (presetId) => {
    const found = LACOR_ASSEMBLY_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    const nextDoc = cloneAssembly(found);
    set({
      presetId: found.id,
      doc: nextDoc,
      analysis: analyzeRobotAssembly(nextDoc),
      selectedPartId: nextDoc.parts[0]?.id ?? null,
    });
  },

  newBlankAssembly: () => {
    const blank: RobotAssemblyDocument = {
      schemaVersion: '1.0',
      id: 'asm-custom-blank',
      name: 'Nova Montagem Livre (Do Zero)',
      description: 'Monte seu próprio robô ou drone adicionando chassi CAD, motores, rodas, hélices e sensores.',
      gaugeId: 'none',
      parts: [],
      mates: [],
    };
    set({
      presetId: blank.id,
      doc: blank,
      analysis: analyzeRobotAssembly(blank),
      selectedPartId: null,
    });
  },

  setGaugeId: (gaugeId) => {
    set((s) => {
      const nextDoc = { ...s.doc, gaugeId };
      return { doc: nextDoc, analysis: analyzeRobotAssembly(nextDoc) };
    });
  },

  selectPart: (selectedPartId) => set({ selectedPartId, extraIds: [] }),

  toggleSelect: (id) =>
    set((s) => {
      const [selectedPartId, extraIds] = toggleSelected(s.selectedPartId, s.extraIds, id);
      return { selectedPartId, extraIds };
    }),

  moveParts: (moves) =>
    set((s) => {
      const doc = {
        ...s.doc,
        parts: s.doc.parts.map((p) => (moves[p.id] && !p.locked ? { ...p, positionMm: shifted(p.positionMm, moves[p.id]) } : p)),
      };
      return { doc, analysis: analyzeRobotAssembly(doc) };
    }),

  removeSelected: () =>
    set((s) => {
      const gone = new Set(selectedIds(s).filter((id) => !s.doc.parts.find((p) => p.id === id)?.locked));
      if (gone.size === 0) return s;
      const doc = {
        ...s.doc,
        parts: s.doc.parts.filter((p) => !gone.has(p.id)),
        mates: s.doc.mates.filter((m) => !gone.has(m.parentPartId) && !gone.has(m.childPartId)),
      };
      return { doc, analysis: analyzeRobotAssembly(doc), selectedPartId: null, extraIds: [] };
    }),

  addCatalogPart: (componentId, name) => {
    const manifest = CATALOG_BY_ID[componentId];
    if (!manifest) return;
    const id = `asm_${manifest.shortName.toLowerCase().replace(/[^a-z0-9]/g, '')}_${Date.now().toString(36).slice(-4)}`;
    const d = manifest.physical.dimensionsMm;
    const node: AssemblyPartNode = {
      id,
      name: name ?? manifest.shortName,
      sourceKind: 'catalog',
      refId: manifest.id,
      positionMm: [0, 26, 0],
      rotationDeg: [0, 0, 0],
      massGrams: manifest.physical.massGrams,
      dimensionsMm: [d.width, d.height, d.depth],
    };
    set((s) => {
      const nextDoc = { ...s.doc, parts: [...s.doc.parts, node] };
      return { doc: nextDoc, analysis: analyzeRobotAssembly(nextDoc), selectedPartId: id };
    });
  },

  addWheelPart: (kind) => {
    const isOff = kind === 'wheel.offroad';
    const isMec = kind === 'wheel.mecanum';
    const label = isOff ? 'Roda Off-Road' : isMec ? 'Roda Mecanum' : 'Roda Slick';
    const id = `asm_wheel_${Date.now().toString(36).slice(-4)}`;
    const node: AssemblyPartNode = {
      id,
      name: label,
      sourceKind: 'wheel',
      refId: kind,
      positionMm: [52, 0, 16],
      rotationDeg: [0, 0, 0],
      massGrams: isMec ? 28 : isOff ? 20 : 16,
      dimensionsMm: [isMec ? 22 : 16, isMec ? 44 : isOff ? 36 : 33, isMec ? 44 : isOff ? 36 : 33],
    };
    set((s) => {
      const nextDoc = { ...s.doc, parts: [...s.doc.parts, node] };
      return { doc: nextDoc, analysis: analyzeRobotAssembly(nextDoc), selectedPartId: id };
    });
  },

  addPropellerPart: (direction) => {
    const id = `asm_prop_${direction.toLowerCase()}_${Date.now().toString(36).slice(-4)}`;
    const node: AssemblyPartNode = {
      id,
      name: `Hélice 2 Pás (${direction})`,
      sourceKind: 'propeller',
      refId: direction === 'CW' ? 'prop.2blade.cw' : 'prop.2blade.ccw',
      positionMm: [0, 32, 0],
      rotationDeg: [0, 0, 0],
      massGrams: 2.5,
      dimensionsMm: [52, 6, 12],
      colorHex: '#facc15',
      thrustGrams: 75,
      spinDirection: direction,
    };
    set((s) => {
      const nextDoc = { ...s.doc, parts: [...s.doc.parts, node] };
      return { doc: nextDoc, analysis: analyzeRobotAssembly(nextDoc), selectedPartId: id };
    });
  },

  addActiveCadChassis: (cadResult, docName, colorHex) => {
    if (!cadResult.ok || cadResult.parts.length === 0) return;
    const id = `asm_cad_${Date.now().toString(36).slice(-4)}`;
    const node: AssemblyPartNode = {
      id,
      name: `CAD · ${docName}`,
      sourceKind: 'cad_active',
      refId: 'cad_active_solid',
      positionMm: [0, 4, 0],
      rotationDeg: [0, 0, 0],
      massGrams: Number(cadResult.cadMassGrams.toFixed(1)),
      dimensionsMm: [
        Number(cadResult.bboxSizeMm[0].toFixed(1)),
        Number(cadResult.bboxSizeMm[1].toFixed(1)),
        Number(cadResult.bboxSizeMm[2].toFixed(1)),
      ],
      colorHex,
    };
    set((s) => {
      const nextDoc = { ...s.doc, parts: [...s.doc.parts, node] };
      return {
        doc: nextDoc,
        analysis: analyzeRobotAssembly(nextDoc),
        selectedPartId: id,
        activeCadMesh: cadResult,
      };
    });
  },

  setActiveCadMesh: (activeCadMesh) => set({ activeCadMesh }),

  updatePart: (id, patch) => {
    set((s) => {
      const nextDoc: RobotAssemblyDocument = {
        ...s.doc,
        parts: s.doc.parts.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      };
      return { doc: nextDoc, analysis: analyzeRobotAssembly(nextDoc) };
    });
  },

  duplicateSelected: () =>
    set((s) => {
      const sources = selectedIds(s).flatMap((id) => s.doc.parts.filter((p) => p.id === id));
      if (sources.length === 0) return s;
      // Todas as cópias andam o mesmo tanto, para o conjunto manter a forma
      const left = Math.min(...sources.map((p) => p.positionMm[0] - p.dimensionsMm[0] / 2));
      const right = Math.max(...sources.map((p) => p.positionMm[0] + p.dimensionsMm[0] / 2));
      const stamp = Date.now().toString(36);
      const copies = sources.map((p, i) => ({
        ...p,
        id: `asm_${stamp}_${i}`,
        locked: false,
        positionMm: shifted(p.positionMm, [right - left + 5, 0, 0]),
      }));
      const doc = { ...s.doc, parts: [...s.doc.parts, ...copies] };
      const [first, ...others] = copies.map((p) => p.id);
      return { doc, analysis: analyzeRobotAssembly(doc), selectedPartId: first, extraIds: others };
    }),

  removePart: (id) => {
    set((s) => {
      const nextDoc: RobotAssemblyDocument = {
        ...s.doc,
        parts: s.doc.parts.filter((p) => p.id !== id),
        mates: s.doc.mates.filter((m) => m.parentPartId !== id && m.childPartId !== id),
      };
      return {
        doc: nextDoc,
        analysis: analyzeRobotAssembly(nextDoc),
        selectedPartId: s.selectedPartId === id ? (nextDoc.parts[0]?.id ?? null) : s.selectedPartId,
      };
    });
  },

  snapSelectedPartToChassis: () => {
    const s = get();
    const part = s.doc.parts.find((p) => p.id === s.selectedPartId);
    const chassis = s.doc.parts.find(
      (p) => (p.sourceKind === 'cad_preset' || p.sourceKind === 'cad_active') && p.id !== part?.id,
    );
    if (!part || !chassis) return;

    const chTopY = chassis.positionMm[1] + chassis.dimensionsMm[1];
    const chHalfX = chassis.dimensionsMm[0] / 2;
    const chHalfZ = chassis.dimensionsMm[2] / 2;

    let nextPos: [number, number, number] = [0, Number((chTopY + 0.5).toFixed(1)), 0];
    let jointKind: AssemblyJointKind = 'fixed';
    let axis: [number, number, number] = [0, 1, 0];
    let label = 'Encaixe Deck Chassi';

    if (part.sourceKind === 'wheel') {
      const side = part.positionMm[0] < 0 ? -1 : 1;
      nextPos = [Number((side * (chHalfX + part.dimensionsMm[0] / 2 + 1)).toFixed(1)), 0, 16];
      jointKind = 'revolute_motor';
      axis = [1, 0, 0];
      label = side < 0 ? 'Eixo Motor Esq.' : 'Eixo Motor Dir.';
    } else if (part.sourceKind === 'propeller') {
      nextPos = [part.positionMm[0], Number((chTopY + 7).toFixed(1)), part.positionMm[2]];
      jointKind = 'thruster_prop';
      axis = [0, 1, 0];
      label = `Propulsor ${part.spinDirection ?? 'CW'}`;
    } else if (part.refId === 'sensor.hcsr04' || part.refId === 'sensor.ir.line_5ch') {
      nextPos = [0, Number((chassis.positionMm[1] + 4).toFixed(1)), Number((-chHalfZ - 4).toFixed(1))];
      jointKind = 'fixed';
      axis = [0, 0, -1];
      label = 'Encaixe Frontal';
    } else if (part.refId === 'actuator.servo.mg995') {
      jointKind = 'revolute_servo';
      axis = [0, 1, 0];
      label = 'Junta Servo MG995';
    }

    const mateId = `mate_${part.id}`;
    const nextMates = [
      ...s.doc.mates.filter((m) => m.childPartId !== part.id),
      {
        id: mateId,
        parentPartId: chassis.id,
        childPartId: part.id,
        jointKind,
        anchorMm: nextPos,
        axis,
        channelLabel: label,
      },
    ];
    const nextDoc: RobotAssemblyDocument = {
      ...s.doc,
      parts: s.doc.parts.map((p) => (p.id === part.id ? { ...p, positionMm: nextPos } : p)),
      mates: nextMates,
    };
    set({ doc: nextDoc, analysis: analyzeRobotAssembly(nextDoc) });
  },

  toggleGauge: () => set((s) => ({ showGauge: !s.showGauge })),
  toggleCom: () => set((s) => ({ showCom: !s.showCom })),
  toggleMates: () => set((s) => ({ showMates: !s.showMates })),
  toggleSpinPreview: () => set((s) => ({ spinPreview: !s.spinPreview })),
  compiledArenaSpec: null,
  arenaLaunchSeq: 0,

  importWorkbenchElectronics: (parts, customPoses) => {
    if (parts.length === 0) return 0;
    let cx = 0;
    let cz = 0;
    for (const p of parts) {
      cx += p.positionMm[0];
      cz += p.positionMm[1];
    }
    cx /= parts.length;
    cz /= parts.length;

    const importedNodes: AssemblyPartNode[] = [];
    for (const p of parts) {
      const manifest = CATALOG_BY_ID[p.componentId];
      if (!manifest) continue;
      const custom = customPoses[p.instanceId];
      const pos: [number, number, number] = custom
        ? [...custom.positionMm]
        : [Number((p.positionMm[0] - cx).toFixed(1)), 12, Number((p.positionMm[1] - cz).toFixed(1))];
      const rot: [number, number, number] = custom
        ? [...custom.rotationDeg]
        : [0, -p.rotationDeg, 0];
      const d = manifest.physical.dimensionsMm;
      importedNodes.push({
        id: `wb_${p.instanceId}`,
        name: `${p.label} (Bancada)`,
        sourceKind: 'catalog',
        refId: manifest.id,
        positionMm: pos,
        rotationDeg: rot,
        massGrams: manifest.physical.massGrams,
        dimensionsMm: [d.width, d.height, d.depth],
      });
    }

    if (importedNodes.length === 0) return 0;
    set((s) => {
      const keptParts = s.doc.parts.filter((p) => !p.id.startsWith('wb_'));
      const keptMates = s.doc.mates.filter(
        (m) => !m.childPartId.startsWith('wb_') && !m.parentPartId.startsWith('wb_'),
      );
      const nextDoc: RobotAssemblyDocument = {
        ...s.doc,
        parts: [...keptParts, ...importedNodes],
        mates: keptMates,
      };
      return {
        doc: nextDoc,
        analysis: analyzeRobotAssembly(nextDoc),
        selectedPartId: importedNodes[0]?.id ?? s.selectedPartId,
      };
    });
    return importedNodes.length;
  },

  sendAssemblyToArena: () => {
    const s = get();
    const spec = compileAssemblyForArena(s.doc, s.analysis);
    set({
      compiledArenaSpec: spec,
      arenaLaunchSeq: s.arenaLaunchSeq + 1,
    });
    return spec;
  },

  clearCompiledArenaSpec: () => set({ compiledArenaSpec: null }),

  exportAssemblyJson: () => {
    const s = get();
    const json = JSON.stringify(s.doc, null, 2);
    const fileName = `${s.doc.id}.assembly.json`;
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { ok: true, fileName, bytes: blob.size };
  },
}));

// Escolher ou criar outra peça desfaz a seleção múltipla
useAssemblyStore.subscribe((s, prev) => {
  if (s.selectedPartId !== prev.selectedPartId && s.extraIds === prev.extraIds && s.extraIds.length > 0) {
    useAssemblyStore.setState({ extraIds: [] });
  }
});

function restoreAssembly(doc: RobotAssemblyDocument): void {
  const { selectedPartId } = useAssemblyStore.getState();
  useAssemblyStore.setState({
    presetId: doc.id,
    doc,
    analysis: analyzeRobotAssembly(doc),
    selectedPartId: doc.parts.some((p) => p.id === selectedPartId)
      ? selectedPartId
      : (doc.parts[0]?.id ?? null),
  });
}

const assemblyHistory = attachDocHistory(useAssemblyStore, {
  pick: (s) => ({ doc: s.doc }),
  restore: ({ doc }) => restoreAssembly(doc),
  onStatus: (status) => setHistoryStatus('assembly', status),
});

registerStudio('assembly', {
  capture: () => assemblyDocToSection(useAssemblyStore.getState().doc),
  apply: (section) => {
    assemblyHistory.silent(() => {
      useAssemblyStore.setState({ activeCadMesh: null, compiledArenaSpec: null });
      if (section.activeAssemblyId) {
        restoreAssembly({
          schemaVersion: '1.0',
          id: section.activeAssemblyId,
          name: section.name,
          description: section.description,
          gaugeId: section.gaugeId,
          parts: section.parts,
          mates: section.mates,
        });
      } else {
        useAssemblyStore.getState().newBlankAssembly();
      }
    });
    assemblyHistory.clear();
  },
  subscribe: (onChange) => {
    useAssemblyStore.subscribe((s, prev) => {
      if (s.doc !== prev.doc) onChange();
    });
  },
  undo: assemblyHistory.undo,
  redo: assemblyHistory.redo,
});
