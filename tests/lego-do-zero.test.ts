import { beforeEach, describe, expect, it } from 'vitest';
import { LEGO_BOARDS, LEGO_CAMERAS, LegoSectionSchema, type LegoDevice, type LegoExtra, type LegoPort, type LegoSection } from '@lacor/schema';
import { DEFAULT_CAMERA, HUBS, defaultLego, devicesFor, sanitizeLego, setupCode, withSecond, type LegoHub } from '../apps/web/src/lego/config.js';
import { layoutRobot, devicesOf } from '../apps/web/src/lego/parts.js';
import { LegoRobot } from '../apps/web/src/lego/robot.js';
import { useLegoStore } from '../apps/web/src/store/useLegoStore.js';
import { driveLego } from './helpers/lego.js';

const HUB_LIST = ['spike', 'ev3'] as const;
function wired(hub: LegoHub, devices: LegoDevice[]): LegoSection['ports'] {
  const ports: LegoSection['ports'] = {};
  for (const device of devices) {
    const port = HUBS[hub].ports.find((p) => !ports[p] && devicesFor(hub, p).includes(device));
    if (port) ports[port as LegoPort] = device;
  }
  return ports;
}
const crossing = (lego: LegoSection) => {
  const solid = layoutRobot(lego).parts.filter((p) => !['battery', 'structure', 'arm', 'claw'].includes(p.kind));
  return solid.flatMap((a, i) => solid.slice(i + 1).filter((b) => [0, 1, 2].every((k) => (a.size[k] + b.size[k]) / 2 - Math.abs(a.at[k] - b.at[k]) > 0.05)).map((b) => `${a.slot ?? a.kind} com ${b.slot ?? b.kind}`));
};

describe('câmera e sensor de distância', () => {
  it('não se atravessam em nenhuma altura, com nenhum modelo de câmera', () => {
    const bad = new Set<string>();
    for (const hub of HUB_LIST) {
      for (const model of LEGO_CAMERAS) {
        for (const extra of [[], ['color_center'], ['color_center', 'touch'], ['color_center', 'motor_tool'], ['color_center', 'motor_tool', 'motor_claw']] as LegoDevice[][]) {
          for (let heightMm = 90; heightMm <= 220; heightMm += 5) {
            const lego = { ...defaultLego(hub), ports: wired(hub, ['motor_left', 'motor_right', 'distance', ...extra]), camera: { ...DEFAULT_CAMERA, heightMm, model } };
            for (const pair of [...crossing(lego), ...layoutRobot(lego).issues]) bad.add(`${hub} ${model} ${extra.join('+')} ${heightMm}: ${pair}`);
          }
        }
      }
    }
    expect([...bad]).toEqual([]);
  });
});

describe('duas centrais e placa de eletrônica', () => {
  it('cabem no robô com qualquer placa, com braço ou sem, e pesam', () => {
    const bad = new Set<string>();
    for (const hub of HUB_LIST) {
      for (const model of LEGO_BOARDS) {
        for (const extra of [[], ['motor_tool'], ['motor_tool', 'motor_claw']] as LegoDevice[][]) {
          for (const gyro of [[], ['gyro']] as LegoDevice[][]) {
            const lego: LegoSection = {
              ...defaultLego(hub),
              ports: wired(hub, ['motor_left', 'motor_right', 'color_center', 'distance', ...gyro]),
              second: { ports: wired(hub, [...extra, 'board']), code: '' },
              board: { model, modules: ['line8', 'tof_left', 'tof_right', 'tilt'] },
            };
            const layout = layoutRobot(lego);
            for (const pair of [...crossing(lego), ...layout.issues]) bad.add(`${hub} ${model} ${extra} ${gyro}: ${pair}`);
            // Parado, o peso fica entre o eixo e a esfera de trás
            expect(layout.comMm[2]).toBeLessThan(layout.parts.find((p) => p.slot === 'caster')!.at[2]);
            expect(layout.grams).toBeGreaterThan(layoutRobot({ ...lego, second: null }).grams + 140);
            expect(layout.clawArmMm ?? 0).toBeLessThan(260);
          }
        }
      }
    }
    expect([...bad]).toEqual([]);
  });

  it('projeto antigo abre igual, e o arquivo guarda as novidades', () => {
    const old = LegoSectionSchema.parse(defaultLego('spike'));
    expect(old.second).toBeUndefined();
    expect(setupCode(old)).toContain('hub = PrimeHub()');
    const full = withSecond({ ...defaultLego('ev3'), board: { model: 'esp32', modules: ['line8'] } });
    expect(LegoSectionSchema.parse(JSON.parse(JSON.stringify(full)))).toEqual(full);
    // A mesma peça não fica nas duas centrais
    const twice = sanitizeLego({ ...full, second: { ports: { A: 'motor_left', D: 'motor_tool' }, code: '' }, ports: { B: 'motor_left' } });
    expect(twice.second!.ports).toEqual({ D: 'motor_tool' });
  });

  it.each(HUB_LIST)('%s: as duas centrais rodam juntas e conversam', async (hub) => {
    useLegoStore.setState({ config: defaultLego(hub), touched: false });
    useLegoStore.getState().loadProgram('twoHubs');
    const { config } = useLegoStore.getState();
    expect(Object.values(config.second!.ports)).toEqual(['motor_tool']);
    const { out, robot, end, start } = await driveLego(config, 20, false);
    expect(robot.brains[0].python.status).toEqual({ state: 'done' });
    expect(robot.status.state).toBe('running');
    expect(out).toEqual(['O braço está embaixo', 'O braço está em cima']);
    expect(Math.abs(start.posMm[2] - end.posMm[2] - 50)).toBeLessThan(20);
    expect(robot.armDeg).toBeLessThan(8);
  }, 40_000);

  it('o erro diz em qual central está, e a porta é conferida em cada uma', () => {
    const lego = withSecond(defaultLego('spike'));
    const robot = new LegoRobot({ ...lego, second: { ports: {}, code: 'from pybricks.pupdevices import Motor\nfrom pybricks.parameters import Port\nm = Motor(Port.A)\n' } }, () => {});
    robot.step({ line: [], distanceCm: 500, pose: { xMm: 0, zMm: 0, yawRad: 0 }, seed: 1 }, 1 / 60);
    expect(robot.status).toMatchObject({ state: 'error', brain: 2, line: 3 });
  });

  it.each(HUB_LIST)('%s: a barra de 8 sensores dá a volta na pista', async (hub) => {
    useLegoStore.setState({ config: { ...defaultLego(hub), track: 'oval_speed' }, touched: false });
    useLegoStore.getState().loadProgram('board');
    const { config } = useLegoStore.getState();
    const { end, status } = await driveLego({ ...config, track: defaultLego().track }, 60);
    expect(status.state).toBe('running');
    expect(end.lapCount).toBe(1);
  }, 60_000);

  it('os lasers medem a parede do corredor, e sensor que falta explica o que fazer', async () => {
    const base: LegoSection = { ...defaultLego('spike'), ports: { A: 'motor_left', B: 'motor_right', F: 'board' }, board: { model: 'pico', modules: ['tof_left', 'tilt'] } };
    const { out, status } = await driveLego({ ...base, code: `${setupCode(base)}\nprint(placa.left(), placa.tilt())\nplaca.right()\n` }, 3, false);
    expect(out[0]).toMatch(/^\d+ 0$/);
    expect(status).toMatchObject({ state: 'error' });
    expect((status as { message: string }).message).toContain('Distância a laser, à direita');
  }, 20_000);
});

describe('estrutura do zero', () => {
  beforeEach(() => {
    useLegoStore.setState({ config: defaultLego('spike'), touched: false, past: [], future: [] });
    for (const port of ['C', 'D'] as const) useLegoStore.getState().plug(port, null);
  });
  const beam = (piece: LegoExtra['piece'], at: LegoExtra['at'], turn?: LegoExtra['turn']): LegoExtra => ({ piece, at, ...(turn && { turn }) });

  it('avisa o que falta prender, e as vigas da equipe resolvem', () => {
    const { adjust } = useLegoStore.getState();
    adjust({ bare: true, extras: [], moves: {} });
    const bare = layoutRobot(useLegoStore.getState().config);
    expect(bare.beams).toEqual([]);
    expect(bare.grams).toBeGreaterThan(200);
    expect(bare.issues).toEqual(['Falta prender com vigas: Motor esquerdo.', 'Falta prender com vigas: Motor direito.', 'Falta prender com vigas: Esfera de apoio de trás.']);
    // Uma viga atravessada em cima dos motores, duas ao longo e uma coluna até a esfera
    adjust({ extras: [beam('beam11', [0, 44, 20], [0, 1, 0]), beam('beam5', [0, 44, 52]), beam('beam2', [0, 34, 76], [1, 0, 0])] });
    expect(layoutRobot(useLegoStore.getState().config).issues).toEqual([]);
    useLegoStore.getState().undoBuild();
    useLegoStore.getState().undoBuild();
    expect(layoutRobot(useLegoStore.getState().config).beams.length).toBeGreaterThan(3);
  });

  it('sem as vigas de fábrica, o hub e os sensores vão mais longe', () => {
    const { adjust, movePick } = useLegoStore.getState();
    movePick('hub', [0, 100, 0]);
    expect(useLegoStore.getState().config.build!.moves!.hub).toEqual([0, 40, 0]);
    adjust({ bare: true });
    movePick('hub', [0, 60, 0]);
    expect(useLegoStore.getState().config.build!.moves!.hub).toEqual([0, 100, 0]);
  });

  it('a placa usa uma porta livre e sai dela', () => {
    const { toggleBoard, toggleSecond } = useLegoStore.getState();
    toggleBoard();
    expect(useLegoStore.getState().config.ports.F).toBe('board');
    expect(useLegoStore.getState().config.code).toContain('placa = Board(Port.F)');
    toggleBoard();
    expect(devicesOf(useLegoStore.getState().config)).not.toContain('board');
    toggleSecond();
    expect(useLegoStore.getState().config.code).toContain('hub = PrimeHub(broadcast_channel=1, observe_channels=[2])');
    toggleSecond();
    expect(useLegoStore.getState().config.code).toContain('hub = PrimeHub()');
  });
});
