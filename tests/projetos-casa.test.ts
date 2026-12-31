import { describe, expect, it } from 'vitest';
import { CATALOG_BY_ID } from '@lacor/catalog';
import { ALL_CHALLENGES, nextChallenge, SCENE_IDS, SCENES, sceneOf } from '../apps/web/src/challenges/scenes.js';
import { BUILD_SCENE } from '../apps/web/src/challenges/sceneBuild.js';
import { isPartKey, useOf } from '../apps/web/src/challenges/parts.js';
import { benchFor, isLinked, toWires } from '../apps/web/src/challenges/bench.js';
import { startTrial } from '../apps/web/src/challenges/trial.js';
import { runErc } from '@lacor/circuit-core';
import { spotsIn } from '../apps/web/src/challenges/places.js';

describe('projetos dos cenários', () => {
  it('são de níveis variados e usam peças e lugares que existem', () => {
    expect(new Set(ALL_CHALLENGES.map((c) => c.id)).size).toBe(ALL_CHALLENGES.length);
    expect(new Set(ALL_CHALLENGES.map((c) => c.level)).size).toBe(3);
    for (const c of ALL_CHALLENGES) {
      for (const s of c.sensors) {
        expect(s.options, c.id).toContain(s.part);
        expect(new Set(s.options).size, c.id).toBe(3);
        for (const spot of s.spots) expect(spotsIn(sceneOf(c)), c.id).toContain(spot);
      }
      for (const p of c.phases) {
        expect(p.read.length, `${c.id}: ${p.say}`).toBe(c.sensors.length);
        for (const key of Object.keys(p.want)) expect(c.outputs.map((o) => o.part), c.id).toContain(key);
        expect(p.secs, `${c.id}: ${p.say}`).toBeGreaterThan((p.settle ?? 0.7) + 0.1);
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
    const c = ALL_CHALLENGES[0];
    const picks = c.sensors.map((r) => ({ part: r.part, spot: r.spots[0] }));
    const { parts, links } = benchFor(c, picks);
    const wires = toWires(links);
    const linked = (w: typeof wires) => links.filter((l) => isLinked(l, parts, runErc(parts, w, CATALOG_BY_ID).netlist.pinToNetId)).length;
    expect(linked(wires)).toBe(links.length);
    expect(linked(wires.slice(1))).toBe(links.length - 1);
    expect(linked([])).toBe(0);
    const short = { ...wires[0], id: 'curto', from: { partId: 'uno', pinId: '5V' }, to: { partId: 'uno', pinId: 'GND_1' } };
    const start = startTrial(c, picks, { parts, wires: [...wires, short] }, c.solution.cpp!);
    expect(start.ok ? '' : start.where).toBe('bench');
  });

  it('cada cenário tem projetos nos três níveis, em ordem, e lugares só dele', () => {
    const spots = SCENE_IDS.flatMap(spotsIn);
    expect(new Set(spots).size).toBe(spots.length);
    for (const id of SCENE_IDS) {
      const { challenges, goals } = SCENES[id];
      const order = ['inicial', 'medio', 'dificil'];
      expect(new Set(challenges.map((c) => c.level)).size, id).toBe(3);
      expect(challenges.map((c) => order.indexOf(c.level)), id).toEqual(challenges.map((c) => order.indexOf(c.level)).sort());
      expect(Object.keys(goals).sort()).toEqual([...order].sort());
      expect(challenges.every((c) => sceneOf(c) === id)).toBe(true);
      expect(nextChallenge(challenges[0])).toBe(challenges[1]);
      expect(nextChallenge(challenges[challenges.length - 1])).toBeUndefined();
    }
  });

  it('o sensor de corrente só recebe o que a peça de 5 A consegue medir', () => {
    for (const c of ALL_CHALLENGES) {
      c.sensors.forEach(({ part }, i) => {
        if (part === 'corrente') for (const p of c.phases) expect(Number(p.read[i]), `${c.id}: ${p.say}`).toBeLessThanOrEqual(5);
      });
    }
  });

  for (const id of SCENE_IDS.filter((s) => s !== 'casa')) {
    it(`a cena em 3D reage a cada acontecimento e a cada aparelho dos projetos: ${SCENES[id].name}`, { timeout: 20_000 }, () => {
      const world = BUILD_SCENE[id]();
      const look = () => {
        const seen: string[] = [];
        world.root.traverse((o) => {
          const m = (o as { material?: { emissiveIntensity?: number; opacity?: number; color?: { getHex: () => number } } }).material;
          seen.push([o.visible, ...o.position.toArray(), o.rotation.x, o.rotation.y, o.rotation.z, o.scale.y, m?.emissiveIntensity, m?.opacity, m?.color?.getHex()].join());
        });
        return seen.join(';');
      };
      for (const c of SCENES[id].challenges) {
        for (const { device, part } of c.outputs) {
          const { house } = c.phases[0];
          world.update(house, {}, 1, 1000);
          const before = look();
          world.update(house, { [device]: part === 'servo' ? 90 : 1 }, 1, 1000);
          expect(look() !== before, `${c.id}: ${device}`).toBe(true);
        }
        const on = Object.fromEntries(c.outputs.map(({ device }) => [device, 1]));
        for (const { house, say } of c.phases) {
          for (const [key, value] of Object.entries(house.fx ?? {})) {
            if (!value) continue;
            // Quem só aparece ou some não tem meio-termo: sem a chave, a pessoa não está ali
            const without = { ...house.fx, [key]: key === 'operador' || key === 'enfermeira' ? undefined : 0 };
            world.update({ ...house, fx: without }, on, 1, 1000);
            const before = look();
            world.update(house, on, 1, 1000);
            expect(look() !== before, `${c.id}: ${say} ${key}`).toBe(true);
          }
        }
      }
    });
  }
});
