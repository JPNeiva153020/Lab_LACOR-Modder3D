import { z } from 'zod';

/** Placar de uma luta do campeonato de sumô. */
export const CupScoreSchema = z.object({ a: z.number().int().min(0).max(3), b: z.number().int().min(0).max(3), winner: z.enum(['a', 'b', 'draw']) });
export type CupScore = z.infer<typeof CupScoreSchema>;
/** Campeonato guardado no navegador da pessoa. */
export const CupSchema = z.object({
  v: z.literal(1),
  level: z.enum(['facil', 'medio', 'dificil']),
  seed: z.number().int().min(0),
  /** O robô da pessoa. Pode ser ajustado na oficina entre uma luta e outra. */
  robotId: z.string().min(1).max(80),
  /** Resultado de cada luta, por rodada. null: ainda não aconteceu. */
  rounds: z.array(z.array(CupScoreSchema.nullable()).max(16)).max(7),
});
export type Cup = z.infer<typeof CupSchema>;
