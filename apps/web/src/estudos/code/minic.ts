/**
 * O básico de C e de Java, para treinar no navegador: confere os tipos antes e depois executa.
 * Não gera código de máquina nem usa eval: cada parte do programa vira uma função pequena.
 */
export type Dialect = 'c' | 'java';

export class CodeError extends Error {
  constructor(message: string, readonly line: number) {
    super(message);
  }
}

type Base = 'int' | 'long' | 'double' | 'char' | 'bool' | 'string' | 'void' | 'builder';
/** `ptr` em C aponta para um item de vetor ou variável; `arr` tem tamanho conhecido. */
type Type = Base | { ptr: Type } | { arr: Type; size: number | null };
/** Vetores e ponteiros: onde estão os itens e em qual posição. */
interface Ref {
  a: unknown[];
  i: number;
}
type Frame = unknown[];
type Get = (f: Frame) => any;
interface Expr {
  type: Type;
  get: Get;
  /** Onde o valor mora; só o que pode receber atribuição tem. */
  at?: (f: Frame) => Ref;
  constant?: boolean;
}
type Run = (f: Frame) => 0 | 1 | 2 | 3;
interface Fn {
  name: string;
  returns: Type;
  params: Type[];
  body: Run | null;
  slots: number;
}
interface Token {
  kind: 'id' | 'num' | 'str' | 'chr' | 'op' | 'end';
  text: string;
  line: number;
}

const OPS = ['>>>=', '<<=', '>>=', '>>>', '...', '->', '++', '--', '&&', '||', '==', '!=', '<=', '>=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<', '>>', ...'+-*/%=<>!&|^~?:;,.(){}[]@'];
const ESCAPES: Record<string, string> = { n: '\n', t: '\t', r: '\r', '0': '\0', '\\': '\\', "'": "'", '"': '"' };

function scan(source: string, dialect: Dialect): Token[] {
  const out: Token[] = [];
  let i = 0;
  let line = 1;
  const fail = (text: string): never => {
    throw new CodeError(text, line);
  };
  while (i < source.length) {
    const c = source[i];
    if (c === '\n') line++;
    if (/\s/.test(c)) i++;
    else if (source.startsWith('//', i)) while (i < source.length && source[i] !== '\n') i++;
    else if (source.startsWith('/*', i)) {
      const end = source.indexOf('*/', i + 2);
      if (end < 0) fail('Comentário aberto com /* e nunca fechado.');
      line += source.slice(i, end).split('\n').length - 1;
      i = end + 2;
    } else if (c === '#' && dialect === 'c') {
      const text = source.slice(i).split('\n')[0];
      if (!/^#\s*include\b/.test(text)) fail('Aqui só dá para usar #include. Troque #define por uma constante.');
      i += text.length;
    } else if (/[A-Za-z_$À-ɏ]/.test(c)) {
      const text = /^[\w$À-ɏ]+/.exec(source.slice(i))![0];
      out.push({ kind: 'id', text, line });
      i += text.length;
    } else if (/\d/.test(c) || (c === '.' && /\d/.test(source[i + 1] ?? ''))) {
      const text = /^(0[xX][\da-fA-F]+|\d*\.?\d*([eE][+-]?\d+)?)[lLfFdD]?/.exec(source.slice(i))![0];
      out.push({ kind: 'num', text, line });
      i += text.length;
    } else if (c === '"' || c === "'") {
      let text = '';
      i++;
      while (source[i] !== c) {
        if (i >= source.length || source[i] === '\n') fail(`Faltou fechar as aspas (${c}).`);
        if (source[i] === '\\') {
          const e = ESCAPES[source[++i]];
          if (e === undefined) fail(`Código \\${source[i]} desconhecido.`);
          text += e;
        } else text += source[i];
        i++;
      }
      i++;
      if (c === "'" && text.length !== 1) fail('Aspas simples guardam uma letra só. Para texto, use aspas duplas.');
      out.push({ kind: c === '"' ? 'str' : 'chr', text, line });
    } else {
      const op = OPS.find((o) => source.startsWith(o, i));
      if (!op) fail(`Símbolo inesperado: ${c}`);
      out.push({ kind: 'op', text: op!, line });
      i += op!.length;
    }
  }
  out.push({ kind: 'end', text: 'o fim do código', line });
  return out;
}

const NUMERIC = new Set<unknown>(['char', 'int', 'long', 'double']);
const RANK: Record<string, number> = { char: 1, int: 2, long: 3, double: 4 };
const isRef = (t: Type): t is { ptr: Type } | { arr: Type; size: number | null } => typeof t === 'object';
const inner = (t: Type): Type => (typeof t === 'object' ? ('ptr' in t ? t.ptr : t.arr) : 'void');
const show = (t: Type): string => (typeof t === 'object' ? `${show(inner(t))}${'ptr' in t ? '*' : '[]'}` : { bool: 'boolean', string: 'String', builder: 'StringBuilder' }[t as string] ?? (t as string));
const same = (a: Type, b: Type): boolean => (isRef(a) && isRef(b) ? same(inner(a), inner(b)) : a === b);

const MAX_STEPS = 30_000_000;
const MAX_DEPTH = 1200;
const MAX_OUTPUT = 20_000;

/** Como Java escreve um double: 3.0, 0.1, 1.0E10. */
function javaDouble(n: number): string {
  if (Number.isNaN(n)) return 'NaN';
  if (!Number.isFinite(n)) return n > 0 ? 'Infinity' : '-Infinity';
  const abs = Math.abs(n);
  if (n !== 0 && (abs >= 1e7 || abs < 1e-3)) {
    const [m, e] = n.toExponential().split('e');
    return `${m.includes('.') ? m : `${m}.0`}E${Number(e)}`;
  }
  return Number.isInteger(n) ? `${n}.0` : String(n);
}

export interface Program {
  output: () => string;
  /** Roda o main; devolve o que foi escrito. */
  main: () => string;
  call: (name: string, args: unknown[]) => { value: unknown; args: unknown[] };
}

export function compile(source: string, dialect: Dialect): Program {
  const java = dialect === 'java';
  const tokens = scan(source, dialect);
  let p = 0;
  let line = 1;
  let steps = 0;
  let depth = 0;
  let output = '';
  const globals: Frame = [];
  const fns = new Map<string, Fn>();
  const calls: Array<{ name: string; line: number }> = [];

  const err = (text: string, at = tokens[p].line): never => {
    throw new CodeError(text, at);
  };
  const crash = (text: string): never => {
    throw new CodeError(text, line);
  };
  const tick = () => {
    if (++steps > MAX_STEPS) crash('O programa passou do limite de passos. Confira se algum laço nunca termina.');
  };
  const write = (text: string) => {
    output += text;
    if (output.length > MAX_OUTPUT) crash('O programa escreveu texto demais.');
  };

  // Leitura --------------------------------------------------------------------
  const peek = (text: string, ahead = 0) => tokens[p + ahead]?.text === text && (tokens[p + ahead].kind === 'op' || tokens[p + ahead].kind === 'id');
  const accept = (text: string) => peek(text) && (p++, true);
  const expect = (text: string) => {
    if (accept(text)) return;
    const before = tokens[Math.max(0, p - 1)];
    err(text === ';' ? `Faltou ponto e vírgula depois de "${before.text}".` : `Era esperado "${text}" e apareceu "${tokens[p].text}".`, text === ';' ? before.line : tokens[p].line);
  };
  const name = (): string => {
    if (tokens[p].kind !== 'id') err(`Era esperado um nome e apareceu "${tokens[p].text}".`);
    return tokens[p++].text;
  };

  const SIMPLE: Record<string, Type> = java
    ? { int: 'int', long: 'long', short: 'int', byte: 'int', double: 'double', float: 'double', char: 'char', boolean: 'bool', String: 'string', void: 'void', StringBuilder: 'builder' }
    : { int: 'int', long: 'long', short: 'int', double: 'double', float: 'double', char: 'char', bool: 'int', void: 'void', size_t: 'int' };
  const SKIP = new Set(java ? ['public', 'private', 'protected', 'static', 'final'] : ['static', 'const', 'unsigned', 'signed']);
  const isType = (at = 0): boolean => {
    let k = p + at;
    while (SKIP.has(tokens[k]?.text)) k++;
    return tokens[k]?.kind === 'id' && Object.hasOwn(SIMPLE, tokens[k].text) && !(java && tokens[k + 1]?.text === '.');
  };
  const readType = (): Type => {
    while (SKIP.has(tokens[p].text)) p++;
    const word = name();
    if (!Object.hasOwn(SIMPLE, word)) err(`O tipo "${word}" não existe aqui.${java ? ' Este treino cobre o básico de Java: números, texto e vetores.' : ''}`, tokens[p - 1].line);
    if (word === 'long') while (accept('long') || accept('int'));
    let type = SIMPLE[word];
    while (!java && (accept('const') || peek('*'))) if (accept('*')) type = { ptr: type };
    while (java && peek('[') && peek(']', 1)) {
      p += 2;
      type = { arr: type, size: null };
    }
    return type;
  };

  // Escopos --------------------------------------------------------------------
  interface Var {
    type: Type;
    slot: number;
    global: boolean;
  }
  let scopes: Map<string, Var>[] = [new Map()];
  let slots = 0;
  let current: Fn | null = null;
  let loops = 0;
  let switches = 0;
  const declare = (id: string, type: Type, at: number): Var => {
    if (type === 'void') err(`A variável "${id}" não pode ser void.`, at);
    const scope = scopes[scopes.length - 1];
    if (scope.has(id) || (java && scopes.slice(1).some((s) => s.has(id)))) err(`A variável "${id}" já foi criada.`, at);
    const global = scopes.length === 1;
    const v = { type, slot: global ? globals.length : slots++, global };
    if (global) globals.push(undefined);
    scope.set(id, v);
    return v;
  };
  const find = (id: string): Var | undefined => {
    for (let i = scopes.length - 1; i >= 0; i--) {
      const v = scopes[i].get(id);
      if (v) return v;
    }
    return undefined;
  };

  // Tipos e contas ---------------------------------------------------------------
  const zero = (t: Type): unknown => (t === 'bool' ? false : isRef(t) || t === 'string' || t === 'builder' ? null : 0);
  const fit = (t: Type, v: any): any => (t === 'int' ? v | 0 : t === 'char' ? v & (java ? 65535 : 255) : t === 'long' ? Math.trunc(v) : v);
  const convert = (e: Expr, to: Type, what: string, at: number, cast = false): Expr => {
    if (same(e.type, to)) return e;
    if (NUMERIC.has(e.type) && NUMERIC.has(to)) {
      const loses = RANK[e.type as string] > RANK[to as string];
      const small = to === 'char' && e.type === 'int' && e.constant;
      if (java && loses && !cast && !small) err(`${what}: um ${show(e.type)} não cabe direto em ${show(to)}. Use (${show(to)}) para converter.`, at);
      const g = e.get;
      return { type: to, get: (f) => fit(to, to === 'int' && e.type === 'double' ? Math.trunc(g(f)) : g(f)), constant: e.constant };
    }
    if (isRef(to) && (e.type === 'null' as never || (e.constant && e.get([]) === 0 && !java))) return { type: to, get: () => null };
    if (!java && isRef(to) && isRef(e.type) && cast) return { ...e, type: to };
    if (java && e.type === ('null' as never) && (to === 'string' || to === 'builder')) return e;
    return err(`${what}: era esperado ${show(to)} e veio ${e.type === ('null' as never) ? 'null' : show(e.type)}.`, at);
  };
  const truth = (e: Expr, at: number): Get => {
    if (java) {
      if (e.type !== 'bool') err(`A condição precisa ser boolean, e aqui é ${show(e.type)}. Para comparar, use ==.`, at);
      return e.get;
    }
    const g = e.get;
    return isRef(e.type) ? (f) => g(f) !== null : (f) => g(f) !== 0;
  };
  const flag = (g: Get): Expr => (java ? { type: 'bool', get: g } : { type: 'int', get: (f) => (g(f) ? 1 : 0) });
  const load = (r: Ref | null): any => {
    if (r === null) crash(java ? 'NullPointerException: o valor é null.' : 'O programa usou um ponteiro NULL.');
    const { a, i } = r!;
    if (i < 0 || i >= a.length) crash(java ? `ArrayIndexOutOfBoundsException: índice ${i} em vetor de tamanho ${a.length}.` : `Acesso fora do vetor: posição ${i}, e ele tem ${a.length}.`);
    if (a[i] === undefined) crash('Variável ou posição usada antes de receber um valor.');
    return a[i];
  };
  const store = (r: Ref | null, v: unknown) => {
    if (r === null) crash(java ? 'NullPointerException: o valor é null.' : 'O programa usou um ponteiro NULL.');
    const { a, i } = r!;
    if (i < 0 || i >= a.length) crash(java ? `ArrayIndexOutOfBoundsException: índice ${i} em vetor de tamanho ${a.length}.` : `Gravação fora do vetor: posição ${i}, e ele tem ${a.length}.`);
    a[i] = v;
  };
  const place = (type: Type, at: (f: Frame) => Ref): Expr => ({ type, at, get: (f) => load(at(f)) });
  const text = (t: Type, v: any): string => (v === null ? 'null' : t === 'char' ? String.fromCharCode(v) : t === 'double' ? javaDouble(v) : t === 'builder' ? v.s : String(v));
  const cString = (s: string): Ref => ({ a: [...s].map((c) => c.charCodeAt(0) & 255).concat(0), i: 0 });
  const fromC = (r: Ref): string => {
    let s = '';
    for (let i = r.i; ; i++) {
      const c = load({ a: r.a, i });
      if (c === 0) return s;
      s += String.fromCharCode(c);
    }
  };

  const math = (op: string, a: Expr, b: Expr, at: number): Expr => {
    if (java && op === '+' && (a.type === 'string' || b.type === 'string')) {
      if (a.type === 'void' || b.type === 'void') err('Uma função void não devolve valor para juntar ao texto.', at);
      const [x, y, s, t] = [a.get, b.get, a.type, b.type];
      return { type: 'string', get: (f) => text(s, x(f)) + text(t, y(f)) };
    }
    if (!java && isRef(a.type) && (op === '+' || op === '-')) {
      const [x, y] = [a.get, b.get];
      if (op === '-' && isRef(b.type)) return { type: 'int', get: (f) => x(f).i - y(f).i };
      const sign = op === '+' ? 1 : -1;
      return { type: { ptr: inner(a.type) }, get: (f) => { const r = x(f); return { a: r.a, i: r.i + sign * y(f) }; } };
    }
    if (!NUMERIC.has(a.type) || !NUMERIC.has(b.type)) err(`Não dá para usar ${op} entre ${show(a.type)} e ${show(b.type)}.${java && op !== '+' && a.type === 'string' ? ' Para comparar textos, use equals.' : ''}`, at);
    const type: Type = RANK[a.type as string] > RANK[b.type as string] ? a.type : b.type;
    const t: Type = type === 'char' ? 'int' : type;
    const [x, y] = [a.get, b.get];
    const constant = a.constant && b.constant;
    if (['&', '|', '^', '<<', '>>', '>>>'].includes(op)) {
      if (t === 'double') err(`${op} só funciona com inteiros.`, at);
      const g: Record<string, Get> = { '&': (f) => x(f) & y(f), '|': (f) => x(f) | y(f), '^': (f) => x(f) ^ y(f), '<<': (f) => x(f) << y(f), '>>': (f) => x(f) >> y(f), '>>>': (f) => (x(f) >>> y(f)) | 0 };
      return { type: t, get: g[op], constant };
    }
    const whole = t !== 'double';
    const cut = t === 'int' ? (n: number) => n | 0 : (n: number) => n;
    const nz = (n: number) => (n === 0 && whole ? crash(java ? 'ArithmeticException: divisão por zero.' : 'Divisão por zero.') : n);
    const g: Record<string, Get> = {
      '+': (f) => cut(x(f) + y(f)),
      '-': (f) => cut(x(f) - y(f)),
      '*': t === 'int' ? (f) => Math.imul(x(f), y(f)) : (f) => x(f) * y(f),
      '/': whole ? (f) => cut(Math.trunc(x(f) / nz(y(f)))) : (f) => x(f) / y(f),
      '%': (f) => (x(f) % nz(y(f))) + 0,
    };
    if (op === '%' && !whole && !java) err('Em C, % só funciona com inteiros. Para double, use fmod.', at);
    return { type: t, get: g[op], constant };
  };

  // Funções prontas ---------------------------------------------------------------
  const args = (): Expr[] => {
    expect('(');
    const list: Expr[] = [];
    if (!accept(')')) {
      do list.push(expression());
      while (accept(','));
      expect(')');
    }
    return list;
  };
  const num = (list: Expr[], count: number, id: string, at: number): Get[] => {
    if (list.length !== count) err(`${id} recebe ${count} ${count === 1 ? 'valor' : 'valores'}.`, at);
    return list.map((e) => convert(e, 'double', id, at, true).get);
  };
  const MATH: Record<string, [number, (...n: number[]) => number]> = { sqrt: [1, Math.sqrt], pow: [2, Math.pow], floor: [1, Math.floor], ceil: [1, Math.ceil], sin: [1, Math.sin], cos: [1, Math.cos], tan: [1, Math.tan], log: [1, Math.log], log10: [1, Math.log10], exp: [1, Math.exp], fabs: [1, Math.abs], fmod: [2, (a, b) => a % b], random: [0, Math.random], hypot: [2, Math.hypot] };

  const format = (parts: Expr[], at: number): Get => {
    const [first, ...rest] = parts;
    if (!first) err('printf precisa de um texto entre aspas.', at);
    const values = rest.map((e) => ({ type: e.type, get: e.get }));
    return (f) => {
      let k = 0;
      const template: string = java ? first.get(f) : fromC(first.get(f));
      return template.replace(/%([-0+]*)(\d*)(?:\.(\d+))?(?:l|ll|h|z)?([a-zA-Z%])/g, (all, flags: string, width: string, precision: string | undefined, kind: string) => {
        if (kind === '%') return '%';
        if (java && kind === 'n') return '\n';
        const v = values[k++];
        if (!v) return crash(`printf tem mais códigos (${all}) do que valores.`);
        const x = v.get(f);
        const wrong = () => crash(`${all} não combina com um valor ${show(v.type)}.`);
        let s = '';
        if ('diuxX'.includes(kind)) s = NUMERIC.has(v.type) && v.type !== 'double' ? (kind === 'x' ? (x >>> 0).toString(16) : kind === 'X' ? (x >>> 0).toString(16).toUpperCase() : String(x)) : wrong();
        else if ('fFeg'.includes(kind)) s = v.type === 'double' ? (kind === 'g' ? String(x) : x.toFixed(Number(precision ?? 6))) : wrong();
        else if (kind === 'c') s = NUMERIC.has(v.type) && v.type !== 'double' ? String.fromCharCode(x) : wrong();
        else if (kind === 's') s = java ? text(v.type, x) : isRef(v.type) ? fromC(x) : wrong();
        else if (kind === 'b' && java) s = String(x);
        else crash(`Código ${all} desconhecido no printf.`);
        if (flags.includes('+') && 'dif'.includes(kind) && x >= 0) s = `+${s}`;
        const w = Number(width || 0);
        return flags.includes('-') ? s.padEnd(w) : flags.includes('0') ? (s.startsWith('-') ? `-${s.slice(1).padStart(w - 1, '0')}` : s.padStart(w, '0')) : s.padStart(w);
      });
    };
  };

  const builtin = (id: string, at: number): Expr | null => {
    if (java) return null;
    if (id === 'printf') {
      const g = format(args(), at);
      return { type: 'int', get: (f) => { const s = g(f); write(s); return s.length; } };
    }
    if (id === 'puts' || id === 'putchar') {
      const [e] = args();
      if (!e) err(`${id} precisa de um valor.`, at);
      return { type: 'int', get: id === 'puts' ? (f) => (write(`${fromC(e.get(f))}\n`), 0) : (f) => (write(String.fromCharCode(e.get(f))), 0) };
    }
    if (id === 'scanf' || id === 'gets' || id === 'fgets') err('Aqui não há teclado para ler dados. Coloque os valores direto no código.', at);
    if (['malloc', 'calloc', 'realloc', 'free'].includes(id)) err('Este treino não tem memória dinâmica. Use um vetor de tamanho fixo.', at);
    if (id === 'strlen') {
      const [s] = args();
      return { type: 'int', get: (f) => fromC(s.get(f)).length };
    }
    if (id === 'strcmp') {
      const [a, b] = args();
      if (!b) err('strcmp recebe 2 textos.', at);
      return { type: 'int', get: (f) => { const [x, y] = [fromC(a.get(f)), fromC(b.get(f))]; return x < y ? -1 : x > y ? 1 : 0; } };
    }
    if (id === 'strcpy') {
      const [a, b] = args();
      if (!b) err('strcpy recebe 2 textos.', at);
      return { type: { ptr: 'char' }, get: (f) => { const r = a.get(f); [...fromC(b.get(f)), '\0'].forEach((c, i) => store({ a: r.a, i: r.i + i }, c.charCodeAt(0))); return r; } };
    }
    const CHARS: Record<string, (c: number) => number> = { toupper: (c) => (c > 96 && c < 123 ? c - 32 : c), tolower: (c) => (c > 64 && c < 91 ? c + 32 : c), isdigit: (c) => Number(c > 47 && c < 58), isalpha: (c) => Number((c > 64 && c < 91) || (c > 96 && c < 123)), isupper: (c) => Number(c > 64 && c < 91), islower: (c) => Number(c > 96 && c < 123), isspace: (c) => Number(c === 32 || (c > 8 && c < 14)), abs: (c) => Math.abs(c) | 0 };
    if (Object.hasOwn(CHARS, id)) {
      const [e] = args();
      if (!e) err(`${id} precisa de um valor.`, at);
      const g = convert(e, 'int', id, at).get;
      return { type: 'int', get: (f) => CHARS[id](g(f)) };
    }
    if (Object.hasOwn(MATH, id) && id !== 'random') {
      const g = num(args(), MATH[id][0], id, at);
      return { type: 'double', get: (f) => MATH[id][1](...g.map((x) => x(f))) };
    }
    return null;
  };

  /** Chamadas do Java: System.out, Math, Integer, String e StringBuilder. */
  const javaStatic = (owner: string, at: number): Expr | null => {
    if (owner === 'System' && peek('.')) {
      p++;
      if (name() !== 'out') err('Só System.out está disponível.', at);
      expect('.');
      const id = name();
      const list = args();
      if (id === 'printf') {
        const g = format(list, at);
        return { type: 'void', get: (f) => write(g(f)) };
      }
      if (id !== 'println' && id !== 'print') err(`System.out.${id} não existe.`, at);
      if (list.length > 1) err(`${id} recebe um valor só. Junte com +.`, at);
      const [e] = list;
      if (e && (e.type === 'void' || isRef(e.type))) err(e.type === 'void' ? 'Uma função void não devolve valor para mostrar.' : 'Para mostrar um vetor, use um laço ou Arrays.toString.', at);
      const end = id === 'println' ? '\n' : '';
      return { type: 'void', get: e ? (f) => write(text(e.type, e.get(f)) + end) : () => write(end) };
    }
    if (!['Math', 'Integer', 'Double', 'String', 'Character', 'Arrays'].includes(owner) || !peek('.')) return null;
    p++;
    const id = name();
    if (owner === 'Integer' && id === 'MAX_VALUE') return { type: 'int', get: () => 2147483647, constant: true };
    if (owner === 'Integer' && id === 'MIN_VALUE') return { type: 'int', get: () => -2147483648, constant: true };
    if (owner === 'Math' && id === 'PI') return { type: 'double', get: () => Math.PI };
    const list = args();
    const [a, b] = list;
    if (owner === 'Math' && ['max', 'min', 'abs'].includes(id)) {
      if (list.length !== (id === 'abs' ? 1 : 2) || list.some((e) => !NUMERIC.has(e.type))) err(`Math.${id} recebeu valores que não servem.`, at);
      const t = list.reduce<Type>((m, e) => (RANK[e.type as string] > RANK[m as string] ? e.type : m), 'int');
      const fn = Math[id as 'max'];
      return { type: t, get: b ? (f) => fn(a.get(f), b.get(f)) : (f) => fn(a.get(f)) };
    }
    if (owner === 'Math' && id === 'round') {
      const [g] = num(list, 1, 'Math.round', at);
      return { type: 'long', get: (f) => Math.round(g(f)) };
    }
    if (owner === 'Math' && Object.hasOwn(MATH, id)) {
      const g = num(list, MATH[id][0], `Math.${id}`, at);
      return { type: 'double', get: (f) => MATH[id][1](...g.map((x) => x(f))) };
    }
    if (a && owner === 'String' && id === 'valueOf') return { type: 'string', get: (f) => text(a.type, a.get(f)) };
    if (a && (owner === 'Integer' || owner === 'Double') && id === 'toString') return { type: 'string', get: (f) => text(a.type, a.get(f)) };
    if (a && ((owner === 'Integer' && id === 'parseInt') || (owner === 'Double' && id === 'parseDouble'))) {
      const g = convert(a, 'string', id, at).get;
      return { type: owner === 'Integer' ? 'int' : 'double', get: (f) => { const s = g(f); return /^[+-]?\d+(\.\d+)?$/.test(s) && (owner === 'Double' || !s.includes('.')) ? Number(s) : crash(`NumberFormatException: "${s}" não é um número.`); } };
    }
    if (a && owner === 'Character') {
      const g = convert(a, 'char', id, at).get;
      const say: Record<string, Get> = { isDigit: (f) => /\d/.test(String.fromCharCode(g(f))), isLetter: (f) => /\p{L}/u.test(String.fromCharCode(g(f))), isUpperCase: (f) => /\p{Lu}/u.test(String.fromCharCode(g(f))), isLowerCase: (f) => /\p{Ll}/u.test(String.fromCharCode(g(f))) };
      if (say[id]) return { type: 'bool', get: say[id] };
      if (id === 'toUpperCase') return { type: 'char', get: (f) => String.fromCharCode(g(f)).toUpperCase().charCodeAt(0) };
      if (id === 'toLowerCase') return { type: 'char', get: (f) => String.fromCharCode(g(f)).toLowerCase().charCodeAt(0) };
    }
    if (a && owner === 'Arrays' && isRef(a.type)) {
      const t = inner(a.type);
      if (id === 'toString') return { type: 'string', get: (f) => `[${a.get(f).a.map((x: unknown) => text(t, x)).join(', ')}]` };
      if (id === 'sort') return { type: 'void', get: (f) => void a.get(f).a.sort(t === 'string' ? undefined : (x: number, y: number) => x - y) };
    }
    return err(`${owner}.${id} não está disponível neste treino.`, at);
  };

  const method = (on: Expr, id: string, at: number): Expr => {
    if (java && isRef(on.type) && id === 'length' && !peek('(')) return { type: 'int', get: (f) => (on.get(f) ?? crash('NullPointerException: o vetor é null.')).a.length };
    const list = args();
    const [a, b] = list;
    const self: Get = (f) => on.get(f) ?? crash('NullPointerException: o texto é null.');
    const int = (e: Expr | undefined) => (e ? convert(e, 'int', id, at).get : err(`${id} precisa de um número.`, at));
    const str = (e: Expr | undefined) => (e ? convert(e, 'string', id, at).get : err(`${id} precisa de um texto.`, at));
    const inside = (s: string, from: number, to: number) => (from < 0 || to > s.length || from > to ? crash(`StringIndexOutOfBoundsException: posição ${from < 0 || from > s.length ? from : to} em texto de tamanho ${s.length}.`) : undefined);
    if (on.type === 'string') {
      switch (id) {
        case 'length': return { type: 'int', get: (f) => self(f).length };
        case 'charAt': { const g = int(a); return { type: 'char', get: (f) => { const [s, i] = [self(f), g(f)]; inside(s, i, i + 1); return s.charCodeAt(i); } }; }
        case 'equals': { const g = str(a); return { type: 'bool', get: (f) => self(f) === g(f) }; }
        case 'equalsIgnoreCase': { const g = str(a); return { type: 'bool', get: (f) => self(f).toLowerCase() === g(f).toLowerCase() }; }
        case 'compareTo': { const g = str(a); return { type: 'int', get: (f) => { const [x, y] = [self(f), g(f)]; for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return x.charCodeAt(i) - y.charCodeAt(i); return x.length - y.length; } }; }
        case 'contains': { const g = str(a); return { type: 'bool', get: (f) => self(f).includes(g(f)) }; }
        case 'startsWith': { const g = str(a); return { type: 'bool', get: (f) => self(f).startsWith(g(f)) }; }
        case 'endsWith': { const g = str(a); return { type: 'bool', get: (f) => self(f).endsWith(g(f)) }; }
        case 'isEmpty': return { type: 'bool', get: (f) => self(f) === '' };
        case 'toUpperCase': return { type: 'string', get: (f) => self(f).toUpperCase() };
        case 'toLowerCase': return { type: 'string', get: (f) => self(f).toLowerCase() };
        case 'trim': return { type: 'string', get: (f) => self(f).trim() };
        case 'indexOf': { const g = a?.type === 'char' ? (f: Frame) => String.fromCharCode(a.get(f)) : str(a); return { type: 'int', get: (f) => self(f).indexOf(g(f)) }; }
        case 'substring': { const [g, h] = [int(a), b ? int(b) : null]; return { type: 'string', get: (f) => { const s = self(f); const [x, y] = [g(f), h ? h(f) : s.length]; inside(s, x, y); return s.slice(x, y); } }; }
        case 'replace': { const g = (e: Expr | undefined): Get => (e?.type === 'char' ? (f) => String.fromCharCode(e.get(f)) : str(e)); const [x, y] = [g(a), g(b)]; return { type: 'string', get: (f) => self(f).replaceAll(x(f), y(f)) }; }
        case 'toCharArray': return { type: { arr: 'char', size: null }, get: (f) => ({ a: [...self(f)].map((c: string) => c.charCodeAt(0)), i: 0 }) };
      }
    }
    if (on.type === 'builder') {
      switch (id) {
        case 'append': if (a) return { type: 'builder', get: (f) => { const s = self(f); s.s += text(a.type, a.get(f)); return s; } }; break;
        case 'reverse': return { type: 'builder', get: (f) => { const s = self(f); s.s = [...s.s].reverse().join(''); return s; } };
        case 'toString': return { type: 'string', get: (f) => self(f).s };
        case 'length': return { type: 'int', get: (f) => self(f).s.length };
      }
    }
    return err(`${show(on.type)} não tem ${id} neste treino.`, at);
  };

  // Expressões -------------------------------------------------------------------
  const newArray = (type: Type, sizes: Get[]): Get => {
    const [first, ...rest] = sizes;
    const make = rest.length ? newArray(inner(type), rest) : null;
    return (f) => {
      const n = first(f);
      if (n < 0 || n > 2_000_000) crash(`Tamanho de vetor inválido: ${n}.`);
      return { a: Array.from({ length: n }, () => (make ? make(f) : zero(inner(type)))), i: 0 };
    };
  };
  const literalArray = (type: Type, at: number, size: number | null = null): { get: Get; count: number } => {
    expect('{');
    const t = inner(type);
    const items: Get[] = [];
    while (!peek('}')) {
      items.push(isRef(t) && peek('{') ? literalArray(t, at, 'arr' in t ? t.size : null).get : convert(expression(), t, 'Valor do vetor', at).get);
      if (!accept(',')) break;
    }
    expect('}');
    if (size !== null && items.length > size) err(`O vetor tem ${size} posições e recebeu ${items.length} valores.`, at);
    return { count: items.length, get: (f) => ({ a: Array.from({ length: size ?? items.length }, (_, i) => (items[i] ? items[i](f) : zero(t))), i: 0 }) };
  };

  const primary = (): Expr => {
    const t = tokens[p];
    if (t.kind === 'num') {
      p++;
      const long = /[lL]$/.test(t.text) && !/^0x/i.test(t.text);
      const clean = /^0x/i.test(t.text) ? t.text : t.text.replace(/[lLfFdD]$/, '');
      const real = !/^0x/i.test(t.text) && /[.eEfFdD]/.test(t.text);
      const v = Number(clean);
      if (Number.isNaN(v)) err(`Número inválido: ${t.text}`, t.line);
      if (!real && !long && v > 2147483648) err(`${t.text} não cabe em int. Coloque L no final.`, t.line);
      return { type: real ? 'double' : long ? 'long' : 'int', get: () => v, constant: true };
    }
    if (t.kind === 'chr') return p++, { type: 'char', get: () => t.text.charCodeAt(0), constant: true };
    if (t.kind === 'str') {
      p++;
      let s = t.text;
      while (!java && tokens[p].kind === 'str') s += tokens[p++].text;
      if (java) return { type: 'string', get: () => s };
      return { type: { ptr: 'char' }, get: () => cString(s) };
    }
    if (accept('(')) {
      const e = expression();
      expect(')');
      return e;
    }
    if (t.kind !== 'id') err(t.kind === 'end' ? 'O código acabou no meio de uma expressão.' : `Não era esperado "${t.text}" aqui.`);
    p++;
    if (java && (t.text === 'true' || t.text === 'false')) return { type: 'bool', get: () => t.text === 'true' };
    if (!java && (t.text === 'true' || t.text === 'false')) return { type: 'int', get: () => (t.text === 'true' ? 1 : 0), constant: true };
    if (t.text === 'null' && java) return { type: 'null' as never, get: () => null };
    if (t.text === 'NULL' && !java) return { type: { ptr: 'void' }, get: () => null };
    if (!java && ['INT_MAX', 'INT_MIN', 'M_PI'].includes(t.text)) return t.text === 'M_PI' ? { type: 'double', get: () => Math.PI } : { type: 'int', get: () => (t.text === 'INT_MAX' ? 2147483647 : -2147483648), constant: true };
    if (t.text === 'new' && java) {
      const word = name();
      if (word === 'StringBuilder') {
        const [a] = args();
        return { type: 'builder', get: (f) => ({ s: a ? String(a.get(f)) : '' }) };
      }
      if (!Object.hasOwn(SIMPLE, word)) err(`new ${word} não está disponível neste treino.`, t.line);
      let type = SIMPLE[word];
      const sizes: Get[] = [];
      let dims = 0;
      while (accept('[')) {
        dims++;
        if (!peek(']')) sizes.push(convert(expression(), 'int', 'Tamanho do vetor', t.line).get);
        expect(']');
      }
      if (!dims) err('Faltou o tamanho do vetor entre colchetes.', t.line);
      for (let i = 0; i < dims; i++) type = { arr: type, size: null };
      return sizes.length ? { type, get: newArray(type, sizes) } : { type, get: literalArray(type, t.line).get };
    }
    if (peek('(')) {
      const ready = fns.has(t.text) ? null : builtin(t.text, t.line);
      if (ready) return ready;
      const fn = fns.get(t.text) ?? err(`A função "${t.text}" não existe.${t.text.toLowerCase() === 'printf' ? ' Em C, o nome é printf, em minúsculas.' : ''}`, t.line);
      calls.push({ name: t.text, line: t.line });
      const list = args();
      if (list.length !== fn.params.length) err(`${fn.name} recebe ${fn.params.length} ${fn.params.length === 1 ? 'valor' : 'valores'}, e a chamada passou ${list.length}.`, t.line);
      const gets = list.map((e, i) => convert(e, fn.params[i], `Parâmetro ${i + 1} de ${fn.name}`, t.line).get);
      return { type: fn.returns, get: (f) => invoke(fn, gets.map((g) => g(f)), t.line) };
    }
    const v = find(t.text);
    if (v) {
      if (isRef(v.type) && 'arr' in v.type && !java) return { type: v.type, get: v.global ? () => globals[v.slot] : (f) => f[v.slot] };
      const slot = v.slot;
      const e: Expr = { type: v.type, at: v.global ? () => ({ a: globals, i: slot }) : (f) => ({ a: f, i: slot }), get: v.global ? () => globals[slot] ?? load({ a: globals, i: slot }) : (f) => (f[slot] === undefined ? crash(`A variável "${t.text}" foi usada antes de receber um valor.`) : f[slot]) };
      return e;
    }
    const known = java ? javaStatic(t.text, t.line) : null;
    return known ?? err(`"${t.text}" não foi declarado.`, t.line);
  };

  const postfix = (): Expr => {
    let e = primary();
    for (;;) {
      const at = tokens[p].line;
      if (accept('[')) {
        const base = e;
        if (!isRef(base.type)) err(java && base.type === 'string' ? 'Para pegar uma letra do texto, use charAt.' : `Só vetores usam colchetes, e aqui é ${show(base.type)}.`, at);
        const index = convert(expression(), 'int', 'Índice', at).get;
        expect(']');
        const type = inner(base.type);
        const where = (f: Frame): Ref => {
          const r = base.get(f);
          if (r === null || r === undefined) crash(java ? 'NullPointerException: o vetor é null.' : 'O programa usou um ponteiro NULL.');
          return { a: r.a, i: r.i + index(f) };
        };
        e = isRef(type) && 'arr' in type && !java ? { type, get: (f) => load(where(f)) } : place(type, where);
      } else if (java && accept('.')) e = method(e, name(), at);
      else if (peek('++') || peek('--')) {
        const add = tokens[p++].text === '++' ? 1 : -1;
        e = bump(e, add, false, at);
      } else return e;
    }
  };
  const bump = (e: Expr, add: number, before: boolean, at: number): Expr => {
    const { type, at: where } = e;
    if (!where || !(NUMERIC.has(type) || (isRef(type) && !java))) return err('++ e -- só funcionam com variáveis numéricas.', at);
    return {
      type,
      get: (f) => {
        const r = where(f);
        const old = load(r);
        const now = isRef(type) ? { a: old.a, i: old.i + add } : fit(type, old + add);
        store(r, now);
        return before ? now : old;
      },
    };
  };

  const unary = (): Expr => {
    const { text: op, line: at, kind } = tokens[p];
    if (kind === 'op') {
      if (op === '++' || op === '--') return p++, bump(unary(), op === '++' ? 1 : -1, true, at);
      if (op === '-' || op === '+' || op === '~') {
        p++;
        const e = unary();
        if (!NUMERIC.has(e.type)) err(`Não dá para usar ${op} com ${show(e.type)}.`, at);
        const t: Type = e.type === 'char' ? 'int' : e.type;
        const g = e.get;
        return { type: t, constant: e.constant, get: op === '-' ? (f) => (t === 'double' ? -g(f) : fit(t, 0 - g(f))) : op === '~' ? (f) => ~g(f) : g };
      }
      if (op === '!') {
        p++;
        const g = truth(unary(), at);
        return flag((f) => !g(f));
      }
      if (!java && op === '*') {
        p++;
        const e = unary();
        if (!isRef(e.type)) err('* só funciona com ponteiros.', at);
        return place(inner(e.type), e.get);
      }
      if (!java && op === '&') {
        p++;
        const e = unary();
        if (!e.at) err('& precisa de uma variável.', at);
        return { type: { ptr: e.type }, get: e.at! };
      }
      if (op === '(' && isType(1)) {
        p++;
        const type = readType();
        expect(')');
        return convert(unary(), type, 'Conversão', at, true);
      }
    }
    if (!java && op === 'sizeof') {
      p++;
      const BYTES: Record<string, number> = { char: 1, int: 4, long: 8, double: 8 };
      const size = (t: Type): number => (typeof t === 'object' ? ('arr' in t ? (t.size ?? 0) * size(t.arr) : 8) : BYTES[t] ?? 1);
      const paren = accept('(');
      const type = paren && isType() ? readType() : (paren ? expression() : unary()).type;
      if (paren) expect(')');
      return { type: 'int', get: () => size(type), constant: true };
    }
    return postfix();
  };

  const LEVELS = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>', '>>>'], ['+', '-'], ['*', '/', '%']];
  const binary = (level: number): Expr => {
    if (level === LEVELS.length) return unary();
    let a = binary(level + 1);
    while (tokens[p].kind === 'op' && LEVELS[level].includes(tokens[p].text)) {
      const { text: op, line: at } = tokens[p++];
      const b = binary(level + 1);
      if (op === '||' || op === '&&') {
        const [x, y] = [truth(a, at), truth(b, at)];
        a = flag(op === '||' ? (f) => x(f) || y(f) : (f) => x(f) && y(f));
      } else if (level === 5 || level === 6) {
        const [x, y] = [a.get, b.get];
        const nums = NUMERIC.has(a.type) && NUMERIC.has(b.type);
        if (level === 6 && !nums) err(`Não dá para usar ${op} entre ${show(a.type)} e ${show(b.type)}.`, at);
        const nullish = [a.type, b.type].includes('null' as never);
        if (java && a.type === 'string' && b.type === 'string') err('Para comparar textos em Java, use a.equals(b). O == compara se são o mesmo objeto.', at);
        if (!nums && !nullish && !same(a.type, b.type) && !(isRef(a.type) || isRef(b.type))) err(`Não dá para comparar ${show(a.type)} com ${show(b.type)}.`, at);
        if (!java && !nums) {
          const eq = (f: Frame) => { const [m, n] = [x(f), y(f)]; return m === n || (!!m && !!n && m.a === n.a && m.i === n.i) || (m === null && n === 0) || (n === null && m === 0); };
          a = flag(op === '==' ? eq : (f) => !eq(f));
        } else {
          const g: Record<string, Get> = { '==': (f) => x(f) === y(f), '!=': (f) => x(f) !== y(f), '<': (f) => x(f) < y(f), '>': (f) => x(f) > y(f), '<=': (f) => x(f) <= y(f), '>=': (f) => x(f) >= y(f) };
          a = flag(g[op]);
        }
      } else if (java && ['&', '|', '^'].includes(op) && a.type === 'bool' && b.type === 'bool') {
        const [x, y] = [a.get, b.get];
        a = { type: 'bool', get: op === '&' ? (f) => { const [m, n] = [x(f), y(f)]; return m && n; } : op === '|' ? (f) => { const [m, n] = [x(f), y(f)]; return m || n; } : (f) => x(f) !== y(f) };
      } else a = math(op, a, b, at);
    }
    return a;
  };

  const expression = (): Expr => {
    const at = tokens[p].line;
    const left = binary(0);
    if (accept('?')) {
      const test = truth(left, at);
      const a = expression();
      expect(':');
      const b = expression();
      const type: Type = NUMERIC.has(a.type) && NUMERIC.has(b.type) ? (RANK[a.type as string] >= RANK[b.type as string] ? a.type : b.type) : a.type;
      const [x, y] = [convert(a, type, 'Escolha com ?', at).get, convert(b, type, 'Escolha com ?', at).get];
      return { type, get: (f) => (test(f) ? x(f) : y(f)) };
    }
    const op = tokens[p].text;
    if (tokens[p].kind !== 'op' || !/^([-+*/%&|^]|<<|>>>?)?=$/.test(op)) return left;
    p++;
    const where = left.at;
    if (!where) return err(op === '=' ? 'O lado esquerdo do = precisa ser uma variável.' : `${op} precisa de uma variável à esquerda.`, at);
    const right = expression();
    const { type } = left;
    if (op === '=') {
      const g = convert(right, type, 'Atribuição', at).get;
      return { type, get: (f) => { const r = where(f); const v = g(f); store(r, v); return v; } };
    }
    // Lê o lugar uma vez só: v[i++] += 1 não pode andar duas posições
    const hold: { v: unknown } = { v: 0 };
    const sum = math(op.slice(0, -1), { type, get: () => hold.v }, { ...right, get: (f) => { const kept = hold.v; const v = right.get(f); hold.v = kept; return v; } }, at);
    const g = convert(sum, type, 'Atribuição', at, true).get;
    return { type, get: (f) => { const r = where(f); hold.v = load(r); const v = g(f); store(r, v); return v; } };
  };

  // Comandos ---------------------------------------------------------------------
  const declaration = (): Run => {
    const base = readType();
    const list: Array<(f: Frame) => void> = [];
    do {
      const at = tokens[p].line;
      let type = base;
      while (!java && accept('*')) type = { ptr: type };
      const id = name();
      const sizes: Array<number | null> = [];
      while (accept('[')) {
        if (peek(']')) sizes.push(null);
        else {
          const e = convert(expression(), 'int', 'Tamanho do vetor', at);
          if (java) err('Em Java o tamanho vai no new: int[] v = new int[5];', at);
          if (!e.constant) err('Aqui o tamanho do vetor precisa ser um número fixo.', at);
          sizes.push(e.get([]));
        }
        expect(']');
      }
      for (const size of [...sizes].reverse()) type = { arr: type, size };
      let init: Get | null = null;
      if (!java && sizes.length && typeof type === 'object' && 'arr' in type) {
        const mine = type;
        const blank = (t: Type): Get => {
          const { arr, size } = t as { arr: Type; size: number };
          const make = isRef(arr) && 'arr' in arr ? blank(arr) : null;
          return (f) => ({ a: Array.from({ length: size }, () => (make ? make(f) : undefined)), i: 0 });
        };
        if (accept('=')) {
          if (tokens[p].kind === 'str' && mine.arr === 'char') {
            const s = tokens[p++].text;
            const n = (mine.size ??= s.length + 1);
            init = () => { const r = cString(s); while (r.a.length < n) r.a.push(0); return r; };
          } else {
            const { get, count } = literalArray(mine, at, mine.size);
            mine.size ??= count;
            init = get;
          }
        } else if (mine.size === null) err(`Faltou o tamanho do vetor "${id}".`, at);
        else init = blank(mine);
      } else if (accept('=')) init = isRef(type) && peek('{') ? literalArray(type, at).get : convert(expression(), type, `Valor de "${id}"`, at).get;
      const v = declare(id, type, at);
      const start = init;
      if (v.global) {
        const value = zero(type);
        globals[v.slot] = value;
        list.push((f) => { globals[v.slot] = start ? start(f) : value; });
      } else list.push(start ? (f) => { f[v.slot] = start(f); } : (f) => { f[v.slot] = undefined; });
    } while (accept(','));
    expect(';');
    return list.length === 1 ? (f) => (list[0](f), 0) : (f) => { for (const d of list) d(f); return 0; };
  };

  const block = (): Run => {
    scopes.push(new Map());
    const list: Run[] = [];
    while (!accept('}')) {
      if (tokens[p].kind === 'end') err('Faltou fechar uma chave }.');
      list.push(statement());
    }
    scopes.pop();
    return (f) => {
      for (let i = 0; i < list.length; i++) {
        const r = list[i](f);
        if (r) return r;
      }
      return 0;
    };
  };

  const loopBody = (): Run => {
    loops++;
    const body = statement();
    loops--;
    return body;
  };

  const statement = (): Run => {
    const at = tokens[p].line;
    const run = plain();
    return (f) => {
      line = at;
      return run(f);
    };
  };

  const plain = (): Run => {
    const at = tokens[p].line;
    if (accept('{')) return block();
    if (accept(';')) return () => 0;
    if (isType() && !(java && peek('(', 1))) return declaration();
    if (accept('if')) {
      expect('(');
      const test = truth(expression(), at);
      expect(')');
      const yes = statement();
      const no = accept('else') ? statement() : null;
      return (f) => (test(f) ? yes(f) : no ? no(f) : 0);
    }
    if (accept('while')) {
      expect('(');
      const test = truth(expression(), at);
      expect(')');
      const body = loopBody();
      return (f) => {
        while (test(f)) {
          tick();
          const r = body(f);
          if (r === 1) break;
          if (r === 3) return 3;
          line = at;
        }
        return 0;
      };
    }
    if (accept('do')) {
      const body = loopBody();
      expect('while');
      expect('(');
      const test = truth(expression(), at);
      expect(')');
      expect(';');
      return (f) => {
        do {
          tick();
          const r = body(f);
          if (r === 1) break;
          if (r === 3) return 3;
        } while (test(f));
        return 0;
      };
    }
    if (accept('for')) {
      expect('(');
      scopes.push(new Map());
      if (java && isType()) {
        const back = p;
        const type = readType();
        if (tokens[p].kind === 'id' && peek(':', 1)) {
          const v = declare(name(), type, at);
          p++;
          const list = expression();
          if (!isRef(list.type)) err('O for com : percorre um vetor.', at);
          const cast = convert({ type: inner(list.type), get: (f) => f[v.slot] }, type, 'Item do for', at).get;
          expect(')');
          const body = loopBody();
          scopes.pop();
          return (f) => {
            for (const x of (list.get(f) ?? crash('NullPointerException: o vetor é null.')).a) {
              tick();
              f[v.slot] = x;
              f[v.slot] = cast(f);
              const r = body(f);
              if (r === 1) break;
              if (r === 3) return 3;
            }
            return 0;
          };
        }
        p = back;
      }
      const init: Run = accept(';') ? () => 0 : isType() ? declaration() : (() => { const e = list(); expect(';'); return e; })();
      const test: Get = peek(';') ? () => true : truth(expression(), at);
      expect(';');
      const step: Run = peek(')') ? () => 0 : list();
      expect(')');
      const body = loopBody();
      scopes.pop();
      return (f) => {
        for (init(f); test(f); step(f)) {
          tick();
          const r = body(f);
          if (r === 1) break;
          if (r === 3) return 3;
          line = at;
        }
        return 0;
      };
    }
    if (accept('switch')) {
      expect('(');
      const on = expression();
      expect(')');
      expect('{');
      scopes.push(new Map());
      switches++;
      const body: Run[] = [];
      const cases: Array<{ value: Get | null; at: number }> = [];
      while (!accept('}')) {
        if (tokens[p].kind === 'end') err('Faltou fechar o switch com }.');
        if (accept('case')) {
          const e = convert(binary(0), on.type === 'char' ? 'int' : on.type, 'case', at);
          cases.push({ value: e.get, at: body.length });
          expect(':');
        } else if (accept('default')) {
          cases.push({ value: null, at: body.length });
          expect(':');
        } else body.push(statement());
      }
      switches--;
      scopes.pop();
      return (f) => {
        const v = on.get(f);
        const hit = cases.find((c) => c.value && c.value(f) === v) ?? cases.find((c) => !c.value);
        for (let i = hit ? hit.at : body.length; i < body.length; i++) {
          const r = body[i](f);
          if (r === 1) return 0;
          if (r) return r;
        }
        return 0;
      };
    }
    if (accept('break')) {
      if (!loops && !switches) err('break só vale dentro de um laço ou switch.', at);
      expect(';');
      return () => 1;
    }
    if (accept('continue')) {
      if (!loops) err('continue só vale dentro de um laço.', at);
      expect(';');
      return () => 2;
    }
    if (accept('return')) {
      const want = current!.returns;
      if (accept(';')) {
        if (want !== 'void') err(`${current!.name} precisa devolver ${show(want)}.`, at);
        return () => 3;
      }
      if (want === 'void') err(`${current!.name} é void e não devolve valor.`, at);
      const g = convert(expression(), want, `Retorno de ${current!.name}`, at).get;
      expect(';');
      return (f) => { f[0] = g(f); return 3; };
    }
    if (peek('else')) err('Este else não tem um if antes dele.', at);
    const e = list();
    expect(';');
    return e;
  };
  /** Uma ou mais expressões separadas por vírgula, como no for. */
  const list = (): Run => {
    const gets: Get[] = [];
    do gets.push(expression().get);
    while (accept(','));
    return (f) => { for (const g of gets) g(f); return 0; };
  };

  const invoke = (fn: Fn, values: unknown[], at: number): any => {
    if (++depth > MAX_DEPTH) {
      line = at;
      crash('A função chamou a si mesma vezes demais. Confira o caso base da recursão.');
    }
    tick();
    const f: Frame = new Array(fn.slots).fill(undefined);
    for (let i = 0; i < values.length; i++) f[i + 1] = values[i];
    const r = fn.body!(f);
    depth--;
    if (r !== 3 && fn.returns !== 'void' && fn.name !== 'main') {
      line = at;
      crash(`${fn.name} terminou sem return.`);
    }
    return f[0];
  };

  // Programa ----------------------------------------------------------------------
  const signature = (): { fn: Fn; names: string[]; at: number } | null => {
    const start = p;
    const at = tokens[p].line;
    const returns = readType();
    const id = tokens[p].kind === 'id' ? name() : '';
    if (!id || !accept('(')) {
      p = start;
      return null;
    }
    const params: Type[] = [];
    const names: string[] = [];
    if (!accept(')')) {
      if (peek('void') && peek(')', 1)) p++;
      else
        do {
          let type = readType();
          names.push(name());
          while (accept('[')) {
            if (tokens[p].kind === 'num') p++;
            expect(']');
            type = java ? { arr: type, size: null } : { ptr: type };
          }
          params.push(type);
        } while (accept(','));
      expect(')');
    }
    return { fn: { name: id, returns, params, body: null, slots: 0 }, names, at };
  };
  const skipBody = () => {
    let open = 0;
    do {
      if (peek('{')) open++;
      if (peek('}')) open--;
      if (tokens[p].kind === 'end') err('Faltou fechar uma chave }.');
      p++;
    } while (open);
  };

  const starters: Run[] = [];
  /** Em Java as funções podem ser chamadas antes de aparecer; em C também aceitamos. */
  const pass = (compileBodies: boolean) => {
    p = 0;
    while (java && accept('import')) while (!accept(';')) if (tokens[p++].kind === 'end') err('Faltou ; no import.');
    let wrapped = false;
    if (java) {
      const back = p;
      while (SKIP.has(tokens[p].text)) p++;
      if (accept('class')) {
        name();
        expect('{');
        wrapped = true;
      } else p = back;
    }
    while (tokens[p].kind !== 'end' && !(wrapped && peek('}'))) {
      if (java && (peek('class') || peek('interface') || peek('enum'))) err('Este treino usa uma classe só, com métodos static.');
      if (!java && (peek('struct') || peek('typedef'))) err('Este treino ainda não tem struct nem typedef.');
      if (!isType()) err(tokens[p].kind === 'id' && peek('(', 1) ? `Comandos soltos precisam ficar dentro de uma função. Confira "${tokens[p].text}".` : `Não era esperado "${tokens[p].text}" aqui.`);
      const s = signature();
      if (!s) {
        if (compileBodies) starters.push(declaration());
        else while (!accept(';')) if (tokens[p++].kind === 'end') err('Faltou ponto e vírgula.');
        continue;
      }
      if (!java && accept(';')) {
        if (!fns.has(s.fn.name)) fns.set(s.fn.name, s.fn);
        continue;
      }
      if (!peek('{')) expect('{');
      if (!compileBodies) {
        if (fns.get(s.fn.name)?.slots) err(`A função "${s.fn.name}" foi escrita duas vezes.`, s.at);
        fns.set(s.fn.name, { ...s.fn, slots: 1 });
        skipBody();
        continue;
      }
      const fn = fns.get(s.fn.name)!;
      scopes = [scopes[0], new Map()];
      slots = 1;
      current = fn;
      s.names.forEach((id, i) => declare(id, s.fn.params[i], s.at));
      p++;
      fn.body = block();
      fn.slots = slots;
      scopes = [scopes[0]];
      current = null;
    }
    if (wrapped) {
      expect('}');
      if (tokens[p].kind !== 'end') err('Há código depois do fim da classe.');
    }
  };
  pass(false);
  pass(true);
  for (const c of calls) if (!fns.get(c.name)!.body) err(`A função "${c.name}" foi declarada, mas falta escrever o corpo dela.`, c.line);

  const guarded = <T>(task: () => T): T => {
    depth = 0;
    try {
      return task();
    } catch (e) {
      if (e instanceof RangeError) crash('A função chamou a si mesma vezes demais. Confira o caso base da recursão.');
      throw e;
    }
  };
  const boot = () => { for (const s of starters) s([]); };

  /** Valores do teste para a memória do programa, e de volta. */
  const into = (t: Type, v: unknown): unknown => (isRef(t) ? (typeof v === 'string' ? cString(v) : { a: (v as unknown[]).map((x) => into(inner(t), x)), i: 0 }) : v);
  const back = (t: Type, v: any): unknown => (isRef(t) && v ? (!java && inner(t) === 'char' ? fromC(v) : v.a.slice(v.i).map((x: unknown) => back(inner(t), x))) : v);

  return {
    output: () => output,
    main: () => {
      const main = fns.get('main');
      if (!main?.body) throw new CodeError(java ? 'Faltou o método main: public static void main(String[] args) { … }' : 'Faltou a função main: int main() { … }', 1);
      guarded(() => {
        boot();
        invoke(main, main.params.map((t) => (isRef(t) ? { a: [], i: 0 } : 0)), 1);
      });
      return output;
    },
    call: (id, values) => {
      const fn = fns.get(id);
      if (!fn?.body) throw new CodeError(`Não encontrei a função "${id}". Mantenha o nome do enunciado.`, 1);
      if (fn.params.length !== values.length) throw new CodeError(`${id} deveria receber ${values.length} ${values.length === 1 ? 'valor' : 'valores'}, e recebe ${fn.params.length}.`, 1);
      return guarded(() => {
        steps = 0;
        boot();
        const list = values.map((v, i) => into(fn.params[i], v));
        const value = invoke(fn, list, 1);
        return { value: back(fn.returns, value), args: list.map((v, i) => back(fn.params[i], v)) };
      });
    },
  };
}
