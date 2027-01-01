import { describe, expect, it } from 'vitest';
import { tileTemplate } from '@lacor/physics-arena';
import { RaceRunSchema, type LegoRobotDoc } from '@lacor/schema';
import { defaultLego } from '../apps/web/src/lego/config.js';
import { useLegoStore } from '../apps/web/src/store/useLegoStore.js';
import { poseAt, raceIssue, runRace, runSeconds, winnerOf } from '../apps/web/src/race/run.js';

const robot = (patch: Partial<LegoRobotDoc['lego']> = {}): LegoRobotDoc => ({ id: 'r', name: 'Azulão', lego: { ...defaultLego('spike'), ...patch } });
const track = defaultLego().track;

describe('corrida sem tela', () => {
  it('completa a volta, sempre com o mesmo tempo, e não leva o programa', async () => {
    const [a, b] = await Promise.all([runRace(robot(), track), runRace(robot({ second: { ports: {}, code: 'segredo = 1' } }), track)]);
    expect(a.ms).toBeGreaterThan(8000);
    expect(a.progress).toBe(1000);
    expect(a.note).toBeNull();
    expect((await runRace(robot(), track)).ms).toBe(a.ms);
    expect(JSON.stringify(b)).not.toContain('segredo');
    expect(a.look.code).toBe('');
    // O caminho cobre o tempo anunciado e cabe no limite do banco
    expect(runSeconds(a) * 1000).toBeGreaterThan(a.ms! - 200);
    expect(JSON.stringify(a).length).toBeLessThan(150_000);
    const mid = poseAt(a, 1.25);
    expect(mid.mix).toBeCloseTo(0.5);
    expect(poseAt(a, 9999).over).toBe(true);
  }, 60_000);

  it('quem para no meio fica com o quanto andou e o motivo', async () => {
    const quit = await runRace(robot({ code: 'print("oi")\n' }), track);
    expect(quit).toMatchObject({ ms: null, note: 'O programa terminou antes da chegada.' });
    const broken = await runRace(robot({ code: 'x = 1\nnada()\n' }), track);
    expect(broken.note).toContain('linha 2');
    const still = await runRace(robot({ code: 'from pybricks.tools import wait\nwhile True:\n    wait(100)\n' }), track);
    expect(still.note).toContain('20 segundos parado');
    expect(RaceRunSchema.safeParse({ ...still, trace: [] }).success).toBe(false);
  }, 60_000);

  it('na pista de ladrilhos a chegada é o último ladrilho', async () => {
    useLegoStore.setState({ config: defaultLego('spike') });
    useLegoStore.getState().loadProgram('green');
    const { config } = useLegoStore.getState();
    const done = await runRace(robot(config), tileTemplate('facil-4').code);
    expect(done).toMatchObject({ progress: 1000, note: null });
    expect(done.ms).toBeGreaterThan(20_000);
    const stuck = await runRace(robot(config), tileTemplate('treino-altura').code);
    expect(stuck).toMatchObject({ ms: null, note: 'O robô ficou 20 segundos parado no mesmo lugar.' });
    expect(stuck.progress).toBeGreaterThan(100);
  }, 60_000);

  it('recusa robô com a montagem pendente e pista que não existe', async () => {
    const loose = robot({ build: { bare: true } });
    expect(raceIssue(loose)).toContain('Falta prender');
    await expect(runRace(loose, track)).rejects.toThrow('Arrume a montagem');
    await expect(runRace(robot(), 'xx')).rejects.toThrow('Esta pista não abre');
  });

  it('completar vence; depois o tempo; depois a distância', () => {
    const [fast, slow, half, little] = [{ ms: 9000, progress: 1000 }, { ms: 9500, progress: 1000 }, { ms: null, progress: 500 }, { ms: null, progress: 90 }];
    expect([winnerOf(fast, slow), winnerOf(slow, fast), winnerOf(half, slow), winnerOf(half, little), winnerOf(fast, fast), winnerOf(half, half)]).toEqual(['a', 'b', 'b', 'a', 'draw', 'draw']);
  });
});
