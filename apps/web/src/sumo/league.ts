import type { CupScore, League } from '@lacor/schema';
import { dice, shuffled, type Standing } from './cup.js';

export const ALL_MAX = 8;

export interface LeagueMatch {
  id: number;
  round: number;
  /** null: ainda depende de outra luta. */
  a: number | null;
  b: number | null;
}

const order = (l: Pick<League, 'seed' | 'entrants'>) => shuffled(l.entrants.map((_, i) => i), dice(l.seed));

/** Todos contra todos: em cada rodada ninguém luta duas vezes. */
function roundRobin(l: League): LeagueMatch[] {
  const ring: (number | null)[] = order(l);
  if (ring.length % 2) ring.push(null);
  const out: LeagueMatch[] = [];
  for (let round = 0; round < ring.length - 1; round++) {
    for (let i = 0; i < ring.length / 2; i++) {
      const [a, b] = [ring[i], ring[ring.length - 1 - i]];
      if (a !== null && b !== null) out.push({ id: out.length, round, a, b });
    }
    ring.splice(1, 0, ring.pop()!);
  }
  return out;
}

/** Mata-mata. Sobrando vaga, alguns passam direto na primeira rodada, nunca dois na mesma chave. */
function knockout(l: League): LeagueMatch[] {
  const names = order(l);
  let size = 2;
  while (size < names.length) size *= 2;
  const half = size / 2;
  const free = size - names.length;
  let left: (number | null)[] = [];
  const out: LeagueMatch[] = [];
  let next = 0;
  // Espalha quem passa direto pelas chaves
  const byes = new Set(Array.from({ length: free }, (_, i) => Math.floor((i * half) / free)));
  for (let i = 0; i < half; i++) {
    if (byes.has(i)) left.push(names[next++]);
    else {
      const id = out.length;
      out.push({ id, round: 0, a: names[next++], b: names[next++] });
      left.push(winnerOf(l, out[id]));
    }
  }
  for (let round = 1; left.length > 1; round++) {
    const up: (number | null)[] = [];
    for (let i = 0; i < left.length; i += 2) {
      const m = { id: out.length, round, a: left[i], b: left[i + 1] };
      out.push(m);
      up.push(winnerOf(l, m));
    }
    left = up;
  }
  return out;
}

function winnerOf(l: League, m: LeagueMatch): number | null {
  const s = l.scores[m.id];
  return !s || m.a === null || m.b === null ? null : s.winner === 'b' ? m.b : m.a;
}

export const leagueMatches = (l: League): LeagueMatch[] => (l.kind === 'all' ? roundRobin(l) : knockout(l));

export const nextMatch = (l: League): LeagueMatch | null => leagueMatches(l).find((m) => !l.scores[m.id] && m.a !== null && m.b !== null) ?? null;

export function leagueTable(l: League): Standing[] {
  const rows = l.entrants.map((_, who): Standing => ({ who, points: 0, fights: 0, wins: 0, balance: 0, won: 0 }));
  for (const m of leagueMatches(l)) {
    const s = l.scores[m.id];
    if (!s || m.a === null || m.b === null) continue;
    for (const [who, won, lost, side] of [[m.a, s.a, s.b, 'a'], [m.b, s.b, s.a, 'b']] as const) {
      const row = rows[who];
      row.fights += 1;
      row.won += won;
      row.balance += won - lost;
      row.points += s.winner === side ? 3 : s.winner === 'draw' ? 1 : 0;
      row.wins += Number(s.winner === side);
    }
  }
  return rows.sort((x, y) => y.points - x.points || y.balance - x.balance || y.won - x.won || x.who - y.who);
}

/** Quem venceu o torneio. Empatados em tudo na tabela dividem o título. */
export function leagueChampions(l: League): number[] | null {
  const all = leagueMatches(l);
  if (all.some((m) => !l.scores[m.id])) return null;
  if (l.kind === 'knockout') return [winnerOf(l, all.at(-1)!)!];
  const table = leagueTable(l);
  return table.filter((r) => r.points === table[0].points && r.balance === table[0].balance && r.won === table[0].won).map((r) => r.who);
}

export function withLeagueScore(l: League, id: number, score: CupScore, lighter: 'a' | 'b'): League {
  if (l.scores[id]) return l;
  const scores = Array.from({ length: Math.max(l.scores.length, id + 1) }, (_, i) => l.scores[i] ?? null);
  // No mata-mata alguém tem de passar: vale quem ganhou mais rodadas e, igual, o robô mais leve
  const winner = l.kind === 'knockout' && score.winner === 'draw' ? (score.a === score.b ? lighter : score.a > score.b ? 'a' : 'b') : score.winner;
  scores[id] = { ...score, winner };
  return { ...l, scores };
}

const KNOCKOUT = ['Final', 'Semifinal', 'Quartas de final', 'Oitavas de final'];
export function roundName(l: League, round: number): string {
  if (l.kind === 'all') return `${round + 1}ª rodada`;
  const last = Math.max(...leagueMatches(l).map((m) => m.round));
  return KNOCKOUT[last - round];
}
