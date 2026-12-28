mercado: Quase toda vaga de programação começa com um exercício de lógica. Treine explicar em voz alta o que o seu código faz: é isso que a entrevista avalia.
referencias:
- Cormen, Leiserson, Rivest e Stein. **Algoritmos: teoria e prática**. O livro clássico da área; comece pelos três primeiros capítulos.
- Forbellone e Eberspächer. **Lógica de programação**. Bom para quem está começando do zero.
- [Pense em Python](https://penseallen.github.io/PensePython2e/), de Allen Downey. Livro livre, em português.
- [Tutorial oficial do Python](https://docs.python.org/pt-br/3/tutorial/), em português.

# O que é um algoritmo
> Conceitos, Variáveis
Um **algoritmo** é uma sequência de passos que resolve um problema e termina. A palavra lembra computador, mas a ideia é mais antiga: a conta de dividir que você aprendeu na escola é um algoritmo. Alguém descobriu os passos uma vez, e todo mundo que segue os mesmos passos chega ao mesmo resultado.

Programar é escrever algoritmos numa língua que o computador entende. A língua se aprende em semanas. Descobrir os passos é a parte que exige treino, e é dela que esta matéria trata.

## O que todo algoritmo precisa ter

- **Entrada:** os dados que ele recebe. Pode ser nenhum.
- **Saída:** a resposta que ele entrega. Tem de haver pelo menos uma.
- **Clareza:** cada passo só pode ser entendido de um jeito. "Coloque sal a gosto" serve numa receita, mas não num programa.
- **Fim:** depois de um número limitado de passos, ele para.
- **Passos possíveis:** cada passo pode mesmo ser executado. "Escreva todos os números pares" falha aqui e no item anterior.

## Um exemplo: qual é o maior?

Imagine cinco cartas viradas para baixo, cada uma com um número. Você só pode virar uma por vez e não pode olhar todas juntas. Como descobrir a maior?

Pense no que a sua cabeça faz. Você vira a primeira e a guarda como "maior até agora". Vira a segunda: se for maior que a guardada, ela toma o lugar. Repete até acabarem as cartas. A que sobrou guardada é a resposta.

```passos O maior de cinco números
[ 7 ]  ?    ?    ?    ?
  ^
maior até agora: 7
> Só vimos uma carta. Por enquanto ela é a maior.
---
[ 7 ][ 3 ]  ?    ?    ?
       ^
maior até agora: 7
> 3 é maior que 7? Não. Nada muda.
---
[ 7 ][ 3 ][ 9 ]  ?    ?
            ^
maior até agora: 9
> 9 é maior que 7? Sim. O 9 toma o lugar.
---
[ 7 ][ 3 ][ 9 ][ 2 ]  ?
                 ^
maior até agora: 9
> 2 não é maior que 9.
---
[ 7 ][ 3 ][ 9 ][ 2 ][ 8 ]
                      ^
maior até agora: 9
> 8 não é maior que 9. As cartas acabaram: a resposta é 9.
```

O computador vive nessa situação. Ele não "enxerga" a lista inteira: compara dois valores por vez. Escrever um algoritmo é aceitar essa limitação e achar um caminho dentro dela.

## Três formas de escrever

O mesmo algoritmo pode aparecer em **português comum**, em **pseudocódigo** (um meio-termo, com cara de programa, mas sem regras rígidas) ou numa **linguagem de programação**.

```texto
maior ← primeiro número
para cada número n que falta:
    se n > maior então
        maior ← n
mostre maior
```

Em Python fica quase igual. Rode, depois troque os números.

```python rodar
numeros = [7, 3, 9, 2, 8]
maior = numeros[0]
for n in numeros:
    if n > maior:
        maior = n
print("O maior é", maior)
```

## Teste de mesa

Antes de confiar num algoritmo, execute você mesmo, no papel, anotando o valor de cada variável a cada passo. Isso se chama **teste de mesa**. É devagar de propósito: o erro aparece na linha em que o papel e a sua expectativa discordam.

| n | n > maior? | maior depois |
|---|---|---|
| 7 | não | 7 |
| 3 | não | 7 |
| 9 | sim | 9 |
| 2 | não | 9 |
| 8 | não | 9 |

?? Alguém começou com `maior = 0` em vez de usar o primeiro número. Para a lista acima funciona. Em que lista dá errado?
== Numa lista só com números negativos, como [-5, -2, -9]. Nenhum deles é maior que 0, então o programa responde 0, um número que nem está na lista.
== Por isso o valor inicial deve sair da própria lista. Testar um exemplo que funciona não prova que o algoritmo está certo; procure sempre o caso que quebra.

## Mais de um caminho

Quase todo problema aceita vários algoritmos corretos. Para achar um nome numa lista de chamada em ordem alfabética, você pode ler do começo ao fim ou abrir no meio e descartar metade a cada olhada. Os dois acertam. Com 30 nomes tanto faz; com 30 milhões, o primeiro faz até 30 milhões de comparações e o segundo, umas 25. Escolher entre caminhos corretos é assunto da matéria Análise de algoritmos.

? Qual destas instruções NÃO serve como passo de um algoritmo?
+ Some números até ficar bom
- Se x for maior que 10, some 1 a x
- Repita 5 vezes: mostre a palavra "oi"
- Guarde em m o menor entre a e b
= "Até ficar bom" cada pessoa entende de um jeito. O passo precisa ter um único significado.
? No algoritmo do maior número, com a lista [4, 9, 9, 1], quantas vezes a variável maior muda depois de receber o primeiro valor?
+ Uma vez
- Duas vezes
- Três vezes
- Nenhuma vez
= Muda quando chega o primeiro 9. O segundo 9 não é maior que 9, é igual, então nada acontece.
? Um programa acha o menor valor começando com menor = 0. Para qual lista ele responde errado?
+ [5, 8, 3]
- [-4, 2, 7]
- [0, 6, 1]
- [-1, -9, -3]
= Nenhum valor de [5, 8, 3] é menor que 0, então ele responde 0 em vez de 3. Nas outras, o menor é 0 ou negativo, e o começo com 0 não atrapalha.

# Variáveis, tipos, entrada e saída
> Variáveis
Um programa precisa lembrar de coisas: a nota que a pessoa digitou, quantas vezes já repetiu, o total até agora. Quem lembra é a **variável**: um nome ligado a um valor na memória.

## Atribuição não é igualdade

Em `idade = 20`, o sinal `=` não afirma nada; ele manda. Leia "idade recebe 20". O computador sempre faz a mesma coisa, nesta ordem:

1. Calcula tudo o que está à direita.
2. Guarda o resultado no nome da esquerda, apagando o que havia antes.

Por isso `total = total + 5` faz sentido no programa, embora seja absurdo na matemática. O computador lê o total antigo, soma 5 e guarda o novo no mesmo lugar.

```passos O que acontece com as variáveis
a = 10          a: 10
> A variável a nasce com 10.
---
a = 10          a: 10
b = a           b: 10
> b recebe o valor que a tem agora. É uma cópia do valor, não uma ligação entre as duas.
---
a = 10          a: 25
b = a           b: 10
a = 25
> a muda para 25. b continua com 10.
```

## Trocar dois valores

Um clássico: trocar os conteúdos de a e b. Se você escrever `a = b` e depois `b = a`, o valor original de a some na primeira linha. É como trocar o suco e a água de dois copos: você precisa de um terceiro.

```python rodar
a = "suco"
b = "água"

reserva = a
a = b
b = reserva
print(a, b)

# Python tem um atalho que faz a troca de uma vez
a, b = b, a
print(a, b)
```

## Tipos

Todo valor tem um **tipo**, que diz o que se pode fazer com ele.

| Tipo | Exemplo | Para quê |
|---|---|---|
| inteiro (int) | `42` | contar |
| real (float) | `3.75` | medir |
| texto (str) | `"Ana"` | palavras e frases |
| lógico (bool) | `True` | sim ou não |

O tipo muda o sentido das operações: `2 + 3` dá 5, mas `"2" + "3"` dá "23", porque somar textos é colar um no outro. Misturar os dois, `"2" + 3`, é erro.

## Conversa com a pessoa

`print` mostra na tela. Para ler do teclado, o Python tem `input`, que **sempre devolve texto**, mesmo quando a pessoa digita um número. É preciso converter com `int()` ou `float()`.

```python
idade = int(input("Sua idade: "))
print("Ano que vem você faz", idade + 1)
```

O editor desta página não tem teclado ligado ao programa, então aqui simulamos a entrada com um valor fixo. No seu computador, use `input`.

```python rodar
digitado = "17"
print(digitado * 2)
print(int(digitado) * 2)
print(type(digitado), type(int(digitado)))
```

A primeira linha mostra 1717: multiplicar texto por 2 repete o texto. A segunda faz a conta.

## Números reais não são exatos

O computador guarda números reais em binário, com um número limitado de casas. Valores simples para nós, como 0,1, viram dízimas em binário e são arredondados. Rode e veja.

```python rodar
soma = 0.1 + 0.2
print(soma == 0.3)
print(abs(soma - 0.3) < 0.000001)
```

A comparação direta dá `False`. A regra prática: nunca compare reais com `==`; veja se a diferença entre eles é bem pequena. E dinheiro se guarda em centavos, com inteiros.

## Nomes que ajudam

`x`, `aux2` e `coisa` não dizem nada. `nota_final` e `total_de_alunos` dizem tudo. Um bom nome economiza um comentário. Em Python, o costume é usar minúsculas com sublinhado. Nomes não começam com número, não têm espaço, e `idade` e `Idade` são variáveis diferentes.

?? Depois de `x = 5`, `y = x * 2` e `x = 1`, quanto vale y?
== 10. A conta foi feita quando a linha rodou, com x valendo 5. A variável guarda o resultado, não a fórmula. Mudar x depois não refaz a conta, diferente de uma planilha.

? O que faz a linha contador = contador + 1?
+ Lê o valor atual, soma 1 e guarda de volta
- Compara contador com contador + 1
- Dá erro, porque nada é igual a si mesmo mais 1
- Cria uma segunda variável chamada contador
= O lado direito é calculado primeiro, com o valor antigo. O resultado substitui o que estava guardado.
? A pessoa digita 8 e o programa executa n = input() e depois print(n + n). O que aparece?
+ 88
- 16
- 8 8
- Uma mensagem de erro
= input devolve o texto "8". Somar textos cola um no outro: "88". Para somar números, use int(input()).
? Após a = 3, b = 7, a = b, b = a, quais são os valores?
+ a = 7 e b = 7
- a = 7 e b = 3
- a = 3 e b = 7
- a = 3 e b = 3
= A terceira linha apaga o 3. Quando b recebe a, a já vale 7. Faltou a variável de reserva.

# Operadores e expressões
> Operadores
Uma **expressão** é qualquer combinação de valores, variáveis e operadores que o computador reduz a um único valor. `2 + 3 * 4` é uma expressão, e `idade >= 18` também: a primeira vira 14, a segunda vira verdadeiro ou falso.

## Contas

| Operador | Significado | Exemplo |
|---|---|---|
| `+` `-` `*` | soma, subtração, multiplicação | `7 * 2` dá 14 |
| `/` | divisão com casas decimais | `7 / 2` dá 3.5 |
| `//` | divisão inteira | `7 // 2` dá 3 |
| `%` | resto da divisão | `7 % 2` dá 1 |
| `**` | potência | `2 ** 10` dá 1024 |

Em C e Java não existe `//` com esse sentido: lá, `7 / 2` entre inteiros já dá 3, e as casas decimais somem sem aviso. É uma das fontes de erro mais comuns de quem troca de linguagem.

## O resto da divisão vale ouro

O operador `%` parece um detalhe, mas aparece em todo lugar:

- **Par ou ímpar:** `n % 2 == 0` é verdadeiro para pares.
- **Múltiplos:** `n % 7 == 0` diz se n é múltiplo de 7.
- **Dar a volta:** a hora daqui a 30 horas é `(hora + 30) % 24`.
- **Separar algarismos:** `n % 10` é o último algarismo, e `n // 10` é o número sem ele.

```python rodar
segundos = 7384
horas = segundos // 3600
resto = segundos % 3600
minutos = resto // 60
segundos = resto % 60
print(horas, "h", minutos, "min", segundos, "s")
```

Acompanhe: 7384 dividido por 3600 dá 2 horas e sobram 184 segundos. 184 dividido por 60 dá 3 minutos e sobram 4 segundos.

## Comparações e lógica

Comparar produz um valor lógico: `==` igual, `!=` diferente, `<`, `>`, `<=`, `>=`. Cuidado para não confundir `=`, que guarda, com `==`, que pergunta.

Para juntar perguntas, use `and` (as duas precisam ser verdadeiras), `or` (basta uma) e `not` (inverte).

```python rodar
idade = 16
tem_autorizacao = True

pode_entrar = idade >= 18 or tem_autorizacao
print("Pode entrar?", pode_entrar)

nota = 7.5
print("Entre 5 e 8?", nota >= 5 and nota <= 8)
```

## Curto-circuito

O computador para de avaliar assim que sabe a resposta. Em `A and B`, se A é falso, B nem é calculado. Em `A or B`, se A é verdadeiro, idem. Isso não é só economia: permite escrever uma guarda contra erros.

```python rodar
total = 0
quantidade = 0
if quantidade > 0 and total / quantidade > 7:
    print("média alta")
else:
    print("sem dados ou média baixa")
```

Sem a primeira parte, dividir por zero derrubaria o programa. Inverta a ordem das duas condições, rode e veja a mensagem de erro.

## Quem vem primeiro

A ordem é a da matemática: parênteses, potência, multiplicação e divisão, soma e subtração, comparações, `not`, `and`, `or`. Quando ficar em dúvida, ponha parênteses: eles não custam nada e quem lê agradece.

```passos Como a conta é reduzida
3 + 4 * 2 > 10 and not False
> Começa pela multiplicação.
---
3 + 8 > 10 and not False
> Depois a soma.
---
11 > 10 and not False
> Depois a comparação.
---
True and not False
> Agora o not.
---
True and True
> Por fim o and.
---
True
> A expressão inteira virou um único valor.
```

## Um erro que o computador não avisa

Para saber se a cor é azul ou verde, muita gente escreve `if cor == "azul" or "verde"`. O computador lê isso como duas perguntas: "cor é igual a azul?" ou "verde?". Um texto não vazio conta como verdadeiro, então a condição é **sempre** verdadeira. O certo é repetir a comparação: `cor == "azul" or cor == "verde"`.

?? Como saber, com uma única expressão, se um ano tem quatro algarismos?
== `ano >= 1000 and ano <= 9999`. Em Python também dá para escrever `1000 <= ano <= 9999`, como na matemática. Em C e Java essa forma encadeada não funciona como parece: lá é preciso separar em duas comparações.

? Quanto vale 17 % 5?
+ 2
- 3
- 3,4
- 85
= 5 cabe 3 vezes em 17 (dá 15) e sobram 2. O % devolve a sobra; quem devolve 3 é a divisão inteira.
? Qual expressão devolve o algarismo das dezenas de n = 4837?
+ n // 10 % 10
- n % 10
- n // 100
- n % 100
= n // 10 tira o último algarismo e dá 483. O resto de 483 por 10 é 3, o algarismo das dezenas.
? Com x = 0, o que acontece em: if x != 0 and 10 / x > 1?
+ A condição é falsa, e a divisão nem chega a ser feita
- O programa para com erro de divisão por zero
- A condição é verdadeira
- O resultado depende da linguagem usada
= x != 0 é falso. No and, isso já decide a resposta, então o lado direito não é calculado. É o curto-circuito.

# Decisões
> Decisão
Até aqui os programas faziam sempre a mesma coisa. Com o `if`, o programa olha os dados e escolhe um caminho. É isso que permite ao caixa eletrônico recusar um saque ou ao robô desviar da parede.

## if, else e elif

```python rodar
saldo = 80
saque = 100
if saque <= saldo:
    saldo = saldo - saque
    print("Saque feito. Restam", saldo)
else:
    print("Saldo insuficiente")
```

Em Python, o recuo no começo da linha não é enfeite: ele diz quais linhas pertencem ao `if`. Em C, Java e JavaScript, quem marca isso são as chaves `{ }`.

Quando há mais de dois caminhos, use `elif` ("senão, se"). O computador testa de cima para baixo e entra **só no primeiro** que for verdadeiro.

```python rodar
nota = 8.2
if nota >= 9:
    conceito = "A"
elif nota >= 7:
    conceito = "B"
elif nota >= 5:
    conceito = "C"
else:
    conceito = "D"
print(conceito)
```

Repare que não foi preciso escrever `nota >= 7 and nota < 9`. Se o programa chegou à segunda pergunta, a primeira já falhou, então a nota é menor que 9.

## A ordem importa

Inverta e comece por `nota >= 5`: quem tirou 9,5 também tem mais que 5, entra no primeiro caminho e recebe C. A regra é ir do caso mais exigente para o menos exigente, ou garantir que as condições não se misturem.

## elif ou vários if?

São coisas diferentes. Uma sequência de `if` separados faz **todas** as perguntas; com `elif`, no máximo **um** caminho é seguido.

```python rodar
n = 30
print("separados:")
if n % 2 == 0:
    print("múltiplo de 2")
if n % 3 == 0:
    print("múltiplo de 3")
if n % 5 == 0:
    print("múltiplo de 5")

print("encadeados:")
if n % 2 == 0:
    print("múltiplo de 2")
elif n % 3 == 0:
    print("múltiplo de 3")
```

Use separados quando as situações podem valer juntas, e encadeados quando uma exclui a outra.

## Decisões dentro de decisões

Um `if` pode morar dentro de outro. Funciona, mas três ou quatro níveis de recuo viram um labirinto. Muitas vezes dá para achatar, tratando primeiro os casos que encerram a conversa.

```python rodar
def frete(valor, estado):
    if valor <= 0:
        return "valor inválido"
    if valor >= 200:
        return "frete grátis"
    if estado == "SE":
        return "R$ 12"
    return "R$ 25"

print(frete(250, "SP"))
print(frete(90, "SE"))
print(frete(-3, "SE"))
```

Cada linha descarta uma situação. Quando chegamos à última, só sobrou o caso geral.

## Exemplo resolvido: ano bissexto

A regra: o ano é bissexto se for múltiplo de 4, menos os múltiplos de 100, a não ser que sejam múltiplos de 400. Separe em perguntas:

1. É múltiplo de 400? Então é bissexto, fim.
2. É múltiplo de 100? Então não é, fim.
3. É múltiplo de 4? Então é.
4. Senão, não é.

```python rodar
for ano in [2024, 2023, 1900, 2000]:
    if ano % 400 == 0:
        r = True
    elif ano % 100 == 0:
        r = False
    else:
        r = ano % 4 == 0
    print(ano, r)
```

Os quatro anos foram escolhidos de propósito: cada um passa por um caminho diferente. Testar decisões é isso: garantir que cada caminho foi percorrido pelo menos uma vez.

## Os limites enganam

Metade dos erros em decisões mora na borda. "Maiores de 18" inclui quem tem 18? O programa precisa escolher entre `>` e `>=`. Sempre teste três valores: um antes, o próprio limite e um depois. Para 18 anos: 17, 18 e 19.

?? Um cinema dá meia-entrada para menores de 12, maiores de 60 e estudantes. Escreva a condição.
== `idade < 12 or idade > 60 or estudante`. Basta uma das situações, por isso `or`.
== Note que falta decidir uma coisa que o texto não disse: quem tem exatamente 60 paga meia? Programar obriga a descobrir as perguntas que o enunciado esqueceu.

? Com x = 15, o que mostra: if x > 10: print("A") / elif x > 5: print("B") / else: print("C")?
+ Só A
- A e B
- Só B
- A, B e C
= O programa entra no primeiro caminho verdadeiro e pula os outros, mesmo que a segunda condição também fosse verdadeira.
? Uma promoção vale para compras "a partir de R$ 100". Quais valores testam melhor o limite?
+ 99, 100 e 101
- 10, 50 e 500
- 100, 200 e 300
- 0, 1000 e 10000
= Os erros de > no lugar de >= só aparecem no próprio limite e nos vizinhos dele.
? Três if separados (sem elif) testam n % 2, n % 3 e n % 5 iguais a zero. Com n = 12, quantas mensagens aparecem?
+ Duas
- Uma
- Três
- Nenhuma
= if separados fazem todas as perguntas. 12 é múltiplo de 2 e de 3, mas não de 5.

# Repetição
> Repetição
O computador não se cansa nem se distrai. Um **laço** faz com que ele repita um trecho dez, mil ou um bilhão de vezes. Junto com a decisão, é o que dá força aos programas.

## for: quando se sabe o que percorrer

O `for` pega cada item de uma sequência, um de cada vez. `range(5)` produz 0, 1, 2, 3 e 4: começa no zero e **para antes** do 5.

@rastreio

```python rodar
for i in range(5):
    print("volta", i)

print("de 10 até 30, de 5 em 5:")
for i in range(10, 31, 5):
    print(i)
```

O fim fora da contagem parece estranho, mas tem uma vantagem: `range(5)` dá exatamente 5 voltas, e `range(a, b)` dá b - a voltas.

## while: enquanto a condição valer

Use `while` quando não dá para saber de antemão quantas voltas serão. Quantos anos um dinheiro leva para dobrar rendendo 10% ao ano?

```python rodar
valor = 1000.0
anos = 0
while valor < 2000:
    valor = valor * 1.10
    anos = anos + 1
print("Dobrou em", anos, "anos")
```

Todo `while` precisa de três partes: preparar as variáveis antes, perguntar no começo de cada volta e **mudar alguma coisa** que um dia torne a condição falsa. Esquecer a terceira dá um laço infinito.

## Os quatro padrões

Boa parte dos laços que você vai escrever na vida cabe em um destes moldes:

- **Contador:** começa em 0 e soma 1 quando algo acontece.
- **Acumulador:** começa em 0 (ou em 1, para produto) e soma cada valor.
- **Campeão:** começa com o primeiro item e troca quando aparece um melhor.
- **Bandeira:** começa em `False` e vira `True` se algum item servir.

```python rodar
notas = [6.5, 8.0, 4.5, 9.0, 7.0]
aprovados = 0
soma = 0
melhor = notas[0]
alguem_zerou = False
for n in notas:
    if n >= 6:
        aprovados += 1
    soma += n
    if n > melhor:
        melhor = n
    if n == 0:
        alguem_zerou = True
print("aprovados:", aprovados)
print("média:", soma / len(notas))
print("melhor:", melhor)
print("alguém zerou?", alguem_zerou)
```

## Sair antes e pular

`break` encerra o laço na hora. `continue` pula para a próxima volta. O `break` é útil em buscas: achou, não há por que continuar.

```python rodar
procurado = 23
for n in [8, 15, 23, 42]:
    print("olhando", n)
    if n == procurado:
        print("achei")
        break
```

## Laço dentro de laço

O laço de dentro dá todas as suas voltas para **cada** volta do de fora. Três linhas com quatro colunas são 12 passos.

```python rodar
for linha in range(1, 4):
    texto = ""
    for coluna in range(1, 5):
        texto += str(linha * coluna) + "  "
    print(texto)
```

Guarde essa multiplicação: dois laços aninhados sobre mil itens são um milhão de passos. É por isso que programas ficam lentos.

## O erro de uma volta

Errar por uma volta é tão comum que tem nome em inglês, *off-by-one*. Para uma cerca de 10 metros com uma estaca a cada metro, são 10 espaços, mas **11** estacas. Antes de escrever um laço, pergunte: estou contando estacas ou espaços? Depois confira a primeira e a última volta na mão.

?? O que há de errado em: `i = 1`, `while i != 10:`, `i = i + 2`?
== i vale 1, 3, 5, 7, 9, 11, 13… e nunca é igual a 10. O laço não termina.
== Com `while i < 10` o problema some, porque a condição aceita passar do ponto. Prefira `<` e `<=` a `!=` em laços.

? Quantas vezes o corpo de for i in range(3, 8) é executado?
+ 5
- 6
- 8
- 3
= Os valores são 3, 4, 5, 6 e 7. O fim não entra: 8 - 3 = 5 voltas.
? Para multiplicar todos os números de uma lista com um acumulador, qual deve ser o valor inicial?
+ 1
- 0
- O tamanho da lista
- Tanto faz
= Qualquer coisa vezes 0 é 0, e o resultado nunca sairia disso. O 1 não altera o produto.
? Um laço de 1 a 100 contém outro de 1 a 50, com um print dentro do segundo. Quantas linhas aparecem?
+ 5000
- 150
- 100
- 2500
= O laço de dentro dá 50 voltas para cada uma das 100 voltas do de fora: 100 × 50.

# Listas e textos
Guardar as notas de 40 alunos em 40 variáveis seria impossível de manter. Uma **lista** (em outras linguagens, vetor ou *array*) guarda muitos valores sob um só nome, em posições numeradas.

## Posições começam em zero

```texto
valor     12    7   30   45    8
posição    0    1    2    3    4
do fim    -5   -4   -3   -2   -1
```

Começar do zero faz sentido se você pensar na posição como **distância até o começo**: o primeiro item está a zero passos do começo. A consequência é que uma lista de 5 itens vai até a posição 4, e pedir a posição 5 é erro.

```python rodar
v = [12, 7, 30, 45, 8]
print(v[0], v[4], v[-1])
print("tamanho:", len(v))
v[1] = 99
v.append(100)
print(v)
print(v[1:4])
```

`v[1:4]` é uma **fatia**: da posição 1 até antes da 4. É a mesma regra do `range`.

## Percorrer: pelo item ou pela posição

Se você só precisa dos valores, use `for x in v`. Se precisa saber onde está, para comparar vizinhos ou alterar a lista, percorra as posições.

```python rodar
temperaturas = [22, 24, 23, 27, 31, 30]
for i in range(1, len(temperaturas)):
    diferenca = temperaturas[i] - temperaturas[i - 1]
    print("dia", i, "variou", diferenca)
```

O laço começa em 1 porque o dia 0 não tem anterior. Se começasse em 0, `temperaturas[-1]` pegaria o último dia, sem nenhuma mensagem de erro: o pior tipo de engano, o silencioso.

## Duas listas ou uma?

Esta é a pegadinha que mais derruba iniciantes em Python. `b = a` **não copia** a lista: dá um segundo nome para a mesma.

```python rodar
a = [1, 2, 3]
b = a
c = a[:]
b.append(4)
print("a:", a)
print("b:", b)
print("c:", c)
```

O 4 apareceu em `a` também. Com números isso não acontece, porque números não podem ser alterados por dentro; listas podem. Para copiar de verdade, use `a[:]` ou `list(a)`.

## Textos são parecidos com listas

Um texto é uma sequência de caracteres. Valem as posições, as fatias, o `len` e o `for`. A diferença: um texto não pode ser alterado. Toda operação devolve um texto novo.

```python rodar
frase = "Laboratorio de Robotica"
print(frase[0], len(frase))
print(frase.upper())
print(frase.replace("de", "da"))
vogais = 0
for letra in frase.lower():
    if letra in "aeiou":
        vogais += 1
print("vogais:", vogais)
print(frase)
```

A última linha mostra que a frase original continua igual.

## Exemplo resolvido: palíndromo

Um palíndromo é igual de trás para frente, como "arara". Estratégia: um dedo no começo, outro no fim. Se as letras forem diferentes, acabou. Se forem iguais, os dedos andam para o meio.

```passos Dois dedos
a  r  a  r  a
^           ^
> Primeira e última: a e a. Iguais, andam.
---
a  r  a  r  a
   ^     ^
> r e r. Iguais, andam.
---
a  r  a  r  a
      ^
> Os dedos se encontraram. É palíndromo.
```

```python rodar
def palindromo(t):
    i = 0
    j = len(t) - 1
    while i < j:
        if t[i] != t[j]:
            return False
        i += 1
        j -= 1
    return True

print(palindromo("arara"), palindromo("robo"))
```

A técnica dos **dois ponteiros** serve para muitos outros problemas, e entrevistas gostam dela.

?? Para remover os números pares de uma lista, alguém percorre a lista e apaga cada par encontrado. Por que isso pula itens?
== Ao apagar a posição 2, o item da posição 3 escorrega para a 2. O laço segue para a 3 e nunca olha o que escorregou.
== A saída limpa é montar uma lista nova só com os itens que ficam, em vez de mexer na lista enquanto a percorre.

? Uma lista tem 8 itens. Qual é a posição do último?
+ 7
- 8
- 9
- 1
= As posições vão de 0 a 7. O último está sempre em tamanho - 1.
? Após a = [5, 6], b = a e b[0] = 9, o que mostra print(a)?
+ [9, 6]
- [5, 6]
- [5, 9]
- [9, 5, 6]
= a e b são dois nomes para a mesma lista. A mudança feita por um nome aparece no outro.
? Com t = "programa", o que é t[3:6]?
+ gra
- ogr
- gram
- rog
= As posições 3, 4 e 5 guardam g, r e a. O 6 fica de fora.

# Funções
> Funções
Uma **função** dá nome a um trecho de programa. Você já usou várias: `print`, `len`, `int`. Agora vai criar as suas.

## Por que dividir

- **Escreve uma vez, usa muitas.** Achou um erro? Corrige num lugar só.
- **Lê-se como frase.** `if senha_forte(s):` conta a história; as dez linhas da regra ficam guardadas em outro canto.
- **Testa em pedaços.** Uma função pequena se testa em segundos.
- **Permite trabalhar em equipe.** Uma pessoa escreve a função, outra a usa sem saber como é por dentro.

## Anatomia

```python rodar
def media(notas):
    soma = 0
    for n in notas:
        soma += n
    return soma / len(notas)

turma_a = media([7, 8, 9])
turma_b = media([10, 5])
print("diferença:", turma_a - turma_b)
```

`notas` é o **parâmetro**: um nome que só recebe valor na hora da chamada. `[7, 8, 9]` é o **argumento**, o valor de verdade. `return` entrega o resultado e **encerra a função na hora**: nada depois dele é executado.

## return e print são diferentes

`print` escreve na tela, para uma pessoa ler. `return` entrega o valor para o programa continuar a conta. Uma função que só imprime não pode ser usada dentro de outra. Em Python, função sem `return` devolve `None`.

```python rodar
def dobro_mostra(x):
    print(x * 2)

def dobro(x):
    return x * 2

print("resultado:", dobro(dobro(5)))
print("resultado:", dobro_mostra(5))
```

A segunda linha mostra 10 e depois "resultado: None". Regra que ajuda: a função calcula e devolve; quem chamou decide se mostra.

## Escopo: cada função na sua sala

Variáveis criadas dentro da função são **locais**: nascem na chamada, somem no fim e não se misturam com as de fora, mesmo com nome igual.

```python rodar
x = 1

def mexe():
    x = 50
    print("dentro:", x)

mexe()
print("fora:", x)
```

Isso é proteção. Sem escopo, usar o nome `i` numa função poderia estragar o laço de outra. Evite que funções alterem variáveis globais: receba pelo parâmetro, devolva pelo `return`. Assim, olhando só para a chamada, você sabe tudo o que ela depende e tudo o que ela faz.

## A pilha de chamadas

Quando uma função chama outra, a primeira fica parada esperando. O computador empilha essas esperas.

```passos Quem está esperando quem
[ principal ]
> O programa começa.
---
[ calcula_boletim ]
[ principal ]
> principal chamou calcula_boletim e espera.
---
[ media ]
[ calcula_boletim ]
[ principal ]
> calcula_boletim chamou media. Só a de cima trabalha.
---
[ calcula_boletim ]
[ principal ]
> media devolveu a resposta e saiu da pilha.
---
[ principal ]
> calcula_boletim terminou.
```

A mensagem de erro do Python (o *traceback*) é um retrato dessa pilha: a última linha diz o que houve, e as de cima mostram o caminho até lá.

## Valores padrão

Um parâmetro pode vir preenchido. Quem chama só informa se quiser mudar.

```python rodar
def saudacao(nome, periodo="dia"):
    if periodo == "dia":
        return "Bom dia, " + nome
    return "Boa " + periodo + ", " + nome

print(saudacao("Neiva"))
print(saudacao("Neiva", "noite"))
```

## Como saber se a função está boa

Tente descrevê-la numa frase sem usar "e". "Calcula a média" está ótimo. "Lê as notas, calcula a média e grava no arquivo" são três funções. Outro sinal é o nome: se você não consegue batizá-la, ela faz coisas demais.

?? Uma função recebe uma lista e faz `lista.append(0)`. A lista de quem chamou muda?
== Sim. O parâmetro é um segundo nome para a mesma lista, como em `b = a`. Já se a função fizer `lista = []`, só o nome local passa a apontar para outra lista, e a de fora continua igual.
== Quando a função altera o que recebeu, diga isso no nome ou na documentação. Surpresa aqui custa horas de caça ao erro.

? O que uma função Python devolve se terminar sem encontrar um return?
+ None
- 0
- Um texto vazio
- Um erro
= None representa a ausência de valor. Por isso aparecem mensagens como "NoneType" quando se esquece o return.
? Em def f(a): a = a + 1, chamada com n = 5 e f(n), quanto vale n depois?
+ 5
- 6
- None
- 0
= a é uma variável local que recebeu o valor 5. Mudar a não altera n. Para aproveitar o resultado seria preciso devolver a e escrever n = f(n).
? Qual destas funções segue melhor a ideia de responsabilidade única?
+ calcula_desconto(preco, taxa)
- le_e_soma_e_imprime()
- processa_tudo(dados)
- salva_arquivo_e_envia_email(texto)
= O nome já diz a única coisa que ela faz, o que ela precisa e o que se espera de volta.

# Matrizes e dicionários
Uma lista resolve quando os dados estão em fila. Dois formatos resolvem quase todo o resto: a **matriz**, para dados em grade, e o **dicionário**, para dados que se procuram pelo nome.

## Matriz: uma lista de listas

Um tabuleiro, uma imagem, uma planilha e o mapa de uma arena de robô são grades. Em Python, cada linha é uma lista, e a matriz é a lista das linhas.

```texto
            coluna 0  1  2
linha 0          [ 5, 1, 7 ]
linha 1          [ 2, 8, 3 ]      m[1][2] é 3
```

`m[1][2]` se lê em duas etapas: `m[1]` é a linha 1 inteira, `[2, 8, 3]`; depois `[2]` pega o terceiro item dela. **Primeiro a linha, depois a coluna.**

```python rodar
m = [
    [5, 1, 7],
    [2, 8, 3],
]
for linha in m:
    print(linha, "soma", sum(linha))

for c in range(3):
    total = 0
    for l in range(2):
        total += m[l][c]
    print("coluna", c, "soma", total)
```

Para somar por linha, o laço de fora anda nas linhas; para somar por coluna, o de fora anda nas colunas. Quem fica parado enquanto o outro anda é o laço de fora.

## A armadilha da matriz repetida

`[[0] * 3] * 2` parece criar duas linhas de zeros, mas cria **uma** linha com dois nomes. Mudar uma muda a outra. O jeito certo cria uma linha nova a cada volta.

```python rodar
errada = [[0] * 3] * 2
errada[0][0] = 9
print(errada)

certa = []
for i in range(2):
    certa.append([0] * 3)
certa[0][0] = 9
print(certa)
```

## Dicionário: procurar pela chave

Num dicionário, cada valor tem uma **chave** em vez de posição. É como a agenda do celular: você procura pelo nome, não pelo número da linha.

```python rodar
estoque = {"motor": 4, "sensor": 10}
estoque["roda"] = 8
estoque["motor"] = estoque["motor"] - 1

print(estoque["motor"])
print("bateria" in estoque)
print(estoque.get("bateria", 0))

for peca in sorted(estoque):
    print(peca, estoque[peca])
```

Pedir uma chave que não existe com `estoque["bateria"]` é erro. `get` devolve um valor combinado no lugar. A busca por chave é muito rápida, mesmo com milhões de itens; o segredo é a tabela *hash*, que você vê em Estruturas de dados.

## O molde mais útil: contar

Quantas vezes cada item aparece? Votos, palavras, cores de peças, tudo cai no mesmo molde.

```python rodar
votos = ["ana", "beto", "ana", "caio", "ana", "beto"]
conta = {}
for v in votos:
    conta[v] = conta.get(v, 0) + 1

vencedor = None
for nome in conta:
    if vencedor is None or conta[nome] > conta[vencedor]:
        vencedor = nome
print("vencedor:", vencedor, "com", conta[vencedor])
```

A linha `conta.get(v, 0) + 1` diz: pegue quantos já contei, ou zero se for o primeiro, e some um. Sem o dicionário, seria preciso percorrer a lista inteira para cada nome.

## Combinando os dois

Dados de verdade costumam ser uma lista de dicionários: cada dicionário é uma ficha. É também o formato que a internet usa para trocar dados, o JSON.

```python rodar
equipe = [
    {"nome": "Lia", "funcao": "mecânica", "horas": 12},
    {"nome": "Rui", "funcao": "código", "horas": 20},
    {"nome": "Bia", "funcao": "código", "horas": 15},
]
por_funcao = {}
for p in equipe:
    f = p["funcao"]
    por_funcao[f] = por_funcao.get(f, 0) + p["horas"]
for f in sorted(por_funcao):
    print(f, por_funcao[f])
```

## Qual escolher

| Situação | Use |
|---|---|
| Uma sequência, a ordem importa | lista |
| Uma grade com linhas e colunas | matriz |
| Procurar por nome, código ou placa | dicionário |
| Só saber se algo já apareceu | conjunto (`set`) |

?? Uma imagem de 1920 por 1080 pontos é uma matriz. Quantas voltas dá um laço duplo que visita todos os pontos?
== 1920 × 1080 = 2.073.600 voltas. Num vídeo de 60 quadros por segundo, são mais de 124 milhões por segundo. É por isso que existem placas de vídeo, que processam milhares de pontos ao mesmo tempo.

? Em m = [[1, 2, 3], [4, 5, 6]], quanto vale m[1][0]?
+ 4
- 2
- 1
- 5
= m[1] é a segunda linha, [4, 5, 6]. A posição 0 dela é o 4.
? Que estrutura é a melhor escolha para achar o dono de um carro pela placa, entre 2 milhões de carros?
+ Dicionário com a placa como chave
- Lista de placas percorrida do começo
- Matriz de letras por números
- Um texto com todas as placas
= O dicionário vai direto ao item pela chave. Percorrer uma lista exigiria até 2 milhões de comparações.
? Após m = [[0] * 2] * 3 e m[0][1] = 7, quantos setes a matriz mostra?
+ 3
- 1
- 2
- 6
= As três linhas são a mesma lista. Mudar uma posição aparece em todas as linhas.

# Recursão
> Recursão
Uma função **recursiva** chama a si mesma. Parece truque, mas é um jeito natural de pensar em problemas que contêm versões menores deles mesmos: uma pasta que tem pastas dentro, uma árvore em que cada galho é outra árvore.

## As duas partes obrigatórias

- **Caso base:** a situação tão simples que se responde direto, sem nova chamada.
- **Passo recursivo:** reduz o problema, chama a si mesma e aproveita a resposta.

O fatorial mostra as duas. 5! é 5 × 4 × 3 × 2 × 1. Olhe de novo: isso é 5 × 4!. E 0! vale 1.

$ n! = n × (n − 1)!   com   0! = 1

```python rodar
def fatorial(n):
    if n == 0:
        return 1
    return n * fatorial(n - 1)

print(fatorial(5))
```

## O que acontece por dentro

Cada chamada fica esperando a de dentro responder. Elas se empilham até o caso base e depois se resolvem na volta.

```passos A pilha do fatorial de 3
fatorial(3) = 3 * fatorial(2)
> Para responder, precisa de fatorial(2). Espera.
---
  fatorial(2) = 2 * fatorial(1)
fatorial(3) = 3 * fatorial(2)
> Também precisa esperar.
---
    fatorial(1) = 1 * fatorial(0)
  fatorial(2) = 2 * fatorial(1)
fatorial(3) = 3 * fatorial(2)
> Falta só o caso base.
---
      fatorial(0) = 1
    fatorial(1) = 1 * fatorial(0)
  fatorial(2) = 2 * fatorial(1)
fatorial(3) = 3 * fatorial(2)
> Caso base: responde 1 sem chamar ninguém.
---
    fatorial(1) = 1 * 1 = 1
  fatorial(2) = 2 * fatorial(1)
fatorial(3) = 3 * fatorial(2)
> A volta começa.
---
  fatorial(2) = 2 * 1 = 2
fatorial(3) = 3 * fatorial(2)
> Cada resposta destrava a de baixo.
---
fatorial(3) = 3 * 2 = 6
> Pronto: 6.
```

Sem caso base, as chamadas se empilham até acabar a memória reservada: o famoso *stack overflow*, estouro da pilha.

## Como escrever uma sem se perder

Não tente acompanhar todas as chamadas na cabeça. Confie: **suponha que a função já funciona para o problema menor** e pense só em como usar essa resposta. Para somar uma lista: se eu já soubesse a soma do resto, bastaria juntar o primeiro item.

```python rodar
def soma(lista):
    if len(lista) == 0:
        return 0
    return lista[0] + soma(lista[1:])

print(soma([4, 7, 2]))
```

## Onde ela brilha

Dados aninhados, sem profundidade conhecida, são quase impossíveis com laços simples e naturais com recursão. Aqui, uma pasta é uma lista que pode ter números (tamanhos de arquivos) ou outras pastas.

```python rodar
def tamanho(pasta):
    total = 0
    for item in pasta:
        if isinstance(item, list):
            total += tamanho(item)
        else:
            total += item
    return total

projetos = [10, [5, 5, [100]], 3, [[1]]]
print("total:", tamanho(projetos))
```

## Quando ela atrapalha

A sequência de Fibonacci (0, 1, 1, 2, 3, 5, 8…) soma os dois anteriores. A versão recursiva direta é elegante e terrível: refaz as mesmas contas muitas vezes. Veja quantas chamadas são feitas e compare com a versão que **guarda** o que já calculou.

```python rodar
chamadas = 0
def fib(n):
    global chamadas
    chamadas += 1
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)

print(fib(18), "com", chamadas, "chamadas")

memoria = {}
passos = 0
def fib_rapido(n):
    global passos
    passos += 1
    if n < 2:
        return n
    if n not in memoria:
        memoria[n] = fib_rapido(n - 1) + fib_rapido(n - 2)
    return memoria[n]

print(fib_rapido(18), "com", passos, "chamadas")
```

Guardar respostas prontas se chama **memorização** (em inglês, *memoization*), e é a porta de entrada da programação dinâmica.

## Recursão ou laço?

Tudo que se faz com recursão se faz com laço, e o contrário também. Use laço para sequências simples: gasta menos memória. Use recursão quando o próprio dado é recursivo, como árvores e pastas, ou quando a solução divide o problema em partes, como em algumas ordenações.

?? Para calcular 2 elevado a 1.000, uma recursão que tira 1 do expoente por vez faz mil chamadas. Como fazer com umas dez?
== Dividindo o expoente ao meio: 2¹⁰⁰⁰ é (2⁵⁰⁰)². Calcule 2⁵⁰⁰ uma vez e multiplique por ele mesmo. O expoente cai pela metade a cada chamada, então bastam cerca de log₂ 1000, ou seja, dez níveis. Se o expoente for ímpar, sobra um fator 2 para multiplicar.

? Uma função recursiva foi escrita sem caso base. O que ocorre ao chamá-la?
+ Ela se chama até estourar a pilha
- Ela devolve zero
- Ela roda uma única vez
- A linguagem escolhe um caso base sozinha
= Nada manda parar. Cada chamada ocupa um pedaço da pilha, até acabar o espaço reservado.
? Em f(n): se n <= 1 devolve 1, senão devolve f(n - 2) + n, quanto vale f(6)?
+ 13
- 12
- 21
- 7
= f(6) = f(4) + 6, f(4) = f(2) + 4, f(2) = f(0) + 2 e f(0) = 1. Somando: 1 + 2 + 4 + 6 = 13.
? Por que o Fibonacci recursivo direto é lento?
+ Recalcula os mesmos valores muitas vezes
- Usa multiplicação em vez de soma
- Não tem caso base
- Precisa ordenar os números antes
= fib(5) calcula fib(3) duas vezes, e isso se multiplica a cada nível. Guardar os resultados resolve.

# Buscar e ordenar
> Busca, Ordenação, Invariantes
Procurar um item e colocar itens em ordem são as duas tarefas mais repetidas da computação. Elas também são o melhor lugar para ver que dois algoritmos corretos podem ter velocidades muito diferentes.

## Busca linear

Olhe um por um, do começo ao fim, até achar. Funciona em qualquer lista, em qualquer ordem. Se o item não existe, você só descobre depois de olhar tudo.

## Busca binária

Num dicionário de papel você não lê desde o A. Abre no meio, vê se passou do ponto e joga fora a metade que não interessa. Repete com o que sobrou. Isso só é possível porque as palavras estão **em ordem**.

```passos Procurando 23 numa lista ordenada
 4   8  15  16  23  42  50
[i              m          f]
> A região de busca é a lista toda. O meio é 16.
---
 4   8  15  16  23  42  50
                [i  m   f]
> 23 é maior que 16: a metade esquerda sai. O novo meio é 42.
---
 4   8  15  16  23  42  50
               [imf]
> 23 é menor que 42: a direita sai. Sobrou um item.
---
 4   8  15  16 [23] 42  50
> O meio é 23. Achou, com 3 olhadas em vez de 5.
```

```python rodar
def busca_binaria(v, alvo):
    inicio = 0
    fim = len(v) - 1
    olhadas = 0
    while inicio <= fim:
        meio = (inicio + fim) // 2
        olhadas += 1
        if v[meio] == alvo:
            return meio, olhadas
        if v[meio] < alvo:
            inicio = meio + 1
        else:
            fim = meio - 1
    return -1, olhadas

v = list(range(0, 2000, 2))
print("tamanho:", len(v))
print(busca_binaria(v, 1234))
print(busca_binaria(v, 1235))
```

Mil itens, no máximo dez olhadas. Cada olhada corta o problema ao meio, e 1000 só pode ser cortado ao meio umas dez vezes. Com um bilhão de itens seriam trinta.

## Ordenação por seleção

Como você arruma cartas na mesa? Um jeito: ache a menor de todas e ponha na primeira posição. Ache a menor das que sobraram e ponha na segunda. Continue.

```python rodar
def selecao(v):
    for i in range(len(v)):
        menor = i
        for j in range(i + 1, len(v)):
            if v[j] < v[menor]:
                menor = j
        v[i], v[menor] = v[menor], v[i]
        print(v)

selecao([29, 10, 14, 37, 13])
```

Observe a saída: a parte da esquerda está sempre pronta e cresce uma posição por linha.

## Invariante: por que dá certo

Essa observação tem nome. Um **invariante** é uma frase que continua verdadeira a cada volta do laço. Aqui: "depois da volta i, as primeiras i + 1 posições têm os menores valores, em ordem". Ela vale no começo, cada volta a mantém e, no fim, ela diz que a lista inteira está em ordem. É assim que se prova que um laço está certo, sem depender de testes.

Na busca binária o invariante é "se o alvo existe, ele está entre início e fim". Se você errar um `+ 1`, essa frase deixa de valer, e é aí que mora o erro.

## Vale a pena ordenar?

A seleção compara cada item com quase todos os outros: para 1.000 itens, perto de 500 mil comparações. Os métodos prontos das linguagens, como `sorted`, fazem isso com cerca de 10 mil. No dia a dia, use sempre o pronto. Escrever o seu serve para entender como funciona.

Quanto a buscar: se for uma única busca, a linear basta. Se forem milhares na mesma lista, ordenar uma vez e usar a binária em todas compensa muito.

?? Na busca binária, o que acontece se a lista não estiver ordenada?
== Ela pode dizer que o item não existe mesmo quando existe, porque descarta a metade em que ele estava. E faz isso sem nenhum aviso.
== Conferir se a lista está em ordem exigiria olhar tudo, o que já custa o mesmo que uma busca linear. Por isso a exigência fica escrita na documentação da função.

? Uma lista ordenada tem 60 itens. Quantas olhadas a busca binária faz no pior caso?
+ 6
- 30
- 60
- 10
= A cada olhada sobra metade: 60, 30, 15, 7, 3, 1. São 6 olhadas, porque 2⁶ = 64 já passa de 60.
? Na ordenação por seleção, depois de 3 voltas do laço de fora, o que se pode garantir?
+ As 3 primeiras posições têm os 3 menores valores, em ordem
- As 3 últimas posições têm os 3 maiores valores
- A lista inteira está em ordem
- Só foram feitas 3 comparações
= Esse é o invariante do método: a cada volta, mais uma posição da esquerda fica definitiva.
? Quando a busca linear é a melhor escolha?
+ Quando a lista está fora de ordem e a busca será feita uma vez só
- Quando a lista está em ordem e tem milhões de itens
- Quando serão feitas milhares de buscas na mesma lista
- Nunca
= Ordenar custa bem mais que uma única passada. Para uma busca só, olhar um por um é o caminho mais barato.

# Erros, testes e depuração
Todo programa nasce com erros, inclusive os de quem programa há vinte anos. A diferença está no método para achá-los. Mudar linhas ao acaso até funcionar não é método.

## Três famílias de erro

- **Sintaxe:** a frase está mal escrita, falta um parêntese ou dois-pontos. O programa nem começa, e a mensagem diz a linha.
- **Execução:** o programa começa e quebra no meio, como numa divisão por zero ou numa posição que não existe.
- **Lógica:** roda até o fim e entrega a resposta errada. É o pior, porque ninguém avisa.

## Ler a mensagem de erro

Muita gente se assusta e fecha a mensagem. Ela responde três perguntas: o que houve, em que linha e por qual caminho se chegou lá. Leia **de baixo para cima**.

```texto
Traceback (most recent call last):
  File "boletim.py", line 12, in <module>
    mostrar(turma)
  File "boletim.py", line 8, in mostrar
    print(media(aluno["notas"]))
  File "boletim.py", line 3, in media
    return sum(notas) / len(notas)
ZeroDivisionError: division by zero
```

A última linha diz o que houve: divisão por zero. Acima, onde: linha 3, na função media. Mais acima, quem chamou. Conclusão: algum aluno tem a lista de notas vazia. O erro **apareceu** na linha 3, mas a causa está nos dados.

## O método

1. **Reproduza.** Ache uma entrada que sempre provoca o erro. Sem isso, você não saberá se consertou.
2. **Diminua.** Corte a entrada até o menor caso que ainda falha.
3. **Formule uma hipótese.** "Acho que `i` passa do fim da lista."
4. **Verifique.** Mostre o valor de `i` e veja. Se a hipótese caiu, volte ao passo 3.
5. **Conserte a causa,** não o sintoma.
6. **Guarde o caso como teste,** para o erro não voltar escondido.

Mostrar valores com `print` funciona. Um **depurador** faz melhor: para o programa numa linha, deixa ver todas as variáveis e avança passo a passo. O VS Code traz um pronto.

Um exemplo. Esta função deveria dar a soma de 1 até n. Rode, descubra o erro e conserte antes de continuar lendo.

```python rodar
def soma_ate(n):
    total = 0
    for i in range(1, n):
        total += i
    return total

print("esperado 10, veio", soma_ate(4))
```

O laço para antes de n, então falta a última parcela. `range(1, n + 1)` resolve.

## Testes automáticos

Em vez de conferir na tela toda vez, escreva o que você espera e deixe o computador conferir. `assert` não faz nada quando a condição é verdadeira e para o programa quando é falsa.

```python rodar
def desconto(preco, porcento):
    if porcento < 0 or porcento > 100:
        raise ValueError("porcentagem fora de 0 a 100")
    return preco * (100 - porcento) / 100

assert desconto(200, 10) == 180
assert desconto(200, 0) == 200
assert desconto(200, 100) == 0
print("os três testes passaram")
```

Que casos testar? Um **normal**, os **limites** (0, 1, vazio, o maior permitido) e os **inválidos** (negativo, texto no lugar de número).

## Prever o que pode dar errado

Alguns erros não são seus: a internet cai, a pessoa digita "doze". Para esses, existe `try`: tente isto e, se der errado, faça aquilo.

```python rodar
for texto in ["12", "doze", "7"]:
    try:
        n = int(texto)
        print("número", n)
    except ValueError:
        print("não entendi:", texto)
```

Trate só o erro que você sabe resolver. Um `except` sem nome engole tudo, até os seus enganos, e o programa passa a falhar calado.

## O pato de borracha

Explique o código em voz alta, linha por linha, para alguém ou para um pato de borracha em cima da mesa. No meio da explicação você costuma dizer "e aqui a lista tem pelo menos um item…" e perceber que nem sempre tem. Funciona porque obriga a comparar o que você **acha** que escreveu com o que **está** escrito.

?? Um programa funciona no seu computador e falha no da professora. Cite três causas possíveis.
== Versão diferente da linguagem ou de uma biblioteca; um arquivo que só existe na sua máquina; configurações diferentes, como vírgula ou ponto para decimais.
== Para as duas primeiras, a cura é declarar as dependências do projeto e testar numa máquina limpa. Os contêineres, em Sistemas distribuídos, nasceram desse problema.

? Um programa roda até o fim sem mensagem nenhuma, mas a média sai errada. Que tipo de erro é?
+ De lógica
- De sintaxe
- De execução
- De compilação
= Para o computador está tudo certo: ele fez exatamente o que foi escrito. O que foi escrito é que não é o que se queria.
? Qual é o primeiro passo ao investigar um erro?
+ Achar uma entrada que sempre provoca o erro
- Reescrever a função do zero
- Trocar os nomes das variáveis
- Colocar try em volta de tudo
= Sem reproduzir o erro à vontade, não dá para testar hipóteses nem saber se o conserto funcionou.
? Para testar uma função que devolve o maior item de uma lista, qual conjunto de casos é mais completo?
+ [3, 9, 4], [5], [-2, -7] e lista vazia
- [1, 2, 3], [4, 5, 6] e [7, 8, 9]
- [1000000]
- [2, 2, 2] e [3, 3, 3]
= Cobre o caso normal, o de um só item, os negativos e o vazio. Os outros conjuntos repetem situações parecidas e deixam passar os limites.

# Laços dentro de laços @12
Um relógio tem um laço dentro do outro: os minutos dão 60 voltas para cada volta da hora. Quando você entende o relógio, entende tabelas, desenhos, tabuleiros e imagens.

## O de dentro termina primeiro

Para **cada** volta do laço de fora, o de dentro roda **inteiro**. Com 3 por fora e 4 por dentro, são 12 execuções.

```python rodar
for linha in range(1, 4):
    texto = ""
    for coluna in range(1, 5):
        texto += "%4d" % (linha * coluna)
    print(texto)
```

Antes de rodar um código assim, faça o **teste de mesa**: uma tabela no papel com as variáveis em colunas, preenchida linha a linha, como se você fosse a máquina. Parece lento e é o jeito mais rápido de aprender.

## O de dentro depende do de fora

Quando o limite de dentro usa a variável de fora, nascem triângulos:

```python rodar
altura = 5
for i in range(1, altura + 1):
    print(" " * (altura - i) + "*" * (2 * i - 1))
print()
duplas = 0
times = ["Lab", "Volt", "Eixo", "Giro"]
for i in range(len(times)):
    for j in range(i + 1, len(times)):
        duplas += 1
        print(times[i], "x", times[j])
print(duplas, "partidas")
```

Olhe o `i + 1` do segundo exemplo. Ele garante que ninguém joga contra si mesmo e que cada dupla aparece **uma** vez. É um dos padrões mais usados na programação: "todos os pares".

```ordenar python Conte quantos pares de números somam 10
numeros = [1, 9, 5, 5, 3, 7]
pares = 0
for i in range(len(numeros)):
    for j in range(i + 1, len(numeros)):
        if numeros[i] + numeros[j] == 10:
            pares += 1
print(pares)
```

## Sair no meio

`break` sai só do laço em que está. Para sair dos dois, o jeito mais limpo é pôr tudo em uma **função** e usar `return`:

```python rodar
def procurar(mapa, alvo):
    for l in range(len(mapa)):
        for c in range(len(mapa[l])):
            if mapa[l][c] == alvo:
                return l, c
    return None
mapa = ["#######", "#..R..#", "#....S#", "#######"]
print("robô em", procurar(mapa, "R"))
print("saída em", procurar(mapa, "S"))
print("bomba em", procurar(mapa, "B"))
```

## O custo

Com 10 itens, dois laços fazem 100 passos. Com 10 mil, **100 milhões**. Dois laços aninhados sobre a mesma lista são o primeiro lugar onde procurar lentidão. Às vezes um dicionário substitui o de dentro.

Antes de otimizar, porém, veja o tamanho da entrada: com vinte equipes, tanto faz. Três dentro um do outro costumam ser sinal de que uma parte merece virar função com nome próprio.

?? Um colega escreveu `for i in range(3):` e, dentro, `for i in range(5):`, com a mesma variável. Em Python roda. Qual é o risco?
== O de dentro muda o valor de `i`, e qualquer conta com ele depois do laço interno sai errada.
== Em outras linguagens, isso pode até virar um laço infinito. Use nomes que digam algo: `linha` e `coluna`.

? Um laço de 4 voltas tem dentro dele um de 6 voltas. O bloco interno executa
+ 24 vezes
- 10 vezes
- 6 vezes
- 4 vezes
= 4 × 6: o de dentro roda inteiro a cada volta do de fora.
? No padrão "todos os pares", o laço de dentro começa em i + 1 para
+ não repetir pares nem comparar um item com ele mesmo
- pular o último item
- deixar a lista em ordem
- evitar números negativos
= Cada dupla aparece uma única vez.
? O comando break dentro do laço interno
+ sai apenas do laço interno
- sai de todos os laços
- termina o programa
- volta ao começo do laço externo, na mesma volta
= O externo segue para a próxima volta.

# Textos por dentro @13
O computador não sabe letras. Sabe números. A letra "A" é 65, e "a", 97. Quase tudo que se faz com textos, de senha a tradutor, começa aí.

## Do caractere ao número

A tabela **ASCII**, dos anos 1960, deu um número a 128 símbolos, sem acento. O **Unicode** ampliou para mais de 150 mil, com todos os alfabetos e os emojis. O **UTF-8** é a forma mais comum de guardar isso: de 1 a 4 bytes por símbolo.

```python rodar
for letra in ["A", "a", "0", "é", "ç"]:
    print(letra, "código", ord(letra), "| bytes em UTF-8:", len(letra.encode()))
print("de volta:", chr(76), chr(97), chr(98))
print("ana" < "beto", "Zeca" < "ana", "10" < "9")
```

Leia a última linha com calma. "Zeca" vem **antes** de "ana", porque as maiúsculas têm códigos menores. E "10" vem antes de "9", porque a comparação é letra por letra. É a origem de muita lista fora de ordem.

Quando aparece "Ã©" no lugar de "é", alguém gravou em UTF-8 e leu em outra tabela.

## Percorrer e transformar

Um texto é uma sequência que **não muda**: cada operação cria outro. Escrever `nome.upper()` sozinho em uma linha não faz nada visível, porque o resultado em maiúsculas foi criado e jogado fora. É preciso guardá-lo: `nome = nome.upper()`. Os recursos que mais ajudam:

```ligar O que cada operação faz
partir em palavras = split
juntar com um separador = join
tirar espaços das pontas = strip
trocar um pedaço por outro = replace
```

```python teste Escreva: diga se a frase é um palíndromo, sem contar espaços nem maiúsculas
def palindromo(frase):
    limpo = "".join(c for c in frase.lower() if c != " ")
    return limpo == limpo[::-1]
---
assert palindromo("Ana")
assert palindromo("a base do teto desaba")
assert not palindromo("robo")
```

## A cifra de César

Somar 3 a cada letra foi o segredo de Júlio César. O resto da divisão por 26 faz o Z voltar ao começo:

```python rodar
def cifrar(texto, k):
    saida = ""
    for c in texto:
        if "A" <= c <= "Z":
            saida += chr((ord(c) - 65 + k) % 26 + 65)
        else:
            saida += c
    return saida
segredo = cifrar("O ROBO PARTE AS SEIS", 3)
print(segredo)
for k in range(1, 27):
    if " PARTE " in cifrar(segredo, -k): print("quebrado com k =", k, "->", cifrar(segredo, -k))
```

Bastam 25 tentativas para quebrar. Serve para aprender laços, e não para guardar segredo.

## Montar textos grandes

Somar pedaços com `+=` dentro de um laço enorme cria um texto novo a cada volta. Junte em uma **lista** e use `"".join(lista)` no fim. Com mil pedaços, tanto faz; com um milhão, a diferença se conta em minutos.

?? Um sistema recusa o nome "D'Ávila" porque aceita só letras de A a Z. Que lição fica?
== Nomes de verdade têm apóstrofo, hífen, acento, espaço, uma só palavra ou oito.
== Valide o que é preciso (não estar vazio, ter um tamanho máximo) e deixe a pessoa escrever o próprio nome.

? Por que "10" vem antes de "9" quando se ordena textos?
+ Porque a comparação é feita caractere por caractere
- Porque 10 é maior que 9
- Porque textos são ordenados pelo tamanho
- Porque é um erro da linguagem
= O "1" tem código menor que o "9".
? O operador % 26 na cifra de César serve para
+ voltar ao começo do alfabeto depois do Z
- contar as letras
- tirar os espaços
- deixar o texto em maiúsculas
= É o resto da divisão, que fica sempre entre 0 e 25.
? Se um texto em UTF-8 é lido como outra codificação,
+ os acentos aparecem trocados por símbolos estranhos
- o arquivo é apagado
- o texto fica em inglês
- nada muda
= Os mesmos bytes ganham outro significado.

# Do enunciado ao programa @14
A maioria das pessoas que trava em programação sabe os comandos. O que falta é o **caminho** entre ler o problema e escrever a primeira linha. Esse caminho se aprende.

## Quatro passos

O matemático George Pólya descreveu, em 1945, um método que vale até hoje:

```ordenar texto O método, em ordem
Entender: o que entra, o que sai, com um exemplo feito à mão
Planejar: como eu faria isso no papel?
Executar: escrever um pedaço por vez e testar
Olhar para trás: funciona nos casos estranhos? Dá para simplificar?
```

Quase todo mundo pula o primeiro. Se você não consegue resolver **um** exemplo à mão, ainda não entendeu o problema, e nenhum comando vai ajudar.

## Um exemplo inteiro

> Dada a lista de tempos de volta, diga em qual volta o robô melhorou mais em relação à anterior.

**Entender.** Entrada: [32, 30, 31, 25, 24]. As diferenças são 2, −1, 6, 1. A resposta é a volta **4**. Contamos a partir de 1? Sim, combine isso já. E se nunca melhorar? Devolver `None`.

**Planejar**, em português:

```texto
guardar a maior melhora vista, começando em zero
para cada volta, a partir da segunda:
    melhora = tempo anterior - tempo atual
    se for maior que a maior vista:
        guardar a melhora e o número da volta
devolver o número guardado
```

**Executar:**

```python teste Transforme o plano em código
def maior_melhora(tempos):
    melhor, volta = 0, None
    for i in range(1, len(tempos)):
        melhora = tempos[i - 1] - tempos[i]
        if melhora > melhor:
            melhor, volta = melhora, i + 1
    return volta
---
assert maior_melhora([32, 30, 31, 25, 24]) == 4
assert maior_melhora([20, 21, 22]) is None
assert maior_melhora([30]) is None
assert maior_melhora([]) is None
assert maior_melhora([10, 8, 6]) == 2
```

**Olhar para trás.** Os testes trazem os casos que o enunciado não citou: nunca melhora, uma volta só, nenhuma volta, **empate**. O último mostra uma decisão: ficamos com a primeira. Está certo? Só quem pediu sabe.

## Padrões que se repetem

Problemas novos costumam ser velhos conhecidos disfarçados:

```classificar Que padrão resolve?
Acumular: somar os pontos do time; juntar os nomes em uma frase
Contar com condição: quantos robôs passaram de 1 kg?; quantas vogais há no texto?
Guardar o melhor até agora: o tempo mais rápido; a palavra mais comprida
Filtrar: só as equipes de Aracaju; só as notas acima de 7
```

Ao ler um enunciado, pergunte primeiro: qual destes é?

## Quando travar

Resolva um caso **menor**. Com um item só, qual é a resposta? Com dois? Tire uma exigência e resolva o problema mais fácil. Explique em voz alta para alguém, ou para um pato de borracha: a técnica existe, tem esse nome e funciona.

E escreva **pouco** por vez. Cinco linhas, roda, confere. Quem escreve oitenta antes do primeiro teste ganha oitenta suspeitas.

?? Você pediu a solução a uma IA e ela funcionou. Como saber se aprendeu?
== Feche a tela e refaça sozinho. Depois mude o enunciado: "e se eu quiser as **três** maiores melhoras?".
== Se travar, o código era dela. Peça uma **dica** da próxima vez, e não a resposta.

? O primeiro passo diante de um problema é
+ resolver um exemplo pequeno à mão
- abrir o editor e digitar
- procurar o código pronto
- escolher a linguagem
= Sem entender a entrada e a saída, não há o que programar.
? "Encontrar o tempo mais rápido" segue o padrão
+ guardar o melhor até agora
- acumular
- filtrar
- ordenar duas listas
= Percorre-se uma vez, trocando o guardado quando aparece um melhor.
? Escrever poucas linhas entre um teste e outro ajuda porque
+ um erro novo só pode estar no trecho recém-escrito
- o programa fica menor
- o computador trabalha menos
- dispensa entender o problema
= Diminui muito o lugar onde procurar.
