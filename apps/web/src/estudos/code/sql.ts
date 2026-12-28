import type { Level } from '../bank/types.js';

/** Um banco pequeno de um clube de robótica, igual em todos os exercícios. */
export const SCHEMA = `CREATE TABLE equipe (id INTEGER PRIMARY KEY, nome TEXT, cidade TEXT);
CREATE TABLE aluno (id INTEGER PRIMARY KEY, nome TEXT, idade INTEGER, equipe_id INTEGER REFERENCES equipe(id));
CREATE TABLE robo (id INTEGER PRIMARY KEY, nome TEXT, tipo TEXT, peso INTEGER, equipe_id INTEGER REFERENCES equipe(id));
CREATE TABLE partida (id INTEGER PRIMARY KEY, robo_id INTEGER REFERENCES robo(id), pontos INTEGER, dia TEXT);
INSERT INTO equipe VALUES (1,'Faísca','Aracaju'),(2,'Engrenagem','Salvador'),(3,'Circuito','Aracaju'),(4,'Parafuso','Maceió');
INSERT INTO aluno VALUES (1,'Ana',15,1),(2,'Beto',17,1),(3,'Caio',16,2),(4,'Duda',18,2),(5,'Edu',15,3),(6,'Fabi',19,3),(7,'Gabi',16,3),(8,'Hugo',20,NULL);
INSERT INTO robo VALUES (1,'Trovão','sumo',480,1),(2,'Raio','linha',300,1),(3,'Tatu','sumo',500,2),(4,'Lince','linha',280,3),(5,'Boto','resgate',900,3);
INSERT INTO partida VALUES (1,1,10,'2026-03-01'),(2,1,7,'2026-03-02'),(3,2,9,'2026-03-01'),(4,3,4,'2026-03-01'),(5,3,12,'2026-03-03'),(6,4,15,'2026-03-02'),(7,4,11,'2026-03-03');`;

export const TABLES: Array<[string, string[]]> = [
  ['equipe', ['id', 'nome', 'cidade']],
  ['aluno', ['id', 'nome', 'idade', 'equipe_id']],
  ['robo', ['id', 'nome', 'tipo', 'peso', 'equipe_id']],
  ['partida', ['id', 'robo_id', 'pontos', 'dia']],
];

export interface SqlProblem {
  id: string;
  title: string;
  level: Level;
  ask: string;
  tip: string;
  solution: string;
  /** A ordem das linhas faz parte da resposta. */
  ordered?: boolean;
}

export const SQL_PROBLEMS: SqlProblem[] = [
  { id: 'nomes', title: 'Todos os alunos', level: 1, ask: 'Mostre o nome de todos os alunos.', tip: 'SELECT coluna FROM tabela.', solution: 'SELECT nome FROM aluno;' },
  { id: 'aracaju', title: 'Equipes de Aracaju', level: 1, ask: 'Mostre o nome das equipes da cidade de Aracaju.', tip: 'Filtre com WHERE. Texto vai entre aspas simples.', solution: "SELECT nome FROM equipe WHERE cidade = 'Aracaju';" },
  { id: 'maiores', title: 'Alunos por idade', level: 1, ask: 'Mostre nome e idade dos alunos com 17 anos ou mais, do mais velho para o mais novo.', tip: 'ORDER BY idade DESC.', solution: 'SELECT nome, idade FROM aluno WHERE idade >= 17 ORDER BY idade DESC;', ordered: true },
  { id: 'cidades', title: 'Cidades sem repetir', level: 1, ask: 'Mostre as cidades das equipes, sem repetição.', tip: 'DISTINCT.', solution: 'SELECT DISTINCT cidade FROM equipe;' },
  { id: 'quantos', title: 'Quantos alunos', level: 1, ask: 'Mostre quantos alunos existem.', tip: 'COUNT(*).', solution: 'SELECT COUNT(*) FROM aluno;' },
  { id: 'sem-equipe', title: 'Aluno sem equipe', level: 2, ask: 'Mostre o nome dos alunos que não têm equipe.', tip: 'NULL não se compara com =. Use IS NULL.', solution: 'SELECT nome FROM aluno WHERE equipe_id IS NULL;' },
  { id: 'aluno-equipe', title: 'Aluno e equipe', level: 2, ask: 'Mostre o nome do aluno e o nome da equipe dele, só para quem tem equipe.', tip: 'JOIN equipe ON equipe.id = aluno.equipe_id.', solution: 'SELECT a.nome, e.nome FROM aluno a JOIN equipe e ON e.id = a.equipe_id;' },
  { id: 'por-tipo', title: 'Robôs por tipo', level: 2, ask: 'Mostre cada tipo de robô e quantos robôs há dele.', tip: 'GROUP BY tipo.', solution: 'SELECT tipo, COUNT(*) FROM robo GROUP BY tipo;' },
  { id: 'media-idade', title: 'Média de idade', level: 2, ask: 'Mostre o id de cada equipe e a média de idade dos alunos dela, sem contar quem não tem equipe.', tip: 'Filtre os nulos antes de agrupar.', solution: 'SELECT equipe_id, AVG(idade) FROM aluno WHERE equipe_id IS NOT NULL GROUP BY equipe_id;' },
  { id: 'robo-pesado', title: 'O robô mais pesado', level: 2, ask: 'Mostre nome e peso do robô mais pesado.', tip: 'Ordene e pegue o primeiro com LIMIT, ou use uma subconsulta com MAX.', solution: 'SELECT nome, peso FROM robo ORDER BY peso DESC LIMIT 1;' },
  { id: 'placar', title: 'Pontos por robô', level: 2, ask: 'Mostre o nome de cada robô que já jogou e o total de pontos dele, do maior para o menor.', tip: 'Junte robo e partida, agrupe por robô e ordene pela soma.', solution: 'SELECT r.nome, SUM(p.pontos) AS total FROM robo r JOIN partida p ON p.robo_id = r.id GROUP BY r.id ORDER BY total DESC;', ordered: true },
  { id: 'equipe-sem-robo', title: 'Equipe sem robô', level: 3, ask: 'Mostre o nome das equipes que não têm nenhum robô.', tip: 'LEFT JOIN e IS NULL, ou NOT EXISTS.', solution: 'SELECT e.nome FROM equipe e LEFT JOIN robo r ON r.equipe_id = e.id WHERE r.id IS NULL;' },
  { id: 'todas-contagem', title: 'Alunos por equipe, com zero', level: 3, ask: 'Mostre o nome de todas as equipes e quantos alunos cada uma tem, incluindo as que têm zero.', tip: 'LEFT JOIN, e conte aluno.id em vez de *.', solution: 'SELECT e.nome, COUNT(a.id) FROM equipe e LEFT JOIN aluno a ON a.equipe_id = e.id GROUP BY e.id;' },
  { id: 'acima-media', title: 'Partidas acima da média', level: 3, ask: 'Mostre id e pontos das partidas com mais pontos que a média de todas.', tip: 'Subconsulta: WHERE pontos > (SELECT AVG(pontos) FROM partida).', solution: 'SELECT id, pontos FROM partida WHERE pontos > (SELECT AVG(pontos) FROM partida);' },
  { id: 'campeas', title: 'Equipes com mais de 15 pontos', level: 3, ask: 'Mostre o nome e o total de pontos das equipes que somam mais de 15 pontos em todas as partidas dos seus robôs.', tip: 'Junte três tabelas e filtre o grupo com HAVING.', solution: 'SELECT e.nome, SUM(p.pontos) FROM equipe e JOIN robo r ON r.equipe_id = e.id JOIN partida p ON p.robo_id = r.id GROUP BY e.id HAVING SUM(p.pontos) > 15;' },
];
