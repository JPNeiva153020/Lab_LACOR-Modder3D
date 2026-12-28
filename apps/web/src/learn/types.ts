export type ModuleId = 'eletricidade' | 'arduino' | 'programar' | 'saidas' | 'digital' | 'analogico' | 'motores' | 'memoria' | 'casa' | 'comunicacao' | 'linha' | 'competicao' | 'lego' | 'montagem';

export interface Lesson {
  title: string;
  text: string[];
  /** Exemplo nas duas linguagens. */
  code?: { cpp: string; python?: string };
}

export interface Question {
  ask: string;
  options: string[];
  right: number;
  why: string;
}

export interface StudyModule {
  id: ModuleId;
  title: string;
  summary: string;
  lessons: Lesson[];
  /** Projeto da casa, modelo ou missão para praticar. */
  practice: string[];
  links: Array<{ label: string; url: string }>;
  quiz: Question[];
}
