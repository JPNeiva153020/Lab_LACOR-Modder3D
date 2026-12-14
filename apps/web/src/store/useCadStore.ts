import { create } from 'zustand';
import {
  LACOR_CAD_PRESETS,
  exportCadResultToBinaryStl,
  visualDocToCodeCad,
  type CadEvalResult,
  type CadFeatureKind,
  type CadFeatureNode,
  type CadMaterialId,
  type CadSliceConfig,
  type CadVisualDoc,
} from '@lacor/cad-kernel';
import { cadWorkerClient } from '../cad/cadWorkerClient.js';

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

interface CadState {
  presetId: string;
  cadMode: CadMode;
  visualDoc: CadVisualDoc;
  codeSource: string;
  paramOverrides: Record<string, number>;
  evalResult: CadEvalResult | null;
  evaluating: boolean;
  selectedFeatureId: string | null;
  showWireframe: boolean;
  showCom: boolean;
  showElectronicsGhost: boolean;
  cameraCommand: CadCameraCommand | null;

  loadCadPreset: (presetId: string) => void;
  setCadMode: (mode: CadMode) => void;
  convertVisualToCode: () => void;

  selectFeature: (id: string | null) => void;
  addFeature: (kind: CadFeatureKind, componentId?: string) => void;
  updateFeature: (id: string, patch: Partial<CadFeatureNode>) => void;
  removeFeature: (id: string) => void;
  updateSlice: (patch: Partial<CadSliceConfig>) => void;

  setMaterial: (materialId: CadMaterialId) => void;
  setWallMm: (wallMm: number) => void;
  setInfillPct: (infillPct: number) => void;

  setCodeSource: (code: string) => void;
  setParamOverride: (name: string, value: number) => void;

  toggleWireframe: () => void;
  toggleCom: () => void;
  toggleElectronicsGhost: () => void;
  requestCamera: (kind: CadCameraCommand['kind']) => void;

  triggerEvaluate: () => Promise<void>;
  exportStlFile: () => { ok: boolean; bytes: number; fileName: string };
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
  showWireframe: true,
  showCom: true,
  showElectronicsGhost: true,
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

  setCadMode: (cadMode) => {
    set({ cadMode });
    void get().triggerEvaluate();
  },

  convertVisualToCode: () => {
    const code = visualDocToCodeCad(get().visualDoc);
    set({ cadMode: 'code', codeSource: code, paramOverrides: {} });
    void get().triggerEvaluate();
  },

  selectFeature: (selectedFeatureId) => set({ selectedFeatureId }),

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
    set((s) => ({
      visualDoc: {
        ...s.visualDoc,
        features: s.visualDoc.features.filter((f) => f.id !== id),
      },
      selectedFeatureId: s.selectedFeatureId === id ? null : s.selectedFeatureId,
    }));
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
  toggleElectronicsGhost: () => set((s) => ({ showElectronicsGhost: !s.showElectronicsGhost })),
  requestCamera: (kind) => set({ cameraCommand: { seq: camSeq++, kind } }),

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
}));
