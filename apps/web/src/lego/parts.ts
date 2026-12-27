import { VICTIM } from '@lacor/physics-arena';
import type { LegoBuild, LegoDevice, LegoPiece, LegoSection, LegoSlot } from '@lacor/schema';
import { SLOT_NAME, clampMove, extraSize, overlap } from './freeBuild.js';

export type LegoHub = LegoSection['hub'];
export type WheelId = NonNullable<LegoBuild['wheel']>;
export type MotorSize = NonNullable<LegoBuild['motor']>;

/** Uma peça de verdade: medidas em mm (largura, altura, comprimento) e peso em gramas. */
export interface PartSpec {
  name: string;
  size: [number, number, number];
  grams: number;
  /** Peso que não veio de ficha nem de catálogo. */
  estimated?: boolean;
}

/** Curva do motor: rotação livre, torque e corrente travado, na tensão da ficha. */
export interface MotorSpec extends PartSpec {
  freeRpm: number;
  stallNcm: number;
  stallA: number;
  freeA: number;
  volts: number;
  /** Do eixo de saída até a ponta da frente. */
  axleFromFront: number;
  /** Quanto o centro da caixa fica acima do eixo. */
  rise: number;
}

export interface WheelSpec {
  name: string;
  diameter: number;
  width: number;
  grams: number;
}

// Medidas e pesos: fichas técnicas da LEGO Education e catálogo BrickLink. As fontes estão no documento 11.
export const MOTORS: Record<LegoHub, Record<MotorSize, MotorSpec>> = {
  spike: {
    medium: { name: 'Motor médio', size: [37, 24, 79], grams: 49.5, freeRpm: 185, stallNcm: 18, stallA: 0.8, freeA: 0.11, volts: 7.2, axleFromFront: 12, rise: 0 },
    large: { name: 'Motor grande', size: [36, 40, 73], grams: 71, freeRpm: 175, stallNcm: 25, stallA: 1.4, freeA: 0.135, volts: 7.2, axleFromFront: 20, rise: 0 },
  },
  ev3: {
    // O eixo do motor médio do EV3 sai pela ponta: ele fica deitado de lado
    medium: { name: 'Motor médio', size: [72, 31.5, 24], grams: 38.3, freeRpm: 250, stallNcm: 12, stallA: 0.8, freeA: 0.08, volts: 7.4, axleFromFront: 12, rise: 0 },
    large: { name: 'Motor grande', size: [40, 58.8, 110.8], grams: 80.7, freeRpm: 170, stallNcm: 42, stallA: 1.8, freeA: 0.06, volts: 7.4, axleFromFront: 17, rise: 9.4 },
  },
};

export const WHEELS: Record<LegoHub, Partial<Record<WheelId, WheelSpec>>> = {
  spike: {
    w56: { name: '56 × 14 mm', diameter: 56, width: 14, grams: 14.3 },
    w88: { name: '88 × 14 mm', diameter: 88, width: 14, grams: 27.2 },
  },
  ev3: {
    w43: { name: '43,2 × 22 mm', diameter: 43.2, width: 22, grams: 17.5 },
    w56: { name: '56 × 28 mm', diameter: 56, width: 28, grams: 23 },
    w69: { name: '68,8 × 36 mm', diameter: 68.8, width: 36, grams: 39 },
  },
};

export const HUB_PARTS: Record<LegoHub, { hub: PartSpec; battery: PartSpec }> = {
  spike: {
    hub: { name: 'Hub SPIKE', size: [56, 32, 88], grams: 63 },
    battery: { name: 'Bateria', size: [53.9, 21.5, 73.8], grams: 86.7 },
  },
  ev3: {
    // O bloco é vendido sem bateria, e é assim que o catálogo o pesa
    hub: { name: 'Bloco EV3', size: [72, 50.8, 111.2], grams: 180 },
    battery: { name: 'Bateria', size: [68.8, 29, 88.8], grams: 131.3 },
  },
};
export const CASTER: PartSpec = { name: 'Esfera de apoio', size: [24, 26, 24], grams: 27.8 };
/** Medidas da OpenMV Cam H7 Plus, uma câmera programável em Python que cabe em robôs deste tamanho. */
export const CAMERA_PART: PartSpec = { name: 'Câmera (OpenMV H7 Plus)', size: [36, 45, 29], grams: 17 };

/** Peso de uma viga pelo número de furos: catálogo BrickLink, com os tamanhos intermediários interpolados. */
const BEAM_GRAMS = [[2, 0.4], [3, 0.7], [5, 1.25], [7, 1.74], [9, 2.59], [11, 2.8], [13, 3.3], [15, 4]] as const;
export function beamGrams(holes: number): number {
  // Acima de 15 furos não existe peça única: são duas emendadas
  if (holes > 15) return beamGrams(15) + beamGrams(Math.max(2, holes - 15));
  const i = Math.max(1, BEAM_GRAMS.findIndex(([h]) => h >= holes));
  const [[h0, g0], [h1, g1]] = [BEAM_GRAMS[i - 1], BEAM_GRAMS[i]];
  return g0 + ((g1 - g0) * (Math.max(2, holes) - h0)) / (h1 - h0);
}
const PIN_GRAMS = 0.2;
/** Cada viga é presa por dois pinos em cada ponta. */
const PINS_PER_BEAM = 4;
const beamsGrams = (holes: number[]) => holes.reduce((sum, h) => sum + beamGrams(h) + PINS_PER_BEAM * PIN_GRAMS, 0);
/** Eixo em cruz: 1,3 g nos 9 módulos (72 mm). */
const axleGrams = (mm: number) => (mm / 8) * 0.145;
/** Cabos avulsos do EV3. No SPIKE o cabo faz parte do motor e do sensor. */
const cableGrams = (mm: number) => (mm <= 200 ? 5.5 : mm <= 350 ? 10 : 13);

const beamPiece = (holes: number): PartSpec => ({ name: `Viga de ${holes} furos`, size: [8, 8, holes * 8], grams: beamGrams(holes) + 2 * PIN_GRAMS });
/** Peças da montagem livre, deitadas e apontadas para a frente. As vigas já contam dois pinos. */
export const PIECES: Record<LegoPiece, PartSpec> = {
  beam3: beamPiece(3),
  beam5: beamPiece(5),
  beam7: beamPiece(7),
  beam9: beamPiece(9),
  beam11: beamPiece(11),
  beam13: beamPiece(13),
  beam15: beamPiece(15),
  axle8: { name: 'Eixo de 8 módulos', size: [4.8, 4.8, 64], grams: axleGrams(64) },
  panel: { name: 'Placa de 5 × 11 módulos', size: [40, 8, 88], grams: 8, estimated: true },
  weight50: { name: 'Contrapeso de aço de 50 g', size: [24, 12, 24], grams: 50 },
  caster: CASTER,
  axle4: { name: 'Eixo de 4 módulos', size: [4.8, 4.8, 32], grams: axleGrams(32) },
  axle12: { name: 'Eixo de 12 módulos', size: [4.8, 4.8, 96], grams: axleGrams(96) },
  // Sem ficha do fabricante: peso pela quantidade de furos de uma viga reta
  beamL: { name: 'Viga em L de 3 × 5 furos', size: [24, 8, 40], grams: beamGrams(7) + 2 * PIN_GRAMS, estimated: true },
  beamT: { name: 'Viga em T de 3 × 3 furos', size: [24, 8, 24], grams: beamGrams(5) + 2 * PIN_GRAMS, estimated: true },
  frame7: { name: 'Quadro de 5 × 7 furos', size: [40, 8, 56], grams: 2 * beamGrams(7) + 2 * beamGrams(3) + 4 * PIN_GRAMS, estimated: true },
  frame11: { name: 'Quadro de 5 × 11 furos', size: [40, 8, 88], grams: 2 * beamGrams(11) + 2 * beamGrams(3) + 4 * PIN_GRAMS, estimated: true },
  gear24: { name: 'Engrenagem de 24 dentes', size: [8, 26, 26], grams: 1.9, estimated: true },
  gear40: { name: 'Engrenagem de 40 dentes', size: [8, 42, 42], grams: 3.6, estimated: true },
  pulley: { name: 'Roda livre de 24 mm', size: [8, 24, 24], grams: 2.5, estimated: true },
  panel7: { name: 'Placa de 3 × 7 módulos', size: [24, 8, 56], grams: 3.5, estimated: true },
  weight100: { name: 'Contrapeso de aço de 100 g', size: [24, 24, 24], grams: 100 },
};

/** Braço de vigas. O comprimento cresce com a altura do motor, para sempre alcançar o chão à frente. */
const armPart = (reach: number): PartSpec => {
  const holes = Math.round(reach / 8);
  return { name: 'Braço frontal', size: [96, 8, reach], grams: beamsGrams([holes, holes, 11, 11]) + axleGrams(92) };
};

/** Garra de dedos paralelos: abre 86 mm e fecha 1 mm por grau do motor. */
export const CLAW = { openMm: 86, degrees: 80, reachMm: 52 } as const;
export const clawGapMm = (deg: number) => CLAW.openMm - deg;
const CLAW_PART: PartSpec = { name: 'Dedos da garra e engrenagens', size: [104, 48, 12], grams: 12, estimated: true };
/** Altura do centro da garra com o braço baixo: o meio de uma vítima no chão. */
const GRIP_HEIGHT_MM = VICTIM.radiusMm;

type SensorKind = 'color' | 'distance' | 'touch' | 'gyro';
/** Sensores deitados, com o olho virado para a frente. */
export const SENSORS: Record<LegoHub, Partial<Record<SensorKind, PartSpec>>> = {
  spike: {
    color: { name: 'Sensor de cor', size: [23.8, 23.8, 35.3], grams: 12.9 },
    distance: { name: 'Sensor de distância', size: [55.1, 24, 33], grams: 34.4 },
    touch: { name: 'Sensor de força', size: [25, 24, 45], grams: 18.8 },
  },
  ev3: {
    color: { name: 'Sensor de cor', size: [24, 31, 39.6], grams: 13.7 },
    distance: { name: 'Sensor ultrassônico', size: [58.4, 32, 47.6], grams: 24 },
    touch: { name: 'Sensor de toque', size: [24, 31.2, 43.6], grams: 14.9 },
    gyro: { name: 'Giroscópio', size: [24, 31, 39.6], grams: 12.6 },
  },
};

/** Altura em que o sensor de cor lê melhor. A do SPIKE é da ficha; a do EV3 é o meio da faixa de 4 a 12 mm do manual. */
export const BEST_COLOR_HEIGHT: Record<LegoHub, number> = { spike: 16, ev3: 8 };

/** O robô montado, com cada ajuste preenchido e dentro do que as peças permitem. */
export interface RobotBuild {
  wheelId: WheelId;
  wheel: WheelSpec;
  motorSize: MotorSize;
  motor: MotorSpec;
  toolMotor: MotorSpec;
  clawMotor: MotorSpec;
  trackMm: number;
  minTrackMm: number;
  colorAheadMm: number;
  minAheadMm: number;
  colorHeightMm: number;
  colorSideMm: number;
  minSideMm: number;
  weighedGrams: number | null;
}

export const MAX_TRACK_MM = 220;
export const MAX_AHEAD_MM = 120;
export const COLOR_HEIGHT_RANGE = [5, 24] as const;
export const MAX_SIDE_MM = 40;

export type Assembled = Pick<LegoSection, 'hub' | 'ports'> & { build?: LegoBuild; camera?: LegoSection['camera'] };
const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** Braço e garra jogam o peso para a frente do eixo: sem uma segunda esfera ali, o robô tomba. */
const needsFrontCaster = (fitted: LegoDevice[]) => fitted.includes('motor_tool') || fitted.includes('motor_claw');
/** Quanto a esfera da frente fica atrás do sensor de cor. */
const FRONT_CASTER_BACK_MM = 29;

export function buildOf({ hub, ports, build = {} }: Assembled): RobotBuild {
  const wheels = WHEELS[hub];
  const wheelId = build.wheel && wheels[build.wheel] ? build.wheel : 'w56';
  const wheel = wheels[wheelId]!;
  const motorSize = build.motor ?? (hub === 'spike' ? 'medium' : 'large');
  const motor = MOTORS[hub][motorSize];
  // Os dois motores ficam de costas um para o outro, entre as rodas
  const minTrackMm = Math.ceil(2 * motor.size[0] + wheel.width);
  const fitted = Object.values(ports);
  const minAheadMm = Math.max(needsFrontCaster(fitted) ? FRONT_CASTER_BACK_MM + 33 : 48, Math.ceil(wheel.diameter / 2 + 13));
  const minSideMm = fitted.includes('color_center') ? 25 : 13;
  return {
    wheelId,
    wheel,
    motorSize,
    motor,
    toolMotor: MOTORS[hub][hub === 'spike' ? 'large' : 'medium'],
    clawMotor: MOTORS[hub].medium,
    trackMm: clamp(build.axleTrackMm ?? 112, minTrackMm, MAX_TRACK_MM),
    minTrackMm,
    colorAheadMm: clamp(build.colorAheadMm ?? 80, minAheadMm, MAX_AHEAD_MM),
    minAheadMm,
    colorHeightMm: clamp(build.colorHeightMm ?? BEST_COLOR_HEIGHT[hub], ...COLOR_HEIGHT_RANGE),
    colorSideMm: clamp(build.colorSideMm ?? 26, minSideMm, MAX_SIDE_MM),
    minSideMm,
    weighedGrams: build.weighedGrams ?? null,
  };
}

export type PartKind = 'hub' | 'battery' | 'structure' | 'wheel' | 'motor' | 'tool' | 'arm' | 'claw' | 'claw_motor' | 'caster' | 'camera' | 'extra' | SensorKind;
/** Peça no lugar: at é o centro da caixa. Chão em y = 0, eixo das rodas em z = 0, frente para -Z. */
export interface PlacedPart {
  kind: PartKind;
  device?: LegoDevice;
  side?: -1 | 1;
  /** Posição na lista de peças soltas. */
  extra?: number;
  /** Nome da peça que a equipe pode mover. */
  slot?: LegoSlot;
  spec: PartSpec;
  at: [number, number, number];
  size: [number, number, number];
}

type Axis = 'x' | 'y' | 'z';
/** Viga da estrutura: along é o comprimento; through, a direção dos furos; at, o centro. */
export interface FrameBeam {
  holes: number;
  along: Axis;
  through: Axis;
  at: [number, number, number];
  tone: 'frame' | 'accent' | 'dark';
}

export interface RobotLayout {
  build: RobotBuild;
  parts: PlacedPart[];
  beams: FrameBeam[];
  /** Altura das vigas que seguram tudo. */
  frameY: number;
  /** Eixo em que o braço gira. */
  armPivot: [number, number, number];
  /** Até onde o braço desce antes de encostar no chão. */
  armLimitDeg: number;
  /** Do eixo do braço ao centro da garra; null sem garra. */
  clawArmMm: number | null;
  /** Sem motor no braço, a garra fica presa embaixo. */
  armFixed: boolean;
  /** Onde fica o centro de massa, para trás do eixo, com o braço baixo e uma vítima na garra. */
  loadedComMm: number | null;
  /** Apoio mais à frente: a esfera dianteira ou, sem ela, o eixo das rodas. */
  frontSupportMm: number;
  /** Onde cada sensor de cor lê o chão. */
  eyes: Partial<Record<LegoDevice, { aheadMm: number; sideMm: number; heightMm: number }>>;
  /** Peça que tapa o sensor de distância, a tantos mm dele; null com a frente livre. */
  blockedMm: number | null;
  /** O que está errado na montagem livre. */
  issues: string[];
  /** Quanto cada olho fica à frente do eixo. */
  distanceFrontMm: number;
  touchFrontMm: number;
  frontMm: number;
  grams: number;
  estimatedGrams: number;
  /** Largura, altura e comprimento. */
  sizeMm: [number, number, number];
  /** Centro de massa, a partir do chão embaixo do eixo. */
  comMm: [number, number, number];
}

/** Centro da garra, a partir do chão embaixo do eixo, com o braço a deg graus. */
export function gripPoint({ armPivot, clawArmMm }: Pick<RobotLayout, 'armPivot' | 'clawArmMm'>, deg: number) {
  const a = (deg * Math.PI) / 180;
  const length = clawArmMm ?? 0;
  return { aheadMm: -armPivot[2] + length * Math.sin(a), heightMm: armPivot[1] + length * Math.cos(a) };
}

/** Menor braço em que a garra alcança uma vítima no chão sem esbarrar no robô em nenhum ponto da descida. */
function clawArm(parts: PlacedPart[], pivot: RobotLayout['armPivot'], motor: MotorSpec, frontMm: number): { lengthMm: number; limitDeg: number } {
  const drop = pivot[1] - GRIP_HEIGHT_MM;
  const room = Math.hypot(...flatSize(motor)) / 2 + 1;
  const near = parts.filter((p) => p.kind !== 'tool' && Math.abs(p.at[0]) - p.size[0] / 2 < 40);
  for (let ahead = frontMm + VICTIM.radiusMm + 8; ; ahead += 4) {
    const lengthMm = Math.hypot(ahead + pivot[2], drop);
    const limitDeg = 90 + (Math.asin(drop / lengthMm) * 180) / Math.PI;
    const inner = lengthMm - CLAW.reachMm;
    const clear = (deg: number) => {
      const [y, z] = [pivot[1] + inner * Math.cos((deg * Math.PI) / 180), pivot[2] - inner * Math.sin((deg * Math.PI) / 180)];
      return near.every((p) => Math.max(Math.abs(y - p.at[1]) - p.size[1] / 2, Math.abs(z - p.at[2]) - p.size[2] / 2) >= room);
    };
    const free = inner >= 68 && Array.from({ length: Math.ceil(limitDeg / 3) + 1 }, (_, i) => Math.min(limitDeg, i * 3)).every(clear);
    if (free || ahead > frontMm + 200) return { lengthMm, limitDeg };
  }
}
/** O motor da garra fica atravessado: sobram estas duas medidas, ao longo do braço e na espessura. */
const flatSize = ({ size }: MotorSpec): [number, number] => {
  const [a, b] = [...size].sort((p, q) => p - q);
  return [b, a];
};
const longest = ({ size }: PartSpec) => Math.max(...size);

const beamBox = ({ holes, along, at }: FrameBeam) => {
  const size: PlacedPart['at'] = [8, 8, 8];
  size['xyz'.indexOf(along)] = holes * 8;
  return { at, size };
};
/** Tudo em que uma peça solta pode encostar. */
export const solidsOf = ({ parts, beams }: Pick<RobotLayout, 'parts' | 'beams'>, skip?: number) => [
  ...parts.filter((p) => p.kind !== 'structure' && p.kind !== 'battery' && (p.extra === undefined || p.extra !== skip)),
  ...beams.map(beamBox),
];

/** Confere a montagem livre: peça dentro de outra, solta, no chão ou tapando o sensor. */
function inspect(parts: PlacedPart[], beams: FrameBeam[]): Pick<RobotLayout, 'issues' | 'blockedMm'> {
  const issues: string[] = [];
  const label = (p: PlacedPart) => (p.extra === undefined ? (p.slot ? SLOT_NAME[p.slot] : p.spec.name) : `${p.spec.name} (${p.extra + 1})`);
  const fixed = parts.filter((p) => p.extra === undefined && !['structure', 'battery', 'arm', 'claw'].includes(p.kind));
  const loose = parts.filter((p) => p.extra !== undefined);
  const frame = beams.map(beamBox);
  const crossing = new Set<string>();
  // Peças que já saem de fábrica no lugar nunca se atravessam: só aparece o que a equipe mexeu
  [...loose, ...fixed].forEach((a, i, all) => {
    for (const b of all.slice(i + 1)) if (overlap(a, b) > 0.6) crossing.add(`${label(a)} atravessa ${label(b)}.`);
  });
  for (const a of loose) if (frame.some((b) => overlap(a, b) > 0.6)) crossing.add(`${label(a)} atravessa a estrutura.`);
  issues.push(...crossing);
  for (const p of loose) if (p.at[1] - p.size[1] / 2 < -0.1) issues.push(`${label(p)} está dentro do chão.`);
  // Do robô para fora: quem encosta em algo preso também está preso
  const held: Array<Pick<PlacedPart, 'at' | 'size'>> = [...fixed, ...frame];
  let waiting = loose;
  for (;;) {
    const joined = waiting.filter((p) => held.some((h) => overlap(p, h) > -1.5));
    if (joined.length === 0) break;
    held.push(...joined);
    waiting = waiting.filter((p) => !joined.includes(p));
  }
  for (const p of waiting) issues.push(`${label(p)} está solta: encoste-a no robô.`);
  const eye = parts.find((p) => p.kind === 'distance');
  const gaps = eye
    ? loose
        .filter((p) => [0, 1].every((k) => overlap1(p, eye, k) > 2) && p.at[2] < eye.at[2])
        .map((p) => Math.max(0, eye.at[2] - eye.size[2] / 2 - (p.at[2] + p.size[2] / 2)))
    : [];
  if (gaps.length > 0) issues.push('Há uma peça na frente do sensor de distância: ele vai medir ela.');
  return { issues, blockedMm: gaps.length > 0 ? Math.min(...gaps) : null };
}
const overlap1 = (a: PlacedPart, b: PlacedPart, k: number) => (a.size[k] + b.size[k]) / 2 - Math.abs(a.at[k] - b.at[k]);

export function layoutRobot(lego: Assembled): RobotLayout {
  const { hub, ports, camera } = lego;
  const build = buildOf(lego);
  const { wheel, motor, toolMotor, trackMm, colorAheadMm, colorHeightMm, colorSideMm } = build;
  const fitted = new Set(Object.values(ports));
  const parts: PlacedPart[] = [];
  const put = (kind: PartKind, spec: PartSpec, at: PlacedPart['at'], extra: Partial<PlacedPart> = {}) =>
    parts.push({ kind, spec, at, size: spec.size, ...extra });
  const { moves = {}, extras = [] } = lego.build ?? {};
  /** Lugar da peça depois que a equipe a moveu, sem entrar no chão. */
  const moved = (slot: LegoSlot, at: PlacedPart['at'], height: number): PlacedPart['at'] => {
    const [x, y, z] = clampMove(slot, moves[slot] ?? [0, 0, 0]);
    return [at[0] + x, y < 0 ? Math.max(Math.min(at[1], height / 2 + 2), at[1] + y) : at[1] + y, at[2] + z];
  };
  const beams: FrameBeam[] = [];
  /** Viga entre dois pontos; o tamanho vem da distância, em módulos de 8 mm. */
  const beam = (from: number, to: number, along: Axis, at: PlacedPart['at'], through: Axis, tone: FrameBeam['tone'] = 'frame') => {
    const center: PlacedPart['at'] = [...at];
    center['xyz'.indexOf(along)] = (from + to) / 2;
    beams.push({ holes: Math.max(2, Math.round(Math.abs(to - from) / 8)), along, through, at: center, tone });
  };
  const radius = wheel.diameter / 2;
  const set = HUB_PARTS[hub];

  // Motores e rodas. Sem motor, a roda fica solta no eixo
  const lying = hub === 'ev3' && build.motorSize === 'medium';
  for (const [device, side] of [['motor_left', -1], ['motor_right', 1]] as const) {
    put('wheel', { name: `Roda ${wheel.name}`, size: [wheel.width, wheel.diameter, wheel.diameter], grams: wheel.grams }, [(side * trackMm) / 2, radius, 0], { side });
    if (!fitted.has(device)) continue;
    const x = side * (trackMm / 2 - wheel.width / 2 - motor.size[0] / 2);
    put('motor', motor, [x, radius + motor.rise, lying ? 0 : motor.size[2] / 2 - motor.axleFromFront], { device, side });
  }

  // Vigas em cima dos motores, hub em cima das vigas
  const motorTop = radius + motor.rise + motor.size[1] / 2;
  const frameY = motorTop + 4;
  const hubZ = hub === 'spike' ? 20 : 24;
  const hubBottom = frameY + 4;
  const hubFront = set.hub.size[2] / 2 - hubZ;
  const hubY = hubBottom + set.hub.size[1] / 2;
  const hubAt = moved('hub', [0, hubY, hubZ], set.hub.size[1]);
  put('hub', set.hub, hubAt, { slot: 'hub' });
  put('battery', set.battery, [hubAt[0], hubAt[1] - hubY + hubBottom + set.battery.size[1] / 2, hubAt[2]]);
  // Hub levantado: colunas embaixo dele
  if (hubAt[1] - hubY > 6) for (const s of [-1, 1]) beam(frameY, hubAt[1] - set.hub.size[1] / 2, 'y', [hubAt[0] + s * 20, 0, hubAt[2]], 'x');
  const motorRear = lying ? motor.size[2] / 2 : motor.size[2] - motor.axleFromFront;
  const casterZ = Math.max(80, motorRear + 13) + clampMove('caster', moves.caster ?? [0, 0, 0])[2];
  put('caster', CASTER, [0, CASTER.size[1] / 2, casterZ], { slot: 'caster' });
  let frontSupportMm = needsFrontCaster([...fitted]) ? colorAheadMm - FRONT_CASTER_BACK_MM : 0;
  if (frontSupportMm > 0) put('caster', CASTER, [0, CASTER.size[1] / 2, -frontSupportMm]);
  for (const z of frontSupportMm > 0 ? [casterZ, -frontSupportMm] : [casterZ]) {
    if (frameY - CASTER.size[1] > 6) beam(CASTER.size[1], frameY + 4, 'y', [0, 0, z], 'x');
  }

  const { color, distance, touch, gyro } = SENSORS[hub];
  const eyes = ([['color_center', 0], ['color_left', -colorSideMm], ['color_right', colorSideMm]] as const).filter(([d]) => fitted.has(d));
  // De pé, com o olho para o chão
  const down: PlacedPart['size'] = [color!.size[0], color!.size[2], color!.size[1]];
  const seen: RobotLayout['eyes'] = {};
  const spots: number[] = [];
  for (const [device, side] of eyes) {
    const at = moved(device, [side, colorHeightMm + down[1] / 2, -colorAheadMm], down[1]);
    const [x, y, z] = at;
    put('color', color!, at, { device, slot: device, size: down });
    seen[device] = { sideMm: x, aheadMm: -z, heightMm: y - down[1] / 2 };
    spots.push(x);
    // Preso por trás a uma viga que desce da estrutura
    const post = z + down[2] / 2 + 4;
    beam(Math.min(y + down[1] / 2 - 20, frameY - 12), frameY + 4, 'y', [x, 0, post], 'z');
    // Longe da travessa, uma viga ao longo leva até ela
    if (Math.abs(z + colorAheadMm) > 4) beam(post, 18 - colorAheadMm, 'z', [x, frameY - 8, 0], 'x');
  }
  // Duas vigas ao longo e as atravessadas que seguram os sensores e a esfera
  const crossZ = 18 - colorAheadMm;
  for (const side of [-1, 1]) beam(crossZ - 4, casterZ + 4, 'z', [side * 20, frameY, 0], 'x');
  const span = Math.max(24, ...spots.map((x) => Math.abs(x) + 8));
  beam(-span, span, 'x', [0, frameY, crossZ], 'z', 'accent');
  beam(-24, 24, 'x', [0, frameY, casterZ], 'y', 'accent');
  let low = Math.max(hubBottom, eyes.length > 0 ? colorHeightMm + down[1] + 1 : 0);

  // O motor do braço fica em pé na frente do hub; o do EV3, atravessado
  const tool = fitted.has('motor_tool');
  const upright = hub === 'spike';
  const toolSize: PlacedPart['size'] = upright ? [toolMotor.size[0], toolMotor.size[2], toolMotor.size[1]] : toolMotor.size;
  const front = hubFront + (tool ? toolSize[2] + 2 : 0);
  let distanceFrontMm = colorAheadMm + 12;
  if (fitted.has('distance')) distanceFrontMm = Math.max(distanceFrontMm, front + distance!.size[2] + 1);

  let touchFrontMm = Math.max(colorAheadMm + 20, distanceFrontMm + 4);
  if (fitted.has('touch')) {
    const gap = (touch!.size[0] + down[0]) / 2;
    const places = [0, -(gap + 1), gap + 1, -(colorSideMm + gap + 1)];
    const taken = frontSupportMm > 0 ? [0, ...eyes.map(([, x]) => x)] : eyes.map(([, x]) => x);
    const x = places.find((s) => taken.every((e) => Math.abs(e - s) >= gap))!;
    const y = 12 + touch!.size[1] / 2;
    touchFrontMm = Math.max(touchFrontMm, radius + touch!.size[2] + 1);
    const at = moved('touch', [x, y, touch!.size[2] / 2 - touchFrontMm], touch!.size[1]);
    put('touch', touch!, at, { device: 'touch', slot: 'touch' });
    touchFrontMm = touch!.size[2] / 2 - at[2];
    low = Math.max(low, 12 + touch!.size[1] + 1);
  }

  if (fitted.has('distance')) {
    const at = moved('distance', [0, low + distance!.size[1] / 2, distance!.size[2] / 2 - distanceFrontMm], distance!.size[1]);
    const [, y] = at;
    put('distance', distance!, at, { device: 'distance', slot: 'distance' });
    distanceFrontMm = distance!.size[2] / 2 - at[2];
    for (const s of [-1, 1]) beam(frameY - 4, y, 'y', [s * 20, 0, distance!.size[2] + 3 - distanceFrontMm], 'z');
  }
  const toolY = low + 1 + toolSize[1] / 2;
  const toolZ = -(hubFront + 1 + toolSize[2] / 2);
  const armPivot: RobotLayout['armPivot'] = [0, upright ? toolY + toolSize[1] / 2 - toolMotor.axleFromFront : toolY, toolZ];
  if (tool) put('tool', toolMotor, [0, toolY, toolZ], { device: 'motor_tool', size: toolSize });
  if (fitted.has('gyro')) {
    const at = moved('gyro', [0, hubBottom + gyro!.size[1] / 2, hubZ + set.hub.size[2] / 2 + 1 + gyro!.size[2] / 2], gyro!.size[1]);
    put('gyro', gyro!, at, { device: 'gyro', slot: 'gyro' });
  }
  if (camera) {
    put('camera', CAMERA_PART, [0, camera.heightMm, -76]);
    beam(frameY, Math.max(frameY + 16, camera.heightMm - 6), 'y', [0, 0, -56], 'z', 'dark');
  }

  extras.forEach(({ piece, at, turn }, i) => {
    const spec = PIECES[piece];
    put('extra', spec, [...at], { extra: i, size: extraSize(spec.size, turn) });
    // Uma esfera a mais, no chão e na frente, também segura o robô
    if (piece === 'caster' && at[1] - CASTER.size[1] / 2 < 2) frontSupportMm = Math.max(frontSupportMm, -at[2]);
  });

  const bodyFront = -Math.min(...parts.map((p) => p.at[2] - p.size[2] / 2));
  const claw = fitted.has('motor_claw') ? clawArm(parts, armPivot, build.clawMotor, bodyFront) : null;
  const reach = claw ? claw.lengthMm - 28 : Math.ceil((armPivot[1] * 1.25) / 8) * 8;
  const armLimitDeg = Math.round(claw?.limitDeg ?? 90 + (Math.asin((armPivot[1] - 4) / reach) * 180) / Math.PI);
  const armFixed = claw !== null && !tool;
  if (tool || claw) {
    /** Lugar de uma peça do braço a tantos mm do eixo dele. */
    const along = (mm: number, deg: number): PlacedPart['at'] => {
      const { aheadMm, heightMm } = gripPoint({ armPivot, clawArmMm: mm }, deg);
      return [0, heightMm, -aheadMm];
    };
    // Medido com o braço levantado, como na largada
    const rest = armFixed ? armLimitDeg : 0;
    const putArm = (kind: PartKind, spec: PartSpec, mm: number, [x, length, thick]: PlacedPart['size'], extra: Partial<PlacedPart> = {}) => {
      const [sin, cos] = [Math.abs(Math.sin((rest * Math.PI) / 180)), Math.abs(Math.cos((rest * Math.PI) / 180))];
      put(kind, spec, along(mm, rest), { ...extra, size: [x, length * cos + thick * sin, length * sin + thick * cos] });
    };
    const arm = armPart(reach);
    putArm('arm', arm, reach / 2, [arm.size[0], reach, 8]);
    if (claw) {
      const [length, thick] = flatSize(build.clawMotor);
      putArm('claw_motor', build.clawMotor, claw.lengthMm - CLAW.reachMm, [longest(build.clawMotor), length, thick], { device: 'motor_claw' });
      putArm('claw', CLAW_PART, claw.lengthMm - 10, CLAW_PART.size);
    }
    if (armFixed) for (const s of [-1, 1]) beam(frameY, armPivot[1], 'y', [s * 36, 0, toolZ], 'x');
  }

  // O peso da estrutura é a soma do que está montado, com os pinos, os eixos das rodas e, no EV3, os cabos
  const beamWeights = beams.map((b) => beamsGrams([b.holes]));
  const beamSum = beamWeights.reduce((a, b) => a + b, 0);
  const cables = hub === 'ev3' ? parts.filter((p) => p.device).map((p) => cableGrams(90 + 1.3 * Math.hypot(p.at[0], p.at[1] - hubY, p.at[2] - hubZ))) : [];
  const beamMean = (axis: 0 | 1 | 2) => beams.reduce((m, b, i) => m + b.at[axis] * beamWeights[i], 0) / beamSum;
  put(
    'structure',
    {
      name: hub === 'ev3' ? 'Vigas, pinos, eixos e cabos' : 'Vigas, pinos e eixos',
      size: [48, 8, casterZ - crossZ],
      grams: beamSum + 2 * axleGrams(wheel.width + 10) + cables.reduce((a, b) => a + b, 0),
    },
    [beamMean(0), beamMean(1), beamMean(2)],
  );

  const sum = parts.reduce((g, p) => g + p.spec.grams, 0);
  const solid = parts.filter((p) => p.kind !== 'structure');
  const range = (axis: 0 | 1 | 2) => [
    Math.min(...solid.map((p) => p.at[axis] - p.size[axis] / 2)),
    Math.max(...solid.map((p) => p.at[axis] + p.size[axis] / 2)),
  ];
  const [x, y, z] = [range(0), range(1), range(2)];
  const mean = (axis: 0 | 1 | 2) => parts.reduce((m, p) => m + p.spec.grams * p.at[axis], 0) / sum;
  const comZ = mean(2);
  const onArm = parts.filter((p) => p.kind === 'arm' || p.kind === 'claw' || p.kind === 'claw_motor');
  /** Com o braço baixo, cada peça dele vai para a frente. */
  const lowered = (p: PlacedPart) => armPivot[2] - Math.hypot(p.at[1] - armPivot[1], p.at[2] - armPivot[2]) * Math.sin((armLimitDeg * Math.PI) / 180);
  const loadedComMm = claw
    ? (mean(2) * sum + onArm.reduce((m, p) => m + p.spec.grams * (lowered(p) - p.at[2]), 0) - VICTIM.grams * gripPoint({ armPivot, clawArmMm: claw.lengthMm }, armLimitDeg).aheadMm) /
      (sum + VICTIM.grams)
    : null;
  const { issues, blockedMm } = inspect(parts, beams);
  if (extras.length + Object.keys(moves).length > 0 && (comZ > casterZ || -comZ > frontSupportMm)) {
    issues.push(`O centro de massa passou do apoio: o robô tomba para ${comZ > 0 ? 'trás' : 'a frente'}.`);
  }
  return {
    eyes: seen,
    blockedMm,
    issues,
    build,
    parts,
    beams,
    frameY,
    armPivot,
    armLimitDeg,
    clawArmMm: claw?.lengthMm ?? null,
    armFixed,
    loadedComMm,
    frontSupportMm,
    distanceFrontMm,
    touchFrontMm,
    // O braço e a garra passam por cima da vítima: a batida de frente é a do corpo do robô
    frontMm: bodyFront,
    grams: build.weighedGrams ?? sum,
    estimatedGrams: sum,
    sizeMm: [x[1] - x[0], y[1], z[1] - z[0]],
    comMm: [mean(0), mean(1), comZ],
  };
}
