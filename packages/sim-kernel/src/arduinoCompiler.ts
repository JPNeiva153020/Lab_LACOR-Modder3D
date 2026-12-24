import { AvrAssembler, type Branch, type Label } from './avrAssembler.js';
import {
  SketchError,
  parseSketch,
  type BinaryOp,
  type Expr,
  type FunctionDecl,
  type Stmt,
  type VarDecl,
  type VarType,
} from './arduinoParser.js';
import { encodeIntelHex } from './intelHex.js';

/*
 * Compila um subconjunto do C++ do Arduino para código de máquina do ATmega328P.
 *
 * Todo valor é um int de 16 bits em r24:r25; o operando da esquerda espera na pilha.
 * Variáveis locais e parâmetros têm endereço fixo na SRAM, por isso não há recursão.
 */

export interface CompileResultOk {
  ok: true;
  flashWords: Uint16Array;
  byteLength: number;
  instructionCount: number;
  intelHex: string;
  detectedFeatures: string[];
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
  LED_BUILTIN: 13,
  A0: 14,
  A1: 15,
  A2: 16,
  A3: 17,
  A4: 18,
  A5: 19,
};

const NOT_YET: Record<string, string> = {
  millis: 'millis() ainda não funciona aqui. Use delay().',
  micros: 'micros() ainda não funciona aqui. Use delayMicroseconds().',
  map: 'map() ainda não funciona aqui. Faça a conta com * e /.',
  pulseIn: 'pulseIn() ainda não funciona aqui. Use readDistanceCm() para o HC-SR04.',
  random: 'random() ainda não funciona aqui.',
};

type Sym =
  | { kind: 'const'; value: number }
  | { kind: 'var'; address: number; type: VarType; readonly: boolean }
  | { kind: 'array'; address: number; type: VarType; length: number };

interface FunctionInfo {
  decl: FunctionDecl;
  label: Label;
  params: Array<{ address: number; type: VarType }>;
  calls: Map<string, number>;
}

type Routine =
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

class Compiler {
  private readonly asm = new AvrAssembler();
  private readonly features = new Set<string>();
  private readonly routines = new Map<Routine, Label>();
  private readonly strings = new Map<string, Label>();
  private readonly functions = new Map<string, FunctionInfo>();
  private readonly assigned = new Set<string>();
  private readonly scopes: Array<Map<string, Sym>> = [new Map()];
  private readonly loops: Array<{ breakTo: Label; continueTo: Label }> = [];
  private current: FunctionInfo | null = null;
  private nextAddress = SRAM_START;
  private readonly usesPwm: boolean;
  private readonly sketch;

  constructor(source: string) {
    this.sketch = parseSketch(source);
    this.usesPwm = /\banalogWrite\b/.test(source);
  }

  compile(): { words: Uint16Array; features: string[] } {
    const { asm, sketch } = this;
    for (const fn of sketch.functions) {
      if (this.functions.has(fn.name)) throw new SketchError(`a função "${fn.name}" aparece duas vezes.`, fn.line);
      this.functions.set(fn.name, {
        decl: fn,
        label: asm.label(),
        params: fn.params.map((p) => ({ address: this.allocate(2, fn.line), type: p.type })),
        calls: new Map(),
      });
      fn.body.forEach((s) => this.collectAssigned(s));
    }
    const setup = this.functions.get('setup');
    const loop = this.functions.get('loop');
    if (!setup && !loop) {
      throw new SketchError('faltam as funções void setup() e void loop().', 1);
    }
    for (const fn of [setup, loop]) {
      if (fn?.params.length) throw new SketchError(`${fn.decl.name}() não recebe valores.`, fn.decl.line);
    }

    // A pilha começa no fim da SRAM (0x08FF)
    asm.ldi(16, 0xff);
    asm.sts(SPL, 16);
    asm.ldi(16, 0x08);
    asm.sts(SPH, 16);
    if (this.usesPwm) this.startPwmTimers();
    sketch.globals.forEach((v) => this.declare(v));
    if (setup) asm.call(setup.label);
    const again = asm.label();
    asm.place(again);
    if (loop) asm.call(loop.label);
    asm.jmp(again);

    for (const fn of this.functions.values()) this.emitFunction(fn);
    this.rejectRecursion();
    this.emitRoutines();
    for (const [text, label] of this.strings) {
      asm.place(label);
      asm.bytes([...text].map((c) => (c.charCodeAt(0) < 256 ? c.charCodeAt(0) : 63)).concat(0));
    }
    const words = asm.finish();
    if (words.length > FLASH_WORDS) {
      throw new SketchError('o programa ficou maior que a memória do Arduino Uno (32 KB).', 1);
    }
    return { words, features: [...this.features] };
  }

  // ---------- nomes e memória ----------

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
    }
  }

  private lookup(name: string, line: number): Sym {
    for (let i = this.scopes.length - 1; i >= 0; i--) {
      const found = this.scopes[i].get(name);
      if (found) return found;
    }
    if (Object.hasOwn(CONSTANTS, name)) return { kind: 'const', value: CONSTANTS[name] };
    throw new SketchError(`"${name}" não foi declarado.`, line);
  }

  private declare(v: VarDecl): void {
    const scope = this.scopes[this.scopes.length - 1];
    if (scope.has(v.name)) throw new SketchError(`"${v.name}" já foi declarado.`, v.line);

    if (v.array) {
      const length = v.array.size ? this.constant(v.array.size) : v.array.init.length;
      if (length === null || length < 1 || length < v.array.init.length) {
        throw new SketchError(`o tamanho da lista "${v.name}" não está certo.`, v.line);
      }
      const address = this.allocate(length * 2, v.line);
      for (let i = 0; i < length; i++) {
        const init = v.array.init[i];
        if (init) this.value(init);
        else this.loadInt(0, v.line);
        this.store(address + i * 2, v.type);
      }
      scope.set(v.name, { kind: 'array', address, type: v.type, length });
      return;
    }

    const known = v.init ? this.constant(v.init) : null;
    if (known !== null && !this.assigned.has(v.name) && v.type === 'int') {
      this.checkRange(known, v.line);
      scope.set(v.name, { kind: 'const', value: known });
      return;
    }
    if (v.isConst && !v.init) throw new SketchError(`falta o valor da constante "${v.name}".`, v.line);
    const address = this.allocate(2, v.line);
    if (v.init) this.value(v.init);
    else this.loadInt(0, v.line);
    this.store(address, v.type);
    scope.set(v.name, { kind: 'var', address, type: v.type, readonly: v.isConst });
  }

  /** Valor conhecido já na compilação, ou null. */
  private constant(e: Expr): number | null {
    if (e.kind === 'num') return e.value;
    if (e.kind === 'var') {
      const sym = this.lookup(e.name, e.line);
      return sym.kind === 'const' ? sym.value : null;
    }
    if (e.kind === 'unary') {
      const arg = this.constant(e.arg);
      if (arg === null) return null;
      return e.op === '-' ? -arg : arg === 0 ? 1 : 0;
    }
    if (e.kind !== 'binary') return null;
    const a = this.constant(e.left);
    const b = this.constant(e.right);
    if (a === null || b === null) return null;
    switch (e.op) {
      case '+':
        return a + b;
      case '-':
        return a - b;
      case '*':
        return a * b;
      case '/':
      case '%':
        if (b === 0) throw new SketchError('divisão por zero.', e.line);
        return e.op === '/' ? Math.trunc(a / b) : a % b;
      default:
        return null;
    }
  }

  private checkRange(value: number, line: number): void {
    if (value < -32768 || value > 32767) {
      throw new SketchError(`${value} não cabe em um int (vai de -32768 a 32767).`, line);
    }
  }

  // ---------- valores ----------

  private loadInt(value: number, line: number): void {
    this.checkRange(value, line);
    this.asm.ldi(24, value & 0xff);
    this.asm.ldi(25, (value >> 8) & 0xff);
  }

  /** Grava r24:r25 em um endereço fixo, ajustando ao tipo. */
  private store(address: number, type: VarType): void {
    this.fitTo(type);
    this.asm.sts(address, 24);
    this.asm.sts(address + 1, 25);
  }

  private fitTo(type: VarType): void {
    if (type === 'byte') this.asm.ldi(25, 0);
    if (type === 'bool') this.toBool(false);
  }

  /** r24:r25 vira 1 se era diferente de zero (ou o contrário, se negate). */
  private toBool(negate: boolean): void {
    this.asm.or(24, 25);
    this.boolFrom(negate ? 'eq' : 'ne');
  }

  /** r24:r25 = 1 se a condição das flags vale, senão 0. */
  private boolFrom(cond: Branch): void {
    const yes = this.asm.label();
    const end = this.asm.label();
    this.asm.br(cond, yes);
    this.asm.ldi(24, 0);
    this.asm.br(cond === 'eq' ? 'ne' : cond === 'ne' ? 'eq' : cond === 'lt' ? 'ge' : 'lt', end);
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

  /** Avalia a e b; termina com a em r22:r23 e b em r24:r25. */
  private pair(a: Expr, b: Expr): void {
    this.value(a);
    this.asm.push(24);
    this.asm.push(25);
    this.value(b);
    this.asm.pop(23);
    this.asm.pop(22);
  }

  private value(e: Expr): void {
    const { asm } = this;
    const known = this.constant(e);
    if (known !== null) {
      this.loadInt(known, e.line);
      return;
    }
    switch (e.kind) {
      case 'str':
        throw new SketchError('texto só funciona dentro de Serial.print ou Serial.println.', e.line);
      case 'var': {
        const sym = this.lookup(e.name, e.line);
        if (sym.kind !== 'var') throw new SketchError(`"${e.name}" é uma lista: use ${e.name}[posição].`, e.line);
        asm.lds(24, sym.address);
        asm.lds(25, sym.address + 1);
        return;
      }
      case 'index':
        this.elementAddress(e);
        asm.ldZ(24, 0);
        asm.ldZ(25, 1);
        return;
      case 'unary':
        this.value(e.arg);
        if (e.op === '!') this.toBool(true);
        else this.negate();
        return;
      case 'ternary': {
        const otherwise = asm.label();
        const end = asm.label();
        this.jumpIfFalse(e.cond, otherwise);
        this.value(e.then);
        asm.jmp(end);
        asm.place(otherwise);
        this.value(e.else);
        asm.place(end);
        return;
      }
      case 'binary':
        this.binary(e.op, e.left, e.right);
        return;
      case 'call':
        if (!this.call(e)) throw new SketchError(`${e.name}() não devolve um valor.`, e.line);
        return;
      case 'method':
        throw new SketchError(`${e.object}.${e.name}() não devolve um valor aqui.`, e.line);
    }
  }

  private negate(): void {
    this.asm.com(25);
    this.asm.neg(24);
    this.asm.sbci(25, 0xff);
  }

  private binary(op: BinaryOp, left: Expr, right: Expr): void {
    const { asm } = this;
    if (op === '&&' || op === '||') {
      const shortcut = asm.label();
      const end = asm.label();
      this.value(left);
      this.toBool(false);
      asm.cpi(24, 0);
      const go = asm.label();
      asm.br(op === '&&' ? 'ne' : 'eq', go);
      asm.jmp(shortcut);
      asm.place(go);
      this.value(right);
      this.toBool(false);
      asm.jmp(end);
      asm.place(shortcut);
      asm.place(end);
      return;
    }
    this.pair(left, right);
    this.operate(op);
  }

  /** r24:r25 = r22:r23 op r24:r25 */
  private operate(op: BinaryOp): void {
    const { asm } = this;
    switch (op) {
      case '+':
        asm.add(24, 22);
        asm.adc(25, 23);
        return;
      case '-':
        asm.sub(22, 24);
        asm.sbc(23, 25);
        asm.movw(24, 22);
        return;
      case '*':
        asm.call(this.routine('mul'));
        return;
      case '/':
      case '%':
        asm.movw(18, 24);
        asm.movw(24, 22);
        asm.movw(22, 18);
        asm.call(this.routine('sdiv'));
        if (op === '%') asm.movw(24, 26);
        return;
      case '==':
      case '!=':
        asm.cp(22, 24);
        asm.cpc(23, 25);
        this.boolFrom(op === '==' ? 'eq' : 'ne');
        return;
      case '<':
      case '>=':
        asm.cp(22, 24);
        asm.cpc(23, 25);
        this.boolFrom(op === '<' ? 'lt' : 'ge');
        return;
      case '>':
      case '<=':
        asm.cp(24, 22);
        asm.cpc(25, 23);
        this.boolFrom(op === '>' ? 'lt' : 'ge');
        return;
    }
  }

  /** Z = endereço do elemento da lista. */
  private elementAddress(e: Extract<Expr, { kind: 'index' }>): void {
    const { asm } = this;
    const sym = this.lookup(e.name, e.line);
    if (sym.kind !== 'array') throw new SketchError(`"${e.name}" não é uma lista.`, e.line);
    const index = this.constant(e.index);
    if (index !== null && (index < 0 || index >= sym.length)) {
      throw new SketchError(`a lista "${e.name}" vai de 0 a ${sym.length - 1}.`, e.line);
    }
    this.value(e.index);
    asm.add(24, 24);
    asm.adc(25, 25);
    asm.subi(24, -sym.address & 0xff);
    asm.sbci(25, (-sym.address >> 8) & 0xff);
    asm.movw(30, 24);
  }

  private jumpIfFalse(cond: Expr, target: Label): void {
    this.value(cond);
    this.asm.or(24, 25);
    const go = this.asm.label();
    this.asm.br('ne', go);
    this.asm.jmp(target);
    this.asm.place(go);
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
    const own = this.functions.get(e.name);
    if (own) {
      this.arity(e, own.params.length);
      this.current?.calls.set(e.name, e.line);
      e.args.forEach((arg) => {
        this.value(arg);
        asm.push(24);
        asm.push(25);
      });
      [...own.params].reverse().forEach((p) => {
        asm.pop(25);
        asm.pop(24);
        this.store(p.address, p.type);
      });
      asm.call(own.label);
      return own.decl.returnsValue;
    }
    if (Object.hasOwn(NOT_YET, e.name)) throw new SketchError(NOT_YET[e.name], e.line);

    switch (e.name) {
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
      case 'delay':
      case 'delayMicroseconds':
        this.arity(e, 1);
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
        this.pair(e.args[0], e.args[1]);
        this.pickExtreme(e.name);
        return true;
      case 'constrain': {
        this.arity(e, 3);
        const [value, low, high] = e.args;
        this.pair(value, low);
        this.pickExtreme('max');
        asm.push(24);
        asm.push(25);
        this.value(high);
        asm.pop(23);
        asm.pop(22);
        this.pickExtreme('min');
        return true;
      }
      case 'abs': {
        this.arity(e, 1);
        this.value(e.args[0]);
        const positive = asm.label();
        asm.cpi(25, 0);
        asm.br('ge', positive);
        this.negate();
        asm.place(positive);
        return true;
      }
    }
    throw new SketchError(`não conheço a função ${e.name}().`, e.line);
  }

  /** r24:r25 = menor ou maior entre r22:r23 e r24:r25 */
  private pickExtreme(which: 'min' | 'max'): void {
    const { asm } = this;
    const keep = asm.label();
    asm.cp(22, 24);
    asm.cpc(23, 25);
    asm.br(which === 'min' ? 'ge' : 'lt', keep);
    asm.movw(24, 22);
    asm.place(keep);
  }

  private method(e: Extract<Expr, { kind: 'method' }>): void {
    const { asm } = this;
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
        asm.ldi(16, 0x08);
        asm.sts(UCSR0B, 16);
        this.features.add(`UART ${baud}bps`);
        return;
      }
      if (e.name === 'print' || e.name === 'println') {
        if (e.name === 'print') this.arity(e, 1);
        else this.arity(e, 0, 1);
        this.features.add('Serial Monitor');
        const [arg] = e.args;
        if (arg?.kind === 'str') this.printText(arg.value + (e.name === 'println' ? '\n' : ''));
        else {
          if (arg) {
            this.value(arg);
            asm.call(this.routine('printInt'));
          }
          if (e.name === 'println') this.printText('\n');
        }
        return;
      }
    } else if (this.sketch.servos.has(e.object)) {
      if (e.name === 'attach') {
        this.arity(e, 1, 3);
        if (this.constant(e.args[0]) !== 9) {
          throw new SketchError('o simulador só move servo ligado ao pino 9.', e.line);
        }
        asm.sbi(0x04, 1);
        this.features.add('Servo PWM D9');
        return;
      }
      if (e.name === 'write') {
        this.arity(e, 1);
        this.value(e.args[0]);
        asm.call(this.routine('servoWrite'));
        this.features.add('Servo PWM');
        return;
      }
    } else {
      throw new SketchError(`"${e.object}" não foi declarado.`, e.line);
    }
    throw new SketchError(`${e.object}.${e.name}() ainda não funciona aqui.`, e.line);
  }

  private printText(text: string): void {
    if (!text) return;
    let label = this.strings.get(text);
    if (!label) this.strings.set(text, (label = this.asm.label()));
    this.asm.ldiZ(label);
    this.asm.call(this.routine('puts'));
  }

  // ---------- comandos ----------

  private emitFunction(fn: FunctionInfo): void {
    this.current = fn;
    this.asm.place(fn.label);
    this.scopes.push(
      new Map(
        fn.decl.params.map((p, i): [string, Sym] => [
          p.name,
          { kind: 'var', address: fn.params[i].address, type: p.type, readonly: false },
        ]),
      ),
    );
    this.block(fn.decl.body);
    this.scopes.pop();
    if (fn.decl.returnsValue) this.loadInt(0, fn.decl.line);
    this.asm.ret();
    this.current = null;
  }

  private block(body: Stmt[]): void {
    this.scopes.push(new Map());
    body.forEach((s) => this.statement(s));
    this.scopes.pop();
  }

  private statement(s: Stmt): void {
    const { asm } = this;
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
        if (s.init) this.statement(s.init);
        asm.place(top);
        if (s.cond) this.jumpIfFalse(s.cond, breakTo);
        this.loops.push({ breakTo, continueTo });
        this.block([s.body]);
        this.loops.pop();
        asm.place(continueTo);
        if (s.step) this.statement(s.step);
        asm.jmp(top);
        asm.place(breakTo);
        this.scopes.pop();
        return;
      }
      case 'break':
      case 'continue': {
        const loop = this.loops.at(-1);
        if (!loop) throw new SketchError(`"${s.kind}" só funciona dentro de for ou while.`, s.line);
        asm.jmp(s.kind === 'break' ? loop.breakTo : loop.continueTo);
        return;
      }
      case 'return': {
        const returnsValue = this.current?.decl.returnsValue ?? false;
        if (returnsValue !== (s.value !== null)) {
          throw new SketchError(
            returnsValue ? 'esta função precisa devolver um valor.' : 'uma função void não devolve valor.',
            s.line,
          );
        }
        if (s.value) this.value(s.value);
        asm.ret();
      }
    }
  }

  private assign(s: Extract<Stmt, { kind: 'assign' }>): void {
    const { asm } = this;
    const { target } = s;
    const sym = this.lookup(target.name, target.line);
    if (sym.kind === 'const' || (sym.kind === 'var' && sym.readonly)) {
      throw new SketchError(`"${target.name}" é constante e não pode mudar.`, s.line);
    }
    if (target.kind === 'var') {
      if (sym.kind !== 'var') throw new SketchError(`"${target.name}" é uma lista: use ${target.name}[posição].`, s.line);
      if (s.op) this.binary(s.op, target, s.value);
      else this.value(s.value);
      this.store(sym.address, sym.type);
      return;
    }
    if (s.op) this.binary(s.op, target, s.value);
    else this.value(s.value);
    this.fitTo(sym.type);
    asm.push(24);
    asm.push(25);
    this.elementAddress(target);
    asm.pop(25);
    asm.pop(24);
    asm.stZ(24, 0);
    asm.stZ(25, 1);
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

  private startPwmTimers(): void {
    const { asm } = this;
    // Fast PWM de 8 bits com divisor 64: 976 Hz em todos os pinos
    for (const [address, value] of [
      [0x44, 0x03],
      [0x45, 0x03],
      [0x80, 0x01],
      [0x81, 0x0b],
      [0xb0, 0x03],
      [0xb1, 0x04],
    ]) {
      asm.ldi(16, value);
      asm.sts(address, 16);
    }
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
        }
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
        asm.ldi(24, 0xa5);
        asm.sts(GPIOR2_SERVO_ON, 24);
        asm.ret();
      }
    }
  }
}

export function compileArduinoSubsetToAvr(sourceCode: string): CompileResult {
  try {
    const { words, features } = new Compiler(sourceCode).compile();
    return {
      ok: true,
      flashWords: words,
      byteLength: words.length * 2,
      instructionCount: words.length,
      intelHex: encodeIntelHex(words),
      detectedFeatures: features,
    };
  } catch (err) {
    if (err instanceof SketchError) return { ok: false, error: err.message, line: err.line };
    throw err;
  }
}
