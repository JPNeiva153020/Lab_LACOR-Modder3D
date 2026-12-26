/** Montador mínimo de ATmega328P: só as instruções que o compilador usa, com rótulos. */
export type Label = { pc: number | null };

const BRANCH = {
  /** Z=1 */ eq: 0xf001,
  /** Z=0 */ ne: 0xf401,
  /** sem sinal, menor */ lo: 0xf000,
  /** sem sinal, maior ou igual */ sh: 0xf400,
  /** com sinal, menor */ lt: 0xf004,
  /** com sinal, maior ou igual */ ge: 0xf404,
} as const;
export type Branch = keyof typeof BRANCH;

/** O desvio contrário, para pular por cima de um jmp. */
export const INVERSE: Record<Branch, Branch> = { eq: 'ne', ne: 'eq', lo: 'sh', sh: 'lo', lt: 'ge', ge: 'lt' };

export class AvrAssembler {
  private readonly words: number[] = [];
  private readonly fixups: Array<{ at: number; label: Label; kind: 'abs' | 'branch' | 'lo' | 'hi' }> = [];

  get pc(): number {
    return this.words.length;
  }

  label(): Label {
    return { pc: null };
  }

  place(label: Label): void {
    label.pc = this.pc;
  }

  private emit(word: number): void {
    this.words.push(word & 0xffff);
  }

  private two(op: number, d: number, r: number): void {
    this.emit(op | ((r & 0x10) << 5) | (d << 4) | (r & 0x0f));
  }

  private imm(op: number, d: number, k: number): void {
    this.emit(op | ((k & 0xf0) << 4) | ((d & 0x0f) << 4) | (k & 0x0f));
  }

  add = (d: number, r: number) => this.two(0x0c00, d, r);
  adc = (d: number, r: number) => this.two(0x1c00, d, r);
  sub = (d: number, r: number) => this.two(0x1800, d, r);
  sbc = (d: number, r: number) => this.two(0x0800, d, r);
  and = (d: number, r: number) => this.two(0x2000, d, r);
  or = (d: number, r: number) => this.two(0x2800, d, r);
  eor = (d: number, r: number) => this.two(0x2400, d, r);
  mov = (d: number, r: number) => this.two(0x2c00, d, r);
  cp = (d: number, r: number) => this.two(0x1400, d, r);
  cpc = (d: number, r: number) => this.two(0x0400, d, r);
  mul = (d: number, r: number) => this.two(0x9c00, d, r);
  movw = (d: number, r: number) => this.emit(0x0100 | ((d >> 1) << 4) | (r >> 1));
  // Imediatos só aceitam r16..r31
  ldi = (d: number, k: number) => this.imm(0xe000, d, k);
  subi = (d: number, k: number) => this.imm(0x5000, d, k);
  sbci = (d: number, k: number) => this.imm(0x4000, d, k);
  cpi = (d: number, k: number) => this.imm(0x3000, d, k);
  andi = (d: number, k: number) => this.imm(0x7000, d, k);
  ori = (d: number, k: number) => this.imm(0x6000, d, k);
  com = (d: number) => this.emit(0x9400 | (d << 4));
  neg = (d: number) => this.emit(0x9401 | (d << 4));
  inc = (d: number) => this.emit(0x9403 | (d << 4));
  dec = (d: number) => this.emit(0x940a | (d << 4));
  push = (r: number) => this.emit(0x920f | (r << 4));
  pop = (d: number) => this.emit(0x900f | (d << 4));
  ldZ = (d: number, offset: number) => this.emit(0x8000 | (d << 4) | offset);
  stZ = (r: number, offset: number) => this.emit(0x8200 | (r << 4) | offset);
  lpmZInc = (d: number) => this.emit(0x9005 | (d << 4));
  sbi = (io: number, bit: number) => this.emit(0x9a00 | (io << 3) | bit);
  cbi = (io: number, bit: number) => this.emit(0x9800 | (io << 3) | bit);
  /** Pula a próxima instrução (de 1 palavra) se o bit estiver em 1. */
  sbrs = (r: number, bit: number) => this.emit(0xfe00 | (r << 4) | bit);
  /** Pula a próxima instrução (de 1 palavra) se o bit estiver em 0. */
  sbrc = (r: number, bit: number) => this.emit(0xfc00 | (r << 4) | bit);
  /** Desloca para a direita; o bit que sai fica no carry. */
  lsr = (d: number) => this.emit(0x9406 | (d << 4));
  /** Como lsr, mas repete o sinal. */
  asr = (d: number) => this.emit(0x9405 | (d << 4));
  /** Como lsr, mas o carry entra pela esquerda. */
  ror = (d: number) => this.emit(0x9407 | (d << 4));
  nop = () => this.emit(0);
  /** Lê e escreve registradores de E/S de 0 a 63 (0x3f = SREG). */
  in = (d: number, io: number) => this.emit(0xb000 | ((io & 0x30) << 5) | (d << 4) | (io & 0x0f));
  out = (io: number, r: number) => this.emit(0xb800 | ((io & 0x30) << 5) | (r << 4) | (io & 0x0f));
  /** Liga e desliga as interrupções. */
  sei = () => this.emit(0x9478);
  cli = () => this.emit(0x94f8);
  ret = () => this.emit(0x9508);
  reti = () => this.emit(0x9518);

  lds(d: number, address: number): void {
    this.emit(0x9000 | (d << 4));
    this.emit(address);
  }

  sts(address: number, r: number): void {
    this.emit(0x9200 | (r << 4));
    this.emit(address);
  }

  jmp(label: Label): void {
    this.emit(0x940c);
    this.fixups.push({ at: this.pc, label, kind: 'abs' });
    this.emit(0);
  }

  call(label: Label): void {
    this.emit(0x940e);
    this.fixups.push({ at: this.pc, label, kind: 'abs' });
    this.emit(0);
  }

  /** Desvio curto (até 63 palavras): use só dentro das rotinas fixas. */
  br(cond: Branch, label: Label): void {
    this.fixups.push({ at: this.pc, label, kind: 'branch' });
    this.emit(BRANCH[cond]);
  }

  /** Desvio sem limite de distância. */
  brFar(cond: Branch, label: Label): void {
    const skip = this.label();
    this.br(INVERSE[cond], skip);
    this.jmp(label);
    this.place(skip);
  }

  /** Preenche com nop até o endereço de um vetor de interrupção. */
  padTo(pc: number): void {
    while (this.pc < pc) this.nop();
  }

  /** Z (r30:r31) = endereço em bytes de um dado gravado na flash. */
  ldiZ(label: Label): void {
    this.fixups.push({ at: this.pc, label, kind: 'lo' });
    this.emit(0xe000 | (14 << 4));
    this.fixups.push({ at: this.pc, label, kind: 'hi' });
    this.emit(0xe000 | (15 << 4));
  }

  bytes(data: number[]): void {
    for (let i = 0; i < data.length; i += 2) this.emit((data[i] & 0xff) | ((data[i + 1] ?? 0) << 8));
  }

  finish(): Uint16Array {
    for (const { at, label, kind } of this.fixups) {
      if (label.pc === null) throw new Error('Rótulo sem destino no montador AVR');
      if (kind === 'abs') {
        this.words[at] = label.pc;
      } else if (kind === 'branch') {
        const rel = label.pc - (at + 1);
        if (rel < -64 || rel > 63) throw new Error('Desvio longo demais no montador AVR');
        this.words[at] |= (rel & 0x7f) << 3;
      } else {
        const byte = kind === 'lo' ? (label.pc * 2) & 0xff : (label.pc * 2) >> 8;
        this.words[at] |= ((byte & 0xf0) << 4) | (byte & 0x0f);
      }
    }
    return Uint16Array.from(this.words);
  }
}
