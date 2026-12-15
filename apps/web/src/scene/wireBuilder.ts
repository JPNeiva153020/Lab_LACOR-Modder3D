import * as THREE from 'three';
import type { CircuitPartInstance, ComponentManifest, Wire } from '@lacor/schema';
import { getPartBaseYOffset, getPinWorldPosition } from './componentBuilders.js';

export interface BuildWireOptions {
  wire: Wire;
  partsById: Record<string, CircuitPartInstance>;
  catalog: Record<string, ComponentManifest>;
  viewMode: '2d' | '3d';
  theme2d?: 'dark' | 'light';
  netId?: string;
  alert?: 'warning' | 'critical';
  selected: boolean;
  wireIndex: number;
}

export interface WireEditableHandles {
  waypoints: Array<{ wpIndex: number; pos: THREE.Vector3 }>;
  midpoints: Array<{ segmentIndex: number; pos: THREE.Vector3 }>;
}

const DUPONT_HOUSING_MAT = new THREE.MeshStandardMaterial({
  color: '#1b1f26',
  roughness: 0.46,
  metalness: 0.08,
});

const DUPONT_COLLAR_MAT = new THREE.MeshStandardMaterial({
  color: '#111419',
  roughness: 0.62,
  metalness: 0.04,
});

const DUPONT_CLIP_MAT = new THREE.MeshStandardMaterial({
  color: '#d4dce6',
  metalness: 0.9,
  roughness: 0.24,
});

// Shared reusable geometries (prevents GPU geometry churn across rebuilds)
const BOOT_H = 7.2;
const BOOT_GEO_V = new THREE.BoxGeometry(2.2, BOOT_H, 2.2);
const CLIP_GEO_V = new THREE.BoxGeometry(0.9, 2.2, 2.28);
const COLLAR_GEO_V = new THREE.CylinderGeometry(0.72, 0.98, 1.5, 12);

const BOOT_GEO_H = new THREE.BoxGeometry(BOOT_H, 2.2, 2.2);
const CLIP_GEO_H = new THREE.BoxGeometry(2.2, 2.28, 0.9);
const COLLAR_GEO_H = new THREE.CylinderGeometry(0.72, 0.98, 1.5, 12);
COLLAR_GEO_H.rotateZ(Math.PI / 2);

const CORNER_CASING_GEO = new THREE.CylinderGeometry(0.96, 0.96, 0.12, 14);
const CORNER_CORE_GEO = new THREE.CylinderGeometry(0.61, 0.61, 0.16, 14);
const PAD_OUTER_GEO = new THREE.CylinderGeometry(1.3, 1.3, 0.14, 16);
const PAD_INNER_GEO = new THREE.CylinderGeometry(0.84, 0.84, 0.18, 16);

function getColorLuminance(hex: string): number {
  const c = new THREE.Color(hex);
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
}

export function getWireHarnessY3D(wireIndex: number): number {
  return 3.4 + (wireIndex % 5) * 1.5;
}

export function getWireLaneY2D(wireIndex: number): number {
  return 48.0 + (wireIndex % 10) * 0.25;
}

/**
 * Computes world positions for interactive bend-point handles (existing waypoints)
 * and pull-out midpoint '+' handles on every segment, working identically in 2D and 3D!
 */
export function getWireEditableHandles(
  wire: Wire,
  partsById: Record<string, CircuitPartInstance>,
  catalog: Record<string, ComponentManifest>,
  viewMode: '2d' | '3d',
  wireIndex: number,
): WireEditableHandles | null {
  const fromPart = partsById[wire.from.partId];
  const toPart = partsById[wire.to.partId];
  if (!fromPart || !toPart) return null;
  const fromManifest = catalog[fromPart.componentId];
  const toManifest = catalog[toPart.componentId];
  if (!fromManifest || !toManifest) return null;

  const allParts = Object.values(partsById);
  const pA = getPinWorldPosition(
    fromPart,
    fromManifest,
    wire.from.pinId,
    getPartBaseYOffset(fromPart, allParts),
  );
  const pB = getPinWorldPosition(
    toPart,
    toManifest,
    wire.to.pinId,
    getPartBaseYOffset(toPart, allParts),
  );
  if (!pA || !pB) return null;

  const handleY =
    viewMode === '2d'
      ? 50.8
      : wire.waypoints && wire.waypoints.length > 0
        ? getWireHarnessY3D(wireIndex) + 0.4
        : Math.max(pA.y, pB.y) + BOOT_H + 8.5;

  const ptsXZ: Array<[number, number]> = [
    [pA.x, pA.z],
    ...(wire.waypoints ?? []),
    [pB.x, pB.z],
  ];

  const waypoints: Array<{ wpIndex: number; pos: THREE.Vector3 }> = (wire.waypoints ?? []).map(
    ([wx, wz], wpIndex) => ({
      wpIndex,
      pos: new THREE.Vector3(wx, handleY, wz),
    }),
  );

  const midpoints: Array<{ segmentIndex: number; pos: THREE.Vector3 }> = [];
  for (let i = 0; i < ptsXZ.length - 1; i++) {
    const [x1, z1] = ptsXZ[i];
    const [x2, z2] = ptsXZ[i + 1];
    if (Math.hypot(x2 - x1, z2 - z1) < 5.0) continue;
    midpoints.push({
      segmentIndex: i,
      pos: new THREE.Vector3((x1 + x2) / 2, handleY, (z1 + z2) / 2),
    });
  }

  return { waypoints, midpoints };
}

export function buildWireMesh(opts: BuildWireOptions): THREE.Group | null {
  const {
    wire,
    partsById,
    catalog,
    viewMode,
    theme2d = 'dark',
    netId,
    alert,
    selected,
    wireIndex,
  } = opts;
  const fromPart = partsById[wire.from.partId];
  const toPart = partsById[wire.to.partId];
  if (!fromPart || !toPart) return null;

  const fromManifest = catalog[fromPart.componentId];
  const toManifest = catalog[toPart.componentId];
  if (!fromManifest || !toManifest) return null;

  const allParts = Object.values(partsById);
  const pA = getPinWorldPosition(
    fromPart,
    fromManifest,
    wire.from.pinId,
    getPartBaseYOffset(fromPart, allParts),
  );
  const pB = getPinWorldPosition(
    toPart,
    toManifest,
    wire.to.pinId,
    getPartBaseYOffset(toPart, allParts),
  );
  if (!pA || !pB) return null;

  const group = new THREE.Group();
  group.name = `wire:${wire.id}`;

  const colorHex = selected
    ? '#38bdf8'
    : alert === 'critical'
      ? '#ef4444'
      : alert === 'warning'
        ? '#f59e0b'
        : wire.color;

  group.userData = {
    kind: 'wire_group',
    wireId: wire.id,
    netId: netId ?? null,
    baseColor: colorHex,
    hasAlert: Boolean(alert),
  };

  if (viewMode === '2d') {
    const laneY = getWireLaneY2D(wireIndex);
    let pts: THREE.Vector3[];

    if (wire.waypoints && wire.waypoints.length > 0) {
      pts = [
        new THREE.Vector3(pA.x, laneY, pA.z),
        ...wire.waypoints.map(([wx, wz]) => new THREE.Vector3(wx, laneY, wz)),
        new THREE.Vector3(pB.x, laneY, pB.z),
      ];
    } else {
      const midX = (pA.x + pB.x) / 2 + ((wireIndex % 5) - 2) * 3.8;
      pts = [
        new THREE.Vector3(pA.x, laneY, pA.z),
        new THREE.Vector3(midX, laneY, pA.z),
        new THREE.Vector3(midX, laneY, pB.z),
        new THREE.Vector3(pB.x, laneY, pB.z),
      ];
    }

    const lum = getColorLuminance(colorHex);
    const casingHex =
      theme2d === 'light'
        ? lum > 0.55
          ? '#1e293b'
          : '#ffffff'
        : lum < 0.22
          ? '#cbd5e1'
          : '#0b1117';

    const casingMat = new THREE.MeshBasicMaterial({ color: casingHex });
    const coreMat = new THREE.MeshBasicMaterial({ color: colorHex });

    for (let i = 0; i < pts.length - 1; i++) {
      const segA = pts[i];
      const segB = pts[i + 1];
      const dist = segA.distanceTo(segB);
      if (dist < 0.05) continue;

      const midX = (segA.x + segB.x) / 2;
      const midZ = (segA.z + segB.z) / 2;
      const yaw = Math.atan2(segB.x - segA.x, segB.z - segA.z);

      const casingMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.92, 0.12, dist),
        casingMat,
      );
      casingMesh.position.set(midX, laneY - 0.16, midZ);
      casingMesh.rotation.y = yaw;
      casingMesh.userData = { kind: 'wire', wireId: wire.id, wireRole: 'casing' };
      group.add(casingMesh);

      const segMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.22, 0.16, dist),
        coreMat,
      );
      segMesh.position.set(midX, laneY + 0.04, midZ);
      segMesh.rotation.y = yaw;
      segMesh.userData = { kind: 'wire', wireId: wire.id, wireRole: 'core' };
      group.add(segMesh);
    }

    for (let i = 1; i < pts.length - 1; i++) {
      const pt = pts[i];
      const cc = new THREE.Mesh(CORNER_CASING_GEO, casingMat);
      cc.position.set(pt.x, laneY - 0.16, pt.z);
      group.add(cc);

      const cj = new THREE.Mesh(CORNER_CORE_GEO, coreMat);
      cj.position.set(pt.x, laneY + 0.04, pt.z);
      cj.userData = { kind: 'wire', wireId: wire.id, wireRole: 'core' };
      group.add(cj);
    }

    const padOuterMat = new THREE.MeshBasicMaterial({
      color: theme2d === 'light' ? '#0f172a' : '#f8fafc',
    });
    for (const pt of [pts[0], pts[pts.length - 1]]) {
      const outer = new THREE.Mesh(PAD_OUTER_GEO, padOuterMat);
      outer.position.set(pt.x, laneY - 0.04, pt.z);
      outer.userData = { kind: 'wire', wireId: wire.id };
      group.add(outer);

      const inner = new THREE.Mesh(PAD_INNER_GEO, coreMat);
      inner.position.set(pt.x, laneY + 0.1, pt.z);
      inner.userData = { kind: 'wire', wireId: wire.id, wireRole: 'core' };
      group.add(inner);
    }
    return group;
  }

  // 3D physical PVC jumper wire with clean Dupont top exit (NEVER penetrates Dupont housing!)
  const wireMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    emissive: alert ? colorHex : '#000000',
    emissiveIntensity: alert ? 0.4 : 0,
    roughness: 0.34,
    metalness: 0.04,
    clearcoat: 0.3,
    clearcoatRoughness: 0.25,
  });

  const distXZ = Math.hypot(pB.x - pA.x, pB.z - pA.z);
  const fromIsServo = fromManifest.id === 'actuator.servo.mg995';
  const toIsServo = toManifest.id === 'actuator.servo.mg995';

  // Target XZ that each end is heading toward, so the wire curves strictly OUTWARD clear of the Dupont boot
  const firstTargetXZ: [number, number] =
    wire.waypoints && wire.waypoints.length > 0 ? wire.waypoints[0] : [pB.x, pB.z];
  const lastTargetXZ: [number, number] =
    wire.waypoints && wire.waypoints.length > 0
      ? wire.waypoints[wire.waypoints.length - 1]
      : [pA.x, pA.z];

  const makeBootAndExit = (
    pt: THREE.Vector3,
    isHorizontalServo: boolean,
    towardXZ: [number, number],
  ): { exit: THREE.Vector3; tip: THREE.Vector3; outClear: THREE.Vector3 } => {
    if (isHorizontalServo) {
      const boot = new THREE.Mesh(BOOT_GEO_H, DUPONT_HOUSING_MAT);
      boot.position.set(pt.x - BOOT_H / 2, pt.y, pt.z);
      boot.castShadow = true;
      boot.userData = { kind: 'wire', wireId: wire.id };
      group.add(boot);

      const clip = new THREE.Mesh(CLIP_GEO_H, DUPONT_CLIP_MAT);
      clip.position.set(pt.x - BOOT_H * 0.45, pt.y, pt.z);
      group.add(clip);

      const collar = new THREE.Mesh(COLLAR_GEO_H, DUPONT_COLLAR_MAT);
      collar.position.set(pt.x - BOOT_H - 0.65, pt.y, pt.z);
      group.add(collar);

      return {
        exit: new THREE.Vector3(pt.x - BOOT_H - 1.1, pt.y, pt.z),
        tip: new THREE.Vector3(pt.x - BOOT_H - 2.8, pt.y, pt.z),
        outClear: new THREE.Vector3(pt.x - BOOT_H - 5.2, pt.y, pt.z),
      };
    }

    const boot = new THREE.Mesh(BOOT_GEO_V, DUPONT_HOUSING_MAT);
    boot.position.set(pt.x, pt.y + BOOT_H / 2, pt.z);
    boot.castShadow = true;
    boot.userData = { kind: 'wire', wireId: wire.id };
    group.add(boot);

    const clip = new THREE.Mesh(CLIP_GEO_V, DUPONT_CLIP_MAT);
    clip.position.set(pt.x, pt.y + BOOT_H * 0.45, pt.z);
    group.add(clip);

    const collar = new THREE.Mesh(COLLAR_GEO_V, DUPONT_COLLAR_MAT);
    collar.position.set(pt.x, pt.y + BOOT_H + 0.65, pt.z);
    group.add(collar);

    const dx = towardXZ[0] - pt.x;
    const dz = towardXZ[1] - pt.z;
    const len = Math.hypot(dx, dz) || 1;
    const ux = dx / len;
    const uz = dz / len;
    const lateralOut = Math.min(4.2, Math.max(2.6, len * 0.35));

    return {
      exit: new THREE.Vector3(pt.x, pt.y + BOOT_H + 1.1, pt.z),
      tip: new THREE.Vector3(pt.x, pt.y + BOOT_H + 3.2, pt.z),
      outClear: new THREE.Vector3(
        pt.x + ux * lateralOut,
        pt.y + BOOT_H + 3.6,
        pt.z + uz * lateralOut,
      ),
    };
  };

  const endA = makeBootAndExit(pA, fromIsServo, firstTargetXZ);
  const endB = makeBootAndExit(pB, toIsServo, lastTargetXZ);

  let curvePts: THREE.Vector3[];

  if (wire.waypoints && wire.waypoints.length > 0 && distXZ >= 22) {
    const harnessY = getWireHarnessY3D(wireIndex);
    const wpVecs = wire.waypoints.map(([wx, wz]) => new THREE.Vector3(wx, harnessY, wz));

    // Smooth rounded bends strictly along the corridor waypoints (never dropping inside Dupont!)
    const corridorPts: THREE.Vector3[] = [];
    for (let i = 0; i < wpVecs.length; i++) {
      const curr = wpVecs[i];
      const prev = i === 0 ? endA.outClear : wpVecs[i - 1];
      const next = i === wpVecs.length - 1 ? endB.outClear : wpVecs[i + 1];
      const dPrev = Math.hypot(curr.x - prev.x, curr.z - prev.z);
      const dNext = Math.hypot(curr.x - next.x, curr.z - next.z);

      if (i > 0 && dPrev > 5.5) {
        const pre = curr.clone().lerp(prev, Math.min(0.32, 2.6 / dPrev));
        pre.y = harnessY;
        corridorPts.push(pre);
      }
      if (i < wpVecs.length - 1 && dNext > 5.5) {
        const post = curr.clone().lerp(next, Math.min(0.32, 2.6 / dNext));
        post.y = harnessY;
        corridorPts.push(post);
      } else {
        corridorPts.push(curr);
      }
    }

    curvePts = [
      endA.exit,
      endA.tip,
      endA.outClear,
      ...corridorPts,
      endB.outClear,
      endB.tip,
      endB.exit,
    ];
  } else {
    // Sleek low-profile U-arch for short breadboard bridges or freehand wires
    const baseTop = Math.max(pA.y, pB.y);
    const archHeight =
      distXZ < 22
        ? BOOT_H + 5.4
        : Math.min(20, BOOT_H + 5.8 + distXZ * 0.09 + (wireIndex % 4) * 1.6);

    const ctrl1 = new THREE.Vector3(
      THREE.MathUtils.lerp(endA.outClear.x, endB.outClear.x, 0.2),
      baseTop + archHeight,
      THREE.MathUtils.lerp(endA.outClear.z, endB.outClear.z, 0.2),
    );
    const ctrl2 = new THREE.Vector3(
      THREE.MathUtils.lerp(endA.outClear.x, endB.outClear.x, 0.8),
      baseTop + archHeight,
      THREE.MathUtils.lerp(endA.outClear.z, endB.outClear.z, 0.8),
    );
    curvePts = [endA.exit, endA.tip, ctrl1, ctrl2, endB.tip, endB.exit];
  }

  const cleanPts: THREE.Vector3[] = [];
  for (const pt of curvePts) {
    if (cleanPts.length === 0 || cleanPts[cleanPts.length - 1].distanceTo(pt) > 0.45) {
      cleanPts.push(pt);
    }
  }
  if (cleanPts.length < 2) {
    cleanPts.push(endB.exit.clone().add(new THREE.Vector3(0, 1, 0)));
  }

  const curve = new THREE.CatmullRomCurve3(cleanPts, false, 'centripetal', 0.2);
  const tubularSegments = Math.min(64, Math.max(24, cleanPts.length * 7));
  const tubeGeo = new THREE.TubeGeometry(curve, tubularSegments, 0.64, 10, false);
  const tubeMesh = new THREE.Mesh(tubeGeo, wireMat);
  tubeMesh.castShadow = true;
  tubeMesh.userData = { kind: 'wire', wireId: wire.id, wireRole: 'core' };
  group.add(tubeMesh);

  return group;
}
