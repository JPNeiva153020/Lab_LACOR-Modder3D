import { describe, expect, it } from 'vitest';
import type { CircuitPartInstance, Wire } from '@lacor/schema';
import { CATALOG_BY_ID, LACOR_PRESETS } from '@lacor/catalog';
import { runErc } from '@lacor/circuit-core';
import { MISSIONS, findMission } from '../apps/web/src/project/missions.js';

const part = (instanceId: string, componentId: string, x: number): CircuitPartInstance => ({
  instanceId,
  componentId,
  label: instanceId,
  positionMm: [x, 0],
  rotationDeg: 0,
  attrs: { ...CATALOG_BY_ID[componentId].defaultAttrs },
});

const wire = (from: string, to: string): Wire => {
  const ref = (s: string) => {
    const [partId, pinId] = s.split(':');
    return { partId, pinId };
  };
  return { id: `${from}>${to}`, from: ref(from), to: ref(to), color: '#fff' };
};

const NO_TRACK = { leftLine: false, laps: 0, bestLapSec: null };

const progress = (
  missionId: string,
  parts: CircuitPartInstance[],
  wires: Wire[] = [],
  simTimeMs = 0,
  code = '',
) => {
  const ctx = { parts, erc: runErc(parts, wires, CATALOG_BY_ID), simTimeMs, code, track: NO_TRACK };
  return findMission(missionId)!.steps.map((s) => s.done(ctx));
};

const uno = part('u', 'board.arduino.uno', 0);

describe('missões guiadas', () => {
  it.each(MISSIONS)('$missionId não começa concluída', (mission) => {
    const start = LACOR_PRESETS.find((p) => p.id === mission.circuitId)?.circuit;
    expect(progress(mission.missionId, start?.parts ?? [], start?.wires ?? [])).not.toContain(true);
  });

  it('primeiro LED: só fecha com resistor, e a simulação é o último passo', () => {
    const parts = [uno, part('l', 'indicator.led.5mm', 200), part('r', 'passive.resistor.tht', 300)];
    const direct = [wire('u:D13', 'l:ANODE'), wire('l:CATHODE', 'u:GND_1')];
    expect(progress('first-led', parts, direct, 900)).toEqual([true, true, false, false, false]);
    const right = [wire('u:D13', 'r:A'), wire('r:B', 'l:ANODE'), wire('l:CATHODE', 'u:GND_1')];
    expect(progress('first-led', parts, right)).toEqual([true, true, true, true, false]);
    expect(progress('first-led', parts, right, 900)).not.toContain(false);
  });

  it('encontre o erro: exige os dois consertos', () => {
    const base = LACOR_PRESETS.find((p) => p.id === 'preset-led-burn')!.circuit;
    const parts = [
      ...base.parts,
      part('r', 'passive.resistor.tht', 300),
      part('b', 'power.battery.4xaa', 500),
    ];
    const wires = [
      ...base.wires.filter((w) => w.id !== 'w_led_pos' && w.id !== 'w_srv_vcc'),
      wire('uno_1:D13', 'r:A'),
      wire('r:B', 'led_1:ANODE'),
      wire('b:VCC_6V', 'servo_1:VCC'),
    ];
    expect(progress('find-fault', parts, wires)[2]).toBe(false);
    expect(progress('find-fault', parts, [...wires, wire('b:GND', 'uno_1:GND_2')])).not.toContain(false);
  });

  it('distância: TRIG e ECHO no mesmo pino não valem', () => {
    const parts = [uno, part('s', 'sensor.hcsr04', 200)];
    const power = [wire('u:5V', 's:VCC'), wire('u:GND_1', 's:GND'), wire('u:D2', 's:TRIG')];
    expect(progress('sonar', parts, [...power, wire('u:D2', 's:ECHO')])[2]).toBe(false);
    const right = [...power, wire('u:D3', 's:ECHO')];
    expect(progress('sonar', parts, right, 900)).toEqual([true, true, true, true, false]);
    expect(progress('sonar', parts, right, 900, 'long t = pulseIn(3, HIGH);')).not.toContain(false);
  });

  it('motor: conclui com ponte H, bateria e GND comum', () => {
    const parts = [
      uno,
      part('h', 'driver.l298n', 200),
      part('m', 'actuator.motor.tt', 400),
      part('b', 'power.battery.lipo2s', 600),
    ];
    const wires = [
      wire('h:OUT1', 'm:M_POS'),
      wire('h:OUT2', 'm:M_NEG'),
      wire('b:VCC_7V4', 'h:V12'),
      wire('b:GND', 'h:GND'),
      wire('u:GND_1', 'h:GND'),
      wire('u:D5', 'h:IN1'),
      wire('u:D6', 'h:IN2'),
    ];
    expect(progress('motor', parts, wires)).not.toContain(false);
  });
});
