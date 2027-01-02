import type { CircuitPartInstance } from '@lacor/schema';
import { DEVICE_BEHAVIOR } from './deviceBehavior.js';
import { LEADED_FAMILIES } from './families.js';
import { FAMILY_BEHAVIOR } from './familyBehavior.js';

type Attrs = CircuitPartInstance['attrs'];

/** Como o aluno muda a peça na bancada. */
export type PartControl =
  | { key: string; label: string; min: number; max: number; step?: number; unit: string }
  | { key: string; label: string; toggle: true }
  | { key: string; label: string; hold: true }
  | { key: string; label: string; choices: string[] };

/** O que a peça faz quando a simulação roda. */
export interface PartBehavior {
  controls?: PartControl[];
  /** Tensão em cada saída, com a peça alimentada em `vcc`. */
  volts?: (attrs: Attrs, vcc: number) => Record<string, number>;
  /** Contatos mecânicos: pares de pinos e quais estão fechados. */
  contacts?: { pairs: Array<[string, string]>; closed: (attrs: Attrs) => boolean[] };
  /** Pinos da resistência, quando não são A e B. */
  ends?: [string, string];
  /** Resistência entre os pinos A e B, em ohms, para divisores de tensão. */
  ohms?: (attrs: Attrs) => number;
  /** Luzes e bobinas: nome e pino que acende cada uma. */
  lamps?: Record<string, string>;
  /** As luzes acendem com o pino em 0 V, como nos relés comuns. */
  activeLow?: boolean;
  /** Pino do lado negativo das luzes, quando não é o GND da peça. */
  common?: string[];
  /** Pino que faz a peça apitar. */
  sound?: string;
  /** Pinos que giram o eixo para frente e para trás. */
  spin?: [forward: string, reverse?: string];
  /** Pino de sinal do servo. */
  servo?: string;
}

const num = (attrs: Attrs, key: string) => Number(attrs[key] ?? 0);
const share = (attrs: Attrs, key: string) => Math.max(0, Math.min(1, num(attrs, key) / 100));

const TEMP: PartControl = { key: 'tempC', label: 'Temperatura', min: -10, max: 100, unit: ' °C' };
const GAS: PartBehavior = {
  controls: [{ key: 'gasPct', label: 'Gás no ar', min: 0, max: 100, unit: '%' }],
  volts: (a, vcc) => ({ AO: vcc * (0.08 + 0.84 * share(a, 'gasPct')), DO: share(a, 'gasPct') >= 0.5 ? 0 : vcc }),
};
const POT: PartBehavior = {
  controls: [{ key: 'valuePct', label: 'Posição', min: 0, max: 100, unit: '%' }],
  volts: (a, vcc) => ({ SIG: vcc * share(a, 'valuePct') }),
};
const NTC_OHMS = (a: Attrs) => 10_000 * Math.exp(3950 * (1 / (num(a, 'tempC') + 273.15) - 1 / 298.15));

/** Saída digital que muda com um sim ou não. */
const flag = (label: string, pin: string, activeHigh: boolean): PartBehavior => ({
  controls: [{ key: 'active', label, toggle: true }],
  volts: (a, vcc) => ({ [pin]: Boolean(a.active) === activeHigh ? vcc : 0 }),
});

/** De 1 lux no escuro a 10 mil sob o sol, com o LDR em 10 kΩ a 10 lux. */
export const ldrOhms = (lightPct: number): number => 10_000 * (10 ** (lightPct / 25) / 10) ** -0.7;

/** Peças novas que funcionam na simulação da bancada. As demais só conferem as ligações. */
export const PART_BEHAVIOR: Record<string, PartBehavior> = {
  'sensor.temp.lm35': { controls: [{ ...TEMP, min: 0 }], volts: (a) => ({ OUT: num(a, 'tempC') / 100 }) },
  'sensor.temp.tmp36': { controls: [TEMP], volts: (a) => ({ OUT: 0.5 + num(a, 'tempC') / 100 }) },
  'sensor.temp.ky013': { controls: [TEMP], volts: (a, vcc) => ({ S: (vcc * NTC_OHMS(a)) / (NTC_OHMS(a) + 10_000) }) },
  'sensor.soil': { controls: [{ key: 'moisturePct', label: 'Umidade da terra', min: 0, max: 100, unit: '%' }], volts: (a) => ({ AOUT: 2.8 - 1.5 * share(a, 'moisturePct') }) },
  'sensor.rain': {
    controls: [{ key: 'wetPct', label: 'Água na placa', min: 0, max: 100, unit: '%' }],
    volts: (a, vcc) => ({ AO: vcc * (0.98 - 0.75 * share(a, 'wetPct')), DO: share(a, 'wetPct') >= 0.3 ? 0 : vcc }),
  },
  'sensor.water': { controls: [{ key: 'levelPct', label: 'Nível da água', min: 0, max: 100, unit: '%' }], volts: (a, vcc) => ({ S: vcc * 0.65 * Math.sqrt(share(a, 'levelPct')) }) },
  'sensor.gas.mq2': GAS,
  'sensor.gas.mq3': GAS,
  'sensor.gas.mq7': GAS,
  'sensor.gas.mq135': GAS,
  'sensor.flame': {
    controls: [{ key: 'flamePct', label: 'Fogo à frente', min: 0, max: 100, unit: '%' }],
    volts: (a, vcc) => ({ AO: vcc * (0.98 - 0.94 * share(a, 'flamePct')), DO: share(a, 'flamePct') >= 0.3 ? 0 : vcc }),
  },
  'sensor.sound': {
    controls: [{ key: 'soundPct', label: 'Barulho', min: 0, max: 100, unit: '%' }],
    volts: (a, vcc) => ({ AO: vcc * (0.5 + 0.48 * share(a, 'soundPct')), DO: share(a, 'soundPct') >= 0.6 ? vcc : 0 }),
  },
  'sensor.vibration': flag('Placa tremendo', 'DO', true),
  'sensor.tilt': flag('Placa inclinada', 'S', false),
  'sensor.hall': flag('Ímã por perto', 'S', false),
  'sensor.reed': flag('Ímã por perto', 'DO', false),
  'sensor.touch': flag('Dedo encostado', 'OUT', true),
  'sensor.optical': flag('Algo na fenda', 'S', true),
  'sensor.line.single': {
    controls: [{ key: 'blackPct', label: 'Preto embaixo do sensor', min: 0, max: 100, unit: '%' }],
    volts: (a, vcc) => ({ AO: vcc * (0.08 + 0.8 * share(a, 'blackPct')), DO: share(a, 'blackPct') >= 0.5 ? vcc : 0 }),
  },
  // Curva do manual da Sharp: distância ≈ 27,86 · V^-1,15
  'sensor.distance.sharp': {
    controls: [{ key: 'distanceCm', label: 'Distância do objeto', min: 10, max: 80, unit: ' cm' }],
    volts: (a) => ({ OUT: (Math.max(10, num(a, 'distanceCm')) / 27.86) ** (-1 / 1.15) }),
  },
  'sensor.current': { controls: [{ key: 'currentA', label: 'Corrente no fio', min: -5, max: 5, step: 0.1, unit: ' A' }], volts: (a, vcc) => ({ OUT: vcc / 2 + 0.185 * num(a, 'currentA') }) },
  'sensor.voltage': { controls: [{ key: 'inputV', label: 'Tensão medida', min: 0, max: 25, step: 0.1, unit: ' V' }], volts: (a) => ({ S: num(a, 'inputV') / 5 }) },
  'passive.ldr': { controls: [{ key: 'lightPct', label: 'Luz no ambiente', min: 0, max: 100, unit: '%' }], ohms: (a) => ldrOhms(num(a, 'lightPct')) },
  'passive.ntc': { controls: [TEMP], ohms: NTC_OHMS },
  'sensor.force': { controls: [{ key: 'forceG', label: 'Força do dedo', min: 0, max: 1000, step: 10, unit: ' g' }], ohms: (a) => (num(a, 'forceG') < 20 ? 10_000_000 : 30_000 * (num(a, 'forceG') / 20) ** -0.75) },
  'sensor.flex': { controls: [{ key: 'bendDeg', label: 'Dobra', min: 0, max: 90, unit: '°' }], ohms: (a) => 25_000 + (75_000 * num(a, 'bendDeg')) / 90 },
  'input.potentiometer.slide': POT,
  'input.trimpot': POT,
  'input.encoder': {
    controls: [
      { key: 'step', label: 'Giro', min: 0, max: 80, unit: ' passos' },
      { key: 'pressed', label: 'Apertar o botão', hold: true },
    ],
    volts: (a, vcc) => {
      const quarter = num(a, 'step') % 4;
      return { CLK: quarter === 1 || quarter === 2 ? 0 : vcc, DT: quarter === 2 || quarter === 3 ? 0 : vcc, SW: a.pressed ? 0 : vcc };
    },
  },
  'input.button.module': { controls: [{ key: 'pressed', label: 'Apertar o botão', hold: true }], volts: (a, vcc) => ({ S: a.pressed ? 0 : vcc }) },
  'input.switch.slide': { controls: [{ key: 'active', label: 'Chave no lado 2', toggle: true }], contacts: { pairs: [['COM', '1'], ['COM', '2']], closed: (a) => [!a.active, Boolean(a.active)] } },
  'input.switch.limit': { controls: [{ key: 'pressed', label: 'Encostar na chave', hold: true }], contacts: { pairs: [['COM', 'NO'], ['COM', 'NC']], closed: (a) => [Boolean(a.pressed), !a.pressed] } },

  'actuator.servo.sg90': { controls: [{ key: 'angleDeg', label: 'Posição com o código parado', min: 0, max: 180, unit: '°' }], servo: 'PWM' },
  'actuator.servo.mg995': { servo: 'SIG' },
  'actuator.motor.vibration': { spin: ['IN'] },
  'actuator.fan.l9110': { spin: ['INA', 'INB'] },
  'actuator.stepper.28byj': { lamps: { 1: 'IN1', 2: 'IN2', 3: 'IN3', 4: 'IN4' } },
  'driver.mosfet.irf520': { lamps: { on: 'SIG' } },
  'module.relay.1ch': { lamps: { 1: 'IN' }, activeLow: true },
  'module.relay.2ch': { lamps: { 1: 'IN1', 2: 'IN2' }, activeLow: true },
  'module.relay.4ch': { lamps: { 1: 'IN1', 2: 'IN2', 3: 'IN3', 4: 'IN4' }, activeLow: true },
  'indicator.led.rgb': { lamps: { red: 'R', green: 'G', blue: 'B' }, common: ['COM'] },
  'indicator.led.rgb.module': { lamps: { red: 'R', green: 'G', blue: 'B' } },
  'indicator.traffic.light': { lamps: { red: 'R', yellow: 'Y', green: 'G' } },
  'indicator.laser.ky008': { lamps: { red: 'S' } },
  'display.7seg': { lamps: { A: 'A', B: 'B', C: 'C', D: 'D', E: 'E', F: 'F', G: 'G', DP: 'DP' }, common: ['COM', 'COM2'] },
  'indicator.buzzer.passive': { sound: 'S' },
  'indicator.buzzer.piezo': { sound: 'POS' },
  'passive.capacitor.electrolytic': { controls: [{ key: 'capacitanceUf', label: 'Capacitância', min: 1, max: 2200, unit: ' µF' }] },
  'passive.capacitor.ceramic': { controls: [{ key: 'capacitanceNf', label: 'Capacitância', min: 1, max: 1000, unit: ' nF' }] },
  ...FAMILY_BEHAVIOR,
  ...DEVICE_BEHAVIOR,
};

/** Pontes H em que duas entradas movem um motor: entradas e saídas de cada canal. */
export interface MotorChannelSpec {
  inputs: [string, string];
  outputs: [string, string];
  /** Pino que libera o canal e aceita PWM. */
  enable?: string;
  /** A primeira entrada é a força (PWM) e a segunda é o sentido. */
  pwmDir?: boolean;
  /** Pinos que precisam estar em nível alto para o canal funcionar. */
  awake?: string[];
}
export const MOTOR_DRIVERS: Record<string, { supply: string; channels: MotorChannelSpec[] }> = {
  'driver.l298n': { supply: 'V12', channels: [{ inputs: ['IN1', 'IN2'], outputs: ['OUT1', 'OUT2'] }, { inputs: ['IN3', 'IN4'], outputs: ['OUT3', 'OUT4'] }] },
  'driver.l9110s': { supply: 'VCC', channels: [{ inputs: ['A-1A', 'A-1B'], outputs: ['OUTA1', 'OUTA2'] }, { inputs: ['B-1A', 'B-1B'], outputs: ['OUTB1', 'OUTB2'] }] },
  'driver.drv8833': { supply: 'VCC', channels: [{ inputs: ['IN1', 'IN2'], outputs: ['OUT1', 'OUT2'] }, { inputs: ['IN3', 'IN4'], outputs: ['OUT3', 'OUT4'] }] },
  'driver.l293d': { supply: 'VS', channels: [{ inputs: ['IN1', 'IN2'], outputs: ['OUT1', 'OUT2'], enable: 'EN1' }, { inputs: ['IN3', 'IN4'], outputs: ['OUT3', 'OUT4'], enable: 'EN2' }] },
  'driver.drv8871': { supply: 'VM', channels: [{ inputs: ['IN1', 'IN2'], outputs: ['OUT1', 'OUT2'] }] },
  'driver.tb6612': {
    supply: 'VM',
    channels: [
      { inputs: ['AIN1', 'AIN2'], outputs: ['AO1', 'AO2'], enable: 'PWMA', awake: ['STBY'] },
      { inputs: ['BIN1', 'BIN2'], outputs: ['BO1', 'BO2'], enable: 'PWMB', awake: ['STBY'] },
    ],
  },
  'driver.bts7960': { supply: 'B+', channels: [{ inputs: ['RPWM', 'LPWM'], outputs: ['M+', 'M-'], awake: ['R_EN', 'L_EN'] }] },
  'driver.pwmdir': { supply: 'VM', channels: [{ inputs: ['PWM', 'DIR'], outputs: ['OUT1', 'OUT2'], pwmDir: true }] },
};

/** Placas em que o simulador roda o código do aluno. */
const SIMULATED_BOARDS = new Set(['board.arduino.uno', 'board.arduino.nano', 'board.arduino.mega', 'board.arduino.promini', 'board.arduino.promini33', 'ic.atmega328p']);
export const isSimulatedBoard = (componentId: string): boolean => SIMULATED_BOARDS.has(componentId);

/** Peças com pernas que entram nos furos da protoboard. */
export const LEADED_PARTS = new Set([
  'board.arduino.nano',
  'indicator.led.rgb',
  'display.7seg',
  'sensor.temp.lm35',
  'sensor.temp.tmp36',
  'passive.ldr',
  'passive.ntc',
  'input.trimpot',
  'input.switch.slide',
  'passive.diode',
  'passive.transistor.bc547',
  'passive.transistor.tip120',
  ...LEADED_FAMILIES,
]);
