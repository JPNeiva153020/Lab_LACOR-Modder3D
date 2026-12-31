import * as THREE from 'three';
import { mergeStatic } from '../scene/mergeStatic.js';
import { box, ease, live, mat, mesh, person, SKIES, tube, type V3 } from './houseKit.js';
import type { House } from './houseScene.js';
import type { Device, Fx, HouseState } from './places.js';

/** O que uma cena vê a cada quadro. */
export interface Now {
  state: HouseState;
  /** Acontecimento e aparelho já suavizados no tempo. Sem valor, zero. */
  /** oneWay: quando o alvo volta para trás, recomeça de lá em vez de andar de ré. */
  fx: (key: Fx, speed?: number, oneWay?: boolean) => number;
  dev: (key: Device, speed?: number) => number;
  has: (key: Fx) => boolean;
  /** O projeto comanda este aparelho? */
  uses: (key: Device) => boolean;
  dt: number;
  t: number;
}

export interface Stage {
  root: THREE.Group;
  /** Põe algo que se mexe ou muda de cor. O que entra direto em root é agrupado e não muda mais. */
  add: <T extends THREE.Object3D>(o: T) => T;
  /** Roda a cada quadro. Devolve true enquanto a animação não puder parar. */
  each: (fn: (now: Now) => boolean | void) => void;
  led: (device: Device, at: V3, color: string, size?: number) => void;
  siren: (at: V3) => void;
  lamp: (device: Device, at: V3, color: string, power?: number) => void;
  /** Riscos de água, um por semente, enquanto show for verdadeiro. */
  drops: (count: number, color: string, show: (now: Now) => boolean, line: (seed: V3, t: number) => [V3, V3]) => void;
  puffs: (count: number, color: string, radius: number, level: (now: Now) => number, at: (seed: number, q: number) => V3, opacity?: number, speed?: number) => void;
  person: (shirt: string) => THREE.Group;
}

/** Ventoinha que gira na velocidade do aparelho. */
export function fan({ add, each }: Stage, at: V3, device: Device, r: number): void {
  const hub = add(new THREE.Group());
  hub.position.set(...at);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2;
    arm.add(box([r * 0.42, r, 0.02], [0, r * 0.5, 0], mat('#e9edef', 0.4), 0.008));
    hub.add(arm);
  }
  each(({ dev, dt }) => {
    const on = dev(device, 5);
    hub.rotation.z += on * dt * 14;
    return on > 0.02;
  });
}

/** Coluna que sobe e desce com um acontecimento de 0 a 1. at é o centro da base. */
export function gauge({ add, each }: Stage, at: V3, size: V3, color: string, key: Fx, rest: number): void {
  const bar = add(box([size[0], 1, size[2]], at, live(color, { emissive: color, emissiveIntensity: 0.25 })));
  each(({ fx, has }) => {
    const level = Math.max(0.03, has(key) ? fx(key, 2) : rest) * size[1];
    bar.scale.y = level;
    bar.position.y = at[1] + level / 2;
  });
}

/** Três luzes de aviso em uma placa. */
export function trio({ root, led }: Stage, [x, y, z]: V3, devices: [Device, Device, Device]): void {
  root.add(box([0.52, 0.22, 0.07], [x, y, z], mat('#20262d'), 0.02));
  (['#37d67a', '#ffc62e', '#ff3b2e'] as const).forEach((color, i) => led(devices[i], [x - 0.15 + i * 0.15, y, z + 0.05], color, 0.055));
}

/** Monta um cenário: céu, chuva e o que a cena acrescenta. roof diz a altura do telhado em cada ponto. */
export function buildStage(build: (s: Stage) => void, roof: (x: number, z: number) => number): House {
  const root = new THREE.Group();
  const moving: THREE.Object3D[] = [];
  const steps: Array<(now: Now) => boolean | void> = [];
  const add: Stage['add'] = (o) => {
    root.add(o);
    moving.push(o);
    return o;
  };
  root.add(box([14.3, 0.5, 6.4], [0.15, -0.35, -0.1], mat('#7a5a3f'), 0.12));

  const drops: Stage['drops'] = (count, color, show, line) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 6), 3));
    const lines = add(new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.85 })));
    lines.frustumCulled = false;
    const seeds = Array.from({ length: count }, (): V3 => [Math.random(), Math.random(), Math.random()]);
    steps.push((now) => {
      lines.visible = show(now);
      if (!lines.visible) return false;
      const at = geometry.getAttribute('position') as THREE.BufferAttribute;
      seeds.forEach((seed, i) => {
        const [a, b] = line(seed, now.t);
        at.setXYZ(i * 2, ...a);
        at.setXYZ(i * 2 + 1, ...b);
      });
      at.needsUpdate = true;
      return true;
    });
  };
  drops(700, '#cfe4f2', ({ state }) => state.sky === 'chuva', ([a, b, c], t) => {
    const [x, z] = [-6.95 + a * 14.15, -3.1 + b * 6];
    const floor = roof(x, z);
    const y = floor + ((((c - t * 1.5) % 1) + 1) % 1) * (5.2 - floor);
    return [[x, y, z], [x + 0.02, y + 0.2, z]];
  });

  const led: Stage['led'] = (device, at, color, size = 0.06) => {
    const material = live('#4b4f55', { emissive: color, emissiveIntensity: 0 });
    add(mesh(new THREE.SphereGeometry(size, 16, 12), material, at, false));
    steps.push(({ dev }) => {
      const level = dev(device, 14);
      material.emissiveIntensity = level * 4;
      material.color.set(level > 0.3 ? color : '#4b4f55');
    });
  };

  const stage: Stage = {
    root,
    add,
    each: (fn) => void steps.push(fn),
    led,
    drops,
    siren: (at) => {
      const glow = live('#a8322b', { emissive: '#ff3b2e', emissiveIntensity: 0 });
      root.add(box([0.26, 0.09, 0.12], at, mat('#eceff1', 0.4), 0.02));
      add(mesh(new THREE.SphereGeometry(0.09, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), glow, [at[0], at[1] + 0.045, at[2]]));
      const waves = Array.from({ length: 3 }, () => {
        const w = add(mesh(new THREE.TorusGeometry(0.2, 0.014, 6, 36), new THREE.MeshBasicMaterial({ color: '#ff5a4d', transparent: true, depthWrite: false }), [at[0], at[1], at[2] + 0.1], false));
        w.receiveShadow = false;
        return w;
      });
      steps.push(({ dev, t }) => {
        const level = dev('sirene', 9) > 0.05 ? 1 : 0;
        glow.emissiveIntensity = level * (2 + Math.sin(t * 14) * 1.4);
        waves.forEach((w, i) => {
          const p = (t * 1.1 + i / 3) % 1;
          w.visible = level > 0;
          w.scale.setScalar(0.7 + p * 2.6);
          (w.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.75;
        });
        return level > 0;
      });
    },
    lamp: (device, at, color, power = 8) => {
      led(device, at, color, 0.1);
      const light = add(new THREE.PointLight(color, 0, 5.5, 1.6));
      light.position.set(...at);
      steps.push(({ dev }) => void (light.intensity = dev(device, 14) * power));
    },
    puffs: (count, color, radius, level, at, opacity = 0.35, speed = 0.35) => {
      const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false });
      const all = Array.from({ length: count }, () => add(new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 8), material)));
      steps.push((now) => {
        const l = level(now);
        material.opacity = l * opacity;
        all.forEach((p, i) => {
          const q = (i / count + now.t * speed) % 1;
          p.visible = l > 0.03;
          p.position.set(...at(i / count, q));
          p.scale.setScalar(0.5 + Math.sin(q * Math.PI) * 1.2);
        });
        return l > 0.03;
      });
    },
    person: (shirt) => add(person(shirt)),
  };
  build(stage);
  mergeStatic(root, moving);

  const sky = { color: new THREE.Color(SKIES.dia.color), sun: SKIES.dia.sun, ambient: SKIES.dia.ambient };
  const target = new THREE.Color();
  const held = new Map<string, { value: number; frame: number }>();
  let frame = 0;
  return {
    root,
    sky,
    update: (state, devices, dt, ms) => {
      frame += 1;
      let busy = false;
      const smooth = (key: string, to: number, speed: number, oneWay = false): number => {
        const h = held.get(key);
        if (!h) {
          held.set(key, { value: to, frame });
          return to;
        }
        if (h.frame !== frame) {
          const value = oneWay && to < h.value - 0.4 ? to : ease(h.value, to, dt, speed);
          if (value !== h.value) busy = true;
          Object.assign(h, { value, frame });
        }
        return h.value;
      };
      const s = SKIES[state.sky];
      sky.color.lerp(target.set(s.color), Math.min(1, dt * 3));
      sky.sun = smooth('sol', s.sun, 3);
      sky.ambient = smooth('ar', s.ambient, 3);
      const now: Now = {
        state,
        dt,
        t: ms / 1000,
        has: (key) => state.fx?.[key] !== undefined,
        uses: (key) => devices[key] !== undefined,
        fx: (key, speed = 3, oneWay = false) => smooth(key, state.fx?.[key] ?? 0, speed, oneWay),
        dev: (key, speed = 6) => smooth(`${key}!`, devices[key] ?? 0, speed),
      };
      for (const step of steps) if (step(now)) busy = true;
      return busy || Math.abs(sky.color.r - target.r) > 0.004;
    },
  };
}

/** Prédio simples de um bloco, com janelas na frente. */
export function block(root: THREE.Group, [w, h, d]: V3, [x, z]: [number, number], color: string, windows: [cols: number, rows: number], glass = '#7fa6bd'): void {
  root.add(box([w, h, d], [x, h / 2, z], mat(color), 0.03), box([w + 0.1, 0.08, d + 0.1], [x, h + 0.02, z], mat('#d5d0c5')));
  const [cols, rows] = windows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) root.add(box([(w / cols) * 0.55, 0.32, 0.03], [x - w / 2 + (w / cols) * (i + 0.5), h - 0.4 - j * 0.6, z + d / 2 + 0.01], mat(glass, 0.2, 0.2)));
}

export function tree(root: THREE.Group, x: number, z: number, size = 1): void {
  root.add(tube(0.06 * size, 0.7 * size, [x, 0.35 * size, z], mat('#7b5537')));
  for (const [dx, dy, r] of [[0, 1.0, 0.42], [-0.22, 0.8, 0.3], [0.24, 0.85, 0.28]] as const) root.add(mesh(new THREE.SphereGeometry(r * size, 12, 9), mat('#4f8f45', 0.95), [x + dx * size, dy * size, z]));
}
