import { encodeIntelHex } from './intelHex.js';

// ATmega328P Hardware Register Addresses
const IO_DDRB = 0x04;
const IO_PORTB = 0x05;
const IO_DDRD = 0x0a;
const IO_PORTD = 0x0b;

const DATA_TCCR1A = 0x80;
const DATA_TCCR1B = 0x81;
const DATA_OCR1AL = 0x88;
const DATA_GPIOR1 = 0x4a; // ATmega328P General Purpose I/O Register 1 (Servo angle 0..180)
const DATA_GPIOR2 = 0x4b; // ATmega328P General Purpose I/O Register 2 (0xA5 = Servo D9 active)

const DATA_UCSR0A = 0xc0;
const DATA_UCSR0B = 0xc1;
const DATA_UBRR0L = 0xc4;
const DATA_UDR0 = 0xc6;

class AvrMiniAssembler {
  private readonly words: number[] = [];

  get pc(): number {
    return this.words.length;
  }

  emit(word: number): void {
    this.words.push(word & 0xffff);
  }

  nop(): void {
    this.emit(0x0000);
  }

  /** LDI Rd (16..31), K (0..255) */
  ldi(rd: number, k: number): void {
    const r = rd & 0x0f;
    const val = k & 0xff;
    this.emit(0xe000 | ((val & 0xf0) << 4) | (r << 4) | (val & 0x0f));
  }

  /** SBI A (0..31), b (0..7) */
  sbi(ioAddr: number, bit: number): void {
    this.emit(0x9a00 | ((ioAddr & 0x1f) << 3) | (bit & 0x07));
  }

  /** CBI A (0..31), b (0..7) */
  cbi(ioAddr: number, bit: number): void {
    this.emit(0x9800 | ((ioAddr & 0x1f) << 3) | (bit & 0x07));
  }

  /** STS k16, Rr (2 words) */
  sts(dataAddr: number, rr: number): void {
    this.emit(0x9200 | ((rr & 0x1f) << 4));
    this.emit(dataAddr & 0xffff);
  }

  /** LDS Rd, k16 (2 words) */
  lds(rd: number, dataAddr: number): void {
    this.emit(0x9000 | ((rd & 0x1f) << 4));
    this.emit(dataAddr & 0xffff);
  }

  /** SBRS Rr, b (skip next 1-word instruction if bit set) */
  sbrs(rr: number, bit: number): void {
    this.emit(0xfe00 | ((rr & 0x1f) << 4) | (bit & 0x07));
  }

  /** SUBI Rd (16..31), K */
  subi(rd: number, k: number): void {
    const r = rd & 0x0f;
    const val = k & 0xff;
    this.emit(0x5000 | ((val & 0xf0) << 4) | (r << 4) | (val & 0x0f));
  }

  /** SBCI Rd (16..31), K */
  sbci(rd: number, k: number): void {
    const r = rd & 0x0f;
    const val = k & 0xff;
    this.emit(0x4000 | ((val & 0xf0) << 4) | (r << 4) | (val & 0x0f));
  }

  /** BRNE rel7 (-64..63 relative to PC+1) */
  brne(rel7: number): void {
    this.emit(0xf401 | ((rel7 & 0x7f) << 3));
  }

  /** RJMP rel12 (-2048..2047 relative to PC+1) */
  rjmp(rel12: number): void {
    this.emit(0xc000 | (rel12 & 0x0fff));
  }

  emitUartInit(): void {
    // 9600 bps @ 16 MHz => UBRR0L = 103; TXEN0 = bit 3 (0x08)
    this.ldi(16, 103);
    this.sts(DATA_UBRR0L, 16);
    this.ldi(16, 0x08);
    this.sts(DATA_UCSR0B, 16);
  }

  emitUartPrintString(text: string): void {
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i) & 0x7f;
      // Wait for UDRE0 (bit 5 of UCSR0A)
      this.lds(16, DATA_UCSR0A); // 2 words
      this.sbrs(16, 5);          // 1 word
      this.rjmp(-4);             // 1 word -> jump back to lds
      this.ldi(16, code);
      this.sts(DATA_UDR0, 16);
    }
  }

  emitPinModeOutput(arduinoPin: number): void {
    if (arduinoPin >= 8 && arduinoPin <= 13) {
      this.sbi(IO_DDRB, arduinoPin - 8);
    } else if (arduinoPin >= 2 && arduinoPin <= 7) {
      this.sbi(IO_DDRD, arduinoPin);
    }
  }

  emitDigitalWrite(arduinoPin: number, high: boolean): void {
    if (arduinoPin >= 8 && arduinoPin <= 13) {
      const bit = arduinoPin - 8;
      if (high) this.sbi(IO_PORTB, bit);
      else this.cbi(IO_PORTB, bit);
    } else if (arduinoPin >= 2 && arduinoPin <= 7) {
      if (high) this.sbi(IO_PORTD, arduinoPin);
      else this.cbi(IO_PORTD, arduinoPin);
    }
  }

  emitServoAttachD9(): void {
    // PB1 (D9) output + Timer1 Fast PWM mode signature
    this.sbi(IO_DDRB, 1);
    this.ldi(16, 0x81);
    this.sts(DATA_TCCR1A, 16);
    this.ldi(16, 0x03);
    this.sts(DATA_TCCR1B, 16);
  }

  emitServoWriteD9(angleDeg: number): void {
    const clamped = Math.max(0, Math.min(180, Math.round(angleDeg)));
    this.ldi(16, clamped);
    this.sts(DATA_OCR1AL, 16);
    this.sts(DATA_GPIOR1, 16);
    this.ldi(16, 0xa5);
    this.sts(DATA_GPIOR2, 16);
  }

  /**
   * Calibrated 24-bit busy-wait loop at 16 MHz.
   * Each iteration executes 5 cycles (subi=1, sbci=1, sbci=1, brne=2) => 3200 iterations/ms.
   */
  emitDelayMs(ms: number): void {
    const clampedMs = Math.max(1, Math.min(5000, Math.round(ms)));
    const iters = clampedMs * 3200;
    const b0 = iters & 0xff;
    const b1 = (iters >> 8) & 0xff;
    const b2 = (iters >> 16) & 0xff;
    this.ldi(20, b0);
    this.ldi(21, b1);
    this.ldi(22, b2);
    this.subi(20, 1);
    this.sbci(21, 0);
    this.sbci(22, 0);
    this.brne(-4);
  }

  toUint16Array(): Uint16Array {
    return Uint16Array.from(this.words);
  }
}

type AstStatement =
  | { kind: 'pinMode'; pin: number }
  | { kind: 'digitalWrite'; pin: number; high: boolean }
  | { kind: 'tone'; pin: number; freq: number }
  | { kind: 'noTone'; pin: number }
  | { kind: 'delay'; ms: number }
  | { kind: 'serialBegin'; baud: number }
  | { kind: 'serialPrint'; text: string }
  | { kind: 'servoAttach'; pin: number }
  | { kind: 'servoWrite'; angle: number };

function stripComments(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');
}

function extractFunctionBody(src: string, fnName: string): string {
  const re = new RegExp(`void\\s+${fnName}\\s*\\([^)]*\\)\\s*\\{`);
  const match = re.exec(src);
  if (!match) return '';
  let idx = match.index + match[0].length;
  let depth = 1;
  const start = idx;
  while (idx < src.length && depth > 0) {
    if (src[idx] === '{') depth++;
    else if (src[idx] === '}') depth--;
    idx++;
  }
  return src.slice(start, Math.max(start, idx - 1));
}

function resolvePin(token: string): number | null {
  const clean = token.trim();
  if (clean === 'LED_BUILTIN') return 13;
  const num = Number(clean);
  if (!Number.isNaN(num) && num >= 0 && num <= 13) return num;
  return null;
}

function parseStatements(body: string): AstStatement[] {
  const stmts: AstStatement[] = [];
  const rawStmts = body.split(';');

  for (const raw of rawStmts) {
    const s = raw.trim();
    if (!s) continue;

    let m = /^pinMode\s*\(\s*([^,]+)\s*,\s*(OUTPUT|INPUT|INPUT_PULLUP)\s*\)$/.exec(s);
    if (m) {
      const pin = resolvePin(m[1]);
      if (pin !== null && m[2] === 'OUTPUT') {
        stmts.push({ kind: 'pinMode', pin });
      }
      continue;
    }

    m = /^digitalWrite\s*\(\s*([^,]+)\s*,\s*(HIGH|LOW|1|0)\s*\)$/.exec(s);
    if (m) {
      const pin = resolvePin(m[1]);
      if (pin !== null) {
        stmts.push({
          kind: 'digitalWrite',
          pin,
          high: m[2] === 'HIGH' || m[2] === '1',
        });
      }
      continue;
    }

    m = /^tone\s*\(\s*([^,]+)\s*,\s*(\d+)(?:\s*,\s*\d+)?\s*\)$/.exec(s);
    if (m) {
      const pin = resolvePin(m[1]);
      if (pin !== null) {
        stmts.push({ kind: 'tone', pin, freq: Number(m[2]) });
      }
      continue;
    }

    m = /^noTone\s*\(\s*([^)]+)\s*\)$/.exec(s);
    if (m) {
      const pin = resolvePin(m[1]);
      if (pin !== null) {
        stmts.push({ kind: 'noTone', pin });
      }
      continue;
    }

    m = /^delay\s*\(\s*(\d+)\s*\)$/.exec(s);
    if (m) {
      stmts.push({ kind: 'delay', ms: Number(m[1]) });
      continue;
    }

    m = /^Serial\.begin\s*\(\s*(\d+)\s*\)$/.exec(s);
    if (m) {
      stmts.push({ kind: 'serialBegin', baud: Number(m[1]) });
      continue;
    }

    m = /^Serial\.(println|print)\s*\(\s*"([^"]*)"\s*\)$/.exec(s);
    if (m) {
      const suffix = m[1] === 'println' ? '\n' : '';
      stmts.push({ kind: 'serialPrint', text: `${m[2]}${suffix}` });
      continue;
    }

    m = /^[A-Za-z_]\w*\.attach\s*\(\s*([^)]+)\s*\)$/.exec(s);
    if (m) {
      const pin = resolvePin(m[1]);
      if (pin !== null) {
        stmts.push({ kind: 'servoAttach', pin });
      }
      continue;
    }

    m = /^[A-Za-z_]\w*\.write\s*\(\s*(\d+)\s*\)$/.exec(s);
    if (m) {
      stmts.push({ kind: 'servoWrite', angle: Number(m[1]) });
      continue;
    }
  }

  return stmts;
}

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
}

export type CompileResult = CompileResultOk | CompileResultErr;

export function compileArduinoSubsetToAvr(sourceCode: string): CompileResult {
  const clean = stripComments(sourceCode);
  const setupBody = extractFunctionBody(clean, 'setup');
  const loopBody = extractFunctionBody(clean, 'loop');

  if (!setupBody && !loopBody) {
    return {
      ok: false,
      error: 'Funções void setup() ou void loop() não encontradas no código.',
    };
  }

  const setupStmts = parseStatements(setupBody);
  const loopStmts = parseStatements(loopBody);

  if (setupStmts.length === 0 && loopStmts.length === 0) {
    return {
      ok: false,
      error: 'Nenhuma instrução suportada encontrada (pinMode, digitalWrite, delay, Serial, Servo).',
    };
  }

  const asm = new AvrMiniAssembler();
  const features = new Set<string>();
  let uartInitialized = false;
  let servoAttached = false;

  const emitList = (list: AstStatement[]) => {
    for (const stmt of list) {
      switch (stmt.kind) {
        case 'pinMode':
          asm.emitPinModeOutput(stmt.pin);
          features.add(`GPIO D${stmt.pin}`);
          break;
        case 'digitalWrite':
          asm.emitDigitalWrite(stmt.pin, stmt.high);
          features.add(`GPIO D${stmt.pin}`);
          break;
        case 'tone':
          asm.emitPinModeOutput(stmt.pin);
          asm.emitDigitalWrite(stmt.pin, true);
          features.add(`Buzzer D${stmt.pin}`);
          break;
        case 'noTone':
          asm.emitPinModeOutput(stmt.pin);
          asm.emitDigitalWrite(stmt.pin, false);
          features.add(`Buzzer D${stmt.pin}`);
          break;
        case 'delay':
          asm.emitDelayMs(stmt.ms);
          break;
        case 'serialBegin':
          asm.emitUartInit();
          uartInitialized = true;
          features.add(`UART ${stmt.baud}bps`);
          break;
        case 'serialPrint':
          if (!uartInitialized) {
            asm.emitUartInit();
            uartInitialized = true;
          }
          asm.emitUartPrintString(stmt.text);
          features.add('Serial Monitor');
          break;
        case 'servoAttach':
          asm.emitServoAttachD9();
          servoAttached = true;
          features.add(`Servo PWM D${stmt.pin}`);
          break;
        case 'servoWrite':
          if (!servoAttached) {
            asm.emitServoAttachD9();
            servoAttached = true;
          }
          asm.emitServoWriteD9(stmt.angle);
          features.add('Servo PWM');
          break;
      }
    }
  };

  // Emit setup() once
  emitList(setupStmts);

  // Emit loop() with infinite RJMP back to loopStart
  const loopStartPc = asm.pc;
  if (loopStmts.length > 0) {
    emitList(loopStmts);
  } else {
    asm.nop();
  }
  const jumpBackOffset = loopStartPc - (asm.pc + 1);
  asm.rjmp(jumpBackOffset);

  const flashWords = asm.toUint16Array();
  return {
    ok: true,
    flashWords,
    byteLength: flashWords.length * 2,
    instructionCount: flashWords.length,
    intelHex: encodeIntelHex(flashWords),
    detectedFeatures: [...features],
  };
}
