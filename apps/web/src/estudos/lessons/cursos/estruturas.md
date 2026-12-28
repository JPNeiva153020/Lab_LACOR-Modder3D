mercado: Listas, dicionários e filas aparecem em todo sistema. Saber o custo de cada operação é o que separa um site rápido de um site que trava quando ganha usuários.
referencias:
- [Open Data Structures](https://opendatastructures.org/), de Pat Morin. Livro livre, com versões em Java, C++ e Python (em inglês).
- Cormen e outros. **Algoritmos: teoria e prática**, partes 3 e 5.
- Ascencio e Araújo. **Estruturas de dados**. Exemplos em Java e C++, em português.
- [VisuAlgo](https://visualgo.net/pt), animações das estruturas mais comuns.

# Como os dados moram na memória
> Vetor
Imagine a memória do computador como uma rua muito comprida, com casas numeradas. Cada casa guarda um byte. O número da casa é o **endereço**. Uma variável é uma placa com nome apontando para um endereço.

Uma **estrutura de dados** é um jeito combinado de ocupar essas casas para que certas tarefas fiquem rápidas. Não existe a melhor de todas. Cada uma facilita algumas operações e dificulta outras, e escolher bem é o assunto desta matéria inteira.

## O vetor: casas vizinhas

No vetor, todos os itens ficam lado a lado e têm o mesmo tamanho. Isso dá um superpoder: para achar o item da posição i, basta uma conta.

$ endereço = início + i × tamanho do item

```texto
endereço  1000  1004  1008  1012  1016
          [ 12 ][  7 ][ 30 ][ 45 ][  8 ]
posição      0     1     2     3     4

item 3 = 1000 + 3 × 4 = 1012
```

Tanto faz pedir o item 3 ou o item 3 milhões: é uma multiplicação e uma soma. Dizemos que o acesso custa **tempo constante**, escrito O(1). Você verá essa notação sempre: O(1) não depende da quantidade de itens; O(n) cresce junto com ela.

## O preço: mexer no meio

Casas vizinhas não têm espaço sobrando. Para inserir um item na posição 1, todos os seguintes precisam andar uma casa.

```passos Inserir 99 na posição 1
[ 12 ][  7 ][ 30 ][ 45 ][    ]
> Há uma casa livre no fim. Queremos o 99 depois do 12.
---
[ 12 ][  7 ][ 30 ][    ][ 45 ]
> O último anda primeiro, para não apagar ninguém.
---
[ 12 ][  7 ][    ][ 30 ][ 45 ]
> O 30 anda.
---
[ 12 ][    ][  7 ][ 30 ][ 45 ]
> O 7 anda. Abriu espaço.
---
[ 12 ][ 99 ][  7 ][ 30 ][ 45 ]
> Pronto: 3 itens andaram. Num vetor de um milhão, seria quase um milhão.
```

Inserir ou remover no começo custa O(n). No fim, se houver espaço, custa O(1).

## O vetor que cresce

Um vetor tem tamanho fixo. Mas a lista do Python e o ArrayList do Java aceitam quantos itens você quiser. O truque: quando o espaço acaba, criam um vetor **maior** e copiam tudo.

Copiar é caro, então o novo não ganha só uma casa: ele cresce proporcionalmente, muitas vezes dobrando. Conte as cópias nos dois jeitos:

```python rodar
def copias(total, crescer):
    capacidade = 1
    usados = 0
    copiados = 0
    for i in range(total):
        if usados == capacidade:
            copiados += usados
            capacidade = crescer(capacidade)
        usados += 1
    return copiados

print("de 1 em 1:", copias(2000, lambda c: c + 1))
print("dobrando:", copias(2000, lambda c: c * 2))
```

De um em um, quase 2 milhões de cópias. Dobrando, cerca de 2 mil: em média, uma por item inserido. Por isso se diz que acrescentar no fim custa O(1) **amortizado**: de vez em quando uma inserção sai cara, mas o custo dividido por todas é constante. É como comprar um pacote de 100 folhas em vez de ir à papelaria a cada folha.

## Vizinhos são rápidos

Há mais um motivo para gostar de vetores. O processador traz da memória um bloco de casas de cada vez, e o deixa numa memória pequena e rapidíssima, a cache. Ao ler o item 0, os vizinhos já vêm junto. Percorrer um vetor aproveita isso; percorrer dados espalhados, não. Na prática, o vetor costuma vencer estruturas que parecem melhores no papel.

?? Remover o primeiro item de uma lista do Python com `v.pop(0)`, dentro de um laço, até esvaziar uma lista de 100 mil itens. Quanto trabalho é isso?
== Cada `pop(0)` faz todos os outros andarem uma casa: 99.999, depois 99.998… A soma dá cerca de 5 bilhões de movimentos.
== Esvaziar pelo fim, com `v.pop()`, não move ninguém. Se a ordem importa, use uma fila, tema de uma aula adiante.

? Um vetor de números de 8 bytes começa no endereço 2000. Onde está o item da posição 5?
+ 2040
- 2005
- 2013
- 2048
= 2000 + 5 × 8 = 2040. A posição multiplica o tamanho de cada item.
? Por que uma lista dinâmica dobra de tamanho em vez de crescer uma posição por vez?
+ Para fazer poucas cópias no total
- Para gastar menos memória
- Porque a memória só aceita potências de 2
- Para manter os itens em ordem
= Crescer de um em um copia tudo a cada inserção. Dobrar gasta mais memória, mas o número de cópias por item fica constante em média.
? Qual operação em um vetor com n itens custa O(n)?
+ Inserir no começo
- Ler o item da posição n - 1
- Trocar o valor do item do meio
- Ler o primeiro item
= Inserir no começo obriga todos a andarem uma casa. As outras usam só a conta do endereço.

# Listas encadeadas
> Lista encadeada
O vetor sofre para inserir no meio porque os itens são vizinhos. E se eles não precisassem ser? Na **lista encadeada**, cada item mora em qualquer lugar da memória e guarda, além do valor, o endereço do próximo. É uma caça ao tesouro: cada pista diz onde está a seguinte.

## O nó

A peça básica se chama **nó**. Ele tem o valor e um **ponteiro** (ou referência) para o próximo. O último aponta para o nada: `None` em Python, `null` em Java, `NULL` em C. A lista só precisa guardar onde está o primeiro, a **cabeça**.

```texto
cabeça
  |
  v
[ 5 | •-]--> [ 9 | •-]--> [ 2 | •-]--> nada
```

```python rodar
class No:
    def __init__(self, valor, proximo=None):
        self.valor = valor
        self.proximo = proximo

cabeca = No(5, No(9, No(2)))

atual = cabeca
while atual is not None:
    print(atual.valor)
    atual = atual.proximo
```

Decore este laço: começar na cabeça, trabalhar, passar para o próximo, parar no nada. Quase tudo com listas é uma variação dele.

## Inserir é mudar setas

Para colocar o 7 depois do 5, ninguém anda. Só duas setas mudam, e a ordem importa.

```passos Inserir 7 depois do 5
[ 5 | •-]--> [ 9 | •-]--> nada

        [ 7 |  ]
> O nó novo nasce solto.
---
[ 5 | •-]--> [ 9 | •-]--> nada
               ^
        [ 7 | •+
> Primeiro o 7 aponta para o 9.
---
[ 5 | •+     [ 9 | •-]--> nada
       v       ^
        [ 7 | •+
> Depois o 5 passa a apontar para o 7. Pronto.
```

E se você mudar o 5 primeiro? A única seta que levava ao 9 se perde, e com ela o resto da lista. Em C, essa memória fica ocupada para sempre, sem ninguém que a alcance: um **vazamento**.

## Remover

Para tirar um nó, o anterior passa a apontar para o seguinte. O problema é que, numa lista simples, o nó não sabe quem é o anterior. Por isso caminhamos com dois dedos.

```python rodar
class No:
    def __init__(self, valor, proximo=None):
        self.valor = valor
        self.proximo = proximo

def remover(cabeca, valor):
    anterior = None
    atual = cabeca
    while atual is not None and atual.valor != valor:
        anterior = atual
        atual = atual.proximo
    if atual is None:
        return cabeca
    if anterior is None:
        return atual.proximo
    anterior.proximo = atual.proximo
    return cabeca

def mostrar(no):
    itens = []
    while no is not None:
        itens.append(no.valor)
        no = no.proximo
    print(itens)

lista = No(5, No(9, No(2)))
mostrar(remover(lista, 9))
lista = No(5, No(9, No(2)))
mostrar(remover(lista, 5))
mostrar(remover(No(1), 1))
```

Repare nos casos especiais: remover o primeiro, não achar, lista de um item só. É neles que os programas quebram, então comece por eles ao testar.

## Dupla e circular

Na lista **duplamente encadeada**, cada nó aponta também para o anterior. Gasta mais memória, mas dá para andar nos dois sentidos e remover um nó tendo só ele em mãos. É o que faz o botão de voltar e avançar do navegador. Na **circular**, o último aponta para o primeiro, útil para revezar turnos.

## Vetor ou lista encadeada?

| Operação | Vetor | Lista encadeada |
|---|---|---|
| Ler o item i | O(1) | O(n) |
| Inserir no começo | O(n) | O(1) |
| Inserir após um nó que já tenho | O(n) | O(1) |
| Procurar um valor | O(n) | O(n) |
| Memória extra por item | quase nada | um ou dois ponteiros |

O detalhe que engana: inserir no meio da lista só é O(1) se você **já está** no lugar. Chegar até lá custa O(n). Somando a isso a cache, o vetor ganha na maioria dos casos. A lista brilha quando se insere e remove muito nas pontas, ou quando outra estrutura já guarda o endereço do nó.

?? Como descobrir se uma lista encadeada tem um laço, ou seja, se algum nó aponta de volta para trás?
== Solte dois corredores da cabeça: um anda um nó por vez, o outro anda dois. Se a lista acaba, não há laço. Se há, o rápido dá a volta e alcança o lento.
== É como numa pista circular: quem corre mais sempre alcança. A ideia se chama algoritmo da tartaruga e da lebre e não gasta memória extra.

? Ao inserir um nó novo entre A e B, qual é a ordem segura?
+ Novo aponta para B, depois A aponta para o novo
- A aponta para o novo, depois o novo aponta para o que A aponta
- B aponta para o novo, depois A aponta para B
- Tanto faz a ordem
= Se A mudar primeiro, o caminho até B se perde, a menos que ele tenha sido guardado antes.
? Quanto custa ler o último item de uma lista simplesmente encadeada, tendo só a cabeça?
+ O(n)
- O(1)
- O(log n)
- O(n²)
= É preciso seguir seta por seta desde o começo. Guardar também um ponteiro para o fim resolveria.
? O que acontece em C se o último ponteiro para um bloco pedido com malloc se perde?
+ O bloco fica ocupado sem uso até o programa terminar
- O sistema devolve o bloco na hora
- O programa para com um erro
- O bloco vira parte da pilha
= É um vazamento de memória. Em linguagens com coletor de lixo, como Python e Java, o bloco seria recolhido.

# Pilhas
> Pilha, Pilha e fila
Pense numa pilha de pratos: você põe em cima e tira de cima. O último que entrou é o primeiro que sai. Essa regra tem o nome inglês **LIFO** (*last in, first out*), e a estrutura que a segue é a **pilha**.

Por que usar algo tão limitado, se uma lista faz tudo isso e mais? Porque a limitação comunica e protege. Quem lê "pilha" já sabe como os dados entram e saem, e ninguém mexe no meio por engano.

## As operações

- **empilhar** (*push*): põe um item no topo.
- **desempilhar** (*pop*): tira e devolve o item do topo.
- **topo** (*peek*): olha o item do topo sem tirar.
- **vazia**: diz se acabou.

Todas custam O(1).

@pilha

Em Python, a própria lista serve: `append` empilha e `pop` desempilha, ambos no fim, onde ninguém precisa andar.

```python rodar
pilha = []
pilha.append("abrir arquivo")
pilha.append("escrever título")
pilha.append("apagar parágrafo")
print("topo:", pilha[-1])
while pilha:
    print("desfazer:", pilha.pop())
```

É assim que funciona o Ctrl+Z: cada ação vai para a pilha, e desfazer tira a mais recente.

## Problema clássico: parênteses

Como saber se `{[()]}` está bem formado e `([)]` não? O segredo é que o último a abrir tem de ser o primeiro a fechar. Isso é uma pilha.

```passos Conferindo ( [ ] }
lendo: (
pilha: (
> Abriu: empilha.
---
lendo: [
pilha: ( [
> Abriu outro: empilha.
---
lendo: ]
pilha: (
> Fechou. O topo é [ e combina: desempilha.
---
lendo: }
pilha: (
> Fechou com }, mas o topo é (. Não combina: está errado.
```

```python rodar
def bem_formado(texto):
    pares = {")": "(", "]": "[", "}": "{"}
    pilha = []
    for c in texto:
        if c in "([{":
            pilha.append(c)
        elif c in ")]}":
            if len(pilha) == 0 or pilha.pop() != pares[c]:
                return False
    return len(pilha) == 0

for t in ["{[()]}", "([)]", "((", "())"]:
    print(t, bem_formado(t))
```

Note os três jeitos de falhar: par errado, fechar sem ter aberto e terminar com algo aberto. O editor de código faz exatamente isso quando sublinha um parêntese.

## Contas sem parênteses

Calculadoras e compiladores costumam trabalhar com a **notação pós-fixa**, em que o operador vem depois dos números: `3 4 + 2 *` significa (3 + 4) × 2. Não precisa de parênteses nem de regras de prioridade, só de uma pilha. Número empilha; operador tira dois, calcula e empilha o resultado.

```python rodar
def calcular(expressao):
    pilha = []
    for parte in expressao.split():
        if parte in "+-*/":
            b = pilha.pop()
            a = pilha.pop()
            if parte == "+":
                pilha.append(a + b)
            elif parte == "-":
                pilha.append(a - b)
            elif parte == "*":
                pilha.append(a * b)
            else:
                pilha.append(a / b)
        else:
            pilha.append(float(parte))
    return pilha.pop()

print(calcular("3 4 + 2 *"))
print(calcular("10 2 8 * + 3 -"))
```

Cuidado com a ordem: o primeiro que sai é o **segundo** operando. Trocar os dois não aparece na soma, mas estraga a subtração.

## A pilha que você usa sem ver

Toda chamada de função empilha um quadro com seus parâmetros, suas variáveis e o ponto de volta. Ao terminar, o quadro sai. É por isso que uma recursão sem fim acaba em *stack overflow*, e que qualquer recursão pode virar um laço com uma pilha sua.

?? Você tem duas pilhas e nenhuma outra estrutura. Dá para fazer um navegador com voltar e avançar?
== Sim. Uma pilha guarda as páginas de "voltar", outra as de "avançar". Ao voltar, a página atual vai para a pilha de avançar, e a do topo de voltar vira a atual. Ao abrir um link novo, a pilha de avançar é esvaziada.
== Experimente no seu navegador: volte duas páginas, clique num link e veja o botão de avançar apagar.

? Empilham-se A, B e C, desempilha-se um item e empilha-se D. Qual é a ordem de saída a partir daí?
+ D, B, A
- D, C, B, A
- A, B, D
- C, D, B, A
= O item desempilhado foi o C. Ficaram A, B e, por cima, D. Sai do topo para baixo.
? Quanto vale a expressão pós-fixa 8 3 2 * -?
+ 2
- 10
- -2
- 13
= 3 × 2 = 6 volta para a pilha. Depois 8 - 6 = 2: o primeiro que sai é o segundo operando.
? Ao conferir parênteses, a pilha termina com um item. O que isso quer dizer?
+ Algo foi aberto e nunca fechado
- Está tudo certo
- Algo foi fechado sem ter sido aberto
- Os tipos de parêntese não combinam
= Cada abertura deveria ter saído ao encontrar seu par. Se sobrou, faltou fechar.

# Filas
> Fila, Pilha e fila
Na fila do banco, quem chega primeiro é atendido primeiro. Em inglês, **FIFO** (*first in, first out*). Entra-se por uma ponta, o fim, e sai-se pela outra, a frente.

Filas aparecem sempre que alguém produz mais rápido do que outro consome: documentos esperando a impressora, mensagens esperando o servidor, processos esperando o processador, comandos esperando o robô terminar o movimento.

## O jeito errado que parece certo

Com a lista do Python, `append` põe no fim e `pop(0)` tira do começo. Funciona, mas cada `pop(0)` faz todos andarem uma casa. Com 10 itens ninguém percebe; com 100 mil, o programa se arrasta.

## Fila circular

A solução é não mover ninguém: mover os **ponteiros**. Guarde onde está a frente e quantos itens há. Quando chegar ao fim do vetor, dê a volta para o começo, usando o resto da divisão.

$ posição do novo item = (frente + quantidade) resto capacidade

```passos Fila circular com 4 casas
[ A ][ B ][ C ][   ]
 frente=0  qtd=3
> Três pessoas na fila.
---
[   ][ B ][ C ][   ]
      frente=1  qtd=2
> A foi atendida. Ninguém andou: só a frente mudou.
---
[   ][ B ][ C ][ D ]
      frente=1  qtd=3
> D entrou na casa (1 + 2) resto 4 = 3.
---
[ E ][ B ][ C ][ D ]
      frente=1  qtd=4
> E entrou na casa (1 + 3) resto 4 = 0. Deu a volta e usou o espaço livre.
```

```python rodar
class Fila:
    def __init__(self, capacidade):
        self.itens = [None] * capacidade
        self.frente = 0
        self.qtd = 0

    def entrar(self, x):
        if self.qtd == len(self.itens):
            return False
        fim = (self.frente + self.qtd) % len(self.itens)
        self.itens[fim] = x
        self.qtd += 1
        return True

    def sair(self):
        if self.qtd == 0:
            return None
        x = self.itens[self.frente]
        self.frente = (self.frente + 1) % len(self.itens)
        self.qtd -= 1
        return x

f = Fila(3)
for nome in ["Ana", "Bia", "Caio", "Davi"]:
    print(nome, "entrou?", f.entrar(nome))
print("sai", f.sair())
print("Davi entrou?", f.entrar("Davi"))
print("saem", f.sair(), f.sair(), f.sair(), f.sair())
```

Essa estrutura está dentro de quase todo aparelho eletrônico: o Arduino guarda os bytes que chegam pela porta serial numa fila circular de tamanho fixo.

## Fila cheia: e agora?

Uma fila de tamanho limitado precisa de uma decisão, e cada uma serve a um caso:

- **Recusar o novo.** Compra de ingressos: melhor dizer "tente depois".
- **Descartar o mais antigo.** Leitura de sensor: a última medida é a que vale.
- **Fazer quem produz esperar.** Gravação de vídeo em disco: nada pode ser perdido.

Uma fila sem limite não resolve; só esconde o problema até a memória acabar.

## Parentes da fila

O **deque** (lê-se "déque") permite entrar e sair pelas duas pontas em O(1). Em Python, é `collections.deque`, a escolha certa para filas no dia a dia. A **fila de prioridade** atende primeiro o mais urgente, não o mais antigo, e tem uma aula só dela: a do heap.

A fila também está por trás de um dos algoritmos mais úteis que existem, a busca em largura, que encontra o caminho mais curto num labirinto. Você a verá em Teoria dos grafos.

?? Como fazer uma fila usando apenas duas pilhas?
== Uma pilha recebe quem entra. Quando alguém precisa sair, se a segunda pilha estiver vazia, vire toda a primeira nela, um por um. Virar inverte a ordem, e o mais antigo fica no topo da segunda.
== Cada item é movido uma única vez, então o custo médio por operação continua constante.

? Numa fila circular de 5 posições, frente = 3 e quantidade = 4. Em que posição entra o próximo item?
+ 2
- 7
- 4
- 0
= (3 + 4) resto 5 = 2. Os itens ocupam 3, 4, 0 e 1.
? Um robô lê um sensor 100 vezes por segundo, mas só processa 50. A fila é limitada. Qual política faz mais sentido?
+ Descartar as leituras mais antigas
- Recusar as leituras novas
- Aumentar a fila sem limite
- Parar o robô até a fila esvaziar por inteiro
= Para decidir o movimento, importa o estado de agora. Uma leitura velha pode levar a uma decisão errada.
? Qual é a diferença entre usar pop(0) numa lista e popleft() num deque do Python?
+ pop(0) move todos os itens; popleft() não move nenhum
- Nenhuma, são sinônimos
- popleft() só funciona com números
- pop(0) devolve o último item
= Os dois devolvem o primeiro, mas a lista guarda itens vizinhos e precisa puxar os outros: O(n) contra O(1).

# Tabelas hash
> Hash
Você entra numa biblioteca com um milhão de livros e pergunta por um. A pessoa do balcão faz uma conta rápida com o título e diz: "estante 4.812, terceira prateleira". Não procurou: **calculou**. A tabela *hash* faz isso, e é a estrutura por trás do dicionário do Python, do objeto do JavaScript e do HashMap do Java.

## A ideia

1. Tenha um vetor com várias casas, os **baldes**.
2. Uma **função hash** transforma a chave num número.
3. O resto da divisão desse número pela quantidade de baldes diz em qual ele fica.

Para guardar ou buscar, a conta é a mesma, então a busca vai direto ao balde. Em média, custa O(1), tenha a tabela cem ou cem milhões de itens.

```python rodar
def hash_simples(texto):
    h = 0
    for letra in texto:
        h = h * 31 + ord(letra)
    return h

for nome in ["ana", "naa", "beto", "caio"]:
    print(nome, hash_simples(nome), "balde", hash_simples(nome) % 8)
```

Multiplicar por 31 a cada letra faz a **ordem** contar. Se apenas somássemos os códigos, "ana" e "naa" dariam o mesmo número.

## Uma boa função hash

- A mesma chave dá sempre o mesmo número.
- É rápida de calcular.
- Espalha bem: chaves parecidas caem em baldes distantes.

## Colisões são inevitáveis

Com mais chaves possíveis do que baldes, duas vão cair no mesmo lugar cedo ou tarde. Aliás, mais cedo do que se imagina: numa sala com 23 pessoas, a chance de duas fazerem aniversário no mesmo dia já passa de 50%. Existem dois jeitos de lidar.

**Encadeamento:** cada balde guarda uma listinha com todos que caíram ali.

```texto
balde 0: 
balde 1: (ana, 10) -> (rui, 7)
balde 2: (beto, 8)
balde 3: 
```

**Endereçamento aberto:** se a casa está ocupada, tente a próxima, e a próxima, até achar uma livre. Aproveita melhor a cache, mas complica a remoção: apagar uma casa pode cortar o caminho até outra chave, então se deixa uma marca de "removido".

## Uma tabela completa

```python rodar
class Tabela:
    def __init__(self, baldes=4):
        self.baldes = [[] for i in range(baldes)]
        self.qtd = 0

    def onde(self, chave):
        h = 0
        for letra in chave:
            h = h * 31 + ord(letra)
        return h % len(self.baldes)

    def guardar(self, chave, valor):
        balde = self.baldes[self.onde(chave)]
        for par in balde:
            if par[0] == chave:
                par[1] = valor
                return
        balde.append([chave, valor])
        self.qtd += 1
        if self.qtd > 0.75 * len(self.baldes):
            self.crescer()

    def buscar(self, chave):
        for par in self.baldes[self.onde(chave)]:
            if par[0] == chave:
                return par[1]
        return None

    def crescer(self):
        antigos = self.baldes
        self.baldes = [[] for i in range(len(antigos) * 2)]
        self.qtd = 0
        for balde in antigos:
            for par in balde:
                self.guardar(par[0], par[1])

t = Tabela()
for i, nome in enumerate(["ana", "beto", "caio", "davi", "eva"]):
    t.guardar(nome, i * 10)
t.guardar("ana", 99)
print(t.buscar("ana"), t.buscar("eva"), t.buscar("zeca"))
print("baldes:", len(t.baldes), "itens:", t.qtd)
```

Repare que, depois de achar o balde, ainda comparamos a **chave de verdade**. O número só diz onde olhar; não prova que é a mesma chave.

## Fator de carga

É a quantidade de itens dividida pela de baldes. Quando passa de um limite, perto de 0,75, a tabela cria mais baldes e **redistribui todo mundo**, porque o resto da divisão mudou. Assim cada balde continua com poucos itens. Sem isso, a busca iria se tornando linear.

## Limites

Tabelas hash não guardam ordem crescente. Perguntas como "qual é a menor chave?" ou "quais estão entre 10 e 20?" exigem olhar tudo; para elas existem as árvores. A chave também não pode mudar depois de guardada, pois o número mudaria e ela ficaria perdida no balde errado. É por isso que o Python não aceita listas como chave.

?? Um site recebe nomes de campos de um formulário e os guarda numa tabela hash com função conhecida. Como alguém mal-intencionado poderia travar o servidor?
== Enviando milhares de nomes escolhidos para cair todos no mesmo balde. Cada inserção percorreria uma lista cada vez maior, e o custo total viraria quadrático.
== Isso aconteceu de verdade em 2011 com várias linguagens. A defesa foi sortear um número secreto a cada execução e misturá-lo ao hash, de modo que ninguém consiga prever os baldes.

? Duas chaves diferentes caem no mesmo balde. O que a tabela com encadeamento faz?
+ Guarda as duas na lista daquele balde
- Apaga a primeira
- Recusa a segunda
- Troca a função hash
= Colisão é normal. Na busca, ela compara a chave de cada par da lista até achar a certa.
? Por que ao aumentar o número de baldes é preciso recolocar todos os itens?
+ O balde depende do resto pela quantidade de baldes, que mudou
- A função hash para de funcionar com mais itens
- Para deixar as chaves em ordem
- Para apagar as chaves repetidas
= Uma chave com hash 13 ia para o balde 5 entre 8, mas vai para o 13 entre 16. Se ficasse parada, não seria achada.
? Para qual pergunta a tabela hash NÃO é uma boa escolha?
+ Quais clientes têm entre 20 e 30 anos?
- Qual é o telefone da Ana?
- A placa ABC1D23 está cadastrada?
- Quantas vezes a palavra "sol" apareceu?
= O hash espalha os valores e perde a ordem, então uma faixa exige percorrer tudo. As outras são buscas por uma chave exata.

# Árvores
> Árvores
Pastas dentro de pastas, o organograma de uma empresa, as tags de uma página web: tudo isso é uma **árvore**. Diferente das listas, em que cada item tem um próximo, numa árvore cada item pode ter vários filhos.

## Vocabulário

```texto
             A            nível 0   raiz
           /   \
          B     C         nível 1
        / | \    \
       D  E  F    G       nível 2
             |
             H            nível 3
```

- **Raiz:** o nó de cima, sem pai. Aqui, A.
- **Folha:** nó sem filhos: D, E, H e G.
- **Altura:** quantos passos da raiz até a folha mais distante. Aqui, 3.
- **Subárvore:** qualquer nó com tudo o que está abaixo dele. B, D, E, F e H formam uma.

Sim, a árvore da computação cresce para baixo. Entre a raiz e qualquer nó existe **exatamente um** caminho, e por isso uma árvore com n nós tem sempre n - 1 ligações: cada nó, menos a raiz, tem uma ligação com o pai.

## Árvore binária

Se cada nó tem no máximo dois filhos, esquerdo e direito, a árvore é binária. Ela guarda muito em pouca altura: um nó no nível 0, até dois no 1, quatro no 2, dobrando sempre. Com altura h, cabem até 2ʰ⁺¹ - 1 nós. Vinte e nove níveis dão para um bilhão.

## Recursão é a língua das árvores

Uma árvore é um nó mais duas árvores menores. Então quase todo algoritmo tem a mesma forma: resolva para a esquerda, resolva para a direita, junte.

```python rodar
class No:
    def __init__(self, valor, esq=None, dir=None):
        self.valor = valor
        self.esq = esq
        self.dir = dir

def contar(no):
    if no is None:
        return 0
    return 1 + contar(no.esq) + contar(no.dir)

def altura(no):
    if no is None:
        return -1
    return 1 + max(altura(no.esq), altura(no.dir))

raiz = No("A", No("B", No("D"), No("E")), No("C", None, No("G")))
print("nós:", contar(raiz), "altura:", altura(raiz))
```

O caso base é a árvore vazia. Dizer que a altura dela é -1 parece estranho, mas faz a folha dar 0 sem nenhum `if` a mais.

## Percorrer: em que ordem visitar?

Numa lista só há um caminho. Numa árvore, há três ordens clássicas, que diferem em **quando** a raiz é visitada:

- **Pré-ordem:** raiz, esquerda, direita. Serve para copiar a árvore ou mostrar pastas.
- **Em ordem:** esquerda, raiz, direita. Numa árvore de busca, dá os valores em ordem crescente.
- **Pós-ordem:** esquerda, direita, raiz. Serve para apagar ou somar tamanhos: primeiro os filhos, depois o pai.

```python rodar
class No:
    def __init__(self, valor, esq=None, dir=None):
        self.valor = valor
        self.esq = esq
        self.dir = dir

def pre(no):
    if no is None:
        return []
    return [no.valor] + pre(no.esq) + pre(no.dir)

def em_ordem(no):
    if no is None:
        return []
    return em_ordem(no.esq) + [no.valor] + em_ordem(no.dir)

def pos(no):
    if no is None:
        return []
    return pos(no.esq) + pos(no.dir) + [no.valor]

conta = No("*", No("+", No(3), No(4)), No(2))
print("pré:     ", pre(conta))
print("em ordem:", em_ordem(conta))
print("pós:     ", pos(conta))
```

Essa árvore é a conta (3 + 4) × 2. A pós-ordem produz justamente a notação pós-fixa da aula de pilhas. Não é coincidência: compiladores transformam o seu código numa árvore e a percorrem para gerar instruções.

## Por níveis

Há também a visita **em largura**: a raiz, depois todos do nível 1, depois do 2. Para ela, a recursão não ajuda; use uma fila. Tire um nó, visite-o e ponha os filhos no fim da fila.

?? Você recebe só a visita em pré-ordem de uma árvore binária: A, B, C. Dá para saber o formato dela?
== Não. A com filhos B e C produz A, B, C; A com filho B, que tem filho C, também. Uma ordem só não basta.
== Com a pré-ordem **e** a em ordem, dá: a primeira diz quem é a raiz, e a segunda diz quem fica de cada lado dela. Isso cai muito em prova.

? Quantas ligações tem uma árvore com 50 nós?
+ 49
- 50
- 51
- 25
= Cada nó, menos a raiz, tem exatamente uma ligação para o pai.
? Para apagar uma pasta e tudo o que há dentro dela, qual percurso é o natural?
+ Pós-ordem
- Pré-ordem
- Em ordem
- Por níveis, de cima para baixo
= É preciso apagar o conteúdo antes da própria pasta: filhos primeiro, pai por último.
? Uma árvore binária tem raiz 8, filho esquerdo 3 e filho direito 10; o 3 tem filho direito 6. Qual é a visita em ordem?
+ 3, 6, 8, 10
- 8, 3, 6, 10
- 6, 3, 10, 8
- 3, 8, 6, 10
= Esquerda inteira (3 e, à direita dele, 6), depois a raiz 8, depois a direita 10.

# Árvores de busca
> Árvores
A busca binária é rápida, mas num vetor cada inserção custa O(n). A lista encadeada insere rápido, mas não permite pular para o meio. A **árvore binária de busca** junta os dois mundos.

## A regra

Para **todo** nó: o que está à esquerda é menor, o que está à direita é maior. Vale para a subárvore inteira, e não só para os filhos diretos.

@arvore

Procurar é seguir placas. Quero o 40 e estou no 50? Vou para a esquerda, e metade da árvore deixou de importar.

```python rodar
class No:
    def __init__(self, valor):
        self.valor = valor
        self.esq = None
        self.dir = None

def inserir(no, valor):
    if no is None:
        return No(valor)
    if valor < no.valor:
        no.esq = inserir(no.esq, valor)
    elif valor > no.valor:
        no.dir = inserir(no.dir, valor)
    return no

def buscar(no, valor):
    caminho = []
    while no is not None:
        caminho.append(no.valor)
        if valor == no.valor:
            return caminho
        no = no.esq if valor < no.valor else no.dir
    caminho.append("não achou")
    return caminho

raiz = None
for v in [50, 30, 70, 20, 40, 60, 80]:
    raiz = inserir(raiz, v)
print(buscar(raiz, 40))
print(buscar(raiz, 65))
```

A inserção é uma busca que falhou: o lugar onde a procura caiu no vazio é onde o novo valor deveria estar.

## Menor, maior e em ordem

O menor valor está indo sempre para a esquerda; o maior, sempre para a direita. E a visita em ordem devolve todos em sequência crescente. É isso que a tabela hash não faz: com a árvore dá para pedir "o próximo depois de 45" ou "todos entre 30 e 60".

## Remover: três casos

1. **Folha:** é só tirar.
2. **Um filho:** o filho sobe para o lugar dele.
3. **Dois filhos:** o lugar tem de ser ocupado por alguém maior que toda a esquerda e menor que toda a direita. Esse alguém é o **sucessor**: o menor valor da subárvore direita.

```passos Remover o 50, que tem dois filhos
        50
      /    \
    30      70
   /  \    /  \
  20  40  60   80
> O 50 tem dois filhos. Quem pode ficar no lugar dele?
---
        50
      /    \
    30      70
   /  \    /  \
  20  40 [60]  80
> O menor da direita: 60. Ele é maior que toda a esquerda e menor que o resto da direita.
---
        60
      /    \
    30      70
   /  \       \
  20  40       80
> O 60 sobe, e o lugar antigo dele, uma folha, é removido. A regra continua valendo.
```

## O dia ruim

Tudo custa proporcional à **altura**. Com a árvore cheia, a altura é perto de log₂ n: um milhão de itens, vinte passos. Mas insira valores já em ordem e veja.

```python rodar
class No:
    def __init__(self, valor):
        self.valor = valor
        self.esq = None
        self.dir = None

def altura_com(valores):
    raiz = No(valores[0])
    maior = 0
    for v in valores[1:]:
        no = raiz
        nivel = 1
        while True:
            lado = no.esq if v < no.valor else no.dir
            if lado is None:
                if v < no.valor:
                    no.esq = No(v)
                else:
                    no.dir = No(v)
                break
            no = lado
            nivel += 1
        maior = max(maior, nivel)
    return maior

em_ordem = list(range(1, 128))
print("em ordem:", altura_com(em_ordem))

meio = []
def do_meio(a, b):
    if a <= b:
        m = (a + b) // 2
        meio.append(m)
        do_meio(a, m - 1)
        do_meio(m + 1, b)
do_meio(1, 127)
print("do meio para as pontas:", altura_com(meio))
```

Os mesmos 127 valores: altura 126 num caso, 6 no outro. Inserir em ordem transforma a árvore numa lista encadeada, e dados reais (datas, códigos, nomes de uma planilha) chegam em ordem o tempo todo. A próxima aula mostra como a árvore se conserta sozinha.

?? Alguém verifica se uma árvore é de busca olhando, em cada nó, se o filho esquerdo é menor e o direito é maior. Por que isso está errado?
== Raiz 10, filho esquerdo 5, e o 5 com filho direito 20. Cada par pai e filho parece certo, mas o 20 está à esquerda do 10.
== O certo é passar limites para baixo: ao descer à esquerda do 10, tudo tem de ser menor que 10. Outra saída é visitar em ordem e conferir se a sequência cresce.

? Inserem-se 40, 20, 60, 30 numa árvore de busca vazia. Onde fica o 30?
+ À direita do 20
- À esquerda do 60
- À esquerda do 20
- À direita do 40
= 30 é menor que 40, então vai para a esquerda, onde está o 20. É maior que 20, então fica à direita dele.
? Em uma árvore de busca com n valores inseridos em ordem crescente, quanto custa a busca no pior caso?
+ O(n)
- O(log n)
- O(1)
- O(n log n)
= Cada valor vira filho direito do anterior. A árvore fica com a forma de uma lista.
? Ao remover um nó com dois filhos, quem pode ocupar o lugar dele?
+ O menor valor da subárvore direita
- O maior valor da subárvore direita
- O filho esquerdo, sempre
- Qualquer folha
= Ele é maior que tudo à esquerda e menor que todo o resto da direita, então a regra continua valendo.

# Árvores que se equilibram
> Balanceamento, Árvores B
Uma árvore de busca só é rápida se for baixa. As árvores **balanceadas** garantem isso: depois de cada inserção ou remoção, conferem se algum lado cresceu demais e se rearrumam.

## O que é estar equilibrada

Na árvore **AVL** (as iniciais dos dois criadores, Adelson-Velsky e Landis, de 1962), a altura dos dois lados de cada nó pode diferir em no máximo 1. A diferença se chama **fator de balanceamento**. Se chegar a 2, a árvore gira.

## Rotação

A rotação sobe um nó e desce outro **sem quebrar a regra da ordem**, mudando só três ponteiros.

```passos Rotação à esquerda
  10
    \
     20
       \
        30
> Inserimos 10, 20 e 30. O nó 10 tem altura 0 à esquerda e 2 à direita: desequilibrou.
---
     20
    /  \
  10    30
> O 20 sobe, o 10 desce para a esquerda. A visita em ordem continua 10, 20, 30.
```

E se o 20 já tivesse um filho esquerdo, digamos 15? Ele é maior que 10 e menor que 20, então passa a ser o filho direito do 10. Tudo se encaixa.

## O caso em joelho

Inserindo 10, 30 e 20, a forma é um joelho: direita, depois esquerda. Uma rotação simples só troca o problema de lado. São precisas duas: primeiro endireitar o joelho, depois girar.

```passos Rotação dupla
  10
    \
     30
    /
  20
> O joelho: 10 vai à direita, 30 vai à esquerda.
---
  10
    \
     20
       \
        30
> Primeira rotação, no 30: o joelho virou uma linha reta.
---
     20
    /  \
  10    30
> Segunda rotação, no 10. Equilibrada.
```

São quatro situações: duas retas (uma rotação) e dois joelhos (duas rotações).

```python rodar
class No:
    def __init__(self, v):
        self.v = v
        self.esq = None
        self.dir = None
        self.alt = 0

def alt(n):
    return -1 if n is None else n.alt

def acertar(n):
    n.alt = 1 + max(alt(n.esq), alt(n.dir))

def girar_esq(n):
    novo = n.dir
    n.dir = novo.esq
    novo.esq = n
    acertar(n)
    acertar(novo)
    return novo

def girar_dir(n):
    novo = n.esq
    n.esq = novo.dir
    novo.dir = n
    acertar(n)
    acertar(novo)
    return novo

def inserir(n, v):
    if n is None:
        return No(v)
    if v < n.v:
        n.esq = inserir(n.esq, v)
    else:
        n.dir = inserir(n.dir, v)
    acertar(n)
    dif = alt(n.esq) - alt(n.dir)
    if dif > 1:
        if alt(n.esq.esq) < alt(n.esq.dir):
            n.esq = girar_esq(n.esq)
        return girar_dir(n)
    if dif < -1:
        if alt(n.dir.dir) < alt(n.dir.esq):
            n.dir = girar_dir(n.dir)
        return girar_esq(n)
    return n

raiz = None
for v in range(1, 128):
    raiz = inserir(raiz, v)
print("127 valores em ordem, altura:", raiz.alt)
print("raiz:", raiz.v)
```

Os mesmos valores em ordem que davam altura 126 agora dão 6.

## Rubro-negra

A AVL é rigorosa e faz muitas rotações. A **árvore rubro-negra** pinta os nós de vermelho ou preto e segue regras de cor que permitem um desequilíbrio maior: o caminho mais longo tem no máximo o dobro do mais curto. Busca um pouco mais devagar, insere e remove com menos rotações. É a escolha do TreeMap do Java e do map do C++.

## Árvore B: pensada para o disco

Um banco de dados não cabe na memória, e cada leitura do disco custa milhares de vezes mais que uma comparação. A **árvore B** resolve engordando os nós: cada um guarda centenas de chaves e tem centenas de filhos, do tamanho exato de um bloco do disco.

```texto
              [ 100 | 200 ]
            /       |       \
[ 10|40|70 ]   [120|150]   [230|260|290]
```

Com 200 filhos por nó, três níveis alcançam 8 milhões de registros. Achar um cliente entre milhões exige três ou quatro leituras. Todo índice que você cria num banco como PostgreSQL ou MySQL é, na prática, uma variação dela, a B+, que guarda os dados só nas folhas e as liga em sequência para consultas por faixa.

?? Se uma tabela hash busca em O(1) e a árvore em O(log n), por que os bancos usam árvores nos índices?
== Porque consultas pedem faixas e ordem: vendas de março, os dez maiores, nomes que começam com "An". A árvore responde a isso seguindo as folhas; o hash teria de olhar tudo.
== E log n com base 200 é um número minúsculo. A diferença para O(1) quase desaparece.

? Em uma árvore AVL, qual é a maior diferença de altura permitida entre os lados de um nó?
+ 1
- 0
- 2
- log n
= Exigir 0 seria impossível para a maioria das quantidades. Com diferença 2, acontece a rotação.
? Inserindo 30, 20 e 10 numa AVL vazia, qual valor fica na raiz?
+ 20
- 30
- 10
- Depende da ordem de remoção
= Forma-se uma linha reta à esquerda. Uma rotação à direita sobe o valor do meio.
? Por que a árvore B tem nós com muitas chaves?
+ Para fazer poucas leituras de disco
- Para não precisar comparar chaves
- Para dispensar o balanceamento
- Para guardar as chaves fora de ordem
= Cada nó é lido de uma vez. Quanto mais filhos por nó, menos níveis, e cada nível é uma ida ao disco.

# Heap e fila de prioridade
> Heap
No pronto-socorro, a ordem de chegada não decide: o mais grave passa na frente. Uma **fila de prioridade** entrega sempre o item mais urgente, e o **heap** é o jeito mais usado de construí-la.

Manter tudo ordenado resolveria, mas é trabalho demais. Só precisamos saber quem é o primeiro. O heap faz exatamente esse mínimo.

## As duas regras

- **Forma:** é uma árvore binária completa. Todos os níveis cheios, menos o último, que enche da esquerda para a direita.
- **Ordem:** no heap mínimo, todo pai é menor ou igual aos filhos. No máximo, maior ou igual.

A consequência é que o menor está sempre na raiz. Entre irmãos não há regra nenhuma: o heap é só meio ordenado, e aí está sua economia.

## Uma árvore sem ponteiros

Como a forma não tem buracos, ela cabe num vetor, nível por nível.

```texto
            2
         /     \
        5       3
       / \     /
      9   6   8

vetor:   [ 2, 5, 3, 9, 6, 8 ]
posição:   0  1  2  3  4  5
```

$ filhos de i: 2i + 1 e 2i + 2        pai de i: (i − 1) ÷ 2

Uma conta no lugar de um ponteiro: menos memória, e tudo vizinho na cache.

## Inserir: subir

O novo entra no fim, para manter a forma. Depois troca de lugar com o pai enquanto for menor que ele.

```passos Inserir 1
[ 2, 5, 3, 9, 6, 8, 1 ]
> O 1 entra na posição 6. O pai é (6 - 1) ÷ 2 = 2, com valor 3.
---
[ 2, 5, 1, 9, 6, 8, 3 ]
> 1 é menor que 3: trocam. Agora o 1 está na posição 2 e o pai é a raiz.
---
[ 1, 5, 2, 9, 6, 8, 3 ]
> 1 é menor que 2: trocam. Chegou ao topo.
```

## Remover o menor: descer

A raiz sai. O **último** item vai para o lugar dela, mantendo a forma, e desce trocando com o **menor** dos filhos até caber.

```python rodar
def inserir(h, x):
    h.append(x)
    i = len(h) - 1
    while i > 0 and h[i] < h[(i - 1) // 2]:
        pai = (i - 1) // 2
        h[i], h[pai] = h[pai], h[i]
        i = pai

def remover(h):
    menor = h[0]
    ultimo = h.pop()
    if h:
        h[0] = ultimo
        i = 0
        while True:
            m = i
            for f in [2 * i + 1, 2 * i + 2]:
                if f < len(h) and h[f] < h[m]:
                    m = f
            if m == i:
                break
            h[i], h[m] = h[m], h[i]
            i = m
    return menor

h = []
for x in [9, 4, 7, 1, 8, 2]:
    inserir(h, x)
print("vetor:", h)
saida = []
while h:
    saida.append(remover(h))
print("saindo:", saida)
```

As duas operações percorrem no máximo a altura da árvore: O(log n). Olhar o menor é O(1). E veja o bônus: colocar tudo e tirar tudo devolve os itens em ordem. É o **heapsort**, que ordena em O(n log n) sem memória extra.

## Onde ele aparece

- **Sistema operacional:** escolher o próximo processo a rodar.
- **Mapas:** o algoritmo de Dijkstra sempre expande o ponto mais próximo.
- **Simulações:** qual evento acontece primeiro.
- **Os k maiores:** entre um bilhão de vendas, quais são as dez maiores? Mantenha um heap **mínimo** com dez itens. A cada venda, compare com a raiz, a menor das dez; se for maior, substitua. Só dez números na memória.

Em Python, o módulo `heapq` já traz tudo pronto sobre uma lista comum. Em Java, é a classe PriorityQueue.

?? Num heap mínimo, onde pode estar o **maior** valor?
== Em qualquer folha. Ele não pode ter filhos, porque os filhos teriam de ser maiores que ele. Como metade dos nós são folhas, achar o maior exige olhar n/2 itens.
== Se você precisa do menor e do maior toda hora, o heap comum não é a estrutura certa. Uma árvore balanceada entrega os dois.

? No vetor de um heap, quais são os filhos do item da posição 4?
+ 9 e 10
- 8 e 9
- 5 e 6
- 2 e 3
= 2 × 4 + 1 = 9 e 2 × 4 + 2 = 10, contando as posições a partir de zero.
? Qual destes vetores é um heap mínimo?
+ [1, 4, 2, 9, 5, 3]
- [1, 4, 2, 3, 5, 9]
- [2, 1, 3, 4, 5, 6]
- [1, 3, 5, 4, 2, 6]
= Confira cada pai com os filhos. No segundo, 4 é pai de 3. No terceiro, 2 é pai de 1. No quarto, 3 é pai de 2.
? Ao remover a raiz, quem vai para o lugar dela antes de descer?
+ O último item do vetor
- O menor dos filhos
- O maior item do heap
- O segundo item inserido
= Assim a árvore continua completa, sem buracos. Depois ele desce até a regra de ordem valer.

# Escolher a estrutura certa
> Hash, Árvores, Vetor, Fila, Heap
Você já conhece as peças. Falta a parte que o trabalho de verdade cobra: diante de um problema, qual usar? A resposta quase nunca é decorar uma tabela, e sim fazer as perguntas certas.

## As quatro perguntas

1. **O que vou fazer mais vezes?** Ler, inserir, procurar, tirar o menor? Otimize a operação frequente, não a rara.
2. **A ordem importa?** De chegada, crescente, nenhuma?
3. **Procuro por quê?** Por posição, por chave exata, por faixa, por prioridade?
4. **Quantos itens?** Com 50, qualquer coisa serve, e a mais simples é a melhor.

## O mapa das estruturas

| Estrutura | Ponto forte | Ponto fraco |
|---|---|---|
| Vetor | acesso por posição O(1), ótimo com a cache | inserir no começo O(n) |
| Lista encadeada | inserir onde já se está O(1) | não pula para o meio |
| Pilha | desfazer, recursão, análise de texto | só vê o topo |
| Fila | atender por ordem de chegada | só vê a frente |
| Tabela hash | procurar por chave O(1) em média | não tem ordem |
| Árvore balanceada | ordem, faixas, menor e maior O(log n) | mais lenta que hash numa busca exata |
| Heap | sempre o mais urgente O(log n) | procurar outro item é O(n) |

## Estudo de caso 1: palavras repetidas

Dado um texto, quais palavras aparecem mais de uma vez? A solução direta compara cada palavra com todas as outras: O(n²). Com um conjunto, uma passada basta.

```python rodar
texto = "o robo viu a linha e o robo seguiu a linha"
vistas = set()
repetidas = set()
for p in texto.split():
    if p in vistas:
        repetidas.add(p)
    vistas.add(p)
print(sorted(repetidas))
```

Num livro de 100 mil palavras, são 100 mil consultas em vez de 5 bilhões de comparações. Trocar memória por tempo é a negociação mais comum da computação.

## Estudo de caso 2: placar ao vivo

Um campeonato precisa atualizar a pontuação de uma equipe e mostrar a classificação. Duas necessidades, duas estruturas trabalhando juntas: um dicionário para achar a equipe pelo nome e uma ordenação na hora de mostrar.

```python rodar
pontos = {}
def marcar(equipe, p):
    pontos[equipe] = pontos.get(equipe, 0) + p

for equipe, p in [("Faísca", 30), ("Trovão", 45), ("Faísca", 25), ("Cometa", 40)]:
    marcar(equipe, p)

ordem = sorted(pontos, key=lambda e: -pontos[e])
for i, e in enumerate(ordem):
    print(i + 1, e, pontos[e])
```

Se houvesse milhões de equipes e a tela pedisse o topo a cada segundo, ordenar tudo sempre seria caro, e valeria manter uma árvore ordenada ao lado do dicionário.

## Estudo de caso 3: cache que esquece

Um navegador guarda as últimas imagens vistas. Quando enche, apaga a que está **há mais tempo sem uso**. É preciso achar pela chave, rápido, e também saber quem é a mais antiga. A solução famosa, chamada **LRU**, combina uma tabela hash com uma lista duplamente encadeada: o hash leva direto ao nó, e a lista mantém a ordem de uso. Usou? O nó vai para a frente. Encheu? Sai o do fim. Tudo em O(1).

Guarde a lição: estruturas se combinam. Quando nenhuma atende sozinha, duas simples costumam resolver.

## Erros de julgamento comuns

- **Otimizar sem medir.** Descubra primeiro onde o programa gasta tempo. Costuma ser num lugar surpreendente.
- **Escolher a mais sofisticada.** Uma lista ordenada de 200 itens não precisa virar árvore rubro-negra.
- **Escrever a sua em produção.** As bibliotecas das linguagens são testadas por milhões de pessoas. Faça a sua para aprender; no trabalho, use a pronta.
- **`x in lista` dentro de um laço.** Cada `in` percorre a lista toda. Troque por um conjunto antes do laço e o programa sai de O(n²) para O(n).

?? Um aplicativo de transporte precisa achar o carro livre mais próximo de cada passageiro. Um heap por distância resolve?
== Só em parte. A distância depende do passageiro, então um heap montado para um não serve ao próximo.
== O que se usa é dividir o mapa em quadrados e guardar, numa tabela hash, os carros de cada um. Procura-se no quadrado do passageiro e nos vizinhos. Dados de posição têm estruturas próprias, como a quadtree.

? Um sistema recebe milhares de consultas por CPF exato e nunca lista em ordem. Qual estrutura escolher?
+ Tabela hash
- Heap mínimo
- Lista encadeada
- Pilha
= Busca por chave exata, sem necessidade de ordem, é o caso ideal do hash: O(1) em média.
? Que combinação permite uma cache LRU com tudo em O(1)?
+ Tabela hash com lista duplamente encadeada
- Duas pilhas
- Vetor ordenado com busca binária
- Heap com fila
= O hash encontra o nó sem percorrer, e a lista dupla permite tirá-lo do lugar e levá-lo para a frente mexendo em poucos ponteiros.
? Um laço de n voltas faz, em cada uma, if x in lista, com n itens na lista. Qual é o custo total e a melhora mais simples?
+ O(n²); trocar a lista por um conjunto
- O(n); não há o que melhorar
- O(log n); ordenar a lista antes
- O(n²); trocar a lista toda por uma pilha
= Cada in percorre a lista. Num conjunto, a consulta custa O(1) em média, e o total cai para O(n).

# Trie: a árvore das palavras @11
Você digita "prog" e o celular oferece "programa", "progresso", "programação". Ele não percorreu o dicionário inteiro. Andou quatro passos em uma árvore em que cada galho é uma **letra**.

## Como é

Na **trie** (de *retrieval*, recuperação), a palavra não está em um nó: ela é o **caminho** da raiz até ele. "casa" e "caso" dividem c-a-s e só se separam no fim. Uma marca diz "aqui termina uma palavra", para que "cas" não seja confundido com uma.

```python rodar
class Trie:
    def __init__(self): self.raiz = {}
    def inserir(self, palavra):
        no = self.raiz
        for letra in palavra: no = no.setdefault(letra, {})
        no["$"] = True
    def descer(self, prefixo):
        no = self.raiz
        for letra in prefixo:
            if letra not in no: return None
            no = no[letra]
        return no
    def completar(self, prefixo):
        achadas, pilha = [], [(self.descer(prefixo), prefixo)]
        while pilha:
            no, texto = pilha.pop()
            if no is None: continue
            for letra in sorted(no, reverse=True):
                if letra == "$": achadas.append(texto)
                else: pilha.append((no[letra], texto + letra))
        return achadas
t = Trie()
for p in "robo robotica roda rodar motor motorista sensor sensato rota".split(): t.inserir(p)
print("rob ->", t.completar("rob"))
print("ro  ->", t.completar("ro"))
print("sen ->", t.completar("sen"))
print("xyz ->", t.completar("xyz"))
```

O custo de achar depende do **tamanho da palavra**, e não da quantidade de palavras. Dez letras são dez passos, com mil ou dez milhões guardadas.

## Comparar com as outras

```classificar Que estrutura escolher?
Trie: completar o que a pessoa digita; achar o prefixo mais longo que serve; todas as palavras que começam com "pre"
Hash: saber se a palavra exata existe; contar quantas vezes cada uma aparece
Árvore de busca: listar em ordem os valores entre 10 e 20; achar o próximo valor maior
```

O preço da trie é a **memória**: um nó por letra. A versão comprimida (*radix tree*) junta em um só os trechos sem bifurcação: "sens" vira um galho único. Com vocabulários grandes, em que a maior parte das palavras tem finais solitários, a economia é enorme.

## Os roteadores usam

Cada pacote que passa por um roteador precisa achar a rota cujo prefixo **mais longo** combina com o endereço. É uma trie de bits:

```python rodar
rotas = {"11000000": "saída A (geral)", "1100000010101000": "saída B (rede interna)", "110000001010100000000001": "saída C (laboratório)"}
def rota(bits):
    melhor = "saída padrão"
    for n in range(1, len(bits) + 1):
        if bits[:n] in rotas: melhor = rotas[bits[:n]]
    return melhor
def bits(ip): return "".join("{:08b}".format(int(p)) for p in ip.split("."))
for ip in ["192.168.1.20", "192.168.7.3", "192.0.2.1", "8.8.8.8"]:
    print(ip + " " * (15 - len(ip)), rota(bits(ip)))
```

## Remover

Apague a marca de fim. Depois, volte apagando os nós que ficaram sem filhos e sem marca. Ao remover "robotica", os nós de "robo" continuam, porque ali ainda termina outra palavra.

```ordenar texto Inserir "roda" em uma trie que já tem "robo"
Começar na raiz
Descer por r, que já existe
Descer por o, que já existe
Criar o nó d, que não existia
Criar o nó a
Marcar o fim da palavra
```

?? Um corretor precisa aceitar um erro: "robp" deveria achar "robo". Como a trie ajuda?
== Percorra guardando quantos erros já cometeu. Se passou do limite, abandone o galho **inteiro** de uma vez.
== É muito melhor que comparar com cada palavra, porque milhares são descartadas no primeiro desvio.

? Em uma trie, buscar uma palavra custa proporcionalmente
+ ao tamanho da palavra
- ao número de palavras guardadas
- ao quadrado das letras
- à ordem alfabética
= Anda-se uma letra por vez.
? A marca de fim de palavra existe para
+ distinguir palavras guardadas de simples prefixos
- economizar memória
- ordenar as letras
- apagar nós
= "rob" é caminho, mas não foi guardada como palavra.
? A operação em que a trie se destaca é
+ encontrar tudo que começa com um prefixo
- somar números
- achar o menor elemento
- inverter uma lista
= Basta descer pelo prefixo e percorrer o que há abaixo.

# União e busca: quem está com quem @12
Mil computadores, cabos sendo ligados um a um. A toda hora perguntam: "o 12 e o 857 já estão na mesma rede?". Percorrer o grafo a cada pergunta é lento. Existe uma estrutura de **duas linhas** que responde quase na hora.

## Representantes

Cada grupo tem um **chefe**. Dois elementos estão juntos se têm o mesmo chefe. Guarda-se só um vetor: `pai[x]`. O chefe é quem é pai de si mesmo.

- **buscar(x):** suba de pai em pai até o chefe.
- **unir(a, b):** o chefe de um passa a ter como pai o chefe do outro.

```python rodar
class Grupos:
    def __init__(self, n):
        self.pai, self.tam, self.quantos = list(range(n)), [1] * n, n
    def buscar(self, x):
        while self.pai[x] != x:
            self.pai[x] = self.pai[self.pai[x]]          # encurta o caminho enquanto sobe
            x = self.pai[x]
        return x
    def unir(self, a, b):
        a, b = self.buscar(a), self.buscar(b)
        if a == b: return False
        if self.tam[a] < self.tam[b]: a, b = b, a        # o menor entra no maior
        self.pai[b] = a
        self.tam[a] += self.tam[b]
        self.quantos -= 1
        return True
g = Grupos(8)
for a, b in [(0, 1), (2, 3), (1, 3), (4, 5), (0, 2)]:
    print("ligar", a, b, "->", "uniu" if g.unir(a, b) else "já estavam juntos", "| grupos:", g.quantos)
print("0 e 3 juntos?", g.buscar(0) == g.buscar(3), "| 0 e 4 juntos?", g.buscar(0) == g.buscar(4))
```

## Os dois truques

Sem cuidado, a árvore vira uma fila comprida. Duas ideias pequenas resolvem:

- **União por tamanho:** a árvore menor entra embaixo da maior.
- **Compressão de caminho:** ao subir, aponte os nós para mais perto do chefe.

Juntas, o custo por operação fica proporcional ao inverso da função de Ackermann, que não passa de **4** para qualquer quantidade que caiba no universo. Na prática, constante.

## Para que serve

```ligar O problema e quem são os grupos
árvore geradora mínima (Kruskal) = pedaços de rede já ligados
pintar com o balde = pontos vizinhos da mesma cor
amigos de amigos = pessoas ligadas por alguma corrente
labirinto gerado ao acaso = salas que já se alcançam
```

Um labirinto perfeito sai em poucas linhas: derrube paredes ao acaso, **só** se elas separam grupos diferentes. No fim, há exatamente um caminho entre quaisquer dois pontos.

```python rodar
import random
random.seed(12)
L, C = 6, 14
pai = list(range(L * C))
def chefe(x):
    while pai[x] != x: x = pai[x]
    return x
paredes = [(l * C + c, l * C + c + 1) for l in range(L) for c in range(C - 1)] + [(l * C + c, l * C + C + c) for l in range(L - 1) for c in range(C)]
for i in range(len(paredes) - 1, 0, -1):
    j = random.randint(0, i)
    paredes[i], paredes[j] = paredes[j], paredes[i]
abertas = set()
for a, b in paredes:
    if chefe(a) != chefe(b):
        pai[chefe(a)] = chefe(b)
        abertas.add((a, b))
print("+" + "--+" * C)
for l in range(L):
    print("|" + "".join("  " + (" " if (l * C + c, l * C + c + 1) in abertas else "|") for c in range(C)))
    print("+" + "".join(("  " if (l * C + c, l * C + C + c) in abertas else "--") + "+" for c in range(C)))
```

## O que ela não faz

Ela só **junta**. Separar um grupo depois é difícil, porque a estrutura não guarda quais ligações existiam. E ela não diz **qual** é o caminho entre dois elementos: só que ele existe.

```classificar A união e busca serve?
Serve: descobrir se um cabo novo fecha um ciclo; contar grupos enquanto as ligações chegam; saber se dois pontos estão conectados
Não serve: achar o caminho mais curto; tirar uma ligação e ver se continuam juntos; listar os vizinhos de um ponto
```

?? Em um jogo, pontes só **caem**, e é preciso saber se duas ilhas ainda se ligam. A estrutura não sabe separar. Há saída?
== Se todas as quedas são conhecidas de antemão, percorra o tempo **de trás para a frente**: a queda vira uma união.
== É um truque clássico: quando uma operação é difícil, veja se o problema ao contrário é fácil.

? Dois elementos pertencem ao mesmo grupo quando
+ têm o mesmo representante
- são números vizinhos
- foram inseridos juntos na estrutura
- têm o mesmo tamanho
= Compara-se o resultado da busca dos dois.
? A compressão de caminho
+ aproxima os nós do representante durante a busca
- diminui o número de elementos
- separa os grupos
- ordena os elementos
= As próximas buscas ficam mais curtas.
? A união e busca NÃO permite, de forma simples,
+ separar um grupo que já foi unido
- saber se dois elementos estão juntos
- contar os grupos
- juntar dois grupos
= Ela não guarda por que os elementos foram unidos.

# Respostas quase certas: filtro de Bloom @13
Um navegador precisa conferir se um endereço está em uma lista de milhões de sites perigosos. Guardar a lista inteira no celular? Perguntar pela internet a cada página? Há uma terceira saída: uma estrutura minúscula que às vezes **se engana**, sempre para o mesmo lado.

## A ideia de 1970

Burton Bloom usou um vetor de bits, todos em zero, e algumas funções hash. Para **guardar** uma palavra, calcule os hashes e ligue aqueles bits. Para **consultar**, veja se estão todos ligados.

- Algum está apagado? A palavra **com certeza** não está.
- Todos ligados? **Provavelmente** está. Outras palavras podem ter ligado aqueles bits.

Nunca há falso negativo. Esse é o trunfo.

```python rodar
import math
class Bloom:
    def __init__(self, bits, k): self.v, self.m, self.k = bytearray(bits // 8 + 1), bits, k
    def posicoes(self, texto):
        a, b = 2166136261, 5381
        for c in texto:
            a = ((a ^ ord(c)) * 16777619) & 0xFFFFFFFF
            b = (b * 33 + ord(c)) & 0xFFFFFFFF
        return [((a ^ (a >> 13)) + i * (b | 1)) % self.m for i in range(self.k)]
    def guardar(self, t):
        for p in self.posicoes(t): self.v[p // 8] |= 1 << p % 8
    def talvez(self, t): return all(self.v[p // 8] >> p % 8 & 1 for p in self.posicoes(t))
n = 1000
for bits_por_item in [4, 8, 12]:
    f = Bloom(n * bits_por_item, max(1, round(bits_por_item * 0.693)))
    for i in range(n): f.guardar("perigoso%d.com" % i)
    perdidos = sum(not f.talvez("perigoso%d.com" % i) for i in range(n))
    enganos = sum(f.talvez("bom%d.org" % i) for i in range(3000))
    print("%2d bits por item: %5d bytes, perdidos %d, alarmes falsos %.1f%%" % (bits_por_item, len(f.v), perdidos, enganos / 30))
```

Mil endereços de uns 15 letras ocupariam 15 mil bytes. O filtro usa mil, erra uns 2% e **nunca** deixa passar um perigoso.

## Como se usa

Ele fica **na frente** da consulta cara:

```ordenar texto O navegador confere um endereço
Calcular os hashes do endereço
Olhar os bits no filtro local
Se algum está apagado, abrir a página: não está na lista
Se todos estão ligados, perguntar ao servidor
Bloquear só se o servidor confirmar
```

98% das páginas boas nem geram uma pergunta. O engano custa só uma consulta a mais.

Bancos de dados fazem igual: antes de ler um arquivo do disco, perguntam ao filtro se a chave **poderia** estar lá.

## Não dá para apagar

Desligar os bits de uma palavra poderia desligar os de outra. Existem variantes com **contadores** no lugar de bits, que ocupam mais.

## Outras respostas aproximadas

```ligar A estrutura e o que ela estima
filtro de Bloom = se um item já foi visto
HyperLogLog = quantos itens diferentes passaram
Count-Min = quantas vezes cada item apareceu
amostra de reservatório = um sorteio justo de uma fila sem fim
```

O HyperLogLog conta bilhões de visitantes distintos com 12 KB e uns 2% de erro. A contagem exata exigiria guardar todos.

```classificar Pode aceitar uma resposta aproximada?
Sim: quantas pessoas viram o vídeo; este artigo já foi recomendado a ela?; as palavras mais buscadas hoje
Não: o saldo da conta; se o assento já foi vendido; a dose de um remédio
```

?? Um site usa o filtro para dizer "este nome de usuário já existe". Um engano aqui faz o quê?
== Recusa um nome que está livre. É chato, mas não quebra nada.
== Nunca aceita um repetido, porque não há falso negativo. Antes de escolher, pergunte sempre **para que lado** o erro cai.

? Um filtro de Bloom pode responder errado dizendo que
+ um item está presente quando não está
- um item está ausente quando está
- a lista está vazia
- o item é repetido duas vezes
= Só existem falsos positivos.
? Se um dos bits consultados está apagado, conclui-se que
+ o item com certeza não foi guardado
- o item talvez esteja lá
- o filtro está quebrado
- é preciso apagar tudo
= Guardar teria ligado todos os bits dele.
? A principal vantagem dessas estruturas aproximadas é
+ usar muito menos memória, com erro conhecido
- dar a resposta exata mais rápido
- dispensar funções hash
- permitir apagar itens com facilidade
= Troca-se um pouco de certeza por muito espaço.
