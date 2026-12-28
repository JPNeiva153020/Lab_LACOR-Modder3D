import * as THREE from 'three';
import { ARM_MM, FLAG_MM, frontDepthMm, sumoFront, sumoFrontId, type FrontPoint, type SumoBuild } from '@lacor/physics-arena';
import { rbox } from '../scene/partShapes.js';

/** Altura e distância até a ponta de cada parte do perfil da rampa. */
type Profile = readonly (readonly [along: number, up: number])[];

/**
 * Rampa que segue o contorno visto de cima: cada trecho sobe da ponta até a linha do fundo.
 * `along` vai de 0 (ponta) a 1 (fundo).
 */
function ramp(outline: readonly FrontPoint[], halfX: number, runMm: number, rise: number, profile: Profile): THREE.BufferGeometry {
  const at: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[]) => at.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 1; i < outline.length; i++) {
    const [k0, b0] = outline[i - 1];
    const [k1, b1] = outline[i];
    if (k1 === k0) continue;
    const [x0, x1] = [k0 * halfX, k1 * halfX];
    // No fundo do vão a chapa já está mais alta, porque a rampa é uma só
    const point = (x: number, back: number, [along, up]: readonly [number, number]) => [x, up * rise, back + (runMm - back) * along];
    for (let j = 1; j < profile.length; j++) {
      const [p, q] = [profile[j - 1], profile[j]];
      quad(point(x0, b0, p), point(x0, b0, q), point(x1, b1, q), point(x1, b1, p));
    }
    // Lados e fundo
    for (const [x, back, flip] of [[x0, b0, false], [x1, b1, true]] as const) {
      for (let j = 1; j < profile.length; j++) {
        const [a, b] = [point(x, back, profile[j - 1]), point(x, back, profile[j])];
        const [a0, bb] = [[x, 0, a[2]], [x, 0, b[2]]];
        if (flip) quad(a, b, bb, a0);
        else quad(a0, bb, b, a);
      }
    }
    quad([x0, 0, runMm], [x1, 0, runMm], [x1, rise, runMm], [x0, rise, runMm]);
    quad([x0, 0, b0], [x1, 0, b1], [x1, 0, runMm], [x0, 0, runMm]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((at.length / 3) * 2).fill(0), 2));
  g.computeVertexNormals();
  return g;
}

const STRAIGHT: Profile = [[0, 0], [0, 0.03], [1, 1]];
const CURVED: Profile = [[0, 0], [0, 0.03], [0.3, 0.1], [0.55, 0.26], [0.75, 0.48], [0.9, 0.75], [1, 1]];
const STEPPED: Profile = [[0, 0], [0, 0.03], [0.42, 0.32], [0.5, 0.32], [0.5, 0.46], [1, 1]];

interface Materials {
  blade: THREE.Material;
  steel: THREE.Material;
  dark: THREE.Material;
  paint: THREE.Material;
}
export interface FrontMesh {
  /** Quanto a garra ocupa, da ponta para trás. */
  runMm: number;
  /** Braços ou bandeiras: giram de fechado (0) a aberto (1). */
  wings: { pivot: THREE.Group; axis: 'y' | 'z'; closed: number }[];
}

/** Monta a garra em `into`. `floor` é a altura do chão no robô, `run` o comprimento da rampa reta. */
export function buildSumoFront(into: THREE.Object3D, b: SumoBuild, floor: number, run: number, rise: number, m: Materials): FrontMesh {
  const id = sumoFrontId(b);
  const { outline } = sumoFront(b);
  const [halfX, halfZ] = [b.widthMm / 2, b.lengthMm / 2];
  const runMm = Math.max(run, frontDepthMm(outline) + 9);
  const y0 = floor + 0.4 + b.bladeGapMm;
  const add = (g: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number, to: THREE.Object3D = into) => {
    const mesh = new THREE.Mesh(g, material);
    mesh.position.set(x, y, z);
    to.add(mesh);
    return mesh;
  };
  const wings: FrontMesh['wings'] = [];
  const upright = id === 'escudo';
  if (upright) {
    add(rbox(b.widthMm, 27, 2.4), m.blade, 0, y0 + 13.5, -halfZ + 1.2);
    for (const x of [-0.62, 0, 0.62]) {
      const rib = add(rbox(3, 25, 3), m.dark, x * halfX, y0 + 13.5, -halfZ + 5.5);
      rib.rotation.x = 0.28;
    }
    add(rbox(b.widthMm * 0.94, 4, 1), m.paint, 0, y0 + 22, -halfZ + 0.6);
  } else {
    add(ramp(outline, halfX, runMm, rise, id === 'cacamba' ? CURVED : id === 'degrau' ? STEPPED : STRAIGHT), m.blade, 0, y0, -halfZ);
    // Parafusos no alto da rampa
    const angle = Math.atan2(rise, runMm);
    for (const s of [-1, 0, 1]) {
      const bolt = add(new THREE.CylinderGeometry(1.5, 1.5, 1.2, 12), m.dark, s * halfX * 0.66, y0 + rise * 0.86 + 0.5, -halfZ + runMm * 0.86);
      bolt.rotation.x = id === 'cacamba' ? 1.1 : angle;
    }
  }
  if (id === 'cacamba') for (const s of [-1, 1]) add(rbox(1.6, 15, runMm - 6), m.paint, s * (halfX - 0.8), y0 + 8, -halfZ + runMm / 2 + 3);
  if (id === 'garra') for (const s of [-1, 1]) {
    // Dedos altos: seguram a quina do outro
    add(rbox(4, 17, 22), m.paint, s * halfX * 0.93, y0 + 9.5, -halfZ + 13);
    add(rbox(1.4, 12, 16), m.dark, s * halfX * 0.86, y0 + 9, -halfZ + 11);
  }
  if (id === 'articulada') {
    const pin = add(new THREE.CylinderGeometry(2.2, 2.2, b.widthMm * 0.94, 16), m.steel, 0, y0 + rise + 0.8, -halfZ + runMm - 1);
    pin.rotation.z = Math.PI / 2;
    for (const s of [-0.7, -0.24, 0.24, 0.7]) {
      const knuckle = add(new THREE.CylinderGeometry(3.4, 3.4, 9, 16), m.dark, s * halfX, y0 + rise + 0.8, -halfZ + runMm - 1);
      knuckle.rotation.z = Math.PI / 2;
    }
  }
  if (id === 'mola') for (const s of [-0.5, 0.5]) {
    const long = 21;
    const turns = 6;
    const path = new THREE.CatmullRomCurve3(
      Array.from({ length: turns * 10 + 1 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return new THREE.Vector3(Math.cos(a) * 3.2, (i / (turns * 10)) * long, Math.sin(a) * 3.2);
      }),
    );
    const coil = add(new THREE.TubeGeometry(path, turns * 14, 0.75, 6), m.paint, s * halfX, y0 + rise * 0.55, -halfZ + runMm * 0.55 - 1);
    coil.rotation.x = 0.5;
    const rod = add(new THREE.CylinderGeometry(1.1, 1.1, long, 10), m.steel, s * halfX, y0 + rise * 0.55 + long * 0.44, -halfZ + runMm * 0.55 + 4);
    rod.rotation.x = 0.5;
  }
  if (id === 'parachoque') {
    const bar = add(new THREE.CapsuleGeometry(6, b.widthMm - 12, 6, 16), m.dark, 0, y0 + 15, -halfZ + 6);
    bar.rotation.z = Math.PI / 2;
    for (const s of [-0.75, -0.38, 0, 0.38, 0.75]) {
      const ring = add(new THREE.CylinderGeometry(6.1, 6.1, 4, 18), m.paint, s * halfX, y0 + 15, -halfZ + 6.1);
      ring.rotation.z = Math.PI / 2;
    }
  }
  if (id === 'rolete') {
    for (const s of [-0.76, -0.38, 0, 0.38, 0.76]) {
      add(new THREE.CylinderGeometry(4.6, 4.6, 14, 18), m.paint, s * halfX, y0 + 13.5, -halfZ + 5);
      add(new THREE.CylinderGeometry(1.4, 1.4, 21, 10), m.steel, s * halfX, y0 + 13.5, -halfZ + 5);
    }
    for (const y of [5, 22.5]) add(rbox(b.widthMm * 0.86, 1.8, 7), m.dark, 0, y0 + y, -halfZ + 6.5);
  }
  if (id === 'bracos') for (const s of [-1, 1] as const) {
    const pivot = new THREE.Group();
    pivot.position.set(s * (halfX - 2.4), y0, -halfZ + ARM_MM.thick / 2 + 0.6);
    const long = ARM_MM.reach + 2.4;
    // Fechado, dobra para dentro, por cima da rampa
    add(rbox(long, 11, 2.4), m.paint, (s * long) / 2, 12.5, 0, pivot);
    add(rbox(long - 1, 4.5, 1.2), m.steel, (s * long) / 2, 5.2, 0, pivot);
    add(new THREE.CylinderGeometry(2.2, 2.2, 15, 14), m.dark, 0, 12, 0.4, pivot);
    into.add(pivot);
    wings.push({ pivot, axis: 'y', closed: Math.PI * s });
  }
  if (id === 'bandeiras') for (const s of [-1, 1] as const) {
    const pivot = new THREE.Group();
    pivot.position.set(s * (halfX - 1.5), -FLAG_MM.height / 2, -halfZ + FLAG_MM.backMm);
    const mid = s * (FLAG_MM.from + 1.5 + FLAG_MM.width / 2);
    add(rbox(FLAG_MM.width, FLAG_MM.height, 0.9), m.paint, mid, FLAG_MM.height / 2, 0, pivot);
    add(rbox(FLAG_MM.width + 4, 1.8, 1.8), m.dark, mid - s * 2, 0.9, 0, pivot);
    for (const w of [-0.28, 0.12]) add(rbox(5, FLAG_MM.height - 3, 1.1), m.steel, mid + s * w * FLAG_MM.width, FLAG_MM.height / 2 + 1, 0, pivot);
    into.add(pivot);
    wings.push({ pivot, axis: 'z', closed: (Math.PI / 2) * s });
  }
  return { runMm: upright ? 8 : runMm, wings };
}
