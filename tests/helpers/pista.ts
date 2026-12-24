import { CATALOG_BY_ID, LACOR_PRESETS } from '@lacor/catalog';
import { runErc } from '@lacor/circuit-core';
import { ArenaPhysicsEngine, type TrackRef } from '@lacor/physics-arena';
import { AvrSimulationRunner, FIRMWARE_PRESETS, compileArduinoSubsetToAvr } from '@lacor/sim-kernel';
import { stepFirmwareRobot } from '../../apps/web/src/sim/firmwareRobot.js';
import { resolveRobotWiring } from '../../apps/web/src/sim/robotWiring.js';

export const { circuit } = LACOR_PRESETS.find((p) => p.id === 'preset-line-follower-v2')!;
export const codeOf = (id: string) => FIRMWARE_PRESETS.find((f) => f.id === id)!.code;
export const CODE = codeOf('fw-line-follower');

export const wiringOf = (parts = circuit.parts, wires = circuit.wires) =>
  resolveRobotWiring(parts, runErc(parts, wires, CATALOG_BY_ID).netlist);

/** Dirige até completar uma volta ou acabar o tempo. */
export async function drive(
  code: string,
  seconds: number,
  { wires = circuit.wires, track = 'chicane_s' as TrackRef } = {},
) {
  const compiled = compileArduinoSubsetToAvr(code);
  if (!compiled.ok) throw new Error(compiled.error);
  const runner = new AvrSimulationRunner();
  runner.loadWords(compiled.flashWords);
  const wiring = wiringOf(circuit.parts, wires);
  const engine = new ArenaPhysicsEngine({
    scenario: 'line_follower',
    controlMode: 'firmware',
    ...(typeof track === 'string' ? { lineTrackTemplate: track } : { lineTrackTemplate: 'custom', customTrack: track }),
  });
  await engine.init();
  const start = engine.getTelemetry();
  const bridge = {
    setSensorInputs: runner.setSensorInputs.bind(runner),
    setExternalPinInput: runner.setExternalPinInput.bind(runner),
    step: (dt: number) => runner.stepCycles(Math.round(dt * 16_000_000)),
  };
  let onLine = 0;
  let steps = 0;
  let t = start;
  while (steps < seconds * 60 && t.lapCount === 0) {
    steps++;
    t = engine.step(1 / 60, undefined, (s, dt) => stepFirmwareRobot(bridge, wiring, s, dt, true));
    if (t.onLine) onLine++;
  }
  return { start, end: t, onLine: onLine / steps };
}
