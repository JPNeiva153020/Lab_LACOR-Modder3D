mercado: Simulação, jogos, engenharia, finanças e aprendizado de máquina vivem de cálculo numérico. Quem entende o erro da conta evita defeitos que ninguém mais consegue explicar, e bibliotecas como NumPy e SciPy viram ferramentas, e não caixas-pretas.
referencias:
- Márcia Ruggiero e Vera Lopes. **Cálculo numérico: aspectos teóricos e computacionais**. O livro brasileiro mais adotado.
- Richard Burden e Douglas Faires. **Análise numérica**. Mais completo.
- [Documentação do SciPy](https://docs.scipy.org/doc/scipy/). As versões profissionais do que se faz aqui, em inglês.
- [REAMAT, da UFRGS](https://www.ufrgs.br/reamat/). Livro aberto de cálculo numérico, em português.

# O computador erra a conta
Some 0,1 com 0,2 em quase qualquer linguagem. O resultado não é 0,3. Não é defeito: é o preço de guardar números infinitos em um espaço finito. Este curso é sobre viver bem com isso.

## Números com espaço contado

Um número real no computador é guardado em **ponto flutuante**, como a notação científica: sinal, dígitos significativos e expoente, tudo em base 2. No formato mais comum, de 64 bits, cabem cerca de **16 algarismos** significativos.

O 0,1 em binário é uma dízima, como 1/3 em decimal. É preciso cortar, e o corte deixa um resto.

```python rodar
soma = 0
for _ in range(10000):
    soma += 0.1
print("dez mil vezes 0,1 =", soma)
print("é igual a 1000?", soma == 1000)
print("está perto o bastante?", abs(soma - 1000) < 0.01)
e = 1.0
passos = 0
while 1 + e / 2 != 1:
    e /= 2
    passos += 1
print("menor diferença que a máquina percebe perto de 1: %.1e, com %d bits" % (e, passos))
```

O último número é o **épsilon da máquina**. O valor depende de quantos bits a sua linguagem usa.

**Regra de ouro:** nunca compare números reais com `==`. Compare a **distância** com uma tolerância. E dinheiro se guarda em **centavos**, com números inteiros.

## Os tipos de erro

- **Erro do modelo:** desprezei o atrito.
- **Erro dos dados:** a régua mede de milímetro em milímetro.
- **Erro de truncamento:** parei a soma infinita no quinto termo.
- **Erro de arredondamento:** faltaram dígitos.

```classificar Que tipo de erro?
Modelo: tratar o robô como um ponto sem tamanho; ignorar a resistência do ar
Dados: a balança só mostra gramas inteiros; o sensor tem ruído
Truncamento: usar só três termos da série do seno; andar em passos de 0,1 segundo
Arredondamento: guardar 1/3 com 16 dígitos; somar um milhão de vezes 0,1
```

## Absoluto e relativo

$ erro absoluto = |valor exato − aproximado|
$ erro relativo = erro absoluto ÷ |valor exato|

Errar 1 metro na distância até a Lua é uma façanha. Errar 1 metro na altura de uma porta é um desastre. Por isso o **relativo** costuma dizer mais.

## Cancelamento

Subtrair números quase iguais joga fora os dígitos bons e deixa os ruins:

```python rodar
def raizes_ingenuo(a, b, c):
    d = (b * b - 4 * a * c) ** 0.5
    return (-b + d) / (2 * a)
def raizes_cuidadoso(a, b, c):
    d = (b * b - 4 * a * c) ** 0.5
    return 2 * c / (-b - d)            # a mesma raiz, sem subtrair vizinhos
for b in [10, 1000, 100000, 100000000]:
    print("b = %9d  ingênuo %.10g   cuidadoso %.10g" % (b, raizes_ingenuo(1, b, 1), raizes_cuidadoso(1, b, 1)))
```

As duas fórmulas são **iguais no papel**. Na máquina, a primeira desanda quando b cresce. Em cálculo numérico, reescrever a fórmula é uma ferramenta de trabalho.

?? Em 1991, um sistema de defesa antimíssil falhou depois de 100 horas ligado, e 28 pessoas morreram. Ele contava o tempo somando décimos de segundo. O que aconteceu?
== O 0,1 cortado deixava um erro minúsculo por soma. Em 100 horas, o relógio estava cerca de um terço de segundo errado, e um míssil anda centenas de metros nesse tempo.
== Contar décimos com um **inteiro** e dividir só no fim evitaria o acúmulo.

? Por que 0,1 + 0,2 não dá exatamente 0,3 no computador?
+ Porque 0,1 e 0,2 são dízimas em base 2 e precisam ser cortados
- Porque o processador tem defeito
- Porque a soma é feita de trás para a frente
- Porque faltou memória
= O corte deixa um erro pequeno, que aparece no fim.
? Como comparar dois números reais calculados?
+ Vendo se a diferença é menor que uma tolerância
- Com o operador de igualdade
- Convertendo para texto
- Não é possível comparar
= Resultados quase iguais podem diferir no último dígito.
? O cancelamento catastrófico acontece ao
+ subtrair números muito próximos
- multiplicar por zero
- somar dois números inteiros grandes
- dividir por dois
= Os dígitos corretos se anulam, e sobram os errados.

# Achar zeros: a bisseção
Que juros a loja está cobrando, se a TV de R$ 1.000 sai por 12 parcelas de R$ 100? Não há fórmula que isole a taxa. Mas dá para **caçar** a resposta.

## Zero de função

Muitos problemas viram "ache o x em que f(x) = 0". A taxa é o ponto em que o valor das parcelas, trazido para hoje, menos 1.000, dá zero.

## A ideia

Se f é contínua e troca de sinal entre a e b, há um zero no meio. É o **teorema de Bolzano**. Então corte ao meio, veja em qual metade o sinal muda, e repita. É a busca binária dos números reais.

```ordenar python Monte a bisseção
def bissecao(f, a, b, tolerancia):
    while b - a > tolerancia:
        m = (a + b) / 2
        if f(a) * f(m) <= 0:
            b = m
        else:
            a = m
    return (a + b) / 2
```

## Em uso

```python rodar
def f(i):
    return sum(100 / (1 + i) ** m for m in range(1, 13)) - 1000
a, b = 0.0001, 0.5
print("nas pontas: %.1f e %.1f (sinais diferentes, há zero)" % (f(a), f(b)))
for passo in range(1, 21):
    m = (a + b) / 2
    if f(a) * f(m) <= 0: b = m
    else: a = m
    if passo in (1, 2, 3, 5, 10, 15, 20):
        print("passo %2d: entre %.5f e %.5f" % (passo, a, b))
print("juros de %.2f%% ao mês" % (100 * (a + b) / 2))
```

## Quantos passos?

Cada passo corta o erro pela metade:

$ n ≥ log₂((b − a) ÷ tolerância)

De um intervalo de tamanho 1 até um milionésimo, 20 passos. Dez passos a mais dão três casas a mais. É lento para os padrões da área e tem uma virtude rara: **sempre funciona**, se o sinal muda.

## Onde tropeça

- **Zero que encosta e volta**, como x²: o sinal não muda.
- **Dois zeros** no intervalo: os sinais das pontas são iguais, e parece não haver nenhum.
- **Descontinuidade:** 1/x troca de sinal em 0 sem passar por zero.

Por isso, **olhe a função** antes. Faça uma tabela de valores em passos largos e procure as trocas de sinal:

```python rodar
f = lambda x: x ** 3 - 6 * x * x + 9 * x - 2
anterior = f(-1)
for k in range(-1, 6):
    y = f(k)
    print("f(%2d) = %4d %s" % (k, y, "<- trocou de sinal" if k > -1 and y * anterior < 0 else "<- zero!" if y == 0 else ""))
    anterior = y
```

A tabela acusa uma troca entre 0 e 1, um zero em 2 e outra troca entre 3 e 4. Três intervalos, três buscas.

## Quando parar

Três critérios: o intervalo ficou menor que a tolerância; f(m) está perto de zero; chegou ao máximo de passos. Use sempre o terceiro **junto** com outro. Laço sem limite, um dia, não para.

?? Alguém pediu tolerância de 1e-20 com números de 64 bits, e o programa nunca termina. Por quê?
== Perto de 1, a máquina não distingue diferenças menores que 1e-16. O intervalo para de encolher.
== Tolerância menor que o épsilon é um pedido impossível.

? A bisseção exige que, nas pontas do intervalo, a função
+ tenha sinais opostos
- seja positiva
- tenha exatamente o mesmo valor
- seja igual a zero
= Com a continuidade, isso garante um zero no meio.
? Partindo de um intervalo de tamanho 8, quantas bisseções levam a um de tamanho 1?
+ 3
- 8
- 4
- 7
= 8, 4, 2, 1.
? Por que a bisseção não acha o zero de f(x) = x²?
+ Porque a função não troca de sinal
- Porque ela não tem zero
- Porque ela é descontínua
- Porque o zero é negativo
= Ela encosta em zero e volta a subir.

# Newton e a secante
A bisseção só olha o **sinal**. É como procurar uma casa perguntando "para cá ou para lá?". Newton pergunta também a **inclinação** da rua, e chega em cinco passos onde a outra leva cinquenta.

## Seguir a tangente

Do ponto atual, trace a reta tangente e veja onde ela corta o eixo:

$ x_novo = x − f(x) ÷ f′(x)

Para achar √2, o zero de x² − 2:

```python rodar
x = 1.0
print("passo 0: %.12f" % x)
for k in range(1, 6):
    x = x - (x * x - 2) / (2 * x)
    print("passo %d: %.12f  erro %.1e" % (k, x, abs(x * x - 2)))
```

O número de casas certas **dobra** a cada passo: é a convergência **quadrática**. Os babilônios já calculavam raízes assim, na forma "a média entre x e 2/x", que é a mesma conta.

```passos Por que é a mesma conta
x − (x² − 2) ÷ (2x)
> A fórmula de Newton.
---
(2x² − x² + 2) ÷ (2x)
> Mesmo denominador.
---
(x² + 2) ÷ (2x)
> Junta os termos.
---
(x + 2/x) ÷ 2
> A média entre x e 2/x.
```

## Quando dá errado

- **Derivada perto de zero:** a tangente é quase horizontal, e o próximo ponto vai parar longe.
- **Chute ruim:** converge para outro zero ou fica em ciclo.

```python rodar
def newton(f, d, x, n=30):
    for k in range(n):
        if d(x) == 0: return "derivada zero, travou"
        novo = x - f(x) / d(x)
        if abs(novo - x) < 1e-6: return "x = %.4f em %d passos" % (novo, k + 1)
        x = novo
    return "não convergiu em %d passos" % n
f = lambda x: x ** 3 - 2 * x + 2
d = lambda x: 3 * x * x - 2
for inicio in [-2, 0, 0.5, 3]:
    print("começando em %4.1f: %s" % (inicio, newton(f, d, inicio)))
```

Começando em 0, ele pula para 1, volta a 0, e assim para sempre. O chute 3 leva 19 passos, rodando à toa até cair perto da raiz. Na prática se combina: bisseção para chegar perto, Newton para o acabamento.

## Secante: sem derivada

Se a derivada é trabalhosa, use a reta pelos **dois últimos** pontos:

$ x_novo = x₁ − f(x₁) × (x₁ − x₀) ÷ (f(x₁) − f(x₀))

Quase tão rápida, e só pede f. As bibliotecas profissionais usam o **método de Brent**, que mistura bisseção, secante e uma curva: rápido quando dá, seguro quando não dá.

```completar python Complete o passo da secante
def passo(f, x0, x1):
    y0, y1 = f(x0), f(x1)
    novo = x1 - {{y1}} * (x1 - {{x0}}) / (y1 - {{y0}})
    return x1, novo
```

## Comparar

| Método | Precisa de | Casas por passo | Garantia |
|---|---|---|---|
| Bisseção | troca de sinal | 0,3 | sim |
| Secante | dois chutes | cresce 1,6 vez | não |
| Newton | chute e derivada | dobra | não |

?? Um jogo calcula 1/√x milhões de vezes por segundo. Como Newton ajuda?
== Um chute inicial bom, tirado dos próprios bits do número, e **um** passo de Newton já dão precisão suficiente. Foi um truque famoso do jogo Quake III.
== Hoje o processador faz isso em uma instrução.

? No método de Newton, o próximo ponto é onde
+ a reta tangente cruza o eixo x
- o intervalo é cortado bem ao meio
- a função é máxima
- a derivada é zero
= Daí a fórmula x − f(x)/f′(x).
? Uma aplicação de Newton a x² − 9 com x = 3 dá
+ 3
- 0
- 6
- 1,5
= f(3) = 0: já está no zero, e não se move.
? A vantagem da secante sobre Newton é
+ não precisar da derivada
- ser sempre mais rápida
- garantir sempre a convergência
- usar um só chute
= Ela estima a inclinação com dois pontos.

# Sistemas lineares: Gauss
Três sensores, três equações, três incógnitas. No papel, dá. Um simulador de ponte tem cem mil. A técnica é a **mesma**, com um cuidado que o papel não ensina.

## Escalonar

A eliminação de Gauss transforma o sistema em um triângulo, zerando coluna por coluna, e resolve de baixo para cima.

```passos Um sistema pequeno
2x + y = 5 e 4x + 3y = 11
> Queremos sumir com o x da segunda.
---
multiplicador = 4 ÷ 2 = 2
> Quantas vezes a primeira cabe na segunda.
---
2ª − 2 × 1ª: 0x + 1y = 1
> A segunda agora só tem y.
---
y = 1, e 2x + 1 = 5, então x = 2
> Substituição de baixo para cima.
```

```python rodar
def gauss(A, b, pivotar=True):
    n = len(b)
    M = [linha[:] + [v] for linha, v in zip(A, b)]
    for c in range(n):
        if pivotar:
            p = max(range(c, n), key=lambda i: abs(M[i][c]))
            M[c], M[p] = M[p], M[c]
        for i in range(c + 1, n):
            m = M[i][c] / M[c][c]
            for j in range(c, n + 1):
                M[i][j] -= m * M[c][j]
    x = [0] * n
    for i in range(n - 1, -1, -1):
        x[i] = (M[i][n] - sum(M[i][j] * x[j] for j in range(i + 1, n))) / M[i][i]
    return x
print("três incógnitas:", [round(v, 6) for v in gauss([[2, 1, -1], [-3, -1, 2], [-2, 1, 2]], [8, -11, -3])])
A, b = [[1e-20, 1], [1, 1]], [1, 2]
print("sem trocar linhas:", gauss(A, b, False))
print("trocando linhas:  ", gauss(A, b, True))
```

O segundo sistema tem solução quase exata x = 1, y = 1. Sem trocar as linhas, a conta devolve x = 0. Nenhum erro, nenhum aviso.

## Pivotar

Dividir por um número minúsculo amplia o arredondamento. O **pivotamento parcial** põe na frente a linha com o maior valor da coluna. São duas linhas de código que separam o certo do absurdo, e é por isso que nenhuma biblioteca séria resolve um sistema sem elas. Se você escrever a sua, teste com o caso acima antes de confiar.

## Quanto custa

$ cerca de n³ ÷ 3 multiplicações

Dobrou o tamanho, oito vezes mais trabalho. Se a mesma matriz é usada com vários lados direitos, vale guardar a fatoração **LU**: o trabalho pesado se faz uma vez, e cada resposta depois custa só n².

```ordenar texto A receita da eliminação com pivotamento
Escolher a coluna atual
Achar a linha com o maior valor em módulo nessa coluna
Trocar essa linha de lugar com a atual
Zerar os valores abaixo do pivô
Passar para a próxima coluna
Resolver de baixo para cima
```

## Sistemas mal condicionados

```python rodar
def resolve(a, b, c, d, e, f):
    det = a * d - b * c
    return (e * d - b * f) / det, (a * f - e * c) / det
print("medida original:   x = %.2f, y = %.2f" % resolve(1, 1, 1, 1.001, 2, 2.001))
print("0,05%% de diferença: x = %.2f, y = %.2f" % resolve(1, 1, 1, 1.001, 2, 2.002))
```

Mudou a terceira casa de uma medida, e a resposta foi parar em outro lugar. As duas retas são quase **paralelas**, e o cruzamento escorrega. Nenhum algoritmo conserta isso: o problema está nos **dados**. O **número de condição** da matriz avisa quando desconfiar.

?? Um robô calcula a posição pela distância a dois postes colocados quase no mesmo lugar. O programa está certo, e a posição pula. O que fazer?
== Os postes juntos dão equações quase iguais: sistema mal condicionado.
== **Afaste os postes.** Às vezes, a melhor solução numérica é física.

? O pivotamento parcial serve para
+ evitar divisões por números muito pequenos
- diminuir o número de incógnitas
- deixar o sistema simétrico
- calcular a derivada
= Isso segura o crescimento do erro de arredondamento.
? Resolver por Gauss um sistema com o dobro de incógnitas custa cerca de
+ 8 vezes mais
- 2 vezes mais
- 4 vezes mais
- 16 vezes mais
= O custo cresce com n³.
? Em um sistema mal condicionado,
+ pequenas mudanças nos dados mudam muito a resposta
- não existe solução
- a matriz é sempre a identidade
- o método de Gauss não pode ser usado
= Há solução, mas ela é sensível às medidas.

# Sistemas grandes: ir chegando perto
Uma chapa de metal dividida em um milhão de quadradinhos: cada um tem a temperatura média dos vizinhos. São um milhão de equações, quase todas com **zeros**. Gauss encheria a memória. Melhor chutar e corrigir.

## Jacobi

Isole cada incógnita na sua equação e use os valores da volta anterior:

$ 10x + y = 12 → x = (12 − y) ÷ 10
$ 2x + 8y = 18 → y = (18 − 2x) ÷ 8

```python rodar
A = [[10, 1, 1], [2, 8, 1], [1, 1, 5]]
b = [12, 11, 7]
def jacobi(x):
    return [(b[i] - sum(A[i][j] * x[j] for j in range(3) if j != i)) / A[i][i] for i in range(3)]
def seidel(x):
    x = x[:]
    for i in range(3):
        x[i] = (b[i] - sum(A[i][j] * x[j] for j in range(3) if j != i)) / A[i][i]
    return x
for nome, metodo in [("Jacobi", jacobi), ("Gauss-Seidel", seidel)]:
    x = [0, 0, 0]
    for k in range(1, 40):
        novo = metodo(x)
        erro = max(abs(a - c) for a, c in zip(novo, x))
        x = novo
        if erro < 1e-6: break
    print("%-13s %2d voltas: %s" % (nome, k, [round(v, 5) for v in x]))
```

O **Gauss-Seidel** usa cada valor novo assim que sai. Costuma levar cerca de metade das voltas. O Jacobi tem outra vantagem: cada conta é independente, então dá para fazer todas **ao mesmo tempo**, em uma placa de vídeo.

## Quando converge

Uma garantia fácil de conferir é a **diagonal dominante**: em cada linha, o valor da diagonal é maior que a soma dos outros, em módulo.

```classificar A diagonal domina?
Sim (converge): 10, 1, 1 com o 10 na diagonal; 4, −1, −1 com o 4 na diagonal; 8, 3, 2 com o 8 na diagonal
Não garante: 1, 5, 2 com o 1 na diagonal; 3, 3, 3 com o 3 na diagonal; 2, 1, 4 com o 2 na diagonal
```

Às vezes basta **trocar a ordem** das equações para a diagonal dominar.

## A chapa de metal

```python rodar
n = 9
T = [[0.0] * n for _ in range(n)]
for j in range(n): T[0][j] = 100.0          # borda de cima quente
for volta in range(1, 500):
    maior = 0
    for i in range(1, n - 1):
        for j in range(1, n - 1):
            novo = (T[i-1][j] + T[i+1][j] + T[i][j-1] + T[i][j+1]) / 4
            maior = max(maior, abs(novo - T[i][j]))
            T[i][j] = novo
    if maior < 0.01: break
print("estabilizou em", volta, "voltas")
for linha in T: print(" ".join("%3.0f" % v for v in linha))
```

Você acabou de resolver 49 equações **sem escrever a matriz**. É assim que se simulam calor, pressão e campos elétricos.

## Matriz esparsa

Se 99,99% são zeros, guarde só o resto: posição e valor. Um milhão por um milhão, que ocuparia 8 terabytes, cabe em alguns megabytes. Redes sociais, mapas e páginas da internet são matrizes esparsas. O PageRank original do Google era um método iterativo em uma delas: cada página recebia importância das que apontavam para ela, volta após volta, até os números pararem de mudar.

?? O programa parou porque a mudança entre voltas ficou abaixo de 0,001. A resposta tem esse erro?
== Não necessariamente. Se ele anda devagar, mudar pouco pode ser só **lentidão**.
== Confira o **resíduo**: ponha x de volta no sistema e veja quanto falta para dar b.

? A diferença entre Gauss-Seidel e Jacobi é que o primeiro
+ usa os valores novos assim que são calculados
- não precisa de chute inicial
- resolve só sistemas de duas equações
- troca as linhas de lugar
= Por isso costuma convergir em menos voltas.
? Uma condição que garante a convergência é
+ a diagonal dominante
- a matriz ter muitos zeros
- o chute inicial ser zero
- haver mais equações que incógnitas
= Em cada linha, a diagonal supera a soma dos demais em módulo.
? Métodos iterativos são preferidos quando a matriz é
+ enorme e esparsa
- pequena, cheia e simétrica
- de duas linhas
- a identidade
= Eles tocam só nos valores que não são zero.

# Interpolação: passar pelos pontos
O sensor mediu 20 °C às 8h, 26 °C às 10h e 30 °C às 14h. E às 11h? Alguém precisa preencher o que não foi medido, com critério.

## Linha reta

A mais simples: ligue os vizinhos. Das 10h às 14h, 4 graus em 4 horas; às 11h, 27 °C. É o que faz a maioria dos mapas, jogos e gráficos.

$ y = y₀ + (y₁ − y₀) × (x − x₀) ÷ (x₁ − x₀)

## Polinômio

Por n + 1 pontos passa **um só** polinômio de grau até n. A forma de **Lagrange** o escreve direto: cada ponto liga uma peça que vale 1 nele e 0 nos outros.

```python rodar
def lagrange(pontos, x):
    total = 0
    for i, (xi, yi) in enumerate(pontos):
        peca = 1
        for j, (xj, _) in enumerate(pontos):
            if i != j: peca *= (x - xj) / (xi - xj)
        total += yi * peca
    return total
medidas = [(8, 20), (10, 26), (14, 30)]
for h in [8, 9, 10, 11, 12, 14, 18]:
    print("%2dh: %5.1f °C %s" % (h, lagrange(medidas, h), "" if 8 <= h <= 14 else "<- fora do que foi medido"))
```

Olhe a última linha. Entre os pontos, **interpolar** é razoável. Fora deles, **extrapolar** é um chute com casas decimais.

A forma de **Newton**, com diferenças divididas, dá o mesmo polinômio e permite acrescentar um ponto sem refazer tudo.

## Mais pontos, pior resultado

Parece que quanto mais pontos, melhor. Carl Runge mostrou que não:

```python rodar
f = lambda x: 1 / (1 + 25 * x * x)
def lagrange(ps, x):
    t = 0
    for i, (xi, yi) in enumerate(ps):
        p = yi
        for j, (xj, _) in enumerate(ps):
            if i != j: p *= (x - xj) / (xi - xj)
        t += p
    return t
def pior(xs):
    ps = [(x, f(x)) for x in xs]
    return max(abs(lagrange(ps, k / 100) - f(k / 100)) for k in range(-100, 101))
import math
for n in [5, 9, 13, 17]:
    iguais = [-1 + 2 * k / (n - 1) for k in range(n)]
    cheb = [math.cos(math.pi * (2 * k + 1) / (2 * n)) for k in range(n)]
    print("%2d pontos: espaçados por igual erro %6.2f | Chebyshev erro %.2f" % (n, pior(iguais), pior(cheb)))
```

Com pontos igualmente espaçados, o polinômio alto **oscila** loucamente nas pontas. Pôr os pontos mais juntos nas extremidades (os nós de Chebyshev) cura.

## Splines

A solução mais usada: vários polinômios de grau 3, um em cada trecho, colados de modo que a curva não tenha quina. A **spline cúbica** é a régua flexível dos antigos desenhistas de navios. Está nas fontes de texto, nas animações e na trajetória suave de um robô.

```classificar Qual escolher?
Reta entre vizinhos: preencher um segundo que faltou no sensor; mover um personagem de um ponto a outro
Spline cúbica: a trajetória suave de um braço robótico; o contorno de uma letra; a câmera de uma animação
Nenhuma (é caso de ajuste): 200 medidas com ruído; descobrir a tendência das vendas
```

O último grupo é o assunto da próxima aula. Se os dados têm **ruído**, passar por todos os pontos é copiar o erro.

?? Um colega usou um polinômio de grau 19 em 20 medições de um sensor. O gráfico passa em todas. Qual é o problema?
== Entre os pontos, ele deve oscilar com valores absurdos, e ainda decorou o ruído.
== Uma spline, ou uma curva simples ajustada, diria mais com menos.

? Por 4 pontos com x diferentes passa um único polinômio de grau até
+ 3
- 4
- 5
- 2
= Com n + 1 pontos, o grau é no máximo n.
? O fenômeno de Runge mostra que
+ mais pontos igualmente espaçados podem piorar a interpolação
- retas são sempre melhores
- polinômios não passam pelos pontos
- o erro sempre cai com mais pontos
= As oscilações nas pontas crescem com o grau.
? Estimar a temperatura das 18h com medidas feitas até as 14h é
+ extrapolar
- interpolar
- integrar
- arredondar
= Fora do intervalo medido, a confiança cai rápido.

# Ajuste de curvas: mínimos quadrados
Duzentas medidas espalhadas, e nenhuma curva simples passa por todas. Ótimo: não é para passar. Queremos a que **melhor resume**.

## O melhor erro possível

Para cada ponto, a diferença entre o medido e o previsto é o **resíduo**. Somá-los não serve, porque os positivos cancelam os negativos. Gauss e Legendre somaram os **quadrados**:

$ minimizar Σ (yᵢ − (a + b·xᵢ))²

Derivando e igualando a zero, saem duas equações. A solução da reta:

$ b = (n·Σxy − Σx·Σy) ÷ (n·Σx² − (Σx)²)
$ a = (Σy − b·Σx) ÷ n

```python rodar
import random
random.seed(5)
xs = [k / 2 for k in range(1, 21)]
ys = [3 + 2 * x + random.uniform(-2, 2) for x in xs]      # a verdade: 3 + 2x, mais ruído
def reta(xs, ys):
    n, sx, sy = len(xs), sum(xs), sum(ys)
    sxy, sxx = sum(x * y for x, y in zip(xs, ys)), sum(x * x for x in xs)
    b = (n * sxy - sx * sy) / (n * sxx - sx * sx)
    return (sy - b * sx) / n, b
a, b = reta(xs, ys)
print("ajuste: %.2f + %.2f x   (a verdade era 3 + 2 x)" % (a, b))
media = sum(ys) / len(ys)
r2 = 1 - sum((y - a - b * x) ** 2 for x, y in zip(xs, ys)) / sum((y - media) ** 2 for y in ys)
print("R² = %.3f" % r2)
```

Com medidas que erram até 2 unidades, a reta recupera a regra escondida com precisão bem melhor que a de **qualquer** medida sozinha. É o poder de juntar muitas.

O **R²** diz que parte da variação a curva explica: 1 é tudo, 0 é nada.

## Curvas que viram retas

Muitas leis não são retas, mas ficam retas com um logaritmo:

```ligar Que transformação endireita a curva?
crescimento exponencial, a·e^(bx) = ln y contra x
lei de potência, a·x^b = ln y contra ln x
hipérbole, a + b/x = y contra 1/x
parábola sem o termo do meio, a + b·x² = y contra x²
```

```python rodar
import math
tempo = [0, 1, 2, 3, 4, 5]
carga = [100, 74, 55, 40, 30, 22]          # descarga de um capacitor
ly = [math.log(c) for c in carga]
n, sx, sy = 6, sum(tempo), sum(ly)
b = (n * sum(t * l for t, l in zip(tempo, ly)) - sx * sy) / (n * sum(t * t for t in tempo) - sx * sx)
a = math.exp((sy - b * sx) / n)
print("carga = %.0f · e^(%.3f t), constante de tempo %.1f s" % (a, b, -1 / b))
print("previsto em 8 s: %.0f" % (a * math.exp(8 * b)))
```

## Olhe os resíduos

Faça o gráfico do que **sobrou**. Se está espalhado sem padrão, a curva captou o que havia. Se faz um arco, falta um termo. Se abre como um funil, o erro cresce com x. R² de 0,95 com resíduos em arco é uma curva errada bem ajustada.

## Um ponto fora

Elevar ao quadrado dá muito peso ao erro grande. **Uma** medida com vírgula fora do lugar entorta a reta inteira. Olhe os dados antes, e existem ajustes **robustos** (como o RANSAC, muito usado em robótica) que ignoram os intrusos.

?? A reta "peso = −100 + altura em cm" ajusta bem adultos. Um colega usa para um bebê de 50 cm e obtém −50 kg. O que ele esqueceu?
== Que o ajuste só vale **na faixa** dos dados usados. Fora dela, é extrapolação.
== O modelo descreve uma nuvem de pontos, e não uma lei da natureza.

? Os mínimos quadrados escolhem a curva que
+ torna menor a soma dos quadrados dos resíduos
- passa por todos os pontos
- tem o maior coeficiente
- cruza a origem
= Os quadrados evitam que erros opostos se cancelem.
? Os resíduos de um ajuste formam um arco bem nítido. Isso sugere que
+ a reta não é a forma adequada, e falta um termo
- o ajuste está perfeito
- os dados estão sem ruído
- o R² é zero
= O padrão restante é informação que o modelo não captou.
? Para ajustar y = a·e^(bx) com uma reta, usa-se
+ ln y em função de x
- y em função de x²
- ln x em função de y
- 1/y em função de x
= O logaritmo dá ln y = ln a + b·x, que é uma reta.

# Integrar e derivar com números
O carro registrou a velocidade a cada segundo. Que distância percorreu? É uma integral, e não há função nenhuma para integrar: só uma tabela.

## Fatiar a área

- **Retângulos:** simples e grosseiro.
- **Trapézios:** liga os pontos com retas.
- **Simpson:** passa uma parábola a cada três pontos.

$ trapézio: h × (y₀/2 + y₁ + y₂ + … + yₙ/2)
$ Simpson: h/3 × (y₀ + 4y₁ + 2y₂ + 4y₃ + … + yₙ), com n par

```python rodar
import math
def trapezio(f, a, b, n):
    h = (b - a) / n
    return h * ((f(a) + f(b)) / 2 + sum(f(a + k * h) for k in range(1, n)))
def simpson(f, a, b, n):
    h = (b - a) / n
    return h / 3 * (f(a) + f(b) + sum((4 if k % 2 else 2) * f(a + k * h) for k in range(1, n)))
print("integral do seno de 0 a pi (exato: 2)")
for n in [2, 4, 8, 16, 32]:
    print("%2d fatias: trapézio erra %.6f   Simpson erra %.8f" % (n, abs(2 - trapezio(math.sin, 0, math.pi, n)), abs(2 - simpson(math.sin, 0, math.pi, n))))
```

Dobrou as fatias: o erro do trapézio cai **4** vezes, e o de Simpson, **16**. Diz-se que têm ordem 2 e ordem 4. Vale mais trocar de método que de computador. Repare que o Simpson com 8 fatias já é muito melhor que o trapézio com 32: quatro vezes menos contas e um erro seis vezes menor.

```completar python Complete a regra do trapézio para uma tabela
def distancia(velocidades, h):
    total = 0
    for k in range(len(velocidades) - {{1}}):
        total += (velocidades[k] + velocidades[k + {{1}}]) / {{2}} * h
    return total
```

## Sorteio

Em muitas dimensões, fatiar explode: 10 fatias em 10 dimensões são 10 bilhões de pontos. **Monte Carlo** sorteia pontos e tira a média. O erro cai devagar, com 1/√n, mas **não depende** da dimensão.

```python rodar
import random
random.seed(2)
for n in [100, 10000, 100000]:
    dentro = sum(random.random() ** 2 + random.random() ** 2 <= 1 for _ in range(n))
    print("%6d pontos: pi é cerca de %.4f" % (n, 4 * dentro / n))
```

## Derivar é mais perigoso

$ para a frente: (f(x + h) − f(x)) ÷ h
$ central: (f(x + h) − f(x − h)) ÷ (2h)

Quanto menor o h, melhor? Até certo ponto:

```python rodar
import math
certo = math.cos(1)
for e in [1, 2, 3, 4, 5, 7, 9, 11, 13]:
    h = 10.0 ** -e
    frente = (math.sin(1 + h) - math.sin(1)) / h
    centro = (math.sin(1 + h) - math.sin(1 - h)) / (2 * h)
    print("h = 1e-%02d  frente erra %.1e   central erra %.1e" % (e, abs(frente - certo), abs(centro - certo)))
```

O erro cai, e depois **sobe**: o truncamento diminui, mas o cancelamento da subtração cresce. O melhor h fica no meio. Na fórmula para a frente, por volta de 1e-8; na central, de 1e-5. Em uma tabela medida por sensor, você nem escolhe: o h é o intervalo entre as leituras.

E derivar **medida com ruído** amplifica o ruído. Por isso o termo D do controle PID precisa de filtro.

?? Um acelerômetro dá a aceleração. Integrando duas vezes, sai a posição. Por que o robô "anda" sozinho parado na mesa?
== Um erro constante de 0,01 na aceleração vira erro que cresce com o tempo na velocidade, e com o **quadrado** do tempo na posição.
== Por isso se combina com outro sensor, como as rodas ou uma câmera.

? Ao dobrar o número de fatias, o erro da regra do trapézio cai cerca de
+ 4 vezes
- 2 vezes
- 16 vezes
- 8 vezes
= Ela tem ordem 2; a de Simpson, ordem 4.
? O método de Monte Carlo é vantajoso para integrais
+ em muitas dimensões
- de uma reta
- com muito poucas fatias
- que valem zero
= O erro dele não depende do número de dimensões.
? Ao diminuir demais o passo h na derivada numérica,
+ o arredondamento passa a dominar, e o erro cresce
- o erro vai sempre a zero
- a derivada fica exata
- o programa deixa de rodar
= Subtraem-se números quase iguais.

# Equações diferenciais: prever o próximo instante
Um foguete, uma epidemia, um capacitor, um preço. Você sabe como a coisa **muda** agora. Quer saber onde ela **estará**. Quase todo simulador do mundo resolve isso.

## Euler

A equação diferencial dá a inclinação: y′ = f(t, y). Ande um passinho nessa direção:

$ y_novo = y + h × f(t, y)

Café a 90 °C em uma sala a 25 °C esfria mais rápido quanto maior a diferença:

```python rodar
import math
f = lambda t, y: -0.1 * (y - 25)
exato = lambda t: 25 + 65 * math.exp(-0.1 * t)
def euler(h, fim=20):
    y, t = 90, 0
    while t < fim - 1e-9:
        y += h * f(t, y)
        t += h
    return y
def rk4(h, fim=20):
    y, t = 90, 0
    while t < fim - 1e-9:
        k1 = f(t, y)
        k2 = f(t + h / 2, y + h * k1 / 2)
        k3 = f(t + h / 2, y + h * k2 / 2)
        k4 = f(t + h, y + h * k3)
        y += h * (k1 + 2 * k2 + 2 * k3 + k4) / 6
        t += h
    return y
print("depois de 20 min, exato: %.4f" % exato(20))
for h in [5, 2, 1, 0.5]:
    print("passo %3.1f: Euler erra %.3f   Runge-Kutta erra %.6f" % (h, abs(euler(h) - exato(20)), abs(rk4(h) - exato(20))))
```

O **Runge-Kutta de ordem 4** olha a inclinação em quatro lugares do passo e faz uma média com pesos. Com passo 5, já é melhor que Euler com passo 0,5. É o cavalo de batalha da área: se você não sabe que método usar, comece por ele. O preço é avaliar a função quatro vezes por passo, o que ainda sai barato, porque os passos podem ser muito maiores.

## Instabilidade

```python rodar
print("y' = -10 y, começando em 1 (a resposta certa vai a zero)")
for h in [0.05, 0.15, 0.19, 0.21, 0.3]:
    y = 1.0
    for _ in range(20): y += h * -10 * y
    print("passo %.2f: depois de 20 passos y = %12.6f %s" % (h, y, "EXPLODIU" if abs(y) > 1 else ""))
```

Passo grande demais, e a simulação **explode**, embora o fenômeno seja calmo. Se um robô simulado sai voando, quase sempre é isto. Há limites claros: aqui, h < 0,2. Quando partes do sistema mudam em velocidades muito diferentes (diz-se que é **rígido**), usam-se métodos implícitos, que aceitam passos grandes sem explodir.

## Mais de uma variável

Uma mola tem posição e velocidade. Vira um sistema de duas equações, e se anda com as duas juntas. Em física de jogos, usa-se o **Euler semi-implícito**: atualize **primeiro** a velocidade e use a nova na posição. A mudança de ordem custa zero e segura a energia.

```python rodar
def mola(semi, h=0.1, n=300):
    x, v = 1.0, 0.0
    for _ in range(n):
        if semi:
            v -= h * x
            x += h * v
        else:
            x, v = x + h * v, v - h * x
    return 0.5 * (x * x + v * v)
print("energia no começo: 0.50")
print("Euler comum, depois de 30 s: %.2f" % mola(False))
print("semi-implícito:              %.2f" % mola(True))
```

```classificar O que aconteceu na simulação?
Passo grande demais: a mola ganha energia sozinha até sair da tela; o valor alterna de sinal e cresce
Modelo incompleto: o carro nunca para depois de desligado, porque falta o atrito; a epidemia cresce para sempre, porque falta a imunidade
Está correto: o café chega perto de 25 °C e nunca passa; a bola quica cada vez mais baixo
```

?? Reduzir o passo à metade fez a resposta mudar só na quinta casa. O que isso lhe diz?
== Que o passo já era pequeno o bastante para quatro casas. É o teste mais simples e mais usado.
== Ele confirma a **conta**, e não o modelo. Se faltou o atrito, o resultado preciso está errado.

? No método de Euler, com y = 10, y′ = −2 e h = 0,5, o próximo valor é
+ 9
- 8
- 10,5
- 11
= 10 + 0,5 × (−2).
? Se uma simulação estável por natureza "explode", a primeira suspeita é
+ o passo de tempo grande demais
- a memória cheia
- o excesso de casas decimais no resultado
- a cor do gráfico
= Cada método tem um limite de passo para ser estável.
? O Runge-Kutta de ordem 4 é mais preciso que Euler porque
+ usa a inclinação em vários pontos dentro de cada passo
- usa números inteiros
- não precisa de condição inicial
- resolve sem passos
= Quatro avaliações combinadas dão um erro muito menor.

# Projeto: simular o lançamento da bolinha
A competição tem um robô que lança bolinhas em um alvo a 4 metros. Que ângulo usar? Na escola, ignorava-se o ar. Uma bolinha leve não ignora. Hora de juntar quase tudo do curso.

## O modelo

Forças: peso para baixo e resistência do ar contra o movimento, que cresce com o quadrado da velocidade.

$ ax = −k·v·vx
$ ay = −g − k·v·vy

Com k = 0, há fórmula. Com o ar, não. Simula-se.

```python rodar
import math
def lancar(angulo, v0=8.0, k=0.10, h=0.002, altura=0.3):
    a = math.radians(angulo)
    x, y, vx, vy = 0.0, altura, v0 * math.cos(a), v0 * math.sin(a)
    while y > 0:
        v = math.sqrt(vx * vx + vy * vy)
        xa, ya = x, y
        vx -= h * k * v * vx
        vy -= h * (9.81 + k * v * vy)
        x += h * vx
        y += h * vy
    return xa + (x - xa) * ya / (ya - y)          # interpola o instante do chão
print("ângulo  sem ar  com ar")
for g in range(15, 76, 10):
    print("%4d°  %6.2f  %6.2f" % (g, lancar(g, k=0), lancar(g)))
```

Três ideias do curso em quinze linhas: a **equação diferencial** com Euler semi-implícito, a **interpolação** para achar onde toca o chão, e o passo pequeno contra o erro.

## Conferir antes de acreditar

```ordenar texto Como validar um simulador
Testar um caso com resposta conhecida, como o ar igual a zero
Reduzir o passo à metade e ver se o resultado muda
Conferir se o comportamento faz sentido: mais ar, menos alcance
Medir alguns lançamentos reais
Ajustar o coeficiente do ar pelos dados medidos
Só então usar para decidir
```

Um simulador não validado é um jogo.

## Descobrir o k do mundo real

Meça alguns alcances e ache o k que minimiza os quadrados dos erros:

```python rodar
import math
def lancar(angulo, k, v0=8.0, h=0.01):
    a = math.radians(angulo)
    x, y, vx, vy = 0.0, 0.3, v0 * math.cos(a), v0 * math.sin(a)
    while y > 0:
        v = math.sqrt(vx * vx + vy * vy)
        xa, ya = x, y
        vx -= h * k * v * vx
        vy -= h * (9.81 + k * v * vy)
        x += h * vx
        y += h * vy
    return xa + (x - xa) * ya / (ya - y)
medidas = [(25, 4.25), (35, 4.70), (45, 4.72), (60, 3.85)]
def erro(k): return sum((lancar(g, k) - d) ** 2 for g, d in medidas)
melhor = min([i / 200 for i in range(0, 61)], key=erro)
print("k que melhor explica as medidas: %.3f" % melhor)
for g, d in medidas: print("  %d°: medido %.2f, simulado %.2f" % (g, d, lancar(g, melhor)))
def f(g): return lancar(g, melhor) - 4.0
for a, b, nome in [(10, 40, "baixo"), (50, 80, "alto")]:
    for _ in range(20):
        m = (a + b) / 2
        if f(a) * f(m) <= 0: b = m
        else: a = m
    print("tiro %-5s: %.1f graus para acertar a 4 m" % (nome, a))
```

**Mínimos quadrados** para o k e **bisseção** para o ângulo. Há duas respostas, e a matemática não escolhe por você.

## Escolher

```classificar Tiro baixo ou alto?
Baixo: chega rápido; sofre menos com o vento; serve se o teto é baixo
Alto: passa por cima de um obstáculo; cai quase na vertical, bom para um cesto; dá tempo de o robô sair do lugar
```

Falta uma pergunta de engenheiro: se o motor errar **1 grau**, em qual dos dois a bolinha erra menos? Calcule `lancar` em volta de cada ângulo e compare. Perto do alcance máximo, a curva é achatada, e o erro de ângulo quase não importa.

## O que entregar

O código, a tabela de validação (passo pela metade e caso sem ar), as medidas reais, o k com o erro do ajuste, o ângulo escolhido com o motivo, e uma lista honesta do que ficou de fora: efeito da rotação, vento, bateria fraca.

?? O simulador acerta os alcances medidos na sala, mas erra no ginásio. O que verificar primeiro?
== O que **mudou**: a bateria (velocidade inicial), a bolinha, a altura de lançamento, o vento do ar-condicionado.
== O k foi ajustado para uma condição. Meça dois ou três lançamentos no lugar novo.

? Um bom primeiro teste para um simulador é
+ rodar um caso cuja resposta exata é conhecida
- rodar o caso mais complicado
- aumentar o passo de tempo
- mudar as cores do gráfico
= Sem o ar, a fórmula da escola serve de gabarito.
? No projeto, a bisseção foi usada para
+ achar o ângulo em que o alcance é igual a 4 metros
- calcular a resistência do ar
- medir a bolinha
- somar as forças
= É o zero da função alcance menos 4.
? O coeficiente k foi obtido
+ ajustando a simulação às medidas reais
- por sorteio
- pela fórmula de Bhaskara
- copiando de outra equipe
= Escolheu-se o k que deixa menor a soma dos quadrados dos erros.
