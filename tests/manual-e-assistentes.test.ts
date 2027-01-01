import { afterEach, describe, expect, it } from 'vitest';
import { runErc } from '@lacor/circuit-core';
import { CATALOG_BY_ID } from '@lacor/catalog';
import { LEGO_PIECES, type LegoSection } from '@lacor/schema';
import type { LabSnapshot } from '../apps/web/src/ai/context.js';
import { AGENTS } from '../apps/web/src/guide/agents.js';
import { search, suggest, tipsOf } from '../apps/web/src/guide/answer.js';
import { allPieceTopics, liveTopics } from '../apps/web/src/guide/live.js';
import { TOPICS } from '../apps/web/src/guide/topics.js';
import type { GuideContext } from '../apps/web/src/guide/types.js';
import { useGuideStore } from '../apps/web/src/guide/useGuideStore.js';
import { DEFAULT_CAMERA, defaultLego, withSecond } from '../apps/web/src/lego/config.js';
import { layoutRobot } from '../apps/web/src/lego/parts.js';
import { circuitManual, colorName } from '../apps/web/src/manual/circuitManual.js';
import { legoManual, realBeams } from '../apps/web/src/manual/legoManual.js';
import { useLegoStore } from '../apps/web/src/store/useLegoStore.js';

const withPorts = (hub: 'spike' | 'ev3', extra: LegoSection['ports']): LegoSection => {
  const base = defaultLego(hub);
  return { ...base, ports: { ...base.ports, ...extra } };
};
const robots: Array<[string, LegoSection]> = [
  ['SPIKE de fábrica', defaultLego('spike')],
  ['EV3 de fábrica', defaultLego('ev3')],
  ['SPIKE com garra', withPorts('spike', { E: 'motor_tool', F: 'motor_claw' })],
  ['EV3 com câmera', { ...defaultLego('ev3'), camera: { ...DEFAULT_CAMERA } }],
  ['SPIKE com placa', withPorts('spike', { F: 'board' })],
  ['duas centrais SPIKE', withSecond(defaultLego('spike'))],
  ['duas centrais EV3', withSecond(defaultLego('ev3'))],
  ['SPIKE do zero', { ...defaultLego('spike'), build: { bare: true, extras: [{ piece: 'beam9', at: [0, 120, 0], turn: [0, 0, 0] }, { piece: 'pin2', at: [200, 200, 200], turn: [0, 0, 0] }] as never } }],
  ['EV3 com peças a mais', { ...defaultLego('ev3'), build: { extras: [{ piece: 'beam9', at: [0, 300, 0], turn: [0, 0, 0] }] as never } }],
];

describe('manual do robô', () => {
  it.each(robots)('%s: cada parte entra em um passo só, e nenhuma fica de fora', (_name, lego) => {
    const layout = layoutRobot(lego);
    const manual = legoManual(lego, layout);
    const shown = manual.steps.flatMap((s) => s.show);
    expect(new Set(shown).size).toBe(shown.length);
    layout.beams.forEach((_, i) => expect(shown).toContain(`beam:${i}`));
    layout.parts.forEach((p, i) => {
      if (p.kind !== 'structure' && p.kind !== 'battery') expect(shown, `${p.kind} ${p.spec.name}`).toContain(`part:${i}`);
    });
    const cables = Object.keys(lego.ports).length + Object.keys(lego.second?.ports ?? {}).length;
    expect(shown.filter((id) => id.startsWith('cable'))).toHaveLength(cables);
    for (const s of manual.steps) {
      expect(s.show.length).toBeGreaterThan(0);
      expect(`${s.title}${s.text}${s.say}`).not.toMatch(/undefined|NaN|null/);
      for (const r of s.rows) expect(Number.isInteger(r.count) && r.count > 0 && Boolean(r.piece ?? r.sample), r.name).toBe(true);
    }
    const count = (rows: { count: number }[]) => rows.reduce((n, r) => n + r.count, 0);
    expect(count(manual.pieces)).toBe(count(manual.steps.flatMap((s) => s.rows)));
  });

  it('a central só vem depois do esqueleto, e os cabos por último', () => {
    const titles = legoManual(defaultLego('spike')).steps.map((s) => s.title);
    expect(titles[0]).toBe('Os dois motores');
    expect(titles.indexOf('O esqueleto do robô')).toBeLessThan(titles.indexOf('A central SPIKE'));
    expect(titles.at(-1)).toBe('Os cabos');
  });

  it('avisa quando uma peça não encosta em nada', () => {
    expect(legoManual(robots[7][1]).warnings[0]).toMatch(/não est(á|ão) presa/);
    expect(legoManual(defaultLego('spike')).warnings).toEqual([]);
  });

  it('só pede vigas que existem, e emenda com três furos', () => {
    expect(realBeams(8)).toEqual({ sizes: [9], spare: 1 });
    expect(realBeams(15)).toEqual({ sizes: [15], spare: 0 });
    for (let n = 2; n <= 60; n++) {
      const { sizes, spare } = realBeams(n);
      expect(sizes.reduce((a, b) => a + b) - 3 * (sizes.length - 1) - spare).toBe(n);
      expect(spare).toBeGreaterThanOrEqual(0);
    }
  });

  it('separa o que não vem na caixa do kit', () => {
    const { pieces } = legoManual(withPorts('spike', { A: 'motor_left', E: 'motor_tool', F: 'motor_claw' }));
    const medium = pieces.filter((p) => p.key.startsWith('motor_medium'));
    expect(medium.find((p) => p.source === 'kit')?.count ?? 0).toBeLessThanOrEqual(2);
    expect(pieces.some((p) => p.key.endsWith('+') && p.source === 'buy')).toBe(true);
  });
});

const part = (instanceId: string, componentId: string) => ({ instanceId, componentId, label: instanceId, positionMm: [0, 0] as [number, number], rotationDeg: 0 as const, attrs: {} });
const parts = [part('uno', 'board.arduino.uno'), part('led', 'indicator.led.5mm')];
const wires = [
  { id: 'sinal', from: { partId: 'uno', pinId: 'D13' }, to: { partId: 'led', pinId: 'ANODE' }, color: '#22c55e' },
  { id: 'terra', from: { partId: 'led', pinId: 'CATHODE' }, to: { partId: 'uno', pinId: 'GND_1' }, color: '#1f2937' },
];

describe('manual do circuito', () => {
  it('peças, depois GND, e cada fio uma vez', () => {
    const { steps } = circuitManual(parts, wires);
    const shown = steps.flatMap((s) => s.show);
    expect([...shown].sort()).toEqual(['part:led', 'part:uno', 'wire:sinal', 'wire:terra']);
    expect(shown.indexOf('wire:terra')).toBeLessThan(shown.indexOf('wire:sinal'));
    expect(steps.flatMap((s) => s.links).every((l) => l.from && l.to && l.colorName)).toBe(true);
  });
  it('circuito com erro grave avisa antes de montar, e a bateria vem depois das peças', () => {
    const direct = [wires[1], { ...wires[0], from: { partId: 'uno', pinId: '5V' } }];
    const { issues } = runErc(parts, direct, CATALOG_BY_ID);
    expect(issues.some((i) => i.severity === 'CRITICAL')).toBe(true);
    expect(circuitManual(parts, direct, issues).warnings[0]).toMatch(/Não monte ainda/);
    const battery = Object.values(CATALOG_BY_ID).find((c) => /LiPo/.test(c.name))!;
    expect(circuitManual([part('bat', battery.id), ...parts], []).steps.at(-1)?.title).toBe('A energia');
  });
  it('bancada vazia não quebra e a cor tem nome', () => {
    expect(circuitManual([], []).steps).toEqual([]);
    expect(colorName('#ef4444')).toBe('vermelho');
    expect(colorName('#1f2937')).toBe('preto');
  });
});

const context = (over: Partial<LabSnapshot> = {}, rest: Partial<GuideContext> = {}): GuideContext => {
  const lego = over.lego ?? defaultLego('spike');
  return {
    snap: { tab: 'lego', parts: [], wires: [], issues: [], firmware: '', lego, legoRun: { output: [], error: null }, section: null, ...over },
    layout: layoutRobot(lego),
    pick: null,
    building: false,
    manual: null,
    ...rest,
  };
};
afterEach(() => useGuideStore.getState().clear());

describe('assistentes sem chave', () => {
  const all = [...TOPICS, ...allPieceTopics()];
  it('toda dúvida tem nome próprio e vai da pista ao como fazer', () => {
    expect(new Set(all.map((t) => t.id)).size).toBe(all.length);
    expect(allPieceTopics()).toHaveLength(LEGO_PIECES.length);
    for (const c of [context(), context({ tab: 'electronics', parts, wires })]) {
      for (const topic of all) {
        const tips = tipsOf(topic, c);
        expect(tips.length, topic.id).toBeGreaterThanOrEqual(2);
        expect(tips.join(' '), topic.id).not.toMatch(/undefined|NaN|null|\[object/);
      }
    }
  });
  it('cada assistente sempre tem o que oferecer, em qualquer aba', () => {
    for (const tab of ['lego', 'electronics', 'cad', 'assembly', 'arena'] as const) {
      const c = context({ tab });
      for (const agent of AGENTS) {
        expect(suggest(agent.id, c, new Set()).length, `${tab} ${agent.id}`).toBe(5);
        expect(agent.hello(c)).not.toMatch(/undefined|NaN/);
      }
    }
  });

  it('a peça escolhida, o erro do programa e o aviso da montagem viram perguntas prontas', () => {
    const lego = { ...defaultLego('spike'), build: { extras: [{ piece: 'worm', at: [0, 300, 0], turn: [0, 0, 0] }] as never } };
    const c = context({ lego, legoRun: { output: [], error: 'linha 4: não conheço o nome x' } }, { pick: 0, building: true });
    const asks = liveTopics(c).map((t) => t.ask);
    expect(asks).toContain('Para que serve: rosca sem fim?');
    expect(asks).toContain('Por que o meu programa parou?');
    expect(asks.some((a) => a.startsWith('Como resolvo'))).toBe(true);
    expect(suggest('montagem', c, new Set())[0].id).toBe('peca-worm');
    for (const t of liveTopics(c)) expect(tipsOf(t, c).length).toBeGreaterThanOrEqual(2);
  });
  it('o aviso da verificação elétrica vira pergunta', () => {
    const { issues } = runErc(parts, wires, CATALOG_BY_ID);
    const c = context({ tab: 'electronics', parts, wires, issues });
    const live = liveTopics(c);
    expect(live.some((t) => t.agent === 'eletronica' && t.ask.startsWith('O que é este aviso'))).toBe(true);
  });

  it.each([
    ['meu robo sai da linha na curva', 'p-sai'],
    ['ele fica tremendo', 'p-treme'],
    ['como dividir as tarefas da equipe', 'q-papeis'],
    ['o robô cai na subida da rampa', 'm-equilibrio'],
    ['para que serve o resistor', 'e-resistor'],
    ['quero virar 90 graus', 'p-curva'],
    ['meu colega está brigando', 'q-conflito'],
    ['que bateria usar', 'e-bateria'],
    ['o que é pid', 'p-pid'],
    ['para que serve o diferencial', 'peca-differential'],
  ])('acha “%s”', (question, id) => {
    const found = search(question, 'duvidas', context());
    const ids = found.kind === 'answer' ? [found.topic.id] : found.kind === 'maybe' ? found.topics.map((t) => t.id) : [];
    expect(ids).toContain(id);
  });
  it('não inventa: o que não conhece, diz que não sabe', () => {
    for (const q of ['qual a capital da França', 'xyzxyz', '???', 'receita de bolo']) expect(search(q, 'montagem', context()).kind, q).toBe('none');
  });

  it('conversar não muda o projeto, e as pistas saem uma por vez', () => {
    const before = useLegoStore.getState().config;
    const c = context();
    const guide = useGuideStore.getState();
    guide.ask(TOPICS[0], c);
    const turn = () => useGuideStore.getState().turns.at(-1)!;
    expect(turn()).toMatchObject({ from: 'tips', shown: 1 });
    for (let i = 0; i < 9; i++) guide.more(turn().id);
    expect(turn()).toMatchObject({ shown: tipsOf(TOPICS[0], c).length });
    guide.write('como resolvo isso xyzxyz', c);
    expect(useLegoStore.getState().config).toBe(before);
    expect(suggest('montagem', c, useGuideStore.getState().asked).map((t) => t.id)).not.toContain(TOPICS[0].id);
  });
});
