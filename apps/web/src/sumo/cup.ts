import { sumoProblems, type SumoBuild } from '@lacor/physics-arena';
import type { Cup, CupScore, Trophy } from '@lacor/schema';
import { HOUSE_ROBOTS, LEVELS, type SumoLevel, type SumoRobot } from './robots.js';

/** Campeonato: oito grupos de quatro, os dois melhores de cada um vão ao mata-mata. */
export const CUP_SIZE = 32;
export const CUP_ROUNDS = ['Grupos, 1ª rodada', 'Grupos, 2ª rodada', 'Grupos, 3ª rodada', 'Oitavas de final', 'Quartas de final', 'Semifinal', 'Final'] as const;
export const GROUP_ROUNDS = 3;
const GROUPS = CUP_SIZE / 4;
/** Quem luta com quem dentro do grupo, em cada rodada. */
const PAIRS = [
  [[0, 1], [2, 3]],
  [[0, 2], [3, 1]],
  [[0, 3], [1, 2]],
] as const;

/** Números dos competidores; o 0 é a pessoa. */
export type CupMatch = readonly [a: number, b: number];

/** Sorteio repetível: a mesma semente dá o mesmo campeonato. */
export function dice(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffled<T>(list: readonly T[], roll: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(roll() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const NAMES = [
  'Carcará', 'Trovão', 'Mandacaru', 'Faísca', 'Jacaré', 'Rolo', 'Ventania', 'Cangaceiro', 'Pancada', 'Tatu-Bola', 'Vulcão', 'Marreta',
  'Onça', 'Parafuso', 'Sucuri', 'Guará', 'Bigorna', 'Zangão', 'Tornado', 'Caranguejo', 'Jatobá', 'Curisco', 'Pé de Vento', 'Escorpião',
  'Rapadura', 'Tição', 'Gavião', 'Blindado', 'Capivara', 'Raio-X', 'Maré', 'Boitatá', 'Encouraçado', 'Teimoso', 'Cascavel', 'Quebra-Mar',
];
/** Quantos dos 31 adversários são de cada nível. */
const FIELD: Record<SumoLevel, Record<SumoLevel, number>> = {
  facil: { facil: 23, medio: 8, dificil: 0 },
  medio: { facil: 7, medio: 17, dificil: 7 },
  dificil: { facil: 0, medio: 10, dificil: 21 },
};

/** Cada equipe ajusta a mesma receita do seu jeito. */
function tweak(base: SumoRobot, roll: () => number): Pick<SumoRobot, 'build' | 'strategy'> {
  const near = (v: number, by: number) => Math.round((v + (roll() * 2 - 1) * by) * 10) / 10;
  const build: SumoBuild = { ...base.build, ballastG: Math.max(0, Math.round(near(base.build.ballastG, 15))), bladeDeg: Math.max(15, near(base.build.bladeDeg, 2)) };
  const strategy = {
    ...base.strategy,
    searchPct: Math.round(Math.max(30, Math.min(100, near(base.strategy.searchPct, 6)))),
    escapeMs: Math.round(Math.max(100, near(base.strategy.escapeMs, 25))),
  };
  while (sumoProblems(build).length > 0 && build.ballastG > 0) build.ballastG = Math.max(0, build.ballastG - 10);
  return { build, strategy };
}

/** Os 31 adversários. O número do competidor é a posição na lista mais um. */
export function cupRivals(cup: Pick<Cup, 'seed' | 'level'>): SumoRobot[] {
  const roll = dice(cup.seed);
  const names = shuffled(NAMES, roll);
  return LEVELS.flatMap((level) => {
    const bases = HOUSE_ROBOTS.filter((r) => r.level === level);
    return Array.from({ length: FIELD[cup.level][level] }, (_, i) => bases[i % bases.length]);
  }).map((base, i) => ({ id: `copa-${i + 1}`, name: names[i], code: base.code, ...tweak(base, roll) }));
}

export function newCup(robotId: string, level: SumoLevel, seed: number): Cup {
  return { v: 1, level, seed, robotId, rounds: [] };
}

/** Os oito grupos sorteados. */
export function cupGroups(cup: Pick<Cup, 'seed'>): number[][] {
  const order = shuffled(Array.from({ length: CUP_SIZE }, (_, i) => i), dice(cup.seed ^ 0x5bd1e995));
  return Array.from({ length: GROUPS }, (_, g) => order.slice(g * 4, g * 4 + 4));
}

export interface Standing {
  who: number;
  points: number;
  fights: number;
  wins: number;
  /** Rodadas ganhas menos perdidas. */
  balance: number;
  won: number;
}

/** Vitória vale 3 pontos e empate 1. Depois contam o saldo e as rodadas ganhas. */
export function standings(cup: Cup): Standing[][] {
  const groups = cupGroups(cup);
  const rows = new Map(groups.flat().map((who) => [who, { who, points: 0, fights: 0, wins: 0, balance: 0, won: 0 }]));
  for (let r = 0; r < GROUP_ROUNDS; r++) {
    cupMatches(cup, r)!.forEach(([a, b], i) => {
      const s = cup.rounds[r]?.[i];
      if (!s) return;
      for (const [who, won, lost, side] of [[a, s.a, s.b, 'a'], [b, s.b, s.a, 'b']] as const) {
        const row = rows.get(who)!;
        row.fights += 1;
        row.won += won;
        row.balance += won - lost;
        row.points += s.winner === side ? 3 : s.winner === 'draw' ? 1 : 0;
        row.wins += s.winner === side ? 1 : 0;
      }
    });
  }
  return groups.map((g) => g.map((who) => rows.get(who)!).sort((x, y) => y.points - x.points || y.balance - x.balance || y.won - x.won || g.indexOf(x.who) - g.indexOf(y.who)));
}

const groupMatches = (groups: number[][], round: number): CupMatch[] => groups.flatMap((g) => PAIRS[round].map(([a, b]): CupMatch => [g[a], g[b]]));
const complete = (cup: Cup, round: number) => (cup.rounds[round]?.length ?? 0) > 0 && cup.rounds[round].every(Boolean);

/** As lutas de uma rodada, ou null enquanto a anterior não terminou. A pessoa é sempre a primeira do par. */
export function cupMatches(cup: Cup, round: number): CupMatch[] | null {
  return drawRound(cup, round)?.map((m): CupMatch => (m[1] === 0 ? [0, m[0]] : m)) ?? null;
}

function drawRound(cup: Cup, round: number): CupMatch[] | null {
  if (round < GROUP_ROUNDS) return groupMatches(cupGroups(cup), round);
  if (round >= CUP_ROUNDS.length || !complete(cup, round - 1)) return null;
  if (round === GROUP_ROUNDS) {
    const t = standings(cup);
    const cross = (g: number, h: number): CupMatch => [t[g][0].who, t[h][1].who];
    // Quem saiu do mesmo grupo só se encontra na final
    return [cross(0, 1), cross(2, 3), cross(4, 5), cross(6, 7), cross(1, 0), cross(3, 2), cross(5, 4), cross(7, 6)];
  }
  const winners = cupWinners(cup, round - 1);
  return winners.flatMap((w, i): CupMatch[] => (i % 2 === 0 ? [[w, winners[i + 1]]] : []));
}

function cupWinners(cup: Cup, round: number): number[] {
  return cupMatches(cup, round)!.map(([a, b], i) => (cup.rounds[round][i]!.winner === 'b' ? b : a));
}

/** A rodada em andamento; CUP_ROUNDS.length quando o campeonato terminou. */
export function cupRound(cup: Cup): number {
  let r = 0;
  while (r < CUP_ROUNDS.length && complete(cup, r)) r += 1;
  return r;
}

export const cupChampion = (cup: Cup): number | null => (complete(cup, CUP_ROUNDS.length - 1) ? cupWinners(cup, CUP_ROUNDS.length - 1)[0] : null);

/** A luta da pessoa na rodada em andamento, ou null se ela já saiu. */
export function myMatch(cup: Cup): number | null {
  const i = cupMatches(cup, cupRound(cup))?.findIndex((m) => m.includes(0)) ?? -1;
  return i < 0 ? null : i;
}

export const matchSeed = (cup: Pick<Cup, 'seed'>, round: number, index: number) => (Math.imul(cup.seed ^ 0x9e3779b9, 31) + round * 977 + index * 13) >>> 1;

/** Guarda um resultado. No mata-mata alguém tem de passar: empate vai para o mais leve, como desempate do juiz. */
export function withScore(cup: Cup, round: number, index: number, score: CupScore, lighter: 'a' | 'b'): Cup {
  const matches = cupMatches(cup, round);
  if (!matches?.[index]) return cup;
  const rounds = [...cup.rounds];
  const row: (CupScore | null)[] = matches.map((_, i) => rounds[round]?.[i] ?? null);
  if (row[index]) return cup;
  row[index] = round >= GROUP_ROUNDS && score.winner === 'draw' ? { ...score, winner: score.a === score.b ? lighter : score.a > score.b ? 'a' : 'b' } : score;
  rounds[round] = row;
  return { ...cup, rounds };
}

/** O que fica no quadro de campanhas quando o campeonato termina. */
export function campaign(cup: Cup, robot: string, at: number): Trophy | null {
  const champion = cupChampion(cup);
  if (champion === null) return null;
  let [reached, wins, fights] = [0, 0, 0];
  cup.rounds.forEach((row, r) => {
    const i = cupMatches(cup, r)!.findIndex((m) => m[0] === 0);
    if (i < 0) return;
    reached = r;
    fights += 1;
    wins += Number(row[i]?.winner === 'a');
  });
  return { at, level: cup.level, robot: robot.slice(0, 120), reached: champion === 0 ? CUP_ROUNDS.length : reached, wins, fights };
}
