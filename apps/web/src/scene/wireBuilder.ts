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

  const colorHex = selected
    ? '#38bdf8'
    : alert === 'critical'
      ? '#ef4444'
      : alert === 'warning'
        ? '#f59e0b'
        : wire.color;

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
    const laneY = 20 + (wireIndex % 8) * 0.45;
    const midX = (pA.x + pB.x) / 2 + ((wireIndex % 5) - 2) * 3.8;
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
      const segGeo = new THREE.CylinderGeometry(0.62, 0.62, dist, 8);
      const segMesh = new THREE.Mesh(segGeo, wireMat);
      segMesh.position.copy(segA).add(segB).multiplyScalar(0.5);
      segMesh.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        segB.clone().sub(segA).normalize(),
      );
      segMesh.userData = { kind: 'wire', wireId: wire.id };
      group.add(segMesh);
    }

    const dotGeo = new THREE.CylinderGeometry(1.05, 1.05, 0.7, 12);
    for (const pt of [pts[0], pts[pts.length - 1]]) {
      const dot = new THREE.Mesh(dotGeo, wireMat);
      dot.position.copy(pt);
      dot.userData = { kind: 'wire', wireId: wire.id };
      group.add(dot);
    }
    return group;
  }

  // 3D physical arched jumper wire with realistic Dupont terminal boots
  const distXZ = Math.hypot(pB.x - pA.x, pB.z - pA.z);
  const archHeight = Math.min(34, 12 + distXZ * 0.16 + (wireIndex % 4) * 2.0);
  const baseTop = Math.max(pA.y, pB.y);

  const bootH = 7.6;
  const pAExit = new THREE.Vector3(pA.x, pA.y + bootH, pA.z);
  const pBExit = new THREE.Vector3(pB.x, pB.y + bootH, pB.z);

  const ctrl1 = new THREE.Vector3(
    THREE.MathUtils.lerp(pA.x, pB.x, 0.2),
    baseTop + archHeight,
    THREE.MathUtils.lerp(pA.z, pB.z, 0.2),
  );
  const ctrl2 = new THREE.Vector3(
    THREE.MathUtils.lerp(pA.x, pB.x, 0.8),
    baseTop + archHeight,
    THREE.MathUtils.lerp(pA.z, pB.z, 0.8),
  );

  const curve = new THREE.CatmullRomCurve3([pAExit, ctrl1, ctrl2, pBExit]);
  const tubeGeo = new THREE.TubeGeometry(curve, 32, 0.68, 12, false);
  const tubeMesh = new THREE.Mesh(tubeGeo, wireMat);
  tubeMesh.castShadow = true;
  tubeMesh.userData = { kind: 'wire', wireId: wire.id };
  group.add(tubeMesh);

  // Realistic Dupont black housing + exposed metallic latch window
  const bootGeo = new THREE.BoxGeometry(2.25, bootH, 2.25);
  const clipGeo = new THREE.BoxGeometry(0.9, 2.2, 2.32);
  for (const pt of [pA, pB]) {
    const boot = new THREE.Mesh(bootGeo, DUPONT_HOUSING_MAT);
    boot.position.set(pt.x, pt.y + bootH / 2, pt.z);
    boot.castShadow = true;
    boot.userData = { kind: 'wire', wireId: wire.id };
    group.add(boot);

    const clip = new THREE.Mesh(clipGeo, DUPONT_CLIP_MAT);
    clip.position.set(pt.x, pt.y + bootH * 0.45, pt.z);
    group.add(clip);
  }

  return group;
}
