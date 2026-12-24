import { create } from 'zustand';
import {
  DEFAULT_ARENA_CONFIG,
  sanitizeArenaConfig,
  serializeArenaConfig,
  type ArenaTelemetry,
  type RobotArenaConfig,
} from '@lacor/physics-arena';
import { registerStudio } from '../project/studioRegistry.js';

/** O que o código do aluno já conseguiu na pista desde que o projeto abriu. */
export interface TrackProgress {
  leftLine: boolean;
  laps: number;
  bestLapSec: number | null;
}

const NO_PROGRESS: TrackProgress = { leftLine: false, laps: 0, bestLapSec: null };

interface ArenaState {
  progress: TrackProgress;
  recordProgress: (t: ArenaTelemetry) => void;
  config: RobotArenaConfig;
  setConfig: (update: (prev: RobotArenaConfig) => RobotArenaConfig) => void;
}

export const useArenaStore = create<ArenaState>((set) => ({
  progress: NO_PROGRESS,
  recordProgress: (t) =>
    set(({ progress }) => {
      const next: TrackProgress = {
        leftLine: progress.leftLine || !t.onLine,
        laps: Math.max(progress.laps, t.lapCount),
        bestLapSec:
          t.bestLapSec === null ? progress.bestLapSec : Math.min(progress.bestLapSec ?? Infinity, t.bestLapSec),
      };
      const same = (Object.keys(next) as Array<keyof TrackProgress>).every((k) => next[k] === progress[k]);
      return same ? {} : { progress: next };
    }),
  config: DEFAULT_ARENA_CONFIG,
  setConfig: (update) => set((s) => ({ config: update(s.config) })),
}));

registerStudio('arena', {
  capture: () => {
    const { config } = useArenaStore.getState();
    return { activeArenaId: config.scenario, config: serializeArenaConfig(config) };
  },
  apply: (section) => useArenaStore.setState({ config: sanitizeArenaConfig(section.config), progress: NO_PROGRESS }),
  subscribe: (onChange) => {
    useArenaStore.subscribe((s, prev) => {
      if (s.config !== prev.config) onChange();
    });
  },
});
