import type { DuelDriver, DuelSide } from '@lacor/physics-arena';
import { phoneStick, type Stick } from './phone.js';

/** Quem comanda o robô: o programa dele ou uma pessoa. */
export type SumoControl = 'program' | 'touch' | 'phone' | 'wasd' | 'arrows' | 'pad0' | 'pad1';

export const CONTROL_TEXT: Record<SumoControl, { name: string; hint: string }> = {
  program: { name: 'Programa', hint: 'O robô luta sozinho' },
  touch: { name: 'Alavanca na tela', hint: 'Para jogar neste celular ou tablet: encoste o dedo e arraste' },
  phone: { name: 'Celular como controle', hint: 'O celular vira o controle, e a luta fica nesta tela' },
  wasd: { name: 'Teclas W A S D', hint: 'W frente, S ré, A e D viram' },
  arrows: { name: 'Setas do teclado', hint: 'Cima, baixo e lados' },
  pad0: { name: 'Controle de videogame 1', hint: 'Alavanca esquerda; aperte um botão para ele aparecer' },
  pad1: { name: 'Controle de videogame 2', hint: 'Alavanca esquerda; aperte um botão para ele aparecer' },
};

/** Duas pessoas não dividem as mesmas teclas. Celular e alavanca são um para cada lado. */
export const shareable = (control: SumoControl) => control === 'program' || control === 'phone' || control === 'touch';

export type Move = 'up' | 'down' | 'left' | 'right';
export const KEYS: Record<'wasd' | 'arrows', Record<string, Move>> = {
  wasd: { KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' },
  arrows: { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' },
};

/** Frente e giro, de -1 a 1, viram a potência de cada roda. Parado, gira no lugar. */
export function mixWheels(forward: number, turn: number): { left: number; right: number } {
  const t = turn * (Math.abs(forward) > 0.1 ? 0.5 : 0.65);
  const top = Math.max(1, Math.abs(forward) + Math.abs(t));
  return { left: (forward + t) / top, right: (forward - t) / top };
}

export interface HumanInput {
  held: Set<Move>;
  /** Alavanca na tela. */
  stick: Stick;
  driver: DuelDriver;
}

export function humanInput(control: Exclude<SumoControl, 'program'>, side: DuelSide): HumanInput {
  const held = new Set<Move>();
  const own: Stick = { forward: 0, turn: 0 };
  const pad = control === 'pad0' ? 0 : control === 'pad1' ? 1 : null;
  const axis = (v: number | undefined) => (v !== undefined && Math.abs(v) > 0.12 ? v : 0);
  return {
    held,
    stick: own,
    driver: () => {
      let forward = Number(held.has('up')) - Number(held.has('down'));
      let turn = Number(held.has('right')) - Number(held.has('left'));
      const stick = pad === null ? null : navigator.getGamepads?.()[pad];
      if (stick) {
        forward = -axis(stick.axes[1]) || forward;
        turn = axis(stick.axes[0]) || turn;
      }
      const drag = control === 'phone' ? phoneStick(side) : own;
      forward = drag.forward || forward;
      turn = drag.turn || turn;
      return mixWheels(forward, turn);
    },
  };
}
