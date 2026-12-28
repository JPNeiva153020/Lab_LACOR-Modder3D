import { SUBJECTS } from './subjects.js';
import type { SubjectId } from './types.js';

export type CourseId = 'cc' | 'si' | 'ads';
/** Disciplina da grade e as matérias daqui que a cobrem. */
export type Discipline = [name: string, hours: number, subjects: SubjectId[]];
export interface Degree {
  name: string;
  short: string;
  /** De onde veio a grade. */
  source: string;
  periods: Discipline[][];
  /** O que o curso tem e não é de computação. */
  outside: string[];
  /** Matérias que cobrem o conteúdo do ENADE do curso (Inep, edição de 2026). */
  enade: SubjectId[];
}

/**
 * Grades publicadas pela Universidade Tiradentes (UNIT): Ciência da Computação, currículo 2231;
 * Sistemas de Informação, currículo 2231; Análise e Desenvolvimento de Sistemas, matriz 2601001.
 * Residências, projetos integradores e extensão usam as matérias do período e não aparecem aqui.
 */
export const DEGREES: Record<CourseId, Degree> = {
  cc: {
    name: 'Ciência da Computação',
    short: 'Computação',
    source: 'UNIT, currículo 2231',
    periods: [
      [['Cálculo I', 80, ['calculo']], ['Inglês para Computação', 80, ['ingles']], ['Fundamentos de Computação e Arquitetura', 80, ['arquitetura', 'algoritmos']], ['Direito Digital', 40, ['sociedade']], ['Ideação e Prototipação de Software', 80, ['ihc', 'empreender']], ['Lógica Matemática', 40, ['discreta']]],
      [['Redes de Computadores', 80, ['redes']], ['Engenharia e Processos de Software', 80, ['engsoft']], ['Programação Web Front-end', 80, ['web']], ['Cálculo II', 40, ['calculo']], ['Metodologia Científica', 80, ['metodologia']]],
      [['Álgebra Linear', 40, ['algebra']], ['Cloud Computing', 80, ['nuvem']], ['Programação Web Back-end', 80, ['backend']], ['Teoria dos Grafos', 80, ['grafos']], ['Laboratório de Programação', 80, ['algoritmos', 'linguagens']]],
      [['Banco de Dados', 80, ['banco']], ['Engenharia e Modelagem de Software', 80, ['requisitos']], ['Estrutura de Dados', 80, ['estruturas']], ['Projeto de Programação', 80, ['poo']], ['Laboratório de Redes', 40, ['redes']], ['Cálculo Numérico', 40, ['numerico']]],
      [['Estatística', 80, ['estatistica']], ['Estrutura de Dados Avançada', 80, ['estruturas', 'complexidade']], ['Laboratório de Banco de Dados', 80, ['banco']]],
      [['Sistemas Digitais', 80, ['digitais', 'embarcados']], ['Computabilidade e Complexidade', 80, ['automatos', 'complexidade']], ['Laboratório de Engenharia de Software', 40, ['qualidade']]],
      [['UI/UX', 80, ['ihc']], ['Inteligência Artificial', 80, ['ia']], ['Dispositivos Móveis', 80, ['mobile']], ['Linguagens Formais e Compiladores', 80, ['automatos', 'compiladores', 'paradigmas']]],
      [['Sistemas Operacionais', 80, ['so']], ['Segurança da Informação', 80, ['seguranca']], ['Machine Learning e Data Science', 80, ['dados', 'ia']]],
      [['TCC', 40, ['metodologia']], ['Tópicos Especiais (Sistemas Distribuídos)', 40, ['distribuidos']], ['Processamento de Imagens e Computação Gráfica', 40, ['grafica']]],
    ],
    outside: ['Filosofia e Cidadania', 'Experiências extensionistas', 'Residências em software', 'Estágio', 'Optativa (Libras e outras)'],
    enade: ['algoritmos', 'estruturas', 'discreta', 'calculo', 'algebra', 'estatistica', 'digitais', 'arquitetura', 'web', 'poo', 'banco', 'grafos', 'complexidade', 'so', 'redes', 'engsoft', 'paradigmas', 'linguagens', 'automatos', 'embarcados', 'ihc', 'seguranca', 'distribuidos', 'compiladores', 'ia', 'grafica', 'sociedade'],
  },
  si: {
    name: 'Sistemas de Informação',
    short: 'Sistemas de Informação',
    source: 'UNIT, currículo 2231',
    periods: [
      [['Cálculo I', 80, ['calculo']], ['Inglês para Computação', 80, ['ingles']], ['Fundamentos de Computação e Arquitetura', 80, ['arquitetura', 'algoritmos']], ['Direito Digital', 40, ['sociedade']], ['Ideação e Prototipação de Software', 80, ['ihc', 'empreender']], ['Lógica Matemática', 40, ['discreta']]],
      [['Álgebra Linear', 40, ['algebra']], ['Redes de Computadores', 80, ['redes']], ['Engenharia e Processos de Software', 80, ['engsoft']], ['Programação Web Front-end', 80, ['web']], ['Metodologia Científica', 80, ['metodologia']]],
      [['Estatística', 80, ['estatistica']], ['Cloud Computing', 80, ['nuvem']], ['Programação Web Back-end', 80, ['backend']], ['Laboratório de Programação', 80, ['algoritmos', 'linguagens']], ['Economia e Finanças', 40, ['financas']]],
      [['Engenharia e Modelagem de Software', 80, ['requisitos']], ['UI/UX', 80, ['ihc']], ['Estrutura de Dados', 80, ['estruturas']], ['Projeto de Programação', 80, ['poo']], ['Contabilidade Empresarial', 40, ['financas']]],
      [['Sistemas Operacionais', 80, ['so']], ['Banco de Dados', 80, ['banco']], ['Estrutura de Dados Avançada', 80, ['estruturas', 'complexidade']]],
      [['Laboratório de Banco de Dados', 80, ['banco']], ['Computabilidade e Complexidade', 80, ['automatos', 'complexidade']], ['Laboratório de Engenharia de Software', 40, ['qualidade']]],
      [['Governança de TI e Gestão de Projetos', 80, ['governanca', 'projetos']], ['Dispositivos Móveis', 80, ['mobile']], ['Machine Learning e Data Science', 80, ['dados', 'ia']], ['Sistema de Gestão Corporativa', 40, ['sisinfo']]],
      [['Segurança da Informação', 80, ['seguranca']], ['TCC', 40, ['metodologia']], ['Tópicos Especiais em Computação', 80, ['distribuidos']]],
    ],
    outside: ['Filosofia e Cidadania', 'Experiências extensionistas', 'Residências em software', 'Estágio', 'Optativa (Libras e outras)'],
    // Portaria Inep 168, de 14/04/2026
    enade: ['discreta', 'estatistica', 'algoritmos', 'estruturas', 'paradigmas', 'linguagens', 'sisinfo', 'governanca', 'arquitetura', 'so', 'redes', 'distribuidos', 'engsoft', 'requisitos', 'projetos', 'ihc', 'seguranca', 'banco', 'dados', 'sociedade'],
  },
  ads: {
    name: 'Análise e Desenvolvimento de Sistemas',
    short: 'ADS',
    source: 'UNIT, matriz 2601001',
    periods: [
      [['Engenharia e Processos de Software', 80, ['engsoft']], ['Ideação e Prototipação de Software', 80, ['ihc', 'empreender']], ['Inglês para Computação', 40, ['ingles']], ['Lógica Matemática', 80, ['discreta']], ['Organização e Arquitetura', 40, ['arquitetura']]],
      [['Banco de Dados', 80, ['banco']], ['Engenharia e Modelagem de Software', 80, ['requisitos']], ['Laboratório de Programação', 80, ['algoritmos', 'poo', 'linguagens']], ['Programação Web Front-end', 80, ['web']], ['UI/UX', 80, ['ihc']]],
      [['Ciência de Dados', 80, ['dados', 'estatistica']], ['Estrutura de Dados', 80, ['estruturas']], ['Programação Web Back-end', 80, ['backend']], ['Redes de Computadores', 40, ['redes']], ['Sistemas Operacionais e Cloud Computing', 80, ['so', 'nuvem']]],
      [['Gerenciamento de Projetos e de Serviços', 80, ['projetos', 'governanca']], ['Internet das Coisas (IoT)', 80, ['embarcados']], ['Machine Learning', 80, ['ia']]],
      [['Governança de TI', 80, ['governanca']], ['Inteligência Artificial', 80, ['ia']], ['Dispositivos Móveis', 80, ['mobile']], ['Qualidade de Software', 80, ['qualidade']], ['Segurança e Comércio Digital', 80, ['seguranca', 'sisinfo', 'sociedade']]],
    ],
    outside: ['Projetos integradores', 'Optativa (Libras, Criatividade e outras)'],
    // Portaria Inep 169, de 14/04/2026
    enade: ['algoritmos', 'requisitos', 'banco', 'empreender', 'estruturas', 'projetos', 'ihc', 'sociedade', 'discreta', 'nuvem', 'poo', 'arquitetura', 'estatistica', 'dados', 'redes', 'distribuidos', 'seguranca', 'so', 'engsoft', 'qualidade'],
  },
};
export const DEGREE_IDS = Object.keys(DEGREES) as CourseId[];
export const isDegree = (id: unknown): id is CourseId => typeof id === 'string' && Object.hasOwn(DEGREES, id);

/** As matérias do curso na ordem da grade; sem curso escolhido, todas. */
export const subjectsOf = (id: CourseId | null): SubjectId[] => (id ? [...new Set(DEGREES[id].periods.flat().flatMap(([, , s]) => s))] : SUBJECTS.map((s) => s.id));
/** O período em que a matéria aparece pela primeira vez. */
export const periodOf = (id: CourseId, subject: SubjectId): number => 1 + DEGREES[id].periods.findIndex((p) => p.some(([, , s]) => s.includes(subject)));
