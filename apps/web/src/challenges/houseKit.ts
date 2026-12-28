import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const mats = new Map<string, THREE.MeshStandardMaterial>();
export const mat = (color: string, roughness = 0.85, metalness = 0): THREE.MeshStandardMaterial => {
  const key = `${color}|${roughness}|${metalness}`;
  let m = mats.get(key);
  if (!m) mats.set(key, (m = new THREE.MeshStandardMaterial({ color, roughness, metalness })));
  return m;
};
export const live = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra });

/** Cor do céu e força da luz em cada tempo. */
export const SKIES = {
  dia: { color: '#a9d3ee', sun: 1.9, ambient: 0.62 },
  chuva: { color: '#6d7f8e', sun: 0.6, ambient: 0.45 },
  noite: { color: '#111a30', sun: 0.18, ambient: 0.17 },
};

export type V3 = [number, number, number];
export const mesh = (geometry: THREE.BufferGeometry, material: THREE.Material, at: V3, shadow = true): THREE.Mesh => {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(...at);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
};
export const box = (size: V3, at: V3, material: THREE.Material, round = 0) =>
  mesh(round ? new RoundedBoxGeometry(...size, 2, round) : new THREE.BoxGeometry(...size), material, at);
export const tube = (r: number, h: number, at: V3, material: THREE.Material, top = r) => mesh(new THREE.CylinderGeometry(top, r, h, 20), material, at);
export const ball = (r: number, at: V3, material: THREE.Material) => mesh(new THREE.SphereGeometry(r, 18, 12), material, at);

export const WALL = '#ece6da';
export const WOOD = '#a9744a';
export const DARK = '#3b4048';

export function person(shirt: string): THREE.Group {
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
export const ease = (from: number, to: number, dt: number, speed = 4): number => (Math.abs(to - from) < 0.002 ? to : from + (to - from) * Math.min(1, dt * speed));
