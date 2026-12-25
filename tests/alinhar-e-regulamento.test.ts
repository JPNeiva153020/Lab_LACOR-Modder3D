import { describe, expect, it } from 'vitest';
import { LACOR_ASSEMBLY_PRESETS, analyzeRobotAssembly } from '@lacor/cad-kernel';
import { compileAssemblyForArena } from '@lacor/physics-arena';
import { checkRobot, limitsOf, partList } from '../apps/web/src/project/regulation.js';
import { findMission, type MissionContext } from '../apps/web/src/project/missions.js';
import { alignMoves, distributeMoves, shifted, toggleSelected, type Box } from '../apps/web/src/scene/align.js';
import { useAssemblyStore } from '../apps/web/src/store/useAssemblyStore.js';
import { CODE, drive } from './helpers/pista.js';

const box = (id: string, x: number, width: number): Box => ({ id, min: [x, 0, 0], max: [x + width, 10, 10] });

describe('alinhar e espaçar', () => {
  const [a, b, c] = [box('a', 10, 20), box('b', 100, 40), box('c', 60, 10)];

  it('a primeira escolhida não se mexe', () => {
    expect(alignMoves([a, b], 0, 'min')).toEqual({ b: [-90, 0, 0] });
    expect(alignMoves([a, b], 0, 'center')).toEqual({ b: [-100, 0, 0] });
    expect(alignMoves([a, b], 0, 'max')).toEqual({ b: [-110, 0, 0] });
  });

  it('espaçar deixa os centros à mesma distância', () => {
    // centros: a 20, c 65, b 120
    expect(distributeMoves([b, a, c], 0)).toEqual({ c: [5, 0, 0] });
  });

  it('Shift+clique põe, tira e passa a referência adiante', () => {
    expect(toggleSelected(null, [], 'a')).toEqual(['a', []]);
    expect(toggleSelected('a', [], 'b')).toEqual(['a', ['b']]);
    expect(toggleSelected('a', ['b'], 'b')).toEqual(['a', []]);
    expect(toggleSelected('a', ['b', 'c'], 'a')).toEqual(['b', ['c']]);
    expect(shifted([1, 2, 3], [1, 0, 0.001])).toEqual([2, 2, 3]);
  });

  it('na montagem, move, duplica e apaga o grupo, mas respeita a peça travada', () => {
    const store = useAssemblyStore.getState();
    const [p, q, r] = store.doc.parts;
    for (const { id } of [p, q, r]) store.updatePart(id, { locked: false });
    store.selectPart(p.id);
    store.toggleSelect(q.id);
    store.toggleSelect(r.id);
    store.updatePart(q.id, { locked: true });
    store.moveParts({ [p.id]: [5, 0, 0], [q.id]: [5, 0, 0] });
    const find = (id: string) => useAssemblyStore.getState().doc.parts.find((x) => x.id === id);
    expect(find(p.id)!.positionMm[0]).toBeCloseTo(p.positionMm[0] + 5);
    expect(find(q.id)!.positionMm).toEqual(q.positionMm);
    const count = store.doc.parts.length;
    store.duplicateSelected();
    expect(useAssemblyStore.getState().doc.parts).toHaveLength(count + 3);
    expect(useAssemblyStore.getState().extraIds).toHaveLength(2);
    store.removeSelected();
    expect(useAssemblyStore.getState().doc.parts).toHaveLength(count);
    store.selectPart(p.id);
    store.toggleSelect(q.id);
    store.removeSelected();
    expect(find(p.id)).toBeUndefined();
    expect(find(q.id)).toBeDefined();
  });
});

const robot = LACOR_ASSEMBLY_PRESETS.find((p) => p.id === 'asm-line-follower-v2')!;
const analysis = analyzeRobotAssembly(robot);

describe('relatório de regulamento', () => {
  it('compara medidas, peso, colisões e elétrica com os limites informados', () => {
    const limits = limitsOf(analysis);
    expect(checkRobot(analysis, limits, 0).find((c) => c.label === 'Peso')!.ok).toBe(true);
    const tight = checkRobot(analysis, { ...limits, mass: 10, width: null }, 2);
    expect(tight.find((c) => c.label === 'Peso')!.ok).toBe(false);
    expect(tight.find((c) => c.label === 'Largura')).toMatchObject({ ok: true, limit: 'sem limite' });
    expect(tight.at(-1)).toMatchObject({ measured: '2', ok: false });
  });

  it('soma as peças repetidas', () => {
    const list = partList([...robot.parts, robot.parts[0]]);
    expect(list.find((p) => p.name === robot.parts[0].name)!.count).toBe(2);
    expect(list.reduce((n, p) => n + p.count, 0)).toBe(robot.parts.length + 1);
  });
});

describe('missão do desenho à pista', () => {
  const steps = findMission('own-robot')!.steps;
  const check = (ctx: Partial<MissionContext>) => steps.map((s) => s.done(ctx as MissionContext));
  const NO_TRACK = { leftLine: false, laps: 0, bestLapSec: null };
  const feature = (over: object) => ({ enabled: true, op: 'add', kind: 'box', params: {}, ...over }) as never;
  const progress = { features: [] as never[], parts: [] as typeof robot.parts, gaugeId: 'none', gaugePassed: true, collisions: 0 };

  it('conta furos repetidos e exige a base dentro das medidas', () => {
    const plate = feature({ params: { width: 100, depth: 130, height: 3 } });
    const hole = feature({ op: 'subtract', kind: 'cylinder', mirrorAxis: 'x' });
    expect(check({ track: NO_TRACK, robot: { ...progress, features: [plate, hole] } }).slice(0, 2)).toEqual([true, true]);
    const small = feature({ params: { width: 40, depth: 130, height: 3 } });
    expect(check({ track: NO_TRACK, robot: { ...progress, features: [small] } }).slice(0, 2)).toEqual([false, false]);
  });

  it('volta com o robô de fábrica não conclui a missão', () => {
    expect(check({ track: { ...NO_TRACK, laps: 1 }, robot: progress, ownRobotInArena: false }).at(-1)).toBe(false);
  });

  it('um robô montado completa a volta com o código da missão', async () => {
    const compiledAssembly = compileAssemblyForArena(robot, analysis);
    const { end } = await drive(CODE, 60, { config: { compiledAssembly } });
    expect(end.lapCount).toBe(1);
  }, 60_000);
});
