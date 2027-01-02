import { describe, expect, it } from 'vitest';
import {
  ArenaPhysicsEngine,
  TILE_TEMPLATES,
  decodeTrack,
  encodeTrack,
  getTrackLayout,
  getTrackStartPose,
  maxTilePoints,
  sampleTrackColor,
  sampleTrackReflectance,
  sanitizeArenaConfig,
  serializeArenaConfig,
  tileCenter,
  tileRoute,
  tileWarnings,
  DEFAULT_ARENA_CONFIG,
} from '@lacor/physics-arena';
import { LACOR_PRESETS } from '@lacor/catalog';
import { codeOf, drive, driveTries } from './helpers/pista.js';

const tiles = (code: string) => decodeTrack(code)!.tiles!;
const problem = (code: string) => tileRoute(tiles(code)).problem;
const { parts, wires } = LACOR_PRESETS.find((p) => p.id === 'preset-line-follower-color')!.circuit;

describe('pista por ladrilhos', () => {
  it.each(TILE_TEMPLATES)('$name: a linha chega ao fim e segue o manual', ({ code, id }) => {
    const track = decodeTrack(code)!;
    expect(tileRoute(track.tiles!).problem).toBeNull();
    expect(tileRoute(track.tiles!).closed).toBe(id.startsWith('volta'));
    expect(tileWarnings(track.tiles!).filter((w) => !w.startsWith('A linha volta'))).toEqual([]);
    expect(encodeTrack(decodeTrack(encodeTrack(track))!)).toBe(encodeTrack(track));
    const saved = serializeArenaConfig({ ...DEFAULT_ARENA_CONFIG, lineTrackTemplate: 'custom', customTrack: track });
    expect(sanitizeArenaConfig(saved)).toMatchObject({ lineTrackTemplate: 'custom', customTrack: track });
  });

  it.each(['obr13x5/15 A1p0', 'obr3x3/15 A1zz0', 'obr3x3/15 A1r0=1ee', 'obr3x3/15 A1zz0=2ee', 'obr5x5/30 A1p0', 'obr5x5/15 F1p0', 'obr5x5/15 A1p0 A1r0', 'obr5x5/15 A1p0 B1p0', 'obr5x5/15 A1<0', 'obr5x5/15 R3,0,0', 'obr3x3/15 R0,0,0'])(
    'recusa um texto que não é pista: %s',
    (text) => expect(decodeTrack(text)).toBeNull(),
  );

  it('diz em que ladrilho a linha se perde', () => {
    expect(problem('obr3x3/15 A1r0')).toMatch(/partida/);
    expect(problem('obr3x3/15 A3p0 A2r1')).toMatch(/^A2.*Gire/);
    expect(problem('obr3x3/15 A3p0')).toMatch(/^A2.*sem ladrilho/);
    expect(problem('obr3x3/15 A1p0')).toMatch(/sai da mesa/);
    expect(problem('obr3x3/15 A3p0 A2u2')).toMatch(/abaixo do piso/);
    expect(problem('obr3x3/15 A3p0 A2t0')).toMatch(/Ponha uma marca/);
    expect(problem('obr3x3/15 A3p0 A2t0:2')).toBe('B2: a linha termina aqui, sem ladrilho.');
    expect(problem('obr3x3/15 A3p0 A2t0:4')).toMatch(/sai da mesa/);
  });

  it('avisa quando foge do manual', () => {
    expect(tileWarnings(tiles('obr3x6/15 A6p0 A5u0 A4u2 A3g0* A2f0')).join()).toMatch(/pelo menos 8.*descida logo depois.*marcador laranja/s);
  });

  it('a marca verde manda; sem marca, segue reto; duas, volta', () => {
    const names = (code: string) => tileRoute(tiles(code)).steps.map((t) => t.heading);
    expect(names('obr3x3/15 B3p0 B2x0 B1f0')).toEqual([0, 0, 0]);
    expect(names('obr3x3/15 B3p0 B2x0:2 C2f1')).toEqual([0, 0, 1]);
    expect(names('obr3x3/15 B3p0 B2x0:4 A2f3')).toEqual([0, 0, 3]);
    // As marcas depois do cruzamento não contam
    expect(names('obr3x3/15 B3p0 B2x0:9 B1f0')).toEqual([0, 0, 0]);
    // Beco sem saída: volta pelo mesmo ladrilho
    expect(tileRoute(tiles(TILE_TEMPLATES.find((t) => t.id === 'dificil')!.code)).steps.filter((t) => t.kind === 'cross')).toHaveLength(3);
  });

  it('pinta a linha, a marca e a faixa vermelha onde os sensores leem', () => {
    const track = decodeTrack('obr3x4/15 B4p0 B3g0 B2x0:2 C2f1')!;
    const at = (cell: number) => tileCenter(track.tiles!, cell);
    const [gap, cross, finish] = [at(7), at(4), at(5)];
    expect(sampleTrackReflectance(gap.x, gap.z, track).onBlack).toBe(0);
    expect(sampleTrackReflectance(gap.x, gap.z + 100, track).onBlack).toBe(1);
    expect(sampleTrackReflectance(cross.x - 100, cross.z, track).onBlack).toBe(1);
    const [r, g] = sampleTrackColor(cross.x + 24, cross.z + 24, track);
    expect(g).toBeGreaterThan(r * 2);
    const [red, green] = sampleTrackColor(finish.x, finish.z + 100, track);
    expect(red).toBeGreaterThan(green * 3);
    expect(getTrackStartPose(track)).toMatchObject({ xMm: 0, yawRad: 0 });
    expect(getTrackLayout(track).board).toEqual({ width: 1100, depth: 1400 });
  });

  it.each([15, 20, 25])('sobe, anda no tablado e desce a rampa de %i°', async (deg) => {
    const track = decodeTrack(`obr3x6/${deg} B6p0 B5u0 B4r0 B3q1 A3q0 A4u0 A5f2`)!;
    let top = 0;
    const { end } = await drive(codeOf('fw-line-follower'), 12, { track, onStep: (t) => (top = Math.max(top, t.posMm[1])) });
    expect(end.lapCount).toBe(1);
    expect(top).toBeGreaterThan(300 * Math.tan((deg * Math.PI) / 180));
    expect(end.obr!.points).toBe(25);
  });

  it('a gangorra tomba com o robô e volta depois', async () => {
    const angles: number[] = [];
    const { end } = await drive(codeOf('fw-line-follower'), 12, { track: decodeTrack('obr3x6/15 B6p0 B5r0 B4s0 B3l0 B2a0 B1f0')!, onStep: (t) => angles.push(t.seesaws[0]) });
    expect(end.obr!.points).toBe(35);
    expect(Math.min(...angles)).toBeCloseTo(-Math.max(...angles), 5);
    expect(angles.at(-1)).toBeGreaterThan(0);
  });

  it.each(['facil', 'medio', 'dificil', 'curvas', 'armadilhas', 'treino-curvas', 'treino-gaps', 'treino-verdes', 'treino-duplos'])('o programa completo faz a prova %s inteira', async (id) => {
    const track = decodeTrack(TILE_TEMPLATES.find((t) => t.id === id)!.code)!;
    const { end } = await driveTries(codeOf('fw-obr-completo'), 40, { track, parts, wires });
    expect(end.lapCount).toBe(1);
    expect(end.obr!.points).toBe(maxTilePoints(track.tiles!) - 60);
    // Até 40 s de robô simulado: com o computador cheio passa dos 5 s padrão
  }, 60_000);

  it.each([
    ...['e', 'b', 'v', 'i', 'n', 'y'].map((code) => `obr3x6/15 B6p0 B5r0 B4${code}0 B3r0 B2r0 B1f0`),
    'obr3x5/15 C1p2 C2r0 C3j2 B3r1 A3f3',
    'obr3x5/15 A1p2 A2r0 A3k3 B3r1 C3f1',
    TILE_TEMPLATES.find((t) => t.id === 'volta-dificil')!.code,
  ])('o robô passa pelos ladrilhos de treino: %s', async (code) => {
    const { end } = await driveTries(codeOf('fw-obr-completo'), 14, { track: decodeTrack(code)!, parts, wires });
    expect(end.lapCount).toBe(1);
  }, 30_000);

  it('a chegada só vale depois de 5 segundos parado, e cada nova tentativa tira 5 pontos', async () => {
    const track = decodeTrack('obr3x6/15 B6p0 B5g0 B4r0* B3r0 B2r0 B1f0')!;
    const engine = new ArenaPhysicsEngine({ scenario: 'line_follower', controlMode: 'manual', lineTrackTemplate: 'custom', customTrack: track });
    await engine.init();
    const run = (sec: number, forward: number) => {
      let t = engine.getTelemetry();
      for (let i = 0; i < sec * 60 && !(forward && t.lapCount); i++) t = engine.step(1 / 60, { forward, turn: 0 });
      return t;
    };
    for (let i = 0; i < 300 && engine.getTelemetry().obr!.step < 3; i++) engine.step(1 / 60, { forward: 0.5, turn: 0 });
    engine.retryFromCheckpoint();
    expect(engine.step(1 / 60, { forward: 0, turn: 0 }).obr).toMatchObject({ step: 2, failures: 1, attempt: 2, points: 5 + 10 + 2 * 5 });
    expect(run(10, 0.35).obr!.finished).toBe(false);
    expect(run(3, 0).obr!.finished).toBe(false);
    expect(run(4, 0).obr).toMatchObject({ finished: true, points: 5 + 10 + 2 * 5 + 55 });
  });
});
