import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CATALOG_BY_ID } from '@lacor/catalog';
import type { House } from '../challenges/houseScene.js';
import { useOf } from '../challenges/parts.js';
import { spotOf, spotsIn, type Device, type HouseState, type SceneId, type SpotId } from '../challenges/places.js';
import { BUILD_SCENE } from '../challenges/sceneBuild.js';
import type { Pick } from '../challenges/types.js';
import { buildComponentMesh } from '../scene/componentBuilders.js';
import { disposeObjectTree } from '../scene/disposeUtils.js';
import { createFrameLoop, type FrameLoop } from '../scene/frameLoop.js';
import { mergePart } from '../scene/mergeStatic.js';
import { applyStudioLight } from '../scene/studioLight.js';

/** Peças reais têm poucos centímetros: no cenário elas aparecem maiores, para dar para ver. */
const SENSOR_SIZE_M = 0.36;

interface HouseViewProps {
  scene: SceneId;
  /** Sensores no lugar escolhido. */
  placed: Array<Partial<Pick>>;
  /** Lugares clicáveis; sem isto, o cenário só mostra. */
  onSpot?: (spot: SpotId) => void;
  chosen?: SpotId;
  /** Chamado a cada quadro: devolve como o cenário está agora. */
  live: (dt: number) => { house: HouseState; devices: Partial<Record<Device, number>>; moving: boolean };
}

interface View {
  house: House;
  sensors: THREE.Group;
  loop: FrameLoop;
}

/** Um cenário em 3D: arrastar gira, a roda aproxima, e os pontos são botões de verdade. */
export function HouseView({ scene: sceneId, placed, onSpot, chosen, live }: HouseViewProps) {
  const host = useRef<HTMLDivElement | null>(null);
  const pins = useRef<Partial<Record<SpotId, HTMLButtonElement | null>>>({});
  const view = useRef<View | null>(null);
  const liveRef = useRef(live);
  liveRef.current = live;
  const [failed, setFailed] = useState(false);
  const spots = useMemo(() => spotsIn(sceneId), [sceneId]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true });
    } catch {
      setFailed(true);
      return;
    }
    el.prepend(renderer.domElement);
    renderer.domElement.style.touchAction = 'none';
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
    const sun = applyStudioLight(scene, renderer, { extent: 8.4, exposure: 0.95 });
    const house = BUILD_SCENE[sceneId]();
    scene.add(house.root);
    scene.background = house.sky.color;
    const sensors = new THREE.Group();
    scene.add(sensors);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = false;
    controls.minAzimuthAngle = -0.95;
    controls.maxAzimuthAngle = 0.95;
    controls.minPolarAngle = 0.75;
    controls.maxPolarAngle = 1.48;
    const base = new THREE.Vector3(2.2, 3.4, 11.5).normalize();
    /** Tela estreita precisa de mais distância para o cenário inteiro caber. */
    const place = (aspect: number) => {
      const distance = Math.max(13.5, (sceneId === 'casa' ? 25.5 : 28.5) / Math.max(aspect, 0.55));
      controls.target.set(0, 1.1, -0.2);
      camera.position.copy(controls.target).addScaledVector(base, distance);
      controls.minDistance = 3.5;
      controls.maxDistance = distance * 1.15;
      controls.update();
    };

    const at = new THREE.Vector3();
    const placePins = () => {
      const { clientWidth: w, clientHeight: h } = el;
      for (const id of spots) {
        const pin = pins.current[id];
        if (!pin) continue;
        at.set(...spotOf(id).at).project(camera);
        pin.style.transform = `translate(${((at.x + 1) / 2) * w}px, ${((1 - at.y) / 2) * h}px) translate(-50%, -50%)`;
      }
    };
    const loop = createFrameLoop({
      renderer,
      visible: () => el.clientWidth > 0 && el.clientHeight > 0,
      draw: (now, dt) => {
        const { house: state, devices, moving } = liveRef.current(dt);
        const alive = house.update(state, devices, dt, now);
        sun.intensity = house.sky.sun;
        scene.environmentIntensity = house.sky.ambient;
        renderer.render(scene, camera);
        placePins();
        return alive || moving;
      },
    });
    controls.addEventListener('change', () => loop.look(1));
    loop.prepare(scene, camera);
    view.current = { house, sensors, loop };
    let shape = 0;
    const resize = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (Math.abs(camera.aspect - shape) > 0.05) place(camera.aspect);
      shape = camera.aspect;
      loop.resize(w, h);
    });
    resize.observe(el);
    return () => {
      loop.stop();
      resize.disconnect();
      controls.dispose();
      disposeObjectTree(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      view.current = null;
    };
  }, [sceneId, spots]);

  const key = placed.map((p) => `${p.part}@${p.spot}`).join();
  useEffect(() => {
    const v = view.current;
    if (!v) return;
    disposeObjectTree(v.sensors);
    v.sensors.clear();
    for (const { part, spot } of placed) {
      if (!part || !spot) continue;
      const { componentId } = useOf(part);
      const manifest = CATALOG_BY_ID[componentId];
      const body = buildComponentMesh({
        part: { instanceId: part, componentId, label: '', positionMm: [0, 0], rotationDeg: 0, attrs: { ...manifest.defaultAttrs } },
        manifest,
        selected: false,
        alert: 'none',
        viewMode: '3d',
        baseYOffsetMm: 0,
      });
      mergePart(body);
      const { width, depth, height } = manifest.physical.dimensionsMm;
      const holder = new THREE.Group();
      holder.add(body);
      holder.scale.setScalar(SENSOR_SIZE_M / Math.max(width, depth, height, 14));
      holder.position.set(...spotOf(spot).at);
      // De pé na parede; deitado no telhado, como fica de verdade
      holder.rotation.x = spot === 'telhado' ? 0.27 : 1.05;
      v.sensors.add(holder);
    }
    v.loop.wake(3);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, sceneId]);

  useEffect(() => view.current?.loop.wake(2));

  return (
    <div ref={host} className="relative w-full h-full min-h-0 overflow-hidden select-none" data-testid="house-view">
      {failed && <p className="absolute inset-0 grid place-items-center px-6 text-center text-[13px] text-ink-2">Este navegador não abriu a cena 3D. Você ainda pode escolher os lugares na lista.</p>}
      {onSpot &&
        spots.map((id) => {
          const active = chosen === id;
          return (
            <button
              key={id}
              ref={(el) => void (pins.current[id] = el)}
              type="button"
              data-testid={`spot-${id}`}
              aria-pressed={active}
              aria-label={spotOf(id).name}
              title={spotOf(id).name}
              onClick={() => onSpot(id)}
              className="group absolute left-0 top-0 w-10 h-10 grid place-items-center"
            >
              <span className={`rounded-full border-2 border-white shadow-lg ${active ? 'w-11 h-11 border-[3px] border-accent-solid! bg-transparent' : 'w-4 h-4 bg-black/50 group-hover:bg-accent-solid group-hover:w-5 group-hover:h-5'}`} />
              <span className={`pointer-events-none absolute top-9 whitespace-nowrap px-1.5 py-0.5 rounded bg-black/75 text-white text-[12px] ${active ? '' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'}`}>
                {spotOf(id).name}
              </span>
            </button>
          );
        })}
    </div>
  );
}
