import { describe, expect, it } from 'vitest';
import {
  ArenaPhysicsEngine,
  BATTERY_PRESETS,
  CHASSIS_MATERIALS,
  computeBatteryVoltage,
  computeImpactStressPct,
} from '../index.js';

describe('@lacor/physics-arena (Rapier3D Apache-2.0)', () => {
  it('follows the competition track autonomously via 8-channel IR PID with live LEDs', async () => {
    const engine = new ArenaPhysicsEngine({
      scenario: 'line_follower',
      motorId: 'n20_600rpm',
      batteryId: 'lipo_2s',
      chassisMaterial: 'carbon_fiber',
      baseThrottlePct: 65,
      ambientLightNoisePct: 0,
    });
    await engine.init();

    let sawActiveLed = false;
    let totalDistMm = 0;
    let prevPos = engine.getTelemetry().posMm;
    for (let i = 0; i < 120; i++) {
      const t = engine.step(1 / 60);
      if (t.irBinary.some(Boolean)) sawActiveLed = true;
      totalDistMm += Math.hypot(t.posMm[0] - prevPos[0], t.posMm[2] - prevPos[2]);
      prevPos = t.posMm;
    }
    const end = engine.getTelemetry();
    engine.dispose();

    expect(sawActiveLed).toBe(true);
    expect(end.onLine).toBe(true);
    expect(totalDistMm).toBeGreaterThan(450);
    expect(end.speedMs).toBeGreaterThan(0.15);
  });

  it('demonstrates real torque & mass physics on a steep ramp (high-torque light vs heavy weak)', async () => {
    // Strong & light setup
    const strong = new ArenaPhysicsEngine({
      scenario: 'torque_ramp',
      motorId: 'n20_200rpm',
      batteryId: 'lipo_2s',
      chassisMaterial: 'carbon_fiber',
      extraPayloadGrams: 0,
      rampAngleDeg: 26,
      floorMaterial: 'high_grip_sandpaper',
      baseThrottlePct: 100,
    });
    await strong.init();
    for (let i = 0; i < 240; i++) strong.step(1 / 60);
    const strongHeight = strong.getTelemetry().rampHeightReachedMm;
    strong.dispose();

    // Weak & heavy setup
    const weak = new ArenaPhysicsEngine({
      scenario: 'torque_ramp',
      motorId: 'tt_140rpm',
      batteryId: 'aa_4x',
      chassisMaterial: 'aluminum_6061',
      extraPayloadGrams: 950,
      rampAngleDeg: 26,
      floorMaterial: 'mdf_matte',
      baseThrottlePct: 100,
    });
    await weak.init();
    for (let i = 0; i < 240; i++) weak.step(1 / 60);
    const weakHeight = weak.getTelemetry().rampHeightReachedMm;
    weak.dispose();

    expect(strongHeight).toBeGreaterThan(weakHeight + 80);
  });

  it('pushes a light 300g Sumo crate further than a heavy 1500g crate and flags fragile cardboard stress', async () => {
    const light = new ArenaPhysicsEngine({
      scenario: 'sumo_push',
      motorId: 'n20_200rpm',
      batteryId: 'lipo_2s',
      chassisMaterial: 'carbon_fiber',
      sumoBoxMassGrams: 300,
      floorMaterial: 'eva_foam',
      baseThrottlePct: 90,
    });
    await light.init();
    for (let i = 0; i < 150; i++) light.step(1 / 60);
    const lightDisp = light.getTelemetry().sumoBoxDisplacementMm;
    light.dispose();

    const heavy = new ArenaPhysicsEngine({
      scenario: 'sumo_push',
      motorId: 'tt_140rpm',
      batteryId: 'aa_4x',
      chassisMaterial: 'cardboard',
      chassisThicknessMm: 1.5,
      sumoBoxMassGrams: 1500,
      floorMaterial: 'eva_foam',
      baseThrottlePct: 90,
    });
    await heavy.init();
    for (let i = 0; i < 150; i++) heavy.step(1 / 60);
    const heavyDisp = heavy.getTelemetry().sumoBoxDisplacementMm;
    heavy.dispose();

    expect(lightDisp).toBeGreaterThan(heavyDisp);

    // Analytical stress comparison under equal 12 N collision force
    const carbonStress = computeImpactStressPct(12, CHASSIS_MATERIALS.carbon_fiber, 2.5);
    const cardboardStress = computeImpactStressPct(12, CHASSIS_MATERIALS.cardboard, 1.5);
    expect(carbonStress.status).toBe('OK');
    expect(cardboardStress.stressPct).toBeGreaterThan(carbonStress.stressPct * 10);
    expect(cardboardStress.status).toBe('RUPTURA');
  });

  it('computes realistic battery voltage sag under stall current', () => {
    const aaIdle = computeBatteryVoltage(BATTERY_PRESETS.aa_4x, 0.2);
    const aaStall = computeBatteryVoltage(BATTERY_PRESETS.aa_4x, 3.0);
    const lipoStall = computeBatteryVoltage(BATTERY_PRESETS.lipo_2s, 3.0);

    expect(aaStall.voltageV).toBeLessThan(aaIdle.voltageV - 1.5);
    expect(aaStall.sagPct).toBeGreaterThan(lipoStall.sagPct * 4);
  });
});
