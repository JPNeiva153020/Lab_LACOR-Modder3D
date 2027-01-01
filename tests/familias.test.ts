import { describe, expect, it } from 'vitest';
import { CATALOG_BY_ID, FAMILY_GUIDE, FAMILY_PARTS, PART_GATES, PART_SWITCHES } from '@lacor/catalog';
import { runErc } from '@lacor/circuit-core';
import type { CircuitPartInstance, Wire } from '@lacor/schema';
import { feedBenchInputs, feedChips } from '../apps/web/src/sim/benchInputs.js';
import { lampLevel, spinSpeed, wiredOutputs, type BoardState } from '../apps/web/src/sim/benchOutputs.js';

const part = (instanceId: string, componentId: string, attrs = {}): CircuitPartInstance => ({
  instanceId,
  componentId,
  label: instanceId,
  positionMm: [[...instanceId].reduce((s, c) => s * 31 + c.charCodeAt(0), 0) % 90_000, 0],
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
const bench = (parts: CircuitPartInstance[], links: string[]) => {
  const { netlist, issues } = runErc(parts, wire(links), CATALOG_BY_ID);
  return { netlist, issues, out: wiredOutputs(parts, netlist) };
};
const board = (simTimeMs: number, pins: Record<string, boolean> = {}, rest: Partial<BoardState> = {}): BoardState => ({ simTimeMs, pins, duty: {}, servos: {}, ...rest });
const uno = part('u', 'board.arduino.uno');
const led = (id: string) => part(id, 'indicator.led.5mm');
const r = (id: string, resistanceOhms = 220) => part(id, 'passive.resistor.tht', { resistanceOhms });
const lit = (out: ReturnType<typeof bench>['out'], id: string, b: BoardState) => Math.round(lampLevel(out[id].lamps[0], b) * 100) / 100;

describe('famílias de peças', () => {
  it('todas explicam como funcionam e para que servem', () => {
    for (const { id } of FAMILY_PARTS) {
      const [, how, use] = FAMILY_GUIDE[id];
      expect(how.length, id).toBeGreaterThan(20);
      expect(use.length, id).toBeGreaterThan(15);
    }
  });

  it('portas e chaves só citam pinos que existem', () => {
    for (const [id, gates] of Object.entries(PART_GATES)) for (const [out, [, ...inputs]] of Object.entries(gates)) for (const pin of [out, ...inputs]) expect(CATALOG_BY_ID[id].pins.map((p) => p.id), id).toContain(pin);
    for (const [id, switches] of Object.entries(PART_SWITCHES)) for (const { pair, on } of switches) for (const pin of [...pair, on].flat()) expect(CATALOG_BY_ID[id].pins.map((p) => p.id), id).toContain(pin);
  });
});

describe('chips na bancada', () => {
  const gate = (id: string, a: string, b: string) => [`u:5V>${id}:VCC`, `u:GND_1>${id}:GND`, `u:D2>${id}:${a}`, `u:D3>${id}:${b}`, `${id}:1Y>r:A`, 'r:B>l:ANODE', 'l:CATHODE>u:GND_1'];
  const table = (chip: string) => {
    const { out } = bench([uno, part('g', chip), r('r'), led('l')], gate('g', '1A', '1B'));
    return [[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => lit(out, 'l', board(5, { D2: !!a, D3: !!b }))).join('');
  };
  it('as portas seguem a tabela verdade', () => {
    expect(['ic.74hc00', 'ic.74hc02', 'ic.74hc08', 'ic.74hc32', 'ic.74hc86', 'ic.cd4093'].map(table)).toEqual(['1110', '1000', '0001', '0111', '0110', '1110']);
  });
  it('sem alimentação a porta não acende nada', () => {
    const { out } = bench([uno, part('g', 'ic.74hc00'), r('r'), led('l')], gate('g', '1A', '1B').slice(1));
    expect(lit(out, 'l', board(5))).toBe(0);
  });

  const blinker = ['b:VCC>t:VCC', 'b:GND>t:GND', 't:RESET>t:VCC', 'b:VCC>r1:A', 'r1:B>t:DISCH', 't:DISCH>r2:A', 'r2:B>t:THRES', 't:THRES>t:TRIG', 't:THRES>c:POS', 'c:NEG>b:GND'];
  const clock = [part('b', 'power.battery.9v'), part('t', 'ic.ne555'), r('r1', 10_000), r('r2', 62_000), part('c', 'passive.capacitor.electrolytic', { capacitanceUf: 10 })];

  it('o 555 pisca sozinho, sem placa nenhuma, no ritmo do manual', () => {
    const { out } = bench([...clock, r('r3'), led('l')], [...blinker, 't:OUT>r3:A', 'r3:B>l:ANODE', 'l:CATHODE>b:GND']);
    let changes = 0;
    let last = lit(out, 'l', board(1));
    for (let t = 10; t <= 10_000; t += 10) {
      const now = lit(out, 'l', board(t));
      if (now !== last) changes++;
      last = now;
    }
    // 1,44 / ((10k + 2·62k) · 10µF) = 1,07 Hz
    expect(changes / 20).toBeCloseTo(1.07, 0);
    expect(changes).toBeGreaterThanOrEqual(20);
  });

  it('o CD4017 acende um LED por vez, e volta ao começo pelo reset', () => {
    const leds = [0, 1, 2].map((i) => led(`l${i}`));
    const { out } = bench([...clock, part('k', 'ic.cd4017'), ...leds], [...blinker, 'b:VCC>k:VCC', 'b:GND>k:GND', 'b:GND>k:INH', 't:OUT>k:CLK', 'k:Q3>k:RST', ...[0, 1, 2].flatMap((i) => [`k:Q${i}>l${i}:ANODE`, `l${i}:CATHODE>b:GND`])]);
    const seen: number[] = [];
    for (let t = 10; t < 7_000; t += 16) {
      const on = leds.map((l) => lit(out, l.instanceId, board(t)));
      expect(on.filter((v) => v === 1)).toHaveLength(1);
      if (seen.at(-1) !== on.indexOf(1)) seen.push(on.indexOf(1));
    }
    expect(seen.slice(0, 6)).toEqual([0, 1, 2, 0, 1, 2]);
  });
});

describe('transistor, relé e chave', () => {
  it('o MOSFET controla o motor com PWM, e o BC547 acende o LED', () => {
    const { out } = bench([uno, part('b', 'power.battery.4xaa'), part('q', 'passive.mosfet.n'), part('m', 'actuator.motor.n20')], ['b:VCC_6V>m:M_POS', 'm:M_NEG>q:D', 'q:S>b:GND', 'b:GND>u:GND_1', 'u:D9>q:G']);
    expect([0, 0.25, 1].map((d) => spinSpeed(out.m.spin!, board(5, {}, { duty: { D9: d } })))).toEqual([0, 0.25, 1]);
    const npn = bench([uno, part('q', 'passive.transistor.bc547'), r('rb', 1000), r('r'), led('l')], ['u:D4>rb:A', 'rb:B>q:B', 'q:E>u:GND_1', 'u:5V>r:A', 'r:B>l:ANODE', 'l:CATHODE>q:C']);
    expect([false, true].map((D4) => lit(npn.out, 'l', board(5, { D4 })))).toEqual([0, 1]);
  });

  it('o módulo relé liga a bomba pelo contato NO', () => {
    const { out } = bench([uno, part('b', 'power.supply.12v'), part('k', 'module.relay.1ch'), part('m', 'actuator.pump.12v')], ['u:5V>k:VCC', 'u:GND_1>k:GND', 'u:D7>k:IN', 'b:VCC>k:COM', 'k:NO>m:M_POS', 'm:M_NEG>b:GND', 'b:GND>u:GND_1']);
    expect([false, true].map((D7) => spinSpeed(out.m.spin!, board(5, { D7 })))).toEqual([1, 0]);
  });

  it('a chave geral desliga a ponte H, e o L293D obedece ao EN', () => {
    const at = (active: boolean, EN: number) => {
      const { out } = bench(
        [uno, part('b', 'power.battery.18650x2'), part('s', 'input.switch.toggle', { active }), part('d', 'driver.l293d'), part('m', 'actuator.motor.gear')],
        ['b:VCC>s:1', 's:2>d:VS', 'u:5V>d:VSS', 'd:GND>b:GND', 'b:GND>u:GND_1', 'u:D5>d:EN1', 'u:D6>d:IN1', 'u:D7>d:IN2', 'd:OUT1>m:M_POS', 'd:OUT2>m:M_NEG'],
      );
      return out.m?.spin ? spinSpeed(out.m.spin, board(5, { D6: true }, { duty: { D5: EN } })) : 0;
    };
    expect([at(true, 1), at(false, 1), at(true, 0)]).toEqual([1, 0, 0]);
  });

  it('o Arduino lê a saída de um chip e o optoacoplador', () => {
    const parts = [uno, part('g', 'ic.74hc04'), part('o', 'ic.opto4'), r('r')];
    const { netlist } = bench(parts, ['u:5V>g:VCC', 'u:GND_1>g:GND', 'u:D2>g:1A', 'g:1Y>u:D8', 'u:D3>r:A', 'r:B>o:A', 'o:K>u:GND_1', 'o:E>u:GND_1', 'o:C>u:D9']);
    const read = (pins: Record<string, boolean>) => {
      const seen: Record<number, boolean> = {};
      const runner = { setSensorInputs: () => {}, setExternalPinInput: (pin: number, high: boolean) => void (seen[pin] = high) };
      feedBenchInputs(runner, parts, netlist);
      feedChips(runner, parts, netlist, board(5, pins));
      return [seen[8], seen[9]];
    };
    expect(read({ D2: false, D3: false })).toEqual([true, true]);
    expect(read({ D2: true, D3: true })).toEqual([false, false]);
  });

  it('motor de família nova direto no pino da placa gera alerta', () => {
    const { issues } = bench([uno, part('m', 'actuator.solenoid')], ['u:D5>m:M_POS', 'm:M_NEG>u:GND_1']);
    expect(issues.map((i) => i.code)).toContain('ERC_MOTOR_DIRECT_GPIO');
  });
});
