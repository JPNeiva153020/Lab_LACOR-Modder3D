import { turnDirection } from './sumoMounts.js';
import RAPIER from '@dimforge/rapier3d-compat';
import { initRapier } from './arenaWorld.js';
import { firmContact } from './sumoBody.js';
import { ARM_MM, FLAG_MM, FRONT_OPEN_AT_SEC, FRONT_OPEN_SEC, GAP_HEIGHT_MM, frontBackMm, frontDepthMm, sumoFront, sumoFrontId, type SumoFront } from './sumoFronts.js';
import { SUMO_BATTERIES, SUMO_MOTORS, sumoSpec, type SumoBuild, type SumoEyeId, type SumoSpec } from './sumoBuild.js';

/**
 * Luta de mini-sumô. Cada navegador roda a luta inteira e os resultados precisam bater, então aqui
 * só entram contas exatas em qualquer máquina: nada de Math.sin, atan2, pow ou hypot.
 */
export type DuelSide = 'a' | 'b';
export type DuelWinner = DuelSide | 'draw';

export interface DuelBody {
  build: SumoBuild;
  /** Peso do robô que veio de um projeto; sem ele vale a soma das peças. */
  massGrams?: number;
}
export interface DuelSensors {
  /** Barra de 5 sensores na frente: 1 no preto, 0 na borda branca. */
  line: number[];
  distanceCm: number;
  /** Cantos: frente esquerda, frente direita, trás esquerda, trás direita. 0 na borda branca. */
  edges: [number, number, number, number];
  /** Quem vê o adversário. Só os sensores que o robô tem. */
  eyes: DuelEyes;
  /** Ruído de um pino solto, de 0 a 1: serve para o programa sortear. */
  noise: number;
}
export type DuelEye = 'frontL' | 'frontR' | 'diagL' | 'diagR' | 'sideL' | 'sideR' | 'rear';
export type DuelEyes = Record<DuelEye, boolean>;
/** Potência de cada roda, de -1 a 1. */
export type DuelDriver = (sensors: DuelSensors, dtSec: number) => { left: number; right: number };

export interface DuelPose {
  pos: [number, number, number];
  quat: [number, number, number, number];
  /** Giro das rodas, em rad/s. */
  wheels: [number, number];
  /** De 0 a 1: braços e bandeiras abertos. */
  open: number;
}
/** O que o robô está passando agora, para o painel da luta. */
export interface DuelTelemetry {
  speedMs: number;
  pushN: number;
  gripN: number;
  slipping: boolean;
  volts: number;
  amps: number;
  /** De 0 a 1: quanto o adversário entrou por baixo, e por qual lado. */
  lifted: number;
  liftedFrom: DuelFace;
  touching: boolean;
  eyes: DuelEyes;
  edges: DuelSensors['edges'];
}
export type DuelFace = 'front' | 'left' | 'right' | 'rear';
export type DuelReason = 'pushed' | 'alone' | 'both' | 'judge' | 'even';

/** Dojô do mini-sumô: 77 cm, com 2,5 cm de altura e de borda branca. */
export const DUEL_RADIUS_M = 0.385;
export const DUEL_HEIGHT_M = 0.025;
export const DUEL_BORDER_M = 0.025;
export const DUEL_ROUNDS = 3;
export const DUEL_ROUND_SEC = 60;
/** Travados por este tempo, o juiz separa e recomeça; na terceira vez, decide. */
export const DUEL_STUCK_SEC = 4;
export const DUEL_RESTARTS = 2;
const STUCK_M = 0.02;
/** Sem ninguém empurrar o outro por este tempo, a rodada também recomeça. */
export const DUEL_IDLE_SEC = 8;
const PROGRESS_M = 0.02;
/** Na decisão do juiz vence quem empurrou mais, se a diferença passar disto. */
const DECISION_M = 0.03;

const DT = 1 / 60;
/** Passos curtos: com um só por quadro, um empurrão longo faz um robô afundar no outro. */
const SUB = 6;
const SUB_DT = DT / SUB;
const G = 9.81;
const EDGE_ROUND_M = 0.003;
const BODY_HEIGHT_M = 0.038;
const SONAR_RANGE_M = 2;
/** Escorregamento em que o pneu mais agarra; muito acima dele, sobra só o atrito menor de quem patina. */
const SLIP_PEAK_MS = 0.04;
const SLIDE = 0.78;
/** Rotor visto pela roda, como massa equivalente no chão. */
const ROTOR_KG = 0.05;

/** Quanto a ponta da rampa sobe quando o robô é erguido por completo. */
const RISE_MM = 1.6;
/** O chão tem poeira e marcas: a aderência varia um pouco o tempo todo. */
const GRIT = 0.12;

const DIAG = 0.707107;
/** De onde sai cada sensor (em fração da meia largura e do meio comprimento) e para onde olha. */
const EYES: Record<DuelEye, { group: SumoEyeId; x: number; z: number; dx: number; dz: number }> = {
  frontL: { group: 'front', x: -0.45, z: -1, dx: 0, dz: -1 },
  frontR: { group: 'front', x: 0.45, z: -1, dx: 0, dz: -1 },
  diagL: { group: 'diagonal', x: -0.9, z: -1, dx: -DIAG, dz: -DIAG },
  diagR: { group: 'diagonal', x: 0.9, z: -1, dx: DIAG, dz: -DIAG },
  sideL: { group: 'side', x: -1, z: 0, dx: -1, dz: 0 },
  sideR: { group: 'side', x: 1, z: 0, dx: 1, dz: 0 },
  rear: { group: 'rear', x: 0, z: 1, dx: 0, dz: 1 },
};
/** Pontos da frente onde se confere se a ponta entrou por baixo. */
const TIPS = [-0.96, -0.8, -0.64, -0.48, -0.32, -0.16, 0, 0.16, 0.32, 0.48, 0.64, 0.8, 0.96] as const;
const REAR_TIPS = [-0.95, -0.5, 0, 0.5, 0.95] as const;
/** Braço aberto: fica um pouco mais alto que a lâmina. */
const ARM_UP_MM = 0.5;
const EYE_IDS = Object.keys(EYES) as DuelEye[];
/** O feixe abre um pouco para os lados. */
const BEAM = [-0.12, 0, 0.12] as const;
const SONAR_BEAM = [-0.2, -0.1, 0, 0.1, 0.2] as const;

interface V {
  x: number;
  y: number;
  z: number;
}
const length = (x: number, z: number) => Math.sqrt(x * x + z * z);
const clamp = (v: number, max: number) => Math.max(-max, Math.min(max, v));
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
/** Aderência conforme o escorregamento, de -1 a 1. */
const tireCurve = (slipMs: number): number => {
  const s = Math.abs(slipMs) / SLIP_PEAK_MS;
  const f = s <= 1 ? s : Math.max(SLIDE, 1 - (s - 1) * 0.05);
  return slipMs < 0 ? -f : f;
};

/** Sorteio repetível a partir da semente da sala, de -0,5 a 0,5. */
function dice(seed: number, round: number, salt: number): () => number {
  let n = (Math.imul(seed ^ (round * 7919 + salt * 104729), 1103515245) + 12345) >>> 0;
  return () => {
    n = (Math.imul(n ^ (n >>> 15), 2246822519) + 3266489917) >>> 0;
    return n / 4294967296 - 0.5;
  };
}

interface Fighter {
  body: RAPIER.RigidBody;
  build: SumoBuild;
  spec: SumoSpec;
  front: SumoFront;
  /** Onde a ponta toca, em metros a partir do centro. */
  tips: { x: number; z: number; upMm: number }[];
  /** Cantos que não podem tocar fora do dojô. */
  corners: { x: number; z: number }[];
  /** Partes que só valem depois de abrir. */
  moving: RAPIER.Collider[];
  arms: boolean;
  driver: DuelDriver;
  power: [number, number];
  /** Giro de cada roda, em rad/s. */
  wheels: [number, number];
  grip: number;
  /** Aderência deste instante, de 1 - GRIT a 1 + GRIT. */
  grit: number;
  roll: () => number;
  charge: number;
  tipMm: number;
  lifted: number;
  liftedFrom: DuelFace;
  /** Peso do outro robô que está sobre a rampa deste, em N. */
  carried: number;
  touching: boolean;
  forceN: number;
  slipping: boolean;
  volts: number;
  amps: number;
  pushedM: number;
  sensors: DuelSensors;
}

const NO_SENSORS: DuelSensors = {
  line: [1, 1, 1, 1, 1],
  distanceCm: 200,
  edges: [1, 1, 1, 1],
  eyes: { frontL: false, frontR: false, diagL: false, diagR: false, sideL: false, sideR: false, rear: false },
  noise: 0,
};

export class SumoDuel {
  private world: RAPIER.World;
  private fighters: Record<DuelSide, Fighter>;
  private steps = 0;
  private stuckAt: { step: number; places: V[] } | null = null;
  private lastTouch = -1e9;
  private progress = { step: 0, pushedM: 0 };
  winner: DuelWinner | null = null;
  reason: DuelReason | null = null;
  /** O juiz mandou recomeçar a rodada. */
  restart = false;

  private constructor(
    bodies: Record<DuelSide, DuelBody>,
    drivers: Record<DuelSide, DuelDriver>,
    seed: number,
    round: number,
    private readonly attempt: number,
  ) {
    const world = new RAPIER.World({ x: 0, y: -G, z: 0 });
    world.timestep = SUB_DT;
    firmContact(world, SUB_DT);
    this.world = world;
    world.createCollider(RAPIER.ColliderDesc.cuboid(1.4, 0.02, 1.4).setTranslation(0, -0.02, 0).setFriction(0.5));
    world.createCollider(
      // O corpo desliza igual no dojô seja qual for a garra: borracha na frente só agarra o outro robô
      RAPIER.ColliderDesc.cylinder(DUEL_HEIGHT_M / 2, DUEL_RADIUS_M)
        .setTranslation(0, DUEL_HEIGHT_M / 2, 0)
        .setFriction(0.065)
        .setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min),
    );
    const place = (side: DuelSide): Fighter => {
      const { build, massGrams } = bodies[side];
      const spec = sumoSpec(build, massGrams);
      const sign = side === 'a' ? 1 : -1;
      const roll = dice(seed, round * 8 + attempt, side === 'a' ? 1 : 2);
      const [hx, hy, hz] = [build.widthMm / 2000, BODY_HEIGHT_M / 2, build.lengthMm / 2000];
      // Rodada 1 de frente, 2 lado a lado, 3 de costas; a mão de quem coloca nunca é perfeita.
      const facing = [
        { y: 0, w: 1 },
        { y: DIAG, w: DIAG },
        { y: 1, w: 0 },
      ][(round + attempt) % 3];
      const off = roll() * 0.3;
      const flip = sign > 0 ? { y: 0, w: 1 } : { y: 1, w: 0 };
      const q1 = { y: facing.y * flip.w + facing.w * flip.y, w: facing.w * flip.w - facing.y * flip.y };
      const q2 = { y: q1.y + q1.w * off, w: q1.w - q1.y * off };
      const size = length(q2.y, q2.w);
      const body = world.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic()
          .setTranslation(roll() * 0.05, DUEL_HEIGHT_M + hy + 0.0005, 0.125 * sign)
          .setRotation({ x: 0, y: q2.y / size, z: 0, w: q2.w / size })
          .setLinearDamping(0.05)
          .setAngularDamping(0.4)
          .setCcdEnabled(true),
      );
      const kg = spec.massG / 1000;
      const across = (p: number, q: number) => (kg * (p * p + q * q)) / 3;
      const front = sumoFront(build);
      const id = sumoFrontId(build);
      const depth = frontDepthMm(front.outline) / 1000;
      const solid = (desc: RAPIER.ColliderDesc) => world.createCollider(desc.setDensity(0).setFriction(front.friction).setRestitution(front.bounce), body);
      const main = RAPIER.ColliderDesc.roundCuboid(hx - EDGE_ROUND_M, hy - EDGE_ROUND_M, hz - depth / 2 - EDGE_ROUND_M, EDGE_ROUND_M)
        .setTranslation(0, 0, depth / 2)
        .setMassProperties(
          kg,
          { x: spec.sideOffMm / 1000, y: -hy * 0.4, z: spec.centerMm / 1000 - depth / 2 },
          { x: across(hy, hz), y: across(hx, hz), z: across(hx, hy) },
          { x: 0, y: 0, z: 0, w: 1 },
        );
      // Na frente reta o corpo é a própria garra
      world.createCollider(depth > 0 ? main.setFriction(0.12).setRestitution(0.05) : main.setFriction(front.friction).setRestitution(front.bounce), body);
      for (let i = 1; depth > 0 && i < front.outline.length; i++) {
        const [k0, back0] = front.outline[i - 1];
        const [k1, back1] = front.outline[i];
        const [z0, z1] = [back0 / 1000 - hz, back1 / 1000 - hz];
        // O fundo do contorno já é a face do corpo
        const inner = depth - hz + EDGE_ROUND_M;
        if (k1 === k0) continue;
        const points: number[] = [];
        for (const y of [-hy, hy]) points.push(k0 * hx, y, z0, k1 * hx, y, z1, k0 * hx, y, inner, k1 * hx, y, inner);
        const piece = RAPIER.ColliderDesc.convexHull(new Float32Array(points));
        if (piece) solid(piece);
      }
      const moving: RAPIER.Collider[] = [];
      for (const s of id === 'bracos' ? [-1, 1] : []) {
        const half = ARM_MM.reach / 2000;
        const arm = solid(RAPIER.ColliderDesc.cuboid(half, ARM_MM.height / 2000, ARM_MM.thick / 2000).setTranslation(s * (hx + half), ARM_MM.height / 2000 - hy, ARM_MM.thick / 2000 - hz));
        moving.push(arm);
      }
      // O pano não segura ninguém: só aparece para os sensores
      for (const s of id === 'bandeiras' ? [-1, 1] : []) {
        const half = FLAG_MM.width / 2000;
        const flag = solid(RAPIER.ColliderDesc.cuboid(half, FLAG_MM.height / 2000, 0.0006).setTranslation(s * (hx + FLAG_MM.from / 1000 + half), 0, FLAG_MM.backMm / 1000 - hz));
        flag.setSensor(true);
        moving.push(flag);
      }
      for (const c of moving) c.setEnabled(false);
      const back = (k: number) => frontBackMm(front.outline, k) / 1000;
      return {
        body,
        build,
        spec,
        front,
        tips: TIPS.map((k) => ({ x: k * hx, z: back(k) - hz - 0.004, upMm: 0 })),
        corners: [{ x: -hx, z: hz }, { x: hx, z: hz }, ...front.outline.map(([k, mm]) => ({ x: k * hx, z: mm / 1000 - hz }))],
        moving,
        arms: id === 'bracos',
        driver: drivers[side],
        power: [0, 0],
        wheels: [0, 0],
        // Pneu, carga da bateria e ajuste da rampa nunca saem iguais de uma rodada para outra.
        grip: spec.mu * (1 + roll() * 0.16),
        grit: 1,
        roll,
        charge: 1 + roll() * 0.06,
        tipMm: Math.max(0.05, spec.frontMm + roll() * 0.35 * (1 - front.follow)),
        lifted: 0,
        liftedFrom: 'front',
        carried: 0,
        touching: false,
        forceN: 0,
        slipping: false,
        volts: 0,
        amps: 0,
        pushedM: 0,
        sensors: NO_SENSORS,
      };
    };
    this.fighters = { a: place('a'), b: place('b') };
  }

  /** attempt conta quantas vezes o juiz já recomeçou esta rodada. */
  static async create(
    bodies: Record<DuelSide, DuelBody>,
    drivers: Record<DuelSide, DuelDriver>,
    seed: number,
    round: number,
    attempt = 0,
  ): Promise<SumoDuel> {
    await initRapier();
    return new SumoDuel(bodies, drivers, seed, round, attempt);
  }

  get elapsedSec(): number {
    return this.steps * DT;
  }

  private sense(side: DuelSide): DuelSensors {
    const { body, build, roll } = this.fighters[side];
    const p = body.translation();
    const q = body.rotation();
    const [hx, hz] = [build.widthMm / 2000, build.lengthMm / 2000];
    const at = (x: number, z: number) => {
      const v = turn({ x, y: 0, z }, q);
      return { x: p.x + v.x, y: p.y, z: p.z + v.z };
    };
    const ground = (x: number, z: number) => {
      const v = at(x, z);
      const r = length(v.x, v.z);
      return r >= DUEL_RADIUS_M - DUEL_BORDER_M && r <= DUEL_RADIUS_M ? 0 : 1;
    };
    /** Distância até o outro robô no feixe, em metros. */
    const look = (x: number, z: number, dx: number, dz: number, beam: readonly number[], range: number) => {
      let nearest = range;
      const from = at(x, z);
      for (const b of beam) {
        const [lx, lz] = [dx - dz * b, dz + dx * b];
        const size = length(lx, lz);
        const d = turn({ x: lx / size, y: 0, z: lz / size }, q);
        const flat = length(d.x, d.z);
        if (flat < 0.5) continue;
        const hit = this.world.castRay(new RAPIER.Ray(from, { x: d.x / flat, y: 0, z: d.z / flat }), nearest, true, undefined, undefined, undefined, body);
        if (hit) nearest = Math.min(nearest, hit.timeOfImpact);
      }
      return nearest;
    };
    const range = build.eyeRangeCm / 100;
    const eyes = { ...NO_SENSORS.eyes };
    for (const id of EYE_IDS) {
      const own = build.mounts?.eyes[id];
      if (build.mounts) {
        // Sensor posto à mão: enxerga a partir de onde está, para onde aponta
        if (!own) continue;
        const { dx, dz } = turnDirection(own.turn);
        eyes[id] = look(own.x / 1000, own.z / 1000, dx, dz, BEAM, range) < range;
        continue;
      }
      const e = EYES[id];
      if (build.eyes[e.group]) eyes[id] = look(e.x * hx, e.z * hz, e.dx, e.dz, BEAM, range) < range;
    }
    const [ex, ez] = [hx * 0.85, hz - 0.006];
    return {
      line: [-2, -1, 0, 1, 2].map((i) => ground(i * 0.014, -ez)),
      distanceCm: Math.max(2, Math.round(look(0, -hz, 0, -1, SONAR_BEAM, SONAR_RANGE_M) * 100)),
      edges: [ground(-ex, -ez), ground(ex, -ez), build.edges === 4 ? ground(-ex, ez) : 1, build.edges === 4 ? ground(ex, ez) : 1],
      eyes,
      noise: roll() + 0.5,
    };
  }

  /** Quem está com a rampa no outro, e em que lado dele. A ponta mais baixa entra por baixo. */
  private wedge(attacker: Fighter, victim: Fighter): void {
    const a = attacker.body.translation();
    const qa = attacker.body.rotation();
    const b = victim.body.translation();
    const qb = victim.body.rotation();
    const inv = { x: -qb.x, y: -qb.y, z: -qb.z, w: qb.w };
    const [ahx, ahz] = [attacker.build.widthMm / 2000, attacker.build.lengthMm / 2000];
    const [bhx, bhz] = [victim.build.widthMm / 2000, victim.build.lengthMm / 2000];
    let best = 0;
    let rate = 1;
    let carry = 0.35;
    let from: DuelFace = victim.liftedFrom;
    let touching = false;
    const reach = (x: number, z: number, height: number, cap: number, front: SumoFront | null) => {
      const tip = turn({ x, y: 0, z }, qa);
      const l = turn({ x: a.x + tip.x - b.x, y: a.y + tip.y - b.y, z: a.z + tip.z - b.z }, inv);
      const inX = bhx - Math.abs(l.x);
      if (inX < 0) return;
      const backMm = frontBackMm(victim.front.outline, l.x / bhx);
      const [inFront, inRear] = [l.z + bhz - backMm / 1000, bhz - l.z];
      const inZ = Math.min(inFront, inRear);
      if (inZ < 0) return;
      touching = true;
      const face: DuelFace = inZ <= inX ? (inFront < inRear ? 'front' : 'rear') : l.x < 0 ? 'left' : 'right';
      // No vão entre dois dentes não há ponta para barrar a entrada
      const gap = victim.front.kind === 'dentes' && backMm >= 8 ? GAP_HEIGHT_MM : 0;
      const own = face === 'front' ? Math.max(gap, victim.tipMm) : face === 'rear' ? victim.spec.rearMm : victim.spec.sideMm;
      // Quem já foi erguido fica com a ponta mais alta: a desvantagem cresce até alguém ceder
      const under = Math.max(0, Math.min(1, (own + RISE_MM * victim.lifted - height - RISE_MM * attacker.lifted) / 1.2)) * cap * (face === 'front' ? victim.front.guard : 1);
      if (under > best) {
        best = Math.min(1, under);
        from = face;
        rate = front?.rate ?? 1;
        carry = front?.carry ?? 0.35;
      }
    };
    for (const t of attacker.tips) reach(t.x, t.z, attacker.tipMm + t.upMm, attacker.spec.bladeCap, attacker.front);
    for (const k of REAR_TIPS) reach(k * ahx, ahz + 0.004, attacker.spec.rearMm, attacker.spec.rearCap, null);
    if (touching) attacker.touching = victim.touching = true;
    // Entrar por baixo leva uns décimos de segundo; soltar é mais rápido.
    victim.lifted += clamp(best - victim.lifted, (best > victim.lifted ? 1.1 * rate : 6) * SUB_DT);
    victim.liftedFrom = from;
    const weight = (victim.spec.massG / 1000) * G;
    attacker.carried = carry * victim.lifted * weight;
  }

  private drive(f: Fighter): void {
    const { body, build, spec } = f;
    const q = body.rotation();
    const up = turn({ x: 0, y: 1, z: 0 }, q);
    f.forceN = 0;
    f.slipping = false;
    if (up.y <= 0.6) return;
    const fwd = turn({ x: 0, y: 0, z: -1 }, q);
    const right = turn({ x: 1, y: 0, z: 0 }, q);
    const com = body.worldCom();
    const vel = body.linvel();
    const spin = body.angvel();
    const yaw = dot(spin, up);
    const [speed, side] = [dot(vel, fwd), dot(vel, right)];
    const motor = SUMO_MOTORS[build.motor];
    const battery = SUMO_BATTERIES[build.battery];
    const four = build.motorCount === 4;
    const radius = build.wheelMm / 2000;
    const half = build.widthMm / 2000 - 0.007;
    const p = body.translation();
    const mass = body.mass();
    const axles = four ? [-build.lengthMm / 2000 + radius + 0.004, build.lengthMm / 2000 - radius - 0.004] : [build.axleMm / 1000];

    const load = Math.max(0, mass * G * up.y * spec.wheelShare * (1 - 0.6 * f.lifted) + f.carried * spec.wheelShare);
    const mu = f.grip * f.grit;
    const open = battery.volts * f.charge;
    const free = (motor.rpm * 2 * Math.PI) / 60;
    const stall = motor.stallKgCm * 0.0980665;
    // Corrente do passo anterior: a queda de tensão acompanha com um atraso que não se percebe
    f.volts = Math.max(2.5, open - f.amps * battery.ohm);
    const boost = f.volts / 6;
    f.amps = 0;
    const perWheel = load / (2 * axles.length);
    // Peso torto carrega mais as rodas de um lado
    const off = spec.sideOffMm / 1000;
    const lean = clamp(off / half, 0.8);
    let push = 0;
    let torque = 0;
    for (const i of [0, 1] as const) {
      const x = i === 0 ? -half : half;
      // Quanto deste lado ainda está sobre o dojô
      const grounded = axles.filter((z) => {
        const at = turn({ x, y: 0, z }, q);
        return length(p.x + at.x, p.z + at.z) < DUEL_RADIUS_M && p.y > DUEL_HEIGHT_M;
      }).length;
      const count = axles.length;
      const normal = perWheel * (i === 0 ? 1 - lean : 1 + lean) * grounded;
      const reach = x - off;
      const ground = speed + yaw * reach;
      const wheel = f.wheels[i];
      const slip = wheel * radius - ground;
      const drive = count * stall * (f.power[i] * boost - wheel / free);
      const force = mu * normal * tireCurve(slip);
      const stiff = (mu * normal) / SLIP_PEAK_MS;
      const inertia = ROTOR_KG * count * radius * radius;
      f.wheels[i] += (SUB_DT * (drive - force * radius)) / (inertia + SUB_DT * (stiff * radius * radius + (count * stall) / free));
      // A força que vale é a do escorregamento depois do ajuste; no máximo a que iguala as velocidades
      const next = mu * normal * tireCurve(f.wheels[i] * radius - ground);
      push += next;
      torque += next * reach;
      f.amps += (Math.abs(drive) / stall) * motor.stallA;
      if (Math.abs(f.wheels[i] * radius - ground) > SLIP_PEAK_MS * 2) f.slipping = true;
      // O pneu também segura de lado, com o que sobrou da aderência
      const spare = Math.sqrt(Math.max(0, mu * mu * normal * normal - next * next));
      for (const z of axles) {
        const arm = z - spec.centerMm / 1000;
        const drift = side + yaw * arm;
        const hold = clamp((-drift * mass) / (SUB_DT * 4 * count), (spare / count) * (grounded > 0 ? 1 : 0));
        const at = { x: com.x - fwd.x * arm, y: com.y, z: com.z - fwd.z * arm };
        body.applyImpulseAtPoint({ x: right.x * hold * SUB_DT, y: 0, z: right.z * hold * SUB_DT }, at, true);
      }
    }
    f.forceN = push;
    // O peso que não está nas rodas arrasta na ponta da rampa
    const drag = clamp((-speed * mass) / (SUB_DT * 4), 0.08 * mass * G * (1 - spec.wheelShare));
    const total = (push + drag) * SUB_DT;
    body.applyImpulse({ x: fwd.x * total, y: 0, z: fwd.z * total }, true);
    body.applyTorqueImpulse({ x: up.x * torque * SUB_DT, y: up.y * torque * SUB_DT, z: up.z * torque * SUB_DT }, true);
  }

  /** Qualquer canto encostado no chão de fora do dojô. */
  private isOut(f: Fighter): boolean {
    const p = f.body.translation();
    if (p.y < DUEL_HEIGHT_M) return true;
    const q = f.body.rotation();
    return f.corners.some(({ x, z }) => {
      const c = turn({ x, y: -BODY_HEIGHT_M / 2, z }, q);
      return p.y + c.y < 0.004 && length(p.x + c.x, p.z + c.z) > DUEL_RADIUS_M;
    });
  }

  private judge(): void {
    const lead = this.fighters.a.pushedM - this.fighters.b.pushedM;
    this.winner = lead > DECISION_M ? 'a' : lead < -DECISION_M ? 'b' : 'draw';
    this.reason = this.winner === 'draw' ? 'even' : 'judge';
  }

  private get open(): number {
    return Math.max(0, Math.min(1, (this.steps * DT - FRONT_OPEN_AT_SEC) / FRONT_OPEN_SEC));
  }

  /** Braços e bandeiras abrem de uma vez, logo depois da largada. */
  private unfold(f: Fighter): void {
    if (f.moving.length === 0 || this.open < 1) return;
    for (const c of f.moving) c.setEnabled(true);
    f.moving = [];
    if (!f.arms) return;
    const [hx, hz] = [f.build.widthMm / 2000, f.build.lengthMm / 2000];
    for (const s of [-1, 1]) for (const mm of [4, 12, 20, 28]) f.tips.push({ x: s * (hx + mm / 1000), z: -hz - 0.004, upMm: ARM_UP_MM });
  }

  step(): void {
    if (this.winner || this.restart) return;
    const { a, b } = this.fighters;
    this.unfold(a);
    this.unfold(b);
    // Os dois leem o mesmo instante antes de qualquer um andar.
    a.sensors = this.sense('a');
    b.sensors = this.sense('b');
    for (const f of [a, b]) {
      const { left, right } = f.driver(f.sensors, DT);
      f.power = [clamp(left, 1), clamp(right, 1)];
      f.grit = Math.max(1 - GRIT, Math.min(1 + GRIT, 1 + (f.grit - 1) * 0.97 + f.roll() * 0.09));
    }
    const before = [a, b].map((f) => ({ ...f.body.translation() }));
    a.touching = b.touching = false;
    for (let i = 0; i < SUB; i++) {
      this.wedge(a, b);
      this.wedge(b, a);
      this.drive(a);
      this.drive(b);
      this.world.step();
    }
    this.steps += 1;
    const now = [a, b].map((f) => f.body.translation());
    const touching = a.touching;
    if (touching) {
      this.lastTouch = this.steps;
      [a, b].forEach((f, i) => {
        // Só conta o que o outro andou na direção em que este olha
        const other = 1 - i;
        const fwd = turn({ x: 0, y: 0, z: -1 }, f.body.rotation());
        const moved = (now[other].x - before[other].x) * fwd.x + (now[other].z - before[other].z) * fwd.z;
        if (f.power[0] + f.power[1] > 0.1 && moved > 0) f.pushedM += moved;
      });
    }
    const [outA, outB] = [this.isOut(a), this.isOut(b)];
    if (outA && outB && this.attempt < DUEL_RESTARTS) {
      this.restart = true;
      return;
    }
    if (outA || outB) {
      this.winner = outA && outB ? 'draw' : outA ? 'b' : 'a';
      this.reason = outA && outB ? 'both' : this.steps - this.lastTouch < 0.6 / DT ? 'pushed' : 'alone';
      return;
    }
    if (this.steps >= DUEL_ROUND_SEC / DT) return this.judge();

    // Ninguém sai do lugar: engatados ou parados
    const still = this.stuckAt?.places.every((from, i) => length(now[i].x - from.x, now[i].z - from.z) < STUCK_M);
    if (!still) this.stuckAt = { step: this.steps, places: now.map((v) => ({ ...v })) };
    const pushedM = a.pushedM + b.pushedM;
    if (pushedM - this.progress.pushedM > PROGRESS_M) this.progress = { step: this.steps, pushedM };
    if ((this.stuckAt && this.steps - this.stuckAt.step >= DUEL_STUCK_SEC / DT) || this.steps - this.progress.step >= DUEL_IDLE_SEC / DT) {
      if (this.attempt < DUEL_RESTARTS) this.restart = true;
      else this.judge();
    }
  }

  pose(side: DuelSide): DuelPose {
    const { body, wheels } = this.fighters[side];
    const p = body.translation();
    const q = body.rotation();
    return { pos: [p.x * 1000, p.y * 1000, p.z * 1000], quat: [q.x, q.y, q.z, q.w], wheels: [wheels[0], wheels[1]], open: this.open };
  }

  telemetry(side: DuelSide): DuelTelemetry {
    const f = this.fighters[side];
    const v = f.body.linvel();
    return {
      speedMs: length(v.x, v.z),
      pushN: Math.abs(f.forceN),
      gripN: f.grip * ((f.spec.massG / 1000) * G * f.spec.wheelShare * (1 - 0.6 * f.lifted) + f.carried * f.spec.wheelShare),
      slipping: f.slipping,
      volts: f.volts,
      amps: f.amps,
      lifted: f.lifted,
      liftedFrom: f.liftedFrom,
      touching: f.touching,
      eyes: f.sensors.eyes,
      edges: f.sensors.edges,
    };
  }

  dispose(): void {
    this.world.free();
  }
}

/** Placar das rodadas; quem venceu mais leva a luta. */
export function duelScore(rounds: DuelWinner[]): { a: number; b: number; winner: DuelWinner } {
  const a = rounds.filter((r) => r === 'a').length;
  const b = rounds.filter((r) => r === 'b').length;
  return { a, b, winner: a === b ? 'draw' : a > b ? 'a' : 'b' };
}
