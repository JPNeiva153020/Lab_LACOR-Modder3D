import { describe, expect, it } from 'vitest';
import { CATALOG_BY_ID, LACOR_PRESETS } from '@lacor/catalog';
import { runErc } from '@lacor/circuit-core';
import { ArenaPhysicsEngine } from '@lacor/physics-arena';
import { AvrSimulationRunner, compileArduinoSubsetToAvr } from '@lacor/sim-kernel';
import { feedBenchInputs } from '../apps/web/src/sim/benchInputs.js';
import { followsWiring, stepFirmwareRobot } from '../apps/web/src/sim/firmwareRobot.js';
import { codeOf, wiringOf } from './helpers/pista.js';

const load = (code: string) => {
  const compiled = compileArduinoSubsetToAvr(code);
  if (!compiled.ok) throw new Error(compiled.error);
  const runner = new AvrSimulationRunner();
  runner.loadWords(compiled.flashWords);
  return runner;
};
const sumo = LACOR_PRESETS.find((p) => p.id === 'preset-sumo-500g-v2')!.circuit;
const netlistOf = (wires = sumo.wires) => runErc(sumo.parts, wires, CATALOG_BY_ID).netlist;

describe('HC-SR04 com o código do Arduino real', () => {
  const measure = (wires = sumo.wires, distanceCm = 22) => {
    const runner = load(codeOf('fw-sonar-cm').replace('TRIG = 2', 'TRIG = 9').replace('ECHO = 3', 'ECHO = 10'));
    let out = '';
    runner.onSerialByte((b) => (out += String.fromCharCode(b)));
    const parts = sumo.parts.map((p) => (p.instanceId === 'us_front' ? { ...p, attrs: { distanceCm } } : p));
    feedBenchInputs(runner, parts, netlistOf(wires));
    runner.stepCycles(16_000 * 90);
    return out.split('\n')[0];
  };

  it.each([5, 22, 150])('mede %i cm com erro menor que 1 cm', (cm) => {
    expect(Math.abs(Number(/([\d.]+) cm/.exec(measure(undefined, cm))?.[1]) - cm)).toBeLessThan(1);
  });

  it('sem o fio do ECHO ou sem alimentação não há leitura', () => {
    const without = (id: string) => measure(sumo.wires.filter((w) => w.id !== id));
    expect(without('ws_us_echo')).toBe('Sem eco: confira os fios');
    expect(without('ws_us_vcc')).toBe('Sem eco: confira os fios');
  });
});

describe('mini-sumô pelo código do aluno', () => {
  const fight = async (seconds: number, extraPayloadGrams: number) => {
    const runner = load(codeOf('fw-sumo'));
    const wiring = wiringOf(sumo.parts, sumo.wires);
    expect(followsWiring(wiring, 'sumo_push')).toBe(true);
    feedBenchInputs(runner, sumo.parts, netlistOf());
    const engine = new ArenaPhysicsEngine({ scenario: 'sumo_push', controlMode: 'firmware', motorId: 'n20_200rpm', extraPayloadGrams });
    await engine.init();
    const bridge = {
      setSensorInputs: runner.setSensorInputs.bind(runner),
      setExternalPinInput: runner.setExternalPinInput.bind(runner),
      step: (dt: number) => runner.stepCycles(Math.round(dt * 16_000_000)),
    };
    let t = engine.getTelemetry();
    let pushed = false;
    let sawEdge = false;
    let maxRadius = 0;
    for (let i = 0; i < seconds * 60; i++) {
      t = engine.step(1 / 60, undefined, (s, dt) => stepFirmwareRobot(bridge, wiring, s, dt, true));
      pushed ||= t.sumoBoxPushedOut;
      sawEdge ||= t.lineBar.includes(0);
      maxRadius = Math.max(maxRadius, Math.hypot(t.posMm[0], t.posMm[2]));
    }
    return { pushed, sawEdge, maxRadius, end: t };
  };

  it('empurra a caixa para fora, vê a borda e continua no dojô', async () => {
    const { pushed, sawEdge, maxRadius } = await fight(6, 300);
    expect(pushed).toBe(true);
    expect(sawEdge).toBe(true);
    expect(maxRadius).toBeLessThan(480);
  }, 60_000);

  it('robô leve patina e não move a caixa', async () => {
    expect((await fight(3, 0)).pushed).toBe(false);
  }, 60_000);
});
