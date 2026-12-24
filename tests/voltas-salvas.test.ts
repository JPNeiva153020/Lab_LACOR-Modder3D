import { expect, it } from 'vitest';
import { ArenaSectionSchema, MAX_CODE_VERSIONS, MAX_SAVED_LAPS } from '@lacor/schema';
import { addLap, summarizeVersions, withCodeVersion, type LapHistory } from '../apps/web/src/sim/lapHistory.js';
import type { LapRecord } from '../apps/web/src/sim/trackLog.js';

const NOW = '2026-12-24T00:00:00.000Z';
const EMPTY: LapHistory = { laps: [], codeVersions: [] };
const lap = (timeSec: number, driver: LapRecord['driver'] = 'firmware'): LapRecord => ({
  attempt: 1, lap: 1, driver, timeSec, rmsError: 0.51234, offLinePct: 1, topSpeedMs: 0.6,
  samples: Array.from({ length: 900 }, (_, i) => ({ progress: i / 900, error: Math.sin(i) })),
});

it('liga cada volta à versão do código e compara por pista', () => {
  let h = addLap(EMPTY, lap(12), 'oval', 'A', NOW);
  h = addLap(h, lap(10), 'oval', 'B', NOW);
  h = addLap(h, lap(11), 'oval', 'A', NOW);
  h = addLap(h, lap(5), 'chicane', 'B', NOW);
  h = addLap(h, lap(9, 'manual'), 'oval', 'B', NOW);
  expect(h.laps.map((l) => l.version)).toEqual([1, 2, 1, 2, undefined]);
  expect(summarizeVersions(h, 'oval')).toMatchObject([
    { version: { code: 'B' }, laps: 1, bestSec: 10 },
    { version: { code: 'A' }, laps: 2, bestSec: 11, meanSec: 11.5 },
  ]);
  // Código guardado antes de uma troca aparece mesmo sem volta
  h = withCodeVersion(h, 'C', NOW).history;
  expect(summarizeVersions(h, 'oval')[0]).toMatchObject({ version: { number: 3, code: 'C' }, laps: 0, bestSec: null });
});

it('respeita os tetos do arquivo sem perder a melhor volta nem o código dela', () => {
  let h = addLap(EMPTY, lap(1), 'oval', 'recorde', NOW);
  for (let i = 0; i < MAX_SAVED_LAPS + 30; i++) h = addLap(h, lap(20 + i), 'oval', `código ${i}`, NOW);
  expect(h.laps).toHaveLength(MAX_SAVED_LAPS);
  expect(h.codeVersions).toHaveLength(MAX_CODE_VERSIONS);
  expect(h.laps[0].timeSec).toBe(1);
  expect(h.codeVersions[0].code).toBe('recorde');
  const section = { activeArenaId: null, config: {}, ...h };
  expect(ArenaSectionSchema.parse(JSON.parse(JSON.stringify(section)))).toEqual(section);
  expect(JSON.stringify(h.laps).length).toBeLessThan(200_000);
});

it('projeto antigo, sem voltas, continua abrindo', () => {
  expect(ArenaSectionSchema.parse({ activeArenaId: null, config: {} })).toMatchObject(EMPTY);
});
