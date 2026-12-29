const kept = new Map<string, Promise<string>>();

/**
 * O Safari só toca vídeo que o servidor entrega em pedaços, e a hospedagem manda inteiro. Baixado
 * antes e tocado da memória, ele aceita. Cada vídeo é baixado uma vez.
 */
export function clip(file: string): Promise<string> {
  const known = kept.get(file);
  if (known) return known;
  const url = (async () => {
    const res = await fetch(file);
    if (!res.ok) throw new Error('Vídeo não veio');
    return URL.createObjectURL(await res.blob());
  })();
  kept.set(file, url);
  url.catch(() => kept.delete(file));
  return url;
}
