import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeStatic } from '../scene/mergeStatic.js';
import type { Device, HouseState } from './places.js';

/** Medidas em metros. A frente (z positivo) é aberta, como casa de boneca, para ver os cômodos. */
export interface House {
  root: THREE.Group;
  /** Leva a casa um quadro adiante. Devolve true enquanto algo ainda se mexe. */
  update: (state: HouseState, devices: Partial<Record<Device, number>>, dt: number, now: number) => boolean;
  /** Cor do céu e força da luz do sol agora. */
  sky: { color: THREE.Color; sun: number; ambient: number };
}

const mats = new Map<string, THREE.MeshStandardMaterial>();
const mat = (color: string, roughness = 0.85, metalness = 0): THREE.MeshStandardMaterial => {
  const key = `${color}|${roughness}|${metalness}`;
  let m = mats.get(key);
  if (!m) mats.set(key, (m = new THREE.MeshStandardMaterial({ color, roughness, metalness })));
  return m;
};
const live = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra });

type V3 = [number, number, number];
const mesh = (geometry: THREE.BufferGeometry, material: THREE.Material, at: V3, shadow = true): THREE.Mesh => {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(...at);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
};
const box = (size: V3, at: V3, material: THREE.Material, round = 0) =>
  mesh(round ? new RoundedBoxGeometry(...size, 2, round) : new THREE.BoxGeometry(...size), material, at);
const tube = (r: number, h: number, at: V3, material: THREE.Material, top = r) => mesh(new THREE.CylinderGeometry(top, r, h, 20), material, at);
const ball = (r: number, at: V3, material: THREE.Material) => mesh(new THREE.SphereGeometry(r, 18, 12), material, at);

const WALL = '#ece6da';
const WOOD = '#a9744a';
const DARK = '#3b4048';

function buildShell(root: THREE.Group): void {
  root.add(box([14.3, 0.5, 6.4], [0.15, -0.35, -0.1], mat('#7a5a3f'), 0.12));
  root.add(box([14.3, 0.12, 6.4], [0.15, -0.07, -0.1], mat('#6f9e52', 0.95), 0.06));
  root.add(box([6.3, 0.14, 3.5], [0, 0.02, 0.05], mat('#b9b3a8')));
  // Pisos: cozinha em ladrilho, sala e quarto em madeira
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 10; j++) root.add(box([0.3, 0.02, 0.31], [-2.83 + i * 0.31, 0.1, -1.4 + j * 0.32], mat((i + j) % 2 ? '#d8dde0' : '#aebcc4', 0.45)));
  }
  for (let j = 0; j < 14; j++) root.add(box([4.12, 0.02, 0.215], [0.93, 0.1, -1.4 + j * 0.225], mat(j % 3 ? '#c39263' : '#b98757', 0.55)));

  // Parede do fundo com a janela, a porta e o respiro do exaustor
  const wall = (x0: number, x1: number, y0: number, y1: number) => root.add(box([x1 - x0, y1 - y0, 0.12], [(x0 + x1) / 2, (y0 + y1) / 2, -1.56], mat(WALL)));
  wall(-3, -0.95, 0.08, 2.66);
  wall(-0.95, -0.25, 0.08, 0.95);
  wall(-0.95, -0.25, 1.88, 2.66);
  wall(-0.25, 0.33, 0.08, 2.66);
  wall(0.33, 1.0, 2.08, 2.66);
  wall(1.0, 3, 0.08, 2.66);
  root.add(box([0.12, 2.58, 3.2], [-3.06, 1.37, -0.02], mat('#e2dacb')));
  root.add(box([0.12, 0.55, 3.2], [3.06, 0.35, -0.02], mat('#e2dacb')));
  for (const x of [-1.12, 1.12]) root.add(box([0.1, 2.58, 0.62], [x, 1.37, -1.2], mat('#f1ece2')));
  for (const x of [-1.12, 1.12]) root.add(box([0.1, 0.16, 2.4], [x, 0.16, 0.3], mat('#f1ece2')));
  // Rodapé e batentes
  root.add(box([6, 0.1, 0.03], [0, 0.16, -1.49], mat('#fbf8f1')));
  for (const x of [0.33, 1.0]) root.add(box([0.06, 2.0, 0.17], [x, 1.08, -1.55], mat(WOOD)));
  root.add(box([0.73, 0.07, 0.17], [0.665, 2.1, -1.55], mat(WOOD)));
  for (const x of [-0.95, -0.25]) root.add(box([0.05, 0.98, 0.16], [x, 1.415, -1.55], mat('#fbf8f1')));
  for (const y of [0.94, 1.89]) root.add(box([0.78, 0.05, 0.2], [-0.6, y, -1.54], mat('#fbf8f1')));

  // Telhado só no fundo, caindo para a frente
  const roof = new THREE.Group();
  roof.position.set(0, 2.86, -1.15);
  roof.rotation.x = 0.27;
  roof.add(box([6.7, 0.08, 1.75], [0, 0, 0], mat('#8d4b34')));
  for (let i = 0; i < 27; i++) {
    const tile = tube(0.125, 1.78, [-3.25 + i * 0.25, 0.045, 0], mat(i % 2 ? '#c2603f' : '#b45537', 0.8));
    tile.rotation.x = Math.PI / 2;
    tile.scale.z = 0.55;
    roof.add(tile);
  }
  root.add(roof);
}

function buildKitchen(root: THREE.Group): void {
  root.add(box([1.35, 0.82, 0.55], [-2.05, 0.5, -1.2], mat('#4f7a86', 0.5), 0.02));
  root.add(box([1.42, 0.06, 0.62], [-2.05, 0.94, -1.19], mat('#e9e6df', 0.25), 0.02));
  for (const x of [-1.72, -1.4]) root.add(box([0.28, 0.02, 0.02], [x, 0.78, -0.91], mat('#d7dadd', 0.3, 0.8)));
  // Fogão
  root.add(box([0.56, 0.84, 0.58], [-2.25, 0.5, -1.19], mat('#e7eaec', 0.3), 0.02));
  root.add(box([0.44, 0.42, 0.02], [-2.25, 0.46, -0.89], mat('#22262c', 0.15)));
  for (const [x, z] of [[-2.38, -1.33], [-2.12, -1.33], [-2.38, -1.06], [-2.12, -1.06]]) {
    const ring = mesh(new THREE.TorusGeometry(0.075, 0.014, 8, 20), mat('#2a2d32', 0.5, 0.4), [x, 0.985, z]);
    ring.rotation.x = Math.PI / 2;
    root.add(ring);
  }
  root.add(tube(0.11, 0.13, [-2.38, 1.06, -1.33], mat('#c33f35', 0.35)));
  // Geladeira e armário alto
  root.add(box([0.5, 1.75, 0.55], [-2.72, 0.96, -1.2], mat('#dfe4e8', 0.25), 0.04));
  root.add(box([0.6, 0.55, 0.32], [-1.48, 2.2, -1.33], mat('#4f7a86', 0.5), 0.02));
  // Botijão, com a mangueira até o fogão
  root.add(tube(0.17, 0.4, [-1.6, 0.32, -0.62], mat('#3d6fa8', 0.4)));
  root.add(ball(0.165, [-1.6, 0.5, -0.62], mat('#3d6fa8', 0.4)));
  root.add(tube(0.09, 0.09, [-1.6, 0.68, -0.62], mat('#3d6fa8', 0.4)));
  const hose = new THREE.CatmullRomCurve3([new THREE.Vector3(-1.6, 0.74, -0.62), new THREE.Vector3(-1.78, 0.85, -0.75), new THREE.Vector3(-1.95, 0.6, -0.85), new THREE.Vector3(-2, 0.7, -0.95)]);
  root.add(mesh(new THREE.TubeGeometry(hose, 24, 0.014, 6), mat('#e8b23a', 0.6), [0, 0, 0]));
  // Quadro de luz aberto na parede da esquerda
  root.add(box([0.09, 0.78, 0.58], [-2.96, 1.6, 0.55], mat('#cfd4d8', 0.4), 0.015));
  root.add(box([0.02, 0.66, 0.46], [-2.905, 1.6, 0.55], mat('#4a515b')));
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) root.add(box([0.05, 0.14, 0.075], [-2.88, 1.76 - r * 0.32, 0.4 + i * 0.1], mat('#f3f4f5', 0.4), 0.008));
  const door = box([0.025, 0.78, 0.56], [-2.72, 1.6, 0.99], mat('#c3c9ce', 0.4));
  door.rotation.y = Math.PI / 2 - 0.35;
  root.add(door);
}

function buildRooms(root: THREE.Group): void {
  // Sala
  root.add(box([1.55, 0.03, 1.15], [0, 0.125, 0.55], mat('#406a7d', 1), 0.01));
  const sofa = mat('#d08a4e', 0.95);
  root.add(box([1.3, 0.28, 0.55], [-0.1, 0.32, 1.15], sofa, 0.08));
  root.add(box([1.3, 0.42, 0.16], [-0.1, 0.56, 1.42], sofa, 0.07));
  for (const x of [-0.78, 0.58]) root.add(box([0.16, 0.4, 0.58], [x, 0.4, 1.17], sofa, 0.07));
  root.add(box([0.62, 0.34, 0.3], [-0.62, 0.28, -1.28], mat(WOOD, 0.6), 0.02));
  root.add(box([0.62, 0.38, 0.035], [-0.62, 0.68, -1.3], mat('#15181d', 0.15), 0.015));
  root.add(box([0.2, 0.05, 0.12], [-0.62, 0.475, -1.3], mat('#15181d')));
  root.add(tube(0.09, 0.2, [0.12, 0.2, -1.28], mat('#e2dfd8'), 0.12));
  for (let i = 0; i < 7; i++) {
    const leaf = mesh(new THREE.SphereGeometry(0.1, 8, 6), mat('#3f8a4c'), [0.12 + Math.cos(i * 2.4) * 0.08, 0.42 + (i % 3) * 0.08, -1.28 + Math.sin(i * 2.4) * 0.07]);
    leaf.scale.set(0.7, 1.5, 0.5);
    leaf.rotation.set(0, i * 2.4, 0.5);
    root.add(leaf);
  }
  // Quarto
  root.add(box([0.95, 0.24, 1.75], [2.35, 0.24, -0.5], mat(WOOD, 0.6), 0.03));
  root.add(box([0.92, 0.18, 1.68], [2.35, 0.44, -0.5], mat('#f4f1ea', 0.95), 0.07));
  root.add(box([0.96, 0.12, 1.05], [2.35, 0.51, -0.16], mat('#7b8fc4', 0.95), 0.06));
  root.add(box([1.05, 0.75, 0.08], [2.35, 0.5, -1.42], mat(WOOD, 0.6), 0.03));
  root.add(box([0.6, 0.13, 0.32], [2.35, 0.57, -1.15], mat('#ffffff', 0.95), 0.06));
  root.add(box([0.42, 0.48, 0.38], [1.5, 0.33, -1.25], mat('#c79b6e', 0.6), 0.02));
  root.add(tube(0.07, 0.16, [1.6, 0.65, -1.3], mat('#e6e2d8')));
  root.add(tube(0.13, 0.16, [1.6, 0.82, -1.3], mat('#f2dfb4', 0.9), 0.08));
  root.add(box([0.7, 0.5, 0.03], [2.35, 1.75, -1.48], mat('#35507a')));
  root.add(mesh(new THREE.ConeGeometry(0.2, 0.32, 3), mat('#8fb6d8'), [2.25, 1.68, -1.46], false));
}

function buildGarden(root: THREE.Group): void {
  for (let i = 0; i < 6; i++) root.add(box([0.55, 0.05, 0.42], [0.1 + (i % 2) * 0.12, 0.01, 1.95 + i * 0.2], mat('#c9c3b6'), 0.04));
  // Cerca
  for (let i = 0; i < 15; i++) root.add(box([0.09, 0.62, 0.04], [3.45 + i * 0.26, 0.3, -2.55], mat('#f0ece3'), 0.015));
  for (const y of [0.2, 0.48]) root.add(box([3.8, 0.05, 0.03], [5.3, y, -2.52], mat('#f0ece3')));
  // Árvore
  root.add(tube(0.13, 1.3, [6.3, 0.6, -1.7], mat('#7d5a3e'), 0.09));
  for (const [x, y, z, r] of [[6.3, 1.7, -1.7, 0.62], [5.95, 1.45, -1.5, 0.42], [6.65, 1.5, -1.55, 0.45], [6.3, 2.15, -1.8, 0.42]]) {
    root.add(mesh(new THREE.IcosahedronGeometry(r, 2), mat('#4e8b45', 0.95), [x, y, z]));
  }
  // Varal
  for (const x of [4.0, 5.7]) {
    root.add(tube(0.035, 1.9, [x, 0.94, -0.5], mat('#8a929b', 0.4, 0.7)));
    root.add(box([0.05, 0.05, 0.6], [x, 1.78, -0.5], mat('#8a929b', 0.4, 0.7)));
  }
  for (const z of [-0.72, -0.28]) {
    const line = tube(0.008, 1.7, [4.85, 1.79, z], mat('#f5f5f5'));
    line.rotation.z = Math.PI / 2;
    root.add(line);
  }
  // Horta
  root.add(box([1.7, 0.3, 1.0], [4.75, 0.12, 1.25], mat('#8f6440'), 0.03));
  // Poste da frente da casa
  root.add(tube(0.045, 2.0, [-3.55, 1, 1.9], mat(DARK, 0.5, 0.4)));
  root.add(tube(0.1, 0.05, [-3.55, 2.02, 1.9], mat(DARK, 0.5, 0.4)));
  root.add(mesh(new THREE.ConeGeometry(0.17, 0.12, 6), mat(DARK, 0.5, 0.4), [-3.55, 2.35, 1.9]));
}

/** Garagem à esquerda da casa, com a caixa d'água em cima. */
function buildGarage(root: THREE.Group): void {
  root.add(box([2.9, 0.12, 3.2], [-5.35, 0.01, 0], mat('#a9a59c')));
  for (let i = 0; i < 3; i++) root.add(box([2.3, 0.05, 0.42], [-5.35, 0.0, 1.95 + i * 0.48], mat('#c9c3b6'), 0.03));
  root.add(box([2.9, 2.2, 0.12], [-5.35, 1.15, -1.56], mat(WALL)));
  root.add(box([0.12, 2.2, 3.1], [-6.74, 1.15, -0.02], mat('#e2dacb')));
  root.add(box([0.12, 0.5, 3.1], [-3.96, 0.3, -0.02], mat('#e2dacb')));
  root.add(box([3.0, 0.12, 1.75], [-5.35, 2.3, -0.75], mat('#8d4b34')));
  // Moldura do portão
  for (const x of [-6.72, -3.98]) root.add(box([0.12, 2.1, 0.12], [x, 1.1, 1.5], mat(WOOD, 0.6)));
  root.add(box([2.86, 0.14, 0.14], [-5.35, 2.18, 1.5], mat(WOOD, 0.6)));
  // Carro
  const paint = mat('#c4473c', 0.3, 0.25);
  root.add(box([1.15, 0.36, 2.1], [-5.45, 0.42, -0.2], paint, 0.12), box([0.98, 0.34, 1.15], [-5.45, 0.74, -0.35], mat('#2a333d', 0.12), 0.12), box([0.94, 0.05, 0.9], [-5.45, 0.92, -0.38], paint, 0.02));
  for (const x of [-6.0, -4.9]) for (const z of [-0.85, 0.45]) {
    const wheel = tube(0.2, 0.14, [x, 0.27, z], mat('#1d2024', 0.9));
    wheel.rotation.z = Math.PI / 2;
    root.add(wheel);
  }
  for (const x of [-5.85, -5.05]) root.add(box([0.2, 0.1, 0.03], [x, 0.48, 0.86], mat('#fff4d0', 0.2), 0.01));
  root.add(box([0.36, 0.09, 0.02], [-5.45, 0.36, 0.86], mat('#f3f4f5')));
  // Prateleira com caixas
  root.add(box([0.9, 0.04, 0.3], [-4.6, 1.45, -1.33], mat(WOOD, 0.6)));
  root.add(box([0.28, 0.24, 0.22], [-4.8, 1.59, -1.33], mat('#c79b6e')), box([0.22, 0.17, 0.2], [-4.42, 1.56, -1.33], mat('#5a8fc0')));
  // Base da caixa d'água e canos
  root.add(box([1.5, 0.08, 1.2], [-5.7, 2.4, -0.85], mat('#8a929b', 0.5)));
  const pipe = mat('#7b5b3f', 0.5);
  root.add(tube(0.035, 0.7, [-4.55, 2.72, -0.85], pipe));
  const across = tube(0.035, 0.75, [-4.92, 3.06, -0.85], pipe);
  across.rotation.z = Math.PI / 2;
  root.add(across);
  root.add(box([0.44, 0.26, 0.3], [-4.45, 2.49, -0.85], mat('#2f6fa3', 0.4), 0.05));
}

/** Máquina de lavar, aquário e berço. */
function buildMoreRooms(root: THREE.Group): void {
  root.add(box([0.62, 0.42, 0.34], [0.86, 0.3, 0.2], mat(WOOD, 0.6), 0.02));
  root.add(box([0.6, 0.05, 0.32], [0.86, 0.54, 0.2], mat('#d9c08a', 1)));
  for (const [x, h, tone] of [[0.66, 0.16, '#3f8a4c'], [0.72, 0.1, '#5aa85f'], [1.04, 0.14, '#3f8a4c']] as const) root.add(box([0.03, h, 0.03], [x, 0.56 + h / 2, 0.14], mat(tone), 0.01));
  root.add(box([0.66, 0.03, 0.38], [0.86, 0.985, 0.2], mat(DARK), 0.01));
  // Berço
  const crib = mat('#f3ede0', 0.7);
  root.add(box([0.62, 0.06, 0.86], [1.55, 0.36, 0.72], crib), box([0.56, 0.08, 0.8], [1.55, 0.42, 0.72], mat('#cfe0ee', 0.95), 0.03));
  for (const x of [1.25, 1.85]) for (const z of [0.3, 1.14]) root.add(box([0.05, 0.78, 0.05], [x, 0.48, z], crib, 0.01));
  for (const z of [0.3, 1.14]) root.add(box([0.6, 0.05, 0.04], [1.55, 0.84, z], crib));
  for (const x of [1.25, 1.85]) {
    root.add(box([0.04, 0.05, 0.84], [x, 0.84, 0.72], crib));
    for (let i = 0; i < 5; i++) root.add(box([0.02, 0.44, 0.02], [x, 0.61, 0.44 + i * 0.14], crib));
  }
}

function person(shirt: string): THREE.Group {
  const g = new THREE.Group();
  const skin = mat('#b97f5a', 0.8);
  for (const x of [-0.09, 0.09]) g.add(box([0.13, 0.75, 0.15], [x, 0.4, 0], mat('#39435a'), 0.05));
  g.add(box([0.4, 0.62, 0.24], [0, 1.05, 0], mat(shirt), 0.09));
  for (const x of [-0.25, 0.25]) g.add(box([0.1, 0.55, 0.12], [x, 1.05, 0.02], skin, 0.045));
  g.add(tube(0.055, 0.1, [0, 1.38, 0], skin));
  g.add(ball(0.155, [0, 1.55, 0], skin));
  const hair = ball(0.165, [0, 1.59, -0.02], mat('#3a2a22'));
  hair.scale.y = 0.85;
  g.add(hair);
  return g;
}

/** Aproxima um valor do alvo em um passo de tempo. */
const ease = (from: number, to: number, dt: number, speed = 4): number => (Math.abs(to - from) < 0.002 ? to : from + (to - from) * Math.min(1, dt * speed));

const SKIES: Record<HouseState['sky'], { color: string; sun: number; ambient: number }> = {
  dia: { color: '#a9d3ee', sun: 1.9, ambient: 0.62 },
  chuva: { color: '#6d7f8e', sun: 0.6, ambient: 0.45 },
  noite: { color: '#111a30', sun: 0.18, ambient: 0.17 },
};

export function buildHouse(): House {
  const root = new THREE.Group();
  buildShell(root);
  buildKitchen(root);
  buildRooms(root);
  buildGarden(root);
  buildGarage(root);
  buildMoreRooms(root);
  const moving: THREE.Object3D[] = [];
  const add = <T extends THREE.Object3D>(o: T): T => {
    root.add(o);
    moving.push(o);
    return o;
  };

  // Porta com vidro: dá para ver quem está do lado de fora
  const door = add(new THREE.Group());
  door.position.set(0.36, 0.08, -1.55);
  const wood = mat('#8c5a35', 0.6);
  door.add(box([0.62, 0.7, 0.05], [0.31, 0.35, 0], wood), box([0.62, 0.14, 0.05], [0.31, 1.91, 0], wood), box([0.1, 1.2, 0.05], [0.05, 1.28, 0], wood), box([0.1, 1.2, 0.05], [0.57, 1.28, 0], wood));
  door.add(mesh(new THREE.BoxGeometry(0.44, 1.16, 0.02), new THREE.MeshStandardMaterial({ color: '#cfe6ee', transparent: true, opacity: 0.28, roughness: 0.1 }), [0.31, 1.27, 0], false));
  door.add(ball(0.03, [0.55, 1.0, 0.05], mat('#d9b35c', 0.3, 0.8)));

  add(mesh(new THREE.PlaneGeometry(0.68, 0.92), new THREE.MeshStandardMaterial({ color: '#dff0f6', transparent: true, opacity: 0.18, roughness: 0.05 }), [-0.6, 1.415, -1.56], false));
  const blind = add(new THREE.Group());
  blind.position.set(-0.6, 1.9, -1.46);
  for (let i = 0; i < 9; i++) blind.add(box([0.72, 0.085, 0.02], [0, -0.055 - i * 0.105, 0], mat('#e9d9b6', 0.8)));

  const visitor = add(person('#c9504a'));
  const resident = add(person('#4a8f7b'));

  // Aparelhos
  const siren = add(new THREE.Group());
  siren.position.set(-0.08, 2.12, -1.46);
  const sirenLight = live('#a8322b', { emissive: '#ff3b2e', emissiveIntensity: 0 });
  siren.add(box([0.26, 0.09, 0.09], [0, 0, 0], mat('#eceff1', 0.4), 0.02), mesh(new THREE.SphereGeometry(0.085, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), sirenLight, [0, 0.045, 0]));
  const waves = Array.from({ length: 3 }, () => {
    const w = add(mesh(new THREE.TorusGeometry(0.2, 0.012, 6, 36), new THREE.MeshBasicMaterial({ color: '#ff5a4d', transparent: true, depthWrite: false }), [-0.08, 2.14, -1.38], false));
    w.receiveShadow = false;
    return w;
  });

  const bulb = (at: V3, r: number, color: string, off: string) => {
    const material = live(off, { emissive: color, emissiveIntensity: 0 });
    add(mesh(new THREE.SphereGeometry(r, 18, 12), material, at, false));
    const light = new THREE.PointLight(color, 0, 5.5, 1.6);
    light.position.set(...at);
    add(light);
    return (level: number, power: number) => {
      material.emissiveIntensity = level * 2.6;
      light.intensity = level * power;
    };
  };
  const varanda = bulb([-3.55, 2.18, 1.9], 0.12, '#ffdca0', '#d9d5ca');
  const lampada = bulb([0, 2.05, -0.45], 0.11, '#ffe2ae', '#e4ded0');
  root.add(tube(0.012, 0.5, [0, 2.4, -0.45], mat(DARK)), mesh(new THREE.ConeGeometry(0.24, 0.17, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#33526b', side: THREE.DoubleSide, roughness: 0.6 }), [0, 2.17, -0.45]));
  const led = (at: V3, color: string) => {
    const material = live('#4b4f55', { emissive: color, emissiveIntensity: 0 });
    root.add(box([0.12, 0.12, 0.04], [at[0], at[1], at[2] - 0.03], mat('#eceff1', 0.4), 0.015));
    add(mesh(new THREE.SphereGeometry(0.042, 14, 10), material, at, false));
    return (level: number) => {
      material.emissiveIntensity = level * 4;
      material.color.set(level > 0.3 ? color : '#4b4f55');
    };
  };
  const luzPorta = led([0.66, 2.24, -1.45], '#ff3b2e');
  const luzAlarme = led([0.12, 1.95, -1.45], '#35e06b');
  const energia = led([-2.9, 1.32, 0.84], '#35e06b');
  const corte = led([-2.9, 1.32, 0.99], '#ff3b2e');

  const rotor = (at: V3, r: number, color: string) => {
    const g = add(new THREE.Group());
    g.position.set(...at);
    for (let i = 0; i < 4; i++) {
      const blade = box([r * 0.42, r * 0.95, 0.012], [0, r * 0.5, 0], mat(color, 0.5), 0.005);
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 2;
      blade.rotation.y = 0.45;
      arm.add(blade);
      g.add(arm);
    }
    g.add(ball(r * 0.16, [0, 0, 0.01], mat(DARK)));
    const cage = mesh(new THREE.TorusGeometry(r * 1.12, 0.014, 8, 36), mat('#c8ced3', 0.35, 0.7), at);
    root.add(cage);
    return g;
  };
  const fan = rotor([1.62, 1.75, -1.36], 0.26, '#8fd0e6');
  root.add(box([0.06, 0.06, 0.12], [1.62, 1.75, -1.44], mat(DARK)));
  const hood = rotor([-2.1, 1.95, -1.45], 0.17, '#dfe4e8');

  const valve = add(new THREE.Group());
  valve.position.set(-1.6, 0.76, -0.62);
  const valveMat = live('#35b45c');
  valve.add(tube(0.02, 0.08, [0, 0, 0], mat('#c9a24a', 0.3, 0.8)), box([0.17, 0.03, 0.04], [0, 0.05, 0], valveMat, 0.01));

  // Toldo: o tecido corre de um poste ao outro
  const awning = add(new THREE.Group());
  awning.position.set(3.92, 2.08, -0.5);
  for (let i = 0; i < 9; i++) awning.add(box([0.215, 0.025, 1.15], [0.11 + i * 0.215, 0, 0], mat(i % 2 ? '#f3f0e8' : '#d8574a', 0.9)));

  const clothes = add(new THREE.Group());
  ([['#e9c46a', 4.3, -0.28, 0.36], ['#5a8fc0', 4.75, -0.28, 0.5], ['#f0efe9', 5.25, -0.28, 0.42], ['#c86b85', 4.5, -0.72, 0.4], ['#74a892', 5.1, -0.72, 0.55]] as const).forEach(([color, x, z, w]) => {
    const cloth = box([w, 0.62, 0.02], [0, -0.31, 0], mat(color, 0.95), 0.008);
    const pivot = new THREE.Group();
    pivot.position.set(x, 1.79, z);
    pivot.add(cloth);
    clothes.add(pivot);
  });

  const soil = live('#5a3d28', { roughness: 1 });
  add(box([1.56, 0.08, 0.86], [4.75, 0.27, 1.25], soil));
  const plantMat = live('#4fa04a', { roughness: 0.9 });
  const plants = Array.from({ length: 15 }, (_, i) => {
    const g = add(new THREE.Group());
    g.position.set(4.12 + (i % 5) * 0.31, 0.3, 0.98 + Math.floor(i / 5) * 0.27);
    for (let k = 0; k < 5; k++) {
      const leaf = mesh(new THREE.SphereGeometry(0.075, 8, 6), plantMat, [Math.cos(k * 1.26) * 0.06, 0.07, Math.sin(k * 1.26) * 0.06]);
      leaf.scale.set(1, 1.3, 0.5);
      leaf.rotation.y = -k * 1.26;
      g.add(leaf);
    }
    return g;
  });
  root.add(tube(0.02, 0.5, [5.5, 0.5, 1.25], mat('#8a929b', 0.4, 0.7)), tube(0.05, 0.05, [5.5, 0.76, 1.25], mat(DARK)));

  /** Riscos de água: uma malha só, com cada gota em uma fase diferente. */
  const drops = (count: number, color: string, opacity: number) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 6), 3));
    const lines = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
    lines.frustumCulled = false;
    lines.visible = false;
    add(lines);
    return lines;
  };
  const spill = drops(60, '#5cb6ea', 0.95);
  const inflow = drops(24, '#5cb6ea', 0.95);
  const rain = drops(900, '#cfe4f2', 0.6);
  const seeds = Float32Array.from({ length: 900 * 3 }, () => Math.random());
  const spray = drops(140, '#9fd4f5', 0.9);

  const gasMat = new THREE.MeshBasicMaterial({ color: '#c8d64a', transparent: true, opacity: 0, depthWrite: false });
  const puffs = Array.from({ length: 16 }, (_, i) => {
    const p = add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), gasMat));
    p.userData.seed = i / 16;
    return p;
  });
  const wire = live('#7a7f86', { emissive: '#ff4a12', emissiveIntensity: 0 });
  add(box([0.03, 0.62, 0.035], [-2.86, 1.6, 0.36], wire));
  const smoke = Array.from({ length: 5 }, (_, i) => {
    const p = add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: '#8b8f94', transparent: true, opacity: 0, depthWrite: false })));
    p.userData.seed = i / 5;
    return p;
  });
  // Geladeira: a porta abre para a esquerda e mostra as prateleiras
  const cold = live('#f6fbff', { emissive: '#dff1ff', emissiveIntensity: 0 });
  const inside = add(new THREE.Group());
  inside.add(box([0.42, 1.55, 0.02], [-2.72, 0.98, -0.922], cold));
  for (const y of [0.6, 1.0, 1.4]) inside.add(box([0.4, 0.02, 0.06], [-2.72, y, -0.9], mat('#b9c6cf', 0.3)));
  for (const [x, y, tone] of [[-2.82, 0.7, '#4f9e58'], [-2.62, 1.1, '#f0efe9'], [-2.8, 1.09, '#d8574a'], [-2.66, 1.49, '#e9c46a']] as const) inside.add(box([0.09, 0.16, 0.05], [x, y, -0.9], mat(tone, 0.5), 0.015));
  const fridge = add(new THREE.Group());
  fridge.position.set(-2.97, 0.96, -0.9);
  fridge.add(box([0.5, 1.72, 0.06], [0.25, 0, 0], mat('#dfe4e8', 0.25), 0.025), box([0.02, 0.5, 0.03], [0.45, 0.34, 0.045], mat('#9aa3ab', 0.3, 0.8)));

  const washer = add(new THREE.Group());
  washer.position.set(-2.67, 0.1, 1.3);
  washer.add(box([0.56, 0.82, 0.5], [0, 0.41, 0], mat('#eef1f3', 0.3), 0.03), box([0.5, 0.1, 0.02], [0, 0.73, 0.25], mat('#c3ccd3', 0.4)));
  const drum = new THREE.Group();
  drum.position.set(0, 0.38, 0.255);
  washer.add(drum, mesh(new THREE.TorusGeometry(0.19, 0.03, 10, 30), mat('#9aa3ab', 0.3, 0.7), [0, 0.38, 0.255]));
  const glass = tube(0.18, 0.02, [0, 0, 0], mat('#27435c', 0.15));
  glass.rotation.x = Math.PI / 2;
  drum.add(glass);
  (['#e9c46a', '#c86b85', '#74a892'] as const).forEach((tone, i) => drum.add(box([0.11, 0.07, 0.02], [Math.cos(i * 2.1) * 0.09, Math.sin(i * 2.1) * 0.09, 0.012], mat(tone, 0.95), 0.01)));

  const flames = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * Math.PI * 2;
    const f = add(mesh(new THREE.ConeGeometry(0.026, 0.09, 8), new THREE.MeshBasicMaterial({ color: i % 2 ? '#4aa3ff' : '#ff9a3c', transparent: true, opacity: 0.9 }), [-2.12 + Math.cos(a) * 0.085, 1.02, -1.06 + Math.sin(a) * 0.085], false));
    f.receiveShadow = false;
    return f;
  });
  const pot = add(new THREE.Group());
  pot.position.set(-2.12, 1.05, -1.06);
  pot.add(tube(0.1, 0.13, [0, 0.07, 0], mat('#8f979e', 0.3, 0.7), 0.11), box([0.34, 0.02, 0.03], [0, 0.11, 0], mat(DARK), 0.008));

  // Aquário: vidro, água, peixes e o aquecedor
  add(box([0.6, 0.4, 0.32], [0.86, 0.76, 0.2], new THREE.MeshStandardMaterial({ color: '#7fcbe6', transparent: true, opacity: 0.32, roughness: 0.05, depthWrite: false }))).castShadow = false;
  const heater = live('#4b4f55', { emissive: '#ff6a2a', emissiveIntensity: 0 });
  add(tube(0.018, 0.24, [1.1, 0.76, 0.1], heater));
  const fish = (['#ff8a3c', '#ffd23f', '#e85d8a'] as const).map((tone, i) => {
    const g = add(new THREE.Group());
    const body = ball(0.035, [0, 0, 0], mat(tone, 0.5));
    body.scale.set(1.5, 0.9, 0.5);
    const tail = mesh(new THREE.ConeGeometry(0.026, 0.045, 4), mat(tone, 0.5), [-0.065, 0, 0], false);
    tail.rotation.z = -Math.PI / 2;
    g.add(body, tail);
    g.userData.seed = i;
    return g;
  });

  // Bebê no berço
  const baby = add(new THREE.Group());
  baby.position.set(1.55, 0.5, 0.72);
  baby.add(ball(0.09, [0, 0.05, -0.22], mat('#c68f6a', 0.8)), box([0.24, 0.13, 0.42], [0, 0.03, 0.06], mat('#f2c14e', 0.95), 0.06));
  const cries = Array.from({ length: 3 }, () => {
    const w = add(mesh(new THREE.TorusGeometry(0.13, 0.01, 6, 30), new THREE.MeshBasicMaterial({ color: '#4aa3ff', transparent: true, depthWrite: false }), [1.55, 0.62, 0.5], false));
    w.receiveShadow = false;
    return w;
  });

  // Portão que sobe para dentro da garagem
  const gate = add(new THREE.Group());
  gate.position.set(-5.35, 2.08, 1.48);
  for (let i = 0; i < 5; i++) gate.add(box([2.6, 0.38, 0.05], [0, -0.2 - i * 0.4, 0], mat(i % 2 ? '#dfe3e6' : '#cfd5d9', 0.45), 0.012));

  // Caixa d'água: dá para ver o nível
  add(mesh(new THREE.CylinderGeometry(0.62, 0.54, 0.86, 32, 1, true), new THREE.MeshStandardMaterial({ color: '#9fc9e8', transparent: true, opacity: 0.35, side: THREE.DoubleSide, roughness: 0.15, depthWrite: false }), [-5.7, 2.88, -0.85], false));
  root.add(mesh(new THREE.TorusGeometry(0.63, 0.025, 8, 36).rotateX(Math.PI / 2), mat('#2f6fa3', 0.4), [-5.7, 3.31, -0.85]));
  const tankWater = add(new THREE.Group());
  tankWater.position.set(-5.7, 2.46, -0.85);
  tankWater.add(tube(0.52, 0.84, [0, 0.42, 0], mat('#2b87c9', 0.1), 0.59));
  const pumpLight = led([-4.45, 2.52, -0.66], '#35e06b');

  const heatGlow = new THREE.PointLight('#ff7a3c', 0, 3, 1.6);
  heatGlow.position.set(2.2, 1.2, 0.4);
  add(heatGlow);

  mergeStatic(root, moving);

  const level = { door: 0, blind: 0, awning: 0, siren: 0, varanda: 0, lampada: 0, dry: 0, gas: 0, hot: 0, heat: 0, valve: 0, tank: 0.6, gate: 0, fridge: 0, wash: 0, flame: 0, cry: 0, heater: 0, pump: 0 };
  const sky = { color: new THREE.Color(SKIES.dia.color), sun: SKIES.dia.sun, ambient: SKIES.dia.ambient };
  const target = new THREE.Color();
  const wet = new THREE.Color('#4a2f1d');
  const dry = new THREE.Color('#b08a5e');
  const green = new THREE.Color('#4fa04a');
  const pale = new THREE.Color('#b5a24c');

  const update: House['update'] = (state, devices, dt, now) => {
    const t = now / 1000;
    const before = JSON.stringify(level) + sky.sun;
    const s = SKIES[state.sky];
    target.set(s.color);
    sky.color.lerp(target, Math.min(1, dt * 3));
    sky.sun = ease(sky.sun, s.sun, dt, 3);
    sky.ambient = ease(sky.ambient, s.ambient, dt, 3);

    level.door = ease(level.door, state.doorOpen || (devices.fechadura ?? 0) > 45 ? 1 : 0, dt);
    door.rotation.y = -level.door * 1.75;
    level.blind = ease(level.blind, (devices.persiana ?? 0) / 180, dt, 5);
    blind.scale.y = 0.06 + level.blind * 0.94;
    level.awning = ease(level.awning, Math.min(1, (devices.toldo ?? 0) / 90), dt, 4);
    awning.scale.x = 0.05 + level.awning * 0.95;

    visitor.visible = state.person === 'porta' || state.person === 'garagem';
    if (state.person === 'garagem') visitor.position.set(-4.5, 0.02, 1.85);
    else visitor.position.set(level.door > 0.5 ? 0.68 : 0.66, 0, level.door > 0.5 ? -1.05 : -2.05);
    resident.visible = state.person === 'sala' || state.person === 'quarto' || state.person === 'cozinha';
    if (state.person === 'cozinha') {
      resident.position.set(-1.95, 0.1, -0.35);
      resident.rotation.set(0, Math.PI, 0);
    } else if (state.person === 'quarto' && state.baby) {
      resident.position.set(1.5, 0.1, -0.12);
      resident.rotation.set(0, 0, 0);
    } else if (state.person === 'quarto') {
      resident.position.set(2.35, 0.62, 0.32);
      resident.rotation.set(-Math.PI / 2, 0, 0);
    } else {
      resident.position.set(0.35, 0.1, -0.35);
      resident.rotation.set(0, 0.4, 0);
    }

    level.siren = ease(level.siren, (devices.sirene ?? 0) > 0.05 ? 1 : 0, dt, 9);
    sirenLight.emissiveIntensity = level.siren * (2 + Math.sin(t * 14) * 1.4);
    waves.forEach((w, i) => {
      const p = (t * 1.1 + i / 3) % 1;
      w.visible = level.siren > 0.05;
      w.scale.setScalar(0.7 + p * 2.6);
      (w.material as THREE.MeshBasicMaterial).opacity = level.siren * (1 - p) * 0.75;
    });

    level.varanda = ease(level.varanda, devices.varanda ?? 0, dt, 8);
    varanda(level.varanda, 9);
    level.lampada = ease(level.lampada, devices.lampada ?? 0, dt, 8);
    lampada(level.lampada, 7);
    luzPorta(devices.luzPorta ?? 0);
    luzAlarme(devices.luzAlarme ?? 0);
    const cut = (devices.disjuntor ?? 0) > 0.5;
    energia(cut ? 0 : 1);
    corte(cut ? 1 : 0);
    fan.rotation.z -= (devices.ventilador ?? 0) * dt * 22;
    hood.rotation.z -= (devices.exaustor ?? 0) * dt * 26;
    level.valve = ease(level.valve, (devices.valvula ?? 0) > 0.5 ? 1 : 0, dt, 6);
    valve.rotation.y = level.valve * (Math.PI / 2);
    valveMat.color.set(level.valve > 0.5 ? '#e0483c' : '#35b45c');

    level.dry = ease(level.dry, state.dryGarden ? 1 : 0, dt, 2);
    soil.color.copy(wet).lerp(dry, level.dry);
    plantMat.color.copy(green).lerp(pale, level.dry * 0.8);
    for (const p of plants) p.scale.set(1, 1 - level.dry * 0.45, 1);
    clothes.children.forEach((c, i) => (c.rotation.x = Math.sin(t * 1.7 + i) * (state.sky === 'chuva' ? 0.22 : 0.07)));

    rain.visible = state.sky === 'chuva';
    if (rain.visible) {
      const at = rain.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < 900; i++) {
        const x = -6.95 + seeds[i * 3] * 14.15;
        const z = -3.1 + seeds[i * 3 + 1] * 6;
        const indoors = x > -3.2 && x < 3.2 && z > -2;
        // Dentro da casa a chuva para no telhado; na parte aberta da frente ela não entra
        const garage = x > -6.85 && x < -3.85 && z > -1.65;
        const floor = indoors ? (z < -0.35 ? 3 : 6) : garage ? (z < 0.12 ? 2.4 : 6) : 0;
        const y = floor + (((seeds[i * 3 + 2] - t * 1.5) % 1) + 1) % 1 * (5.2 - floor);
        const show = floor < 5 ? 1 : 0;
        at.setXYZ(i * 2, x, y * show, z);
        at.setXYZ(i * 2 + 1, x + 0.02 * show, (y + 0.2) * show, z);
      }
      at.needsUpdate = true;
    }
    spray.visible = (devices.irrigador ?? 0) > 0.5;
    if (spray.visible) {
      const at = spray.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < 140; i++) {
        const p = (seeds[i] + t * 1.3) % 1;
        const angle = Math.PI + (seeds[i + 200] - 0.5) * 1.5;
        const reach = 0.5 + seeds[i + 400];
        const point = (q: number): V3 => [5.5 + Math.cos(angle) * reach * q, 0.78 + q * 0.7 - q * q * 1.15, 1.25 + Math.sin(angle) * reach * q * 0.7];
        at.setXYZ(i * 2, ...point(p));
        at.setXYZ(i * 2 + 1, ...point(Math.min(1, p + 0.05)));
      }
      at.needsUpdate = true;
    }

    level.gas = ease(level.gas, state.gas ?? 0, dt, 2);
    gasMat.opacity = level.gas * 0.2;
    for (const p of puffs) {
      const q = (p.userData.seed + t * 0.12) % 1;
      const a = p.userData.seed * 40;
      p.visible = level.gas > 0.02;
      p.position.set(-1.6 + Math.cos(a) * q * 1.1, 0.25 + Math.sin(a * 3) * 0.08 + q * 0.12, -0.5 + Math.sin(a) * q * 0.7);
      p.scale.setScalar(0.6 + q * 1.8 * (0.4 + level.gas));
    }
    level.hot = ease(level.hot, state.hotWire ? 1 : 0, dt, 3);
    wire.emissiveIntensity = level.hot * (2.4 + Math.sin(t * 20) * 0.8);
    for (const p of smoke) {
      const q = (p.userData.seed + t * 0.35) % 1;
      p.visible = level.hot > 0.05;
      p.position.set(-2.8, 1.85 + q * 0.8, 0.4 + Math.sin(q * 7) * 0.05);
      p.scale.setScalar(0.6 + q * 1.6);
      (p.material as THREE.MeshBasicMaterial).opacity = level.hot * (1 - q) * 0.4;
    }
    level.tank = ease(level.tank, state.tank ?? 0.6, dt, 2);
    tankWater.scale.y = Math.max(0.02, level.tank * 0.98);
    level.pump = ease(level.pump, devices.bomba ?? 0, dt, 8);
    pumpLight(level.pump);
    inflow.visible = level.pump > 0.5;
    if (inflow.visible) {
      const at = inflow.geometry.getAttribute('position') as THREE.BufferAttribute;
      const floor = 2.46 + level.tank * 0.84;
      for (let i = 0; i < 24; i++) {
        const y = 3.05 - ((seeds[i] + t * 2.2) % 1) * Math.max(0.05, 3.05 - floor);
        const x = -5.3 + (seeds[i + 50] - 0.5) * 0.05;
        const z = -0.85 + (seeds[i + 90] - 0.5) * 0.05;
        at.setXYZ(i * 2, x, y, z);
        at.setXYZ(i * 2 + 1, x, Math.min(3.05, y + 0.08), z);
      }
      at.needsUpdate = true;
    }
    spill.visible = level.tank > 0.97;
    if (spill.visible) {
      const at = spill.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < 60; i++) {
        const a = seeds[i] * Math.PI * 1.1 - 0.15;
        const q = (seeds[i + 70] + t * 1.1) % 1;
        const r = 0.64 + q * 0.2;
        const [x, z] = [-5.7 + Math.cos(a) * r, -0.85 + Math.sin(a) * r];
        const y = 3.3 - q * q * (z > 0.13 ? 3.2 : 0.95);
        at.setXYZ(i * 2, x, y, z);
        at.setXYZ(i * 2 + 1, x, y + 0.1, z);
      }
      at.needsUpdate = true;
    }
    level.gate = ease(level.gate, Math.min(1, (devices.portao ?? 0) / 90), dt, 4);
    gate.rotation.x = level.gate * (Math.PI / 2 - 0.06);
    level.fridge = ease(level.fridge, state.fridgeOpen ? 1 : 0, dt, 5);
    fridge.rotation.y = -level.fridge * 1.9;
    inside.visible = level.fridge > 0.02;
    cold.emissiveIntensity = level.fridge * 1.4;
    level.wash = ease(level.wash, state.washing ? 1 : 0, dt, 4);
    drum.rotation.z -= level.wash * dt * 13;
    washer.position.x = -2.67 + Math.sin(t * 55) * 0.007 * level.wash;
    washer.rotation.z = Math.sin(t * 47) * 0.006 * level.wash;
    level.flame = ease(level.flame, state.flame && (devices.valvula ?? 0) < 0.5 ? 1 : 0, dt, 7);
    flames.forEach((f, i) => {
      f.visible = level.flame > 0.03;
      f.scale.set(1, level.flame * (0.85 + Math.sin(t * 17 + i * 2.3) * 0.25), 1);
    });
    level.heater = ease(level.heater, devices.aquecedor ?? 0, dt, 5);
    heater.emissiveIntensity = level.heater * 3;
    for (const f of fish) {
      const a = t * (0.5 + f.userData.seed * 0.16) + f.userData.seed * 2.1;
      f.position.set(0.86 + Math.cos(a) * 0.19, 0.68 + f.userData.seed * 0.08, 0.2 + Math.sin(a) * 0.08);
      f.rotation.y = -a - Math.PI / 2;
    }
    level.cry = ease(level.cry, state.baby === 'chora' ? 1 : 0, dt, 7);
    baby.visible = Boolean(state.baby);
    baby.rotation.z = Math.sin(t * 9) * 0.16 * level.cry;
    cries.forEach((w, i) => {
      const p = (t * 1.3 + i / 3) % 1;
      w.visible = level.cry > 0.05;
      w.scale.setScalar(0.6 + p * 2);
      (w.material as THREE.MeshBasicMaterial).opacity = level.cry * (1 - p) * 0.9;
    });
    level.heat = ease(level.heat, state.heat ? 1 : 0, dt, 3);
    heatGlow.intensity = level.heat * 3;

    const running = level.siren > 0.01 || rain.visible || spray.visible || (devices.ventilador ?? 0) > 0.05 || (devices.exaustor ?? 0) > 0.05 || level.gas > 0.01 || level.hot > 0.01 || spill.visible || inflow.visible || level.wash > 0.01 || level.flame > 0.01 || level.cry > 0.01;
    return running || before !== JSON.stringify(level) + sky.sun || Math.abs(sky.color.r - target.r) > 0.004;
  };
  return { root, update, sky };
}
