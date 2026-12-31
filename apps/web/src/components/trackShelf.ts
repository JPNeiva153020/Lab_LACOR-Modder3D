import { MAX_OWN_POINTS, OBR_RULES, OWN_LIMIT_MM, decodeTiles, encodeTiles, type ObrRule, type OwnPath, type TileBoard } from '@lacor/physics-arena';

// O que a pessoa guarda neste aparelho: pistas, ladrilhos criados e a prova escolhida.

const TRACKS = 'lacor-pistas';
const TILES = 'lacor-ladrilhos';
const RULE = 'lacor-prova';
export const MAX_SAVED_TRACKS = 40;
const MAX_OWN_TILES = 30;

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}
function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Sem espaço ou janela anônima: só não fica guardado
  }
}
const list = (key: string): unknown[] => {
  const value = read(key);
  return Array.isArray(value) ? value : [];
};

export interface SavedTrack {
  name: string;
  code: string;
}
export const readTracks = (): SavedTrack[] =>
  list(TRACKS)
    .filter((t): t is SavedTrack => typeof (t as SavedTrack)?.name === 'string' && typeof (t as SavedTrack)?.code === 'string' && decodeTiles((t as SavedTrack).code) !== null)
    .slice(0, MAX_SAVED_TRACKS);
export const saveTracks = (tracks: SavedTrack[]): void => write(TRACKS, tracks.slice(0, MAX_SAVED_TRACKS));
export const savedOf = (name: string, board: TileBoard): SavedTrack => ({ name: name.trim().slice(0, 40) || 'Minha pista', code: encodeTiles(board) });

const inside = (v: unknown) => Number.isInteger(v) && Math.abs(v as number) <= OWN_LIMIT_MM && (v as number) % 10 === 0;
const isPath = (p: unknown): p is OwnPath => {
  const { out, points } = (p ?? {}) as Partial<OwnPath>;
  return [0, 1, 3].includes(out as number) && Array.isArray(points) && points.length > 0 && points.length <= MAX_OWN_POINTS && points.every((q) => inside(q?.x) && inside(q?.z));
};
export const readOwnTiles = (): OwnPath[] => list(TILES).filter(isPath).slice(0, MAX_OWN_TILES);
export const saveOwnTiles = (paths: OwnPath[]): void => write(TILES, paths.slice(-MAX_OWN_TILES));

export const readRule = (): ObrRule => {
  const rule = read(RULE);
  return typeof rule === 'string' && Object.hasOwn(OBR_RULES, rule) ? (rule as ObrRule) : 'livre';
};
export const saveRule = (rule: ObrRule): void => write(RULE, rule);

/** Baixa a pista vista de cima, para imprimir ou mandar no grupo da equipe. */
export async function downloadPicture(svg: SVGSVGElement, size: { width: number; depth: number }): Promise<void> {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const [width, height] = [1800, Math.round((1800 * size.depth) / size.width)];
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copy.setAttribute('width', String(width));
  copy.setAttribute('height', String(height));
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const draw = canvas.getContext('2d')!;
  draw.fillStyle = '#ffffff';
  draw.fillRect(0, 0, width, height);
  draw.drawImage(image, 0, 0, width, height);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'));
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'pista-lab-lacor.png';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
