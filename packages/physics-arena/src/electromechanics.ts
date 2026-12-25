import {
  BATTERY_PRESETS,
  CHASSIS_MATERIALS,
  MOTOR_PRESETS,
  type BatteryPreset,
  type ChassisMaterialPreset,
  type MotorPreset,
  type RobotArenaConfig,
  type StructuralStatus,
} from './types.js';

const ELECTRONICS_BASE_GRAMS = 38; // MCU PCB + 8-IR bar + brass standoffs + harness + tires

export function computeRobotMassGrams(cfg: RobotArenaConfig): number {
  if (cfg.compiledAssembly && cfg.compiledAssembly.totalMassGrams > 0) {
    return Number((cfg.compiledAssembly.totalMassGrams + Math.max(0, cfg.extraPayloadGrams)).toFixed(1));
  }
  const mat = CHASSIS_MATERIALS[cfg.chassisMaterial];
  const motor = MOTOR_PRESETS[cfg.motorId];
  const battery = BATTERY_PRESETS[cfg.batteryId];
  const thicknessScale = Math.max(0.5, cfg.chassisThicknessMm / 2.0);
  const chassisGrams =
    cfg.useCustomCadChassis && cfg.customCadMassGrams && cfg.customCadMassGrams > 0
      ? cfg.customCadMassGrams
      : mat.baseVolumeCm3At2mm * thicknessScale * mat.densityGcm3;
  const total =
    chassisGrams +
    motor.massGrams * 2 +
    battery.massGrams +
    ELECTRONICS_BASE_GRAMS +
    (cfg.showSumoBlade ? 22 : 0) +
    (cfg.showUltrasonicSensor ? 9 : 0) +
    Math.max(0, cfg.extraPayloadGrams);
  return Number(total.toFixed(1));
}

export function computeBatteryVoltage(battery: BatteryPreset, totalCurrentA: number): {
  voltageV: number;
  sagPct: number;
} {
  const drop = Math.max(0, totalCurrentA) * battery.internalResistanceOhm;
  const voltageV = Math.max(2.5, battery.nominalVoltageV - drop);
  const sagPct = Math.min(100, Math.max(0, (drop / battery.nominalVoltageV) * 100));
  return {
    voltageV: Number(voltageV.toFixed(2)),
    sagPct: Number(sagPct.toFixed(1)),
  };
}

export interface MotorStepResult {
  torqueKgCm: number;
  currentA: number;
  driveForceN: number;
  slipping: boolean;
}

/**
 * Linear DC motor electromechanical curve:
 * tau(omega) = tau_stall * (V / V_nom) * clamp(throttle - omega / omega_free, -1.5, 1.5)
 */
export function computeMotorOutput(
  motor: Omit<MotorPreset, 'id'>,
  throttle: number,
  wheelOmegaRadS: number,
  supplyVoltageV: number,
  wheelNormalForceN: number,
  frictionMu: number,
): MotorStepResult {
  const clampedThrottle = Math.max(-1, Math.min(1, throttle));
  const vRatio = Math.max(0.2, supplyVoltageV / motor.nominalVoltageV);
  const omegaFreeRadS = ((motor.freeRpm * 2 * Math.PI) / 60) * vRatio;
  const stallTorqueV = motor.stallTorqueKgCm * vRatio;

  let torqueKgCm = 0;
  if (Math.abs(clampedThrottle) > 0.01) {
    const loadFactor = clampedThrottle - wheelOmegaRadS / Math.max(1e-3, omegaFreeRadS);
    torqueKgCm = stallTorqueV * Math.max(-1.25, Math.min(1.25, loadFactor));
  } else {
    // Passive motor back-EMF braking drag
    torqueKgCm = -wheelOmegaRadS * 0.012;
  }

  const torqueRatio = Math.min(1.3, Math.abs(torqueKgCm) / Math.max(0.05, stallTorqueV));
  const currentA =
    Math.abs(clampedThrottle) > 0.01
      ? motor.noLoadCurrentA + (motor.stallCurrentA * vRatio - motor.noLoadCurrentA) * torqueRatio
      : 0.02;

  // Convert kgf·cm -> N·m (1 kgf·cm = 0.0980665 N·m), then F = tau / r
  const torqueNm = torqueKgCm * 0.0980665;
  const wheelRadiusM = motor.wheelRadiusMm / 1000;
  const rawForceN = torqueNm / wheelRadiusM;

  // Tire traction limit F_max = mu * N_wheel
  const maxTractionN = Math.max(0.05, frictionMu * Math.max(0, wheelNormalForceN));
  const slipping = Math.abs(rawForceN) > maxTractionN;
  const driveForceN = Math.max(-maxTractionN, Math.min(maxTractionN, rawForceN));

  return {
    torqueKgCm: Number(torqueKgCm.toFixed(2)),
    currentA: Number(currentA.toFixed(2)),
    driveForceN,
    slipping,
  };
}

/**
 * Analytical cantilever bending stress proxy during impact or heavy pushing:
 * sigma_est = (6 * F_peak * L) / (b * t^2) compared against material yield strength.
 */
export function computeImpactStressPct(
  impactForceN: number,
  material: ChassisMaterialPreset,
  thicknessMm: number,
): { stressPct: number; status: StructuralStatus } {
  const tMm = Math.max(0.8, thicknessMm);
  const leverArmMm = 48; // nose-to-axle cantilever span
  const effectiveWidthMm = 28; // narrow waist width of chassis
  // Bending stress in MPa (N / mm^2 = MPa)
  const bendingMpa = (6 * Math.max(0, impactForceN) * leverArmMm) / (effectiveWidthMm * tMm * tMm);
  const stressPct = Math.min(150, Number(((bendingMpa / material.yieldStrengthMpa) * 100).toFixed(1)));
  const status: StructuralStatus =
    stressPct >= 95 ? 'RUPTURA' : stressPct >= 55 ? 'ATENCAO' : 'OK';
  return { stressPct, status };
}
