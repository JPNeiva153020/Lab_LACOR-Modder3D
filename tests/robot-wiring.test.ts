import { describe, expect, it } from 'vitest';
import { CATALOG_BY_ID } from '@lacor/catalog';
import { runErc } from '@lacor/circuit-core';
import type { CircuitPartInstance, Wire } from '@lacor/schema';
import { feedBenchInputs } from '../apps/web/src/sim/benchInputs.js';
import { circuit, wiringOf } from './helpers/pista.js';

describe('fiação do robô', () => {
  it('o modelo de seguidor está completo', () => {
    expect(wiringOf()).toEqual({
      motors: { left: { forward: 'D5', reverse: 'D6' }, right: { forward: 'D9', reverse: 'D10' } },
      camera: null,
      line: ['A0', 'A1', 'A2', 'A3', 'A4'],
      missing: [],
    });
  });

  it('avisa o que falta e desliga só o que depende disso', () => {
    const without = (...ids: string[]) => wiringOf(circuit.parts, circuit.wires.filter((w) => !ids.includes(w.id)));
    expect(without('wl_ir_s3')).toMatchObject({
      line: ['A0', 'A1', null, 'A3', 'A4'],
      missing: ['Ligue S3 a pinos do Arduino'],
    });
    const noGround = without('wl_gnd_uno');
    expect(noGround.missing).toContain('Una o GND da ponte H ao GND do Arduino');
    expect(noGround.motors?.left).toEqual({ forward: null, reverse: null });
    expect(wiringOf([], []).motors).toBeNull();
  });

  it('motor com os fios trocados gira ao contrário', () => {
    const swapped = circuit.wires.map((w) =>
      w.id === 'wl_cl_p'
        ? { ...w, to: { ...w.to, pinId: 'M_NEG' } }
        : w.id === 'wl_cl_n'
          ? { ...w, to: { ...w.to, pinId: 'M_POS' } }
          : w,
    );
    expect(wiringOf(circuit.parts, swapped).motors?.left).toEqual({ forward: 'D6', reverse: 'D5' });
  });
});

describe('sensores da bancada pela fiação', () => {
  const part = (instanceId: string, componentId: string, attrs = {}): CircuitPartInstance => ({
    instanceId,
    componentId,
    label: instanceId,
    positionMm: [instanceId.length * 200, 0],
    rotationDeg: 0,
    attrs,
  });
  const read = (parts: CircuitPartInstance[], links: string[]) => {
    const wires: Wire[] = links.map((link) => {
      const [from, to] = link.split('>').map((ref) => {
        const [partId, pinId] = ref.split(':');
        return { partId, pinId };
      });
      return { id: link, from, to, color: '#fff' };
    });
    const analog: Record<number, number> = {};
    const digital: Record<number, boolean> = {};
    feedBenchInputs(
      {
        setSensorInputs: ({ analogVolts }) => void Object.assign(analog, analogVolts),
        setExternalPinInput: (pin, high) => void (digital[pin] = high),
      },
      parts,
      runErc(parts, wires, CATALOG_BY_ID).netlist,
    );
    return { analog, digital };
  };
  const uno = part('u', 'board.arduino.uno');

  it('o potenciômetro chega no pino em que foi ligado', () => {
    const pot = part('pp', 'input.potentiometer.10k', { valuePct: 80 });
    const power = ['u:5V>pp:VCC', 'u:GND_1>pp:GND'];
    expect(read([uno, pot], [...power, 'pp:SIG>u:A3']).analog).toEqual({ 3: 4 });
    expect(read([uno, pot], ['pp:SIG>u:A3']).analog).toEqual({});
  });

  it('o botão lê baixo ou alto conforme o outro lado', () => {
    const at = (pressed: boolean, other: string) =>
      read([uno, part('bbb', 'input.button.tactile', { pressed })], ['u:D7>bbb:1A', `bbb:2A>u:${other}`]).digital[7];
    expect([at(false, 'GND_1'), at(true, 'GND_1')]).toEqual([true, false]);
    expect([at(false, '5V'), at(true, '5V')]).toEqual([false, true]);
  });

  it('sensores de luz, presença, obstáculo e joystick só falam alimentados', () => {
    const power = ['u:5V>pp:VCC', 'u:GND_1>pp:GND'];
    const light = (lightPct: number) => read([uno, part('pp', 'sensor.light.ky018', { lightPct })], [...power, 'pp:SIG>u:A0']).analog[0];
    expect(light(0)).toBeGreaterThan(4);
    expect(light(100)).toBeLessThan(0.1);
    const pir = (motion: boolean) => read([uno, part('pp', 'sensor.pir.hcsr501', { motion })], [...power, 'pp:OUT>u:D2']).digital[2];
    expect([pir(false), pir(true)]).toEqual([false, true]);
    const near = (distanceCm: number) => read([uno, part('pp', 'sensor.ir.fc51', { distanceCm, rangeCm: 10 })], [...power, 'pp:OUT>u:D4']).digital[4];
    expect([near(5), near(25)]).toEqual([false, true]);
    const stick = part('pp', 'input.joystick.ky023', { xPct: 100, yPct: 50, pressed: true });
    const wires = ['pp:VRX>u:A1', 'pp:VRY>u:A2', 'pp:SW>u:D8'];
    expect(read([uno, stick], [...power, ...wires])).toMatchObject({ analog: { 1: 5, 2: 2.5 }, digital: { 8: false } });
    expect(read([uno, stick], wires)).toEqual({ analog: {}, digital: {} });
  });
});
