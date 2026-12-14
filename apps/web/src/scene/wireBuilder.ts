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

const DUPONT_HOUSING_MAT = new THREE.MeshStandardMaterial({
  color: '#1b1f26',
  roughness: 0.48,
  metalness: 0.08,
});

const DUPONT_CLIP_MAT = new THREE.MeshStandardMaterial({
  color: '#d4dce6',
  metalness: 0.9,
  roughness: 0.25,
});

function getColorLuminance(hex: string): number {
  const c = new THREE.Color(hex);
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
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

  // Semi-gloss PVC insulation material
  const wireMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    emissive: alert ? colorHex : '#000000',
    emissiveIntensity: alert ? 0.4 : 0,
    roughness: 0.34,
    metalness: 0.04,
    clearcoat: 0.32,
    clearcoatRoughness: 0.25,
  });

  if (viewMode === '2d') {
    // Elevate 2D schematic wires above tallest component (MG995 ~44 mm) to prevent clipping
    const laneY = 48.0 + (wireIndex % 10) * 0.25;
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

    // High-contrast casing/outline so dark GND wires pop on dark bg and light wires pop on paper bg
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

      // Outer contrast casing flat ribbon strictly BELOW the colored core
      const casingMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.92, 0.12, dist),
        casingMat,
      );
      casingMesh.position.set(midX, laneY - 0.16, midZ);
      casingMesh.rotation.y = yaw;
      casingMesh.userData = { kind: 'wire', wireId: wire.id, wireRole: 'casing' };
      group.add(casingMesh);

      // Vivid colored 2D conductor ribbon strictly ABOVE the casing
      const segMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.22, 0.16, dist),
        coreMat,
      );
      segMesh.position.set(midX, laneY + 0.04, midZ);
      segMesh.rotation.y = yaw;
      segMesh.userData = { kind: 'wire', wireId: wire.id, wireRole: 'core' };
      group.add(segMesh);
    }

    // Smooth rounded corner joints at internal bend points (properly layered in Y)
    const cornerCasingGeo = new THREE.CylinderGeometry(0.96, 0.96, 0.12, 14);
    const cornerCoreGeo = new THREE.CylinderGeometry(0.61, 0.61, 0.16, 14);
    for (let i = 1; i < pts.length - 1; i++) {
      const pt = pts[i];
      const cc = new THREE.Mesh(cornerCasingGeo, casingMat);
      cc.position.set(pt.x, laneY - 0.16, pt.z);
      group.add(cc);

      const cj = new THREE.Mesh(cornerCoreGeo, coreMat);
      cj.position.set(pt.x, laneY + 0.04, pt.z);
      cj.userData = { kind: 'wire', wireId: wire.id, wireRole: 'core' };
      group.add(cj);
    }

    // Dual-ring crisp technical terminal pads at endpoints
    const padOuterGeo = new THREE.CylinderGeometry(1.3, 1.3, 0.14, 16);
    const padInnerGeo = new THREE.CylinderGeometry(0.84, 0.84, 0.18, 16);
    const padOuterMat = new THREE.MeshBasicMaterial({
      color: theme2d === 'light' ? '#0f172a' : '#f8fafc',
    });
    for (const pt of [pts[0], pts[pts.length - 1]]) {
      const outer = new THREE.Mesh(padOuterGeo, padOuterMat);
      outer.position.set(pt.x, laneY - 0.04, pt.z);
      outer.userData = { kind: 'wire', wireId: wire.id };
      group.add(outer);

      const inner = new THREE.Mesh(padInnerGeo, coreMat);
      inner.position.set(pt.x, laneY + 0.1, pt.z);
      inner.userData = { kind: 'wire', wireId: wire.id, wireRole: 'core' };
      group.add(inner);
    }
    return group;
  }

  // 3D physical jumper wire: bench-hugging corridor harness (zero aerial spiderweb!)
  const distXZ = Math.hypot(pB.x - pA.x, pB.z - pA.z);
  const bootH = 7.2;
  const fromIsServo = fromManifest.id === 'actuator.servo.mg995';
  const toIsServo = toManifest.id === 'actuator.servo.mg995';

  // Compute realistic Dupont exit points (horizontal -X on MG995 ribbon cable, vertical +Y on headers)
  const makeBootAndExit = (
    pt: THREE.Vector3,
    isHorizontalServo: boolean,
  ): { exit: THREE.Vector3; shoulder: THREE.Vector3 } => {
    if (isHorizontalServo) {
      const boot = new THREE.Mesh(new THREE.BoxGeometry(bootH, 2.2, 2.2), DUPONT_HOUSING_MAT);
      boot.position.set(pt.x - bootH / 2, pt.y, pt.z);
      boot.castShadow = true;
      boot.userData = { kind: 'wire', wireId: wire.id };
      group.add(boot);

      const clip = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.28, 0.9), DUPONT_CLIP_MAT);
      clip.position.set(pt.x - bootH * 0.45, pt.y, pt.z);
      group.add(clip);

      return {
        exit: new THREE.Vector3(pt.x - bootH, pt.y, pt.z),
        shoulder: new THREE.Vector3(pt.x - bootH - 3.2, pt.y, pt.z),
      };
    }

    const boot = new THREE.Mesh(new THREE.BoxGeometry(2.2, bootH, 2.2), DUPONT_HOUSING_MAT);
    boot.position.set(pt.x, pt.y + bootH / 2, pt.z);
    boot.castShadow = true;
    boot.userData = { kind: 'wire', wireId: wire.id };
    group.add(boot);

    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.2, 2.28), DUPONT_CLIP_MAT);
    clip.position.set(pt.x, pt.y + bootH * 0.45, pt.z);
    group.add(clip);

    return {
      exit: new THREE.Vector3(pt.x, pt.y + bootH, pt.z),
      shoulder: new THREE.Vector3(pt.x, pt.y + bootH + 3.0, pt.z),
    };
  };

  const endA = makeBootAndExit(pA, fromIsServo);
  const endB = makeBootAndExit(pB, toIsServo);

  let curvePts: THREE.Vector3[];

  if (wire.waypoints && wire.waypoints.length > 0 && distXZ >= 22) {
    // Neat hand-dressed laboratory harness following the unobstructed 2D/3D corridors
    const harnessY = 3.2 + (wireIndex % 5) * 1.45;
    const rawWaypoints: THREE.Vector3[] = [
      new THREE.Vector3(endA.shoulder.x, harnessY, endA.shoulder.z),
      ...wire.waypoints.map(([wx, wz]) => new THREE.Vector3(wx, harnessY, wz)),
      new THREE.Vector3(endB.shoulder.x, harnessY, endB.shoulder.z),
    ];

    // Insert subtle corner-rounding bevel points (2.6 mm before/after bends) for crisp harness turns
    const smoothedCorridor: THREE.Vector3[] = [];
    for (let i = 0; i < rawWaypoints.length; i++) {
      const curr = rawWaypoints[i];
      if (i === 0 || i === rawWaypoints.length - 1) {
        if (smoothedCorridor.length === 0 || smoothedCorridor[smoothedCorridor.length - 1].distanceTo(curr) > 0.8) {
          smoothedCorridor.push(curr);
        }
        continue;
      }
      const prev = rawWaypoints[i - 1];
      const next = rawWaypoints[i + 1];
      const dPrev = curr.distanceTo(prev);
      const dNext = curr.distanceTo(next);
      if (dPrev > 5.5) {
        const pre = curr.clone().lerp(prev, Math.min(0.35, 2.6 / dPrev));
        if (smoothedCorridor[smoothedCorridor.length - 1].distanceTo(pre) > 0.8) {
          smoothedCorridor.push(pre);
        }
      }
      if (dNext > 5.5) {
        const post = curr.clone().lerp(next, Math.min(0.35, 2.6 / dNext));
        smoothedCorridor.push(post);
      } else {
        smoothedCorridor.push(curr);
      }
    }

    curvePts = [endA.exit, endA.shoulder, ...smoothedCorridor, endB.shoulder, endB.exit];
  } else {
    // Compact low-profile U-arch for short breadboard bridges or freehand wires
    const baseTop = Math.max(pA.y, pB.y);
    const archHeight =
      distXZ < 22
        ? bootH + 5.2
        : Math.min(20, bootH + 5.5 + distXZ * 0.09 + (wireIndex % 4) * 1.6);

    const ctrl1 = new THREE.Vector3(
      THREE.MathUtils.lerp(endA.exit.x, endB.exit.x, 0.22),
      baseTop + archHeight,
      THREE.MathUtils.lerp(endA.exit.z, endB.exit.z, 0.22),
    );
    const ctrl2 = new THREE.Vector3(
      THREE.MathUtils.lerp(endA.exit.x, endB.exit.x, 0.78),
      baseTop + archHeight,
      THREE.MathUtils.lerp(endA.exit.z, endB.exit.z, 0.78),
    );
    curvePts = [endA.exit, ctrl1, ctrl2, endB.exit];
  }

  // Deduplicate adjacent nearly-identical control points so CatmullRom never produces NaN tangents
  const cleanPts: THREE.Vector3[] = [];
  for (const pt of curvePts) {
    if (cleanPts.length === 0 || cleanPts[cleanPts.length - 1].distanceTo(pt) > 0.4) {
      cleanPts.push(pt);
    }
  }
  if (cleanPts.length < 2) {
    cleanPts.push(endB.exit.clone().add(new THREE.Vector3(0, 1, 0)));
  }

  const curve = new THREE.CatmullRomCurve3(cleanPts, false, 'centripetal', 0.25);
  const tubularSegments = Math.min(72, Math.max(28, cleanPts.length * 8));
  const tubeGeo = new THREE.TubeGeometry(curve, tubularSegments, 0.65, 12, false);
  const tubeMesh = new THREE.Mesh(tubeGeo, wireMat);
  tubeMesh.castShadow = true;
  tubeMesh.userData = { kind: 'wire', wireId: wire.id, wireRole: 'core' };
  group.add(tubeMesh);

  return group;
}
