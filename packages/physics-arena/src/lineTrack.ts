export interface TrackPoint2D {
  x: number; // mm
  z: number; // mm
}

export const TRACK_BOARD_WIDTH_MM = 2200;
export const TRACK_BOARD_DEPTH_MM = 1500;
export const TRACK_LINE_WIDTH_MM = 24;

// Control points for a smooth, realistic competition circuit with a long left straight
// (for clean robot start at x = -620, z = +140 facing -Z) and an S-curve on the right!
const TRACK_CONTROL_POINTS: TrackPoint2D[] = [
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
];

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

let cachedCenterline: TrackPoint2D[] | null = null;

export function getTrackCenterlinePoints(samplesPerSegment = 16): TrackPoint2D[] {
  if (cachedCenterline && samplesPerSegment === 16) return cachedCenterline;
  const pts: TrackPoint2D[] = [];
  const n = TRACK_CONTROL_POINTS.length;
  for (let i = 0; i < n; i++) {
    const p0 = TRACK_CONTROL_POINTS[(i - 1 + n) % n];
    const p1 = TRACK_CONTROL_POINTS[i];
    const p2 = TRACK_CONTROL_POINTS[(i + 1) % n];
    const p3 = TRACK_CONTROL_POINTS[(i + 2) % n];
    for (let s = 0; s < samplesPerSegment; s++) {
      const t = s / samplesPerSegment;
      pts.push({
        x: catmullRom(p0.x, p1.x, p2.x, p3.x, t),
        z: catmullRom(p0.z, p1.z, p2.z, p3.z, t),
      });
    }
  }
  if (samplesPerSegment === 16) {
    cachedCenterline = pts;
  }
  return pts;
}

export function getTrackStartPose(): { xMm: number; zMm: number; yawRad: number } {
  // Start centered on the left straight heading straight toward -Z (yaw = 0)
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
): { onBlack: number; distToLineMm: number } {
  const pts = getTrackCenterlinePoints(16);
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

/**
 * Evaluates 8 IR reflectance sensors mounted on the front nose bar (+76 mm forward).
 * Robot heading: yaw = 0 faces -Z; right is +X.
 */
export function sampleIrSensorArray(
  robotXMm: number,
  robotZMm: number,
  yawRad: number,
  noisePct: number,
  deterministicSeed = 0,
): IrArraySample {
  const sinY = Math.sin(yawRad);
  const cosY = Math.cos(yawRad);
  // Forward unit vector for yaw around +Y where yaw=0 -> (0, -1)
  const fwdX = -sinY;
  const fwdZ = -cosY;
  // Right unit vector where yaw=0 -> (+1, 0)
  const rightX = cosY;
  const rightZ = -sinY;

  const noseDistMm = 76;
  const spacingMm = 9.5;
  const irSensors: number[] = [];
  const irBinary: boolean[] = [];

  let weightedSum = 0;
  let totalWeight = 0;

  for (let i = 0; i < 8; i++) {
    const lateralMm = (i - 3.5) * spacingMm;
    const sx = robotXMm + fwdX * noseDistMm + rightX * lateralMm;
    const sz = robotZMm + fwdZ * noseDistMm + rightZ * lateralMm;
    let val = sampleTrackReflectance(sx, sz).onBlack;

    if (noisePct > 0) {
      // Deterministic pseudo-random ambient IR interference
      const n = Math.sin(deterministicSeed * 12.9898 + i * 78.233) * 43758.5453;
      const frac = n - Math.floor(n) - 0.5;
      val = Math.max(0, Math.min(1, val + frac * (noisePct / 100) * 0.9));
    }

    irSensors.push(Number(val.toFixed(2)));
    const active = val >= 0.42;
    irBinary.push(active);
    if (val > 0.15) {
      weightedSum += (i - 3.5) * val;
      totalWeight += val;
    }
  }

  const onLine = totalWeight > 0.35;
  const lineError = onLine ? Number((weightedSum / totalWeight).toFixed(3)) : 0;
  return { irSensors, irBinary, lineError, onLine };
}
