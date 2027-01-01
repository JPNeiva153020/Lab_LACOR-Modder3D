import type { ArenaObject, FirmwarePinBridgeInput, FirmwareSensors, Rgb, TrackRef } from '@lacor/physics-arena';
import { sampleTrackColor } from '@lacor/physics-arena';
import type { LegoBoardModule, LegoDevice, LegoPort, LegoSection } from '@lacor/schema';
import { PyError, PyFloat, PyHost, PyList, PyObject, PyTuple, PythonRunner, float, show, toNumber, typeName, type PythonStatus, type PyValue } from '@lacor/sim-kernel';
import { DEVICES, HUBS, trackOf } from './config.js';
import { BEST_COLOR_HEIGHT, BOARD_MODULES, CLAW, DEFAULT_BOARD, LINE8_PITCH_MM, cameraSpec, clawGapMm, gripPoint, layoutRobot, type RobotLayout } from './parts.js';
import {
  FRAME_H,
  FRAME_W,
  brightnessAt,
  findBall,
  findBlob,
  findLine,
  nameColor,
  rangeMm,
  renderFrame,
  viewAheadMm,
  thresholdMask,
  type ColorName,
  type Frame,
} from './vision.js';

/** O sensor enxerga um círculo de raio 1, não um ponto: por isso a borda da linha dá valores no meio. */
const SPOT: Array<[number, number]> = [[0, 0]];
for (let i = 0; i < 6; i++) SPOT.push([Math.cos((i * Math.PI) / 3) * 0.55, Math.sin((i * Math.PI) / 3) * 0.55]);
for (let i = 0; i < 12; i++) SPOT.push([Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6)]);
/** Raio do círculo para cada mm de altura: 7 mm a 16 mm do chão. */
const SPOT_PER_MM = 0.44;
/** De onde a física mede o ultrassom, à frente do eixo. */
const SONAR_NOSE_MM = 76;

const DEG = 180 / Math.PI;
const noise = (seed: number) => {
  const n = Math.sin(seed) * 43758.5453;
  return n - Math.floor(n) - 0.5;
};

type Stop = 'coast' | 'brake' | 'hold';
type Command =
  | { kind: 'coast' }
  | { kind: 'brake' }
  | { kind: 'dc'; duty: number }
  | { kind: 'speed'; dps: number; limit?: number }
  | { kind: 'position'; target: number; dps: number; then: Stop; done: boolean };

const clamp = (v: number, limit: number) => Math.max(-limit, Math.min(limit, v));

/** Um motor com controle de velocidade e de posição, como o do hub. Ângulos em graus, positivo para a frente. */
class Motor {
  angle = 0;
  dps = 0;
  power = 0;
  private reference = 0;
  private integral = 0;
  private held: number | null = null;
  private current: Command = { kind: 'coast' };
  private blockedMs = 0;
  constructor(
    readonly maxDps: number,
    private readonly wheelMm = 0,
  ) {}

  get command(): Command {
    return this.current;
  }
  set command(next: Command) {
    if (next.kind !== this.current.kind) this.integral = 0;
    this.held = null;
    this.current = next;
  }
  /** Pediu para girar e quase não saiu do lugar por 0,15 s. */
  get stalled(): boolean {
    return this.blockedMs >= 150;
  }
  get idle(): boolean {
    return this.current.kind !== 'position' || this.current.done;
  }

  /** Sensor de giro do motor: quanto a roda andou no chão. */
  measure(mm: number, dt: number): void {
    const degrees = (mm / (Math.PI * this.wheelMm)) * 360;
    this.angle += degrees;
    this.dps = degrees / dt;
  }

  /** Motor do braço ou da garra: sem rodas no chão, só os batentes param o giro. */
  swing(limit: number, dt: number): void {
    const before = this.angle;
    const dps = this.dps + (this.power * this.maxDps - this.dps) * Math.min(1, dt / 0.04);
    this.angle = Math.max(0, Math.min(limit, before + dps * dt));
    this.dps = (this.angle - before) / dt;
  }

  update(dt: number): void {
    const { current } = this;
    this.blockedMs = Math.abs(this.power) > 0.08 && Math.abs(this.dps) < 12 && current.kind !== 'brake' ? this.blockedMs + dt * 1000 : 0;
    if (current.kind === 'coast' || current.kind === 'dc') {
      this.reference = this.dps;
      this.power = current.kind === 'dc' ? clamp(current.duty / 100, 1) : 0;
      return;
    }
    let goal = 0;
    if (current.kind === 'speed') goal = current.dps;
    else if (current.kind === 'brake') {
      if (this.held === null && Math.abs(this.dps) < 25) this.held = this.angle;
      if (this.held !== null) goal = clamp((this.held - this.angle) * 8, 200);
    } else {
      const left = current.target - this.angle;
      // Freia a tempo de parar no lugar certo
      goal = clamp(Math.sign(left) * Math.sqrt(2 * 900 * Math.abs(left)), Math.min(current.dps, Math.abs(left) * 8));
      if (Math.abs(left) < 2.5 && Math.abs(this.dps) < 40) current.done = true;
    }
    this.reference += clamp(goal - this.reference, 2400 * dt);
    const error = this.reference - this.dps;
    this.integral = clamp(this.integral + error * dt, 80);
    // O motor já se regula sozinho pela tensão: a correção é pequena, senão ele treme
    this.power = clamp(this.reference / this.maxDps + error * 0.0003 + this.integral * 0.005, (current.kind === 'speed' && current.limit) || 1);
  }
}

/** O que o hub mostra e toca. */
export interface HubState {
  screen: string;
  light: string | null;
  beeps: number;
}

const COLORS: Record<ColorName | 'ORANGE' | 'CYAN' | 'MAGENTA' | 'VIOLET', string> = {
  BLACK: '#111827',
  WHITE: '#f8fafc',
  GREEN: '#22c55e',
  RED: '#ef4444',
  YELLOW: '#facc15',
  BLUE: '#3b82f6',
  GRAY: '#94a3b8',
  ORANGE: '#f97316',
  CYAN: '#22d3ee',
  MAGENTA: '#ec4899',
  VIOLET: '#8b5cf6',
};
const named = (type: string, names: readonly string[]) =>
  new PyObject(type, Object.fromEntries(names.map((n) => [n, new PyObject(type, {}, `${type}.${n}`)])), `<${type}>`);
const pick = (group: PyObject, name: string) => group.attrs.get(name)!;
const isOne = (group: PyObject, v: PyValue): v is PyObject => v instanceof PyObject && [...group.attrs.values()].includes(v);

/** Uma central: o programa dela, as portas e a tela. */
interface BrainUnit {
  python: PythonRunner;
  ports: LegoSection['ports'];
  screen: HubState;
}
/** O que cabe no rádio do hub. */
const sendable = (v: PyValue): boolean => typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string' || v instanceof PyFloat || (v instanceof PyTuple && v.items.every((i) => !(i instanceof PyTuple) && sendable(i)));
/** Alcance do laser VL53L0X, em mm. */
const LASER_MM = [30, 1200] as const;

/**
 * O robô EV3 ou SPIKE: liga o programa em Python às rodas e aos sensores da simulação.
 * Os nomes seguem a biblioteca Pybricks, que roda nos hubs de verdade.
 */
export class LegoRobot {
  /** A primeira central e, se houver, a segunda. */
  readonly brains: BrainUnit[];
  /** O último aviso de cada canal do rádio. */
  private readonly air = new Map<number, PyValue>();
  /** Peças que o programa já usou, para as missões. */
  readonly used = new Set<LegoDevice | 'camera' | 'drive'>();
  private readonly left: Motor;
  private readonly right: Motor;
  private readonly tool: Motor;
  private readonly claw: Motor;
  private readonly layout: RobotLayout;
  private readonly track: TrackRef;
  private sensors: FirmwareSensors | null = null;
  private lastPose: FirmwareSensors['pose'] | null = null;
  /** Graus girados desde o início, positivo no sentido horário. */
  private heading = 0;
  private turnRate = 0;
  private frame: { at: number; pixels: Frame; labels: Uint8Array; objects: ArenaObject[] } | null = null;
  private threshold: number;
  private drive: ((dt: number) => void) | null = null;

  constructor(
    private readonly config: LegoSection,
    onPrint: (line: string) => void,
  ) {
    this.layout = layoutRobot(config);
    const { motor, toolMotor, clawMotor, wheel } = this.layout.build;
    this.left = new Motor(motor.freeRpm * 6, wheel.diameter);
    this.right = new Motor(motor.freeRpm * 6, wheel.diameter);
    this.tool = new Motor(toolMotor.freeRpm * 6);
    this.claw = new Motor(clawMotor.freeRpm * 6);
    if (this.layout.armFixed) this.tool.angle = this.layout.armLimitDeg;
    this.track = trackOf(config.track) ?? 'chicane_s';
    this.threshold = config.camera?.threshold ?? 45;
    const unit = (ports: LegoSection['ports'], code: string, print: (line: string) => void): BrainUnit => {
      const made: Omit<BrainUnit, 'python'> & { python?: PythonRunner } = { ports, screen: { screen: '', light: null, beeps: 0 } };
      made.python = new PythonRunner(code, { modules: this.modules(made as BrainUnit), onPrint: print });
      return made as BrainUnit;
    };
    this.brains = [unit(config.ports, config.code, onPrint)];
    if (config.second) this.brains.push(unit(config.second.ports, config.second.code, (line) => onPrint(`[2] ${line}`)));
  }

  /** Programa e tela da primeira central. */
  get python(): PythonRunner {
    return this.brains[0].python;
  }
  get hub(): HubState {
    return this.brains[0].screen;
  }
  /** O robô todo: o erro de qualquer central, ou se alguma ainda está rodando. */
  get status(): PythonStatus & { brain: 1 | 2 } {
    const all = this.brains.map(({ python }, i) => ({ ...python.status, brain: (i + 1) as 1 | 2 }));
    return all.find((s) => s.state === 'error') ?? all.find((s) => s.state === 'running') ?? all[0];
  }
  get running(): boolean {
    return this.brains.some(({ python }) => python.status.state === 'running');
  }

  /** Quanto o braço já desceu, em graus. */
  get armDeg(): number {
    return this.tool.angle;
  }
  /** Quanto a garra já fechou, em graus. */
  get clawDeg(): number {
    return this.claw.angle;
  }

  /** Um passo: sensores → programa → força nas rodas. */
  step(sensors: FirmwareSensors, dtSec: number): FirmwarePinBridgeInput {
    this.sensors = sensors;
    const { pose } = sensors;
    const last = this.lastPose ?? pose;
    this.lastPose = pose;
    const clockwise = Math.atan2(Math.sin(last.yawRad - pose.yawRad), Math.cos(last.yawRad - pose.yawRad));
    this.heading += clockwise * DEG;
    this.turnRate = (clockwise * DEG) / dtSec;
    // Quanto cada roda andou desde o passo anterior
    const ahead = -(pose.xMm - last.xMm) * Math.sin(pose.yawRad) - (pose.zMm - last.zMm) * Math.cos(pose.yawRad);
    const across = (clockwise * this.layout.build.trackMm) / 2;
    this.left.measure(ahead + across, dtSec);
    this.right.measure(ahead - across, dtSec);
    for (const { python, ports } of this.brains) {
      python.tick(dtSec * 1000);
      if (python.status.state === 'running') continue;
      // O programa acabou: os motores desta central param, como no hub
      const mine = Object.values(ports);
      if (mine.includes('motor_left') || mine.includes('motor_right')) this.drive = null;
      for (const [device, motor] of [['motor_left', this.left], ['motor_right', this.right], ['motor_tool', this.tool], ['motor_claw', this.claw]] as const) {
        if (mine.includes(device) && motor.command.kind !== 'coast') motor.command = { kind: 'coast' };
      }
    }
    this.drive?.(dtSec);
    this.left.update(dtSec);
    this.right.update(dtSec);
    this.tool.update(dtSec);
    if (!this.layout.armFixed) this.tool.swing(this.layout.armLimitDeg, dtSec);
    this.claw.update(dtSec);
    // Os dedos param quando encostam no que está entre eles
    this.claw.swing(sensors.betweenMm ? CLAW.openMm - sensors.betweenMm : CLAW.degrees, dtSec);
    return {
      running: true,
      d5: false,
      d6: false,
      d7: false,
      d8: false,
      servoAngleD9: null,
      wheels: { left: this.left.power, right: this.right.power },
      regulated: true,
      gripper: this.layout.clawArmMm === null ? undefined : { ...gripPoint(this.layout, this.armDeg), gapMm: clawGapMm(this.clawDeg) },
    };
  }

  private now(): FirmwareSensors {
    if (!this.sensors) throw new PyError('O robô ainda não está na pista.');
    return this.sensors;
  }

  /** Do ponto do robô a frontMm do eixo até o que está na frente. */
  private ahead(frontMm: number): number {
    return Math.max(0, Math.round(this.now().distanceCm * 10) + SONAR_NOSE_MM - frontMm);
  }

  /** Cor média do círculo embaixo de um ponto do robô. */
  private spotColor(aheadMm: number, side: number, radius: number): number[] {
    const { pose } = this.now();
    const [sin, cos] = [Math.sin(pose.yawRad), Math.cos(pose.yawRad)];
    const sum = [0, 0, 0];
    for (const [a, b] of SPOT) {
      const [ahead, across] = [aheadMm + a * radius, side + b * radius];
      const c = sampleTrackColor(pose.xMm - sin * ahead + cos * across, pose.zMm - cos * ahead - sin * across, this.track);
      c.forEach((v, i) => (sum[i] += v / SPOT.length));
    }
    return sum;
  }

  /** O que um sensor de cor lê, com um pouco de ruído. */
  readColor(device: LegoDevice): Rgb {
    const { seed } = this.now();
    const { aheadMm, sideMm: side, heightMm } = this.layout.eyes[device]!;
    const sum = this.spotColor(aheadMm, side, heightMm * SPOT_PER_MM);
    // Longe da altura certa, volta menos luz
    const off = (heightMm - BEST_COLOR_HEIGHT[this.config.hub]) / 18;
    const gain = (1 + noise(seed * 9.17 + side) * 0.03) / (1 + off * off);
    return sum.map((v) => Math.max(0, Math.min(1, v * gain))) as Rgb;
  }

  /** Os 8 sensores da barra, da esquerda para a direita: 0 é preto e 100 é branco. */
  private readLine8(): number[] {
    const { aheadMm, heightMm } = this.layout.board.line8!;
    const { seed } = this.now();
    return Array.from({ length: 8 }, (_, i) => {
      const side = (i - 3.5) * LINE8_PITCH_MM;
      const [r, g, b] = this.spotColor(aheadMm, side, 2 + heightMm * 0.1);
      const light = ((r + g + b) / 3) * (1 + noise(seed * 5.31 + side) * 0.04);
      return Math.round(Math.max(0, Math.min(100, light * 104 - 4)));
    });
  }

  private readSide(id: 'tof_left' | 'tof_right'): number {
    const { pose } = this.now();
    const { aheadMm, sideMm, heightMm } = this.layout.board[id]!;
    const [sin, cos] = [Math.sin(pose.yawRad), Math.cos(pose.yawRad)];
    const from: [number, number, number] = [pose.xMm - sin * aheadMm + cos * sideMm, heightMm, pose.zMm - cos * aheadMm - sin * sideMm];
    const seen = rangeMm(this.track, from, pose.yawRad + (id === 'tof_left' ? Math.PI / 2 : -Math.PI / 2), LASER_MM[1]);
    return Math.round(Math.max(LASER_MM[0], seen ?? LASER_MM[1]));
  }

  private photo({ nowMs }: PythonRunner): NonNullable<typeof this.frame> {
    if (!this.config.camera) throw new PyError('O robô está sem câmera. Ligue a câmera no painel da esquerda.');
    // Cada modelo de câmera tira um número de fotos por segundo
    if (!this.frame || nowMs - this.frame.at >= cameraSpec(this.config.camera).photoMs) {
      const labels = new Uint8Array(FRAME_W * FRAME_H);
      const { pose, objects = [] } = this.now();
      this.frame = { at: nowMs, pixels: renderFrame(this.track, pose, this.config.camera, objects, labels, viewAheadMm(this.layout.cameraAheadMm)), labels, objects };
    }
    return this.frame;
  }

  /** O que uma central enxerga: as portas dela, a tela dela e as peças da biblioteca. */
  private modules(brain: BrainUnit): Map<string, PyObject> {
    const { hub } = this.config;
    const { ports, screen: panel } = brain;
    const Port = named('Port', HUBS[hub].ports);
    const Direction = named('Direction', ['CLOCKWISE', 'COUNTERCLOCKWISE']);
    const StopMode = named('Stop', ['COAST', 'BRAKE', 'HOLD']);
    const Color = named('Color', Object.keys(COLORS));
    const Button = named('Button', ['LEFT', 'RIGHT', 'CENTER', 'UP', 'DOWN', 'BLUETOOTH']);
    const host = (name: string, params: PyHost['params'], run: PyHost['run']) => new PyHost(name, params, run);
    /** Falar com motor ou sensor leva um tempo, como no hub real. Sem isto, um laço sem wait() daria milhares de voltas por quadro. */
    const wait = (ms: number) => brain.python.wait(ms);
    const slow = (name: string, params: PyHost['params'], run: (...args: PyValue[]) => PyValue) =>
      host(name, params, function* (...args) {
        yield* wait(0.5);
        return run(...args);
      });
    const taken = new Set<LegoPort>();

    /** Confere se a peça pedida está mesmo naquela porta. */
    const plug = (port: PyValue, kinds: LegoDevice[], what: string): LegoDevice => {
      if (!isOne(Port, port)) throw new PyError(`${what}: escreva a porta como Port.${HUBS[hub].ports[0]}.`);
      const name = port.label.slice(5) as LegoPort;
      const device = ports[name];
      if (!device || !kinds.includes(device)) {
        const where = (Object.keys(ports) as LegoPort[]).filter((p) => kinds.includes(ports[p]!));
        throw new PyError(
          `A porta ${name} ${device ? `tem ${DEVICES[device].toLowerCase()}` : 'está vazia'}, não ${what}.${where.length > 0 ? ` Está em ${where.join(', ')}.` : ' Ligue a peça no painel da esquerda.'}`,
        );
      }
      if (taken.has(name)) throw new PyError(`A porta ${name} já foi usada antes no programa.`);
      taken.add(name);
      this.used.add(device);
      return device;
    };

    const motors = new Map<PyObject, { motor: Motor; sign: number }>();
    const stopKind = (v: PyValue): Stop => (isOne(StopMode, v) ? (v.label.slice(5).toLowerCase() as Stop) : 'hold');
    const finish = (motor: Motor, then: Stop) => {
      motor.command = then === 'coast' ? { kind: 'coast' } : { kind: 'brake' };
    };

    const makeMotor = host('Motor', ['port', ['positive_direction', pick(Direction, 'CLOCKWISE')], ['gears', null]], (port, direction) => {
      const device = plug(port, ['motor_left', 'motor_right', 'motor_tool', 'motor_claw'], 'um motor');
      const motor = device === 'motor_tool' ? this.tool : device === 'motor_claw' ? this.claw : device === 'motor_left' ? this.left : this.right;
      // No SPIKE o motor esquerdo é montado espelhado: sem inverter, ele anda para trás
      const mounted = hub === 'spike' && device === 'motor_left' ? -1 : 1;
      const sign = mounted * (direction === pick(Direction, 'COUNTERCLOCKWISE') ? -1 : 1);
      let zero = 0;
      const angle = () => (motor.angle * sign) - zero;
      const set = (command: Command) => {
        if (motor === this.left || motor === this.right) {
          this.drive = null;
          this.used.add('drive');
        }
        motor.command = command;
        return null;
      };
      const speedOf = (v: PyValue) => clamp(toNumber(v, 'a velocidade em graus por segundo'), motor.maxDps);
      const goTo = (target: number, dps: number, then: PyValue, block: PyValue) => {
        const mode = stopKind(then);
        set({ kind: 'position', target: (target + zero) * sign, dps: Math.max(10, Math.abs(dps)), then: mode, done: false });
        const { command } = motor;
        if (block === false) return null;
        return (function* (python: PythonRunner) {
          yield* python.until(() => motor.command !== command || motor.idle);
          if (motor.command === command) finish(motor, mode);
          return null;
        })(brain.python);
      };
      const hold = pick(StopMode, 'HOLD');
      const object = new PyObject('Motor', {
        run: host('run', ['speed'], (v) => set({ kind: 'speed', dps: speedOf(v) * sign })),
        dc: host('dc', ['duty'], (v) => set({ kind: 'dc', duty: toNumber(v) * sign })),
        run_time: host('run_time', ['speed', 'time', ['then', hold], ['wait', true]], (v, time, then) => {
          const ms = toNumber(time);
          set({ kind: 'speed', dps: speedOf(v) * sign });
          return (function* () {
            yield* wait(ms);
            finish(motor, stopKind(then));
            return null;
          })();
        }),
        run_angle: host('run_angle', ['speed', 'rotation_angle', ['then', hold], ['wait', true]], (v, by, then, block) => {
          const dps = speedOf(v);
          return goTo(angle() + toNumber(by) * Math.sign(dps || 1), dps, then, block);
        }),
        run_target: host('run_target', ['speed', 'target_angle', ['then', hold], ['wait', true]], (v, target, then, block) =>
          goTo(toNumber(target), speedOf(v), then, block),
        ),
        run_until_stalled: host('run_until_stalled', ['speed', ['then', pick(StopMode, 'COAST')], ['duty_limit', null]], (v, then, duty) => {
          const limit = duty === null ? 1 : Math.max(0.1, Math.min(1, toNumber(duty) / 100));
          set({ kind: 'speed', dps: speedOf(v) * sign, limit });
          const { command } = motor;
          return (function* (python: PythonRunner) {
            yield* python.until(() => motor.command !== command || motor.stalled);
            if (motor.command === command) finish(motor, stopKind(then));
            return Math.round(angle());
          })(brain.python);
        }),
        stalled: host('stalled', [], () => motor.stalled),
        stop: host('stop', [], () => set({ kind: 'coast' })),
        brake: host('brake', [], () => set({ kind: 'brake' })),
        hold: host('hold', [], () => set({ kind: 'brake' })),
        angle: host('angle', [], () => Math.round(angle())),
        speed: host('speed', [], () => Math.round(motor.dps * sign)),
        reset_angle: host('reset_angle', [['angle', 0]], (v) => {
          zero = motor.angle * sign - toNumber(v);
          return null;
        }),
        done: host('done', [], () => motor.idle),
      });
      motors.set(object, { motor, sign });
      return object;
    });

    const makeDriveBase = host('DriveBase', ['left_motor', 'right_motor', 'wheel_diameter', 'axle_track'], (l, r, wheel, axle) => {
      const pair = [l, r].map((m) => (m instanceof PyObject ? motors.get(m) : undefined));
      const [left, right] = pair;
      if (!left || !right) throw new PyError('DriveBase precisa dos dois motores, criados antes com Motor().');
      if ([left, right].some(({ motor }) => motor === this.tool || motor === this.claw)) throw new PyError('DriveBase usa os motores das rodas, não o do braço nem o da garra.');
      if (left.motor === right.motor) throw new PyError('DriveBase precisa de dois motores diferentes.');
      const perDegree = (Math.PI * toNumber(wheel)) / 360;
      const track = toNumber(axle);
      if (perDegree <= 0 || track <= 0) throw new PyError('O diâmetro da roda e a distância entre elas precisam ser maiores que zero.');
      const speeds = { straight_speed: 200, straight_acceleration: 700, turn_rate: 150, turn_acceleration: 700 };
      /** Caminho e giro medidos pelas rodas, como o hub mede. */
      const measure = () => {
        const a = left.motor.angle * left.sign * perDegree;
        const b = right.motor.angle * right.sign * perDegree;
        return { distance: (a + b) / 2, angle: ((a - b) / track) * DEG };
      };
      let origin = measure();
      let state = { distance: 0, angle: 0 };
      const command = (mmS: number, degS: number) => {
        const turn = ((degS / DEG) * track) / 2;
        const send = (side: { motor: Motor; sign: number }, mm: number) => {
          const dps = clamp((mm / perDegree) * side.sign, side.motor.maxDps);
          if (side.motor.command.kind === 'speed') side.motor.command.dps = dps;
          else side.motor.command = { kind: 'speed', dps };
        };
        send(left, mmS + turn);
        send(right, mmS - turn);
      };
      const move = (distance: number, angle: number, then: PyValue, block: PyValue) => {
        this.used.add('drive');
        const start = measure();
        const goal = { distance: start.distance + distance, angle: start.angle + angle };
        let done = false;
        const run = () => {
          const here = measure();
          const [mm, deg] = [goal.distance - here.distance, goal.angle - here.angle];
          const speed = (gap: number, max: number, acceleration: number) =>
            clamp(Math.sign(gap) * Math.sqrt(2 * acceleration * 0.6 * Math.abs(gap)), Math.min(max, Math.abs(gap) * 7));
          command(speed(mm, speeds.straight_speed, speeds.straight_acceleration), speed(deg, speeds.turn_rate, speeds.turn_acceleration));
          state = { distance: left.motor.dps * left.sign * perDegree, angle: this.turnRate };
          done = Math.abs(mm) < 1.5 && Math.abs(deg) < 1 && Math.abs(state.distance) < 15 && Math.abs(state.angle) < 15;
        };
        this.drive = run;
        if (block === false) return null;
        return (function* (robot: LegoRobot) {
          yield* brain.python.until(() => done || robot.drive !== run);
          if (robot.drive === run) {
            robot.drive = null;
            finish(left.motor, stopKind(then));
            finish(right.motor, stopKind(then));
          }
          return null;
        })(this);
      };
      const halt = (kind: 'coast' | 'brake') => {
        this.drive = null;
        left.motor.command = { kind };
        right.motor.command = { kind };
        return null;
      };
      const hold = pick(StopMode, 'HOLD');
      return new PyObject('DriveBase', {
        straight: host('straight', ['distance', ['then', hold], ['wait', true]], (mm, then, block) => move(toNumber(mm, 'a distância em mm'), 0, then, block)),
        turn: host('turn', ['angle', ['then', hold], ['wait', true]], (deg, then, block) => move(0, toNumber(deg, 'o ângulo em graus'), then, block)),
        drive: slow('drive', ['speed', 'turn_rate'], (mm, deg) => {
          this.drive = null;
          this.used.add('drive');
          command(toNumber(mm, 'a velocidade em mm/s'), toNumber(deg, 'o giro em graus por segundo'));
          return null;
        }),
        stop: host('stop', [], () => halt('coast')),
        brake: host('brake', [], () => halt('brake')),
        distance: host('distance', [], () => Math.round(measure().distance - origin.distance)),
        angle: host('angle', [], () => Math.round(measure().angle - origin.angle)),
        reset: host('reset', [], () => {
          origin = measure();
          return null;
        }),
        settings: host(
          'settings',
          Object.entries(speeds).map(([name, value]) => [name, value] as [string, PyValue]),
          (...values) => {
            (Object.keys(speeds) as Array<keyof typeof speeds>).forEach((key, i) => {
              speeds[key] = Math.max(1, toNumber(values[i]));
            });
            return null;
          },
        ),
      });
    });

    const makeColor = host('ColorSensor', ['port'], (port) => {
      const device = plug(port, ['color_center', 'color_left', 'color_right'], 'um sensor de cor');
      return new PyObject('ColorSensor', {
        reflection: slow('reflection', [], () => {
          const [r, g, b] = this.readColor(device);
          // O preto da fita reflete uns 5% e o branco, uns 95%
          return Math.round(Math.max(0, Math.min(100, ((r + g + b) / 3) * 104 - 4)));
        }),
        color: slow('color', [], () => pick(Color, nameColor(this.readColor(device)))),
        ambient: slow('ambient', [], () => 8),
        rgb: slow('rgb', [], () => new PyTuple(this.readColor(device).map((v) => Math.round(v * 100)))),
      });
    });
    const makeDistance = host('UltrasonicSensor', ['port'], (port) => {
      plug(port, ['distance'], 'um sensor de distância');
      return new PyObject('UltrasonicSensor', {
        distance: slow('distance', [], () => {
          const mm = Math.min(this.ahead(this.layout.distanceFrontMm), this.layout.blockedMm ?? Infinity);
          // Alcance da ficha: 50 a 2000 mm no SPIKE, 30 a 2550 mm no EV3
          return hub === 'spike' ? Math.max(50, Math.min(2000, mm)) : mm >= 1950 ? 2550 : Math.max(30, mm);
        }),
      });
    });
    const touching = () => this.ahead(this.layout.touchFrontMm) <= 12;
    const makeTouch = host(hub === 'ev3' ? 'TouchSensor' : 'ForceSensor', ['port'], (port) => {
      plug(port, ['touch'], 'um sensor de toque');
      return new PyObject('Sensor de toque', {
        pressed: slow('pressed', [], touching),
        ...(hub === 'spike' && { force: slow('force', [], () => float(touching() ? 4 : 0)) }),
      });
    });
    const gyro = () => {
      let zero = this.heading;
      return {
        read: () => Math.round(this.heading - zero),
        reset: (v: PyValue) => {
          zero = this.heading - toNumber(v);
          return null;
        },
      };
    };
    const makeGyro = host('GyroSensor', ['port'], (port) => {
      plug(port, ['gyro'], 'um giroscópio');
      const { read, reset } = gyro();
      return new PyObject('GyroSensor', {
        angle: host('angle', [], read),
        speed: host('speed', [], () => Math.round(this.turnRate)),
        reset_angle: host('reset_angle', [['angle', 0]], reset),
      });
    });

    const showText = (text: string) => {
      panel.screen = text.slice(0, 40);
      return null;
    };
    const lamp = new PyObject('Luz', {
      on: host('on', ['color'], (color) => {
        if (!isOne(Color, color)) throw new PyError('Escreva a cor como Color.GREEN.');
        panel.light = COLORS[color.label.slice(6) as keyof typeof COLORS];
        return null;
      }),
      off: host('off', [], () => {
        panel.light = null;
        return null;
      }),
    });
    const speaker = new PyObject('Alto-falante', {
      beep: host('beep', [['frequency', 500], ['duration', 100]], (_hz, ms) => {
        panel.beeps++;
        return wait(toNumber(ms));
      }),
    });
    const battery = new PyObject('Bateria', { voltage: host('voltage', [], () => 7400) });
    const buttons = new PyObject('Botões', { pressed: host('pressed', [], () => new PyTuple([])) });
    const CHANNELS = 'Escreva os canais como broadcast_channel=1, observe_channels=[2].';
    const makeHub = host(hub === 'ev3' ? 'EV3Brick' : 'PrimeHub', [['top_side', null], ['front_side', null], ['broadcast_channel', null], ['observe_channels', null]], (_top, _front, channel, watched) => {
      if (channel !== null && (!Number.isInteger(channel) || toNumber(channel) < 0 || toNumber(channel) > 255)) throw new PyError(`O canal vai de 0 a 255. ${CHANNELS}`);
      if (watched !== null && !(watched instanceof PyList || watched instanceof PyTuple)) throw new PyError(CHANNELS);
      const heard = watched === null ? [] : watched.items.map((v) => toNumber(v));
      const radio =
        (channel !== null || watched !== null) &&
        new PyObject('Rádio', {
          broadcast: slow('broadcast', ['data'], (data) => {
            if (channel === null) throw new PyError(`Esta central não tem canal para falar. ${CHANNELS}`);
            if (data === null) this.air.delete(Number(channel));
            else if (!sendable(data)) throw new PyError('Mande um número, um texto, True ou False, ou uma tupla deles.');
            else if (show(data).length > 26) throw new PyError('O aviso é grande demais: cabem 26 letras.');
            else this.air.set(Number(channel), data);
            return null;
          }),
          observe: slow('observe', ['channel'], (from) => {
            const at = toNumber(from);
            if (!heard.includes(at)) throw new PyError(`Esta central não escuta o canal ${at}. ${CHANNELS}`);
            return this.air.get(at) ?? null;
          }),
        });
      const common = { speaker, light: lamp, battery, buttons, ...(radio && { ble: radio }) };
      if (hub === 'ev3') {
        return new PyObject('EV3Brick', {
          ...common,
          screen: new PyObject('Tela', {
            print: host('print', ['text'], (v) => showText(show(v))),
            clear: host('clear', [], () => showText('')),
          }),
        });
      }
      const { read, reset } = gyro();
      return new PyObject('PrimeHub', {
        ...common,
        display: new PyObject('Tela', {
          number: host('number', ['number'], (v) => showText(show(Math.trunc(toNumber(v))))),
          text: host('text', ['text'], (v) => showText(show(v))),
          char: host('char', ['char'], (v) => showText(show(v).slice(0, 1))),
          off: host('off', [], () => showText('')),
        }),
        imu: new PyObject('Giroscópio', {
          heading: host('heading', [], read),
          reset_heading: host('reset_heading', [['angle', 0]], reset),
          ready: host('ready', [], () => true),
        }),
      });
    });

    const makeWatch = host('StopWatch', [], () => {
      let start = brain.python.nowMs;
      let stopped: number | null = null;
      return new PyObject('StopWatch', {
        time: host('time', [], () => Math.floor((stopped ?? brain.python.nowMs) - start)),
        reset: host('reset', [], () => {
          start = brain.python.nowMs;
          if (stopped !== null) stopped = start;
          return null;
        }),
        pause: host('pause', [], () => {
          stopped ??= brain.python.nowMs;
          return null;
        }),
        resume: host('resume', [], () => {
          if (stopped !== null) start += brain.python.nowMs - stopped;
          stopped = null;
          return null;
        }),
      });
    });

    const makeCamera = host('Camera', [], () => {
      if (!this.config.camera) throw new PyError('O robô está sem câmera. Ligue a câmera no painel da esquerda.');
      this.used.add('camera');
      const line = () => findLine(thresholdMask(this.photo(brain.python).pixels, this.threshold));
      const coordinate = (v: PyValue, size: number, what: string) => {
        const n = toNumber(v);
        if (!Number.isInteger(n) || n < 0 || n >= size) throw new PyError(`${what} vai de 0 a ${size - 1}.`);
        return n;
      };
      return new PyObject('Camera', {
        line: slow('line', [], () => line()?.offset ?? null),
        angle: slow('angle', [], () => line()?.angle ?? null),
        blob: slow('blob', ['color'], (color) => {
          if (!isOne(Color, color)) throw new PyError(`Escreva a cor como Color.GREEN, não ${typeName(color)}.`);
          const blob = findBlob(this.photo(brain.python).pixels, color.label.slice(6) as ColorName);
          return blob && new PyTuple([blob.x, blob.y, new PyFloat(blob.area)]);
        }),
        ball: slow('ball', [], () => {
          const { labels, objects } = this.photo(brain.python);
          const ball = findBall(labels, objects);
          return ball && new PyTuple([ball.x, ball.y, new PyFloat(ball.area), pick(Color, ball.kind === 'live' ? 'GRAY' : 'BLACK')]);
        }),
        brightness: host('brightness', ['x', 'y'], (x, y) =>
          Math.round(brightnessAt(this.photo(brain.python).pixels, coordinate(y, FRAME_H, 'y') * FRAME_W + coordinate(x, FRAME_W, 'x'))),
        ),
        threshold: host('threshold', ['value'], (v) => {
          this.threshold = Math.max(1, Math.min(99, toNumber(v)));
          return null;
        }),
        width: FRAME_W,
        height: FRAME_H,
      });
    });

    const makeBoard = host('Board', ['port'], (port) => {
      plug(port, ['board'], 'uma placa de eletrônica');
      const { modules } = this.config.board ?? DEFAULT_BOARD;
      const need = (id: LegoBoardModule) => {
        if (!modules.includes(id)) throw new PyError(`A placa está sem este sensor: ${BOARD_MODULES[id].name}. Marque-o no painel da esquerda.`);
      };
      const line = () => {
        need('line8');
        return this.readLine8();
      };
      const side = (id: 'tof_left' | 'tof_right') => () => {
        need(id);
        return this.readSide(id);
      };
      return new PyObject('Board', {
        line: slow('line', [], () => new PyTuple(line())),
        position: slow('position', [], () => {
          // Quanto cada sensor escureceu, com o lugar dele de -100 a 100
          const dark = line().map((v) => Math.max(0, 60 - v));
          const sum = dark.reduce((a, b) => a + b, 0);
          return sum < 25 ? null : Math.round(dark.reduce((a, v, i) => a + v * (i - 3.5), 0) / sum / 0.035);
        }),
        left: slow('left', [], side('tof_left')),
        right: slow('right', [], side('tof_right')),
        tilt: slow('tilt', [], () => {
          need('tilt');
          return Math.round(this.now().pitchDeg ?? 0);
        }),
      });
    });

    const devices = new PyObject(
      'devices',
      hub === 'ev3'
        ? { Motor: makeMotor, ColorSensor: makeColor, UltrasonicSensor: makeDistance, TouchSensor: makeTouch, GyroSensor: makeGyro }
        : { Motor: makeMotor, ColorSensor: makeColor, UltrasonicSensor: makeDistance, ForceSensor: makeTouch },
    );
    return new Map([
      ['pybricks.hubs', new PyObject('hubs', hub === 'ev3' ? { EV3Brick: makeHub } : { PrimeHub: makeHub })],
      [hub === 'ev3' ? 'pybricks.ev3devices' : 'pybricks.pupdevices', devices],
      ['pybricks.parameters', new PyObject('parameters', { Port, Direction, Stop: StopMode, Color, Button })],
      ['pybricks.robotics', new PyObject('robotics', { DriveBase: makeDriveBase })],
      [
        'pybricks.tools',
        new PyObject('tools', { wait: host('wait', ['time'], (ms) => wait(toNumber(ms, 'o tempo em milissegundos'))), StopWatch: makeWatch }),
      ],
      ['lacor.vision', new PyObject('vision', { Camera: makeCamera })],
      ['lacor.board', new PyObject('board', { Board: makeBoard })],
    ]);
  }
}
