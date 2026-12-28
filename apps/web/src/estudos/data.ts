import type { Level, SubjectId } from './bank/types.js';

export type DoneKind = 'aula' | 'codigo' | 'modulo' | 'projeto' | 'missao';
export type ExamKind = 'livre' | 'completo' | 'materia' | 'pratico';
export interface Answers {
  subject: string;
  level: number;
  hits: number;
  total: number;
}
export interface Day {
  day: string;
  hits: number;
  total: number;
}
export interface Done {
  kind: DoneKind;
  item: string;
  score: number | null;
  at: string;
}
export interface Exam {
  id: string;
  at: string;
  kind: ExamKind;
  subject: string | null;
  hits: number;
  total: number;
  seconds: number;
}
export interface Certificate {
  code: string;
  track: string;
  name: string;
  at: string;
}
/** O estudo de uma pessoa, no mesmo formato em que o banco devolve. */
export interface Study {
  answers: Answers[];
  days: Day[];
  done: Done[];
  exams: Exam[];
  certificates: Certificate[];
}
export const EMPTY: Study = { answers: [], days: [], done: [], exams: [], certificates: [] };

/** O que ainda não chegou ao banco. */
export interface Pending {
  answers: Answers[];
  done: Array<{ kind: DoneKind; item: string; score?: number }>;
  exams: Array<Omit<Exam, 'at'>>;
}
export const NOTHING: Pending = { answers: [], done: [], exams: [] };
export const hasPending = (p: Pending) => p.answers.length + p.done.length + p.exams.length > 0;

/** O dia no horário de Brasília, como o banco conta. */
export const today = (at = new Date()): string => at.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
const before = (day: string, n = 1) => new Date(Date.parse(`${day}T12:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);

const addTo = (list: Answers[], a: Answers): Answers[] => {
  const i = list.findIndex((x) => x.subject === a.subject && x.level === a.level);
  return i < 0 ? [...list, a] : list.map((x, k) => (k === i ? { ...x, hits: x.hits + a.hits, total: x.total + a.total } : x));
};

export function withAnswer(p: Pending, subject: string, level: number, hit: boolean): Pending {
  return { ...p, answers: addTo(p.answers, { subject, level, hits: Number(hit), total: 1 }) };
}

/** O que veio do banco mais o que falta mandar. */
export function merge(study: Study, ...waiting: Array<Pending | null>): Study {
  let out = study;
  const now = new Date().toISOString();
  for (const p of waiting) {
    if (!p) continue;
    const answers = p.answers.reduce(addTo, out.answers);
    const hits = p.answers.reduce((s, a) => s + a.hits, 0);
    const total = p.answers.reduce((s, a) => s + a.total, 0);
    const day = today();
    const days = !total ? out.days : out.days.some((d) => d.day === day) ? out.days.map((d) => (d.day === day ? { day, hits: d.hits + hits, total: d.total + total } : d)) : [...out.days, { day, hits, total }];
    let done = out.done;
    for (const x of p.done) {
      const old = done.find((d) => d.kind === x.kind && d.item === x.item);
      if (!old) done = [...done, { ...x, score: x.score ?? null, at: now }];
      else if ((x.score ?? -1) > (old.score ?? -1)) done = done.map((d) => (d === old ? { ...d, score: x.score ?? null } : d));
    }
    const exams = [...p.exams.filter((e) => !out.exams.some((o) => o.id === e.id)).map((e) => ({ ...e, at: now })), ...out.exams];
    out = { ...out, answers, days, done, exams };
  }
  return out;
}

export const sum = (list: Array<{ hits: number; total: number }>) => list.reduce((s, a) => ({ hits: s.hits + a.hits, total: s.total + a.total }), { hits: 0, total: 0 });
export const percent = (x: { hits: number; total: number }) => (x.total ? Math.round((x.hits / x.total) * 100) : 0);
export const ofSubject = (study: Study, id: string) => sum(study.answers.filter((a) => a.subject === id));
export const count = (study: Study, kind: DoneKind) => study.done.filter((d) => d.kind === kind).length;
export const isDone = (study: Study, kind: DoneKind, item: string) => study.done.some((d) => d.kind === kind && d.item === item);

/** Dias seguidos com pelo menos uma questão. Hoje ainda sem estudo não quebra a sequência. */
export function streak(days: Day[], now = today()): number {
  const on = new Set(days.filter((d) => d.total > 0).map((d) => d.day));
  let day = on.has(now) ? now : before(now);
  let n = 0;
  while (on.has(day)) {
    n++;
    day = before(day);
  }
  return n;
}
export function bestStreak(days: Day[]): number {
  const on = new Set(days.filter((d) => d.total > 0).map((d) => d.day));
  let best = 0;
  for (const day of on) {
    if (on.has(before(day, -1))) continue;
    best = Math.max(best, streak(days, day));
  }
  return best;
}
/** Os últimos n dias, inclusive os sem estudo. */
export const lastDays = (days: Day[], n: number, now = today()): Day[] =>
  Array.from({ length: n }, (_, i) => before(now, n - 1 - i)).map((day) => days.find((d) => d.day === day) ?? { day, hits: 0, total: 0 });

export type { Level, SubjectId };
