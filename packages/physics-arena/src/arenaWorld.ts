import RAPIER from '@dimforge/rapier3d-compat';
import {
  BATTERY_PRESETS,
  CHASSIS_MATERIALS,
  DEFAULT_ARENA_CONFIG,
  FLOOR_MATERIALS,
  MOTOR_PRESETS,
  type ArenaObject,
  type ArenaTelemetry,
  type FirmwarePinBridgeInput,
  type FirmwareStep,
  type FtcBallTelemetry,
  type ManualControlInput,
  type RobotArenaConfig,
  type StructuralStatus,
} from './types.js';
import {
  computeBatteryVoltage,
  computeImpactStressPct,
  computeMotorOutput,
  computeRobotMassGrams,
} from './electromechanics.js';
import { LapTracker } from './lapTracker.js';
import { buildTiles, type Seesaw } from './tileBodies.js';
import { TileRun } from './trackTiles.js';
import {
  TRACK_OBSTACLE_MM,
  TRACK_RAMP_MM,
  getTrackLayout,
  getTrackStartPose,
  lineBarPositions,
  sampleColorPair,
  sampleIrSensorArray,
  sampleLineBar,
  sampleSonarCm,
  type TrackRef,
} from './lineTrack.js';

import { VICTIM, placeVictims, roomWalls, zoneOf } from './rescueRoom.js';
import { MINI_SUMO_MM, defaultSumoHull, firmContact, hullColliders, miniSumoCollider, type HullSlice } from './sumoBody.js';
import { SUMO_RIVALS, SumoBrain } from './sumoRival.js';

let rapierInitPromise: Promise<void> | null = null;

export function initRapier(): Promise<void> {
  if (!rapierInitPromise) {
    rapierInitPromise = RAPIER.init();
  }
  return rapierInitPromise;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

function rotateVecByQuat(v: Vec3, q: { x: number; y: number; z: number; w: number }): Vec3 {
  const tx = 2 * (q.y * v.z - q.z * v.y);
  const ty = 2 * (q.z * v.x - q.x * v.z);
  const tz = 2 * (q.x * v.y - q.y * v.x);
  return {
    x: v.x + q.w * tx + (q.y * tz - q.z * ty),
    y: v.y + q.w * ty + (q.z * tx - q.x * tz),
    z: v.z + q.w * tz + (q.x * ty - q.y * tx),
  };
}

function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export const RAMP_START_Z_M = 0.05;
export const RAMP_LENGTH_M = 1.1;
export const RAMP_WIDTH_M = 0.65;
export const SUMO_DOHYO_RADIUS_M = 0.48;
export const SUMO_DOHYO_HEIGHT_M = 0.04;
/** Faixa branca pintada na borda do dojô: raio de dentro e de fora. */
const SUMO_EDGE_M = [0.434, 0.468] as const;
/** Limita um empurrão ao que leva até a velocidade pedida, quando os dois são para o mesmo lado. */
const withoutOvershoot = (push: number, needed: number): number =>
  push * needed > 0 && Math.abs(push) > Math.abs(needed) ? needed : push;

/** Posição do ultrassom no robô, a partir do centro. Fica acima da borda da mesa, para não confundi-la com um obstáculo. */
const SONAR_NOSE_M = 0.076;
const SONAR_HEIGHT_M = 0.07;
export const FTC_ARENA_SIZE_M = 2.2;
export const FTC_BALL_RADIUS_M = 0.032;
export const FTC_TRUSS_Z_M = -0.78;

interface FtcBallEntry {
  id: number;
  body: RAPIER.RigidBody;
  scored: boolean;
  launched: boolean;
}

interface VictimEntry extends Pick<ArenaObject, 'id' | 'kind' | 'rescued'> {
  body: RAPIER.RigidBody;
  collider: RAPIER.Collider;
  held: boolean;
  /** Há quanto tempo está parada dentro de uma área. */
  restSec: number;
}
/** Altura do centro do robô parado no chão. */
const ROBOT_REST_M = 0.0443;
/** Quanto o centro da esfera pode estar fora do centro da garra, na altura e no comprimento. */
const GRIP_REACH_MM = 16;

const RIVAL_HALF_HEIGHT_M = MINI_SUMO_MM.height / 2000;
/** De frente, de lado e de costas, como nas largadas de campeonato. */
const RIVAL_STARTS = [
  { x: 0, z: -0.25, yawRad: Math.PI },
  { x: -0.15, z: -0.2, yawRad: Math.PI / 2 },
  { x: 0.15, z: -0.2, yawRad: 0 },
] as const;

export class ArenaPhysicsEngine {
  private world: RAPIER.World | null = null;
  private robotBody: RAPIER.RigidBody | null = null;
  private sumoBoxBody: RAPIER.RigidBody | null = null;
  private ftcOpponentBody: RAPIER.RigidBody | null = null;
  private ftcBalls: FtcBallEntry[] = [];
  private victims: VictimEntry[] = [];
  private gripper: FirmwarePinBridgeInput['gripper'];
  private brokenPartBody: RAPIER.RigidBody | null = null;
  private partDetached = false;
  private ftcScore = 0;
  private launcherAngleDeg = 46;
  private lastFireCooldownSec = 0;
  private prevD8High = false;
  private config: RobotArenaConfig = { ...DEFAULT_ARENA_CONFIG };
  private worldSteps = 1;
  private hull: HullSlice[] | null = null;
  private hullParts: RAPIER.Collider[] = [];
  private hullHalfHeightM = 0.019;

  private simTimeSec = 0;
  private stepCount = 0;
  private motorTempC = 26.0;
  private stressPct = 0;
  private structuralStatus: StructuralStatus = 'OK';
  private wheelThrottle: [number, number] = [0, 0];
  private lineBar = [0, 0, 0, 0, 0];
  private firmwareRunning = false;
  private regulatedWheels = false;
  private wheelOmegaL = 0;
  private wheelOmegaR = 0;
  private prevLinVel: Vec3 = { x: 0, y: 0, z: 0 };

  // PID state
  private pidIntegral = 0;
  private pidPrevError = 0;
  private lastKnownError = 0;
  /** Há quanto tempo o piloto automático não vê a linha. */
  private lineLostSec = 0;
  private laps: LapTracker | TileRun = new LapTracker('chicane_s');

  // Scenario metrics
  private seesaws: Seesaw[] = [];
  private rampMaxHeightMm = 0;
  private sumoBoxStart = { x: 0, z: -0.06 };
  private rivalBrain: SumoBrain | null = null;
  private ownBrain: SumoBrain | null = null;
  private sumoResult: 'won' | 'lost' | null = null;
  /** Cada rodada começa em uma posição diferente, sempre na mesma ordem. */
  private sumoRound = 0;
  private lastTelemetry: ArenaTelemetry;

  constructor(initialConfig?: Partial<RobotArenaConfig>) {
    this.config = { ...DEFAULT_ARENA_CONFIG, ...initialConfig };
    this.lastTelemetry = this.createEmptyTelemetry();
  }

  async init(): Promise<void> {
    await initRapier();
    this.rebuildWorld();
  }

  private newLaps(): LapTracker | TileRun {
    const track = this.track();
    return typeof track !== 'string' && track.tiles ? new TileRun(track.tiles) : new LapTracker(track);
  }

  /** Falha de progresso: o robô volta ao último marcador da pista por ladrilhos. */
  retryFromCheckpoint(): void {
    const at = this.laps instanceof TileRun ? this.laps.retry() : null;
    if (!at || !this.robotBody) return;
    this.robotBody.setTranslation({ x: at.xMm / 1000, y: at.yMm / 1000 + 0.022, z: at.zMm / 1000 }, true);
    this.robotBody.setRotation({ x: 0, y: Math.sin(at.yawRad / 2), z: 0, w: Math.cos(at.yawRad / 2) }, true);
    this.robotBody.setLinvel({ x: 0, y: 0, z: 0 }, true);
    this.robotBody.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.lastKnownError = 0;
    this.pidIntegral = 0;
    this.pidPrevError = 0;
    for (const seesaw of this.seesaws) seesaw.reset();
  }

  private track(): TrackRef {
    const { lineTrackTemplate = 'chicane_s', customTrack } = this.config;
    return lineTrackTemplate === 'custom' ? (customTrack ?? 'chicane_s') : lineTrackTemplate;
  }

  /** Obstáculo mais próximo dentro do cone do ultrassom, medido da frente do robô. */
  private sonarDistanceCm(pos: RAPIER.Vector, fwd: RAPIER.Vector): number {
    const nose = { x: pos.x + fwd.x * SONAR_NOSE_M, y: pos.y + SONAR_HEIGHT_M, z: pos.z + fwd.z * SONAR_NOSE_M };
    const heading = Math.atan2(fwd.x, fwd.z);
    const hits = [-0.2, -0.1, 0, 0.1, 0.2].map((angle) => {
      const dir = { x: Math.sin(heading + angle), y: 0, z: Math.cos(heading + angle) };
      const hit = this.world!.castRay(
        new RAPIER.Ray(nose, dir), 2, true, undefined, undefined, undefined, this.robotBody ?? undefined,
      );
      return hit?.timeOfImpact ?? 2;
    });
    return Math.max(2, Math.round(Math.min(...hits) * 100));
  }

  getConfig(): RobotArenaConfig {
    return { ...this.config };
  }

  updateConfig(partial: Partial<RobotArenaConfig>, rebuildIfNeeded = true): void {
    const prev = this.config;
    this.config = { ...prev, ...partial };
    const needsRebuild =
      rebuildIfNeeded &&
      (prev.scenario !== this.config.scenario ||
        prev.rampAngleDeg !== this.config.rampAngleDeg ||
        prev.sumoBoxMassGrams !== this.config.sumoBoxMassGrams ||
        prev.sumoRival !== this.config.sumoRival ||
        prev.chassisMaterial !== this.config.chassisMaterial ||
        prev.chassisThicknessMm !== this.config.chassisThicknessMm ||
        prev.extraPayloadGrams !== this.config.extraPayloadGrams ||
        prev.useCustomCadChassis !== this.config.useCustomCadChassis ||
        prev.customCadMassGrams !== this.config.customCadMassGrams ||
        prev.lineTrackTemplate !== this.config.lineTrackTemplate ||
        prev.customTrack !== this.config.customTrack ||
        prev.victimRound !== this.config.victimRound ||
        prev.wheelType !== this.config.wheelType ||
        prev.showSumoBlade !== this.config.showSumoBlade ||
        prev.showUltrasonicSensor !== this.config.showUltrasonicSensor ||
        prev.motorId !== this.config.motorId ||
        prev.batteryId !== this.config.batteryId ||
        prev.floorMaterial !== this.config.floorMaterial);

    if (needsRebuild && this.world) {
      this.rebuildWorld();
    }
  }

  /** Contorno medido no desenho do robô. No sumô, é ele que encosta no adversário. */
  setRobotHull(slices: HullSlice[] | null): void {
    this.hull = slices;
    if (this.world && this.config.scenario === 'sumo_push') this.applyHull();
  }

  private applyHull(): void {
    const { world, robotBody } = this;
    if (!world || !robotBody) return;
    for (const old of this.hullParts) world.removeCollider(old, true);
    this.hullParts = hullColliders(this.hull ?? defaultSumoHull(this.config), this.hullHalfHeightM).map((desc) =>
      world.createCollider(desc, robotBody),
    );
  }

  reset(nextConfig?: Partial<RobotArenaConfig>): ArenaTelemetry {
    if (nextConfig) {
      this.config = { ...this.config, ...nextConfig };
    }
    if (this.world) {
      this.rebuildWorld();
    }
    return this.getTelemetry();
  }

  dispose(): void {
    if (this.world) {
      this.world.free();
      this.world = null;
      this.robotBody = null;
      this.sumoBoxBody = null;
      this.ftcOpponentBody = null;
      this.ftcBalls = [];
      this.victims = [];
      this.brokenPartBody = null;
      this.partDetached = false;
    }
  }

  /**
   * Fires the next available yellow wiffle ball from the FTC turret along robot heading + launcherAngleDeg.
   */
  fireFtcBall(): boolean {
    if (this.config.scenario !== 'ftc_modular' || !this.robotBody || this.lastFireCooldownSec > 0) {
      return false;
    }
    const candidate = this.ftcBalls.find((b) => !b.launched) ?? this.ftcBalls.find((b) => !b.scored);
    if (!candidate) return false;

    const pos = this.robotBody.translation();
    const q = this.robotBody.rotation();
    const fwd = rotateVecByQuat({ x: 0, y: 0, z: -1 }, q);
    const elev = (this.launcherAngleDeg * Math.PI) / 180;
    const launchSpeed = 4.35;

    candidate.launched = true;
    candidate.body.setTranslation(
      {
        x: pos.x + fwd.x * 0.12,
        y: pos.y + 0.14,
        z: pos.z + fwd.z * 0.12,
      },
      true,
    );
    candidate.body.setLinvel(
      {
        x: fwd.x * launchSpeed * Math.cos(elev),
        y: launchSpeed * Math.sin(elev),
        z: fwd.z * launchSpeed * Math.cos(elev),
      },
      true,
    );
    candidate.body.setAngvel({ x: 8, y: 0, z: 0 }, true);
    this.lastFireCooldownSec = 0.42;
    return true;
  }

  private rebuildWorld(): void {
    if (this.world) {
      this.world.free();
    }

    const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    // No sumô um robô empurra o outro por muito tempo: passos curtos mantêm os dois separados.
    this.worldSteps = this.config.scenario === 'sumo_push' ? 6 : 1;
    world.timestep = 1 / 60 / this.worldSteps;
    if (this.worldSteps > 1) firmContact(world, world.timestep);
    this.world = world;
    this.sumoBoxBody = null;
    this.sumoBoxStart = { x: 0, z: -0.06 };
    this.rivalBrain = null;
    this.ownBrain = null;
    this.sumoResult = null;
    this.ftcOpponentBody = null;
    this.ftcBalls = [];
    this.victims = [];
    this.gripper = undefined;
    this.brokenPartBody = null;
    this.partDetached = false;
    this.ftcScore = 0;
    this.launcherAngleDeg = 46;
    this.lastFireCooldownSec = 0;
    this.prevD8High = false;

    this.simTimeSec = 0;
    this.stepCount = 0;
    this.motorTempC = 26.0;
    this.stressPct = 0;
    this.structuralStatus = 'OK';
    this.wheelOmegaL = 0;
    this.wheelOmegaR = 0;
    this.prevLinVel = { x: 0, y: 0, z: 0 };
    this.pidIntegral = 0;
    this.pidPrevError = 0;
    this.wheelThrottle = [0, 0];
    this.lineBar = [0, 0, 0, 0, 0];
    this.firmwareRunning = false;
    this.lastKnownError = 0;
    this.lineLostSec = 0;
    this.seesaws = [];
    this.laps = this.newLaps();
    this.rampMaxHeightMm = 0;

    const floor = FLOOR_MATERIALS[this.config.floorMaterial];
    const totalMassKg = computeRobotMassGrams(this.config) / 1000;

    let spawnX = 0;
    let spawnY = 0.025;
    let spawnZ = 0;
    let spawnYaw = 0;

    if (this.config.scenario === 'line_follower') {
      const { board, tiles } = getTrackLayout(this.track());
      const [halfX, halfZ] = [board.width / 2000, board.depth / 2000];
      const floorDesc = RAPIER.ColliderDesc.cuboid(halfX, 0.02, halfZ)
        .setTranslation(0, -0.02, 0)
        .setFriction(0.05)
        .setRestitution(0.05);
      world.createCollider(floorDesc);

      // Perimeter safety curbs
      const wallSpecs: Array<[number, number, number, number, number, number]> = [
        [0, 0.03, -halfZ - 0.01, halfX + 0.02, 0.04, 0.015],
        [0, 0.03, halfZ + 0.01, halfX + 0.02, 0.04, 0.015],
        [-halfX - 0.01, 0.03, 0, 0.015, 0.04, halfZ + 0.02],
        [halfX + 0.01, 0.03, 0, 0.015, 0.04, halfZ + 0.02],
      ];
      for (const [x, y, z, hx, hy, hz] of wallSpecs) {
        world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z));
      }

      const { side, height } = TRACK_OBSTACLE_MM;
      for (const { x, z, yawRad, y = 0 } of getTrackLayout(this.track()).obstacles) {
        world.createCollider(
          RAPIER.ColliderDesc.cuboid(side / 2000, height / 2000, side / 2000)
            .setTranslation(x / 1000, y / 1000 + height / 2000, z / 1000)
            .setRotation({ x: 0, y: Math.sin(yawRad / 2), z: 0, w: Math.cos(yawRad / 2) }),
        );
      }

      // Rampa: subida, topo e descida em um bloco só. A linha passa por cima.
      // A ponta fica enterrada e entra mais suave: no nível do piso, a aresta prende o robô.
      const ramp = TRACK_RAMP_MM;
      const foot = ramp.top / 2 + ramp.slope;
      const corners = [-1, 1].flatMap((side) =>
        [
          [-foot - 25, -5],
          [-foot + 25, 3],
          [-ramp.top / 2, ramp.height],
          [ramp.top / 2, ramp.height],
          [foot - 25, 3],
          [foot + 25, -5],
        ].flatMap(([z, y]) => [
          (side * ramp.width) / 2000,
          y / 1000,
          z / 1000,
        ]),
      );
      for (const { x, z, yawRad } of getTrackLayout(this.track()).ramps) {
        world.createCollider(
          RAPIER.ColliderDesc.convexHull(new Float32Array(corners))!
            .setTranslation(x / 1000, 0, z / 1000)
            .setRotation({ x: 0, y: Math.sin(yawRad / 2), z: 0, w: Math.cos(yawRad / 2) })
            .setFriction(0.05),
        );
      }

      if (tiles) this.seesaws = buildTiles(world, tiles);

      const { room } = getTrackLayout(this.track());
      if (room) {
        for (const { x, z, size } of roomWalls(room)) {
          world.createCollider(
            RAPIER.ColliderDesc.cuboid(size[0] / 2000, size[1] / 2000, size[2] / 2000)
              .setTranslation(x / 1000, size[1] / 2000, z / 1000)
              .setFriction(0.05),
          );
        }
        for (const { id, kind, xMm, zMm } of placeVictims(room, this.config.victimRound)) {
          const body = world.createRigidBody(
            RAPIER.RigidBodyDesc.dynamic()
              .setTranslation(xMm / 1000, VICTIM.radiusMm / 1000, zMm / 1000)
              .setLinearDamping(0.8)
              // O centro de massa deslocado faz a esfera parar logo, em vez de rolar pela sala
              .setAngularDamping(6)
              .setCcdEnabled(true),
          );
          const collider = world.createCollider(
            RAPIER.ColliderDesc.ball(VICTIM.radiusMm / 1000).setMass(VICTIM.grams / 1000).setFriction(0.5).setRestitution(0.15),
            body,
          );
          this.victims.push({ id, kind, body, collider, held: false, rescued: null, restSec: 0 });
        }
      }

      const start = getTrackStartPose(this.track());
      spawnX = start.xMm / 1000;
      spawnY = 0.022;
      spawnZ = start.zMm / 1000;
      spawnYaw = start.yawRad;
    } else if (this.config.scenario === 'torque_ramp') {
      const theta = (Math.max(0, Math.min(35, this.config.rampAngleDeg)) * Math.PI) / 180;
      const thick = 0.04;
      const halfThick = thick / 2;

      // Flat launch pad: z in [0.05, 0.85]
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(RAMP_WIDTH_M / 2, halfThick, 0.4)
          .setTranslation(0, -halfThick, RAMP_START_Z_M + 0.4)
          .setFriction(0.05),
      );

      // Smooth entry transition ramp (half-angle bevel) so wheels transition cleanly onto steep ramps
      if (theta > 0.08) {
        const entryTheta = theta * 0.5;
        const entryLen = 0.09;
        world.createCollider(
          RAPIER.ColliderDesc.cuboid(RAMP_WIDTH_M / 2, halfThick, entryLen / 2)
            .setTranslation(
              0,
              (entryLen / 2) * Math.sin(entryTheta) - halfThick * Math.cos(entryTheta) - 0.004,
              RAMP_START_Z_M + 0.03 - (entryLen / 2) * Math.cos(entryTheta),
            )
            .setRotation({ x: Math.sin(entryTheta / 2), y: 0, z: 0, w: Math.cos(entryTheta / 2) })
            .setFriction(0.02),
        );
      }

      // Inclined ramp slab rotated around +X by +theta (so -Z climbs UP!)
      const halfLen = RAMP_LENGTH_M / 2;
      const rampCenterY = halfLen * Math.sin(theta) - halfThick * Math.cos(theta);
      const rampCenterZ = RAMP_START_Z_M - halfLen * Math.cos(theta) - halfThick * Math.sin(theta);
      const qx = Math.sin(theta / 2);
      const qw = Math.cos(theta / 2);
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(RAMP_WIDTH_M / 2, halfThick, halfLen)
          .setTranslation(0, rampCenterY, rampCenterZ)
          .setRotation({ x: qx, y: 0, z: 0, w: qw })
          .setFriction(0.05),
      );

      // Summit flat platform
      const topY = RAMP_LENGTH_M * Math.sin(theta);
      const topZStart = RAMP_START_Z_M - RAMP_LENGTH_M * Math.cos(theta);
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(RAMP_WIDTH_M / 2, halfThick, 0.35)
          .setTranslation(0, topY - halfThick, topZStart - 0.35)
          .setFriction(0.08),
      );

      // Side guard rails so robot doesn't fall laterally off the ramp
      for (const side of [-1, 1]) {
        world.createCollider(
          RAPIER.ColliderDesc.cuboid(0.015, 0.25, 1.3).setTranslation(
            side * (RAMP_WIDTH_M / 2 + 0.015),
            0.25,
            -0.35,
          ),
        );
      }
      // Back stop wall behind launch pad
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(RAMP_WIDTH_M / 2, 0.08, 0.02).setTranslation(0, 0.06, 0.86),
      );

      spawnX = 0;
      spawnY = 0.024;
      spawnZ = 0.44;
      spawnYaw = 0;
    } else if (this.config.scenario === 'sumo_push') {
      // sumo_push: Raised circular Mini-Sumo Dohyo (r = 0.48 m, h = 0.04 m) + outer catch floor
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(1.4, 0.02, 1.4)
          .setTranslation(0, -0.02, 0)
          .setFriction(0.5),
      );
      world.createCollider(
        RAPIER.ColliderDesc.cylinder(SUMO_DOHYO_HEIGHT_M / 2, SUMO_DOHYO_RADIUS_M)
          .setTranslation(0, SUMO_DOHYO_HEIGHT_M / 2, 0)
          .setFriction(0.05),
      );

      // Weighted opponent/test crate in front of the robot
      const boxMassKg = Math.max(0.08, this.config.sumoBoxMassGrams / 1000);
      const rival = SUMO_RIVALS[this.config.sumoRival ?? 'box'];
      const isRobot = rival.id !== 'box';
      let rivalYaw = 0;
      if (isRobot) {
        const start = RIVAL_STARTS[this.sumoRound++ % RIVAL_STARTS.length];
        this.sumoBoxStart = { x: start.x, z: start.z };
        rivalYaw = start.yawRad;
        this.rivalBrain = new SumoBrain(rival);
        this.ownBrain = new SumoBrain(SUMO_RIVALS.competidor);
      }
      const boxBodyDesc = RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(this.sumoBoxStart.x, SUMO_DOHYO_HEIGHT_M + (isRobot ? RIVAL_HALF_HEIGHT_M : 0.046), this.sumoBoxStart.z)
        .setRotation({ x: 0, y: Math.sin(rivalYaw / 2), z: 0, w: Math.cos(rivalYaw / 2) })
        .setLinearDamping(isRobot ? 0.35 : 0.6)
        .setAngularDamping(2.0);
      const boxBody = world.createRigidBody(boxBodyDesc);
      // As rodas do robô entram como força; o casco desliza, igual ao robô do aluno
      const boxColliderDesc = (
        isRobot
          ? miniSumoCollider().setFriction(0.02)
          : RAPIER.ColliderDesc.cuboid(0.055, 0.045, 0.055).setFriction(Math.min(1.1, floor.frictionMu * 0.72))
      )
        .setMass(boxMassKg)
        .setRestitution(0.08);
      world.createCollider(boxColliderDesc, boxBody);
      this.sumoBoxBody = boxBody;

      spawnX = 0;
      spawnY = SUMO_DOHYO_HEIGHT_M + 0.024;
      spawnZ = 0.25;
      spawnYaw = 0;
    } else if (this.config.scenario === 'ftc_modular') {
      // FTC BIOBUZZ-inspired 2.2m x 2.2m EVA foam mat arena with elevated scoring truss,
      // 6 dynamic yellow wiffle balls, and a patrolling Mecanum blocking defender (Team 17176)!
      const halfA = FTC_ARENA_SIZE_M / 2;
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(halfA, 0.02, halfA)
          .setTranslation(0, -0.02, 0)
          .setFriction(0.06)
          .setRestitution(0.2),
      );
      // Perimeter arena walls
      const walls: Array<[number, number, number, number, number, number]> = [
        [0, 0.09, -halfA - 0.02, halfA + 0.04, 0.09, 0.02],
        [0, 0.09, halfA + 0.02, halfA + 0.04, 0.09, 0.02],
        [-halfA - 0.02, 0.09, 0, 0.02, 0.09, halfA + 0.04],
        [halfA + 0.02, 0.09, 0, 0.02, 0.09, halfA + 0.04],
      ];
      for (const [x, y, z, hx, hy, hz] of walls) {
        world.createCollider(
          RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRestitution(0.35),
        );
      }

      // Elevated scoring truss legs + backboard behind the Red & Blue baskets
      for (const lx of [-0.58, 0.58]) {
        world.createCollider(
          RAPIER.ColliderDesc.cuboid(0.025, 0.34, 0.025).setTranslation(lx, 0.34, FTC_TRUSS_Z_M),
        );
      }
      world.createCollider(
        RAPIER.ColliderDesc.cuboid(0.62, 0.22, 0.018)
          .setTranslation(0, 0.52, FTC_TRUSS_Z_M - 0.14)
          .setRestitution(0.3),
      );

      // 6 dynamic yellow wiffle balls scattered on the field
      const ballCoords: Array<[number, number]> = [
        [-0.55, 0.12],
        [-0.42, 0.32],
        [0.48, 0.25],
        [0.62, -0.05],
        [-0.18, 0.58],
        [0.24, 0.62],
      ];
      ballCoords.forEach(([bx, bz], idx) => {
        const bDesc = RAPIER.RigidBodyDesc.dynamic()
          .setTranslation(bx, FTC_BALL_RADIUS_M + 0.005, bz)
          .setLinearDamping(0.35)
          .setAngularDamping(0.45);
        const body = world.createRigidBody(bDesc);
        world.createCollider(
          RAPIER.ColliderDesc.ball(FTC_BALL_RADIUS_M)
            .setMass(0.028)
            .setFriction(0.4)
            .setRestitution(0.55),
          body,
        );
        this.ftcBalls.push({ id: idx + 1, body, scored: false, launched: false });
      });

      // Dynamic patrolling defender robot (Team 17176 low Mecanum chassis)
      const oppBody = world.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic()
          .setTranslation(0.18, 0.032, -0.18)
          .setLinearDamping(1.2)
          .setAngularDamping(4.0),
      );
      world.createCollider(
        RAPIER.ColliderDesc.roundCuboid(0.11, 0.022, 0.11, 0.008)
          .setMass(0.65)
          .setFriction(0.25)
          .setRestitution(0.12),
        oppBody,
      );
      this.ftcOpponentBody = oppBody;

      spawnX = -0.32;
      spawnY = 0.042;
      spawnZ = 0.44;
      spawnYaw = 0;
    }

    // Dynamic Robot Rigid Body
    const halfY = Math.sin(spawnYaw / 2);
    const cosY = Math.cos(spawnYaw / 2);
    const robotDesc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(spawnX, spawnY, spawnZ)
      .setRotation({ x: 0, y: halfY, z: 0, w: cosY })
      .setLinearDamping(0.35)
      .setAngularDamping(3.8)
      .setCcdEnabled(true);
    const robotBody = world.createRigidBody(robotDesc);

    // Rounded wheel-hull collider so robot glides smoothly onto steep ramp transitions without snagging
    const isFtc = this.config.scenario === 'ftc_modular';
    const asm = this.config.compiledAssembly;
    const halfW = asm
      ? Math.max(0.045, Math.min(0.13, asm.bboxSizeMm[0] / 2000))
      : isFtc
        ? 0.105
        : 0.054;
    const halfH = asm
      ? Math.max(0.011, Math.min(0.04, asm.bboxSizeMm[1] / 2200))
      : isFtc
        ? 0.032
        : 0.011;
    const halfD = asm
      ? Math.max(0.045, Math.min(0.13, asm.bboxSizeMm[2] / 2000))
      : isFtc
        ? 0.115
        : 0.07;
    const isSumo = this.config.scenario === 'sumo_push';
    const robotCollider = RAPIER.ColliderDesc.roundCuboid(halfW, halfH, halfD, 0.008)
      .setMass(isFtc && !asm ? totalMassKg + 0.42 : totalMassKg)
      .setFriction(0.02)
      .setRestitution(0.04)
      // No sumô esta caixa só dá a massa; quem encosta é o contorno.
      .setSensor(isSumo);
    world.createCollider(robotCollider, robotBody);
    this.robotBody = robotBody;
    this.hullParts = [];
    this.hullHalfHeightM = halfH + 0.008;
    if (isSumo) this.applyHull();

    this.lastTelemetry = this.sampleTelemetry(
      [0, 0],
      0.04,
      BATTERY_PRESETS[this.config.batteryId].nominalVoltageV,
      0,
      false,
      this.config.scenario === 'line_follower'
        ? sampleIrSensorArray(
            spawnX * 1000,
            spawnZ * 1000,
            spawnYaw,
            0,
            0,
            this.track(),
          )
        : null,
    );
  }

  step(
    dtSec: number,
    manualInput?: ManualControlInput,
    firmware?: FirmwareStep,
  ): ArenaTelemetry {
    if (!this.world || !this.robotBody) return this.lastTelemetry;

    const fixedDt = 1 / 60;
    const subSteps = Math.max(1, Math.min(4, Math.round(dtSec / fixedDt)));
    for (let s = 0; s < subSteps; s++) {
      this.stepFixed(fixedDt, manualInput, firmware);
    }
    return this.lastTelemetry;
  }

  /** Onde a esfera está em relação ao centro da garra, em mm: para o lado, para cima e para a frente. */
  private fromGrip(body: RAPIER.RigidBody): Vec3 {
    const { gripper, robotBody } = this;
    if (!gripper || !robotBody) return { x: Infinity, y: Infinity, z: Infinity };
    const [p, q, o] = [robotBody.translation(), robotBody.rotation(), body.translation()];
    const back = { x: -q.x, y: -q.y, z: -q.z, w: q.w };
    const local = rotateVecByQuat({ x: o.x - p.x, y: o.y - p.y, z: o.z - p.z }, back);
    return { x: local.x * 1000, y: (local.y + ROBOT_REST_M) * 1000 - gripper.heightMm, z: -local.z * 1000 - gripper.aheadMm };
  }

  private between(): VictimEntry | undefined {
    const held = this.victims.find((v) => v.held);
    if (held || !this.gripper) return held;
    const side = (this.gripper.gapMm - 2 * VICTIM.radiusMm) / 2 + 2;
    return this.victims.find((v) => {
      if (v.rescued) return false;
      const d = this.fromGrip(v.body);
      return Math.abs(d.x) <= side && Math.abs(d.y) <= GRIP_REACH_MM && Math.abs(d.z) <= GRIP_REACH_MM;
    });
  }

  /** Fecha e abre a garra: a esfera presa segue os dedos; solta, volta a cair e rolar. */
  private moveGripper(next: FirmwarePinBridgeInput['gripper']): void {
    const robot = this.robotBody!;
    this.gripper = next;
    const width = 2 * VICTIM.radiusMm;
    const victim = this.between();
    if (!victim) return;
    if (victim.held && (!next || next.gapMm > width + 4)) {
      victim.held = false;
      victim.body.setBodyType(RAPIER.RigidBodyType.Dynamic, true);
      victim.collider.setEnabled(true);
      const v = robot.linvel();
      victim.body.setLinvel({ x: v.x, y: 0, z: v.z }, true);
      victim.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      robot.setAdditionalMass(0, true);
    } else if (!victim.held && next && next.gapMm <= width + 1) {
      victim.held = true;
      victim.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true);
      // Presa, ela não esbarra no próprio robô nem aparece no ultrassom
      victim.collider.setEnabled(false);
      robot.setAdditionalMass(VICTIM.grams / 1000, true);
    }
    if (!victim.held || !next) return;
    const [p, q] = [robot.translation(), robot.rotation()];
    const at = rotateVecByQuat({ x: 0, y: next.heightMm / 1000 - ROBOT_REST_M, z: -next.aheadMm / 1000 }, q);
    victim.body.setNextKinematicTranslation({ x: p.x + at.x, y: Math.max(VICTIM.radiusMm / 1000, p.y + at.y), z: p.z + at.z });
  }

  /** Resgate vale quando a esfera está inteira na área, parada e fora da garra. O juiz então a retira. */
  private judgeVictims(dt: number): void {
    const { room } = getTrackLayout(this.track());
    if (!room) return;
    for (const v of this.victims) {
      if (v.rescued) continue;
      const [p, vel] = [v.body.translation(), v.body.linvel()];
      const zone = v.held ? null : zoneOf(room, p.x * 1000, p.z * 1000, VICTIM.radiusMm);
      v.restSec = zone && p.y < 0.03 && Math.hypot(vel.x, vel.y, vel.z) < 0.05 ? v.restSec + dt : 0;
      if (v.restSec < 0.3) continue;
      v.rescued = zone;
      v.collider.setEnabled(false);
      v.body.setBodyType(RAPIER.RigidBodyType.Fixed, true);
    }
  }

  private victimViews(): ArenaObject[] {
    return this.victims.map(({ id, kind, body, held, rescued }) => {
      const [p, q] = [body.translation(), body.rotation()];
      return { id, kind, radiusMm: VICTIM.radiusMm, posMm: [p.x * 1000, p.y * 1000, p.z * 1000], quat: [q.x, q.y, q.z, q.w], held, rescued };
    });
  }

  private stepFixed(
    dt: number,
    manualInput?: ManualControlInput,
    firmware?: FirmwareStep,
  ): void {
    if (!this.world || !this.robotBody) return;
    if (this.lastFireCooldownSec > 0) {
      this.lastFireCooldownSec = Math.max(0, this.lastFireCooldownSec - dt);
    }

    const motor = this.config.driveTrain?.motor ?? MOTOR_PRESETS[this.config.motorId];
    const battery = BATTERY_PRESETS[this.config.batteryId];
    const material = CHASSIS_MATERIALS[this.config.chassisMaterial];
    const floor = FLOOR_MATERIALS[this.config.floorMaterial];
    const isFtc = this.config.scenario === 'ftc_modular';
    const carriedKg = this.victims.some((v) => v.held) ? VICTIM.grams / 1000 : 0;
    const totalMassKg = computeRobotMassGrams(this.config) / 1000 + (isFtc ? 0.42 : 0) + carriedKg;

    const pos = this.robotBody.translation();
    const q = this.robotBody.rotation();
    const vel = this.robotBody.linvel();
    const angVel = this.robotBody.angvel();

    const fwd = rotateVecByQuat({ x: 0, y: 0, z: -1 }, q);
    const right = rotateVecByQuat({ x: 1, y: 0, z: 0 }, q);
    const up = rotateVecByQuat({ x: 0, y: 1, z: 0 }, q);

    // Yaw heading around Y (0 faces -Z)
    const yawRad = Math.atan2(-fwd.x, -fwd.z);
    const trackWidthM = (this.config.driveTrain?.trackWidthMm ?? 118) / 1000;
    const wheelRadiusM = motor.wheelRadiusMm / 1000;

    const vFwd = dot(vel, fwd);
    const vLat = dot(vel, right);
    const omegaYaw = dot(angVel, up);

    // Wheel angular velocities from chassis kinematics (positive omegaYaw = CCW/left turn -> right wheel faster)
    const vLeft = vFwd - omegaYaw * (trackWidthM / 2);
    const vRight = vFwd + omegaYaw * (trackWidthM / 2);
    this.wheelOmegaL = vLeft / wheelRadiusM;
    this.wheelOmegaR = vRight / wheelRadiusM;

    // Sample IR array in line_follower scenario
    let irSample = null;
    if (this.config.scenario === 'line_follower') {
      irSample = sampleIrSensorArray(
        pos.x * 1000,
        pos.z * 1000,
        yawRad,
        this.config.ambientLightNoisePct,
        this.stepCount,
        this.track(),
        // O piloto automático já sabe o caminho: não entra nos braços sem saída
        this.config.controlMode !== 'auto',
      );
      this.lineBar = this.partDetached
        ? [0, 0, 0, 0, 0]
        : sampleLineBar(
            pos.x * 1000,
            pos.z * 1000,
            yawRad,
            this.config.ambientLightNoisePct,
            this.stepCount,
            this.track(),
          );
      if (irSample.onLine) {
        // Guarda o maior desvio recente: numa quina, a última leitura pode já ser pequena
        const fading = this.lastKnownError * 0.85;
        const { lineError } = irSample;
        this.lastKnownError = Math.abs(lineError) >= Math.abs(fading) ? lineError : fading;
      }
      // Track lap completion
      this.laps.update(pos.x * 1000, pos.z * 1000, this.simTimeSec, Math.hypot(vel.x, vel.z));
      for (const seesaw of this.seesaws) seesaw.step(pos.x * 1000, pos.z * 1000, dt);
    }

    if (this.config.scenario === 'sumo_push') {
      this.lineBar = lineBarPositions(pos.x * 1000, pos.z * 1000, yawRad).map(({ x, z }) => {
        const r = Math.hypot(x, z) / 1000;
        return r >= SUMO_EDGE_M[0] && r <= SUMO_EDGE_M[1] ? 0 : 1;
      });
    }

    // Compute left/right motor throttles (-1..+1) + optional Mecanum strafe (-1..+1)
    let leftThrottle = 0;
    let rightThrottle = 0;
    let strafeThrottle = 0;
    const baseThr = Math.max(0.15, Math.min(1.0, this.config.baseThrottlePct / 100));

    const canMecanum = isFtc || this.config.wheelType === 'mecanum';
    if (this.config.controlMode === 'manual') {
      const f = Math.max(-1, Math.min(1, manualInput?.forward ?? 0));
      const t = Math.max(-1, Math.min(1, manualInput?.turn ?? 0));
      strafeThrottle = canMecanum ? Math.max(-1, Math.min(1, manualInput?.strafe ?? 0)) : 0;
      leftThrottle = Math.max(-1, Math.min(1, f + t * 0.65));
      rightThrottle = Math.max(-1, Math.min(1, f - t * 0.65));
      if (manualInput?.fireBall) {
        this.fireFtcBall();
      }
    } else if (this.config.controlMode === 'firmware') {
      const firmwareInput = firmware?.(
        {
          line: this.lineBar,
          distanceCm: sampleSonarCm(
            this.lastTelemetry.frontObstacleDistCm,
            this.config.ambientLightNoisePct,
            this.stepCount,
          ),
          colors:
            this.config.scenario === 'line_follower'
              ? sampleColorPair(
                  pos.x * 1000,
                  pos.z * 1000,
                  yawRad,
                  this.config.ambientLightNoisePct,
                  this.stepCount,
                  this.track(),
                )
              : undefined,
          pose: { xMm: pos.x * 1000, zMm: pos.z * 1000, yawRad },
          pitchDeg: this.lastTelemetry.pitchDeg,
          objects: this.victims.length > 0 ? this.victimViews() : undefined,
          betweenMm: this.between() ? 2 * VICTIM.radiusMm : null,
          seed: this.stepCount,
        },
        dt,
      );
      this.firmwareRunning = Boolean(firmwareInput?.running);
      this.regulatedWheels = Boolean(firmwareInput?.regulated);
      this.moveGripper(firmwareInput?.gripper);
      if (firmwareInput?.running && firmwareInput.wheels) {
        leftThrottle = Math.max(-1, Math.min(1, firmwareInput.wheels.left));
        rightThrottle = Math.max(-1, Math.min(1, firmwareInput.wheels.right));
      } else if (firmwareInput?.running) {
        const fwdCmd = (firmwareInput.d5 ? 1 : 0) - (firmwareInput.d6 ? 1 : 0);
        const turnCmd = firmwareInput.d7 ? 0.65 : 0;
        leftThrottle = Math.max(-1, Math.min(1, fwdCmd * baseThr + turnCmd));
        rightThrottle = Math.max(-1, Math.min(1, fwdCmd * baseThr - turnCmd));
      }
      if (firmwareInput?.running) {
        if (firmwareInput.servoAngleD9 !== null) {
          this.launcherAngleDeg = Math.round(25 + (firmwareInput.servoAngleD9 / 180) * 40);
        }
        if (firmwareInput.d8 && !this.prevD8High && isFtc) {
          this.fireFtcBall();
        }
        this.prevD8High = Boolean(firmwareInput.d8);
      }
    } else if (this.config.scenario === 'line_follower' && irSample) {
      this.lineLostSec = irSample.onLine ? 0 : this.lineLostSec + dt;
      // Sumiu com o robô centrado: é uma falha na linha, então segue reto por um instante
      const inGap = this.lineLostSec < 0.3 && Math.abs(this.lastKnownError) < 0.8;
      const lostError = inGap ? 0 : Math.sign(this.lastKnownError || 1) * 3.5;
      const err = irSample.onLine ? irSample.lineError : lostError;
      this.pidIntegral = Math.max(-12, Math.min(12, this.pidIntegral + err * dt));
      const deriv = (err - this.pidPrevError) / dt;
      this.pidPrevError = err;
      const steer =
        this.config.pidKp * err + this.config.pidKi * this.pidIntegral + this.config.pidKd * deriv * 0.12;
      // Gently slow down on tight curves for realistic high-speed racing line
      const curveSlowdown = Math.max(0.55, 1 - Math.abs(err) * 0.11);
      const effBase = baseThr * curveSlowdown;
      leftThrottle = Math.max(-0.85, Math.min(1.0, effBase + steer));
      rightThrottle = Math.max(-0.85, Math.min(1.0, effBase - steer));
    } else if (this.config.scenario === 'torque_ramp') {
      // Full straight climb command, with tiny centering correction
      const yawErr = Math.atan2(fwd.x, -fwd.z);
      const corr = Math.max(-0.25, Math.min(0.25, yawErr * 0.8));
      leftThrottle = Math.max(-1, Math.min(1, baseThr - corr));
      rightThrottle = Math.max(-1, Math.min(1, baseThr + corr));
    } else if (this.config.scenario === 'sumo_push' && this.ownBrain && this.sumoBoxBody) {
      const { forward, turn } = this.sumoResult
        ? { forward: 0, turn: 0 }
        : this.ownBrain.think({ x: pos.x, z: pos.z, yawRad }, this.sumoBoxBody.translation(), this.simTimeSec);
      leftThrottle = Math.max(-1, Math.min(1, forward * baseThr - turn * 0.5));
      rightThrottle = Math.max(-1, Math.min(1, forward * baseThr + turn * 0.5));
    } else if (this.config.scenario === 'sumo_push') {
      // Charge straight into the weighted crate, stop near dohyo edge so robot stays inside
      const rDist = Math.hypot(pos.x, pos.z);
      if (rDist > SUMO_DOHYO_RADIUS_M - 0.1 && pos.z < -0.15) {
        leftThrottle = 0;
        rightThrottle = 0;
      } else {
        leftThrottle = baseThr;
        rightThrottle = baseThr;
      }
    } else if (this.config.scenario === 'ftc_modular') {
      // Autonomous FTC sequence: drive into scoring range, Mecanum-strafe around defender, fire balls!
      const targetZ = 0.08;
      const zErr = pos.z - targetZ;
      const fwdAuto = Math.max(-0.5, Math.min(0.75, zErr * 1.4));
      leftThrottle = fwdAuto;
      rightThrottle = fwdAuto;
      strafeThrottle = Math.sin(this.simTimeSec * 1.35) * 0.55;
      if (this.simTimeSec > 0.7 && Math.abs(zErr) < 0.25) {
        this.fireFtcBall();
      }
    }

    this.wheelThrottle = [leftThrottle, rightThrottle];

    // Normal force per wheel (accounts for slope inclination via up.y)
    const totalNormalN = Math.max(0.1, totalMassKg * 9.81 * Math.max(0.15, up.y));
    const wheelNormalN = totalNormalN * 0.5;

    // 2-pass battery voltage sag solver (coupled current <-> supply voltage)
    const mL0 = computeMotorOutput(
      motor,
      leftThrottle,
      this.wheelOmegaL,
      battery.nominalVoltageV,
      wheelNormalN,
      floor.frictionMu,
    );
    const mR0 = computeMotorOutput(
      motor,
      rightThrottle,
      this.wheelOmegaR,
      battery.nominalVoltageV,
      wheelNormalN,
      floor.frictionMu,
    );
    const vPass1 = computeBatteryVoltage(battery, mL0.currentA + mR0.currentA);

    const mL = computeMotorOutput(
      motor,
      leftThrottle,
      this.wheelOmegaL,
      vPass1.voltageV,
      wheelNormalN,
      floor.frictionMu,
    );
    const mR = computeMotorOutput(
      motor,
      rightThrottle,
      this.wheelOmegaR,
      vPass1.voltageV,
      wheelNormalN,
      floor.frictionMu,
    );
    const totalCurrentA = Number((mL.currentA + mR.currentA).toFixed(2));
    const battNow = computeBatteryVoltage(battery, totalCurrentA);

    // Apply longitudinal drive force & yaw steering torque (degraded 35% if structural rupture detached nose!)
    const damageFactor = this.partDetached ? 0.65 : 1.0;
    const comOffset = this.config.compiledAssembly?.comOffsetMm ?? [0, 18, 0];
    // Weight transfer factor: low/forward CoM improves front-wedge traction; rearward/high CoM adds pitch-back torque on acceleration/ramps
    const forwardTractionBias = 1 + Math.max(-0.18, Math.min(0.18, (-comOffset[2] / 120) - (comOffset[1] - 18) / 220));
    let netFwdForceN = (mL.driveForceN + mR.driveForceN) * damageFactor * forwardTractionBias;
    let yawTorqueNm = (mR.driveForceN - mL.driveForceN) * (trackWidthM / 2) * 1.45 * damageFactor;
    if (this.regulatedWheels) {
      // Motor com controle de velocidade: em um passo ele passaria da velocidade pedida e o robô tremeria parado.
      // O empurrão para nela. Os outros robôs seguem a curva simples, com que os exemplos foram calibrados.
      const freeSpeedMs =
        ((motor.freeRpm * 2 * Math.PI) / 60) * Math.max(0.2, vPass1.voltageV / motor.nominalVoltageV) * wheelRadiusM;
      const forwardMs = ((leftThrottle + rightThrottle) / 2) * freeSpeedMs;
      const turnRadS = ((rightThrottle - leftThrottle) * freeSpeedMs) / trackWidthM;
      netFwdForceN = withoutOvershoot(netFwdForceN, ((forwardMs - vFwd) * totalMassKg) / dt);
      yawTorqueNm = withoutOvershoot(yawTorqueNm, ((turnRadS - omegaYaw) * this.robotBody.principalInertia().y) / dt);
    }

    // Apply lateral tire grip (or Mecanum holonomic strafe force when Mecanum wheels active!)
    const maxLatForceN = floor.frictionMu * totalNormalN;
    const desiredStrafeVel = strafeThrottle * 0.85;
    const latForceN =
      canMecanum && Math.abs(strafeThrottle) > 0.02
        ? Math.max(-maxLatForceN, Math.min(maxLatForceN, (desiredStrafeVel - vLat) * totalMassKg * 12))
        : Math.max(-maxLatForceN, Math.min(maxLatForceN, -vLat * totalMassKg * 18));

    // Only apply wheel forces when robot wheels are grounded (up.y > 0.4)
    if (up.y > 0.4) {
      const fx = (fwd.x * netFwdForceN + right.x * latForceN) * dt;
      const fy = (fwd.y * netFwdForceN + right.y * latForceN) * dt;
      const fz = (fwd.z * netFwdForceN + right.z * latForceN) * dt;
      this.robotBody.applyImpulse({ x: fx, y: fy, z: fz }, true);
      const pitchBackNm = this.config.compiledAssembly
        ? (netFwdForceN * (Math.max(4, comOffset[1]) / 1000) * 0.14) * (comOffset[2] > 0 ? 1.4 : 0.7)
        : 0;
      this.robotBody.applyTorqueImpulse(
        {
          x: (up.x * yawTorqueNm + right.x * pitchBackNm) * dt,
          y: (up.y * yawTorqueNm + right.y * pitchBackNm) * dt,
          z: (up.z * yawTorqueNm + right.z * pitchBackNm) * dt,
        },
        true,
      );
    }

    // Patrol opponent blocking robot laterally in ftc_modular
    if (isFtc && this.ftcOpponentBody) {
      const opPos = this.ftcOpponentBody.translation();
      const targetOpX = Math.sin(this.simTimeSec * 1.1) * 0.46;
      const vxCmd = Math.max(-0.55, Math.min(0.55, (targetOpX - opPos.x) * 2.2));
      this.ftcOpponentBody.applyImpulse({ x: vxCmd * 0.65 * dt * 6, y: 0, z: 0 }, true);
    }

    this.driveRival(pos, floor.frictionMu, dt);

    // Step Rapier3D physics
    for (let i = 0; i < this.worldSteps; i++) this.world.step();
    this.simTimeSec += dt;
    this.stepCount += 1;
    this.judgeVictims(dt);

    // Check FTC scoring baskets (Red at x=-0.34, Blue at x=+0.34, y~0.42, z=-0.78)
    if (isFtc) {
      for (const b of this.ftcBalls) {
        if (b.scored) continue;
        const bp = b.body.translation();
        const inRed =
          Math.abs(bp.x - -0.34) < 0.22 && bp.y > 0.26 && bp.y < 0.65 && Math.abs(bp.z - FTC_TRUSS_Z_M) < 0.22;
        const inBlue =
          Math.abs(bp.x - 0.34) < 0.22 && bp.y > 0.26 && bp.y < 0.65 && Math.abs(bp.z - FTC_TRUSS_Z_M) < 0.22;
        if (inRed || inBlue) {
          b.scored = true;
          this.ftcScore += 5;
        }
      }
    }

    // Post-step thermal & structural stress evaluation
    const nextVel = this.robotBody.linvel();
    const dv = Math.hypot(
      nextVel.x - this.prevLinVel.x,
      nextVel.y - this.prevLinVel.y,
      nextVel.z - this.prevLinVel.z,
    );
    this.prevLinVel = { x: nextVel.x, y: nextVel.y, z: nextVel.z };

    // Thermal model: I^2 * R heating vs ambient cooling
    const heatGain = totalCurrentA * totalCurrentA * 0.48 * dt;
    const coolLoss = (this.motorTempC - 26.0) * 0.08 * dt;
    this.motorTempC = Math.max(25, Math.min(135, this.motorTempC + heatGain - coolLoss));

    // Impact / pushing force proxy for structural stress
    const dynamicImpactN = totalMassKg * (dv / dt) * 0.35;
    const pushLoadN =
      this.config.scenario === 'sumo_push' && Math.abs(vFwd) < 0.25 ? Math.abs(netFwdForceN) * 2.2 : 0;
    const peakForceN = dynamicImpactN + pushLoadN;
    const instantStress = computeImpactStressPct(peakForceN, material, this.config.chassisThicknessMm);

    // Peak-hold with gentle decay (unless RUPTURA already triggered on cardboard/fragile)
    if (instantStress.stressPct > this.stressPct) {
      this.stressPct = instantStress.stressPct;
    } else if (this.stressPct < 95) {
      this.stressPct = Math.max(0, Number((this.stressPct - 18 * dt).toFixed(1)));
    }
    this.structuralStatus =
      this.stressPct >= 95 ? 'RUPTURA' : this.stressPct >= 55 ? 'ATENCAO' : 'OK';

    // Real physical detachment: when RUPTURA first occurs, snap off front bumper/IR bar as a flying dynamic Rapier3D rigid body!
    if (this.structuralStatus === 'RUPTURA' && !this.partDetached && this.world && this.robotBody) {
      this.partDetached = true;
      const rPos = this.robotBody.translation();
      const rQ = this.robotBody.rotation();
      const rFwd = rotateVecByQuat({ x: 0, y: 0, z: -1 }, rQ);
      const rRight = rotateVecByQuat({ x: 1, y: 0, z: 0 }, rQ);
      const rUp = rotateVecByQuat({ x: 0, y: 1, z: 0 }, rQ);

      const fragDesc = RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(
          rPos.x + rFwd.x * 0.082 + rUp.x * 0.016,
          rPos.y + rFwd.y * 0.082 + rUp.y * 0.016,
          rPos.z + rFwd.z * 0.082 + rUp.z * 0.016,
        )
        .setRotation(rQ)
        .setLinvel(
          rFwd.x * -0.4 + rRight.x * 0.45 + rUp.x * 1.25,
          rFwd.y * -0.4 + rRight.y * 0.45 + rUp.y * 1.25,
          rFwd.z * -0.4 + rRight.z * 0.45 + rUp.z * 1.25,
        )
        .setAngvel({ x: 8.5, y: 5.2, z: -6.8 })
        .setLinearDamping(0.35)
        .setAngularDamping(0.6);
      const fragBody = this.world.createRigidBody(fragDesc);
      this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(0.044, 0.009, 0.014)
          .setMass(0.024)
          .setFriction(0.55)
          .setRestitution(0.42),
        fragBody,
      );
      this.brokenPartBody = fragBody;
    }

    this.lastTelemetry = this.sampleTelemetry(
      [mL.torqueKgCm, mR.torqueKgCm],
      totalCurrentA,
      battNow.voltageV,
      battNow.sagPct,
      mL.slipping || mR.slipping,
      irSample,
    );
  }

  /** Move o robô adversário com a mesma aderência do piso que vale para o robô do aluno. */
  private driveRival(foe: Vec3, frictionMu: number, dt: number): void {
    const body = this.sumoBoxBody;
    if (!this.rivalBrain || !body) return;
    const at = body.translation();
    if (!this.sumoResult) {
      const out = (p: Vec3) => Math.hypot(p.x, p.z) > SUMO_DOHYO_RADIUS_M + 0.02 || p.y < SUMO_DOHYO_HEIGHT_M;
      if (out(at)) this.sumoResult = 'won';
      else if (out(foe)) this.sumoResult = 'lost';
    }
    const q = body.rotation();
    const up = rotateVecByQuat({ x: 0, y: 1, z: 0 }, q);
    if (this.sumoResult || up.y < 0.6) return;

    const preset = SUMO_RIVALS[this.config.sumoRival ?? 'box'];
    const fwd = rotateVecByQuat({ x: 0, y: 0, z: -1 }, q);
    const right = rotateVecByQuat({ x: 1, y: 0, z: 0 }, q);
    const { forward, turn } = this.rivalBrain.think(
      { x: at.x, z: at.z, yawRad: Math.atan2(-fwd.x, -fwd.z) },
      foe,
      this.simTimeSec,
    );
    const mass = body.mass();
    const grip = frictionMu * mass * 9.81;
    const limit = (value: number, max: number) => Math.max(-max, Math.min(max, value));
    const vel = body.linvel();
    const push = limit((forward * preset.speedMs - dot(vel, fwd)) * mass * 12, grip) * dt;
    const hold = limit(-dot(vel, right) * mass * 18, grip) * dt;
    body.applyImpulse(
      { x: fwd.x * push + right.x * hold, y: fwd.y * push + right.y * hold, z: fwd.z * push + right.z * hold },
      true,
    );
    const inertia = (mass * 0.11 * 0.11) / 6;
    const spin = limit((turn * preset.turnRadS - body.angvel().y) * inertia * 18, grip * 0.05) * dt;
    body.applyTorqueImpulse({ x: 0, y: spin, z: 0 }, true);
  }

  private sampleTelemetry(
    motorTorqueKgCm: [number, number],
    totalCurrentA: number,
    batteryVoltageV: number,
    voltageSagPct: number,
    wheelSlip: boolean,
    irSample: ReturnType<typeof sampleIrSensorArray> | null,
  ): ArenaTelemetry {
    const pos = this.robotBody?.translation() ?? { x: 0, y: 0, z: 0 };
    const q = this.robotBody?.rotation() ?? { x: 0, y: 0, z: 0, w: 1 };
    const vel = this.robotBody?.linvel() ?? { x: 0, y: 0, z: 0 };
    const fwd = rotateVecByQuat({ x: 0, y: 0, z: -1 }, q);

    const yawDeg = Number(((Math.atan2(-fwd.x, -fwd.z) * 180) / Math.PI).toFixed(1));
    const pitchDeg = Number(((Math.asin(Math.max(-1, Math.min(1, fwd.y))) * 180) / Math.PI).toFixed(1));
    const speedMs = Number(Math.hypot(vel.x, vel.y, vel.z).toFixed(2));
    const totalMassGrams = Number(
      (computeRobotMassGrams(this.config) + (this.config.scenario === 'ftc_modular' ? 420 : 0)).toFixed(1),
    );
    const thermalOverload = this.motorTempC >= 80;

    // Ramp progress
    const heightMm = Math.max(0, Math.round((pos.y - 0.022) * 1000));
    if (heightMm > this.rampMaxHeightMm) {
      this.rampMaxHeightMm = heightMm;
    }
    const targetSummitMm = Math.round(
      RAMP_LENGTH_M * Math.sin((this.config.rampAngleDeg * Math.PI) / 180) * 1000,
    );
    const rampClimbed =
      this.config.scenario === 'torque_ramp' &&
      targetSummitMm > 20 &&
      this.rampMaxHeightMm >= targetSummitMm * 0.85;

    // Sumo crate progress
    let sumoBoxPosMm: [number, number, number] | null = null;
    let sumoBoxQuat: [number, number, number, number] | null = null;
    let sumoBoxPushedOut = false;
    let sumoBoxDisplacementMm = 0;
    if (this.sumoBoxBody) {
      const bp = this.sumoBoxBody.translation();
      const bq = this.sumoBoxBody.rotation();
      sumoBoxPosMm = [
        Number((bp.x * 1000).toFixed(1)),
        Number((bp.y * 1000).toFixed(1)),
        Number((bp.z * 1000).toFixed(1)),
      ];
      sumoBoxQuat = [bq.x, bq.y, bq.z, bq.w];
      sumoBoxDisplacementMm = Math.round(Math.hypot(bp.x - this.sumoBoxStart.x, bp.z - this.sumoBoxStart.z) * 1000);
      sumoBoxPushedOut =
        Math.hypot(bp.x, bp.z) > SUMO_DOHYO_RADIUS_M + 0.02 || bp.y < SUMO_DOHYO_HEIGHT_M;
    }

    let statusMessage = 'Simulação pronta';
    if (this.structuralStatus === 'RUPTURA') {
      statusMessage = `RUPTURA ESTRUTURAL (${CHASSIS_MATERIALS[this.config.chassisMaterial].name} ${this.config.chassisThicknessMm} mm)!`;
    } else if (thermalOverload) {
      statusMessage = 'SOBRECARGA TÉRMICA — Motor em Stall!';
    } else if (this.config.scenario === 'line_follower') {
      if (this.config.controlMode === 'firmware' && !this.firmwareRunning) {
        statusMessage = 'Código parado: ligue o código para o robô andar';
      } else if (this.laps.backwards) {
        statusMessage = 'Andando no sentido contrário';
      } else if (this.laps.skipped) {
        statusMessage = this.laps instanceof TileRun ? 'Fora da sequência de ladrilhos: falha de progresso' : 'Cortou caminho: esta volta não vale';
      } else if (this.config.controlMode === 'firmware') {
        statusMessage = irSample?.onLine ? 'Seu código está na linha' : 'Seu código saiu da linha';
      } else statusMessage = irSample?.onLine
        ? `Seguindo linha · Erro PID ${irSample.lineError >= 0 ? '+' : ''}${irSample.lineError.toFixed(2)}`
        : 'Fora da linha — buscando pista';
    } else if (this.config.scenario === 'torque_ramp') {
      statusMessage = rampClimbed
        ? `TOPO ALCANÇADO (${this.config.rampAngleDeg}° · ${totalMassGrams} g)!`
        : wheelSlip
          ? `Derrapando na rampa (${this.config.rampAngleDeg}°)`
          : `Subindo rampa ${this.config.rampAngleDeg}° (${this.rampMaxHeightMm} mm)`;
    } else if (this.config.scenario === 'sumo_push') {
      if (this.rivalBrain) {
        statusMessage =
          this.sumoResult === 'won'
            ? 'Você venceu: o adversário saiu do dojô'
            : this.sumoResult === 'lost'
              ? 'Você perdeu: seu robô saiu do dojô'
              : this.config.controlMode === 'firmware' && !this.firmwareRunning
                ? 'Código parado: ligue o código para lutar'
                : `Luta em andamento · adversário de ${this.config.sumoBoxMassGrams} g`;
      } else statusMessage = sumoBoxPushedOut
        ? `CAIXA DE ${this.config.sumoBoxMassGrams} g EXPULSA DO DOJÔ!`
        : `Empurrando caixa ${this.config.sumoBoxMassGrams} g (${sumoBoxDisplacementMm} mm)`;
    } else if (this.config.scenario === 'ftc_modular') {
      statusMessage =
        this.config.controlMode === 'firmware'
          ? `FTC AVR Firmware · Placar ${this.ftcScore} pts · Lançador ${this.launcherAngleDeg}°`
          : `Arena FTC Mecanum · Placar ${this.ftcScore} pts · Lançador ${this.launcherAngleDeg}°`;
    }

    const ftcBalls: FtcBallTelemetry[] = this.ftcBalls.map((b) => {
      const bp = b.body.translation();
      return {
        id: b.id,
        posMm: [
          Number((bp.x * 1000).toFixed(1)),
          Number((bp.y * 1000).toFixed(1)),
          Number((bp.z * 1000).toFixed(1)),
        ],
        scored: b.scored,
      };
    });
    const oppPos = this.ftcOpponentBody?.translation();
    const oppQuat = this.ftcOpponentBody?.rotation();
    const ftcOpponentPosMm: [number, number, number] | null = oppPos
      ? [
          Number((oppPos.x * 1000).toFixed(1)),
          Number((oppPos.y * 1000).toFixed(1)),
          Number((oppPos.z * 1000).toFixed(1)),
        ]
      : null;
    const ftcOpponentQuat: [number, number, number, number] | null = oppQuat
      ? [oppQuat.x, oppQuat.y, oppQuat.z, oppQuat.w]
      : null;

    const brokenPos = this.brokenPartBody?.translation();
    const brokenQ = this.brokenPartBody?.rotation();
    const brokenPartPosMm: [number, number, number] | null = brokenPos
      ? [
          Number((brokenPos.x * 1000).toFixed(1)),
          Number((brokenPos.y * 1000).toFixed(1)),
          Number((brokenPos.z * 1000).toFixed(1)),
        ]
      : null;
    const brokenPartQuat: [number, number, number, number] | null = brokenQ
      ? [brokenQ.x, brokenQ.y, brokenQ.z, brokenQ.w]
      : null;

    // Live virtual HC-SR04 forward obstacle distance (cm) for Closed-Loop AVR HIL!
    let frontObstacleDistCm = 140;
    if (this.config.scenario === 'sumo_push' && this.sumoBoxBody) {
      const bp = this.sumoBoxBody.translation();
      const dx = bp.x - pos.x;
      const dz = bp.z - pos.z;
      const along = dx * fwd.x + dz * fwd.z;
      const lat = Math.abs(dx * -fwd.z + dz * fwd.x);
      const onDohyo = Math.hypot(bp.x, bp.z) <= SUMO_DOHYO_RADIUS_M + 0.02;
      if (onDohyo && along > 0 && lat < 0.14) {
        frontObstacleDistCm = Math.max(2, Math.min(200, Math.round((along - 0.13) * 100)));
      }
    } else if (this.config.scenario === 'ftc_modular') {
      let minM = 1.8;
      if (this.ftcOpponentBody) {
        const op = this.ftcOpponentBody.translation();
        const dx = op.x - pos.x;
        const dz = op.z - pos.z;
        const along = dx * fwd.x + dz * fwd.z;
        const lat = Math.abs(dx * -fwd.z + dz * fwd.x);
        if (along > 0 && lat < 0.22) {
          minM = Math.min(minM, Math.max(0.02, along - 0.22));
        }
      }
      if (fwd.z < -0.2) {
        const distToWall = Math.max(0.02, (pos.z - -FTC_ARENA_SIZE_M / 2) / -fwd.z - 0.14);
        minM = Math.min(minM, distToWall);
      }
      frontObstacleDistCm = Math.max(2, Math.min(200, Math.round(minM * 100)));
    } else {
      frontObstacleDistCm = this.config.scenario === 'line_follower' ? this.sonarDistanceCm(pos, fwd) : 85;
    }

    return {
      simTimeSec: Number(this.simTimeSec.toFixed(2)),
      posMm: [
        Number((pos.x * 1000).toFixed(1)),
        Number((pos.y * 1000).toFixed(1)),
        Number((pos.z * 1000).toFixed(1)),
      ],
      quat: [q.x, q.y, q.z, q.w],
      yawDeg,
      pitchDeg,
      speedMs,
      wheelAngularVelRadS: [Number(this.wheelOmegaL.toFixed(2)), Number(this.wheelOmegaR.toFixed(2))],
      motorTorqueKgCm,
      totalCurrentA,
      batteryVoltageV,
      voltageSagPct,
      motorTempC: Number(this.motorTempC.toFixed(1)),
      thermalOverload,
      wheelSlip,
      totalMassGrams,
      stressPct: this.stressPct,
      structuralStatus: this.structuralStatus,
      wheelThrottle: this.wheelThrottle,
      lineBar: this.lineBar,
      irSensors: this.partDetached ? [0, 0, 0, 0, 0, 0, 0, 0] : (irSample?.irSensors ?? [0, 0, 0, 0, 0, 0, 0, 0]),
      irBinary: this.partDetached
        ? [false, false, false, false, false, false, false, false]
        : (irSample?.irBinary ?? [false, false, false, false, false, false, false, false]),
      lineError: this.partDetached ? 0 : (irSample?.lineError ?? 0),
      onLine: this.partDetached ? false : (irSample?.onLine ?? false),
      lapCount: this.laps.lapTimesSec.length,
      bestLapSec: this.laps.lapTimesSec.length > 0 ? Math.min(...this.laps.lapTimesSec) : null,
      lapTimesSec: [...this.laps.lapTimesSec],
      lapTimeSec: this.laps.lapTimeSec(this.simTimeSec),
      lapProgress: this.laps.progress,
      invalidLaps: this.laps.invalidLaps,
      sumoBoxPosMm,
      sumoBoxQuat,
      sumoBoxPushedOut,
      sumoResult: this.sumoResult,
      sumoBoxDisplacementMm,
      rampHeightReachedMm: this.rampMaxHeightMm,
      rampClimbed,
      objects: this.victimViews(),
      obr: this.laps instanceof TileRun ? this.laps.report() : null,
      seesaws: this.seesaws.map((t) => t.tilt),
      ftcBalls,
      ftcOpponentPosMm,
      ftcOpponentQuat,
      ftcScore: this.ftcScore,
      ftcBallsRemaining: this.ftcBalls.filter((b) => !b.scored).length,
      launcherAngleDeg: this.launcherAngleDeg,
      partDetached: this.partDetached,
      brokenPartPosMm,
      brokenPartQuat,
      frontObstacleDistCm,
      activeAssemblyName: this.config.compiledAssembly?.assemblyName ?? null,
      assemblyComOffsetMm: this.config.compiledAssembly?.comOffsetMm ?? null,
      statusMessage,
    };
  }

  private createEmptyTelemetry(): ArenaTelemetry {
    return {
      simTimeSec: 0,
      posMm: [0, 22, 0],
      quat: [0, 0, 0, 1],
      yawDeg: 0,
      pitchDeg: 0,
      speedMs: 0,
      wheelAngularVelRadS: [0, 0],
      motorTorqueKgCm: [0, 0],
      totalCurrentA: 0,
      batteryVoltageV: BATTERY_PRESETS[this.config.batteryId].nominalVoltageV,
      voltageSagPct: 0,
      motorTempC: 26,
      thermalOverload: false,
      wheelSlip: false,
      totalMassGrams: computeRobotMassGrams(this.config),
      stressPct: 0,
      structuralStatus: 'OK',
      wheelThrottle: [0, 0],
      lineBar: [0, 0, 0, 0, 0],
      irSensors: [0, 0, 0, 0, 0, 0, 0, 0],
      irBinary: [false, false, false, false, false, false, false, false],
      lineError: 0,
      onLine: false,
      lapCount: 0,
      bestLapSec: null,
      lapTimesSec: [],
      lapTimeSec: 0,
      lapProgress: 0,
      invalidLaps: 0,
      sumoBoxPosMm: null,
      sumoBoxQuat: null,
      sumoBoxPushedOut: false,
      sumoResult: null,
      sumoBoxDisplacementMm: 0,
      rampHeightReachedMm: 0,
      rampClimbed: false,
      objects: [],
      obr: null,
      seesaws: [],
      ftcBalls: [],
      ftcOpponentPosMm: null,
      ftcOpponentQuat: null,
      ftcScore: 0,
      ftcBallsRemaining: 0,
      launcherAngleDeg: 46,
      partDetached: false,
      brokenPartPosMm: null,
      brokenPartQuat: null,
      frontObstacleDistCm: 100,
      activeAssemblyName: this.config.compiledAssembly?.assemblyName ?? null,
      assemblyComOffsetMm: this.config.compiledAssembly?.comOffsetMm ?? null,
      statusMessage: 'Inicializando Rapier3D...',
    };
  }

  getTelemetry(): ArenaTelemetry {
    return this.lastTelemetry;
  }
}
