import * as THREE from 'three';
import type { LegoSection } from '@lacor/schema';
import { AXLE_TRACK_MM, WHEEL_DIAMETER_MM, portOf } from '../lego/config.js';
import { can, rbox } from './partShapes.js';
import { buildSpokedWheel } from './wheelBuilder.js';

const mat = (color: string, roughness = 0.42, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

export interface LegoRobotVisual {
  root: THREE.Group;
  leftWheel: THREE.Object3D;
  rightWheel: THREE.Object3D;
  /** Escreve na tela do hub e acende a luz. */
  setHub: (screen: string, light: string | null) => void;
}

/** Desenho próprio de um robô de blocos de encaixe. O chão fica em y = -groundMm. Frente para -Z. */
export function buildLegoRobot({ hub, ports, camera }: LegoSection, groundMm: number): LegoRobotVisual {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = -groundMm;
  root.add(body);
  const spike = hub === 'spike';
  const [white, gray, dark, accent] = [mat('#eef1f4'), mat('#9aa3ad'), mat('#23272e'), mat(spike ? '#f6c700' : '#c8302b')];
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    body.add(mesh);
    return mesh;
  };
  /** Viga com furos redondos, em X ou em Z. */
  const beam = (holes: number, along: 'x' | 'z', x: number, y: number, z: number, material: THREE.Material) => {
    const length = holes * 8;
    add(along === 'x' ? rbox(length, 7.4, 7.4, 3) : rbox(7.4, 7.4, length, 3), material, x, y, z);
    const hole = new THREE.InstancedMesh(new THREE.CylinderGeometry(2.4, 2.4, 7.6, 18), dark, holes);
    const at = new THREE.Matrix4();
    for (let i = 0; i < holes; i++) {
      const offset = (i - (holes - 1) / 2) * 8;
      hole.setMatrixAt(i, at.makeTranslation(x + (along === 'x' ? offset : 0), y, z + (along === 'z' ? offset : 0)));
    }
    body.add(hole);
  };

  const axleY = WHEEL_DIAMETER_MM / 2;
  // Base: duas vigas ao longo e duas atravessadas
  for (const side of [-1, 1]) beam(15, 'z', side * 28, axleY + 16, -14, gray);
  beam(9, 'x', 0, axleY + 16, -70, accent);
  beam(9, 'x', 0, axleY + 16, 42, accent);

  // Hub
  const [w, h, d] = spike ? [56, 32, 88] : [72, 42, 104];
  const hubY = axleY + 20 + h / 2;
  add(rbox(w, h * 0.55, d, 5), spike ? white : gray, 0, hubY - h * 0.22, 6);
  add(rbox(w, h * 0.5, d, 5), white, 0, hubY + h * 0.2, 6);
  add(rbox(w + 0.8, 4, d + 0.8, 2), spike ? accent : dark, 0, hubY - h * 0.02, 6);
  const top = hubY + h * 0.45;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const screenSize = spike ? 34 : 46;
  const screenMesh = add(
    new THREE.PlaneGeometry(screenSize, spike ? 34 : 34),
    new THREE.MeshBasicMaterial({ map: texture }),
    0,
    top + 0.5,
    spike ? -8 : -12,
  );
  screenMesh.rotation.x = -Math.PI / 2;
  const lightMat = new THREE.MeshStandardMaterial({ color: '#d8dee6', roughness: 0.3 });
  add(new THREE.TorusGeometry(6.5, 1.4, 10, 28).rotateX(Math.PI / 2), lightMat, 0, top + 0.6, 26);
  add(can(5, 2), dark, 0, top + 0.6, 26);
  if (!spike) for (const x of [-16, 16]) add(rbox(10, 2.4, 8, 1), dark, x, top + 0.6, 26);

  // Motores e rodas
  const tire = mat('#1b1e23', 0.85);
  const wheel = (side: -1 | 1) => {
    const group = buildSpokedWheel(WHEEL_DIAMETER_MM / 2, spike ? 15 : 24, tire, spike ? mat('#4aa8dd') : mat('#c9ced5'));
    group.position.set((side * AXLE_TRACK_MM) / 2, axleY, 6);
    body.add(group);
    return group;
  };
  for (const [device, side] of [['motor_left', -1], ['motor_right', 1]] as const) {
    if (!portOf({ ports }, device)) continue;
    const motorBody = add(can(13, 30, 1.5).rotateZ(Math.PI / 2), spike ? white : gray, side * 24, axleY, 6);
    motorBody.castShadow = true;
    add(rbox(28, 22, 40, 4), spike ? white : gray, side * 24, axleY, 28);
    add(can(11, 3, 0.6).rotateZ(Math.PI / 2), spike ? mat('#4aa8dd') : accent, side * 40, axleY, 6);
  }
  // Rodízio de esfera atrás
  add(new THREE.SphereGeometry(8, 24, 16), mat('#c5ccd4', 0.2, 0.7), 0, 8, 58);
  add(rbox(24, 22, 24, 3), gray, 0, 26, 58);

  /** Suporte e olho de um sensor de cor, virado para o chão. */
  const colorSensor = (x: number) => {
    add(rbox(23, 23, 23, 3), spike ? white : gray, x, 22, -78);
    add(can(9, 2.5), dark, x, 10, -78);
    add(can(4, 1), new THREE.MeshBasicMaterial({ color: '#fef3c7' }), x, 8.4, -78);
    beam(3, 'z', x, axleY + 9, -72, gray);
  };
  const crowded = portOf({ ports }, 'color_left') || portOf({ ports }, 'color_right');
  if (portOf({ ports }, 'color_center')) colorSensor(0);
  if (portOf({ ports }, 'color_left')) colorSensor(-26);
  if (portOf({ ports }, 'color_right')) colorSensor(26);
  if (portOf({ ports }, 'distance')) {
    add(rbox(56, 24, 20, 4), spike ? white : gray, 0, axleY + 32, -78);
    for (const x of [-15, 15]) {
      const eye = add(can(10, 5, 1), dark, x, axleY + 32, -89);
      eye.rotation.x = Math.PI / 2;
      const ring = add(new THREE.TorusGeometry(8, 1.2, 8, 28), spike ? mat('#e5f2fb', 0.25) : accent, x, axleY + 32, -91.5);
      ring.castShadow = false;
    }
  }
  if (portOf({ ports }, 'touch')) {
    add(rbox(20, 20, 24, 3), spike ? white : gray, crowded ? 0 : -34, axleY + 2, -76);
    const button = add(can(6, 10, 1), accent, crowded ? 0 : -34, axleY + 2, -92);
    button.rotation.x = Math.PI / 2;
  }
  if (portOf({ ports }, 'gyro')) add(rbox(24, 16, 24, 3), gray, 0, axleY + 28, 72);

  if (camera) {
    const mastHeight = Math.max(10, camera.heightMm - axleY - 16);
    add(rbox(7.4, mastHeight, 7.4, 3), dark, 0, axleY + 16 + mastHeight / 2, -62);
    const head = new THREE.Group();
    head.position.set(0, camera.heightMm, -70);
    head.rotation.x = -(camera.tiltDeg * Math.PI) / 180;
    head.add(new THREE.Mesh(rbox(26, 20, 12, 3), mat('#1f7a5a')));
    const lens = new THREE.Mesh(can(7, 9, 1).rotateX(Math.PI / 2), dark);
    lens.position.z = -9;
    const glass = new THREE.Mesh(new THREE.CircleGeometry(5, 28).rotateY(Math.PI), mat('#3b82f6', 0.1, 0.4));
    glass.position.z = -13.8;
    head.add(lens, glass);
    body.add(head);
  }

  body.traverse((o) => {
    if (o instanceof THREE.Mesh && !(o.material instanceof THREE.MeshBasicMaterial)) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  const [leftWheel, rightWheel] = [wheel(-1), wheel(1)];
  let shown = '\0';
  const setHub = (screen: string, light: string | null) => {
    if (`${screen}|${light}` === shown) return;
    shown = `${screen}|${light}`;
    const g = canvas.getContext('2d')!;
    g.fillStyle = spike ? '#f1f5f9' : '#aeb8a4';
    g.fillRect(0, 0, 128, 128);
    if (screen || !spike) {
      g.fillStyle = spike ? '#e0a800' : '#1f2937';
      const text = screen || 'EV3';
      g.font = `600 ${Math.min(80, Math.floor(190 / Math.max(1, text.length)))}px "Inter Variable", system-ui, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(text, 64, 68, 120);
    } else {
      // Matriz 5×5 apagada
      g.fillStyle = '#d5dbe3';
      for (let i = 0; i < 25; i++) g.fillRect(12 + (i % 5) * 22, 12 + Math.floor(i / 5) * 22, 15, 15);
    }
    texture.needsUpdate = true;
    lightMat.color.set(light ?? '#d8dee6');
    lightMat.emissive.set(light ?? '#000000');
    lightMat.emissiveIntensity = light ? 1.4 : 0;
  };
  setHub('', null);
  return { root, leftWheel, rightWheel, setHub };
}
