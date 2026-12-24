import { describe, expect, it } from 'vitest';
import { CATALOG_BY_ID, LACOR_PRESETS } from '@lacor/catalog';
import { runErc } from '@lacor/circuit-core';
import { ArenaPhysicsEngine, decodeTrack, encodeTrack, getTrackLayout, sampleTrackColor, toCustomTrack } from '@lacor/physics-arena';
import { AvrSimulationRunner, compileArduinoSubsetToAvr } from '@lacor/sim-kernel';
import { feedBenchInputs } from '../apps/web/src/sim/benchInputs.js';
import { codeOf, drive } from './helpers/pista.js';

const { parts, wires } = LACOR_PRESETS.find((p) => p.id === 'preset-line-follower-color')!.circuit;

describe('sensor de cor TCS3200 na bancada', () => {
  const read = (surface: string, usedWires = wires) => {
    const compiled = compileArduinoSubsetToAvr(codeOf('fw-cor'));
    if (!compiled.ok) throw new Error(compiled.error);
    const runner = new AvrSimulationRunner();
    runner.loadWords(compiled.flashWords);
    let out = '';
    runner.onSerialByte((b) => (out += String.fromCharCode(b)));
    const bench = parts.map((p) => (p.instanceId === 'cor_esq' ? { ...p, attrs: { ...p.attrs, surface } } : p));
    feedBenchInputs(runner, bench, runErc(bench, usedWires, CATALOG_BY_ID).netlist);
    runner.stepCycles(16_000 * 60);
    return out.split('\n')[0];
  };

  it('só acusa verde na marca verde', () => {
    expect(read('verde')).toContain('VERDE');
    for (const surface of ['branco', 'preto', 'vermelho', 'azul']) expect(read(surface)).not.toContain('VERDE');
  });

  it('sem o fio de saída não há pulso', () => {
    expect(read('verde', wires.filter((w) => w.id !== 'wl_cor_esq_out'))).toMatch(/^R 0 {2}G 0 {2}B 0/);
  });

  it('o circuito pronto não tem erro crítico', () => {
    expect(runErc(parts, wires, CATALOG_BY_ID).issues.filter((i) => i.severity === 'CRITICAL')).toEqual([]);
  });
});

describe('pista com marca verde e rampa', () => {
  it('a marca fica do lado da saída e a linha segue nos braços', () => {
    const { greens, branches, ramps } = getTrackLayout('obr_verde');
    expect([greens.length, branches.length, ramps.length]).toEqual([3, 6, 1]);
    // Chega subindo por x = -620 e sai para a direita
    expect(greens[0].x).toBeGreaterThan(-620);
    expect(greens[0].z).toBeGreaterThan(-440);
    const [r, g] = sampleTrackColor(greens[0].x, greens[0].z, 'obr_verde');
    expect(g).toBeGreaterThan(r * 2);
  });

  it('vai e volta em texto', () => {
    const track = toCustomTrack('obr_verde');
    expect(decodeTrack(encodeTrack(track))).toEqual(track);
  });

  it.each([4, 25])('o código segue as marcas e sobe a rampa com ruído de %i por cento', async (noisePct) => {
    let top = 0;
    const run = await drive(codeOf('fw-obr-verde'), 25, {
      track: 'obr_verde', parts, wires, noisePct,
      onStep: (t) => (top = Math.max(top, t.posMm[1])),
    });
    expect(run.end).toMatchObject({ lapCount: 1, invalidLaps: 0 });
    expect(top).toBeGreaterThan(75);
  }, 60_000);

  it('quem ignora o verde entra no braço errado', async () => {
    const blind = codeOf('fw-obr-verde').replace('ladoVerde != 0', 'false');
    expect((await drive(blind, 15, { track: 'obr_verde', parts, wires })).end.lapCount).toBe(0);
  }, 60_000);

  it('o piloto automático também completa a volta', async () => {
    const engine = new ArenaPhysicsEngine({ scenario: 'line_follower', lineTrackTemplate: 'obr_verde' });
    await engine.init();
    let t = engine.getTelemetry();
    for (let i = 0; i < 60 * 25 && t.lapCount === 0; i++) t = engine.step(1 / 60);
    expect(t).toMatchObject({ lapCount: 1, invalidLaps: 0 });
  });
});
