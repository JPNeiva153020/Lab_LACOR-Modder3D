import { SUBJECTS, type Subject } from './bank/subjects.js';
import type { SubjectId } from './bank/types.js';
import { LESSONS_PER_SUBJECT } from './awards.js';
import { isDone, ofSubject, percent, type Study } from './data.js';

const NUMBERS = [1, 2, 3] as const;
export const lessonsDone = (study: Study, id: SubjectId) => NUMBERS.filter((n) => isDone(study, 'aula', `${id}:${n}`)).length;

/** Metade são as aulas, metade são 16 acertos em questões. De 0 a 1. */
export const progressOf = (study: Study, id: SubjectId) => lessonsDone(study, id) / LESSONS_PER_SUBJECT / 2 + Math.min(1, ofSubject(study, id).hits / 16) / 2;

/** Continua a matéria começada; sem nenhuma, a primeira da grade. */
export function nextLesson(study: Study): { subject: Subject; n: number } | null {
  const open = SUBJECTS.filter((s) => lessonsDone(study, s.id) < LESSONS_PER_SUBJECT);
  const last = study.done.filter((d) => d.kind === 'aula').sort((a, b) => b.at.localeCompare(a.at))[0]?.item.split(':')[0];
  const subject = open.find((s) => s.id === last) ?? open.find((s) => lessonsDone(study, s.id) > 0) ?? open[0];
  return subject ? { subject, n: NUMBERS.find((n) => !isDone(study, 'aula', `${subject.id}:${n}`))! } : null;
}

/** Onde treinar rende mais: menor acerto entre as matérias com 5 respostas ou mais. */
export function weakest(study: Study): Subject | null {
  const list = SUBJECTS.map((s) => ({ s, x: ofSubject(study, s.id) })).filter(({ x }) => x.total >= 5 && percent(x) < 80);
  return list.sort((a, b) => percent(a.x) - percent(b.x))[0]?.s ?? null;
}
