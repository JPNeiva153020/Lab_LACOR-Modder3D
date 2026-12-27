import RAPIER from '@dimforge/rapier3d-compat';
import { BUMP_MM, CORRIDOR_MM, GATE_MM, STICK_MM, SEESAW, TILE_MM, headingYaw, type TileScene } from './trackTiles.js';

const M = 1 / 1000;
const HALF = TILE_MM / 2;
/** O mesmo atrito do piso: quem agarra é a conta do pneu, não a caixa do robô. */
const SLIDE = 0.05;
const MAX_TILT = (SEESAW.deg * Math.PI) / 180;
export const SEESAW_PIVOT_MM = HALF * Math.sin(MAX_TILT);
/** As laterais fecham para dentro embaixo: na emenda de dois ladrilhos, uma parede reta escondida prenderia a frente do robô. */
const UNDERCUT = 40;
/** Segundos para bater do outro lado. */
const TIP_SEC = 0.25;
const RETURN_SEC = 1.2;

const yawQuat = (yaw: number) => ({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) });

/** Gangorra: tomba quando o meio do robô passa do pivô e volta ao lado da entrada depois que ele sai. */
export class Seesaw {
  /** Positivo: o lado de onde o robô vem está no chão. */
  tilt = MAX_TILT;

  constructor(
    private readonly body: RAPIER.RigidBody,
    private readonly at: { x: number; z: number; yawRad: number },
  ) {}

  step(xMm: number, zMm: number, dt: number): void {
    const [dx, dz] = [xMm - this.at.x, zMm - this.at.z];
    const [sin, cos] = [Math.sin(this.at.yawRad), Math.cos(this.at.yawRad)];
    const past = -(dx * sin + dz * cos);
    const aside = dx * cos - dz * sin;
    const riding = Math.abs(past) < HALF + 90 && Math.abs(aside) < HALF;
    // Tombada, ela só volta quando o robô recua de verdade: no pivô não fica tremendo
    const tipped = riding && past > (this.tilt < 0 ? -20 : 0);
    const goal = tipped ? -MAX_TILT : MAX_TILT;
    const reach = ((2 * MAX_TILT) / (riding ? TIP_SEC : RETURN_SEC)) * dt;
    const next = this.tilt + Math.max(-reach, Math.min(reach, goal - this.tilt));
    if (next === this.tilt) return;
    this.tilt = next;
    this.body.setNextKinematicRotation(this.rotation());
  }

  reset(): void {
    this.tilt = MAX_TILT;
    this.body.setRotation(this.rotation(), true);
  }

  /** Vira para a direção da pista e depois inclina em volta do pivô. */
  rotation(): RAPIER.Rotation {
    const [a, b] = [this.at.yawRad / 2, this.tilt / 2];
    return { x: Math.cos(a) * Math.sin(b), y: Math.sin(a) * Math.cos(b), z: -Math.sin(a) * Math.sin(b), w: Math.cos(a) * Math.cos(b) };
  }
}

/** Tudo o que sai do plano numa pista por ladrilhos. */
export function buildTiles(world: RAPIER.World, { raised, bumps, gates, sticks, walls, seesaws }: TileScene): Seesaw[] {
  for (const t of raised) {
    if (t.from === t.to) {
      const block = [-1, 1].flatMap((sx) =>
        [-1, 1].flatMap((sz) => [sx * (HALF - 12) * M, t.to * M, sz * (HALF - 12) * M, sx * HALF * M, (t.to - 2) * M, sz * HALF * M, sx * (HALF - UNDERCUT) * M, -5 * M, sz * (HALF - UNDERCUT) * M]),
      );
      world.createCollider(RAPIER.ColliderDesc.convexHull(new Float32Array(block))!.setTranslation(t.x * M, 0, t.z * M).setFriction(SLIDE));
      continue;
    }
    const [low, high] = [Math.min(t.from, t.to), Math.max(t.from, t.to)];
    // Lado baixo em +z. A ponta entra 25 mm no ladrilho vizinho e fica enterrada: a aresta não prende o robô.
    const corners = [-1, 1].flatMap((side) =>
      [
        [HALF + 25, low - 5],
        // O topo passa 2 mm e morre dentro do ladrilho de cima: assim a frente não bate na quina
        [-HALF, high + 2],
        [-HALF - 25, high + 1.5],
        [-HALF - 90, high - 13],
        [-HALF - 60, -5],
        [HALF + 25, -10],
      ].flatMap(([z, y]) => [side * HALF * M, y * M, z * M]),
    );
    const yaw = headingYaw(t.heading) + (t.to > t.from ? 0 : Math.PI);
    world.createCollider(
      RAPIER.ColliderDesc.convexHull(new Float32Array(corners))!.setTranslation(t.x * M, 0, t.z * M).setRotation(yawQuat(yaw)).setFriction(SLIDE),
    );
  }

  const { height, depth, width } = BUMP_MM;
  const bump = [-1, 1].flatMap((side) =>
    [
      [-depth / 2 - 6, -3],
      [-depth / 6, height],
      [depth / 6, height],
      [depth / 2 + 6, -3],
    ].flatMap(([z, y]) => [(side * width * M) / 2, y * M, z * M]),
  );
  for (const { x, z, y, yawRad } of bumps) {
    world.createCollider(RAPIER.ColliderDesc.convexHull(new Float32Array(bump))!.setTranslation(x * M, y * M, z * M).setRotation(yawQuat(yawRad)).setFriction(SLIDE));
  }

  // Graveto com as laterais em rampa: a roda passa por cima, como nos palitos de verdade
  const stick = [-1, 1].flatMap((side) =>
    [
      [-STICK_MM.width, -2],
      [-STICK_MM.width / 4, STICK_MM.height],
      [STICK_MM.width / 4, STICK_MM.height],
      [STICK_MM.width, -2],
    ].flatMap(([z, y]) => [(side * STICK_MM.length * M) / 2, y * M, z * M]),
  );
  for (const { x, z, y, yawRad } of sticks) {
    world.createCollider(RAPIER.ColliderDesc.convexHull(new Float32Array(stick))!.setTranslation(x * M, y * M, z * M).setRotation(yawQuat(yawRad)).setFriction(SLIDE));
  }
  for (const { x, z, y, yawRad } of walls) {
    world.createCollider(
      RAPIER.ColliderDesc.cuboid((CORRIDOR_MM.thick * M) / 2, (CORRIDOR_MM.height * M) / 2, HALF * M)
        .setTranslation(x * M, (y + CORRIDOR_MM.height / 2) * M, z * M)
        .setRotation(yawQuat(yawRad))
        .setFriction(SLIDE),
    );
  }

  const { inside, post } = GATE_MM;
  for (const { x, z, y, yawRad } of gates) {
    const [cos, sin] = [Math.cos(yawRad), Math.sin(yawRad)];
    const bar = (side: number, up: number, w: number, h: number) =>
      world.createCollider(
        RAPIER.ColliderDesc.cuboid((w * M) / 2, (h * M) / 2, (post * M) / 2)
          .setTranslation((x + side * cos) * M, (y + up) * M, (z - side * sin) * M)
          .setRotation(yawQuat(yawRad)),
      );
    const side = (inside + post) / 2;
    bar(-side, inside / 2, post, inside);
    bar(side, inside / 2, post, inside);
    bar(0, inside + post / 2, inside + 2 * post, post);
  }

  // As pontas afinam e entram no piso: a frente do robô sobe sem prender
  const plank = [-1, 1].flatMap((side) =>
    [
      [-HALF - 25, -11],
      [-HALF + 8, 0],
      [HALF - 8, 0],
      [HALF + 25, -11],
      [HALF - 8, -SEESAW.thickMm],
      [-HALF + 8, -SEESAW.thickMm],
    ].flatMap(([z, y]) => [side * HALF * M, y * M, z * M]),
  );
  return seesaws.map(({ x, z, y, yawRad }) => {
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x * M, (y + SEESAW_PIVOT_MM) * M, z * M));
    world.createCollider(
      RAPIER.ColliderDesc.convexHull(new Float32Array(plank))!.setFriction(SLIDE),
      body,
    );
    const seesaw = new Seesaw(body, { x, z, yawRad });
    seesaw.reset();
    return seesaw;
  });
}
