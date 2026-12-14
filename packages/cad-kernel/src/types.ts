export type CadMaterialId =
  | 'pla'
  | 'petg'
  | 'abs'
  | 'acrylic'
  | 'mdf'
  | 'aluminum'
  | 'steel';

export interface CadMaterialSpec {
  id: CadMaterialId;
  name: string;
  shortName: string;
  densityGCm3: number;
  colorHex: string;
  metalness: number;
  roughness: number;
  opacity: number;
  printable: boolean;
}

export type CadBooleanOp = 'add' | 'subtract' | 'intersect';

export type CadFeatureKind = 'box' | 'cylinder' | 'sphere' | 'ramp' | 'mount_cutout';

export interface CadFeatureNode {
  id: string;
  name: string;
  kind: CadFeatureKind;
  enabled: boolean;
  op: CadBooleanOp;
  /** World position in mm (Y-up; base of shape sits at y = positionMm[1]). */
  positionMm: [number, number, number];
  /** Euler rotation in degrees [rx, ry, rz]. */
  rotationDeg: [number, number, number];
  /** Shape-specific parameters in mm. */
  params: {
    width?: number;
    height?: number;
    depth?: number;
    radius?: number;
    segments?: number;
    componentId?: string;
    toleranceMm?: number;
    includeHoles?: boolean;
    holesOnly?: boolean;
    cutHeightMm?: number;
  };
}

export interface CadSliceConfig {
  enabled: boolean;
  axis: 'x' | 'y' | 'z';
  offsetMm: number;
  explodeMm: number;
}

export interface CadVisualDoc {
  id: string;
  name: string;
  description: string;
  materialId: CadMaterialId;
  wallMm: number;
  infillPct: number;
  previewComponentId?: string;
  previewOffsetMm?: [number, number, number];
  slice: CadSliceConfig;
  features: CadFeatureNode[];
}

export interface CadParamDef {
  name: string;
  label: string;
  defaultValue: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  value: number;
}

export interface CadMeshPart {
  name: string;
  positions: Float32Array;
  normals: Float32Array;
  indices: Uint32Array;
  triangleCount: number;
  volumeMm3: number;
  surfaceAreaMm2: number;
  centerOfMassMm: [number, number, number];
  bboxMin: [number, number, number];
  bboxMax: [number, number, number];
}

export interface CadEvalResult {
  ok: boolean;
  parts: CadMeshPart[];
  params: CadParamDef[];
  totalVolumeMm3: number;
  totalSurfaceAreaMm2: number;
  cadMassGrams: number;
  electronicsMassGrams: number;
  totalMassGrams: number;
  centerOfMassMm: [number, number, number];
  bboxSizeMm: [number, number, number];
  watertight: boolean;
  evalMs: number;
  error?: string;
}

export interface CadPreset {
  id: string;
  name: string;
  description: string;
  visualDoc: CadVisualDoc;
  codeSource: string;
}
