import { Euler, Vector3 } from 'three';
import { beforeEach, describe, expect, it } from 'vitest';
import { LegoSectionSchema, type LegoBuild, type LegoExtra } from '@lacor/schema';
import { arenaConfigOf, defaultLego, setupCode } from '../apps/web/src/lego/config.js';
import { addTurn, extraSize, restingY, turnVec } from '../apps/web/src/lego/freeBuild.js';
import { layoutRobot } from '../apps/web/src/lego/parts.js';
import { useLegoStore } from '../apps/web/src/store/useLegoStore.js';
import { driveLego } from './helpers/lego.js';

const spike = (build: LegoBuild) => ({ ...defaultLego('spike'), build });
/** Em cima do hub do SPIKE. */
const top = (() => {
  const hub = layoutRobot(defaultLego('spike')).parts.find((p) => p.kind === 'hub')!;
  return hub.at[1] + hub.size[1] / 2;
})();
const weight = (at: LegoExtra['at']): LegoExtra => ({ piece: 'weight50', at });

describe('girar peças', () => {
  it('a conta bate com a do desenho 3D, nas 64 posições', () => {
    for (let i = 0; i < 64; i++) {
      const turn: [number, number, number] = [i & 3, (i >> 2) & 3, i >> 4];
      const drawn = new Vector3(1, 2, 3).applyEuler(new Euler(...(turn.map((q) => (q * Math.PI) / 2) as [number, number, number])));
      turnVec([1, 2, 3], turn).forEach((v, k) => expect(v).toBeCloseTo(drawn.getComponent(k), 6));
      for (const axis of [0, 1, 2] as const) {
        const again = [1, 2, 3, 4].reduce((t) => addTurn(t, axis), turn);
        expect(turnVec([1, 2, 3], again)).toEqual(turnVec([1, 2, 3], turn));
      }
    }
    expect(extraSize([8, 8, 56], addTurn([0, 0, 0], 1))).toEqual([56, 8, 8]);
    expect(extraSize([8, 8, 56], addTurn([0, 0, 0], 0))).toEqual([8, 56, 8]);
  });
});

describe('peças soltas', () => {
  it('encostam no que está embaixo e sobem quando estão dentro de outra', () => {
    const block = (y: number, size: number) => ({ at: [0, y, 0] as [number, number, number], size: [20, size, 20] as [number, number, number] });
    const others = [block(10, 20), block(60, 20)];
    expect(restingY(block(100, 10), others)).toBe(75);
    expect(restingY(block(40, 10), others)).toBe(25);
    expect(restingY(block(12, 10), others)).toBe(25);
    // O vão entre as duas tem 30 mm: uma peça de 40 só cabe em cima
    expect(restingY(block(12, 40), others)).toBe(90);
    expect(restingY(block(-50, 10), [])).toBe(5);
  });

  it('entram no peso, no centro de massa e no tamanho da física', () => {
    const plain = layoutRobot(defaultLego('spike'));
    const lego = spike({ extras: [weight([0, top + 6, 40])] });
    const heavy = layoutRobot(lego);
    expect(heavy.grams - plain.grams).toBeCloseTo(50);
    expect(heavy.comMm[1]).toBeGreaterThan(plain.comMm[1]);
    expect(heavy.comMm[2]).toBeGreaterThan(plain.comMm[2]);
    expect(heavy.issues).toEqual([]);
    expect(arenaConfigOf(lego).compiledAssembly!.totalMassGrams).toBe(heavy.grams);
    // Uma viga atravessada na frente aumenta o alcance da batida e a largura
    const wide = layoutRobot(spike({ extras: [{ piece: 'beam15', at: [0, 40, -110], turn: [0, 1, 0] }] }));
    expect(wide.frontMm).toBe(114);
    expect(wide.sizeMm[0]).toBeCloseTo(Math.max(plain.sizeMm[0], 120));
  });

  it('avisa o que não daria para montar de verdade', () => {
    const issues = (extras: LegoExtra[], more: LegoBuild = {}) => layoutRobot(spike({ ...more, extras })).issues.join(' ');
    expect(issues([weight([0, 200, 0])])).toMatch(/está solta/);
    expect(issues([weight([0, top + 1, 20])])).toMatch(/atravessa Hub/);
    expect(issues([weight([0, 2, -200])])).toMatch(/dentro do chão/);
    expect(issues([weight([0, top + 6, 20]), weight([0, top + 18, 20])])).toBe('');
    expect(issues([{ piece: 'beam15', at: [0, top + 4, 130] }, ...Array.from({ length: 10 }, (_, i) => weight([0, top + 14 + 12 * i, 180]))])).toMatch(/tomba para trás/);
    expect(issues([], { moves: { color_center: [0, 40, 60] } })).toMatch(/atravessa/);
  });

  it('nenhum valor estranho de um arquivo quebra o robô', () => {
    const lego = defaultLego('spike');
    const parse = (build: unknown) => LegoSectionSchema.safeParse({ ...lego, build });
    expect(parse({ extras: [{ piece: 'beam7', at: [0, 1e9, 0] }] }).success).toBe(false);
    expect(parse({ extras: [{ piece: 'laser', at: [0, 0, 0] }] }).success).toBe(false);
    expect(parse({ extras: Array(151).fill(weight([0, 0, 0])) }).success).toBe(false);
    expect(parse({ moves: { hub: [0, 0, Number.NaN] } }).success).toBe(false);
    const wild = parse({ moves: { hub: [400, -400, 400], caster: [400, 400, -400] }, extras: [weight([-400, -400, 400])] });
    expect(wild.success).toBe(true);
    const { hub, caster } = Object.fromEntries(layoutRobot(wild.data!).parts.map((p) => [p.kind, p.at]));
    const plain = Object.fromEntries(layoutRobot(lego).parts.map((p) => [p.kind, p.at]));
    expect(hub).toEqual([32, plain.hub[1], plain.hub[2] + 40]);
    expect(caster).toEqual(plain.caster);
  });
});

describe('peças fora do lugar', () => {
  it('o sensor de cor lê onde foi parar', async () => {
    const read = async (build: LegoBuild) => {
      const base = spike(build);
      const { out, status } = await driveLego({ ...base, code: `${setupCode(base)}\nprint(${setupCode(base).match(/^(\w+) = ColorSensor/m)![1]}.reflection())\n` }, 2, false);
      expect(status).toEqual({ state: 'done' });
      return Number(out[0]);
    };
    expect(await read({})).toBeLessThan(35);
    // Para o lado, sai da linha e vê o branco
    expect(await read({ moves: { color_center: [40, 0, 0] } })).toBeGreaterThan(70);
  });

  it('uma peça na frente tapa o sensor de distância', async () => {
    const lego = { ...defaultLego('spike') };
    const free = Object.values(lego.ports).includes('distance') ? lego : { ...lego, ports: { ...lego.ports, F: 'distance' as const } };
    const eye = layoutRobot(free).parts.find((p) => p.kind === 'distance')!;
    const at: LegoExtra['at'] = [0, eye.at[1], eye.at[2] - eye.size[2] / 2 - 84];
    const base = { ...free, build: { extras: [{ piece: 'beam9' as const, at, turn: [0, 1, 0] as [number, number, number] }] } };
    expect(layoutRobot(base).blockedMm).toBe(80);
    const code = `${setupCode(base)}\nprint(${setupCode(base).match(/^(\w+) = UltrasonicSensor/m)![1]}.distance())\n`;
    expect((await driveLego({ ...base, code }, 2, false)).out[0]).toBe('80');
  });
});

describe('edição', () => {
  beforeEach(() => useLegoStore.setState({ config: defaultLego('spike'), past: [], future: [] }));
  const store = () => useLegoStore.getState();

  it('mover, desfazer e refazer guardam o programa da equipe', () => {
    store().update({ code: `${store().config.code}print("meu")\n` });
    const { code } = store().config;
    store().adjust({ extras: [weight([0, top + 6, 20])] });
    store().movePick(0, [8, 0, -8]);
    store().movePick('hub', [100, 0, 4]);
    expect(store().config.build).toEqual({ extras: [weight([8, top + 6, 12])], moves: { hub: [32, 0, 4] } });
    store().undoBuild();
    store().undoBuild();
    expect(store().config.build).toEqual({ extras: [weight([0, top + 6, 20])] });
    store().redoBuild();
    expect(store().config.build!.extras![0].at[0]).toBe(8);
    store().undoBuild();
    store().undoBuild();
    store().undoBuild();
    expect(store().config.build).toBeUndefined();
    expect(store().config.code).toBe(code);
  });
});
