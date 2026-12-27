import { MORE_PARTS, MOTOR_DRIVERS, PART_BEHAVIOR, isSimulatedBoard } from '@lacor/catalog';

/** Peças que servem para montar e conferir os fios, sem reagir ao código. Fontes, passivos e pontes H fazem parte do circuito mesmo sem um comportamento próprio. */
export const NOT_SIMULATED = new Set([
  ...MORE_PARTS.filter(({ id }) => !PART_BEHAVIOR[id] && !MOTOR_DRIVERS[id] && !isSimulatedBoard(id) && !id.startsWith('power.') && id !== 'actuator.pump.mini').map((p) => p.id),
  'sensor.sht31',
  'display.oled.ssd1306',
  'board.heltec.lora32_v3',
]);
