import type { LessonBook } from './types.js';

export const PROGRAMAR: LessonBook = {
  algoritmos: {
    market: 'Quase toda vaga de programação começa com um exercício de lógica. Treine explicar em voz alta o que o seu código faz: é isso que a entrevista avalia.',
    lessons: [
      ['Variáveis, decisões e laços', `
Um algoritmo é uma receita: passos em ordem que resolvem um problema e terminam. Quase todo programa usa só três ideias.

- Sequência: uma linha depois da outra.
- Decisão: if escolhe um caminho.
- Repetição: for e while repetem um trecho.

Uma variável é um nome que guarda um valor. Quando você escreve total = total + x, o computador calcula o lado direito primeiro e só depois guarda no nome da esquerda.

@rastreio

Mude a lista ou a condição e rode de novo.

\`\`\`python rodar
total = 0
for x in [4, 7, 2, 9]:
    if x > 3:
        total = total + x
print(total)
\`\`\`
`],
      ['Funções', `
Uma função dá nome a um trecho de código. Ela recebe valores (parâmetros), faz um trabalho e devolve um resultado com return. Com isso, você escreve uma vez e usa muitas.

Uma variável criada dentro da função só existe lá dentro. Isso é o escopo: evita que uma parte do programa estrague a outra.

\`\`\`python rodar
def media(notas):
    soma = 0
    for n in notas:
        soma += n
    return soma / len(notas)

print(media([7, 8, 9]))
print(media([10, 5]))
\`\`\`

## return e print são diferentes

print mostra na tela. return entrega o valor para quem chamou. Uma função que só mostra não serve para fazer contas depois.
`],
      ['Recursão', `
Uma função recursiva chama a si mesma com um problema menor. Ela precisa de duas partes.

- Caso base: a situação simples, que responde sem nova chamada.
- Passo: reduz o problema e se aproxima do caso base.

O fatorial é o exemplo clássico: 4! = 4 × 3!, e assim até 0! = 1. Cada chamada espera a de dentro terminar, empilhada na memória.

\`\`\`python rodar
def fatorial(n):
    print("entra", n)
    if n == 0:
        return 1
    r = n * fatorial(n - 1)
    print("sai", n, "com", r)
    return r

fatorial(4)
\`\`\`

Sem caso base, a pilha de chamadas enche e o programa quebra. Apague as duas linhas do if e veja a mensagem.
`],
    ],
  },
  estruturas: {
    market: 'Saber escolher entre lista, dicionário e árvore é o que separa código que funciona com 100 itens de código que funciona com 1 milhão. É tema fixo em processo seletivo.',
    lessons: [
      ['Pilhas e filas', `
Pilha e fila guardam itens em ordem. A diferença é quem sai primeiro.

- Pilha: o último que entrou sai primeiro. É o desfazer do editor de texto.
- Fila: o primeiro que entrou sai primeiro. É a impressora com vários pedidos.

@pilha

Em Python, uma lista já serve de pilha. Para fila, use deque: tirar do começo de uma lista obriga todos os outros a andar uma casa.

\`\`\`python rodar
pilha = []
pilha.append("abrir")
pilha.append("digitar")
pilha.append("apagar")
print("desfaz:", pilha.pop())
print("desfaz:", pilha.pop())
print("sobrou:", pilha)
\`\`\`
`],
      ['Árvores de busca', `
Em uma árvore binária de busca, tudo que é menor que o nó fica à esquerda, e tudo que é maior fica à direita. Para achar um valor, cada comparação descarta um lado inteiro.

@arvore

Clique em "Inserir já em ordem". A árvore vira uma lista, e a vantagem some. Por isso existem árvores que se arrumam sozinhas, como a AVL e a rubro-negra: elas mantêm a altura perto de log₂ n.

Bancos de dados usam uma prima delas, a árvore B, que guarda muitas chaves por nó para ler menos vezes o disco.
`],
      ['Tabelas hash', `
Uma tabela hash guarda pares de chave e valor. Uma função transforma a chave em um número, que diz em que posição procurar. Em média, buscar leva o mesmo tempo com 10 ou 10 milhões de itens.

Duas chaves podem cair na mesma posição: é a colisão. A tabela resolve com uma lista em cada posição ou procurando a próxima vaga. Se encher demais, ela cresce e redistribui tudo.

\`\`\`python rodar
def hash_simples(texto, tamanho):
    h = 0
    for letra in texto:
        h = (h * 31 + ord(letra)) % tamanho
    return h

for nome in ["Ana", "Beto", "Caio", "Duda", "Edu"]:
    print(nome, "->", hash_simples(nome, 7))
\`\`\`

Troque o 7 por 3 e veja mais colisões. O dict do Python e o Map do JavaScript são tabelas hash prontas.
`],
    ],
  },
  complexidade: {
    market: 'Em entrevista, depois do código funcionar vem a pergunta "e se forem 10 milhões de itens?". Responder com a ordem de crescimento, em uma frase, conta muitos pontos.',
    lessons: [
      ['A notação O', `
A notação O descreve como o tempo cresce quando a entrada cresce. Ela ignora constantes: 3n + 10 e n crescem do mesmo jeito, e os dois são O(n).

@crescimento

Leia o código procurando os laços. Um laço que passa por todos é O(n). Um laço dentro do outro costuma ser O(n²). Um laço que corta o problema ao meio a cada volta é O(log n).

\`\`\`python rodar
def voltas(n):
    a = b = c = 0
    for i in range(n):
        a += 1
        for j in range(n):
            b += 1
    x = n
    while x > 1:
        x //= 2
        c += 1
    return a, b, c

for n in [8, 64, 256]:
    print(n, voltas(n))
\`\`\`
`],
      ['Comparar ordenações', `
Bolha, inserção e seleção comparam quase todos os pares: O(n²). O quicksort divide a lista em torno de um pivô e costuma ficar em O(n log n).

@ordenacao

Conte os passos de cada método com a mesma lista. Com 12 itens a diferença é pequena. Com 1 milhão, o método lento faria cerca de 500 bilhões de comparações, e o rápido, por volta de 20 milhões.

Nenhuma ordenação que só compara itens pode ser melhor que n log n no pior caso. Na prática, use a ordenação pronta da linguagem: ela já é ótima.
`],
      ['Guloso ou programação dinâmica', `
Um algoritmo guloso escolhe o que parece melhor agora e nunca volta atrás. É rápido, mas nem sempre acerta. Para dar 6 de troco com moedas de 4, 3 e 1, o guloso usa 4 + 1 + 1, e o melhor é 3 + 3.

A programação dinâmica resolve os problemas menores, guarda as respostas e monta a maior com elas. Serve quando os mesmos subproblemas se repetem.

\`\`\`python rodar
moedas = [4, 3, 1]
alvo = 6
melhor = [0] + [999] * alvo
for valor in range(1, alvo + 1):
    for m in moedas:
        if m <= valor:
            melhor[valor] = min(melhor[valor], melhor[valor - m] + 1)
    print(valor, "precisa de", melhor[valor])
\`\`\`
`],
    ],
  },
  grafos: {
    market: 'Rotas de entrega, amigos em comum, recomendação e detecção de fraude são problemas de grafo. Reconhecer isso em um problema disfarçado é uma habilidade rara.',
    lessons: [
      ['O que é um grafo', `
Um grafo tem vértices (os pontos) e arestas (as ligações). Cidades e estradas, pessoas e amizades, páginas e links: tudo isso é grafo.

- Dirigido: a ligação tem sentido, como seguir alguém.
- Ponderado: a ligação tem custo, como quilômetros.
- Grau: quantas arestas chegam a um vértice.

Há duas formas comuns de guardar. A matriz de adjacência responde na hora se dois pontos se ligam, mas gasta n² de memória. A lista de adjacência guarda só os vizinhos que existem, melhor quando há poucas ligações.

\`\`\`python rodar
grafo = {
    "A": ["B", "C"],
    "B": ["A", "D"],
    "C": ["A"],
    "D": ["B"],
}
for v in sorted(grafo):
    print(v, "tem grau", len(grafo[v]))
\`\`\`
`],
      ['Busca em largura e em profundidade', `
Percorrer um grafo é visitar todos os vértices sem repetir. A largura usa uma fila e avança em ondas: primeiro os vizinhos, depois os vizinhos deles. A profundidade usa uma pilha e vai até o fim de um caminho antes de voltar.

@grafo

Sem pesos, a busca em largura acha o caminho com menos arestas. A profundidade serve para achar ciclos e componentes, e para ordenar tarefas que dependem umas das outras.
`],
      ['Menor caminho com pesos', `
O algoritmo de Dijkstra acha o caminho mais barato quando nenhum peso é negativo. Ele sempre fecha o vértice aberto de menor custo e tenta melhorar os vizinhos. Escolha Dijkstra na figura da aula anterior para acompanhar.

\`\`\`python rodar
grafo = {
    "A": {"B": 4, "C": 2},
    "B": {"C": 1, "D": 5},
    "C": {"B": 1, "D": 8},
    "D": {},
}
custo = {"A": 0}
fechados = []
while len(fechados) < len(custo):
    v = min((c, n) for n, c in custo.items() if n not in fechados)[1]
    fechados.append(v)
    for viz, peso in grafo[v].items():
        novo = custo[v] + peso
        if novo < custo.get(viz, 999):
            custo[viz] = novo
    print("fecha", v, custo)
\`\`\`

Com pesos negativos, use Bellman-Ford. Para todos os pares de uma vez, Floyd-Warshall.
`],
    ],
  },
  poo: {
    market: 'Sistemas de empresa em Java, C# e PHP são orientados a objetos. Ler código dos outros é a maior parte do trabalho, e conhecer padrões como Strategy e Observer acelera essa leitura.',
    lessons: [
      ['Classes e objetos', `
Uma classe é o molde. Um objeto é o que sai do molde, com os próprios valores. Todos os robôs têm bateria, mas cada um tem a sua.

@classes

- Atributo: o que o objeto sabe.
- Método: o que o objeto faz.
- Construtor: prepara o objeto quando ele nasce.

\`\`\`python rodar
class Robo:
    def __init__(self, nome):
        self.nome = nome
        self.bateria = 100

    def andar(self):
        self.bateria -= 15

a = Robo("Trovão")
b = Robo("Raio")
a.andar()
print(a.nome, a.bateria)
print(b.nome, b.bateria)
\`\`\`
`],
      ['Encapsulamento e herança', `
Encapsular é esconder os detalhes e oferecer métodos seguros. Se só o método sacar mexe no saldo, ninguém deixa a conta negativa por engano.

Herança cria uma classe a partir de outra: a filha ganha tudo da mãe e muda o que precisar. Use quando a frase "é um tipo de" fizer sentido. Um robô de sumô é um robô. Já um robô tem um motor, e não é um motor: aí o certo é a composição.

\`\`\`java
class Conta {
    private double saldo;

    public boolean sacar(double valor) {
        if (valor <= 0 || valor > saldo) return false;
        saldo -= valor;
        return true;
    }
}
\`\`\`
`],
      ['Polimorfismo', `
Polimorfismo é chamar o mesmo método em objetos diferentes e cada um responder do seu jeito. Quem chama não precisa saber qual é a classe.

\`\`\`python rodar
class Sensor:
    def ler(self):
        return "sem leitura"

class Temperatura(Sensor):
    def ler(self):
        return "26 graus"

class Distancia(Sensor):
    def ler(self):
        return "14 cm"

for s in [Temperatura(), Distancia(), Sensor()]:
    print(s.ler())
\`\`\`

Para incluir um sensor novo, basta criar a classe: o laço não muda. Essa é a ideia de código aberto para crescer e fechado para mexer, uma das cinco regras conhecidas como SOLID.
`],
    ],
  },
  paradigmas: {
    market: 'Os sistemas atuais misturam estilos: classes para organizar, funções puras para transformar dados. Quem entende os dois aprende linguagem nova em semanas.',
    lessons: [
      ['Jeitos de pensar um programa', `
Paradigma é o jeito de organizar a solução.

- Imperativo: diz como fazer, passo a passo. C é assim.
- Orientado a objetos: junta dados e ações em objetos. Java é assim.
- Funcional: combina funções sem mudar os dados. Haskell é assim.
- Lógico: descreve fatos e regras, e o sistema deduz. Prolog é assim.
- Declarativo: diz o que quer, não como. SQL é assim.

O mesmo problema em dois estilos:

\`\`\`javascript rodar
const notas = [4, 8, 6, 9];

// imperativo
let soma = 0;
for (const n of notas) if (n >= 6) soma += n;
console.log(soma);

// funcional
console.log(notas.filter((n) => n >= 6).reduce((a, b) => a + b, 0));
\`\`\`
`],
      ['Programação funcional', `
Uma função pura sempre devolve o mesmo resultado para a mesma entrada e não muda nada fora dela. É fácil de testar e pode rodar em paralelo sem conflito.

@funil

Funções também são valores: você pode guardar em variável, passar como parâmetro e devolver de outra função. Quando uma função lembra as variáveis de onde nasceu, ela é uma closure.

\`\`\`javascript rodar
function contador() {
  let n = 0;
  return () => ++n;
}
const a = contador();
const b = contador();
console.log(a(), a(), a());
console.log(b());
\`\`\`
`],
      ['Tipos', `
Um sistema de tipos evita misturar o que não combina. Duas perguntas separam as linguagens.

- Quando confere? Estático confere antes de rodar (Java, C). Dinâmico confere durante (Python, JavaScript).
- Quanto converte sozinho? JavaScript converte muito, e isso surpreende. Python quase não converte.

\`\`\`javascript rodar
console.log("5" + 1);
console.log("5" - 1);
console.log("5" == 5, "5" === 5);
console.log(0.1 + 0.2);
\`\`\`

A última linha não é defeito do JavaScript. Em binário, 0,1 tem infinitas casas, e o computador guarda só uma parte. Para dinheiro, conte em centavos.
`],
    ],
  },
};
