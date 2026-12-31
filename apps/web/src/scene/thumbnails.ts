import * as THREE from 'three';
import type { CircuitPartInstance, LegoSection, Wire } from '@lacor/schema';
import { CATALOG_BY_ID } from '@lacor/catalog';
import { buildComponentMesh, getPartBaseYOffset } from './componentBuilders.js';
import { disposeObjectTree } from './disposeUtils.js';
import { applyStudioLight, studioReady } from './studioLight.js';
import { mergePart } from './mergeStatic.js';
import { whenCalm } from './frameLoop.js';
import { buildWireMesh } from './wireBuilder.js';

export interface ThumbCircuit {
  parts: CircuitPartInstance[];
  wires: Wire[];
}

/** Um circuito da bancada ou um robô EV3 ou SPIKE montado. */
export type ThumbSource = ThumbCircuit | { lego: LegoSection };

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
  if (studio) return studio;
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  applyStudioLight(scene, renderer, { extent: 200, exposure: 1.1 });
  renderer.shadowMap.enabled = false;
  studio = { renderer, scene, camera: new THREE.PerspectiveCamera(24, 1, 1, 10_000) };
  return studio;
}

function closeLater(): void {
  idleTimer = setTimeout(() => {
    studio?.scene.environment?.dispose();
    studio?.renderer.dispose();
    studio?.renderer.forceContextLoss();
    studio = null;
  }, IDLE_MS);
}

/** Afasta a câmera só o bastante para a caixa da peça caber no quadro. */
function frame(camera: THREE.PerspectiveCamera, box: THREE.Box3, aspect: number, margin: number): void {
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
  camera.position.copy(center).addScaledVector(VIEW, distance * margin);
  camera.updateProjectionMatrix();
}

async function draw({ parts, wires }: ThumbCircuit, width: number, height: number): Promise<string | null> {
  const known = parts.filter((p) => CATALOG_BY_ID[p.componentId]);
  if (known.length === 0) return null;
  const root = new THREE.Group();
  for (const part of known) {
    const mesh = buildComponentMesh({
      part,
      manifest: CATALOG_BY_ID[part.componentId],
      selected: false,
      alert: 'none',
      viewMode: '3d',
      baseYOffsetMm: getPartBaseYOffset(part, known),
    });
    mergePart(mesh);
    root.add(mesh);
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
  return shoot(root, width, height);
}

/** O robô de frente e um pouco de lado, como nas fotos do kit. */
async function drawRobot(lego: LegoSection, width: number, height: number): Promise<string | null> {
  const [{ buildLegoRobot }, { layoutRobot }] = await Promise.all([import('./legoRobot.js'), import('../lego/parts.js')]);
  const root = new THREE.Group();
  const { root: robot, setArm } = buildLegoRobot(lego, 0);
  // Braço à frente: levantado, ele deixaria o robô pequeno na foto
  setArm(layoutRobot(lego).armLimitDeg * 0.75);
  robot.rotation.y = Math.PI - 0.25;
  root.add(robot);
  // Os cantos da caixa do robô são vazios: dá para chegar mais perto
  return shoot(root, width, height, 0.86);
}

/** Fotografa o objeto e o descarta. */
async function shoot(root: THREE.Object3D, width: number, height: number, margin = 1.06): Promise<string | null> {
  const { renderer, scene, camera } = openStudio();
  try {
    await studioReady(renderer);
    scene.add(root);
    renderer.setSize(width, height, false);
    frame(camera, new THREE.Box3().setFromObject(root), width / height, margin);
    await renderer.compileAsync(scene, camera);
    renderer.render(scene, camera);
    // A cópia sai neste mesmo instante; só a compactação da imagem fica para depois
    const image = await new Promise<Blob | null>((resolve) => renderer.domElement.toBlob(resolve, 'image/webp', 0.9));
    return image && URL.createObjectURL(image);
  } finally {
    scene.remove(root);
    disposeObjectTree(root);
    closeLater();
  }
}

/** Desenha uma por vez, entre quadros, para a tela não travar. */
function queued(id: string, make: () => Promise<string | null>): Promise<string | null> {
  let result = cache.get(id);
  if (!result) {
    result = queue.then(async () => {
      await whenCalm();
      return make();
    }).catch(() => null);
    queue = result;
    cache.set(id, result);
  }
  return result;
}

export const sourceThumb = (
  key: string,
  load: () => ThumbSource | null | Promise<ThumbSource | null>,
  width: number,
  height: number,
): Promise<string | null> =>
  queued(`${key}@${width}x${height}`, async () => {
    const source = await load();
    if (!source) return null;
    return 'lego' in source ? drawRobot(source.lego, width, height) : draw(source, width, height);
  });

/** Miniatura de um objeto montado na hora. Ele não pode dividir materiais com a cena: é descartado depois da foto. */
export const objectThumb = (key: string, build: () => THREE.Object3D, width: number, height: number): Promise<string | null> =>
  queued(`${key}@${width}x${height}`, () => shoot(build(), width, height));
