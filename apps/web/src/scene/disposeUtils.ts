import * as THREE from 'three';

/**
 * Safely disposes all non-shared BufferGeometry instances under a Three.js Object3D tree
 * before removing/clearing it, preventing WebGL VRAM leaks on frequent scene rebuilds.
 * Note: Cached CanvasTextures and module-level shared materials are intentionally preserved.
 */
export function disposeObjectTree(
  root: THREE.Object3D,
  skipGeometries?: Set<THREE.BufferGeometry>,
): void {
  const seen = new Set<THREE.BufferGeometry>();
  root.traverse((obj) => {
    const geom = (obj as { geometry?: THREE.BufferGeometry }).geometry;
    if (geom && typeof geom.dispose === 'function') {
      if (skipGeometries?.has(geom) || seen.has(geom)) return;
      seen.add(geom);
      geom.dispose();
    }
  });
}
