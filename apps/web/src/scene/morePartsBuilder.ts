import * as THREE from 'three';
import type { CircuitPartInstance, ComponentManifest } from '@lacor/schema';
import { LEADED_PARTS } from '@lacor/catalog';
import { cyl, pcbPlate, propellerBlade, rbox } from './partShapes.js';

type Vec = [x: number, y: number, z: number];

/** Acabamentos. O resto é a cor. */
type Finish = 'metal' | 'gold' | 'glass' | 'matte';

interface Shape {
  geo: () => THREE.BufferGeometry;
  color: string;
  at: Vec;
  finish?: Finish;
  turn?: Vec;
  /** Luz da peça: acende com o pino do mesmo nome. */
  lamp?: string;
  glow?: string;
}

interface Look {
  /** Cor da placa; sem ela, a peça é só o corpo. */
  board?: string;
  /** Tinta do nome na placa. */
  ink?: string;
  shapes?: Shape[];
  /** Barra de pinos virada para cima; as placas grandes têm soquete. */
  header?: 'pins' | 'socket' | 'none';
}

const TAU = Math.PI * 2;
const box = (w: number, h: number, d: number, color: string, x: number, y: number, z: number, more: Partial<Shape> = {}): Shape => ({ geo: () => rbox(w, h, d), color, at: [x, y + h / 2, z], ...more });
const rod = (r: number, h: number, color: string, x: number, y: number, z: number, more: Partial<Shape> = {}): Shape => ({ geo: () => cyl(r, r, h, 32), color, at: [x, y + h / 2, z], ...more });
const lying = (r: number, length: number, color: string, x: number, y: number, z: number, axis: 'x' | 'z', more: Partial<Shape> = {}): Shape => ({ geo: () => cyl(r, r, length, 32), color, at: [x, y, z], turn: axis === 'x' ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0], ...more });
const dome = (r: number, color: string, x: number, y: number, z: number, more: Partial<Shape> = {}): Shape => ({ geo: () => new THREE.SphereGeometry(r, 28, 14, 0, TAU, 0, Math.PI / 2), color, at: [x, y, z], ...more });

const CHIP = '#1b1f26';
const STEEL = '#cfd6df';
const TOP = 1.6;
const chip = (w: number, d: number, x: number, z: number, h = 1.4) => box(w, h, d, CHIP, x, TOP, z);
const trimmer = (x: number, z: number): Shape[] => [box(6.6, 4.4, 6.6, '#1d4ed8', x, TOP, z), rod(1.5, 0.5, STEEL, x, TOP + 4.4, z, { finish: 'metal' })];
const led = (x: number, z: number, r: number, color: string, lamp: string, glow: string, h = 5): Shape[] => [
  rod(r, h, color, x, TOP, z, { finish: 'glass', lamp, glow }),
  dome(r, color, x, TOP + h, z, { finish: 'glass', lamp, glow }),
];
const terminal = (n: number, x: number, z: number, color = '#2563eb'): Shape[] => [
  box(n * 5.08, 8.5, 7.6, color, x, TOP, z),
  ...Array.from({ length: n }, (_, i) => rod(1.7, 0.4, STEEL, x + (i - (n - 1) / 2) * 5.08, TOP + 8.5, z, { finish: 'metal' })),
];
/** Sirene metálica dos sensores de gás. */
const gasCan = (color: string): Shape[] => [rod(9.4, 4, '#e8e2d2', 0, TOP, -1), rod(8.6, 13, color, 0, TOP + 4, -1, { finish: 'metal' }), dome(8.6, '#8d97a5', 0, TOP + 17, -1, { finish: 'metal' })];
const relays = (count: number, z: number): Shape[] =>
  Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * 17.5).flatMap((x, i) => [
    box(15.4, 15.4, 19, '#1d4ed8', x, TOP, z),
    box(11, 0.2, 12, '#3b6ff0', x, TOP + 15.4, z),
    ...led(x + 5, z + 14.5, 1, '#ef4444', String(i + 1), '#ff2020', 1),
  ]);
/** Corpo em D: redondo atrás e reto na frente. */
const to92 = (): Shape[] => [
  {
    geo: () => {
      const outline = new THREE.Shape();
      outline.absarc(0, 0, 2.4, -0.62, Math.PI + 0.62, false);
      outline.closePath();
      return new THREE.ExtrudeGeometry(outline, { depth: 4.8, bevelEnabled: false, curveSegments: 24 });
    },
    color: CHIP,
    at: [0, 5.4, 0],
    turn: [-Math.PI / 2, 0, 0],
    finish: 'matte',
  },
];
const usb = (x: number, z: number, w = 7.6, d = 9): Shape => box(d, 3.8, w, STEEL, x, TOP, z, { finish: 'metal' });

const DIGIT: Array<[name: string, w: number, d: number, x: number, z: number]> = [
  ['A', 5.4, 1.2, 0.5, -6.2],
  ['B', 1.2, 5, 3.3, -3.2],
  ['C', 1.2, 5, 2.6, 3.2],
  ['D', 5.4, 1.2, -0.6, 6.2],
  ['E', 1.2, 5, -3.5, 3.2],
  ['F', 1.2, 5, -2.9, -3.2],
  ['G', 5.4, 1.2, -0.1, 0],
];

const LOOKS: Record<string, Look> = {
  'board.arduino.nano': { board: '#0b6e99', shapes: [usb(-20, 0, 7.4, 6), { geo: () => rbox(6.8, 1, 6.8), color: CHIP, at: [2, TOP + 0.5, 0], turn: [0, Math.PI / 4, 0] }, box(3.4, 2.4, 4.6, STEEL, 12, TOP, 0, { finish: 'metal' }), box(1, 0.6, 1.8, '#22c55e', 17, TOP, 2)] },
  'board.arduino.mega': { board: '#00878f', header: 'socket', shapes: [box(16, 11, 12, STEEL, -46, TOP, -13, { finish: 'metal' }), box(13.5, 10.8, 9, CHIP, -44, TOP, 15), chip(14, 14, 10, 0, 1.6), rod(3.2, 5.4, STEEL, -24, TOP, 12, { finish: 'metal' }), rod(3.2, 5.4, STEEL, -16, TOP, 12, { finish: 'metal' }), box(5, 2.6, 7.6, STEEL, 46, TOP, 0, { finish: 'metal' }), box(5, 2, 5, STEEL, -34, TOP, 0, { finish: 'metal' })] },
  'board.esp32.devkit': { board: '#15181d', shapes: [box(18, 3.1, 16, STEEL, 13, TOP, 0, { finish: 'metal' }), box(6, 0.3, 16, '#2a2f38', 23, TOP, 0), usb(-24, 0, 7.6, 5.6), chip(5, 5, -8, 3), box(3.4, 1.8, 3.4, STEEL, -20, TOP, -8, { finish: 'metal' }), box(3.4, 1.8, 3.4, STEEL, -20, TOP, 8, { finish: 'metal' })] },
  'board.esp8266.nodemcu': { board: '#15181d', shapes: [box(15, 3, 12, STEEL, 10, TOP, 0, { finish: 'metal' }), box(6, 0.3, 14, '#2a2f38', 20.5, TOP, 0), usb(-22, 0, 7.6, 5.6), chip(5, 4, -8, 3)] },
  'board.rpi.pico': { board: '#0a6b3d', shapes: [usb(-24, 0, 7.6, 5), chip(7, 7, 2, 0, 0.9), box(2, 1.4, 3, '#f1f5f9', -11, TOP, 4), chip(3.4, 3, -11, -4, 0.8), box(1, 0.6, 1.8, '#22c55e', -18, TOP, 5)] },

  'power.battery.9v': { header: 'none', shapes: [box(46, 17, 25.5, '#1f2937', -1, 0, 0), box(12, 17.1, 25.6, '#d4a017', 17, 0, 0), rod(3, 2.6, STEEL, 23, 7, -6, { finish: 'metal', turn: [0, 0, Math.PI / 2] }), rod(3.8, 2.6, STEEL, 23, 7, 6, { finish: 'metal', turn: [0, 0, Math.PI / 2] })] },
  'power.battery.3xaa': { header: 'none', shapes: [box(58, 6, 47, CHIP, 0, 0, 0), ...[-15, 0, 15].flatMap((z, i) => [lying(7.2, 44, '#166534', i % 2 ? 2 : -2, 8.4, z, 'x'), lying(7.25, 7, '#d4a017', i % 2 ? 20 : -20, 8.4, z, 'x')])] },
  'power.battery.18650': { header: 'none', shapes: [box(77, 7, 21, CHIP, 0, 0, 0), lying(9.2, 65, '#0e7490', 0, 10.6, 0, 'x'), lying(5, 66.4, STEEL, 0, 10.6, 0, 'x', { finish: 'metal' })] },
  'power.battery.18650x2': { header: 'none', shapes: [box(77, 7, 41, CHIP, 0, 0, 0), ...[-10, 10].flatMap((z) => [lying(9.2, 65, '#0e7490', 0, 10.6, z, 'x'), lying(5, 66.4, STEEL, 0, 10.6, z, 'x', { finish: 'metal' })])] },
  'power.battery.cr2032': { header: 'pins', board: '#15181d', shapes: [rod(10.4, 3.2, STEEL, 0, TOP, -2, { finish: 'metal' }), box(4, 0.6, 18, STEEL, 0, TOP + 3.2, -3, { finish: 'metal' })] },
  'power.module.mb102': { board: '#15181d', shapes: [box(14, 11, 9, CHIP, -21, TOP, -9), usb(-20, 6, 13, 12), chip(6.5, 3.6, 0, -6, 1.8), chip(6.5, 3.6, 0, 3, 1.8), rod(3.2, 7, '#1e293b', 10, TOP, -8), rod(3.2, 7, '#1e293b', 18, TOP, -8), box(6, 7, 6, '#f1f5f9', 18, TOP, 2)] },
  'power.regulator.lm2596': { board: '#1e3a8a', shapes: [rod(4, 10, STEEL, -15, TOP, -3, { finish: 'metal' }), rod(4, 10, STEEL, 15, TOP, -3, { finish: 'metal' }), box(12, 6.6, 12, '#3f3f46', 3, TOP, -4), chip(10, 9, -7, -5, 4.4), box(4.6, 9.6, 9, '#1d4ed8', 9.4, TOP, -5)] },
  'power.regulator.ams1117': { board: '#1e3a8a', shapes: [chip(6.5, 3.5, 0, -2, 1.7), box(3.2, 1.7, 1.6, '#c08a3e', -8, TOP, -2), box(3.2, 1.7, 1.6, '#c08a3e', 8, TOP, -2)] },

  'actuator.servo.sg90': { header: 'none', shapes: [box(22.5, 22.5, 12.2, '#1d63c4', 0, 0, 0, { finish: 'glass' }), box(32, 2.4, 12.2, '#1d63c4', 0, 15.6, 0), rod(5.9, 4, '#1d63c4', 5.2, 22.5, 0), rod(3, 4, '#1d63c4', -1, 22.5, 0), rod(2.3, 3, '#f8fafc', 5.2, 26.5, 0)] },
  'driver.l9110s': { board: '#9b1c1c', shapes: [chip(5, 4, -7, 2), chip(5, 4, 7, 2), ...terminal(4, 0, -8.4, '#15803d')] },
  'driver.drv8833': { board: '#5b21b6', shapes: [chip(6.4, 5, 0, 0, 1), box(1.8, 0.8, 1, '#c08a3e', 6, TOP, 0), box(1.8, 0.8, 1, '#c08a3e', -6, TOP, 0)] },
  'driver.tb6612': { board: '#9b1c1c', shapes: [chip(7.6, 5.6, 0, 0, 1.2), box(1.6, 1, 2.6, '#c08a3e', -7, TOP, 0), box(1.6, 1, 2.6, '#c08a3e', 7, TOP, 0)] },
  'driver.bts7960': { board: '#1e3a8a', shapes: [...Array.from({ length: 7 }, (_, i) => box(1.4, 24, 26, STEEL, -13.5 + i * 4.5, TOP + 3, 0, { finish: 'metal' })), box(30, 3, 26, STEEL, 0, TOP, 0, { finish: 'metal' }), ...terminal(4, 0, -20, '#15803d')] },
  'driver.a4988': { board: '#9b1c1c', shapes: [chip(5, 5, 1, 0, 1), box(8, 6, 8, STEEL, 1, TOP + 1, 0, { finish: 'metal' }), rod(1.8, 1.6, STEEL, -7.4, TOP, 0, { finish: 'metal' })] },
  'driver.mosfet.irf520': { board: '#9b1c1c', shapes: [box(10, 4.4, 9, CHIP, 9, TOP, 2), box(10, 1.3, 15, STEEL, 9, TOP, 0, { finish: 'metal' }), ...terminal(2, -6, -8, '#15803d'), ...led(-12, 5, 1, '#ef4444', 'on', '#ff2020', 1)] },
  'module.relay.1ch': { board: '#1e3a8a', shapes: [...relays(1, 0).map((s) => ({ ...s, at: [s.at[0] - 2, s.at[1], s.at[2] - (s.lamp ? 8 : 0)] as Vec, ...(s.lamp ? { at: [16, s.at[1], 4] as Vec } : {}) })), ...terminal(3, 0, -9.4, '#2563eb').slice(0, 1).map((s) => ({ ...s, at: [0, s.at[1], -10] as Vec })), chip(6.5, 4.6, 17, -3, 3.4)] },
  'module.relay.2ch': { board: '#1e3a8a', shapes: [...relays(2, 0), ...terminal(6, 0, -15, '#2563eb')] },
  'module.relay.4ch': { board: '#1e3a8a', shapes: [...relays(4, -4), ...terminal(12, 0, -23, '#2563eb')] },
  'actuator.stepper.28byj': { header: 'pins', shapes: [box(33, TOP, 32, '#15803d', 17, 0, 0), rod(14, 19, STEEL, -20, 0, 0, { finish: 'metal' }), box(42, 0.9, 7, STEEL, -20, 18, 0, { finish: 'metal' }), rod(4.4, 1.6, '#aeb7c3', -20, 19, 8, { finish: 'metal' }), rod(2.5, 8, '#d6b24a', -20, 20, 8, { finish: 'metal' }), chip(19, 6.6, 17, -6, 3.6), box(12, 7, 6, '#f1f5f9', 17, TOP, -12.6), ...[0, 1, 2, 3].flatMap((i) => led(10 + i * 4.6, 6, 1.5, '#ef4444', String(i + 1), '#ff2020', 2))] },
  'actuator.motor.nema17': { header: 'none', shapes: [box(42.3, 9, 42.3, STEEL, 0, 0, 0, { finish: 'metal' }), box(42.3, 22, 42.3, '#24282f', 0, 9, 0), box(42.3, 9, 42.3, STEEL, 0, 31, 0, { finish: 'metal' }), rod(11, 2, '#aeb7c3', 0, 40, 0, { finish: 'metal' }), rod(2.5, 22, STEEL, 0, 42, 0, { finish: 'metal' }), ...[-15.5, 15.5].flatMap((x) => [-15.5, 15.5].map((z) => rod(1.6, 0.2, CHIP, x, 40, z))), box(17, 8, 4, '#f1f5f9', 0, 1, 22)] },
  'actuator.motor.vibration': { board: '#15181d', shapes: [chip(3, 1.6, -7, 0, 1.1)] },
  'actuator.fan.l9110': { board: '#1e3a8a', shapes: [chip(5, 4, 8, -5), lying(6, 14, STEEL, -17, 19, 0, 'x', { finish: 'metal' }), box(8, 13, 8, '#111318', -17, TOP, 0)] },
  'actuator.pump.mini': { header: 'none', shapes: [rod(12, 27, '#f1f5f9', -6, 0, 0), rod(9, 4, '#e2e8f0', -6, 27, 0), lying(4, 14, '#f1f5f9', 13, 7, 0, 'x'), lying(2.6, 14.4, '#475569', 13, 7, 0, 'x')] },

  'indicator.led.rgb': { shapes: [rod(2.9, 1, '#f1f5f9', 0, 5, 0, { finish: 'glass' }), rod(2.5, 5.4, '#f8fafc', 0, 6, 0, { finish: 'glass', lamp: 'rgb', glow: '#ffffff' }), dome(2.5, '#f8fafc', 0, 11.4, 0, { finish: 'glass', lamp: 'rgb', glow: '#ffffff' })] },
  'indicator.led.rgb.module': { board: '#15181d', shapes: [rod(2.5, 6, '#f8fafc', 0, TOP, -4, { finish: 'glass', lamp: 'rgb', glow: '#ffffff' }), dome(2.5, '#f8fafc', 0, TOP + 6, -4, { finish: 'glass', lamp: 'rgb', glow: '#ffffff' }), ...[-3, 0, 3].map((x) => box(1.2, 0.6, 2, CHIP, x, TOP, 2.5))] },
  'indicator.traffic.light': { board: '#15181d', shapes: [...led(0, -20, 4, '#dc2626', 'red', '#ff1e1e'), ...led(0, -5.5, 4, '#eab308', 'yellow', '#ffc400'), ...led(0, 9, 4, '#16a34a', 'green', '#22ff55')] },
  'indicator.laser.ky008': { board: '#15181d', shapes: [lying(3.2, 10, '#c8a24a', 0, TOP + 3.2, -8, 'z', { finish: 'gold' }), lying(1.4, 10.4, '#ef4444', 0, TOP + 3.2, -8, 'z', { lamp: 'red', glow: '#ff1010' })] },
  'indicator.buzzer.passive': { board: '#15181d', shapes: [rod(6, 8.4, CHIP, 0, TOP, -3), rod(1.2, 0.2, '#000000', 0, TOP + 8.4, -3)] },
  'display.7seg': { shapes: [box(12.7, 8, 19, '#e2e8f0', 0, 1, 0), box(12.3, 0.2, 18.6, CHIP, 0, 9, 0), ...DIGIT.map(([name, w, d, x, z]) => box(w, 0.4, d, '#4a2b2b', x, 9.2, z, { lamp: name, glow: '#ff2a1a' })), rod(0.8, 0.4, '#4a2b2b', 5, 9.2, 7, { lamp: 'DP', glow: '#ff2a1a' })] },
  'display.lcd1602': { board: '#14532d', shapes: [box(71, 7, 24, CHIP, 0, TOP, 0), box(64.5, 0.3, 16, '#2747d9', 0, TOP + 7, 0), ...[0, 1].flatMap((r) => Array.from({ length: 16 }, (_, i) => box(3, 0.1, 5.4, '#4767ef', -29.2 + i * 3.9, TOP + 7.3, -3.2 + r * 6.4)))] },
  'display.tm1637': { board: '#1e3a8a', shapes: [box(30, 8, 14, '#e2e8f0', 0, TOP, -2), box(29.6, 0.2, 13.6, CHIP, 0, TOP + 8, -2), ...[-10.6, -3.8, 3.8, 10.6].flatMap((x) => DIGIT.map(([, w, d, sx, sz]) => box(w * 0.72, 0.2, d * 0.66, '#7f1d1d', x + sx * 0.72, TOP + 8.2, -2 + sz * 0.66)))] },
  'display.max7219': { board: '#15803d', shapes: [box(32, 8, 32, CHIP, 0, TOP + 4, -8), chip(12, 6, 0, 14, 3), ...Array.from({ length: 64 }, (_, i) => rod(1.5, 0.3, '#5b2323', (i % 8) * 4 - 14, TOP + 12, Math.floor(i / 8) * 4 - 22))] },
  'indicator.neopixel.8': { board: '#15181d', shapes: Array.from({ length: 8 }, (_, i): Shape[] => [box(5, 1.5, 5, '#f8fafc', (i - 3.5) * 6.4, TOP, -1.6), rod(1.7, 0.1, '#fde68a', (i - 3.5) * 6.4, TOP + 1.5, -1.6)]).flat() },

  'sensor.temp.lm35': { shapes: to92() },
  'sensor.temp.tmp36': { shapes: to92() },
  'sensor.temp.ky013': { board: '#15181d', shapes: [dome(1.7, CHIP, 0, TOP + 1.8, -6), rod(1.7, 1.8, CHIP, 0, TOP, -6), box(1.6, 0.6, 3.2, '#334155', 4, TOP, 0)] },
  'sensor.soil': { board: '#111827', ink: '#e5e7eb', shapes: [chip(5, 4, 0, 30), box(6, 0.2, 60, '#2b3444', -4, TOP, -14), box(6, 0.2, 60, '#2b3444', 4, TOP, -14)] },
  'sensor.rain': { board: '#1e40af', shapes: [...Array.from({ length: 9 }, (_, i) => box(33, 0.15, 1.6, STEEL, i % 2 ? 1 : -1, TOP, -23 + i * 4.2, { finish: 'metal' })), ...trimmer(8, 17), chip(4.8, 3.8, -4, 17)] },
  'sensor.water': { board: '#9b1c1c', shapes: Array.from({ length: 5 }, (_, i) => box(1.4, 0.15, 38, STEEL, -6 + i * 3, TOP, -10, { finish: 'metal' })) },
  'sensor.gas.mq2': { board: '#1e3a8a', shapes: gasCan('#b7c0cc') },
  'sensor.gas.mq3': { board: '#1e3a8a', shapes: gasCan('#c2b8a3') },
  'sensor.gas.mq7': { board: '#1e3a8a', shapes: gasCan('#a9b4c4') },
  'sensor.gas.mq135': { board: '#1e3a8a', shapes: gasCan('#bfc6bb') },
  'sensor.flame': { board: '#9b1c1c', shapes: [lying(2.5, 7, '#111318', 0, TOP + 2.5, -17, 'z', { finish: 'glass' }), ...trimmer(0, -4), chip(4.8, 3.8, 0, 6)] },
  'sensor.sound': { board: '#9b1c1c', shapes: [rod(4.8, 6.4, STEEL, 0, TOP, -12, { finish: 'metal' }), rod(3.4, 0.2, '#1f2937', 0, TOP + 6.4, -12), ...trimmer(0, -1), chip(4.8, 3.8, 0, 8)] },
  'sensor.vibration': { board: '#1e3a8a', shapes: [lying(2, 11, '#22c55e', 0, TOP + 2, -9, 'x'), ...trimmer(0, 0), chip(4.8, 3.8, 0, 8.5)] },
  'sensor.tilt': { board: '#15181d', shapes: [lying(2.2, 11, STEEL, 0, TOP + 2.4, -4, 'z', { finish: 'metal' })] },
  'sensor.hall': { board: '#15181d', shapes: [box(4, 3, 1.6, CHIP, 0, TOP + 1, -8), box(1.6, 0.6, 3, '#334155', 4, TOP, 0)] },
  'sensor.reed': { board: '#1e3a8a', shapes: [lying(1.3, 14, '#9fd8c6', 0, TOP + 1.6, -13, 'x', { finish: 'glass' }), ...trimmer(0, -2), chip(4.8, 3.8, 0, 7)] },
  'sensor.touch': { board: '#b91c1c', shapes: [rod(4.4, 0.15, '#7f1d1d', 0, TOP, -1.4)] },
  'sensor.line.single': { board: '#1e3a8a', shapes: [box(5.8, 6, 10, CHIP, 0, TOP, -10), rod(1.5, 0.3, '#93c5fd', 0, TOP + 6, -12.4), rod(1.5, 0.3, '#0b0d10', 0, TOP + 6, -7.6), ...trimmer(0, 1.5), chip(4.8, 3.6, 0, 8.6)] },
  'sensor.optical': { board: '#15181d', shapes: [box(4, 9, 5, CHIP, -4.2, TOP, -4), box(4, 9, 5, CHIP, 4.2, TOP, -4), box(12.4, 2.4, 5, CHIP, 0, TOP, -4)] },
  'sensor.distance.sharp': { header: 'pins', shapes: [box(29.5, 13, 13, CHIP, 0, 0, -2), box(44.5, 3, 7, CHIP, 0, 0, -2), rod(3.6, 0.6, '#3b1f2b', -10, 13, -2), rod(5.2, 0.6, '#2a1b2b', 8, 13, -2)] },
  'sensor.current': { board: '#1e3a8a', shapes: [chip(5, 4, 3, -1), ...terminal(2, -9, -2, '#15803d')] },
  'sensor.voltage': { board: '#1e3a8a', shapes: terminal(2, -7, -3, '#15803d') },
  'sensor.heart': { board: '#15181d', shapes: [rod(5.4, 0.2, '#f1f5f9', 0, TOP, -2), box(2.4, 1, 2.4, '#4ade80', 0, TOP, -2, { finish: 'glass' })] },
  'passive.ldr': { shapes: [rod(2.55, 2, '#d9a441', 0, 4, 0), ...Array.from({ length: 5 }, (_, i) => box(3.2, 0.12, 0.32, '#7c2d12', i % 2 ? 0.35 : -0.35, 6, -1.5 + i * 0.75))] },
  'passive.ntc': { shapes: [{ geo: () => new THREE.SphereGeometry(2.3, 24, 16), color: '#1f2937', at: [0, 5, 0] }] },
  'sensor.force': { header: 'none', shapes: [rod(9, 0.5, '#d6cfb8', 0, 0.4, -20), rod(7, 0.1, '#5b5442', 0, 0.9, -20), box(7, 0.4, 42, '#e8e2cd', 0, 0.4, 7), box(1, 0.1, 40, STEEL, -1.3, 0.8, 7), box(1, 0.1, 40, STEEL, 1.3, 0.8, 7)] },
  'sensor.flex': { header: 'none', shapes: [box(6.6, 0.5, 68, '#7a4a24', 0, 0.4, -2), ...Array.from({ length: 14 }, (_, i) => box(5, 0.1, 2.6, '#d1a56b', 0, 0.9, -33 + i * 4.4))] },

  'input.potentiometer.slide': { board: '#15181d', shapes: [box(74, 7, 9, STEEL, 0, TOP, -2, { finish: 'metal' }), box(62, 0.4, 2, CHIP, 0, 8.6, -2)] },
  'input.trimpot': { shapes: [box(9.5, 5, 9.5, '#1d4ed8', 0, 1.2, 0), rod(2.6, 0.5, '#f1f5f9', 0, 6.2, 0), box(4, 0.3, 0.8, CHIP, 0, 6.6, 0)] },
  'input.encoder': { board: '#15181d', shapes: [box(12, 6.6, 12, STEEL, 0, TOP, -3, { finish: 'metal' }), rod(3.5, 6, STEEL, 0, TOP + 6.6, -3, { finish: 'metal' })] },
  'input.switch.slide': { shapes: [box(8.6, 4.4, 4.4, STEEL, 0, 1, 0, { finish: 'metal' })] },
  'input.switch.limit': { shapes: [box(20, 10, 6.4, CHIP, 0, 1.2, 0), box(1.8, 1.4, 3, '#dc2626', 2.4, 11.2, 0)] },
  'input.button.module': { board: '#15181d', shapes: [box(6, 3.6, 6, CHIP, 0, TOP, -3)] },
  'input.keypad.4x4': { header: 'pins', shapes: [box(69, 0.8, 70, '#1f2937', 0, 0, -3.5), box(20, 0.5, 11, '#374151', 0, 0.1, 35), ...Array.from({ length: 16 }, (_, i) => box(12, 0.5, 11, i % 4 === 3 ? '#b91c1c' : '#1d4ed8', (i % 4) * 15.6 - 23.4, 0.8, Math.floor(i / 4) * 15.6 - 27))] },

  'sensor.dht11': { board: '#15181d', shapes: [box(12, 5.5, 15.5, '#38a5d8', 0, TOP, -4), ...Array.from({ length: 4 }, (_, i) => box(8.6, 0.2, 1.4, '#1f6d94', 0, TOP + 5.5, -9 + i * 3.2))] },
  'sensor.dht22': { header: 'pins', shapes: [box(15.1, 7.7, 25, '#eef2f6', 0, 0, -2), ...Array.from({ length: 6 }, (_, i) => box(11, 0.2, 1.4, '#94a3b8', 0, 7.7, -11 + i * 3))] },
  'sensor.temp.ds18b20': { header: 'none', shapes: [lying(3, 30, STEEL, 0, 3, -10, 'z', { finish: 'metal' }), lying(2.4, 24, CHIP, 0, 3, 15, 'z')] },
  'sensor.imu.mpu6050': { board: '#1e3a8a', shapes: [chip(4, 4, 0, -2, 0.9), chip(2.8, 1.6, 6, 0, 1)] },
  'sensor.compass': { board: '#1e3a8a', shapes: [chip(3, 3, 0, -2, 0.9), chip(2.8, 1.6, -5, -1, 1)] },
  'sensor.pressure.bmp280': { board: '#5b21b6', shapes: [box(2.5, 0.95, 2, STEEL, 0, TOP, -2, { finish: 'metal' })] },
  'sensor.tof.vl53l0x': { board: '#1e3a8a', shapes: [chip(4.4, 2.4, 0, -2.4, 1), box(1, 0.1, 1, '#7c8aa0', -1.2, TOP + 1, -2.4), box(1, 0.1, 1, '#7c8aa0', 1.2, TOP + 1, -2.4)] },
  'sensor.color.tcs34725': { board: '#1e3a8a', shapes: [chip(2.4, 2, 0, 0, 0.7), box(3, 1.4, 3, '#fde68a', 0, TOP, -6)] },
  'sensor.loadcell': { header: 'pins', shapes: [box(80, 12.7, 12.7, '#c3cbd6', 0, 0, -8, { finish: 'metal' }), lying(4.6, 12.9, '#59626f', -4, 6.4, -8, 'z'), lying(4.6, 12.9, '#59626f', 4, 6.4, -8, 'z'), box(24, TOP, 16, '#15803d', -22, 0, 9), chip(10, 4, -22, 7, 1.6)] },
  'sensor.gps': { board: '#1e3a8a', shapes: [box(24, 7, 24, '#c9b48a', -4, TOP, -1), box(12, 0.2, 12, STEEL, -4, TOP + 7, -1, { finish: 'metal' })] },
  'sensor.ir.receiver': { board: '#15181d', shapes: [box(6, 6.4, 4, CHIP, 0, TOP, -6), dome(2.4, CHIP, 0, TOP + 6.4, -6)] },
  'indicator.ir.led': { board: '#15181d', shapes: [lying(2.5, 6, '#c9d8ee', 0, TOP + 2.5, -8, 'z', { finish: 'glass' })] },
  'module.rtc': { board: '#1e3a8a', shapes: [rod(10.2, 5, STEEL, 7, TOP, -1, { finish: 'metal' }), chip(10, 7.4, -11, -2, 2.2)] },
  'module.sd': { board: '#1e3a8a', shapes: [box(14.5, 1.9, 15, STEEL, 0, TOP, -12, { finish: 'metal' }), box(11, 0.8, 5, CHIP, 0, TOP + 0.4, -20.5), chip(5, 4.4, 0, 6)] },
  'module.rfid': { board: '#1e40af', shapes: [chip(5, 5, 0, 14, 0.9), ...[17, 14.5, 12].map((r): Shape => ({ geo: () => new THREE.TorusGeometry(r, 0.4, 6, 4), color: '#7ea2f0', at: [0, TOP, -9], turn: [Math.PI / 2, 0, Math.PI / 4] }))] },
  'module.bluetooth.hc05': { board: '#1e40af', shapes: [box(13, 2.2, 22, '#15803d', 0, TOP, -3), chip(5, 5, 0, 0, 3), box(11, 0.2, 5, '#c08a3e', 0, TOP + 2.2, -11, { finish: 'gold' })] },
  'module.radio.nrf24': { board: '#15181d', shapes: [chip(4, 4, 0, 2, 0.9), box(10, 3.4, 4, STEEL, 0, TOP, 6.6, { finish: 'metal' }), box(12, 0.15, 1, '#c08a3e', 0, TOP, -12, { finish: 'gold' }), box(12, 0.15, 1, '#c08a3e', 0, TOP, -9, { finish: 'gold' }), box(1, 0.15, 4, '#c08a3e', -5.5, TOP, -10.5, { finish: 'gold' })] },
  'module.wifi.esp01': { board: '#1e40af', shapes: [chip(5, 5, 0, 2, 0.9), chip(5, 4, 0, -4, 1.4), box(11, 0.15, 1, '#c08a3e', 0, TOP, -11, { finish: 'gold' }), box(11, 0.15, 1, '#c08a3e', 0, TOP, -8.6, { finish: 'gold' })] },

  'passive.diode': { shapes: [lying(1.35, 5.2, '#23272e', 0, 2.4, 0, 'x'), lying(1.38, 0.8, '#e2e8f0', 1.8, 2.4, 0, 'x'), lying(0.4, 12.7, STEEL, 0, 2.4, 0, 'x', { finish: 'metal' })] },
  'passive.transistor.bc547': { shapes: to92() },
  'passive.transistor.tip120': { shapes: [box(10.2, 9, 4.4, CHIP, 0, 5.4, 0), box(10.2, 15.5, 1.3, STEEL, 0, 6.4, -1.8, { finish: 'metal' }), lying(1.8, 1.6, '#5b6573', 0, 18.4, -1.8, 'z')] },
};

const materials = new Map<string, THREE.Material>();
function material(color: string, finish: Finish | undefined): THREE.Material {
  const key = `${color}|${finish ?? ''}`;
  let mat = materials.get(key);
  if (!mat) {
    mat =
      finish === 'glass'
        ? new THREE.MeshPhysicalMaterial({ color, roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.8 })
        : new THREE.MeshStandardMaterial({ color, roughness: finish === 'metal' || finish === 'gold' ? 0.26 : finish === 'matte' ? 0.7 : 0.45, metalness: finish === 'metal' ? 0.85 : finish === 'gold' ? 0.92 : 0.06 });
    materials.set(key, mat);
  }
  return mat;
}

/** Fileiras de pinos com o mesmo z: cada uma ganha a sua barra. */
function pinRows(manifest: ComponentManifest): ComponentManifest['pins'][] {
  const rows = new Map<number, ComponentManifest['pins']>();
  for (const pin of manifest.pins) rows.set(pin.posMm[2], [...(rows.get(pin.posMm[2]) ?? []), pin]);
  return [...rows.values()];
}

type TextureMaker = (key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) => THREE.CanvasTexture;

export const hasLook = (id: string): boolean => id in LOOKS;

export function buildMorePart(group: THREE.Group, part: CircuitPartInstance, manifest: ComponentManifest, makeTexture: TextureMaker): void {
  const look = LOOKS[manifest.id];
  const { width, depth } = manifest.physical.dimensionsMm;
  const own = { kind: 'part_body', partId: part.instanceId };
  const add = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], [x, y, z]: Vec, turn?: Vec, data: object = {}) => {
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(x, y, z);
    if (turn) mesh.rotation.set(...turn);
    mesh.userData = { ...own, ...data };
    parent.add(mesh);
    return mesh;
  };
  const rows = pinRows(manifest);
  const leaded = LEADED_PARTS.has(manifest.id) && !look.board;

  if (look.board) {
    const { board, ink = '#f8fafc' } = look;
    const perMm = Math.min(16, 1400 / Math.max(width, depth));
    const texture = makeTexture(`more_${manifest.id}`, Math.round(width * perMm), Math.round(depth * perMm), (ctx, w, h) => {
      ctx.fillStyle = board;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = ink;
      ctx.font = `bold ${Math.round(perMm * 1.35)}px monospace`;
      ctx.textBaseline = 'middle';
      for (const { id, posMm } of manifest.pins) {
        // O nome fica do lado de dentro da placa
        const inward = posMm[2] > 0 ? -1 : 1;
        ctx.save();
        ctx.translate(w / 2 + posMm[0] * perMm, h / 2 + (posMm[2] + inward * 1.6) * perMm);
        ctx.rotate(-Math.PI / 2);
        ctx.textAlign = inward < 0 ? 'left' : 'right';
        ctx.fillText(id.replace(/_\d$/, ''), 0, 0);
        ctx.restore();
      }
    });
    const holes = manifest.physical.mountHoles.map((m): [number, number, number] => [m.posMm[0], m.posMm[2], m.diameterMm / 2]);
    add(group, pcbPlate(width, depth, holes), [new THREE.MeshStandardMaterial({ map: texture, roughness: 0.4 }), material(board, undefined)], [0, TOP / 2, 0]);
  }

  // Bornes de parafuso já trazem o próprio corpo
  if (look.header !== 'none' && !leaded) {
    for (const pins of rows) {
      const [first, last] = [pins[0], pins[pins.length - 1]];
      const [x0, x1] = [first.posMm[0], last.posMm[0]];
      const spacing = pins.length > 1 ? (x1 - x0) / (pins.length - 1) : 2.54;
      if (spacing > 3) continue;
      const height = look.header === 'socket' ? first.posMm[1] - TOP : 2.4;
      add(group, rbox(x1 - x0 + 2.54, height, 2.4), material('#20252d', undefined), [(x0 + x1) / 2, TOP + height / 2 - (look.header === 'socket' ? 0 : 0.6), first.posMm[2]]);
    }
  }
  if (leaded) {
    for (const pin of manifest.pins) add(group, new THREE.CylinderGeometry(0.28, 0.28, manifest.id === 'passive.diode' ? 5 : 9.5, 8), material(STEEL, 'metal'), [pin.posMm[0], manifest.id === 'passive.diode' ? 0 : 1, pin.posMm[2]]);
  }

  for (const s of look.shapes ?? []) {
    let mat = material(s.color, s.finish);
    const data: Record<string, unknown> = {};
    if (s.lamp) {
      const lit = mat.clone() as THREE.MeshStandardMaterial;
      lit.emissive.set(s.glow!);
      lit.emissiveIntensity = 0;
      // Apagada fica escura, para a diferença aparecer
      lit.color.multiplyScalar(s.lamp === 'rgb' ? 0.7 : 0.4);
      mat = lit;
      Object.assign(data, { dynamicRole: 'lamp', lamp: s.lamp, idleColor: s.color });
    }
    add(group, s.geo(), mat, s.at, s.turn, data);
  }

  moving(group, part, add);
}

/** Partes que se mexem com o código ou com a mão do aluno. */
function moving(
  group: THREE.Group,
  part: CircuitPartInstance,
  add: (parent: THREE.Object3D, geometry: THREE.BufferGeometry, mat: THREE.Material, at: Vec, turn?: Vec, data?: object) => THREE.Mesh,
): void {
  const pivot = (at: Vec, dynamicRole?: string) => {
    const g = new THREE.Group();
    g.position.set(...at);
    if (dynamicRole) g.userData = { dynamicRole, partId: part.instanceId };
    group.add(g);
    return g;
  };
  const white = material('#f8fafc', undefined);
  const pressed = part.attrs.pressed ? -1 : 0;
  switch (part.componentId) {
    case 'actuator.servo.sg90': {
      const horn = pivot([5.2, 29, 0], 'servo_horn');
      horn.rotation.y = THREE.MathUtils.degToRad(Number(part.attrs.angleDeg ?? 90) - 90);
      add(horn, rbox(4.6, 1.6, 32), white, [0, 0.8, 0]);
      add(horn, cyl(3.4, 3.4, 2.2, 28), white, [0, 1.1, 0]);
      break;
    }
    case 'actuator.fan.l9110': {
      const hub = pivot([-27, 19, 0], 'spin');
      hub.userData.axis = 'x';
      const orange = material('#f97316', undefined);
      add(hub, cyl(2.6, 2.6, 5, 24), orange, [0, 0, 0], [0, 0, Math.PI / 2]);
      for (const side of [0, 1]) {
        const blade = add(hub, propellerBlade(17, 1), orange, [0, 0, 0]);
        blade.rotation.set(side * Math.PI, 0, Math.PI / 2);
      }
      break;
    }
    case 'actuator.motor.vibration': {
      const disc = pivot([3, 1.6, -1], 'spin');
      disc.userData.axis = 'shake';
      add(disc, cyl(5, 5, 2.8, 32), material(STEEL, 'metal'), [0, 1.4, 0]);
      break;
    }
    case 'input.potentiometer.slide': {
      const x = (Number(part.attrs.valuePct ?? 50) / 100 - 0.5) * 58;
      add(group, rbox(4, 6, 1.6), material(STEEL, 'metal'), [x, 11.6, -2]);
      add(group, rbox(9, 9, 6), material('#1b1f26', undefined), [x, 17.1, -2]);
      break;
    }
    case 'input.encoder': {
      const knob = pivot([0, 17 + pressed, -3]);
      knob.rotation.y = (-Number(part.attrs.step ?? 0) * TAU) / 80;
      add(knob, cyl(7.5, 7.5, 13, 36), material('#1b1f26', undefined), [0, 6.5, 0]);
      add(knob, rbox(1, 0.3, 5), white, [0, 13.1, -4.6]);
      break;
    }
    case 'input.switch.slide':
      add(group, rbox(2.6, 4, 2), material('#1b1f26', undefined), [part.attrs.active ? 1.8 : -1.8, 7.2, 0]);
      break;
    case 'input.switch.limit': {
      const lever = pivot([-7, 12, 0]);
      lever.rotation.z = part.attrs.pressed ? 0.03 : 0.16;
      add(lever, rbox(19, 0.5, 3.4), material(STEEL, 'metal'), [9.5, 0.6, 0]);
      break;
    }
    case 'input.button.module':
      add(group, cyl(1.75, 1.75, 2.4, 24), material('#111318', undefined), [0, 6 + pressed * 0.6, -3]);
      break;
  }
}
