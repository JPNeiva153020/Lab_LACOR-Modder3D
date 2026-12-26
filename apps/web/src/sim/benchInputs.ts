import type { CircuitPartInstance } from '@lacor/schema';
import { makePinKey, type ElectricalNet, type NetlistResult } from '@lacor/circuit-core';
import type { ColorInput, SonarInput, WireLevel } from '@lacor/sim-kernel';
import type { FirmwareRunner } from './firmwareRobot.js';

/** Número do Arduino para um pino do catálogo: D7 → 7, A0 → 14. */
const pinNumber = (pinId: string): number | null => {
  const m = /^([AD])(\d+)$/.exec(pinId);
  return m ? Number(m[2]) + (m[1] === 'A' ? 14 : 0) : null;
};

/** Pinos do Uno ligados a um pino de uma peça da bancada. */
export function unoFinder(parts: CircuitPartInstance[], netlist: NetlistResult) {
  const uno = parts.find((p) => p.componentId === 'board.arduino.uno');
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

/** Fração da alimentação no pino S: de 1 lux no escuro a 10 mil sob o sol, com o LDR em 10 kΩ a 10 lux. */
export function ldrShare(lightPct: number): number {
  const lux = 10 ** (lightPct / 25);
  const kohm = 10 * (lux / 10) ** -0.7;
  return kohm / (kohm + 10);
}

/** Leva ao código os sensores da bancada pelos fios que o aluno ligou. */
export function feedBenchInputs(
  runner: Pick<FirmwareRunner, 'setSensorInputs' | 'setExternalPinInput'>,
  parts: CircuitPartInstance[],
  netlist: NetlistResult,
): void {
  if (!parts.some((p) => p.componentId === 'board.arduino.uno')) return;
  const { net, unoPins } = unoFinder(parts, netlist);
  /** Tensão em um pino de sinal, para a porta analógica e para a digital. */
  const setVolts = (part: CircuitPartInstance, pinId: string, volts: number) => {
    for (const pin of unoPins(net(part, pinId))) {
      if (pin >= 14) runner.setSensorInputs({ analogVolts: { [pin - 14]: volts } });
      runner.setExternalPinInput(pin, volts > 2.5);
    }
  };

  for (const part of parts) {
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
