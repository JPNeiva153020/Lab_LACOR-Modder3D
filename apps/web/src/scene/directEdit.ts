import * as THREE from 'three';
import { pickRaycaster } from './mergeStatic.js';
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';

export type GizmoMode = 'translate' | 'rotate' | 'scale';

/** Clique curto na cena, sem confundir com girar a câmera ou puxar uma alça. */
export function onSceneClick(
  dom: HTMLElement,
  camera: THREE.Camera,
  gizmo: TransformControls,
  onClick: (ray: THREE.Raycaster, addToSelection: boolean) => void,
): () => void {
  let start: { x: number; y: number } | null = null;
  const down = (ev: PointerEvent) => {
    const onHandle = gizmo.object && gizmo.enabled && gizmo.axis;
    start = ev.button === 0 && !onHandle ? { x: ev.clientX, y: ev.clientY } : null;
  };
  const up = (ev: PointerEvent) => {
    if (!start || Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > 4) return;
    start = null;
    const box = dom.getBoundingClientRect();
    const ray = pickRaycaster();
    ray.setFromCamera(
      new THREE.Vector2(((ev.clientX - box.left) / box.width) * 2 - 1, 1 - ((ev.clientY - box.top) / box.height) * 2),
      camera,
    );
    onClick(ray, ev.shiftKey || ev.ctrlKey || ev.metaKey);
  };
  dom.addEventListener('pointerdown', down);
  dom.addEventListener('pointerup', up);
  return () => {
    dom.removeEventListener('pointerdown', down);
    dom.removeEventListener('pointerup', up);
  };
}

/** Id guardado no objeto clicado ou em quem o contém. */
export function pickedId(object: THREE.Object3D | null): string | null {
  for (let o = object; o; o = o.parent) if (typeof o.userData.pickId === 'string') return o.userData.pickId;
  return null;
}

/** Primeiro ponto atingido, ignorando linhas de aresta e marcadores. */
export const firstSolidHit = (ray: THREE.Raycaster, roots: THREE.Object3D[]): THREE.Intersection | undefined =>
  ray.intersectObjects(roots, true).find((hit) => hit.object instanceof THREE.Mesh && !hit.object.userData.noPick);

/** O usuário está digitando em um campo ou editor? */
export const isTyping = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

/** Olha para o mesmo ponto a partir de outro lado, sem mudar a distância. */
export function lookFrom(camera: THREE.Camera, controls: OrbitControls, direction: [number, number, number]): void {
  const distance = camera.position.distanceTo(controls.target);
  // Exatamente de cima, a câmera não sabe qual lado é a frente
  const dir = new THREE.Vector3(...direction).add(new THREE.Vector3(0, 0, direction[1] ? 0.001 : 0)).normalize();
  camera.position.copy(controls.target).addScaledVector(dir, distance);
  controls.update();
}

const fmt = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');

/** Texto da medida durante o arraste. */
export function describeMove(object: THREE.Object3D, mode: GizmoMode): string {
  const { position: p, rotation: r } = object;
  return mode === 'rotate'
    ? `X ${Math.round(THREE.MathUtils.radToDeg(r.x))}°  Y ${Math.round(THREE.MathUtils.radToDeg(r.y))}°  Z ${Math.round(THREE.MathUtils.radToDeg(r.z))}°`
    : `X ${fmt(p.x)}  Y ${fmt(p.y)}  Z ${fmt(p.z)} mm`;
}

/** Posição e rotação do objeto arredondadas para guardar no projeto. */
export function readPose(object: THREE.Object3D): {
  positionMm: [number, number, number];
  rotationDeg: [number, number, number];
} {
  const round = (v: number) => Number(v.toFixed(1)) + 0;
  const deg = (v: number) => Math.round(THREE.MathUtils.radToDeg(v)) + 0;
  const { position: p, rotation: r } = object;
  return { positionMm: [round(p.x), round(p.y), round(p.z)], rotationDeg: [deg(r.x), deg(r.y), deg(r.z)] };
}
