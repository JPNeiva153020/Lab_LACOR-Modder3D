import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { LOGO_ACCENT, LOGO_CYAN, LOGO_INK, LOGO_O, LOGO_TRACES, TRACE } from '../components/logoPaths.js';
import { qualityMode } from '../scene/quality.js';
import { applyStudioLight, studioReady } from '../scene/studioLight.js';
import { stillMascot } from '../store/prefs.js';
import faceFile from './visor.png?url';
import robotFile from './robo.bin?url';

/** Um ponto do logo, em unidades da cena. O centro do O fica na origem. */
const S = 0.115;
const px = (x: number) => (x - LOGO_O.x) * S;
const pz = (y: number) => (y - LOGO_O.y) * S;
const RING = LOGO_O.outer * S;
const HOLE = LOGO_O.hole * S;
const HEIGHT = 2.3;
/** Ele flutua: a distância entre a base do corpo e o chão. */
const HOVER = 0.34;
const LOGO_MIDDLE = px(94.05);
const LOGO_HALF = 85 * S;

export type Act = 'Tchau' | 'Joinha' | 'Comemorar';
/** Onde o robô aparece no quadro: 0 é o meio, 1 é a borda direita ou de baixo. */
export interface Framing {
  x: number;
  y: number;
  /** Distância da câmera. */
  far: number;
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const out = (t: number) => 1 - (1 - t) ** 3;
const part = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));

/** A subida e o tchau já vêm no movimento "Abertura" do arquivo do robô, com esta duração. */
const OPENING_SEC = 5;
const REVEAL_AT = 4.2;
/** Sem ninguém mexer por este tempo, a cena para e não gasta mais nada. */
const REST_MS = 30_000;

async function loadRobot() {
  const res = await fetch(robotFile);
  if (!res.ok || !res.body) throw new Error('Robô não veio');
  const data = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  return new GLTFLoader().parseAsync(data, '');
}

const FLAT = `varying vec2 at; void main(){ vec4 w = modelMatrix * vec4(position,1.0); at = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`;

/** O logo deitado no chão. Acende da esquerda para a direita. */
function buildLogo(uniforms: Record<string, THREE.IUniform>) {
  const group = new THREE.Group();
  const paint = (color: string) =>
    new THREE.ShaderMaterial({
      uniforms: { ...uniforms, tint: { value: new THREE.Color(color).convertLinearToSRGB() } },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: FLAT,
      fragmentShader: `varying vec2 at; uniform vec3 tint; uniform float sweep; uniform float fade;
        void main(){
          float lit = smoothstep(0.0, 1.6, sweep - at.x);
          float edge = lit * (1.0 - lit) * 4.0;
          float away = 1.0 - smoothstep(6.0, 15.0, length(at)) * fade;
          gl_FragColor = vec4(mix(tint * 0.16, tint, lit) + edge * vec3(0.25,0.7,0.9), (0.35 + 0.65 * lit) * away);
        }`,
    });
  const flat = (d: string[], material: THREE.Material) => {
    const { paths } = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg">${d.map((p) => `<path fill-rule="evenodd" d="${p}"/>`).join('')}</svg>`);
    for (const path of paths) group.add(new THREE.Mesh(new THREE.ShapeGeometry(path.toShapes(), 24), material));
  };
  const cyan = paint(LOGO_CYAN);
  flat(LOGO_INK, paint('#ffffff'));
  flat(LOGO_ACCENT, cyan);
  for (const { cx, cy, line: [x1, y1, x2, y2] } of LOGO_TRACES) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(TRACE.r - TRACE.ring / 2, TRACE.r + TRACE.ring / 2, 48), cyan);
    ring.position.set(cx, cy, 0);
    const long = Math.hypot(x2 - x1, y2 - y1);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(long, TRACE.line), cyan);
    line.position.set((x1 + x2) / 2, (y1 + y2) / 2, 0);
    line.rotation.z = Math.atan2(y2 - y1, x2 - x1);
    const tip = new THREE.Mesh(new THREE.CircleGeometry(TRACE.line / 2, 16), cyan);
    tip.position.set(x2, y2, 0);
    group.add(ring, line, tip);
  }
  // O y do desenho cresce para baixo, que no chão é para a frente
  group.rotation.x = Math.PI / 2;
  group.scale.setScalar(S);
  group.position.set(px(0), 0.012, pz(0));
  return group;
}

/** Chão escuro com cruzes, um clarão em volta do portal e a onda que sai dele. */
function buildFloor(uniforms: Record<string, THREE.IUniform>) {
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(70, 70),
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: FLAT,
      fragmentShader: `varying vec2 at; uniform float glow; uniform float wave; uniform float shade;
        float line(float d, float w){ float a = fwidth(d) * 0.75; return 1.0 - smoothstep(w - a, w + a, abs(d)); }
        void main(){
          float r = length(at);
          vec2 cell = (fract(at / 1.15 + 0.5) - 0.5) * 1.15;
          float cross = max(line(cell.x, 0.012) * step(abs(cell.y), 0.075), line(cell.y, 0.012) * step(abs(cell.x), 0.075));
          float ripple = exp(-pow((r - wave) * 1.4, 2.0)) * (1.0 - smoothstep(6.0, 17.0, wave)) * step(0.01, wave);
          float far = 1.0 - smoothstep(9.0, 24.0, r);
          float halo = exp(-max(0.0, r - ${RING.toFixed(3)}) * 0.85) * glow;
          float body = shade * exp(-r * r * 1.7) * 0.7;
          vec3 c = vec3(0.0,0.69,0.94) * (halo * 0.42 + ripple * 0.35) + vec3(0.35,0.62,0.85) * cross * (0.28 + ripple * 1.2 + halo * 0.5) * far;
          float a = clamp(max(max(c.r, c.g), c.b), 0.0, 1.0);
          gl_FragColor = vec4(a > 0.0 ? c / a : c, a);
          gl_FragColor = mix(gl_FragColor, vec4(0.01,0.02,0.04,1.0), body);
        }`,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  return floor;
}

/** O fundo do buraco, a coluna de luz e as faíscas que sobem. */
function buildPortal(uniforms: Record<string, THREE.IUniform>) {
  const group = new THREE.Group();
  const hole = new THREE.Mesh(
    new THREE.CircleGeometry(HOLE, 64),
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: FLAT,
      fragmentShader: `varying vec2 at; uniform float open; void main(){ float r = length(at) / ${HOLE.toFixed(3)};
        float in_ = 1.0 - smoothstep(open - 0.02, open + 0.02, r);
        vec3 c = mix(vec3(0.0,0.05,0.09), vec3(0.1,0.78,1.0), pow(r, 3.0)); gl_FragColor = vec4(c, in_); }`,
    }),
  );
  hole.rotation.x = -Math.PI / 2;
  hole.position.y = 0.02;
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(RING * 1.02, HOLE * 1.05, 3.4, 72, 1, true),
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 at; void main(){ at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `varying vec2 at; uniform float beam; uniform float time; void main(){
        float rays = 0.65 + 0.35 * sin(at.x * 150.0 + time * 2.0) * sin(at.x * 62.0 - time * 1.3);
        gl_FragColor = vec4(vec3(0.05,0.62,0.95), pow(1.0 - at.y, 2.4) * rays * beam * 0.5); }`,
    }),
  );
  beam.position.y = 1.72;
  const COUNT = 90;
  const seed = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    seed[i * 3] = (i * 2.399963) % (Math.PI * 2);
    seed[i * 3 + 1] = ((i * 0.618034) % 1) * 0.9 + 0.1;
    seed[i * 3 + 2] = (i * 0.754877) % 1;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(seed, 3));
  const sparks = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `uniform float time; uniform float dust; uniform float dot; varying float a; void main(){
        float t = fract(position.z + time * (0.07 + position.y * 0.09));
        float r = ${RING.toFixed(3)} * (0.55 + position.y * 1.5);
        vec4 p = modelViewMatrix * vec4(cos(position.x + time * 0.06) * r, t * 3.6, sin(position.x + time * 0.06) * r, 1.0);
        a = sin(t * 3.14159) * dust; gl_PointSize = dot * (0.5 + position.y) / -p.z; gl_Position = projectionMatrix * p; }`,
      fragmentShader: `varying float a; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(0.35,0.85,1.0), a * pow(max(0.0, 1.0 - d), 1.8)); }`,
    }),
  );
  sparks.frustumCulled = false;
  group.add(hole, beam, sparks);
  return group;
}

async function create() {
  const file = loadRobot();
  file.catch(() => undefined);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.style.cssText = 'display:block;position:absolute;inset:0';
  canvas.setAttribute('aria-hidden', 'true');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 120);
  const key = applyStudioLight(scene, renderer, { extent: 4, exposure: 1.05 });
  renderer.shadowMap.enabled = false;
  key.castShadow = false;
  key.position.set(3, 5, 6);
  scene.environmentIntensity = 0.75;
  // A luz azul do portal nas costas e nos pés
  for (const [x, y, z, power] of [[-3, 2.2, -3, 26], [3.2, 1.6, -2.6, 20], [0, 0.15, 1.2, 3]]) {
    const light = new THREE.PointLight(LOGO_CYAN, power);
    light.position.set(x, y, z);
    scene.add(light);
  }

  const u = { sweep: { value: 99 }, fade: { value: 1 }, glow: { value: 1 }, wave: { value: 0 }, shade: { value: 1 }, open: { value: 0 }, beam: { value: 0.35 }, time: { value: 0 }, dust: { value: 0.7 }, dot: { value: 60 } };
  const logo = buildLogo(u);
  const portal = buildPortal(u);
  scene.add(buildFloor(u), logo, portal);
  scene.traverse((o) => {
    if (o instanceof THREE.Mesh || o instanceof THREE.Points) o.renderOrder = -1;
  });

  const { scene: robot, animations } = await file;
  const mixer = new THREE.AnimationMixer(robot);
  const clip = (name: string) => mixer.clipAction(animations.find((a) => a.name === name)!);
  const box = new THREE.Box3().setFromObject(robot, true);
  const size = HEIGHT / (box.max.y - box.min.y);
  robot.scale.setScalar(size);
  robot.position.y = HOVER - box.min.y * size;
  // Enquanto sobe, o que está abaixo do chão não aparece
  const clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)];
  const looks: Record<string, THREE.MeshPhysicalMaterialParameters> = {
    Porcelana: { color: '#eef2f8', roughness: 0.34, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.18 },
    Grafite: { roughness: 0.42, metalness: 0.5 },
    Azul: { color: '#0a78d6', roughness: 0.28, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.12 },
    Visor: { roughness: 0.1, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03 },
    Luz: { color: '#06202c', emissive: '#19c4ff', emissiveIntensity: 1.6, roughness: 0.3 },
    Reflexo: { emissive: '#ffffff', emissiveIntensity: 0.8 },
  };
  // Fora do arquivo 3D: dentro dele viraria blob:, que a proteção do site bloqueia
  const face = await new THREE.TextureLoader().loadAsync(faceFile);
  face.colorSpace = THREE.SRGBColorSpace;
  face.flipY = false;
  face.anisotropy = 8;
  const eyes: THREE.Object3D[] = [];
  let head: THREE.Object3D | null = null;
  robot.traverse((o) => {
    if (o.name === 'Cabeca') head = o;
    if (/^Olho/.test(o.name)) eyes.push(o);
    if (!(o instanceof THREE.Mesh)) return;
    o.frustumCulled = false;
    const old = o.material as THREE.MeshStandardMaterial;
    const map = old.name === 'Visor' ? face : null;
    o.material = new THREE.MeshPhysicalMaterial({ color: old.color, map, clippingPlanes, ...looks[old.name] });
    old.dispose();
  });
  scene.add(robot);
  const idle = clip('Flutuar').play();
  const intro = clip('Abertura').setLoop(THREE.LoopOnce, 1);
  intro.clampWhenFinished = true;
  let acting: THREE.AnimationAction | null = null;
  const rest = (from: THREE.AnimationAction) => idle.reset().crossFadeFrom(from, 0.4, false).play();
  mixer.addEventListener('finished', () => {
    if (acting) rest(acting);
    acting = null;
  });
  const act = (name: Act) => {
    if (acting || clock !== null || stillMascot()) return;
    acting = clip(name).reset().setLoop(THREE.LoopOnce, 1);
    acting.clampWhenFinished = true;
    acting.crossFadeFrom(idle, 0.25, false).play();
    wake();
  };

  let host: HTMLElement | null = null;
  let want: Framing = { x: 0, y: 0, far: 7.4 };
  const now: Framing = { ...want };
  let w = 0;
  let h = 0;
  /** Segundos de abertura; null quando ela não está passando. */
  let clock: number | null = null;
  let finish: (() => void) | null = null;
  let reveal: (() => void) | null = null;
  let blink = 2;
  let raf = 0;
  let last = 0;
  let touched = performance.now();
  let seen = true;
  let slow = 0;
  let cap = 2;
  const pointer = { x: 0, y: 0 };
  const gaze = { x: 0, y: 0 };
  const from = new THREE.Vector3();
  const look = new THREE.Vector3();

  const ratio = () => Math.min(devicePixelRatio || 1, qualityMode() === 'light' ? 1 : cap);
  const resize = () => {
    if (!host || !host.clientWidth || !host.clientHeight) return;
    w = host.clientWidth;
    h = host.clientHeight;
    renderer.setPixelRatio(ratio());
    renderer.setSize(w, h);
    camera.aspect = w / h;
    u.dot.value = h * ratio() * 0.085;
    draw();
    wake();
  };

  /** Posição da câmera: de cima, com o logo inteiro, até a frente do robô. */
  const aim = () => {
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const t = clock === null ? 1 : ease(part(clock, 1.05, 2.45));
    const top = (LOGO_HALF * 1.18) / (tan * camera.aspect);
    const orbit = clock === null ? 0 : (1 - out(part(clock, 1.8, OPENING_SEC))) * 0.55;
    const close = new THREE.Vector3(Math.sin(orbit) * now.far, 1.75, Math.cos(orbit) * now.far);
    from.set(LOGO_MIDDLE, top, 0.02).lerp(close, t);
    // Desce em arco, em vez de atravessar o chão em linha reta
    from.y += Math.sin(t * Math.PI) * 0.8;
    look.set(LOGO_MIDDLE, 0, 0).lerp(new THREE.Vector3(0, HOVER + HEIGHT * 0.44, 0), t);
    camera.position.copy(from);
    camera.lookAt(look);
    camera.setViewOffset(w, h, (-now.x * w * t) / 2, (-now.y * h * t) / 2, w, h);
  };

  const draw = () => {
    aim();
    renderer.render(scene, camera);
  };

  const tick = (time: number) => {
    raf = 0;
    const gap = time - last;
    const still = Math.abs(now.x - want.x) + Math.abs(now.y - want.y) + Math.abs(now.far - want.far) < 0.004;
    // Parado no lugar, 30 quadros por segundo bastam
    if (clock === null && still && !acting && gap < 30) {
      raf = requestAnimationFrame(tick);
      return;
    }
    if (!host || !seen || document.hidden) return;
    last = time;
    // O primeiro quadro pode vir com hora anterior à de `wake`: tempo negativo encerraria a animação
    const dt = Math.max(0, Math.min(0.05, gap / 1000));
    if (clock !== null && gap < 200) {
      // Computador que não acompanha perde nitidez, não a abertura
      slow = gap > 26 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 8 && cap > 0.8) {
        cap = Math.max(0.75, Math.min(cap, devicePixelRatio) * 0.7);
        slow = 0;
        renderer.setPixelRatio(ratio());
      }
    }
    u.time.value += dt;
    const k = 1 - Math.exp(-dt * 5);
    now.x += (want.x - now.x) * k;
    now.y += (want.y - now.y) * k;
    now.far += (want.far - now.far) * k;
    if (clock !== null) {
      clock += dt;
      const c = clock;
      u.sweep.value = LOGO_MIDDLE - LOGO_HALF - 1 + out(part(c, 0.15, 1.15)) * (LOGO_HALF * 2 + 4);
      u.fade.value = part(c, 1.2, 2.4);
      u.glow.value = part(c, 0.9, 1.6);
      u.wave.value = part(c, 1.5, 3.2) * 18;
      const opened = out(part(c, 1.35, 1.8)) * (1 - ease(part(c, 2.75, 3.3)));
      u.open.value = opened * 1.05;
      u.beam.value = Math.max(opened, 0.35 * part(c, 2.6, 3.4));
      u.dust.value = part(c, 1.3, 2.2) * (0.7 + opened);
      robot.visible = c > 1.4;
      u.shade.value = part(c, 2.5, 3);
      if (c >= REVEAL_AT) {
        reveal?.();
        reveal = null;
      }
      if (c >= OPENING_SEC) end();
    }
    mixer.update(dt);
    gaze.x += (pointer.x - gaze.x) * k;
    gaze.y += (pointer.y - gaze.y) * k;
    const follow = clock === null ? 1 : 0;
    if (head) {
      (head as THREE.Object3D).rotation.y += gaze.x * 0.5 * follow;
      (head as THREE.Object3D).rotation.x += gaze.y * 0.28 * follow;
    }
    blink -= dt;
    if (blink < 0) blink = 2.2 + Math.abs(Math.sin(time)) * 3;
    const lid = blink < 0.16 ? Math.max(0.08, Math.abs(blink - 0.08) / 0.08) : 1;
    for (const eye of eyes) eye.scale.y = lid;
    draw();
    if (clock === null && performance.now() - touched > REST_MS && !acting) return;
    raf = requestAnimationFrame(tick);
  };
  const wake = () => {
    touched = performance.now();
    if (raf || !host || !seen || document.hidden) return;
    if (stillMascot()) {
      Object.assign(now, want);
      draw();
      return;
    }
    last = performance.now() - 16;
    raf = requestAnimationFrame(tick);
  };
  const settle = () => {
    Object.assign(u.sweep, { value: 99 });
    u.fade.value = u.glow.value = u.shade.value = 1;
    u.wave.value = u.open.value = 0;
    u.beam.value = 0.35;
    u.dust.value = 0.7;
    robot.visible = true;
  };
  const end = () => {
    if (clock === null) return;
    clock = null;
    settle();
    rest(intro);
    finish?.();
    finish = null;
  };

  addEventListener(
    'pointermove',
    (e: PointerEvent) => {
      if (!host) return;
      const r = host.getBoundingClientRect();
      const x = r.left + (r.width * (1 + now.x)) / 2;
      const y = r.top + (r.height * (0.75 + now.y)) / 2;
      pointer.x = Math.max(-1, Math.min(1, (e.clientX - x) / 520));
      pointer.y = Math.max(-1, Math.min(1, (e.clientY - y) / 420));
      wake();
    },
    { passive: true },
  );
  document.addEventListener('visibilitychange', wake);
  const sizes = new ResizeObserver(resize);
  const sight = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    wake();
  });

  settle();
  renderer.localClippingEnabled = true;
  await studioReady(renderer);
  mixer.update(0.01);
  await renderer.compileAsync(scene, camera);

  return {
    act,
    /** Põe a cena neste lugar da página. Ela é uma só: sai de onde estava. */
    mount(place: HTMLElement, framing: Framing) {
      if (host) {
        sizes.unobserve(host);
        sight.unobserve(host);
      }
      host = place;
      want = framing;
      Object.assign(now, framing);
      seen = true;
      place.append(canvas);
      sizes.observe(place);
      sight.observe(place);
      resize();
    },
    unmount(place: HTMLElement) {
      if (host !== place) return;
      sizes.unobserve(place);
      sight.unobserve(place);
      host = null;
      canvas.remove();
    },
    /** Leva o robô para outro ponto do quadro, sem trocar de lugar na página. */
    glide(framing: Framing) {
      want = framing;
    },
    /** `onReveal` avisa quando é hora de mostrar a tela de baixo. */
    opening(onReveal: () => void): Promise<void> {
      reveal = onReveal;
      clock = 0;
      robot.visible = false;
      u.sweep.value = -99;
      idle.stop();
      intro.reset().play();
      return new Promise((resolve) => {
        finish = resolve;
        wake();
      });
    },
    skip: end,
  };
}
export type Stage = Awaited<ReturnType<typeof create>>;

let stage: Promise<Stage> | null = null;
/** A mesma cena serve à abertura, à entrada e às telas iniciais: um só contexto da placa de vídeo. */
export const mascotStage = (): Promise<Stage> => (stage ??= create());
