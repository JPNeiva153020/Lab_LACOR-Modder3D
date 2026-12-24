import type { AnalogVolts, AvrRuntimeSnapshot } from '@lacor/sim-kernel';
import type { FirmwarePinBridgeInput, FirmwareSensors } from '@lacor/physics-arena';
import { lineVolts, type RobotWiring } from './robotWiring.js';

/** O que a ponte precisa do simulador do Arduino. */
export interface FirmwareRunner {
  setSensorInputs: (inputs: { distanceCm?: number; analogVolts?: AnalogVolts }) => void;
  setExternalPinInput: (arduinoPin: number, high: boolean) => void;
  step: (dtSec: number) => AvrRuntimeSnapshot;
}

/** Um passo do robô: sensores → fios → código → fios → rodas. */
export function stepFirmwareRobot(
  runner: FirmwareRunner,
  wiring: RobotWiring,
  sensors: FirmwareSensors,
  dtSec: number,
  /** Só a pista de linha segue a fiação; os outros cenários usam D5, D6 e D7. */
  followWiring: boolean,
): FirmwarePinBridgeInput {
  const analogVolts: AnalogVolts = {};
  if (followWiring) {
    wiring.line.forEach((pin, i) => {
      if (!pin) return;
      const number = Number(pin.slice(1));
      const volts = lineVolts(sensors.line[i]);
      if (pin[0] === 'A') analogVolts[number] = volts;
      runner.setExternalPinInput(pin[0] === 'A' ? 14 + number : number, volts > 2.5);
    });
  }
  runner.setSensorInputs({ distanceCm: sensors.distanceCm, analogVolts });

  const { pins, duty, servoAngleD9 } = runner.step(dtSec);
  const power = (pin: string | null) => (pin ? (duty[pin] ?? 0) : 0);
  const { motors } = wiring;
  return {
    running: true,
    d5: pins.D5,
    d6: pins.D6,
    d7: pins.D7,
    d8: pins.D8,
    servoAngleD9,
    wheels:
      followWiring && motors
        ? {
            left: power(motors.left.forward) - power(motors.left.reverse),
            right: power(motors.right.forward) - power(motors.right.reverse),
          }
        : undefined,
  };
}
