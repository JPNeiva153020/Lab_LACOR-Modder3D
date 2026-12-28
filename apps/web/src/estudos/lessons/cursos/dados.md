mercado: Analista de dados, cientista de dados, analista de BI e engenheiro de dados estão entre as funções que mais aparecem em vagas de entrada e de nível médio. SQL e a capacidade de explicar um gráfico para o chefe pesam mais que o modelo mais sofisticado.
referencias:
- Wes McKinney. **Python para análise de dados**. Escrito pelo criador do pandas.
- Cole Nussbaumer Knaflic. **Storytelling com dados**. Como fazer gráficos que alguém entende.
- Tom Fawcett e Foster Provost. **Data Science para negócios**. Os conceitos sem complicar.
- [Portal Brasileiro de Dados Abertos](https://dados.gov.br/). Milhares de conjuntos públicos para praticar.
- [Kaggle Learn](https://www.kaggle.com/learn). Exercícios curtos e gratuitos, em inglês.

# A pergunta vem antes dos dados
"Temos muitos dados, façam alguma coisa com eles." É o pedido mais comum e o mais difícil de atender. Dado sem pergunta é um depósito. Com pergunta, vira resposta.

## O que faz quem trabalha com dados

- **Engenheiro de dados:** faz os dados chegarem limpos e na hora.
- **Analista de dados / BI:** responde perguntas sobre o que aconteceu.
- **Cientista de dados:** cria modelos que preveem ou explicam.
- **Engenheiro de aprendizado de máquina:** põe o modelo para funcionar todo dia.

Em empresa pequena, é a mesma pessoa.

## Quatro tipos de análise

```ligar A pergunta e o tipo de análise
quantos alunos desistiram neste semestre? = descritiva
por que eles desistiram? = diagnóstica
quem tem chance de desistir no próximo? = preditiva
o que devemos fazer para que fiquem? = prescritiva
```

A dificuldade cresce, e o valor também. Mas a terceira só se apoia em quem fez bem as duas primeiras.

## O ciclo

O roteiro mais conhecido é o **CRISP-DM**:

```ordenar texto As fases do CRISP-DM
Entender o negócio e a pergunta
Entender os dados que existem
Preparar os dados
Modelar
Avaliar se responde à pergunta
Colocar em uso e acompanhar
```

Não é uma linha reta. Você vai voltar da quarta para a segunda várias vezes. E, na vida real, a **preparação** leva a maior parte do tempo.

## Transformar um pedido em pergunta

"Quero entender a evasão" não dá para responder. "Dos alunos que entraram em 2025, que diferenças há, nas primeiras quatro semanas, entre os que ficaram e os que saíram?" dá. Uma boa pergunta diz **quem**, **quando**, **o quê** e **que decisão** depende dela.

```python rodar
alunos = [("Ana", 9, 1, "ficou"), ("Beto", 2, 6, "saiu"), ("Caio", 7, 2, "ficou"), ("Dora", 3, 5, "saiu"), ("Edu", 8, 0, "ficou"), ("Fabi", 4, 4, "ficou"), ("Gil", 1, 7, "saiu"), ("Hugo", 6, 3, "ficou")]
def media(v): return sum(v) / len(v)
for grupo in ["ficou", "saiu"]:
    g = [a for a in alunos if a[3] == grupo]
    print("%-6s %d alunos, acessos por semana %.1f, faltas %.1f" % (grupo, len(g), media([a[1] for a in g]), media([a[2] for a in g])))
alerta = [a[0] for a in alunos if a[1] < 5 and a[2] > 3]
print("regra simples (poucos acessos e muitas faltas):", alerta)
```

Oito alunos, nenhum modelo, e já há uma ideia que a coordenação pode testar amanhã. Repare que Fabi caiu na regra e **ficou**. Toda previsão erra. A questão é o que se faz com quem foi apontado: uma conversa não faz mal a ninguém.

## Tipos de dado

- **Categórico:** cidade, curso. Conta-se.
- **Ordinal:** ruim, bom, ótimo. Tem ordem, mas não distância.
- **Numérico:** idade, preço. Dá para tirar média.
- **Data, texto, imagem, som.**

Um CEP é escrito com números e **não** é numérico. A média de dois CEPs não quer dizer nada.

```classificar De que tipo é?
Categórico: CEP; curso; número da camisa
Ordinal: satisfação de 1 a 5 estrelas; nível fácil, médio ou difícil
Numérico: temperatura; tempo de prova em minutos; renda
```

?? O diretor quer um painel com 40 indicadores. O que perguntar antes?
== "Que decisões o senhor toma toda semana?" Provavelmente são três ou quatro.
== Cada indicador que não muda nenhuma decisão esconde os que mudam.

? "Quem tem chance de desistir no próximo semestre?" é uma análise
+ preditiva
- descritiva
- diagnóstica
- prescritiva
= Ela fala do que ainda não aconteceu.
? No CRISP-DM, a primeira fase é
+ entender o negócio e a pergunta
- treinar o modelo
- limpar os dados
- fazer gráficos
= Sem a pergunta certa, o resto é trabalho perdido.
? Por que não faz sentido a média de CEPs?
+ Porque são rótulos, embora escritos com números
- Porque são números muito grandes
- Porque começam com zero
- Porque são secretos
= É um dado categórico.

# Coletar e limpar
A planilha chegou. "Aracaju", "aracaju ", "ARACAJÚ" e "Aju" são a mesma cidade? A idade 999 é real? Bem-vindo à parte que ninguém mostra nos vídeos e que decide o resultado.

## De onde vêm

Bancos da própria empresa, formulários, sensores, APIs, arquivos públicos, páginas da internet. Para cada fonte, três perguntas: **posso** usar (licença, LGPD)? **Quem** está fora dela? **Como** foi medido?

Raspar páginas da internet tem regras: termos de uso, arquivo robots.txt, ritmo educado, e nada de dado pessoal sem base legal.

## O que costuma estar errado

```python rodar
linhas = ["Ana;aracaju ;19;8,5", "Beto;ARACAJU;999;7.0", "Caio;Aracajú;21;", "Ana;aracaju ;19;8,5", "Dora;Itabaiana;-3;9,1", "Edu;itabaiana;22;85"]
def sem_acento(t):
    for a, b in [("á", "a"), ("ú", "u"), ("ã", "a"), ("é", "e"), ("ç", "c")]: t = t.replace(a, b)
    return t
limpo, vistos, avisos = [], set(), []
for n, linha in enumerate(linhas, 1):
    if linha in vistos:
        avisos.append("linha %d: repetida" % n)
        continue
    vistos.add(linha)
    nome, cidade, idade, nota = linha.split(";")
    cidade = sem_acento(cidade.strip().lower())
    idade = int(idade)
    if not 14 <= idade <= 100:
        avisos.append("linha %d: idade %d impossível" % (n, idade))
        idade = None
    nota = float(nota.replace(",", ".")) if nota else None
    if nota is not None and nota > 10:
        avisos.append("linha %d: nota %g fora da escala" % (n, nota))
        nota = None
    limpo.append((nome, cidade, idade, nota))
for l in limpo: print(l)
print("\n".join(avisos))
```

Repare em duas escolhas. Não **apagamos** a linha com idade ruim: a nota dela serve. E não "consertamos" 85 para 8,5 por conta própria: registramos o aviso. Quem sabe é a fonte.

## O que falta

Dado ausente tem três histórias:

- faltou **ao acaso** (o sensor piscou);
- falta por algo que **conhecemos** (quem entrou tarde não fez a primeira prova);
- falta **por causa do próprio valor** (quem ganha muito não respondeu a renda).

A terceira é a perigosa. Trocar o vazio pela média, nesse caso, inventa uma história falsa.

```classificar O que fazer com o valor ausente?
Pode preencher: uma leitura perdida entre duas de 24 °C; o estado, quando se conhece a cidade
Melhor marcar como ausente: renda não informada; nota de quem não fez a prova
Melhor corrigir na fonte: a cidade veio vazia em todos os registros de março; metade das datas no formato americano
```

## Valores extremos

Um valor muito longe pode ser **erro** (999) ou a parte **mais interessante** (a fraude, o recorde). Nunca apague só porque atrapalha o gráfico. Olhe caso a caso e escreva o que decidiu.

## Dados arrumados

A forma mais fácil de trabalhar: cada **linha** é uma observação, cada **coluna** é uma variável, cada célula tem um valor. Planilha com meses nas colunas é bonita para ler e ruim para analisar. Vire: uma coluna "mês" e uma coluna "valor".

## Que outra pessoa possa refazer

Guarde o arquivo **original** intocado e faça a limpeza em um **programa**, e não à mão. Assim, se chegar uma versão nova, é só rodar de novo. E dá para conferir cada decisão.

?? A média de satisfação subiu de 3,8 para 4,3 depois que o formulário passou a ser opcional. Melhorou?
== Pode ser que só quem gosta tenha respondido. Mudou **quem** está nos dados.
== Compare a taxa de resposta dos dois meses antes de comemorar.

? Antes de limpar, o arquivo original deve ser
+ guardado sem alterações
- apagado para não confundir
- corrigido à mão
- impresso
= Sem ele, não se consegue conferir nem refazer.
? A renda está em branco justamente para quem ganha muito. Preencher com a média
+ distorce o resultado, porque a falta depende do próprio valor
- resolve o problema
- é obrigatório
- não muda nada
= Os ausentes não são parecidos com os presentes.
? Em dados arrumados, cada coluna é
+ uma variável
- uma pessoa
- um mês diferente da mesma medida
- um arquivo
= E cada linha é uma observação.

# Explorar: conversar com os dados
Antes do modelo, antes do painel, sente e **olhe**. A análise exploratória foi batizada por John Tukey nos anos 1970, e a ideia dele continua a melhor da área: deixe os dados surpreenderem você.

## Uma variável por vez

Mínimo, máximo, média, **mediana**, quartis e um histograma. Se média e mediana estão longe, a distribuição é torta.

```python rodar
tempos = [12, 14, 15, 15, 16, 17, 17, 18, 18, 19, 20, 21, 22, 24, 25, 28, 31, 95, 110, 118]
s = sorted(tempos)
def q(p): return s[int(p * (len(s) - 1))]
print("média %.1f  mediana %d  quartis %d e %d  mín %d  máx %d" % (sum(s) / len(s), q(0.5), q(0.25), q(0.75), s[0], s[-1]))
for ini in range(0, 120, 10):
    n = sum(ini <= t < ini + 10 for t in s)
    print("%3d a %3d | %s" % (ini, ini + 9, "#" * n))
```

A média diz 33 minutos, e **uma só** pessoa levou perto disso. Há dois grupos: a maioria por volta de 18, e três perto de 110. Quem são os três? Talvez tenham saído para almoçar com a página aberta. Uma média sozinha teria escondido a pergunta.

## Duas variáveis

- número com número: **dispersão** (pontos);
- categoria com número: **caixas** ou barras lado a lado;
- categoria com categoria: **tabela cruzada**.

## O paradoxo de Simpson

```python rodar
dados = {("noite", "video"): (90, 60), ("noite", "texto"): (300, 180), ("dia", "video"): (300, 270), ("dia", "texto"): (80, 68)}
for metodo in ["video", "texto"]:
    total = sum(dados[t, metodo][0] for t in ["noite", "dia"])
    aprov = sum(dados[t, metodo][1] for t in ["noite", "dia"])
    print("%s: %d alunos, %.0f%% aprovados" % (metodo, total, 100 * aprov / total))
for turno in ["noite", "dia"]:
    print(turno, {m: "%.0f%%" % (100 * dados[turno, m][1] / dados[turno, m][0]) for m in ["video", "texto"]})
```

No total, o vídeo ganha por 20 pontos. Dentro de cada turno, a vantagem é de 5 a 7. O que puxou o resto foi o **turno**: o vídeo foi usado mais de dia, quando todos vão melhor. Em casos extremos, a direção chega a se **inverter**. Sempre pergunte: que terceira coisa separa estes grupos?

## Correlação não é causa

Sorvete e afogamento sobem juntos. A causa dos dois é o **calor**. Diante de uma correlação, há quatro explicações: A causa B, B causa A, C causa os dois, ou coincidência. Para saber mesmo, o caminho é o **experimento** com sorteio.

```classificar Qual é a explicação mais provável?
Uma terceira causa: cidades com mais bombeiros têm mais incêndios; crianças de pé maior leem melhor
Causa ao contrário: quem vai mais ao médico está mais doente; empresas com muito suporte têm mais reclamações
Coincidência: filmes de um ator e vendas de guarda-chuva por dez anos; vitórias de um time e a chuva no mês
```

O tamanho da cidade explica os bombeiros. A **idade** explica o pé.

## Um roteiro de vinte minutos

```ordenar texto Primeira conversa com uma tabela nova
Quantas linhas e colunas, e o que é cada linha?
O que falta e o que se repete?
Como cada variável se distribui?
Que pares de variáveis andam juntos?
O que mudou ao longo do tempo?
Escrever três surpresas e três perguntas
```

?? Você testou 40 variáveis contra as vendas e achou uma "significativa" a 5%. Motivo de festa?
== Em 40 testes, espera-se que uns **dois** pareçam bons por puro acaso.
== Trate como hipótese e confirme com dados novos.

? A média de um conjunto é 33 e a mediana é 19. Isso sugere
+ alguns valores muito altos puxando a média
- erro de cálculo
- valores todos iguais
- uma distribuição simétrica
= A mediana resiste a extremos, e a média não.
? No paradoxo de Simpson, o resultado do total difere do resultado dos grupos por causa de
+ uma terceira variável distribuída de forma desigual
- um erro de soma
- poucos dados
- arredondamento
= Separar pelos grupos revela o efeito.
? Cidades com mais bombeiros têm mais incêndios. A melhor explicação é que
+ cidades maiores têm mais dos dois
- bombeiros causam incêndios
- os dados estão errados
- incêndios é que contratam bombeiros
= O tamanho da cidade é a causa comum.

# Gráficos que contam a verdade
Um gráfico é uma frase. Se o leitor precisa de um minuto para entender qual, ela está mal escrita. E, como uma frase, um gráfico também pode mentir.

## Escolher a forma

```ligar O que você quer mostrar e o gráfico certo
comparar categorias = barras
mudança no tempo = linha
relação entre dois números = dispersão
como os valores se espalham = histograma
um número só, importante = o número grande, sem gráfico
muitas combinações de duas categorias = mapa de calor
```

**Pizza** funciona com duas ou três fatias bem diferentes. Com sete, ninguém sabe qual é maior. O olho humano compara **comprimentos** muito melhor que ângulos.

## Honestidade

- Barras começam no **zero**. Cortar o eixo transforma 2% em uma montanha.
- Linhas podem não começar no zero, com o eixo bem marcado.
- Dois eixos verticais no mesmo gráfico fazem qualquer coisa parecer relacionada.
- Área e 3D exageram: dobrar a altura de um boneco **quadruplica** a área.

```python rodar
valores = [("2024", 96), ("2025", 98), ("2026", 99)]
print("eixo cortado em 95:")
for a, v in valores: print("  %s %s %d" % (a, "#" * ((v - 95) * 8), v))
print("eixo do zero:")
for a, v in valores: print("  %s %s %d" % (a, "#" * (v // 3), v))
```

Os números são os mesmos. O primeiro desenho diz "quadruplicou", e o segundo, "quase igual".

## Menos tinta

Tire a moldura, o fundo, as linhas de grade fortes, a legenda que pode virar rótulo ao lado da linha. Deixe **uma** cor de destaque e o resto cinza. Edward Tufte chamou isso de aumentar a proporção de tinta que carrega dado.

## O título é a conclusão

| Fraco | Forte |
|---|---|
| Vendas por mês, 2026 | Vendas caíram 30% depois da mudança do frete |
| Satisfação por turno | A noite avalia pior o laboratório |

Quem lê só o título já sai sabendo.

```ordenar texto Montar um gráfico para uma reunião
Escrever em uma frase o que ele deve dizer
Escolher a forma que mostra essa frase
Tirar tudo que não ajuda
Destacar com cor só o que importa
Pôr a frase como título
Mostrar a alguém por cinco segundos e perguntar o que viu
```

## Para todos

Cerca de 1 em cada 12 homens tem dificuldade para distinguir verde de vermelho. Não use só a cor: acrescente rótulo, forma ou posição. Letra legível no projetor. Texto alternativo para quem usa leitor de tela.

## Painéis

Um **dashboard** é para acompanhar. Os três números mais importantes no alto, à esquerda, com a comparação ("contra a semana passada"). Detalhes embaixo. Se precisa de manual, tem coisa demais.

?? O gráfico mostra que os casos de uma doença "dispararam" em junho. Em junho também começou a testagem em massa. O que você acrescentaria?
== A **proporção** de testes positivos e o número de testes feitos.
== Contagem que depende de quanto se procura precisa vir com o quanto se procurou.

? Para mostrar a evolução das matrículas em dez anos, o melhor é
+ um gráfico de linha
- uma pizza com dez fatias
- um gráfico 3D
- uma nuvem de palavras
= A linha mostra mudança ao longo do tempo.
? Um gráfico de barras com o eixo começando em 95 em vez de 0
+ exagera diferenças pequenas
- é mais correto
- diminui as diferenças
- não muda a leitura
= O comprimento da barra deixa de ser proporcional ao valor.
? O melhor título para um gráfico em uma apresentação é
+ a conclusão que ele sustenta
- "Gráfico 1"
- o nome do arquivo
- a lista das variáveis
= Quem lê entende a mensagem sem decifrar o desenho.

# SQL para análise
Todo analista passa mais tempo em SQL que em qualquer outra linguagem. A razão é simples: os dados da empresa moram em bancos, e trazer milhões de linhas para o seu computador só para somar é lento e inseguro. Melhor mandar a pergunta até os dados e trazer só a resposta.

 As perguntas de negócio quase sempre começam com "por": por mês, por cidade, por cliente.

## Agrupar

```sql rodar
CREATE TABLE vendas (dia TEXT, cliente TEXT, cidade TEXT, valor REAL);
INSERT INTO vendas VALUES ('2026-01-05','Ana','Aracaju',120),('2026-01-20','Beto','Itabaiana',80),('2026-02-03','Ana','Aracaju',150),('2026-02-10','Caio','Aracaju',60),('2026-02-25','Beto','Itabaiana',90),('2026-03-08','Ana','Aracaju',200),('2026-03-09','Dora','Lagarto',40),('2026-03-30','Caio','Aracaju',70);
SELECT substr(dia, 1, 7) AS mes, count(*) AS vendas, sum(valor) AS total, round(avg(valor), 1) AS ticket
FROM vendas GROUP BY mes ORDER BY mes;
SELECT cidade, sum(valor) AS total FROM vendas GROUP BY cidade HAVING total > 100 ORDER BY total DESC;
```

`WHERE` filtra **linhas** antes de agrupar. `HAVING` filtra **grupos** depois. Leia o resultado em voz alta: março vendeu mais que fevereiro porque o valor médio subiu, e não porque houve mais vendas. Separar a quantidade do preço médio é a primeira coisa a fazer quando um total muda.

## Funções de janela

Comparar cada linha com as outras **sem** juntá-las. É o que separa o SQL básico do de analista:

```sql rodar
CREATE TABLE mes (m TEXT, cidade TEXT, total REAL);
INSERT INTO mes VALUES ('01','Aracaju',120),('02','Aracaju',210),('03','Aracaju',270),('01','Itabaiana',80),('02','Itabaiana',90),('03','Itabaiana',60);
SELECT cidade, m, total,
  total - lag(total) OVER (PARTITION BY cidade ORDER BY m) AS mudou,
  sum(total) OVER (PARTITION BY cidade ORDER BY m) AS acumulado,
  round(100.0 * total / sum(total) OVER (PARTITION BY m)) AS pct_do_mes
FROM mes ORDER BY cidade, m;
```

- `lag`: o valor da linha anterior.
- `sum(...) OVER (... ORDER BY)`: soma acumulada.
- `PARTITION BY`: recomeça a cada grupo.

```completar sql Complete: os clientes em ordem de compra, com a posição
SELECT cliente, {{sum}}(valor) AS total,
  rank() {{OVER}} (ORDER BY sum(valor) DESC) AS posicao
FROM vendas
{{GROUP}} BY cliente;
```

## Passo a passo com WITH

Consulta grande fica legível em etapas com nome:

```sql rodar
CREATE TABLE compra (cliente TEXT, dia TEXT);
INSERT INTO compra VALUES ('Ana','2026-01-05'),('Ana','2026-02-03'),('Ana','2026-03-08'),('Beto','2026-01-20'),('Beto','2026-02-25'),('Caio','2026-02-10'),('Caio','2026-03-30'),('Dora','2026-03-09'),('Edu','2026-01-11');
WITH primeira AS (
  SELECT cliente, min(substr(dia,1,7)) AS entrou FROM compra GROUP BY cliente
), atividade AS (
  SELECT p.entrou, c.cliente, substr(c.dia,6,2) - substr(p.entrou,6,2) AS depois
  FROM compra c JOIN primeira p ON p.cliente = c.cliente
)
SELECT entrou, count(DISTINCT CASE WHEN depois = 0 THEN cliente END) AS mes0,
  count(DISTINCT CASE WHEN depois = 1 THEN cliente END) AS mes1,
  count(DISTINCT CASE WHEN depois = 2 THEN cliente END) AS mes2
FROM atividade GROUP BY entrou ORDER BY entrou;
```

Três pessoas entraram em janeiro, duas voltaram em fevereiro, uma em março. É uma tabela de **retenção**, uma das mais pedidas em empresas digitais.

## Armadilhas

```classificar O que está errado na consulta?
Duplicou linhas: juntar pedidos com itens e somar o valor do pedido; juntar com uma tabela que tem dois cadastros da mesma pessoa
Perdeu linhas: JOIN comum quando se queriam também os clientes sem compra; comparar com NULL usando o sinal de igual; filtrar no WHERE uma coluna da tabela que podia faltar
Misturou grupos: média das médias das cidades; comparar um mês completo com um que ainda não acabou
```

A primeira é a mais cara: o faturamento do relatório sai dobrado, com aparência perfeita. Confira **sempre** o total contra um número conhecido.

?? O relatório mostra média de R$ 85 por venda, calculada como a média das médias das cidades. Por que pode estar errado?
== Uma cidade com 3 vendas pesou o mesmo que outra com 3 mil.
== Some tudo e divida pelo total de vendas, ou use média ponderada.

? Para filtrar grupos pelo total depois do GROUP BY, usa-se
+ HAVING
- WHERE
- ORDER BY
- LIMIT
= O WHERE age antes do agrupamento.
? A função lag em uma janela devolve
+ o valor de uma linha anterior
- a soma do grupo
- a posição no ranking
- o maior valor
= Serve para calcular a variação de um mês para outro.
? Ao juntar pedidos com itens e somar o valor do pedido, o risco é
+ contar o mesmo pedido várias vezes
- perder todos os pedidos
- a consulta dar algum erro de sintaxe
- ordenar errado
= Cada item repete a linha do pedido.

# Do banco ao painel: data warehouse
A diretora pergunta: "quanto vendemos por cidade nos últimos cinco anos?". A consulta trava o sistema da loja por três minutos, em pleno sábado. O banco que **opera** não é o banco que **analisa**.

## Dois mundos

| | OLTP (operação) | OLAP (análise) |
|---|---|---|
| Pergunta | registre esta venda | some cinco anos |
| Linhas por vez | poucas | milhões |
| Organização | normalizada | feita para leitura |
| Guarda | o agora | a história |

O **data warehouse** junta dados de vários sistemas, limpos, com história, só para consulta. Um pedaço dele por assunto é um **data mart**. O **data lake** guarda tudo no formato original, para decidir depois. Sem catálogo e cuidado, vira pântano. A mistura dos dois se chama *lakehouse*.

## Modelo estrela

No centro, a tabela **fato**: o que aconteceu, com números. Em volta, as **dimensões**: quem, onde, quando, o quê.

```sql rodar
CREATE TABLE dim_loja (id INTEGER PRIMARY KEY, cidade TEXT, estado TEXT);
CREATE TABLE dim_data (id INTEGER PRIMARY KEY, ano INTEGER, mes INTEGER, feriado TEXT);
CREATE TABLE fato_venda (loja INTEGER, data INTEGER, quantidade INTEGER, valor REAL);
INSERT INTO dim_loja VALUES (1,'Aracaju','SE'),(2,'Itabaiana','SE'),(3,'Maceió','AL');
INSERT INTO dim_data VALUES (10,2025,12,'sim'),(11,2026,1,'não'),(12,2026,2,'sim');
INSERT INTO fato_venda VALUES (1,10,30,900),(2,10,12,300),(3,10,20,640),(1,11,18,520),(3,11,9,260),(1,12,25,800),(2,12,10,240);
SELECT l.estado, d.ano, sum(f.valor) AS total
FROM fato_venda f JOIN dim_loja l ON l.id = f.loja JOIN dim_data d ON d.id = f.data
GROUP BY l.estado, d.ano ORDER BY l.estado, d.ano;
SELECT d.feriado, round(avg(f.valor)) AS media FROM fato_venda f JOIN dim_data d ON d.id = f.data GROUP BY d.feriado;
```

A dimensão de data parece exagero. Ela é o que deixa perguntar "em feriado?", "no fim de semana?", "na semana da matrícula?".

A decisão mais importante é o **grão**: o que é uma linha do fato? Uma venda? Um item? Um dia por loja? Escreva isso antes de criar a tabela.

## Navegar no cubo

```ligar As operações do OLAP
drill-down = do ano para os meses
roll-up = das cidades para o estado
slice = fixar só o ano de 2026
dice = escolher dois anos e três cidades
pivot = trocar linhas por colunas
```

## ETL e ELT

**Extrair**, **transformar**, **carregar**. Com bancos de análise baratos e fortes, hoje se costuma carregar primeiro e transformar lá dentro (ELT), com ferramentas como o dbt. O agendamento fica com um orquestrador, como o Airflow.

```ordenar texto Uma carga noturna confiável
Copiar só o que mudou desde ontem
Guardar a cópia crua, sem mexer
Conferir quantidade e campos obrigatórios
Limpar e padronizar
Carregar nas tabelas de análise
Comparar o total com o do sistema de origem
Avisar alguém se não bater
```

As duas últimas são o que faz a diretoria **confiar** no painel. Um número errado uma vez custa meses de desconfiança.

## Quando o cliente muda de cidade

A Ana morava em Lagarto e mudou para Aracaju. As compras antigas dela são de onde? Se você só atualizar o cadastro, a história **muda**. A solução clássica guarda duas linhas, com datas de início e fim. Chama-se dimensão que muda devagar, tipo 2.

?? O painel mostra vendas de R$ 1,2 milhão, e o financeiro, R$ 1,05 milhão. Quem está errado?
== Talvez ninguém: um conta o pedido, e o outro, o que foi **pago**; um inclui devoluções, e o outro não.
== Definam a palavra "venda" por escrito e mostrem a definição no próprio painel.

? No modelo estrela, a tabela fato guarda
+ os acontecimentos com seus números
- a descrição dos produtos
- as senhas dos usuários
- o desenho do painel
= As descrições ficam nas dimensões.
? Ir do total por ano para o total por mês é
+ drill-down
- roll-up
- pivot
- slice
= É descer ao detalhe.
? Por que não rodar análises pesadas no banco da operação?
+ Porque elas competem com o sistema que atende os clientes
- Porque o SQL não funciona nele
- Porque ele não tem dados
- Porque é proibido por lei
= O data warehouse separa as duas cargas.

# Prever: o primeiro modelo
Você já viu 500 apartamentos e, quando chega um novo, chuta o preço bem. Seu cérebro fez um **modelo**. Aprendizado supervisionado é dar exemplos com resposta até a máquina chutar bem também.

## Regressão e classificação

- **Regressão:** prever um **número**. Preço, tempo, temperatura.
- **Classificação:** prever uma **categoria**. Spam ou não, qual doença.
- **Não supervisionado:** sem resposta, procurar estrutura. Grupos parecidos.

```classificar Que tipo de problema?
Regressão: quanto tempo a entrega vai levar; o consumo de energia de amanhã
Classificação: este e-mail é golpe?; o aluno vai concluir o curso?; que peça aparece na foto?
Sem supervisão: separar clientes em grupos parecidos; achar uma compra muito diferente das outras
```

## Separar para testar

A regra mais importante da área: **não avalie com o que usou para treinar**. Quem estuda com o gabarito da prova tira 10 e não aprendeu.

```python rodar
import random
random.seed(8)
# (horas de estudo, faltas) -> passou?
def aluno():
    h, f = random.uniform(0, 10), random.uniform(0, 8)
    return (h, f), (h * 1.0 - f * 0.8 + random.uniform(-3, 3)) > 1.5
dados = [aluno() for _ in range(300)]
treino, teste = dados[:200], dados[200:]
def vizinhos(x, k, base):
    perto = sorted(base, key=lambda d: (d[0][0] - x[0]) ** 2 + (d[0][1] - x[1]) ** 2)[:k]
    return sum(r for _, r in perto) * 2 > k
def acerto(k, onde):
    return 100 * sum(vizinhos(x, k, treino) == r for x, r in onde) / len(onde)
base = 100 * max(sum(r for _, r in teste), sum(not r for _, r in teste)) / len(teste)
print("chutar sempre o mais comum: %.0f%%" % base)
for k in [1, 5, 15, 151]:
    print("k = %3d: treino %3.0f%%  teste %3.0f%%" % (k, acerto(k, treino), acerto(k, teste)))
```

Esse é o **k vizinhos mais próximos**: a resposta da maioria dos parecidos. Com k = 1, acerta **100%** no treino, porque o vizinho mais próximo de cada um é ele mesmo. Decorou. No teste, cai. É o **sobreajuste** (*overfitting*). Com k grande demais, ignora os detalhes: **subajuste**.

E compare sempre com o **chute bobo**. Modelo de 92% é ruim se 95% dos casos são "não".

## Três partes, não duas

- **Treino:** aprende.
- **Validação:** escolhe entre modelos (qual k?).
- **Teste:** usado **uma** vez, no fim.

Se você olhou o teste dez vezes para escolher, ele virou treino. Com poucos dados, use **validação cruzada**: divida em cinco partes e reveze qual fica de fora.

## Modelos para começar

```ligar Junte o modelo à ideia
regressão linear = uma reta que resume a tendência
regressão logística = uma probabilidade entre 0 e 1
árvore de decisão = uma sequência de perguntas
floresta aleatória = a votação de muitas árvores diferentes
k-means = agrupar em torno de centros
gradient boosting = cada árvore corrige o erro da anterior
```

Para tabelas, comece com o mais simples e depois tente floresta ou boosting. Redes profundas brilham em imagem, som e texto.

## Preparar as colunas

Um vizinho mede distância. Se uma coluna vai de 0 a 10 e outra de 0 a 100 mil, só a segunda conta. **Padronize**. Categorias viram colunas de 0 e 1. E a melhor melhora costuma vir de uma coluna **nova** bem pensada, como "dias desde o último acesso".

?? Um modelo de previsão de vendas foi testado com dias sorteados ao acaso do ano todo. Acertou muito. Em produção, foi mal. Por quê?
== Ele viu a segunda e a quarta para prever a **terça**. No mundo real, não se tem o futuro.
== Em séries no tempo, treine com o passado e teste com o que vem **depois**.

? Um modelo acerta 100% no treino e 62% no teste. Isso é
+ sobreajuste
- subajuste
- um modelo perfeito
- falta de colunas
= Ele decorou os exemplos em vez de aprender o padrão.
? Prever quantos minutos a entrega levará é um problema de
+ regressão
- classificação
- agrupamento
- ordenação
= A resposta é um número.
? Quando se usa o conjunto de teste?
+ Uma única vez, no final
- Na escolha do melhor modelo
- Junto com o treino
- A cada nova tentativa
= Para escolher existe o conjunto de validação.

# Dá para confiar no modelo?
"Nosso detector de fraude acerta 99,8%!" Só 0,2% das compras são fraude. Um programa que diz sempre "não é fraude" acerta **os mesmos** 99,8%. E não serve para nada.

## A tabela da verdade

| | Era fraude | Não era |
|---|---|---|
| **Apontou** | acerto (VP) | alarme falso (FP) |
| **Não apontou** | deixou passar (FN) | acerto (VN) |

$ precisão = VP ÷ (VP + FP): dos que apontei, quantos eram?
$ revocação = VP ÷ (VP + FN): dos que existiam, quantos peguei?

```completar texto Um detector apontou 50 compras, das quais 40 eram fraude. Havia 80 fraudes no total
Precisão, em porcento: {{80|80%}}
Revocação, em porcento: {{50|50%}}
Alarmes falsos: {{10}}
Fraudes que passaram: {{40}}
```

## Um puxa o outro

O modelo devolve uma **nota**; você escolhe o corte. Corte baixo pega tudo e incomoda muita gente. Corte alto só aponta com certeza e deixa passar.

```python rodar
import random
random.seed(4)
def nota(centro): return centro + sum(random.uniform(-0.15, 0.15) for _ in range(4))
casos = [(nota(0.7), 1) for _ in range(60)] + [(nota(0.32), 0) for _ in range(940)]
print("corte  precisão  revocação  custo (fraude 500, alarme 20)")
for corte in [0.3, 0.4, 0.5, 0.6, 0.7, 0.8]:
    vp = sum(n >= corte and r for n, r in casos)
    fp = sum(n >= corte and not r for n, r in casos)
    fn = 60 - vp
    print("%.1f     %4.0f%%     %4.0f%%     R$ %6d" % (corte, 100 * vp / max(1, vp + fp), 100 * vp / 60, fn * 500 + fp * 20))
```

O melhor corte não é estatístico, é de **custo**. Deixar passar uma fraude custa 500, e incomodar um cliente, 20. Com outros custos, o corte muda.

```classificar O que importa mais?
Revocação (não deixar passar): exame de triagem de câncer; detector de fumaça; peça com defeito no freio
Precisão (não acusar à toa): bloquear a conta de um cliente; mandar e-mail para o lixo; marcar um aluno por plágio
```

O **F1** junta os dois em um número. Útil para comparar modelos, ruim para decidir, porque trata os dois erros como iguais.

## Vazamento

O modelo acertou 99% na previsão de quem ia desistir. Uma das colunas era "data do cancelamento". **Vazamento** é usar uma informação que **não existiria** na hora de prever. Bom demais é sinal de alerta: antes de comemorar, procure a coluna culpada.

## Os números mudam com o tempo

O mundo muda, e o modelo não. Novos golpes, novos hábitos, uma pandemia. Acompanhe o acerto toda semana e treine de novo. Chama-se **deriva** (*drift*).

```python rodar
acerto = [91, 90, 91, 90, 88, 87, 84, 81, 79]
base = sum(acerto[:4]) / 4
for s, a in enumerate(acerto, 1):
    print("semana %d: %d%% %s" % (s, a, "<- caiu mais de 5 pontos: investigar" if a < base - 5 else ""))
```

## Erra igual com todos?

O acerto geral pode esconder um grupo. Calcule as medidas **separadas** por cidade, idade, gênero, turno. Um reconhecimento de rosto com 95% de acerto que erra 1% em um grupo e 30% em outro não é um sistema de 95%.

?? Um exame acerta 99% dos doentes e 99% dos saudáveis. A doença atinge 1 em 1.000. Seu exame deu positivo. Qual é a chance de estar doente?
== Em 100 mil pessoas: 100 doentes, 99 apontados. Dos 99.900 saudáveis, 999 apontados à toa. Só 99 em 1.098, uns **9%**.
== Por isso, um positivo raro pede um segundo exame.

? Um detector apontou 20 casos, 15 corretos. A precisão é
+ 75%
- 15%
- 25%
- 20%
= 15 ÷ 20.
? Em um exame de triagem de uma doença grave, o mais importante costuma ser
+ a revocação alta, para não deixar passar doentes
- a precisão, mesmo perdendo doentes
- o tempo de treino
- a acurácia geral
= Alarmes falsos são resolvidos com outro exame.
? Um modelo que prevê cancelamentos usou a coluna "data do cancelamento". Isso é
+ vazamento de dados
- um sobreajuste comum
- deriva
- validação cruzada
= Essa informação não existe na hora de prever.

# Pessoas atrás dos números
Em 2006, um provedor de internet publicou buscas de 650 mil usuários, com os nomes trocados por números. Em dias, jornalistas acharam a usuária 4417749 pelas próprias buscas. Tirar o nome não é anonimizar.

## Identificar sem nome

CEP, data de nascimento e gênero bastam para identificar **grande parte** de uma população. Juntos, dados inofensivos deixam de ser.

```python rodar
base = [("49000", 1990, "F", "gripe"), ("49000", 1990, "F", "asma"), ("49500", 1985, "M", "diabetes"), ("49000", 1972, "M", "gripe"), ("49500", 1986, "M", "asma"), ("49000", 1991, "F", "gripe")]
def grupos(chave):
    g = {}
    for l in base: g[chave(l)] = g.get(chave(l), 0) + 1
    return g
for nome, chave in [("CEP + ano + gênero", lambda l: l[:3]), ("região + década + gênero", lambda l: (l[0][:3], l[1] // 10 * 10, l[2])), ("região + faixa de 20 anos", lambda l: (l[0][:2], (l[1] - 1970) // 20))]:
    g = grupos(chave)
    print("%s: %d pessoas únicas, menor grupo %d" % (nome, sum(v == 1 for v in g.values()), min(g.values())))
```

A ideia da **k-anonimidade**: ninguém pode estar em um grupo menor que k. O preço é perder detalhe. A **privacidade diferencial** vai além e acrescenta ruído calculado às respostas; o censo dos Estados Unidos de 2020 usou.

## A LGPD para quem analisa

- **Finalidade:** o dado colhido para entregar o pacote não serve, por si só, para vender seguro.
- **Necessidade:** colete o mínimo.
- **Dado sensível:** saúde, religião, biometria, opinião política. Regras mais duras.
- **Anonimizado de verdade** sai do alcance da lei. **Pseudonimizado** (trocar nome por código) não sai.

```classificar Pode ou não pode, em geral?
Tende a poder: contar matrículas por cidade em um relatório; usar dados com consentimento para aquela pesquisa; publicar médias de grupos grandes
Exige parar e consultar: cruzar notas com dados de saúde; publicar a planilha com iniciais dos nomes; usar as fotos do evento para treinar um reconhecimento de rosto
```

## Viés

Vem de quem está nos dados, de como mediram e do que se escolheu prever. Um caso real: um sistema de hospitais americanos previa o **gasto** futuro para decidir quem precisava de cuidado extra. Como se gastava menos com pacientes negros, igualmente doentes, o sistema os deixava para trás. A conta estava certa; a **escolha do alvo**, errada.

```ordenar texto Perguntas antes de colocar um modelo para decidir sobre pessoas
Quem é afetado, e pode ser prejudicado?
Quem está faltando nos dados?
O que estou prevendo é mesmo o que me importa?
O erro é parecido entre os grupos?
A pessoa pode saber o motivo e contestar?
Quem responde se der errado?
```

## Dizer "não sei"

Todo resultado tem incerteza. "A satisfação foi de 4,2, com 31 respostas de 400 alunos" é honesto. Só "4,2" não é. E se a análise contraria o que o chefe queria ouvir, mostre mesmo assim, com cuidado e com a conta aberta. É para isso que serve um analista.

?? Pedem para você cruzar a lista de presença com o wi-fi do prédio, "só para ver quem mata aula". Os dados são da universidade. Pode?
== Ter o dado não é ter **permissão** para qualquer uso. A finalidade do wi-fi é dar internet.
== Leve ao encarregado de dados. E sugira o que resolve sem vigiar: contagem por sala, sem identificar ninguém.

? Trocar o nome por um código, mantendo CEP e data de nascimento, é
+ pseudonimização, e a pessoa ainda pode ser identificada
- anonimização completa
- criptografia
- exclusão dos dados
= Os campos restantes permitem reencontrar a pessoa.
? Usar dados coletados para entrega em uma campanha de seguros fere o princípio da
+ finalidade
- velocidade
- normalização
- validação cruzada
= O uso precisa ser compatível com o motivo informado.
? No caso dos hospitais, o problema principal foi
+ prever gasto em vez de necessidade de cuidado
- ter poucos dados
- usar uma linguagem lenta
- faltar um painel
= O alvo escolhido carregava a desigualdade existente.

# Projeto: do dado aberto à recomendação
Um conjunto de dados, uma pergunta, uma recomendação de uma página. É o formato do teste prático de quase toda vaga da área. Vamos fazer um juntos, com dados **inventados** de um laboratório.

## 1. A pergunta

> A coordenação pode pagar um monitor por 10 horas semanais. **Em que horários** ele ajuda mais?

Tem quem, o quê e a decisão. Ótimo.

## 2. Olhar

```python rodar
import random
random.seed(21)
dias, horas = ["seg", "ter", "qua", "qui", "sex"], [8, 10, 14, 16, 18, 20]
base = {8: 4, 10: 8, 14: 9, 16: 12, 18: 18, 20: 11}
reg = []
for semana in range(1, 9):
    for d in dias:
        for h in horas:
            n = max(0, int(base[h] * (0.5 if d == "sex" else 1.2 if d == "ter" else 1) + random.uniform(-3, 3)))
            if semana in (4, 8): n = int(n * 1.6)                 # semanas de prova
            sem_ajuda = int(n * (0.5 if h >= 18 else 0.2) + random.uniform(0, 1.5))
            reg.append((semana, d, h, n, min(n, sem_ajuda)))
print(len(reg), "registros; uma linha = um horário de um dia")
print("      " + "".join("%6s" % d for d in dias))
for h in horas:
    print("%3dh  " % h + "".join("%6.1f" % (sum(r[4] for r in reg if r[1] == d and r[2] == h) / 8) for d in dias))
print("(média de alunos que ficaram sem ajuda)")
```

O **total de alunos** sugeriria espalhar o monitor. A coluna que importa é **quem ficou sem ajuda**, e ela se concentra à noite. Escolher a medida certa foi metade da análise.

## 3. Checar o que pode enganar

```classificar O que verificar antes de concluir?
Os dados: como foi contado "sem ajuda"?; faltou algum dia no registro?
O contexto: as semanas de prova puxam a média?; algum horário tem poucos alunos porque a sala fecha?
A decisão: o monitor pode trabalhar à noite?; duas horas seguidas é o mínimo que se contrata?
```

## 4. Recomendar

```python rodar
sem_ajuda = {("seg", 18): 10.8, ("ter", 18): 12.6, ("qua", 18): 10.3, ("qui", 18): 9.9, ("sex", 18): 4.9, ("seg", 20): 6.3, ("ter", 20): 7.8, ("qua", 20): 6.6, ("qui", 20): 6.5, ("ter", 16): 3.1}
total = 115.1        # soma da tabela inteira
escolha, soma = [], 0
for (d, h), v in sorted(sem_ajuda.items(), key=lambda x: -x[1])[:5]:
    escolha.append("%s %dh" % (d, h))
    soma += v
print("5 blocos de 2 horas:", ", ".join(escolha))
print("cobrem %.0f de %.0f alunos por semana (%.0f%%)" % (soma, total, 100 * soma / total))
print("se espalhasse um por dia, às 14h, cobriria perto de 9%")
```

> **Recomendação:** monitor às 18h de segunda a quinta e às 20h de terça. Com 5 dos 30 horários possíveis, atende cerca de 45% de quem hoje fica sem ajuda. **Limite:** oito semanas de dados, contagem feita pelos próprios alunos. **Próximo passo:** testar por quatro semanas e medir de novo.

```ordenar texto A página final, na ordem de leitura
A recomendação, em uma frase
O gráfico ou tabela que a sustenta
Quanto se espera ganhar
O que pode estar errado
O que fazer em seguida
Anexo: de onde vieram os dados e como foram tratados
```

Repare: a **conclusão** vem primeiro. O caminho vai para o anexo.

## Faça o seu

Escolha um conjunto no portal de dados abertos (acidentes, clima, merenda, matrículas). Uma pergunta. Três gráficos no máximo. Uma página. Publique o código com um texto que explique as decisões de limpeza. Três projetos assim valem mais no currículo que dez certificados.

?? A coordenadora gostou, mas diz: "terça às 20h ninguém fica, eu mesma já vi a sala vazia". Seus dados dizem 7 sem ajuda. E agora?
== Leve a sério. Confira os registros de terça: um erro de digitação, uma turma especial naquele período?
== Proponham **contar juntos** nas próximas duas terças. Um dado que as pessoas não acreditam não muda decisão nenhuma.

? No projeto, a medida mais ligada à decisão era
+ quantos alunos ficavam sem ajuda em cada horário
- o total de alunos na semana
- o número de computadores
- a nota média da turma
= É esse o problema que o monitor resolve.
? Em um relatório para quem decide, o que vem primeiro?
+ A recomendação
- A limpeza dos dados
- O código
- As referências
= O caminho fica disponível para quem quiser conferir.
? Declarar os limites da análise
+ aumenta a confiança e evita decisões erradas
- enfraquece o trabalho e por isso deve ser evitado
- só é preciso em artigos
- substitui a recomendação
= Quem decide precisa saber o quanto pode confiar.
