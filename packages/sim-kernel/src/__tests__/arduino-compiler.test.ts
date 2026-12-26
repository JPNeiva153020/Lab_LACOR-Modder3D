import { describe, expect, it } from 'vitest';
import { AvrSimulationRunner, compileArduinoSubsetToAvr } from '../index.js';

function load(code: string): AvrSimulationRunner {
  const res = compileArduinoSubsetToAvr(code);
  if (!res.ok) throw new Error(res.error);
  const runner = new AvrSimulationRunner();
  runner.loadWords(res.flashWords);
  return runner;
}

/** Roda o setup() e devolve as linhas da Serial. */
function serial(setup: string, before = '', ms = 60): string[] {
  const res = compileArduinoSubsetToAvr(
    `${before}\nvoid setup() { Serial.begin(115200);\n${setup}\n}\nvoid loop() {}`,
  );
  if (!res.ok) throw new Error(res.error);
  const runner = new AvrSimulationRunner();
  let out = '';
  runner.onSerialByte((b) => (out += String.fromCharCode(b)));
  runner.loadWords(res.flashWords);
  runner.stepCycles(ms * 16_000);
  return out.split('\n').slice(0, -1);
}

const error = (code: string) => {
  const res = compileArduinoSubsetToAvr(code);
  return res.ok ? null : res.error;
};

const int16 = (n: number) => (n << 16) >> 16;

describe('compilador Arduino', () => {
  it('faz as contas como um int de 16 bits', () => {
    const samples = [0, 1, -1, 7, -7, 10, 255, 256, -256, 1000, -1234, 32767, -32768];
    const pairs = samples.flatMap((a) => samples.map((b) => [a, b] as const));
    const lines = serial(
      `for (int i = 0; i < ${samples.length}; i++) for (int j = 0; j < ${samples.length}; j++) {
        int a = v[i]; int b = v[j];
        Serial.println(a + b); Serial.println(a - b); Serial.println(a * b);
        if (b != 0) { Serial.println(a / b); Serial.println(a % b); }
        Serial.println((a < b) + 2 * (a > b) + 4 * (a <= b) + 8 * (a >= b) + 16 * (a == b) + 32 * (a != b));
        Serial.println(min(a, b)); Serial.println(max(a, b)); Serial.println(-a);
      }`,
      `int v[] = {${samples.join(',')}};`,
      1500,
    );
    const expected = pairs.flatMap(([a, b]) => [
      int16(a + b),
      int16(a - b),
      int16(Math.imul(a, b)),
      ...(b !== 0 ? [int16(Math.trunc(a / b)), int16(a % b)] : []),
      +(a < b) + 2 * +(a > b) + 4 * +(a <= b) + 8 * +(a >= b) + 16 * +(a === b) + 32 * +(a !== b),
      Math.min(a, b),
      Math.max(a, b),
      int16(-a),
    ]);
    expect(lines).toEqual(expected.map((n) => String(n === 0 ? 0 : n)));
  });

  it('respeita precedência, listas, #define, funções e laços', () => {
    const lines = serial(
      `Serial.println(2 + 3 * x - 10 / 4);
       Serial.println(soma(dobro(x), PASSO));
       int total = 0;
       for (int i = 0; i < 5; i++) { if (i == 3) continue; total += pesos[i]; }
       Serial.println(total);
       int n = 0;
       while (true) { n++; if (n >= 7) break; }
       Serial.println(n);
       pesos[2] = 9; pesos[2] -= 4; Serial.println(pesos[2]);
       byte b = 300; Serial.println(b);
       Serial.println(constrain(500, 0, 255)); Serial.println(abs(-x));
       Serial.print("ok "); Serial.println(x > 3 ? 1 : 0);`,
      `#define PASSO 5 // comentário
       int x = 4; int pesos[5] = {-2, -1, 0, 1, 2};
       int dobro(int v) { return v * 2; }
       int soma(int a, int b) { x = x; return a + b; }`,
    );
    expect(lines).toEqual(['12', '13', '-1', '7', '5', '44', '255', '4', 'ok 1']);
  });

  it('&& e || só avaliam o lado direito quando precisa', () => {
    const lines = serial(
      `if (nao() && marca()) Serial.println("x");
       if (sim() || marca()) Serial.println("a");
       if (sim() && !nao()) Serial.println("b");
       Serial.println(n);`,
      `int n = 0; bool marca() { n++; return true; } bool sim() { return true; } bool nao() { return false; }`,
    );
    expect(lines).toEqual(['a', 'b', '0']);
  });

  it('else if escolhe um único ramo', () => {
    const lines = serial(
      `for (int i = 0; i < 3; i++) {
        if (i == 0) Serial.println("zero");
        else if (i == 1) Serial.println("um");
        else Serial.println("outro");
      }`,
    );
    expect(lines).toEqual(['zero', 'um', 'outro']);
  });

  it('analogRead lê cada canal pelo conversor real, também com pino calculado', () => {
    const res = compileArduinoSubsetToAvr(`
      void setup() { Serial.begin(115200); }
      void loop() { for (int i = 0; i < 6; i++) { Serial.print(analogRead(A0 + i)); Serial.print(" "); } Serial.println(analogRead(2)); delay(5); }`);
    if (!res.ok) throw new Error(res.error);
    const runner = new AvrSimulationRunner();
    let out = '';
    runner.onSerialByte((b) => (out += String.fromCharCode(b)));
    runner.loadWords(res.flashWords);
    runner.setSensorInputs({ analogVolts: { 0: 0, 1: 1, 2: 2.5, 3: 4, 4: 5, 5: 0.5 } });
    runner.stepCycles(160_000);
    expect(out.split('\n')[0]).toBe('0 204 512 819 1023 102 512');
  });

  it.each([3, 5, 6, 9, 10, 11])('analogWrite no pino %i entrega o PWM pedido', (pin) => {
    const runner = load(`int v = 64; void setup() {} void loop() { analogWrite(${pin}, v); v += 0; }`);
    runner.stepCycles(320_000);
    expect(runner.stepCycles(1_600_000).duty[`D${pin}`]).toBeCloseTo(65 / 256, 2);
  });

  it('0, 255 e digitalWrite desligam o PWM', () => {
    const duty = (body: string) => {
      const runner = load(`void setup() { analogWrite(5, 100); analogWrite(9, 100); ${body} } void loop() {}`);
      runner.stepCycles(320_000);
      const { D5, D9 } = runner.stepCycles(320_000).duty;
      return [D5, D9];
    };
    expect(duty('analogWrite(5, 0); analogWrite(9, 255);')).toEqual([0, 1]);
    expect(duty('analogWrite(5, 999); analogWrite(9, -5);')).toEqual([1, 0]);
    expect(duty('digitalWrite(5, LOW); digitalWrite(9, HIGH);')).toEqual([0, 1]);
  });

  it('delay dura o tempo pedido', () => {
    const runner = load(`void setup() { pinMode(13, OUTPUT); } void loop() { digitalWrite(13, HIGH); delay(30); digitalWrite(13, LOW); delay(10); }`);
    expect(runner.stepCycles(16_000 * 800).duty.D13).toBeCloseTo(0.75, 2);
  });

  it.each([
    ['void setup() {\n  digitalWrite(13, HIGH)\n}\nvoid loop() {}', 'Linha 2: faltou ";"'],
    ['void setup() {}\nvoid loop() { velo = 3; }', 'Linha 2: "velo" não foi declarado.'],
    ['void setup() {}\nvoid loop() { analogWrite(7, 90); }', 'não tem PWM'],
    ['struct K { int a; };\nvoid setup() {}\nvoid loop() {}', 'Linha 1: "struct" ainda não funciona aqui'],
    ['float k = 0.5;\nvoid setup() { k = k % 2; }\nvoid loop() {}', 'números inteiros'],
    ['void setup() { delay(1000 * 60); }\nvoid loop() {}', '60000L'],
    ['void setup() { switch (1) { case 1: delay(1); }\nvoid loop() {}', 'não'],
    ['void setup() {}\nvoid loop() {\n  if (true) {\n    delay(5);\n}', 'não foi fechada'],
    ['const int A = 1;\nvoid setup() { A = 2; }\nvoid loop() {}', 'constante'],
    ['int f(int x) { return f(x - 1); }\nvoid setup() { f(1); }\nvoid loop() {}', 'chamando a si mesma'],
    ['void setup() { int v = 40000; }\nvoid loop() {}', 'não cabe em um int'],
    ['int x = 1;', 'void setup()'],
    ['void setup() { x(; }', 'Linha 1:'],
  ])('explica o erro: %j', (code, message) => {
    expect(error(code)).toContain(message);
  });
});
