import type { Generator, Lang, Made, Rng } from './types.js';

const L4: Lang[] = ['python', 'javascript', 'c', 'java'];

/** Junta a certa com distratores diferentes dela e entre si; completa com vizinhos se faltar. */
export function around(right: number, near: number[], show: (n: number) => string = String): string[] {
  const seen = new Set([show(right)]);
  for (const n of [...near, right + 1, right - 1, right + 2, right + 10, right + 3, right + 5]) if (seen.size < 4 && Number.isFinite(n)) seen.add(show(n));
  return [...seen];
}
const br = (n: number) => String(Math.round(n * 1000) / 1000).replace('.', ',').replace('-', '−');
const bin = (n: number, size = 0) => n.toString(2).padStart(size, '0');
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/** O mesmo trecho nas quatro linguagens. */
const code = (lang: Lang, forms: Record<'python' | 'javascript' | 'c' | 'java', string>): Made['code'] => ({ lang, text: forms[lang as 'python'] });
const out = (lang: Lang, value: string, type = '%d') =>
  ({ python: `print(${value})`, javascript: `console.log(${value});`, c: `printf("${type}\\n", ${value});`, java: `System.out.println(${value});`, sql: '' })[lang];
const list = (r: Rng, size: number, min = 1, max = 20) => Array.from({ length: size }, () => r.int(min, max));
const distinct = (r: Rng, size: number, min: number, max: number) => r.shuffle(Array.from({ length: max - min + 1 }, (_, i) => i + min)).slice(0, size);

const ASK = 'O que este código mostra na tela?';

export const GENERATORS: Generator[] = [
  // Algoritmos -------------------------------------------------------------------
  {
    id: 'soma-laco', subject: 'algoritmos', topic: 'Repetição', level: 1, langs: L4,
    make: (r, l) => {
      const [a, b] = [r.int(1, 4), r.int(5, 9)];
      const right = ((a + b) * (b - a + 1)) / 2;
      return {
        ask: ASK,
        code: code(l, {
          python: `s = 0\nfor i in range(${a}, ${b + 1}):\n    s += i\n${out(l, 's')}`,
          javascript: `let s = 0;\nfor (let i = ${a}; i <= ${b}; i++) {\n  s += i;\n}\n${out(l, 's')}`,
          c: `int s = 0;\nfor (int i = ${a}; i <= ${b}; i++) {\n    s += i;\n}\n${out(l, 's')}`,
          java: `int s = 0;\nfor (int i = ${a}; i <= ${b}; i++) {\n    s += i;\n}\n${out(l, 's')}`,
        }),
        options: around(right, [right - b, right - a, b]),
        why: `O laço soma de ${a} até ${b}: ${Array.from({ length: b - a + 1 }, (_, i) => a + i).join(' + ')} = ${right}.`,
      };
    },
  },
  {
    id: 'conta-pares', subject: 'algoritmos', topic: 'Decisão', level: 1, langs: L4,
    make: (r, l) => {
      const v = list(r, 6);
      const k = r.pick([2, 3]);
      const right = v.filter((x) => x % k === 0).length;
      return {
        ask: ASK,
        code: code(l, {
          python: `v = [${v.join(', ')}]\nn = 0\nfor x in v:\n    if x % ${k} == 0:\n        n += 1\n${out(l, 'n')}`,
          javascript: `const v = [${v.join(', ')}];\nlet n = 0;\nfor (const x of v) {\n  if (x % ${k} === 0) n++;\n}\n${out(l, 'n')}`,
          c: `int v[] = {${v.join(', ')}};\nint n = 0;\nfor (int i = 0; i < 6; i++) {\n    if (v[i] % ${k} == 0) n++;\n}\n${out(l, 'n')}`,
          java: `int[] v = {${v.join(', ')}};\nint n = 0;\nfor (int x : v) {\n    if (x % ${k} == 0) n++;\n}\n${out(l, 'n')}`,
        }),
        options: around(right, [6 - right, right + 1, right - 1].filter((n) => n >= 0)),
        why: `Conta os múltiplos de ${k}: ${v.filter((x) => x % k === 0).join(', ') || 'nenhum'}. Total ${right}.`,
      };
    },
  },
  {
    id: 'divisao-resto', subject: 'algoritmos', topic: 'Operadores', level: 1, langs: L4,
    make: (r, l) => {
      const [a, b] = [r.int(17, 99), r.int(3, 9)];
      const right = Math.floor(a / b) + (a % b);
      return {
        ask: ASK,
        code: code(l, {
          python: `a = ${a}\nb = ${b}\nprint(a // b + a % b)`,
          javascript: `const a = ${a};\nconst b = ${b};\nconsole.log(Math.floor(a / b) + (a % b));`,
          c: `int a = ${a}, b = ${b};\nprintf("%d\\n", a / b + a % b);`,
          java: `int a = ${a}, b = ${b};\nSystem.out.println(a / b + a % b);`,
        }),
        options: around(right, [Math.floor(a / b), a % b, right + b]),
        why: `${a} dividido por ${b} dá ${Math.floor(a / b)} e sobram ${a % b}. A soma é ${right}.`,
      };
    },
  },
  {
    id: 'recursao', subject: 'algoritmos', topic: 'Recursão', level: 2, langs: L4,
    make: (r, l) => {
      const [n, k] = [r.int(4, 8), r.int(2, 4)];
      let right = 1;
      for (let i = 1; i <= n; i++) right += i % 2 ? k : i;
      return {
        ask: ASK,
        code: code(l, {
          python: `def f(n):\n    if n == 0:\n        return 1\n    if n % 2 == 1:\n        return f(n - 1) + ${k}\n    return f(n - 1) + n\n\nprint(f(${n}))`,
          javascript: `function f(n) {\n  if (n === 0) return 1;\n  if (n % 2 === 1) return f(n - 1) + ${k};\n  return f(n - 1) + n;\n}\nconsole.log(f(${n}));`,
          c: `int f(int n) {\n    if (n == 0) return 1;\n    if (n % 2 == 1) return f(n - 1) + ${k};\n    return f(n - 1) + n;\n}\n// no main:\nprintf("%d\\n", f(${n}));`,
          java: `static int f(int n) {\n    if (n == 0) return 1;\n    if (n % 2 == 1) return f(n - 1) + ${k};\n    return f(n - 1) + n;\n}\n// no main:\nSystem.out.println(f(${n}));`,
        }),
        options: around(right, [right - 1, right + k, right - n]),
        why: `Começa em 1 no caso base. Cada ímpar soma ${k} e cada par soma ele mesmo, até ${n}. Total ${right}.`,
      };
    },
  },
  {
    id: 'troca-ordem', subject: 'algoritmos', topic: 'Ordenação', level: 3,
    make: (r) => {
      const v = distinct(r, 6, 1, 30);
      const a = [...v];
      let swaps = 0;
      for (let i = 0; i < 5; i++) if (a[i] > a[i + 1]) { [a[i], a[i + 1]] = [a[i + 1], a[i]]; swaps++; }
      const s = (x: number[]) => x.join(', ');
      const sel = [...v];
      const at = sel.indexOf(Math.min(...sel));
      [sel[0], sel[at]] = [sel[at], sel[0]];
      const ins = [...v.slice(0, 2).sort((x, y) => x - y), ...v.slice(2)];
      const options = [...new Set([s(a), s(sel), s(ins), s([...v].sort((x, y) => x - y)), s([...v].reverse()), s([...v.slice(1), v[0]]), ...[1, 2, 3].map(() => s(r.shuffle(v)))])].slice(0, 4);
      return { ask: `Como fica o vetor ${s(v)} depois da primeira passada completa do bubble sort, em ordem crescente?`, options, why: `Compara vizinhos da esquerda para a direita e faz ${swaps} ${swaps === 1 ? 'troca' : 'trocas'}. O maior (${Math.max(...v)}) termina no fim.` };
    },
  },
  // Estruturas ---------------------------------------------------------------------
  {
    id: 'pilha-fila', subject: 'estruturas', topic: 'Pilha e fila', level: 1,
    make: (r) => {
      const v = distinct(r, 4, 1, 20);
      const stack = r.int(0, 1) === 1;
      const next = r.int(21, 40);
      const [ins, rem] = stack ? ['empilhar', 'desempilhar'] : ['enfileirar', 'desenfileirar'];
      return { ask: `Em uma ${stack ? 'pilha' : 'fila'} vazia, faz-se: ${v.map((x) => `${ins} ${x}`).join(', ')}, ${rem}, ${stack ? rem : `${ins} ${next}`}. Que valor sai na próxima vez que se ${stack ? 'desempilha' : 'desenfileira'}?`, options: around(v[1], [...v, next]), why: stack ? `Saem ${v[3]} e ${v[2]}. No topo fica ${v[1]}.` : `Sai ${v[0]}, o primeiro a entrar. O próximo é ${v[1]}.` };
    },
  },
  {
    id: 'bst-percurso', subject: 'estruturas', topic: 'Árvores', level: 2,
    make: (r) => {
      const v = distinct(r, 6, 1, 60);
      interface N { k: number; l?: N; r?: N }
      const root: N = { k: v[0] };
      for (const k of v.slice(1)) { let n = root; for (;;) { const side = k < n.k ? 'l' : 'r'; if (!n[side]) { n[side] = { k }; break; } n = n[side]; } }
      const walk = (n: N | undefined, o: string): number[] => (n ? (o === 'pre' ? [n.k, ...walk(n.l, o), ...walk(n.r, o)] : o === 'in' ? [...walk(n.l, o), n.k, ...walk(n.r, o)] : [...walk(n.l, o), ...walk(n.r, o), n.k]) : []);
      const names = { pre: 'pré-ordem', in: 'em ordem', pos: 'pós-ordem' };
      const o = r.pick(['pre', 'in', 'pos'] as const);
      const s = (x: number[]) => x.join(', ');
      const all = [o, ...(['pre', 'in', 'pos'] as const).filter((x) => x !== o)].map((x) => s(walk(root, x)));
      const options = [...new Set([...all, s(v), s([...v].sort((a, b) => b - a)), s([...v].reverse()), ...[1, 2, 3].map(() => s(r.shuffle(v)))])].slice(0, 4);
      return { ask: `As chaves ${s(v)} são inseridas nessa ordem em uma árvore binária de busca vazia. Qual é o percurso ${o === 'in' ? '' : 'em '}${names[o]}?`, options, why: { pre: 'Pré-ordem: raiz, esquerda, direita.', in: 'Em ordem: esquerda, raiz, direita, o que dá as chaves ordenadas.', pos: 'Pós-ordem: esquerda, direita, raiz.' }[o] };
    },
  },
  {
    id: 'hash-posicao', subject: 'estruturas', topic: 'Hash', level: 2,
    make: (r) => {
      const m = r.pick([7, 11, 13]);
      const first = r.int(20, 90);
      const k = first + m * r.int(1, 3);
      const pos = first % m;
      const right = (pos + 1) % m;
      return { ask: `Uma tabela hash com ${m} posições usa h(k) = k mod ${m} e sondagem linear. Ela já tem a chave ${first}. Em que posição entra a chave ${k}?`, options: around(right, [pos, (pos + 2) % m, k % 10, (pos + 3) % m]), why: `${k} mod ${m} = ${pos}, que está ocupada pelo ${first}. A sondagem vai para a próxima: ${right}.` };
    },
  },
  {
    id: 'heap-pai', subject: 'estruturas', topic: 'Heap', level: 3,
    make: (r) => {
      const i = r.int(5, 40);
      const right = Math.floor((i - 1) / 2);
      return { ask: `Um heap binário está em um vetor que começa no índice 0. Qual é o índice do pai do nó que está no índice ${i}?`, options: around(right, [Math.floor(i / 2), 2 * i + 1, i - 1, right + 1]), why: `Pai de i é a parte inteira de (i − 1) ÷ 2 = (${i} − 1) ÷ 2, que dá ${right}.` };
    },
  },
  // Complexidade --------------------------------------------------------------------
  {
    id: 'custo-lacos', subject: 'complexidade', topic: 'Laços', level: 2, langs: L4,
    make: (r, l) => {
      const kinds = [
        { o: 'O(n)', py: 'for i in range(n):\n    x += 1', c: 'for (int i = 0; i < n; i++) x++;', why: 'Um laço de n voltas.' },
        { o: 'O(n²)', py: 'for i in range(n):\n    for j in range(i):\n        x += 1', c: 'for (int i = 0; i < n; i++)\n    for (int j = 0; j < i; j++) x++;', why: 'São 0 + 1 + … + (n − 1) = n(n − 1)/2 voltas, da ordem de n².' },
        { o: 'O(log n)', py: 'i = n\nwhile i > 1:\n    i = i // 2\n    x += 1', c: 'for (int i = 1; i < n; i = i * 2) x++;', why: 'O contador dobra ou cai pela metade a cada volta, então são log n voltas.' },
        { o: 'O(n log n)', py: 'for i in range(n):\n    j = 1\n    while j < n:\n        j = j * 2\n        x += 1', c: 'for (int i = 0; i < n; i++)\n    for (int j = 1; j < n; j = j * 2) x++;', why: 'O laço de dentro dá log n voltas e se repete n vezes.' },
        { o: 'O(1)', py: 'for i in range(100):\n    x += 1', c: 'for (int i = 0; i < 100; i++) x++;', why: 'Sempre 100 voltas, qualquer que seja n.' },
        { o: 'O(n³)', py: 'for i in range(n):\n    for j in range(n):\n        for k in range(n):\n            x += 1', c: 'for (int i = 0; i < n; i++)\n    for (int j = 0; j < n; j++)\n        for (int k = 0; k < n; k++) x++;', why: 'Três laços de n voltas, um dentro do outro.' },
      ];
      const k = r.pick(kinds);
      const js = k.c.replaceAll('int ', 'let ');
      return { ask: 'Qual é a ordem de complexidade deste trecho em função de n?', code: { lang: l, text: l === 'python' ? `x = 0\n${k.py}` : `${l === 'javascript' ? 'let' : 'int'} x = 0;\n${l === 'javascript' ? js : k.c}` }, options: [k.o, ...r.shuffle(kinds.filter((x) => x.o !== k.o)).slice(0, 3).map((x) => x.o)], why: k.why };
    },
  },
  {
    id: 'escala-tempo', subject: 'complexidade', topic: 'Ordem de crescimento', level: 2,
    make: (r) => {
      const [name, p] = r.pick([['O(n)', 1], ['O(n²)', 2], ['O(n³)', 3]] as const);
      const [t, k] = [r.int(2, 6), r.pick([2, 3, 10])];
      const right = t * k ** p;
      return { ask: `Um algoritmo ${name} leva ${t} segundos para n itens. Quanto deve levar, aproximadamente, para ${k}n itens?`, options: around(right, [t * k, t * k ** 2, t * k ** 3, t + k, t * k * p].filter((x) => x !== right), (n) => `${n} s`), why: `O tempo cresce ${k}${p > 1 ? ` elevado a ${p} = ${k ** p}` : ''} vezes: ${t} × ${k ** p} = ${right} s.` };
    },
  },
  {
    id: 'busca-binaria', subject: 'complexidade', topic: 'Busca', level: 1,
    make: (r) => {
      const p = r.int(5, 16);
      return { ask: `Um vetor ordenado tem ${(2 ** p).toLocaleString('pt-BR')} itens. Quantas divisões ao meio a busca binária faz, no máximo, até sobrar um item?`, options: around(p, [2 ** (p - 1), p * 2, p + 5, p - 2]), why: `2 elevado a ${p} é ${(2 ** p).toLocaleString('pt-BR')}, então são ${p} divisões.` };
    },
  },
  // Grafos --------------------------------------------------------------------------
  {
    id: 'grafo-completo', subject: 'grafos', topic: 'Conceitos', level: 1,
    make: (r) => {
      const n = r.int(4, 15);
      const right = (n * (n - 1)) / 2;
      return { ask: `Quantas arestas tem um grafo completo não dirigido com ${n} vértices?`, options: around(right, [n * (n - 1), n * n, n - 1, (n * (n + 1)) / 2]), why: `Cada par de vértices tem uma aresta: ${n} × ${n - 1} ÷ 2 = ${right}.` };
    },
  },
  {
    id: 'menor-caminho', subject: 'grafos', topic: 'Caminhos', level: 2,
    make: (r) => {
      const w = { AB: r.int(1, 9), AC: r.int(1, 9), BC: r.int(1, 5), BD: r.int(3, 12), CD: r.int(3, 12) };
      const paths: [string, number][] = [['A–B–D', w.AB + w.BD], ['A–C–D', w.AC + w.CD], ['A–B–C–D', w.AB + w.BC + w.CD], ['A–C–B–D', w.AC + w.BC + w.BD]];
      const [path, right] = paths.reduce((a, b) => (b[1] < a[1] ? b : a));
      return { ask: `Um grafo não dirigido tem as arestas A–B (${w.AB}), A–C (${w.AC}), B–C (${w.BC}), B–D (${w.BD}) e C–D (${w.CD}). Qual é o custo do menor caminho de A até D?`, options: around(right, paths.map((p) => p[1])), why: `Os caminhos custam ${paths.map((p) => `${p[0]} = ${p[1]}`).join(', ')}. O menor é ${path}.` };
    },
  },
  {
    id: 'soma-graus', subject: 'grafos', topic: 'Conceitos', level: 2,
    make: (r) => {
      const g = [r.int(1, 4), r.int(1, 4), r.int(2, 4), r.int(2, 4), r.int(1, 4)];
      if (g.reduce((a, b) => a + b) % 2) g[4]++;
      const sum = g.reduce((a, b) => a + b);
      return { ask: `Um grafo não dirigido tem 5 vértices com graus ${g.join(', ')}. Quantas arestas ele tem?`, options: around(sum / 2, [sum, sum / 2 + 1, sum / 2 - 1, 5]), why: `A soma dos graus é ${sum}, o dobro do número de arestas. ${sum} ÷ 2 = ${sum / 2}.` };
    },
  },
  // Paradigmas e POO ------------------------------------------------------------------
  {
    id: 'map-filter', subject: 'paradigmas', topic: 'Funcional', level: 2, langs: ['python', 'javascript', 'java'],
    make: (r, l) => {
      const v = list(r, 5, 1, 9);
      const [k, m] = [r.int(3, 6), r.int(2, 3)];
      const kept = v.filter((x) => x > k);
      const right = kept.reduce((s, x) => s + x * m, 0);
      return {
        ask: ASK,
        code: { lang: l, text: { python: `v = [${v.join(', ')}]\nprint(sum(x * ${m} for x in v if x > ${k}))`, javascript: `const v = [${v.join(', ')}];\nconst s = v\n  .filter((x) => x > ${k})\n  .map((x) => x * ${m})\n  .reduce((a, b) => a + b, 0);\nconsole.log(s);`, java: `int s = IntStream.of(${v.join(', ')})\n    .filter(x -> x > ${k})\n    .map(x -> x * ${m})\n    .sum();\nSystem.out.println(s);`, c: '', sql: '' }[l] },
        options: around(right, [v.reduce((s, x) => s + x * m, 0), kept.reduce((s, x) => s + x, 0), kept.length]),
        why: `Passam no filtro: ${kept.join(', ') || 'nenhum'}. Multiplicados por ${m} e somados dão ${right}.`,
      };
    },
  },
  {
    id: 'closure', subject: 'paradigmas', topic: 'Funcional', level: 3, langs: ['python', 'javascript'],
    make: (r, l) => {
      const [a, b, c] = [r.int(2, 6), r.int(1, 9), r.int(1, 9)];
      const right = a + b + a + b + c;
      return {
        ask: ASK,
        code: { lang: l, text: l === 'python' ? `def somador(t):\n    def soma(x):\n        nonlocal t\n        t += x\n        return t\n    return soma\n\nf = somador(${a})\nprint(f(${b}) + f(${c}))` : `function somador(t) {\n  return (x) => (t += x);\n}\nconst f = somador(${a});\nconsole.log(f(${b}) + f(${c}));` },
        options: around(right, [a + b + a + c, a + b + c, b + c]),
        why: `A função lembra o total: a primeira chamada devolve ${a + b}, e a segunda ${a + b + c}. A soma é ${right}.`,
      };
    },
  },
  {
    id: 'polimorfismo', subject: 'poo', topic: 'Polimorfismo', level: 2, langs: ['python', 'java', 'javascript'],
    make: (r, l) => {
      const [a, b, x] = [r.int(2, 5), r.int(6, 9), r.int(2, 6)];
      const right = b * x + a;
      return {
        ask: ASK,
        code: { lang: l, text: { python: `class Robo:\n    def forca(self, x):\n        return x * ${a}\n    def total(self, x):\n        return self.forca(x) + ${a}\n\nclass Trator(Robo):\n    def forca(self, x):\n        return x * ${b}\n\nr = Trator()\nprint(r.total(${x}))`, javascript: `class Robo {\n  forca(x) { return x * ${a}; }\n  total(x) { return this.forca(x) + ${a}; }\n}\nclass Trator extends Robo {\n  forca(x) { return x * ${b}; }\n}\nconst r = new Trator();\nconsole.log(r.total(${x}));`, java: `class Robo {\n    int forca(int x) { return x * ${a}; }\n    int total(int x) { return forca(x) + ${a}; }\n}\nclass Trator extends Robo {\n    int forca(int x) { return x * ${b}; }\n}\n// no main:\nRobo r = new Trator();\nSystem.out.println(r.total(${x}));`, c: '', sql: '' }[l] },
        options: around(right, [a * x + a, b * x, b * x + b]),
        why: `total vem de Robo, mas chama a forca de Trator, que é o tipo real do objeto: ${x} × ${b} + ${a} = ${right}.`,
      };
    },
  },
  {
    id: 'objetos', subject: 'poo', topic: 'Classes', level: 1, langs: ['python', 'java', 'javascript'],
    make: (r, l) => {
      const [a, b, c] = [r.int(10, 30), r.int(10, 30), r.int(1, 9)];
      const right = a + c + b;
      return {
        ask: ASK,
        code: { lang: l, text: { python: `class Conta:\n    def __init__(self, saldo):\n        self.saldo = saldo\n\nx = Conta(${a})\ny = Conta(${b})\nx.saldo += ${c}\nprint(x.saldo + y.saldo)`, javascript: `class Conta {\n  constructor(saldo) { this.saldo = saldo; }\n}\nconst x = new Conta(${a});\nconst y = new Conta(${b});\nx.saldo += ${c};\nconsole.log(x.saldo + y.saldo);`, java: `class Conta {\n    int saldo;\n    Conta(int saldo) { this.saldo = saldo; }\n}\n// no main:\nConta x = new Conta(${a});\nConta y = new Conta(${b});\nx.saldo += ${c};\nSystem.out.println(x.saldo + y.saldo);`, c: '', sql: '' }[l] },
        options: around(right, [a + b, a + b + 2 * c, a + c]),
        why: `Cada objeto tem o próprio saldo. x fica com ${a + c}, y continua com ${b}.`,
      };
    },
  },
  // Matemática ------------------------------------------------------------------------
  {
    id: 'combinacao', subject: 'discreta', topic: 'Contagem', level: 2,
    make: (r) => {
      const [n, k] = [r.int(5, 10), r.int(2, 3)];
      const arr = k === 2 ? n * (n - 1) : n * (n - 1) * (n - 2);
      const f = k === 2 ? 2 : 6;
      const order = r.int(0, 1) === 1;
      const right = order ? arr : arr / f;
      return { ask: order ? `De ${n} equipes, de quantas formas se pode formar o pódio com ${k === 2 ? 'campeã e vice' : 'ouro, prata e bronze'}?` : `De ${n} alunos, de quantas formas se pode escolher uma comissão de ${k}, sem cargos?`, options: around(right, [order ? arr / f : arr, n ** k, n * k]), why: order ? `A ordem importa: ${k === 2 ? `${n} × ${n - 1}` : `${n} × ${n - 1} × ${n - 2}`} = ${right}.` : `A ordem não importa: ${arr} ÷ ${f} = ${right}.` };
    },
  },
  {
    id: 'mdc', subject: 'discreta', topic: 'Aritmética', level: 1,
    make: (r) => {
      const [g, a, b] = [r.int(2, 12), r.int(2, 9), r.int(2, 9)];
      const [x, y] = [g * a, g * b + (a === b ? g : 0)];
      const right = gcd(x, y);
      return { ask: `Qual é o maior divisor comum de ${x} e ${y}?`, options: around(right, [(x * y) / right, Math.min(x, y), right * 2, right > 2 ? 1 : 4]), why: `Pelo algoritmo de Euclides, com restos sucessivos, chega-se a ${right}.` };
    },
  },
  {
    id: 'modular', subject: 'discreta', topic: 'Aritmética modular', level: 3,
    make: (r) => {
      const [a, n, m] = [r.int(2, 9), r.int(3, 6), r.pick([5, 7, 11])];
      let right = 1;
      for (let i = 0; i < n; i++) right = (right * a) % m;
      return { ask: `Qual é o resto de ${a} elevado a ${n} na divisão por ${m}?`, options: around(right, distinctNumbers(r, m).filter((x) => x !== right)), why: `Multiplicando e tirando o resto a cada passo, o valor final é ${right}. A potência inteira é ${a ** n}.` };
    },
  },
  {
    id: 'derivada', subject: 'calculo', topic: 'Derivadas', level: 1,
    make: (r) => {
      const [a, n, b, x] = [r.int(2, 6), r.int(2, 3), r.int(1, 9), r.int(1, 3)];
      const right = a * n * x ** (n - 1) + b;
      return { ask: `Se f(x) = ${a}x${n === 2 ? '²' : '³'} + ${b}x, quanto vale f′(${x})?`, options: around(right, [a * x ** n + b * x, right - b, a * x ** (n - 1) + b]), why: `f′(x) = ${a * n}x${n === 3 ? '²' : ''} + ${b}. Em ${x}: ${right}.` };
    },
  },
  {
    id: 'integral', subject: 'calculo', topic: 'Integrais', level: 2,
    make: (r) => {
      const [a, b, t] = [r.int(1, 5) * 2, r.int(1, 6), r.int(2, 4)];
      const right = (a / 2) * t * t + b * t;
      return { ask: `Qual é o valor da integral de ${a}x + ${b}, de 0 até ${t}?`, options: around(right, [a * t + b, a * t * t + b * t, right - b * t, right + b]), why: `A primitiva é ${a / 2}x² + ${b}x. Em ${t} vale ${right}, e em 0 vale 0.` };
    },
  },
  {
    id: 'minimo', subject: 'calculo', topic: 'Máximos e mínimos', level: 3,
    make: (r) => {
      const [p, c] = [r.int(1, 9), r.int(1, 20)];
      return { ask: `Em qual x a função f(x) = x² − ${2 * p}x + ${c} tem o menor valor?`, options: around(p, [2 * p, -p, c]), why: `f′(x) = 2x − ${2 * p} é zero em x = ${p}, e a parábola abre para cima.` };
    },
  },
  {
    id: 'determinante', subject: 'algebra', topic: 'Determinantes', level: 1,
    make: (r) => {
      const [a, b, c, d] = list(r, 4, 1, 9);
      const right = a * d - b * c;
      return { ask: `Qual é o determinante da matriz [[${a}, ${b}], [${c}, ${d}]]?`, options: around(right, [a * d + b * c, a * b - c * d, -right], br), why: `${a} × ${d} − ${b} × ${c} = ${br(right)}.` };
    },
  },
  {
    id: 'escalar', subject: 'algebra', topic: 'Vetores', level: 1,
    make: (r) => {
      const [a, b, c, d, e, f] = list(r, 6, -4, 6);
      const right = a * d + b * e + c * f;
      return { ask: `Qual é o produto escalar de (${[a, b, c].map(br).join('; ')}) e (${[d, e, f].map(br).join('; ')})?`, options: around(right, [a + b + c + d + e + f, a * d + b * e - c * f, -right], br), why: `Multiplica posição por posição e soma: ${br(a * d)} + (${br(b * e)}) + (${br(c * f)}) = ${br(right)}.` };
    },
  },
  {
    id: 'produto-matriz', subject: 'algebra', topic: 'Matrizes', level: 2,
    make: (r) => {
      const [a, b, c, d, x, y] = list(r, 6, 1, 6);
      const s = (p: number, q: number) => `(${p}, ${q})`;
      const right = s(a * x + b * y, c * x + d * y);
      const options = [...new Set([right, s(a * x + c * y, b * x + d * y), s(a * x, d * y), s(c * x + d * y, a * x + b * y), s(a * x + b * y + 1, c * x + d * y), s(a * x + b * y, c * x + d * y + 2)])].slice(0, 4);
      return { ask: `Qual é o resultado da matriz [[${a}, ${b}], [${c}, ${d}]] vezes o vetor (${x}, ${y})?`, options, why: `Linha vezes vetor: ${a}×${x} + ${b}×${y} e ${c}×${x} + ${d}×${y}.` };
    },
  },
  {
    id: 'media', subject: 'estatistica', topic: 'Medidas', level: 1,
    make: (r) => {
      const v = list(r, 4, 2, 20);
      const rest = v.reduce((a, b) => a + b) % 5;
      v.push(r.int(1, 3) * 5 - rest + 5);
      const sorted = [...v].sort((a, b) => a - b);
      const mean = v.reduce((a, b) => a + b) / 5;
      const isMean = r.int(0, 1) === 1;
      const right = isMean ? mean : sorted[2];
      return { ask: `Qual é a ${isMean ? 'média' : 'mediana'} de ${v.join(', ')}?`, options: around(right, [isMean ? sorted[2] : mean, v[2], sorted[4]]), why: isMean ? `A soma é ${mean * 5}, dividida por 5 dá ${mean}.` : `Em ordem: ${sorted.join(', ')}. O do meio é ${sorted[2]}.` };
    },
  },
  {
    id: 'urna', subject: 'estatistica', topic: 'Probabilidade', level: 2,
    make: (r) => {
      const [a, b] = [r.int(2, 6), r.int(2, 6)];
      const n = a + b;
      const frac = (p: number, q: number) => `${p / gcd(p, q)}/${q / gcd(p, q)}`;
      const right = frac(a * (a - 1), n * (n - 1));
      const options = [...new Set([right, frac(a * a, n * n), frac(a, n), frac(a * b, n * (n - 1)), frac(1, n), frac(a - 1, n + 1), frac(1, n + 1)])].slice(0, 4);
      return { ask: `Uma caixa tem ${a} LEDs vermelhos e ${b} verdes. Tirando dois sem devolver, qual é a chance de os dois serem vermelhos?`, options, why: `${a}/${n} na primeira e ${a - 1}/${n - 1} na segunda. O produto é ${right}.` };
    },
  },
  {
    id: 'esperado', subject: 'estatistica', topic: 'Valor esperado', level: 3,
    make: (r) => {
      const [p, win, lose] = [r.pick([10, 20, 25, 40]), r.int(2, 9) * 10, r.int(1, 4) * 5];
      const right = (p * win - (100 - p) * lose) / 100;
      return { ask: `Em um jogo, você ganha R$ ${win} com chance de ${p}% e perde R$ ${lose} no resto das vezes. Qual é o resultado médio por rodada?`, options: around(right, [(p * win) / 100, win - lose, -right, right + 2.5], (n) => `R$ ${br(n)}`), why: `${p}% de ${win} menos ${100 - p}% de ${lose}: ${br((p * win) / 100)} − ${br(((100 - p) * lose) / 100)} = ${br(right)}.` };
    },
  },
  // Hardware e sistemas -----------------------------------------------------------------
  {
    id: 'binario', subject: 'digitais', topic: 'Bases', level: 1,
    make: (r) => {
      const n = r.int(18, 250);
      const to = r.pick(['bin', 'dec', 'hex'] as const);
      if (to === 'dec') return { ask: `Quanto vale o binário ${bin(n)} em decimal?`, options: around(n, [n + 2, n - 4, n + 8, n * 2]), why: `Somando as potências de 2 dos bits 1: ${[...bin(n)].reverse().flatMap((b, i) => (b === '1' ? [2 ** i] : [])).reverse().join(' + ')} = ${n}.` };
      if (to === 'hex') return { ask: `Como se escreve o decimal ${n} em hexadecimal?`, options: around(n, [n + 16, n - 1, n + 1], (x) => x.toString(16).toUpperCase()), why: `${n} ÷ 16 = ${n >> 4}, resto ${n & 15}. Em hexadecimal: ${n.toString(16).toUpperCase()}.` };
      return { ask: `Como se escreve o decimal ${n} em binário?`, options: around(n, [n + 1, n ^ 4, n ^ 8], (x) => bin(x)), why: `Divida por 2 sem parar e leia os restos de trás para frente: ${bin(n)}.` };
    },
  },
  {
    id: 'complemento', subject: 'digitais', topic: 'Aritmética', level: 2,
    make: (r) => {
      const n = r.int(1, 127);
      return { ask: `Em complemento de dois com 8 bits, como se representa −${n}?`, options: around(256 - n, [255 - n, 128 + n, n], (x) => bin(x & 255, 8)), why: `${n} é ${bin(n, 8)}. Inverte os bits (${bin(255 - n, 8)}) e soma 1: ${bin(256 - n, 8)}.` };
    },
  },
  {
    id: 'expressao-logica', subject: 'digitais', topic: 'Álgebra booleana', level: 2,
    make: (r) => {
      const forms: [string, (a: number, b: number, c: number) => number][] = [['A·B + C', (a, b, c) => (a & b) | c], ['(A + B)·C', (a, b, c) => (a | b) & c], ['A ⊕ B ⊕ C', (a, b, c) => a ^ b ^ c], ['A′·B + C', (a, b, c) => ((a ^ 1) & b) | c], ['(A·B)′ + C', (a, b, c) => ((a & b) ^ 1) | c], ['(A + B)′ + A·C', (a, b, c) => ((a | b) ^ 1) | (a & c)]];
      const [text, f] = r.pick(forms);
      let right = 0;
      for (let i = 0; i < 8; i++) right += f(i >> 2, (i >> 1) & 1, i & 1);
      return { ask: `Em quantas das 8 linhas da tabela verdade a expressão ${text} vale 1?`, options: around(right, [8 - right, right + 1, right - 1, right + 2]), why: `Testando as 8 combinações de A, B e C, o resultado é 1 em ${right}.` };
    },
  },
  {
    id: 'cache-medio', subject: 'arquitetura', topic: 'Cache', level: 2,
    make: (r) => {
      const [h, m, p] = [r.int(1, 5), r.pick([50, 100, 200]), r.pick([2, 4, 5, 10])];
      const right = h + (m * p) / 100;
      return { ask: `A cache responde em ${h} ns, a taxa de falha é ${p}% e cada falha custa mais ${m} ns. Qual é o tempo médio de acesso?`, options: around(right, [(h + m) / 2, h + m, (m * p) / 100, right + h], (n) => `${br(n)} ns`), why: `${h} + ${p}% de ${m} = ${br(right)} ns.` };
    },
  },
  {
    id: 'enderecos', subject: 'arquitetura', topic: 'Memória', level: 1,
    make: (r) => {
      const b = r.pick([10, 12, 16, 20, 24, 30, 32]);
      const show = (n: number) => { const u = ['bytes', 'KB', 'MB', 'GB', 'TB']; const i = Math.floor(n / 10); return `${2 ** (n % 10)} ${u[i]}`; };
      return { ask: `Com ${b} linhas de endereço e um byte por endereço, quanta memória se alcança? (1 KB = 1024 bytes)`, options: around(b, [b - 1, b + 1, b + 2, b - 2], show), why: `2 elevado a ${b} bytes = ${show(b)}.` };
    },
  },
  {
    id: 'amdahl', subject: 'arquitetura', topic: 'Desempenho', level: 3,
    make: (r) => {
      const [p, n] = r.pick([[50, 2], [50, 5], [80, 4], [80, 2], [75, 3], [90, 9], [60, 3], [60, 6]] as const);
      const right = 100 / (100 - p + p / n);
      return { ask: `${p}% de um programa pode ser dividido entre ${n} núcleos. Pela lei de Amdahl, de quanto é o ganho?`, options: around(right, [n, 100 / (100 - p), (p * n) / 100, right + 0.5], (x) => `${String(Math.round(x * 100) / 100).replace('.', ',')}×`), why: `1 ÷ (${br((100 - p) / 100)} + ${br(p / 100)} ÷ ${n}) ≈ ${String(Math.round(right * 100) / 100).replace('.', ',')}.` };
    },
  },
  {
    id: 'fcfs', subject: 'so', topic: 'Escalonamento', level: 2,
    make: (r) => {
      const v = [r.int(2, 9) * 3, r.int(1, 8), r.int(1, 8)];
      const sjf = r.int(0, 1) === 1;
      const wait = (x: number[]) => (2 * x[0] + x[1]) / 3;
      const s = [...v].sort((a, b) => a - b);
      const right = wait(sjf ? s : v);
      const show = (n: number) => `${String(Math.round(n * 100) / 100).replace('.', ',')} ms`;
      return { ask: `Três processos chegam juntos, na ordem P1, P2 e P3, com ${v.join(', ')} ms de execução. Com ${sjf ? 'SJF (o mais curto primeiro)' : 'FCFS (ordem de chegada)'}, qual é a espera média?`, options: around(right, [wait(sjf ? v : s), (v[0] + v[1] + v[2]) / 3, right + 1, right + 2], show), why: `Ordem ${(sjf ? s : v).join(', ')}: esperas 0, ${(sjf ? s : v)[0]} e ${(sjf ? s : v)[0] + (sjf ? s : v)[1]}. A média é ${show(right)}.` };
    },
  },
  {
    id: 'paginas', subject: 'so', topic: 'Memória', level: 3,
    make: (r) => {
      const refs = list(r, 9, 1, 5);
      const run = (lru: boolean) => { const m: number[] = []; let f = 0; for (const p of refs) { const at = m.indexOf(p); if (at >= 0) { if (lru) { m.splice(at, 1); m.push(p); } continue; } f++; if (m.length === 3) m.shift(); m.push(p); } return f; };
      const lru = r.int(0, 1) === 1;
      const right = run(lru);
      return { ask: `Com 3 quadros vazios e substituição ${lru ? 'LRU' : 'FIFO'}, quantas faltas de página gera a sequência ${refs.join(', ')}?`, options: around(right, [run(!lru), right - 1, right + 1, new Set(refs).size]), why: `Cada página fora dos 3 quadros conta uma falta. ${lru ? 'LRU tira a usada há mais tempo' : 'FIFO tira a que entrou primeiro'}. Total ${right}.` };
    },
  },
  {
    id: 'permissao', subject: 'so', topic: 'Arquivos', level: 1,
    make: (r) => {
      const d = [r.int(6, 7), r.int(0, 7), r.int(0, 7)];
      const rwx = (n: number) => `${n & 4 ? 'r' : '-'}${n & 2 ? 'w' : '-'}${n & 1 ? 'x' : '-'}`;
      const s = (x: number[]) => x.map(rwx).join('');
      return { ask: `No Linux, chmod ${d.join('')} deixa o arquivo com quais permissões?`, options: [...new Set([s(d), s([d[0], d[2], d[1]]), s([d[0], d[1] ^ 2, d[2]]), s([d[0], d[1], d[2] ^ 1]), s([d[0] ^ 1, d[1], d[2]])])].slice(0, 4), why: `Em cada número: 4 é ler (r), 2 é escrever (w) e 1 é executar (x). ${d.join('')} = ${s(d)}.` };
    },
  },
  {
    id: 'adc', subject: 'embarcados', topic: 'Conversor A/D', level: 2,
    make: (r) => {
      const [bits, ref] = r.pick([[10, 5], [12, 3.3], [8, 5], [10, 3.3]] as const);
      const max = 2 ** bits;
      const n = Math.round((max * r.int(2, 9)) / 10);
      const show = (v: number) => `${v.toFixed(2).replace('.', ',')} V`;
      const right = (n * ref) / max;
      return { ask: `Um conversor A/D de ${bits} bits com referência de ${br(ref)} V lê ${n}. Qual é a tensão, aproximadamente?`, options: around(right, [ref - right, right / 2, right + 0.8, right + 1.3].filter((v) => Math.abs(v - right) > 0.1), show), why: `${n} ÷ ${max} × ${br(ref)} ≈ ${show(right)}.` };
    },
  },
  {
    id: 'pwm', subject: 'embarcados', topic: 'PWM', level: 1,
    make: (r) => {
      const [v, p] = [r.pick([5, 6, 9, 12]), r.pick([20, 25, 40, 50, 75, 80])];
      const right = (v * p) / 100;
      return { ask: `Um motor recebe PWM de ${v} V com ciclo de trabalho de ${p}%. Qual é a tensão média?`, options: around(right, [v, v - right, right + 1, right / 2], (n) => `${br(n)} V`), why: `${v} × ${br(p / 100)} = ${br(right)} V.` };
    },
  },
  {
    id: 'encoder', subject: 'embarcados', topic: 'Robótica', level: 3,
    make: (r) => {
      const [c, t, n] = [r.pick([18, 20, 22, 24]), r.pick([360, 720]), r.int(2, 6)];
      const right = n * t;
      return { ask: `A roda tem circunferência de ${c} cm e o encoder dá ${t} pulsos por volta. Quantos pulsos para andar ${c * n} cm?`, options: around(right, [n * 360, right / 2, c * n, right + t]), why: `${c * n} ÷ ${c} = ${n} voltas. ${n} × ${t} = ${right} pulsos.` };
    },
  },
  // Redes -------------------------------------------------------------------------------
  {
    id: 'hosts', subject: 'redes', topic: 'Endereçamento', level: 2,
    make: (r) => {
      const p = r.int(22, 30);
      const right = 2 ** (32 - p) - 2;
      return { ask: `Quantos endereços podem ser dados a máquinas em uma rede /${p}?`, options: around(right, [right + 2, 2 ** (31 - p) - 2, right + 1, 2 ** (33 - p) - 2].filter((n) => n > 0)), why: `Sobram ${32 - p} bits: 2 elevado a ${32 - p} = ${right + 2}, menos rede e broadcast.` };
    },
  },
  {
    id: 'subrede', subject: 'redes', topic: 'Endereçamento', level: 3,
    make: (r) => {
      const p = r.int(25, 28);
      const size = 2 ** (32 - p);
      const [c, h] = [r.int(0, 200), r.int(1, 254)];
      const net = h - (h % size);
      const asksNet = r.int(0, 1) === 1;
      const right = asksNet ? net : net + size - 1;
      return { ask: `Qual é o endereço de ${asksNet ? 'rede' : 'broadcast'} de 192.168.${c}.${h}/${p}?`, options: around(right, [asksNet ? net + size - 1 : net, 0, 255, (net + size) % 256, right ^ 16], (n) => `192.168.${c}.${n}`), why: `/${p} forma blocos de ${size}. O ${h} está no bloco de ${net} a ${net + size - 1}.` };
    },
  },
  {
    id: 'transmissao', subject: 'redes', topic: 'Desempenho', level: 1,
    make: (r) => {
      const [mb, rate] = [r.int(1, 10) * 25, r.pick([10, 50, 100, 200])];
      const right = (mb * 8) / rate;
      return { ask: `Quanto tempo, no mínimo, leva para baixar ${mb} MB em uma conexão de ${rate} Mb/s? (M = 1 milhão)`, options: around(right, [mb / rate, right * 2, right / 4, right + 8], (n) => `${br(n)} s`), why: `${mb} megabytes são ${mb * 8} megabits. ${mb * 8} ÷ ${rate} = ${br(right)} s.` };
    },
  },
  {
    id: 'disponibilidade', subject: 'distribuidos', topic: 'Falhas', level: 2,
    make: (r) => {
      const [p, n] = [r.pick([90, 95, 99]), r.pick([2, 3])];
      const show = (x: number) => `${String(Math.round(x * 1e6) / 1e6).replace('.', ',')}%`;
      const right = 100 * (1 - ((100 - p) / 100) ** n);
      return { ask: `Cada servidor fica no ar ${p}% do tempo, com falhas independentes. Com ${n} cópias, bastando uma no ar, qual é a disponibilidade?`, options: around(right, [100 * (p / 100) ** n, p, 100 - (100 - p) / n], show), why: `Só para se todas caírem: ${show(100 - p)} elevado a ${n}. A disponibilidade é ${show(right)}.` };
    },
  },
  {
    id: 'quorum', subject: 'distribuidos', topic: 'Consenso', level: 1,
    make: (r) => {
      const n = r.int(1, 7) * 2 + 1;
      const right = (n + 1) / 2;
      return { ask: `Um sistema com ${n} réplicas decide por maioria. Quantos votos são precisos, no mínimo?`, options: around(right, [n, right - 1, right + 1, n - 1]), why: `Mais da metade de ${n} é ${right}.` };
    },
  },
  {
    id: 'cesar', subject: 'seguranca', topic: 'Criptografia', level: 1,
    make: (r) => {
      const word = r.pick(['ROBO', 'DADO', 'REDE', 'CHIP', 'LED', 'BYTE', 'NUVEM', 'CODIGO', 'SENHA', 'MOTOR']);
      const k = r.int(2, 9);
      const shift = (s: number) => [...word].map((c) => String.fromCharCode(65 + ((c.charCodeAt(0) - 65 + s + 26) % 26))).join('');
      return { ask: `Na cifra de César com deslocamento ${k} para a frente, como fica ${word}? (alfabeto de 26 letras)`, options: around(k, [k + 1, k - 1, 26 - k, k + 2], shift), why: `Cada letra anda ${k} posições. ${word[0]} vira ${shift(k)[0]}.` };
    },
  },
  {
    id: 'forca-bruta', subject: 'seguranca', topic: 'Senhas', level: 2,
    make: (r) => {
      const [n, [set, size]] = [r.int(3, 6), r.pick([['só dígitos', 10], ['só letras minúsculas sem acento', 26]] as const)];
      const show = (x: number) => x.toLocaleString('pt-BR');
      return { ask: `Quantas senhas diferentes existem com ${n} posições usando ${set}?`, options: around(size ** n, [size * n, n ** size > 1e15 ? size ** (n - 1) : n ** size, size ** (n - 1), size ** (n + 1)], show), why: `Cada posição tem ${size} opções: ${size} elevado a ${n} = ${show(size ** n)}.` };
    },
  },
  // Dados e aplicações --------------------------------------------------------------------
  {
    id: 'sql-conta', subject: 'banco', topic: 'SQL', level: 2, langs: ['sql'],
    make: (r) => {
      const rows = Array.from({ length: 6 }, (_, i) => ({ id: i + 1, setor: r.pick(['TI', 'RH', 'Vendas']), salario: r.int(2, 9) * 1000 }));
      const min = r.int(3, 6) * 1000;
      const kept = rows.filter((x) => x.salario > min);
      const count = new Map<string, number>();
      for (const k of kept) count.set(k.setor, (count.get(k.setor) ?? 0) + 1);
      const right = [...count.values()].filter((n) => n >= 2).length;
      return { ask: `A tabela func(id, setor, salario) tem: ${rows.map((x) => `(${x.id}, ${x.setor}, ${x.salario})`).join(', ')}. Quantas linhas a consulta devolve?`, code: { lang: 'sql', text: `SELECT setor, COUNT(*)\nFROM func\nWHERE salario > ${min}\nGROUP BY setor\nHAVING COUNT(*) >= 2;` }, options: around(right, [kept.length, count.size, rows.length, 0].filter((n) => n >= 0)), why: `Passam no WHERE ${kept.length} linhas. Os grupos com 2 ou mais são ${[...count].filter(([, n]) => n >= 2).map(([s]) => s).join(' e ') || 'nenhum'}: ${right}.` };
    },
  },
  {
    id: 'sql-join', subject: 'banco', topic: 'Junções', level: 3, langs: ['sql'],
    make: (r) => {
      const n = r.int(4, 6);
      const orders = Array.from({ length: r.int(3, 6) }, () => r.int(1, n));
      const left = r.int(0, 1) === 1;
      const without = n - new Set(orders).size;
      const right = left ? orders.length + without : orders.length;
      return { ask: `cliente tem os ids de 1 a ${n}. pedido tem ${orders.length} linhas, com cliente_id ${orders.join(', ')}. Quantas linhas a consulta devolve?`, code: { lang: 'sql', text: `SELECT *\nFROM cliente c\n${left ? 'LEFT' : 'INNER'} JOIN pedido p\n  ON p.cliente_id = c.id;` }, options: around(right, [left ? orders.length : orders.length + without, n, n * orders.length, n - without]), why: left ? `${orders.length} pedidos com cliente, mais ${without} ${without === 1 ? 'cliente' : 'clientes'} sem pedido.` : `Uma linha para cada pedido com cliente: ${orders.length}.` };
    },
  },
  {
    id: 'pert', subject: 'engsoft', topic: 'Planejamento', level: 2,
    make: (r) => {
      const [a, b, c, d] = list(r, 4, 2, 9);
      const right = a + Math.max(b, c) + d;
      return { ask: `A tarefa A leva ${a} dias. Depois dela, B (${b} dias) e C (${c} dias) podem ser feitas ao mesmo tempo. D (${d} dias) só começa quando B e C terminam. Qual é o prazo mínimo?`, options: around(right, [a + b + c + d, a + Math.min(b, c) + d, a + Math.max(b, c)], (n) => `${n} dias`), why: `O caminho crítico passa pela mais longa entre B e C: ${a} + ${Math.max(b, c)} + ${d} = ${right}.` };
    },
  },
  {
    id: 'velocidade', subject: 'engsoft', topic: 'Ágil', level: 1,
    make: (r) => {
      const [v, s] = [r.int(4, 9) * 5, r.int(3, 7)];
      const left = v * s - r.int(1, v - 1);
      return { ask: `A equipe entrega ${v} pontos por sprint. Faltam ${left} pontos. Quantas sprints são precisas?`, options: around(s, [s - 1, s + 1, s + 3]), why: `${left} ÷ ${v} = ${br(left / v)}. Arredondando para cima: ${s}.` };
    },
  },
  {
    id: 'ciclomatica', subject: 'engsoft', topic: 'Qualidade', level: 3,
    make: (r) => {
      const [i, w, f] = [r.int(1, 4), r.int(0, 3), r.int(0, 2)];
      const right = i + w + f + 1;
      return { ask: `Uma função tem ${i} if simples, ${w} while e ${f} for, sem operadores E/OU. Qual é a complexidade ciclomática?`, options: around(right, [right - 1, right + 1, 2 ** (i + w + f) + 1]), why: `É o número de decisões mais 1: ${i + w + f} + 1 = ${right}.` };
    },
  },
  {
    id: 'js-tipos', subject: 'web', topic: 'JavaScript', level: 2, langs: ['javascript'],
    make: (r) => {
      const [a, b] = [r.int(1, 9), r.int(1, 9)];
      const [text, right, wrong, why] = r.pick([
        [`"${a}" + ${b}`, `${a}${b}`, [`${a + b}`, 'NaN', 'Erro'], 'Com texto, o + junta em vez de somar.'],
        [`"${a}" * ${b}`, `${a * b}`, [`${a}${b}`, 'NaN', 'Erro'], 'O * converte o texto em número.'],
        [`"a${a}" * ${b}`, 'NaN', [`${a * b}`, `a${a * b}`, 'undefined'], `"a${a}" não vira número: o resultado é NaN.`],
        [`[${a}, ${b}].length`, '2', [`${a + b + 2}`, '1', 'undefined'], 'length é a quantidade de itens.'],
        [`typeof [${a}, ${b}]`, 'object', ['array', 'list', 'number'], 'Em JavaScript, listas são objetos. Use Array.isArray para conferir.'],
        [`"${a}" === ${a}`, 'false', ['true', 'undefined', 'Erro'], '=== compara também o tipo: texto e número são diferentes.'],
      ] as [string, string, string[], string][]);
      return { ask: ASK, code: { lang: 'javascript', text: `console.log(${text});` }, options: [right, ...wrong], why };
    },
  },
  {
    id: 'box-model', subject: 'web', topic: 'CSS', level: 3,
    make: (r) => {
      const [w, p, b] = [r.int(10, 30) * 10, r.int(5, 20), r.int(1, 5)];
      const border = r.int(0, 1) === 1;
      const right = border ? w : w + 2 * p + 2 * b;
      return { ask: `Uma caixa tem width: ${w}px, padding: ${p}px, border: ${b}px e box-sizing: ${border ? 'border-box' : 'content-box'}. Que largura ela ocupa na tela, sem a margem?`, options: around(right, [w, w + 2 * p + 2 * b, w + p + b, w + 2 * p], (n) => `${n} px`), why: border ? 'Em border-box, a largura já inclui borda e espaço interno.' : `Em content-box soma os dois lados: ${w} + 2×${p} + 2×${b} = ${right}.` };
    },
  },
  {
    id: 'hick', subject: 'ihc', topic: 'Acessibilidade', level: 2,
    make: (r) => {
      const [a, b] = [r.int(20, 100) / 10, r.int(10, 60) / 10];
      const ok = (x: number) => (x >= 7 ? 'AAA e AA' : x >= 4.5 ? 'Só AA' : x >= 3 ? 'Só para texto grande (AA)' : 'Nenhum nível');
      const c = r.pick([a, b]);
      return { ask: `Um texto tem contraste de ${br(c)} para 1 com o fundo. Que nível da WCAG ele atende?`, options: [ok(c), ...['AAA e AA', 'Só AA', 'Só para texto grande (AA)', 'Nenhum nível'].filter((x) => x !== ok(c))], why: 'Texto comum: 4,5 para AA e 7 para AAA. Texto grande: 3 para AA.' };
    },
  },
  {
    id: 'automato', subject: 'automatos', topic: 'Autômatos', level: 2,
    make: (r) => {
      const [k, want] = [r.pick([2, 3]), 0];
      const word = (ones: number) => r.shuffle([...'1'.repeat(ones), ...'0'.repeat(6 - ones)]).join('');
      const good = k * r.int(1, k === 2 ? 2 : 1);
      const bad = [1, 2, 3, 4, 5].filter((n) => n % k !== want);
      const options = new Set([word(good)]);
      while (options.size < 4) options.add(word(r.pick(bad)));
      return { ask: `Um autômato volta ao estado inicial, que é o único final, a cada ${k} símbolos 1, e ignora os 0. Qual cadeia ele aceita?`, options: [...options], why: `Ele aceita quando a quantidade de 1 é múltipla de ${k}. A certa tem ${good}.` };
    },
  },
  {
    id: 'estados', subject: 'automatos', topic: 'Autômatos', level: 3,
    make: (r) => {
      const n = r.int(3, 8);
      return { ask: `Quantos estados, no máximo, pode ter o autômato determinístico obtido de um não determinístico com ${n} estados, pela construção de subconjuntos?`, options: around(2 ** n, [n * n, 2 * n, 2 ** (n - 1), n]), why: `Cada estado novo é um subconjunto dos antigos: 2 elevado a ${n} = ${2 ** n}.` };
    },
  },
  {
    id: 'posfixa', subject: 'compiladores', topic: 'Expressões', level: 2,
    make: (r) => {
      const [a, b, c] = [r.int(2, 9), r.int(2, 9), r.int(1, 9)];
      const [text, right, wrong] = r.pick([[`${a} ${b} ${c} * +`, a + b * c, (a + b) * c], [`${a} ${b} + ${c} *`, (a + b) * c, a + b * c], [`${a} ${b} * ${c} -`, a * b - c, a * (b - c)]] as const);
      return { ask: `Qual é o valor da expressão pós-fixa ${text}?`, options: around(right, [wrong, a + b + c, a * b * c]), why: `Números vão para a pilha, e cada operador usa os dois de cima. Resultado: ${right}.` };
    },
  },
  {
    id: 'tokens', subject: 'compiladores', topic: 'Análise léxica', level: 1,
    make: (r) => {
      const [v, w] = [r.pick(['total', 'x', 'soma', 'nota1']), r.pick(['preco', 'y', 'valor', 'b2'])];
      const n = r.int(2, 99);
      const [text, right] = r.pick([[`${v} = ${w} * ${n};`, 6], [`${v} = ${w} + ${n} - y;`, 8], [`if (${v} >= ${n}) ${w} = 0;`, 10], [`int ${v} = ${n};`, 5], [`${v} += f(${w}, ${n});`, 9]] as const);
      return { ask: `Quantos tokens o analisador léxico de C encontra em: ${text}`, options: around(right, [right - 1, right + 2, right + 1, right - 2]), why: `Nomes, números, operadores e pontuação contam um cada. Operadores como >= e += são um token só. Total ${right}.` };
    },
  },
  {
    id: 'metricas', subject: 'ia', topic: 'Avaliação', level: 2,
    make: (r) => {
      const [tp, fp, fn] = [r.int(4, 18) * 5, r.int(1, 8) * 5, r.int(1, 8) * 5];
      const prec = r.int(0, 1) === 1;
      const right = (100 * tp) / (tp + (prec ? fp : fn));
      return { ask: `Um detector achou ${tp} casos certos (VP), deu ${fp} alarmes falsos (FP) e perdeu ${fn} casos (FN). Qual é a ${prec ? 'precisão' : 'revocação'}?`, options: around(right, [(100 * tp) / (tp + (prec ? fn : fp)), (100 * tp) / (tp + fp + fn), right - 7, right + 6], (n) => `${Math.round(n)}%`), why: `${prec ? 'Precisão = VP ÷ (VP + FP)' : 'Revocação = VP ÷ (VP + FN)'} = ${tp} ÷ ${tp + (prec ? fp : fn)} ≈ ${Math.round(right)}%.` };
    },
  },
  {
    id: 'neuronio', subject: 'ia', topic: 'Redes neurais', level: 1,
    make: (r) => {
      const [x, y, a, b, c] = [r.int(1, 5), r.int(1, 5), r.int(-3, 4), r.int(-3, 4), r.int(-5, 5)];
      const z = x * a + y * b + c;
      const right = Math.max(0, z);
      return { ask: `Um neurônio com ReLU tem entradas ${x} e ${y}, pesos ${br(a)} e ${br(b)} e viés ${br(c)}. Qual é a saída?`, options: around(right, [z, -z, x * a + y * b, right + 2], br), why: `${x}×(${br(a)}) + ${y}×(${br(b)}) + (${br(c)}) = ${br(z)}. ${z < 0 ? 'A ReLU troca negativo por 0.' : 'A ReLU deixa passar valores positivos.'}` };
    },
  },
  {
    id: 'gradiente', subject: 'ia', topic: 'Treinamento', level: 3,
    make: (r) => {
      const [w, lr] = [r.int(2, 9), r.pick([0.1, 0.2, 0.25])];
      const right = w - lr * 2 * w;
      return { ask: `O erro é E(w) = w². Com w = ${w} e taxa de aprendizado ${br(lr)}, qual é o novo w depois de um passo do gradiente descendente?`, options: around(right, [w + lr * 2 * w, w - lr * w, w - lr, w - lr * w * w], br), why: `O gradiente é 2w = ${2 * w}. ${w} − ${br(lr)} × ${2 * w} = ${br(right)}.` };
    },
  },
  {
    id: 'tamanho-imagem', subject: 'grafica', topic: 'Imagens', level: 1,
    make: (r) => {
      const [w, h, b] = [r.int(1, 8) * 100, r.int(1, 8) * 100, r.pick([8, 24, 32])];
      const right = (w * h * b) / 8000;
      return { ask: `Quanto ocupa, sem compressão, uma imagem de ${w} × ${h} pixels com ${b} bits por pixel? (1 KB = 1000 bytes)`, options: around(right, [right * 8, (w * h) / 1000, right / 2, right * 2], (n) => `${n.toLocaleString('pt-BR')} KB`), why: `${w} × ${h} × ${b / 8} ${b === 8 ? 'byte' : 'bytes'} = ${(right * 1000).toLocaleString('pt-BR')} bytes.` };
    },
  },
  {
    id: 'rotacao', subject: 'grafica', topic: 'Transformações', level: 2,
    make: (r) => {
      const [x, y] = [r.int(1, 9), r.int(1, 9)];
      const [dx, dy] = [r.int(1, 5), r.int(1, 5)];
      const s = (a: number, b: number) => `(${br(a)}, ${br(b)})`;
      return { ask: `O ponto (${x}, ${y}) gira 90° no sentido anti-horário em torno da origem e depois anda (${dx}, ${dy}). Onde ele para?`, options: [...new Set([s(-y + dx, x + dy), s(y + dx, -x + dy), s(-(y + dy), x + dx), s(x + dx, y + dy), s(-x + dx, -y + dy)])].slice(0, 4), why: `Girar 90° leva (x, y) a (−y, x) = ${s(-y, x)}. Somando o movimento: ${s(-y + dx, x + dy)}.` };
    },
  },
];

function distinctNumbers(r: Rng, m: number): number[] {
  return r.shuffle(Array.from({ length: m }, (_, i) => i));
}
