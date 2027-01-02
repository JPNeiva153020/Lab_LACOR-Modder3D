import * as THREE from 'three';
import { FAMILY_PARTS, MECH_SHAPES, type MechShape } from '@lacor/catalog';
import type { ComponentManifest } from '@lacor/schema';
import { CHIP, STEEL, TAU, TOP, box, chip, dome, lying, relays, rod, stepPointer, terminal, to92, trimmer, usb, type Look, type Shape, type Vec } from './lookKit.js';
import { spring, tire } from './partShapes.js';

const BLUE = '#1e3a8a';
const NAVY = '#0f2a5c';
const BLACK = '#15181d';
const GREEN = '#14653a';
const RED = '#9b1c1c';
const PURPLE = '#5b21b6';
const TEAL = '#00878f';
const ALU = '#b9c2ce';
const DARK = '#24282f';
const WHITE = '#eef2f6';
const GOLD = '#c8a24a';
const SCREW = '#15803d';

const metal = { finish: 'metal' as const };
const glass = { finish: 'glass' as const };
/** Lata de blindagem dos módulos de rádio, com a antena desenhada na ponta. */
const shield = (w: number, d: number, x: number, z: number, h = 3): Shape => box(w, h, d, STEEL, x, TOP, z, metal);
const cable = (x: number, z: number, length = 14, color = CHIP): Shape => lying(1.8, length, color, x, 3, z, 'z');
const screen = (w: number, d: number, x: number, z: number, color = '#0b1220', h = 3): Shape[] => [box(w, h, d, CHIP, x, TOP, z), box(w - 3, 0.2, d - 3, color, x, TOP + h, z, glass)];
const ring = (r: number, tube: number, color: string, at: Vec, more: Partial<Shape> = {}): Shape => ({ geo: () => new THREE.TorusGeometry(r, tube, 12, 40), color, at, turn: [Math.PI / 2, 0, 0], ...more });
const ball = (r: number, color: string, at: Vec, more: Partial<Shape> = {}): Shape => ({ geo: () => new THREE.SphereGeometry(r, 28, 18), color, at, ...more });
const many = (n: number, make: (i: number) => Shape | Shape[]): Shape[] => Array.from({ length: n }, (_, i) => make(i)).flat();
const spread = (n: number, step: number) => (i: number) => (i - (n - 1) / 2) * step;

/** Roda dentada com eixo em Y. */
function gearGeo(radius: number, height: number, teeth: number, bore: number, slant = 0): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const inner = radius * (1 - Math.min(0.24, 4.4 / teeth));
  for (let i = 0; i < teeth; i++) {
    for (const [part, r] of [[0, inner], [0.22, inner], [0.36, radius], [0.64, radius], [0.78, inner]] as const) {
      const a = ((i + part) / teeth) * TAU;
      const [x, y] = [Math.cos(a) * r, Math.sin(a) * r];
      if (i === 0 && part === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
  }
  shape.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, bore, 0, TAU, true);
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 20 });
  if (slant) {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) if (pos.getZ(i) > height / 2) pos.setXY(i, pos.getX(i) * slant, pos.getY(i) * slant);
    geo.computeVertexNormals();
  }
  geo.rotateX(-Math.PI / 2);
  return geo;
}
const gear = (r: number, h: number, teeth: number, bore: number, color: string, at: Vec, more: Partial<Shape> = {}, slant = 0): Shape => ({ geo: () => gearGeo(r, h, teeth, bore, slant), color, at, ...metal, ...more });
/** Anel com furo, eixo em Y. */
const tube = (outer: number, inner: number, h: number, color: string, at: Vec, more: Partial<Shape> = {}): Shape => ({
  geo: () => {
    const shape = new THREE.Shape().absarc(0, 0, outer, 0, TAU, false) as THREE.Shape;
    shape.holes.push(new THREE.Path().absarc(0, 0, inner, 0, TAU, true) as THREE.Path);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 36 });
    geo.rotateX(-Math.PI / 2);
    return geo;
  },
  color,
  at,
  ...more,
});
/** Perfil V-slot visto de ponta, esticado em X. */
function slotGeo(length: number, w: number, h: number): THREE.BufferGeometry {
  const unit = Math.min(w, h);
  const points: Array<[number, number]> = [];
  const side = (count: number, along: (t: number) => [number, number], into: [number, number]) => {
    for (let i = 0; i < count; i++) {
      const c = (i + 0.5) / count;
      const half = 0.15 / count;
      const [a, b] = [along(c - half), along(c + half)];
      points.push(a, [a[0] + into[0] * unit * 0.28, a[1] + into[1] * unit * 0.28], [b[0] + into[0] * unit * 0.28, b[1] + into[1] * unit * 0.28], b);
    }
  };
  const [x, y] = [w / 2, h / 2];
  points.push([-x, -y]);
  side(Math.round(w / unit), (t) => [-x + t * w, -y], [0, 1]);
  points.push([x, -y]);
  side(Math.round(h / unit), (t) => [x, -y + t * h], [-1, 0]);
  points.push([x, y]);
  side(Math.round(w / unit), (t) => [x - t * w, y], [0, -1]);
  points.push([-x, y]);
  side(Math.round(h / unit), (t) => [-x, y - t * h], [1, 0]);
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([a, b]) => new THREE.Vector2(a, b))), { depth: length, bevelEnabled: false });
  geo.translate(0, 0, -length / 2);
  geo.rotateY(Math.PI / 2);
  return geo;
}
/** Correia ou corrente fechada em volta de duas polias, deitada na mesa. */
function loopGeo(length: number, width: number, thick: number, h: number, upright = false): THREE.BufferGeometry {
  const outline = (r: number, half: number) => {
    const s = new THREE.Shape();
    s.absarc(half, 0, r, -Math.PI / 2, Math.PI / 2, false);
    s.absarc(-half, 0, r, Math.PI / 2, Math.PI * 1.5, false);
    s.closePath();
    return s;
  };
  const r = width / 2;
  const shape = outline(r, length / 2 - r);
  shape.holes.push(outline(r - thick, length / 2 - r));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 24 });
  if (upright) geo.rotateY(Math.PI / 2);
  else geo.rotateX(-Math.PI / 2);
  return geo;
}
/** Rosca: um cordão enrolado no eixo, ao longo de X. */
const thread = (r: number, length: number, turns: number, color: string, at: Vec): Shape => ({
  geo: () => {
    const points = Array.from({ length: turns * 10 + 1 }, (_, i) => {
      const t = i / (turns * 10);
      return new THREE.Vector3((t - 0.5) * length, Math.cos(t * turns * TAU) * r, Math.sin(t * turns * TAU) * r);
    });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), turns * 10, r * 0.14, 5, false);
  },
  color,
  at,
  ...metal,
});
const wheelAt = (r: number, w: number, at: Vec, hub = '#f5c518', rubber = '#1c1f25'): Shape[] => [
  { geo: () => tire(r, w, r * 0.72), color: rubber, at, turn: [0, Math.PI / 2, 0], finish: 'matte' },
  lying(r * 0.73, w * 0.7, hub, at[0], at[1], at[2], 'x'),
  lying(r * 0.16, w * 0.9, DARK, at[0], at[1], at[2], 'x'),
];

/** Rodinhas em volta da borda, retas ou inclinadas. */
const rollers = (r: number, w: number, n: number, slant: number): Shape[] =>
  many(n, (i) => {
    const a = (i / n) * TAU;
    return {
      geo: () => {
        const geo = new THREE.CapsuleGeometry(r * 0.16, r * (TAU / n) * 0.62 + (slant ? w * 0.5 : 0), 6, 14);
        geo.rotateZ(Math.PI / 2);
        geo.rotateY(Math.PI / 2 + slant);
        geo.translate(0, r * 0.84, 0);
        geo.rotateX(a);
        return geo;
      },
      color: DARK,
      at: [0, r, 0] as Vec,
      finish: 'matte' as const,
    };
  });

const MECH: Record<MechShape, (w: number, d: number, h: number, id: string) => Shape[]> = {
  wheel: (w, d, _h, id) => wheelAt(d / 2, w, [0, d / 2, 0], id.includes('silicone') ? '#2563eb' : '#f5c518', id.includes('silicone') ? '#d7dce3' : undefined),
  omni: (w, d) => [lying(d * 0.34, w * 0.9, '#e2e8f0', 0, d / 2, 0, 'x'), lying(d * 0.1, w, DARK, 0, d / 2, 0, 'x'), ...rollers(d / 2, w, 10, 0)],
  mecanum: (w, d) => [lying(d * 0.33, w * 0.72, '#dc2626', 0, d / 2, 0, 'x'), lying(d * 0.39, 1.6, ALU, -w * 0.38, d / 2, 0, 'x', metal), lying(d * 0.39, 1.6, ALU, w * 0.38, d / 2, 0, 'x', metal), ...rollers(d / 2, w, 9, 0.78)],
  caster: (w, d, h) => [box(w, 1.6, d, ALU, 0, h - 1.6, 0, metal), rod(w * 0.42, h * 0.6, ALU, 0, h * 0.36, 0, metal), ball(w * 0.34, STEEL, [0, w * 0.34, 0], metal)],
  track: (w, d, h) => [
    { geo: () => loopGeo(d, h, 3.4, w, true), color: '#1c1f25', at: [-w / 2, h / 2, 0], finish: 'matte' },
    ...[-1, 1].map((s) => lying(h / 2 - 4, w * 0.8, '#f5c518', 0, h / 2, s * (d / 2 - h / 2), 'x')),
    ...[-0.5, 0, 0.5].map((s) => lying(h * 0.19, w * 0.8, ALU, 0, h * 0.27, s * (d - h) * 0.6, 'x', metal)),
  ],
  gear: (w, _d, h, id) => (id.includes('pinion') ? [gear(w / 2, h * 0.7, 12, 1.5, GOLD, [0, 0, 0], { finish: 'gold' }), tube(w * 0.34, 1.5, h, GOLD, [0, 0, 0], { finish: 'gold' })] : [gear(w / 2, h * 0.7, 30, 2.5, ALU, [0, 0, 0]), tube(w * 0.2, 2.5, h, ALU, [0, 0, 0], metal)]),
  bevel: (w, _d, h) => [gear(w / 2, h * 0.55, 22, 2.5, GOLD, [0, 0, 0], { finish: 'gold' }, 0.62), tube(w * 0.24, 2.5, h, GOLD, [0, 0, 0], { finish: 'gold' })],
  worm: (w, d, h) => [
    { geo: () => gearGeo(d * 0.42, 7, 26, 3), color: GOLD, at: [3.5, h * 0.55, -d * 0.1], turn: [0, 0, Math.PI / 2], finish: 'gold' },
    lying(3, w, STEEL, 0, 4.4, 0, 'x', metal),
    thread(4.2, w * 0.7, 7, STEEL, [0, 4.4, 0]),
  ],
  planet: (w, _d, h) => [tube(w / 2, w * 0.4, h * 0.7, DARK, [0, 0, 0]), gear(w * 0.11, h * 0.72, 12, 1, GOLD, [0, 0, 0], { finish: 'gold' }), ...many(3, (i) => gear(w * 0.13, h * 0.72, 14, 1.4, ALU, [Math.cos((i / 3) * TAU) * w * 0.25, 0, Math.sin((i / 3) * TAU) * w * 0.25])), rod(3, h * 0.28, STEEL, 0, h * 0.72, 0, metal)],
  rack: (w, d, h) => [box(w, h * 0.7, d, ALU, 0, 0, 0, metal), ...many(Math.round(w / 4), (i) => box(2, h * 0.3, d, ALU, spread(Math.round(w / 4), 4)(i), h * 0.7, 0, metal))],
  pulley: (w, _d, h) => [gear(w * 0.38, h * 0.46, 20, 2.5, ALU, [0, h * 0.42, 0]), tube(w / 2, 2.5, 1.2, ALU, [0, h * 0.36, 0], metal), tube(w / 2, 2.5, 1.2, ALU, [0, h - 1.2, 0], metal), tube(w * 0.44, 2.5, h * 0.36, ALU, [0, 0, 0], metal)],
  belt: (w, d, h) => [{ geo: () => loopGeo(w, d, 1.5, h), color: '#1c1f25', at: [0, 0, 0], finish: 'matte' }, gear(d / 2 - 1.6, h, 20, 2.5, ALU, [w / 2 - d / 2, 0, 0]), gear(d / 2 - 1.6, h, 20, 2.5, ALU, [-w / 2 + d / 2, 0, 0])],
  chain: (w, d, h) => {
    const r = d / 2 - 3;
    const half = w / 2 - d / 2;
    const n = Math.round((4 * half + TAU * r) / 8);
    return [
      gear(r - 1, h * 0.5, 16, 4, ALU, [half, h * 0.25, 0]),
      gear(r - 1, h * 0.5, 16, 4, ALU, [-half, h * 0.25, 0]),
      ...many(n, (i) => {
        let s = (i / n) * (4 * half + TAU * r);
        let [x, z, turn] = [0, 0, 0];
        if (s < 2 * half) [x, z, turn] = [-half + s, -r, 0];
        else if ((s -= 2 * half) < Math.PI * r) [x, z, turn] = [half + Math.sin(s / r) * r, -Math.cos(s / r) * r, -s / r];
        else if ((s -= Math.PI * r) < 2 * half) [x, z, turn] = [half - s, r, 0];
        else {
          s -= 2 * half;
          [x, z, turn] = [-half - Math.sin(s / r) * r, Math.cos(s / r) * r, -s / r];
        }
        return box(7.6, i % 2 ? h : h * 0.7, 4.6, i % 2 ? '#8b95a3' : STEEL, x, i % 2 ? 0 : h * 0.15, z, { ...metal, turn: [0, turn, 0] });
      }),
    ];
  },
  bearing: (w, _d, h) => [tube(w / 2, w * 0.39, h, STEEL, [0, 0, 0], metal), tube(w * 0.39, w * 0.26, h * 0.8, '#3a414c', [0, h * 0.1, 0]), tube(w * 0.26, w * 0.18, h, STEEL, [0, 0, 0], metal)],
  bushing: (w, _d, h) => [tube(w / 2, w * 0.3, h, STEEL, [0, 0, 0], metal), tube(w / 2 + 0.05, w * 0.49, 1, '#8b95a3', [0, 2.4, 0], metal), tube(w / 2 + 0.05, w * 0.49, 1, '#8b95a3', [0, h - 3.4, 0], metal)],
  rail: (w, d, h) => [
    box(w, h * 0.6, d * 0.42, STEEL, 0, 0, 0, metal),
    ...many(6, (i) => rod(d * 0.1, 0.1, DARK, spread(6, w / 6.4)(i), h * 0.6, 0)),
    box(d * 1.3, h * 0.72, d, ALU, w * 0.12, h * 0.28, 0, metal),
    ...[-1, 1].map((s) => box(3, h * 0.66, d * 0.96, '#15803d', w * 0.12 + s * (d * 0.65 + 1.5), h * 0.3, 0)),
  ],
  screw: (w, d, h, id) => {
    const r = id.includes('ball') ? h * 0.27 : h * 0.18;
    return [lying(r * 0.9, w, STEEL, 0, h / 2, 0, 'x', metal), thread(r * 0.92, w * 0.94, 30, STEEL, [0, h / 2, 0]), lying(d / 2, 3.5, id.includes('ball') ? STEEL : GOLD, 10, h / 2, 0, 'x', { finish: id.includes('ball') ? 'metal' : 'gold' }), lying(d * 0.3, 16, id.includes('ball') ? STEEL : GOLD, 16, h / 2, 0, 'x', { finish: id.includes('ball') ? 'metal' : 'gold' })];
  },
  coupling: (w, _d, h, id) => [
    tube(w / 2, w * 0.18, h, ALU, [0, 0, 0], metal),
    ...(id.includes('flex') ? many(5, (i) => ({ geo: () => new THREE.TorusGeometry(w / 2, 0.45, 6, 36), color: '#4b5563', at: [0, h * 0.3 + i * h * 0.1, 0] as Vec, turn: [Math.PI / 2 + 0.08, 0, 0] as Vec })) : []),
    ...[0.16, 0.84].map((t) => lying(1.3, 1, DARK, 0, h * t, w / 2, 'z')),
  ],
  cardan: (w, d, h) => [
    ...[-1, 1].flatMap((s) => [lying(h * 0.36, w * 0.3, STEEL, s * w * 0.35, h / 2, 0, 'x', metal), box(w * 0.26, h * 0.9, 2.4, ALU, s * w * 0.1, h * 0.05, d * 0.36, metal), box(w * 0.26, h * 0.9, 2.4, ALU, s * w * 0.1, h * 0.05, -d * 0.36, metal)]),
    box(5, 5, 5, GOLD, 0, h / 2 - 2.5, 0, { finish: 'gold' }),
    lying(1.3, d, STEEL, 0, h / 2, 0, 'z', metal),
  ],
  profile: (w, d, h) => [{ geo: () => slotGeo(w, d, h), color: ALU, at: [0, h / 2, 0], ...metal }],
  chassis: (w, d, h, id) => {
    const r = h * 0.46;
    const tank = id.includes('tank');
    const pairs = id.includes('6wd') ? [-1, 0, 1] : id.includes('2wd') ? [-0.5] : [-1, 1];
    const plate = (y: number) => box(w * 0.62, 3, d * 0.96, '#111827', 0, y, 0, { ...glass });
    return [
      plate(h * 0.36),
      plate(h * 0.78),
      ...[-1, 1].flatMap((x) => [-1, 1].map((z) => rod(2.6, h * 0.42, GOLD, x * w * 0.24, h * 0.38, z * d * 0.38, { finish: 'gold' }))),
      ...[-1, 1].flatMap((side) =>
        tank
          ? MECH.track(w * 0.16, d, h * 0.62, '').map((s) => ({ ...s, at: [s.at[0] + side * w * 0.41, s.at[1], s.at[2]] as Vec }))
          : pairs.flatMap((p) => [...wheelAt(r, w * 0.16, [side * w * 0.41, r, p * (d / 2 - r)]), box(w * 0.12, r * 0.7, r * 1.4, '#f5c518', side * w * 0.23, r * 0.6, p * (d / 2 - r))]),
      ),
      ...(id.includes('2wd') ? [ball(h * 0.17, STEEL, [0, h * 0.17, d * 0.36], metal)] : []),
    ];
  },
  arm: (w, _d, h, id) => {
    const servo = (x: number, y: number): Shape[] => [box(24, 22, 14, '#1d63c4', x, y, 0), lying(5.5, 20, '#f8fafc', x, y + 11, 0, 'z')];
    const plates = (x: number, y: number, size: [number, number]): Shape[] => [-1, 1].map((s) => box(size[0], size[1], 2.4, ALU, x, y, s * 9.4, metal));
    const shoulder = 20;
    const elbow = h - 34;
    const reach = id.includes('6') ? h * 0.4 : h * 0.5;
    return [
      rod(w / 2, 6, DARK, 0, 0, 0),
      rod(w * 0.36, 14, '#111827', 0, 6, 0),
      ...servo(0, shoulder),
      ...plates(0, shoulder + 6, [10, elbow - shoulder + 10]),
      ...servo(0, elbow),
      ...plates(reach / 2, elbow + 6, [reach + 10, 10]),
      ...servo(reach, elbow),
      ...(id.includes('6') ? [lying(7, 16, ALU, reach + 19, elbow + 11, 0, 'x', metal), box(14, 18, 14, '#1d63c4', reach + 33, elbow + 2, 0)] : []),
      ...[-1, 1].map((s) => box(30, 5, 3, DARK, reach + (id.includes('6') ? 54 : 26), elbow + 9, s * 7, { turn: [0, s * 0.2, 0] })),
    ];
  },
  cylinder: (w, d, h, id) => {
    const oil = id.includes('oil');
    return [
      lying(h * 0.42, d * 0.62, oil ? '#f59e0b' : ALU, 0, h / 2, -d * 0.15, 'z', oil ? {} : metal),
      ...[-0.44, 0.15].map((t) => box(w, h, d * 0.06, oil ? '#b45309' : DARK, 0, 0, d * t)),
      lying(h * (oil ? 0.22 : 0.16), d * 0.4, STEEL, 0, h / 2, d * 0.28, 'z', metal),
      lying(h * 0.24, d * 0.05, STEEL, 0, h / 2, d * 0.475, 'z', metal),
      ...[-0.4, 0.1].map((t) => rod(h * 0.12, h * 0.14, oil ? STEEL : '#2563eb', 0, h * 0.94, d * t, oil ? metal : {})),
    ];
  },
  cup: (w, _d, h) => [{ geo: () => new THREE.LatheGeometry([[w * 0.5, 0], [w * 0.36, h * 0.12], [w * 0.42, h * 0.2], [w * 0.28, h * 0.32], [w * 0.16, h * 0.42], [0, h * 0.42]].map(([x, y]) => new THREE.Vector2(x, y)), 36), color: '#dc2626', at: [0, 0, 0] }, rod(w * 0.15, h * 0.42, GOLD, 0, h * 0.4, 0, { finish: 'gold' }), rod(w * 0.09, h * 0.2, STEEL, 0, h * 0.8, 0, metal)],
  spacer: (w, _d, h, id) => [{ geo: () => new THREE.CylinderGeometry(w / 2, w / 2, h * 0.72, 6), color: id.includes('nylon') ? WHITE : GOLD, at: [0, h * 0.64, 0], finish: id.includes('nylon') ? undefined : 'gold' }, rod(1.45, h * 0.28, id.includes('nylon') ? WHITE : GOLD, 0, 0, 0, id.includes('nylon') ? {} : { finish: 'gold' })],
  heatsink: (w, d, h) => [box(w, h * 0.22, d, '#3b4452', 0, 0, 0, metal), ...many(7, (i) => box(1, h * 0.78, d, '#3b4452', spread(7, (w - 1) / 6)(i), h * 0.22, 0, metal))],
  board: () => [],
};

const chipBody = ({ physical, pins }: ComponentManifest, color = CHIP): Look => {
  const { width, depth } = physical.dimensionsMm;
  const w = (pins.length / 2) * 2.54;
  const d = depth - 2.8;
  return {
    shapes: [box(w - 0.6, 3.5, d, color, 0, 1.4, 0), rod(0.9, 0.12, '#3a414c', -w / 2 + 0.3, 4.9, 0), rod(0.5, 0.12, '#55606e', -w / 2 + 1.5, 4.9, d / 2 - 1.2)],
    label: { at: [0.6, 5.05, 0], w: Math.max(6, width - 4.6), d: Math.min(3, d * 0.5) },
  };
};
/** Encapsulamento de três pernas com aba de metal. */
const to220 = (): Look => ({
  shapes: [box(10.2, 9, 4.4, CHIP, 0, 5.4, 0), box(10.2, 15.5, 1.3, STEEL, 0, 6.4, -1.8, metal), lying(1.8, 1.6, '#5b6573', 0, 18.4, -1.8, 'z')],
});
/** Motor cilíndrico deitado, com o eixo que gira para a frente. */
const canMotor = (r: number, length: number, z: number, shaft: { r: number; length: number; z: number }, body = STEEL, extra: Shape[] = []): Look => ({
  header: 'none',
  shapes: [lying(r, length, body, 0, r, z, 'z', body === STEEL ? metal : {}), ...extra],
  moves: [{ role: 'spin', axis: 'z', at: [0, r, shaft.z], shapes: [lying(shaft.r, shaft.length, STEEL, 0, 0, 0, 'z', metal), box(shaft.r * 0.7, shaft.r * 1.1, shaft.length, '#aeb7c3', 0, shaft.r * 0.5, 0, metal)] }],
});
const pack = (w: number, d: number, h: number, color: string, name: string, more: Shape[] = []): Look => ({
  header: 'none',
  shapes: [box(w, h, d - 6, color, 0, 0, -3), ...[-1, 1].map((s) => lying(1.7, 9, s < 0 ? '#dc2626' : CHIP, s * 2.54, Math.min(h / 2, 4), d / 2 - 4, 'z')), ...more],
  label: { at: [0, h + 0.08, -3], w: w * 0.8, d: Math.min(12, d * 0.3), ink: '#f8fafc', text: name },
});
const probe = (body: Shape[]): Shape[] => [chip(6, 5, 6, 0), box(8, 9, 8, GOLD, -14, TOP, -6, { finish: 'gold' }), ...trimmer(14, -8), ...body];
const serialRadio = (w: number, d: number): Shape[] => [shield(w * 0.7, d * 0.6, 0, -2), lying(0.5, 16, GOLD, -w * 0.3, TOP + 5, -d * 0.2, 'x', { finish: 'gold' })];
const tower = (y: number, color: string, lamp: string, glow: string): Shape => rod(24, 30, color, 0, y, 0, { ...glass, lamp, glow });
const raspberry = (x: number, z: number): Shape[] => [chip(12, 12, x, z, 1.6), box(11, 1.5, 9, CHIP, x + 17, TOP, z)];

const byId: Record<string, Look> = {
  // ---------- placas ----------
  'board.arduino.nano33': { board: '#0c4a6e', shapes: [usb(-20, 0, 7.4, 6), shield(10, 11, 12, 0, 2.2), box(3.4, 2.4, 4.6, STEEL, -6, TOP, 0, metal)] },
  'board.arduino.promini': { board: '#1e40af', shapes: [{ geo: () => new THREE.BoxGeometry(7, 1, 7), color: CHIP, at: [0, TOP + 0.5, 0], turn: [0, Math.PI / 4, 0] }, box(3.4, 1.8, 3.4, STEEL, 11, TOP, 0, metal)] },
  'board.arduino.promini33': { board: '#7f1d1d', shapes: [{ geo: () => new THREE.BoxGeometry(7, 1, 7), color: CHIP, at: [0, TOP + 0.5, 0], turn: [0, Math.PI / 4, 0] }, box(3.4, 1.8, 3.4, STEEL, 11, TOP, 0, metal)] },
  'board.arduino.promicro': { board: '#1e3a8a', shapes: [usb(-14, 0, 7.4, 6), { geo: () => new THREE.BoxGeometry(7, 1, 7), color: CHIP, at: [3, TOP + 0.5, 0], turn: [0, Math.PI / 4, 0] }] },
  'board.arduino.due': { board: TEAL, header: 'socket', shapes: [usb(-46, -13, 8, 9), usb(-46, -2, 8, 9), box(13.5, 10.8, 9, CHIP, -44, TOP, 15), chip(20, 20, 8, 0, 1.6), box(9, 4, 4, STEEL, -24, TOP, 8, metal)], label: { at: [30, TOP + 0.1, 0], w: 22, d: 6, ink: '#f8fafc' } },
  'board.arduino.zero': { board: TEAL, header: 'socket', shapes: [usb(-30, -14, 8, 7), usb(-30, -3, 8, 7), box(13.5, 10.8, 9, CHIP, -27, TOP, 16), chip(8, 8, 8, 0, 1.2)], label: { at: [22, TOP + 0.1, 2], w: 16, d: 5, ink: '#f8fafc' } },
  'board.arduino.mkr': { board: '#00979d', shapes: [usb(-28, 0, 7.4, 6), shield(16, 14, 17, 0, 2.4), chip(7, 7, -4, 0, 1), box(4, 4.6, 6, WHITE, -15, TOP, 3)] },
  'board.esp8266.d1mini': { board: '#1e40af', shapes: [usb(-15, 0, 7.6, 5), shield(13, 14, 7, 0), box(4, 0.3, 14, '#3b5bbd', 15, TOP, 0), chip(4, 4, -6, 5)] },
  'board.esp32.cam': { board: BLACK, shapes: [box(14, 2, 15, STEEL, -10, TOP, 0, metal), box(8.5, 4, 8.5, CHIP, 9, TOP, 0), rod(3.6, 4, CHIP, 9, TOP + 4, 0), rod(2.2, 0.3, '#1e293b', 9, TOP + 8, 0, glass), box(3.6, 1, 3.6, '#fde68a', 17, TOP, 8)] },
  'board.esp32.s3': { board: BLACK, shapes: [shield(18, 16, 14, 0), box(6, 0.3, 16, '#2a2f38', 27, TOP, 0), usb(-29, -5, 7.4, 6), usb(-29, 5, 7.4, 6), box(3.4, 1.4, 3.4, WHITE, -12, TOP, 0), box(3, 2, 3, STEEL, -20, TOP, -8, metal), box(3, 2, 3, STEEL, -20, TOP, 8, metal)] },
  'board.esp32.c3': { board: BLACK, shapes: [usb(-9, 0, 7.4, 5), chip(5, 5, 1, 0, 0.9), box(3, 0.8, 6, '#dc2626', 9, TOP, 0)] },
  'board.xiao': { board: '#0f172a', shapes: [usb(-8, 0, 7.4, 5), shield(11, 10.5, 3.5, 0, 1.6)] },
  'board.rpi.sbc': { board: '#0a6b3d', shapes: [...raspberry(-14, 3), box(17, 16, 13.5, STEEL, 34, TOP, -9, metal), box(17, 16, 13.5, STEEL, 34, TOP, 8, metal), box(21, 13.5, 16, STEEL, 32, TOP, 20.5, metal), usb(-32, 26, 9, 9), box(7, 3.4, 8, STEEL, -18, TOP, 24, metal), box(7, 3.4, 8, STEEL, -4, TOP, 24, metal), box(2.6, 5.6, 21, WHITE, -40, TOP, 2)], label: { at: [-14, 3.4, 3], w: 11, d: 3 } },
  'board.rpi.zero': { board: '#0a6b3d', shapes: [chip(12, 12, -3, 3, 1.4), box(8, 2.2, 10, STEEL, 14, TOP, 2, metal), box(11, 3.4, 7, STEEL, -20, TOP, 12, metal), usb(8, 13, 6, 7.5), usb(21, 13, 6, 7.5), box(12, 1.4, 13, STEEL, -25, TOP, 0, metal)] },
  'board.stm32.bluepill': { board: '#1e40af', shapes: [usb(-24, 0, 7.6, 5.6), { geo: () => new THREE.BoxGeometry(7, 1.2, 7), color: CHIP, at: [2, TOP + 0.6, 0], turn: [0, Math.PI / 4, 0] }, box(3.5, 3.4, 10, STEEL, 12, TOP, 0, metal), box(5, 6, 7.5, '#facc15', -12, TOP, 0), box(4, 6, 10, CHIP, 23, TOP, 0)] },
  'board.teensy': { board: '#14532d', shapes: [usb(-15, 0, 7.6, 5.6), chip(10, 10, 2, 0, 1.2), chip(4, 5, 11, 0, 1)] },
  'board.plc': { header: 'none', shapes: [box(71, 54, 62, '#d6dbe2', 0, 0, 0), box(71, 38, 90, '#4b5563', 0, 0, 0), box(40, 0.4, 20, '#0f172a', 8, 54, -12, glass), ...many(8, (i) => box(3, 0.4, 3, i % 2 ? '#22c55e' : '#14532d', spread(8, 6)(i), 54, 14))], label: { at: [0, 54.3, 24], w: 50, d: 7, ink: '#1f2937' } },

  // ---------- passivos ----------
  'passive.ptc': { shapes: [lying(4, 2.6, '#eab308', 0, 6.4, 0, 'z')] },
  'passive.varistor': { shapes: [lying(5, 3.2, '#1d4ed8', 0, 7.4, 0, 'z')] },
  'passive.capacitor.film': { shapes: [box(12, 9, 5, '#b91c1c', 0, 1.6, 0)] },
  'passive.capacitor.super': { shapes: [lying(9.4, 7, '#1e40af', 0, 10.6, 0, 'z'), lying(8.4, 7.2, '#172554', 0, 10.6, 0, 'z')] },
  'passive.capacitor.trimmer': { shapes: [rod(4, 4, '#e7e0cf', 0, 1.6, 0), rod(2.6, 1, STEEL, 0, 5.6, 0, metal), box(4, 0.2, 0.7, CHIP, 0, 6.6, 0)] },
  'passive.inductor': { shapes: [lying(1.9, 9, '#4d9c6b', 0, 2.8, 0, 'x'), ...['#7c2d12', '#111827', '#dc2626', '#c8a24a'].map((c, i) => lying(1.94, 0.9, c, -2.6 + i * 1.7, 2.8, 0, 'x'))] },
  'passive.inductor.toroid': { shapes: [{ geo: () => new THREE.TorusGeometry(4.6, 2.3, 16, 40), color: '#eab308', at: [0, 8, 0] }, ...many(14, (i) => ({ geo: () => new THREE.TorusGeometry(2.6, 0.36, 8, 20).rotateX(Math.PI / 2).rotateZ((i / 14) * TAU), color: '#b45309', at: [Math.cos((i / 14) * TAU) * 4.6, 8 + Math.sin((i / 14) * TAU) * 4.6, 0] as Vec, ...metal }))] },
  'passive.transformer': { header: 'none', shapes: [box(45, 36, 14, '#8b95a3', 0, 0, 0, metal), box(26, 26, 30, '#f1e6c8', 0, 5, 0), box(26.4, 26.4, 1, '#c2410c', 0, 4.8, 0), ...[-1, 1].map((s) => box(9, 2, 10, '#8b95a3', s * 18, 0, 0, metal))] },
  'passive.choke': { header: 'none', shapes: [{ geo: () => new THREE.TorusGeometry(6, 2.8, 16, 36), color: '#2f5d3a', at: [0, 9, 0], turn: [0, Math.PI / 2, 0] }, ...[-1, 1].flatMap((s) => many(6, (i) => ({ geo: () => new THREE.TorusGeometry(3.1, 0.4, 8, 18), color: '#b45309', at: [0, 9 + Math.sin((i - 2.5) * 0.28) * 6, s * Math.cos((i - 2.5) * 0.28) * 6] as Vec, turn: [0, Math.PI / 2, 0] as Vec, ...metal }))), box(18, 1.4, 16, CHIP, 0, 0, 0)] },
  'passive.resistor.network': { shapes: [box(22.6, 4.6, 2.4, '#1f2937', 0, 1.4, 0), rod(0.5, 0.1, WHITE, -10, 6, 0)] },
  'passive.fuse': { header: 'none', shapes: [box(27, 3, 9, CHIP, 0, 0, 0), lying(2.5, 20, '#dbeafe', 0, 5.6, 0, 'x', glass), lying(2.65, 4.6, STEEL, -8.6, 5.6, 0, 'x', metal), lying(2.65, 4.6, STEEL, 8.6, 5.6, 0, 'x', metal), lying(0.2, 14, '#94a3b8', 0, 5.6, 0, 'x', metal)] },
  'passive.bridge': { header: 'none', shapes: [box(15, 10, 4.4, CHIP, 0, 4, 0), ...[-3.81, -1.27, 1.27, 3.81].map((x) => box(0.8, 4, 0.5, STEEL, x, 0, 0, metal))] },
  'sensor.photodiode': { shapes: [rod(2.5, 4.6, '#1f2937', 0, 2, 0), dome(2.5, '#1f2937', 0, 6.6, 0)] },
  'passive.terminal': { header: 'none', shapes: [box(13, 9, 9, '#15803d', 0, 0, 0), ...[-2.54, 2.54].map((x) => rod(1.8, 0.4, STEEL, x, 9, 0, metal))] },

  // ---------- sensores ----------
  'sensor.lidar.point': { header: 'pins', shapes: [box(35, 13, 15, CHIP, 0, 0, -3), rod(5.4, 0.4, '#3b1f2b', -8, 13, -3, glass), rod(5.4, 0.4, '#3b1f2b', 8, 13, -3, glass)] },
  'sensor.lidar.scan': { header: 'none', shapes: [box(97, 20, 70, DARK, 0, 0, 0), rod(34, 4, '#111827', -10, 20, 0), rod(9, 18, '#111827', 36, 20, 0), rod(5, 0.4, STEEL, 36, 38, 0, metal)], moves: [{ role: 'spin', axis: 'y', at: [-10, 24, 0], shapes: [rod(31, 28, CHIP, 0, 0, 0), box(18, 9, 2, '#3b1f2b', 0, 10, 30.4, glass)] }] },
  'sensor.prox.e18': { header: 'none', shapes: [lying(9, 44, '#f97316', 0, 9, -9, 'z'), lying(8, 1, CHIP, 0, 9, -31.2, 'z'), lying(9.2, 5, CHIP, 0, 9, 4, 'z'), cable(0, 22, 18)] },
  'sensor.prox.industrial': { header: 'none', shapes: [lying(6, 42, ALU, 0, 7, -10, 'z', metal), lying(5.9, 6, '#1d4ed8', 0, 7, -31, 'z'), lying(7, 4, STEEL, 0, 7, -12, 'z', metal), lying(7, 4, STEEL, 0, 7, 0, 'z', metal), cable(0, 20, 20)] },
  'sensor.temp.ir': { board: BLUE, shapes: [rod(4, 5, STEEL, 0, TOP, -1.6, metal), rod(2, 0.2, '#1f2937', 0, TOP + 5, -1.6)] },
  'sensor.thermal.cam': { board: BLACK, shapes: [box(8, 4, 11, STEEL, 0, TOP, -3, metal), rod(2.2, 0.3, '#1f2937', 0, TOP + 4, -3)] },
  'sensor.thermocouple': { board: BLUE, shapes: [chip(5, 4, 4, -1), ...terminal(2, -10, -2, SCREW), lying(1.4, 20, '#8b95a3', -12, TOP + 4, -14, 'z', metal)] },
  'sensor.rtd': { board: BLUE, shapes: [chip(5, 5, 0, 1), ...terminal(4, 0, -8, '#2563eb')] },
  'sensor.pressure.analog': { header: 'pins', shapes: [box(18, 7, 17, WHITE, 0, 0, -3), lying(2.4, 12, WHITE, -4, 6, -9, 'z'), lying(2.4, 12, WHITE, 4, 6, -9, 'z')] },
  'sensor.air.i2c': { board: PURPLE, shapes: [box(4, 1.2, 4, STEEL, 0, TOP, -3, metal), chip(3, 3, 6, 0, 0.9)] },
  'sensor.air.uart': { header: 'pins', shapes: [box(50, 18, 32, '#8b95a3', 0, 0, -3, metal), rod(7, 0.4, CHIP, -14, 18, -3), ...many(5, (i) => box(1.4, 0.4, 16, CHIP, 4 + i * 4, 18, -3))] },
  'sensor.dust': { header: 'pins', shapes: [box(46, 16, 26, CHIP, 0, 0, -3), rod(4.5, 0.4, '#475569', -4, 16, -3), box(8, 0.4, 5, '#475569', 14, 16, -3)] },
  'sensor.accel.analog': { board: BLUE, shapes: [chip(4, 4, 0, -2, 1.2)] },
  'sensor.imu.9dof': { board: BLUE, shapes: [chip(5.2, 3.8, 0, -2, 1.1), box(3, 1, 1.4, STEEL, 8, TOP, -2, metal)] },
  'sensor.piezo': { board: RED, shapes: [rod(8, 0.5, GOLD, -3, TOP, -2, { finish: 'gold' }), rod(5.4, 0.3, WHITE, -3, TOP + 0.5, -2), box(4, 0.8, 2, CHIP, 10, TOP, -2)] },
  'sensor.radar.doppler': { board: GREEN, shapes: [chip(6, 4, -4, 0), rod(3.4, 0.2, GOLD, 10, TOP, 0, { finish: 'gold' }), box(8, 0.2, 1, GOLD, 10, TOP, -6, { finish: 'gold' })] },
  'sensor.radar.mmwave': { board: GREEN, shapes: [chip(5, 5, 8, -1, 0.9), ...[-12, -5].flatMap((x) => [-3, 2].map((z) => box(4, 0.15, 3, GOLD, x, TOP, z, { finish: 'gold' })))] },
  'sensor.light.i2c': { board: BLUE, shapes: [box(3, 1, 1.8, '#dbeafe', 0, TOP, -2, glass)] },
  'sensor.uv': { board: BLUE, shapes: [box(4, 1.2, 4, '#c4b5fd', 0, TOP, -3, glass)] },
  'sensor.mic.analog': { board: BLUE, shapes: [rod(4.8, 5, STEEL, -4, TOP, -1, metal), rod(3.8, 0.2, '#1f2937', -4, TOP + 5, -1), chip(3, 3, 6, -2, 0.9)] },
  'sensor.mic.i2s': { board: PURPLE, shapes: [box(3.8, 1.1, 3, GOLD, 0, TOP, -2, { finish: 'gold' }), rod(0.4, 0.1, CHIP, 0, TOP + 1.1, -2)] },
  'sensor.soil.resistive': { header: 'pins', shapes: [box(20, TOP, 16, BLUE, 0, 0, 22), chip(4, 4, 0, 20), ...[-1, 1].map((s) => box(6, TOP, 44, '#c9ced6', s * 6, 0, -8, metal)), box(20, TOP, 6, '#c9ced6', 0, 0, 12, metal)] },
  'sensor.float': { header: 'none', shapes: [lying(4, 42, WHITE, 0, 11, 0, 'z'), lying(11, 16, WHITE, 0, 11, -10, 'z'), lying(6.4, 2, WHITE, 0, 11, 6, 'z')] },
  'sensor.flow': { header: 'pins', shapes: [lying(8, 62, CHIP, 0, 11, 0, 'x'), lying(9.4, 8, CHIP, -27, 11, 0, 'x'), lying(9.4, 8, CHIP, 27, 11, 0, 'x'), rod(16, 27, CHIP, 0, 4, 0), rod(13, 0.4, '#dbeafe', 0, 31, 0, glass)] },
  'sensor.ph': { board: BLUE, shapes: probe([lying(6, 36, '#dbeafe', 2, TOP + 12, -10, 'x', glass), lying(6.2, 8, CHIP, -18, TOP + 12, -10, 'x')]) },
  'sensor.tds': { board: BLACK, shapes: [chip(6, 5, 4, 0), box(8, 6, 6, WHITE, -12, TOP, -8), ...trimmer(13, -6)] },
  'sensor.turbidity': { header: 'pins', shapes: [box(36, 3, 22, CHIP, 0, 0, -3), ...[-1, 1].map((s) => box(8, 15, 12, '#a8b4c4', s * 8, 3, -3, glass))] },
  'sensor.water.probe': { board: NAVY, shapes: probe([lying(5, 34, DARK, 3, TOP + 11, -10, 'x'), lying(5.1, 6, '#dbeafe', 22, TOP + 11, -10, 'x', glass)]) },
  'sensor.rs485': { header: 'none', shapes: [box(45, 15, 46, CHIP, 0, 0, 8), ...[-8, 0, 8].map((x) => lying(1.5, 26, STEEL, x, 7, -22, 'z', metal)), cable(0, 32, 8)] },
  'sensor.wind': { header: 'none', shapes: [rod(7, 40, CHIP, 0, 0, 0), rod(20, 4, CHIP, 0, 0, 0)], moves: [{ role: 'spin', axis: 'y', at: [0, 44, 0], shapes: [rod(8, 10, CHIP, 0, -4, 0), ...many(3, (i) => [{ geo: () => new THREE.CylinderGeometry(1.6, 1.6, 34, 12), color: CHIP, at: [Math.cos((i / 3) * TAU) * 20, 0, Math.sin((i / 3) * TAU) * 20] as Vec, turn: [0, -(i / 3) * TAU, Math.PI / 2] as Vec }, ball(12, CHIP, [Math.cos((i / 3) * TAU) * 42, 0, Math.sin((i / 3) * TAU) * 42])])] }] },
  'sensor.wind.vane': { header: 'none', shapes: [rod(7, 46, CHIP, 0, 0, 0), rod(20, 4, CHIP, 0, 0, 0), rod(8, 8, CHIP, 0, 46, 0), box(3, 3, 78, CHIP, 0, 49, 4), box(1.6, 22, 24, CHIP, 0, 42, 38), { geo: () => new THREE.ConeGeometry(6, 16, 20), color: '#dc2626', at: [0, 50.5, -42], turn: [-Math.PI / 2, 0, 0] }] },
  'sensor.hall.linear': { board: BLACK, shapes: [box(4, 3, 1.6, CHIP, 0, TOP + 1, -5), rod(1.5, 1, '#dc2626', 5, TOP, 0, glass)] },
  'sensor.power.i2c': { board: PURPLE, shapes: [chip(3, 3, 0, 1, 0.9), box(6, 0.8, 3, CHIP, 0, TOP, -2.4), ...terminal(2, 0, -7.4, '#2563eb')] },
  'sensor.ct': { header: 'none', shapes: [box(32, 22, 38, '#1d4ed8', 0, 0, -9), lying(7, 38.4, CHIP, 0, 11, -9, 'z'), box(32.2, 1, 38.2, '#1e3a8a', 0, 13, -9), cable(0, 20, 20)] },
  'sensor.voltage.ac': { board: BLUE, shapes: [box(18, 17, 17, '#1d4ed8', -3, TOP, -1), ...terminal(2, -19, -1, SCREW), ...trimmer(13, -3), chip(5, 4, 20, -3)] },
  'sensor.encoder.magnetic': { board: BLACK, shapes: [chip(5, 4, 0, -1, 1.3), rod(3, 2.5, STEEL, 0, TOP + 2.4, -1, metal)] },
  'sensor.encoder.incremental': { header: 'none', shapes: [rod(19, 32, CHIP, 0, 0, 0), rod(10, 5, STEEL, 0, 32, 0, metal), rod(3, 9, STEEL, 0, 37, 0, metal), cable(0, 19, 8)] },
  'sensor.heart.i2c': { board: BLACK, shapes: [box(5.6, 1.5, 3.3, '#1f2937', 0, TOP, -2.4, glass), box(1, 0.1, 1, '#ef4444', -1.6, TOP + 1.5, -2.4)] },
  'sensor.bio': { board: RED, shapes: [chip(4, 4, 0, 0, 0.9), box(12, 6, 8, CHIP, 0, TOP, -9), box(3, 0.3, 3, WHITE, -12, TOP, 2)] },
  'sensor.fingerprint': { header: 'pins', shapes: [box(56, 14, 15, CHIP, 0, 0, -2), box(20, 7, 14, '#111827', -12, 14, -2), box(16, 0.4, 11, '#0e7490', -12, 21, -2, glass)] },
  'sensor.camera.ov7670': { board: GREEN, shapes: [box(16, 6, 16, CHIP, 0, TOP, -4), rod(7, 13, CHIP, 0, TOP + 6, -4), rod(4.4, 0.4, '#1e293b', 0, TOP + 19, -4, glass), rod(7.3, 3, DARK, 0, TOP + 14, -4)] },
  'sensor.touch.4': { board: RED, shapes: many(4, (i) => rod(4.4, 0.15, '#7f1d1d', i % 2 ? 9 : -9, TOP, i < 2 ? -9 : 2)) },
  'sensor.touch.i2c': { board: RED, shapes: [chip(4, 4, 0, 1, 0.9), ...many(12, (i) => rod(0.8, 0.15, GOLD, spread(12, 2.3)(i), TOP, -8, { finish: 'gold' }))] },

  // ---------- motores e atuadores ----------
  'actuator.motor.n20': canMotor(6, 15, -5, { r: 1.5, length: 9, z: 16 }, STEEL, [box(12, 10, 9, GOLD, 0, 1, 7, { finish: 'gold' }), lying(4, 1, WHITE, 0, 6, -13, 'z')]),
  'actuator.motor.gear': canMotor(12.5, 22, 15, { r: 2, length: 10, z: 30 }, STEEL, [lying(12, 31, DARK, 0, 12.5, -11, 'z'), lying(9, 3, WHITE, 0, 12.5, -28, 'z'), lying(3.5, 3, STEEL, 0, 12.5, 27, 'z', metal)]),
  'actuator.motor.775': canMotor(21, 66, -8, { r: 2.5, length: 20, z: 38 }, DARK, [lying(20.6, 4, STEEL, 0, 21, 27, 'z', metal), lying(8.5, 4, STEEL, 0, 21, 30, 'z', metal), lying(21.1, 6, STEEL, 0, 21, -38, 'z', metal)]),
  'actuator.motor.encoder': canMotor(12.5, 22, 20, { r: 2, length: 10, z: 35 }, STEEL, [lying(12, 31, DARK, 0, 12.5, -6, 'z'), lying(11, 1.6, '#15803d', 0, 12.5, -24, 'z'), lying(6, 4, CHIP, 0, 12.5, -28, 'z'), box(15, 6, 4, WHITE, 0, 1, -32)]),
  'actuator.solenoid': { header: 'none', shapes: [box(30, 26, 36, '#8b95a3', 0, 0, 4, metal), box(24, 26.4, 28, '#1d4ed8', 0, -0.1, 4)], moves: [{ role: 'spin', axis: 'slide', travel: [0, 0, 9], at: [0, 13, -18], shapes: [lying(4, 24, STEEL, 0, 0, 0, 'z', metal), { geo: () => spring(6, 9, 6, 0.5), color: STEEL, at: [0, 0, -2], turn: [0, Math.PI / 2, 0], ...metal }] }] },
  'actuator.magnet': { header: 'none', shapes: [rod(12.5, 20, STEEL, 0, 0, -3, metal), tube(9.5, 5.5, 0.4, '#b45309', [0, 20, -3]), cable(0, 13, 8)] },
  'actuator.valve': { header: 'none', shapes: [lying(10, 58, WHITE, 0, 12, 0, 'x'), lying(12, 9, '#1d4ed8', -24, 12, 0, 'x'), rod(16, 12, WHITE, 0, 8, 0), box(24, 28, 30, CHIP, 0, 22, 6)] },
  'actuator.linear': { header: 'none', shapes: [lying(11, 92, ALU, 0, 13, -18, 'z', metal), box(40, 42, 34, CHIP, 0, 0, 52), lying(14, 6, CHIP, 0, 13, -62, 'z')], moves: [{ role: 'spin', axis: 'slide', travel: [0, 0, -34], at: [0, 13, -60], shapes: [lying(6.5, 50, STEEL, 0, 0, 8, 'z', metal), lying(8, 8, STEEL, 0, 0, -16, 'z', metal)] }] },
  'actuator.pump.12v': { header: 'none', shapes: [lying(15, 44, DARK, 0, 20, 16, 'z'), rod(23, 30, CHIP, 0, 5, -24), lying(4, 16, CHIP, -12, 20, -44, 'z'), lying(4, 16, CHIP, 12, 20, -44, 'z')], moves: [{ role: 'spin', axis: 'y', at: [0, 35, -24], shapes: [box(26, 2, 5, '#f97316', 0, 0, 0), rod(5, 3, '#f97316', 0, 0, 0)] }] },
  'actuator.fan.axial': { header: 'none', shapes: [...[-1, 1].flatMap((s) => [box(40, 10, 3, CHIP, 0, 0, s * 18.5), box(3, 10, 40, CHIP, s * 18.5, 0, 0)]), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => rod(4, 10, CHIP, x * 16, 0, z * 16))), box(38, 1.4, 3, CHIP, 0, 0, 0), box(3, 1.4, 38, CHIP, 0, 0, 0)], moves: [{ role: 'spin', axis: 'y', at: [0, 2, 0], shapes: [rod(7, 7, '#1f2937', 0, 0, 0), ...many(7, (i) => { const a = (i / 7) * TAU; return { geo: () => { const g = new THREE.BoxGeometry(11.5, 0.8, 7); g.rotateX(0.55); return g; }, color: '#374151', at: [Math.cos(a) * 11.5, 3.5, Math.sin(a) * 11.5] as Vec, turn: [0, -a, 0] as Vec }; })] }] },
  'actuator.peltier': { header: 'none', shapes: [box(40, 1, 40, WHITE, 0, 0, -5), box(38, 1.8, 38, '#8a6d3b', 0, 1, -5), box(40, 1, 40, WHITE, 0, 2.8, -5), lying(1, 12, '#dc2626', -2.5, 2, 20, 'z'), lying(1, 12, CHIP, 2.5, 2, 20, 'z')] },
  'actuator.servo.continuous': { header: 'none', shapes: [box(22.5, 22.5, 12.2, '#111827', 0, 0, 0), box(32, 2.4, 12.2, '#111827', 0, 15.6, 0), rod(5.9, 4, '#111827', 5.2, 22.5, 0), rod(2.3, 3, WHITE, 5.2, 26.5, 0)], moves: [{ role: 'servo_spin', at: [5.2, 28, 0], shapes: [rod(10.5, 1.8, WHITE, 0, 0, 0), ...many(4, (i) => rod(1.3, 0.1, CHIP, Math.cos((i / 4) * TAU) * 7, 1.8, Math.sin((i / 4) * TAU) * 7))] }] },
  'actuator.gripper': { header: 'none', shapes: [box(40, 3, 44, ALU, 0, 6, 26, metal), box(22, 26, 40, CHIP, 0, 9, 26), rod(8, 3, GOLD, -9, 9, 0, { finish: 'gold' }), rod(8, 3, GOLD, 9, 9, 0, { finish: 'gold' })], moves: [-1, 1].map((side) => ({ role: 'grip', side: -side, at: [side * 9, 12, 0] as Vec, shapes: [box(7, 3, 34, ALU, side * 4, 0, -16, metal), box(5, 10, 26, DARK, side * 1, -3, -40)] })) },
  'actuator.servo.bus': { header: 'none', shapes: [box(32, 40, 44, '#111827', 0, 0, -3), rod(10, 2, ALU, 0, 40, -12, metal), rod(2, 1, CHIP, 0, 42, -12)] },
  'actuator.motor.nema23': { header: 'none', shapes: [box(57, 10, 57, STEEL, 0, 0, 0, metal), box(57, 30, 57, DARK, 0, 10, 0), box(57, 10, 57, STEEL, 0, 40, 0, metal), rod(19, 2, STEEL, 0, 50, 0, metal), rod(3.2, 20, STEEL, 0, 52, 0, metal), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => rod(2.4, 0.2, CHIP, x * 23.5, 50, z * 23.5)))], moves: [stepPointer(0, 62, 0, 20)] },
  'actuator.motor.brushless': { header: 'none', shapes: [rod(11, 4, ALU, 0, 0, 0, metal), box(30, 2, 7, ALU, 0, 0, 0, metal), ...[-5.08, 0, 5.08].map((x) => lying(1.1, 12, CHIP, x, 2.4, 15, 'z'))], moves: [{ role: 'esc_spin', at: [0, 4.4, 0], shapes: [tube(14, 11.6, 15, '#dc2626', [0, 0, 0], metal), rod(13.8, 2, '#dc2626', 0, 15, 0, metal), rod(2.5, 9, STEEL, 0, 17, 0, metal), ...many(6, (i) => box(3.4, 0.3, 5, CHIP, Math.cos((i / 6) * TAU) * 8.4, 17, Math.sin((i / 6) * TAU) * 8.4, { turn: [0, -(i / 6) * TAU, 0] }))] }] },
  'driver.esc': { header: 'none', shapes: [box(38, 8, 18, '#1f2937', 0, 0, 0), box(30, 0.3, 12, '#f5c518', 0, 8, 0), ...[-7.62, 0, 7.62].map((x) => lying(1.4, 5, CHIP, x, 3, -10.5, 'z'))], label: { at: [0, 8.45, 0], w: 28, d: 7, ink: '#111827', text: 'ESC' } },
  'driver.drv8871': { board: BLUE, shapes: [chip(5, 4, 0, 0, 1.6), ...terminal(2, 0, -6.4, '#2563eb')] },
  'driver.pwmdir': { board: GREEN, shapes: [...many(4, (i) => box(10, 15, 4.4, CHIP, spread(4, 12)(i), TOP, 2)), ...terminal(4, 0, -15, SCREW), rod(5, 14, '#1f2937', 24, TOP, 10)] },
  'driver.tb6600': { header: 'none', shapes: [box(96, 6, 56, CHIP, 0, 0, 0), box(96, 24, 42, '#111827', 0, 6, -7), ...many(12, (i) => box(3, 26, 42, '#1f2937', spread(12, 8)(i), 6.2, -7)), ...terminal(6, -28, 24, SCREW), ...terminal(6, 20, 24, SCREW)], label: { at: [0, 32.4, -7], w: 50, d: 9, ink: '#f8fafc' } },
  'driver.pca9685': { board: BLUE, shapes: [chip(10, 6, -8, 1), ...terminal(2, 16, 8, SCREW), ...many(4, (i) => box(9.6, 2.4, 2.4, [CHIP, '#facc15', '#dc2626', CHIP][i], spread(4, 14)(i), TOP, -6.6))] },

  // ---------- módulos ----------
  'module.radio.uart': { board: GREEN, shapes: serialRadio(26, 14) },
  'module.radio.lora': { board: BLUE, shapes: [shield(14, 11, 0, -3, 2.2), ring(2, 0.6, GOLD, [7, TOP + 1, -9], { finish: 'gold' })] },
  'module.radio.e32': { board: RED, shapes: [shield(17, 20, 0, -3), lying(3, 9, GOLD, 0, TOP + 3, -20, 'z', { finish: 'gold' })] },
  'module.radio.xbee': { board: '#1e40af', shapes: [shield(18, 15, 0, 0, 2.4), box(9, 0.3, 5, '#3b5bbd', 0, TOP, -11)] },
  'module.rf433.tx': { board: GREEN, shapes: [rod(4.6, 3.4, STEEL, -3, TOP, -3, metal), ring(1.8, 0.5, GOLD, [6, TOP + 2, -4], { finish: 'gold' })] },
  'module.rf433.rx': { board: GREEN, shapes: [chip(6, 4, -7, -2), box(7, 6, 5, STEEL, 5, TOP, -2, metal), ring(1.8, 0.5, GOLD, [12, TOP + 2, -3], { finish: 'gold' })] },
  'module.nfc': { board: RED, shapes: [chip(6, 6, 0, 4, 1), ...[24, 21, 18].map((r): Shape => ({ geo: () => new THREE.TorusGeometry(r, 0.35, 6, 4), color: '#fca5a5', at: [0, TOP, -3], turn: [Math.PI / 2, 0, Math.PI / 4] }))] },
  'module.rfid.125k': { board: GREEN, shapes: [chip(9, 5, -2, 0), chip(6, 4, 10, 0), box(3.4, 3.4, 10, STEEL, -13, TOP, -2, metal)] },
  'module.rs232': { board: BLUE, shapes: [box(31, 11, 11, STEEL, 0, TOP, -12, metal), box(18, 7, 6, '#1d4ed8', 0, TOP + 2, -19), chip(9, 4, 0, 2)] },
  'module.rs485': { board: BLUE, shapes: [chip(6, 4.6, -2, 0), ...terminal(2, 12, -2, SCREW)] },
  'module.can': { board: BLUE, shapes: [chip(11, 7, 2, 1), chip(5, 4, -10, 1), box(10, 3.6, 4, STEEL, -12, TOP, -6, metal), ...terminal(2, 8, -9, SCREW)] },
  'module.can.transceiver': { board: RED, shapes: [chip(5, 4, 0, -2)] },
  'module.ethernet': { board: BLUE, shapes: [box(21, 13.5, 16, STEEL, -16, TOP, -4, metal), box(0.4, 9, 12, CHIP, -26.6, TOP + 2, -4), chip(8, 8, 6, 0, 1.2)] },
  'module.usb.ttl': { board: BLUE, shapes: [box(13, 4.6, 12, STEEL, -18, TOP, 0, metal), chip(5, 5, 2, -1, 1), rod(0.9, 1, '#22c55e', 10, TOP, -4, glass)] },
  'module.gsm': { board: RED, shapes: [shield(16, 16, 2, -2, 2.6), ring(2, 0.6, GOLD, [-9, TOP + 1, -7], { finish: 'gold' })] },
  'display.lcd2004': { board: '#14532d', shapes: [box(97, 7, 40, CHIP, 0, TOP, -2), box(77, 0.3, 26, '#2747d9', 0, TOP + 7, -2), ...[0, 1, 2, 3].flatMap((r) => many(20, (i) => box(2.9, 0.1, 4.6, '#4767ef', spread(20, 3.7)(i), TOP + 7.3, -11 + r * 6)))] },
  'display.lcd12864': { board: '#14532d', shapes: [box(78, 8, 50, CHIP, 0, TOP, -4), box(64, 0.3, 36, '#1d4ed8', 0, TOP + 8, -4), ...many(4, (i) => box(i % 2 ? 30 : 46, 0.1, 3, '#a9c0ff', i % 2 ? -14 : -6, TOP + 8.3, -15 + i * 7))] },
  'display.nokia5110': { board: '#b91c1c', shapes: [box(40, 4, 34, STEEL, 0, TOP, -3, metal), box(34, 0.3, 24, '#a7b98e', 0, TOP + 4, -3), ...many(3, (i) => box([22, 28, 16][i], 0.1, 2.4, '#35402c', -3, TOP + 4.3, -10 + i * 7))] },
  'display.tft': { board: RED, shapes: [...screen(48, 68, 0, -6, '#0b1220'), box(40, 0.1, 10, '#2563eb', 0, TOP + 3.3, -30), ...many(3, (i) => box(11, 0.1, 14, ['#f97316', '#22c55e', '#a855f7'][i], spread(3, 13.5)(i), TOP + 3.3, -14)), box(40, 0.1, 18, '#1e293b', 0, TOP + 3.3, 8)] },
  'display.tft.round': { board: BLACK, shapes: [rod(18, 2.4, CHIP, 0, TOP, -4), rod(16.4, 0.2, '#0b1220', 0, TOP + 2.4, -4, glass), ring(13, 0.5, '#38bdf8', [0, TOP + 2.8, -4]), box(0.8, 0.2, 9, WHITE, 0, TOP + 2.7, -8), box(7, 0.2, 0.8, '#f97316', 3, TOP + 2.7, -4)] },
  'display.nextion': { board: GREEN, shapes: [...screen(80, 44, 0, -2, '#0b1220', 5), ...many(3, (i) => box(20, 0.1, 12, ['#0ea5e9', '#22c55e', '#f97316'][i], spread(3, 24)(i), TOP + 5.3, -8)), box(68, 0.1, 10, '#1e293b', 0, TOP + 5.3, 8)] },
  'display.epaper': { board: BLUE, shapes: [box(79, 1.2, 30, '#e8e9e4', -2, TOP, -3), box(40, 0.1, 6, '#1f2937', -18, TOP + 1.2, -10), box(56, 0.1, 2, '#1f2937', -10, TOP + 1.2, -1), box(50, 0.1, 2, '#b91c1c', -13, TOP + 1.2, 4)] },
  'display.hub75': { header: 'none', shapes: [box(160, 12, 160, CHIP, 0, 0, 0), ...many(64, (i) => box(8, 0.5, 8, ['#7f1d1d', '#14532d', '#1e3a8a', '#1f2937', '#1f2937'][(i * 7) % 5], spread(8, 19)(i % 8), 12, spread(8, 17)(Math.floor(i / 8)) - 6))] },
  'indicator.neopixel.strip': { board: '#f8fafc', ink: '#111827', header: 'none', shapes: many(6, (i) => [box(5, 1.5, 5, WHITE, -40 + i * 18, TOP, 0), rod(1.7, 0.1, '#fde68a', -40 + i * 18, TOP + 1.5, 0)]) },
  'indicator.neopixel.ring': { header: 'none', shapes: [tube(22, 14, TOP, CHIP, [0, 0, 0]), ...many(12, (i) => { const a = (i / 12) * TAU; return [box(5, 1.5, 5, WHITE, Math.cos(a) * 18, TOP, Math.sin(a) * 18, { turn: [0, -a, 0] }), rod(1.6, 0.1, '#fde68a', Math.cos(a) * 18, TOP + 1.5, Math.sin(a) * 18)]; })] },
  'indicator.led.power': { header: 'none', shapes: [{ geo: () => new THREE.CylinderGeometry(10, 10, 1.6, 6), color: WHITE, at: [0, 0.8, 0] }, rod(4, 1.6, CHIP, 0, TOP, 0), dome(3.4, '#fff7d6', 0, TOP + 1.6, 0, { ...glass, lamp: 'on', glow: '#fff1c2' })] },
  'indicator.speaker': { header: 'none', shapes: [tube(25, 20, 4, CHIP, [0, 12, 0]), { geo: () => new THREE.ConeGeometry(21, 9, 40, 1, true), color: '#2b3038', at: [0, 10, 0], turn: [Math.PI, 0, 0], finish: 'matte' }, dome(7, '#3a414c', 0, 9, 0), rod(13, 8, STEEL, 0, 0, 0, metal), box(8, 2, 5, '#c08a3e', 0, 4, 18)] },
  'indicator.tower': { header: 'none', shapes: [rod(26, 24, CHIP, 0, 0, 0), tower(24, '#16a34a', 'green', '#22ff55'), tower(56, '#eab308', 'yellow', '#ffc400'), tower(88, '#dc2626', 'red', '#ff1e1e'), ...[54, 86].map((y) => rod(25, 2, CHIP, 0, y, 0)), rod(25, 4, CHIP, 0, 118, 0)] },
  'module.relay.8ch': { board: BLUE, shapes: [...relays(8, -3).map((s) => ({ ...s, at: [s.at[0] * 0.96, s.at[1], s.at[2]] as Vec })), ...terminal(24, 0, -21, '#2563eb')] },
  'module.relay.bare': { header: 'none', shapes: [box(19, 15, 15.5, '#1d4ed8', 0, 0, 0)], label: { at: [0, 15.1, 0], w: 15, d: 4, ink: '#dbeafe', text: 'RELÉ 5V' } },
  'module.ssr': { header: 'none', shapes: [box(45, 20, 62, CHIP, 0, 3, 0), box(45, 3, 62, ALU, 0, 0, 0, metal), box(28, 0.3, 20, WHITE, 0, 23, 0), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => rod(4, 1, STEEL, x * 13, 22.8, z * 24, metal))), rod(1.6, 1, '#dc2626', 0, 23, 17, glass)], label: { at: [0, 23.45, 0], w: 26, d: 7, ink: '#111827', text: 'SSR' } },
  'module.contactor': { header: 'none', shapes: [box(45, 58, 75, '#e2e8f0', 0, 0, 0), box(45, 24, 46, '#374151', 0, 58, 0), box(14, 3, 14, '#111827', 0, 82, 0)], label: { at: [0, 85.2, 0], w: 12, d: 5, text: '24V' } },
  'module.adc': { board: BLUE, shapes: [chip(3, 3, 0, 0, 1)] },
  'module.dac': { board: GREEN, shapes: [chip(3, 1.8, 0, -1, 1.1)] },
  'module.dds': { board: BLUE, shapes: [chip(3, 3, -3, -2, 1), box(5, 1.6, 3.2, STEEL, 4, TOP, -2, metal)] },
  'module.expander': { board: BLUE, shapes: [chip(10, 7, 2, 0, 2.2), box(7, 5, 5, CHIP, -14, TOP, 0)] },
  'module.i2cmux': { board: BLACK, shapes: [chip(8, 5, 0, 0, 1.1)] },
  'module.mux16': { board: RED, shapes: [chip(15, 6, 0, 0, 1.8)] },
  'module.audio.mp3': { board: BLUE, shapes: [box(14, 1.9, 14, STEEL, 0, TOP, -1, metal), box(11, 0.7, 3, CHIP, 0, TOP + 0.5, -9)] },
  'module.audio.recorder': { board: GREEN, shapes: [chip(18, 8, 0, 0, 2.4), ...['#dc2626', '#facc15', '#22c55e'].map((c, i) => rod(2.6, 4, c, -12 + i * 12, TOP, -12)), rod(4.6, 5, STEEL, 16, TOP, 0, metal)] },
  'module.audio.amp': { board: BLUE, shapes: [chip(10, 4, 0, 0, 1.6), rod(2.5, 2.6, '#1f2937', -7, TOP, 0)] },
  'module.audio.i2s': { board: BLACK, shapes: [chip(3, 3, 0, 0, 0.9), ...terminal(2, 0, -5.4, '#2563eb')] },

  // ---------- botões e chaves ----------
  'input.emergency': { header: 'none', shapes: [rod(20, 22, CHIP, 0, 0, 0), rod(19, 5, '#facc15', 0, 22, 0), rod(8, 10, CHIP, 0, 27, 0), { geo: () => new THREE.LatheGeometry([[0, 0], [16, 0], [17, 3], [15, 9], [0, 12]].map(([x, y]) => new THREE.Vector2(x, y)), 40), color: '#dc2626', at: [0, 36, 0] }] },
  'input.switch.toggle': { header: 'none', shapes: [box(21, 11, 15, CHIP, 0, 0, 0), box(21, 2, 15, '#1f2937', 0, 11, 0), { geo: () => new THREE.BoxGeometry(15, 4, 10).rotateZ(0.14), color: '#dc2626', at: [0, 14, 0] }] },
  'input.switch.rotary': { header: 'pins', shapes: [rod(12, 9, '#4b5563', 0, 0, -2), rod(4.5, 5, STEEL, 0, 9, -2, metal), rod(8, 10, CHIP, 0, 14, -2), box(1, 0.3, 7, WHITE, 0, 24, -5)] },
  'input.keypad.3x4': { header: 'pins', shapes: [box(53, 0.8, 70, '#1f2937', 0, 0, -3.5), ...many(12, (i) => box(13, 0.5, 12, '#1d4ed8', spread(3, 16)(i % 3), 0.8, -28 + Math.floor(i / 3) * 15.5))] },

  // ---------- energia ----------
  'power.converter.boost': { board: BLUE, shapes: [box(7, 4, 7, '#3f3f46', 0, TOP, -3), chip(3, 2, -7, -3, 1.1), box(4.4, 9, 6, '#1d4ed8', 9, TOP, -4)] },
  'power.supply.5v': pack(60, 40, 28, '#1b1f26', '5V'),
  'power.supply.12v': pack(110, 78, 36, '#1b1f26', '12V', [box(20, 0.3, 4, '#22c55e', 30, 36, -24)]),
  'power.supply.24v': { header: 'none', shapes: [box(40, 100, 84, '#c5ccd6', 0, 0, -3, metal), ...many(6, (i) => box(30, 0.4, 2, '#4b5563', 0, 100, -38 + i * 7)), rod(2, 1, '#22c55e', 12, 100, 28, glass)], label: { at: [0, 100.3, 14], w: 30, d: 9, ink: '#111827', text: '24V' } },
  'power.battery.lipo1s': pack(50, 34, 7, '#9aa4b2', '3,7V'),
  'power.battery.lipo3s': pack(75, 35, 25, '#1d4ed8', '3S 11,1V', [box(8, 6, 4, WHITE, -24, 8, 14)]),
  'power.battery.lipo4s': pack(78, 38, 32, '#7e22ce', '4S 14,8V', [box(10, 6, 4, WHITE, -24, 8, 15)]),
  'power.battery.lipo6s': pack(140, 45, 45, '#b91c1c', '6S 22,2V', [box(16, 6, 4, WHITE, -44, 8, 19)]),
  'power.battery.lead12': { header: 'none', shapes: [box(90, 90, 70, '#1b1f26', 0, 0, 0), box(90, 4, 70, '#2b3038', 0, 90, 0), box(8, 6, 5, '#dc2626', -30, 94, -24), box(8, 6, 5, '#111318', 30, 94, -24), lying(1.8, 8, '#dc2626', -2.54, 6, 35, 'z'), lying(1.8, 8, CHIP, 2.54, 6, 35, 'z')], label: { at: [0, 94.3, 4], w: 62, d: 16, ink: '#f8fafc', text: '12V' } },
  'power.battery.lifepo4': { header: 'none', shapes: [box(75, 6, 30, CHIP, 0, 0, 0), lying(12.5, 62, '#0ea5e9', 0, 15, 0, 'x'), lying(7, 64, STEEL, 0, 15, 0, 'x', metal)] },
  'power.battery.nimh4': { header: 'none', shapes: [...many(4, (i) => lying(7, 50, '#16a34a', spread(4, 14.4)(i), 8, -2, 'z')), box(58, 15, 30, '#15803d', 0, 0.6, -2)], label: { at: [0, 15.7, -2], w: 42, d: 9, ink: '#f8fafc', text: 'NiMH 4,8V' } },
  'power.charger.tp4056': { board: BLUE, shapes: [box(9, 3.4, 7, STEEL, 0, TOP, -6, metal), chip(5, 4, 0, 1), rod(0.8, 0.8, '#dc2626', -9, TOP, -2, glass), rod(0.8, 0.8, '#2563eb', 9, TOP, -2, glass)] },
  'power.bms': { board: GREEN, shapes: [...many(4, (i) => chip(5, 4, spread(4, 9)(i), 1)), ...[-18, -9, 9, 18].map((x) => box(5, 0.2, 3, GOLD, x, TOP, -3, { finish: 'gold' }))] },
  'power.solar.panel': { header: 'none', shapes: [box(110, 2, 69, '#0b1a3a', 0, 0, 0), ...many(12, (i) => box(16, 0.3, 30, '#16357a', spread(6, 17.4)(i % 6), 2, i < 6 ? -16 : 16, glass)), box(106, 0.1, 0.7, STEEL, 0, 2.3, -16, metal), box(106, 0.1, 0.7, STEEL, 0, 2.3, 16, metal)] },
  'power.solar.controller': { header: 'none', shapes: [box(134, 35, 62, '#1e3a8a', 0, 0, -4), box(44, 0.4, 22, '#a7b98e', -18, 35, -14), rod(5, 1.6, '#1f2937', 26, 35, -14), rod(5, 1.6, '#1f2937', 44, 35, -14), box(66, 10, 10, SCREW, 0, 0, 28)] },
};

/** Um visual para cada família: os desenhados um a um e os que seguem o encapsulamento. */
export const FAMILY_LOOKS: Record<string, Look> = Object.fromEntries(
  FAMILY_PARTS.map((m): [string, Look] => {
    const { width, depth, height } = m.physical.dimensionsMm;
    if (byId[m.id]) return [m.id, byId[m.id]];
    const mech = MECH_SHAPES[m.id];
    if (mech === 'board') return [m.id, { board: '#b9843f', header: 'none', shapes: many(18 * 24, (i) => box(1.5, 0.05, 1.5, '#d7a566', spread(24, 2.54)(i % 24), TOP, spread(18, 2.54)(Math.floor(i / 24)), { finish: 'gold' })) }];
    if (mech) return [m.id, { header: 'none', shapes: MECH[mech](width, depth, height, m.id) }];
    if (m.id === 'input.switch.dip') return [m.id, { ...chipBody(m, '#dc2626'), label: undefined }];
    if (new Set(m.pins.map((p) => p.posMm[2])).size === 2) return [m.id, chipBody(m)];
    return [m.id, height === 10 ? { shapes: to92() } : to220()];
  }),
);
