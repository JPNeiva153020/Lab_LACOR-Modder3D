import { draw, hash, rng } from './bank/index.js';
import { SUBJECTS, isSubject } from './bank/subjects.js';
import type { Lang, Level, Question, SubjectId } from './bank/types.js';
import { CODE_LANGS, PROBLEMS, languagesOf, type CodeLang, type Problem } from './code/problems.js';
import { SQL_PROBLEMS, type SqlProblem } from './code/sql.js';
import type { ExamKind } from './data.js';

export const LANGS: Record<Lang, string> = { ...CODE_LANGS, sql: 'SQL' };
export const LEVELS: Record<Level, string> = { 1: 'Fácil', 2: 'Médio', 3: 'Difícil' };

export interface ExamConfig {
  kind: ExamKind;
  subjects: SubjectId[];
  levels: Level[];
  langs: Lang[];
  count: number;
  /** 0 = sem limite. */
  minutes: number;
  seed: number;
}

export const ALL_SUBJECTS = SUBJECTS.map((s) => s.id);
export const ALL_LANGS = Object.keys(LANGS) as Lang[];
export const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0] >>> 1;

export const FULL = (seed = newSeed()): ExamConfig => ({ kind: 'completo', subjects: ALL_SUBJECTS, levels: [1, 2, 3], langs: ALL_LANGS, count: 35, minutes: 150, seed });
export const OF_SUBJECT = (s: SubjectId, seed = newSeed()): ExamConfig => ({ kind: 'materia', subjects: [s], levels: [1, 2, 3], langs: ALL_LANGS, count: 10, minutes: 30, seed });

const KINDS: ExamKind[] = ['livre', 'completo', 'materia', 'pratico'];

/** A prova cabe no endereço: quem abre o mesmo link recebe as mesmas questões na mesma ordem. */
export const toCode = (c: ExamConfig): string => {
  const subjects = c.subjects.length === ALL_SUBJECTS.length ? '*' : c.subjects.join('.');
  return [KINDS.indexOf(c.kind), c.count, c.minutes, c.levels.join(''), c.langs.length === ALL_LANGS.length ? '*' : c.langs.join('.'), subjects, c.seed.toString(36)].join('_');
};

export function fromCode(text: string): ExamConfig | null {
  const [kind, count, minutes, levels, langs, subjects, seed] = text.split('_');
  const c = {
    kind: KINDS[Number(kind)],
    count: Number(count),
    minutes: Number(minutes),
    levels: [...new Set(levels ?? '')].map(Number).filter((l): l is Level => l === 1 || l === 2 || l === 3),
    langs: langs === '*' ? ALL_LANGS : (langs ?? '').split('.').filter((l): l is Lang => Object.hasOwn(LANGS, l)),
    subjects: subjects === '*' ? ALL_SUBJECTS : [...new Set((subjects ?? '').split('.'))].filter(isSubject),
    seed: Number.parseInt(seed ?? '-', 36),
  };
  const fine = c.kind && Number.isInteger(c.count) && c.count >= 1 && c.count <= 100 && Number.isInteger(c.minutes) && c.minutes >= 0 && c.minutes <= 600 && Number.isSafeInteger(c.seed) && c.levels.length && c.subjects.length && c.langs.length;
  if (!fine) return null;
  // A prova que vale certificado tem formato fixo: ninguém encurta mudando o endereço
  if (c.kind === 'completo') return FULL(c.seed);
  if (c.kind === 'materia') return OF_SUBJECT(c.subjects[0], c.seed);
  return c;
}

export function buildExam(c: ExamConfig): Question[] {
  const list = draw({ subjects: c.subjects, levels: c.levels, langs: c.langs }, c.count, c.seed);
  return c.kind === 'completo' ? list.sort((a, b) => ALL_SUBJECTS.indexOf(a.subject) - ALL_SUBJECTS.indexOf(b.subject)) : list;
}

export type Practice = { lang: CodeLang; problem: Problem } | { lang: 'sql'; problem: SqlProblem };
export function buildPractice(c: ExamConfig): Practice[] {
  const r = rng(c.seed ^ hash('pratico'));
  const pool: Practice[] = [];
  for (const lang of c.langs) {
    if (lang === 'sql') pool.push(...SQL_PROBLEMS.filter((p) => c.levels.includes(p.level)).map((problem) => ({ lang, problem }) as Practice));
    else pool.push(...PROBLEMS.filter((p) => c.levels.includes(p.level) && c.subjects.includes(p.subject) && languagesOf(p).includes(lang)).map((problem) => ({ lang, problem }) as Practice));
  }
  const out: Practice[] = [];
  for (const p of r.shuffle(pool)) if (out.length < c.count && !out.some((o) => o.problem.id === p.problem.id)) out.push(p);
  return out.sort((a, b) => a.problem.level - b.problem.level);
}
