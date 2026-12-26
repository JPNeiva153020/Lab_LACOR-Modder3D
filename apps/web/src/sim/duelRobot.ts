import { CATALOG_BY_ID } from '@lacor/catalog';
import { runErc } from '@lacor/circuit-core';
import {
  DUEL_MAX_GRAMS,
  DUEL_MIN_GRAMS,
  computeRobotMassGrams,
  sanitizeArenaConfig,
  type DuelDriver,
} from '@lacor/physics-arena';
import { DuelRobotSchema, type DuelRobot, type LacorProjectV2 } from '@lacor/schema';
import { AvrSimulationRunner, compileArduinoSubsetToAvr } from '@lacor/sim-kernel';
import { wiredSonars } from './benchInputs.js';
import { stepFirmwareRobot } from './firmwareRobot.js';
import { resolveRobotWiring } from './robotWiring.js';

function encode(words: Uint16Array): string {
  let text = '';
  for (const w of words) text += String.fromCharCode(w & 255, w >> 8);
  return btoa(text);
}

function decode(flash: string): Uint16Array {
  const text = atob(flash);
  return Uint16Array.from({ length: text.length >> 1 }, (_, i) => text.charCodeAt(2 * i) | (text.charCodeAt(2 * i + 1) << 8));
}

/** Prepara o robô de um projeto, ou explica o que falta para ele lutar. */
export function packDuelRobot(project: LacorProjectV2): DuelRobot {
  const { parts, wires, firmwaresByMcuId } = project.electronics;
  const uno = parts.find((p) => p.componentId === 'board.arduino.uno');
  const code = uno && firmwaresByMcuId[uno.instanceId]?.code;
  if (!code) throw new Error('Este projeto não tem um Arduino com código. O modelo Mini-Sumô já vem pronto para lutar.');
  const { netlist } = runErc(parts, wires, CATALOG_BY_ID);
  const { motors, line, missing } = resolveRobotWiring(parts, netlist);
  const drives = motors && [motors.left, motors.right].every((c) => c.forward && c.reverse);
  if (!motors || !drives) {
    const why = missing.find((m) => !/linha/.test(m));
    throw new Error(`Este projeto ainda não move as rodas. ${why ?? 'Ligue os dois motores à ponte H'}.`);
  }
  const compiled = compileArduinoSubsetToAvr(code);
  if (!compiled.ok) throw new Error(`O código tem um erro: ${compiled.error}`);
  const config = sanitizeArenaConfig(project.arena.config);
  const massGrams = Math.max(DUEL_MIN_GRAMS, computeRobotMassGrams(config));
  if (massGrams > DUEL_MAX_GRAMS) {
    throw new Error(`O robô tem ${Math.round(massGrams)} g e o limite do mini-sumô é ${DUEL_MAX_GRAMS} g.`);
  }
  return DuelRobotSchema.parse({
    v: 1,
    name: project.metadata.name,
    flash: encode(compiled.flashWords),
    motors,
    line,
    sonars: wiredSonars(parts, netlist).map(({ trig, echo }) => ({ trig, echo })),
    motorId: config.motorId,
    batteryId: config.batteryId,
    massGrams,
  });
}

/** Um Arduino ligado do zero, com o programa do robô. */
export function duelDriver(robot: DuelRobot): DuelDriver {
  const runner = new AvrSimulationRunner();
  runner.loadWords(decode(robot.flash));
  runner.setSensorInputs({ sonars: robot.sonars.map((s) => ({ ...s, distanceCm: 200 })) });
  const bridge = {
    setSensorInputs: runner.setSensorInputs.bind(runner),
    setExternalPinInput: runner.setExternalPinInput.bind(runner),
    step: (dt: number) => runner.stepCycles(Math.round(dt * 16_000_000)),
  };
  const wiring = { motors: robot.motors, line: robot.line, camera: null, missing: [] };
  return ({ line, distanceCm }, dt) =>
    stepFirmwareRobot(bridge, wiring, { line, distanceCm, pose: { xMm: 0, zMm: 0, yawRad: 0 }, betweenMm: null, seed: 0 }, dt, true)
      .wheels ?? { left: 0, right: 0 };
}
