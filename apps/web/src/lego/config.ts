import type { LegoBoardModule, LegoDevice, LegoPort, LegoSection } from '@lacor/schema';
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
  motor_claw: 'Motor da garra',
  color_center: 'Cor, no centro',
  color_left: 'Cor, à esquerda',
  color_right: 'Cor, à direita',
  distance: 'Distância',
  touch: 'Toque',
  gyro: 'Giroscópio',
  board: 'Placa de eletrônica',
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
  const used = new Set<LegoDevice>();
  const fit = (from: LegoSection['ports']) => {
    const ports: LegoSection['ports'] = {};
    for (const port of HUBS[lego.hub].ports) {
      const device = from[port];
      if (!device || used.has(device) || !devicesFor(lego.hub, port).includes(device)) continue;
      used.add(device);
      ports[port] = device;
    }
    return ports;
  };
  const ports = fit(lego.ports);
  return { ...lego, ports, ...(lego.second && { second: { ...lego.second, ports: fit(lego.second.ports) } }), track: trackOf(lego.track) ? lego.track : 'chicane_s' };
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

type Wiring = Pick<LegoSection, 'hub' | 'ports' | 'build' | 'second' | 'board'>;
/** Qual das centrais: a primeira leva o hub de sempre; a segunda é opcional. */
export type Brain = 1 | 2;
export const portOf = ({ ports }: Pick<Wiring, 'ports'>, device: LegoDevice): LegoPort | undefined =>
  (Object.keys(ports) as LegoPort[]).find((p) => ports[p] === device);

/** Começo do programa: importa e cria cada peça ligada, com as portas certas. */
export function setupCode(robot: Wiring, camera = false, brain: Brain = 1): string {
  const wiring = brain === 1 ? robot : { ...robot, ports: robot.second?.ports ?? {} };
  const { hub } = wiring;
  // Com duas centrais, cada uma fala em um canal e escuta o da outra
  const radio = robot.second ? `broadcast_channel=${brain}, observe_channels=[${3 - brain}]` : '';
  const has = (d: LegoDevice) => portOf(wiring, d);
  const color = (['color_center', 'color_left', 'color_right'] as const).filter(has);
  const ev3 = hub === 'ev3';
  const devices = [
    (has('motor_left') || has('motor_right') || has('motor_tool') || has('motor_claw')) && 'Motor',
    color.length > 0 && 'ColorSensor',
    has('distance') && 'UltrasonicSensor',
    has('touch') && (ev3 ? 'TouchSensor' : 'ForceSensor'),
    has('gyro') && 'GyroSensor',
  ].filter(Boolean);
  const base = has('motor_left') && has('motor_right');
  const { wheel, trackMm } = buildOf(robot);
  const names = { color_center: 'cor', color_left: 'cor_esq', color_right: 'cor_dir' };
  return [
    `from pybricks.hubs import ${ev3 ? 'EV3Brick' : 'PrimeHub'}`,
    devices.length > 0 && `from pybricks.${ev3 ? 'ev3devices' : 'pupdevices'} import ${devices.join(', ')}`,
    'from pybricks.parameters import Port, Direction, Color, Stop',
    base && 'from pybricks.robotics import DriveBase',
    'from pybricks.tools import wait, StopWatch',
    camera && 'from lacor.vision import Camera',
    has('board') && 'from lacor.board import Board',
    '',
    `hub = ${ev3 ? 'EV3Brick' : 'PrimeHub'}(${radio})`,
    // No SPIKE o motor esquerdo fica espelhado
    has('motor_left') && `esquerdo = Motor(Port.${has('motor_left')}${ev3 ? '' : ', Direction.COUNTERCLOCKWISE'})`,
    has('motor_right') && `direito = Motor(Port.${has('motor_right')})`,
    base && `robo = DriveBase(esquerdo, direito, wheel_diameter=${wheel.diameter}, axle_track=${trackMm})`,
    has('motor_tool') && `braco = Motor(Port.${has('motor_tool')})`,
    has('motor_claw') && `garra = Motor(Port.${has('motor_claw')})`,
    ...color.map((c) => `${names[c]} = ColorSensor(Port.${has(c)})`),
    has('distance') && `distancia = UltrasonicSensor(Port.${has('distance')})`,
    has('touch') && `toque = ${ev3 ? 'TouchSensor' : 'ForceSensor'}(Port.${has('touch')})`,
    has('gyro') && `giro = GyroSensor(Port.${has('gyro')})`,
    camera && 'camera = Camera()',
    has('board') && `placa = Board(Port.${has('board')})`,
  ]
    .filter((line) => line !== false && line !== undefined && line !== null)
    .join('\n');
}

export interface LegoProgram {
  name: string;
  /** Peças que o programa usa. */
  needs: LegoDevice[];
  camera?: boolean;
  /** Ajustes da câmera que o programa precisa. */
  view?: Partial<LegoCamera>;
  /** O que a placa de eletrônica precisa ler. */
  modules?: LegoBoardModule[];
  /** Programa e peças da segunda central. */
  second?: { needs: LegoDevice[]; code: (wiring: Wiring) => string };
  /** Pista em que o programa faz sentido. */
  track?: string;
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
  board: {
    name: 'Seguir linha com a barra de 8 sensores',
    needs: ['motor_left', 'motor_right', 'board'],
    modules: ['line8'],
    code: (w) => `${setupCode(w)}

# A placa lê 8 sensores de uma vez e diz onde a linha está:
# -100 é a ponta esquerda da barra, 100 é a direita. Sem linha, dá None.
ultima = 0

while True:
    linha = placa.position()
    if linha is None:
        # Saiu da linha: gira para o lado em que ela sumiu
        robo.drive(50, 110 if ultima > 0 else -110)
    else:
        robo.drive(190 - abs(linha) * 1.2, linha * 2 + (linha - ultima) * 3)
        ultima = linha
    wait(10)
`,
  },
  twoHubs: {
    name: 'Duas centrais: uma dirige, a outra mexe o braço',
    needs: ['motor_left', 'motor_right'],
    second: {
      needs: ['motor_tool'],
      code: (w) => `${setupCode(w, false, 2)}

# Esta central só cuida do braço. Ela espera o aviso da primeira.
while True:
    aviso = hub.ble.observe(1)
    if aviso == "baixar":
        braco.run_until_stalled(200, duty_limit=40)
        hub.ble.broadcast("pronto")
    elif aviso == "levantar":
        braco.run_target(300, 0)
        hub.ble.broadcast("em cima")
    wait(20)
`,
    },
    code: (w) => `${setupCode(w)}

# Esta central dirige e manda avisos para a outra pelo rádio.
robo.straight(150)
hub.ble.broadcast("baixar")
while hub.ble.observe(2) != "pronto":
    wait(20)
print("O braço está embaixo")
robo.straight(-100)
hub.ble.broadcast("levantar")
while hub.ble.observe(2) != "em cima":
    wait(20)
print("O braço está em cima")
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
  grab: {
    name: 'Fechar e abrir a garra',
    needs: ['motor_left', 'motor_right', 'motor_tool', 'motor_claw'],
    code: (w) => `${setupCode(w)}

# Baixa o braço, fecha a garra, levanta e solta.
braco.run_until_stalled(200, duty_limit=40)
graus = garra.run_until_stalled(200, then=Stop.HOLD, duty_limit=50)
# Fechada sem nada, a garra gira 80 graus. Menos que isso, há algo entre os dedos
print("Pegou algo" if graus < 75 else "Garra vazia", graus)
braco.run_target(200, 0)
wait(500)
garra.run_target(200, 0)
`,
  },
  rescue: {
    name: 'Resgatar as vítimas',
    needs: ['motor_left', 'motor_right', 'motor_tool', 'motor_claw', 'color_center', 'distance'],
    camera: true,
    view: { tiltDeg: 30, fovDeg: 60, heightMm: 110 },
    track: 'obr_resgate',
    code: (w) => `${setupCode(w, true)}

# 1. Segue a borda da linha até a fita prateada, que reflete mais que o branco.
luz = cor.reflection()
while luz < 99:
    robo.drive(90, -2.2 * (luz - 50))
    wait(10)
    luz = cor.reflection()
print("Fita prateada: entrei na sala")
entrada = robo.angle()
robo.straight(200)


def procurar_bola():
    # Gira no lugar; se não viu nada, anda um pouco e olha de novo
    for volta in range(6):
        for passo in range(18):
            if camera.ball() is not None:
                return True
            robo.turn(20)
        if distancia.distance() > 350:
            robo.straight(220)
        else:
            robo.turn(130)
    return False


def chegar_na_bola():
    # x diz o lado, y diz o quanto está perto (100 é embaixo da imagem)
    while True:
        bola = camera.ball()
        if bola is None:
            return None
        if bola[1] > 68 and abs(bola[0]) < 12:
            robo.brake()
            return bola[3]
        robo.drive(-40 if bola[1] > 76 else 20 if bola[1] > 60 else 100, bola[0] * 0.9)
        wait(20)


def pegar():
    robo.straight(AVANCO)
    braco.run_until_stalled(200, duty_limit=40)
    graus = garra.run_until_stalled(200, then=Stop.HOLD, duty_limit=50)
    braco.run_target(200, 0)
    return graus < 75


def entregar(area):
    # Gira até a área ficar de frente. De muito longe ela não aparece: anda e olha de novo
    passos = 0
    mancha = camera.blob(area)
    while mancha is None or abs(mancha[0]) > 15:
        robo.turn(15 if mancha is None else mancha[0] * 0.25)
        passos += 1
        if mancha is None and passos % 24 == 0:
            # Aponta para o meio da sala, à direita de quem entra, para não sair pela porta
            robo.turn((entrada + 40 - robo.angle() + 180) % 360 - 180)
            if distancia.distance() > 250:
                robo.straight(200)
        mancha = camera.blob(area)
    while distancia.distance() > 175:
        mancha = camera.blob(area)
        giro = mancha[0] * 0.9 if mancha is not None else 0
        # Outra vítima no caminho: contorna, para não empurrá-la
        bola = camera.ball()
        if bola is not None and bola[1] > 40 and abs(bola[0]) < 60:
            giro = -50 if bola[0] > 0 else 50
        robo.drive(110, giro)
        wait(20)
    robo.brake()
    braco.run_until_stalled(200, duty_limit=40)
    garra.run_target(200, 0)
    robo.straight(-140)
    braco.run_target(300, 0)
    robo.turn(150)


# 2. Uma vítima por vez: a prateada vai para o verde, a escura para o vermelho.
AVANCO = 10
salvas = 0
while salvas < 3:
    if not procurar_bola():
        break
    tipo = chegar_na_bola()
    if tipo is None:
        continue
    if pegar():
        entregar(Color.GREEN if tipo == Color.GRAY else Color.RED)
        salvas += 1
        print("Vítimas entregues:", salvas)
    else:
        # Errou: abre e recua por tempo, para não travar se houver parede atrás
        garra.run_target(200, 0)
        robo.drive(-120, 0)
        wait(900)
        robo.brake()
robo.stop()
hub.speaker.beep()
`,
  },
} satisfies Record<string, LegoProgram>;
export type ProgramId = keyof typeof PROGRAMS;

type Built = Pick<LegoSection, 'hub' | 'ports' | 'camera' | 'code' | 'build' | 'second' | 'board'>;
/** O que vem depois da preparação das peças; null quando a pessoa mudou esse começo. */
function afterSetup(lego: Built, brain: Brain = 1): string | null {
  const code = brain === 1 ? lego.code : (lego.second?.code ?? '');
  const setup = [true, false].map((camera) => setupCode(lego, camera, brain)).find((text) => code.startsWith(`${text}\n`));
  return setup === undefined ? null : code.slice(setup.length);
}

/** Troca só o começo do programa quando as peças mudam. O que a pessoa escreveu fica como está. */
export function rewire<T extends Built>(before: T, after: T): T {
  const rest = afterSetup(before);
  const next = rest === null ? after : { ...after, code: setupCode(after, after.camera !== null || /\bcamera\b/.test(rest)) + rest };
  const other = before.second && next.second ? afterSetup(before, 2) : null;
  return other === null ? next : { ...next, second: { ...next.second!, code: setupCode(after, /\bcamera\b/.test(other), 2) + other } };
}

const SECOND_NOTES = `

# Programa da segunda central: roda ao mesmo tempo que o da primeira.
# Mande um aviso com hub.ble.broadcast("texto ou número").
# Leia o aviso da outra com hub.ble.observe(1). Sem aviso, dá None.
while True:
    aviso = hub.ble.observe(1)
    hub.display.text("2")
    wait(50)
`;
/** O programa da segunda central ainda é o que veio pronto. */
export const isStock = (lego: LegoSection): boolean => [SECOND_NOTES, SECOND_NOTES.replace('hub.display.text', 'hub.screen.print')].includes(afterSetup(lego, 2) ?? '');
/** Liga a segunda central, ainda sem nada nas portas. */
export function withSecond(lego: LegoSection): LegoSection {
  const added = { ...lego, second: { ports: {}, code: '' } };
  const notes = lego.hub === 'ev3' ? SECOND_NOTES.replace('hub.display.text', 'hub.screen.print') : SECOND_NOTES;
  return rewire(lego, { ...added, second: { ports: {}, code: setupCode(added, false, 2) + notes } });
}

/** Ainda não há programa da pessoa: só a preparação, comentários ou o exemplo inicial. */
export const isUntouched = (lego: Built): boolean =>
  lego.code === PROGRAMS.line.code(lego) || (afterSetup(lego)?.split('\n').every((l) => !l.trim() || l.trim().startsWith('#')) ?? false);

/** Blocos com um programa vazio, para quem começa do zero. */
export const EMPTY_BLOCKS = JSON.stringify({
  blocks: { languageVersion: 0, blocks: [{ type: 'lego_start', x: 16, y: 14 }] },
});
