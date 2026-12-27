import type { DuelDriver } from '@lacor/physics-arena';

/** Quem comanda o robô: o programa dele ou uma pessoa. */
export type SumoControl = 'program' | 'wasd' | 'arrows' | 'pad0' | 'pad1';

export const CONTROL_TEXT: Record<SumoControl, { name: string; hint: string }> = {
  program: { name: 'Programa', hint: 'O robô luta sozinho' },
  wasd: { name: 'Teclas W A S D', hint: 'W frente, S ré, A e D viram' },
  arrows: { name: 'Setas do teclado', hint: 'Cima, baixo e lados' },
  pad0: { name: 'Controle de videogame 1', hint: 'Alavanca esquerda; aperte um botão para ele aparecer' },
  pad1: { name: 'Controle de videogame 2', hint: 'Alavanca esquerda; aperte um botão para ele aparecer' },
};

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
  driver: DuelDriver;
}

export function humanInput(control: Exclude<SumoControl, 'program'>): HumanInput {
  const held = new Set<Move>();
  const pad = control === 'pad0' ? 0 : control === 'pad1' ? 1 : null;
  const axis = (v: number | undefined) => (v !== undefined && Math.abs(v) > 0.12 ? v : 0);
  return {
    held,
    driver: () => {
      let forward = Number(held.has('up')) - Number(held.has('down'));
      let turn = Number(held.has('right')) - Number(held.has('left'));
      const stick = pad === null ? null : navigator.getGamepads?.()[pad];
      if (stick) {
        forward = -axis(stick.axes[1]) || forward;
        turn = axis(stick.axes[0]) || turn;
      }
      return mixWheels(forward, turn);
    },
  };
}
