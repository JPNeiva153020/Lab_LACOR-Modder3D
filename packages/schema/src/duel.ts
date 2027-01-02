import { z } from 'zod';

const pin = z.string().regex(/^[AD]\d{1,2}$/).nullable();
const channel = z.object({ forward: pin, reverse: pin, enable: pin.optional(), mode: z.enum(['dir', 'back']).optional() });
const pinNumber = z.number().int().min(0).max(19);
const between = (min: number, max: number) => z.number().min(min).max(max);

const spot = z.object({ x: between(-50, 50), z: between(-50, 50) });
const eye = spot.extend({ turn: z.number().int().min(0).max(23) }).optional();

/** As peças de um mini-sumô. Os limites são os mesmos da oficina. */
export const SumoBuildSchema = z.object({
  chassis: z.enum(['aluminio', 'aco', 'acrilico', 'carbono', 'impresso']),
  widthMm: between(70, 100),
  lengthMm: between(70, 100),
  motor: z.enum(['hp30', 'hp50', 'hp75', 'hp100', 'hp150', 'hp210', 'comum100', 'tt']),
  motorCount: z.union([z.literal(2), z.literal(4)]),
  battery: z.enum(['lipo_2s', 'lipo_2s_mini', 'nimh_5x', 'aaa_4x']),
  wheelMm: between(22, 40),
  tire: z.enum(['plastico', 'borracha', 'espuma', 'poliuretano', 'silicone']),
  axleMm: between(-10, 30),
  blade: z.enum(['aco', 'estilete', 'aluminio', 'impressa', 'nenhuma']),
  /** Formato da garra. */
  front: z
    .enum([
      'reta', 'chanfrada', 'diagonal', 'quilha', 'proa', 'boca', 'concha', 'garra', 'cacamba', 'dupla', 'tripla',
      'garfo', 'tridente', 'pente', 'articulada', 'mola', 'degrau', 'escudo', 'parachoque', 'rolete', 'bracos', 'bandeiras',
    ])
    .nullable()
    .optional(),
  bladeDeg: between(15, 60),
  bladeGapMm: between(0, 3),
  rearBlade: z.boolean(),
  skirts: z.boolean(),
  ballastG: between(0, 350),
  ballastMm: between(-35, 35),
  eyes: z.object({ front: z.boolean(), diagonal: z.boolean(), side: z.boolean(), rear: z.boolean() }),
  eyeRangeCm: between(10, 80),
  edges: z.union([z.literal(2), z.literal(4)]),
  /** Peças postas à mão, em milímetros a partir do centro. */
  mounts: z
    .object({
      motors: z.boolean(),
      battery: spot.nullable(),
      board: spot.nullable(),
      driver: spot.nullable(),
      weights: z.array(spot.extend({ grams: between(10, 150) })).max(4),
      eyes: z.object({ frontL: eye, frontR: eye, diagL: eye, diagR: eye, sideL: eye, sideR: eye, rear: eye }).partial(),
    })
    .nullable()
    .optional(),
  look: z
    .object({ shell: z.enum(['aberto', 'capota', 'grade', 'aleta']), color: z.string().regex(/^#[0-9a-f]{6}$/) })
    .nullable()
    .optional(),
});

/**
 * O robô que um lado manda ao outro para um duelo: as peças e o programa compilado. O código, o
 * circuito e o projeto não saem do computador de quem fez. Vem da internet, por isso é conferido.
 */
export const DuelRobotSchema = z.object({
  /** Muda quando a física muda: uma aba antiga chegaria a outro resultado. */
  v: z.literal(3),
  name: z.string().min(1).max(120),
  /** Os 32 kB de memória do Uno em base64. */
  flash: z.string().max(43_692).regex(/^[A-Za-z0-9+/]+={0,2}$/),
  build: SumoBuildSchema,
  /** Só para robô que veio de um projeto: os fios da bancada e o peso calculado lá. */
  project: z
    .object({
      motors: z.object({ left: channel, right: channel }),
      line: z.array(pin).length(5),
      sonars: z.array(z.object({ trig: pinNumber, echo: pinNumber })).max(4),
      massGrams: between(100, 500),
    })
    .nullable(),
});
export type DuelRobot = z.infer<typeof DuelRobotSchema>;

/** Robô guardado na oficina, neste navegador. */
export const SumoRobotSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(60),
  build: SumoBuildSchema,
  strategy: z.object({
    opening: z.enum(['charge', 'curve', 'turn', 'dodge']),
    search: z.enum(['spin', 'patrol', 'wait', 'sweep']),
    attack: z.enum(['direct', 'smooth', 'pulse']),
    unstick: z.boolean(),
    attackPct: z.number().min(20).max(100),
    searchPct: z.number().min(20).max(100),
    escapeMs: z.number().min(60).max(800),
  }),
  code: z.string().max(40_000).nullable(),
});
