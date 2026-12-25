import type { LegoDevice, LegoPort, LegoSection } from '@lacor/schema';
import { decodeTrack, LINE_TRACK_TEMPLATES, type RobotArenaConfig, type TrackRef } from '@lacor/physics-arena';
import { buildOf, layoutRobot, type Assembled, type LegoHub } from './parts.js';

export type { LegoHub } from './parts.js';
export type LegoCamera = NonNullable<LegoSection['camera']>;

export const HUBS: Record<LegoHub, { name: string; ports: LegoPort[]; motorPorts: LegoPort[] }> = {
  spike: {
    name: 'SPIKE',
    ports: ['A', 'B', 'C', 'D', 'E', 'F'],
    motorPorts: ['A', 'B', 'C', 'D', 'E', 'F'],
  },
  ev3: {
    name: 'EV3',
    ports: ['A', 'B', 'C', 'D', 'S1', 'S2', 'S3', 'S4'],
    motorPorts: ['A', 'B', 'C', 'D'],
  },
};

export const DEVICES: Record<LegoDevice, string> = {
  motor_left: 'Motor esquerdo',
  motor_right: 'Motor direito',
  motor_tool: 'Motor do braço',
  color_center: 'Cor, no centro',
  color_left: 'Cor, à esquerda',
  color_right: 'Cor, à direita',
  distance: 'Distância',
  touch: 'Toque',
  gyro: 'Giroscópio',
};

export const DEFAULT_CAMERA: LegoCamera = { heightMm: 110, tiltDeg: 55, fovDeg: 60, threshold: 45 };

const isMotor = (device: LegoDevice) => device.startsWith('motor');

/** O que cabe em uma porta. O SPIKE já tem giroscópio no hub. */
export function devicesFor(hub: LegoHub, port: LegoPort): LegoDevice[] {
  const motorPort = HUBS[hub].motorPorts.includes(port);
  return (Object.keys(DEVICES) as LegoDevice[]).filter((d) => {
    if (d === 'gyro') return hub === 'ev3' && !motorPort;
    if (isMotor(d)) return motorPort;
    return hub === 'spike' || !motorPort;
  });
}

const DEFAULT_PORTS: Record<LegoHub, LegoSection['ports']> = {
  spike: { A: 'motor_left', B: 'motor_right', C: 'color_center', D: 'distance' },
  ev3: { B: 'motor_left', C: 'motor_right', S3: 'color_center', S4: 'distance', S2: 'gyro' },
};

export const defaultLego = (hub: LegoHub = 'spike'): LegoSection => ({
  hub,
  ports: { ...DEFAULT_PORTS[hub] },
  camera: null,
  track: 'chicane_s',
  mode: 'python',
  code: PROGRAMS.line.code({ hub, ports: DEFAULT_PORTS[hub] }),
});

/** Tira do arquivo o que não cabe no hub, como um motor em porta de sensor. */
export function sanitizeLego(lego: LegoSection): LegoSection {
  const ports: LegoSection['ports'] = {};
  const used = new Set<LegoDevice>();
  for (const port of HUBS[lego.hub].ports) {
    const device = lego.ports[port];
    if (!device || used.has(device) || !devicesFor(lego.hub, port).includes(device)) continue;
    used.add(device);
    ports[port] = device;
  }
  return { ...lego, ports, track: trackOf(lego.track) ? lego.track : 'chicane_s' };
}

export const trackOf = (track: string): TrackRef | null =>
  Object.hasOwn(LINE_TRACK_TEMPLATES, track) ? (track as keyof typeof LINE_TRACK_TEMPLATES) : decodeTrack(track);

/** 1 kgf·cm em N·cm. */
const NCM_PER_KGCM = 9.80665;

export function arenaConfigOf(lego: Assembled & Pick<LegoSection, 'track'>): Partial<RobotArenaConfig> {
  const ref = trackOf(lego.track) ?? 'chicane_s';
  const { name } = HUBS[lego.hub];
  const { build, grams, sizeMm, comMm, frontMm, parts } = layoutRobot(lego);
  const { motor, wheel, trackMm } = build;
  return {
    scenario: 'line_follower',
    controlMode: 'firmware',
    batteryId: 'lipo_2s',
    chassisMaterial: 'aluminum_6061',
    chassisThicknessMm: 8,
    ambientLightNoisePct: 4,
    ...(typeof ref === 'string' ? { lineTrackTemplate: ref } : { lineTrackTemplate: 'custom', customTrack: ref }),
    driveTrain: {
      trackWidthMm: trackMm,
      motor: {
        name: `${motor.name} ${name}`,
        shortName: name,
        nominalVoltageV: motor.volts,
        freeRpm: motor.freeRpm,
        stallTorqueKgCm: motor.stallNcm / NCM_PER_KGCM,
        stallCurrentA: motor.stallA,
        noLoadCurrentA: motor.freeA,
        massGrams: motor.grams,
        wheelRadiusMm: wheel.diameter / 2,
      },
    },
    compiledAssembly: {
      assemblyId: `lego-${lego.hub}`,
      assemblyName: name,
      partCount: parts.length,
      totalMassGrams: grams,
      comOffsetMm: comMm,
      // O casco da física é centrado no eixo: o comprimento põe a batida na frente de verdade
      bboxSizeMm: [sizeMm[0], HULL_HEIGHT_MM, 2 * frontMm - 16],
      recommendedScenario: 'line_follower',
      wheelType: 'slick',
      wheelRadiusMm: wheel.diameter / 2,
      trackWidthMm: trackMm,
      batteryId: 'lipo_2s',
      motorId: 'tt_140rpm',
      hasIrBar: false,
      hasUltrasonic: false,
      hasSumoBlade: false,
      hasPropellers: false,
      totalThrustGrams: 0,
      twr: null,
      cadPresetId: null,
      chassisColorHex: null,
      warnings: [],
    },
  };
}
/** Altura fixa do casco: dela sai a altura do centro do robô parado, usada no desenho. */
const HULL_HEIGHT_MM = 80;

type Wiring = Pick<LegoSection, 'hub' | 'ports' | 'build'>;
export const portOf = ({ ports }: Pick<Wiring, 'ports'>, device: LegoDevice): LegoPort | undefined =>
  (Object.keys(ports) as LegoPort[]).find((p) => ports[p] === device);

/** Começo do programa: importa e cria cada peça ligada, com as portas certas. */
export function setupCode(wiring: Wiring, camera = false): string {
  const { hub } = wiring;
  const has = (d: LegoDevice) => portOf(wiring, d);
  const color = (['color_center', 'color_left', 'color_right'] as const).filter(has);
  const ev3 = hub === 'ev3';
  const devices = [
    (has('motor_left') || has('motor_right') || has('motor_tool')) && 'Motor',
    color.length > 0 && 'ColorSensor',
    has('distance') && 'UltrasonicSensor',
    has('touch') && (ev3 ? 'TouchSensor' : 'ForceSensor'),
    has('gyro') && 'GyroSensor',
  ].filter(Boolean);
  const base = has('motor_left') && has('motor_right');
  const { wheel, trackMm } = buildOf(wiring);
  const names = { color_center: 'cor', color_left: 'cor_esq', color_right: 'cor_dir' };
  return [
    `from pybricks.hubs import ${ev3 ? 'EV3Brick' : 'PrimeHub'}`,
    devices.length > 0 && `from pybricks.${ev3 ? 'ev3devices' : 'pupdevices'} import ${devices.join(', ')}`,
    'from pybricks.parameters import Port, Direction, Color, Stop',
    base && 'from pybricks.robotics import DriveBase',
    'from pybricks.tools import wait, StopWatch',
    camera && 'from lacor.vision import Camera',
    '',
    `hub = ${ev3 ? 'EV3Brick' : 'PrimeHub'}()`,
    // No SPIKE o motor esquerdo fica espelhado
    has('motor_left') && `esquerdo = Motor(Port.${has('motor_left')}${ev3 ? '' : ', Direction.COUNTERCLOCKWISE'})`,
    has('motor_right') && `direito = Motor(Port.${has('motor_right')})`,
    base && `robo = DriveBase(esquerdo, direito, wheel_diameter=${wheel.diameter}, axle_track=${trackMm})`,
    has('motor_tool') && `braco = Motor(Port.${has('motor_tool')})`,
    ...color.map((c) => `${names[c]} = ColorSensor(Port.${has(c)})`),
    has('distance') && `distancia = UltrasonicSensor(Port.${has('distance')})`,
    has('touch') && `toque = ${ev3 ? 'TouchSensor' : 'ForceSensor'}(Port.${has('touch')})`,
    has('gyro') && `giro = GyroSensor(Port.${has('gyro')})`,
    camera && 'camera = Camera()',
  ]
    .filter((line) => line !== false && line !== undefined && line !== null)
    .join('\n');
}

export interface LegoProgram {
  name: string;
  /** Peças que o programa usa. */
  needs: LegoDevice[];
  camera?: boolean;
  code: (wiring: Wiring) => string;
}

export const PROGRAMS = {
  square: {
    name: 'Andar em quadrado',
    needs: ['motor_left', 'motor_right'],
    code: (w) => `${setupCode(w)}

# Anda 200 mm e vira 90 graus, quatro vezes
for lado in range(4):
    robo.straight(200)
    robo.turn(90)
    print("Lado", lado + 1, "pronto")
`,
  },
  line: {
    name: 'Seguir linha com um sensor',
    needs: ['motor_left', 'motor_right', 'color_center'],
    code: (w) => `${setupCode(w)}

# O sensor segue a borda da linha: metade no preto, metade no branco.
ALVO = 50        # luz refletida na borda
GANHO = 2.2      # quanto vira para cada ponto de erro
VELOCIDADE = 110 # mm por segundo

while True:
    erro = cor.reflection() - ALVO
    curva = -GANHO * erro
    robo.drive(VELOCIDADE, curva)
    wait(10)
`,
  },
  line2: {
    name: 'Seguir linha com dois sensores',
    needs: ['motor_left', 'motor_right', 'color_left', 'color_right'],
    code: (w) => `${setupCode(w)}

# Um sensor de cada lado: quem escurece mostra para onde virar.
GANHO = 1.6

while True:
    erro = cor_dir.reflection() - cor_esq.reflection()
    robo.drive(110, -GANHO * erro)
    wait(10)
`,
  },
  camera: {
    name: 'Seguir linha com a câmera',
    needs: ['motor_left', 'motor_right'],
    camera: true,
    code: (w) => `${setupCode(w, true)}

# A câmera vê a linha antes de o robô chegar nela.
# line() diz onde a linha está: -100 é a esquerda, 100 é a direita.
ultima = 0

while True:
    linha = camera.line()
    if linha is None:
        # Perdeu a linha: gira para o lado em que ela sumiu
        robo.drive(40, 90 if ultima > 0 else -90)
    else:
        ultima = linha
        robo.drive(150 - abs(linha), linha * 1.6)
    wait(20)
`,
  },
  green: {
    name: 'Achar a marca verde com a câmera',
    needs: ['motor_left', 'motor_right'],
    camera: true,
    code: (w) => `${setupCode(w, true)}

# Segue a linha e, ao ver verde, vira para o lado da marca.
ultima = 0

while True:
    verde = camera.blob(Color.GREEN)
    if verde is not None and verde[1] > 45:
        lado = 1 if verde[0] > 0 else -1
        print("Marca verde à", "direita" if lado > 0 else "esquerda")
        robo.straight(95)
        robo.turn(80 * lado)
        ultima = 60 * lado
        continue
    linha = camera.line()
    if linha is None:
        robo.drive(60, 80 if ultima > 0 else -80)
    else:
        ultima = linha
        robo.drive(110 - abs(linha) * 0.6, linha * 1.4)
    wait(20)
`,
  },
  arm: {
    name: 'Baixar e levantar o braço',
    needs: ['motor_left', 'motor_right', 'motor_tool'],
    code: (w) => `${setupCode(w)}

# Baixa até encostar, puxa para trás e levanta de novo.
robo.straight(100)
graus = braco.run_until_stalled(200, duty_limit=40)
print("O braço desceu", graus, "graus")
robo.straight(-100)
braco.run_target(300, 0)
`,
  },
} satisfies Record<string, LegoProgram>;
export type ProgramId = keyof typeof PROGRAMS;

type Built = Pick<LegoSection, 'hub' | 'ports' | 'camera' | 'code' | 'build'>;
/** O que vem depois da preparação das peças; null quando a pessoa mudou esse começo. */
function afterSetup(lego: Built): string | null {
  const setup = [true, false].map((camera) => setupCode(lego, camera)).find((text) => lego.code.startsWith(`${text}\n`));
  return setup === undefined ? null : lego.code.slice(setup.length);
}

/** Troca só o começo do programa quando as peças mudam. O que a pessoa escreveu fica como está. */
export function rewire<T extends Built>(before: T, after: T): T {
  const rest = afterSetup(before);
  return rest === null ? after : { ...after, code: setupCode(after, after.camera !== null || /\bcamera\b/.test(rest)) + rest };
}

/** Ainda não há programa da pessoa: só a preparação, comentários ou o exemplo inicial. */
export const isUntouched = (lego: Built): boolean =>
  lego.code === PROGRAMS.line.code(lego) || (afterSetup(lego)?.split('\n').every((l) => !l.trim() || l.trim().startsWith('#')) ?? false);

/** Blocos com um programa vazio, para quem começa do zero. */
export const EMPTY_BLOCKS = JSON.stringify({
  blocks: { languageVersion: 0, blocks: [{ type: 'lego_start', x: 16, y: 14 }] },
});
