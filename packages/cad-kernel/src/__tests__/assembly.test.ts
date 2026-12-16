import { describe, expect, it } from 'vitest';
import { RobotAssemblyDocumentSchema } from '@lacor/schema';
import {
  analyzeRobotAssembly,
  COMPETITION_GAUGES,
  getAssemblyPresetById,
  LACOR_ASSEMBLY_PRESETS,
} from '../index.js';

describe('Wave 3C — Robot Assembly Studio (analyzeRobotAssembly & presets)', () => {
  it('validates all 3 official LACOR assembly presets against RobotAssemblyDocumentSchema', () => {
    expect(LACOR_ASSEMBLY_PRESETS.length).toBe(3);
    for (const preset of LACOR_ASSEMBLY_PRESETS) {
      const parsed = RobotAssemblyDocumentSchema.parse(preset);
      expect(parsed.id).toBe(preset.id);
      expect(parsed.parts.length).toBeGreaterThanOrEqual(5);
      expect(parsed.mates.length).toBeGreaterThanOrEqual(4);
    }
  });

  it('analyzes Drone Quadricóptero DIY MDF: passes 250mm gauge, balanced 2 CW / 2 CCW, TWR >= 1.5, zero collisions', () => {
    const drone = getAssemblyPresetById('asm-drone-mdf-quad');
    expect(drone).toBeDefined();
    const report = analyzeRobotAssembly(drone!);

    expect(report.partCount).toBe(11);
    expect(report.mateCount).toBe(10);
    expect(report.gauge.id).toBe('drone_250mm');
    expect(report.gaugeCheck.passed).toBe(true);
    expect(report.gaugeCheck.violations).toEqual([]);
    expect(report.collisions).toEqual([]);

    expect(report.droneTwr).not.toBeNull();
    expect(report.droneTwr!.totalThrustGrams).toBe(300);
    expect(report.droneTwr!.twr).toBeGreaterThanOrEqual(1.5);
    expect(report.droneTwr!.cwCount).toBe(2);
    expect(report.droneTwr!.ccwCount).toBe(2);
    expect(report.droneTwr!.torqueBalanced).toBe(true);
    expect(report.droneTwr!.status).toBe('VOA_BEM');
    expect(report.jointCounts.thruster_prop).toBe(4);
  });

  it('analyzes Seguidor de Linha V2: passes Seguidor Pro gauge, zero collisions, 2 revolute motors', () => {
    const lf = getAssemblyPresetById('asm-line-follower-v2');
    expect(lf).toBeDefined();
    const report = analyzeRobotAssembly(lf!);

    expect(report.gauge.id).toBe('line_follower_pro');
    expect(report.gaugeCheck.passed).toBe(true);
    expect(report.gaugeCheck.violations).toEqual([]);
    expect(report.collisions).toEqual([]);
    expect(report.droneTwr).toBeNull();
    expect(report.jointCounts.revolute_motor).toBe(2);
  });

  it('analyzes Mini-Sumô 500g V2: fits inside 100×120×100 mm RoboCore gauge and <= 500 g with zero collisions', () => {
    const sumo = getAssemblyPresetById('asm-sumo-500g-v2');
    expect(sumo).toBeDefined();
    const report = analyzeRobotAssembly(sumo!);

    expect(report.gauge.id).toBe('mini_sumo_500g');
    expect(report.totalMassGrams).toBeLessThanOrEqual(COMPETITION_GAUGES.mini_sumo_500g.maxMassGrams!);
    expect(report.bboxSizeMm[0]).toBeLessThanOrEqual(100);
    expect(report.bboxSizeMm[2]).toBeLessThanOrEqual(100);
    expect(report.gaugeCheck.passed).toBe(true);
    expect(report.gaugeCheck.violations).toEqual([]);
    expect(report.collisions).toEqual([]);
  });

  it('flags gauge violations when adding an overweight or oversized part to Mini-Sumô 500g', () => {
    const sumo = structuredClone(getAssemblyPresetById('asm-sumo-500g-v2')!);
    sumo.parts.push({
      id: 'extra_ballast',
      name: 'Lastro Excedente',
      sourceKind: 'catalog',
      refId: 'power.battery.lipo2s',
      positionMm: [60, 10, 0],
      rotationDeg: [0, 0, 0],
      massGrams: 400,
      dimensionsMm: [40, 20, 40],
    });
    const report = analyzeRobotAssembly(sumo);
    expect(report.gaugeCheck.passed).toBe(false);
    expect(report.gaugeCheck.violations.length).toBeGreaterThanOrEqual(2);
  });

  it('detects static AABB collision between two unmated overlapping parts', () => {
    const lf = structuredClone(getAssemblyPresetById('asm-line-follower-v2')!);
    lf.parts.push({
      id: 'rogue_sensor',
      name: 'Módulo Colidindo com Uno',
      sourceKind: 'catalog',
      refId: 'sensor.ultrasonic.hcsr04',
      positionMm: [0, 14, 10],
      rotationDeg: [0, 0, 0],
      massGrams: 9,
      dimensionsMm: [45, 20, 15],
    });
    const report = analyzeRobotAssembly(lf);
    expect(report.collisions.length).toBeGreaterThanOrEqual(1);
    expect(report.collisions.some((c) => c.partAId === 'rogue_sensor' || c.partBId === 'rogue_sensor')).toBe(true);
  });
});
