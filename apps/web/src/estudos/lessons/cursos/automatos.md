mercado: Expressões regulares são autômatos no dia a dia: validar CEP, achar erro em registros, trocar texto em mil arquivos. E máquinas de estados organizam robôs, telas e protocolos.
referencias:
- Michael Sipser. **Introdução à teoria da computação**. O livro mais claro da área, traduzido para o português.
- Hopcroft, Motwani e Ullman. **Introdução à teoria de autômatos, linguagens e computação**.
- Paulo Blauth Menezes. **Linguagens formais e autômatos**. Série de livros da UFRGS, em português.
- [JFLAP](https://www.jflap.org/), programa gratuito para desenhar e simular autômatos.
- [regex101](https://regex101.com/), para testar expressões regulares com explicação de cada pedaço.

# O que é computar?
> Conceitos, Hierarquia
Antes de existirem computadores, matemáticos já perguntavam: o que uma máquina **pode** fazer? A resposta não depende de processador nem de linguagem. Vale para o Arduino, para o supercomputador e para o que ainda vão inventar.

## Símbolos, palavras, linguagens

Para raciocinar com precisão, reduzimos tudo a texto:

- **Alfabeto:** um conjunto finito de símbolos. Por exemplo, {0, 1}.
- **Palavra:** uma sequência finita deles. `0110`. A palavra vazia se escreve ε.
- **Linguagem:** um **conjunto** de palavras. Pode ser infinito.

"Os números pares em binário" é uma linguagem: {0, 10, 100, 110, …}. "Os programas Python sem erro de sintaxe" é outra. "As partidas de xadrez que as brancas venceram", também.

## Todo problema vira uma pergunta de sim ou não

```passos De problema a linguagem
"este número é primo?"
> Entrada: um número. Resposta: sim ou não.
---
escreva o número como texto: "7" -> 111
> Qualquer entrada, foto ou música, já é uma sequência de zeros e uns.
---
linguagem PRIMOS = { 10, 11, 101, 111, 1011, ... }
> O conjunto de todas as palavras com resposta "sim".
---
resolver o problema = decidir se uma palavra PERTENCE à linguagem
> E agora dá para perguntar: que tipo de máquina consegue decidir isso?
```

## Operações

Linguagens são conjuntos, então valem união, interseção e complemento. E há duas próprias:

- **Concatenação:** uma palavra de A seguida de uma de B.
- **Estrela de Kleene:** zero ou mais palavras de A, coladas. De {ab} saem ε, ab, abab, ababab…

```python rodar
def concatena(a, b): return {x + y for x in a for y in b}
def estrela(a, limite):
    tudo, novas = {""}, {""}
    while novas:
        novas = {p for p in concatena(novas, a) if len(p) <= limite} - tudo
        tudo |= novas
    return tudo
def mostrar(l): return " ".join(p or "ε" for p in sorted(l, key=lambda p: (len(p), p)))

print("A.B =", mostrar(concatena({"liga", "desliga"}, {"_motor", "_luz"})))
print("{ab}* até 6 =", mostrar(estrela({"ab"}, 6)))
print("{0,11}* até 4 =", mostrar(estrela({"0", "11"}, 4)))
```

## Uma escada de máquinas

A matéria inteira cabe numa escada. A cada degrau, a máquina ganha **memória** e resolve mais:

| Máquina | Memória | Reconhece |
|---|---|---|
| autômato finito | só o estado atual | padrões simples, como um CEP |
| autômato de pilha | uma pilha sem limite | parênteses, estrutura de programas |
| máquina de Turing | uma fita sem limite | tudo o que é computável |

E acima do último degrau há problemas que **nenhuma** máquina resolve. Provar isso é uma das maiores conquistas do século 20, e você vai acompanhar a demonstração.

## Para que serve, na prática?

- Escolher a ferramenta certa. Tentar ler HTML com expressão regular dá errado, e você saberá **por quê**.
- Projetar robôs e telas como máquinas de estados.
- Reconhecer um problema impossível antes de perder um mês nele.
- Entender como funcionam compiladores, o assunto da matéria seguinte.

?? Seja L o conjunto das palavras sobre {a, b} com número par de letras. A palavra vazia pertence a L? E L* é diferente de L?
== Sim: zero é par. E juntar palavras de tamanho par dá sempre tamanho par, logo L* = L.
== Uma linguagem que não muda com a estrela já é "fechada" para a colagem.

? Em teoria da computação, uma linguagem é
+ um conjunto de palavras
- um programa de computador
- um idioma falado
- uma única palavra longa
= Pode ser finito ou infinito, e as palavras são sequências finitas de símbolos.
? O que contém {ab}*?
+ ε, ab, abab, ababab e assim por diante
- somente ab
- todas as palavras com a e b
- a, b, aa, bb
= São as repetições de "ab", inclusive nenhuma.
? O que muda ao subir de um tipo de máquina para o seguinte?
+ A memória disponível
- A velocidade do processador
- A cor dos estados
- O alfabeto usado
= Estado, pilha, fita: é a memória que define o que se consegue reconhecer.

# Autômatos finitos
> Autômatos
Uma catraca de ônibus tem dois estados: travada e livre. Cartão a destrava, e o empurrão a trava de novo. Ela não lembra quantas pessoas passaram, nem precisa. Isso é um **autômato finito**, a máquina mais simples e uma das mais úteis.

## As cinco partes

1. um conjunto finito de **estados**;
2. um **alfabeto**;
3. uma função de **transição**: estado + símbolo → estado;
4. um estado **inicial**;
5. os estados **finais**, ou de aceitação.

Lê a palavra uma vez, da esquerda para a direita. Terminou num estado final? Aceita. No desenho, o final tem um círculo duplo.

@automato

## Seguindo um

Este reconhece números binários múltiplos de 3. O truque: o estado guarda o **resto** da divisão até ali. Ler mais um dígito é dobrar e somar:

$ novo resto = (2 × resto + dígito) mod 3

```passos 110 (que é 6) é múltiplo de 3?
estado r0 (resto 0)   falta ler: 1 1 0
> Começamos com o número 0.
---
lê 1: (2×0 + 1) mod 3 = 1   -> r1   falta: 1 0
> Até aqui, o número é 1.
---
lê 1: (2×1 + 1) mod 3 = 0   -> r0   falta: 0
> O número é 3. Resto zero.
---
lê 0: (2×0 + 0) mod 3 = 0   -> r0   acabou
> O número é 6. Estado final: ACEITA. E a máquina nunca soube que era 6, só o resto.
```

## Em código

Um autômato é uma tabela. O programa que o executa tem quatro linhas e serve para todos:

```python rodar
def aceita(tabela, inicio, finais, palavra):
    estado = inicio
    for s in palavra:
        estado = tabela[estado][s]
    return estado in finais

mult3 = {0: {"0": 0, "1": 1}, 1: {"0": 2, "1": 0}, 2: {"0": 1, "1": 2}}
print([n for n in range(20) if aceita(mult3, 0, {0}, bin(n)[2:])])

termina_ab = {"x": {"a": "A", "b": "x"}, "A": {"a": "A", "b": "AB"}, "AB": {"a": "A", "b": "x"}}
for p in ["ab", "aab", "aba", "bbab"]:
    print(p, aceita(termina_ab, "x", {"AB"}, p))
```

Rápido e previsível: um passo por símbolo, e memória **constante**, mesmo que a entrada tenha um terabyte.

## Como projetar um

A pergunta-chave é: **o que preciso lembrar?** Cada resposta diferente é um estado.

- "Número par de letras a": lembrar se até agora foi par ou ímpar. Dois estados.
- "Contém `aba`": lembrar quanto do padrão já casou: nada, `a`, `ab`, `aba`. Quatro.
- "Não contém `bb`": faça o que **contém** e troque finais por não finais. O complemento sai de graça.

E para "par de a **e** contém aba"? Rode os dois ao mesmo tempo: o estado é um **par** (um de cada). São 2 × 4 = 8 estados. É a construção do produto, e prova que a interseção de linguagens regulares é regular.

## Mínimo

Dois estados são equivalentes se, dali em diante, aceitam exatamente as mesmas continuações. Juntando os equivalentes, chega-se ao autômato **mínimo**, que é único. Isso permite saber se dois autômatos fazem o mesmo: minimize e compare.

## Onde estão

Portões, elevadores, semáforos, máquinas de refrigerante, a conexão TCP, o robô de sumô (procurar, atacar, recuar), as telas de um jogo. Neste laboratório, muitos robôs prontos são máquinas de estados.

?? Projete um autômato que aceite senhas de {0, 1} em que **não** haja três uns seguidos. Quantos estados são precisos?
== Lembre quantos uns seguidos acabaram de passar: 0, 1, 2 ou "já houve três". São quatro estados.
== O quarto é uma armadilha: quem entra não sai mais. Todos são finais, menos ele.

? Um autômato finito aceita uma palavra quando
+ termina de lê-la em um estado final
- passa por algum estado final
- lê todos os símbolos que há no alfabeto
- volta ao estado inicial
= Só importa o estado no fim da leitura.
? Que memória tem um autômato finito?
+ Apenas o estado em que está
- Uma pilha sem limite
- Uma fita infinita
- Todos os símbolos que já leu
= Por isso ele não consegue contar sem limite.
? Para reconhecer palavras com número par de "a", bastam
+ 2 estados
- 1 estado
- 10 estados
- infinitos estados
= Um para "par até agora" e outro para "ímpar até agora".

# Não determinismo
> Autômatos
Num labirinto, em cada bifurcação, imagine que você se **divide** em dois e segue pelos dois lados. Se qualquer cópia achar a saída, vocês venceram. Parece trapaça. É o **não determinismo**, e simplifica muito o projeto.

## O que muda

No autômato não determinístico (AFN), de um estado e um símbolo podem sair **zero, uma ou várias** setas. E pode haver setas ε, que se percorrem sem ler nada. A palavra é aceita se **algum** caminho termina em estado final.

Exemplo: "o terceiro símbolo a partir do fim é 1". O determinístico precisa lembrar os três últimos: 8 estados. O não determinístico **adivinha**: "acho que este 1 é o terceiro do fim", e confere. São 4 estados.

```python rodar
def aceita_afn(tabela, inicio, finais, palavra, ver=False):
    atuais = {inicio}
    for s in palavra:
        atuais = {d for e in atuais for d in tabela.get((e, s), ())}
        if ver: print("  leu", s, "-> pode estar em", sorted(atuais))
    return bool(atuais & finais)

terceiro = {("q0", "0"): {"q0"}, ("q0", "1"): {"q0", "q1"}, ("q1", "0"): {"q2"}, ("q1", "1"): {"q2"},
            ("q2", "0"): {"q3"}, ("q2", "1"): {"q3"}}
print(aceita_afn(terceiro, "q0", {"q3"}, "0100", ver=True))
print(aceita_afn(terceiro, "q0", {"q3"}, "0010"))
```

O programa não adivinha: ele guarda **o conjunto** de lugares possíveis. E aí está o segredo.

## São mais poderosos?

Não! Todo AFN tem um AFD equivalente. Basta que cada estado novo seja um **conjunto** de estados antigos:

```passos Construção dos subconjuntos, para "termina em 01"
AFN: q0 (volta com 0 e 1), q0 -0-> q1, q1 -1-> q2 (final)
> Três estados, e com dúvida ao ler 0 em q0.
---
A = {q0}      com 0 -> {q0, q1}     com 1 -> {q0}
> O começo. Apareceu um conjunto novo.
---
B = {q0, q1}  com 0 -> {q0, q1}     com 1 -> {q0, q2}
> Junte os destinos de cada membro.
---
C = {q0, q2}  com 0 -> {q0, q1}     com 1 -> {q0}
> Contém q2, logo é FINAL.
---
nenhum conjunto novo: A, B, C. Três estados, sem nenhuma dúvida
> Pronto. Determinístico, e aceita exatamente as mesmas palavras.
```

No pior caso, n estados viram 2ⁿ. É raro, e existe: o nosso "terceiro a partir do fim" precisa mesmo de 8.

```python rodar
def determinizar(tabela, inicio, finais, alfabeto):
    comeco = frozenset([inicio])
    novos, fila, estados = {}, [comeco], {comeco}
    while fila:
        c = fila.pop(0)
        for s in alfabeto:
            d = frozenset(x for e in c for x in tabela.get((e, s), ()))
            novos[(c, s)] = d
            if d not in estados:
                estados.add(d); fila.append(d)
    return estados

def enesimo(n):
    t = {("q0", "0"): {"q0"}, ("q0", "1"): {"q0", "q1"}}
    for i in range(1, n):
        for s in "01": t[("q%d" % i, s)] = {"q%d" % (i + 1)}
    return t
for n in range(1, 7):
    print("%dº a partir do fim: AFN com %d estados, AFD com %d" % (n, n + 1, len(determinizar(enesimo(n), "q0", set(), "01"))))
```

## Para que serve, então?

- **Projetar fica fácil:** "contém `erro` em algum lugar" se escreve como "enrole, adivinhe o começo, confira".
- **União** é trivial: um novo início com setas ε para os dois.
- É a ponte entre as expressões regulares e as máquinas, como você verá na próxima aula.
- E antecipa a pergunta de um milhão de dólares, **P = NP?**: aqui, adivinhar não dá mais poder. E com máquinas mais fortes?

?? Um colega diz que o não determinismo é "sorteio". Está certo?
== Não. No sorteio, a máquina segue **um** caminho ao acaso e pode errar. No não determinismo, considera-se que **todos** são seguidos, e basta um dar certo.
== É um modelo para pensar, e não um tipo de computador à venda.

? Um AFN aceita uma palavra se
+ pelo menos um caminho termina em estado final
- todos os caminhos terminam em algum estado final
- não houver mais de um caminho
- o caminho sorteado der certo
= Basta existir uma sequência de escolhas que leve à aceitação.
? Comparado ao determinístico, o autômato finito não determinístico
+ reconhece exatamente as mesmas linguagens
- reconhece mais linguagens
- reconhece menos linguagens
- só funciona com duas letras
= A construção dos subconjuntos transforma um no outro.
? Converter um AFN de n estados em um AFD pode exigir, no pior caso,
+ 2 elevado a n estados
- n estados
- 2n estados
- n + 1 estados
= Cada estado do novo autômato é um subconjunto dos antigos.

# Expressões regulares
> Expressões regulares, Autômatos
"Ache todas as datas neste arquivo de 2 milhões de linhas." Com um laço, é uma tarde. Com uma **expressão regular**, uma linha. É a teoria mais usada no dia a dia de quem programa.

## Três operações bastam

Na teoria, uma expressão regular é feita só de: juntar (`ab`), escolher (`a|b`) e repetir (`a*`). Tudo o mais é abreviação.

- `a+` é `aa*`: uma ou mais.
- `a?` é `a` ou nada.
- `[0-9]` ou `\d`: um dígito. `[^0-9]`: qualquer coisa que não seja.
- `\w`: letra, dígito ou `_`. `\s`: espaço. `.`: qualquer um.
- `{3}`: exatamente três. `{2,4}`: de duas a quatro.
- `^` e `$`: começo e fim. `\b`: borda de palavra.
- `( )`: agrupa e **captura**.

```javascript rodar
const provas = {
  "CEP": [/^\d{5}-?\d{3}$/, ["49000-000", "49000000", "4900-000"]],
  "hora": [/^([01]\d|2[0-3]):[0-5]\d$/, ["07:30", "23:59", "24:00", "7:30"]],
  "placa": [/^[A-Z]{3}\d[A-Z\d]\d{2}$/, ["ABC1D23", "ABC1234", "AB12345"]],
};
for (const [nome, [re, casos]] of Object.entries(provas))
  console.log(nome.padEnd(6), casos.map((c) => `${c}: ${re.test(c) ? "sim" : "não"}`).join("   "));
```

O `^` e o `$` são essenciais para **validar**. Sem eles, `xx49000-000yy` passaria, pois *contém* um CEP.

## Extrair e trocar

```javascript rodar
const registro = `2026-12-28 14:02 ERRO motor=esq temp=81
2026-12-28 14:03 OK motor=dir temp=40
2026-12-28 14:09 ERRO motor=dir temp=77`;
for (const m of registro.matchAll(/^(\S+) (\S+) ERRO motor=(?<motor>\w+) temp=(?<temp>\d+)$/gm))
  console.log(m[2], m.groups.motor, Number(m.groups.temp));
console.log("28/12/2026".replace(/(\d{2})\/(\d{2})\/(\d{4})/, "$3-$2-$1"));
console.log("<b>um</b> e <b>dois</b>".match(/<b>.*<\/b>/)[0], " | ", "<b>um</b> e <b>dois</b>".match(/<b>.*?<\/b>/)[0]);
```

A última linha mostra uma armadilha clássica: `*` é **guloso**, pega o máximo. `*?` pega o mínimo.

## Expressão vira máquina

O teorema de Kleene: expressões regulares e autômatos finitos descrevem **as mesmas** linguagens.

```passos Montando a(b|c)* como peças de encaixe
a:       (i)-a->(f)
> Cada letra é uma máquina de dois estados.
---
b|c:     um início com setas ε para as máquinas de b e de c
> Escolher é bifurcar.
---
(b|c)*:  uma seta ε do fim de volta ao começo, e outra que pula tudo
> Repetir é voltar. Zero vezes é pular.
---
a(b|c)*: o fim de "a" liga-se por ε ao início da estrela
> Juntar é encadear. Pronto: um AFN. Daí, um AFD, e daí, uma tabela rapidíssima.
```

É a construção de **Thompson**, de Ken Thompson, também um dos pais do Unix. Ferramentas como o `grep` fazem isso.

## A armadilha do desempenho

Muitas linguagens (JavaScript, Python, Java) não usam autômatos: usam **tentativa e volta** (*backtracking*), para ter recursos extras. Em expressões mal feitas, o tempo explode:

```javascript rodar
let passos = 0;
function tenta(texto, i) {                 // imita (a+)+b com tentativa e volta
  let fim = i;
  while (texto[fim] === "a") fim++;
  for (let j = fim; j > i; j--) {
    passos++;
    if (texto[j] === "b" || tenta(texto, j)) return true;
  }
  return false;
}
for (const n of [5, 10, 15, 18]) { passos = 0; tenta("a".repeat(n), 0); console.log(`${n} letras a: ${passos} passos`); }
```

Dobra a **cada letra**. Com 40, você espera anos. Um texto malicioso derruba o servidor, no ataque ReDoS. Já tirou do ar serviços grandes. Evite repetição dentro de repetição, limite o tamanho da entrada, ou use um motor baseado em autômatos, como o RE2.

## Quando não usar

- **HTML, JSON, código:** têm aninhamento. Use um leitor próprio.
- **E-mail perfeito:** a expressão completa é monstruosa. Confira se há `@` e mande uma mensagem de confirmação.
- Quando `startsWith` ou `split` resolvem.

E comente as suas. Uma expressão de 80 símbolos é ilegível até para quem a escreveu, uma semana depois.

?? Escreva uma expressão para números com sinal opcional e parte decimal opcional, como `7`, `-3,5` e `+0,25`, recusando `,5` e `3,`.
== `^[+-]?\d+(,\d+)?$`. O grupo da vírgula é todo opcional, mas, se aparecer, exige dígitos depois.
== Teste sempre os casos que devem **falhar**. São eles que mostram os erros.

? A expressão /^a+b?$/ aceita
+ "aaa" e "ab"
- "b"
- "abb"
- a palavra vazia
= Um ou mais "a", seguidos de no máximo um "b".
? Pelo teorema de Kleene, expressões regulares equivalem a
+ autômatos finitos
- autômatos de pilha
- máquinas de Turing
- gramáticas quaisquer
= Tudo o que uma descreve, a outra reconhece.
? Por que ^ e $ são importantes ao validar um campo?
+ Obrigam o texto inteiro a seguir o padrão
- Deixam a busca mais lenta
- Ignoram maiúsculas
- Permitem aninhamento
= Sem eles, basta que um pedaço do texto combine.

# O limite: lema do bombeamento
> Lema do bombeamento, Autômatos
Um autômato com 5 estados lê uma palavra de 100 letras. Ele **tem** de repetir algum estado, pois só há cinco. Dessa observação quase boba sai uma ferramenta poderosa: provar que algo é impossível.

## A ideia

Se um estado se repete, há uma **volta** no caminho. Quem dá a volta uma vez pode dar duas, dez ou nenhuma, e chega ao mesmo fim. Então, o pedaço do meio pode ser repetido à vontade ("bombeado"), e a palavra continua aceita.

$ palavra = x y z, com x yⁱ z aceita para todo i ≥ 0

É o princípio da casa dos pombos: mais pombos que casas, e alguma casa tem dois.

```python rodar
tabela = {"A": {"0": "B", "1": "A"}, "B": {"0": "B", "1": "C"}, "C": {"0": "B", "1": "A"}}   # termina em 01
def percurso(p):
    e, c = "A", ["A"]
    for s in p:
        e = tabela[e][s]; c.append(e)
    return c
palavra = "110101"
c = percurso(palavra)
print("estados:", " ".join(c))
vistos = {}
for i, e in enumerate(c):
    if e in vistos:
        a, b = vistos[e], i
        break
    vistos[e] = i
x, y, z = palavra[:a], palavra[a:b], palavra[b:]
print("x = '%s'  y = '%s'  z = '%s'" % (x, y, z))
for i in range(4):
    p = x + y * i + z
    print("i = %d: %-9s aceita? %s" % (i, p, percurso(p)[-1] == "C"))
```

## A prova por contradição

A linguagem **aⁿbⁿ** (mesmo número de a e de b: ab, aabb, aaabbb) é regular?

```passos Um jogo contra alguém que diz "sim, é regular"
ele: "tenho um autômato com p estados"
> Não sabemos p. Pode ser um milhão.
---
você: "leia aᵖbᵖ"
> Uma palavra escolhida para dar problema. Ela pertence à linguagem.
---
ele precisa mostrar um pedaço y que se repita, dentro das p primeiras letras
> É o que o lema garante. Mas as p primeiras são TODAS "a".
---
logo y = "a", ou "aa", ou "aaa"... só letras a
> Não há escapatória, seja qual for a escolha dele.
---
repita y: agora há mais a do que b. A máquina aceita, e não deveria
> Contradição. Não existe tal autômato, nem com um milhão de estados.
```

O lema serve para provar que algo **não** é regular. Não prova que é: há linguagens não regulares que passam no teste.

## O que isso significa

Um autômato finito não **conta** sem limite. Portanto, nenhuma expressão regular (das de verdade) confere:

- parênteses balanceados;
- etiquetas HTML aninhadas;
- palíndromos, como `arara`;
- se um número é primo, escrito em risquinhos.

Agora você sabe **por que** aquele conselho "não leia HTML com regex" não é frescura.

(As expressões de muitas linguagens têm extras, como as referências `\1`, que vão além das regulares. Ganham poder e perdem a garantia de velocidade.)

## Cuidado: com limite, pode

"Parênteses com no máximo 3 níveis" **é** regular: um estado para cada nível. "Números de 1 a 10 em risquinhos" também. O problema nunca é ser grande. É ser **sem limite**.

## Um caminho mais curto

Se já sabemos que aⁿbⁿ não é regular, dá para reaproveitar. Suponha que "parênteses balanceados" seja. Interseção com `(*)*` daria (ⁿ)ⁿ, e a interseção de regulares é regular. Contradição, em duas linhas. Matemáticos são preguiçosos, no melhor sentido.

?? "Palavras de {a, b} com a mesma quantidade de `ab` e de `ba`" é regular? Parece exigir contagem...
== É! Entre dois `ab` sempre há um `ba`. As contagens diferem no máximo em 1, e ficam iguais exatamente quando a palavra começa e termina com a mesma letra (ou é vazia).
== Bastam cinco estados. Desconfie da primeira impressão e procure o que realmente precisa ser lembrado.

? O lema do bombeamento é usado para
+ provar que uma linguagem não é regular
- provar que uma dada linguagem é regular
- acelerar um autômato
- criar expressões regulares
= Passar no teste não garante nada. Falhar prova que não é regular.
? Por que aⁿbⁿ não é regular?
+ Seria preciso contar sem limite, e só há um número finito de estados
- Porque tem duas letras
- Porque n pode ser zero
- Porque a linguagem tem infinitas palavras, e as regulares são finitas
= Para n maior que o número de estados, a máquina se confunde.
? Qual destas linguagens é regular?
+ Parênteses balanceados com no máximo 3 níveis
- Parênteses balanceados sem limite
- Palíndromos de qualquer tamanho
- Palavras com tantos a quanto b
= Com um limite fixo, bastam alguns estados, um para cada nível.

# Gramáticas livres de contexto
> Gramáticas, Hierarquia
Na escola, você aprendeu que uma frase é um sujeito mais um predicado, e que o sujeito pode ser um artigo mais um substantivo. Isso é uma **gramática**: regras que geram frases. Com ela, descrevemos linguagens que nenhum autômato finito alcança.

## Regras que se expandem

- **Variáveis:** coisas a expandir, em maiúsculas.
- **Terminais:** os símbolos finais.
- **Produções:** variável → o que a substitui.
- Um símbolo **inicial**.

A gramática de aⁿbⁿ, impossível para um autômato finito, tem uma linha:

$ S → a S b | ε

```passos Gerando aaabbb
S
> O começo.
---
a S b
> Usei S → aSb.
---
a a S b b
> De novo. Cada "a" nasce junto com o seu "b": é por isso que nunca erra a conta.
---
a a a S b b b
> Mais uma vez.
---
a a a b b b
> S → ε encerra. "Livre de contexto" quer dizer que S pode ser trocado em qualquer vizinhança.
```

```python rodar
def gerar(regras, limite):
    prontas, fila, vistos = [], ["S"], {"S"}
    while fila:
        f = fila.pop(0)
        i = next((k for k, c in enumerate(f) if c in regras), None)
        if i is None:
            prontas.append(f or "ε"); continue
        for r in regras[f[i]]:
            n = f[:i] + r + f[i + 1:]
            if n not in vistos and sum(1 for c in n if c not in regras) <= limite and len(n) <= limite + 3:
                vistos.add(n); fila.append(n)
    return prontas
print("a^n b^n:     ", gerar({"S": ["aSb", ""]}, 8))
print("palíndromos: ", gerar({"S": ["aSa", "bSb", "a", "b", ""]}, 3))
print("parênteses:  ", gerar({"S": ["(S)S", ""]}, 6))
```

## Árvores e ambiguidade

A história das substituições forma uma **árvore de derivação**. Ela mostra a estrutura, isto é, o **significado**. Se uma frase tem duas árvores, a gramática é **ambígua**.

```texto
E → E - E | número          8 - 3 - 2

     E                          E
   / | \                      / | \
  E  -  E                    E  -  E
 /|\     \                  /     /|\
8 - 3     2                8     3 - 2

 (8-3)-2 = 3                 8-(3-2) = 7
```

Em português também acontece: "vi o homem com o telescópio". Quem tinha o telescópio? Numa linguagem de programação, isso é inaceitável. Conserta-se escrevendo a gramática em **níveis**:

```text
expr   → expr + termo | expr - termo | termo
termo  → termo * fator | termo / fator | fator
fator  → número | ( expr )
```

A multiplicação fica mais fundo na árvore e, portanto, é feita antes. A **precedência** está na forma da gramática. E `expr` à esquerda garante que 8 - 3 - 2 se associe da esquerda.

## BNF: a gramática das linguagens

Em 1960, John Backus e Peter Naur descreveram a linguagem ALGOL assim. Hoje, quase toda linguagem publica a sua. Um pedaço de JSON:

```text
valor  ::= objeto | lista | texto | número | "true" | "false" | "null"
lista  ::= "[" [ valor { "," valor } ] "]"
objeto ::= "{" [ par { "," par } ] "}"
par    ::= texto ":" valor
```

Dá para ler em voz alta. Repare que `valor` contém `lista`, que contém `valor`: aninhamento sem limite, de graça.

## Formas normais

Na **forma normal de Chomsky**, toda regra é A → BC ou A → a. Toda gramática livre de contexto pode ser posta assim (tratando a palavra vazia à parte). Para que serve? As árvores ficam binárias, e o algoritmo **CYK** consegue decidir, em tempo n³, se uma palavra pertence à linguagem.

?? Escreva uma gramática para palavras em que há exatamente o dobro de b em relação aos a, com todos os a antes.
== `S → a S b b | ε`. Cada "a" nasce com dois "b".
== O princípio é sempre o mesmo: o que precisa combinar nasce **junto**, na mesma regra.

? A gramática S → aSb | ε gera
+ palavras com n letras a seguidas de n letras b
- qualquer palavra com a e b
- somente a palavra ab
- palíndromos
= Cada uso da primeira regra acrescenta um a e um b ao mesmo tempo.
? Uma gramática é ambígua quando
+ alguma palavra tem duas árvores de derivação diferentes
- tem mais de uma regra
- gera infinitas palavras a partir de uma única variável inicial
- usa letras minúsculas
= Duas árvores significam duas interpretações possíveis.
? Como a gramática faz a multiplicação vir antes da soma?
+ Colocando-a em um nível mais profundo da árvore
- Escrevendo-a primeiro no arquivo
- Usando letras maiúsculas
- Não há como
= O que está mais fundo é agrupado e calculado antes.

# Autômatos de pilha e a hierarquia
> Hierarquia, Gramáticas, Autômatos
Dê ao autômato finito uma **pilha** de pratos sem limite, da qual ele só vê o de cima. Pronto: ele passa a conferir parênteses, ler HTML e reconhecer a estrutura de qualquer programa.

## Como funciona

A cada passo, conforme o estado, o símbolo lido **e o topo da pilha**, ele muda de estado e empilha ou desempilha.

```passos Conferindo ([])
lê (   pilha: (
> Abriu: empilha.
---
lê [   pilha: ( [
> Empilha por cima.
---
lê ]   topo é [ : combina. Pilha: (
> Fechou: confere com o topo e desempilha.
---
lê )   topo é ( : combina. Pilha vazia
> Tudo casado.
---
fim da palavra e pilha vazia: ACEITA
> Com ([)] o terceiro passo falharia: o topo seria [, e veio ).
```

```python rodar
def equilibrado(texto):
    pares, pilha = {")": "(", "]": "[", "}": "{"}, []
    for i, c in enumerate(texto):
        if c in "([{": pilha.append(c)
        elif c in pares:
            if not pilha or pilha.pop() != pares[c]:
                return "não: problema na posição %d" % i
    return "sim" if not pilha else "não: faltou fechar " + "".join(pilha)
for t in ["([]{})", "([)]", "((a+b)*c", "x)"]:
    print("%-10s %s" % (t, equilibrado(t)))
```

Teorema: autômatos de pilha (não determinísticos) reconhecem **exatamente** as linguagens livres de contexto. A máquina e a gramática são dois lados da mesma moeda.

## Aqui, o não determinismo importa

Com autômatos finitos, adivinhar não acrescentava poder. Com pilha, acrescenta. Para palíndromos de tamanho par (`abba`), a máquina precisa saber onde é o **meio**. A não determinística adivinha; a determinística não consegue. As linguagens de programação são projetadas para caber no grupo determinístico, que se lê em tempo linear.

## O que a pilha não alcança

**aⁿbⁿcⁿ**: ao conferir os b, a pilha se esvazia, e não sobra nada para os c. Também não alcança "a variável foi declarada antes de ser usada", que exige lembrar nomes quaisquer. Por isso, os compiladores fazem isso **depois** da análise sintática.

## A hierarquia de Chomsky

O linguista Noam Chomsky organizou tudo em 1956:

| Tipo | Linguagens | Máquina | Exemplo |
|---|---|---|---|
| 3 | regulares | autômato finito | CEP |
| 2 | livres de contexto | autômato de pilha | aⁿbⁿ, programas |
| 1 | sensíveis ao contexto | Turing com fita limitada | aⁿbⁿcⁿ |
| 0 | recursivamente enumeráveis | máquina de Turing | tudo o que é reconhecível |

Cada tipo **contém** o de cima da tabela. Toda regular é livre de contexto, e nunca o contrário.

```python rodar
def regular(p):                               # a*b*  : um estado basta
    fase = "a"
    for c in p:
        if c == "a" and fase == "b": return False
        if c == "b": fase = "b"
    return True
def com_pilha(p):                             # a^n b^n : um contador (pilha)
    n = p.count("a"); return p == "a" * n + "b" * n
def com_fita(p):                              # a^n b^n c^n
    n = p.count("a"); return p == "a" * n + "b" * n + "c" * n
for p in ["aabbb", "aabb", "aabbcc"]:
    print("%-7s a*b*: %-5s  a^n b^n: %-5s  a^n b^n c^n: %s" % (p, regular(p), com_pilha(p), com_fita(p)))
```

## Pilhas em toda parte

A cada chamada de função, o computador empilha o endereço de volta. Uma função **recursiva** é, no fundo, um autômato de pilha. Por isso é tão natural escrever um leitor de expressões com recursão.

?? Qual o menor tipo da hierarquia para: (a) um número de telefone; (b) uma página HTML bem formada; (c) decidir se um programa tem variáveis não declaradas?
== (a) Tipo 3. (b) Tipo 2, se o conjunto de etiquetas for fixo. (c) Tipo 1 ou além: exige comparar nomes de qualquer tamanho.
== Escolher a ferramenta do degrau certo evita tanto o exagero quanto o impossível.

? O que o autômato de pilha tem a mais que o finito?
+ Uma memória sem limite, com acesso só ao topo
- Uma fita que lê e escreve em qualquer lugar dela
- Mais símbolos no alfabeto
- Dois estados iniciais
= A pilha permite casar aberturas e fechamentos em qualquer profundidade.
? Na hierarquia de Chomsky, as linguagens regulares
+ estão contidas nas livres de contexto
- contêm as livres de contexto
- são iguais às livres de contexto
- não têm relação com elas
= Todo autômato finito é um autômato de pilha que ignora a pilha.
? Qual linguagem não é livre de contexto?
+ aⁿbⁿcⁿ
- aⁿbⁿ
- parênteses balanceados
- a*b*
= Uma pilha compara duas quantidades. Ao fazê-lo, ela se esvazia.

# A máquina de Turing
> Computabilidade, Hierarquia
Em 1936, aos 23 anos, Alan Turing imaginou uma pessoa fazendo contas em papel quadriculado: olha um quadradinho, escreve, apaga, anda para o lado, segue regras. Tirou a pessoa, deixou as regras e inventou o computador, antes de existir um.

## As peças

- Uma **fita** sem fim, dividida em células.
- Uma **cabeça** que lê, escreve e anda uma casa por vez.
- Uma **tabela** finita: estado + símbolo lido → o que escrever, para onde andar, novo estado.

A diferença para as anteriores: pode **voltar** e **escrever**.

```passos Somar 1 a um número binário: 1011
1 0 1 [1]    estado: vai-um
> A cabeça está no último dígito.
---
1 0 [1] 0    leu 1: escreve 0, anda à esquerda, continua "vai-um"
> 1 + 1 = 0, e vai um.
---
1 [0] 0 0    leu 1: escreve 0, anda à esquerda
> De novo.
---
1 [1] 0 0    leu 0: escreve 1, PARA
> 1011 + 1 = 1100. Onze mais um, doze. Três regras bastaram.
```

```python rodar
def turing(regras, fita, estado, pos=0, limite=10000):
    fita, passos = {i: c for i, c in enumerate(fita)}, 0
    while estado not in ("aceita", "rejeita", "fim") and passos < limite:
        lido = fita.get(pos, "_")
        if (estado, lido) not in regras: estado = "rejeita"; break
        estado, fita[pos], lado = regras[(estado, lido)]
        pos += 1 if lado == ">" else -1
        passos += 1
    texto = "".join(fita[i] for i in sorted(fita)).strip("_")
    return estado, texto, passos

soma = {("ir", "0"): ("ir", "0", ">"), ("ir", "1"): ("ir", "1", ">"), ("ir", "_"): ("um", "_", "<"),
        ("um", "1"): ("um", "0", "<"), ("um", "0"): ("fim", "1", "<"), ("um", "_"): ("fim", "1", "<")}
for n in ["1011", "111", "0"]: print(n, "+ 1 =", turing(soma, n, "ir")[1])

abc = {("i", "a"): ("b", "X", ">"), ("i", "Y"): ("v", "Y", ">"), ("b", "a"): ("b", "a", ">"), ("b", "Y"): ("b", "Y", ">"),
       ("b", "b"): ("c", "Y", ">"), ("c", "b"): ("c", "b", ">"), ("c", "Z"): ("c", "Z", ">"), ("c", "c"): ("r", "Z", "<"),
       ("r", "a"): ("r", "a", "<"), ("r", "b"): ("r", "b", "<"), ("r", "Y"): ("r", "Y", "<"), ("r", "Z"): ("r", "Z", "<"),
       ("r", "X"): ("i", "X", ">"), ("v", "Y"): ("v", "Y", ">"), ("v", "Z"): ("v", "Z", ">"), ("v", "_"): ("aceita", "_", ">")}
for p in ["abc", "aabbcc", "aabbc", "abcabc"]:
    e, _, k = turing(abc, p, "i")
    print("%-7s %-8s em %d passos" % (p, e, k))
```

A segunda máquina reconhece aⁿbⁿcⁿ: marca um a, um b e um c, volta e repete.

## Tão simples, tão forte

Acrescente dez fitas, uma fita de duas dimensões, saltos para qualquer posição. Nada disso a faz calcular algo **novo**. Só fica mais rápida. E os outros modelos da época, como o cálculo lambda de Alonzo Church, mostraram-se equivalentes.

Daí a **tese de Church-Turing**: tudo o que se pode calcular por um procedimento mecânico, uma máquina de Turing calcula. Não é um teorema, porque "procedimento mecânico" é uma noção intuitiva. Mas em quase 90 anos ninguém achou um contraexemplo.

## A máquina universal

A tabela de regras é só texto. Então pode ir **na fita**, junto com os dados. Turing descreveu uma máquina que lê a descrição de **outra** e a imita. É a ideia do programa armazenado: um só aparelho, infinitas funções. Seu celular é uma delas, com fita finita.

Uma linguagem é **Turing-completa** se consegue simular qualquer máquina de Turing. Python e C são. Também são, por acidente, o jogo Minecraft, as cartas de Magic, o Excel e o Jogo da Vida. HTML sozinho, não.

```javascript rodar
// regra 110: cada célula olha 3 vizinhas. Provou-se que é Turing-completa!
let linha = Array(48).fill(0); linha[46] = 1;
for (let t = 0; t < 14; t++) {
  console.log(linha.map((c) => (c ? "█" : " ")).join("").trimEnd());
  linha = linha.map((_, i) => (110 >> ((linha[i - 1] ?? 0) * 4 + linha[i] * 2 + (linha[i + 1] ?? 0))) & 1);
}
```

## Computador quântico calcula mais?

Calcula alguns problemas muito mais **depressa**, como fatorar números. Mas não calcula nada que uma máquina de Turing não consiga, com tempo de sobra. O limite da próxima aula vale também para ele.

?? Se um computador real tem memória finita, ele é, a rigor, uma máquina de Turing?
== A rigor, não: tem um número finito de estados, como um autômato finito gigantesco.
== Mas são tantos (2 elevado a bilhões) que o modelo com fita infinita descreve muito melhor o que ele faz na prática.

? O que a máquina de Turing pode fazer que o autômato finito não pode?
+ Escrever na fita e voltar
- Ler símbolos
- Mudar de estado
- Ter estado inicial
= A fita é uma memória sem limite, com acesso livre passo a passo.
? A tese de Church-Turing afirma que
+ todo procedimento mecânico pode ser feito por uma máquina de Turing
- todo problema tem solução
- computadores quânticos resolvem problemas que uma máquina de Turing não resolve
- P é diferente de NP
= Ela liga a ideia intuitiva de algoritmo a um modelo preciso.
? Uma linguagem Turing-completa
+ consegue simular qualquer máquina de Turing
- foi criada por Alan Turing
- nunca entra em laço infinito
- resolve qualquer problema
= Ela alcança tudo o que é computável, e nada além.

# O que nenhum programa resolve
> Computabilidade
Queremos um programa simples e utilíssimo: recebe outro programa e a entrada dele, e responde se vai **parar** ou ficar rodando para sempre. Nenhum computador travaria mais! Turing provou que ele não pode existir. Não é que seja difícil. É **impossível**.

## A prova

```passos O problema da parada
suponha que exista: para(programa, entrada) -> True ou False, sempre certo
> Vamos supor, e ver aonde isso leva.
---
def teimoso(p):
    if para(p, p): repita para sempre
    else: termine
> Um programa perfeitamente válido: pergunta o que p faria consigo mesmo e faz o CONTRÁRIO.
---
o que acontece com teimoso(teimoso)?
> Rodar um programa sobre o próprio texto é normal. Um compilador compila a si mesmo.
---
se para() diz "vai parar" -> ele roda para sempre.   Errou.
se para() diz "não para"  -> ele termina.             Errou.
> Qualquer resposta está errada.
---
logo, para() não existe
> Nem hoje, nem em mil anos, nem em outra linguagem.
```

É parente do paradoxo do barbeiro, que barbeia todos os que não se barbeiam. Quem barbeia o barbeiro?

```python rodar
def experimente(palpite):
    """palpite(nome) tenta prever se 'teimoso' para; teimoso faz o contrário"""
    disse = palpite("teimoso")
    fez = not disse
    return "previu %-8s aconteceu %-8s -> %s" % ("para," if disse else "não para,", "para" if fez else "não para", "certo" if disse == fez else "ERROU")
print(experimente(lambda n: True))
print(experimente(lambda n: False))
print(experimente(lambda n: len(n) % 2 == 0))
```

## Contar também prova

Há infinitos programas, mas dá para numerá-los: são textos. Já as funções de números em números são "mais infinitas", como mostrou Cantor com a diagonal. Conclusão: **a maioria** das funções não tem programa nenhum que a calcule. Nós só não esbarramos nelas, porque nem sabemos descrevê-las.

## Decidível, reconhecível

- **Decidível:** há um programa que sempre responde sim ou não. "É primo?"
- **Reconhecível:** responde sim quando é sim, mas pode nunca terminar quando é não. A parada é assim: rode e espere. Se parar, sim. Se não parou ainda… quem sabe?
- **Nem isso:** "este programa **nunca** para".

## Reduções: o impossível contagia

Se resolver B permitisse resolver a parada, então B também é impossível. Assim caem, uma por uma:

- Dois programas fazem a mesma coisa?
- Esta linha de código será executada algum dia?
- Este programa é um vírus?
- Esta gramática é ambígua?

O **teorema de Rice** resume: qualquer pergunta não trivial sobre **o que um programa faz** é indecidível.

## E como vivemos com isso?

Bem! "Impossível em geral" não é "impossível no seu caso".

- **Aproxime com segurança.** O verificador de tipos recusa alguns programas bons, para nunca aceitar um ruim.
- **Ponha um limite.** "Se não terminou em 10 segundos, aborte." É o que este laboratório faz com o seu código.
- **Restrinja.** Linguagens sem laços livres sempre terminam.
- **Peça ajuda** a uma pessoa, como nos provadores de teoremas.

```python rodar
def collatz(n, limite=1000):
    p = 0
    while n != 1 and p < limite:
        n = n // 2 if n % 2 == 0 else 3 * n + 1
        p += 1
    return p if n == 1 else None
print([(n, collatz(n)) for n in [6, 7, 27, 97]])
print("todos de 1 a 1000 chegaram a 1?", all(collatz(n) is not None for n in range(1, 1001)))
```

Quatro linhas, e **ninguém no mundo** sabe provar se isso termina para todo número. É a conjectura de Collatz. A parada não é uma curiosidade abstrata.

?? Uma empresa vende um antivírus que "detecta 100% dos vírus, inclusive os futuros, sem nenhum alarme falso". O que você diz?
== É impossível, pelo teorema de Rice: ser malicioso é uma propriedade do comportamento.
== Antivírus reais usam assinaturas, probabilidades e observação. São úteis, e erram. Quem promete 100% está mentindo ou não sabe o que vende.

? O problema da parada mostra que
+ não existe um programa que decida, para todos os casos, se outro vai terminar
- todo programa termina
- computadores são lentos
- programas com laços infinitos são sempre recusados por um bom compilador moderno
= Para casos específicos pode ser fácil. Para todos, é impossível.
? Um problema reconhecível, mas não decidível, é aquele em que
+ o "sim" é confirmado em algum momento, mas o "não" pode nunca vir
- sempre há resposta
- nunca há resposta
- a resposta sai sempre, mas o tempo cresce de forma exponencial com a entrada
= É o caso da parada: rodar e esperar confirma apenas quem para.
? Como as ferramentas lidam com a indecidibilidade?
+ Usam aproximações seguras, limites de tempo ou restrições
- Resolvem o problema testando todas as entradas possíveis do programa
- Ignoram o usuário
- Usam computadores quânticos
= O impossível em geral ainda admite boas soluções para a maioria dos casos práticos.

# Difícil, mas possível: P e NP
> Computabilidade, Conceitos
Alguns problemas têm solução, só que ela levaria mais tempo que a idade do universo. A teoria da complexidade separa o que dá para fazer **na prática**. E guarda a pergunta mais famosa da área.

## Duas classes

- **P:** resolvidos em tempo polinomial (n, n², n³). Ordenar, achar o menor caminho.
- **NP:** dada uma resposta, dá para **conferir** em tempo polinomial. Sudoku: resolver é difícil, conferir é fácil.

Todo problema de P está em NP. A pergunta é o contrário: tudo o que é fácil de conferir é fácil de resolver? **P = NP?** Quase todos acham que não. Ninguém provou. O Instituto Clay oferece um milhão de dólares desde 2000.

(NP vem de "polinomial **não determinístico**": resolvido por uma máquina que adivinha. Não quer dizer "não polinomial".)

```python rodar
def conferir(numeros, escolha, alvo):                    # rápido
    return sum(numeros[i] for i in escolha) == alvo
def resolver(numeros, alvo):                             # tenta todos os subconjuntos
    n, testes = len(numeros), 0
    for m in range(1 << n):
        testes += 1
        if sum(numeros[i] for i in range(n) if m >> i & 1) == alvo:
            return [i for i in range(n) if m >> i & 1], testes
    return None, testes
pesos = [31, 27, 45, 12, 58, 9, 76, 33, 21, 64]
r, t = resolver(pesos, 199)
print("achou", [pesos[i] for i in r], "depois de", t, "tentativas")
print("conferir:", conferir(pesos, r, 199), "com uma soma só")
for n in [10, 30, 60, 100]: print("%3d itens: até %.1e tentativas" % (n, 2.0 ** n))
```

## NP-completo: os mais difíceis

Em 1971, Stephen Cook provou que **todo** problema de NP pode ser transformado, em tempo polinomial, no problema **SAT**: há como preencher as variáveis para a fórmula lógica dar verdadeiro? No ano seguinte, Richard Karp mostrou outros 21 iguais a ele. Hoje são milhares: caixeiro-viajante, mochila, horários da escola, colorir mapas com 3 cores, Sudoku.

São todos o **mesmo** problema, com fantasias diferentes. Resolva um rápido e terá resolvido todos.

```passos Transformar "colorir com 3 cores" em SAT
cidades A, B, C, vizinhas entre si. Cores: 1, 2, 3
> Queremos usar um programa que só entende lógica.
---
variáveis: A1 = "A tem a cor 1", A2, A3, B1, B2, ...
> Nove afirmações que podem ser verdadeiras ou falsas.
---
cada cidade tem cor:            (A1 ou A2 ou A3) e (B1 ou B2 ou B3) e ...
> Uma parte da fórmula para cada cidade.
---
vizinhas não repetem:           (não A1 ou não B1) e (não A2 ou não B2) e ...
> Uma parte para cada estrada e cada cor.
---
a fórmula tem solução se, e só se, o mapa pode ser colorido
> Traduzimos um problema em outro. Isso é uma REDUÇÃO, e o tamanho cresceu pouco.
```

```javascript rodar
function sat(clausulas, valores = {}) {       // números: 3 = "x3", -3 = "não x3"
  const resta = [];
  for (const c of clausulas) {
    if (c.some((l) => valores[Math.abs(l)] === (l > 0))) continue;
    const livres = c.filter((l) => valores[Math.abs(l)] === undefined);
    if (!livres.length) return null;
    resta.push(livres);
  }
  if (!resta.length) return valores;
  const unica = resta.find((c) => c.length === 1);
  const l = (unica ?? resta[0])[0], v = Math.abs(l);
  return sat(resta, { ...valores, [v]: l > 0 }) ?? (unica ? null : sat(resta, { ...valores, [v]: l < 0 }));
}
function colorir(cidades, estradas, cores) {
  const id = (c, k) => cidades.indexOf(c) * cores.length + k + 1, regras = [];
  for (const c of cidades) regras.push(cores.map((_, k) => id(c, k)));
  for (const [a, b] of estradas) cores.forEach((_, k) => regras.push([-id(a, k), -id(b, k)]));
  const r = sat(regras);
  return r && cidades.map((c) => `${c}: ${cores.find((_, k) => r[id(c, k)])}`).join(", ");
}
const ne = ["SE", "AL", "BA", "PE", "PI"], div = [["SE", "AL"], ["SE", "BA"], ["AL", "BA"], ["AL", "PE"], ["BA", "PE"], ["BA", "PI"], ["PE", "PI"]];
console.log("3 cores:", colorir(ne, div, ["azul", "verde", "rosa"]));
console.log("2 cores:", colorir(ne, div, ["azul", "verde"]));
```

## Seu problema é NP-completo. E agora?

Não desista, e não perca um mês atrás do algoritmo perfeito:

- **Aproxime:** uma resposta a no máximo 10% da ideal costuma servir.
- **Heurísticas:** vizinho mais próximo, melhorias locais.
- **Aproveite o caso:** pode ser pequeno ou ter estrutura especial.
- **Use um solucionador** pronto, de SAT ou de programação inteira. Os modernos resolvem casos reais com milhões de variáveis.

## Se P fosse igual a NP

Boa parte da criptografia atual desabaria, porque ela se apoia em problemas fáceis de conferir e difíceis de resolver. Em troca, planejamento, logística e desenho de remédios dariam um salto. Descobrir provas matemáticas viraria rotina. É por isso que a pergunta vale tanto mais que um milhão.

## O mapa final

Regular ⊂ livre de contexto ⊂ P ⊆ NP ⊂ decidível ⊂ reconhecível. Você percorreu a escada inteira, do portão automático ao impossível.

?? Alguém anuncia um algoritmo que resolve o caixeiro-viajante para 20 cidades em um segundo. É uma revolução?
== Não. Para 20 cidades, já se faz com programação dinâmica. O tamanho é pequeno.
== A pergunta é como o tempo **cresce**. Só um método polinomial para **todos** os casos provaria P = NP.

? Um problema está em NP quando
+ uma solução proposta pode ser conferida em tempo polinomial
- não pode ser resolvido
- não existe nenhum algoritmo capaz de resolvê-lo em tempo finito
- não tem resposta certa
= Todos os problemas de P também estão em NP.
? Se alguém achar um algoritmo polinomial para um problema NP-completo, então
+ P será igual a NP
- o problema deixa de existir
- só aquele problema fica fácil
- a parada fica decidível
= Todos os de NP se reduzem a ele.
? Diante de um problema NP-completo no trabalho, o mais sensato é
+ usar aproximações, heurísticas ou um solucionador pronto
- desistir do projeto
- testar todas as possibilidades sempre
- comprar um computador duas vezes mais rápido
= Uma boa solução em segundos costuma valer mais que a perfeita em séculos.

# O menor autômato possível @11
Dois alunos desenharam autômatos para a mesma linguagem: um com 4 estados e o outro com 9. Os dois acertam sempre. Existe um **menor de todos**, e ele é único. Dá para calculá-lo.

## Estados que fazem a mesma coisa

Dois estados são **equivalentes** se, a partir deles, exatamente as mesmas palavras são aceitas. Do ponto de vista de quem olha de fora, não há como saber em qual dos dois se está. Então, junte-os.

Como descobrir? Pelo contrário: ache os que **diferem**.

```ordenar texto O algoritmo da minimização
Tirar os estados que nunca são alcançados a partir do início
Separar os estados em dois grupos: finais e não finais
Para cada grupo, ver para que grupos cada símbolo leva
Separar os que levam a grupos diferentes
Repetir até nenhum grupo se dividir
Cada grupo vira um estado do autômato mínimo
```

A primeira divisão é óbvia: um estado final aceita a palavra vazia, e um não final, não.

## Em código

```python rodar
# aceita palavras de a e b que terminam em "b", desenhado com estados demais
delta = {0: (1, 2), 1: (1, 3), 2: (4, 2), 3: (1, 3), 4: (4, 2), 5: (0, 5)}
inicio, finais = 0, {2, 3}
vivos, fila = {inicio}, [inicio]
while fila:
    for d in delta[fila.pop()]:
        if d not in vivos: vivos.add(d); fila.append(d)
print("nunca alcançados:", sorted(set(delta) - vivos))
grupo = {e: int(e in finais) for e in vivos}
while True:
    assinatura = {e: (grupo[e], grupo[delta[e][0]], grupo[delta[e][1]]) for e in vivos}
    nomes = {a: i for i, a in enumerate(sorted(set(assinatura.values())))}
    novo = {e: nomes[assinatura[e]] for e in vivos}
    acabou = len(set(novo.values())) == len(set(grupo.values()))
    grupo = novo
    if acabou: break
for g in sorted(set(grupo.values())):
    print("estado", g, "junta", sorted(e for e in vivos if grupo[e] == g))
```

Seis estados viraram **dois**. Faz sentido: para saber se termina em b, basta lembrar da última letra.

## O que os estados lembram

Aí está a ideia profunda. Cada estado do autômato mínimo é uma **lembrança necessária**. O teorema de Myhill-Nerode diz: o número de estados do mínimo é o número de "situações" que precisam ser distinguidas. Se são infinitas, como em "tantos a quantos b", nenhum autômato finito serve. É outra forma, mais elegante, de provar que uma linguagem não é regular.

```classificar O que é preciso lembrar?
Um número fixo de situações (regular): a quantidade de zeros é par?; o número em binário é múltiplo de 3?; aparece "ab" em algum lugar?
Sem limite (não regular): há tantos a quantos b?; os parênteses estão casados?; a palavra é um palíndromo?
```

## Para que serve

- **Comparar:** duas expressões regulares são iguais? Minimize os dois autômatos e veja se são o mesmo desenho.
- **Economizar:** o analisador léxico de um compilador fica com tabelas menores.
- **Circuitos:** menos estados, menos flip-flops.

?? Minimizando, os grupos foram: {A, B}, {C}, {D, E, F}. Se A fosse o inicial e C o final, quantos estados tem o mínimo, e qual é o inicial?
== Três. O inicial é o grupo que contém A.
== E os finais são os grupos com estados finais. Nenhum grupo mistura final com não final, por causa da primeira divisão.

? Dois estados são equivalentes quando
+ aceitam as mesmas palavras a partir deles
- têm o mesmo número de setas chegando
- estão lado a lado no desenho
- são os dois iniciais
= Por isso podem ser unidos sem mudar a linguagem.
? A primeira divisão no algoritmo de minimização separa
+ finais de não finais
- pares de ímpares
- o inicial dos outros
- os mais antigos dos mais novos
= A palavra vazia já distingue os dois grupos.
? O autômato determinístico mínimo de uma linguagem regular é
+ único, a menos dos nomes dos estados
- impossível de calcular
- sempre de dois estados
- diferente para cada aluno
= Isso permite comparar linguagens comparando os mínimos.

# Máquinas que respondem: Mealy e Moore @12
O autômato que vimos só diz "sim" ou "não" no fim. Um elevador, um semáforo e um tradutor precisam **fazer** algo a cada passo. Bastam duas pequenas mudanças.

## Duas formas de dar saída

- **Moore:** a saída está no **estado**. Enquanto está em "verde", a luz é verde.
- **Mealy:** a saída está na **seta**: depende do estado e do que acabou de chegar.

```texto
Moore                      Mealy
(verde / luz=V)            (esperando) --moeda / libera café--> (servindo)
```

A Mealy costuma ter menos estados e responde no mesmo instante. A Moore é mais estável, porque a saída só muda quando o estado muda. As duas têm o **mesmo poder**: dá para converter uma na outra.

## Uma máquina que traduz

Trocar vírgula decimal por ponto, mas só entre números, é trabalho de uma máquina de Mealy:

```python rodar
def traduzir(texto):
    estado, saida = "fora", ""
    for c in texto + " ":
        digito = "0" <= c <= "9"
        if estado == "fora":
            saida += c
            if digito: estado = "numero"
        elif estado == "numero":
            if c == ",": estado = "virgula"          # segura a vírgula até ver o próximo
            else:
                saida += c
                if not digito: estado = "fora"
        elif estado == "virgula":
            saida += ("." if digito else ",") + c
            estado = "numero" if digito else "fora"
    return saida[:-1]
print(traduzir("mede 3,5 cm, pesa 12,75 g e custa 8, no máximo"))
```

Ela **atrasa** a decisão da vírgula por um símbolo. O estado "virgula" é a memória de que ficou algo pendente.

## Detectar uma sequência

A máquina avisa cada vez que vê `1011` em uma fita de bits, inclusive quando as aparições se **sobrepõem**:

```python rodar
proximo = {0: (0, 1), 1: (2, 1), 2: (0, 3), 3: (2, 1)}       # quantos símbolos do padrão já casaram
estado, avisos = 0, ""
fita = "0101101101011"
for bit in fita:
    achou = estado == 3 and bit == "1"
    estado = proximo[estado][int(bit)]
    avisos += "^" if achou else " "
print(fita)
print(avisos)
```

Quando falha no meio, ela não volta ao começo: volta ao maior pedaço que ainda pode servir. Essa é a mesma ideia do algoritmo KMP de busca em textos.

## No mundo real

Quase todo aparelho com botões, e boa parte das telas de aplicativo, é uma máquina dessas. Desenhar os estados **antes** de programar evita o emaranhado de variáveis `ligado`, `pausado`, `carregando`, em que metade das combinações não faz sentido.

```ligar O sistema e um estado que costuma ser esquecido
elevador = porta bloqueada por alguém
tocador de música = carregando com a rede lenta
pedido em uma loja = pagamento recusado
robô seguidor = perdeu a linha
```

```classificar Mealy ou Moore?
Moore (saída no estado): a cor do semáforo; a tela de "pausado"; o motor ligado enquanto sobe
Mealy (saída na seta): liberar o café quando cai a moeda; o bip ao apertar o botão; escrever o caractere traduzido
```

?? Um formulário tem três variáveis: `enviando`, `erro` e `sucesso`, cada uma verdadeira ou falsa. Quantas combinações existem, e quantas fazem sentido?
== Oito, e só quatro fazem sentido: parado, enviando, deu erro, deu certo.
== Uma única variável de **estado**, com quatro valores, torna as outras quatro impossíveis de acontecer.

? Em uma máquina de Moore, a saída depende
+ apenas do estado atual
- só do símbolo lido
- do tamanho da palavra lida
- do acaso
= Na de Mealy, depende do estado e do símbolo.
? Para decidir se troca a vírgula por ponto, a máquina precisa
+ esperar o próximo símbolo
- ler o texto de trás para a frente
- contar todas as letras
- ter memória infinita
= Um estado guarda que há uma vírgula pendente.
? Máquinas de Mealy e de Moore
+ têm o mesmo poder, e uma pode ser convertida na outra
- resolvem problemas diferentes
- só servem para hardware
- precisam de uma pilha
= A escolha é de conveniência.

# Provar que é impossível: reduções @13
Você sabe que ninguém decide se um programa qualquer para. E se o chefe pedir um verificador que diga se um programa **alguma vez** escreve "olá"? Também é impossível? Há um jeito padrão de provar, sem começar do zero.

## A ideia

Uma **redução** mostra que, se eu soubesse resolver B, saberia resolver A. Se A é sabidamente impossível, B **também** é.

É o raciocínio do dia a dia: "se eu tivesse dinheiro para o carro, teria para a bicicleta. Não tenho para a bicicleta. Logo..."

A direção importa, e é onde quase todos erram: transforma-se o problema **difícil conhecido** no problema novo. Nunca o contrário.

## Um exemplo completo

Suponha que exista `escreve_ola(programa)`, sempre certo. Então eu resolvo a parada assim:

```python rodar
modelo = '''def novo():
    executar(PROGRAMA, ENTRADA)    # sem deixar escrever nada
    print("olá")'''
def transformar(programa, entrada):
    return modelo.replace("PROGRAMA", programa).replace("ENTRADA", entrada)
print(transformar("conta_ate_dez", "'10'"))
```

O programa novo escreve "olá" **se, e somente se**, o original para. Se `escreve_ola` existisse, bastaria perguntar sobre o programa novo, e a parada estaria decidida. Turing provou que não dá. Logo, `escreve_ola` não existe.

```ordenar texto O esqueleto de uma prova por redução
Supor que existe um decisor para o problema novo
Receber um caso qualquer do problema impossível
Construir, com uma receita fixa, um caso do problema novo
Mostrar que as respostas dos dois coincidem
Concluir que o problema impossível estaria decidido
Contradição: o decisor do começo não existe
```

## O teorema de Rice

Henry Rice generalizou: **toda** pergunta interessante sobre **o que um programa calcula** é indecidível. "Interessante" quer dizer que uns programas têm a propriedade, e outros, não.

```classificar Decidível ou não?
Dá para decidir: o programa tem mais de 100 linhas?; ele usa a palavra while?; ele para em até mil passos?
Não dá para decidir: ele calcula sempre a resposta certa?; ele faz o mesmo que este outro?; ele alguma vez divide por zero?
```

Repare na primeira linha. Perguntas sobre o **texto** do programa, ou com limite de passos, são tranquilas. O problema é o **comportamento**, sem limite.

## Então as ferramentas mentem?

Verificadores de código existem e ajudam muito. Eles escapam aceitando uma destas concessões:

- às vezes respondem **"não sei"**;
- avisam de erros que **não existem** (falso alarme);
- deixam passar alguns;
- só aceitam programas de um **tipo restrito**, que sempre param.

O verificador de tipos de Java recusa programas que funcionariam. É o preço de nunca deixar passar certos erros.

?? Um colega quer provar que o problema X é indecidível. Ele mostra como usar um decisor da **parada** para resolver X. A prova vale?
== Não. Ele mostrou que X não é mais difícil que a parada, e até problemas fáceis têm essa propriedade.
== Precisava do contrário: usar um decisor de X para resolver a parada.

? Para provar que B é indecidível, mostra-se que
+ um decisor de B resolveria um problema já sabido indecidível
- B é parecido com um problema fácil
- ninguém resolveu B até hoje
- B demora muito tempo
= É a redução do problema conhecido para B.
? Pelo teorema de Rice, é indecidível saber se um programa
+ calcula sempre o dobro da entrada
- tem mais de 50 linhas
- usa a variável x
- para em até cem passos
= É uma propriedade do que ele calcula, e não do texto.
? Ferramentas que procuram defeitos em programas são possíveis porque
+ aceitam errar às vezes ou responder que não sabem
- resolveram o problema da parada
- só funcionam em inglês
- usam computadores mais rápidos
= A impossibilidade vale para um decisor sempre certo em todos os casos.
