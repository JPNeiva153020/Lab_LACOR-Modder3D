mercado: Condições de código, filtros de banco e permissões de acesso são lógica pura. Quem domina a negação de uma condição composta erra muito menos.
referencias:
- Kenneth Rosen. **Matemática discreta e suas aplicações**. O livro mais adotado nos cursos do Brasil.
- Judith Gersting. **Fundamentos matemáticos para a ciência da computação**. Explica com calma e muitos exemplos.
- Eric Lehman, Tom Leighton e Albert Meyer. [Mathematics for Computer Science](https://courses.csail.mit.edu/6.042/spring18/mcs.pdf). Livro do MIT, gratuito, em inglês.
- [Clubes de Matemática da OBMEP](http://clubes.obmep.org.br/blog/), com problemas de contagem e lógica.

# Proposições e conectivos
> Lógica
Matemática **discreta** estuda coisas que se contam uma a uma: números inteiros, letras, ligações, verdadeiros e falsos. É o oposto do contínuo, em que tudo desliza. Como o computador só conhece zeros e uns, esta é a matemática dele. E ela começa pela lógica.

## O que é uma proposição

É uma frase que pode ser **verdadeira ou falsa**, sem meio-termo. "Aracaju é a capital de Sergipe": proposição, verdadeira. "7 é par": proposição, falsa. "Que horas são?" e "Feche a porta" não são. "x > 3" também não, até sabermos quem é x.

Representamos proposições por letras: p, q, r.

## Os conectivos

| Símbolo | Lê-se | É verdadeira quando | No código |
|---|---|---|---|
| ¬p | não p | p é falsa | `not p` |
| p ∧ q | p e q | as duas são | `p and q` |
| p ∨ q | p ou q | pelo menos uma é | `p or q` |
| p ⊕ q | ou p ou q | exatamente uma é | `p != q` |
| p → q | se p, então q | nunca há p sem q | `(not p) or q` |
| p ↔ q | p se e só se q | as duas têm o mesmo valor | `p == q` |

O "ou" da lógica inclui os dois casos. "Café ou açúcar?" aceita ambos.

@verdade

## O "se… então" que confunde

"Se chover, a rua molha." Quando essa promessa é **quebrada**? Só num caso: choveu e a rua não molhou. Se não choveu, a frase não prometeu nada, e continua verdadeira, esteja a rua seca ou molhada (alguém pode ter lavado a calçada).

```python rodar
print("p      q      p -> q")
for p in [True, False]:
    for q in [True, False]:
        print(p, q, (not p) or q)
```

Por isso "se 2 + 2 = 5, então eu sou astronauta" é **verdadeira**. A parte da frente é falsa, então a promessa nunca é posta à prova. Estranho, mas coerente.

## Três parentes de p → q

- **Recíproca:** q → p. "Se a rua molhou, choveu." Pode ser falsa.
- **Inversa:** ¬p → ¬q. "Se não choveu, a rua não molhou." Também pode ser falsa.
- **Contrapositiva:** ¬q → ¬p. "Se a rua não molhou, não choveu." **Equivale** à original, sempre.

Confundir uma frase com sua recíproca é o erro de raciocínio mais comum do mundo. "Todo robô campeão tem bateria nova" não diz que bateria nova faz campeões.

## Tabela-verdade

Com n proposições, há 2ⁿ combinações. Listar todas é a forma mais segura de analisar uma fórmula.

```passos (p ∨ q) ∧ ¬p
p  q
V  V
V  F
F  V
F  F
> Quatro combinações para duas proposições.
---
p  q  p∨q
V  V   V
V  F   V
F  V   V
F  F   F
> Uma coluna para cada parte.
---
p  q  p∨q  ¬p
V  V   V    F
V  F   V    F
F  V   V    V
F  F   F    V
> A negação de p.
---
p  q  p∨q  ¬p  resultado
V  V   V    F     F
V  F   V    F     F
F  V   V    V     V
F  F   F    V     F
> Só é verdadeira quando p é falsa e q é verdadeira.
```

Uma fórmula verdadeira em todas as linhas é uma **tautologia** (p ∨ ¬p). Falsa em todas, uma **contradição** (p ∧ ¬p).

?? Quatro cartas na mesa mostram: A, K, 4, 7. Cada uma tem letra de um lado e número do outro. Regra: "se há vogal de um lado, há número par do outro". Quais você **precisa** virar para testar a regra?
== O A (se atrás houver ímpar, a regra cai) e o 7 (se atrás houver vogal, cai também). O 4 não importa: a regra não diz que par exige vogal.
== A maioria das pessoas escolhe A e 4, confundindo a frase com a recíproca. Virar o 7 é aplicar a contrapositiva.

? "Se estudo, passo." Em qual situação esta frase é falsa?
+ Estudei e não passei
- Não estudei e passei
- Não estudei e não passei
- Estudei e passei
= O condicional só é falso quando a primeira parte é verdadeira e a segunda é falsa.
? Qual é a contrapositiva de "se é cachorro, então é mamífero"?
+ Se não é mamífero, não é cachorro
- Se é mamífero, é cachorro
- Se não é cachorro, não é mamífero
- É cachorro e não é mamífero
= Troca-se a ordem e negam-se as duas partes. Ela é equivalente à frase original.
? Quantas linhas tem a tabela-verdade de uma fórmula com 5 proposições?
+ 32
- 10
- 25
- 16
= São 2⁵ combinações de verdadeiro e falso.

# Simplificar e negar
> Lógica
Um `if` com seis condições é um convite ao erro. A lógica oferece regras para simplificar sem mudar o sentido, e um cuidado especial para a operação que mais engana: a negação.

## Equivalência

Duas fórmulas são **equivalentes** quando têm a mesma tabela-verdade. Podem ser trocadas livremente.

| Nome | Regra |
|---|---|
| Dupla negação | ¬(¬p) ≡ p |
| Comutativa | p ∧ q ≡ q ∧ p |
| Distributiva | p ∧ (q ∨ r) ≡ (p ∧ q) ∨ (p ∧ r) |
| Absorção | p ∨ (p ∧ q) ≡ p |
| De Morgan | ¬(p ∧ q) ≡ ¬p ∨ ¬q |
| De Morgan | ¬(p ∨ q) ≡ ¬p ∧ ¬q |
| Condicional | p → q ≡ ¬p ∨ q |

A absorção surpreende: "tenho carteira, ou tenho carteira e carro" diz só "tenho carteira".

## De Morgan: a negação vira a chave

Para negar um "e", negue cada parte **e troque por "ou"**. E vice-versa.

"Tenho mais de 18 anos **e** tenho ingresso." Negação: "tenho 18 ou menos **ou** não tenho ingresso." Muita gente nega só as partes e mantém o "e", dizendo algo bem diferente.

```python rodar
def iguais(f, g, n):
    for i in range(2 ** n):
        v = [(i >> k) & 1 == 1 for k in range(n)]
        if f(*v) != g(*v):
            return "diferentes em " + str(v)
    return "equivalentes"

print(iguais(lambda p, q: not (p and q), lambda p, q: (not p) or (not q), 2))
print(iguais(lambda p, q: not (p and q), lambda p, q: (not p) and (not q), 2))
print(iguais(lambda p, q: p or (p and q), lambda p, q: p, 2))
```

Essa função testa todas as linhas da tabela-verdade. Guarde a ideia: com poucas variáveis, o computador prova equivalências por força bruta.

## Na prática do código

Simplifique `not (idade >= 18 and not suspenso)`:

```passos Aplicando De Morgan
not (idade >= 18 and not suspenso)
> O not está do lado de fora. Vamos levá-lo para dentro.
---
not (idade >= 18)  or  not (not suspenso)
> De Morgan: nega cada parte, e o and vira or.
---
idade < 18  or  not (not suspenso)
> A negação de >= é <, sem o igual.
---
idade < 18 or suspenso
> Dupla negação. A condição agora se lê em voz alta.
```

A negação de `>=` é `<`, e não `<=`. A de `==` é `!=`. Um deslize no limite troca o resultado justamente no caso mais importante.

## Inferir: tirar conclusões válidas

Um argumento é **válido** quando a conclusão é obrigatória se as premissas forem verdadeiras.

- **Modus ponens:** se p → q, e p; logo q.
- **Modus tollens:** se p → q, e ¬q; logo ¬p.
- **Silogismo disjuntivo:** p ∨ q, e ¬p; logo q.
- **Encadeamento:** p → q e q → r; logo p → r.

E as duas imitações falsas:

- **Afirmar o consequente:** p → q, e q; logo p. "Se está com febre, está doente. Está doente, logo tem febre." Errado.
- **Negar o antecedente:** p → q, e ¬p; logo ¬q. Errado também.

Note que **válido** não quer dizer **verdadeiro**. "Todo peixe voa; o tubarão é peixe; logo, o tubarão voa" é um argumento válido com uma premissa falsa. A lógica cuida da forma; a verdade das premissas é problema seu.

## Só com NAND

Curiosidade com consequências: a operação "não (p e q)", chamada NAND, basta sozinha para construir todas as outras. ¬p é p NAND p. Por isso fábricas podem fazer processadores inteiros repetindo um único tipo de porta.

?? Um detetive sabe: "se o mordomo é culpado, a janela estava aberta" e "a janela estava fechada". O que pode concluir? E se soubesse que ela estava aberta?
== Fechada: o mordomo é inocente, por *modus tollens*. Aberta: nada. Muitas outras coisas abrem janelas.
== Concluir a culpa pela janela aberta é afirmar o consequente, a falácia favorita dos maus detetives.

? Qual é a negação de "chove e faz frio"?
+ Não chove ou não faz frio
- Não chove e também não faz frio
- Chove ou faz frio
- Se não chove, faz frio
= De Morgan: negam-se as partes, e o "e" vira "ou". Basta uma delas falhar para a frase original cair.
? Simplifique: not (x > 5 or y == 2)
+ x <= 5 and y != 2
- x < 5 and y != 2
- x <= 5 or y != 2
- x > 5 and y == 2
= O or vira and. A negação de > é <=, com o igual.
? "Se o motor queima, o robô para. O robô parou. Logo, o motor queimou." Este raciocínio é
+ inválido, pois o robô pode ter parado por outro motivo
- válido, por modus ponens
- válido, por modus tollens
- válido, pois a segunda frase confirma toda a consequência
= É a falácia de afirmar o consequente. A bateria também pode ter acabado.

# Para todo e existe
> Lógica
"Todo aluno fez a prova" não cabe em p e q: fala de muitos ao mesmo tempo. A **lógica de predicados** acrescenta dois símbolos que resolvem isso, e que você já usa em código sem saber.

## Predicados e quantificadores

Um **predicado** é uma frase com um espaço: P(x) = "x é par". Não é verdadeira nem falsa até sabermos quem é x. Podemos dar um valor, P(4), ou **quantificar**:

- **∀x P(x)**, "para todo x, P(x)": vale para todos do conjunto.
- **∃x P(x)**, "existe x tal que P(x)": vale para pelo menos um.

```python rodar
notas = [7, 8, 5, 9]
print("todos passaram?", all(n >= 6 for n in notas))
print("alguém passou?", any(n >= 6 for n in notas))
print("na turma vazia, todos?", all(n >= 6 for n in []))
print("na turma vazia, alguém?", any(n >= 6 for n in []))
```

`all` é o ∀, `any` é o ∃. As últimas linhas mostram a **verdade por vacuidade**: numa turma sem alunos, "todos passaram" é verdadeiro, porque ninguém a contradiz. Isso já causou falhas reais: um sistema que libera acesso se "todas as assinaturas forem válidas" aceita um documento **sem nenhuma**.

## Provar e derrubar

- Para **provar** ∀, é preciso um argumento que sirva para qualquer elemento. Mil exemplos não bastam.
- Para **derrubar** ∀, basta **um contraexemplo**.
- Para **provar** ∃, basta mostrar um.

"Todo número primo é ímpar." Contraexemplo: 2. Acabou a conversa.

## Negar quantificadores

É De Morgan em escala grande: a negação atravessa e troca o símbolo.

$ ¬∀x P(x) ≡ ∃x ¬P(x)        ¬∃x P(x) ≡ ∀x ¬P(x)

"Todos os robôs terminaram a pista." Negação: "**algum** robô não terminou". Não é "nenhum terminou"!

```passos Negando "toda equipe tem alguém que sabe programar"
∀ equipe ∃ pessoa: programa(pessoa)
> A frase original.
---
∃ equipe ¬∃ pessoa: programa(pessoa)
> A negação passa pelo "para todo", que vira "existe".
---
∃ equipe ∀ pessoa: ¬programa(pessoa)
> Passa pelo "existe", que vira "para todo".
---
existe uma equipe em que ninguém sabe programar
> Traduzindo de volta.
```

## A ordem importa

Com dois quantificadores diferentes, trocar a ordem muda tudo.

- ∀x ∃y: y é mãe de x. "Todos têm mãe." Verdade.
- ∃y ∀x: y é mãe de x. "Existe alguém que é mãe de todos." Falso.

Na primeira, y pode mudar conforme x. Na segunda, um único y tem de servir para todos. Em código, é a diferença entre qual laço fica por fora.

```python rodar
pessoas = ["Ana", "Beto", "Caio"]
amigos = {("Ana", "Beto"), ("Beto", "Caio"), ("Caio", "Ana")}

a = all(any((x, y) in amigos for y in pessoas) for x in pessoas)
b = any(all((x, y) in amigos for x in pessoas) for y in pessoas)
print("todos têm algum amigo:", a)
print("existe alguém que é amigo de todos:", b)
```

## Traduzir com cuidado

"Todo aluno de Computação gosta de lógica" é ∀x (Computação(x) → GostaDeLógica(x)), com **→**. Usar ∧ diria que todos no universo são da Computação e gostam de lógica.

"Algum aluno de Computação gosta de lógica" é ∃x (Computação(x) ∧ GostaDeLógica(x)), com **∧**. Usar → seria quase inútil: bastaria existir alguém que não é da Computação.

Regra prática: ∀ anda com →, e ∃ anda com ∧.

?? "Nem tudo que reluz é ouro." Escreva com quantificadores.
== ¬∀x (reluz(x) → ouro(x)), que equivale a ∃x (reluz(x) ∧ ¬ouro(x)): existe algo que reluz e não é ouro.
== Veja como a negação de → virou ∧ com a segunda parte negada: a promessa só é quebrada quando há reluzente que não é ouro.

? Qual é a negação de "todos os alunos entregaram o trabalho"?
+ Pelo menos um aluno não entregou
- Nenhum aluno entregou
- Todos os alunos não entregaram o trabalho
- Algum aluno entregou
= Para derrubar um "todos", basta uma exceção.
? Para provar que "todo número da forma n² + n + 41 é primo" é falso, basta
+ um valor de n em que a conta não dá primo
- testar todos os valores de n
- um valor de n em que dá primo
- mostrar que 41 é primo
= Um contraexemplo derruba um "para todo". Ele existe: com n = 40 dá 1681 = 41 × 41.
? all(x > 100 for x in []) em Python vale
+ True, porque não há elemento que contrarie
- False, porque a lista é vazia
- um erro
- None
= É a verdade por vacuidade. Quando isso importa, confira antes se a lista tem itens.

# Demonstrações
> Lógica, Aritmética
Testar é mostrar que algo funcionou nos casos vistos. **Demonstrar** é garantir para todos, inclusive os que ninguém verá. A soma dos ângulos de um triângulo é 180° há dois mil anos, e nunca precisará de atualização.

## Por que exemplos não bastam

A expressão n² + n + 41 dá número primo para n = 0, 1, 2, 3… até 39. Quarenta sucessos seguidos.

```python rodar
def primo(n):
    d = 2
    while d * d <= n:
        if n % d == 0:
            return False
        d += 1
    return n > 1

n = 0
while primo(n * n + n + 41):
    n += 1
print("primeira falha em n =", n, "->", n * n + n + 41, "= 41 x 41")
```

## Prova direta

Comece no que se sabe, chegue ao que se quer.

**Teorema:** a soma de dois ímpares é par.
Sejam a e b ímpares. Então a = 2k + 1 e b = 2m + 1, para algum k e m inteiros. A soma é 2k + 2m + 2 = 2(k + m + 1), que é 2 vezes um inteiro. Logo, é par. ∎

O segredo foi trocar a palavra "ímpar" pela **definição**. Quando não souber por onde começar, escreva as definições.

## Pela contrapositiva

Às vezes a frase virada é mais fácil.

**Teorema:** se n² é par, então n é par.
Tentar direto é difícil: o que fazer com √? Prove a contrapositiva: se n é ímpar, n² é ímpar. n = 2k + 1, então n² = 4k² + 4k + 1 = 2(2k² + 2k) + 1. Ímpar. ∎

## Por absurdo

Suponha o contrário e chegue a um absurdo. Se a suposição leva a uma contradição, ela é falsa.

**Teorema:** √2 não é uma fração.

```passos O absurdo em cinco passos
Suponha √2 = a/b, com a fração já simplificada.
> Supomos o contrário do que queremos.
---
Então 2 = a²/b², ou seja, a² = 2b².
> Eleva ao quadrado e arruma.
---
a² é par, logo a é par: a = 2c.
> Usa o teorema que acabamos de provar.
---
4c² = 2b², então b² = 2c²: b também é par.
> O mesmo argumento agora vale para b.
---
a e b são pares, mas a fração estava simplificada. Absurdo!
> A suposição caiu. √2 não pode ser fração.
```

**Outro clássico, de Euclides:** existem infinitos primos. Suponha que não, e que a lista completa seja p₁, …, pₖ. Multiplique todos e some 1. O resultado não é divisível por nenhum da lista, pois sempre sobra 1. Então tem um fator primo fora dela. Absurdo.

## Por casos

Divida em situações que cobrem tudo. Para provar que n² + n é sempre par: se n é par, as duas parcelas são pares; se é ímpar, as duas são ímpares, e a soma de dois ímpares é par.

O teorema das quatro cores foi provado assim, com quase dois mil casos conferidos por computador.

## Erros frequentes

- **Provar com exemplo:** "funciona para 3, 5 e 7, logo funciona".
- **Raciocínio circular:** usar o que se quer provar no meio da prova.
- **Dividir por zero escondido:** toda "prova" de que 1 = 2 tem um a - b no denominador, com a = b.
- **Confundir com a recíproca.**

Na computação, demonstrar é o que garante algoritmos de criptografia, protocolos e o piloto automático. Existem até programas, como Lean e Coq, que conferem provas linha por linha.

?? Prove ou derrube: "a soma de dois números irracionais é irracional".
== É falsa. Contraexemplo: √2 + (-√2) = 0, que é racional.
== Antes de tentar provar, gaste um minuto procurando um contraexemplo. Se ele existir, você poupou uma tarde.

? Para provar "se n² é ímpar, então n é ímpar" pela contrapositiva, prova-se que
+ se n é par, então n² é par
- se n é ímpar, então n² é ímpar
- se n² é par, então n é par
- n² é ímpar e n é par
= Troca-se a ordem e negam-se as duas partes.
? Numa prova por absurdo, começa-se
+ supondo que a afirmação é falsa
- supondo que a afirmação é verdadeira
- testando muitos exemplos
- desenhando um gráfico
= Se essa suposição leva a uma contradição, a afirmação original tem de ser verdadeira.
? Um programa foi testado com um milhão de entradas e acertou todas. Isso
+ aumenta a confiança, mas não demonstra que está certo
- demonstra que ele está certo para qualquer entrada possível
- não tem nenhum valor
- prova que ele está errado
= Testes mostram a presença de erros, e não a ausência deles.

# Indução
> Indução
Uma fila infinita de dominós. Você sabe duas coisas: o primeiro cai, e cada um que cai derruba o seguinte. Conclusão: todos caem. Isso é **indução**, a forma de provar algo para infinitos casos com dois passos.

## A receita

Para provar P(n) para todo n a partir de um início:

1. **Base:** mostre que vale para o primeiro valor.
2. **Passo:** suponha que vale para um n qualquer (a **hipótese**) e mostre que então vale para n + 1.

## O exemplo clássico

$ 1 + 2 + 3 + … + n = n(n + 1) ÷ 2

```passos A prova
Base: n = 1
1 = 1 × 2 ÷ 2 = 1  ✓
> O primeiro dominó cai.
---
Hipótese: 1 + … + n = n(n + 1) ÷ 2
> Supomos que o dominó n caiu.
---
Queremos: 1 + … + n + (n + 1) = (n + 1)(n + 2) ÷ 2
> É a mesma fórmula, com n + 1 no lugar de n.
---
1 + … + n + (n + 1) = n(n + 1) ÷ 2 + (n + 1)
> Trocamos a soma até n pela hipótese. Aqui está o coração da prova.
---
= (n + 1)(n ÷ 2 + 1) = (n + 1)(n + 2) ÷ 2  ✓
> Põe (n + 1) em evidência. Chegou à fórmula: o dominó n + 1 cai.
```

"Mas você supôs o que queria provar!" Não: supôs para **um** n e provou para o **próximo**. É a ligação entre dominós, não a queda deles.

```python rodar
soma = 0
for n in range(1, 101):
    soma += n
    assert soma == n * (n + 1) // 2
print("conferido até 100; a indução garante o resto")
print(soma)
```

## Outro: torres de Hanói

São três pinos e n discos. Move-se um disco por vez, nunca um maior sobre um menor. Quantos movimentos? Para mover n + 1 discos: mova os n de cima para o pino auxiliar, mova o maior, mova os n de volta sobre ele. T(n + 1) = 2T(n) + 1. Afirmação: T(n) = 2ⁿ - 1.

Base: T(1) = 1 = 2¹ - 1. Passo: T(n + 1) = 2(2ⁿ - 1) + 1 = 2ⁿ⁺¹ - 1. ∎

```python rodar
def hanoi(n, de, para, reserva):
    if n == 0:
        return 0
    antes = hanoi(n - 1, de, reserva, para)
    if n == 3 or total_curto:
        print("disco", n, ":", de, "->", para)
    depois = hanoi(n - 1, reserva, para, de)
    return antes + 1 + depois

total_curto = True
print("movimentos:", hanoi(3, "A", "C", "B"), "= 2^3 - 1")
```

Diz a lenda que monges movem 64 discos. A um por segundo, levariam 585 bilhões de anos.

## Indução e recursão são gêmeas

A base é o caso base. O passo é a chamada recursiva. Para provar que uma função recursiva está certa, prove por indução: "supondo que `f(n - 1)` devolve o certo, `f(n)` também devolve". É por isso que o conselho para escrever recursão é **confiar** na chamada menor.

## Indução forte

Às vezes, supor só o anterior não basta. Na versão forte, supõe-se que vale para **todos** até n.

Exemplo: todo inteiro maior que 1 é primo ou produto de primos. Se n + 1 é primo, pronto. Se não, é a × b, com a e b menores. Pela hipótese, os dois são produtos de primos, e portanto n + 1 também. Não dava para usar só n: a e b podem ser quaisquer.

## Uma prova furada

"Todos os cavalos têm a mesma cor." Base: um cavalo tem a cor dele. Passo: dados n + 1 cavalos, os n primeiros têm a mesma cor, os n últimos também; como os grupos se cruzam, todos têm. Onde está o erro? Pense antes de seguir.

?? E então, onde a prova dos cavalos falha?
== De 1 para 2. Com dois cavalos, os "n primeiros" são só o primeiro, os "n últimos" só o segundo: os grupos **não** se cruzam. O segundo dominó nunca cai, e nenhum outro depois dele.
== Moral: confira o passo no menor caso em que ele será usado.

? Numa prova por indução, o que é a hipótese?
+ Supor que a afirmação vale para um n qualquer
- Supor que vale para todos os números
- Provar o caso n = 1
- A conclusão da prova
= Com ela, mostra-se que o caso n + 1 também vale.
? Uma pessoa prova o passo de indução, mas não consegue provar nenhum caso base. O que ela provou?
+ Nada sobre a afirmação
- Que ela vale para todo n
- Que ela vale para n grande
- Que ela é falsa
= Os dominós derrubariam uns aos outros, mas nenhum caiu.
? Quantos movimentos exige a torre de Hanói com 5 discos?
+ 31
- 25
- 32
- 15
= 2⁵ - 1 = 31.

# Conjuntos
> Conjuntos
Um **conjunto** é uma coleção de coisas distintas, sem ordem e sem repetição. {1, 2, 3} e {3, 1, 2, 2} são o mesmo. Parece simples demais para uma aula, mas toda a matemática moderna, os tipos das linguagens e os bancos de dados se apoiam nele.

## Notação

- x ∈ A: x pertence a A.
- A ⊆ B: todo elemento de A está em B (A é subconjunto).
- ∅: o conjunto vazio. É subconjunto de todos.
- |A|: quantos elementos A tem.
- {x ∈ ℤ | x é par}: "os x inteiros tais que x é par". Em Python, a mesma ideia: `{x for x in range(10) if x % 2 == 0}`.

Cuidado com pertencer e estar contido: 2 ∈ {1, 2}, mas {2} ⊆ {1, 2}. E ∅ não é {∅}: um é a caixa vazia, o outro é uma caixa com uma caixa vazia dentro.

## Operações

```python rodar
robotica = {"Ana", "Bia", "Caio", "Davi"}
xadrez = {"Caio", "Davi", "Eva"}

print("união       ", sorted(robotica | xadrez))
print("interseção  ", sorted(robotica & xadrez))
print("diferença   ", sorted(robotica - xadrez))
print("só em um    ", sorted(robotica ^ xadrez))
print("subconjunto?", {"Ana", "Bia"} <= robotica)
```

```texto
       robótica          xadrez
     +-----------+-----------+
     |  Ana      | Caio |    |
     |  Bia      | Davi | Eva|
     +-----------+-----------+
       diferença   inter-  diferença
                   seção
```

São primas da lógica: ∪ é "ou", ∩ é "e", complemento é "não". As leis de De Morgan valem igual: o complemento da união é a interseção dos complementos.

## Contar uniões

Quantas pessoas no total? 4 + 3 = 7 contaria Caio e Davi duas vezes.

$ |A ∪ B| = |A| + |B| − |A ∩ B|

É o princípio da **inclusão e exclusão**. Com três conjuntos: some os três, tire as três interseções duplas, devolva a tripla, que foi tirada demais.

Exemplo: numa turma de 40, 25 falam inglês, 15 falam espanhol e 8 falam os dois. Quantos não falam nenhum? 25 + 15 - 8 = 32 falam algum; sobram 8.

## Conjunto das partes

P(A) é o conjunto de todos os subconjuntos de A. Se A tem n elementos, P(A) tem **2ⁿ**: cada elemento decide se entra ou não.

```python rodar
def partes(itens):
    saida = []
    for i in range(2 ** len(itens)):
        saida.append([x for k, x in enumerate(itens) if (i >> k) & 1])
    return saida

for p in partes(["a", "b", "c"]):
    print(p)
```

Olhe o truque: os números de 0 a 7, em binário, são exatamente os oito padrões de "entra ou não entra". Um conjunto vira um número. Permissões de arquivo no Linux funcionam assim: leitura vale 4, escrita 2, execução 1, e 6 é leitura com escrita.

## Produto cartesiano

A × B é o conjunto de todos os **pares** (a, b). Tamanho: |A| × |B|. As casas do xadrez são {a…h} × {1…8}. Uma tabela de banco de dados é um subconjunto de um produto cartesiano, e um JOIN sem condição devolve o produto inteiro: dez mil clientes vezes dez mil pedidos, cem milhões de linhas. Todo iniciante derruba um banco assim uma vez.

## Infinitos de tamanhos diferentes

Há tantos números pares quanto inteiros? Sim: ligue cada n a 2n, um para um, sem sobrar ninguém. Conjuntos assim são **enumeráveis**. Mas Georg Cantor provou que os números reais são **mais**: não existe lista, nem infinita, que contenha todos. Isso importa aqui: programas são textos finitos, portanto enumeráveis; funções não são. Logo, **existem funções que nenhum programa calcula**. Você reencontra essa ideia em Teoria da computação.

?? Quantos subconjuntos de {1, 2, …, 10} contêm o número 7?
== 512. O 7 está dentro, sem escolha. Os outros nove decidem livremente: 2⁹.
== É metade dos 1.024, e faz sentido: cada subconjunto sem o 7 forma par com o mesmo subconjunto acrescido do 7.

? Se A = {1, 2, 3, 4} e B = {3, 4, 5}, quanto é A - B?
+ {1, 2}
- {5}
- {3, 4}
- {1, 2, 5}
= Ficam os elementos de A que não estão em B.
? Em uma turma de 30, 18 gostam de Python, 12 de Java e 5 das duas. Quantos não gostam de nenhuma?
+ 5
- 0
- 7
- 25
= 18 + 12 - 5 = 25 gostam de alguma. Sobram 5.
? Quantos elementos tem o conjunto das partes de um conjunto com 6 elementos?
+ 64
- 36
- 12
- 720
= 2⁶ = 64. Cada elemento entra ou não entra.

# Relações e funções
> Relações, Funções
"É amigo de", "é menor que", "mora na mesma cidade que". Uma **relação** liga elementos. Formalmente, é um conjunto de pares: um subconjunto de A × B. Quando cada elemento da esquerda tem exatamente uma ligação, ela se chama **função**.

## Propriedades de uma relação

Sobre um conjunto A, uma relação R pode ser:

- **Reflexiva:** todo x se relaciona consigo. (≤ é; < não é.)
- **Simétrica:** se x R y, então y R x. ("é irmão de" é; "é pai de" não.)
- **Antissimétrica:** x R y e y R x só se x = y. (≤ é.)
- **Transitiva:** se x R y e y R z, então x R z. ("é menor que" é; "é amigo de" não.)

```python rodar
def analisar(A, R):
    print("reflexiva    ", all((x, x) in R for x in A))
    print("simétrica    ", all((y, x) in R for (x, y) in R))
    print("antissimétrica", all(x == y or (y, x) not in R for (x, y) in R))
    print("transitiva   ", all((x, z) in R for (x, y) in R for (w, z) in R if y == w))

A = range(1, 7)
print("x divide y")
analisar(A, {(x, y) for x in A for y in A if y % x == 0})
print("mesmo resto por 3")
analisar(A, {(x, y) for x in A for y in A if x % 3 == y % 3})
```

## Dois casos especiais

**Equivalência:** reflexiva, simétrica e transitiva. É um "igual" generalizado. Ela reparte o conjunto em **classes** sem sobreposição. "Mesmo resto por 3" divide os inteiros em três gavetas. Na programação, quando você escreve o próprio `equals`, precisa garantir as três propriedades, ou conjuntos e dicionários se comportam de forma absurda.

**Ordem parcial:** reflexiva, antissimétrica e transitiva. Alguns pares podem ser incomparáveis: em "x divide y", 4 e 6 não têm relação. Dependências entre tarefas são ordens parciais.

```texto
Divisores de 12:
        12
       /  \
      4    6
      |  / |
      2    3
       \  /
        1
```

## Funções

Uma função f: A → B associa a **cada** elemento de A **exatamente um** de B.

- **Injetora:** elementos diferentes vão para lugares diferentes. Ninguém divide cadeira.
- **Sobrejetora:** todo elemento de B é atingido. Não sobra cadeira.
- **Bijetora:** as duas coisas. Um para cada um. Só ela tem **inversa**.

```passos Três funções
1 --> a
2 --> b
3 --> c
      d
> Injetora: nenhuma letra repetida. Não é sobrejetora, porque sobrou o d.
---
1 --> a
2 --> b
3 --> b
> Sobrejetora em {a, b}, mas não injetora: 2 e 3 foram para b.
---
1 --> c
2 --> a
3 --> b
> Bijetora. Dá para voltar: de c para 1, de a para 2, de b para 3.
```

## Na computação

- **Criptografia** precisa de bijeção: se duas mensagens dessem o mesmo texto cifrado, não haveria como decifrar.
- **Hash** não pode ser injetora: infinitos textos para um número limitado de resultados. Colisões são inevitáveis.
- **Chave primária** num banco é a promessa de que uma função é injetora: dois alunos, duas matrículas.
- **Compactação sem perda** é injetora. Daí se prova que nenhum programa consegue reduzir **todos** os arquivos: não há arquivos menores suficientes para todos.

## Casa dos pombos

Se há mais pombos que casas, alguma casa terá dois. É só dizer que uma função de um conjunto maior para um menor não é injetora. E prova coisas divertidas: em Aracaju, com centenas de milhares de habitantes, há pessoas com exatamente o mesmo número de fios de cabelo, pois ninguém tem mais que uns 200 mil.

?? Numa festa com 6 pessoas, em que cada uma aperta a mão de algumas, há sempre duas com o mesmo número de apertos. Por quê?
== Cada uma tem de 0 a 5 apertos: seis valores para seis pessoas. Mas 0 e 5 não podem ocorrer juntos: se alguém apertou a mão de todos, ninguém ficou com zero.
== Sobram cinco valores possíveis para seis pessoas. Casa dos pombos.

? A relação "é mais alto que" é
+ transitiva, mas não simétrica
- simétrica e transitiva
- reflexiva
- uma equivalência
= Se A é mais alto que B, e B que C, então A é mais alto que C. Mas nunca vale nos dois sentidos.
? Qual função tem inversa?
+ A bijetora
- Qualquer uma
- Só a injetora
- Só a sobrejetora
= É preciso saber voltar de cada elemento (sobrejetora) para um único lugar (injetora).
? Em um grupo de 13 pessoas, o que se pode garantir?
+ Pelo menos duas nasceram no mesmo mês
- Há uma em cada mês
- Duas fazem aniversário no mesmo dia
- Exatamente duas nasceram no mesmo mês
= São 13 pombos para 12 casas. Só se garante que algum mês se repete.

# Contagem
> Contagem
Quantas senhas existem? Quantas chaves de torneio? Contar um por um é inviável; a **análise combinatória** conta sem listar. Você precisa de dois princípios e de duas perguntas.

## Os dois princípios

- **Multiplicação:** se uma escolha tem a opções e a seguinte tem b, juntas têm a × b.
- **Adição:** se as opções são de tipos separados, sem repetição entre eles, somam-se.

Uma placa brasileira no padrão Mercosul, ABC1D23: letra, letra, letra, algarismo, letra, algarismo, algarismo. São 26³ × 10 × 26 × 10² = 456.976.000 placas.

## As duas perguntas

1. **A ordem importa?** Pódio sim; comissão não.
2. **Pode repetir?** Senha sim; sorteio de rifa não.

| | Sem repetir | Podendo repetir |
|---|---|---|
| Ordem importa | n!/(n - k)! | nᵏ |
| Ordem não importa | n!/(k!(n - k)!) | (n + k - 1)!/(k!(n - 1)!) |

A primeira da esquerda é o **arranjo**; com k = n, é a **permutação**, n!. A de baixo é a **combinação**, também escrita C(n, k).

## De onde vem a combinação

```passos Escolher 2 entre 4 pessoas
Com ordem: 4 × 3 = 12
AB AC AD BA BC BD CA CB CD DA DB DC
> Quatro opções para a primeira, três para a segunda.
---
AB e BA são a mesma dupla
> Se a ordem não importa, contamos cada dupla duas vezes.
---
12 ÷ 2! = 6
AB AC AD BC BD CD
> Divide-se pelo número de ordens de cada grupo: k!.
```

Essa é a ideia geral: **conte com ordem e divida pelo que contou a mais**.

```python rodar
def fat(n):
    r = 1
    for i in range(2, n + 1):
        r *= i
    return r

def C(n, k):
    return fat(n) // (fat(k) * fat(n - k))

print("pódio com 8 equipes:", fat(8) // fat(5))
print("comissão de 3 entre 8:", C(8, 3))
print("Mega-Sena:", C(60, 6))
print("senhas de 8 letras minúsculas:", 26 ** 8)
print("anagramas de ROBO:", fat(4) // fat(2))
```

Em ROBO há dois O iguais: trocá-los não cria palavra nova, então divide-se por 2!.

## Triângulo de Pascal

```python rodar
linha = [1]
for n in range(6):
    print("  " * (5 - n) + "   ".join(str(x) for x in linha))
    linha = [1] + [linha[i] + linha[i + 1] for i in range(len(linha) - 1)] + [1]
```

Cada número é a soma dos dois de cima: C(n, k) = C(n - 1, k - 1) + C(n - 1, k). A razão é bonita: ou um certo elemento está no grupo, e faltam k - 1, ou não está, e faltam k. A linha n soma 2ⁿ, o total de subconjuntos, e dá os coeficientes de (a + b)ⁿ.

## Contar o contrário

Quantas senhas de 4 algarismos têm **pelo menos um** repetido? Contar direto dá trabalho, com vários casos. Conte as que **não** têm: 10 × 9 × 8 × 7 = 5.040. Do total de 10.000, sobram 4.960. Quando ler "pelo menos um", pense no complemento.

## Por que isso importa

A força de uma senha é o tamanho do espaço de busca. Seis algarismos: 1 milhão. Doze letras e algarismos: 62¹², mais de 3 mil quintilhões. **Cada caractere a mais multiplica**; trocar um "a" por "@" quase não muda nada. Contagem também é a base da probabilidade e da análise de algoritmos.

?? Uma formiga anda numa grade de 4 colunas por 3 linhas de quadras, só para a direita ou para cima. Quantos caminhos há de um canto ao outro?
== Todo caminho tem 7 passos: 4 para a direita e 3 para cima. Basta escolher **quais** dos 7 são para cima: C(7, 3) = 35.
== Muitos problemas de contagem se resolvem achando outra coisa equivalente e mais fácil de contar.

? Quantas comissões de 2 pessoas podem ser formadas com 10?
+ 45
- 90
- 100
- 20
= C(10, 2) = 10 × 9 ÷ 2. A ordem não importa.
? De quantas formas 5 robôs podem ser colocados em fila?
+ 120
- 25
- 10
- 3125
= 5! = 5 × 4 × 3 × 2 × 1.
? Quantas senhas de 3 algarismos têm pelo menos um 0?
+ 271
- 300
- 100
- 729
= Total: 1000. Sem nenhum zero: 9³ = 729. A diferença é 271.

# Aritmética modular
> Aritmética modular, Aritmética
Agora são 10 horas. Daqui a 5 horas serão 3 da tarde, no relógio de ponteiros. 10 + 5 = 3? Num mundo que dá a volta no 12, sim. A aritmética do relógio protege as suas compras na internet.

## Congruência

Dizemos que a ≡ b (mod n) quando a e b deixam o **mesmo resto** na divisão por n. 15 ≡ 3 (mod 12). Pode-se somar, subtrair e multiplicar normalmente, reduzindo quando quiser.

Qual é o último algarismo de 7¹⁰⁰? Não calcule o número: trabalhe módulo 10.

```python rodar
r = 1
ciclo = []
for i in range(1, 9):
    r = r * 7 % 10
    ciclo.append(r)
print("finais de 7, 7², 7³...:", ciclo)
print("100 resto 4 =", 100 % 4, "-> final", ciclo[3])
print("conferindo:", pow(7, 100, 10))
```

O padrão 7, 9, 3, 1 se repete a cada 4. Como 100 é múltiplo de 4, o final é 1.

## O detalhe dos negativos

Quanto é -1 mod 12? No relógio, uma hora antes da meia-noite é 11. Em Python, `-1 % 12` dá 11. Em C, Java e JavaScript, dá **-1**. Se usar o resto como posição de vetor nessas linguagens, escreva `((x % n) + n) % n`.

## Máximo divisor comum

O algoritmo de Euclides, com 2.300 anos, ainda é o que usamos: mdc(a, b) = mdc(b, a mod b).

```passos mdc(252, 105)
252 = 2 × 105 + 42
> Quem divide 252 e 105 divide também o resto 42.
---
105 = 2 × 42 + 21
> Troca: agora 105 e 42.
---
42 = 2 × 21 + 0
> Resto zero: o mdc é o último divisor, 21.
```

```python rodar
def mdc(a, b):
    while b:
        a, b = b, a % b
    return a

print(mdc(252, 105))
print("engrenagens de 24 e 36 dentes voltam à posição após", 24 * 36 // mdc(24, 36), "dentes")
```

O número de passos é logarítmico: funciona com números de centenas de algarismos.

## Dividir no relógio

Não existe 1/3 entre inteiros. Mas, módulo 7, existe um número que **faz o papel**: 3 × 5 = 15 ≡ 1. Então 5 é o **inverso** de 3. O inverso de a módulo n existe exatamente quando mdc(a, n) = 1.

## O segredo do cadeado do navegador

O **RSA**, de 1977, mistura tudo o que você viu. Com números de brinquedo:

```python rodar
p, q = 61, 53
n = p * q
phi = (p - 1) * (q - 1)
e = 17
d = 1
while d * e % phi != 1:
    d += 1

mensagem = 65
cifrada = pow(mensagem, e, n)
aberta = pow(cifrada, d, n)
print("n =", n, " chave pública e =", e, " chave privada d =", d)
print(mensagem, "->", cifrada, "->", aberta)
```

Qualquer um conhece n e e, e consegue trancar. Para abrir é preciso d, que se calcula com p e q. Descobri-los exige **fatorar** n. Com 3233, é moleza; com 617 algarismos (2.048 bits), ninguém sabe fazer em tempo razoável. Multiplicar é fácil, desfazer é difícil: a segurança mora nessa diferença.

## Outros usos

- **Dígito verificador** do CPF, de boletos e do código de barras: contas em módulo 11 ou 10 que acusam erros de digitação.
- **Tabelas hash:** o balde é hash mod tamanho.
- **Números pseudoaleatórios:** x = (a·x + c) mod m, repetidamente.
- **Filas circulares, dias da semana, revezamentos.**

?? Hoje é segunda-feira. Que dia será daqui a 1.000 dias?
== 1000 = 142 × 7 + 6, então 1000 ≡ 6 (mod 7). Seis dias depois de segunda é domingo.
== Truque: pense em -1. Mais 1.001 dias (143 semanas) seria segunda de novo; um a menos é domingo.

? Quanto é (17 + 25) mod 6?
+ 0
- 2
- 7
- 5
= 42 é múltiplo de 6. Ou reduza antes: 5 + 1 = 6, resto 0.
? Qual é o mdc de 48 e 36?
+ 12
- 6
- 4
- 144
= 48 = 1 × 36 + 12 e 36 = 3 × 12 + 0. O 144 é o mínimo múltiplo comum.
? Em que se apoia a segurança do RSA?
+ Na dificuldade de fatorar um número muito grande
- No segredo do algoritmo
- Na dificuldade de multiplicar dois números grandes
- No uso de números aleatórios
= O método é público. O que ninguém sabe fazer rápido é achar p e q a partir do produto.

# Recorrências e a matemática dos programas
> Indução, Contagem, Lógica
Para encerrar, uma aula que costura a matéria: usar lógica, indução e contagem para provar que um programa funciona e saber quanto ele custa.

## Sequências definidas por si mesmas

Uma **recorrência** define cada termo pelos anteriores. Fibonacci: F(n) = F(n - 1) + F(n - 2). Juros: S(n) = 1,01 × S(n - 1).

Problema: de quantas formas se sobe uma escada de n degraus, com passos de 1 ou 2? O último passo foi de 1 (e antes havia n - 1 degraus) ou de 2 (n - 2). Logo, E(n) = E(n - 1) + E(n - 2). Fibonacci de novo!

```python rodar
def escada(n):
    a, b = 1, 1
    for i in range(n - 1):
        a, b = b, a + b
    return b

for n in range(1, 8):
    print(n, "degraus:", escada(n), "formas")
```

## Resolver: achar a fórmula fechada

Para T(n) = 2T(n - 1) + 1, com T(1) = 1, calcule os primeiros: 1, 3, 7, 15, 31. Parece 2ⁿ - 1. O palpite vem da observação; a **certeza**, da indução. Esse é o ciclo: experimentar, conjecturar, provar.

## Invariantes de laço

Como provar que um laço está certo? Ache uma frase que seja verdadeira **em toda volta**. É indução disfarçada: a base é antes da primeira volta; o passo, uma volta qualquer.

```python rodar
def potencia(base, expoente):
    resultado = 1
    b, e = base, expoente
    while e > 0:
        assert resultado * b ** e == base ** expoente
        if e % 2 == 1:
            resultado *= b
        b *= b
        e //= 2
    return resultado

print(potencia(3, 13), 3 ** 13)
```

O invariante é `resultado × bᵉ = baseᵉˣᵖᵒᵉⁿᵗᵉ`, e o `assert` o confere em cada volta.

```passos 3 elevado a 13
resultado=1   b=3     e=13    1 × 3^13
> Antes de começar, o invariante vale.
---
resultado=3   b=9     e=6     3 × 9^6 = 3^13
> 13 é ímpar: separa um 3. O resto vira quadrado.
---
resultado=3   b=81    e=3     3 × 81^3 = 3^13
> 6 é par: só eleva b ao quadrado e corta e ao meio.
---
resultado=243 b=6561  e=1     243 × 6561 = 3^13
> 3 é ímpar: junta o 81.
---
resultado=1594323     e=0     resultado × 1 = 3^13
> Quando e = 0, o invariante diz que o resultado é a resposta.
```

Quatro voltas em vez de treze multiplicações. É assim que se calcula `pow(m, e, n)` do RSA com expoentes gigantes.

## Terminação

Falta provar que o laço **para**. Ache uma quantidade inteira, nunca negativa, que diminui a cada volta. Aqui, `e`. Um inteiro positivo não pode diminuir para sempre.

Para alguns laços, ninguém sabe. Este é o famoso problema de Collatz: se n é par, divida por 2; se é ímpar, faça 3n + 1. Chega sempre a 1?

```python rodar
def passos(n):
    p = 0
    while n != 1:
        n = n // 2 if n % 2 == 0 else 3 * n + 1
        p += 1
    return p

print("27 leva", passos(27), "passos")
print("o mais teimoso até 1000:", max(range(1, 1001), key=passos))
```

Foi testado até números de vinte algarismos, sempre chegando a 1. Nenhuma prova existe.

## Pré e pós-condições

Um contrato de função em lógica: **se** a pré-condição vale na entrada, **então** a pós-condição vale na saída. Para a busca binária: pré, "o vetor está em ordem"; pós, "devolve a posição do alvo, ou -1 se ele não estiver". Se a pré não valer, a função não deve nada a ninguém. É exatamente o p → q da primeira aula.

## O que levar desta matéria

- Negar condições com De Morgan, sem errar o limite.
- Distinguir uma frase da sua recíproca.
- Procurar contraexemplo antes de acreditar.
- Pensar em base e passo ao escrever recursão.
- Contar as possibilidades antes de tentar todas.
- Reduzir contas gigantes com o resto da divisão.

?? Qual é o invariante de um laço que soma os itens de um vetor v, com i indo de 0 até n?
== "Antes da volta i, soma é igual a v[0] + … + v[i - 1]". Vale no início, com soma 0 e nenhum item. Cada volta soma v[i] e avança i, e a frase continua certa.
== No fim, i = n, e ela diz que a soma tem todos os itens. Provado.

? De quantas formas se sobe uma escada de 5 degraus com passos de 1 ou 2?
+ 8
- 5
- 10
- 32
= A sequência é 1, 2, 3, 5, 8: cada termo soma os dois anteriores.
? O que prova que um laço sempre termina?
+ Uma quantidade inteira não negativa que diminui a cada volta
- Um invariante que continua verdadeiro em todas as suas voltas
- Testar com valores pequenos
- O laço ter um contador
= Um inteiro não pode diminuir para sempre sem ficar negativo.
? O que é um invariante de laço?
+ Uma afirmação verdadeira antes de cada volta
- Uma variável que nunca muda de valor
- O número de voltas do laço
- A condição de parada
= Ao fim do laço, ela, junto com a condição de saída, garante que o resultado está certo.

# Argumentos que seguram o peso @11
"Se chover, o treino é cancelado. O treino foi cancelado. Logo, choveu." Parece certo, e está **errado**. Faltou luz. Saber distinguir um argumento bom de um que só soa bem vale para provas, código e vida.

## Válido não é verdadeiro

Um argumento tem **premissas** e uma **conclusão**. Ele é **válido** se é impossível as premissas serem verdadeiras e a conclusão, falsa. Isso é só sobre a **forma**.

> Todo peixe voa. O tubarão é um peixe. Logo, o tubarão voa.

É válido! A conclusão é falsa porque uma premissa é falsa. Quando a forma é válida **e** as premissas são verdadeiras, o argumento é **correto** (ou sólido).

## As regras de inferência

```ligar Junte o nome à forma
modus ponens = se P então Q; P; logo Q
modus tollens = se P então Q; não Q; logo não P
silogismo hipotético = se P então Q; se Q então R; logo se P então R
silogismo disjuntivo = P ou Q; não P; logo Q
```

Uma demonstração é uma corrente dessas, cada elo com o seu nome.

## Conferir com a máquina

Um argumento com poucas proposições se testa por força bruta: procure uma linha da tabela em que as premissas valem e a conclusão falha.

```python rodar
def imp(a, b): return (not a) or b
def testar(nome, premissas, conclusao):
    for p in [True, False]:
        for q in [True, False]:
            if all(f(p, q) for f in premissas) and not conclusao(p, q):
                print("%s INVÁLIDO: falha com P=%s e Q=%s" % (nome + " " * (30 - len(nome)), p, q))
                return
    print("%s válido" % (nome + " " * (30 - len(nome))))
testar("modus ponens", [lambda p, q: imp(p, q), lambda p, q: p], lambda p, q: q)
testar("modus tollens", [lambda p, q: imp(p, q), lambda p, q: not q], lambda p, q: not p)
testar("afirmar o consequente", [lambda p, q: imp(p, q), lambda p, q: q], lambda p, q: p)
testar("negar o antecedente", [lambda p, q: imp(p, q), lambda p, q: not p], lambda p, q: not q)
```

As duas últimas são as **falácias formais** mais comuns. A do treino cancelado é "afirmar o consequente". O contraexemplo que a máquina mostrou (P falso, Q verdadeiro) é a falta de luz.

## Falácias do dia a dia

Outras não têm defeito na forma, e sim no assunto:

```classificar Que falácia é esta?
Ataque à pessoa: você nem se formou, o que sabe disso?; ele já errou antes, então está errado agora
Falso dilema: ou usamos esta linguagem, ou o projeto fracassa; quem não está comigo está contra mim
Apelo à autoridade: um ator famoso disse que funciona; está em um blog, então é verdade
```

Citar um especialista **da área** com evidência é legítimo. O problema é a fama no lugar da prova.

## Onde isso aparece no código

Um `if` é uma implicação. Se a regra é "menor de idade precisa de autorização", saber que alguém **tem** autorização não diz que é menor. Muitos defeitos são essa falácia, escrita em Java.

```ordenar texto Prove: se o robô está sem bateria, não liga; se não liga, perde; ele não perdeu. Logo, tinha bateria
Premissa: sem bateria implica não ligar
Premissa: não ligar implica perder
Por silogismo hipotético: sem bateria implica perder
Premissa: ele não perdeu
Por modus tollens: não estava sem bateria
```

?? "Se o teste passa, o código está certo. O código está certo. Logo, o teste passa." É válido?
== Não: é afirmar o consequente. O código pode estar certo, e o **teste**, errado.
== E a primeira premissa também é falsa: um teste passar não garante que o código está certo.

? "Se P então Q. Não Q. Logo, não P." é
+ modus tollens, válido
- afirmar o consequente, inválido
- modus ponens, válido
- negar o antecedente, inválido
= Se P valesse, Q também valeria.
? Um argumento válido com uma premissa falsa
+ pode ter conclusão falsa
- tem sempre conclusão verdadeira
- deixa de ser válido
- não existe
= A validade é da forma; a verdade depende das premissas.
? "Se choveu, a rua está molhada. A rua está molhada. Logo, choveu." é
+ uma falácia, pois a rua pode ter sido lavada
- um modus ponens
- um silogismo disjuntivo
- um argumento correto
= Afirma-se o consequente.

# Pombos, casas e contagens que se cruzam @12
Em Aracaju, há pelo menos duas pessoas com **exatamente** o mesmo número de fios de cabelo. Não precisei contar o cabelo de ninguém. Só precisei de pombos.

## O princípio da casa dos pombos

Se há mais pombos que casas, alguma casa tem ao menos dois. Uma cabeça tem menos de 200 mil fios. A cidade tem mais de 600 mil pessoas. Pronto.

A versão com números: com n pombos em k casas, alguma tem pelo menos ⌈n ÷ k⌉. Em 600 mil pessoas e 200 mil casas, alguma tem ao menos **três**.

Parece óbvio, e prova coisas nada óbvias:

- **Todo hash tem colisão.** Há infinitos arquivos e um número finito de resumos.
- **Nenhum compactador diminui tudo.** Os arquivos de n bits são 2ⁿ, e os menores que eles são 2ⁿ − 1. Falta casa.
- **Em 13 pessoas**, duas fazem aniversário no mesmo mês.

```ligar Quem são os pombos e as casas?
5 pontos em um quadrado dividido em 4 = pontos nos quadradinhos
367 pessoas e seus aniversários = pessoas nos dias do ano
arquivos e seus resumos = arquivos nos valores de hash
4 meias tiradas de uma gaveta de 3 cores = meias nas cores
```

O difícil é escolher **o que** são as casas. Achou, acabou.

## Inclusão e exclusão

No laboratório, 18 sabem Python, 14 sabem C, e 9 sabem os dois. Quantos sabem algum? Não são 32: os 9 foram contados duas vezes.

$ |A ∪ B| = |A| + |B| − |A ∩ B| = 18 + 14 − 9 = 23

Com três grupos: some os sozinhos, tire os pares, **devolva** o trio. O sinal vai alternando:

$ |A ∪ B ∪ C| = |A| + |B| + |C| − |A∩B| − |A∩C| − |B∩C| + |A∩B∩C|

```python rodar
n = 1000
def mult(k): return n // k
conta = mult(2) + mult(3) + mult(5) - mult(6) - mult(10) - mult(15) + mult(30)
bruta = sum(1 for x in range(1, n + 1) if x % 2 == 0 or x % 3 == 0 or x % 5 == 0)
print("de 1 a 1000, múltiplos de 2, 3 ou 5:", conta, "| contando um a um:", bruta)
```

Sete divisões no lugar de mil testes. Com um trilhão, continuam sendo sete.

## Ninguém com o próprio presente

No amigo secreto, qual é a chance de **ninguém** tirar a si mesmo? A inclusão-exclusão dá uma soma que se aproxima de 1/e, uns 37%, **quase não importa** quantas pessoas haja:

```python rodar
import random
random.seed(7)
def sem_repetir(n, vezes=4000):
    ok = 0
    for _ in range(vezes):
        p = list(range(n))
        for i in range(n - 1, 0, -1):
            j = random.randint(0, i)
            p[i], p[j] = p[j], p[i]
        ok += all(p[i] != i for i in range(n))
    return ok / vezes
for n in [3, 5, 10, 50]: print("%2d pessoas: %.2f" % (n, sem_repetir(n)))
```

Por isso o sorteio de papelzinho quase sempre precisa ser refeito umas duas ou três vezes.

```classificar Que princípio resolve?
Casa dos pombos: mostrar que duas pessoas da festa têm o mesmo número de amigos ali; provar que há colisão de senhas; garantir um par de meias da mesma cor
Inclusão-exclusão: quantos cursam ao menos uma de duas disciplinas?; quantos números até 100 não são múltiplos de 2 nem de 7?; quantas senhas têm ao menos uma letra e um número?
```

?? Em uma festa com n pessoas, mostre que duas conhecem o mesmo número de presentes.
== As casas são os números de conhecidos: de 0 a n − 1, ou seja, n casas para n pessoas. Falta uma a menos!
== Mas 0 e n − 1 não podem ocorrer **juntos**: se alguém conhece todos, ninguém conhece zero. Sobram n − 1 casas.

? Quantas pessoas garantem que três façam aniversário no mesmo mês?
+ 25
- 13
- 36
- 24
= Com 24, pode haver duas em cada mês; a 25ª completa um trio.
? Em uma turma, 20 fazem natação, 15 fazem judô e 6 fazem os dois. Quantos praticam ao menos um?
+ 29
- 35
- 41
- 9
= 20 + 15 − 6.
? O princípio da casa dos pombos garante que uma função hash de tamanho fixo
+ tem colisões
- é sempre segura
- não tem colisões
- é reversível
= Há mais entradas possíveis do que resultados.

# Equivalência e ordem @13
Às 15h e às 3h, o ponteiro do relógio está no mesmo lugar. Tomar café e escovar os dentes podem ser em qualquer ordem, mas a meia vem antes do sapato. Duas ideias do dia a dia, duas das relações mais úteis da matemática.

## As três propriedades

```ligar A propriedade e o que ela diz
reflexiva = todo elemento se relaciona consigo mesmo
simétrica = se a se liga a b, então b se liga a a
transitiva = se a se liga a b, e b a c, então a se liga a c
antissimétrica = se vale nos dois sentidos, são o mesmo elemento
```

## Equivalência: reflexiva, simétrica, transitiva

É a relação de "ser igual **para o que me interessa**". Ela reparte o conjunto em **classes** que não se misturam e cobrem tudo.

"Ter o mesmo resto na divisão por 3" cria três classes:

```python rodar
def classes(itens, equivalente):
    grupos = []
    for x in itens:
        for g in grupos:
            if equivalente(x, g[0]):
                g.append(x)
                break
        else:
            grupos.append([x])
    return grupos
print("mesmo resto por 3:", classes(range(12), lambda a, b: a % 3 == b % 3))
print("mesmas letras:    ", classes(["roma", "amor", "gato", "toga", "mora", "robo"], lambda a, b: sorted(a) == sorted(b)))
```

Repare: para cada elemento, bastou comparar com **um** representante de cada grupo. É a transitividade que garante isso.

E quando ela falta? "Morar a menos de 1 km" é reflexiva e simétrica, e **não** é transitiva: de vizinho em vizinho se atravessa a cidade. Não dá para repartir em bairros por ela.

## Ordem parcial: reflexiva, antissimétrica, transitiva

"Menor ou igual" entre números é uma ordem **total**: quaisquer dois se comparam. Mas "estar contido em" não é: {1, 2} e {2, 3} não se comparam. É uma ordem **parcial**. Divisibilidade é outra: 2 divide 6, mas 4 e 6 não se dividem.

O **diagrama de Hasse** desenha só o essencial, com o menor embaixo e sem as ligações que se deduzem por transitividade:

```python rodar
nums = [1, 2, 3, 4, 6, 12]
def cobre(a, b):              # b vem logo acima de a, sem ninguém no meio
    return a != b and b % a == 0 and not any(c not in (a, b) and c % a == 0 and b % c == 0 for c in nums)
nivel = {}
for x in nums: nivel[x] = 1 + max([nivel[y] for y in nums if y < x and x % y == 0] or [0])
for n in sorted(set(nivel.values()), reverse=True):
    print("nível", n, ":", [x for x in nums if nivel[x] == n])
print("ligações:", [(a, b) for a in nums for b in nums if cobre(a, b)])
```

O 12 está acima de todos (**máximo**), e o 1, abaixo (**mínimo**). Tire os dois: agora há vários **maximais** e nenhum máximo.

## Na computação

```classificar Equivalência ou ordem?
Equivalência: arquivos com o mesmo conteúdo; estados que aceitam as mesmas palavras; endereços na mesma rede
Ordem parcial: tarefas que dependem de outras; pastas dentro de pastas; o que aconteceu antes, em sistemas distribuídos
```

A ordem parcial das tarefas vira uma lista com a **ordenação topológica**. E duas tarefas que não se comparam podem ser feitas **em paralelo**.

?? Um colega define que duas notas são "equivalentes" se diferem em no máximo 0,5. Dá para usar essa relação para separar a turma em grupos?
== Não. 6,0 ~ 6,5 e 6,5 ~ 7,0, mas 6,0 e 7,0 diferem em 1. Falta a transitividade.
== Use faixas: "ter a mesma parte inteira" é uma equivalência de verdade.

? Uma relação de equivalência é reflexiva, simétrica e
+ transitiva
- antissimétrica
- total
- infinita
= Essas três propriedades garantem a divisão em classes.
? A relação "divide" entre números positivos é
+ uma ordem parcial
- uma relação de equivalência
- uma ordem total
- simétrica
= 4 e 6 não se comparam, por isso não é total.
? As classes de uma relação de equivalência
+ não se sobrepõem e cobrem todo o conjunto
- podem ter elementos em comum
- deixam alguns elementos de fora
- têm sempre o mesmo tamanho
= Elas formam uma partição.
