import type { ArenaTelemetry, ControlMode } from '@lacor/physics-arena';

export interface LapSample {
  /** Ponto da volta, de 0 a 1: permite comparar duas voltas no mesmo lugar da pista. */
  progress: number;
  /** Posição da linha na barra: negativo = à esquerda, positivo = à direita. */
  error: number;
}

export interface LapRecord {
  /** Aumenta cada vez que o robô volta para a largada. */
  attempt: number;
  lap: number;
  driver: ControlMode;
  timeSec: number;
  /** Erro médio (RMS) em relação ao centro da linha: quanto menor, mais lisa a volta. */
  rmsError: number;
  offLinePct: number;
  topSpeedMs: number;
  samples: LapSample[];
}

/** Erro usado quando nenhum sensor vê a linha. */
export const LOST_ERROR = 3.5;
/** 10 minutos a 60 leituras por segundo. */
const MAX_ROWS = 36_000;

const COLUMNS = [
  'tentativa', 'volta', 'tempo_s', 'x_mm', 'z_mm', 'velocidade_m_s', 'erro_linha', 'na_linha',
  'roda_esq_pct', 'roda_dir_pct', 'bateria_v', 'corrente_a',
];

/** Mede cada volta e guarda a telemetria da pista atual. */
export class TrackLog {
  private rows: number[][] = [];
  private samples: LapSample[] = [];
  private attempt = 1;
  private lastTime = 0;
  private lapsSeen = 0;
  private invalidSeen = 0;
  private lastError = 0;
  private topSpeed = 0;
  private offLine = 0;
  /** O robô já andou nesta tentativa. */
  private moving = false;

  private startLap(): void {
    this.samples = [];
    this.topSpeed = 0;
    this.offLine = 0;
  }

  /** Registra uma leitura. Devolve a volta que acabou de fechar. */
  push(t: ArenaTelemetry, driver: ControlMode): LapRecord | null {
    if (t.simTimeSec < this.lastTime) {
      if (this.moving) this.attempt++;
      this.moving = false;
      this.lapsSeen = 0;
      this.invalidSeen = 0;
      this.lastError = 0;
      this.startLap();
    } else if (t.simTimeSec === this.lastTime) return null;
    this.lastTime = t.simTimeSec;
    // Parado na largada, antes de o código ligar, não é corrida
    if (!this.moving && t.speedMs < 0.03) return null;
    this.moving = true;

    let closed: LapRecord | null = null;
    if (t.lapTimesSec.length > this.lapsSeen) {
      const count = Math.max(1, this.samples.length);
      closed = {
        attempt: this.attempt,
        lap: t.lapTimesSec.length,
        driver,
        timeSec: t.lapTimesSec[t.lapTimesSec.length - 1],
        rmsError: Math.sqrt(this.samples.reduce((sum, s) => sum + s.error ** 2, 0) / count),
        offLinePct: (100 * this.offLine) / count,
        topSpeedMs: this.topSpeed,
        samples: this.samples,
      };
      this.lapsSeen = t.lapTimesSec.length;
    }
    if (closed || t.invalidLaps > this.invalidSeen) this.startLap();
    this.invalidSeen = t.invalidLaps;

    const error = t.onLine ? t.lineError : Math.sign(this.lastError || 1) * LOST_ERROR;
    if (t.onLine) this.lastError = t.lineError;
    else this.offLine++;
    this.topSpeed = Math.max(this.topSpeed, t.speedMs);
    this.samples.push({ progress: t.lapProgress, error });
    this.rows.push([
      this.attempt, t.lapTimesSec.length + 1, t.simTimeSec, t.posMm[0], t.posMm[2], t.speedMs, error, t.onLine ? 1 : 0,
      Math.round(t.wheelThrottle[0] * 100), Math.round(t.wheelThrottle[1] * 100), t.batteryVoltageV, t.totalCurrentA,
    ]);
    if (this.rows.length > MAX_ROWS) this.rows.splice(0, MAX_ROWS / 10);
    return closed;
  }

  /** Recomeça; `attempt` continua a contagem das voltas já guardadas no projeto. */
  clear(attempt = 1): void {
    this.rows = [];
    this.attempt = attempt;
    this.moving = false;
    this.startLap();
  }

  get isEmpty(): boolean {
    return this.rows.length === 0;
  }

  /** Planilha com ponto e vírgula e vírgula decimal, como o Excel em português abre. */
  toCsv(): string {
    const lines = this.rows.map((row) => row.map((v) => String(v).replace('.', ',')).join(';'));
    return `\uFEFF${[COLUMNS.join(';'), ...lines].join('\r\n')}\r\n`;
  }
}

export const bestLap = <T extends { timeSec: number }>(laps: T[]): T | undefined =>
  laps.reduce<T | undefined>((best, lap) => (!best || lap.timeSec < best.timeSec ? lap : best), undefined);
