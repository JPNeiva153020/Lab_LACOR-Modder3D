import { draw } from '../bank/index.js';
import type { Question, SubjectId } from '../bank/types.js';
import { ALL_LANGS } from '../exam.js';

/** Assuntos do banco que cada aula ensinou: a conferência no fim só pergunta sobre eles. */
export const LESSON_TOPICS: Record<SubjectId, [string[], string[], string[]]> = {
  algoritmos: [['Variáveis', 'Decisão', 'Repetição', 'Operadores'], ['Funções', 'Repetição', 'Decisão'], ['Recursão']],
  discreta: [['Lógica'], ['Conjuntos', 'Contagem'], ['Indução', 'Lógica', 'Aritmética']],
  calculo: [['Derivadas', 'Limites'], ['Máximos e mínimos'], ['Integrais']],
  algebra: [['Vetores'], ['Matrizes', 'Determinantes', 'Transformações'], ['Sistemas', 'Determinantes']],
  digitais: [['Bases', 'Aritmética'], ['Portas lógicas', 'Álgebra booleana'], ['Sequenciais', 'Combinacionais']],
  web: [['HTML', 'CSS'], ['JavaScript'], ['HTTP', 'Sessão', 'Arquitetura', 'Fundamentos']],
  estruturas: [['Pilha', 'Fila', 'Pilha e fila'], ['Árvores', 'Balanceamento', 'Árvores B'], ['Hash']],
  poo: [['Classes', 'Construtor'], ['Encapsulamento', 'Herança', 'Composição'], ['Polimorfismo', 'SOLID']],
  estatistica: [['Medidas'], ['Probabilidade'], ['Bayes', 'Correlação', 'Probabilidade']],
  arquitetura: [['Processador', 'Execução', 'Von Neumann'], ['Memória', 'Cache'], ['Pipeline', 'Desempenho']],
  banco: [['SQL', 'Junções', 'Modelo relacional'], ['Normalização', 'Modelagem', 'Modelo relacional'], ['Transações', 'Índices']],
  grafos: [['Conceitos', 'Representação'], ['Busca', 'Ordenação topológica'], ['Caminhos']],
  complexidade: [['Notação O', 'Laços', 'Ordem de crescimento'], ['Ordenação', 'Ordem de crescimento'], ['Recorrências', 'Busca', 'Laços']],
  so: [['Processos', 'Threads', 'Escalonamento'], ['Memória'], ['Concorrência', 'Deadlock', 'Threads']],
  redes: [['Modelo OSI', 'Conceitos', 'Enlace'], ['Endereçamento'], ['TCP', 'Transporte', 'Portas']],
  engsoft: [['Requisitos', 'Ágil', 'Processos'], ['Testes', 'Qualidade'], ['Versionamento', 'Dívida técnica', 'Integração contínua']],
  paradigmas: [['Conceitos', 'Imperativo', 'Lógico'], ['Funcional', 'Escopo'], ['Tipos', 'Funcional']],
  automatos: [['Autômatos', 'Expressões regulares'], ['Gramáticas', 'Hierarquia'], ['Computabilidade', 'Hierarquia']],
  embarcados: [['Entradas e saídas', 'Conversor A/D', 'Conceitos'], ['PWM', 'Robótica'], ['Controle', 'Robótica']],
  ihc: [['Heurísticas', 'Usabilidade', 'Lei de Fitts'], ['Acessibilidade'], ['Prototipação', 'Pesquisa', 'Avaliação']],
  seguranca: [['Conceitos', 'Criptografia'], ['Senhas', 'Hash'], ['Ataques', 'Princípios']],
  distribuidos: [['Conceitos', 'Escala', 'Falhas'], ['CAP', 'Consenso', 'Consistência'], ['Mensagens', 'Contêineres', 'Nuvem', 'Falhas']],
  compiladores: [['Fases', 'Conceitos'], ['Análise léxica', 'Análise sintática', 'Expressões'], ['Otimização', 'Fases']],
  ia: [['Busca', 'Conceitos'], ['Aprendizado', 'Treinamento'], ['Redes neurais', 'Avaliação']],
  grafica: [['Imagens', 'Cores'], ['Transformações', 'Modelos 3D'], ['Iluminação', 'Renderização', 'Pipeline']],
  sociedade: [['LGPD', 'Marco Civil'], ['Licenças', 'Direitos autorais'], ['Ética', 'Inclusão', 'Sustentabilidade']],
};

export const QUIZ_SIZE = 3;
export const QUIZ_PASS = 2;

/** Três questões da aula, sem repetir as de `avoid`; quando os assuntos dela acabam, completa com a matéria. */
export function lessonQuiz(subject: SubjectId, lesson: number, seed: number, avoid: ReadonlySet<string> = new Set()): Question[] {
  const base = { subjects: [subject], langs: ALL_LANGS };
  const out: Question[] = [];
  const add = (q: Question | undefined) => q && out.length < QUIZ_SIZE && !avoid.has(q.id) && !out.some((o) => o.id === q.id) && out.push(q);
  const topics = LESSON_TOPICS[subject][lesson - 1].map((topic, i) => draw({ ...base, levels: [1, 2, 3], topic }, QUIZ_SIZE, seed + i, avoid).filter((q) => !avoid.has(q.id)));
  // Uma de cada assunto por vez, para variar; o primeiro assunto muda a cada tentativa
  for (let turn = 0; turn < QUIZ_SIZE; turn++) for (let i = 0; i < topics.length; i++) add(topics[(i + seed) % topics.length][turn]);
  draw({ ...base, levels: [1, 2] }, QUIZ_SIZE * 3, seed, avoid).forEach(add);
  return out;
}
