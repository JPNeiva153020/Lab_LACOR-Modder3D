import type { FirmwareLanguage } from '@lacor/schema';
import type { ProjectLesson } from '../learn/projectLessons.js';
import type { PartKey } from './parts.js';
import type { Device, HouseState, SceneId, SpotId } from './places.js';

export type Level = 'inicial' | 'medio' | 'dificil';
export const LEVELS: Record<Level, string> = { inicial: 'Inicial', medio: 'Médio', dificil: 'Difícil' };

export interface SensorRole {
  /** O que este sensor precisa descobrir, como pergunta. */
  ask: string;
  part: PartKey;
  /** As peças oferecidas, com a certa entre elas. */
  options: PartKey[];
  spots: SpotId[];
  /** Por que esta peça neste lugar resolve. */
  why: string;
}

/** Ligado, desligado, ou uma faixa: ângulo do servo, e de 0 a 1 para a força das outras saídas. */
export type Want = 'on' | 'off' | [min: number, max: number];

export interface Phase {
  /** O que acontece na casa, no presente. */
  say: string;
  secs: number;
  /** Valor de cada sensor, na ordem de sensors. */
  read: Array<number | boolean>;
  want: Partial<Record<PartKey, Want>>;
  /** Tempo, em segundos, que o projeto tem para reagir. */
  settle?: number;
  house: HouseState;
}

export interface Challenge {
  id: string;
  /** Onde se passa. Sem valor, é a casa. */
  scene?: SceneId;
  title: string;
  level: Level;
  /** Uma linha, para o cartão. */
  summary: string;
  /** A situação, contada por quem mora na casa. */
  brief: string;
  /** O que a casa precisa fazer quando estiver pronto. */
  goal: string;
  sensors: SensorRole[];
  outputs: Array<{ part: PartKey; device: Device; label: string }>;
  phases: Phase[];
  /** Do empurrão mais leve ao mais direto. */
  hints: [string, string, string];
  language: { best: FirmwareLanguage; why: string };
  /** Módulo da área de aprender. */
  study: string;
  /** Sem o C++, vale o que o Python vira. */
  solution: { cpp?: string; python: string };
  /** Nos projetos antigos a aula fica em learn/projectLessons. */
  lesson?: ProjectLesson;
}

export interface Pick {
  part: PartKey;
  spot: SpotId;
}
