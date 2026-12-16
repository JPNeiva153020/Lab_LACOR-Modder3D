import { describe, expect, it } from 'vitest';
import { WireSchema, type CircuitPartInstance } from '@lacor/schema';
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

  it('auto-couples THT resistor and LED placed directly onto breadboard holes without extra pin wires', () => {
    // Breadboard at [0,0]: col 10 x = -13.97, col 14 x = -3.81, col 15 x = -1.27; row e z = -3.81
    // Resistor at [-13.97, -3.81] -> A at -19.05 (e8), B at -8.89 (e12)
    // LED at [-7.62, -3.81] -> ANODE at -8.89 (e12, SAME col 12 as Resistor B!), CATHODE at -6.35 (e13)
    const parts: CircuitPartInstance[] = [
      {
        instanceId: 'bb1',
        componentId: 'base.breadboard.400',
        label: 'BB1',
        positionMm: [0, 0],
        rotationDeg: 0,
        attrs: {},
      },
      {
        instanceId: 'uno1',
        componentId: 'board.arduino.uno',
        label: 'U1',
        positionMm: [-90, 0],
        rotationDeg: 0,
        attrs: {},
      },
      {
        instanceId: 'r1',
        componentId: 'passive.resistor.tht',
        label: 'R1',
        positionMm: [-13.97, -3.81],
        rotationDeg: 0,
        attrs: { resistanceOhms: 220 },
      },
      {
        instanceId: 'd1',
        componentId: 'indicator.led.5mm',
        label: 'D1',
        positionMm: [-7.62, -3.81],
        rotationDeg: 0,
        attrs: { color: 'red' },
      },
    ];
    // Wires only plug into breadboard row 'a' holes (a8 and a13); R1:B and D1:ANODE share col 12!
    const wires = [
      {
        id: 'w_in',
        from: { partId: 'uno1', pinId: 'D13' },
        to: { partId: 'bb1', pinId: 'a8' },
        color: '#f59e0b',
      },
      {
        id: 'w_out',
        from: { partId: 'bb1', pinId: 'a13' },
        to: { partId: 'uno1', pinId: 'GND_3' },
        color: '#1f2937',
      },
    ];
    const report = runErc(parts, wires, CATALOG_BY_ID);
    expect(report.summary.critical).toBe(0);
    expect(report.summary.warning).toBe(0);
    expect(report.ledStates['d1'].burning).toBe(false);
    expect(report.ledStates['d1'].currentMa).toBeCloseTo(13.6, 1);
  });

  it('validates WireSchema with and without optional waypoints', () => {
    const plain = WireSchema.parse({
      id: 'w_plain',
      from: { partId: 'uno_1', pinId: 'D13' },
      to: { partId: 'bb_1', pinId: 'a8' },
      color: '#38bdf8',
    });
    expect(plain.waypoints).toBeUndefined();

    const routed = WireSchema.parse({
      id: 'w_routed',
      from: { partId: 'uno_1', pinId: 'D13' },
      to: { partId: 'bb_1', pinId: 'a8' },
      color: '#38bdf8',
      waypoints: [
        [-66.16, -14],
        [22.95, -14],
      ],
    });
    expect(routed.waypoints).toHaveLength(2);
  });

  it('validates preset-robot-drive with 0 critical and 0 warning issues', () => {
    const preset = LACOR_PRESETS.find((p) => p.id === 'preset-robot-drive')!;
    expect(preset).toBeDefined();
    const report = runErc(preset.circuit.parts, preset.circuit.wires, CATALOG_BY_ID);
    expect(report.summary.critical).toBe(0);
    expect(report.summary.warning).toBe(0);
  });

  it('detects DC Motor TT wired directly to MCU GPIO (ERC_MOTOR_DIRECT_GPIO)', () => {
    const parts: CircuitPartInstance[] = [
      {
        instanceId: 'uno_1',
        componentId: 'board.arduino.uno',
        label: 'Uno',
        positionMm: [-60, 0],
        rotationDeg: 0,
        attrs: {},
      },
      {
        instanceId: 'motor_1',
        componentId: 'actuator.motor.tt',
        label: 'Motor TT',
        positionMm: [40, 0],
        rotationDeg: 0,
        attrs: {},
      },
    ];
    const wires = [
      {
        id: 'w1',
        from: { partId: 'uno_1', pinId: 'D5' },
        to: { partId: 'motor_1', pinId: 'M_POS' },
        color: '#ef4444',
      },
      {
        id: 'w2',
        from: { partId: 'uno_1', pinId: 'GND_1' },
        to: { partId: 'motor_1', pinId: 'M_NEG' },
        color: '#1f2937',
      },
    ];
    const report = runErc(parts, wires, CATALOG_BY_ID);
    expect(report.issues.some((i) => i.code === 'ERC_MOTOR_DIRECT_GPIO')).toBe(true);
    expect(report.summary.critical).toBeGreaterThanOrEqual(1);
  });

  it('detects HC-SR04 ECHO (5V) wired directly to 3.3V Heltec GPIO4 (ERC_HCSR04_ECHO_3V3)', () => {
    const parts: CircuitPartInstance[] = [
      {
        instanceId: 'heltec_1',
        componentId: 'board.heltec.lora32_v3',
        label: 'Heltec V3',
        positionMm: [-50, 0],
        rotationDeg: 0,
        attrs: {},
      },
      {
        instanceId: 'us_1',
        componentId: 'sensor.hcsr04',
        label: 'HC-SR04',
        positionMm: [30, 0],
        rotationDeg: 0,
        attrs: { distanceCm: 25 },
      },
    ];
    const wires = [
      {
        id: 'w_echo',
        from: { partId: 'us_1', pinId: 'ECHO' },
        to: { partId: 'heltec_1', pinId: 'GPIO4' },
        color: '#38bdf8',
      },
    ];
    const report = runErc(parts, wires, CATALOG_BY_ID);
    expect(report.issues.some((i) => i.code === 'ERC_HCSR04_ECHO_3V3')).toBe(true);
    expect(report.summary.critical).toBeGreaterThanOrEqual(1);
  });

  it('validates all 3 new robot presets (Drone MDF, Line Follower V2, Mini-Sumo V2) with 0 critical and 0 warnings', () => {
    for (const id of ['preset-drone-quad-mdf', 'preset-line-follower-v2', 'preset-sumo-500g-v2']) {
      const preset = LACOR_PRESETS.find((p) => p.id === id);
      expect(preset, `Missing preset ${id}`).toBeDefined();
      const report = runErc(preset!.circuit.parts, preset!.circuit.wires, CATALOG_BY_ID);
      expect(report.summary.critical, `${id} critical: ${JSON.stringify(report.issues)}`).toBe(0);
      expect(report.summary.warning, `${id} warnings: ${JSON.stringify(report.issues)}`).toBe(0);
    }
  });

  it('flags FA-130 direct GPIO, missing decoupling cap, and reversed electrolytic capacitor polarity', () => {
    const parts: CircuitPartInstance[] = [
      {
        instanceId: 'uno_1',
        componentId: 'board.arduino.uno',
        label: 'Uno',
        positionMm: [-60, 0],
        rotationDeg: 0,
        attrs: {},
      },
      {
        instanceId: 'fa_1',
        componentId: 'actuator.motor.fa130',
        label: 'FA-130',
        positionMm: [40, 0],
        rotationDeg: 0,
        attrs: {},
      },
    ];
    const directWires = [
      { id: 'w1', from: { partId: 'uno_1', pinId: 'D5' }, to: { partId: 'fa_1', pinId: 'M_POS' }, color: '#ef4444' },
      { id: 'w2', from: { partId: 'uno_1', pinId: 'GND_1' }, to: { partId: 'fa_1', pinId: 'M_NEG' }, color: '#1f2937' },
    ];
    const r1 = runErc(parts, directWires, CATALOG_BY_ID);
    expect(r1.issues.some((i) => i.code === 'ERC_MOTOR_DIRECT_GPIO')).toBe(true);
    expect(r1.issues.some((i) => i.code === 'ERC_MOTOR_NO_DECOUPLING_CAP')).toBe(true);

    // Reversed electrolytic capacitor on LiPo 2S rail
    const revParts: CircuitPartInstance[] = [
      {
        instanceId: 'lipo_1',
        componentId: 'power.battery.lipo2s',
        label: 'LiPo 2S',
        positionMm: [-40, 0],
        rotationDeg: 0,
        attrs: {},
      },
      {
        instanceId: 'cap_1',
        componentId: 'passive.capacitor.electrolytic',
        label: 'C1 470uF',
        positionMm: [20, 0],
        rotationDeg: 0,
        attrs: {},
      },
    ];
    const revWires = [
      { id: 'wr1', from: { partId: 'lipo_1', pinId: 'VCC_7V4' }, to: { partId: 'cap_1', pinId: 'NEG' }, color: '#ef4444' },
      { id: 'wr2', from: { partId: 'lipo_1', pinId: 'GND' }, to: { partId: 'cap_1', pinId: 'POS' }, color: '#1f2937' },
    ];
    const r2 = runErc(revParts, revWires, CATALOG_BY_ID);
    expect(r2.issues.some((i) => i.code === 'ERC_POLARITY_REVERSED')).toBe(true);
  });
});
