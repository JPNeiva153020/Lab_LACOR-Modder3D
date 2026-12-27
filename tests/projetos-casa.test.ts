import { describe, expect, it } from 'vitest';
import { CATALOG_BY_ID } from '@lacor/catalog';
import { HOUSE_CHALLENGES } from '../apps/web/src/challenges/house.js';
import { isPartKey, useOf } from '../apps/web/src/challenges/parts.js';
import { benchFor, isLinked, toWires } from '../apps/web/src/challenges/bench.js';
import { startTrial } from '../apps/web/src/challenges/trial.js';
import { runErc } from '@lacor/circuit-core';
import { HOUSE_SPOTS } from '../apps/web/src/challenges/places.js';

describe('projetos da Casa', () => {
  it('são de níveis variados e usam peças e lugares que existem', () => {
    expect(new Set(HOUSE_CHALLENGES.map((c) => c.id)).size).toBe(HOUSE_CHALLENGES.length);
    expect(new Set(HOUSE_CHALLENGES.map((c) => c.level)).size).toBe(3);
    for (const c of HOUSE_CHALLENGES) {
      for (const s of c.sensors) {
        expect(s.options, c.id).toContain(s.part);
        expect(new Set(s.options).size, c.id).toBe(3);
        for (const spot of s.spots) expect(HOUSE_SPOTS[spot], c.id).toBeDefined();
      }
      for (const p of c.phases) {
        expect(p.read.length, `${c.id}: ${p.say}`).toBe(c.sensors.length);
        for (const key of Object.keys(p.want)) expect(c.outputs.map((o) => o.part), c.id).toContain(key);
        expect(p.secs, `${c.id}: ${p.say}`).toBeGreaterThan((p.settle ?? 0.7) + 0.2);
      }
      for (const key of [...c.sensors.flatMap((s) => s.options), ...c.outputs.map((o) => o.part)]) {
        expect(isPartKey(key)).toBe(true);
        const use = useOf(key);
        const spec = CATALOG_BY_ID[use.componentId];
        for (const pin of [use.signal, use.ground, use.power].filter((p) => p !== undefined)) expect(spec.pins.map((p) => p.id), key).toContain(pin);
        if (use.attr) expect(Object.keys(spec.defaultAttrs), key).toContain(use.attr);
      }
    }
  });

  it('confere fio por fio e recusa curto-circuito', () => {
    const c = HOUSE_CHALLENGES[0];
    const picks = c.sensors.map((r) => ({ part: r.part, spot: r.spots[0] }));
    const { parts, links } = benchFor(c, picks);
    const wires = toWires(links);
    const linked = (w: typeof wires) => links.filter((l) => isLinked(l, parts, runErc(parts, w, CATALOG_BY_ID).netlist.pinToNetId)).length;
    expect(linked(wires)).toBe(links.length);
    expect(linked(wires.slice(1))).toBe(links.length - 1);
    expect(linked([])).toBe(0);
    const short = { ...wires[0], id: 'curto', from: { partId: 'uno', pinId: '5V' }, to: { partId: 'uno', pinId: 'GND_1' } };
    const start = startTrial(c, picks, { parts, wires: [...wires, short] }, c.solution.cpp);
    expect(start.ok ? '' : start.where).toBe('bench');
  });
});
