import { ArenaPhysicsEngine, type ArenaTelemetry } from '@lacor/physics-arena';
import { RaceRunSchema, TRACE_HZ, type LegoRobotDoc, type LegoSection, type RaceRun } from '@lacor/schema';
import { arenaConfigOf, sanitizeLego, trackOf } from '../lego/config.js';
import { layoutRobot } from '../lego/parts.js';
import { LegoRobot } from '../lego/robot.js';

const HZ = 60;
const EVERY = HZ / TRACE_HZ;
/** Quem não completou até aqui fica com o quanto andou. */
export const LIMIT_SEC = 180;
/** Parado este tempo, o robô não sai mais do lugar. */
const STUCK_SEC = 20;
/** Cada fatia de conta, para a tela não travar. */
const SLICE_MS = 12;

/** O robô sem o programa: é o que o outro competidor recebe. */
export function lookOf(lego: LegoSection): LegoSection {
  const { blocks: _blocks, second, ...rest } = lego;
  return { ...rest, code: '', ...(second !== undefined && { second: second && { ...second, code: '' } }) };
}

/** O que impede o robô de largar, em palavras; null quando está tudo certo. */
export function raceIssue({ lego }: LegoRobotDoc): string | null {
  const { issues } = layoutRobot(lego);
  return issues.length > 0 ? `Arrume a montagem antes de correr. ${issues[0]}` : null;
}

const row = (t: ArenaTelemetry, robot: LegoRobot): number[] => [
  ...t.posMm.map(Math.round),
  ...t.quat.map((v) => Math.round(v * 1000)),
  Math.round(robot.armDeg),
  Math.round(robot.clawDeg),
];

export interface RaceOutcome extends RaceRun {
  /** Por que parou antes do fim, para a própria pessoa. */
  note: string | null;
}

/** Roda a corrida inteira sem desenhar. O mesmo robô na mesma pista dá sempre o mesmo resultado. */
export async function runRace(robotDoc: LegoRobotDoc, track: string, onProgress: (share: number) => void = () => undefined, signal?: AbortSignal): Promise<RaceOutcome> {
  const issue = raceIssue(robotDoc);
  if (issue) throw new Error(issue);
  const ref = trackOf(track);
  if (!ref) throw new Error('Esta pista não abre nesta versão do site. Recarregue a página.');
  const lego = { ...sanitizeLego(robotDoc.lego), track };
  const engine = new ArenaPhysicsEngine(arenaConfigOf(lego));
  await engine.init();
  try {
    const robot = new LegoRobot(lego, () => undefined);
    let t = engine.getTelemetry();
    const trace = [row(t, robot)];
    let progress = 0;
    let note: string | null = null;
    let ms: number | null = null;
    let moved = { at: 0, x: t.posMm[0], z: t.posMm[2] };
    let pause = performance.now();
    for (let step = 1; step <= LIMIT_SEC * HZ; step++) {
      t = engine.step(1 / HZ, undefined, (s, dt) => robot.step(s, dt));
      // Uma volta, ou a chegada na pista que tem começo e fim
      const done = t.lapTimesSec.length > 0;
      if (step % EVERY === 0 || done) trace.push(row(t, robot));
      if (done) {
        ms = Math.round(t.lapTimesSec[0] * 1000);
        break;
      }
      progress = Math.max(progress, Math.floor(t.lapProgress * 1000));
      const sec = step / HZ;
      if (Math.hypot(t.posMm[0] - moved.x, t.posMm[2] - moved.z) > 15) moved = { at: sec, x: t.posMm[0], z: t.posMm[2] };
      const { status } = robot;
      if (status.state === 'error' && Math.abs(t.speedMs) < 0.005) {
        note = `O programa parou${status.line ? ` na linha ${status.line}` : ''}: ${status.message}`;
        break;
      }
      if (!robot.running && Math.abs(t.speedMs) < 0.005) {
        note = 'O programa terminou antes da chegada.';
        break;
      }
      if (sec - moved.at > STUCK_SEC) {
        note = `O robô ficou ${STUCK_SEC} segundos parado no mesmo lugar.`;
        break;
      }
      if (step === LIMIT_SEC * HZ) note = `O tempo de ${LIMIT_SEC / 60} minutos acabou.`;
      if (step % 10 === 0 && performance.now() - pause > SLICE_MS) {
        onProgress(Math.max(t.lapProgress, sec / LIMIT_SEC));
        await new Promise((next) => setTimeout(next));
        if (signal?.aborted) throw new DOMException('Corrida cancelada', 'AbortError');
        pause = performance.now();
      }
    }
    const run = { name: robotDoc.name, ms: ms === null ? null : Math.max(3000, ms), progress: ms === null ? Math.min(999, progress) : 1000, look: { ...lookOf(lego), track }, trace };
    return { ...RaceRunSchema.parse(run), note };
  } finally {
    engine.dispose();
  }
}

/** Posição em um instante do caminho, entre dois pontos gravados. */
export function poseAt(run: RaceRun, sec: number): { from: number[]; to: number[]; mix: number; over: boolean } {
  const at = Math.min(run.trace.length - 1, Math.max(0, sec * TRACE_HZ));
  const i = Math.floor(at);
  return { from: run.trace[i], to: run.trace[Math.min(run.trace.length - 1, i + 1)], mix: at - i, over: at >= run.trace.length - 1 };
}

export const runSeconds = (run: RaceRun): number => (run.trace.length - 1) / TRACE_HZ;

const sec = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const resultText = ({ ms, progress }: { ms: number | null; progress: number }): string =>
  ms === null ? `parou em ${Math.floor(progress / 10)}% da pista` : `${sec.format(ms / 1000)} s`;

/** Quem completou ganha de quem não completou; depois vale o tempo. A mesma regra do banco. */
export function winnerOf(a: { ms: number | null; progress: number }, b: { ms: number | null; progress: number }): 'a' | 'b' | 'draw' {
  const score = a.ms === null && b.ms === null ? a.progress - b.progress : (b.ms ?? Infinity) - (a.ms ?? Infinity);
  return score > 0 ? 'a' : score < 0 ? 'b' : 'draw';
}
