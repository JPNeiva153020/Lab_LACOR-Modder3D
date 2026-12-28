import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { topicsOf } from '../apps/web/src/estudos/bank/index.js';
import { SUBJECTS } from '../apps/web/src/estudos/bank/subjects.js';
import { medals, tracks } from '../apps/web/src/estudos/awards.js';
import { EMPTY, NOTHING, bestStreak, lastDays, merge, streak, withAnswer, type Study } from '../apps/web/src/estudos/data.js';
import { ALL_LANGS, ALL_SUBJECTS, FULL, OF_SUBJECT, POSCOMP, buildEssays, buildExam, buildPractice, ENADE, DAILY, ofPeriod, examTag, examTitle, fromCode, modelOf, ofArea, ofModel, ofYear, preset, toCode, type ExamConfig } from '../apps/web/src/estudos/exam.js';
import { DEGREES, DEGREE_IDS, subjectsOf } from '../apps/web/src/estudos/bank/grades.js';
import { ESSAYS } from '../apps/web/src/estudos/bank/discursivas.js';
import { OUTLINE } from '../apps/web/src/estudos/lessons/outline.js';
import { QUIZ_SIZE, lessonQuiz } from '../apps/web/src/estudos/lessons/quiz.js';
import { nextLesson, progressOf, weakest } from '../apps/web/src/estudos/progress.js';

const day = (d: string, total = 1) => ({ day: d, hits: total, total });

describe('conferência da aula', () => {
  it('usa assuntos que existem no banco', () => {
    for (const s of SUBJECTS) for (const { topics, title } of OUTLINE[s.id]) for (const t of [title, ...topics]) expect(topicsOf(s.id), `${s.id}: ${t}`).toContain(t);
  });
  it('tem três questões da aula e duas do assunto, sem repetir', () => {
    for (const s of SUBJECTS)
      OUTLINE[s.id].forEach(({ id, title }, i) => {
        for (let turn = 0; turn < 3; turn++) {
          const list = lessonQuiz(s.id, id, turn * 7919 + i);
          expect(new Set(list.map((q) => q.id)).size, `${s.id}:${id}`).toBe(list.length);
          expect(list.length, `${s.id}:${id}`).toBeGreaterThanOrEqual(i ? QUIZ_SIZE : 3);
          expect(list.filter((q) => q.topic === title).length).toBeGreaterThanOrEqual(3);
          expect(list.every((q) => q.subject === s.id)).toBe(true);
        }
      });
  });
  it('a página inicial do laboratório anuncia o número certo de matérias e aulas', () => {
    const text = readFileSync('apps/web/src/components/HomeStart.tsx', 'utf8');
    expect(text).toContain(`{ subjects: ${SUBJECTS.length}, lessons: ${Object.values(OUTLINE).flat().length} }`);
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
    expect(nextLesson(EMPTY)).toMatchObject({ subject: { id: 'algoritmos' }, lesson: { id: 1 } });
    const study: Study = { ...EMPTY, done: [{ kind: 'aula', item: 'redes:1', score: null, at: '2027-01-01' }], answers: [{ subject: 'so', level: 1, hits: 2, total: 9 }, { subject: 'redes', level: 1, hits: 8, total: 9 }] };
    expect(nextLesson(study)).toMatchObject({ subject: { id: 'redes' }, lesson: { id: 2 } });
    expect(weakest(study)?.id).toBe('so');
    expect(progressOf(study, 'redes')).toBeCloseTo(1 / OUTLINE.redes.length / 2 + 0.25);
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
        ...done('aula', SUBJECTS.flatMap((s) => OUTLINE[s.id].map((l) => `${s.id}:${l.id}`))),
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
    expect(new Set(buildExam(FULL(7)).map((q) => q.subject)).size).toBe(Math.min(40, ALL_SUBJECTS.length));
    for (const id of DEGREE_IDS) {
      const c = FULL(7, id);
      expect(fromCode(toCode({ ...c, count: 1 }))).toEqual(c);
      expect(new Set(buildExam(c).map((q) => q.subject))).toEqual(new Set(subjectsOf(id)));
      expect(buildExam(c)).toHaveLength(40);
    }
  });
  it('cada formato volta igual pelo link e monta a prova prometida', () => {
    const wrong = buildExam(preset({ count: 6, minutes: 0 }, 5)).map((q) => q.id);
    const all = [...DEGREE_IDS.map((id) => ENADE(id, 9)), ...DEGREE_IDS.flatMap((id) => DEGREES[id].periods.map((_, i) => ofPeriod(id, i + 1, 9))), DAILY('2027-01-05', null), DAILY('2027-01-05', 'si'), ofModel('poscomp', 9), ofModel('vidas', 9), ofModel('escrita', 9, { count: 3, minutes: 60 }), ofModel('erros', 9, { minutes: 0, count: 6, ids: wrong }), ...(['programar', 'redes'] as const).map((a) => ofArea(a, 9)), ...[1, 2, 3, 4].map((y) => ofYear(y, 9)), ...ALL_LANGS.map((l) => ofModel('leitura', 9, { count: 10, minutes: 20, langs: [l] }))];
    for (const c of all) {
      const name = examTitle(c);
      expect(fromCode(toCode(c)), name).toEqual(c);
      const list = buildExam(c);
      expect(list.length + buildEssays(c).length, name).toBe(c.count + Number(c.model === 'enade'));
      expect(new Set(list.map((q) => q.id)).size, name).toBe(list.length);
    }
    expect(DEGREE_IDS.map((id) => examTitle(ENADE(id, 1)))).toEqual(['ENADE de Computação', 'ENADE de Sistemas de Informação', 'ENADE de ADS']);
    expect(DAILY('2027-01-05', 'cc')).toEqual(DAILY('2027-01-05', 'cc'));
    expect(DAILY('2027-01-05', 'cc').seed).not.toBe(DAILY('2027-01-06', 'cc').seed);
    const pos = buildExam(ofModel('poscomp', 9));
    let from = 0;
    for (const [, count, subjects] of POSCOMP) {
      expect(pos.slice(from, from + count).every((q) => subjects.includes(q.subject))).toBe(true);
      from += count;
    }
    expect(buildExam(ofModel('leitura', 9, { langs: ['java'] })).every((q) => q.code?.lang === 'java')).toBe(true);
    expect(buildExam(ofModel('erros', 9, { ids: wrong })).map((q) => q.id)).toEqual(wrong);
    expect(buildExam(ofModel('vidas', 9)).map((q) => q.level)).toEqual([1, 2, 3].flatMap((l) => Array(20).fill(l)));
    expect(modelOf(examTag(ofModel('poscomp')))).toBe('No formato do POSCOMP');
    expect([examTag(preset({ count: 5, minutes: 5 })), examTag(OF_SUBJECT('ia')), modelOf('redes'), modelOf('modelo-toString')]).toEqual([null, 'ia', null, null]);
  });
  it('há uma discursiva de cada matéria, com resposta modelo e cinco pontos', () => {
    expect(ESSAYS.map((e) => e.subject).sort()).toEqual([...ALL_SUBJECTS].sort());
    for (const e of ESSAYS) {
      expect(e.points, e.title).toHaveLength(5);
      expect(e.answer.length, e.title).toBeGreaterThan(300);
      expect(e.ask.match(/(^|\n)[a-d]\) /g), e.title).toHaveLength(4);
    }
  });
  it('recusa link estragado', () => {
    for (const bad of ['', 'x', '0_0_0_1_*_*_1', '0_5_10_9_*_*_1', '9_5_10_1_*_*_1', '0_5_10_1_*_nada_1', '0_999_10_1_*_*_1', '0_5_10_1_*_*', '0_5_10_1_*_*_1_nada', '0_5_10_1_*_*_1_erros', '0_5_10_1_*_*_1_erros_x~y', '0_9_10_1_*_*_1_escrita']) expect(fromCode(bad), bad).toBeNull();
  });
  it('a prova de código sorteia exercícios das linguagens pedidas', () => {
    const list = buildPractice({ kind: 'pratico', subjects: ALL_SUBJECTS, levels: [1, 2, 3], langs: ['java', 'sql'], count: 8, minutes: 0, seed: 3 });
    expect(list).toHaveLength(8);
    expect(list.every((p) => ['java', 'sql'].includes(p.lang))).toBe(true);
    expect(new Set(list.map((p) => p.problem.id)).size).toBe(8);
  });
});
