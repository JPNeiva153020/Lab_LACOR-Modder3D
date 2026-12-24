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

export type CadFeatureKind =
  | 'box'
  | 'cylinder'
  | 'sphere'
  | 'ramp'
  | 'mount_cutout'
  | 'sketch'
  | 'stl_import';

export interface CadFeaturePattern {
  kind: 'none' | 'linear' | 'circular';
  count: number;
  stepMm?: number;
  radiusMm?: number;
}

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
  /** Optional symmetric mirror union across X or Z plane. */
  mirrorAxis?: 'none' | 'x' | 'z';
  /** Optional linear or circular array repetition. */
  pattern?: CadFeaturePattern;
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
    points2d?: Array<[number, number]>;
    fillet2dMm?: number;
    scaleTop?: number;
    twistDeg?: number;
    stlPositions?: number[];
    stlIndices?: number[];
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
  /** Forma de origem de cada trecho de `indices`, para saber em qual delas o usuário clicou. */
  featureRuns?: Array<{ featureId: string; start: number; end: number }>;
}

/** Malha de uma forma antes de posição, rotação e cortes: a prévia ao arrastar. */
export interface CadFeatureShape {
  featureId: string;
  positions: Float32Array;
  indices: Uint32Array;
}

export interface CadDfmReport {
  printable: boolean;
  needsSupports: boolean;
  overhangAreaMm2: number;
  overhangPct: number;
  overhangTriangleCount: number;
  /** Flattened xyz triples of overhang triangles (>45 deg) for 3D crimson visualization. */
  overhangPositions: number[];
  thinWallWarning: boolean;
  minDimensionMm: number;
  filamentMeters: number;
  estimatedPrintMinutes: number;
  estimatedCostBrl: number;
}

export interface CadEvalResult {
  ok: boolean;
  parts: CadMeshPart[];
  /** Só no modo visual. */
  shapes?: CadFeatureShape[];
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
  dfm?: CadDfmReport;
  error?: string;
}

export interface LaserSheet2D {
  name: string;
  sliceYMm: number;
  widthMm: number;
  heightMm: number;
  offsetXMm: number;
  offsetYMm: number;
  contours: Array<{ points: Array<[number, number]>; isHole: boolean }>;
}

export interface LaserExportResult {
  ok: boolean;
  mode: 'auto_sheets' | 'top_projection';
  kerfMm: number;
  sheets: LaserSheet2D[];
  totalWidthMm: number;
  totalHeightMm: number;
  dxfContent: string;
  svgContent: string;
  error?: string;
}

export interface CadPreset {
  id: string;
  name: string;
  description: string;
  visualDoc: CadVisualDoc;
  codeSource: string;
}
