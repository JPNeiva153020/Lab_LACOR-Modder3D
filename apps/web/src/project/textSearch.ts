const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/** Busca sem acento e em qualquer ordem: "linha seguidor" acha "Seguidor de linha". */
export function matches(text: string, query: string): boolean {
  const haystack = normalize(text);
  return normalize(query)
    .split(/\s+/)
    .every((term) => haystack.includes(term));
}
