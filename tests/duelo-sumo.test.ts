import { describe, expect, it } from 'vitest';
import { DEFAULT_SUMO_BUILD, DUEL_IDLE_SEC, SumoDuel, duelScore, type DuelBody, type DuelDriver, type DuelWinner } from '@lacor/physics-arena';
import { DuelRobotSchema, type DuelRobot } from '@lacor/schema';
import { PROJECT_TEMPLATES, buildProjectFromTemplate } from '../apps/web/src/project/templates.js';
import { duelBody, duelDriver, packDuelRobot, readDuelRobot } from '../apps/web/src/sim/duelRobot.js';

const template = async (id: string) =>
  buildProjectFromTemplate(PROJECT_TEMPLATES.find((t) => t.id === id)!, { projectId: 'prj_x', now: '2026-01-01T00:00:00.000Z' });
const SPEC: DuelBody = { build: DEFAULT_SUMO_BUILD };
const still: DuelDriver = () => ({ left: 0, right: 0 });

/** Uma rodada até o fim, com os recomeços do juiz. */
async function fight(a: DuelBody, b: DuelBody, drivers: () => { a: DuelDriver; b: DuelDriver }, seed = 7, round = 0) {
  for (let attempt = 0; ; attempt++) {
    const duel = await SumoDuel.create({ a, b }, drivers(), seed, round, attempt);
    while (!duel.winner && !duel.restart) duel.step();
    const end = { winner: duel.winner as DuelWinner, reason: duel.reason, sec: duel.elapsedSec, attempt };
    duel.dispose();
    if (end.winner) return end;
  }
}
const robots = (a: DuelRobot, b: DuelRobot, seed: number, round = 0) =>
  fight(duelBody(a), duelBody(b), () => ({ a: duelDriver(a), b: duelDriver(b) }), seed, round);

describe('duelo entre duas pessoas', () => {
  it('as largadas mudam com a sala, a rodada e o lado', async () => {
    const poses = new Set<string>();
    for (const [seed, round] of [[1, 0], [1, 1], [2, 0]]) {
      const duel = await SumoDuel.create({ a: SPEC, b: SPEC }, { a: still, b: still }, seed, round);
      const [a, b] = [duel.pose('a'), duel.pose('b')];
      expect(a.pos[2]).toBeCloseTo(-b.pos[2]);
      poses.add(a.quat.join()).add(b.quat.join());
      duel.dispose();
    }
    expect(poses.size).toBe(6);
  });

  it('parados os dois, o juiz recomeça duas vezes e dá empate; quem se joga perde', async () => {
    const both = await fight(SPEC, SPEC, () => ({ a: still, b: still }));
    expect(both).toMatchObject({ winner: 'draw', reason: 'even', attempt: 2 });
    expect(both.sec).toBeLessThanOrEqual(DUEL_IDLE_SEC);
    const back: DuelDriver = () => ({ left: -1, right: -1 });
    expect(await fight(SPEC, SPEC, () => ({ a: back, b: still }), 3)).toMatchObject({ winner: 'b', reason: 'alone' });
  });

  it('o robô do modelo vence um parado', async () => {
    const sumo = packDuelRobot(await template('mini-sumo'));
    const asleep = { ...sumo, flash: btoa(String.fromCharCode(0xff, 0xcf)) }; // rjmp .-2
    const results = [];
    for (const seed of [11, 12, 13]) results.push(await robots(sumo, asleep, seed));
    expect(results.filter((r) => r.winner === 'a').length).toBeGreaterThanOrEqual(2);
  }, 60_000);

  it('a luta se repete igual no computador que recebeu os robôs', async () => {
    const sumo = packDuelRobot(await template('mini-sumo'));
    const sent = DuelRobotSchema.parse(JSON.parse(JSON.stringify(sumo)));
    const run = async (robot: DuelRobot) => {
      const duel = await SumoDuel.create({ a: duelBody(robot), b: duelBody(robot) }, { a: duelDriver(robot), b: duelDriver(robot) }, 5, 0);
      for (let i = 0; i < 240; i++) duel.step();
      const end = [duel.winner, duel.pose('a'), duel.pose('b')];
      duel.dispose();
      return end;
    };
    expect(await run(sent)).toEqual(await run(sumo));
  }, 60_000);

  it('o pacote enviado não leva o código nem o circuito', async () => {
    const project = await template('mini-sumo');
    const text = JSON.stringify(packDuelRobot(project));
    expect(text).not.toContain('ALCANCE_CM');
    expect(text).not.toContain('instanceId');
    expect(atob(JSON.parse(text).flash)).not.toContain('distancia');
  });

  it('explica por que um projeto não pode lutar', async () => {
    expect(() => packDuelRobot({ ...project0 })).toThrow('não tem um Arduino com código');
    const loose = await template('mini-sumo');
    loose.electronics.wires = [];
    expect(() => packDuelRobot(loose)).toThrow('não move as rodas');
    const heavy = await template('mini-sumo');
    heavy.arena.config.extraPayloadGrams = 900;
    expect(() => packDuelRobot(heavy)).toThrow('limite do mini-sumô');
  });

  it('recusa pacote adulterado', async () => {
    const good = packDuelRobot(await template('mini-sumo'));
    const { build, project } = good;
    for (const bad of [
      { v: 1 },
      { project: { ...project, massGrams: 9000 } },
      { project: { ...project, line: ['A0'] } },
      { build: { ...build, motor: 'turbo' } },
      { build: { ...build, widthMm: 180 } },
      { build: { ...build, bladeGapMm: -4 } },
      { flash: 'A'.repeat(50_000) },
    ]) {
      expect(DuelRobotSchema.safeParse({ ...good, ...bad }).success).toBe(false);
    }
    // Sem o peso do projeto, vale a inspeção das peças
    expect(() => readDuelRobot({ ...good, project: null, build: { ...build, ballastG: 350 } })).toThrow('regulamento');
  });

  it('placar', () => {
    expect(duelScore(['a', 'draw', 'a'])).toEqual({ a: 2, b: 0, winner: 'a' });
    expect(duelScore(['a', 'draw', 'b']).winner).toBe('draw');
  });
});
const project0 = await template('blank');
