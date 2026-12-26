import * as THREE from 'three';
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { SLOT_LIMITS, parsePick, pickId, type Pick } from '../lego/freeBuild.js';
import type { RobotLayout } from '../lego/parts.js';
import { firstSolidHit, onSceneClick, pickedId } from './directEdit.js';
import type { LegoRobotVisual } from './legoRobot.js';

export interface FreeBuildTool {
  /** Mostra as alças na peça escolhida; chamado também quando o robô é redesenhado. */
  show: (visual: LegoRobotVisual | null, layout: RobotLayout | null, pick: Pick | null, stepMm: number) => void;
  dispose: () => void;
}

/** Clicar em uma peça do robô e arrastar pelas setas, de passo em passo. */
export function createFreeBuildTool({
  scene,
  eye,
  dom,
  controls,
  wake,
  onPick,
  onMove,
}: {
  scene: THREE.Scene;
  eye: THREE.Camera;
  dom: HTMLElement;
  controls: OrbitControls;
  wake: () => void;
  onPick: (pick: Pick | null) => void;
  onMove: (pick: Pick, delta: [number, number, number]) => void;
}): FreeBuildTool {
  const gizmo = new TransformControls(eye, dom);
  gizmo.setSize(0.7);
  // Alinhado com o robô, mesmo que ele esteja virado na pista
  gizmo.setSpace('local');
  const helper = gizmo.getHelper();
  scene.add(helper);
  const handle = new THREE.Object3D();
  const outline = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#338ced', depthTest: false }));
  outline.renderOrder = 10;
  handle.add(outline);
  // O passo conta a partir de onde a peça está, e não de uma grade fixa
  const anchor = new THREE.Object3D();
  anchor.add(handle);
  let current: { visual: LegoRobotVisual; pick: Pick; mesh: THREE.Object3D | undefined; meshFrom: THREE.Vector3 } | null = null;
  let editing: LegoRobotVisual | null = null;

  gizmo.addEventListener('dragging-changed', (e) => (controls.enabled = !e.value));
  gizmo.addEventListener('change', wake);
  gizmo.addEventListener('objectChange', () => {
    if (current?.mesh) current.mesh.position.copy(current.meshFrom).add(handle.position);
  });
  gizmo.addEventListener('mouseUp', () => {
    if (!current) return;
    const { x, y, z } = handle.position;
    if (handle.position.length() > 0.01) onMove(current.pick, [x, y, z]);
  });
  const stopClicks = onSceneClick(dom, eye, gizmo, (ray) => {
    if (!editing) return;
    const hit = firstSolidHit(ray, [editing.root]);
    const id = pickedId(hit?.object ?? null);
    onPick(id === null ? null : parsePick(id));
  });

  return {
    show: (visual, layout, pick, stepMm) => {
      gizmo.detach();
      anchor.removeFromParent();
      current = null;
      editing = visual;
      const id = pick === null ? null : pickId(pick);
      const part = layout?.parts.find((p) => (p.extra === undefined ? p.slot : pickId(p.extra)) === id);
      if (visual && part && pick !== null && id !== null) {
        const mesh = visual.pickable.get(id);
        anchor.position.set(...part.at);
        handle.position.set(0, 0, 0);
        visual.body.add(anchor);
        outline.geometry.dispose();
        outline.geometry = new THREE.EdgesGeometry(new THREE.BoxGeometry(...(part.size.map((v) => v + 1.5) as [number, number, number])));
        current = { visual, pick, mesh, meshFrom: mesh?.position.clone() ?? new THREE.Vector3() };
        gizmo.setTranslationSnap(stepMm);
        const free = (k: number) => typeof pick === 'number' || SLOT_LIMITS[pick][k][1] > SLOT_LIMITS[pick][k][0];
        [gizmo.showX, gizmo.showY, gizmo.showZ] = [free(0), free(1), free(2)];
        gizmo.attach(handle);
      }
      wake();
    },
    dispose: () => {
      stopClicks();
      gizmo.detach();
      gizmo.dispose();
      helper.removeFromParent();
      outline.geometry.dispose();
      outline.material.dispose();
    },
  };
}
