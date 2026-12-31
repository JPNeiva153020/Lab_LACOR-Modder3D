import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { LEGO_PIECES } from '@lacor/schema';
import { PIECES, PIECE_GROUPS } from '../apps/web/src/lego/pieces.js';
import { WHEELS, layoutRobot } from '../apps/web/src/lego/parts.js';
import { defaultLego } from '../apps/web/src/lego/config.js';
import { LegoKit, buildPiece, buildWheel } from '../apps/web/src/scene/legoParts.js';

describe('caixa de peças do EV3 e do SPIKE', () => {
  it('tem mais de 70 peças, sem nome repetido, e todo tipo tem alguma', () => {
    expect(LEGO_PIECES.length).toBeGreaterThan(70);
    expect(Object.keys(PIECES).sort()).toEqual([...LEGO_PIECES].sort());
    expect(new Set(LEGO_PIECES.map((id) => PIECES[id].name)).size).toBe(LEGO_PIECES.length);
    for (const group of PIECE_GROUPS) expect(LEGO_PIECES.some((id) => PIECES[id].group === group)).toBe(true);
  });

  it.each(LEGO_PIECES)('%s: o desenho tem o tamanho da ficha e fica centrado', (id) => {
    const { size, grams } = PIECES[id];
    const box = new THREE.Box3().setFromObject(buildPiece(new LegoKit(), id, '#0a93b8'), true);
    const [drawn, middle] = [box.getSize(new THREE.Vector3()).toArray(), box.getCenter(new THREE.Vector3()).toArray()];
    size.forEach((mm, k) => {
      expect(Math.abs(drawn[k] - mm), `eixo ${'xyz'[k]}: ${drawn[k].toFixed(1)} em vez de ${mm}`).toBeLessThan(2.6);
      expect(Math.abs(middle[k]), `centro em ${'xyz'[k]}`).toBeLessThan(1.6);
    });
    expect(grams).toBeGreaterThan(0);
    const layout = layoutRobot({ ...defaultLego('spike'), build: { extras: [{ piece: id, at: [0, 200, 0] }] } });
    expect(layout.grams).toBeCloseTo(layoutRobot(defaultLego('spike')).grams + grams, 3);
  });

  it('as rodas de um kit servem no outro', () => {
    for (const hub of ['spike', 'ev3'] as const) {
      expect(Object.keys(WHEELS[hub]).sort()).toEqual(['w43', 'w56', 'w69', 'w88']);
      for (const [id, { diameter, width }] of Object.entries(WHEELS[hub])) {
        const size = new THREE.Box3().setFromObject(buildWheel(new LegoKit(), hub, id as 'w56', diameter, width), true).getSize(new THREE.Vector3());
        expect(Math.abs(size.y - diameter)).toBeLessThan(1.5);
      }
    }
  });
});
