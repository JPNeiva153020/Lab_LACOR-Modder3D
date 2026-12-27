import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { SumoBuild } from '@lacor/physics-arena';
import { applyStudioLight } from '../scene/studioLight.js';
import { disposeObjectTree } from '../scene/disposeUtils.js';
import { buildSumoRobot } from '../sumo/robotMesh.js';

/** O robô da oficina em 3D; muda junto com as peças. */
export function SumoPreview({ build, color }: { build: SumoBuild; color: string }) {
  const box = useRef<HTMLDivElement | null>(null);
  const view = useRef<{ scene: THREE.Scene; draw: () => void; robot: THREE.Object3D | null } | null>(null);

  useEffect(() => {
    const host = box.current;
    if (!host) return;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 5, 3000);
    camera.position.set(-190, 130, -250);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    host.appendChild(renderer.domElement);
    applyStudioLight(scene, renderer, { extent: 200, exposure: 0.95 });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(95, 64), new THREE.MeshStandardMaterial({ color: '#20242c', roughness: 0.8 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -19.2;
    floor.receiveShadow = true;
    scene.add(floor);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.minDistance = 180;
    controls.maxDistance = 520;
    const draw = () => renderer.render(scene, camera);
    controls.addEventListener('change', draw);
    view.current = { scene, draw, robot: null };
    const resize = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = host;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      draw();
    });
    resize.observe(host);
    return () => {
      resize.disconnect();
      controls.dispose();
      disposeObjectTree(scene);
      scene.environment?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      view.current = null;
    };
  }, []);

  useEffect(() => {
    const v = view.current;
    if (!v) return;
    if (v.robot) {
      v.scene.remove(v.robot);
      disposeObjectTree(v.robot);
    }
    v.robot = buildSumoRobot(build, color).root;
    v.scene.add(v.robot);
    v.draw();
  }, [build, color]);

  return <div ref={box} role="img" aria-label="Robô montado. Arraste para girar." className="w-full h-full min-h-0 cursor-grab" />;
}
