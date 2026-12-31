import * as THREE from 'three';
import { ball, box, DARK, live, mat, mesh, tube, WOOD, type V3 } from './houseKit.js';
import type { House } from './houseScene.js';
import { buildFarmYard } from './farmYard.js';
import { buildStage, tree } from './stageKit.js';

const RED = '#a63b32';
const TRIM = '#efe9dc';

function cow(patch: string): THREE.Group {
  const g = new THREE.Group();
  const white = mat('#f1ede4');
  g.add(box([0.95, 0.46, 0.42], [0, 0.72, 0], white, 0.14), box([0.34, 0.3, 0.3], [0.6, 0.86, 0], white, 0.09), box([0.14, 0.16, 0.24], [0.8, 0.8, 0], mat('#d9a08f'), 0.05));
  for (const x of [-0.34, 0.34]) for (const z of [-0.13, 0.13]) g.add(tube(0.05, 0.52, [x, 0.27, z], white));
  g.add(box([0.36, 0.3, 0.44], [-0.18, 0.78, 0], mat(patch), 0.1), box([0.16, 0.2, 0.31], [0.55, 0.94, 0], mat(patch), 0.06));
  for (const z of [-0.2, 0.2]) g.add(box([0.05, 0.08, 0.14], [0.52, 1.0, z], mat(patch), 0.02));
  return g;
}

function hen(color: string): THREE.Group {
  const g = new THREE.Group();
  const body = ball(0.13, [0, 0.17, 0], mat(color));
  body.scale.set(1.25, 1, 0.9);
  g.add(body, ball(0.07, [0.14, 0.31, 0], mat(color)), box([0.05, 0.05, 0.02], [0.14, 0.39, 0], mat('#d0392f'), 0.01));
  const beak = mesh(new THREE.ConeGeometry(0.02, 0.06, 6), mat('#e8a33a'), [0.23, 0.31, 0]);
  beak.rotation.z = -Math.PI / 2;
  g.add(beak, box([0.03, 0.09, 0.03], [0, 0.04, 0.04], mat('#e8a33a')), box([0.03, 0.09, 0.03], [0, 0.04, -0.04], mat('#e8a33a')));
  return g;
}

const roof = (x: number, z: number): number => {
  if (z > -0.4) return 0;
  if (x < -3.2) return 3;
  if (x > 3.3 && x < 6.3 && z < -0.6) return 1.9;
  if (x > -0.2 && x < 1.75 && z < -0.65) return 1.9;
  return 0;
};

export const buildFarm = (): House =>
  buildStage((stage) => {
    const { root, add, each, led, siren, drops, puffs, person } = stage;
    root.add(box([14.3, 0.12, 6.4], [0.15, -0.07, -0.1], mat('#7fa650', 0.95), 0.06));
    root.add(box([5.6, 0.03, 0.9], [-0.6, 0, -0.1], mat('#c2a476')));

    // Celeiro
    root.add(box([2.9, 1.9, 1.9], [-5.1, 0.95, -1.75], mat(RED), 0.02));
    const gable = new THREE.Shape([new THREE.Vector2(-1.45, 0), new THREE.Vector2(1.45, 0), new THREE.Vector2(0.95, 0.72), new THREE.Vector2(0, 1.08), new THREE.Vector2(-0.95, 0.72)]);
    root.add(mesh(new THREE.ExtrudeGeometry(gable, { depth: 1.9, bevelEnabled: false }), mat(RED), [-5.1, 1.9, -2.7]));
    for (const side of [-1, 1]) {
      for (const [x, y, w, tilt] of [[1.24, 2.27, 0.94, 0.96], [0.48, 2.83, 1.08, 0.36]] as const) {
        const panel = box([w, 0.07, 2.15], [-5.1 + side * x, y, -1.75], mat('#5d6670', 0.5, 0.3), 0.02);
        panel.rotation.z = -side * tilt;
        root.add(panel);
      }
    }
    root.add(box([1.3, 1.45, 0.05], [-5.1, 0.73, -0.79], mat('#8a2f28')));
    for (const [w, h, x, y] of [[1.4, 0.08, -5.1, 1.48], [0.08, 1.45, -5.76, 0.73], [0.08, 1.45, -4.44, 0.73], [0.06, 1.45, -5.1, 0.73]] as const) root.add(box([w, h, 0.07], [x, y, -0.77], mat(TRIM)));
    for (const x of [-5.42, -4.78]) for (const a of [1, -1]) {
      const bar = box([0.06, 1.5, 0.05], [x, 0.73, -0.76], mat(TRIM));
      bar.rotation.z = a * 0.42;
      root.add(bar);
    }
    root.add(box([0.6, 0.55, 0.05], [-5.1, 2.25, -0.79], mat('#5a211d')));
    root.add(box([0.5, 0.3, 0.05], [-4.0, 1.62, -0.78], mat('#eceff1', 0.4), 0.02));
    led('avisoCocho', [-4.0, 1.62, -0.72], '#ffc62e', 0.1);

    // Silo, com uma faixa de vidro para ver o nível
    root.add(tube(0.72, 2.75, [-2.1, 1.38, -1.75], mat('#b9c2c9', 0.35, 0.6)), mesh(new THREE.SphereGeometry(0.72, 26, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#9aa5ae', 0.35, 0.6), [-2.1, 2.75, -1.75]));
    for (let i = 1; i < 7; i++) root.add(mesh(new THREE.TorusGeometry(0.725, 0.014, 6, 36).rotateX(Math.PI / 2), mat('#8b969e', 0.4, 0.6), [-2.1, i * 0.39, -1.75]));
    root.add(box([0.42, 2.4, 0.06], [-2.1, 1.35, -1.03], mat('#39434b')));
    const grain = add(box([0.34, 1, 0.05], [-2.1, 0.7, -0.99], mat('#e3b341')));
    each(({ fx }) => {
      const level = Math.max(0.03, fx('grao', 1.5)) * 2.25;
      grain.scale.y = level;
      grain.position.y = 0.2 + level / 2;
    });
    // Rosca que sobe o grão
    const auger = tube(0.09, 3.05, [-1.2, 1.62, -1.75], mat('#d8803a', 0.5));
    auger.rotation.z = 0.36;
    root.add(auger, box([0.66, 0.5, 0.66], [-0.62, 0.27, -1.75], mat('#6d757c', 0.5, 0.4), 0.03));
    const wheel = add(new THREE.Group());
    wheel.position.set(-0.62, 0.62, -1.38);
    for (let i = 0; i < 3; i++) {
      const arm = box([0.42, 0.06, 0.05], [0, 0, 0], mat('#e9edef', 0.4), 0.01);
      arm.rotation.z = (i * Math.PI) / 3;
      wheel.add(arm);
    }
    const stone = add(ball(0.13, [-0.62, 0.62, -1.75], mat('#70747a')));
    each(({ dev, fx, dt, t }) => {
      const on = dev('roscaSilo', 9);
      const stuck = fx('pedra', 9) > 0.5;
      stone.visible = stuck;
      if (stuck) wheel.rotation.z = Math.sin(t * 40) * 0.05 * on;
      else wheel.rotation.z -= on * dt * 9;
      return on > 0.02;
    });
    drops(26, '#e3b341', ({ dev, fx }) => dev('roscaSilo', 9) > 0.5 && fx('pedra', 9) < 0.5, ([a, b], t) => {
      const y = 2.5 - ((a + t * 1.6) % 1) * 2;
      return [[-2.1 + (b - 0.5) * 0.24, y, -0.95], [-2.1 + (b - 0.5) * 0.24, y + 0.07, -0.95]];
    });
    root.add(box([0.24, 0.24, 0.05], [-0.62, 1.12, -1.4], mat('#eceff1', 0.4), 0.02), box([0.05, 0.5, 0.05], [-0.62, 0.75, -1.44], mat(DARK)));
    led('roscaTravada', [-0.62, 1.12, -1.35], '#ff3b2e', 0.07);

    // Galinheiro sobre pés, com portinhola que sobe
    const cx = 0.78;
    for (const x of [cx - 0.75, cx + 0.75]) for (const z of [-2.1, -0.95]) root.add(box([0.09, 0.5, 0.09], [x, 0.25, z], mat(WOOD)));
    root.add(box([1.75, 0.07, 1.4], [cx, 0.5, -1.5], mat(WOOD)), box([1.7, 1.0, 0.06], [cx, 1.02, -2.16], mat('#d9a35c')));
    for (const x of [cx - 0.84, cx + 0.84]) root.add(box([0.06, 1.0, 1.35], [x, 1.02, -1.5], mat('#cf9750')));
    root.add(box([1.02, 0.42, 0.05], [cx + 0.34, 0.74, -0.84], mat('#d9a35c')), box([0.2, 1, 0.05], [cx - 0.74, 1.02, -0.84], mat('#d9a35c')), box([1.7, 0.12, 0.05], [cx, 1.47, -0.84], mat('#d9a35c')));
    for (let i = 0; i < 7; i++) root.add(box([0.015, 0.48, 0.015], [cx - 0.1 + i * 0.14, 1.2, -0.84], mat('#8f979e', 0.4, 0.6)));
    for (const side of [-1, 1]) {
      const p = box([1.06, 0.06, 1.75], [cx + side * 0.47, 1.77, -1.5], mat(RED), 0.01);
      p.rotation.z = -side * 0.5;
      root.add(p);
    }
    root.add(tube(0.03, 1.5, [cx, 0.95, -1.75], mat(WOOD)).rotateZ(Math.PI / 2));
    const ramp = box([0.42, 0.04, 0.85], [0.33, 0.27, -0.44], mat(WOOD));
    ramp.rotation.x = 0.56;
    root.add(ramp);
    const hatch = add(box([0.42, 0.62, 0.04], [0.35, 0.85, -0.79], mat('#3f7f95')));
    each(({ dev }) => void (hatch.position.y = 0.85 + Math.min(1, dev('portinhola', 5) / 90) * 0.6));
    siren([cx + 0.4, 1.68, -0.55]);
    const hens = ['#f3efe6', '#b4622d', '#e9d8b4'].map((c) => add(hen(c)));
    each(({ fx }) => {
      // Número de galinhas que já entraram; a fração mostra a que está na rampa
      const inside = fx('galinhas', 2.5);
      hens.forEach((h, i) => {
        const p = Math.max(0, Math.min(1, inside - i));
        const from: V3 = [0.4 + i * 0.52, 0, 0.35 - (i % 2) * 0.25];
        const to: V3 = [0.4 + i * 0.36, 0.53, -1.55];
        const mid: V3 = [0.33, 0.42, -0.6];
        const [a, b, q] = p < 0.6 ? [from, mid, p / 0.6] : [mid, to, (p - 0.6) / 0.4];
        h.position.set(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q);
        h.rotation.y = p > 0 && p < 1 ? Math.PI / 2 : i * 1.1;
      });
    });
    const fox = add(new THREE.Group());
    fox.add(box([0.5, 0.2, 0.18], [0, 0.26, 0], mat('#d9702b'), 0.07), box([0.2, 0.17, 0.17], [-0.32, 0.36, 0], mat('#d9702b'), 0.05), box([0.13, 0.07, 0.08], [-0.45, 0.33, 0], mat('#f4ece0'), 0.02), box([0.36, 0.11, 0.11], [0.4, 0.3, 0], mat('#e9a066'), 0.05));
    for (const x of [-0.17, 0.17]) for (const z of [-0.06, 0.06]) fox.add(box([0.05, 0.18, 0.05], [x, 0.09, z], mat('#3b2a22')));
    for (const z of [-0.05, 0.05]) fox.add(mesh(new THREE.ConeGeometry(0.035, 0.09, 5), mat('#3b2a22'), [-0.29, 0.48, z]));
    each(({ fx }) => {
      const near = fx('raposa', 2);
      fox.visible = near > 0.03;
      fox.position.set(3.0 - near * 0.95, 0, -0.35);
    });

    // Estufa: arcos, plástico e a janela do teto
    const plastic = new THREE.MeshStandardMaterial({ color: '#dff3ee', transparent: true, opacity: 0.24, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false });
    const gx = 4.8;
    add(mesh(new THREE.CylinderGeometry(0.95, 0.95, 2.9, 24, 1, true, 0.35, Math.PI - 0.35).rotateX(Math.PI / 2).rotateY(Math.PI / 2).rotateX(0), plastic, [gx, 0.55, -1.75], false));
    for (const x of [-1.45, -0.72, 0, 0.72, 1.45]) {
      const arch = mesh(new THREE.TorusGeometry(0.95, 0.025, 8, 26, Math.PI), mat('#e6ebee', 0.4, 0.4), [gx + x, 0.55, -1.75]);
      arch.rotation.y = Math.PI / 2;
      root.add(arch);
      for (const z of [-2.7, -0.8]) root.add(box([0.05, 0.56, 0.05], [gx + x, 0.28, z], mat('#e6ebee', 0.4, 0.4)));
    }
    const flap = add(new THREE.Group());
    flap.position.set(gx, 1.52, -1.72);
    flap.add(box([2.2, 0.04, 0.7], [0, 0, 0.35], mat('#f4f8f7', 0.3), 0.01));
    each(({ dev }) => void (flap.rotation.x = 0.42 - (dev('janelaEstufa', 5) / 90) * 1.0));
    for (const z of [-2.2, -1.3]) {
      root.add(box([2.6, 0.3, 0.5], [gx, 0.2, z], mat(WOOD)), box([2.5, 0.04, 0.42], [gx, 0.36, z], mat('#4a2f1d')));
      for (let i = 0; i < 7; i++) root.add(ball(0.13, [gx - 1.1 + i * 0.36, 0.48, z], mat(i % 2 ? '#5fae4b' : '#7cc04f', 0.95)), ball(0.05, [gx - 1.05 + i * 0.36, 0.58, z + 0.08], mat('#e0493a', 0.5)));
    }
    puffs(12, '#ffd9b0', 0.11, ({ fx }) => fx('calor', 3), (seed, q) => [gx - 1.2 + seed * 2.4, 0.6 + q * 1.5, -1.6 + Math.sin(seed * 40) * 0.5], 0.35, 0.3);

    // Curral com vacas e cocho
    for (const [x, z, w, d] of [[-5.1, 0.45, 3.5, 0.06], [-5.1, 2.75, 3.5, 0.06], [-6.85, 1.6, 0.06, 2.3], [-3.35, 2.42, 0.06, 0.7]] as const) for (const y of [0.32, 0.62]) root.add(box([w, 0.07, d], [x, y, z], mat('#d6cbb4')));
    for (const x of [-6.85, -5.7, -4.5, -3.35]) for (const z of [0.45, 2.75]) root.add(box([0.1, 0.8, 0.1], [x, 0.4, z], mat('#c5b89d')));
    const cows = [cow('#3a332e'), cow('#8a5230')].map(add);
    cows[0].position.set(-5.9, 0, 1.05);
    cows[1].position.set(-5.75, 0, 1.75);
    cows[1].rotation.y = -0.25;
    root.add(box([1.25, 0.32, 0.06], [-4.5, 0.32, 1.88], mat('#8f979e', 0.4, 0.5)), box([1.25, 0.32, 0.06], [-4.5, 0.32, 2.42], mat('#8f979e', 0.4, 0.5)), box([1.25, 0.05, 0.5], [-4.5, 0.18, 2.15], mat('#7d868d', 0.4, 0.5)));
    for (const x of [-5.1, -3.9]) root.add(box([0.06, 0.32, 0.6], [x, 0.32, 2.15], mat('#8f979e', 0.4, 0.5)));
    const water = add(box([1.12, 0.03, 0.46], [-4.5, 0.4, 2.15], mat('#3f9ed6', 0.1)));
    each(({ fx, has }) => {
      const level = has('cocho') ? fx('cocho', 2) : 0.8;
      water.position.y = 0.2 + level * 0.24;
      water.visible = level > 0.04;
    });
    root.add(box([0.12, 1.4, 0.12], [-2.75, 0.6, 0.65], mat(WOOD)));

    // Roça de milho, com espantalho e passarinhos
    root.add(box([5.6, 0.06, 2.1], [3.7, 0.02, 1.85], mat('#7a5232', 1)));
    for (let i = 0; i < 15; i++) for (let j = 0; j < 4; j++) {
      const [x, z] = [1.15 + i * 0.37, 1.1 + j * 0.48];
      if (Math.abs(x - 3.75) < 0.45 && j < 2) continue;
      root.add(tube(0.022, 0.72, [x, 0.38, z], mat('#6d9c3c')));
      for (const a of [0.9, -0.9]) {
        const leaf = box([0.05, 0.34, 0.015], [x + a * 0.09, 0.5, z], mat('#5f9a3a'), 0.005);
        leaf.rotation.z = -a * 0.8;
        root.add(leaf);
      }
      if ((i + j) % 2) root.add(box([0.06, 0.15, 0.06], [x + 0.04, 0.52, z + 0.03], mat('#f0c440'), 0.02));
    }
    const scare = add(new THREE.Group());
    scare.position.set(3.75, 0, 1.3);
    scare.add(tube(0.035, 1.35, [0, 0.68, 0], mat(WOOD)), box([0.36, 0.44, 0.2], [0, 1.0, 0], mat('#3f6ea8'), 0.05), ball(0.15, [0, 1.38, 0], mat('#ead09a')), mesh(new THREE.ConeGeometry(0.17, 0.25, 14), mat('#b98a3c'), [0, 1.6, 0]), tube(0.27, 0.025, [0, 1.49, 0], mat('#b98a3c')));
    const arms = new THREE.Group();
    arms.position.y = 1.13;
    arms.add(box([1.15, 0.11, 0.11], [0, 0, 0], mat('#3f6ea8'), 0.04));
    for (const x of [-0.62, 0.62]) arms.add(box([0.12, 0.13, 0.1], [x, -0.03, 0], mat('#ead09a'), 0.03));
    scare.add(arms);
    each(({ dev }) => void (arms.rotation.z = (dev('espantalho', 14) / 180) * 1.7));
    const birds = Array.from({ length: 5 }, (_, i) => {
      const b = add(new THREE.Group());
      const wing = (side: number) => {
        const w = box([0.17, 0.02, 0.1], [0.08 * side, 0, 0], mat('#2c3038'), 0.008);
        const pivot = new THREE.Group();
        pivot.add(w);
        return pivot;
      };
      b.add(box([0.09, 0.08, 0.2], [0, 0, 0], mat('#2c3038'), 0.035), wing(1), wing(-1));
      b.userData.seed = i;
      return b;
    });
    each(({ fx, t }) => {
      const near = fx('passaros', 2);
      birds.forEach((b, i) => {
        b.visible = near > 0.03;
        const a = t * 1.3 + i * 1.26;
        b.position.set(3.75 + Math.cos(a) * (1.3 + (1 - near) * 2), 0.95 + (1 - near) * 2 + Math.sin(t * 2 + i) * 0.12, 1.75 + Math.sin(a) * 0.65);
        b.rotation.y = -a;
        b.children[1].rotation.z = Math.sin(t * 16 + i) * 0.7;
        b.children[2].rotation.z = -Math.sin(t * 16 + i) * 0.7;
      });
      return near > 0.03;
    });

    // Trator parado e árvores
    const tractor = add(new THREE.Group());
    const green = mat('#3f8f4a', 0.4);
    tractor.add(box([0.95, 0.36, 0.46], [-1.45, 0.62, 1.8], green, 0.06), box([0.5, 0.62, 0.52], [-1.95, 0.98, 1.8], live('#bcd9e0', { roughness: 0.2 }), 0.04), box([0.58, 0.07, 0.6], [-1.95, 1.32, 1.8], green, 0.02), tube(0.03, 0.4, [-1.15, 0.98, 1.8], mat(DARK)));
    for (const z of [1.46, 2.14]) for (const [x, r] of [[-1.98, 0.4], [-1.13, 0.24]] as const) {
      const w = tube(r, 0.17, [x, r, z], mat('#2a2d31'));
      w.rotation.x = Math.PI / 2;
      const hub = tube(r * 0.45, 0.19, [x, r, z], mat('#e8c23a', 0.4));
      hub.rotation.x = Math.PI / 2;
      tractor.add(w, hub);
    }
    tree(root, 2.6, -2.6, 1.3);
    tree(root, 6.75, 0.2, 1.1);
    const farmer = person('#c98a2e');
    farmer.position.set(-3.0, 0, 1.4);
    farmer.rotation.y = -0.6;
    buildFarmYard(stage, cow, tractor);
  }, roof);
