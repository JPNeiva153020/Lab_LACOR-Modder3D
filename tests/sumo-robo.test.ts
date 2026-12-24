import { describe, expect, it } from 'vitest';
import { LACOR_PRESETS } from '@lacor/catalog';
import {
  ArenaPhysicsEngine,
  SUMO_RIVALS,
  SumoBrain,
  sanitizeArenaConfig,
  serializeArenaConfig,
  type RobotArenaConfig,
} from '@lacor/physics-arena';
import { AvrSimulationRunner, compileArduinoSubsetToAvr } from '@lacor/sim-kernel';
import { stepFirmwareRobot } from '../apps/web/src/sim/firmwareRobot.js';
import { wiredSonars } from '../apps/web/src/sim/benchInputs.js';
import { runErc } from '@lacor/circuit-core';
import { CATALOG_BY_ID } from '@lacor/catalog';
import { codeOf, wiringOf } from './helpers/pista.js';

const HEAVY = { scenario: 'sumo_push', motorId: 'n20_200rpm', extraPayloadGrams: 300 } as const;
const makeEngine = async (config: Partial<RobotArenaConfig>) => {
  const engine = new ArenaPhysicsEngine({ ...HEAVY, ...config });
  await engine.init();
  return engine;
};

describe('cérebro do robô adversário', () => {
  const brain = () => new SumoBrain(SUMO_RIVALS.competidor);
  it('ataca o que vê na frente e corrige para o lado certo', () => {
    expect(brain().think({ x: 0, z: 0, yawRad: 0 }, { x: 0, z: -0.3 }, 0)).toMatchObject({ forward: 1 });
    // Olhando para -Z, a esquerda é -X
    expect(brain().think({ x: 0, z: 0, yawRad: 0 }, { x: -0.05, z: -0.3 }, 0).turn).toBeGreaterThan(0);
  });
  it('gira quando não vê ninguém e recua na borda', () => {
    expect(brain().think({ x: 0, z: 0, yawRad: 0 }, { x: 0, z: 0.3 }, 0).forward).toBe(0);
    expect(brain().think({ x: 0, z: -0.4, yawRad: 0 }, { x: 0, z: 0.3 }, 0).forward).toBe(-1);
  });
});

describe('luta de sumô', () => {
  it('robô parado perde para o de competição', async () => {
    const engine = await makeEngine({ sumoRival: 'competidor', sumoBoxMassGrams: 900, controlMode: 'manual' });
    let t = engine.getTelemetry();
    for (let i = 0; i < 60 * 20 && !t.sumoResult; i++) t = engine.step(1 / 60);
    expect(t.sumoResult).toBe('lost');
  });

  it('o adversário sozinho não se joga do dojô', async () => {
    const engine = await makeEngine({ sumoRival: 'competidor', sumoBoxMassGrams: 150, controlMode: 'manual', extraPayloadGrams: 3000 });
    let t = engine.getTelemetry();
    for (let i = 0; i < 60 * 15; i++) t = engine.step(1 / 60);
    expect(t.sumoResult).toBeNull();
  });

  it('o código de exemplo vence o iniciante', async () => {
    const { parts, wires } = LACOR_PRESETS.find((p) => p.id === 'preset-sumo-500g-v2')!.circuit;
    const compiled = compileArduinoSubsetToAvr(codeOf('fw-sumo'));
    if (!compiled.ok) throw new Error(compiled.error);
    const runner = new AvrSimulationRunner();
    runner.loadWords(compiled.flashWords);
    runner.setSensorInputs({ sonars: wiredSonars(parts, runErc(parts, wires, CATALOG_BY_ID).netlist) });
    const wiring = wiringOf(parts, wires);
    const bridge = {
      setSensorInputs: runner.setSensorInputs.bind(runner),
      setExternalPinInput: runner.setExternalPinInput.bind(runner),
      step: (dt: number) => runner.stepCycles(Math.round(dt * 16_000_000)),
    };
    const engine = await makeEngine({ sumoRival: 'iniciante', controlMode: 'firmware' });
    let t = engine.getTelemetry();
    for (let i = 0; i < 60 * 20 && !t.sumoResult; i++) {
      t = engine.step(1 / 60, undefined, (s, dt) => stepFirmwareRobot(bridge, wiring, s, dt, true));
    }
    expect(t.sumoResult).toBe('won');
  }, 60_000);

  it('cada rodada muda a largada e a caixa continua no lugar de sempre', async () => {
    const engine = await makeEngine({ sumoRival: 'competidor' });
    const starts = [engine.getTelemetry(), engine.reset(), engine.reset()].map((t) => t.sumoBoxPosMm![0]);
    expect(new Set(starts).size).toBe(3);
    expect((await makeEngine({})).getTelemetry().sumoBoxPosMm).toMatchObject([0, 86, -60]);
  });

  it('o adversário fica salvo no projeto', () => {
    const saved = serializeArenaConfig(sanitizeArenaConfig({ sumoRival: 'competidor' }));
    expect(saved.sumoRival).toBe('competidor');
    expect(sanitizeArenaConfig({ sumoRival: 'tanque' }).sumoRival).toBe('box');
  });
});
