import { expect, it } from 'vitest';
import * as THREE from 'three';
import { evaluateVisualDoc, type CadFeatureNode, type CadVisualDoc } from '@lacor/cad-kernel';
import { describeSize, resizeFeature } from '../apps/web/src/cad/resizeFeature.js';
import { readPose } from '../apps/web/src/scene/directEdit.js';

const feature = (patch: Partial<CadFeatureNode>): CadFeatureNode => ({
  id: 'a', name: 'A', kind: 'box', enabled: true, op: 'add', positionMm: [0, 0, 0], rotationDeg: [0, 0, 0],
  params: { width: 40, height: 10, depth: 30 }, ...patch,
});
const evaluate = (...features: CadFeatureNode[]) =>
  evaluateVisualDoc({
    id: 'd', name: 'd', description: '', materialId: 'pla', wallMm: 2, infillPct: 20,
    slice: { enabled: false, axis: 'x', offsetMm: 0, explodeMm: 0 }, features,
  } as CadVisualDoc);

it('cada face da peça sabe de qual forma veio, inclusive furo repetido', async () => {
  const hole = feature({
    id: 'furo', kind: 'cylinder', op: 'subtract', positionMm: [-10, -1, 0], params: { radius: 3, height: 20 },
    pattern: { kind: 'linear', count: 2, stepMm: 20 },
  });
  const { parts: [part], shapes } = await evaluate(feature({}), hole);
  const runs = part.featureRuns!;
  expect(runs.reduce((n, r) => n + r.end - r.start, 0)).toBe(part.indices.length);
  const xs: number[] = [];
  for (const { featureId, start, end } of runs) {
    for (let i = start; i < end; i++) {
      const [x, , z] = part.positions.slice(part.indices[i] * 3, part.indices[i] * 3 + 3);
      if (featureId !== 'furo') continue;
      xs.push(x);
      expect(Math.min(Math.hypot(x + 10, z), Math.hypot(x - 10, z))).toBeCloseTo(3, 1);
    }
  }
  expect(Math.min(...xs)).toBeLessThan(-10);
  expect(Math.max(...xs)).toBeGreaterThan(10);
  expect(shapes!.map((s) => s.featureId)).toEqual(['a', 'furo']);
});

it('a prévia girada cobre exatamente a peça que o motor gera', async () => {
  const node = feature({ positionMm: [5, 6, 7], rotationDeg: [30, 40, 50] });
  const { parts: [part], shapes } = await evaluate(node);
  const holder = new THREE.Object3D();
  holder.position.set(...node.positionMm);
  holder.rotation.order = 'ZYX';
  holder.rotation.set(...(node.rotationDeg.map(THREE.MathUtils.degToRad) as [number, number, number]));
  holder.updateMatrixWorld();
  const box = new THREE.Box3();
  const { positions } = shapes![0];
  for (let i = 0; i < positions.length; i += 3) {
    box.expandByPoint(new THREE.Vector3().fromArray(positions, i).applyMatrix4(holder.matrixWorld));
  }
  box.min.toArray().forEach((v, i) => expect(v).toBeCloseTo(part.bboxMin[i], 1));
  box.max.toArray().forEach((v, i) => expect(v).toBeCloseTo(part.bboxMax[i], 1));
  expect(readPose(holder)).toEqual({ positionMm: [5, 6, 7], rotationDeg: [30, 40, 50] });
});

it('esticar muda as medidas, em passos de meio milímetro e nunca até zero', () => {
  expect(resizeFeature(feature({}), [1.51, 1, 0])).toEqual({ width: 60.5, height: 10, depth: 0.5 });
  const cylinder = feature({ kind: 'cylinder', params: { radius: 4, height: 12 } });
  expect(resizeFeature(cylinder, [1, 1, 2])).toEqual({ radius: 8, height: 12 });
  expect(describeSize(cylinder, [1, 2, 1])).toBe('Ø 8 × 24 mm');
  expect(resizeFeature(feature({ kind: 'stl_import', params: { stlPositions: [1, 1, 1] } }), [2, 3, 4])).toEqual({
    stlPositions: [2, 3, 4],
  });
});
