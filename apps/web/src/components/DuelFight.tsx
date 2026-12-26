import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  DEFAULT_ARENA_CONFIG,
  DUEL_ROUNDS,
  SumoDuel,
  duelScore,
  type DuelSide,
  type DuelWinner,
  type RobotArenaConfig,
} from '@lacor/physics-arena';
import type { DuelRobot } from '@lacor/schema';
import { applyStudioLight } from '../scene/studioLight.js';
import { disposeObjectTree } from '../scene/disposeUtils.js';
import { buildArenaRobotMesh, buildArenaStageMesh } from '../scene/robotArenaBuilder.js';
import { duelDriver } from '../sim/duelRobot.js';

const SIDES = ['a', 'b'] as const;
export const DUEL_COLORS: Record<DuelSide, string> = { a: '#2563eb', b: '#dc2626' };
const PAUSE_MS = 1500;
/** Em computador lento a luta passa devagar, em vez de travar a tela. O resultado é o mesmo. */
const FRAME_BUDGET_MS = 14;
const HIDDEN_TICK_MS = 1000;
const STAGE: RobotArenaConfig = { ...DEFAULT_ARENA_CONFIG, scenario: 'sumo_push', sumoRival: 'iniciante' };

interface Props {
  robots: Record<DuelSide, DuelRobot>;
  names: Record<DuelSide, string>;
  seed: number;
  onDone: (winner: DuelWinner) => void;
}

/** Roda e mostra a melhor de três. Não depende de nada além dos robôs e da semente. */
export function DuelFight({ robots, names, seed, onDone }: Props) {
  const box = useRef<HTMLDivElement | null>(null);
  const [rounds, setRounds] = useState<DuelWinner[]>([]);
  const [clock, setClock] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    const host = box.current;
    if (!host) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#141820');
    const camera = new THREE.PerspectiveCamera(42, 1, 5, 10_000);
    camera.position.set(760, 620, 0);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    host.appendChild(renderer.domElement);
    applyStudioLight(scene, renderer, { extent: 1200, exposure: 0.9 });
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 40, 0);
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 250;
    controls.maxDistance = 2400;

    const stage = buildArenaStageMesh(STAGE);
    if (stage.sumoCrateMesh) stage.root.remove(stage.sumoCrateMesh);
    scene.add(stage.root);
    const visuals = Object.fromEntries(
      SIDES.map((side) => {
        const visual = buildArenaRobotMesh({
          ...STAGE,
          showIrBar: true,
          showSumoBlade: true,
          showUltrasonicSensor: true,
          chassisColorOverride: DUEL_COLORS[side],
        });
        scene.add(visual.root);
        return [side, visual];
      }),
    ) as Record<DuelSide, ReturnType<typeof buildArenaRobotMesh>>;

    let alive = true;
    let frame = 0;
    let duel: SumoDuel | null = null;
    const results: DuelWinner[] = [];
    let last = performance.now();
    let owed = 0;
    let nextAt = 0;
    let starting = false;

    const start = async () => {
      starting = true;
      const next = await SumoDuel.create(robots, { a: duelDriver(robots.a), b: duelDriver(robots.b) }, seed, results.length);
      if (!alive) return next.dispose();
      duel?.dispose();
      duel = next;
      owed = 0;
      starting = false;
    };
    const fail = (err: unknown) => {
      alive = false;
      setError(err instanceof Error ? err.message : String(err));
    };

    const advance = (now: number) => {
      const dt = Math.min(1, (now - last) / 1000);
      last = now;
      if (duel && !starting) {
        if (!duel.winner) {
          owed += dt;
          const until = performance.now() + Math.max(FRAME_BUDGET_MS, dt * 500);
          try {
            while (owed >= 1 / 60 && !duel.winner && performance.now() < until) {
              duel.step();
              owed -= 1 / 60;
            }
          } catch (err) {
            return fail(err);
          }
          owed = Math.min(owed, 1 / 30);
          setClock(Math.floor(duel.elapsedSec));
          if (duel.winner) {
            results.push(duel.winner);
            setRounds([...results]);
            nextAt = now + PAUSE_MS;
          }
        } else if (now >= nextAt && nextAt > 0) {
          nextAt = 0;
          const { a, b, winner } = duelScore(results);
          if (results.length >= DUEL_ROUNDS || Math.max(a, b) > DUEL_ROUNDS / 2) done.current(winner);
          else void start().catch(fail);
        }
        for (const side of SIDES) {
          const { pos, quat, wheels } = duel.pose(side);
          const v = visuals[side];
          v.root.position.set(...pos);
          v.root.quaternion.set(...quat);
          v.leftWheel.rotation.x -= wheels[0] * dt;
          v.rightWheel.rotation.x -= wheels[1] * dt;
        }
      }
    };

    const tick = (now: number) => {
      if (!alive) return;
      frame = requestAnimationFrame(tick);
      advance(now);
      controls.update();
      renderer.render(scene, camera);
    };
    // Com a janela minimizada não há quadros, e o outro lado ficaria esperando o resultado.
    const hidden = setInterval(() => {
      if (alive && document.hidden) advance(performance.now());
    }, HIDDEN_TICK_MS);

    const resize = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = host;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resize.observe(host);
    void start().catch(fail);
    frame = requestAnimationFrame(tick);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      clearInterval(hidden);
      resize.disconnect();
      controls.dispose();
      disposeObjectTree(stage.root);
      for (const side of SIDES) disposeObjectTree(visuals[side].root);
      scene.environment?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      duel?.dispose();
    };
  }, [robots, seed]);

  const { a, b } = duelScore(rounds);
  const latest = rounds.at(-1);
  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <div className="p-3 flex items-center justify-center gap-4 text-[14px]" data-testid="duel-score">
        <span className="flex-1 min-w-0 flex items-center gap-2">
          <i className="w-3 h-3 rounded-full shrink-0" style={{ background: DUEL_COLORS.a }} />
          <span className="truncate">{names.a}</span>
        </span>
        <strong className="text-[20px] tabular-nums shrink-0">
          {a} × {b}
        </strong>
        <span className="flex-1 min-w-0 justify-end flex items-center gap-2">
          <span className="truncate">{names.b}</span>
          <i className="w-3 h-3 rounded-full shrink-0" style={{ background: DUEL_COLORS.b }} />
        </span>
      </div>
      <p role="status" className="pb-2 text-center text-[13px] text-ink-2 tabular-nums">
        {error
          ? `A luta parou: ${error}`
          : latest
            ? `Rodada ${rounds.length}: ${latest === 'draw' ? 'empate' : `${names[latest]} venceu`}`
            : `Rodada 1 · ${clock} s`}
      </p>
      <div ref={box} className="flex-1 min-h-0" />
    </div>
  );
}
