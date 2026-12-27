import { describe, expect, it, vi } from 'vitest';
import { LeagueSchema, type League } from '@lacor/schema';
import { campaign, cupMatches, newCup, withScore, CUP_ROUNDS } from '../apps/web/src/sumo/cup.js';
import { leagueChampions, leagueMatches, leagueTable, nextMatch, roundName, withLeagueScore } from '../apps/web/src/sumo/league.js';
import { humanInput, shareable } from '../apps/web/src/sumo/controls.js';
import { newPhoneCode, phoneStick, phoneTopic, readNews, readPhoneLink, readStick } from '../apps/web/src/sumo/phone.js';

const league = (kind: League['kind'], n: number, seed = 5): League => ({
  v: 1,
  kind,
  seed,
  entrants: Array.from({ length: n }, (_, i) => ({ name: `P${i}`, robotId: 'casa-navalha', robot: 'Navalha' })),
  scores: [],
});
/** Sempre vence o de número menor. */
function play(l: League): League {
  for (let m = nextMatch(l); m; m = nextMatch(l)) l = withLeagueScore(l, m.id, m.a! < m.b! ? { a: 2, b: 0, winner: 'a' } : { a: 1, b: 2, winner: 'b' }, 'a');
  return l;
}

describe('torneio entre pessoas', () => {
  it.each([3, 4, 5, 6, 7, 8])('todos contra todos com %i: cada par luta uma vez e ninguém repete na rodada', (n) => {
    const matches = leagueMatches(league('all', n));
    expect(matches).toHaveLength((n * (n - 1)) / 2);
    expect(new Set(matches.map((m) => [m.a!, m.b!].sort((x, y) => x - y).join('-'))).size).toBe(matches.length);
    for (const r of new Set(matches.map((m) => m.round))) {
      const who = matches.filter((m) => m.round === r).flatMap((m) => [m.a, m.b]);
      expect(new Set(who).size).toBe(who.length);
    }
    const end = play(league('all', n));
    expect(leagueChampions(end)).toEqual([0]);
    expect(leagueTable(end).map((r) => r.who)).toEqual(Array.from({ length: n }, (_, i) => i));
  });

  it.each([3, 4, 5, 6, 7, 8, 9, 11, 13, 16])('mata-mata com %i: todos entram uma vez e sobra um campeão', (n) => {
    for (const seed of [1, 2, 3]) {
      const l = league('knockout', n, seed);
      const matches = leagueMatches(l);
      expect(matches).toHaveLength(n - 1);
      const placed = matches.flatMap((m) => [m.a, m.b]).filter((w) => w !== null);
      expect([...placed].sort((x, y) => x - y)).toEqual(Array.from({ length: n }, (_, i) => i));
      const end = play(l);
      expect(leagueChampions(end)).toEqual([0]);
      expect(LeagueSchema.safeParse(end).success).toBe(true);
      expect(roundName(end, leagueMatches(end).at(-1)!.round)).toBe('Final');
    }
  });

  it('no mata-mata o empate passa o mais leve; na tabela fica empate', () => {
    const draw = { a: 1, b: 1, winner: 'draw' as const };
    expect(withLeagueScore(league('knockout', 4), 0, draw, 'b').scores[0]?.winner).toBe('b');
    expect(withLeagueScore(league('all', 4), 0, draw, 'b').scores[0]?.winner).toBe('draw');
  });

  it('a campanha guarda até onde a pessoa chegou', () => {
    const run = (mine: 'a' | 'b') => {
      let cup = newCup('casa-navalha', 'medio', 9);
      for (let r = 0; r < CUP_ROUNDS.length; r++) {
        cupMatches(cup, r)!.forEach((m, i) => (cup = withScore(cup, r, i, { a: 2, b: 0, winner: m[0] === 0 ? mine : 'a' }, 'a')));
      }
      return campaign(cup, 'Navalha', 1);
    };
    expect(run('a')).toMatchObject({ reached: 7, wins: 7, fights: 7 });
    expect(run('b')).toMatchObject({ reached: 2, wins: 0, fights: 3 });
    expect(campaign(newCup('x', 'facil', 1), 'x', 1)).toBeNull();
  });
});

describe('celular como controle', () => {
  it('o código é sorteado e só o endereço certo abre o controle', () => {
    const codes = new Set(Array.from({ length: 200 }, newPhoneCode));
    expect(codes.size).toBe(200);
    const [code] = codes;
    expect(readPhoneLink(`#controle=${code}-b`)).toEqual({ code, side: 'b' });
    for (const bad of ['', '#controle=', `#controle=${code}`, `#controle=${code}-c`, `#controle=${code}-a/x`, '#controle=abc-a']) expect(readPhoneLink(bad)).toBeNull();
    expect(phoneTopic(code)).toContain(code);
  });

  it('mensagem estranha é ignorada, e a alavanca não passa do limite', () => {
    for (const bad of [null, 'x', {}, { side: 'c', f: 0, t: 0 }, { side: 'a', f: NaN, t: 0 }, { side: 'a', f: '1', t: 0 }]) expect(readStick(bad)).toBeNull();
    expect(readStick({ side: 'a', f: 99, t: -99 })).toEqual({ side: 'a', forward: 1, turn: -1 });
    expect(readNews({ names: { a: 'x' } })).toBeNull();
    expect(readNews({ names: { a: 'x', b: 'y' }, a: 1, b: 0, text: 't'.repeat(999), last: '<b>' })).toMatchObject({ last: null, text: 't'.repeat(160) });
  });

  it('sem celular ligado o robô fica parado; a alavanca na tela move as rodas', () => {
    expect(phoneStick('a')).toEqual({ forward: 0, turn: 0 });
    vi.stubGlobal('navigator', {});
    const stop = humanInput('phone', 'a').driver as unknown as () => object;
    expect(stop()).toEqual({ left: 0, right: 0 });
    const human = humanInput('touch', 'b');
    Object.assign(human.stick, { forward: 1, turn: 0 });
    expect((human.driver as unknown as () => object)()).toEqual({ left: 1, right: 1 });
    vi.unstubAllGlobals();
    expect(shareable('phone') && shareable('program') && !shareable('wasd')).toBe(true);
  });
});
