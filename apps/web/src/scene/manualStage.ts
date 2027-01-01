import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { CATALOG_BY_ID } from '@lacor/catalog';
import type { CircuitPartInstance, LegoPiece, LegoSection, Wire } from '@lacor/schema';
import { buildComponentMesh, getPartBaseYOffset } from './componentBuilders.js';
import { disposeObjectTree } from './disposeUtils.js';
import { createFrameLoop } from './frameLoop.js';
import { buildLegoRobot } from './legoRobot.js';
import { LegoKit, buildPiece } from './legoParts.js';
import { mergeStatic } from './mergeStatic.js';
import { applyStudioLight, studioReady } from './studioLight.js';
import { objectThumb } from './thumbnails.js';
import { buildWireMesh } from './wireBuilder.js';

export type ManualSource = { lego: LegoSection } | { parts: CircuitPartInstance[]; wires: Wire[] };
type Items = Map<string, THREE.Object3D[]>;

const PAPER = '#e6edf3';
const NEW = '#f0640f';

function build(source: ManualSource): { root: THREE.Object3D; items: Items; view: THREE.Vector3 } {
  if ('lego' in source) {
    const { root, items } = buildLegoRobot(source.lego, 0, true);
    return { root, items, view: new THREE.Vector3(-0.75, 0.62, -1).normalize() };
  }
  const root = new THREE.Group();
  const items: Items = new Map();
  const parts = source.parts.filter((p) => CATALOG_BY_ID[p.componentId]);
  const partsById = Object.fromEntries(parts.map((p) => [p.instanceId, p]));
  for (const part of parts) {
    const mesh = buildComponentMesh({ part, manifest: CATALOG_BY_ID[part.componentId], selected: false, alert: 'none', viewMode: '3d', baseYOffsetMm: getPartBaseYOffset(part, parts) });
    mergeStatic(mesh);
    root.add(mesh);
    items.set(`part:${part.instanceId}`, [mesh]);
  }
  source.wires.forEach((wire, wireIndex) => {
    const mesh = buildWireMesh({ wire, partsById, catalog: CATALOG_BY_ID, viewMode: '3d', selected: false, wireIndex });
    if (!mesh) return;
    root.add(mesh);
    items.set(`wire:${wire.id}`, [mesh]);
  });
  return { root, items, view: new THREE.Vector3(0.35, 1, 0.75).normalize() };
}

const drawn = (o: THREE.Object3D): o is THREE.Mesh =>
  o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh) && !(o instanceof LineSegments2) && o.visible && o.layers.mask === 1 && !Array.isArray(o.material) && (o.material as THREE.Material).visible;

export interface ManualStage {
  /** Mostra estes itens, com os novos contornados e chegando de cima. */
  show: (shown: string[], fresh: string[], still: boolean) => void;
  /** Foto de um passo, no ângulo padrão. */
  shoot: (shown: string[], fresh: string[], width: number, height: number) => Promise<string | null>;
  /** Foto de uma peça do desenho. */
  sample: (key: string, id: string) => Promise<string | null>;
  dispose: () => void;
}

/** Desenho do manual: papel claro, peças novas com contorno laranja. */
export function createManualStage(container: HTMLElement, source: ManualSource): ManualStage {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PAPER);
  const eye = new THREE.PerspectiveCamera(30, 1, 5, 20_000);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  container.appendChild(renderer.domElement);
  applyStudioLight(scene, renderer, { extent: 300, exposure: 1.05 });
  renderer.shadowMap.enabled = false;
  const controls = new OrbitControls(eye, renderer.domElement);
  controls.enableDamping = true;
  const { root, items, view } = build(source);
  scene.add(root);
  const ink = new LineMaterial({ color: NEW, linewidth: 2.5 });
  const outlines: LineSegments2[] = [];
  let falling: Array<{ object: THREE.Object3D; home: number; wait: number }> = [];
  let elapsed = 0;
  let closed = false;
  /** Alvo e distância da câmera; ela chega lá aos poucos, sem perder o ângulo que a pessoa escolheu. */
  let goal: { at: THREE.Vector3; far: number } | null = null;

  const settle = () => {
    for (const f of falling) f.object.position.y = f.home;
    falling = [];
  };
  const fit = (aspect: number): { at: THREE.Vector3; far: number } => {
    const box = new THREE.Box3();
    root.updateMatrixWorld(true);
    for (const list of items.values()) for (const o of list) if (o.visible) box.expandByObject(o);
    const radius = box.isEmpty() ? 60 : Math.max(30, box.getSize(new THREE.Vector3()).length() / 2);
    const half = THREE.MathUtils.degToRad(eye.fov / 2);
    return { at: box.isEmpty() ? new THREE.Vector3() : box.getCenter(new THREE.Vector3()), far: (radius * 0.82) / Math.sin(Math.min(half, Math.atan(Math.tan(half) * aspect))) };
  };
  const dress = (shown: string[], fresh: string[]) => {
    settle();
    for (const line of outlines.splice(0)) {
      line.removeFromParent();
      line.geometry.dispose();
    }
    const on = new Set(shown);
    for (const [id, list] of items) for (const o of list) o.visible = on.has(id);
    for (const id of fresh) {
      for (const o of items.get(id) ?? []) {
        const meshes: THREE.Mesh[] = [];
        o.traverseVisible((m) => void (drawn(m) && meshes.push(m)));
        for (const mesh of meshes) {
          const edges = new THREE.EdgesGeometry(mesh.geometry, 40);
          const line = new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(edges), ink);
          edges.dispose();
          line.raycast = () => undefined;
          mesh.add(line);
          outlines.push(line);
        }
      }
    }
  };
  const aim = ({ at, far }: { at: THREE.Vector3; far: number }, along: THREE.Vector3) => {
    controls.target.copy(at);
    eye.position.copy(at).addScaledVector(along, far);
    controls.minDistance = far * 0.25;
    controls.maxDistance = far * 2.5;
  };

  const DROP_SEC = 0.55;
  const loop = createFrameLoop({
    renderer,
    visible: () => !closed && container.clientWidth > 0,
    draw: (_now, dt) => {
      let moving = false;
      if (falling.length > 0) {
        elapsed += Math.min(dt, 0.05);
        for (const { object, home, wait } of falling) {
          const t = Math.min(1, Math.max(0, (elapsed - wait) / DROP_SEC));
          object.position.y = home + 70 * (1 - t) ** 3;
          if (t < 1) moving = true;
        }
        if (!moving) settle();
      }
      if (goal) {
        const way = eye.position.clone().sub(controls.target);
        const k = 1 - Math.exp(-dt * 9);
        const far = THREE.MathUtils.lerp(way.length(), goal.far, k);
        const at = controls.target.clone().lerp(goal.at, k);
        aim({ at, far }, way.normalize());
        if (Math.abs(far - goal.far) < 0.5 && at.distanceTo(goal.at) < 0.5) goal = null;
        else moving = true;
      }
      controls.update();
      renderer.render(scene, eye);
      return moving;
    },
  });
  controls.addEventListener('change', () => loop.look(2));
  controls.addEventListener('start', () => (goal = null));
  const observer = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = container;
    if (w === 0 || h === 0) return;
    eye.aspect = w / h;
    eye.updateProjectionMatrix();
    ink.resolution.set(w, h);
    loop.resize(w, h);
    aim(fit(eye.aspect), eye.position.lengthSq() === 0 ? view : eye.position.clone().sub(controls.target).normalize());
    loop.wake(2);
  });
  observer.observe(container);
  loop.prepare(scene, eye);

  return {
    show: (shown, fresh, still) => {
      dress(shown, fresh);
      const next = fit(eye.aspect);
      const along = eye.position.lengthSq() === 0 ? view : eye.position.clone().sub(controls.target).normalize();
      if (still || eye.position.lengthSq() === 0) aim(next, along);
      else goal = next;
      if (!still) {
        elapsed = 0;
        falling = fresh.flatMap((id, i) => (items.get(id) ?? []).map((object) => ({ object, home: object.position.y, wait: Math.min(i * 0.08, 0.6) })));
      }
      loop.wake(4);
    },
    shoot: async (shown, fresh, width, height) => {
      await studioReady(renderer);
      if (closed) return null;
      dress(shown, fresh);
      const before = [eye.position.clone(), controls.target.clone(), eye.aspect, renderer.getPixelRatio(), renderer.getSize(new THREE.Vector2())] as const;
      eye.aspect = width / height;
      eye.updateProjectionMatrix();
      const { at, far } = fit(eye.aspect);
      eye.position.copy(at).addScaledVector(view, far);
      eye.lookAt(at);
      renderer.setPixelRatio(1);
      renderer.setSize(width, height, false);
      ink.resolution.set(width, height);
      renderer.render(scene, eye);
      const image = new Promise<Blob | null>((resolve) => renderer.domElement.toBlob(resolve, 'image/webp', 0.9));
      eye.position.copy(before[0]);
      controls.target.copy(before[1]);
      eye.aspect = before[2];
      eye.updateProjectionMatrix();
      renderer.setPixelRatio(before[3]);
      renderer.setSize(before[4].x, before[4].y, false);
      ink.resolution.set(before[4].x, before[4].y);
      const made = await image;
      return made && URL.createObjectURL(made);
    },
    sample: (key, id) => {
      const list = items.get(id);
      if (!list) return Promise.resolve(null);
      return objectThumb(`manual-${key}`, () => {
        const group = new THREE.Group();
        for (const o of list) {
          const copy = o.clone();
          copy.visible = true;
          // A foto descarta as formas depois: cada uma leva a própria cópia
          copy.traverse((m) => {
            if (m instanceof LineSegments2) m.visible = false;
            else if (m instanceof THREE.Mesh) m.geometry = m.geometry.clone();
          });
          group.add(copy);
        }
        return group;
      }, 120, 96);
    },
    dispose: () => {
      closed = true;
      loop.stop();
      observer.disconnect();
      controls.dispose();
      disposeObjectTree(scene);
      ink.dispose();
      scene.environment?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}

/** Foto de uma peça da caixa, com as cores do PiecePicker. */
export const pieceSample = (piece: LegoPiece): Promise<string | null> => objectThumb(`manual-piece-${piece}`, () => buildPiece(new LegoKit(), piece, '#0a93b8'), 120, 96);
