import { beforeAll, describe, expect, it } from 'vitest';
import { ArenaPhysicsEngine, DEFAULT_ARENA_CONFIG, type ArenaTelemetry } from '@lacor/physics-arena';
import { SmoothRun, TICK, ease, mixPoint, mixTelemetry, mixTurn } from '../apps/web/src/scene/motion.js';
import { createFeed } from '../apps/web/src/components/Live.js';

const gapOf = (a: ArenaTelemetry, b: ArenaTelemetry) => Math.hypot(b.posMm[0] - a.posMm[0], b.posMm[2] - a.posMm[2]);

describe('Corrida lisa em qualquer tela', () => {
  let engine: ArenaPhysicsEngine;
  beforeAll(async () => {
    engine = new ArenaPhysicsEngine({ ...DEFAULT_ARENA_CONFIG, scenario: 'line_follower', controlMode: 'auto' });
    await engine.init();
  });

  for (const hz of [60, 75, 90, 120, 144, 165, 240]) {
    it(`em ${hz} quadros por segundo o robô anda em todo quadro e no tempo certo`, () => {
      engine.reset();
      const run = new SmoothRun(engine.getTelemetry(), mixTelemetry);
      const frame = () => run.advance(1 / hz, () => engine.step(TICK));
      // 2 segundos para pegar velocidade
      for (let i = 0; i < hz * 2; i++) frame();
      const began = run.latest.simTimeSec;
      let last = frame();
      const moved: number[] = [];
      for (let i = 0; i < hz; i++) {
        const now = frame();
        moved.push(gapOf(last, now));
        last = now;
      }
      const mean = moved.reduce((a, b) => a + b, 0) / moved.length;
      expect(mean).toBeGreaterThan(0);
      expect(Math.min(...moved)).toBeGreaterThan(mean * 0.5);
      expect(Math.max(...moved)).toBeLessThan(mean * 1.6);
      // Um segundo de tela é um segundo de prova, e não mais em tela mais rápida
      expect(Math.abs(run.latest.simTimeSec - began - 1)).toBeLessThan(0.04);
    });
  }

  it('computador lento dá os mesmos passos, só que juntos', () => {
    engine.reset();
    const run = new SmoothRun(engine.getTelemetry(), mixTelemetry, Infinity);
    let steps = 0;
    for (let i = 0; i < 40; i++) run.advance(0.05, () => (steps++, engine.step(TICK)));
    expect(steps).toBe(120);
  });

  it('passo pesado demais: um por quadro, sem acumular atraso', () => {
    const run = new SmoothRun(0, (a, b, k) => a + (b - a) * k);
    let steps = 0;
    const heavy = () => {
      const until = performance.now() + 14;
      while (performance.now() < until);
      return ++steps;
    };
    for (let i = 0; i < 10; i++) run.advance(0.05, heavy);
    expect(steps).toBe(10);
  });

  it('volta à largada sem deslizar pela pista', () => {
    const far = { ...engine.getTelemetry(), posMm: [900, 22, 400] as [number, number, number], simTimeSec: 30 };
    const home = { ...far, posMm: [0, 22, 0] as [number, number, number], simTimeSec: 30.1 };
    expect(mixTelemetry(far, home, 0.5).posMm).toEqual([0, 22, 0]);
    expect(mixPoint([0, 0, 0], [10, 0, 0], 0.5)).toEqual([5, 0, 0]);
  });

  it('parou: mostra o último passo e não guarda tempo atrasado', () => {
    const run = new SmoothRun(0, (a, b, k) => a + (b - a) * k);
    let at = 0;
    run.advance(TICK * 1.5, () => ++at);
    expect(run.advance(1, () => null)).toBe(1);
    expect(run.advance(TICK / 2, () => ++at)).toBe(1);
    expect(at).toBe(1);
  });

  it('gira pelo lado curto e a câmera segue igual em toda tela', () => {
    const q = mixTurn([0, 0, 0, 1], [0, -0.0998, 0, -0.995], 0.5);
    expect(q[1]).toBeCloseTo(0.05, 2);
    expect(q[3]).toBeGreaterThan(0.99);
    const after = (hz: number) => {
      let left = 1;
      for (let i = 0; i < hz; i++) left *= 1 - ease(0.12, 1 / hz);
      return left;
    };
    expect(after(144)).toBeCloseTo(after(60), 6);
  });

  it('o painel só avisa quem lê quando o valor muda', () => {
    const feed = createFeed(1);
    let calls = 0;
    const off = feed.listen(() => calls++);
    feed.set(1);
    feed.set(2);
    off();
    feed.set(3);
    expect(calls).toBe(1);
  });
});
