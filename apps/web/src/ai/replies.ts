/** Pedaço da resposta: texto corrido ou bloco de código. */
export type ReplyPart = { kind: 'text'; text: string } | { kind: 'code'; language: string; text: string };

/** Separa texto e blocos. Um bloco sem fim, de resposta cortada, vira texto. */
export function splitReply(reply: string): ReplyPart[] {
  const parts: ReplyPart[] = [];
  const fence = /^```([\w+-]*)[^\S\n]*\n([\s\S]*?)\n?^```[^\S\n]*$/gm;
  let from = 0;
  for (const match of reply.matchAll(fence)) {
    const before = reply.slice(from, match.index).trim();
    if (before) parts.push({ kind: 'text', text: before });
    parts.push({ kind: 'code', language: match[1].toLowerCase(), text: match[2] });
    from = match.index + match[0].length;
  }
  const rest = reply.slice(from).trim();
  if (rest) parts.push({ kind: 'text', text: rest });
  return parts;
}
