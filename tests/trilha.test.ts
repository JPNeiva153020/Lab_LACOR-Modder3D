import { describe, expect, it } from 'vitest';
import { nextStep, placeName, type Place, type Step } from '../apps/web/src/project/trail.js';

const home = (area: 'start' | 'learn' | 'scenarios', lesson: string | null = null): Place => ({ at: 'home', area, lesson });
const steps = (...places: Place[]): Step[] => places.map((place) => ({ place, scroll: 0 }));

describe('trilha do voltar', () => {
  it('um lugar novo é um passo, e o mesmo lugar não conta duas vezes', () => {
    expect(nextStep(steps(home('start')), 0, home('start'))).toBeNull();
    const next = nextStep(steps(home('start')), 0, home('learn'))!;
    expect([next.at, next.steps.length, next.back]).toEqual([1, 2, false]);
  });
  it('fechar uma tela, caindo na anterior, conta como voltar', () => {
    const list = steps(home('start'), home('scenarios'), { at: 'duel' });
    expect(nextStep(list, 2, home('scenarios'))).toMatchObject({ at: 1, back: true });
  });
  it('andar depois de voltar apaga o que vinha adiante', () => {
    const list = steps(home('start'), home('scenarios'), { at: 'duel' });
    const next = nextStep(list, 1, home('learn', 'digital'))!;
    expect(next.steps.map((s) => placeName(s.place))).toEqual(['Início', 'Projetos reais', 'Aula']);
  });
});
