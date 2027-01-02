import type { CircuitPartInstance } from '@lacor/schema';
import type { PartBehavior, PartControl } from './partBehavior.js';

type Attrs = CircuitPartInstance['attrs'];
const num = (attrs: Attrs, key: string) => Number(attrs[key] ?? 0);
const share = (attrs: Attrs, key: string) => Math.max(0, Math.min(1, num(attrs, key) / 100));
const pct = (key: string, label: string): PartControl => ({ key, label, min: 0, max: 100, unit: '%' });

/** Saída digital que muda com um sim ou não. */
const flag = (label: string, pin: string, activeHigh: boolean, high = Infinity): PartBehavior => ({
  controls: [{ key: 'active', label, toggle: true }],
  volts: (a, vcc) => ({ [pin]: Boolean(a.active) === activeHigh ? Math.min(high, vcc) : 0 }),
});
/** Contato de dois fios: fechado ou aberto. */
const contact = (label: string, a: string, b: string, closedWhenActive = true): PartBehavior => ({
  controls: [{ key: 'active', label, toggle: true }],
  contacts: { pairs: [[a, b]], closed: (attrs) => [Boolean(attrs.active) === closedWhenActive] },
});
const KEYS = [1, 2, 3, 4];
/** Resistores da biruta: um para cada um dos oito lados. */
const VANE_OHMS = [33_000, 8_200, 1_000, 2_200, 3_900, 16_000, 120_000, 64_900];
const MOTOR: PartBehavior = { spin: ['M_POS', 'M_NEG'] };

export const FAMILY_BEHAVIOR: Record<string, PartBehavior> = {
  'passive.ptc': {
    controls: [{ key: 'tempC', label: 'Temperatura', min: -10, max: 150, unit: ' °C' }],
    ohms: (a) => 100 * (num(a, 'tempC') < 80 ? 1 : 10 ** ((num(a, 'tempC') - 80) / 20)),
  },
  'passive.capacitor.film': { controls: [{ key: 'capacitanceNf', label: 'Capacitância', min: 1, max: 2200, unit: ' nF' }] },

  'sensor.prox.e18': flag('Objeto na frente', 'OUT', false),
  'sensor.prox.industrial': {
    controls: [{ key: 'active', label: 'Objeto na frente', toggle: true }],
    contacts: { pairs: [['OUT', 'GND']], closed: (a) => [Boolean(a.active)] },
  },
  'sensor.pressure.analog': { controls: [pct('pressurePct', 'Pressão no tubo')], volts: (a) => ({ VOUT: 0.2 + 4.5 * share(a, 'pressurePct') }) },
  'sensor.accel.analog': {
    controls: [
      { key: 'tiltXDeg', label: 'Inclinar de lado', min: -90, max: 90, unit: '°' },
      { key: 'tiltYDeg', label: 'Inclinar para a frente', min: -90, max: 90, unit: '°' },
    ],
    // 1,65 V sem aceleração e 0,33 V por g
    volts: (a) => {
      const [x, y] = [num(a, 'tiltXDeg'), num(a, 'tiltYDeg')].map((d) => Math.sin((d * Math.PI) / 180));
      return { XOUT: 1.65 + 0.33 * x, YOUT: 1.65 + 0.33 * y, ZOUT: 1.65 + 0.33 * Math.sqrt(Math.max(0, 1 - x * x - y * y)) };
    },
  },
  'sensor.piezo': { controls: [pct('hitPct', 'Força da batida')], volts: (a, vcc) => ({ SIG: vcc * share(a, 'hitPct') }) },
  'sensor.radar.doppler': flag('Alguém se mexendo', 'OUT', true, 3.3),
  'sensor.radar.mmwave': flag('Alguém na sala', 'OUT', true, 3.3),
  'sensor.uv': { controls: [{ key: 'uvIndex', label: 'Índice UV', min: 0, max: 11, unit: '' }], volts: (a) => ({ SIG: 0.1 * num(a, 'uvIndex') }) },
  'sensor.mic.analog': { controls: [pct('soundPct', 'Volume do som')], volts: (a, vcc) => ({ OUT: vcc * (0.5 + 0.48 * share(a, 'soundPct')) }) },
  'sensor.soil.resistive': {
    controls: [pct('moisturePct', 'Umidade da terra')],
    volts: (a, vcc) => ({ AO: vcc * (1 - 0.8 * share(a, 'moisturePct')), DO: share(a, 'moisturePct') >= 0.5 ? 0 : vcc }),
  },
  'sensor.float': contact('Boia levantada', '1', '2'),
  'sensor.wind': contact('Contato da volta', '1', '2'),
  'sensor.wind.vane': {
    controls: [{ key: 'directionDeg', label: 'De onde vem o vento', min: 0, max: 315, step: 45, unit: '°' }],
    ohms: (a) => VANE_OHMS[Math.round(num(a, 'directionDeg') / 45) % 8],
  },
  'sensor.ph': { controls: [{ key: 'ph', label: 'pH do líquido', min: 0, max: 14, step: 0.1, unit: '' }], volts: (a) => ({ Po: 2.5 + 0.18 * (7 - num(a, 'ph')) }) },
  'sensor.tds': { controls: [{ key: 'ppm', label: 'Sais na água', min: 0, max: 1000, step: 10, unit: ' ppm' }], volts: (a) => ({ AOUT: 2.3 * (num(a, 'ppm') / 1000) }) },
  'sensor.turbidity': { controls: [pct('dirtPct', 'Sujeira na água')], volts: (a) => ({ A: 4.2 - 1.7 * share(a, 'dirtPct') }) },
  'sensor.water.probe': { controls: [pct('levelPct', 'Valor medido')], volts: (a, vcc) => ({ AOUT: Math.min(vcc, 3) * share(a, 'levelPct') }) },
  'sensor.hall.linear': { controls: [{ key: 'fieldPct', label: 'Ímã: sul e norte', min: -100, max: 100, unit: '%' }], volts: (a, vcc) => ({ OUT: vcc * (0.5 + 0.4 * (num(a, 'fieldPct') / 100)) }) },
  'sensor.encoder.magnetic': { controls: [{ key: 'shaftDeg', label: 'Ângulo do eixo', min: 0, max: 359, unit: '°' }], volts: (a, vcc) => ({ OUT: (vcc * num(a, 'shaftDeg')) / 360 }) },
  'sensor.encoder.incremental': {
    controls: [{ key: 'step', label: 'Giro', min: 0, max: 80, unit: ' passos' }],
    volts: (a, vcc) => {
      const quarter = num(a, 'step') % 4;
      return { A: quarter === 1 || quarter === 2 ? vcc : 0, B: quarter === 2 || quarter === 3 ? vcc : 0 };
    },
  },
  'sensor.bio': { controls: [pct('signalPct', 'Força do músculo')], volts: (a, vcc) => ({ OUTPUT: vcc * (0.45 + 0.5 * share(a, 'signalPct')), 'LO-': 0, 'LO+': 0 }) },
  'sensor.touch.4': {
    controls: KEYS.map((i) => ({ key: `key${i}`, label: `Dedo na tecla ${i}`, hold: true as const })),
    volts: (a, vcc) => Object.fromEntries(KEYS.map((i) => [`OUT${i}`, a[`key${i}`] ? vcc : 0])),
  },

  'input.emergency': contact('Botão apertado', 'NC1', 'NC2', false),
  'input.switch.toggle': contact('Chave ligada', '1', '2'),
  'input.switch.rotary': {
    controls: [{ key: 'position', label: 'Posição', min: 1, max: 4, unit: '' }],
    contacts: { pairs: KEYS.map((i) => ['COM', String(i)]), closed: (a) => KEYS.map((i) => num(a, 'position') === i) },
  },
  'input.switch.dip': {
    controls: KEYS.map((i) => ({ key: `key${i}`, label: `Chave ${i}`, toggle: true as const })),
    contacts: { pairs: KEYS.map((i) => [`${i}A`, `${i}B`]), closed: (a) => KEYS.map((i) => Boolean(a[`key${i}`])) },
  },

  ...Object.fromEntries(
    ['actuator.motor.n20', 'actuator.motor.gear', 'actuator.motor.775', 'actuator.motor.encoder', 'actuator.solenoid', 'actuator.magnet', 'actuator.valve', 'actuator.linear', 'actuator.pump.12v', 'actuator.fan.axial', 'actuator.peltier'].map((id) => [id, MOTOR]),
  ),
  'actuator.servo.continuous': { servo: 'PWM' },
  'actuator.gripper': { controls: [{ key: 'angleDeg', label: 'Abertura com o código parado', min: 0, max: 180, unit: '°' }], servo: 'PWM' },
  'driver.esc': { servo: 'SIG' },

  'indicator.led.power': { lamps: { on: 'A' } },
  'indicator.speaker': { sound: 'POS' },
  'indicator.tower': { lamps: { red: 'R', yellow: 'Y', green: 'G' } },
  'module.relay.8ch': { lamps: Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i + 1, `IN${i + 1}`])), activeLow: true },
};

/** Ponte entre dois pinos que o circuito abre e fecha: transistor, relé, optoacoplador. */
export interface PartSwitch {
  pair: [string, string];
  /** Pino que manda, ou os dois lados da bobina ou do LED. */
  on: string | [plus: string, minus: string];
  /** Conduz com o comando em 0 V. */
  low?: boolean;
  /** Contato que já nasce fechado e abre quando a peça liga. */
  closed?: boolean;
  /** Fica ligado depois do pulso, enquanto houver corrente. */
  latch?: boolean;
}
const bipolar = (low = false): PartSwitch[] => [{ pair: ['C', 'E'], on: 'B', low }];
const mosfet = (low = false): PartSwitch[] => [{ pair: ['D', 'S'], on: 'G', low }];
const relay = (on: PartSwitch['on'], n = '', low = false): PartSwitch[] => [
  { pair: [`COM${n}`, `NO${n}`], on, low },
  { pair: [`COM${n}`, `NC${n}`], on, low, closed: true },
];
export const PART_SWITCHES: Record<string, PartSwitch[]> = {
  'passive.transistor.bc547': bipolar(),
  'passive.transistor.tip120': bipolar(),
  'passive.transistor.bc557': bipolar(true),
  'passive.transistor.tip127': bipolar(true),
  'passive.mosfet.n': mosfet(),
  'passive.mosfet.small': mosfet(),
  'passive.mosfet.p': mosfet(true),
  'passive.igbt': [{ pair: ['C', 'E'], on: 'G' }],
  // Em corrente alternada ele solta a cada meia onda: acompanha o comando
  'passive.triac': [{ pair: ['T1', 'T2'], on: 'G' }],
  'passive.scr': [{ pair: ['A', 'K'], on: 'G', latch: true }],
  'module.relay.bare': relay(['A1', 'A2']),
  'module.relay.1ch': relay('IN', '', true),
  'module.relay.2ch': [1, 2].flatMap((n) => relay(`IN${n}`, String(n), true)),
  'module.relay.4ch': [1, 2, 3, 4].flatMap((n) => relay(`IN${n}`, String(n), true)),
  'module.relay.8ch': [1, 2, 3, 4, 5, 6, 7, 8].flatMap((n) => relay(`IN${n}`, String(n), true)),
  'module.ssr': [{ pair: ['L1', 'T1'], on: ['DC+', 'DC-'] }],
  'module.contactor': [1, 2, 3].map((n) => ({ pair: [`L${n}`, `T${n}`], on: ['A1', 'A2'] })),
  'ic.opto4': [{ pair: ['C', 'E'], on: ['A', 'K'] }],
  'ic.opto6': [{ pair: ['C', 'E'], on: ['A', 'K'] }],
  'driver.uln2003': [1, 2, 3, 4, 5, 6, 7].map((n) => ({ pair: [`OUT${n}`, 'GND'], on: `IN${n}` })),
  'driver.mosfet.irf520': [{ pair: ['V-', 'GND'], on: 'SIG' }],
  'ic.cd4066': [1, 2, 3, 4].map((n) => ({ pair: [`${n}IN`, `${n}OUT`], on: `${n}C` })),
};

/** Portas lógicas: saída → conta e entradas. */
export type GateOp = 'nand' | 'nor' | 'and' | 'or' | 'xor' | 'not';
const quad = (op: GateOp) => Object.fromEntries([1, 2, 3, 4].map((n) => [`${n}Y`, [op, `${n}A`, `${n}B`]])) as Record<string, [GateOp, ...string[]]>;
const hex = Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => [`${n}Y`, ['not', `${n}A`]])) as Record<string, [GateOp, ...string[]]>;
export const PART_GATES: Record<string, Record<string, [GateOp, ...string[]]>> = {
  'ic.74hc00': quad('nand'),
  'ic.74hc02': quad('nor'),
  'ic.74hc04': hex,
  'ic.74hc08': quad('and'),
  'ic.74hc14': hex,
  'ic.74hc32': quad('or'),
  'ic.74hc86': quad('xor'),
  'ic.cd4093': quad('nand'),
};
/** Chips com memória ou relógio, calculados em `sim/benchNets.ts`. */
export const TIMED_CHIPS = new Set(['ic.ne555', 'ic.ne556', 'ic.cd4017', 'ic.cd4026', 'ic.cd4040', 'ic.74hc74', 'ic.74hc125', 'ic.74hc138', 'ic.74hc245', 'ic.cd4060', 'ic.opamp1', 'ic.opamp2', 'ic.opamp4', 'ic.comparator2', 'ic.comparator4', 'ic.lm386', 'ic.inamp', 'module.audio.amp', 'passive.bridge']);
