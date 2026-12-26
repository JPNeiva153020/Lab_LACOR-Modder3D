import { z } from 'zod';

const pin = z.string().regex(/^[AD]\d{1,2}$/).nullable();
const channel = z.object({ forward: pin, reverse: pin });
const pinNumber = z.number().int().min(0).max(19);

/**
 * O robô que um lado manda ao outro para um duelo. Só o programa compilado: o código, o circuito e
 * o projeto não saem do computador de quem fez. Vem da internet, por isso é conferido antes de rodar.
 */
export const DuelRobotSchema = z.object({
  v: z.literal(1),
  name: z.string().min(1).max(120),
  /** Os 32 kB de memória do Uno em base64. */
  flash: z.string().max(43_692).regex(/^[A-Za-z0-9+/]+={0,2}$/),
  motors: z.object({ left: channel, right: channel }),
  line: z.array(pin).length(5),
  sonars: z.array(z.object({ trig: pinNumber, echo: pinNumber })).max(4),
  motorId: z.enum(['n20_600rpm', 'n20_200rpm', 'tt_140rpm']),
  batteryId: z.enum(['lipo_2s', 'aa_4x', 'lipo_3s']),
  massGrams: z.number().min(100).max(500),
});
export type DuelRobot = z.infer<typeof DuelRobotSchema>;
