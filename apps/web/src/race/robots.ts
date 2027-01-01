import type { LegoRobotDoc } from '@lacor/schema';
import { defaultLego } from '../lego/config.js';
import { useLegoGarage } from '../lego/useLegoGarage.js';
import { useProjectStore } from '../project/useProjectStore.js';
import { useLegoStore } from '../store/useLegoStore.js';

export const OPEN_ROBOT = 'aberto';

/** Para correr sem ter montado nada ainda. */
export const HOUSE: LegoRobotDoc[] = [
  { id: 'casa-spike', name: 'SPIKE de treino', lego: defaultLego('spike') },
  { id: 'casa-ev3', name: 'EV3 de treino', lego: defaultLego('ev3') },
];

/** O robô do projeto aberto, se ele tem um. */
export function openRobot(): LegoRobotDoc | null {
  const { currentId, currentName } = useProjectStore.getState();
  const { config, touched } = useLegoStore.getState();
  return currentId && touched ? { id: OPEN_ROBOT, name: currentName.trim().slice(0, 60) || 'Meu robô', lego: config } : null;
}

export function robotById(id: string): LegoRobotDoc {
  const found = id === OPEN_ROBOT ? openRobot() : (useLegoGarage.getState().robots.find((r) => r.id === id) ?? HOUSE.find((r) => r.id === id));
  if (!found) throw new Error('Escolha um robô.');
  return found;
}
