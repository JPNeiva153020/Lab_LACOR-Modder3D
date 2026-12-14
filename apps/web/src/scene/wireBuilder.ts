import * as THREE from 'three';
import type { CircuitPartInstance, ComponentManifest, Wire } from '@lacor/schema';
import { getPartBaseYOffset, getPinWorldPosition } from './componentBuilders.js';

export interface BuildWireOptions {
  wire: Wire;
  partsById: Record<string, CircuitPartInstance>;
  catalog: Record<string, ComponentManifest>;
  viewMode: '2d' | '3d';
  alert?: 'warning' | 'critical';
  selected: boolean;
  wireIndex: number;
}

const JUMPER_BOOT_MAT = new THREE.MeshStandardMaterial({
  color: '#111827',
  roughness: 0.65,
  metalness: 0.1,
});

export function buildWireMesh(opts: BuildWireOptions): THREE.Group | null {
  const { wire, partsById, catalog, viewMode, alert, selected, wireIndex } = opts;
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

  const colorHex =
    selected
      ? '#38bdf8'
      : alert === 'critical'
        ? '#ef4444'
        : alert === 'warning'
          ? '#f59e0b'
          : wire.color;

  const wireMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: alert ? colorHex : '#000000',
    emissiveIntensity: alert ? 0.45 : 0,
    roughness: 0.4,
    metalness: 0.08,
  });

  if (viewMode === '2d') {
    // Clean orthogonal 90-degree schematic routing on an elevated plane
    const laneY = 18 + (wireIndex % 6) * 0.4;
    const midX = (pA.x + pB.x) / 2 + ((wireIndex % 3) - 1) * 3.0;
    const pts = [
      new THREE.Vector3(pA.x, laneY, pA.z),
      new THREE.Vector3(midX, laneY, pA.z),
      new THREE.Vector3(midX, laneY, pB.z),
      new THREE.Vector3(pB.x, laneY, pB.z),
    ];

    for (let i = 0; i < pts.length - 1; i++) {
      const segA = pts[i];
      const segB = pts[i + 1];
      const dist = segA.distanceTo(segB);
      if (dist < 0.05) continue;
      const segGeo = new THREE.CylinderGeometry(0.68, 0.68, dist, 8);
      const segMesh = new THREE.Mesh(segGeo, wireMat);
      segMesh.position.copy(segA).add(segB).multiplyScalar(0.5);
      segMesh.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        segB.clone().sub(segA).normalize(),
      );
      segMesh.userData = { kind: 'wire', wireId: wire.id };
      group.add(segMesh);
    }

    // Junction dots at endpoints
    const dotGeo = new THREE.CylinderGeometry(1.15, 1.15, 0.8, 12);
    for (const pt of [pts[0], pts[pts.length - 1]]) {
      const dot = new THREE.Mesh(dotGeo, wireMat);
      dot.position.copy(pt);
      dot.userData = { kind: 'wire', wireId: wire.id };
      group.add(dot);
    }

    return group;
  }

  // 3D physical arched jumper wire (Catmull-Rom curve + black jumper boots)
  const distXZ = Math.hypot(pB.x - pA.x, pB.z - pA.z);
  const archHeight = Math.min(34, 11 + distXZ * 0.16 + (wireIndex % 4) * 1.8);
  const baseTop = Math.max(pA.y, pB.y);

  const bootH = 5.2;
  const pAExit = new THREE.Vector3(pA.x, pA.y + bootH, pA.z);
  const pBExit = new THREE.Vector3(pB.x, pB.y + bootH, pB.z);

  const ctrl1 = new THREE.Vector3(
    THREE.MathUtils.lerp(pA.x, pB.x, 0.22),
    baseTop + archHeight,
    THREE.MathUtils.lerp(pA.z, pB.z, 0.22),
  );
  const ctrl2 = new THREE.Vector3(
    THREE.MathUtils.lerp(pA.x, pB.x, 0.78),
    baseTop + archHeight,
    THREE.MathUtils.lerp(pA.z, pB.z, 0.78),
  );

  const curve = new THREE.CatmullRomCurve3([pAExit, ctrl1, ctrl2, pBExit]);
  const tubeGeo = new THREE.TubeGeometry(curve, 28, 0.72, 10, false);
  const tubeMesh = new THREE.Mesh(tubeGeo, wireMat);
  tubeMesh.userData = { kind: 'wire', wireId: wire.id };
  group.add(tubeMesh);

  // Black jumper terminal housings at both ends
  const bootGeo = new THREE.BoxGeometry(2.1, bootH, 2.1);
  for (const pt of [pA, pB]) {
    const boot = new THREE.Mesh(bootGeo, JUMPER_BOOT_MAT);
    boot.position.set(pt.x, pt.y + bootH / 2, pt.z);
    boot.userData = { kind: 'wire', wireId: wire.id };
    group.add(boot);
  }

  return group;
}
