import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CATALOG_COMPONENTS } from '@lacor/catalog';
import { buildComponentMesh } from '../apps/web/src/scene/componentBuilders.js';
import { createFrameLoop } from '../apps/web/src/scene/frameLoop.js';
import { mergePart, mergeStatic, pickRaycaster } from '../apps/web/src/scene/mergeStatic.js';
import { createQualityMeter } from '../apps/web/src/scene/quality.js';
import { decodeEnvironment } from '../apps/web/src/scene/studioEnvironment.js';
import { fakeCanvas } from './helpers/desenho.js';

const drawn = (root: THREE.Object3D) => {
  const list: THREE.Mesh[] = [];
  root.traverseVisible((o) => {
    if (o instanceof THREE.Mesh && o.layers.test(new THREE.Layers()) && [o.material].flat().every((m: THREE.Material) => m.visible)) list.push(o);
  });
  return list;
};
const triangles = (root: THREE.Object3D) =>
  drawn(root).reduce((sum, m) => {
    const n = m.geometry.index?.count ?? m.geometry.getAttribute('position').count;
    return sum + (n / 3) * (m instanceof THREE.InstancedMesh ? m.count : 1);
  }, 0);

/** Quantos triângulos há de cada cor, brilho e metal, seja no material ou em cada ponto. */
const finishes = (root: THREE.Object3D) => {
  const seen = new Map<string, number>();
  for (const m of drawn(root)) {
    const g = m.geometry;
    const mat = m.material as THREE.MeshStandardMaterial;
    const color = g.getAttribute('color');
    const finish = g.getAttribute('finish');
    const n = g.index?.count ?? g.getAttribute('position').count;
    for (let i = 0; i < n; i += 3) {
      const v = g.index?.getX(i) ?? i;
      const values = finish
        ? [color.getX(v), color.getY(v), color.getZ(v), finish.getX(v), finish.getY(v)]
        : [mat.color?.r ?? -1, mat.color?.g ?? -1, mat.color?.b ?? -1, mat.roughness ?? -1, mat.metalness ?? -1];
      const key = values.map((x) => x.toFixed(4)).join();
      seen.set(key, (seen.get(key) ?? 0) + (m instanceof THREE.InstancedMesh ? m.count : 1));
    }
  }
  return Object.fromEntries([...seen].sort());
};

describe('Juntar malhas sem perder detalhe', () => {
  beforeEach(() => {
    fakeCanvas();
  });

  it('todas as peças do catálogo guardam triângulos, materiais, tamanho e pinos clicáveis', () => {
    let before = 0;
    let after = 0;
    for (const manifest of CATALOG_COMPONENTS) {
      const make = () =>
        buildComponentMesh({
          part: { instanceId: 'x', componentId: manifest.id, label: '', positionMm: [12, -7], rotationDeg: 90, attrs: { ...manifest.defaultAttrs } },
          manifest,
          selected: false,
          alert: 'none',
          viewMode: '3d',
          baseYOffsetMm: 0,
        });
      const plain = make();
      const merged = make();
      const bodies = (o: THREE.Object3D) => {
        let n = 0;
        o.traverse((c) => void (['pin', 'part_body'].includes(c.userData.kind as string) && n++));
        return n;
      };
      const clickable = bodies(merged);
      mergeStatic(merged);
      expect(triangles(merged), manifest.id).toBe(triangles(plain));
      expect(finishes(merged), manifest.id).toEqual(finishes(plain));
      expect(bodies(merged), manifest.id).toBe(clickable);
      const [a, b] = [plain, merged].map((o) => {
        o.updateMatrixWorld(true);
        const box = new THREE.Box3();
        for (const m of drawn(o)) box.union(new THREE.Box3().setFromBufferAttribute(m.geometry.getAttribute('position') as THREE.BufferAttribute).applyMatrix4(m.matrixWorld));
        return box;
      });
      expect(b.min.y, manifest.id).toBeCloseTo(a.min.y, 1);
      expect(b.max.y, manifest.id).toBeCloseTo(a.max.y, 1);
      before += drawn(plain).length;
      after += drawn(merged).length;
    }
    expect(after).toBeLessThan(before / 3);
  }, 30_000);

  it('peça espelhada continua com as faces para fora, e o clique acerta a peça original', () => {
    const root = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial();
    const a = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), mat);
    const b = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), mat);
    b.position.x = 30;
    b.scale.x = -1;
    b.userData.kind = 'pin';
    root.add(a, b);
    mergeStatic(root);
    const [only, ...rest] = drawn(root);
    expect(rest).toEqual([]);
    const pos = only.geometry.getAttribute('position');
    const normal = only.geometry.getAttribute('normal');
    const index = only.geometry.index!;
    const [p, q, r, n] = Array.from({ length: 4 }, () => new THREE.Vector3());
    for (let i = 0; i < index.count; i += 3) {
      p.fromBufferAttribute(pos, index.getX(i));
      q.fromBufferAttribute(pos, index.getX(i + 1));
      r.fromBufferAttribute(pos, index.getX(i + 2));
      n.fromBufferAttribute(normal, index.getX(i));
      expect(q.sub(p).cross(r.sub(p)).dot(n)).toBeGreaterThan(0);
    }
    root.updateMatrixWorld(true);
    const ray = pickRaycaster();
    ray.set(new THREE.Vector3(30, 50, 0), new THREE.Vector3(0, -1, 0));
    expect(ray.intersectObject(root, true)[0]?.object).toBe(b);
  });

  it('o que gira continua separado, com os filhos dele juntos', () => {
    const root = new THREE.Group();
    const wheel = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial();
    const box = () => new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
    wheel.add(box(), box());
    root.add(box(), box(), wheel);
    mergeStatic(root, [wheel]);
    expect(drawn(root)).toHaveLength(2);
    expect(drawn(wheel)).toHaveLength(1);
  });
});

it('peça arrastada leva junto os pinos e o que gira nela', () => {
  const scene = new THREE.Scene();
  const root = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial();
  const pin = new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshBasicMaterial({ visible: false }));
  pin.position.x = 5;
  const horn = new THREE.Group();
  horn.userData.dynamicRole = 'servo_horn';
  const tip = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
  tip.position.x = 2;
  horn.add(tip);
  root.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat), pin, horn);
  mergePart(root);
  scene.add(root);
  scene.updateMatrixWorld();
  expect(pin.visible).toBe(false);
  root.position.x = 100;
  scene.updateMatrixWorld();
  expect(pin.matrixWorld.elements[12]).toBe(105);
  horn.rotation.y = Math.PI / 2;
  scene.updateMatrixWorld();
  expect(tip.matrixWorld.elements[12]).toBeCloseTo(100);
  expect(tip.matrixWorld.elements[14]).toBeCloseTo(-2);
  scene.position.x = 1000;
  scene.updateMatrixWorld();
  expect(pin.matrixWorld.elements[12]).toBe(1105);
});

describe('Qualidade conforme a máquina', () => {
  it('máquina folgada nunca perde nitidez, e um tranco isolado não conta', () => {
    const m = createQualityMeter();
    for (let i = 0; i < 2000; i++) m.note(i % 100 === 0 ? 180 : 13);
    expect(m.scale).toBe(1);
  });
  it('máquina fraca desce logo, para no limite e volta quando sobra', () => {
    const m = createQualityMeter();
    for (let i = 0; i < 12; i++) m.note(45);
    expect(m.scale).toBeLessThan(0.75);
    for (let i = 0; i < 200; i++) m.note(45);
    expect(m.scale).toBe(0.5);
    for (let i = 0; i < 3000; i++) m.note(12);
    expect(m.scale).toBe(1);
  });
  it('não fica subindo e descendo quando o meio-termo é o certo', () => {
    const m = createQualityMeter();
    let changes = 0;
    let last = m.scale;
    for (let i = 0; i < 20_000; i++) {
      m.note(m.scale > 0.8 ? 30 : 14);
      if (m.scale !== last) changes++;
      last = m.scale;
    }
    expect(changes).toBeLessThan(14);
  });
});

describe('Um desenho por quadro', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('avisar de dentro do próprio quadro não multiplica os desenhos', async () => {
    let queue: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => queue.push(cb));
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    vi.stubGlobal('window', { devicePixelRatio: 1 });
    const renderer = { shadowMap: {}, setPixelRatio: () => undefined, setSize: () => undefined } as unknown as THREE.WebGLRenderer;
    let draws = 0;
    const loop = createFrameLoop({
      renderer,
      visible: () => true,
      draw: () => {
        draws++;
        for (let i = 0; i < 5; i++) loop.look(2);
      },
    });
    loop.resize(100, 100);
    await new Promise((r) => setTimeout(r, 0));
    for (let f = 1; f <= 50; f++) {
      const now = queue;
      queue = [];
      now.forEach((cb) => cb(f * 16));
    }
    expect(draws).toBe(50);
    loop.stop();
  });

  it('girar só a câmera não refaz as sombras', async () => {
    let queue: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => queue.push(cb));
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    vi.stubGlobal('window', { devicePixelRatio: 1 });
    const shadowMap = { autoUpdate: true, needsUpdate: false };
    const renderer = { shadowMap, setPixelRatio: () => undefined, setSize: () => undefined } as unknown as THREE.WebGLRenderer;
    const loop = createFrameLoop({ renderer, visible: () => true, draw: () => void (shadowMap.needsUpdate = false) });
    await new Promise((r) => setTimeout(r, 0));
    queue.splice(0).forEach((cb) => cb(16));
    expect(shadowMap).toEqual({ autoUpdate: false, needsUpdate: false });
    loop.look();
    expect(shadowMap.needsUpdate).toBe(false);
    loop.wake();
    expect(shadowMap.needsUpdate).toBe(true);
    loop.stop();
  });
});

it('a luz pronta do estúdio tem as seis faces, em todos os níveis de aspereza', () => {
  const faces = decodeEnvironment(gunzipSync(readFileSync('apps/web/public/luz-estudio.bin')));
  expect(faces).toHaveLength(6);
  for (const face of faces) {
    expect(face.mipmaps.map((m) => m.width)).toEqual([256, 128, 64, 32, 16, 8]);
    for (const { data } of face.mipmaps) for (let i = 0; i < data.length; i += 97) expect(THREE.DataUtils.fromHalfFloat(data[i])).toBeGreaterThan(0);
  }
  // O teto é mais claro que o chão
  const middle = (f: number) => THREE.DataUtils.fromHalfFloat(faces[f].mipmaps[5].data[4 * 36]);
  expect(middle(2)).toBeGreaterThan(middle(3) * 2);
});
