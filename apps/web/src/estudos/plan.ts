import type { SubjectId } from './bank/types.js';
import { isDone, today, type Study } from './data.js';
import { OUTLINE, type LessonInfo } from './lessons/outline.js';
import { addDays } from './review.js';

export interface Plan {
  subjects: SubjectId[];
  /** Dias da semana, 0 = domingo. */
  days: number[];
  minutes: number;
  /** Data da prova ou meta. */
  until: string;
}
export interface PlanItem {
  subject: SubjectId;
  lesson: LessonInfo;
}
export interface PlanDay {
  day: string;
  items: PlanItem[];
}
export interface Schedule {
  days: PlanDay[];
  /** Quando a última aula termina nesse ritmo. */
  end: string | null;
  fits: boolean;
  lessons: number;
  minutes: number;
  /** Minutos por dia de estudo para acabar na data. */
  needed: number;
}
export const isPlan = (p: unknown): p is Plan => {
  const x = p as Plan | null;
  return !!x && Array.isArray(x.subjects) && x.subjects.length > 0 && x.subjects.every((s) => Object.hasOwn(OUTLINE, s)) && Array.isArray(x.days) && x.days.length > 0 && x.minutes >= 10 && /^\d{4}-\d\d-\d\d$/.test(x.until);
};
/** Parte do tempo do dia fica para a revisão. */
export const forReview = (minutes: number) => Math.min(15, Math.round(minutes / 4));
const weekday = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay();

/** Reparte as aulas que faltam pelos dias escolhidos, alternando as matérias. Refeito a cada visita: dia perdido não vira dívida. */
export function buildPlan(plan: Plan, study: Study, now = today()): Schedule {
  const left = plan.subjects.map((subject) => OUTLINE[subject].filter((l) => !isDone(study, 'aula', `${subject}:${l.id}`)).map((lesson) => ({ subject, lesson })));
  const queue: PlanItem[] = [];
  for (let i = 0; left.some((l) => i < l.length); i++) for (const l of left) if (l[i]) queue.push(l[i]);
  const minutes = queue.reduce((s, x) => s + x.lesson.minutes, 0);
  const room = plan.minutes - forReview(plan.minutes);
  // O que já foi estudado hoje desconta do dia
  const spent = study.done
    .filter((d) => d.kind === 'aula' && today(new Date(d.at)) === now)
    .reduce((s, d) => {
      const [subject, n] = d.item.split(':');
      return s + (plan.subjects.includes(subject as SubjectId) ? (OUTLINE[subject as SubjectId].find((l) => l.id === Number(n))?.minutes ?? 0) : 0);
    }, 0);
  const days: PlanDay[] = [];
  let at = 0;
  let studyDays = 0;
  for (let i = 0, day = now; at < queue.length && i < 1500; i++, day = addDays(day, 1)) {
    if (!plan.days.includes(weekday(day))) continue;
    if (day <= plan.until) studyDays++;
    let free = room - (i === 0 ? spent : 0);
    const items: PlanItem[] = [];
    // Aula maior que o tempo do dia ainda entra sozinha
    while (at < queue.length && (queue[at].lesson.minutes <= free || (!items.length && free === room))) {
      free -= queue[at].lesson.minutes;
      items.push(queue[at++]);
    }
    if (items.length) days.push({ day, items });
  }
  for (let i = 0, day = days.length ? addDays(days[days.length - 1].day, 1) : now; day <= plan.until && i < 1500; i++, day = addDays(day, 1)) if (plan.days.includes(weekday(day))) studyDays++;
  const end = days.at(-1)?.day ?? null;
  return { days, end, fits: !end || end <= plan.until, lessons: queue.length, minutes, needed: studyDays ? Math.ceil((minutes / studyDays) * (4 / 3) / 5) * 5 : 0 };
}
