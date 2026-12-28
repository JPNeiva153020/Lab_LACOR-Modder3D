import { DUEL_ROUNDS, SumoDuel, duelScore, type DuelReason, type DuelWinner } from '@lacor/physics-arena';
import type { DuelRobot } from '@lacor/schema';
import { duelBody, duelDriver } from '../sim/duelRobot.js';

export interface MatchResult {
  won: number;
  lost: number;
  /** null: o tempo do treino acabou antes. */
  winner: DuelWinner | null;
  /** Como as rodadas perdidas terminaram. */
  losses: DuelReason[];
}

/** 40 segundos de luta somando as rodadas: dois robôs que só se seguram não prendem o treino. */
const MAX_STEPS = 2400;

/** Uma melhor de três sem desenhar. O robô testado é o lado a. */
export async function trainMatch(mine: DuelRobot, rival: DuelRobot, seed: number): Promise<MatchResult> {
  const rounds: DuelWinner[] = [];
  const losses: DuelReason[] = [];
  let attempt = 0;
  let steps = 0;
  for (;;) {
    const duel = await SumoDuel.create({ a: duelBody(mine), b: duelBody(rival) }, { a: duelDriver(mine), b: duelDriver(rival) }, seed, rounds.length, attempt);
    try {
      while (!duel.winner && !duel.restart && steps < MAX_STEPS) {
        duel.step();
        steps += 1;
      }
      if (!duel.winner) {
        if (steps >= MAX_STEPS) {
          const { a, b } = duelScore(rounds);
          return { won: a, lost: b, winner: null, losses };
        }
        attempt += 1;
        continue;
      }
      attempt = 0;
      rounds.push(duel.winner);
      if (duel.winner === 'b' && duel.reason) losses.push(duel.reason);
    } finally {
      duel.dispose();
    }
    const { a, b, winner } = duelScore(rounds);
    if (rounds.length >= DUEL_ROUNDS || Math.max(a, b) > DUEL_ROUNDS / 2) return { won: a, lost: b, winner, losses };
  }
}

/** O que mudar, a partir de como o robô perdeu. */
export function trainingTip(results: MatchResult[]): string | null {
  const losses = results.flatMap((r) => r.losses);
  if (losses.length === 0) return null;
  const alone = losses.filter((l) => l === 'alone').length;
  if (alone * 2 >= losses.length) return 'Seu robô sai sozinho do dojô. Diminua a potência na procura ou aumente a ré na borda.';
  if (losses.includes('pushed')) return 'Seu robô é empurrado para fora. Baixe a garra ou troque o formato, use pneu de silicone ou ponha mais lastro perto do eixo.';
  return 'O juiz decidiu contra você. Aumente a potência no ataque ou ligue "Mudar de lado quando travar".';
}
