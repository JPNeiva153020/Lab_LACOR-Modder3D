import * as THREE from 'three';
import { ball, box, DARK, live, mat, mesh, tube } from './houseKit.js';
import { fan, gauge, trio, type Stage } from './stageKit.js';

const WHITE = mat('#f6f9fa', 0.4);
const METAL = mat('#c3ccd2', 0.35, 0.6);
const BLUE = '#3d86a8';

/** A parte do hospital que chegou depois: leito, incubadora, remédios, sangue, oxigênio e energia. */
export function buildHospitalWard(stage: Stage): void {
  const { root, add, each, led, lamp, drops, puffs, person } = stage;

  // Paciente: levanta, cai, e o coração bate no monitor
  const patient = person('#9cc7d6');
  each(({ fx }) => {
    const up = fx('levanta', 4);
    const down = fx('caido', 5);
    patient.visible = up > 0.05 || down > 0.05;
    patient.position.set(-3.85, 0.1 + down * 0.16, 0.0 + down * 0.6);
    patient.rotation.set(-down * 1.5, Math.PI / 8, 0);
  });
  const pulse = add(ball(0.05, [-3.88, 1.66, -1.87], live('#4be08a', { emissive: '#4be08a', emissiveIntensity: 0 })));
  const chest = add(box([0.34, 0.07, 0.3], [-2.95, 0.8, -1.05], mat('#9cc7d6'), 0.03));
  each(({ fx }) => {
    const beat = fx('batida', 14);
    (pulse.material as THREE.MeshStandardMaterial).emissiveIntensity = beat * 4;
    pulse.scale.setScalar(0.7 + beat * 0.8);
    chest.position.y = 0.8 + beat * 0.035;
  });
  const rail = add(new THREE.Group());
  for (const y of [0, 0.16]) rail.add(box([0.04, 0.04, 1.1], [-3.43, y, -0.1], mat(BLUE, 0.4), 0.01));
  for (const z of [-0.6, 0.4]) rail.add(box([0.04, 0.3, 0.04], [-3.43, 0, z], mat(BLUE, 0.4)));
  each(({ dev }) => void (rail.position.y = 0.55 + Math.min(1, dev('grade', 5) / 90) * 0.42));
  const back = add(new THREE.Group());
  back.position.set(-2.95, 0.72, -0.72);
  back.add(box([0.8, 0.08, 0.62], [0, 0, -0.3], mat('#ffffff', 0.9), 0.03), ball(0.13, [0, 0.13, -0.46], mat('#c08a66', 0.8)), box([0.36, 0.12, 0.3], [0, 0.08, -0.18], mat('#9cc7d6'), 0.05));
  each(({ dev }) => {
    const lift = Math.min(1, dev('camaSobe', 4) / 90);
    back.visible = lift > 0.02;
    back.rotation.x = lift * 0.75;
  });
  lamp('luzCabeceira', [-2.35, 1.95, -1.85], '#ffe0a8', 5);
  led('pulseira', [-2.55, 0.86, -0.5], '#c77dff', 0.06);
  root.add(box([0.22, 0.3, 0.12], [-3.6, 1.25, -1.28], mat('#dfe7ea', 0.4), 0.02));
  drops(14, '#63c3e0', ({ dev }) => dev('bombaInfusao', 14) > 0.5, ([a, b], t) => {
    const y = 1.5 - ((a + t * 1.4) % 1) * 0.65;
    return [[-3.02 + (b - 0.5) * 0.02, y, -1.3], [-3.02 + (b - 0.5) * 0.02, y + 0.05, -1.3]];
  });
  puffs(12, '#ff9a6a', 0.09, ({ fx }) => fx('calorHosp', 3), (seed, q) => [-4.4 + seed * 2.8, 1.2 + q * 1.2, -1.2], 0.4, 0.35);
  puffs(12, '#7d8468', 0.12, ({ fx }) => fx('arRuim', 3), (seed, q) => [-4.4 + ((seed * 7) % 1) * 2.8, 1.0 + q * 0.7, -0.9], 0.4, 0.25);
  root.add(box([0.3, 0.26, 0.24], [-4.35, 0.95, -1.7], WHITE, 0.05), box([0.4, 0.75, 0.3], [-4.35, 0.45, -1.7], mat('#d5dfe3')));
  puffs(12, '#f2fcff', 0.09, ({ dev }) => dev('umidificador', 5), (seed, q) => [-4.35 + Math.sin(seed * 40) * 0.12 + q * 0.4, 1.12 + q * 0.8, -1.65], 0.55, 0.6);
  drops(16, '#8fd0f0', ({ fx }) => fx('goteira', 5) > 0.3, ([a, b], t) => {
    const y = 2.5 - ((a + t * 1.1) % 1) * 2.3;
    return [[-1.75 + (b - 0.5) * 0.06, y, -0.3], [-1.75 + (b - 0.5) * 0.06, y + 0.1, -0.3]];
  });
  const puddle = add(mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.015, 28), mat('#6fb4d6', 0.05), [-1.75, 0.1, -0.3], false));
  each(({ fx }) => {
    const wet = fx('goteira', 2);
    puddle.visible = wet > 0.03;
    puddle.scale.setScalar(Math.max(0.01, wet));
  });

  // Ondas de barulho no corredor
  const waves = Array.from({ length: 3 }, () => add(mesh(new THREE.TorusGeometry(0.2, 0.018, 6, 32), new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, depthWrite: false }), [-0.2, 1.75, 0.4], false)));
  each(({ fx, t }) => {
    const loud = fx('barulho', 6);
    waves.forEach((w, i) => {
      const p = (t * 1.2 + i / 3) % 1;
      w.visible = loud > 0.05;
      w.scale.setScalar(0.5 + p * 2.6 * loud);
      (w.material as THREE.MeshBasicMaterial).opacity = (1 - p) * loud;
    });
    return loud > 0.05;
  });
  trio(stage, [-0.05, 2.05, -1.95], ['hospVerde', 'hospAmarelo', 'hospVermelho']);

  // Teto: luzes comuns, que somem quando falta energia, e a de emergência
  const strip = live('#ffffff', { emissive: '#f3fbff', emissiveIntensity: 1.6 });
  for (const x of [-3.0, 0.2, 4.1]) add(box([0.9, 0.04, 0.1], [x, 2.52, -1.6], strip));
  each(({ fx }) => void (strip.emissiveIntensity = 1.6 * (1 - fx('semLuz', 8))));
  const dark = new THREE.MeshBasicMaterial({ color: '#0b1220', transparent: true, opacity: 0, depthWrite: false });
  const shade = add(mesh(new THREE.BoxGeometry(9.7, 2.4, 0.02), dark, [0.2, 1.3, -1.9], false));
  each(({ fx }) => {
    dark.opacity = fx('semLuz', 8) * 0.6;
    shade.visible = dark.opacity > 0.02;
  });
  lamp('luzCorredor', [0.2, 2.42, -1.0], '#fff3d0', 9);

  // Incubadora
  root.add(box([0.86, 0.55, 0.5], [-4.0, 0.38, 1.2], WHITE, 0.04), box([0.8, 0.06, 0.44], [-4.0, 0.7, 1.2], mat('#f4c9d4', 0.9), 0.02));
  add(box([0.84, 0.42, 0.48], [-4.0, 0.93, 1.2], new THREE.MeshStandardMaterial({ color: '#d5f1f7', transparent: true, opacity: 0.25, roughness: 0.05, depthWrite: false }), 0.06));
  const baby = add(new THREE.Group());
  baby.position.set(-4.0, 0.8, 1.2);
  baby.add(ball(0.09, [-0.24, 0.02, 0], mat('#d9a07c', 0.8)), box([0.32, 0.13, 0.18], [0, 0, 0], mat('#ffffff', 0.9), 0.06));
  each(({ fx, t }) => {
    const awake = fx('bebe', 5);
    baby.rotation.z = Math.sin(t * 9) * 0.14 * awake;
    return awake > 0.03;
  });
  lamp('lampIncubadora', [-3.72, 1.1, 1.2], '#ffab5a', 2.5);

  // Carrinho de remédios, com gaveta que tranca
  root.add(box([0.6, 0.72, 0.44], [-2.1, 0.5, 1.2], mat(BLUE, 0.5), 0.03), box([0.66, 0.05, 0.5], [-2.1, 0.89, 1.2], METAL, 0.01));
  for (const x of [-2.32, -1.88]) root.add(ball(0.06, [x, 0.1, 1.36], mat(DARK)));
  for (let i = 0; i < 3; i++) root.add(tube(0.05, 0.13, [-2.25 + i * 0.15, 0.98, 1.15], mat(['#e07b2f', '#f1f1ec', '#59a86b'][i], 0.4)));
  const drawer = add(new THREE.Group());
  drawer.add(box([0.52, 0.2, 0.4], [-2.1, 0.68, 1.22], mat('#e6eef1', 0.4), 0.02), box([0.2, 0.03, 0.04], [-2.1, 0.7, 1.44], METAL));
  each(({ dev }) => void (drawer.position.z = Math.min(1, dev('gaveta', 5) / 90) * 0.3));

  // Cadeira de rodas
  const chair = add(new THREE.Group());
  chair.add(box([0.44, 0.06, 0.42], [0, 0.46, 0], mat(DARK), 0.02), box([0.06, 0.5, 0.42], [-0.22, 0.72, 0], mat(DARK), 0.02), box([0.3, 0.04, 0.34], [0.32, 0.16, 0], METAL));
  for (const z of [-0.26, 0.26]) chair.add(mesh(new THREE.TorusGeometry(0.27, 0.025, 8, 28), mat('#2b2f33'), [-0.06, 0.29, z]), box([0.4, 0.04, 0.05], [0, 0.66, z], METAL));
  const rider = person('#c98a3a');
  rider.scale.setScalar(0.88);
  each(({ fx }) => {
    const seated = fx('cadeira', 5);
    const x = -2.95 + fx('cadeiraAnda', 1.6) * 1.9;
    chair.position.set(x, 0, 2.45);
    rider.visible = seated > 0.05;
    rider.position.set(x - 0.02, -0.12, 2.45);
    rider.rotation.y = Math.PI / 2;
  });

  // Recepção: quem espera no banco, e a luz da sala
  const crowd = ['#c9504a', '#4a7a8c', '#8a6fb0'].map((color) => person(color));
  each(({ fx }) => {
    const n = fx('espera', 6);
    crowd.forEach((p, i) => {
      p.visible = n > i + 0.5;
      p.position.set(2.45 + i * 0.5, 0, 2.05);
    });
  });
  root.add(box([0.06, 1.35, 0.06], [3.85, 0.68, 2.25], METAL), box([0.4, 0.28, 0.05], [3.85, 1.45, 2.25], mat(BLUE, 0.4), 0.02));
  lamp('luzEspera', [3.85, 1.7, 2.25], '#fff0c8', 6);

  // Jardim
  root.add(box([1.5, 0.3, 0.42], [0.4, 0.15, 2.65], mat('#a9744a')), box([1.4, 0.05, 0.34], [0.4, 0.31, 2.65], mat('#5a3d28', 1)));
  const petals = live('#e8587a');
  const leaves = live('#4f9a4a');
  for (let i = 0; i < 6; i++) add(tube(0.018, 0.26, [-0.15 + i * 0.22, 0.44, 2.65], leaves)), add(ball(0.075, [-0.15 + i * 0.22, 0.6, 2.65], petals));
  each(({ fx }) => {
    const dry = fx('jardimSeco', 3);
    petals.color.set('#e8587a').lerp(new THREE.Color('#8a6a48'), dry);
    leaves.color.set('#4f9a4a').lerp(new THREE.Color('#9a8348'), dry);
  });
  drops(26, '#9fd8f2', ({ dev }) => dev('regaJardim', 8) > 0.5, ([a, b, c], t) => {
    const y = 1.05 - ((c + t * 1.6) % 1) * 0.7;
    return [[-0.25 + a * 1.3, y, 2.55 + b * 0.2], [-0.25 + a * 1.3, y + 0.08, 2.55 + b * 0.2]];
  });

  // Autoclave e banco de sangue
  root.add(box([0.74, 0.85, 0.55], [3.6, 0.5, 1.2], mat('#dbe3e7', 0.35, 0.3), 0.04));
  const door = add(tube(0.24, 0.05, [3.6, 0.6, 1.49], METAL));
  door.rotation.x = Math.PI / 2;
  const hot = live('#a33a28', { emissive: '#ff5a2a', emissiveIntensity: 0 });
  add(box([0.3, 0.06, 0.03], [3.6, 0.98, 1.47], hot));
  each(({ dev }) => void (hot.emissiveIntensity = dev('autoclave', 6) * 3));
  puffs(14, '#ffffff', 0.1, ({ fx }) => fx('vapor', 4), (seed, q) => [3.4 + ((seed * 5) % 1) * 0.4, 0.95 + q * 0.9, 1.35], 0.6, 0.6);
  root.add(box([0.74, 0.95, 0.55], [4.55, 0.55, 1.15], WHITE, 0.04), box([0.62, 0.74, 0.02], [4.55, 0.58, 1.435], mat('#27424f', 0.2)));
  for (const y of [0.42, 0.75]) for (let i = 0; i < 4; i++) root.add(box([0.11, 0.17, 0.02], [4.33 + i * 0.145, y, 1.455], mat('#a81e2c', 0.3), 0.02));
  const warm = live('#5b8fb0', { emissive: '#ff5a2a', emissiveIntensity: 0 });
  add(box([0.5, 0.06, 0.03], [4.55, 0.99, 1.44], warm));
  each(({ fx }) => void (warm.emissiveIntensity = fx('sangueQuente', 3) * 3));

  // Oxigênio, com válvula, e lixo hospitalar
  for (const [x, z] of [[5.5, -1.35], [5.78, -1.35], [6.06, -1.35]] as const) root.add(tube(0.12, 1.0, [x, 0.5, z], mat('#3f9a57', 0.35, 0.3)), ball(0.12, [x, 1.0, z], mat('#3f9a57', 0.35, 0.3)), tube(0.03, 0.14, [x, 1.16, z], METAL));
  root.add(box([0.8, 0.04, 0.04], [5.78, 1.24, -1.35], METAL));
  const lever = add(new THREE.Group());
  lever.position.set(5.78, 1.24, -1.27);
  lever.add(box([0.36, 0.06, 0.05], [0.14, 0, 0], mat('#d83a34', 0.4), 0.02), ball(0.05, [0, 0, 0], METAL));
  each(({ dev }) => void (lever.rotation.z = (Math.min(90, dev('valvulaO2', 5)) * Math.PI) / 180));
  puffs(14, '#dff6ff', 0.08, ({ fx }) => fx('vazaO2', 4), (seed, q) => [5.5 + seed * 0.55, 1.2 + q * 0.5, -1.1 + q * 0.8], 0.6, 0.8);
  root.add(box([0.46, 0.75, 0.42], [5.7, 0.4, 1.1], WHITE, 0.03), box([0.2, 0.2, 0.02], [5.7, 0.45, 1.32], mat('#d83a34')));
  const lid = add(box([0.5, 0.06, 0.46], [5.7, 0.8, 1.1], mat('#d83a34', 0.4), 0.02));
  const bags = add(ball(0.2, [5.7, 0.82, 1.1], mat('#f0f0ee', 0.5)));
  each(({ fx }) => {
    const full = fx('lixoHosp', 3);
    bags.position.y = 0.6 + full * 0.3;
    lid.position.y = 0.8 + Math.max(0, full - 0.6) * 0.75;
    lid.rotation.z = Math.max(0, full - 0.6) * 0.6;
  });

  // Gerador
  root.add(box([0.95, 0.75, 0.75], [6.4, 0.42, -0.15], mat('#d9902f', 0.5), 0.04), tube(0.05, 0.5, [6.7, 1.0, -0.35], mat(DARK)));
  for (let i = 0; i < 5; i++) root.add(box([0.5, 0.03, 0.02], [6.3, 0.25 + i * 0.09, 0.235], mat(DARK)));
  led('gerador', [6.72, 0.65, 0.25], '#35e06b', 0.06);
  each(({ dev }) => dev('gerador', 6) > 0.05);
  puffs(10, '#6b7075', 0.08, ({ fx, dev }) => Math.max(fx('fumacaGerador', 3), dev('gerador', 4) * 0.5), (seed, q) => [6.7 + q * 0.2 + Math.sin(seed * 30) * 0.05, 1.25 + q * 0.8, -0.35], 0.5, 0.7);

  // No telhado: caixa d'água, bomba e ar-condicionado
  root.add(tube(0.42, 0.62, [-3.4, 3.03, -1.4], mat('#3d7fa6', 0.4)), box([0.16, 0.54, 0.04], [-3.4, 3.03, -0.98], mat('#22343f')));
  gauge(stage, [-3.4, 2.79, -0.96], [0.1, 0.48, 0.04], '#58c1f2', 'caixaHosp', 0.7);
  root.add(box([0.3, 0.26, 0.3], [-2.55, 2.84, -1.4], mat('#2f6f9b', 0.4, 0.3), 0.03));
  led('bombaHosp', [-2.55, 2.84, -1.22], '#58c1f2', 0.06);
  drops(20, '#8fd0f0', ({ dev }) => dev('bombaHosp', 7) > 0.5, ([a, b], t) => {
    const q = (a + t * 1.7) % 1;
    const y = 3.05 + Math.sin(q * Math.PI) * 0.5 + (b - 0.5) * 0.05;
    return [[-2.6 - q * 0.75, y + 0.1, -1.3], [-2.64 - q * 0.75, y + 0.12, -1.3]];
  });
  root.add(box([0.95, 0.6, 0.55], [3.4, 3.02, -1.35], mat('#dfe5e8', 0.4), 0.03), mesh(new THREE.TorusGeometry(0.22, 0.02, 8, 28), mat(DARK), [3.4, 3.02, -1.05]));
  fan(stage, [3.4, 3.02, -1.04], 'arHosp', 0.19);
}
