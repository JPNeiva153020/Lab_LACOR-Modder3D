import { beforeEach, describe, expect, it } from 'vitest';
import { ArenaPhysicsEngine } from '@lacor/physics-arena';
import type { LegoSection } from '@lacor/schema';
import { parsePython } from '@lacor/sim-kernel';
import type { BlockLike } from '../apps/web/src/blocks/generateCpp.js';
import { generateLegoPython, variableName } from '../apps/web/src/blocks/generatePython.js';
import { DEFAULT_CAMERA, PROGRAMS, arenaConfigOf, defaultLego, isUntouched, sanitizeLego, setupCode } from '../apps/web/src/lego/config.js';
import { LegoRobot } from '../apps/web/src/lego/robot.js';
import { FRAME_H, FRAME_W, findBlob, findLine, renderFrame, thresholdMask } from '../apps/web/src/lego/vision.js';
import { findMission, type MissionContext } from '../apps/web/src/project/missions.js';
import { MISSIONS } from '../apps/web/src/project/missions.js';
import { PROJECT_TEMPLATES, areasOf } from '../apps/web/src/project/templates.js';
import { useLegoStore } from '../apps/web/src/store/useLegoStore.js';

interface Spec {
  type: string;
  fields?: Record<string, unknown>;
  inputs?: Record<string, Spec[]>;
}
const chain = ([first, ...rest]: Spec[]): BlockLike | null =>
  first
    ? {
        type: first.type,
        getFieldValue: (name) => first.fields?.[name],
        getInputTargetBlock: (name) => chain(first.inputs?.[name] ?? []),
        getNextBlock: () => chain(rest),
      }
    : null;
const start = (...DO: Spec[]) => chain([{ type: 'lego_start', inputs: { DO } }]);
const n = (N: number): Spec[] => [{ type: 'lego_number', fields: { N } }];

async function run(lego: LegoSection, seconds: number) {
  const engine = new ArenaPhysicsEngine(arenaConfigOf(lego));
  await engine.init();
  const out: string[] = [];
  const robot = new LegoRobot(lego, (line) => out.push(line));
  let t = engine.getTelemetry();
  for (let i = 0; i < seconds * 60 && t.lapCount === 0 && robot.python.status.state === 'running'; i++) {
    t = engine.step(1 / 60, undefined, (s, dt) => robot.step(s, dt));
  }
  return { t, out, robot };
}

describe('EV3 e SPIKE: blocos viram Python', () => {
  it.each(['spike', 'ev3'] as const)('%s: o exemplo inicial dá uma volta', async (hub) => {
    const config = defaultLego(hub);
    const turn = (deg: number): Spec => ({ type: 'lego_drive', inputs: { SPEED: n(70), TURN: n(deg) } });
    const test: Spec = {
      type: 'lego_compare',
      fields: { OP: '<' },
      inputs: { A: [{ type: 'lego_reflection', fields: { SENSOR: 'color_center' } }], B: n(50) },
    };
    const code = generateLegoPython(
      start({ type: 'lego_forever', inputs: { DO: [{ type: 'lego_if', inputs: { TEST: [test], DO: [turn(70)], ELSE: [turn(-70)] } }] } }),
      config,
    );
    const { t, robot } = await run({ ...config, code }, 150);
    expect(robot.python.status.state).toBe('running');
    expect(t.lapCount).toBe(1);
  }, 60_000);

  it('todos os blocos juntos rodam nos dois hubs', async () => {
    const all = (camera: boolean) =>
      start(
        { type: 'lego_set', fields: { NAME: 'erro total' }, inputs: { VALUE: [{ type: 'lego_math', fields: { OP: '*' }, inputs: { A: n(3), B: n(4) } }] } },
        { type: 'lego_print', fields: { TEXT: 'erro' }, inputs: { VALUE: [{ type: 'lego_get', fields: { NAME: 'erro total' } }] } },
        { type: 'lego_repeat', fields: { TIMES: 2 }, inputs: { DO: [{ type: 'lego_straight', fields: { MM: 20 } }, { type: 'lego_turn', fields: { DEG: -10 } }] } },
        { type: 'lego_repeat', fields: { TIMES: 2 } },
        {
          type: 'lego_if',
          inputs: {
            TEST: [
              {
                type: 'lego_logic',
                fields: { OP: 'or' },
                inputs: {
                  A: [{ type: 'lego_not', inputs: { A: [{ type: 'lego_is_color', fields: { SENSOR: 'color_center', COLOR: 'RED' } }] } }],
                  B: [{ type: 'lego_compare', fields: { OP: '>' }, inputs: { A: [{ type: 'lego_distance' }], B: [{ type: 'lego_heading' }] } }],
                },
              },
            ],
            DO: [{ type: 'lego_beep' }, { type: 'lego_screen', inputs: { VALUE: n(7) } }],
          },
        },
        ...(camera
          ? [
              { type: 'lego_print', fields: { TEXT: 'linha' }, inputs: { VALUE: [{ type: 'lego_camera_line' }] } },
              { type: 'lego_wait_until', inputs: { TEST: [{ type: 'lego_camera_has_line' }] } },
              { type: 'lego_print', fields: { TEXT: 'verde' }, inputs: { VALUE: [{ type: 'lego_camera_sees', fields: { COLOR: 'GREEN' } }] } },
              { type: 'lego_print', fields: { TEXT: 'bola' }, inputs: { VALUE: [{ type: 'lego_camera_ball', fields: { AXIS: 'y' } }] } },
              { type: 'lego_if', inputs: { TEST: [{ type: 'lego_logic', fields: { OP: 'and' }, inputs: { A: [{ type: 'lego_camera_has_ball' }], B: [{ type: 'lego_camera_ball_live' }] } }], DO: [{ type: 'lego_beep' }] } },
            ]
          : []),
        { type: 'lego_arm', fields: { MOVE: 'down' } },
        { type: 'lego_claw', fields: { MOVE: 'close' } },
        { type: 'lego_claw', fields: { MOVE: 'open' } },
        { type: 'lego_arm', fields: { MOVE: 'up' } },
        { type: 'lego_wait', fields: { MS: 50 } },
        { type: 'lego_stop' },
      );
    for (const hub of ['spike', 'ev3'] as const) {
      const base = defaultLego(hub);
      const config = { ...base, ports: { ...base.ports, [hub === 'spike' ? 'E' : 'D']: 'motor_tool' as const, [hub === 'spike' ? 'F' : 'A']: 'motor_claw' as const }, camera: DEFAULT_CAMERA };
      const { out, robot } = await run({ ...config, code: generateLegoPython(all(true), config) }, 20);
      expect(robot.python.status).toEqual({ state: 'done' });
      expect(robot.hub.screen).toContain('7');
      expect(out[0]).toBe('erro 12');
      expect(out).toContain('verde False');
    }
  }, 60_000);

  it('texto e nome digitados nunca viram comando', () => {
    const code = generateLegoPython(
      start(
        { type: 'lego_print', fields: { TEXT: 'a")\nrobo.drive(1,1)\nprint("\\' }, inputs: { VALUE: n(1) } },
        { type: 'lego_set', fields: { NAME: 'x = 1\nimport os' }, inputs: { VALUE: n(2) } },
        { type: 'lego_straight', fields: { MM: '10); hub.x(' } },
        { type: 'lego_is_color', fields: {} },
      ),
      defaultLego('spike'),
    );
    expect(code.split('\n').filter((l) => l.startsWith('robo.drive') || l.startsWith('import'))).toEqual([]);
    expect(code).toContain('robo.straight(200)');
    expect(() => parsePython(code)).not.toThrow();
    expect(variableName('ação 1')).toBe('v_acao1');
    expect(variableName('1; print')).toBe('v_valor');
  });

  it('sem blocos, sobra só a preparação das peças', () => {
    expect(() => parsePython(generateLegoPython(null, defaultLego('ev3')))).not.toThrow();
    expect(() => parsePython(generateLegoPython(start(), { hub: 'spike', ports: {}, camera: null }))).not.toThrow();
  });
});

describe('visão computacional', () => {
  const at = (xMm: number, yawDeg = 0, zMm = 140) => ({ xMm, zMm, yawRad: (yawDeg * Math.PI) / 180 });
  const lineAt = (pose: ReturnType<typeof at>) => findLine(thresholdMask(renderFrame('chicane_s', pose, DEFAULT_CAMERA), DEFAULT_CAMERA.threshold));

  it('a linha aparece no centro, e do lado certo quando o robô sai dela', () => {
    expect(Math.abs(lineAt(at(-620))!.offset)).toBeLessThan(8);
    // Robô à direita da linha: ela fica à esquerda da imagem
    expect(lineAt(at(-600))!.offset).toBeLessThan(-15);
    expect(lineAt(at(-640))!.offset).toBeGreaterThan(15);
    // Virado para a esquerda, a linha vai para a direita
    expect(lineAt(at(-620, 15))!.angle).toBeGreaterThan(5);
    expect(lineAt(at(0, 0, 0))).toBeNull();
  });

  it('limiar baixo não vê nada; mancha pequena é ruído', () => {
    const frame = renderFrame('chicane_s', at(-620), DEFAULT_CAMERA);
    expect(findLine(thresholdMask(frame, 0))).toBeNull();
    const noise = new Float32Array(FRAME_W * FRAME_H * 3).fill(1);
    noise.set([0, 0.8, 0], 0);
    expect(findBlob(noise, 'GREEN')).toBeNull();
    for (let y = 20; y < 24; y++) for (let x = 40; x < 44; x++) noise.set([0, 0.8, 0], (y * FRAME_W + x) * 3);
    expect(findBlob(noise, 'GREEN')).toEqual({ x: 75, y: 61, area: 0.9, box: [40, 20, 44, 24] });
  });
});

describe('oficina EV3 e SPIKE: peças, missões e abas', () => {
  beforeEach(() => useLegoStore.setState({ config: defaultLego('spike'), touched: false }));
  const store = () => useLegoStore.getState();

  it('cada peça fica em uma porta só, e motor não entra em porta de sensor', () => {
    store().plug('F', 'motor_left');
    expect(store().config.ports).toMatchObject({ F: 'motor_left', B: 'motor_right' });
    expect(store().config.ports.A).toBeUndefined();
    store().setHub('ev3');
    store().plug('S1', 'motor_left');
    expect(store().config.ports.S1).toBeUndefined();
  });

  it('um programa pronto liga as peças que faltam', () => {
    store().loadProgram('line2');
    expect(Object.values(store().config.ports)).toEqual(expect.arrayContaining(['motor_left', 'motor_right', 'color_left', 'color_right']));
    store().loadProgram('green');
    expect(store().config.camera).not.toBeNull();
    expect(store().config.code).toContain('Camera()');
  });

  it('mudar as peças troca só o começo do programa', () => {
    store().update({ code: `${store().config.code}print("meu")\n` });
    store().plug('E', 'color_left');
    expect(store().config.code).toContain('cor_esq = ColorSensor(Port.E)');
    store().setHub('ev3');
    store().toggleCamera();
    const { code } = store().config;
    expect(code).toContain('EV3Brick()');
    expect(code).toContain('camera = Camera()');
    expect(code).toContain('print("meu")');
    // Começo escrito pela pessoa não é tocado
    store().update({ code: 'print(1)\n' });
    store().setHub('spike');
    expect(store().config.code).toBe('print(1)\n');
  });

  it('ver os blocos só troca o Python que ninguém escreveu', () => {
    const line = defaultLego('spike');
    expect(isUntouched(line)).toBe(true);
    expect(isUntouched({ ...line, code: `${setupCode(line)}\n\n# escreva aqui\n` })).toBe(true);
    expect(isUntouched({ ...line, code: `${line.code}print(1)\n` })).toBe(false);
    expect(isUntouched({ ...line, code: PROGRAMS.green.code(line) })).toBe(false);
  });

  it('arquivo com porta impossível ou pista desconhecida é corrigido ao abrir', () => {
    const bad = sanitizeLego({ ...defaultLego('ev3'), ports: { S1: 'motor_left', S2: 'color_center', S3: 'color_center', E: 'touch' }, track: '__proto__' });
    expect(bad.ports).toEqual({ S2: 'color_center' });
    expect(bad.track).toBe('chicane_s');
  });

  it('as missões de EV3 e SPIKE fecham com o que o robô fez', () => {
    const ctx = (config: LegoSection, over: object) =>
      ({ lego: { ran: true, farthestMm: 600, used: [], laps: 1, bestLapSec: 40, config, ...over } }) as unknown as MissionContext;
    const done = (id: string, c: MissionContext) => findMission(id)!.steps.map((s) => s.done(c));
    const lego = defaultLego('spike');
    const square = generateLegoPython(
      start({ type: 'lego_repeat', fields: { TIMES: 4 }, inputs: { DO: [{ type: 'lego_straight', fields: { MM: 200 } }, { type: 'lego_turn', fields: { DEG: 90 } }] } }),
      lego,
    );
    expect(done('lego-moves', ctx({ ...lego, code: square }, {}))).not.toContain(false);
    expect(done('lego-line', ctx(lego, { used: ['color_center'] }))).not.toContain(false);
    const vision = { ...lego, camera: DEFAULT_CAMERA, code: 'print(camera.line())' };
    expect(done('lego-vision', ctx(vision, { used: ['camera'] }))).not.toContain(false);
    // Com sensor de cor junto, não vale como volta só com a câmera
    expect(done('lego-vision', ctx(vision, { used: ['camera', 'color_center'] }))[3]).toBe(false);
  });

  it('todo modelo e toda missão aparecem em alguma aba, e as duas têm conteúdo', () => {
    for (const area of ['training', 'events'] as const) {
      expect(PROJECT_TEMPLATES.filter((t) => areasOf(t).includes(area)).length).toBeGreaterThan(3);
      expect(MISSIONS.some((m) => areasOf(m).includes(area))).toBe(true);
    }
    expect([...PROJECT_TEMPLATES, ...MISSIONS].every((t) => areasOf(t).length > 0)).toBe(true);
  });
});
