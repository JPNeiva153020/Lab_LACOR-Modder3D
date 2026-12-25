import { PyError, parsePython, type Expr, type Param, type Stmt } from './syntax.js';

/** Número com vírgula. Os inteiros são números comuns do JavaScript. */
export class PyFloat {
  constructor(readonly value: number) {}
}
export class PyList {
  constructor(readonly items: PyValue[]) {}
}
export class PyTuple {
  constructor(readonly items: readonly PyValue[]) {}
}
export class PyRange {
  constructor(
    readonly start: number,
    readonly stop: number,
    readonly step: number,
  ) {}
  get length(): number {
    return Math.max(0, Math.ceil((this.stop - this.start) / this.step));
  }
}
export class PyDict {
  /** Chave normalizada → [chave, valor]. */
  readonly entries = new Map<string, [PyValue, PyValue]>();
}
/** Objeto do robô (motor, sensor, módulo). Só expõe o que está em attrs. */
export class PyObject {
  readonly attrs: Map<string, PyValue>;
  constructor(
    readonly type: string,
    attrs: Record<string, PyValue> = {},
    /** Como aparece no print. */
    readonly label = `<${type}>`,
  ) {
    this.attrs = new Map(Object.entries(attrs));
  }
}
class PyFunction {
  constructor(
    readonly name: string,
    readonly params: Param[],
    readonly defaults: Array<PyValue | undefined>,
    readonly body: Stmt[] | Expr,
    readonly locals: Set<string>,
    readonly scope: Scope,
  ) {}
}
/** O que uma função do robô devolve: um valor, ou passos quando ela precisa esperar o tempo passar. */
export type HostResult = PyValue | Generator<void, PyValue, void>;
export class PyHost {
  constructor(
    readonly name: string,
    /** Parâmetros aceitos. Sem valor padrão, o parâmetro é obrigatório. */
    readonly params: ReadonlyArray<string | [name: string, fallback: PyValue]>,
    readonly run: (...args: PyValue[]) => HostResult,
  ) {}
}
/** Função que recebe quantos valores vierem, como print e max. */
class PyVariadic {
  constructor(
    readonly name: string,
    readonly run: (args: PyValue[], kwargs: Map<string, PyValue>) => HostResult,
  ) {}
}

export type PyValue =
  | number
  | boolean
  | string
  | null
  | PyFloat
  | PyList
  | PyTuple
  | PyRange
  | PyDict
  | PyObject
  | PyFunction
  | PyHost
  | PyVariadic;

interface Scope {
  vars: Map<string, PyValue>;
  /** null no programa principal. */
  locals: Set<string> | null;
  parent: Scope | null;
}
type Flow = null | 'break' | 'continue' | { value: PyValue };
type Steps<T> = Generator<void, T, void>;

const MAX_ITEMS = 20_000;
const MAX_TEXT = 10_000;
const MAX_DEPTH = 50;
/** Itens vivos ao mesmo tempo: mais ou menos o que cabe na memória de um hub. */
const MAX_HEAP = 200_000;
const STEP_MS = 0.02;

const isNumber = (v: PyValue): v is number | boolean | PyFloat =>
  typeof v === 'number' || typeof v === 'boolean' || v instanceof PyFloat;
const raw = (v: number | boolean | PyFloat): number => (v instanceof PyFloat ? v.value : Number(v));

export function typeName(v: PyValue): string {
  if (v === null) return 'None';
  if (typeof v === 'boolean') return 'verdadeiro/falso';
  if (typeof v === 'number') return 'número inteiro';
  if (typeof v === 'string') return 'texto';
  if (v instanceof PyFloat) return 'número';
  if (v instanceof PyList) return 'lista';
  if (v instanceof PyTuple) return 'tupla';
  if (v instanceof PyRange) return 'range';
  if (v instanceof PyDict) return 'dicionário';
  if (v instanceof PyObject) return v.type;
  return 'função';
}

export function toNumber(v: PyValue, what = 'um número'): number {
  if (!isNumber(v)) throw new PyError(`Esperava ${what}, mas recebi ${typeName(v)}.`);
  return raw(v);
}
export const float = (value: number): PyFloat => {
  if (!Number.isFinite(value)) throw new PyError('O resultado é grande demais ou não existe.');
  return new PyFloat(value);
};
const int = (value: number): number => {
  if (!Number.isSafeInteger(value)) throw new PyError('O resultado é grande demais.');
  return value + 0;
};

const floatText = (n: number) => (Number.isInteger(n) && Math.abs(n) < 1e16 ? `${Object.is(n, -0) ? '-0' : n}.0` : String(n).replace(/e([-+]?)(\d)$/, 'e$10$2'));

export function show(v: PyValue, quoted = false, depth = 0): string {
  if (v === null) return 'None';
  if (v === true) return 'True';
  if (v === false) return 'False';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'string') return quoted ? `'${v.replaceAll('\\', '\\\\').replaceAll("'", "\\'").replaceAll('\n', '\\n')}'` : v;
  if (v instanceof PyFloat) return floatText(v.value);
  if (v instanceof PyRange) return `range(${v.start}, ${v.stop})`;
  if (v instanceof PyObject) return v.label;
  if (depth > 5) return '...';
  /** Listas compridas aparecem cortadas: ninguém lê vinte mil itens na tela. */
  const join = (items: readonly PyValue[]) =>
    items.slice(0, 100).map((i) => show(i, true, depth + 1)).join(', ') + (items.length > 100 ? ', ...' : '');
  if (v instanceof PyList) return `[${join(v.items)}]`;
  if (v instanceof PyTuple) return `(${join(v.items)}${v.items.length === 1 ? ',' : ''})`;
  if (v instanceof PyDict) {
    const pairs = [...v.entries.values()].slice(0, 100);
    return `{${pairs.map(([k, x]) => `${show(k, true, depth + 1)}: ${show(x, true, depth + 1)}`).join(', ')}${v.entries.size > 100 ? ', ...' : ''}}`;
  }
  return `<função ${v.name}>`;
}

const truthy = (v: PyValue): boolean => {
  if (v === null || v === false || v === 0 || v === '') return false;
  if (v instanceof PyFloat) return v.value !== 0;
  if (v instanceof PyList || v instanceof PyTuple) return v.items.length > 0;
  if (v instanceof PyDict) return v.entries.size > 0;
  if (v instanceof PyRange) return v.length > 0;
  return true;
};

function equal(a: PyValue, b: PyValue, depth = 0): boolean {
  if (a === b) return true;
  if (isNumber(a) && isNumber(b)) return raw(a) === raw(b);
  if (depth > 20) throw new PyError('As listas têm níveis demais para comparar.');
  if ((a instanceof PyList && b instanceof PyList) || (a instanceof PyTuple && b instanceof PyTuple)) {
    return a.items.length === b.items.length && a.items.every((x, i) => equal(x, b.items[i], depth + 1));
  }
  if (a instanceof PyDict && b instanceof PyDict) {
    return a.entries.size === b.entries.size && [...a.entries].every(([k, [, x]]) => b.entries.has(k) && equal(x, b.entries.get(k)![1], depth + 1));
  }
  return false;
}

function less(a: PyValue, b: PyValue, depth = 0): boolean {
  if (isNumber(a) && isNumber(b)) return raw(a) < raw(b);
  if (typeof a === 'string' && typeof b === 'string') return a < b;
  if (depth < 20 && ((a instanceof PyList && b instanceof PyList) || (a instanceof PyTuple && b instanceof PyTuple))) {
    const i = a.items.findIndex((x, k) => k >= b.items.length || !equal(x, b.items[k]));
    return i < 0 ? a.items.length < b.items.length : i < b.items.length && less(a.items[i], b.items[i], depth + 1);
  }
  throw new PyError(`Não dá para comparar ${typeName(a)} com ${typeName(b)}.${a === null || b === null ? ' Confira antes se o valor é None.' : ''}`);
}

function keyOf(v: PyValue): string {
  if (isNumber(v)) return `n${raw(v)}`;
  if (typeof v === 'string') return `s${v}`;
  if (v === null) return 'None';
  if (v instanceof PyTuple) return `t(${v.items.map((i) => JSON.stringify(keyOf(i))).join()})`;
  if (v instanceof PyObject) return `o${v.type}${v.label}`;
  throw new PyError(`Uma chave de dicionário não pode ser ${typeName(v)}.`);
}

function arithmetic(op: string, a: PyValue, b: PyValue): PyValue {
  if (isNumber(a) && isNumber(b)) {
    const [x, y] = [raw(a), raw(b)];
    const isFloat = a instanceof PyFloat || b instanceof PyFloat;
    const out = (value: number) => (isFloat ? float(value) : int(value));
    switch (op) {
      case '+':
        return out(x + y);
      case '-':
        return out(x - y);
      case '*':
        return out(x * y);
      case '**':
        return !isFloat && y < 0 ? float(x ** y) : out(x ** y);
      case '/':
      case '//':
      case '%':
        if (y === 0) throw new PyError('Não existe divisão por zero.');
        if (op === '/') return float(x / y);
        return out(op === '//' ? Math.floor(x / y) : x - y * Math.floor(x / y));
      default: {
        if (isFloat) throw new PyError(`A operação ${op} só funciona com números inteiros.`);
        if (op === '<<' || op === '>>') {
          if (y < 0 || y > 52) throw new PyError('O deslocamento precisa ficar entre 0 e 52.');
          return int(op === '<<' ? x * 2 ** y : Math.floor(x / 2 ** y));
        }
        const [p, q] = [BigInt(x), BigInt(y)];
        return int(Number(op === '&' ? p & q : op === '|' ? p | q : p ^ q));
      }
    }
  }
  if (op === '+') {
    if (typeof a === 'string' && typeof b === 'string') return text(a.length + b.length, () => a + b);
    if (a instanceof PyList && b instanceof PyList) return items(a.items.length + b.items.length, () => new PyList([...a.items, ...b.items]));
    if (a instanceof PyTuple && b instanceof PyTuple) return items(a.items.length + b.items.length, () => new PyTuple([...a.items, ...b.items]));
    if (typeof a === 'string' || typeof b === 'string') {
      throw new PyError(`Não dá para somar ${typeName(a)} com ${typeName(b)}. Transforme em texto com str(), ou separe por vírgula no print.`);
    }
  }
  if (op === '*') {
    const [seq, times] = typeof b === 'number' ? [a, b] : [b, a];
    if (typeof times === 'number') {
      const n = Math.max(0, times);
      if (typeof seq === 'string') return text(seq.length * n, () => seq.repeat(n));
      if (seq instanceof PyList || seq instanceof PyTuple) {
        return items(seq.items.length * n, () => {
          const all = Array.from({ length: seq.items.length * n }, (_, i) => seq.items[i % seq.items.length]);
          return seq instanceof PyList ? new PyList(all) : new PyTuple(all);
        });
      }
    }
  }
  if (op === '%' && typeof a === 'string') throw new PyError('Para montar textos, use f"valor: {variavel}".');
  throw new PyError(`Não dá para usar ${op} entre ${typeName(a)} e ${typeName(b)}.${a === null || b === null ? ' Confira antes se o valor é None.' : ''}`);
}
const text = (length: number, make: () => string): string => {
  if (length > MAX_TEXT) throw new PyError('O texto ficou grande demais.');
  return make();
};
const items = <T>(length: number, make: () => T): T => {
  if (length > MAX_ITEMS) throw new PyError('A lista ficou grande demais.');
  return make();
};

function iterate(v: PyValue): Iterable<PyValue> {
  if (v instanceof PyList || v instanceof PyTuple) return v.items;
  if (typeof v === 'string') return v;
  if (v instanceof PyDict) return [...v.entries.values()].map(([k]) => k);
  if (v instanceof PyRange) {
    return (function* () {
      for (let i = 0; i < v.length; i++) yield v.start + i * v.step;
    })();
  }
  throw new PyError(`Não dá para percorrer ${typeName(v)}.${isNumber(v) ? ' Use range() para contar.' : ''}`);
}
const collect = (v: PyValue): PyValue[] => {
  if (v instanceof PyRange && v.length > MAX_ITEMS) throw new PyError('A lista ficou grande demais.');
  return [...iterate(v)];
};
const sizeOf = (v: PyValue): number => {
  if (typeof v === 'string') return v.length;
  if (v instanceof PyList || v instanceof PyTuple) return v.items.length;
  if (v instanceof PyDict) return v.entries.size;
  if (v instanceof PyRange) return v.length;
  throw new PyError(`len() não funciona com ${typeName(v)}.`);
};

function format(v: PyValue, spec: string): string {
  if (!spec) return show(v);
  const m = /^(?:([^{}]?)([<>^]))?(\+?)(0?)(\d{0,2})(?:\.(\d{1,2}))?([dfs%]?)$/u.exec(spec);
  if (!m) throw new PyError(`Não entendi o formato “:${spec}”. Exemplos: :.2f e :5d.`);
  const [, fill, align, plus, zero, width, digits, type] = m;
  let out: string;
  if (isNumber(v) && type !== 's') {
    const n = raw(v);
    if (type === 'd' && !Number.isInteger(n)) throw new PyError('O formato :d só aceita número inteiro.');
    out = type === 'f' || type === '%' || (digits !== undefined && v instanceof PyFloat)
      ? `${(type === '%' ? n * 100 : n).toFixed(digits === undefined ? 6 : Number(digits))}${type === '%' ? '%' : ''}`
      : show(v);
    if (plus && n >= 0) out = `+${out}`;
  } else {
    if (type && type !== 's') throw new PyError(`O formato “:${spec}” precisa de um número, mas recebi ${typeName(v)}.`);
    out = digits === undefined ? show(v) : show(v).slice(0, Number(digits));
  }
  const missing = Number(width || 0) - out.length;
  if (missing <= 0) return out;
  const side = align || (isNumber(v) ? '>' : '<');
  if (zero && !align && isNumber(v)) return out.replace(/^([-+]?)/, `$1${'0'.repeat(missing)}`);
  const pad = fill || ' ';
  if (side === '<') return out + pad.repeat(missing);
  if (side === '>') return pad.repeat(missing) + out;
  return pad.repeat(Math.floor(missing / 2)) + out + pad.repeat(Math.ceil(missing / 2));
}

/** Arredonda como o Python: no meio, vai para o par. */
function bankers(n: number, digits: number): number {
  if (digits > 0) return Number(n.toFixed(digits));
  const scale = 10 ** digits;
  const scaled = n * scale;
  const floor = Math.floor(scaled);
  const rest = scaled - floor;
  const rounded = rest === 0.5 ? (floor % 2 === 0 ? floor : floor + 1) : Math.round(scaled);
  return rounded / scale;
}

export interface PythonOptions {
  /** Módulos que o programa pode importar. */
  modules?: Map<string, PyObject>;
  onPrint?: (line: string) => void;
  /** Só para random: torna a execução repetível. */
  seed?: number;
}

export type PythonStatus = { state: 'running' | 'done' } | { state: 'error'; message: string; line: number | null };

/**
 * Roda o programa do aluno aos poucos, dentro da página. Cada instrução gasta um pouco do tempo
 * simulado, então um laço sem fim nunca trava a tela.
 */
export class PythonRunner {
  status: PythonStatus = { state: 'running' };
  /** Linha que está sendo executada. */
  line = 0;
  /** true quando o passo a passo parou antes de uma linha. */
  paused = false;
  stepping = false;
  /** Relógio do programa e até onde ele pode ir neste passo da simulação. */
  nowMs = 0;
  private limitMs = 0;
  private readonly globals: Scope = { vars: new Map(), locals: null, parent: null };
  private readonly builtins = new Map<string, PyValue>();
  private readonly modules: Map<string, PyObject>;
  private readonly frames: Scope[] = [this.globals];
  /** Listas ainda em construção, para a conta de memória enxergar. */
  private readonly building: PyValue[][] = [];
  private allocated = 0;
  private program: Steps<void> | null = null;
  private random: number;

  constructor(source: string, { modules = new Map(), onPrint = () => {}, seed = 1 }: PythonOptions = {}) {
    this.modules = new Map([...this.standardModules(), ...modules]);
    this.random = seed;
    this.addBuiltins(onPrint);
    try {
      this.program = this.main(parsePython(source));
    } catch (error) {
      this.fail(error);
    }
  }

  /** Deixa passar dtMs de tempo simulado. */
  tick(dtMs: number): void {
    this.limitMs += dtMs;
    if (this.status.state !== 'running' || !this.program) return;
    try {
      if (this.program.next().done) this.status = { state: 'done' };
    } catch (error) {
      this.fail(error);
    }
  }

  /** Vai até a próxima linha do programa. */
  step(): void {
    this.stepping = true;
    this.paused = false;
  }
  resume(): void {
    this.stepping = false;
    this.paused = false;
  }

  /** Gasta tempo simulado. Usado por wait() e por comandos que demoram. */
  *wait(ms: number): Steps<PyValue> {
    this.nowMs += Math.max(0, ms);
    while (this.nowMs > this.limitMs) yield;
    return null;
  }
  /** Espera uma condição, conferida uma vez a cada passo da simulação. */
  *until(done: () => boolean): Steps<PyValue> {
    while (!done()) {
      this.nowMs = Math.max(this.nowMs, this.limitMs);
      yield;
    }
    return null;
  }

  /** Variáveis simples do programa e da função atual, para mostrar na tela. */
  variables(): Array<[name: string, value: string]> {
    const out = new Map<string, string>();
    for (const { vars } of new Set([this.globals, this.frames[this.frames.length - 1]])) {
      for (const [name, value] of vars) {
        if (value instanceof PyObject || value instanceof PyFunction || value instanceof PyHost || value instanceof PyVariadic) continue;
        if (out.size < 30) out.set(name, show(value, true).slice(0, 60));
      }
    }
    return [...out];
  }

  private fail(error: unknown): void {
    if (error instanceof PyError) this.status = { state: 'error', message: error.message, line: error.line ?? (this.line || null) };
    else if (error instanceof RangeError) this.status = { state: 'error', message: 'O programa ficou complexo demais.', line: this.line || null };
    else throw error;
  }

  private *main(body: Stmt[]): Steps<void> {
    yield* this.block(body, this.globals);
  }

  private *spend(ms = STEP_MS): Steps<void> {
    this.nowMs += ms;
    while (this.nowMs > this.limitMs) yield;
  }

  /** Conta o que foi criado e, de tempos em tempos, mede o que continua vivo. */
  private track<T extends PyValue>(value: T): T {
    this.allocated += this.weight(value);
    if (this.allocated > MAX_HEAP) this.measure();
    return value;
  }
  private weight(v: PyValue): number {
    if (typeof v === 'string') return 1 + v.length / 10;
    if (v instanceof PyList || v instanceof PyTuple) return 1 + v.items.length;
    if (v instanceof PyDict) return 1 + v.entries.size * 3;
    return 1;
  }
  private measure(): void {
    const seen = new Set<unknown>();
    const stack: PyValue[] = this.building.flat();
    const scopes: Array<Scope | null> = [...this.frames];
    const visit = (scope: Scope | null) => {
      for (let s = scope; s && !seen.has(s); s = s.parent) {
        seen.add(s);
        stack.push(...s.vars.values());
      }
    };
    scopes.forEach(visit);
    let total = 0;
    while (stack.length > 0) {
      const v = stack.pop()!;
      if (typeof v === 'object' && v !== null) {
        if (seen.has(v)) continue;
        seen.add(v);
      }
      total += this.weight(v);
      if (total > MAX_HEAP) throw new PyError('O programa usou memória demais. Confira se alguma lista cresce sem parar.');
      if (v instanceof PyList || v instanceof PyTuple) for (const item of v.items) stack.push(item);
      else if (v instanceof PyDict) for (const pair of v.entries.values()) stack.push(...pair);
      else if (v instanceof PyFunction) visit(v.scope);
    }
    this.allocated = total / 2;
  }

  private *block(body: Stmt[], scope: Scope): Steps<Flow> {
    for (const stmt of body) {
      const flow = yield* this.exec(stmt, scope);
      if (flow) return flow;
    }
    return null;
  }

  private *exec(stmt: Stmt, scope: Scope): Steps<Flow> {
    this.line = stmt.line;
    if (this.stepping) {
      this.paused = true;
      while (this.paused) yield;
    }
    yield* this.spend();
    try {
      switch (stmt.kind) {
        case 'pass':
          return null;
        case 'break':
        case 'continue':
          return stmt.kind;
        case 'expr':
          yield* this.eval(stmt.value, scope);
          return null;
        case 'assign': {
          const value = yield* this.eval(stmt.value, scope);
          for (const target of stmt.targets) yield* this.assign(target, value, scope);
          return null;
        }
        case 'augment': {
          yield* this.augment(stmt, scope);
          return null;
        }
        case 'if':
          return yield* this.block(truthy(yield* this.eval(stmt.test, scope)) ? stmt.body : stmt.orelse, scope);
        case 'while':
          while (truthy(yield* this.eval(stmt.test, scope))) {
            const flow = yield* this.block(stmt.body, scope);
            if (flow === 'break') return null;
            if (flow && flow !== 'continue') return flow;
            this.line = stmt.line;
            yield* this.spend();
          }
          return yield* this.block(stmt.orelse, scope);
        case 'for': {
          for (const value of iterate(yield* this.eval(stmt.iter, scope))) {
            yield* this.assign(stmt.target, value, scope);
            const flow = yield* this.block(stmt.body, scope);
            if (flow === 'break') return null;
            if (flow && flow !== 'continue') return flow;
            this.line = stmt.line;
            yield* this.spend();
          }
          return yield* this.block(stmt.orelse, scope);
        }
        case 'def': {
          const defaults: Array<PyValue | undefined> = [];
          for (const p of stmt.params) defaults.push(p.fallback ? yield* this.eval(p.fallback, scope) : undefined);
          this.store(stmt.name, new PyFunction(stmt.name, stmt.params, defaults, stmt.body, stmt.locals, scope), scope);
          return null;
        }
        case 'return':
          return { value: stmt.value ? yield* this.eval(stmt.value, scope) : null };
        case 'global':
          return null;
        case 'import':
          this.store(stmt.alias, this.findModule(stmt.module), scope);
          return null;
        case 'from': {
          const module = this.findModule(stmt.module);
          for (const [name, alias] of stmt.names) {
            if (name === '*') {
              for (const [key, value] of module.attrs) this.store(key, value, scope);
              continue;
            }
            const value = module.attrs.get(name);
            if (value === undefined) {
              throw new PyError(`${stmt.module} não tem “${name}”. Tem: ${[...module.attrs.keys()].join(', ')}.`);
            }
            this.store(alias, value, scope);
          }
          return null;
        }
      }
    } catch (error) {
      if (error instanceof PyError) error.line ??= this.line;
      throw error;
    }
  }

  private findModule(name: string): PyObject {
    const module = this.modules.get(name);
    if (!module) throw new PyError(`Não conheço o módulo ${name}. Tem: ${[...this.modules.keys()].join(', ')}.`);
    return module;
  }

  private store(name: string, value: PyValue, scope: Scope): void {
    const home = scope.locals && !scope.locals.has(name) ? this.globals : scope;
    home.vars.set(name, value);
  }
  private load(name: string, scope: Scope): PyValue {
    for (let s: Scope | null = scope; s; s = s.parent) {
      const value = s.vars.get(name);
      if (value !== undefined) return value;
      if (s === scope && s.locals?.has(name)) {
        throw new PyError(`A variável ${name} ainda não tem valor dentro da função. Para usar a de fora, escreva global ${name}.`);
      }
    }
    const builtin = this.builtins.get(name);
    if (builtin !== undefined) return builtin;
    const known = [...this.globals.vars.keys(), ...this.builtins.keys()].find((k) => k.toLowerCase() === name.toLowerCase());
    throw new PyError(`Não conheço o nome ${name}.${known ? ` Você quis dizer ${known}?` : ''}`);
  }

  private *augment(stmt: Extract<Stmt, { kind: 'augment' }>, scope: Scope): Steps<void> {
    const { target, op } = stmt;
    if (target.kind === 'name') {
      const before = this.load(target.name, scope);
      const by = yield* this.eval(stmt.value, scope);
      if (op === '+' && before instanceof PyList) {
        const more = collect(by);
        items(before.items.length + more.length, () => before.items.push(...more));
        this.track(before);
        return;
      }
      this.store(target.name, this.track(arithmetic(op, before, by)), scope);
    } else if (target.kind === 'index') {
      const box = yield* this.eval(target.value, scope);
      const index = yield* this.eval(target.index, scope);
      const by = yield* this.eval(stmt.value, scope);
      this.setItem(box, index, this.track(arithmetic(op, this.getItem(box, index), by)));
    } else throw new PyError('Este valor do robô não pode ser mudado assim.');
  }

  private *assign(target: Expr, value: PyValue, scope: Scope): Steps<void> {
    if (target.kind === 'name') this.store(target.name, value, scope);
    else if (target.kind === 'index') {
      const box = yield* this.eval(target.value, scope);
      this.setItem(box, yield* this.eval(target.index, scope), value);
    } else if (target.kind === 'tuple' || target.kind === 'list') {
      const values = collect(value);
      if (values.length !== target.items.length) {
        throw new PyError(`São ${target.items.length} variáveis para ${values.length} ${values.length === 1 ? 'valor' : 'valores'}.`);
      }
      for (let i = 0; i < values.length; i++) yield* this.assign(target.items[i], values[i], scope);
    } else throw new PyError('Este valor do robô não pode ser mudado assim.');
  }

  private position(index: PyValue, length: number): number {
    if (typeof index !== 'number') throw new PyError('A posição precisa ser um número inteiro.');
    const at = index < 0 ? index + length : index;
    if (at < 0 || at >= length) throw new PyError(`A posição ${index} não existe: são ${length} itens, a partir do 0.`);
    return at;
  }
  private getItem(box: PyValue, index: PyValue): PyValue {
    if (box instanceof PyDict) {
      const entry = box.entries.get(keyOf(index));
      if (!entry) throw new PyError(`O dicionário não tem a chave ${show(index, true)}.`);
      return entry[1];
    }
    if (box instanceof PyList || box instanceof PyTuple) return box.items[this.position(index, box.items.length)];
    if (typeof box === 'string') return box[this.position(index, box.length)];
    if (box instanceof PyRange) return box.start + this.position(index, box.length) * box.step;
    throw new PyError(`Não dá para usar [ ] em ${typeName(box)}.`);
  }
  private setItem(box: PyValue, index: PyValue, value: PyValue): void {
    if (box instanceof PyDict) {
      items(box.entries.size + 1, () => box.entries.set(keyOf(index), [index, value]));
      this.allocated += 3;
      if (this.allocated > MAX_HEAP) this.measure();
    } else if (box instanceof PyList) box.items[this.position(index, box.items.length)] = value;
    else throw new PyError(`Não dá para trocar um item de ${typeName(box)}.`);
  }

  private *many(nodes: Expr[], scope: Scope): Steps<PyValue[]> {
    const out: PyValue[] = [];
    this.building.push(out);
    try {
      for (const node of nodes) out.push(yield* this.eval(node, scope));
    } finally {
      this.building.splice(this.building.indexOf(out), 1);
    }
    return out;
  }

  private *eval(node: Expr, scope: Scope): Steps<PyValue> {
    yield* this.spend(STEP_MS / 4);
    switch (node.kind) {
      case 'int':
      case 'str':
      case 'const':
        return node.value;
      case 'float':
        return new PyFloat(node.value);
      case 'name':
        return this.load(node.name, scope);
      case 'fstr': {
        let out = '';
        for (const part of node.parts) {
          out += typeof part === 'string' ? part : format(yield* this.eval(part.expr, scope), part.spec);
          text(out.length, () => out);
        }
        return this.track(out);
      }
      case 'list':
        return this.track(new PyList(yield* this.many(node.items, scope)));
      case 'tuple':
        return this.track(new PyTuple(yield* this.many(node.items, scope)));
      case 'dict': {
        const dict = new PyDict();
        const flat = yield* this.many(node.entries.flat(), scope);
        for (let i = 0; i < flat.length; i += 2) dict.entries.set(keyOf(flat[i]), [flat[i], flat[i + 1]]);
        return this.track(dict);
      }
      case 'comp':
        return yield* this.comprehension(node, scope);
      case 'unary': {
        const value = yield* this.eval(node.value, scope);
        if (node.op === 'not') return !truthy(value);
        if (!isNumber(value)) throw new PyError(`Não dá para usar ${node.op} em ${typeName(value)}.`);
        if (node.op === '~') return arithmetic('-', arithmetic('*', value, -1), 1);
        return node.op === '-' ? arithmetic('*', value, -1) : arithmetic('*', value, 1);
      }
      case 'binary': {
        const left = yield* this.eval(node.left, scope);
        const right = yield* this.eval(node.right, scope);
        return this.track(arithmetic(node.op, left, right));
      }
      case 'logic': {
        const left = yield* this.eval(node.left, scope);
        return truthy(left) === (node.op === 'or') ? left : yield* this.eval(node.right, scope);
      }
      case 'compare': {
        let left = yield* this.eval(node.first, scope);
        for (const { op, value } of node.rest) {
          const right = yield* this.eval(value, scope);
          if (!this.compare(op, left, right)) return false;
          left = right;
        }
        return true;
      }
      case 'cond':
        return yield* this.eval(truthy(yield* this.eval(node.test, scope)) ? node.yes : node.no, scope);
      case 'lambda': {
        const defaults: Array<PyValue | undefined> = [];
        for (const p of node.params) defaults.push(p.fallback ? yield* this.eval(p.fallback, scope) : undefined);
        return new PyFunction('lambda', node.params, defaults, node.body, new Set(node.params.map((p) => p.name)), scope);
      }
      case 'attr':
        return this.attribute(yield* this.eval(node.value, scope), node.name);
      case 'index': {
        const box = yield* this.eval(node.value, scope);
        return this.getItem(box, yield* this.eval(node.index, scope));
      }
      case 'slice':
        return yield* this.slice(node, scope);
      case 'call': {
        const fn = yield* this.eval(node.fn, scope);
        const args = yield* this.many(node.args, scope);
        const kwargs = new Map<string, PyValue>();
        for (const [name, value] of node.kwargs) kwargs.set(name, yield* this.eval(value, scope));
        return yield* this.call(fn, args, kwargs, node.line);
      }
    }
  }

  private compare(op: string, a: PyValue, b: PyValue): boolean {
    switch (op) {
      case '==':
        return equal(a, b);
      case '!=':
        return !equal(a, b);
      case 'is':
        return a === b;
      case 'is not':
        return a !== b;
      case '<':
        return less(a, b);
      case '>':
        return less(b, a);
      case '<=':
        return !less(b, a);
      case '>=':
        return !less(a, b);
      default: {
        const inside =
          b instanceof PyDict
            ? b.entries.has(keyOf(a))
            : typeof b === 'string' && typeof a === 'string'
              ? b.includes(a)
              : b instanceof PyRange
                ? typeof a === 'number' && a >= Math.min(b.start, b.stop) && collect(b).includes(a)
                : collect(b).some((x) => equal(x, a));
        return inside === (op === 'in');
      }
    }
  }

  private *comprehension(node: Extract<Expr, { kind: 'comp' }>, scope: Scope): Steps<PyValue> {
    const inner: Scope = { vars: new Map(), locals: new Set(targetNames(node.target)), parent: scope };
    const out: PyValue[] = [];
    this.building.push(out);
    this.frames.push(inner);
    try {
      loop: for (const value of iterate(yield* this.eval(node.iter, scope))) {
        yield* this.assign(node.target, value, inner);
        for (const test of node.conditions) if (!truthy(yield* this.eval(test, inner))) continue loop;
        const item = yield* this.eval(node.item, inner);
        items(out.length + 1, () => out.push(item));
      }
    } finally {
      this.frames.splice(this.frames.lastIndexOf(inner), 1);
      this.building.splice(this.building.indexOf(out), 1);
    }
    return this.track(new PyList(out));
  }

  private *slice(node: Extract<Expr, { kind: 'slice' }>, scope: Scope): Steps<PyValue> {
    const box = yield* this.eval(node.value, scope);
    const parts: Array<number | undefined> = [];
    for (const part of [node.from, node.to, node.step]) {
      const value = part ? yield* this.eval(part, scope) : null;
      if (value !== null && typeof value !== 'number') throw new PyError('Os limites do corte precisam ser números inteiros.');
      parts.push(value ?? undefined);
    }
    const [from, to, step = 1] = parts;
    if (step === 0) throw new PyError('O passo do corte não pode ser zero.');
    const all = typeof box === 'string' ? [...box] : box instanceof PyList || box instanceof PyTuple ? box.items : null;
    if (!all) throw new PyError(`Não dá para cortar ${typeName(box)}.`);
    const picked: PyValue[] = [];
    const clamp = (i: number, low: number, high: number) => Math.max(low, Math.min(high, i < 0 ? i + all.length : i));
    if (step > 0) {
      for (let i = clamp(from ?? 0, 0, all.length); i < clamp(to ?? all.length, 0, all.length); i += step) picked.push(all[i]);
    } else {
      const end = to === undefined ? -1 : clamp(to, -1, all.length - 1);
      for (let i = clamp(from ?? all.length - 1, -1, all.length - 1); i > end; i += step) picked.push(all[i]);
    }
    return this.track(typeof box === 'string' ? picked.join('') : box instanceof PyList ? new PyList(picked) : new PyTuple(picked));
  }

  private *call(fn: PyValue, args: PyValue[], kwargs: Map<string, PyValue>, line: number): Steps<PyValue> {
    if (fn instanceof PyVariadic) return yield* this.host(fn.run(args, kwargs));
    if (fn instanceof PyHost) {
      const spec = fn.params.map((p) => (typeof p === 'string' ? ([p, undefined] as const) : p));
      return yield* this.host(fn.run(...this.bind(fn.name, spec, args, kwargs)));
    }
    if (!(fn instanceof PyFunction)) throw new PyError(`${typeName(fn)} não é uma função: tire os parênteses.`);
    if (this.frames.length > MAX_DEPTH) throw new PyError(`A função ${fn.name} chamou a si mesma vezes demais.`);
    const values = this.bind(fn.name, fn.params.map((p, i) => [p.name, fn.defaults[i]] as const), args, kwargs);
    const scope: Scope = { vars: new Map(fn.params.map((p, i) => [p.name, values[i]])), locals: fn.locals, parent: fn.scope };
    this.frames.push(scope);
    try {
      if (!Array.isArray(fn.body)) return yield* this.eval(fn.body, scope);
      const flow = yield* this.block(fn.body, scope);
      return flow && typeof flow === 'object' ? flow.value : null;
    } finally {
      this.frames.splice(this.frames.lastIndexOf(scope), 1);
      this.line = line;
    }
  }
  private *host(result: HostResult): Steps<PyValue> {
    if (result !== null && typeof result === 'object' && 'next' in result) return yield* result;
    return this.track(result as PyValue);
  }
  private bind(
    name: string,
    params: ReadonlyArray<readonly [string, PyValue | undefined]>,
    args: PyValue[],
    kwargs: Map<string, PyValue>,
  ): PyValue[] {
    if (args.length > params.length) {
      throw new PyError(
        params.length === 0
          ? `${name}() não recebe nenhum valor.`
          : `${name}() recebe no máximo ${params.length} ${params.length === 1 ? 'valor' : 'valores'}, mas vieram ${args.length}.`,
      );
    }
    for (const key of kwargs.keys()) {
      const at = params.findIndex(([p]) => p === key);
      if (at < 0) throw new PyError(`${name}() não tem o parâmetro ${key}.`);
      if (at < args.length) throw new PyError(`${name}() recebeu ${key} duas vezes.`);
    }
    return params.map(([key, fallback], i) => {
      const value = i < args.length ? args[i] : (kwargs.get(key) ?? (kwargs.has(key) ? null : fallback));
      if (value === undefined) throw new PyError(`Falta o valor de ${key} em ${name}().`);
      return value;
    });
  }

  private attribute(value: PyValue, name: string): PyValue {
    if (value instanceof PyObject) {
      const found = value.attrs.get(name);
      if (found !== undefined) return found;
      throw new PyError(`${value.type} não tem “${name}”. Tem: ${[...value.attrs.keys()].join(', ')}.`);
    }
    const method =
      value instanceof PyList
        ? this.listMethod(value, name)
        : value instanceof PyDict
          ? this.dictMethod(value, name)
          : typeof value === 'string'
            ? this.textMethod(value, name)
            : value instanceof PyTuple
              ? this.tupleMethod(value, name)
              : null;
    if (!method) throw new PyError(`${typeName(value)} não tem “${name}”.${value === null ? ' Confira antes se o valor é None.' : ''}`);
    return method;
  }
  private tupleMethod({ items: all }: PyTuple | PyList, name: string): PyHost | null {
    if (name === 'count') return new PyHost(name, ['valor'], (x) => all.filter((i) => equal(i, x)).length);
    if (name === 'index') {
      return new PyHost(name, ['valor'], (x) => {
        const at = all.findIndex((i) => equal(i, x));
        if (at < 0) throw new PyError(`${show(x, true)} não está na lista.`);
        return at;
      });
    }
    return null;
  }
  private listMethod(list: PyList, name: string): PyValue | null {
    const all = list.items;
    const grow = (more: PyValue[], at = all.length) => {
      items(all.length + more.length, () => all.splice(at, 0, ...more));
      this.allocated += more.length;
      if (this.allocated > MAX_HEAP) this.measure();
      return null;
    };
    switch (name) {
      case 'append':
        return new PyHost(name, ['valor'], (x) => grow([x]));
      case 'extend':
        return new PyHost(name, ['valores'], (x) => grow(collect(x)));
      case 'insert':
        return new PyHost(name, ['posicao', 'valor'], (at, x) => grow([x], toNumber(at)));
      case 'pop':
        return new PyHost(name, [['posicao', -1]], (at) => {
          if (all.length === 0) throw new PyError('A lista já está vazia.');
          return all.splice(this.position(at, all.length), 1)[0];
        });
      case 'remove':
        return new PyHost(name, ['valor'], (x) => {
          const at = all.findIndex((i) => equal(i, x));
          if (at < 0) throw new PyError(`${show(x, true)} não está na lista.`);
          all.splice(at, 1);
          return null;
        });
      case 'clear':
        return new PyHost(name, [], () => {
          all.length = 0;
          return null;
        });
      case 'copy':
        return new PyHost(name, [], () => new PyList([...all]));
      case 'reverse':
        return new PyHost(name, [], () => {
          all.reverse();
          return null;
        });
      case 'sort':
        return new PyHost(name, [['reverse', false]], (reverse) => {
          sort(all, truthy(reverse));
          return null;
        });
      default:
        return this.tupleMethod(list, name);
    }
  }
  private dictMethod(dict: PyDict, name: string): PyValue | null {
    const pairs = () => [...dict.entries.values()];
    switch (name) {
      case 'get':
        return new PyHost(name, ['chave', ['padrao', null]], (k, fallback) => dict.entries.get(keyOf(k))?.[1] ?? fallback);
      case 'keys':
        return new PyHost(name, [], () => new PyList(pairs().map(([k]) => k)));
      case 'values':
        return new PyHost(name, [], () => new PyList(pairs().map(([, v]) => v)));
      case 'items':
        return new PyHost(name, [], () => new PyList(pairs().map((p) => new PyTuple(p))));
      case 'pop':
        return new PyHost(name, ['chave', ['padrao', null]], (k, fallback) => {
          const value = dict.entries.get(keyOf(k))?.[1] ?? fallback;
          dict.entries.delete(keyOf(k));
          return value;
        });
      default:
        return null;
    }
  }
  private textMethod(value: string, name: string): PyValue | null {
    const str = (v: PyValue) => {
      if (typeof v !== 'string') throw new PyError(`Esperava um texto, mas recebi ${typeName(v)}.`);
      return v;
    };
    switch (name) {
      case 'upper':
        return new PyHost(name, [], () => value.toUpperCase());
      case 'lower':
        return new PyHost(name, [], () => value.toLowerCase());
      case 'strip':
        return new PyHost(name, [], () => value.trim());
      case 'startswith':
        return new PyHost(name, ['texto'], (x) => value.startsWith(str(x)));
      case 'endswith':
        return new PyHost(name, ['texto'], (x) => value.endsWith(str(x)));
      case 'find':
        return new PyHost(name, ['texto'], (x) => value.indexOf(str(x)));
      case 'split':
        return new PyHost(name, [['separador', null]], (by) => {
          if (by === '') throw new PyError('O separador não pode ser vazio.');
          return new PyList(by === null ? value.trim().split(/\s+/).filter(Boolean) : value.split(str(by)));
        });
      case 'join':
        return new PyHost(name, ['textos'], (all) => {
          const parts = collect(all).map(str);
          return text(parts.reduce((n, p) => n + p.length + value.length, 0), () => parts.join(value));
        });
      case 'replace':
        return new PyHost(name, ['de', 'para'], (from, to) => {
          const parts = value.split(str(from));
          return text(value.length + parts.length * str(to).length, () => parts.join(str(to)));
        });
      case 'format':
        throw new PyError('Para montar textos, use f"valor: {variavel}".');
      default:
        return null;
    }
  }

  private addBuiltins(onPrint: (line: string) => void): void {
    const add = (name: string, params: PyHost['params'], run: PyHost['run']) => this.builtins.set(name, new PyHost(name, params, run));
    const many = (name: string, run: PyVariadic['run']) => this.builtins.set(name, new PyVariadic(name, run));
    const runner = this;
    let pending = '';
    many('print', (args, kwargs) => {
      const { sep = ' ', end = '\n' } = Object.fromEntries(kwargs) as Record<string, PyValue>;
      if ([...kwargs.keys()].some((k) => k !== 'sep' && k !== 'end')) throw new PyError('print() só aceita sep e end como nomes.');
      const lines = (pending + args.map((a) => show(a)).join(show(sep)) + show(end)).slice(0, MAX_TEXT).split('\n');
      pending = lines.pop()!;
      for (const line of lines) onPrint(line.slice(0, 200));
      return runner.wait(1);
    });
    add('len', ['valor'], (v) => sizeOf(v));
    many('range', (args) => {
      if (args.length < 1 || args.length > 3 || args.some((a) => typeof a !== 'number')) {
        throw new PyError('range() recebe de um a três números inteiros.');
      }
      const [a, b, step = 1] = args as number[];
      if (step === 0) throw new PyError('O passo do range não pode ser zero.');
      return args.length === 1 ? new PyRange(0, a, 1) : new PyRange(a, b, step);
    });
    add('abs', ['numero'], (v) => (v instanceof PyFloat ? float(Math.abs(v.value)) : Math.abs(toNumber(v))));
    for (const [name, wins] of [['min', less], ['max', (a: PyValue, b: PyValue) => less(b, a)]] as const) {
      many(name, (args) => {
        const all = args.length === 1 ? collect(args[0]) : args;
        if (all.length === 0) throw new PyError(`${name}() precisa de pelo menos um valor.`);
        return all.reduce((best, x) => (wins(x, best) ? x : best));
      });
    }
    add('sum', ['valores', ['inicio', 0]], (v, start) => collect(v).reduce((a, b) => arithmetic('+', a, b), start));
    add('round', ['numero', ['casas', null]], (v, digits) => {
      const n = toNumber(v);
      if (digits === null) return int(bankers(n, 0));
      return v instanceof PyFloat ? float(bankers(n, Math.min(12, toNumber(digits)))) : int(bankers(n, Math.min(0, toNumber(digits))));
    });
    add('int', [['valor', 0]], (v) => {
      if (typeof v === 'string') {
        if (!/^\s*[-+]?\d+\s*$/.test(v)) throw new PyError(`O texto ${show(v, true)} não é um número inteiro.`);
        return int(Number(v));
      }
      return int(Math.trunc(toNumber(v)));
    });
    add('float', [['valor', 0]], (v) => {
      if (typeof v !== 'string') return float(toNumber(v));
      if (!/^\s*[-+]?(\d+\.?\d*|\.\d+)\s*$/.test(v)) throw new PyError(`O texto ${show(v, true)} não é um número.`);
      return float(Number(v));
    });
    add('str', [['valor', '']], (v) => show(v).slice(0, MAX_TEXT));
    add('bool', [['valor', false]], (v) => truthy(v));
    add('list', [['valores', new PyTuple([])]], (v) => new PyList(collect(v)));
    add('tuple', [['valores', new PyTuple([])]], (v) => new PyTuple(collect(v)));
    add('sorted', ['valores', ['reverse', false]], (v, reverse) => new PyList(sort(collect(v), truthy(reverse))));
    add('reversed', ['valores'], (v) => new PyList(collect(v).reverse()));
    add('enumerate', ['valores', ['start', 0]], (v, start) =>
      new PyList(collect(v).map((x, i) => new PyTuple([toNumber(start) + i, x]))),
    );
    many('zip', (args) => {
      const all = args.map(collect);
      const size = all.length > 0 ? Math.min(...all.map((a) => a.length)) : 0;
      return new PyList(Array.from({ length: size }, (_, i) => new PyTuple(all.map((a) => a[i]))));
    });
    add('any', ['valores'], (v) => collect(v).some(truthy));
    add('all', ['valores'], (v) => collect(v).every(truthy));
    add('input', [['texto', '']], () => {
      throw new PyError('O robô não tem teclado: input() não funciona aqui.');
    });
  }

  private standardModules(): Array<[string, PyObject]> {
    const one = (name: string, run: (n: number) => number) =>
      new PyHost(name, ['x'], (x) => {
        const value = run(toNumber(x));
        if (Number.isNaN(value)) throw new PyError(`${name}() não existe para ${show(x)}.`);
        return float(value);
      });
    const whole = (name: string, run: (n: number) => number) => new PyHost(name, ['x'], (x) => int(run(toNumber(x))));
    const math = new PyObject('math', {
      pi: new PyFloat(Math.PI),
      ...Object.fromEntries(
        (['sqrt', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'exp'] as const).map((n) => [n, one(n, Math[n])]),
      ),
      radians: one('radians', (x) => (x * Math.PI) / 180),
      degrees: one('degrees', (x) => (x * 180) / Math.PI),
      floor: whole('floor', Math.floor),
      ceil: whole('ceil', Math.ceil),
      atan2: new PyHost('atan2', ['y', 'x'], (y, x) => float(Math.atan2(toNumber(y), toNumber(x)))),
      pow: new PyHost('pow', ['x', 'y'], (x, y) => float(toNumber(x) ** toNumber(y))),
    });
    const next = () => {
      // xorshift: repetível, para o mesmo teste dar sempre o mesmo resultado
      this.random ^= this.random << 13;
      this.random ^= this.random >>> 17;
      this.random ^= this.random << 5;
      return (this.random >>> 0) / 2 ** 32;
    };
    const random = new PyObject('random', {
      random: new PyHost('random', [], () => float(next())),
      randint: new PyHost('randint', ['a', 'b'], (a, b) => {
        const [low, high] = [toNumber(a), toNumber(b)];
        if (high < low) throw new PyError('randint(a, b) precisa de a menor ou igual a b.');
        return int(Math.floor(low + next() * (high - low + 1)));
      }),
      choice: new PyHost('choice', ['valores'], (v) => {
        const all = collect(v);
        if (all.length === 0) throw new PyError('A lista está vazia.');
        return all[Math.floor(next() * all.length)];
      }),
    });
    return [
      ['math', math],
      ['umath', math],
      ['random', random],
      ['urandom', random],
    ];
  }
}

function targetNames(target: Expr): string[] {
  if (target.kind === 'name') return [target.name];
  return target.kind === 'tuple' || target.kind === 'list' ? target.items.flatMap(targetNames) : [];
}

function sort(all: PyValue[], reverse: boolean): PyValue[] {
  all.sort((a, b) => (less(a, b) ? -1 : less(b, a) ? 1 : 0));
  return reverse ? all.reverse() : all;
}
