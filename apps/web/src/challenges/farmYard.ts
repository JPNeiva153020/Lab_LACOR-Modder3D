import * as THREE from 'three';
import { ball, box, DARK, live, mat, mesh, tube, WOOD, type V3 } from './houseKit.js';
import type { Stage } from './stageKit.js';

/** A parte da fazenda que chegou depois: leite, água, ovos, abelhas, peixes e tempo. */
export function buildFarmYard({ root, add, each, led, lamp, drops, puffs, person }: Stage, cow: (patch: string) => THREE.Group, tractor: THREE.Group): void {
  const steel = mat('#c3cbd1', 0.3, 0.6);

  // Tanque de leite, com visor e ventoinha
  root.add(tube(0.33, 0.85, [-3.22, 0.62, -1.05], steel), tube(0.35, 0.05, [-3.22, 1.06, -1.05], mat('#9aa5ae', 0.35, 0.6)), box([0.14, 0.7, 0.04], [-3.22, 0.6, -0.71], mat('#39434b')));
  const milk = add(box([0.09, 1, 0.04], [-3.22, 0.5, -0.69], mat('#fbf7ec', 0.4)));
  each(({ fx, has }) => {
    const level = Math.max(0.03, has('leite') ? fx('leite', 2) : 0.6) * 0.64;
    milk.scale.y = level;
    milk.position.y = 0.28 + level / 2;
  });
  puffs(8, '#ffb27a', 0.08, ({ fx }) => fx('leiteQuente', 3), (seed, q) => [-3.3 + seed * 0.3, 1.1 + q * 0.6, -0.95], 0.5, 0.4);
  const lid = add(box([0.3, 0.04, 0.3], [-3.22, 1.11, -1.05], mat('#e8a33a', 0.4), 0.01));
  each(({ dev }) => void (lid.position.y = 1.11 + Math.min(1, dev('tampaTanque', 5) / 90) * 0.35));
  const blades = (at: V3, device: 'resfriador' | 'ventEstufa', r: number) => {
    const fan = add(new THREE.Group());
    fan.position.set(...at);
    for (let i = 0; i < 4; i++) {
      const b = box([r * 0.42, r, 0.02], [0, r * 0.5, 0], mat('#e9edef', 0.4), 0.008);
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 2;
      arm.add(b);
      fan.add(arm);
    }
    each(({ dev, dt }) => {
      const on = dev(device, 5);
      fan.rotation.z += on * dt * 14;
      return on > 0.02;
    });
  };
  root.add(box([0.36, 0.36, 0.06], [-3.05, 0.35, -0.7], mat(DARK), 0.02));
  blades([-3.05, 0.35, -0.65], 'resfriador', 0.16);

  // Porteira do curral e a vaca que sai por ela
  const gate = add(new THREE.Group());
  gate.position.set(-3.35, 0, 1.1);
  for (const y of [0.3, 0.52, 0.74]) gate.add(box([0.05, 0.08, 0.95], [0, y, 0.48], mat('#efe6cf')));
  for (const z of [0.03, 0.94]) gate.add(box([0.07, 0.62, 0.07], [0, 0.48, z], mat(WOOD)));
  each(({ dev }) => void (gate.rotation.y = (dev('porteiraGado', 4) / 90) * 1.35));
  const walker = add(cow('#5b3b2a'));
  const calf = add(cow('#a86a3d'));
  calf.scale.setScalar(0.55);
  each(({ fx, dev, t }) => {
    const out = fx('gado', 2);
    walker.visible = out > 0.03;
    walker.position.set(-4.5 + out * 2.0, 0, 1.2);
    const small = fx('bezerro', 3);
    calf.visible = small > 0.03;
    calf.position.set(-6.3, 0, 0.75);
    const shake = dev('coleira', 9);
    walker.rotation.z = Math.sin(t * 34) * 0.03 * shake;
    walker.visible ||= shake > 0.05;
    return shake > 0.03;
  });

  // Torre de água, bomba do poço e o jato
  for (const x of [2.25, 2.95]) for (const z of [-1.95, -1.35]) root.add(box([0.08, 1.7, 0.08], [x, 0.85, z], mat('#8b6a47')));
  root.add(box([0.95, 0.07, 0.85], [2.6, 1.7, -1.65], mat(WOOD)), tube(0.42, 0.62, [2.6, 2.05, -1.65], mat('#3d7fa6', 0.4)), box([0.16, 0.54, 0.04], [2.6, 2.05, -1.23], mat('#22343f')));
  const tank = add(box([0.11, 1, 0.04], [2.6, 2, -1.21], live('#58c1f2', { emissive: '#2f8fc4', emissiveIntensity: 0.35 })));
  each(({ fx, has }) => {
    const level = Math.max(0.02, has('caixaFaz') ? fx('caixaFaz', 2) : 0.7) * 0.5;
    tank.scale.y = level;
    tank.position.y = 1.8 + level / 2;
  });
  root.add(box([0.34, 0.3, 0.3], [2.05, 0.16, -1.0], mat('#2f6f9b', 0.4, 0.3), 0.04), tube(0.035, 1.75, [2.12, 1.15, -1.3], steel));
  const wheel = add(tube(0.12, 0.05, [2.05, 0.2, -0.83], mat('#e8c23a', 0.4)));
  wheel.rotation.x = Math.PI / 2;
  const spoke = add(box([0.2, 0.03, 0.02], [2.05, 0.2, -0.79], mat(DARK)));
  each(({ dev, dt }) => {
    const on = dev('bombaPoco', 7);
    spoke.rotation.z -= on * dt * 16;
    return on > 0.02;
  });
  drops(24, '#8fd0f0', ({ dev }) => dev('bombaPoco', 7) > 0.5, ([a, b], t) => {
    const q = (a + t * 1.7) % 1;
    const x = 2.14 + q * 0.42;
    const y = 2.1 + Math.sin(q * Math.PI) * 0.4 + (b - 0.5) * 0.05;
    return [[x, y + 0.2, -1.25], [x + 0.05, y + 0.22, -1.25]];
  });

  // Chocadeira na mesa: ovos atrás do vidro
  for (const x of [-0.92, -0.28]) for (const z of [0.72, 1.08]) root.add(box([0.05, 0.5, 0.05], [x, 0.25, z], mat(WOOD)));
  root.add(box([0.78, 0.05, 0.5], [-0.6, 0.5, 0.9], mat(WOOD)), box([0.7, 0.06, 0.42], [-0.6, 0.98, 0.9], mat('#e7dcc2'), 0.02), box([0.7, 0.45, 0.04], [-0.6, 0.75, 0.7], mat('#e7dcc2')));
  add(box([0.7, 0.42, 0.02], [-0.6, 0.75, 1.1], new THREE.MeshStandardMaterial({ color: '#dff3ee', transparent: true, opacity: 0.25, depthWrite: false })));
  const egg = (at: V3) => {
    const e = ball(0.06, at, mat('#f3e3c8', 0.6));
    e.scale.y = 1.25;
    return e;
  };
  const eggs = [-0.24, -0.08, 0.08, 0.24].map((x) => add(egg([-0.6 + x, 0.6, 0.92])));
  each(({ fx, t }) => {
    const hatch = fx('choca', 3);
    eggs.forEach((e, i) => void (e.rotation.z = Math.sin(t * 9 + i) * 0.35 * hatch));
    return hatch > 0.03;
  });
  lamp('lampadaChoca', [-0.6, 0.92, 0.95], '#ffb04a', 2.5);

  // Rega do milharal, terra seca e geada
  drops(150, '#a9dcf5', ({ dev }) => dev('regaMilho', 7) > 0.5, ([a, b, c], t) => {
    const q = (c + t * 1.2) % 1;
    const y = 1.35 - q * 1.2;
    return [[1.2 + a * 5.2, y, 1.0 + b * 1.7], [1.2 + a * 5.2, y + 0.12, 1.0 + b * 1.7]];
  });
  for (const x of [1.9, 5.6]) root.add(tube(0.02, 1.3, [x, 0.65, 1.62], steel), box([0.3, 0.03, 0.03], [x, 1.3, 1.62], steel));
  const veil = (color: string, key: 'milhoSeco' | 'geada', y: number) => {
    const m = new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0, roughness: 1, depthWrite: false });
    add(box([5.55, 0.02, 2.05], [3.7, y, 1.85], m));
    each(({ fx }) => void (m.opacity = fx(key, 3) * 0.75));
  };
  veil('#d9b98a', 'milhoSeco', 0.07);
  veil('#f2fbff', 'geada', 0.09);

  // Colmeia e abelhas
  for (const [y, c] of [[0.3, '#f0d9a0'], [0.56, '#e8b84a'], [0.82, '#f0d9a0']] as const) root.add(box([0.46, 0.24, 0.42], [6.8, y, 1.5], mat(c), 0.02));
  root.add(box([0.54, 0.06, 0.5], [6.8, 0.97, 1.5], mat('#7a5232'), 0.01), box([0.36, 0.18, 0.36], [6.8, 0.09, 1.5], mat(WOOD)));
  const bees = Array.from({ length: 9 }, () => add(ball(0.028, [6.8, 1, 1.6], mat('#e0a21c'))));
  each(({ fx, t }) => {
    const busy = fx('abelhas', 3);
    bees.forEach((b, i) => {
      b.visible = busy > 0.03;
      const a = t * (2 + (i % 3)) + i * 2.1;
      b.position.set(6.7 + Math.cos(a) * 0.45 * busy, 0.75 + Math.sin(a * 1.3) * 0.4, 1.65 + Math.sin(a) * 0.35 * busy);
    });
    return busy > 0.03;
  });

  // Tanque de peixes
  const basin = mesh(new THREE.CylinderGeometry(1, 1.02, 0.08, 40), mat('#8c8576'), [-1.35, 0.02, 2.7]);
  basin.scale.set(1.35, 1, 0.36);
  root.add(basin);
  const pond = add(mesh(new THREE.CylinderGeometry(0.93, 0.93, 0.05, 40), mat('#2f86a8', 0.1), [-1.35, 0.06, 2.7], false));
  const fishes = [0, 1, 2].map((i) => add(box([0.17, 0.04, 0.06], [-1.35, 0.1, 2.7], mat(['#f08a3c', '#f2c14b', '#e05f4a'][i], 0.4), 0.02)));
  each(({ fx, has, t }) => {
    const level = has('lago') ? fx('lago', 2) : 0.85;
    pond.scale.set(1.35 * (0.55 + level * 0.45), 1, 0.36 * (0.55 + level * 0.45));
    fishes.forEach((f, i) => {
      const a = t * 0.7 + i * 2.1;
      f.position.set(-1.35 + Math.cos(a) * 0.65 * (0.5 + level / 2), 0.095, 2.7 + Math.sin(a) * 0.16);
      f.rotation.y = -a - Math.PI / 2;
    });
  });
  puffs(14, '#e8fbff', 0.05, ({ dev }) => dev('aerador', 6), (seed, q) => [-1.9 + seed * 1.1, 0.08 + q * 0.35, 2.7 + Math.sin(seed * 60) * 0.18], 0.8, 0.9);

  // Mastro do tempo
  root.add(tube(0.03, 1.75, [0.55, 0.88, 0.4], mat('#dfe5e8', 0.4)));
  const cups = add(new THREE.Group());
  cups.position.set(0.55, 1.78, 0.4);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    cups.add(ball(0.06, [Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2], mat('#d0392f', 0.5)));
  }
  each(({ fx, dt }) => {
    const wind = fx('vento', 2);
    cups.rotation.y += wind * dt * 13;
    return wind > 0.03;
  });

  // Painel da fazenda: três luzes no poste
  root.add(box([0.07, 0.95, 0.07], [-2.35, 0.48, 0.55], mat(WOOD)), box([0.52, 0.22, 0.07], [-2.35, 1.02, 0.55], mat('#20262d'), 0.02));
  led('fazVerde', [-2.5, 1.02, 0.6], '#37d67a', 0.055);
  led('fazAmarelo', [-2.35, 1.02, 0.6], '#ffc62e', 0.055);
  led('fazVermelho', [-2.2, 1.02, 0.6], '#ff3b2e', 0.055);

  // Trator: tomba, solta fumaça e acende o farol
  each(({ fx }) => void (tractor.rotation.x = fx('tombaTrator', 4) * -0.75));
  puffs(8, '#5c6066', 0.09, ({ fx }) => fx('fumacaTrator', 3), (seed, q) => [-1.15 + Math.sin(seed * 30) * 0.08 + q * 0.2, 1.2 + q * 0.8, 1.8], 0.6, 0.5);
  lamp('farolTrator', [-0.93, 0.68, 1.8], '#fff0c2', 5);

  // Cerca, ração, ovos e estufa
  const rail = add(box([1.15, 0.07, 0.07], [-5.6, 0.62, 2.82], mat('#e9dfc6')));
  each(({ fx }) => {
    const down = fx('cercaCaida', 4);
    rail.rotation.z = down * 0.45;
    rail.position.y = 0.62 - down * 0.28;
  });
  root.add(box([0.5, 0.42, 0.34], [-6.45, 0.98, 2.35], mat('#c9762f', 0.5), 0.02), box([0.62, 0.14, 0.4], [-6.45, 0.2, 2.35], mat(WOOD)));
  for (const x of [-6.7, -6.2]) root.add(box([0.05, 0.8, 0.05], [x, 0.4, 2.2], mat(DARK)));
  const feed = add(box([0.54, 0.1, 0.32], [-6.45, 0.3, 2.35], mat('#d9a441')));
  each(({ fx, has }) => {
    const level = has('racao') ? fx('racao', 2) : 0.5;
    feed.scale.y = Math.max(0.05, level * 1.6);
    feed.visible = level > 0.03;
  });
  const flap = add(box([0.3, 0.03, 0.26], [-6.45, 0.75, 2.4], mat('#8f979e', 0.4, 0.5)));
  each(({ dev }) => void (flap.rotation.x = (dev('comedouroGado', 5) / 90) * 1.1));
  drops(20, '#e3b341', ({ dev }) => dev('comedouroGado', 5) > 40, ([a, b], t) => {
    const y = 0.74 - ((a + t * 1.8) % 1) * 0.4;
    return [[-6.6 + b * 0.3, y, 2.42], [-6.6 + b * 0.3, y + 0.05, 2.42]];
  });
  const chute = box([0.6, 0.03, 0.22], [1.9, 0.45, -1.15], mat('#cdb58d'));
  chute.rotation.z = -0.4;
  root.add(chute, box([0.34, 0.16, 0.3], [2.2, 0.12, -0.62], mat('#b98a3c'), 0.03));
  const laid = Array.from({ length: 6 }, (_, i) => add(egg([2.1 + (i % 3) * 0.1, 0.22 + Math.floor(i / 3) * 0.08, -0.62])));
  each(({ fx }) => {
    const n = fx('ovo', 9);
    laid.forEach((e, i) => void (e.visible = n > i + 0.5));
  });
  lamp('luzGalinheiro', [0.78, 1.42, -1.4], '#ffd58a', 4);
  lamp('luzCeleiro', [-5.1, 1.75, -0.62], '#ffdf9e', 7);
  lamp('luzCultivo', [4.8, 1.3, -1.3], '#e86bd8', 5);
  lamp('aquecedorEstufa', [5.95, 0.65, -0.95], '#ff7a2e', 3);
  root.add(box([0.36, 0.36, 0.06], [6.32, 0.9, -1.2], mat(DARK), 0.02));
  blades([6.32, 0.9, -1.15], 'ventEstufa', 0.17);
  puffs(16, '#f4fbff', 0.13, ({ dev }) => dev('nevoaEstufa', 5), (seed, q) => [3.7 + seed * 2.3, 1.25 - q * 0.6, -1.7 + Math.sin(seed * 50) * 0.6], 0.5, 0.5);
  const dry = new THREE.MeshStandardMaterial({ color: '#c9a26d', transparent: true, opacity: 0, roughness: 1 });
  for (const z of [-2.2, -1.3]) add(box([2.52, 0.05, 0.44], [4.8, 0.37, z], dry));
  each(({ fx }) => void (dry.opacity = fx('mudaSeca', 3)));

  // Quem chega ao celeiro, e o começo de fogo na palha
  const cowboy = person('#4a7a8c');
  each(({ fx }) => {
    const here = fx('vaqueiro', 3);
    cowboy.visible = here > 0.03;
    cowboy.position.set(-4.2 - here * 0.6, 0, -0.35);
  });
  puffs(14, '#6b6f74', 0.15, ({ fx }) => fx('fogoPalha', 3), (seed, q) => [-5.6 + seed * 1.0, 1.0 + q * 1.4, -0.6], 0.6, 0.35);
}
