import { getTrackLayout, getTrackStartPose, type TrackRef } from './lineTrack.js';

/** A volta passa pelos 8 trechos em ordem. Cortar caminho pula um trecho e não conta. */
const SECTORS = 8;
/** Mais longe que isto o robô não está em trecho nenhum. */
const MAX_DISTANCE_MM = 200;

/** Folga para continuar no mesmo trecho quando outra linha passa perto. */
const SAME_PATH_MM = 60;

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
  private lastIndex: number;

  constructor(private readonly track: TrackRef) {
    const { xMm, zMm } = getTrackStartPose(track);
    this.startIndex = this.nearest(xMm, zMm).index;
    this.lastIndex = this.startIndex;
  }

  /** Ponto da linha mais próximo, na pista toda ou só perto de um ponto. */
  private nearest(xMm: number, zMm: number, around?: number): { index: number; distanceMm: number } {
    const { points } = getTrackLayout(this.track);
    const reach = around === undefined ? points.length / 2 : Math.ceil(points.length / SECTORS);
    let index = 0;
    let best = Infinity;
    points.forEach((p, i) => {
      const away = Math.abs(i - (around ?? i));
      if (Math.min(away, points.length - away) > reach) return;
      const d = Math.hypot(p.x - xMm, p.z - zMm);
      if (d < best) [best, index] = [d, i];
    });
    return { index, distanceMm: best };
  }

  /** Onde o robô está no percurso. Num cruzamento, vale o trecho em que ele já vinha. */
  private locate(xMm: number, zMm: number): { index: number; distanceMm: number } {
    const here = this.nearest(xMm, zMm, this.lastIndex);
    const anywhere = this.nearest(xMm, zMm);
    return here.distanceMm <= anywhere.distanceMm + SAME_PATH_MM ? here : anywhere;
  }

  lapTimeSec(nowSec: number): number {
    return nowSec - this.startSec;
  }

  update(xMm: number, zMm: number, nowSec: number, _speedMs = 0): void {
    const { index, distanceMm } = this.locate(xMm, zMm);
    if (distanceMm > MAX_DISTANCE_MM) return;
    this.lastIndex = index;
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
