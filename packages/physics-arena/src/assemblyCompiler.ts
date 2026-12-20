import type {
  ArenaScenarioId,
  BatteryPresetId,
  MotorPresetId,
  WheelTypeId,
} from './types.js';

/**
 * Structural input interfaces matching RobotAssemblyDocument & AssemblyAnalysisReport
 * without creating a circular workspace dependency on @lacor/cad-kernel.
 */
export interface AssemblyCompilePart {
  id: string;
  name: string;
  sourceKind: 'cad_preset' | 'cad_active' | 'catalog' | 'wheel' | 'propeller';
  refId: string;
  positionMm: [number, number, number];
  rotationDeg: [number, number, number];
  massGrams: number;
  dimensionsMm: [number, number, number];
  colorHex?: string;
  thrustGrams?: number;
  spinDirection?: 'CW' | 'CCW';
}

export interface AssemblyCompileDoc {
  id: string;
  name: string;
  gaugeId: 'none' | 'mini_sumo_500g' | 'line_follower_pro' | 'drone_250mm';
  parts: AssemblyCompilePart[];
}

export interface AssemblyCompileAnalysis {
  partCount: number;
  totalMassGrams: number;
  centerOfMassMm: [number, number, number];
  bboxMinMm: [number, number, number];
  bboxMaxMm: [number, number, number];
  bboxSizeMm: [number, number, number];
  droneTwr?: {
    totalThrustGrams: number;
    twr: number;
    torqueBalanced: boolean;
  } | null;
}

export interface CompiledArenaRobotSpec {
  assemblyId: string;
  assemblyName: string;
  partCount: number;
  totalMassGrams: number;
  /** [x, y, z] offset relative to horizontal bbox center; y is height above ground (mm) */
  comOffsetMm: [number, number, number];
  bboxSizeMm: [number, number, number];
  recommendedScenario: ArenaScenarioId;
  wheelType: WheelTypeId;
  wheelRadiusMm: number;
  trackWidthMm: number;
  batteryId: BatteryPresetId;
  motorId: MotorPresetId;
  hasIrBar: boolean;
  hasUltrasonic: boolean;
  hasSumoBlade: boolean;
  hasPropellers: boolean;
  totalThrustGrams: number;
  twr: number | null;
  cadPresetId: string | null;
  chassisColorHex: string | null;
  warnings: string[];
}

/**
 * Compiles a 3D Robot Assembly (masses, composite 3D CoM, bounding box, wheels,
 * motors, battery, sensors, CAD chassis & propellers) directly into a Rapier3D
 * Arena runtime specification — zero manual URDF/XML required.
 */
export function compileAssemblyForArena(
  doc: AssemblyCompileDoc,
  analysis: AssemblyCompileAnalysis,
): CompiledArenaRobotSpec {
  const warnings: string[] = [];

  const midX = (analysis.bboxMinMm[0] + analysis.bboxMaxMm[0]) / 2;
  const midZ = (analysis.bboxMinMm[2] + analysis.bboxMaxMm[2]) / 2;
  const comOffsetMm: [number, number, number] = [
    Number((analysis.centerOfMassMm[0] - midX).toFixed(1)),
    Number(analysis.centerOfMassMm[1].toFixed(1)),
    Number((analysis.centerOfMassMm[2] - midZ).toFixed(1)),
  ];

  const wheels = doc.parts.filter((p) => p.sourceKind === 'wheel');
  const propellers = doc.parts.filter(
    (p) => p.sourceKind === 'propeller' || (p.thrustGrams ?? 0) > 0,
  );
  const cadPresetPart = doc.parts.find((p) => p.sourceKind === 'cad_preset');
  const chassisPart =
    cadPresetPart ?? doc.parts.find((p) => p.sourceKind === 'cad_active') ?? null;

  let wheelType: WheelTypeId = 'slick';
  if (wheels.some((w) => w.refId.includes('mecanum'))) {
    wheelType = 'mecanum';
  } else if (wheels.some((w) => w.refId.includes('offroad'))) {
    wheelType = 'offroad';
  }

  let wheelRadiusMm = 16.5;
  let trackWidthMm = 108;
  if (wheels.length > 0) {
    const avgDiam =
      wheels.reduce((acc, w) => acc + Math.max(w.dimensionsMm[1], w.dimensionsMm[2]), 0) /
      wheels.length;
    wheelRadiusMm = Number(Math.max(10, avgDiam / 2).toFixed(1));
    if (wheels.length >= 2) {
      const xs = wheels.map((w) => w.positionMm[0]);
      const span = Math.max(...xs) - Math.min(...xs);
      if (span >= 30) {
        trackWidthMm = Number(span.toFixed(1));
      }
    }
  }

  const hasIrBar = doc.parts.some(
    (p) => p.refId === 'sensor.ir.line_5ch' || /ir|tcrt|linha/i.test(p.name),
  );
  const hasUltrasonic = doc.parts.some(
    (p) => p.refId === 'sensor.hcsr04' || /hc-?sr04|ultrass/i.test(p.name),
  );
  const hasSumoBlade =
    doc.gaugeId === 'mini_sumo_500g' ||
    cadPresetPart?.refId === 'cad-sumo-wedge-v2' ||
    cadPresetPart?.refId === 'cad-sumo-500g';

  let batteryId: BatteryPresetId = 'lipo_2s';
  if (doc.parts.some((p) => p.refId.includes('lipo3s'))) {
    batteryId = 'lipo_3s';
  } else if (doc.parts.some((p) => p.refId.includes('aa'))) {
    batteryId = 'aa_4x';
  }

  const motorId: MotorPresetId =
    doc.gaugeId === 'mini_sumo_500g' || wheelType === 'offroad'
      ? 'n20_200rpm'
      : wheelType === 'slick' || hasIrBar
        ? 'n20_600rpm'
        : 'tt_140rpm';

  let recommendedScenario: ArenaScenarioId = 'torque_ramp';
  if (doc.gaugeId === 'mini_sumo_500g') {
    recommendedScenario = 'sumo_push';
  } else if (doc.gaugeId === 'line_follower_pro' || hasIrBar) {
    recommendedScenario = 'line_follower';
  } else if (wheelType === 'mecanum') {
    recommendedScenario = 'ftc_modular';
  }

  const hasPropellers = propellers.length > 0;
  const totalThrustGrams =
    analysis.droneTwr?.totalThrustGrams ??
    propellers.reduce((acc, p) => acc + (p.thrustGrams ?? 75), 0);
  const twr = hasPropellers
    ? Number(
        (
          analysis.droneTwr?.twr ??
          totalThrustGrams / Math.max(1, analysis.totalMassGrams)
        ).toFixed(2),
      )
    : null;

  if (hasPropellers && wheels.length === 0) {
    warnings.push(
      'Montagem aérea sem rodas detectada: o teste em Arena 3D avalia massa/inércia e balanço em solo (modo dinâmico terrestre).',
    );
  }
  if (twr !== null && twr < 1.2) {
    warnings.push(`Relação empuxo/peso baixa (TWR ${twr.toFixed(2)}): drone pesado demais para decolagem segura.`);
  }
  if (Math.abs(comOffsetMm[2]) > 20) {
    warnings.push(
      `Centro de massa deslocado no eixo longitudinal (Z=${comOffsetMm[2]} mm): maior risco de empinar ou perder tração.`,
    );
  }
  if (analysis.totalMassGrams <= 0) {
    warnings.push('Massa total nula na montagem; usando massa mínima de segurança (50 g).');
  }

  return {
    assemblyId: doc.id,
    assemblyName: doc.name,
    partCount: analysis.partCount,
    totalMassGrams: Math.max(50, Number(analysis.totalMassGrams.toFixed(1))),
    comOffsetMm,
    bboxSizeMm: [
      Math.max(40, Number(analysis.bboxSizeMm[0].toFixed(1))),
      Math.max(16, Number(analysis.bboxSizeMm[1].toFixed(1))),
      Math.max(40, Number(analysis.bboxSizeMm[2].toFixed(1))),
    ],
    recommendedScenario,
    wheelType,
    wheelRadiusMm,
    trackWidthMm,
    batteryId,
    motorId,
    hasIrBar,
    hasUltrasonic,
    hasSumoBlade,
    hasPropellers,
    totalThrustGrams: Number(totalThrustGrams.toFixed(0)),
    twr,
    cadPresetId: cadPresetPart?.refId ?? null,
    chassisColorHex: chassisPart?.colorHex ?? null,
    warnings,
  };
}
