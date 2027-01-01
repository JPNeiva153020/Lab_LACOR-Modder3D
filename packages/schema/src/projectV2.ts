import { z } from 'zod';
import {
  AssemblyGaugeIdSchema,
  AssemblyMateSchema,
  AssemblyPartNodeSchema,
  CircuitPartInstanceSchema,
  ComponentManifestSchema,
  PhysicalSpecSchema,
  ProjectDocumentSchema,
  RobotAssemblyDocumentSchema,
  Vec2Schema,
  Vec3Schema,
  WireSchema,
  type ProjectDocument,
  type RobotAssemblyDocument,
} from './core.js';

/**
 * Teto do arquivo aceito na importação. O alvo do masterplan é 10 MB, mas até os binários
 * irem para armazenamento por hash (Onda 6) um STL importado fica embutido no JSON; um teto
 * menor impediria o usuário de reabrir o próprio arquivo exportado.
 */
export const MAX_PROJECT_JSON_CHARS = 64 * 1024 * 1024;
export const MAX_PROJECT_PARTS = 1000;
export const MAX_PROJECT_WIRES = 5000;
export const MAX_CAD_FEATURES = 5000;

export const ProjectCategorySchema = z.enum([
  'blank',
  'training',
  'iot',
  'line_follower',
  'sumo',
  'drone',
  'robot',
  'other',
]);

export const CadFeatureSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  kind: z.enum(['box', 'cylinder', 'sphere', 'ramp', 'mount_cutout', 'sketch', 'stl_import']),
  enabled: z.boolean(),
  op: z.enum(['add', 'subtract', 'intersect']),
  positionMm: Vec3Schema,
  rotationDeg: Vec3Schema,
  mirrorAxis: z.enum(['none', 'x', 'z']).optional(),
  pattern: z
    .object({
      kind: z.enum(['none', 'linear', 'circular']),
      count: z.number(),
      stepMm: z.number().optional(),
      radiusMm: z.number().optional(),
    })
    .optional(),
  params: z.object({
    width: z.number().optional(),
    height: z.number().optional(),
    depth: z.number().optional(),
    radius: z.number().optional(),
    segments: z.number().optional(),
    componentId: z.string().optional(),
    toleranceMm: z.number().optional(),
    includeHoles: z.boolean().optional(),
    holesOnly: z.boolean().optional(),
    cutHeightMm: z.number().optional(),
    points2d: z.array(Vec2Schema).optional(),
    fillet2dMm: z.number().optional(),
    scaleTop: z.number().optional(),
    twistDeg: z.number().optional(),
    stlPositions: z.array(z.number()).optional(),
    stlIndices: z.array(z.number()).optional(),
  }),
});

export const CadDocumentV2Schema = z.object({
  id: z.string().min(1),
  name: z.string(),
  description: z.string().default(''),
  mode: z.enum(['visual', 'code']).default('visual'),
  materialId: z.enum(['pla', 'petg', 'abs', 'acrylic', 'mdf', 'aluminum', 'steel']),
  wallMm: z.number(),
  infillPct: z.number(),
  previewComponentId: z.string().optional(),
  previewOffsetMm: Vec3Schema.optional(),
  slice: z.object({
    enabled: z.boolean(),
    axis: z.enum(['x', 'y', 'z']),
    offsetMm: z.number(),
    explodeMm: z.number(),
  }),
  features: z.array(CadFeatureSchema).max(MAX_CAD_FEATURES),
  codeSource: z.string().default(''),
  paramOverrides: z.record(z.string(), z.number()).default({}),
});

export const WorkbenchPose3DSchema = z.object({
  positionMm: Vec3Schema,
  rotationDeg: Vec3Schema,
});

export const FirmwareSlotSchema = z.object({
  firmwareId: z.string(),
  code: z.string(),
  /** Blocos do Blockly em JSON, para voltar a eles depois. */
  blocks: z.string().max(1_000_000).optional(),
  /** Programa em Python; code é a tradução dele para C++. */
  python: z.string().max(50_000).optional(),
  /** Editor em que o código foi escrito. Sem isto, C++. */
  language: z.enum(['cpp', 'blocks', 'python']).optional(),
});
export type FirmwareLanguage = NonNullable<z.infer<typeof FirmwareSlotSchema>['language']>;

export const ElectronicsSectionSchema = z.object({
  parts: z.array(CircuitPartInstanceSchema).max(MAX_PROJECT_PARTS),
  wires: z.array(WireSchema).max(MAX_PROJECT_WIRES),
  firmwaresByMcuId: z.record(z.string(), FirmwareSlotSchema).default({}),
  activeMcuPartId: z.string().nullable().default(null),
});

export const CadSectionSchema = z.object({
  documents: z.array(CadDocumentV2Schema).default([]),
  activeDocumentId: z.string().nullable().default(null),
  workbenchPoses3D: z.record(z.string(), WorkbenchPose3DSchema).default({}),
});

export const AssemblySectionSchema = z.object({
  activeAssemblyId: z.string().nullable().default(null),
  name: z.string().default(''),
  description: z.string().default(''),
  gaugeId: AssemblyGaugeIdSchema.default('none'),
  parts: z.array(AssemblyPartNodeSchema).max(MAX_PROJECT_PARTS).default([]),
  mates: z.array(AssemblyMateSchema).default([]),
});

export const MAX_SAVED_LAPS = 100;
export const MAX_CODE_VERSIONS = 20;

export const SavedLapSchema = z.object({
  /** Pista em que a volta foi feita: tempos de pistas diferentes não se comparam. */
  track: z.string().max(2000),
  attempt: z.number().int().positive(),
  lap: z.number().int().positive(),
  driver: z.enum(['auto', 'manual', 'firmware']),
  timeSec: z.number().positive(),
  rmsError: z.number().nonnegative(),
  offLinePct: z.number(),
  topSpeedMs: z.number(),
  /** [ponto da volta de 0 a 1, erro em relação ao centro da linha] */
  samples: z.array(z.tuple([z.number(), z.number()])).max(100),
  /** Versão do código que dirigiu. */
  version: z.number().int().positive().optional(),
});

export const CodeVersionSchema = z.object({
  number: z.number().int().positive(),
  savedAt: z.string(),
  code: z.string().max(200_000),
});

export const ArenaSectionSchema = z.object({
  activeArenaId: z.string().nullable().default(null),
  /** Ajustes da Arena; o estúdio valida cada id contra os catálogos do motor físico. */
  config: z
    .record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()]))
    .default({}),
  laps: z.array(SavedLapSchema).max(MAX_SAVED_LAPS).default([]),
  codeVersions: z.array(CodeVersionSchema).max(MAX_CODE_VERSIONS).default([]),
});

export const LEGO_HUBS = ['spike', 'ev3'] as const;
export const LEGO_PORTS = ['A', 'B', 'C', 'D', 'E', 'F', 'S1', 'S2', 'S3', 'S4'] as const;
export const LEGO_DEVICES = [
  'motor_left',
  'motor_right',
  'motor_tool',
  'motor_claw',
  'color_center',
  'color_left',
  'color_right',
  'distance',
  'touch',
  'gyro',
  'board',
] as const;
/** Câmeras que a equipe pode usar; o tamanho, o peso e a velocidade de cada uma ficam no estúdio. */
export const LEGO_CAMERAS = ['openmv', 'huskylens', 'pizero', 'esp32cam'] as const;
/** Placa de eletrônica ligada a uma porta do hub, e o que ela lê. */
export const LEGO_BOARDS = ['nano', 'pico', 'esp32', 'pizero'] as const;
export const LEGO_BOARD_MODULES = ['line8', 'tof_left', 'tof_right', 'tilt'] as const;

/** Cores de viga e de roda. O desenho de cada uma fica no estúdio. */
export const LEGO_COLORS = ['azure', 'yellow', 'red', 'orange', 'green', 'blue', 'purple', 'white', 'gray', 'black'] as const;

export const LEGO_WHEELS = ['w43', 'w56', 'w69', 'w88'] as const;

/** Peças soltas que a equipe põe onde quiser. O tamanho e o peso de cada uma ficam no estúdio. */
export const LEGO_PIECES = [
  'beam3', 'beam5', 'beam7', 'beam9', 'beam11', 'beam13', 'beam15', 'axle8', 'panel', 'weight50', 'caster', 'axle4', 'axle12', 'beamL', 'beamT', 'frame7', 'frame11', 'gear24', 'gear40', 'pulley', 'panel7', 'weight100',
  'beam2', 'thin2', 'thin3', 'thin4', 'thin5', 'thin7', 'beamL24', 'thinL', 'bent44', 'bent46', 'bent37', 'bentDouble', 'beamH', 'frame711',
  'frame1115', 'cube3', 'panel11', 'plate1119', 'curved37', 'curved311', 'pin2', 'pin3', 'cross2', 'cross3', 'cross4', 'angle', 'bush', 'bushHalf',
  'joiner', 'axle2', 'axle3', 'axle5', 'axle6', 'axle7', 'axle9', 'axle10', 'axle11', 'axle4s', 'axle8s', 'gear8', 'gear12', 'gear16',
  'gear20', 'gear28', 'gear36', 'knob', 'worm', 'rack', 'turntable', 'tyre30', 'tyre43', 'tyre56', 'weight25', 'handle', 'shade', 'bumper',
  'shovel', 'finger', 'basket',
  'uno', 'nano', 'esp32', 'pico', 'pizero', 'pi5', 'protoboard', 'driver', 'regulator', 'lipo', 'servo', 'servoBig', 'sonar', 'tof', 'imu', 'oled',
  'switch', 'buzzer', 'acrylic', 'acrylicBig', 'mount3d', 'spacer',
  'thin6', 'beam2x', 'brick2', 'brick4', 'brick6', 'brick8', 'brick12', 'brick16', 'plate24', 'plate26', 'plate28', 'beamU', 'beamX', 'triangle',
  'elbow1', 'elbow2', 'elbow3', 'elbow4', 'elbow5', 'pinJoiner', 'pinFree', 'pinFree3', 'axlePin', 'axlePin3', 'pinStop', 'cross32', 'crossTwin', 'pinsH',
  'pinsL', 'universal', 'link9', 'link6', 'shock65', 'shock95', 'hubPlate5', 'hubPlate7', 'hubPlate9', 'hubPlate13', 'hubTray', 'towerSpike', 'towerEv3', 'axle3s', 'axle16',
  'gear12s', 'gear20s', 'gear16e', 'gear24c', 'gear24e', 'turntable60', 'rack4', 'rack13', 'differential', 'actuatorS', 'actuatorL', 'sprocket', 'track', 'pulley36',
  'omni48', 'omni58', 'tyre62', 'tyre82', 'weight200', 'weightBrick', 'intake', 'funnel', 'wedge', 'skid', 'sensorArm', 'pi4', 'jetson', 'coral',
  'picam', 'esp32s3', 'mega', 'teensy', 'tb6612', 'pca9685', 'tcs', 'mux', 'bluetooth', 'level', 'cells', 'powerbank', 'n20', 'gearmotor',
  'ledbar', 'fan', 'screen', 'mdf', 'aluPlate', 'aluL', 'mast', 'plate57', 'plate915', 'aluLong', 'camTilt', 'lipoBox', 'adaptUno', 'adaptPi', 'adaptServo', 'adaptMotor',
] as const;
/** Peças do robô que podem sair do lugar de fábrica. */
export const LEGO_SLOTS = ['hub', 'caster', 'color_center', 'color_left', 'color_right', 'distance', 'touch', 'gyro', 'hub2', 'board', 'camera', 'line8', 'tof_left', 'tof_right'] as const;
export const MAX_LEGO_EXTRAS = 150;

const Mm = z.number().min(-400).max(400);
const QuarterTurns = z.number().int().min(0).max(3);
export const LegoExtraSchema = z.object({
  piece: z.enum(LEGO_PIECES),
  /** Centro em mm: lado (direita positiva), altura do chão e profundidade (frente negativa). */
  at: z.tuple([Mm, Mm, Mm]),
  /** Quartos de volta em X, Y e Z. */
  turn: z.tuple([QuarterTurns, QuarterTurns, QuarterTurns]).optional(),
  color: z.enum(LEGO_COLORS).optional(),
});

/** Ajustes da montagem. O que falta usa o padrão do hub; o estúdio limita ao que as peças permitem. */
export const LegoBuildSchema = z.object({
  wheel: z.enum(LEGO_WHEELS).optional(),
  motor: z.enum(['medium', 'large']).optional(),
  axleTrackMm: z.number().min(60).max(300).optional(),
  colorAheadMm: z.number().min(20).max(200).optional(),
  colorHeightMm: z.number().min(1).max(60).optional(),
  colorSideMm: z.number().min(5).max(100).optional(),
  /** Peso do robô de verdade na balança. Vale no lugar da soma das peças. */
  weighedGrams: z.number().min(100).max(5000).optional(),
  frameColor: z.enum(LEGO_COLORS).optional(),
  accentColor: z.enum(LEGO_COLORS).optional(),
  wheelColor: z.enum(LEGO_COLORS).optional(),
  /** Quanto cada peça saiu do lugar, em mm. */
  moves: z.partialRecord(z.enum(LEGO_SLOTS), z.tuple([Mm, Mm, Mm])).optional(),
  extras: z.array(LegoExtraSchema).max(MAX_LEGO_EXTRAS).optional(),
  /** Sem as vigas de fábrica: a equipe monta a estrutura inteira. */
  bare: z.boolean().optional(),
});

/** Robô com hub EV3 ou SPIKE: o que está em cada porta e o programa. */
export const LegoSectionSchema = z.object({
  hub: z.enum(LEGO_HUBS),
  ports: z.partialRecord(z.enum(LEGO_PORTS), z.enum(LEGO_DEVICES)),
  /** Câmera presa na frente, para visão computacional. */
  camera: z
    .object({
      heightMm: z.number().min(40).max(300),
      tiltDeg: z.number().min(10).max(90),
      fovDeg: z.number().min(30).max(110),
      threshold: z.number().min(1).max(99),
      model: z.enum(LEGO_CAMERAS).optional(),
    })
    .nullable()
    .default(null),
  /** Segunda central do mesmo tipo, com portas e programa próprios. */
  second: z
    .object({
      ports: z.partialRecord(z.enum(LEGO_PORTS), z.enum(LEGO_DEVICES)),
      code: z.string().max(50_000),
    })
    .nullable()
    .optional(),
  /** Qual placa está na porta com a peça 'board'. */
  board: z
    .object({
      model: z.enum(LEGO_BOARDS),
      modules: z.array(z.enum(LEGO_BOARD_MODULES)).max(LEGO_BOARD_MODULES.length),
    })
    .optional(),
  build: LegoBuildSchema.optional(),
  /** Id de uma pista pronta ou uma pista desenhada em texto. */
  track: z.string().max(2000),
  mode: z.enum(['blocks', 'python']),
  code: z.string().max(50_000),
  blocks: z.string().max(1_000_000).optional(),
});

/** Robô guardado na conta. A pista vai junto, mas não é usada ao abrir em outro projeto. */
export const LegoRobotSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(60),
  lego: LegoSectionSchema,
});
export type LegoRobotDoc = z.infer<typeof LegoRobotSchema>;

/** Pontos do caminho guardados por segundo. O banco confere o tempo com este número. */
export const TRACE_HZ = 6;
const TraceRow = z.array(z.number().int().min(-20_000).max(20_000)).length(9);
/** Corrida mandada ao outro competidor: a montagem, sem o programa, e o caminho feito. */
export const RaceRunSchema = z.object({
  name: z.string().min(1).max(60),
  /** Tempo de quem completou a pista. */
  ms: z.number().int().min(3000).max(300_000).nullable(),
  /** Até onde chegou, em milésimos da pista. */
  progress: z.number().int().min(0).max(1000),
  look: LegoSectionSchema,
  /** x, y, z em mm; quatérnio em milésimos; graus do braço e da garra. */
  trace: z.array(TraceRow).min(1).max(1900),
});
export type RaceRun = z.infer<typeof RaceRunSchema>;

export const MAX_CUSTOM_PARTS = 200;

/** Peça cadastrada pela equipe. O prefixo no id impede um arquivo de trocar uma peça do catálogo. */
export const CustomPartSchema = ComponentManifestSchema.extend({
  id: z.string().regex(/^custom\.[a-z0-9-]{1,40}$/),
  name: z.string().min(1).max(80),
  shortName: z.string().min(1).max(18),
  description: z.string().max(300).default(''),
  category: z.enum(['base', 'sensor', 'actuator', 'indicator', 'passive']),
  physical: PhysicalSpecSchema.refine(
    ({ dimensionsMm: d }) => Math.max(d.width, d.depth, d.height) <= 1000,
    'Peça grande demais',
  ),
  pins: ComponentManifestSchema.shape.pins.max(40),
});
export type CustomPart = z.infer<typeof CustomPartSchema>;

export const ProjectMetadataSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().default(''),
  category: ProjectCategorySchema.default('other'),
  tags: z.array(z.string()).default([]),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
  appVersion: z.string().default('0.5.0'),
  /** Missão guiada que originou o projeto, para o painel de passos reabrir com ele. */
  missionId: z.string().optional(),
  /** Projeto de cenário: qual é, e o sensor e o lugar que a pessoa escolheu para cada função. */
  challenge: z
    .object({
      id: z.string().max(60),
      picks: z.array(z.object({ part: z.string().max(40), spot: z.string().max(40) })).max(8),
    })
    .optional(),
});

export const LacorProjectV2Schema = z.object({
  schemaVersion: z.literal('2.0'),
  projectId: z.string().min(1),
  metadata: ProjectMetadataSchema,
  electronics: ElectronicsSectionSchema,
  cad: CadSectionSchema,
  assembly: AssemblySectionSchema,
  arena: ArenaSectionSchema,
  /** Só existe em projetos que abriram a aba LEGO. */
  lego: LegoSectionSchema.nullable().default(null),
  /** Peças cadastradas que este projeto usa, para ele abrir em qualquer computador. */
  customParts: z.array(CustomPartSchema).max(MAX_CUSTOM_PARTS).default([]),
});

export type ProjectCategory = z.infer<typeof ProjectCategorySchema>;
export type CadDocumentV2 = z.infer<typeof CadDocumentV2Schema>;
export type ElectronicsSection = z.infer<typeof ElectronicsSectionSchema>;
export type CadSection = z.infer<typeof CadSectionSchema>;
export type AssemblySection = z.infer<typeof AssemblySectionSchema>;
export type SavedLap = z.infer<typeof SavedLapSchema>;
export type CodeVersion = z.infer<typeof CodeVersionSchema>;
export type LegoSection = z.infer<typeof LegoSectionSchema>;
export type LegoBuild = z.infer<typeof LegoBuildSchema>;
export type LegoColor = (typeof LEGO_COLORS)[number];
export type LegoDevice = (typeof LEGO_DEVICES)[number];
export type LegoPort = (typeof LEGO_PORTS)[number];
export type LegoCameraModel = (typeof LEGO_CAMERAS)[number];
export type LegoBoardModel = (typeof LEGO_BOARDS)[number];
export type LegoBoardModule = (typeof LEGO_BOARD_MODULES)[number];
export type LegoPiece = (typeof LEGO_PIECES)[number];
export type LegoSlot = (typeof LEGO_SLOTS)[number];
export type LegoExtra = z.infer<typeof LegoExtraSchema>;
export type ArenaSection = z.infer<typeof ArenaSectionSchema>;
export type LacorProjectV2 = z.infer<typeof LacorProjectV2Schema>;

export interface ProjectStamp {
  projectId: string;
  /** ISO 8601. Recebido de fora para a migração continuar pura e testável. */
  now: string;
}

export function createEmptyProjectV2(
  stamp: ProjectStamp,
  meta: { name: string; description?: string; category?: ProjectCategory },
): LacorProjectV2 {
  return {
    schemaVersion: '2.0',
    projectId: stamp.projectId,
    metadata: {
      name: meta.name,
      description: meta.description ?? '',
      category: meta.category ?? 'other',
      tags: [],
      createdAt: stamp.now,
      updatedAt: stamp.now,
      appVersion: '0.5.0',
    },
    electronics: { parts: [], wires: [], firmwaresByMcuId: {}, activeMcuPartId: null },
    cad: { documents: [], activeDocumentId: null, workbenchPoses3D: {} },
    assembly: {
      activeAssemblyId: null,
      name: '',
      description: '',
      gaugeId: 'none',
      parts: [],
      mates: [],
    },
    arena: { activeArenaId: null, config: {}, laps: [], codeVersions: [] },
    lego: null,
    customParts: [],
  };
}

/** Limita ao teto do schema: um v1 com nome longo não pode virar um v2 inválido. */
function safeName(name: string): string {
  return name.trim().slice(0, 120) || 'Projeto sem nome';
}

export function migrateCircuitV1ToV2(doc: ProjectDocument, stamp: ProjectStamp): LacorProjectV2 {
  const base = createEmptyProjectV2(stamp, {
    name: safeName(doc.name),
    description: doc.description,
  });
  return {
    ...base,
    electronics: { ...base.electronics, parts: doc.circuit.parts, wires: doc.circuit.wires },
  };
}

export function assemblyDocToSection(doc: RobotAssemblyDocument): AssemblySection {
  return {
    activeAssemblyId: doc.id,
    name: doc.name,
    description: doc.description,
    gaugeId: doc.gaugeId,
    parts: doc.parts,
    mates: doc.mates,
  };
}

export function migrateAssemblyV1ToV2(
  doc: RobotAssemblyDocument,
  stamp: ProjectStamp,
): LacorProjectV2 {
  return {
    ...createEmptyProjectV2(stamp, { name: safeName(doc.name), description: doc.description }),
    assembly: assemblyDocToSection(doc),
  };
}

export type ParsedProjectFile =
  | { ok: true; project: LacorProjectV2; migratedFrom: null | 'circuit-1.0' | 'assembly-1.0' }
  | { ok: false; error: string };

function describe(error: z.ZodError): string {
  const issue = error.issues[0];
  if (!issue) return 'conteúdo inválido';
  return `campo "${issue.path.join('.') || 'raiz'}": ${issue.message}`;
}

/** Lê qualquer arquivo já produzido pela plataforma e devolve sempre um projeto v2. */
export function parseProjectFile(text: string, stamp: ProjectStamp): ParsedProjectFile {
  if (text.length > MAX_PROJECT_JSON_CHARS) {
    return { ok: false, error: 'Arquivo grande demais (limite de 64 MB).' };
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'O arquivo não é um JSON válido.' };
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ok: false, error: 'O arquivo não é um projeto do Lab LACOR.' };
  }
  const probe = raw as Record<string, unknown>;

  if (probe.schemaVersion === '2.0') {
    const v2 = LacorProjectV2Schema.safeParse(raw);
    return v2.success
      ? { ok: true, project: v2.data, migratedFrom: null }
      : { ok: false, error: `Projeto v2 inválido: ${describe(v2.error)}` };
  }
  if (probe.schemaVersion !== undefined && probe.schemaVersion !== '1.0') {
    return {
      ok: false,
      error: `Versão de projeto não suportada: ${String(probe.schemaVersion)}. Atualize a plataforma.`,
    };
  }
  if ('circuit' in probe) {
    const v1 = ProjectDocumentSchema.safeParse(raw);
    return v1.success
      ? { ok: true, project: migrateCircuitV1ToV2(v1.data, stamp), migratedFrom: 'circuit-1.0' }
      : { ok: false, error: `Projeto v1 inválido: ${describe(v1.error)}` };
  }
  if (Array.isArray(probe.parts)) {
    const asm = RobotAssemblyDocumentSchema.safeParse(raw);
    return asm.success
      ? { ok: true, project: migrateAssemblyV1ToV2(asm.data, stamp), migratedFrom: 'assembly-1.0' }
      : { ok: false, error: `Montagem v1 inválida: ${describe(asm.error)}` };
  }
  return { ok: false, error: 'O arquivo não é um projeto do Lab LACOR.' };
}
