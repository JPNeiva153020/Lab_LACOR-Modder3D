import type { LegoPiece } from '@lacor/schema';
import type { PartSpec } from './parts.js';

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
  | { box: readonly [number, number, number]; at: readonly [number, number, number]; paint: string }
  | { disc: readonly [radius: number, length: number, axis: 'x' | 'y' | 'z']; at: readonly [number, number, number]; paint: string };
export type PieceShape =
  | { kind: 'blocks'; blocks: Block[] }
  | { kind: 'arms'; arms: Arm[]; thin?: true }
  | { kind: 'axle'; stop?: true }
  | { kind: 'gear'; teeth: number; bevel?: true }
  | { kind: 'knob' | 'worm' | 'rack' | 'turntable' | 'bush' | 'joiner' | 'crossBlock' | 'cube' | 'pin' | 'angle' | 'weight' | 'tyre' | 'handle' | 'shovel' | 'bumper' | 'shade' | 'finger' | 'basket' | 'plate' | 'cover' };

/**
 * Em que kit vem: nos dois, só em um, vendida à parte, ou feita pela equipe.
 * Conferido nos cartazes de peças da LEGO Education (documento 11): SPIKE 45678 com a expansão 45680, e EV3 45544.
 */
export type PieceKit = 'both' | 'spike' | 'ev3' | 'loose' | 'team';
export const KIT_NAMES: Record<PieceKit, string> = { both: 'SPIKE e EV3', spike: 'SPIKE', ev3: 'EV3', loose: 'Compra à parte', team: 'Peça da equipe' };
export const PIECE_GROUPS = ['Vigas', 'Vigas em ângulo', 'Quadros e placas', 'Conectores', 'Eixos', 'Engrenagens', 'Rodas e apoio', 'Contrapesos', 'Para a OBR', 'Eletrônica', 'Feitas pela equipe'] as const;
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
const small = (name: string, group: PieceGroup, kit: PieceKit, size: PartSpec['size'], grams: number, kind: Exclude<PieceShape['kind'], 'arms' | 'axle' | 'gear' | 'blocks'>): PieceSpec => ({ name, group, kit, size, grams, estimated: true, shape: { kind } });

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
};
