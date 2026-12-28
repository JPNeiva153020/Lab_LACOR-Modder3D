import { describe, expect, it } from 'vitest';
import { topicsOf } from '../apps/web/src/estudos/bank/index.js';
import { SUBJECTS } from '../apps/web/src/estudos/bank/subjects.js';
import { medals, tracks } from '../apps/web/src/estudos/awards.js';
import { EMPTY, NOTHING, bestStreak, lastDays, merge, streak, withAnswer, type Study } from '../apps/web/src/estudos/data.js';
import { ALL_LANGS, ALL_SUBJECTS, FULL, OF_SUBJECT, buildExam, buildPractice, fromCode, toCode, type ExamConfig } from '../apps/web/src/estudos/exam.js';
import { LESSON_TOPICS, QUIZ_SIZE, lessonQuiz } from '../apps/web/src/estudos/lessons/quiz.js';
import { nextLesson, progressOf, weakest } from '../apps/web/src/estudos/progress.js';

const day = (d: string, total = 1) => ({ day: d, hits: total, total });

describe('conferência da aula', () => {
  it('usa assuntos que existem no banco', () => {
    for (const s of SUBJECTS) for (const list of LESSON_TOPICS[s.id]) for (const t of list) expect(topicsOf(s.id), `${s.id}: ${t}`).toContain(t);
  });
  it('sempre tem três questões, e cinco tentativas seguidas não repetem nenhuma', () => {
    for (const s of SUBJECTS)
      for (const n of [1, 2, 3]) {
        const seen = new Set<string>();
        for (let turn = 0; turn < 5; turn++) {
          const list = lessonQuiz(s.id, n, turn * 7919 + n, seen);
          expect(list, `${s.id}:${n}`).toHaveLength(QUIZ_SIZE);
          for (const q of list) {
            expect(seen.has(q.id), q.ask).toBe(false);
            expect(q.subject).toBe(s.id);
            seen.add(q.id);
          }
        }
      }
  });
});

describe('estudo guardado', () => {
  it('soma o que falta mandar, sem contar o mesmo simulado duas vezes', () => {
    const exam = { id: 'a', kind: 'livre' as const, subject: null, hits: 5, total: 10, seconds: 60 };
    const waiting = { ...withAnswer(withAnswer(NOTHING, 'redes', 1, true), 'redes', 1, false), exams: [exam], done: [{ kind: 'modulo' as const, item: 'm1', score: 3 }] };
    const study = merge(merge(EMPTY, waiting), { ...NOTHING, exams: [exam], done: [{ kind: 'modulo', item: 'm1', score: 2 }] });
    expect(study.answers).toEqual([{ subject: 'redes', level: 1, hits: 1, total: 2 }]);
    expect(study.exams).toHaveLength(1);
    expect(study.done).toEqual([expect.objectContaining({ item: 'm1', score: 3 })]);
    expect(study.days).toEqual([expect.objectContaining({ hits: 1, total: 2 })]);
  });
  it('conta dias seguidos, e hoje ainda sem estudo não quebra a sequência', () => {
    const days = [day('2026-12-30'), day('2026-12-31'), day('2027-01-01'), day('2027-01-05')];
    expect(streak(days, '2027-01-02')).toBe(3);
    expect(streak(days, '2027-01-03')).toBe(0);
    expect(bestStreak(days)).toBe(3);
    expect(lastDays(days, 3, '2027-01-01').map((d) => d.total)).toEqual([1, 1, 1]);
  });
  it('sugere a próxima aula da matéria começada e a matéria mais fraca', () => {
    expect(nextLesson(EMPTY)).toMatchObject({ subject: { id: 'algoritmos' }, n: 1 });
    const study: Study = { ...EMPTY, done: [{ kind: 'aula', item: 'redes:1', score: null, at: '2027-01-01' }], answers: [{ subject: 'so', level: 1, hits: 2, total: 9 }, { subject: 'redes', level: 1, hits: 8, total: 9 }] };
    expect(nextLesson(study)).toMatchObject({ subject: { id: 'redes' }, n: 2 });
    expect(weakest(study)?.id).toBe('so');
    expect(progressOf(study, 'redes')).toBeCloseTo(1 / 6 + 0.25);
  });
});

describe('medalhas e certificados', () => {
  it('ninguém começa com medalha, e quem fez tudo tem todas', () => {
    expect(medals(EMPTY).filter((m) => m.have >= m.need)).toEqual([]);
    const done = (kind: 'aula' | 'codigo' | 'projeto' | 'missao' | 'modulo', items: string[]) => items.map((item) => ({ kind, item, score: 5, at: '2027-01-01' }));
    const range = (n: number) => Array.from({ length: n }, (_, i) => String(i));
    const all: Study = {
      answers: SUBJECTS.flatMap((s) => [{ subject: s.id, level: 3, hits: 100, total: 100 }]),
      days: Array.from({ length: 60 }, (_, i) => day(new Date(Date.UTC(2026, 9, 1 + i)).toISOString().slice(0, 10), 50)),
      done: [
        ...done('aula', SUBJECTS.flatMap((s) => [1, 2, 3].map((n) => `${s.id}:${n}`))),
        ...done('codigo', ALL_LANGS.flatMap((l) => range(15).map((i) => `e${i}:${l}`))),
        ...done('projeto', range(100)),
        ...done('missao', range(5)),
        ...done('modulo', range(14)),
      ],
      exams: [
        ...range(20).map((id) => ({ id, at: '', kind: 'completo' as const, subject: null, hits: 35, total: 35, seconds: 1 })),
        ...SUBJECTS.map((s) => ({ id: s.id, at: '', kind: 'materia' as const, subject: s.id, hits: 7, total: 10, seconds: 1 })),
      ],
      certificates: [],
    };
    expect(medals(all).filter((m) => m.have < m.need).map((m) => [m.id, m.have])).toEqual([]);
    expect(tracks(all).filter((t) => !t.parts.every((p) => p.ok))).toEqual([]);
    expect(tracks(EMPTY).some((t) => t.parts.every((p) => p.ok))).toBe(false);
  });
});

describe('simulados', () => {
  it('o mesmo link dá a mesma prova, com o tamanho pedido e sem questão repetida', () => {
    const c: ExamConfig = { kind: 'livre', subjects: ['redes', 'banco'], levels: [1, 3], langs: ['python', 'sql'], count: 80, minutes: 60, seed: 12345 };
    const back = fromCode(toCode(c));
    expect(back).toEqual(c);
    const exam = buildExam(back!);
    expect(exam).toEqual(buildExam(c));
    expect(exam).toHaveLength(80);
    expect(new Set(exam.map((q) => q.ask + (q.code?.text ?? ''))).size).toBe(80);
    expect(exam.every((q) => ['redes', 'banco'].includes(q.subject) && q.level !== 2 && q.right >= 0 && q.right < q.options.length)).toBe(true);
  });
  it('a prova que vale certificado não encolhe mudando o endereço', () => {
    expect(fromCode(toCode({ ...FULL(7), count: 1, minutes: 0 }))).toEqual(FULL(7));
    expect(fromCode(toCode({ ...OF_SUBJECT('ia', 7), count: 1 }))).toEqual(OF_SUBJECT('ia', 7));
    expect(new Set(buildExam(FULL(7)).map((q) => q.subject)).size).toBe(ALL_SUBJECTS.length);
  });
  it('recusa link estragado', () => {
    for (const bad of ['', 'x', '0_0_0_1_*_*_1', '0_5_10_9_*_*_1', '9_5_10_1_*_*_1', '0_5_10_1_*_nada_1', '0_999_10_1_*_*_1', '0_5_10_1_*_*']) expect(fromCode(bad), bad).toBeNull();
  });
  it('a prova de código sorteia exercícios das linguagens pedidas', () => {
    const list = buildPractice({ kind: 'pratico', subjects: ALL_SUBJECTS, levels: [1, 2, 3], langs: ['java', 'sql'], count: 8, minutes: 0, seed: 3 });
    expect(list).toHaveLength(8);
    expect(list.every((p) => ['java', 'sql'].includes(p.lang))).toBe(true);
    expect(new Set(list.map((p) => p.problem.id)).size).toBe(8);
  });
});
