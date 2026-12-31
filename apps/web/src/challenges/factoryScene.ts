import * as THREE from 'three';
import { buildFactoryFloor } from './factoryFloor.js';
import { ball, box, DARK, live, mat, mesh, tube } from './houseKit.js';
import type { House } from './houseScene.js';
import { buildStage } from './stageKit.js';

const YELLOW = '#e8b13a';
const METAL = mat('#98a3aa', 0.35, 0.7);
const BELT_Y = 0.86;

const roof = (_x: number, z: number): number => (z < -0.9 ? 3.2 : 5.2);

export const buildFactory = (): House =>
  buildStage((stage) => {
    const { root, add, each, led, siren, puffs, person } = stage;
    root.add(box([14.3, 0.12, 6.4], [0.15, -0.07, -0.1], mat('#a9adad', 0.7), 0.06));
    for (const z of [-0.75, 2.5]) for (let i = 0; i < 26; i++) root.add(box([0.28, 0.008, 0.09], [-6.65 + i * 0.54, 0.0, z], mat(i % 2 ? '#2b2f33' : YELLOW)));
    // Galpão: parede, janelões e telhado em serra
    root.add(box([14.0, 1.35, 0.12], [0.15, 0.67, -2.7], mat('#c9775a')), box([14.0, 0.95, 0.12], [0.15, 2.72, -2.7], mat('#c9775a')));
    for (let i = 0; i < 8; i++) root.add(box([0.32, 0.95, 0.12], [-6.7 + i * 1.955, 1.8, -2.7], mat('#c9775a')));
    root.add(box([14.0, 0.9, 0.03], [0.15, 1.8, -2.72], mat('#a9cfe0', 0.1, 0.1)));
    for (let i = 0; i < 29; i++) root.add(box([0.03, 0.9, 0.05], [-6.7 + i * 0.49, 1.8, -2.68], mat('#4c565d')));
    for (let i = 0; i < 5; i++) {
      const saw = box([2.95, 0.07, 1.5], [-5.35 + i * 2.75, 3.5, -2.05], mat('#6d7880', 0.5, 0.3), 0.01);
      saw.rotation.z = 0.24;
      root.add(saw);
      // O dente fechado embaixo da telha, com vidro no lado alto
      const tooth = new THREE.Shape([new THREE.Vector2(-1.35, 0), new THREE.Vector2(1.35, 0), new THREE.Vector2(1.35, 0.62)]);
      const gable = new THREE.Mesh(new THREE.ExtrudeGeometry(tooth, { depth: 0.12, bevelEnabled: false }), mat('#c9775a'));
      gable.position.set(-5.35 + i * 2.75, 3.18, -2.76);
      root.add(gable, box([0.04, 0.6, 1.3], [-4.0 + i * 2.75, 3.48, -2.05], mat('#a9cfe0', 0.1, 0.1)));
    }

    // Esteira
    const length = 7.4;
    const mid = 0.35;
    const z0 = 0.3;
    root.add(box([length, 0.1, 0.95], [mid, 0.72, z0], mat('#5d676e', 0.5, 0.4)));
    for (const z of [z0 - 0.5, z0 + 0.5]) root.add(box([length, 0.16, 0.06], [mid, 0.76, z], mat('#3d86a8', 0.5), 0.01));
    for (let i = 0; i < 5; i++) for (const z of [z0 - 0.4, z0 + 0.4]) root.add(box([0.1, 0.68, 0.1], [mid - 3.4 + i * 1.7, 0.34, z], METAL));
    root.add(box([length, 0.04, 0.84], [mid, BELT_Y - 0.03, z0], mat('#24282c', 0.95)));
    const slats = Array.from({ length: 24 }, () => add(box([0.05, 0.012, 0.82], [0, BELT_Y - 0.004, z0], mat('#4a5157', 0.9))));
    let run = 0;
    each(({ dev, dt }) => {
      const speed = dev('esteira', 8);
      run += speed * dt * 0.9;
      slats.forEach((s, i) => (s.position.x = mid - length / 2 + ((((i / 24) * length + run) % length) + length) % length));
      return speed > 0.02;
    });
    const carton = (w: number, h: number, color: string) => {
      const g = new THREE.Group();
      g.add(box([w, h, w * 0.95], [0, h / 2, 0], mat(color, 0.95), 0.02), box([w * 1.01, 0.02, 0.09], [0, h, 0], mat('#e9dcbb')));
      return g;
    };
    const boxes = [carton(0.55, 0.48, '#c1905a'), carton(0.7, 0.82, '#a9743f')].map(add);
    const label = box([0.26, 0.2, 0.012], [0, 0.26, 0.27], mat('#22262b'));
    boxes[0].add(label);
    let push = 0;
    each(({ fx, has, dev }) => {
      // Posição em metros ao longo da esteira
      const x = fx('caixa', 2.6, true);
      const big = fx('caixaGrande', 20) > 0.5;
      push = Math.min(1, dev('desvio', 5) / 90);
      boxes[0].visible = has('caixa') && !big;
      boxes[1].visible = has('caixa') && big;
      for (const b of boxes) b.position.set(x, BELT_Y, z0);
      boxes[1].position.z = z0 + push * 1.5;
      boxes[1].position.y = BELT_Y - Math.max(0, push - 0.45) * 0.95;
      label.visible = fx('semEtiqueta', 20) < 0.5;
    });

    // Prensa
    const px = -4.55;
    root.add(box([1.5, 0.75, 1.1], [px, 0.38, -1.25], mat('#3f7f5a', 0.5), 0.04), box([1.5, 0.6, 1.1], [px, 2.35, -1.25], mat('#3f7f5a', 0.5), 0.04), box([1.0, 0.1, 0.8], [px, 0.8, -1.2], METAL));
    for (const x of [px - 0.66, px + 0.66]) root.add(box([0.16, 1.4, 0.9], [x, 1.4, -1.25], mat('#356b4c', 0.5)), box([0.1, 0.9, 0.1], [x, 1.25, -0.5], mat(YELLOW), 0.02));
    const beams = Array.from({ length: 4 }, (_, i) => add(mesh(new THREE.BoxGeometry(1.24, 0.014, 0.014), new THREE.MeshBasicMaterial({ color: '#ff4a3a', transparent: true, opacity: 0.8 }), [px, 0.98 + i * 0.18, -0.5], false)));
    const ram = add(new THREE.Group());
    ram.position.set(px, 0, -1.2);
    ram.add(box([0.95, 0.26, 0.75], [0, 1.6, 0], METAL, 0.02), tube(0.13, 0.7, [0, 1.95, 0], mat('#dfe5e8', 0.2, 0.8)));
    let stroke = 0;
    each(({ dev, fx, dt }) => {
      const on = dev('prensa', 14) > 0.5;
      if (on) stroke += dt * 4;
      ram.position.y = -(0.5 - Math.cos(stroke) * 0.5) * 0.56;
      const cut = fx('maoPrensa', 8) > 0.4;
      beams.forEach((b, i) => (b.visible = !(cut && i < 2)));
      return on;
    });
    const worker = person('#e07b2f');
    worker.add(mesh(new THREE.SphereGeometry(0.185, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(YELLOW, 0.4), [0, 1.6, 0]));
    const reach = add(box([0.11, 0.1, 0.8], [px + 0.2, 1.05, -0.55], mat('#b97f5a', 0.8), 0.04));
    each(({ fx, has }) => {
      const near = fx('maoPrensa', 6);
      reach.visible = near > 0.3;
      reach.position.z = -0.1 - near * 0.5;
      const atPanel = has('operador');
      worker.visible = has('maoPrensa') || atPanel;
      if (atPanel) worker.position.set(1.25, 0, 2.05);
      else worker.position.set(px + 0.2, 0, 0.45 - near * 0.25);
      worker.rotation.y = atPanel ? -2.2 : Math.PI;
    });

    // Leitor de etiqueta e calha de peças
    root.add(box([0.09, 1.2, 0.09], [-1.7, 0.6, 1.05], METAL), box([0.24, 0.24, 0.08], [-1.7, 1.62, -0.35], mat('#eceff1', 0.4), 0.02), box([0.07, 1.6, 0.07], [-1.7, 0.8, -0.42], METAL));
    led('luzEtiqueta', [-1.7, 1.62, -0.29], '#ff3b2e', 0.09);
    root.add(box([0.09, 2.3, 0.09], [-0.45, 1.15, -0.5], METAL), mesh(new THREE.CylinderGeometry(0.42, 0.13, 0.5, 4), mat('#d8803a', 0.5), [-0.45, 2.3, 0.05]), box([0.26, 0.42, 0.26], [-0.45, 1.88, 0.1], mat('#d8803a', 0.5)));
    const gears = Array.from({ length: 4 }, (_, i) => {
      const g = add(tube(0.085, 0.07, [0, 0, 0], mat('#cfd6da', 0.25, 0.8)));
      g.userData.seat = [(i % 2) * 0.2 - 0.1, i < 2 ? -0.1 : 0.1];
      return g;
    });
    each(({ fx, has }) => {
      const count = has('pecas') ? fx('pecas', 9, true) : 0;
      gears.forEach((g, i) => {
        const p = Math.max(0, Math.min(1, count - i));
        g.visible = p > 0;
        g.position.set(boxes[0].position.x + g.userData.seat[0], BELT_Y + 0.5 + (1 - p) * 0.55, z0 + g.userData.seat[1]);
      });
    });
    root.add(box([0.24, 0.24, 0.08], [0.15, 1.95, -0.35], mat('#eceff1', 0.4), 0.02), box([0.07, 1.9, 0.07], [0.15, 0.95, -0.42], METAL));
    led('loteCheio', [0.15, 1.95, -0.29], '#35e06b', 0.09);

    // Pórtico, empurrador e caçamba
    for (const z of [z0 - 0.62, z0 + 0.62]) root.add(box([0.1, 2.15, 0.1], [2.0, 1.07, z], mat(YELLOW), 0.02));
    root.add(box([0.14, 0.12, 1.4], [2.0, 2.16, z0], mat(YELLOW), 0.02));
    root.add(box([0.5, 0.95, 0.5], [2.95, 0.48, -0.75], mat('#566069', 0.5), 0.03));
    const pusher = add(new THREE.Group());
    pusher.add(box([0.62, 0.36, 0.09], [0, 1.08, -0.3], mat('#d83a34', 0.5), 0.02), tube(0.05, 1.3, [0, 1.08, -0.95], mat('#dfe5e8', 0.2, 0.8)).rotateX(Math.PI / 2));
    pusher.position.x = 2.95;
    each(() => void (pusher.position.z = push * 0.75));
    for (const [x, z, w, d] of [[2.95, 1.35, 1.35, 0.06], [2.95, 2.4, 1.35, 0.06], [2.3, 1.88, 0.06, 1.05], [3.6, 1.88, 0.06, 1.05]] as const) root.add(box([w, 0.62, d], [x, 0.32, z], mat('#3d86a8', 0.5), 0.01));
    const stacked = Array.from({ length: 3 }, (_, i) => {
      const b = add(carton(0.52, 0.4, '#a9743f'));
      b.position.set([2.65, 3.23, 2.95][i], [0.02, 0.02, 0.43][i], 1.88);
      return b;
    });
    each(({ fx }) => {
      const full = fx('cheias', 12);
      stacked.forEach((b, i) => (b.visible = full > i + 0.5));
    });
    root.add(box([0.08, 1.35, 0.08], [3.85, 0.68, 2.3], METAL), box([0.24, 0.24, 0.08], [3.85, 1.4, 2.3], mat('#eceff1', 0.4), 0.02));
    led('cacambaCheia', [3.85, 1.4, 2.36], '#ff3b2e', 0.09);

    // Painel do operador
    root.add(box([0.12, 1.0, 0.12], [0.65, 0.5, 1.5], METAL), box([0.56, 0.44, 0.14], [0.65, 1.15, 1.5], mat('#d9dee1', 0.4), 0.03));
    for (const [x, color] of [[0.5, '#35b45c'], [0.65, YELLOW], [0.8, '#d83a34']] as const) root.add(tube(0.05, 0.05, [x, 1.05, 1.59], mat(color, 0.4)).rotateX(Math.PI / 2));

    // Motor grande, que treme, esquenta e solta fumaça
    const motor = add(new THREE.Group());
    motor.position.set(5.35, 0, -1.45);
    const shell = live('#3d6f9e', { emissive: '#ff4a12', emissiveIntensity: 0, roughness: 0.45 });
    motor.add(tube(0.5, 1.15, [0, 0.82, 0], shell).rotateZ(Math.PI / 2));
    for (let i = 0; i < 8; i++) motor.add(tube(0.55, 0.04, [-0.45 + i * 0.13, 0.82, 0], shell).rotateZ(Math.PI / 2));
    motor.add(box([0.9, 0.35, 0.7], [0, 0.18, 0], mat(DARK), 0.02), box([0.34, 0.24, 0.3], [0, 1.42, 0], mat('#33608a', 0.5), 0.02));
    const rotor = new THREE.Group();
    rotor.position.set(-0.78, 0.82, 0);
    rotor.add(tube(0.34, 0.12, [0, 0, 0], mat('#cfd6da', 0.3, 0.7)).rotateZ(Math.PI / 2));
    for (let i = 0; i < 3; i++) {
      const spoke = box([0.14, 0.6, 0.08], [0, 0, 0], mat('#5d676e', 0.4, 0.6));
      spoke.rotation.x = (i * Math.PI) / 3;
      rotor.add(spoke);
    }
    motor.add(rotor);
    each(({ dev, fx, uses, dt, t }) => {
      // Nos projetos que não mandam no motor, ele está sempre trabalhando
      const on = uses('motorGrande') ? dev('motorGrande', 3) : 1;
      const shake = fx('treme', 6) * on;
      rotor.rotation.x += on * dt * 12;
      motor.position.x = 5.35 + Math.sin(t * 60) * 0.025 * shake;
      motor.rotation.z = Math.sin(t * 47) * 0.02 * shake;
      shell.emissiveIntensity = fx('fumaca', 2) * 0.9;
      return on > 0.02;
    });
    puffs(9, '#6b7075', 0.13, ({ fx }) => fx('fumaca', 2), (seed, q) => [5.35 + Math.sin(seed * 40) * 0.3 + q * 0.2, 1.5 + q * 1.2, -1.4], 0.5, 0.4);
    root.add(box([0.24, 0.24, 0.08], [6.45, 1.5, -1.0], mat('#eceff1', 0.4), 0.02), box([0.08, 1.45, 0.08], [6.45, 0.72, -1.05], METAL));
    led('avisoMotor', [6.45, 1.5, -0.94], '#ffc62e', 0.09);
    siren([0.15, 2.6, -2.55]);

    // Paletes e tambores
    for (const [x, z, n] of [[5.6, 1.6, 3], [6.4, 1.2, 2]] as const) {
      root.add(box([0.85, 0.1, 0.85], [x, 0.06, z], mat('#a9744a')));
      for (let i = 0; i < n; i++) root.add(box([0.72, 0.42, 0.72], [x + (i % 2) * 0.03, 0.33 + i * 0.44, z], mat(i % 2 ? '#c99a62' : '#bb8a52', 0.95), 0.02));
    }
    for (const [x, z, color] of [[-6.4, -1.9, '#3d86a8'], [-6.35, -1.2, '#d8803a'], [-6.45, 1.6, '#3d86a8']] as const) root.add(tube(0.3, 0.85, [x, 0.42, z], mat(color, 0.4, 0.2)), tube(0.31, 0.03, [x, 0.6, z], METAL), ball(0.04, [x + 0.12, 0.86, z], METAL));
    buildFactoryFloor(stage);
  }, roof);
