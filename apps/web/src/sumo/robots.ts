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

const house = (id: string, name: string, summary: string, build: Partial<SumoBuild>, strategy: Partial<SumoStrategy> = {}) => ({
  id: `casa-${id}`,
  name,
  summary,
  build: { ...DEFAULT_SUMO_BUILD, ...build },
  strategy: { ...DEFAULT_STRATEGY, ...strategy },
  code: null,
});

/** Adversários prontos, do mais fácil ao mais difícil. Servem também de ponto de partida. */
export const HOUSE_ROBOTS: (SumoRobot & { summary: string })[] = [
  house(
    'aprendiz',
    'Aprendiz',
    'Motor amarelo, roda de plástico e sem rampa. Bom para a primeira luta.',
    { motor: 'tt', tire: 'plastico', blade: 'nenhuma', battery: 'aaa_4x', chassis: 'impresso', ballastG: 60, eyes: { front: true, diagonal: false, side: false, rear: false }, eyeRangeCm: 40 },
    { attackPct: 80, searchPct: 60 },
  ),
  house(
    'trator',
    'Trator',
    'Pesado, forte e lento. Difícil de tirar do lugar, fácil de pegar pelo lado.',
    { motor: 'hp150', tire: 'borracha', blade: 'impressa', bladeDeg: 40, bladeGapMm: 0.5, wheelMm: 28, ballastG: 210 },
    { search: 'spin', attack: 'smooth' },
  ),
  house(
    'relampago',
    'Relâmpago',
    'Leve e muito rápido. Dá a volta e bate de lado.',
    { motor: 'hp30', chassis: 'carbono', blade: 'aco', bladeDeg: 20, wheelMm: 30, ballastG: 130, eyes: { front: true, diagonal: true, side: true, rear: false } },
    { opening: 'curve', attackPct: 90, searchPct: 40, escapeMs: 160 },
  ),
  house(
    'sentinela',
    'Sentinela',
    'Vê tudo em volta, tem saia nas laterais e espera você errar.',
    { motor: 'hp100', skirts: true, ballastG: 150, eyes: { front: true, diagonal: true, side: true, rear: true }, edges: 4, eyeRangeCm: 50 },
    { opening: 'turn', search: 'wait', searchPct: 60 },
  ),
  house(
    'navalha',
    'Navalha',
    'Lâmina de aço rente ao chão e peso no limite. Nível de campeonato.',
    { motor: 'hp75', bladeDeg: 20, bladeGapMm: 0, ballastG: 190, axleMm: 16, ballastMm: 18, eyes: { front: true, diagonal: true, side: true, rear: false }, edges: 2, eyeRangeCm: 80 },
    { attackPct: 100, searchPct: 60 },
  ),
];
