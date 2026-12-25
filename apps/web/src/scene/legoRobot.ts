import * as THREE from 'three';
import type { LegoPort, LegoSection } from '@lacor/schema';
import { layoutRobot, type PlacedPart } from '../lego/parts.js';
import { CABLE_COLOR, FRAME_COLOR, LegoKit, buildCaster, buildHub, buildMotor, buildSensor, buildWheel } from './legoParts.js';
import { can } from './partShapes.js';

export interface LegoRobotVisual {
  root: THREE.Group;
  /** Gira a roda e o disco do motor dela. */
  spin: (side: -1 | 1, rad: number) => void;
  /** Escreve na tela do hub e acende a luz. */
  setHub: (screen: string, light: string | null) => void;
  /** Quanto o braço desceu, em graus. */
  setArm: (deg: number) => void;
}

/** O robô EV3 ou SPIKE montado, peça por peça. O chão fica em y = -groundMm. Frente para -Z. */
export function buildLegoRobot(lego: LegoSection, groundMm: number): LegoRobotVisual {
  const { hub, ports, camera } = lego;
  const { parts, build, frameY, armPivot } = layoutRobot(lego);
  const kit = new LegoKit();
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = -groundMm;
  root.add(body);
  const place = <T extends THREE.Object3D>(object: T, part: PlacedPart): T => {
    object.position.set(...part.at);
    body.add(object);
    return object;
  };

  const [frameColor, crossColor] = FRAME_COLOR[hub];
  /** Viga no lugar; o tamanho vem da distância, em módulos de 8 mm. */
  const beam = (from: number, to: number, along: 'x' | 'y' | 'z', at: [number, number, number], through: 'x' | 'y' | 'z', color = frameColor) => {
    const mesh = kit.beam(Math.max(2, Math.round((to - from) / 8)), along, through, color);
    mesh.position.set(...at);
    mesh.position[along] = (from + to) / 2;
    body.add(mesh);
  };

  const { root: hubMesh, set: setHub } = buildHub(kit, hub);
  const turning: Record<-1 | 1, THREE.Object3D[]> = { [-1]: [], 1: [] };
  /** Onde o cabo sai de cada peça. */
  const outlets = new Map<string, { from: [number, number, number]; out: [number, number, number] }>();
  let arm: THREE.Group | null = null;

  for (const part of parts) {
    const { kind, side = 1, at, size } = part;
    const [x, y, z] = at;
    const outlet = (from: [number, number, number], out: [number, number, number]) => part.device && outlets.set(part.device, { from, out });
    if (kind === 'hub') place(hubMesh, part);
    else if (kind === 'wheel') {
      const spinning = new THREE.Group();
      spinning.add(buildWheel(kit, hub, build.wheelId, build.wheel.diameter, build.wheel.width));
      turning[side].push(place(spinning, part));
      // Eixo de aço ou plástico até o motor
      const axle = kit.disc(spinning, 2, build.wheel.width + 10, 'x', '#2a2e33', [-side * 4, 0, 0], 0.2);
      axle.castShadow = true;
    } else if (kind === 'motor') {
      const { root: motor, output } = buildMotor(kit, hub, build.motorSize);
      motor.scale.x = side;
      place(motor, part);
      if (hub === 'ev3' && build.motorSize === 'medium') outlet([x - (side * size[0]) / 2, y, z], [-side, 0, 0.4]);
      else outlet([x, y, z + size[2] / 2], [0, 0.4, 1]);
      turning[side].push(output);
    } else if (kind === 'caster') {
      place(buildCaster(kit), part);
      if (frameY - size[1] > 6) beam(size[1], frameY + 4, 'y', [0, 0, z], 'x');
    } else if (kind === 'color') {
      place(buildSensor(kit, hub, 'color'), part).rotation.x = -Math.PI / 2;
      // Preso por trás a uma viga que desce da estrutura
      beam(Math.min(y + size[1] / 2 - 20, frameY - 12), frameY + 4, 'y', [x, 0, z + size[2] / 2 + 4], 'z');
      outlet([x, y + size[1] / 2, z], [0, 1, 0.2]);
    } else if (kind === 'distance' || kind === 'touch' || kind === 'gyro') {
      place(buildSensor(kit, hub, kind), part);
      outlet([x, y, z + size[2] / 2], [x === 0 ? 0.6 : Math.sign(x), 0.4, 1]);
      if (kind === 'distance') for (const s of [-1, 1]) beam(frameY - 4, y, 'y', [s * 20, 0, z + size[2] / 2 + 3], 'z');
    } else if (kind === 'tool') {
      const { root: motor } = buildMotor(kit, hub, hub === 'spike' ? 'large' : 'medium');
      // O do SPIKE fica em pé, com o eixo em cima
      if (hub === 'spike') motor.rotation.x = Math.PI / 2;
      place(motor, part);
      outlet(hub === 'spike' ? [x, y - size[1] / 2, z] : [x - size[0] / 2, y, z], hub === 'spike' ? [0.8, 0, -0.3] : [-1, 0, 0.3]);
    } else if (kind === 'arm') {
      arm = new THREE.Group();
      arm.position.set(...armPivot);
      const reach = size[1];
      const holes = Math.round(reach / 8);
      for (const s of [-1, 1]) {
        const rail = kit.beam(holes, 'y', 'x', crossColor);
        rail.position.set(s * 44, reach / 2 - 4, 0);
        arm.add(rail);
      }
      kit.disc(arm, 2.3, 92, 'x', '#2a2e33', [0, 0, 0], 0.2);
      const tray = kit.beam(11, 'x', 'y', crossColor);
      tray.position.set(0, reach - 8, -1);
      const lip = kit.beam(11, 'x', 'z', frameColor);
      lip.position.set(0, reach - 16, 7);
      arm.add(tray, lip);
      body.add(arm);
    }
  }

  // Duas vigas ao longo e as atravessadas que seguram os sensores e a esfera
  const casterZ = parts.find((p) => p.kind === 'caster')!.at[2];
  const front = -(build.colorAheadMm - 18);
  for (const side of [-1, 1]) beam(front - 4, casterZ + 4, 'z', [side * 20, frameY, 0], 'x');
  const eyes = parts.filter((p) => p.kind === 'color').map((p) => Math.abs(p.at[0]));
  const span = Math.max(24, ...eyes.map((x) => x + 8));
  beam(-span, span, 'x', [0, frameY, front], 'z', crossColor);
  beam(-24, 24, 'x', [0, frameY, casterZ], 'y', crossColor);

  // Cabos até as portas certas
  const brick = parts.find((p) => p.kind === 'hub')!;
  for (const port of Object.keys(ports) as LegoPort[]) {
    const outlet = outlets.get(ports[port]!);
    if (!outlet) continue;
    const [hx, hy, hz] = brick.at;
    if (hub === 'spike') {
      const i = 'ABCDEF'.indexOf(port);
      const side = i % 2 === 0 ? -1 : 1;
      kit.cable(body, outlet.from, outlet.out, [hx + side * 28, hy + 2.5, hz + (Math.floor(i / 2) - 1) * 26], [side, 0, 0], CABLE_COLOR.spike);
    } else {
      const sensor = port.startsWith('S');
      const i = sensor ? Number(port[1]) - 1 : 'ABCD'.indexOf(port);
      const end = sensor ? 1 : -1;
      // Do outro lado do bloco, o cabo dá a volta pela lateral
      const [fromX, , fromZ] = outlet.from;
      const s = Math.sign(fromX) || (i < 2 ? -1 : 1);
      const lane = hx + s * (42 + (i % 2) * 5);
      const around = (fromZ - hz) * end < 0 ? [-1, 1].map((k) => [lane, hy - 12, hz + k * end * 44] as const) : [];
      kit.cable(body, outlet.from, outlet.out, [hx - 24 + i * 16, hy - 1, hz + end * 55.6], [0, 0, end], CABLE_COLOR.ev3, around);
    }
  }

  if (camera) {
    const dark = kit.mat('#23272e');
    beam(frameY, Math.max(frameY + 16, camera.heightMm - 6), 'y', [0, 0, -66], 'z', '#2a2e33');
    const head = new THREE.Group();
    head.position.set(0, camera.heightMm, -76);
    head.rotation.x = -(camera.tiltDeg * Math.PI) / 180;
    kit.box(head, [26, 20, 12], '#1f7a5a', [0, 0, 0], 2);
    kit.add(head, can(7, 9, 1).rotateX(Math.PI / 2), dark, [0, 0, -9]);
    kit.add(head, new THREE.CircleGeometry(5, 28).rotateY(Math.PI), kit.mat('#3b82f6', 0.1, 0.4), [0, 0, -13.8]);
    body.add(head);
  }

  body.traverse((o) => {
    if (o instanceof THREE.Mesh && !(o.material instanceof THREE.MeshBasicMaterial)) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  let shown = '\0';
  const show = (screen: string, light: string | null) => {
    if (`${screen}|${light}` === shown) return;
    shown = `${screen}|${light}`;
    setHub(screen, light);
  };
  show('', null);
  const setArm = (deg: number) => {
    if (arm) arm.rotation.x = -(deg * Math.PI) / 180;
  };
  const spin = (side: -1 | 1, rad: number) => turning[side].forEach((o) => (o.rotation.x += rad));
  return { root, spin, setHub: show, setArm };
}
