import { AvrAssembler, INVERSE, type Branch, type Label } from './avrAssembler.js';
import { LIBRARY_CALLS, libraryFunction } from './arduinoLibrary.js';
import { emitMathRoutine, negate32, type MathRoutine } from './avrMath.js';
import { HOST, HOST_BUILTINS, HOST_CLASSES, HOST_CONSTANTS, HOST_MAX_ARGS, hostClass, methodIndex, type HostClass, type HostKind } from './hostLibraries.js';
import {
  SketchError,
  parseSketch,
  type BinaryOp,
  type Expr,
  type FunctionDecl,
  type LibraryObject,
  type Stmt,
  type VarDecl,
  type VarType,
} from './arduinoParser.js';
import { encodeIntelHex } from './intelHex.js';

/*
 * Compila um subconjunto do C++ do Arduino para código de máquina do ATmega328P.
 *
 * Um int fica em r24:r25; long e float usam também r26:r27. O operando da esquerda espera
 * na pilha. As regras de conversão entre tipos são as do C++. Variáveis locais e parâmetros têm endereço fixo na SRAM, por isso não há recursão.
 */

export interface CompileResultOk {
  ok: true;
  flashWords: Uint16Array;
  byteLength: number;
  instructionCount: number;
  intelHex: string;
  detectedFeatures: string[];
  debug: SketchDebugInfo;
}

/** Uma variável do código e o trecho do programa em que ela existe. */
export interface DebugVariable {
  name: string;
  type: VarType;
  address: number;
  /** Tamanho da lista, ou null quando é um valor só. */
  length: number | null;
  /** Bytes de um item da lista para o seguinte. */
  stride: number;
  /** Valor fixo: o compilador não reservou memória para ele. */
  constant: number | null;
  from: number;
  to: number;
}

export interface SketchDebugInfo {
  /** Endereço de máquina → linha do código, no início de cada comando. */
  lines: Map<number, number>;
  variables: DebugVariable[];
  /** Servos do código: pino e onde fica o ângulo pedido (o byte seguinte marca que já houve um write). */
  servos: ServoSlot[];
}

export interface ServoSlot {
  pin: number;
  address: number;
}

export interface CompileResultErr {
  ok: false;
  error: string;
  /** Linha do código (a partir de 1), quando o erro tem lugar certo. */
  line?: number;
}

export type CompileResult = CompileResultOk | CompileResultErr;

const SRAM_START = 0x0100;
/** Reserva 256 bytes no fim da SRAM para a pilha. */
const SRAM_LIMIT = 0x0800;
const FLASH_WORDS = 0x4000;

const SPL = 0x5d;
const SPH = 0x5e;
const GPIOR0_DISTANCE = 0x3e;
const GPIOR1_SERVO = 0x4a;
const GPIOR2_SERVO_ON = 0x4b;
const ADCL = 0x78;
const ADCH = 0x79;
const ADCSRA = 0x7a;
const ADMUX = 0x7c;
const TIFR0 = 0x35;
const TCNT0 = 0x46;
const TIMSK0 = 0x6e;
const SREG_IO = 0x3f;
const UCSR0A = 0xc0;
const UCSR0B = 0xc1;
const UBRR0L = 0xc4;
const UBRR0H = 0xc5;
const UDR0 = 0xc6;

const PIN_COUNT = 20;
/** Endereços de E/S de PINx, DDRx e PORTx e o bit de cada pino do Uno (14..19 = A0..A5). */
function pinIo(pin: number): { pin: number; ddr: number; port: number; bit: number } {
  if (pin <= 7) return { pin: 0x09, ddr: 0x0a, port: 0x0b, bit: pin };
  if (pin <= 13) return { pin: 0x03, ddr: 0x04, port: 0x05, bit: pin - 8 };
  return { pin: 0x06, ddr: 0x07, port: 0x08, bit: pin - 14 };
}

const PWM: Record<number, { tccrA: number; mask: number; ocr: number; wide: boolean }> = {
  3: { tccrA: 0xb0, mask: 0x20, ocr: 0xb4, wide: false },
  5: { tccrA: 0x44, mask: 0x20, ocr: 0x48, wide: false },
  6: { tccrA: 0x44, mask: 0x80, ocr: 0x47, wide: false },
  9: { tccrA: 0x80, mask: 0x80, ocr: 0x88, wide: true },
  10: { tccrA: 0x80, mask: 0x20, ocr: 0x8a, wide: true },
  11: { tccrA: 0xb0, mask: 0x80, ocr: 0xb3, wide: false },
};

const CONSTANTS: Record<string, number> = {
  HIGH: 1,
  LOW: 0,
  true: 1,
  false: 0,
  INPUT: 0,
  OUTPUT: 1,
  INPUT_PULLUP: 2,
  CHANGE: 1,
  FALLING: 2,
  RISING: 3,
  LED_BUILTIN: 13,
  A0: 14,
  A1: 15,
  A2: 16,
  A3: 17,
  A4: 18,
  A5: 19,
  DEC: 10,
  HEX: 16,
  OCT: 8,
  BIN: 2,
  /** Para o comum while (!Serial). */
  Serial: 1,
};

/** Um texto guardado em variável tem até 63 letras: o Uno tem só 2 KB para tudo. */
const TEXT_BYTES = 64;

const FLOAT_CONSTANTS: Record<string, number> = { PI: Math.fround(Math.PI) };

/** Como o valor é calculado. byte e bool viram int; unsigned int cabe em long. */
type Kind = 'int' | 'long' | 'ulong' | 'float';

const KIND_OF: Record<VarType, Kind> = {
  int: 'int',
  byte: 'int',
  bool: 'int',
  char: 'int',
  string: 'int',
  uint: 'long',
  long: 'long',
  ulong: 'ulong',
  float: 'float',
};
const sizeOf = (type: VarType): 2 | 4 => (type === 'long' || type === 'ulong' || type === 'float' ? 4 : 2);
/** Espaço na memória. No cálculo, até um char ocupa um int. */
const memorySize = (type: VarType): 1 | 2 | 4 => (type === 'char' ? 1 : sizeOf(type));
const wider = (...kinds: Kind[]): Kind =>
  (['float', 'ulong', 'long'] as const).find((k) => kinds.includes(k)) ?? 'int';

const RANGE: Record<VarType, [number, number, string] | null> = {
  int: [-32768, 32767, 'um int'],
  byte: null,
  bool: null,
  char: null,
  string: null,
  uint: [0, 65535, 'um unsigned int'],
  long: [-(2 ** 31), 2 ** 31 - 1, 'um long'],
  ulong: [0, 2 ** 32 - 1, 'um unsigned long'],
  float: null,
};

/** Rotina que conta o tempo pelo Timer0, como no Arduino. */
const TIMER0_OVERFLOW_VECTOR = 0x20;
/** Interrupções externas dos pinos D2 e D3. */
const PIN_VECTORS = [0x02, 0x04];
const EICRA = 0x69;
const EIMSK = 0x3d;
const EIFR = 0x3c;

type Sym =
  | { kind: 'const'; value: number; as: Kind }
  | { kind: 'var'; address: number; type: VarType; readonly: boolean }
  | { kind: 'array'; address: number; type: VarType; length: number }
  /** String ou const char*; length só existe em lista de textos. */
  | { kind: 'text'; address: number; bytes: number; length: number | null; readonly: boolean };

/** Um pedaço de texto, na ordem em que sai. */
type TextPart =
  | { kind: 'literal'; text: string }
  | { kind: 'value'; e: Expr; format?: Expr }
  | { kind: 'call'; name: string; args: Expr[] }
  | { kind: 'choice'; cond: Expr; then: TextPart[]; else: TextPart[] };

type MethodCall = Extract<Expr, { kind: 'method' }>;

interface FunctionInfo {
  decl: FunctionDecl;
  label: Label;
  params: Array<{ address: number; type: VarType }>;
  calls: Map<string, number>;
  /** Onde fica o texto devolvido, quando a função devolve String. */
  textAt: number;
}

type Routine =
  | MathRoutine
  | 'millis'
  | 'micros'
  | 'mul'
  | 'udiv'
  | 'sdiv'
  | 'putc'
  | 'puts'
  | 'printInt'
  | 'delayMs'
  | 'delayUs'
  | 'analogRead'
  | 'pinMode'
  | 'digitalWrite'
  | 'digitalRead'
  | 'analogWrite'
  | 'servoWrite';

const BIT_OPS: ReadonlySet<BinaryOp> = new Set<BinaryOp>(['&', '|', '^', '<<', '>>']);
const range = ([min, max]: [number, number]) => Array.from({ length: max - min + 1 }, (_, i) => min + i);
const num = (value: number, line: number): Expr => ({ kind: 'num', value, line });

class Compiler {
  private readonly asm = new AvrAssembler();
  private readonly features = new Set<string>();
  private readonly routines = new Map<Routine, Label>();
  private readonly strings = new Map<string, Label>();
  private readonly functions = new Map<string, FunctionInfo>();
  private readonly assigned = new Set<string>();
  private readonly scopes: Array<Map<string, Sym>> = [new Map()];
  private readonly loops: Array<{ breakTo: Label; continueTo: Label | null }> = [];
  private current: FunctionInfo | null = null;
  private nextAddress = SRAM_START;
  private readonly usesPwm: boolean;
  /** Endereços do relógio (millis, fração, estouros), quando o código usa o tempo. */
  private readonly clock: { ms: number; fraction: number; overflows: number } | null;
  /** Funções do aluno chamadas por mudança nos pinos D2 e D3. */
  private readonly pinInterrupts: Array<{ entry: Label; runs: Set<string> }> | null;
  private readonly debug: SketchDebugInfo = { lines: new Map(), variables: [], servos: [] };
  private readonly servoAddress = new Map<string, number>();
  private readonly debugBySymbol = new Map<Sym, DebugVariable>();
  private readonly staticInits: Array<() => void> = [];
  /** Para onde vão as letras: endereço (0 = Serial) e quantas ainda cabem. */
  private readonly sink: number | null;
  private readonly scratch: number[] = [];
  private hoisted = 0;
  private readonly sketch;
  /** Objetos de bibliotecas, na ordem: o número de cada um é a posição mais 1. */
  private readonly objects: LibraryObject[];

  constructor(source: string) {
    this.sketch = parseSketch(source);
    this.objects = [
      ...this.sketch.objects,
      ...HOST_BUILTINS.filter((name) => new RegExp(`\\b${name}\\b`).test(source)).map((name) => ({ name, cls: name, args: [], line: 1 })),
    ];
    this.usesPwm = /\banalogWrite\b/.test(source);
    this.clock = /\b(millis|micros|pulseIn|readString\w*|parseInt|Stepper)\b/.test(source)
      ? { ms: this.allocate(4, 1), fraction: this.allocate(1, 1), overflows: this.allocate(4, 1) }
      : null;
    this.pinInterrupts = /\battachInterrupt\b/.test(source) ? [{ entry: this.asm.label(), runs: new Set() }, { entry: this.asm.label(), runs: new Set() }] : null;
    this.sink = /\b(String|char)\b/.test(source) ? this.allocate(3, 1) : null;
  }

  compile(): { words: Uint16Array; features: string[]; debug: SketchDebugInfo } {
    const { asm, sketch } = this;
    for (const fn of sketch.functions) {
      if (this.functions.has(fn.name)) throw new SketchError(`a função "${fn.name}" aparece duas vezes.`, fn.line);
      this.register(fn);
    }
    const setup = this.functions.get('setup');
    const loop = this.functions.get('loop');
    if (!setup && !loop) {
      throw new SketchError('faltam as funções void setup() e void loop().', 1);
    }
    for (const fn of [setup, loop]) {
      if (fn?.params.length) throw new SketchError(`${fn.decl.name}() não recebe valores.`, fn.decl.line);
    }

    const start = asm.label();
    if (this.clock || this.pinInterrupts) asm.jmp(start);
    this.pinInterrupts?.forEach(({ entry }, i) => {
      asm.padTo(PIN_VECTORS[i]);
      asm.jmp(entry);
    });
    if (this.clock) {
      asm.padTo(TIMER0_OVERFLOW_VECTOR);
      this.emitClockInterrupt(this.clock);
    }
    asm.place(start);
    // A pilha começa no fim da SRAM (0x08FF)
    asm.ldi(16, 0xff);
    asm.sts(SPL, 16);
    asm.ldi(16, 0x08);
    asm.sts(SPH, 16);
    this.startTimers();
    if (this.sink !== null) {
      asm.ldi(16, 0);
      asm.sts(this.sink + 1, 16);
    }
    const staticInit = asm.label();
    asm.call(staticInit);
    sketch.globals.forEach((v) => this.declare(v));
    this.objects.forEach((o) => this.createObject(o));
    if (setup) asm.call(setup.label);
    const again = asm.label();
    asm.place(again);
    if (loop) asm.call(loop.label);
    asm.jmp(again);

    for (const fn of this.functions.values()) this.emitFunction(fn);
    this.rejectRecursion();
    this.emitPinInterrupts();
    asm.place(staticInit);
    this.staticInits.forEach((init) => init());
    asm.ret();
    this.emitRoutines();
    for (const [text, label] of this.strings) {
      asm.place(label);
      asm.bytes([...text].map((c) => (c.charCodeAt(0) < 256 ? c.charCodeAt(0) : 63)).concat(0));
    }
    const words = asm.finish();
    if (words.length > FLASH_WORDS) {
      throw new SketchError('o programa ficou maior que a memória do Arduino Uno (32 KB).', 1);
    }
    return { words, features: [...this.features], debug: this.debug };
  }

  // ---------- nomes e memória ----------

  private register(fn: FunctionDecl): FunctionInfo {
    const info: FunctionInfo = {
      decl: fn,
      label: this.asm.label(),
      params: fn.params.map((p) => ({ address: this.allocate(p.type === 'string' ? TEXT_BYTES : sizeOf(p.type), fn.line), type: p.type })),
      calls: new Map(),
      textAt: fn.returns === 'string' ? this.allocate(TEXT_BYTES, fn.line) : 0,
    };
    this.functions.set(fn.name, info);
    fn.body.forEach((s) => this.collectAssigned(s));
    return info;
  }

  /** Função do aluno ou da biblioteca. As da biblioteca só entram no programa quando chamadas. */
  private findFunction(name: string): FunctionInfo | null {
    const own = this.functions.get(name);
    if (own) return own;
    const decl = name.startsWith('__') ? libraryFunction(name) : undefined;
    if (!decl) return null;
    if (name.startsWith('__random') && !this.scopes[0].has('__seed')) {
      const address = this.allocate(4, 1);
      this.scopes[0].set('__seed', { kind: 'var', address, type: 'ulong', readonly: false });
      this.staticInits.push(() => {
        this.load(1, 'ulong');
        this.store(address, 'ulong');
      });
    }
    if (/^__(available|peekSerial|read|parseInt)$/.test(name) && !this.scopes[0].has('__held')) {
      const address = this.allocate(2, 1);
      this.scopes[0].set('__held', { kind: 'var', address, type: 'int', readonly: false });
      this.staticInits.push(() => {
        this.load(0, 'int');
        this.store(address, 'int');
      });
    }
    return this.register(decl);
  }

  private servoSlot(name: string, line: number): number {
    const known = this.servoAddress.get(name);
    if (known !== undefined) return known;
    const address = this.allocate(2, line);
    this.servoAddress.set(name, address);
    return address;
  }

  private allocate(bytes: number, line: number): number {
    const address = this.nextAddress;
    this.nextAddress += bytes;
    if (this.nextAddress > SRAM_LIMIT) {
      throw new SketchError('as variáveis não cabem na memória do Arduino Uno (2 KB).', line);
    }
    return address;
  }

  private collectAssigned(s: Stmt): void {
    switch (s.kind) {
      case 'assign':
        this.assigned.add(s.target.name);
        break;
      case 'expr':
        // sensor.getRawData(&r, &g, &b, &c) muda as variáveis
        if (s.expr.kind === 'method') for (const a of s.expr.args) if (a.kind === 'ref') this.assigned.add(a.name);
        break;
      case 'if':
        this.collectAssigned(s.then);
        if (s.else) this.collectAssigned(s.else);
        break;
      case 'loop':
        if (s.init) this.collectAssigned(s.init);
        if (s.step) this.collectAssigned(s.step);
        this.collectAssigned(s.body);
        break;
      case 'block':
        s.body.forEach((b) => this.collectAssigned(b));
        break;
      case 'switch':
        s.cases.forEach((c) => c.body.forEach((b) => this.collectAssigned(b)));
        break;
    }
  }

  private lookup(name: string, line: number): Sym {
    for (let i = this.scopes.length - 1; i >= 0; i--) {
      const found = this.scopes[i].get(name);
      if (found) return found;
    }
    if (Object.hasOwn(CONSTANTS, name)) return { kind: 'const', value: CONSTANTS[name], as: 'int' };
    if (/^B[01]{1,8}$/.test(name)) return { kind: 'const', value: parseInt(name.slice(1), 2), as: 'int' };
    if (Object.hasOwn(HOST_CONSTANTS, name)) return { kind: 'const', value: HOST_CONSTANTS[name], as: HOST_CONSTANTS[name] > 32767 ? 'long' : 'int' };
    if (Object.hasOwn(FLOAT_CONSTANTS, name)) return { kind: 'const', value: FLOAT_CONSTANTS[name], as: 'float' };
    throw new SketchError(`"${name}" não foi declarado.`, line);
  }

  /** Dá nome a um valor no bloco atual e anota onde ele vive, para o passo a passo. */
  private define(name: string, sym: Sym, type: VarType): void {
    this.scopes[this.scopes.length - 1].set(name, sym);
    if (this.inLibrary) return;
    const variable: DebugVariable = {
      name,
      type,
      address: sym.kind === 'const' ? 0 : sym.address,
      length: sym.kind === 'array' || sym.kind === 'text' ? sym.length : null,
      stride: sym.kind === 'text' ? sym.bytes : memorySize(type),
      constant: sym.kind === 'const' ? sym.value : null,
      from: this.scopes.length === 1 ? 0 : this.asm.pc,
      to: Infinity,
    };
    this.debug.variables.push(variable);
    this.debugBySymbol.set(sym, variable);
  }

  private closeScope(): void {
    for (const sym of this.scopes.pop()?.values() ?? []) {
      const variable = this.debugBySymbol.get(sym);
      if (variable) variable.to = this.asm.pc;
    }
  }

  private get inLibrary(): boolean {
    return this.current?.decl.name.startsWith('__') ?? false;
  }

  private markLine(line: number): void {
    if (!this.inLibrary) this.debug.lines.set(this.asm.pc, line);
  }

  private declare(v: VarDecl): void {
    const scope = this.scopes[this.scopes.length - 1];
    if (scope.has(v.name)) throw new SketchError(`"${v.name}" já foi declarado.`, v.line);

    if (v.type === 'string') {
      this.declareText(v);
      return;
    }

    /** Valor inicial: na hora, ou uma única vez antes do setup() quando é static. */
    const initialize = (address: number, init: Expr | null | undefined) => {
      if (!v.isStatic) {
        if (init) this.valueFor(init, v.type);
        else this.load(0, KIND_OF[v.type]);
        this.store(address, v.type);
        return;
      }
      const known = init ? this.constant(init) : 0;
      if (known === null) {
        throw new SketchError(`"${v.name}" é static: comece com um número fixo e mude o valor depois.`, v.line);
      }
      const value = this.coerce(known, v.type, v.line);
      this.staticInits.push(() => {
        this.load(value, KIND_OF[v.type]);
        this.store(address, v.type);
      });
    };

    if (v.array) {
      const { init, size } = v.array;
      const length = size ? this.constant(size) : init.length;
      if (length === null || !Number.isInteger(length) || length < 1 || length < init.length) {
        throw new SketchError(`o tamanho da lista "${v.name}" não está certo.`, v.line);
      }
      const address = this.allocate(length * memorySize(v.type), v.line);
      for (let i = 0; i < length; i++) initialize(address + i * memorySize(v.type), init[i]);
      this.define(v.name, { kind: 'array', address, type: v.type, length }, v.type);
      return;
    }

    const known = v.init ? this.constant(v.init) : null;
    if (known !== null && !this.assigned.has(v.name) && (v.isConst || (v.type !== 'byte' && v.type !== 'bool')) && v.type !== 'char') {
      this.define(v.name, { kind: 'const', value: this.coerce(known, v.type, v.line), as: KIND_OF[v.type] }, v.type);
      return;
    }
    if (v.isConst && !v.init) throw new SketchError(`falta o valor da constante "${v.name}".`, v.line);
    const address = this.allocate(memorySize(v.type), v.line);
    initialize(address, v.init);
    this.define(v.name, { kind: 'var', address, type: v.type, readonly: v.isConst }, v.type);
  }

  /** Ajusta um valor conhecido ao tipo, avisando quando ele não cabe. */
  private coerce(value: number, type: VarType, line: number): number {
    if (type === 'float') return Math.fround(value);
    if (type === 'bool') return value === 0 ? 0 : 1;
    const whole = Math.trunc(value) + 0;
    if (type === 'byte') return whole & 0xff;
    if (type === 'char') return (whole << 24) >> 24;
    const range = RANGE[type];
    if (range && !(whole >= range[0] && whole <= range[1])) {
      const tip = type === 'int' ? ' Use long, ou escreva L depois do número (60000L).' : '';
      throw new SketchError(`${whole} não cabe em ${range[2]} (vai de ${range[0]} a ${range[1]}).${tip}`, line);
    }
    return whole;
  }

  /** Tipo do resultado, pelas regras do C++, sem gerar código. */
  private kindOf(e: Expr): Kind {
    switch (e.kind) {
      case 'num':
        return e.type ?? (e.value > 2 ** 31 - 1 ? 'ulong' : e.value > 32767 ? 'long' : 'int');
      case 'var': {
        const sym = this.lookup(e.name, e.line);
        return sym.kind === 'const' ? sym.as : sym.kind === 'text' ? 'int' : KIND_OF[sym.type];
      }
      case 'index': {
        const sym = this.lookup(e.name, e.line);
        return sym.kind === 'array' ? KIND_OF[sym.type] : 'int';
      }
      case 'cast':
        return KIND_OF[e.type];
      case 'unary':
        return e.op === '!' ? 'int' : this.kindOf(e.arg);
      case 'ternary':
        return wider(this.kindOf(e.then), this.kindOf(e.else));
      case 'binary':
        if (e.op === '<<' || e.op === '>>') return this.kindOf(e.left);
        return ['+', '-', '*', '/', '%', '&', '|', '^'].includes(e.op) ? wider(this.kindOf(e.left), this.kindOf(e.right)) : 'int';
      case 'call': {
        const own = this.functions.get(e.name) ?? null;
        if (own) return own.decl.returns ? KIND_OF[own.decl.returns] : 'int';
        if (['min', 'max', 'constrain', 'abs'].includes(e.name)) return wider(...e.args.map((a) => this.kindOf(a)));
        if (['millis', 'micros', 'pulseIn'].includes(e.name)) return 'ulong';
        if (e.name === 'atof') return 'float';
        return ['map', 'random', 'round', 'atoi'].includes(e.name) ? 'long' : 'int';
      }
      case 'method': {
        const host = this.hostMethod(e);
        if (host) return host.returns ?? 'int';
        return e.name === 'toFloat' ? 'float' : e.name === 'toInt' || e.name === 'parseInt' ? 'long' : 'int';
      }
      default:
        return 'int';
    }
  }

  /** Valor conhecido já na compilação, ou null. */
  private constant(e: Expr): number | null {
    if (e.kind === 'num') return e.value;
    if (e.kind === 'var') {
      const sym = this.lookup(e.name, e.line);
      return sym.kind === 'const' ? sym.value : null;
    }
    if (e.kind === 'call' && e.name === 'sizeof') return this.sizeInBytes(e);
    if (e.kind === 'cast') {
      const arg = this.constant(e.arg);
      if (arg === null) return null;
      if (e.type === 'float') return Math.fround(arg);
      if (e.type === 'bool') return arg === 0 ? 0 : 1;
      const whole = BigInt(Math.trunc(Number.isFinite(arg) ? arg : 0));
      const bits = e.type === 'byte' || e.type === 'char' ? 8 : sizeOf(e.type) * 8;
      return Number(['byte', 'uint', 'ulong'].includes(e.type) ? BigInt.asUintN(bits, whole) : BigInt.asIntN(bits, whole));
    }
    if (e.kind === 'unary') {
      const arg = this.constant(e.arg);
      if (arg === null) return null;
      if (e.op === '!') return arg === 0 ? 1 : 0;
      if (e.op === '~') {
        const kind = this.kindOf(e.arg);
        if (kind === 'float') throw new SketchError('~ só funciona com números inteiros.', e.line);
        return kind === 'ulong' ? Number(BigInt.asUintN(32, ~BigInt(arg))) : ~arg;
      }
      return this.kindOf(e.arg) === 'ulong' ? Number(BigInt.asUintN(32, -BigInt(arg))) : 0 - arg;
    }
    if (e.kind !== 'binary') return null;
    const a = this.constant(e.left);
    const b = this.constant(e.right);
    if (a === null || b === null) return null;
    const kind = wider(this.kindOf(e.left), this.kindOf(e.right));
    if (BIT_OPS.has(e.op)) return this.constantBits(e.op, a, b, e);
    if ((e.op === '/' || e.op === '%') && b === 0) throw new SketchError('divisão por zero.', e.line);
    if (kind === 'float') {
      const [x, y] = [Math.fround(a), Math.fround(b)];
      if (e.op === '+') return Math.fround(x + y);
      if (e.op === '-') return Math.fround(x - y);
      if (e.op === '*') return Math.fround(x * y);
      return e.op === '/' ? Math.fround(x / y) : null;
    }
    const [x, y] = [BigInt(a), BigInt(b)];
    const result =
      e.op === '+' ? x + y : e.op === '-' ? x - y : e.op === '*' ? x * y : e.op === '/' ? x / y : e.op === '%' ? x % y : null;
    if (result === null) return null;
    if (kind === 'ulong') return Number(BigInt.asUintN(32, result));
    if (kind === 'long') return Number(BigInt.asIntN(32, result));
    return this.coerce(Number(result), 'int', e.line);
  }

  /** sizeof de verdade no Uno, para o comum sizeof(lista) / sizeof(lista[0]). */
  private sizeInBytes(e: Extract<Expr, { kind: 'call' }>): number {
    this.arity(e, 1);
    const [arg] = e.args;
    if (arg.kind !== 'var' && arg.kind !== 'index') throw new SketchError('sizeof() recebe o nome de uma variável ou lista.', e.line);
    const sym = this.lookup(arg.name, e.line);
    if (sym.kind === 'const') return sizeOf(sym.as === 'int' ? 'int' : sym.as);
    const one = sym.kind === 'text' ? 6 : ['char', 'byte', 'bool'].includes(sym.type) ? 1 : sizeOf(sym.type);
    return arg.kind === 'var' && sym.kind !== 'var' && sym.length !== null ? one * sym.length : one;
  }

  private constantBits(op: BinaryOp, a: number, b: number, e: Extract<Expr, { kind: 'binary' }>): number {
    const shift = op === '<<' || op === '>>';
    const kind = shift ? this.kindOf(e.left) : wider(this.kindOf(e.left), this.kindOf(e.right));
    this.rejectFloatBits(op, e);
    if (shift && (b < 0 || b > 31)) throw new SketchError('o deslocamento de bits vai de 0 a 31.', e.line);
    const [x, y] = [BigInt(a), BigInt(b)];
    const result = op === '&' ? x & y : op === '|' ? x | y : op === '^' ? x ^ y : op === '<<' ? x << y : x >> y;
    if (kind === 'ulong') return Number(BigInt.asUintN(32, result));
    return Number(BigInt.asIntN(kind === 'long' ? 32 : 16, result));
  }

  private rejectFloatBits(op: string, { left, right }: { left: Expr; right: Expr }): void {
    if (this.kindOf(left) === 'float' || this.kindOf(right) === 'float') {
      throw new SketchError(`${op} só funciona com números inteiros.`, left.line);
    }
  }

  // ---------- valores ----------

  /** Põe um valor já ajustado em r24:r25 (e r26:r27). */
  private load(value: number, kind: Kind): void {
    const bits = kind === 'float' ? new Uint32Array(Float32Array.of(value).buffer)[0] : value >>> 0;
    for (let i = 0; i < (kind === 'int' ? 2 : 4); i++) this.asm.ldi(24 + i, (bits >>> (8 * i)) & 0xff);
  }

  private store(address: number, type: VarType): void {
    for (let i = 0; i < memorySize(type); i++) this.asm.sts(address + i, 24 + i);
  }

  /** Parâmetros ocupam sempre o tamanho de cálculo. */
  private storeWhole(address: number, type: VarType): void {
    for (let i = 0; i < sizeOf(type); i++) this.asm.sts(address + i, 24 + i);
  }

  private fetch(address: number, type: VarType): Kind {
    for (let i = 0; i < memorySize(type); i++) this.asm.lds(24 + i, address + i);
    this.fit(type);
    return KIND_OF[type];
  }

  private push(size: 2 | 4): void {
    for (let i = 0; i < size; i++) this.asm.push(24 + i);
  }

  private pop(size: 2 | 4): void {
    for (let i = size - 1; i >= 0; i--) this.asm.pop(24 + i);
  }

  /** Corta o que não cabe em byte, char e unsigned int. */
  private fit(type: VarType): void {
    if (type === 'byte') this.asm.ldi(25, 0);
    if (type === 'char') {
      this.asm.ldi(25, 0);
      this.asm.sbrc(24, 7);
      this.asm.com(25);
    }
    if (type === 'uint') {
      this.asm.ldi(26, 0);
      this.asm.ldi(27, 0);
    }
  }

  /** Avalia e deixa o valor pronto para guardar em uma variável desse tipo. */
  private valueFor(e: Expr, type: VarType): void {
    const known = this.constant(e);
    if (known !== null) {
      this.load(this.coerce(known, type, e.line), KIND_OF[type]);
      return;
    }
    if (type === 'bool') {
      this.truth(e);
      this.boolFrom('ne');
      return;
    }
    this.value(e, KIND_OF[type]);
    this.fit(type);
  }

  /** Avalia e no tipo pedido. */
  private value(e: Expr, to: Kind = 'int'): void {
    const known = this.constant(e);
    if (known !== null) this.load(this.coerce(known, to, e.line), to);
    else this.convert(this.emit(e), to);
  }

  private convert(from: Kind, to: Kind): void {
    const { asm } = this;
    if (from === to) return;
    if (from === 'float') {
      asm.call(this.routine('ftol'));
      return;
    }
    if (to === 'int') return;
    if (from === 'int') {
      asm.ldi(26, 0);
      asm.sbrc(25, 7);
      asm.com(26);
      asm.mov(27, 26);
    }
    if (to === 'float') asm.call(this.routine(from === 'ulong' ? 'ultof' : 'ltof'));
  }

  /** Avalia e; a flag Z fica ligada quando o valor é zero. */
  private truth(e: Expr): void {
    const { asm } = this;
    const known = this.constant(e);
    if (known !== null) {
      asm.ldi(24, known === 0 ? 0 : 1);
      asm.cpi(24, 0);
      return;
    }
    const kind = this.emit(e);
    if (kind === 'float') asm.add(27, 27); // o sinal não conta: -0 também é zero
    if (kind !== 'int') {
      asm.or(24, 26);
      asm.or(24, 27);
    }
    asm.or(24, 25);
  }

  /** r24:r25 = 1 se a condição das flags vale, senão 0. */
  private boolFrom(cond: Branch): void {
    const yes = this.asm.label();
    const end = this.asm.label();
    this.asm.br(cond, yes);
    this.asm.ldi(24, 0);
    this.asm.br(INVERSE[cond], end);
    this.asm.place(yes);
    this.asm.ldi(24, 1);
    this.asm.place(end);
    this.asm.ldi(25, 0);
  }

  private routine(name: Routine): Label {
    let label = this.routines.get(name);
    if (!label) this.routines.set(name, (label = this.asm.label()));
    return label;
  }

  /** Avalia a e b; termina com a em r22 r23 (r20 r21) e b em r24 r25 (r26 r27). */
  private pair(a: Expr, b: Expr, kind: Kind = 'int'): void {
    const wide = kind !== 'int';
    this.value(a, kind);
    this.push(wide ? 4 : 2);
    this.value(b, kind);
    this.popLeft(wide);
  }

  private popLeft(wide: boolean): void {
    for (const r of wide ? [21, 20, 23, 22] : [23, 22]) this.asm.pop(r);
  }

  /** Gera o código de e no tipo natural dela, que é o de kindOf(e). */
  private emit(e: Expr): Kind {
    const { asm } = this;
    if (this.isText(e)) {
      throw new SketchError('aqui vai um número, e não um texto. Para converter, use texto.toInt() ou texto.toFloat().', e.line);
    }
    const kind = this.kindOf(e);
    const known = this.constant(e);
    if (known !== null) {
      this.load(this.coerce(known, kind, e.line), kind);
      return kind;
    }
    switch (e.kind) {
      case 'num':
      case 'str':
        break;
      case 'ref':
        throw new SketchError(`&${e.name} só funciona ao chamar uma biblioteca.`, e.line);
      case 'var': {
        const sym = this.lookup(e.name, e.line);
        if (sym.kind !== 'var') throw new SketchError(`"${e.name}" é uma lista: use ${e.name}[posição].`, e.line);
        this.fetch(sym.address, sym.type);
        break;
      }
      case 'index': {
        const text = this.lookup(e.name, e.line);
        if (text.kind === 'text') {
          this.library('__charAt', [this.textAddress(e.name, null, e.line), e.index], e.line);
          break;
        }
        const type = this.elementAddress(e);
        for (let i = 0; i < memorySize(type); i++) asm.ldZ(24 + i, i);
        this.fit(type);
        break;
      }
      case 'cast':
        this.valueFor(e.arg, e.type);
        break;
      case 'unary':
        if (e.op === '!') {
          this.truth(e.arg);
          this.boolFrom('eq');
        } else if (e.op === '~') {
          if (this.emit(e.arg) === 'float') throw new SketchError('~ só funciona com números inteiros.', e.line);
          for (const r of kind === 'int' ? [24, 25] : [24, 25, 26, 27]) asm.com(r);
        } else {
          this.emit(e.arg);
          this.negate(kind);
        }
        break;
      case 'ternary': {
        const otherwise = asm.label();
        const end = asm.label();
        this.jumpIfFalse(e.cond, otherwise);
        this.value(e.then, kind);
        asm.jmp(end);
        asm.place(otherwise);
        this.value(e.else, kind);
        asm.place(end);
        break;
      }
      case 'binary':
        this.binary(e.op, e.left, e.right);
        break;
      case 'call':
        if (!this.call(e)) throw new SketchError(`${e.name}() não devolve um valor.`, e.line);
        break;
      case 'method':
        if (!this.method(e)) throw new SketchError(`${e.object}.${e.name}() não devolve um valor aqui.`, e.line);
    }
    return kind;
  }

  private negate(kind: Kind = 'int'): void {
    const { asm } = this;
    if (kind === 'float') {
      asm.ldi(18, 0x80);
      asm.eor(27, 18);
    } else if (kind === 'int') {
      asm.com(25);
      asm.neg(24);
      asm.sbci(25, 0xff);
    } else negate32(asm, [24, 25, 26, 27]);
  }

  private binary(op: BinaryOp, left: Expr, right: Expr): void {
    const { asm } = this;
    if (op === '&&' || op === '||') {
      const end = asm.label();
      this.truth(left);
      this.boolFrom('ne');
      asm.cpi(24, 0);
      asm.brFar(op === '&&' ? 'eq' : 'ne', end);
      this.truth(right);
      this.boolFrom('ne');
      asm.place(end);
      return;
    }
    if (this.isText(left) || this.isText(right)) {
      this.compareTexts(op, left, right);
      return;
    }
    if (BIT_OPS.has(op)) this.rejectFloatBits(op, { left, right });
    if (op === '<<' || op === '>>') {
      const wide = this.kindOf(left) !== 'int';
      this.value(left, this.kindOf(left));
      this.push(wide ? 4 : 2);
      this.value(right);
      this.popLeft(wide);
      this.shift(op, this.kindOf(left));
      return;
    }
    const kind = wider(this.kindOf(left), this.kindOf(right));
    if (op === '%' && kind === 'float') {
      throw new SketchError('% só funciona com números inteiros.', left.line);
    }
    this.pair(left, right, kind);
    this.operate(op, kind);
  }

  /** Desloca o valor da esquerda de popLeft() pelos r24 bits. */
  private shift(op: '<<' | '>>', kind: Kind): void {
    const { asm } = this;
    const again = asm.label();
    const end = asm.label();
    const wide = kind !== 'int';
    asm.mov(18, 24);
    asm.movw(24, 22);
    if (wide) asm.movw(26, 20);
    asm.place(again);
    asm.cpi(18, 0);
    asm.br('eq', end);
    const bytes = wide ? [24, 25, 26, 27] : [24, 25];
    if (op === '<<') bytes.forEach((r, i) => (i === 0 ? asm.add(r, r) : asm.adc(r, r)));
    else bytes.reverse().forEach((r, i) => (i > 0 ? asm.ror(r) : kind === 'ulong' ? asm.lsr(r) : asm.asr(r)));
    asm.dec(18);
    asm.jmp(again);
    asm.place(end);
  }

  /** Compara o par (ou o par trocado) e deixa o resultado nas flags. Devolve a condição de "menor". */
  private compare(kind: Kind, swapped = false): Branch {
    const { asm } = this;
    let a = [22, 23, 20, 21];
    let b = [24, 25, 26, 27];
    if (kind === 'float') {
      asm.call(this.routine('fkeys'));
      a = [8, 9, 10, 11];
      b = [12, 13, 14, 15];
    }
    if (swapped) [a, b] = [b, a];
    asm.cp(a[0], b[0]);
    for (let i = 1; i < (kind === 'int' ? 2 : 4); i++) asm.cpc(a[i], b[i]);
    return kind === 'int' || kind === 'long' ? 'lt' : 'lo';
  }

  /** Resultado de A op B, com A e B onde pair() deixou. */
  private operate(op: BinaryOp, kind: Kind): void {
    const { asm } = this;
    const wide = kind !== 'int';
    switch (op) {
      case '==':
      case '!=':
        this.compare(kind);
        this.boolFrom(op === '==' ? 'eq' : 'ne');
        return;
      case '<':
      case '>=': {
        const less = this.compare(kind);
        this.boolFrom(op === '<' ? less : INVERSE[less]);
        return;
      }
      case '>':
      case '<=': {
        const less = this.compare(kind, true);
        this.boolFrom(op === '>' ? less : INVERSE[less]);
        return;
      }
    }
    if (kind === 'float') {
      asm.call(this.routine(op === '+' ? 'fadd' : op === '-' ? 'fsub' : op === '*' ? 'fmul' : 'fdiv'));
      return;
    }
    switch (op) {
      case '&':
      case '|':
      case '^': {
        const apply = op === '&' ? asm.and : op === '|' ? asm.or : asm.eor;
        [22, 23, 20, 21].slice(0, wide ? 4 : 2).forEach((r, i) => apply(24 + i, r));
        return;
      }
      case '+':
        asm.add(24, 22);
        asm.adc(25, 23);
        if (wide) {
          asm.adc(26, 20);
          asm.adc(27, 21);
        }
        return;
      case '-':
        asm.sub(22, 24);
        asm.sbc(23, 25);
        if (wide) {
          asm.sbc(20, 26);
          asm.sbc(21, 27);
          asm.movw(26, 20);
        }
        asm.movw(24, 22);
        return;
      case '*':
        asm.call(this.routine(wide ? 'mul32' : 'mul'));
        return;
      case '/':
      case '%':
        if (wide) {
          const signed = kind === 'long';
          asm.call(this.routine(op === '/' ? (signed ? 'sdiv32' : 'udiv32') : signed ? 'smod32' : 'umod32'));
          return;
        }
        asm.movw(18, 24);
        asm.movw(24, 22);
        asm.movw(22, 18);
        asm.call(this.routine('sdiv'));
        if (op === '%') asm.movw(24, 26);
    }
  }

  /** Z = endereço do elemento da lista. */
  private elementAddress(e: Extract<Expr, { kind: 'index' }>): VarType {
    const { asm } = this;
    const sym = this.lookup(e.name, e.line);
    if (sym.kind !== 'array') throw new SketchError(`"${e.name}" não é uma lista.`, e.line);
    const index = this.constant(e.index);
    if (index !== null && (index < 0 || index >= sym.length)) {
      throw new SketchError(`a lista "${e.name}" vai de 0 a ${sym.length - 1}.`, e.line);
    }
    this.value(e.index);
    for (let size: number = memorySize(sym.type); size > 1; size /= 2) {
      asm.add(24, 24);
      asm.adc(25, 25);
    }
    asm.subi(24, -sym.address & 0xff);
    asm.sbci(25, (-sym.address >> 8) & 0xff);
    asm.movw(30, 24);
    return sym.type;
  }

  private jumpIfFalse(cond: Expr, target: Label): void {
    this.truth(cond);
    this.asm.brFar('eq', target);
  }

  // ---------- chamadas ----------

  private arity(e: { name: string; args: Expr[]; line: number }, ...allowed: number[]): void {
    if (!allowed.includes(e.args.length)) {
      throw new SketchError(
        `${e.name}() recebe ${allowed.join(' ou ')} ${allowed.at(-1) === 1 ? 'valor' : 'valores'}, mas vieram ${e.args.length}.`,
        e.line,
      );
    }
  }

  private pinConstant(e: Expr): number | null {
    const pin = this.constant(e);
    if (pin !== null && (pin < 0 || pin >= PIN_COUNT)) {
      throw new SketchError(`o Arduino Uno não tem o pino ${pin}.`, e.line);
    }
    return pin;
  }

  private notePin(pin: number | null, what = 'GPIO'): void {
    if (pin !== null) this.features.add(`${what} ${pin >= 14 ? `A${pin - 14}` : `D${pin}`}`);
  }

  /** Emite a chamada. Devolve true quando deixa um valor em r24:r25. */
  private call(e: Extract<Expr, { kind: 'call' }>): boolean {
    const { asm } = this;
    const own = this.findFunction(e.name);
    if (own) {
      this.arity(e, own.params.length);
      this.current?.calls.set(e.name, e.line);
      const isNumber = (i: number) => own.params[i].type !== 'string';
      e.args.forEach((arg, i) => {
        if (!isNumber(i)) return;
        this.valueFor(arg, own.params[i].type);
        this.push(sizeOf(own.params[i].type));
      });
      // Textos por último: calcular um deles pode chamar outras funções
      const texts = own.params.flatMap((p, i) => (isNumber(i) ? [] : [{ at: p.address, parts: this.prepare(this.textParts(this.asText(e.args[i]))) }]));
      [...own.params.keys()].reverse().filter(isNumber).forEach((i) => {
        const p = own.params[i];
        this.pop(sizeOf(p.type));
        this.storeWhole(p.address, p.type);
      });
      for (const { at, parts } of texts) this.writeText(parts, at, TEXT_BYTES);
      asm.call(own.label);
      return own.decl.returns !== null;
    }
    const constant = (value: number): Expr => ({ kind: 'num', value, line: e.line });
    if (Object.hasOwn(LIBRARY_CALLS, e.name)) {
      const { name, params, defaults = [] } = LIBRARY_CALLS[e.name];
      this.arity(e, ...Array.from({ length: defaults.length + 1 }, (_, i) => params - defaults.length + i));
      const filled = defaults.slice(defaults.length - (params - e.args.length)).map(constant);
      return this.call({ ...e, name, args: e.args.length === params ? e.args : [...e.args, ...filled] });
    }

    switch (e.name) {
      // Uso interno da biblioteca: memória, saída e entrada da Serial
      case '__peek':
        this.value(e.args[0]);
        asm.movw(30, 24);
        asm.ldZ(24, 0);
        this.fit('char');
        return true;
      case '__poke':
        this.pair(e.args[0], e.args[1]);
        asm.movw(30, 22);
        asm.stZ(24, 0);
        return false;
      case 'isnan': {
        // Expoente todo em 1 e algum bit na fração
        this.arity(e, 1);
        this.value(e.args[0], 'float');
        const no = asm.label();
        const end = asm.label();
        asm.add(26, 26);
        asm.adc(27, 27);
        asm.cpi(27, 0xff);
        asm.br('ne', no);
        asm.or(24, 25);
        asm.or(24, 26);
        asm.br('eq', no);
        asm.ldi(24, 1);
        asm.jmp(end);
        asm.place(no);
        asm.ldi(24, 0);
        asm.place(end);
        asm.ldi(25, 0);
        return true;
      }
      // __host(objeto, método, valor): a biblioteca do próprio código usa as peças da bancada
      case '__host':
        this.hostCall(e.args[0], this.constant(e.args[1])!, e.args.slice(2));
        for (let i = 0; i < 2; i++) asm.lds(24 + i, HOST.result + i);
        return true;
      case '__put':
        this.value(e.args[0]);
        asm.call(this.routine('putc'));
        return false;
      case '__arrived':
        asm.lds(24, UCSR0A);
        asm.andi(24, 0x80);
        this.boolFrom('ne');
        return true;
      case '__receive':
        asm.lds(24, UDR0);
        asm.ldi(25, 0);
        return true;
      case 'strlen':
      case 'atoi':
      case 'atof':
        this.arity(e, 1);
        this.library(e.name === 'strlen' ? '__length' : e.name === 'atoi' ? '__toInt' : '__toFloat', [this.textInMemory(e.args[0], 0)], e.line);
        return true;
      case 'strcmp':
        this.arity(e, 2);
        this.compareInMemory(e.args[0], e.args[1]);
        return true;
      case 'strcpy':
      case 'strcat': {
        this.arity(e, 2);
        const [to, from] = e.args;
        const sym = to.kind === 'var' ? this.lookup(to.name, to.line) : null;
        if (sym?.kind !== 'array' || sym.type !== 'char') throw new SketchError(`${e.name}() guarda o texto em uma lista de char.`, e.line);
        this.saveText([...(e.name === 'strcat' ? this.textParts(to) : []), ...this.textParts(this.asText(from))], num(sym.address, e.line), sym.length);
        return false;
      }
      case 'pinMode': {
        this.arity(e, 2);
        this.notePin(this.pinConstant(e.args[0]));
        this.pair(e.args[0], e.args[1]);
        asm.call(this.routine('pinMode'));
        return false;
      }
      case 'digitalWrite': {
        this.arity(e, 2);
        this.notePin(this.pinConstant(e.args[0]));
        this.pair(e.args[0], e.args[1]);
        asm.call(this.routine('digitalWrite'));
        return false;
      }
      case 'digitalRead': {
        this.arity(e, 1);
        this.notePin(this.pinConstant(e.args[0]));
        this.value(e.args[0]);
        asm.call(this.routine('digitalRead'));
        return true;
      }
      case 'analogRead': {
        this.arity(e, 1);
        const pin = this.constant(e.args[0]);
        if (pin !== null && !((pin >= 0 && pin <= 5) || (pin >= 14 && pin <= 19))) {
          throw new SketchError('analogRead() só lê os pinos A0 a A5.', e.line);
        }
        this.notePin(pin === null ? null : pin < 14 ? pin + 14 : pin, 'ADC');
        this.value(e.args[0]);
        asm.call(this.routine('analogRead'));
        return true;
      }
      case 'analogWrite': {
        this.arity(e, 2);
        const pin = this.pinConstant(e.args[0]);
        if (pin !== null && !PWM[pin]) {
          throw new SketchError(
            `o pino ${pin >= 14 ? `A${pin - 14}` : `D${pin}`} não tem PWM. Use D3, D5, D6, D9, D10 ou D11.`,
            e.line,
          );
        }
        this.notePin(pin, 'PWM');
        this.pair(e.args[0], e.args[1]);
        asm.call(this.routine('analogWrite'));
        return false;
      }
      case 'tone':
      case 'noTone': {
        if (e.name === 'tone') this.arity(e, 2, 3);
        else this.arity(e, 1);
        const pin = this.pinConstant(e.args[0]);
        this.notePin(pin, 'Buzzer');
        // O buzzer da bancada é ativo: basta o pino em nível alto.
        const at = (value: number): Expr => ({ kind: 'num', value, line: e.line });
        this.pair(e.args[0], at(1));
        asm.call(this.routine('pinMode'));
        this.pair(e.args[0], at(e.name === 'tone' ? 1 : 0));
        asm.call(this.routine('digitalWrite'));
        return false;
      }
      case 'interrupts':
      case 'noInterrupts':
        this.arity(e, 0);
        if (e.name === 'interrupts') asm.sei();
        else asm.cli();
        return false;
      case 'attachInterrupt':
      case 'detachInterrupt': {
        this.arity(e, e.name === 'attachInterrupt' ? 3 : 1);
        const index = this.interruptOf(e.args[0], e.line);
        const bits = 0b11 << (2 * index);
        const change = (address: number, clear: number, set: number) => {
          asm.lds(18, address);
          asm.andi(18, ~clear & 0xff);
          asm.ori(18, set);
          asm.sts(address, 18);
        };
        if (e.name === 'detachInterrupt') {
          change(EIMSK, 1 << index, 0);
          return false;
        }
        const [, target, modeArg] = e.args;
        const fn = target.kind === 'var' ? this.functions.get(target.name) : undefined;
        if (!fn || fn.decl.params.length > 0 || fn.decl.returns !== null) throw new SketchError('o segundo valor de attachInterrupt() é o nome de uma função void, sem parênteses e sem valores.', e.line);
        const mode = this.constant(modeArg);
        if (mode === null || mode < 0 || mode > 3) throw new SketchError('o terceiro valor de attachInterrupt() é RISING, FALLING, CHANGE ou LOW.', e.line);
        const { runs } = this.pinInterrupts![index];
        if (runs.size > 0 && !runs.has(fn.decl.name)) throw new SketchError(`o pino ${index + 2} já tem outra função de interrupção.`, e.line);
        runs.add(fn.decl.name);
        this.notePin(index + 2, 'Interrupção');
        change(EICRA, bits, mode << (2 * index));
        asm.ldi(18, 1 << index);
        asm.sts(EIFR, 18);
        change(EIMSK, 0, 1 << index);
        return false;
      }
      case 'random':
        this.arity(e, 1, 2);
        return this.call({ ...e, name: '__random', args: e.args.length === 1 ? [constant(0), ...e.args] : e.args });
      case 'millis':
      case 'micros':
        this.arity(e, 0);
        asm.call(this.routine(e.name));
        return true;
      case 'delay':
      case 'delayMicroseconds':
        this.arity(e, 1);
        if (e.name === 'delay' && this.kindOf(e.args[0]) !== 'int') return this.call({ ...e, name: '__delay' });
        this.value(e.args[0]);
        asm.call(this.routine(e.name === 'delay' ? 'delayMs' : 'delayUs'));
        return false;
      case 'readDistanceCm':
        this.arity(e, 0);
        this.features.add('HC-SR04');
        asm.lds(24, GPIOR0_DISTANCE);
        asm.ldi(25, 0);
        return true;
      case 'min':
      case 'max':
        this.arity(e, 2);
        this.pair(e.args[0], e.args[1], this.kindOf(e));
        this.pickExtreme(e.name, this.kindOf(e));
        return true;
      case 'constrain': {
        this.arity(e, 3);
        const [value, low, high] = e.args;
        const kind = this.kindOf(e);
        this.pair(value, low, kind);
        this.pickExtreme('max', kind);
        this.push(kind === 'int' ? 2 : 4);
        this.value(high, kind);
        this.popLeft(kind !== 'int');
        this.pickExtreme('min', kind);
        return true;
      }
      case 'abs': {
        this.arity(e, 1);
        const kind = this.emit(e.args[0]);
        const positive = asm.label();
        asm.cpi(kind === 'int' ? 25 : 27, 0);
        asm.br('ge', positive);
        this.negate(kind);
        asm.place(positive);
        return true;
      }
    }
    throw new SketchError(`não conheço a função ${e.name}().`, e.line);
  }

  /** O menor ou o maior dos dois valores de pair(). */
  private pickExtreme(which: 'min' | 'max', kind: Kind): void {
    const { asm } = this;
    const keep = asm.label();
    const less = this.compare(kind);
    asm.br(which === 'min' ? INVERSE[less] : less, keep);
    asm.movw(24, 22);
    if (kind !== 'int') asm.movw(26, 20);
    asm.place(keep);
  }

  /** Devolve true quando deixa um valor em r24:r25. */
  private method(e: MethodCall): boolean {
    const { asm } = this;
    if (!e.on && this.objectNumber(e.object)) return this.libraryMethod(e);
    if (e.on || (e.object !== 'Serial' && !this.sketch.servos.has(e.object))) return this.textMethod(e);
    if (e.object === 'Serial') {
      if (e.name === 'begin') {
        this.arity(e, 1);
        const baud = this.constant(e.args[0]);
        if (baud === null || baud < 300 || baud > 1_000_000) {
          throw new SketchError('use uma velocidade como Serial.begin(9600).', e.line);
        }
        const ubrr = Math.max(0, Math.round(16_000_000 / 16 / baud) - 1);
        asm.ldi(16, ubrr >> 8);
        asm.sts(UBRR0H, 16);
        asm.ldi(16, ubrr & 0xff);
        asm.sts(UBRR0L, 16);
        // Liga a transmissão e a recepção
        asm.ldi(16, 0x18);
        asm.sts(UCSR0B, 16);
        this.features.add(`UART ${baud}bps`);
        return false;
      }
      if (e.name === 'print' || e.name === 'println') {
        if (e.name === 'print') this.arity(e, 1, 2);
        else this.arity(e, 0, 1, 2);
        this.features.add('Serial Monitor');
        this.printArgs(e);
        return false;
      }
      switch (e.name) {
        case 'write':
          this.arity(e, 1);
          this.features.add('Serial Monitor');
          if (this.isText(e.args[0])) this.render(this.prepare(this.textParts(e.args[0])));
          else {
            this.value(e.args[0]);
            asm.call(this.routine('putc'));
          }
          return false;
        case 'flush':
          this.arity(e, 0);
          return false;
        case 'available':
        case 'peek':
        case 'read':
        case 'parseInt':
          this.arity(e, 0);
          this.library(e.name === 'peek' ? '__peekSerial' : `__${e.name}`, [], e.line);
          return true;
      }
    } else if (this.sketch.servos.has(e.object)) {
      if (e.name === 'attach') {
        this.arity(e, 1, 3);
        const pin = this.constant(e.args[0]);
        if (pin === null || pin < 2 || pin > 19) {
          throw new SketchError('o servo precisa de um pino fixo, de D2 a D13 ou de A0 a A5.', e.line);
        }
        if (pin === 9) asm.sbi(0x04, 1);
        const slot = { pin, address: this.servoSlot(e.object, e.line) };
        if (!this.debug.servos.some((s) => s.address === slot.address)) this.debug.servos.push(slot);
        this.features.add(`Servo PWM ${pin >= 14 ? `A${pin - 14}` : `D${pin}`}`);
        return false;
      }
      if (e.name === 'write') {
        this.arity(e, 1);
        this.value(e.args[0]);
        asm.call(this.routine('servoWrite'));
        const address = this.servoSlot(e.object, e.line);
        asm.sts(address, 24);
        asm.ldi(25, 0xa5);
        asm.sts(address + 1, 25);
        this.features.add('Servo PWM');
        return false;
      }
    }
    throw new SketchError(`${e.object}.${e.name}() ainda não funciona aqui.`, e.line);
  }

  private printArgs({ name, args: [arg, format] }: MethodCall): void {
    const end = name === 'println' ? '\n' : '';
    if (arg?.kind === 'str') this.printText(arg.value + end);
    else {
      if (arg && this.isText(arg)) this.render(this.prepare(this.textParts(arg)));
      else if (arg) this.printNumber(arg, format);
      this.printText(end);
    }
  }

  // ---------- bibliotecas que falam com as peças ----------

  /** Número do objeto, ou 0 quando o nome não é de uma biblioteca. */
  private objectNumber(name: string): number {
    return this.objects.findIndex((o) => o.name === name) + 1;
  }

  private hostMethod(e: MethodCall): { returns: HostKind | null } | null {
    const object = e.on ? undefined : this.objects[this.objectNumber(e.object) - 1];
    return object ? (hostClass(object.cls)!.methods[e.name] ?? null) : null;
  }

  private createObject({ name, cls, args, line }: LibraryObject): void {
    const kind = hostClass(cls)!;
    this.arity({ name: cls, args, line }, ...range(kind.ctor));
    this.features.add(cls);
    const handle = num(this.objectNumber(name), line);
    this.hostCall(handle, 0, [num(HOST_CLASSES.indexOf(kind), line), ...args]);
    if (cls === 'Stepper') args.slice(1).forEach((pin) => this.call({ kind: 'call', name: 'pinMode', args: [pin, num(1, line)], line }));
  }

  /** Um valor para a biblioteca: número, endereço de uma lista, ou &variável (endereço + tamanho × 65536). */
  private hostValue(e: Expr): void {
    if (e.kind === 'ref' || e.kind === 'var') {
      const object = this.objectNumber(e.name);
      if (object) return this.value(num(object, e.line), 'float');
      const sym = this.lookup(e.name, e.line);
      if (sym.kind === 'array' || (e.kind === 'ref' && sym.kind === 'var')) {
        return this.value(num(sym.address + memorySize(sym.type) * 65536, e.line), 'float');
      }
      if (e.kind === 'ref') throw new SketchError(`&${e.name} precisa ser uma variável ou um objeto.`, e.line);
    }
    this.value(e, 'float');
  }

  /** Deixa os valores no endereço reservado e chama: quem responde é a peça ligada na bancada. */
  private hostCall(handle: Expr, op: number, args: Expr[]): void {
    const { asm } = this;
    if (args.length > HOST_MAX_ARGS) throw new SketchError('são valores demais aqui.', handle.line);
    args.forEach((a) => {
      this.hostValue(a);
      this.push(4);
    });
    this.value(handle);
    asm.sts(HOST.handle, 24);
    for (let i = args.length - 1; i >= 0; i--) {
      this.pop(4);
      for (let b = 0; b < 4; b++) asm.sts(HOST.args + i * 4 + b, 24 + b);
    }
    asm.ldi(24, args.length);
    asm.sts(HOST.count, 24);
    asm.ldi(24, op);
    asm.sts(HOST.op, 24);
  }

  private libraryMethod(e: MethodCall): boolean {
    const { asm } = this;
    const number = this.objectNumber(e.object);
    const { cls } = this.objects[number - 1];
    const kind: HostClass = hostClass(cls)!;
    const handle = num(number, e.line);
    if (cls === 'Stepper' && e.name === 'step') {
      this.arity(e, 1);
      this.library('__step', [handle, e.args[0]], e.line);
      return false;
    }
    const method = kind.methods[e.name];
    if (method && !e.name.startsWith('#')) {
      this.arity(e, ...range(method.args));
      this.hostCall(handle, methodIndex(kind, e.name) + 1, e.args);
      if (!method.returns) return false;
      for (let i = 0; i < (method.returns === 'int' ? 2 : 4); i++) asm.lds(24 + i, HOST.result + i);
      return true;
    }
    if (kind.text && ['print', 'println', 'write'].includes(e.name)) {
      if (e.name === 'print') this.arity(e, 1, 2);
      else if (e.name === 'write') this.arity(e, 1);
      else this.arity(e, 0, 1, 2);
      // O valor é calculado antes: a conta pode escrever na Serial
      let args = e.args.map((a) => (this.isText(a) ? a : this.hoist(a)));
      if (e.name === 'write' && !this.isText(args[0])) args = [{ kind: 'cast', type: 'char', arg: args[0], line: e.line }];
      const parts = args[0] && args[0].kind !== 'str' && this.isText(args[0]) ? this.prepare(this.textParts(args[0])) : null;
      asm.ldi(24, number);
      asm.sts(HOST.out, 24);
      if (parts) {
        this.render(parts);
        if (e.name === 'println') this.printText('\n');
      } else this.printArgs({ ...e, args });
      asm.ldi(24, 0);
      asm.sts(HOST.out, 24);
      return false;
    }
    throw new SketchError(`${e.object}.${e.name}() ainda não funciona aqui.`, e.line);
  }

  private printNumber(arg: Expr, format: Expr | undefined): void {
    const kind = this.kindOf(arg);
    if (format && kind !== 'float') {
      const base = this.constant(format);
      if (base === null || base < 2 || base > 16) {
        throw new SketchError('o segundo valor do print é HEX, BIN, OCT ou DEC; com float, é o número de casas depois da vírgula.', format.line);
      }
      if (base !== 10) {
        // Como no Arduino: um negativo aparece com os 32 bits
        this.library('__printBase', [{ kind: 'cast', type: 'ulong', arg, line: arg.line }, format], arg.line);
        return;
      }
      format = undefined;
      if (this.isChar(arg)) arg = { kind: 'cast', type: 'int', arg, line: arg.line };
    }
    if (this.isChar(arg)) {
      this.value(arg);
      this.asm.call(this.routine('putc'));
      return;
    }
    if (kind === 'int') {
      this.value(arg);
      this.asm.call(this.routine('printInt'));
      return;
    }
    const { line } = arg;
    const name = kind === 'float' ? '__printFloat' : kind === 'long' ? '__printLong' : '__printULong';
    const digits: Expr = format ?? { kind: 'num', value: 2, line };
    this.call({ kind: 'call', name, args: kind === 'float' ? [arg, digits] : [arg], line });
  }

  private printText(text: string): void {
    if (!text) return;
    let label = this.strings.get(text);
    if (!label) this.strings.set(text, (label = this.asm.label()));
    this.asm.ldiZ(label);
    this.asm.call(this.routine('puts'));
  }

  // ---------- textos ----------

  private library(name: string, args: Expr[], line: number): void {
    this.call({ kind: 'call', name, args, line });
  }

  /** É um char? Decide se o print mostra a letra ou o número. */
  private isChar(e: Expr): boolean {
    switch (e.kind) {
      case 'num':
        return e.char === true;
      case 'cast':
        return e.type === 'char';
      case 'ternary':
        return this.isChar(e.then) && this.isChar(e.else);
      case 'call':
        return this.functions.get(e.name)?.decl.returns === 'char';
      case 'method':
        return e.name === 'charAt';
      case 'var':
      case 'index': {
        const sym = this.lookup(e.name, e.line);
        return (sym.kind === 'text' && sym.length === null && e.kind === 'index') || (sym.kind === (e.kind === 'var' ? 'var' : 'array') && sym.type === 'char');
      }
      default:
        return false;
    }
  }

  private isText(e: Expr): boolean {
    if (e.kind === 'str') return true;
    if (e.kind === 'var') {
      const sym = this.lookup(e.name, e.line);
      return (sym.kind === 'array' && sym.type === 'char') || this.isString(e);
    }
    if (e.kind === 'ternary') return this.isText(e.then) || this.isText(e.else);
    return this.isString(e);
  }

  /** Só uma String soma textos; "a" + 1, no C++, faz conta com endereço. */
  private isString(e: Expr): boolean {
    switch (e.kind) {
      case 'var':
      case 'index': {
        const sym = this.lookup(e.name, e.line);
        return sym.kind === 'text' && (sym.length === null) === (e.kind === 'var');
      }
      case 'call':
        return e.name === 'String' || this.functions.get(e.name)?.decl.returns === 'string';
      case 'method':
        return ['substring', 'readString', 'readStringUntil'].includes(e.name);
      case 'ternary':
        return this.isString(e.then) && this.isString(e.else);
      case 'binary':
        return e.op === '+' && (this.isText(e.left) || this.isText(e.right));
      default:
        return false;
    }
  }

  private asText(e: Expr): Expr {
    if (this.isText(e)) return e;
    throw new SketchError('aqui vai um texto. Para converter um número, use String(valor).', e.line);
  }

  private textParts(e: Expr): TextPart[] {
    const { line } = e;
    switch (e.kind) {
      case 'str':
        return e.value ? [{ kind: 'literal', text: e.value }] : [];
      case 'var':
      case 'index':
        if (!this.isText(e)) break;
        return [{ kind: 'call', name: '__printText', args: [this.textAddress(e.name, e.kind === 'index' ? e.index : null, line)] }];
      case 'ternary':
        if (!this.isText(e)) break;
        return [{ kind: 'choice', cond: e.cond, then: this.textParts(this.asText(e.then)), else: this.textParts(this.asText(e.else)) }];
      case 'binary':
        if (!this.isText(e)) break;
        if (!this.isString(e.left) && !this.isString(e.right)) {
          throw new SketchError('para juntar um texto entre aspas com outro valor, comece com String("...").', line);
        }
        return [...this.textParts(e.left), ...this.textParts(e.right)];
      case 'call':
        if (e.name === 'String') {
          this.arity(e, 0, 1, 2);
          const [arg, format] = e.args;
          if (!arg) return [];
          return format ? [{ kind: 'value', e: arg, format }] : this.textParts(arg);
        }
        break;
      case 'method': {
        const [a, b] = e.args;
        if (e.name === 'substring') {
          this.arity(e, 1, 2);
          return [{ kind: 'call', name: '__printPiece', args: [this.receiver(e), a, b ?? num(32767, line)] }];
        }
        if (e.object === 'Serial' && e.name.startsWith('readString')) {
          this.arity(e, e.name === 'readString' ? 0 : 1);
          return [{ kind: 'call', name: '__readUntil', args: [a ?? num(-1, line)] }];
        }
      }
    }
    return [{ kind: 'value', e }];
  }

  /**
   * Calcula antes tudo o que pode chamar outra função ou montar outro texto. Depois disso,
   * escrever as partes só lê valores prontos.
   */
  private prepare(parts: TextPart[]): TextPart[] {
    const used = new Set<string>();
    const ready = (part: TextPart): TextPart => {
      if (part.kind === 'literal') return part;
      if (part.kind === 'call') return { ...part, args: part.args.map((a) => this.hoist(a)) };
      if (part.kind === 'choice') {
        const cond = this.hoist(part.cond);
        for (const p of [...part.then, ...part.else]) {
          if ((p.kind === 'value' && this.isBusy(p.e)) || p.kind === 'choice') {
            throw new SketchError('este texto com ? : ficou complexo demais. Use if, ou guarde o valor antes.', part.cond.line);
          }
        }
        return { ...part, cond };
      }
      if (part.e.kind === 'call' && this.isText(part.e)) {
        const { name, line } = part.e;
        if (used.has(name)) throw new SketchError(`chame ${name}() uma vez por texto: guarde o primeiro resultado em uma String.`, line);
        used.add(name);
        this.call(part.e);
        return { kind: 'call', name: '__printText', args: [num(this.functions.get(name)!.textAt, line)] };
      }
      return { ...part, e: this.hoist(part.e), format: part.format && this.hoist(part.format) };
    };
    return parts.map(ready);
  }

  /** Calcular e pode chamar função do aluno ou montar outro texto? */
  private isBusy(e: Expr): boolean {
    switch (e.kind) {
      case 'method':
        return true;
      case 'call':
        return this.functions.has(e.name) || e.name.startsWith('str') || e.name.startsWith('ato') || e.args.some((a) => this.isBusy(a));
      case 'index':
        return this.isBusy(e.index);
      case 'cast':
      case 'unary':
        return this.isBusy(e.arg);
      case 'binary':
        return this.isText(e.left) || this.isText(e.right) || this.isBusy(e.left) || this.isBusy(e.right);
      case 'ternary':
        return [e.cond, e.then, e.else].some((x) => this.isBusy(x));
      default:
        return false;
    }
  }

  private hoist(e: Expr): Expr {
    if (!this.isBusy(e)) return e;
    const kind = this.kindOf(e);
    const type: VarType = this.isChar(e) ? 'char' : kind;
    const address = this.allocate(memorySize(type), e.line);
    this.value(e, kind);
    this.store(address, type);
    const name = `#${this.hoisted++}`;
    this.scopes[0].set(name, { kind: 'var', address, type, readonly: true });
    return { kind: 'var', name, line: e.line };
  }

  /** Escreve as partes já preparadas no destino atual: Serial ou memória. */
  private render(parts: TextPart[]): void {
    const { asm } = this;
    for (const part of parts) {
      if (part.kind === 'literal') this.printText(part.text);
      else if (part.kind === 'value') this.printNumber(part.e, part.format);
      else if (part.kind === 'call') this.library(part.name, part.args, 1);
      else {
        const otherwise = asm.label();
        const end = asm.label();
        this.jumpIfFalse(part.cond, otherwise);
        this.render(part.then);
        asm.jmp(end);
        asm.place(otherwise);
        this.render(part.else);
        asm.place(end);
      }
    }
  }

  /** Escreve as partes na memória e fecha com zero. O que passar do espaço é cortado. */
  private writeText(parts: TextPart[], address: number, bytes: number): void {
    const { asm } = this;
    const sink = this.sink!;
    const set = (at: number, value: number) => {
      asm.ldi(18, value);
      asm.sts(at, 18);
    };
    set(sink, address & 0xff);
    set(sink + 1, address >> 8);
    set(sink + 2, bytes - 1);
    this.render(parts);
    asm.lds(30, sink);
    asm.lds(31, sink + 1);
    asm.ldi(18, 0);
    asm.stZ(18, 0);
    asm.sts(sink + 1, 18);
  }

  private scratchAt(slot: 0 | 1, line: number): number {
    return (this.scratch[slot] ??= this.allocate(TEXT_BYTES, line));
  }

  /** Guarda em uma variável. Passa por um rascunho, porque o texto novo pode usar o antigo. */
  private saveText(parts: TextPart[], to: Expr, bytes: number): void {
    const scratch = this.scratchAt(0, to.line);
    this.writeText(this.prepare(parts), scratch, TEXT_BYTES);
    this.library('__copy', [num(scratch, to.line), to, num(bytes - 1, to.line)], to.line);
  }

  private textAddress(name: string, index: Expr | null, line: number): Expr {
    const sym = this.lookup(name, line);
    if (sym.kind === 'array' && sym.type === 'char' && !index) return num(sym.address, line);
    if (sym.kind !== 'text') throw new SketchError(`"${name}" não é um texto.`, line);
    if ((sym.length === null) !== (index === null)) throw new SketchError(`"${name}" é uma lista de textos: use ${name}[posição].`, line);
    if (!index) return num(sym.address, line);
    const known = this.constant(index);
    if (known !== null && (known < 0 || known >= sym.length!)) {
      throw new SketchError(`a lista "${name}" vai de 0 a ${sym.length! - 1}.`, line);
    }
    const offset: Expr = { kind: 'binary', op: '*', left: { kind: 'cast', type: 'int', arg: index, line }, right: num(sym.bytes, line), line };
    return { kind: 'binary', op: '+', left: num(sym.address, line), right: offset, line };
  }

  /** Endereço de um texto pronto para ler; o que ainda não está na memória vai para o rascunho. */
  private textInMemory(e: Expr, slot: 0 | 1): Expr {
    const text = this.asText(e);
    if (text.kind === 'var' || text.kind === 'index') return this.textAddress(text.name, text.kind === 'index' ? text.index : null, e.line);
    const at = this.scratchAt(slot, e.line);
    this.writeText(this.prepare(this.textParts(text)), at, TEXT_BYTES);
    return num(at, e.line);
  }

  private receiver(e: MethodCall): Expr {
    return e.on ? this.textInMemory(e.on, 1) : this.textAddress(e.object, null, e.line);
  }

  private compareTexts(op: BinaryOp, left: Expr, right: Expr): void {
    if (!['==', '!=', '<', '>', '<=', '>='].includes(op)) {
      throw new SketchError(`${op} não funciona com texto.`, left.line);
    }
    if (!this.isString(left) && !this.isString(right)) {
      throw new SketchError('para comparar listas de char, use strcmp(a, b) == 0. Com String, == funciona.', left.line);
    }
    this.compareInMemory(left, right);
    this.push(2);
    this.load(0, 'int');
    this.popLeft(false);
    this.operate(op, 'int');
  }

  /** Menor que zero, zero ou maior que zero, como strcmp. */
  private compareInMemory(left: Expr, right: Expr): void {
    // O da direita pode usar o rascunho 0 enquanto é montado, então o da esquerda espera no 1
    const b = this.textInMemory(right, 0);
    if (left.kind === 'var' || left.kind === 'index') {
      this.library('__compare', [this.textInMemory(left, 1), b], left.line);
      return;
    }
    if (b.kind === 'num' && b.value === this.scratch[0] && this.textParts(left).some((p) => (p.kind === 'value' && this.isBusy(p.e)) || p.kind === 'choice')) {
      throw new SketchError('esta comparação ficou complexa demais. Guarde um dos textos em uma String antes.', left.line);
    }
    this.library('__compare', [this.textInMemory(left, 1), b], left.line);
  }

  private textMethod(e: MethodCall): boolean {
    const { line, args: list } = e;
    const [a, b] = list;
    const target = e.on ?? ({ kind: 'var', name: e.object, line } as const);
    if (!this.isString(target)) {
      if (target.kind === 'var') this.lookup(target.name, line);
      throw new SketchError(`.${e.name}() só funciona com String.`, line);
    }
    const run = (name: string, ...more: Expr[]) => {
      this.library(name, [this.receiver(e), ...more], line);
      return true;
    };
    switch (e.name) {
      case 'length':
      case 'toInt':
      case 'toFloat':
        this.arity(e, 0);
        return run(`__${e.name}`);
      case 'charAt':
        this.arity(e, 1);
        return run('__charAt', a);
      case 'equals':
      case 'compareTo':
        this.arity(e, 1);
        if (e.name === 'equals') this.compareTexts('==', target, this.asText(a));
        else this.compareInMemory(target, a);
        return true;
      case 'indexOf': {
        this.arity(e, 1, 2);
        const from = b ?? num(0, line);
        return this.isText(a) ? run('__find', this.textInMemory(a, 0), from) : run('__findChar', a, from);
      }
      case 'startsWith':
      case 'endsWith':
        this.arity(e, 1);
        return run(`__${e.name}`, this.textInMemory(this.isChar(a) ? { kind: 'call', name: 'String', args: [a], line } : a, 0));
      case 'toUpperCase':
      case 'toLowerCase':
      case 'trim':
        this.arity(e, 0);
        this.writable(target);
        run(`__${e.name}`);
        return false;
      case 'setCharAt':
        this.arity(e, 2);
        this.writable(target);
        run('__setCharAt', a, b);
        return false;
      case 'concat':
        this.arity(e, 1);
        this.writable(target);
        this.saveText([...this.textParts(target), ...this.textParts(a)], this.receiver(e), this.bytesOf(target));
        return false;
      case 'reserve':
        return false;
    }
    throw new SketchError(`.${e.name}() ainda não funciona aqui.`, line);
  }

  private bytesOf(e: Expr): number {
    const sym = e.kind === 'var' || e.kind === 'index' ? this.lookup(e.name, e.line) : null;
    return sym?.kind === 'text' ? sym.bytes : TEXT_BYTES;
  }

  private writable(e: Expr): void {
    const sym = e.kind === 'var' || e.kind === 'index' ? this.lookup(e.name, e.line) : null;
    if (sym?.kind !== 'text') throw new SketchError('guarde o texto em uma String antes de mudar ele.', e.line);
    if (sym.readonly) throw new SketchError(`"${(e as { name: string }).name}" é constante e não pode mudar.`, e.line);
  }

  private declareText(v: VarDecl): void {
    const inits = v.array ? v.array.init : v.init ? [v.init] : [];
    const length = v.array ? (v.array.size ? this.constant(v.array.size) : inits.length) : 1;
    if (length === null || !Number.isInteger(length) || length < 1 || length < inits.length) {
      throw new SketchError(`o tamanho da lista "${v.name}" não está certo.`, v.line);
    }
    const literals = inits.every((i) => i.kind === 'str');
    if (v.isStatic && !literals) {
      throw new SketchError(`"${v.name}" é static: comece com um texto fixo e mude o valor depois.`, v.line);
    }
    if (v.isConst && inits.length === 0) throw new SketchError(`falta o valor da constante "${v.name}".`, v.line);
    // Um texto que nunca muda ocupa só o tamanho dele
    const bytes = v.isConst && literals ? Math.max(...inits.map((i) => (i as { value: string }).value.length)) + 1 : TEXT_BYTES;
    const address = this.allocate(length * bytes, v.line);
    const write = () => {
      for (let i = 0; i < length; i++) {
        const init = inits[i];
        this.writeText(init ? this.prepare(this.textParts(this.asText(init))) : [], address + i * bytes, Math.min(bytes, 256));
      }
    };
    if (v.isStatic) this.staticInits.push(write);
    else write();
    this.define(v.name, { kind: 'text', address, bytes, length: v.array ? length : null, readonly: v.isConst }, 'string');
  }

  // ---------- comandos ----------

  private emitFunction(fn: FunctionInfo): void {
    this.current = fn;
    this.asm.place(fn.label);
    this.scopes.push(new Map());
    // Assim o passo a passo também para em um loop() vazio
    if (fn.decl.name === 'loop') this.markLine(fn.decl.line);
    fn.params.forEach(({ address, type }, i) =>
      this.define(
        fn.decl.params[i].name,
        type === 'string' ? { kind: 'text', address, bytes: TEXT_BYTES, length: null, readonly: false } : { kind: 'var', address, type, readonly: false },
        type,
      ),
    );
    if (fn.textAt) this.writeText([], fn.textAt, TEXT_BYTES);
    this.block(fn.decl.body);
    this.closeScope();
    if (fn.decl.returns) this.load(0, KIND_OF[fn.decl.returns]);
    this.asm.ret();
    this.current = null;
  }

  private block(body: Stmt[]): void {
    this.scopes.push(new Map());
    body.forEach((s) => this.statement(s));
    this.closeScope();
  }

  /** O começo e o avanço de um for ficam na linha do próprio for, que já é marcada. */
  private statement(s: Stmt, marked = true): void {
    const { asm } = this;
    if (marked && s.kind !== 'block' && s.kind !== 'loop') this.markLine(s.line);
    switch (s.kind) {
      case 'decl':
        s.vars.forEach((v) => this.declare(v));
        return;
      case 'block':
        this.block(s.body);
        return;
      case 'expr':
        if (s.expr.kind === 'method') this.method(s.expr);
        else if (s.expr.kind === 'call') this.call(s.expr);
        return;
      case 'assign':
        this.assign(s);
        return;
      case 'if': {
        const otherwise = asm.label();
        const end = asm.label();
        this.jumpIfFalse(s.cond, otherwise);
        this.block([s.then]);
        if (s.else) asm.jmp(end);
        asm.place(otherwise);
        if (s.else) this.block([s.else]);
        asm.place(end);
        return;
      }
      case 'loop': {
        const top = asm.label();
        const breakTo = asm.label();
        const continueTo = asm.label();
        this.scopes.push(new Map());
        if (s.init) this.statement(s.init, false);
        asm.place(top);
        this.markLine(s.line);
        if (s.cond && !s.testAfter) this.jumpIfFalse(s.cond, breakTo);
        this.loops.push({ breakTo, continueTo });
        this.block([s.body]);
        this.loops.pop();
        asm.place(continueTo);
        if (s.step) this.statement(s.step, false);
        if (s.cond && s.testAfter) this.jumpIfFalse(s.cond, breakTo);
        asm.jmp(top);
        asm.place(breakTo);
        this.closeScope();
        return;
      }
      case 'break':
      case 'continue': {
        const loop = [...this.loops].reverse().find((l) => s.kind === 'break' || l.continueTo);
        if (!loop) throw new SketchError(`"${s.kind}" só funciona dentro de for ou while.`, s.line);
        asm.jmp(s.kind === 'break' ? loop.breakTo : loop.continueTo!);
        return;
      }
      case 'switch':
        this.switchStatement(s);
        return;
      case 'return': {
        const returns = this.current?.decl.returns ?? null;
        if ((returns !== null) !== (s.value !== null)) {
          throw new SketchError(
            returns ? 'esta função precisa devolver um valor.' : 'uma função void não devolve valor.',
            s.line,
          );
        }
        if (s.value && returns === 'string') this.writeText(this.prepare(this.textParts(this.asText(s.value))), this.current!.textAt, TEXT_BYTES);
        else if (s.value && returns) this.valueFor(s.value, returns);
        asm.ret();
      }
    }
  }

  private assign(s: Extract<Stmt, { kind: 'assign' }>): void {
    const { asm } = this;
    const { target } = s;
    const sym = this.lookup(target.name, target.line);
    if (sym.kind === 'const' || ((sym.kind === 'var' || sym.kind === 'text') && sym.readonly)) {
      throw new SketchError(`"${target.name}" é constante e não pode mudar.`, s.line);
    }
    if (sym.kind === 'text') {
      if (sym.length === null && target.kind === 'index') {
        if (s.op) throw new SketchError('em uma letra do texto só funciona "=".', s.line);
        this.library('__setCharAt', [num(sym.address, s.line), target.index, s.value], s.line);
        return;
      }
      const at = this.textAddress(target.name, target.kind === 'index' ? target.index : null, s.line);
      if (s.op && s.op !== '+') throw new SketchError(`${s.op}= não funciona com texto.`, s.line);
      this.saveText([...(s.op ? this.textParts(target) : []), ...this.textParts(s.op ? s.value : this.asText(s.value))], at, sym.bytes);
      return;
    }
    if ((target.kind === 'var') !== (sym.kind === 'var')) {
      throw new SketchError(
        sym.kind === 'array'
          ? `"${target.name}" é uma lista: use ${target.name}[posição].`
          : `"${target.name}" não é uma lista.`,
        s.line,
      );
    }
    const value: Expr = s.op
      ? { kind: 'binary', op: s.op, left: target, right: s.value, line: s.line }
      : s.value;
    this.valueFor(value, sym.type);
    if (target.kind === 'var') {
      this.store(sym.address, sym.type);
      return;
    }
    this.push(sizeOf(sym.type));
    this.elementAddress(target);
    this.pop(sizeOf(sym.type));
    for (let i = 0; i < memorySize(sym.type); i++) asm.stZ(24 + i, i);
  }

  private switchStatement(s: Extract<Stmt, { kind: 'switch' }>): void {
    const { asm } = this;
    const type: VarType = this.kindOf(s.value) === 'int' ? 'int' : 'long';
    const chosen = this.allocate(sizeOf(type), s.line);
    this.valueFor(s.value, type);
    this.store(chosen, type);
    const end = asm.label();
    const labels = s.cases.map(() => asm.label());
    s.cases.forEach(({ match }, i) => {
      if (!match) return;
      const value = this.constant(match);
      if (value === null) throw new SketchError('depois de case vai um número fixo.', match.line);
      this.load(this.coerce(value, type, match.line), KIND_OF[type]);
      for (let b = 0; b < sizeOf(type); b++) {
        asm.lds(18, chosen + b);
        if (b === 0) asm.cp(24, 18);
        else asm.cpc(24 + b, 18);
      }
      asm.brFar('eq', labels[i]);
    });
    const fallback = s.cases.findIndex((c) => !c.match);
    asm.jmp(fallback < 0 ? end : labels[fallback]);
    this.loops.push({ breakTo: end, continueTo: null });
    this.scopes.push(new Map());
    s.cases.forEach((c, i) => {
      asm.place(labels[i]);
      c.body.forEach((b) => this.statement(b));
    });
    this.closeScope();
    this.loops.pop();
    asm.place(end);
  }

  private rejectRecursion(): void {
    const state = new Map<string, 'open' | 'done'>();
    const visit = (name: string): void => {
      state.set(name, 'open');
      for (const [callee, line] of this.functions.get(name)?.calls ?? []) {
        if (state.get(callee) === 'open') {
          throw new SketchError(`a função "${callee}" acaba chamando a si mesma. Isso ainda não funciona aqui.`, line);
        }
        if (!state.has(callee)) visit(callee);
      }
      state.set(name, 'done');
    };
    for (const name of this.functions.keys()) if (!state.has(name)) visit(name);
  }

  // ---------- rotinas fixas ----------

  private startTimers(): void {
    const { asm } = this;
    const write = (address: number, value: number) => {
      asm.ldi(16, value);
      asm.sts(address, 16);
    };
    if (this.clock) {
      // A SRAM do chip real liga com lixo
      asm.ldi(16, 0);
      for (let i = 0; i < 9; i++) asm.sts(this.clock.ms + i, 16);
    }
    // Fast PWM de 8 bits com divisor 64: 976 Hz em todos os pinos
    if (this.usesPwm || this.clock) {
      write(0x44, 0x03);
      write(0x45, 0x03);
    }
    if (this.usesPwm) {
      write(0x80, 0x01);
      write(0x81, 0x0b);
      write(0xb0, 0x03);
      write(0xb1, 0x04);
    }
    if (this.clock) {
      write(TIMSK0, 0x01);
      asm.sei();
    } else if (this.pinInterrupts) asm.sei();
  }

  /** Guarda tudo o que o programa estava usando, chama a função do aluno e volta. */
  private emitPinInterrupts(): void {
    const { asm } = this;
    const saved = [0, 1, ...Array.from({ length: 16 }, (_, i) => 16 + i)];
    for (const { entry, runs } of this.pinInterrupts ?? []) {
      asm.place(entry);
      if (runs.size > 0) {
        saved.forEach((r) => asm.push(r));
        asm.in(18, SREG_IO);
        asm.push(18);
        for (const name of runs) asm.call(this.functions.get(name)!.label);
        asm.pop(18);
        asm.out(SREG_IO, 18);
        [...saved].reverse().forEach((r) => asm.pop(r));
      }
      asm.reti();
    }
  }

  /** O número da interrupção, que só existe nos pinos 2 e 3. */
  private interruptOf(arg: Expr, line: number): number {
    const viaPin = arg.kind === 'call' && arg.name === 'digitalPinToInterrupt' && arg.args.length === 1;
    const value = this.constant(viaPin ? arg.args[0] : arg);
    const index = value === null ? -1 : viaPin ? value - 2 : value;
    if (index !== 0 && index !== 1) throw new SketchError('a interrupção só funciona nos pinos 2 e 3. Use digitalPinToInterrupt(2) ou (3).', line);
    return index;
  }

  /** A cada 1.024 µs: soma 1 ms e guarda os 24 µs que sobram até juntar mais 1 ms. */
  private emitClockInterrupt({ ms, fraction, overflows }: NonNullable<Compiler['clock']>): void {
    const { asm } = this;
    const saved = [18, 24, 25, 26, 27];
    const counter = [24, 25, 26, 27];
    const increment = () => {
      asm.subi(24, 0xff);
      [25, 26, 27].forEach((r) => asm.sbci(r, 0xff));
    };
    const read = (address: number) => counter.forEach((r, i) => asm.lds(r, address + i));
    const write = (address: number) => counter.forEach((r, i) => asm.sts(address + i, r));
    saved.forEach((r) => asm.push(r));
    asm.in(18, SREG_IO);
    asm.push(18);

    read(overflows);
    increment();
    write(overflows);
    read(ms);
    increment();
    const whole = asm.label();
    asm.lds(18, fraction);
    asm.subi(18, -3 & 0xff);
    asm.cpi(18, 125);
    asm.br('lo', whole);
    asm.subi(18, 125);
    increment();
    asm.place(whole);
    asm.sts(fraction, 18);
    write(ms);

    asm.pop(18);
    asm.out(SREG_IO, 18);
    saved.reverse().forEach((r) => asm.pop(r));
    asm.reti();
  }

  private emitRoutines(): void {
    const emitted = new Set<Routine>();
    // Uma rotina pode pedir outra, então repete até não faltar nenhuma.
    for (let pending = true; pending; ) {
      pending = false;
      for (const [name, label] of [...this.routines]) {
        if (emitted.has(name)) continue;
        emitted.add(name);
        pending = true;
        this.asm.place(label);
        this.emitRoutine(name);
      }
    }
  }

  /** Executa body para o pino guardado em r22; pinos inexistentes são ignorados. */
  private forEachPin(pins: number[], body: (pin: number) => void): void {
    const { asm } = this;
    for (const pin of pins) {
      const skip = asm.label();
      asm.cpi(22, pin);
      asm.br('ne', skip);
      body(pin);
      asm.ret();
      asm.place(skip);
    }
    asm.ret();
  }

  private emitRoutine(name: Routine): void {
    const { asm } = this;
    const allPins = Array.from({ length: PIN_COUNT }, (_, i) => i);
    const pwmOff = (pin: number) => {
      if (!this.usesPwm || !PWM[pin]) return;
      asm.lds(18, PWM[pin].tccrA);
      asm.andi(18, ~PWM[pin].mask & 0xff);
      asm.sts(PWM[pin].tccrA, 18);
    };

    switch (name) {
      case 'millis':
        asm.cli();
        [24, 25, 26, 27].forEach((r, i) => asm.lds(r, this.clock!.ms + i));
        asm.sei();
        asm.ret();
        return;

      // (estouros × 256 + contador do Timer0) × 4 µs
      case 'micros': {
        const counted = asm.label();
        asm.cli();
        asm.lds(18, TCNT0);
        [25, 26, 27].forEach((r, i) => asm.lds(r, this.clock!.overflows + i));
        asm.lds(19, TIFR0);
        asm.sei();
        // Estourou agora e a interrupção ainda não contou
        asm.andi(19, 0x01);
        asm.br('eq', counted);
        asm.cpi(18, 255);
        asm.br('eq', counted);
        asm.subi(25, 0xff);
        asm.sbci(26, 0xff);
        asm.sbci(27, 0xff);
        asm.place(counted);
        asm.mov(24, 18);
        for (let i = 0; i < 2; i++) {
          asm.add(24, 24);
          [25, 26, 27].forEach((r) => asm.adc(r, r));
        }
        asm.ret();
        return;
      }

      case 'mul':
        asm.mul(24, 22);
        asm.movw(18, 0);
        asm.mul(24, 23);
        asm.add(19, 0);
        asm.mul(25, 22);
        asm.add(19, 0);
        asm.movw(24, 18);
        asm.ret();
        return;

      // r24:r25 ÷ r22:r23, sem sinal → quociente em r24:r25, resto em r26:r27
      case 'udiv': {
        const bit = asm.label();
        const skip = asm.label();
        asm.ldi(26, 0);
        asm.ldi(27, 0);
        asm.ldi(21, 16);
        asm.place(bit);
        asm.add(24, 24);
        asm.adc(25, 25);
        asm.adc(26, 26);
        asm.adc(27, 27);
        asm.cp(26, 22);
        asm.cpc(27, 23);
        asm.br('lo', skip);
        asm.sub(26, 22);
        asm.sbc(27, 23);
        asm.inc(24);
        asm.place(skip);
        asm.dec(21);
        asm.br('ne', bit);
        asm.ret();
        return;
      }

      case 'sdiv': {
        const negateIf = (signReg: number, low: number) => {
          const skip = asm.label();
          asm.cpi(signReg, 0);
          asm.br('ge', skip);
          asm.com(low + 1);
          asm.neg(low);
          asm.sbci(low + 1, 0xff);
          asm.place(skip);
        };
        asm.mov(20, 25);
        asm.eor(20, 23);
        asm.mov(19, 25);
        negateIf(25, 24);
        negateIf(23, 22);
        asm.call(this.routine('udiv'));
        negateIf(20, 24);
        negateIf(19, 26);
        asm.ret();
        return;
      }

      case 'putc': {
        const wait = asm.label();
        const ready = asm.label();
        if (this.sink !== null) {
          const serial = asm.label();
          const full = asm.label();
          asm.lds(18, this.sink + 1);
          asm.cpi(18, 0);
          asm.brFar('eq', serial);
          asm.push(19);
          asm.lds(19, this.sink + 2);
          asm.cpi(19, 0);
          asm.br('eq', full);
          asm.dec(19);
          asm.sts(this.sink + 2, 19);
          asm.push(30);
          asm.push(31);
          asm.lds(30, this.sink);
          asm.mov(31, 18);
          asm.stZ(24, 0);
          asm.subi(30, 0xff);
          asm.sbci(31, 0xff);
          asm.sts(this.sink, 30);
          asm.sts(this.sink + 1, 31);
          asm.pop(31);
          asm.pop(30);
          asm.place(full);
          asm.pop(19);
          asm.ret();
          asm.place(serial);
        }
        if (this.objects.some((o) => hostClass(o.cls)!.text)) {
          const uart = asm.label();
          asm.lds(18, HOST.out);
          asm.cpi(18, 0);
          asm.br('eq', uart);
          asm.sts(HOST.char, 24);
          asm.ret();
          asm.place(uart);
        }
        asm.place(wait);
        asm.lds(18, UCSR0A);
        asm.andi(18, 0x20);
        asm.br('ne', ready);
        asm.jmp(wait);
        asm.place(ready);
        asm.sts(UDR0, 24);
        asm.ret();
        return;
      }

      case 'puts': {
        const next = asm.label();
        const end = asm.label();
        asm.place(next);
        asm.lpmZInc(24);
        asm.cpi(24, 0);
        asm.br('eq', end);
        asm.call(this.routine('putc'));
        asm.jmp(next);
        asm.place(end);
        asm.ret();
        return;
      }

      case 'printInt': {
        const positive = asm.label();
        const digit = asm.label();
        const output = asm.label();
        asm.cpi(25, 0);
        asm.br('ge', positive);
        asm.push(24);
        asm.ldi(24, 45);
        asm.call(this.routine('putc'));
        asm.pop(24);
        this.negate();
        asm.place(positive);
        asm.ldi(17, 0);
        asm.ldi(22, 10);
        asm.ldi(23, 0);
        asm.place(digit);
        asm.call(this.routine('udiv'));
        asm.subi(26, -48 & 0xff);
        asm.push(26);
        asm.inc(17);
        asm.mov(18, 24);
        asm.or(18, 25);
        asm.br('ne', digit);
        asm.place(output);
        asm.pop(24);
        asm.call(this.routine('putc'));
        asm.dec(17);
        asm.br('ne', output);
        asm.ret();
        return;
      }

      case 'delayMs':
      case 'delayUs': {
        const again = asm.label();
        const inner = asm.label();
        const end = asm.label();
        asm.place(again);
        asm.mov(18, 24);
        asm.or(18, 25);
        asm.br('eq', end);
        asm.cpi(25, 0);
        asm.br('lt', end);
        if (name === 'delayMs') {
          // 16.000 ciclos por ms: 3.997 voltas de 4 ciclos mais o custo do laço
          asm.ldi(26, 3997 & 0xff);
          asm.ldi(27, 3997 >> 8);
          asm.place(inner);
          asm.subi(26, 1);
          asm.sbci(27, 0);
          asm.br('ne', inner);
        } else for (let i = 0; i < 6; i++) asm.nop(); // com o laço, 16 ciclos por µs
        asm.subi(24, 1);
        asm.sbci(25, 0);
        asm.jmp(again);
        asm.place(end);
        asm.ret();
        return;
      }

      case 'analogRead': {
        const channel = asm.label();
        const wait = asm.label();
        asm.cpi(24, 14);
        asm.br('lo', channel);
        asm.subi(24, 14);
        asm.place(channel);
        asm.andi(24, 0x07);
        asm.ori(24, 0x40);
        asm.sts(ADMUX, 24);
        asm.ldi(24, 0xc7);
        asm.sts(ADCSRA, 24);
        asm.place(wait);
        asm.lds(24, ADCSRA);
        asm.andi(24, 0x40);
        asm.br('ne', wait);
        asm.lds(24, ADCL);
        asm.lds(25, ADCH);
        asm.ret();
        return;
      }

      // Nas rotinas de pino: r22 = pino, r24:r25 = valor
      case 'pinMode':
        this.forEachPin(allPins, (pin) => {
          const io = pinIo(pin);
          // OUTPUT = 1, INPUT_PULLUP = 2
          asm.cbi(io.ddr, io.bit);
          asm.sbrc(24, 0);
          asm.sbi(io.ddr, io.bit);
          asm.sbrc(24, 1);
          asm.sbi(io.port, io.bit);
        });
        return;

      case 'digitalWrite': {
        const low = asm.label();
        asm.or(24, 25);
        asm.br('eq', low);
        asm.ldi(24, 1);
        asm.place(low);
        this.forEachPin(allPins, (pin) => {
          const io = pinIo(pin);
          pwmOff(pin);
          asm.sbrs(24, 0);
          asm.cbi(io.port, io.bit);
          asm.sbrc(24, 0);
          asm.sbi(io.port, io.bit);
        });
        return;
      }

      case 'digitalRead':
        asm.mov(22, 24);
        asm.ldi(24, 0);
        asm.ldi(25, 0);
        this.forEachPin(allPins, (pin) => {
          const io = pinIo(pin);
          asm.lds(18, io.pin + 0x20);
          asm.sbrc(18, io.bit);
          asm.ldi(24, 1);
        });
        return;

      case 'analogWrite': {
        const off = asm.label();
        const partial = asm.label();
        const full = asm.label();
        const on = asm.label();
        asm.cpi(25, 0);
        asm.br('lt', off);
        asm.br('ne', full);
        asm.cpi(24, 0);
        asm.br('eq', off);
        asm.cpi(24, 255);
        asm.br('ne', partial);
        asm.place(full);
        asm.ldi(24, 1);
        asm.jmp(on);
        asm.place(off);
        asm.ldi(24, 0);
        asm.place(on);
        // 0 e 255 são níveis fixos, como no Arduino
        asm.ldi(25, 0);
        asm.push(24);
        asm.ldi(24, 1);
        asm.call(this.routine('pinMode'));
        asm.pop(24);
        asm.ldi(25, 0);
        asm.jmp(this.routine('digitalWrite'));
        asm.place(partial);
        this.forEachPin(Object.keys(PWM).map(Number), (pin) => {
          const io = pinIo(pin);
          const { tccrA, mask, ocr, wide } = PWM[pin];
          asm.sbi(io.ddr, io.bit);
          if (wide) asm.sts(ocr + 1, 25);
          asm.sts(ocr, 24);
          asm.lds(18, tccrA);
          asm.ori(18, mask);
          asm.sts(tccrA, 18);
        });
        return;
      }

      case 'servoWrite': {
        const notNegative = asm.label();
        const big = asm.label();
        const ok = asm.label();
        asm.cpi(25, 0);
        asm.br('ge', notNegative);
        asm.ldi(24, 0);
        asm.ldi(25, 0);
        asm.place(notNegative);
        asm.cpi(25, 0);
        asm.br('ne', big);
        asm.cpi(24, 181);
        asm.br('lo', ok);
        asm.place(big);
        asm.ldi(24, 180);
        asm.place(ok);
        asm.sts(GPIOR1_SERVO, 24);
        asm.ldi(25, 0xa5);
        asm.sts(GPIOR2_SERVO_ON, 25);
        asm.ret();
        return;
      }

      default:
        emitMathRoutine(asm, name, (other) => this.routine(other));
    }
  }
}

export function compileArduinoSubsetToAvr(sourceCode: string): CompileResult {
  try {
    const { words, features, debug } = new Compiler(sourceCode).compile();
    return {
      ok: true,
      flashWords: words,
      byteLength: words.length * 2,
      instructionCount: words.length,
      intelHex: encodeIntelHex(words),
      detectedFeatures: features,
      debug,
    };
  } catch (err) {
    if (err instanceof SketchError) return { ok: false, error: err.message, line: err.line };
    throw err;
  }
}
