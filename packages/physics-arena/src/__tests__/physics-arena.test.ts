import { describe, expect, it } from 'vitest';
import {
  ArenaPhysicsEngine,
  BATTERY_PRESETS,
  CHASSIS_MATERIALS,
  compileAssemblyForArena,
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

  it('supports FTC modular Mecanum strafe, 6 dynamic balls, opponent defender, and ballistic launch', async () => {
    const engine = new ArenaPhysicsEngine({
      scenario: 'ftc_modular',
      controlMode: 'manual',
      motorId: 'n20_200rpm',
      batteryId: 'lipo_2s',
      floorMaterial: 'eva_foam',
    });
    await engine.init();

    const startX = engine.getTelemetry().posMm[0];
    expect(engine.getTelemetry().ftcBalls).toHaveLength(6);
    expect(engine.getTelemetry().ftcOpponentPosMm).not.toBeNull();

    // Strafe right (+X) via Mecanum holonomic wheels
    for (let i = 0; i < 45; i++) {
      engine.step(1 / 60, { forward: 0, turn: 0, strafe: 1 });
    }
    expect(engine.getTelemetry().posMm[0]).toBeGreaterThan(startX + 120);

    // Fire a ballistic yellow ball and verify it climbs into the air (> 150 mm)
    const fired = engine.fireFtcBall();
    expect(fired).toBe(true);
    let maxBallY = 0;
    for (let i = 0; i < 35; i++) {
      const t = engine.step(1 / 60, { forward: 0, turn: 0, strafe: 0 });
      for (const b of t.ftcBalls) {
        if (b.posMm[1] > maxBallY) maxBallY = b.posMm[1];
      }
    }
    engine.dispose();
    expect(maxBallY).toBeGreaterThan(150);
  });

  it('drives the Rapier3D robot directly from real ATmega328P firmware pins (D5/D6/D9)', async () => {
    const engine = new ArenaPhysicsEngine({
      scenario: 'sumo_push',
      controlMode: 'firmware',
      motorId: 'n20_200rpm',
      batteryId: 'lipo_2s',
    });
    await engine.init();

    const z0 = engine.getTelemetry().posMm[2];
    for (let i = 0; i < 45; i++) {
      engine.step(1 / 60, undefined, () => ({
        running: true,
        d5: true,
        d6: false,
        d7: false,
        d8: false,
        servoAngleD9: 90,
      }));
    }
    const zAfterFwd = engine.getTelemetry().posMm[2];

    for (let i = 0; i < 60; i++) {
      engine.step(1 / 60, undefined, () => ({
        running: true,
        d5: false,
        d6: true,
        d7: false,
        d8: false,
        servoAngleD9: 135,
      }));
    }
    const zAfterRev = engine.getTelemetry().posMm[2];
    engine.dispose();

    // Forward moves toward -Z, reverse moves back toward +Z
    expect(zAfterFwd).toBeLessThan(z0 - 60);
    expect(zAfterRev).toBeGreaterThan(zAfterFwd + 40);
  });

  it('physically detaches the front bumper as a dynamic Rapier3D rigid body on cardboard RUPTURA', async () => {
    const engine = new ArenaPhysicsEngine({
      scenario: 'sumo_push',
      controlMode: 'auto',
      motorId: 'n20_200rpm',
      batteryId: 'lipo_3s',
      chassisMaterial: 'cardboard',
      chassisThicknessMm: 1.2,
      sumoBoxMassGrams: 1500,
      floorMaterial: 'high_grip_sandpaper',
      baseThrottlePct: 100,
    });
    await engine.init();

    let detached = false;
    for (let i = 0; i < 80; i++) {
      const t = engine.step(1 / 60);
      if (t.partDetached) {
        detached = true;
      }
    }
    const finalTel = engine.getTelemetry();
    engine.dispose();

    expect(detached).toBe(true);
    expect(finalTel.structuralStatus).toBe('RUPTURA');
    expect(finalTel.brokenPartPosMm).not.toBeNull();
  });

  it('uses exact custom CAD mass in totalMassGrams when useCustomCadChassis is enabled', async () => {
    const engine = new ArenaPhysicsEngine({
      scenario: 'line_follower',
      useCustomCadChassis: true,
      customCadMassGrams: 123.5,
      extraPayloadGrams: 0,
    });
    await engine.init();
    const t = engine.getTelemetry();
    engine.dispose();
    // 123.5 (CAD) + 22 (2x N20) + 46 (LiPo 2S) + 38 (electronics) = 229.5 g
    expect(t.totalMassGrams).toBeCloseTo(229.5, 1);
  });

  it('compiles Mini-Sumô, Seguidor de Linha and Drone assemblies into Arena specs (Wave 3D)', () => {
    const sumoSpec = compileAssemblyForArena(
      {
        id: 'asm-sumo-500g-v2',
        name: 'Robô Mini-Sumô 500g V2',
        gaugeId: 'mini_sumo_500g',
        parts: [
          { id: 'c', name: 'Chassi', sourceKind: 'cad_preset', refId: 'cad-sumo-wedge-v2', positionMm: [0, 4, 0], rotationDeg: [0, 0, 0], massGrams: 120, dimensionsMm: [98, 26, 98], colorHex: '#0ea5e9' },
          { id: 'u', name: 'HC-SR04', sourceKind: 'catalog', refId: 'sensor.hcsr04', positionMm: [0, 12, -32], rotationDeg: [0, 0, 0], massGrams: 9, dimensionsMm: [45, 20, 15] },
          { id: 'wl', name: 'Roda Esq', sourceKind: 'wheel', refId: 'wheel.offroad', positionMm: [-42, 0, 18], rotationDeg: [0, 0, 0], massGrams: 20, dimensionsMm: [16, 36, 36] },
          { id: 'wr', name: 'Roda Dir', sourceKind: 'wheel', refId: 'wheel.offroad', positionMm: [42, 0, 18], rotationDeg: [0, 0, 0], massGrams: 20, dimensionsMm: [16, 36, 36] },
        ],
      },
      {
        partCount: 4,
        totalMassGrams: 239,
        centerOfMassMm: [0, 19.4, 6.3],
        bboxMinMm: [-50, 0, -49],
        bboxMaxMm: [50, 44.5, 49],
        bboxSizeMm: [100, 44.5, 98],
        droneTwr: null,
      },
    );
    expect(sumoSpec.recommendedScenario).toBe('sumo_push');
    expect(sumoSpec.wheelType).toBe('offroad');
    expect(sumoSpec.hasUltrasonic).toBe(true);
    expect(sumoSpec.hasSumoBlade).toBe(true);
    expect(sumoSpec.totalMassGrams).toBe(239);
    expect(sumoSpec.cadPresetId).toBe('cad-sumo-wedge-v2');

    const lfSpec = compileAssemblyForArena(
      {
        id: 'asm-line-follower-v2',
        name: 'Seguidor V2',
        gaugeId: 'line_follower_pro',
        parts: [
          { id: 'ir', name: 'Barra IR', sourceKind: 'catalog', refId: 'sensor.ir.line_5ch', positionMm: [0, 5, -50], rotationDeg: [0, 0, 0], massGrams: 8, dimensionsMm: [65, 10, 18] },
          { id: 'wl', name: 'Slick L', sourceKind: 'wheel', refId: 'wheel.slick', positionMm: [-50, 0, 15], rotationDeg: [0, 0, 0], massGrams: 16, dimensionsMm: [16, 33, 33] },
        ],
      },
      {
        partCount: 2,
        totalMassGrams: 148,
        centerOfMassMm: [0, 14, 0],
        bboxMinMm: [-60, 0, -60],
        bboxMaxMm: [60, 35, 60],
        bboxSizeMm: [120, 35, 120],
        droneTwr: null,
      },
    );
    expect(lfSpec.recommendedScenario).toBe('line_follower');
    expect(lfSpec.wheelType).toBe('slick');
    expect(lfSpec.hasIrBar).toBe(true);

    const droneSpec = compileAssemblyForArena(
      {
        id: 'asm-drone-mdf-quad',
        name: 'Drone MDF',
        gaugeId: 'drone_250mm',
        parts: [
          { id: 'p1', name: 'Hélice 1', sourceKind: 'propeller', refId: 'prop.2blade.cw', positionMm: [-96, 30, -40], rotationDeg: [0, 0, 0], massGrams: 2.5, dimensionsMm: [52, 6, 12], thrustGrams: 75, spinDirection: 'CW' },
        ],
      },
      {
        partCount: 1,
        totalMassGrams: 178.7,
        centerOfMassMm: [0, 18.9, 0],
        bboxMinMm: [-115, 0, -66],
        bboxMaxMm: [115, 37.3, 66],
        bboxSizeMm: [231, 37.3, 132],
        droneTwr: { totalThrustGrams: 300, twr: 1.68, torqueBalanced: true },
      },
    );
    expect(droneSpec.hasPropellers).toBe(true);
    expect(droneSpec.twr).toBe(1.68);
    expect(droneSpec.warnings.some((w) => /sem rodas/i.test(w))).toBe(true);
  });

  it('runs Rapier3D physics using exact compiledAssembly mass, CoM offset and metadata without NaN', async () => {
    const compiled = compileAssemblyForArena(
      {
        id: 'asm-sumo-test',
        name: 'Mini-Sumô Compilado',
        gaugeId: 'mini_sumo_500g',
        parts: [
          { id: 'c', name: 'Chassi', sourceKind: 'cad_preset', refId: 'cad-sumo-wedge-v2', positionMm: [0, 4, 0], rotationDeg: [0, 0, 0], massGrams: 120, dimensionsMm: [98, 26, 98] },
        ],
      },
      {
        partCount: 6,
        totalMassGrams: 239,
        centerOfMassMm: [0, 19.4, 6.3],
        bboxMinMm: [-50, 0, -49],
        bboxMaxMm: [50, 44.5, 49],
        bboxSizeMm: [100, 44.5, 98],
        droneTwr: null,
      },
    );
    const engine = new ArenaPhysicsEngine({
      scenario: compiled.recommendedScenario,
      wheelType: compiled.wheelType,
      motorId: compiled.motorId,
      batteryId: compiled.batteryId,
      compiledAssembly: compiled,
      extraPayloadGrams: 0,
    });
    await engine.init();
    for (let i = 0; i < 60; i++) {
      engine.step(1 / 60);
    }
    const t = engine.getTelemetry();
    engine.dispose();

    expect(t.totalMassGrams).toBeCloseTo(239, 1);
    expect(t.activeAssemblyName).toBe('Mini-Sumô Compilado');
    expect(t.assemblyComOffsetMm).toEqual([0, 19.4, 6.3]);
    expect(Number.isFinite(t.posMm[0])).toBe(true);
    expect(Number.isFinite(t.posMm[2])).toBe(true);
  });
});
