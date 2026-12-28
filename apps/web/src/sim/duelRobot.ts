import { isSimulatedBoard, CATALOG_BY_ID } from '@lacor/catalog';
import { runErc } from '@lacor/circuit-core';
import {
  DEFAULT_SUMO_BUILD,
  SUMO_MAX_GRAMS,
  computeRobotMassGrams,
  sanitizeArenaConfig,
  sumoProblems,
  type DuelBody,
  type DuelDriver,
  type MotorPresetId,
  type SumoMotorId,
} from '@lacor/physics-arena';
import { DuelRobotSchema, type DuelRobot, type LacorProjectV2 } from '@lacor/schema';
import { AvrSimulationRunner, compileArduinoSubsetToAvr, type AnalogVolts } from '@lacor/sim-kernel';
import type { SumoRobot } from '../sumo/robots.js';
import { SUMO_PINS, strategyCode } from '../sumo/strategy.js';
import { wiredSonars } from './benchInputs.js';
import { stepFirmwareRobot } from './firmwareRobot.js';
import { lineVolts, resolveRobotWiring } from './robotWiring.js';

const MIN_GRAMS = 100;

function encode(words: Uint16Array): string {
  let text = '';
  for (const w of words) text += String.fromCharCode(w & 255, w >> 8);
  return btoa(text);
}

function decode(flash: string): Uint16Array {
  const text = atob(flash);
  return Uint16Array.from({ length: text.length >> 1 }, (_, i) => text.charCodeAt(2 * i) | (text.charCodeAt(2 * i + 1) << 8));
}

function compile(code: string): string {
  const compiled = compileArduinoSubsetToAvr(code);
  if (!compiled.ok) throw new Error(`O código tem um erro: ${compiled.error}`);
  return encode(compiled.flashWords);
}

/** Prepara um robô da oficina, ou explica por que ele não passa na inspeção. */
export function packSumoRobot(robot: Pick<SumoRobot, 'name' | 'build' | 'strategy' | 'code'>): DuelRobot {
  const [problem] = sumoProblems(robot.build);
  if (problem) throw new Error(problem);
  return DuelRobotSchema.parse({
    v: 3,
    name: robot.name,
    flash: compile(robot.code ?? strategyCode(robot.strategy, robot.build)),
    build: robot.build,
    project: null,
  });
}

/** Os motores da Arena e os mais parecidos da oficina. */
const MOTOR: Record<MotorPresetId, SumoMotorId> = { n20_600rpm: 'hp50', n20_200rpm: 'hp150', tt_140rpm: 'tt' };

/** Prepara o robô de um projeto, ou explica o que falta para ele lutar. */
export function packDuelRobot(project: LacorProjectV2): DuelRobot {
  const { parts, wires, firmwaresByMcuId } = project.electronics;
  const uno = parts.find((p) => isSimulatedBoard(p.componentId));
  const code = uno && firmwaresByMcuId[uno.instanceId]?.code;
  if (!code) throw new Error('Este projeto não tem um Arduino com código. O modelo Mini-Sumô já vem pronto para lutar.');
  const { netlist } = runErc(parts, wires, CATALOG_BY_ID);
  const { motors, line, missing } = resolveRobotWiring(parts, netlist);
  const drives = motors && [motors.left, motors.right].every((c) => c.forward && c.reverse);
  if (!motors || !drives) {
    const why = missing.find((m) => !/linha/.test(m));
    throw new Error(`Este projeto ainda não move as rodas. ${why ?? 'Ligue os dois motores à ponte H'}.`);
  }
  const flash = compile(code);
  const config = sanitizeArenaConfig(project.arena.config);
  const massGrams = Math.max(MIN_GRAMS, computeRobotMassGrams(config));
  if (massGrams > SUMO_MAX_GRAMS) {
    throw new Error(`O robô tem ${Math.round(massGrams)} g e o limite do mini-sumô é ${SUMO_MAX_GRAMS} g.`);
  }
  return DuelRobotSchema.parse({
    v: 3,
    name: project.metadata.name,
    flash,
    build: {
      ...DEFAULT_SUMO_BUILD,
      motor: MOTOR[config.motorId],
      battery: config.batteryId === 'aa_4x' ? 'aaa_4x' : 'lipo_2s',
      tire: config.wheelType === 'slick' ? 'silicone' : 'borracha',
      blade: config.showSumoBlade ? 'aco' : 'nenhuma',
      bladeDeg: 30,
      ballastG: Math.min(350, Math.max(0, config.extraPayloadGrams)),
      eyes: { front: false, diagonal: false, side: false, rear: false },
    },
    project: { motors, line, sonars: wiredSonars(parts, netlist).map(({ trig, echo }) => ({ trig, echo })), massGrams },
  });
}

/** Confere um robô que chegou pela internet: formato certo e dentro do regulamento. */
export function readDuelRobot(raw: unknown): DuelRobot {
  const robot = DuelRobotSchema.parse(raw);
  if (!robot.project && sumoProblems(robot.build).length > 0) throw new Error('O robô do outro lado está fora do regulamento.');
  return robot;
}

export const duelBody = ({ build, project }: DuelRobot): DuelBody => ({ build, massGrams: project?.massGrams });

/** Um Arduino ligado do zero, com o programa do robô. */
export function duelDriver(robot: DuelRobot): DuelDriver {
  const runner = new AvrSimulationRunner();
  runner.loadWords(decode(robot.flash));
  const cycles = (dt: number) => Math.round(dt * 16_000_000);
  const { project } = robot;
  if (!project) {
    const { motors, eyes: pins, edges } = SUMO_PINS;
    return ({ edges: seen, eyes, noise }, dt) => {
      const analogVolts: AnalogVolts = { 5: noise * 5 };
      edges.forEach((pin, i) => (analogVolts[Number(pin.slice(1))] = lineVolts(seen[i])));
      runner.setSensorInputs({ analogVolts });
      for (const id of Object.keys(pins) as (keyof typeof pins)[]) runner.setExternalPinInput(pins[id], eyes[id]);
      const { duty } = runner.stepCycles(cycles(dt));
      const power = (c: { forward: string; reverse: string }) => (duty[c.forward] ?? 0) - (duty[c.reverse] ?? 0);
      return { left: power(motors.left), right: power(motors.right) };
    };
  }
  runner.setSensorInputs({ sonars: project.sonars.map((s) => ({ ...s, distanceCm: 200 })) });
  const bridge = {
    setSensorInputs: runner.setSensorInputs.bind(runner),
    setExternalPinInput: runner.setExternalPinInput.bind(runner),
    step: (dt: number) => runner.stepCycles(cycles(dt)),
  };
  const wiring = { motors: project.motors, line: project.line, camera: null, missing: [] };
  return ({ line, distanceCm }, dt) =>
    stepFirmwareRobot(bridge, wiring, { line, distanceCm, pose: { xMm: 0, zMm: 0, yawRad: 0 }, betweenMm: null, seed: 0 }, dt, true)
      .wheels ?? { left: 0, right: 0 };
}
