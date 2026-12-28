import { describe, expect, it } from 'vitest';
import { COUNTS, RAW, draw, question, rng, topicsOf } from '../apps/web/src/estudos/bank/index.js';
import { FACTS } from '../apps/web/src/estudos/bank/facts.js';
import { GENERATORS } from '../apps/web/src/estudos/bank/generators.js';
import { SUBJECTS, SUBJECT } from '../apps/web/src/estudos/bank/subjects.js';

const all = SUBJECTS.map((s) => s.id);
const L = ['python', 'javascript', 'c', 'java', 'sql'] as const;

describe('banco de questões', () => {
  it('cada matéria tem os três níveis, e toda questão tem 4 alternativas diferentes', () => {
    for (const s of all) {
      expect(RAW[s].length, s).toBeGreaterThanOrEqual(12);
      for (const level of [1, 2, 3]) expect(RAW[s].filter((q) => q[0] === level).length, `${s} ${level}`).toBeGreaterThanOrEqual(3);
      for (const [, topic, ask, options, why] of RAW[s]) {
        expect(new Set(options).size, ask).toBe(4);
        expect(topic && ask && why, ask).toBeTruthy();
      }
      expect(FACTS[s].yes.length).toBeGreaterThanOrEqual(6);
      expect(FACTS[s].no.length).toBeGreaterThanOrEqual(5);
    }
    const asks = all.flatMap((s) => RAW[s].map((q) => q[2]));
    expect(new Set(asks).size).toBe(asks.length);
    expect(COUNTS.fixed).toBe(asks.length);
    console.log(COUNTS);
  });

  it('a certa não se entrega por ser sempre a mais comprida', () => {
    const longest = all.flatMap((s) => RAW[s]).filter(([, , , o]) => o.slice(1).every((x) => x.length < o[0].length)).length;
    expect(longest / COUNTS.fixed).toBeLessThan(0.5);
  });

  it.each(GENERATORS.map((g) => [g.id, g] as const))('gerador %s: 300 sorteios sem alternativa repetida nem número quebrado', (_id, g) => {
    const texts = new Set<string>();
    for (const lang of g.langs ?? (['python'] as const))
      for (let seed = 0; seed < 300; seed++) {
        const m = g.make(rng(seed * 7919 + 13), lang);
        const at = `${g.id} ${seed} ${lang}: ${JSON.stringify(m)}`;
        expect(m.options, at).toHaveLength(4);
        expect(new Set(m.options).size, at).toBe(4);
        expect([m.ask, ...m.options, m.why, m.code?.text].join(' '), at).not.toMatch(/undefined(?!'|"|,|\s)|Infinity|\d\.\d{5}/);
        if (g.langs) expect(m.code?.text.length, at).toBeGreaterThan(10);
        texts.add(m.ask + (m.code?.text ?? '') + m.options[0]);
      }
    expect(texts.size).toBeGreaterThanOrEqual(5);
  });

  it('o id refaz a mesma questão, e a posição da certa varia', () => {
    const list = draw({ subjects: all, levels: [1, 2, 3], langs: [...L] }, 200, 5);
    expect(list).toHaveLength(200);
    expect(new Set(list.map((q) => q.subject)).size).toBe(all.length);
    const at = [0, 0, 0, 0];
    for (const q of list) {
      expect(question(q.id)).toEqual(q);
      at[q.right]++;
    }
    for (const n of at) expect(n).toBeGreaterThan(25);
    expect(draw({ subjects: all, levels: [1, 2, 3], langs: [...L] }, 200, 5)).toEqual(list);
    expect(question('q:nada:1')).toBeNull();
    expect(question('g:nada:c:1')).toBeNull();
    expect(question('v:nada:1')).toBeNull();
    expect(question('')).toBeNull();
  });

  it('respeita matéria, nível, linguagem e assunto', () => {
    for (const s of all)
      for (const level of [1, 2, 3] as const) {
        const list = draw({ subjects: [s], levels: [level], langs: ['java'] }, 10, 9);
        expect(list.length, `${s} ${level}`).toBeGreaterThanOrEqual(3);
        for (const q of list) {
          expect([q.subject, q.level]).toEqual([s, level]);
          if (q.code && q.id.startsWith('g')) expect(['java', 'sql']).toContain(q.code.lang);
        }
      }
    for (const topic of topicsOf('redes')) for (const q of draw({ subjects: ['redes'], levels: [1, 2, 3], langs: [...L], topic }, 5, 1)) expect(q.topic).toBe(topic);
  });

  it('afirmações: a alternativa certa bate com as falsas explicadas', () => {
    for (let i = 0; i < 400; i++) {
      const q = question(`v:${all[i % all.length]}:${(i * 97).toString(36)}`)!;
      const right = q.options[q.right];
      for (const n of ['I', 'II', 'III']) {
        const said = new RegExp(`(^|[ ,])${n}(,| e|$)`).test(right);
        expect(said, `${q.ask} ${right} ${q.why}`).toBe(!new RegExp(`(^| )${n} é falsa`).test(q.why));
      }
    }
  });

  it('os pré-requisitos vêm de anos iguais ou anteriores', () => {
    for (const s of SUBJECTS) for (const n of s.needs) expect(SUBJECT[n].year, `${s.id} ← ${n}`).toBeLessThanOrEqual(s.year);
  });
});
