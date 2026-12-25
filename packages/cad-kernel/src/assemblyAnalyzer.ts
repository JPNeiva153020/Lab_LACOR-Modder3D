import type {
  AssemblyGaugeId,
  AssemblyJointKind,
  AssemblyPartNode,
  RobotAssemblyDocument,
} from '@lacor/schema';

export interface CompetitionGaugeSpec {
  id: AssemblyGaugeId;
  name: string;
  shortName: string;
  maxSizeMm: [number, number, number] | null; // [width, height, depth]
  maxMassGrams: number | null;
}

export const COMPETITION_GAUGES: Record<AssemblyGaugeId, CompetitionGaugeSpec> = {
  none: {
    id: 'none',
    name: 'Livre (Sem Gabarito)',
    shortName: 'Livre',
    maxSizeMm: null,
    maxMassGrams: null,
  },
  mini_sumo_500g: {
    id: 'mini_sumo_500g',
    name: 'RoboCore Mini-Sumô (100×100 mm · 500 g)',
    shortName: 'Mini-Sumô 500g',
    maxSizeMm: [100, 120, 100],
    maxMassGrams: 500,
  },
  line_follower_pro: {
    id: 'line_follower_pro',
    name: 'RoboCore Seguidor Pro (250×250×200 mm)',
    shortName: 'Seguidor Pro',
    maxSizeMm: [250, 200, 250],
    maxMassGrams: 1500,
  },
  drone_250mm: {
    id: 'drone_250mm',
    name: 'Mini-Drone DIY (≤ 250 mm · 350 g)',
    shortName: 'Mini-Drone 250mm',
    maxSizeMm: [250, 120, 250],
    maxMassGrams: 350,
  },
};

export interface AssemblyCollisionPair {
  partAId: string;
  partAName: string;
  partBId: string;
  partBName: string;
  overlapMm3: number;
}

export interface DroneTwrReport {
  totalThrustGrams: number;
  totalMassGrams: number;
  twr: number;
  cwCount: number;
  ccwCount: number;
  torqueBalanced: boolean;
  status: 'VOA_BEM' | 'NO_LIMITE' | 'PESADO_DEMAIS';
  advice: string;
}

export interface AssemblyAnalysisReport {
  partCount: number;
  mateCount: number;
  totalMassGrams: number;
  centerOfMassMm: [number, number, number];
  bboxMinMm: [number, number, number];
  bboxMaxMm: [number, number, number];
  bboxSizeMm: [number, number, number];
  gauge: CompetitionGaugeSpec;
  gaugeCheck: {
    passed: boolean;
    violations: string[];
  };
  droneTwr: DroneTwrReport | null;
  collisions: AssemblyCollisionPair[];
  jointCounts: Record<AssemblyJointKind, number>;
}

function getEffectiveDimensions(part: AssemblyPartNode): [number, number, number] {
  const [w, h, d] = part.dimensionsMm;
  const ry = Math.abs(Math.round(part.rotationDeg[1])) % 180;
  const rz = Math.abs(Math.round(part.rotationDeg[2])) % 180;
  let ew = w;
  let eh = h;
  let ed = d;
  if (rz >= 45 && rz <= 135) {
    const tmp = ew;
    ew = eh;
    eh = tmp;
  }
  if (ry >= 45 && ry <= 135) {
    const tmp = ew;
    ew = ed;
    ed = tmp;
  }
  return [ew, eh, ed];
}

export function getPartAabb(part: AssemblyPartNode): {
  min: [number, number, number];
  max: [number, number, number];
} {
  const [ew, eh, ed] = getEffectiveDimensions(part);
  const [px, py, pz] = part.positionMm;
  return {
    min: [px - ew / 2, py, pz - ed / 2],
    max: [px + ew / 2, py + eh, pz + ed / 2],
  };
}

export function analyzeRobotAssembly(doc: RobotAssemblyDocument): AssemblyAnalysisReport {
  const gauge = COMPETITION_GAUGES[doc.gaugeId] ?? COMPETITION_GAUGES.none;

  let totalMassGrams = 0;
  let comX = 0;
  let comY = 0;
  let comZ = 0;
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  let totalThrustGrams = 0;
  let cwCount = 0;
  let ccwCount = 0;
  let hasPropellers = false;

  const aabbs = new Map<string, ReturnType<typeof getPartAabb>>();

  for (const part of doc.parts) {
    const aabb = getPartAabb(part);
    aabbs.set(part.id, aabb);

    const cx = (aabb.min[0] + aabb.max[0]) / 2;
    const cy = (aabb.min[1] + aabb.max[1]) / 2;
    const cz = (aabb.min[2] + aabb.max[2]) / 2;

    totalMassGrams += part.massGrams;
    comX += part.massGrams * cx;
    comY += part.massGrams * cy;
    comZ += part.massGrams * cz;

    if (aabb.min[0] < minX) minX = aabb.min[0];
    if (aabb.min[1] < minY) minY = aabb.min[1];
    if (aabb.min[2] < minZ) minZ = aabb.min[2];
    if (aabb.max[0] > maxX) maxX = aabb.max[0];
    if (aabb.max[1] > maxY) maxY = aabb.max[1];
    if (aabb.max[2] > maxZ) maxZ = aabb.max[2];

    if (part.sourceKind === 'propeller' || (part.thrustGrams ?? 0) > 0) {
      hasPropellers = true;
      totalThrustGrams += part.thrustGrams ?? 75;
      if (part.spinDirection === 'CW') cwCount++;
      else if (part.spinDirection === 'CCW') ccwCount++;
    }
  }

  const bboxMinMm: [number, number, number] =
    doc.parts.length > 0 ? [Number(minX.toFixed(1)), Number(minY.toFixed(1)), Number(minZ.toFixed(1))] : [0, 0, 0];
  const bboxMaxMm: [number, number, number] =
    doc.parts.length > 0 ? [Number(maxX.toFixed(1)), Number(maxY.toFixed(1)), Number(maxZ.toFixed(1))] : [0, 0, 0];
  const bboxSizeMm: [number, number, number] =
    doc.parts.length > 0
      ? [
          Number((maxX - minX).toFixed(1)),
          Number((maxY - minY).toFixed(1)),
          Number((maxZ - minZ).toFixed(1)),
        ]
      : [0, 0, 0];

  const centerOfMassMm: [number, number, number] =
    totalMassGrams > 0
      ? [
          Number((comX / totalMassGrams).toFixed(1)),
          Number((comY / totalMassGrams).toFixed(1)),
          Number((comZ / totalMassGrams).toFixed(1)),
        ]
      : [0, 0, 0];

  // Competition Gauge Check
  const violations: string[] = [];
  if (gauge.maxSizeMm) {
    if (bboxSizeMm[0] > gauge.maxSizeMm[0] + 0.5) {
      violations.push(`Largura ${bboxSizeMm[0]} mm excede limite ${gauge.maxSizeMm[0]} mm`);
    }
    if (bboxSizeMm[1] > gauge.maxSizeMm[1] + 0.5) {
      violations.push(`Altura ${bboxSizeMm[1]} mm excede limite ${gauge.maxSizeMm[1]} mm`);
    }
    if (bboxSizeMm[2] > gauge.maxSizeMm[2] + 0.5) {
      violations.push(`Profundidade ${bboxSizeMm[2]} mm excede limite ${gauge.maxSizeMm[2]} mm`);
    }
  }
  if (gauge.maxMassGrams !== null && totalMassGrams > gauge.maxMassGrams + 0.1) {
    violations.push(`Massa ${totalMassGrams.toFixed(1)} g excede limite ${gauge.maxMassGrams} g`);
  }

  // Drone Thrust-to-Weight Ratio (TWR)
  let droneTwr: DroneTwrReport | null = null;
  if (hasPropellers) {
    const twr = totalMassGrams > 0 ? Number((totalThrustGrams / totalMassGrams).toFixed(2)) : 0;
    const torqueBalanced = cwCount === ccwCount && cwCount > 0;
    let status: DroneTwrReport['status'] = 'PESADO_DEMAIS';
    let advice = 'Reduza a massa (ex.: troque L298N por MOSFETs) ou aumente o empuxo para atingir TWR ≥ 1,3.';
    if (twr >= 1.5 && torqueBalanced) {
      status = 'VOA_BEM';
      advice = 'Relação empuxo/peso ideal para decolagem ágil e torque CW/CCW perfeitamente balanceado.';
    } else if (twr >= 1.15) {
      status = 'NO_LIMITE';
      advice = torqueBalanced
        ? 'Decola com pouca margem de manobra; recomenda-se TWR ≥ 1,5 para estabilidade contra vento.'
        : `Torque de guinada desbalanceado (${cwCount} CW vs ${ccwCount} CCW): equilibre pares opostos.`;
    } else if (!torqueBalanced) {
      advice = `Peso excessivo (TWR ${twr}) e hélices desbalanceadas (${cwCount} CW vs ${ccwCount} CCW).`;
    }
    droneTwr = {
      totalThrustGrams: Number(totalThrustGrams.toFixed(1)),
      totalMassGrams: Number(totalMassGrams.toFixed(1)),
      twr,
      cwCount,
      ccwCount,
      torqueBalanced,
      status,
      advice,
    };
  }

  // Static AABB Interference Detection (skip directly mated parent-child pairs)
  const matedPairs = new Set<string>();
  const jointCounts: Record<AssemblyJointKind, number> = {
    fixed: 0,
    revolute_motor: 0,
    revolute_servo: 0,
    thruster_prop: 0,
    caster: 0,
  };
  for (const mate of doc.mates) {
    jointCounts[mate.jointKind] = (jointCounts[mate.jointKind] ?? 0) + 1;
    matedPairs.add(`${mate.parentPartId}::${mate.childPartId}`);
    matedPairs.add(`${mate.childPartId}::${mate.parentPartId}`);
  }

  const collisions: AssemblyCollisionPair[] = [];
  const tol = 2.0; // 2 mm contact clearance tolerance
  for (let i = 0; i < doc.parts.length; i++) {
    for (let j = i + 1; j < doc.parts.length; j++) {
      const a = doc.parts[i];
      const b = doc.parts[j];
      if (matedPairs.has(`${a.id}::${b.id}`)) continue;
      const boxA = aabbs.get(a.id)!;
      const boxB = aabbs.get(b.id)!;
      const ox = Math.min(boxA.max[0], boxB.max[0]) - Math.max(boxA.min[0], boxB.min[0]) - tol;
      const oy = Math.min(boxA.max[1], boxB.max[1]) - Math.max(boxA.min[1], boxB.min[1]) - tol;
      const oz = Math.min(boxA.max[2], boxB.max[2]) - Math.max(boxA.min[2], boxB.min[2]) - tol;
      if (ox > 0 && oy > 0 && oz > 0) {
        collisions.push({
          partAId: a.id,
          partAName: a.name,
          partBId: b.id,
          partBName: b.name,
          overlapMm3: Number((ox * oy * oz).toFixed(1)),
        });
      }
    }
  }

  return {
    partCount: doc.parts.length,
    mateCount: doc.mates.length,
    totalMassGrams: Number(totalMassGrams.toFixed(1)),
    centerOfMassMm,
    bboxMinMm,
    bboxMaxMm,
    bboxSizeMm,
    gauge,
    gaugeCheck: {
      passed: violations.length === 0,
      violations,
    },
    droneTwr,
    collisions,
    jointCounts,
  };
}
