import * as THREE from 'three';
import { ball, box, DARK, live, mat, mesh, tube, WOOD } from './houseKit.js';
import { fan, gauge, trio, type Stage } from './stageKit.js';

const STEEL = mat('#8d979e', 0.35, 0.7);
const GLASS = { transparent: true, opacity: 0.28, roughness: 0.05, depthWrite: false } as const;

/** A parte da cidade que chegou depois: ônibus, vaga, lixeira, padaria, escola, água e ar. */
export function buildCityStreets(stage: Stage, car: (color: string) => THREE.Group): void {
  const { root, add, each, led, lamp, drops, puffs, person } = stage;

  // Poste de luz, que balança se alguém bate
  const pole = add(new THREE.Group());
  pole.position.set(-3.05, 0, 0.18);
  pole.add(box([0.5, 0.07, 0.18], [0, 2.53, 0.17], mat('#f1ead2', 0.3), 0.02), tube(0.05, 1.1, [0, 1.6, 0], mat(DARK)));
  each(({ fx, t }) => {
    const hit = fx('posteBate', 6);
    pole.rotation.z = Math.sin(t * 26) * 0.05 * hit;
    return hit > 0.03;
  });
  lamp('posteLuz', [-3.05, 2.42, 0.38], '#ffe2a0', 12);

  // Vaga com placa e carregador
  for (const [x, z, w, d] of [[1.55, -1.12, 1.7, 0.05], [0.72, -0.72, 0.05, 0.85], [2.38, -0.72, 0.05, 0.85]] as const) root.add(box([w, 0.015, d], [x, 0.0, z], mat('#f4f4f0')));
  root.add(box([1.62, 0.012, 0.85], [1.55, -0.006, -0.72], mat('#6b7178', 0.95)));
  const parked = add(car('#3f7fb8'));
  parked.position.set(1.55, 0, -0.72);
  each(({ fx }) => {
    const here = fx('carroVaga', 3);
    parked.visible = here > 0.03;
    parked.position.z = -0.72 + (1 - here) * 1.5;
  });
  root.add(tube(0.03, 1.2, [0.6, 0.6, -0.95], STEEL), box([0.34, 0.24, 0.06], [0.6, 1.28, -0.95], mat('#1f2429'), 0.02));
  led('vagaLivre', [0.52, 1.28, -0.9], '#35e06b', 0.055);
  led('vagaOcupada', [0.68, 1.28, -0.9], '#ff3b2e', 0.055);
  root.add(box([0.26, 0.85, 0.2], [2.55, 0.43, -1.0], mat('#eef2f4', 0.4), 0.04), box([0.16, 0.2, 0.02], [2.55, 0.66, -0.89], mat('#1f2429')));
  led('carregadorLiga', [2.55, 0.42, -0.88], '#37d6c0', 0.06);

  // Lixeira com tampa que abre
  root.add(box([0.44, 0.68, 0.4], [0.25, 0.36, 2.78], mat('#3f8f5a', 0.5), 0.04));
  const lid = add(new THREE.Group());
  lid.position.set(0.25, 0.72, 2.58);
  lid.add(box([0.48, 0.05, 0.44], [0, 0, 0.2], mat('#2f6f45', 0.5), 0.015));
  const trash = add(ball(0.19, [0.25, 0.5, 2.78], mat('#4a4f55', 0.6)));
  each(({ dev, fx }) => {
    const full = fx('lixoRua', 3);
    trash.position.y = 0.4 + full * 0.34;
    lid.rotation.x = -Math.min(1, dev('tampaLixo', 5) / 90) * 1.2 - Math.max(0, full - 0.6) * 0.7;
  });

  // Ponto de ônibus, quem espera e o ônibus
  root.add(box([1.5, 0.06, 0.6], [-6.0, 1.8, 2.8], mat('#3f6ea8', 0.4), 0.02), box([1.2, 0.06, 0.26], [-6.0, 0.4, 2.9], mat(WOOD), 0.02));
  for (const x of [-6.68, -5.32]) root.add(box([0.06, 1.78, 0.06], [x, 0.89, 3.0], STEEL));
  lamp('luzPonto', [-6.0, 1.7, 2.8], '#fff0c8', 6);
  const waiting = ['#c9504a', '#5a9a6a'].map((c) => person(c));
  each(({ fx }) => {
    const n = fx('passageiro', 6);
    waiting.forEach((p, i) => {
      p.visible = n > i + 0.5;
      p.position.set(-6.25 + i * 0.5, 0.02, 2.62);
    });
  });
  const bus = add(new THREE.Group());
  bus.add(box([2.5, 0.92, 0.74], [0, 0.72, 0], mat('#e0a530', 0.4), 0.08), box([2.3, 0.34, 0.76], [0, 0.88, 0], mat('#2c3f4e', 0.15), 0.02), box([2.52, 0.08, 0.75], [0, 0.42, 0], mat('#f4f1e6')));
  for (const x of [-0.8, 0.8]) for (const z of [-0.33, 0.33]) bus.add(tube(0.2, 0.12, [x, 0.2, z], mat('#24272b')).rotateX(Math.PI / 2));
  each(({ fx, has }) => {
    const at = fx('onibus', 2, true);
    bus.visible = has('onibus') && at > 0.02;
    bus.position.set(-8.2 + at * 2.4, 0.02, 1.85);
  });

  // Bicicletário
  for (let i = 0; i < 3; i++) root.add(mesh(new THREE.TorusGeometry(0.2, 0.02, 8, 20, Math.PI), STEEL, [3.55 + i * 0.24, 0.02, -0.75]));
  const bike = add(new THREE.Group());
  bike.position.set(3.85, 0, -0.3);
  for (const x of [-0.3, 0.3]) bike.add(mesh(new THREE.TorusGeometry(0.19, 0.02, 8, 24), mat('#22262a'), [x, 0.21, 0]));
  const bar = (a: [number, number], b: [number, number]) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const m = box([len, 0.035, 0.035], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], mat('#d8574a', 0.4));
    m.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]);
    return m;
  };
  bike.add(bar([-0.3, 0.21], [-0.1, 0.5]), bar([-0.1, 0.5], [0.22, 0.52]), bar([0.02, 0.21], [0.22, 0.52]), bar([-0.3, 0.21], [0.02, 0.21]), bar([0.3, 0.21], [0.22, 0.6]), box([0.16, 0.04, 0.07], [-0.12, 0.55, 0], mat(DARK)), box([0.04, 0.04, 0.28], [0.22, 0.61, 0], mat(DARK)));
  each(({ fx }) => {
    const here = fx('bicis', 4);
    bike.visible = here > 0.03;
    bike.position.z = -0.3 + (1 - here) * 0.6;
  });

  // Canteiro
  root.add(box([1.3, 0.24, 0.36], [2.3, 0.12, 2.8], mat('#9a9f9c')), box([1.2, 0.04, 0.28], [2.3, 0.25, 2.8], mat('#5a3d28', 1)));
  const leaves = live('#4f9a4a');
  const petals = live('#f0c440');
  for (let i = 0; i < 5; i++) add(ball(0.12, [1.86 + i * 0.22, 0.34, 2.8], leaves)), add(ball(0.05, [1.86 + i * 0.22, 0.47, 2.84], petals));
  each(({ fx }) => {
    const dry = fx('canteiroSeco', 3);
    leaves.color.set('#4f9a4a').lerp(new THREE.Color('#a08a4c'), dry);
    petals.color.set('#f0c440').lerp(new THREE.Color('#8a6a48'), dry);
  });
  drops(24, '#9fd8f2', ({ dev }) => dev('regaCanteiro', 8) > 0.5, ([a, b, c], t) => {
    const y = 0.95 - ((c + t * 1.6) % 1) * 0.6;
    return [[1.75 + a * 1.1, y, 2.72 + b * 0.16], [1.75 + a * 1.1, y + 0.08, 2.72 + b * 0.16]];
  });

  // Alto dos prédios: caixa d'água, mastro do ar e fumaça
  root.add(tube(0.42, 0.55, [-3.85, 3.33, -2.35], mat('#3d7fa6', 0.4)), box([0.15, 0.48, 0.04], [-3.85, 3.33, -1.93], mat('#22343f')));
  gauge(stage, [-3.85, 3.12, -1.91], [0.09, 0.42, 0.04], '#58c1f2', 'caixaPredio', 0.7);
  drops(18, '#8fd0f0', ({ dev }) => dev('bombaPredio', 7) > 0.5, ([a, b], t) => {
    const q = (a + t * 1.7) % 1;
    const y = 3.4 + Math.sin(q * Math.PI) * 0.45 + (b - 0.5) * 0.05;
    return [[-3.3 - q * 0.5, y, -2.2], [-3.34 - q * 0.5, y + 0.03, -2.2]];
  });
  root.add(box([0.24, 0.24, 0.24], [-3.28, 3.14, -2.2], mat('#2f6f9b', 0.4, 0.3), 0.03));
  led('bombaPredio', [-3.28, 3.14, -2.05], '#58c1f2', 0.05);
  root.add(tube(0.025, 0.85, [-0.95, 3.05, -2.1], STEEL), box([0.24, 0.16, 0.16], [-0.95, 3.0, -2.05], mat('#eef2f4', 0.4), 0.03));
  puffs(22, '#8d8874', 0.26, ({ fx }) => fx('arCidade', 2), (seed, q) => [-4.6 + seed * 8, 2.9 + Math.sin(seed * 40) * 0.5 + q * 0.2, -1.2 + Math.cos(seed * 70) * 0.6], 0.4, 0.15);

  // Padaria: forno, fumaça e exaustor. Loja: vitrine, porta de aço e ladrão
  root.add(box([0.4, 0.4, 0.06], [-4.35, 1.25, -1.68], mat(DARK), 0.02));
  fan(stage, [-4.35, 1.25, -1.63], 'ventPadaria', 0.17);
  puffs(12, '#6b6f74', 0.13, ({ fx }) => fx('fumacaPadaria', 3), (seed, q) => [-4.1 + seed * 0.6, 0.9 + q * 1.1, -1.35 + q * 0.2], 0.55, 0.4);
  root.add(box([0.9, 0.58, 0.04], [-2.3, 0.42, -1.66], mat('#24414e', 0.15)));
  lamp('luzVitrine', [-2.3, 0.62, -1.55], '#ffd890', 4);
  const shutter = add(box([0.94, 1, 0.05], [-2.3, 0.4, -1.6], mat('#a9b3b9', 0.4, 0.5)));
  each(({ dev }) => {
    const down = Math.min(1, dev('portaLoja', 5) / 90);
    shutter.visible = down > 0.03;
    shutter.scale.y = Math.max(0.02, down * 0.68);
    shutter.position.y = 0.75 - (down * 0.68) / 2;
  });
  const thief = person('#2b2f36');
  thief.add(box([0.27, 0.08, 0.27], [0, 1.5, 0], mat('#15181c'), 0.03));
  each(({ fx }) => {
    const near = fx('ladrao', 4);
    thief.visible = near > 0.03;
    thief.position.set(-1.7 - near * 0.45, 0.02, -1.0);
    thief.rotation.y = Math.PI;
  });

  // Esgoto: tampa, gás e bomba
  root.add(tube(0.26, 0.02, [-5.0, 0.028, 1.35], mat('#2b2f33', 0.6, 0.4)), mesh(new THREE.TorusGeometry(0.26, 0.02, 6, 28), STEEL, [-5.0, 0.03, 1.35]).rotateX(Math.PI / 2));
  puffs(12, '#a7b46a', 0.1, ({ fx }) => fx('gasBueiro', 3), (seed, q) => [-5.0 + Math.sin(seed * 30) * 0.15, 0.1 + q * 1.1, 1.35], 0.55, 0.45);
  root.add(box([0.3, 0.42, 0.26], [-4.45, 0.21, 2.75], mat('#d8803a', 0.5), 0.03));
  led('bombaBueiro', [-4.45, 0.36, 2.9], '#58c1f2', 0.05);
  drops(18, '#7fb7c9', ({ dev }) => dev('bombaBueiro', 7) > 0.5, ([a, b], t) => {
    const q = (a + t * 1.6) % 1;
    const y = 0.4 + Math.sin(q * Math.PI) * 0.35 + b * 0.04;
    return [[-4.6 - q * 0.55, y, 2.8], [-4.64 - q * 0.55, y + 0.03, 2.8]];
  });

  // Cano que estoura na calçada
  drops(34, '#a9dcf5', ({ fx }) => fx('canoFurado', 5) > 0.3, ([a, b, c], t) => {
    const q = (c + t * 1.3) % 1;
    const angle = a * Math.PI * 2;
    const y = 0.05 + Math.sin(q * Math.PI) * (0.6 + b * 0.5);
    return [[-0.35 + Math.cos(angle) * q * 0.45, y, 0.1 + Math.sin(angle) * q * 0.25], [-0.35 + Math.cos(angle) * q * 0.47, y + 0.07, 0.1 + Math.sin(angle) * q * 0.26]];
  });

  // Escola: painel solar que gira, portão e alunos
  const panel = add(new THREE.Group());
  panel.position.set(1.2, 2.15, -2.3);
  panel.add(box([1.1, 0.05, 0.62], [0, 0, 0], mat('#1d3a63', 0.2, 0.3), 0.01));
  for (let i = 0; i < 4; i++) panel.add(box([0.015, 0.055, 0.6], [-0.33 + i * 0.22, 0, 0], mat('#c3ccd2')));
  root.add(box([0.08, 0.22, 0.08], [1.2, 2.02, -2.3], STEEL));
  each(({ dev }) => void (panel.rotation.set(0.5, 0, 0.45 - Math.min(1, dev('painelGira', 3) / 90) * 0.9)));
  const gate = add(new THREE.Group());
  gate.position.set(1.72, 0, -1.54);
  for (let i = 0; i < 5; i++) gate.add(box([0.035, 0.85, 0.035], [0.05 + i * 0.17, 0.46, 0], mat('#e8c23a', 0.4)));
  for (const y of [0.15, 0.8]) gate.add(box([0.76, 0.04, 0.04], [0.38, y, 0], mat('#e8c23a', 0.4)));
  each(({ dev }) => void (gate.rotation.y = -(Math.min(90, dev('portaoEscola', 4)) / 90) * 1.3));
  const kids = ['#e05f4a', '#4a7fd0'].map((c) => person(c));
  kids.forEach((k) => k.scale.setScalar(0.72));
  each(({ fx }) => {
    const n = fx('alunos', 5);
    kids.forEach((k, i) => {
      k.visible = n > i + 0.5;
      k.position.set(2.85 + i * 0.36, 0.0, -1.1 + i * 0.12);
    });
  });

  // Travessia: luz da faixa e botão que treme
  lamp('luzFaixa', [-0.6, 1.9, 2.6], '#f4fbff', 9);
  root.add(tube(0.03, 1.9, [-0.6, 0.95, 2.72], mat(DARK)));
  const knob = add(ball(0.05, [-1.95, 1.12, 2.78], live('#ff8a3a', { emissive: '#ff8a3a', emissiveIntensity: 0.2 })));
  each(({ dev, t }) => {
    const on = dev('botaoTreme', 12);
    knob.position.x = -1.95 + Math.sin(t * 60) * 0.02 * on;
    (knob.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.2 + on * 3;
    return on > 0.03;
  });
  trio(stage, [-0.45, 1.55, -0.2], ['cidVerde', 'cidAmarelo', 'cidVermelho']);
  root.add(tube(0.03, 1.45, [-0.45, 0.72, -0.24], STEEL));
  add(box([0.5, 0.02, 0.5], [-6.0, 1.84, 2.8], new THREE.MeshStandardMaterial({ color: '#cfeaf3', ...GLASS })));
}
