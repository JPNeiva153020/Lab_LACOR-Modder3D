import { describe, expect, it } from 'vitest';
import { ATMEGA328P_FREQ_HZ, AvrSimulationRunner, compileArduinoSubsetToAvr, pythonToArduino } from '@lacor/sim-kernel';

const cpp = (source: string) => {
  const made = pythonToArduino(source);
  if (!made.ok) throw new Error(`${made.line}: ${made.error}`);
  return made;
};
/** Roda na placa simulada e devolve o que saiu na Serial. */
const run = (source: string, ms = 200): string => {
  const { code } = cpp(source);
  const compiled = compileArduinoSubsetToAvr(code);
  if (!compiled.ok) throw new Error(`${compiled.error}\n${code}`);
  const runner = new AvrSimulationRunner();
  let out = '';
  runner.onSerialByte((byte) => void (out += String.fromCharCode(byte)));
  runner.loadWords(compiled.flashWords, compiled.debug.servos);
  runner.stepCycles((ATMEGA328P_FREQ_HZ / 1000) * ms);
  return out.replace(/\r/g, '');
};
const once = (body: string, before = '') => run(`${before}\ndef setup():\n${body.replace(/^/gm, '    ')}\n\ndef loop():\n    pass\n`);
const fails = (source: string) => {
  const made = pythonToArduino(source);
  return made.ok ? 'passou' : `${made.line}: ${made.error}`;
};

describe('Python no Arduino', () => {
  it('faz as contas do Python, não as do C++', () => {
    expect(once('print(7 / 2, 7 // 2, 7 % 2)')).toBe('3.50 3 1\n');
    expect(once('x = 40000\nprint(x * 2)')).toBe('80000\n');
    expect(once('print(1 < 2 < 3, not True, 5 if 2 > 3 else 6)')).toBe('1 0 6\n');
  });

  it('descobre o tipo das variáveis, dos parâmetros e do retorno', () => {
    expect(run('def media(a, b):\n    return (a + b) / 2\n\ndef setup():\n    m = media(1, 2)\n    print(m)\n\ndef loop():\n    pass')).toBe('1.50\n');
    expect(once('nome = "sala"\nprint("Lugar: " + nome, f"tem {2 + 1} luzes")')).toBe('Lugar: sala tem 3 luzes\n');
  });

  it('repete com range e com lista', () => {
    expect(once('for i in range(3):\n    print(i, end=" ")\nfor i in range(3, 0, -1):\n    print(i, end=" ")')).toBe('0 1 2 3 2 1 ');
    expect(once('for p in pinos:\n    print(p + len(pinos))', 'pinos = [4, 5]')).toBe('6\n7\n');
  });

  it('variável de fora só muda com global, como no Python', () => {
    expect(run('conta = 0\ndef setup():\n    pass\n\ndef loop():\n    global conta\n    conta += 1\n    if conta == 3:\n        print(conta)')).toBe('3\n');
    expect(fails('conta = 0\ndef loop():\n    conta = conta + 1')).toContain('global conta');
  });

  it('servo e nomes com acento', () => {
    const { code } = cpp('garra = Servo(9)\nposição = 90\ndef loop():\n    garra.write(posição)');
    expect(code).toContain('garra.attach(9)');
    expect(code).toContain('garra.write(posicao)');
    expect(compileArduinoSubsetToAvr(code).ok).toBe(true);
  });

  it('erros em português, na linha do Python', () => {
    expect(fails('import time\ndef loop():\n    pass')).toMatch(/^1: .*import/);
    expect(fails('def loop():\n    digitalWrit(3, HIGH)')).toMatch(/^2: .*digitalWrit/);
    expect(fails('def loop():\n    print(luz)')).toMatch(/^2: .*luz/);
    expect(fails('x = 1')).toContain('loop');
    expect(fails('def loop():\nprint(1)')).toMatch(/^2: /);
  });

  it('cada linha do C++ sabe de que linha do Python veio', () => {
    const { code, lines } = cpp('def setup():\n    pinMode(13, OUTPUT)\n\ndef loop():\n    digitalWrite(13, HIGH)\n    delay(500)');
    const at = code.split('\n').findIndex((l) => l.includes('delay(500)'));
    expect(lines[at]).toBe(6);
  });
});
