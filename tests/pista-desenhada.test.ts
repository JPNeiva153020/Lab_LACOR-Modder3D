import { describe, expect, it } from 'vitest';
import {
  LapTracker,
  decodeTrack,
  encodeTrack,
  getTrackLayout,
  getTrackStartPose,
  sampleTrackReflectance,
  sanitizeArenaConfig,
  serializeArenaConfig,
  toCustomTrack,
  DEFAULT_ARENA_CONFIG,
} from '@lacor/physics-arena';
import { TrackLog, bestLap, type LapRecord } from '../apps/web/src/sim/trackLog.js';
import { CODE, drive } from './helpers/pista.js';

const TEXT = '-600,300 -600,-300cg 500,-300co 500,300';

describe('pista desenhada', () => {
  it('vai e volta pelo texto e pelo arquivo do projeto', () => {
    const track = decodeTrack(TEXT)!;
    expect(encodeTrack(track)).toBe(TEXT);
    const saved = serializeArenaConfig({ ...DEFAULT_ARENA_CONFIG, lineTrackTemplate: 'custom', customTrack: track });
    expect(sanitizeArenaConfig(saved)).toMatchObject({ lineTrackTemplate: 'custom', customTrack: track });
    expect(sanitizeArenaConfig({ ...saved, customTrack: 'x' })).toMatchObject({
      lineTrackTemplate: 'chicane_s',
      customTrack: null,
    });
  });

  it.each(['', '0,0 1,1 2,2', `${TEXT} 5000,0`, `${TEXT} <svg>`, Array(41).fill('0,0').join(' ')])(
    'recusa um texto que não é pista: %j',
    (text) => expect(decodeTrack(text)).toBeNull(),
  );

  it('canto vivo é reto e a falha apaga a linha só no meio do trecho', () => {
    const track = decodeTrack('-600,300c -600,-300cg 600,-300c 600,300c')!;
    expect(sampleTrackReflectance(-300, -300, track).onBlack).toBe(1);
    expect(sampleTrackReflectance(0, -300, track).onBlack).toBe(0);
    expect(sampleTrackReflectance(0, 300, track).onBlack).toBe(1);
    expect(getTrackLayout(track).points.every((p) => Math.abs(p.x) === 600 || Math.abs(p.z) === 300)).toBe(true);
  });

  it('larga no primeiro ponto, virado para o segundo', () => {
    expect(getTrackStartPose(decodeTrack('0,300c -600,300c -600,-300c 600,-300c')!)).toMatchObject({
      xMm: 0,
      zMm: 300,
      yawRad: Math.PI / 2,
    });
  });

  it('a volta só vale passando por todos os trechos', () => {
    const track = decodeTrack('-600,300c -600,-300c 600,-300c 600,300c')!;
    const { points } = getTrackLayout(track);
    const walk = (path: typeof points) => {
      const laps = new LapTracker(track);
      let now = 0;
      path.forEach((p) => laps.update(p.x, p.z, (now += 0.1)));
      return { valid: laps.lapTimesSec.length, invalid: laps.invalidLaps, backwards: laps.backwards };
    };
    const lap = [...points, points[0]];
    expect(walk(lap)).toEqual({ valid: 1, invalid: 0, backwards: false });
    expect(walk([...points, ...lap])).toEqual({ valid: 2, invalid: 0, backwards: false });
    // Corta a parte de cima, depois faz uma volta certa
    expect(walk([...points.slice(0, 12), ...points.slice(40), ...lap])).toEqual({ valid: 1, invalid: 1, backwards: false });
    expect(walk([...points].reverse())).toEqual({ valid: 0, invalid: 0, backwards: true });
  });

  it('no cruzamento continua no trecho em que vinha, e entrar no outro é atalho', () => {
    const { points } = getTrackLayout('obr_completa');
    const start = getTrackStartPose('obr_completa');
    const first = points.findIndex((p) => p.z <= start.zMm);
    const lap = [...points.slice(first), ...points.slice(0, first + 1)];
    const walk = (path: typeof points) => {
      const laps = new LapTracker('obr_completa');
      path.forEach((p, i) => laps.update(p.x, p.z, i * 0.1));
      return [laps.lapTimesSec.length, laps.invalidLaps];
    };
    expect(walk(lap)).toEqual([1, 0]);
    // A linha se cruza em (-100, -200): na primeira passagem, vira e segue pela outra
    const near = lap.flatMap((p, i) => (Math.hypot(p.x + 100, p.z + 200) < 40 ? [i] : []));
    expect(walk([...lap.slice(0, near[0]), ...lap.slice(near[near.length - 1])])).toEqual([0, 1]);
  });

  it('o obstáculo fica no meio do trecho', () => {
    const { obstacles } = getTrackLayout(decodeTrack('-600,300c -600,-300co 600,-300c 600,300c')!);
    expect(obstacles).toHaveLength(1);
    expect(obstacles[0].x).toBeCloseTo(0);
    expect(obstacles[0].z).toBe(-300);
  });

  it('o robô corre na pista desenhada', async () => {
    const run = await drive(CODE, 25, { track: toCustomTrack('oval_fast') });
    expect(run.end.lapCount).toBe(1);
  }, 60_000);
});

describe('registro de voltas', () => {
  it('separa tentativas, acha a melhor e exporta a telemetria', async () => {
    const { start } = await drive('void setup() {} void loop() {}', 0.1);
    const log = new TrackLog();
    const laps: LapRecord[] = [];
    const run = (lapSec: number) => {
      for (let time = 0.1; time < lapSec; time += 0.1) {
        log.push({ ...start, speedMs: 0.5, simTimeSec: time, onLine: time > 0.15, lineError: 1, lapProgress: time / lapSec }, 'firmware');
      }
      const lap = log.push({ ...start, simTimeSec: lapSec, onLine: true, lapTimesSec: [lapSec] }, 'firmware');
      if (lap) laps.push(lap);
    };
    // Robô parado na largada, reiniciado duas vezes: não é tentativa
    for (const time of [0.1, 0.2, 0.1, 0.2]) log.push({ ...start, simTimeSec: time }, 'firmware');
    expect(log.isEmpty).toBe(true);
    run(3);
    run(2);
    run(4);
    expect(laps.map((l) => [l.attempt, l.lap, l.timeSec])).toEqual([[1, 1, 3], [2, 1, 2], [3, 1, 4]]);
    expect(bestLap(laps)?.timeSec).toBe(2);
    expect(laps[0].offLinePct).toBeGreaterThan(0);
    const [header, first] = log.toCsv().slice(1).split('\r\n');
    expect(first.split(';')).toHaveLength(header.split(';').length);
    expect(first).toContain('0,1');
    log.clear(7);
    expect(log.isEmpty).toBe(true);
    run(5);
    expect(laps[3].attempt).toBe(7);
  });
});
