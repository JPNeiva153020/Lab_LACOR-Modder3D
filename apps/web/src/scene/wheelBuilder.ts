import * as THREE from 'three';
import { can, rbox, tire } from './partShapes.js';

const HUB_SCREW_MAT = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.9, roughness: 0.25 });

/** Roda com pneu sulcado e aro vazado de cinco raios. Eixo em X, centrada na origem. */
export function buildSpokedWheel(
  radius: number,
  width: number,
  rubberMat: THREE.Material,
  rimMat: THREE.Material,
): THREE.Group {
  const wheel = new THREE.Group();
  const rimRadius = radius * 0.7;
  const half = width / 2;

  const rubber = new THREE.Mesh(tire(radius, width, rimRadius - 0.2), rubberMat);
  const ring = new THREE.Mesh(
    new THREE.LatheGeometry(
      (
        [
          [rimRadius - 1.4, -half + 0.3],
          [rimRadius, -half - 0.1],
          [rimRadius, half + 0.1],
          [rimRadius - 1.4, half - 0.3],
          [rimRadius - 1.4, -half + 0.3],
        ] as const
      ).map(([x, y]) => new THREE.Vector2(x, y)),
      44,
    ).rotateX(Math.PI / 2),
    rimMat,
  );
  const hub = new THREE.Mesh(can(radius * 0.25, width + 0.6, 0.5, 28).rotateX(Math.PI / 2), rimMat);
  const screw = new THREE.Mesh(
    can(Math.max(1.5, radius * 0.1), width + 1.8, 0.3, 20).rotateX(Math.PI / 2),
    HUB_SCREW_MAT,
  );
  const axial = new THREE.Group();
  axial.add(rubber, ring, hub, screw);

  const spokeGeo = rbox(rimRadius - radius * 0.2, radius * 0.16, width * 0.55, 0.5);
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const spoke = new THREE.Mesh(spokeGeo, rimMat);
    const mid = (rimRadius + radius * 0.2) / 2;
    spoke.position.set(Math.cos(angle) * mid, Math.sin(angle) * mid, 0);
    spoke.rotation.z = angle;
    axial.add(spoke);
  }
  axial.rotation.y = Math.PI / 2;
  axial.traverse((o) => {
    if (o instanceof THREE.Mesh) o.castShadow = true;
  });
  wheel.add(axial);
  return wheel;
}
