import { describe, expect, it } from 'vitest';
import { CATALOG_BY_ID, LACOR_PRESETS, CODE_DEVICES, DEVICE_DEFAULTS, DEVICE_INPUTS, DEVICE_OUTPUTS } from '@lacor/catalog';
import { runErc } from '@lacor/circuit-core';
import type { CircuitPartInstance, Wire } from '@lacor/schema';
import { AvrSimulationRunner, FIRMWARE_PRESETS, MUXES, compileArduinoSubsetToAvr } from '@lacor/sim-kernel';
import { feedBenchInputs, feedChips, wiredDevices } from '../apps/web/src/sim/benchInputs.js';
import { lampLevel, spinSpeed, wiredOutputs, type BoardState } from '../apps/web/src/sim/benchOutputs.js';
import { resolveRobotWiring, wheelPower } from '../apps/web/src/sim/robotWiring.js';

let spot = 0;
const part = (instanceId: string, componentId: string, attrs = {}): CircuitPartInstance => ({ instanceId, componentId, label: instanceId, positionMm: [(spot += 300), 0], rotationDeg: 0, attrs: { ...CATALOG_BY_ID[componentId].defaultAttrs, ...attrs } });
const wire = (links: string[]): Wire[] =>
  links.map((link) => {
    const [from, to] = link.split('>').map((ref) => ({ partId: ref.split(':')[0], pinId: ref.slice(ref.indexOf(':') + 1) }));
    return { id: link, from, to, color: '#fff' };
  });
const uno = part('u', 'board.arduino.uno');
const led = (id: string) => part(id, 'indicator.led.5mm');
const r = (id: string, resistanceOhms = 220) => part(id, 'passive.resistor.tht', { resistanceOhms });
const bench = (parts: CircuitPartInstance[], links: string[]) => {
  const { netlist } = runErc(parts, wire(links), CATALOG_BY_ID);
  return { netlist, out: wiredOutputs(parts, netlist) };
};
const still = (rest: Partial<BoardState> = {}): BoardState => ({ simTimeMs: 5, pins: {}, duty: {}, servos: {}, ...rest });

/** Roda o código com a bancada como no aplicativo: 60 quadros por segundo. */
function play(parts: CircuitPartInstance[], links: string[] | Wire[], code: string, ms = 300, during?: (ms: number, parts: CircuitPartInstance[]) => void) {
  const wires = typeof links[0] === 'string' ? wire(links as string[]) : (links as Wire[]);
  const { netlist } = runErc(parts, wires, CATALOG_BY_ID);
  const out = wiredOutputs(parts, netlist);
  const c = compileArduinoSubsetToAvr(code);
  if (!c.ok) throw new Error(`linha ${c.line}: ${c.error}`);
  const runner = new AvrSimulationRunner();
  let serial = '';
  const notes: string[] = [];
  runner.onSerialByte((b) => (serial += String.fromCharCode(b)));
  runner.onNote((n) => notes.push(n));
  runner.loadWords(c.flashWords, c.debug.servos);
  feedBenchInputs(runner, parts, netlist);
  const state = (): BoardState => {
    const s = runner.getState();
    return { simTimeMs: s.simTimeMs, pins: s.pins, duty: s.duty, servos: { ...s.servos, ...runner.deviceState.servos }, devices: runner.deviceState.outputs };
  };
  for (let t = 0; t < ms; t += 16) {
    if (during) {
      const before = JSON.stringify(parts);
      during(t, parts);
      if (JSON.stringify(parts) !== before) feedBenchInputs(runner, parts, netlist);
    }
    feedChips(runner, parts, netlist, state());
    runner.stepCycles(16 * 16_000);
  }
  return { runner, out, serial, notes, state: state(), views: runner.deviceState.views, lit: (id: string) => Math.round(lampLevel(out[id].lamps[0], state()) * 100) / 100 };
}
const sketch = (top: string, setup: string, loop = '') => `${top}\nvoid setup() {\n Serial.begin(115200);\n${setup}\n}\nvoid loop() {\n${loop}\n}`;
const feed = (id: string, vcc = 'VCC') => [`u:5V>${id}:${vcc}`, `u:GND_1>${id}:GND`];
const i2c = (id: string) => [...feed(id), `u:A4>${id}:SDA`, `u:A5>${id}:SCL`];

describe('peças que conversam com o código, ligadas por fios', () => {
  it('toda peça citada existe, com os pinos citados', () => {
    for (const id of [...CODE_DEVICES, ...Object.keys(DEVICE_DEFAULTS)]) expect(CATALOG_BY_ID[id], id).toBeDefined();
    const pinsOf = (id: string) => CATALOG_BY_ID[id].pins.map((p) => p.id);
    for (const table of [DEVICE_INPUTS, DEVICE_OUTPUTS]) for (const [id, pins] of Object.entries(table)) expect(pinsOf(id), id).toEqual(expect.arrayContaining(pins));
    for (const [id, { inhibit, sections }] of Object.entries(MUXES)) expect(pinsOf(id), id).toEqual(expect.arrayContaining([inhibit, ...sections.flatMap((s) => [s.common, ...s.selects, ...s.channels])]));
  });

  it('termômetro DHT22 escreve no LCD, e sem o GND nada responde', () => {
    const parts = [uno, part('d', 'sensor.dht22', { tempC: 29.5 }), part('l', 'display.lcd1602')];
    const links = [...feed('d'), 'u:D2>d:DATA', ...i2c('l')];
    const code = sketch('#include <DHT.h>\n#include <LiquidCrystal_I2C.h>\nDHT dht(2, DHT22);\nLiquidCrystal_I2C lcd(0x27, 16, 2);', 'dht.begin();\nlcd.init();\nlcd.backlight();\nlcd.print("Temp: ");\nlcd.print(dht.readTemperature(), 1);');
    expect(play(parts, links, code).views.get('l')).toMatchObject({ rows: ['Temp: 29.5      ', ' '.repeat(16)], light: true });
    const cut = play(parts, links.filter((l) => l !== 'u:GND_1>l:GND'), code);
    expect(cut.views.get('l')).toBeUndefined();
    expect(cut.notes.length).toBeGreaterThan(0);
  });

  it('SDA trocado com SCL não conversa', () => {
    const { netlist } = bench([uno, part('o', 'display.oled.ssd1306')], [...feed('o'), 'u:A4>o:SCL', 'u:A5>o:SDA']);
    expect(wiredDevices([uno, part('o', 'display.oled.ssd1306')], netlist)[0].i2c).toBe(false);
  });

  it('a fita de LED funciona com o resistor no fio de dados', () => {
    const code = sketch('#include <Adafruit_NeoPixel.h>\nAdafruit_NeoPixel fita(8, 6, NEO_GRB + NEO_KHZ800);', 'fita.begin();\nfita.setPixelColor(0, 0, 255, 0);\nfita.show();');
    const { views } = play([uno, part('n', 'indicator.neopixel.8'), r('r', 330)], [...feed('n'), 'u:D6>r:A', 'r:B>n:DIN'], code);
    expect(views.get('n')).toMatchObject({ kind: 'pixels' });
    expect((views.get('n') as { colors: number[] }).colors[0]).toBe(0x00ff00);
  });

  it('o 74HC595 acende o LED de cada saída, também em cascata', () => {
    const parts = [uno, part('a', 'ic.74hc595'), part('b', 'ic.74hc595'), r('r1'), r('r2'), led('l1'), led('l2')];
    const power = (id: string) => [...feed(id), `u:5V>${id}:SRCLR`, `u:GND_1>${id}:OE`, `u:D13>${id}:SRCLK`, `u:D10>${id}:RCLK`];
    const links = [...power('a'), ...power('b'), 'u:D11>a:SER', 'a:QHS>b:SER', 'a:QA>r1:A', 'r1:B>l1:ANODE', 'l1:CATHODE>u:GND_1', 'b:QC>r2:A', 'r2:B>l2:ANODE', 'l2:CATHODE>u:GND_1'];
    const code = (first: number, second: number) => sketch('', `pinMode(11, OUTPUT);\npinMode(13, OUTPUT);\npinMode(10, OUTPUT);\ndigitalWrite(10, LOW);\nshiftOut(11, 13, MSBFIRST, ${second});\nshiftOut(11, 13, MSBFIRST, ${first});\ndigitalWrite(10, HIGH);`);
    const on = (a: number, b: number) => {
      const p = play(parts, links, code(a, b), 60);
      return [p.lit('l1'), p.lit('l2')];
    };
    expect([on(1, 0), on(0, 4), on(1, 4), on(2, 2)]).toEqual([[1, 0], [0, 1], [1, 1], [0, 0]]);
  });

  it('o servo no canal do PCA9685 vai ao ângulo pedido', () => {
    const parts = [uno, part('p', 'driver.pca9685'), part('s', 'actuator.servo.sg90'), part('b', 'power.battery.4xaa')];
    const sig = CATALOG_BY_ID['actuator.servo.sg90'].pins.map((p) => p.id);
    const [gnd, vcc, pwm] = [sig.find((p) => p.startsWith('GND'))!, sig.find((p) => p.startsWith('VCC'))!, sig.find((p) => !p.startsWith('GND') && !p.startsWith('VCC'))!];
    const code = sketch('#include <Wire.h>\n#include <Adafruit_PWMServoDriver.h>\nAdafruit_PWMServoDriver pwm = Adafruit_PWMServoDriver();', 'pwm.begin();\npwm.setPWMFreq(50);\npwm.setPWM(3, 0, 307);');
    const { state, out } = play(parts, [...i2c('p'), 'b:VCC_6V>p:V+', 'b:GND>p:GND_2', 'b:GND>u:GND_1', `p:CH3>s:${pwm}`, `b:VCC_6V>s:${vcc}`, `b:GND>s:${gnd}`], code);
    expect(out.s.servo).toBe('p/CH3');
    expect(state.servos['p/CH3']).toBeCloseTo(90, -1);
  });

  it('o multiplexador leva o potenciômetro do canal escolhido ao A0', () => {
    const parts = [uno, part('m', 'module.mux16'), part('p', 'input.potentiometer.10k', { valuePct: 80 })];
    const code = sketch('', 'for (int p = 2; p <= 5; p++) pinMode(p, OUTPUT);\ndigitalWrite(3, HIGH);\ndelay(60);\nSerial.println(analogRead(A0));\ndigitalWrite(3, LOW);\ndelay(60);\nSerial.println(analogRead(A0));');
    const { serial } = play(parts, [...feed('m'), ...feed('p'), 'u:GND_1>m:EN', 'u:D2>m:S0', 'u:D3>m:S1', 'u:D4>m:S2', 'u:D5>m:S3', 'm:SIG>u:A0', 'p:SIG>m:C2'], code);
    const [on, off] = serial.trim().split('\n').map(Number);
    expect(on).toBeGreaterThan(800);
    expect(off).toBeLessThan(20);
  });

  it('o expansor acende um LED e lê um botão', () => {
    const parts = [uno, part('e', 'module.expander'), led('l'), r('r'), part('k', 'input.button.tactile', { pressed: true })];
    const code = sketch('#include <Wire.h>\n#include <PCF8574.h>\nPCF8574 ex(0x20);', 'ex.pinMode(0, OUTPUT);\nex.pinMode(1, INPUT);\nex.begin();\nex.digitalWrite(0, HIGH);\ndelay(60);\nSerial.println(ex.digitalRead(1));');
    const p = play(parts, [...i2c('e'), 'e:P0>r:A', 'r:B>l:ANODE', 'l:CATHODE>u:GND_1', 'e:P1>k:1A', 'k:2A>u:GND_1'], code);
    expect(p.lit('l')).toBe(1);
    expect(p.serial.trim()).toBe('0');
  });

  it('pulso do coração, rede elétrica e vazão mudam com o tempo', () => {
    const parts = [uno, part('h', 'sensor.heart', { bpm: 120 }), part('w', 'sensor.flow', { litersMin: 10 }), part('v', 'sensor.voltage.ac', { mainsV: 220 })];
    const code = sketch(
      'volatile int n = 0;\nvoid conta() { n++; }',
      'attachInterrupt(digitalPinToInterrupt(2), conta, RISING);\nint hi = 0; int lo = 1023; int vh = 0; int vl = 1023;\nunsigned long t = millis();\nwhile (millis() - t < 1000) { int a = analogRead(A0); if (a > hi) hi = a; if (a < lo) lo = a; int b = analogRead(A1); if (b > vh) vh = b; if (b < vl) vl = b; }\nSerial.println(hi - lo);\nSerial.println(vh - vl);\nSerial.println(n);',
    );
    const [heart, mains, flow] = play(parts, [...feed('h'), 'h:S>u:A0', ...feed('w'), 'w:SIG>u:D2', 'u:5V>v:VCC', 'u:GND_1>v:GND_1', 'v:OUT>u:A1'], code, 1200).serial.trim().split('\n').map(Number);
    expect(heart).toBeGreaterThan(150);
    expect(mains).toBeGreaterThan(600);
    expect(flow).toBeGreaterThanOrEqual(73);
    expect(flow).toBeLessThanOrEqual(77);
  });

  it('a interrupção conta os pulsos mesmo durante o delay, e pino errado é avisado', () => {
    const code = (pin: number) => sketch('volatile long n = 0;\nvoid conta() { n++; }', `attachInterrupt(digitalPinToInterrupt(${pin}), conta, FALLING);\ndelay(1000);\nnoInterrupts();\nlong total = n;\ninterrupts();\ndetachInterrupt(digitalPinToInterrupt(${pin}));\ndelay(200);\nSerial.println(total);\nSerial.println(n - total);`);
    const [total, after] = play([uno, part('w', 'sensor.flow', { litersMin: 20 })], [...feed('w'), 'w:SIG>u:D3'], code(3), 1400).serial.trim().split('\n').map(Number);
    expect(Math.abs(total - 150)).toBeLessThanOrEqual(2);
    expect(after).toBeLessThanOrEqual(1);
    expect(compileArduinoSubsetToAvr(code(4))).toMatchObject({ ok: false });
  });

  it('o motor de passo mostra o giro do driver ligado nas bobinas', () => {
    const parts = [uno, part('d', 'driver.a4988'), part('m', 'actuator.motor.nema17'), part('b', 'power.supply.12v')];
    const pins = CATALOG_BY_ID['driver.a4988'].pins.map((p) => p.id);
    const stay = pins.filter((p) => ['RST', 'RESET', 'SLP', 'SLEEP'].includes(p));
    const code = sketch('', 'pinMode(3, OUTPUT);\npinMode(4, OUTPUT);\ndigitalWrite(4, HIGH);\nfor (int i = 0; i < 50; i++) { digitalWrite(3, HIGH); delayMicroseconds(500); digitalWrite(3, LOW); delayMicroseconds(500); }');
    const gnds = CATALOG_BY_ID['driver.a4988'].pins.filter((p) => p.type === 'ground').map((p) => `u:GND_1>d:${p.id}`);
    const { views, out } = play(parts, ['u:5V>d:VCC', 'b:VCC>d:VM', ...gnds, 'b:GND>u:GND_1', ...stay.map((p) => `u:5V>d:${p}`), 'u:D3>d:STEP', 'u:D4>d:DIR', 'd:1A>m:1A', 'd:1B>m:1B', 'd:2A>m:2A', 'd:2B>m:2B'], code);
    expect(out.m.view).toBe('d');
    expect(Math.abs((views.get('d') as { deg: number }).deg)).toBeCloseTo(90, 0);
  });
});

describe('amplificadores, comparadores e retificador', () => {
  const volts = (parts: CircuitPartInstance[], links: string[]) => {
    const { netlist } = bench(parts, links);
    let read = -1;
    feedChips({ setSensorInputs: ({ analogVolts }) => void (read = analogVolts?.[0] ?? read), setExternalPinInput: () => undefined }, parts, netlist, still());
    return read;
  };
  it('LM358 segue o sinal e multiplica pelo ganho dos resistores', () => {
    const pot = part('p', 'input.potentiometer.10k', { valuePct: 20 });
    const base = [...feed('a'), ...feed('p'), 'p:SIG>a:IN1+', 'a:OUT1>u:A0'];
    expect(volts([uno, part('a', 'ic.opamp2'), pot], [...base, 'a:OUT1>a:IN1-'])).toBeCloseTo(1, 1);
    expect(volts([uno, part('a', 'ic.opamp2'), pot, r('f', 20_000), r('g', 10_000)], [...base, 'a:OUT1>f:A', 'f:B>a:IN1-', 'a:IN1->g:A', 'g:B>u:GND_1'])).toBeCloseTo(3, 1);
  });

  it('o comparador vira quando o sensor passa do limite', () => {
    const at = (valuePct: number) => {
      const parts = [uno, part('c', 'ic.comparator2'), part('p', 'input.potentiometer.10k', { valuePct }), part('q', 'input.potentiometer.10k', { valuePct: 50 }), r('up', 10_000)];
      const { netlist } = bench(parts, [...feed('c'), ...feed('p'), ...feed('q'), 'p:SIG>c:IN1+', 'q:SIG>c:IN1-', 'c:OUT1>u:D4', 'c:OUT1>up:A', 'up:B>u:5V']);
      let high: boolean | null = null;
      feedChips({ setSensorInputs: () => undefined, setExternalPinInput: (pin, v) => void (pin === 4 && (high = v)) }, parts, netlist, still());
      return high;
    };
    expect([at(70), at(30)]).toEqual([true, false]);
  });

  it('a ponte retificadora acende o LED com a pilha de qualquer lado', () => {
    for (const [plus, minus] of [['~1', '~2'], ['~2', '~1']]) {
      const { out } = bench([part('b', 'power.battery.9v'), part('d', 'passive.bridge'), r('r', 470), led('l')], [`b:VCC>d:${plus}`, `b:GND>d:${minus}`, 'd:+>r:A', 'r:B>l:ANODE', 'l:CATHODE>d:-']);
      expect(lampLevel(out.l.lamps[0], still())).toBeGreaterThan(0);
    }
  });
});

describe('pontes H com pino de força', () => {
  const motors = [part('ml', 'actuator.motor.tt'), part('mr', 'actuator.motor.tt'), part('b', 'power.battery.18650x2')];
  const ground = ['b:GND>u:GND_1'];

  it('TB6612: PWMA dá a força e STBY precisa estar ligado', () => {
    const gnds = CATALOG_BY_ID['driver.tb6612'].pins.filter((p) => p.type === 'ground').map((p) => `u:GND_1>d:${p.id}`);
    const links = [...ground, ...gnds, 'b:VCC>d:VM', 'u:5V>d:VCC', 'u:D5>d:PWMA', 'u:D6>d:PWMB', 'u:D2>d:AIN1', 'u:D3>d:AIN2', 'u:D4>d:BIN1', 'u:D7>d:BIN2', 'u:5V>d:STBY', 'd:AO1>ml:M_POS', 'd:AO2>ml:M_NEG', 'd:BO1>mr:M_POS', 'd:BO2>mr:M_NEG'];
    const parts = [uno, part('d', 'driver.tb6612'), ...motors];
    const on = bench(parts, links);
    const state = still({ pins: { D2: true }, duty: { D2: 1, D5: 0.5, D6: 1, D7: 1 } });
    expect(spinSpeed(on.out.ml.spin!, state)).toBeCloseTo(0.5);
    const wiring = resolveRobotWiring(parts, on.netlist);
    expect(wheelPower(wiring.motors!.left, state.duty)).toBeCloseTo(0.5);
    expect(wheelPower(wiring.motors!.right, state.duty)).toBeCloseTo(-1);
    const asleep = resolveRobotWiring(parts, bench(parts, links.filter((l) => l !== 'u:5V>d:STBY')).netlist);
    expect(asleep.motors!.left.forward).toBeNull();
    expect(asleep.missing.join()).toContain('STBY');
  });

  it('duas pontes de um motor movem as duas rodas, e uma só avisa', () => {
    const one = (id: string, pwm: string, dir: string, m: string) => [`b:VCC>${id}:VM`, `b:GND>${id}:GND`, `u:GND_1>${id}:GND_2`, `u:${pwm}>${id}:PWM`, `u:${dir}>${id}:DIR`, `${id}:OUT1>${m}:M_POS`, `${id}:OUT2>${m}:M_NEG`];
    const links = [...ground, ...one('d', 'D5', 'D4', 'ml'), ...one('e', 'D6', 'D7', 'mr')];
    const parts = [uno, part('d', 'driver.pwmdir'), part('e', 'driver.pwmdir'), ...motors];
    const { motors: both, missing } = resolveRobotWiring(parts, bench(parts, links).netlist);
    expect(missing.filter((m) => m.includes('ponte'))).toEqual([]);
    expect([both!.left, both!.right].map((c) => wheelPower(c, { D5: 0.6, D4: 1, D6: 0.6 }))).toEqual([0.6, -0.6]);
    const alone = [uno, parts[1], ...motors];
    expect(resolveRobotWiring(alone, bench(alone, [...ground, ...one('d', 'D5', 'D4', 'ml')]).netlist).missing.join()).toContain('outra para a segunda roda');
  });
});

describe('bancadas prontas', () => {
  const ready = (key: string, ms: number, during?: Parameters<typeof play>[4]) => {
    const { parts, wires } = structuredClone(LACOR_PRESETS.find((p) => p.id === `preset-${key}`)!.circuit);
    return play(parts, wires, FIRMWARE_PRESETS.find((f) => f.id === `fw-${key}`)!.code, ms, during);
  };
  const set = (parts: CircuitPartInstance[], id: string, attrs: object) => Object.assign(parts.find((p) => p.instanceId === id)!.attrs, attrs);

  it('termômetro acompanha a temperatura escolhida', () => {
    const { views } = ready('termometro-lcd', 1500, (t, parts) => t > 600 && set(parts, 'dht', { tempC: 38 }));
    expect((views.get('lcd') as { rows: string[] }).rows).toEqual(['Temp: 38.0 C    ', 'Umid: 60 %      ']);
  });
  it('trena escreve na OLED', () => {
    const { views, serial } = ready('trena-oled', 600);
    const text = (views.get('oled') as { ops: Array<{ op: string; text?: string }> }).ops.map((o) => o.text ?? '').join('');
    expect(Number(serial.trim().split('\n').at(-1))).toBeGreaterThan(2);
    expect(text).toMatch(/^Distancia\d+ cm$/);
  });
  it('barra de luz tem um ponto branco entre LEDs coloridos', () => {
    const { colors } = ready('fita-led', 500).views.get('fita') as { colors: number[] };
    expect(new Set(colors).size).toBe(2);
  });
  it('cofre abre só com a senha certa', () => {
    const type = (keys: number[]) => (t: number, parts: CircuitPartInstance[]) => {
      const i = Math.floor((t - 200) / 300);
      for (let k = 1; k <= 16; k++) set(parts, 'teclado', { [`key${k}`]: t >= 200 && (t - 200) % 300 < 150 && keys[i] === k });
    };
    // No 4×4, as teclas 2, 5, 8 e 0 são a 2ª, 6ª, 10ª e 14ª
    const good = ready('cofre-teclado', 1700, type([2, 6, 10, 14]));
    expect((good.views.get('lcd') as { rows: string[] }).rows[0]).toContain('Aberto!');
    expect(good.state.servos.D10).toBeCloseTo(90, -1);
    const bad = ready('cofre-teclado', 1700, type([2, 6, 10, 15]));
    expect((bad.views.get('lcd') as { rows: string[] }).rows[0]).toContain('Senha errada');
  }, 20_000);
  it('relógio mostra quatro dígitos', () => {
    const { segments } = ready('relogio-digital', 500).views.get('visor') as { segments: number[] };
    expect(segments.every((s) => (s & 0x7f) !== 0)).toBe(true);
  });
  it('motor de passo para no ângulo do potenciômetro', () => {
    const { views } = ready('motor-passo', 4000, (_t, parts) => set(parts, 'pot', { valuePct: 33.3 }));
    expect(Math.abs((views.get('motor') as { deg: number }).deg)).toBeGreaterThan(80);
    expect(Math.abs((views.get('motor') as { deg: number }).deg)).toBeLessThan(96);
  });
});
