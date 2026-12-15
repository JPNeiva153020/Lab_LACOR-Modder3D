import {
  AVRClock,
  AVRIOPort,
  AVRTimer,
  AVRUSART,
  CPU,
  PinState,
  avrInstruction,
  clockConfig,
  portBConfig,
  portCConfig,
  portDConfig,
  timer0Config,
  timer1Config,
  usart0Config,
} from 'avr8js';
import { parseIntelHex } from './intelHex.js';

export const ATMEGA328P_FREQ_HZ = 16_000_000;

const DATA_GPIOR0 = 0x3e; // Live HC-SR04 Ultrasonic Distance (0..255 cm)
const DATA_GPIOR1 = 0x4a;
const DATA_GPIOR2 = 0x4b;
const DATA_ADCH = 0x79; // Live Analog A0 (0..255)

export interface AvrRuntimeSnapshot {
  cycles: number;
  simTimeMs: number;
  pins: Record<string, boolean>;
  servoAngleD9: number | null;
}

export class AvrSimulationRunner {
  private readonly flashBytes = new Uint8Array(0x8000); // 32 KB ATmega328P Flash
  private readonly flashWords = new Uint16Array(this.flashBytes.buffer);
  private cpu: CPU;
  private portB!: AVRIOPort;
  private portD!: AVRIOPort;
  private usart!: AVRUSART;

  private readonly pins: Record<string, boolean> = {
    D2: false,
    D3: false,
    D4: false,
    D5: false,
    D6: false,
    D7: false,
    D8: false,
    D9: false,
    D10: false,
    D11: false,
    D12: false,
    D13: false,
  };

  private servoAngleD9: number | null = null;
  private distanceCm = 50;
  private analogA0 = 128;
  private serialCallback: ((byte: number) => void) | null = null;

  constructor() {
    this.cpu = new CPU(this.flashWords);
    this.initPeripherals();
  }

  private initPeripherals(): void {
    this.cpu = new CPU(this.flashWords);
    new AVRClock(this.cpu, ATMEGA328P_FREQ_HZ, clockConfig);
    this.portB = new AVRIOPort(this.cpu, portBConfig);
    new AVRIOPort(this.cpu, portCConfig);
    this.portD = new AVRIOPort(this.cpu, portDConfig);
    new AVRTimer(this.cpu, timer0Config);
    new AVRTimer(this.cpu, timer1Config);
    this.usart = new AVRUSART(this.cpu, usart0Config, ATMEGA328P_FREQ_HZ);

    this.portB.addListener(() => {
      for (let bit = 0; bit <= 5; bit++) {
        this.pins[`D${8 + bit}`] = this.portB.pinState(bit) === PinState.High;
      }
    });

    this.portD.addListener(() => {
      for (let bit = 2; bit <= 7; bit++) {
        this.pins[`D${bit}`] = this.portD.pinState(bit) === PinState.High;
      }
    });

    this.usart.onByteTransmit = (byte: number) => {
      this.serialCallback?.(byte);
    };

    for (const key of Object.keys(this.pins)) {
      this.pins[key] = false;
    }
    this.servoAngleD9 = null;
    this.cpu.data[DATA_GPIOR0] = this.distanceCm;
    this.cpu.data[DATA_ADCH] = this.analogA0;
  }

  onSerialByte(cb: (byte: number) => void): void {
    this.serialCallback = cb;
  }

  loadWords(words: Uint16Array): number {
    this.flashBytes.fill(0);
    this.flashWords.set(words.subarray(0, this.flashWords.length));
    this.initPeripherals();
    return words.length * 2;
  }

  loadIntelHex(hex: string): number {
    this.flashBytes.fill(0);
    const bytes = parseIntelHex(hex, this.flashBytes);
    this.initPeripherals();
    return bytes;
  }

  reset(): void {
    this.initPeripherals();
  }

  setExternalPinInput(arduinoPin: number, high: boolean): void {
    if (arduinoPin >= 2 && arduinoPin <= 7) {
      this.portD.setPin(arduinoPin, high);
      this.pins[`D${arduinoPin}`] = high;
    } else if (arduinoPin >= 8 && arduinoPin <= 13) {
      this.portB.setPin(arduinoPin - 8, high);
      this.pins[`D${arduinoPin}`] = high;
    }
  }

  setSensorInputs(inputs: { distanceCm?: number; analogA0?: number }): void {
    if (inputs.distanceCm !== undefined) {
      this.distanceCm = Math.max(0, Math.min(255, Math.round(inputs.distanceCm)));
      this.cpu.data[DATA_GPIOR0] = this.distanceCm;
    }
    if (inputs.analogA0 !== undefined) {
      this.analogA0 = Math.max(0, Math.min(255, Math.round(inputs.analogA0)));
      this.cpu.data[DATA_ADCH] = this.analogA0;
    }
  }

  stepCycles(cyclesToRun: number): AvrRuntimeSnapshot {
    const target = this.cpu.cycles + cyclesToRun;
    while (this.cpu.cycles < target) {
      avrInstruction(this.cpu);
      this.cpu.tick();
    }

    // Read ATmega328P GPIOR1/GPIOR2 registers written alongside Timer1 OCR1AL for D9 Servo
    if (this.cpu.data[DATA_GPIOR2] === 0xa5) {
      this.servoAngleD9 = Math.max(0, Math.min(180, this.cpu.data[DATA_GPIOR1]));
    }

    return this.getState();
  }

  getState(): AvrRuntimeSnapshot {
    return {
      cycles: this.cpu.cycles,
      simTimeMs: Number((this.cpu.cycles / (ATMEGA328P_FREQ_HZ / 1000)).toFixed(1)),
      pins: { ...this.pins },
      servoAngleD9: this.servoAngleD9,
    };
  }
}
