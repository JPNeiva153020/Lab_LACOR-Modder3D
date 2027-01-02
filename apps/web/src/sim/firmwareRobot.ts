import type { AnalogVolts, AvrRuntimeSnapshot, BenchDevice, SensorInputs } from '@lacor/sim-kernel';
import type { ArenaScenarioId, FirmwarePinBridgeInput, FirmwareSensors } from '@lacor/physics-arena';
import { lineVolts, wheelPower, type RobotWiring } from './robotWiring.js';

/** O que a ponte precisa do simulador do Arduino. */
export interface FirmwareRunner {
  setSensorInputs: (inputs: SensorInputs) => void;
  setExternalPinInput: (arduinoPin: number, high: boolean) => void;
  step: (dtSec: number) => AvrRuntimeSnapshot;
  setDevices?: (list: BenchDevice[]) => void;
  setDeviceVolts?: (volts: Record<string, number>) => void;
}

/** Na linha a fiação manda sempre; nos outros testes, só com os dois motores ligados. Senão valem D5, D6 e D7. */
export function followsWiring(wiring: RobotWiring, scenario: ArenaScenarioId): boolean {
  if (scenario === 'line_follower') return true;
  if (scenario === 'ftc_modular' || !wiring.motors) return false;
  const { left, right } = wiring.motors;
  return Boolean(left.forward && left.reverse && right.forward && right.reverse);
}

/** Um passo do robô: sensores → fios → código → fios → rodas. */
export function stepFirmwareRobot(
  runner: FirmwareRunner,
  wiring: RobotWiring,
  sensors: FirmwareSensors,
  dtSec: number,
  /** Ver followsWiring. */
  followWiring: boolean,
  /** Lado de cada sensor de cor ligado, na ordem da bancada. */
  colorSides: Array<'left' | 'right'> = [],
  /** Câmera ligada ao D0, na pista de linha. */
  watch?: (sensors: FirmwareSensors, dtSec: number) => void,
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
  const { colors } = sensors;
  runner.setSensorInputs({
    distanceCm: sensors.distanceCm,
    analogVolts,
    colorValues: colors && colorSides.map((side) => colors[side]),
  });

  watch?.(sensors, dtSec);
  const { pins, duty, servoAngleD9 } = runner.step(dtSec);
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
            left: wheelPower(motors.left, duty),
            right: wheelPower(motors.right, duty),
          }
        : undefined,
  };
}
