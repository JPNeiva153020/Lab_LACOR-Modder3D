import * as THREE from 'three';
import { mergeStatic } from '../scene/mergeStatic.js';
import { sumoPieces, type SumoBuild } from '@lacor/physics-arena';
import { buildSumoFront, type FrontMesh } from './frontMesh.js';
import { rbox } from '../scene/partShapes.js';
import { buildMiniUltrasonicMesh, getMcuTopTexture } from '../scene/robotArenaBuilder.js';
import { buildSpokedWheel } from '../scene/wheelBuilder.js';

const HEIGHT = 38;
const FLOOR = -HEIGHT / 2;
const WHEEL_WIDTH = 13;
const TIRE_COLOR = { plastico: '#94a3b8', borracha: '#181c22', espuma: '#3f4a5a', poliuretano: '#b8892b', silicone: '#c2410c' } as const;
const CHASSIS = {
  aluminio: { color: '#aeb8c4', metalness: 0.8, roughness: 0.35 },
  aco: { color: '#7c8794', metalness: 0.9, roughness: 0.3 },
  acrilico: { color: '#7dc4d8', metalness: 0, roughness: 0.12 },
  carbono: { color: '#20252c', metalness: 0.2, roughness: 0.4 },
  impresso: { color: '#475569', metalness: 0.05, roughness: 0.7 },
} as const;

export interface SumoMesh {
  root: THREE.Group;
  /** Inclina quando o robô é erguido; a posição fica em root. */
  tilt: THREE.Group;
  left: THREE.Group[];
  right: THREE.Group[];
  /** Braços e bandeiras da garra. */
  wings: FrontMesh['wings'];
}

/** O robô com as peças escolhidas, no tamanho da física. Frente no Z negativo, centro na origem. */
export function buildSumoRobot(b: SumoBuild, color: string, sonar = false): SumoMesh {
  const root = new THREE.Group();
  const tilt = new THREE.Group();
  root.add(tilt);
  const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.18 });
  const plate = new THREE.MeshStandardMaterial(CHASSIS[b.chassis]);
  const dark = new THREE.MeshStandardMaterial({ color: '#181c22', roughness: 0.6 });
  const steel = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.22, metalness: 0.9 });
  const plateBright = new THREE.MeshStandardMaterial({ color: '#dfe5ea', roughness: 0.5, metalness: 0.6 });
  const lead = new THREE.MeshStandardMaterial({ color: '#6b7280', roughness: 0.5, metalness: 0.7 });
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    tilt.add(mesh);
    return mesh;
  };
  const [halfX, halfZ] = [b.widthMm / 2, b.lengthMm / 2];
  const inner = b.widthMm - 2 * (WHEEL_WIDTH + 2);

  // Rampa: a ponta rente ao chão é a primeira parte a tocar o outro robô
  const slope = Math.tan((b.bladeDeg * Math.PI) / 180);
  const run = b.blade === 'nenhuma' ? 0 : Math.min(26 / slope, b.lengthMm * 0.36);
  const rise = run * slope;
  const bladeMaterial = b.blade === 'impressa' ? paint : b.blade === 'aluminio' ? plateBright : steel;
  const wedge = () => {
    const shape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(run, 0), new THREE.Vector2(run, rise)]);
    const mesh = add(
      new THREE.ExtrudeGeometry(shape, { depth: b.widthMm, bevelEnabled: false }),
      bladeMaterial,
      -halfX,
      FLOOR + 0.4 + b.bladeGapMm,
      halfZ,
    );
    mesh.rotation.y = Math.PI / 2;
  };
  const front = run > 0 ? buildSumoFront(tilt, b, FLOOR, run, rise, { blade: bladeMaterial, steel, dark, paint }) : null;
  if (!front) add(rbox(b.widthMm, 18, 4), paint, 0, FLOOR + 13, -halfZ + 2);
  const rearRun = b.rearBlade ? run : 0;
  if (rearRun > 0) wedge();
  else add(rbox(b.widthMm, 20, 5), paint, 0, FLOOR + 15, halfZ - 2.5);

  const bodyFrom = -halfZ + (front?.runMm ?? 0);
  const bodyTo = halfZ - rearRun;
  const bodyMid = (bodyFrom + bodyTo) / 2;
  add(rbox(inner, 3, bodyTo - bodyFrom), plate, 0, FLOOR + 6, bodyMid);
  add(rbox(inner - 4, 2.4, bodyTo - bodyFrom - 6), plate, 0, FLOOR + 29, bodyMid);
  for (const x of [-1, 1]) {
    for (const z of [bodyFrom + 7, bodyTo - 7]) add(new THREE.CylinderGeometry(1.8, 1.8, 22, 12), steel, x * (inner / 2 - 5), FLOOR + 18, z);
  }

  const radius = b.wheelMm / 2;
  const axles = b.motorCount === 4 ? [-halfZ + radius + 4, halfZ - radius - 4] : [b.axleMm];
  const tire = new THREE.MeshStandardMaterial({ color: TIRE_COLOR[b.tire], roughness: b.tire === 'plastico' ? 0.35 : 0.85 });
  const left: THREE.Group[] = [];
  const right: THREE.Group[] = [];
  for (const z of b.mounts?.motors === false ? [] : axles) {
    for (const side of [-1, 1] as const) {
      const wheel = new THREE.Group();
      wheel.position.set(side * (halfX - WHEEL_WIDTH / 2 - 1), FLOOR + radius, z);
      wheel.add(buildSpokedWheel(radius, WHEEL_WIDTH, tire, steel));
      tilt.add(wheel);
      (side < 0 ? left : right).push(wheel);
      const motor = b.motor === 'tt' ? paintedTt() : steel;
      add(rbox(Math.min(24, inner / 2 - 2), 10, 12), motor, side * (inner / 4), FLOOR + Math.max(13, radius), z);
    }
  }
  if (b.skirts) for (const side of [-1, 1]) add(rbox(1.2, 14, b.lengthMm * 0.5), paint, side * (halfX - 0.6), FLOOR + 8.4, halfZ - b.lengthMm * 0.25);

  const battery = new THREE.MeshStandardMaterial({ color: b.battery.startsWith('lipo') ? '#1d4ed8' : b.battery === 'nimh_5x' ? '#15803d' : '#b45309', roughness: 0.5 });
  const placed = b.mounts ? sumoPieces(b, b.mounts) : null;
  if (!placed) add(rbox(Math.min(46, inner - 6), 11, 22), battery, 0, FLOOR + 21, Math.max(bodyFrom + 14, Math.min(bodyTo - 14, 8)));
  if (!placed && b.ballastG > 0) {
    const long = Math.max(4, Math.min(40, b.ballastG / 6));
    add(rbox(inner - 8, 6, long), lead, 0, FLOOR + 10.5, Math.max(bodyFrom + long / 2, Math.min(bodyTo - long / 2, b.ballastMm)));
  }
  const board = new THREE.MeshStandardMaterial({ color: '#0a5c36', roughness: 0.4 });
  const top = new THREE.MeshStandardMaterial({ map: getMcuTopTexture(), roughness: 0.34 });
  if (!placed) add(new THREE.BoxGeometry(Math.min(54, inner - 4), 2, 38), [board, board, top, board, board, board], 0, FLOOR + 33, Math.min(bodyTo - 20, 20));

  // Cada sensor aponta para onde enxerga
  const eye = (x: number, z: number, turn: number) => {
    const g = new THREE.Group();
    const box = new THREE.Mesh(rbox(12, 8, 6), dark);
    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(2.4, 2.4, 1.6, 16),
      new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.15, emissive: '#450a0a' }),
    );
    lens.rotation.x = Math.PI / 2;
    lens.position.z = -3.2;
    g.add(box, lens);
    g.position.set(x, FLOOR + 34, z);
    g.rotation.y = turn;
    tilt.add(g);
  };
  const noseZ = Math.min(bodyFrom + 6, 0);
  for (const p of placed ?? []) {
    if (p.id === 'battery') add(rbox(p.w, 11, p.d), battery, p.x, FLOOR + 21, p.z);
    else if (p.id === 'driver') {
      add(rbox(p.w, 2, p.d), new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.45 }), p.x, FLOOR + 16.5, p.z);
      add(rbox(p.w * 0.45, 3, p.d * 0.45), dark, p.x, FLOOR + 19, p.z);
    } else if (p.id === 'board') add(new THREE.BoxGeometry(p.w, 2, p.d), [board, board, top, board, board, board], p.x, FLOOR + 33, p.z);
    else if (p.id.startsWith('weight:')) add(rbox(p.w, 6, p.d), lead, p.x, FLOOR + 10.5, p.z);
    else if (p.turn !== undefined) {
      add(rbox(3, 26, 3), dark, p.x, FLOOR + 18, p.z);
      eye(p.x, p.z, (-p.turn * Math.PI) / 12);
    }
  }
  if (!placed && b.eyes.front) for (const s of [-1, 1]) eye(s * 11, noseZ, 0);
  if (!placed && b.eyes.diagonal) for (const s of [-1, 1]) eye(s * (inner / 2 - 4), noseZ + 2, (-s * Math.PI) / 4);
  if (!placed && b.eyes.side) for (const s of [-1, 1]) eye(s * (inner / 2 - 2), noseZ + 18, (-s * Math.PI) / 2);
  if (!placed && b.eyes.rear) eye(0, bodyTo - 4, Math.PI);
  if (b.look && b.look.shell !== 'aberto') {
    const skin = new THREE.MeshStandardMaterial({ color: b.look.color, roughness: 0.32, metalness: 0.25 });
    // Acima da placa e atrás dos sensores da frente, que continuam enxergando
    const from = Math.min(bodyTo - 30, noseZ + 10);
    // Folga do chanfro: o robô não pode passar da medida
    const long = bodyTo - from - 1.6;
    const wide = inner - 2;
    if (b.look.shell === 'capota') {
      const side = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(long, 0), new THREE.Vector2(long - 6, 13), new THREE.Vector2(long * 0.42, 15)]);
      const cover = add(new THREE.ExtrudeGeometry(side, { depth: wide, bevelEnabled: true, bevelSize: 0.8, bevelThickness: 0.8, bevelSegments: 2 }), skin, wide / 2, FLOOR + 38, from);
      cover.rotation.y = -Math.PI / 2;
      const glass = add(rbox(wide - 14, 1.4, Math.min(16, long * 0.36)), dark, 0, FLOOR + 38 + 9.4, from + long * 0.2);
      glass.rotation.x = -Math.atan2(15, long * 0.42);
    } else if (b.look.shell === 'grade') {
      for (const x of [-1, 0, 1]) add(rbox(3, 3, long), skin, x * (wide / 2 - 2), FLOOR + 48, from + long / 2);
      for (const z of [from + 2, bodyTo - 2]) {
        add(rbox(wide, 3, 3), skin, 0, FLOOR + 48, z);
        for (const x of [-1, 1]) add(rbox(3, 16, 3), skin, x * (wide / 2 - 2), FLOOR + 40, z);
      }
    } else {
      for (const x of [-1, 1]) {
        const fin = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(26, 0), new THREE.Vector2(26, 17), new THREE.Vector2(16, 17)]);
        const mesh = add(new THREE.ExtrudeGeometry(fin, { depth: 2, bevelEnabled: false }), skin, x * (wide / 2 - 2) + 1, FLOOR + 32, bodyTo - 28);
        mesh.rotation.y = -Math.PI / 2;
      }
      add(rbox(wide, 2, 10), skin, 0, FLOOR + 49, bodyTo - 7);
    }
  }
  if (sonar) {
    const mesh = buildMiniUltrasonicMesh();
    mesh.position.set(0, FLOOR + 46, noseZ + 4);
    tilt.add(mesh);
  }
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true;
  });
  const wings = front?.wings ?? [];
  mergeStatic(root, [tilt, ...left, ...right, ...wings.map((w) => w.pivot)]);
  const mesh = { root, tilt, left, right, wings };
  openFront(mesh, 0);
  return mesh;
}

const paintedTt = () => new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.55 });

/** Abre os braços ou as bandeiras: 0 fechado, 1 aberto. */
export function openFront(mesh: SumoMesh, open: number): void {
  for (const { pivot, axis, closed } of mesh.wings) pivot.rotation[axis] = closed * (1 - open);
}

const MAX_TILT = 0.16;
/** Mostra o robô erguido pelo lado em que a rampa entrou, apoiado na borda de lá. */
export function tiltRobot(mesh: SumoMesh, b: SumoBuild, lifted: number, from: 'front' | 'left' | 'right' | 'rear'): void {
  const a = MAX_TILT * lifted;
  const along = from === 'front' || from === 'rear';
  mesh.tilt.rotation.set(from === 'front' ? a : from === 'rear' ? -a : 0, 0, from === 'left' ? -a : from === 'right' ? a : 0);
  mesh.tilt.position.y = Math.sin(a) * (along ? b.lengthMm : b.widthMm) * 0.5;
}
