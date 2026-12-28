import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mergePart } from '../scene/mergeStatic.js';
import { ball, box, DARK, ease, live, mat, mesh, tube, WOOD, type V3 } from './houseKit.js';
import type { Device, HouseState } from './places.js';

type Add = <T extends THREE.Object3D>(o: T) => T;
type Led = (at: V3, color: string) => (level: number) => void;
/** Avança as partes extras. Devolve true enquanto algo se mexe sozinho. */
type Update = (state: HouseState, devices: Partial<Record<Device, number>>, dt: number, t: number) => boolean;

/** O que não se mexe: correio, tonel, piscina, canto do cachorro, armário de remédios e cafeteira. */
function buildStill(root: THREE.Group): void {
  // Caixa de correio
  const red = mat('#b8433a', 0.45);
  root.add(tube(0.035, 0.8, [-1.0, 0.4, 2.75], mat(WOOD, 0.7)));
  root.add(box([0.36, 0.03, 0.3], [-1.0, 0.79, 2.75], red), box([0.03, 0.28, 0.3], [-1.17, 0.93, 2.75], red), box([0.03, 0.28, 0.3], [-0.83, 0.93, 2.75], red), box([0.36, 0.28, 0.03], [-1.0, 0.93, 2.61], red), box([0.42, 0.04, 0.36], [-1.0, 1.08, 2.75], red, 0.015));

  // Calha, cano e tonel da chuva
  const gutter = mat('#8a929b', 0.4, 0.6);
  root.add(box([6.6, 0.05, 0.09], [0.12, 2.6, -0.27], gutter));
  const pipe = new THREE.CatmullRomCurve3([[3.4, 2.58, -0.27], [3.5, 2.4, -0.6], [3.62, 2.2, -1.2], [3.62, 1.35, -1.3]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  root.add(mesh(new THREE.TubeGeometry(pipe, 20, 0.035, 8), gutter, [0, 0, 0]));
  for (const y of [0.1, 0.98]) root.add(mesh(new THREE.TorusGeometry(0.31, 0.02, 8, 30).rotateX(Math.PI / 2), mat('#2f5d7c', 0.4), [3.62, y, -1.3]));

  // Piscina
  root.add(mesh(new THREE.TorusGeometry(0.62, 0.09, 12, 40).rotateX(Math.PI / 2), mat('#3f9fd0', 0.35), [6.5, 0.1, 0.5]));
  root.add(mesh(new THREE.TorusGeometry(0.62, 0.075, 12, 40).rotateX(Math.PI / 2), mat('#f4f7f8', 0.35), [6.5, 0.24, 0.5]));

  // Canto do cachorro
  const wood = mat('#b5794a', 0.75);
  root.add(box([0.66, 0.5, 0.6], [6.6, 0.25, 2.35], wood, 0.02), box([0.32, 0.36, 0.02], [6.6, 0.2, 2.66], mat('#2b211a')));
  for (const side of [-1, 1]) {
    const slope = box([0.46, 0.04, 0.72], [6.6 + side * 0.18, 0.62, 2.35], mat('#8d4b34'));
    slope.rotation.z = -side * 0.62;
    root.add(slope);
  }
  root.add(mesh(new THREE.TorusGeometry(0.12, 0.03, 8, 26).rotateX(Math.PI / 2), mat('#d8574a', 0.4), [5.45, 0.06, 2.72]), tube(0.12, 0.02, [5.45, 0.02, 2.72], mat('#d8574a', 0.4)));
  root.add(tube(0.025, 0.5, [5.45, 0.25, 2.48], mat('#8a929b', 0.4, 0.7)), box([0.05, 0.04, 0.2], [5.45, 0.5, 2.56], mat('#8a929b', 0.4, 0.7)));
  root.add(box([0.26, 0.5, 0.26], [4.95, 0.45, 2.5], mat('#e8c04a', 0.5), 0.02), box([0.3, 0.05, 0.3], [4.95, 0.72, 2.5], mat(DARK), 0.01), box([0.2, 0.2, 0.2], [4.95, 0.1, 2.46], mat(DARK)));
  root.add(tube(0.13, 0.05, [4.95, 0.03, 2.8], mat('#5a8fc0', 0.4), 0.15));

  // Armário de remédios
  root.add(box([0.36, 0.42, 0.03], [2.79, 1.3, -1.48], mat('#f3f6f7', 0.4)), box([0.36, 0.02, 0.14], [2.79, 1.1, -1.41], mat('#f3f6f7', 0.4)), box([0.36, 0.02, 0.14], [2.79, 1.5, -1.41], mat('#f3f6f7', 0.4)), box([0.34, 0.015, 0.12], [2.79, 1.3, -1.41], mat('#dfe5e8', 0.4)));
  for (const x of [2.62, 2.96]) root.add(box([0.02, 0.42, 0.14], [x, 1.3, -1.41], mat('#f3f6f7', 0.4)));
  for (const [x, y, tone] of [[2.7, 1.16, '#e08a3c'], [2.8, 1.16, '#5a8fc0'], [2.88, 1.36, '#e08a3c'], [2.74, 1.36, '#74a892']] as const) root.add(tube(0.025, 0.1, [x, y, -1.4], mat(tone, 0.4)));

  // Cafeteira
  root.add(box([0.2, 0.05, 0.22], [-1.62, 0.99, -1.24], mat(DARK, 0.4), 0.01), box([0.2, 0.3, 0.08], [-1.62, 1.14, -1.33], mat(DARK, 0.4), 0.01), box([0.2, 0.08, 0.2], [-1.62, 1.3, -1.25], mat(DARK, 0.4), 0.015));
  root.add(tube(0.065, 0.12, [-1.62, 1.08, -1.2], mat('#8a5a34', 0.15), 0.055));
}

function buildCar(): THREE.Group {
  const car = new THREE.Group();
  const paint = mat('#c4473c', 0.3, 0.25);
  car.add(box([1.15, 0.36, 2.1], [0, 0.42, 0], paint, 0.12), box([0.98, 0.34, 1.15], [0, 0.74, -0.15], mat('#2a333d', 0.12), 0.12), box([0.94, 0.05, 0.9], [0, 0.92, -0.18], paint, 0.02));
  for (const x of [-0.55, 0.55]) for (const z of [-0.65, 0.65]) {
    const wheel = tube(0.2, 0.14, [x, 0.27, z], mat('#1d2024', 0.9));
    wheel.rotation.z = Math.PI / 2;
    car.add(wheel);
  }
  for (const x of [-0.4, 0.4]) car.add(box([0.2, 0.1, 0.03], [x, 0.48, 1.06], mat('#fff4d0', 0.2), 0.01));
  car.add(box([0.36, 0.09, 0.02], [0, 0.36, 1.06], mat('#f3f4f5')));
  mergePart(car);
  return car;
}

function buildDog(): { body: THREE.Group; head: THREE.Group; tail: THREE.Group } {
  const fur = mat('#a8713f', 0.95);
  const light = mat('#ead2b0', 0.95);
  const body = new THREE.Group();
  const trunk = new THREE.Group();
  trunk.add(box([0.2, 0.2, 0.42], [0, 0.27, 0], fur, 0.08));
  for (const x of [-0.07, 0.07]) for (const z of [-0.14, 0.14]) trunk.add(box([0.06, 0.2, 0.07], [x, 0.1, z], light, 0.02));
  mergePart(trunk);
  const head = new THREE.Group();
  head.position.set(0, 0.4, 0.22);
  head.add(ball(0.115, [0, 0.04, 0.02], fur), box([0.09, 0.08, 0.13], [0, 0.0, 0.13], light, 0.03), ball(0.02, [0, 0.03, 0.2], mat('#1d1a18')));
  for (const x of [-0.045, 0.045]) head.add(ball(0.014, [x, 0.075, 0.12], mat('#1d1a18')));
  for (const x of [-0.1, 0.1]) head.add(box([0.04, 0.13, 0.07], [x, 0.03, -0.01], mat('#6f4726', 0.95), 0.018));
  mergePart(head);
  const tail = new THREE.Group();
  tail.position.set(0, 0.33, -0.2);
  tail.add(box([0.035, 0.18, 0.035], [0, 0.08, -0.02], fur, 0.014));
  body.add(trunk, head, tail);
  return { body, head, tail };
}

/** Nuvem de bolinhas que sobe e se espalha: fumaça, ar pesado, vapor. */
function cloud(add: Add, color: string, count: number, radius: number) {
  const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false });
  const geometry = new THREE.SphereGeometry(radius, 10, 8);
  const puffs = Array.from({ length: count }, () => add(new THREE.Mesh(geometry, material)));
  return (level: number, strength: number, t: number, path: (seed: number, along: number) => V3) => {
    material.opacity = level * strength;
    puffs.forEach((p, i) => {
      const seed = i / count;
      const along = (seed * 3.7 + t) % 1;
      p.visible = level > 0.02;
      p.position.set(...path(seed, along));
      p.scale.setScalar((0.5 + along * 1.4) * (0.5 + level * 0.5));
    });
  };
}

/** Ondas que se abrem a partir de um ponto. */
function rings(add: Add, color: string, at: V3, radius: number) {
  const all = Array.from({ length: 3 }, () => {
    const w = add(mesh(new THREE.TorusGeometry(radius, 0.01, 6, 30), new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }), at, false));
    w.receiveShadow = false;
    return w;
  });
  return (level: number, t: number) =>
    all.forEach((w, i) => {
      const p = (t * 1.3 + i / 3) % 1;
      w.visible = level > 0.05;
      w.scale.setScalar(0.5 + p * 1.9);
      (w.material as THREE.MeshBasicMaterial).opacity = level * (1 - p) * 0.9;
    });
}

/** O que chegou com a quarta leva: pia, vaso, TV, bicicleta, lixeira e painel solar. */
function buildFourth(root: THREE.Group, add: Add): Update {
  const steel = mat('#c8ced3', 0.3, 0.8);
  // Pia com torneira, cano e registro
  root.add(box([0.2, 0.02, 0.3], [-1.84, 0.975, -1.17], mat('#6f7a83', 0.3, 0.7), 0.008), tube(0.012, 0.18, [-1.84, 1.06, -1.38], steel), box([0.02, 0.02, 0.14], [-1.84, 1.15, -1.32], steel, 0.006));
  root.add(tube(0.02, 0.34, [-2.12, 0.3, -0.86], steel));
  const tap = add(new THREE.Group());
  tap.position.set(-2.12, 0.42, -0.83);
  const tapMat = live('#35b45c');
  tap.add(box([0.15, 0.035, 0.03], [0, 0, 0], tapMat, 0.01));
  const leak = add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.008, 30), new THREE.MeshStandardMaterial({ color: '#5cb6ea', transparent: true, opacity: 0.7, roughness: 0.05 }), [-2.2, 0.118, -0.5], false));

  // Planta da sala
  const leafMat = live('#3f8a4c', { roughness: 0.85 });
  const plant = add(new THREE.Group());
  plant.position.set(0.12, 0.3, -1.28);
  const leaves = Array.from({ length: 7 }, (_, i) =>
    new THREE.SphereGeometry(0.1, 10, 8).scale(0.7, 1.5, 0.5).rotateZ(0.5).rotateY(i * 2.4).translate(Math.cos(i * 2.4) * 0.08, 0.12 + (i % 3) * 0.08, Math.sin(i * 2.4) * 0.07),
  );
  plant.add(mesh(mergeGeometries(leaves), leafMat, [0, 0, 0]));
  const green = new THREE.Color('#3f8a4c');
  const dry = new THREE.Color('#a8904e');

  // Tela da TV e tomada
  const screen = live('#15181d', { emissive: '#5db4ff', emissiveIntensity: 0, roughness: 0.2 });
  add(mesh(new THREE.PlaneGeometry(0.57, 0.33), screen, [-0.62, 0.68, -1.278], false));
  root.add(box([0.09, 0.13, 0.02], [-0.18, 0.62, -1.49], mat('#fbf8f1', 0.5), 0.008));

  // Bicicleta
  const bike = add(new THREE.Group());
  bike.position.set(-4.36, 0.07, 0.3);
  const rubber = mat('#1d2024', 0.9);
  const frame = mat('#2f8f83', 0.35, 0.3);
  for (const z of [-0.42, 0.42]) bike.add(mesh(new THREE.TorusGeometry(0.24, 0.022, 8, 28).rotateY(Math.PI / 2), rubber, [0, 0.26, z]), mesh(new THREE.TorusGeometry(0.03, 0.02, 6, 12).rotateY(Math.PI / 2), steel, [0, 0.26, z]));
  const bar = (a: V3, b: V3) => {
    const [p, q] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
    const m = mesh(new THREE.CylinderGeometry(0.018, 0.018, p.distanceTo(q), 8), frame, [0, 0, 0]);
    m.position.copy(p).add(q).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.sub(p).normalize());
    bike.add(m);
  };
  bar([0, 0.26, -0.42], [0, 0.6, -0.16]);
  bar([0, 0.26, -0.42], [0, 0.26, -0.04]);
  bar([0, 0.26, -0.04], [0, 0.66, -0.2]);
  bar([0, 0.26, -0.04], [0, 0.6, 0.28]);
  bar([0, 0.6, -0.16], [0, 0.62, 0.28]);
  bar([0, 0.26, 0.42], [0, 0.76, 0.26]);
  bike.add(box([0.1, 0.04, 0.2], [0, 0.69, -0.22], rubber, 0.015), box([0.42, 0.03, 0.03], [0, 0.77, 0.26], rubber, 0.01));
  mergePart(bike);

  // Lixeira com tampa
  root.add(tube(0.17, 0.52, [1.6, 0.26, 2.35], mat('#4f7a86', 0.5), 0.21));
  const lid = add(new THREE.Group());
  lid.position.set(1.6, 0.54, 2.14);
  lid.add(tube(0.225, 0.035, [0, 0, 0.21], mat(DARK, 0.45), 0.215));
  const bag = add(ball(0.18, [1.6, 0.4, 2.35], mat('#23262b', 0.55)));

  // Painel solar deitado no telhado
  const panel = new THREE.Group();
  panel.position.set(1.75, 2.86, -1.15);
  panel.rotation.x = 0.27;
  panel.add(box([1.7, 0.035, 1.05], [0, 0.17, 0.1], steel, 0.01));
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) panel.add(box([0.255, 0.012, 0.23], [-0.675 + i * 0.27, 0.192, -0.265 + j * 0.245], mat('#1f3f78', 0.12, 0.35)));
  root.add(panel);

  const level = { leak: 0, tap: 0, dry: 0, tv: 0, bike: 0, lid: 0, trash: 0.3 };
  return (state, devices, dt, t) => {
    const before = JSON.stringify(level);
    level.leak = ease(level.leak, state.leak ?? 0, dt, 2);
    leak.visible = level.leak > 0.03;
    leak.scale.set(0.3 + level.leak * 0.7, 1, (0.3 + level.leak * 0.7) * 0.75);
    level.tap = ease(level.tap, (devices.registro ?? 0) > 0.5 ? 1 : 0, dt, 6);
    tap.rotation.z = level.tap * (Math.PI / 2);
    tapMat.color.set(level.tap > 0.5 ? '#e0483c' : '#35b45c');
    level.dry = ease(level.dry, state.dryPlant ? 1 : 0, dt, 2);
    leafMat.color.copy(green).lerp(dry, level.dry);
    plant.scale.set(1 + level.dry * 0.15, 1 - level.dry * 0.4, 1 + level.dry * 0.15);
    level.tv = ease(level.tv, state.tv && (devices.tomada === undefined || devices.tomada > 0.5) ? 1 : 0, dt, 10);
    screen.emissiveIntensity = level.tv * (0.9 + Math.sin(t * 5) * 0.12 + Math.sin(t * 13) * 0.06);
    level.bike = ease(level.bike, state.bikeDown ? 1 : 0, dt, 6);
    bike.rotation.z = -0.06 + level.bike * 0.5;
    level.trash = ease(level.trash, state.trash ?? 0.3, dt, 3);
    bag.position.y = 0.12 + level.trash * 0.36;
    const open = Math.min(1, (devices.lixeira ?? 0) / 90);
    level.lid = ease(level.lid, Math.max(open, level.trash > 0.85 ? 0.2 : 0), dt, 7);
    lid.rotation.x = -level.lid * 1.5;
    return level.tv > 0.01 || before !== JSON.stringify(level);
  };
}

/** Quintal, garagem e aparelhos que chegaram com a terceira leva de projetos. */
export function buildExtras(root: THREE.Group, add: Add, led: Led): Update {
  buildStill(root);
  const fourth = buildFourth(root, add);

  const car = add(buildCar());
  car.position.x = -5.45;
  const letters = Array.from({ length: 3 }, (_, i) => add(box([0.2, 0.13, 0.012], [-1.0 + (i - 1) * 0.02, 0.88 + i * 0.012, 2.8 + i * 0.035], mat(i % 2 ? '#e9dcc0' : '#fbfaf5', 0.8))));

  const barrelWater = add(new THREE.Group());
  barrelWater.position.set(3.62, 0.1, -1.3);
  barrelWater.add(tube(0.27, 0.85, [0, 0.425, 0], mat('#2b87c9', 0.1)));
  add(mesh(new THREE.CylinderGeometry(0.31, 0.3, 0.9, 28, 1, true), new THREE.MeshStandardMaterial({ color: '#7fb4d8', transparent: true, opacity: 0.35, side: THREE.DoubleSide, roughness: 0.2, depthWrite: false }), [3.62, 0.54, -1.3], false));
  const flap = add(new THREE.Group());
  flap.position.set(3.62, 1.3, -1.22);
  flap.add(box([0.13, 0.02, 0.13], [0, 0, -0.06], mat('#e0913c', 0.4), 0.006));
  const stream = add(mesh(new THREE.CylinderGeometry(0.03, 0.022, 1, 10), new THREE.MeshStandardMaterial({ color: '#7cc4ee', transparent: true, opacity: 0.8, roughness: 0.1 }), [3.62, 0.9, -1.3], false));

  const pool = add(mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.02, 40), new THREE.MeshStandardMaterial({ color: '#4fc0e8', roughness: 0.08 }), [6.5, 0.2, 0.5], false));

  const dog = buildDog();
  add(dog.body);
  const bark = rings(add, '#ffb02e', [6.1, 0.55, 2.95], 0.12);
  const bowlWater = add(tube(0.105, 0.05, [5.45, 0.04, 2.72], mat('#3f9fd0', 0.1)));
  const drip = add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8), new THREE.MeshStandardMaterial({ color: '#7cc4ee', transparent: true, opacity: 0.85, roughness: 0.1 }), [5.45, 0.28, 2.66], false));
  const chute = add(new THREE.Group());
  chute.position.set(4.95, 0.22, 2.62);
  chute.add(box([0.18, 0.02, 0.16], [0, 0, 0.08], mat('#cfd5d9', 0.3, 0.7), 0.005));
  const kibble = add(new THREE.Group());
  for (let i = 0; i < 14; i++) kibble.add(ball(0.022, [Math.cos(i * 2.4) * 0.03 * (i % 4), 0.07 + (i % 3) * 0.018, Math.sin(i * 2.4) * 0.03 * (i % 4)], mat('#8a5a34', 0.9)));
  kibble.position.set(4.95, 0, 2.8);
  mergePart(kibble);

  const cabinet = add(new THREE.Group());
  cabinet.position.set(2.97, 1.3, -1.33);
  cabinet.add(box([0.35, 0.42, 0.02], [-0.175, 0, 0], mat('#f7fafb', 0.35), 0.008), box([0.035, 0.13, 0.006], [-0.175, 0, 0.013], mat('#d8413a', 0.4)), box([0.13, 0.035, 0.006], [-0.175, 0, 0.014], mat('#d8413a', 0.4)));

  const shade = live('#f2dfb4', { roughness: 0.9, emissive: '#ffd08a', emissiveIntensity: 0 });
  add(tube(0.13, 0.16, [1.6, 0.82, -1.3], shade, 0.08));
  const shaker = add(new THREE.Group());
  shaker.position.set(2.72, 0.61, -1.05);
  shaker.add(tube(0.07, 0.04, [0, 0, 0], mat('#4a6fd0', 0.35)));
  const buzz = rings(add, '#4a6fd0', [2.72, 0.7, -1.0], 0.1);
  const coffeeLight = live('#4b4f55', { emissive: '#ff8a2e', emissiveIntensity: 0 });
  add(ball(0.016, [-1.62, 1.3, -1.145], coffeeLight));
  const steam = cloud(add, '#ffffff', 5, 0.035);
  const knocks = rings(add, '#ffb02e', [-0.6, 1.4, -1.4], 0.14);

  root.add(box([0.2, 0.62, 0.05], [-6.72, 1.35, 1.59], mat(DARK, 0.5), 0.02));
  const vagaVermelha = led([-6.72, 1.54, 1.65], '#ff3b2e');
  const vagaAmarela = led([-6.72, 1.35, 1.65], '#ffc21f');
  const vagaVerde = led([-6.72, 1.16, 1.65], '#35e06b');
  const luzAviso = led([0.12, 1.77, -1.45], '#ffc21f');

  const smoke = cloud(add, '#7d8187', 14, 0.15);
  const exhaust = cloud(add, '#8d8f93', 14, 0.15);
  const stuffy = cloud(add, '#c9a86a', 14, 0.18);
  const puddle = add(mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.01, 30), new THREE.MeshStandardMaterial({ color: '#5a86a0', transparent: true, opacity: 0.75, roughness: 0.05 }), [4.55, 0.315, 1.45], false));
  puddle.scale.z = 0.6;

  const level = { car: 0, barrel: 0.5, flap: 0, bowl: 0.8, chute: 0, food: 0, cabinet: 0, bed: 0, shake: 0, coffee: 0, smoke: 0, exhaust: 0, stuffy: 0, soggy: 0, bark: 0, knock: 0, up: 0 };

  return (state, devices, dt, t) => {
    const busy = fourth(state, devices, dt, t);
    const before = JSON.stringify(level);
    const on = (device: Device) => ((devices[device] ?? 0) > 0.5 ? 1 : 0);
    level.car = ease(level.car, state.car ?? 0, dt, 2.5);
    car.position.z = -0.2 + level.car * 2.2;
    letters.forEach((l, i) => (l.visible = i < (state.mail ?? 0)));

    level.barrel = ease(level.barrel, state.barrel ?? 0.5, dt, 2);
    barrelWater.scale.y = Math.max(0.02, level.barrel);
    level.flap = ease(level.flap, Math.min(1, (devices.calha ?? 0) / 90), dt, 6);
    flap.rotation.x = level.flap * 1.4;
    stream.visible = state.sky === 'chuva' && level.flap > 0.5;
    const top = 0.1 + level.barrel * 0.85;
    stream.scale.y = Math.max(0.05, 1.3 - top);
    stream.position.y = (1.3 + top) / 2;
    pool.position.y = 0.2 + Math.sin(t * 1.6) * 0.004;

    const barking = state.dog === 'late';
    level.up = ease(level.up, state.dog === undefined || state.dog === 'dorme' ? 0 : 1, dt, 5);
    dog.body.position.set(6.1 - level.up * 0.08, (level.up - 1) * 0.13, 2.72);
    dog.body.rotation.y = -0.6;
    level.bark = ease(level.bark, barking ? 1 : 0, dt, 9);
    dog.head.rotation.x = (1 - level.up) * 0.5 - level.bark * (0.25 + Math.max(0, Math.sin(t * 13)) * 0.3);
    dog.tail.rotation.z = level.up * Math.sin(t * 11) * 0.5;
    bark(level.bark, t);
    level.bowl = ease(level.bowl, state.bowl ?? 0.8, dt, 2.5);
    bowlWater.visible = level.bowl > 0.04;
    bowlWater.scale.y = Math.max(0.05, level.bowl);
    drip.visible = on('bebedouro') === 1;
    level.chute = ease(level.chute, Math.min(1, (devices.comedouro ?? 0) / 90), dt, 7);
    chute.rotation.x = level.chute * 0.9;
    level.food = Math.min(1, level.food + (level.chute > 0.5 ? dt * 0.8 : 0));
    if (devices.comedouro === undefined) level.food = 0;
    kibble.visible = level.food > 0.05;
    kibble.scale.setScalar(0.4 + level.food * 0.6);

    level.cabinet = ease(level.cabinet, state.medicineOpen ? 1 : 0, dt, 5);
    cabinet.rotation.y = level.cabinet * 1.7;
    level.bed = ease(level.bed, devices.luzCama ?? 0, dt, 9);
    shade.emissiveIntensity = level.bed * 1.8;
    level.shake = ease(level.shake, (devices.tremor ?? 0) > 0.1 ? 1 : 0, dt, 10);
    shaker.visible = devices.tremor !== undefined;
    shaker.position.x = 2.72 + Math.sin(t * 60) * 0.012 * level.shake;
    buzz(level.shake, t);
    level.coffee = ease(level.coffee, on('cafeteira'), dt, 6);
    coffeeLight.emissiveIntensity = level.coffee * 4;
    steam(level.coffee, 0.5, t * 0.5, (seed, q) => [-1.62 + Math.sin(q * 7 + seed * 9) * 0.03, 1.36 + q * 0.4, -1.2]);
    level.knock = ease(level.knock, state.knock ? 1 : 0, dt, 10);
    knocks(level.knock, t);

    vagaVerde(devices.vagaVerde ?? 0);
    vagaAmarela(devices.vagaAmarela ?? 0);
    vagaVermelha(devices.vagaVermelha ?? 0);
    luzAviso(devices.luzAviso ?? 0);

    level.smoke = ease(level.smoke, state.smoke ?? 0, dt, 2);
    smoke(level.smoke, 0.34, t * 0.25, (seed, q) => [-2.2 + Math.cos(seed * 40) * q * 0.55, 1.15 + q * 1.15, -1.05 + Math.sin(seed * 40) * q * 0.4]);
    level.exhaust = ease(level.exhaust, state.exhaust ?? 0, dt, 2);
    exhaust(level.exhaust, 0.32, t * 0.2, (seed, q) => [-5.7 + Math.cos(seed * 40) * q * 0.9, 0.35 + q * 1.3, -1.2 + q * 1.1 + Math.sin(seed * 40) * q * 0.4]);
    level.stuffy = ease(level.stuffy, state.stuffy ?? 0, dt, 2);
    stuffy(level.stuffy, 0.2, t * 0.09, (seed, q) => [2.15 + Math.cos(seed * 40) * 0.65, 0.9 + ((seed * 5) % 1) * 1.1 + Math.sin(q * 6.28) * 0.08, -0.6 + Math.sin(seed * 40) * 0.7]);
    level.soggy = ease(level.soggy, state.soggy ? 1 : 0, dt, 2);
    puddle.visible = level.soggy > 0.03;
    puddle.scale.set(level.soggy, 1, level.soggy * 0.6);

    const moves = level.bark + level.shake + level.coffee + level.knock + level.smoke + level.exhaust + level.stuffy + level.up > 0.01 || stream.visible;
    return busy || moves || before !== JSON.stringify(level);
  };
}
