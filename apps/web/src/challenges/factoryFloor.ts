import * as THREE from 'three';
import { ball, box, DARK, live, mat, mesh, tube } from './houseKit.js';
import { fan, gauge, trio, type Stage } from './stageKit.js';

const STEEL = mat('#8d979e', 0.35, 0.7);
const YELLOW = '#f2b92f';

/** A parte da fábrica que chegou depois: tanque, forno, elevador, braço robô, empilhadeira, gás e quadro de força. */
export function buildFactoryFloor(stage: Stage): void {
  const { root, add, each, led, lamp, drops, puffs, person } = stage;

  // Tanque de água, com visor e bomba
  root.add(tube(0.5, 1.5, [-2.55, 0.95, -2.0], mat('#4d8fb0', 0.35, 0.3)), box([0.16, 1.2, 0.05], [-2.55, 0.95, -1.49], mat('#1f2e38')));
  for (const x of [-2.9, -2.2]) root.add(box([0.09, 0.24, 0.5], [x, 0.12, -2.0], STEEL));
  gauge(stage, [-2.55, 0.38, -1.46], [0.1, 1.12, 0.04], '#58c1f2', 'tanqueFab', 0.7);
  root.add(box([0.3, 0.3, 0.3], [-1.95, 0.17, -1.45], mat('#d8803a', 0.5), 0.03), tube(0.04, 1.5, [-1.98, 1.05, -1.75], STEEL));
  led('bombaTanque', [-1.95, 0.22, -1.29], '#58c1f2', 0.055);
  drops(16, '#8fd0f0', ({ dev }) => dev('bombaTanque', 7) > 0.5, ([a, b], t) => {
    const q = (a + t * 1.7) % 1;
    const y = 1.8 + Math.sin(q * Math.PI) * 0.28 + b * 0.04;
    return [[-1.98 - q * 0.5, y, -1.8], [-2.02 - q * 0.5, y + 0.03, -1.8]];
  });

  // Forno: a boca acende e solta calor
  const mouth = live('#2a1a14', { emissive: '#ff6a1f', emissiveIntensity: 0 });
  root.add(box([1.1, 1.5, 0.95], [-1.05, 0.75, -2.0], mat('#a34d3a', 0.8), 0.04), box([0.24, 1.1, 0.24], [-0.75, 2.0, -2.2], mat('#7d3b2d', 0.8)));
  add(box([0.72, 0.5, 0.05], [-1.05, 0.85, -1.51], mouth));
  each(({ dev, fx }) => void (mouth.emissiveIntensity = Math.max(dev('fornoLiga', 4) * 1.4, fx('fornoQuente', 2) * 2.6)));
  led('fornoLiga', [-1.45, 1.32, -1.5], '#ff8a3a', 0.05);
  puffs(8, '#ffb27a', 0.12, ({ fx }) => fx('fornoQuente', 2), (seed, q) => [-1.05 + Math.sin(seed * 40) * 0.3, 1.2 + q * 0.9, -1.35], 0.3, 0.45);

  // Fogo e chuveiros do teto
  puffs(14, '#ff7a26', 0.15, ({ fx }) => fx('fogoFab', 4), (seed, q) => [-1.05 + Math.sin(seed * 50) * 0.4, 0.3 + q * 1.3, -1.15 + Math.cos(seed * 30) * 0.15], 0.7, 0.9);
  root.add(tube(0.035, 5.4, [-1.6, 3.12, -1.0], mat('#c0392f', 0.4)).rotateZ(Math.PI / 2));
  for (const x of [-3.4, -2.2, -1.0, 0.2]) root.add(tube(0.05, 0.1, [x, 3.05, -1.0], STEEL));
  drops(70, '#a9dcf5', ({ dev }) => dev('chuveiroFogo', 7) > 0.5, ([a, b, c], t) => {
    const x = -3.4 + Math.floor(a * 4) * 1.2;
    const q = (c + t * 1.6) % 1;
    const spread = (b - 0.5) * 0.9 * q;
    return [[x + spread, 3.0 - q * 2.1, -1.0], [x + spread, 3.09 - q * 2.1, -1.0]];
  });
  puffs(18, '#b9a98e', 0.2, ({ fx }) => fx('poeiraFab', 2), (seed, q) => [-3.8 + seed * 6.5, 1.5 + Math.sin(seed * 40) * 0.4 + q * 0.7, -0.6 + Math.cos(seed * 70) * 0.5], 0.4, 0.15);

  // Goteira do telhado
  drops(8, '#a9dcf5', ({ fx }) => fx('goteiraFab', 5) > 0.3, ([a, , c], t) => {
    const q = (c + t * 0.9) % 1;
    const y = 3.0 - q * q * 2.9;
    return [[1.35 + a * 0.12, y, 1.0], [1.35 + a * 0.12, y + 0.1, 1.0]];
  });

  // Exaustor, luz do galpão e torre de luzes
  root.add(box([0.66, 0.66, 0.06], [-3.45, 2.75, -2.6], mat(DARK), 0.02));
  fan(stage, [-3.45, 2.75, -2.54], 'exaustorFab', 0.28);
  root.add(tube(0.02, 0.35, [0.7, 3.2, -0.9], mat(DARK)), mesh(new THREE.CylinderGeometry(0.07, 0.26, 0.18, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#37434b', side: THREE.DoubleSide }), [0.7, 3.0, -0.9]));
  lamp('luzGalpao', [0.7, 2.9, -0.9], '#fff0cf', 16);
  root.add(tube(0.03, 1.5, [-0.75, 0.75, 1.72], STEEL));
  trio(stage, [-0.75, 1.6, 1.72], ['fabVerde', 'fabAmarelo', 'fabVermelho']);

  // Célula do robô, com cerca e braço
  for (const [x, z, w, d] of [[-3.35, 2.75, 1.9, 0.04], [-4.3, 2.2, 0.04, 1.1]] as const) for (const y of [0.3, 0.62]) root.add(box([w, 0.05, d], [x, y, z], mat(YELLOW, 0.5)));
  for (const [x, z] of [[-4.3, 2.75], [-2.4, 2.75], [-4.3, 1.65]]) root.add(box([0.07, 0.72, 0.07], [x, 0.36, z], mat(YELLOW, 0.5)));
  root.add(tube(0.28, 0.3, [-3.4, 0.16, 1.95], mat(DARK)));
  const arm = add(new THREE.Group());
  arm.position.set(-3.4, 0.32, 1.95);
  const orange = mat('#e8702a', 0.4);
  const upper = box([0.17, 0.85, 0.17], [0.12, 0.42, 0], orange, 0.04);
  upper.rotation.z = -0.28;
  const fore = box([0.75, 0.14, 0.14], [0.55, 0.88, 0], orange, 0.04);
  arm.add(upper, ball(0.13, [0.24, 0.84, 0], mat(DARK)), fore, box([0.06, 0.2, 0.05], [0.9, 0.76, -0.06], STEEL), box([0.06, 0.2, 0.05], [0.9, 0.76, 0.06], STEEL));
  each(({ dev }) => void (arm.rotation.y = -0.5 + (dev('bracoRobo', 4) / 90) * 2.0));
  const visitor = person('#5a7fd0');
  each(({ fx, has }) => {
    const near = fx('visitanteFab', 4);
    visitor.visible = has('visitanteFab') && near > 0.03;
    visitor.position.set(-1.7 - near * 0.65, 0, 2.3);
    visitor.rotation.y = -Math.PI / 2;
  });

  // Empilhadeira e luz do corredor
  const lift = add(new THREE.Group());
  lift.add(box([0.95, 0.42, 0.62], [0, 0.42, 0], mat(YELLOW, 0.4), 0.05), box([0.3, 0.3, 0.6], [-0.32, 0.72, 0], mat(DARK), 0.04), box([0.62, 0.05, 0.62], [0, 1.45, 0], mat(DARK), 0.02), box([0.07, 1.4, 0.5], [0.56, 0.78, 0], STEEL));
  for (const [x, z] of [[-0.28, -0.27], [-0.28, 0.27], [0.28, -0.27], [0.28, 0.27]]) lift.add(box([0.04, 0.85, 0.04], [x, 1.02, z], mat(DARK)));
  for (const x of [-0.3, 0.32]) for (const z of [-0.3, 0.3]) lift.add(tube(0.17, 0.12, [x, 0.17, z], mat('#24272b')).rotateX(Math.PI / 2));
  for (const z of [-0.15, 0.15]) lift.add(box([0.55, 0.04, 0.08], [0.85, 0.22, z], STEEL));
  lift.add(box([0.5, 0.42, 0.5], [0.86, 0.46, 0], mat('#c1905a', 0.95), 0.02));
  each(({ fx, has }) => {
    const at = fx('empilhadeira', 2, true);
    lift.visible = has('empilhadeira') && at > 0.02;
    lift.position.set(-8 + at * 2.1, 0, 1.55);
  });
  lamp('luzCorredorFab', [-5.0, 2.2, 2.65], '#ffd27a', 9);
  root.add(tube(0.03, 2.1, [-5.0, 1.05, 2.72], mat(DARK)));

  // Relógio de ponto
  root.add(box([0.1, 1.15, 0.1], [-6.2, 0.57, 0.3], STEEL), box([0.34, 0.4, 0.12], [-6.2, 1.25, 0.32], mat('#e9edef', 0.4), 0.03), box([0.24, 0.13, 0.02], [-6.2, 1.33, 0.39], mat('#1f2e38')));

  // Elevador de carga
  for (const x of [3.25, 4.25]) root.add(box([0.08, 2.9, 0.08], [x, 1.45, -2.35], mat(YELLOW, 0.4)));
  root.add(box([1.1, 0.12, 0.12], [3.75, 2.92, -2.35], mat(YELLOW, 0.4)), box([1.0, 0.06, 0.8], [3.75, 0.03, -2.0], mat(DARK)));
  const deck = add(new THREE.Group());
  deck.position.set(3.75, 0.12, -2.0);
  const cargo = box([0.6, 0.5, 0.5], [0, 0.32, 0], mat('#b9834f', 0.95), 0.02);
  deck.add(box([0.92, 0.07, 0.72], [0, 0, 0], STEEL, 0.01), cargo);
  deck.add(cargo);
  each(({ dev, fx }) => {
    deck.position.y = 0.12 + Math.min(1, dev('elevador', 3) / 90) * 1.7;
    cargo.visible = fx('cargaElevador', 8) > 0.5;
  });

  // Cano de gás, válvula e quadro de força
  root.add(tube(0.05, 5.2, [-0.6, 2.28, -2.55], mat(YELLOW, 0.4)).rotateZ(Math.PI / 2), tube(0.05, 1.7, [0.75, 1.45, -2.55], mat(YELLOW, 0.4)), tube(0.08, 0.12, [0.75, 1.5, -2.55], STEEL));
  const wheel = add(new THREE.Group());
  wheel.position.set(0.75, 1.95, -2.42);
  wheel.add(mesh(new THREE.TorusGeometry(0.13, 0.025, 8, 28), mat('#c0392f', 0.4), [0, 0, 0]), box([0.25, 0.03, 0.03], [0, 0, 0], mat('#c0392f', 0.4)), box([0.03, 0.25, 0.03], [0, 0, 0], mat('#c0392f', 0.4)));
  each(({ dev }) => void (wheel.rotation.z = (Math.min(90, dev('valvulaGas', 5)) / 90) * Math.PI * 0.75));
  puffs(12, '#c5d86a', 0.1, ({ fx }) => fx('vazaGas', 3), (seed, q) => [0.75 + Math.sin(seed * 30) * 0.12 + q * 0.3, 1.5 + q * 0.9, -2.3 + q * 0.25], 0.5, 0.5);
  root.add(box([0.62, 0.9, 0.14], [1.75, 1.2, -2.5], mat('#c9d0d4', 0.4), 0.02), box([0.1, 0.2, 0.05], [1.75, 1.05, -2.42], mat('#d83a34', 0.4), 0.01));
  led('chaveGeral', [1.75, 1.45, -2.41], '#35e06b', 0.06);

  // Óleo no chão
  const oil = add(mesh(new THREE.CircleGeometry(0.55, 32), new THREE.MeshStandardMaterial({ color: '#1b1712', roughness: 0.08, metalness: 0.3 }), [4.75, 0.012, -0.5], false));
  oil.rotation.x = -Math.PI / 2;
  each(({ fx }) => {
    const spill = fx('oleo', 2);
    oil.visible = spill > 0.03;
    oil.scale.set(0.3 + spill * 0.7, (0.3 + spill * 0.7) * 0.7, 1);
  });

  // Compressor de ar
  const air = add(new THREE.Group());
  air.position.set(4.95, 0, 2.5);
  air.add(tube(0.24, 0.95, [0, 0.36, 0], mat('#c0392f', 0.4, 0.2)).rotateZ(Math.PI / 2), box([0.4, 0.24, 0.26], [-0.12, 0.7, 0], mat(DARK), 0.03));
  for (const x of [-0.3, 0.3]) air.add(box([0.07, 0.16, 0.36], [x, 0.08, 0], mat(DARK)));
  each(({ dev, t }) => {
    const on = dev('compressor', 6);
    air.position.y = Math.abs(Math.sin(t * 38)) * 0.012 * on;
    return on > 0.03;
  });
  led('compressor', [5.2, 0.68, 2.66], '#35e06b', 0.05);

  // Pulseira que treme no painel do operador
  const band = add(mesh(new THREE.TorusGeometry(0.08, 0.028, 10, 28), live('#00b0f0', { emissive: '#00b0f0', emissiveIntensity: 0.2 }), [0.65, 1.46, 1.5]));
  each(({ dev, t }) => {
    const on = dev('pulseiraFab', 12);
    band.position.x = 0.65 + Math.sin(t * 60) * 0.02 * on;
    (band.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.2 + on * 3;
    return on > 0.03;
  });
}
