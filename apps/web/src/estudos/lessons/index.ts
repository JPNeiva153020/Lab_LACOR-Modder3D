import type { SubjectId } from '../bank/types.js';
import { parseCourse, type Course } from './parse.js';

/** Cada curso é um arquivo à parte: só baixa quando a pessoa abre a matéria. */
const FILES = import.meta.glob<string>('./cursos/*.md', { query: '?raw', import: 'default' });
const loaded = new Map<SubjectId, Promise<Course>>();

export function loadCourse(id: SubjectId): Promise<Course> {
  let course = loaded.get(id);
  if (!course) {
    course = FILES[`./cursos/${id}.md`]().then(parseCourse);
    // Falha de internet não pode ficar guardada: a próxima tentativa baixa de novo
    course.catch(() => loaded.delete(id));
    loaded.set(id, course);
  }
  return course;
}
