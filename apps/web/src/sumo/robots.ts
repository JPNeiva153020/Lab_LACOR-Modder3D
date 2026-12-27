import { DEFAULT_SUMO_BUILD, type SumoBuild } from '@lacor/physics-arena';
import { DEFAULT_STRATEGY, type SumoStrategy } from './strategy.js';

/** Robô da oficina. Sem código próprio, luta com a estratégia. */
export interface SumoRobot {
  id: string;
  name: string;
  build: SumoBuild;
  strategy: SumoStrategy;
  code: string | null;
}

export type SumoLevel = 'facil' | 'medio' | 'dificil';
export const LEVELS: readonly SumoLevel[] = ['facil', 'medio', 'dificil'];
export const LEVEL_TEXT: Record<SumoLevel, { name: string; cup: string }> = {
  facil: { name: 'Fácil', cup: 'Robôs de quem está começando, e alguns médios.' },
  medio: { name: 'Médio', cup: 'Robôs bem montados, e alguns de campeonato.' },
  dificil: { name: 'Difícil', cup: 'Quase só robôs de campeonato, ajustados lutando uns contra os outros.' },
};

const house = (level: SumoLevel, id: string, name: string, summary: string, build: Partial<SumoBuild>, strategy: Partial<SumoStrategy> = {}) => ({
  id: `casa-${id}`,
  level,
  name,
  summary,
  build: { ...DEFAULT_SUMO_BUILD, ...build },
  strategy: { ...DEFAULT_STRATEGY, ...strategy },
  code: null,
});

/** Adversários prontos, do mais fácil ao mais difícil. Servem também de ponto de partida. */
export const HOUSE_ROBOTS: (SumoRobot & { summary: string; level: SumoLevel })[] = [
  house(
    'facil',
    'aprendiz',
    'Aprendiz',
    'Motor amarelo, roda de plástico e sem rampa. Bom para a primeira luta.',
    { motor: 'tt', tire: 'plastico', blade: 'nenhuma', battery: 'aaa_4x', chassis: 'impresso', ballastG: 60, eyes: { front: true, diagonal: false, side: false, rear: false }, eyeRangeCm: 40 },
    { attackPct: 80, searchPct: 60 },
  ),
  house(
    'facil',
    'vigia',
    'Vigia',
    'Anda em volta do dojô com pneu de borracha. Distraído, mas empurra quando acha você.',
    { motor: 'hp100', tire: 'borracha', blade: 'impressa', bladeDeg: 35, bladeGapMm: 0.8, chassis: 'impresso', ballastG: 120, eyes: { front: true, diagonal: false, side: false, rear: false }, eyeRangeCm: 40 },
    { opening: 'turn', search: 'patrol', attack: 'smooth', attackPct: 80, searchPct: 50, unstick: false },
  ),
  house(
    'facil',
    'trator',
    'Trator',
    'Pesado, forte e lento. Difícil de tirar do lugar, fácil de pegar pelo lado.',
    { motor: 'hp150', tire: 'borracha', blade: 'impressa', bladeDeg: 40, bladeGapMm: 0.5, wheelMm: 28, ballastG: 210 },
    { search: 'spin', attack: 'smooth' },
  ),
  house(
    'facil',
    'caixote',
    'Caixote',
    'Quadrado, de acrílico, com motor comum. Empurra pouco, mas não desiste.',
    { motor: 'comum100', tire: 'borracha', blade: 'nenhuma', chassis: 'acrilico', battery: 'nimh_5x', ballastG: 90, eyes: { front: true, diagonal: false, side: false, rear: false }, eyeRangeCm: 50, look: { shell: 'grade', color: '#e8590c' } },
    { search: 'sweep', searchPct: 70, unstick: false },
  ),
  house(
    'facil',
    'mosquito',
    'Mosquito',
    'Corre muito e não pesa nada. Se pegar você de lado, incomoda.',
    { motor: 'hp30', tire: 'espuma', blade: 'impressa', bladeGapMm: 1.4, chassis: 'impresso', battery: 'lipo_2s_mini', ballastG: 20, eyes: { front: true, diagonal: false, side: false, rear: false }, eyeRangeCm: 50, look: { shell: 'aleta', color: '#1f9d55' } },
    { opening: 'curve', attackPct: 70, searchPct: 35, unstick: false },
  ),
  house(
    'facil',
    'jipe',
    'Jipe',
    'Quatro rodas pequenas de borracha. Firme, mas demora a virar.',
    { motor: 'comum100', motorCount: 4, wheelMm: 26, tire: 'borracha', blade: 'impressa', bladeGapMm: 1, chassis: 'acrilico', ballastG: 120, eyes: { front: true, diagonal: false, side: false, rear: false }, look: { shell: 'capota', color: '#1f9d55' } },
    { search: 'patrol', attack: 'smooth', searchPct: 60 },
  ),
  house(
    'medio',
    'relampago',
    'Relâmpago',
    'Leve e muito rápido. Dá a volta e bate de lado.',
    { motor: 'hp30', chassis: 'carbono', blade: 'aco', bladeDeg: 20, wheelMm: 30, ballastG: 130, eyes: { front: true, diagonal: true, side: true, rear: false } },
    { opening: 'curve', attackPct: 90, searchPct: 40, escapeMs: 160 },
  ),
  house(
    'medio',
    'sentinela',
    'Sentinela',
    'Vê tudo em volta, tem saia nas laterais e espera você errar.',
    { motor: 'hp100', skirts: true, ballastG: 150, eyes: { front: true, diagonal: true, side: true, rear: true }, edges: 4, eyeRangeCm: 50 },
    { opening: 'turn', search: 'wait', searchPct: 60 },
  ),
  house(
    'medio',
    'cometa',
    'Cometa',
    'Rápido, com rampa também atrás: empurra de frente e de ré.',
    { motor: 'hp50', chassis: 'carbono', bladeDeg: 20, wheelMm: 30, rearBlade: true, ballastG: 163, ballastMm: 11, eyes: { front: true, diagonal: true, side: true, rear: false } },
    { opening: 'curve', attackPct: 90, searchPct: 40, escapeMs: 160, unstick: false },
  ),
  house(
    'medio',
    'touro',
    'Touro',
    'Chassi de aço e motor muito forte. Bate em trancos até entrar por baixo.',
    { motor: 'hp150', chassis: 'aco', blade: 'aluminio', bladeDeg: 28, tire: 'poliuretano', ballastG: 120, wheelMm: 34, eyes: { front: true, diagonal: true, side: false, rear: false }, look: { shell: 'grade', color: '#22262b' } },
    { attack: 'pulse', unstick: false, searchPct: 70 },
  ),
  house(
    'medio',
    'pendulo',
    'Pêndulo',
    'Varre para um lado e para o outro. Quase nunca dá as costas.',
    { motor: 'hp75', blade: 'aluminio', bladeDeg: 25, bladeGapMm: 0.2, tire: 'poliuretano', ballastG: 190, eyes: { front: true, diagonal: true, side: true, rear: false }, look: { shell: 'aleta', color: '#6f42c1' } },
    { opening: 'dodge', search: 'sweep', searchPct: 50 },
  ),
  house(
    'medio',
    'tanque',
    'Tanque',
    'Tração nas quatro rodas e saia dos lados. Não sai do lugar fácil.',
    { motor: 'hp100', motorCount: 4, wheelMm: 28, blade: 'aluminio', bladeDeg: 25, bladeGapMm: 0, skirts: true, ballastG: 120, eyes: { front: true, diagonal: true, side: true, rear: false }, look: { shell: 'capota', color: '#0fa3a3' } },
    { search: 'spin', searchPct: 70 },
  ),
  house(
    'dificil',
    'navalha',
    'Navalha',
    'Lâmina de aço rente ao chão e peso no limite. Nível de campeonato.',
    { motor: 'hp75', bladeDeg: 20, bladeGapMm: 0, ballastG: 190, axleMm: 16, ballastMm: 18, eyes: { front: true, diagonal: true, side: true, rear: false }, edges: 2, eyeRangeCm: 80 },
    { attackPct: 100, searchPct: 60 },
  ),
  house(
    'dificil',
    'bisturi',
    'Bisturi',
    'Chassi de carbono e nunca recua na trombada: ganha quem tiver a lâmina mais baixa.',
    { motor: 'hp75', chassis: 'carbono', bladeDeg: 20, bladeGapMm: 0, ballastG: 235, axleMm: 18, ballastMm: 18, eyes: { front: true, diagonal: true, side: true, rear: false }, eyeRangeCm: 80 },
    { searchPct: 60, unstick: false },
  ),
  house(
    'dificil',
    'aroeira',
    'Aroeira',
    'Peso no limite, saia dos lados e lâmina rente ao chão. Quase não dá para entrar por baixo.',
    { motor: 'hp75', bladeDeg: 22, bladeGapMm: 0, skirts: true, ballastG: 200, axleMm: 18.5, ballastMm: 18, eyeRangeCm: 80 },
    { searchPct: 60, escapeMs: 158 },
  ),
  house(
    'dificil',
    'guilhotina',
    'Guilhotina',
    'Lâmina de estilete, a mais baixa da oficina. De frente, entra por baixo de quase todos.',
    { motor: 'hp75', blade: 'estilete', bladeDeg: 20, bladeGapMm: 0, ballastG: 212, axleMm: 18, ballastMm: 18, eyes: { front: true, diagonal: true, side: true, rear: false }, eyeRangeCm: 80, look: { shell: 'aleta', color: '#22262b' } },
    { searchPct: 60, unstick: false },
  ),
  house(
    'dificil',
    'fantasma',
    'Fantasma',
    'Desvia na largada e ataca pelo lado, mais rápido que os outros de campeonato.',
    { motor: 'hp50', chassis: 'carbono', bladeDeg: 20, bladeGapMm: 0, ballastG: 225, axleMm: 18, ballastMm: 18, eyes: { front: true, diagonal: true, side: true, rear: false }, eyeRangeCm: 80, look: { shell: 'capota', color: '#e9ecef' } },
    { opening: 'dodge', searchPct: 45, escapeMs: 160, unstick: false },
  ),
  house(
    'dificil',
    'fortaleza',
    'Fortaleza',
    'Rampa na frente e atrás, saia dos lados. Não tem lado fraco.',
    { motor: 'hp100', chassis: 'carbono', bladeDeg: 20, bladeGapMm: 0, rearBlade: true, skirts: true, ballastG: 195, axleMm: 18, ballastMm: 18, eyes: { front: true, diagonal: true, side: true, rear: false }, eyeRangeCm: 80, look: { shell: 'grade', color: '#d6336c' } },
    { searchPct: 70, unstick: false },
  ),
];
