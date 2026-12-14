import { describe, expect, it } from 'vitest';
import { CATALOG_BY_ID, LACOR_PRESETS } from '@lacor/catalog';
import {
  UnionFind,
  buildNetlist,
  makePinKey,
  runErc,
  generatePrePowerChecklist,
} from '../index.js';

describe('@lacor/circuit-core', () => {
  it('merges and queries disjoint sets accurately with UnionFind', () => {
    const uf = new UnionFind();
    uf.union('a', 'b');
    uf.union('b', 'c');
    expect(uf.connected('a', 'c')).toBe(true);
    expect(uf.connected('a', 'd')).toBe(false);
  });

  it('connects breadboard column rows a-e internally while isolating a-e from f-j', () => {
    const parts = [
      {
        instanceId: 'bb1',
        componentId: 'base.breadboard.400',
        label: 'BB1',
        positionMm: [0, 0] as [number, number],
        rotationDeg: 0 as const,
        attrs: {},
      },
      {
        instanceId: 'uno1',
        componentId: 'board.arduino.uno',
        label: 'U1',
        positionMm: [-80, 0] as [number, number],
        rotationDeg: 0 as const,
        attrs: {},
      },
    ];
    const wires = [
      {
        id: 'w1',
        from: { partId: 'uno1', pinId: '5V' },
        to: { partId: 'bb1', pinId: 'a5' },
        color: '#ef4444',
      },
    ];
    const netlist = buildNetlist(parts, wires, CATALOG_BY_ID);
    const netA5 = netlist.pinToNetId[makePinKey('bb1', 'a5')];
    const netE5 = netlist.pinToNetId[makePinKey('bb1', 'e5')];
    const netF5 = netlist.pinToNetId[makePinKey('bb1', 'f5')];
    expect(netA5).toBeDefined();
    expect(netA5).toBe(netE5);
    expect(netF5).not.toBe(netA5);
  });

  it('validates preset-blink-safe with 0 critical issues and ~13.6 mA through the 220 Ohm LED', () => {
    const preset = LACOR_PRESETS.find((p) => p.id === 'preset-blink-safe')!;
    const report = runErc(preset.circuit.parts, preset.circuit.wires, CATALOG_BY_ID);
    expect(report.summary.critical).toBe(0);
    expect(report.summary.warning).toBe(0);
    expect(report.ledStates['led_1'].burning).toBe(false);
    expect(report.ledStates['led_1'].currentMa).toBeCloseTo(13.6, 1);
  });

  it('detects LED without resistor (burn) and MG995 high current on MCU 5V in preset-led-burn', () => {
    const preset = LACOR_PRESETS.find((p) => p.id === 'preset-led-burn')!;
    const report = runErc(preset.circuit.parts, preset.circuit.wires, CATALOG_BY_ID);
    const codes = report.issues.map((i) => i.code);
    expect(codes).toContain('ERC_LED_NO_RESISTOR');
    expect(codes).toContain('ERC_HIGH_CURRENT_ON_MCU');
    expect(report.partAlerts['led_1']).toBe('burn');
    expect(report.ledStates['led_1'].burning).toBe(true);
  });

  it('detects real MNR 2026 faults: 5V vs 3.3V SHT31 mismatch, IOREF misuse and Heltec GPIO17 OLED', () => {
    const preset = LACOR_PRESETS.find((p) => p.id === 'preset-mnr-level-mismatch')!;
    const report = runErc(preset.circuit.parts, preset.circuit.wires, CATALOG_BY_ID);
    const codes = report.issues.map((i) => i.code);
    expect(codes).toContain('ERC_LOGIC_LEVEL_MISMATCH');
    expect(codes).toContain('ERC_IOREF_MISUSE');
    expect(codes).toContain('ERC_RESERVED_PIN');
    expect(report.summary.critical).toBeGreaterThanOrEqual(2);
  });

  it('detects direct 5V to GND short circuit and generates pre-power checklist', () => {
    const preset = LACOR_PRESETS[0];
    const shortWire = {
      id: 'w_short',
      from: { partId: 'uno_1', pinId: '5V' },
      to: { partId: 'uno_1', pinId: 'GND_1' },
      color: '#ff0000',
    };
    const report = runErc(
      preset.circuit.parts,
      [...preset.circuit.wires, shortWire],
      CATALOG_BY_ID,
    );
    expect(report.issues.some((i) => i.code === 'ERC_SHORT_POWER_GND')).toBe(true);

    const md = generatePrePowerChecklist(preset, report, CATALOG_BY_ID);
    expect(md).toContain('# Checklist Pré-Energização');
    expect(md).toContain('Curto-circuito direto');
  });
});
