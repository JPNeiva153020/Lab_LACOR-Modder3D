import RAPIER from '@dimforge/rapier3d-compat';
import type { RobotArenaConfig } from './types.js';

/**
 * Mini-sumô no tamanho do regulamento. O desenho e a física usam estas mesmas medidas:
 * se uma parte aparece na tela, ela encosta no outro robô em vez de atravessar.
 */
export const MINI_SUMO_MM = { width: 100, depth: 100, height: 38 } as const;

const EDGE_M = 0.003;

export const miniSumoCollider = (): RAPIER.ColliderDesc =>
  RAPIER.ColliderDesc.roundCuboid(
    MINI_SUMO_MM.width / 2000 - EDGE_M,
    MINI_SUMO_MM.height / 2000 - EDGE_M,
    MINI_SUMO_MM.depth / 2000 - EDGE_M,
    EDGE_M,
  );

/**
 * O motor de física vem ajustado para objetos de um metro. Em robôs de 10 cm ele deixa um afundar
 * mais de 1 cm no outro. Aqui o contato fica do tamanho do robô e tão firme quanto o passo permite.
 */
export function firmContact(world: RAPIER.World, stepSec: number): void {
  world.integrationParameters.lengthUnit = 0.1;
  world.integrationParameters.contact_natural_frequency = 0.5 / stepSec;
}

/** Um trecho do robô visto de cima, em mm a partir do centro. A frente é o Z negativo. */
export interface HullSlice {
  halfX: number;
  zFrom: number;
  zTo: number;
}

/** O robô da Arena se estreita na frente das rodas; os dois trechos se encontram aqui. */
export const HULL_SPLIT_MM = -8;

/** Contorno do robô padrão, para quando não há desenho de onde medir. */
export function defaultSumoHull({ showSumoBlade, showIrBar }: Pick<RobotArenaConfig, 'showSumoBlade' | 'showIrBar'>): HullSlice[] {
  const front = showSumoBlade ? -101 : showIrBar === false ? -80 : -83;
  return [
    { halfX: 67, zFrom: HULL_SPLIT_MM, zTo: 56 },
    { halfX: 48, zFrom: front, zTo: HULL_SPLIT_MM },
  ];
}

/** Só o contato segue o contorno; massa e giro ficam no corpo, como antes. */
export const hullColliders = (slices: HullSlice[], halfHeightM: number): RAPIER.ColliderDesc[] =>
  slices.map(({ halfX, zFrom, zTo }) =>
    RAPIER.ColliderDesc.roundCuboid(
      Math.max(0.005, halfX / 1000 - EDGE_M),
      halfHeightM - EDGE_M,
      Math.max(0.005, (zTo - zFrom) / 2000 - EDGE_M),
      EDGE_M,
    )
      .setTranslation(0, 0, (zFrom + zTo) / 2000)
      .setDensity(0)
      .setFriction(0.02)
      .setRestitution(0.04),
  );
