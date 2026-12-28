mercado: SQL aparece em vaga de back-end, dados, suporte e até marketing. É a habilidade com melhor relação entre tempo de estudo e retorno, e não sai de moda há 50 anos.
referencias:
- Ramez Elmasri e Shamkant Navathe. **Sistemas de banco de dados**. O livro-texto mais usado no Brasil.
- Abraham Silberschatz, Henry Korth e S. Sudarshan. **Sistema de banco de dados**. O outro clássico.
- Martin Kleppmann. **Designing Data-Intensive Applications**. Para entender o que existe além do SQL.
- [Documentação do PostgreSQL](https://www.postgresql.org/docs/), com um ótimo tutorial, e [SQLite](https://sqlite.org/docs.html), o banco usado nos exemplos daqui.

# Por que um banco de dados
> Modelo relacional
Uma planilha resolve muita coisa. Até o dia em que duas pessoas gravam ao mesmo tempo, alguém digita "Aracajú" e outro "aracaju", e a lista passa de cem mil linhas. O **banco de dados** nasceu para esses dias.

## O que ele dá que um arquivo não dá

- **Muitas pessoas ao mesmo tempo**, sem uma apagar o trabalho da outra.
- **Regras:** nota entre 0 e 10, e-mail sem repetição.
- **Buscas rápidas** entre milhões de linhas.
- **Segurança:** cada um vê o que pode.
- **Recuperação:** faltou luz, e nada ficou pela metade.

Quem cuida disso é o **SGBD**: PostgreSQL, MySQL, SQL Server, Oracle, SQLite.

## O modelo relacional

Em 1970, Edgar Codd, da IBM, propôs algo que parecia simples demais: guardar tudo em **tabelas** e ligar uma à outra pelos **valores**. Antes, os programas seguiam ponteiros no disco, e mudar a organização quebrava todos eles.

@tabelas

- **Linha** (registro): um fato. "Ana é da equipe 1."
- **Coluna** (atributo): uma característica, com um tipo.
- **Chave primária:** o que identifica a linha. Nunca repete, nunca é vazia.
- **Chave estrangeira:** aponta para a chave de outra tabela.

```passos Descobrindo de que cidade é a Ana
aluno: (1, Ana, equipe_id = 2)
> A linha da Ana não diz a cidade. Diz apenas o número da equipe.
---
equipe: (1, Faísca, Lagarto)   (2, LACOR, Aracaju)
> Procuramos a chave 2 na outra tabela.
---
Ana -> equipe 2 -> LACOR -> Aracaju
> A cidade está guardada em um só lugar. Se a equipe mudar, corrige-se uma linha.
```

## Declarar em vez de mandar

Em Python, você diz **como** procurar. Em SQL, você diz **o que quer**, e o banco escolhe o caminho.

```sql rodar
CREATE TABLE equipe (id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE, cidade TEXT);
CREATE TABLE aluno (
  id INTEGER PRIMARY KEY,
  nome TEXT NOT NULL,
  equipe_id INTEGER REFERENCES equipe(id)
);
INSERT INTO equipe VALUES (1, 'Faísca', 'Lagarto'), (2, 'LACOR', 'Aracaju');
INSERT INTO aluno VALUES (1, 'Ana', 2), (2, 'Beto', 1), (3, 'Caio', 2);

SELECT nome FROM aluno WHERE equipe_id = 2 ORDER BY nome;
```

Mude o 2 para 1 e rode. Todos os exemplos em SQL desta matéria funcionam aqui na página, num banco só seu, que recomeça do zero a cada execução.

## Que chave usar?

- **Natural:** CPF, placa. Parece ótimo, até alguém não ter, digitar errado ou precisar mudar.
- **Artificial:** um número ou UUID sem significado. Nunca muda. É a escolha mais comum.

Use a artificial como chave primária e ponha `UNIQUE` na natural.

## NULL não é zero

`NULL` quer dizer "não sei". Por isso, `NULL = NULL` não é verdadeiro: dois desconhecidos podem ser diferentes. Use `IS NULL`.

```sql rodar
CREATE TABLE medida (robo TEXT, peso REAL);
INSERT INTO medida VALUES ('Trovão', 2.8), ('Faísca', NULL), ('Pivete', 1.4);

SELECT COUNT(*) AS linhas, COUNT(peso) AS com_peso, ROUND(AVG(peso), 2) AS media FROM medida;
SELECT robo FROM medida WHERE peso = NULL;
SELECT robo FROM medida WHERE peso IS NULL;
```

A média ignorou o vazio: dividiu por 2, e não por 3. A segunda consulta não devolveu nada.

?? Numa planilha de pedidos, cada linha repete nome, telefone e endereço do cliente. Que três problemas isso traz?
== **Alteração:** mudou o telefone, é preciso corrigir em todas as linhas, e uma escapa.
== **Inserção:** não dá para cadastrar um cliente sem pedido. **Exclusão:** apagar o único pedido apaga o cliente. Os três somem quando o cliente ganha sua própria tabela.

? O que faz uma chave estrangeira?
+ Aponta para a chave de outra tabela
- Traduz a tabela para um outro idioma
- Cifra os dados
- Impede que a tabela seja lida
= É assim que as tabelas se relacionam sem repetir informação.
? Como encontrar as linhas em que a coluna telefone está vazia (NULL)?
+ WHERE telefone IS NULL
- WHERE telefone = NULL
- WHERE telefone = 0
- WHERE NOT telefone
= Comparar com NULL usando = nunca dá verdadeiro.
? Qual foi a grande ideia do modelo relacional?
+ Ligar tabelas pelos valores, sem depender de como estão guardadas
- Guardar tudo em um único arquivo de texto
- Usar um computador por tabela
- Fazer cada programa controlar os ponteiros no disco
= O programa diz o que quer, e o banco decide como buscar.

# Consultar uma tabela
> SQL
Quase todo o trabalho diário com SQL é `SELECT`. Com cinco palavras (SELECT, FROM, WHERE, ORDER BY e LIMIT) você já responde muitas perguntas.

## O cenário

Usaremos o resultado de um torneio de sumô de robôs. Cada linha da tabela é uma luta: quem lutou, contra quem, quantos segundos durou, se venceu (1) ou perdeu (0) e em que fase foi. Antes de rodar, tente prever que linhas vão aparecer: é o melhor exercício para aprender SQL.

```sql rodar
CREATE TABLE luta (id INTEGER PRIMARY KEY, robo TEXT, rival TEXT, segundos REAL, venceu INTEGER, fase TEXT);
INSERT INTO luta VALUES
 (1,'Trovão','Pivete',12.4,1,'grupos'),(2,'Trovão','Faísca',30.1,0,'grupos'),
 (3,'Pivete','Faísca',8.2,1,'grupos'),(4,'Trovão','Bicho',15.0,1,'semi'),
 (5,'Pivete','Bicho',44.9,0,'semi'),(6,'Trovão','Bicho',21.7,1,'final');

SELECT robo, rival, segundos FROM luta
WHERE venceu = 1 AND segundos < 20
ORDER BY segundos;
```

Leia em voz alta: "mostre robô, rival e tempo, das lutas vencidas em menos de 20 segundos, das mais rápidas às mais lentas".

## Em que ordem acontece

Você escreve numa ordem, e o banco pensa em outra:

```passos O caminho de uma consulta
1. FROM luta
> Pega a tabela: 6 linhas.
---
2. WHERE venceu = 1 AND segundos < 20
> Filtra as linhas: sobram 3.
---
3. SELECT robo, rival, segundos
> Só agora escolhe as colunas.
---
4. ORDER BY segundos
> Ordena o resultado.
---
5. LIMIT 2
> Por último, corta.
```

É por isso que um apelido criado no SELECT não pode ser usado no WHERE: ele ainda não existe.

## Filtros úteis

| Escrita | Significa |
|---|---|
| `segundos BETWEEN 10 AND 20` | de 10 a 20, incluindo os dois |
| `fase IN ('semi', 'final')` | um destes |
| `robo LIKE 'T%'` | começa com T |
| `robo LIKE '%o'` | termina com o |
| `NOT`, `AND`, `OR` | lógica; use parênteses |
| `DISTINCT` | sem repetir |

`AND` vem antes de `OR`. Em `a OR b AND c`, o banco entende `a OR (b AND c)`. Sempre ponha parênteses.

## Calcular e classificar

```sql rodar
CREATE TABLE peca (nome TEXT, preco REAL, estoque INTEGER);
INSERT INTO peca VALUES ('motor',45.0,12),('roda',9.5,40),('sensor',22.0,0),('placa',89.9,3);

SELECT nome,
       ROUND(preco * 1.1, 2) AS com_reajuste,
       CASE WHEN estoque = 0 THEN 'acabou'
            WHEN estoque < 5 THEN 'pouco'
            ELSE 'ok' END AS situacao
FROM peca
ORDER BY estoque, nome;
```

## Alterar dados

```sql rodar
CREATE TABLE peca (id INTEGER PRIMARY KEY, nome TEXT, preco REAL);
INSERT INTO peca (nome, preco) VALUES ('motor', 45), ('roda', 9.5), ('fio', 2);
UPDATE peca SET preco = preco * 2 WHERE nome = 'roda';
DELETE FROM peca WHERE preco < 5;
SELECT * FROM peca;
```

**O susto da vida:** `UPDATE` ou `DELETE` sem `WHERE` atinge **todas** as linhas. O hábito que salva: escreva primeiro um `SELECT` com o mesmo `WHERE`, confira as linhas e só depois troque o verbo. Em produção, abra uma transação antes.

## Evite o asterisco

`SELECT *` é ótimo para explorar. No programa, liste as colunas: gasta menos rede e não quebra quando alguém acrescenta uma coluna.

?? "Quero as três lutas mais longas que o Trovão venceu." Escreva a consulta.
== `SELECT rival, segundos FROM luta WHERE robo = 'Trovão' AND venceu = 1 ORDER BY segundos DESC LIMIT 3;`
== `DESC` é do maior para o menor. Sem ORDER BY, a ordem das linhas não é garantida, mesmo que pareça certa hoje.

? O que acontece com DELETE FROM aluno; sem WHERE?
+ Todas as linhas são apagadas
- Dá erro de sintaxe
- Apaga só a primeira linha
- Apaga a tabela e sua estrutura
= A estrutura continua, mas vazia. Para eliminar a tabela, seria DROP TABLE.
? Qual condição encontra nomes que terminam em "ina"?
+ nome LIKE '%ina'
- nome LIKE 'ina%'
- nome = '%ina'
- nome IN ('ina')
= O sinal % representa qualquer sequência, e aqui vem antes do final procurado.
? Qual etapa o banco avalia primeiro?
+ FROM
- SELECT
- ORDER BY
- LIMIT
= Ele começa pela origem dos dados, filtra e só depois escolhe colunas e ordena.

# Agrupar e resumir
> SQL
"Quantas lutas cada robô venceu?" "Qual a média por turma?" Perguntas com **cada** ou **por** pedem agrupamento. É onde o SQL começa a parecer mágica.

## GROUP BY

```passos Contar lutas por robô
Trovão, Trovão, Pivete, Trovão, Pivete, Trovão
> As linhas, como estão na tabela.
---
[Trovão, Trovão, Trovão, Trovão]   [Pivete, Pivete]
> GROUP BY robo separa em montes.
---
Trovão 4     Pivete 2
> COUNT resume cada monte em UMA linha.
```

```sql rodar
CREATE TABLE luta (robo TEXT, segundos REAL, venceu INTEGER);
INSERT INTO luta VALUES ('Trovão',12.4,1),('Trovão',30.1,0),('Pivete',8.2,1),
 ('Trovão',15.0,1),('Pivete',44.9,0),('Trovão',21.7,1),('Bicho',9.9,0);

SELECT robo,
       COUNT(*) AS lutas,
       SUM(venceu) AS vitorias,
       ROUND(100.0 * SUM(venceu) / COUNT(*), 1) AS aproveitamento,
       ROUND(AVG(segundos), 1) AS tempo_medio
FROM luta
GROUP BY robo
ORDER BY aproveitamento DESC;
```

Leia o resultado linha a linha. O Trovão tem quatro linhas na tabela original e uma só no resumo, com tudo o que se pediu dele: quantas lutas, quantas vitórias, qual a média. Se amanhã entrarem mais mil lutas, a consulta é a mesma.

Por que `100.0` e não `100`? Porque, entre inteiros, a divisão joga fora as casas decimais em muitos bancos.

## A regra de ouro

Toda coluna do SELECT deve estar no `GROUP BY` **ou** dentro de uma função de resumo. Se você agrupa por robô e pede `segundos` puro, de qual luta seria? O PostgreSQL recusa. O SQLite escolhe um valor qualquer, o que é pior.

## WHERE ou HAVING?

- `WHERE` filtra **linhas**, antes de agrupar.
- `HAVING` filtra **grupos**, depois.

```sql rodar
CREATE TABLE nota (aluno TEXT, turma TEXT, valor REAL);
INSERT INTO nota VALUES ('Ana','A',9),('Ana','A',7),('Beto','A',4),('Beto','A',5),
 ('Caio','B',10),('Caio','B',8),('Duda','B',6),('Duda','B',3);

SELECT aluno, AVG(valor) AS media
FROM nota
WHERE turma = 'B' OR turma = 'A'
GROUP BY aluno
HAVING AVG(valor) >= 6
ORDER BY media DESC;

SELECT turma, COUNT(DISTINCT aluno) AS alunos, AVG(valor) AS media
FROM nota GROUP BY turma;
```

Se um filtro pode ir no WHERE, ponha lá: menos linhas para agrupar.

## Contagens que enganam

- `COUNT(*)`: linhas.
- `COUNT(coluna)`: linhas em que ela não é NULL.
- `COUNT(DISTINCT coluna)`: valores diferentes.

## Funções de janela

E se você quer o resumo **sem perder** as linhas? Posição no ranking, diferença para a média, total acumulado. São as funções de **janela**, com `OVER`:

```sql rodar
CREATE TABLE prova (equipe TEXT, rodada INTEGER, pontos INTEGER);
INSERT INTO prova VALUES ('LACOR',1,120),('LACOR',2,90),('LACOR',3,160),
 ('Faísca',1,100),('Faísca',2,140),('Faísca',3,80);

SELECT equipe, rodada, pontos,
       SUM(pontos) OVER (PARTITION BY equipe ORDER BY rodada) AS acumulado,
       RANK() OVER (PARTITION BY rodada ORDER BY pontos DESC) AS posicao,
       pontos - LAG(pontos) OVER (PARTITION BY equipe ORDER BY rodada) AS mudou
FROM prova
ORDER BY equipe, rodada;
```

`PARTITION BY` é o "por cada", mas nenhuma linha some. `LAG` olha a linha anterior. Quem domina janelas resolve em uma consulta o que outros fazem com cem linhas de programa.

## Um problema clássico

"A melhor rodada de **cada** equipe, com todos os detalhes." Numere dentro do grupo e fique com o número 1:

```sql rodar
CREATE TABLE prova (equipe TEXT, rodada INTEGER, pontos INTEGER);
INSERT INTO prova VALUES ('LACOR',1,120),('LACOR',2,90),('LACOR',3,160),
 ('Faísca',1,100),('Faísca',2,140),('Faísca',3,80);

WITH ordenada AS (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY equipe ORDER BY pontos DESC) AS n
  FROM prova
)
SELECT equipe, rodada, pontos FROM ordenada WHERE n = 1;
```

O `WITH` dá nome a uma consulta intermediária. É como quebrar um programa em funções: use sem medo.

?? Uma consulta mostra a média salarial de cada setor. Um colega acrescentou `WHERE AVG(salario) > 5000` e deu erro. Por quê?
== O WHERE roda antes do agrupamento, quando ainda não existe média.
== O certo é `HAVING AVG(salario) > 5000`, depois do GROUP BY.

? Para listar só as turmas com mais de 30 alunos, usa-se
+ HAVING COUNT(*) > 30
- WHERE COUNT(*) > 30
- ORDER BY COUNT(*) > 30
- LIMIT 30
= A condição é sobre o grupo já formado.
? Qual a diferença entre COUNT(*) e COUNT(telefone)?
+ A segunda ignora as linhas em que telefone é NULL
- A primeira ignora os repetidos
- Nenhuma
- A segunda soma os números de telefone
= Para contar valores diferentes, usa-se COUNT(DISTINCT telefone).
? O que as funções de janela têm de especial?
+ Calculam sobre um grupo sem juntar as linhas em uma só
- Abrem uma janela na tela
- Juntam as linhas do grupo e devolvem uma linha para cada
- Substituem o comando INSERT
= Com OVER, cada linha permanece e ganha o resultado calculado ao lado.

# Juntar tabelas
> Junções, SQL
Separar os dados em tabelas evita repetição. Mas as perguntas costumam precisar de várias. O `JOIN` cola as tabelas pela chave, na hora da consulta.

## INNER JOIN

```passos aluno JOIN equipe ON aluno.equipe_id = equipe.id
aluno: Ana(2) Beto(1) Caio(2) Duda(NULL)      equipe: 1 Faísca, 2 LACOR, 3 Raio
> Duas tabelas. Duda não tem equipe, e a Raio não tem ninguém.
---
Ana(2) procura equipe 2 -> LACOR
> Para cada aluno, a linha da equipe com a mesma chave.
---
Beto(1) -> Faísca      Caio(2) -> LACOR
> Uma equipe pode aparecer várias vezes.
---
Duda(NULL) -> ninguém: some do resultado
> O INNER JOIN só mantém quem tem par nos dois lados.
```

```sql rodar
CREATE TABLE equipe (id INTEGER PRIMARY KEY, nome TEXT);
CREATE TABLE aluno (id INTEGER PRIMARY KEY, nome TEXT, equipe_id INTEGER);
INSERT INTO equipe VALUES (1,'Faísca'),(2,'LACOR'),(3,'Raio');
INSERT INTO aluno VALUES (1,'Ana',2),(2,'Beto',1),(3,'Caio',2),(4,'Duda',NULL);

SELECT a.nome AS aluno, e.nome AS equipe
FROM aluno a JOIN equipe e ON a.equipe_id = e.id;

SELECT a.nome AS aluno, COALESCE(e.nome, '(sem equipe)') AS equipe
FROM aluno a LEFT JOIN equipe e ON a.equipe_id = e.id;

SELECT e.nome AS equipe, COUNT(a.id) AS alunos
FROM equipe e LEFT JOIN aluno a ON a.equipe_id = e.id
GROUP BY e.id, e.nome;
```

## Os tipos

| Junção | Mantém |
|---|---|
| `INNER JOIN` | só quem tem par |
| `LEFT JOIN` | todos da esquerda, com NULL onde não há par |
| `RIGHT JOIN` | todos da direita |
| `FULL JOIN` | todos dos dois lados |
| `CROSS JOIN` | todas as combinações |

Na terceira consulta, repare em `COUNT(a.id)`, e não `COUNT(*)`. A Raio tem uma linha, cheia de NULL. Com `*`, ela apareceria com 1 aluno.

**Quem não tem par?** "Equipes sem alunos": LEFT JOIN e `WHERE a.id IS NULL`. Uma receita para decorar.

## Muitos para muitos

Um aluno participa de vários projetos, e um projeto tem vários alunos. Nenhum dos lados comporta a chave. Cria-se uma **tabela de ligação**, com as duas:

```sql rodar
CREATE TABLE aluno (id INTEGER PRIMARY KEY, nome TEXT);
CREATE TABLE projeto (id INTEGER PRIMARY KEY, titulo TEXT);
CREATE TABLE participa (
  aluno_id INTEGER REFERENCES aluno(id),
  projeto_id INTEGER REFERENCES projeto(id),
  papel TEXT,
  PRIMARY KEY (aluno_id, projeto_id)
);
INSERT INTO aluno VALUES (1,'Ana'),(2,'Beto'),(3,'Caio');
INSERT INTO projeto VALUES (10,'Sumô'),(20,'Estufa');
INSERT INTO participa VALUES (1,10,'código'),(2,10,'montagem'),(1,20,'código'),(3,20,'sensores');

SELECT p.titulo, a.nome, x.papel
FROM participa x
JOIN aluno a ON a.id = x.aluno_id
JOIN projeto p ON p.id = x.projeto_id
ORDER BY p.titulo, a.nome;
```

A tabela de ligação pode guardar informações da própria relação, como o papel.

## A tabela com ela mesma

Quem é o chefe de quem? Funcionário e chefe estão na mesma tabela. Dê dois apelidos:

```sql rodar
CREATE TABLE pessoa (id INTEGER PRIMARY KEY, nome TEXT, chefe_id INTEGER);
INSERT INTO pessoa VALUES (1,'Rita',NULL),(2,'Ana',1),(3,'Beto',1),(4,'Caio',2);

SELECT p.nome, c.nome AS chefe FROM pessoa p LEFT JOIN pessoa c ON c.id = p.chefe_id;

WITH RECURSIVE abaixo(id, nome, nivel) AS (
  SELECT id, nome, 0 FROM pessoa WHERE nome = 'Rita'
  UNION ALL
  SELECT p.id, p.nome, a.nivel + 1 FROM pessoa p JOIN abaixo a ON p.chefe_id = a.id
)
SELECT nivel, nome FROM abaixo;
```

A segunda percorre a árvore toda, com uma consulta **recursiva**.

## O erro mais comum

Esquecer a condição, ou juntar por uma coluna que se repete dos dois lados. O resultado multiplica: 1.000 × 1.000 = um milhão de linhas, e somas infladas. Se um total ficou alto demais, desconfie de um JOIN. Confira com `COUNT(*)` antes e depois.

Ao terminar uma junção, confira a **quantidade de linhas**. Se vieram mais do que você esperava, a condição do `ON` está incompleta. Se vieram menos, alguém ficou sem par.

?? Cada pedido tem vários itens e vários pagamentos. Você junta as três tabelas e soma os pagamentos. O total sai errado. Por quê?
== Com 3 itens e 2 pagamentos, o pedido gera 6 linhas. Cada pagamento aparece 3 vezes na soma.
== Some cada parte em separado, com `WITH`, e só depois junte os dois resultados, já com uma linha por pedido.

? Qual junção mantém os alunos que não têm equipe?
+ aluno LEFT JOIN equipe
- aluno INNER JOIN equipe
- aluno CROSS JOIN equipe
- equipe LEFT JOIN aluno
= A tabela à esquerda é preservada inteira. Onde não há par, vem NULL.
? Como representar que alunos fazem várias disciplinas, e cada disciplina tem vários alunos?
+ Com uma terceira tabela, que guarda pares de aluno e disciplina
- Com uma lista de disciplinas em uma coluna do aluno
- Com uma tabela para cada aluno
- Repetindo a disciplina em cada linha do aluno
= É a tabela de ligação, com as duas chaves estrangeiras.
? O que faz um CROSS JOIN entre tabelas de 10 e 20 linhas?
+ Gera 200 linhas, com todas as combinações
- Gera 10 linhas, uma para cada chave em comum
- Gera 10 linhas
- Dá erro
= Raramente é o que se quer. Aparece por engano quando falta a condição.

# Modelar: do problema às tabelas
> Modelagem, Modelo relacional
Programas mudam toda semana; os dados ficam por décadas. Um modelo ruim cobra juros todos os dias. Modelar é entender o **problema** antes de pensar em tabelas.

## Entidades e relacionamentos

Peter Chen, em 1976, criou um desenho que ainda usamos. Leia a descrição e separe:

- **Entidades:** as coisas. Substantivos: equipe, aluno, robô, torneio.
- **Atributos:** características. Nome, peso, data.
- **Relacionamentos:** verbos. Aluno **pertence** a equipe. Robô **disputa** torneio.

E a pergunta mais importante, a **cardinalidade**: um para um, um para muitos ou muitos para muitos? Pergunte nos **dois sentidos**. "Uma equipe tem quantos alunos? E um aluno está em quantas equipes?"

```passos "Um robô é de uma equipe e disputa vários torneios. Em cada um, tem uma classificação."
[EQUIPE] 1 ---- N [ROBÔ]
> Uma equipe tem vários robôs; cada robô é de uma equipe só.
---
[ROBÔ] N ---- N [TORNEIO]
> Um robô vai a vários torneios, e um torneio recebe vários robôs.
---
onde fica a classificação?
> Não é do robô, porque muda a cada torneio. Nem do torneio, porque muda a cada robô.
---
[ROBÔ] 1 -- N [INSCRIÇÃO: classificação] N -- 1 [TORNEIO]
> É da relação. Ela vira uma tabela com nome próprio.
```

## Do desenho às tabelas

| No desenho | Na tabela |
|---|---|
| Entidade | uma tabela |
| Um para muitos | a chave vai para o lado do **muitos** |
| Muitos para muitos | tabela de ligação |
| Um para um | chave em um dos lados, com UNIQUE |
| Atributo com vários valores | outra tabela |

## Regras dentro do banco

Uma regra no programa vale enquanto todos passarem por ele. Uma regra no banco vale **sempre**.

```sql rodar
CREATE TABLE equipe (id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE);
CREATE TABLE robo (
  id INTEGER PRIMARY KEY,
  equipe_id INTEGER NOT NULL REFERENCES equipe(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  peso_g INTEGER NOT NULL CHECK (peso_g BETWEEN 1 AND 3000)
);
CREATE TABLE torneio (id INTEGER PRIMARY KEY, nome TEXT NOT NULL, dia TEXT NOT NULL);
CREATE TABLE inscricao (
  robo_id INTEGER REFERENCES robo(id),
  torneio_id INTEGER REFERENCES torneio(id),
  colocacao INTEGER CHECK (colocacao >= 1),
  PRIMARY KEY (robo_id, torneio_id),
  UNIQUE (torneio_id, colocacao)
);
INSERT INTO equipe VALUES (1,'LACOR');
INSERT INTO robo VALUES (1,1,'Trovão',2950),(2,1,'Pivete',480);
INSERT INTO torneio VALUES (1,'Regional','2026-08-15');
INSERT INTO inscricao VALUES (1,1,1),(2,1,2);

INSERT OR IGNORE INTO robo VALUES (3,1,'Gigante',9000);
INSERT OR IGNORE INTO inscricao VALUES (1,1,5);
SELECT (SELECT COUNT(*) FROM robo) AS robos, (SELECT COUNT(*) FROM inscricao) AS inscricoes;
```

O robô de 9 kg e a inscrição repetida foram recusados pelo banco. (O `OR IGNORE` está aí só para o exemplo continuar; normalmente, você quer ver o erro.)

O que fazer ao apagar uma equipe com robôs? `CASCADE` apaga junto; `RESTRICT` proíbe; `SET NULL` deixa órfão. Escolha de propósito.

## Tipos

- Dinheiro: `NUMERIC(10,2)` ou centavos inteiros. **Nunca** ponto flutuante.
- Data e hora: `TIMESTAMPTZ`, guardada em UTC.
- Texto com poucos valores: `CHECK`, ou uma tabela auxiliar.
- Telefone e CEP são **texto**: têm zero à esquerda, e ninguém soma telefones.

## Nomes

Escolha um padrão e siga: minúsculas, sem acento, `equipe_id` para chaves. Consistência vale mais que a escolha.

?? Um sistema de biblioteca tem "livro" e "empréstimo". Compraram três exemplares do mesmo livro. O modelo aguenta?
== Não: o empréstimo precisa dizer **qual** exemplar saiu. Falta uma entidade: OBRA (título, autor) e EXEMPLAR (código, estado), um para muitos.
== O empréstimo liga leitor e exemplar. É a diferença entre a coisa e a **ideia** da coisa. O mesmo ocorre com voo e voo do dia 15, disciplina e turma.

? Em um relacionamento de um cliente para muitos pedidos, onde fica a chave estrangeira?
+ Na tabela de pedidos
- Na tabela de clientes
- Nas duas
- Em uma terceira tabela, sempre
= Cada pedido aponta para seu cliente. O cliente não teria como guardar uma lista de pedidos em uma célula.
? Qual tipo é adequado para guardar valores em dinheiro?
+ NUMERIC, com duas casas
- FLOAT
- TEXT
- BOOLEAN
= Ponto flutuante arredonda em binário, e os centavos não fecham.
? A nota que um aluno tirou em uma disciplina é atributo de quê?
+ Da matrícula, que liga aluno e disciplina
- Do aluno
- Da disciplina, já que toda disciplina tem notas
- Do professor
= O valor depende dos dois ao mesmo tempo, portanto pertence à relação.

# Normalizar
> Modelagem, Modelo relacional
Normalizar é um teste de qualidade: **cada fato em um só lugar**. Há uma teoria formal por trás, mas ela cabe numa frase de que todo professor gosta: cada coluna deve depender da chave, da chave inteira e de nada além da chave.

## O ponto de partida

Uma única tabela de inscrições:

| aluno_id | aluno | oficinas | equipe | cidade |
|---|---|---|---|---|
| 1 | Ana | Solda, CAD | LACOR | Aracaju |
| 2 | Beto | CAD | LACOR | Aracaju |
| 3 | Caio | Python | Faísca | Lagarto |

## Dependência funcional

Escreve-se X → Y: sabendo X, você sabe Y. `aluno_id → aluno`. `equipe → cidade`. Descobrir essas setas é todo o trabalho; o resto é mecânico.

```passos De uma tabela a quatro
(aluno_id, aluno, "Solda, CAD", equipe, cidade)
> Problema 1: uma lista dentro de uma célula. Como contar quantos fazem CAD?
---
1ª forma normal: (aluno_id, oficina, professor_da_oficina, aluno, equipe, cidade)   chave = (aluno_id, oficina)
> Um valor por célula. Mas o nome da Ana aparece duas vezes.
---
2ª forma: ALUNO(aluno_id, aluno, equipe, cidade)  OFICINA(oficina, professor)  FAZ(aluno_id, oficina)
> "aluno" dependia só de PARTE da chave (aluno_id). Foi para sua própria tabela.
---
3ª forma: ALUNO(aluno_id, aluno, equipe)  EQUIPE(equipe, cidade)  OFICINA(...)  FAZ(...)
> "cidade" dependia da equipe, que não é chave. Uma dependência de carona. Separada.
```

## Achar a dependência que incomoda

Um programa pode sugerir as setas a partir dos dados:

```python rodar
linhas = [
    dict(aluno=1, nome="Ana", equipe="LACOR", cidade="Aracaju", oficina="Solda"),
    dict(aluno=1, nome="Ana", equipe="LACOR", cidade="Aracaju", oficina="CAD"),
    dict(aluno=2, nome="Beto", equipe="LACOR", cidade="Aracaju", oficina="CAD"),
    dict(aluno=3, nome="Caio", equipe="Faísca", cidade="Lagarto", oficina="Python"),
    dict(aluno=4, nome="Ana", equipe="Raio", cidade="Lagarto", oficina="CAD"),
]
def determina(x, y):
    visto = {}
    for l in linhas:
        if visto.setdefault(l[x], l[y]) != l[y]: return False
    return True

for x in ["aluno", "nome", "equipe", "cidade"]:
    print(x, "->", [y for y in ["nome", "equipe", "cidade", "oficina"] if y != x and determina(x, y)])
```

Cuidado: os dados só podem **negar** uma dependência, nunca prová-la. Quem confirma é a regra do negócio. A cidade determina a equipe? Em Lagarto há duas, logo não.

## E a forma de Boyce-Codd?

É a terceira um pouco mais exigente: **toda** seta deve sair de uma chave. Na prática, quem chega bem à terceira quase sempre já está nela. Existem a quarta e a quinta, raras.

## Mas o endereço...

CEP → cidade. Pela teoria, deveria existir uma tabela de CEPs. Na prática, quase todo mundo guarda a cidade no endereço, porque CEPs mudam pouco e a consulta fica simples. Teoria guia; julgamento decide.

## Desnormalizar de propósito

Uma página mostra o número de curtidas. Contar milhões a cada visita é caro. Guarda-se o total numa coluna. Agora há duas fontes da verdade, e alguém precisa mantê-las iguais: um **gatilho** no banco ou uma rotina.

```sql rodar
CREATE TABLE projeto (id INTEGER PRIMARY KEY, titulo TEXT, curtidas INTEGER DEFAULT 0);
CREATE TABLE curtida (projeto_id INTEGER, pessoa TEXT, PRIMARY KEY (projeto_id, pessoa));
CREATE TRIGGER somar AFTER INSERT ON curtida
BEGIN UPDATE projeto SET curtidas = curtidas + 1 WHERE id = NEW.projeto_id; END;

INSERT INTO projeto (id, titulo) VALUES (1, 'Estufa'), (2, 'Sumô');
INSERT INTO curtida VALUES (1,'Ana'),(1,'Beto'),(2,'Ana');
SELECT titulo, curtidas FROM projeto;
```

Primeiro normalize. Meça. Só então repita algo, e anote o motivo.

**Exceção que não é exceção:** o preço em um item de pedido parece repetir o do produto. Não repete: é o preço **no momento da compra**. Se o produto subir amanhã, o pedido de ontem não pode mudar.

?? Tabela VENDA(venda_id, produto_id, nome_produto, quantidade, vendedor_id, nome_vendedor). O que está errado, e como corrigir?
== `nome_produto` depende de `produto_id`, e `nome_vendedor`, de `vendedor_id`. São dependências transitivas: fere a terceira forma normal.
== PRODUTO(produto_id, nome), VENDEDOR(vendedor_id, nome) e VENDA(venda_id, produto_id, quantidade, vendedor_id).

? Uma célula guarda "Python, Java, SQL". Que regra isso fere?
+ A primeira forma normal
- A segunda forma normal
- A terceira forma normal
- Nenhuma
= Cada célula deve ter um só valor. Listas vão para outra tabela.
? O que caracteriza a terceira forma normal?
+ Nenhuma coluna depende de outra que não seja chave
- Toda tabela tem três colunas
- Não existem chaves estrangeiras
- Todas as colunas são texto
= Se equipe determina cidade, a cidade deve morar na tabela de equipes.
? Quando faz sentido desnormalizar?
+ Quando uma medição mostrou que a leitura é um gargalo
- Sempre, para evitar junções
- Nunca, em hipótese alguma
- Quando a tabela tem poucas linhas
= Repetir dados tem o custo de mantê-los iguais. Só vale com motivo comprovado.

# Transações
> Transações
Transferir dinheiro são dois passos: tirar de uma conta e pôr na outra. Se a luz cai no meio, o dinheiro some. Uma **transação** faz os dois passos valerem como um só.

## ACID

- **Atomicidade:** tudo ou nada.
- **Consistência:** as regras continuam valendo no fim.
- **Isolamento:** cada um trabalha como se estivesse sozinho.
- **Durabilidade:** confirmou, está salvo, mesmo que falte luz um segundo depois.

```sql rodar
CREATE TABLE conta (dono TEXT PRIMARY KEY, saldo INTEGER CHECK (saldo >= 0));
INSERT INTO conta VALUES ('Ana', 100), ('Beto', 20);

BEGIN;
UPDATE conta SET saldo = saldo - 60 WHERE dono = 'Ana';
UPDATE conta SET saldo = saldo + 60 WHERE dono = 'Beto';
COMMIT;
SELECT 'depois do COMMIT' AS momento, * FROM conta;

BEGIN;
UPDATE conta SET saldo = 0;
SELECT 'dentro da transação' AS momento, * FROM conta;
ROLLBACK;
SELECT 'depois do ROLLBACK' AS momento, * FROM conta;
```

`ROLLBACK` desfaz tudo desde o `BEGIN`. É seu cinto de segurança antes de um UPDATE arriscado.

## Como a durabilidade funciona

O banco escreve primeiro num **diário** (WAL): "vou mudar Ana de 100 para 40". Só depois mexe nas tabelas. Se cair, relê o diário ao voltar. Escrever no fim de um arquivo é muito mais rápido do que espalhar mudanças pelo disco.

## Quando duas pessoas se cruzam

```passos Atualização perdida
estoque = 10
> Dois vendedores, cada um vendendo 1 peça.
---
A lê 10            B lê 10
> Os dois leram antes de qualquer um gravar.
---
A grava 9          B grava 9
> Vendeu-se 2, e o estoque diz que saiu 1.
---
UPDATE peca SET estoque = estoque - 1 WHERE id = 1 AND estoque > 0
> Solução simples: deixar a conta DENTRO do banco, em um comando só.
```

Outros fenômenos têm nome:

| Fenômeno | O que é |
|---|---|
| Leitura suja | ver algo que ainda não foi confirmado |
| Leitura não repetível | ler a mesma linha duas vezes e ver valores diferentes |
| Fantasma | repetir a busca, e surgirem linhas novas |

E os **níveis de isolamento** dizem quais são tolerados:

| Nível | Suja | Não repetível | Fantasma |
|---|---|---|---|
| Read uncommitted | pode | pode | pode |
| Read committed (padrão do PostgreSQL) | não | pode | pode |
| Repeatable read | não | não | pode |
| Serializable | não | não | não |

Mais isolamento, menos velocidade, e transações que falham e devem ser **repetidas**.

## Leitores não travam escritores

O PostgreSQL guarda **várias versões** de cada linha (MVCC). Quem lê vê a foto do momento em que começou, enquanto outro escreve uma versão nova. O preço são as versões velhas, que uma rotina de limpeza (*vacuum*) recolhe.

```python rodar
versoes = {"saldo": [(1, 100)]}          # (transação que gravou, valor)
def ler(chave, foto):
    return [v for t, v in versoes[chave] if t <= foto][-1]

relatorio = 5                            # começou quando a última era a 5
versoes["saldo"].append((7, 40))         # a transação 7 confirmou depois
print("o relatório ainda vê", ler("saldo", relatorio))
print("quem chega agora vê ", ler("saldo", 8))
```

## Reservar para mexer

`SELECT … FOR UPDATE` lê e tranca a linha até o fim. Bom quando há uma decisão entre ler e gravar. A alternativa, sem trava, é o controle **otimista**: guarde um número de versão e grave só `WHERE versao = 7`. Se nenhuma linha mudou, alguém passou na frente: leia de novo.

## Regras práticas

- Transações **curtas**. Nunca espere o usuário, nem um serviço externo, com uma aberta.
- Mexa nas linhas sempre na mesma ordem, para evitar deadlock.
- Esteja pronto para repetir.

?? Duas pessoas compram o último ingresso no mesmo segundo. Como garantir que só uma leve?
== `UPDATE ingresso SET dono = 'Ana' WHERE id = 7 AND dono IS NULL`. O banco executa um por vez; o segundo altera **zero linhas**.
== O programa confere quantas linhas mudaram. Zero? "Alguém comprou antes." A restrição `UNIQUE` é outra forma de deixar o banco decidir.

? O que garante a atomicidade?
+ Ou todas as operações da transação valem, ou nenhuma
- Que a operação leva um milésimo de segundo
- Que os dados ficam cifrados
- Que só uma pessoa usa o banco
= Se algo falha no meio, tudo é desfeito.
? Qual comando desfaz uma transação ainda aberta?
+ ROLLBACK
- COMMIT
- DELETE
- DROP
= Depois do COMMIT, já não há volta por esse caminho.
? Dois programas leem o estoque e gravam o valor menos 1, e uma venda some. O nome disso é
+ atualização perdida
- leitura fantasma de dados
- normalização
- durabilidade
= Fazer a conta no próprio UPDATE evita o problema.

# Índices e planos
> Índices, SQL
A mesma consulta pode levar 40 segundos ou 2 milissegundos. A diferença, quase sempre, é um **índice**. Entendê-lo é o que separa quem usa banco de quem domina.

## Sem índice, lê-se tudo

`WHERE email = 'ana@x.com'` numa tabela de 10 milhões de linhas obriga a olhar uma a uma. É a varredura completa (*seq scan*). Com um índice, são uns quatro passos.

## Árvore B

O índice mais comum é uma **árvore B+**: larga e baixa. Cada nó ocupa uma página do disco e tem centenas de filhos. Com 300 por nó, três níveis cobrem 27 milhões de linhas.

```passos Procurar 57
            [ 30 | 60 | 90 ]
> A raiz: 57 está entre 30 e 60. Segundo filho.
---
[ 5 12 21 ]  [ 30 41 50 ]  [ 60 71 ]  [ 90 95 ]
> No nó [30 41 50], 57 é maior que 50: último filho.
---
folha: 50 -> 52 -> 57 -> 59 ->
> Achou, e a folha diz onde está a linha na tabela.
---
as folhas são ligadas em sequência
> Por isso ela também serve para faixas (BETWEEN) e para ORDER BY.
```

```python rodar
import math
for linhas in [1000, 1000000, 100000000]:
    print("%11d linhas: varredura lê %d, árvore desce %d níveis" % (linhas, linhas, math.ceil(math.log(linhas) / math.log(300))))
```

## Ver o plano

Não adivinhe: pergunte. No SQLite é `EXPLAIN QUERY PLAN`; no PostgreSQL, `EXPLAIN ANALYZE`, que mostra também o tempo real.

```sql rodar
CREATE TABLE aluno (id INTEGER PRIMARY KEY, nome TEXT, cidade TEXT, idade INTEGER);
EXPLAIN QUERY PLAN SELECT * FROM aluno WHERE cidade = 'Aracaju';

CREATE INDEX aluno_cidade_idade ON aluno (cidade, idade);
EXPLAIN QUERY PLAN SELECT * FROM aluno WHERE cidade = 'Aracaju';
EXPLAIN QUERY PLAN SELECT * FROM aluno WHERE cidade = 'Aracaju' AND idade > 15;
EXPLAIN QUERY PLAN SELECT * FROM aluno WHERE idade > 15;
EXPLAIN QUERY PLAN SELECT idade FROM aluno WHERE cidade = 'Aracaju';
```

`SCAN` é ler tudo; `SEARCH` é usar o índice. Compare a quarta: filtrar só por idade **não** aproveita.

## Índice composto: a ordem importa

Um índice em (cidade, idade) é como uma lista telefônica ordenada por sobrenome e depois por nome. Serve para achar "Silva" e "Silva, Ana". Não serve para achar todas as Anas.

**Regra:** primeiro as colunas de igualdade, por último a de faixa.

A quinta consulta mostra `COVERING INDEX`: tudo o que ela precisa está no índice, e a tabela nem é aberta.

## Quando ele não é usado

- **Função na coluna:** `WHERE lower(email) = 'ana'` ignora um índice em `email`. Crie um índice da expressão.
- **Curinga no começo:** `LIKE '%silva'`.
- **Pouco seletivo:** se metade das linhas combina, ler tudo sai mais barato. O banco decide por estatísticas.
- **Tabela pequena:** tanto faz.

## O custo

Cada `INSERT` atualiza todos os índices. Dez deles deixam a gravação várias vezes mais lenta e ocupam disco. Crie para as consultas que existem, e apague os que ninguém usa.

O que quase sempre merece um: **chaves estrangeiras** e colunas de filtros frequentes. A chave primária já vem com o seu.

## O problema N+1

```python rodar
consultas = 0
def banco(sql):
    global consultas
    consultas += 1

alunos = list(range(200))
banco("SELECT * FROM aluno")
for a in alunos:
    banco("SELECT * FROM equipe WHERE id = ?")
print("um laço no programa:", consultas, "consultas")
consultas = 0
banco("SELECT ... FROM aluno JOIN equipe ...")
print("uma junção:", consultas, "consulta")
```

Cada ida ao banco custa 1 ms de rede: 201 ms contra 1. Bibliotecas ORM escondem isso muito bem. Ligue o registro de consultas e **conte**.

## Paginar

`LIMIT 20 OFFSET 100000` lê e joga fora cem mil linhas. Melhor: `WHERE id > 100020 ORDER BY id LIMIT 20`, continuando de onde parou.

?? Uma consulta filtra `WHERE status = 'pendente'`. 99% dos pedidos estão como "entregue". Um índice em status vale a pena?
== Para "pendente", sim: é 1% das linhas. Para "entregue", o banco vai ignorá-lo, com razão.
== Melhor ainda é um índice **parcial**: `CREATE INDEX … WHERE status = 'pendente'`. Pequeno, rápido e quase sem custo nas gravações.

? Qual é o custo de ter muitos índices?
+ Cada gravação fica mais lenta e usa mais disco
- As leituras param de funcionar
- As chaves primárias deixam de ser únicas
- Nenhum
= Todos precisam ser atualizados a cada INSERT, UPDATE ou DELETE.
? Um índice em (cidade, idade) ajuda pouco em qual filtro?
+ WHERE idade = 20
- WHERE cidade = 'Aracaju'
- WHERE cidade = 'Aracaju' AND idade = 20
- WHERE cidade = 'Aracaju' AND idade > 18
= Ele está ordenado primeiro por cidade. Sem ela, é preciso percorrer tudo.
? O que é o problema N+1?
+ Fazer uma consulta por item, dentro de um laço, em vez de uma só
- Ter uma tabela com uma linha a mais do que o esperado pela aplicação
- Criar um índice a mais
- Uma chave primária repetida
= Uma junção ou um IN resolve, com uma única ida ao banco.

# Além do relacional: NoSQL
> NoSQL, Modelagem
Por volta de 2005, empresas com centenas de milhões de usuários descobriram que um único servidor não dava conta. Criaram bancos que abrem mão de algo (junções, transações, esquema) em troca de se espalhar por muitas máquinas.

## As famílias

| Família | Exemplos | Boa para |
|---|---|---|
| Chave-valor | Redis, DynamoDB | cache, sessões, filas |
| Documento | MongoDB, Firestore | objetos com formatos variados |
| Colunas largas | Cassandra | gravação em massa, séries no tempo |
| Grafo | Neo4j | relações: amigos de amigos, fraudes |
| Vetores | pgvector, Qdrant | busca por significado, em IA |

O nome quer dizer "não só SQL".

## Documento: guardar junto o que se usa junto

```json
{
  "_id": "projeto-7",
  "titulo": "Estufa automática",
  "autor": { "id": 12, "nome": "Ana" },
  "tags": ["sensor", "irrigação"],
  "comentarios": [ { "de": "Beto", "texto": "Ficou ótimo!" } ]
}
```

Uma leitura traz a página inteira, sem junção. Mas o nome da Ana está **copiado**: se ela o mudar, é preciso atualizar todos os documentos. É a desnormalização como estilo de vida.

```passos Embutir ou referenciar?
os comentários são poucos e só aparecem com o projeto
> Embuta. Uma leitura resolve.
---
podem chegar a 100 mil
> Referencie: o documento cresceria sem fim (o MongoDB limita a 16 MB).
---
o autor é usado em mil lugares e muda
> Referencie, ou copie só o nome, aceitando o atraso.
---
regra: modele pelas CONSULTAS, e não pelas entidades
> É o contrário do relacional. Se surgir uma pergunta nova, pode doer.
```

## Chave-valor: o caderninho rápido

O Redis guarda tudo na memória e responde em menos de um milissegundo. O uso número um é **cache**:

```python rodar
relogio, cache, idas = 0, {}, 0
def banco(chave):
    global idas
    idas += 1
    return "dados de " + chave
def ler(chave, validade=60):
    if chave in cache and relogio - cache[chave][1] < validade:
        return cache[chave][0]
    v = banco(chave)
    cache[chave] = (v, relogio)
    return v

for relogio in range(0, 300):
    ler("ranking")
print("300 pedidos em 5 minutos, idas ao banco:", idas)
```

O difícil do cache é a **invalidação**: por até 60 segundos, alguém vê o ranking velho. Isso é aceitável? Para um ranking, sim. Para um saldo, não.

## Então, qual usar?

Comece com **PostgreSQL**. Sério. Ele faz transações, JSON com índice, busca de texto, vetores e geografia, e um único servidor bem ajustado atende milhões de usuários. Troque quando tiver um motivo **medido**.

| Motivo real | Caminho |
|---|---|
| Respostas em microssegundos | Redis na frente |
| Dezenas de milhares de gravações por segundo | Cassandra, DynamoDB |
| Perguntas com muitos saltos entre relações | grafo |
| Relatórios sobre bilhões de linhas | banco colunar: ClickHouse, BigQuery |

O último merece explicação: bancos comuns guardam **linha** por linha, ótimo para "tudo da Ana". Os colunares guardam **coluna** por coluna: a média de uma coluna só lê aquela, e ela comprime muito bem.

## JSON dentro do SQL

```sql rodar
CREATE TABLE evento (id INTEGER PRIMARY KEY, dados TEXT);
INSERT INTO evento VALUES
 (1,'{"tipo":"luta","robo":"Trovão","forca":82}'),
 (2,'{"tipo":"login","quem":"ana"}'),
 (3,'{"tipo":"luta","robo":"Pivete","forca":47}');

SELECT json_extract(dados,'$.robo') AS robo, json_extract(dados,'$.forca') AS forca
FROM evento WHERE json_extract(dados,'$.tipo') = 'luta';
```

O melhor dos dois mundos, para a parte dos dados que varia. Não transforme isso em desculpa para nunca modelar.

?? Uma startup com 200 usuários escolheu MongoDB "para escalar". Agora precisa de relatórios que cruzam clientes, pedidos e produtos. O que houve?
== Escolheram pela escala que não têm e perderam as junções de que precisam.
== Com 200 (ou 200 mil) usuários, um PostgreSQL resolveria com folga. Escolha pelo problema de hoje e pelo de amanhã, não pelo do Google.

? Qual tipo de banco é o mais indicado para guardar sessões de login com resposta muito rápida?
+ Chave-valor
- Grafo
- Colunar
- Planilha compartilhada
= Busca-se sempre pela mesma chave, e os dados cabem na memória.
? No modelo de documentos, a recomendação é organizar os dados
+ pelas consultas que serão feitas
- sempre na terceira forma normal, sem exceção
- em ordem alfabética
- com uma tabela por atributo
= Guarda-se junto o que é lido junto, aceitando alguma repetição.
? Por que bancos colunares são bons para relatórios?
+ Leem apenas as colunas usadas, que ainda comprimem bem
- Gravam mais rápido uma linha por vez
- Não usam disco
- Dispensam consultas
= A média de uma coluna não precisa ler as outras cinquenta.

# Consultas dentro de consultas @11
"Quais robôs pesam mais que a média?" Você precisa saber a média **antes** de comparar. São duas perguntas, e a segunda usa a resposta da primeira. O SQL deixa escrever as duas juntas.

## Um valor

Uma **subconsulta** entre parênteses que devolve um só valor pode ficar onde ficaria um número:

```sql rodar
CREATE TABLE robo (nome TEXT, equipe TEXT, peso INTEGER, vitorias INTEGER);
INSERT INTO robo VALUES ('Trovão','Lab',980,7),('Pulga','Lab',420,3),('Muro','Volt',995,4),('Faísca','Volt',760,6),('Tatu','Eixo',900,2);
SELECT nome, peso, round((SELECT avg(peso) FROM robo)) AS media
FROM robo WHERE peso > (SELECT avg(peso) FROM robo);
SELECT nome, equipe, vitorias FROM robo r
WHERE vitorias = (SELECT max(vitorias) FROM robo WHERE equipe = r.equipe);
```

A segunda é **correlacionada**: a de dentro usa `r.equipe`, da linha de fora, e é refeita para cada robô. "O melhor de cada equipe" é uma das perguntas mais pedidas em entrevistas.

## Uma lista

`IN` testa se está na lista; `EXISTS`, se há **ao menos uma** linha:

```sql rodar
CREATE TABLE equipe (nome TEXT); CREATE TABLE inscricao (equipe TEXT, evento TEXT);
INSERT INTO equipe VALUES ('Lab'),('Volt'),('Eixo'),('Giro');
INSERT INTO inscricao VALUES ('Lab','sumô'),('Volt','sumô'),('Lab','linha'),(NULL,'linha');
SELECT nome AS sem_inscricao FROM equipe e WHERE NOT EXISTS (SELECT 1 FROM inscricao i WHERE i.equipe = e.nome);
SELECT count(*) AS com_not_in FROM equipe WHERE nome NOT IN (SELECT equipe FROM inscricao);
```

Veja a armadilha. A primeira acha Eixo e Giro. A segunda devolve **zero**! Há um `NULL` na lista, e "Eixo é diferente de NULL?" não é verdadeiro nem falso: é **desconhecido**. Prefira `NOT EXISTS`.

## Dar nome às etapas

Subconsulta dentro de subconsulta vira um novelo. Com `WITH`, cada etapa tem nome, e se lê de cima para baixo:

```sql rodar
CREATE TABLE luta (vencedor TEXT, dia TEXT);
INSERT INTO luta VALUES ('Lab','01'),('Lab','02'),('Volt','02'),('Lab','03'),('Eixo','03'),('Volt','04');
WITH placar AS (
  SELECT vencedor, count(*) AS vitorias FROM luta GROUP BY vencedor
), total AS (
  SELECT sum(vitorias) AS n FROM placar
)
SELECT vencedor, vitorias, round(100.0 * vitorias / n) AS porcento FROM placar, total ORDER BY vitorias DESC;
```

```ordenar sql Monte: as equipes com mais vitórias que a média das equipes
WITH placar AS (
  SELECT vencedor, count(*) AS vitorias
  FROM luta GROUP BY vencedor
)
SELECT vencedor FROM placar
WHERE vitorias > (SELECT avg(vitorias) FROM placar);
```

## Percorrer uma hierarquia

Quem é chefe do chefe do chefe? Um `WITH RECURSIVE` começa em um ponto e repete até não achar mais ninguém. Serve para categorias dentro de categorias, comentários com respostas e peças feitas de peças.

```classificar Que recurso resolve melhor?
Subconsulta de um valor: produtos acima do preço médio; quem tirou a maior nota
NOT EXISTS: clientes que nunca compraram; salas sem reserva hoje
WITH RECURSIVE: todos os subordinados de um diretor; as peças de uma peça
```

## E a velocidade?

O otimizador costuma transformar `IN` e `EXISTS` no mesmo plano de um `JOIN`. A correlacionada é a que mais merece atenção, porque pode rodar uma vez **por linha**. Veja o plano antes de se preocupar.

?? Para listar as equipes inscritas, um colega fez `JOIN` com inscrições, e o Lab apareceu duas vezes. Ele pôs `DISTINCT`. Há algo melhor?
== `WHERE EXISTS` diz exatamente o que se quer ("tem inscrição?") e não duplica.
== O `DISTINCT` funciona, mas esconde o motivo da duplicação, e às vezes esconde um erro.

? Uma subconsulta correlacionada
+ usa valores da linha da consulta de fora
- só pode devolver números
- é executada uma vez só
- precisa de duas bases de dados
= Por isso pode ser refeita para cada linha.
? O NOT IN pode devolver um resultado vazio inesperado quando a lista contém
+ um NULL
- um número repetido
- muitos valores
- textos com acento
= A comparação com NULL é desconhecida, e nenhuma linha passa.
? A cláusula WITH serve principalmente para
+ dar nome a etapas e deixar a consulta legível
- apagar tabelas temporárias
- criar usuários
- acelerar qualquer consulta
= Cada etapa pode ser usada pelas seguintes.

# Visões, gatilhos e regras no banco @12
Três programas usam o mesmo banco: o site, o aplicativo e a planilha do diretor. A regra "ninguém fica com estoque negativo" está escrita no site. E nos outros dois? O banco é o **único** lugar por onde todos passam.

## Regras na própria tabela

A primeira linha de defesa são as **restrições**:

```ligar Cada restrição e o que garante
NOT NULL = o campo não pode faltar
UNIQUE = não pode repetir
CHECK = precisa obedecer a uma condição
FOREIGN KEY = o que se cita tem de existir
DEFAULT = valor usado quando não se informa
```

```sql rodar
CREATE TABLE estoque (peca TEXT PRIMARY KEY, qtd INTEGER NOT NULL CHECK (qtd >= 0));
INSERT INTO estoque VALUES ('motor', 3);
UPDATE OR IGNORE estoque SET qtd = qtd - 5 WHERE peca = 'motor';
SELECT * FROM estoque;
```

O estoque continua em 3. O `OR IGNORE` só foi usado para o exemplo não parar: normalmente, o banco devolve um **erro**, e é isso que se quer.

## Visão: uma consulta com nome

Uma **visão** (*view*) guarda a consulta, e não os dados. Serve para simplificar e para **esconder**: o estagiário enxerga a visão sem CPF, e não a tabela.

```sql rodar
CREATE TABLE aluno (id INTEGER PRIMARY KEY, nome TEXT, cpf TEXT, nota REAL);
INSERT INTO aluno VALUES (1,'Ana','111',9.0),(2,'Beto','222',5.5),(3,'Caio','333',7.2);
CREATE VIEW boletim AS SELECT nome, nota, CASE WHEN nota >= 6 THEN 'aprovado' ELSE 'recuperação' END AS situacao FROM aluno;
SELECT * FROM boletim;
UPDATE aluno SET nota = 6.5 WHERE nome = 'Beto';
SELECT nome, situacao FROM boletim WHERE nome = 'Beto';
```

A visão está sempre atualizada, porque é refeita a cada uso. Se a consulta é pesada, a **visão materializada** guarda o resultado pronto, e alguém precisa atualizá-la.

## Gatilho: quando isso, faça aquilo

```sql rodar
CREATE TABLE conta (dono TEXT PRIMARY KEY, saldo INTEGER);
CREATE TABLE historico (n INTEGER PRIMARY KEY, dono TEXT, antes INTEGER, depois INTEGER);
CREATE TRIGGER anotar AFTER UPDATE OF saldo ON conta BEGIN
  INSERT INTO historico (dono, antes, depois) VALUES (old.dono, old.saldo, new.saldo);
END;
INSERT INTO conta VALUES ('Ana', 100), ('Beto', 50);
UPDATE conta SET saldo = saldo - 30 WHERE dono = 'Ana';
UPDATE conta SET saldo = saldo + 30 WHERE dono = 'Beto';
SELECT * FROM historico;
```

Ninguém precisou lembrar de anotar. É ótimo para auditoria. É ruim para regra de negócio complicada: o efeito acontece **escondido**, e o próximo programador vai passar uma tarde procurando de onde veio aquela linha.

## Procedimentos

Bancos como o PostgreSQL aceitam funções guardadas dentro deles. Bom quando a conta usa muitos dados, pois evita levá-los pela rede. O preço: é código fora do seu repositório, a menos que você o ponha em **migrações**.

```classificar Onde deve morar a regra?
No banco: estoque nunca negativo; e-mail único; todo pedido tem um cliente que existe
No programa: mandar um e-mail de boas-vindas; sugerir produtos parecidos; calcular o frete com um serviço externo
```

Uma boa divisão: o banco garante que os dados **não fiquem impossíveis**; o programa cuida do que a empresa pode mudar toda semana.

?? Dois pedidos chegam juntos para a última peça. O site confere `qtd > 0` nos dois e depois desconta. O que o `CHECK` faz por você?
== O segundo desconto daria −1, e o banco recusa. Sem ele, os dois clientes receberiam a confirmação.
== A conferência no programa melhora a mensagem. A do banco é a que **garante**.

? Uma visão comum guarda
+ a consulta, refeita a cada uso
- uma cópia dos dados
- as senhas
- o histórico de mudanças
= Por isso ela está sempre atualizada.
? Um uso adequado para gatilhos é
+ registrar automaticamente o histórico de alterações
- enviar mensagens de propaganda
- desenhar gráficos
- substituir todas as regras do programa
= Efeitos simples, que devem acontecer sempre.
? Pôr a restrição no banco é mais seguro porque
+ vale para todos os programas que o usam
- deixa o site mais bonito
- acelera a internet
- dispensa cópias de segurança
= Qualquer caminho até os dados passa por ela.

# Quem pode o quê, e a cópia que salva @13
Toda semana, algum banco aparece aberto na internet, sem senha, com milhões de cadastros. Não foi um gênio do crime. Foi alguém que deixou o padrão de fábrica. Vamos fechar as portas e, depois, garantir a volta se algo der errado.

## Usuários e permissões

O programa não deve entrar como administrador. Crie **papéis** com o mínimo necessário:

```sql
CREATE ROLE leitura;
GRANT SELECT ON pedido, produto TO leitura;
CREATE ROLE site LOGIN;
GRANT SELECT, INSERT ON pedido TO site;
GRANT UPDATE (situacao) ON pedido TO site;
REVOKE DELETE ON pedido FROM site;
```

Se o site for invadido, o invasor não apaga pedidos. Isso é **limitar o estrago**.

O PostgreSQL tem ainda a **segurança por linha** (RLS): cada pessoa só enxerga as próprias linhas, e a regra está no banco, e não em cem consultas em que alguém pode esquecer o `WHERE`.

## Injeção de SQL

```python rodar
def perigoso(nome): return "SELECT * FROM aluno WHERE nome = '" + nome + "'"
print(perigoso("Ana"))
print(perigoso("x' OR '1'='1"))
```

A segunda consulta devolve **todos**. O texto do usuário virou comando. A cura é uma só: **parâmetros**. O comando vai por um caminho, e o dado, por outro.

```completar python Complete com parâmetros no lugar da colagem
def buscar(banco, nome, nota_minima):
    comando = "SELECT * FROM aluno WHERE nome = {{?}} AND nota >= {{?}}"
    return banco.execute(comando, ({{nome}}, nota_minima)).fetchall()
```

## Cópia de segurança

A regra **3-2-1**: três cópias, em dois tipos de lugar, uma longe do prédio.

- **Completa:** tudo. Lenta de fazer, fácil de voltar.
- **Incremental:** só o que mudou desde a última. Rápida, e para voltar precisa da corrente inteira.
- **Arquivo contínuo do diário:** permite voltar a **um instante**: "como estava às 14h02, antes do comando errado".

```python rodar
semana = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"]
mudou = [0, 4, 6, 5, 7, 9, 2]                      # GB por dia
completa = 200
print("só completas: %d GB por semana" % (completa * 7))
print("completa no domingo + incrementais: %d GB" % (completa + sum(mudou)))
print("para voltar à quinta, restaurar em ordem:", ["completa dom"] + ["incr " + d for d in semana[1:5]])
```

```ordenar texto O teste que quase ninguém faz
Escolher uma cópia qualquer, sem avisar
Restaurar em uma máquina separada
Contar linhas e comparar com o original
Rodar o sistema apontando para ela
Anotar quanto tempo levou
Corrigir o que falhou e marcar o próximo teste
```

**Cópia nunca restaurada é uma esperança**, e não uma cópia.

## O comando que gela a espinha

`DELETE FROM pedido;` sem `WHERE`. Aconteceu com gente muito boa. Hábitos que protegem: escreva o `SELECT` primeiro e veja as linhas; abra uma transação (`BEGIN`), confira a contagem e só então `COMMIT`; não use a conta de administrador no dia a dia.

?? A cópia roda toda noite, e o arquivo fica no mesmo servidor do banco. Contra o que ela protege?
== Contra um `DELETE` errado. Não protege contra disco queimado, incêndio ou vírus, que levam os dois juntos.
== Mande uma para outro lugar, com uma conta que **não** consiga apagar as antigas.

? A defesa correta contra injeção de SQL é
+ usar parâmetros
- esconder a mensagem de erro
- proibir nomes compridos
- trocar o banco de dados
= O dado nunca é interpretado como comando.
? O princípio do privilégio mínimo diz que o site deve
+ ter só as permissões de que precisa
- entrar como administrador
- não ter senha
- compartilhar a conta com toda a equipe
= Assim, uma invasão causa menos dano.
? Uma cópia incremental guarda
+ o que mudou desde a cópia anterior
- o banco de dados inteiro todas as vezes
- só os nomes das tabelas
- apenas as senhas
= É rápida de fazer, mas a restauração depende de toda a sequência.

# Projeto: o banco de um torneio
> SQL, Junções, Modelagem, Índices
Vamos do pedido ao relatório final, com um caso completo. Rode cada parte, mude e quebre à vontade.

## O pedido

"Preciso registrar equipes, robôs e lutas. Cada luta tem dois robôs e um vencedor, ou empate. Quero a classificação ao vivo: vitória vale 3 pontos, empate 1. E quero saber quem nunca lutou."

## As decisões

- Uma luta tem **dois** robôs. Duas colunas (`robo_a`, `robo_b`) ou uma tabela de participantes? Como são sempre dois, colunas bastam.
- Empate: `vencedor` fica NULL.
- O vencedor precisa ser **um dos dois**. O banco pode garantir.
- Pontos **não** são guardados: calculam-se. Uma verdade só.

```passos O modelo tomando forma
EQUIPE 1 ---- N ROBO
> Cada robô é de uma equipe.
---
ROBO 1 ---- N LUTA (como robo_a)      ROBO 1 ---- N LUTA (como robo_b)
> Duas ligações entre as mesmas tabelas, com papéis diferentes.
---
CHECK (robo_a <> robo_b)
> Ninguém luta contra si mesmo.
---
CHECK (vencedor IS NULL OR vencedor IN (robo_a, robo_b))
> Um terceiro não pode vencer.
```

## Criar, encher e classificar

O truque: transformar cada luta em **duas linhas**, uma por participante, com `UNION ALL`. Depois é só agrupar.

```sql rodar
CREATE TABLE equipe (id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE);
CREATE TABLE robo (id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE, equipe_id INTEGER NOT NULL REFERENCES equipe(id));
CREATE TABLE luta (
  id INTEGER PRIMARY KEY,
  robo_a INTEGER NOT NULL REFERENCES robo(id),
  robo_b INTEGER NOT NULL REFERENCES robo(id),
  vencedor INTEGER REFERENCES robo(id),
  segundos REAL NOT NULL CHECK (segundos > 0),
  CHECK (robo_a <> robo_b),
  CHECK (vencedor IS NULL OR vencedor IN (robo_a, robo_b))
);
INSERT INTO equipe VALUES (1,'LACOR'),(2,'Faísca'),(3,'Raio');
INSERT INTO robo VALUES (1,'Trovão',1),(2,'Pivete',1),(3,'Bicho',2),(4,'Zangão',3),(5,'Reserva',3);
INSERT INTO luta (robo_a, robo_b, vencedor, segundos) VALUES
 (1,3,1,12),(2,4,NULL,60),(1,4,1,25),(3,2,3,18),(2,1,1,9),(4,3,4,33);

CREATE VIEW participacao AS
  SELECT id AS luta, robo_a AS robo, vencedor, segundos FROM luta
  UNION ALL
  SELECT id, robo_b, vencedor, segundos FROM luta;

CREATE VIEW classificacao AS
  SELECT r.nome AS robo, e.nome AS equipe,
         COUNT(p.luta) AS lutas,
         COALESCE(SUM(p.vencedor = r.id), 0) AS vitorias,
         COALESCE(SUM(CASE WHEN p.luta IS NULL THEN 0
                           WHEN p.vencedor = r.id THEN 3
                           WHEN p.vencedor IS NULL THEN 1 ELSE 0 END), 0) AS pontos
  FROM robo r
  JOIN equipe e ON e.id = r.equipe_id
  LEFT JOIN participacao p ON p.robo = r.id
  GROUP BY r.id, r.nome, e.nome;

SELECT RANK() OVER (ORDER BY pontos DESC) AS pos, * FROM classificacao ORDER BY pontos DESC, robo;
SELECT robo AS nunca_lutou FROM classificacao WHERE lutas = 0;
SELECT equipe, SUM(pontos) AS pontos FROM classificacao GROUP BY equipe ORDER BY pontos DESC;
```

Uma **view** é uma consulta com nome. A classificação está sempre em dia, porque é calculada na hora.

Repare no `LEFT JOIN`: sem ele, o Reserva, que nunca lutou, sumiria da lista.

## Perguntas para você responder

1. Qual foi a luta mais rápida, com os nomes dos dois robôs? (Dica: junte `robo` duas vezes, com apelidos.)
2. Que pares ainda não se enfrentaram?
3. Qual robô vence mais rápido, em média?

A resposta da segunda, que é a mais difícil:

```sql rodar
CREATE TABLE robo (id INTEGER PRIMARY KEY, nome TEXT);
CREATE TABLE luta (robo_a INTEGER, robo_b INTEGER);
INSERT INTO robo VALUES (1,'Trovão'),(2,'Pivete'),(3,'Bicho'),(4,'Zangão');
INSERT INTO luta VALUES (1,3),(2,4),(1,4),(3,2),(2,1);

SELECT x.nome, y.nome AS rival
FROM robo x JOIN robo y ON x.id < y.id
WHERE NOT EXISTS (
  SELECT 1 FROM luta l
  WHERE (l.robo_a = x.id AND l.robo_b = y.id) OR (l.robo_a = y.id AND l.robo_b = x.id)
);
```

`x.id < y.id` evita os pares repetidos (Trovão-Bicho e Bicho-Trovão) e um robô contra si mesmo.

## Antes de publicar

- Índices em `luta(robo_a)` e `luta(robo_b)`.
- Quem pode registrar lutas? Só juízes: permissões no banco.
- Backup diário e um **teste de restauração**.
- Mudanças de estrutura em arquivos numerados (**migrações**), no Git. Nunca à mão em produção.

?? O organizador pede: "se um juiz errar o resultado, quero corrigir, mas saber quem mudou e o que era antes". Como modelar?
== Uma tabela de histórico: luta, valor antigo, valor novo, quem e quando, preenchida por um gatilho, para que ninguém esqueça.
== Outra saída é nunca alterar: cada correção é uma linha nova, e vale a mais recente. É assim que sistemas de contabilidade trabalham: não se apaga, estorna-se.

? O que é uma view?
+ Uma consulta guardada com nome, calculada quando usada
- Uma cópia dos dados que nunca muda
- Uma tela do programa
- Um tipo de índice
= Por isso ela está sempre em dia com as tabelas.
? Por que não guardar os pontos em uma coluna da tabela robo?
+ Haveria duas fontes da verdade, que podem discordar
- O banco não aceita números
- Porque pontos são texto
- Porque números inteiros ocupam espaço demais na tabela
= Se uma luta for corrigida e a coluna não, a classificação fica errada. Só vale repetir com medição e gatilho.
? Por que usar migrações numeradas para mudar a estrutura do banco?
+ Para que todos os ambientes recebam as mesmas mudanças, na mesma ordem
- Para o banco ficar menor
- Para que cada pessoa da equipe possa ter uma estrutura diferente no seu banco
- Porque o SQL exige
= Elas ficam no Git, são revisadas e podem ser repetidas em qualquer máquina.
