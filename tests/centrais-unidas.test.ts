import { beforeEach, describe, expect, it } from 'vitest';
import { LEGO_PIECES, type LegoExtra, type LegoSection } from '@lacor/schema';
import { defaultLego, withSecond } from '../apps/web/src/lego/config.js';
import { crosses, newExtra, pieceBody, snapAt, touches } from '../apps/web/src/lego/joints.js';
import { bodiesOf, layoutRobot } from '../apps/web/src/lego/parts.js';
import { PIECES, pieceBoxes, pieceHoles, piecePegs } from '../apps/web/src/lego/pieces.js';
import { raceIssue } from '../apps/web/src/race/run.js';
import { useLegoStore } from '../apps/web/src/store/useLegoStore.js';

const store = () => useLegoStore.getState();
const layout = () => layoutRobot(store().config);

describe.each(['spike', 'ev3'] as const)('%s: duas centrais em um robô só', (hub) => {
  const open = (arm: boolean) => {
    const base = defaultLego(hub);
    const second = withSecond(base);
    useLegoStore.setState({ config: arm ? { ...second, second: { ...second.second!, ports: { A: 'motor_tool' } } } : second, touched: false, past: [], future: [] });
  };
  it.each([false, true])('já saem presas por vigas de fábrica (com braço: %s), em qualquer lugar para onde vão', (arm) => {
    open(arm);
    const alone = layoutRobot({ ...store().config, second: null }).beams.length;
    expect(layout().beams.length).toBeGreaterThan(alone);
    expect(layout().hub2Held).toBeGreaterThanOrEqual(2);
    expect(layout().issues).toEqual([]);
    for (const hub2 of [[8, 0, 0], [-16, 8, 0], [0, 16, 8]] as Array<[number, number, number]>) {
      useLegoStore.setState((s) => ({ config: { ...s.config, build: { moves: { hub2 } } } }));
      expect(layout().hub2Held, String(hub2)).toBeGreaterThan(0);
    }
  });

  it.each([false, true])('na montagem do zero, só contam como unidas com vigas entre elas (com braço: %s)', (arm) => {
    open(arm);
    store().adjust({ bare: true, extras: [], moves: {} });
    expect(layout().hub2Held).toBe(0);
    expect(layout().issues).toContain('Falta prender com vigas: Segunda central e bateria.');
    expect(raceIssue({ id: 'x', name: 'x', lego: store().config })).toMatch(/Segunda central/);
    store().fastenHubs();
    expect(layout().hub2Held).toBeGreaterThanOrEqual(2);
    expect(layout().issues.filter((i) => /central|atravessa|solta/.test(i))).toEqual([]);
    // Longe demais, o botão traz de volta e prende
    store().adjust({ extras: [], moves: { hub2: [90, 160, 130] } });
    expect(layout().hub2Held).toBe(0);
    store().fastenHubs();
    expect(layout().hub2Held).toBeGreaterThanOrEqual(2);
  });

  it('pôr a segunda central na montagem do zero já traz as vigas', () => {
    useLegoStore.setState({ config: { ...defaultLego(hub), build: { bare: true } }, touched: false });
    store().toggleSecond();
    expect(layout().hub2Held).toBeGreaterThanOrEqual(2);
    expect(store().config.build!.extras!.length).toBeGreaterThanOrEqual(2);
  });
});

describe('o que segura e o que só encosta', () => {
  it('um contrapeso entre as centrais não as une', () => {
    const lego: LegoSection = { ...withSecond(defaultLego('spike')), build: { bare: true } };
    const [one, two] = ['hub', 'hub2'].map((slot) => layoutRobot(lego).parts.find((p) => p.slot === slot)!);
    const gap = two.at[1] - two.size[1] / 2 - (one.at[1] + one.size[1] / 2);
    expect(gap).toBe(8);
    const at: LegoExtra['at'] = [0, one.at[1] + one.size[1] / 2 + 4, one.at[2]];
    const held = (piece: LegoExtra['piece']) => layoutRobot({ ...lego, build: { bare: true, extras: [{ piece, at }] } }).hub2Held;
    expect(held('weight25')).toBe(0);
    expect(held('beam7')).toBe(1);
  });

  it('pino e eixo entram no furo, e em nenhum outro lugar', () => {
    const beam = pieceBody({ piece: 'beam5', at: [0, 50, 0] });
    const pin = (x: number, y: number, z: number) => pieceBody({ piece: 'pin2', at: [x, y, z], turn: [1, 0, 0] });
    expect(crosses(pin(0, 54, 8), beam)).toBe(false);
    expect(touches(pin(0, 54, 8), beam)).toBe(true);
    expect(crosses(pin(0, 54, 4), beam)).toBe(true);
    // O vão do quadro é livre; a borda não
    const frame = pieceBody({ piece: 'frame7', at: [0, 50, 0] });
    expect(crosses(pieceBody({ piece: 'beam3', at: [0, 50, 0] }), frame)).toBe(false);
    expect(crosses(pieceBody({ piece: 'beam3', at: [16, 50, 0] }), frame)).toBe(true);
    // Engrenagens na distância certa se tocam sem se atravessar
    const gear = (y: number) => pieceBody({ piece: 'gear24', at: [0, y, 0] });
    expect(crosses(gear(50), gear(74))).toBe(false);
    expect(touches(gear(50), gear(74))).toBe(true);
  });

  it('o ímã leva até o furo mais perto, sem entrar na outra peça', () => {
    const beam = pieceBody({ piece: 'beam5', at: [0, 50, 0] });
    expect(snapAt('beam5', [2, 57, 13], undefined, [beam])).toEqual([0, 58, 16]);
    expect(snapAt('pin2', [1, 55, 9], [1, 0, 0], [beam])).toEqual([0, 54, 8]);
    expect(snapAt('beam5', [0, 90, 0], undefined, [beam])).toBeNull();
  });
});

describe('caixa de peças', () => {
  it('passa de 200 peças, e quase todas se ligam por furo, pino ou eixo', () => {
    expect(LEGO_PIECES.length).toBeGreaterThan(200);
    const joined = LEGO_PIECES.filter((id) => pieceHoles(id).length > 0 || piecePegs(id));
    expect(joined.length).toBeGreaterThan(150);
    for (const id of LEGO_PIECES) {
      const { size } = PIECES[id];
      for (const b of pieceBoxes(id)) for (const k of [0, 1, 2]) expect(Math.abs(b.at[k]) + b.size[k] / 2, id).toBeLessThan(size[k] / 2 + 1.8);
      for (const h of pieceHoles(id)) for (const k of [0, 1, 2]) expect(Math.abs(h.at[k]), id).toBeLessThanOrEqual(size[k] / 2);
    }
  });

  it.each(LEGO_PIECES.filter((id) => pieceHoles(id).length > 0 || piecePegs(id)))('%s encaixa em uma viga presa ao robô', (piece) => {
    const lego: LegoSection = { ...defaultLego('spike'), build: { extras: [{ piece: 'beam15', at: [0, 150, 20] }, { piece: 'beam15', at: [0, 158, 20], turn: [0, 0, 1] }, { piece: 'beam15', at: [0, 150, 84], turn: [1, 1, 0] }] } };
    const bodies = bodiesOf(layoutRobot(lego), lego).slice(-60);
    const near = layoutRobot(lego).parts.find((p) => p.extra === 0)!;
    const made = newExtra(piece, bodies, near);
    const body = pieceBody(made);
    expect(bodies.some((b) => crosses(body, b))).toBe(false);
    expect(bodies.some((b) => touches(body, b))).toBe(true);
  });
});

describe('ímã na montagem', () => {
  beforeEach(() => useLegoStore.setState({ config: { ...defaultLego('spike'), build: { extras: [{ piece: 'beam5', at: [0, 120, 20] }, { piece: 'beam5', at: [0, 140, 20] }] } }, past: [], future: [] }));
  it('arrastar com ímã encaixa, e sem ele a peça fica onde foi solta', () => {
    store().movePick(1, [3, -11, 2], true);
    expect(store().config.build!.extras![1].at).toEqual([0, 128, 20]);
    store().movePick(1, [3, 3, 2]);
    expect(store().config.build!.extras![1].at).toEqual([3, 131, 22]);
    expect(store().snapPick(1)).toBe(true);
    expect(store().config.build!.extras![1].at).toEqual([0, 128, 20]);
  });
});
