import { SUBJECTS, type Subject } from './bank/subjects.js';
import type { SubjectId } from './bank/types.js';
import { OUTLINE } from './lessons/outline.js';
import { isDone, ofSubject, percent, type Study } from './data.js';

export const lessonsDone = (study: Study, id: SubjectId) => OUTLINE[id].filter((_, i) => isDone(study, 'aula', `${id}:${i + 1}`)).length;

/** Metade são as aulas, metade são 16 acertos em questões. De 0 a 1. */
export const progressOf = (study: Study, id: SubjectId) => lessonsDone(study, id) / OUTLINE[id].length / 2 + Math.min(1, ofSubject(study, id).hits / 16) / 2;

/** Continua a matéria começada; sem nenhuma, a primeira da grade. */
export function nextLesson(study: Study): { subject: Subject; n: number } | null {
  const open = SUBJECTS.filter((s) => lessonsDone(study, s.id) < OUTLINE[s.id].length);
  const last = study.done.filter((d) => d.kind === 'aula').sort((a, b) => b.at.localeCompare(a.at))[0]?.item.split(':')[0];
  const subject = open.find((s) => s.id === last) ?? open.find((s) => lessonsDone(study, s.id) > 0) ?? open[0];
  return subject ? { subject, n: 1 + OUTLINE[subject.id].findIndex((_, i) => !isDone(study, 'aula', `${subject.id}:${i + 1}`)) } : null;
}

/** Onde treinar rende mais: do menor acerto para o maior, entre as matérias com 5 respostas ou mais. */
export const weakList = (study: Study): Subject[] =>
  SUBJECTS.map((s) => ({ s, x: ofSubject(study, s.id) }))
    .filter(({ x }) => x.total >= 5 && percent(x) < 80)
    .sort((a, b) => percent(a.x) - percent(b.x))
    .map(({ s }) => s);
export const weakest = (study: Study): Subject | null => weakList(study)[0] ?? null;
