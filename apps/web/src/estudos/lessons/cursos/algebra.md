mercado: Placas de vídeo existem para multiplicar matrizes. Jogos, IA, busca por semelhança e robótica usam álgebra linear o dia inteiro, quase sempre por meio de bibliotecas como NumPy.
referencias:
- Alfredo Steinbruch e Paulo Winterle. **Álgebra linear**. O livro mais usado no Brasil, com muitos exercícios.
- Gilbert Strang. **Introdução à álgebra linear**. Prioriza a ideia antes da conta.
- Jim Hefferon. [Linear Algebra](https://hefferon.net/linearalgebra/). Livro livre, em inglês, com respostas.
- 3Blue1Brown. **Essence of Linear Algebra**. Série de vídeos com animações e legendas em português.

# Vetores
> Espaços
Um vetor pode ser uma seta no plano, a posição de um robô, a cor de um ponto da tela ou as notas de um aluno. Em todos os casos, é uma lista ordenada de números. A **álgebra linear** estuda o que se pode fazer com essas listas, e o que ela descobriu serve para todas.

## Três jeitos de olhar

- **Na física:** uma seta, com tamanho e direção.
- **Na computação:** uma lista, como `[3, 4]`.
- **Na matemática:** qualquer coisa que se possa somar e multiplicar por um número.

As três visões são a mesma. (3, 4) é a seta que sai da origem, anda 3 para a direita e 4 para cima.

## Somar e esticar

Soma-se posição por posição. Na figura, uma seta é colocada na ponta da outra. Multiplicar por um número (um **escalar**) estica, encolhe ou, se for negativo, inverte.

```passos (3, 1) + (1, 2)
 3 |
 2 |
 1 |        *      <- (3, 1)
 0 +--+--+--+--+
> O primeiro vetor vai até (3, 1).
---
 3 |           *   <- anda mais (1, 2)
 2 |          /
 1 |        *
 0 +--+--+--+--+
> O segundo começa onde o primeiro terminou.
---
 3 |           *   <- (4, 3)
 2 |       /
 1 |   /
 0 +--+--+--+--+
> A soma vai direto da origem ao ponto final.
```

## Tamanho

Pelo teorema de Pitágoras, o comprimento (ou **norma**) de (3, 4) é √(9 + 16) = 5. Com mais dimensões, a fórmula é a mesma: raiz da soma dos quadrados. Dividindo um vetor pelo seu tamanho, obtém-se um **unitário**: só a direção, com comprimento 1. É assim que um jogo faz o personagem andar na mesma velocidade na diagonal.

## Produto escalar

Multiplique posição por posição e some: (3, 1)·(2, 4) = 6 + 4 = 10. O resultado é um número, com um significado geométrico:

$ a·b = |a| × |b| × cos(ângulo)

- **Positivo:** apontam para o mesmo lado.
- **Zero:** são perpendiculares.
- **Negativo:** apontam para lados opostos.

Num jogo, ele responde se o inimigo está à frente ou atrás de você. Na iluminação, diz quanta luz bate numa superfície.

```python rodar
import math

def soma(a, b): return [x + y for x, y in zip(a, b)]
def vezes(k, a): return [k * x for x in a]
def ponto(a, b): return sum(x * y for x, y in zip(a, b))
def norma(a): return math.sqrt(ponto(a, a))

u, v = [3, 4], [4, -3]
print("soma:", soma(u, v))
print("tamanho de u:", norma(u))
print("unitário:", vezes(1 / norma(u), u))
print("produto escalar:", ponto(u, v), "-> perpendiculares")
```

## Semelhança entre coisas

Descreva cada filme por números: quanto tem de ação, de romance, de humor. Dois filmes parecidos apontam para lados parecidos. O cosseno do ângulo mede isso, de -1 a 1, sem se importar com o tamanho.

```python rodar
import math
def cosseno(a, b):
    p = sum(x * y for x, y in zip(a, b))
    return p / math.sqrt(sum(x * x for x in a) * sum(y * y for y in b))

#            ação romance humor
filmes = {
    "Corrida final": [9, 1, 3],
    "Amor na praia": [1, 9, 5],
    "Dupla explosiva": [8, 2, 7],
}
gosto = [9, 0, 4]
for nome in sorted(filmes, key=lambda n: -cosseno(filmes[n], gosto)):
    print("%.2f" % cosseno(filmes[nome], gosto), nome)
```

Buscadores e modelos de linguagem fazem isso com vetores de centenas ou milhares de posições, os **embeddings**. Palavras de sentido próximo ficam em direções próximas.

?? Dois vetores têm produto escalar zero, e nenhum dos dois é o vetor nulo. O que isso diz sobre eles como fontes de informação?
== São perpendiculares: andar em um não faz avançar nada no outro. Cada um traz algo que o outro não traz.
== É por isso que, em análise de dados, busca-se um conjunto de direções perpendiculares: elas não repetem informação.

? Qual é o comprimento do vetor (6, 8)?
+ 10
- 14
- 48
- 7
= √(36 + 64) = √100.
? Quanto é (2, -1)·(3, 6)?
+ 0
- 12
- (6, -6)
- 10
= 6 - 6 = 0. Os vetores são perpendiculares.
? O que a semelhança pelo cosseno ignora?
+ O tamanho dos vetores
- O ângulo entre eles
- O sinal de cada posição
- A ordem das posições
= Ela só compara direções. (1, 2) e (10, 20) têm semelhança 1.

# Matrizes e suas operações
> Matrizes
Uma **matriz** é uma tabela de números, com linhas e colunas. Uma foto em preto e branco é uma matriz de brilhos. Uma planilha de notas também. Mas o que torna as matrizes poderosas é uma operação estranha à primeira vista: a multiplicação.

## O básico

Uma matriz 2 × 3 tem 2 linhas e 3 colunas. Sempre linha primeiro. O elemento a₂₃ está na linha 2, coluna 3; em código, `a[1][2]`, porque contamos do zero.

- **Soma:** posição por posição. Precisam ter o mesmo formato.
- **Vezes um número:** multiplica tudo.
- **Transposta (Aᵀ):** linhas viram colunas.

## Multiplicar

Uma lanchonete vende sucos e lanches. A tabela de pedidos diz quantos de cada; a de preços, quanto custam em duas lojas. Qual é o total de cada pedido em cada loja? Essa pergunta **é** uma multiplicação de matrizes.

Cada posição do resultado é o produto escalar de uma **linha** da primeira por uma **coluna** da segunda.

@matriz

```passos [1 2; 3 4] × [5 6; 7 8]
[1 2]   [5 6]   [ ?  ? ]
[3 4] × [7 8] = [ ?  ? ]
> Quatro contas a fazer.
---
[1 2]   [5  ]   [19  ? ]
[   ] × [7  ] = [ ?  ? ]
> Linha 1 com coluna 1: 1×5 + 2×7 = 19.
---
[1 2]   [  6]   [19 22 ]
[   ] × [  8] = [ ?  ? ]
> Linha 1 com coluna 2: 1×6 + 2×8 = 22.
---
[   ]   [5 6]   [19 22 ]
[3 4] × [7 8] = [43 50 ]
> Linha 2: 3×5 + 4×7 = 43 e 3×6 + 4×8 = 50.
```

**Regra dos formatos:** (m × n) × (n × p) = (m × p). Os números do meio precisam ser iguais e somem.

```python rodar
def mult(A, B):
    assert len(A[0]) == len(B), "formatos não combinam"
    return [[sum(A[i][k] * B[k][j] for k in range(len(B)))
             for j in range(len(B[0]))] for i in range(len(A))]

pedidos = [[2, 1],    # 2 sucos, 1 lanche
           [0, 3],
           [1, 1]]
precos = [[5, 6],     # suco: loja A, loja B
          [12, 10]]   # lanche
for linha in mult(pedidos, precos):
    print(linha)

A, B = [[1, 2], [3, 4]], [[0, 1], [1, 0]]
print("AB =", mult(A, B))
print("BA =", mult(B, A))
```

## A ordem importa

As duas últimas linhas mostram: **AB e BA são diferentes**. À direita, B trocou as colunas de A; à esquerda, trocou as linhas. Vestir a meia e depois o sapato não é o mesmo que o contrário.

O que continua valendo: (AB)C = A(BC). E isso é útil: para calcular ABx, com x um vetor, faça A(Bx). São duas contas pequenas em vez de uma enorme.

## Matrizes especiais

- **Identidade (I):** 1 na diagonal e 0 no resto. AI = A. É o "1" das matrizes.
- **Diagonal:** só a diagonal tem valores. Multiplicar por ela é só esticar.
- **Simétrica:** igual à transposta. Distâncias entre cidades formam uma.
- **Esparsa:** quase tudo é zero. Guardam-se só os valores que existem.

## O custo

Multiplicar duas matrizes n × n pelo método direto custa n³ multiplicações. Com n = 1.000, um bilhão. A boa notícia: cada posição do resultado é **independente** das outras. Dá para calcular milhares ao mesmo tempo, e é isso que uma placa de vídeo faz. O treino de uma IA é, em sua maior parte, multiplicação de matrizes.

?? Você tem A (1000 × 2), B (2 × 1000) e um vetor x com 1000 posições. Compare (AB)x e A(Bx).
== AB gera uma matriz com 1 milhão de posições: 2 milhões de multiplicações, e depois mais 1 milhão com x.
== Bx tem só 2 números: 2.000 multiplicações, mais 2.000 com A. O mesmo resultado, com cerca de 750 vezes menos trabalho.

? Uma matriz 3 × 4 pode ser multiplicada por uma 4 × 2. Qual é o formato do resultado?
+ 3 × 2
- 4 × 4
- 2 × 3
- 12 × 8
= Os 4 do meio combinam e somem.
? Quanto é [1 0; 0 1] × [7 3; 2 5]?
+ [7 3; 2 5]
- [7 0; 0 5]
- [3 7; 5 2]
- [8 3; 2 6]
= A primeira é a identidade: não altera nada.
? Sobre a multiplicação de matrizes, é correto dizer que
+ em geral, AB é diferente de BA
- AB = BA sempre
- só existe para matrizes quadradas
- é feita posição por posição
= Ela é associativa, mas não comutativa.

# Transformações: matrizes em ação
> Transformações, Matrizes
Aqui está a ideia que dá sentido a tudo: **uma matriz é uma máquina que move pontos**. Entra um vetor, sai outro. Girar uma foto, aumentar o zoom, inclinar um texto: tudo é multiplicar por uma matriz.

## Leia as colunas

O que faz [2 0; 0 3]? Veja para onde vão os dois vetores básicos: (1, 0) vai para (2, 0), e (0, 1) vai para (0, 3). Estica 2 na horizontal e 3 na vertical.

O segredo: **as colunas da matriz são os destinos dos vetores básicos**. Sabendo isso, você monta qualquer uma. Quer girar 90° para a esquerda? (1, 0) vai para (0, 1), e (0, 1) vai para (-1, 0). A matriz é [0 -1; 1 0].

| Transformação | Matriz |
|---|---|
| Escala | [sx 0; 0 sy] |
| Espelho na vertical | [-1 0; 0 1] |
| Rotação de θ | [cos θ, -sen θ; sen θ, cos θ] |
| Inclinação | [1 k; 0 1] |
| Projeção no eixo x | [1 0; 0 0] |

```python rodar
import math

def aplicar(M, p):
    return (M[0][0] * p[0] + M[0][1] * p[1], M[1][0] * p[0] + M[1][1] * p[1])

def rotacao(graus):
    t = math.radians(graus)
    return [[math.cos(t), -math.sin(t)], [math.sin(t), math.cos(t)]]

quadrado = [(0, 0), (1, 0), (1, 1), (0, 1)]
for nome, M in [("escala", [[2, 0], [0, 1]]), ("giro 90", rotacao(90)), ("inclina", [[1, 0.5], [0, 1]])]:
    pts = [aplicar(M, p) for p in quadrado]
    print(nome, " ".join("(%.1f, %.1f)" % (x + 0.0001, y + 0.0001) for x, y in pts))
```

## Compor é multiplicar

Girar e depois esticar: aplique R, depois S. S(Rp) = (SR)p. O produto SR é **uma** matriz que faz as duas coisas. Leia da direita para a esquerda: a mais próxima do ponto age primeiro.

Um jogo com um milhão de pontos não aplica cinco transformações em cada um: multiplica as cinco matrizes uma vez e aplica só o resultado.

```passos A ordem muda o resultado
figura: um traço na horizontal, de (0,0) a (1,0)
> Vamos esticar 2 na horizontal e girar 90 graus.
---
estica: (2, 0)      depois gira: (0, 2)
> Esticando antes, o traço dobrou de tamanho e foi girado.
---
gira: (0, 1)        depois estica: (0, 1)
> Girando antes, ele ficou na vertical, e a escala horizontal não o afeta.
---
(0, 2)  e  (0, 1)
> AB ≠ BA, agora com um desenho.
```

## Mover: o truque da coordenada a mais

Mudar de lugar (translação) **não** é linear: a origem sai do lugar, e matrizes sempre levam zero a zero. A computação gráfica usa um truque: acrescenta um 1 ao ponto.

```python rodar
def mult(A, B):
    return [[sum(A[i][k] * B[k][j] for k in range(3)) for j in range(len(B[0]))] for i in range(3)]

def move(dx, dy): return [[1, 0, dx], [0, 1, dy], [0, 0, 1]]
gira90 = [[0, -1, 0], [1, 0, 0], [0, 0, 1]]

# girar em torno do ponto (2, 1), e não da origem
M = mult(move(2, 1), mult(gira90, move(-2, -1)))
p = [[3], [1], [1]]
print("matriz:", M)
print("(3, 1) vai para", [linha[0] for linha in mult(M, p)][:2])
```

Leia da direita: leve o centro à origem, gire, traga de volta. São as **coordenadas homogêneas**. Em 3D, usam-se matrizes 4 × 4, e todo ponto de todo jogo passa por elas.

## O que é "linear"

Uma transformação é linear quando respeita soma e escala: T(u + v) = T(u) + T(v) e T(ku) = kT(u). No desenho: linhas retas continuam retas, paralelas continuam paralelas, e a origem fica parada. Toda transformação assim é uma matriz, e toda matriz é uma transformação assim.

?? Que matriz troca x por y, ou seja, leva (a, b) em (b, a)?
== (1, 0) vai para (0, 1), e (0, 1) vai para (1, 0). Colocando nas colunas: [0 1; 1 0].
== É o espelho na diagonal. Aplicada duas vezes, volta ao início: ela é a sua própria inversa.

? O que as colunas de uma matriz 2 × 2 mostram?
+ Para onde vão os vetores (1, 0) e (0, 1)
- Os pontos que não se movem
- O tamanho da imagem
- As duas soluções de um sistema
= Conhecendo esses dois destinos, sabe-se o de qualquer outro ponto.
? Quero girar um ponto (matriz R) e depois ampliá-lo (matriz S). Que produto uso?
+ S R
- R S
- R + S
- Tanto faz
= S(Rp) = (SR)p. A matriz mais próxima do ponto age primeiro.
? Por que a computação gráfica usa matrizes 3 × 3 para pontos do plano?
+ Para incluir a translação na multiplicação
- Porque a tela tem três cores
- Para o cálculo ser mais rápido
- Porque uma matriz 2 × 2 não consegue girar
= A coordenada extra permite somar um deslocamento, coisa que uma 2 × 2 não faz.

# Sistemas lineares
> Sistemas
"Dois sucos e um lanche custam 22. Um suco e três lanches, 41." Quanto custa cada um? Isso é um **sistema linear**. Circuitos elétricos, estruturas de pontes, previsão do tempo e ajuste de modelos viram sistemas, às vezes com milhões de incógnitas.

## Três visões

$ 2x + y = 22
$ x + 3y = 41

- **Linhas:** cada equação é uma reta, e a solução é onde elas se cruzam.
- **Colunas:** quanto da coluna (2, 1) e da coluna (1, 3) é preciso misturar para chegar a (22, 41)?
- **Matriz:** Ax = b. Que vetor a máquina A transforma em b?

## Eliminação de Gauss

A ideia é trocar o sistema por outro, equivalente e mais fácil, até que a última equação tenha uma incógnita só. São permitidas três operações: trocar linhas, multiplicar uma linha por um número diferente de zero e somar a uma linha um múltiplo de outra.

```passos Eliminando
[ 2  1 | 22 ]
[ 1  3 | 41 ]
> Escreve só os números, com o lado direito numa coluna extra.
---
[ 2  1 | 22 ]
[ 0  2.5 | 30 ]
> Linha 2 menos metade da linha 1. O x sumiu.
---
2.5 y = 30   ->   y = 12
> A última linha se resolve sozinha.
---
2x + 12 = 22   ->   x = 5
> Volta substituindo. Suco 5, lanche 12.
```

```python rodar
def resolver(A, b):
    n = len(A)
    M = [A[i][:] + [b[i]] for i in range(n)]
    for c in range(n):
        p = max(range(c, n), key=lambda i: abs(M[i][c]))
        if abs(M[p][c]) < 1e-12:
            return None
        M[c], M[p] = M[p], M[c]
        for i in range(c + 1, n):
            f = M[i][c] / M[c][c]
            for j in range(c, n + 1):
                M[i][j] -= f * M[c][j]
    x = [0] * n
    for i in range(n - 1, -1, -1):
        x[i] = (M[i][n] - sum(M[i][j] * x[j] for j in range(i + 1, n))) / M[i][i]
    return x

print(resolver([[2, 1], [1, 3]], [22, 41]))
print([round(v, 6) for v in resolver([[2, 1, -1], [-3, -1, 2], [-2, 1, 2]], [8, -11, -3])])
print(resolver([[1, 2], [2, 4]], [3, 7]))
```

## Por que escolher o maior pivô

O código escolhe, na coluna, o maior número para dividir. Não é capricho. Dividir por algo minúsculo amplia o erro de arredondamento e pode estragar tudo. É a diferença entre a matemática no papel e a **matemática no computador**.

## Uma, nenhuma ou infinitas

| No desenho | Soluções | Na eliminação |
|---|---|---|
| Retas se cruzam | uma | todos os pivôs existem |
| Retas paralelas | nenhuma | aparece 0 = 5 |
| Mesma reta | infinitas | aparece 0 = 0 |

O terceiro exemplo do código é o caso de retas paralelas: x + 2y = 3 e 2x + 4y = 7.

## Mais equações que incógnitas

Você mediu dez pontos e quer uma reta. São dez equações para duas incógnitas, e nenhuma reta passa por todos. Busca-se então a que erra **menos**: são os **mínimos quadrados**. A solução sai de um sistema pequeno:

$ (AᵀA) x = Aᵀb

É a regressão linear da estatística, vista pela álgebra.

## O custo

A eliminação leva cerca de n³/3 operações. Para sistemas gigantes e esparsos, como os de engenharia, usam-se métodos que partem de um palpite e o melhoram aos poucos.

?? Um sistema tem 3 equações e 5 incógnitas. O que se pode dizer sobre as soluções?
== Ele nunca tem solução única: ou não tem nenhuma, ou tem infinitas. Faltam informações para fixar todas as incógnitas.
== Sobram pelo menos duas incógnitas livres: escolha-as como quiser, e as outras se ajustam.

? Resolva: x + y = 10 e x - y = 4.
+ x = 7, y = 3
- x = 6, y = 4
- x = 3, y = 7
- x = 14, y = -4
= Somando as duas, 2x = 14.
? Na eliminação, apareceu a linha 0 = 7. O que ela indica?
+ O sistema não tem solução
- O sistema tem infinitas soluções
- A última incógnita vale 7
- Houve erro de arredondamento
= É uma contradição: as equações originais se desmentem.
? Por que escolher o maior elemento da coluna como pivô?
+ Para não ampliar erros de arredondamento
- Para usar menos memória
- Para que a solução seja inteira
- Porque pivôs pequenos são proibidos
= Dividir por números muito pequenos aumenta os erros já presentes.

# Determinante e matriz inversa
> Determinantes, Matrizes
Toda transformação muda o tamanho das coisas. Quanto? Um único número responde: o **determinante**. E ele ainda diz se é possível desfazer o que foi feito.

## O que ele mede

Aplique uma matriz 2 × 2 ao quadrado de lado 1. Ele vira um paralelogramo. A **área** desse paralelogramo é o determinante, em valor absoluto.

$ det [a b; c d] = ad − bc

- **det = 3:** as áreas triplicam.
- **det = 1:** a área não muda (toda rotação).
- **det negativo:** a figura foi virada, como num espelho.
- **det = 0:** tudo foi achatado numa linha ou num ponto.

Em 3D, ele mede volumes.

```passos O quadrado achatado
[1 2; 2 4]
> A coluna (1, 2) e a coluna (2, 4) têm a mesma direção.
---
(1,0) -> (1,2)     (0,1) -> (2,4)
> Os dois vetores básicos vão parar na mesma reta.
---
o quadrado inteiro vira um risco
> A área é zero: det = 1×4 - 2×2 = 0.
---
e não dá para voltar
> Muitos pontos foram parar no mesmo lugar. A informação se perdeu.
```

## A inversa

A inversa A⁻¹ desfaz A: A⁻¹A = I. Existe só se a matriz é quadrada e **det ≠ 0**. Para 2 × 2:

$ A⁻¹ = 1/(ad − bc) × [d −b; −c a]

Com ela, Ax = b se resolve com x = A⁻¹b. É bonito no papel. No computador, quase nunca se calcula a inversa: resolver o sistema por eliminação é mais rápido e mais preciso.

A inversa de uma rotação é girar para o outro lado, que por sorte é a **transposta**. A inversa de um produto troca a ordem: (AB)⁻¹ = B⁻¹A⁻¹. Tire o sapato antes da meia.

## Calcular determinantes

A definição por cofatores, ensinada na escola, faz n! contas: para 20 × 20, bilhões de bilhões. Com a eliminação, são n³/3: escalone e multiplique os pivôs. Cada troca de linhas inverte o sinal.

```python rodar
def det(A):
    M = [l[:] for l in A]
    n, d = len(M), 1.0
    for c in range(n):
        p = max(range(c, n), key=lambda i: abs(M[i][c]))
        if abs(M[p][c]) < 1e-12:
            return 0.0
        if p != c:
            M[c], M[p] = M[p], M[c]
            d = -d
        d *= M[c][c]
        for i in range(c + 1, n):
            f = M[i][c] / M[c][c]
            for j in range(c, n):
                M[i][j] -= f * M[c][j]
    return d

print(round(det([[3, 1], [1, 2]]), 6))
print(round(det([[1, 2], [2, 4]]), 6))
print(round(det([[2, 0, 1], [1, 3, 2], [1, 1, 4]]), 6))
```

## Propriedades úteis

- det(AB) = det A × det B. As ampliações se multiplicam.
- det(Aᵀ) = det A.
- det(A⁻¹) = 1/det A.
- Multiplicar uma linha por k multiplica o determinante por k. Então det(kA) = kⁿ·det A.

## Um uso esperto: de que lado está?

O determinante com sinal diz se, indo de A para B, o ponto C fica à esquerda ou à direita.

```python rodar
def lado(a, b, c):
    d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    return "esquerda" if d > 0 else "direita" if d < 0 else "em cima da reta"

print(lado((0, 0), (4, 0), (2, 3)))
print(lado((0, 0), (4, 0), (2, -1)))
print(lado((0, 0), (4, 4), (2, 2)))
```

Com essa conta se descobre se duas linhas se cruzam, se um ponto está dentro de um polígono e qual face de um objeto 3D está virada para a câmera.

?? Uma matriz 3 × 3 tem determinante 0,0000001. Na teoria, é inversível. Na prática, devo confiar?
== Desconfie. Ela quase achata o espaço, e um errinho nos dados pode virar um erro enorme no resultado. Diz-se que é **mal condicionada**.
== Mas o determinante sozinho engana: 0,001·I tem determinante minúsculo e é perfeitamente comportada. O número certo para medir isso é o de condição.

? Qual é o determinante de [4 2; 3 5]?
+ 14
- 26
- 20
- -14
= 4×5 - 2×3 = 14.
? O que significa um determinante igual a zero?
+ A transformação achata o espaço e não pode ser desfeita
- A matriz é a identidade
- A matriz só tem zeros
- A transformação é uma rotação que mantém todas as áreas
= Pontos diferentes vão para o mesmo lugar, e não há como voltar.
? det A = 2 e det B = 5. Quanto é det(AB)?
+ 10
- 7
- 3
- 2,5
= Uma dobra as áreas, a outra as quintuplica. Juntas, multiplicam por 10.

# Espaços, bases e dimensão
> Espaços
Quantos números são precisos para descrever uma cor na tela? Três: vermelho, verde e azul. Para uma posição no mapa? Dois. Essa contagem do mínimo necessário é a **dimensão**, e a ideia por trás dela organiza toda a matéria.

## Combinações

Uma **combinação linear** é uma mistura: 2u + 3v. O conjunto de tudo o que se alcança misturando certos vetores é o **espaço gerado** por eles.

- Um vetor não nulo gera uma reta.
- Dois vetores em direções diferentes geram um plano.
- Dois na mesma direção continuam gerando só uma reta: o segundo não acrescentou nada.

## Dependência

Vetores são **linearmente dependentes** quando algum deles pode ser feito com os outros. É redundância. (1, 2), (3, 1) e (4, 3): o terceiro é a soma dos dois primeiros.

```passos Testando três vetores
(1, 2, 0)   (0, 1, 1)   (2, 5, 1)
> São independentes, ou algum está sobrando?
---
2 × (1, 2, 0) = (2, 4, 0)
> Tentando montar o terceiro: a primeira posição pede 2 do primeiro vetor.
---
(2, 4, 0) + (0, 1, 1) = (2, 5, 1)
> Mais um do segundo, e deu exatamente o terceiro.
---
geram um plano, não o espaço todo
> São dependentes. A dimensão do que geram é 2.
```

## Base

Uma **base** é um conjunto que gera tudo e não tem ninguém sobrando. Com ela, cada vetor se escreve de **um único jeito**: os coeficientes são as suas **coordenadas**.

A base usual do plano é (1, 0) e (0, 1), mas não é a única. Um mapa inclinado, uma folha de papel girada: outra base, os mesmos lugares, números diferentes. Trocar de base é trocar de ponto de vista, e o certo pode simplificar muito um problema.

```python rodar
def coordenadas(v, b1, b2):
    d = b1[0] * b2[1] - b2[0] * b1[1]
    c1 = (v[0] * b2[1] - b2[0] * v[1]) / d
    c2 = (b1[0] * v[1] - v[0] * b1[1]) / d
    return c1, c2

v = (5, 1)
print("na base usual:", v)
print("na base (1,1),(1,-1):", coordenadas(v, (1, 1), (1, -1)))
```

Confira: 3(1, 1) + 2(1, -1) = (5, 1).

## Posto

O **posto** de uma matriz é o número de linhas (ou de colunas, dá no mesmo) independentes. É quanta informação há de verdade. Uma planilha com as colunas "preço em reais" e "preço em centavos" tem posto menor do que aparenta.

Conte os pivôs da eliminação: esse é o posto.

- Posto cheio: a máquina não perde nada.
- Posto menor: parte da entrada é esmagada. O conjunto de vetores que viram zero é o **núcleo**.

$ posto + dimensão do núcleo = número de colunas

## Subespaços

Um **subespaço** é um pedaço que se fecha em si: somando ou esticando, você não sai dele. Retas e planos **pela origem** são subespaços. Uma reta que não passa pela origem não é: falta o zero.

## Bases perpendiculares

Se os vetores da base são perpendiculares entre si e têm tamanho 1, ela é **ortonormal**, e tudo fica simples: a coordenada em cada direção é um produto escalar. Qualquer base pode ser transformada numa dessas pelo método de **Gram-Schmidt**: de cada vetor, tire a parte que já estava nos anteriores.

```python rodar
import math
def ponto(a, b): return sum(x * y for x, y in zip(a, b))

def gram_schmidt(vs):
    base = []
    for v in vs:
        w = v[:]
        for b in base:
            k = ponto(v, b)
            w = [x - k * y for x, y in zip(w, b)]
        n = math.sqrt(ponto(w, w))
        if n > 1e-9:
            base.append([x / n for x in w])
    return base

b = gram_schmidt([[3.0, 4.0, 0.0], [1.0, 0.0, 2.0], [4.0, 4.0, 2.0]])
for v in b:
    print([round(x, 3) for x in v])
print("sobraram", len(b), "de 3; produto entre eles:", abs(round(ponto(b[0], b[1]), 9)))
```

O terceiro vetor era a soma dos outros dois, e o método o descartou.

?? As imagens de 100 × 100 pontos formam um espaço de que dimensão? E as fotos de rostos?
== 10.000: um número por ponto.
== Rostos ocupam uma parte muito menor. Quase todo ponto desse espaço é só chiado. Muito do aprendizado de máquina consiste em achar as poucas direções que importam.

? Qual destes conjuntos é uma base do plano?
+ (1, 0) e (1, 1)
- (1, 2) e (2, 4)
- (1, 0), (0, 1) e (1, 1)
- (3, 3)
= São dois vetores em direções diferentes. Os outros têm vetores sobrando ou faltando.
? Uma matriz 4 × 4 tem posto 3. O que isso implica?
+ Seu determinante é zero
- Ela é a identidade
- Ela tem inversa
- Uma linha é toda de zeros
= Uma das linhas depende das outras, então a transformação achata o espaço.
? Por que uma reta que não passa pela origem não é um subespaço?
+ Porque não contém o vetor zero
- Porque é infinita
- Porque tem dimensão 1
- Porque não é perpendicular aos eixos
= Multiplicar qualquer vetor por 0 dá a origem, que teria de estar no conjunto.

# Autovalores e autovetores
> Autovalores
Gire um globo: quase todos os pontos se mexem, menos os do eixo. Estique uma borracha: a direção em que você puxa continua a mesma. Em toda transformação, pergunte quais **direções não mudam**. Elas revelam como a transformação funciona por dentro.

## A definição

$ A v = λ v

O vetor v, não nulo, entra na máquina A e sai apontando na mesma direção, só esticado por λ. v é um **autovetor**; λ, o **autovalor**.

```passos A = [2 1; 1 2]
(1, 0) -> (2, 1)
> Mudou de direção. Não é autovetor.
---
(1, 1) -> (3, 3)
> Mesma direção, três vezes maior. Autovetor, com λ = 3.
---
(1, -1) -> (1, -1)
> Nem se mexeu. Autovetor, com λ = 1.
---
A = "esticar 3 vezes numa diagonal e nada na outra"
> Na base certa, a matriz complicada vira duas esticadas simples.
```

## Como achar

Av = λv equivale a (A - λI)v = 0, com v diferente de zero. Isso só ocorre se A - λI achata o espaço: **det(A - λI) = 0**.

Para [2 1; 1 2]: (2 - λ)² - 1 = 0, então λ = 3 ou λ = 1. Dois atalhos para conferir: a soma dos autovalores é a soma da diagonal (4), e o produto é o determinante (3).

## No computador: aplique muitas vezes

Pegue um vetor qualquer e aplique a matriz repetidamente. A direção do maior autovalor cresce mais que as outras e acaba dominando. É o **método da potência**.

```python rodar
def passo(A, v):
    w = [sum(a * x for a, x in zip(linha, v)) for linha in A]
    m = max(abs(x) for x in w)
    return [x / m for x in w], m

A = [[2, 1], [1, 2]]
v = [1.0, 0.0]
for i in range(1, 13):
    v, m = passo(A, v)
    if i in (1, 2, 4, 8, 12):
        print("volta %2d: direção (%.4f, %.4f)  λ ≈ %.4f" % (i, v[0], v[1], m))
```

## O algoritmo que fez o Google

A importância de uma página depende da importância de quem aponta para ela. Parece circular, mas é uma equação de autovetor: r = Mr. Imagine uma pessoa clicando ao acaso; r é a fração do tempo que ela passa em cada página.

```python rodar
links = {"A": ["B", "C"], "B": ["C"], "C": ["A"], "D": ["C"]}
paginas = sorted(links)
r = {p: 1 / 4 for p in paginas}
for volta in range(60):
    novo = {p: 0.15 / 4 for p in paginas}
    for p in paginas:
        for destino in links[p]:
            novo[destino] += 0.85 * r[p] / len(links[p])
    r = novo
for p in sorted(paginas, key=lambda p: -r[p]):
    print(p, "%.3f" % r[p])
```

C recebe três links e lidera. A recebe só um, mas ele vem de C, e isso vale muito. O 0,15 é a chance de a pessoa se cansar e pular para uma página qualquer.

## Prever o futuro

Se um sistema muda de estado com uma matriz fixa (população por idade, clima de amanhã, mercado), o futuro distante é ditado pelo maior autovalor:

- |λ| > 1: cresce.
- |λ| < 1: desaparece.
- |λ| = 1: estabiliza.

Engenheiros usam os autovalores para saber se um avião ou um robô é estável, e em que frequência uma ponte vibraria perigosamente.

## Diagonalizar

Se há autovetores suficientes para formar uma base, A = PDP⁻¹, com D diagonal. Então A¹⁰⁰ = PD¹⁰⁰P⁻¹, e elevar uma diagonal é elevar cada número. Cem multiplicações de matrizes viram duas.

Matrizes **simétricas** são as mais bem-comportadas: sempre têm autovalores reais e autovetores perpendiculares. Rotações puras no plano não têm autovetor real nenhum: tudo muda de direção.

?? Uma matriz de transição diz: quem usa o app A continua com 90% de chance; quem usa B muda para A com 20%. A longo prazo, como fica o mercado?
== Procure o vetor que não muda: a = 0,9a + 0,2b, com a + b = 1. Então 0,1a = 0,2b, ou a = 2b: A fica com 2/3 e B com 1/3.
== É o autovetor de λ = 1, e não depende de como o mercado estava no começo.

? (1, 1) é autovetor de [4 0; 0 4]?
+ Sim, com autovalor 4
- Sim, com autovalor 1
- Não, pois a matriz é diagonal
- Não, pois ele muda de tamanho
= A(1, 1) = (4, 4) = 4(1, 1). Aliás, para esta matriz, todo vetor não nulo é autovetor.
? Quais são os autovalores de [5 0; 0 2]?
+ 5 e 2
- 7 e 10
- 5 e 0
- 3 e 7
= Em matriz diagonal, eles são os números da diagonal.
? Todos os autovalores de um sistema têm módulo menor que 1. O que acontece com o tempo?
+ Os estados tendem a zero
- Os estados crescem sem limite
- Nada muda
- Os estados oscilam para sempre
= A cada passo, tudo encolhe em todas as direções próprias.

# Mínimos quadrados e projeções
> Espaços, Sistemas
Medições nunca se encaixam perfeitamente. Você tem dez pontos quase alinhados e quer a melhor reta. A álgebra linear tem uma resposta elegante: **projete**.

## Projetar

O sol do meio-dia projeta no chão a sombra de um lápis inclinado. A sombra é o vetor do chão **mais próximo** do lápis, e o que falta (da sombra à ponta) é perpendicular ao chão.

$ projeção de b em a = (a·b ÷ a·a) × a

```passos Projetar b = (2, 3) em a = (4, 0)
b = (2, 3)      a = (4, 0)
> a é o chão.
---
a·b = 8     a·a = 16     8 ÷ 16 = 0,5
> Quanto de a existe em b.
---
0,5 × (4, 0) = (2, 0)
> A sombra.
---
(2, 3) - (2, 0) = (0, 3)
> O resto. Produto escalar com a: 0. Perpendicular, como devia ser.
```

## A melhor reta

Queremos y = ax + b para vários pontos. Cada ponto dá uma equação. Em forma de matriz, as colunas são os valores de x e uma coluna de 1. As previsões possíveis formam um plano dentro de um espaço com tantas dimensões quantos são os pontos. As medições reais estão fora desse plano. A melhor previsão é a **sombra** delas no plano.

Perpendicularidade vira conta: Aᵀ(b - Ax) = 0, ou AᵀAx = Aᵀb.

```python rodar
xs = [1, 2, 3, 4, 5, 6]
ys = [52, 58, 61, 70, 74, 79]
n = len(xs)
sx, sy = sum(xs), sum(ys)
sxx = sum(x * x for x in xs)
sxy = sum(x * y for x, y in zip(xs, ys))
# [sxx sx; sx n] [a; b] = [sxy; sy]
d = sxx * n - sx * sx
a = (sxy * n - sx * sy) / d
b = (sxx * sy - sx * sxy) / d
print("nota = %.2f x horas + %.2f" % (a, b))
restos = [y - (a * x + b) for x, y in zip(xs, ys)]
print("soma dos restos:", abs(round(sum(restos), 9)))
print("restos · xs:", abs(round(sum(r * x for r, x in zip(restos, xs)), 9)))
```

As duas últimas linhas confirmam: o resto é perpendicular às duas colunas.

## Não só retas

"Linear" se refere aos **coeficientes**, e não ao desenho. Para ajustar uma parábola y = ax² + bx + c, basta uma coluna a mais com x². Dá para usar senos, categorias, o que for. A conta não muda.

## Cuidado com o exagero

Com 6 pontos, um polinômio de grau 5 passa por **todos**. Erro zero! E previsões ridículas entre um ponto e outro. Decorar os dados não é aprender: é o **sobreajuste**, o maior problema do aprendizado de máquina. Prefira o modelo mais simples que explique bem, e teste em dados que ele nunca viu.

## Por que quadrados?

- Erros para cima e para baixo não se cancelam.
- A função é suave e tem um único mínimo.
- Tem relação direta com a curva normal.

O preço: um ponto absurdo pesa demais, pois um erro 10 vezes maior conta 100 vezes. Se houver medições muito estranhas, investigue-as, ou use o valor absoluto.

## GPS, robôs e fotos

O GPS recebe sinal de vários satélites, mais do que precisa, cada um com um errinho: mínimos quadrados. Um robô que junta sensores para saber onde está, idem. Montar uma panorâmica alinhando fotos, também.

?? A reta dos estudos deu nota = 5,49 × horas + 46,47. Quem estudar 20 horas tirará 156?
== Não. O modelo foi ajustado com 1 a 6 horas, e fora dessa faixa ninguém garante que a relação continue reta. A nota máxima é 100, aliás.
== Usar o modelo fora da região dos dados chama-se **extrapolar**, e é onde retas perfeitas produzem absurdos.

? Qual é a projeção de (3, 5) no eixo x?
+ (3, 0)
- (0, 5)
- (5, 3)
- (3, 5)
= A sombra no eixo x conserva só a primeira coordenada.
? Na solução de mínimos quadrados, o vetor dos restos é
+ perpendicular às colunas da matriz
- igual a zero
- paralelo às medições
- igual ao vetor das previsões
= Se ainda houvesse sombra dele no plano, daria para melhorar a solução.
? Um polinômio passa exatamente por todos os pontos de treino, mas erra muito em pontos novos. Isso é
+ sobreajuste
- projeção
- regularização
- um sistema sem solução
= Ele decorou os dados, com o ruído junto, em vez de captar a tendência.

# Reduzir dimensões: PCA e SVD
> Autovalores, Matrizes
Uma tabela com 50 colunas quase nunca tem 50 informações independentes. Altura em metros e em centímetros é um exemplo gritante; na vida real, a repetição é sutil. Encontrar as poucas direções que contam a história é um dos usos mais valiosos desta matéria.

## A nuvem de pontos

Marque peso e altura de cem pessoas. A nuvem é alongada: quem é mais alto tende a pesar mais. A direção do comprimento, "tamanho geral", explica quase tudo. A direção da largura conta o resto. A **análise de componentes principais** (PCA) acha essas direções.

1. Tire a média, para centrar a nuvem na origem.
2. Calcule a **matriz de covariância**: quanto cada par de colunas varia junto.
3. Seus autovetores são as direções; os autovalores, a variação em cada uma.

```python rodar
import math
dados = [(2.5, 2.4), (0.5, 0.7), (2.2, 2.9), (1.9, 2.2), (3.1, 3.0),
         (2.3, 2.7), (2.0, 1.6), (1.0, 1.1), (1.5, 1.6), (1.1, 0.9)]
n = len(dados)
mx = sum(p[0] for p in dados) / n
my = sum(p[1] for p in dados) / n
c = [(x - mx, y - my) for x, y in dados]
sxx = sum(x * x for x, y in c) / (n - 1)
syy = sum(y * y for x, y in c) / (n - 1)
sxy = sum(x * y for x, y in c) / (n - 1)
t, d = sxx + syy, sxx * syy - sxy * sxy
r = math.sqrt(t * t / 4 - d)
l1, l2 = t / 2 + r, t / 2 - r
v = (sxy, l1 - sxx)
k = math.sqrt(v[0] ** 2 + v[1] ** 2)
print("autovalores: %.3f e %.3f" % (l1, l2))
print("direção principal: (%.3f, %.3f)" % (v[0] / k, v[1] / k))
print("a primeira direção explica %.1f%% da variação" % (100 * l1 / t))
```

Uma coluna no lugar de duas, perdendo menos de 4%. Com 50 colunas, é comum que 5 bastem.

```passos O PCA em desenho
 y |        . .
   |      . .
   |   . .
   | . .
   +------------ x
> A nuvem é comprida numa direção só.
---
 y |        . ./
   |      . ./
   |   . ./
   | . ./
   +------------ x
> A primeira componente segue o comprimento.
---
 ---.--..---.-.--..--.--->
> Projetando nela, cada ponto vira um número, e a ordem entre eles se mantém.
```

## SVD: a decomposição que serve para tudo

Toda matriz, de qualquer formato, pode ser escrita como **girar, esticar, girar**:

$ A = U Σ Vᵀ

Σ é diagonal, com os **valores singulares** em ordem decrescente: a importância de cada camada. Guardando só as k maiores, tem-se a melhor aproximação possível de posto k.

## Comprimir uma imagem

Uma foto de 1000 × 1000 tem um milhão de números. Com 50 camadas, guardam-se 50 × (1000 + 1000 + 1) ≈ 100 mil, um décimo, e a diferença quase não se vê.

```python rodar
img = [[1, 1, 1, 1, 1, 1],
       [1, 0, 0, 0, 0, 1],
       [1, 0, 0, 0, 0, 1],
       [1, 1, 1, 1, 1, 1]]
R = [[float(x) for x in l] for l in img]

def camada(M):
    v = [1.0] * len(M[0])
    for i in range(60):
        u = [sum(a * b for a, b in zip(l, v)) for l in M]
        v = [sum(M[i][j] * u[i] for i in range(len(M))) for j in range(len(M[0]))]
        k = sum(x * x for x in v) ** 0.5
        v = [x / k for x in v]
    return [sum(a * b for a, b in zip(l, v)) for l in M], v

soma = [[0.0] * 6 for i in range(4)]
for k in range(2):
    u, v = camada(R)
    for i in range(4):
        for j in range(6):
            soma[i][j] += u[i] * v[j]
            R[i][j] -= u[i] * v[j]
    print("com", k + 1, "camada(s):")
    for l in soma:
        print("  ", "".join("#" if x > 0.75 else "+" if x > 0.25 else "." for x in l))
```

Duas camadas reproduzem a moldura inteira, porque o posto dela é 2.

## Recomendar filmes

Monte uma matriz com pessoas nas linhas, filmes nas colunas e notas dentro, quase tudo vazio. Suponha que poucas características ocultas (ação, romance, época) expliquem os gostos. Aproximar a matriz com posto baixo **preenche os buracos**: a nota provável de um filme que você não viu. Foi a base das soluções do famoso prêmio da Netflix, de 2009.

## Cuidados

- **Padronize** as colunas antes do PCA. Se uma está em gramas e outra em metros, a de números maiores vence por bagunça de unidade.
- As componentes são misturas, e nem sempre têm um nome compreensível.
- O PCA só enxerga relações retas.

?? O PCA de uma tabela com 10 colunas deu autovalores 6, 3, 0,5 e o resto quase zero. Quantas componentes você guardaria?
== Duas ou três. As duas primeiras somam 9 de um total perto de 10: 90% da variação.
== Um gráfico dos autovalores ajuda: procure o cotovelo, o ponto onde a queda deixa de ser brusca.

? O que os autovetores da matriz de covariância indicam no PCA?
+ As direções em que os dados mais variam
- Os pontos mais distantes
- As médias das colunas
- As colunas com erro
= Os autovalores dizem quanta variação há em cada uma.
? Por que padronizar as colunas antes do PCA?
+ Para que a unidade de medida não decida a importância
- Para que todas fiquem positivas
- Porque o PCA só aceita números inteiros
- Para aumentar o número de componentes
= Trocar metros por milímetros multiplicaria a variância por um milhão, sem trazer informação nova.
? Guardar só os maiores valores singulares de uma imagem produz
+ uma aproximação que ocupa menos espaço
- uma cópia exata
- uma imagem idêntica, com o dobro do tamanho
- a imagem negativa
= As camadas descartadas contribuem pouco para o resultado.

# Retas, planos e distâncias @11
A que distância o robô está da parede? A parede é um plano, e o robô, um ponto. Uma conta de uma linha responde, desde que você saiba o que é o vetor **normal**.

## Produto vetorial

O produto escalar devolve um número. O **vetorial**, só em 3D, devolve um **vetor** perpendicular aos dois:

$ u × v = (u₂v₃ − u₃v₂, u₃v₁ − u₁v₃, u₁v₂ − u₂v₁)

O tamanho dele é a **área** do paralelogramo formado por u e v. Se der zero, os dois estão na mesma direção. E a ordem importa: v × u aponta para o lado contrário.

É com ele que um jogo sabe para onde uma face está virada: pegue dois lados do triângulo, faça o produto vetorial, e aí está a normal.

## A equação do plano

Um ponto do plano e a sua normal n = (a, b, c) bastam:

$ ax + by + cz + d = 0

Os coeficientes **são** a normal. Substituindo um ponto qualquer, o sinal diz de que lado ele está, e o valor, dividido pelo tamanho de n, é a distância:

$ distância = |a·x₀ + b·y₀ + c·z₀ + d| ÷ |n|

```python rodar
def menos(p, q): return [a - b for a, b in zip(p, q)]
def escalar(u, v): return sum(a * b for a, b in zip(u, v))
def vetorial(u, v): return [u[1]*v[2] - u[2]*v[1], u[2]*v[0] - u[0]*v[2], u[0]*v[1] - u[1]*v[0]]
A, B, C = [0, 0, 0], [4, 0, 0], [0, 3, 0]
n = vetorial(menos(B, A), menos(C, A))
tam = escalar(n, n) ** 0.5
print("normal:", n, "| área do triângulo:", tam / 2)
for p in [[1, 1, 5], [1, 1, -2], [2, 1, 0]]:
    d = escalar(n, menos(p, A)) / tam
    print(p, "distância", abs(d), "->", "na frente" if d > 0 else "atrás" if d < 0 else "no plano")
```

## A reta

Um ponto e uma direção: P(t) = P₀ + t·v. Pense em t como o **tempo**, e a reta é um caminho. Para saber onde um laser bate na parede, ponha a reta dentro da equação do plano e ache o t:

$ t = −(n·P₀ + d) ÷ (n·v)

Se n·v é zero, o laser anda **paralelo** à parede e nunca bate. Se t é negativo, a parede está atrás. É esse cálculo, repetido milhões de vezes, que faz os gráficos com traçado de raios.

```ligar O que cada resultado significa?
n·v igual a zero = a reta é paralela ao plano
t negativo = o plano ficou para trás
produto vetorial igual a zero = os vetores têm a mesma direção
produto escalar igual a zero = os vetores são perpendiculares
```

?? Dois triângulos da mesma parede de um jogo aparecem, um claro e outro escuro, embora a luz seja a mesma. O que pode ser?
== Os vértices de um deles foram listados na ordem contrária. A normal saiu **virada** para dentro.
== Basta trocar dois vértices. Por isso os programas de 3D combinam sempre a mesma ordem, a anti-horária vista de fora.

? O produto vetorial de dois vetores resulta em
+ um vetor perpendicular aos dois
- um número
- a soma dos dois
- um vetor paralelo ao primeiro deles
= E o seu tamanho é a área do paralelogramo.
? No plano 2x + 3y − z + 5 = 0, o vetor normal é
+ (2, 3, −1)
- (2, 3, 5)
- (5, 0, 0)
- (−1, 3, 2)
= São os coeficientes de x, y e z.
? Um raio tem direção v e o plano, normal n. Se n·v = 0,
+ o raio é paralelo ao plano
- o raio bate de frente
- o plano não existe
- a distância é zero
= Ele nunca cruza o plano, a menos que já esteja nele.

# Bases melhores: Gram-Schmidt @12
Um robô mede a posição com dois sensores tortos: um aponta para o leste, e o outro, para o nordeste. Dá para usar, mas cada conta fica feia. Melhor **endireitar** os eixos primeiro.

## Por que perpendicular é bom

Em uma base **ortonormal**, os vetores são perpendiculares entre si e têm tamanho 1. Aí, achar a coordenada é só um produto escalar, sem sistema para resolver:

$ coordenada na direção q = v · q

A inversa da matriz também sai de graça: é a **transposta**. Rotação é isso, e por isso desfazer uma rotação custa nada.

## A receita

Do segundo vetor, tire a **sombra** que ele faz sobre o primeiro. O que sobra é perpendicular. Divida pelo tamanho.

```passos Endireitar u = (3, 4) e v = (5, 0)
q₁ = u ÷ |u| = (3, 4) ÷ 5 = (0,6; 0,8)
> O primeiro só precisa ter tamanho 1.
---
sombra = v · q₁ = 5 × 0,6 = 3
> Quanto de v anda na direção de q₁.
---
resto = v − 3·q₁ = (5, 0) − (1,8; 2,4) = (3,2; −2,4)
> O que v tem de novo.
---
q₂ = resto ÷ 4 = (0,8; −0,6)
> Confira: 0,6 × 0,8 + 0,8 × (−0,6) = 0.
```

```python rodar
def escalar(u, v): return sum(a * b for a, b in zip(u, v))
def gram_schmidt(vetores):
    base = []
    for v in vetores:
        w = v[:]
        for q in base:
            s = escalar(w, q)
            w = [a - s * b for a, b in zip(w, q)]
        tam = escalar(w, w) ** 0.5
        if tam < 1e-9:
            print("  ", v, "não traz direção nova: descartado")
            continue
        base.append([a / tam for a in w])
    return base
for q in gram_schmidt([[1, 1, 0], [1, 0, 1], [2, 1, 1], [0, 1, 1]]):
    print([round(x, 3) for x in q])
```

O terceiro vetor era a soma dos dois primeiros, e o método **percebeu**. De quebra, você ganhou um jeito de contar a dimensão.

## QR

Guardar os q em uma matriz Q e os números usados em uma matriz triangular R dá a fatoração **A = QR**. É ela que as bibliotecas usam para mínimos quadrados e para achar autovalores, porque girar não aumenta o erro de arredondamento.

## Onde aparece

```classificar Que propriedade está sendo usada?
Inversa é a transposta: desfazer a rotação da câmera de um jogo; voltar do sistema do robô para o da sala
Coordenada é um produto escalar: medir quanto do som é grave; ver quanto uma foto parece com um rosto padrão
Vetor sem novidade é descartado: descobrir que um sensor repete a soma dos outros dois; achar colunas repetidas em uma tabela
```

A decomposição do som em graves e agudos usa a mesma ideia, com ondas no lugar das setas: elas são "perpendiculares" entre si.

?? Depois de mil rotações seguidas, o objeto do jogo começou a **encolher** e entortar. O que aconteceu, e como corrigir?
== O arredondamento acumulado fez as colunas da matriz perderem o tamanho 1 e o ângulo reto.
== De tempos em tempos, passe Gram-Schmidt nas colunas. É o que os motores de jogo fazem, chamado de reortonormalizar.

? Em uma base ortonormal, a coordenada de v na direção q é
+ o produto escalar de v com q
- o produto vetorial
- a soma das coordenadas
- o tamanho de v
= Não é preciso resolver um sistema.
? A inversa de uma matriz de rotação é
+ a sua transposta
- ela mesma
- a matriz nula de mesmo tamanho
- o dobro dela
= Suas colunas são ortonormais.
? No processo de Gram-Schmidt, um vetor cujo resto é zero
+ é combinação dos anteriores
- é o mais importante
- tem tamanho 1
- é perpendicular a todos os demais
= Ele não acrescenta uma direção nova.

# Cadeias de Markov e o PageRank @13
Amanhã chove? Depende de hoje. Depois de amanhã? Depende de amanhã. Empilhe essa ideia em uma matriz e você consegue prever o clima, a fila do banco e, com um pouco de ousadia, a página mais importante da internet.

## Só o presente conta

Em uma **cadeia de Markov**, o próximo estado depende apenas do atual, com probabilidades fixas. Se hoje faz sol, 80% de chance de sol amanhã; se chove, 40%.

Escreva isso em uma matriz em que cada coluna é "de onde vim" e soma 1. Multiplicar pela matriz é **avançar um dia**. Multiplicar n vezes é avançar n dias.

```python rodar
P = [[0.8, 0.4],      # chance de sol amanhã, vindo de sol e de chuva
     [0.2, 0.6]]
def passo(P, v): return [sum(P[i][j] * v[j] for j in range(len(v))) for i in range(len(v))]
for inicio, nome in [([1, 0], "hoje sol"), ([0, 1], "hoje chuva")]:
    v = inicio
    linha = []
    for dia in range(1, 9):
        v = passo(P, v)
        linha.append("%.2f" % v[0])
    print(nome, "-> chance de sol:", " ".join(linha))
```

Não importa como começa: os dois chegam a **0,67**. Esse é o **estado estacionário**, o vetor que a matriz não muda. Em outras palavras, é um **autovetor** com autovalor 1.

## O surfista aleatório

Em 1998, Larry Page e Sergey Brin imaginaram alguém clicando em links ao acaso. Onde ele passa mais tempo? As páginas apontadas por páginas **importantes** ganham mais visitas. E, de vez em quando (15% das vezes), ele se cansa e vai para uma página qualquer, o que evita ficar preso em um beco.

```python rodar
links = {"A": ["B", "C"], "B": ["C"], "C": ["A"], "D": ["C"]}
nomes = sorted(links)
nota = {p: 1 / 4 for p in nomes}
for volta in range(50):
    nova = {p: 0.15 / 4 for p in nomes}
    for de in nomes:
        for para in links[de]:
            nova[para] += 0.85 * nota[de] / len(links[de])
    nota = nova
for p in sorted(nomes, key=lambda p: -nota[p]):
    print(p, "%.3f" % nota[p], "#" * int(nota[p] * 60))
```

C ganha, porque três páginas apontam para ela. A fica em segundo com um link **só**, mas que link: vem de C. E D, para quem ninguém aponta, fica com o mínimo.

## Outros usos

```ligar Junte o uso ao que é o estado
prever a próxima palavra = a última palavra digitada
manutenção de uma máquina = boa, gasta ou quebrada
jogo de tabuleiro = a casa em que o peão está
fidelidade de clientes = a marca usada neste mês
```

O teclado do celular começou assim. Os modelos de linguagem atuais fazem muito mais, porque olham milhares de palavras para trás, e não só a última.

## Cuidado com a hipótese

"Só o presente conta" é uma **simplificação**. Se um cliente que já reclamou três vezes tem mais chance de sair, o estado "cliente" é pobre demais. A saída é enriquecer o estado: "cliente com três reclamações".

?? Um dono de site cria mil páginas que apontam para a dele. No PageRank simples, funciona?
== Um pouco: cada página nova recebe a nota mínima do salto ao acaso e a repassa. Por isso surgiram as "fazendas de links".
== Os buscadores passaram a detectar esses grupos, e hoje usam centenas de outros sinais.

? Em uma cadeia de Markov, o próximo estado depende
+ apenas do estado atual
- de toda a história
- do primeiro estado
- do acaso, sem nenhuma relação com o atual
= É a propriedade que define a cadeia.
? O estado estacionário é um autovetor com autovalor
+ 1
- 0
- 2
- −1
= A matriz aplicada a ele devolve ele mesmo.
? No PageRank, um único link pode valer muito se
+ vier de uma página importante
- for azul
- estiver no fim da página
- vier de uma página sem visitas
= Cada página reparte a própria nota entre os links que tem.

# Projeto: uma cena 3D na mão
> Transformações, Matrizes
Para fechar, vamos juntar vetores, produtos e matrizes no que acontece a cada quadro de um jogo: pegar um objeto em 3D, girá-lo e desenhá-lo na tela plana.

## A linha de montagem

```passos Do mundo à tela
modelo: os cantos do cubo em torno de (0, 0, 0)
> O objeto é descrito em relação ao próprio centro.
---
modelo -> mundo: gira e coloca no lugar
> Matriz do objeto. Cada objeto da cena tem a sua.
---
mundo -> câmera: tudo se move ao contrário da câmera
> Andar para a frente é o mesmo que o mundo vir para trás.
---
câmera -> tela: divide pela distância
> Perspectiva: o que está longe fica menor.
```

## Girar em 3D

Em torno do eixo y, x e z giram, e y fica parado. É a matriz 2 × 2 de rotação encaixada numa 3 × 3:

$ Ry = [cos θ  0  sen θ;  0  1  0;  −sen θ  0  cos θ]

## Perspectiva

Um poste duas vezes mais longe parece ter metade da altura. Basta dividir: x_tela = x/z, y_tela = y/z. A divisão não é linear, então nenhuma matriz a faz sozinha; as placas de vídeo guardam z na quarta coordenada e dividem no final.

```python rodar
import math

def gira_y(p, t):
    x, y, z = p
    return (x * math.cos(t) + z * math.sin(t), y, -x * math.sin(t) + z * math.cos(t))

def gira_x(p, t):
    x, y, z = p
    return (x, y * math.cos(t) - z * math.sin(t), y * math.sin(t) + z * math.cos(t))

cantos = [(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
arestas = [(a, b) for a in range(8) for b in range(a + 1, 8)
           if sum(p != q for p, q in zip(cantos[a], cantos[b])) == 1]

L, A = 44, 19
tela = [[" "] * L for i in range(A)]
pts = []
for c in cantos:
    x, y, z = gira_x(gira_y(c, 0.6), 0.4)
    z += 4
    pts.append((L / 2 + 40 * x / z, A / 2 - 20 * y / z))
for a, b in arestas:
    (x1, y1), (x2, y2) = pts[a], pts[b]
    for i in range(61):
        t = i / 60
        col, lin = int(x1 + (x2 - x1) * t), int(y1 + (y2 - y1) * t)
        if 0 <= lin < A and 0 <= col < L:
            tela[lin][col] = "*"
print("\n".join("".join(l) for l in tela))
```

Mude os ângulos 0.6 e 0.4 e veja o cubo girar. Ao mudar o `4` para `3`, a câmera se aproxima, e a perspectiva fica mais forte.

## Que faces aparecem?

O **produto vetorial** de dois vetores dá um terceiro, perpendicular aos dois. Aplicado a dois lados de uma face, fornece a **normal**: para onde ela está virada. O produto escalar da normal com a direção da câmera diz se a face está à vista.

$ a × b = (a₂b₃ − a₃b₂,  a₃b₁ − a₁b₃,  a₁b₂ − a₂b₁)

```python rodar
def cruz(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])

normal = cruz((1, 0, 0), (0, 1, 0))
luz = (0, 0.6, 0.8)
brilho = sum(n * l for n, l in zip(normal, luz))
print("normal:", normal)
print("brilho da face:", max(0, brilho))
```

A mesma conta dá o **brilho**: quanto mais a face olha para a luz, mais clara. Essa é a iluminação difusa, que você reencontra em Computação gráfica.

## Tudo o que você usou

| Ideia | Papel na cena |
|---|---|
| Vetor | posição, direção, cor |
| Matriz | girar, mover, projetar |
| Produto de matrizes | juntar todos os movimentos em um |
| Produto escalar | brilho, frente ou costas |
| Produto vetorial | normal da face |
| Mudança de base | do mundo para a câmera |

Uma placa de vídeo repete isso para milhões de pontos, 60 vezes por segundo. E, como uma camada de rede neural também é uma matriz vezes um vetor, a mesma placa treina inteligência artificial.

## Onde continuar

Experimente o NumPy em Python, que resolve sistemas e decompõe matrizes numa linha. Depois, em Computação gráfica, acrescente luz e textura; em Inteligência artificial, troque o cubo por dados.

?? Para a câmera andar 2 para a direita, que matriz se aplica ao mundo?
== Uma translação de 2 para a **esquerda**. Em geral, a matriz da visão é a inversa da matriz que posiciona a câmera.
== Para rotações, a inversa é a transposta, então a conta sai de graça.

? Em perspectiva, um objeto na posição x = 6 e z = 3 aparece em x_tela =
+ 2
- 18
- 3
- 9
= Divide-se pela profundidade: 6 ÷ 3.
? O produto vetorial de dois vetores do espaço resulta em
+ um vetor perpendicular aos dois
- um número
- a soma dos dois
- uma matriz de rotação
= Serve para achar a normal de uma face. Quem dá um número é o produto escalar.
? Por que juntar todas as transformações em uma só matriz antes de aplicá-la aos pontos?
+ Cada ponto passa por uma multiplicação em vez de várias
- Porque a ordem deixa de importar
- Para que a imagem tenha mais cores
- Porque pontos não aceitam mais de uma matriz
= Com um milhão de pontos, economizar multiplicações por ponto faz toda a diferença.
