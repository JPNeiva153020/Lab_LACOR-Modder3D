import * as THREE from 'three';
import { buildCityStreets } from './cityStreets.js';
import { ball, box, DARK, live, mat, mesh, tube, WOOD } from './houseKit.js';
import type { House } from './houseScene.js';
import { block, buildStage, tree } from './stageKit.js';

const STEEL = mat('#8d979e', 0.35, 0.7);

function wheels(g: THREE.Group, xs: number[], z: number, r: number): void {
  for (const x of xs) for (const side of [-z, z]) g.add(tube(r, 0.13, [x, r, side], mat('#24272b')).rotateX(Math.PI / 2), tube(r * 0.5, 0.145, [x, r, side], mat('#c3ccd2', 0.4, 0.5)).rotateX(Math.PI / 2));
}

function car(color: string): THREE.Group {
  const g = new THREE.Group();
  g.add(box([1.35, 0.34, 0.66], [0, 0.38, 0], mat(color, 0.35), 0.1), box([0.74, 0.3, 0.58], [-0.06, 0.66, 0], mat('#33495a', 0.12), 0.09), box([0.56, 0.04, 0.54], [-0.06, 0.82, 0], mat(color, 0.35), 0.02));
  for (const z of [-0.22, 0.22]) g.add(box([0.03, 0.09, 0.14], [0.67, 0.42, z], new THREE.MeshBasicMaterial({ color: '#fff4c9' })), box([0.03, 0.08, 0.14], [-0.67, 0.42, z], mat('#d0302a')));
  wheels(g, [-0.42, 0.42], 0.3, 0.19);
  return g;
}

const roof = (x: number, z: number): number => (z < -1.4 && x > -4.7 && x < -0.1 ? 3.1 : z < -1.4 && x > 0.4 && x < 3.8 ? 2.4 : 0);

export const buildCity = (): House =>
  buildStage((stage) => {
    const { root, add, each, led, siren, drops, person } = stage;
    root.add(box([14.3, 0.12, 6.4], [0.15, -0.07, -0.1], mat('#b8bab6', 0.95), 0.06), box([14.2, 0.04, 1.9], [0.15, 0.0, 1.35], mat('#474c52', 0.95)));
    for (const z of [0.36, 2.34]) root.add(box([14.2, 0.1, 0.1], [0.15, 0.03, z], mat('#d9dad5')));
    for (let i = 0; i < 15; i++) if (i < 4 || i > 6) root.add(box([0.5, 0.01, 0.06], [-6.5 + i * 0.95, 0.026, 1.35], mat('#f1e7b8')));
    for (let i = 0; i < 7; i++) root.add(box([0.62, 0.012, 0.15], [-1.2, 0.027, 0.55 + i * 0.27], mat('#f4f4f0')));

    // Lojas e escola
    block(root, [1.55, 3.0, 1.2], [-3.85, -2.3], '#c9785b', [3, 4]);
    block(root, [1.4, 2.3, 1.2], [-2.3, -2.3], '#e0c27c', [3, 3]);
    block(root, [1.2, 2.7, 1.2], [-0.95, -2.3], '#7f9fae', [2, 4]);
    for (const [x, color] of [[-3.85, '#d8574a'], [-2.3, '#3f8f7f'], [-0.95, '#3f6ea8']] as const) for (let i = 0; i < 6; i++) root.add(box([0.19, 0.05, 0.42], [x - 0.48 + i * 0.19, 0.84, -1.5], mat(i % 2 ? '#f3f0e8' : color)));
    block(root, [3.2, 1.9, 1.3], [2.1, -2.3], '#e9dcc2', [6, 2]);
    root.add(box([0.75, 1.0, 0.1], [2.1, 0.5, -1.62], mat('#3f6ea8')), box([1.5, 0.3, 0.06], [2.1, 1.72, -1.6], mat('#3f6ea8'), 0.02), tube(0.02, 1.1, [3.4, 2.4, -2.1], STEEL), box([0.5, 0.3, 0.02], [3.65, 2.78, -2.1], mat('#3f9a57')));

    // Praça: fonte que muda de altura e de brilho com a música
    root.add(tube(1.15, 0.05, [-5.75, 0.02, -1.5], mat('#d8c7a4')), tube(0.8, 0.26, [-5.75, 0.15, -1.5], mat('#aab2b6')), tube(0.2, 0.5, [-5.75, 0.3, -1.5], mat('#bcc4c8')));
    const glow = live('#4aa6d8', { emissive: '#6fd0ff', emissiveIntensity: 0, roughness: 0.1 });
    add(tube(0.7, 0.04, [-5.75, 0.28, -1.5], glow));
    const shine = add(new THREE.PointLight('#7fd4ff', 0, 4, 1.5));
    shine.position.set(-5.75, 0.9, -1.4);
    let power = 0;
    each(({ dev }) => {
      power = dev('fonte', 10);
      glow.emissiveIntensity = power * 2.4;
      shine.intensity = power * 9;
    });
    drops(150, '#bfeaff', ({ state }) => state.fx?.musica !== undefined, ([a, b, c], t) => {
      const angle = a * Math.PI * 2;
      const q = (b + t * 0.9) % 1;
      const high = 0.35 + power * 1.75 * (0.7 + c * 0.3);
      const point = (p: number): [number, number, number] => [-5.75 + Math.cos(angle) * p * 0.6, 0.55 + 4 * high * p * (1 - p) - p * 0.25, -1.5 + Math.sin(angle) * p * 0.6];
      return [point(q), point(Math.min(1, q + 0.05))];
    });
    root.add(box([0.34, 0.9, 0.3], [-6.6, 0.45, -0.75], mat('#2c3138'), 0.04));
    for (const y of [0.3, 0.66]) root.add(tube(0.11, 0.03, [-6.6, y, -0.59], mat('#69737b')).rotateX(Math.PI / 2));
    const notes = Array.from({ length: 4 }, () => {
      const n = add(new THREE.Group());
      const ink = new THREE.MeshBasicMaterial({ color: '#ffd34d' });
      n.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), ink, [0, 0, 0], false), mesh(new THREE.BoxGeometry(0.02, 0.24, 0.02), ink, [0.05, 0.12, 0], false));
      return n;
    });
    each(({ fx, t }) => {
      const loud = fx('musica', 5);
      notes.forEach((n, i) => {
        const q = (t * 0.6 + i / 4) % 1;
        n.visible = loud > 0.05;
        n.position.set(-6.5 + Math.sin(q * 6 + i) * 0.16, 1.05 + q * 1.1, -0.5);
        n.scale.setScalar((0.5 + loud) * Math.sin(q * Math.PI));
      });
      return loud > 0.05;
    });

    // Rua que alaga, com bueiro e placa luminosa
    root.add(box([0.62, 0.03, 0.3], [-3.7, 0.03, 2.12], mat('#23272b')));
    for (let i = 0; i < 5; i++) root.add(box([0.05, 0.035, 0.28], [-3.92 + i * 0.11, 0.035, 2.12], STEEL));
    const flood = add(mesh(new THREE.CylinderGeometry(1, 1, 0.02, 40), new THREE.MeshStandardMaterial({ color: '#5f7f86', transparent: true, opacity: 0.82, roughness: 0.05 }), [-3.9, 0.05, 1.45], false));
    each(({ fx }) => {
      const level = fx('enchente', 1.5);
      flood.visible = level > 0.02;
      flood.scale.set(0.3 + level * 1.75, 1, 0.2 + level * 0.85);
      flood.position.y = 0.03 + level * 0.17;
    });
    root.add(tube(0.045, 1.6, [-5.55, 0.8, 0.12], STEEL), box([0.95, 0.72, 0.08], [-5.55, 1.75, 0.12], mat('#1f2429'), 0.03), box([0.56, 0.1, 0.02], [-5.55, 1.55, 0.17], mat('#f2f2ee')));
    led('placaRua', [-5.55, 1.86, 0.18], '#ff3b2e', 0.14);

    // Semáforo e pedestre
    root.add(tube(0.05, 2.3, [-1.95, 1.15, 2.62], mat(DARK)), box([0.36, 0.95, 0.24], [-1.95, 2.35, 2.62], mat('#1c2024'), 0.04), box([0.16, 0.26, 0.1], [-1.95, 1.1, 2.7], mat('#e8b13a'), 0.02));
    led('sinalVermelho', [-1.95, 2.64, 2.75], '#ff3b2e', 0.105);
    led('sinalAmarelo', [-1.95, 2.36, 2.75], '#ffc62e', 0.105);
    led('sinalVerde', [-1.95, 2.08, 2.75], '#35e06b', 0.105);
    const walker = person('#d98a2e');
    each(({ fx, has }) => {
      const at = fx('pedestre', 1.4, true);
      walker.visible = has('pedestre');
      walker.position.set(-1.2, 0.02, 2.62 - at * 2.75);
      walker.rotation.y = Math.PI;
    });
    const cars = [car('#c23b36'), car('#e9ecee')].map(add);
    cars[0].position.z = 1.8;
    cars[1].position.set(-6.1, 0.02, 0.85);
    cars[1].rotation.y = Math.PI;
    each(({ fx, has, state }) => {
      // Posição em metros ao longo da rua
      cars[0].visible = has('carro');
      cars[0].position.x = fx('carro', 2.6, true);
      cars[1].visible = state.fx?.enchente === undefined;
    });

    // Radar da escola: lombada, laço no asfalto e painel
    root.add(box([0.34, 0.06, 1.8], [0.75, 0.035, 1.35], mat('#e8c23a'), 0.025));
    for (let i = 0; i < 4; i++) root.add(box([0.35, 0.062, 0.2], [0.75, 0.036, 0.7 + i * 0.44], mat('#2a2d31'), 0.02));
    for (const z of [0.6, 2.1]) root.add(box([0.8, 0.012, 0.05], [2.55, 0.026, z], mat('#1f2327')));
    for (const x of [2.15, 2.95]) root.add(box([0.05, 0.012, 1.55], [x, 0.026, 1.35], mat('#1f2327')));
    root.add(tube(0.045, 1.9, [3.2, 0.95, 0.1], STEEL), box([0.85, 0.62, 0.1], [3.2, 1.95, 0.1], mat('#1f2429'), 0.03), box([0.6, 0.06, 0.02], [3.2, 1.74, 0.16], mat('#f2f2ee')));
    led('radarVerde', [3.0, 2.0, 0.17], '#35e06b', 0.12);
    led('radarVermelho', [3.4, 2.0, 0.17], '#ff3b2e', 0.12);
    siren([3.2, 2.34, 0.1]);

    // Linha do trem, túnel e cancela
    const tx = 5.0;
    for (let i = 0; i < 17; i++) root.add(box([1.15, 0.04, 0.16], [tx, 0.02, -3.1 + i * 0.375], mat('#6b4a33')));
    for (const x of [tx - 0.4, tx + 0.4]) root.add(box([0.06, 0.08, 6.2], [x, 0.08, -0.1], STEEL));
    root.add(ball(1.5, [tx, 0, -3.0], mat('#6f9a52', 0.95)), ball(1.1, [tx + 1.3, -0.1, -2.7], mat('#628c48', 0.95)));
    const mouth = mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.3, 26, 1, false, 0, Math.PI), mat('#8b8f8c'), [tx, 0.62, -1.58]);
    mouth.rotation.set(Math.PI / 2, -Math.PI / 2, 0);
    root.add(box([1.5, 0.7, 0.3], [tx, 0.32, -1.58], mat('#8b8f8c')), mouth, box([1.05, 0.95, 0.04], [tx, 0.5, -1.42], mat('#101317')));
    const train = add(new THREE.Group());
    train.add(box([0.86, 0.8, 1.5], [0, 0.72, 0], mat('#2f6fa3', 0.4), 0.07), box([0.88, 0.12, 1.52], [0, 0.52, 0], mat('#f0c440')), box([0.66, 0.34, 0.04], [0, 0.9, 0.75], mat('#1d2a35', 0.1)), box([0.7, 0.12, 0.9], [0, 1.16, 0], mat('#23567f')), box([0.86, 0.72, 1.3], [0, 0.68, -1.52], mat('#dfe4e8', 0.4), 0.07));
    for (const x of [-0.26, 0.26]) train.add(ball(0.07, [x, 0.46, 0.75], new THREE.MeshBasicMaterial({ color: '#fff4c9' })));
    for (const z of [-1.9, -1.1, -0.45, 0.45]) for (const x of [-0.4, 0.4]) train.add(tube(0.15, 0.08, [x, 0.22, z], mat('#24272b')).rotateZ(Math.PI / 2));
    each(({ fx }) => {
      // 0 dentro do túnel, 1 no cruzamento, 2 já passou
      const at = fx('trem', 1.8, true);
      train.visible = at > 0.08 && at < 1.85;
      train.position.set(tx, 0.02, -1.7 + at * 2.6);
      train.children[4].visible = at > 0.62;
    });
    root.add(box([0.2, 0.95, 0.2], [3.95, 0.48, 2.5], mat('#e8b13a'), 0.03), tube(0.04, 1.9, [3.95, 0.95, 2.72], STEEL));
    for (const a of [0.7, -0.7]) {
      const cross = box([0.8, 0.12, 0.03], [3.95, 1.85, 2.74], mat('#f4f4f0'));
      cross.rotation.z = a;
      root.add(cross);
    }
    led('luzTrem', [3.95, 1.42, 2.8], '#ff3b2e', 0.11);
    // A cancela gira do alto para cima da rua: 90 graus é aberta
    const arm = add(new THREE.Group());
    arm.position.set(3.95, 0.92, 2.5);
    for (let i = 0; i < 8; i++) arm.add(box([0.05, 0.08, 0.27], [0, 0, -0.16 - i * 0.27], mat(i % 2 ? '#ffffff' : '#d83a34')));
    each(({ dev, state }) => {
      const angle = state.fx?.trem === undefined ? 90 : Math.min(90, dev('cancelaTrem', 5));
      arm.rotation.x = (angle * Math.PI) / 180;
    });

    // Árvores, banco e poste
    tree(root, -4.35, -0.6, 0.95);
    tree(root, -0.05, -0.75, 0.85);
    tree(root, 6.7, -0.6, 1.05);
    root.add(box([0.95, 0.06, 0.32], [-2.35, 0.4, -0.7], mat(WOOD), 0.02), box([0.95, 0.3, 0.05], [-2.35, 0.62, -0.86], mat(WOOD), 0.02));
    for (const x of [-2.75, -1.95]) root.add(box([0.06, 0.4, 0.3], [x, 0.2, -0.7], mat(DARK)));
    root.add(tube(0.045, 2.5, [-3.05, 1.25, 0.18], mat(DARK)), box([0.5, 0.06, 0.16], [-3.05, 2.5, 0.35], mat(DARK), 0.02));
    buildCityStreets(stage, car);
  }, roof);
