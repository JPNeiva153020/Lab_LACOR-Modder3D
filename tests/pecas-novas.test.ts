import { describe, expect, it } from 'vitest';
import { CATALOG_BY_ID, CATALOG_COMPONENTS, LEADED_PARTS, MORE_PARTS, MOTOR_DRIVERS, PART_BEHAVIOR } from '@lacor/catalog';
import { runErc } from '@lacor/circuit-core';
import { ATMEGA328P_FREQ_HZ, AvrSimulationRunner, compileArduinoSubsetToAvr } from '@lacor/sim-kernel';
import type { CircuitPartInstance, Wire } from '@lacor/schema';
import { feedBenchInputs } from '../apps/web/src/sim/benchInputs.js';
import { lampLevel, levelOf, spinSpeed, wiredOutputs } from '../apps/web/src/sim/benchOutputs.js';
import { resolveRobotWiring } from '../apps/web/src/sim/robotWiring.js';
import { hasLook } from '../apps/web/src/scene/morePartsBuilder.js';
import { snapPartToBreadboardIfOver } from '../apps/web/src/scene/componentBuilders.js';

const part = (instanceId: string, componentId: string, attrs = {}): CircuitPartInstance => ({
  instanceId,
  componentId,
  label: instanceId,
  positionMm: [instanceId.charCodeAt(0) * 300, instanceId.length * 300],
  rotationDeg: 0,
  attrs: { ...CATALOG_BY_ID[componentId].defaultAttrs, ...attrs },
});
const wire = (links: string[]): Wire[] =>
  links.map((link) => {
    const [from, to] = link.split('>').map((ref) => {
      const [partId, pinId] = ref.split(':');
      return { partId, pinId };
    });
    return { id: link, from, to, color: '#fff' };
  });
const check = (parts: CircuitPartInstance[], links: string[]) => runErc(parts, wire(links), CATALOG_BY_ID);

const uno = part('u', 'board.arduino.uno');
const power = (id: string, vcc = 'VCC') => [`u:5V>${id}:${vcc}`, `u:GND_1>${id}:GND`];

/** Roda o código e devolve o que cada peça ligada faz. */
const run = (parts: CircuitPartInstance[], links: string[], code: string, ms = 120) => {
  const { netlist } = check(parts, links);
  const compiled = compileArduinoSubsetToAvr(code);
  if (!compiled.ok) throw new Error(compiled.error);
  const runner = new AvrSimulationRunner();
  runner.loadWords(compiled.flashWords, compiled.debug.servos);
  let state = runner.getState();
  for (let t = 0; t < ms; t += 10) {
    feedBenchInputs(runner, parts, netlist);
    state = runner.stepCycles(ATMEGA328P_FREQ_HZ / 100);
  }
  return { state, out: wiredOutputs(parts, netlist) };
};
const read = (parts: CircuitPartInstance[], links: string[]) => {
  const analog: Record<number, number> = {};
  const digital: Record<number, boolean> = {};
  feedBenchInputs(
    {
      setSensorInputs: ({ analogVolts }) => void Object.assign(analog, analogVolts),
      setExternalPinInput: (pin, high) => void (digital[pin] = high),
    },
    parts,
    check(parts, links).netlist,
  );
  return { analog, digital };
};

describe('acervo de peças', () => {
  it('todas são grátis, têm visual próprio e pinos que não se encostam', () => {
    expect(CATALOG_COMPONENTS.length).toBeGreaterThanOrEqual(120);
    expect(new Set(CATALOG_COMPONENTS.map((c) => c.id)).size).toBe(CATALOG_COMPONENTS.length);
    expect(CATALOG_COMPONENTS.filter((c) => c.tier !== 'free')).toEqual([]);
    for (const { id, pins } of MORE_PARTS) {
      expect(hasLook(id), id).toBe(true);
      expect(new Set(pins.map((p) => p.id)).size, id).toBe(pins.length);
      expect(new Set(pins.map((p) => p.posMm.join())).size, id).toBe(pins.length);
    }
  });

  it('todo comportamento aponta para pinos e ajustes que existem', () => {
    for (const [id, b] of Object.entries(PART_BEHAVIOR)) {
      const spec = CATALOG_BY_ID[id];
      const pins = spec.pins.map((p) => p.id);
      const used = [
        ...Object.values(b.lamps ?? {}),
        ...(b.common ?? []),
        ...(b.contacts?.pairs.flat() ?? []),
        ...(b.spin ?? []),
        ...[b.sound, b.servo].filter((p) => p !== undefined),
        ...Object.keys(b.volts?.(spec.defaultAttrs, 5) ?? {}),
      ];
      for (const pin of used) expect(pins, `${id} ${pin}`).toContain(pin);
      for (const c of b.controls ?? []) expect(Object.keys(spec.defaultAttrs), `${id} ${c.key}`).toContain(c.key);
    }
    for (const [id, { supply, channels }] of Object.entries(MOTOR_DRIVERS)) {
      const pins = CATALOG_BY_ID[id].pins.map((p) => p.id);
      for (const pin of [supply, ...channels.flatMap((c) => [...c.inputs, ...c.outputs])]) expect(pins, id).toContain(pin);
    }
  });

  it('as saídas dos sensores ficam entre 0 e a tensão do Arduino em toda a escala', () => {
    for (const [id, b] of Object.entries(PART_BEHAVIOR)) {
      for (const c of b.controls ?? []) {
        if (!('min' in c)) continue;
        for (const value of [c.min, (c.min + c.max) / 2, c.max]) {
          const volts = b.volts?.({ ...CATALOG_BY_ID[id].defaultAttrs, [c.key]: value }, 5) ?? {};
          for (const v of Object.values(volts)) {
            expect(v, `${id} ${c.key}=${value}`).toBeGreaterThanOrEqual(0);
            expect(v, `${id} ${c.key}=${value}`).toBeLessThanOrEqual(5);
          }
        }
      }
    }
  });

  it('as peças com pernas caem nos furos da protoboard', () => {
    const board = { ...part('b', 'base.breadboard.400'), positionMm: [0, 0] as [number, number] };
    for (const id of LEADED_PARTS) {
      const piece = part('p', id);
      const { pos, snappedToBreadboard } = snapPartToBreadboardIfOver(piece, [4, 3], [board, piece]);
      expect(snappedToBreadboard, id).toBe(true);
      const { netlist } = check([board, { ...piece, positionMm: pos }], []);
      for (const { id: pin } of CATALOG_BY_ID[id].pins) {
        const net = netlist.netById[netlist.pinToNetId[`p:${pin}`]];
        expect(net, `${id} ${pin}`).toBeDefined();
        expect(net.pins.some((p) => p.partId === 'b'), `${id} ${pin}`).toBe(true);
      }
    }
  });
});

describe('sensores novos', () => {
  it('LM35 e TMP36 dão a tensão do manual', () => {
    expect(read([uno, part('t', 'sensor.temp.lm35', { tempC: 30 })], [...power('t'), 't:OUT>u:A1']).analog[1]).toBeCloseTo(0.3);
    expect(read([uno, part('t', 'sensor.temp.tmp36', { tempC: 0 })], [...power('t'), 't:OUT>u:A1']).analog[1]).toBeCloseTo(0.5);
  });

  it('LDR solto com resistor forma um divisor de tensão', () => {
    const parts = (lightPct: number) => [uno, part('l', 'passive.ldr', { lightPct }), part('r', 'passive.resistor.tht', { resistanceOhms: 10_000 })];
    const links = ['u:5V>l:A', 'l:B>r:A', 'r:B>u:GND_1', 'l:B>u:A0'];
    expect(read(parts(25), links).analog[0]).toBeCloseTo(2.5, 1);
    expect(read(parts(90), links).analog[0]).toBeGreaterThan(4);
    expect(read(parts(0), links).analog[0]).toBeLessThan(1);
  });

  it('chave fim de curso com INPUT_PULLUP lê baixo só apertada', () => {
    const at = (pressed: boolean) => read([uno, part('c', 'input.switch.limit', { pressed })], ['c:NO>u:D4', 'c:COM>u:GND_1']).digital[4];
    expect([at(false), at(true)]).toEqual([true, false]);
  });

  it('sem alimentação o sensor não manda nada', () => {
    expect(read([uno, part('f', 'sensor.flame', { flamePct: 90 })], ['f:DO>u:D3', 'u:GND_1>f:GND'])).toEqual({ analog: {}, digital: {} });
  });

  it('o encoder adianta CLK ou DT conforme o sentido', () => {
    const at = (step: number) => {
      const { digital } = read([uno, part('e', 'input.encoder', { step })], [...power('e'), 'e:CLK>u:D2', 'e:DT>u:D3']);
      return `${Number(digital[2])}${Number(digital[3])}`;
    };
    expect([0, 1, 2, 3, 4].map(at)).toEqual(['11', '01', '00', '10', '11']);
  });
});

describe('cada peça obedece ao fio ligado', () => {
  const blink = (pins: number[], high: number[]) =>
    `void setup(){${pins.map((p) => `pinMode(${p},OUTPUT);`).join('')}}\nvoid loop(){${pins.map((p) => `digitalWrite(${p},${high.includes(p) ? 'HIGH' : 'LOW'});`).join('')}delay(1);}`;
  const level = (r: ReturnType<typeof run>, id: string, name: string) => lampLevel(r.out[id].lamps.find((l) => l.name === name)!, r.state);

  it('o LED segue o pino em que está, passando pelo resistor', () => {
    const parts = [uno, part('l', 'indicator.led.5mm'), part('r', 'passive.resistor.tht')];
    const links = ['u:D5>r:A', 'r:B>l:ANODE', 'l:CATHODE>u:GND_1'];
    expect(level(run(parts, links, blink([5, 13], [5])), 'l', 'on')).toBeCloseTo(1, 1);
    expect(level(run(parts, links, blink([5, 13], [13])), 'l', 'on')).toBeCloseTo(0, 1);
    // Ligado ao contrário, do 5V para o pino, acende em nível baixo
    const inverted = ['u:5V>r:A', 'r:B>l:ANODE', 'l:CATHODE>u:D5'];
    expect(level(run(parts, inverted, blink([5], [])), 'l', 'on')).toBeCloseTo(1, 1);
  });

  it('semáforo, relé que liga em 0 V e LED RGB com analogWrite', () => {
    const lights = run([uno, part('s', 'indicator.traffic.light')], ['u:D2>s:R', 'u:D3>s:Y', 'u:D4>s:G', 'u:GND_1>s:GND'], blink([2, 3, 4], [4]));
    expect(['red', 'yellow', 'green'].map((n) => Math.round(level(lights, 's', n)))).toEqual([0, 0, 1]);
    const relay = run([uno, part('k', 'module.relay.2ch')], [...power('k'), 'u:D7>k:IN1', 'u:D8>k:IN2'], blink([7, 8], [8]));
    expect(['1', '2'].map((n) => Math.round(level(relay, 'k', n)))).toEqual([1, 0]);
    const rgb = run([uno, part('c', 'indicator.led.rgb.module')], ['u:D9>c:R', 'u:GND_1>c:GND'], 'void setup(){pinMode(9,OUTPUT);analogWrite(9,128);}\nvoid loop(){}');
    expect(level(rgb, 'c', 'red')).toBeCloseTo(0.5, 1);
  });

  it('servo em qualquer pino, e dois ao mesmo tempo', () => {
    const parts = [uno, part('a', 'actuator.servo.sg90'), part('m', 'actuator.servo.mg995')];
    const links = [...power('a'), ...power('m'), 'u:D3>a:PWM', 'u:D6>m:SIG'];
    const { state, out } = run(parts, links, '#include <Servo.h>\nServo garra;\nServo braco;\nvoid setup(){garra.attach(3);braco.attach(6);garra.write(20);braco.write(150);}\nvoid loop(){}');
    expect(state.servos).toEqual({ D3: 20, D6: 150 });
    expect([out.a.servo, out.m.servo]).toEqual(['D3', 'D6']);
  });

  it('buzzer e motor pela ponte L9110S', () => {
    const buzz = run([uno, part('z', 'indicator.buzzer.piezo')], ['u:D11>z:POS', 'u:GND_1>z:NEG'], blink([11], [11]));
    expect(levelOf(buzz.out.z.sound, buzz.state)).toBeCloseTo(1, 1);
    const parts = [uno, part('d', 'driver.l9110s'), part('b', 'power.battery.3xaa'), part('m', 'actuator.motor.tt')];
    const links = ['b:VCC>d:VCC', 'b:GND>d:GND', 'u:GND_1>d:GND', 'u:D5>d:A-1A', 'u:D6>d:A-1B', 'd:OUTA1>m:M_POS', 'd:OUTA2>m:M_NEG'];
    const back = run(parts, links, blink([5, 6], [6]));
    expect(spinSpeed(back.out.m.spin!, back.state)).toBeCloseTo(-1, 1);
  });

  it('o Nano roda o código e a L9110S move o robô da Arena', () => {
    const nano = part('u', 'board.arduino.nano');
    const parts = [nano, part('d', 'driver.l9110s'), part('b', 'power.battery.18650x2'), part('m', 'actuator.motor.tt'), part('n', 'actuator.motor.tt')];
    const links = [
      'b:VCC>d:VCC', 'b:GND>d:GND', 'u:GND_1>d:GND', 'b:VCC>u:VIN',
      'u:D5>d:A-1A', 'u:D6>d:A-1B', 'u:D9>d:B-1A', 'u:D10>d:B-1B',
      'd:OUTA1>m:M_POS', 'd:OUTA2>m:M_NEG', 'd:OUTB1>n:M_POS', 'd:OUTB2>n:M_NEG',
    ];
    expect(resolveRobotWiring(parts, check(parts, links).netlist).motors).toEqual({
      left: { forward: 'D5', reverse: 'D6' },
      right: { forward: 'D9', reverse: 'D10' },
    });
  });
});

describe('avisos das peças novas', () => {
  const codes = (parts: CircuitPartInstance[], links: string[]) => check(parts, links).issues.map((i) => i.code);

  it('5 V em peça de 3,3 V, LED RGB sem resistor e regulador sem entrada', () => {
    const rfid = part('f', 'module.rfid');
    expect(codes([uno, rfid], ['u:5V>f:VCC', 'u:GND_1>f:GND'])).toContain('ERC_SUPPLY_RANGE');
    expect(codes([uno, rfid], ['u:3V3>f:VCC', 'u:GND_1>f:GND'])).not.toContain('ERC_SUPPLY_RANGE');
    expect(codes([uno, part('c', 'indicator.led.rgb')], ['u:D9>c:R', 'u:GND_1>c:COM'])).toContain('ERC_LED_NO_RESISTOR');
    expect(codes([uno, part('g', 'power.regulator.ams1117')], ['g:OUT>u:3V3', 'g:GND>u:GND_1'])).toContain('ERC_REGULATOR_NO_INPUT');
  });

  it('peça nova bem alimentada não gera alarme', () => {
    for (const { id, pins } of MORE_PARTS.filter((p) => p.category !== 'base' && p.category !== 'mcu')) {
      const vcc = pins.filter((p) => p.type === 'power' && p.nominalVoltageV === undefined);
      const gnd = pins.filter((p) => p.type === 'ground');
      if (vcc.length !== 1 || gnd.length === 0) continue;
      const { vccMaxV = 5 } = CATALOG_BY_ID[id].electrical ?? {};
      if (vccMaxV > 12) continue;
      const links = [`u:${vccMaxV < 5 ? '3V3' : '5V'}>x:${vcc[0].id}`, `u:GND_1>x:${gnd[0].id}`];
      const bad = check([uno, part('x', id)], links).issues.filter((i) => i.severity === 'CRITICAL');
      expect(bad.map((i) => i.title), id).toEqual([]);
    }
  });
});
