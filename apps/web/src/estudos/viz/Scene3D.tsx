import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export { THREE };

export const token = (name: string) => new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim() || '#888888');

export interface Stage {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  canvas: HTMLCanvasElement;
  /** Pede um quadro; parado, a placa de vídeo descansa. */
  draw: () => void;
  /** Chama a cada quadro até devolver false. */
  animate: (step: (seconds: number) => boolean) => void;
}

interface Props<S> {
  /** Monta a cena uma vez e devolve a função que a atualiza. */
  build: (stage: Stage) => (state: S) => void;
  state: S;
  label: string;
  eye?: [number, number, number];
  look?: [number, number, number];
  className?: string;
  zoom?: boolean;
  /** Proporção para a qual a cena foi enquadrada; em tela mais estreita a câmera abre para caber tudo. */
  wide?: number;
}

const free = (root: THREE.Object3D) =>
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    for (const x of [m.material].flat()) x?.dispose();
  });

export function Scene3D<S>({ build, state, label, eye = [4, 3.4, 6], look = [0, 0, 0], className = 'h-[320px]', zoom = false, wide = 1.3 }: Props<S>) {
  const box = useRef<HTMLDivElement | null>(null);
  const update = useRef<((s: S) => void) | null>(null);
  const [failed, setFailed] = useState(false);
  const latest = useRef({ build, state });
  latest.current = { build, state };

  useEffect(() => {
    const host = box.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const { domElement: canvas } = renderer;
    canvas.style.cssText = 'width:100%;height:100%;display:block;touch-action:pan-y';
    host.append(canvas);
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(4, 7, 5);
    scene.add(sun);
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
    camera.position.set(...eye);
    const controls = new OrbitControls(camera, canvas);
    controls.target.set(...look);
    controls.enableZoom = zoom;
    controls.enablePan = false;
    controls.update();

    let asked = 0;
    let last = 0;
    let steps: Array<(s: number) => boolean> = [];
    const frame = (now: number) => {
      asked = 0;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      steps = steps.filter((s) => s(dt));
      renderer.render(scene, camera);
      if (steps.length) draw();
      else last = 0;
    };
    const draw = () => {
      asked ||= requestAnimationFrame(frame);
    };
    controls.addEventListener('change', draw);
    const size = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = host;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(19)) * Math.max(1, (wide * h) / w)));
      camera.updateProjectionMatrix();
      draw();
    });
    size.observe(host);
    const stage: Stage = { scene, camera, canvas, draw, animate: (s) => (steps.push(s), draw()) };
    update.current = latest.current.build(stage);
    update.current(latest.current.state);
    // Trocar o tema muda as cores da cena
    const theme = new MutationObserver(() => {
      update.current?.(latest.current.state);
      draw();
    });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-accent'] });
    draw();
    return () => {
      cancelAnimationFrame(asked);
      steps = [];
      theme.disconnect();
      size.disconnect();
      controls.dispose();
      free(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      update.current = null;
    };
    // A cena é montada uma vez; o que muda entra por state
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => update.current?.(state), [state]);

  if (failed) return <p className="p-4 text-[13px] text-ink-2">Este navegador não conseguiu abrir a cena 3D. O resto da página funciona igual.</p>;
  return <div ref={box} role="img" aria-label={label} className={`w-full ${className} cursor-grab active:cursor-grabbing`} />;
}

export const box3 = (w: number, h: number, d: number, color: THREE.ColorRepresentation) =>
  new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.1 }));

/** Texto dentro da cena, sempre virado para a câmera. */
export function label3(text: string, height = 0.4, color = '#e8edf4'): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const c = canvas.getContext('2d')!;
  const font = "600 64px 'Inter Variable', 'Segoe UI', sans-serif";
  c.font = font;
  canvas.width = Math.ceil(c.measureText(text).width) + 16;
  canvas.height = 84;
  c.font = font;
  c.fillStyle = color;
  c.textBaseline = 'middle';
  c.fillText(text, 8, 44);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false }));
  sprite.scale.set((height * canvas.width) / canvas.height, height, 1);
  return sprite;
}
