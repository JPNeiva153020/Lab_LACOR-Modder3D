import { describe, expect, it } from 'vitest';
import { DEGREES, DEGREE_IDS, periodOf, subjectsOf } from '../apps/web/src/estudos/bank/grades.js';
import { SUBJECTS } from '../apps/web/src/estudos/bank/subjects.js';
import { EMPTY } from '../apps/web/src/estudos/data.js';
import { INDEX } from '../apps/web/src/estudos/lessons/busca.js';
import { OUTLINE } from '../apps/web/src/estudos/lessons/outline.js';
import { search } from '../apps/web/src/estudos/pages/SearchPage.js';
import { buildPlan, forReview, isPlan, type Plan } from '../apps/web/src/estudos/plan.js';
import { GAPS, addDays, dueCards, schedule, type Card } from '../apps/web/src/estudos/review.js';

describe('revisão', () => {
  it('cada acerto na hora espaça mais, e um erro volta ao começo', () => {
    let card: Card = schedule(null, true, '2027-01-01');
    expect(card).toEqual([0, '2027-01-02']);
    const boxes: number[] = [];
    for (let i = 0; i < 8; i++) boxes.push((card = schedule(card, true, card[1]))[0]);
    expect(boxes).toEqual([1, 2, 3, 4, 5, 5, 5, 5]);
    expect(card[1]).toBe(addDays('2027-01-02', GAPS.slice(1).reduce((a, b) => a + b, 0) + 3 * 90));
    expect(schedule(card, false, '2027-05-01')).toEqual([0, '2027-05-02']);
  });
  it('acertar antes da hora não adianta o cartão', () => {
    expect(schedule([2, '2027-01-09'], true, '2027-01-05')).toEqual([2, '2027-01-09']);
  });
  it('mostra só o que venceu, do mais atrasado para o de hoje', () => {
    const vault = { 'card:a': [1, [0, '2027-01-05']], 'card:b': [1, [3, '2027-01-02']], 'card:c': [1, [0, '2027-01-06']], 'note:x': [1, 'oi'], 'card:d': [1, null] } as const;
    expect(dueCards(vault as never, '2027-01-05').map((c) => c.id)).toEqual(['b', 'a']);
  });
});

describe('plano de estudos', () => {
  const plan: Plan = { subjects: ['redes', 'banco'], days: [1, 3, 5], minutes: 60, until: '2027-03-31' };
  it('reparte todas as aulas nos dias escolhidos, na ordem e sem passar do tempo', () => {
    const s = buildPlan(plan, EMPTY, '2027-01-04');
    const items = s.days.flatMap((d) => d.items);
    expect(items).toHaveLength(OUTLINE.redes.length + OUTLINE.banco.length);
    expect(items.filter((x) => x.subject === 'redes').map((x) => x.lesson.id)).toEqual(OUTLINE.redes.map((l) => l.id));
    for (const d of s.days) {
      expect([1, 3, 5]).toContain(new Date(`${d.day}T12:00:00Z`).getUTCDay());
      const total = d.items.reduce((n, x) => n + x.lesson.minutes, 0);
      expect(d.items.length === 1 || total <= 60 - forReview(60)).toBe(true);
    }
    expect(s.end).toBe(s.days.at(-1)!.day);
  });
  it('diz quando não cabe e quantos minutos faltam por dia', () => {
    const s = buildPlan({ ...plan, until: '2027-01-15' }, EMPTY, '2027-01-04');
    expect(s.fits).toBe(false);
    expect(s.needed).toBeGreaterThan(60);
    expect(buildPlan({ ...plan, minutes: s.needed + 15, until: '2027-01-20' }, EMPTY, '2027-01-04').needed).toBeLessThan(s.needed);
  });
  it('aula feita sai do plano, e com tudo feito ele acaba', () => {
    const done = (ids: Array<[string, number]>) => ({ ...EMPTY, done: ids.map(([s, n]) => ({ kind: 'aula' as const, item: `${s}:${n}`, score: 5, at: '2026-12-01T12:00:00Z' })) });
    expect(buildPlan(plan, done([['redes', 1]]), '2027-01-04').days[0].items[0]).toMatchObject({ subject: 'redes', lesson: { id: 2 } });
    const all = done(plan.subjects.flatMap((s) => OUTLINE[s].map((l) => [s, l.id] as [string, number])));
    expect(buildPlan(plan, all, '2027-01-04')).toMatchObject({ days: [], end: null, fits: true, lessons: 0 });
  });
  it('recusa plano estragado', () => {
    expect(isPlan(plan)).toBe(true);
    for (const bad of [null, {}, { ...plan, subjects: [] }, { ...plan, subjects: ['nada'] }, { ...plan, days: [] }, { ...plan, minutes: 1 }, { ...plan, until: 'amanhã' }]) expect(isPlan(bad)).toBe(false);
  });
});

describe('os três cursos', () => {
  it('toda matéria pertence a algum curso, e a grade tem os períodos certos', () => {
    expect(new Set(DEGREE_IDS.flatMap((id) => subjectsOf(id)))).toEqual(new Set(SUBJECTS.map((s) => s.id)));
    expect(DEGREE_IDS.map((id) => DEGREES[id].periods.length)).toEqual([9, 8, 5]);
    for (const id of DEGREE_IDS) {
      expect(new Set(DEGREES[id].enade).size).toBe(DEGREES[id].enade.length);
      for (const s of subjectsOf(id)) expect(periodOf(id, s)).toBeGreaterThan(0);
    }
    expect(subjectsOf(null)).toHaveLength(SUBJECTS.length);
  });
});

describe('busca', () => {
  it('acha sem acento e em maiúsculas, com o título na frente', () => {
    expect(Object.keys(INDEX).sort()).toEqual(SUBJECTS.map((s) => s.id).sort());
    for (const s of SUBJECTS) expect(INDEX[s.id]).toHaveLength(OUTLINE[s.id].length);
    expect(search(INDEX, 'NORMALIZACAO')[0].subject).toBe('banco');
    expect(search(INDEX, 'pagerank')[0]).toMatchObject({ subject: 'algebra' });
    expect(search(INDEX, 'docker').length).toBeGreaterThan(0);
    for (const [text, subject] of [['juros compostos', 'financas'], ['ponteiros', 'linguagens'], ['chave estrangeira', 'banco'], ['derivada', 'calculo'], ['Dijkstra', 'grafos']]) expect(search(INDEX, text).slice(0, 6).map((h) => h.subject), text).toContain(subject);
    for (const empty of ['', 'a', 'xyzabc']) expect(search(INDEX, empty)).toEqual([]);
  });
});
