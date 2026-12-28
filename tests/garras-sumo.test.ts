import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  DEFAULT_SUMO_BUILD, SUMO_FRONTS, SUMO_FRONT_IDS, SumoDuel, frontBackMm, sumoFrontId, sumoProblems, sumoSpec,
  type DuelDriver, type DuelEyes, type SumoBuild, type SumoFrontId,
} from '@lacor/physics-arena';
import { SumoBuildSchema } from '@lacor/schema';
import { buildSumoRobot, openFront } from '../apps/web/src/sumo/robotMesh.js';
import { HOUSE_ROBOTS } from '../apps/web/src/sumo/robots.js';
import { fakeCanvas } from './helpers/desenho.js';

const before = (globalThis as { document?: unknown }).document;
beforeAll(fakeCanvas);
afterAll(() => void Object.assign(globalThis, { document: before }));

const withFront = (front: SumoFrontId, more: Partial<SumoBuild> = {}): SumoBuild => ({ ...DEFAULT_SUMO_BUILD, ballastG: 180, ...more, front });
const push: DuelDriver = () => ({ left: 1, right: 1 });
const still: DuelDriver = () => ({ left: 0, right: 0 });
const sizeOf = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o, true).getSize(new THREE.Vector3());

/** Roda até alguém vencer ou o tempo acabar. */
async function run(a: SumoBuild, b: SumoBuild, seconds: number, drivers = { a: push, b: push }, seed = 3) {
  const duel = await SumoDuel.create({ a: { build: a }, b: { build: b } }, drivers, seed, 0);
  let [liftedA, liftedB] = [0, 0];
  for (let i = 0; i < seconds * 60 && !duel.winner && !duel.restart; i++) {
    duel.step();
    liftedA = Math.max(liftedA, duel.telemetry('a').lifted);
    liftedB = Math.max(liftedB, duel.telemetry('b').lifted);
  }
  const end = { winner: duel.winner, a: duel.pose('a'), b: duel.pose('b'), liftedA, liftedB };
  duel.dispose();
  return end;
}

describe('garras do sumô', () => {
  it('são 22, o pacote aceita todas e recusa uma inventada', () => {
    expect(SUMO_FRONT_IDS).toHaveLength(22);
    expect(new Set(SUMO_FRONT_IDS.map((id) => SUMO_FRONTS[id].name)).size).toBe(22);
    for (const front of SUMO_FRONT_IDS) expect(SumoBuildSchema.parse(withFront(front)).front, front).toBe(front);
    expect(SumoBuildSchema.safeParse({ ...DEFAULT_SUMO_BUILD, front: 'serra' }).success).toBe(false);
  });

  it('robô salvo antes das garras continua valendo, com a reta', () => {
    expect(SumoBuildSchema.safeParse(DEFAULT_SUMO_BUILD).success).toBe(true);
    expect(sumoFrontId(DEFAULT_SUMO_BUILD)).toBe('reta');
    expect(sumoSpec(withFront('reta'))).toEqual(sumoSpec({ ...DEFAULT_SUMO_BUILD, ballastG: 180 }));
    expect(sumoFrontId(withFront('garfo', { blade: 'nenhuma' }))).toBe('reta');
  });

  it('fechadas, cabem em 10 × 10 cm e não furam o chão', () => {
    for (const front of SUMO_FRONT_IDS) for (const bladeDeg of [15, 25, 60]) for (const lengthMm of [70, 100]) {
      const { root } = buildSumoRobot(withFront(front, { bladeDeg, lengthMm }), '#2563eb');
      const size = sizeOf(root);
      const which = `${front} ${bladeDeg}° ${lengthMm} mm`;
      expect(size.x, which).toBeLessThanOrEqual(100.5);
      expect(size.z, which).toBeLessThanOrEqual(lengthMm + 0.5);
      expect(new THREE.Box3().setFromObject(root, true).min.y, which).toBeGreaterThanOrEqual(-19.1);
    }
  }, 20_000);

  it('o contorno desenhado é o que encosta', () => {
    const ray = new THREE.Raycaster();
    ray.layers.enableAll();
    for (const front of SUMO_FRONT_IDS) {
      const { root } = buildSumoRobot(withFront(front, { bladeGapMm: 0 }), '#2563eb');
      root.updateMatrixWorld(true);
      for (const k of [-0.9, -0.5, 0, 0.5, 0.9]) {
        // Rente ao chão, de frente para o robô
        ray.set(new THREE.Vector3(k * 50 + 0.05, -18.45, -200), new THREE.Vector3(0, 0, 1));
        const hit = ray.intersectObject(root, true)[0];
        expect(hit, `${front} em ${k}`).toBeDefined();
        expect(Math.abs(hit.point.z + 50 - frontBackMm(SUMO_FRONTS[front].outline, k + 0.001)), `${front} em ${k}`).toBeLessThan(2.5);
      }
    }
  });

  it('a mesma luta dá o mesmo fim com qualquer garra', async () => {
    for (const front of SUMO_FRONT_IDS) {
      const [one, two] = [await run(withFront(front), withFront('reta'), 3), await run(withFront(front), withFront('reta'), 3)];
      expect(one, front).toEqual(two);
      expect(one.a.pos.every(Number.isFinite), front).toBe(true);
    }
  }, 60_000);

  it('o escudo quase não é erguido de frente; a reta é', async () => {
    const high = { bladeGapMm: 1.5 };
    const shield = await run(withFront('reta', { bladeGapMm: 0 }), withFront('escudo', high), 2);
    const flat = await run(withFront('reta', { bladeGapMm: 0 }), withFront('reta', high), 2);
    expect(flat.liftedB).toBeGreaterThan(0.6);
    expect(shield.liftedB).toBeLessThan(0.25);
  }, 20_000);

  it('os braços abrem depois da largada e alargam o robô', async () => {
    const duel = await SumoDuel.create({ a: { build: withFront('bracos') }, b: { build: withFront('reta') } }, { a: still, b: still }, 1, 0);
    expect(duel.pose('a').open).toBe(0);
    for (let i = 0; i < 40; i++) duel.step();
    expect(duel.pose('a').open).toBe(1);
    duel.dispose();
    const mesh = buildSumoRobot(withFront('bracos'), '#2563eb');
    openFront(mesh, 1);
    expect(sizeOf(mesh.root).x).toBeGreaterThan(155);
  });

  it('as bandeiras aparecem no sensor de quem está ao lado do robô', async () => {
    const seen = async (front: SumoFrontId) => {
      let count = 0;
      for (let seed = 1; seed <= 12; seed++) {
        let eyes: DuelEyes | null = null;
        const watch: DuelDriver = (s) => ((eyes = s.eyes), { left: 0.25, right: -0.25 });
        const duel = await SumoDuel.create({ a: { build: withFront(front) }, b: { build: withFront('reta') } }, { a: still, b: watch }, seed, 0);
        for (let i = 0; i < 150; i++) {
          duel.step();
          if (eyes!.frontL || eyes!.frontR) count += 1;
        }
        duel.dispose();
      }
      return count;
    };
    expect(await seen('bandeiras')).toBeGreaterThan((await seen('reta')) * 1.2);
  });

  it('os robôs da casa mostram todas as garras e quase nenhuma se repete', () => {
    const used = HOUSE_ROBOTS.filter((r) => r.build.blade !== 'nenhuma').map((r) => sumoFrontId(r.build));
    expect(new Set(used).size).toBe(used.length);
    expect([...used].sort()).toEqual([...SUMO_FRONT_IDS].sort());
    for (const r of HOUSE_ROBOTS) expect(sumoProblems(r.build), r.name).toEqual([]);
  });
});
