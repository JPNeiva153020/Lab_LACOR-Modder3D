import { VICTIM } from '@lacor/physics-arena';
import type { LegoBoardModel, LegoBoardModule, LegoBuild, LegoCameraModel, LegoDevice, LegoExtra, LegoPiece, LegoSection, LegoSlot } from '@lacor/schema';
import { SLOT_NAME, clampMove, extraSize, turnFor, turnVec } from './freeBuild.js';
import { crosses, pieceBody, plainBody, touches, type Body } from './joints.js';
import { CASTER, ELECTRONICS, PIECES, axleGrams, beamGrams, type Block } from './pieces.js';

export { CASTER, PIECES, beamGrams };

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

// O eixo em cruz é o mesmo nos dois kits: as equipes misturam as rodas
const SPIKE_WHEELS = {
  w56: { name: '56 × 14 mm', diameter: 56, width: 14, grams: 14.3 },
  w88: { name: '88 × 14 mm', diameter: 88, width: 14, grams: 27.2 },
};
const EV3_WHEELS = {
  w43: { name: '43,2 × 22 mm', diameter: 43.2, width: 22, grams: 17.5 },
  w56: { name: '56 × 28 mm', diameter: 56, width: 28, grams: 23 },
  w69: { name: '68,8 × 36 mm', diameter: 68.8, width: 36, grams: 39 },
};
const from = (kit: string, wheel: WheelSpec): WheelSpec => ({ ...wheel, name: `${wheel.name}, do ${kit}` });
export const WHEELS: Record<LegoHub, Partial<Record<WheelId, WheelSpec>>> = {
  spike: { ...SPIKE_WHEELS, w43: from('EV3', EV3_WHEELS.w43), w69: from('EV3', EV3_WHEELS.w69) },
  ev3: { ...EV3_WHEELS, w88: from('SPIKE', SPIKE_WHEELS.w88) },
};
/** Pneu fino do SPIKE ou pneu largo do EV3. */
export const isSpikeWheel = (hub: LegoHub, id: WheelId): boolean => id === 'w88' || (id === 'w56' && hub === 'spike');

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
/** Câmeras que acham linha e cor sozinhas e mandam o resultado para o hub. photoMs: de quanto em quanto tempo sai uma foto. */
export const CAMERAS: Record<LegoCameraModel, PartSpec & { photoMs: number; note: string }> = {
  openmv: { name: 'Câmera (OpenMV H7 Plus)', size: [36, 45, 29], grams: 17, photoMs: 50, note: 'Programável em Python, 20 fotos por segundo.' },
  huskylens: { name: 'Câmera (HuskyLens)', size: [52, 44.5, 22], grams: 30, estimated: true, photoMs: 40, note: 'Tem tela e já vem treinada, 25 fotos por segundo.' },
  pizero: { name: 'Raspberry Pi Zero 2 W com câmera', size: [65, 30, 24], grams: 24, estimated: true, photoMs: 33, note: 'Computador com OpenCV, 30 fotos por segundo.' },
  esp32cam: { name: 'Câmera (ESP32-CAM)', size: [27, 40.5, 13], grams: 10, estimated: true, photoMs: 100, note: 'A mais barata e leve, 10 fotos por segundo.' },
};
export const cameraSpec = (camera: LegoSection['camera'] | undefined) => CAMERAS[camera?.model ?? 'openmv'];

/** Placa da equipe num suporte impresso, com o circuito que conversa com o hub. */
const onMount = (blocks: Block[], w: number, d: number): Block[] => [
  ...[-1, 1].map((s): Block => ({ box: [w + 4, 6, 8], at: [0, -6, s * (d / 2 - 5)], paint: '#2a2e33' })),
  ...blocks.map((b): Block => ({ ...b, at: [b.at[0], b.at[1] + 2, b.at[2]] })),
];
export const BOARDS: Record<LegoBoardModel, PartSpec & { short: string; blocks: Block[] }> = {
  nano: { short: 'Arduino Nano', name: 'Arduino Nano no suporte', size: [22, 18, 45], grams: 15, estimated: true, blocks: onMount(ELECTRONICS.nano, 18, 45) },
  pico: { short: 'Raspberry Pi Pico', name: 'Raspberry Pi Pico no suporte', size: [25, 18, 51], grams: 11, estimated: true, blocks: onMount(ELECTRONICS.pico, 21, 51) },
  esp32: { short: 'ESP32', name: 'ESP32 no suporte', size: [32, 18, 55], grams: 19, estimated: true, blocks: onMount(ELECTRONICS.esp32, 28, 55) },
  pizero: { short: 'Raspberry Pi Zero 2 W', name: 'Raspberry Pi Zero 2 W no suporte', size: [34, 18, 65], grams: 21, estimated: true, blocks: onMount(ELECTRONICS.pizero, 30, 65) },
};
export const DEFAULT_BOARD: NonNullable<LegoSection['board']> = { model: 'nano', modules: ['line8'] };
export const BOARD_MODULES: Record<LegoBoardModule, { name: string; note: string }> = {
  line8: { name: 'Barra de 8 sensores de linha', note: 'placa.line() e placa.position()' },
  tof_left: { name: 'Distância a laser, à esquerda', note: 'placa.left()' },
  tof_right: { name: 'Distância a laser, à direita', note: 'placa.right()' },
  tilt: { name: 'Inclinação, para a rampa', note: 'placa.tilt()' },
};
/** Distância entre dois sensores vizinhos da barra. */
export const LINE8_PITCH_MM = 9.525;
const MODULE_PARTS: Record<Exclude<LegoBoardModule, 'tilt'>, PartSpec & { blocks: Block[] }> = {
  line8: {
    name: 'Barra de 8 sensores de linha (QTR-8A)', size: [75, 4, 13], grams: 4, estimated: true,
    blocks: [
      { box: [75, 1.6, 13], at: [0, 1.2, 0], paint: '#1e6b3c' },
      ...Array.from({ length: 8 }, (_, i): Block => ({ box: [3.6, 2.4, 6], at: [(i - 3.5) * LINE8_PITCH_MM, -0.8, 0], paint: '#15181c' })),
    ],
  },
  tof_left: { name: 'Sensor laser VL53L0X', size: [5, 13, 25], grams: 1.5, estimated: true, blocks: [{ box: [1.6, 13, 25], at: [1.2, 0, 0], paint: '#1b5fa8' }, { box: [2, 3, 5], at: [-0.8, 0, 0], paint: '#15181c' }] },
  tof_right: { name: 'Sensor laser VL53L0X', size: [5, 13, 25], grams: 1.5, estimated: true, blocks: [{ box: [1.6, 13, 25], at: [-1.2, 0, 0], paint: '#1b5fa8' }, { box: [2, 3, 5], at: [0.8, 0, 0], paint: '#15181c' }] },
};
const TILT_GRAMS = 2;
/** Quanto o centro da câmera fica à frente do eixo das rodas, sem nada no caminho. */
export const CAMERA_AHEAD_MM = 76;

const PIN_GRAMS = 0.2;
/** Cada viga é presa por dois pinos em cada ponta. */
const PINS_PER_BEAM = 4;
const beamsGrams = (holes: number[]) => holes.reduce((sum, h) => sum + beamGrams(h) + PINS_PER_BEAM * PIN_GRAMS, 0);
/** Cabos avulsos do EV3. No SPIKE o cabo faz parte do motor e do sensor. */
const cableGrams = (mm: number) => (mm <= 200 ? 5.5 : mm <= 350 ? 10 : 13);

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

export type Assembled = Pick<LegoSection, 'hub' | 'ports' | 'second' | 'board'> & { build?: LegoBuild; camera?: LegoSection['camera'] };
/** Tudo que está ligado, nas duas centrais. */
export const devicesOf = ({ ports, second }: Pick<LegoSection, 'ports' | 'second'>): LegoDevice[] => [...Object.values(ports), ...Object.values(second?.ports ?? {})];
const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** Braço e garra jogam o peso para a frente do eixo: sem uma segunda esfera ali, o robô tomba. */
const needsFrontCaster = (fitted: LegoDevice[]) => fitted.includes('motor_tool') || fitted.includes('motor_claw');
/** Quanto a esfera da frente fica atrás do sensor de cor. */
const FRONT_CASTER_BACK_MM = 29;

export function buildOf({ hub, ports, second, build = {} }: Pick<Assembled, 'hub' | 'ports' | 'second' | 'build'>): RobotBuild {
  const wheels = WHEELS[hub];
  const wheelId = build.wheel && wheels[build.wheel] ? build.wheel : 'w56';
  const wheel = wheels[wheelId]!;
  const motorSize = build.motor ?? (hub === 'spike' ? 'medium' : 'large');
  const motor = MOTORS[hub][motorSize];
  // Os dois motores ficam de costas um para o outro, entre as rodas
  const minTrackMm = Math.ceil(2 * motor.size[0] + wheel.width);
  const fitted = devicesOf({ ports, second });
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

export type PartKind = 'hub' | 'battery' | 'structure' | 'wheel' | 'motor' | 'tool' | 'arm' | 'claw' | 'claw_motor' | 'caster' | 'camera' | 'board' | 'module' | 'extra' | SensorKind;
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
  /** Placa ou módulo de eletrônica, desenhado por blocos. */
  blocks?: Block[];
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

/** Etapa da montagem em que uma viga da estrutura entra, para o manual. */
export type BuildStage = 'frame' | 'support' | 'hub' | 'hub2' | 'color' | 'distance' | 'gyro' | 'camera' | 'board' | 'arm';

export interface RobotLayout {
  build: RobotBuild;
  parts: PlacedPart[];
  beams: FrameBeam[];
  /** A etapa de cada viga, na mesma ordem de beams. */
  beamStages: BuildStage[];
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
  /** Quanto o centro da câmera fica à frente do eixo. */
  cameraAheadMm: number;
  /** O que está errado na montagem livre. */
  issues: string[];
  /** Quantas peças prendem a segunda central ao robô; null sem ela. */
  hub2Held: number | null;
  /** A barra de 8 sensores e os lasers da placa: à frente do eixo, para a direita e do chão. */
  board: Partial<Record<LegoBoardModule, { aheadMm: number; sideMm: number; heightMm: number }>>;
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
/** Furos dos lados da central: a altura, a partir do meio dela, e a posição ao longo. */
const HUB_HOLES: Record<LegoHub, { y: number; z: number[] }> = { spike: { y: -8, z: [-40, -32, 32, 40] }, ev3: { y: -17, z: [-40, -32, -24, 24, 32, 40] } };
/** Duas centrais empilhadas: de módulo em módulo, com folga para a tela e os botões. */
const hubPitch = (hub: LegoHub) => Math.ceil((HUB_PARTS[hub].hub.size[1] + 4) / 8) * 8;

/** Vigas que unem as duas centrais, furo com furo, na posição em que elas estão. */
export function hubLinks(hub: LegoHub, a: PlacedPart['at'], b: PlacedPart['at']): FrameBeam[] {
  const [w, h] = HUB_PARTS[hub].hub.size;
  const { y: holeY } = HUB_HOLES[hub];
  const apart = Math.abs(b[1] - a[1]);
  const [front, rear] = a[2] <= b[2] ? [a, b] : [b, a];
  const links: FrameBeam[] = [];
  /** Uma viga de cada lado; o que faltar até a central mais estreita é completado por um calço. */
  const bothSides = (make: (x: number) => FrameBeam, spots: (owner: PlacedPart['at']) => [y: number, z: number]) => {
    for (const s of [-1, 1]) {
      const out = Math.max(s * a[0], s * b[0]) + w / 2 + 4;
      links.push(make(s * out));
      for (const owner of [a, b]) {
        const gap = out - 4 - (s * owner[0] + w / 2);
        const [y, z] = spots(owner);
        if (gap > 2) links.push({ holes: Math.max(1, Math.round(gap / 8)), along: 'x', through: 'y', at: [s * (out - 4 - gap / 2), y, z], tone: 'accent' });
      }
    }
  };
  if (apart >= h - 1) {
    const [low, high] = [rear[2] - 40, front[2] + 40];
    if (high < low) return [];
    for (const z of high - low >= 16 ? [low, high] : [(low + high) / 2]) {
      bothSides(
        (x) => ({ holes: Math.round(apart / 8) + 1, along: 'y', through: 'x', at: [x, (a[1] + b[1]) / 2 + holeY, z], tone: 'accent' }),
        (owner) => [owner[1] + holeY, z],
      );
    }
  } else if (rear[2] - front[2] >= 88 && apart <= 4) {
    const [from, to] = [front[2] + 32, rear[2] - 32];
    bothSides(
      (x) => ({ holes: Math.round((to - from) / 8) + 1, along: 'z', through: 'x', at: [x, (a[1] + b[1]) / 2 + holeY, (from + to) / 2], tone: 'accent' }),
      (owner) => [owner[1] + holeY, owner === front ? from : to],
    );
  } else if (Math.abs(a[0] - b[0]) >= w - 1 && apart <= 4) {
    // Lado a lado: duas vigas por baixo, de uma à outra
    const mid = (a[2] + b[2]) / 2;
    for (const s of [-1, 1]) links.push({ holes: Math.min(15, Math.round(Math.abs(a[0] - b[0]) / 8) + 5), along: 'x', through: 'y', at: [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - h / 2 - 4, mid + s * 24], tone: 'accent' });
  }
  return links;
}

const STOCK = [2, 3, 5, 7, 9, 11, 13, 15] as const;
/** As mesmas vigas, como peças da caixa que a pessoa pode mudar depois. */
export const beamsAsPieces = (beams: FrameBeam[]): LegoExtra[] =>
  beams.map(({ holes, along, through, at }) => {
    const size = STOCK.find((n) => n >= holes) ?? 15;
    const k = 'xyz'.indexOf(along) as 0 | 1 | 2;
    const center: PlacedPart['at'] = [...at];
    // Um furo a mais fica para cima ou para trás, e os outros continuam alinhados
    center[k] += (size - holes) * 4;
    return { piece: `beam${size}` as LegoPiece, at: center.map((v) => Math.round(v * 10) / 10) as PlacedPart['at'], turn: turnFor(k, 'xyz'.indexOf(through) as 0 | 1 | 2), color: 'yellow' };
  });

const AXES = { x: 0, y: 1, z: 2 } as const;
export const beamBody = (b: FrameBeam): Body => {
  const k = AXES[b.along];
  return plainBody(beamBox(b), {
    binds: true,
    holes: Array.from({ length: b.holes }, (_, i) => ({ at: b.at.map((v, j) => (j === k ? v + (i - (b.holes - 1) / 2) * 8 : v)) as PlacedPart['at'], axis: AXES[b.through], reach: 4 })),
  });
};
/** Como cada peça do robô ocupa espaço e por onde outra se prende nela. */
export function partBody(p: PlacedPart, hub: LegoHub, extras: LegoExtra[]): Body {
  if (p.extra !== undefined) return pieceBody(extras[p.extra]);
  const holes: Body['holes'] = [];
  const add = (axis: 0 | 1 | 2, reach: number, ...spots: PlacedPart['at'][]) => holes.push(...spots.map(([x, y, z]) => ({ at: [p.at[0] + x, p.at[1] + y, p.at[2] + z] as PlacedPart['at'], axis, reach })));
  const [w, h, d] = p.size;
  if (p.kind === 'hub') {
    const { y, z } = HUB_HOLES[hub];
    add(0, w / 2, ...z.map((v): PlacedPart['at'] => [0, y, v]));
    if (hub === 'spike') add(2, d / 2, ...[-16, -8, 0, 8, 16].map((x): PlacedPart['at'] => [x, y, 0]));
  } else if (p.kind === 'motor') {
    const side = p.side ?? 1;
    if (hub === 'spike') add(1, h / 2, ...[5 - d / 2, 21 - d / 2, d / 2 - 5, d / 2 - 21].map((z): PlacedPart['at'] => [side * 2, 0, z]));
    else if (d > 60) add(0, w / 2, ...[[6.4, -14], [25.6, 34], [-25.6, 34]].flatMap(([y, z]) => [-8, 0, 8].map((v): PlacedPart['at'] => [0, y, z + v])));
  } else if (p.kind === 'wheel') add(0, w / 2, [0, 0, 0]);
  else if (hub === 'spike' && p.slot && (p.kind === 'color' || p.kind === 'distance' || p.kind === 'touch')) {
    const upright = p.kind === 'color';
    const back = (upright ? h : d) / 2 - 5;
    add(0, w / 2, ...[-8, 0, 8].map((v) => (upright ? turnVec([0, v, back], [3, 0, 0]) : ([0, v, back] as PlacedPart['at']))));
  }
  return plainBody(p, { holes, open: ['hub', 'motor', 'tool', 'claw_motor', 'wheel', 'color', 'distance', 'touch', 'gyro', 'board', 'caster'].includes(p.kind) });
}
export const SOLID = (p: PlacedPart) => !['structure', 'battery', 'arm', 'claw'].includes(p.kind);
/** Tudo em que uma peça solta pode encostar ou se encaixar. */
export const bodiesOf = ({ parts, beams }: Pick<RobotLayout, 'parts' | 'beams'>, { hub, build }: Pick<Assembled, 'hub' | 'build'>, skip?: number): Body[] => [
  ...parts.filter((p) => SOLID(p) && (p.extra === undefined || p.extra !== skip)).map((p) => partBody(p, hub, build?.extras ?? [])),
  ...beams.map(beamBody),
];

/** Confere a montagem livre: peça dentro de outra, solta, no chão ou tapando o sensor. */
function inspect(parts: PlacedPart[], beams: FrameBeam[], { hub, build }: Assembled): Pick<RobotLayout, 'issues' | 'blockedMm' | 'hub2Held'> {
  const bare = build?.bare ?? false;
  const issues: string[] = [];
  const label = (p: PlacedPart) => (p.extra === undefined ? (p.kind === 'motor' ? `Motor ${p.side! < 0 ? 'esquerdo' : 'direito'}` : p.slot ? SLOT_NAME[p.slot] : p.spec.name) : `${p.spec.name} (${p.extra + 1})`);
  const fixed = parts.filter((p) => p.extra === undefined && SOLID(p));
  const loose = parts.filter((p) => p.extra !== undefined);
  const frame = beams.map(beamBody);
  const bodies = new Map(parts.filter(SOLID).map((p) => [p, partBody(p, hub, build?.extras ?? [])]));
  const body = (p: PlacedPart) => bodies.get(p)!;
  const crossing = new Set<string>();
  // Peças que já saem de fábrica no lugar nunca se atravessam: só aparece o que a equipe mexeu
  [...loose, ...fixed].forEach((a, i, all) => {
    for (const b of all.slice(i + 1)) if (crosses(body(a), body(b))) crossing.add(`${label(a)} atravessa ${label(b)}.`);
  });
  for (const a of loose) if (frame.some((b) => crosses(body(a), b))) crossing.add(`${label(a)} atravessa a estrutura.`);
  issues.push(...crossing);
  for (const p of loose) if (p.at[1] - p.size[1] / 2 < -0.1) issues.push(`${label(p)} está dentro do chão.`);
  // Do robô para fora: quem encosta em algo preso também está preso.
  // Sem as vigas de fábrica, só o hub está preso: o resto depende do que a equipe montou
  const own = (p: PlacedPart) => p.extra === undefined && (bare ? p.slot !== 'hub' && p.kind !== 'wheel' && p.kind !== 'claw_motor' : p.slot === 'hub2' || p.slot === 'board' || p.slot === 'gyro');
  const first = fixed.filter((p) => (bare ? p.slot === 'hub' : !own(p))).map(body);
  /** Presas por vigas e pinos, uma na outra, até o hub. */
  const firm: Body[] = [...first, ...(bare ? [] : frame)];
  let waiting = [...fixed.filter(own), ...loose];
  /** O que só está encostado, como um contrapeso em cima do hub, não segura outra peça do robô. */
  const grow = (into: Body[], by: (p: PlacedPart, held: Body) => boolean) => {
    for (;;) {
      const joined = waiting.filter((p) => into.some((h) => by(p, h)));
      if (joined.length === 0) return;
      into.push(...joined.map(body));
      waiting = waiting.filter((p) => !joined.includes(p));
    }
  };
  grow(firm, (p, h) => (body(p).binds || (p.extra === undefined && h.binds)) && touches(body(p), h));
  const second = fixed.find((p) => p.slot === 'hub2');
  const hub2Held = second ? (waiting.includes(second) ? 0 : firm.filter((h) => h.binds && touches(body(second), h)).length) : null;
  const centrals = waiting.filter((p) => p.slot === 'hub2');
  waiting = waiting.filter((p) => !centrals.includes(p));
  grow(firm, (p, h) => (p.extra !== undefined || !bare || p.kind === 'module') && touches(body(p), h));
  for (const p of [...centrals, ...waiting]) issues.push(p.extra === undefined ? `Falta prender com vigas: ${label(p)}.` : `${label(p)} está solta: encoste-a no robô.`);
  const eye = parts.find((p) => p.kind === 'distance');
  const gaps = eye
    ? loose
        .filter((p) => [0, 1].every((k) => overlap1(p, eye, k) > 2) && p.at[2] < eye.at[2])
        .map((p) => Math.max(0, eye.at[2] - eye.size[2] / 2 - (p.at[2] + p.size[2] / 2)))
    : [];
  if (gaps.length > 0) issues.push('Há uma peça na frente do sensor de distância: ele vai medir ela.');
  return { issues, hub2Held, blockedMm: gaps.length > 0 ? Math.min(...gaps) : null };
}
const overlap1 = (a: PlacedPart, b: PlacedPart, k: number) => (a.size[k] + b.size[k]) / 2 - Math.abs(a.at[k] - b.at[k]);

export function layoutRobot(lego: Assembled): RobotLayout {
  const { hub, camera } = lego;
  const build = buildOf(lego);
  const { wheel, motor, toolMotor, trackMm, colorAheadMm, colorHeightMm, colorSideMm } = build;
  const fitted = new Set(devicesOf(lego));
  const bare = lego.build?.bare ?? false;
  const parts: PlacedPart[] = [];
  const put = (kind: PartKind, spec: PartSpec, at: PlacedPart['at'], extra: Partial<PlacedPart> = {}) =>
    parts.push({ kind, spec, at, size: spec.size, ...extra });
  const { moves = {}, extras = [] } = lego.build ?? {};
  /** Lugar da peça depois que a equipe a moveu, sem entrar no chão. */
  const moved = (slot: LegoSlot, at: PlacedPart['at'], height: number): PlacedPart['at'] => {
    const [x, y, z] = clampMove(slot, moves[slot] ?? [0, 0, 0], bare);
    return [at[0] + x, y < 0 ? Math.max(Math.min(at[1], height / 2 + 2), at[1] + y) : at[1] + y, at[2] + z];
  };
  const beams: FrameBeam[] = [];
  const beamStages: BuildStage[] = [];
  /** As vigas postas desde a última marca são desta etapa. */
  const stage = (name: BuildStage) => {
    while (beamStages.length < beams.length) beamStages.push(name);
  };
  /** Viga entre dois pontos; o tamanho vem da distância, em módulos de 8 mm. */
  const beam = (from: number, to: number, along: Axis, at: PlacedPart['at'], through: Axis, tone: FrameBeam['tone'] = 'frame') => {
    if (bare) return;
    const center: PlacedPart['at'] = [...at];
    center['xyz'.indexOf(along)] = (from + to) / 2;
    beams.push({ holes: Math.max(2, Math.round(Math.abs(to - from) / 8)), along, through, at: center, tone });
  };
  /** Coluna que desce de uma peça levantada até as vigas de baixo, sem sobrar vão. */
  const column = (x: number, top: number, z: number) => {
    const holes = Math.max(2, Math.ceil((top - frameY) / 8 - 0.01));
    if (!bare) beams.push({ holes, along: 'y', through: 'x', at: [x, top - holes * 4, z], tone: 'frame' });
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
  /** O que fica em cima do hub vai junto com ele. */
  const follow = ([x, y, z]: PlacedPart['at']): PlacedPart['at'] => [x + hubAt[0], y + hubAt[1] - hubY, z + hubAt[2] - hubZ];
  put('battery', set.battery, [hubAt[0], hubAt[1] - hubY + hubBottom + set.battery.size[1] / 2, hubAt[2]]);
  // Hub levantado: colunas embaixo dele
  if (hubAt[1] - hubY > 6) for (const s of [-1, 1]) column(hubAt[0] + s * 20, hubAt[1] - set.hub.size[1] / 2, hubAt[2]);
  stage('hub');
  const motorRear = lying ? motor.size[2] / 2 : motor.size[2] - motor.axleFromFront;
  const { color, distance, touch, gyro } = SENSORS[hub];
  const gyroBack = hubZ + set.hub.size[2] / 2 + 1 + (fitted.has('gyro') ? gyro!.size[2] + 1 : 0);
  // A segunda central vai em cima da primeira; com braço, atrás dela, para ele passar
  const behind = fitted.has('motor_tool') || fitted.has('motor_claw');
  // De módulo em módulo, para as vigas dos lados pegarem nos furos das duas
  const hub2Z = hubZ + Math.ceil((gyroBack + set.hub.size[2] / 2 - hubZ) / 8) * 8;
  const casterHome = Math.max(80, motorRear + 13, lego.second && behind ? hub2Z + 8 : 0);
  const casterZ = casterHome + clampMove('caster', moves.caster ?? [0, 0, 0], bare)[2];
  let topY = hubBottom + set.hub.size[1];
  if (lego.second) {
    const y = behind ? hubY : hubY + hubPitch(hub);
    const at = moved('hub2', follow([0, y, behind ? hub2Z : hubZ]), set.hub.size[1]);
    put('hub', set.hub, at, { slot: 'hub2' });
    put('battery', set.battery, [at[0], at[1] - (set.hub.size[1] - set.battery.size[1]) / 2, at[2]]);
    if (!behind) topY += hubPitch(hub);
    if (!bare) beams.push(...hubLinks(hub, hubAt, at));
    if (behind && at[1] - hubY > 6) for (const s of [-1, 1]) column(at[0] + s * 20, at[1] - set.hub.size[1] / 2, at[2]);
  }
  stage('hub2');
  put('caster', CASTER, [0, CASTER.size[1] / 2, casterZ], { slot: 'caster' });
  let frontSupportMm = needsFrontCaster([...fitted]) ? colorAheadMm - FRONT_CASTER_BACK_MM : 0;
  if (frontSupportMm > 0) put('caster', CASTER, [0, CASTER.size[1] / 2, -frontSupportMm]);
  for (const z of frontSupportMm > 0 ? [casterZ, -frontSupportMm] : [casterZ]) {
    if (frameY - CASTER.size[1] > 6) beam(CASTER.size[1], frameY + 4, 'y', [0, 0, z], 'x');
  }
  stage('support');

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
  stage('color');
  // Duas vigas ao longo e as atravessadas que seguram os sensores e a esfera
  const crossZ = 18 - colorAheadMm;
  for (const side of [-1, 1]) beam(crossZ - 4, casterZ + 4, 'z', [side * 20, frameY, 0], 'x');
  const span = Math.max(24, ...spots.map((x) => Math.abs(x) + 8));
  beam(-span, span, 'x', [0, frameY, crossZ], 'z', 'accent');
  beam(-24, 24, 'x', [0, frameY, casterZ], 'y', 'accent');
  stage('frame');
  // O mais baixo que uma peça da frente pode ficar: acima dos sensores de cor e da esfera
  let lowest = Math.max(CASTER.size[1] + 1, eyes.length > 0 ? colorHeightMm + down[1] + 1 : 0);
  let low = Math.max(hubBottom, lowest);
  const eyeCam = cameraSpec(camera);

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
    lowest = Math.max(lowest, 12 + touch!.size[1] + 1);
    low = Math.max(low, lowest);
  }

  if (fitted.has('distance')) {
    const half = distance!.size[1] / 2;
    const z = distance!.size[2] / 2 - distanceFrontMm;
    let y = low + half;
    // A câmera fica logo ali: o sensor desce para passar por baixo dela ou, se não couber, vai por cima
    if (camera && y + half > camera.heightMm - eyeCam.size[1] / 2 && y - half < camera.heightMm + eyeCam.size[1] / 2) {
      const under = camera.heightMm - eyeCam.size[1] / 2 - 1 - half;
      const over = camera.heightMm + eyeCam.size[1] / 2 + 1 + half;
      y = under - half >= lowest ? under : over;
    }
    const at = moved('distance', [0, y, z], distance!.size[1]);
    y = at[1];
    put('distance', distance!, at, { device: 'distance', slot: 'distance' });
    distanceFrontMm = distance!.size[2] / 2 - at[2];
    for (const s of [-1, 1]) beam(Math.min(frameY, y) - 4, Math.max(frameY - 4, y), 'y', [s * 20, 0, distance!.size[2] + 3 - distanceFrontMm], 'z');
  }
  stage('distance');
  const toolY = low + 1 + toolSize[1] / 2;
  const toolZ = -(hubFront + 1 + toolSize[2] / 2);
  const armPivot: RobotLayout['armPivot'] = [0, upright ? toolY + toolSize[1] / 2 - toolMotor.axleFromFront : toolY, toolZ];
  if (tool) put('tool', toolMotor, [0, toolY, toolZ], { device: 'motor_tool', size: toolSize });
  if (fitted.has('gyro')) {
    const at = moved('gyro', [0, hubBottom + gyro!.size[1] / 2, hubZ + set.hub.size[2] / 2 + 1 + gyro!.size[2] / 2], gyro!.size[1]);
    put('gyro', gyro!, at, { device: 'gyro', slot: 'gyro' });
    beam(Math.min(-24, at[0] - 8), Math.max(24, at[0] + 8), 'x', [0, frameY, at[2]], 'y');
    if (at[1] - gyro!.size[1] / 2 - hubBottom > 6) column(at[0], at[1] - gyro!.size[1] / 2, at[2]);
  }
  stage('gyro');
  // Na altura do motor do braço, a câmera vai para a frente dele
  const besideTool = tool && camera && Math.abs(camera.heightMm - toolY) < (eyeCam.size[1] + toolSize[1]) / 2;
  const cameraHome = besideTool ? Math.max(CAMERA_AHEAD_MM, Math.ceil(toolSize[2] / 2 - toolZ + eyeCam.size[2] / 2) + 1) : CAMERA_AHEAD_MM;
  const cameraAheadMm = cameraHome - clampMove('camera', moves.camera ?? [0, 0, 0], bare)[2];
  if (camera) {
    put('camera', eyeCam, [0, camera.heightMm, -cameraAheadMm], { slot: 'camera' });
    beam(frameY, Math.max(frameY + 16, camera.heightMm - 6), 'y', [0, 0, -56], 'z', 'dark');
  }

  stage('camera');
  const board: RobotLayout['board'] = {};
  if (fitted.has('board')) {
    const { model, modules } = lego.board ?? DEFAULT_BOARD;
    const { blocks, short: _, ...spec } = BOARDS[model];
    const placed = moved('board', follow([0, topY + spec.size[1] / 2, hubZ + 8]), spec.size[1]);
    put('board', modules.includes('tilt') ? { ...spec, grams: spec.grams + TILT_GRAMS } : spec, placed, { device: 'board', slot: 'board', blocks });
    // Atrás da placa, uma viga atravessada que desce pelos dois lados até os furos do hub
    const brace: PlacedPart['at'] = [placed[0], placed[1] - spec.size[1] / 2 + 4, placed[2] + spec.size[2] / 2 + 4];
    const under = parts.filter((p) => p.kind === 'hub').reduce((best, p) => (p.at[1] > best.at[1] + 1 ? p : best));
    const legX = set.hub.size[0] / 2 + 4;
    beam(Math.min(under.at[0] - legX, placed[0]) - 4, Math.max(under.at[0] + legX, placed[0]) + 4, 'x', brace, 'z', 'accent');
    for (const s of [-1, 1]) beam(Math.min(brace[1] - 4, under.at[1] + HUB_HOLES[hub].y - 4), brace[1] - 4, 'y', [under.at[0] + s * legX, 0, brace[2]], 'x', 'accent');
    for (const id of modules) {
      if (id === 'tilt') continue;
      const { blocks: drawn, ...module } = MODULE_PARTS[id];
      const side = id === 'tof_left' ? -1 : id === 'tof_right' ? 1 : 0;
      const home: PlacedPart['at'] = side === 0 ? [0, 8, -(colorAheadMm + 22)] : [side * (set.hub.size[0] / 2 + (lego.second ? 11 : 3)), hubY, Math.min(radius + 14, hubZ + set.hub.size[2] / 2 - 13)];
      const at = moved(id, side === 0 ? home : follow(home), module.size[1]);
      put('module', module, at, { slot: id, blocks: drawn });
      board[id] = { aheadMm: -at[2], sideMm: at[0], heightMm: at[1] };
      if (side === 0) for (const s of [-1, 1]) {
        beam(10, frameY + 4, 'y', [s * 32, 0, at[2]], 'z');
        beam(at[2], crossZ, 'z', [s * 32, frameY, 0], 'x');
      }
    }
  }

  stage('board');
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

  stage('arm');

  // O peso da estrutura é a soma do que está montado, com os pinos, os eixos das rodas e, no EV3, os cabos
  const beamWeights = beams.map((b) => beamsGrams([b.holes]));
  const beamSum = beamWeights.reduce((a, b) => a + b, 0);
  const cables = hub === 'ev3' ? parts.filter((p) => p.device).map((p) => cableGrams(90 + 1.3 * Math.hypot(p.at[0], p.at[1] - hubY, p.at[2] - hubZ))) : [];
  const beamMean = (axis: 0 | 1 | 2) => (beamSum > 0 ? beams.reduce((m, b, i) => m + b.at[axis] * beamWeights[i], 0) / beamSum : [0, radius, 0][axis]);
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
  const { issues, blockedMm, hub2Held } = inspect(parts, beams, lego);
  if ((bare || extras.length + Object.keys(moves).length > 0) && (comZ > casterZ || -comZ > frontSupportMm)) {
    issues.push(`O centro de massa passou do apoio: o robô tomba para ${comZ > 0 ? 'trás' : 'a frente'}.`);
  }
  return {
    eyes: seen,
    board,
    cameraAheadMm,
    blockedMm,
    issues,
    hub2Held,
    build,
    parts,
    beams,
    beamStages,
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
