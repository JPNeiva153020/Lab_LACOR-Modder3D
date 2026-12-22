import { create } from 'zustand';
import {
  DEFAULT_ARENA_CONFIG,
  sanitizeArenaConfig,
  serializeArenaConfig,
  type RobotArenaConfig,
} from '@lacor/physics-arena';
import { registerStudio } from '../project/studioRegistry.js';

interface ArenaState {
  config: RobotArenaConfig;
  setConfig: (update: (prev: RobotArenaConfig) => RobotArenaConfig) => void;
}

export const useArenaStore = create<ArenaState>((set) => ({
  config: DEFAULT_ARENA_CONFIG,
  setConfig: (update) => set((s) => ({ config: update(s.config) })),
}));

registerStudio('arena', {
  capture: () => {
    const { config } = useArenaStore.getState();
    return { activeArenaId: config.scenario, config: serializeArenaConfig(config) };
  },
  apply: (section) => useArenaStore.setState({ config: sanitizeArenaConfig(section.config) }),
  subscribe: (onChange) => {
    useArenaStore.subscribe((s, prev) => {
      if (s.config !== prev.config) onChange();
    });
  },
});
