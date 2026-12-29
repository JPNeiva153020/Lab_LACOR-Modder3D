import type { SceneId } from './places.js';

/** O último cenário escolhido: a página inicial e a vitrine dos projetos abrem no mesmo. */
let last: SceneId | null = null;
export const lastScene = (): SceneId | null => last;
export const rememberScene = (id: SceneId): void => {
  last = id;
};
