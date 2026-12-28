import { describe, expect, it } from 'vitest';
import { CodeError, compile, type Dialect } from '../apps/web/src/estudos/code/minic.js';

const c = (body: string) => compile(`#include <stdio.h>\nint main() {\n${body}\nreturn 0;\n}`, 'c').main();
const j = (body: string, extra = '') => compile(`public class Main {\n${extra}\npublic static void main(String[] args) {\n${body}\n}\n}`, 'java').main();
const fails = (source: string, d: Dialect, text: RegExp, line?: number) => {
  try {
    compile(source, d).main();
  } catch (e) {
    expect(e).toBeInstanceOf(CodeError);
    expect((e as Error).message).toMatch(text);
    if (line) expect((e as CodeError).line).toBe(line);
    return;
  }
  throw new Error(`deveria falhar: ${source}`);
};

describe('C básico', () => {
  it('contas como na máquina: divisão inteira, estouro, letras e precedência', () => {
    expect(c('printf("%d %d %d\\n", 7 / 2, -7 / 2, -7 % 3);')).toBe('3 -3 -1\n');
    expect(c('int x = 2147483647; x = x + 1; printf("%d", x);')).toBe('-2147483648');
    expect(c("char l = 'a' + 2; printf(\"%c %d\", l, l);")).toBe('c 99');
    expect(c('double m = (7 + 8) / 2.0; printf("%.2f %5d|%-4d|%03d", m, 42, 7, 5);')).toBe('7.50    42|7   |005');
    expect(c('int a = 5; int b = a++ + ++a; printf("%d %d %d", a, b, 1 + 2 * 3 == 7 && !0);')).toBe('7 12 1');
    expect(c('int x = 6; printf("%d %d %d %d", x & 3, x | 1, x << 2, x ^ 2);')).toBe('2 7 24 4');
    expect(c('int n = 3.9; printf("%d %d", n, (int) 2.7);')).toBe('3 2');
  });
  it('laços, switch, vetores, matriz e texto', () => {
    expect(c('for (int i = 0; i < 5; i++) { if (i == 1) continue; if (i == 4) break; printf("%d ", i); }')).toBe('0 2 3 ');
    expect(c('int i = 3; do { printf("%d", i--); } while (i > 0); while (1) { break; }')).toBe('321');
    expect(c('int v[] = {4, 8, 15}; int s = 0; for (int i = 0; i < sizeof(v) / sizeof(v[0]); i++) s += v[i]; printf("%d", s);')).toBe('27');
    expect(c('int m[2][3] = {{1, 2, 3}, {4, 5, 6}}; int z[4] = {0}; printf("%d %d", m[1][2], z[3]);')).toBe('6 0');
    expect(c('char s[] = "robo"; s[0] = toupper(s[0]); printf("%s %d", s, strlen(s));')).toBe('Robo 4');
    expect(c('switch (2) { case 1: printf("um"); case 2: printf("dois"); case 3: printf("tres"); break; default: printf("x"); }')).toBe('doistres');
    expect(c('int v[3] = {1, 1, 1}; int i = 0; v[i++] += 5; printf("%d %d %d", v[0], v[1], i);')).toBe('6 1 1');
  });
  it('funções, recursão, ponteiros e variável global', () => {
    const p = compile('int total = 0;\nvoid troca(int *a, int *b) { int t = *a; *a = *b; *b = t; total++; }\nint fat(int n) { return n <= 1 ? 1 : n * fat(n - 1); }\nint main() { int x = 1, y = 2; troca(&x, &y); int v[3] = {7, 8, 9}; int *q = v; q++; printf("%d%d %d %d %d", x, y, fat(5), total, *(q + 1)); }', 'c');
    expect(p.main()).toBe('21 120 1 9');
  });
  it('chamada pelos testes recebe vetor, devolve valor e o vetor mudado', () => {
    const p = compile('void dobra(int v[], int n) { for (int i = 0; i < n; i++) v[i] *= 2; }\nint conta(char *s) { int n = 0; for (int i = 0; s[i] != \'\\0\'; i++) if (s[i] == \'a\') n++; return n; }', 'c');
    expect(p.call('dobra', [[1, 2, 3], 3]).args[0]).toEqual([2, 4, 6]);
    expect(p.call('conta', ['banana']).value).toBe(3);
  });
  it('erros com a linha e em português', () => {
    fails('int main() {\n int x = 1\n return 0;\n}', 'c', /ponto e vírgula depois de "1"/, 2);
    fails('int main() {\n y = 1;\n}', 'c', /"y" não foi declarado/, 2);
    fails('int main() {\n int v[2] = {1, 2};\n\n return v[5];\n}', 'c', /fora do vetor: posição 5/, 4);
    fails('int main() { int x; printf("%d", x); }', 'c', /antes de receber um valor/);
    fails('int main() { int z = 0; return 1 / z; }', 'c', /Divisão por zero/);
    fails('int main() { while (1) { } }', 'c', /limite de passos/);
    fails('int f(int n) { return f(n); }\nint main() { return f(1); }', 'c', /vezes demais/);
    fails('int f() { }\nint main() { return f(); }', 'c', /terminou sem return/);
    fails('int main() { printf("%d", 2.5); }', 'c', /não combina com um valor double/);
    fails('int main() { if (1) { }', 'c', /fechar uma chave/);
    fails('int soma(int a) { return a; }', 'c', /Faltou a função main/);
    fails('int main() { soma(1); }', 'c', /função "soma" não existe/);
    fails('int main() { scanf("%d", 1); }', 'c', /não há teclado/);
  });
});

describe('Java básico', () => {
  it('texto, double, char e vetores', () => {
    expect(j('System.out.println("a" + 1 + 2); System.out.println(1 + 2 + "a"); System.out.println(3.0); System.out.println(7 / 2.0);')).toBe('a12\n3a\n3.0\n3.5\n');
    expect(j("char c = 'b'; c++; System.out.println(c); System.out.println(c + 1); System.out.println((char) (c + 1));")).toBe('c\n100\nd\n');
    expect(j('int[] v = {3, 1, 2}; Arrays.sort(v); int s = 0; for (int x : v) s += x; System.out.println(Arrays.toString(v) + s + v.length);')).toBe('[1, 2, 3]63\n');
    expect(j('int[][] m = new int[2][3]; m[1][2] = 5; System.out.println(m[1][2] + m[0].length);')).toBe('8\n');
    expect(j('String s = "Laboratorio"; System.out.println(s.length() + " " + s.charAt(0) + s.substring(1, 3) + " " + s.toUpperCase().contains("LAB") + " " + s.indexOf("b"));')).toBe('11 Lab true 2\n');
    expect(j('StringBuilder b = new StringBuilder(); for (int i = 0; i < 3; i++) b.append(i); System.out.println(b.reverse().toString());')).toBe('210\n');
    expect(j('System.out.printf("%.1f %s %d%n", Math.sqrt(16), "ok", Math.max(3, 9)); boolean b = 3 > 2 && !false; System.out.println(b);')).toBe('4.0 ok 9\ntrue\n');
    expect(j('long g = 3000000000L; System.out.println(g * 2); System.out.println(quad(4) + LIM);', 'static final int LIM = 10;\nstatic int quad(int x) { return x * x; }')).toBe('6000000000\n26\n');
  });
  it('erros que o Java de verdade também acusa', () => {
    const wrap = (b: string) => `class Main {\n public static void main(String[] args) {\n  ${b}\n }\n}`;
    fails(wrap('int x = 2.5;'), 'java', /\(int\)/, 3);
    fails(wrap('if (1) { }'), 'java', /precisa ser boolean/, 3);
    fails(wrap('String a = "x"; if (a == "x") { }'), 'java', /equals/);
    fails(wrap('int[] v = new int[2]; v[2] = 1;'), 'java', /ArrayIndexOutOfBounds/, 3);
    fails(wrap('int x = "a";'), 'java', /era esperado int e veio String/);
    fails(wrap('int x = 1; int x = 2;'), 'java', /já foi criada/);
    fails(wrap('System.out.println(1 / 0);'), 'java', /ArithmeticException/);
    fails(wrap('ArrayList<Integer> l;'), 'java', /./);
  });
});
