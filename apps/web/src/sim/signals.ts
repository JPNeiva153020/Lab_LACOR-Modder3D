import type { PinTrace } from '@lacor/sim-kernel';

export interface SerialSample {
  ms: number;
  values: Record<string, number>;
}

export const MAX_SERIES = 8;
const MAX_SAMPLES = 1500;

/**
 * Números de uma linha da Serial. Aceita "Distancia: 28.5 cm", "R 34 G 120" e "512,498,30",
 * os mesmos jeitos do Plotter do Arduino.
 */
export function parseSerialLine(line: string): Record<string, number> | null {
  const plain = line.trim().split(/[\s,;]+/).filter(Boolean);
  if (plain.length > 0 && plain.every((p) => /^-?\d+(\.\d+)?$/.test(p))) {
    return Object.fromEntries(plain.slice(0, MAX_SERIES).map((p, i) => [plain.length > 1 ? `Valor ${i + 1}` : 'Valor', Number(p)]));
  }
  const values: Record<string, number> = {};
  for (const [, label, value] of line.matchAll(/([\p{L}_][\p{L}\d_]*)\s*[:=\s]\s*(-?\d+(?:\.\d+)?)/gu)) {
    if (Object.keys(values).length < MAX_SERIES || label in values) values[label] = Number(value);
  }
  return Object.keys(values).length > 0 ? values : null;
}

/** Leituras numéricas da Serial desde que o código ligou. */
export class SerialHistory {
  samples: SerialSample[] = [];
  /** Na ordem em que apareceram: a cor de cada uma não muda. */
  names: string[] = [];

  add(lines: Array<{ tsMs: number; line: string }>): void {
    for (const { tsMs, line } of lines) {
      const values = parseSerialLine(line);
      if (!values) continue;
      for (const name of Object.keys(values)) {
        if (!this.names.includes(name) && this.names.length < MAX_SERIES) this.names.push(name);
      }
      this.samples.push({ ms: tsMs, values });
    }
    if (this.samples.length > MAX_SAMPLES) this.samples = this.samples.slice(-MAX_SAMPLES);
  }

  clear(): void {
    this.samples = [];
    this.names = [];
  }

  toCsv(): string {
    const cell = (text: string) => `"${text.replaceAll('"', '""')}"`;
    const rows = this.samples.map((s) => [s.ms, ...this.names.map((n) => s.values[n] ?? '')].join(','));
    return [['tempo_ms', ...this.names.map(cell)].join(','), ...rows].join('\n');
  }
}

export const serialHistory = new SerialHistory();

/** Trecho a mostrar: com sinal rápido, começa sempre em uma subida, para a onda ficar parada. */
export function triggerView(trace: PinTrace, windowMs: number): [number, number] {
  const latest = trace.toMs - windowMs * 0.9;
  for (let i = trace.edges.length - 1; i >= 0; i--) {
    const { ms, high } = trace.edges[i];
    if (high && ms <= latest) return [ms - windowMs * 0.1, ms + windowMs * 0.9];
  }
  return [trace.toMs - windowMs, trace.toMs];
}

export interface SignalMeasure {
  hz: number;
  /** Fração do tempo em nível alto. */
  duty: number;
  pulseUs: number;
}

/** Frequência, ciclo ativo e largura do último pulso alto; null sem pelo menos dois ciclos começados. */
export function measureSignal({ edges }: PinTrace): SignalMeasure | null {
  const rises = edges.flatMap((e, i) => (e.high ? [i] : []));
  if (rises.length < 2) return null;
  const [first, last] = [rises[0], rises[rises.length - 1]];
  const span = edges[last].ms - edges[first].ms;
  let high = 0;
  for (const i of rises.slice(0, -1)) high += edges[i + 1].ms - edges[i].ms;
  const lastPulse = rises[rises.length - 2];
  return {
    hz: (rises.length - 1) / (span / 1000),
    duty: high / span,
    pulseUs: (edges[lastPulse + 1].ms - edges[lastPulse].ms) * 1000,
  };
}

/** Desenho em degraus. Trocas que caem no mesmo ponto da tela viram um traço só. */
export function digitalPath(trace: PinTrace, [from, to]: [number, number], width: number, height: number): string {
  const y = (high: boolean) => (high ? 2 : height - 2);
  const x = (ms: number) => ((ms - from) / (to - from)) * width;
  let level = trace.startHigh;
  const visible = trace.edges.filter((e) => {
    if (e.ms > to) return false;
    if (e.ms >= from) return true;
    level = e.high;
    return false;
  });
  let path = `M${Math.max(0, x(trace.fromMs)).toFixed(1)} ${y(level)}`;
  let column = -1;
  for (const edge of visible) {
    const at = Math.round(x(edge.ms) * 2) / 2;
    if (at !== column) path += `H${at}`;
    path += at === column ? `V${y(!edge.high)}V${y(edge.high)}` : `V${y(edge.high)}`;
    if (at === column) path = path.replace(/(V[\d.]+){6,}$/, `V2V${height - 2}V${y(edge.high)}`);
    column = at;
  }
  return `${path}H${Math.min(width, Math.max(0, x(trace.toMs))).toFixed(1)}`;
}
