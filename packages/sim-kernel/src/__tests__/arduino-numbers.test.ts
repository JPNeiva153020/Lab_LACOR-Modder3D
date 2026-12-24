import { describe, expect, it } from 'vitest';
import { AvrSimulationRunner, compileArduinoSubsetToAvr } from '../index.js';

function serial(code: string, ms: number): string[] {
  const res = compileArduinoSubsetToAvr(code);
  if (!res.ok) throw new Error(res.error);
  const runner = new AvrSimulationRunner();
  let out = '';
  runner.onSerialByte((b) => (out += String.fromCharCode(b)));
  runner.loadWords(res.flashWords);
  runner.stepCycles(ms * 16_000);
  return out.split('\n').slice(0, -1);
}
const inSetup = (body: string, before = '', ms = 200) =>
  serial(`${before}\nvoid setup() { Serial.begin(1000000);\n${body}\n}\nvoid loop() {}`, ms);

const f = Math.fround;
/** Números de várias grandezas, sempre os mesmos. */
function floats(count: number): number[] {
  let seed = 7;
  const next = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  return Array.from({ length: count }, () => f((next() - 0.5) * 10 ** Math.floor(next() * 9 - 3)));
}
const bitsOf = (n: number) => new Int32Array(Float32Array.of(n).buffer)[0];

describe('contas com vírgula e números grandes', () => {
  it('float dá o mesmo resultado, bit a bit, que o padrão IEEE 754', () => {
    // Compara com o valor exato que o JavaScript calcula: 1 = igual
    const xs = [0, 1, -1, 0.1, 0.7, 3, 10, 1 / 3, 16777215, 1e10, ...floats(30)].map(f);
    const ys = [1, -1, 0.1, 10, 3, 1.0000001, 0.5, ...floats(5)].map(f);
    const wrong: string[] = [];
    for (const y of ys) {
      const literal = (n: number) => (Number.isInteger(n) ? `${n}.0` : `${n}`);
      const list = (name: string, v: number[]) => `float ${name}[] = {${v.map(literal).join(', ')}};`;
      const lines = inSetup(
        `for (int i = 0; i < ${xs.length}; i++) {
          float x = xs[i];
          Serial.print((x + y == soma[i]) ? 1 : 0); Serial.print((x - y == sub[i]) ? 1 : 0);
          Serial.print((x * y == mul[i]) ? 1 : 0); Serial.print((x / y == quo[i]) ? 1 : 0);
          Serial.print((x < y) ? 1 : 0); Serial.println((x >= y) ? 1 : 0);
        }`,
        [
          list('xs', xs),
          list('soma', xs.map((x) => f(x + y))),
          list('sub', xs.map((x) => f(x - y))),
          list('mul', xs.map((x) => f(x * y))),
          list('quo', xs.map((x) => f(x / y))),
          `float y = ${literal(y)};`,
        ].join('\n'),
      );
      expect(lines).toHaveLength(xs.length);
      lines.forEach((line, i) => {
        const expected = `1111${+(xs[i] < y)}${+(xs[i] >= y)}`;
        if (line !== expected) wrong.push(`${xs[i]} e ${y} (${bitsOf(xs[i])}): ${line}, esperado ${expected}`);
      });
    }
    expect(wrong).toEqual([]);
  });

  it('long e unsigned long fazem as contas em 32 bits', () => {
    const values = [0, 1, -1, 7, -10, 1000, -32769, 65536, 123456789, 2147483647, -2147483648];
    const n = values.length;
    const lines = inSetup(
      `for (int i = 0; i < ${n}; i++) for (int j = 0; j < ${n}; j++) {
        long a = v[i]; long b = v[j]; unsigned long c = v[i]; unsigned long d = v[j];
        Serial.println(a + b); Serial.println(a - b); Serial.println(a * b);
        if (b != 0) { Serial.println(a / b); Serial.println(a % b); Serial.println(c / d); Serial.println(c % d); }
        Serial.println((a < b) + 2 * (a > b) + 4 * (c < d) + 8 * (c > d) + 16 * (a == b));
      }`,
      `long v[] = {${values.map((x) => (x === -2147483648 ? '-2147483647 - 1' : x)).join(',')}};`,
      1500,
    );
    const expected = values.flatMap((a) =>
      values.flatMap((b) => {
        const [c, d] = [a >>> 0, b >>> 0];
        return [
          (a + b) | 0,
          (a - b) | 0,
          Math.imul(a, b),
          ...(b !== 0 ? [Math.trunc(a / b) | 0, a % b | 0, Math.trunc(c / d), c % d] : []),
          +(a < b) + 2 * +(a > b) + 4 * +(c < d) + 8 * +(c > d) + 16 * +(a === b),
        ];
      }),
    );
    expect(lines).toEqual(expected.map(String));
  });

  it('mistura tipos e mostra float como o Arduino', () => {
    const lines = inSetup(
      `Serial.println(kp * erro); Serial.println(kp * erro, 0); Serial.println(1.0 / 3, 4);
       int cortado = kp * 7; Serial.println(cortado);
       Serial.println(erro / 2); Serial.println(erro / 2.0); Serial.println((float)erro / 4);
       Serial.println(int(2.99)); Serial.println(-0.004); Serial.println(leitura * 5.0 / 1023.0);
       Serial.println(max(kp, 2)); Serial.println(constrain(kp * 100, -1, 1)); Serial.println(abs(-kp));
       kp += 0.25; Serial.println(kp); Serial.println(round(kp)); if (zero) Serial.println("erro"); if (kp) Serial.println("ok");
       u = 65535; u += 2; Serial.println(u); Serial.println(PI);`,
      'float kp = 1.5; int erro = -5; int leitura = 1023; float zero = 0; unsigned int u = 0;',
    );
    expect(lines).toEqual([
      '-7.50', '-8', '0.3333', '10', '-2', '-2.50', '-1.25', '2', '-0.00', '5.00',
      '2.00', '1.00', '1.50', '1.75', '2', 'ok', '1', '3.14',
    ]);
  });

  it('map, switch, do, static e random', () => {
    const lines = inSetup(
      `Serial.println(map(512, 0, 1023, 0, 255)); Serial.println(map(x, 0, 10, 100, 0));
       for (int i = 0; i < 4; i++) {
         switch (i) { case 0: Serial.println("zero"); break; case 1: case 2: if (i == 1) continue; Serial.println("dois"); break; default: Serial.println("outro"); }
       }
       int n = 9; do { n++; } while (n < 5); Serial.println(n);
       conta(); conta(); Serial.println(conta());
       int fora = 0; for (int i = 0; i < 200; i++) { int r = random(3, 8); if (r < 3 || r > 7) fora++; } Serial.println(fora);`,
      'int x = 3; int conta() { static int vezes = 10; vezes++; return vezes; }',
    );
    expect(lines).toEqual(['127', '70', 'zero', 'dois', 'outro', '10', '13', '0']);
  });

  it('millis() acompanha o tempo e não atrapalha o PWM nem o delay', () => {
    const code = `unsigned long antes = 0;
      void setup() { Serial.begin(1000000); analogWrite(5, 64); delay(100); Serial.println(millis()); Serial.println(micros() / 1000); }
      void loop() { if (millis() - antes >= 250) { antes = millis(); Serial.println(antes); } }`;
    const [first, second, ...rest] = serial(code, 1100).map(Number);
    expect(Math.abs(first - 100)).toBeLessThanOrEqual(1);
    expect(Math.abs(second - 100)).toBeLessThanOrEqual(1);
    expect(rest).toEqual([250, 500, 750, 1000]);
  });

  it('pisca sem delay: dois LEDs em ritmos diferentes', () => {
    const res = compileArduinoSubsetToAvr(`
      const long intervalo = 20; unsigned long a = 0; unsigned long b = 0; bool x = false; bool y = false;
      void setup() { pinMode(12, OUTPUT); pinMode(13, OUTPUT); }
      void loop() {
        unsigned long agora = millis();
        if (agora - a >= intervalo) { a = agora; x = !x; digitalWrite(12, x); }
        if (agora - b >= 50) { b = agora; y = !y; digitalWrite(13, y); }
      }`);
    if (!res.ok) throw new Error(res.error);
    const runner = new AvrSimulationRunner();
    runner.loadWords(res.flashWords);
    let [toggles12, toggles13] = [0, 0];
    let last = runner.getState().pins;
    for (let ms = 0; ms < 1000; ms++) {
      const { pins } = runner.stepCycles(16_000);
      if (pins.D12 !== last.D12) toggles12++;
      if (pins.D13 !== last.D13) toggles13++;
      last = pins;
    }
    expect(toggles12).toBeGreaterThanOrEqual(48);
    expect(toggles12).toBeLessThanOrEqual(50);
    expect(toggles13).toBeGreaterThanOrEqual(19);
    expect(toggles13).toBeLessThanOrEqual(20);
  });
});
