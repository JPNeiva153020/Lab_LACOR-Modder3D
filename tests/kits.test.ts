import { describe, expect, it } from 'vitest';
import { LACOR_PRESETS } from '@lacor/catalog';
import { benchFor } from '../apps/web/src/challenges/bench.js';
import { ALL_CHALLENGES } from '../apps/web/src/challenges/scenes.js';
import { kitFor, shoppingCsv, type KitSource } from '../apps/web/src/parts/kits.js';
import { MASTER_LIST, searchModels } from '../apps/web/src/parts/masterList.js';

const preset = (id: string): KitSource => {
  const { parts, wires } = LACOR_PRESETS.find((p) => p.id === id)!.circuit;
  return { parts, wires: wires.length };
};
const keyOf = (name: string) => MASTER_LIST.find((m) => m.name === name)!.key;

describe('kits por projeto', () => {
  it('soma as peças, desconta o armário e multiplica pelas equipes', () => {
    const uno = MASTER_LIST.find((m) => m.componentId === 'board.arduino.uno')!;
    const lines = kitFor([preset('preset-termometro-lcd')], 3, { [uno.key]: 2, 'display.lcd1602': 5, [keyOf('Jumper macho-fêmea')]: 40 });
    const line = (id: string) => lines.find((l) => l.id === id)!;
    expect(line('board.arduino.uno')).toMatchObject({ need: 3, have: 2, missing: 1 });
    expect(line('display.lcd1602')).toMatchObject({ need: 3, have: 5, missing: 0 });
    expect(line('sensor.dht22')).toMatchObject({ need: 3, have: 0, missing: 3 });
    expect(line('jumper')).toMatchObject({ need: 21, missing: 0 });
    // O que falta vem primeiro
    expect(lines.map((l) => l.missing > 0)).toEqual([...lines.map((l) => l.missing > 0)].sort((a, b) => Number(b) - Number(a)));
  });

  it('um kit para vários projetos usa o maior pedido, e não a soma', () => {
    const lines = kitFor([preset('preset-termometro-lcd'), preset('preset-relogio-digital'), preset('preset-cofre-teclado')], 1, {});
    expect(lines.find((l) => l.id === 'board.arduino.uno')!.need).toBe(1);
    expect(lines.find((l) => l.id === 'display.lcd1602')!.need).toBe(1);
    expect(lines.find((l) => l.id === 'module.rtc')!.need).toBe(1);
  });

  it('LED conta por cor, e resistor lista os valores', () => {
    const lines = kitFor([preset('preset-blink-safe')], 2, { [keyOf('LED verde')]: 10 });
    expect(lines.find((l) => l.id === 'indicator.led.5mm:red')).toMatchObject({ name: 'LED vermelho', have: 0 });
    expect(lines.find((l) => l.id === 'passive.resistor.tht')!.detail).toMatch(/^2 de 220/);
  });

  it('os 500 projetos reais têm kit, e cada peça é achada no inventário', () => {
    const lines = kitFor(ALL_CHALLENGES.map((c) => {
      const { parts, links } = benchFor(c, c.sensors.map((s) => ({ part: s.part, spot: s.spots[0] })));
      return { parts, wires: links.length };
    }), 1, {});
    expect(lines.length).toBeGreaterThan(25);
    for (const l of lines) expect(searchModels(l.find).length, l.name).toBeGreaterThan(0);
  });

  it('a lista de compra só leva o que falta', () => {
    const csv = shoppingCsv('Teste', 1, kitFor([preset('preset-fita-led')], 1, { 'board.arduino.uno': 1 }));
    expect(csv).toContain('NeoPixel');
    expect(csv).not.toContain('Arduino Uno');
  });
});
