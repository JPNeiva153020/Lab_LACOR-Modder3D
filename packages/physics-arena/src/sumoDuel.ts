import RAPIER from '@dimforge/rapier3d-compat';
import { SUMO_DOHYO_HEIGHT_M, SUMO_DOHYO_RADIUS_M, initRapier } from './arenaWorld.js';
import { MINI_SUMO_MM, firmContact, miniSumoCollider } from './sumoBody.js';
import { computeBatteryVoltage, computeMotorOutput } from './electromechanics.js';
import {
  BATTERY_PRESETS,
  FLOOR_MATERIALS,
  MOTOR_PRESETS,
  type BatteryPresetId,
  type MotorPresetId,
} from './types.js';

/**
 * Luta entre os robôs de duas pessoas. Cada navegador roda a luta inteira e os resultados precisam
 * bater, então aqui só entram contas exatas em qualquer máquina: nada de Math.sin, atan2 ou hypot.
 */
export type DuelSide = 'a' | 'b';
export type DuelWinner = DuelSide | 'draw';

export interface DuelBody {
  motorId: MotorPresetId;
  batteryId: BatteryPresetId;
  massGrams: number;
}
export interface DuelSensors {
  /** Barra de 5 sensores: 1 no preto, 0 na borda branca. */
  line: number[];
  distanceCm: number;
}
/** Potência de cada roda, de -1 a 1. */
export type DuelDriver = (sensors: DuelSensors, dtSec: number) => { left: number; right: number };

export interface DuelPose {
  pos: [number, number, number];
  quat: [number, number, number, number];
  /** Giro das rodas, em rad/s. */
  wheels: [number, number];
}

/** Categoria mini-sumô. */
export const DUEL_MAX_GRAMS = 500;
export const DUEL_MIN_GRAMS = 100;
export const DUEL_ROUNDS = 3;
export const DUEL_ROUND_SEC = 20;
/** No fim do tempo vence quem está mais perto do centro, se a diferença passar disto. */
const DECISION_M = 0.02;

const DT = 1 / 60;
/** Passos curtos: com um só por quadro, um empurrão longo faz um robô afundar no outro. */
const SUB = 6;
const SUB_DT = DT / SUB;
const EDGE_M = [0.434, 0.468] as const;
const TRACK_WIDTH_M = 0.118;
const START_M = 0.2;
/** Na altura do meio do casco, senão o eco passa por cima do outro robô. */
const SONAR = { nose: 0.051, height: 0.005, rangeM: 2 };
/** cos e sen de 0, ±0,1 e ±0,2 rad. */
const SONAR_RAYS = [
  [1, 0],
  [0.995004, 0.099833],
  [0.995004, -0.099833],
  [0.980067, 0.198669],
  [0.980067, -0.198669],
] as const;
/** Sensores de linha: distância à frente do centro e entre vizinhos. */
const BAR = { ahead: 0.046, pitch: 0.014 };

interface V {
  x: number;
  y: number;
  z: number;
}
const length = (x: number, z: number) => Math.sqrt(x * x + z * z);
const clamp = (v: number, max: number) => Math.max(-max, Math.min(max, v));
/** Em um passo o motor não passa da velocidade que ele mesmo pede; sem isto o robô treme no lugar. */
const upTo = (push: number, needed: number) => (push * needed > 0 && Math.abs(push) > Math.abs(needed) ? needed : push);
const dot = (a: V, b: V) => a.x * b.x + a.y * b.y + a.z * b.z;
const turn = (v: V, q: RAPIER.Rotation): V => {
  const tx = 2 * (q.y * v.z - q.z * v.y);
  const ty = 2 * (q.z * v.x - q.x * v.z);
  const tz = 2 * (q.x * v.y - q.y * v.x);
  return {
    x: v.x + q.w * tx + (q.y * tz - q.z * ty),
    y: v.y + q.w * ty + (q.z * tx - q.x * tz),
    z: v.z + q.w * tz + (q.x * ty - q.y * tx),
  };
};

/** Sorteio repetível a partir da semente da sala: os dois computadores caem na mesma largada. */
function startSpin(seed: number, round: number, side: DuelSide): { y: number; w: number } {
  let n = (Math.imul(seed ^ (round * 7919 + (side === 'b' ? 104729 : 0)), 1103515245) + 12345) >>> 0;
  const next = () => {
    n = (Math.imul(n ^ (n >>> 15), 2246822519) + 3266489917) >>> 0;
    return n / 4294967296 - 0.5;
  };
  const [y, w] = [next(), next()];
  const size = length(y, w);
  return size < 1e-3 ? { y: 0, w: 1 } : { y: y / size, w: w / size };
}

interface Fighter {
  body: RAPIER.RigidBody;
  spec: DuelBody;
  driver: DuelDriver;
  wheels: [number, number];
}

export class SumoDuel {
  private world: RAPIER.World;
  private fighters: Record<DuelSide, Fighter>;
  private steps = 0;
  winner: DuelWinner | null = null;

  private constructor(specs: Record<DuelSide, DuelBody>, drivers: Record<DuelSide, DuelDriver>, seed: number, round: number) {
    const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    world.timestep = SUB_DT;
    firmContact(world, SUB_DT);
    this.world = world;
    world.createCollider(RAPIER.ColliderDesc.cuboid(1.4, 0.02, 1.4).setTranslation(0, -0.02, 0).setFriction(0.5));
    world.createCollider(
      RAPIER.ColliderDesc.cylinder(SUMO_DOHYO_HEIGHT_M / 2, SUMO_DOHYO_RADIUS_M)
        .setTranslation(0, SUMO_DOHYO_HEIGHT_M / 2, 0)
        .setFriction(0.05),
    );
    const place = (side: DuelSide): Fighter => {
      // Cada um larga virado para um lado sorteado: robôs iguais espelhados só empatariam.
      const sign = side === 'a' ? 1 : -1;
      const { y, w } = startSpin(seed, round, side);
      const body = world.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic()
          .setTranslation(0, SUMO_DOHYO_HEIGHT_M + MINI_SUMO_MM.height / 2000 + 0.001, START_M * sign)
          .setRotation({ x: 0, y, z: 0, w })
          .setLinearDamping(0.35)
          .setAngularDamping(3.8)
          .setCcdEnabled(true),
      );
      const spec = specs[side];
      world.createCollider(
        miniSumoCollider()
          .setMass(Math.max(DUEL_MIN_GRAMS, Math.min(DUEL_MAX_GRAMS, spec.massGrams)) / 1000)
          .setFriction(0.02)
          .setRestitution(0.04),
        body,
      );
      return { body, spec, driver: drivers[side], wheels: [0, 0] };
    };
    this.fighters = { a: place('a'), b: place('b') };
  }

  static async create(
    specs: Record<DuelSide, DuelBody>,
    drivers: Record<DuelSide, DuelDriver>,
    seed: number,
    round: number,
  ): Promise<SumoDuel> {
    await initRapier();
    return new SumoDuel(specs, drivers, seed, round);
  }

  get elapsedSec(): number {
    return this.steps * DT;
  }

  private sense(side: DuelSide): DuelSensors {
    const { body } = this.fighters[side];
    const p = body.translation();
    const f = turn({ x: 0, y: 0, z: -1 }, body.rotation());
    const flat = Math.max(1e-6, length(f.x, f.z));
    const [fx, fz] = [f.x / flat, f.z / flat];
    const line = [-2, -1, 0, 1, 2].map((i) => {
      // A direita de quem olha para (fx, fz) é (-fz, fx)
      const r = length(p.x + fx * BAR.ahead - fz * BAR.pitch * i, p.z + fz * BAR.ahead + fx * BAR.pitch * i);
      return r >= EDGE_M[0] && r <= EDGE_M[1] ? 0 : 1;
    });
    let nearest = SONAR.rangeM;
    const nose = { x: p.x + fx * SONAR.nose, y: p.y + SONAR.height, z: p.z + fz * SONAR.nose };
    for (const [cos, sin] of SONAR_RAYS) {
      const ray = new RAPIER.Ray(nose, { x: fx * cos - fz * sin, y: 0, z: fz * cos + fx * sin });
      const hit = this.world.castRay(ray, SONAR.rangeM, true, undefined, undefined, undefined, body);
      if (hit) nearest = Math.min(nearest, hit.timeOfImpact);
    }
    return { line, distanceCm: Math.max(2, Math.round(nearest * 100)) };
  }

  private drive(side: DuelSide, power: { left: number; right: number }): void {
    const fighter = this.fighters[side];
    const { body, spec } = fighter;
    const q = body.rotation();
    const up = turn({ x: 0, y: 1, z: 0 }, q);
    if (up.y <= 0.4) return;
    const fwd = turn({ x: 0, y: 0, z: -1 }, q);
    const right = turn({ x: 1, y: 0, z: 0 }, q);
    const motor = MOTOR_PRESETS[spec.motorId];
    const battery = BATTERY_PRESETS[spec.batteryId];
    const mu = FLOOR_MATERIALS.competition_gloss.frictionMu;
    const mass = body.mass();
    const normal = Math.max(0.1, mass * 9.81 * up.y);
    const vel = body.linvel();
    const speed = dot(vel, fwd);
    const yaw = dot(body.angvel(), up);
    const radius = motor.wheelRadiusMm / 1000;
    const omega: [number, number] = [
      (speed - (yaw * TRACK_WIDTH_M) / 2) / radius,
      (speed + (yaw * TRACK_WIDTH_M) / 2) / radius,
    ];
    fighter.wheels = omega;
    const at = (volts: number) =>
      [clamp(power.left, 1), clamp(power.right, 1)].map((p, i) => computeMotorOutput(motor, p, omega[i], volts, normal / 2, mu));
    const first = at(battery.nominalVoltageV);
    const { voltageV } = computeBatteryVoltage(battery, first[0].currentA + first[1].currentA);
    const [l, r] = at(voltageV);
    const free = ((motor.freeRpm * 2 * Math.PI) / 60) * Math.max(0.2, voltageV / motor.nominalVoltageV) * radius;
    const [pl, pr] = [clamp(power.left, 1), clamp(power.right, 1)];
    const push = upTo((l.driveForceN + r.driveForceN) * SUB_DT, (((pl + pr) / 2) * free - speed) * mass);
    const hold = clamp(-dot(vel, right) * mass * 18, mu * normal) * SUB_DT;
    body.applyImpulse(
      { x: fwd.x * push + right.x * hold, y: fwd.y * push + right.y * hold, z: fwd.z * push + right.z * hold },
      true,
    );
    const spin = upTo(
      (r.driveForceN - l.driveForceN) * (TRACK_WIDTH_M / 2) * 1.45 * SUB_DT,
      (((pr - pl) * free) / TRACK_WIDTH_M - yaw) * body.principalInertia().y,
    );
    body.applyTorqueImpulse({ x: up.x * spin, y: up.y * spin, z: up.z * spin }, true);
  }

  step(): void {
    if (this.winner) return;
    // Os dois leem o mesmo instante antes de qualquer um andar.
    const powers = (['a', 'b'] as const).map((side) => this.fighters[side].driver(this.sense(side), DT));
    for (let i = 0; i < SUB; i++) {
      this.drive('a', powers[0]);
      this.drive('b', powers[1]);
      this.world.step();
    }
    this.steps += 1;
    const at = (side: DuelSide) => {
      const p = this.fighters[side].body.translation();
      const fromCenter = length(p.x, p.z);
      return { fromCenter, out: fromCenter > SUMO_DOHYO_RADIUS_M || p.y < SUMO_DOHYO_HEIGHT_M };
    };
    const [placeA, placeB] = [at('a'), at('b')];
    const [a, b] = [placeA.out, placeB.out];
    if (a || b) this.winner = a && b ? 'draw' : a ? 'b' : 'a';
    else if (this.steps >= DUEL_ROUND_SEC / DT) {
      const lead = placeB.fromCenter - placeA.fromCenter;
      this.winner = lead > DECISION_M ? 'a' : lead < -DECISION_M ? 'b' : 'draw';
    }
  }

  pose(side: DuelSide): DuelPose {
    const { body, wheels } = this.fighters[side];
    const p = body.translation();
    const q = body.rotation();
    return { pos: [p.x * 1000, p.y * 1000, p.z * 1000], quat: [q.x, q.y, q.z, q.w], wheels };
  }

  dispose(): void {
    this.world.free();
  }
}

/** Placar das rodadas: quem ganhou mais; iguais, empate. */
export function duelScore(rounds: DuelWinner[]): { a: number; b: number; winner: DuelWinner } {
  const a = rounds.filter((r) => r === 'a').length;
  const b = rounds.filter((r) => r === 'b').length;
  return { a, b, winner: a === b ? 'draw' : a > b ? 'a' : 'b' };
}
