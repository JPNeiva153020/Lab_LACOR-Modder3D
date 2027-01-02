import { CATALOG_BY_ID, CODE_DEVICES, DEVICE_DEFAULTS, DEVICE_OUTPUTS, PART_BEHAVIOR, PART_GATES, PART_SWITCHES, TIMED_CHIPS, isSimulatedBoard, type PartBehavior } from '@lacor/catalog';
import type { CircuitPartInstance } from '@lacor/schema';
import { makePinKey, type ElectricalNet, type NetlistResult } from '@lacor/circuit-core';
import { SURFACE_RGB, type BenchDevice, type ColorInput, type SonarInput, type WireLevel } from '@lacor/sim-kernel';
import { benchNets, rawLevel, type BoardState, type Signal, type Source } from './benchNets.js';
import type { FirmwareRunner } from './firmwareRobot.js';
import { dividerVolts, sensorVolts } from './sensorVolts.js';

export { ldrShare } from './sensorVolts.js';

/** Número do Arduino para um pino do catálogo: D7 → 7, A0 → 14. */
const pinNumber = (pinId: string): number | null => {
  const m = /^([AD])(\d+)$/.exec(pinId);
  return m ? Number(m[2]) + (m[1] === 'A' ? 14 : 0) : null;
};

/** Pinos do Uno ligados a um pino de uma peça da bancada. */
export function unoFinder(parts: CircuitPartInstance[], netlist: NetlistResult) {
  const uno = parts.find((p) => isSimulatedBoard(p.componentId));
  const net = (part: CircuitPartInstance, pin: string): ElectricalNet | undefined =>
    netlist.netById[netlist.pinToNetId[makePinKey(part.instanceId, pin)]];
  const unoPins = (n: ElectricalNet | undefined) =>
    (n?.pins ?? []).flatMap((p) => {
      const number = uno && p.partId === uno.instanceId ? pinNumber(p.pinId) : null;
      return number === null ? [] : [number];
    });
  return { net, unoPins };
}

/** Sensores ultrassônicos com alimentação, TRIG e ECHO ligados ao Uno. */
export function wiredSonars(parts: CircuitPartInstance[], netlist: NetlistResult): SonarInput[] {
  const { net, unoPins } = unoFinder(parts, netlist);
  return parts.flatMap((part) => {
    if (part.componentId !== 'sensor.hcsr04') return [];
    const [trig] = unoPins(net(part, 'TRIG'));
    const [echo] = unoPins(net(part, 'ECHO'));
    const powered = net(part, 'VCC')?.hasPower && net(part, 'GND')?.hasGround;
    if (!powered || trig === undefined || echo === undefined || trig === echo) return [];
    return [{ trig, echo, distanceCm: Number(part.attrs.distanceCm ?? 28) }];
  });
}

export interface WiredColor extends ColorInput {
  /** Lado do robô em que o sensor está montado. */
  side: 'left' | 'right';
}

/** Sensores de cor alimentados, com a saída e os seletores ligados. */
export function wiredColors(parts: CircuitPartInstance[], netlist: NetlistResult): WiredColor[] {
  const { net, unoPins } = unoFinder(parts, netlist);
  return parts.flatMap((part) => {
    if (part.componentId !== 'sensor.color.tcs3200') return [];
    const [out] = unoPins(net(part, 'OUT'));
    const powered = net(part, 'VCC')?.hasPower && net(part, 'GND')?.hasGround;
    if (!powered || out === undefined) return [];
    /** Fio solto lê baixo. */
    const level = (pin: string): WireLevel => {
      const wire = net(part, pin);
      return unoPins(wire)[0] ?? Boolean(wire?.hasPower);
    };
    return [{
      s0: level('S0'),
      s1: level('S1'),
      s2: level('S2'),
      s3: level('S3'),
      out,
      rgb: SURFACE_RGB[String(part.attrs.surface)] ?? SURFACE_RGB.branco,
      side: part.attrs.side === 'direita' ? ('right' as const) : ('left' as const),
    }];
  });
}

type NetOf = (part: CircuitPartInstance, pin: string) => ElectricalNet | undefined;
type PinsOf = (n: ElectricalNet | undefined) => number[];

/** Chave mecânica: o pino da placa lê o lado que está fechado. Aberto contra o GND, vale o INPUT_PULLUP. */
function feedContacts(part: CircuitPartInstance, { pairs, closed }: NonNullable<PartBehavior['contacts']>, net: NetOf, unoPins: PinsOf, set: (pin: number, high: boolean) => void): void {
  const states = closed(part.attrs);
  for (const pin of new Set(pairs.flat())) {
    const targets = unoPins(net(part, pin));
    if (targets.length === 0) continue;
    const throws = pairs.flatMap(([a, b], i) => (a === pin || b === pin ? [{ to: net(part, a === pin ? b : a), on: states[i] }] : []));
    const wired = throws.filter((t) => t.to?.hasGround || t.to?.hasPower);
    if (wired.length === 0) continue;
    const active = wired.find((t) => t.on);
    const high = active ? Boolean(active.to?.hasPower) : wired.some((t) => t.to?.hasGround);
    for (const target of targets) set(target, high);
  }
}

/** Leva ao código os sensores da bancada pelos fios que o aluno ligou. */
export function feedBenchInputs(
  runner: Pick<FirmwareRunner, 'setSensorInputs' | 'setExternalPinInput' | 'setDevices'>,
  parts: CircuitPartInstance[],
  netlist: NetlistResult,
): void {
  if (!parts.some((p) => isSimulatedBoard(p.componentId))) return;
  const { net, unoPins } = unoFinder(parts, netlist);
  /** Tensão em um pino de sinal, para a porta analógica e para a digital. */
  const setVolts = (part: CircuitPartInstance, pinId: string, volts: number) => {
    for (const pin of unoPins(net(part, pinId))) {
      if (pin >= 14) runner.setSensorInputs({ analogVolts: { [pin - 14]: volts } });
      runner.setExternalPinInput(pin, volts > 2.5);
    }
  };

  const read = (pin: number, level: boolean) => runner.setExternalPinInput(pin, level);
  for (const [n, volts] of dividerVolts(parts, net)) {
    for (const pin of unoPins(n)) {
      if (pin < 14) continue;
      runner.setSensorInputs({ analogVolts: { [pin - 14]: volts } });
      read(pin, volts > 2.5);
    }
  }

  for (const part of parts) {
    const behavior = PART_BEHAVIOR[part.componentId];
    if (behavior?.contacts) feedContacts(part, behavior.contacts, net, unoPins, read);
    if (behavior?.volts) {
      const pins = CATALOG_BY_ID[part.componentId]?.pins ?? [];
      const needs = pins.find((p) => p.type === 'power');
      const grounds = pins.filter((p) => p.type === 'ground');
      const feed = needs && net(part, needs.id);
      if ((needs && !feed?.hasPower) || !grounds.some((p) => net(part, p.id)?.hasGround)) continue;
      const volts = behavior.volts(part.attrs, Math.min(5, feed?.maxSupplyVoltageV ?? 5));
      for (const [pin, value] of Object.entries(volts)) setVolts(part, pin, Math.max(0, value));
      continue;
    }
    const supply = net(part, 'VCC');
    if (supply?.hasPower && net(part, 'GND')?.hasGround) {
      const volts = sensorVolts(part, Math.min(5, supply.maxSupplyVoltageV));
      for (const [pin, value] of Object.entries(volts ?? {})) setVolts(part, pin, value);
    }
    if (part.componentId === 'sensor.hcsr04') {
      runner.setSensorInputs({ distanceCm: Number(part.attrs.distanceCm ?? 28) });
    } else if (part.componentId === 'input.joystick.ky023') {
      // O botão só fecha contra o GND: solto, vale o INPUT_PULLUP
      if (net(part, 'GND')?.hasGround) for (const pin of unoPins(net(part, 'SW'))) runner.setExternalPinInput(pin, !part.attrs.pressed);
    } else if (part.componentId === 'input.button.tactile') {
      const sides = [
        [net(part, '1A'), net(part, '1B')],
        [net(part, '2A'), net(part, '2B')],
      ];
      const pressed = Boolean(part.attrs.pressed);
      sides.forEach((side, i) => {
        const other = sides[1 - i];
        const toGround = other.some((n) => n?.hasGround);
        if (!toGround && !other.some((n) => n?.hasPower)) return;
        // Ligado ao GND, o botão solto lê alto (INPUT_PULLUP); ligado ao 5V, lê baixo.
        for (const pin of side.flatMap(unoPins)) runner.setExternalPinInput(pin, pressed !== toGround);
      });
    }
  }
  runner.setSensorInputs({ sonars: wiredSonars(parts, netlist), colors: wiredColors(parts, netlist) });
  runner.setDevices?.(wiredDevices(parts, netlist));
}

/** Módulos que aceitam 5 V ou 3,3 V em pinos separados: basta um deles. */
const ANY_SUPPLY = new Set(['sensor.color.tcs34725', 'sensor.imu.9dof', 'sensor.rtd']);

/** Peças que o código alcança por protocolo: só entram as alimentadas e com o GND em comum. */
export function wiredDevices(parts: CircuitPartInstance[], netlist: NetlistResult): BenchDevice[] {
  const { net, unoPins } = unoFinder(parts, netlist);
  const board = parts.find((p) => isSimulatedBoard(p.componentId));
  if (!board) return [];
  const mega = board.componentId === 'board.arduino.mega';
  /** SDA e SCL da placa: A4 e A5 no Uno, pinos próprios no Mega. */
  const onBus = (n: ElectricalNet | undefined, ids: string[]) => n?.pins.some((p) => p.partId === board.instanceId && ids.includes(p.pinId)) ?? false;
  return parts.flatMap((part) => {
    if (!CODE_DEVICES.has(part.componentId)) return [];
    const specs = CATALOG_BY_ID[part.componentId].pins;
    const supplies = specs.filter((p) => p.type === 'power' && p.nominalVoltageV === undefined);
    const grounds = specs.filter((p) => p.type === 'ground');
    const fed = (p: { id: string }) => Boolean(net(part, p.id)?.hasPower);
    if (supplies.length > 0 && !(ANY_SUPPLY.has(part.componentId) ? supplies.some(fed) : supplies.every(fed))) return [];
    if (grounds.length > 0 && !grounds.some((p) => net(part, p.id)?.hasGround)) return [];
    const pins: Record<string, number> = {};
    for (const { id } of specs) {
      const wire = net(part, id);
      // O fio de dados pode passar por um resistor, como na fita de LED
      const near = unoPins(wire)[0] ?? wire?.pins.flatMap((p) => (p.part.componentId === 'passive.resistor.tht' ? unoPins(net(p.part, p.pinId === 'A' ? 'B' : 'A')) : []))[0];
      if (near !== undefined && near < 20) pins[id] = near;
    }
    // No TB6600 o sinal pode entrar pelo lado +, ou pelo − com o + no 5 V
    if (part.componentId === 'driver.tb6600') for (const id of ['PUL', 'DIR', 'ENA']) if (pins[`${id}+`] === undefined && pins[`${id}-`] !== undefined) pins[`${id}+`] = pins[`${id}-`];
    const serial = part.componentId === 'ic.74hc595' ? net(part, 'SER')?.pins.find((p) => p.part.componentId === 'ic.74hc595' && p.pinId === 'QHS')?.partId : undefined;
    return [{
      id: part.instanceId,
      kind: part.componentId,
      pins,
      i2c: onBus(net(part, 'SDA'), mega ? ['SDA'] : ['A4', 'SDA']) && onBus(net(part, 'SCL'), mega ? ['SCL'] : ['A5', 'SCL']),
      attrs: { ...DEVICE_DEFAULTS[part.componentId], ...part.attrs },
      ...(serial ? { from: serial } : {}),
    }];
  });
}

const isChip = (id: string) => id in PART_GATES || id in PART_SWITCHES || TIMED_CHIPS.has(id) || id in DEVICE_OUTPUTS;

interface ChipWire {
  pins: number[];
  signal: Signal;
}
interface ChipFeed {
  wires: ChipWire[];
  inputs: Array<{ key: string; from: Source }>;
}
const chipWires = new WeakMap<NetlistResult, ChipFeed>();

/** Chips, transistores e relés ligados em pinos da placa: o nível muda sozinho, e por isso é lido a cada quadro. */
export function feedChips(runner: Pick<FirmwareRunner, 'setSensorInputs' | 'setExternalPinInput' | 'setDeviceVolts'>, parts: CircuitPartInstance[], netlist: NetlistResult, board: BoardState): void {
  let feed = chipWires.get(netlist);
  if (!feed) {
    const { incoming, boards, deviceInputs } = benchNets(parts, netlist);
    const wires = netlist.nets.flatMap((n) => {
      // Sensores com valor fixo já chegam pelo feedBenchInputs
      if (!n.pins.some((p) => boards.has(p.partId)) || n.pins.every((p) => boards.has(p.partId) || !isChip(p.part.componentId))) return [];
      const pins = n.pins.flatMap((p) => {
        const number = boards.has(p.partId) ? pinNumber(p.pinId) : null;
        return number === null ? [] : [number];
      });
      const signal = pins.length > 0 ? incoming(n) : null;
      return signal ? [{ pins, signal }] : [];
    });
    feed = { wires, inputs: deviceInputs };
    chipWires.set(netlist, feed);
  }
  if (feed.inputs.length > 0) {
    const volts: Record<string, number> = {};
    for (const { key, from } of feed.inputs) {
      const level = rawLevel(from, board);
      if (!Number.isNaN(level)) volts[key] = level * 5;
    }
    runner.setDeviceVolts?.(volts);
  }
  for (const { pins, signal } of feed.wires) {
    const level = rawLevel(signal, board);
    for (const pin of pins) {
      // Fio solto: vale o INPUT_PULLUP
      runner.setExternalPinInput(pin, Number.isNaN(level) || level > 0.5);
      if (pin >= 14 && !Number.isNaN(level)) runner.setSensorInputs({ analogVolts: { [pin - 14]: level * 5 } });
    }
  }
}
