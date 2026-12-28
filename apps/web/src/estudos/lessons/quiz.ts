import { draw } from '../bank/index.js';
import type { Question, SubjectId } from '../bank/types.js';
import { ALL_LANGS } from '../exam.js';
import { OUTLINE } from './outline.js';

export const QUIZ_SIZE = 5;

/** As três questões da própria aula mais duas dos assuntos dela no banco, novas a cada tentativa. */
export function lessonQuiz(subject: SubjectId, lesson: number, seed: number, avoid: ReadonlySet<string> = new Set()): Question[] {
  const at = OUTLINE[subject].findIndex((l) => l.id === lesson);
  const { title, topics } = OUTLINE[subject][at];
  const base = { subjects: [subject], langs: ALL_LANGS, levels: [1, 2, 3] as Array<1 | 2 | 3> };
  const own = draw({ ...base, topic: title }, 3, seed);
  const out = [...own];
  const add = (q: Question | undefined) => q && out.length < QUIZ_SIZE && !out.some((o) => o.id === q.id) && out.push(q);
  const pools = topics.map((topic, i) => draw({ ...base, topic }, QUIZ_SIZE, seed + i, avoid).filter((q) => !avoid.has(q.id)));
  for (let turn = 0; turn < QUIZ_SIZE; turn++) for (let i = 0; i < pools.length; i++) add(pools[(i + seed) % pools.length][turn]);
  // Sem assunto no banco, completa com as aulas anteriores da matéria. Na primeira aula podem ser só 3 ou 4: nada de cobrar o que não foi estudado
  for (let k = at - 1; k >= 0 && out.length < QUIZ_SIZE; k--) draw({ ...base, topic: OUTLINE[subject][k].title }, 2, seed + k, avoid).forEach(add);
  return out;
}

export const passMark = (size: number) => Math.ceil(size * 0.7);
