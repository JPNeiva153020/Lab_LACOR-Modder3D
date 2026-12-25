export type Vec3 = [number, number, number];
export interface Box {
  id: string;
  min: Vec3;
  max: Vec3;
}
export type Moves = Record<string, Vec3>;
export type AlignTo = 'min' | 'center' | 'max';

const at = (box: Box, axis: number, to: AlignTo) =>
  to === 'min' ? box.min[axis] : to === 'max' ? box.max[axis] : (box.min[axis] + box.max[axis]) / 2;
const along = (axis: number, by: number): Vec3 => {
  const move: Vec3 = [0, 0, 0];
  move[axis] = Number(by.toFixed(2)) + 0;
  return move;
};

/** Leva as outras peças até a primeira da lista, que não sai do lugar. */
export function alignMoves([anchor, ...others]: Box[], axis: 0 | 1 | 2, to: AlignTo): Moves {
  return Object.fromEntries(others.map((box) => [box.id, along(axis, at(anchor, axis, to) - at(box, axis, to))]));
}

/** Deixa a mesma distância entre os centros. As duas das pontas não saem do lugar. */
export function distributeMoves(boxes: Box[], axis: 0 | 1 | 2): Moves {
  const sorted = [...boxes].sort((a, b) => at(a, axis, 'center') - at(b, axis, 'center'));
  const first = at(sorted[0], axis, 'center');
  const step = (at(sorted[sorted.length - 1], axis, 'center') - first) / (sorted.length - 1);
  return Object.fromEntries(
    sorted.slice(1, -1).map((box, i) => [box.id, along(axis, first + step * (i + 1) - at(box, axis, 'center'))]),
  );
}

/** Põe ou tira um item da seleção. O primeiro escolhido é a referência do alinhamento. */
export function toggleSelected(primary: string | null, extra: string[], id: string): [string | null, string[]] {
  if (primary === null) return [id, []];
  if (id === primary) return [extra[0] ?? null, extra.slice(1)];
  return [primary, extra.includes(id) ? extra.filter((e) => e !== id) : [...extra, id]];
}

export const shifted = (position: Vec3, move: Vec3 | undefined): Vec3 =>
  move ? [position[0] + move[0], position[1] + move[1], position[2] + move[2]].map((v) => Number(v.toFixed(2))) as Vec3 : position;
