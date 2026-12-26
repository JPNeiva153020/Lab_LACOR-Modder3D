import { describe, expect, it } from 'vitest';
import { SumoDuel, duelScore, type DuelBody, type DuelDriver, type DuelWinner } from '@lacor/physics-arena';
import { DuelRobotSchema, type DuelRobot } from '@lacor/schema';
import { PROJECT_TEMPLATES, buildProjectFromTemplate } from '../apps/web/src/project/templates.js';
import { duelDriver, packDuelRobot } from '../apps/web/src/sim/duelRobot.js';

const template = async (id: string) =>
  buildProjectFromTemplate(PROJECT_TEMPLATES.find((t) => t.id === id)!, { projectId: 'prj_x', now: '2026-01-01T00:00:00.000Z' });
const SPEC: DuelBody = { motorId: 'n20_200rpm', batteryId: 'lipo_2s', massGrams: 400 };
const still: DuelDriver = () => ({ left: 0, right: 0 });

async function fight(a: DuelBody, b: DuelBody, drivers: { a: DuelDriver; b: DuelDriver }, seed = 7, round = 0) {
  const duel = await SumoDuel.create({ a, b }, drivers, seed, round);
  while (!duel.winner) duel.step();
  const end = { winner: duel.winner as DuelWinner, sec: duel.elapsedSec, a: duel.pose('a'), b: duel.pose('b') };
  duel.dispose();
  return end;
}
const robots = (a: DuelRobot, b: DuelRobot, seed: number, round = 0) =>
  fight(a, b, { a: duelDriver(a), b: duelDriver(b) }, seed, round);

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

  it('no fim do tempo, vence quem dominou o centro', async () => {
    const seen = new Set<DuelWinner>();
    const far = (p: number[]) => Math.sqrt(p[0] ** 2 + p[2] ** 2);
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      let steps = 0;
      const nudge: DuelDriver = () => (++steps < 30 ? { left: 0.6, right: 0.6 } : { left: 0, right: 0 });
      const end = await fight(SPEC, SPEC, { a: nudge, b: still }, seed);
      const lead = far(end.b.pos) - far(end.a.pos);
      expect(end.sec).toBeCloseTo(20);
      expect(end.winner).toBe(lead > 20 ? 'a' : lead < -20 ? 'b' : 'draw');
      seen.add(end.winner);
    }
    expect(seen.has('a') && seen.has('b')).toBe(true);
  });

  it('parados os dois, empata no tempo; quem se joga perde', async () => {
    expect(await fight(SPEC, SPEC, { a: still, b: still })).toMatchObject({ winner: 'draw' });
    expect((await fight(SPEC, SPEC, { a: () => ({ left: 1, right: 1 }), b: still }, 3)).winner).not.toBe('draw');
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
      const duel = await SumoDuel.create({ a: robot, b: robot }, { a: duelDriver(robot), b: duelDriver(robot) }, 5, 0);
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
    for (const bad of [{ massGrams: 9000 }, { motorId: 'turbo' }, { line: ['A0'] }, { flash: 'A'.repeat(50_000) }, { motors: null }]) {
      expect(DuelRobotSchema.safeParse({ ...good, ...bad }).success).toBe(false);
    }
  });

  it('placar', () => {
    expect(duelScore(['a', 'draw', 'a'])).toEqual({ a: 2, b: 0, winner: 'a' });
    expect(duelScore(['a', 'draw', 'b']).winner).toBe('draw');
  });
});
const project0 = await template('blank');
