import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { DEFAULT_ARENA_CONFIG } from '@lacor/physics-arena';
import type { RaceRun } from '@lacor/schema';
import { arenaConfigOf, sanitizeLego } from '../lego/config.js';
import { poseAt, resultText, runSeconds } from '../race/run.js';
import { disposeObjectTree } from '../scene/disposeUtils.js';
import { createFrameLoop } from '../scene/frameLoop.js';
import { buildLegoRobot } from '../scene/legoRobot.js';
import { mergeStatic } from '../scene/mergeStatic.js';
import { buildArenaStageMesh } from '../scene/robotArenaBuilder.js';
import { applyStudioLight } from '../scene/studioLight.js';

/** Altura do centro do robô parado, igual à da aba EV3 e SPIKE. */
const GROUND_MM = 44.3;
const GAP_MM = 160;
const PANEL_MS = 100;
const SPEEDS = [1, 2, 4];

export interface Lane {
  run: RaceRun;
  name: string;
  color: string;
}

/** Repete uma ou duas corridas ao mesmo tempo, cada robô na sua pista. */
export function RaceReplay({ lanes, track, onEnd }: { lanes: Lane[]; track: string; onEnd: () => void }) {
  const box = useRef<HTMLDivElement | null>(null);
  const [clock, setClock] = useState(0);
  const [speed, setSpeed] = useState(1);
  const live = useRef({ speed, skip: false });
  live.current.speed = speed;
  const end = useRef(onEnd);
  end.current = onEnd;
  const length = Math.max(...lanes.map((l) => runSeconds(l.run)));

  useEffect(() => {
    const host = box.current;
    if (!host) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#141820');
    const camera = new THREE.PerspectiveCamera(40, 1, 10, 20000);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    host.appendChild(renderer.domElement);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.maxPolarAngle = Math.PI / 2 - 0.05;

    const wide = host.clientWidth >= host.clientHeight;
    const size = new THREE.Vector3();
    const all = new THREE.Box3();
    const runners = lanes.map(({ run, color }, i) => {
      const lego = { ...sanitizeLego(run.look), track };
      const { root } = buildArenaStageMesh({ ...DEFAULT_ARENA_CONFIG, ...arenaConfigOf(lego) });
      mergeStatic(root, []);
      const area = new THREE.Box3().setFromObject(root);
      area.getSize(size);
      const lane = new THREE.Group();
      // Tela larga: uma ao lado da outra. Celular em pé: uma acima da outra
      const away = i * ((wide ? size.x : size.z) + GAP_MM);
      lane.position.set(wide ? away : 0, 0, wide ? 0 : away);
      const mesh = buildLegoRobot(lego, GROUND_MM);
      const ring = new THREE.Mesh(new THREE.RingGeometry(165, 195, 48), new THREE.MeshBasicMaterial({ color }));
      ring.rotation.x = -Math.PI / 2;
      lane.add(root, mesh.root, ring);
      scene.add(lane);
      all.union(area.translate(lane.position));
      return { run, mesh, ring, last: null as THREE.Vector3 | null };
    });
    all.getSize(size);
    applyStudioLight(scene, renderer, { extent: Math.max(size.x, size.z) * 0.6, exposure: 0.9 });
    const center = all.getCenter(new THREE.Vector3()).setY(0);

    const [q0, q1] = [new THREE.Quaternion(), new THREE.Quaternion()];
    const ahead = new THREE.Vector3();
    const place = (sec: number) => {
      for (const r of runners) {
        const { from, to, mix } = poseAt(r.run, sec);
        const at = (k: number) => from[k] + (to[k] - from[k]) * mix;
        const { root } = r.mesh;
        root.position.set(at(0), sec === 0 ? GROUND_MM : at(1), at(2));
        root.quaternion.slerpQuaternions(q0.set(from[3], from[4], from[5], from[6]).normalize(), q1.set(to[3], to[4], to[5], to[6]).normalize(), mix);
        r.mesh.setArm(at(7));
        r.mesh.setClaw(at(8));
        if (r.last) {
          const rolled = root.position.clone().sub(r.last).dot(ahead.set(0, 0, -1).applyQuaternion(root.quaternion)) / 28;
          r.mesh.spin(-1, -rolled);
          r.mesh.spin(1, -rolled);
        }
        r.last = root.position.clone();
        r.ring.position.set(root.position.x, root.position.y - GROUND_MM + 4, root.position.z);
      }
    };

    let sec = -1;
    let shownAt = 0;
    let over = false;
    const loop = createFrameLoop({
      renderer,
      visible: () => host.clientWidth > 0 && host.clientHeight > 0,
      draw: (now, dt) => {
        if (!over) {
          sec = live.current.skip ? length : Math.min(length, sec + dt * live.current.speed);
          place(Math.max(0, sec));
          if (now - shownAt > PANEL_MS || sec >= length) {
            shownAt = now;
            setClock(Math.max(0, sec));
          }
          if (sec >= length) {
            over = true;
            end.current();
          }
        }
        renderer.render(scene, camera);
        return !over;
      },
    });
    controls.addEventListener('change', () => loop.look(2));
    place(0);

    const frame = () => {
      const { clientWidth: w, clientHeight: h } = host;
      if (!w || !h) return;
      camera.aspect = w / h;
      const half = Math.tan((camera.fov * Math.PI) / 360);
      // Visto de cima e de frente: cabe a largura, e a profundidade encurtada pela inclinação
      // A borda da frente fica mais perto da câmera e aparece maior
      const far = Math.max(size.x / 2 / (half * camera.aspect) + size.z * 0.25, ((size.z / 2) * 0.95) / half + size.z * 0.1) * 1.03;
      camera.position.set(center.x, far * 0.87, center.z + far * 0.5);
      controls.target.copy(center);
      controls.minDistance = 300;
      controls.maxDistance = far * 1.6;
      camera.updateProjectionMatrix();
      controls.update();
      loop.resize(w, h);
    };
    const resize = new ResizeObserver(frame);
    resize.observe(host);
    loop.prepare(scene, camera);
    return () => {
      loop.stop();
      resize.disconnect();
      controls.dispose();
      disposeObjectTree(scene);
      scene.environment?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  const over = clock >= length;
  return (
    <div className="flex-1 min-h-0 min-w-0 flex flex-col" data-testid="race-replay">
      <div ref={box} role="img" aria-label="As corridas em 3D. Arraste para girar." className="relative flex-1 min-h-[200px] overflow-hidden [&>canvas]:absolute [&>canvas]:inset-0" />
      <div className="flex border-t border-line shrink-0">
        {lanes.map(({ run, name, color }, i) => {
          const done = clock >= runSeconds(run);
          return (
            <section key={i} aria-label={name} className={`flex-1 min-w-0 px-4 py-2 ${i ? 'border-l border-line' : ''}`}>
              <p className="flex items-center gap-2 min-w-0">
                <i className="w-3 h-3 rounded-full shrink-0" style={{ background: color }} />
                <span className="truncate font-medium">{name}</span>
              </p>
              {run.name !== name && <p className="text-ink-2 truncate">{run.name}</p>}
              <p className="text-[18px] tabular-nums">{done ? (run.ms === null ? `Parou em ${Math.floor(run.progress / 10)}%` : resultText(run)) : `${clock.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`}</p>
            </section>
          );
        })}
      </div>
      {!over && (
        <div role="group" aria-label="Velocidade" className="px-4 pb-3 flex gap-1.5 shrink-0">
          {SPEEDS.map((s) => (
            <button key={s} type="button" aria-pressed={speed === s} onClick={() => setSpeed(s)} className={`min-h-9 px-3 rounded ${speed === s ? 'bg-raised font-medium' : 'text-ink-2 hover:text-ink'}`}>
              {s}×
            </button>
          ))}
          <button type="button" data-testid="race-skip" onClick={() => (live.current.skip = true)} className="min-h-9 px-3 rounded text-ink-2 hover:text-ink">
            Ir para o resultado
          </button>
        </div>
      )}
    </div>
  );
}
