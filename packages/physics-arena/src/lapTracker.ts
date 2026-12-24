import { getTrackLayout, getTrackStartPose, type TrackRef } from './lineTrack.js';

/** A volta passa pelos 8 trechos em ordem. Cortar caminho pula um trecho e não conta. */
const SECTORS = 8;
/** Mais longe que isto o robô não está em trecho nenhum. */
const MAX_DISTANCE_MM = 200;

export class LapTracker {
  readonly lapTimesSec: number[] = [];
  /** Voltas em que o robô chegou à largada sem ter passado por todos os trechos. */
  invalidLaps = 0;
  /** Quanto da volta já foi percorrido, de 0 a 1. */
  progress = 0;
  /** O robô está adiante do ponto em que deveria: pulou um trecho. */
  skipped = false;
  /** O robô está percorrendo a pista no sentido contrário. */
  backwards = false;
  private reached = 0;
  private lastSector = 0;
  private startSec = 0;
  private readonly startIndex: number;

  constructor(private readonly track: TrackRef) {
    const { xMm, zMm } = getTrackStartPose(track);
    this.startIndex = this.nearest(xMm, zMm).index;
  }

  private nearest(xMm: number, zMm: number): { index: number; distanceMm: number } {
    let index = 0;
    let best = Infinity;
    getTrackLayout(this.track).points.forEach((p, i) => {
      const d = (p.x - xMm) ** 2 + (p.z - zMm) ** 2;
      if (d < best) [best, index] = [d, i];
    });
    return { index, distanceMm: Math.sqrt(best) };
  }

  lapTimeSec(nowSec: number): number {
    return nowSec - this.startSec;
  }

  update(xMm: number, zMm: number, nowSec: number): void {
    const { index, distanceMm } = this.nearest(xMm, zMm);
    if (distanceMm > MAX_DISTANCE_MM) return;
    const count = getTrackLayout(this.track).points.length;
    const fraction = ((index - this.startIndex + count) % count) / count;
    const sector = Math.floor(fraction * SECTORS);
    const moved = (sector - this.lastSector + SECTORS) % SECTORS;
    if (moved === 1) this.backwards = false;
    else if (moved === SECTORS - 1) this.backwards = true;
    const crossedStart = this.lastSector === SECTORS - 1 && sector === 0;
    this.lastSector = sector;

    if (crossedStart && this.reached > 0) {
      if (this.reached === SECTORS - 1) this.lapTimesSec.push(this.lapTimeSec(nowSec));
      else this.invalidLaps++;
      this.reached = 0;
      this.startSec = nowSec;
      this.skipped = false;
    } else if (sector === this.reached || sector === this.reached + 1) {
      this.reached = sector;
      this.skipped = false;
    } else {
      // Logo atrás da largada ainda é o começo da volta, não um atalho
      this.skipped = sector > this.reached && !(this.reached === 0 && sector === SECTORS - 1);
    }
    if (!this.skipped) this.progress = this.reached === 0 && sector > 0 ? 0 : fraction;
  }
}
