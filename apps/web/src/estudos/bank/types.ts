export type Level = 1 | 2 | 3;
export type SubjectId =
  | 'algoritmos' | 'estruturas' | 'complexidade' | 'grafos' | 'paradigmas' | 'linguagens' | 'poo'
  | 'discreta' | 'calculo' | 'algebra' | 'estatistica'
  | 'digitais' | 'arquitetura' | 'so' | 'embarcados'
  | 'redes' | 'distribuidos' | 'seguranca'
  | 'banco' | 'engsoft' | 'web' | 'ihc'
  | 'automatos' | 'compiladores' | 'ia' | 'grafica' | 'sociedade'
  | 'ingles' | 'metodologia' | 'numerico' | 'dados'
  | 'backend' | 'mobile' | 'nuvem' | 'requisitos' | 'qualidade'
  | 'sisinfo' | 'governanca' | 'projetos' | 'financas' | 'empreender';

/** Linguagem de um trecho de código dentro de uma questão ou aula. */
export type Lang = 'python' | 'javascript' | 'c' | 'java' | 'sql';

export interface Question {
  /** O mesmo id sempre monta a mesma questão, em qualquer computador. */
  id: string;
  subject: SubjectId;
  topic: string;
  level: Level;
  ask: string;
  code?: { lang: Lang; text: string };
  options: string[];
  right: number;
  why: string;
}

/** Questão escrita à mão. A primeira alternativa é a certa; a ordem é sorteada depois. */
export type Raw = [level: Level, topic: string, ask: string, options: [string, string, string, string], why: string, code?: [Lang, string]];

/** Afirmações para as questões de I, II e III. A falsa vem com a correção. */
export interface Facts {
  yes: string[];
  no: Array<[string, string]>;
}

export interface Made {
  ask: string;
  code?: { lang: Lang; text: string };
  /** A primeira é a certa. */
  options: string[];
  why: string;
}

export interface Generator {
  id: string;
  subject: SubjectId;
  topic: string;
  level: Level;
  /** Em que linguagens a questão pode sair; sem isto, não tem código. */
  langs?: Lang[];
  make: (r: Rng, lang: Lang) => Made;
}

export interface Rng {
  int: (min: number, max: number) => number;
  pick: <T>(list: readonly T[]) => T;
  shuffle: <T>(list: readonly T[]) => T[];
}
