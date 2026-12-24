import type { LineTrackTemplateId } from './types.js';

export interface TrackPoint2D {
  x: number; // mm
  z: number; // mm
}

export const TRACK_BOARD_WIDTH_MM = 2200;
export const TRACK_BOARD_DEPTH_MM = 1500;
export const TRACK_LINE_WIDTH_MM = 24;

export const LINE_TRACK_TEMPLATES: Record<
  LineTrackTemplateId,
  { id: LineTrackTemplateId; name: string; controlPoints: TrackPoint2D[] }
> = {
  chicane_s: {
    id: 'chicane_s',
    name: 'Chicanes & S Técnico (Padrão)',
    controlPoints: [
      { x: -620, z: 240 },
      { x: -620, z: 0 },
      { x: -620, z: -260 },
      { x: -520, z: -490 },
      { x: -160, z: -530 },
      { x: 240, z: -500 },
      { x: 580, z: -420 },
      { x: 640, z: -180 },
      { x: 400, z: -40 },
      { x: 380, z: 140 },
      { x: 640, z: 280 },
      { x: 560, z: 480 },
      { x: 160, z: 530 },
      { x: -280, z: 520 },
      { x: -550, z: 450 },
    ],
  },
  oval_fast: {
    id: 'oval_fast',
    name: 'Oval Alta Velocidade (Treino PID)',
    controlPoints: [
      { x: -620, z: 260 },
      { x: -620, z: 0 },
      { x: -620, z: -260 },
      { x: -460, z: -510 },
      { x: 0, z: -540 },
      { x: 460, z: -510 },
      { x: 680, z: -260 },
      { x: 700, z: 0 },
      { x: 680, z: 260 },
      { x: 460, z: 510 },
      { x: 0, z: 540 },
      { x: -460, z: 510 },
    ],
  },
  mnr_challenge: {
    id: 'mnr_challenge',
    name: 'Desafio MNR (Curvas Fechadas)',
    controlPoints: [
      { x: -620, z: 240 },
      { x: -620, z: 0 },
      { x: -620, z: -260 },
      { x: -480, z: -500 },
      { x: -160, z: -440 },
      { x: 0, z: -180 },
      { x: 240, z: -480 },
      { x: 640, z: -440 },
      { x: 680, z: -80 },
      { x: 360, z: 60 },
      { x: 660, z: 320 },
      { x: 420, z: 530 },
      { x: -40, z: 360 },
      { x: -320, z: 530 },
      { x: -560, z: 440 },
    ],
  },
};

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

const cachedCenterlines = new Map<string, TrackPoint2D[]>();

export function getTrackCenterlinePoints(
  samplesPerSegment = 16,
  templateId: LineTrackTemplateId = 'chicane_s',
): TrackPoint2D[] {
  const key = `${templateId}_${samplesPerSegment}`;
  const cached = cachedCenterlines.get(key);
  if (cached) return cached;

  const ctrl = (LINE_TRACK_TEMPLATES[templateId] ?? LINE_TRACK_TEMPLATES.chicane_s).controlPoints;
  const pts: TrackPoint2D[] = [];
  const n = ctrl.length;
  for (let i = 0; i < n; i++) {
    const p0 = ctrl[(i - 1 + n) % n];
    const p1 = ctrl[i];
    const p2 = ctrl[(i + 1) % n];
    const p3 = ctrl[(i + 2) % n];
    for (let s = 0; s < samplesPerSegment; s++) {
      const t = s / samplesPerSegment;
      pts.push({
        x: catmullRom(p0.x, p1.x, p2.x, p3.x, t),
        z: catmullRom(p0.z, p1.z, p2.z, p3.z, t),
      });
    }
  }
  cachedCenterlines.set(key, pts);
  return pts;
}

export function getTrackStartPose(_templateId: LineTrackTemplateId = 'chicane_s'): {
  xMm: number;
  zMm: number;
  yawRad: number;
} {
  // All 3 templates share a clean left straight aligned along -Z at x = -620, z = +140
  return { xMm: -620, zMm: 140, yawRad: 0 };
}

function pointToSegmentDistSq(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) {
    const ex = px - ax;
    const ez = pz - az;
    return ex * ex + ez * ez;
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  const cx = ax + t * dx;
  const cz = az + t * dz;
  const ex = px - cx;
  const ez = pz - cz;
  return ex * ex + ez * ez;
}

export function sampleTrackReflectance(
  xMm: number,
  zMm: number,
  templateId: LineTrackTemplateId = 'chicane_s',
): { onBlack: number; distToLineMm: number } {
  const pts = getTrackCenterlinePoints(16, templateId);
  let minSq = Infinity;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const dSq = pointToSegmentDistSq(xMm, zMm, a.x, a.z, b.x, b.z);
    if (dSq < minSq) minSq = dSq;
  }
  const dist = Math.sqrt(minSq);
  const halfW = TRACK_LINE_WIDTH_MM / 2;
  if (dist <= halfW - 1.5) return { onBlack: 1, distToLineMm: dist };
  if (dist >= halfW + 2.5) return { onBlack: 0, distToLineMm: dist };
  const t = 1 - (dist - (halfW - 1.5)) / 4.0;
  return { onBlack: Math.max(0, Math.min(1, t)), distToLineMm: dist };
}

export interface IrArraySample {
  irSensors: number[]; // 8 values 0..1 (1 = black line)
  irBinary: boolean[]; // 8 LEDs ON when > 0.45
  lineError: number; // -3.5 (line left) .. +3.5 (line right)
  onLine: boolean;
}

const NOSE_DIST_MM = 76;
/** Distância entre os sensores da barra de 5 canais. */
const LINE_BAR_PITCH_MM = 14;

/** Lê count sensores alinhados à frente do robô, da esquerda para a direita. */
function sampleRow(
  count: number,
  pitchMm: number,
  robotXMm: number,
  robotZMm: number,
  yawRad: number,
  noisePct: number,
  seed: number,
  templateId: LineTrackTemplateId,
): number[] {
  const sinY = Math.sin(yawRad);
  const cosY = Math.cos(yawRad);
  return Array.from({ length: count }, (_, i) => {
    const lateralMm = (i - (count - 1) / 2) * pitchMm;
    const sx = robotXMm - sinY * NOSE_DIST_MM + cosY * lateralMm;
    const sz = robotZMm - cosY * NOSE_DIST_MM - sinY * lateralMm;
    const { onBlack } = sampleTrackReflectance(sx, sz, templateId);
    if (noisePct <= 0) return onBlack;
    const n = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
    const frac = n - Math.floor(n) - 0.5;
    return Math.max(0, Math.min(1, onBlack + frac * (noisePct / 100) * 0.9));
  });
}

/** Barra de 5 canais (S1..S5) que o código do aluno lê. */
export function sampleLineBar(
  robotXMm: number,
  robotZMm: number,
  yawRad: number,
  noisePct: number,
  seed = 0,
  templateId: LineTrackTemplateId = 'chicane_s',
): number[] {
  return sampleRow(5, LINE_BAR_PITCH_MM, robotXMm, robotZMm, yawRad, noisePct, seed, templateId);
}

export function sampleIrSensorArray(
  robotXMm: number,
  robotZMm: number,
  yawRad: number,
  noisePct: number,
  deterministicSeed = 0,
  templateId: LineTrackTemplateId = 'chicane_s',
): IrArraySample {
  const values = sampleRow(8, 9.5, robotXMm, robotZMm, yawRad, noisePct, deterministicSeed, templateId);
  const irSensors: number[] = [];
  const irBinary: boolean[] = [];

  let weightedSum = 0;
  let totalWeight = 0;

  values.forEach((val, i) => {
    irSensors.push(Number(val.toFixed(2)));
    const active = val >= 0.42;
    irBinary.push(active);
    if (val > 0.15) {
      weightedSum += (i - 3.5) * val;
      totalWeight += val;
    }
  });

  const onLine = totalWeight > 0.35;
  const lineError = onLine ? Number((weightedSum / totalWeight).toFixed(3)) : 0;
  return { irSensors, irBinary, lineError, onLine };
}
