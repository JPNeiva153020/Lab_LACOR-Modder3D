mercado: Você raramente vai derivar à mão no trabalho. Vai usar a ideia: ajustar modelos de IA, suavizar movimentos, controlar robôs e entender como uma grandeza reage a outra.
referencias:
- James Stewart. **Cálculo**, volumes 1 e 2. O livro-texto mais usado no Brasil.
- Hamilton Guidorizzi. **Um curso de cálculo**. Mais rigoroso, de autor brasileiro.
- Gilbert Strang e Edwin Herman. [Calculus](https://openstax.org/details/books/calculus-volume-1), da OpenStax. Livro livre, em inglês.
- [E-Cálculo](http://ecalculo.if.usp.br/), da USP. Material em português com animações.

# Funções: o ponto de partida
> Limites
Cálculo é a matemática da mudança. Quanto um robô acelera, quão rápido uma epidemia cresce, em que direção melhorar um modelo de IA. Antes de medir mudanças, precisamos descrever as coisas que mudam: as **funções**.

## Entrada e saída

Uma função f recebe um número x e devolve outro, f(x). Pode vir como fórmula, tabela ou gráfico. O **domínio** são as entradas permitidas: 1/x não aceita x = 0; √x não aceita negativos.

```python rodar
def desenhar(f, a, b, altura=9, largura=41):
    xs = [a + (b - a) * i / (largura - 1) for i in range(largura)]
    ys = [f(x) for x in xs]
    baixo, alto = min(ys), max(ys)
    for l in range(altura):
        nivel = alto - (alto - baixo) * l / (altura - 1)
        linha = ""
        for y in ys:
            linha += "o" if abs(y - nivel) <= (alto - baixo) / (altura - 1) / 2 else " "
        print("%6.1f |%s" % (nivel, linha))

desenhar(lambda x: x * x, -3, 3)
```

Troque a fórmula por `x ** 3 - 3 * x` ou `2 ** x` e veja outras formas.

## A família que você vai encontrar

| Função | Forma | Aparece em |
|---|---|---|
| ax + b | reta | velocidade constante, preço por unidade |
| ax² + bx + c | parábola | queda livre, lucro |
| aˣ | cresce cada vez mais rápido | juros, epidemias |
| log x | cresce cada vez mais devagar | busca binária, decibéis |
| sen x, cos x | onda | som, rotação, corrente elétrica |

## A reta e sua inclinação

Em y = ax + b, o **a** é a inclinação: quanto y sobe quando x aumenta 1. É a ideia mais importante do curso.

$ inclinação = variação de y ÷ variação de x

Um robô está em 2 m no instante 1 s e em 8 m no instante 4 s. Inclinação: (8 - 2)/(4 - 1) = 2. São 2 metros por segundo. **Inclinação é velocidade.** O cálculo inteiro nasce da pergunta seguinte: e se o gráfico não for uma reta?

## Exponencial e logaritmo

A exponencial multiplica por um fator fixo a cada passo. Dobre uma folha de papel de 0,1 mm: na 10ª dobra, 10 cm; na 42ª, passaria da Lua.

O logaritmo faz a pergunta inversa: 2 elevado a quanto dá 1.000? Cerca de 10. Ele transforma multiplicação em soma:

$ log(a × b) = log a + log b

Isso é útil no computador: multiplicar mil probabilidades pequenas dá um número tão perto de zero que vira zero. Somar os logaritmos não tem esse problema, e é o que os modelos de linguagem fazem.

O número **e**, cerca de 2,718, aparece quando o crescimento é contínuo. O logaritmo nessa base se escreve ln.

```python rodar
import math
print("1 real a 100% ao ano:")
for vezes in [1, 2, 12, 365, 1000000]:
    print("%8d capitalizações: %.5f" % (vezes, (1 + 1 / vezes) ** vezes))
print("e =", round(math.e, 5))
```

## Compor e transformar

f(x) + 2 sobe o gráfico; f(x - 2) desloca para a **direita**; 2f(x) estica na vertical; f(2x) aperta na horizontal. E uma função pode entrar na outra: se g(x) = x² e f(x) = sen x, então f(g(x)) = sen(x²). A composição volta com força na regra da cadeia.

```passos f(x) = 3x² - 1 com x = 2, por dentro
x = 2
> Entra o 2.
---
2² = 4
> Primeiro o quadrado.
---
3 × 4 = 12
> Depois a multiplicação.
---
12 - 1 = 11
> Por último a subtração. Uma fórmula é uma linha de montagem, e a ordem das etapas vai importar.
```

?? Um terremoto de magnitude 7 é quantas vezes mais forte que um de magnitude 5, se cada ponto multiplica a amplitude por 10?
== 100 vezes. A escala é logarítmica: somar 2 na magnitude é multiplicar por 10².
== Escalas assim servem quando os valores vão do minúsculo ao gigantesco: som, acidez (pH), brilho das estrelas.

? Um carro está em 10 km às 2 h e em 130 km às 4 h. Qual é a velocidade média?
+ 60 km/h
- 65 km/h
- 120 km/h
- 32,5 km/h
= (130 - 10) ÷ (4 - 2) = 60. É a inclinação entre os dois pontos.
? Qual é o domínio de f(x) = 1/(x - 3)?
+ Todos os reais, menos 3
- Todos os reais
- Só os positivos
- Todos os reais, menos 0
= Com x = 3, haveria divisão por zero.
? O gráfico de f(x - 4), comparado ao de f(x), está
+ 4 unidades à direita
- 4 unidades à esquerda
- 4 unidades acima
- 4 vezes mais largo
= Para dar o mesmo valor, x precisa ser 4 a mais.

# Limites
> Limites
O que acontece com uma função quando x chega **perto** de um ponto, sem precisar encostar nele? Essa pergunta estranha é a chave que abre o cálculo.

## Perto, não em

Veja (x² - 1)/(x - 1) em x = 1. Dá 0/0, sem sentido. Mas e bem perto?

```python rodar
def f(x):
    return (x * x - 1) / (x - 1)

for x in [0.9, 0.99, 0.999, 1.001, 1.01, 1.1]:
    print(x, "->", round(f(x), 4))
```

Dos dois lados, os valores se aproximam de 2. Escrevemos:

$ lim (x→1) (x² − 1)/(x − 1) = 2

A função não existe em 1, e o limite existe. Ele fala da **vizinhança**. A álgebra explica: x² - 1 = (x - 1)(x + 1). Cancelando, sobra x + 1, que perto de 1 vale perto de 2.

```passos O buraco no gráfico
   y
 3 |          /
 2 |        o        <- buraco em (1, 2)
 1 |      /
 0 |    /
   +----+---+---+-- x
        0   1   2
> O gráfico é a reta x + 1 com um furo em x = 1.
---
   y
 3 |          /
 2 |    --> o <--    <- os dois lados chegam a 2
 1 |      /
 0 |    /
   +----+---+---+-- x
        0   1   2
> O limite diz para onde os dois lados apontam, esteja o ponto lá ou não.
```

## Quando não existe

- **Os lados discordam.** Uma função que vale 0 antes de x = 2 e 5 depois: pela esquerda é 0, pela direita é 5. Sem limite.
- **Foge para o infinito.** 1/x² perto de 0 cresce sem parar.
- **Oscila.** sen(1/x) perto de 0 nunca sossega.

## Continuidade

Uma função é **contínua** num ponto quando o limite existe e é igual ao valor da função ali. Na prática: desenha-se sem tirar o lápis. Uma consequência útil: se f é contínua, negativa em a e positiva em b, ela **tem** de cruzar o zero no meio. Esse fato vira um algoritmo:

```python rodar
def bissecao(f, a, b, passos=40):
    for i in range(passos):
        m = (a + b) / 2
        if f(a) * f(m) <= 0:
            b = m
        else:
            a = m
    return (a + b) / 2

print("raiz de x³ - x - 2:", round(bissecao(lambda x: x ** 3 - x - 2, 1, 2), 6))
print("√2:", round(bissecao(lambda x: x * x - 2, 0, 2), 6))
```

É a busca binária dentro dos números reais.

## Limites no infinito

Para onde vai (3x² + 5x)/(x² + 7) quando x cresce sem fim? Divida tudo por x²: (3 + 5/x)/(1 + 7/x²). As frações com x embaixo somem. Limite: 3.

A regra: vence a maior potência. É a mesma ideia da notação O, e não por acaso. f(n)/g(n) tendendo a um número positivo significa que as duas crescem no mesmo ritmo.

## A indeterminação 0/0

0/0 não é zero nem um. É um **aviso** de que ainda há trabalho: fatorar, simplificar, ou usar a regra de L'Hôpital, que veremos com derivadas. O caso mais célebre é sen(x)/x perto de zero.

```python rodar
import math
for x in [1, 0.1, 0.01, 0.001]:
    print(x, round(math.sin(x) / x, 7))
```

O limite é 1. Para ângulos pequenos, em radianos, sen x é praticamente x, e engenheiros usam essa troca o tempo todo.

## Cuidado com o computador

Aproximar demais também estraga. Os números reais têm cerca de 16 algarismos; se x fica minúsculo, a subtração no numerador perde quase todos eles, e a conta vira ruído. Voltaremos a isso ao calcular derivadas.

?? Aquiles corre 10 vezes mais rápido que a tartaruga, que sai 100 m na frente. Quando ele chega aos 100 m, ela andou 10; quando ele anda os 10, ela andou 1; e assim por diante. Ele nunca a alcança?
== Alcança. A soma 100 + 10 + 1 + 0,1 + … tem infinitas parcelas, mas o limite é finito: 111,11… metros.
== O paradoxo de Zenão tem 2.400 anos. Infinitos passos podem caber em um tempo finito.

? Quanto é o limite de (x² - 9)/(x - 3) quando x tende a 3?
+ 6
- 0
- 3
- Não existe
= (x - 3)(x + 3)/(x - 3) = x + 3, que tende a 6.
? Quanto é o limite de (2x + 1)/(5x - 3) quando x cresce sem fim?
+ 2/5
- 0
- Infinito
- -1/3
= Dividindo por x, sobram 2 em cima e 5 embaixo.
? Uma função contínua vale -4 em x = 0 e 3 em x = 2. O que se pode garantir?
+ Existe pelo menos um zero entre 0 e 2
- O zero está em x = 1
- Existe exatamente um zero
- Ela é crescente
= Para passar de negativo a positivo sem saltos, precisa cruzar o zero. Pode ser mais de uma vez.

# A derivada
> Derivadas
O velocímetro mostra 80 km/h **neste instante**. Mas velocidade é distância dividida por tempo, e num instante não passa tempo nenhum. Como dividir zero por zero? Com limites. A resposta é a **derivada**.

## Da média ao instante

A velocidade média entre x e x + h é (f(x + h) - f(x))/h. Faça h encolher:

$ f′(x) = lim (h→0) [f(x + h) − f(x)] ÷ h

No gráfico, a média é a inclinação da reta que corta a curva em dois pontos. Quando eles se juntam, ela vira a **tangente**, a reta que melhor imita a curva ali.

@tangente

## Fazendo a conta para x²

```passos Derivada de x²
[(x + h)² - x²] ÷ h
> Escreve a definição.
---
[x² + 2xh + h² - x²] ÷ h
> Abre o quadrado.
---
[2xh + h²] ÷ h
> O x² cancela.
---
2x + h
> Divide por h. Pode: h está perto de zero, mas não é zero.
---
2x
> Agora h vai a zero. A derivada de x² é 2x.
```

Leia o resultado: em x = 3, a parábola sobe com inclinação 6; em x = -1, desce com inclinação -2; em x = 0, está plana.

## No computador

```python rodar
def derivada(f, x, h=0.0001):
    return (f(x + h) - f(x - h)) / (2 * h)

f = lambda x: x * x
for x in [-1, 0, 3]:
    print("f'(%d) = %.4f" % (x, derivada(f, x)))

print("h muito pequeno atrapalha:")
for h in [0.1, 0.0001, 1e-13]:
    print(h, derivada(lambda x: x ** 3, 2, h))
```

Usamos um ponto de cada lado, porque a versão simétrica erra bem menos. A derivada de x³ em 2 é 12. Com h minúsculo, o arredondamento toma conta, e a resposta piora.

## O que a derivada diz

| f′(x) | A função |
|---|---|
| positiva | está crescendo |
| negativa | está diminuindo |
| zero | está plana: topo, fundo ou descanso |
| grande | muda depressa |

E as **unidades** são sempre "unidade de y por unidade de x". Se f é posição em metros, f′ é velocidade em m/s. Se f é custo, f′ é quanto custa produzir mais um.

A derivada da derivada, f″, mede como a inclinação muda. Para a posição, é a **aceleração**. Num elevador, você não sente a velocidade: sente f″.

## Quando não existe derivada

Num bico: |x| em zero. Vindo da esquerda, a inclinação é -1; da direita, 1. Não há uma tangente única. Também não existe onde a função salta. Redes neurais usam uma função com bico, a ReLU, e na prática escolhe-se um dos lados.

?? O nível de um reservatório é f(t), em metros, com t em dias. O que significam f′(10) = -0,2 e f″(10) > 0?
== No 10º dia, o nível está caindo 20 centímetros por dia. E a derivada está **aumentando**: de -0,2 rumo a zero. Ele ainda cai, porém cada vez mais devagar.
== Jornais confundem isso com frequência: "a inflação caiu" quer dizer que os preços sobem mais devagar, e não que baixaram.

? Qual é a inclinação da tangente a f(x) = x² em x = 5?
+ 10
- 25
- 5
- 2
= f′(x) = 2x, então f′(5) = 10.
? Se f′(x) é negativa num trecho, a função nele é
+ decrescente
- negativa
- côncava para baixo
- constante
= A derivada fala da inclinação, não do valor. A função pode ser positiva e estar caindo.
? Se f(t) é a posição de um robô, o que é f″(t)?
+ A aceleração
- A velocidade
- A distância total
- O tempo gasto
= A primeira derivada é a velocidade; a segunda diz como ela muda.

# Regras de derivação
> Derivadas
Usar a definição toda vez seria cansativo. Com meia dúzia de regras, qualquer fórmula se deriva mecanicamente. Tão mecanicamente que o computador faz sozinho, como você verá no fim.

## As básicas

| Função | Derivada |
|---|---|
| constante | 0 |
| xⁿ | n·xⁿ⁻¹ |
| eˣ | eˣ |
| ln x | 1/x |
| sen x | cos x |
| cos x | -sen x |

A **regra da potência** vale para qualquer expoente. √x é x^(1/2), com derivada 1/(2√x). 1/x é x⁻¹, com derivada -1/x². E eˣ é a única família de funções igual à própria derivada: cresce num ritmo proporcional ao próprio tamanho.

## Somar e multiplicar

- **Soma:** (f + g)′ = f′ + g′.
- **Constante:** (c·f)′ = c·f′.
- **Produto:** (f·g)′ = f′·g + f·g′. **Não** é f′·g′.
- **Quociente:** (f/g)′ = (f′g - fg′)/g².

Por que o produto tem duas parcelas? Pense num retângulo de lados f e g. Se os dois crescem um pouquinho, a área ganha uma faixa de cada lado.

```texto
+-----------+--+
|           |  |   faixa: crescimento de f × g
|   f × g   |  |
|           |  |
+-----------+--+
|           |//|   faixa: f × crescimento de g
+-----------+--+   canto: minúsculo, some no limite
```

## A regra da cadeia

Para funções dentro de funções. Se y depende de u, e u depende de x:

$ dy/dx = dy/du × du/dx

Engrenagens ajudam a entender: se a segunda gira 3 vezes mais rápido que a primeira, e a terceira, 2 vezes mais que a segunda, a terceira gira 6 vezes mais rápido. As taxas se **multiplicam**.

```passos Derivar (3x² + 1)⁵
de fora: ( ... )⁵       de dentro: 3x² + 1
> Identifique as camadas, como numa cebola.
---
derivada de fora: 5( ... )⁴
> Derive a de fora, mantendo o recheio intacto.
---
derivada de dentro: 6x
> Derive o recheio.
---
5(3x² + 1)⁴ × 6x = 30x(3x² + 1)⁴
> Multiplique as duas.
```

## A máquina que deriva

Existem três jeitos de o computador derivar: aproximar com h pequeno, manipular a fórmula ou a **derivação automática**. Na última, cada número anda acompanhado da sua derivada, e cada operação sabe atualizar as duas.

```python rodar
class Dual:
    def __init__(self, valor, der=0.0):
        self.v, self.d = valor, der
    def __add__(self, o):
        o = o if isinstance(o, Dual) else Dual(o)
        return Dual(self.v + o.v, self.d + o.d)
    def __mul__(self, o):
        o = o if isinstance(o, Dual) else Dual(o)
        return Dual(self.v * o.v, self.d * o.v + self.v * o.d)

def f(x):
    u = x * x * 3 + 1
    return u * u * u * u * u

r = f(Dual(1.0, 1.0))
print("f(1) =", r.v, " f'(1) =", r.d)
print("pela fórmula: 30·1·4⁴ =", 30 * 4 ** 4)
```

Dentro de `__mul__` está a regra do produto. A cadeia acontece sozinha, porque cada etapa passa sua derivada para a seguinte. Bibliotecas de IA, como o PyTorch, fazem isso (no sentido inverso, mais eficiente quando há milhões de entradas) para bilhões de parâmetros. A **retropropagação** é a regra da cadeia em escala industrial.

## Aproximar com a tangente

Perto de um ponto, a curva quase é sua tangente:

$ f(x + h) ≈ f(x) + f′(x)·h

Quanto é √101? Perto de 100: √100 = 10, e a derivada ali é 1/20. Logo, cerca de 10 + 1/20 = 10,05. O valor certo é 10,0499. Nada mau, de cabeça.

?? Derive x² · x³ pela regra do produto e confira de outro jeito.
== 2x·x³ + x²·3x² = 2x⁴ + 3x⁴ = 5x⁴.
== Como x²·x³ = x⁵, a regra da potência dá 5x⁴ direto. Se multiplicássemos as derivadas, daria 6x³: errado. Conferir por dois caminhos é um ótimo hábito.

? Qual é a derivada de 4x³ - 2x + 7?
+ 12x² - 2
- 12x² - 2x
- 4x² - 2
- 12x³ - 2
= Potência em cada termo; a constante some.
? Qual é a derivada de sen(5x)?
+ 5·cos(5x)
- cos(5x)
- -5·cos(5x)
- 5·sen(5x)
= Regra da cadeia: derivada de fora, cos(5x), vezes a de dentro, 5.
? Qual é a derivada de x·eˣ?
+ eˣ + x·eˣ
- eˣ
- x·eˣ
- 1·eˣ⁻¹
= Regra do produto: 1·eˣ + x·eˣ.

# Otimizar com derivadas
> Derivadas
Qual é o preço que dá mais lucro? A lata que gasta menos metal? A configuração em que o modelo erra menos? **Otimizar** é achar o maior ou o menor valor, e a derivada mostra onde procurar.

## A ideia

No topo de um morro suave, o chão é plano. No fundo de um vale, também. Então, em máximos e mínimos no interior do domínio, **f′(x) = 0**. Esses são os **pontos críticos**.

Cuidado com o sentido: todo topo suave tem derivada zero, mas nem toda derivada zero é topo. x³ em x = 0 fica plana por um instante e continua subindo.

Para distinguir, olhe a segunda derivada:

- f″ > 0: a curva sorri. **Mínimo.**
- f″ < 0: a curva faz careta. **Máximo.**
- f″ = 0: não decide. Veja o sinal de f′ dos dois lados.

## A caixa de papelão

De uma folha de 30 × 30 cm, corta-se um quadrado de lado x em cada canto e dobram-se as abas. Qual x dá o maior volume?

```passos Montando e resolvendo
+--+------+--+
|xx|      |xx|
+--+      +--+
|  fundo     |
|  30 - 2x   |
+--+      +--+
|xx|      |xx|
+--+------+--+
> O fundo tem lado 30 - 2x, e a altura é x.
---
V(x) = x(30 - 2x)²     com 0 < x < 15
> A função a maximizar, e o domínio que faz sentido.
---
V′(x) = (30 - 2x)² - 4x(30 - 2x) = (30 - 2x)(30 - 6x)
> Regra do produto e da cadeia, depois fator comum.
---
V′(x) = 0  em  x = 15  ou  x = 5
> x = 15 não deixa fundo. Sobra x = 5.
---
V(5) = 5 × 20² = 2000 cm³
> Nas pontas o volume é zero, então este é o máximo.
```

```python rodar
V = lambda x: x * (30 - 2 * x) ** 2
melhor = max([i / 10 for i in range(0, 151)], key=V)
print("por tentativa: x =", melhor, " V =", V(melhor))
```

## As pontas também contam

Num intervalo fechado, o máximo pode estar na borda, onde a derivada não precisa ser zero. Compare **todos**: pontos críticos, extremos e lugares sem derivada.

## Quando não dá para resolver

Muitas equações f′(x) = 0 não têm solução em fórmula. Então, desça o morro às apalpadelas: a derivada diz para que lado sobe, e você vai para o outro.

$ novo x = x − passo × f′(x)

```python rodar
f = lambda x: (x - 3) ** 2 + 2
df = lambda x: 2 * (x - 3)

for passo in [0.1, 0.9, 1.1]:
    x = 0.0
    trilha = [x]
    for i in range(6):
        x = x - passo * df(x)
        trilha.append(round(x, 2))
    print("passo", passo, trilha)
```

Com 0,1, aproxima-se de 3 devagar. Com 0,9, salta de um lado para o outro e chega. Com 1,1, cada salto é maior que o anterior: **explode**. Escolher o tamanho do passo é uma das maiores dores de cabeça de quem treina redes neurais. Você acaba de conhecer a **descida do gradiente**.

## O método de Newton

Para achar onde g(x) = 0, siga a tangente até ela cortar o eixo e repita:

$ novo x = x − g(x) ÷ g′(x)

```python rodar
x = 1.0
for i in range(5):
    x = x - (x * x - 2) / (2 * x)
    print(i + 1, "%.12f" % x)
```

Cinco passos e √2 com doze casas. O número de casas certas praticamente **dobra** a cada volta.

?? Um retângulo tem perímetro 40. Qual tem a maior área?
== Lados x e 20 - x. A(x) = 20x - x², A′ = 20 - 2x = 0 em x = 10. É o quadrado, com área 100.
== O resultado geral, para um perímetro fixo e qualquer forma, é o círculo. Por isso bolhas de sabão são redondas.

? f′(2) = 0 e f″(2) = 5. O que há em x = 2?
+ Um mínimo local
- Um máximo local
- Um zero da função
- Nada se pode afirmar
= Derivada nula e curva "sorrindo": é o fundo de um vale.
? O lucro é L(x) = 60x - 3x². Que produção x o maximiza?
+ 10
- 20
- 60
- 30
= L′(x) = 60 - 6x = 0 em x = 10. Como L″ = -6, é um máximo.
? Na descida do gradiente, o que acontece com um passo grande demais?
+ O valor pode saltar o mínimo e se afastar cada vez mais
- Chega ao mínimo mais rápido, sempre
- Fica parado
- Encontra o máximo
= Cada salto passa do ponto por uma distância maior que a anterior, e o processo diverge.

# A integral
> Integrais
A derivada pega a posição e devolve a velocidade. E se você só tem a velocidade e quer a distância? É o caminho de volta, a **integral**. Ela também responde a uma pergunta de aparência diferente: qual é a área debaixo de uma curva?

## Somar fatias

A 60 km/h por 2 horas, andam-se 120 km: base × altura de um retângulo. Se a velocidade varia, corte o tempo em fatias finas. Em cada uma, a velocidade é quase constante. Some os retângulos.

@area

$ ∫ₐᵇ f(x) dx = limite da soma de f(x)·Δx, com Δx → 0

O símbolo ∫ é um S esticado, de soma. O dx é a largura de cada fatia.

```python rodar
def area(f, a, b, n):
    dx = (b - a) / n
    return sum(f(a + (i + 0.5) * dx) for i in range(n)) * dx

f = lambda x: x * x
for n in [4, 10, 100, 1000]:
    print(n, "fatias:", round(area(f, 0, 3, n), 6))
```

Os valores vão para 9. Existe um jeito de saber que é **exatamente** 9?

## O teorema fundamental

Isaac Newton e Gottfried Leibniz perceberam, no século XVII, que somar fatias e calcular inclinações são operações **inversas**:

$ ∫ₐᵇ f(x) dx = F(b) − F(a),   onde F′ = f

Em vez de somar infinitas fatias, ache uma função F cuja derivada seja f (uma **primitiva**) e faça uma subtração. Para x²: F(x) = x³/3, porque a derivada dela é x². Então F(3) - F(0) = 27/3 - 0 = 9. Exato.

```passos Por que funciona
A(x) = área de a até x
> Chame de A(x) a área acumulada até x.
---
      |‾‾|
 A(x) |f(x)
      |__|
        dx
> Avance um pouquinho dx: a área ganha um retângulo de altura f(x).
---
A(x + dx) - A(x) ≈ f(x) · dx
> O crescimento da área.
---
[A(x + dx) - A(x)] ÷ dx ≈ f(x)
> Dividindo por dx: a derivada da área é f. A velocidade com que a área cresce é a altura da curva.
```

## Primitivas

É a tabela de derivadas lida de trás para a frente.

| f(x) | F(x) |
|---|---|
| xⁿ (n ≠ -1) | xⁿ⁺¹/(n + 1) |
| 1/x | ln de x, em valor absoluto |
| eˣ | eˣ |
| cos x | sen x |
| sen x | -cos x |

Sem limites de integração, acrescenta-se **+ C**: como a derivada de uma constante é zero, há infinitas primitivas. Se você só conhece a velocidade, sabe quanto andou, mas não **de onde** saiu. O C é o ponto de partida.

## Área com sinal

Abaixo do eixo, a área conta **negativa**. A integral de sen x de 0 a 2π é zero: as duas metades se cancelam. Para a distância total percorrida, com idas e voltas, integre o valor absoluto da velocidade.

## O que mais é uma soma de fatias?

- **Trabalho:** força × deslocamento.
- **Volume:** fatias de área.
- **Probabilidade:** a chance de um valor cair entre a e b é a área sob a curva da distribuição.
- **Média de uma função:** a integral dividida por (b - a).
- **Energia gasta:** potência ao longo do tempo. A conta de luz é uma integral.

?? O robô anda com velocidade v(t) = 6t - t² (em cm/s) de t = 0 a t = 6. Quanto ele anda?
== A primitiva é 3t² - t³/3. Em 6: 108 - 72 = 36. Em 0: zero. Andou 36 cm.
== Confira o sinal: v é positiva de 0 a 6, então não houve marcha a ré, e a distância é mesmo 36.

? Quanto é ∫ de 0 a 2 de 3x² dx?
+ 8
- 12
- 6
- 4
= A primitiva é x³. 2³ - 0³ = 8.
? O que o teorema fundamental do cálculo relaciona?
+ Derivação e integração, como operações inversas
- Limites e sequências
- Áreas e volumes
- Funções pares e ímpares, por meio de suas simetrias
= Para calcular a área exata, basta uma primitiva e uma subtração.
? A integral da velocidade de um carro entre dois instantes dá
+ o deslocamento
- a aceleração
- a velocidade média
- o tempo de viagem
= Cada fatia é velocidade × tempo, ou seja, distância. Somadas, dão o deslocamento.

# Técnicas de integração
> Integrais
Derivar é seguir regras; integrar é resolver charadas. Nem sempre há caminho, e às vezes ele não existe. Esta aula mostra as duas técnicas principais e o que fazer quando nenhuma serve.

## Substituição: a cadeia ao contrário

Procure uma função **e a sua derivada** dentro da integral. Chame a função de u.

```passos ∫ 2x·cos(x²) dx
∫ 2x · cos(x²) dx
> Há um x² dentro do cosseno, e a derivada dele, 2x, está do lado.
---
u = x²      du = 2x dx
> Dá nome ao recheio.
---
∫ cos(u) du
> O 2x dx virou du. Ficou simples.
---
sen(u) + C
> Integra.
---
sen(x²) + C
> Volta para x. Confira derivando: cos(x²)·2x. ✓
```

Com limites, troque-os também: de x = 0 a 2 vira u = 0 a 4, e não é preciso voltar.

## Por partes: o produto ao contrário

Para produtos de coisas diferentes, como x·eˣ:

$ ∫ u dv = u·v − ∫ v du

Escolha como u o que **fica mais simples ao derivar**. Em ∫ x·eˣ dx: u = x (vira 1) e dv = eˣ dx (continua eˣ). Resultado: x·eˣ - ∫ eˣ dx = x·eˣ - eˣ + C. Derive para conferir.

## Conferir sempre

Integrar é difícil, mas conferir é fácil: derive a resposta. É a mesma assimetria dos problemas NP. E o computador confere numericamente:

```python rodar
import math

def area(f, a, b, n=2000):
    dx = (b - a) / n
    return sum(f(a + (i + 0.5) * dx) for i in range(n)) * dx

F = lambda x: x * math.exp(x) - math.exp(x)
print("numérica:", round(area(lambda x: x * math.exp(x), 0, 1), 5))
print("primitiva:", round(F(1) - F(0), 5))
```

## Integrais sem fórmula

A curva do sino, e^(-x²), é a mais importante da estatística, e **não tem** primitiva escrita com as funções usuais. Isso foi provado; não é falta de esforço. O que fazer? Calcular números.

- **Retângulos:** simples. O erro cai com 1/n².
- **Trapézios:** liga os pontos com retas.
- **Simpson:** liga de três em três com parábolas. O erro cai com 1/n⁴.

```python rodar
import math

def simpson(f, a, b, n):
    h = (b - a) / n
    s = f(a) + f(b)
    for i in range(1, n):
        s += f(a + i * h) * (4 if i % 2 else 2)
    return s * h / 3

sino = lambda x: math.exp(-x * x / 2) / math.sqrt(2 * math.pi)
for n in [2, 4, 8, 16]:
    print(n, round(simpson(sino, -1, 1, n), 7))
```

Com 8 pedaços, já temos 0,683: a famosa regra de que 68% dos dados ficam a até um desvio da média. Uma integral está por trás dela.

## Monte Carlo: integrar jogando dardos

Em muitas dimensões, cortar em fatias fica inviável: com 10 fatias em cada uma de 20 dimensões, seriam 10²⁰ pedaços. A saída é sortear.

```python rodar
import random
random.seed(7)
dentro = 0
n = 20000
for i in range(n):
    x, y = random.random(), random.random()
    if x * x + y * y <= 1:
        dentro += 1
print("π ≈", 4 * dentro / n)
```

A fração de dardos dentro do quarto de círculo se aproxima de π/4. O erro cai devagar, com 1/√n, mas **não depende** do número de dimensões. Iluminação em filmes, finanças e física usam isso.

## Integrais impróprias

A área pode ser finita mesmo com largura infinita. ∫ de 1 a ∞ de 1/x² dx = 1. Já com 1/x, a área é infinita. As duas curvas parecem iguais, e a diferença está em **quão rápido** caem.

?? ∫ ln x dx parece não ter duas partes. Como usar a integração por partes?
== Tome u = ln x e dv = dx, com v = x. Então x·ln x - ∫ x·(1/x) dx = x·ln x - x + C.
== Multiplicar por 1 é um truque legítimo, e aparece mais do que se imagina. Essa conta explica por que log₂(n!) é da ordem de n log n.

? Para ∫ 3x²·(x³ + 1)⁴ dx, qual é a boa substituição?
+ u = x³ + 1
- u = 3x²
- u = x⁴
- u = (x³ + 1)⁴
= A derivada de x³ + 1 é 3x², que já está lá. A integral vira ∫ u⁴ du.
? Como conferir se uma primitiva está certa?
+ Derivando-a e comparando com a função original
- Integrando de novo
- Trocando x por zero
- Somando a constante C e testando se o resultado dá zero
= Derivar é mecânico, e tem de devolver a função de partida.
? Por que usar Monte Carlo em integrais de muitas dimensões?
+ O erro não depende do número de dimensões
- Dá sempre a resposta exata
- É o método mais preciso em uma única dimensão
- Não usa números aleatórios
= Dividir em grade cresce exponencialmente com as dimensões. O sorteio não sofre com isso.

# Sequências, séries e aproximações
> Séries, Limites
Como a calculadora sabe o seno de 0,5? Ela não tem uma tabela infinita. Usa uma soma. As **séries** transformam funções complicadas em contas de somar e multiplicar, que é só o que o processador sabe fazer.

## Somar infinitas parcelas

Coma metade do bolo, depois metade do que sobrou, e de novo: 1/2 + 1/4 + 1/8 + … Nunca passa de um bolo, e chega tão perto quanto se queira. A soma infinita vale **1**.

É a **série geométrica**. Para uma razão r entre -1 e 1:

$ 1 + r + r² + r³ + … = 1 ÷ (1 − r)

```python rodar
soma = 0
for k in range(1, 11):
    soma += 1 / 2 ** k
    if k in (1, 2, 3, 5, 10):
        print(k, "parcelas:", soma)
```

## Converge ou diverge?

Parcelas que vão a zero são necessárias, mas não bastam. A **série harmônica**, 1 + 1/2 + 1/3 + 1/4 + …, cresce sem limite, embora muito devagar.

```passos Por que a harmônica diverge
1 + 1/2 + 1/3 + 1/4 + 1/5 + 1/6 + 1/7 + 1/8 + ...
> As parcelas vão a zero. A soma também para?
---
1 + 1/2 + (1/3 + 1/4) + (1/5 + 1/6 + 1/7 + 1/8) + ...
> Agrupe em blocos que dobram de tamanho.
---
(1/3 + 1/4) > 1/4 + 1/4 = 1/2
> Troque cada parcela pela menor do bloco.
---
(1/5 + ... + 1/8) > 4 × 1/8 = 1/2
> Cada bloco soma mais que 1/2, e há infinitos blocos. A soma passa de qualquer valor.
```

Depois de n parcelas, ela vale cerca de ln n. É por isso que aparece um logaritmo em tantos algoritmos.

## Séries de Taylor

A tangente imita a curva com uma reta. E se usarmos uma parábola, com a mesma inclinação **e** a mesma curvatura? E um polinômio de grau 5? Cada termo a mais copia mais uma derivada:

$ f(x) = f(0) + f′(0)·x + f″(0)·x²/2! + f‴(0)·x³/3! + …

As mais famosas:

- eˣ = 1 + x + x²/2! + x³/3! + …
- sen x = x - x³/3! + x⁵/5! - …
- cos x = 1 - x²/2! + x⁴/4! - …

```python rodar
import math

def seno(x, termos):
    soma = 0
    parcela = x
    for k in range(termos):
        soma += parcela
        parcela *= -x * x / ((2 * k + 2) * (2 * k + 3))
    return soma

for x in [0.5, 3]:
    print("x =", x, " certo:", round(math.sin(x), 8))
    for t in [1, 2, 3, 6]:
        print("  ", t, "termos:", round(seno(x, t), 8))
```

Perto de zero, três termos já dão seis casas. Longe, é preciso mais. Bibliotecas reais primeiro **trazem x para perto de zero**, usando a repetição do seno, e depois usam um polinômio curto.

Olhe também o truque da eficiência: cada parcela é obtida da anterior, sem recalcular potências nem fatoriais.

## A fórmula mais bonita

Ponha ix, com i = √-1, na série de eˣ. Os termos se separam sozinhos nos de cosseno e seno: e^(ix) = cos x + i·sen x. Com x = π, sai e^(iπ) + 1 = 0, que une cinco números fundamentais. Rotações em computação gráfica e processamento de sinais usam essa identidade.

## Fourier: tudo é feito de ondas

Em vez de potências, some senos e cossenos. Qualquer som, imagem ou sinal pode ser escrito como uma soma de ondas de frequências diferentes. O MP3 descarta as que o ouvido não percebe; o JPEG, os detalhes que o olho não nota. O algoritmo que faz a conta depressa, a **FFT**, é um dos mais usados do mundo.

?? Uma bola cai de 1 m e, a cada quique, volta a 60% da altura. Que distância percorre até parar?
== Desce 1; depois sobe e desce 0,6; depois 0,36… Total: 1 + 2(0,6 + 0,36 + …) = 1 + 2 × 0,6/(1 - 0,6) = 1 + 3 = 4 metros.
== Infinitos quiques, distância finita. E o tempo total também é finito.

? Quanto vale 1 + 1/3 + 1/9 + 1/27 + …?
+ 3/2
- 4/3
- 2
- Infinito
= Razão 1/3: 1 ÷ (1 - 1/3) = 3/2.
? As parcelas de uma série tendem a zero. O que se pode concluir?
+ Nada: ela pode convergir ou divergir
- Ela converge
- Ela diverge
- Ela converge, com certeza, para um número
= A harmônica tem parcelas que vão a zero e diverge. Já a geométrica com razão 1/2 converge.
? Para que servem as séries de Taylor no computador?
+ Calcular funções como seno e exponencial com somas e multiplicações
- Ordenar números
- Desenhar gráficos
- Guardar números inteiros muito grandes sem perder nenhum dos algarismos
= Polinômios só precisam das operações que o processador faz diretamente.

# Várias variáveis e o gradiente
> Gradiente, Derivadas
O preço de uma casa depende da área, do bairro e da idade. O erro de uma rede neural depende de milhões de pesos. É preciso derivar funções de **muitas** variáveis, e a boa notícia é que quase nada muda.

## Um morro no mapa

f(x, y) dá uma altura para cada ponto do chão. Seu gráfico é uma superfície: morros, vales, passos de montanha. Num mapa, desenham-se as **curvas de nível**, linhas de mesma altura. Curvas juntinhas indicam subida íngreme.

## Derivada parcial

Ande só na direção x, com y congelado. A inclinação que você sente é a **derivada parcial** ∂f/∂x. Para calculá-la, trate as outras variáveis como constantes.

f(x, y) = x²y + 3y. Então ∂f/∂x = 2xy (o 3y some, pois não tem x) e ∂f/∂y = x² + 3.

## O gradiente

Junte as parciais numa seta: ∇f = (∂f/∂x, ∂f/∂y). Ela tem duas propriedades preciosas:

- Aponta para a **subida mais íngreme**.
- É perpendicular às curvas de nível.

Para descer o mais rápido possível, ande no sentido **oposto**.

```python rodar
f = lambda x, y: (x - 1) ** 2 + 3 * (y + 2) ** 2
grad = lambda x, y: (2 * (x - 1), 6 * (y + 2))

x, y = 5.0, 3.0
for i in range(31):
    if i % 6 == 0:
        print("passo %2d: (%.3f, %.3f)  altura %.4f" % (i, x, y, f(x, y)))
    gx, gy = grad(x, y)
    x -= 0.1 * gx
    y -= 0.1 * gy
```

O fundo do vale está em (1, -2). A altura cai depressa no começo e devagar no fim, porque perto do fundo o chão é quase plano.

## Ajustar uma reta aos dados

Aqui o cálculo vira aprendizado de máquina. Temos pontos e queremos a reta y = ax + b que erra menos. O erro é uma função de **a e b**: a média dos quadrados das diferenças. Derive em relação a cada um e desça.

```python rodar
xs = [1, 2, 3, 4, 5]
ys = [3.1, 4.9, 7.2, 8.8, 11.1]
a, b = 0.0, 0.0
n = len(xs)
for volta in range(3000):
    erros = [a * x + b - y for x, y in zip(xs, ys)]
    da = 2 * sum(e * x for e, x in zip(erros, xs)) / n
    db = 2 * sum(erros) / n
    a -= 0.02 * da
    b -= 0.02 * db
print("y = %.2f x + %.2f" % (a, b))
```

Dois parâmetros aqui; um grande modelo de linguagem ajusta centenas de bilhões. O laço é o mesmo.

```passos Uma volta do aprendizado
pesos --> previsão
> Com os pesos atuais, o modelo dá um palpite.
---
pesos --> previsão --> erro
> Compara com a resposta certa.
---
pesos --> previsão --> erro
  ^------- gradiente ---+
> A regra da cadeia diz quanto cada peso contribuiu para o erro.
---
pesos - passo × gradiente --> repete
> Cada peso anda um pouquinho contra o seu gradiente.
```

## Mínimos, máximos e selas

Onde ∇f = 0 há um ponto crítico. Além de topos e fundos, existe a **sela**: sobe para a frente e para trás, desce para os lados. x² - y² em (0, 0) é o exemplo. Em milhões de dimensões, selas são muito mais comuns que mínimos ruins, e o treino precisa atravessá-las.

## Com restrições

Maximizar a área gastando no máximo 40 m de cerca: o melhor ponto está sobre a fronteira. Ali, o gradiente da função e o da restrição ficam **alinhados**, ideia que dá origem aos multiplicadores de Lagrange.

?? Você está numa encosta com neblina e só sente a inclinação sob os pés. Descendo sempre, chega ao ponto mais baixo da região?
== Chega a **um** fundo, que pode ser uma poça no meio da serra: um mínimo **local**.
== Remédios usados na prática: começar de vários pontos, sortear parte dos dados a cada passo (o ruído ajuda a sair das poças) e guardar um pouco de embalo do passo anterior.

? Se f(x, y) = x³ + 2xy, quanto é ∂f/∂x?
+ 3x² + 2y
- 3x² + 2x
- 3x²
- 2x
= y é tratado como constante, então 2xy tem derivada 2y.
? Para onde aponta o gradiente de uma função?
+ Para a direção em que ela cresce mais rápido
- Para o mínimo da função
- Para a origem
- Ao longo da curva de nível
= Por isso, para minimizar, anda-se no sentido contrário.
? O que é um ponto de sela?
+ Um ponto com gradiente nulo que não é máximo nem mínimo
- O ponto mais alto da superfície
- Um ponto sem derivada
- O ponto em que duas curvas de nível diferentes se encontram
= A superfície sobe numa direção e desce em outra, como uma sela de cavalo.

# Equações que descrevem o movimento
> Derivadas, Integrais
"O café esfria mais rápido quanto mais quente está." Essa frase liga a temperatura à sua própria velocidade de mudança. É uma **equação diferencial**: a incógnita não é um número, mas uma função inteira. Quase toda a física, e boa parte da biologia e da economia, está escrita assim.

## Ler e escrever

$ dT/dt = −k·(T − ambiente)

"A temperatura muda num ritmo proporcional à diferença para o ambiente." O sinal negativo diz que ela se aproxima dele.

| Fenômeno | Equação | Em palavras |
|---|---|---|
| Juros, bactérias | y′ = k·y | cresce conforme o tamanho |
| Café esfriando | T′ = -k(T - A) | aproxima-se do ambiente |
| Epidemia | y′ = k·y·(1 - y) | cresce e satura |
| Mola | y″ = -k·y | é puxada de volta |

## Resolver: quando dá

Para y′ = k·y, qual função é proporcional à própria derivada? A exponencial: y = y₀·e^(kt). Para o café: T = A + (T₀ - A)·e^(-kt). O logaritmo e a exponencial aparecem na natureza por causa dessas equações.

## Simular: sempre

A maioria não tem solução em fórmula. Mas a equação diz a velocidade em cada instante, e isso basta para avançar aos poucos. É o **método de Euler**:

$ próximo valor = valor atual + velocidade × dt

```python rodar
import math
ambiente, k = 25, 0.1
T, t, dt = 90.0, 0.0, 1.0
while t <= 30:
    if t % 10 == 0:
        exato = ambiente + (90 - ambiente) * math.exp(-k * t)
        print("%2d min: simulado %.1f °C, exato %.1f °C" % (t, T, exato))
    T += -k * (T - ambiente) * dt
    t += dt
```

Com dt menor, o erro diminui, e o trabalho aumenta.

## Um motor de física em dez linhas

Todo jogo faz isto a cada quadro: a força dá a aceleração; a aceleração muda a velocidade; a velocidade muda a posição.

```python rodar
y, v = 2.0, 0.0
dt = 0.01
quiques = 0
alturas = []
pico = 0
for i in range(300):
    v -= 9.8 * dt
    y += v * dt
    pico = max(pico, y) if quiques else 0
    if y < 0:
        y = 0
        v = -v * 0.7
        if quiques:
            alturas.append(round(pico, 2))
        pico = 0
        quiques += 1
print("quiques em 3 s:", quiques)
print("alturas depois de cada quique:", alturas)
```

```passos Um quadro da simulação
força: gravidade
> O que empurra o objeto agora?
---
força --> aceleração = força ÷ massa
> Segunda lei de Newton.
---
aceleração --> velocidade += aceleração × dt
> A velocidade muda um pouquinho.
---
velocidade --> posição += velocidade × dt
> A posição muda um pouquinho. Desenha e repete, 60 vezes por segundo.
```

Atualizar a velocidade **antes** da posição, como fizemos, deixa órbitas e molas muito mais estáveis do que o contrário. É uma linha trocada de lugar, com efeito enorme.

## O perigo do passo grande

Com dt grande, uma mola simulada ganha energia do nada e explode; uma bala atravessa a parede entre um quadro e outro. Jogos usam um passo fixo e pequeno para a física, independente do desenho. Simuladores sérios usam métodos melhores, como o Runge-Kutta, que consulta a velocidade em quatro pontos antes de avançar.

## Controle: o cálculo na prática

Um seguidor de linha usa as três ideias desta matéria ao mesmo tempo. O controlador **PID** corrige a direção somando três parcelas:

- **P:** o erro agora.
- **I:** a **integral** do erro, o que se acumulou.
- **D:** a **derivada** do erro, para onde ele está indo.

O P reage, o I elimina o desvio teimoso, o D freia antes de passar do ponto. Você verá isso funcionando em Robótica e embarcados.

?? Uma notícia se espalha com y′ = k·y·(1 - y), em que y é a fração de pessoas que já sabe. Quando ela se espalha mais depressa?
== Quando y(1 - y) é máximo: derivando, 1 - 2y = 0, em y = 1/2. No começo, poucos contam; no fim, quase todos já sabem.
== A curva tem forma de S. É a mesma da epidemia, da adoção de um produto e da função sigmoide usada em redes neurais.

? Que função satisfaz y′ = 3y com y(0) = 2?
+ y = 2e^(3t)
- y = 3e^(2t)
- y = 2 + 3t
- y = 6t
= Derivando 2e^(3t), obtém-se 3 × 2e^(3t). Em t = 0, vale 2.
? No método de Euler, como se calcula o próximo valor?
+ Valor atual mais a velocidade vezes o passo de tempo
- Valor atual vezes o passo de tempo
- Velocidade dividida pelo passo de tempo
- Média entre o primeiro e o último valor
= É a aproximação pela tangente, repetida muitas vezes.
? Num controlador PID, a parte D usa
+ a derivada do erro, para prever a tendência
- a soma dos erros passados
- o dobro do erro atual
- a distância até o destino
= Se o erro está diminuindo depressa, ela reduz a correção e evita passar do ponto.

# Quando duas coisas mudam juntas @11
Um balão enche a 10 cm³ por segundo. O **raio** cresce a que velocidade? Rápido no começo e cada vez mais devagar, embora o ar entre sempre igual. Você já viu isso acontecer. Agora dá para calcular.

## Taxas relacionadas

As duas grandezas dependem do **tempo** e estão ligadas por uma fórmula. Derive a fórmula inteira em relação ao tempo, com a regra da cadeia:

$ V = (4/3)·π·r³
$ dV/dt = 4·π·r² · dr/dt

```passos O balão com raio de 5 cm
dV/dt = 10 e queremos dr/dt
> O que se sabe e o que se quer.
---
10 = 4·π·5² · dr/dt
> Só agora se põe o valor de r. Antes de derivar, r é variável.
---
dr/dt = 10 ÷ (100·π) ≈ 0,032 cm/s
> Menos de meio milímetro por segundo.
```

O erro clássico está no segundo comentário. Quem substitui r = 5 **antes** de derivar transforma r em constante, e a derivada dá zero.

```python rodar
import math
V, r_antes = 0.0, 0.0
print("segundo  raio   crescimento medido   pela derivada")
for s in range(1, 101):
    V += 10
    r = (3 * V / (4 * math.pi)) ** (1 / 3)
    if s in (1, 5, 20, 52, 100):
        print("%6d %6.2f  %10.4f cm/s %14.4f" % (s, r, r - r_antes, 10 / (4 * math.pi * r * r)))
    r_antes = r
```

A medida, com passos de um segundo, e a derivada concordam cada vez melhor. No primeiro segundo, diferem muito, porque ali a taxa muda depressa demais para um passo tão grande.

## Derivação implícita

Às vezes não dá (ou não compensa) isolar y. Em um círculo, x² + y² = 25. Derive os dois lados, lembrando que y depende de x:

$ 2x + 2y·y′ = 0 → y′ = −x ÷ y

No ponto (3, 4), a inclinação é −3/4. O raio até ali tem inclinação 4/3. O produto é −1: **perpendiculares**, como toda tangente de círculo.

```ordenar texto O roteiro para taxas relacionadas
Desenhar e dar nome ao que varia
Escrever o que se sabe e o que se quer, como derivadas
Achar a fórmula que liga as grandezas
Derivar os dois lados em relação ao tempo
Substituir os valores daquele instante
Resolver e conferir o sinal e a unidade
```

## Na robótica

Um braço com um segmento de 30 cm gira a 2 radianos por segundo. A ponta está na altura y = 30·sen(θ), então sobe a 30·cos(θ)·2. Deitado (θ = 0), 60 cm/s. Em pé (θ = 90°), **zero**: ela só anda para o lado. Para uma ponta subir com velocidade constante, o motor teria de acelerar sem limite perto do topo. Os engenheiros chamam isso de **singularidade**, e o robô precisa evitá-la.

```classificar Que sinal tem a taxa?
Positiva: o raio de um balão enchendo; a distância até um carro que se afasta
Negativa: a altura da água em um tanque vazando; a distância até a linha de chegada
Zero: a altura da ponta do braço no ponto mais alto; o volume de um balão bem fechado
```

?? Uma escada de 5 m escorrega. O pé se afasta a 1 m/s. O topo desce com velocidade constante?
== Não. De x² + y² = 25 sai dy/dt = −(x/y)·1. Com o pé a 3 m, 0,75 m/s; a 4 m, 1,33 m/s.
== Perto do chão, y tende a zero, e a fórmula dispara. Na vida real, a escada se solta da parede antes.

? Em um problema de taxas relacionadas, os valores do instante devem ser substituídos
+ depois de derivar
- antes de derivar
- nunca
- só no sistema métrico
= Antes de derivar, as grandezas ainda são variáveis.
? Para x² + y² = 25, a derivada y′ no ponto (4, 3) é
+ −4/3
- 4/3
- 3/4
- −3/4
= y′ = −x/y.
? Um cubo cresce com a aresta a aumentando a 2 cm/s. Quando a = 3, o volume cresce a
+ 54 cm³/s
- 6 cm³/s
- 27 cm³/s
- 18 cm³/s
= dV/dt = 3a²·da/dt = 3 × 9 × 2.

# Áreas, volumes e médias @12
A integral mede a área embaixo de uma curva. E entre duas curvas? E o volume de uma garrafa? E a temperatura **média** de um dia? É sempre a mesma ideia: fatiar, somar, deixar as fatias finas.

## Entre duas curvas

Cada fatia tem altura "de cima menos de baixo":

$ área = ∫ (f(x) − g(x)) dx

Entre y = x e y = x², de 0 a 1: ∫(x − x²) dx = 1/2 − 1/3 = **1/6**. Os limites são os pontos em que as curvas se cruzam. Se elas trocarem de posição no meio, divida em pedaços.

## Volumes de revolução

Gire a curva em torno do eixo x. Cada fatia vira um **disco** de raio f(x):

$ V = π·∫ f(x)² dx

É assim que se calcula uma peça feita no torno, ou um copo na impressora 3D:

```python rodar
import math
def integral(f, a, b, n=2000):
    h = (b - a) / n
    return sum(f(a + (k + 0.5) * h) for k in range(n)) * h
cone = integral(lambda x: math.pi * (x / 2) ** 2, 0, 6)
print("cone de raio 3 e altura 6: %.3f, pela fórmula %.3f" % (cone, math.pi * 9 * 6 / 3))
copo = lambda x: 3 + 0.8 * math.sin(x / 2)
fora = integral(lambda x: math.pi * copo(x) ** 2, 0, 12)
dentro = integral(lambda x: math.pi * (copo(x) - 0.2) ** 2, 0.2, 12)
print("copo ondulado: cabe %.0f ml e gasta %.0f cm³ de plástico" % (dentro, fora - dentro))
```

O programa de fatiamento da impressora faz exatamente isso, camada por camada, para dizer quantos gramas vai usar.

## Valor médio

$ média = (1 ÷ (b − a)) · ∫ f(x) dx

É a altura do retângulo com a **mesma área**. Serve quando a grandeza muda o tempo todo:

```python rodar
import math
potencia = lambda h: 120 + 80 * math.sin((h - 6) * math.pi / 12) if 6 <= h <= 18 else 120
def media(f, a, b, n=2400):
    return sum(f(a + (k + 0.5) * (b - a) / n) for k in range(n)) / n
m = media(potencia, 0, 24)
print("potência média: %.1f W" % m)
print("energia no dia: %.2f kWh" % (m * 24 / 1000))
print("quem medisse só ao meio-dia diria %.0f W" % potencia(12))
```

A conta de luz é uma integral: potência somada ao longo do tempo.

```ligar O que se obtém ao integrar?
velocidade no tempo = distância percorrida
potência no tempo = energia gasta
vazão no tempo = volume que passou
força ao longo do caminho = trabalho
```

Repare no padrão das unidades: watt vezes hora, metro por segundo vezes segundo. A integral **multiplica** as unidades dos eixos, e isso é uma ótima forma de conferir se você montou a conta certa.

## Trabalho com força variável

Uma mola pede F = k·x. Esticar de 0 até d gasta ∫ k·x dx = **k·d²/2**. Puxar o dobro gasta **quatro** vezes mais energia.

```classificar Integral ou derivada?
Integral: quanta água encheu o tanque, sabendo a vazão; a distância, com o gráfico da velocidade; o plástico de um copo
Derivada: a que velocidade o tanque enche agora; a aceleração no segundo 3; a inclinação da rampa em um ponto
```

?? A velocidade de um robô foi 0,5 m/s por 4 s e depois 1,5 m/s por 1 s. A velocidade média é 1 m/s?
== Não. A distância é 2 + 1,5 = 3,5 m em 5 s: **0,7 m/s**.
== A média entre 0,5 e 1,5 ignora por quanto tempo cada uma durou. A integral não ignora.

? A área entre y = 4 e y = x², de −2 a 2, é
+ 32/3
- 16
- 8
- 16/3
= ∫(4 − x²) dx = 16 − 16/3.
? Girando y = 2 em torno do eixo x, de 0 a 5, o volume é
+ 20π
- 10π
- 4π
- 100π
= π·2²·5, um cilindro.
? Integrar a potência ao longo do tempo dá
+ a energia
- a corrente
- a velocidade
- a temperatura
= Watt vezes hora: é o que a conta de luz cobra.

# Fourier: toda onda é soma de ondas @13
Toque um acorde no violão. Seu ouvido separa as notas. O microfone só recebeu **uma** curva tremida. Como o cérebro sabe? A matemática que responde a isso está no MP3, no JPEG, no Wi-Fi e no exame de ressonância.

## A afirmação ousada

Em 1807, Joseph Fourier disse que **qualquer** sinal periódico é uma soma de senos e cossenos. Os colegas duvidaram: como somar curvas lisas e obter uma onda **quadrada**, cheia de quinas?

$ quadrada(t) = (4/π)·(sen t + sen 3t ÷ 3 + sen 5t ÷ 5 + …)

```python rodar
import math
def soma(t, n): return 4 / math.pi * sum(math.sin(k * t) / k for k in range(1, 2 * n, 2))
for n in [1, 3, 20]:
    print("com", n, "termo" if n == 1 else "termos")
    for linha in [1.2, 0.8, 0.4, 0, -0.4, -0.8, -1.2]:
        print("".join("*" if abs(soma(x * 2 * math.pi / 56, n) - linha) < 0.2 else " " for x in range(57)))
```

Quanto mais termos, mais quadrada. Sobra um repique nas quinas, que nunca some de todo: o **fenômeno de Gibbs**. Em imagens JPEG muito comprimidas, é aquele borrão em volta das letras.

## Achar a receita

Quanto da frequência f há no sinal? Multiplique pela onda dessa frequência e **integre**. Se o sinal não tem nada dela, os positivos e negativos se cancelam, e dá zero. É o produto escalar da álgebra linear, com ondas no lugar de setas.

```python rodar
import math
N = 200                                     # um segundo de som, 200 amostras
sinal = [3 * math.sin(2 * math.pi * 5 * t / N) + 1.5 * math.sin(2 * math.pi * 12 * t / N) + 0.5 * math.cos(2 * math.pi * 30 * t / N) for t in range(N)]
def forca(f):
    s = sum(v * math.sin(2 * math.pi * f * t / N) for t, v in enumerate(sinal))
    c = sum(v * math.cos(2 * math.pi * f * t / N) for t, v in enumerate(sinal))
    return 2 / N * math.sqrt(s * s + c * c)
for f in range(1, 41):
    a = forca(f)
    if a > 0.01: print("%2d Hz  %.2f %s" % (f, a, "#" * int(a * 12)))
```

A máquina recebeu 200 números embaralhados e devolveu as três notas, com o volume de cada uma.

Feita assim, a conta custa N². A **FFT**, publicada por Cooley e Tukey em 1965, custa N·log N. Com um milhão de amostras, é a diferença entre um dia e um segundo, e foi o que tornou possível o som e o vídeo digitais.

## O que se ganha

No mundo das frequências, coisas difíceis ficam fáceis:

```ligar Junte a tarefa ao que se faz com as frequências
tirar o chiado da gravação = apagar as mais agudas
comprimir uma foto = guardar as fortes e esquecer as fracas
afinar um instrumento = achar a mais forte
descobrir um rolamento gasto = procurar uma vibração que não havia
```

```ordenar texto Como um MP3 fica pequeno
Cortar o som em pedacinhos de milissegundos
Descobrir as frequências de cada pedaço
Descartar as que o ouvido não percebe
Guardar as outras com menos precisão
Compactar o que sobrou
```

## A regra das duas amostras

Para registrar uma frequência, é preciso medir **mais de duas vezes** por ciclo (Nyquist). Ouvimos até uns 20 mil Hz, e o CD grava 44.100 vezes por segundo. Amostrar menos cria frequências fantasmas, o *aliasing*: é por isso que rodas parecem girar para trás em filmes.

?? O sensor do robô é lido 100 vezes por segundo, e o motor vibra a 90 Hz. No gráfico, aparece uma ondulação de 10 Hz. De onde vem?
== É a vibração de 90 Hz disfarçada: 100 − 90 = 10. A leitura é lenta demais.
== Leia mais rápido, ou ponha um filtro **antes** de ler. Depois, não há como separar.

? A ideia central de Fourier é que um sinal periódico pode ser escrito como
+ soma de senos e cossenos
- produto de retas
- uma única parábola
- sequência de números primos
= Cada frequência entra com o seu peso.
? Para registrar bem um som de 5.000 Hz, a taxa de amostragem deve ser
+ maior que 10.000 por segundo
- de 5.000 por segundo
- de 100 por segundo
- de 2.500 por segundo
= É preciso mais que o dobro da frequência.
? A FFT ficou famosa por
+ fazer a mesma análise com muito menos contas
- ser mais exata que a teoria
- funcionar só com música
- dispensar computadores
= De N² para N·log N.
