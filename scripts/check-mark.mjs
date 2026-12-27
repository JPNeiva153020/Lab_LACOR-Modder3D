/**
 * Procura a marca invisível do Lab LACOR num site ou numa pasta, para provar de onde veio uma cópia.
 *   node scripts/check-mark.mjs https://site-suspeito.com
 *   node scripts/check-mark.mjs caminho/da/pasta
 * Só lê páginas públicas e os scripts que elas mesmas carregam.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { findMarks } from '../apps/web/src/seal/cipher.ts';

const target = process.argv[2];
if (!target) {
  console.error('Diga o endereço do site ou a pasta.');
  process.exit(2);
}
const texts = new Map();
if (/^https?:/.test(target)) {
  const get = async (url) => {
    const reply = await fetch(url, { signal: AbortSignal.timeout(15_000) }).catch(() => null);
    if (reply?.ok) texts.set(url, await reply.text());
    return texts.get(url) ?? '';
  };
  const page = await get(target);
  const first = [...page.matchAll(/(?:src|href)="([^"]+\.js)"/g)].map((m) => new URL(m[1], target).href);
  const inner = (await Promise.all(first.map(async (url) => [...(await get(url)).matchAll(/["'](?:\.\/)?((?:assets\/)?[\w-]+-[\w-]{8}\.js)["']/g)].map((m) => new URL(m[1].replace(/^assets\//, ''), url).href)))).flat();
  await Promise.all([...new Set(inner)].filter((url) => !texts.has(url)).slice(0, 200).map(get));
} else {
  const files = statSync(target).isFile() ? [target] : readdirSync(target, { recursive: true }).map((f) => join(target, f));
  for (const file of files) if (/\.(js|mjs|html|css|txt|json)$/.test(file)) texts.set(file, readFileSync(file, 'utf8'));
}
const found = [...texts].flatMap(([where, text]) => findMarks(text).map((mark) => ({ where, mark })));
for (const { where, mark } of found) console.log(`${mark}  ${where}`);
console.log(found.length ? `Marca encontrada: ${found.length}. O código veio do Lab LACOR.` : `Nenhuma marca em ${texts.size} arquivos.`);
process.exit(found.length ? 0 : 1);
