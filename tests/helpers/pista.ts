import { CATALOG_BY_ID, LACOR_PRESETS } from '@lacor/catalog';
import { runErc } from '@lacor/circuit-core';
import { ArenaPhysicsEngine, DEFAULT_ARENA_CONFIG, type ArenaTelemetry, type RobotArenaConfig, type TrackRef } from '@lacor/physics-arena';
import { AvrSimulationRunner, FIRMWARE_PRESETS, compileArduinoSubsetToAvr } from '@lacor/sim-kernel';
import { wiredColors, wiredSonars } from '../../apps/web/src/sim/benchInputs.js';
import { stepFirmwareRobot } from '../../apps/web/src/sim/firmwareRobot.js';
import { resolveRobotWiring } from '../../apps/web/src/sim/robotWiring.js';
import { SerialCamera } from '../../apps/web/src/sim/serialCamera.js';

export const { circuit } = LACOR_PRESETS.find((p) => p.id === 'preset-line-follower-v2')!;
export const codeOf = (id: string) => FIRMWARE_PRESETS.find((f) => f.id === id)!.code;
export const CODE = codeOf('fw-line-follower');

export const wiringOf = (parts = circuit.parts, wires = circuit.wires) =>
  resolveRobotWiring(parts, runErc(parts, wires, CATALOG_BY_ID).netlist);

/** Dirige até completar uma volta ou acabar o tempo. */
export async function drive(
  code: string,
  seconds: number,
  {
    wires = circuit.wires,
    parts = circuit.parts,
    track = 'chicane_s' as TrackRef,
    noisePct = DEFAULT_ARENA_CONFIG.ambientLightNoisePct,
    onStep = (_t: ArenaTelemetry) => {},
    config = {} as Partial<RobotArenaConfig>,
  } = {},
) {
  const compiled = compileArduinoSubsetToAvr(code);
  if (!compiled.ok) throw new Error(compiled.error);
  const runner = new AvrSimulationRunner();
  runner.loadWords(compiled.flashWords);
  const wiring = wiringOf(parts, wires);
  const { netlist } = runErc(parts, wires, CATALOG_BY_ID);
  const colors = wiredColors(parts, netlist);
  runner.setSensorInputs({ sonars: wiredSonars(parts, netlist), colors });
  const engine = new ArenaPhysicsEngine({
    scenario: 'line_follower',
    controlMode: 'firmware',
    ambientLightNoisePct: noisePct,
    ...config,
    ...(typeof track === 'string' ? { lineTrackTemplate: track } : { lineTrackTemplate: 'custom', customTrack: track }),
  });
  await engine.init();
  const start = engine.getTelemetry();
  const bridge = {
    setSensorInputs: runner.setSensorInputs.bind(runner),
    setExternalPinInput: runner.setExternalPinInput.bind(runner),
    step: (dt: number) => runner.stepCycles(Math.round(dt * 16_000_000)),
  };
  const serialCamera = new SerialCamera();
  const { camera } = wiring;
  const watch: Parameters<typeof stepFirmwareRobot>[6] = (sensors, dt) => {
    if (camera && !camera.missing) serialCamera.step((line) => runner.offerSerial(`${line}\n`), track, sensors, camera.view, dt);
  };
  let onLine = 0;
  let steps = 0;
  let t = start;
  while (steps < seconds * 60 && t.lapCount === 0) {
    steps++;
    t = engine.step(1 / 60, undefined, (s, dt) => stepFirmwareRobot(bridge, wiring, s, dt, true, colors.map((c) => c.side), watch));
    if (t.onLine) onLine++;
    onStep(t);
  }
  return { start, end: t, onLine: onLine / steps };
}

/** Como na prova: até três tentativas, cada uma com um ruído de luz um pouco diferente. */
export async function driveTries(code: string, seconds: number, options: Parameters<typeof drive>[2] = {}) {
  const noise = options.noisePct ?? DEFAULT_ARENA_CONFIG.ambientLightNoisePct;
  let run = await drive(code, seconds, options);
  for (let extra = 1; extra < 3 && run.end.lapCount === 0; extra++) run = await drive(code, seconds, { ...options, noisePct: noise + extra / 2 });
  return run;
}
