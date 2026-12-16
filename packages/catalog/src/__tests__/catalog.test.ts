import { describe, expect, it } from 'vitest';
import {
  CATALOG_COMPONENTS,
  CATALOG_BY_ID,
  LACOR_PRESETS,
  getResistorColorBands,
  formatResistance,
  calculateTotalMassGrams,
} from '../index.js';

describe('@lacor/catalog', () => {
  it('contains all 21 detailed V1 components with valid physical dimensions and mass', () => {
    expect(CATALOG_COMPONENTS).toHaveLength(21);
    for (const comp of CATALOG_COMPONENTS) {
      expect(comp.physical.dimensionsMm.width).toBeGreaterThan(0);
      expect(comp.physical.dimensionsMm.depth).toBeGreaterThan(0);
      expect(comp.physical.dimensionsMm.height).toBeGreaterThan(0);
      expect(comp.physical.massGrams).toBeGreaterThan(0);
      expect(comp.pins.length).toBeGreaterThan(0);
    }
  });

  it('has unique pin IDs within every component', () => {
    for (const comp of CATALOG_COMPONENTS) {
      const ids = comp.pins.map((p) => p.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('computes accurate 4-band resistor colors for 220 Ohm and 10 kOhm', () => {
    const b220 = getResistorColorBands(220);
    expect(b220.map((b) => b.name)).toEqual(['Vermelho', 'Vermelho', 'Marrom', 'Dourado']);
    expect(formatResistance(220)).toBe('220 Ω');

    const b10k = getResistorColorBands(10000);
    expect(b10k.map((b) => b.name)).toEqual(['Marrom', 'Preto', 'Laranja', 'Dourado']);
    expect(formatResistance(10000)).toBe('10 kΩ');
  });

  it('validates all LACOR presets reference existing catalog components and pins', () => {
    expect(LACOR_PRESETS).toHaveLength(7);
    for (const preset of LACOR_PRESETS) {
      const partMap = new Map(preset.circuit.parts.map((p) => [p.instanceId, p]));
      for (const part of preset.circuit.parts) {
        expect(CATALOG_BY_ID[part.componentId]).toBeDefined();
      }
      for (const wire of preset.circuit.wires) {
        const fromPart = partMap.get(wire.from.partId);
        const toPart = partMap.get(wire.to.partId);
        expect(fromPart).toBeDefined();
        expect(toPart).toBeDefined();
        const fromManifest = CATALOG_BY_ID[fromPart!.componentId];
        const toManifest = CATALOG_BY_ID[toPart!.componentId];
        expect(fromManifest.pins.some((p) => p.id === wire.from.pinId)).toBe(true);
        expect(toManifest.pins.some((p) => p.id === wire.to.pinId)).toBe(true);
      }
      expect(calculateTotalMassGrams(preset.circuit.parts)).toBeGreaterThan(20);
    }
  });
});
