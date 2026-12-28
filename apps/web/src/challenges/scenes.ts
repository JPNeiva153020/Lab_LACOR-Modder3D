import { CITY_CHALLENGES } from './city.js';
import { FACTORY_CHALLENGES } from './factory.js';
import { FARM_CHALLENGES } from './farm.js';
import { HOSPITAL_CHALLENGES } from './hospital.js';
import { HOUSE_CHALLENGES } from './house.js';
import type { SceneId } from './places.js';
import type { Challenge, Level } from './types.js';

export interface SceneInfo {
  name: string;
  /** "na fazenda" */
  at: string;
  /** "da fazenda" */
  of: string;
  /** "A fazenda" */
  the: string;
  intro: string;
  /** O que se conquista ao concluir todos os projetos de um nível. */
  goals: Record<Level, string>;
  challenges: Challenge[];
}

export const SCENES: Record<SceneId, SceneInfo> = {
  casa: {
    name: 'Casa',
    at: 'na casa',
    of: 'da casa',
    the: 'A casa',
    intro: 'Um morador conta o problema. Resolva o dia a dia de uma família.',
    goals: { inicial: 'A casa percebe e avisa', medio: 'A casa se cuida sozinha', dificil: 'A casa pensa antes de agir' },
    challenges: HOUSE_CHALLENGES,
  },
  fazenda: {
    name: 'Fazenda',
    at: 'na fazenda',
    of: 'da fazenda',
    the: 'A fazenda',
    intro: 'Bichos, estufa, silo e roça. Aqui o objetivo é produzir sem perder nada.',
    goals: { inicial: 'Nenhum bicho em perigo', medio: 'Nenhuma planta perdida', dificil: 'A fazenda trabalha à noite' },
    challenges: FARM_CHALLENGES,
  },
  hospital: {
    name: 'Hospital',
    at: 'no hospital',
    of: 'do hospital',
    the: 'O hospital',
    intro: 'Leitos, vacinas, isolamento e ambulância. Aqui o objetivo é cuidar das pessoas a tempo.',
    goals: { inicial: 'Ninguém fica sem cuidado', medio: 'Nenhum chamado se perde', dificil: 'A urgência não espera' },
    challenges: HOSPITAL_CHALLENGES,
  },
  cidade: {
    name: 'Cidade',
    at: 'na cidade',
    of: 'da cidade',
    the: 'A cidade',
    intro: 'Rua, trem, praça e escola. Aqui o objetivo é todo mundo circular em segurança.',
    goals: { inicial: 'A rua avisa do perigo', medio: 'A cidade se movimenta', dificil: 'Carros e pedestres em paz' },
    challenges: CITY_CHALLENGES,
  },
  fabrica: {
    name: 'Fábrica',
    at: 'na fábrica',
    of: 'da fábrica',
    the: 'A fábrica',
    intro: 'Esteira, prensa e motores. Aqui o objetivo é produzir com qualidade e sem acidente.',
    goals: { inicial: 'Zero acidente, zero defeito', medio: 'A linha não para', dificil: 'A fábrica se organiza' },
    challenges: FACTORY_CHALLENGES,
  },
};

export const SCENE_IDS = Object.keys(SCENES) as SceneId[];
export const ALL_CHALLENGES: Challenge[] = SCENE_IDS.flatMap((id) => SCENES[id].challenges);
export const findChallenge = (id: string | null | undefined): Challenge | undefined => ALL_CHALLENGES.find((c) => c.id === id);
export const sceneOf = (c: Challenge): SceneId => c.scene ?? 'casa';
/** O seguinte no mesmo cenário. */
export function nextChallenge(c: Challenge): Challenge | undefined {
  const { challenges } = SCENES[sceneOf(c)];
  return challenges[challenges.indexOf(c) + 1];
}
