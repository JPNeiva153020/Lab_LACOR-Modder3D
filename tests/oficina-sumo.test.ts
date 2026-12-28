import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  DEFAULT_SUMO_BUILD,
  SUMO_LIMITS,
  SUMO_MAX_GRAMS,
  SumoDuel,
  sumoProblems,
  sumoSpec,
  type DuelDriver,
  type DuelWinner,
  type SumoBuild,
} from '@lacor/physics-arena';
import { SumoBuildSchema, SumoRobotSchema } from '@lacor/schema';
import { compileArduinoSubsetToAvr } from '@lacor/sim-kernel';
import { duelBody, duelDriver, packSumoRobot } from '../apps/web/src/sim/duelRobot.js';
import { mixWheels } from '../apps/web/src/sumo/controls.js';
import { buildSumoRobot } from '../apps/web/src/sumo/robotMesh.js';
import { HOUSE_ROBOTS } from '../apps/web/src/sumo/robots.js';
import { DEFAULT_STRATEGY, STRATEGY_TEXT, strategyCode, type SumoStrategy } from '../apps/web/src/sumo/strategy.js';
import { trainMatch, trainingTip } from '../apps/web/src/sumo/training.js';
import { fakeCanvas } from './helpers/desenho.js';

const before = (globalThis as { document?: unknown }).document;
beforeAll(fakeCanvas);
afterAll(() => void Object.assign(globalThis, { document: before }));
const house = (id: string) => HOUSE_ROBOTS.find((r) => r.id === `casa-${id}`)!;

async function round(a: SumoBuild, b: SumoBuild, drivers: () => { a: DuelDriver; b: DuelDriver }, seed: number, n = 0) {
  for (let attempt = 0; ; attempt++) {
    const duel = await SumoDuel.create({ a: { build: a }, b: { build: b } }, drivers(), seed, n, attempt);
    while (!duel.winner && !duel.restart) duel.step();
    const end = { winner: duel.winner as DuelWinner, reason: duel.reason };
    duel.dispose();
    if (end.winner) return end;
  }
}

describe('oficina de sumô', () => {
  it('os robôs da casa passam na inspeção e cabem em 10 × 10 cm', () => {
    for (const robot of HOUSE_ROBOTS) {
      expect(sumoProblems(robot.build), robot.name).toEqual([]);
      expect(SumoRobotSchema.safeParse(robot).success, robot.name).toBe(true);
      const size = new THREE.Box3().setFromObject(buildSumoRobot(robot.build, '#2563eb').root, true).getSize(new THREE.Vector3());
      expect(size.x, robot.name).toBeLessThanOrEqual(100.5);
      expect(size.z, robot.name).toBeLessThanOrEqual(100.5);
    }
  });

  it('o desenho não passa das medidas em nenhuma combinação extrema', () => {
    for (const widthMm of SUMO_LIMITS.widthMm)
      for (const lengthMm of SUMO_LIMITS.lengthMm)
        for (const wheelMm of SUMO_LIMITS.wheelMm)
          for (const bladeDeg of SUMO_LIMITS.bladeDeg)
            for (const motorCount of [2, 4] as const) {
              const build = { ...DEFAULT_SUMO_BUILD, widthMm, lengthMm, wheelMm, bladeDeg, motorCount, rearBlade: true, skirts: true };
              if (sumoProblems(build).length > 0) continue;
              const size = new THREE.Box3().setFromObject(buildSumoRobot(build, '#2563eb').root, true).getSize(new THREE.Vector3());
              expect(size.x, JSON.stringify(build)).toBeLessThanOrEqual(widthMm + 1);
              expect(size.z, JSON.stringify(build)).toBeLessThanOrEqual(lengthMm + 1);
            }
  });

  it('acima de 500 g não passa, e o limite do pacote é o mesmo da oficina', () => {
    const heavy = { ...DEFAULT_SUMO_BUILD, ballastG: 350 };
    expect(sumoSpec(heavy).massG).toBeGreaterThan(SUMO_MAX_GRAMS);
    expect(sumoProblems(heavy).length).toBeGreaterThan(0);
    expect(() => packSumoRobot({ name: 'x', build: heavy, strategy: DEFAULT_STRATEGY, code: null })).toThrow();
    for (const [key, [min, max]] of Object.entries(SUMO_LIMITS)) {
      for (const [value, ok] of [[min, true], [max, true], [min - 1, false], [max + 1, false]] as const) {
        expect(SumoBuildSchema.safeParse({ ...DEFAULT_SUMO_BUILD, [key]: value }).success, `${key} ${value}`).toBe(ok);
      }
    }
  });

  it('toda estratégia gera um código que compila', () => {
    const { opening, search, attack } = STRATEGY_TEXT;
    for (const o of Object.keys(opening))
      for (const s of Object.keys(search))
        for (const a of Object.keys(attack))
          for (const unstick of [true, false]) {
            const plan = { ...DEFAULT_STRATEGY, opening: o, search: s, attack: a, unstick } as SumoStrategy;
            for (const { build } of [house('aprendiz'), house('sentinela')]) {
              const result = compileArduinoSubsetToAvr(strategyCode(plan, build));
              expect(result.ok, result.ok ? '' : result.error).toBe(true);
            }
          }
  });

  it('erro no código próprio é explicado antes da luta', () => {
    expect(() => packSumoRobot({ ...house('navalha'), code: 'void setup() { nada }' })).toThrow('O código tem um erro');
  });

  it('teclado e alavanca viram potência das rodas', () => {
    expect(mixWheels(1, 0)).toEqual({ left: 1, right: 1 });
    expect(mixWheels(0, 1).left).toBeGreaterThan(0);
    expect(mixWheels(0, 1).right).toBeLessThan(0);
    const curve = mixWheels(1, 1);
    expect(curve.left).toBe(1);
    expect(curve.right).toBeLessThan(curve.left);
    expect(curve.right).toBeGreaterThan(0);
  });
});

describe('a luta tem empurrão de verdade', () => {
  const push: DuelDriver = () => ({ left: 1, right: 1 });
  // Garra reta: nela a folga até o chão aparece por inteiro
  const build: SumoBuild = { ...house('navalha').build, front: 'reta' };

  it('quem tem mais aderência empurra o outro para fora', async () => {
    const slippery: SumoBuild = { ...build, tire: 'plastico' };
    for (const seed of [1, 2, 3, 4]) expect(await round(build, slippery, () => ({ a: push, b: push }), seed)).toEqual({ winner: 'a', reason: 'pushed' });
  });

  it('a rampa mais baixa vence a de folga alta', async () => {
    const high: SumoBuild = { ...build, bladeGapMm: 2 };
    for (const seed of [1, 2, 3, 4]) expect((await round(high, build, () => ({ a: push, b: push }), seed)).winner).toBe('b');
  });

  it('nenhum lado do dojô leva vantagem', async () => {
    const wins = { a: 0, b: 0, draw: 0 };
    for (let seed = 1; seed <= 40; seed++) wins[(await round(build, build, () => ({ a: push, b: push }), seed * 97)).winner] += 1;
    // 40 sorteios justos ficam nesta faixa em mais de 99% das vezes
    expect(wins.a).toBeGreaterThanOrEqual(11);
    expect(wins.b).toBeGreaterThanOrEqual(11);
    expect(wins.draw).toBeLessThanOrEqual(4);
  }, 60_000);

  it.each([
    ['relampago', 'relampago'],
    ['sentinela', 'sentinela'],
    ['navalha', 'aprendiz'],
  ])('%s contra %s termina com alguém fora do dojô', async (one, two) => {
    const [a, b] = [packSumoRobot(house(one)), packSumoRobot(house(two))];
    const end = await round(duelBody(a).build, duelBody(b).build, () => ({ a: duelDriver(a), b: duelDriver(b) }), 21);
    expect(['pushed', 'alone']).toContain(end.reason);
    if (one !== two) expect(end.winner).toBe('a');
  }, 60_000);
});

describe('treino contra a casa', () => {
  it('dá sempre o mesmo resultado, e conta o placar', async () => {
    const [mine, rival] = [packSumoRobot(house('navalha')), packSumoRobot(house('aprendiz'))];
    const first = await trainMatch(mine, rival, 9);
    expect(first).toMatchObject({ won: 2, lost: 0, winner: 'a', losses: [] });
    expect(await trainMatch(mine, rival, 9)).toEqual(first);
  }, 60_000);

  it('a dica segue o motivo das derrotas', () => {
    const lost = (...losses: ('pushed' | 'alone' | 'judge')[]) => [{ won: 0, lost: losses.length, winner: 'b' as const, losses }];
    expect(trainingTip([{ won: 2, lost: 0, winner: 'a', losses: [] }])).toBeNull();
    expect(trainingTip(lost('alone', 'pushed'))).toContain('sai sozinho');
    expect(trainingTip(lost('pushed', 'pushed'))).toContain('empurrado');
    expect(trainingTip(lost('judge'))).toContain('juiz');
  });
});
