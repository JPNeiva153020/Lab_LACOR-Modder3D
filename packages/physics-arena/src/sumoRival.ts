export type SumoRivalId = 'box' | 'iniciante' | 'competidor';

export interface SumoRivalPreset {
  id: SumoRivalId;
  name: string;
  /** Velocidade em frente, em m/s. */
  speedMs: number;
  /** Velocidade de giro, em rad/s. */
  turnRadS: number;
  /** Alcance e meia abertura do sensor. */
  rangeM: number;
  coneRad: number;
  /** Vira para o lado em que viu o outro robô pela última vez. */
  remembers: boolean;
}

export const SUMO_RIVALS: Record<SumoRivalId, SumoRivalPreset> = {
  box: { id: 'box', name: 'Caixa parada', speedMs: 0, turnRadS: 0, rangeM: 0, coneRad: 0, remembers: false },
  iniciante: {
    id: 'iniciante',
    name: 'Robô iniciante',
    speedMs: 0.22,
    turnRadS: 1.8,
    rangeM: 0.35,
    coneRad: 0.25,
    remembers: false,
  },
  competidor: {
    id: 'competidor',
    name: 'Robô de competição',
    speedMs: 0.5,
    turnRadS: 4.5,
    rangeM: 0.8,
    coneRad: 0.4,
    remembers: true,
  },
};

export interface SumoPose {
  x: number;
  z: number;
  /** 0 olha para -Z; positivo gira para a esquerda. */
  yawRad: number;
}

/** Os sensores de borda ficam na frente do robô. */
const NOSE_M = 0.07;
const EDGE_M = 0.42;
const BACK_OFF_SEC = 0.35;

/** Decide para onde um robô de sumô anda: foge da borda, ataca o que vê ou gira procurando. */
export class SumoBrain {
  private backOffUntil = -1;
  private side = 1;

  constructor(private readonly preset: SumoRivalPreset) {}

  /** forward e turn vão de -1 a 1; turn positivo gira para a esquerda. */
  think(self: SumoPose, foe: { x: number; z: number }, nowSec: number): { forward: number; turn: number } {
    const [fx, fz] = [-Math.sin(self.yawRad), -Math.cos(self.yawRad)];
    if (Math.hypot(self.x + fx * NOSE_M, self.z + fz * NOSE_M) > EDGE_M && fx * self.x + fz * self.z > 0) {
      this.backOffUntil = nowSec + BACK_OFF_SEC;
    }
    if (nowSec < this.backOffUntil) return { forward: -1, turn: 0.4 * this.side };

    const [dx, dz] = [foe.x - self.x, foe.z - self.z];
    const ahead = dx * fx + dz * fz;
    const left = dx * fz - dz * fx;
    const angle = Math.atan2(left, ahead);
    const { rangeM, coneRad, remembers } = this.preset;
    if (Math.hypot(dx, dz) <= rangeM + NOSE_M && Math.abs(angle) <= coneRad) {
      if (remembers && Math.abs(angle) > 0.03) this.side = Math.sign(angle);
      return { forward: 1, turn: Math.max(-1, Math.min(1, angle * 2)) };
    }
    return { forward: 0, turn: this.side };
  }
}
