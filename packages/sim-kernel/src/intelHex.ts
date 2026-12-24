/**
 * Standard Intel HEX parser and encoder for ATmega328P Flash memory.
 */
export function parseIntelHex(source: string, target: Uint8Array): number {
  let maxAddr = 0;
  let totalBytes = 0;
  const lines = source.split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line[0] !== ':') continue;

    const byteCount = parseInt(line.slice(1, 3), 16);
    const addr = parseInt(line.slice(3, 7), 16);
    const recordType = parseInt(line.slice(7, 9), 16);

    if (Number.isNaN(byteCount) || Number.isNaN(addr) || Number.isNaN(recordType)) {
      throw new Error(`Linha Intel HEX inválida: ${line.slice(0, 60)}`);
    }
    // Todos os bytes da linha, com o de conferência, somam zero.
    const bytes = line.slice(1).match(/../g)?.map((b) => parseInt(b, 16)) ?? [];
    if (bytes.length !== byteCount + 5 || bytes.reduce((a, b) => a + b, 0) % 256 !== 0) {
      throw new Error('O arquivo HEX está incompleto ou corrompido.');
    }

    if (recordType === 0x01) {
      break; // EOF
    }

    if (recordType === 0x00) {
      for (let i = 0; i < byteCount; i++) {
        const value = parseInt(line.slice(9 + i * 2, 11 + i * 2), 16);
        const dest = addr + i;
        if (dest < target.length) {
          target[dest] = value;
          totalBytes++;
          if (dest + 1 > maxAddr) maxAddr = dest + 1;
        }
      }
    }
  }

  return Math.max(totalBytes, maxAddr);
}

export function encodeIntelHex(flashWords: Uint16Array): string {
  const bytes = new Uint8Array(flashWords.length * 2);
  for (let i = 0; i < flashWords.length; i++) {
    bytes[i * 2] = flashWords[i] & 0xff;
    bytes[i * 2 + 1] = (flashWords[i] >> 8) & 0xff;
  }

  const lines: string[] = [];
  const chunkSize = 16;
  for (let addr = 0; addr < bytes.length; addr += chunkSize) {
    const len = Math.min(chunkSize, bytes.length - addr);
    const addrHi = (addr >> 8) & 0xff;
    const addrLo = addr & 0xff;
    let sum = len + addrHi + addrLo;
    let dataHex = '';
    for (let i = 0; i < len; i++) {
      const b = bytes[addr + i];
      sum += b;
      dataHex += b.toString(16).padStart(2, '0').toUpperCase();
    }
    const checksum = (-sum) & 0xff;
    const header =
      len.toString(16).padStart(2, '0') +
      addr.toString(16).padStart(4, '0') +
      '00';
    lines.push(
      `:${header.toUpperCase()}${dataHex}${checksum.toString(16).padStart(2, '0').toUpperCase()}`,
    );
  }
  lines.push(':00000001FF');
  return lines.join('\n');
}
