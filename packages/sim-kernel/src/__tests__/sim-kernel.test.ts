import { describe, expect, it } from 'vitest';
import {
  AvrSimulationRunner,
  FIRMWARE_PRESETS,
  compileArduinoSubsetToAvr,
  encodeIntelHex,
  parseIntelHex,
} from '../index.js';

describe('@lacor/sim-kernel (avr8js real ATmega328P)', () => {
  it('roundtrips ATmega328P flash words via Intel HEX', () => {
    const words = Uint16Array.from([0xe001, 0x9a25, 0xcfff]);
    const hex = encodeIntelHex(words);
    const buf = new Uint8Array(64);
    const loaded = parseIntelHex(hex, buf);
    expect(loaded).toBe(6);
    const back = new Uint16Array(buf.buffer, 0, 3);
    expect([...back]).toEqual([...words]);
  });

  it('executes fw-blink-serial on avr8js, toggling D13 and emitting real USART0 serial lines', () => {
    const preset = FIRMWARE_PRESETS.find((p) => p.id === 'fw-blink-serial')!;
    const compiled = compileArduinoSubsetToAvr(preset.code);
    expect(compiled.ok).toBe(true);
    if (!compiled.ok) return;

    const runner = new AvrSimulationRunner();
    let serialOut = '';
    runner.onSerialByte((b) => {
      serialOut += String.fromCharCode(b);
    });
    runner.loadWords(compiled.flashWords);

    const seenStates = new Set<boolean>();
    // Step ~1.1s virtual time (16MHz * 1.1s = 17.6M cycles) in 50ms chunks
    for (let i = 0; i < 22; i++) {
      const snap = runner.stepCycles(800_000);
      seenStates.add(snap.pins.D13);
    }

    expect(seenStates.has(true)).toBe(true);
    expect(seenStates.has(false)).toBe(true);
    expect(serialOut).toContain('[LACOR] Boot ATmega328P @ 16MHz OK');
    expect(serialOut).toContain('[LACOR] D13 = HIGH (LED ACESO)');
    expect(serialOut).toContain('[LACOR] D13 = LOW (LED APAGADO)');
  });

  it('executes fw-servo-sweep on avr8js and updates Timer1 D9 servo angles', () => {
    const preset = FIRMWARE_PRESETS.find((p) => p.id === 'fw-servo-sweep')!;
    const compiled = compileArduinoSubsetToAvr(preset.code);
    expect(compiled.ok).toBe(true);
    if (!compiled.ok) return;

    const runner = new AvrSimulationRunner();
    let serialOut = '';
    runner.onSerialByte((b) => {
      serialOut += String.fromCharCode(b);
    });
    runner.loadWords(compiled.flashWords);

    const seenAngles = new Set<number>();
    for (let i = 0; i < 36; i++) {
      const snap = runner.stepCycles(800_000);
      if (snap.servoAngleD9 !== null) {
        seenAngles.add(snap.servoAngleD9);
      }
    }

    expect(seenAngles.has(25)).toBe(true);
    expect(seenAngles.has(90)).toBe(true);
    expect(seenAngles.has(155)).toBe(true);
    expect(serialOut).toContain('[MG995] Angulo = 25 deg');
    expect(serialOut).toContain('[MG995] Angulo = 155 deg');
  }, 15000);

  it('compiles and runs custom user-edited Serial output on avr8js', () => {
    const customCode = `
      void setup() {
        Serial.begin(9600);
        Serial.println("LACOR 2027 OK");
      }
      void loop() {
        delay(50);
      }
    `;
    const compiled = compileArduinoSubsetToAvr(customCode);
    expect(compiled.ok).toBe(true);
    if (!compiled.ok) return;

    const runner = new AvrSimulationRunner();
    let out = '';
    runner.onSerialByte((b) => {
      out += String.fromCharCode(b);
    });
    runner.loadWords(compiled.flashWords);
    runner.stepCycles(1_000_000);
    expect(out).toContain('LACOR 2027 OK');
  });
});
