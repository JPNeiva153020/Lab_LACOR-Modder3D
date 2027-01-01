import { TOPICS } from './topics.js';
import { allPieceTopics, liveTopics } from './live.js';
import type { AgentId, GuideContext, Topic } from './types.js';

const DROP = new Set('a o as os um uma uns umas de do da dos das em no na nos nas e ou que com por para pra pro meu minha meus minhas seu sua eu ele ela eles elas isso este esta esse essa como qual quais quando onde porque ser e eh esta estou tem ter vai vou fica ficar faz fazer faco quero preciso posso pode me se mais muito ja nao sim the robo serve uso usar'.split(' '));
/** Sem acento, sem plural e sem palavras que não ajudam a achar nada. */
export const wordsOf = (text: string): string[] => [
  ...new Set(
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 1 && !DROP.has(w))
      .map((w) => w.replace(/oes$/, 'ao').replace(/([aeiou])s$/, '$1')),
  ),
];
/** Palavras com o mesmo começo contam: girar, gira, girando. */
const alike = (a: string, b: string) => a === b || (Math.min(a.length, b.length) >= 4 && (a.startsWith(b.slice(0, Math.max(4, b.length - 2))) || b.startsWith(a.slice(0, Math.max(4, a.length - 2)))));

const indexed = new WeakMap<Topic, { ask: string[]; words: string[] }>();
const indexOf = (topic: Topic) => {
  const known = indexed.get(topic);
  if (known) return known;
  const made = { ask: wordsOf(topic.ask), words: wordsOf(topic.words ?? '') };
  indexed.set(topic, made);
  return made;
};

/** As dúvidas que mais combinam com o que está na tela, sem repetir as que já saíram. */
export function suggest(agent: AgentId, c: GuideContext, asked: ReadonlySet<string>, many = 5): Topic[] {
  return [...liveTopics(c), ...TOPICS]
    .filter((t) => t.agent === agent && !asked.has(t.id))
    .map((t) => ({ t, score: t.when?.(c) ?? 1 }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, many)
    .map(({ t }) => t);
}

export type Found = { kind: 'answer'; topic: Topic } | { kind: 'maybe'; topics: Topic[] } | { kind: 'none' };

/** Procura a pergunta escrita pela pessoa. Na dúvida entre duas, pergunta; sem nada parecido, admite que não sabe. */
export function search(question: string, agent: AgentId, c: GuideContext): Found {
  const asked = wordsOf(question);
  if (asked.length === 0) return { kind: 'none' };
  const scored = [...liveTopics(c), ...TOPICS, ...allPieceTopics()]
    .map((topic) => {
      const { ask, words } = indexOf(topic);
      const hits = asked.map((w) => Math.max(ask.some((a) => a === w) ? 3 : ask.some((a) => alike(a, w)) ? 2 : 0, words.some((a) => a === w) ? 2.5 : words.some((a) => alike(a, w)) ? 1.5 : 0));
      const sum = hits.reduce((a, b) => a + b, 0);
      // Cobrir a pergunta inteira vale mais do que repetir uma palavra só
      return { topic, score: sum === 0 ? 0 : sum * (0.5 + hits.filter(Boolean).length / asked.length) + (topic.agent === agent ? 0.8 : 0) + (topic.id.startsWith('peca-') ? -0.5 : 0) };
    })
    .filter(({ score }) => score >= 2.5)
    .sort((a, b) => b.score - a.score);
  const [first, second] = scored;
  if (!first) return { kind: 'none' };
  if (first.score >= 5 && (!second || first.score >= second.score * 1.25)) return { kind: 'answer', topic: first.topic };
  return { kind: 'maybe', topics: scored.slice(0, 4).map(({ topic }) => topic) };
}

export const tipsOf = (topic: Topic, c: GuideContext): string[] => (typeof topic.tips === 'function' ? topic.tips(c) : topic.tips);
