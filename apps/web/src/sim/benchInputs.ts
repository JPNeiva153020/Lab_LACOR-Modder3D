import type { CircuitPartInstance } from '@lacor/schema';
import { makePinKey, type ElectricalNet, type NetlistResult } from '@lacor/circuit-core';
import type { SonarInput } from '@lacor/sim-kernel';
import type { FirmwareRunner } from './firmwareRobot.js';

/** Número do Arduino para um pino do catálogo: D7 → 7, A0 → 14. */
const pinNumber = (pinId: string): number | null => {
  const m = /^([AD])(\d+)$/.exec(pinId);
  return m ? Number(m[2]) + (m[1] === 'A' ? 14 : 0) : null;
};

/** Leva ao código os sensores da bancada pelos fios que o aluno ligou. */
export function feedBenchInputs(
  runner: Pick<FirmwareRunner, 'setSensorInputs' | 'setExternalPinInput'>,
  parts: CircuitPartInstance[],
  netlist: NetlistResult,
): void {
  const uno = parts.find((p) => p.componentId === 'board.arduino.uno');
  if (!uno) return;
  const net = (part: CircuitPartInstance, pin: string): ElectricalNet | undefined =>
    netlist.netById[netlist.pinToNetId[makePinKey(part.instanceId, pin)]];
  const unoPins = (n: ElectricalNet | undefined) =>
    (n?.pins ?? []).flatMap((p) => {
      const number = p.partId === uno.instanceId ? pinNumber(p.pinId) : null;
      return number === null ? [] : [number];
    });

  const sonars: SonarInput[] = [];
  for (const part of parts) {
    if (part.componentId === 'sensor.hcsr04') {
      const distanceCm = Number(part.attrs.distanceCm ?? 28);
      runner.setSensorInputs({ distanceCm });
      const [trig] = unoPins(net(part, 'TRIG'));
      const [echo] = unoPins(net(part, 'ECHO'));
      const powered = net(part, 'VCC')?.hasPower && net(part, 'GND')?.hasGround;
      if (powered && trig !== undefined && echo !== undefined && trig !== echo) sonars.push({ trig, echo, distanceCm });
    } else if (part.componentId === 'input.potentiometer.10k') {
      if (!net(part, 'VCC')?.hasPower || !net(part, 'GND')?.hasGround) continue;
      const volts = (Number(part.attrs.valuePct ?? 50) / 100) * Math.min(5, net(part, 'VCC')!.maxSupplyVoltageV);
      for (const pin of unoPins(net(part, 'SIG'))) {
        if (pin >= 14) runner.setSensorInputs({ analogVolts: { [pin - 14]: volts } });
        runner.setExternalPinInput(pin, volts > 2.5);
      }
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
  runner.setSensorInputs({ sonars });
}
