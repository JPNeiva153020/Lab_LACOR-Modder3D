import type { CircuitPartInstance } from '@lacor/schema';
import { makePinKey, type NetlistResult } from '@lacor/circuit-core';
import { MOTOR_DRIVERS, isSimulatedBoard } from '@lacor/catalog';
import { wiredCamera, type WiredCamera } from './serialCamera.js';

const LINE_BAR = 'sensor.ir.line_5ch';
const TT_MOTOR = 'actuator.motor.tt';

/** Um canal da ponte H: pinos do Arduino que mandam frente e ré. */
interface MotorChannel {
  forward: string | null;
  reverse: string | null;
  /** Pino que dá a força do canal, quando ela não vem das duas entradas. */
  enable?: string | null;
  /** Um pino dá a força e o outro o sentido; 'back' quando o motor está com os fios trocados. */
  mode?: 'dir' | 'back';
}

/** Força da roda, de −1 a 1. */
export function wheelPower({ forward, reverse, enable, mode }: MotorChannel, duty: Record<string, number>): number {
  const of = (pin: string | null) => (pin ? (duty[pin] ?? 0) : 0);
  const force = enable ? of(enable) : 1;
  if (mode) return of(forward) * (of(reverse) > 0.5 === (mode === 'dir') ? 1 : -1) * force;
  return (of(forward) - of(reverse)) * force;
}

/** Como a bancada ligou o Arduino ao robô. É isto que o código controla na Arena. */
export interface RobotWiring {
  /** null quando não há ponte H: a Arena cai no controle simples por D5, D6 e D7. */
  motors: { left: MotorChannel; right: MotorChannel } | null;
  /** Pino do Arduino em que cada sensor S1..S5 chega. */
  line: Array<string | null>;
  /** Câmera com visão, se houver uma na bancada. */
  camera: WiredCamera | null;
  /** O que falta ligar, em ordem de importância. */
  missing: string[];
}

/** O primeiro canal da ponte H move a roda esquerda; o segundo, a direita. */
export function resolveRobotWiring(
  parts: CircuitPartInstance[],
  netlist: NetlistResult,
): RobotWiring {
  const uno = parts.find((p) => isSimulatedBoard(p.componentId));
  /** Ponte de um motor só vale por um lado: a segunda da bancada move o outro. */
  const sides = parts.flatMap((driver) => (MOTOR_DRIVERS[driver.componentId]?.channels ?? []).map((channel) => ({ driver, channel }))).slice(0, 2);
  const drivers = [...new Set(sides.map((s) => s.driver))];
  const bar = parts.find((p) => p.componentId === LINE_BAR);
  const missing: string[] = [];

  const net = (part: CircuitPartInstance | undefined, pin: string) =>
    part ? netlist.netById[netlist.pinToNetId[makePinKey(part.instanceId, pin)]] : undefined;
  const unoPin = (part: CircuitPartInstance | undefined, pin: string): string | null =>
    net(part, pin)?.pins.find((p) => p.partId === uno?.instanceId && /^[AD]\d+$/.test(p.pinId))?.pinId ?? null;
  const grounded = (part: CircuitPartInstance | undefined) =>
    net(part, 'GND')?.pins.some((p) => p.partId === uno?.instanceId && p.spec.type === 'ground') ?? false;

  if (!uno) missing.push('Coloque um Arduino Uno na bancada');

  let motors: RobotWiring['motors'] = null;
  if (sides.length === 0) missing.push('Coloque uma ponte H L298N para mover as rodas');
  else {
    const supplyOf = (driver: CircuitPartInstance) => MOTOR_DRIVERS[driver.componentId].supply;
    const powered = (driver: CircuitPartInstance) => net(driver, supplyOf(driver))?.pins.some((p) => p.part.componentId.startsWith('power.')) ?? false;
    for (const driver of drivers) {
      if (!powered(driver)) missing.push(`Ligue a bateria (+) no ${supplyOf(driver) === 'V12' ? '12V' : supplyOf(driver)} da ponte H`);
      if (!grounded(driver)) missing.push('Una o GND da ponte H ao GND do Arduino');
    }

    const channel = (side: string, { driver, channel: spec }: (typeof sides)[number]): MotorChannel => {
      const { inputs: [inA, inB], outputs: [a, b], enable, pwmDir, awake = [] } = spec;
      const off = { forward: null, reverse: null };
      const reaches = (out: string, motorPin: string) =>
        net(driver, out)?.pins.some((p) => p.part.componentId === TT_MOTOR && p.pinId === motorPin) ?? false;
      const direct = reaches(a, 'M_POS') && reaches(b, 'M_NEG');
      const swapped = reaches(a, 'M_NEG') && reaches(b, 'M_POS');
      if (!direct && !swapped) {
        missing.push(`Ligue o motor ${side} em ${a} e ${b}`);
        return off;
      }
      const pins = [unoPin(driver, inA), unoPin(driver, inB)];
      if (pins.includes(null)) missing.push(`Ligue ${inA} e ${inB} a pinos do Arduino`);
      if (!powered(driver) || !grounded(driver)) return off;
      const sleeping = [...awake, ...(enable ? [enable] : [])].filter((pin) => unoPin(driver, pin) === null && !net(driver, pin)?.hasPower);
      if (sleeping.length > 0) {
        missing.push(`Ligue ${sleeping.join(' e ')} da ponte H ao 5V ou a pinos do Arduino`);
        return off;
      }
      const extra = enable && unoPin(driver, enable) ? { enable: unoPin(driver, enable) } : {};
      if (pwmDir) return { forward: pins[0], reverse: pins[1], mode: direct ? 'dir' : 'back', ...extra };
      // Fios do motor invertidos fazem a roda girar ao contrário, como no robô real.
      return direct ? { forward: pins[0], reverse: pins[1], ...extra } : { forward: pins[1], reverse: pins[0], ...extra };
    };
    const off = { forward: null, reverse: null };
    if (sides.length < 2) missing.push('Esta ponte move um motor só: coloque outra para a segunda roda');
    motors = {
      left: channel('esquerdo', sides[0]),
      right: sides[1] ? channel('direito', sides[1]) : off,
    };
  }

  let line: RobotWiring['line'] = [null, null, null, null, null];
  const camera = wiredCamera(parts, netlist);
  if (camera?.missing) missing.push(camera.missing);
  if (!bar) {
    if (!camera) missing.push('Coloque a barra de 5 sensores ou a câmera para ler a linha');
  }
  else {
    const powered = net(bar, 'VCC')?.hasPower ?? false;
    if (!powered || !grounded(bar)) missing.push('Alimente a barra de sensores: VCC no 5V e GND no GND');
    else {
      line = ['S1', 'S2', 'S3', 'S4', 'S5'].map((pin) => unoPin(bar, pin));
      const loose = line.flatMap((pin, i) => (pin ? [] : [`S${i + 1}`]));
      if (loose.length) missing.push(`Ligue ${loose.join(', ')} a pinos do Arduino`);
    }
  }
  return { motors, line, camera, missing };
}

/** Tensão do TCRT5000: perto de 0,4 V no branco e de 4,4 V no preto. */
export const lineVolts = (black: number): number => 0.4 + 4 * black;
