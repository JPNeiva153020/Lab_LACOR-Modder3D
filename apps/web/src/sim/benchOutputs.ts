import type { CircuitPartInstance } from '@lacor/schema';
import { CATALOG_BY_ID, MOTOR_DRIVERS, PART_BEHAVIOR } from '@lacor/catalog';
import type { NetlistResult } from '@lacor/circuit-core';
import { benchNets, levelOf, rawLevel, type BoardState, type Signal, type Source } from './benchNets.js';

export type { BoardState } from './benchNets.js';
export { levelOf } from './benchNets.js';

interface Lamp {
  name: string;
  source: Source;
  activeLow: boolean;
}

/** Ligações de uma peça que acende, gira ou apita, resolvidas uma vez por mudança no circuito. */
export interface PartOutputs {
  lamps: Lamp[];
  sound: Source;
  /** Pinos que puxam o eixo para frente e para trás. */
  spin: [Source, Source] | null;
  servo: string | null;
  /** Peça cuja tela ou giro esta mostra: o motor de passo mostra o do driver. */
  view?: string;
}

/** Peças de dois fios que giram, puxam ou esquentam. */
const isMotor = (componentId: string) => CATALOG_BY_ID[componentId]?.pins.some((p) => p.id === 'M_POS') ?? false;
/** LEDs soltos: lado positivo e lado negativo. */
const LEDS: Record<string, [string, string]> = { 'indicator.led.5mm': ['ANODE', 'CATHODE'], 'indicator.led.power': ['A', 'K'] };
const isSignal = (s: Source): s is Signal => typeof s === 'object' && s !== null;
/** De onde vem o comando de um servo: pino da placa ou canal de um driver de servos. */
const servoOf = (s: Source): string | null => (typeof s === 'string' ? s : isSignal(s) ? (s.servo ?? null) : null);
/** Corrente de um lado para o outro: só existe com os dois lados ligados. */
const across = (plus: Source, minus: Source): Signal => ({
  level: (board) => Math.max(0, rawLevel(plus, board) - rawLevel(minus, board)) || 0,
});

/** Peças da bancada que o código comanda, pelos fios que o aluno ligou. */
export function wiredOutputs(parts: CircuitPartInstance[], netlist: NetlistResult): Record<string, PartOutputs> {
  const nets = benchNets(parts, netlist);
  const { net, source } = nets;
  const out: Record<string, PartOutputs> = {};

  /** Peça com pino de alimentação só funciona alimentada e com o GND comum. A energia pode passar por uma chave ou por um relé. */
  const powered = (part: CircuitPartInstance): boolean => {
    const pins = CATALOG_BY_ID[part.componentId]?.pins ?? [];
    const grounds = pins.filter((p) => p.type === 'ground');
    const feeds = (pin: string, level: 0 | 1) => {
      const from = source(net(part, pin));
      return from === level || isSignal(from);
    };
    return (
      pins.every((p) => p.type !== 'power' || p.nominalVoltageV !== undefined || net(part, p.id)?.hasPower || feeds(p.id, 1)) &&
      (grounds.length === 0 || grounds.some((p) => net(part, p.id)?.hasGround || feeds(p.id, 0)))
    );
  };
  /** Com a energia vinda de um relé ou transistor, a peça apaga quando ele abre. */
  const live = (part: CircuitPartInstance, from: Source): Source => {
    const switched = (CATALOG_BY_ID[part.componentId]?.pins ?? []).some((p) => (p.type === 'power' || p.type === 'ground') && isSignal(source(net(part, p.id))));
    return switched && from !== null ? { level: (board) => (nets.powered(part, board) ? levelOf(from, board) : 0) } : from;
  };

  /** Fio do motor → canal da ponte H que o alimenta. */
  const motorSpin = (part: CircuitPartInstance): PartOutputs['spin'] => {
    const [plus, minus] = [net(part, 'M_POS'), net(part, 'M_NEG')];
    if (!plus || !minus) return null;
    for (const driver of parts) {
      const spec = MOTOR_DRIVERS[driver.componentId];
      if (!spec || !net(driver, spec.supply)?.hasPower || !net(driver, 'GND')?.hasGround) continue;
      for (const { inputs, outputs, enable, pwmDir, awake } of spec.channels) {
        // Com pino de força próprio, quem resolve é o caminho geral, mais abaixo
        if (enable || pwmDir || awake) continue;
        const [a, b] = outputs.map((pin) => net(driver, pin)?.id);
        const [forward, reverse] = inputs.map((pin) => source(net(driver, pin)));
        if (a === plus.id && b === minus.id) return [forward, reverse];
        if (a === minus.id && b === plus.id) return [reverse, forward];
      }
    }
    // Direto na bateria, gira sem parar
    if (plus.hasPower && minus.hasGround) return [1, 0];
    if (minus.hasPower && plus.hasGround) return [0, 1];
    // Por transistor, relé, chave ou outro chip. Pino da placa direto no motor não tem força
    const [a, b] = [source(plus), source(minus)];
    if (a === null || b === null || typeof a === 'string' || typeof b === 'string') return null;
    if (!isSignal(a) && !isSignal(b)) return a === b ? null : [a, b];
    return [across(a, b), across(b, a)];
  };

  /** ESC que alimenta as três fases do motor. */
  const escOf = (motor: CircuitPartInstance): CircuitPartInstance | undefined =>
    parts.find((p) => p.componentId === 'driver.esc' && powered(p) && ['A', 'B', 'C'].every((pin) => ['A', 'B', 'C'].some((x) => net(motor, pin) && net(motor, pin) === net(p, x))));

  /** Driver com as duas bobinas do motor de passo ligadas. */
  const stepDriverOf = (motor: CircuitPartInstance): CircuitPartInstance | undefined =>
    parts.find((d) => {
      const pairs = { 'driver.a4988': [['1A', '1B'], ['2A', '2B']], 'driver.tb6600': [['A+', 'A-'], ['B+', 'B-']] }[d.componentId];
      const same = (coil: string[], pair: string[]) => coil.every((pin) => pair.some((x) => net(motor, pin) && net(motor, pin) === net(d, x)));
      const coils = [['1A', '1B'], ['2A', '2B']];
      return pairs !== undefined && ((same(coils[0], pairs[0]) && same(coils[1], pairs[1])) || (same(coils[0], pairs[1]) && same(coils[1], pairs[0])));
    });

  for (const part of parts) {
    const behavior = PART_BEHAVIOR[part.componentId];
    if (LEDS[part.componentId]) {
      const [anode, cathode] = LEDS[part.componentId].map((pin) => source(net(part, pin)));
      if (anode === null || cathode === null) continue;
      if (isSignal(anode) || isSignal(cathode)) {
        out[part.instanceId] = { lamps: [{ name: 'on', source: across(anode, cathode), activeLow: false }], sound: null, spin: null, servo: null };
        continue;
      }
      // Catodo em um pino: o LED acende quando esse pino vai a 0 V
      const viaCathode = typeof cathode === 'string' && typeof anode !== 'string';
      if (cathode === 1) continue;
      out[part.instanceId] = { lamps: [{ name: 'on', source: viaCathode ? cathode : anode, activeLow: viaCathode }], sound: null, spin: null, servo: null };
      continue;
    }
    if (part.componentId === 'actuator.motor.brushless') {
      const esc = escOf(part);
      const signal = esc ? servoOf(source(net(esc, 'SIG'))) : null;
      if (signal) out[part.instanceId] = { lamps: [], sound: null, spin: null, servo: signal };
      continue;
    }
    if (part.componentId.startsWith('actuator.motor.nema')) {
      const driver = stepDriverOf(part);
      if (driver) out[part.instanceId] = { lamps: [], sound: null, spin: null, servo: null, view: driver.instanceId };
      continue;
    }
    if (isMotor(part.componentId)) {
      const spin = motorSpin(part);
      if (spin) out[part.instanceId] = { lamps: [], sound: null, spin, servo: null };
      continue;
    }
    if (!behavior || !(behavior.lamps || behavior.sound || behavior.spin || behavior.servo) || !powered(part)) continue;
    const common = behavior.common?.map((pin) => source(net(part, pin))).find((s) => s === 0 || isSignal(s));
    if (behavior.common && common === undefined) continue;
    const servo = behavior.servo ? source(net(part, behavior.servo)) : null;
    out[part.instanceId] = {
      lamps: Object.entries(behavior.lamps ?? {}).flatMap(([name, pin]) => {
        const from = source(net(part, pin));
        if (from === null) return [];
        const lit = live(part, common === undefined || common === 0 ? from : across(from, common));
        return [{ name, source: lit, activeLow: Boolean(behavior.activeLow) }];
      }),
      sound: behavior.sound ? live(part, source(net(part, behavior.sound))) : null,
      spin: behavior.spin ? [source(net(part, behavior.spin[0])), behavior.spin[1] ? source(net(part, behavior.spin[1])) : 0] : null,
      servo: servoOf(servo),
    };
  }
  return out;
}

export const lampLevel = (lamp: Lamp, board: BoardState): number => {
  if (typeof lamp.source === 'string' && board.simTimeMs === 0) return 0;
  const level = levelOf(lamp.source, board);
  return lamp.activeLow ? 1 - level : level;
};

/** Velocidade do eixo, de −1 a 1. */
export const spinSpeed = (spin: [Source, Source], board: BoardState): number => levelOf(spin[0], board) - levelOf(spin[1], board);
