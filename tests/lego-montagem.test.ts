import { beforeEach, describe, expect, it } from 'vitest';
import { LegoSectionSchema, type LegoBuild, type LegoDevice, type LegoPort, type LegoSection } from '@lacor/schema';
import { DEFAULT_CAMERA, HUBS, arenaConfigOf, defaultLego, devicesFor, setupCode, type LegoHub } from '../apps/web/src/lego/config.js';
import { CAMERA_AHEAD_MM, WHEELS, buildOf, layoutRobot, type WheelId } from '../apps/web/src/lego/parts.js';
import { useLegoStore } from '../apps/web/src/store/useLegoStore.js';
import { driveLego } from './helpers/lego.js';

/** Liga as peças nas primeiras portas em que cabem. */
function wired(hub: LegoHub, devices: LegoDevice[]): LegoSection['ports'] {
  const ports: LegoSection['ports'] = {};
  for (const device of devices) {
    const port = HUBS[hub].ports.find((p) => !ports[p] && devicesFor(hub, p).includes(device));
    if (port) ports[port as LegoPort] = device;
  }
  return ports;
}
const [WHEEL_MOTORS, SENSORS]: LegoDevice[][] = [['motor_left', 'motor_right'], ['color_center', 'color_left', 'color_right', 'distance', 'touch', 'motor_tool', 'gyro', 'motor_claw']];

describe('montagem com peças reais', () => {
  it('a câmera não atravessa o motor do braço em nenhuma altura, e sem braço continua no lugar', () => {
    for (const hub of ['spike', 'ev3'] as const) {
      for (let heightMm = 90; heightMm <= 220; heightMm += 5) {
        const camera = { ...DEFAULT_CAMERA, heightMm };
        for (const devices of [['motor_tool'], ['motor_tool', 'motor_claw']] as LegoDevice[][]) {
          const { issues } = layoutRobot({ hub, ports: wired(hub, [...WHEEL_MOTORS, ...devices]), camera });
          expect(issues, `${hub} ${heightMm}`).toEqual([]);
        }
        expect(layoutRobot({ hub, ports: wired(hub, WHEEL_MOTORS), camera }).cameraAheadMm).toBe(CAMERA_AHEAD_MM);
      }
    }
  });

  it('nenhuma peça atravessa outra, em qualquer combinação', () => {
    const bad = new Set<string>();
    let robots = 0;
    for (const hub of ['spike', 'ev3'] as const) {
      for (const wheel of Object.keys(WHEELS[hub]) as WheelId[]) {
        for (const motor of ['medium', 'large'] as const) {
          for (let mask = 0; mask < 2 ** SENSORS.length; mask++) {
            const ports = wired(hub, [...WHEEL_MOTORS, ...SENSORS.filter((_, i) => mask & (1 << i))]);
            for (const extreme of [{}, { axleTrackMm: 60, colorAheadMm: 20, colorHeightMm: 60, colorSideMm: 5 }, { axleTrackMm: 300, colorAheadMm: 200, colorHeightMm: 1, colorSideMm: 100 }]) {
              robots++;
              const { parts } = layoutRobot({ hub, ports, build: { wheel, motor, ...extreme } });
              const solid = parts.filter((p) => !['battery', 'structure', 'arm', 'claw'].includes(p.kind));
              solid.forEach((a, i) => {
                if (a.at[1] - a.size[1] / 2 < -0.01) bad.add(`${hub} ${motor} ${wheel}: ${a.kind} no chão`);
                for (const b of solid.slice(i + 1)) {
                  if ([0, 1, 2].every((k) => (a.size[k] + b.size[k]) / 2 - Math.abs(a.at[k] - b.at[k]) > 0.05)) bad.add(`${hub} ${motor} ${wheel}: ${a.kind} com ${b.kind}`);
                }
              });
            }
          }
        }
      }
    }
    expect([...bad]).toEqual([]);
    expect(robots).toBeGreaterThan(3000);
  });

  it('peso, medidas e motor das peças chegam à física', () => {
    for (const hub of ['spike', 'ev3'] as const) {
      const lego = defaultLego(hub);
      const layout = layoutRobot(lego);
      const { compiledAssembly, driveTrain } = arenaConfigOf(lego);
      expect(layout.grams).toBeCloseTo(layout.parts.reduce((g, p) => g + p.spec.grams, 0));
      expect(compiledAssembly!.totalMassGrams).toBe(layout.grams);
      expect(driveTrain!.motor.wheelRadiusMm).toBe(28);
      expect(driveTrain!.trackWidthMm).toBe(layout.build.trackMm);
      // Centro de massa entre o eixo e a esfera de apoio: o robô não tomba
      expect(layout.comMm[2]).toBeGreaterThan(0);
      expect(layout.comMm[2]).toBeLessThan(80);
    }
    // 18 N·cm do motor médio do SPIKE
    expect(arenaConfigOf(defaultLego('spike')).driveTrain!.motor.stallTorqueKgCm).toBeCloseTo(1.835, 2);
    const lego = { ...defaultLego('spike'), build: { weighedGrams: 512 } };
    expect(arenaConfigOf(lego).compiledAssembly!.totalMassGrams).toBe(512);
  });

  it('valores fora do possível são trazidos para o que as peças permitem', () => {
    const tight = buildOf({ ...defaultLego('ev3'), build: { wheel: 'w88', axleTrackMm: 60, colorHeightMm: 60 } });
    expect(tight).toMatchObject({ wheelId: 'w88', trackMm: 94, colorHeightMm: 24 });
    expect(LegoSectionSchema.safeParse({ ...defaultLego('spike'), build: { wheel: 'w999' } }).success).toBe(false);
    // Projeto salvo antes dos ajustes continua abrindo
    expect(LegoSectionSchema.parse(defaultLego('spike')).build).toBeUndefined();
  });
});

describe('ajustes no programa', () => {
  beforeEach(() => useLegoStore.setState({ config: defaultLego('spike'), touched: false }));

  it('trocar a roda muda o começo do programa e guarda o resto', () => {
    const { update, adjust, setHub } = useLegoStore.getState();
    update({ code: `${useLegoStore.getState().config.code}print("meu")\n` });
    adjust({ wheel: 'w88', axleTrackMm: 136 });
    const { code } = useLegoStore.getState().config;
    expect(code).toContain('wheel_diameter=88, axle_track=136');
    expect(code).toContain('print("meu")');
    setHub('ev3');
    expect(useLegoStore.getState().config.build).toBeUndefined();
    expect(useLegoStore.getState().config.code).toContain('wheel_diameter=56, axle_track=112');
  });

  it.each([
    ['spike', { wheel: 'w88', axleTrackMm: 140 }],
    ['spike', { motor: 'large', axleTrackMm: 100 }],
    ['ev3', { wheel: 'w43' }],
    ['ev3', { wheel: 'w69', axleTrackMm: 160 }],
    ['ev3', { motor: 'medium' }],
  ] as Array<[LegoHub, LegoBuild]>)('%s com %o anda 300 mm, vira 90 graus e para', async (hub, build) => {
    const base = { ...defaultLego(hub), build };
    const { start, end, status } = await driveLego({ ...base, code: `${setupCode(base)}\nrobo.straight(300)\nrobo.turn(90)\n` }, 12, false);
    expect(status).toEqual({ state: 'done' });
    expect(Math.abs(start.posMm[2] - end.posMm[2] - 300)).toBeLessThan(15);
    expect(Math.abs(end.yawDeg + 90)).toBeLessThan(7);
  }, 30_000);

  it.each(['spike', 'ev3'] as const)('%s: o braço desce até encostar e volta', async (hub) => {
    const base = { ...defaultLego(hub), ports: wired(hub, [...WHEEL_MOTORS, 'motor_tool']) };
    const code = `${setupCode(base)}\nprint(braco.run_until_stalled(200, duty_limit=40))\nprint(braco.stalled())\nbraco.run_target(300, 0)\nwait(300)\nprint(abs(braco.angle()) < 6)\n`;
    const { out, status, robot } = await driveLego({ ...base, code }, 15, false);
    expect(status).toEqual({ state: 'done' });
    expect(Math.abs(Number(out[0]) - layoutRobot(base).armLimitDeg)).toBeLessThanOrEqual(1);
    expect(out[2]).toBe('True');
    expect(robot.used.has('motor_tool')).toBe(true);
    expect(robot.used.has('drive')).toBe(false);
  }, 30_000);

  it('sensor alto demais recebe menos luz no branco', async () => {
    const light = async (colorHeightMm: number) => {
      const base = { ...defaultLego('spike'), build: { colorHeightMm, colorAheadMm: 80 }, camera: DEFAULT_CAMERA };
      const { out } = await driveLego({ ...base, code: `${setupCode(base)}\nrobo.turn(45)\nprint(cor.reflection())\n` }, 6, false);
      return Number(out[0]);
    };
    expect(await light(16)).toBeGreaterThan(await light(24) + 8);
  }, 30_000);
});
