import { SUMO_RIVALS } from './sumoRival.js';
import { LINE_TRACK_TEMPLATES, decodeTrack, encodeTrack } from './lineTrack.js';
import {
  BATTERY_PRESETS,
  CHASSIS_MATERIALS,
  DEFAULT_ARENA_CONFIG,
  FLOOR_MATERIALS,
  MOTOR_PRESETS,
  type RobotArenaConfig,
} from './types.js';

const ENUMS: Partial<Record<keyof RobotArenaConfig, readonly string[]>> = {
  scenario: ['line_follower', 'torque_ramp', 'sumo_push', 'ftc_modular'],
  motorId: Object.keys(MOTOR_PRESETS),
  batteryId: Object.keys(BATTERY_PRESETS),
  chassisMaterial: Object.keys(CHASSIS_MATERIALS),
  floorMaterial: Object.keys(FLOOR_MATERIALS),
  controlMode: ['auto', 'manual', 'firmware'],
  lineTrackTemplate: [...Object.keys(LINE_TRACK_TEMPLATES), 'custom'],
  sumoRival: Object.keys(SUMO_RIVALS),
  wheelType: ['slick', 'offroad', 'mecanum'],
};

const RANGES: Partial<Record<keyof RobotArenaConfig, readonly [number, number]>> = {
  chassisThicknessMm: [0.5, 20],
  extraPayloadGrams: [0, 5000],
  rampAngleDeg: [0, 60],
  sumoBoxMassGrams: [10, 10000],
  pidKp: [0, 20],
  pidKi: [0, 20],
  pidKd: [0, 20],
  baseThrottlePct: [0, 100],
  ambientLightNoisePct: [0, 100],
};

const FLAGS = ['showIrBar', 'showSumoBlade', 'showUltrasonicSensor'] as const;

/**
 * Converte ajustes vindos de um arquivo em uma configuração segura para o motor físico:
 * ids desconhecidos e números fora da faixa voltam ao padrão, evitando NaN no Rapier.
 * Chassi CAD e montagem compilada dependem de malhas em memória e nunca são restaurados.
 */
export function sanitizeArenaConfig(raw: Record<string, unknown>): RobotArenaConfig {
  const next: Record<string, unknown> = { ...DEFAULT_ARENA_CONFIG };
  for (const [key, allowed] of Object.entries(ENUMS)) {
    const value = raw[key];
    if (typeof value === 'string' && allowed.includes(value)) next[key] = value;
  }
  for (const [key, [min, max]] of Object.entries(RANGES)) {
    const value = raw[key];
    if (typeof value === 'number' && value >= min && value <= max) next[key] = value;
  }
  for (const key of FLAGS) {
    if (typeof raw[key] === 'boolean') next[key] = raw[key];
  }
  if (typeof raw.customTrack === 'string') next.customTrack = decodeTrack(raw.customTrack);
  const color = raw.chassisColorOverride;
  if (typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color)) next.chassisColorOverride = color;
  if (next.lineTrackTemplate === 'custom' && !next.customTrack) {
    next.lineTrackTemplate = DEFAULT_ARENA_CONFIG.lineTrackTemplate;
  }
  return next as unknown as RobotArenaConfig;
}

/** Só valores simples vão para o arquivo; malhas e montagens compiladas ficam de fora. */
export function serializeArenaConfig(
  config: RobotArenaConfig,
): Record<string, string | number | boolean | null> {
  const out: Record<string, string | number | boolean | null> = {};
  for (const key of [...Object.keys(ENUMS), ...Object.keys(RANGES), ...FLAGS]) {
    const value = config[key as keyof RobotArenaConfig];
    if (['string', 'number', 'boolean'].includes(typeof value)) {
      out[key] = value as string | number | boolean;
    }
  }
  out.customTrack = config.customTrack ? encodeTrack(config.customTrack) : null;
  out.chassisColorOverride = config.chassisColorOverride ?? null;
  return out;
}
