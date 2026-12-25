import type { LegoBuild, LegoDevice, LegoSection } from '@lacor/schema';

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

export const HUB_PARTS: Record<LegoHub, { hub: PartSpec; battery: PartSpec; structure: PartSpec }> = {
  spike: {
    hub: { name: 'Hub SPIKE', size: [56, 32, 88], grams: 63 },
    battery: { name: 'Bateria', size: [53.9, 21.5, 73.8], grams: 86.7 },
    structure: { name: 'Vigas, pinos e eixos', size: [48, 8, 150], grams: 45, estimated: true },
  },
  ev3: {
    hub: { name: 'Bloco EV3', size: [72, 50.8, 111.2], grams: 180 },
    battery: { name: 'Bateria', size: [68.8, 29, 88.8], grams: 131.3 },
    structure: { name: 'Vigas, pinos, eixos e cabos', size: [48, 8, 170], grams: 85, estimated: true },
  },
};
export const CASTER: PartSpec = { name: 'Esfera de apoio', size: [24, 26, 24], grams: 27.8 };
export const CAMERA_PART: PartSpec = { name: 'Câmera', size: [26, 20, 12], grams: 40, estimated: true };
/** Braço de vigas. O comprimento cresce com a altura do motor, para sempre alcançar o chão à frente. */
const armPart = (pivotY: number): PartSpec => {
  const reach = Math.ceil((pivotY * 1.25) / 8) * 8;
  return { name: 'Braço frontal', size: [96, 8, reach], grams: Math.round(reach * 0.17), estimated: true };
};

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

/** Altura em que o sensor de cor lê melhor. A do SPIKE é da ficha; a do EV3 é estimada. */
export const BEST_COLOR_HEIGHT: Record<LegoHub, number> = { spike: 16, ev3: 10 };

/** O robô montado, com cada ajuste preenchido e dentro do que as peças permitem. */
export interface RobotBuild {
  wheelId: WheelId;
  wheel: WheelSpec;
  motorSize: MotorSize;
  motor: MotorSpec;
  toolMotor: MotorSpec;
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

export function buildOf({ hub, ports, build = {} }: Assembled): RobotBuild {
  const wheels = WHEELS[hub];
  const wheelId = build.wheel && wheels[build.wheel] ? build.wheel : 'w56';
  const wheel = wheels[wheelId]!;
  const motorSize = build.motor ?? (hub === 'spike' ? 'medium' : 'large');
  const motor = MOTORS[hub][motorSize];
  // Os dois motores ficam de costas um para o outro, entre as rodas
  const minTrackMm = Math.ceil(2 * motor.size[0] + wheel.width);
  const minAheadMm = Math.max(48, Math.ceil(wheel.diameter / 2 + 13));
  const fitted = Object.values(ports);
  const minSideMm = fitted.includes('color_center') ? 25 : 13;
  return {
    wheelId,
    wheel,
    motorSize,
    motor,
    toolMotor: MOTORS[hub][hub === 'spike' ? 'large' : 'medium'],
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

export type PartKind = 'hub' | 'battery' | 'structure' | 'wheel' | 'motor' | 'tool' | 'arm' | 'caster' | 'camera' | SensorKind;
/** Peça no lugar: at é o centro da caixa. Chão em y = 0, eixo das rodas em z = 0, frente para -Z. */
export interface PlacedPart {
  kind: PartKind;
  device?: LegoDevice;
  side?: -1 | 1;
  spec: PartSpec;
  at: [number, number, number];
  size: [number, number, number];
}

export interface RobotLayout {
  build: RobotBuild;
  parts: PlacedPart[];
  /** Altura das vigas que seguram tudo. */
  frameY: number;
  /** Eixo em que o braço gira. */
  armPivot: [number, number, number];
  /** Até onde o braço desce antes de encostar no chão. */
  armLimitDeg: number;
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

export function layoutRobot(lego: Assembled): RobotLayout {
  const { hub, ports, camera } = lego;
  const build = buildOf(lego);
  const { wheel, motor, toolMotor, trackMm, colorAheadMm, colorHeightMm, colorSideMm } = build;
  const fitted = new Set(Object.values(ports));
  const parts: PlacedPart[] = [];
  const put = (kind: PartKind, spec: PartSpec, at: PlacedPart['at'], extra: Partial<PlacedPart> = {}) =>
    parts.push({ kind, spec, at, size: spec.size, ...extra });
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
  put('hub', set.hub, [0, hubY, hubZ]);
  put('battery', set.battery, [0, hubBottom + set.battery.size[1] / 2, hubZ]);
  const motorRear = lying ? motor.size[2] / 2 : motor.size[2] - motor.axleFromFront;
  const casterZ = Math.max(80, motorRear + 13);
  put('caster', CASTER, [0, CASTER.size[1] / 2, casterZ]);
  put('structure', set.structure, [0, frameY, (casterZ - colorAheadMm) / 2]);

  const { color, distance, touch, gyro } = SENSORS[hub];
  const eyes = ([['color_center', 0], ['color_left', -colorSideMm], ['color_right', colorSideMm]] as const).filter(([d]) => fitted.has(d));
  // De pé, com o olho para o chão
  const down: PlacedPart['size'] = [color!.size[0], color!.size[2], color!.size[1]];
  for (const [device, x] of eyes) put('color', color!, [x, colorHeightMm + down[1] / 2, -colorAheadMm], { device, size: down });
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
    const spots = [0, -(gap + 1), gap + 1, -(colorSideMm + gap + 1)];
    const x = spots.find((s) => eyes.every(([, e]) => Math.abs(e - s) >= gap))!;
    const y = 12 + touch!.size[1] / 2;
    touchFrontMm = Math.max(touchFrontMm, radius + touch!.size[2] + 1);
    put('touch', touch!, [x, y, touch!.size[2] / 2 - touchFrontMm], { device: 'touch' });
    low = Math.max(low, 12 + touch!.size[1] + 1);
  }

  if (fitted.has('distance')) {
    put('distance', distance!, [0, low + distance!.size[1] / 2, distance!.size[2] / 2 - distanceFrontMm], { device: 'distance' });
  }
  const toolY = low + 1 + toolSize[1] / 2;
  const toolZ = -(hubFront + 1 + toolSize[2] / 2);
  const armPivot: RobotLayout['armPivot'] = [0, upright ? toolY + toolSize[1] / 2 - toolMotor.axleFromFront : toolY, toolZ];
  const arm = armPart(armPivot[1]);
  if (tool) {
    put('tool', toolMotor, [0, toolY, toolZ], { device: 'motor_tool', size: toolSize });
    // Medido com o braço levantado, como na largada
    put('arm', arm, [0, armPivot[1] + arm.size[2] / 2, toolZ], { size: [arm.size[0], arm.size[2], arm.size[1]] });
  }
  if (fitted.has('gyro')) {
    put('gyro', gyro!, [0, hubBottom + gyro!.size[1] / 2, hubZ + set.hub.size[2] / 2 + 1 + gyro!.size[2] / 2], { device: 'gyro' });
  }
  if (camera) put('camera', CAMERA_PART, [0, camera.heightMm, -76]);

  const sum = parts.reduce((g, p) => g + p.spec.grams, 0);
  const range = (axis: 0 | 1 | 2) => [
    Math.min(...parts.map((p) => p.at[axis] - p.size[axis] / 2)),
    Math.max(...parts.map((p) => p.at[axis] + p.size[axis] / 2)),
  ];
  const [x, y, z] = [range(0), range(1), range(2)];
  const mean = (axis: 0 | 1 | 2) => parts.reduce((m, p) => m + p.spec.grams * p.at[axis], 0) / sum;
  return {
    build,
    parts,
    frameY,
    armPivot,
    armLimitDeg: Math.round(90 + (Math.asin((armPivot[1] - 4) / arm.size[2]) * 180) / Math.PI),
    distanceFrontMm,
    touchFrontMm,
    frontMm: -z[0],
    grams: build.weighedGrams ?? sum,
    estimatedGrams: sum,
    sizeMm: [x[1] - x[0], y[1], z[1] - z[0]],
    comMm: [mean(0), mean(1), mean(2)],
  };
}
