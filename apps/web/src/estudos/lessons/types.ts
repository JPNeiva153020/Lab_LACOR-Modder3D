import type { SubjectId } from '../bank/types.js';

/**
 * Aula em texto simples, lida por parse.ts:
 * linha em branco separa parágrafos; "- " faz lista; "## " faz subtítulo;
 * ```python mostra código, e ```python rodar põe o código no editor; "@nome" põe uma figura interativa.
 */
export interface SubjectLessons {
  lessons: [Lesson, Lesson, Lesson];
  /** Onde isso aparece no trabalho. */
  market: string;
}
export type Lesson = [title: string, body: string];
export type LessonBook = Partial<Record<SubjectId, SubjectLessons>>;
