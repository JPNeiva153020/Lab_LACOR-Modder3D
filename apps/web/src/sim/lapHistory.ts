import { MAX_CODE_VERSIONS, MAX_SAVED_LAPS, type CodeVersion, type SavedLap } from '@lacor/schema';
import { encodeTrack, type RobotArenaConfig } from '@lacor/physics-arena';
import { bestLap, type LapRecord } from './trackLog.js';

export interface LapHistory {
  laps: SavedLap[];
  codeVersions: CodeVersion[];
}

const POINTS = 80;
const round = (v: number, digits: number) => Number(v.toFixed(digits));

export const trackKeyOf = ({ lineTrackTemplate = 'chicane_s', customTrack }: RobotArenaConfig): string =>
  lineTrackTemplate === 'custom' && customTrack ? encodeTrack(customTrack) : lineTrackTemplate;

/** Guarda o código como uma versão nova, ou devolve a que já tem o mesmo texto. */
export function withCodeVersion(
  history: LapHistory,
  code: string,
  now: string,
): { history: LapHistory; version: CodeVersion } {
  const known = history.codeVersions.find((v) => v.code === code);
  if (known) return { history, version: known };
  const version = { number: Math.max(0, ...history.codeVersions.map((v) => v.number)) + 1, savedAt: now, code };
  let codeVersions = [...history.codeVersions, version];
  if (codeVersions.length > MAX_CODE_VERSIONS) {
    // Sai a mais antiga que não tem a melhor volta de nenhuma pista
    const best = new Set(bestPerTrack(history.laps).map((l) => l.version));
    const drop = codeVersions.find((v) => !best.has(v.number) && v !== version) ?? codeVersions[0];
    codeVersions = codeVersions.filter((v) => v !== drop);
  }
  return { history: { ...history, codeVersions }, version };
}

const bestPerTrack = (laps: SavedLap[]): SavedLap[] =>
  [...new Set(laps.map((l) => l.track))].flatMap((track) => bestLap(laps.filter((l) => l.track === track)) ?? []);

/** Junta uma volta ao histórico. Só as dirigidas por código ligam a uma versão. */
export function addLap(
  history: LapHistory,
  record: LapRecord,
  track: string,
  code: string,
  now: string,
): LapHistory {
  const saved = record.driver === 'firmware' ? withCodeVersion(history, code, now) : null;
  const every = Math.max(1, record.samples.length / POINTS);
  const count = Math.min(POINTS, record.samples.length);
  const lap: SavedLap = {
    ...record,
    track,
    rmsError: round(record.rmsError, 3),
    offLinePct: round(record.offLinePct, 1),
    samples: Array.from({ length: count }, (_, i) => {
      const s = record.samples[Math.floor(i * every)];
      return [round(s.progress, 3), round(s.error, 2)];
    }),
    ...(saved && { version: saved.version.number }),
  };
  let laps = [...history.laps, lap];
  if (laps.length > MAX_SAVED_LAPS) {
    const best = new Set(bestPerTrack(laps));
    const drop = laps.find((l) => !best.has(l)) ?? laps[0];
    laps = laps.filter((l) => l !== drop);
  }
  return { laps, codeVersions: (saved?.history ?? history).codeVersions };
}

export interface VersionSummary {
  version: CodeVersion;
  laps: number;
  /** Nulo quando a versão foi guardada sem fechar nenhuma volta. */
  bestSec: number | null;
  meanSec: number | null;
}

/** Versões que correram nesta pista, mais as guardadas sem volta nenhuma. Da mais nova para a mais antiga. */
export function summarizeVersions({ laps, codeVersions }: LapHistory, track: string): VersionSummary[] {
  return codeVersions
    .flatMap((version): VersionSummary[] => {
      const own = laps.filter((l) => l.version === version.number);
      if (!own.length) return [{ version, laps: 0, bestSec: null, meanSec: null }];
      const times = own.filter((l) => l.track === track).map((l) => l.timeSec);
      if (!times.length) return [];
      const meanSec = times.reduce((a, b) => a + b, 0) / times.length;
      return [{ version, laps: times.length, bestSec: Math.min(...times), meanSec }];
    })
    .reverse();
}
