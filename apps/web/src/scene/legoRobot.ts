import * as THREE from 'three';
import { mergeStatic } from './mergeStatic.js';
import type { LegoPort, LegoSection } from '@lacor/schema';
import { CLAW, cameraSpec, clawGapMm, layoutRobot, type PlacedPart } from '../lego/parts.js';
import { CABLE_COLOR, FRAME_COLOR, LEGO_HEX, LegoKit, buildCaster, buildHub, buildMotor, buildPiece, buildSensor, buildWheel, drawShape } from './legoParts.js';
import { pickId } from '../lego/freeBuild.js';
import { can } from './partShapes.js';

export interface LegoRobotVisual {
  root: THREE.Group;
  /** Onde as peças estão presas: chão em y = 0, frente para -Z. */
  body: THREE.Group;
  /** Peças que a equipe pode escolher na montagem livre. */
  pickable: Map<string, THREE.Object3D>;
  /** Tudo que se monta: as peças (part:i), as vigas (beam:i), a câmera e os cabos (cable1:A), para o manual. */
  items: Map<string, THREE.Object3D[]>;
  /** Gira a roda e o disco do motor dela. */
  spin: (side: -1 | 1, rad: number) => void;
  /** Escreve na tela do hub e acende a luz. */
  setHub: (screen: string, light: string | null, second?: boolean) => void;
  /** Quanto o braço desceu, em graus. */
  setArm: (deg: number) => void;
  /** Quanto a garra fechou, em graus. */
  setClaw: (deg: number) => void;
}

/** O robô EV3 ou SPIKE montado, peça por peça. Com apart, cada item continua separado para entrar na sua vez. O chão fica em y = -groundMm. Frente para -Z. */
export function buildLegoRobot(lego: LegoSection, groundMm: number, apart = false): LegoRobotVisual {
  const { hub, camera } = lego;
  const { parts, beams, build, armPivot, armFixed, armLimitDeg, clawArmMm, cameraAheadMm } = layoutRobot(lego);
  const kit = new LegoKit();
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = -groundMm;
  root.add(body);
  const pickable = new Map<string, THREE.Object3D>();
  const items: LegoRobotVisual['items'] = new Map();
  /** Guarda com este nome o que make acrescentar ao robô. */
  const item = (id: string, make: () => void) => {
    const before = [body.children.length, arm.children.length];
    make();
    items.set(id, [...body.children.slice(before[0]), ...arm.children.slice(before[1])]);
  };
  const arm = new THREE.Group();
  const place = <T extends THREE.Object3D>(object: T, part: PlacedPart): T => {
    object.position.set(...part.at);
    body.add(object);
    const id = part.extra === undefined ? part.slot : pickId(part.extra);
    if (id) {
      object.userData.pickId = id;
      pickable.set(id, object);
    }
    return object;
  };

  const [frame, accent] = FRAME_COLOR[hub];
  const frameColor = LEGO_HEX[lego.build?.frameColor ?? frame];
  const crossColor = LEGO_HEX[lego.build?.accentColor ?? accent];
  const TONE = { frame: frameColor, accent: crossColor, dark: '#2a2e33' };
  beams.forEach(({ holes, along, through, at, tone }, i) => {
    const mesh = kit.beam(holes, along, through, TONE[tone]);
    mesh.position.set(...at);
    body.add(mesh);
    items.set(`beam:${i}`, [mesh]);
  });

  const hubs = [buildHub(kit, hub), ...(lego.second ? [buildHub(kit, hub)] : [])];
  const turning: Record<-1 | 1, THREE.Object3D[]> = { [-1]: [], 1: [] };
  /** Onde o cabo sai de cada peça. */
  const outlets = new Map<string, { from: [number, number, number]; out: [number, number, number] }>();
  const fingers: THREE.Object3D[] = [];
  arm.position.set(...armPivot);
  body.add(arm);

  parts.forEach((part, index) => item(`part:${index}`, () => {
    const { kind, side = 1, at, size } = part;
    const [x, y, z] = at;
    const outlet = (from: [number, number, number], out: [number, number, number]) => part.device && outlets.set(part.device, { from, out });
    if (kind === 'hub') place(hubs[part.slot === 'hub2' ? 1 : 0].root, part);
    else if (part.blocks) {
      place(drawShape(kit, { kind: 'blocks', blocks: part.blocks }, [...size], frameColor), part);
      outlet([x + size[0] / 2, y, z], [1, 0.4, 0]);
    }
    else if (part.extra !== undefined) {
      const { piece, turn = [0, 0, 0], color } = lego.build!.extras![part.extra];
      place(buildPiece(kit, piece, color ? LEGO_HEX[color] : frameColor), part).rotation.set(...(turn.map((q) => (q * Math.PI) / 2) as [number, number, number]));
    }
    else if (kind === 'wheel') {
      const spinning = new THREE.Group();
      spinning.add(buildWheel(kit, hub, build.wheelId, build.wheel.diameter, build.wheel.width, lego.build?.wheelColor));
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
    } else if (kind === 'color') {
      place(buildSensor(kit, hub, 'color'), part).rotation.x = -Math.PI / 2;
      outlet([x, y + size[1] / 2, z], [0, 1, 0.2]);
    } else if (kind === 'distance' || kind === 'touch' || kind === 'gyro') {
      place(buildSensor(kit, hub, kind), part);
      outlet([x, y, z + size[2] / 2], [x === 0 ? 0.6 : Math.sign(x), 0.4, 1]);
    } else if (kind === 'tool') {
      const { root: motor } = buildMotor(kit, hub, hub === 'spike' ? 'large' : 'medium');
      // O do SPIKE fica em pé, com o eixo em cima
      if (hub === 'spike') motor.rotation.x = Math.PI / 2;
      place(motor, part);
      outlet(hub === 'spike' ? [x, y - size[1] / 2, z] : [x - size[0] / 2, y, z], hub === 'spike' ? [0.8, 0, -0.3] : [-1, 0, 0.3]);
    } else if (kind === 'arm') {
      const reach = Math.round(part.spec.size[2] / 8) * 8;
      for (const s of [-1, 1]) {
        const rail = kit.beam(reach / 8, 'y', 'x', crossColor);
        rail.position.set(s * 44, reach / 2 - 4, 0);
        arm.add(rail);
      }
      kit.disc(arm, 2.3, 92, 'x', '#2a2e33', [0, 0, 0], 0.2);
      if (clawArmMm === null) {
        const tray = kit.beam(11, 'x', 'y', crossColor);
        tray.position.set(0, reach - 8, -1);
        const lip = kit.beam(11, 'x', 'z', frameColor);
        lip.position.set(0, reach - 16, 7);
        arm.add(tray, lip);
      }
    } else if (kind === 'claw_motor' && clawArmMm !== null) {
      // Atravessado entre as vigas do braço, com o eixo para o lado
      const { root: motor } = buildMotor(kit, hub, 'medium');
      const turned = new THREE.Group();
      turned.add(motor);
      if (hub === 'spike') motor.rotation.y = Math.PI / 2;
      turned.rotation.x = Math.PI / 2;
      turned.position.y = clawArmMm - CLAW.reachMm;
      arm.add(turned);
    } else if (kind === 'claw' && clawArmMm !== null) {
      for (const z of [-8, 8]) {
        const guide = kit.beam(13, 'x', 'z', frameColor);
        guide.position.set(0, clawArmMm - 28, z);
        arm.add(guide);
      }
      for (const s of [-1, 1]) {
        const finger = new THREE.Group();
        const bar = kit.beam(6, 'y', 'x', crossColor);
        bar.position.set(s * 4, clawArmMm - 10, 0);
        finger.add(bar);
        // Borracha por dentro, para a esfera não escorregar
        kit.box(finger, [1.6, 26, 9], '#1b1d20', [-s * 0.4, clawArmMm, 0], 0.6);
        finger.userData.side = s;
        fingers.push(finger);
        arm.add(finger);
      }
    }
  }));

  // Cabos até as portas certas
  for (const [slot, ports] of [['hub', lego.ports], ['hub2', lego.second?.ports ?? {}]] as const) for (const port of Object.keys(ports) as LegoPort[]) item(`cable${slot === 'hub' ? 1 : 2}:${port}`, () => {
    const brick = parts.find((p) => p.slot === slot)!;
    const outlet = outlets.get(ports[port]!);
    if (!outlet) return;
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
  });

  if (camera) item(`part:${parts.findIndex((p) => p.kind === 'camera')}`, () => {
    const dark = kit.mat('#23272e');
    const mount = new THREE.Group();
    const head = new THREE.Group();
    mount.position.set(0, camera.heightMm, -cameraAheadMm);
    mount.userData.pickId = 'camera';
    pickable.set('camera', mount);
    mount.add(head);
    head.rotation.x = -(camera.tiltDeg * Math.PI) / 180;
    if (camera.model && camera.model !== 'openmv') {
      const [w, h, d] = cameraSpec(camera).size;
      const pi = camera.model === 'pizero';
      kit.box(head, [w, h, 1.6], camera.model === 'huskylens' ? '#20242a' : pi ? '#1e6b3c' : '#16181c', [0, 0, 0], 0.4);
      kit.box(head, [9, 9, 5], '#23272e', [0, h / 4, -3], 0.6);
      kit.add(head, can(4, 4, 0.5).rotateX(Math.PI / 2), dark, [0, h / 4, -7]);
      kit.add(head, new THREE.CircleGeometry(2.8, 24).rotateY(Math.PI), kit.mat('#3b82f6', 0.1, 0.4), [0, h / 4, -9.1]);
      // Atrás: a tela da HuskyLens, os pinos do Raspberry ou o módulo do ESP32
      if (camera.model === 'huskylens') kit.box(head, [w - 8, h - 10, 2], '#0b2b45', [0, 0, d / 2 - 5], 0.4);
      else kit.box(head, pi ? [51, 5, 8] : [18, 20, 3], pi ? '#0c0e11' : '#b9bfc6', [0, pi ? h / 2 - 3.5 : -4, pi ? 4.6 : 2.3], 0.4);
      body.add(mount);
    } else {
    // Placa em pé, lente rosqueada na frente e conectores atrás
    kit.box(head, [36, 45, 1.6], '#16181c', [0, 0, 0], 0.4);
    kit.box(head, [16, 16, 5], '#23272e', [0, 4, -3], 0.8);
    kit.add(head, can(7, 12, 1).rotateX(Math.PI / 2), dark, [0, 4, -11]);
    kit.add(head, new THREE.CircleGeometry(5, 28).rotateY(Math.PI), kit.mat('#3b82f6', 0.1, 0.4), [0, 4, -17.2]);
    kit.box(head, [12, 7, 6], '#b8bec5', [0, -19, 3.5], 0.6);
    for (const s of [-1, 1]) kit.box(head, [2.5, 30, 8.5], '#0c0e11', [s * 15.5, 1, 5], 0.3);
    body.add(mount);
    }
  });

  body.traverse((o) => {
    if (o instanceof THREE.Mesh && !(o.material instanceof THREE.MeshBasicMaterial)) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  const shown = ['\0', '\0'];
  const show = (screen: string, light: string | null, second = false) => {
    const i = second ? 1 : 0;
    if (!hubs[i] || `${screen}|${light}` === shown[i]) return;
    shown[i] = `${screen}|${light}`;
    hubs[i].set(screen, light);
  };
  show('', null);
  show('', null, true);
  const setArm = (deg: number) => {
    arm.rotation.x = -((armFixed ? armLimitDeg : deg) * Math.PI) / 180;
  };
  const setClaw = (deg: number) => fingers.forEach((f) => (f.position.x = (f.userData.side * clawGapMm(deg)) / 2));
  setArm(0);
  setClaw(0);
  const spin = (side: -1 | 1, rad: number) => turning[side].forEach((o) => (o.rotation.x += rad));
  // Cada peça que se pega, gira ou abre continua sendo um grupo próprio
  mergeStatic(root, [arm, ...fingers, ...turning[-1], ...turning[1], ...pickable.values(), ...(apart ? [...items.values()].flat() : [])]);
  return { root, body, pickable, items, spin, setHub: show, setArm, setClaw };
}
