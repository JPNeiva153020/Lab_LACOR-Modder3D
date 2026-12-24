import { describe, expect, it } from 'vitest';
import { AvrSimulationRunner, compileArduinoSubsetToAvr } from '@lacor/sim-kernel';
import { generateLacorCpp, type BlockLike } from '../apps/web/src/blocks/generateCpp.js';

interface Spec {
  type: string;
  fields?: Record<string, unknown>;
  inputs?: Record<string, Spec[]>;
}
/** Encadeia blocos como o Blockly faz. */
const chain = ([first, ...rest]: Spec[]): BlockLike | null =>
  first
    ? {
        type: first.type,
        getFieldValue: (name) => first.fields?.[name],
        getInputTargetBlock: (name) => chain(first.inputs?.[name] ?? []),
        getNextBlock: () => chain(rest),
      }
    : null;
const program = (LOOP: Spec[], SETUP: Spec[] = []) => chain([{ type: 'lacor_setup_loop', inputs: { SETUP, LOOP } }]);
const led = (STATE: string): Spec => ({ type: 'lacor_digital_write', fields: { PIN: '13', STATE } });

describe('blocos', () => {
  it('o bloco de distância mede com pulseIn, como na placa real', () => {
    const code = generateLacorCpp(
      program([
        {
          type: 'lacor_if_distance',
          fields: { TRIG: '4', ECHO: '7', OP: '<', CM: 30 },
          inputs: { DO: [led('HIGH')], ELSE: [led('LOW')] },
        },
      ]),
    );
    expect(code).not.toContain('readDistanceCm');
    expect(code).toContain('pinMode(4, OUTPUT)');
    expect(code).toContain('pinMode(7, INPUT)');
    const compiled = compileArduinoSubsetToAvr(code);
    if (!compiled.ok) throw new Error(compiled.error);
    const runner = new AvrSimulationRunner();
    runner.loadWords(compiled.flashWords);
    const ledAt = (distanceCm: number) => {
      runner.setSensorInputs({ sonars: [{ trig: 4, echo: 7, distanceCm }] });
      return runner.stepCycles(3_200_000).pins.D13;
    };
    expect([ledAt(12), ledAt(80), ledAt(28), ledAt(999)]).toEqual([true, false, true, false]);
  });

  it('todos os blocos juntos compilam, e as rodas usam os pinos ligados', () => {
    const inner = [led('HIGH')];
    const code = generateLacorCpp(
      program(
        [
          { type: 'lacor_repeat', fields: { TIMES: 2 }, inputs: { DO: inner } },
          { type: 'lacor_if_line', fields: { SENSOR: 'A2', COLOR: '>' }, inputs: { DO: inner, ELSE: inner } },
          { type: 'lacor_wheels', fields: { LEFT: 50, RIGHT: -50 } },
          { type: 'lacor_servo_write', fields: { ANGLE: 45 } },
          { type: 'lacor_tone', fields: { PIN: '8', MODE: 'ON' } },
          { type: 'lacor_if_distance', inputs: { DO: inner } },
          { type: 'lacor_delay', fields: { MS: 100 } },
        ],
        [{ type: 'lacor_serial_println', fields: { TEXT: 'oi "aspas"' } }],
      ),
      [3, 5, 6, 11],
    );
    expect(code).toContain('roda(3, 5, esquerda)');
    expect(code).toContain('roda(6, 11, direita)');
    expect(compileArduinoSubsetToAvr(code)).toMatchObject({ ok: true });
  });
});
