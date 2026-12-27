import { z } from 'zod';
import { CupScoreSchema } from './sumoCup.js';

export const LEAGUE_MIN = 3;
export const LEAGUE_MAX = 16;

/** Torneio entre pessoas no mesmo computador, guardado no navegador. */
export const LeagueSchema = z.object({
  v: z.literal(1),
  /** all: todos contra todos. knockout: quem perde sai. */
  kind: z.enum(['all', 'knockout']),
  seed: z.number().int().min(0),
  entrants: z
    .array(z.object({ name: z.string().min(1).max(40), robotId: z.string().min(1).max(80), robot: z.string().max(120) }))
    .min(LEAGUE_MIN)
    .max(LEAGUE_MAX),
  /** Resultado de cada luta, pelo número dela. */
  scores: z.array(CupScoreSchema.nullable()).max(64),
});
export type League = z.infer<typeof LeagueSchema>;

/** Campeonatos que a pessoa já terminou. */
export const TrophiesSchema = z
  .array(
    z.object({
      at: z.number(),
      level: z.enum(['facil', 'medio', 'dificil']),
      robot: z.string().max(120),
      /** Última rodada que ela lutou; 7 quando foi campeã. */
      reached: z.number().int().min(0).max(7),
      wins: z.number().int().min(0),
      fights: z.number().int().min(0),
    }),
  )
  .max(50);
export type Trophy = z.infer<typeof TrophiesSchema>[number];
