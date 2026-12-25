import { describe, expect, it } from 'vitest';
import { ArenaPhysicsEngine, RESCUE_ROOM, VICTIM, placeVictims, rescueMultiplier, zoneOf, type ArenaTelemetry } from '@lacor/physics-arena';
import { DEFAULT_CAMERA, PROGRAMS, arenaConfigOf, defaultLego, setupCode, type LegoHub } from '../apps/web/src/lego/config.js';
import { layoutRobot } from '../apps/web/src/lego/parts.js';
import { LegoRobot } from '../apps/web/src/lego/robot.js';
import { FRAME_H, FRAME_W, findBall, renderFrame } from '../apps/web/src/lego/vision.js';

const PORTS = {
  spike: { A: 'motor_left', B: 'motor_right', C: 'color_center', D: 'distance', E: 'motor_tool', F: 'motor_claw' },
  ev3: { B: 'motor_left', C: 'motor_right', A: 'motor_tool', D: 'motor_claw', S3: 'color_center', S4: 'distance' },
} as const;

const rescuer = (hub: LegoHub) => ({
  ...defaultLego(hub),
  ports: { ...PORTS[hub] },
  camera: { ...DEFAULT_CAMERA, ...PROGRAMS.rescue.view },
  track: 'obr_resgate',
});

async function run(hub: LegoHub, code: string, seconds: number, victimRound = 0, watch?: (t: ArenaTelemetry, robot: LegoRobot) => void) {
  const config = { ...rescuer(hub), code };
  const engine = new ArenaPhysicsEngine({ ...arenaConfigOf(config), victimRound });
  await engine.init();
  const out: string[] = [];
  const robot = new LegoRobot(config, (line) => out.push(line));
  let t = engine.getTelemetry();
  for (let i = 0; i < seconds * 60 && robot.python.status.state === 'running'; i++) {
    t = engine.step(1 / 60, undefined, (s, dt) => robot.step(s, dt));
    watch?.(t, robot);
  }
  return { t, robot, out };
}

describe('Sala de Resgate', () => {
  it('sorteia duas vítimas vivas e uma morta, livres das portas e das áreas', () => {
    const seen = new Set<string>();
    for (let round = 0; round < 60; round++) {
      const spots = placeVictims(RESCUE_ROOM, round);
      expect(spots.map((s) => s.kind)).toEqual(['live', 'live', 'dead']);
      for (const { xMm, zMm } of spots) expect(zoneOf(RESCUE_ROOM, xMm, zMm)).toBeNull();
      expect(placeVictims(RESCUE_ROOM, round)).toEqual(spots);
      seen.add(JSON.stringify(spots));
    }
    expect(seen.size).toBe(60);
  });

  it('só conta a vítima inteira dentro da área, e a área trocada vale menos', () => {
    const { x, z } = RESCUE_ROOM.zones[0];
    expect(zoneOf(RESCUE_ROOM, x - 60, z + 60, VICTIM.radiusMm)).toBe('green');
    expect(zoneOf(RESCUE_ROOM, x - 10, z + 60, VICTIM.radiusMm)).toBeNull();
    expect(rescueMultiplier([])).toBe(1);
    const all = rescueMultiplier([
      { kind: 'live', rescued: 'green' },
      { kind: 'dead', rescued: 'green' },
      { kind: 'live', rescued: null },
    ]);
    expect(all).toBeCloseTo(1.3 * 1.1);
  });

  it.each(['spike', 'ev3'] as const)('%s: o programa pronto entrega as três, em posições diferentes', async (hub) => {
    for (const round of [0, 1, 4]) {
      const { t, robot } = await run(hub, PROGRAMS.rescue.code(rescuer(hub)), 180, round);
      expect(robot.python.status).toEqual({ state: 'done' });
      expect(rescueMultiplier(t.objects)).toBeCloseTo(1.3 ** 3);
    }
  }, 60_000);

  it('garra vazia fecha até o fim e não segura nada', async () => {
    const { t, robot, out } = await run('spike', PROGRAMS.grab.code(rescuer('spike')), 20);
    expect(robot.python.status).toEqual({ state: 'done' });
    expect(out[0]).toContain('Garra vazia');
    expect(t.objects.every((o) => !o.held && !o.rescued)).toBe(true);
  });

  it('a vítima na garra sobe com o braço e cai quando a garra abre', async () => {
    let top = 0;
    let held = false;
    // Só até a primeira vítima ser entregue
    const code = PROGRAMS.rescue.code(rescuer('spike')).replace('while salvas < 3:', 'while salvas < 1:');
    const { t } = await run('spike', code, 90, 0, ({ objects }) => {
      for (const o of objects) if (o.held) [held, top] = [true, Math.max(top, o.posMm[1])];
    });
    expect(held).toBe(true);
    expect(top).toBeGreaterThan(150);
    for (const o of t.objects) {
      expect(o.held).toBe(false);
      expect(o.posMm[1]).toBeCloseTo(VICTIM.radiusMm, -1);
    }
  }, 30_000);

  it('a câmera distingue viva de morta e não enxerga atrás da parede', () => {
    const ball = (kind: 'live' | 'dead', x: number, z: number) =>
      ({ id: 1, kind, radiusMm: VICTIM.radiusMm, posMm: [x, VICTIM.radiusMm, z] as [number, number, number], quat: [0, 0, 0, 1] as [number, number, number, number], held: false, rescued: null });
    const camera = rescuer('spike').camera;
    const look = (objects: ReturnType<typeof ball>[], pose = { xMm: 500, zMm: 200, yawRad: 0 }) => {
      const labels = new Uint8Array(FRAME_W * FRAME_H);
      renderFrame('obr_resgate', pose, camera, objects, labels);
      return findBall(labels, objects);
    };
    expect(look([ball('live', 500, -50)])).toMatchObject({ kind: 'live' });
    expect(Math.abs(look([ball('dead', 500, -50)])!.x)).toBeLessThan(6);
    expect(look([ball('dead', 580, -50)])!.x).toBeGreaterThan(10);
    expect(look([{ ...ball('live', 500, -50), held: true }])).toBeNull();
    expect(look([ball('live', 300, 0)], { xMm: 0, zMm: 0, yawRad: -Math.PI / 2 })).toBeNull();
  });

  it('com a garra montada, o hub pesado do EV3 não tomba; sem braço, a garra fica baixa', () => {
    const { loadedComMm, frontSupportMm } = layoutRobot(rescuer('ev3'));
    expect(-loadedComMm!).toBeLessThan(frontSupportMm);
    const noArm = rescuer('spike');
    const { E: _arm, ...ports } = noArm.ports;
    expect(layoutRobot({ ...noArm, ports }).armFixed).toBe(true);
    expect(setupCode(noArm)).toContain('garra = Motor(Port.F');
  });
});
