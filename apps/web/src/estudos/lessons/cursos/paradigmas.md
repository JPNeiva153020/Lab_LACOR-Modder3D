mercado: Funções puras, dados que não mudam e tipos bem usados aparecem em React, Kotlin, Rust e em toda revisão de código séria. Conhecer mais de um paradigma melhora o seu código em qualquer linguagem.
referencias:
- Robert Sebesta. **Conceitos de linguagens de programação**. Capítulos sobre escopo, tipos e paradigmas.
- Harold Abelson e Gerald Sussman. **Structure and Interpretation of Computer Programs**. Clássico, livre, em inglês.
- Peter Van Roy e Seif Haridi. **Concepts, Techniques, and Models of Computer Programming**. Mostra como os paradigmas se encaixam.
- Miran Lipovača. **Aprenda Haskell será um grande bem para você!** O jeito mais bem-humorado de conhecer o estilo funcional.

# O que é um paradigma
> Conceitos, Imperativo
Peça a duas pessoas que expliquem como chegar à padaria. Uma diz: "siga em frente, vire à direita, ande cem metros". Outra: "é na esquina da praça". A primeira deu **passos**; a segunda descreveu **o destino**. As duas informam bem, e pensam diferente.

Um **paradigma** é um jeito de pensar e organizar um programa. Não é uma linguagem, embora cada uma favoreça alguns.

## As duas grandes famílias

**Imperativo:** diga *como*. O programa é uma sequência de ordens que muda o estado da memória.
- **Procedural:** ordens organizadas em funções. C, Pascal.
- **Orientado a objetos:** dados e funções juntos, em objetos que trocam mensagens. Java, C#.

**Declarativo:** diga *o quê*. O programa descreve o resultado, e a máquina acha o caminho.
- **Funcional:** o programa é uma composição de funções. Haskell, Elixir.
- **Lógico:** o programa é um conjunto de fatos e regras. Prolog.
- **Consulta e marcação:** SQL, HTML.

## Um problema, três cabeças

Some os quadrados dos números pares.

```python rodar
v = [3, 4, 7, 8, 10]

# procedural: como fazer, passo a passo
total = 0
for x in v:
    if x % 2 == 0:
        total += x * x
print("procedural:", total)

# funcional: o que é o resultado
print("funcional:", sum(x * x for x in v if x % 2 == 0))

# objetos: quem é responsável
class Medidas:
    def __init__(self, valores):
        self._valores = valores
    def pares(self):
        return Medidas([x for x in self._valores if x % 2 == 0])
    def soma_dos_quadrados(self):
        return sum(x * x for x in self._valores)

print("objetos:", Medidas(v).pares().soma_dos_quadrados())
```

O primeiro mostra cada mudança de `total`. O segundo se lê como a frase do problema. O terceiro só compensa se `Medidas` for usada em muitos lugares.

```sql rodar
CREATE TABLE v (x INTEGER);
INSERT INTO v VALUES (3), (4), (7), (8), (10);
SELECT SUM(x * x) AS total FROM v WHERE x % 2 = 0;
```

E a quarta cabeça, a do SQL, nem menciona laço.

## A herança da máquina

O estilo imperativo é o mais antigo porque imita o processador: uma memória que se altera e instruções em sequência. O funcional vem de outro lugar, o **cálculo lambda**, criado por Alonzo Church nos anos 1930, antes de existir computador. Church e seu aluno Alan Turing chegaram, por caminhos opostos, à mesma conclusão sobre o que pode ser calculado. Os dois estilos têm exatamente o mesmo poder; o que muda é o que fica fácil.

## Linguagens de hoje misturam tudo

Python, JavaScript, Kotlin, C#, Rust e Swift são **multiparadigma**. A habilidade não é escolher um time, mas o estilo certo para cada trecho:

| Trecho do programa | Estilo que costuma ajudar |
|---|---|
| Transformar listas de dados | funcional |
| Coisas com identidade e regras próprias | objetos |
| Mexer em *hardware*, passo a passo | procedural |
| Buscar dados cruzados | SQL |
| Regras que se combinam, horários | lógico |

## Estado: o vilão discreto

O que mais separa os paradigmas é o tratamento do **estado**, os valores que mudam com o tempo. Quanto mais lugares podem mudar um valor, mais histórias possíveis você precisa imaginar ao ler o código. O procedural deixa mudar; os objetos escondem o estado atrás de métodos; o funcional evita mudar; o lógico nem fala disso.

?? Uma receita de bolo é imperativa ou declarativa? E uma foto do bolo pronto?
== A receita é imperativa: passos em ordem, com estado que muda (a massa).
== A foto é declarativa: diz como deve ficar, e quem cozinha descobre o resto. Repare no limite: ela só funciona se alguém **souber** cozinhar. Todo programa declarativo depende de um motor que conheça o caminho.

? Qual destas linguagens é principalmente declarativa?
+ SQL
- C
- Pascal
- Assembly
= Um SELECT descreve o resultado. O banco escolhe índices, ordem e laços.
? O que caracteriza o estilo imperativo?
+ Comandos em sequência que alteram o estado do programa
- Ausência de variáveis
- Regras lógicas declaradas sem uma ordem definida
- Uso obrigatório de classes
= Ele diz como fazer, passo a passo, mudando valores na memória.
? O que quer dizer uma linguagem ser multiparadigma?
+ Permite combinar estilos diferentes no mesmo programa
- Só funciona com várias linguagens ao mesmo tempo
- Roda em qualquer sistema
- Tem mais de um compilador
= Python, por exemplo, aceita laços, classes e funções como valores.

# Nomes, escopo e tempo de vida
> Escopo, Memória
Antes de comparar paradigmas a fundo, é preciso entender uma questão que atravessa todos: quando escrevo `x`, de qual `x` estou falando? E até quando ele existe?

## Escopo: onde o nome vale

O **escopo** de um nome é o trecho do programa em que ele pode ser usado. Quase todas as linguagens usam **escopo estático** (ou léxico): basta olhar o texto do programa, de dentro para fora.

```python rodar
x = "global"

def fora():
    x = "de fora"
    def dentro():
        return x
    return dentro()

print(fora())
print(x)
```

`dentro` não tem `x`, então procura em volta: acha o de `fora`. O global nem é cogitado.

```passos A procura do x
programa:  x = "global"
  fora:    x = "de fora"
    dentro:  return x  ?
> dentro tem um x? Não.
---
programa:  x = "global"
  fora:    x = "de fora"   <- achou
    dentro:  return x
> Sobe um nível no texto: fora tem. Para aqui.
```

No **escopo dinâmico**, raro hoje, a procura segue quem **chamou**, e não onde a função foi escrita. O mesmo código daria resultados diferentes conforme o chamador, o que torna impossível entender uma função isolada.

## Sombra

Quando um nome de dentro é igual a um de fora, ele o **esconde**. Não apaga: ao sair, o de fora volta. É legal, mas confunde quem lê. Alguns times proíbem.

## Bloco ou função?

Em Java, C e com `let` do JavaScript, a variável vale só dentro das chaves. Em Python e com o velho `var`, vale na função inteira.

```javascript rodar
function comVar() {
  const fs = [];
  for (var i = 0; i < 3; i++) fs.push(() => i);
  return fs.map((f) => f());
}
function comLet() {
  const fs = [];
  for (let i = 0; i < 3; i++) fs.push(() => i);
  return fs.map((f) => f());
}
console.log(comVar());
console.log(comLet());
```

Com `var`, existe **um** `i` para o laço todo; as três funções olham para ele, que terminou em 3. Com `let`, cada volta ganha o seu. Foi um dos motivos para criar o `let`.

## Tempo de vida: até quando existe

Escopo é sobre o **texto**; tempo de vida, sobre a **execução**. Existem três moradas:

- **Estática:** existe do começo ao fim do programa. Globais e constantes.
- **Pilha:** nasce na chamada da função e morre no retorno. Rápida e automática.
- **Heap:** nasce quando pedida e vive até ser devolvida, por você ou pelo coletor de lixo.

Os dois conceitos podem discordar. Uma variável `static` dentro de uma função em C tem escopo local, mas vive para sempre:

```c rodar
#include <stdio.h>

int total = 0;

int proximo() {
    total = total + 1;
    return total;
}

int main() {
    proximo();
    proximo();
    printf("terceira chamada: %d\n", proximo());
    return 0;
}
```

Aqui usamos uma global para o efeito aparecer. Com `static int total = 0;` dentro de `proximo`, o resultado seria o mesmo, e ninguém de fora poderia mexer no contador.

## Quando a vida passa do escopo

E se uma função devolve outra, que ainda usa uma variável local da primeira? A pilha já teria destruído a variável. As linguagens resolvem guardando-a no heap junto com a função. Isso é uma **closure**, assunto da próxima aula.

?? Em C, uma função cria `int v[10]` e devolve `v`. Por que é um erro grave?
== `v` mora na pilha e deixa de existir no retorno. O ponteiro devolvido aponta para um lugar que logo será usado por outra chamada. Pode parecer que funciona, até não funcionar.
== O certo é receber o vetor de quem chamou ou pedir espaço com `malloc` e combinar quem libera.

? No escopo estático, onde se procura uma variável que não é local?
+ No bloco que contém a função no texto do programa
- Na função que fez a chamada
- No bloco que chamou a função durante a execução
- No último arquivo aberto
= Basta ler o código de dentro para fora. Seguir quem chamou seria escopo dinâmico.
? Uma variável local comum, em C, é destruída quando
+ a função em que foi criada retorna
- o programa termina
- alguém chama free
- o coletor de lixo passa
= Ela mora na pilha, e o quadro inteiro da função é retirado no retorno.
? O que é sombreamento (shadowing)?
+ Um nome interno esconder outro igual de um escopo externo
- Apagar uma variável global
- Copiar uma variável para outra função
- Usar uma variável antes de criá-la
= A externa continua existindo e volta a ser vista ao sair do bloco.

# Funções como valores
> Funcional, Escopo
Um número pode ser guardado numa variável, passado para uma função e devolvido por ela. Em muitas linguagens, uma **função** também. Diz-se que são "cidadãs de primeira classe". Essa ideia pequena abre um mundo.

## Passar uma função

```python rodar
def aplicar(f, valores):
    saida = []
    for v in valores:
        saida.append(f(v))
    return saida

def dobro(x):
    return x * 2

print(aplicar(dobro, [1, 2, 3]))
print(aplicar(lambda x: x ** 2, [1, 2, 3]))
print(aplicar(len, ["sol", "robô", "pista"]))
```

`aplicar` separa duas coisas que viviam misturadas: **percorrer** a lista e **o que fazer** com cada item. Note `dobro` sem parênteses: com eles, você chamaria a função; sem eles, está entregando a própria função.

Uma função que recebe ou devolve outra se chama **de ordem superior**.

## Devolver uma função: closures

```python rodar
def multiplicador(fator):
    def f(x):
        return x * fator
    return f

triplo = multiplicador(3)
metade = multiplicador(0.5)
print(triplo(10), metade(10))
```

Quando `multiplicador(3)` termina, `fator` deveria sumir. Mas `triplo` ainda precisa dele, e o leva consigo. Uma função mais as variáveis de onde nasceu formam uma **closure** (fechamento).

```passos A mochila da closure
multiplicador(3)
   fator: 3
   f -> x * fator
> A função f nasce aqui dentro e enxerga fator.
---
triplo = f + { fator: 3 }
> multiplicador terminou, mas f saiu com fator na mochila.
---
metade = f + { fator: 0.5 }
> Outra chamada, outra mochila. As duas não se misturam.
```

## Objeto dos pobres, closure dos pobres

Uma closure pode guardar estado que muda. Compare com uma classe:

```javascript rodar
function criarConta(saldo) {
  return {
    depositar: (v) => (saldo += v),
    sacar: (v) => (v <= saldo ? (saldo -= v) : 'saldo insuficiente'),
  };
}

const c = criarConta(100);
console.log(c.sacar(30));
console.log(c.sacar(500));
console.log(c.depositar(5), c.saldo);
```

`saldo` não é acessível de fora: `c.saldo` dá `undefined`. É encapsulamento perfeito, sem a palavra `private`. Existe um ditado na área: objetos são as closures dos pobres, e closures são os objetos dos pobres. São duas vistas da mesma ideia: comportamento com dados grudados.

## Compor funções

Se `f` e `g` são funções, "primeiro f, depois g" também é.

```python rodar
def compor(*funcoes):
    def tudo(x):
        for f in funcoes:
            x = f(x)
        return x
    return tudo

limpar = compor(lambda s: s.strip(), lambda s: s.lower(), lambda s: s.replace(" ", "-"))
print(limpar("  Copa de Robótica 2027 "))
```

Peças pequenas, encaixadas como tubos. O terminal do Unix faz isso com `|` desde os anos 1970.

## Onde você já usa

- Ordenar por um critério: `sorted(alunos, key=...)`.
- Reagir a um clique: `botao.addEventListener('click', ...)`.
- Anotações do Python, `@cache`, que embrulham uma função em outra.
- Rotas de um servidor web: "quando pedirem /placar, chame esta função".

?? Em JavaScript, `lista.map(parseInt)` com `['10', '10', '10']` devolve `[10, NaN, 2]`. Por quê?
== `map` chama a função com três argumentos: item, posição e lista. `parseInt` aceita dois: texto e **base**. Então vira `parseInt('10', 0)`, `parseInt('10', 1)` e `parseInt('10', 2)`.
== Base 0 vira 10, base 1 não existe, e "10" em base 2 vale 2. A lição: ao passar uma função pronta, confira quantos argumentos ela vai receber.

? Como se define uma closure?
+ Uma função junto com as variáveis do lugar onde foi criada
- Uma função sem parâmetros
- Uma classe com um único método
- Um bloco de código que encerra o programa quando termina
= Ela continua enxergando essas variáveis mesmo depois de a função de fora ter terminado.
? Em sorted(alunos, key=nota), por que nota aparece sem parênteses?
+ Porque está sendo passada a própria função, para sorted chamar
- Porque é uma variável de texto
- Porque a função não recebe nenhum parâmetro quando é chamada
- É um erro de digitação
= Com parênteses, ela seria chamada ali mesmo, sem argumento, e o resultado é que seria passado.
? f = multiplicador(2) e g = multiplicador(5), como na aula. Quanto é f(g(3))?
+ 30
- 15
- 21
- 10
= g(3) = 15 e f(15) = 30. Cada closure tem o seu próprio fator.

# Programação funcional
> Funcional, Avaliação
No estilo funcional, um programa é uma grande expressão, feita de funções que recebem valores e devolvem valores, sem alterar nada pelo caminho. Parece uma restrição; na prática, é um alívio.

## Funções puras

Uma função é **pura** quando:

1. O resultado depende **só** dos parâmetros.
2. Ela não altera nada fora dela.

`dobro(x)` é pura. Ler a hora, sortear um número, gravar um arquivo ou mudar uma variável global não são.

O que se ganha? Testar é trivial: dê a entrada, confira a saída. Pode-se guardar o resultado e reaproveitar. Pode-se rodar mil em paralelo sem risco. E pode-se trocar a chamada pelo seu valor em qualquer lugar do código, o que se chama **transparência referencial**.

## Não mudar: criar outro

```python rodar
def aplicar_falta(equipe):
    nova = dict(equipe)
    nova["pontos"] = max(0, equipe["pontos"] - 5)
    nova["faltas"] = equipe["faltas"] + 1
    return nova

antes = {"nome": "Faísca", "pontos": 55, "faltas": 0}
depois = aplicar_falta(antes)
print(antes)
print(depois)
```

As duas versões existem. Um "desfazer" é só guardar a anterior. O React funciona assim: compara o estado velho com o novo para saber o que redesenhar.

E o desperdício de copiar? As linguagens funcionais compartilham as partes que não mudaram. Uma lista de um milhão de itens com um a mais na frente reaproveita o milhão inteiro.

## Os três cavaleiros: map, filter, reduce

- **map:** transforma cada item. Mesma quantidade.
- **filter:** escolhe alguns. Mesmos valores, quantidade menor ou igual.
- **reduce** (ou *fold*): combina todos em um só.

@funil

```javascript rodar
const partidas = [
  { equipe: 'Faísca', pontos: 30, valida: true },
  { equipe: 'Trovão', pontos: 45, valida: false },
  { equipe: 'Faísca', pontos: 25, valida: true },
  { equipe: 'Cometa', pontos: 40, valida: true },
];

const total = partidas
  .filter((p) => p.valida)
  .map((p) => p.pontos)
  .reduce((soma, p) => soma + p, 0);
console.log(total);

const porEquipe = partidas
  .filter((p) => p.valida)
  .reduce((r, p) => ({ ...r, [p.equipe]: (r[p.equipe] ?? 0) + p.pontos }), {});
console.log(porEquipe);
```

`reduce` é o mais geral: com ele se escrevem os outros dois. Leia assim: comece com `0`; para cada item, junte ao que já tem.

```passos reduce somando 30, 25, 40
soma = 0      [30, 25, 40]
> O valor inicial.
---
soma = 30     [25, 40]
> 0 + 30.
---
soma = 55     [40]
> 30 + 25.
---
soma = 95     []
> 55 + 40. Acabou a lista: é a resposta.
```

## Avaliação preguiçosa

Haskell só calcula o que for **realmente usado**. Dá para definir a lista infinita dos números primos e pedir os dez primeiros. Em Python, geradores trazem a mesma ideia; em C#, o LINQ; em Java, os *streams*.

```haskell
primos = crivo [2 ..]
  where crivo (p : xs) = p : crivo [x | x <- xs, x `mod` p /= 0]

take 10 primos   -- [2,3,5,7,11,13,17,19,23,29]
```

## E os efeitos?

Um programa sem efeito nenhum não serviria para nada: precisa ler, gravar, mostrar. A disciplina é **separar**: um núcleo puro, com todas as regras, e uma casca fina que conversa com o mundo. O núcleo se testa em milissegundos; a casca é tão simples que quase não há o que errar. É a ideia funcional mais fácil de levar para qualquer linguagem.

?? `sorted(v)` e `v.sort()` em Python ordenam. Qual é "funcional", e qual o risco da outra?
== `sorted` devolve uma lista nova e deixa a original em paz. `v.sort()` altera a própria lista e devolve `None`.
== O risco da segunda: outra parte do programa pode ter a mesma lista e contar com a ordem antiga. E escrever `v = v.sort()` deixa `v` valendo `None`, um erro clássico.

? Qual destas funções é pura?
+ Uma que devolve a soma de dois parâmetros
- Uma que devolve a hora atual
- Uma que grava um arquivo
- Uma que incrementa um contador global
= O resultado só depende da entrada, e nada fora dela muda.
? Uma lista tem 12 itens. Depois de map(f), quantos itens há?
+ 12
- Depende de f
- 1
- No máximo 12, conforme o filtro
= map transforma cada item, um para um. Quem muda a quantidade é filter.
? Quanto vale [2, 3, 4].reduce((a, x) => a * x, 1)?
+ 24
- 9
- 0
- 10
= 1 × 2 × 3 × 4. O valor inicial do produto é 1.

# Tipos: a rede de proteção
> Tipos, Conceitos
Um **tipo** diz quais valores são possíveis e o que se pode fazer com eles. Um bom sistema de tipos recusa programas errados antes que cheguem às pessoas. Esta aula separa ideias que costumam ser confundidas.

## Dois eixos independentes

**Quando** os tipos são conferidos?
- **Estática:** antes de rodar. Java, C, Rust, TypeScript.
- **Dinâmica:** durante a execução. Python, JavaScript, Ruby.

**Quão rigorosa** é a mistura?
- **Forte:** recusa combinações sem sentido. Python: `"3" + 4` é erro.
- **Fraca:** converte por conta própria. JavaScript: `"3" + 4` é `"34"`.

| | Forte | Fraca |
|---|---|---|
| **Estática** | Java, Rust, Haskell | C |
| **Dinâmica** | Python, Ruby | JavaScript, PHP |

Portanto, "Python não tem tipos" é falso, e "tipagem dinâmica" não significa "bagunça".

```python rodar
try:
    print("3" + 4)
except TypeError as e:
    print("Python recusa a mistura")
print(int("3") + 4, "3" + str(4))
```

```javascript rodar
console.log('3' + 4, '3' * 4, [] + {}, null + 1);
```

## Inferência

Estático não quer dizer escrever tipos em todo lugar. Compiladores modernos **deduzem**. Em Kotlin, `val nome = "Ana"` é um texto, e para sempre. Haskell deduz programas inteiros.

## Genéricos

Uma lista de quê? Antes dos genéricos, o Java guardava qualquer coisa e obrigava a converter na saída, com erro só durante a execução. Hoje, `List<Aluno>` só aceita alunos.

```typescript
function primeiro<T>(lista: T[]): T | undefined {
  return lista[0];
}

const n = primeiro([3, 5, 8]);       // n: number | undefined
const s = primeiro(['sol', 'lua']);  // s: string | undefined
```

`T` é uma variável cujo valor é um tipo. A função promete: o que entra é da mesma espécie do que sai.

## Tornar o impossível impossível

A melhor ideia desta aula. Um pedido na internet pode estar carregando, ter dado certo ou ter falhado. Muitos programas guardam três variáveis:

```typescript
// frágil: permite carregando = true com erro e dados ao mesmo tempo
let carregando: boolean;
let dados: Placar | null;
let erro: string | null;
```

São oito combinações, e só três fazem sentido. As outras cinco são defeitos esperando a vez. Um **tipo soma** permite exatamente as três:

```typescript
type Pedido =
  | { estado: 'carregando' }
  | { estado: 'pronto'; dados: Placar }
  | { estado: 'falhou'; erro: string };

function mostrar(p: Pedido): string {
  switch (p.estado) {
    case 'carregando': return 'Carregando…';
    case 'pronto': return `Pontos: ${p.dados.pontos}`;
    case 'falhou': return `Não deu certo: ${p.erro}`;
  }
}
```

Dentro do caso `'pronto'`, o compilador sabe que `dados` existe. Em `'falhou'`, sabe que não. Rust e Swift chamam de `enum`; Kotlin, de `sealed class`; Haskell, de tipo algébrico.

```passos Contando os estados possíveis
três variáveis soltas: 2 x 2 x 2 = 8 estados
> Um produto: cada variável multiplica as possibilidades.
---
válidos: carregando, pronto, falhou = 3
inválidos: 5
> Cinco situações que o programa aceita e que não deveriam existir.
---
tipo soma: 1 + 1 + 1 = 3 estados
> Uma soma: um de cada vez. O estado inválido nem pode ser escrito.
```

## Tipos provam o quê?

Provam a **ausência de certas categorias** de erro, nunca que o programa está certo. `media = soma * n` tem os tipos perfeitos e a conta errada. Tipos e testes se completam.

?? Uma função recebe `(largura: number, altura: number)`, e alguém a chama com os valores trocados. O compilador ajuda?
== Não: os dois são `number`. Uma saída é receber um objeto, `{ largura, altura }`, em que o nome aparece na chamada.
== Outra é criar tipos distintos para grandezas distintas. Em 1999, uma sonda da NASA se perdeu em Marte porque um programa entregava em libras-força o que o outro lia em newtons. Os dois eram "números".

? Python é uma linguagem de tipagem
+ dinâmica e forte
- estática e forte
- dinâmica e fraca
- sem tipos
= Os tipos são conferidos na execução (dinâmica), e misturas como texto + número são recusadas (forte).
? Para que servem os genéricos, como em List<Aluno>?
+ Reaproveitar o código para vários tipos, com conferência na compilação
- Aceitar valores de qualquer tipo, sem nenhuma conferência na compilação
- Deixar o programa sem tipos
- Criar listas de tamanho fixo
= O mesmo código serve a List<Aluno> e List<Robo>, e cada uma só aceita o que promete.
? Um tipo soma com três alternativas, sem dados extras, permite quantos estados?
+ 3
- 8
- 6
- 9
= Exatamente um de cada vez: 1 + 1 + 1. Três variáveis lógicas soltas dariam 2³ = 8.

# Programação lógica
> Lógico
E se programar fosse contar fatos, dar regras e depois perguntar? É a proposta de **Prolog**, criada em Marselha em 1972. Você não escreve passos nem funções: descreve um mundo, e a máquina deduz.

## Fatos, regras e perguntas

```prolog
% fatos
pai(joao, ana).
pai(joao, beto).
pai(beto, caio).
mae(ana, duda).

% regras: a cabeça vale SE o corpo valer
genitor(X, Y) :- pai(X, Y).
genitor(X, Y) :- mae(X, Y).
avo(X, Z) :- genitor(X, Y), genitor(Y, Z).

% pergunta
?- avo(joao, Quem).
Quem = duda ;
Quem = caio.
```

`:-` lê-se "se", a vírgula é "e", nomes com maiúscula são variáveis. Ninguém disse **como** procurar os netos.

E veja o que nenhum outro paradigma dá de graça: a mesma regra funciona ao contrário. `?- avo(Quem, caio).` responde `joao`. Uma relação não tem entrada nem saída fixas.

## Como ela pensa

Duas engrenagens:

- **Unificação:** fazer dois termos ficarem iguais, descobrindo quanto valem as variáveis. `pai(joao, Y)` unifica com `pai(joao, ana)` com Y = ana.
- **Retrocesso:** tente o primeiro fato que serve; se mais adiante falhar, volte e tente o próximo.

```passos ?- avo(joao, Z).
avo(joao, Z) :- genitor(joao, Y), genitor(Y, Z)
> A pergunta vira duas: de quem joão é genitor, e de quem essa pessoa é?
---
genitor(joao, Y):  Y = ana
genitor(ana, Z):   Z = duda      -> resposta 1
> Com Y = ana, há mae(ana, duda). Primeira resposta.
---
genitor(joao, Y):  volta, Y = beto
genitor(beto, Z):  Z = caio      -> resposta 2
> Pediram outra. Volta à última escolha e tenta o próximo fato.
---
genitor(joao, Y):  não há mais
> Esgotou: fim das respostas.
```

## Um motor lógico em poucas linhas

A mesma família em Python, com a busca escrita à mão. Compare com o Prolog, em que essa parte já vem pronta.

```python rodar
pai = [("joao", "ana"), ("joao", "beto"), ("beto", "caio")]
mae = [("ana", "duda")]
genitor = pai + mae

def avo(x=None, z=None):
    for (a, y) in genitor:
        for (y2, c) in genitor:
            if y == y2 and (x is None or x == a) and (z is None or z == c):
                yield a, c

print(list(avo(x="joao")))
print(list(avo(z="caio")))
```

## Restrições: o neto que trabalha

O herdeiro mais prático é a **programação por restrições**. Você declara variáveis, domínios e o que não pode acontecer; um resolvedor encontra os valores. É usada para montar horários de escola, escalas de hospital e rotas.

```python rodar
# cores para um mapa: vizinhos diferentes
vizinhos = [("SE", "AL"), ("SE", "BA"), ("AL", "BA"), ("AL", "PE"), ("BA", "PE")]
estados = ["SE", "AL", "BA", "PE"]

def resolver(cores, falta):
    if not falta:
        return cores
    e = falta[0]
    for cor in ["azul", "verde", "amarelo"]:
        ok = True
        for a, b in vizinhos:
            if (a == e and cores.get(b) == cor) or (b == e and cores.get(a) == cor):
                ok = False
        if ok:
            novo = dict(cores)
            novo[e] = cor
            r = resolver(novo, falta[1:])
            if r:
                return r
    return None

r = resolver({}, estados)
for e in estados:
    print(e, r[e])
```

## O mundo fechado

Para Prolog, o que não pode ser provado é **falso**. Se não há fato dizendo que Duda tem filhos, ela não tem. É a hipótese do mundo fechado, a mesma do banco de dados. Na vida real, "não sei" e "não" são respostas diferentes, e esquecer disso já causou muita decisão automática injusta.

## Onde vive hoje

Sistemas especialistas, verificação de *chips* e programas, regras de negócio, análise de código e consultas em grafos (Datalog). Poucas vagas pedem Prolog, mas quem passou por ela escreve regras com mais clareza.

?? Escreva em Prolog a regra "X e Y são irmãos". Que cuidado é preciso?
== `irmaos(X, Y) :- genitor(P, X), genitor(P, Y), X \= Y.`
== Sem `X \= Y`, a máquina concluiria que cada pessoa é irmã de si mesma, o que obedece à regra ao pé da letra. A lógica não tem bom senso: tudo precisa ser dito.

? Em Prolog, o que significa a(X) :- b(X), c(X).?
+ a vale para X se b e c valerem para X
- Execute b e depois devolva c
- a é igual a b ou c
- X recebe b mais c
= O sinal :- lê-se "se", e a vírgula, "e".
? O que é o retrocesso no Prolog?
+ Voltar à última escolha e tentar outra alternativa quando algo falha
- Desfazer o último comando digitado
- Executar o programa inteiro de trás para a frente, da última regra à primeira
- Apagar fatos da memória
= É assim que ele encontra todas as respostas, uma após a outra.
? O que diz a hipótese do mundo fechado?
+ O que não pode ser provado é considerado falso
- O programa não acessa a internet
- Todas as variáveis são globais
- Nenhum fato novo pode ser acrescentado
= É prático, mas confunde "não sei" com "não".

# Passagem de parâmetros
> Memória, Avaliação
Você passa uma variável para uma função, e ela a altera. A sua variável muda? A resposta depende da linguagem, e é a dúvida que mais gera erros silenciosos.

## Por valor

A função recebe uma **cópia**. O que ela fizer fica com ela. É assim com números em C, Java, Go e quase todas.

```java rodar
public class Main {
    static void aumentar(int n) {
        n = n + 10;
    }
    static void aumentarPrimeiro(int[] v) {
        v[0] = v[0] + 10;
    }
    public static void main(String[] args) {
        int x = 5;
        int[] v = {5, 6};
        aumentar(x);
        aumentarPrimeiro(v);
        System.out.println(x + " " + v[0]);
    }
}
```

`x` continua 5, mas `v[0]` virou 15. Java mudou de regra no meio do caminho? Não.

## Valor da referência

Em Java, Python e JavaScript, a variável de um objeto guarda uma **referência**, um endereço. A função recebe uma cópia desse endereço. Os dois papéis, o seu e o dela, levam à mesma casa.

- **Reformar a casa** (alterar o conteúdo): você vê.
- **Escrever outro endereço no papel dela** (atribuir): você não vê.

```python rodar
def reformar(lista):
    lista.append("nova")

def trocar(lista):
    lista = ["outra"]

casa = ["sala"]
reformar(casa)
print(casa)
trocar(casa)
print(casa)
```

```passos Por dentro de trocar()
casa  ----> ["sala", "nova"]
> Quem chama tem o endereço.
---
casa  ----> ["sala", "nova"]
lista ------^
> A função recebe uma cópia do endereço: dois nomes, uma lista.
---
casa  ----> ["sala", "nova"]
lista ----> ["outra"]
> lista = [...] faz só o nome local apontar para outro lugar. casa nem percebe.
```

O nome técnico é **passagem por compartilhamento**. Dizer que "Java passa objetos por referência" é impreciso: se fosse, `trocar` mudaria `casa`.

## Por referência

Aqui o parâmetro é um **apelido** da variável original. Atribuir a um é atribuir à outra. Existe em C++ (`&`), C# (`ref`) e PHP (`&`). Em C, imita-se com ponteiros.

```cpp
void trocar(int& a, int& b) {
    int t = a;
    a = b;
    b = t;
}

int x = 1, y = 2;
trocar(x, y);     // x = 2, y = 1
```

## Resumo

| Modo | Alterar o conteúdo aparece fora? | Atribuir aparece fora? |
|---|---|---|
| Valor | não | não |
| Compartilhamento | sim | não |
| Referência | sim | sim |

## Quando os argumentos são calculados

Quase toda linguagem calcula os argumentos **antes** de chamar: é a avaliação estrita. Haskell só calcula se precisar: é a preguiçosa. O curto-circuito de `and` e `or` é um pedacinho de preguiça em linguagens estritas.

```python rodar
def caro():
    print("calculei algo caro")
    return 42

def escolher(usar, valor):
    return valor if usar else 0

def escolher_preguicoso(usar, f):
    return f() if usar else 0

print(escolher(False, caro()))
print(escolher_preguicoso(False, caro))
```

Na primeira, o trabalho foi feito e jogado fora. Na segunda, passamos a **função**, e ela nunca foi chamada. É assim que bibliotecas de registro evitam montar mensagens que não serão gravadas.

## Boas práticas

- Se a função altera o que recebeu, que o nome diga: `ordenar_no_lugar`.
- Na dúvida, devolva algo novo em vez de alterar.
- Ao **guardar** uma lista recebida, faça uma cópia, ou alguém poderá mudá-la por fora.

?? Em C, uma função recebe uma `struct` com um vetor de 1.000 inteiros, por valor. O que isso custa?
== Copiam-se os 4.000 bytes a cada chamada, porque um vetor dentro de uma struct vai junto com ela. Passe um ponteiro, com `const` se for só leitura.
== Curiosidade: um vetor sozinho, como parâmetro, vira ponteiro e não é copiado. A regra de C para vetores é uma exceção.

? Em Python, def f(v): v = [9]. Após x = [1] e f(x), quanto vale x?
+ [1]
- [9]
- [1, 9]
- None
= A atribuição só redireciona o nome local. Se fosse v.append(9), x seria [1, 9].
? Em qual linguagem uma função pode trocar dois inteiros de quem chamou usando parâmetros com &?
+ C++
- Java
- Python
- JavaScript
= Com int& o parâmetro é um apelido da variável original.
? Em que consiste a avaliação preguiçosa?
+ Calcular um valor apenas quando ele for realmente usado
- Executar o programa mais devagar para poupar energia
- Calcular todos os argumentos antes da chamada
- Repetir um cálculo até acertar
= O curto-circuito de and e or é um exemplo presente em quase toda linguagem.

# Memória e coleta de lixo
> Memória, Execução
Criar objetos é fácil. Saber quando jogá-los fora é um dos problemas mais difíceis das linguagens. Se for cedo demais, o programa lê lixo; se for tarde demais, a memória acaba.

## Pilha e heap

```texto
PILHA (automática)              HEAP (dinâmica)
+----------------+
| f: x = 5       |
|    lista: •----|-----------> [ 10, 20, 30 ]
+----------------+
| main: nome: •--|-----------> "Faísca"
+----------------+              { esquecido }
```

A pilha se limpa sozinha: quando `f` retorna, seu quadro sai. No heap, os objetos podem viver mais que a função que os criou. O problema é decidir quando `{ esquecido }`, ao qual ninguém aponta, deve ser recolhido.

## Quatro respostas

**1. Manual (C).** Você chama `free`. Erros típicos: esquecer, liberar duas vezes, usar depois de liberar.

**2. Contagem de referências (Python, Swift).** Cada objeto sabe quantos apontam para ele. Chegou a zero, some na hora.

```python rodar
class No:
    def __init__(self, nome):
        self.nome = nome
        self.outro = None

contagem = {"A": 0, "B": 0}
def liga(alvo):
    contagem[alvo] += 1
def desliga(alvo):
    contagem[alvo] -= 1

liga("A")
liga("B")
liga("B")
liga("A")
print("com variáveis e ciclo:", contagem)
desliga("A")
desliga("B")
print("sem variáveis:", contagem)
```

A simulação mostra o ponto fraco: A e B apontam um para o outro. As variáveis sumiram, mas cada um ainda conta 1. Um **ciclo** nunca chega a zero. O Python tem, por isso, um segundo coletor que procura ciclos; em Swift, usa-se `weak`.

**3. Rastreamento (Java, Go, JavaScript, C#).** De tempos em tempos, o coletor parte das **raízes** (variáveis locais e globais) e segue todas as setas. O que não foi alcançado é lixo.

```passos Marcar e varrer
raiz -> A -> B
        C -> D
        D -> C
> Há quatro objetos no heap. C e D apontam um para o outro, mas nada de fora chega até eles.
---
raiz -> [A] -> B
        C -> D
        D -> C
> Marca o que a raiz alcança: A.
---
raiz -> [A] -> [B]
        C -> D
        D -> C
> De A chega-se a B. Marca.
---
raiz -> [A] -> [B]
> C e D não foram marcados: são varridos juntos. O ciclo não engana este método.
```

**4. Posse (Rust).** O compilador sabe quem é o dono de cada valor e insere a liberação no lugar certo. Sem coletor e sem esquecimento, ao preço de regras mais rígidas.

## Gerações

Observou-se que **a maioria dos objetos morre jovem**: textos temporários, resultados intermediários. Os coletores modernos separam uma área para os recém-nascidos, que é limpa com frequência e muito rápido. Quem sobrevive a algumas limpezas é promovido a uma área visitada raramente.

## Vazamento com coletor?

Sim, acontece. O coletor só recolhe o que é **inalcançável**. Se você guarda numa lista global tudo o que já passou, nada ali é lixo para ele, embora seja para você. Causas comuns:

- *Cache* sem limite.
- Observadores que nunca se retiram.
- Uma closure guardada que segura um objeto enorme.

O sintoma é a memória que sobe devagar por dias, até o programa cair. Ferramentas mostram um retrato do heap: compare dois e veja o que só cresce.

## Qual escolher?

| Método | Força | Fraqueza |
|---|---|---|
| Manual | controle, sem pausas | erros graves |
| Contagem | libera na hora | ciclos, custo a cada atribuição |
| Rastreamento | lida com ciclos | pausas, usa mais memória |
| Posse | seguro e sem pausas | aprendizado difícil |

?? Um jogo em C# engasga a cada poucos segundos. O perfil mostra o coletor de lixo. O que fazer, sem trocar de linguagem?
== Criar menos lixo. Em vez de fazer um objeto novo para cada tiro, mantenha um conjunto fixo e reaproveite: um *pool*.
== Evite também criar textos e listas dentro do trecho que roda a cada quadro. Coletor sem lixo para recolher não pausa.

? Por que a contagem de referências sozinha não recolhe dois objetos que apontam um para o outro?
+ A contagem de cada um nunca chega a zero
- Eles ficam na pilha
- O contador só vai até 1
- Objetos em ciclo são sempre úteis
= Cada um mantém o outro vivo. Um coletor por rastreamento resolve, pois parte das raízes.
? Num coletor por rastreamento, o que é considerado lixo?
+ O que não pode ser alcançado a partir das raízes
- O que não é usado há 10 minutos
- Os objetos maiores que 1 MB
- Os objetos criados primeiro
= Raízes são as variáveis vivas. Sem um caminho até lá, o programa nunca mais poderá usar o objeto.
? Como um programa em Java pode vazar memória?
+ Guardando para sempre referências a objetos de que não precisa mais
- Esquecendo de chamar free
- Usando muitas classes
- Não pode: o coletor de lixo impede qualquer tipo de vazamento
= Para o coletor, o que é alcançável está em uso, mesmo que ninguém vá olhar de novo.

# Concorrência em cada paradigma
> Execução, Memória
Um processador tem hoje vários núcleos. Aproveitá-los exige fazer coisas ao mesmo tempo, e aí as diferenças entre paradigmas deixam de ser questão de gosto.

## O problema: estado compartilhado

Duas pessoas somam 1 ao mesmo contador. Parece inofensivo, mas `total = total + 1` são três passos: ler, somar, gravar.

```passos A atualização perdida
total = 10
A: leu 10
> A lê o valor.
---
total = 10
A: leu 10          B: leu 10
> Antes de A gravar, B também lê 10.
---
total = 11
A: gravou 11       B: leu 10
> A grava 11.
---
total = 11
A: gravou 11       B: gravou 11
> B grava 10 + 1 = 11. Duas somas, e o total só subiu 1.
```

Isso é uma **condição de corrida**. O pior dela é ser rara: pode passar em mil testes e aparecer na véspera da entrega.

Podemos imitar o entrelaçamento com geradores, em que cada `yield` é um ponto de troca:

```python rodar
total = 10

def somar_um():
    global total
    lido = total
    yield
    total = lido + 1

a, b = somar_um(), somar_um()
next(a)
next(b)
for tarefa in (a, b):
    for _ in tarefa:
        pass
print("esperado 12, deu", total)
```

## Quatro saídas

**1. Trancar (imperativo e objetos).** Uma **trava** (*mutex*) garante um por vez no trecho crítico. É simples de entender e difícil de acertar em grande escala: esquecer uma trava traz a corrida de volta; pegar duas em ordens diferentes pode travar tudo.

```java
private final Object trava = new Object();
private int total;

void somar() {
    synchronized (trava) {
        total++;
    }
}
```

**2. Não mudar nada (funcional).** Se os dados são imutáveis, não há o que disputar. Mil *threads* podem ler a mesma lista à vontade. Dividir um `map` entre 8 núcleos é seguro porque a função é pura. É a base de ferramentas como o Spark.

**3. Não dividir, conversar (mensagens).** Cada parte tem seu próprio estado, e ninguém mais toca nele. Para pedir algo, manda-se uma mensagem. Em Go, por canais. Em Erlang e Elixir, por **atores**: milhões de processos leves, cada um com sua caixa de entrada. O WhatsApp foi construído em Erlang.

**4. Uma linha só, sem esperar parado (eventos).** JavaScript não tem corrida entre *threads* no código comum, pois só uma trabalha. Enquanto espera a rede, atende outra coisa. Ótimo para esperar muito; ruim para calcular muito.

## Concorrência não é paralelismo

- **Concorrência** é lidar com várias coisas em andamento: um cozinheiro que cuida de três panelas.
- **Paralelismo** é fazer várias ao mesmo instante: três cozinheiros.

Um servidor web é concorrente até com um núcleo. Multiplicar matrizes pede paralelismo.

## Qual usar?

| Tarefa | Boa escolha |
|---|---|
| Milhares de conexões esperando rede | eventos, `async`, goroutines |
| Contas pesadas sobre muitos dados | funções puras em paralelo |
| Partes independentes que cooperam | mensagens, atores |
| Estrutura pequena e muito disputada | trava bem delimitada |

Uma regra que serve para todos: **compartilhe o mínimo e mude menos ainda**.

?? Se uma função é pura, por que o compilador pode executar `f(a) + f(b)` em qualquer ordem, ou até ao mesmo tempo?
== Porque nenhuma das chamadas altera algo que a outra veja. O resultado não depende da ordem.
== Se `f` imprimisse na tela ou mudasse uma global, a ordem seria observável, e a troca mudaria o programa.

? Duas threads disputam o mesmo dado. O que caracteriza a condição de corrida?
+ O resultado depende da ordem em que as tarefas se intercalam
- Duas tarefas terminando ao mesmo tempo
- Um laço que executa rápido demais
- Uma disputa entre dois processadores de marcas diferentes
= Como a ordem varia, o erro aparece de vez em quando, o que o torna difícil de achar.
? Por que dados imutáveis facilitam o paralelismo?
+ Ninguém os altera, então podem ser lidos por todos sem travas
- Ocupam menos memória
- São copiados para cada núcleo pelo processador
- Só uma thread pode acessá-los
= Só existe disputa quando alguém escreve.
? No modelo de atores, como uma parte altera o estado de outra?
+ Enviando uma mensagem, que a dona do estado processa
- Escrevendo direto na memória dela
- Usando uma variável global
- Trancando um mutex dela
= Cada ator é o único a tocar no próprio estado. Os outros só podem pedir.

# Criar a sua própria linguagem
> Conceitos, Avaliação, Execução
A melhor forma de entender linguagens é fazer uma. Nesta última aula, você vai construir um interpretador pequeno e ver, no seu próprio código, onde moram escopo, funções e avaliação.

## O plano

Nossa linguagem se escreve com listas do Python, para pularmos a parte de ler texto (isso é assunto de Compiladores). Uma expressão pode ser:

- um número: vale ele mesmo;
- um texto: é o nome de uma variável;
- uma lista: a primeira posição diz o que fazer.

`["+", 1, ["*", 2, 3]]` é 1 + 2 × 3. É o jeito da Lisp, de 1958, a segunda linguagem de alto nível mais antiga ainda em uso.

## Primeira versão: contas e variáveis

```python rodar
def avaliar(e, amb):
    if isinstance(e, (int, float)):
        return e
    if isinstance(e, str):
        return amb[e]
    op = e[0]
    if op == "+":
        return avaliar(e[1], amb) + avaliar(e[2], amb)
    if op == "*":
        return avaliar(e[1], amb) * avaliar(e[2], amb)
    raise ValueError("não conheço " + str(op))

print(avaliar(["+", 1, ["*", 2, "x"]], {"x": 10}))
```

Dez linhas, e já é um interpretador. `amb`, o **ambiente**, liga nomes a valores. A recursão segue a forma da expressão: para somar, avalie os dois lados.

```passos avaliar(["+", 1, ["*", 2, "x"]])
       +
      / \
     1   *
        / \
       2   x
> A lista é uma árvore disfarçada.
---
       +
      / \
     1   *
        / \
       2   10
> x é procurado no ambiente: 10.
---
       +
      / \
     1   20
> 2 × 10.
---
       21
> 1 + 20.
```

## Segunda versão: decisões, funções e escopo

```python rodar
def avaliar(e, amb):
    if isinstance(e, (int, float)):
        return e
    if isinstance(e, str):
        while amb is not None:
            nomes, amb_de_fora = amb
            if e in nomes:
                return nomes[e]
            amb = amb_de_fora
        raise NameError(e)
    op = e[0]
    if op == "se":
        return avaliar(e[2] if avaliar(e[1], amb) else e[3], amb)
    if op == "seja":
        amb[0][e[1]] = avaliar(e[2], amb)
        return None
    if op == "funcao":
        parametros, corpo = e[1], e[2]
        def chamada(*args):
            return avaliar(corpo, (dict(zip(parametros, args)), amb))
        return chamada
    f = avaliar(op, amb)
    return f(*[avaliar(a, amb) for a in e[1:]])

basicas = {
    "+": lambda a, b: a + b,
    "-": lambda a, b: a - b,
    "*": lambda a, b: a * b,
    "<": lambda a, b: a < b,
}
amb = ({}, (basicas, None))

avaliar(["seja", "fat", ["funcao", ["n"],
         ["se", ["<", "n", 2], 1, ["*", "n", ["fat", ["-", "n", 1]]]]]], amb)
print("fatorial de 6:", avaliar(["fat", 6], amb))

avaliar(["seja", "mult", ["funcao", ["k"], ["funcao", ["x"], ["*", "k", "x"]]]], amb)
avaliar(["seja", "triplo", ["mult", 3]], amb)
print("closure:", avaliar(["triplo", 14], amb))
```

Nossa linguagem tem recursão e closures. Agora procure, no código, as ideias da matéria:

- **Escopo estático:** a função guarda `amb`, o ambiente de onde **nasceu**, e a chamada cria um novo pendurado nele. Trocar pelo ambiente de quem chama daria escopo dinâmico. Uma palavra de diferença.
- **Closure:** é o par (função, `amb`). Não precisou de nada especial.
- **"se" não pode ser função comum:** as funções recebem os argumentos já calculados. Se `se` fosse uma, os dois lados seriam avaliados, e o fatorial nunca pararia.
- **Avaliação estrita:** a última linha calcula todos os argumentos antes de chamar.

## Quando isso é útil de verdade

Pequenas linguagens estão em todo lugar: fórmulas de planilha, filtros de busca, regras de um jogo, arquivos de configuração. São as **linguagens de domínio específico** (DSL). Os códigos em C e Java destas aulas rodam num interpretador feito para este site, com a mesma estrutura do que você acabou de ler, só que com mais casos.

Antes de criar uma, pergunte se uma biblioteca bem desenhada na linguagem que você já usa não resolveria. Toda linguagem nova precisa de documentação, mensagens de erro e gente que a entenda.

## Onde continuar

Acrescente um operador, depois `e` e `ou` com curto-circuito, depois listas. Em Compiladores, você aprende a ler texto de verdade e a gerar código. Em Teoria da computação, descobre que a sua linguagem, com funções e recursão, já consegue calcular tudo o que qualquer outra consegue.

?? Como acrescentar `["e", a, b]` com curto-circuito ao interpretador?
== `if op == "e": return avaliar(e[1], amb) and avaliar(e[2], amb)`, junto do `se`, antes da chamada comum.
== O `and` do Python só avalia o segundo lado se for preciso, e nossa linguagem herda isso. Se "e" fosse uma função em `basicas`, os dois lados seriam sempre calculados.

? No interpretador, o que é o ambiente?
+ A ligação entre nomes e valores, com acesso ao escopo de fora
- O computador e o sistema operacional em que o programa roda
- A lista de operações matemáticas
- O texto do programa
= Procurar uma variável é olhar o ambiente atual e, se não achar, subir para o de fora.
? Por que "se" não pode ser uma função comum em uma linguagem de avaliação estrita?
+ Os dois ramos seriam calculados antes da chamada
- Funções não aceitam três argumentos
- Funções não devolvem valores
- O nome "se" é reservado pelo Python
= Só um dos ramos deve ser avaliado. Em uma recursão, calcular os dois impediria a parada.
? O que é uma linguagem de domínio específico?
+ Uma linguagem pequena, feita para um tipo de tarefa
- Uma linguagem que só roda em um país
- Uma versão antiga de outra linguagem
- Uma linguagem sem documentação
= Fórmulas de planilha e SQL são exemplos: fazem uma coisa, e a fazem bem.
