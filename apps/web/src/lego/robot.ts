import type { FirmwarePinBridgeInput, FirmwareSensors, Rgb, TrackRef } from '@lacor/physics-arena';
import { sampleTrackColor } from '@lacor/physics-arena';
import type { LegoDevice, LegoPort, LegoSection } from '@lacor/schema';
import { PyError, PyFloat, PyHost, PyObject, PyTuple, PythonRunner, float, show, toNumber, typeName, type PyValue } from '@lacor/sim-kernel';
import { AXLE_TRACK_MM, DEVICES, HUBS, WHEEL_DIAMETER_MM, trackOf } from './config.js';
import {
  FRAME_H,
  FRAME_W,
  brightnessAt,
  findBlob,
  findLine,
  nameColor,
  renderFrame,
  thresholdMask,
  type ColorName,
  type Frame,
} from './vision.js';

/** Posição dos sensores de cor: à frente do centro e para o lado, em mm. */
const COLOR_AHEAD_MM = 78;
const COLOR_SIDE: Partial<Record<LegoDevice, number>> = { color_left: -26, color_center: 0, color_right: 26 };
/** O sensor enxerga um círculo, não um ponto: por isso a borda da linha dá valores no meio. */
const SPOT_MM = 7;
const SPOT: Array<[number, number]> = [[0, 0]];
for (let i = 0; i < 6; i++) SPOT.push([Math.cos((i * Math.PI) / 3) * SPOT_MM * 0.55, Math.sin((i * Math.PI) / 3) * SPOT_MM * 0.55]);
for (let i = 0; i < 12; i++) SPOT.push([Math.cos((i * Math.PI) / 6) * SPOT_MM, Math.sin((i * Math.PI) / 6) * SPOT_MM]);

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
  | { kind: 'speed'; dps: number }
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
  constructor(readonly maxDps: number) {}

  get command(): Command {
    return this.current;
  }
  set command(next: Command) {
    if (next.kind !== this.current.kind) this.integral = 0;
    this.held = null;
    this.current = next;
  }
  get idle(): boolean {
    return this.current.kind !== 'position' || this.current.done;
  }

  /** Sensor de giro do motor: quanto a roda andou no chão. */
  measure(mm: number, dt: number): void {
    const degrees = (mm / (Math.PI * WHEEL_DIAMETER_MM)) * 360;
    this.angle += degrees;
    this.dps = degrees / dt;
  }

  update(dt: number): void {
    const { current } = this;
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
    this.power = clamp(this.reference / this.maxDps + error * 0.0003 + this.integral * 0.005, 1);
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

/**
 * O robô LEGO: liga o programa em Python às rodas e aos sensores da simulação.
 * Os nomes seguem a biblioteca Pybricks, que roda nos hubs de verdade.
 */
export class LegoRobot {
  readonly python: PythonRunner;
  readonly hub: HubState = { screen: '', light: null, beeps: 0 };
  /** Peças que o programa já usou, para as missões. */
  readonly used = new Set<LegoDevice | 'camera' | 'drive'>();
  private readonly left: Motor;
  private readonly right: Motor;
  private readonly track: TrackRef;
  private sensors: FirmwareSensors | null = null;
  private lastPose: FirmwareSensors['pose'] | null = null;
  /** Graus girados desde o início, positivo no sentido horário. */
  private heading = 0;
  private turnRate = 0;
  private frame: { at: number; pixels: Frame } | null = null;
  private threshold: number;
  private drive: ((dt: number) => void) | null = null;

  constructor(
    private readonly config: LegoSection,
    onPrint: (line: string) => void,
  ) {
    const maxDps = HUBS[config.hub].motor.freeRpm * 6;
    this.left = new Motor(maxDps);
    this.right = new Motor(maxDps);
    this.track = trackOf(config.track) ?? 'chicane_s';
    this.threshold = config.camera?.threshold ?? 45;
    this.python = new PythonRunner(config.code, { modules: this.modules(), onPrint });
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
    const across = (clockwise * AXLE_TRACK_MM) / 2;
    this.left.measure(ahead + across, dtSec);
    this.right.measure(ahead - across, dtSec);
    this.python.tick(dtSec * 1000);
    if (this.python.status.state !== 'running') {
      // O programa acabou: os motores param, como no hub
      this.drive = null;
      for (const motor of [this.left, this.right]) if (motor.command.kind !== 'coast') motor.command = { kind: 'coast' };
    }
    this.drive?.(dtSec);
    this.left.update(dtSec);
    this.right.update(dtSec);
    return {
      running: true,
      d5: false,
      d6: false,
      d7: false,
      d8: false,
      servoAngleD9: null,
      wheels: { left: this.left.power, right: this.right.power },
    };
  }

  private now(): FirmwareSensors {
    if (!this.sensors) throw new PyError('O robô ainda não está na pista.');
    return this.sensors;
  }

  /** Cor média do círculo embaixo de um sensor, com um pouco de ruído. */
  readColor(device: LegoDevice): Rgb {
    const { pose, seed } = this.now();
    const [sin, cos] = [Math.sin(pose.yawRad), Math.cos(pose.yawRad)];
    const side = COLOR_SIDE[device] ?? 0;
    const sum = [0, 0, 0];
    for (const [a, b] of SPOT) {
      const [ahead, across] = [COLOR_AHEAD_MM + a, side + b];
      const c = sampleTrackColor(pose.xMm - sin * ahead + cos * across, pose.zMm - cos * ahead - sin * across, this.track);
      c.forEach((v, i) => (sum[i] += v / SPOT.length));
    }
    const gain = 1 + noise(seed * 9.17 + side) * 0.03;
    return sum.map((v) => Math.max(0, Math.min(1, v * gain))) as Rgb;
  }

  private photo(): Frame {
    if (!this.config.camera) throw new PyError('O robô está sem câmera. Ligue a câmera no painel da esquerda.');
    const { nowMs } = this.python;
    // A câmera tira 20 fotos por segundo
    if (!this.frame || nowMs - this.frame.at >= 50) {
      this.frame = { at: nowMs, pixels: renderFrame(this.track, this.now().pose, this.config.camera) };
    }
    return this.frame.pixels;
  }

  private modules(): Map<string, PyObject> {
    const { hub } = this.config;
    const Port = named('Port', HUBS[hub].ports);
    const Direction = named('Direction', ['CLOCKWISE', 'COUNTERCLOCKWISE']);
    const StopMode = named('Stop', ['COAST', 'BRAKE', 'HOLD']);
    const Color = named('Color', Object.keys(COLORS));
    const Button = named('Button', ['LEFT', 'RIGHT', 'CENTER', 'UP', 'DOWN', 'BLUETOOTH']);
    const host = (name: string, params: PyHost['params'], run: PyHost['run']) => new PyHost(name, params, run);
    /** Falar com motor ou sensor leva um tempo, como no hub real. Sem isto, um laço sem wait() daria milhares de voltas por quadro. */
    const wait = (ms: number) => this.python.wait(ms);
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
      const device = this.config.ports[name];
      if (!device || !kinds.includes(device)) {
        const where = (Object.keys(this.config.ports) as LegoPort[]).filter((p) => kinds.includes(this.config.ports[p]!));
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
      const device = plug(port, ['motor_left', 'motor_right'], 'um motor');
      const motor = device === 'motor_left' ? this.left : this.right;
      // No SPIKE o motor esquerdo é montado espelhado: sem inverter, ele anda para trás
      const mounted = hub === 'spike' && device === 'motor_left' ? -1 : 1;
      const sign = mounted * (direction === pick(Direction, 'COUNTERCLOCKWISE') ? -1 : 1);
      let zero = 0;
      const angle = () => (motor.angle * sign) - zero;
      const set = (command: Command) => {
        this.drive = null;
        this.used.add('drive');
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
        })(this.python);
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
          yield* robot.python.until(() => done || robot.drive !== run);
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
        distance: slow('distance', [], () => Math.min(2000, Math.round(this.now().distanceCm * 10))),
      });
    });
    const touching = () => this.now().distanceCm <= 3;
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

    const screen = (text: string) => {
      this.hub.screen = text.slice(0, 40);
      return null;
    };
    const lamp = new PyObject('Luz', {
      on: host('on', ['color'], (color) => {
        if (!isOne(Color, color)) throw new PyError('Escreva a cor como Color.GREEN.');
        this.hub.light = COLORS[color.label.slice(6) as keyof typeof COLORS];
        return null;
      }),
      off: host('off', [], () => {
        this.hub.light = null;
        return null;
      }),
    });
    const speaker = new PyObject('Alto-falante', {
      beep: host('beep', [['frequency', 500], ['duration', 100]], (_hz, ms) => {
        this.hub.beeps++;
        return wait(toNumber(ms));
      }),
    });
    const battery = new PyObject('Bateria', { voltage: host('voltage', [], () => 7400) });
    const buttons = new PyObject('Botões', { pressed: host('pressed', [], () => new PyTuple([])) });
    const makeHub = host(hub === 'ev3' ? 'EV3Brick' : 'PrimeHub', [], () => {
      const common = { speaker, light: lamp, battery, buttons };
      if (hub === 'ev3') {
        return new PyObject('EV3Brick', {
          ...common,
          screen: new PyObject('Tela', {
            print: host('print', ['text'], (v) => screen(show(v))),
            clear: host('clear', [], () => screen('')),
          }),
        });
      }
      const { read, reset } = gyro();
      return new PyObject('PrimeHub', {
        ...common,
        display: new PyObject('Tela', {
          number: host('number', ['number'], (v) => screen(show(Math.trunc(toNumber(v))))),
          text: host('text', ['text'], (v) => screen(show(v))),
          char: host('char', ['char'], (v) => screen(show(v).slice(0, 1))),
          off: host('off', [], () => screen('')),
        }),
        imu: new PyObject('Giroscópio', {
          heading: host('heading', [], read),
          reset_heading: host('reset_heading', [['angle', 0]], reset),
          ready: host('ready', [], () => true),
        }),
      });
    });

    const makeWatch = host('StopWatch', [], () => {
      let start = this.python.nowMs;
      let stopped: number | null = null;
      return new PyObject('StopWatch', {
        time: host('time', [], () => Math.floor((stopped ?? this.python.nowMs) - start)),
        reset: host('reset', [], () => {
          start = this.python.nowMs;
          if (stopped !== null) stopped = start;
          return null;
        }),
        pause: host('pause', [], () => {
          stopped ??= this.python.nowMs;
          return null;
        }),
        resume: host('resume', [], () => {
          if (stopped !== null) start += this.python.nowMs - stopped;
          stopped = null;
          return null;
        }),
      });
    });

    const makeCamera = host('Camera', [], () => {
      if (!this.config.camera) throw new PyError('O robô está sem câmera. Ligue a câmera no painel da esquerda.');
      this.used.add('camera');
      const line = () => findLine(thresholdMask(this.photo(), this.threshold));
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
          const blob = findBlob(this.photo(), color.label.slice(6) as ColorName);
          return blob && new PyTuple([blob.x, blob.y, new PyFloat(blob.area)]);
        }),
        brightness: host('brightness', ['x', 'y'], (x, y) =>
          Math.round(brightnessAt(this.photo(), coordinate(y, FRAME_H, 'y') * FRAME_W + coordinate(x, FRAME_W, 'x'))),
        ),
        threshold: host('threshold', ['value'], (v) => {
          this.threshold = Math.max(1, Math.min(99, toNumber(v)));
          return null;
        }),
        width: FRAME_W,
        height: FRAME_H,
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
    ]);
  }
}
