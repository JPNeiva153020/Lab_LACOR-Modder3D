import * as THREE from 'three';
import { cyl, rbox } from './partShapes.js';

export type Vec = [x: number, y: number, z: number];

/** Acabamentos. O resto é a cor. */
export type Finish = 'metal' | 'gold' | 'glass' | 'matte';

export interface Shape {
  geo: () => THREE.BufferGeometry;
  color: string;
  at: Vec;
  finish?: Finish;
  turn?: Vec;
  /** Luz da peça: acende com o pino do mesmo nome. */
  lamp?: string;
  glow?: string;
}

export interface Look {
  /** Cor da placa; sem ela, a peça é só o corpo. */
  board?: string;
  /** Tinta do nome na placa. */
  ink?: string;
  shapes?: Shape[];
  /** Barra de pinos virada para cima; as placas grandes têm soquete. */
  header?: 'pins' | 'socket' | 'none';
  /** Nome do modelo impresso em cima do corpo. */
  label?: { at: Vec; w: number; d: number; ink?: string; text?: string };
  /** Partes que se mexem: o papel diz o que as move. */
  moves?: Array<{ role: string; at: Vec; axis?: 'x' | 'y' | 'z' | 'slide' | 'shake'; travel?: Vec; side?: number; shapes: Shape[] }>;
}

export const TAU = Math.PI * 2;
export const box = (w: number, h: number, d: number, color: string, x: number, y: number, z: number, more: Partial<Shape> = {}): Shape => ({ geo: () => rbox(w, h, d), color, at: [x, y + h / 2, z], ...more });
export const rod = (r: number, h: number, color: string, x: number, y: number, z: number, more: Partial<Shape> = {}): Shape => ({ geo: () => cyl(r, r, h, 32), color, at: [x, y + h / 2, z], ...more });
export const lying = (r: number, length: number, color: string, x: number, y: number, z: number, axis: 'x' | 'z', more: Partial<Shape> = {}): Shape => ({ geo: () => cyl(r, r, length, 32), color, at: [x, y, z], turn: axis === 'x' ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0], ...more });
export const dome = (r: number, color: string, x: number, y: number, z: number, more: Partial<Shape> = {}): Shape => ({ geo: () => new THREE.SphereGeometry(r, 28, 14, 0, TAU, 0, Math.PI / 2), color, at: [x, y, z], ...more });

export const CHIP = '#1b1f26';
export const STEEL = '#cfd6df';
export const TOP = 1.6;
export const chip = (w: number, d: number, x: number, z: number, h = 1.4) => box(w, h, d, CHIP, x, TOP, z);
export const trimmer = (x: number, z: number): Shape[] => [box(6.6, 4.4, 6.6, '#1d4ed8', x, TOP, z), rod(1.5, 0.5, STEEL, x, TOP + 4.4, z, { finish: 'metal' })];
export const led = (x: number, z: number, r: number, color: string, lamp: string, glow: string, h = 5): Shape[] => [
  rod(r, h, color, x, TOP, z, { finish: 'glass', lamp, glow }),
  dome(r, color, x, TOP + h, z, { finish: 'glass', lamp, glow }),
];
export const terminal = (n: number, x: number, z: number, color = '#2563eb'): Shape[] => [
  box(n * 5.08, 8.5, 7.6, color, x, TOP, z),
  ...Array.from({ length: n }, (_, i) => rod(1.7, 0.4, STEEL, x + (i - (n - 1) / 2) * 5.08, TOP + 8.5, z, { finish: 'metal' })),
];
/** Sirene metálica dos sensores de gás. */
export const gasCan = (color: string): Shape[] => [rod(9.4, 4, '#e8e2d2', 0, TOP, -1), rod(8.6, 13, color, 0, TOP + 4, -1, { finish: 'metal' }), dome(8.6, '#8d97a5', 0, TOP + 17, -1, { finish: 'metal' })];
export const relays = (count: number, z: number): Shape[] =>
  Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * 17.5).flatMap((x, i) => [
    box(15.4, 15.4, 19, '#1d4ed8', x, TOP, z),
    box(11, 0.2, 12, '#3b6ff0', x, TOP + 15.4, z),
    ...led(x + 5, z + 14.5, 1, '#ef4444', String(i + 1), '#ff2020', 1),
  ]);
/** Corpo em D: redondo atrás e reto na frente. */
export const to92 = (): Shape[] => [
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
export const usb = (x: number, z: number, w = 7.6, d = 9): Shape => box(d, 3.8, w, STEEL, x, TOP, z, { finish: 'metal' });

/** Ponteiro no eixo do motor de passo: mostra cada passo dado. */
export const stepPointer = (x: number, y: number, z: number, reach: number) => ({ role: 'step', at: [x, y, z] as Vec, shapes: [rod(3.4, 2.4, '#f97316', 0, 0, 0), box(reach, 1.4, 2, '#f97316', reach / 2, 0.5, 0)] });
