/** Quanto de nitidez a máquina aguenta em movimento. Parado, a imagem é sempre a melhor. */
export type QualityMode = 'auto' | 'max' | 'light';

const KEY = 'lacor_quality';
const MIN_SCALE = 0.5;
/** Abaixo de uns 48 quadros por segundo o olho já percebe. */
const SLOW_MS = 21;
const FAST_MS = 17.5;

const read = (): { mode: QualityMode; scale: number } => {
  try {
    const { mode, scale } = JSON.parse(localStorage.getItem(KEY) ?? '{}') as { mode?: QualityMode; scale?: number };
    return {
      mode: mode === 'max' || mode === 'light' ? mode : 'auto',
      scale: typeof scale === 'number' && scale >= MIN_SCALE && scale <= 1 ? scale : 1,
    };
  } catch {
    return { mode: 'auto', scale: 1 };
  }
};

export interface QualityMeter {
  readonly scale: number;
  /** Um intervalo entre dois quadros seguidos do mesmo movimento. */
  note: (ms: number) => void;
}

/** Aprende com os quadros: desce logo quando pesa, e só volta a subir depois de muito tempo folgado. */
export function createQualityMeter(start = 1, onChange: (scale: number) => void = () => undefined): QualityMeter {
  let scale = start;
  let slow = 0;
  let calm = 0;
  let patience = 240;
  let raisedAgo = Infinity;
  const set = (next: number) => {
    scale = Math.round(Math.min(1, Math.max(MIN_SCALE, next)) * 100) / 100;
    slow = calm = 0;
    onChange(scale);
  };
  return {
    get scale() {
      return scale;
    },
    note: (ms) => {
      raisedAgo += 1;
      // Um tranco isolado (abrir uma peça, coleta de lixo) não é falta de placa de vídeo
      slow = ms > SLOW_MS ? slow + 1 : Math.max(0, slow - 0.5);
      calm = ms < FAST_MS ? calm + 1 : 0;
      if (slow >= 5 && scale > MIN_SCALE) {
        // Subiu e pesou de novo: espera bem mais antes de tentar outra vez
        if (raisedAgo < 120) patience = Math.min(patience * 4, 20_000);
        set(scale * (ms > SLOW_MS * 2 ? 0.7 : 0.85));
      } else if (calm >= patience && scale < 1) {
        raisedAgo = 0;
        set(scale + 0.1);
      }
    },
  };
}

const saved = read();
let mode = saved.mode;
const save = (scale: number) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ mode, scale }));
  } catch {
    // Sem armazenamento, aprende de novo na próxima vez
  }
};
/** Uma medida só para o site todo: o que um estúdio aprende já vale no outro. */
const meter = createQualityMeter(saved.scale, save);

const listeners = new Set<() => void>();
/** Avisa quando a pessoa troca a qualidade. Devolve quem desfaz. */
export function onQualityChange(redraw: () => void): () => void {
  listeners.add(redraw);
  return () => void listeners.delete(redraw);
}

export const qualityMode = (): QualityMode => mode;
export function setQualityMode(next: QualityMode): void {
  mode = next;
  save(meter.scale);
  listeners.forEach((redraw) => redraw());
}
/** Quadro que demorou pelo processador não melhora com menos pontos: nesse caso a nitidez fica. */
export const noteFrame = (ms: number, cpuMs = 0): void => {
  if (mode === 'auto' && (ms < FAST_MS || cpuMs < ms * 0.6)) meter.note(ms);
};

/** Pontos da tela por ponto da imagem. */
export function pixelRatio(moving: boolean): number {
  const screen = Math.min(window.devicePixelRatio || 1, mode === 'max' ? 2 : 1.5);
  if (mode === 'light') return moving ? Math.min(screen, 0.75) : Math.min(screen, 1);
  return moving && mode === 'auto' ? screen * meter.scale : screen;
}
