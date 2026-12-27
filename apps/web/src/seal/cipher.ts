/**
 * Selo do sistema: contas usadas no build (vite.config.ts), no navegador e em scripts/check-mark.mjs.
 * SHA-256 escrito aqui porque o do navegador só existe em https, e uma cópia pode estar em http.
 */
const K = new Uint32Array(64);
const START = new Uint32Array(8);
for (let n = 2, i = 0; i < 64; n++) {
  let prime = true;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) prime = false;
  if (!prime) continue;
  if (i < 8) START[i] = (Math.sqrt(n) % 1) * 2 ** 32;
  K[i++] = (Math.cbrt(n) % 1) * 2 ** 32;
}
const spin = (x: number, n: number) => (x >>> n) | (x << (32 - n));

export function digest(bytes: Uint8Array): Uint8Array {
  const size = ((bytes.length + 72) >> 6) << 6;
  const block = new Uint8Array(size);
  block.set(bytes);
  block[bytes.length] = 128;
  const view = new DataView(block.buffer);
  view.setUint32(size - 4, bytes.length * 8);
  const h = START.slice();
  const w = new Uint32Array(64);
  for (let at = 0; at < size; at += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(at + i * 4);
    for (let i = 16; i < 64; i++) {
      const [p, q] = [w[i - 15], w[i - 2]];
      w[i] = w[i - 16] + w[i - 7] + (spin(p, 7) ^ spin(p, 18) ^ (p >>> 3)) + (spin(q, 17) ^ spin(q, 19) ^ (q >>> 10));
    }
    let [a, b, c, d, e, f, g, k] = h;
    for (let i = 0; i < 64; i++) {
      const t = (k + (spin(e, 6) ^ spin(e, 11) ^ spin(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const u = ((spin(a, 2) ^ spin(a, 13) ^ spin(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      [k, g, f, e, d, c, b, a] = [g, f, e, (d + t) | 0, c, b, a, (t + u) | 0];
    }
    [a, b, c, d, e, f, g, k].forEach((v, i) => (h[i] += v));
  }
  const out = new DataView(new ArrayBuffer(32));
  h.forEach((v, i) => out.setUint32(i * 4, v));
  return new Uint8Array(out.buffer);
}

const bytesOf = (text: string) => new TextEncoder().encode(text);
export const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
export const fingerprint = (text: string) => hex(digest(bytesOf(text)));

/** Cifra e decifra: cada 32 bytes são misturados com o resumo da chave e do número do pedaço. */
function mix(bytes: Uint8Array, key: string): Uint8Array {
  const out = new Uint8Array(bytes.length);
  for (let at = 0; at < bytes.length; at += 32) {
    const pad = digest(bytesOf(`${key}:${at}`));
    for (let i = at; i < Math.min(at + 32, bytes.length); i++) out[i] = bytes[i] ^ pad[i - at];
  }
  return out;
}
export const conceal = (text: string, key: string) => btoa(String.fromCharCode(...mix(bytesOf(text), key)));
export const reveal = (data: string, key: string) => new TextDecoder().decode(mix(Uint8Array.from(atob(data), (c) => c.charCodeAt(0)), key));

/** O endereço e cada domínio acima dele: a prévia x.lab.pages.dev vale pelo lab.pages.dev. */
export function isHome(host: string, salt: string, homes: readonly string[]): boolean {
  const labels = host.toLowerCase().replace(/\.$/, '').split('.');
  return labels.some((_, i) => homes.includes(fingerprint(`${salt}|${labels.slice(i).join('.')}`)));
}

/** Marca invisível: 0 e 1 em dois caracteres sem largura. */
const [ZERO, ONE, EDGE] = ['\u200b', '\u200c', '\u2060'];
export const hide = (code: string) => EDGE + [...bytesOf(code)].map((b) => b.toString(2).padStart(8, '0').replaceAll('0', ZERO).replaceAll('1', ONE)).join('') + EDGE;
export function findMarks(text: string): string[] {
  // Minificadores podem trocar os caracteres pelo código deles
  const plain = text.replace(/\\u(200b|200c|2060)/gi, (_, c: string) => String.fromCharCode(parseInt(c, 16)));
  return [...plain.matchAll(new RegExp(`${EDGE}((?:[${ZERO}${ONE}]{8})+)${EDGE}`, 'g'))].map(([, bits]) =>
    new TextDecoder().decode(Uint8Array.from(bits.match(/.{8}/g)!, (b) => parseInt(b.replaceAll(ZERO, '0').replaceAll(ONE, '1'), 2))),
  );
}
