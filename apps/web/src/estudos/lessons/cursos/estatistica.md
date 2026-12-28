mercado: Testes A/B, monitoramento, ciência de dados e IA são estatística aplicada. Saber dizer "ainda não temos dados suficientes" é uma habilidade rara e valorizada.
referencias:
- Pedro Morettin e Wilton Bussab. **Estatística básica**. O livro brasileiro de referência.
- Barbara Illowsky e Susan Dean. [Introductory Statistics](https://openstax.org/details/books/introductory-statistics-2e), da OpenStax. Livre, em inglês.
- Darrell Huff. **Como mentir com estatística**. Curto, divertido e indispensável.
- [IBGE Educa](https://educa.ibge.gov.br/), com dados reais do Brasil para praticar.

# Resumir dados
> Medidas
Mil números numa planilha não dizem nada a ninguém. A estatística começa por **resumir** sem enganar: qual é o valor típico, e quanto os dados se espalham em torno dele?

## O valor típico

- **Média:** a soma dividida pela quantidade. O ponto de equilíbrio.
- **Mediana:** o valor do meio, com os dados em ordem.
- **Moda:** o que mais se repete.

```python rodar
def media(v): return sum(v) / len(v)
def mediana(v):
    s = sorted(v)
    m = len(s) // 2
    return s[m] if len(s) % 2 else (s[m - 1] + s[m]) / 2

salarios = [1800, 2000, 2100, 2300, 2500, 2600, 45000]
print("média:  ", round(media(salarios)))
print("mediana:", mediana(salarios))
```

A média diz 8.329, valor que **ninguém** ali recebe. Uma pessoa puxou tudo. A mediana, 2.300, descreve melhor o grupo. Ela é **robusta**: um valor extremo não a abala. Sempre que ler "o brasileiro ganha em média…", procure a mediana.

## O espalhamento

Duas turmas com média 7: numa, todos tiraram entre 6 e 8; na outra, metade tirou 4 e metade, 10. A média sozinha esconde isso.

- **Amplitude:** maior menos menor. Só olha os extremos.
- **Variância:** a média dos quadrados das distâncias até a média.
- **Desvio padrão:** a raiz da variância. Volta à unidade original.

```passos Desvio padrão de 2, 4, 9
2   4   9        média = 5
> Primeiro, a média.
---
-3  -1   4
> Distância de cada um até a média. Somam zero, sempre.
---
9   1   16       soma = 26
> Eleva ao quadrado, para os negativos não cancelarem.
---
26 ÷ 3 = 8,67    √8,67 = 2,94
> Média dos quadrados, depois a raiz. Os dados ficam, em geral, a uns 3 da média.
```

## Dividir por n ou por n - 1?

Se você tem **todos** os dados, divida por n. Se tem uma **amostra** e quer estimar o espalhamento do grupo todo, divida por n - 1. O motivo: as distâncias foram medidas até a média da própria amostra, que está sempre um pouco perto demais dos dados. O n - 1 compensa.

## Quartis e a caixa

Com os dados em ordem, os **quartis** dividem em quatro partes iguais. Q1 deixa 25% abaixo; Q2 é a mediana; Q3 deixa 75% abaixo. A distância Q3 - Q1 contém a metade central.

@dados

O gráfico de caixa mostra os cinco números de uma vez. Pontos muito além da caixa (mais de 1,5 vez a sua altura) são marcados como suspeitos: podem ser erro de medição ou a descoberta mais interessante.

## Percentis no trabalho

Sites medem o tempo de resposta pelo **p95** e **p99**: 95% ou 99% dos pedidos foram mais rápidos que isso. A média esconderia que 1 em cada 100 visitantes espera dez segundos, e quem faz cem cliques por dia encontra esse atraso todo dia.

```python rodar
tempos = [80] * 95 + [90, 100, 2500, 4000, 9000]
s = sorted(tempos)
print("média:", sum(s) / len(s), "ms")
print("mediana:", s[50], "ms")
print("p95:", s[94], "ms   p99:", s[98], "ms")
```

## Olhe os dados antes de calcular

Em 1973, Francis Anscombe montou quatro conjuntos com média, variância, correlação e reta praticamente idênticas. Os desenhos não têm nada a ver um com o outro: uma nuvem, uma curva, uma reta com um ponto fora, uma coluna vertical. **Desenhe sempre.**

?? Uma cidade tem 9 casas de 200 mil reais e uma mansão de 10 milhões. Um anúncio diz: "valor médio dos imóveis: 1,18 milhão". É mentira?
== A conta está certa, mas a impressão é falsa: nove em cada dez casas valem 200 mil, que é a mediana.
== Peça sempre a mediana e a quantidade de dados. Quem escolhe a média nesse caso, escolhe de propósito.

? Qual é a mediana de 7, 1, 3, 9, 5?
+ 5
- 3
- 7
- 25
= Em ordem: 1, 3, 5, 7, 9. O do meio é 5.
? Qual medida é menos afetada por um valor extremo?
+ A mediana
- A média
- A variância
- A amplitude
= Ela depende da posição do meio, e não do tamanho dos valores das pontas.
? Dois sensores têm a mesma média de leitura, e o primeiro tem desvio padrão muito menor. O que isso quer dizer?
+ O primeiro repete leituras mais parecidas entre si
- O primeiro está certo, e o segundo, errado
- O segundo mede valores maiores
- Os dois são idênticos
= Desvio pequeno é precisão. Se a média está longe do valor real, ele pode ser preciso e errado.

# Probabilidade
> Distribuições, Valor esperado
Probabilidade é a matemática da incerteza. Não prevê o próximo lançamento da moeda; prevê, com precisão impressionante, o que acontece em dez mil.

## Regras do jogo

Um **experimento** tem resultados possíveis. Um **evento** é um conjunto deles. A probabilidade vai de 0 (nunca) a 1 (sempre). Se todos os resultados são igualmente prováveis:

$ P(evento) = casos favoráveis ÷ casos possíveis

- **Complemento:** P(não A) = 1 - P(A).
- **Ou:** P(A ou B) = P(A) + P(B) - P(A e B).
- **E, se independentes:** P(A e B) = P(A) × P(B).

## Pelo menos um

Qual é a chance de sair pelo menos um 6 em quatro lançamentos de um dado? Não é 4/6. Use o complemento: a chance de **nenhum** é (5/6)⁴ = 0,482. Então, 0,518.

Vale para a vida real: um servidor falha 1% dos dias. Com 100 servidores, a chance de um dia sem nenhuma falha é 0,99¹⁰⁰ = 37%. Em grande escala, o raro é rotina.

## O aniversário

Quantas pessoas são necessárias para que duas façam aniversário no mesmo dia, com mais de 50% de chance?

```python rodar
p = 1.0
for n in range(1, 61):
    p *= (365 - (n - 1)) / 365
    if n in (10, 23, 40, 60):
        print(n, "pessoas: %.1f%%" % (100 * (1 - p)))
```

Bastam 23. O que conta não são as pessoas, mas os **pares**: 23 pessoas formam 253. Essa conta define o tamanho seguro de um hash: colisões aparecem perto da **raiz quadrada** do número de valores.

## Condicional

P(A | B) é a chance de A **sabendo que** B aconteceu. O universo encolhe para B.

$ P(A | B) = P(A e B) ÷ P(B)

Dois eventos são **independentes** quando saber de um não muda o outro. A moeda não tem memória: depois de cinco caras, a chance de cara continua 1/2. Acreditar no contrário é a **falácia do apostador**.

## As três portas

Um prêmio está atrás de uma de três portas. Você escolhe uma. O apresentador, que sabe onde está o prêmio, abre outra, vazia, e oferece a troca. Vale a pena?

```python rodar
import random
random.seed(3)
def jogar(troca):
    premio, escolha = random.randint(0, 2), random.randint(0, 2)
    aberta = [p for p in range(3) if p != premio and p != escolha][0]
    if troca:
        escolha = [p for p in range(3) if p != escolha and p != aberta][0]
    return escolha == premio

n = 5000
print("ficando: %.3f" % (sum(jogar(False) for i in range(n)) / n))
print("trocando: %.3f" % (sum(jogar(True) for i in range(n)) / n))
```

```passos Por que trocar ganha
Sua escolha acerta: 1/3        as outras duas: 2/3
> Antes de abrir qualquer porta.
---
Você   [ ? ] 1/3      [ ? ][ ? ] 2/3
> As duas portas juntas valem 2/3.
---
Você   [ ? ] 1/3      [ ? ][vazia] 2/3
> O apresentador abre uma vazia. Ele sempre consegue, então isso não muda a sua porta.
---
Você   [ ? ] 1/3      [ ? ] 2/3
> Os 2/3 ficaram concentrados na que sobrou. Troque.
```

Quando a intuição falhar, **simule**. Dez linhas de código encerram discussões de horas.

## Valor esperado

É a média a longo prazo: cada resultado multiplicado pela sua chance. Uma rifa de 10 reais com 1 chance em 200 de ganhar 1.000: 1000/200 - 10 = -5. Você perde, em média, 5 reais por bilhete. Seguros, jogos e decisões de negócio se avaliam assim.

?? Um exame de múltipla escolha tem 4 opções. Acertar vale 1, errar desconta 1/3. Chutar compensa?
== Valor esperado: 1/4 × 1 - 3/4 × 1/3 = 0. Tanto faz.
== Se conseguir eliminar uma opção: 1/3 - 2/3 × 1/3 = 1/9, positivo. Aí compensa. No ENADE não há desconto por erro, então nunca deixe em branco.

? Qual é a chance de sair pelo menos uma cara em 3 lançamentos de moeda?
+ 7/8
- 3/2
- 1/2
- 3/8
= A chance de nenhuma é (1/2)³ = 1/8.
? Uma moeda honesta deu cara 6 vezes seguidas. Qual é a chance de cara no próximo?
+ 1/2
- 1/128
- Menos de 1/2
- Mais de 1/2
= A moeda não tem memória.
? Um jogo custa 2 reais e paga 10 com chance de 1/10. Qual é o ganho médio por jogada?
+ -1 real
- 1 real
- 0
- 8 reais
= 10 × 1/10 - 2 = -1.

# Distribuições
> Distribuições
Ao jogar um dado mil vezes, cada face aparece perto de 167 vezes. Ao medir a altura de mil pessoas, surge um sino. A **distribuição** diz quais valores são possíveis e com que frequência. Reconhecer a forma já resolve metade do problema.

## Discretas: contar

**Bernoulli:** um sim ou não, com chance p.

**Binomial:** quantos "sins" em n tentativas independentes.

$ P(k) = C(n, k) · pᵏ · (1 − p)ⁿ⁻ᵏ

**Geométrica:** quantas tentativas até o primeiro sim. Em média, 1/p. Se a figurinha rara vem em 1 a cada 50 pacotes, espere abrir 50, em média.

**Poisson:** quantos eventos num intervalo, quando ocorrem ao acaso a uma taxa fixa: chamadas por minuto, falhas por mês.

```python rodar
import math
def binomial(n, k, p):
    c = 1
    for i in range(k):
        c = c * (n - i) // (i + 1)
    return c * p ** k * (1 - p) ** (n - k)

print("acertos chutando 10 questões de 4 opções:")
for k in range(8):
    p = binomial(10, k, 0.25)
    print(k, "%5.1f%%" % (100 * p), "#" * int(100 * p + 0.5))
passar = sum(binomial(10, k, 0.25) for k in range(6, 11))
print("chance de acertar 6 ou mais: %.1f%%" % (100 * passar))
```

## Contínuas: medir

Para medidas, a chance de um valor **exato** é zero: ninguém mede 1,7000000… m. Fala-se de intervalos, e a probabilidade é a **área** sob a curva.

- **Uniforme:** tudo igualmente provável. `random.random()`.
- **Exponencial:** o tempo até o próximo evento de Poisson.
- **Normal:** o sino.

## A normal

Definida pela média (onde está o centro) e pelo desvio padrão (a largura).

```texto
                  ____
               /        \
             /            \
          _/                \_
  ____---                      ---____
  -3σ   -2σ   -1σ    μ    1σ   2σ   3σ
              |---- 68% ----|
        |---------- 95% ---------|
  |-------------- 99,7% -------------|
```

Para comparar coisas de escalas diferentes, conte a distância em desvios:

$ z = (valor − média) ÷ desvio

Ana tirou 80 numa prova de média 70 e desvio 5: z = 2. Beto tirou 85 em outra, de média 80 e desvio 10: z = 0,5. Em relação à sua turma, Ana foi muito melhor.

## Por que o sino aparece tanto

O **teorema central do limite**: some muitas influências pequenas e independentes, e o resultado se aproxima da normal, **seja qual for** a distribuição de cada uma.

```python rodar
import random
random.seed(5)
def histograma(dados_por_soma, n=4000):
    conta = {}
    for i in range(n):
        s = sum(random.randint(1, 6) for j in range(dados_por_soma))
        conta[s] = conta.get(s, 0) + 1
    print(dados_por_soma, "dado(s):")
    for s in range(dados_por_soma, 6 * dados_por_soma + 1):
        print("%4d %s" % (s, "*" * (conta.get(s, 0) // 20)))

histograma(1)
histograma(3)
```

Um dado é plano; três já formam um sino. É por isso que erros de medição e alturas são quase normais.

## Quando não é normal

Riqueza, tamanho de cidades, visualizações de vídeos e duração de falhas têm **cauda longa**: muitos pequenos e alguns gigantescos. Aí a média engana, e eventos "impossíveis" pela normal acontecem todo ano. Usar a normal onde ela não cabe já quebrou bancos.

```passos Escolher a distribuição
É sim ou não, uma vez?  -> Bernoulli
> Comece pela pergunta mais simples.
---
Quantos sins em n tentativas?  -> Binomial
> Número fixo de tentativas independentes.
---
Quantos eventos por hora?  -> Poisson
> Não há número de tentativas, só uma taxa.
---
Uma medida, soma de muitos fatores?  -> Normal
> E, na dúvida, desenhe o histograma antes de decidir.
```

?? Um site recebe em média 3 erros por hora. Numa hora, ocorreram 9. É motivo de alarme?
== Com Poisson de média 3, a chance de 9 ou mais é de cerca de 0,4%. Num dia tem 24 horas, então isso aconteceria por puro acaso umas três vezes por mês.
== Vale olhar, mas não acordar alguém na primeira vez. Dois episódios seguidos são outra história.

? As notas têm média 60 e desvio 10, em forma de sino. Cerca de quantos por cento ficam entre 40 e 80?
+ 95%
- 68%
- 50%
- 99,7%
= São dois desvios para cada lado.
? Qual distribuição descreve o número de caras em 20 lançamentos?
+ Binomial
- Exponencial
- Normal, exatamente
- Uniforme
= São 20 tentativas independentes com a mesma chance. A normal é uma boa aproximação, e não a exata.
? O que diz o teorema central do limite?
+ A soma de muitos fatores independentes se aproxima da normal
- Todo conjunto de dados grande o bastante segue a normal
- A média é igual à mediana
- Amostras grandes não têm erro
= Os dados podem ter qualquer forma. É a soma (ou a média) que tende ao sino.

# Valor esperado e simulação
> Valor esperado, Distribuições
Vale a pena comprar garantia estendida? Quantos caixas abrir numa loja? Quanto tempo leva para completar um álbum? Perguntas sobre o acaso se respondem com duas ferramentas: o **valor esperado**, no papel, e a **simulação**, no computador.

## Variáveis aleatórias

Uma **variável aleatória** é um número que depende do acaso: a soma de dois dados, o tempo de espera, o lucro de amanhã. Seu valor esperado, E(X), é a média de muitas repetições:

$ E(X) = soma de (valor × probabilidade)

Para um dado: (1 + 2 + 3 + 4 + 5 + 6)/6 = 3,5. Repare que 3,5 nunca sai. O valor esperado não é o que se espera ver, e sim o centro de equilíbrio.

## A propriedade mais útil

$ E(X + Y) = E(X) + E(Y)

Vale **sempre**, mesmo que uma dependa da outra. Exemplo: 30 alunos misturam os casacos, e cada um pega um ao acaso. Quantos pegam o próprio, em média? Cada aluno tem 1/30 de chance. Somando os 30: exatamente **1**. E a resposta seria 1 com 5 ou com 5 mil alunos.

## A garantia

Um fone custa 200 reais; a garantia, 40. A chance de quebrar no período é de 10%. Sem garantia, a perda média é 0,1 × 200 = 20 reais. Você paga 40 por algo que vale 20, e a diferença é o lucro da loja.

Então seguro é sempre mau negócio? Não. Se a perda pode arruinar você (uma casa, um hospital), pagar um pouco a mais para não correr o risco é sensato. A média não conta toda a história: a **variância** importa.

## Lei dos grandes números

Quanto mais repetições, mais a média observada se aproxima do valor esperado.

```python rodar
import random
random.seed(1)
soma = 0
for i in range(1, 20001):
    soma += random.randint(1, 6)
    if i in (10, 100, 1000, 20000):
        print("%5d lançamentos: média %.3f" % (i, soma / i))
```

Ela **não** diz que o acaso compensa. Depois de dez caras seguidas, não vêm coroas para equilibrar: as dez caras apenas ficam insignificantes no meio de milhares de lançamentos.

## Simular em vez de calcular

Um álbum tem 50 figurinhas, uma por pacote. Quantos pacotes até completar?

```passos Raciocinando antes de simular
faltam 50: qualquer uma serve        -> 1 pacote
> A primeira é sempre nova.
---
faltam 25: metade serve              -> 50/25 = 2 pacotes
> Na metade do caminho, já é preciso comprar dois por figurinha nova.
---
falta 1: só uma serve                -> 50/1 = 50 pacotes
> A última custa, em média, tanto quanto todas da primeira metade juntas, e mais um pouco.
---
total = 50/50 + 50/49 + ... + 50/1 ≈ 225
> É a série harmônica, que você viu em Cálculo.
```

```python rodar
import random
random.seed(9)
def album(n):
    tenho, pacotes = set(), 0
    while len(tenho) < n:
        tenho.add(random.randint(1, n))
        pacotes += 1
    return pacotes

r = sorted(album(50) for i in range(1000))
print("média simulada:", round(sum(r) / 1000))
print("pela fórmula:  ", round(sum(50 / k for k in range(1, 51))))
print("10%% mais sortudos: até %d   10%% mais azarados: mais de %d" % (r[100], r[900]))
```

A simulação ainda entregou de graça algo que a fórmula não dá: quanto a sorte pode variar.

## Uma fila de verdade

Chega um cliente a cada 5 minutos, em média, e o atendimento leva 4, em média. Sobra tempo, certo?

```python rodar
import random, math
random.seed(6)
def espera(chegada, atendimento, n=20000):
    agora = livre = total = 0
    for i in range(n):
        agora += -chegada * math.log(1 - random.random())
        inicio = max(agora, livre)
        total += inicio - agora
        livre = inicio - atendimento * math.log(1 - random.random())
    return total / n

for a in [2.5, 4, 4.5]:
    print("ocupação %d%%: espera média de %.1f min" % (100 * a / 5, espera(5, a)))
```

Com 80% de ocupação, espera-se cerca de um quarto de hora. A 90%, perto de quarenta minutos. A espera explode perto de 100%, porque as chegadas vêm em grupos, e o tempo ocioso não se guarda. Servidores, hospitais e estradas obedecem à mesma curva. Quem planeja para 100% de uso planeja uma fila infinita.

?? Um jogo paga 2 reais se der cara na primeira, 4 se for na segunda, 8 na terceira, e assim por diante. Qual é o valor esperado? Quanto você pagaria para jogar?
== 2 × 1/2 + 4 × 1/4 + 8 × 1/8 + … = 1 + 1 + 1 + …: infinito!
== Ainda assim, ninguém paga muito. Metade das vezes você ganha só 2 reais, e a banca não tem dinheiro infinito. É o paradoxo de São Petersburgo, a prova de que decidir só pela média pode ser absurdo.

? Lançam-se dois dados. Qual é o valor esperado da soma?
+ 7
- 6
- 3,5
- 12
= 3,5 + 3,5. O valor esperado da soma é a soma dos valores esperados.
? O que afirma a lei dos grandes números?
+ A média observada se aproxima do valor esperado com muitas repetições
- Depois de muitas caras, a coroa fica mais provável
- Números grandes são mais comuns
- Toda amostra grande é representativa
= O passado não é compensado, só diluído.
? Uma fila de atendimento funciona com 95% de ocupação. O que se deve esperar?
+ Esperas longas, por causa da variação nas chegadas
- Nenhuma espera, pois sobram 5% do tempo
- Espera igual ao tempo de um atendimento
- Que os clientes cheguem de forma regular
= Perto do limite, qualquer grupo de chegadas forma uma fila que demora muito a sumir.

# Teorema de Bayes
> Bayes
Um exame é 99% confiável. Deu positivo. Qual é a chance de você ter a doença? Quase todo mundo responde 99%, inclusive muitos profissionais. A resposta pode ser 9%.

## Conte pessoas, não porcentagens

A doença atinge 1 em cada 1.000. O exame acerta 99% dos doentes e dá falso positivo em 1% dos saudáveis.

```passos Entre 100.000 pessoas
100.000 pessoas
> Imagine uma cidade.
---
100 doentes            99.900 saudáveis
> 1 em cada 1.000.
---
99 positivos           999 positivos
1 negativo             98.901 negativos
> O exame acerta 99% dos doentes e erra em 1% dos saudáveis.
---
positivos: 99 + 999 = 1.098
> Você está neste grupo.
---
99 ÷ 1.098 = 9%
> Só 9% dos positivos estão doentes. Os falsos alarmes vêm do grupo enorme de saudáveis.
```

O exame é bom! Ele elevou a sua chance de 0,1% para 9%, um aumento de 90 vezes. Mas partiu de muito baixo. Esquecer a frequência inicial é a **falácia da taxa-base**.

## A fórmula

$ P(H | E) = P(E | H) · P(H) ÷ P(E)

- **P(H)**, a **priori**: quanto você acreditava antes.
- **P(E | H)**, a **verossimilhança**: quão provável é a evidência, se a hipótese for verdadeira.
- **P(H | E)**, a **posteriori**: quanto acreditar agora.

O resultado de hoje vira a priori de amanhã. Bayes é uma receita para **mudar de ideia na medida certa**.

```python rodar
def bayes(priori, acerto, falso_alarme):
    return acerto * priori / (acerto * priori + falso_alarme * (1 - priori))

p = 0.001
for exame in [1, 2, 3]:
    p = bayes(p, 0.99, 0.01)
    print("depois do positivo nº", exame, ": %.1f%%" % (100 * p))
```

O segundo exame positivo leva a 91%, **se** os erros forem independentes. Se a mesma condição do corpo engana o exame nas duas vezes, repetir não acrescenta nada.

## Não inverta

P(E | H) e P(H | E) são coisas diferentes. "A chance de a fera ter quatro patas, sendo um cachorro" é quase 100%. "A chance de ser um cachorro, tendo quatro patas" é bem menor. Em tribunais, essa troca já condenou inocentes.

## Um filtro de spam

O **classificador ingênuo de Bayes** aprende com mensagens já marcadas: que palavras aparecem em cada tipo? É "ingênuo" porque trata as palavras como independentes, o que é falso, e mesmo assim funciona surpreendentemente bem.

```python rodar
import math
spam = ["ganhe dinheiro agora", "dinheiro facil clique agora", "clique e ganhe premio"]
bom = ["treino de robotica amanha", "mudou o horario do treino", "clique no link da aula"]

def contar(msgs):
    c = {}
    for m in msgs:
        for p in m.split():
            c[p] = c.get(p, 0) + 1
    return c

cs, cb = contar(spam), contar(bom)
vocab = set(cs) | set(cb)

def pontos(msg):
    s = 0
    for p in msg.split():
        ps = (cs.get(p, 0) + 1) / (sum(cs.values()) + len(vocab))
        pb = (cb.get(p, 0) + 1) / (sum(cb.values()) + len(vocab))
        s += math.log(ps / pb)
    return s

for m in ["ganhe premio agora", "horario da aula", "clique aqui"]:
    print("spam " if pontos(m) > 0 else "bom  ", "%.2f" % pontos(m), m)
```

Dois truques: somar logaritmos em vez de multiplicar números minúsculos, e o **+1**, que evita zerar tudo por causa de uma palavra nunca vista.

## Onde mais

Robôs combinam sensores imprecisos para estimar onde estão. Buscadores corrigem digitação: que palavra é provável **e** poderia ter virado este erro? Diagnósticos de falhas ordenam suspeitos.

?? Um alarme de invasão detecta 100% dos ataques e dispara por engano em 1% dos acessos normais. Há 1 ataque a cada 10.000 acessos. O que a equipe vai sentir?
== Em 10.000 acessos: 1 alarme verdadeiro e uns 100 falsos. Menos de 1% dos alarmes é real.
== As pessoas vão parar de olhar, e isso é um risco de verdade. Em eventos raros, reduzir falsos alarmes importa mais do que melhorar a detecção.

? O que é a priori no teorema de Bayes?
+ A crença na hipótese antes da nova evidência
- O resultado do cálculo
- A chance de o exame errar
- A evidência observada
= Ignorá-la é o erro mais comum ao ler exames e alarmes.
? Por que um exame com 99% de acerto pode ter a maioria dos positivos falsos?
+ Porque a doença é rara e há muito mais saudáveis para errar
- Porque o exame é ruim
- Porque 99% é menos que a metade
- Porque o exame erra muito mais nos doentes do que nos saudáveis
= 1% de um grupo enorme pode ser bem maior que 99% de um grupo minúsculo.
? No classificador ingênuo, para que serve somar 1 às contagens?
+ Para uma palavra nunca vista não zerar a probabilidade
- Para dar mais peso às palavras que mais aparecem
- Para dar mais peso ao spam
- Para arredondar os resultados
= Sem isso, uma única palavra nova anularia toda a evidência restante.

# Correlação e regressão
> Correlação
Quem estuda mais tira notas melhores? Quanto mais? Esta aula mede relações entre duas grandezas e trata do erro mais repetido do mundo: confundir andar junto com causar.

## Medir a relação

O **coeficiente de correlação** (r) vai de -1 a 1.

- Perto de 1: quando um sobe, o outro sobe.
- Perto de -1: quando um sobe, o outro desce.
- Perto de 0: sem relação **em linha reta**.

```python rodar
import math
def correlacao(x, y):
    mx, my = sum(x) / len(x), sum(y) / len(y)
    sxy = sum((a - mx) * (b - my) for a, b in zip(x, y))
    sxx = sum((a - mx) ** 2 for a in x)
    syy = sum((b - my) ** 2 for b in y)
    return sxy / math.sqrt(sxx * syy)

horas = [1, 2, 3, 4, 5, 6, 7, 8]
notas = [50, 55, 53, 64, 68, 70, 79, 81]
print("horas e notas: %.3f" % correlacao(horas, notas))
x = [-3, -2, -1, 0, 1, 2, 3]
print("x e x²: %.3f" % correlacao(x, [a * a for a in x]))
```

O segundo caso é uma lição: y é totalmente determinado por x, e a correlação dá zero, porque a relação é uma curva simétrica. **Correlação zero não é ausência de relação.** Desenhe.

## A reta

A **regressão linear** acha a reta que minimiza a soma dos quadrados dos erros.

$ inclinação = r × (desvio de y ÷ desvio de x)

E ela sempre passa pelo ponto das médias. A inclinação tem unidade: "cada hora a mais está associada a 4,7 pontos". O **R²** (aqui, r ao quadrado) diz que fração da variação de y a reta explica.

```passos Como ler um gráfico de pontos
 y |           .
   |        .  .
   |     . .
   |   .
   +-------------- x
> Tendência clara para cima, pouco espalhada: r perto de 1.
---
 y |  .    .   .
   |     .    .
   |  .   .    .
   |    .   .
   +-------------- x
> Sem direção: r perto de 0.
---
 y |  .         .
   |   .       .
   |     .   .
   |       .
   +-------------- x
> Relação forte, porém curva. r fica perto de 0, e a reta seria inútil.
```

## Correlação não é causa

Nos meses em que se vende mais sorvete, há mais afogamentos. Sorvete afoga? Não: o **calor** causa os dois. Diante de uma correlação entre A e B, há cinco explicações possíveis:

1. A causa B.
2. B causa A.
3. Uma terceira coisa, C, causa as duas (**confusão**).
4. Coincidência. Compare mil séries, e algumas vão andar juntas.
5. Os dados foram **escolhidos** de um jeito que criou a relação.

O quinto é traiçoeiro. Na Segunda Guerra, os aviões que voltavam tinham furos nas asas, e quiseram reforçá-las. Abraham Wald disse: reforcem onde **não** há furos. Os atingidos ali não voltaram. É o **viés de sobrevivência**.

## Como descobrir a causa

**Experimento com sorteio.** Divida as pessoas ao acaso em dois grupos e mude só uma coisa. O sorteio distribui igualmente tudo o que você não mediu. É o padrão da medicina e do teste A/B.

## O paradoxo de Simpson

```python rodar
dados = {
    "casos leves":  {"A": (81, 87), "B": (234, 270)},
    "casos graves": {"A": (192, 263), "B": (55, 80)},
}
total = {"A": [0, 0], "B": [0, 0]}
for grupo in ["casos leves", "casos graves"]:
    for t in "AB":
        ok, n = dados[grupo][t]
        total[t][0] += ok
        total[t][1] += n
        print("%-12s tratamento %s: %.0f%%" % (grupo, t, 100 * ok / n))
for t in "AB":
    print("no total     tratamento %s: %.0f%%" % (t, 100 * total[t][0] / total[t][1]))
```

A vence nos leves **e** nos graves, e perde no total! Os números são de um estudo real sobre pedras nos rins. O tratamento A era dado principalmente aos casos graves, que se curam menos. Juntar os grupos inverteu a conclusão. Antes de comparar médias, pergunte se os grupos são comparáveis.

?? Uma escola vê que alunos com computador próprio tiram notas maiores e resolve dar um a cada aluno. O que pode dar errado?
== Talvez o computador não seja a causa: famílias com mais recursos têm computador, livros, espaço silencioso e tempo.
== O certo seria testar: sortear metade das turmas para receber agora, e a outra metade no semestre seguinte. Depois comparar.

? r = -0,9 entre duas variáveis indica
+ relação forte: quando uma sobe, a outra tende a descer
- relação fraca
- relação forte: a queda de uma é a causa da subida da outra
- erro no cálculo
= O sinal dá a direção, e o tamanho, a força. Sobre causa, não diz nada.
? Vendas de sorvete e afogamentos sobem juntos. O calor, neste caso, é
+ uma variável de confusão
- a única variável dependente
- um valor extremo
- o coeficiente angular
= Ele influencia as duas e cria uma correlação sem que uma cause a outra.
? Qual é a melhor forma de verificar se uma mudança causa um efeito?
+ Um experimento com grupos formados por sorteio
- Uma correlação maior que 0,8
- Uma pesquisa de opinião
- Uma amostra bem grande de dados antigos
= O sorteio equilibra os fatores que ninguém mediu.

# Amostragem e estimativa
> Amostragem, Inferência
Para saber se a sopa está salgada, você prova uma colher, desde que tenha mexido a panela. Estatística é a arte de escolher a colher e de dizer, com honestidade, quanto se pode confiar nela.

## População e amostra

- **População:** todos em quem estamos interessados.
- **Amostra:** os que observamos.
- **Parâmetro:** o número verdadeiro da população, desconhecido.
- **Estimativa:** o que calculamos na amostra.

O melhor método é o **sorteio**: todos têm chance conhecida de entrar. Se há grupos importantes, sorteie dentro de cada um (**estratificada**).

## Tamanho não salva amostra torta

Em 1936, uma revista americana ouviu **2,4 milhões** de pessoas e previu a derrota de Roosevelt. Ele venceu com folga. Os nomes vinham de listas de telefone e de donos de carros: gente mais rica. George Gallup, com 50 mil pessoas bem escolhidas, acertou. Uma enquete em rede social tem o mesmo defeito: só responde quem quis.

## O erro padrão

Repita a pesquisa com outra amostra, e o resultado muda um pouco. Quanto?

$ erro padrão = desvio ÷ √n

A raiz é cruel: para reduzir o erro à **metade**, é preciso **quatro vezes** mais dados.

```python rodar
import random
random.seed(11)
real = 0.42
for n in [100, 400, 1600]:
    pesquisas = []
    for i in range(300):
        pesquisas.append(sum(random.random() < real for j in range(n)) / n)
    m = sum(pesquisas) / 300
    dp = (sum((p - m) ** 2 for p in pesquisas) / 300) ** 0.5
    print("n = %4d  erro observado: %.3f   pela fórmula: %.3f" % (n, dp, (real * (1 - real) / n) ** 0.5))
```

## Intervalo de confiança

Em vez de um número seco, dê uma faixa. Para 95%:

$ estimativa ± 1,96 × erro padrão

Uma pesquisa com 1.000 pessoas dá 42%. O erro padrão é √(0,42 × 0,58/1000) = 1,56%. O intervalo: 42% ± 3,1%. É a "margem de erro" do jornal.

```passos O que significa 95% de confiança
valor real ----------|----------
> Existe um valor verdadeiro, fixo e desconhecido.
---
valor real ----------|----------
pesquisa 1      [----|---]
> A primeira amostra gerou um intervalo que o contém.
---
valor real ----------|----------
pesquisa 1      [----|---]
pesquisa 2        [--|-----]
pesquisa 3            [-------]
> A terceira teve azar: ficou de fora.
---
de cada 100 pesquisas, umas 95 acertam
> A confiança é no método, e não naquele intervalo específico.
```

Repare que o tamanho da **população** quase não entra na conta. Mil pessoas bem sorteadas servem tanto para Sergipe quanto para o Brasil.

## Bootstrap: quando não há fórmula

Quer a margem de erro da mediana? Não há fórmula simples. Trate a sua amostra como se fosse a população e sorteie dela, **com reposição**, muitas vezes.

```python rodar
import random
random.seed(2)
tempos = [12, 15, 11, 30, 14, 13, 45, 16, 12, 18, 14, 22, 13, 17, 15]
def mediana(v):
    return sorted(v)[len(v) // 2]
simuladas = sorted(mediana([random.choice(tempos) for i in tempos]) for r in range(1000))
print("mediana:", mediana(tempos))
print("intervalo de 95%:", simuladas[25], "a", simuladas[974])
```

Sem teoria pesada, só com o computador. Funciona para quase qualquer medida.

?? Uma pesquisa com 1.000 pessoas dá 51% a 49%, margem de 3 pontos. Quem está na frente?
== Não dá para dizer. Os intervalos vão de 48 a 54 e de 46 a 52: cruzam-se bastante. É um empate técnico.
== Para enxergar uma diferença de 2 pontos com segurança, seriam necessárias perto de 10 mil pessoas.

? Para reduzir a margem de erro à metade, a amostra precisa ser
+ 4 vezes maior
- 2 vezes maior
- 10 vezes maior
- metade
= O erro cai com a raiz quadrada de n.
? Uma enquete em rede social teve 200 mil votos. Seu maior problema é
+ não representar a população, pois só votou quem quis
- ter poucas respostas
- ter margem de erro grande demais
- não usar a mediana
= Quantidade não corrige viés de seleção.
? O que é o bootstrap?
+ Reamostrar os próprios dados, com reposição, para medir a incerteza
- Coletar mais dados
- Coletar novos dados até que a média pare de mudar entre as amostras
- Comparar com outra população
= Cada reamostragem simula uma nova coleta e mostra quanto a medida varia.

# Testes de hipótese
> Inferência
O botão verde teve 5,8% de cliques, e o azul, 5,0%. O verde é melhor, ou foi sorte? O **teste de hipótese** é um procedimento para não se enganar com o acaso.

## A lógica

Funciona como um julgamento. Presume-se a inocência: a **hipótese nula** (H₀) diz que não há diferença. Depois se pergunta: **se ela fosse verdade, quão estranho seria ver o que vimos?** Essa chance é o **valor-p**.

- p pequeno: difícil de explicar por acaso. Rejeita-se H₀.
- p grande: nada de estranho. **Não se prova** H₀; apenas faltam provas contra.

O limite usual é 5%. Não é lei da natureza, é um costume.

## Testar embaralhando

Se o botão não faz diferença, os rótulos "verde" e "azul" são arbitrários. Embaralhe-os mil vezes e veja com que frequência o acaso produz uma diferença tão grande quanto a real.

```python rodar
import random
random.seed(4)

def teste(cliques_a, n_a, cliques_b, n_b, voltas=1500):
    real = cliques_b / n_b - cliques_a / n_a
    total = cliques_a + cliques_b
    chance = total / (n_a + n_b)
    extremos = 0
    for i in range(voltas):
        a = sum(random.random() < chance for j in range(n_a)) / n_a
        b = sum(random.random() < chance for j in range(n_b)) / n_b
        if abs(b - a) >= abs(real):
            extremos += 1
    return extremos / voltas

print("5,0%% contra 6,0%% com 200 visitas cada: p = %.2f" % teste(10, 200, 12, 200))
print("5,0%% contra 11%% com 200 visitas cada: p = %.3f" % teste(10, 200, 22, 200))
```

Um por cento de diferença em 200 visitas não significa nada. Seis pontos já são difíceis de atribuir à sorte.

## O que o valor-p NÃO é

- Não é a chance de a hipótese nula ser verdadeira.
- Não é a chance de você estar errado.
- Não mede o **tamanho** nem a importância do efeito.

Com dez milhões de usuários, uma diferença de 0,01% dá p minúsculo e não vale o trabalho. Mostre sempre o **efeito com intervalo de confiança**.

## Dois tipos de erro

| | H₀ é verdade | H₀ é falsa |
|---|---|---|
| Rejeitei H₀ | **Tipo I:** alarme falso | acertei |
| Não rejeitei | acertei | **Tipo II:** deixei passar |

O limite de 5% controla o tipo I. O **poder** é a chance de detectar um efeito que existe; depende do tamanho da amostra. Calcule-o **antes**: um teste sem poder é tempo jogado fora.

## Pescar resultados

Teste 20 cores de botão, todas inúteis. A chance de pelo menos uma dar p < 5% é 1 - 0,95²⁰ = 64%.

```passos Como produzir uma falsa descoberta
20 testes, nenhum efeito real
> Tudo é acaso.
---
. . . . . . . . . . . . . * . . . . . .
> Um deles deu p < 0,05, como era de se esperar.
---
"Estudo prova que botão roxo aumenta vendas!"
> Publica-se só esse, e os outros 19 são esquecidos.
---
teste de novo, com dados novos
> A defesa: decida a hipótese antes, divida o limite pelo número de testes e repita.
```

Outro erro comum é **espiar**: olhar o teste A/B todo dia e parar assim que der p < 5%. Com muitas olhadas, o acaso cruza a linha uma hora. Defina o tamanho antes e espere.

## Um roteiro honesto

1. Escreva a hipótese e a medida principal.
2. Defina o menor efeito que valeria a pena.
3. Calcule quantas pessoas são necessárias.
4. Sorteie os grupos.
5. Espere acabar.
6. Relate efeito, intervalo e limitações, mesmo se não der em nada.

?? "Não houve diferença significativa, logo os dois remédios são iguais." Qual é o erro?
== Ausência de prova não é prova de ausência. Talvez a amostra fosse pequena demais para perceber.
== Olhe o intervalo de confiança: se for de -1% a +1%, são praticamente iguais. Se for de -20% a +25%, você ainda não sabe nada.

? O que é o valor-p?
+ A chance de dados tão extremos, se a hipótese nula for verdadeira
- A chance de a hipótese nula ser verdadeira, vistos os dados coletados
- O tamanho do efeito
- A porcentagem de acertos do teste
= Ele supõe H₀ e mede quão estranho seria o resultado observado.
? Dizer que há efeito quando não há é um erro
+ do tipo I
- do tipo II
- de amostragem
- de arredondamento
= É o alarme falso. O tipo II é não perceber um efeito real.
? Uma equipe testa 20 ideias inúteis com limite de 5%. O que se espera?
+ Que cerca de uma pareça funcionar por acaso
- Que nenhuma pareça funcionar
- Que todas pareçam funcionar
- Que metade pareça funcionar
= 20 × 5% = 1 falso positivo, em média.

# Gráficos que não mentem
> Medidas, Correlação
Um bom gráfico mostra em três segundos o que uma tabela esconde. Um ruim, ou malicioso, convence do que não é verdade. Esta aula ensina a fazer os primeiros e a perceber os segundos.

## Escolha pela pergunta

| Quero mostrar | Use |
|---|---|
| Comparar categorias | barras |
| Evolução no tempo | linhas |
| Como os valores se distribuem | histograma ou caixa |
| Relação entre duas medidas | pontos |
| Partes de um todo, com 2 ou 3 fatias | pizza, ou barra dividida |

Nosso olho compara muito bem **posições** e **comprimentos**, e muito mal **ângulos** e **áreas**. Por isso, uma pizza com oito fatias é um enigma, e as mesmas oito em barras são óbvias.

## Truques para enganar

**Eixo cortado.** Barras precisam começar do zero.

```python rodar
def barras(valores, inicio, titulo):
    print(titulo)
    maior = max(valores.values())
    for nome in sorted(valores):
        v = valores[nome]
        print("  %-7s %s %d" % (nome, "#" * int(30 * (v - inicio) / (maior - inicio) + 0.5), v))

vendas = {"2025": 96, "2026": 100}
barras(vendas, 95, "eixo a partir de 95: 'as vendas explodiram!'")
barras(vendas, 0, "eixo a partir de 0: subiram 4%")
```

Em gráficos de **linha**, o eixo pode não começar do zero, porque o que se lê é a variação. Avise.

**Dois eixos.** Com uma escala à esquerda e outra à direita, dá para fazer quaisquer duas linhas parecerem coladas.

**Período escolhido.** Comece o gráfico no pior mês, e tudo parecerá recuperação.

**3D e enfeites.** A fatia da frente parece maior. Sombras e figuras não informam nada.

**Total em vez de taxa.** São Paulo tem mais acidentes que Aracaju. Claro: tem vinte vezes mais gente. Divida pela população.

## Histograma: cuidado com as faixas

A mesma lista muda de cara conforme a largura das barras.

```python rodar
notas = [31, 35, 38, 40, 42, 44, 45, 47, 71, 73, 75, 76, 78, 80, 82, 85, 88]
for largura in [35, 10]:
    print("faixas de", largura)
    ini = 30
    while ini < 100:
        n = sum(ini <= x < ini + largura for x in notas)
        print("  %3d a %3d %s" % (ini, ini + largura - 1, "*" * n))
        ini += largura
```

Com faixas largas, uma turma comum. Com faixas estreitas, aparecem **dois grupos**, sem ninguém no meio. A média, perto de 61, não descreve nenhum aluno. Teste várias larguras antes de concluir.

## Boas práticas

- Título que diz a conclusão: "As faltas caíram pela metade desde março".
- Unidades nos eixos e fonte dos dados.
- Escreva o nome ao lado da linha, em vez de uma legenda distante.
- Cor com função, não enfeite. Destaque uma coisa; deixe o resto cinza.
- Não dependa só da cor: cerca de 8% dos homens têm alguma dificuldade para distinguir vermelho de verde.
- Mostre a incerteza.

```passos Limpando um gráfico
3D, grade forte, 8 cores, legenda ao lado, título "Gráfico 1"
> O padrão de muita planilha.
---
2D, grade clara, 8 cores, legenda ao lado, título "Gráfico 1"
> Tira o que não informa.
---
2D, grade clara, 1 cor de destaque, nomes nas barras, título "Gráfico 1"
> Aponta para onde olhar.
---
2D, 1 destaque, nomes, "Sensor B falha 3 vezes mais que os outros"
> O título já entrega a mensagem. Quem duvidar confere no desenho.
```

## Ao ler um gráfico, pergunte

1. O eixo começa onde?
2. É total ou taxa?
3. Que período e que grupos ficaram de fora?
4. Quantos dados são?
5. Quem fez, e o que ganha com isso?

?? Um gráfico mostra que cidades com mais bombeiros têm mais incêndios. Que duas perguntas você faria primeiro?
== São números totais? Cidades maiores têm mais de tudo. Compare por habitante.
== Quem causa quem? Onde há mais incêndios contratam-se mais bombeiros. Demitir bombeiros não apagaria o fogo.

? Num gráfico de barras, começar o eixo em um valor diferente de zero
+ exagera as diferenças entre as barras
- melhora a precisão
- é obrigatório para valores altos
- não muda a impressão de quem lê
= O olho compara comprimentos, e eles deixam de ser proporcionais aos valores.
? Qual gráfico mostra melhor a evolução da temperatura ao longo do mês?
+ Linha
- Pizza
- Caixa
- Barras empilhadas
= A linha liga os dias e deixa a tendência visível.
? Para comparar acidentes entre cidades de tamanhos diferentes, use
+ a taxa por habitante
- o total de acidentes
- a soma das cidades
- o maior valor do ano
= O total reflete principalmente o tamanho da população.

# Dados e aprendizado de máquina
> Inferência, Correlação, Bayes
A última aula leva a estatística para onde ela mais cresce: modelos que aprendem com dados. Você verá que as ideias já são suas conhecidas, com nomes novos.

## Prever em vez de explicar

A estatística clássica pergunta: **por que** isto acontece, e quão certo estou? O aprendizado de máquina pergunta: quão bem **prevejo** o próximo caso? As ferramentas se sobrepõem, e o maior cuidado é o mesmo: não se enganar.

## Separe os dados

```passos Treino, validação e teste
[ todos os dados ]
> Antes de qualquer coisa, embaralhe e divida.
---
[ treino 60% ][ validação 20% ][ teste 20% ]
> Três partes que não se misturam.
---
treino -> o modelo aprende
validação -> você escolhe entre modelos
> Ajuste e compare à vontade usando essas duas.
---
teste -> uma única vez, no fim
> É a prova final. Se você espiar e voltar a ajustar, ela deixa de valer.
```

O modelo que decora o treino vai mal no teste. É o **sobreajuste**, equivalente a decorar a prova do ano passado.

## Um classificador completo: os vizinhos

Para classificar um caso novo, veja os k mais parecidos e siga a maioria. Sem treino nenhum.

```python rodar
import random
random.seed(8)
def gerar(n):
    d = []
    for i in range(n):
        d.append((random.random() * 6, random.random() * 6))
    return [(p, "sim" if p[0] + p[1] + random.random() * 5 - 2.5 > 6 else "não") for p in d]

treino, teste = gerar(150), gerar(150)

def prever(p, k):
    perto = sorted(treino, key=lambda t: (t[0][0] - p[0]) ** 2 + (t[0][1] - p[1]) ** 2)[:k]
    return "sim" if sum(r == "sim" for _, r in perto) * 2 > k else "não"

for k in [1, 5, 15, 149]:
    a = sum(prever(p, k) == r for p, r in treino) / len(treino)
    b = sum(prever(p, k) == r for p, r in teste) / len(teste)
    print("k = %3d  treino %.0f%%  teste %.0f%%" % (k, 100 * a, 100 * b))
```

Com k = 1, o acerto no treino é sempre 100%: o vizinho mais próximo é ele mesmo. O teste revela a verdade. Com k enorme, o modelo só repete a classe mais comum. O melhor fica no meio: é o **equilíbrio entre viés e variância**.

## Acertar 99% pode ser inútil

Uma fraude em cada mil compras. Um modelo que diz sempre "não é fraude" acerta 99,9% e não serve para nada. Olhe a **matriz de confusão**:

| | Previu fraude | Previu normal |
|---|---|---|
| Era fraude | verdadeiro positivo | falso negativo |
| Era normal | falso positivo | verdadeiro negativo |

- **Precisão:** dos que acusei, quantos eram mesmo?
- **Revocação:** dos que existiam, quantos peguei?

```python rodar
vp, fn, fp, vn = 80, 20, 40, 9860
print("acurácia:  %.1f%%" % (100 * (vp + vn) / (vp + fn + fp + vn)))
print("precisão:  %.1f%%" % (100 * vp / (vp + fp)))
print("revocação: %.1f%%" % (100 * vp / (vp + fn)))
p, r = vp / (vp + fp), vp / (vp + fn)
print("F1:        %.2f" % (2 * p * r / (p + r)))
```

Qual importa mais? Depende do custo de cada erro. Para rastrear uma doença grave, revocação. Para bloquear a conta de alguém, precisão.

## Dados com vícios

O modelo aprende o que **está** nos dados, inclusive injustiças. Uma empresa treinou um avaliador de currículos com dez anos de contratações, quase todas de homens; ele aprendeu a rebaixar currículos de mulheres. Ninguém programou isso. Antes de usar um modelo com pessoas, meça os erros **por grupo**.

Cuidado também com o **vazamento**: uma coluna que não existiria na hora de prever. Um modelo acertava pneumonia pela marca do aparelho de raio X, porque o hospital dos casos graves usava outra marca.

## O roteiro de um projeto

1. Entenda a pergunta e o custo de cada erro.
2. Colete e **olhe** os dados.
3. Separe o teste e guarde-o.
4. Comece pelo modelo mais simples, que será a régua.
5. Melhore usando a validação.
6. Teste uma vez.
7. Acompanhe no uso real: o mundo muda, e o modelo envelhece.

A maior parte do tempo vai para os passos 1, 2 e 7, e não para o modelo.

?? Um modelo prevê evasão escolar com 95% de acerto. Que perguntas você faria antes de usá-lo?
== Quantos realmente evadem? Se são 5%, dizer "ninguém" já dá 95%. Qual é a revocação?
== Ele usa alguma informação que só existe depois da evasão? E erra mais com algum grupo de alunos? O que será feito com quem for apontado: ajuda ou punição?

? Por que guardar dados de teste que o modelo nunca viu?
+ Para medir como ele se sai em casos novos
- Para o treino ser mais rápido
- Para aumentar a acurácia no treino
- Porque dados demais atrapalham
= O desempenho no treino é sempre otimista.
? Um detector encontra 90 dos 100 casos reais, e acusa também 60 inocentes. Qual é a precisão?
+ 60%
- 90%
- 40%
- 150%
= 90 ÷ (90 + 60) = 0,6. A revocação é que é 90%.
? Um modelo que sempre responde "não" acerta 99,9% das vezes. O que isso mostra?
+ Que a acurácia engana quando uma classe é rara
- Que o modelo é excelente
- Que os dados estão errados
- Que é preciso mais treino
= Sua revocação é zero: não encontra nenhum dos casos que importam.

# Quanto confiar: intervalos @11
"O robô acerta 80%." Em quantas tentativas? Se foram cinco, não sei quase nada. Se foram cinco mil, sei bastante. Um número sozinho esconde a sua própria incerteza. O **intervalo de confiança** mostra.

## A ideia

Você mediu uma amostra. Se repetisse, daria outro valor. O **erro padrão** diz quanto a média costuma balançar de uma amostra para outra:

$ erro padrão da média = s ÷ √n
$ intervalo de 95% ≈ média ± 2 × erro padrão

A raiz é cruel: para cortar a incerteza pela **metade**, é preciso **quatro** vezes mais dados.

```python rodar
import math
for acertos, n in [(4, 5), (40, 50), (400, 500), (4000, 5000)]:
    p = acertos / n
    z = 1.96
    centro = (p + z*z / (2*n)) / (1 + z*z / n)          # fórmula de Wilson, boa também com poucos dados
    meia = z * math.sqrt(p * (1 - p) / n + z*z / (4*n*n)) / (1 + z*z / n)
    print("%4d de %4d: 80%%, mas pode ser de %2.0f%% a %2.0f%%" % (acertos, n, 100 * (centro - meia), 100 * (centro + meia)))
```

Com quatro acertos em cinco, o robô pode ser péssimo ou quase perfeito. Dizer "80%" nesse caso é quase enganar.

## O que os 95% querem dizer

A leitura errada: "há 95% de chance de o valor verdadeiro estar aqui". A certa: "se eu repetisse a pesquisa muitas vezes, 95% dos intervalos **montados desse jeito** conteriam o valor verdadeiro". O verdadeiro está parado; quem se mexe é o intervalo.

```python rodar
import random, math
random.seed(4)
verdade, dentro = 50, 0
for vez in range(400):
    amostra = [random.gauss(verdade, 10) if hasattr(random, "gauss") else verdade + 10 * (sum(random.random() for _ in range(12)) - 6) for _ in range(30)]
    m = sum(amostra) / 30
    s = math.sqrt(sum((x - m) ** 2 for x in amostra) / 29)
    dentro += abs(m - verdade) < 2.045 * s / math.sqrt(30)
print("de 400 intervalos, %.0f%% acertaram o valor verdadeiro" % (100 * dentro / 400))
```

## Bootstrap: a força bruta honesta

E o intervalo da **mediana**? A fórmula é feia. Alternativa, criada por Bradley Efron em 1979: sorteie da sua própria amostra, **com reposição**, mil vezes, e veja quanto a mediana balança.

```python rodar
import random
random.seed(9)
tempos = [21, 22, 22, 23, 24, 24, 25, 27, 30, 48]
medianas = []
for _ in range(1000):
    s = sorted(random.choice(tempos) for _ in tempos)
    medianas.append((s[4] + s[5]) / 2)
medianas.sort()
print("mediana 24, com 95%% entre %.1f e %.1f" % (medianas[25], medianas[974]))
```

Serve para quase qualquer medida. Só não faz mágica: se a amostra é torta, ele repete a tortura.

## Ler notícias com isso

"Candidato A tem 41%, B tem 39%, margem de 2 pontos." Os intervalos são 39 a 43 e 37 a 41: **empate técnico**. A manchete "A lidera" exagera.

```classificar O que deixa o intervalo mais estreito?
Estreita: aumentar a amostra; medir com um instrumento que varia menos; aceitar 90% de confiança em vez de 95%
Alarga: exigir 99% de confiança; amostra com valores muito espalhados; usar só um quarto dos dados
```

```ligar Junte a frase ao seu problema
80% de aprovação, com 5 pessoas = amostra pequena demais
a média subiu de 7,1 para 7,2 = pode estar dentro da margem
95% de chance de o valor estar aqui = leitura errada da confiança
nossa pesquisa ouviu 10 mil seguidores = grande, mas torta
```

?? Dois algoritmos têm acertos de 91% ± 3 e 93% ± 3. O segundo é melhor?
== Não dá para afirmar: os intervalos se cruzam quase inteiros.
== Teste os dois nos **mesmos** casos e olhe as diferenças caso a caso. É muito mais sensível que comparar duas médias.

? Para reduzir à metade a largura do intervalo, a amostra deve ser
+ 4 vezes maior
- 2 vezes maior
- 10 vezes maior
- igual
= O erro cai com a raiz de n.
? Um intervalo de 95% de confiança significa que
+ o método acerta o valor verdadeiro em 95% das vezes em que é usado
- 95% dos dados estão nele
- a chance de erro é de 95%
- o valor verdadeiro varia
= É uma propriedade do procedimento.
? O bootstrap estima a incerteza
+ sorteando muitas vezes, com reposição, da própria amostra
- coletando uma população inteira
- usando só o maior valor
- apagando os valores estranhos
= Cada sorteio imita uma nova pesquisa.

# Comparar de verdade: o teste A/B @12
Você trocou a cor do botão, e as inscrições subiram 12%. Foi o botão? Ou foi a semana de matrículas? Só há um jeito de saber: mostrar as duas versões **ao mesmo tempo**, sorteando quem vê o quê.

## Por que sortear

O sorteio espalha por igual tudo o que você **não** controla: idade, humor, internet lenta. A única diferença sistemática entre os grupos passa a ser o botão. Por isso o experimento sorteado é o padrão para falar em **causa**. É a mesma lógica dos testes de vacina.

## Decidir

Digamos: 120 inscrições em 2.000 visitas (A) e 150 em 2.000 (B). Se as duas versões fossem **iguais**, com que frequência o acaso daria uma diferença desse tamanho? Dá para simular:

```python rodar
import random
random.seed(2)
a, b, n = 120, 150, 2000
geral = (a + b) / (2 * n)
def sorteio(): 
    x = random.random
    return sum(1 for _ in range(n) if x() < geral)
vezes = 200
raros = sum(abs(sorteio() - sorteio()) >= b - a for _ in range(vezes))
print("A converte %.1f%%, B converte %.1f%%" % (100 * a / n, 100 * b / n))
print("se fossem iguais, o acaso daria isso em %.0f%% das vezes" % (100 * raros / vezes))
```

O resultado fica entre 5% e 10%: sugestivo, e não conclusivo. O honesto é dizer isso, e juntar mais dados.

## Tamanho antes de começar

Quantas pessoas são necessárias? Depende do efeito que você quer enxergar. Diferença pequena pede amostra **enorme**:

$ n por grupo ≈ 16 × p × (1 − p) ÷ d²

```python rodar
p = 0.06
for d in [0.03, 0.01, 0.005, 0.001]:
    print("para enxergar %.1f ponto de diferença: %d pessoas por grupo" % (100 * d, 16 * p * (1 - p) / d ** 2))
```

Se o seu site tem 300 visitas por mês, teste mudanças **grandes**, ou converse com as pessoas em vez de fazer teste A/B.

## Os erros clássicos

```ligar O erro e o que ele causa
olhar todo dia e parar quando der certo = falso positivo quase garantido
testar vinte coisas e publicar a que deu certo = uma em vinte passa por acaso
mostrar A de manhã e B à noite = compara horários, e não versões
medir só os cliques = a pessoa clica mais e compra menos
```

O primeiro é o mais tentador. O resultado oscila, e quem espia sem parar acaba pegando um instante favorável. Decida **antes** quando vai parar.

## Quando não dá para sortear

Não se sorteia quem vai fumar. Usa-se então a observação, com muito mais cuidado: comparar grupos parecidos em tudo mais, ou acompanhar antes e depois em dois lugares.

```classificar Sortear é possível e ético?
Sim: a ordem dos exercícios em uma lista; dois textos de e-mail; duas embalagens
Não: quem recebe um tratamento já provado; quem fica sem internet na escola; expor alguém a um risco conhecido
```

Todo teste com gente traz deveres: não prejudicar, não enganar em algo importante, e respeitar a privacidade.

?? B converteu mais no total. Mas, separando por aparelho, A ganha no celular **e** no computador. Como pode?
== É o **paradoxo de Simpson**: B recebeu muito mais gente do computador, que converte mais.
== O sorteio deveria ter equilibrado os aparelhos. Se não equilibrou, há um defeito na divisão. Investigue antes de decidir.

? O sorteio dos participantes serve para
+ equilibrar os fatores que não se controlam
- agradar as pessoas
- economizar tempo
- aumentar o efeito
= Assim, a diferença pode ser atribuída à mudança testada.
? Parar o teste no primeiro dia em que o resultado é favorável
+ aumenta muito a chance de um falso positivo
- é a prática recomendada
- reduz a amostra sem consequência
- garante o resultado
= O acaso oscila, e quem espia sempre acha um bom momento.
? Quanto menor a diferença que se quer detectar,
+ maior precisa ser a amostra
- menor precisa ser a amostra
- mais curto o teste
- menos importa o sorteio
= O tamanho cresce com o inverso do quadrado da diferença.

# Quando o tempo importa: séries @13
As vendas de sorvete subiram em dezembro. Seu plano funcionou? Dezembro **sempre** sobe. Dados com data têm memória, estação do ano e tendência, e quase tudo que você aprendeu sobre médias precisa de ajuste.

## As quatro partes

```ligar Os componentes de uma série
tendência = a direção no longo prazo
sazonalidade = o desenho que se repete a cada semana ou ano
ciclo = altos e baixos sem data fixa, como na economia
ruído = o que sobra e não se explica
```

A primeira coisa a fazer é **desenhar o gráfico**. A segunda, separar as partes.

## Separar

A média de 7 dias apaga o ritmo da semana e mostra a tendência. O que sobra em cada dia da semana é a sazonalidade:

```python rodar
import random
random.seed(6)
semana = [-8, -5, -3, 0, 6, 14, -4]                     # seg a dom
serie = [100 + 0.4 * d + semana[d % 7] + random.uniform(-2, 2) for d in range(84)]
tend = [sum(serie[d - 3:d + 4]) / 7 for d in range(3, 81)]
print("tendência: começa em %.0f e termina em %.0f" % (tend[0], tend[-1]))
for i, nome in enumerate(["seg", "ter", "qua", "qui", "sex", "sáb", "dom"]):
    dif = [serie[d] - tend[d - 3] for d in range(3, 81) if d % 7 == i]
    m = sum(dif) / len(dif)
    print("%s %+5.1f %s" % (nome, m, ("+" if m > 0 else "-") * int(abs(m) + 0.5)))
```

Recuperamos o ritmo escondido. Agora faz sentido dizer "este sábado foi fraco": comparado com **sábados**, e não com a média geral.

## Prever, começando pelo simples

Toda previsão deve ganhar de uma **ingênua**: "amanhã será igual à semana passada". É surpreendente quantos modelos sofisticados perdem para ela.

```python rodar
import random
random.seed(6)
semana = [-8, -5, -3, 0, 6, 14, -4]
serie = [100 + 0.4 * d + semana[d % 7] + random.uniform(-2, 2) for d in range(84)]
treino, teste = serie[:70], serie[70:]
def erro(prev): return sum(abs(a - b) for a, b in zip(prev, teste)) / len(teste)
print("média de tudo:                %.1f de erro" % erro([sum(treino) / 70] * 14))
print("igual à semana passada:       %.1f" % erro([treino[-7 + i % 7] for i in range(14)]))
sobe = (sum(treino[-28:]) - sum(treino[-56:-28])) / 28 / 28       # quanto cresce por dia
print("semana passada + tendência:   %.1f" % erro([treino[-7 + i % 7] + sobe * 7 * (1 + i // 7) for i in range(14)]))
```

## A regra de ouro

Nunca embaralhe. Em uma série, o teste é sempre o **futuro**: treine até uma data, teste depois dela. Embaralhar deixa o modelo espiar o amanhã, e ele parece genial até o dia de usar.

E quanto mais longe se prevê, mais larga a incerteza. Uma linha única para daqui a dois anos é ficção; mostre uma **faixa**.

## Correlação que engana

Duas séries que sobem parecem ligadas, quaisquer que sejam: o preço do pão e o número de celulares. Compare as **variações** de um período para outro, e não os níveis.

```classificar É mais provável ser o quê?
Sazonalidade: chuveiro elétrico gasta mais em julho; o site da escola lota em janeiro; o laboratório enche às sextas
Tendência: a cada ano, mais pagamentos por celular; o preço do armazenamento cai há décadas; a turma de robótica cresce todo semestre
```

?? O chefe compara as vendas de fevereiro com as de janeiro, vê uma queda de 9% e pede uma reunião. O que você confere antes?
== Fevereiro tem 28 dias: 9,7% menos que janeiro. Por **dia**, as vendas subiram.
== Compare também com fevereiro do ano passado, que tem a mesma estação.

? A sazonalidade é
+ um padrão que se repete em períodos fixos
- a direção no longo prazo
- um erro de medida
- um valor isolado
= Como o movimento maior aos sábados.
? Para testar um modelo de previsão, deve-se
+ treinar com o passado e testar com o que veio depois
- embaralhar as datas
- testar com os mesmos dados do treino
- usar só o último valor
= Embaralhar deixaria o modelo ver o futuro.
? Duas séries que crescem ao longo dos anos têm correlação alta. Isso
+ pode ser só efeito de as duas terem tendência
- prova que uma causa a outra
- é impossível
- mostra erro nos dados
= Compare as variações, e não os níveis.
