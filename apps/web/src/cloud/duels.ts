import type { DuelSide, DuelWinner } from '@lacor/physics-arena';
import type { DuelRobot } from '@lacor/schema';
import { cloud } from './useCloudStore.js';

export interface DuelState {
  code: string;
  side: DuelSide;
  names: Record<DuelSide, string | null>;
  /** Número da luta; 0 enquanto falta alguém. */
  bout: number;
  seed: number;
  /** Só vem quando a luta é nova para quem pergunta. */
  robots: Record<DuelSide, unknown> | null;
  waiting: Record<DuelSide, boolean>;
  results: Record<DuelSide, DuelWinner | null>;
  wins: Record<DuelSide, number>;
}
export interface JoinDuel {
  kind: 'joined' | 'none' | 'own' | 'full' | 'blocked';
  id?: string;
}

const call = async <T>(name: string, args: Record<string, unknown>) => (await cloud()).call<T>(name, args);

export const duels = {
  open: (robot: DuelRobot) => call<string>('open_duel', { p_robot: robot }),
  join: (code: string, robot: DuelRobot) => call<JoinDuel>('join_duel', { p_code: code, p_robot: robot }),
  send: (id: string, robot: DuelRobot) => call<null>('send_duel_robot', { p_id: id, p_robot: robot }),
  state: (id: string, bout: number) => call<DuelState>('duel_state', { p_id: id, p_bout: bout }),
  report: (id: string, bout: number, result: DuelWinner) =>
    call<null>('report_duel', { p_id: id, p_bout: bout, p_result: result }),
  leave: (id: string) => call<null>('leave_duel', { p_id: id }),
};
