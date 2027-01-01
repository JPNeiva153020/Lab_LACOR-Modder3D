import { describe, expect, it } from 'vitest';
import type { CircuitPartInstance } from '@lacor/schema';
import { CATALOG_BY_ID, CATALOG_COMPONENTS } from '@lacor/catalog';
import { findFreeSpot } from '../apps/web/src/store/freeSpot.js';

const place = (componentId: string, positionMm: [number, number], id: string): CircuitPartInstance => ({
  instanceId: id,
  componentId,
  label: id,
  positionMm,
  rotationDeg: 0,
  attrs: {},
});

describe('espaço livre na bancada', () => {
  it('usa o ponto pedido quando ele está vazio', () => {
    expect(findFreeSpot([], 'board.arduino.uno', [0, 0])).toEqual([0, 0]);
  });

  it('nenhuma peça do catálogo nasce em cima de outra', () => {
    const parts: CircuitPartInstance[] = [];
    for (const c of [...CATALOG_COMPONENTS, ...CATALOG_COMPONENTS]) {
      parts.push(place(c.id, findFreeSpot(parts, c.id, [0, 55]), `p${parts.length}`));
    }
    const overlaps: string[] = [];
    for (let i = 0; i < parts.length; i++) {
      for (let j = i + 1; j < parts.length; j++) {
        const a = CATALOG_BY_ID[parts[i].componentId].physical.dimensionsMm;
        const b = CATALOG_BY_ID[parts[j].componentId].physical.dimensionsMm;
        const dx = Math.abs(parts[i].positionMm[0] - parts[j].positionMm[0]);
        const dz = Math.abs(parts[i].positionMm[1] - parts[j].positionMm[1]);
        if (dx < (a.width + b.width) / 2 && dz < (a.depth + b.depth) / 2) overlaps.push(`${parts[i].componentId} × ${parts[j].componentId}`);
      }
    }
    expect(overlaps).toEqual([]);
  }, 30_000);
});
