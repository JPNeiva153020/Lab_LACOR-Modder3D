import { CATALOG_BY_ID, PART_BEHAVIOR, PART_GATES, PART_SWITCHES, TIMED_CHIPS, isSimulatedBoard, ldrOhms, type PartBehavior } from '@lacor/catalog';
import type { CircuitPartInstance } from '@lacor/schema';
import { makePinKey, type ElectricalNet, type NetlistResult } from '@lacor/circuit-core';
import type { ColorInput, SonarInput, WireLevel } from '@lacor/sim-kernel';
import { benchNets, rawLevel, type BoardState, type Signal } from './benchNets.js';
import type { FirmwareRunner } from './firmwareRobot.js';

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

const SURFACES: Record<string, ColorInput['rgb']> = {
  branco: [0.95, 0.95, 0.95],
  preto: [0.08, 0.08, 0.08],
  verde: [0.12, 0.55, 0.22],
  vermelho: [0.7, 0.12, 0.1],
  azul: [0.1, 0.25, 0.65],
};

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
      rgb: SURFACES[String(part.attrs.surface)] ?? SURFACES.branco,
      side: part.attrs.side === 'direita' ? ('right' as const) : ('left' as const),
    }];
  });
}

/** Fração da alimentação no pino S do módulo, com o LDR do lado do GND. */
export function ldrShare(lightPct: number): number {
  const ohms = ldrOhms(lightPct);
  return ohms / (ohms + 10_000);
}

type NetOf = (part: CircuitPartInstance, pin: string) => ElectricalNet | undefined;
type PinsOf = (n: ElectricalNet | undefined) => number[];

/** Resistência de uma peça de dois terminais, ou null para as outras. */
function ohmsOf(part: CircuitPartInstance): number | null {
  if (part.componentId === 'passive.resistor.tht') return Math.max(1, Number(part.attrs.resistanceOhms ?? 220));
  return PART_BEHAVIOR[part.componentId]?.ohms?.(part.attrs) ?? null;
}

/** Divisor de tensão no meio de resistores: a conta que o multímetro mostraria em A0 a A5. */
function feedDividers(parts: CircuitPartInstance[], net: NetOf, unoPins: PinsOf, set: (pin: number, volts: number) => void): void {
  const links = parts.flatMap((part) => {
    const ohms = ohmsOf(part);
    const [a, b] = [net(part, 'A'), net(part, 'B')];
    return ohms !== null && a && b && a !== b ? [{ a, b, ohms, sensor: part.componentId !== 'passive.resistor.tht' }] : [];
  });
  // Sem um sensor resistivo, resistores são só os dos LEDs e botões
  if (!links.some((l) => l.sensor)) return;
  const nodes = [...new Set(links.flatMap((l) => [l.a, l.b]))];
  const volts = new Map(nodes.map((n) => [n, n.hasPower ? Math.min(5, n.maxSupplyVoltageV) : 0]));
  const loose = nodes.filter((n) => !n.hasPower && !n.hasGround);
  // Cada nó é a média dos vizinhos pelo peso da ligação; poucas peças, converge logo
  for (let i = 0; i < 200; i++) {
    for (const n of loose) {
      let [sum, weight] = [0, 0];
      for (const { a, b, ohms } of links) {
        if (a !== n && b !== n) continue;
        sum += volts.get(a === n ? b : a)! / ohms;
        weight += 1 / ohms;
      }
      volts.set(n, sum / weight);
    }
  }
  for (const n of loose) for (const pin of unoPins(n)) if (pin >= 14) set(pin, volts.get(n)!);
}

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
  runner: Pick<FirmwareRunner, 'setSensorInputs' | 'setExternalPinInput'>,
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
  feedDividers(parts, net, unoPins, (pin, volts) => {
    runner.setSensorInputs({ analogVolts: { [pin - 14]: volts } });
    read(pin, volts > 2.5);
  });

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
    const powered = Boolean(supply?.hasPower && net(part, 'GND')?.hasGround);
    const vcc = Math.min(5, supply?.maxSupplyVoltageV ?? 0);
    if (part.componentId === 'sensor.hcsr04') {
      runner.setSensorInputs({ distanceCm: Number(part.attrs.distanceCm ?? 28) });
    } else if (part.componentId === 'input.potentiometer.10k') {
      if (powered) setVolts(part, 'SIG', (Number(part.attrs.valuePct ?? 50) / 100) * vcc);
    } else if (part.componentId === 'sensor.light.ky018') {
      if (powered) setVolts(part, 'SIG', vcc * ldrShare(Number(part.attrs.lightPct ?? 60)));
    } else if (part.componentId === 'sensor.pir.hcsr501') {
      if (powered) setVolts(part, 'OUT', part.attrs.motion ? 3.3 : 0);
    } else if (part.componentId === 'sensor.ir.fc51') {
      const near = Number(part.attrs.distanceCm ?? 20) <= Number(part.attrs.rangeCm ?? 10);
      if (powered) setVolts(part, 'OUT', near ? 0 : vcc);
    } else if (part.componentId === 'input.joystick.ky023') {
      if (powered) {
        setVolts(part, 'VRX', (Number(part.attrs.xPct ?? 50) / 100) * vcc);
        setVolts(part, 'VRY', (Number(part.attrs.yPct ?? 50) / 100) * vcc);
      }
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
}

const isChip = (id: string) => id in PART_GATES || id in PART_SWITCHES || TIMED_CHIPS.has(id);

interface ChipWire {
  pins: number[];
  signal: Signal;
}
const chipWires = new WeakMap<NetlistResult, ChipWire[]>();

/** Chips, transistores e relés ligados em pinos da placa: o nível muda sozinho, e por isso é lido a cada quadro. */
export function feedChips(runner: Pick<FirmwareRunner, 'setSensorInputs' | 'setExternalPinInput'>, parts: CircuitPartInstance[], netlist: NetlistResult, board: BoardState): void {
  let wires = chipWires.get(netlist);
  if (!wires) {
    const { incoming, boards } = benchNets(parts, netlist);
    wires = netlist.nets.flatMap((n) => {
      // Sensores com valor fixo já chegam pelo feedBenchInputs
      if (!n.pins.some((p) => boards.has(p.partId)) || n.pins.every((p) => boards.has(p.partId) || !isChip(p.part.componentId))) return [];
      const pins = n.pins.flatMap((p) => {
        const number = boards.has(p.partId) ? pinNumber(p.pinId) : null;
        return number === null ? [] : [number];
      });
      const signal = pins.length > 0 ? incoming(n) : null;
      return signal ? [{ pins, signal }] : [];
    });
    chipWires.set(netlist, wires);
  }
  for (const { pins, signal } of wires) {
    const level = rawLevel(signal, board);
    for (const pin of pins) {
      // Fio solto: vale o INPUT_PULLUP
      runner.setExternalPinInput(pin, Number.isNaN(level) || level > 0.5);
      if (pin >= 14 && !Number.isNaN(level)) runner.setSensorInputs({ analogVolts: { [pin - 14]: level * 5 } });
    }
  }
}
