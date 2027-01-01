import type { LegoPiece } from '@lacor/schema';
import type { PartSpec } from './parts.js';
import type { Solid } from './freeBuild.js';

// Peças da montagem livre. O furo da LEGO Technic repete a cada 8 mm: as medidas saem da contagem de furos e dentes.
// Peso sem ficha nem catálogo fica marcado como estimado.

export const M = 8;
/** Braço de vigas: quantos furos, onde fica o meio e quanto gira (graus, visto de cima). */
export interface Arm {
  holes: number;
  at: readonly [x: number, z: number];
  deg?: number;
  /** Furos de lado, em vez de para cima. */
  side?: true;
}

/** Desenho por blocos: cada caixa ou disco com a cor e o centro, a partir do meio da peça. */
export type Block =
  | { box: readonly [number, number, number]; at: readonly [number, number, number]; paint: string; peg?: true }
  | { disc: readonly [radius: number, length: number, axis: 'x' | 'y' | 'z']; at: readonly [number, number, number]; paint: string; hole?: true; peg?: true };
/** No lugar da cor: usa a que a pessoa escolheu. */
export const OWN = 'own';
export type PieceShape =
  | { kind: 'blocks'; blocks: Block[] }
  | { kind: 'arms'; arms: Arm[]; thin?: true }
  | { kind: 'axle'; stop?: true }
  | { kind: 'elbow'; deg: number | null; pivot: readonly [x: number, z: number] }
  | { kind: 'gear'; teeth: number; bevel?: true }
  | { kind: 'knob' | 'worm' | 'rack' | 'turntable' | 'bush' | 'joiner' | 'crossBlock' | 'cube' | 'pin' | 'angle' | 'weight' | 'tyre' | 'handle' | 'shovel' | 'bumper' | 'shade' | 'finger' | 'basket' | 'plate' | 'cover' };

/**
 * Em que kit vem: nos dois, só em um, vendida à parte, ou feita pela equipe.
 * Conferido nos cartazes de peças da LEGO Education (documento 11): SPIKE 45678 com a expansão 45680, e EV3 45544.
 */
export type PieceKit = 'both' | 'spike' | 'ev3' | 'loose' | 'team';
export const KIT_NAMES: Record<PieceKit, string> = { both: 'SPIKE e EV3', spike: 'SPIKE', ev3: 'EV3', loose: 'Compra à parte', team: 'Peça da equipe' };
export const PIECE_GROUPS = ['Vigas', 'Vigas em ângulo', 'Quadros e placas', 'Conectores', 'Ligar centrais', 'Eixos', 'Engrenagens', 'Rodas e apoio', 'Contrapesos', 'Para a OBR', 'Eletrônica', 'Feitas pela equipe'] as const;
export type PieceGroup = (typeof PIECE_GROUPS)[number];

export interface PieceSpec extends PartSpec {
  group: PieceGroup;
  kit: PieceKit;
  /** O que faltar aqui é desenhado pelo nome, como sempre foi. */
  shape?: PieceShape;
}

const PIN_GRAMS = 0.2;
/** Peso de uma viga pelo número de furos: catálogo BrickLink, com os tamanhos intermediários interpolados. */
const BEAM_GRAMS = [[2, 0.4], [3, 0.7], [5, 1.25], [7, 1.74], [9, 2.59], [11, 2.8], [13, 3.3], [15, 4]] as const;
export function beamGrams(holes: number): number {
  // Acima de 15 furos não existe peça única: são duas emendadas
  if (holes > 15) return beamGrams(15) + beamGrams(Math.max(2, holes - 15));
  const i = Math.max(1, BEAM_GRAMS.findIndex(([h]) => h >= holes));
  const [[h0, g0], [h1, g1]] = [BEAM_GRAMS[i - 1], BEAM_GRAMS[i]];
  return g0 + ((g1 - g0) * (Math.max(2, holes) - h0)) / (h1 - h0);
}
/** Eixo em cruz: 1,3 g nos 9 módulos (72 mm). */
export const axleGrams = (mm: number) => (mm / M) * 0.145;

const beam = (holes: number, kit: PieceKit = 'both'): PieceSpec => ({ name: `Viga de ${holes} furos`, group: 'Vigas', kit, size: [M, M, holes * M], grams: beamGrams(holes) + 2 * PIN_GRAMS });

const rad = (deg = 0) => (deg * Math.PI) / 180;
/** Braços postos no meio da caixa, com a caixa medida por eles. holes: total de furos, para o peso. */
function arms(name: string, group: PieceGroup, kit: PieceKit, list: Arm[], holes: number, thin?: true): PieceSpec {
  const ends = list.flatMap(({ holes: n, at: [x, z], deg }) => [-1, 1].map((s) => [x + s * (n - 1) * 4 * Math.sin(rad(deg)), z + s * (n - 1) * 4 * Math.cos(rad(deg))]));
  const range = (k: 0 | 1) => [Math.min(...ends.map((e) => e[k])) - 4, Math.max(...ends.map((e) => e[k])) + 4];
  const [[x0, x1], [z0, z1]] = [range(0), range(1)];
  const middle = [(x0 + x1) / 2, (z0 + z1) / 2];
  const round = (v: number) => Math.round(v * 10) / 10;
  return {
    name,
    group,
    kit,
    size: [round(x1 - x0), thin ? 4 : M, round(z1 - z0)],
    // Viga fina: metade da altura, metade do peso
    grams: Math.round(((thin ? 0.5 : 1) * beamGrams(holes) + 2 * PIN_GRAMS) * 100) / 100,
    estimated: true,
    shape: { kind: 'arms', arms: list.map((a) => ({ ...a, at: [a.at[0] - middle[0], a.at[1] - middle[1]] as const })), ...(thin && { thin }) },
  };
}
/** Viga dobrada: a primeira parte vai para trás; a segunda sai do mesmo furo, no ângulo dado. */
const bent = (name: string, a: number, b: number, deg: number, kit: PieceKit, group: PieceGroup = 'Vigas em ângulo'): PieceSpec => {
  const out = (b - 1) * 4;
  return arms(name, group, kit, [{ holes: a, at: [0, (a - 1) * 4] }, { holes: b, at: [out * Math.sin(rad(deg)), -out * Math.cos(rad(deg))], deg: 180 - deg }], a + b - 1);
};
const frame = (name: string, across: number, along: number, kit: PieceKit): PieceSpec =>
  arms(
    name,
    'Quadros e placas',
    kit,
    [-1, 1].flatMap((s): Arm[] => [
      { holes: along, at: [s * (across - 1) * 4, 0], side: true },
      { holes: across - 2, at: [0, s * (along - 1) * 4], deg: 90 },
    ]),
    1,
  );
const framed = (p: PieceSpec, across: number, along: number): PieceSpec => ({ ...p, grams: Math.round((2 * beamGrams(along) + 2 * beamGrams(across - 2) + 4 * PIN_GRAMS) * 100) / 100 });
const axle = (modules: number, kit: PieceKit = 'both', stop?: true): PieceSpec => ({
  name: `Eixo de ${modules} módulos${stop ? ', com batente' : ''}`,
  group: 'Eixos',
  kit,
  size: stop ? [6, 6, modules * M] : [4.8, 4.8, modules * M],
  grams: Math.round(axleGrams(modules * M) * 100) / 100,
  ...(stop && { estimated: true }),
  shape: { kind: 'axle', ...(stop && { stop }) },
});
/** Duas engrenagens encaixam quando a distância entre os eixos, em mm, é a soma dos dentes dividida por 2. */
const gear = (teeth: number, grams: number, kit: PieceKit, bevel?: true): PieceSpec => ({
  name: `Engrenagem ${bevel ? 'cônica ' : ''}de ${teeth} dentes`,
  group: 'Engrenagens',
  kit,
  size: [M, teeth + 2, teeth + 2],
  grams,
  estimated: true,
  shape: { kind: 'gear', teeth, ...(bevel && { bevel }) },
});
const small = (name: string, group: PieceGroup, kit: PieceKit, size: PartSpec['size'], grams: number, kind: Exclude<PieceShape['kind'], 'arms' | 'axle' | 'gear' | 'blocks' | 'elbow'>): PieceSpec => ({ name, group, kit, size, grams, estimated: true, shape: { kind } });

const [GREEN, BLUE, DARK, SILVER, GOLD] = ['#1e6b3c', '#1b5fa8', '#1c1f24', '#b9bfc6', '#c9a227'];
const box = (w: number, h: number, d: number, paint: string, x = 0, y = 0, z = 0): Block => ({ box: [w, h, d], at: [x, y, z], paint });
const disc = (radius: number, length: number, axis: 'x' | 'y' | 'z', paint: string, x = 0, y = 0, z = 0): Block => ({ disc: [radius, length, axis], at: [x, y, z], paint });
/** Placa deitada: o circuito embaixo e os componentes em cima, dentro da altura h. */
const pcb = (w: number, h: number, d: number, paint: string, top: Array<[w: number, h: number, d: number, paint: string, x: number, z: number]>): Block[] => [
  box(w, 1.6, d, paint, 0, 0.8 - h / 2),
  ...top.map(([bw, bh, bd, color, x, z]) => box(bw, Math.min(bh, h - 1.6), bd, color, x, 1.6 - h / 2 + Math.min(bh, h - 1.6) / 2, z)),
];
/** Duas fileiras de pinos ao longo da placa. */
const headers = (w: number, d: number, h = 2.5): Array<[number, number, number, string, number, number]> => [-1, 1].map((s) => [2.5, h, d, DARK, s * (w / 2 - 2), 0]);

// Medidas dos desenhos dos fabricantes; o peso muda com o fornecedor, por isso fica como estimado
export const ELECTRONICS = {
  uno: pcb(53.4, 15, 68.6, BLUE, [[12, 11, 16, SILVER, -15, 28], [9, 11, 14, DARK, 17, 27], [10, 4, 34, DARK, 9, -12], ...headers(53.4, 44, 8)]),
  nano: pcb(18, 8, 45, BLUE, [[7.5, 4, 9, SILVER, 0, 18], [7, 1.2, 7, DARK, 0, -3], ...headers(18, 38)]),
  esp32: pcb(28, 5, 55, DARK, [[18, 3.2, 20, SILVER, 0, -15], [8, 3, 6, SILVER, 0, 24], ...headers(28, 46)]),
  pico: pcb(21, 5, 51, GREEN, [[8, 3, 6, SILVER, 0, 23], [7, 1, 7, DARK, 0, 0], ...headers(21, 48, 1)]),
  pizero: pcb(30, 6, 65, GREEN, [[14, 1.4, 14, DARK, -3, -4], [11, 1.4, 12, SILVER, -4, -24], [5, 4, 51, DARK, 11.5, 0], [6, 3, 8, SILVER, -11, 20]]),
  pi5: pcb(56, 17, 85, GREEN, [[15, 15, 17, SILVER, -18, 33], [15, 15, 17, SILVER, 2, 33], [16, 13, 21, SILVER, 19, 31], [17, 2.4, 17, SILVER, 0, -8], [5, 8, 51, DARK, 24, -14]]),
} satisfies Record<string, Block[]>;
const part = (name: string, size: PartSpec['size'], grams: number, blocks: Block[], group: PieceGroup = 'Eletrônica', kit: PieceKit = 'loose'): PieceSpec => ({ name, group, kit, size, grams, estimated: true, shape: { kind: 'blocks', blocks } });

/** Peça por blocos, com o tamanho medido pelo desenho e o meio no centro dele. */
function built(name: string, group: PieceGroup, kit: PieceKit, grams: number, blocks: Block[]): PieceSpec {
  const half = (b: Block): number[] => ('box' in b ? b.box.map((v) => v / 2) : ['x', 'y', 'z'].map((k) => (k === b.disc[2] ? b.disc[1] / 2 : b.disc[0])));
  const solid = blocks.filter((b) => !('hole' in b && b.hole));
  const low = [0, 1, 2].map((k) => Math.min(...solid.map((b) => b.at[k] - half(b)[k])));
  const high = [0, 1, 2].map((k) => Math.max(...solid.map((b) => b.at[k] + half(b)[k])));
  const middle = low.map((v, k) => (v + high[k]) / 2);
  const round = (v: number) => Math.round(v * 10) / 10;
  return {
    name,
    group,
    kit,
    size: [0, 1, 2].map((k) => round(high[k] - low[k])) as PartSpec['size'],
    grams,
    estimated: true,
    shape: { kind: 'blocks', blocks: blocks.map((b) => ({ ...b, at: b.at.map((v, k) => v - middle[k]) as [number, number, number] })) },
  };
}
/** Furo que atravessa uma parede de tantos mm. */
const hole = (axis: 'x' | 'y' | 'z', thick: number, x = 0, y = 0, z = 0): Block => ({ disc: [2.45, thick + 0.4, axis], at: [x, y, z], paint: DARK, hole: true });
const peg = (axis: 'x' | 'y' | 'z', length: number, x = 0, y = 0, z = 0): Block => ({ disc: [2.4, length, axis], at: [x, y, z], paint: '#2a2e33', peg: true });
/** Posições de furo em fila, centradas. */
const row = (n: number, mid = 0): number[] => Array.from({ length: n }, (_, i) => mid + (i - (n - 1) / 2) * M);
/** Chapa com furos de 8 em 8 mm, virados para cima. */
const grid = (across: number, along: number, thick: number, y = 0, paint = OWN): Block[] => [
  box(across * M, thick, along * M, paint, 0, y),
  ...row(across).flatMap((x) => row(along).map((z) => hole('y', thick, x, y, z))),
];
/** Viga reta com furos, em qualquer direção. */
const bar = (holes: number, along: 'x' | 'y' | 'z', open: 'x' | 'y' | 'z', x = 0, y = 0, z = 0, paint = OWN): Block[] => {
  const size: [number, number, number] = [M, M, M];
  const k = 'xyz'.indexOf(along);
  size[k] = holes * M;
  return [
    box(...size, paint, x, y, z),
    ...row(holes).map((v) => {
      const at: [number, number, number] = [x, y, z];
      at[k] += v;
      return hole(open, M, ...at);
    }),
  ];
};
/** Tijolo Technic: pinos em cima e um furo entre cada dois. */
const brick = (studs: number, grams: number): PieceSpec =>
  built(`Tijolo Technic de 1 × ${studs}`, 'Vigas', 'loose', grams, [box(M, 9.6, studs * M, OWN), ...row(studs).map((z) => disc(2.4, 1.8, 'y', OWN, 0, 5.7, z)), ...row(studs - 1).map((z) => hole('x', M, 0, 1, z))]);
const studPlate = (along: number, grams: number): PieceSpec =>
  built(`Chapa furada de 2 × ${along}`, 'Quadros e placas', 'loose', grams, [box(16, 3.2, along * M, OWN), ...row(2).flatMap((x) => row(along).map((z) => disc(2.4, 1.8, 'y', OWN, x, 2.5, z))), ...row(along - 1).map((z) => hole('y', 3.2, 0, 0, z))]);
const elbow = (n: number, deg: number | null, label: string): PieceSpec => {
  const a = rad(deg ?? 0);
  const tips = [[0, 4], [0, -12], [3.6, 0], [-3.6, 0], ...(deg === null ? [] : [-1, 1].map((s) => [12 * Math.sin(a) + s * 3.5 * Math.cos(a), -12 * Math.cos(a) + s * 3.5 * Math.sin(a)]))];
  const [x0, x1, z0, z1] = [Math.min(...tips.map((t) => t[0])), Math.max(...tips.map((t) => t[0])), Math.min(...tips.map((t) => t[1])), Math.max(...tips.map((t) => t[1]))];
  return { name: `Conector nº ${n}, ${label}`, group: 'Conectores', kit: 'loose', size: [Math.round((x1 - x0) * 10) / 10, M, Math.round((z1 - z0) * 10) / 10], grams: deg === null ? 0.6 : 0.9, estimated: true, shape: { kind: 'elbow', deg, pivot: [-(x0 + x1) / 2, -(z0 + z1) / 2] } };
};
const pinLike = (name: string, modules: number, grams: number, kit: PieceKit, blocks: Block[]): PieceSpec => built(name, 'Conectores', kit, grams, blocks.length ? blocks : [disc(2.4, modules * M, 'z', '#9aa1a8')]);
const shock = (modules: string, length: number, grams: number): PieceSpec =>
  built(`Amortecedor de ${modules} módulos`, 'Conectores', 'loose', grams, [
    disc(2.6, length - 8, 'z', '#8d949b'),
    ...Array.from({ length: Math.floor((length - 26) / 5) }, (_, i) => disc(6.8, 2, 'z', '#f0b90b', 0, 0, i * 5 - (length - 26) / 2 + 2)),
    disc(6, 8, 'z', DARK, 0, 0, length / 2 - 12),
    ...[-1, 1].flatMap((s) => [disc(4, 8, 'x', DARK, 0, 0, s * (length / 2 - 4)), hole('x', 8, 0, 0, s * (length / 2 - 4))]),
  ]);
const roller = (diameter: number, width: number, grams: number): PieceSpec =>
  built(`Roda omnidirecional de ${diameter} mm`, 'Rodas e apoio', 'loose', grams, [
    disc(diameter / 2 - 4, width - 4, 'x', '#d8dcdf'),
    ...Array.from({ length: 10 }, (_, i): Block => disc(3.4, width, 'x', '#1b1d20', 0, Math.cos((i * Math.PI) / 5) * (diameter / 2 - 3.4), Math.sin((i * Math.PI) / 5) * (diameter / 2 - 3.4))),
    hole('x', width),
  ]);
/** Torre para duas centrais, uma em cima da outra: quatro colunas furadas, presas em cima. */
const tower = (name: string, inside: number, tall: number, grams: number): PieceSpec =>
  built(name, 'Ligar centrais', 'team', grams, [
    ...[-1, 1].flatMap((x) => [-1, 1].flatMap((z) => bar(tall, 'y', 'x', x * (inside / 2 + 4), 0, z * 40))),
    ...[-1, 1].flatMap((z) => bar(inside / M + 2, 'x', 'z', 0, tall * 4 + 4, z * 40)),
  ]);

export const CASTER: PartSpec = { name: 'Esfera de apoio', size: [24, 26, 24], grams: 27.8 };

/** Deitadas e apontadas para a frente. As vigas já contam dois pinos. */
export const PIECES: Record<LegoPiece, PieceSpec> = {
  beam2: beam(2),
  beam3: beam(3),
  beam5: beam(5),
  beam7: beam(7),
  beam9: beam(9),
  beam11: beam(11),
  beam13: beam(13),
  beam15: beam(15),
  thin2: arms('Viga fina de 2 furos', 'Vigas', 'loose', [{ holes: 2, at: [0, 0] }], 2, true),
  thin3: arms('Viga fina de 3 furos', 'Vigas', 'loose', [{ holes: 3, at: [0, 0] }], 3, true),
  thin4: arms('Viga fina de 4 furos', 'Vigas', 'ev3', [{ holes: 4, at: [0, 0] }], 4, true),
  thin5: arms('Viga fina de 5 furos', 'Vigas', 'loose', [{ holes: 5, at: [0, 0] }], 5, true),
  thin7: arms('Viga fina de 7 furos', 'Vigas', 'loose', [{ holes: 7, at: [0, 0] }], 7, true),

  // Sem ficha do fabricante: peso pela quantidade de furos de uma viga reta
  beamL: { name: 'Viga em L de 3 × 5 furos', group: 'Vigas em ângulo', kit: 'both', size: [24, 8, 40], grams: beamGrams(7) + 2 * PIN_GRAMS, estimated: true },
  beamL24: arms('Viga em L de 2 × 4 furos', 'Vigas em ângulo', 'both', [{ holes: 4, at: [0, 0] }, { holes: 2, at: [4, 12], deg: 90 }], 5),
  thinL: arms('Viga fina em L de 3 × 3 furos', 'Vigas em ângulo', 'loose', [{ holes: 3, at: [0, 0] }, { holes: 3, at: [8, 8], deg: 90 }], 5, true),
  beamT: { name: 'Viga em T de 3 × 3 furos', group: 'Vigas em ângulo', kit: 'both', size: [24, 8, 24], grams: beamGrams(5) + 2 * PIN_GRAMS, estimated: true },
  bent44: bent('Viga dobrada de 4 × 4 furos', 4, 4, 53.13, 'both'),
  bent46: bent('Viga dobrada de 4 × 6 furos', 6, 4, 53.13, 'both'),
  bent37: bent('Viga dobrada de 3 × 7 furos', 7, 3, 53.13, 'both'),
  // 45° duas vezes: os dois braços terminam em ângulo reto
  bentDouble: arms('Viga dobrada dupla de 3 × 7 furos', 'Vigas em ângulo', 'both', [{ holes: 7, at: [0, 24] }, { holes: 3, at: [M * Math.SQRT1_2, -M * Math.SQRT1_2], deg: 135 }, { holes: 3, at: [16 * Math.SQRT1_2 + 8, -16 * Math.SQRT1_2], deg: 90 }], 11),
  beamH: arms('Viga em H de 3 × 5 furos', 'Vigas em ângulo', 'spike', [{ holes: 5, at: [-8, 0] }, { holes: 5, at: [8, 0] }, { holes: 3, at: [0, 0], deg: 90 }], 11),

  frame7: { name: 'Quadro de 5 × 7 furos', group: 'Quadros e placas', kit: 'both', size: [40, 8, 56], grams: 2 * beamGrams(7) + 2 * beamGrams(3) + 4 * PIN_GRAMS, estimated: true },
  frame11: { name: 'Quadro de 5 × 11 furos', group: 'Quadros e placas', kit: 'ev3', size: [40, 8, 88], grams: 2 * beamGrams(11) + 2 * beamGrams(3) + 4 * PIN_GRAMS, estimated: true },
  frame711: framed(frame('Quadro de 7 × 11 furos', 7, 11, 'spike'), 7, 11),
  frame1115: framed(frame('Quadro de 11 × 15 furos', 11, 15, 'spike'), 11, 15),
  cube3: small('Bloco de 3 × 3 furos', 'Quadros e placas', 'spike', [24, 8, 24], 3.2, 'cube'),
  panel: { name: 'Placa de 5 × 11 módulos', group: 'Quadros e placas', kit: 'loose', size: [40, 8, 88], grams: 8, estimated: true },
  panel7: { name: 'Placa de 3 × 7 módulos', group: 'Quadros e placas', kit: 'loose', size: [24, 8, 56], grams: 3.5, estimated: true },
  panel11: small('Placa de 3 × 11 módulos', 'Quadros e placas', 'spike', [24, 8, 88], 5, 'plate'),
  plate1119: small('Base de 11 × 19 módulos', 'Quadros e placas', 'spike', [88, 8, 152], 28, 'plate'),
  curved37: small('Painel curvo de 3 × 7 módulos', 'Quadros e placas', 'spike', [24, 16, 56], 5, 'cover'),
  curved311: small('Painel curvo de 3 × 11 módulos', 'Quadros e placas', 'spike', [24, 16, 88], 7.5, 'cover'),

  pin2: small('Pino com atrito', 'Conectores', 'both', [5, 5, 16], 0.2, 'pin'),
  pin3: small('Pino longo com atrito', 'Conectores', 'both', [5, 5, 24], 0.3, 'pin'),
  cross2: small('Bloco cruzado de 2 módulos', 'Conectores', 'both', [8, 8, 16], 0.6, 'crossBlock'),
  cross3: small('Bloco cruzado de 3 módulos', 'Conectores', 'both', [8, 8, 24], 1, 'crossBlock'),
  cross4: small('Bloco cruzado de 4 módulos', 'Conectores', 'loose', [8, 8, 32], 1.3, 'crossBlock'),
  angle: small('Conector em ângulo de 90°', 'Conectores', 'both', [16, 8, 16], 0.9, 'angle'),
  bush: small('Bucha', 'Conectores', 'both', [8, 8, 8], 0.2, 'bush'),
  bushHalf: small('Meia bucha', 'Conectores', 'both', [8, 8, 4], 0.1, 'bush'),
  joiner: small('Luva que une dois eixos', 'Conectores', 'both', [8, 8, 16], 0.5, 'joiner'),

  axle2: axle(2),
  axle3: axle(3),
  axle4: axle(4),
  axle5: axle(5),
  axle6: axle(6),
  axle7: axle(7),
  axle8: axle(8),
  axle9: axle(9),
  axle10: axle(10, 'ev3'),
  axle11: axle(11, 'spike'),
  axle12: axle(12),
  axle4s: axle(4, 'both', true),
  axle8s: axle(8, 'both', true),

  gear8: gear(8, 0.2, 'ev3'),
  gear12: gear(12, 0.4, 'both', true),
  gear16: gear(16, 0.9, 'ev3'),
  gear20: gear(20, 1.1, 'both', true),
  gear24: gear(24, 1.9, 'ev3'),
  gear28: gear(28, 2.1, 'spike', true),
  gear36: gear(36, 3, 'both', true),
  gear40: gear(40, 3.6, 'ev3'),
  knob: small('Engrenagem de 4 pontas', 'Engrenagens', 'ev3', [8, 24, 24], 1.4, 'knob'),
  worm: small('Rosca sem fim', 'Engrenagens', 'ev3', [10, 10, 16], 0.8, 'worm'),
  rack: small('Cremalheira de 7 módulos', 'Engrenagens', 'spike', [8, 10, 56], 2.2, 'rack'),
  turntable: small('Mesa giratória de 28 dentes', 'Engrenagens', 'both', [30, 16, 30], 5, 'turntable'),

  caster: { ...CASTER, group: 'Rodas e apoio', kit: 'both' },
  pulley: { name: 'Roda livre de 24 mm', group: 'Rodas e apoio', kit: 'both', size: [8, 24, 24], grams: 2.5, estimated: true },
  tyre30: small('Roda livre de 30 mm', 'Rodas e apoio', 'loose', [14, 30.4, 30.4], 5, 'tyre'),
  tyre43: { name: 'Roda livre de 43 mm', group: 'Rodas e apoio', kit: 'loose', size: [22, 43.2, 43.2], grams: 17.5, shape: { kind: 'tyre' } },
  tyre56: { name: 'Roda livre de 56 mm', group: 'Rodas e apoio', kit: 'ev3', size: [28, 56, 56], grams: 23, shape: { kind: 'tyre' } },

  weight25: { name: 'Contrapeso de aço de 25 g', group: 'Contrapesos', kit: 'team', size: [24, 6, 24], grams: 25, shape: { kind: 'weight' } },
  weight50: { name: 'Contrapeso de aço de 50 g', group: 'Contrapesos', kit: 'team', size: [24, 12, 24], grams: 50 },
  weight100: { name: 'Contrapeso de aço de 100 g', group: 'Contrapesos', kit: 'team', size: [24, 24, 24], grams: 100 },

  handle: small('Alça para levantar o robô', 'Para a OBR', 'team', [72, 48, 8], 7, 'handle'),
  shade: small('Capa contra a luz, para o sensor de cor', 'Para a OBR', 'team', [30, 12, 30], 2, 'shade'),
  bumper: small('Para-choque de borracha', 'Para a OBR', 'team', [96, 16, 8], 9, 'bumper'),
  shovel: small('Pá para juntar vítimas', 'Para a OBR', 'team', [96, 24, 40], 14, 'shovel'),
  finger: small('Dedo de garra emborrachado', 'Para a OBR', 'team', [8, 24, 56], 4, 'finger'),
  basket: small('Cesta para carregar vítimas', 'Para a OBR', 'team', [88, 40, 64], 22, 'basket'),

  uno: part('Arduino Uno', [53.4, 15, 68.6], 25, ELECTRONICS.uno),
  nano: part('Arduino Nano', [18, 8, 45], 7, ELECTRONICS.nano),
  esp32: part('ESP32 DevKit', [28, 5, 55], 10, ELECTRONICS.esp32),
  pico: part('Raspberry Pi Pico', [21, 5, 51], 3, ELECTRONICS.pico),
  pizero: part('Raspberry Pi Zero 2 W', [30, 6, 65], 11, ELECTRONICS.pizero),
  pi5: part('Raspberry Pi 5', [56, 17, 85], 46, ELECTRONICS.pi5),
  protoboard: part('Protoboard de 170 pontos', [35, 9.5, 47], 13, [box(35, 9.5, 47, '#eceff1'), box(3, 0.4, 46, '#b0b7bd', 0, 4.7)]),
  driver: part('Ponte H L298N', [43, 27, 43], 26, pcb(43, 27, 43, '#b3262b', [[23, 25, 16, DARK, 0, 10], [8, 10, 12, BLUE, -17, -6], [8, 10, 12, BLUE, 17, -6], [15, 10, 8, BLUE, 0, -17]])),
  regulator: part('Regulador de tensão', [21, 14, 43], 11, pcb(21, 14, 43, BLUE, [[12, 7, 12, DARK, 0, 2], [8, 11, 8, SILVER, 0, -15], [8, 11, 8, SILVER, 0, 16]])),
  lipo: part('Bateria LiPo 2S de 1000 mAh', [35, 15, 70], 58, [box(35, 15, 66, '#2f6fb5', 0, 0, 2), box(12, 6, 4, '#d8442f', 0, 0, -33)]),
  servo: part('Servo SG90', [12.2, 29, 22.8], 9, [box(12.2, 22.5, 22.8, '#2b6fc2', 0, -3.25), disc(5.9, 4, 'y', '#2b6fc2', 0, 10, -5.5), disc(2.3, 2.5, 'y', '#f4f6f8', 0, 13.2, -5.5)]),
  servoBig: part('Servo MG996R', [19.7, 42.9, 40.7], 55, [box(19.7, 37, 40.7, DARK, 0, -2.95), disc(6, 3, 'y', GOLD, 0, 17, -10), disc(3, 2.9, 'y', GOLD, 0, 20, -10)]),
  sonar: part('Ultrassom HC-SR04', [45, 20, 15], 8.5, [box(45, 20, 1.6, BLUE, 0, 0, 5.5), disc(8, 12, 'z', SILVER, -13, 0, -1.4), disc(8, 12, 'z', SILVER, 13, 0, -1.4), box(10, 2.5, 1.2, DARK, 0, -8, 6.9)]),
  tof: part('Sensor laser VL53L0X', [25, 13, 4], 1.5, [box(25, 13, 1.6, BLUE, 0, 0, 1.2), box(4.4, 2.4, 1.2, DARK, 0, 0, -0.2)]),
  imu: part('Acelerômetro MPU-6050', [16, 4, 21], 2, pcb(16, 4, 21, BLUE, [[4, 1, 4, DARK, 0, 0], [2.5, 2.4, 20, DARK, -6, 0]])),
  oled: part('Tela OLED de 0,96 polegada', [27, 27, 4], 4, [box(27, 27, 1.6, BLUE, 0, 0, 1.2), box(26, 15, 1.6, '#0b1220', 0, 1, -0.4), box(20, 1.4, 0.3, '#38bdf8', 0, 4, -1.3), box(14, 1.4, 0.3, '#38bdf8', -3, 0, -1.3)]),
  switch: part('Chave liga e desliga', [15, 18, 21], 4, [box(15, 2, 21, DARK, 0, 4), box(13, 12, 19, '#2a2e33', 0, -3), box(9, 4, 14, '#c4262c', 0, 7)]),
  buzzer: part('Buzina (buzzer)', [12, 10, 12], 2, [disc(6, 9.5, 'y', DARK), disc(1.3, 10, 'y', '#050607')]),
  acrylic: { ...part('Chapa de acrílico de 96 × 96 mm', [96, 3, 96], 32.9, [box(96, 3, 96, '#9fd4e6')], 'Feitas pela equipe', 'team') },
  acrylicBig: { ...part('Chapa de acrílico de 96 × 160 mm', [96, 3, 160], 54.8, [box(96, 3, 160, '#9fd4e6')], 'Feitas pela equipe', 'team') },
  mount3d: part('Suporte impresso em 3D', [40, 24, 24], 7, [box(40, 3, 24, '#f07a1a', 0, -10.5), box(40, 24, 3, '#f07a1a', 0, 0, 10.5), box(3, 20, 20, '#f07a1a', -14, 0, 0), box(3, 20, 20, '#f07a1a', 14, 0, 0)], 'Feitas pela equipe', 'team'),
  spacer: part('Espaçador M3 de 24 mm', [6, 24, 6], 3, [disc(3, 24, 'y', GOLD)], 'Feitas pela equipe', 'loose'),

  thin6: arms('Viga fina de 6 furos', 'Vigas', 'loose', [{ holes: 6, at: [0, 0] }], 6, true),
  beam2x: built('Viga de 2 módulos, um furo de eixo', 'Vigas', 'loose', 0.6, bar(2, 'z', 'y')),
  brick2: brick(2, 0.8),
  brick4: brick(4, 1.5),
  brick6: brick(6, 2.2),
  brick8: brick(8, 2.9),
  brick12: brick(12, 4.3),
  brick16: brick(16, 5.7),
  plate24: studPlate(4, 1),
  plate26: studPlate(6, 1.5),
  plate28: studPlate(8, 2),
  beamU: built('Viga em U de 5 × 3 furos', 'Vigas em ângulo', 'team', 3.2, [...bar(5, 'x', 'z'), ...bar(2, 'y', 'z', -16, 12), ...bar(2, 'y', 'z', 16, 12)]),
  beamX: built('Viga em cruz de 5 × 5 furos', 'Vigas em ângulo', 'team', 3, [...bar(5, 'z', 'y'), ...bar(2, 'x', 'y', -12), ...bar(2, 'x', 'y', 12)]),
  triangle: arms('Triângulo de reforço de 4 × 5 furos', 'Vigas em ângulo', 'team', [{ holes: 5, at: [0, 0] }, { holes: 4, at: [12, 16], deg: 90 }, { holes: 6, at: [12, 0], deg: 36.87 }], 13),

  elbow1: elbow(1, null, 'uma ponta'),
  elbow2: elbow(2, 180, 'reto'),
  elbow3: elbow(3, 157.5, '157,5°'),
  elbow4: elbow(4, 135, '135°'),
  elbow5: elbow(5, 112.5, '112,5°'),
  pinJoiner: built('Luva que une dois pinos', 'Conectores', 'loose', 0.5, [disc(3.9, 16, 'z', OWN), hole('z', 16)]),
  pinFree: pinLike('Pino liso, sem atrito', 2, 0.2, 'loose', []),
  pinFree3: pinLike('Pino longo liso, sem atrito', 3, 0.3, 'loose', []),
  axlePin: pinLike('Pino com ponta de eixo', 2, 0.2, 'both', [disc(2.4, 8, 'z', '#1b5fa8', 0, 0, -4), box(4.8, 1.8, 8, '#1b5fa8', 0, 0, 4), box(1.8, 4.8, 8, '#1b5fa8', 0, 0, 4)]),
  axlePin3: pinLike('Pino longo com ponta de eixo', 3, 0.3, 'loose', [disc(2.4, 16, 'z', '#c9b98f', 0, 0, -4), box(4.8, 1.8, 8, '#c9b98f', 0, 0, 8), box(1.8, 4.8, 8, '#c9b98f', 0, 0, 8)]),
  pinStop: pinLike('Pino longo com batente', 3, 0.4, 'both', [disc(2.4, 16, 'z', '#c4262c', 0, 0, -4), disc(2.9, 8, 'z', '#c4262c', 0, 0, 8)]),
  cross32: built('Bloco cruzado de 3 × 2 módulos', 'Conectores', 'loose', 1.4, [...bar(3, 'z', 'y'), box(8, 8, 8, OWN, 8), hole('x', 16, 4)]),
  crossTwin: built('Bloco de dois furos com eixo no meio', 'Conectores', 'loose', 1.2, [...bar(2, 'x', 'y', 0, 0, 0), box(16, 8, 8, OWN, 0, 0, 8), hole('x', 16, 0, 0, 8)]),
  pinsH: built('Viga de 3 furos com quatro pinos', 'Conectores', 'both', 1.4, [...bar(3, 'x', 'y'), ...[-8, 8].flatMap((x) => [-8, 8].map((z) => peg('z', 8, x, 0, z)))]),
  pinsL: built('Conector em L com quatro pinos', 'Conectores', 'both', 1.6, [...bar(3, 'x', 'y'), ...bar(2, 'z', 'y', -8, 0, 12), peg('z', 8, 0, 0, -8), peg('z', 8, 8, 0, -8), peg('x', 8, -16, 0, 8), peg('x', 8, -16, 0, 16)]),
  universal: built('Junta universal de 3 módulos', 'Conectores', 'loose', 0.9, [disc(3.9, 8, 'z', '#4b5158', 0, 0, -8), disc(3.9, 8, 'z', '#4b5158', 0, 0, 8), box(6, 2, 10, '#4b5158', 0, 2.6), box(2, 6, 10, '#4b5158', 2.6), hole('z', 24)]),
  link9: built('Braço de ligação de 9 módulos', 'Conectores', 'loose', 1.2, [box(4, 4, 58, DARK), ...[-1, 1].flatMap((s) => [disc(4, 6, 'y', DARK, 0, 0, s * 32), hole('y', 6, 0, 0, s * 32)])]),
  link6: built('Braço de ligação de 6 módulos', 'Conectores', 'loose', 0.9, [box(4, 4, 34, DARK), ...[-1, 1].flatMap((s) => [disc(4, 6, 'y', DARK, 0, 0, s * 20), hole('y', 6, 0, 0, s * 20)])]),
  shock65: shock('6,5', 52, 4.5),
  shock95: shock('9,5', 76, 9),

  hubPlate5: built('Chapa de união de 3 × 5 furos', 'Ligar centrais', 'team', 3.5, grid(3, 5, 8)),
  hubPlate7: built('Chapa de união de 3 × 7 furos', 'Ligar centrais', 'team', 4.9, grid(3, 7, 8)),
  hubPlate9: built('Chapa de união de 3 × 9 furos', 'Ligar centrais', 'team', 6.2, grid(3, 9, 8)),
  hubPlate13: built('Chapa de união de 3 × 13 furos', 'Ligar centrais', 'team', 9, grid(3, 13, 8)),
  hubTray: built('Bandeja furada para a central', 'Ligar centrais', 'team', 18, [...grid(9, 13, 4), ...[-1, 1].flatMap((s) => bar(13, 'z', 'x', s * 32, 6, 0))]),
  towerSpike: tower('Torre para duas centrais SPIKE', 56, 9, 24),
  towerEv3: tower('Torre para duas centrais EV3', 72, 13, 36),

  axle3s: axle(3, 'loose', true),
  axle16: axle(16, 'loose'),

  gear12s: { ...gear(12, 0.3, 'loose', true), name: 'Engrenagem cônica simples de 12 dentes' },
  gear20s: { ...gear(20, 0.7, 'loose', true), name: 'Engrenagem cônica simples de 20 dentes' },
  gear16e: { ...gear(16, 1, 'loose'), name: 'Engrenagem livre de 16 dentes' },
  gear24c: { ...gear(24, 1.6, 'loose', true), name: 'Engrenagem coroa de 24 dentes' },
  gear24e: { ...gear(24, 2.6, 'loose'), name: 'Engrenagem de 24 dentes com embreagem' },
  turntable60: built('Mesa giratória de 60 dentes', 'Engrenagens', 'loose', 14, [disc(28, 8, 'y', DARK, 0, -4), disc(30.5, 7, 'y', '#8d949b', 0, 3.5), ...[-16, 0, 16].flatMap((x) => [-16, 0, 16].map((z) => hole('y', 16, x, 0, z)))]),
  rack4: built('Cremalheira de 4 módulos', 'Engrenagens', 'loose', 1, [box(8, 6, 32, '#8d949b'), ...Array.from({ length: 10 }, (_, i) => box(7, 2.4, 1.6, '#8d949b', 0, 4, (i - 4.5) * 3.14)), hole('x', 8, 0, 0, -12), hole('x', 8, 0, 0, 12)]),
  rack13: built('Cremalheira de 13 módulos', 'Engrenagens', 'loose', 3.4, [...bar(13, 'z', 'x', 0, 0, 0, '#8d949b'), ...Array.from({ length: 32 }, (_, i) => box(7, 2.4, 1.6, '#8d949b', 0, 5, (i - 15.5) * 3.14))]),
  differential: built('Diferencial', 'Engrenagens', 'loose', 6, [disc(14.6, 7, 'x', '#6b7178', -11), disc(8, 8, 'x', '#6b7178', 11), box(16, 5, 20, '#6b7178', 1, 0), box(16, 20, 5, '#6b7178', 1, 0), hole('x', 30)]),
  actuatorS: built('Atuador linear pequeno', 'Engrenagens', 'loose', 6.5, [box(8, 8, 40, '#8d949b'), disc(2.6, 24, 'z', DARK, 0, 0, -32), disc(4, 8, 'x', '#8d949b', 0, 0, -48), hole('x', 8, 0, 0, -48), hole('x', 8, 0, 0, 16)]),
  actuatorL: built('Atuador linear grande', 'Engrenagens', 'loose', 18, [disc(7.5, 62, 'z', '#8d949b'), disc(4, 36, 'z', DARK, 0, 0, -49), disc(4, 8, 'x', DARK, 0, 0, -71), box(8, 15, 10, DARK, 0, 0, 36), hole('x', 8, 0, 0, -71), hole('x', 8, 0, 0, 36)]),
  sprocket: built('Roda dentada para esteira', 'Engrenagens', 'loose', 5.5, [disc(18, 14, 'x', DARK), ...Array.from({ length: 10 }, (_, i) => disc(2.6, 14, 'x', DARK, 0, Math.cos((i * Math.PI) / 5) * 18, Math.sin((i * Math.PI) / 5) * 18)), hole('x', 14)]),
  track: built('Esteira de 16 módulos', 'Rodas e apoio', 'loose', 42, [disc(20, 20, 'x', '#1b1d20', 0, 0, -44), disc(20, 20, 'x', '#1b1d20', 0, 0, 44), box(20, 5, 88, '#1b1d20', 0, 17.5), box(20, 5, 88, '#1b1d20', 0, -17.5), ...Array.from({ length: 11 }, (_, i) => box(21, 2, 3, '#2a2e33', 0, -20, (i - 5) * 8)), hole('x', 20, 0, 0, -44), hole('x', 20, 0, 0, 44)]),
  pulley36: built('Polia de 36 mm', 'Engrenagens', 'loose', 2.8, [disc(18, 2.5, 'x', '#8d949b', -2.7), disc(18, 2.5, 'x', '#8d949b', 2.7), disc(15.5, 4, 'x', DARK), hole('x', 8)]),

  omni48: roller(48, 25, 35),
  omni58: roller(58, 25, 50),
  tyre62: { name: 'Roda livre de 62 mm, fina', group: 'Rodas e apoio', kit: 'loose', size: [20, 62.4, 62.4], grams: 24, estimated: true, shape: { kind: 'tyre' } },
  tyre82: { name: 'Roda livre de 82 mm, de moto', group: 'Rodas e apoio', kit: 'loose', size: [15, 81.6, 81.6], grams: 30, estimated: true, shape: { kind: 'tyre' } },
  weight200: { name: 'Contrapeso de aço de 200 g', group: 'Contrapesos', kit: 'team', size: [40, 20, 40], grams: 200, shape: { kind: 'weight' } },
  weightBrick: built('Tijolo de peso de 53 g', 'Contrapesos', 'loose', 53, [box(16, 19, 48, DARK)]),

  intake: built('Rolo que puxa a vítima', 'Para a OBR', 'team', 16, [disc(5, 80, 'x', DARK), ...[-30, -15, 0, 15, 30].flatMap((x) => [box(8, 34, 2.4, '#f07a1a', x), box(8, 2.4, 34, '#f07a1a', x)]), hole('x', 80)]),
  funnel: built('Guia lateral para a vítima', 'Para a OBR', 'team', 9, [box(3, 32, 80, OWN), ...bar(3, 'z', 'x', 5.5, 4, 28)]),
  wedge: built('Cunha para passar o redutor', 'Para a OBR', 'team', 8, [box(64, 2, 14, OWN, 0, -3, -17), box(64, 5, 14, OWN, 0, -1.5, -5), ...bar(8, 'x', 'z', 0, 0, 6)]),
  skid: built('Patim liso, no lugar da esfera', 'Para a OBR', 'team', 5, [box(16, 3, 32, '#eceff1', 0, -10.5), ...bar(3, 'y', 'x', 0, 3)]),
  sensorArm: built('Suporte ajustável para sensor', 'Para a OBR', 'team', 6, [...bar(5, 'y', 'z'), ...bar(5, 'z', 'x', 0, -12, 24)]),

  pi4: part('Raspberry Pi 4', [56, 17, 85], 46, pcb(56, 17, 85, GREEN, [[15, 15, 17, SILVER, -18, 33], [15, 15, 17, SILVER, 2, 33], [16, 13, 21, SILVER, 19, 31], [15, 2.4, 15, SILVER, 0, -14], [5, 8, 51, DARK, 24, -14]])),
  jetson: part('Jetson Nano', [80, 29, 100], 140, pcb(80, 29, 100, GREEN, [[40, 27, 58, '#3a3f45', -6, -8], [15, 15, 17, SILVER, -25, 40], [15, 15, 17, SILVER, -7, 40], [16, 13, 21, SILVER, 16, 38], [5, 8, 51, DARK, 35, -10]])),
  coral: part('Acelerador de visão Coral USB', [30, 8, 65], 20, [box(30, 8, 65, '#eceff1'), box(12, 0.4, 12, '#f07a1a', 0, 4)]),
  picam: part('Câmera do Raspberry Pi', [25, 24, 11.5], 4, [box(25, 24, 1.6, GREEN, 0, 0, 4.95), box(8.5, 8.5, 6, DARK, 0, 0, 1.2), disc(3.6, 4.2, 'z', DARK, 0, 0, -3.6)]),
  esp32s3: part('ESP32-S3 com câmera', [25, 7, 57], 11, pcb(25, 7, 57, DARK, [[18, 3.2, 20, SILVER, 0, 14], [9, 5, 9, '#2a2e33', 0, -18], ...headers(25, 48)])),
  mega: part('Arduino Mega', [53.3, 15, 101.5], 37, pcb(53.3, 15, 101.5, BLUE, [[12, 11, 16, SILVER, -15, 44], [9, 11, 14, DARK, 17, 43], [14, 2, 14, DARK, 0, 0], ...headers(53.3, 76, 8)])),
  teensy: part('Teensy 4.1', [18, 5, 61], 5, pcb(18, 5, 61, GREEN, [[10, 1.4, 10, DARK, 0, 0], [7, 3, 6, SILVER, 0, 27], ...headers(18, 54, 1)])),
  tb6612: part('Ponte H TB6612', [20, 5, 20], 3, pcb(20, 5, 20, '#b3262b', [[8, 1.6, 8, DARK, 0, 0], ...headers(20, 20)])),
  pca9685: part('Controlador de 16 servos', [25, 14, 62], 10, pcb(25, 14, 62, BLUE, [[8, 12, 50, GOLD, 7, 0], [7, 1.6, 10, DARK, -4, 0], [10, 10, 8, '#2e7d32', -6, 25]])),
  tcs: part('Sensor de cor TCS34725', [20, 4, 20], 2, pcb(20, 4, 20, DARK, [[3, 1, 3, SILVER, 0, 2], [3, 1.4, 3, '#fff6dc', 5, 2], [16, 2.4, 2.5, DARK, 0, -8]])),
  mux: part('Multiplicador I2C de 8 canais', [18, 4, 31], 2, pcb(18, 4, 31, '#5b2a86', [[7, 1.2, 7, DARK, 0, 0], ...headers(18, 30)])),
  bluetooth: part('Módulo Bluetooth HC-05', [15, 5, 37], 4, pcb(15, 5, 37, BLUE, [[13, 2.4, 27, '#1e6b3c', 0, -4], [13, 2.5, 2.5, DARK, 0, 17]])),
  level: part('Conversor de nível lógico', [13, 4, 15], 1, pcb(13, 4, 15, '#b3262b', headers(13, 15))),
  cells: part('Duas baterias 18650 no suporte', [41, 21, 77], 105, [box(41, 8, 77, DARK, 0, -6.5), disc(9.2, 66, 'z', '#2f9e6b', -10, 1.3), disc(9.2, 66, 'z', '#2f9e6b', 10, 1.3)]),
  powerbank: part('Bateria portátil USB', [45, 15, 92], 110, [box(45, 15, 92, '#2a2e33'), box(13, 5, 0.4, SILVER, 0, 0, 46)]),
  n20: part('Motor N20 com redução', [12, 10, 36], 10, [box(12, 10, 15, SILVER, 0, 0, 5), box(12, 10, 9, GOLD, 0, 0, -7), disc(1.5, 6, 'z', SILVER, 0, 0, -15), box(8, 6, 5.5, DARK, 0, 0, 15.2)]),
  gearmotor: part('Motor 25 mm com redução e encoder', [25, 25, 74], 98, [disc(12.5, 22, 'z', '#8d949b', 0, 0, -15), disc(12, 30, 'z', SILVER, 0, 0, 11), disc(12.5, 11, 'z', DARK, 0, 0, 31.5), disc(2, 11, 'z', SILVER, 0, 0, -31.5)]),
  ledbar: part('Barra de 8 LEDs', [54, 3.4, 10], 3, [box(54, 1.6, 10, DARK, 0, -0.9), ...row(8).map((x) => box(5, 1.8, 5, '#f4f6f8', (x * 6.7) / 8, 0.8))]),
  fan: part('Ventoinha de 30 mm', [30, 30, 8], 8, [box(30, 3, 8, DARK, 0, 13.5), box(30, 3, 8, DARK, 0, -13.5), box(3, 30, 8, DARK, 13.5), box(3, 30, 8, DARK, -13.5), disc(6, 7, 'z', '#2a2e33'), box(24, 4, 3, '#3a3f45'), box(4, 24, 3, '#3a3f45')]),
  screen: part('Tela colorida de 2,8 polegadas', [86, 50, 9], 38, [box(86, 50, 1.6, '#b3262b', 0, 0, 3.7), box(70, 50, 6, DARK, 0, 0, -0.5), box(58, 43, 0.8, '#0b2b45', 0, 0, -3.9)]),

  mdf: part('Chapa de MDF de 96 × 96 mm', [96, 3, 96], 20, [box(96, 3, 96, '#c79a63')], 'Feitas pela equipe', 'team'),
  aluPlate: built('Chapa de alumínio furada de 5 × 11', 'Feitas pela equipe', 'team', 17, grid(5, 11, 2, 0, SILVER)),
  aluL: built('Cantoneira de alumínio de 7 furos', 'Feitas pela equipe', 'team', 9, [box(56, 2, 16, SILVER), box(56, 14, 2, SILVER, 0, 8, 7), ...row(7).flatMap((x) => [hole('y', 2, x, 0, -3), hole('z', 2, x, 9, 7)])]),
  mast: built('Mastro para a câmera, de 15 furos', 'Feitas pela equipe', 'team', 11, [...bar(15, 'y', 'z'), ...bar(5, 'x', 'z', 0, -64), ...bar(5, 'x', 'z', 0, 64)]),
  plate57: built('Chapa furada de 5 × 7', 'Feitas pela equipe', 'team', 5, grid(5, 7, 3)),
  plate915: built('Base furada de 9 × 15', 'Feitas pela equipe', 'team', 19, grid(9, 15, 3)),
  aluLong: built('Chapa de alumínio furada de 3 × 15', 'Feitas pela equipe', 'team', 14, grid(3, 15, 2, 0, SILVER)),
  camTilt: built('Suporte inclinado para a câmera', 'Feitas pela equipe', 'team', 6, [...bar(5, 'x', 'z'), ...bar(2, 'z', 'x', -16, 0, -12), ...bar(2, 'z', 'x', 16, 0, -12), box(24, 30, 3, OWN, 0, 11, -14)]),
  lipoBox: built('Caixa furada para a bateria', 'Feitas pela equipe', 'team', 13, [...grid(5, 11, 3), ...[-1, 1].flatMap((s) => bar(11, 'z', 'x', s * 24, 2.5))]),
  adaptUno: built('Base com furos LEGO para Arduino', 'Feitas pela equipe', 'team', 12, [...grid(9, 11, 3), ...[-22, 22].flatMap((x) => [-28, 28].map((z) => disc(3, 5, 'y', GOLD, x, 4, z)))]),
  adaptPi: built('Base com furos LEGO para Raspberry Pi', 'Feitas pela equipe', 'team', 14, [...grid(9, 13, 3), ...[-24.5, 24.5].flatMap((x) => [-38, 20].map((z) => disc(3, 5, 'y', GOLD, x, 4, z)))]),
  adaptServo: built('Base com furos LEGO para servo', 'Feitas pela equipe', 'team', 6, [...bar(5, 'z', 'x', -14), ...bar(5, 'z', 'x', 14), box(20, 8, 4, OWN, 0, 0, -18), box(20, 8, 4, OWN, 0, 0, 18)]),
  adaptMotor: built('Base com furos LEGO para motor N20', 'Feitas pela equipe', 'team', 4, [...bar(3, 'x', 'y', 0, 0, 0), ...bar(1, 'y', 'z', -12, 8), ...bar(1, 'y', 'z', 12, 8)]),
};

/** Furo em que entra pino ou eixo: reach é meia espessura da peça ali. */
export interface Hole {
  at: readonly [number, number, number];
  axis: 0 | 1 | 2;
  reach: number;
}
const INSERTS = new Set<LegoPiece>(['pin2', 'pin3', 'pinFree', 'pinFree3', 'axlePin', 'axlePin3', 'pinStop']);
/** Pino ou eixo, que nasce apontado para Z. */
export const piecePegs = (piece: LegoPiece): boolean => INSERTS.has(piece) || PIECES[piece].shape?.kind === 'axle';

/** As peças retas desenhadas pelo nome, também como braços. */
function armsOf(piece: LegoPiece): { arms: Arm[]; thin?: true } | null {
  const { shape } = PIECES[piece];
  if (shape) return shape.kind === 'arms' ? shape : null;
  const straight = /^beam(\d+)$/.exec(piece);
  if (straight) return { arms: [{ holes: Number(straight[1]), at: [0, 0] }] };
  if (piece === 'beamL') return { arms: [{ holes: 5, at: [-8, 0] }, { holes: 3, at: [0, 16], deg: 90 }] };
  if (piece === 'beamT') return { arms: [{ holes: 3, at: [0, 0] }, { holes: 3, at: [0, 8], deg: 90 }] };
  const along = piece === 'frame7' ? 7 : piece === 'frame11' ? 11 : 0;
  if (along) return { arms: [-1, 1].flatMap((s): Arm[] => [{ holes: along, at: [s * 16, 0], side: true }, { holes: 3, at: [0, s * (along - 1) * 4], deg: 90 }]) };
  return null;
}
const dots = ({ holes, at: [x, z], deg }: Arm): Array<[number, number]> => row(holes).map((v) => [x + v * Math.sin(rad(deg)), z + v * Math.cos(rad(deg))]);

const once = <T>(make: (piece: LegoPiece) => T) => {
  const known = new Map<LegoPiece, T>();
  return (piece: LegoPiece): T => {
    if (!known.has(piece)) known.set(piece, make(piece));
    return known.get(piece)!;
  };
};

/** O espaço que a peça ocupa de verdade: o vão de um quadro ou de um L fica livre. */
export const pieceBoxes = once((piece): Solid[] => {
  const { size, shape } = PIECES[piece];
  const [w, h, d] = size;
  const armed = armsOf(piece);
  const tall = armed?.thin ? 4 : M;
  if (armed) {
    return armed.arms.flatMap((arm): Solid[] => {
      const turn = ((arm.deg ?? 0) + 360) % 180;
      const [x, z] = arm.at;
      if (turn === 0) return [{ at: [x, 0, z], size: [M, tall, arm.holes * M] }];
      if (turn === 90) return [{ at: [x, 0, z], size: [arm.holes * M, tall, M] }];
      return dots(arm).map(([px, pz]): Solid => ({ at: [px, 0, pz], size: [6.8, tall, 6.8] }));
    });
  }
  if (shape?.kind === 'gear') {
    const r = shape.teeth / 2;
    return [{ at: [0, 0, 0], size: [M, 2 * r, r] }, { at: [0, 0, 0], size: [M, r, 2 * r] }];
  }
  if (shape?.kind === 'blocks') {
    return shape.blocks
      .filter((b) => !b.peg && !('hole' in b && b.hole))
      .map((b): Solid => ({ at: [...b.at], size: 'box' in b ? [...b.box] : (['x', 'y', 'z'].map((k) => (k === b.disc[2] ? b.disc[1] : 2 * b.disc[0])) as [number, number, number]) }));
  }
  const walls = (wall: number, front: number): Solid[] => [
    ...[-1, 1].map((s): Solid => ({ at: [(s * (w - wall)) / 2, 0, 0], size: [wall, h, d] })),
    { at: [0, 0, (d - wall) / 2], size: [w, h, wall] },
    { at: [0, (front - h) / 2, (wall - d) / 2], size: [w, front, wall] },
  ];
  if (shape?.kind === 'shade') return walls(1.6, h);
  if (shape?.kind === 'basket') return [...walls(2.4, 12), { at: [0, 1.2 - h / 2, 0], size: [w, 2.4, d] }];
  if (shape?.kind === 'handle') return [...[-1, 1].map((s): Solid => ({ at: [s * (w / 2 - 4), 0, 0], size: [M, h, M] })), { at: [0, h / 2 - 4, 0], size: [w, M, M] }];
  return [{ at: [0, 0, 0], size: [...size] }];
});

/** Por onde a peça se prende às outras. */
export const pieceHoles = once((piece): Hole[] => {
  const { size, shape } = PIECES[piece];
  const [w, h, d] = size;
  const armed = armsOf(piece);
  if (armed) {
    const all = armed.arms.flatMap((arm) => dots(arm).map(([x, z]): Hole => ({ at: [x, 0, z], axis: arm.side ? 0 : 1, reach: armed.thin ? 2 : 4 })));
    return all.filter((a, i) => all.findIndex((b) => Math.hypot(a.at[0] - b.at[0], a.at[2] - b.at[2]) < 0.5) === i);
  }
  const up = (spots: Array<[number, number, number]>): Hole[] => spots.map((at) => ({ at, axis: 1, reach: 4 }));
  if (piece === 'panel' || piece === 'panel7' || shape?.kind === 'plate') return up([-1, 1].flatMap((s) => row(Math.round(w / M)).map((x): [number, number, number] => [x, 0, (s * (d - M)) / 2])));
  switch (shape?.kind) {
    case 'blocks':
      return shape.blocks.flatMap((b): Hole[] =>
        'disc' in b && b.hole
          ? [{ at: b.at, axis: 'xyz'.indexOf(b.disc[2]) as Hole['axis'], reach: (b.disc[1] - 0.4) / 2 }]
          : // O pino que já faz parte da peça entra no furo da vizinha: o que conta é a face de onde ele sai
            'disc' in b && b.peg
            ? [{ at: b.at.map((v, k) => ('xyz'[k] === b.disc[2] ? v - Math.sign(v) * M : v)) as [number, number, number], axis: 'xyz'.indexOf(b.disc[2]) as Hole['axis'], reach: 4 }]
            : [],
      );
    case 'cube':
      return [...up(row(3).flatMap((x) => row(3).map((z): [number, number, number] => [x, 0, z]))), ...[-8, 8].map((z): Hole => ({ at: [0, 0, z], axis: 0, reach: 12 }))];
    case 'crossBlock':
      return [...up(row(Math.round(d / M) - 1, -4).map((z): [number, number, number] => [0, 0, z])), { at: [0, 0, d / 2 - 4], axis: 0, reach: 4 }];
    case 'angle':
      return [{ at: [-4, 0, 4], axis: 1, reach: 4 }, { at: [4, 0, 4], axis: 0, reach: 4 }, { at: [-4, 0, -4], axis: 2, reach: 4 }];
    case 'elbow':
      return [{ at: [shape.pivot[0], 0, shape.pivot[1]], axis: 1, reach: 4 }];
    case 'cover':
      return up(row(Math.round(d / M)).map((z): [number, number, number] => [w / 2 - 4, h / 2 - 6, z]));
    case 'handle':
      return [-1, 1].flatMap((s) => row(5, -4).map((y): Hole => ({ at: [s * (w / 2 - 4), y, 0], axis: 2, reach: 4 })));
    case 'bumper':
      return row(Math.round(w / M)).map((x): Hole => ({ at: [x, 4, 0], axis: 2, reach: 4 }));
    case 'finger':
      return row(3, d / 2 - 12).map((z): Hole => ({ at: [0, 0, z], axis: 0, reach: 4 }));
    case 'rack':
      return row(Math.round(d / M)).map((z): Hole => ({ at: [0, -1, z], axis: 0, reach: 4 }));
    case 'turntable':
      return up([[8, 0, 0], [-8, 0, 0], [0, 0, 8], [0, 0, -8]]).map((o) => ({ ...o, reach: 8 }));
    case 'bush':
    case 'joiner':
    case 'worm':
      return [{ at: [0, 0, 0], axis: 2, reach: d / 2 }];
    case 'gear':
    case 'knob':
    case 'tyre':
      return [{ at: [0, 0, 0], axis: 0, reach: w / 2 }];
    default:
      if (piece === 'pulley') return [{ at: [0, 0, 0], axis: 0, reach: 4 }];
      return [];
  }
});
