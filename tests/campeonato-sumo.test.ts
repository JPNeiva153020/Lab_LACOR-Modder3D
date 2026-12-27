import { describe, expect, it } from 'vitest';
import { CupSchema, type Cup } from '@lacor/schema';
import { sumoProblems } from '@lacor/physics-arena';
import { CUP_ROUNDS, CUP_SIZE, cupChampion, cupGroups, cupMatches, cupRivals, cupRound, matchSeed, myMatch, newCup, standings, withScore } from '../apps/web/src/sumo/cup.js';
import { LEVELS } from '../apps/web/src/sumo/robots.js';
import { packSumoRobot } from '../apps/web/src/sim/duelRobot.js';

/** Joga o campeonato inteiro; `wins` diz se o primeiro do par vence. */
function play(cup: Cup, wins: (a: number, b: number) => boolean): Cup {
  let c = cup;
  while (cupRound(c) < CUP_ROUNDS.length) {
    const r = cupRound(c);
    cupMatches(c, r)!.forEach(([a, b], i) => {
      c = withScore(c, r, i, wins(a, b) ? { a: 2, b: 0, winner: 'a' } : { a: 1, b: 2, winner: 'b' }, 'a');
    });
  }
  return c;
}

describe('campeonato de sumô', () => {
  it('sorteia 31 adversários que passam na inspeção, com nomes diferentes', () => {
    for (const level of LEVELS) {
      const rivals = cupRivals({ seed: 77, level });
      expect(rivals).toHaveLength(CUP_SIZE - 1);
      expect(new Set(rivals.map((r) => r.name)).size).toBe(CUP_SIZE - 1);
      for (const r of rivals) expect(sumoProblems(r.build), r.name).toEqual([]);
      expect(cupRivals({ seed: 77, level })).toEqual(rivals);
      expect(cupRivals({ seed: 78, level })).not.toEqual(rivals);
      expect(() => rivals.slice(0, 6).map(packSumoRobot)).not.toThrow();
    }
  });

  it('cada robô enfrenta os três do grupo, uma vez cada', () => {
    const cup = newCup('x', 'medio', 5);
    expect(cupGroups(cup).flat().sort((a, b) => a - b)).toEqual(Array.from({ length: CUP_SIZE }, (_, i) => i));
    const met = [0, 1, 2].flatMap((r) => cupMatches(cup, r)!.map(([a, b]) => [a, b].sort((x, y) => x - y).join()));
    expect(new Set(met).size).toBe(48);
    expect(cupMatches(cup, 3)).toBeNull();
  });

  it('vai dos grupos à final e o mais forte é campeão', () => {
    const end = play(newCup('x', 'facil', 123), (a, b) => a < b);
    expect(end.rounds.map((r) => r.length)).toEqual([16, 16, 16, 8, 4, 2, 1]);
    expect(cupChampion(end)).toBe(0);
    expect(cupMatches(end, CUP_ROUNDS.length)).toBeNull();
    expect(CupSchema.parse(JSON.parse(JSON.stringify(end)))).toEqual(end);
  });

  it('passam só os dois primeiros, e colegas de grupo não se reencontram nas oitavas', () => {
    const end = play(newCup('x', 'facil', 9), (a, b) => a > b);
    const through = standings(end).map((g) => g.slice(0, 2).map((s) => s.who));
    const eighths = cupMatches(end, 3)!;
    expect(eighths.flat().sort()).toEqual(through.flat().sort());
    for (const [a, b] of eighths) expect(through.some((g) => g.includes(a) && g.includes(b))).toBe(false);
    // O pior de todos é a pessoa: fica no grupo
    expect(eighths.flat()).not.toContain(0);
  });

  it('empate vale um ponto no grupo e vira desempate no mata-mata', () => {
    let cup = newCup('x', 'medio', 40);
    const tie = { a: 1, b: 1, winner: 'draw' } as const;
    cup = withScore(cup, 0, 0, tie, 'b');
    expect(cup.rounds[0][0]).toEqual(tie);
    expect(standings(cup)[0].slice(0, 2).map((s) => s.points)).toEqual([1, 1]);
    // Resultado já dado não muda
    expect(withScore(cup, 0, 0, { a: 2, b: 0, winner: 'a' }, 'a')).toBe(cup);
    while (cupRound(cup) < 3) cupMatches(cup, cupRound(cup))!.forEach((_, i) => (cup = withScore(cup, cupRound(cup), i, { a: 2, b: 1, winner: 'a' }, 'a')));
    expect(withScore(cup, 3, 0, tie, 'b').rounds[3][0]!.winner).toBe('b');
    expect(withScore(cup, 3, 0, { a: 1, b: 0, winner: 'draw' }, 'b').rounds[3][0]!.winner).toBe('a');
  });

  it('a pessoa tem uma luta por rodada enquanto está dentro', () => {
    const cup = newCup('x', 'medio', 3);
    expect(myMatch(cup)).not.toBeNull();
    const seeds = [0, 1, 2].flatMap((r) => cupMatches(cup, r)!.map((_, i) => matchSeed(cup, r, i)));
    expect(new Set(seeds).size).toBe(48);
    expect(seeds.every((s) => s >= 0 && Number.isInteger(s))).toBe(true);
  });
});
