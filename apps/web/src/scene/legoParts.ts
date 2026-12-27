import * as THREE from 'three';
import type { LegoColor, LegoPiece } from '@lacor/schema';
import type { LegoHub, MotorSize, WheelId } from '../lego/parts.js';
import { can, rbox, tire } from './partShapes.js';

// Peças do EV3 e do SPIKE desenhadas do zero, em mm, nas medidas de lego/parts.ts.
// Cada uma fica centrada na sua caixa. As fotos serviram só de referência; não há logotipos.

type Axis = 'x' | 'y' | 'z';
type Vec = readonly [number, number, number];

const HOLE_R = 2.4;
const DARK = '#15181c';

/** Vira uma forma feita em pé (eixo Y) para outro eixo. */
const turned = <T extends THREE.BufferGeometry>(geometry: T, axis: Axis): T => {
  if (axis === 'x') geometry.rotateZ(Math.PI / 2);
  if (axis === 'z') geometry.rotateX(Math.PI / 2);
  return geometry;
};

/** Monta as peças de um robô dividindo cores e formas entre elas. */
export class LegoKit {
  private readonly materials = new Map<string, THREE.MeshStandardMaterial>();
  private readonly shapes = new Map<string, THREE.BufferGeometry>();

  mat(color: string, roughness = 0.38, metalness = 0): THREE.MeshStandardMaterial {
    const key = `${color}|${roughness}|${metalness}`;
    const known = this.materials.get(key);
    if (known) return known;
    const made = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    this.materials.set(key, made);
    return made;
  }
  private shape<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
    if (!this.shapes.has(key)) this.shapes.set(key, make());
    return this.shapes.get(key) as T;
  }

  add(to: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, at: Vec = [0, 0, 0]): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...at);
    to.add(mesh);
    return mesh;
  }
  box(to: THREE.Object3D, size: Vec, color: string, at: Vec, radius = 1): THREE.Mesh {
    return this.add(to, this.shape(`b${size}|${radius}`, () => rbox(...size, radius)), this.mat(color), at);
  }
  disc(to: THREE.Object3D, radius: number, length: number, axis: Axis, color: string, at: Vec, bevel = 0.4): THREE.Mesh {
    return this.add(to, this.shape(`c${radius}|${length}|${axis}|${bevel}`, () => turned(can(radius, length, bevel, 40), axis)), this.mat(color), at);
  }

  /** Furos de pino na face: fundo escuro e borda mais clara. */
  pins(to: THREE.Object3D, axis: Axis, points: Vec[], ring: string): void {
    const hole = new THREE.InstancedMesh(this.shape(`h${axis}`, () => turned(new THREE.CylinderGeometry(HOLE_R, HOLE_R, 0.5, 22), axis)), this.mat(DARK, 0.7), points.length);
    const rim = new THREE.InstancedMesh(
      this.shape(`r${axis}`, () => {
        const geometry = new THREE.TorusGeometry(HOLE_R + 0.45, 0.42, 8, 24);
        if (axis === 'x') geometry.rotateY(Math.PI / 2);
        if (axis === 'y') geometry.rotateX(Math.PI / 2);
        return geometry;
      }),
      this.mat(ring),
      points.length,
    );
    const at = new THREE.Matrix4();
    points.forEach((p, i) => {
      at.makeTranslation(...p);
      hole.setMatrixAt(i, at);
      rim.setMatrixAt(i, at);
    });
    to.add(hole, rim);
  }

  /** Furo em cruz, para eixo. */
  cross(to: THREE.Object3D, axis: Axis, at: Vec, color = DARK): void {
    for (const flat of [false, true]) {
      const [a, b] = flat ? [4.8, 1.8] : [1.8, 4.8];
      const size: Vec = axis === 'x' ? [0.6, a, b] : axis === 'y' ? [a, 0.6, b] : [a, b, 0.6];
      this.add(to, this.shape(`x${size}`, () => new THREE.BoxGeometry(...size)), this.mat(color, 0.7), at);
    }
  }

  /** Viga com furos que atravessam. along é o comprimento; through, a direção dos furos. */
  beam(holes: number, along: Axis, through: Axis, color: string): THREE.Mesh {
    const geometry = this.shape(`v${holes}${along}${through}`, () => {
      const r = 3.7;
      const half = ((holes - 1) * 8) / 2;
      const outline = new THREE.Shape();
      outline.absarc(half, 0, r, -Math.PI / 2, Math.PI / 2, false);
      outline.absarc(-half, 0, r, Math.PI / 2, (Math.PI * 3) / 2, false);
      for (let i = 0; i < holes; i++) outline.holes.push(new THREE.Path().absarc(i * 8 - half, 0, HOLE_R, 0, Math.PI * 2, true));
      const made = new THREE.ExtrudeGeometry(outline, { depth: 6.8, bevelEnabled: true, bevelThickness: 0.3, bevelSize: 0.3, bevelOffset: -0.3, bevelSegments: 1, curveSegments: 10 });
      made.translate(0, 0, -3.4);
      // Nasce deitada em X, com furos em Z
      const basis = new THREE.Matrix4();
      const unit = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
      basis.makeBasis(unit[along], unit[through].clone().cross(unit[along]), unit[through]);
      return made.applyMatrix4(basis);
    });
    return new THREE.Mesh(geometry, this.mat(color));
  }

  /** Cabo achatado de um ponto ao outro, saindo na direção de cada conector. */
  cable(to: THREE.Object3D, from: Vec, out: Vec, end: Vec, endOut: Vec, color: string, via: Vec[] = []): void {
    const [a, b, c, d] = [from, out, end, endOut].map((v) => new THREE.Vector3(...v));
    const curve =
      via.length > 0
        ? new THREE.CatmullRomCurve3([a, a.clone().addScaledVector(b, 12), ...via.map((v) => new THREE.Vector3(...v)), c.clone().addScaledVector(d, 16), c], false, 'centripetal')
        : new THREE.CubicBezierCurve3(a, a.clone().addScaledVector(b, 26), c.clone().addScaledVector(d, 26), c);
    this.add(to, new THREE.TubeGeometry(curve, via.length > 0 ? 64 : 28, 1.5, 8), this.mat(color, 0.5));
    const plug = this.box(to, [7, 6, 9], color, [end[0] + endOut[0] * 3, end[1], end[2] + endOut[2] * 3], 0.8);
    if (endOut[0] !== 0) plug.rotation.y = Math.PI / 2;
  }
}

const [WHITE, AZURE, YELLOW, SHADOW] = ['#e3e5e3', '#0a93b8', '#f7c80b', '#b4b8bb'];
const [EV3_LIGHT, EV3_WHITE, EV3_GRAY, EV3_DARK, EV3_RED] = ['#a3a9ae', '#dcdedc', '#767d84', '#4b5158', '#d3151b'];

export interface HubVisual {
  root: THREE.Group;
  /** Escreve na tela e acende a luz do botão. */
  set: (screen: string, light: string | null) => void;
}

const DIGITS: Record<string, string> = {
  '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001',
  '5': '111100111001111', '6': '111100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001111',
};

function canvasPlane(w: number, h: number, scale: number) {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [w * scale, h * scale];
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return { g: canvas.getContext('2d')!, texture, geometry: new THREE.PlaneGeometry(w, h) };
}

/** Texto que cabe na largura dada. */
function fitText(g: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, max: number): void {
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `700 ${Math.min(max, Math.floor((width * 1.6) / Math.max(1, text.length)))}px "Inter Variable", system-ui, sans-serif`;
  g.fillText(text, x, y, width);
}

function spikeHub(kit: LegoKit): HubVisual {
  const root = new THREE.Group();
  kit.box(root, [56, 17, 88], YELLOW, [0, -7.5, 0], 2.5);
  kit.box(root, [56, 16.4, 88], WHITE, [0, 7.8, 0], 2.5);
  const edge = [-40, -32, 32, 40];
  for (const side of [-1, 1]) {
    kit.pins(root, 'x', edge.map((z) => [side * 27.95, -8, z] as const), '#d9ac00');
    kit.pins(root, 'z', [-16, -8, 0, 8, 16].map((x) => [x, -8, side * 43.95] as const), '#d9ac00');
    for (const z of [-26, 0, 26]) {
      kit.box(root, [2, 9.5, 16], '#24282d', [side * 27.3, 2.5, z], 0.8);
      kit.box(root, [2, 4.5, 9.5], '#050607', [side * 27.7, 2.5, z], 0.4);
    }
  }
  const { g, texture, geometry } = canvasPlane(52, 84, 8);
  const top = kit.add(root, geometry, new THREE.MeshStandardMaterial({ map: texture, roughness: 0.4 }), [0, 16.05, 0]);
  top.rotation.x = -Math.PI / 2;
  // Botões: esquerda e direita em uma faixa larga, o do meio com o anel de luz
  kit.box(root, [42, 1.6, 12], '#cdd1d2', [0, 16.3, 31], 0.7);
  const lightMat = new THREE.MeshStandardMaterial({ color: '#dfe5ea', roughness: 0.3, userData: { live: true } });
  kit.add(root, new THREE.TorusGeometry(7.4, 1.2, 10, 36).rotateX(Math.PI / 2), lightMat, [0, 16.9, 31]);
  kit.disc(root, 6.4, 2.4, 'y', '#fafbfa', [0, 16.6, 31]);
  kit.disc(root, 3.2, 1.6, 'y', '#cdd1d2', [18.5, 16.3, -35]);
  const set = (screen: string, light: string | null) => {
    g.setTransform(8, 0, 0, 8, 26 * 8, 42 * 8);
    g.fillStyle = WHITE;
    g.fillRect(-26, -42, 52, 84);
    g.fillStyle = '#8b9196';
    for (const [x, z] of [[-20, -26], [20, -26], [-20, 20], [20, 20]]) {
      g.beginPath();
      g.arc(x, z, 2.4, 0, 7);
      g.fill();
    }
    g.lineWidth = 0.7;
    g.strokeStyle = '#8b9196';
    g.strokeRect(-21.5, -38, 6, 6);
    'ACE'.split('').forEach((l, i) => fitText(g, l, -23.6, -26 + i * 26 + 6, 4, 4));
    'BDF'.split('').forEach((l, i) => fitText(g, l, 23.6, -26 + i * 26 + 6, 4, 4));
    const digit = DIGITS[screen];
    if (screen && !digit) {
      g.fillStyle = '#e09a00';
      fitText(g, screen, 0, -8, 34, 17);
    } else {
      for (let i = 0; i < 25; i++) {
        const [col, row] = [i % 5, Math.floor(i / 5)];
        const on = digit !== undefined && col > 0 && col < 4 && digit[row * 3 + col - 1] === '1';
        g.fillStyle = on ? '#ffb300' : '#c2c6c6';
        g.fillRect(-15.2 + col * 6.4, -23.2 + row * 6.4, 4.8, 4.8);
      }
    }
    texture.needsUpdate = true;
    lightMat.color.set(light ?? '#dfe5ea');
    lightMat.emissive.set(light ?? '#000000');
    lightMat.emissiveIntensity = light ? 1.4 : 0;
  };
  return { root, set };
}

function ev3Brick(kit: LegoKit): HubVisual {
  const root = new THREE.Group();
  // Bateria cinza embaixo, corpo claro e tampa branca com a moldura da tela
  kit.box(root, [69, 16, 96], EV3_LIGHT, [0, -17.4, 0], 2);
  kit.box(root, [71, 16, 110], EV3_WHITE, [0, -4, 0], 2);
  kit.box(root, [72, 21, 98], EV3_WHITE, [0, 13, -6.6], 3);
  for (const side of [-1, 1]) {
    kit.pins(root, 'x', [-40, -32, -24, 24, 32, 40].map((z) => [side * 34.45, -17, z] as const), '#a4aab0');
    for (let i = 0; i < 5; i++) kit.box(root, [0.8, 1.4, 16], '#4a5057', [side * 35.6, i * 2.6 - 10.5, 12], 0.2);
  }
  kit.box(root, [71, 6, 47], EV3_GRAY, [0, 22.4, -31], 2);
  kit.box(root, [55, 1.4, 38], '#1a1d20', [0, 24.9, -32], 0.6);
  const lcd = canvasPlane(44, 32, 8);
  const screenMesh = kit.add(root, lcd.geometry, new THREE.MeshStandardMaterial({ map: lcd.texture, roughness: 0.25 }), [0, 25.75, -32]);
  screenMesh.rotation.x = -Math.PI / 2;

  // Frente inclinada, onde ficam as portas 1 a 4
  const wedge = new THREE.Shape([[-36, 23.4], [-55.6, 8], [-55.6, -12], [-36, -12]].map(([x, y]) => new THREE.Vector2(x, y)));
  kit.add(root, new THREE.ExtrudeGeometry(wedge, { depth: 72, bevelEnabled: false }).translate(0, 0, -36).rotateY(Math.PI / 2), kit.mat(EV3_GRAY));
  const label = canvasPlane(30, 11, 10);
  label.g.fillStyle = '#f7f8f7';
  label.g.scale(10, 10);
  fitText(label.g, 'EV3', 15, 6, 30, 11);
  const tag = kit.add(root, label.geometry, new THREE.MeshStandardMaterial({ map: label.texture, transparent: true, roughness: 0.4 }), [-14, 15.95, 46.1]);
  tag.rotation.x = -Math.PI / 2 + Math.atan2(15.4, 19.6);
  for (const [end, names] of [[-1, 'ABCD'], [1, '1234']] as const) {
    for (let i = 0; i < names.length; i++) {
      kit.box(root, [13, 11, 1.6], '#2b2f34', [-24 + i * 16, -1, end * 55], 0.5);
      kit.box(root, [9, 7, 1.6], '#050607', [-24 + i * 16, -1.4, end * 55.4], 0.3);
    }
  }

  // Botões em losango; a luz fica na base deles
  const lightMat = new THREE.MeshStandardMaterial({ color: '#c4c9cd', roughness: 0.4, userData: { live: true } });
  const base = kit.add(root, new THREE.CylinderGeometry(17, 17, 1.4, 8).rotateY(Math.PI / 8), lightMat, [0, 23.9, 13]);
  base.scale.set(1.15, 1, 0.9);
  kit.box(root, [10, 2, 9], '#3b4147', [0, 24.4, 13], 0.9);
  for (const [x, z, w, d] of [[-12.5, 13, 12, 9], [12.5, 13, 12, 9], [0, 4, 14, 6.5], [0, 22, 14, 6.5]]) kit.box(root, [w, 2, d], EV3_GRAY, [x, 24.2, z], 0.9);
  kit.box(root, [13, 2, 6], EV3_GRAY, [-25, 23.4, -2], 0.9);

  const set = (screen: string, light: string | null) => {
    const { g, texture } = lcd;
    g.setTransform(8, 0, 0, 8, 0, 0);
    g.fillStyle = '#a9b59b';
    g.fillRect(0, 0, 44, 32);
    g.fillStyle = '#1d2420';
    fitText(g, screen || 'EV3', 22, 17, 40, 14);
    texture.needsUpdate = true;
    lightMat.color.set(light ?? '#c4c9cd');
    lightMat.emissive.set(light ?? '#000000');
    lightMat.emissiveIntensity = light ? 1.1 : 0;
  };
  return { root, set };
}

export const buildHub = (kit: LegoKit, hub: LegoHub): HubVisual => (hub === 'spike' ? spikeHub(kit) : ev3Brick(kit));

/** Motor com o eixo de saída para +X e a ponta do eixo virada para -Z. output gira com a roda. */
export function buildMotor(kit: LegoKit, hub: LegoHub, size: MotorSize): { root: THREE.Group; output: THREE.Group } {
  const root = new THREE.Group();
  const output = new THREE.Group();
  root.add(output);
  if (hub === 'spike') {
    const large = size === 'large';
    const [w, h, d] = large ? [36, 40, 73] : [37, 24, 79];
    const body = w - 8;
    const x = -4;
    const white = large ? 40 : 30;
    const axleZ = -d / 2 + (large ? 20 : 12);
    kit.box(root, [body, h, white], WHITE, [x, 0, (white - d) / 2], 1.6);
    kit.box(root, [body - 0.8, h - 0.8, d - white + 1], AZURE, [x, 0, (white - 1) / 2], 1.6);
    const rows = large ? [-16, 16] : [-8, 8];
    const face = x + body / 2;
    kit.pins(root, 'x', rows.flatMap((y) => [[face, y, d / 2 - 5], [face, y, d / 2 - 13]] as Vec[]), '#087a99');
    if (large) kit.pins(root, 'x', rows.map((y) => [face, y, -d / 2 + 4.5] as const), SHADOW);
    for (const side of [-1, 1]) {
      kit.pins(root, 'y', [-d / 2 + 5, -d / 2 + 21].map((z) => [x + 6, (side * h) / 2, z] as const), SHADOW);
      kit.pins(root, 'y', [d / 2 - 5, d / 2 - 21].map((z) => [x + 6, side * (h / 2 - 0.4), z] as const), '#087a99');
    }
    kit.pins(root, 'z', rows.map((y) => [x, y, -d / 2] as const), SHADOW);
    // Disco de saída: quatro furos, a cruz no meio e a marca do zero
    output.position.set(face + 3.8, 0, axleZ);
    kit.disc(output, 11.8, 7.6, 'x', AZURE, [0, 0, 0], 0.7);
    kit.pins(output, 'x', [[4, 8, 0], [4, -8, 0], [4, 0, 8], [4, 0, -8]], '#087a99');
    kit.cross(output, 'x', [3.9, 0, 0]);
    kit.disc(output, 1.1, 0.4, 'x', DARK, [3.9, 7.4, 7.4], 0.1);
    return { root, output };
  }
  if (size === 'medium') {
    // Corpo comprido em X: o eixo sai pela ponta
    kit.box(root, [27, 23.5, 24], EV3_GRAY, [22.4, 4, 0], 2);
    kit.box(root, [22, 21, 23], EV3_LIGHT, [-1, 4.4, 0], 1.6);
    kit.box(root, [26, 19, 21], EV3_WHITE, [-23, 4.6, 0], 1.6);
    for (const side of [-1, 1]) for (let i = 0; i < 5; i++) kit.box(root, [17, 1.3, 0.8], EV3_GRAY, [-1, i * 3.2 - 2, side * 11.5], 0.2);
    kit.pins(root, 'x', [[36, 12, 0], [36, -4, 0], [36, 4, 8], [36, 4, -8]], EV3_LIGHT);
    const under = kit.beam(3, 'x', 'z', EV3_DARK);
    under.position.set(14, -11.7, 0);
    root.add(under);
    output.position.set(35.6, 4, 0);
    kit.disc(output, 4, 1.4, 'x', EV3_RED, [0, 0, 0], 0.2);
    kit.cross(output, 'x', [0.7, 0, 0]);
    // Na caixa, o eixo fica no meio; o encaixe de baixo é que sobra
    root.children.forEach((o) => (o.position.y -= 4));
    return { root, output };
  }
  const axle: Vec = [0, -9.4, -38.4];
  // Bloco do motor atrás, com a tampa branca, e o braço fino até a cabeça vermelha
  kit.box(root, [36, 34, 50], EV3_LIGHT, [0, 2, 29.4], 3);
  kit.box(root, [38, 14, 46], EV3_WHITE, [0, 15.4, 30], 4);
  for (const side of [-1, 1]) {
    kit.box(root, [2, 26, 34], EV3_LIGHT, [side * 18.8, 2, 32], 0.9);
    for (let i = 0; i < 6; i++) kit.box(root, [1, 1.2, 26], EV3_GRAY, [side * 19.7, -6 + i * 3.4, 32], 0.2);
  }
  kit.box(root, [22, 26, 32], EV3_LIGHT, [0, -5, -4], 3);
  kit.box(root, [22, 20, 26], EV3_LIGHT, [0, -8.4, -24], 3);
  kit.box(root, [23, 8, 24], EV3_GRAY, [0, -9, -14], 2);
  for (const [y, z] of [[25.6, 34], [6.4, -14], [-25.6, 34]]) {
    const mount = kit.beam(3, 'z', 'x', EV3_DARK);
    mount.position.set(0, y, z);
    root.add(mount);
  }
  kit.disc(root, 17, 9.6, 'x', EV3_LIGHT, [-5.4, axle[1], axle[2]], 0.8);
  kit.disc(root, 17, 9.6, 'x', EV3_GRAY, [5.4, axle[1], axle[2]], 0.8);
  output.position.set(...axle);
  for (const side of [-1, 1]) {
    kit.disc(output, 13.6, 9.4, 'x', EV3_RED, [side * 15.2, 0, 0], 0.7);
    kit.pins(output, 'x', [[8, 0], [-8, 0], [0, 8], [0, -8]].map(([y, z]) => [side * 19.9, y, z] as const), '#a50f14');
    kit.cross(output, 'x', [side * 19.8, 0, 0]);
  }
  return { root, output };
}

/** Roda com o eixo em X. */
export function buildWheel(kit: LegoKit, hub: LegoHub, id: WheelId, diameter: number, width: number, color?: LegoColor): THREE.Group {
  const paint = color && LEGO_HEX[color];
  const wheel = new THREE.Group();
  const [r, w] = [diameter / 2, width / 2];
  if (hub === 'spike') {
    // Borracha azul-clara arredondada sobre um disco preto com vigas em cruz
    const rim = r - 5;
    const profile = [[rim, -w + 1], [r - 2.4, -w], [r - 0.7, -w * 0.62], [r, 0], [r - 0.7, w * 0.62], [r - 2.4, w], [rim, w - 1], [rim, -w + 1]];
    kit.add(wheel, turned(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 56), 'x'), kit.mat(paint ?? '#5fd0ee', 0.6));
    const band = [[rim - 2, -w + 1.4], [rim, -w + 1], [rim, w - 1], [rim - 2, w - 1.4], [rim - 2, -w + 1.4]];
    kit.add(wheel, turned(new THREE.LatheGeometry(band.map(([x, y]) => new THREE.Vector2(x, y)), 56), 'x'), kit.mat('#1d2024', 0.45));
    kit.disc(wheel, 7.6, 8, 'x', '#1d2024', [0, 0, 0]);
    const reach = Math.floor((rim - 5) / 8);
    for (const along of ['y', 'z'] as const) {
      for (const side of [-1, 1]) {
        const arm = kit.beam(reach, along, 'x', '#25292e');
        arm.position[along] = side * (((reach - 1) * 8) / 2 + 8);
        wheel.add(arm);
        kit.box(wheel, along === 'y' ? [3, rim - 1, 6] : [3, 6, rim - 1], '#1d2024', along === 'y' ? [0, (side * rim) / 2, 0] : [0, 0, (side * rim) / 2], 0.6);
      }
    }
    // Na roda grande, quatro encaixes entre as vigas
    if (id === 'w88') {
      for (let i = 0; i < 4; i++) {
        const angle = ((i + 0.5) * Math.PI) / 2;
        const lug = kit.beam(3, 'z', 'x', '#25292e');
        lug.position.set(0, Math.cos(angle) * 32, Math.sin(angle) * 32);
        lug.rotation.x = -angle;
        wheel.add(lug);
      }
    }
    for (const side of [-1, 1]) kit.cross(wheel, 'x', [side * 4, 0, 0], '#5b626a');
  } else {
    // Pneu preto sulcado e aro cinza fundo com seis furos em volta do eixo
    const rim = id === 'w43' ? 15 : id === 'w69' ? 21.6 : 21.6;
    kit.add(wheel, tire(r, width, rim).rotateY(Math.PI / 2), kit.mat('#1b1d20', 0.85));
    const barrel = [[rim - 1.6, -w + 1], [rim + 0.2, -w + 0.4], [rim + 0.2, w - 0.4], [rim - 1.6, w - 1], [rim - 3, 0], [rim - 1.6, -w + 1]];
    kit.add(wheel, turned(new THREE.LatheGeometry(barrel.map(([x, y]) => new THREE.Vector2(x, y)), 48), 'x'), kit.mat(paint ?? '#aeb4b9', 0.4, 0.15));
    kit.disc(wheel, rim - 2, 6, 'x', paint ?? '#9da4aa', [0, 0, 0]);
    for (const side of [-1, 1]) {
      const spots = Array.from({ length: 6 }, (_, i) => [side * 3.1, Math.cos((i * Math.PI) / 3) * 8, Math.sin((i * Math.PI) / 3) * 8] as const);
      kit.pins(wheel, 'x', spots, '#c3c8cc');
      kit.cross(wheel, 'x', [side * 3.1, 0, 0]);
      for (let i = 0; i < 6; i++) {
        const angle = ((i + 0.5) * Math.PI) / 3;
        const rib = kit.box(wheel, [w - 4, 1.4, rim - 13.4 > 2 ? rim - 13.4 : 2], paint ?? '#aeb4b9', [side * (w / 2 - 1), Math.cos(angle) * (rim - 3.4), Math.sin(angle) * (rim - 3.4)], 0.3);
        rib.rotation.x = Math.PI / 2 - angle + Math.PI / 2;
      }
    }
  }
  return wheel;
}

/** Esfera de aço de 18 mm no suporte. */
/** Peça da montagem livre, deitada e apontada para a frente. */
export function buildPiece(kit: LegoKit, piece: LegoPiece, color: string): THREE.Group {
  const root = new THREE.Group();
  const holes = /^beam(\d+)$/.exec(piece);
  if (holes) root.add(kit.beam(Number(holes[1]), 'z', 'y', color));
  else if (piece === 'caster') root.add(buildCaster(kit));
  else if (piece.startsWith('axle')) {
    const length = Number(piece.slice(4)) * 8;
    kit.box(root, [4.8, 1.8, length], '#2a2e33', [0, 0, 0], 0.3);
    kit.box(root, [1.8, 4.8, length], '#2a2e33', [0, 0, 0], 0.3);
  } else if (piece === 'panel' || piece === 'panel7') {
    const [across, along] = piece === 'panel' ? [5, 11] : [3, 7];
    kit.box(root, [across * 8 - 0.6, 3.2, along * 8 - 0.6], color, [0, 2.2, 0], 1);
    // Bordas com furos, por onde ela é presa
    for (const s of [-1, 1]) {
      const rail = kit.beam(across, 'x', 'y', color);
      rail.position.z = s * (along - 1) * 4;
      root.add(rail);
    }
  } else if (piece === 'frame7' || piece === 'frame11') {
    const along = piece === 'frame7' ? 7 : 11;
    for (const s of [-1, 1]) {
      const side = kit.beam(along, 'z', 'x', color);
      side.position.x = s * 16;
      const end = kit.beam(3, 'x', 'y', color);
      end.position.z = s * (along - 1) * 4;
      root.add(side, end);
    }
  } else if (piece === 'beamL' || piece === 'beamT') {
    const long = kit.beam(piece === 'beamL' ? 5 : 3, 'z', 'y', color);
    long.position.x = piece === 'beamL' ? -8 : 0;
    const short = kit.beam(3, 'x', 'y', color);
    short.position.z = piece === 'beamL' ? 16 : 8;
    root.add(long, short);
  } else if (piece === 'gear24' || piece === 'gear40') {
    const teeth = piece === 'gear24' ? 24 : 40;
    const r = teeth / 2;
    kit.disc(root, r - 1, 6, 'x', '#6b7178', [0, 0, 0], 0.4);
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      const tooth = kit.box(root, [6, 2, 1.7], '#6b7178', [0, Math.cos(a) * r, Math.sin(a) * r], 0.3);
      tooth.rotation.x = a;
    }
    kit.disc(root, 4, 8, 'x', '#6b7178', [0, 0, 0], 0.4);
    const holes = teeth === 24 ? 4 : 8;
    kit.pins(root, 'x', Array.from({ length: holes }, (_, i) => [3, Math.cos((i / holes) * Math.PI * 2) * r * 0.62, Math.sin((i / holes) * Math.PI * 2) * r * 0.62] as [number, number, number]), DARK);
  } else if (piece === 'pulley') {
    kit.disc(root, 12, 7, 'x', '#1d2024', [0, 0, 0], 0.9);
    kit.disc(root, 7.5, 8, 'x', '#c9ced2', [0, 0, 0], 0.4);
    kit.pins(root, 'x', [[4, 0, 0]], DARK);
  } else {
    const tall = piece === 'weight100' ? 24 : 12;
    kit.disc(root, 12, tall, 'y', '#aeb4ba', [0, 0, 0], 0.8);
    kit.pins(root, 'y', [[0, tall / 2, 0]], '#7d848b');
  }
  return root;
}

export function buildCaster(kit: LegoKit): THREE.Group {
  const caster = new THREE.Group();
  kit.add(caster, new THREE.SphereGeometry(9, 32, 20), kit.mat('#cfd4d9', 0.16, 0.9), [0, -4, 0]);
  const cup = [[7, 12.4], [11.6, 12.4], [11.8, -1], [10.4, -3], [9.4, -3], [9.6, 4], [7, 12.4]];
  kit.add(caster, new THREE.LatheGeometry(cup.map(([x, y]) => new THREE.Vector2(x, y)), 40), kit.mat(EV3_DARK));
  kit.disc(caster, 11, 2, 'y', EV3_DARK, [0, 12, 0]);
  return caster;
}

type Sensor = 'color' | 'distance' | 'touch' | 'gyro';
/** Sensor com o olho para -Z. */
export function buildSensor(kit: LegoKit, hub: LegoHub, kind: Sensor): THREE.Group {
  const root = new THREE.Group();
  const glass = kit.mat('#0c1118', 0.08, 0.3);
  if (hub === 'spike') {
    const [w, h, d] = kind === 'color' ? [23.8, 23.8, 35.3] : kind === 'distance' ? [55.1, 24, 33] : [25, 24, 45];
    const front = -d / 2;
    // Atrás, corpo preto com furos; na frente, capa branca
    const cover = kind === 'touch' ? 24 : 12;
    const start = kind === 'touch' ? 8 : 0;
    kit.box(root, [w, h, cover], WHITE, [0, 0, front + start + cover / 2], 2.6);
    kit.box(root, [w - 1, h - 1, d - cover - start], '#22262b', [0, 0, front + start + cover + (d - cover - start) / 2 - 0.3], 1);
    for (const side of [-1, 1]) kit.pins(root, 'x', [-8, 0, 8].flatMap((y) => [[side * (w / 2 - 0.5), y, d / 2 - 5]] as Vec[]), '#3a4047');
    if (kind === 'color') {
      kit.box(root, [16.5, 16.5, 1.4], '#17191c', [0, 0, front - 0.1], 0.6);
      kit.add(root, new THREE.TorusGeometry(5.4, 1.1, 10, 32), kit.mat('#3b4147', 0.3), [0, 0, front - 0.8]);
      const eye = kit.add(root, new THREE.SphereGeometry(4.6, 24, 12), glass, [0, 0, front - 0.4]);
      eye.scale.z = 0.35;
      const lit = new THREE.MeshBasicMaterial({ color: '#fff6dc' });
      for (let i = 0; i < 3; i++) kit.add(root, new THREE.SphereGeometry(0.9, 10, 8), lit, [Math.cos((i * Math.PI * 2) / 3) * 5.4, Math.sin((i * Math.PI * 2) / 3) * 5.4, front - 1.4]);
    } else if (kind === 'distance') {
      kit.box(root, [22, 8.5, 1.4], '#17191c', [0, 1.6, front - 0.1], 0.6);
      for (const x of [-15, 15]) {
        kit.disc(root, 9.4, 1.6, 'z', '#17191c', [x, 0, front], 0.4);
        kit.add(root, new THREE.TorusGeometry(7.6, 0.8, 10, 36), kit.mat('#e9eef2', 0.25), [x, 0, front - 0.9]);
        kit.disc(root, 6.2, 1.2, 'z', '#4a5058', [x, 0, front - 0.6], 0.3);
      }
    } else {
      kit.pins(root, 'z', [[-8, 8], [8, 8], [-8, -8], [8, -8]].map(([x, y]) => [x, y, front + start] as const), SHADOW);
      for (const x of [-4.6, 4.6]) kit.box(root, [0.7, h - 1, 0.7], SHADOW, [x, 0, front + start - 0.1], 0.2);
      kit.disc(root, 5, start, 'z', '#17191c', [0, 0, front + start / 2], 0.6);
      kit.box(root, [19, 6, 4.5], '#17191c', [0, 0, front + start - 2.4], 1.6);
      kit.cross(root, 'z', [0, 0, front], '#4a5058');
    }
    return root;
  }

  const [w, h, d] = kind === 'distance' ? [58.4, 32, 47.6] : kind === 'touch' ? [24, 31.2, 43.6] : [24, 31, 39.6];
  const front = -d / 2;
  const y = 4;
  const tall = h - 8;
  // Encaixe de três furos embaixo, atrás do corpo
  const mount = kit.beam(3, 'x', 'z', EV3_DARK);
  mount.position.set(0, -h / 2 + 3.8, d / 2 - 12);
  root.add(mount);
  if (kind === 'distance') {
    kit.box(root, [40, tall - 2, d - 17], EV3_WHITE, [0, y, 8], 3);
    kit.box(root, [30, tall - 7, 15], '#101215', [0, y, front + 8.4], 2);
    for (const x of [-17.2, 17.2]) {
      kit.disc(root, 12, 16, 'z', '#101215', [x, y, front + 8], 1);
      for (const [r, color] of [[8.6, EV3_RED], [5.6, '#e8353b']] as const) kit.add(root, new THREE.TorusGeometry(r, 1.1, 10, 36), kit.mat(color, 0.3), [x, y, front + 0.1]);
      kit.disc(root, 4, 0.8, 'z', '#6b7178', [x, y, front + 0.2], 0.2);
    }
    return root;
  }
  const start = kind === 'touch' ? 4 : 0;
  kit.box(root, [w, tall, d - start - 12], EV3_LIGHT, [0, y, front + start + (d - start - 12) / 2], 2.6);
  kit.box(root, [w - 1.6, tall - 1.6, 13], EV3_WHITE, [0, y, d / 2 - 6.6], 1.6);
  for (const side of [-1, 1]) kit.box(root, [1, tall - 7, 19], EV3_GRAY, [(side * w) / 2, y, front + start + 14], 0.3);
  if (kind === 'color') {
    // Janela em forma de 8 com contorno vermelho
    for (const [r, dz, color] of [[7, 0, EV3_RED], [6, 0.4, '#17191c']] as const) {
      kit.disc(root, r, 1, 'z', color, [0, y + 2.6, front - dz], 0.2);
      kit.disc(root, r - 1.6, 1, 'z', color, [0, y - 5, front - dz], 0.2);
    }
    for (const [r, at] of [[3.6, y + 3], [2.6, y - 5]] as const) {
      const eye = kit.add(root, new THREE.SphereGeometry(r, 20, 12), glass, [0, at, front - 0.7]);
      eye.scale.z = 0.4;
    }
  } else if (kind === 'touch') {
    kit.disc(root, 5, start + 1, 'z', EV3_RED, [0, y, front + start / 2], 0.6);
    for (const [bw, bh] of [[15, 5.4], [5.4, 15]]) kit.box(root, [bw, bh, start], EV3_RED, [0, y, front + start / 2 + 0.2], 0.8);
    kit.cross(root, 'z', [0, y, front - 0.4]);
  } else {
    kit.box(root, [w + 0.2, 0.6, d - 13], EV3_GRAY, [0, y, front + (d - 12) / 2], 0.1);
    // Setas do sentido do giro
    kit.add(root, new THREE.TorusGeometry(5.6, 0.7, 8, 28, Math.PI * 1.5).rotateX(-Math.PI / 2), kit.mat(EV3_RED), [0, y + tall / 2 + 0.1, front + 14]);
  }
  return root;
}

/** Cores que a pessoa pode escolher para vigas e rodas. */
export const LEGO_HEX: Record<LegoColor, string> = {
  azure: AZURE, yellow: YELLOW, red: EV3_RED, orange: '#f0791a', green: '#1f9d4d',
  blue: '#1d5fd0', purple: '#7a4fc4', white: WHITE, gray: EV3_GRAY, black: '#25292e',
};
export const FRAME_COLOR: Record<LegoHub, [LegoColor, LegoColor]> = { spike: ['azure', 'yellow'], ev3: ['gray', 'red'] };
export const CABLE_COLOR: Record<LegoHub, string> = { spike: '#eef0ef', ev3: '#202327' };
