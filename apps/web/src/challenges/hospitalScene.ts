import * as THREE from 'three';
import { ball, box, DARK, live, mat, mesh, tube } from './houseKit.js';
import type { House } from './houseScene.js';
import { buildHospitalWard } from './hospitalWard.js';
import { buildStage, tree } from './stageKit.js';

const PALE = '#e9f0f1';
const BLUE = '#3d86a8';

function bed(root: THREE.Group, x: number, z: number): void {
  const metal = mat('#c3ccd2', 0.35, 0.6);
  root.add(box([0.9, 0.09, 1.9], [x, 0.5, z], metal, 0.02), box([0.86, 0.16, 1.84], [x, 0.62, z], mat('#f7f9fa'), 0.06), box([0.62, 0.13, 0.36], [x, 0.76, z - 0.66], mat('#ffffff'), 0.06), box([0.88, 0.15, 1.12], [x, 0.7, z + 0.34], mat('#8fc4cf', 0.95), 0.05), box([0.9, 0.55, 0.05], [x, 0.78, z - 0.95], metal, 0.02), box([0.9, 0.32, 0.05], [x, 0.66, z + 0.95], metal, 0.02));
  for (const dx of [-0.38, 0.38]) for (const dz of [-0.8, 0.8]) root.add(tube(0.03, 0.46, [x + dx, 0.24, z + dz], metal));
}

const roof = (x: number, z: number): number => (x > -4.7 && x < 5.2 && z > -2.1 ? (z < -0.35 ? 3 : 5.2) : x < -4.7 && z > -2.1 && z < 0.4 ? 2.3 : 0);

export const buildHospital = (): House =>
  buildStage((stage) => {
    const { root, add, each, led, lamp, siren, puffs, drops, person } = stage;
    root.add(box([14.3, 0.12, 6.4], [0.15, -0.07, -0.1], mat('#8aa77a', 0.95), 0.06), box([9.9, 0.1, 3.7], [0.2, 0.02, -0.2], mat('#c9ced1')));
    for (let i = 0; i < 16; i++) for (let j = 0; j < 6; j++) root.add(box([0.6, 0.02, 0.58], [-4.42 + i * 0.615, 0.08, -1.7 + j * 0.6], mat((i + j) % 2 ? '#dfe7ea' : '#d2dde1', 0.35)));
    // Paredes, com faixa azul
    root.add(box([9.9, 2.55, 0.12], [0.2, 1.33, -2.05], mat(PALE)), box([9.8, 0.12, 0.02], [0.2, 1.0, -1.98], mat(BLUE)));
    for (const x of [-4.75, 5.15]) root.add(box([0.12, 2.55, x < 0 ? 1.0 : 3.5], [x, 1.33, x < 0 ? -1.55 : -0.3], mat('#dbe5e8')));
    root.add(box([0.12, 0.5, 1.7], [-4.75, 0.3, 0.6], mat('#dbe5e8')));
    root.add(box([0.1, 2.55, 1.9], [-1.32, 1.33, -1.1], mat('#dbe5e8')), box([0.1, 0.4, 0.8], [-1.32, 2.4, 0.25], mat('#dbe5e8')), box([0.12, 2.1, 0.08], [-1.32, 1.1, 0.62], mat(BLUE)));
    // Letreiro com cruz no telhado
    root.add(box([10.1, 0.12, 1.7], [0.2, 2.66, -1.35], mat('#b9c6cc')), box([1.0, 0.9, 0.14], [0.2, 3.2, -0.75], mat('#ffffff'), 0.04), box([0.62, 0.2, 0.05], [0.2, 3.2, -0.66], mat('#d83a34')), box([0.2, 0.62, 0.05], [0.2, 3.2, -0.66], mat('#d83a34')));

    // Quarto
    bed(root, -2.95, -0.8);
    root.add(ball(0.13, [-2.95, 0.92, -1.42], mat('#c08a66', 0.8)));
    root.add(tube(0.02, 1.85, [-3.62, 1.0, -1.35], mat('#c3ccd2', 0.3, 0.7)), box([0.75, 0.03, 0.03], [-3.32, 1.93, -1.35], mat('#c3ccd2', 0.3, 0.7)));
    add(mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.36, 18), new THREE.MeshStandardMaterial({ color: '#e8f6fb', transparent: true, opacity: 0.35, roughness: 0.05, depthWrite: false }), [-3.02, 1.7, -1.35], false));
    const serum = add(tube(0.075, 0.32, [-3.02, 1.7, -1.35], mat('#63c3e0', 0.1), 0.09));
    each(({ fx, has }) => {
      const level = Math.max(0.02, has('soro') ? fx('soro', 2) : 0.8);
      serum.scale.y = level;
      serum.position.y = 1.54 + level * 0.16;
    });
    root.add(tube(0.008, 0.72, [-3.02, 1.17, -1.33], mat('#d7e8ee')));
    root.add(box([0.52, 0.36, 0.07], [-4.05, 1.55, -1.93], mat(DARK), 0.02));
    for (let i = 0; i < 9; i++) root.add(box([0.045, [0.02, 0.02, 0.05, 0.2, 0.08, 0.02, 0.03, 0.02, 0.02][i], 0.01], [-4.25 + i * 0.05, 1.55, -1.885], new THREE.MeshBasicMaterial({ color: '#4be08a' })));
    root.add(box([0.36, 0.7, 0.4], [-3.95, 0.45, -1.0], mat('#ffffff'), 0.03), ball(0.08, [-3.95, 0.86, -1.0], mat('#e9a13b')));
    root.add(box([0.26, 0.2, 0.06], [-1.75, 2.35, -1.95], mat('#ffffff'), 0.02));
    led('luzQuarto', [-1.75, 2.35, -1.9], '#ff3b2e', 0.09);
    const hand = add(new THREE.Group());
    hand.add(box([0.09, 0.09, 0.5], [0, 0, 0], mat('#c08a66', 0.8), 0.04));
    each(({ fx }) => {
      const up = fx('chamando', 8);
      hand.position.set(-2.5, 0.82 + up * 0.08, -0.7 + up * 0.12);
    });
    const nurse = person('#3aa38c');
    each(({ fx, has }) => {
      const at = fx('enfermeira', 2.5);
      nurse.visible = has('enfermeira');
      nurse.position.set(-0.55 - at * 1.35, 0.09, 0.45 + at * 0.1);
      nurse.rotation.y = -Math.PI / 2;
    });
    siren([-0.55, 2.3, -1.93]);

    // Corredor: álcool em gel, geladeira de vacinas e balcão
    root.add(box([0.24, 0.44, 0.16], [-0.75, 1.5, -1.9], mat('#ffffff', 0.4), 0.03), box([0.12, 0.2, 0.02], [-0.75, 1.55, -1.81], mat('#7fd0e8', 0.1)), box([0.3, 0.03, 0.26], [-0.75, 0.95, -1.84], mat('#c3ccd2', 0.4)));
    drops(14, '#8adcf0', ({ dev }) => dev('bombaGel', 14) > 0.5, ([a, b], t) => {
      const y = 1.27 - ((a + t * 2.2) % 1) * 0.28;
      return [[-0.75 + (b - 0.5) * 0.03, y, -1.8], [-0.75 + (b - 0.5) * 0.03, y + 0.05, -1.8]];
    });
    const visitor = person('#c9504a');
    const palm = add(box([0.12, 0.07, 0.55], [-0.75, 1.0, -1.5], mat('#b97f5a', 0.8), 0.03));
    each(({ fx, has }) => {
      const near = fx('mao', 5);
      visitor.visible = has('mao');
      palm.visible = near > 0.4;
      visitor.position.set(-0.6 + (1 - near) * 0.25, 0.09, -0.9 + (1 - near) * 0.8);
      visitor.rotation.y = Math.PI;
    });
    root.add(box([0.86, 1.7, 0.6], [0.75, 0.95, -1.7], mat('#f5f8f9', 0.3), 0.03), box([0.76, 1.3, 0.02], [0.75, 1.05, -1.395], mat('#2d4a5c', 0.2)));
    for (const y of [0.75, 1.15, 1.55]) {
      root.add(box([0.72, 0.02, 0.08], [0.75, y, -1.36], mat('#b9c6cf', 0.3)));
      for (let i = 0; i < 6; i++) root.add(tube(0.035, 0.13, [0.47 + i * 0.11, y + 0.075, -1.35], mat(i % 2 ? '#e8f0f2' : '#f0c4b8', 0.3)), tube(0.036, 0.03, [0.47 + i * 0.11, y + 0.155, -1.35], mat('#c94a42', 0.4)));
    }
    const glass = add(new THREE.Group());
    glass.position.set(0.34, 1.05, -1.28);
    glass.add(box([0.82, 1.42, 0.04], [0.41, 0, 0], new THREE.MeshStandardMaterial({ color: '#cfeaf3', transparent: true, opacity: 0.3, roughness: 0.05, depthWrite: false })), box([0.05, 0.4, 0.05], [0.76, 0, 0.04], mat('#8f9aa2', 0.3, 0.7)));
    const warm = live('#5b8fb0', { emissive: '#ff5a2a', emissiveIntensity: 0 });
    add(box([0.5, 0.1, 0.02], [0.75, 1.72, -1.385], warm));
    each(({ fx }) => {
      glass.rotation.y = -fx('vacinaAberta', 5) * 1.8;
      warm.emissiveIntensity = fx('vacinaQuente', 2) * 2;
    });
    puffs(8, '#e6f7ff', 0.08, ({ fx }) => fx('vacinaAberta', 5), (seed, q) => [0.45 + seed * 0.6, 1.4 - q * 0.9, -1.1 + q * 0.3], 0.4, 0.5);
    root.add(box([0.22, 0.2, 0.06], [0.75, 2.05, -1.95], mat('#ffffff'), 0.02));
    led('avisoVacina', [0.75, 2.05, -1.9], '#ffc62e', 0.08);
    root.add(box([1.5, 0.95, 0.45], [0.35, 0.55, 0.95], mat(BLUE, 0.6), 0.04), box([1.6, 0.06, 0.55], [0.35, 1.05, 0.95], mat('#f4f6f7', 0.3), 0.02), box([0.42, 0.28, 0.04], [0.55, 1.25, 0.85], mat(DARK), 0.015));

    // Isolamento: antecâmara com duas portas e exaustor
    const wall = new THREE.MeshStandardMaterial({ color: '#bfe3ea', transparent: true, opacity: 0.26, roughness: 0.05, depthWrite: false });
    add(box([0.05, 2.3, 2.2], [3.0, 1.2, -0.9], wall));
    add(box([0.05, 2.3, 1.7], [1.72, 1.2, -1.15], wall));
    for (const [x, z] of [[1.72, -0.28], [1.72, 0.55], [3.0, 0.2]] as const) root.add(box([0.09, 2.35, 0.09], [x, 1.23, z], mat(BLUE)));
    root.add(box([0.09, 0.09, 0.9], [1.72, 2.38, 0.13], mat(BLUE)), box([1.35, 0.09, 0.09], [2.36, 2.38, 0.2], mat(BLUE)));
    const slide = add(box([0.05, 2.1, 0.8], [1.72, 1.15, 0.13], new THREE.MeshStandardMaterial({ color: '#5fb8cf', transparent: true, opacity: 0.6, roughness: 0.1 })));
    each(({ dev }) => void (slide.position.z = 0.13 - Math.min(1, dev('portaIsolamento', 5) / 90) * 0.78));
    bed(root, 4.1, -0.8);
    root.add(ball(0.13, [4.1, 0.92, -1.42], mat('#8a5a3c', 0.8)));
    const fan = add(new THREE.Group());
    fan.position.set(2.36, 1.85, -1.9);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 2;
      const blade = box([0.12, 0.26, 0.012], [0, 0.14, 0], mat('#4f6470', 0.5), 0.005);
      blade.rotation.y = 0.45;
      arm.add(blade);
      fan.add(arm);
    }
    root.add(mesh(new THREE.TorusGeometry(0.31, 0.025, 8, 36), mat('#9fb0b8', 0.35, 0.7), [2.36, 1.85, -1.92]));
    each(({ dev, dt }) => {
      const on = dev('exaustorIsolamento', 6);
      fan.rotation.z -= on * dt * 22;
      return on > 0.02;
    });
    puffs(10, '#d8f3f8', 0.06, ({ dev }) => dev('exaustorIsolamento', 6), (seed, q) => [2.36 + Math.cos(seed * 40) * 0.4 * (1 - q), 0.7 + ((seed * 7) % 1) * 0.9 + q * 0.4, -0.2 - q * 1.6], 0.5, 0.7);
    root.add(box([0.22, 0.2, 0.08], [2.36, 2.55, 0.24], mat('#ffffff'), 0.02));
    led('luzIsolamento', [2.36, 2.55, 0.3], '#ff3b2e', 0.08);
    const doctor = person('#4f7fb8');
    each(({ fx, has }) => {
      const at = fx('visitante', 3);
      doctor.visible = has('visitante');
      doctor.position.set(1.15 + at * 1.2, 0.09, at > 0.3 && at < 0.9 ? 0.15 : 0.35 - at * 0.6);
      doctor.rotation.y = Math.PI / 2;
    });

    // Rampa da ambulância, com cobertura, cancela e maca
    root.add(box([1.95, 0.03, 6.2], [-5.85, 0.0, -0.1], mat('#565c62')), box([2.1, 0.1, 2.3], [-5.85, 2.25, -0.95], mat('#d83a34'), 0.03));
    for (const z of [-2.0, 0.1]) root.add(box([0.09, 2.2, 0.09], [-6.8, 1.1, z], mat('#c3ccd2')));
    root.add(box([0.09, 2.2, 0.09], [-4.88, 1.1, 0.1], mat('#c3ccd2')), box([0.2, 1.0, 0.2], [-4.85, 0.5, 1.05], mat('#e8b13a'), 0.03));
    const gate = add(new THREE.Group());
    gate.position.set(-4.85, 0.95, 1.05);
    for (let i = 0; i < 8; i++) gate.add(box([0.24, 0.08, 0.05], [-0.14 - i * 0.24, 0, 0], mat(i % 2 ? '#ffffff' : '#d83a34')));
    each(({ dev }) => void (gate.rotation.z = -(Math.min(90, dev('cancelaRampa', 5)) * Math.PI) / 180));
    const van = add(new THREE.Group());
    van.add(box([1.0, 1.0, 1.55], [0, 0.78, 0.1], mat('#ffffff', 0.4), 0.06), box([1.0, 0.62, 0.5], [0, 0.58, -0.88], mat('#ffffff', 0.4), 0.08), box([0.86, 0.34, 0.05], [0, 1.0, -0.72], mat('#31485a', 0.15)), box([1.02, 0.14, 1.95], [0, 0.6, -0.08], mat('#d83a34')));
    const flash = [live('#8a2a25', { emissive: '#ff3b2e' }), live('#254a8a', { emissive: '#3b7bff' })];
    flash.forEach((m, i) => van.add(box([0.3, 0.1, 0.14], [i ? 0.22 : -0.22, 1.33, -0.5], m, 0.02)));
    for (const x of [-0.46, 0.46]) for (const z of [-0.68, 0.62]) van.add(tube(0.2, 0.14, [x, 0.2, z], mat('#24272b')).rotateZ(Math.PI / 2));
    each(({ fx, has, t }) => {
      // 0 na rua, 1 na cancela, 2 embaixo da cobertura
      const at = fx('ambulancia', 2, true);
      van.visible = has('ambulancia') && at > 0.02;
      van.position.set(-5.85, 0, at < 1 ? 3.6 - at * 1.35 : 2.25 - (at - 1) * 3);
      flash.forEach((m, i) => (m.emissiveIntensity = Math.sin(t * 9) * (i ? 1 : -1) > 0 ? 3 : 0));
      return van.visible;
    });
    const stretcher = add(new THREE.Group());
    stretcher.add(box([1.3, 0.08, 0.5], [0, 0.55, 0], mat('#c3ccd2', 0.35, 0.6), 0.02), box([1.26, 0.12, 0.48], [0, 0.64, 0], mat('#f2b63c'), 0.05), ball(0.11, [-0.5, 0.78, 0], mat('#c08a66')), box([0.75, 0.13, 0.4], [0.1, 0.74, 0], mat('#ffffff'), 0.05));
    for (const x of [-0.5, 0.5]) stretcher.add(box([0.04, 0.5, 0.4], [x, 0.3, 0], mat('#8f9aa2', 0.4, 0.6)));
    each(({ fx, has }) => {
      const at = fx('maca', 2.5, true);
      stretcher.visible = has('maca') && at > 0.02;
      stretcher.position.set(-5.6 + at * 1.35, 0.06, -0.35);
    });
    lamp('luzUrgencia', [-5.85, 2.1, 0.0], '#d9ffe6', 10);
    tree(root, 6.4, -1.9, 1.3);
    tree(root, 6.3, 1.7, 1.0);
    root.add(box([1.5, 0.08, 0.4], [2.9, 0.42, 2.35], mat('#a9744a'), 0.02));
    for (const x of [2.35, 3.45]) root.add(box([0.08, 0.4, 0.36], [x, 0.2, 2.35], mat(DARK)));
    buildHospitalWard(stage);
  }, roof);
