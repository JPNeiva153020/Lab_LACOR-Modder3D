import type * as THREE from 'three';
import { studioReady } from './studioLight.js';
import { noteFrame, onQualityChange, pixelRatio } from './quality.js';

export interface FrameLoop {
  /** Pede quadros. Pedir várias vezes no mesmo quadro continua sendo um desenho só. */
  wake: (frames?: number) => void;
  /** Como wake, para quando só a câmera andou: as sombras já calculadas continuam valendo. */
  look: (frames?: number) => void;
  /** Prepara os materiais sem congelar a página, e só então desenha. */
  prepare: (scene: THREE.Scene, camera: THREE.Camera) => void;
  /** Depois de mudar o tamanho da tela. */
  resize: (width: number, height: number) => void;
  stop: () => void;
}

interface Options {
  renderer: THREE.WebGLRenderer;
  /** Desenha um quadro. Devolver true mantém a animação. */
  draw: (now: number, dtSec: number) => boolean | void;
  /** Aba escondida ou estúdio fechado não gasta nada. */
  visible: () => boolean;
}

let lastFrame = -Infinity;
/** Espera a pessoa parar de mexer na cena: miniatura não disputa com o que ela está fazendo. */
export async function whenCalm(): Promise<void> {
  for (let i = 0; i < 40; i++) {
    await new Promise((resolve) => setTimeout(resolve, i === 0 ? 0 : 60));
    if (performance.now() - lastFrame > 200) return;
  }
}

/** Quadros seguidos têm menos que isto entre eles; acima, a tela estava parada. */
const SAME_MOVE_MS = 250;
const SETTLE_MS = 140;

/**
 * O único lugar que agenda desenho 3D. O OrbitControls avisa "mudou" de dentro do próprio quadro;
 * quando cada estúdio agendava por conta própria, um giro virava dezenas de desenhos por quadro.
 */
export function createFrameLoop({ renderer, draw, visible }: Options): FrameLoop {
  let id = 0;
  let left = 0;
  let stopped = false;
  let preparing = 1;
  let last = 0;
  let streak = 0;
  let cpu = 0;
  let ratio = 0;
  let width = 0;
  let height = 0;
  let settle: ReturnType<typeof setTimeout> | undefined;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  const setRatio = (next: number) => {
    if (Math.abs(next - ratio) < 0.01 || width === 0) return;
    ratio = next;
    renderer.setPixelRatio(next);
  };
  const ask = () => {
    if (!id && !stopped && preparing === 0) id = requestAnimationFrame(tick);
  };
  /** Parou de mexer: um último quadro com a nitidez toda. */
  const sharpen = () => {
    if (stopped || id || preparing > 0 || !visible()) return;
    if (Math.abs(pixelRatio(false) - ratio) < 0.01) return;
    setRatio(pixelRatio(false));
    draw(performance.now(), 0);
  };
  const tick = (now: number) => {
    id = 0;
    if (stopped) return;
    if (!visible()) {
      last = 0;
      streak = 0;
      return;
    }
    const gap = now - last;
    const moving = last > 0 && gap < SAME_MOVE_MS;
    streak = moving ? streak + 1 : 0;
    // Os primeiros quadros incluem montar a cena, e não dizem nada sobre a placa de vídeo
    if (streak > 3) noteFrame(gap, cpu);
    setRatio(pixelRatio(streak > 3));
    last = lastFrame = now;
    left = Math.max(0, left - 1);
    const began = performance.now();
    const keep = draw(now, moving ? Math.min(0.05, gap / 1000) : 0.008) === true;
    cpu = performance.now() - began;
    if (keep) renderer.shadowMap.needsUpdate = true;
    if (keep || left > 0) ask();
    clearTimeout(settle);
    settle = setTimeout(sharpen, SETTLE_MS);
  };
  const look = (frames = 2) => {
    left = Math.max(left, frames);
    ask();
  };

  /** Segura o desenho até a tarefa acabar, sem congelar a página. */
  const hold = (task: Promise<unknown>) =>
    void task
      .catch(() => undefined)
      .then(() => {
        preparing -= 1;
        renderer.shadowMap.needsUpdate = true;
        look(3);
      });
  const lit = studioReady(renderer);
  hold(lit);
  const forget = onQualityChange(() => look(2));

  return {
    look,
    prepare: (scene, camera) => {
      preparing += 1;
      hold(lit.then(() => (stopped ? undefined : renderer.compileAsync(scene, camera))));
    },
    wake: (frames = 2) => {
      renderer.shadowMap.needsUpdate = true;
      look(frames);
    },
    resize: (w, h) => {
      width = w;
      height = h;
      ratio = pixelRatio(false);
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height);
      renderer.shadowMap.needsUpdate = true;
      look(2);
    },
    stop: () => {
      stopped = true;
      forget();
      clearTimeout(settle);
      if (id) cancelAnimationFrame(id);
    },
  };
}
