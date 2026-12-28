import type { SubjectId } from './types.js';

export type AreaId = 'programar' | 'matematica' | 'maquinas' | 'redes' | 'sistemas' | 'avancado' | 'gestao' | 'base';

export const AREAS: Record<AreaId, { name: string; color: string }> = {
  programar: { name: 'Programação', color: '#3b82f6' },
  matematica: { name: 'Matemática', color: '#f59e0b' },
  maquinas: { name: 'Máquinas e robôs', color: '#10b981' },
  redes: { name: 'Redes e segurança', color: '#ec4899' },
  sistemas: { name: 'Dados e sistemas', color: '#8b5cf6' },
  avancado: { name: 'Teoria e IA', color: '#06b6d4' },
  gestao: { name: 'Gestão e negócios', color: '#84cc16' },
  base: { name: 'Estudo e comunicação', color: '#94a3b8' },
};

export interface Subject {
  id: SubjectId;
  name: string;
  area: AreaId;
  /** Ano do curso em que costuma aparecer, de 1 a 4. */
  year: 1 | 2 | 3 | 4;
  summary: string;
  needs: SubjectId[];
}

/** As matérias de Ciência da Computação, Sistemas de Informação e ADS. Quais entram em cada curso: grades.ts. */
export const SUBJECTS: Subject[] = [
  { id: 'algoritmos', name: 'Algoritmos e programação', area: 'programar', year: 1, summary: 'Variáveis, decisões, repetição, funções e recursão.', needs: [] },
  { id: 'discreta', name: 'Lógica e matemática discreta', area: 'matematica', year: 1, summary: 'Proposições, conjuntos, contagem e provas.', needs: [] },
  { id: 'calculo', name: 'Cálculo', area: 'matematica', year: 1, summary: 'Limites, derivadas e integrais.', needs: [] },
  { id: 'algebra', name: 'Álgebra linear', area: 'matematica', year: 1, summary: 'Vetores, matrizes e transformações.', needs: [] },
  { id: 'digitais', name: 'Sistemas digitais', area: 'maquinas', year: 1, summary: 'Binário, portas lógicas e circuitos com memória.', needs: ['discreta'] },
  { id: 'web', name: 'Desenvolvimento web', area: 'sistemas', year: 1, summary: 'HTML, CSS, JavaScript e como a web funciona.', needs: ['algoritmos'] },
  { id: 'estruturas', name: 'Estruturas de dados', area: 'programar', year: 2, summary: 'Listas, pilhas, filas, árvores, heap e hash.', needs: ['algoritmos'] },
  { id: 'poo', name: 'Orientação a objetos', area: 'programar', year: 2, summary: 'Classes, herança, polimorfismo e bons projetos.', needs: ['algoritmos'] },
  { id: 'linguagens', name: 'Linguagens de programação', area: 'programar', year: 2, summary: 'Python, Java, C, JavaScript e as outras do mercado, uma a uma.', needs: ['algoritmos'] },
  { id: 'estatistica', name: 'Probabilidade e estatística', area: 'matematica', year: 2, summary: 'Medidas, chances, distribuições e testes.', needs: ['calculo'] },
  { id: 'arquitetura', name: 'Arquitetura de computadores', area: 'maquinas', year: 2, summary: 'Processador, memória, cache e pipeline.', needs: ['digitais'] },
  { id: 'banco', name: 'Banco de dados', area: 'sistemas', year: 2, summary: 'Tabelas, SQL, normalização e transações.', needs: ['algoritmos'] },
  { id: 'grafos', name: 'Teoria dos grafos', area: 'programar', year: 2, summary: 'Caminhos, buscas, árvores e redes de ligações.', needs: ['estruturas', 'discreta'] },
  { id: 'complexidade', name: 'Análise de algoritmos', area: 'programar', year: 2, summary: 'Quanto um algoritmo custa quando os dados crescem.', needs: ['estruturas', 'discreta'] },
  { id: 'so', name: 'Sistemas operacionais', area: 'maquinas', year: 3, summary: 'Processos, memória virtual, arquivos e impasses.', needs: ['arquitetura', 'estruturas'] },
  { id: 'redes', name: 'Redes de computadores', area: 'redes', year: 2, summary: 'Camadas, endereços IP, TCP e a internet por dentro.', needs: ['arquitetura'] },
  { id: 'engsoft', name: 'Engenharia de software', area: 'sistemas', year: 3, summary: 'Requisitos, métodos ágeis, testes e qualidade.', needs: ['poo'] },
  { id: 'paradigmas', name: 'Paradigmas de linguagens', area: 'programar', year: 3, summary: 'Imperativo, funcional, lógico e sistemas de tipos.', needs: ['poo'] },
  { id: 'automatos', name: 'Teoria da computação', area: 'avancado', year: 3, summary: 'Autômatos, gramáticas e o que não dá para calcular.', needs: ['discreta'] },
  { id: 'embarcados', name: 'Robótica e embarcados', area: 'maquinas', year: 3, summary: 'Sensores, motores, controle e tempo real.', needs: ['arquitetura', 'algoritmos'] },
  { id: 'ihc', name: 'Interação humano-computador', area: 'sistemas', year: 3, summary: 'Telas fáceis, acessíveis e testadas com pessoas.', needs: ['web'] },
  { id: 'seguranca', name: 'Segurança da informação', area: 'redes', year: 4, summary: 'Criptografia, ataques comuns e defesas.', needs: ['redes', 'so'] },
  { id: 'distribuidos', name: 'Sistemas distribuídos e nuvem', area: 'redes', year: 4, summary: 'Réplicas, filas, consenso e escala.', needs: ['redes', 'so'] },
  { id: 'compiladores', name: 'Compiladores', area: 'avancado', year: 4, summary: 'Do texto do programa até a máquina.', needs: ['automatos', 'arquitetura'] },
  { id: 'ia', name: 'Inteligência artificial', area: 'avancado', year: 4, summary: 'Busca, aprendizado de máquina e redes neurais.', needs: ['estatistica', 'algebra', 'grafos'] },
  { id: 'grafica', name: 'Computação gráfica', area: 'avancado', year: 4, summary: 'Imagens, transformações, luz e 3D.', needs: ['algebra', 'estruturas'] },
  { id: 'sociedade', name: 'Computação e sociedade', area: 'sistemas', year: 4, summary: 'LGPD, licenças, ética e impacto da tecnologia.', needs: [] },
  { id: 'ingles', name: 'Inglês para computação', area: 'base', year: 1, summary: 'Ler documentação, erros, artigos e escrever em inglês técnico.', needs: [] },
  { id: 'metodologia', name: 'Metodologia científica e TCC', area: 'base', year: 1, summary: 'Pesquisar, citar, escrever e apresentar um trabalho.', needs: [] },
  { id: 'requisitos', name: 'Análise e modelagem de software', area: 'sistemas', year: 2, summary: 'Do pedido do cliente aos diagramas que a equipe usa.', needs: ['algoritmos'] },
  { id: 'backend', name: 'Programação back-end', area: 'sistemas', year: 2, summary: 'Servidores, APIs, sessões, cache e filas.', needs: ['web', 'banco'] },
  { id: 'nuvem', name: 'Computação em nuvem e DevOps', area: 'redes', year: 2, summary: 'Alugar, automatizar, medir e pagar pouco.', needs: ['redes'] },
  { id: 'financas', name: 'Economia, finanças e contabilidade', area: 'gestao', year: 2, summary: 'Juros, custos, balanço e se o projeto vale a pena.', needs: [] },
  { id: 'numerico', name: 'Cálculo numérico', area: 'matematica', year: 2, summary: 'Resolver no computador o que não sai na conta exata.', needs: ['calculo', 'algebra'] },
  { id: 'qualidade', name: 'Qualidade e testes de software', area: 'sistemas', year: 3, summary: 'Achar defeitos antes do usuário e provar que melhorou.', needs: ['engsoft'] },
  { id: 'mobile', name: 'Programação para celular', area: 'sistemas', year: 3, summary: 'Telas, toque, sensores, bateria e lojas de aplicativo.', needs: ['web', 'poo'] },
  { id: 'dados', name: 'Ciência de dados', area: 'avancado', year: 3, summary: 'Coletar, limpar, analisar, prever e contar a história.', needs: ['estatistica', 'banco'] },
  { id: 'sisinfo', name: 'Sistemas de informação nas empresas', area: 'gestao', year: 3, summary: 'Processos, ERP, CRM, comércio digital e decisão.', needs: ['banco'] },
  { id: 'projetos', name: 'Gestão de projetos', area: 'gestao', year: 3, summary: 'Escopo, prazo, custo, risco e gente.', needs: ['engsoft'] },
  { id: 'governanca', name: 'Governança de TI', area: 'gestao', year: 4, summary: 'Alinhar a TI ao negócio, medir serviços e auditar.', needs: ['sisinfo', 'projetos'] },
  { id: 'empreender', name: 'Empreendedorismo e inovação', area: 'gestao', year: 4, summary: 'Da ideia ao primeiro cliente, com números.', needs: ['financas'] },
];

export const SUBJECT = Object.fromEntries(SUBJECTS.map((s) => [s.id, s])) as Record<SubjectId, Subject>;
export const isSubject = (id: string): id is SubjectId => Object.hasOwn(SUBJECT, id);
