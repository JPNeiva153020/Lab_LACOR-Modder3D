import * as THREE from 'three';
import type { CircuitPartInstance, Wire } from '@lacor/schema';
import { CATALOG_BY_ID } from '@lacor/catalog';
import { buildComponentMesh, getPartBaseYOffset } from './componentBuilders.js';
import { disposeObjectTree } from './disposeUtils.js';
import { applyStudioLight } from './studioLight.js';
import { buildWireMesh } from './wireBuilder.js';

export interface ThumbCircuit {
  parts: CircuitPartInstance[];
  wires: Wire[];
}

const VIEW = new THREE.Vector3(0.55, 0.85, 1).normalize();
const IDLE_MS = 4000;

interface Studio {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
}

let studio: Studio | null = null;
let idleTimer: ReturnType<typeof setTimeout> | null = null;
let queue: Promise<unknown> = Promise.resolve();
const cache = new Map<string, Promise<string | null>>();

/** Um só contexto WebGL para todas as miniaturas, devolvido ao navegador quando a fila acaba. */
function openStudio(): Studio {
  if (idleTimer) clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    studio?.scene.environment?.dispose();
    studio?.renderer.dispose();
    studio?.renderer.forceContextLoss();
    studio = null;
  }, IDLE_MS);
  if (studio) return studio;
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  applyStudioLight(scene, renderer, { extent: 200, exposure: 1.1 });
  renderer.shadowMap.enabled = false;
  studio = { renderer, scene, camera: new THREE.PerspectiveCamera(24, 1, 1, 10_000) };
  return studio;
}

/** Afasta a câmera só o bastante para a caixa da peça caber no quadro. */
function frame(camera: THREE.PerspectiveCamera, box: THREE.Box3, aspect: number): void {
  const center = box.getCenter(new THREE.Vector3());
  camera.aspect = aspect;
  camera.position.copy(center).add(VIEW);
  camera.lookAt(center);
  camera.updateMatrixWorld();
  const tanY = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
  const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
  let distance = 1;
  for (let i = 0; i < 8; i++) {
    const corner = new THREE.Vector3(
      i & 1 ? box.max.x : box.min.x,
      i & 2 ? box.max.y : box.min.y,
      i & 4 ? box.max.z : box.min.z,
    ).sub(center);
    const spread = Math.max(Math.abs(corner.dot(up)) / tanY, Math.abs(corner.dot(right)) / (tanY * aspect));
    distance = Math.max(distance, spread + corner.dot(VIEW));
  }
  camera.position.copy(center).addScaledVector(VIEW, distance * 1.06);
  camera.updateProjectionMatrix();
}

function draw({ parts, wires }: ThumbCircuit, width: number, height: number): string | null {
  const known = parts.filter((p) => CATALOG_BY_ID[p.componentId]);
  if (known.length === 0) return null;
  const { renderer, scene, camera } = openStudio();
  const root = new THREE.Group();
  for (const part of known) {
    root.add(
      buildComponentMesh({
        part,
        manifest: CATALOG_BY_ID[part.componentId],
        selected: false,
        alert: 'none',
        viewMode: '3d',
        baseYOffsetMm: getPartBaseYOffset(part, known),
      }),
    );
  }
  const partsById = Object.fromEntries(known.map((p) => [p.instanceId, p]));
  wires.forEach((wire, wireIndex) => {
    const mesh = buildWireMesh({
      wire,
      partsById,
      catalog: CATALOG_BY_ID,
      viewMode: '3d',
      selected: false,
      wireIndex,
    });
    if (mesh) root.add(mesh);
  });

  scene.add(root);
  try {
    renderer.setSize(width, height, false);
    frame(camera, new THREE.Box3().setFromObject(root), width / height);
    renderer.render(scene, camera);
    return renderer.domElement.toDataURL('image/webp', 0.9);
  } finally {
    scene.remove(root);
    disposeObjectTree(root);
  }
}

/** Desenha uma por vez, entre quadros, para a tela não travar. */
export function circuitThumb(
  key: string,
  load: () => ThumbCircuit | null | Promise<ThumbCircuit | null>,
  width: number,
  height: number,
): Promise<string | null> {
  const id = `${key}@${width}x${height}`;
  let result = cache.get(id);
  if (!result) {
    result = queue.then(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
      const circuit = await load();
      return circuit && draw(circuit, width, height);
    }).catch(() => null);
    queue = result;
    cache.set(id, result);
  }
  return result;
}

/** A peça sozinha, como ela aparece na bancada. */
export const partCircuit = (componentId: string): ThumbCircuit => ({
  parts: [
    {
      instanceId: 'thumb',
      componentId,
      label: '',
      positionMm: [0, 0],
      rotationDeg: 0,
      attrs: { ...CATALOG_BY_ID[componentId]?.defaultAttrs },
    },
  ],
  wires: [],
});
