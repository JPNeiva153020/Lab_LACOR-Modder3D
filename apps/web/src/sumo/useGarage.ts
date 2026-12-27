import { create } from 'zustand';
import { SumoRobotSchema } from '@lacor/schema';
import type { SumoRobot } from './robots.js';

const KEY = 'lacor_sumo_robots';
export const GARAGE_MAX = 24;

/** Um robô estragado não leva os outros junto. */
function read(): SumoRobot[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(raw) ? raw.flatMap((r) => SumoRobotSchema.safeParse(r).data ?? []).slice(0, GARAGE_MAX) : [];
  } catch {
    return [];
  }
}

interface Garage {
  robots: SumoRobot[];
  /** Falso quando o navegador não deixou guardar. */
  saved: boolean;
  put: (robot: SumoRobot) => void;
  remove: (id: string) => void;
}

export const useGarage = create<Garage>((set, get) => {
  const save = (robots: SumoRobot[]) => {
    let saved = true;
    try {
      localStorage.setItem(KEY, JSON.stringify(robots));
    } catch {
      saved = false;
    }
    set({ robots, saved });
  };
  return {
    robots: read(),
    saved: true,
    put: (robot) => {
      const { robots } = get();
      save(robots.some((r) => r.id === robot.id) ? robots.map((r) => (r.id === robot.id ? robot : r)) : [robot, ...robots].slice(0, GARAGE_MAX));
    },
    remove: (id) => save(get().robots.filter((r) => r.id !== id)),
  };
});
