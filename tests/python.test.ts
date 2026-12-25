import { describe, expect, it } from 'vitest';
import { PythonRunner } from '@lacor/sim-kernel';

/** Roda por alguns segundos simulados e devolve o que foi impresso. */
function run(source: string, seconds = 5) {
  const out: string[] = [];
  const runner = new PythonRunner(source, { onPrint: (line) => out.push(line) });
  for (let i = 0; i < seconds * 60 && runner.status.state === 'running'; i++) runner.tick(1000 / 60);
  return { out, status: runner.status, runner };
}
const output = (source: string) => {
  const { out, status } = run(source);
  expect(status).toEqual({ state: 'done' });
  return out;
};
const failure = (source: string, seconds?: number) => {
  const { status } = run(source, seconds);
  if (status.state !== 'error') throw new Error(`esperava erro, veio ${status.state}`);
  return status;
};

describe('Python: o que funciona igual ao de verdade', () => {
  it.each([
    ['print(7 / 2, 7 // 2, -7 // 2, -7 % 3, 2 ** 10, 4 / 2)', '3.5 3 -4 2 1024 2.0'],
    ['print(1 + 2 * 3 - 4, -2 ** 2, (1 + 2) * 3, 10 - 3 - 2)', '3 -4 9 5'],
    ['print(0.1 + 0.2, 1e3, 5.0, 3 * 1.5)', '0.30000000000000004 1000.0 5.0 4.5'],
    ['print(True and 0, None or "x", not 1, 1 < 2 < 3, 3 > 2 > 2)', '0 x False True False'],
    ['print([1, "a", 2.5, None, (1,)], {"k": [1]}, "it\'s")', "[1, 'a', 2.5, None, (1,)] {'k': [1]} it's"],
    ['x = 3.14159\nprint(f"{x:.2f}|{42:5d}|{7:03d}|{\'ab\':>4}|{{}}|{x > 3}")', '3.14|   42|007|  ab|{}|True'],
    ['a = [5, 1, 4]\na.sort()\na.append(9)\nprint(a[1:], a[-1], a[::-1], len(a))', '[4, 5, 9] 9 [9, 5, 4, 1] 4'],
    ['print([i * i for i in range(6) if i % 2], sum(range(5)), max(3, 8, 2))', '[1, 9, 25] 10 8'],
    ['a, b = 1, 2\na, b = b, a\nprint(a, b, 2 in [1, 2], "z" not in "abc")', '2 1 True True'],
    ['print(round(2.5), round(3.5), round(2.675, 2), int("12") + int(3.9), int(-3.9))', '2 4 2.67 15 -3'],
    ['print(6 & 3, 6 | 3, 6 ^ 3, 1 << 4, ~5)', '2 7 5 16 -6'],
    ['d = {"a": 1}\nd["b"] = 2\nfor k, v in d.items():\n    print(k, v, end=";")\nprint()', 'a 1;b 2;'],
    ['f = lambda x, y=2: x * y\nprint(f(3), f(3, y=5), "a,b".split(","), "-".join(["x", "y"]))', "6 15 ['a', 'b'] x-y"],
    ['print("sim" if 1 else "não", [1, 2] == [1, 2], (1, 2) < (1, 3))', 'sim True True'],
  ])('%s', (source, expected) => expect(output(source).join('\n')).toBe(expected));

  it('funções, laços, global e else', () => {
    expect(
      output(`
total = 0
def soma(n, passo=1):
    """Documentação"""
    global total
    for i in range(0, n, passo):
        if i == 3: continue
        if i > 6:
            break
        total += i
    else:
        return "acabou"
    return total

print(soma(5))
print(soma(100), total)
def fatorial(n):
    return 1 if n <= 1 else n * fatorial(n - 1)
print(fatorial(10))
i = 0
while True:
    i += 1  # conta
    if i >= 3: break
print(i)
`),
    ).toEqual(['acabou', '25 25', '3628800', '3']);
  });
});

describe('Python: erros que ajudam', () => {
  it.each([
    ['x = 1\nif x = 1:\n    pass', 2, '=='],
    ['while True\n    pass', 1, '“:”'],
    ['if True:\nprint(1)', 2, '4 espaços'],
    ['print(velocidade)', 1, 'velocidade'],
    ['Print(1)', 1, 'print'],
    ['a = "abc', 1, 'fechar o texto'],
    ['print((1 + 2)', 1, 'parêntese'],
    ['a = [1]\nprint(a[3])', 2, 'posição 3'],
    ['print("a" + 1)', 1, 'str()'],
    ['x = 0\n\nprint(1 / x)', 3, 'zero'],
    ['import os', 1, 'módulo os'],
    ['x = 1\ndef f():\n    x += 1\nf()', 3, 'global x'],
    ['class A:\n    pass', 1, 'Classes'],
    ['def f(a):\n    pass\nf()', 3, 'Falta o valor de a'],
    ['x = None\nprint(x > 3)', 2, 'None'],
  ])('%s', (source, line, hint) => {
    const error = failure(source);
    expect(error.line).toBe(line);
    expect(error.message).toContain(hint);
  });
});

describe('Python: limites de segurança', () => {
  it('laço sem fim não trava: cada passo da simulação termina logo', () => {
    const runner = new PythonRunner('while True:\n    pass');
    const start = performance.now();
    for (let i = 0; i < 600; i++) runner.tick(1000 / 60);
    expect(runner.status.state).toBe('running');
    expect(performance.now() - start).toBeLessThan(5000);
  });

  it('não alcança nada do navegador nem do JavaScript', () => {
    for (const name of ['window', 'globalThis', 'fetch', 'eval', 'constructor', '__proto__', 'localStorage', '__import__', 'open']) {
      expect(failure(name).message).toContain('Não conheço');
    }
    for (const source of ['"a".constructor', '[].__proto__', '(1).constructor', 'print.call', '{}.constructor', 'import math\nmath.constructor', 'math.__proto__']) {
      expect(failure(source).message).toMatch(/não tem|Não conheço/);
    }
    expect(output('d = {"__proto__": 1, "constructor": 2}\nprint(d["__proto__"], d.get("toString"))')).toEqual(['1 None']);
  });

  it.each([
    ['x = "a" * 10**9'],
    ['x = [0] * 10**9'],
    ['x = list(range(10**9))'],
    ['x = [0]\nwhile True:\n    x += x'],
    ['x = "a"\nwhile True:\n    x += x'],
    ['x = []\nwhile True:\n    x.append([0] * 10000)'],
    ['x = [[0] * 20000 for i in range(20000)]'],
    ['x = {}\ni = 0\nwhile True:\n    x[i] = "a" * 9000\n    i += 1'],
    ['def f():\n    f()\nf()'],
    ['x = 2\nwhile True:\n    x = x ** x'],
    ['f = lambda x: f(x)\nf(1)'],
    ['('.repeat(5000)],
    ['x = ' + '-'.repeat(5000) + '1'],
    ['x = ' + '1 if 1 else '.repeat(3000) + '1'],
    ['#'.repeat(60_000)],
  ])('barra o abuso %#', (source) => expect(failure(source, 60).message.length).toBeGreaterThan(5));

  it('lista que contém ela mesma não trava print nem comparação', () => {
    expect(output('a = [1]\na.append(a)\nprint(a)')[0]).toContain('...');
    failure('a = []\na.append(a)\nb = []\nb.append(b)\nprint(a == b)');
  });

  it('a saída tem tamanho limitado por linha', () => {
    expect(output('print("a" * 5000)')[0]).toHaveLength(200);
  });
});

describe('Python: passo a passo', () => {
  it('para antes de cada linha e mostra as variáveis', () => {
    const runner = new PythonRunner('a = 1\nb = a + 1\na = b * 2\n');
    runner.step();
    const lines: number[] = [];
    while (runner.status.state === 'running') {
      runner.tick(16);
      if (runner.paused) {
        lines.push(runner.line);
        if (runner.line === 3) expect(runner.variables()).toEqual([['a', '1'], ['b', '2']]);
        runner.step();
      }
    }
    expect(lines).toEqual([1, 2, 3]);
  });
});
