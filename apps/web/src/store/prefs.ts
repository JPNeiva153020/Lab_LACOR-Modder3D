import { create } from 'zustand';

export const THEMES = { dark: 'Escuro', light: 'Claro', system: 'Igual ao computador' } as const;
/** Verde, amarelo e vermelho ficam de fora: na tela eles querem dizer certo, atenção e erro. */
export const ACCENTS = { blue: 'Azul', teal: 'Turquesa', purple: 'Roxo', pink: 'Rosa', orange: 'Laranja' } as const;
export const MOTIONS = { system: 'Igual ao computador', on: 'Ligadas', off: 'Desligadas' } as const;
export const CODE_WIDTH = { min: 320, max: 900, default: 480 } as const;

export interface Prefs {
  theme: keyof typeof THEMES;
  accent: keyof typeof ACCENTS;
  motion: keyof typeof MOTIONS;
  /** Lado do editor na aba EV3 e SPIKE. */
  codeSide: 'left' | 'right';
  codeWidth: number;
  /** Painel de portas e montagem à mostra. */
  setupOpen: boolean;
  /** Ícone dos assistentes na barra de cima. Sem ele, ainda se chega pela busca. */
  assistant: boolean;
}

export const DEFAULT_PREFS: Prefs = { theme: 'dark', accent: 'blue', motion: 'system', codeSide: 'right', codeWidth: CODE_WIDTH.default, setupOpen: true, assistant: true };
const KEY = 'lacor_prefs';

/** Só aceita o que a tela conhece: o que estiver estragado volta ao padrão. */
export function readPrefs(text: string | null): Prefs {
  let saved: Partial<Record<keyof Prefs, unknown>> = {};
  try {
    const value: unknown = JSON.parse(text ?? '{}');
    if (value && typeof value === 'object') saved = value;
  } catch {
    // Texto estragado: fica o padrão
  }
  const { theme, accent, motion, codeSide, codeWidth, setupOpen, assistant } = saved;
  return {
    theme: typeof theme === 'string' && Object.hasOwn(THEMES, theme) ? (theme as Prefs['theme']) : DEFAULT_PREFS.theme,
    accent: typeof accent === 'string' && Object.hasOwn(ACCENTS, accent) ? (accent as Prefs['accent']) : DEFAULT_PREFS.accent,
    motion: typeof motion === 'string' && Object.hasOwn(MOTIONS, motion) ? (motion as Prefs['motion']) : DEFAULT_PREFS.motion,
    codeSide: codeSide === 'left' ? 'left' : 'right',
    codeWidth:
      typeof codeWidth === 'number' && Number.isFinite(codeWidth)
        ? Math.min(CODE_WIDTH.max, Math.max(CODE_WIDTH.min, Math.round(codeWidth)))
        : CODE_WIDTH.default,
    setupOpen: setupOpen !== false,
    assistant: assistant !== false,
  };
}

function load(): Prefs {
  try {
    return readPrefs(localStorage.getItem(KEY));
  } catch {
    return DEFAULT_PREFS;
  }
}

export const usePrefs = create<Prefs & { set: (patch: Partial<Prefs>) => void }>((set, get) => ({
  ...load(),
  set: (patch) => {
    const next = readPrefs(JSON.stringify({ ...get(), ...patch }));
    set(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // Sem localStorage a escolha vale só até fechar a página
    }
  },
}));

/** Menos movimento: vale a escolha em Aparência; sem ela, a do aparelho. */
export function calm(): boolean {
  const { motion } = usePrefs.getState();
  return motion === 'system' ? matchMedia('(prefers-reduced-motion: reduce)').matches : motion === 'off';
}

/** O robô e a abertura fazem parte da marca: só param para quem desligar as animações em Aparência. */
export const stillMascot = (): boolean => usePrefs.getState().motion === 'off';

/** Põe tema e cor na página e acompanha as mudanças, inclusive a do computador. */
export function startAppearance(): void {
  const lightSystem = matchMedia('(prefers-color-scheme: light)');
  const apply = () => {
    const { theme, accent } = usePrefs.getState();
    const { dataset } = document.documentElement;
    dataset.theme = theme === 'system' ? (lightSystem.matches ? 'light' : 'dark') : theme;
    dataset.accent = accent;
    // Desligadas aqui: nada se mexe. Desligadas no aparelho: só aparecer de leve, sem deslocar
    dataset.motion = !calm() ? 'full' : stillMascot() ? 'calm' : 'soft';
  };
  apply();
  usePrefs.subscribe(apply);
  lightSystem.addEventListener('change', apply);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', apply);
}
