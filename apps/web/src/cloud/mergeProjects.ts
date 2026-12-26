import type { LacorProjectV2 } from '@lacor/schema';

/** Impressão de cada parte do projeto, para saber quem mudou o quê sem guardar outra cópia. */
export type Fingerprint = Record<string, string>;

/** O banco devolve as chaves em outra ordem; a comparação não pode depender disso. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') {
    const entries = Object.entries(value).filter(([, v]) => v !== undefined);
    return `{${entries.sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(',')}}`;
  }
  return JSON.stringify(value ?? null);
}

/** cyrb53: 53 bits bastam para comparar duas versões do mesmo projeto. */
function hash(text: string): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < text.length; i += 1) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

const PARTS = ['metadata', 'electronics', 'cad', 'assembly', 'arena', 'lego', 'customParts'] as const;

export function fingerprint(doc: LacorProjectV2): Fingerprint {
  const { updatedAt: _at, appVersion: _app, ...metadata } = doc.metadata;
  return Object.fromEntries(PARTS.map((key) => [key, hash(canonical(key === 'metadata' ? metadata : doc[key]))]));
}

/**
 * Junta duas versões que partiram da mesma. Cada parte (eletrônica, CAD, montagem, arena,
 * LEGO) vem de quem a mudou. Devolve null quando os dois mudaram a mesma parte.
 */
export function mergeProjects(
  local: LacorProjectV2,
  remote: LacorProjectV2,
  base: Fingerprint,
  now: string,
): LacorProjectV2 | null {
  const mine = fingerprint(local);
  const theirs = fingerprint(remote);
  const merged = { ...remote };
  for (const key of PARTS) {
    if (mine[key] === theirs[key] || mine[key] === base[key]) continue;
    if (theirs[key] === base[key]) Object.assign(merged, { [key]: local[key] });
    else if (key === 'customParts') {
      const ids = new Set(local.customParts.map((p) => p.id));
      merged.customParts = [...local.customParts, ...remote.customParts.filter((p) => !ids.has(p.id))];
    } else return null;
  }
  return { ...merged, metadata: { ...merged.metadata, updatedAt: now } };
}
