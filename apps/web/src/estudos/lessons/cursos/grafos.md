mercado: Mapas, redes sociais, recomendações, rotas de entrega e dependências entre pacotes são grafos. Quem percebe o grafo escondido no problema já tem meia solução.
referencias:
- Paulo Feofiloff, Yoshiharu Kohayakawa e Yoshiko Wakabayashi. [Uma introdução sucinta à teoria dos grafos](https://www.ime.usp.br/~pf/teoriadosgrafos/), livre, em português.
- Cormen e outros. **Algoritmos: teoria e prática**, parte 6.
- Reinhard Diestel. **Graph Theory**. Para quem quer se aprofundar na matemática.
- [VisuAlgo](https://visualgo.net/pt), com buscas e caminhos animados.

# O que é um grafo
> Conceitos
Em 1736, os moradores de Königsberg tinham um passatempo: tentar atravessar as sete pontes da cidade, cada uma exatamente uma vez. Ninguém conseguia. Leonhard Euler provou que era impossível e, para isso, jogou fora tudo o que não importava: distâncias, formas, nomes das ruas. Sobraram pontos e ligações. Nascia a teoria dos grafos.

## Vértices e arestas

Um **grafo** é um conjunto de **vértices** (os pontos) e um conjunto de **arestas** (as ligações entre dois vértices). Só isso. A força está em quanta coisa cabe nesse molde:

| Situação | Vértices | Arestas |
|---|---|---|
| Rede social | pessoas | amizades |
| Mapa | cruzamentos | ruas |
| Web | páginas | links |
| Curso | matérias | pré-requisitos |
| Labirinto | casas livres | passagens |

O desenho não importa. Dois desenhos muito diferentes podem ser o mesmo grafo, se as ligações forem as mesmas.

## Tipos

- **Dirigido:** a aresta tem sentido. Seguir alguém numa rede social não obriga a pessoa a seguir você.
- **Não dirigido:** vale nos dois sentidos, como uma amizade.
- **Ponderado:** cada aresta tem um peso, como quilômetros ou preço.
- **Completo:** todos ligados a todos. Com n vértices, são n(n - 1)/2 arestas.
- **Bipartido:** os vértices se dividem em dois grupos, e as arestas só ligam um grupo ao outro. Alunos e projetos, por exemplo.

## Grau

O **grau** de um vértice é o número de arestas que chegam nele. Some todos os graus e cada aresta será contada duas vezes, uma em cada ponta:

$ soma dos graus = 2 × número de arestas

Isso se chama lema do aperto de mãos. Dele sai uma consequência curiosa: numa festa, o número de pessoas que apertaram uma quantidade ímpar de mãos é sempre par.

```python rodar
arestas = [("A", "B"), ("A", "C"), ("B", "C"), ("C", "D"), ("D", "E")]
grau = {}
for u, v in arestas:
    grau[u] = grau.get(u, 0) + 1
    grau[v] = grau.get(v, 0) + 1
for v in sorted(grau):
    print(v, "tem grau", grau[v])
print("soma:", sum(grau.values()), "= 2 x", len(arestas))
print("ímpares:", len([v for v in grau if grau[v] % 2 == 1]))
```

## Andar pelo grafo

- **Caminho:** sequência de vértices ligados, sem repetir nenhum.
- **Ciclo:** caminho que volta ao começo.
- **Conexo:** existe caminho entre quaisquer dois vértices.
- **Componente:** cada pedaço conexo de um grafo separado em partes.

```texto
   A --- B          F --- G
   |   /             \   /
   |  /                H
   C --- D --- E

dois componentes; A-B-C-A e F-G-H-F são ciclos
```

## Ver o grafo escondido

A habilidade mais valiosa desta matéria não é decorar algoritmos: é **modelar**. Pergunte sempre: quem são os vértices? O que é uma aresta? O que estou procurando: um caminho, um agrupamento, uma ordem?

Um exemplo: num jogo, uma balsa leva um lobo, uma cabra e uma couve, um por vez, sem deixar o lobo com a cabra nem a cabra com a couve. Os vértices são as **situações** possíveis (quem está em cada margem), as arestas são as viagens permitidas, e resolver o jogo é achar um caminho entre a situação inicial e a final.

?? Num torneio com 7 equipes, cada uma quer jogar exatamente 3 partidas contra adversários diferentes. É possível?
== Não. As equipes são vértices de grau 3, e a soma dos graus seria 21, um número ímpar. Mas ela tem de ser o dobro do número de partidas.
== Duas linhas de raciocínio, sem testar tabela nenhuma. Com 8 equipes daria: 24 ÷ 2 = 12 partidas.

? Um grafo não dirigido tem graus 3, 2, 2 e 1. Quantas arestas ele tem?
+ 4
- 8
- 3
- 6
= A soma dos graus é 8, o dobro do número de arestas.
? "Seguir" em uma rede social, sem reciprocidade obrigatória, é representado por
+ um grafo dirigido
- um grafo não dirigido
- uma árvore
- um grafo completo
= A aresta tem sentido: de quem segue para quem é seguido.
? Quantas partidas há num campeonato em que 6 equipes jogam todas contra todas uma vez?
+ 15
- 36
- 30
- 6
= É o grafo completo com 6 vértices: 6 × 5 ÷ 2 = 15.

# Guardar um grafo na memória
> Representação
O desenho é para nós. O computador precisa de números. Há duas formas principais, e a escolha muda o custo de tudo o que vem depois. Usaremos V para o número de vértices e A para o de arestas.

## Matriz de adjacência

Uma tabela V × V. Na linha i e coluna j vai 1 se existe a aresta de i para j, e 0 se não existe. Em grafos com peso, vai o peso.

```texto
 0 --- 1          0  1  2  3
 |   /        0 [ 0  1  1  0 ]
 |  /         1 [ 1  0  1  0 ]
 2 --- 3      2 [ 1  1  0  1 ]
              3 [ 0  0  1  0 ]
```

Num grafo não dirigido, a matriz é um espelho em volta da diagonal. Saber se dois vértices são vizinhos é uma consulta só: O(1).

O problema é o espaço. Uma rede social com 1 bilhão de pessoas teria uma matriz com 10¹⁸ casas, quase todas com zero.

## Lista de adjacência

Para cada vértice, guarde só os vizinhos que existem.

```python rodar
arestas = [(0, 1), (0, 2), (1, 2), (2, 3)]
V = 4

vizinhos = [[] for i in range(V)]
matriz = [[0] * V for i in range(V)]
for u, v in arestas:
    vizinhos[u].append(v)
    vizinhos[v].append(u)
    matriz[u][v] = 1
    matriz[v][u] = 1

for u in range(V):
    print(u, "->", vizinhos[u], "   ", matriz[u])
```

O espaço é V + 2A: proporcional ao que existe de verdade. Grafos do mundo real são quase sempre **esparsos**, com poucas arestas por vértice. Um cruzamento tem quatro ruas, não quatro milhões.

## Comparando

| Pergunta | Matriz | Lista |
|---|---|---|
| Espaço | V² | V + A |
| u e v são vizinhos? | O(1) | O(grau de u) |
| Quais são os vizinhos de u? | O(V) | O(grau de u) |
| Percorrer o grafo inteiro | O(V²) | O(V + A) |

A pergunta que os algoritmos mais fazem é "quais são os vizinhos?". Por isso a lista é a escolha padrão. Use a matriz em grafos pequenos ou **densos**, em que quase tudo está ligado.

## Quando o vértice tem nome

Em Python, um dicionário resolve: a chave é o nome, o valor é a lista de vizinhos. Com pesos, guarde pares.

```python rodar
mapa = {
    "Aracaju": [("Itabaiana", 55), ("Estância", 68)],
    "Itabaiana": [("Aracaju", 55), ("Lagarto", 45)],
    "Estância": [("Aracaju", 68), ("Lagarto", 50)],
    "Lagarto": [("Itabaiana", 45), ("Estância", 50)],
}
for cidade, km in mapa["Aracaju"]:
    print("de Aracaju a", cidade, km, "km")
```

As distâncias são só ilustrativas.

## O grafo que você não precisa guardar

Num labirinto ou tabuleiro, os vizinhos se calculam: são as casas de cima, de baixo, da esquerda e da direita que estiverem livres. Guardar arestas seria desperdício.

```python rodar
labirinto = [
    "S.#.",
    "..#.",
    "#...",
]
def vizinhos(l, c):
    saida = []
    for dl, dc in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
        nl, nc = l + dl, c + dc
        if 0 <= nl < 3 and 0 <= nc < 4 and labirinto[nl][nc] != "#":
            saida.append((nl, nc))
    return saida

print(vizinhos(0, 0))
print(vizinhos(1, 1))
```

A lista de direções `[(-1, 0), (1, 0), (0, -1), (0, 1)]` evita escrever quatro `if` quase iguais. É um idioma que vale decorar. O mesmo vale para o xadrez, o cubo mágico e a balsa do lobo: os vértices são criados na hora, conforme a busca chega neles.

?? Se A é a matriz de adjacência, o que há na linha i, coluna j de A × A?
== O número de caminhos de tamanho exatamente 2 entre i e j. A multiplicação soma, para cada vértice k do meio, 1 se existe i-k e k-j.
== Da mesma forma, A³ conta os de tamanho 3. Na diagonal de A², aparece o grau de cada vértice: ir a um vizinho e voltar.

? Uma rede de ruas tem 1 milhão de cruzamentos e cerca de 4 ruas em cada um. Qual representação usar?
+ Lista de adjacência
- Matriz de adjacência
- Um vetor de 1 milhão de zeros
- Tanto faz, o espaço é igual
= A matriz teria 1 trilhão de casas. A lista guarda cerca de 4 milhões de vizinhos.
? Num grafo não dirigido com 5 arestas, quantos itens há no total em todas as listas de adjacência?
+ 10
- 5
- 25
- 15
= Cada aresta aparece duas vezes, na lista de cada ponta.
? Qual pergunta a matriz responde em O(1)?
+ Existe aresta entre u e v?
- Quais são os vizinhos de u?
- Quantas arestas tem o grafo?
- O grafo é conexo?
= Basta olhar uma casa. As outras exigem percorrer uma linha ou o grafo todo.

# Busca em largura
> Busca, Caminhos
Você perdeu a chave em algum lugar da casa. Procura primeiro nos cômodos ao lado, depois nos seguintes, sempre do mais perto para o mais longe. A **busca em largura** (BFS, de *breadth-first search*) explora um grafo assim, em ondas.

@grafo

## Como funciona

1. Marque o vértice inicial e ponha-o numa **fila**.
2. Tire o primeiro da fila.
3. Para cada vizinho ainda não marcado: marque, anote a distância e ponha no fim da fila.
4. Repita até a fila esvaziar.

A fila garante a ordem: todos a distância 1 saem antes de qualquer um a distância 2.

```passos Ondas a partir de A
A* --- B --- D
 \           |
  C --- E --- F
fila: A          distância: A0
> Só o início está marcado.
---
A --- B* --- D
 \           |
  C* --- E --- F
fila: B C        distância: A0 B1 C1
> Primeira onda: os vizinhos de A.
---
A --- B --- D*
 \           |
  C --- E* --- F
fila: D E        distância: B1 C1 D2 E2
> Segunda onda.
---
A --- B --- D
 \           |
  C --- E --- F*
fila: F          distância: F3
> F foi alcançado por D. Quando E o examina, ele já está marcado.
```

## Menor caminho de graça

Quando a BFS marca um vértice pela primeira vez, chegou pelo **menor número de arestas** possível. Se houvesse caminho mais curto, ele teria aparecido numa onda anterior. Guardando de onde cada um veio, reconstruímos a rota.

```python rodar
grafo = {
    "A": ["B", "C"], "B": ["A", "D"], "C": ["A", "E"],
    "D": ["B", "F"], "E": ["C", "F"], "F": ["D", "E"],
}

def menor_caminho(inicio, fim):
    veio_de = {inicio: None}
    fila = [inicio]
    i = 0
    while i < len(fila):
        u = fila[i]
        i += 1
        if u == fim:
            break
        for v in grafo[u]:
            if v not in veio_de:
                veio_de[v] = u
                fila.append(v)
    if fim not in veio_de:
        return None
    caminho = []
    while fim is not None:
        caminho.append(fim)
        fim = veio_de[fim]
    return caminho[::-1]

print(menor_caminho("A", "F"))
```

O índice `i` faz a lista funcionar como fila sem remover do começo, que seria lento. O dicionário `veio_de` cumpre dois papéis: marca os visitados e guarda o rastro.

## Marque ao entrar na fila

O erro clássico é marcar o vértice só ao **tirar** da fila. Enquanto ele espera, outros vizinhos o colocam de novo, e a fila incha com repetições. Marque no momento em que põe.

## Custo

Cada vértice entra na fila uma vez, e cada aresta é olhada duas. Total: O(V + A), linear no tamanho do grafo.

## Usos

- **Labirintos e jogos:** o menor número de passos até a saída.
- **Redes sociais:** graus de separação, "pessoas que você talvez conheça".
- **Quebra-cabeças:** a menor sequência de movimentos, em que cada vértice é uma situação.
- **Componentes:** a BFS alcança exatamente quem está conectado ao início. Repita a partir de quem sobrou e conte os pedaços.
- **Bipartido:** pinte cada onda com uma cor alternada. Se uma aresta ligar duas cores iguais, o grafo não é bipartido.

Uma limitação importante: ela conta arestas, não quilômetros. Uma rota com 2 trechos de 500 km ganha de uma com 5 de 10 km. Para pesos, é preciso o algoritmo de Dijkstra.

?? Há três incêndios num mapa em grade, e o fogo se espalha uma casa por minuto. Como saber quando cada casa será atingida com **uma** só BFS?
== Comece com os três focos na fila, todos com distância 0. As ondas crescem juntas, e cada casa é marcada pela que chegar primeiro.
== Chama-se BFS com várias origens. É como se houvesse um vértice imaginário ligado aos três.

? Qual estrutura controla a ordem de visita na busca em largura?
+ Fila
- Pilha
- Heap
- Tabela hash
= Quem foi descoberto primeiro é explorado primeiro. Com uma pilha, seria a busca em profundidade.
? A BFS encontra o menor caminho em que situação?
+ Quando todas as arestas têm o mesmo peso
- Sempre, com qualquer peso
- Só em árvores
- Quando os pesos são negativos
= Ela conta arestas. Com pesos diferentes, menos arestas não quer dizer menor distância.
? Por que marcar o vértice ao colocá-lo na fila, e não ao tirá-lo?
+ Para que ele não entre na fila várias vezes
- Para visitar em ordem alfabética
- Porque a fila tem tamanho fixo
- Para encontrar caminhos mais longos
= Entre entrar e sair, outros vizinhos poderiam inseri-lo de novo.

# Busca em profundidade
> Busca
Outra forma de explorar um labirinto: vá em frente enquanto der. Chegou a um beco sem saída, volte até o último cruzamento com caminho não testado. Essa é a **busca em profundidade** (DFS, de *depth-first search*).

## Recursão natural

```python rodar
grafo = {
    "A": ["B", "C"], "B": ["A", "D"], "C": ["A", "E"],
    "D": ["B", "F"], "E": ["C", "F"], "F": ["D", "E"],
}
visitados = []

def dfs(u, nivel=0):
    visitados.append(u)
    print("  " * nivel + "entra em", u)
    for v in grafo[u]:
        if v not in visitados:
            dfs(v, nivel + 1)
    print("  " * nivel + "sai de", u)

dfs("A")
```

O recuo mostra a pilha de chamadas. Compare com a BFS no mesmo grafo: lá, C era visitado logo na primeira onda; aqui, é o último.

Em grafos com milhares de vértices em fila, a recursão pode estourar a pilha. Troque-a por uma pilha sua: a lógica é a mesma da BFS, tirando do fim em vez do começo.

## Entrar e sair: o segredo da DFS

A BFS só tem um momento interessante, a descoberta. A DFS tem dois: quando **entra** no vértice e quando **sai**, já tendo visto tudo o que se alcança a partir dele. Esse segundo momento resolve muitos problemas.

Pinte cada vértice com três cores:

- **Branco:** não visitado.
- **Cinza:** em andamento, está na pilha.
- **Preto:** terminado.

## Achar ciclos

Num grafo dirigido, existe ciclo quando a busca encontra uma aresta para um vértice **cinza**: significa que voltamos a um ancestral que ainda está aberto.

```passos Achando um ciclo
A -> B -> C -> A
A cinza
> Entra em A.
---
A -> B -> C -> A
A cinza, B cinza
> De A para B.
---
A -> B -> C -> A
A cinza, B cinza, C cinza
> De B para C.
---
A -> B -> C -> A
              ^ A está cinza!
> C aponta para A, que ainda está aberto na pilha: há um ciclo.
```

```python rodar
def tem_ciclo(grafo):
    cor = {v: "branco" for v in grafo}
    def visitar(u):
        cor[u] = "cinza"
        for v in grafo[u]:
            if cor[v] == "cinza":
                return True
            if cor[v] == "branco" and visitar(v):
                return True
        cor[u] = "preto"
        return False
    for v in grafo:
        if cor[v] == "branco" and visitar(v):
            return True
    return False

print(tem_ciclo({"A": ["B"], "B": ["C"], "C": ["A"]}))
print(tem_ciclo({"A": ["B", "C"], "B": ["C"], "C": []}))
```

No segundo grafo, C é alcançado duas vezes, mas na segunda já está **preto**, terminado. Não é ciclo. Usar só duas cores daria um alarme falso, e esse é o erro mais comum.

Programas fazem isso o tempo todo: uma planilha que avisa "referência circular", um gerenciador de pacotes que recusa dependências em círculo, um banco de dados que detecta impasse entre transações.

## Pontes e pontos fracos

Uma variação da DFS encontra as **pontes**: arestas cuja remoção separa o grafo em dois. E os vértices com a mesma propriedade, os **pontos de articulação**. Numa rede elétrica ou de computadores, são os lugares onde uma única falha derruba parte do sistema. Tudo isso em O(V + A), com uma só passada.

## BFS ou DFS?

| Preciso de | Use |
|---|---|
| Menor número de passos | BFS |
| Saber se dá para chegar | qualquer uma |
| Achar ciclos, ordenar dependências | DFS |
| Explorar todas as combinações | DFS, com retrocesso |
| Resposta provavelmente perto do início | BFS |
| Economizar memória em grafo muito largo | DFS |

?? Numa grade de 0 e 1, em que 1 é terra e 0 é água, como contar as ilhas?
== Percorra as casas. Ao achar terra não visitada, some uma ilha e dispare uma busca que marque toda a terra ligada a ela. As próximas casas dessa ilha já estarão marcadas.
== Tanto BFS quanto DFS servem. É a mesma ideia do balde de tinta dos editores de imagem.

? O que indica um ciclo na DFS de um grafo dirigido?
+ Uma aresta para um vértice ainda em andamento (cinza)
- Uma aresta para um vértice já terminado (preto)
- Um vértice sem saídas
- Dois vértices com o mesmo grau
= Cinza quer dizer que o vértice é ancestral do atual na pilha. Voltar a ele fecha o ciclo.
? Que estrutura a DFS usa, mesmo quando escrita com recursão?
+ Pilha
- Fila
- Heap
- Matriz
= As chamadas recursivas ficam na pilha de execução.
? Para achar o menor número de movimentos de um quebra-cabeça, qual busca usar?
+ Em largura
- Em profundidade
- Qualquer uma, dá no mesmo
- Nenhuma, é preciso sortear
= A BFS chega a cada situação pelo menor número de passos. A DFS pode achar primeiro um caminho enorme.

# Árvores e florestas
> Árvores
Você conheceu árvores em Estruturas de dados. Na teoria dos grafos, a definição é mais curta: **árvore é um grafo conexo e sem ciclos**. Sem raiz, sem pai, sem filhos. Raiz é uma escolha nossa.

## Seis jeitos de dizer a mesma coisa

Para um grafo com n vértices, estas frases são equivalentes. Provando uma, você ganha todas:

1. É conexo e não tem ciclo.
2. É conexo e tem n - 1 arestas.
3. Não tem ciclo e tem n - 1 arestas.
4. Existe exatamente um caminho entre quaisquer dois vértices.
5. É conexo, mas tirar qualquer aresta o separa.
6. Não tem ciclo, mas acrescentar qualquer aresta cria um.

As duas últimas mostram o caráter da árvore: ela é o mínimo para manter tudo ligado e o máximo que se pode ligar sem redundância. Um grafo sem ciclos com vários pedaços é, claro, uma **floresta**.

```passos Por que n - 1 arestas
o
> Um vértice, nenhuma aresta. n = 1, arestas = 0.
---
o---o
> Cada vértice novo precisa de uma aresta para se ligar.
---
o---o---o
    |
    o
> Quatro vértices, três arestas.
---
o---o---o
 \  |
  \ o
   \|
    ^ aresta a mais
> Uma quarta aresta liga dois que já estavam ligados: forma ciclo.
```

## Conferir se é árvore

A segunda frase dá um teste simples: conte as arestas e faça uma busca.

```python rodar
def e_arvore(n, arestas):
    if len(arestas) != n - 1:
        return False
    viz = [[] for i in range(n)]
    for u, v in arestas:
        viz[u].append(v)
        viz[v].append(u)
    vistos = {0}
    pilha = [0]
    while pilha:
        for v in viz[pilha.pop()]:
            if v not in vistos:
                vistos.add(v)
                pilha.append(v)
    return len(vistos) == n

print(e_arvore(5, [(0, 1), (0, 2), (2, 3), (2, 4)]))
print(e_arvore(5, [(0, 1), (1, 2), (2, 0), (3, 4)]))
```

O segundo tem 4 arestas para 5 vértices, o número certo, mas forma um triângulo e deixa um par isolado. Só contar não basta.

## Árvore geradora

Dado um grafo conexo, uma **árvore geradora** usa todos os vértices e só n - 1 das arestas. É o esqueleto do grafo. As buscas produzem uma: guarde, para cada vértice, a aresta pela qual foi descoberto. A da BFS tem os menores caminhos até a raiz.

Isso é usado em redes: quando há cabos em círculo entre *switches*, mensagens ficariam girando para sempre. O protocolo STP calcula uma árvore geradora e desliga os cabos extras, que ficam de reserva.

## Diâmetro

Qual é a maior distância entre dois vértices de uma árvore? Um truque elegante: faça uma BFS de qualquer vértice e pegue o mais distante, u. Faça outra a partir de u. O mais distante dele, v, está na outra ponta do diâmetro.

```python rodar
viz = {0: [1], 1: [0, 2, 3], 2: [1], 3: [1, 4], 4: [3, 5], 5: [4]}

def mais_longe(inicio):
    dist = {inicio: 0}
    fila = [inicio]
    for u in fila:
        for v in viz[u]:
            if v not in dist:
                dist[v] = dist[u] + 1
                fila.append(v)
    return fila[-1], dist[fila[-1]]

u, _ = mais_longe(3)
v, tamanho = mais_longe(u)
print("diâmetro:", tamanho, "entre", u, "e", v)
```

O último a sair da fila é sempre um dos mais distantes. Duas buscas em vez de uma por vértice.

?? Quantas arestas tem uma floresta com 20 vértices e 4 árvores?
== 16. Cada árvore tem uma aresta a menos que seus vértices. Somando as quatro: 20 - 4.
== Em geral, uma floresta com n vértices e k árvores tem n - k arestas. Dá para descobrir o número de pedaços só contando.

? Um grafo tem 10 vértices, 9 arestas e nenhum ciclo. O que se pode afirmar?
+ É uma árvore
- É desconexo
- Tem dois componentes
- Nada, falta informação
= Sem ciclo e com n - 1 arestas, ele é obrigatoriamente conexo.
? O que acontece ao remover uma aresta de uma árvore?
+ Ela se divide em duas árvores
- Continua conexa
- Forma um ciclo
- Perde um vértice
= Entre dois vértices só há um caminho. Sem uma aresta dele, a ligação some.
? Quantos caminhos simples existem entre dois vértices diferentes de uma árvore?
+ Exatamente um
- Pelo menos dois
- Nenhum ou um
- Depende do grau
= Dois caminhos diferentes formariam um ciclo, e nenhum caminho quebraria a conexão.

# Caminhos com pesos: Dijkstra
> Caminhos
Ruas têm comprimentos diferentes. O caminho com menos trechos pode ser o mais longo. Em 1956, Edsger Dijkstra pensou, em vinte minutos numa mesa de café em Amsterdã, no algoritmo que hoje está dentro de todo aplicativo de mapa.

## A ideia

Imagine água saindo do ponto inicial, por canos de comprimentos diferentes, na mesma velocidade. Ela chega primeiro ao ponto mais próximo, depois ao segundo mais próximo. O algoritmo simula isso.

1. Distância do início: 0. De todos os outros: infinito.
2. Escolha, entre os não fechados, o de **menor distância**. Feche-o: essa distância é definitiva.
3. Para cada vizinho, veja se passar por aqui é mais curto. Se for, atualize. Isso se chama **relaxar** a aresta.
4. Repita.

```passos Dijkstra a partir de A
A--4--B--5--D        A:0  B:∞  C:∞  D:∞
 \    |    /
  1   2   8
   \  |  /
     C
> Só A é conhecido.
---
A--4--B--5--D        A:0* B:4  C:1  D:∞
 \    |    /
  1   2   8
   \  |  /
     C
> Fecha A. B fica a 4, C fica a 1.
---
A--4--B--5--D        A:0* B:3  C:1* D:9
 \    |    /
  1   2   8
   \  |  /
     C
> Fecha C, o menor. Por C, B cai para 1 + 2 = 3. D fica a 9.
---
A--4--B--5--D        A:0* B:3* C:1* D:8
 \    |    /
  1   2   8
   \  |  /
     C
> Fecha B. Por B, D cai para 3 + 5 = 8.
---
rota: A -> C -> B -> D, total 8
> Três trechos curtos venceram dois mais longos.
```

## Com fila de prioridade

"Escolher o menor" muitas vezes é trabalho para um heap.

```python rodar
import heapq

grafo = {
    "A": [("B", 4), ("C", 1)],
    "B": [("A", 4), ("C", 2), ("D", 5)],
    "C": [("A", 1), ("B", 2), ("D", 8)],
    "D": [("B", 5), ("C", 8)],
}

def dijkstra(inicio):
    dist = {v: 10 ** 9 for v in grafo}
    veio_de = {}
    dist[inicio] = 0
    heap = [(0, inicio)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        for v, peso in grafo[u]:
            if d + peso < dist[v]:
                dist[v] = d + peso
                veio_de[v] = u
                heapq.heappush(heap, (dist[v], v))
    return dist, veio_de

dist, veio_de = dijkstra("A")
for v in sorted(dist):
    print(v, dist[v])
rota = ["D"]
while rota[-1] != "A":
    rota.append(veio_de[rota[-1]])
print(rota[::-1])
```

Um vértice pode entrar no heap mais de uma vez, com distâncias diferentes. A linha `if d > dist[u]: continue` ignora as versões velhas. Custo: O((V + A) log V).

## Por que não aceita peso negativo

O algoritmo é guloso: ao fechar um vértice, jura que ninguém chegará por caminho menor. Isso só vale se andar mais **nunca diminui** a distância. Uma aresta negativa quebra a promessa.

Para pesos negativos (custos e ganhos, câmbio de moedas) existe o **Bellman-Ford**: relaxe todas as arestas, V - 1 vezes. É mais lento, O(V × A), e tem um bônus: se numa rodada extra algo ainda melhorar, há um **ciclo negativo**, em que o custo cai para sempre a cada volta.

## Todos com todos

Se você precisa da distância entre **todos** os pares, o **Floyd-Warshall** faz com três laços e uma matriz, em O(V³). A pergunta de cada passo: ir de i a j passando por k melhora?

$ d[i][j] = menor entre d[i][j] e d[i][k] + d[k][j]

## A*: Dijkstra com senso de direção

De Aracaju a Salvador, Dijkstra explora também o caminho para Maceió, no sentido oposto. O **A*** soma à distância percorrida uma **estimativa** do que falta, como a linha reta até o destino. Se a estimativa nunca exagera, o resultado continua ótimo, com muito menos trabalho. Jogos e robôs usam A* para se deslocar.

?? Um aplicativo quer a rota mais **confiável**: cada trecho tem uma probabilidade de estar livre, e a da rota é o produto delas. Dá para usar Dijkstra?
== Sim, com um truque: troque cada probabilidade p por -log p. Como o log transforma produto em soma, o maior produto vira a menor soma, e todos os pesos ficam positivos.
== Modelar bem o peso vale mais que inventar um algoritmo novo.

? Em que ordem Dijkstra fecha os vértices?
+ Da menor para a maior distância até o início
- Na ordem em que foram descobertos
- Em ordem alfabética
- Do maior para o menor grau
= É como a água se espalhando: o mais próximo é alcançado primeiro.
? Um grafo tem algumas arestas com peso negativo, mas nenhum ciclo negativo. Qual algoritmo usar?
+ Bellman-Ford
- Dijkstra
- Busca em largura
- Kruskal
= Dijkstra fecha vértices cedo demais nesse caso. Bellman-Ford relaxa tudo repetidas vezes e acerta.
? O que o A* acrescenta ao Dijkstra?
+ Uma estimativa da distância que falta até o destino
- Suporte a pesos negativos
- Um segundo ponto de partida, para buscar dos dois lados
- Uma ordenação das arestas
= Ela puxa a busca na direção certa. Se nunca superestima, o caminho continua sendo o menor.

# Árvore geradora mínima
> Árvore geradora
Você precisa ligar todas as salas de um campus com cabo de rede. Qualquer sala deve alcançar qualquer outra, mesmo passando por terceiras, e o total de cabo deve ser o menor possível. A solução é uma **árvore geradora mínima**.

Por que uma árvore? Se houvesse um ciclo, daria para tirar o cabo mais caro dele e todos continuariam ligados.

## Kruskal: do mais barato ao mais caro

Ordene as arestas pelo custo. Percorra: se a aresta liga dois pedaços **diferentes**, aceite; se liga dois pontos já conectados, descarte, pois faria um ciclo.

```passos Kruskal
arestas em ordem: AC1  BC2  AB4  BD5  CD8
grupos: {A} {B} {C} {D}
> Cada vértice começa sozinho.
---
AC1 aceita
grupos: {A C} {B} {D}
> A e C estavam separados.
---
BC2 aceita
grupos: {A B C} {D}
> B se junta ao grupo.
---
AB4 descartada
grupos: {A B C} {D}
> A e B já estão no mesmo grupo: faria um ciclo.
---
BD5 aceita
grupos: {A B C D}   total: 1 + 2 + 5 = 8
> Todos ligados com 3 arestas. As demais nem precisam ser olhadas.
```

## Union-Find: quem está com quem?

Falta responder rápido: estes dois já estão no mesmo grupo? A estrutura **union-find** faz isso com um único vetor. Cada grupo tem um representante; cada membro aponta para alguém mais perto dele.

```python rodar
def kruskal(vertices, arestas):
    chefe = {v: v for v in vertices}

    def achar(v):
        while chefe[v] != v:
            chefe[v] = chefe[chefe[v]]
            v = chefe[v]
        return v

    total = 0
    usadas = []
    for custo, u, v in sorted(arestas):
        a, b = achar(u), achar(v)
        if a != b:
            chefe[a] = b
            total += custo
            usadas.append(u + v)
    return usadas, total

arestas = [(4, "A", "B"), (1, "A", "C"), (2, "B", "C"), (5, "B", "D"), (8, "C", "D")]
print(kruskal("ABCD", arestas))
```

A linha `chefe[v] = chefe[chefe[v]]` encurta o caminho enquanto anda. Com esse cuidado, e pendurando sempre o grupo menor no maior, cada consulta é praticamente O(1). O custo do Kruskal passa a ser o de ordenar: O(A log A).

## Prim: crescer a partir de um ponto

Outra estratégia: comece com um vértice e, a cada passo, acrescente a aresta **mais barata que sai do grupo**. É quase idêntico ao Dijkstra. A diferença está na chave do heap:

| Algoritmo | Escolhe o vértice com menor |
|---|---|
| Dijkstra | distância total até o **início** |
| Prim | distância até a **árvore já formada** |

Kruskal vai bem em grafos esparsos; Prim, em densos.

## Por que o guloso acerta

Separe os vértices em dois grupos quaisquer. A aresta mais barata que cruza essa fronteira pertence a alguma árvore mínima. Prova por troca: suponha uma árvore mínima sem ela. Acrescente-a e surge um ciclo, que cruza a fronteira de novo por outra aresta, de custo igual ou maior. Troque uma pela outra: continua sendo árvore, e não ficou mais cara. Kruskal e Prim só escolhem arestas assim.

## Usos

- Redes de cabos, tubulações, estradas.
- **Agrupar dados:** pare o Kruskal quando restarem k grupos. Os que sobraram são os k conjuntos mais separados entre si.
- Gerar labirintos: sorteie os custos e rode o Kruskal. Como é uma árvore, há um único caminho entre dois pontos.

Um alerta: a árvore mínima dá o menor custo **total**. O caminho entre dois pontos dentro dela pode ser bem maior que o melhor caminho do grafo original. E, sendo árvore, qualquer cabo rompido isola alguém; redes reais acrescentam arestas de reserva.

?? Se todos os custos forem diferentes, pode haver duas árvores geradoras mínimas?
== Não. Suponha duas, e olhe a aresta mais barata que está só em uma. Colocada na outra, forma um ciclo com alguma aresta mais cara que ela, que poderia ser trocada, baixando o total. Contradição.
== Com custos repetidos pode haver várias árvores, mas todas têm o mesmo total.

? Quando o algoritmo de Kruskal descarta uma aresta?
+ Quando as duas pontas já estão no mesmo grupo
- Quando ela é a mais barata
- Quando ela tem custo par
- Quando uma ponta tem grau 1
= Aceitá-la formaria um ciclo, um cabo sem necessidade.
? Para que serve o union-find no Kruskal?
+ Saber rapidamente se dois vértices já estão ligados
- Ordenar as arestas
- Calcular a menor distância entre dois vértices
- Desenhar o grafo
= Cada grupo tem um representante. Se for o mesmo, os dois já estão conectados.
? Qual é a diferença entre a árvore de Prim e a de caminhos de Dijkstra?
+ Prim minimiza o custo total; Dijkstra, a distância de cada vértice ao início
- São sempre iguais
- Prim não usa pesos
- Prim só aceita grafos dirigidos; Dijkstra, só os que não têm direção nenhuma
= Prim compara a distância até a árvore já formada. Dijkstra compara a distância acumulada desde a origem.

# Ordenação topológica
> Ordenação topológica
Para se vestir, a meia vem antes do sapato, mas tanto faz calçar a meia antes ou depois da camisa. Quando há tarefas com dependências, queremos uma ordem que respeite todas. É a **ordenação topológica**.

## Só existe sem ciclos

O grafo é dirigido: uma aresta de X para Y diz "X antes de Y". Se houver ciclo, ninguém pode ser o primeiro, e não existe solução. Um grafo dirigido sem ciclos tem até apelido, **DAG** (*directed acyclic graph*), e aparece em toda parte: planilhas, histórico do Git, pré-requisitos, compilação de programas, etapas de tratamento de dados.

## Algoritmo de Kahn

Pense como uma pessoa organizada: quem não depende de nada pode ser feito já.

1. Conte, para cada tarefa, quantas ela espera (o **grau de entrada**).
2. Ponha na fila as que esperam zero.
3. Tire uma, faça, e desconte 1 de quem dependia dela. Quem chegar a zero entra na fila.

```passos Montando um robô
base -> motor -> rodas -> teste
base -> placa -> teste
esperam: base0 motor1 placa1 rodas1 teste2
> Só a base não espera nada.
---
feito: base
esperam: motor0 placa0 rodas1 teste2
> Motor e placa foram liberados.
---
feito: base motor placa
esperam: rodas0 teste1
> O teste ainda espera as rodas.
---
feito: base motor placa rodas
esperam: teste0
> Agora sim.
---
feito: base motor placa rodas teste
> Uma ordem válida. Trocar motor e placa daria outra, também correta.
```

```python rodar
depois = {
    "base": ["motor", "placa"],
    "motor": ["rodas"],
    "placa": ["teste"],
    "rodas": ["teste"],
    "teste": [],
}

def ordem(depois):
    espera = {t: 0 for t in depois}
    for t in depois:
        for d in depois[t]:
            espera[d] += 1
    fila = sorted([t for t in depois if espera[t] == 0])
    feito = []
    while fila:
        t = fila.pop(0)
        feito.append(t)
        for d in depois[t]:
            espera[d] -= 1
            if espera[d] == 0:
                fila.append(d)
    return feito if len(feito) == len(depois) else "há um ciclo"

print(ordem(depois))
print(ordem({"ovo": ["galinha"], "galinha": ["ovo"]}))
```

Um bônus: se a fila esvazia antes de fazer tudo, sobrou um ciclo. O algoritmo detecta a impossibilidade sozinho.

## Com DFS

Há um jeito ainda mais curto: rode uma busca em profundidade e anote cada vértice ao **sair** dele. A lista ao contrário é uma ordem válida. Faz sentido: só se sai de um vértice depois de terminar tudo o que depende dele, então ele deve vir antes de todos esses.

## Caminho crítico

Se cada tarefa tem uma duração e várias podem ser feitas ao mesmo tempo, qual é o prazo mínimo do projeto? É o caminho **mais longo** do DAG. Seguindo a ordem topológica, cada tarefa começa quando termina a última de que depende.

```python rodar
dura = {"base": 2, "motor": 3, "placa": 6, "rodas": 1, "teste": 2}
antes = {"base": [], "motor": ["base"], "placa": ["base"], "rodas": ["motor"], "teste": ["rodas", "placa"]}
fim = {}
for t in ["base", "motor", "placa", "rodas", "teste"]:
    inicio = max([fim[a] for a in antes[t]] + [0])
    fim[t] = inicio + dura[t]
    print(t, "de", inicio, "a", fim[t])
```

O projeto leva 10 dias, embora as durações somem 14. O caminho crítico é base, placa, teste. Atrasar o motor em um dia não muda nada; atrasar a placa em um dia atrasa tudo. É a base da gestão de projetos.

Note a curiosidade: achar o caminho mais longo num grafo **qualquer** é NP-difícil. Sem ciclos, sai em tempo linear.

?? Como descobrir se existe **uma única** ordem possível?
== No algoritmo de Kahn, olhe a fila: se em algum momento houver duas tarefas liberadas, você pode escolher qual vem antes, e há mais de uma ordem.
== Se a fila tiver sempre exatamente uma, a ordem é única. Isso equivale a existir uma aresta entre cada par de tarefas consecutivas.

? Em qual situação não existe ordenação topológica?
+ Quando o grafo dirigido tem um ciclo
- Quando há duas tarefas sem dependências
- Quando o grafo é desconexo
- Quando uma tarefa depende de três outras
= Num ciclo, cada uma espera a outra, e nenhuma pode ser a primeira.
? No algoritmo de Kahn, quais tarefas entram na fila?
+ As que não esperam mais nenhuma outra
- As de maior duração
- As que têm mais dependentes
- Todas, em ordem alfabética
= Grau de entrada zero quer dizer que tudo de que ela depende já foi feito.
? O que é o caminho crítico de um projeto?
+ A sequência mais longa de dependências, que define o prazo mínimo
- A tarefa mais difícil
- A sequência com menos tarefas, que pode atrasar sem problema
- A soma de todas as durações
= Um atraso em qualquer tarefa dele atrasa o projeto inteiro.

# Euler, Hamilton e o caixeiro
> Euler e Hamilton
Dois problemas que parecem gêmeos. Um se resolve olhando os graus; o outro está entre os mais difíceis que existem.

## Euler: passar por todas as arestas

Desenhar uma figura sem tirar o lápis do papel nem repetir linha é achar um **caminho de Euler**. Voltando a Königsberg: cada vez que você entra num pedaço de terra por uma ponte, precisa sair por outra. As pontes se gastam em pares. Logo, todo vértice pelo qual só se **passa** tem grau par.

- **Circuito de Euler** (volta ao início): grafo conexo, com **todos** os graus pares.
- **Caminho de Euler** (início e fim diferentes): conexo, com **exatamente dois** vértices de grau ímpar. Um é o começo, o outro é o fim.

```python rodar
def euler(arestas):
    grau = {}
    for u, v in arestas:
        grau[u] = grau.get(u, 0) + 1
        grau[v] = grau.get(v, 0) + 1
    impares = sorted([v for v in grau if grau[v] % 2 == 1])
    if len(impares) == 0:
        return "circuito: pode começar em qualquer lugar"
    if len(impares) == 2:
        return "caminho: comece em %s e termine em %s" % (impares[0], impares[1])
    return "impossível: %d vértices de grau ímpar" % len(impares)

pontes = ["AB", "AB", "AC", "AC", "AD", "BD", "CD"]
print("Königsberg:", euler(pontes))
casinha = ["AB", "AC", "AD", "BC", "BD", "CD", "CE", "DE"]
print("casinha:", euler(casinha))
```

A função supõe que o grafo seja conexo. As sete pontes dão quatro vértices ímpares: impossível. A casinha com um X no meio, brincadeira de escola, tem dois: comece por um dos cantos de baixo.

Uso real: caminhões de lixo, limpeza de ruas e leitura de medidores precisam passar por todas as **ruas**. Quando os graus não ajudam, repetem-se algumas; escolher quais, com o menor custo, é o **problema do carteiro chinês**, e tem solução polinomial.

## Hamilton: passar por todos os vértices

Mudou uma palavra: visitar cada **vértice** exatamente uma vez. Isso é um **ciclo de Hamilton**. E não se conhece nenhuma regra simples como a dos graus. Decidir se existe é NP-completo.

```texto
Euler:     toda aresta uma vez      -> olhe os graus, O(V + A)
Hamilton:  todo vértice uma vez     -> ninguém conhece método rápido
```

Há condições que **garantem** a existência. Teorema de Dirac: se, num grafo com n ≥ 3 vértices, cada um tem grau de pelo menos n/2, há um ciclo de Hamilton. Mas a falta dela não prova nada.

## O caixeiro-viajante

Com distâncias, a pergunta vira: qual é a volta **mais curta** que passa por todas as cidades? Com 20 cidades, são 19!/2 voltas, mais de 60 quatrilhões.

A programação dinâmica de Held-Karp reduz para O(n² 2ⁿ), viável até uns 25 pontos. Para mais, usam-se heurísticas.

```python rodar
import math
cidades = [(0, 0), (5, 1), (1, 4), (6, 5), (3, 2), (0, 6), (7, 2)]

def d(a, b):
    return math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2)

def comprimento(rota):
    return sum(d(cidades[rota[i]], cidades[rota[(i + 1) % len(rota)]]) for i in range(len(rota)))

rota = [0]
falta = list(range(1, len(cidades)))
while falta:
    perto = min(falta, key=lambda c: d(cidades[rota[-1]], cidades[c]))
    rota.append(perto)
    falta.remove(perto)
print("vizinho mais próximo:", rota, round(comprimento(rota), 2))

melhorou = True
while melhorou:
    melhorou = False
    for i in range(1, len(rota) - 1):
        for j in range(i + 1, len(rota)):
            nova = rota[:i] + rota[i:j + 1][::-1] + rota[j + 1:]
            if comprimento(nova) < comprimento(rota) - 0.000001:
                rota = nova
                melhorou = True
print("depois do 2-opt:      ", rota, round(comprimento(rota), 2))
```

Primeiro, o guloso: vá sempre à cidade mais próxima. Depois, o **2-opt**: inverta trechos da rota enquanto isso a encurtar. No desenho, equivale a desfazer cruzamentos. Não garante o ótimo, mas costuma ficar perto.

O problema não é só de viagens: serve para furar placas de circuito, mover braços robóticos e separar pedidos num depósito.

?? Num museu, cada sala tem portas para outras. O vigia quer trancar todas as **portas**, passando por cada uma uma vez. A faxineira quer limpar todas as **salas**, entrando em cada uma uma vez. Quem tem o problema fácil?
== O vigia: portas são arestas, então basta conferir os graus. É Euler.
== A faxineira procura um caminho de Hamilton. Com poucas salas dá para testar; com cem, não há método rápido conhecido.

? Um grafo conexo tem todos os vértices com grau par. O que ele tem com certeza?
+ Um circuito de Euler
- Um ciclo de Hamilton
- Uma árvore geradora única
- Nenhum ciclo
= Entradas e saídas se casam em todos os vértices, então dá para percorrer cada aresta uma vez e voltar ao início.
? Uma empresa de entregas visita cada cliente uma vez e volta ao depósito, com a menor distância. Que problema é esse?
+ Caixeiro-viajante
- Circuito de Euler
- Árvore geradora mínima
- Ordenação topológica
= É visitar todos os vértices com custo mínimo. Na prática, resolve-se com heurísticas.
? Quantos vértices de grau ímpar permitem desenhar uma figura conexa sem levantar o lápis, terminando longe do começo?
+ Exatamente 2
- Exatamente 1
- 3 ou mais
- 4
= Um é o começo e o outro é o fim. Um só é impossível: o número de vértices ímpares é sempre par.

# Cores, pares e fluxos
> Coloração, Árvore geradora
Para fechar, três problemas que ligam grafos ao dia a dia: marcar provas sem conflito, distribuir tarefas e descobrir o gargalo de uma rede.

## Coloração

Pinte os vértices de modo que vizinhos nunca tenham a mesma cor, usando o mínimo de cores. Esse mínimo é o **número cromático**.

Parece passatempo, mas veja: vértices são provas, arestas ligam provas com alunos em comum, e cores são horários. Colorir com 4 cores é marcar tudo em 4 horários sem conflito. O mesmo vale para frequências de rádio entre antenas próximas e para os registradores do processador, escolhidos pelo compilador.

```python rodar
conflitos = {
    "Cálculo": ["Física", "Redes", "Banco"],
    "Física": ["Cálculo", "Redes"],
    "Redes": ["Cálculo", "Física", "IA"],
    "Banco": ["Cálculo", "IA"],
    "IA": ["Redes", "Banco"],
}
horario = {}
for prova in sorted(conflitos, key=lambda p: -len(conflitos[p])):
    usados = [horario[v] for v in conflitos[prova] if v in horario]
    h = 1
    while h in usados:
        h += 1
    horario[prova] = h
for h in range(1, max(horario.values()) + 1):
    print("horário", h, sorted([p for p in horario if horario[p] == h]))
```

É um guloso: pega primeiro as provas com mais conflitos e dá a cada uma o primeiro horário livre. Não garante o mínimo (achar o mínimo é NP-difícil), mas aqui 3 é ótimo, porque Cálculo, Física e Redes formam um triângulo, e um triângulo exige 3 cores.

**Fatos úteis:** um grafo tem 2 cores exatamente quando é bipartido, ou seja, sem ciclos ímpares. E todo mapa plano pode ser pintado com 4 cores: o **teorema das quatro cores**, de 1976, foi o primeiro grande teorema provado com ajuda de computador.

## Emparelhamento

De um lado, pessoas; do outro, tarefas; arestas dizem quem sabe fazer o quê. Queremos o maior número de duplas, cada pessoa com uma tarefa. É um **emparelhamento** num grafo bipartido.

```passos Melhorar trocando
Ana  - motor      Ana sabe: motor, código
Bia  - ?          Bia sabe: motor
> Ana pegou o motor. Bia só sabe motor e ficou sem nada.
---
Bia -> motor -> Ana -> código
> Procure um caminho alternado: Bia quer motor, que está com Ana, que poderia fazer código, que está livre.
---
Ana  - código
Bia  - motor
> Troque tudo ao longo do caminho: uma dupla a mais.
```

Enquanto existir um **caminho de aumento** como esse, dá para melhorar. Quando não existir, está no máximo. Diferente do guloso, este método reconsidera escolhas.

## Fluxo máximo

Uma rede de canos com capacidades: quanto de água passa, no máximo, da fonte ao destino? O método de Ford-Fulkerson segue a mesma ideia: enquanto houver um caminho com folga, empurre mais por ele.

E um resultado lindo, o teorema do **fluxo máximo e corte mínimo**: o maior fluxo é igual à capacidade do menor conjunto de canos que, cortado, separa a fonte do destino. Em outras palavras, o gargalo manda.

```texto
        10        4
 fonte ----> A ------> destino
   |                     ^
   | 5          9        |
   +-----> B ------------+

fluxo máximo = 4 + 5 = 9
corte mínimo: A->destino (4) e fonte->B (5)
```

Aumentar o cano de 10 não adianta nada. Trânsito, linhas de produção, redes de dados e até a eliminação de times num campeonato se resolvem com fluxo.

## O mapa da matéria

| Pergunta | Algoritmo |
|---|---|
| Menor número de passos | BFS |
| Há ciclo? Em que ordem fazer? | DFS, Kahn |
| Menor distância com pesos | Dijkstra |
| Pesos negativos | Bellman-Ford |
| Ligar todos gastando pouco | Kruskal, Prim |
| Passar por todas as ruas | Euler |
| Visitar todos os clientes | heurísticas do caixeiro |
| Separar sem conflito | coloração |
| Distribuir tarefas, achar gargalos | emparelhamento, fluxo |

?? Um time só tem chance de ser campeão se existir alguma combinação de resultados favorável. Como isso vira fluxo?
== Suponha que o seu time vença tudo. A fonte manda uma unidade por partida restante entre os outros; cada partida entrega o ponto a um dos dois times; e cada time só aguenta receber até o limite que não ultrapasse o seu.
== Se o fluxo consegue passar todas as partidas, há esperança. Se algo transborda, seu time está eliminado, mesmo que a tabela ainda não mostre.

? Provas com alunos em comum estão ligadas por arestas. O que representa cada cor na coloração?
+ Um horário
- Um aluno da escola
- Uma sala
- Uma nota
= Vizinhos têm cores diferentes, então provas em conflito ficam em horários diferentes.
? Quantas cores são necessárias para um grafo completo com 5 vértices?
+ 5
- 2
- 4
- 10
= Todos são vizinhos de todos, então nenhuma cor pode se repetir.
? O que diz o teorema do fluxo máximo e corte mínimo?
+ O maior fluxo é igual à capacidade do menor corte entre fonte e destino
- O maior fluxo é igual à soma das capacidades de todas as arestas do grafo
- O corte mínimo tem sempre uma aresta
- O fluxo máximo é a capacidade do maior cano
= O gargalo define o limite. Só vale a pena ampliar os canos que estão nele.

# Caminhos com pesos negativos: Bellman-Ford @11
Dijkstra é rápido e tem uma fraqueza: supõe que andar nunca **diminui** o custo. E se uma rota devolver dinheiro? E se a aresta for uma recarga de bateria na descida? Precisamos de outro método, mais paciente.

## Relaxar todo mundo, várias vezes

**Relaxar** a aresta de u para v é perguntar: passando por u, fica mais barato? Bellman e Ford perceberam que, se repetirmos isso para **todas** as arestas, n − 1 vezes, tudo estará certo. O motivo: o menor caminho tem no máximo n − 1 arestas, e cada rodada acerta ao menos mais uma.

```python rodar
arestas = [("A", "B", 4), ("A", "C", 5), ("C", "B", -3), ("B", "D", 2), ("C", "D", 4)]
nos = ["A", "B", "C", "D"]
def bellman_ford(origem, arestas):
    d = {n: float("inf") for n in nos}
    d[origem] = 0
    for rodada in range(1, len(nos)):
        mudou = False
        for u, v, p in arestas:
            if d[u] + p < d[v]: d[v] = d[u] + p; mudou = True
        print("  rodada", rodada, [(n, d[n]) for n in nos])
        if not mudou: break
    if any(d[u] + p < d[v] for u, v, p in arestas): return "há um ciclo negativo!"
    return d
bellman_ford("A", arestas)
print(bellman_ford("A", arestas + [("D", "C", -1)]))
```

Dijkstra teria fechado B com 4 e nunca voltaria atrás. O certo é **2**, pelo caminho A, C, B.

O custo é O(n × m), bem mais lento que Dijkstra. Use só quando precisa.

## Ciclo negativo

Se depois de n − 1 rodadas ainda dá para melhorar, existe um laço em que cada volta **ganha**. Não há menor caminho: sempre se pode dar mais uma volta.

Isso tem uso. Em câmbio, um ciclo que multiplica o dinheiro chama-se **arbitragem**. Trocando a taxa por −log(taxa), multiplicar vira somar, e o lucro vira ciclo negativo:

```python rodar
import math
taxa = {("BRL", "USD"): 0.20, ("USD", "EUR"): 0.90, ("EUR", "BRL"): 5.70, ("USD", "BRL"): 4.95, ("EUR", "USD"): 1.10, ("BRL", "EUR"): 0.17}
moedas = ["BRL", "USD", "EUR"]
d, de = {m: 0 for m in moedas}, {}
for _ in moedas:
    for (u, v), t in taxa.items():
        if d[u] - math.log(t) < d[v] - 1e-12: d[v] = d[u] - math.log(t); de[v] = u; ultimo = v
x = ultimo
for _ in moedas: x = de[x]
ciclo = [x]
while de[ciclo[-1]] != x: ciclo.append(de[ciclo[-1]])
ciclo = [x] + ciclo[::-1]
valor = 100
for a, b in zip(ciclo, ciclo[1:]): valor *= taxa[(a, b)]
print(" -> ".join(ciclo), ": 100 viram %.2f" % valor)
```

No mundo real, taxas e a velocidade dos grandes bancos comem essa diferença em milissegundos.

## Todos para todos

**Floyd-Warshall** acha a distância entre **todos** os pares com três laços e uma ideia: permitir passar por mais um nó de cada vez.

```ordenar python Floyd-Warshall
def floyd(d, n):
    for k in range(n):
        for i in range(n):
            for j in range(n):
                if d[i][k] + d[k][j] < d[i][j]:
                    d[i][j] = d[i][k] + d[k][j]
    return d
```

O `k` precisa ser o laço de **fora**: é "quem já pode ser usado como parada". Trocar a ordem é o erro mais comum.

```classificar Que algoritmo usar?
Busca em largura: menos trocas de ônibus; menor número de cliques entre duas páginas
Dijkstra: menor tempo em ruas; menor custo com pesos positivos, de um ponto a todos
Bellman-Ford: arestas que devolvem energia; descobrir ciclos negativos
Floyd-Warshall: tabela completa de distâncias entre 200 cidades
```

## Na internet

Uma família de protocolos de roteamento, os de **vetor de distância**, como o RIP, é um Bellman-Ford distribuído: cada roteador conta aos vizinhos o que sabe, e a informação se espalha. Quando um enlace cai, a má notícia corre devagar, com dois vizinhos se enganando mutuamente. É o famoso "contar até o infinito".

?? Somar uma constante a todas as arestas, até ficarem positivas, e usar Dijkstra: funciona?
== Não. Caminhos com **mais** arestas recebem a constante mais vezes e ficam injustamente caros.
== O jeito certo (algoritmo de Johnson) ajusta cada aresta com um valor por **vértice**, que se cancela ao longo do caminho.

? O Dijkstra pode errar quando
+ há arestas de peso negativo
- o grafo é grande
- há ciclos
- os pesos são iguais
= Ele fecha um vértice sem imaginar que pode baratear depois.
? Se na n-ésima rodada do Bellman-Ford ainda há melhora,
+ existe um ciclo de custo negativo
- o algoritmo está mal escrito
- o grafo é desconexo
- basta continuar por mais uma rodada
= Caminhos simples têm no máximo n − 1 arestas.
? O Floyd-Warshall calcula
+ as distâncias entre todos os pares
- só a distância entre dois vértices
- a árvore geradora mínima
- uma ordem topológica
= Com três laços, custo O(n³).

# Quanto passa por aqui: fluxo máximo @12
Uma cidade precisa saber quanta água chega do reservatório ao bairro. Cada cano tem a sua capacidade, e há muitos caminhos. A resposta não é o maior cano, nem o menor. É algo mais bonito.

## O problema

Uma **origem** s, um **destino** t, arestas com capacidade. Em cada ponto do meio, entra tanto quanto sai. Qual é o máximo que se consegue levar?

## Caminhos que aumentam

**Ford-Fulkerson:** ache um caminho com sobra, mande por ele o que couber (o gargalo), repita. O detalhe genial é a **aresta de volta**: ao mandar 3 de u para v, cria-se a possibilidade de **devolver** 3. Ela permite corrigir uma escolha ruim.

```python rodar
cap = {"s": {"a": 10, "b": 8}, "a": {"b": 5, "c": 7}, "b": {"d": 10}, "c": {"t": 8}, "d": {"c": 3, "t": 6}, "t": {}}
resta = {u: dict(v) for u, v in cap.items()}
for u in cap:
    for v in cap[u]: resta[v].setdefault(u, 0)
total = 0
while True:
    pai, fila = {"s": None}, ["s"]                 # busca em largura (Edmonds-Karp)
    for u in fila:
        for v in sorted(resta[u]):
            if resta[u][v] > 0 and v not in pai: pai[v] = u; fila.append(v)
    if "t" not in pai: break
    caminho, v = ["t"], "t"
    while pai[v]: v = pai[v]; caminho.append(v)
    caminho = caminho[::-1]
    passa = min(resta[a][b] for a, b in zip(caminho, caminho[1:]))
    for a, b in zip(caminho, caminho[1:]): resta[a][b] -= passa; resta[b][a] += passa
    total += passa
    print("->".join(caminho), "leva", passa, "| total", total)
print("lado da origem:", sorted(pai), "| corte:", [(u, v, cap[u][v]) for u in pai for v in sorted(cap[u]) if v not in pai])
```

## Corte mínimo

Quando não há mais caminho, olhe quem ainda é alcançável a partir da origem. As arestas que saem desse grupo formam um **corte**: tirá-las separa s de t. A soma delas é **igual** ao fluxo.

> O fluxo máximo é igual ao corte mínimo.

É um dos teoremas mais bonitos da área. Diz onde está o gargalo **do sistema**: aumentar qualquer cano fora do corte não adianta nada.

## Problemas disfarçados

A força do assunto está em coisas que não parecem água:

```ligar O problema e o que vira capacidade 1
alunos e projetos = cada aluno em um projeto
rotas que não se cruzam = cada rua usada uma vez
separar o objeto do fundo em uma foto = corte entre pixels parecidos
time que ainda pode ser campeão = jogos que faltam repartir
```

O primeiro é o **emparelhamento**: origem ligada a cada aluno, aluno ligado aos projetos que aceita, projeto ligado ao destino, tudo com capacidade 1.

```python rodar
aceita = {"Ana": ["braço", "drone"], "Beto": ["braço"], "Caio": ["drone", "sumô"], "Davi": ["sumô"]}
dono = {}
def encaixar(aluno, vistos):
    for p in aceita[aluno]:
        if p in vistos: continue
        vistos.add(p)
        if p not in dono or encaixar(dono[p], vistos):       # quem está lá consegue mudar?
            dono[p] = aluno
            return True
    return False
for aluno in ["Ana", "Beto", "Caio", "Davi"]:
    print(aluno, "entrou" if encaixar(aluno, set()) else "ficou sem projeto", sorted(dono.items()))
```

Veja a Ana sendo **remanejada** para Beto caber. É a aresta de volta em ação. E o Davi sobra, porque quatro alunos disputam três projetos: nenhuma arrumação resolveria.

```ordenar texto O roteiro do fluxo máximo
Começar com fluxo zero
Procurar um caminho com sobra da origem ao destino
Achar o gargalo desse caminho
Somar o gargalo nas idas e abrir a mesma quantia nas voltas
Repetir até não haver caminho
O que ainda se alcança define o corte mínimo
```

```classificar É fluxo ou outra coisa?
Fluxo: quantos carros por hora saem do estádio; distribuir plantões com limite por pessoa; quantas ruas fechar para isolar um bairro
Outra técnica: a rota mais curta até a escola; ligar as salas com o menor comprimento de cabo; a ordem das disciplinas
```

?? A prefeitura dobrou a capacidade da avenida principal, e o trânsito na saída não melhorou. O que o teorema sugere?
== A avenida não faz parte do corte mínimo. O limite está em outro lugar, talvez em três ruazinhas perto do destino.
== Calcule o corte antes de gastar.

? O fluxo máximo entre dois pontos é igual
+ à capacidade do corte mínimo
- à maior capacidade do grafo
- ao número de caminhos
- à soma de todas as capacidades
= É o teorema do fluxo máximo e corte mínimo.
? As arestas de volta, em Ford-Fulkerson, servem para
+ permitir desfazer parte de uma escolha anterior
- fazer a água voltar
- aumentar a capacidade
- contar os vértices
= Sem elas, o método poderia parar antes do máximo.
? Distribuir alunos em projetos que eles aceitam, um para cada, é um problema de
+ emparelhamento, que se resolve com fluxo
- ordenação topológica
- árvore geradora
- caminho mais curto
= Cada ligação tem capacidade 1.

# Redes de gente: centralidade e comunidades @13
Quem é a pessoa mais importante da sua turma? A que tem mais amigos? A que liga dois grupos que não se falam? A que chega a qualquer um em dois passos? São três respostas diferentes, e as três são contas em um grafo.

## Três jeitos de ser central

```ligar A medida e a pergunta que responde
grau = quem tem mais ligações?
proximidade = quem chega rápido a todos?
intermediação = quem está no caminho entre os outros?
autovetor (PageRank) = quem é ligado a gente importante?
```

```python rodar
liga = {"Ana": "Beto Caio Davi", "Beto": "Ana Caio", "Caio": "Ana Beto Davi", "Davi": "Ana Caio Eva", "Eva": "Davi Fabi", "Fabi": "Eva Gil Hugo", "Gil": "Fabi Hugo", "Hugo": "Fabi Gil"}
liga = {k: v.split() for k, v in liga.items()}
def menores(o):
    dist, quantos, fila = {o: 0}, {o: 1}, [o]
    for u in fila:
        for v in liga[u]:
            if v not in dist: dist[v] = dist[u] + 1; quantos[v] = 0; fila.append(v)
            if dist[v] == dist[u] + 1: quantos[v] += quantos[u]
    return dist, quantos
info = {p: menores(p) for p in liga}
print("nome  grau  proximidade  intermediação")
for p in sorted(liga):
    meio = 0
    for a in liga:
        for b in liga:
            if a < b and p not in (a, b) and info[a][0][p] + info[p][0][b] == info[a][0][b]:
                meio += info[a][1][p] * info[p][1][b] / info[a][1][b]
    print("%s  %d   %8.2f   %10.1f" % (p + " " * (5 - len(p)), len(liga[p]), 7 / sum(info[p][0].values()), meio))
```

A **Eva** só tem duas ligações e empata com Davi na maior intermediação: ela é a **ponte**. Se faltar, a turma vira duas. Em uma rede de computadores, é o ponto único de falha. Em uma epidemia, é quem vacinar primeiro.

## Mundo pequeno

Stanley Milgram, nos anos 1960, pediu que cartas chegassem a um desconhecido passando só por conhecidos. As que chegaram levaram perto de **seis** passos. Watts e Strogatz explicaram em 1998: bastam **poucos** atalhos em uma rede de vizinhos para a distância despencar.

```python rodar
import random
random.seed(3)
def distancia_media(atalhos, n=300):
    viz = {i: {(i + 1) % n, (i - 1) % n, (i + 2) % n, (i - 2) % n} for i in range(n)}
    for _ in range(atalhos):
        a, b = random.randrange(n), random.randrange(n)
        if a != b: viz[a].add(b); viz[b].add(a)
    soma = 0
    for o in range(0, n, 30):
        dist, fila = {o: 0}, [o]
        for u in fila:
            for v in viz[u]:
                if v not in dist: dist[v] = dist[u] + 1; fila.append(v)
        soma += sum(dist.values()) / n
    return soma / 10
for k in [0, 5, 20, 60]: print("%2d atalhos em 300 pessoas: distância média %.1f" % (k, distancia_media(k)))
```

## Poucos com muito

Em muitas redes reais, a maioria tem poucas ligações, e alguns têm milhares: aeroportos, sites, perfis. Um mecanismo que gera isso é a **ligação preferencial**: quem chega se liga a quem já é famoso.

Essas redes aguentam bem falhas ao acaso e são **frágeis** ao ataque dirigido aos grandes nós.

## Comunidades

Uma **comunidade** é um grupo com muitas ligações dentro e poucas para fora. Um método simples: corte, uma a uma, a ligação com maior intermediação, até a rede se separar. No nosso exemplo, seria a de Davi com Eva ou a de Eva com Fabi.

```classificar Que medida interessa?
Grau: escolher quem divulga a festa; achar o roteador com mais cabos
Intermediação: achar o ponto único de falha; descobrir quem liga dois departamentos
Proximidade: escolher onde pôr o posto de saúde; de que sala se chega mais rápido às outras
```

## Cuidado

Esses mapas dizem muito sobre pessoas que **não** autorizaram. Com quem você fala revela saúde, política, amores. Dado de rede é dado pessoal, e "é só um grafo" não é desculpa.

?? Uma empresa quer cortar custos e demitir quem tem "poucas conexões" no e-mail. O que há de errado?
== A Eva seria demitida, e dois setores parariam de se entender. Poucas ligações não é pouca importância.
== E e-mail não mede trabalho. Além disso, vigiar mensagens assim pode ser ilegal.

? A pessoa que liga dois grupos que não se falam tem alta
+ intermediação
- idade
- quantidade de amigos, obrigatoriamente
- distância
= Muitos caminhos mais curtos passam por ela.
? O fenômeno do "mundo pequeno" é explicado por
+ poucos atalhos entre regiões distantes da rede
- todos conhecerem todos
- redes com poucas pessoas
- grafos sem ciclos
= Um punhado deles derruba a distância média.
? Uma comunidade, em um grafo, é um conjunto de vértices
+ muito ligados entre si e pouco ligados ao resto
- todos com o mesmo grau
- sem nenhuma aresta
- que formam um caminho
= É um agrupamento denso.
