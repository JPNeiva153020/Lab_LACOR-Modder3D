import { describe, expect, it } from 'vitest';
import { CATALOG_COMPONENTS } from '@lacor/catalog';
import { compileArduinoSubsetToAvr, pythonToArduino } from '@lacor/sim-kernel';
import { ALL_CHALLENGES, SCENES } from '../apps/web/src/challenges/scenes.js';
import { STUDY_MODULES, findModule } from '../apps/web/src/learn/modules.js';
import { lessonOf, PROJECT_LESSONS } from '../apps/web/src/learn/projectLessons.js';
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

  it('são cem projetos em cada cenário, e cada um tem a sua aula', () => {
    for (const { name, challenges } of Object.values(SCENES)) expect(challenges, name).toHaveLength(100);
    expect(ALL_CHALLENGES).toHaveLength(500);
    expect(new Set(ALL_CHALLENGES.map((c) => c.id)).size).toBe(500);
    expect(new Set(ALL_CHALLENGES.map((c) => c.title)).size).toBe(500);
    for (const { name, challenges } of Object.values(SCENES)) for (const level of ['inicial', 'medio', 'dificil']) expect(challenges.filter((c) => c.level === level).length, `${name}: ${level}`).toBeGreaterThanOrEqual(30);
    const ids = ALL_CHALLENGES.map((c) => c.id);
    for (const id of Object.keys(PROJECT_LESSONS)) expect(ids).toContain(id);
    const lessons = ALL_CHALLENGES.map((c) => {
      const lesson = lessonOf(c);
      expect(lesson, c.id).toBeDefined();
      return lesson!;
    });
    for (const { idea, text, real, tryIt } of lessons) {
      expect(idea.length).toBeGreaterThan(5);
      for (const part of [text, real, tryIt]) expect(part.length, idea).toBeGreaterThan(20);
    }
    const ideas = lessons.map((x) => x.idea);
    expect(ideas.filter((x, i) => ideas.indexOf(x) !== i)).toEqual([]);
  });

  it('a prática e os projetos de cenário apontam para coisas que existem', () => {
    const ids = [...ALL_CHALLENGES, ...PROJECT_TEMPLATES, ...MISSIONS].map((x) => x.id);
    for (const m of STUDY_MODULES) for (const id of m.practice) expect(ids, m.id).toContain(id);
    for (const c of ALL_CHALLENGES) expect(findModule(c.study), c.id).toBeDefined();
    for (const m of STUDY_MODULES) for (const l of m.links) expect(l.url).toMatch(/^https:\/\//);
  });
});
