import { describe, expect, it } from 'vitest';
import { DEFAULT_SUMO_BUILD, EMPTY_MOUNTS, SUMO_MAX_GRAMS, SumoDuel, eyeGroups, freeSpot, looseMounts, mountProblems, sumoPieces, sumoProblems, sumoSpec, turnDirection, type SumoBuild, type SumoMounts } from '@lacor/physics-arena';
import { SumoRobotSchema } from '@lacor/schema';
import { packSumoRobot, duelBody, duelDriver } from '../apps/web/src/sim/duelRobot.js';
import { HOUSE_ROBOTS } from '../apps/web/src/sumo/robots.js';
import { DEFAULT_STRATEGY } from '../apps/web/src/sumo/strategy.js';
import { trainMatch } from '../apps/web/src/sumo/training.js';

const byHand = (b: SumoBuild, change: (m: SumoMounts) => void = () => undefined): SumoBuild => {
  const mounts = looseMounts(b);
  change(mounts);
  return { ...b, mounts, eyes: eyeGroups(mounts) };
};
const robot = (build: SumoBuild) => packSumoRobot({ name: 'x', build, strategy: DEFAULT_STRATEGY, code: null });

describe('montagem do robô de sumô peça por peça', () => {
  it('todo robô da casa pode ser solto em peças que cabem, com o mesmo peso', () => {
    for (const r of HOUSE_ROBOTS) {
      const b = byHand(r.build);
      expect(mountProblems(b, b.mounts!), r.name).toEqual([]);
      expect(sumoSpec(b).massG, r.name).toBeCloseTo(sumoSpec(r.build).massG, 0);
      expect(sumoSpec(b).massG).toBeLessThanOrEqual(SUMO_MAX_GRAMS);
      expect(SumoRobotSchema.parse({ ...r, build: b }).build).toEqual(b);
    }
  });

  it('do zero, diz o que falta e só passa quando está completo', () => {
    const b: SumoBuild = { ...DEFAULT_SUMO_BUILD, mounts: structuredClone(EMPTY_MOUNTS) };
    expect(sumoProblems(b)).toHaveLength(4);
    const m = b.mounts!;
    m.motors = true;
    m.battery = { x: 0, z: 12 };
    m.board = { x: 0, z: 14 };
    expect(sumoProblems(b)).toEqual(['Falta a ponte H, que liga a placa aos motores.']);
    m.driver = { x: 0, z: -14 };
    expect(sumoProblems(b)).toEqual([]);
    expect(() => robot(b)).not.toThrow();
  });

  it('recusa peça em cima de outra e fora do chassi', () => {
    const b = byHand(DEFAULT_SUMO_BUILD, (m) => (m.driver = { ...m.battery! }));
    expect(sumoProblems(b).join()).toMatch(/Bateria e ponte h estão no mesmo lugar/);
    const out = byHand(DEFAULT_SUMO_BUILD, (m) => (m.battery = { x: 45, z: 0 }));
    expect(sumoProblems(out).join()).toMatch(/fora do chassi/);
  });

  it('acha o lugar livre mais perto, ou avisa que não há', () => {
    const b = byHand(DEFAULT_SUMO_BUILD);
    const all = sumoPieces(b, b.mounts!);
    const battery = all.find((p) => p.id === 'battery')!;
    expect(freeSpot(b, { ...battery, id: 'driver' }, all)).not.toBeNull();
    expect(freeSpot(b, { ...battery, w: 98, d: 90 }, all)).toBeNull();
  });

  it('lastro fora do centro muda o equilíbrio, e o robô puxa para o lado', async () => {
    const heavy = byHand({ ...DEFAULT_SUMO_BUILD, blade: 'nenhuma', ballastG: 0 }, (m) => (m.weights = [{ x: 33, z: -20, grams: 150 }]));
    expect(sumoProblems(heavy)).toEqual([]);
    expect(sumoSpec(heavy).sideOffMm).toBeGreaterThan(8);
    const drift = async (build: SumoBuild) => {
      const [a, b] = [robot(build), robot(DEFAULT_SUMO_BUILD)];
      const duel = await SumoDuel.create({ a: duelBody(a), b: duelBody(b) }, { a: () => ({ left: 1, right: 1 }), b: () => ({ left: -1, right: -1 }) }, 3, 0);
      const q0 = duel.pose('a').quat[1];
      for (let i = 0; i < 9; i++) duel.step();
      const q1 = duel.pose('a').quat[1];
      duel.dispose();
      return Math.abs(q1 - q0);
    };
    const [bent, straight] = [await drift(heavy), await drift(byHand(DEFAULT_SUMO_BUILD))];
    expect(bent).toBeGreaterThan(straight * 2);
  });

  it('o sensor enxerga para onde foi virado', async () => {
    expect(turnDirection(0)).toEqual({ dx: 0, dz: -1 });
    expect(turnDirection(6)).toEqual({ dx: 1, dz: 0 });
    expect(turnDirection(12)).toEqual({ dx: 0, dz: 1 });
    expect(turnDirection(18)).toEqual({ dx: -1, dz: 0 });
    const sees = async (turn: number) => {
      const build = byHand(DEFAULT_SUMO_BUILD, (m) => (m.eyes = { frontL: { x: 0, z: -40, turn } }));
      const [a, b] = [robot(build), robot(DEFAULT_SUMO_BUILD)];
      const duel = await SumoDuel.create({ a: duelBody(a), b: duelBody(b) }, { a: duelDriver(a), b: duelDriver(b) }, 1, 0);
      for (let i = 0; i < 3; i++) duel.step();
      const seen = duel.telemetry('a').eyes.frontL;
      duel.dispose();
      return seen;
    };
    // Na primeira rodada os dois largam de frente
    expect(await sees(0)).toBe(true);
    expect(await sees(12)).toBe(false);
  });

  it('robô montado à mão luta e vence um iniciante', async () => {
    const mine = robot(byHand(HOUSE_ROBOTS.find((r) => r.id === 'casa-navalha')!.build));
    expect((await trainMatch(mine, packSumoRobot(HOUSE_ROBOTS[0]), 7)).winner).toBe('a');
  });
});
