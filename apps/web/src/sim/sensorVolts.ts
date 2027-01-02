import { PART_BEHAVIOR, ldrOhms } from '@lacor/catalog';
import type { ElectricalNet } from '@lacor/circuit-core';
import type { CircuitPartInstance } from '@lacor/schema';

type NetOf = (part: CircuitPartInstance, pin: string) => ElectricalNet | undefined;

/** Fração da alimentação no pino S do módulo, com o LDR do lado do GND. */
export function ldrShare(lightPct: number): number {
  const ohms = ldrOhms(lightPct);
  return ohms / (ohms + 10_000);
}

/** Tensão em cada saída de um sensor alimentado em `vcc`, ou null para as outras peças. */
export function sensorVolts(part: CircuitPartInstance, vcc: number): Record<string, number> | null {
  const { attrs } = part;
  const pct = (key: string) => (Number(attrs[key] ?? 50) / 100) * vcc;
  switch (part.componentId) {
    case 'input.potentiometer.10k':
      return { SIG: pct('valuePct') };
    case 'sensor.light.ky018':
      return { SIG: vcc * ldrShare(Number(attrs.lightPct ?? 60)) };
    case 'sensor.pir.hcsr501':
      return { OUT: attrs.motion ? 3.3 : 0 };
    case 'sensor.ir.fc51':
      return { OUT: Number(attrs.distanceCm ?? 20) <= Number(attrs.rangeCm ?? 10) ? 0 : vcc };
    case 'input.joystick.ky023':
      return { VRX: pct('xPct'), VRY: pct('yPct') };
  }
  return PART_BEHAVIOR[part.componentId]?.volts?.(attrs, vcc) ?? null;
}

/** Resistência de uma peça de dois terminais, ou null para as outras. */
function ohmsOf(part: CircuitPartInstance): number | null {
  if (part.componentId === 'passive.resistor.tht') return Math.max(1, Number(part.attrs.resistanceOhms ?? 220));
  return PART_BEHAVIOR[part.componentId]?.ohms?.(part.attrs) ?? null;
}

/** Divisor de tensão no meio de resistores: a conta que o multímetro mostraria. */
export function dividerVolts(parts: CircuitPartInstance[], net: NetOf): Array<[ElectricalNet, number]> {
  const links = parts.flatMap((part) => {
    const ohms = ohmsOf(part);
    const ends = PART_BEHAVIOR[part.componentId]?.ends ?? ['A', 'B'];
    const [a, b] = ends.map((pin) => net(part, pin));
    return ohms !== null && a && b && a !== b ? [{ a, b, ohms, sensor: part.componentId !== 'passive.resistor.tht' }] : [];
  });
  // Sem um sensor resistivo, resistores são só os dos LEDs e botões
  const reached = new Set(links.filter((l) => l.sensor).flatMap((l) => [l.a, l.b]));
  if (reached.size === 0) return [];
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
  return loose.filter((n) => reached.has(n)).map((n) => [n, volts.get(n)!]);
}
