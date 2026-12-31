import { APLICADA } from './aplicada.js';
import { AULAS } from './aulas.js';
import { FACTS } from './facts.js';
import { FUNDAMENTOS } from './fundamentos.js';
import { GENERATORS } from './generators.js';
import { REFORCO } from './reforco.js';
import { REFORCO_CURSOS } from './reforcoCursos.js';
import { SISTEMAS } from './sistemas.js';
import { SUBJECTS, isSubject } from './subjects.js';
import type { Lang, Level, Question, Raw, Rng, SubjectId } from './types.js';

const WRITTEN = { ...FUNDAMENTOS, ...SISTEMAS, ...APLICADA } as Partial<Record<SubjectId, Raw[]>>;
/** Questões escritas mais as que cada aula traz para a conferência. */
export const RAW = Object.fromEntries(SUBJECTS.map(({ id }) => [id, [...(WRITTEN[id] ?? []), ...AULAS[id], ...(REFORCO[id] ?? []), ...(REFORCO_CURSOS[id] ?? [])]])) as Record<SubjectId, Raw[]>;

/** Sorteio que se repete igual para a mesma semente. */
export function rng(seed: number): Rng {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number) => min + Math.floor(next() * (max - min + 1));
  return {
    int,
    pick: (list) => list[int(0, list.length - 1)],
    shuffle: (list) => {
      const copy = [...list];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = int(0, i);
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    },
  };
}

export function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

type Draft = Omit<Question, 'id' | 'right'>;
/** A primeira alternativa é a certa; a ordem na tela sai do próprio id. */
function finish(id: string, d: Draft): Question {
  const options = rng(hash(id) ^ 0x5bd1e995).shuffle(d.options);
  return { id, ...d, options, right: options.indexOf(d.options[0]) };
}

const FIXED = new Map<string, Draft>();
for (const { id: subject } of SUBJECTS)
  for (const [level, topic, ask, options, why, code] of RAW[subject])
    FIXED.set(`q:${subject}:${hash(ask).toString(36)}`, { subject, topic, level, ask, options, why, ...(code && { code: { lang: code[0], text: code[1] } }) });

const ROMAN = ['I', 'II', 'III'];
const join = (list: string[]) => (list.length === 3 ? 'I, II e III' : `${list.join(' e ')}, apenas`);
const ALL_ANSWERS = [['I'], ['II'], ['III'], ['I', 'II'], ['I', 'III'], ['II', 'III'], ['I', 'II', 'III']].map(join);

function statements(subject: SubjectId, seed: number): Draft {
  const r = rng(seed);
  const facts = FACTS[subject];
  const trues = r.int(1, 3);
  const picked = r.shuffle([...r.shuffle(facts.yes).slice(0, trues).map((text) => ({ text, fix: '' })), ...r.shuffle(facts.no).slice(0, 3 - trues).map(([text, fix]) => ({ text, fix }))]);
  const right = join(ROMAN.filter((_, i) => !picked[i].fix));
  const wrong = picked.flatMap((p, i) => (p.fix ? [`${ROMAN[i]} é falsa: ${p.fix}`] : []));
  return {
    subject,
    topic: 'Avalie as afirmações',
    level: trues === 3 ? 2 : 3,
    ask: `Avalie as afirmações a seguir.\n${picked.map((p, i) => `${ROMAN[i]}. ${p.text}`).join('\n')}\nÉ correto o que se afirma em:`,
    options: [right, ...r.shuffle(ALL_ANSWERS.filter((x) => x !== right)).slice(0, 3)],
    why: wrong.length ? wrong.join(' ') : 'As três estão certas.',
  };
}

const GEN = new Map(GENERATORS.map((g) => [g.id, g]));

/** Refaz a questão a partir do id; null se ela saiu do banco. */
export function question(id: string): Question | null {
  const [kind, a, b, c] = id.split(':');
  if (kind === 'q') {
    const found = FIXED.get(id);
    return found ? finish(id, found) : null;
  }
  const seed = Number.parseInt(kind === 'g' ? c : b, 36);
  if (!Number.isFinite(seed)) return null;
  if (kind === 'v') return isSubject(a) ? finish(id, statements(a, seed)) : null;
  const g = GEN.get(a);
  if (kind !== 'g' || !g) return null;
  const lang = (g.langs?.find((l) => l === b) ?? g.langs?.[0] ?? 'python') as Lang;
  return finish(id, { subject: g.subject, topic: g.topic, level: g.level, ...g.make(rng(seed), lang) });
}

export interface Filter {
  subjects: SubjectId[];
  levels: Level[];
  /** Linguagem das questões com código. */
  langs: Lang[];
  topic?: string;
  /** Só questões de ler um código. */
  code?: boolean;
}

const ask = (id: string) => question(id)!;

/** Monta a lista. A mesma semente e o mesmo filtro dão a mesma prova em qualquer computador. */
export function draw(filter: Filter, count: number, seed: number, avoid: ReadonlySet<string> = new Set()): Question[] {
  const r = rng(seed);
  const out: Question[] = [];
  const seen = new Set<string>();
  const queues = new Map(
    filter.subjects.map((s) => {
      const fixed = [...FIXED].filter(([, q]) => q.subject === s && filter.levels.includes(q.level) && (!filter.topic || q.topic === filter.topic) && (!filter.code || (q.code && filter.langs.includes(q.code.lang)))).map(([id]) => id);
      // O que a pessoa acabou de ver vai para o fim
      return [s, r.shuffle(fixed).sort((a, b) => Number(avoid.has(a)) - Number(avoid.has(b)))];
    }),
  );
  const makers = (s: SubjectId) =>
    GENERATORS.filter((g) => g.subject === s && filter.levels.includes(g.level) && (!filter.topic || g.topic === filter.topic) && (g.langs ? g.langs.some((l) => filter.langs.includes(l)) : !filter.code));
  let order = r.shuffle(filter.subjects);
  for (let tries = 0; out.length < count && tries < count * 40 && order.length; tries++) {
    const s = order[tries % order.length];
    const queue = queues.get(s)!;
    const gens = makers(s);
    const canState = !filter.code && filter.levels.some((l) => l > 1) && (!filter.topic || filter.topic === 'Avalie as afirmações');
    const dice = r.int(0, 9);
    let q: Question | null = null;
    if (gens.length && (dice < 4 || (!queue.length && !canState))) {
      const g = r.pick(gens);
      const lang = g.langs ? r.pick(g.langs.filter((l) => filter.langs.includes(l))) : '-';
      q = ask(`g:${g.id}:${lang}:${r.int(0, 2 ** 31).toString(36)}`);
    } else if (canState && (dice < 6 || !queue.length)) {
      q = ask(`v:${s}:${r.int(0, 2 ** 31).toString(36)}`);
      if (!filter.levels.includes(q.level)) q = null;
    } else if (queue.length) q = ask(queue.shift()!);
    if (!queue.length && !gens.length && !canState) order = order.filter((x) => x !== s);
    const key = q && q.ask + (q.code?.text ?? '');
    if (q && key && !seen.has(key)) {
      seen.add(key);
      out.push(q);
    }
  }
  return out;
}

export const topicsOf = (s: SubjectId): string[] => [...new Set([...RAW[s].map((q) => q[1]), ...GENERATORS.filter((g) => g.subject === s).map((g) => g.topic), 'Avalie as afirmações'])];

const choose = (n: number, k: number) => (k === 0 ? 1 : k === 1 ? n : k === 2 ? (n * (n - 1)) / 2 : (n * (n - 1) * (n - 2)) / 6);
/** Quantas questões diferentes existem, sem contar os números sorteados pelos geradores. */
export const COUNTS = {
  fixed: FIXED.size,
  statements: SUBJECTS.reduce((sum, { id }) => sum + [1, 2, 3].reduce((s, t) => s + choose(FACTS[id].yes.length, t) * choose(FACTS[id].no.length, 3 - t), 0), 0),
  generators: GENERATORS.length,
};
