import { describe, expect, it } from 'vitest';
import { ArenaPhysicsEngine, type ArenaTelemetry } from '@lacor/physics-arena';
import type { LegoSection } from '@lacor/schema';
import { PROGRAMS, arenaConfigOf, defaultLego, setupCode, type LegoHub, type ProgramId } from '../apps/web/src/lego/config.js';
import { LegoRobot } from '../apps/web/src/lego/robot.js';

export async function driveLego(lego: LegoSection, seconds: number, stopAtLap = true) {
  const engine = new ArenaPhysicsEngine(arenaConfigOf(lego));
  await engine.init();
  const out: string[] = [];
  const robot = new LegoRobot(lego, (line) => out.push(line));
  let t: ArenaTelemetry = engine.getTelemetry();
  const start = t;
  let online = 0;
  let steps = 0;
  for (; steps < seconds * 60 && !(stopAtLap && t.lapCount > 0); steps++) {
    t = engine.step(1 / 60, undefined, (s, dt) => robot.step(s, dt));
    if (t.onLine) online++;
    if (robot.python.status.state !== 'running' && Math.abs(t.speedMs) < 0.005) break;
  }
  return { start, end: t, out, robot, status: robot.python.status, onLine: online / steps, seconds: steps / 60 };
}
const lego = (hub: LegoHub, code: string, over: Partial<LegoSection> = {}): LegoSection => ({ ...defaultLego(hub), ...over, code });
const withProgram = (hub: LegoHub, id: ProgramId, over: Partial<LegoSection> = {}) => {
  const base = { ...defaultLego(hub), ...over };
  return { ...base, code: PROGRAMS[id].code(base) };
};
const header = setupCode(defaultLego('spike'));
const fails = async (hub: LegoHub, code: string) => {
  const { status } = await driveLego(lego(hub, code), 3);
  if (status.state !== 'error') throw new Error('esperava erro');
  return status.message;
};

describe('LEGO: movimento', () => {
  it.each(['spike', 'ev3'] as const)('%s: anda 300 mm em linha reta e vira 90 graus', async (hub) => {
    const code = `${setupCode(defaultLego(hub))}\nrobo.straight(300)\nprint(robo.distance())\nrobo.turn(90)\nprint(robo.angle())\n`;
    const { start, end, out, status } = await driveLego(lego(hub, code), 12, false);
    expect(status).toEqual({ state: 'done' });
    expect(start.posMm[2] - end.posMm[2]).toBeGreaterThan(285);
    expect(start.posMm[2] - end.posMm[2]).toBeLessThan(315);
    expect(Math.abs(end.posMm[0] - start.posMm[0])).toBeLessThan(15);
    // Sentido horário: yaw negativo
    expect(end.yawDeg).toBeGreaterThan(-97);
    expect(end.yawDeg).toBeLessThan(-83);
    expect(Math.abs(Number(out[0]) - 300)).toBeLessThan(6);
    expect(Math.abs(Number(out[1]) - 90)).toBeLessThan(4);
  }, 30_000);

  it('sem inverter o motor esquerdo do SPIKE, o robô gira em vez de andar', async () => {
    const code = `from pybricks.pupdevices import Motor\nfrom pybricks.parameters import Port\nfrom pybricks.tools import wait\na = Motor(Port.A)\nb = Motor(Port.B)\na.run(300)\nb.run(300)\nwait(1500)\n`;
    const { start, end } = await driveLego(lego('spike', code), 2, false);
    expect(Math.hypot(end.posMm[0] - start.posMm[0], end.posMm[2] - start.posMm[2])).toBeLessThan(40);
  }, 30_000);

  it('motor: velocidade, ângulo e tempo batem com o que foi pedido', async () => {
    const { out, status } = await driveLego(
      lego('spike', `${header}
esquerdo.run(400)
direito.run(400)
wait(1200)
print(abs(esquerdo.speed() - 400) < 30)
esquerdo.brake()
direito.brake()
wait(500)
esquerdo.reset_angle(0)
direito.reset_angle(0)
esquerdo.run_angle(300, 360, wait=False)
direito.run_angle(300, 360)
wait(200)
print(abs(esquerdo.angle() - 360) < 12, abs(direito.angle() - 360) < 12)
relogio = StopWatch()
wait(250)
print(relogio.time() // 10)
`), 12, false);
    expect(status).toEqual({ state: 'done' });
    expect(out).toEqual(['True', 'True True', '25']);
  }, 30_000);
});

describe('LEGO: programas prontos completam a volta', () => {
  it.each([
    ['spike', 'line', {}],
    ['ev3', 'line', {}],
    ['spike', 'line2', { ports: { A: 'motor_left', B: 'motor_right', E: 'color_left', F: 'color_right' } }],
    ['spike', 'camera', { camera: { heightMm: 110, tiltDeg: 55, fovDeg: 60, threshold: 45 } }],
    ['ev3', 'camera', { camera: { heightMm: 110, tiltDeg: 55, fovDeg: 60, threshold: 45 }, track: 'oval_fast' }],
    ['spike', 'green', { camera: { heightMm: 110, tiltDeg: 55, fovDeg: 60, threshold: 45 }, track: 'obr_verde' }],
  ] as Array<[LegoHub, ProgramId, Partial<LegoSection>]>)('%s, %s', async (hub, id, over) => {
    const r = await driveLego(withProgram(hub, id, over), 120);
    expect(r.end.lapCount).toBe(1);
  }, 60_000);

  it('o quadrado termina perto de onde começou', async () => {
    const { start, end, out } = await driveLego(withProgram('spike', 'square'), 40, false);
    expect(out).toHaveLength(4);
    expect(Math.hypot(end.posMm[0] - start.posMm[0], end.posMm[2] - start.posMm[2])).toBeLessThan(60);
  }, 60_000);
});

describe('LEGO: erros que ensinam', () => {
  it('porta errada, peça desligada e porta repetida', async () => {
    const imports = 'from pybricks.pupdevices import Motor, ColorSensor\nfrom pybricks.parameters import Port\n';
    expect(await fails('spike', `${imports}Motor(Port.C)`)).toContain('A porta C tem cor, no centro');
    expect(await fails('spike', `${imports}Motor(Port.F)`)).toContain('Está em A, B');
    expect(await fails('spike', `${imports}Motor(Port.A)\nMotor(Port.A)`)).toContain('já foi usada');
    expect(await fails('spike', `${imports}Motor("A")`)).toContain('Port.A');
    expect(await fails('ev3', 'from pybricks.pupdevices import Motor')).toContain('pybricks.ev3devices');
    expect(await fails('spike', 'from lacor.vision import Camera\nCamera()')).toContain('sem câmera');
  });
});
