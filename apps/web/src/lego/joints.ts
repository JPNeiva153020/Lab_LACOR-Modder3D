import type { LegoExtra, LegoPiece } from '@lacor/schema';
import { extraSize, overlap, restingY, turnVec, type Solid } from './freeBuild.js';
import { PIECES, piecePegs, pieceBoxes, pieceHoles, type Hole } from './pieces.js';

// Como as peças se prendem: furos alinhados, pinos e eixos que entram neles, e o que só está encostado.

type Vec = [number, number, number];

/** Uma peça no lugar, como ela ocupa espaço e por onde se prende. */
export interface Body extends Solid {
  boxes: Solid[];
  holes: Hole[];
  /** Pino ou eixo: entra nos furos das outras peças. */
  insert?: 0 | 1 | 2;
  /** Viga, quadro, conector, pino ou eixo: serve para segurar outra peça. */
  binds: boolean;
  /** Furos que ainda não estão desenhados um a um, como os dos motores: pino e eixo entram em qualquer ponto. */
  open?: boolean;
}

const axisOf = (v: Vec) => v.findIndex((n) => Math.abs(n) > 0.5) as 0 | 1 | 2;
const unit = (axis: 0 | 1 | 2): Vec => [0, 1, 2].map((k) => (k === axis ? 1 : 0)) as Vec;
const plus = (a: Vec, b: readonly number[]): Vec => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

const PASSIVE = new Set(['Rodas e apoio', 'Contrapesos', 'Eletrônica']);
export function pieceBody({ piece, at, turn = [0, 0, 0] }: Pick<LegoExtra, 'piece' | 'at' | 'turn'>): Body {
  const { size, group } = PIECES[piece];
  const insert = piecePegs(piece);
  return {
    at,
    size: extraSize(size, turn),
    boxes: pieceBoxes(piece).map((b) => ({ at: plus(at, turnVec([...b.at], turn)), size: extraSize([...b.size], turn) })),
    holes: pieceHoles(piece).map((h) => ({ at: plus(at, turnVec([...h.at], turn)), axis: axisOf(turnVec(unit(h.axis), turn)), reach: h.reach })),
    ...(insert && { insert: axisOf(turnVec([0, 0, 1], turn)) }),
    binds: !PASSIVE.has(group),
  };
}
export const plainBody = (solid: Solid, more: Partial<Body> = {}): Body => ({ at: solid.at, size: solid.size, boxes: [solid], holes: [], binds: false, ...more });

const LOOSE_FIT = 0.6;
const across = (axis: 0 | 1 | 2) => ([0, 1, 2] as const).filter((k) => k !== axis);
/** O pino passa por dentro de um furo da outra peça. */
const through = (pin: Body, other: Body) =>
  other.open || other.holes.some((h) => h.axis === pin.insert && across(h.axis).every((k) => Math.abs(h.at[k] - pin.at[k]) < 0.8));

/** Uma peça entra na outra onde não há furo. */
export function crosses(a: Body, b: Body): boolean {
  if (overlap(a, b) <= LOOSE_FIT) return false;
  if (!a.boxes.some((p) => b.boxes.some((q) => overlap(p, q) > LOOSE_FIT))) return false;
  if (a.insert !== undefined && b.insert === undefined) return !through(a, b);
  if (b.insert !== undefined && a.insert === undefined) return !through(b, a);
  return true;
}

/** Encostadas por uma face, e não só por uma quina; ou uma dentro do furo da outra. */
export const touches = (a: Body, b: Body): boolean =>
  overlap(a, b) > -1.5 &&
  a.boxes.some((p) =>
    b.boxes.some((q) => {
      const depth = [0, 1, 2].map((k) => (p.size[k] + q.size[k]) / 2 - Math.abs(p.at[k] - q.at[k])).sort((x, y) => x - y);
      return depth[0] > -1.5 && depth[1] > 1.5;
    }),
  );

/** Lugar mais perto em que um furo da peça fica alinhado com um furo das outras, sem entrar em nenhuma. */
export function snapAt(piece: LegoPiece, at: Vec, turn: Vec | undefined, others: Body[], reachMm = 14): Vec | null {
  const own = pieceBody({ piece, at, turn });
  const insert = own.insert;
  const mine: Hole[] = insert === undefined ? own.holes : [{ at, axis: insert, reach: own.size[insert] / 2 }];
  const found = new Map<string, { to: Vec; far: number }>();
  for (const other of others) {
    if (insert !== undefined && other.insert !== undefined) continue;
    const pegs: Hole[] = other.insert === undefined ? other.holes : [{ at: other.at, axis: other.insert, reach: other.size[other.insert] / 2 }];
    for (const theirs of pegs) {
      for (const hole of mine) {
        if (hole.axis !== theirs.axis) continue;
        const axis = hole.axis;
        const move: Vec = [0, 0, 0];
        for (const k of across(axis)) move[k] = theirs.at[k] - hole.at[k];
        if (Math.hypot(...move) > reachMm) continue;
        const along = hole.at[axis] - theirs.at[axis];
        // Pino e eixo correm no furo de meio em meio módulo; as outras ficam face com face
        const steps = insert !== undefined || other.insert !== undefined ? [Math.round(along / 4) * 4, Math.round(along / 4) * 4 + 4, Math.round(along / 4) * 4 - 4].filter((s) => Math.abs(s) < hole.reach + theirs.reach - 2) : [hole.reach + theirs.reach, -hole.reach - theirs.reach];
        for (const step of steps) {
          const to = [...move] as Vec;
          to[axis] = step - along;
          const far = Math.hypot(...to);
          if (far <= reachMm) found.set(to.map((v) => v.toFixed(1)).join(), { to, far });
        }
      }
    }
  }
  const near = [...found.values()].sort((a, b) => a.far - b.far).slice(0, 60);
  for (const { to } of near) {
    const spot = plus(at, to).map((v) => Math.round(v * 10) / 10) as Vec;
    const body = pieceBody({ piece, at: spot, turn });
    if (body.at[1] - body.size[1] / 2 > -0.1 && !others.some((o) => crosses(body, o))) return spot;
  }
  return null;
}

/** Peça nova: presa na que está escolhida, no furo livre mais perto; senão, em cima do robô. */
export function newExtra(piece: LegoPiece, others: Body[], near?: Solid): LegoExtra {
  const { size } = PIECES[piece];
  if (near) {
    const spot = snapAt(piece, [near.at[0], near.at[1] + (near.size[1] + size[1]) / 2, near.at[2]], undefined, others.filter((o) => overlap(o, { at: near.at, size: near.size }) > -0.5), 80);
    if (spot && !others.some((o) => crosses(pieceBody({ piece, at: spot }), o))) return { piece, at: spot };
  }
  const at: Vec = [0, 380, 24];
  at[1] = restingY({ at, size }, others.flatMap((o) => o.boxes));
  return { piece, at };
}
