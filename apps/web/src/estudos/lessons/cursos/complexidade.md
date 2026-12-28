mercado: "Qual é a complexidade disso?" é a pergunta clássica das entrevistas técnicas. Responda com o porquê, diga o gasto de memória e proponha uma melhora.
referencias:
- Cormen e outros. **Algoritmos: teoria e prática**, partes 1, 2 e 4.
- Paulo Feofiloff. [Análise de algoritmos](https://www.ime.usp.br/~pf/analise_de_algoritmos/), notas de aula do IME-USP, em português.
- Jon Kleinberg e Éva Tardos. **Algorithm Design**. Ótimo para guloso e programação dinâmica.
- [Sorting Algorithms Animations](https://www.toptal.com/developers/sorting-algorithms), para ver as ordenações lado a lado.

# Por que contar passos
> Laços
Dois programas resolvem o mesmo problema. Qual é o mais rápido? A resposta tentadora é cronometrar. Mas o cronômetro mede o computador, a linguagem, os programas abertos e até a temperatura do processador. Queremos medir **o algoritmo**.

## Contar em vez de cronometrar

Em vez de segundos, contamos **passos**: comparações, somas, atribuições. E, em vez de um número fixo, procuramos uma fórmula em função do tamanho da entrada, que chamamos de n.

```python rodar
def tem_repetido(v):
    passos = 0
    for i in range(len(v)):
        for j in range(i + 1, len(v)):
            passos += 1
            if v[i] == v[j]:
                return True, passos
    return False, passos

for n in [10, 20, 40, 80]:
    print(n, tem_repetido(list(range(n))))
```

Veja as colunas: n dobra, e os passos quase quadruplicam. São 45, 190, 780, 3160. A fórmula é n(n - 1)/2. Nenhum computador mais rápido muda esse formato.

## Formato vale mais que velocidade

Compare um algoritmo que faz n² passos num computador excelente, de um bilhão de passos por segundo, com outro que faz 100 × n numa máquina cem vezes mais lenta.

| n | n² na máquina rápida | 100n na máquina lenta |
|---|---|---|
| 1.000 | 0,001 s | 0,01 s |
| 100.000 | 10 s | 1 s |
| 10.000.000 | 28 horas | 100 s |

Para entradas pequenas, o hardware ganha. Quando elas crescem, o algoritmo sempre vence. E os dados sempre crescem.

## Pior, melhor e médio

No exemplo acima, se os dois primeiros valores forem iguais, a função para no primeiro passo. Se não houver repetição, compara tudo. O mesmo algoritmo tem vários custos para o mesmo n:

- **Pior caso:** a entrada mais ingrata. É uma garantia: nunca será pior que isto.
- **Melhor caso:** a mais favorável. Quase não informa nada.
- **Caso médio:** a média sobre as entradas possíveis. É útil, mas exige supor como são os dados.

Quando alguém diz só "a complexidade é", costuma falar do pior caso. O controle de um avião precisa dele; um site pode viver bem com o médio.

## Como contar um laço

A receita prática:

1. Um comando simples vale 1.
2. Um laço vale o número de voltas vezes o custo do corpo.
3. Comandos em sequência somam.
4. Num `if`, conte o caminho mais caro.

```python
soma = 0                      # 1
for x in v:                   # n voltas
    soma += x                 #   1 cada
for x in v:                   # n voltas
    for y in v:               #   n voltas cada
        print(x, y)           #     1 cada
# total: 1 + n + n²
```

Com n = 1.000, isso dá 1.001.001. O n² responde por 99,9% do total. Guarde essa observação: ela é a porta da próxima aula.

## Custos escondidos

Nem toda linha vale 1. `x in lista` percorre a lista. `lista.insert(0, x)` empurra todos. Somar textos num laço copia o texto inteiro a cada vez. Uma única linha pode esconder um laço, e é aí que programas inocentes ficam lentos.

?? Um laço de n voltas faz `if x in vistos`, sendo `vistos` uma lista que ganha um item por volta. Quantos passos no total?
== Na volta 1, a lista tem 0 itens; na 2, tem 1; na última, n - 1. A soma 0 + 1 + … + (n - 1) dá n(n - 1)/2, a mesma fórmula do exemplo com dois laços.
== O segundo laço existe; só está escondido dentro do `in`. Com um conjunto no lugar da lista, o total cai para cerca de n.

? Um algoritmo faz n(n - 1)/2 comparações. Quantas são para n = 100?
+ 4950
- 5000
- 9900
- 10000
= 100 × 99 ÷ 2 = 4950.
? Por que contar passos é melhor que cronometrar para comparar algoritmos?
+ O resultado não depende da máquina e mostra como o custo cresce
- Contar passos é mais preciso em segundos
- O cronômetro só funciona em programas grandes
- Os passos são sempre iguais para qualquer entrada
= O tempo mistura algoritmo, linguagem e computador. A fórmula em n isola o que interessa.
? Um trecho tem um laço de n voltas e, depois dele, outro de n voltas. Qual é o total?
+ 2n
- n²
- n + 2
- 2ⁿ
= Laços em sequência somam. Só multiplicam quando um está dentro do outro.

# A notação O
> Notação O, Ordem de crescimento
A contagem exata, como 3n² + 5n + 20, diz mais do que precisamos. O que decide o futuro do programa é o **formato** do crescimento. A notação O guarda só ele.

## Duas simplificações

**Fique com o termo que cresce mais.** Para n = 1.000, 3n² vale 3 milhões, e 5n, 5 mil.

**Descarte a constante.** O 3 depende de como você conta os passos e de qual máquina usa. Sobra n². Dizemos que o algoritmo é O(n²), lido "ó de ene ao quadrado".

@crescimento

## A definição de verdade

f(n) é O(g(n)) se existem uma constante c e um ponto n₀ a partir do qual f nunca passa de c × g:

$ f(n) ≤ c · g(n)   para todo n ≥ n₀

Mostre que 3n² + 5n + 20 é O(n²). Para n ≥ 1, vale 5n ≤ 5n² e 20 ≤ 20n². Logo, a soma é no máximo 28n². Com c = 28 e n₀ = 1, está provado. Não era preciso achar a menor constante: basta existir uma.

```python rodar
f = lambda n: 3 * n * n + 5 * n + 20
for n in [1, 10, 100, 1000]:
    print(n, f(n), 28 * n * n, "razão f/n²:", round(f(n) / (n * n), 3))
```

A razão se aproxima de 3, a constante que descartamos. Isso confirma que o formato é n².

## As classes que você vai encontrar

| Classe | Nome | Exemplo | n = 1 milhão |
|---|---|---|---|
| O(1) | constante | ler v[i] | 1 |
| O(log n) | logarítmica | busca binária | 20 |
| O(n) | linear | achar o maior | 1 milhão |
| O(n log n) | quase linear | ordenar bem | 20 milhões |
| O(n²) | quadrática | comparar todos os pares | 1 trilhão |
| O(2ⁿ) | exponencial | testar todos os subconjuntos | impossível |
| O(n!) | fatorial | testar todas as ordens | impossível |

De um lado da tabela, problemas que o computador resolve sorrindo. Do outro, 60 itens já levariam séculos.

## De onde vem o log

Sempre que o problema é **cortado ao meio** a cada passo, aparece um logaritmo. log₂ n responde a: quantas vezes posso dividir n por 2 até chegar a 1? Para 1.000 são 10; para 1 bilhão, 30. É por isso que O(log n) é quase tão bom quanto constante.

## Os primos do O

O é um **teto**: "cresce no máximo assim". Por isso é correto, embora pouco útil, dizer que a busca linear é O(n²). Para mais precisão:

- **Ω (ômega)** é um piso: cresce no mínimo assim.
- **Θ (teta)** é teto e piso ao mesmo tempo: cresce exatamente nesse formato.

Achar o maior de uma lista é Θ(n): basta uma passada, e menos não dá, pois um item não olhado poderia ser o maior.

## O que o O não conta

Ele fala de n grande. Para listas de 20 itens, um O(n²) simples costuma vencer um O(n log n) sofisticado, e as ordenações das bibliotecas aproveitam isso: trocam de método em pedaços pequenos. O também não menciona memória, disco nem rede; analise esses custos à parte.

?? O(log₂ n) e O(log₁₀ n) são classes diferentes?
== Não. Trocar a base multiplica por uma constante: log₂ n é cerca de 3,32 × log₁₀ n. Como constantes são descartadas, escreve-se só O(log n).
== Já 2ⁿ e 3ⁿ são classes diferentes: a razão entre elas é 1,5ⁿ, que cresce sem parar.

? Qual é a classe de 7n + 4n log n + 100?
+ O(n log n)
- O(n)
- O(n²)
- O(100)
= n log n cresce mais que n e que a constante. Os coeficientes 7 e 4 são descartados.
? Um algoritmo O(n) leva 2 s para 1 milhão de itens. Quanto deve levar para 5 milhões?
+ Cerca de 10 s
- Cerca de 2 s
- Cerca de 50 s
- Cerca de 4 s
= No crescimento linear, 5 vezes mais dados levam cerca de 5 vezes mais tempo. Se fosse quadrático, seriam 25 vezes.
? O que Θ(n) afirma a mais do que O(n)?
+ Que o crescimento também não é menor que linear
- Que o algoritmo é mais rápido
- Que vale só para o melhor caso
- Que a constante é igual a 1
= O é só o teto. Θ garante teto e piso, ou seja, o formato exato.

# Ler a complexidade no código
> Laços, Busca
Com prática, você olha um trecho e diz a classe em segundos. Esta aula é um treino com os casos que mais aparecem e os que mais enganam.

## Laços aninhados, nem sempre n²

A regra é multiplicar as voltas. O erro comum é decidir pelo número de `for`, sem olhar os limites.

```python
for i in range(n):          # n voltas
    for j in range(10):     # 10 voltas: constante
        trabalho()
# O(n), não O(n²)
```

```python
for i in range(n):
    for j in range(m):      # outra variável
        trabalho()
# O(n × m)
```

Se a entrada tem dois tamanhos, a resposta também tem. Uma imagem com L linhas e C colunas custa O(L × C).

## Quem multiplica ou divide faz log

```python rodar
def voltas(n):
    i = 1
    total = 0
    while i < n:
        i = i * 2
        total += 1
    return total

for n in [10, 100, 1000, 1000000]:
    print(n, voltas(n))
```

Não importa se dobra ou corta ao meio: o número de voltas é logarítmico. Se um laço assim estiver dentro de um de n voltas, o total é O(n log n).

## O laço que parece quadrático e não é

Aqui há um `while` dentro de um `for`. Quadrático? Observe a variável `j`.

```python rodar
def maior_trecho(v, limite):
    """Maior trecho seguido com soma até o limite."""
    j = 0
    soma = 0
    melhor = 0
    passos = 0
    for i in range(len(v)):
        soma += v[i]
        passos += 1
        while soma > limite:
            soma -= v[j]
            j += 1
            passos += 1
        melhor = max(melhor, i - j + 1)
    return melhor, passos

v = [2, 1, 3, 4, 1, 1, 2, 5] * 100
print("tamanho", len(v), "resposta e passos:", maior_trecho(v, 9))
```

`j` nunca volta para trás. Somando **todas** as voltas do `for`, o `while` executa no máximo n vezes. O total é 2n passos: O(n). Essa técnica, a **janela deslizante**, transforma muitos problemas quadráticos em lineares.

```passos A janela desliza (limite 9)
[ 2  1  3 ] 4  1  1  2  5     soma 6
> A ponta direita avança enquanto couber.
---
[ 2  1  3  4 ] 1  1  2  5     soma 10
> Passou do limite.
---
  2 [ 1  3  4 ] 1  1  2  5    soma 8
> A ponta esquerda anda até caber. Ela só anda para a frente.
---
  2 [ 1  3  4  1 ] 1  2  5    soma 9
> Cabe de novo, agora com 4 itens: melhor resposta até aqui.
```

## Chamadas de função contam

Uma linha com `ordenar(v)` vale O(n log n), não 1. Dentro de um laço de n voltas, o total é O(n² log n). Em Python, os custos mais esquecidos são:

| Operação | Custo |
|---|---|
| `x in lista` | O(n) |
| `x in conjunto` ou `x in dicionario` | O(1) em média |
| `lista.append(x)` | O(1) amortizado |
| `lista.insert(0, x)`, `lista.pop(0)` | O(n) |
| `lista[a:b]` | O(tamanho da fatia) |
| `sorted(lista)` | O(n log n) |

## Memória também tem O

Uma função que usa três variáveis gasta O(1) de memória extra. Uma que monta uma cópia da lista, O(n). A recursão gasta a **profundidade** da pilha. Muitas vezes se compra tempo com memória: guardar respostas, criar índices, usar conjuntos.

## Um caso de transformação

Dada uma lista, existem dois números que somam 100? Testar todos os pares é O(n²). Mas, para cada x, o par dele só pode ser 100 - x. Basta lembrar o que já passou.

```python rodar
def par_que_soma(v, alvo):
    vistos = set()
    for x in v:
        if alvo - x in vistos:
            return alvo - x, x
        vistos.add(x)
    return None

print(par_que_soma([12, 45, 30, 88, 7, 55], 100))
```

O(n) de tempo, O(n) de memória. É provavelmente a pergunta de entrevista mais famosa do mundo.

?? Um laço `for i in range(n)` contém `for j in range(i, n, i + 1)`, que anda de i + 1 em i + 1. O total é n²?
== Não. Na volta i, o laço de dentro dá cerca de n/(i + 1) voltas. A soma n/1 + n/2 + n/3 + … é n vezes a série harmônica, que cresce como log n. Total: O(n log n).
== É a mesma conta do crivo de Eratóstenes simplificado, que marca os múltiplos de cada número.

? Qual é a complexidade de: for i in range(n): for j in range(1000): faz_algo()?
+ O(n)
- O(n²)
- O(1000)
- O(n log n)
= O laço de dentro tem número fixo de voltas. Mil vezes n continua linear.
? Um laço divide n por 3 a cada volta até chegar a zero. Quantas voltas ele dá?
+ O(log n)
- O(n)
- O(n / 3)
- O(√n)
= Dividir por uma constante leva a um número logarítmico de voltas, seja 2, 3 ou 10.
? Na janela deslizante, por que o while interno não torna o algoritmo quadrático?
+ A ponta esquerda só avança, no máximo n vezes no total
- O while nunca é executado
- O while executa exatamente uma vez a cada volta do for
- Porque o limite é pequeno
= O que importa é o total de avanços ao longo de todo o algoritmo, e não o pior de uma única volta.

# Ordenações simples
> Ordenação
Ordenar é o laboratório da análise de algoritmos: o problema é fácil de entender e tem dezenas de soluções, cada uma com uma lição. Comece pelas três que qualquer pessoa inventaria.

@ordenacao

## Bolha

Compare vizinhos e troque os que estiverem fora de ordem. Repita até não haver trocas. Os maiores "sobem" para o fim, como bolhas.

```python rodar
def bolha(v):
    comparacoes = 0
    n = len(v)
    while True:
        trocou = False
        for i in range(n - 1):
            comparacoes += 1
            if v[i] > v[i + 1]:
                v[i], v[i + 1] = v[i + 1], v[i]
                trocou = True
        n -= 1
        if not trocou:
            return v, comparacoes

print(bolha([5, 1, 4, 2, 8]))
print(bolha([1, 2, 4, 5, 8]))
```

No pior caso, O(n²). Se a lista já está em ordem, uma passada basta: O(n).

## Seleção

Procure o menor e ponha no começo; procure o segundo menor, e assim por diante. Faz sempre n(n - 1)/2 comparações, mesmo com tudo em ordem, mas no máximo n - 1 **trocas**. Isso é útil quando mover um item é caro, como ao gravar numa memória que se desgasta.

## Inserção

É como se arrumam cartas na mão: pegue a próxima e encaixe no lugar certo entre as que já estão em ordem.

```passos Inserção em [5, 2, 4, 1]
[ 5 ] 2  4  1
> Uma carta sozinha já está em ordem.
---
[ 2  5 ] 4  1
> O 2 passa na frente do 5.
---
[ 2  4  5 ] 1
> O 4 passa só o 5. Parou no 2: não precisa olhar mais.
---
[ 1  2  4  5 ]
> O 1 passa todos.
```

```python rodar
def insercao(v):
    movimentos = 0
    for i in range(1, len(v)):
        carta = v[i]
        j = i - 1
        while j >= 0 and v[j] > carta:
            v[j + 1] = v[j]
            j -= 1
            movimentos += 1
        v[j + 1] = carta
    return movimentos

n = 200
print("em ordem:     ", insercao(list(range(n))))
print("quase em ordem:", insercao([1, 0] + list(range(2, n))))
print("ao contrário: ", insercao(list(range(n, 0, -1))))
```

O custo depende de **quão bagunçada** está a lista. Quase em ordem, é praticamente linear; ao contrário, quadrático. Cada movimento conserta uma **inversão**, um par fora de ordem, então o número de movimentos é exatamente o de inversões.

## Estável ou não?

Uma ordenação é **estável** se itens empatados mantêm a ordem que tinham. Parece detalhe, até você ordenar uma planilha por nome e depois por turma: com um método estável, os nomes continuam em ordem dentro de cada turma. Bolha e inserção são estáveis; a seleção, na forma comum, não.

## Comparando

| Método | Melhor | Pior | Trocas no pior | Estável |
|---|---|---|---|---|
| Bolha | O(n) | O(n²) | O(n²) | sim |
| Seleção | O(n²) | O(n²) | O(n) | não |
| Inserção | O(n) | O(n²) | O(n²) | sim |

Na prática, a bolha só serve para ensinar. A inserção é usada de verdade: as ordenações das bibliotecas a empregam em pedaços de poucas dezenas de itens, porque nesse tamanho ela é imbatível.

?? Por que todo método que só troca **vizinhos** é quadrático no pior caso?
== Trocar vizinhos conserta no máximo uma inversão por vez. Uma lista ao contrário tem n(n - 1)/2 inversões, então são necessárias pelo menos tantas trocas.
== Para vencer o n², é preciso mover itens para longe de uma vez. É o que fazem os métodos da próxima aula.

? Qual das ordenações simples aproveita melhor uma lista quase em ordem?
+ Inserção
- Seleção
- Nenhuma delas
- Todas igualmente
= Ela só move o que está fora do lugar. A seleção compara tudo de qualquer jeito.
? O que é uma ordenação estável?
+ A que mantém a ordem original entre itens empatados
- A que nunca falha
- A que não usa memória extra
- A que faz sempre o mesmo número de comparações
= Isso permite ordenar por um critério e depois por outro sem perder o primeiro.
? Quantas inversões tem a lista [3, 1, 2]?
+ 2
- 1
- 3
- 0
= Os pares fora de ordem são (3, 1) e (3, 2). O par (1, 2) está certo.

# Dividir para conquistar
> Ordenação, Recorrências
Um problema grande assusta. Divida em partes menores do mesmo tipo, resolva cada uma e junte as respostas. Essa estratégia rendeu os melhores algoritmos de ordenação e muito mais.

## Merge sort: dividir é fácil, juntar é a graça

Corte a lista ao meio, ordene cada metade e intercale. Intercalar duas listas **já ordenadas** é rápido: compare as duas primeiras, tire a menor, repita.

```passos Merge sort de 8 itens
[ 38 27 43  3  9 82 10 19 ]
> Corta ao meio até sobrar um item em cada parte.
---
[38] [27] [43] [3] [9] [82] [10] [19]
> Uma lista de um item já está em ordem.
---
[27 38]  [3 43]  [9 82]  [10 19]
> Intercala de dois em dois: 8 passos.
---
[3 27 38 43]  [9 10 19 82]
> Intercala de quatro em quatro: 8 passos.
---
[3 9 10 19 27 38 43 82]
> Última intercalação: 8 passos. Foram 3 níveis de 8.
```

Cada nível custa n, e há log₂ n níveis. Total: O(n log n), **sempre**, em qualquer entrada.

```python rodar
def merge_sort(v):
    if len(v) <= 1:
        return v
    meio = len(v) // 2
    a = merge_sort(v[:meio])
    b = merge_sort(v[meio:])
    saida = []
    i = j = 0
    while i < len(a) and j < len(b):
        if a[i] <= b[j]:
            saida.append(a[i])
            i += 1
        else:
            saida.append(b[j])
            j += 1
    return saida + a[i:] + b[j:]

print(merge_sort([38, 27, 43, 3, 9, 82, 10, 19]))
```

O `<=` na comparação garante a estabilidade: no empate, sai primeiro o da esquerda. O defeito é precisar de O(n) de memória extra.

## Quicksort: dividir é a graça, juntar é grátis

Escolha um item, o **pivô**. Ponha os menores de um lado e os maiores do outro. O pivô já está no lugar definitivo. Faça o mesmo em cada lado.

```python rodar
import random

def quicksort(v, esq, dir):
    if esq >= dir:
        return
    p = random.randint(esq, dir)
    v[p], v[dir] = v[dir], v[p]
    pivo = v[dir]
    corte = esq
    for i in range(esq, dir):
        if v[i] < pivo:
            v[i], v[corte] = v[corte], v[i]
            corte += 1
    v[corte], v[dir] = v[dir], v[corte]
    quicksort(v, esq, corte - 1)
    quicksort(v, corte + 1, dir)

v = [38, 27, 43, 3, 9, 82, 10, 19]
quicksort(v, 0, len(v) - 1)
print(v)
```

Se o pivô divide mais ou menos ao meio, são log n níveis: O(n log n). Se for sempre o menor ou o maior, um lado fica vazio, e o custo vira O(n²). Usar o primeiro item como pivô provoca isso justamente em listas **já ordenadas**. Sortear o pivô torna o azar tão improvável que, na prática, some.

Por que usar o quicksort se o pior caso é pior? Ele trabalha no próprio vetor, sem cópia, percorrendo vizinhos na memória. As constantes são pequenas, e ele costuma ser o mais rápido.

## O que as linguagens usam

Python e Java (para objetos) usam o **Timsort**, um merge sort que aproveita trechos já ordenados e usa inserção nos pequenos. É estável, e linear em dados em ordem. C++ usa o *introsort*: começa com quicksort e muda para heapsort se a recursão passar do ponto.

## Dá para ser mais rápido que n log n?

**Comparando itens, não.** Cada comparação é uma pergunta de sim ou não, e precisamos distinguir entre n! ordens possíveis. São necessárias pelo menos log₂(n!) perguntas, que é da ordem de n log n. É um dos raros casos em que se prova que ninguém jamais fará melhor.

Mas dá para trapacear sem comparar. Se os valores são inteiros de 0 a 100, conte quantos há de cada e reescreva: é a **ordenação por contagem**, O(n + k), sendo k o tamanho da faixa.

?? Você precisa ordenar 200 GB de dados num computador com 16 GB de memória. Como faz?
== Leia pedaços que caibam na memória, ordene cada um e grave. Depois intercale todos os arquivos, lendo um pouquinho de cada. É o merge sort externo.
== Funciona porque a intercalação lê tudo em sequência, que é o jeito mais rápido de usar um disco. Bancos de dados fazem exatamente isso.

? Qual é o custo do merge sort quando a lista já está em ordem?
+ O(n log n)
- O(n)
- O(n²)
- O(log n)
= A versão clássica divide e intercala do mesmo jeito, sem perceber que já estava pronta. O Timsort é que aproveita.
? O que leva o quicksort ao pior caso?
+ Pivôs que deixam quase tudo de um lado só
- Listas com tamanho ímpar
- Listas muito embaralhadas
- Pivô exatamente no meio
= Com divisões 0 e n - 1, são n níveis em vez de log n. O total soma n²/2.
? Quando a ordenação por contagem é uma boa escolha?
+ Notas de 0 a 100 de um milhão de alunos
- Nomes de pessoas
- Dez números entre 1 e 1 trilhão
- Números reais quaisquer
= Ela precisa de inteiros numa faixa pequena. Com faixa de um trilhão, seria preciso um trilhão de contadores.

# Recorrências
> Recorrências
Como contar os passos de uma função que chama a si mesma? Escrevendo o custo também em função dele mesmo. Uma **recorrência** é uma equação assim.

## Escrever a equação

Pergunte três coisas: quantas chamadas a função faz? De que tamanho? Quanto trabalha fora delas?

| Algoritmo | Recorrência | Resultado |
|---|---|---|
| Busca binária | T(n) = T(n/2) + 1 | O(log n) |
| Percorrer lista | T(n) = T(n - 1) + 1 | O(n) |
| Merge sort | T(n) = 2T(n/2) + n | O(n log n) |
| Visitar árvore | T(n) = 2T(n/2) + 1 | O(n) |
| Seleção recursiva | T(n) = T(n - 1) + n | O(n²) |
| Torre de Hanói | T(n) = 2T(n - 1) + 1 | O(2ⁿ) |

Compare a terceira com a quinta: a diferença entre cortar ao meio e tirar um é a diferença entre n log n e n².

## Desenhar a árvore

O jeito mais seguro de resolver é desenhar as chamadas e somar por nível.

```passos T(n) = 2T(n/2) + n
                n                      soma: n
> A primeira chamada trabalha n.
---
                n                      soma: n
        n/2           n/2              soma: n
> Duas chamadas com metade do trabalho: juntas, n.
---
                n                      soma: n
        n/2           n/2              soma: n
    n/4    n/4    n/4    n/4           soma: n
> Quatro com um quarto: n de novo. Todo nível soma n.
---
                n                      soma: n
        n/2           n/2              soma: n
    n/4    n/4    n/4    n/4           soma: n
    ...                                 ...
    1 1 1 1 1 ... 1 1 1 1              soma: n
> São log₂ n níveis até chegar a 1. Total: n × log₂ n.
```

## Desenrolar

Para as mais simples, substitua a equação nela mesma. T(n) = T(n - 1) + n vira T(n - 2) + (n - 1) + n, depois T(n - 3) + (n - 2) + (n - 1) + n, até 1 + 2 + … + n, que é n(n + 1)/2.

## O teorema mestre

Para recorrências da forma T(n) = a·T(n/b) + nᵈ, há um atalho. Compare **d** com **log_b a**, que mede a velocidade com que as chamadas se multiplicam:

- **d maior:** o trabalho do topo domina. T(n) é O(nᵈ).
- **iguais:** todos os níveis custam o mesmo. T(n) é O(nᵈ log n).
- **d menor:** as folhas dominam. T(n) é O(n^(log_b a)).

Merge sort: a = 2, b = 2, d = 1. log₂ 2 = 1, igual a d. Resultado: O(n log n).

```python rodar
import math

def mestre(a, b, d):
    limite = math.log(a) / math.log(b)
    if abs(d - limite) < 0.0001:
        return "n^%.2f log n" % d
    if d > limite:
        return "n^%.2f" % d
    return "n^%.2f" % limite

print("merge sort:      ", mestre(2, 2, 1))
print("busca binária:   ", mestre(1, 2, 0))
print("matrizes comum:  ", mestre(8, 2, 2))
print("matrizes Strassen:", mestre(7, 2, 2))
print("Karatsuba:       ", mestre(3, 2, 1))
```

n^0,00 log n é o mesmo que log n.

## Uma chamada a menos muda tudo

As últimas linhas contam uma história bonita. Em 1960, acreditava-se que multiplicar dois números de n algarismos exigia n² passos, como na escola. Anatoly Karatsuba, com 23 anos, achou um modo de trocar 4 multiplicações de metade do tamanho por 3, e algumas somas. De n² para n^1,58. Com mil algarismos, são umas 18 vezes menos multiplicações. Strassen fez o mesmo com matrizes, trocando 8 por 7.

?? A recorrência do Fibonacci direto é T(n) = T(n - 1) + T(n - 2) + 1. O teorema mestre serve?
== Não: os subproblemas diminuem por subtração, e não por divisão. Mas dá para cercar. É maior que 2T(n - 2), que dá 2^(n/2), e menor que 2T(n - 1), que dá 2ⁿ. É exponencial.
== O valor exato cresce como 1,618ⁿ. A base é a razão áurea, a mesma dos números de Fibonacci.

? Qual recorrência descreve uma função que faz 1 passo e chama a si mesma uma vez com metade dos dados?
+ T(n) = T(n/2) + 1
- T(n) = 2T(n/2) + 1
- T(n) = T(n - 1) + 1
- T(n) = T(n/2) + n
= Uma chamada, metade do tamanho, trabalho constante fora dela. O resultado é O(log n), como na busca binária.
? Pelo teorema mestre, quanto custa T(n) = 4T(n/2) + n?
+ O(n²)
- O(n log n)
- O(n)
- O(n⁴)
= log₂ 4 = 2, maior que d = 1. As folhas dominam: n².
? Na árvore do merge sort, por que cada nível soma n?
+ O número de partes dobra e o tamanho de cada uma cai pela metade
- Cada nível tem uma única chamada, que percorre o vetor inteiro sozinha
- O trabalho dobra a cada nível
- As folhas não custam nada
= 2 × n/2, 4 × n/4, 8 × n/8: o produto é sempre n.

# Algoritmos gulosos
> Busca, Ordenação
Um algoritmo **guloso** faz, a cada passo, a escolha que parece melhor agora e nunca volta atrás. É simples e rápido. Às vezes acerta sempre; às vezes erra feio. A arte está em saber quando confiar.

## O troco

Para dar 68 centavos com o menor número de moedas de 50, 25, 10, 5 e 1, você pega a maior que couber, e repete: 50, 10, 5, 1, 1, 1. Seis moedas, e não há como fazer melhor.

Agora imagine um país com moedas de 1, 3 e 4. Dê 6 centavos.

```python rodar
def troco_guloso(moedas, valor):
    usadas = []
    for m in sorted(moedas, reverse=True):
        while valor >= m:
            valor -= m
            usadas.append(m)
    return usadas

print("Brasil:", troco_guloso([1, 5, 10, 25, 50], 68))
print("Outro país:", troco_guloso([1, 3, 4], 6))
```

O guloso responde 4 + 1 + 1, três moedas. O melhor é 3 + 3, duas. A escolha que parecia boa fechou o caminho para a ótima. Repare: **o algoritmo não avisa que errou**.

## Quando o guloso acerta

Duas condições precisam valer:

- **Escolha gulosa segura:** existe uma solução ótima que começa com a escolha do guloso.
- **Subestrutura ótima:** depois da escolha, o que sobra é um problema igual e menor.

A primeira é a que se prova, geralmente com um **argumento de troca**: pegue uma solução ótima qualquer e mostre que dá para trocar a primeira escolha dela pela do guloso sem piorar.

## Agenda da sala de aula

Há uma sala e muitos pedidos, cada um com início e fim. Como aceitar o maior número? Ideias que falham: escolher o mais curto ou o que começa antes. A que funciona: sempre o que **termina antes**.

```texto
A  |====|
B     |======|
C           |===|
D  |==================|
E                 |====|
   0    4    8    12   16   20
```

```python rodar
pedidos = [("A", 0, 5), ("B", 3, 10), ("C", 9, 13), ("D", 0, 19), ("E", 15, 20)]
livre = 0
aceitos = []
for nome, inicio, fim in sorted(pedidos, key=lambda p: p[2]):
    if inicio >= livre:
        aceitos.append(nome)
        livre = fim
print(aceitos)
```

O argumento de troca: quem termina primeiro deixa a sala livre mais cedo que qualquer outro. Se uma solução ótima começa com outro pedido, troque-o por esse. Ele termina antes, então não atrapalha nenhum dos seguintes, e a quantidade continua a mesma.

## Código de Huffman

Como gastar menos espaço num texto? Dê códigos curtos às letras frequentes e longos às raras. O método de Huffman junta, repetidamente, os dois símbolos **menos frequentes** num só, até formar uma árvore. É guloso, e está provado que nenhum código letra a letra faz melhor. Está dentro do ZIP, do PNG e do JPEG.

```passos Huffman para a: 5, r: 2, b: 2, c: 1, d: 1
a5   r2   b2   c1   d1
> Os menos frequentes são c e d.
---
a5   r2   b2   (cd)2
> Juntos valem 2. Agora os menores são r, b e (cd), todos com 2.
---
a5   (rb)4   (cd)2
> Junta r e b.
---
a5   (rb,cd)6
> Junta os dois grupos.
---
(a, (rb,cd))11
> O a ficou com código de 1 bit. As outras letras, com 3.
```

Com 3 bits fixos por letra, "abracadabra" gastaria 33 bits. Assim gasta 5 × 1 + 6 × 3 = 23.

## Outros gulosos famosos

Dijkstra (menor caminho com pesos não negativos), Kruskal e Prim (ligar todos os pontos com o menor custo). Você os verá em grafos.

?? Você tem uma mochila de 10 kg e pode levar **frações** dos produtos, como arroz e café. Qual é a regra gulosa certa? E se só puder levar itens inteiros?
== Com frações, leve primeiro o de maior valor **por quilo**, até encher. É ótimo, pelo argumento de troca: trocar um grama barato por um caro sempre melhora.
== Com itens inteiros, a regra falha, porque pode sobrar um espaço que nada preenche. Aí é preciso programação dinâmica, a próxima aula.

? Com moedas de 1, 7 e 10, quantas moedas o guloso usa para 14? E qual é o mínimo?
+ 5 pelo guloso; 2 é o mínimo
- 2 pelo guloso; 2 é o mínimo
- 14 pelo guloso; 5 é o mínimo
- 3 pelo guloso; 2 é o mínimo
= Guloso: 10 + 1 + 1 + 1 + 1. Melhor: 7 + 7.
? Para aceitar o maior número de reservas de uma sala, ordena-se por
+ horário de término
- duração
- horário de início
- número de conflitos
= Terminar antes deixa o máximo de tempo para os outros.
? Por que o método de Huffman é guloso?
+ A cada passo junta os dois símbolos menos frequentes, sem rever a escolha
- Ele usa toda a memória disponível
- Ele testa todas as árvores possíveis
- Ele experimenta todas as árvores possíveis e guarda a menor de todas elas
= A escolha é local e definitiva. Nesse problema está provado que ela leva ao ótimo.

# Programação dinâmica
> Recorrências
O nome assusta sem motivo: seu criador, Richard Bellman, o escolheu nos anos 1950 porque soava bem aos chefes. A ideia cabe numa frase: **não resolva o mesmo problema duas vezes**.

## Os dois sinais

- **Subproblemas repetidos:** a solução recursiva calcula a mesma coisa várias vezes.
- **Subestrutura ótima:** a melhor solução do todo é feita das melhores soluções das partes.

O primeiro sinal separa este método do dividir para conquistar. No merge sort, as metades são sempre diferentes, então não há o que reaproveitar.

## Receita em quatro passos

1. **Defina o estado.** O que `melhor[i]` significa, numa frase completa.
2. **Ache a relação.** Como `melhor[i]` depende dos menores.
3. **Diga os casos base.**
4. **Escolha a ordem** de preenchimento, para que tudo de que você precisa já esteja pronto.

## Troco, agora certo

O guloso falhou com moedas de 1, 3 e 4. Seguindo a receita: `melhor[v]` é o menor número de moedas que soma v. A última moeda usada foi alguma m; antes dela, tínhamos v - m.

$ melhor[v] = 1 + menor valor de melhor[v − m], para cada moeda m ≤ v

```passos Preenchendo a tabela com moedas 1, 3 e 4
v        0   1   2   3   4   5   6
melhor   0
> Para 0 não é preciso moeda nenhuma: caso base.
---
v        0   1   2   3   4   5   6
melhor   0   1   2
> 1 = uma de 1. 2 = duas de 1.
---
v        0   1   2   3   4   5   6
melhor   0   1   2   1   1
> 3 e 4 têm moeda própria.
---
v        0   1   2   3   4   5   6
melhor   0   1   2   1   1   2
> 5: de 4 (+1), de 2 (+3) ou de 1 (+4). O menor é 1 + 1 = 2.
---
v        0   1   2   3   4   5   6
melhor   0   1   2   1   1   2   2
> 6: de 5 (2), de 3 (1) ou de 2 (2). Melhor: 1 + 1 = 2, com 3 + 3.
```

```python rodar
def troco(moedas, valor):
    infinito = 10 ** 9
    melhor = [0] + [infinito] * valor
    ultima = [0] * (valor + 1)
    for v in range(1, valor + 1):
        for m in moedas:
            if m <= v and melhor[v - m] + 1 < melhor[v]:
                melhor[v] = melhor[v - m] + 1
                ultima[v] = m
    usadas = []
    while valor > 0:
        usadas.append(ultima[valor])
        valor -= ultima[valor]
    return usadas

print(troco([1, 3, 4], 6))
print(troco([1, 7, 10], 14))
```

O vetor `ultima` guarda a decisão tomada em cada ponto. Com ele, voltamos do fim para o começo e recuperamos **quais** moedas, e não só quantas. Esse truque serve em quase todos os problemas do tipo.

## A mochila

Itens inteiros, cada um com peso e valor, e uma mochila com limite. Para cada item, duas opções: levar ou deixar.

```python rodar
def mochila(itens, limite):
    melhor = [0] * (limite + 1)
    for nome, peso, valor in itens:
        for c in range(limite, peso - 1, -1):
            melhor[c] = max(melhor[c], melhor[c - peso] + valor)
    return melhor[limite]

itens = [("motor", 6, 30), ("bateria", 3, 14), ("sensor", 4, 16), ("garra", 2, 9)]
print("valor máximo com 10 kg:", mochila(itens, 10))
```

O laço de dentro vai **de trás para a frente** para que cada item seja usado uma vez só. Na outra direção, `melhor[c - peso]` já poderia incluir o próprio item.

Custo: O(itens × limite). Testar todas as combinações seria O(2ⁿ).

## De cima ou de baixo

Você pode escrever a recursão e guardar respostas num dicionário (**de cima para baixo**, com memorização) ou preencher a tabela em ordem (**de baixo para cima**). A primeira é mais fácil de escrever e só calcula o necessário. A segunda evita o limite da pilha e costuma ser mais rápida.

## Onde aparece

Corretor ortográfico (distância entre palavras), o `diff` que compara versões de um arquivo, alinhamento de DNA, reconhecimento de voz e rotas. O padrão é o mesmo: uma sequência de decisões com subproblemas que se repetem.

?? Quantos caminhos há do canto superior esquerdo ao inferior direito de uma grade 3 × 3, andando só para a direita ou para baixo?
== Estado: `caminhos[l][c]`. Cada casa é alcançada por cima ou pela esquerda, então é a soma das duas. A primeira linha e a primeira coluna valem 1.
== A tabela fica 1 1 1 / 1 2 3 / 1 3 6. A resposta é 6.

? O que separa a programação dinâmica do dividir para conquistar?
+ Os subproblemas se repetem, e suas respostas são guardadas
- Ela não usa subproblemas
- Ela sempre usa recursão
- O problema é dividido em partes que nunca se repetem
= Se os subproblemas são todos diferentes, guardar não adianta nada.
? Com moedas de 1, 3 e 4, qual é o menor número de moedas para 7?
+ 2
- 3
- 4
- 7
= melhor[7] = 1 + menor entre melhor[6] = 2, melhor[4] = 1 e melhor[3] = 1, ou seja, 2: moedas 3 e 4.
? Na mochila com itens únicos, por que o laço das capacidades vai do maior para o menor?
+ Para não usar o mesmo item duas vezes
- Para terminar mais cedo
- Para deixar os itens em ordem de valor
- Porque o vetor não aceita a ordem crescente
= Do menor para o maior, melhor[c - peso] já poderia ter sido atualizado com o item atual.

# Força bruta e retrocesso
> Busca, Laços
Às vezes não há atalho: é preciso experimentar. A questão é experimentar com inteligência, abandonando cedo os caminhos sem futuro.

## Força bruta

Testar todas as possibilidades. É fácil de escrever, sempre correta e quase sempre lenta. Tem dois usos legítimos: entradas pequenas e **conferir** um algoritmo esperto. Escreva os dois, compare em mil entradas aleatórias pequenas, e os erros do esperto aparecem.

Quantas possibilidades existem? Aprenda a reconhecer:

| Pergunta | Quantidade | Com n = 20 |
|---|---|---|
| Quais itens escolher? | 2ⁿ | 1 milhão |
| Em que ordem? | n! | 2,4 quintilhões |
| Qual par? | n(n - 1)/2 | 190 |

Um computador faz perto de 100 milhões de operações simples por segundo em linguagens rápidas. Escolher entre 20 itens é instantâneo; ordenar 20 levaria séculos.

## Retrocesso

Construa a solução pedaço por pedaço. Ao perceber que o pedaço atual **não tem como** dar certo, desfaça o último passo e tente outro. Em inglês, *backtracking*. É como andar num labirinto com giz: beco sem saída, volte ao último cruzamento.

O exemplo clássico: colocar N rainhas num tabuleiro N × N sem que nenhuma ataque a outra (mesma linha, coluna ou diagonal).

```passos Quatro rainhas, linha por linha
R . . .
. . . .
. . . .
. . . .
> Primeira rainha na primeira coluna.
---
R . . .
. . R .
x x x x
. . . .
> A segunda cabe na terceira coluna. Na linha 3, todas as casas estão atacadas: volta.
---
R . . .
. . . R
. R . .
x x x x
> A segunda vai para a quarta coluna, a terceira para a segunda. Linha 4 sem saída: volta tudo.
---
. R . .
. . . R
R . . .
. . R .
> Com a primeira rainha na segunda coluna, tudo se encaixa.
```

```python rodar
def rainhas(n):
    solucoes = []
    tentativas = 0
    def tentar(linha, colunas):
        nonlocal tentativas
        if linha == n:
            solucoes.append(colunas[:])
            return
        for c in range(n):
            tentativas += 1
            ok = True
            for l, outra in enumerate(colunas):
                if outra == c or abs(outra - c) == linha - l:
                    ok = False
                    break
            if ok:
                colunas.append(c)
                tentar(linha + 1, colunas)
                colunas.pop()
    tentar(0, [])
    return solucoes, tentativas

solucoes, tentativas = rainhas(6)
print("soluções:", len(solucoes), "tentativas:", tentativas)
print("uma delas:", solucoes[0])
```

Todas as formas de pôr 6 rainhas em 36 casas são quase 2 milhões. Com o retrocesso, foram menos de mil tentativas. O molde é sempre este: **fazer, chamar, desfazer**. Esquecer de desfazer (`colunas.pop()`) é o erro número um.

## Podar

Cortar um ramo inteiro da busca se chama **poda**. Quanto mais cedo, melhor: um corte no segundo passo elimina milhões de casos; no último, elimina um. Duas técnicas ajudam:

- **Comece pelo mais restrito.** No Sudoku, preencha primeiro a casa com menos opções.
- **Calcule um limite.** Se o melhor que este ramo pode dar já é pior que uma solução encontrada, abandone. É o *branch and bound*, usado em logística.

## Quando usar cada estratégia

1. Existe uma escolha local que comprovadamente leva ao ótimo? **Guloso.**
2. Os subproblemas se repetem? **Programação dinâmica.**
3. O problema se divide em partes independentes? **Dividir para conquistar.**
4. Nada disso, e a entrada é pequena? **Retrocesso.**
5. Nada disso, e a entrada é grande? Procure uma resposta **boa o bastante**, assunto da próxima aula.

?? Um cadeado tem 4 rodas de 0 a 9. Quantas tentativas no pior caso? E se cada roda der um clique ao acertar?
== Sem pista: 10⁴ = 10.000. Com o clique, resolve-se uma roda por vez: 4 × 10 = 40.
== É a poda em estado puro: a informação cedo transforma multiplicação em soma. É também por isso que sistemas nunca devem dizer qual parte da senha está errada.

? Quantos subconjuntos tem um conjunto de 10 itens?
+ 1024
- 100
- 20
- 3628800
= Cada item está dentro ou fora: 2 × 2 × … dez vezes. O último valor, 10!, conta as ordens.
? No retrocesso, o que precisa ser feito depois da chamada recursiva?
+ Desfazer a escolha antes de tentar a próxima
- Guardar a escolha para sempre
- Reiniciar o programa
- Ordenar as opções
= Sem desfazer, a tentativa seguinte começa com restos da anterior.
? Por que podar cedo é melhor que podar tarde?
+ Elimina de uma vez todos os casos que viriam depois
- Usa menos variáveis
- Garante que a primeira solução é a melhor
- Evita o uso de recursão
= Cada nível multiplica as possibilidades. Cortar no alto remove o ramo inteiro.

# P, NP e problemas difíceis
> Classes P e NP, Ordem de crescimento
Alguns problemas têm algoritmos rápidos. Outros resistem há décadas a milhares de pessoas brilhantes. A teoria da complexidade tenta explicar por quê, e guarda uma das maiores perguntas em aberto da ciência, com prêmio de um milhão de dólares.

## Tratável e intratável

Chamamos de **tratável** o problema com algoritmo polinomial: O(n), O(n²), O(n³). Se o melhor que se conhece é exponencial, uma máquina mil vezes mais rápida quase não ajuda.

```python rodar
import math
for nome, inverso in [("n²", lambda p: int(p ** 0.5)), ("2ⁿ", lambda p: int(math.log(p) / math.log(2)))]:
    antes = inverso(10 ** 12)
    depois = inverso(10 ** 15)
    print(nome, "- resolve n =", antes, "; com máquina 1000x:", depois)
```

No quadrático, a máquina nova resolve problemas 31 vezes maiores. No exponencial, só **dez itens** a mais.

## P e NP

- **P:** problemas que se **resolvem** em tempo polinomial. Ordenar, achar o menor caminho.
- **NP:** problemas cuja resposta, se alguém a entregar, se **confere** em tempo polinomial.

Um Sudoku gigante é o exemplo perfeito. Resolver pode levar uma eternidade; conferir uma solução pronta é rápido. NP não quer dizer "não polinomial", e sim "polinomial não determinístico": resolvido rápido por uma máquina que adivinhasse sempre certo.

Todo problema de P está em NP: se você sabe resolver rápido, sabe conferir. A grande pergunta é o contrário: **P = NP?** Se conferir é fácil, resolver também é? Quase todos acreditam que não. Ninguém provou.

## NP-completos: caiu um, caem todos

Em 1971, Stephen Cook mostrou algo surpreendente, e Leonid Levin chegou ao mesmo na União Soviética. Existe um problema em NP ao qual **todos** os outros de NP podem ser transformados. Logo vieram milhares com a mesma propriedade:

- **Caixeiro-viajante:** há uma rota que visita todas as cidades com menos de X km?
- **Mochila** com itens inteiros.
- **Coloração:** dá para colorir o mapa com 3 cores?
- **Horário escolar** sem conflitos.
- **Satisfatibilidade:** existe uma combinação que torna a fórmula verdadeira?

Se alguém achar um algoritmo polinomial para **qualquer um** deles, terá para todos, e P = NP. Boa parte da criptografia desabaria junto.

```passos Como mostrar que um problema é difícil
problema conhecido como difícil (A)
> Queremos mostrar que o meu problema, B, também é.
---
A  --tradução rápida-->  B
> Ensino a transformar qualquer caso de A num caso de B.
---
A  --tradução rápida-->  B  --"algoritmo rápido"-->  resposta
> Se B tivesse solução rápida, A também teria.
---
A é difícil, logo B é pelo menos tão difícil quanto A
> Atenção ao sentido: traduz-se do conhecido para o novo, nunca o contrário.
```

Essa tradução se chama **redução**.

## Mas a mochila não tinha solução dinâmica?

Tinha: O(itens × limite). Parece polinomial, mas o limite é um **número**, e para escrevê-lo bastam poucos algarismos. Com limite de 20 algarismos, a tabela teria 10²⁰ colunas. O custo é exponencial no tamanho da entrada escrita. Chama-se pseudopolinomial, e na prática é ótimo quando os números são pequenos.

## O chefe pediu, e o problema é NP-completo

Isso não é desculpa para desistir. As opções reais:

1. **Entradas pequenas:** retrocesso com boa poda.
2. **Casos especiais:** o seu pode ser fácil. Colorir um grafo bipartido é linear.
3. **Aproximação:** algoritmos com garantia, como "no máximo o dobro do ideal".
4. **Heurísticas:** regras que costumam dar bons resultados, sem garantia. Entregas usam isso todos os dias.
5. **Resolvedores prontos:** programas de SAT e de programação inteira resolvem casos reais com milhares de variáveis.

Reconhecer o problema difícil poupa meses procurando o algoritmo perfeito que provavelmente não existe.

?? Fatorar um número grande está em NP. Sabe-se que é NP-completo?
== Não. A maioria suspeita que não seja, e também não se conhece algoritmo polinomial em computador comum. É um caso intermediário.
== Em computador quântico, o algoritmo de Shor fatora em tempo polinomial. É por isso que a criptografia está migrando para problemas que resistem também a essas máquinas.

? O que caracteriza os problemas em NP?
+ Uma resposta proposta pode ser conferida em tempo polinomial
- Não podem ser resolvidos por nenhum computador que já exista
- Exigem sempre tempo exponencial
- Não têm resposta exata
= Eles têm solução. O que não se sabe é se todos podem ser resolvidos rapidamente.
? O que aconteceria se alguém achasse um algoritmo polinomial para o caixeiro-viajante?
+ Todos os problemas de NP teriam algoritmo polinomial
- Só o caixeiro-viajante ficaria fácil
- Ficaria provado que P é diferente de NP
- Nada mudaria para os outros problemas
= Ele é NP-completo: qualquer problema de NP pode ser traduzido para ele em tempo polinomial.
? Uma empresa precisa de rotas para 500 entregas por dia. Qual é a saída sensata?
+ Uma heurística que ache rotas boas em segundos
- Testar todas as ordens possíveis
- Esperar computadores mais rápidos
- Desistir, pois o problema é impossível
= A rota ótima não é necessária. Uma boa rota calculada rápido resolve o problema real.

# O preço médio: análise amortizada @11
Você põe moedas em um cofrinho todo dia e, uma vez por ano, compra algo caro. Seu gasto diário é alto ou baixo? Depende: olhar só o dia da compra engana. Com estruturas de dados é igual.

## A lista que cresce

A lista do Python guarda os itens lado a lado em um bloco de memória. Quando o bloco enche, é preciso reservar outro maior e **copiar tudo**. Esse `append` custa n. Então acrescentar é O(n)? No pior caso de **uma** operação, sim. Mas quantas vezes isso acontece?

```python rodar
def copias(n, crescer):
    espaco, copiados = 1, 0
    for tamanho in range(n):
        if tamanho == espaco:
            copiados += tamanho
            espaco = crescer(espaco)
    return copiados
print("     n   de 10 em 10   dobrando   cópias por item")
for n in [100, 1000, 10000, 50000]:
    a, b = copias(n, lambda e: e + 10), copias(n, lambda e: e * 2)
    print("%6d %13d %10d   %7.1f contra %.2f" % (n, a, b, a / n, b / n))
```

Crescendo de 10 em 10, o custo por item sobe sem parar, e o total é quadrático. **Dobrando**, fica sempre abaixo de 2 por item, qualquer que seja o n. Diz-se que o custo **amortizado** é O(1).

A conta por trás: as cópias somam 1 + 2 + 4 + … + n/2, que dá menos que n.

## Três formas de contar

```ligar Os métodos de análise amortizada
agregado = somar o custo de n operações e dividir por n
contábil = cobrar a mais nas baratas e guardar crédito para as caras
potencial = medir a energia acumulada na estrutura
pior caso simples = multiplicar n pela operação mais cara, o que exagera
```

No **contábil**, cobre 3 moedas por `append`: uma paga a gravação, e duas ficam guardadas. Quando o bloco enche, há crédito para copiar todo mundo. Nunca se fica devendo, logo 3 moedas por operação bastam.

## Não é a média

Cuidado para não confundir:

- **Caso médio:** depende de **sorte** na entrada. "Em geral, o quicksort é rápido."
- **Amortizado:** é uma **garantia** sobre a sequência. Mesmo no pior caso, n operações custam no máximo tanto.

```classificar Amortizado ou caso médio?
Amortizado (garantia): mil acréscimos em uma lista que dobra; a fila feita com duas pilhas; o contador binário que soma um
Caso médio (depende da entrada): quicksort com pivô fixo; busca em tabela hash com chaves quaisquer; busca linear que acha no meio
```

O contador binário é um belo exemplo: somar 1 a 0111 mexe em quatro bits. Mas o último bit muda sempre, o seguinte muda metade das vezes, o outro, um quarto... A soma nunca passa de **2** por operação.

```python rodar
def viradas(n):
    total = 0
    for k in range(1, n + 1):
        total += bin(k ^ (k - 1)).count("1")
    return total
for n in [8, 100, 1000, 20000]:
    print("contar até %5d vira %5d bits: %.3f por passo" % (n, viradas(n), viradas(n) / n))
```

## Quando não serve

Em um sistema de freio, saber que a média é ótima não consola: é aquele acréscimo caro, no pior instante, que preocupa. Sistemas de **tempo real** olham o pior caso de **cada** operação, e por isso reservam a memória toda no início.

?? Uma lista encolhe pela metade assim que fica com metade do espaço livre, e dobra quando enche. Alguém acrescenta e retira um item, sem parar, bem no limite. O que acontece?
== Cada operação provoca uma cópia inteira: o custo volta a ser O(n).
== Por isso só se encolhe quando a ocupação cai para **um quarto**. Sobra folga dos dois lados.

? Em uma lista que dobra de tamanho quando enche, n acréscimos custam ao todo
+ O(n)
- O(n²)
- O(n log n)
- O(1)
= As cópias somam menos que 2n.
? A diferença entre custo amortizado e caso médio é que o amortizado
+ vale para qualquer entrada, sem depender de sorte
- só vale para listas
- é sempre maior
- usa probabilidade
= Ele limita o total de uma sequência de operações.
? Em um sistema de tempo real crítico, o que importa é
+ o pior caso de cada operação
- o custo amortizado
- o caso médio
- o melhor caso
= Um único atraso pode ser grave, mesmo que raro.

# Ordenar sem comparar @12
Está provado que nenhuma ordenação por comparação é mais rápida que n log n. Mesmo assim, dá para ordenar um milhão de idades em tempo **linear**. Onde está o truque?

## O limite, em uma imagem

Cada comparação responde "sim" ou "não". Com c comparações, distinguem-se no máximo 2ᶜ situações. As ordens possíveis de n itens são n!. Então 2ᶜ ≥ n!, e c ≥ log₂(n!), que é da ordem de **n log n**. O limite vale para quem só **compara**.

E se a gente não comparar?

## Contar

Idades vão de 0 a 120. Conte quantas há de cada e escreva de volta:

```python rodar
import random
random.seed(3)
def contar_ordenar(v, maior):
    caixas = [0] * (maior + 1)
    for x in v: caixas[x] += 1
    saida = []
    for x, quantos in enumerate(caixas): saida += [x] * quantos
    return saida
idades = [random.randint(15, 24) for _ in range(20)]
print("antes: ", idades)
print("depois:", contar_ordenar(idades, 24))
```

Custa O(n + k), em que k é o tamanho da faixa. Ótimo com faixa pequena. Para CPFs, k é cem bilhões, e a ideia morre.

## Dígito por dígito

O **radix sort** ordena pelo último dígito, depois pelo penúltimo, e assim até o primeiro. Só funciona porque cada passada é **estável**: quem empata mantém a ordem de antes.

```passos Ordenar 329, 457, 657, 839, 436, 720, 355
pelas unidades: 720, 355, 436, 457, 657, 329, 839
> 457 vem antes de 657 porque já vinha.
---
pelas dezenas: 720, 329, 436, 839, 355, 457, 657
> 329 continua antes de 436: foi a ordem das unidades.
---
pelas centenas: 329, 355, 436, 457, 657, 720, 839
> Pronto, e nenhum par foi comparado.
```

```ordenar python Monte o radix sort
def radix(v):
    casa = 1
    while casa <= max(v):
        baldes = [[] for _ in range(10)]
        for x in v:
            baldes[x // casa % 10].append(x)
        v = [x for balde in baldes for x in balde]
        casa *= 10
    return v
```

Custa O(d × n), com d dígitos. Foi inventado para máquinas de cartões perfurados, no século XIX, muito antes do computador.

## Baldes

O **bucket sort** reparte valores espalhados por igual em n baldes, ordena cada um e junta. Se a distribuição é uniforme, cada balde tem poucos itens, e o total é linear em média.

```classificar Qual usar?
Contagem: notas de 0 a 10 de cem mil alunos; ordenar pessoas por mês de nascimento
Radix: um milhão de CEPs; números de série com 8 dígitos
Comparação (a da linguagem): nomes de clientes; pedidos por data e depois por valor; duzentos itens quaisquer
```

## Na prática

A ordenação da sua linguagem (Timsort no Python e no Java) é por comparação, estável, e aproveita trechos já ordenados. Ela ganha em quase tudo no dia a dia. As lineares brilham em volumes enormes de **inteiros**, como em bancos de dados e placas de vídeo.

?? Para ordenar por turma e, dentro da turma, por nota, um colega ordenou por turma e depois por nota. Saiu errado. Por quê?
== A última ordenação é a que manda. Ele devia ordenar **primeiro** pela nota e **depois** pela turma, com um método estável.
== É o mesmo princípio do radix: do critério menos importante para o mais importante.

? O limite n log n vale para algoritmos que ordenam
+ apenas comparando elementos
- qualquer tipo de dado, sempre
- listas pequenas
- números inteiros pequenos
= Contagem e radix escapam porque usam o valor do dado.
? A ordenação por contagem é inadequada quando
+ a faixa de valores é muito maior que a quantidade de itens
- há muitos repetidos
- os números são pequenos
- a lista já está em ordem
= O custo O(n + k) passa a ser dominado por k.
? No radix sort, cada passada precisa ser estável para
+ não desfazer a ordem obtida nos dígitos anteriores
- gastar menos memória
- aceitar números negativos
- terminar mais cedo
= Os empates devem manter a posição relativa.

# Procurar um texto dentro de outro @13
Você aperta Ctrl+F em um livro de 800 páginas, e a resposta sai antes do dedo levantar. O jeito óbvio de procurar funciona. O jeito esperto lê **menos letras** do que o texto tem.

## O jeito óbvio

Encoste o padrão em cada posição e compare. No pior caso, n × m comparações. Em português, quase sempre falha na primeira letra, e por isso é bem melhor na prática. O caso ruim é o repetitivo: procurar "aaaab" em uma sequência de DNA cheia de "a".

## KMP: não voltar

Quando a comparação falha no meio, você **já sabe** que letras acabou de ver. O algoritmo de Knuth, Morris e Pratt calcula antes, para cada pedaço do padrão, o maior começo que também é fim. Assim, escorrega o padrão sem reler o texto. Total: O(n + m), sempre.

```python rodar
def tabela(p):
    t, k = [0] * len(p), 0
    for i in range(1, len(p)):
        while k and p[i] != p[k]: k = t[k - 1]
        if p[i] == p[k]: k += 1
        t[i] = k
    return t
def kmp(texto, p):
    t, k, achou, comp = tabela(p), 0, [], 0
    for i, c in enumerate(texto):
        while k and c != p[k]: k = t[k - 1]; comp += 1
        comp += 1
        if c == p[k]: k += 1
        if k == len(p): achou.append(i - k + 1); k = t[k - 1]
    return achou, comp
def obvio(texto, p):
    achou, comp = [], 0
    for i in range(len(texto) - len(p) + 1):
        j = 0
        while j < len(p):
            comp += 1
            if texto[i + j] != p[j]: break
            j += 1
        if j == len(p): achou.append(i)
    return achou, comp
print("tabela de 'ababaca':", tabela("ababaca"))
ruim = "a" * 2000 + "b"
print("óbvio:", obvio(ruim, "a" * 50 + "b"))
print("KMP:  ", kmp(ruim, "a" * 50 + "b"))
```

## Boyer-Moore: começar pelo fim

Compare de **trás para a frente**. Se a letra do texto nem existe no padrão, pule o padrão **inteiro**. Procurando "robô" e topando com um "x", avança-se quatro de uma vez. Quanto **maior** o padrão, mais rápida a busca. É a base do comando `grep`.

## Rabin-Karp: comparar números

Transforme cada janela do texto em um número (um *hash*) e compare números. O truque é a **janela deslizante**: ao andar uma letra, tira-se a que saiu e soma-se a que entrou, sem refazer tudo. É ótimo para procurar **muitos** padrões ao mesmo tempo, como em detectores de plágio.

```ligar O algoritmo e a sua ideia
força bruta = tentar em cada posição
KMP = nunca reler o texto
Boyer-Moore = olhar do fim e dar saltos
Rabin-Karp = comparar resumos numéricos
Aho-Corasick = um autômato para muitas palavras de uma vez
```

## Parecido também vale

E se a pessoa digitou "servdor"? A **distância de edição** conta quantas letras é preciso trocar, pôr ou tirar. É programação dinâmica, e está nos corretores e na comparação de genes:

```python rodar
def distancia(a, b):
    antes = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        linha = [i]
        for j, y in enumerate(b, 1):
            linha.append(min(antes[j] + 1, linha[-1] + 1, antes[j - 1] + (x != y)))
        antes = linha
    return antes[-1]
palavras = ["servidor", "sensor", "serviço", "sabor"]
print("você quis dizer:", sorted(palavras, key=lambda p: distancia("servdor", p))[:2], "| distâncias", [distancia("servdor", p) for p in palavras])
```

```classificar Que ferramenta combina?
Busca exata: achar um número de pedido no registro; localizar uma sequência em um genoma
Busca por semelhança: corrigir o que a pessoa digitou; juntar cadastros "José" e "Joze"
Muitos padrões juntos: filtrar mensagens com uma lista de mil palavras; antivírus procurando assinaturas
```

?? Para buscar em um milhão de documentos, percorrer todos com Boyer-Moore ainda é lento. O que os buscadores fazem?
== Preparam antes um **índice invertido**: para cada palavra, a lista dos documentos em que ela aparece.
== A busca vira um cruzamento de listas. Paga-se uma vez, ao indexar.

? A vantagem do KMP sobre a força bruta é
+ nunca voltar atrás no texto
- não precisar do padrão
- funcionar só com números
- usar menos letras do alfabeto
= A tabela do padrão diz de onde continuar.
? No Boyer-Moore, padrões maiores tendem a ser encontrados mais rápido porque
+ os saltos podem ser maiores
- a memória é maior
- o texto é menor
- há mais acertos
= Uma letra ausente do padrão permite pular o seu comprimento inteiro.
? A distância de edição entre "gato" e "gatos" é
+ 1
- 0
- 4
- 5
= Basta acrescentar uma letra.
