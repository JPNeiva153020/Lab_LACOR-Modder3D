import { describe, expect, it } from 'vitest';
import { AvrSimulationRunner, compileArduinoSubsetToAvr } from '../index.js';

/** Roda o setup() e devolve o que saiu na Serial. */
function serial(setup: string, before = '', { ms = 80, input = '' } = {}): string[] {
  const res = compileArduinoSubsetToAvr(`${before}\nvoid setup() { Serial.begin(115200);\n${setup}\n}\nvoid loop() {}`);
  if (!res.ok) throw new Error(res.error);
  const runner = new AvrSimulationRunner();
  let out = '';
  runner.onSerialByte((b) => (out += String.fromCharCode(b)));
  runner.loadWords(res.flashWords);
  if (input) runner.sendSerial(input);
  runner.stepCycles(ms * 16_000);
  return out.split('\n').slice(0, -1);
}

const error = (setup: string, before = '') => {
  const res = compileArduinoSubsetToAvr(`${before}\nvoid setup() { ${setup} }\nvoid loop() {}`);
  return res.ok ? null : res.error;
};

const int16 = (n: number) => (n << 16) >> 16;

describe('bits', () => {
  it('faz & | ^ ~ << >> em int, como no Uno', () => {
    const samples = [0, 1, -1, 5, 255, 256, 0x5a5a, -1234, 32767, -32768];
    const lines = serial(
      `for (int i = 0; i < ${samples.length}; i++) for (int j = 0; j < ${samples.length}; j++) {
        int a = v[i]; int b = v[j];
        Serial.println(a & b); Serial.println(a | b); Serial.println(a ^ b); Serial.println(~a);
        Serial.println(a << (b & 7)); Serial.println(a >> (b & 7));
      }`,
      `int v[] = {${samples.join(',')}};`,
      { ms: 1000 },
    );
    expect(lines).toEqual(
      samples.flatMap((a) =>
        samples.flatMap((b) => [a & b, a | b, a ^ b, ~a, a << (b & 7), a >> (b & 7)].map((n) => String(int16(n)))),
      ),
    );
  });

  it('usa 32 bits quando um dos lados é long', () => {
    const [a, b] = [0x12345678, -987654321];
    const lines = serial(
      `long a = ${a}; long b = ${b}; unsigned long u = 0xF0000000;
      Serial.println(a & b); Serial.println(a | b); Serial.println(a ^ b); Serial.println(~a);
      Serial.println(a << 5); Serial.println(b >> 9); Serial.println(u >> 28); Serial.println(1L << 20); Serial.println(1UL << 31);`,
    );
    expect(lines).toEqual([a & b, a | b, a ^ b, ~a, a << 5, b >> 9, 15, 1 << 20, 2147483648].map(String));
  });

  it('segue a precedência do C++ e as formas curtas', () => {
    const lines = serial(`
      Serial.println(1 | 2 ^ 3 & 6); Serial.println(1 << 2 + 1); Serial.println((5 & 1) == 1);
      int x = 0b1010; x |= 1; x &= ~2; x ^= 0xF0; x <<= 2; x >>= 1; Serial.println(x);
      byte b = 200; b <<= 1; Serial.println(b);
      byte c = 0; bitSet(c, 3); bitWrite(c, 0, 1); Serial.println(c); bitClear(c, 3); bitWrite(c, 0, 0); Serial.println(c);
      Serial.println(bitRead(9, 3)); Serial.println(bit(4)); Serial.println(highByte(0x1234)); Serial.println(lowByte(0x1234));`);
    let x = 0b1010;
    x = (((x | 1) & ~2) ^ 0xf0) << 2 >> 1;
    expect(lines).toEqual([1 | (2 ^ (3 & 6)), 1 << 3, 1, x, 144, 9, 0, 1, 16, 0x12, 0x34].map(String));
  });

  it('mostra números em outras bases', () => {
    const lines = serial(`int n = 255; Serial.println(n, HEX); Serial.println(n, BIN); Serial.println(n, OCT); Serial.println(n, DEC);
      Serial.println(-1, HEX); Serial.println(0, BIN); Serial.println(3735928559, HEX); Serial.println(35, 7);`);
    expect(lines).toEqual(['FF', '11111111', '377', '255', 'FFFFFFFF', '0', 'DEADBEEF', '50']);
  });

  it('recusa bits com float', () => {
    expect(error('float f = 1.5; int x = f & 1;')).toMatch(/inteiros/);
    expect(error('float f = 1.5; int x = ~f;')).toMatch(/inteiros/);
  });
});

describe('char', () => {
  it('mostra a letra, mas faz conta como número', () => {
    const lines = serial(`char c = 'A'; Serial.println(c); Serial.println(c + 1); Serial.println((char)(c + 1)); Serial.println(c, DEC);
      c++; Serial.println(c); Serial.println(c == 'B'); Serial.print('x'); Serial.println('\\''); Serial.write(67); Serial.println();
      char menos = 200; Serial.println((int)menos);
      switch (c) { case 'A': Serial.println("a"); break; case 'B': Serial.println("b"); break; }`);
    expect(lines).toEqual(['A', '66', 'B', '65', 'B', '1', "x'", 'C', '-56', 'b']);
  });

  it('guarda texto em listas de char e em const char*', () => {
    const lines = serial(
      `Serial.println(nome); Serial.println(strlen(nome)); nome[0] = 'R'; Serial.println(nome); Serial.println(sizeof(nome)); long g[3]; Serial.println(sizeof(g) / sizeof(g[0]));
      Serial.println(aviso); Serial.println(cores[1]); Serial.println(strcmp(nome, "Robo") == 0);
      char b[8]; strcpy(b, "ab"); strcat(b, "cdefghij"); Serial.println(b); Serial.println(atoi("42") + 1);`,
      `char nome[] = "robo"; const char* aviso = "pare"; const char* cores[] = {"azul", "verde"};`,
    );
    expect(lines).toEqual(['robo', '4', 'Robo', '5', '3', 'pare', 'verde', '1', 'abcdefg', '43']);
  });
});

describe('String', () => {
  it('junta, compara e mede', () => {
    const lines = serial(
      `String s = "Dist: "; s += 12; s += " cm"; Serial.println(s); Serial.println(s.length());
      s = "[" + s + "]"; Serial.println(s); Serial.println(String("x") + 1.5 + 'y' + true);
      String a = "abc"; String b = "abd";
      Serial.println(a == "abc"); Serial.println(a != b); Serial.println(a < b); Serial.println("abc" == a); Serial.println(a.equals(b));
      if (g == "") g = a; Serial.println(g); Serial.println(String(255, HEX)); Serial.println(String(3.14159, 3));
      Serial.println("n=" + String(7));`,
      'String g;',
    );
    expect(lines).toEqual(['Dist: 12 cm', '11', '[Dist: 12 cm]', 'x1.50y1', '1', '1', '1', '1', '0', 'abc', 'FF', '3.142', 'n=7']);
  });

  it('tem os métodos mais usados', () => {
    const lines = serial(`String s = "  Vai 90 graus  "; s.trim(); Serial.println(s + "|");
      Serial.println(s.indexOf('9')); Serial.println(s.indexOf("graus")); Serial.println(s.indexOf("nada")); Serial.println(s.indexOf('a', 2));
      Serial.println(s.substring(4)); Serial.println(s.substring(4, 6)); Serial.println(s.substring(4, 6).toInt() * 2);
      Serial.println(s.startsWith("Vai")); Serial.println(s.endsWith("us")); Serial.println(s.endsWith("ux"));
      s.toUpperCase(); Serial.println(s); s.toLowerCase(); Serial.println(s); Serial.println(s.charAt(1)); Serial.println(s[0]);
      s[0] = 'c'; s.setCharAt(1, 'o'); Serial.println(s); s.concat('!'); Serial.println(s);
      Serial.println(String("-3.25").toFloat()); Serial.println(String("-1234567").toInt()); Serial.println(s.charAt(99) == 0);`);
    const t = 'Vai 90 graus';
    expect(lines).toEqual([
      `${t}|`, '4', '7', '-1', '9', '90 graus', '90', '180', '1', '1', '0',
      t.toUpperCase(), t.toLowerCase(), 'a', 'v', 'coi 90 graus', 'coi 90 graus!', '-3.25', '-1234567', '1',
    ]);
  });

  it('passa por funções, listas e repetições', () => {
    const lines = serial(
      `Serial.println(saudar("Ana", 3)); String r = saudar(nomes[1], 1) + "?"; Serial.println(r);
      for (int i = 0; i < 2; i++) { nomes[i] += i; Serial.println(nomes[i]); }
      String t = ""; for (char c = 'a'; c <= 'e'; c++) t += c; Serial.println(t);
      Serial.println(t.length() > 3 ? "longo" : "curto"); t = t.length() > 9 ? "sim" : t; Serial.println(t);`,
      `String nomes[] = {"Bia", "Caio"};
      String saudar(const String& quem, int vezes) { String s = "Oi " + quem; for (int i = 0; i < vezes; i++) s += '!'; return s; }`,
    );
    expect(lines).toEqual(['Oi Ana!!!', 'Oi Caio!?', 'Bia0', 'Caio1', 'abcde', 'longo', 'abcde']);
  });

  it('corta o texto comprido sem invadir a memória vizinha', () => {
    const lines = serial(
      `for (int i = 0; i < 100; i++) s += "ab"; Serial.println(s.length()); Serial.println(vizinho); Serial.println(s);
      String z = s + s; Serial.println(z.length()); Serial.println(vizinho);`,
      'String s; int vizinho = 1234;',
      { ms: 1500 },
    );
    expect(lines).toEqual(['63', '1234', 'ab'.repeat(32).slice(0, 63), '63', '1234']);
  });

  it('lê comandos do monitor serial', () => {
    const lines = serial(
      `String cmd = Serial.readStringUntil('\\n'); Serial.println("[" + cmd + "]"); Serial.println(Serial.parseInt());
      while (!Serial.available()) {} char c = Serial.peek(); Serial.println(c); Serial.println((char)Serial.read()); Serial.println(Serial.read());`,
      '',
      { input: 'frente\nv=-42;', ms: 1500 },
    );
    expect(lines).toEqual(['[frente]', '-42', ';', ';', '-1']);
  });

  it('explica os enganos comuns', () => {
    expect(error('int x = "oi";')).toMatch(/número/);
    expect(error('String s = 5;')).toMatch(/String\(valor\)/);
    expect(error('String s = "a" + 1;')).toMatch(/String\("\.\.\."\)/);
    expect(error('String s = "a"; s -= "b";')).toMatch(/não funciona com texto/);
    expect(error('const String s = "a"; s = "b";')).toMatch(/constante/);
    expect(error('String s = "a"; s.replace("a", "b");')).toMatch(/ainda não funciona/);
    expect(error('int x = 1; x.length();')).toMatch(/String/);
    expect(error('String v[40];')).toMatch(/memória/i);
  });
});

it('mostra textos no passo a passo', () => {
  const res = compileArduinoSubsetToAvr('String s; char c; char n[] = "oi";\nvoid setup() { s = "abc"; c = \'z\'; }\nvoid loop() { delay(1); }');
  if (!res.ok) throw new Error(res.error);
  const runner = new AvrSimulationRunner();
  runner.loadWords(res.flashWords);
  runner.stepCycles(160_000);
  const read = (name: string) => runner.readVariable(res.debug.variables.find((v) => v.name === name)!);
  expect([read('s'), read('c'), read('n')]).toEqual(['"abc"', "'z'", '"oi"']);
});
