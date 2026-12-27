import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  ArenaPhysicsEngine,
  DEFAULT_ARENA_CONFIG,
  DEFAULT_SUMO_BUILD,
  MINI_SUMO_MM,
  SumoDuel,
  defaultSumoHull,
  type DuelBody,
  type DuelDriver,
  type HullSlice,
  type RobotArenaConfig,
} from '@lacor/physics-arena';
import { buildArenaRobotMesh, buildMiniSumo, measureHull } from '../apps/web/src/scene/robotArenaBuilder.js';
import { fakeCanvas } from './helpers/desenho.js';

/** Quanto o motor de física deixa dois corpos se apertarem antes de separar. */
const SQUEEZE_MM = 2.5;

interface Pose {
  pos: readonly number[];
  quat: readonly number[];
}
type Flat = [number, number][];

/** Cantos de um trecho do robô, vistos de cima. */
const corners = ({ pos, quat }: Pose, { halfX, zFrom, zTo }: HullSlice): Flat => {
  const q = new THREE.Quaternion(...(quat as [number, number, number, number]));
  return [[-halfX, zFrom], [halfX, zFrom], [halfX, zTo], [-halfX, zTo]].map(([x, z]) => {
    const v = new THREE.Vector3(x, 0, z).applyQuaternion(q);
    return [v.x + pos[0], v.z + pos[2]];
  });
};

/** Quantos mm um retângulo entra no outro. Zero ou menos: não se cruzam. */
function overlap(a: Flat, b: Flat): number {
  let least = Infinity;
  for (const shape of [a, b]) {
    for (let i = 0; i < 4; i++) {
      const [p, q] = [shape[i], shape[(i + 1) % 4]];
      const size = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const axis = [(q[1] - p[1]) / size, (p[0] - q[0]) / size];
      const range = (s: Flat) => s.map(([x, z]) => x * axis[0] + z * axis[1]);
      const [ra, rb] = [range(a), range(b)];
      least = Math.min(least, Math.max(...ra) - Math.min(...rb), Math.max(...rb) - Math.min(...ra));
    }
  }
  return least;
}
const deepest = (a: Pose, sa: HullSlice[], b: Pose, sb: HullSlice[]) =>
  Math.max(...sa.flatMap((x) => sb.map((y) => overlap(corners(a, x), corners(b, y)))));

const MINI: HullSlice[] = [{ halfX: MINI_SUMO_MM.width / 2, zFrom: -MINI_SUMO_MM.depth / 2, zTo: MINI_SUMO_MM.depth / 2 }];
const before = (globalThis as { document?: unknown }).document;
beforeAll(fakeCanvas);
afterAll(() => void Object.assign(globalThis, { document: before }));

describe('o que aparece na tela é o que encosta', () => {
  it('o mini-sumô desenhado cabe no tamanho do regulamento', () => {
    const box = new THREE.Box3().setFromObject(buildMiniSumo('#2563eb').root, true);
    const size = box.getSize(new THREE.Vector3());
    expect(size.x).toBeGreaterThan(98);
    expect(size.x).toBeLessThanOrEqual(100.5);
    expect(size.z).toBeGreaterThan(98);
    expect(size.z).toBeLessThanOrEqual(100.5);
    expect(box.min.y).toBeGreaterThanOrEqual(-MINI_SUMO_MM.height / 2 - 0.1);
  });

  it.each([{ showSumoBlade: true }, { showIrBar: true, showSumoBlade: false }, { showIrBar: false, showSumoBlade: false }])(
    'o contorno padrão da Arena acompanha o desenho: %o',
    (parts) => {
      const cfg: RobotArenaConfig = { ...DEFAULT_ARENA_CONFIG, scenario: 'sumo_push', ...parts };
      const drawn = measureHull(buildArenaRobotMesh(cfg).root);
      defaultSumoHull(cfg).forEach((slice, i) => {
        for (const key of ['halfX', 'zFrom', 'zTo'] as const) expect(Math.abs(slice[key] - drawn[i][key])).toBeLessThan(5);
      });
    },
  );

  it('no duelo, os robôs se tocam e não se atravessam', async () => {
    const spec: DuelBody = { build: DEFAULT_SUMO_BUILD };
    let deep = -Infinity;
    for (let seed = 1; seed <= 12; seed++) {
      // Vão de encontro um ao outro, girando de leve para bater em vários ângulos
      const charge = (k: number): DuelDriver => ({ distanceCm, line }) =>
        line.includes(0) ? { left: -1, right: -0.6 } : distanceCm < 60 ? { left: 1, right: 1 } : { left: 0.5 * k, right: -0.5 * k };
      const duel = await SumoDuel.create({ a: spec, b: spec }, { a: charge(1), b: charge(seed % 2 ? 1 : -1) }, seed, 0);
      while (!duel.winner && !duel.restart) {
        duel.step();
        if (!duel.winner) deep = Math.max(deep, deepest(duel.pose('a'), MINI, duel.pose('b'), MINI));
      }
      duel.dispose();
    }
    expect(deep).toBeGreaterThan(-1);
    expect(deep).toBeLessThan(SQUEEZE_MM);
  }, 60_000);

  it.each(['iniciante', 'competidor', 'box'] as const)('na Arena, o robô não atravessa: %s', async (sumoRival) => {
    const cfg = { ...DEFAULT_ARENA_CONFIG, scenario: 'sumo_push', controlMode: 'auto', sumoRival, showSumoBlade: true, extraPayloadGrams: 300, motorId: 'n20_200rpm' } as RobotArenaConfig;
    const engine = new ArenaPhysicsEngine(cfg);
    await engine.init();
    const hull = measureHull(buildArenaRobotMesh(cfg).root);
    engine.setRobotHull(hull);
    const rival = sumoRival === 'box' ? [{ halfX: 55, zFrom: -55, zTo: 55 }] : MINI;
    let deep = -Infinity;
    for (let i = 0; i < 60 * 20; i++) {
      const t = engine.step(1 / 60);
      // Fora do dojô um pode cair por cima do outro
      if (t.sumoResult || t.sumoBoxPushedOut) break;
      deep = Math.max(deep, deepest({ pos: t.posMm, quat: t.quat }, hull, { pos: t.sumoBoxPosMm!, quat: t.sumoBoxQuat! }, rival));
    }
    engine.dispose();
    expect(deep).toBeGreaterThan(-1);
    expect(deep).toBeLessThan(SQUEEZE_MM);
  });
});
