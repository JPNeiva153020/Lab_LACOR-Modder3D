mercado: Poucos vão escrever um compilador de C, e muitos vão criar um leitor de arquivos, uma linguagem de regras ou um conversor de código. Quem entende compiladores entende mensagens de erro, desempenho e ferramentas.
referencias:
- Aho, Lam, Sethi e Ullman. **Compiladores: princípios, técnicas e ferramentas**. O famoso "livro do dragão".
- Robert Nystrom. [Crafting Interpreters](https://craftinginterpreters.com/). Gratuito na internet, delicioso de ler, constrói duas linguagens inteiras (em inglês).
- Keith Cooper e Linda Torczon. **Construindo compiladores**.
- [Compiler Explorer](https://godbolt.org/). Escreva C e veja o assembly ao lado, na hora.
- [Tutorial do LLVM](https://llvm.org/docs/tutorial/), para gerar código de verdade.

# De texto a máquina
> Fases, Conceitos
O processador só entende números. Você escreve `velocidade = base * 2`. Entre os dois há um programa notável, que lê, entende, melhora e traduz: o **compilador**. Em 1957, o primeiro compilador de Fortran custou 18 anos de trabalho somados. Aqui, você vai fazer um pequeno em dez aulas.

## Compilar ou interpretar?

- **Compilador:** traduz tudo antes e entrega um programa pronto. C, Rust, Go.
- **Interpretador:** lê e executa na hora. Shell, muitas linguagens de regras.
- **Meio do caminho:** traduz para um código de uma máquina **virtual** e o interpreta. Python, Java.
- **JIT** (*just in time*): começa interpretando, percebe o que se repete e compila aquilo durante a execução. JavaScript, Java.

Como traduzir um livro: entregar a edição traduzida, traduzir ao vivo, ou ir traduzindo e guardando os trechos mais pedidos.

## As fases

```passos O caminho de uma linha
texto:      velocidade = base * 2
> Para a máquina, uma fila de letras.
---
léxico:     [nome velocidade] [=] [nome base] [*] [número 2]
> Junta letras em palavras, os TOKENS. Joga fora espaços e comentários.
---
sintático:      (=)
              /     \
     velocidade     (*)
                   /   \
                base    2
> Descobre a ESTRUTURA: uma árvore.
---
semântico:  base existe? é número? velocidade aceita número?
> Confere o SENTIDO. "Ideias verdes dormem" tem sintaxe perfeita e sentido nenhum.
---
intermediário:   t1 = base * 2 ; velocidade = t1
> Um código simples, que ainda não é de nenhum processador.
---
otimização:      t1 = base << 1
> Dobrar é deslocar os bits. Mais barato.
---
geração:         LDR r0, [base]   LSL r0, r0, #1   STR r0, [velocidade]
> Instruções de um processador real, neste caso um ARM.
```

As três primeiras formam a **frente** e dependem da linguagem. As últimas são o **fundo** e dependem da máquina. No meio, o código intermediário é um tradutor universal: com ele, 10 linguagens e 5 processadores exigem 15 peças, e não 50. É o segredo do **LLVM**, usado por Clang, Rust e Swift.

```python rodar
for linguagens, maquinas in [(3, 2), (10, 5), (20, 10)]:
    print("%2d linguagens, %2d máquinas: %3d tradutores diretos, ou %2d peças com um meio comum" % (linguagens, maquinas, linguagens * maquinas, linguagens + maquinas))
```

## Fazendo os quatro em uma linha

Para quebrar o mistério, um "compilador" de uma expressão. Cada linha é uma fase:

```python rodar
def compilar(texto):
    tokens = texto.split()                                   # léxico
    alvo, igual, a, op, b = tokens                           # sintático: só aceita  x = a op b
    if igual != "=" or op not in "+-*": raise ValueError("sintaxe")
    nomes = {"+": "SOMA", "-": "SUB", "*": "MULT"}
    if b.isdigit() and op == "*" and int(b) == 2:            # otimização
        return ["CARREGA " + a, "DESLOCA 1", "GUARDA " + alvo]
    return ["CARREGA " + a, nomes[op] + " " + b, "GUARDA " + alvo]   # geração
print(compilar("velocidade = base * 2"))
print(compilar("total = a + b"))
```

Nas próximas aulas, cada linha dessas vira uma peça de verdade.

## Os amigos do compilador

- **Pré-processador:** no C, copia os `#include` e troca os `#define`.
- **Montador** (*assembler*): transforma assembly em números.
- **Ligador** (*linker*): junta vários arquivos e bibliotecas em um só.
- **Carregador:** o sistema operacional põe o programa na memória e o inicia.

## Quem compila o compilador?

O compilador de C é escrito em C. Como começou? Com um pequeno, feito em outra linguagem, que compilou um maior, que compilou a si mesmo. Chama-se *bootstrapping*. Ken Thompson usou isso em 1984 para um alerta famoso: um compilador adulterado pode inserir uma porta secreta sem que ela apareça em **nenhum** código-fonte.

?? Python é interpretado ou compilado?
== Os dois. O CPython compila para um código de bytes (os arquivos `.pyc`) e interpreta esse código.
== "Compilada" ou "interpretada" descreve a **implementação**, e não a linguagem. Existem compiladores de Python e interpretadores de C.

? Qual fase transforma letras em tokens?
+ Análise léxica
- Análise sintática
- Otimização
- Geração de código
= Ela junta letras em palavras com significado, como nomes, números e operadores.
? Qual a vantagem de um código intermediário comum?
+ Separa a linguagem da máquina e evita um tradutor para cada par
- Dispensa a análise léxica
- Deixa o programa sem erros
- É executado diretamente por qualquer processador, sem nenhuma tradução
= Cada linguagem precisa só de uma frente, e cada máquina, de um fundo.
? O que faz um compilador JIT?
+ Compila durante a execução as partes mais usadas
- Compila tudo antes da entrega
- Apenas corrige erros de sintaxe
- Traduz o programa para o português
= Ele junta o começo rápido do interpretador com a velocidade do código nativo.

# Análise léxica
> Análise léxica, Expressões
"velocidade=base*2//dobro". Você enxerga palavras. O computador vê 24 letras sem fronteira. O **analisador léxico** faz o que seu olho fez sem perceber.

## Tokens

Cada token tem um **tipo** e o texto original, o **lexema**. E guarda a **posição**, para que um erro aponte a linha certa.

| Tipo | Exemplo | Regra |
|---|---|---|
| número | `42`, `3.14` | `\d+(\.\d+)?` |
| nome | `base`, `x1` | `[a-z_]\w*` |
| palavra reservada | `se`, `enquanto` | lista fixa |
| operador | `+`, `==`, `<=` | lista fixa |
| texto | `"oi"` | `"[^"]*"` |

As regras são expressões regulares e, portanto, o analisador é um **autômato finito**. Teoria da Computação em ação.

## Duas regras de desempate

1. **O mais longo vence.** `<=` é um token, e não `<` seguido de `=`. `seguro` é um nome, e não a palavra `se` com sobras.
2. **Empatou, vale a ordem.** `se` combina com "nome" e com "reservada". Ganha a reservada.

```passos Lendo  se x<=10
[s]e x<=10     estado: nome
> Uma letra: pode ser nome ou palavra reservada.
---
[se] x<=10     o espaço encerra: "se" está na lista -> RESERVADA se
> Só no fim da palavra se decide.
---
se [x]<=10     -> NOME x
> O sinal < não faz parte de um nome.
---
se x[<]=10     estado: menor. O próximo é "="?
> É preciso espiar uma letra adiante (lookahead).
---
se x[<=]10     -> OPERADOR <=
> O mais longo venceu.
---
se x<=[10]     -> NÚMERO 10,  FIM
> Quatro tokens, mais o marcador de fim.
```

## Escrevendo um

Este vai servir a todo o curso. Nossa linguagem se chama **Gota**:

```javascript rodar
const RESERVADAS = new Set(["se", "senao", "enquanto", "mostre", "funcao", "devolva"]);
function lexico(fonte) {
  const regra = /(?<espaco>[ \t]+|#.*)|(?<linha>\n)|(?<numero>\d+(?:\.\d+)?)|(?<nome>[a-zA-Z_]\w*)|(?<texto>"[^"\n]*")|(?<op><=|>=|==|!=|[-+*\/%<>=(){},;])/y;
  const tokens = [];
  let linha = 1, inicio = 0;
  while (regra.lastIndex < fonte.length) {
    const pos = regra.lastIndex, m = regra.exec(fonte);
    if (!m) throw new Error(`linha ${linha}, coluna ${pos - inicio + 1}: não entendi "${fonte[pos]}"`);
    const g = m.groups;
    if (g.linha) { linha++; inicio = regra.lastIndex; continue; }
    if (g.espaco !== undefined) continue;
    let tipo = Object.keys(g).find((k) => g[k] !== undefined);
    if (tipo === "nome" && RESERVADAS.has(m[0])) tipo = "reservada";
    tokens.push({ tipo, texto: m[0], linha, coluna: pos - inicio + 1 });
  }
  return tokens;
}
console.log(lexico("se x<=10 { seguro = 1.5 } # teste").map((t) => `${t.tipo}:${t.texto}`).join("  "));
for (const ruim of ["a = 5 $ 2", "a = 1\nb = @"]) {
  try { lexico(ruim); } catch (e) { console.log("erro,", e.message); }
}
```

A letra `y` no fim da expressão manda combinar **exatamente** na posição atual, sem pular nada.

## Detalhes do mundo real

- **Indentação:** no Python, o espaço no começo da linha importa. O analisador mantém uma pilha de recuos e cria tokens "entrou" e "saiu".
- **Comentários e textos:** `"isto # não é comentário"`. O estado da leitura importa.
- **Acentos:** aceitar `média` como nome exige as tabelas do Unicode.
- **Velocidade:** é a única fase que toca **cada letra** do arquivo. Compiladores famosos têm um analisador escrito à mão.

Geradores como **Lex** e **Flex** recebem as regras e escrevem o autômato por você.

## Não é só para compiladores

O colorido do seu editor é um analisador léxico. O leitor de JSON, também. E os modelos de linguagem começam quebrando o texto em tokens, com regras aprendidas dos dados.

?? O que um analisador léxico faz com `x = = 5` (dois sinais separados)? É erro dele?
== Produz `x`, `=`, `=`, `5`, sem reclamar. Cada pedaço é válido sozinho.
== O erro é de **estrutura**, e quem percebe é a fase seguinte. Cada fase só vê o seu tipo de problema.

? Por que "<=" vira um só token, e não dois?
+ Vale a regra do lexema mais longo
- Porque "=" não existe sozinho
- Porque o programador colocou espaço
- Por sorteio
= O analisador espia a letra seguinte antes de decidir.
? As regras de um analisador léxico são descritas por
+ expressões regulares
- gramáticas sensíveis ao contexto
- máquinas de Turing
- tabelas do banco de dados
= Por isso ele pode ser um autômato finito, muito rápido.
? Por que guardar a linha e a coluna de cada token?
+ Para que as mensagens de erro apontem o lugar certo
- Para executar mais rápido
- Para ordenar os tokens
- Para que o processador execute as linhas na ordem certa
= Uma boa mensagem de erro começa com a posição exata.

# Análise sintática
> Análise sintática, Expressões
`2 + 3 * 4`. Cinco tokens em fila. Mas a conta não é uma fila: a multiplicação vem antes. O **analisador sintático** (*parser*) descobre a estrutura escondida e a mostra em forma de árvore.

@tokens

## A gramática manda

```text
expr   → termo { ("+" | "-") termo }
termo  → fator { ("*" | "/") fator }
fator  → NÚMERO | NOME | "(" expr ")" | "-" fator
```

As chaves significam "zero ou mais vezes". O que tem maior precedência fica mais **fundo**.

## Descida recursiva

A técnica mais bonita da matéria: **cada regra vira uma função**. A gramática é, quase letra por letra, o programa.

```javascript rodar
function analisar(fonte) {
  const t = fonte.match(/\d+(?:\.\d+)?|[a-z]\w*|[-+*\/()]/g) ?? [];
  let i = 0;
  const e = (...ops) => ops.includes(t[i]);
  function expr() {
    let n = termo();
    while (e("+", "-")) n = { op: t[i++], a: n, b: termo() };
    return n;
  }
  function termo() {
    let n = fator();
    while (e("*", "/")) n = { op: t[i++], a: n, b: fator() };
    return n;
  }
  function fator() {
    if (e("-")) { i++; return { op: "neg", a: fator() }; }
    if (e("(")) {
      i++; const n = expr();
      if (!e(")")) throw new Error(`esperava ")" e achei ${t[i] ?? "o fim"}`);
      i++; return n;
    }
    if (t[i] === undefined || /^[-+*\/)]$/.test(t[i])) throw new Error(`esperava um número e achei ${t[i] ?? "o fim"}`);
    return /^\d/.test(t[i]) ? { num: Number(t[i++]) } : { nome: t[i++] };
  }
  const arvore = expr();
  if (i < t.length) throw new Error(`sobrou "${t[i]}"`);
  return arvore;
}
const desenho = (n) => n.op === "neg" ? `(-${desenho(n.a)})` : n.op ? `(${desenho(n.a)} ${n.op} ${desenho(n.b)})` : String(n.num ?? n.nome);
for (const x of ["2 + 3 * 4", "8 - 3 - 2", "-(a + 1) * b", "2 + * 3", "(1 + 2"]) {
  try { console.log(x.padEnd(14), "=>", desenho(analisar(x))); } catch (erro) { console.log(x.padEnd(14), "=> erro:", erro.message); }
}
```

O laço `while` faz `8 - 3 - 2` agrupar à **esquerda**, como deve ser.

```passos Lendo 2 + 3 * 4 por dentro
expr chama termo, que chama fator: lê 2
> Desce até o fundo.
---
termo: o próximo é "*" ou "/"? Não, é "+". Devolve 2
> termo não sabe o que fazer com "+". Sobe.
---
expr: é "+"! Consome e chama termo
> O lado direito da soma é um TERMO inteiro.
---
termo chama fator: 3. O próximo é "*"! chama fator: 4. Devolve (3 * 4)
> A multiplicação foi montada antes de voltar à soma.
---
expr devolve (2 + (3 * 4))
> A precedência saiu da estrutura das funções. Ninguém escreveu "* vem antes".
```

## A árvore que fica

A árvore completa teria parênteses, pontos e vírgulas. A **árvore sintática abstrata** (AST) guarda só o essencial. É com ela que trabalham as fases seguintes, os formatadores (Prettier), os verificadores (ESLint) e os editores que renomeiam uma variável no projeto todo.

## Descendente e ascendente

- **Descendente** (LL, descida recursiva): do todo para as partes. Fácil de escrever à mão. Não aceita regras como `E → E + T`, que se chamariam para sempre (**recursão à esquerda**); por isso usamos o laço.
- **Ascendente** (LR): das partes para o todo. Empilha tokens e, quando o topo forma uma regra, **reduz**. Aceita mais gramáticas, e costuma ser gerado por ferramentas como Yacc e Bison.

GCC, Clang, Go e V8 usam descida recursiva à mão. Um motivo: as **mensagens de erro** ficam melhores.

## Não pare no primeiro erro

Quem escreve quer ver todos os erros de uma vez. No **modo pânico**, o analisador, ao tropeçar, pula até um ponto seguro (um `;` ou `}`) e continua. O cuidado é não inventar vinte erros falsos por causa de um só.

?? Acrescente potência (`2 ^ 3 ^ 2`), que agrupa à **direita** e vem antes da multiplicação. Que função muda?
== Crie `potencia → fator [ "^" potencia ]`, chamada por `termo` no lugar de `fator`.
== Ela chama **a si mesma** à direita, em vez de usar laço, e assim `2 ^ 3 ^ 2` vira `2 ^ (3 ^ 2)` = 512.

? O que produz o analisador sintático?
+ Uma árvore com a estrutura do programa
- Uma lista de letras
- Código de máquina
- Uma tabela de senhas
= A partir da fila de tokens, ele descobre o que está dentro do quê.
? Na descida recursiva, cada regra da gramática vira
+ uma função
- um token
- um arquivo
- um registrador
= As funções se chamam como as regras se referem umas às outras.
? Por que a multiplicação é feita antes da soma na árvore?
+ Porque fica em um nível mais fundo da gramática
- Porque aparece primeiro no texto
- Porque o processador prefere
- Porque o analisador léxico a separa
= O que está mais fundo na árvore é avaliado antes.

# Significado: nomes e tipos
> Conceitos, Fases
`"trovão" / 2`. A sintaxe é perfeita: texto, barra, número. E não faz sentido. A **análise semântica** confere o que a gramática não alcança: os nomes existem? Os tipos combinam?

## A tabela de símbolos

Um caderno com tudo o que foi declarado: nome, tipo, onde. A cada bloco abre-se uma página nova, e ao sair ela é arrancada. É o **escopo**.

```passos Procurando x
x = 1                    página global: { x }
> Declarou.
---
funcao f(y) {            página de f: { y }  ->  global
> Entrou na função: uma página nova, que aponta para a de fora.
---
  x + y                  y: achou aqui.  x: não... olha a de fora: achou
> A busca vai de dentro para fora.
---
  se y > 0 { x = 9 }     nesta linguagem, isto MUDA o x de fora
> Cada linguagem escolhe a regra. É uma das maiores fontes de confusão entre elas.
---
}  mostre y              global: { x }.  y não existe mais: ERRO
> A página de f foi arrancada.
```

## Tipos

Um **tipo** diz que valores cabem e que operações valem. Conferir antes de rodar é a verificação **estática**; durante, a **dinâmica**.

```python rodar
def tipo(n, nomes, erros):
    """n: número, texto entre aspas simples, nome, ou (operador, a, b)"""
    if isinstance(n, (int, float)): return "numero"
    if isinstance(n, str):
        if n.startswith("'"): return "texto"
        if n in nomes: return nomes[n]
        erros.append("'%s' não foi declarada" % n); return "?"
    op, a, b = n
    ta, tb = tipo(a, nomes, erros), tipo(b, nomes, erros)
    if "?" in (ta, tb): return "?"                      # um erro só, sem cascata
    if op == "+" and ta == tb: return ta
    if op in ("<", ">") and ta == tb == "numero": return "logico"
    if op in "-*/" and ta == tb == "numero": return "numero"
    erros.append("não posso fazer %s %s %s" % (ta, op, tb)); return "?"

nomes = {"vel": "numero", "robo": "texto"}
for e in [("*", "vel", 2), ("+", "'oi '", "robo"), ("/", "robo", 2), ("+", "velo", 1), ("*", ("+", "robo", 1), 3), ("<", "vel", 10)]:
    erros = []
    t = tipo(e, nomes, erros)
    print(e, "->", t if not erros else "ERRO: " + "; ".join(erros))
```

Veja o tipo especial `?`: um erro marca o resultado como desconhecido, e quem o usa **não reclama de novo**. É assim que se evita uma enxurrada de mensagens falsas.

## Sugerir o conserto

"`velo` não foi declarada. Você quis dizer `vel`?" Basta procurar o nome mais **parecido**, medindo quantas letras mudar (a distância de edição):

```python rodar
def distancia(a, b):
    linha = list(range(len(b) + 1))
    for i, x in enumerate(a):
        nova = [i + 1]
        for j, y in enumerate(b):
            nova.append(min(linha[j + 1] + 1, nova[j] + 1, linha[j] + (x != y)))
        linha = nova
    return linha[-1]
declarados = ["velocidade", "distancia", "sensor", "motor"]
for errado in ["velocidde", "sensro", "banana"]:
    d, melhor = min((distancia(errado, n), n) for n in declarados)
    print(errado, "->", "quis dizer '%s'?" % melhor if d <= 2 else "sem sugestão")
```

A **programação dinâmica** de Algoritmos aparece onde menos se espera.

## Inferência

Em `x = 5`, dá para **deduzir** o tipo. Linguagens como Rust, Kotlin e TypeScript fazem isso, e você tem a segurança dos tipos sem escrevê-los. O algoritmo clássico, de Hindley e Milner, resolve um sistema de equações em que as incógnitas são tipos.

## O que mais se confere

- `devolva` fora de função, `pare` fora de laço.
- Função chamada com o número errado de argumentos.
- Caminho que chega ao fim sem devolver nada.
- Variável usada antes de receber valor.
- Em Rust, se alguém ainda usa uma memória que já foi liberada.

Quanto mais o compilador confere, menos defeitos chegam ao usuário. Em troca, ele recusa alguns programas que funcionariam. Você já sabe, pelo teorema de Rice, que perfeito não dá.

?? O compilador mostra 40 erros, e quase todos citam a mesma variável. O que fazer?
== Consertar **o primeiro** e compilar de novo. É provável que a declaração tenha falhado, e os outros sejam consequência.
== Leia sempre de cima para baixo.

? A expressão "oi" * nome_que_nao_existe é um erro
+ semântico
- léxico
- sintático
- de ligação
= Os tokens e a estrutura estão certos. O que falta é sentido.
? Para que serve a tabela de símbolos?
+ Guardar os nomes declarados, com seus tipos e escopos
- Guardar as senhas do sistema
- Listar os tokens inválidos
- Guardar o texto original do programa para uma consulta futura
= É consultada cada vez que um nome aparece.
? Verificação estática de tipos acontece
+ antes de o programa rodar
- somente quando aparece algum erro
- durante a execução
- depois da entrega
= Ela pega enganos mesmo em trechos que quase nunca são executados.

# Um interpretador inteiro
> Execução, Conceitos
Com a árvore na mão, já dá para **executar**. Basta percorrê-la: para somar, avalie os dois lados e some. Nesta aula, a linguagem Gota roda pela primeira vez, com variáveis, laços e funções.

## A ideia

```passos Avaliando (+ (* 2 3) 4)
avaliar(+): preciso dos dois lados
> A função se chama para cada filho.
---
avaliar(*): preciso dos dois lados -> 2 e 3 -> devolve 6
> Folhas se avaliam sozinhas.
---
avaliar(4) -> 4
> Pronto, o outro lado.
---
avaliar(+): 6 + 4 -> 10
> É o percurso em pós-ordem, de Estruturas de Dados.
```

## O ambiente

Variáveis moram num **ambiente**: um dicionário ligado ao de fora. Chamar uma função cria um novo. E, se a função guardar o ambiente **em que nasceu**, temos *closures* sem nenhum esforço a mais.

## O código

Aqui a árvore já vem pronta, em listas, para focar na execução:

```python rodar
class Devolve(Exception):
    pass

class Ambiente:
    def __init__(self, fora=None): self.v, self.fora = {}, fora
    def achar(self, n):
        a = self
        while a:
            if n in a.v: return a
            a = a.fora
        return None

contas = {"+": lambda a, b: a + b, "-": lambda a, b: a - b, "*": lambda a, b: a * b,
          "<": lambda a, b: a < b, "==": lambda a, b: a == b}

def rodar(n, amb):
    if isinstance(n, (int, float)): return n
    if isinstance(n, str):
        a = amb.achar(n)
        if a is None: raise NameError("não conheço " + n)
        return a.v[n]
    tipo = n[0]
    if tipo in contas: return contas[tipo](rodar(n[1], amb), rodar(n[2], amb))
    if tipo == "=":
        a = amb.achar(n[1]) or amb
        a.v[n[1]] = rodar(n[2], amb)
    elif tipo == "bloco":
        for c in n[1:]: rodar(c, amb)
    elif tipo == "se": rodar(n[2] if rodar(n[1], amb) else n[3], amb)
    elif tipo == "enquanto":
        while rodar(n[1], amb): rodar(n[2], amb)
    elif tipo == "mostre": print(rodar(n[1], amb))
    elif tipo == "funcao": amb.v[n[1]] = (n[2], n[3], amb)           # guarda onde nasceu
    elif tipo == "devolva":
        d = Devolve(); d.valor = rodar(n[1], amb); raise d
    elif tipo == "chame":
        params, corpo, nasceu = rodar(n[1], amb)
        local = Ambiente(nasceu)
        for p, a in zip(params, n[2:]): local.v[p] = rodar(a, amb)
        try: rodar(corpo, local)
        except Devolve as d: return d.valor

programa = ("bloco",
    ("funcao", "fib", ["n"], ("se", ("<", "n", 2), ("devolva", "n"),
        ("devolva", ("+", ("chame", "fib", ("-", "n", 1)), ("chame", "fib", ("-", "n", 2)))))),
    ("=", "i", 0),
    ("enquanto", ("<", "i", 8), ("bloco", ("mostre", ("chame", "fib", "i")), ("=", "i", ("+", "i", 1)))))
rodar(programa, Ambiente())
```

Sessenta linhas, e uma linguagem com recursão. Releia devagar: não há nenhuma mágica.

## Truques que valem comentar

- **`devolva` como exceção:** ele precisa sair de laços e blocos aninhados de uma vez. Uma exceção faz exatamente isso.
- **O `se` só avalia um lado.** Se avaliasse os dois, `fib` nunca terminaria.
- **Curto-circuito:** em `a e b`, se `a` é falso, não se olha `b`. Isso faz parte do significado da linguagem.

## O preço

Percorrer a árvore é simples e lento: cada soma custa várias chamadas de função e testes de tipo. Costuma ficar dezenas de vezes atrás do código nativo. As próximas aulas atacam esse custo.

## Uma linguagem para o seu problema

Uma **DSL** (linguagem de domínio específico) resolve uma área só: SQL para dados, CSS para aparência, expressões regulares para texto. No seu projeto, pode ser a linguagem em que a professora escreve as regras de um torneio. Muitas vezes vale mais do que um formulário com 50 campos.

Este laboratório usa a mesma ideia: os blocos que você encaixa formam uma árvore, e um programa a percorre.

?? No interpretador acima, o que acontece com `x = 5` dentro de uma função, se já existe um `x` global? E se não existir?
== Se existe, muda o global, porque `achar` procura para fora. Se não, cria um local.
== É perigoso: o resultado depende do que há lá fora. Por isso o Python cria sempre um local, e o JavaScript exige `let`.

? Um interpretador de árvore executa o programa
+ percorrendo a árvore sintática e avaliando cada nó
- traduzindo para código de máquina antes
- lendo o texto letra por letra a cada passo
- enviando o código a um servidor
= Cada nó pede o valor dos filhos e combina os resultados.
? Para que a função guarda o ambiente em que nasceu?
+ Para lembrar das variáveis de fora, formando uma closure
- Para rodar mais rápido
- Para ser executada mais de uma vez sem gastar nenhuma memória
- Para impedir a recursão
= Sem isso, ela procuraria os nomes no lugar errado.
? O que é uma DSL?
+ Uma linguagem feita para um domínio específico
- Um tipo de processador
- Um erro de sintaxe
- Uma linguagem de propósito geral
= SQL, CSS e expressões regulares são exemplos conhecidos.

# Bytecode e máquina virtual
> Execução, Fases
Em vez de percorrer a árvore toda vez, que tal **achatá-la** numa lista de instruções simples? Um laço curto a executa sem parar. É o que fazem Python, Java, C# e Lua. A lista se chama **bytecode**, e o laço, **máquina virtual**.

## Máquina de pilha

A mais simples: os operandos vão para uma pilha, e cada operação consome os do topo.

```passos 2 + 3 * 4
código: EMPILHA 2, EMPILHA 3, EMPILHA 4, MULT, SOMA
> É a árvore em pós-ordem. Os parênteses sumiram: a ORDEM já diz tudo.
---
pilha: 2 3 4
> Três instruções depois.
---
MULT -> tira 4 e 3, põe 12.    pilha: 2 12
> Sempre os dois do topo.
---
SOMA -> tira 12 e 2, põe 14.   pilha: 14
> Sobra o resultado.
```

## Compilar e executar

```python rodar
def compilar(n, cod):
    if isinstance(n, (int, float)): cod.append(("EMPILHA", n))
    elif isinstance(n, str): cod.append(("LE", n))
    elif n[0] in "+-*<": compilar(n[1], cod); compilar(n[2], cod); cod.append(({"+": "SOMA", "-": "SUB", "*": "MULT", "<": "MENOR"}[n[0]], None))
    elif n[0] == "=": compilar(n[2], cod); cod.append(("GUARDA", n[1]))
    elif n[0] == "mostre": compilar(n[1], cod); cod.append(("MOSTRA", None))
    elif n[0] == "bloco":
        for c in n[1:]: compilar(c, cod)
    elif n[0] == "enquanto":
        volta = len(cod)
        compilar(n[1], cod)
        buraco = len(cod); cod.append(None)            # ainda não sei para onde pular
        compilar(n[2], cod)
        cod.append(("PULA", volta))
        cod[buraco] = ("PULA_SE_FALSO", len(cod))      # agora sei: remendo
    return cod

def executar(cod):
    pilha, var, pc, passos = [], {}, 0, 0
    while pc < len(cod):
        op, x = cod[pc]; pc += 1; passos += 1
        if op == "EMPILHA": pilha.append(x)
        elif op == "LE": pilha.append(var[x])
        elif op == "GUARDA": var[x] = pilha.pop()
        elif op == "MOSTRA": print("saída:", pilha.pop())
        elif op == "PULA": pc = x
        elif op == "PULA_SE_FALSO":
            if not pilha.pop(): pc = x
        else:
            b, a = pilha.pop(), pilha.pop()
            pilha.append(a + b if op == "SOMA" else a - b if op == "SUB" else a * b if op == "MULT" else a < b)
    return passos

programa = ("bloco", ("=", "i", 1), ("=", "f", 1),
            ("enquanto", ("<", "i", 6), ("bloco", ("=", "f", ("*", "f", "i")), ("=", "i", ("+", "i", 1)))), ("mostre", "f"))
cod = compilar(programa, [])
for i, (op, x) in enumerate(cod): print("%2d %-14s %s" % (i, op, "" if x is None else x))
print("passos:", executar(cod))
```

## O remendo

Ao escrever "se for falso, pule para o fim", ainda não se sabe **onde** é o fim. Deixa-se um buraco e volta-se para preenchê-lo. É o *backpatching*, usado em todo compilador de uma passada.

## Veja o seu Python por dentro

No computador, experimente:

```python
import dis
def f(a, b): return a + b * 2
dis.dis(f)      # mostra LOAD_FAST, BINARY_OP, RETURN_VALUE...
```

É a mesma máquina que você acabou de fazer.

## Pilha ou registradores?

A máquina de **registradores** (Lua, Android) usa caixas numeradas: `SOMA r3, r1, r2`. As instruções são maiores e em menor número, e cada uma custa o preço da ida e volta do laço. Costuma ganhar em velocidade. A de pilha é mais simples de gerar e mais compacta.

## Por que uma máquina virtual?

- **Portável:** o mesmo `.class` roda no Windows, no Linux e no carro.
- **Segura:** o bytecode pode ser conferido e limitado antes de rodar.
- **Compacta** e mais rápida que a árvore.

O **WebAssembly** leva essa ideia aos navegadores: C, C++ e Rust compilam para ele, e o navegador o traduz para o processador real, quase na velocidade nativa. O Python deste laboratório é um programa em C compilado para WebAssembly.

## JIT

A máquina virtual conta quantas vezes cada trecho roda. Ficou **quente**? Compila-o para código nativo, apostando no que observou: "aqui sempre vieram inteiros". Se um dia vier um texto, a aposta falha, e ela volta ao modo lento (*deoptimization*). Por isso funções que recebem sempre os mesmos tipos correm mais em JavaScript.

?? Que bytecode de pilha corresponde a `(a + b) * (a - b)`?
== LE a, LE b, SOMA, LE a, LE b, SUB, MULT.
== Percorra a árvore em pós-ordem: esquerda, direita e, por fim, a operação.

? Em uma máquina de pilha, a instrução SOMA
+ retira dois valores do topo e empilha o resultado
- soma todos os valores da pilha
- soma dois registradores fixos
- apaga a pilha
= Os operandos são sempre os dois do topo.
? O que é backpatching?
+ Preencher depois o destino de um salto que ainda não era conhecido
- Consertar um defeito em produção voltando à versão anterior
- Voltar a uma versão antiga
- Recompilar o programa inteiro
= O compilador deixa um espaço e volta quando descobre o endereço.
? A principal vantagem do bytecode é
+ rodar em qualquer máquina que tenha a máquina virtual
- ser entendido diretamente por qualquer processador do mercado
- dispensar a memória
- ser legível para leigos
= A portabilidade fica por conta da máquina virtual.

# Otimização
> Otimização, Fases
O compilador reescreve seu programa para fazer **o mesmo**, gastando menos. Alguns truques dele surpreendem até quem tem décadas de experiência. A regra de ouro: nunca mudar o resultado.

## O catálogo

```passos O mesmo trecho, passada após passada
x = 60 * 60 * 24
y = x * dias
z = y + 0
se falso { mostre z }
devolva y
> Como o programador escreveu, para ficar legível.
---
x = 86400                     dobra de constantes
> Conta feita uma vez, durante a compilação.
---
y = 86400 * dias              propagação
> x vale sempre 86400. Substitui.
---
z = y                         simplificação algébrica
> Somar zero não faz nada.
---
(o "se" some)                 código inalcançável
> A condição nunca é verdadeira.
---
(x e z somem)                 código morto
> Ninguém mais os usa.
---
devolva 86400 * dias
> Uma multiplicação. Uma otimização abre caminho para a outra, e por isso se repetem as passadas.
```

```python rodar
def dobrar(n):
    if not isinstance(n, tuple): return n
    op, a, b = n[0], dobrar(n[1]), dobrar(n[2])
    num = lambda v: isinstance(v, (int, float))
    if num(a) and num(b): return {"+": a + b, "-": a - b, "*": a * b}[op]
    if op == "+" and a == 0: return b
    if op in "+-" and b == 0: return a
    if op == "*" and 1 in (a, b): return b if a == 1 else a
    if op == "*" and 0 in (a, b): return 0
    if op == "-" and a == b: return 0
    if op == "*" and b == 2: return ("<<", a, 1)
    return (op, a, b)
for e in [("*", ("*", 60, 60), 24), ("+", ("*", "x", 1), 0), ("*", "x", 2), ("+", "y", ("*", ("-", 3, 3), "z"))]:
    print(e, "=>", dobrar(e))
```

(Para números com vírgula, algumas dessas trocas **não** valem: `x * 0` não é 0 se x for infinito. O compilador precisa saber o tipo.)

## Nos laços

É onde o programa vive, então é onde rende.

- **Tirar o que não muda:** uma conta igual em todas as voltas vai para fora.
- **Desenrolar:** fazer 4 itens por volta, com menos testes.
- **Vetorizar:** usar as instruções que somam 8 números de uma vez.

```javascript rodar
const n = 300000, a = Array.from({ length: n }, (_, i) => i % 100);
let contas = 0;
const custo = (x) => { contas++; return Math.sqrt(x) * 2; };
let s1 = 0, s2 = 0;
for (let i = 0; i < n / 100; i++) s1 += a[i] * custo(7);
const antes = contas; contas = 0;
const fator = custo(7);
for (let i = 0; i < n / 100; i++) s2 += a[i] * fator;
console.log("mesmo resultado?", s1 === s2, "| chamadas:", antes, "e", contas);
```

## Entre funções

**Embutir** (*inlining*) troca a chamada pelo corpo da função. Economiza a chamada e, mais importante, deixa ver tudo junto e abre novas simplificações. É a mãe das otimizações. Por isso, funções pequenas e bem nomeadas não custam nada em linguagens compiladas: escreva para **pessoas**.

## Um recurso indispensável: SSA

Na forma **SSA** (atribuição única), cada variável recebe valor uma só vez: `x1`, `x2`, `x3`. Fica imediato saber de onde veio cada valor. LLVM, GCC, V8 e Go trabalham assim.

## Os níveis

No GCC e no Clang: `-O0` não otimiza (bom para depurar), `-O2` é o padrão para entregar, `-O3` é mais agressivo e às vezes não compensa, `-Os` busca o menor tamanho, ideal para o Arduino.

Veja ao vivo no Compiler Explorer: um laço que soma de 1 a n vira uma **fórmula**, sem laço nenhum.

## Comportamento indefinido

Em C, estourar um inteiro com sinal não tem significado definido. O compilador **supõe** que nunca acontece e otimiza com base nisso. Um teste escrito para detectar o estouro pode ser apagado como "impossível". Já causou falhas de segurança graves.

## O que ele não faz por você

Não troca seu algoritmo quadrático por um n log n. Não sabe que a consulta ao banco poderia sair do laço. O maior ganho continua na sua cabeça. E **meça** antes de mexer: quase sempre o gargalo não está onde se imagina.

?? Por que um compilador não pode, em geral, tirar `f(x)` de dentro de um laço, mesmo que x não mude?
== Porque `f` pode ter efeitos: mostrar algo, contar chamadas, ler um sensor. Chamar uma vez seria diferente de chamar mil.
== Se ele provar que `f` é **pura**, aí pode.

? Trocar 60 * 60 por 3600 durante a compilação chama-se
+ dobra de constantes
- vetorização
- alocação de registradores
- ligação
= A conta é feita uma vez pelo compilador, e nunca durante a execução.
? A regra que toda otimização precisa respeitar é
+ preservar o resultado do programa
- diminuir o número de linhas do código-fonte
- usar o máximo de memória
- eliminar todas as funções
= Um programa rápido e errado não serve.
? Por que embutir funções (inlining) ajuda tanto?
+ Elimina a chamada e revela novas simplificações
- Diminui sempre o tamanho do programa
- Impede a recursão
- Troca o algoritmo por outro melhor
= Com o corpo à vista, constantes se propagam e testes desaparecem.

# Registradores e código final
> Registradores, Ligação, Fases
Seu programa usa 40 variáveis. O processador tem 16 registradores. Ir à memória custa muito mais do que usar um registrador. Decidir quem fica onde é um quebra-cabeça que se resolve com **grafos**.

## Escolher as instruções

`x = v[i] + 1` pode virar três instruções ou uma, conforme o processador. O compilador cobre a árvore com "azulejos", cada um uma instrução com seu preço, e procura a cobertura mais barata.

## Vida das variáveis

Uma variável está **viva** entre a escrita e o último uso. Duas que não vivem ao mesmo tempo podem dividir o mesmo registrador.

```passos Colorindo um programa
1: a = le()
2: b = a + 1
3: c = a * b
4: d = b + c
5: mostre d
> Quatro variáveis. Quantos registradores são precisos?
---
a: da linha 1 à 3    b: 2 à 4    c: 3 à 4    d: 4 à 5
> O período de vida de cada uma.
---
a — b    b — c
> Ligue as que vivem JUNTAS. a morre na linha 3, justamente quando c nasce.
---
a = r0,  b = r1,  c = r0,  d = r0
> Colorir: vizinhos com cores diferentes. Cada cor é um registrador. Bastam DOIS.
```

```python rodar
def vida(codigo):
    """codigo: lista de (destino ou None, usados). Devolve os pares que vivem juntos."""
    vivos, briga, nomes = set(), set(), set()
    for destino, usados in reversed(codigo):
        if destino:
            for v in vivos - {destino}: briga.add(tuple(sorted((v, destino))))
            vivos = vivos - {destino}
        vivos = vivos | set(usados)
        nomes |= set(usados) | ({destino} if destino else set())
    return nomes, briga

def colorir(nomes, briga, k):
    viz = {n: {b if a == n else a for a, b in briga if n in (a, b)} for n in nomes}
    cor, memoria = {}, []
    for n in sorted(nomes, key=lambda x: (-len(viz[x]), x)):
        livres = [c for c in range(k) if c not in {cor.get(v) for v in viz[n]}]
        if livres: cor[n] = livres[0]
        else: memoria.append(n)
    return cor, memoria

codigo = [("a", []), ("b", ["a"]), ("c", ["a", "b"]), ("d", ["b", "c"]), (None, ["d"])]
nomes, briga = vida(codigo)
print("vivem juntas:", sorted(briga))
for k in [2, 1]:
    cor, mem = colorir(nomes, briga, k)
    print(k, "registrador(es):", {n: "r%d" % cor[n] for n in sorted(cor)}, "| vão para a memória:", mem)
```

Colorir com o mínimo é **NP-completo**. Os compiladores usam heurísticas. Quem sobra vai para a memória (*spill*), de preferência uma variável pouco usada, fora dos laços.

## A chamada de função

Quem guarda o quê? A **convenção de chamada** decide: os argumentos vão nestes registradores, a resposta volta naquele, estes você precisa devolver intactos. Por seguir a mesma convenção, um programa em Rust consegue chamar uma biblioteca em C.

A cada chamada, um **quadro** é posto na pilha: endereço de volta, registradores salvos, variáveis locais. Recursão demais, e a pilha acaba: *stack overflow*.

## Ligação

Cada arquivo é compilado sozinho e fica com buracos: "aqui entra o endereço de `raiz`". O **ligador** junta as peças e preenche.

```bash
gcc -c motor.c        # motor.o
gcc -c main.c         # main.o, com um buraco: girar?
gcc main.o motor.o -o robo
```

- `undefined reference to 'girar'`: ninguém trouxe a peça. É erro de **ligação**, e não de compilação.
- **Estática:** copia a biblioteca para dentro. Um arquivo só, maior.
- **Dinâmica** (`.so`, `.dll`): fica fora e é compartilhada. Menor, atualizável, e pode faltar na outra máquina.

```python rodar
objetos = {"main.o": {"define": ["main"], "precisa": ["girar", "raiz"]},
           "motor.o": {"define": ["girar"], "precisa": ["raiz"]},
           "mat.o": {"define": ["raiz"], "precisa": []}}
def ligar(arquivos):
    onde, fim = {}, 4096
    for a in arquivos:
        for s in objetos[a]["define"]:
            if s in onde: return "erro: %s definido duas vezes" % s
            onde[s] = fim; fim += 64
    faltam = sorted({p for a in arquivos for p in objetos[a]["precisa"] if p not in onde})
    if faltam: return "erro: referência não resolvida: " + ", ".join(faltam)
    return " ".join("%s=%#x" % (s, onde[s]) for s in sorted(onde, key=onde.get))
print(ligar(["main.o", "motor.o"]))
print(ligar(["main.o", "motor.o", "mat.o"]))
```

?? Seu programa compila sem erros e falha com "undefined reference to `sqrt`". O que falta?
== O código está certo; falta dizer ao ligador onde está a biblioteca matemática: `gcc prog.c -lm`.
== O `#include <math.h>` só traz a **declaração**, isto é, a promessa de que a função existe.

? Duas variáveis podem usar o mesmo registrador quando
+ não estão vivas ao mesmo tempo
- têm nomes parecidos
- são do mesmo tipo
- estão na mesma linha
= O segundo valor pode ocupar o lugar do primeiro, que não será mais usado.
? A alocação de registradores costuma ser modelada como
+ coloração de grafos
- ordenação
- busca binária
- compressão de dados
= Cada cor é um registrador, e vizinhos são variáveis que vivem juntas.
? "Undefined reference" é um erro produzido
+ pelo ligador
- pelo analisador léxico
- pelo sistema de arquivos
- pelo processador
= A função foi declarada, mas nenhum arquivo ligado a define.

# Memória: quem limpa a sujeira?
> Execução, Conceitos
O programa cria objetos sem parar. Quem os joga fora? Em C, você. Em Python, Java e JavaScript, ninguém escreve uma linha sobre isso, e mesmo assim a memória não acaba. Há um **coletor de lixo** trabalhando.

## Pilha e monte

- **Pilha** (*stack*): variáveis locais. Some sozinha quando a função termina. Rapidíssima.
- **Monte** (*heap*): o que precisa sobreviver à função. Alguém precisa liberar.

À mão, há dois erros clássicos: esquecer de liberar (**vazamento**) e liberar cedo demais (**uso após liberar**, uma das falhas de segurança mais exploradas do mundo).

## O que é lixo?

O ideal seria "o que nunca mais será usado". Isso é **indecidível**. A aproximação segura: o que não pode mais ser **alcançado** a partir das raízes, isto é, das variáveis vivas.

## Contar referências

Cada objeto guarda quantos apontam para ele. Zerou? Libera na hora. É simples e previsível, com um furo: **ciclos**. A aponta para B e B para A, e ninguém mais aponta para eles. As contas ficam em 1 para sempre.

## Marcar e varrer

```passos Um coletor em ação
raízes: x -> A -> B      C <-> D (um ciclo, abandonado)     E (solto)
> Cinco objetos. Quais são lixo?
---
marcar a partir das raízes: A✓
> Uma busca em grafo, como em Grafos.
---
A✓ B✓
> Segue as setas. Ninguém mais é alcançável.
---
varrer: percorre tudo e libera quem não tem marca: C, D, E
> O ciclo não escapou: ninguém CHEGA nele.
---
apaga as marcas e segue o programa
> Durante tudo isso, o programa ficou parado. É a famosa pausa.
```

```python rodar
objetos = {"A": ["B"], "B": [], "C": ["D"], "D": ["C"], "E": []}
raizes = ["A"]
def por_contagem():
    conta = {o: 0 for o in objetos}
    for r in raizes: conta[r] += 1
    for alvos in objetos.values():
        for a in alvos: conta[a] += 1
    livres, fila = [], [o for o in sorted(conta) if conta[o] == 0]
    while fila:
        o = fila.pop(); livres.append(o)
        for a in objetos[o]:
            conta[a] -= 1
            if conta[a] == 0: fila.append(a)
    return sorted(livres)
def por_marcacao():
    marcados, pilha = set(), list(raizes)
    while pilha:
        o = pilha.pop()
        if o not in marcados:
            marcados.add(o); pilha += objetos[o]
    return sorted(set(objetos) - marcados)
print("contagem de referências libera:", por_contagem())
print("marcar e varrer libera:        ", por_marcacao())
```

O Python usa **os dois**: contagem no dia a dia, e um coletor de ciclos de vez em quando.

## Gerações

Observou-se que a maioria dos objetos **morre jovem**. Então, separe os novos num berçário pequeno e limpe-o muitas vezes, bem rápido. Quem sobrevive a algumas limpezas é promovido e passa a ser olhado raramente.

```python rodar
import random
random.seed(2)
def simular(geracoes):
    novos, velhos, trabalho = [], [], 0
    for t in range(4000):
        novos.append(t + (random.randint(1, 60) if random.random() < 0.95 else 100000))   # quando vai morrer
        if len(novos) >= 100:
            if geracoes:
                trabalho += len(novos)
                velhos += [m for m in novos if m > t]; novos = []
                if len(velhos) > 400 and t % 1000 == 999:
                    trabalho += len(velhos); velhos = [m for m in velhos if m > t]
            else:
                trabalho += len(novos) + len(velhos)
                velhos = [m for m in velhos + novos if m > t]; novos = []
    return trabalho
print("sem gerações: examinou", simular(False), "objetos")
print("com gerações: examinou", simular(True), "objetos")
```

## Sem coletor e sem erro: posse

O **Rust** escolheu outro caminho: cada valor tem **um dono**, e é liberado quando o dono sai de cena. O compilador confere tudo antes de rodar. Não há pausas, e o preço é aprender a "convencer" o compilador.

## Ainda dá para vazar

Coletor não é desculpa. Uma lista global que só cresce, um ouvinte de evento nunca removido, um cache sem limite: tudo isso é **alcançável**, logo não é lixo. Em JavaScript, são os vazamentos mais comuns. Tire fotos da memória nas ferramentas do navegador e compare.

?? Num jogo em JavaScript, a tela dá um tranquinho a cada poucos segundos. O que pode ser, e como amenizar?
== Pausas do coletor. O laço do jogo deve estar criando milhares de objetos por quadro.
== Reaproveite: guarde balas e faíscas num estoque (*object pool*) e evite criar listas a cada quadro.

? Por que a contagem de referências não libera ciclos?
+ Os objetos do ciclo apontam uns para os outros, e a conta nunca zera
- Os ciclos são grandes demais para caber na área de memória do coletor
- Porque ela só conta números pares
- Porque os ciclos ficam na pilha
= Marcar e varrer resolve, pois parte das raízes.
? O coletor por marcação considera lixo
+ o que não pode ser alcançado a partir das raízes
- o que foi criado há muito tempo
- o que ocupa mais espaço
- o que foi usado uma só vez
= É uma aproximação segura do que não será mais usado.
? A ideia dos coletores geracionais é que
+ a maioria dos objetos vive pouco
- os objetos velhos morrem primeiro
- a memória é infinita
- todo objeto deve ser copiado para o disco
= Limpar com frequência só os novos rende muito com pouco trabalho.

# De baixo para cima: análise LR @11
O analisador descendente **adivinha** a regra e confere. Há outro jeito: ir lendo e, quando um pedaço estiver completo, trocá-lo pela regra. É assim que muitas ferramentas de verdade trabalham.

## Empilhar e reduzir

Duas ações bastam:

- **Empilhar** (*shift*): pôr o próximo símbolo na pilha.
- **Reduzir** (*reduce*): o topo da pilha é o lado direito de uma regra? Troque pelo esquerdo.

```passos Lendo 2 + 3 × 4 com E → E + T | T e T → T × n | n
pilha: n (2)
> Empilhou. "n" é um T, e T é um E.
---
pilha: E + n (3)
> Empilhou o + e o 3. O 3 vira T.
---
pilha: E + T, próximo é ×
> Reduzir E + T agora daria (2 + 3) × 4. Mas vem um ×: melhor empilhar.
---
pilha: E + T × n (4)
> T × n é um T.
---
pilha: E + T → E
> Acabou a entrada: agora sim, reduz.
```

A decisão do terceiro passo é o coração do assunto: olhar **um** símbolo à frente para escolher entre empilhar e reduzir.

```python rodar
prioridade = {"+": 1, "-": 1, "*": 2, "/": 2}
def calcular(texto):
    valores, ops = [], []
    def reduzir():
        op, b, a = ops.pop(), valores.pop(), valores.pop()
        valores.append({"+": a + b, "-": a - b, "*": a * b, "/": a / b if b else 0}[op])
        print("   reduz  %s %s %s  -> pilha %s %s" % (a, op, b, valores, ops))
    for s in texto.split():
        if s == "(":
            ops.append(s)
        elif s == ")":
            while ops[-1] != "(": reduzir()
            ops.pop()
        elif s in prioridade:
            while ops and ops[-1] != "(" and prioridade[ops[-1]] >= prioridade[s]: reduzir()
            ops.append(s)
        else:
            valores.append(int(s))
    while ops: reduzir()
    return valores[0]
print("2 + 3 * 4 =", calcular("2 + 3 * 4"))
print("( 2 + 3 ) * 4 - 5 =", calcular("( 2 + 3 ) * 4 - 5"))
```

Esse é o método de **precedência de operadores**, um parente simples da família. O `>=` faz `8 - 3 - 2` ser (8 − 3) − 2, da esquerda para a direita. Com `>`, daria 7.

## A família LR

```ligar Os nomes que aparecem nas provas
LR(0) = decide sem olhar o próximo símbolo
SLR = usa o que pode vir depois de cada regra
LALR = o equilíbrio usado por ferramentas como o Yacc
LR(1) = o mais forte, com tabelas maiores
```

O "L" é de ler da esquerda para a direita; o "R", de derivação mais à direita, de trás para a frente. Todos usam uma **tabela** calculada antes, a partir da gramática.

A vantagem sobre o descendente: aceitam mais gramáticas, inclusive com **recursão à esquerda** (E → E + T), que faz o descendente entrar em laço.

## Conflitos

Quando a tabela tem duas ações para a mesma situação:

- **empilhar/reduzir:** o caso famoso é o `else` pendurado. Em `if a if b x else y`, o `else` é de qual `if`? A convenção é empilhar, isto é, o mais próximo.
- **reduzir/reduzir:** duas regras servem. Quase sempre, defeito da gramática.

```classificar Descendente ou ascendente?
Descendente: escrever à mão com uma função por regra; mensagens de erro caprichadas; entender o analisador lendo o código
Ascendente: gramática com recursão à esquerda; gerar o analisador com o Bison; expressões com muitos níveis de prioridade
```

?? O GCC trocou o seu analisador gerado (Bison) por um escrito à mão, descendente. Se o LR é mais forte, por que voltar?
== Mensagens de erro melhores e controle total de uma linguagem cheia de exceções, como C++.
== Força teórica não é tudo. Para linguagens novas e médias, os geradores continuam ótimos.

? Na análise ascendente, "reduzir" significa
+ trocar o lado direito de uma regra pelo esquerdo
- apagar a entrada
- diminuir o tamanho do arquivo
- voltar ao começo do texto
= O pedaço completo no topo da pilha vira um símbolo só.
? O conflito do "else pendurado" é do tipo
+ empilhar/reduzir
- reduzir/reduzir, sempre
- léxico
- de memória
= A convenção é ligar o else ao if mais próximo.
? Uma gramática com a regra E → E + T causa problema para analisadores
+ descendentes, que entrariam em recursão sem fim
- ascendentes
- léxicos
- de qualquer tipo
= Por isso, no descendente, a gramática é reescrita.

# Descobrir os tipos sozinho @12
Em Rust, Kotlin ou TypeScript você escreve `let x = 5` e a linguagem sabe que é um inteiro. Ninguém contou. O compilador **deduziu**, e a técnica é uma das mais bonitas da área.

## Verificar e inferir

- **Verificar:** você declarou, eu confiro.
- **Inferir:** você não declarou, eu descubro.

Em `let y = x + 1`, a soma pede números; logo x é número; logo y também. Cada uso é uma **pista**, e o compilador junta todas.

## Como um detetive

O algoritmo de Hindley-Milner, dos anos 1970, dá a cada coisa desconhecida um nome (t1, t2, ...), escreve as igualdades e resolve. Resolver se chama **unificar**:

```python rodar
troca = {}
def achar(t):
    while isinstance(t, str) and t in troca: t = troca[t]
    return ("->", achar(t[1]), achar(t[2])) if isinstance(t, tuple) else t
def unificar(a, b):
    a, b = achar(a), achar(b)
    if a == b: return
    if isinstance(a, str) and a[0] == "t": troca[a] = b
    elif isinstance(b, str) and b[0] == "t": troca[b] = a
    elif isinstance(a, tuple) and isinstance(b, tuple):
        unificar(a[1], b[1]); unificar(a[2], b[2])
    else: raise TypeError("%s não combina com %s" % (a, b))
def bonito(t):
    t = achar(t)
    return "(%s -> %s)" % (bonito(t[1]), bonito(t[2])) if isinstance(t, tuple) else t
# função dobro(x) = x + x ; dobro(3)
unificar("t1", "int")                       # x aparece em uma soma
unificar("tdobro", ("->", "t1", "int"))     # recebe x, devolve inteiro
unificar("tdobro", ("->", "int", "t2"))     # chamada com 3, resultado t2
print("dobro:", bonito("tdobro"), "| resultado:", bonito("t2"))
try:
    unificar("tdobro", ("->", "texto", "t3"))
except TypeError as e:
    print("dobro('oi') é recusado:", e)
```

Nenhum tipo foi escrito pelo programador, e mesmo assim o erro foi pego **antes** de rodar.

## Tipos genéricos

`identidade(x) = x` não dá pista nenhuma sobre x. O tipo final é "para qualquer t, de t para t". Isso é **polimorfismo**, inferido de graça. Uma função que devolve o primeiro de uma lista ganha "de lista de t para t".

```ligar A função e o tipo que se descobre
devolve o próprio argumento = de t para t
tamanho de uma lista = de lista de t para inteiro
troca os dois de um par = de (a, b) para (b, a)
diz se é par = de inteiro para booleano
```

## Até onde vai

```classificar O que o compilador consegue pegar?
Antes de rodar: somar número com texto; chamar com argumentos a menos; esquecer o caso vazio, em linguagens que exigem
Só rodando: dividir por um zero digitado; arquivo que não existe; a conta certa no sentido errado
```

As linguagens atuais costumam pedir o tipo nas **funções públicas** e inferir por dentro. Não é limitação técnica: o tipo escrito na porta de entrada é **documentação**, e as mensagens de erro ficam perto do defeito, e não três arquivos adiante.

**Tipagem gradual**, como em TypeScript e no Python com anotações, deixa pôr tipos aos poucos. O que não tem tipo passa sem conferência.

?? Em TypeScript, uma variável recebeu o tipo `any`, e um erro só apareceu para o usuário. O que o `any` faz?
== Desliga a conferência para aquele valor e para tudo que nasce dele. É um buraco na rede.
== Prefira `unknown`, que obriga a testar antes de usar.

? A inferência de tipos permite
+ descobrir o tipo sem que o programador o escreva
- rodar programas sem compilar
- trocar o tipo durante a execução
- dispensar as variáveis
= A partir das pistas de cada uso.
? Unificar dois tipos é
+ achar a substituição que os torna iguais
- somar os seus tamanhos
- escolher o maior
- convertê-los em texto
= Se não existir, há um erro de tipos.
? A função que devolve o próprio argumento tem tipo
+ de t para t, para qualquer t
- de inteiro para inteiro
- de texto para texto
- impossível de descobrir
= Nada no corpo dela restringe o tipo.

# Compilar enquanto roda: JIT @13
O interpretador começa na hora e roda devagar. O compilador demora a começar e roda rápido. O navegador em que você está lendo isto faz os dois, **ao mesmo tempo**.

## Quente e frio

Em quase todo programa, uma parte minúscula do código gasta quase todo o tempo. O **JIT** (*just in time*) conta quantas vezes cada trecho roda e só compila o que está **quente**.

```python rodar
def simular(vezes, interpretar, compilar, nativo, limite):
    so_interpreta = vezes * interpretar
    so_compila = compilar + vezes * nativo
    jit = min(vezes, limite) * interpretar + (compilar + (vezes - limite) * nativo if vezes > limite else 0)
    return so_interpreta, so_compila, jit
print("vezes     interpreta   compila      JIT   (microssegundos)")
for vezes in [1, 10, 100, 1000, 100000]:
    print("%6d %12d %9d %9d" % ((vezes,) + simular(vezes, 20, 3000, 1, 150)))
```

Leia as pontas da tabela. O trecho que roda uma vez nunca paga a compilação. O que roda cem mil fica quase igual ao compilado. O JIT nunca é o melhor, e **nunca é um desastre**. Quando não se sabe o futuro, é uma ótima troca.

## O que ele sabe que os outros não sabem

O JIT vê o programa **rodando**. Percebe que `soma(a, b)` só recebeu inteiros até agora, embora a linguagem permita qualquer coisa. Então aposta: gera um código só para inteiros, com um **guarda** na entrada.

```python rodar
def fazer_soma():
    vistos, compilada = {}, None
    def soma(a, b):
        nonlocal compilada
        if compilada:
            if type(a) is int and type(b) is int: return a + b, "caminho rápido"
            compilada = None
            return a + b, "guarda falhou: DESOTIMIZA"
        par = (type(a).__name__, type(b).__name__)
        vistos[par] = vistos.get(par, 0) + 1
        if vistos.get(("int", "int"), 0) >= 3: compilada = True
        return a + b, "interpretado"
    return soma
soma = fazer_soma()
for a, b in [(1, 2), (3, 4), (5, 6), (7, 8), (9, 1), ("o", "i"), (1, 1)]:
    print(a, b, "->", *soma(a, b))
```

Quando a aposta falha, ele **desotimiza**: joga o código rápido fora e volta a interpretar, sem o programa perceber, exceto pelo tempo. Daí um conselho para JavaScript: não mude o tipo de uma variável em laços pesados.

```ordenar texto A vida de uma função quente
Começa interpretada
O contador percebe que ela roda muito
Uma versão simples é compilada depressa
Os tipos que aparecem são anotados
Uma versão muito otimizada é feita em segundo plano
Se um tipo inesperado surge, volta à versão segura
```

## Quem usa o quê

```classificar Que estratégia usa?
Compila antes de entregar: C e C++; Rust; Go
JIT: JavaScript no navegador; Java na JVM; C# no .NET
Interpreta, em geral: o shell do Linux; o CPython tradicional
```

As linhas se misturam: o Java pode ser compilado antes (GraalVM), e o CPython ganhou um JIT experimental. O **WebAssembly** é um formato já compilado e compacto, que o navegador traduz para a máquina em um instante: é o que faz rodar no navegador programas grandes escritos em C++ ou Rust.

## O preço

Memória para guardar o código gerado, um **aquecimento** no início e uma porta de segurança a mais, já que o programa escreve código executável enquanto roda. Por isso o iPhone restringe quem pode usar JIT.

?? Um serviço em Java responde em 200 ms logo depois de ligar e em 15 ms dez minutos depois. Está quebrado?
== É o aquecimento: no início, tudo é interpretado.
== Antes de receber clientes, mande pedidos de treino. Em funções na nuvem, que nascem e morrem o tempo todo, prefira a compilação antecipada.

? O JIT escolhe compilar
+ os trechos executados muitas vezes
- o programa inteiro antes de começar
- só os comentários
- os trechos que nunca rodam
= São os pontos quentes, onde a compilação se paga.
? O "guarda" em um código otimizado pelo JIT serve para
+ conferir se a aposta sobre os tipos ainda vale
- proteger a senha do usuário
- contar as linhas
- impedir a compilação
= Se falhar, volta-se à versão segura.
? Em comparação com só interpretar, o JIT tende a ser melhor quando
+ o mesmo trecho roda muitas vezes
- o programa roda uma única vez e acaba
- não há memória disponível
- o programa tem uma só linha
= O custo de compilar se dilui nas repetições.

# Projeto: a linguagem Gota completa
> Fases, Análise léxica, Análise sintática, Execução
Chegou a hora de ligar as peças: texto, tokens, árvore, bytecode e execução, num só programa. Rode, mude e quebre à vontade. Depois, acrescente o seu próprio recurso.

## O que a Gota sabe

```text
programa  → { comando }
comando   → "mostre" expr ";"
          | "se" expr bloco [ "senao" bloco ]
          | "enquanto" expr bloco
          | NOME "=" expr ";"
bloco     → "{" { comando } "}"
expr      → soma [ ("<" | ">" | "==") soma ]
soma      → termo { ("+" | "-") termo }
termo     → fator { ("*" | "/" | "%") fator }
fator     → NÚMERO | NOME | "(" expr ")"
```

## O compilador inteiro

Aqui ele gera o bytecode **direto**, enquanto lê, sem montar a árvore. Compiladores pequenos, como o da linguagem Lua, fazem assim.

```javascript rodar
function compilar(fonte) {
  const t = [...fonte.matchAll(/\s+|#.*|(\d+(?:\.\d+)?|[a-z]\w*|==|[-+*\/%<>=(){};])|(.)/g)]
    .map((m) => { if (m[2]) throw new Error(`não entendi "${m[2]}"`); return m[1]; }).filter(Boolean);
  const cod = []; let i = 0;
  const emite = (op, x) => cod.push([op, x]) - 1;
  const quer = (s) => { if (t[i] !== s) throw new Error(`esperava "${s}" e achei "${t[i] ?? "o fim"}"`); i++; };
  const fator = () => {
    if (t[i] === "(") { i++; expr(); quer(")"); }
    else if (/^\d/.test(t[i] ?? "")) emite("EMPILHA", Number(t[i++]));
    else if (/^[a-z]/.test(t[i] ?? "")) emite("LE", t[i++]);
    else throw new Error(`esperava um valor e achei "${t[i] ?? "o fim"}"`);
  };
  const nivel = (ops, abaixo) => () => { abaixo(); while (ops.includes(t[i])) { const o = t[i++]; abaixo(); emite("CONTA", o); } };
  const termo = nivel(["*", "/", "%"], fator), soma = nivel(["+", "-"], termo), expr = nivel(["<", ">", "=="], soma);
  const bloco = () => { quer("{"); while (t[i] && t[i] !== "}") comando(); quer("}"); };
  function comando() {
    const p = t[i++];
    if (p === "mostre") { expr(); quer(";"); emite("MOSTRA"); }
    else if (p === "enquanto") {
      const volta = cod.length; expr();
      const sai = emite("PULA_SE_FALSO"); bloco(); emite("PULA", volta); cod[sai][1] = cod.length;
    } else if (p === "se") {
      expr(); const falso = emite("PULA_SE_FALSO"); bloco();
      if (t[i] === "senao") { i++; const fim = emite("PULA"); cod[falso][1] = cod.length; bloco(); cod[fim][1] = cod.length; }
      else cod[falso][1] = cod.length;
    } else if (/^[a-z]/.test(p)) { quer("="); expr(); quer(";"); emite("GUARDA", p); }
    else throw new Error(`não esperava "${p}"`);
  }
  while (i < t.length) comando();
  return cod;
}
const contas = { "+": (a, b) => a + b, "-": (a, b) => a - b, "*": (a, b) => a * b, "/": (a, b) => a / b, "%": (a, b) => a % b,
                 "<": (a, b) => a < b, ">": (a, b) => a > b, "==": (a, b) => a === b };
function executar(cod, limite = 100000) {
  const pilha = [], v = {}, saida = []; let pc = 0;
  while (pc < cod.length) {
    if (!limite--) throw new Error("rodou demais: laço infinito?");
    const [op, x] = cod[pc++];
    if (op === "EMPILHA") pilha.push(x);
    else if (op === "LE") { if (!(x in v)) throw new Error(`"${x}" ainda não tem valor`); pilha.push(v[x]); }
    else if (op === "GUARDA") v[x] = pilha.pop();
    else if (op === "MOSTRA") saida.push(pilha.pop());
    else if (op === "PULA") pc = x;
    else if (op === "PULA_SE_FALSO") { if (!pilha.pop()) pc = x; }
    else { const b = pilha.pop(), a = pilha.pop(); pilha.push(contas[x](a, b)); }
  }
  return saida.join(" ");
}
const programas = {
  "primos": `n = 2;
    enquanto n < 30 {
      d = 2; primo = 1;
      enquanto d * d < n + 1 { se n % d == 0 { primo = 0; } d = d + 1; }
      se primo { mostre n; }
      n = n + 1;
    }`,
  "precedência": "mostre 2 + 3 * 4; mostre (2 + 3) * 4; mostre 8 - 3 - 2;",
  "sem ponto e vírgula": "x = 5 mostre x;",
  "nome errado": "x = 5; mostre y;",
  "infinito": "x = 1; enquanto x > 0 { x = x + 1; }",
};
for (const [nome, fonte] of Object.entries(programas)) {
  try { console.log(`${nome}: ${executar(compilar(fonte))}`); } catch (e) { console.log(`${nome}: ERRO, ${e.message}`); }
}
```

Em cerca de 60 linhas, uma linguagem com variáveis, decisões, laços, mensagens de erro e proteção contra laço infinito. Não falta nenhuma fase: elas só estão mais juntas do que num compilador grande, em que cada uma ocupa uma pasta inteira. Procure cada peça antes de avançar.

```passos Reconheça cada fase no código
a expressão regular na 2ª linha
> Análise léxica.
---
fator, termo, soma, expr, bloco, comando
> Análise sintática, uma função por regra.
---
emite(...) e cod[sai][1] = ...
> Geração de bytecode, com os remendos dos saltos.
---
executar: o laço com pc e pilha
> A máquina virtual.
---
"ainda não tem valor"
> Uma checagem semântica, feita durante a execução.
```

## Como testar um compilador

- Programas pequenos com a saída conhecida.
- Programas **errados**, conferindo a mensagem.
- **Comparar** com outra implementação: o mesmo programa em Python deve dar o mesmo resultado.
- Gerar programas ao acaso (*fuzzing*). Uma ferramenta assim, a Csmith, achou centenas de defeitos no GCC e no Clang.

## Desafios

1. **Fácil:** acrescente `!=` e `<=`.
2. **Fácil:** o sinal negativo, `x = -5;`.
3. **Médio:** textos, com `mostre "oi";`.
4. **Médio:** um `repita 5 { ... }`.
5. **Difícil:** funções com parâmetros. Você vai precisar de uma pilha de quadros.
6. **Difícil:** dobra de constantes antes de emitir.
7. **Aberto:** faça uma linguagem para um problema **seu**. Comandos para um robô de sumô, receitas, regras de um jogo.

## O que você ganhou

Daqui em diante, mensagens de erro serão pistas, e não insultos. Você sabe por que falta um `;` "na linha de baixo", o que é um *undefined reference*, por que o primeiro minuto de um programa Java é lento. E sabe que uma linguagem de programação é só um programa que alguém escreveu.

?? No caso "sem ponto e vírgula", o erro diz: esperava ";" e achei "mostre". Por que o erro aparece **depois** do lugar onde o ponto e vírgula faltou?
== Porque, até ler `mostre`, ainda era possível que a expressão continuasse, como em `x = 5 + 1`.
== Por isso, quando a linha apontada parece certa, olhe o fim da **anterior**.

? Neste compilador, a precedência entre * e + vem
+ da ordem em que as funções se chamam
- de uma tabela de prioridades no processador
- do analisador léxico
- da máquina virtual
= soma chama termo, e termo resolve as multiplicações antes de voltar.
? Por que a máquina virtual tem um limite de passos?
+ Não há como saber, em geral, se um programa vai parar
- Para o programa terminar sempre no mesmo tempo
- Porque a pilha é pequena
- Para esconder erros
= É a consequência prática do problema da parada.
? Uma boa forma de testar um compilador é
+ comparar a saída com a de outra implementação da mesma linguagem
- ler o código uma vez
- testar somente programas corretos, escritos por quem criou a linguagem
- medir apenas a velocidade
= Diferenças apontam defeitos em um dos dois.
