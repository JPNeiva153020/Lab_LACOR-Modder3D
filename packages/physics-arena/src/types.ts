export type ArenaScenarioId = 'line_follower' | 'torque_ramp' | 'sumo_push' | 'ftc_modular';
export type LineTrackTemplateId = 'chicane_s' | 'oval_fast' | 'mnr_challenge' | 'obr_90' | 'obr_completa' | 'obr_verde' | 'obr_resgate' | 'custom';
export type WheelTypeId = 'slick' | 'offroad' | 'mecanum';
export type MotorPresetId = 'n20_600rpm' | 'n20_200rpm' | 'tt_140rpm';
export type BatteryPresetId = 'lipo_2s' | 'aa_4x' | 'lipo_3s';
export type ChassisMaterialId = 'carbon_fiber' | 'aluminum_6061' | 'petg' | 'pla' | 'cardboard';
export type FloorMaterialId = 'competition_gloss' | 'eva_foam' | 'mdf_matte' | 'high_grip_sandpaper';
export type ControlMode = 'auto' | 'manual' | 'firmware';
import type { ObrRun } from './trackTiles.js';
import type { CompiledArenaRobotSpec } from './assemblyCompiler.js';
import type { CustomTrack } from './lineTrack.js';
import type { RescueZone, VictimKind } from './rescueRoom.js';
import type { SumoRivalId } from './sumoRival.js';

export interface MotorPreset {
  id: MotorPresetId;
  name: string;
  shortName: string;
  nominalVoltageV: number;
  freeRpm: number;
  stallTorqueKgCm: number;
  stallCurrentA: number;
  noLoadCurrentA: number;
  massGrams: number;
  wheelRadiusMm: number;
}

export interface BatteryPreset {
  id: BatteryPresetId;
  name: string;
  shortName: string;
  nominalVoltageV: number;
  internalResistanceOhm: number;
  massGrams: number;
  maxDischargeA: number;
}

export interface ChassisMaterialPreset {
  id: ChassisMaterialId;
  name: string;
  densityGcm3: number;
  yieldStrengthMpa: number;
  colorHex: string;
  roughness: number;
  metalness: number;
  baseVolumeCm3At2mm: number;
}

export interface FloorMaterialPreset {
  id: FloorMaterialId;
  name: string;
  frictionMu: number;
  colorHex: string;
}

export const MOTOR_PRESETS: Record<MotorPresetId, MotorPreset> = {
  n20_600rpm: {
    id: 'n20_600rpm',
    name: 'N20 Micro Metal 600 RPM (Velocidade)',
    shortName: 'N20 600 RPM',
    nominalVoltageV: 6.0,
    freeRpm: 600,
    stallTorqueKgCm: 1.6,
    stallCurrentA: 1.6,
    noLoadCurrentA: 0.12,
    massGrams: 11,
    wheelRadiusMm: 16.5,
  },
  n20_200rpm: {
    id: 'n20_200rpm',
    name: 'N20 Micro Metal 200 RPM (Alto Torque)',
    shortName: 'N20 200 RPM',
    nominalVoltageV: 6.0,
    freeRpm: 200,
    stallTorqueKgCm: 4.5,
    stallCurrentA: 1.7,
    noLoadCurrentA: 0.1,
    massGrams: 12,
    wheelRadiusMm: 16.5,
  },
  tt_140rpm: {
    id: 'tt_140rpm',
    name: 'Motor DC TT Amarelo 1:48 (Didático)',
    shortName: 'Motor TT',
    nominalVoltageV: 6.0,
    freeRpm: 140,
    stallTorqueKgCm: 0.85,
    stallCurrentA: 0.8,
    noLoadCurrentA: 0.15,
    massGrams: 30,
    wheelRadiusMm: 18.0,
  },
};

export const BATTERY_PRESETS: Record<BatteryPresetId, BatteryPreset> = {
  lipo_2s: {
    id: 'lipo_2s',
    name: 'LiPo 2S 7,4V 850 mAh (Competição)',
    shortName: 'LiPo 2S (7,4V)',
    nominalVoltageV: 7.4,
    internalResistanceOhm: 0.08,
    massGrams: 46,
    maxDischargeA: 20,
  },
  aa_4x: {
    id: 'aa_4x',
    name: '4× Pilhas AA Alcalinas (6,0V)',
    shortName: '4×AA (6,0V)',
    nominalVoltageV: 6.0,
    internalResistanceOhm: 0.65,
    massGrams: 110,
    maxDischargeA: 3,
  },
  lipo_3s: {
    id: 'lipo_3s',
    name: 'LiPo 3S 11,1V 1000 mAh (Alta Potência)',
    shortName: 'LiPo 3S (11,1V)',
    nominalVoltageV: 11.1,
    internalResistanceOhm: 0.06,
    massGrams: 78,
    maxDischargeA: 25,
  },
};

export const CHASSIS_MATERIALS: Record<ChassisMaterialId, ChassisMaterialPreset> = {
  carbon_fiber: {
    id: 'carbon_fiber',
    name: 'Fibra de Carbono 3K',
    densityGcm3: 1.55,
    yieldStrengthMpa: 350,
    colorHex: '#1c2026',
    roughness: 0.28,
    metalness: 0.22,
    baseVolumeCm3At2mm: 24,
  },
  aluminum_6061: {
    id: 'aluminum_6061',
    name: 'Alumínio 6061-T6',
    densityGcm3: 2.7,
    yieldStrengthMpa: 240,
    colorHex: '#cbd5e1',
    roughness: 0.24,
    metalness: 0.86,
    baseVolumeCm3At2mm: 24,
  },
  petg: {
    id: 'petg',
    name: 'PETG Impresso 3D',
    densityGcm3: 1.27,
    yieldStrengthMpa: 50,
    colorHex: '#0284c7',
    roughness: 0.42,
    metalness: 0.05,
    baseVolumeCm3At2mm: 24,
  },
  pla: {
    id: 'pla',
    name: 'PLA Impresso 3D',
    densityGcm3: 1.24,
    yieldStrengthMpa: 42,
    colorHex: '#f97316',
    roughness: 0.48,
    metalness: 0.04,
    baseVolumeCm3At2mm: 24,
  },
  cardboard: {
    id: 'cardboard',
    name: 'Papelão / Protótipo Frágil',
    densityGcm3: 0.68,
    yieldStrengthMpa: 5.5,
    colorHex: '#b0895c',
    roughness: 0.88,
    metalness: 0.0,
    baseVolumeCm3At2mm: 24,
  },
};

export const FLOOR_MATERIALS: Record<FloorMaterialId, FloorMaterialPreset> = {
  competition_gloss: {
    id: 'competition_gloss',
    name: 'Pista Branca Competição (μ = 0,88)',
    frictionMu: 0.88,
    colorHex: '#f1f5f9',
  },
  eva_foam: {
    id: 'eva_foam',
    name: 'Tatame EVA FTC (μ = 0,95)',
    frictionMu: 0.95,
    colorHex: '#94a3b8',
  },
  mdf_matte: {
    id: 'mdf_matte',
    name: 'MDF Liso / Poeira (μ = 0,42)',
    frictionMu: 0.42,
    colorHex: '#cbd5e1',
  },
  high_grip_sandpaper: {
    id: 'high_grip_sandpaper',
    name: 'Lixa Alta Aderência (μ = 1,25)',
    frictionMu: 1.25,
    colorHex: '#334155',
  },
};

export interface RobotArenaConfig {
  scenario: ArenaScenarioId;
  motorId: MotorPresetId;
  batteryId: BatteryPresetId;
  chassisMaterial: ChassisMaterialId;
  chassisThicknessMm: number;
  extraPayloadGrams: number;
  floorMaterial: FloorMaterialId;
  rampAngleDeg: number;
  sumoBoxMassGrams: number;
  /** Quem está do outro lado do dojô: uma caixa ou um robô que reage. */
  sumoRival?: SumoRivalId;
  controlMode: ControlMode;
  pidKp: number;
  pidKi: number;
  pidKd: number;
  baseThrottlePct: number;
  ambientLightNoisePct: number;
  lineTrackTemplate?: LineTrackTemplateId;
  /** Pista desenhada pelo usuário; vale quando lineTrackTemplate é "custom". */
  customTrack?: CustomTrack | null;
  /** Sorteio das vítimas da Sala de Resgate. 0 é sempre a mesma posição de treino. */
  victimRound?: number;
  chassisColorOverride?: string | null;
  wheelType?: WheelTypeId;
  showIrBar?: boolean;
  showSumoBlade?: boolean;
  showUltrasonicSensor?: boolean;
  useCustomCadChassis?: boolean;
  customCadMassGrams?: number | null;
  compiledAssembly?: CompiledArenaRobotSpec | null;
  /** Motores e distância entre as rodas de um robô que não usa os motores da lista. */
  driveTrain?: { motor: Omit<MotorPreset, 'id'>; trackWidthMm: number } | null;
}

export const DEFAULT_ARENA_CONFIG: RobotArenaConfig = {
  scenario: 'line_follower',
  motorId: 'n20_600rpm',
  batteryId: 'lipo_2s',
  chassisMaterial: 'carbon_fiber',
  chassisThicknessMm: 2.5,
  extraPayloadGrams: 0,
  floorMaterial: 'competition_gloss',
  rampAngleDeg: 18,
  sumoBoxMassGrams: 450,
  sumoRival: 'box',
  controlMode: 'auto',
  pidKp: 0.28,
  pidKi: 0.01,
  pidKd: 0.14,
  baseThrottlePct: 68,
  ambientLightNoisePct: 4,
  lineTrackTemplate: 'chicane_s',
  customTrack: null,
  chassisColorOverride: null,
  wheelType: 'slick',
  showIrBar: true,
  showSumoBlade: false,
  showUltrasonicSensor: false,
  useCustomCadChassis: false,
  customCadMassGrams: null,
  compiledAssembly: null,
};

export interface ManualControlInput {
  forward: number; // -1..+1
  turn: number; // -1 (left) .. +1 (right)
  strafe?: number; // -1 (left) .. +1 (right) for FTC Mecanum holonomic drive
  fireBall?: boolean; // trigger ballistic ball launch in ftc_modular
}

export interface FirmwarePinBridgeInput {
  running: boolean;
  d5: boolean; // Forward / Motor A+
  d6: boolean; // Reverse / Motor A-
  d7: boolean; // Turn right
  d8: boolean; // Buzzer / FTC Launcher trigger (rising edge)
  /** Potência de cada roda (-1..1) resolvida pela fiação da ponte H. Sem ela valem D5, D6 e D7. */
  wheels?: { left: number; right: number };
  /** O hub regula a velocidade dos motores, como no EV3 e no SPIKE. */
  regulated?: boolean;
  /** A garra, a partir do ponto do chão embaixo do eixo. */
  gripper?: { aheadMm: number; heightMm: number; gapMm: number };
  servoAngleD9: number | null; // Maps 0..180 deg -> launcher elevation 25..65 deg
}

/** Quanto o piso reflete de vermelho, verde e azul, de 0 a 1. */
export type Rgb = [number, number, number];

/** O que o robô enxerga antes de cada passo de física. */
export interface FirmwareSensors {
  /** S1..S5 da barra, da esquerda para a direita: 0 = branco, 1 = preto. No sumô, o branco é a borda do dojô. */
  line: number[];
  distanceCm: number;
  /** Cor vista pelos sensores da esquerda e da direita. Só na pista de linha. */
  colors?: { left: Rgb; right: Rgb };
  /** Onde o robô está e para onde olha, para sensores em outras posições. */
  pose: { xMm: number; zMm: number; yawRad: number };
  /** Inclinação do robô: positivo com a frente para cima. */
  pitchDeg?: number;
  /** Vítimas da Sala de Resgate, para a câmera. */
  objects?: ArenaObject[];
  /** Largura do que está entre os dedos da garra; null quando não há nada. */
  betweenMm?: number | null;
  /** Muda a cada passo: serve de semente para o ruído. */
  seed: number;
}

/** Roda o código do aluno por dtSec com as leituras atuais e devolve os pinos. */
export type FirmwareStep = (sensors: FirmwareSensors, dtSec: number) => FirmwarePinBridgeInput;

/** Uma vítima da Sala de Resgate. */
export interface ArenaObject {
  id: number;
  kind: VictimKind;
  radiusMm: number;
  /** Centro, com o chão em y = 0. */
  posMm: [number, number, number];
  quat: [number, number, number, number];
  held: boolean;
  /** Área em que foi entregue. */
  rescued: RescueZone | null;
}

export interface FtcBallTelemetry {
  id: number;
  posMm: [number, number, number];
  scored: boolean;
}

export type StructuralStatus = 'OK' | 'ATENCAO' | 'RUPTURA';

export interface ArenaTelemetry {
  simTimeSec: number;
  posMm: [number, number, number];
  quat: [number, number, number, number];
  yawDeg: number;
  pitchDeg: number;
  speedMs: number;
  wheelAngularVelRadS: [number, number];
  motorTorqueKgCm: [number, number];
  totalCurrentA: number;
  batteryVoltageV: number;
  voltageSagPct: number;
  motorTempC: number;
  thermalOverload: boolean;
  wheelSlip: boolean;
  totalMassGrams: number;
  stressPct: number;
  structuralStatus: StructuralStatus;
  /** Potência aplicada em cada roda, de -1 a 1. */
  wheelThrottle: [number, number];
  /** S1..S5 da barra de linha: 0 = branco, 1 = preto. */
  lineBar: number[];
  irSensors: number[];
  irBinary: boolean[];
  lineError: number;
  onLine: boolean;
  lapCount: number;
  bestLapSec: number | null;
  /** Tempo de cada volta válida, na ordem. */
  lapTimesSec: number[];
  /** Tempo da volta em andamento. */
  lapTimeSec: number;
  /** Quanto da volta em andamento já foi percorrido, de 0 a 1. */
  lapProgress: number;
  /** Chegadas à largada sem passar por todos os trechos. */
  invalidLaps: number;
  sumoBoxPosMm: [number, number, number] | null;
  sumoBoxQuat: [number, number, number, number] | null;
  sumoBoxPushedOut: boolean;
  /** Quem caiu primeiro na luta contra outro robô. */
  sumoResult: 'won' | 'lost' | null;
  sumoBoxDisplacementMm: number;
  rampHeightReachedMm: number;
  rampClimbed: boolean;
  objects: ArenaObject[];
  /** Pontos da OBR, só nas pistas por ladrilhos. */
  obr: ObrRun | null;
  /** Inclinação de cada gangorra em radianos: 1 lado no chão, positivo do lado de onde o robô vem. */
  seesaws: number[];
  ftcBalls: FtcBallTelemetry[];
  ftcOpponentPosMm: [number, number, number] | null;
  ftcOpponentQuat: [number, number, number, number] | null;
  ftcScore: number;
  ftcBallsRemaining: number;
  launcherAngleDeg: number;
  partDetached: boolean;
  brokenPartPosMm: [number, number, number] | null;
  brokenPartQuat: [number, number, number, number] | null;
  frontObstacleDistCm: number;
  activeAssemblyName: string | null;
  assemblyComOffsetMm: [number, number, number] | null;
  statusMessage: string;
}
