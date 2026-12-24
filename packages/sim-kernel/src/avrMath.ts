import type { AvrAssembler, Label } from './avrAssembler.js';

/*
 * Contas de 32 bits e de ponto flutuante (IEEE 754 de precisão simples) em código AVR.
 *
 * Entrada: A em r22 r23 r20 r21 e B em r24 r25 r26 r27, sempre do byte menor para o maior.
 * Saída em r24 r25 r26 r27. Nada fica guardado em registrador entre uma conta e outra.
 * Números menores que 1,2e-38 viram zero e não há NaN.
 */
export type MathRoutine =
  | 'mul32'
  | 'udiv32'
  | 'umod32'
  | 'sdiv32'
  | 'smod32'
  | 'fadd'
  | 'fsub'
  | 'fmul'
  | 'fdiv'
  | 'fkeys'
  | 'frange'
  | 'fpack'
  | 'fzero'
  | 'finf'
  | 'ltof'
  | 'ultof'
  | 'normalize'
  | 'ftol';

const A = [22, 23, 20, 21] as const;
const B = [24, 25, 26, 27] as const;
const ZERO = 7;

/** reg = -reg em 32 bits (só r16 a r31). */
export function negate32(asm: AvrAssembler, [r0, r1, r2, r3]: readonly number[]): void {
  asm.com(r3);
  asm.com(r2);
  asm.com(r1);
  asm.neg(r0);
  asm.sbci(r1, 0xff);
  asm.sbci(r2, 0xff);
  asm.sbci(r3, 0xff);
}

const shiftLeft = (asm: AvrAssembler, regs: readonly number[]) =>
  regs.forEach((r, i) => (i === 0 ? asm.add(r, r) : asm.adc(r, r)));

/** Soma a·b em p, para todo par de bytes que cabe no resultado. */
function multiply(asm: AvrAssembler, a: readonly number[], b: readonly number[], p: readonly number[]): void {
  asm.eor(ZERO, ZERO);
  p.forEach((r) => asm.eor(r, r));
  a.forEach((x, i) =>
    b.forEach((y, j) => {
      if (i + j >= p.length) return;
      asm.mul(x, y);
      asm.add(p[i + j], 0);
      for (let k = i + j + 1; k < p.length; k++) asm.adc(p[k], k === i + j + 1 ? 1 : ZERO);
    }),
  );
}

export function emitMathRoutine(
  asm: AvrAssembler,
  name: MathRoutine,
  routine: (name: MathRoutine) => Label,
): void {
  /** Separa sinal (bit 7), expoente e mantissa com o 1 implícito. */
  const unpack = ([, , r2, r3]: readonly number[], sign: number) => {
    asm.mov(sign, r3);
    asm.add(r2, r2);
    asm.adc(r3, r3);
    asm.lsr(r2);
    asm.ori(r2, 0x80);
  };
  const stickyFromCarry = () => {
    const none = asm.label();
    asm.br('sh', none);
    asm.ori(17, 1);
    asm.place(none);
  };

  switch (name) {
    case 'mul32':
      multiply(asm, A, B, [8, 9, 10, 11]);
      asm.movw(24, 8);
      asm.movw(26, 10);
      asm.ret();
      return;

    // Quociente em B e resto em r12..r15
    case 'udiv32': {
      const bit = asm.label();
      const fits = asm.label();
      const skip = asm.label();
      asm.movw(8, 24);
      asm.movw(10, 26);
      asm.movw(24, 22);
      asm.movw(26, 20);
      [12, 13, 14, 15].forEach((r) => asm.eor(r, r));
      asm.ldi(18, 32);
      asm.place(bit);
      shiftLeft(asm, [...B, 12, 13, 14, 15]);
      asm.br('lo', fits);
      asm.cp(12, 8);
      asm.cpc(13, 9);
      asm.cpc(14, 10);
      asm.cpc(15, 11);
      asm.br('lo', skip);
      asm.place(fits);
      asm.sub(12, 8);
      asm.sbc(13, 9);
      asm.sbc(14, 10);
      asm.sbc(15, 11);
      asm.inc(24);
      asm.place(skip);
      asm.dec(18);
      asm.br('ne', bit);
      asm.ret();
      return;
    }

    case 'umod32':
      asm.call(routine('udiv32'));
      asm.movw(24, 12);
      asm.movw(26, 14);
      asm.ret();
      return;

    case 'sdiv32':
    case 'smod32': {
      const negateIf = (signReg: number, regs: readonly number[]) => {
        const skip = asm.label();
        asm.cpi(signReg, 0);
        asm.br('ge', skip);
        negate32(asm, regs);
        asm.place(skip);
      };
      asm.mov(16, 21);
      if (name === 'sdiv32') asm.eor(16, 27);
      negateIf(21, A);
      negateIf(27, B);
      asm.call(routine(name === 'sdiv32' ? 'udiv32' : 'umod32'));
      negateIf(16, B);
      asm.ret();
      return;
    }

    case 'fsub':
      asm.ldi(18, 0x80);
      asm.eor(27, 18);
      asm.jmp(routine('fadd'));
      return;

    case 'fadd': {
      const onlyB = asm.label();
      const ordered = asm.label();
      const align = asm.label();
      const aligned = asm.label();
      const subtract = asm.label();
      const positive = asm.label();
      const shift = asm.label();
      unpack(A, 19);
      unpack(B, 18);
      asm.ldi(17, 0);
      asm.cpi(27, 0);
      asm.brFar('eq', routine('fpack'));
      asm.cpi(21, 0);
      asm.brFar('eq', onlyB);
      // A fica com o maior expoente
      asm.cp(21, 27);
      asm.br('sh', ordered);
      for (const [x, y] of [[19, 18], [22, 24], [23, 25], [20, 26], [21, 27]]) {
        asm.mov(0, x);
        asm.mov(x, y);
        asm.mov(y, 0);
      }
      asm.place(ordered);
      asm.mov(16, 21);
      asm.sub(16, 27);
      asm.cpi(16, 27);
      asm.brFar('sh', routine('fpack'));
      asm.place(align);
      asm.cpi(16, 0);
      asm.br('eq', aligned);
      asm.lsr(26);
      asm.ror(25);
      asm.ror(24);
      asm.ror(17);
      stickyFromCarry();
      asm.dec(16);
      asm.jmp(align);
      asm.place(aligned);

      asm.eor(18, 19);
      asm.andi(18, 0x80);
      asm.brFar('ne', subtract);
      asm.add(22, 24);
      asm.adc(23, 25);
      asm.adc(20, 26);
      asm.brFar('sh', routine('fpack'));
      asm.ror(20);
      asm.ror(23);
      asm.ror(22);
      asm.ror(17);
      stickyFromCarry();
      asm.inc(21);
      asm.cpi(21, 255);
      asm.brFar('eq', routine('finf'));
      asm.jmp(routine('fpack'));

      asm.place(subtract);
      asm.mov(16, 17);
      asm.ldi(17, 0);
      asm.sub(17, 16);
      asm.sbc(22, 24);
      asm.sbc(23, 25);
      asm.sbc(20, 26);
      asm.br('sh', positive);
      asm.com(20);
      asm.com(23);
      asm.neg(22);
      asm.sbci(23, 0xff);
      asm.sbci(20, 0xff);
      asm.ldi(16, 0x80);
      asm.eor(19, 16);
      asm.place(positive);
      asm.mov(16, 22);
      asm.or(16, 23);
      asm.or(16, 20);
      asm.or(16, 17);
      asm.brFar('eq', routine('fzero'));
      asm.place(shift);
      asm.mov(16, 20);
      asm.andi(16, 0x80);
      asm.brFar('ne', routine('fpack'));
      shiftLeft(asm, [17, 22, 23, 20]);
      asm.dec(21);
      asm.brFar('eq', routine('fzero'));
      asm.jmp(shift);

      asm.place(onlyB);
      asm.mov(19, 18);
      asm.movw(22, 24);
      asm.movw(20, 26);
      asm.jmp(routine('fpack'));
      return;
    }

    case 'fmul': {
      const big = asm.label();
      const normal = asm.label();
      const exact = asm.label();
      unpack(A, 19);
      unpack(B, 18);
      asm.eor(19, 18);
      for (const exponent of [21, 27]) {
        asm.cpi(exponent, 0);
        asm.brFar('eq', routine('fzero'));
      }
      for (const exponent of [21, 27]) {
        asm.cpi(exponent, 255);
        asm.brFar('eq', routine('finf'));
      }
      multiply(asm, [22, 23, 20], [24, 25, 26], [8, 9, 10, 11, 12, 13]);
      asm.ldi(18, 0);
      asm.add(21, 27);
      asm.adc(18, 18);
      asm.mov(16, 13);
      asm.andi(16, 0x80);
      asm.br('ne', big);
      shiftLeft(asm, [8, 9, 10, 11, 12, 13]);
      asm.jmp(normal);
      asm.place(big);
      asm.subi(21, 0xff);
      asm.sbci(18, 0xff);
      asm.place(normal);
      asm.subi(21, 127);
      asm.sbci(18, 0);
      asm.mov(20, 13);
      asm.mov(23, 12);
      asm.mov(22, 11);
      asm.mov(17, 10);
      asm.or(9, 8);
      asm.br('eq', exact);
      asm.ori(17, 1);
      asm.place(exact);
      asm.jmp(routine('frange'));
      return;
    }

    case 'fdiv': {
      const ready = asm.label();
      const bit = asm.label();
      const skip = asm.label();
      const exact = asm.label();
      unpack(A, 19);
      unpack(B, 18);
      asm.eor(19, 18);
      asm.cpi(27, 0);
      asm.brFar('eq', routine('finf'));
      asm.cpi(21, 0);
      asm.brFar('eq', routine('fzero'));
      asm.cpi(21, 255);
      asm.brFar('eq', routine('finf'));
      asm.cpi(27, 255);
      asm.brFar('eq', routine('fzero'));
      asm.sub(21, 27);
      asm.sbc(18, 18);
      asm.subi(21, -127 & 0xff);
      asm.sbci(18, 0xff);
      asm.eor(ZERO, ZERO);
      asm.ldi(27, 0);
      asm.cp(22, 24);
      asm.cpc(23, 25);
      asm.cpc(20, 26);
      asm.br('sh', ready);
      shiftLeft(asm, [22, 23, 20, 27]);
      asm.subi(21, 1);
      asm.sbci(18, 0);
      asm.place(ready);
      asm.ldi(16, 32);
      asm.place(bit);
      shiftLeft(asm, [8, 9, 10, 11]);
      asm.cp(22, 24);
      asm.cpc(23, 25);
      asm.cpc(20, 26);
      asm.cpc(27, ZERO);
      asm.br('lo', skip);
      asm.sub(22, 24);
      asm.sbc(23, 25);
      asm.sbc(20, 26);
      asm.sbc(27, ZERO);
      asm.inc(8);
      asm.place(skip);
      shiftLeft(asm, [22, 23, 20, 27]);
      asm.dec(16);
      asm.br('ne', bit);
      asm.mov(17, 8);
      asm.or(22, 23);
      asm.or(22, 20);
      asm.or(22, 27);
      asm.br('eq', exact);
      asm.ori(17, 1);
      asm.place(exact);
      asm.mov(22, 9);
      asm.mov(23, 10);
      asm.mov(20, 11);
      asm.jmp(routine('frange'));
      return;
    }

    // Expoente de 16 bits em r21:r18. Fora da faixa vira zero ou infinito.
    case 'frange': {
      const inside = asm.label();
      asm.cpi(18, 0);
      asm.brFar('lt', routine('fzero'));
      asm.brFar('ne', routine('finf'));
      asm.cpi(21, 0);
      asm.brFar('eq', routine('fzero'));
      asm.cpi(21, 255);
      asm.br('ne', inside);
      asm.jmp(routine('finf'));
      asm.place(inside);
      asm.jmp(routine('fpack'));
      return;
    }

    // Arredonda (r17 = bits que sobraram) e monta sinal, expoente e mantissa
    case 'fpack': {
      const up = asm.label();
      const pack = asm.label();
      asm.cpi(17, 0x80);
      asm.br('lo', pack);
      asm.br('ne', up);
      asm.mov(16, 22);
      asm.andi(16, 1);
      asm.br('eq', pack);
      asm.place(up);
      asm.subi(22, 0xff);
      asm.sbci(23, 0xff);
      asm.sbci(20, 0xff);
      asm.br('lo', pack);
      asm.ldi(20, 0x80);
      asm.inc(21);
      asm.place(pack);
      asm.andi(19, 0x80);
      asm.add(20, 20);
      asm.lsr(21);
      asm.ror(20);
      asm.or(21, 19);
      asm.movw(24, 22);
      asm.movw(26, 20);
      asm.ret();
      return;
    }

    case 'fzero':
      B.forEach((r) => asm.ldi(r, 0));
      asm.ret();
      return;

    case 'finf':
      asm.ldi(24, 0);
      asm.ldi(25, 0);
      asm.ldi(26, 0x80);
      asm.ldi(27, 0x7f);
      asm.andi(19, 0x80);
      asm.or(27, 19);
      asm.ret();
      return;

    // Chaves comparáveis sem sinal: A em r8..r11, B em r12..r15. A e B não mudam.
    case 'fkeys': {
      asm.movw(8, 22);
      asm.movw(10, 20);
      asm.movw(12, 24);
      asm.movw(14, 26);
      for (const key of [
        [8, 9, 10, 11],
        [12, 13, 14, 15],
      ]) {
        const negative = asm.label();
        const done = asm.label();
        const notZero = asm.label();
        asm.mov(18, key[3]);
        asm.add(18, 18);
        key.slice(0, 3).forEach((r) => asm.or(18, r));
        asm.br('ne', notZero);
        asm.eor(key[3], key[3]); // -0 vale 0
        asm.place(notZero);
        asm.mov(18, key[3]);
        asm.andi(18, 0x80);
        asm.br('ne', negative);
        asm.ldi(18, 0x80);
        asm.eor(key[3], 18);
        asm.jmp(done);
        asm.place(negative);
        key.forEach((r) => asm.com(r));
        asm.place(done);
      }
      asm.ret();
      return;
    }

    case 'ltof': {
      const positive = asm.label();
      asm.mov(19, 27);
      asm.cpi(27, 0);
      asm.br('ge', positive);
      negate32(asm, B);
      asm.place(positive);
      asm.jmp(routine('normalize'));
      return;
    }

    case 'ultof':
      asm.ldi(19, 0);
      asm.jmp(routine('normalize'));
      return;

    case 'normalize': {
      const shift = asm.label();
      const done = asm.label();
      const some = asm.label();
      asm.mov(16, 24);
      [25, 26, 27].forEach((r) => asm.or(16, r));
      asm.br('ne', some);
      asm.ret();
      asm.place(some);
      asm.ldi(21, 127 + 31);
      asm.place(shift);
      asm.mov(16, 27);
      asm.andi(16, 0x80);
      asm.br('ne', done);
      shiftLeft(asm, B);
      asm.dec(21);
      asm.jmp(shift);
      asm.place(done);
      asm.mov(17, 24);
      asm.mov(22, 25);
      asm.mov(23, 26);
      asm.mov(20, 27);
      asm.jmp(routine('fpack'));
      return;
    }

    // Corta a parte depois da vírgula, como (long)x
    case 'ftol': {
      const small = asm.label();
      const fits = asm.label();
      const left = asm.label();
      const right = asm.label();
      const sign = asm.label();
      unpack(B, 19);
      asm.mov(18, 27);
      asm.ldi(27, 0);
      asm.cpi(18, 127);
      asm.br('sh', small);
      asm.jmp(routine('fzero'));
      asm.place(small);
      asm.cpi(18, 127 + 32);
      asm.br('lo', fits);
      B.forEach((r) => asm.ldi(r, 0xff));
      asm.ret();
      asm.place(fits);
      asm.place(left);
      asm.cpi(18, 151);
      asm.br('lo', right);
      shiftLeft(asm, B);
      asm.dec(18);
      asm.jmp(left);
      asm.place(right);
      asm.cpi(18, 150);
      asm.br('sh', sign);
      asm.lsr(26);
      asm.ror(25);
      asm.ror(24);
      asm.inc(18);
      asm.jmp(right);
      asm.place(sign);
      asm.sbrs(19, 7);
      asm.ret();
      negate32(asm, B);
      asm.ret();
    }
  }
}
