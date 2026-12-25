import { ArenaPhysicsEngine, type ArenaTelemetry } from '@lacor/physics-arena';
import type { LegoSection } from '@lacor/schema';
import { arenaConfigOf } from '../../apps/web/src/lego/config.js';
import { LegoRobot } from '../../apps/web/src/lego/robot.js';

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
