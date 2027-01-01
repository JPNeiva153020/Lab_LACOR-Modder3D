import type { ArenaTelemetry } from '@lacor/physics-arena';

type Point = [number, number, number];
type Turn = [number, number, number, number];

/** A física anda sempre neste passo, em qualquer tela. */
export const TICK = 1 / 60;
/** Tempo que os passos podem tomar de um quadro. Em computador fraco a prova anda mais devagar, mas não aos trancos. */
const BUDGET_MS = 12;
/** Andou mais que isto em um passo: foi levado para outro lugar (largada, marcador), e não correu até lá. */
const LEAP_MM = 120;

export const mixNumber = (a: number, b: number, k: number): number => a + (b - a) * k;
const leapt = (a: Point, b: Point) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 > LEAP_MM ** 2;
export const mixPoint = (a: Point, b: Point, k: number): Point => (leapt(a, b) ? b : [mixNumber(a[0], b[0], k), mixNumber(a[1], b[1], k), mixNumber(a[2], b[2], k)]);

/** Entre dois passos o giro é pequeno: a média normalizada já é lisa. */
export function mixTurn(a: Turn, b: Turn, k: number): Turn {
  // q e -q são o mesmo giro: sem isto ele daria a volta pelo lado longo
  const side = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1;
  const q = a.map((v, i) => v * (1 - k) + b[i] * side * k) as Turn;
  const size = Math.hypot(...q) || 1;
  return q.map((v) => v / size) as Turn;
}

const mixMaybe = <T,>(a: T | null, b: T | null, mix: (a: T, b: T) => T): T | null => (a && b ? mix(a, b) : b);

/** A cena entre dois passos da física. Só o que se vê andar é misturado; os números do painel são os do último passo. */
export function mixTelemetry(a: ArenaTelemetry, b: ArenaTelemetry, k: number): ArenaTelemetry {
  if (a === b || k >= 1 || b.simTimeSec < a.simTimeSec || leapt(a.posMm, b.posMm)) return b;
  const point = (p: Point, q: Point) => mixPoint(p, q, k);
  const turn = (p: Turn, q: Turn) => mixTurn(p, q, k);
  return {
    ...b,
    posMm: point(a.posMm, b.posMm),
    quat: turn(a.quat, b.quat),
    sumoBoxPosMm: mixMaybe(a.sumoBoxPosMm, b.sumoBoxPosMm, point),
    sumoBoxQuat: mixMaybe(a.sumoBoxQuat, b.sumoBoxQuat, turn),
    ftcOpponentPosMm: mixMaybe(a.ftcOpponentPosMm, b.ftcOpponentPosMm, point),
    ftcOpponentQuat: mixMaybe(a.ftcOpponentQuat, b.ftcOpponentQuat, turn),
    brokenPartPosMm: mixMaybe(a.brokenPartPosMm, b.brokenPartPosMm, point),
    brokenPartQuat: mixMaybe(a.brokenPartQuat, b.brokenPartQuat, turn),
    seesaws: b.seesaws.map((tilt, i) => mixNumber(a.seesaws[i] ?? tilt, tilt, k)),
    ftcBalls: b.ftcBalls.map((ball, i) => (a.ftcBalls[i]?.id === ball.id ? { ...ball, posMm: point(a.ftcBalls[i].posMm, ball.posMm) } : ball)),
    objects: b.objects.map((o, i) => (a.objects[i]?.id === o.id ? { ...o, posMm: point(a.objects[i].posMm, o.posMm), quat: turn(a.objects[i].quat, o.quat) } : o)),
  };
}

/**
 * Liga o passo fixo da física ao ritmo da tela. Uma tela de 75 ou 144 quadros por segundo não bate com
 * os 60 passos: mostrar só o último passo deixa quadros com o robô parado, e ele parece travar.
 */
export class SmoothRun<T> {
  private debt = 0;
  private from: T;
  private to: T;

  constructor(
    first: T,
    private readonly mix: (a: T, b: T, k: number) => T,
    private readonly budgetMs = BUDGET_MS,
  ) {
    this.from = this.to = first;
  }

  /** O último passo, sem mistura. */
  get latest(): T {
    return this.to;
  }

  /** O robô foi posto em outro lugar: esquece de onde ele vinha. */
  sync(now: T): void {
    this.from = this.to = now;
    this.debt = 0;
  }

  /** Dá os passos que cabem no tempo do quadro e devolve o que mostrar. `step` devolve null quando a corrida parou. */
  advance(elapsedSec: number, step: () => T | null): T {
    this.debt += elapsedSec;
    const began = performance.now();
    while (this.debt >= TICK - 1e-9) {
      const next = step();
      if (next === null) {
        this.sync(this.to);
        break;
      }
      this.debt -= TICK;
      this.from = this.to;
      this.to = next;
      if (performance.now() - began > this.budgetMs) this.debt %= TICK;
    }
    return this.mix(this.from, this.to, Math.max(0, this.debt / TICK));
  }
}

/** Fração do caminho até o alvo neste quadro, igual em qualquer tela. `at60` é a fração em 60 quadros por segundo. */
export const ease = (at60: number, dtSec: number): number => 1 - (1 - at60) ** (dtSec * 60);
