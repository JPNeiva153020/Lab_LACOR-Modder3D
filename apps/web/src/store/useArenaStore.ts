import { create } from 'zustand';
import {
  DEFAULT_ARENA_CONFIG,
  sanitizeArenaConfig,
  serializeArenaConfig,
  type ArenaTelemetry,
  type RobotArenaConfig,
} from '@lacor/physics-arena';
import { addLap, trackKeyOf, withCodeVersion, type LapHistory } from '../sim/lapHistory.js';
import type { LapRecord } from '../sim/trackLog.js';
import { registerStudio } from '../project/studioRegistry.js';

/** O que o código do aluno já conseguiu na pista desde que o projeto abriu. */
export interface TrackProgress {
  leftLine: boolean;
  laps: number;
  bestLapSec: number | null;
}

const NO_PROGRESS: TrackProgress = { leftLine: false, laps: 0, bestLapSec: null };

interface ArenaState extends LapHistory {
  recordLap: (lap: LapRecord, code: string) => void;
  /** Apaga as voltas da pista atual. */
  clearLaps: () => void;
  /** Guarda o código atual antes de trocar por outro, para nada se perder. */
  keepCode: (code: string) => void;
  progress: TrackProgress;
  recordProgress: (t: ArenaTelemetry) => void;
  resetProgress: () => void;
  config: RobotArenaConfig;
  setConfig: (update: (prev: RobotArenaConfig) => RobotArenaConfig) => void;
}

export const useArenaStore = create<ArenaState>((set) => ({
  laps: [],
  codeVersions: [],
  recordLap: (lap, code) => set((s) => addLap(s, lap, trackKeyOf(s.config), code, new Date().toISOString())),
  clearLaps: () =>
    set((s) => {
      const laps = s.laps.filter((l) => l.track !== trackKeyOf(s.config));
      const used = new Set(laps.map((l) => l.version));
      return { laps, codeVersions: s.codeVersions.filter((v) => used.has(v.number)) };
    }),
  keepCode: (code) => set((s) => ({ codeVersions: withCodeVersion(s, code, new Date().toISOString()).history.codeVersions })),
  progress: NO_PROGRESS,
  resetProgress: () => set({ progress: NO_PROGRESS }),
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
    const { config, laps, codeVersions } = useArenaStore.getState();
    return { activeArenaId: config.scenario, config: serializeArenaConfig(config), laps, codeVersions };
  },
  apply: ({ config, laps, codeVersions }) =>
    useArenaStore.setState({
      config: sanitizeArenaConfig(config),
      progress: NO_PROGRESS,
      // Projetos salvos antes da Onda 5E não têm voltas
      laps: laps ?? [],
      codeVersions: codeVersions ?? [],
    }),
  subscribe: (onChange) => {
    useArenaStore.subscribe((s, prev) => {
      if (s.config !== prev.config || s.laps !== prev.laps || s.codeVersions !== prev.codeVersions) onChange();
    });
  },
});
