import { describe, expect, it } from 'vitest';
import { CATALOG_COMPONENTS } from '@lacor/catalog';
import { compileArduinoSubsetToAvr, pythonToArduino } from '@lacor/sim-kernel';
import { ALL_CHALLENGES, SCENES } from '../apps/web/src/challenges/scenes.js';
import { STUDY_MODULES, findModule } from '../apps/web/src/learn/modules.js';
import { PROJECT_LESSONS } from '../apps/web/src/learn/projectLessons.js';
import { PART_GUIDE } from '../apps/web/src/learn/partGuide.js';
import { MISSIONS } from '../apps/web/src/project/missions.js';
import { PROJECT_TEMPLATES } from '../apps/web/src/project/templates.js';

describe('área de aprender', () => {
  it('explica todas as peças do catálogo, e só elas', () => {
    expect(Object.keys(PART_GUIDE).sort()).toEqual(CATALOG_COMPONENTS.map((c) => c.id).sort());
    for (const [id, [module]] of Object.entries(PART_GUIDE)) expect(findModule(module), id).toBeDefined();
  });

  it('todo exemplo de código roda na placa, nas duas linguagens', () => {
    for (const m of STUDY_MODULES)
      for (const { title, code } of m.lessons) {
        if (!code) continue;
        const cpp = compileArduinoSubsetToAvr(code.cpp);
        expect(cpp.ok ? '' : cpp.error, `${title} em C++`).toBe('');
        const made = pythonToArduino(code.python!);
        expect(made.ok ? '' : made.error, `${title} em Python`).toBe('');
        if (!made.ok) continue;
        const python = compileArduinoSubsetToAvr(made.code);
        expect(python.ok ? '' : python.error, `${title} traduzido`).toBe('');
      }
  });

  it('cada quiz tem cinco perguntas com resposta certa em lugares variados', () => {
    for (const m of STUDY_MODULES) {
      expect(m.quiz.length, m.id).toBe(5);
      for (const q of m.quiz) {
        expect(q.options[q.right], q.ask).toBeDefined();
        expect(new Set(q.options).size, q.ask).toBe(q.options.length);
      }
      expect(new Set(m.quiz.map((q) => q.right)).size, m.id).toBeGreaterThan(1);
    }
  });

  it('são cem projetos na casa e seis em cada cenário novo, e cada um tem a sua aula', () => {
    expect(SCENES.casa.challenges).toHaveLength(100);
    expect(ALL_CHALLENGES).toHaveLength(124);
    expect(new Set(ALL_CHALLENGES.map((c) => c.id)).size).toBe(124);
    expect(new Set(ALL_CHALLENGES.map((c) => c.title)).size).toBe(124);
    for (const level of ['inicial', 'medio', 'dificil']) expect(ALL_CHALLENGES.filter((c) => c.level === level).length, level).toBeGreaterThan(30);
    expect(Object.keys(PROJECT_LESSONS).sort()).toEqual(ALL_CHALLENGES.map((c) => c.id).sort());
    const lessons = Object.values(PROJECT_LESSONS);
    for (const { idea, text, real, tryIt } of lessons) for (const part of [idea, text, real, tryIt]) expect(part.length, idea).toBeGreaterThan(12);
    expect(new Set(lessons.map((x) => x.idea)).size).toBe(124);
  });

  it('a prática e os projetos de cenário apontam para coisas que existem', () => {
    const ids = [...ALL_CHALLENGES, ...PROJECT_TEMPLATES, ...MISSIONS].map((x) => x.id);
    for (const m of STUDY_MODULES) for (const id of m.practice) expect(ids, m.id).toContain(id);
    for (const c of ALL_CHALLENGES) expect(findModule(c.study), c.id).toBeDefined();
    for (const m of STUDY_MODULES) for (const l of m.links) expect(l.url).toMatch(/^https:\/\//);
  });
});
