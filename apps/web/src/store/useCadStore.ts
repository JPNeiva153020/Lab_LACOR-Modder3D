import { create } from 'zustand';
import {
  CAD_MATERIAL_BY_ID,
  LACOR_CAD_PRESETS,
  exportCadResultToBinaryStl,
  generateFabricationBomMarkdown,
  parseStlBuffer,
  visualDocToCodeCad,
  type CadEvalResult,
  type CadFeatureKind,
  type CadFeatureNode,
  type CadMaterialId,
  type CadSliceConfig,
  type CadVisualDoc,
} from '@lacor/cad-kernel';
import type { CircuitPartInstance } from '@lacor/schema';
import { CATALOG_BY_ID } from '@lacor/catalog';
import { resizeFeature } from '../cad/resizeFeature.js';
import { cadWorkerClient } from '../cad/cadWorkerClient.js';
import { fromCadDocument, toCadDocument } from '../project/cadSection.js';
import { shifted, toggleSelected, type Moves } from '../scene/align.js';
import { registerStudio, setHistoryStatus } from '../project/studioRegistry.js';
import { attachDocHistory } from './docHistory.js';

export type CadMode = 'visual' | 'code';

export interface CadCameraCommand {
  seq: number;
  kind: 'fit' | 'iso' | 'front' | 'top';
}

function cloneDoc(doc: CadVisualDoc): CadVisualDoc {
  return JSON.parse(JSON.stringify(doc)) as CadVisualDoc;
}

const initialPreset = LACOR_CAD_PRESETS[0];
let evalSeq = 0;
let camSeq = 1;

export interface WorkbenchPart3DPose {
  positionMm: [number, number, number];
  rotationDeg: [number, number, number];
}

/** Também descarta uma avaliação em andamento, que senão reapareceria sobre a cena vazia. */
function discardPendingAndEmpty(): CadEvalResult {
  evalSeq++;
  return {
    ok: true,
    parts: [],
    params: [],
    totalVolumeMm3: 0,
    totalSurfaceAreaMm2: 0,
    cadMassGrams: 0,
    electronicsMassGrams: 0,
    totalMassGrams: 0,
    centerOfMassMm: [0, 0, 0],
    bboxSizeMm: [0, 0, 0],
    watertight: true,
    evalMs: 0,
  };
}

/** Formas escolhidas que ainda existem; a primeira é a referência. */
export const selectedFeatureIds = (s: Pick<CadState, 'visualDoc' | 'selectedFeatureId' | 'extraFeatureIds'>): string[] =>
  [s.selectedFeatureId, ...s.extraFeatureIds].filter((id): id is string => s.visualDoc.features.some((f) => f.id === id));

interface CadState {
  presetId: string;
  cadMode: CadMode;
  visualDoc: CadVisualDoc;
  codeSource: string;
  paramOverrides: Record<string, number>;
  evalResult: CadEvalResult | null;
  evaluating: boolean;
  selectedFeatureId: string | null;
  /** Outras formas escolhidas junto, com Shift. */
  extraFeatureIds: string[];
  showWireframe: boolean;
  showCom: boolean;
  showDfmOverlay: boolean;
  showElectronicsGhost: boolean;
  syncWorkbenchElectronics: boolean;
  workbenchPartPoses: Record<string, WorkbenchPart3DPose>;
  selectedWorkbenchPartId: string | null;
  laserKerfMm: number;
  laserMode: 'auto_sheets' | 'top_projection';
  cameraCommand: CadCameraCommand | null;

  loadCadPreset: (presetId: string) => void;
  newBlankCadProject: () => void;
  clearCadFeatures: () => void;
  toggleSyncWorkbenchElectronics: () => void;
  selectWorkbenchPart: (instanceId: string | null) => void;
  ensureWorkbenchPartPoses: (parts: CircuitPartInstance[]) => void;
  updateWorkbenchPartPose: (instanceId: string, patch: Partial<WorkbenchPart3DPose>) => void;
  resetWorkbenchPartPoses: (parts: CircuitPartInstance[]) => void;
  generateEnclosureFromWorkbench: (parts: CircuitPartInstance[]) => void;
  setCadMode: (mode: CadMode) => void;
  convertVisualToCode: () => void;

  selectFeature: (id: string | null) => void;
  toggleSelectFeature: (id: string) => void;
  moveFeatures: (moves: Moves) => void;
  removeSelectedFeatures: () => void;
  duplicateSelectedFeatures: () => void;
  addFeature: (kind: CadFeatureKind, componentId?: string) => void;
  addSketchFeature: (presetShape?: 'hex' | 'l_bracket' | 'drone_arm') => void;
  importStlBuffer: (fileName: string, buffer: ArrayBuffer) => { ok: boolean; error?: string };
  updateFeature: (id: string, patch: Partial<CadFeatureNode>) => void;
  removeFeature: (id: string) => void;
  scaleFeature: (id: string, scale: [number, number, number]) => void;
  /** Troca de lugar na árvore: a ordem decide o que é cortado. */
  moveFeature: (id: string, step: -1 | 1) => void;
  updateSlice: (patch: Partial<CadSliceConfig>) => void;

  setMaterial: (materialId: CadMaterialId) => void;
  setWallMm: (wallMm: number) => void;
  setInfillPct: (infillPct: number) => void;

  setCodeSource: (code: string) => void;
  setParamOverride: (name: string, value: number) => void;

  toggleWireframe: () => void;
  toggleCom: () => void;
  toggleDfmOverlay: () => void;
  toggleElectronicsGhost: () => void;
  setLaserKerfMm: (kerfMm: number) => void;
  setLaserMode: (mode: 'auto_sheets' | 'top_projection') => void;
  requestCamera: (kind: CadCameraCommand['kind']) => void;

  triggerEvaluate: () => Promise<void>;
  exportStlFile: () => { ok: boolean; bytes: number; fileName: string };
  exportLaserFile: (
    format: 'dxf' | 'svg',
  ) => Promise<{ ok: boolean; fileName: string; sheetCount: number; bytes: number; error?: string }>;
  exportBomFile: (electronicsParts: CircuitPartInstance[]) => { ok: boolean; fileName: string };
}

export const useCadStore = create<CadState>((set, get) => ({
  presetId: initialPreset.id,
  cadMode: 'visual',
  visualDoc: cloneDoc(initialPreset.visualDoc),
  codeSource: initialPreset.codeSource,
  paramOverrides: {},
  evalResult: null,
  evaluating: false,
  selectedFeatureId: initialPreset.visualDoc.features[0]?.id ?? null,
  extraFeatureIds: [],
  showWireframe: true,
  showCom: true,
  showDfmOverlay: false,
  showElectronicsGhost: true,
  syncWorkbenchElectronics: false,
  workbenchPartPoses: {},
  selectedWorkbenchPartId: null,
  laserKerfMm: 0.15,
  laserMode: 'auto_sheets',
  cameraCommand: null,

  loadCadPreset: (presetId) => {
    const found = LACOR_CAD_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    set({
      presetId: found.id,
      visualDoc: cloneDoc(found.visualDoc),
      codeSource: found.codeSource,
      paramOverrides: {},
      selectedFeatureId: found.visualDoc.features[0]?.id ?? null,
      cameraCommand: { seq: camSeq++, kind: 'iso' },
    });
    void get().triggerEvaluate();
  },

  newBlankCadProject: () => {
    const blankDoc: CadVisualDoc = {
      id: 'cad-custom-blank',
      name: 'Novo Projeto CAD (Vazio)',
      description: 'Projeto em branco pronto para modelagem visual CSG ou Code-CAD JS.',
      materialId: 'petg',
      wallMm: 2.0,
      infillPct: 25,
      slice: { enabled: false, axis: 'x', offsetMm: 0, explodeMm: 10 },
      features: [],
    };
    const blankCode = `// Novo Projeto LACOR Code-CAD (JS)
const larg = param("larg", 80, { min: 20, max: 200, step: 2, label: "Largura", unit: "mm" });
const prof = param("prof", 60, { min: 20, max: 200, step: 2, label: "Profundidade", unit: "mm" });
const alt = param("alt", 4, { min: 2, max: 40, step: 1, label: "Espessura", unit: "mm" });

return cad.box(larg, alt, prof);
`;
    set({
      presetId: 'cad-custom-blank',
      visualDoc: blankDoc,
      codeSource: blankCode,
      paramOverrides: {},
      selectedFeatureId: null,
      evalResult: discardPendingAndEmpty(),
      evaluating: false,
      cameraCommand: { seq: camSeq++, kind: 'iso' },
    });
  },

  clearCadFeatures: () => {
    set((s) => ({
      visualDoc: {
        ...s.visualDoc,
        previewComponentId: undefined,
        features: [],
      },
      selectedFeatureId: null,
      evalResult: discardPendingAndEmpty(),
      evaluating: false,
    }));
  },

  toggleSyncWorkbenchElectronics: () =>
    set((s) => ({ syncWorkbenchElectronics: !s.syncWorkbenchElectronics })),

  selectWorkbenchPart: (selectedWorkbenchPartId) => set({ selectedWorkbenchPartId }),

  ensureWorkbenchPartPoses: (parts) => {
    if (parts.length === 0) return;
    let cx = 0;
    let cz = 0;
    for (const p of parts) {
      cx += p.positionMm[0];
      cz += p.positionMm[1];
    }
    cx /= parts.length;
    cz /= parts.length;
    cadHistory.silent(() => set((s) => {
      let changed = false;
      const next = { ...s.workbenchPartPoses };
      for (const p of parts) {
        if (!next[p.instanceId]) {
          changed = true;
          next[p.instanceId] = {
            positionMm: [
              Number((p.positionMm[0] - cx).toFixed(1)),
              3.5,
              Number((p.positionMm[1] - cz).toFixed(1)),
            ],
            rotationDeg: [0, -p.rotationDeg, 0],
          };
        }
      }
      if (!changed) return s;
      return {
        workbenchPartPoses: next,
        selectedWorkbenchPartId: s.selectedWorkbenchPartId ?? parts[0]?.instanceId ?? null,
      };
    }));
  },

  updateWorkbenchPartPose: (instanceId, patch) => {
    set((s) => {
      const prev = s.workbenchPartPoses[instanceId] ?? {
        positionMm: [0, 3.5, 0] as [number, number, number],
        rotationDeg: [0, 0, 0] as [number, number, number],
      };
      return {
        workbenchPartPoses: {
          ...s.workbenchPartPoses,
          [instanceId]: {
            positionMm: patch.positionMm ?? prev.positionMm,
            rotationDeg: patch.rotationDeg ?? prev.rotationDeg,
          },
        },
      };
    });
  },

  resetWorkbenchPartPoses: (parts) => {
    if (parts.length === 0) return;
    let cx = 0;
    let cz = 0;
    for (const p of parts) {
      cx += p.positionMm[0];
      cz += p.positionMm[1];
    }
    cx /= parts.length;
    cz /= parts.length;
    const next: Record<string, WorkbenchPart3DPose> = {};
    for (const p of parts) {
      next[p.instanceId] = {
        positionMm: [
          Number((p.positionMm[0] - cx).toFixed(1)),
          3.5,
          Number((p.positionMm[1] - cz).toFixed(1)),
        ],
        rotationDeg: [0, -p.rotationDeg, 0],
      };
    }
    set({
      workbenchPartPoses: next,
      selectedWorkbenchPartId: parts[0]?.instanceId ?? null,
    });
  },

  generateEnclosureFromWorkbench: (parts) => {
    if (parts.length === 0) return;
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const p of parts) {
      const m = CATALOG_BY_ID[p.componentId];
      if (!m) continue;
      const hw = m.physical.dimensionsMm.width / 2;
      const hd = m.physical.dimensionsMm.depth / 2;
      minX = Math.min(minX, p.positionMm[0] - hw);
      maxX = Math.max(maxX, p.positionMm[0] + hw);
      minZ = Math.min(minZ, p.positionMm[1] - hd);
      maxZ = Math.max(maxZ, p.positionMm[1] + hd);
    }
    const spanX = Math.max(40, Math.min(240, Math.ceil((maxX - minX) + 16)));
    const spanZ = Math.max(35, Math.min(200, Math.ceil((maxZ - minZ) + 16)));
    const wall = 3.2;
    const height = 18;

    const doc: CadVisualDoc = {
      id: 'cad-workbench-enclosure',
      name: `Case da Bancada (${parts.length} peças)`,
      description: 'Base + borda protetora geradas automaticamente com as medidas da sua aba Eletrônica.',
      materialId: 'petg',
      wallMm: 2.4,
      infillPct: 30,
      slice: { enabled: false, axis: 'x', offsetMm: 0, explodeMm: 12 },
      features: [
        {
          id: 'wb_outer',
          name: `Base Externa (${spanX}×${spanZ} mm)`,
          kind: 'box',
          enabled: true,
          op: 'add',
          positionMm: [0, 0, 0],
          rotationDeg: [0, 0, 0],
          params: { width: spanX, height, depth: spanZ },
        },
        {
          id: 'wb_inner',
          name: 'Cavidade da Eletrônica',
          kind: 'box',
          enabled: true,
          op: 'subtract',
          positionMm: [0, 3.2, 0],
          rotationDeg: [0, 0, 0],
          params: { width: spanX - wall * 2, height, depth: spanZ - wall * 2 },
        },
      ],
    };

    set({
      presetId: 'cad-workbench-enclosure',
      cadMode: 'visual',
      visualDoc: doc,
      codeSource: visualDocToCodeCad(doc),
      selectedFeatureId: 'wb_outer',
      syncWorkbenchElectronics: true,
      showElectronicsGhost: true,
      cameraCommand: { seq: camSeq++, kind: 'iso' },
    });
    void get().triggerEvaluate();
  },

  setCadMode: (cadMode) => {
    set({ cadMode });
    void get().triggerEvaluate();
  },

  convertVisualToCode: () => {
    const code = visualDocToCodeCad(get().visualDoc);
    set({ cadMode: 'code', codeSource: code, paramOverrides: {} });
    void get().triggerEvaluate();
  },

  selectFeature: (selectedFeatureId) => set({ selectedFeatureId, extraFeatureIds: [], selectedWorkbenchPartId: null }),

  toggleSelectFeature: (id) =>
    set((s) => {
      const [selectedFeatureId, extraFeatureIds] = toggleSelected(s.selectedFeatureId, s.extraFeatureIds, id);
      return { selectedFeatureId, extraFeatureIds, selectedWorkbenchPartId: null };
    }),

  moveFeatures: (moves) => {
    set((s) => ({
      visualDoc: {
        ...s.visualDoc,
        features: s.visualDoc.features.map((f) =>
          moves[f.id] ? { ...f, positionMm: shifted(f.positionMm, moves[f.id]) } : f,
        ),
      },
    }));
    void get().triggerEvaluate();
  },

  removeSelectedFeatures: () => {
    const gone = new Set(selectedFeatureIds(get()));
    if (gone.size === 0) return;
    const features = get().visualDoc.features.filter((f) => !gone.has(f.id));
    set((s) => ({ visualDoc: { ...s.visualDoc, features }, selectedFeatureId: null, extraFeatureIds: [] }));
    if (features.length === 0) set({ evalResult: discardPendingAndEmpty(), evaluating: false });
    else void get().triggerEvaluate();
  },

  addFeature: (kind, componentId) => {
    const id = `feat_${Date.now().toString(36).slice(-5)}`;
    const defaults: Record<CadFeatureKind, CadFeatureNode> = {
      box: {
        id,
        name: 'Nova Caixa',
        kind: 'box',
        enabled: true,
        op: 'add',
        positionMm: [0, 0, 0],
        rotationDeg: [0, 0, 0],
        params: { width: 24, height: 12, depth: 24 },
      },
      cylinder: {
        id,
        name: 'Furo / Cilindro',
        kind: 'cylinder',
        enabled: true,
        op: 'subtract',
        positionMm: [0, 0, 0],
        rotationDeg: [0, 0, 0],
        params: { radius: 4, height: 24, segments: 32 },
      },
      sphere: {
        id,
        name: 'Esfera',
        kind: 'sphere',
        enabled: true,
        op: 'add',
        positionMm: [0, 0, 0],
        rotationDeg: [0, 0, 0],
        params: { radius: 10, segments: 28 },
      },
      ramp: {
        id,
        name: 'Rampa / Nervura',
        kind: 'ramp',
        enabled: true,
        op: 'add',
        positionMm: [0, 0, 12],
        rotationDeg: [0, 0, 0],
        params: { width: 40, height: 14, depth: 18 },
      },
      mount_cutout: {
        id,
        name:
          componentId === 'board.arduino.uno'
            ? 'Furação Arduino Uno R3'
            : componentId === 'sensor.sht31'
              ? 'Encaixe SHT31'
              : 'Encaixe Servo MG995',
        kind: 'mount_cutout',
        enabled: true,
        op: 'subtract',
        positionMm: [0, 3, 0],
        rotationDeg: [0, 0, 0],
        params: {
          componentId: componentId ?? 'actuator.servo.mg995',
          cutHeightMm: 18,
          toleranceMm: 0.3,
          includeHoles: true,
          holesOnly: componentId === 'board.arduino.uno',
        },
      },
      sketch: {
        id,
        name: 'Sketch 2D Extrudado',
        kind: 'sketch',
        enabled: true,
        op: 'add',
        positionMm: [0, 0, 0],
        rotationDeg: [0, 0, 0],
        params: {
          points2d: [
            [-28, -18],
            [28, -18],
            [36, 0],
            [28, 18],
            [-28, 18],
            [-36, 0],
          ],
          height: 4,
          fillet2dMm: 3,
          scaleTop: 1,
        },
      },
      stl_import: {
        id,
        name: 'Peça STL Importada',
        kind: 'stl_import',
        enabled: true,
        op: 'add',
        positionMm: [0, 0, 0],
        rotationDeg: [0, 0, 0],
        params: {
          stlPositions: [],
          stlIndices: [],
        },
      },
    };

    const nextNode = defaults[kind];
    set((s) => ({
      visualDoc: {
        ...s.visualDoc,
        features: [...s.visualDoc.features, nextNode],
      },
      selectedFeatureId: id,
    }));
    void get().triggerEvaluate();
  },

  updateFeature: (id, patch) => {
    set((s) => ({
      visualDoc: {
        ...s.visualDoc,
        features: s.visualDoc.features.map((f) =>
          f.id === id
            ? {
                ...f,
                ...patch,
                params: patch.params ? { ...f.params, ...patch.params } : f.params,
              }
            : f,
        ),
      },
    }));
    void get().triggerEvaluate();
  },

  removeFeature: (id) => {
    const remaining = get().visualDoc.features.filter((f) => f.id !== id);
    set((s) => ({
      visualDoc: {
        ...s.visualDoc,
        features: remaining,
      },
      selectedFeatureId: s.selectedFeatureId === id ? (remaining[0]?.id ?? null) : s.selectedFeatureId,
    }));
    if (remaining.length === 0) {
      set({
        evalResult: discardPendingAndEmpty(),
        evaluating: false,
      });
      return;
    }
    void get().triggerEvaluate();
  },

  scaleFeature: (id, scale) => {
    const feature = get().visualDoc.features.find((f) => f.id === id);
    if (feature) get().updateFeature(id, { params: resizeFeature(feature, scale) });
  },

  duplicateSelectedFeatures: () => {
    const ids = selectedFeatureIds(get());
    if (ids.length === 0) return;
    const stamp = Date.now().toString(36);
    const copyId = (id: string) => `feat_${stamp}_${ids.indexOf(id)}`;
    const features = get().visualDoc.features.flatMap((f) =>
      ids.includes(f.id)
        ? [
            f,
            {
              ...f,
              id: copyId(f.id),
              name: `${f.name.replace(/ \(cópia\)$/, '')} (cópia)`,
              positionMm: shifted(f.positionMm, [10, 0, 10]),
            },
          ]
        : [f],
    );
    const [first, ...others] = ids.map(copyId);
    set((s) => ({
      visualDoc: { ...s.visualDoc, features },
      selectedFeatureId: first,
      extraFeatureIds: others,
      selectedWorkbenchPartId: null,
    }));
    void get().triggerEvaluate();
  },

  moveFeature: (id, step) => {
    const features = [...get().visualDoc.features];
    const from = features.findIndex((f) => f.id === id);
    const to = from + step;
    if (from < 0 || to < 0 || to >= features.length) return;
    [features[from], features[to]] = [features[to], features[from]];
    set((s) => ({ visualDoc: { ...s.visualDoc, features } }));
    void get().triggerEvaluate();
  },

  updateSlice: (patch) => {
    set((s) => ({
      visualDoc: {
        ...s.visualDoc,
        slice: { ...s.visualDoc.slice, ...patch },
      },
    }));
    void get().triggerEvaluate();
  },

  setMaterial: (materialId) => {
    set((s) => ({ visualDoc: { ...s.visualDoc, materialId } }));
    void get().triggerEvaluate();
  },

  setWallMm: (wallMm) => {
    set((s) => ({ visualDoc: { ...s.visualDoc, wallMm } }));
    void get().triggerEvaluate();
  },

  setInfillPct: (infillPct) => {
    set((s) => ({ visualDoc: { ...s.visualDoc, infillPct } }));
    void get().triggerEvaluate();
  },

  setCodeSource: (codeSource) => {
    set({ codeSource });
  },

  setParamOverride: (name, value) => {
    set((s) => ({ paramOverrides: { ...s.paramOverrides, [name]: value } }));
    void get().triggerEvaluate();
  },

  toggleWireframe: () => set((s) => ({ showWireframe: !s.showWireframe })),
  toggleCom: () => set((s) => ({ showCom: !s.showCom })),
  toggleDfmOverlay: () => set((s) => ({ showDfmOverlay: !s.showDfmOverlay })),
  toggleElectronicsGhost: () => set((s) => ({ showElectronicsGhost: !s.showElectronicsGhost })),
  setLaserKerfMm: (laserKerfMm) => set({ laserKerfMm: Math.max(0, Math.min(1, laserKerfMm)) }),
  setLaserMode: (laserMode) => set({ laserMode }),
  requestCamera: (kind) => set({ cameraCommand: { seq: camSeq++, kind } }),

  addSketchFeature: (presetShape = 'hex') => {
    const shapes: Record<'hex' | 'l_bracket' | 'drone_arm', { name: string; pts: Array<[number, number]> }> = {
      hex: {
        name: 'Sketch Hexagonal (Chassi)',
        pts: [
          [-32, -20],
          [32, -20],
          [42, 0],
          [32, 20],
          [-32, 20],
          [-42, 0],
        ],
      },
      l_bracket: {
        name: 'Sketch Perfil L',
        pts: [
          [-25, -20],
          [25, -20],
          [25, -8],
          [-10, -8],
          [-10, 20],
          [-25, 20],
        ],
      },
      drone_arm: {
        name: 'Sketch Braço Drone',
        pts: [
          [-45, -11],
          [45, -8],
          [52, 0],
          [45, 8],
          [-45, 11],
          [-52, 0],
        ],
      },
    };
    const chosen = shapes[presetShape];
    const id = `feat_sketch_${Date.now().toString(36)}`;
    const node: CadFeatureNode = {
      id,
      name: chosen.name,
      kind: 'sketch',
      enabled: true,
      op: 'add',
      positionMm: [0, 0, 0],
      rotationDeg: [0, 0, 0],
      mirrorAxis: 'none',
      params: {
        points2d: chosen.pts,
        height: 4,
        fillet2dMm: 3,
        scaleTop: 1,
      },
    };
    set((s) => ({
      visualDoc: { ...s.visualDoc, features: [...s.visualDoc.features, node] },
      selectedFeatureId: id,
    }));
    void get().triggerEvaluate();
  },

  importStlBuffer: (fileName, buffer) => {
    try {
      const parsed = parseStlBuffer(buffer);
      const id = `feat_stl_${Date.now().toString(36)}`;
      const node: CadFeatureNode = {
        id,
        name: `STL · ${fileName.replace(/\.stl$/i, '').slice(0, 22)}`,
        kind: 'stl_import',
        enabled: true,
        op: 'add',
        positionMm: [0, 0, 0],
        rotationDeg: [0, 0, 0],
        params: {
          stlPositions: Array.from(parsed.positions),
          stlIndices: Array.from(parsed.indices),
        },
      };
      set((s) => ({
        cadMode: 'visual',
        visualDoc: { ...s.visualDoc, features: [...s.visualDoc.features, node] },
        selectedFeatureId: id,
      }));
      void get().triggerEvaluate();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  },

  triggerEvaluate: async () => {
    const seq = ++evalSeq;
    const s = get();
    set({ evaluating: true });

    const res =
      s.cadMode === 'visual'
        ? await cadWorkerClient.evaluate({
            kind: 'visual',
            doc: s.visualDoc,
          })
        : await cadWorkerClient.evaluate({
            kind: 'code',
            code: s.codeSource,
            paramOverrides: s.paramOverrides,
            materialId: s.visualDoc.materialId,
            wallMm: s.visualDoc.wallMm,
            infillPct: s.visualDoc.infillPct,
            previewComponentId: s.visualDoc.previewComponentId,
            previewOffsetMm: s.visualDoc.previewOffsetMm,
          });

    if (seq !== evalSeq) return; // Discard stale evaluation
    set({ evalResult: res, evaluating: false });
  },

  exportStlFile: () => {
    const s = get();
    if (!s.evalResult || !s.evalResult.ok || s.evalResult.parts.length === 0) {
      return { ok: false, bytes: 0, fileName: '' };
    }
    const stlBytes = exportCadResultToBinaryStl(
      s.evalResult,
      `Lab LACOR Modder3D - ${s.visualDoc.id}`,
    );
    const fileName = `${s.visualDoc.id}.stl`;
    const blob = new Blob([stlBytes.buffer as ArrayBuffer], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { ok: true, bytes: stlBytes.byteLength, fileName };
  },

  exportLaserFile: async (format) => {
    const s = get();
    const res =
      s.cadMode === 'visual'
        ? await cadWorkerClient.exportLaser({
            kind: 'export_laser_visual',
            doc: s.visualDoc,
            mode: s.laserMode,
            kerfMm: s.laserKerfMm,
          })
        : await cadWorkerClient.exportLaser({
            kind: 'export_laser_code',
            code: s.codeSource,
            paramOverrides: s.paramOverrides,
            materialId: s.visualDoc.materialId,
            wallMm: s.visualDoc.wallMm,
            infillPct: s.visualDoc.infillPct,
            docName: s.visualDoc.name,
            mode: s.laserMode,
            kerfMm: s.laserKerfMm,
          });

    if (!res.ok) {
      return { ok: false, fileName: '', sheetCount: 0, bytes: 0, error: res.error };
    }

    const content = format === 'dxf' ? res.dxfContent : res.svgContent;
    const mime = format === 'dxf' ? 'application/dxf' : 'image/svg+xml';
    const fileName = `${s.visualDoc.id}_laser.${format}`;
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { ok: true, fileName, sheetCount: res.sheets.length, bytes: blob.size };
  },

  exportBomFile: (electronicsParts) => {
    const s = get();
    if (!s.evalResult || !s.evalResult.ok) {
      return { ok: false, fileName: '' };
    }
    const mat = CAD_MATERIAL_BY_ID[s.visualDoc.materialId] ?? CAD_MATERIAL_BY_ID.pla;
    const md = generateFabricationBomMarkdown({
      cadDocName: s.visualDoc.name,
      materialName: mat.name,
      wallMm: s.visualDoc.wallMm,
      infillPct: s.visualDoc.infillPct,
      cadResult: s.evalResult,
      electronicsParts,
    });
    const fileName = `${s.visualDoc.id}_BOM.md`;
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { ok: true, fileName };
  },
}));

// Escolher ou criar outra forma desfaz a seleção múltipla
useCadStore.subscribe((s, prev) => {
  if (
    s.selectedFeatureId !== prev.selectedFeatureId &&
    s.extraFeatureIds === prev.extraFeatureIds &&
    s.extraFeatureIds.length > 0
  ) {
    useCadStore.setState({ extraFeatureIds: [] });
  }
});

interface CadHistoryDoc {
  presetId: string;
  cadMode: CadMode;
  visualDoc: CadVisualDoc;
  codeSource: string;
  paramOverrides: Record<string, number>;
  workbenchPartPoses: Record<string, WorkbenchPart3DPose>;
}

const pickCadDoc = (s: CadState): CadHistoryDoc => ({
  presetId: s.presetId,
  cadMode: s.cadMode,
  visualDoc: s.visualDoc,
  codeSource: s.codeSource,
  paramOverrides: s.paramOverrides,
  workbenchPartPoses: s.workbenchPartPoses,
});

function restoreCadDoc(doc: CadHistoryDoc): void {
  const { selectedFeatureId } = useCadStore.getState();
  const stillThere = doc.visualDoc.features.some((f) => f.id === selectedFeatureId);
  const isEmpty = doc.cadMode === 'visual' && doc.visualDoc.features.length === 0;
  useCadStore.setState({
    ...doc,
    selectedFeatureId: stillThere ? selectedFeatureId : (doc.visualDoc.features[0]?.id ?? null),
    ...(isEmpty ? { evalResult: discardPendingAndEmpty(), evaluating: false } : {}),
  });
  if (!isEmpty) void useCadStore.getState().triggerEvaluate();
}

export const cadHistory = attachDocHistory(useCadStore, {
  pick: pickCadDoc,
  restore: restoreCadDoc,
  onStatus: (status) => setHistoryStatus('cad', status),
  ignoreAlone: ['cadMode'],
});

registerStudio('cad', {
  capture: () => {
    const s = useCadStore.getState();
    return {
      documents: [
        toCadDocument(s.visualDoc, {
          mode: s.cadMode,
          codeSource: s.codeSource,
          paramOverrides: s.paramOverrides,
        }),
      ],
      activeDocumentId: s.visualDoc.id,
      workbenchPoses3D: s.workbenchPartPoses,
    };
  },
  apply: (section) => {
    const saved =
      section.documents.find((d) => d.id === section.activeDocumentId) ?? section.documents[0];
    cadHistory.silent(() => {
      if (saved) {
        const visualDoc = fromCadDocument(saved);
        restoreCadDoc({
          presetId: visualDoc.id,
          cadMode: saved.mode,
          visualDoc,
          codeSource: saved.codeSource,
          paramOverrides: saved.paramOverrides,
          workbenchPartPoses: section.workbenchPoses3D,
        });
        useCadStore.getState().requestCamera('iso');
      } else {
        useCadStore.setState({ cadMode: 'visual', workbenchPartPoses: section.workbenchPoses3D });
        useCadStore.getState().newBlankCadProject();
      }
      useCadStore.setState({ selectedWorkbenchPartId: null, syncWorkbenchElectronics: false });
    });
    cadHistory.clear();
  },
  subscribe: (onChange) => {
    useCadStore.subscribe((s, prev) => {
      const before = pickCadDoc(prev);
      const after = pickCadDoc(s);
      const keys = Object.keys(after) as (keyof CadHistoryDoc)[];
      if (keys.some((k) => before[k] !== after[k])) onChange();
    });
  },
  undo: cadHistory.undo,
  redo: cadHistory.redo,
});
