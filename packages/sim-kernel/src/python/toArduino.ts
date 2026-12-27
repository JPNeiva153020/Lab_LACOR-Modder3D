import { PyError, parsePython, type Expr, type Stmt } from './syntax.js';

/** Tipos do C++ que o tradutor usa. "list" é uma lista fixa de números. */
type Type = 'long' | 'float' | 'bool' | 'String' | 'void' | 'servo' | 'list';

export type PythonToArduinoResult =
  | { ok: true; code: string; /** Linha do C++ (a partir de 1) → linha do Python. */ lines: number[] }
  | { ok: false; error: string; line: number | null };

const RETURNS: Record<string, Type> = {
  digitalRead: 'long', analogRead: 'long', millis: 'long', micros: 'long', pulseIn: 'long', random: 'long', map: 'long',
  pinMode: 'void', digitalWrite: 'void', analogWrite: 'void', delay: 'void', delayMicroseconds: 'void', tone: 'void', noTone: 'void',
};
const CONSTANTS = /^(?:HIGH|LOW|INPUT|OUTPUT|INPUT_PULLUP|LED_BUILTIN|A[0-5])$/;
/** Nomes que o C++ guarda para si. */
const RESERVED = new Set('int long float double bool char void unsigned signed short const static struct class enum switch case default do goto new delete this public private protected template typename union volatile register extern sizeof namespace using true false byte word String Serial Servo auto operator inline friend virtual throw try catch'.split(' '));

const identifier = (name: string): string => {
  const plain = name.normalize('NFD').replace(/\p{M}/gu, '').replace(/[^A-Za-z0-9_]/g, '_');
  return RESERVED.has(plain) ? `${plain}_` : plain;
};
const text = (value: string) => `"${value.replace(/[\\"]/g, '\\$&').replace(/\n/g, '\\n')}"`;
const widen = (a: Type | undefined, b: Type): Type => {
  if (!a || a === b) return b;
  if (a === 'String' || b === 'String') return 'String';
  if (a === 'float' || b === 'float') return 'float';
  return 'long';
};

type Scope = Map<string, Type>;
interface Fn {
  stmt: Extract<Stmt, { kind: 'def' }>;
  params: Type[];
  returns: Type;
  scope: Scope;
}

/** Traduz Python simples, com as funções do Arduino, para o C++ que a placa roda. */
class Translator {
  private globals: Scope = new Map();
  private sizes = new Map<string, number>();
  private fns = new Map<string, Fn>();
  private servos: string[] = [];
  private usesSerial = false;
  private scope: Scope | null = null;
  private fn: Fn | null = null;
  private out: string[] = [];
  private lines: number[] = [];
  private loops = 0;

  constructor(private readonly program: Stmt[]) {}

  run(): { code: string; lines: number[] } {
    const top: Stmt[] = [];
    for (const s of this.program) {
      if (s.kind === 'def') {
        if (this.fns.has(s.name)) throw new PyError(`A função “${s.name}” aparece duas vezes.`, s.line);
        if (s.params.some((p) => p.fallback)) throw new PyError('Parâmetro com valor pronto (x=1) ainda não funciona aqui.', s.line);
        this.fns.set(s.name, { stmt: s, params: s.params.map(() => 'long'), returns: 'void', scope: new Map() });
      } else if (s.kind === 'import' || s.kind === 'from') {
        throw new PyError('Aqui não precisa de import: pinMode, digitalRead e as outras funções já estão prontas.', s.line);
      } else top.push(s);
    }
    if (!this.fns.has('loop') && !top.some((s) => s.kind === 'while')) {
      throw new PyError('Falta a função loop. Comece com: def loop():', this.program[0]?.line ?? 1);
    }
    // Os tipos de uma função dependem dos da outra: três passadas bastam para programas de aluno
    for (let pass = 0; pass < 3; pass++) {
      this.emitAll(top);
      if (pass < 2) this.loops = 0;
    }
    const lead = [
      '// Traduzido do seu Python',
      ...(this.servos.length ? ['#include <Servo.h>'] : []),
      ...[...this.globals].map(([name, type]) =>
        type === 'servo' ? `Servo ${identifier(name)};` : type === 'list' ? `long ${identifier(name)}[${this.sizes.get(name)}];` : `${type} ${identifier(name)};`,
      ),
    ];
    return { code: [...lead, ...this.out, ''].join('\n'), lines: [...lead.map(() => 1), ...this.lines] };
  }

  private emitAll(top: Stmt[]): void {
    this.out = [];
    this.lines = [];
    this.servos = [];
    const setup = this.fns.get('setup');
    // Primeiro o que está fora das funções, para saber os tipos das variáveis de todos
    const outside = this.capture(() => this.block(top, 1));
    const inside = [...this.fns.values()].filter((f) => f.stmt.name !== 'setup').map((f) => this.capture(() => this.define(f)));
    const start = setup ? this.capture(() => this.body(setup)) : { out: [], lines: [] };
    for (const part of inside) this.append(part);
    const first = setup?.stmt.line ?? 1;
    this.put('void setup() {', first);
    if (this.usesSerial) this.put('  Serial.begin(9600);', first);
    this.append(outside);
    this.append(start);
    this.put('}', first);
    if (!this.fns.has('loop')) this.put('void loop() {}', first);
  }

  private capture(task: () => void): { out: string[]; lines: number[] } {
    const [out, lines] = [this.out, this.lines];
    this.out = [];
    this.lines = [];
    task();
    const made = { out: this.out, lines: this.lines };
    this.out = out;
    this.lines = lines;
    return made;
  }
  private append(part: { out: string[]; lines: number[] }): void {
    this.out.push(...part.out);
    this.lines.push(...part.lines);
  }
  private put(code: string, line: number): void {
    this.out.push(code);
    this.lines.push(line);
  }

  private body(fn: Fn): void {
    [this.fn, this.scope] = [fn, fn.scope];
    const params = new Set(fn.stmt.params.map((p) => p.name));
    fn.stmt.params.forEach((p, i) => fn.scope.set(p.name, fn.params[i]));
    const inner = this.capture(() => this.block(fn.stmt.body, 1));
    for (const [name, type] of fn.scope) {
      if (params.has(name)) continue;
      if (type === 'list' || type === 'servo') throw new PyError(`Crie “${name}” fora das funções, no começo do programa.`, fn.stmt.line);
      this.put(`  ${type} ${identifier(name)} = ${type === 'String' ? '""' : '0'};`, fn.stmt.line);
    }
    this.append(inner);
    [this.fn, this.scope] = [null, null];
  }

  private define(fn: Fn): void {
    const inner = this.capture(() => this.body(fn));
    const params = fn.stmt.params.map((p, i) => `${fn.params[i]} ${identifier(p.name)}`).join(', ');
    this.put(`${fn.returns} ${identifier(fn.stmt.name)}(${params}) {`, fn.stmt.line);
    this.append(inner);
    this.put('}', fn.stmt.line);
  }

  private block(body: Stmt[], depth: number): void {
    for (const s of body) this.statement(s, depth);
  }

  private typeOf(name: string): Type | undefined {
    return this.scope?.get(name) ?? this.globals.get(name);
  }

  private assign(target: Expr, value: string, type: Type, line: number, pad: string): void {
    if (target.kind === 'index' && target.value.kind === 'name') {
      this.put(`${pad}${this.expr(target)} = ${value};`, line);
      return;
    }
    if (target.kind !== 'name') throw new PyError('Só dá para guardar valor em uma variável por vez.', line);
    const { name } = target;
    if (CONSTANTS.test(name) || RETURNS[name] || this.fns.has(name)) throw new PyError(`“${name}” já tem um uso no Arduino. Escolha outro nome para a variável.`, line);
    if (type === 'void') throw new PyError('Esta função não devolve valor para guardar.', line);
    const local = this.fn?.stmt.locals.has(name);
    if (local && this.globals.has(name)) {
      throw new PyError(`Para mudar “${name}” aqui dentro, escreva global ${name} no começo da função.`, line);
    }
    const scope = local ? this.scope! : this.globals;
    if (this.fn && !local && !scope.has(name)) throw new PyError(`Crie “${name}” fora das funções antes de usar global.`, line);
    scope.set(name, widen(scope.get(name), type));
    this.put(`${pad}${identifier(name)} = ${value};`, line);
  }

  private statement(s: Stmt, depth: number): void {
    const pad = '  '.repeat(depth);
    switch (s.kind) {
      case 'pass':
      case 'global':
        return;
      case 'break':
      case 'continue':
        return this.put(`${pad}${s.kind};`, s.line);
      case 'expr':
        if (s.value.kind === 'str') return;
        if (s.value.kind === 'call' && s.value.fn.kind === 'name' && s.value.fn.name === 'print') return this.print(s.value, pad);
        return this.put(`${pad}${this.expr(s.value)};`, s.line);
      case 'assign': {
        if (s.targets.length !== 1) throw new PyError('Guarde o valor em uma variável por vez.', s.line);
        const [target] = s.targets;
        if (s.value.kind === 'call' && s.value.fn.kind === 'name' && s.value.fn.name === 'Servo') {
          if (target.kind !== 'name' || this.fn) throw new PyError('Crie o servo fora das funções: garra = Servo(9)', s.line);
          this.globals.set(target.name, 'servo');
          this.servos.push(target.name);
          if (s.value.args[0]) this.put(`${pad}${identifier(target.name)}.attach(${this.expr(s.value.args[0])});`, s.line);
          return;
        }
        if (s.value.kind === 'list' || s.value.kind === 'tuple') {
          if (target.kind !== 'name' || this.fn) throw new PyError('Crie a lista fora das funções, no começo do programa.', s.line);
          if (s.value.items.length === 0) throw new PyError('A lista precisa ter pelo menos um número.', s.line);
          this.globals.set(target.name, 'list');
          this.sizes.set(target.name, s.value.items.length);
          s.value.items.forEach((item, i) => this.put(`${pad}${identifier(target.name)}[${i}] = ${this.expr(item)};`, s.line));
          return;
        }
        return this.assign(target, this.expr(s.value), this.type(s.value), s.line, pad);
      }
      case 'augment': {
        const op = s.op.replace('=', '');
        return this.statement({ kind: 'assign', line: s.line, targets: [s.target], value: { kind: 'binary', op, left: s.target, right: s.value, line: s.line } }, depth);
      }
      case 'if':
        this.put(`${pad}if (${this.expr(s.test)}) {`, s.line);
        this.block(s.body, depth + 1);
        if (s.orelse.length) {
          this.put(`${pad}} else {`, s.orelse[0].line);
          this.block(s.orelse, depth + 1);
        }
        return this.put(`${pad}}`, s.line);
      case 'while':
        if (s.orelse.length) throw new PyError('while com else não funciona aqui.', s.line);
        this.put(`${pad}while (${this.expr(s.test)}) {`, s.line);
        this.block(s.body, depth + 1);
        return this.put(`${pad}}`, s.line);
      case 'for':
        return this.loop(s, depth, pad);
      case 'return': {
        if (!this.fn) throw new PyError('return só vale dentro de uma função.', s.line);
        if (!s.value) return this.put(`${pad}return;`, s.line);
        const code = this.expr(s.value);
        const type = this.type(s.value);
        this.fn.returns = this.fn.returns === 'void' ? type : widen(this.fn.returns, type);
        return this.put(`${pad}return ${code};`, s.line);
      }
      case 'def':
        throw new PyError('Crie a função fora das outras.', s.line);
      default:
        throw new PyError('Este comando não funciona no Arduino.', s.line);
    }
  }

  private loop(s: Extract<Stmt, { kind: 'for' }>, depth: number, pad: string): void {
    if (s.target.kind !== 'name' || s.orelse.length) throw new PyError('Use um for simples: for i in range(3):', s.line);
    const name = s.target.name;
    const scope = this.fn?.stmt.locals.has(name) ? this.scope! : this.globals;
    scope.set(name, widen(scope.get(name), 'long'));
    const v = identifier(name);
    const counter = `i_${++this.loops}`;
    if (s.iter.kind === 'name' && this.typeOf(s.iter.name) === 'list') {
      this.put(`${pad}for (int ${counter} = 0; ${counter} < ${this.sizes.get(s.iter.name)}; ${counter}++) {`, s.line);
      this.put(`${pad}  ${v} = ${identifier(s.iter.name)}[${counter}];`, s.line);
    } else {
      if (s.iter.kind !== 'call' || s.iter.fn.kind !== 'name' || s.iter.fn.name !== 'range') throw new PyError('Use for com range ou com uma lista de números.', s.line);
      const args = s.iter.args;
      if (args.length < 1 || args.length > 3) throw new PyError('range recebe de 1 a 3 números.', s.line);
      const code = args.map((a) => this.expr(a));
      const step = args[2];
      const down = step?.kind === 'unary' && step.op === '-';
      if (step && !down && step.kind !== 'int') throw new PyError('No range, escreva o passo como um número.', s.line);
      const [from, to] = code.length === 1 ? ['0', code[0]] : code;
      this.put(`${pad}for (long ${counter} = ${from}; ${counter} ${down ? '>' : '<'} ${to}; ${counter} += ${code[2] ?? '1'}) {`, s.line);
      this.put(`${pad}  ${v} = ${counter};`, s.line);
    }
    this.block(s.body, depth + 1);
    this.put(`${pad}}`, s.line);
  }

  private print(call: Extract<Expr, { kind: 'call' }>, pad: string): void {
    this.usesSerial = true;
    const parts: string[] = [];
    let ending = 'println';
    let last = '';
    for (const [name, value] of call.kwargs) {
      if (name !== 'end' || value.kind !== 'str' || value.value === '\n') throw new PyError('No print, só end="" é aceito.', call.line);
      ending = 'print';
      last = value.value;
    }
    call.args.forEach((arg, i) => {
      if (i > 0) parts.push('" "');
      if (arg.kind === 'fstr') parts.push(...arg.parts.map((p) => (typeof p === 'string' ? text(p) : this.expr(p.expr))));
      else parts.push(this.expr(arg));
    });
    if (last) parts.push(text(last));
    if (parts.length === 0 && ending === 'print') return;
    if (parts.length === 0) return this.put(`${pad}Serial.println();`, call.line);
    parts.forEach((p, i) => this.put(`${pad}Serial.${i === parts.length - 1 ? ending : 'print'}(${p});`, call.line));
  }

  private type(e: Expr): Type {
    switch (e.kind) {
      case 'int':
        return 'long';
      case 'float':
        return 'float';
      case 'str':
      case 'fstr':
        return 'String';
      case 'const':
      case 'compare':
        return 'bool';
      case 'logic':
        return 'bool';
      case 'name':
        return this.typeOf(e.name) ?? 'long';
      case 'unary':
        return e.op === 'not' ? 'bool' : widen('long', this.type(e.value));
      case 'binary': {
        if (e.op === '/') return 'float';
        const [a, b] = [this.type(e.left), this.type(e.right)];
        return a === 'String' || b === 'String' ? 'String' : a === 'float' || b === 'float' ? 'float' : 'long';
      }
      case 'cond':
        return widen(this.type(e.yes), this.type(e.no));
      case 'call': {
        if (e.fn.kind !== 'name') return 'long';
        const { name } = e.fn;
        if (RETURNS[name]) return RETURNS[name];
        if (this.fns.has(name)) return this.fns.get(name)!.returns;
        if (name === 'float') return 'float';
        if (name === 'str') return 'String';
        if (['abs', 'min', 'max', 'constrain'].includes(name)) return e.args.map((a) => this.type(a)).reduce((a, b) => widen(a, b), 'long' as Type);
        return 'long';
      }
      default:
        return 'long';
    }
  }

  private expr(e: Expr): string {
    switch (e.kind) {
      case 'int':
        return String(e.value);
      case 'float':
        return /[.e]/.test(String(e.value)) ? String(e.value) : `${e.value}.0`;
      case 'str':
        return text(e.value);
      case 'fstr':
        return `String("") + ${e.parts.map((p) => (typeof p === 'string' ? text(p) : `String(${this.expr(p.expr)})`)).join(' + ')}`;
      case 'const':
        if (e.value === null) throw new PyError('None não existe no Arduino. Use 0 ou False.', e.line);
        return String(e.value);
      case 'name': {
        if (CONSTANTS.test(e.name)) return e.name;
        if (this.typeOf(e.name) === undefined) {
          const local = this.fn?.stmt.locals.has(e.name);
          throw new PyError(local ? `“${e.name}” é usado antes de ganhar um valor.` : `Não conheço “${e.name}”. Crie a variável antes ou confira a escrita.`, e.line);
        }
        return identifier(e.name);
      }
      case 'unary':
        if (e.op === 'not') return `!(${this.expr(e.value)})`;
        return `${e.op}(${this.expr(e.value)})`;
      case 'binary': {
        const [a, b] = [this.operand(e.left), this.operand(e.right)];
        if (e.op === '**') throw new PyError('** não funciona no Arduino. Multiplique: x * x', e.line);
        if (e.op === '/') return `((float)(${a}) / (${b}))`;
        if (e.op === '//') return `((long)(${a}) / (long)(${b}))`;
        if (e.op === '+' && this.type(e) === 'String') return `String(${a}) + String(${b})`;
        return `(${a} ${e.op} ${b})`;
      }
      case 'logic':
        return `(${this.expr(e.left)} ${e.op === 'and' ? '&&' : '||'} ${this.expr(e.right)})`;
      case 'compare': {
        let left = this.expr(e.first);
        const checks = e.rest.map(({ op, value }) => {
          if (!['==', '!=', '<', '>', '<=', '>='].includes(op)) throw new PyError(`“${op}” não funciona no Arduino. Use ==, <, > e parecidos.`, e.line);
          const right = this.expr(value);
          const check = `${left} ${op} ${right}`;
          left = right;
          return check;
        });
        return `(${checks.join(' && ')})`;
      }
      case 'cond':
        return `(${this.expr(e.test)} ? ${this.expr(e.yes)} : ${this.expr(e.no)})`;
      case 'index':
        if (e.value.kind !== 'name' || this.typeOf(e.value.name) !== 'list') throw new PyError('Só listas de números podem usar [ ].', e.line);
        return `${identifier(e.value.name)}[${this.expr(e.index)}]`;
      case 'call':
        return this.call(e);
      default:
        throw new PyError('Isto existe no Python do computador, mas não no Arduino.', e.line);
    }
  }

  /** Dentro de uma conta tudo é long: no Arduino, 1000 * 500 em int daria errado. */
  private operand(e: Expr): string {
    const code = this.expr(e);
    if (e.kind === 'int') return `${code}L`;
    const reads = e.kind === 'call' && e.fn.kind === 'name' && (e.fn.name === 'analogRead' || e.fn.name === 'digitalRead');
    return reads ? `(long)${code}` : code;
  }

  private call(e: Extract<Expr, { kind: 'call' }>): string {
    if (e.kwargs.length) throw new PyError('Passe só os valores, sem nome=valor.', e.line);
    if (e.fn.kind === 'attr' && e.fn.value.kind === 'name') {
      const owner = e.fn.value.name;
      if (this.typeOf(owner) !== 'servo') {
        throw new PyError(owner === 'time' ? 'Para esperar, use delay(1000): o tempo é em milissegundos.' : `“${owner}.${e.fn.name}” não funciona aqui.`, e.line);
      }
      if (!['write', 'attach', 'read'].includes(e.fn.name)) throw new PyError(`O servo não tem “${e.fn.name}”. Use write(ângulo).`, e.line);
      return `${identifier(owner)}.${e.fn.name}(${e.args.map((a) => this.whole(a)).join(', ')})`;
    }
    if (e.fn.kind !== 'name') throw new PyError('Não entendi esta chamada.', e.line);
    const { name } = e.fn;
    const args = e.args.map((a) => this.expr(a));
    if (name === 'len') {
      const list = e.args[0];
      if (list?.kind !== 'name' || !this.sizes.has(list.name)) throw new PyError('len só funciona com listas.', e.line);
      return String(this.sizes.get(list.name));
    }
    const fn = this.fns.get(name);
    if (fn) {
      if (args.length !== fn.params.length) throw new PyError(`“${name}” precisa de ${fn.params.length} valor(es), e recebeu ${args.length}.`, e.line);
      e.args.forEach((a, i) => (fn.params[i] = widen(fn.params[i], this.type(a))));
      return `${identifier(name)}(${args.join(', ')})`;
    }
    if (name === 'print') throw new PyError('print precisa ficar sozinho na linha.', e.line);
    if (name === 'sleep') throw new PyError('Para esperar, use delay(1000): o tempo é em milissegundos.', e.line);
    if (name === 'int') return `(long)(${args[0] ?? '0'})`;
    if (name === 'float') return `(float)(${args[0] ?? '0'})`;
    if (name === 'str') return `String(${args[0] ?? '""'})`;
    if (name === 'bool') return `((${args[0] ?? '0'}) != 0)`;
    if (['abs', 'min', 'max', 'constrain', 'round'].includes(name)) return `${name}(${args.join(', ')})`;
    if (RETURNS[name]) return `${name}(${args.join(', ')})`;
    throw new PyError(`Não conheço a função “${name}”.`, e.line);
  }

  /** O servo recebe ângulo inteiro. */
  private whole(e: Expr): string {
    return this.type(e) === 'float' ? `(long)(${this.expr(e)})` : this.expr(e);
  }
}

export function pythonToArduino(source: string): PythonToArduinoResult {
  try {
    return { ok: true, ...new Translator(parsePython(source)).run() };
  } catch (err) {
    if (err instanceof PyError) return { ok: false, error: err.message, line: err.line };
    throw err;
  }
}
