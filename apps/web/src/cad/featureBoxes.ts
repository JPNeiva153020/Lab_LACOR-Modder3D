import * as THREE from 'three';
import type { Box } from '../scene/align.js';
import { selectedFeatureIds, useCadStore } from '../store/useCadStore.js';

/** Espaço que cada forma escolhida ocupa, já com posição e rotação. */
export function featureBoxes(): Box[] {
  const state = useCadStore.getState();
  return selectedFeatureIds(state).flatMap((id) => {
    const feature = state.visualDoc.features.find((f) => f.id === id);
    const shape = state.evalResult?.shapes?.find((s) => s.featureId === id);
    if (!feature || !shape) return [];
    const angles = feature.rotationDeg.map(THREE.MathUtils.degToRad) as [number, number, number];
    const turn = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...angles, 'ZYX'));
    const box = new THREE.Box3();
    const point = new THREE.Vector3();
    for (let i = 0; i < shape.positions.length; i += 3) {
      box.expandByPoint(point.fromArray(shape.positions, i).applyMatrix4(turn));
    }
    box.translate(new THREE.Vector3(...feature.positionMm));
    return [{ id, min: box.min.toArray(), max: box.max.toArray() }];
  });
}
