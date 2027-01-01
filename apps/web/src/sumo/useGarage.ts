import { SumoRobotSchema } from '@lacor/schema';
import { createGarage } from '../project/garage.js';
import type { SumoRobot } from './robots.js';

export { GARAGE_MAX } from '../project/garage.js';
/** Robôs da oficina de sumô. */
export const useGarage = createGarage<SumoRobot>('lacor_sumo_robots', (raw) => SumoRobotSchema.safeParse(raw).data);
