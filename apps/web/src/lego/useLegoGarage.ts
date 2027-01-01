import { LegoRobotSchema, type LegoRobotDoc } from '@lacor/schema';
import { createGarage } from '../project/garage.js';

/** Robôs EV3 e SPIKE guardados fora dos projetos. */
export const useLegoGarage = createGarage<LegoRobotDoc>('lacor_lego_robots', (raw) => LegoRobotSchema.safeParse(raw).data);
