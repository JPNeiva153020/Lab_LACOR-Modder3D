import { buildCity } from './cityScene.js';
import { buildFactory } from './factoryScene.js';
import { buildFarm } from './farmScene.js';
import { buildHospital } from './hospitalScene.js';
import { buildHouse, type House } from './houseScene.js';
import type { SceneId } from './places.js';

/** O desenho em 3D de cada cenário. */
export const BUILD_SCENE: Record<SceneId, () => House> = { casa: buildHouse, fazenda: buildFarm, hospital: buildHospital, cidade: buildCity, fabrica: buildFactory };
