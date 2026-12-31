import type { SceneId } from './places.js';
import type { Level } from './types.js';

/** O último cenário escolhido: a página inicial e a vitrine dos projetos abrem no mesmo. */
let last: SceneId | null = null;
let level: Level | null = null;
export const lastLevel = (): Level | null => level;
export const rememberLevel = (id: Level | null): void => {
  level = id;
};
export const lastScene = (): SceneId | null => last;
export const rememberScene = (id: SceneId): void => {
  last = id;
};
