import type { CircuitPartInstance } from '@lacor/schema';
import { CATALOG_BY_ID, MOTOR_DRIVERS, PART_BEHAVIOR, isSimulatedBoard } from '@lacor/catalog';
import { makePinKey, type ElectricalNet, type NetlistResult } from '@lacor/circuit-core';

/** O que o código está fazendo agora. */
export interface BoardState {
  pins: Record<string, boolean>;
  duty: Record<string, number>;
  servos: Record<string, number>;
  /** Zero enquanto o código não rodou: os pinos ainda estão soltos. */
  simTimeMs: number;
}

/** De onde vem o nível de um fio: nível fixo, ou pino da placa. */
type Source = number | string | null;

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
}

const TT = new Set(['actuator.motor.tt', 'actuator.motor.fa130', 'actuator.pump.mini']);
const RESISTORS = 'passive.resistor.tht';

/** Segue os fios, passando por resistores, até uma placa simulada, uma fonte ou o GND. */
function tracer(parts: CircuitPartInstance[], netlist: NetlistResult) {
  const boards = new Set(parts.filter((p) => isSimulatedBoard(p.componentId)).map((p) => p.instanceId));
  const net = (part: CircuitPartInstance, pin: string): ElectricalNet | undefined => netlist.netById[netlist.pinToNetId[makePinKey(part.instanceId, pin)]];
  const direct = (n: ElectricalNet): Source => {
    const pin = n.pins.find((p) => boards.has(p.partId) && /^[AD]\d+$/.test(p.pinId))?.pinId;
    if (pin) return pin;
    return n.hasPower ? 1 : n.hasGround ? 0 : null;
  };
  const source = (start: ElectricalNet | undefined): Source => {
    const seen = new Set<string>();
    let level = start ? [start] : [];
    for (let hop = 0; hop < 5 && level.length > 0; hop++) {
      for (const n of level) {
        const found = direct(n);
        if (found !== null) return found;
        seen.add(n.id);
      }
      level = level.flatMap((n) =>
        n.pins.flatMap((p) => {
          if (p.part.componentId !== RESISTORS) return [];
          const other = net(p.part, p.pinId === 'A' ? 'B' : 'A');
          return other && !seen.has(other.id) ? [other] : [];
        }),
      );
    }
    return null;
  };
  return { net, source };
}

/** Peças da bancada que o código comanda, pelos fios que o aluno ligou. */
export function wiredOutputs(parts: CircuitPartInstance[], netlist: NetlistResult): Record<string, PartOutputs> {
  const { net, source } = tracer(parts, netlist);
  const out: Record<string, PartOutputs> = {};

  /** Peça com pino de alimentação só funciona alimentada e com o GND comum. */
  const powered = (part: CircuitPartInstance): boolean => {
    const pins = CATALOG_BY_ID[part.componentId]?.pins ?? [];
    const grounds = pins.filter((p) => p.type === 'ground');
    return (
      pins.every((p) => p.type !== 'power' || p.nominalVoltageV !== undefined || net(part, p.id)?.hasPower) &&
      (grounds.length === 0 || grounds.some((p) => net(part, p.id)?.hasGround))
    );
  };

  /** Fio do motor → canal da ponte H que o alimenta. */
  const motorSpin = (part: CircuitPartInstance): PartOutputs['spin'] => {
    const [plus, minus] = [net(part, 'M_POS'), net(part, 'M_NEG')];
    if (!plus || !minus) return null;
    for (const driver of parts) {
      const spec = MOTOR_DRIVERS[driver.componentId];
      if (!spec || !net(driver, spec.supply)?.hasPower || !net(driver, 'GND')?.hasGround) continue;
      for (const { inputs, outputs } of spec.channels) {
        const [a, b] = outputs.map((pin) => net(driver, pin)?.id);
        const [forward, reverse] = inputs.map((pin) => source(net(driver, pin)));
        if (a === plus.id && b === minus.id) return [forward, reverse];
        if (a === minus.id && b === plus.id) return [reverse, forward];
      }
    }
    // Direto na bateria, gira sem parar
    if (plus.hasPower && minus.hasGround) return [1, 0];
    if (minus.hasPower && plus.hasGround) return [0, 1];
    return null;
  };

  for (const part of parts) {
    const behavior = PART_BEHAVIOR[part.componentId];
    if (part.componentId === 'indicator.led.5mm') {
      const [anode, cathode] = [source(net(part, 'ANODE')), source(net(part, 'CATHODE'))];
      if (anode === null || cathode === null) continue;
      // Catodo em um pino: o LED acende quando esse pino vai a 0 V
      const viaCathode = typeof cathode === 'string' && typeof anode !== 'string';
      if (cathode === 1) continue;
      out[part.instanceId] = { lamps: [{ name: 'on', source: viaCathode ? cathode : anode, activeLow: viaCathode }], sound: null, spin: null, servo: null };
      continue;
    }
    if (TT.has(part.componentId)) {
      const spin = motorSpin(part);
      if (spin) out[part.instanceId] = { lamps: [], sound: null, spin, servo: null };
      continue;
    }
    if (!behavior || !(behavior.lamps || behavior.sound || behavior.spin || behavior.servo) || !powered(part)) continue;
    if (behavior.common && !behavior.common.some((pin) => net(part, pin)?.hasGround)) continue;
    const servo = behavior.servo ? source(net(part, behavior.servo)) : null;
    out[part.instanceId] = {
      lamps: Object.entries(behavior.lamps ?? {}).flatMap(([name, pin]) => {
        const from = source(net(part, pin));
        return from === null ? [] : [{ name, source: from, activeLow: Boolean(behavior.activeLow) }];
      }),
      sound: behavior.sound ? source(net(part, behavior.sound)) : null,
      spin: behavior.spin ? [source(net(part, behavior.spin[0])), behavior.spin[1] ? source(net(part, behavior.spin[1])) : 0] : null,
      servo: typeof servo === 'string' ? servo : null,
    };
  }
  return out;
}

/** Nível médio de um fio, de 0 a 1. */
export function levelOf(source: Source, board: BoardState): number {
  if (source === null) return 0;
  if (typeof source === 'number') return source;
  return board.duty[source] ?? (board.pins[source] ? 1 : 0);
}

export const lampLevel = (lamp: Lamp, board: BoardState): number => {
  if (typeof lamp.source === 'string' && board.simTimeMs === 0) return 0;
  const level = levelOf(lamp.source, board);
  return lamp.activeLow ? 1 - level : level;
};

/** Velocidade do eixo, de −1 a 1. */
export const spinSpeed = (spin: [Source, Source], board: BoardState): number => levelOf(spin[0], board) - levelOf(spin[1], board);
