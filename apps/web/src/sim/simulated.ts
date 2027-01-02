import { CODE_DEVICES, MORE_PARTS, MOTOR_DRIVERS, PART_BEHAVIOR, PART_GATES, PART_SWITCHES, TIMED_CHIPS, isSimulatedBoard } from '@lacor/catalog';

/** Peças que entram na conta sem ter um comportamento próprio. */
const ALSO_WORKS = new Set(['actuator.pump.mini', 'actuator.motor.brushless', 'passive.diode', 'passive.fuse', 'passive.terminal', 'passive.resistor.network', 'passive.inductor', 'passive.inductor.toroid']);

/** Peças que servem para montar e conferir os fios, sem reagir ao código. Fontes, passivos e pontes H fazem parte do circuito mesmo sem um comportamento próprio. */
export const NOT_SIMULATED = new Set([
  ...MORE_PARTS.filter(({ id }) => !PART_BEHAVIOR[id] && !PART_GATES[id] && !PART_SWITCHES[id] && !TIMED_CHIPS.has(id) && !CODE_DEVICES.has(id) && !ALSO_WORKS.has(id) && !MOTOR_DRIVERS[id] && !isSimulatedBoard(id) && !id.startsWith('power.')).map((p) => p.id),
  'board.heltec.lora32_v3',
]);
