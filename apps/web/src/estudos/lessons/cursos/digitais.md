mercado: Quem entende lógica digital programa microcontroladores melhor, lê folhas de dados e trabalha com FPGA e projeto de chips, áreas com poucos profissionais no Brasil.
referencias:
- Ronald Tocci. **Sistemas digitais: princípios e aplicações**. O mais usado, claro e cheio de exemplos.
- David Harris e Sarah Harris. **Projeto digital e arquitetura de computadores**. Vai da porta lógica ao processador.
- Noam Nisan e Shimon Schocken. [Nand2Tetris](https://www.nand2tetris.org/). Construa um computador inteiro a partir de uma porta. Gratuito.
- [Logisim-evolution](https://github.com/logisim-evolution/logisim-evolution), simulador livre para montar circuitos no computador.

# Contar em outras bases
> Bases
Você conta de dez em dez porque tem dez dedos. Um circuito tem dois estados fáceis de distinguir, ligado e desligado, então conta de dois em dois. A matemática é a mesma; mudam os símbolos.

## O valor depende da posição

Em 352, o 3 vale 300. Cada posição é uma potência de 10. Em binário, cada posição é uma potência de 2:

$ 1101₂ = 1×8 + 1×4 + 0×2 + 1×1 = 13

Um algarismo binário é um **bit**; oito, um **byte**. Com n bits há 2ⁿ combinações, de 0 a 2ⁿ - 1. Um byte vai de 0 a 255.

Decore as potências: 1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024. Elas vão aparecer para sempre.

## De decimal para binário

Divida por 2 e guarde os restos. Leia de baixo para cima.

```passos 25 em binário
25 ÷ 2 = 12   resto 1
> O primeiro resto é o bit da direita: diz se é ímpar.
---
25 ÷ 2 = 12   resto 1
12 ÷ 2 = 6    resto 0
> Segue dividindo o quociente.
---
25 ÷ 2 = 12   resto 1
12 ÷ 2 = 6    resto 0
 6 ÷ 2 = 3    resto 0
 3 ÷ 2 = 1    resto 1
 1 ÷ 2 = 0    resto 1
> Para quando chega a zero.
---
11001
> De baixo para cima. Confira: 16 + 8 + 1 = 25.
```

## Hexadecimal: o binário para humanos

Base 16, com os símbolos 0 a 9 e A a F. O motivo de existir: **cada algarismo hexadecimal são exatamente 4 bits**. A conversão é direta, sem contas.

| Hex | Bin | Hex | Bin |
|---|---|---|---|
| 0 | 0000 | 8 | 1000 |
| 1 | 0001 | 9 | 1001 |
| 2 | 0010 | A (10) | 1010 |
| 3 | 0011 | B (11) | 1011 |
| 4 | 0100 | C (12) | 1100 |
| 5 | 0101 | D (13) | 1101 |
| 6 | 0110 | E (14) | 1110 |
| 7 | 0111 | F (15) | 1111 |

1011 0110 é B6. A cor `#00B0F0` são três bytes: vermelho 0, verde 176, azul 240. Endereços de memória e códigos de erro também aparecem assim, com o prefixo `0x`.

```python rodar
def para_base(n, b):
    simbolos = "0123456789ABCDEF"
    s = ""
    while n > 0:
        s = simbolos[n % b] + s
        n //= b
    return s or "0"

def de_base(texto, b):
    n = 0
    for c in texto:
        n = n * b + "0123456789ABCDEF".index(c)
    return n

for n in [25, 182, 1000]:
    print(n, "=", para_base(n, 2), "em binário =", para_base(n, 16), "em hexa")
print(de_base("B6", 16), de_base("1101", 2))
```

Olhe `de_base`: a cada algarismo, multiplica o que tem pela base e soma. É o jeito mais rápido de converter, inclusive de cabeça.

## Quilo ou kibi?

1 KB são 1.000 ou 1.024 bytes? Fabricantes de disco usam 1.000; a memória é organizada em 1.024. O nome correto deste é **KiB**. Por isso um disco de 1 TB aparece com 931 GiB no Windows, sem que ninguém tenha roubado nada.

## Texto também é número

Cada caractere tem um código. Na tabela ASCII, `A` é 65 e `a` é 97: a diferença é 32, um único bit. O Unicode dá um código a cada símbolo de todas as escritas, e o UTF-8 os grava em 1 a 4 bytes.

```python rodar
for c in "Aaé":
    codigo = c.encode("utf-8")
    print(c, ord(c), [hex(b) for b in codigo])
```

?? Por que 0,1 não pode ser escrito exatamente em binário, se em decimal é tão simples?
== Uma fração só termina numa base se os fatores do denominador dividem a base. 1/10 tem o fator 5, que não divide 2. Em binário, é a dízima 0,000110011001100…
== É o mesmo problema de 1/3 em decimal. Por isso 0,1 + 0,2 dá 0,30000000000000004 em quase toda linguagem.

? Quanto é 10110 em decimal?
+ 22
- 26
- 20
- 44
= 16 + 4 + 2.
? Qual é o hexadecimal de 1111 0101?
+ F5
- 5F
- E5
- 155
= 1111 é F, e 0101 é 5.
? Quantos valores diferentes cabem em 10 bits?
+ 1024
- 1000
- 1023
- 20
= 2¹⁰ = 1024. O maior deles é 1023, porque começa do zero.

# Aritmética binária e números negativos
> Aritmética, Bases
Somar em binário é igual a somar em decimal, com o "vai um" chegando mais cedo. O desafio é outro: como escrever um número negativo usando só zeros e uns? A solução adotada por todos os computadores é uma das ideias mais espertas da área.

## Somar

0 + 0 = 0; 0 + 1 = 1; 1 + 1 = 10 (zero, vai um); 1 + 1 + 1 = 11.

```passos 0110 + 0111 (6 + 7)
  0110
+ 0111
  ----
     1
> 0 + 1 = 1.
---
    1
  0110
+ 0111
  ----
    01
> 1 + 1 = 10: escreve 0, vai 1.
---
   11
  0110
+ 0111
  ----
   101
> 1 + 1 + 1 = 11: escreve 1, vai 1.
---
   11
  0110
+ 0111
  ----
  1101
> 0 + 0 + 1 = 1. Resultado: 13.
```

## Complemento de dois

Pense num velocímetro de carro que marca 0000. Ande um quilômetro para trás: ele mostra 9999. Então 9999 pode fazer o papel de -1! Some 1 e dá 0000, com um "vai um" que se perde.

Em binário com 4 bits, -1 é 1111. Para trocar o sinal: **inverta todos os bits e some 1**.

5 = 0101. Invertido: 1010. Mais 1: 1011. É o -5. Confira: 0101 + 1011 = 1 0000; o quinto bit cai fora, e sobra zero.

| Bits | Sem sinal | Com sinal |
|---|---|---|
| 0000 | 0 | 0 |
| 0111 | 7 | 7 |
| 1000 | 8 | -8 |
| 1011 | 11 | -5 |
| 1111 | 15 | -1 |

O bit da esquerda indica o sinal: seu peso é negativo (-8, no caso de 4 bits). Há um negativo a mais que os positivos, porque o zero ocupa um lugar do lado de cá.

O grande ganho: **subtrair é somar**. O circuito calcula a - b fazendo a + (inverso de b) + 1. Um só somador faz as duas contas, sem saber de sinais.

```python rodar
def bits(n, tam):
    return "".join(str((n >> i) & 1) for i in range(tam - 1, -1, -1))

def com_sinal(n, tam):
    n &= (1 << tam) - 1
    return n - (1 << tam) if n >> (tam - 1) else n

for n in [5, -5, -1, -128, 127]:
    print("%5d -> %s" % (n, bits(n, 8)))
print("127 + 1 em 8 bits =", com_sinal(127 + 1, 8))
print("3 - 5 =", com_sinal(3 + (~5 & 255) + 1, 8))
```

## Estouro

Com 8 bits, 127 + 1 dá -128. Isso é o **estouro** (*overflow*). Como o circuito percebe? Somando dois positivos e obtendo um negativo, ou o contrário.

Em 1996, o foguete Ariane 5 explodiu 37 segundos após a decolagem porque um número grande demais foi colocado num inteiro de 16 bits. Em 2038, relógios que contam os segundos desde 1970 em 32 bits vão estourar e voltar a 1901.

## Operações bit a bit

Muito usadas em microcontroladores, em que cada bit de um registrador liga ou desliga algo.

- Ligar o bit n: `x | (1 << n)`
- Desligar o bit n: `x & ~(1 << n)`
- Inverter o bit n: `x ^ (1 << n)`
- Ler o bit n: `(x >> n) & 1`

```c rodar
#include <stdio.h>

int main() {
    int portas = 0;
    portas = portas | (1 << 3);
    portas = portas | (1 << 0);
    printf("ligou 3 e 0: %d\n", portas);
    portas = portas & ~(1 << 0);
    printf("desligou 0: %d\n", portas);
    printf("bit 3 = %d, bit 1 = %d\n", (portas >> 3) & 1, (portas >> 1) & 1);
    printf("5 << 1 = %d, 20 >> 2 = %d\n", 5 << 1, 20 >> 2);
    return 0;
}
```

Deslocar para a esquerda multiplica por 2; para a direita, divide.

## Números com vírgula

O padrão IEEE 754 usa notação científica em binário: um bit de sinal, um expoente e uma fração. Com 32 bits, cerca de 7 algarismos de precisão; com 64, cerca de 16. Os números representáveis são **densos perto do zero e raros longe dele**. Acima de 2⁵³, nem todos os inteiros existem.

?? Um byte vale 11111110. Quanto é, lido sem sinal e lido com sinal?
== Sem sinal: 254. Com sinal: -2, porque é um a menos que 11111111, que é -1.
== Os bits são os mesmos. O significado está em quem lê, e o tipo da variável é que decide.

? Qual é a representação de -3 em complemento de dois com 4 bits?
+ 1101
- 1011
- 1100
- 0011
= 3 = 0011; invertido, 1100; mais 1, 1101.
? Em 8 bits com sinal, 100 + 50 resulta em
+ -106
- 150
- 127
- 22
= 150 passa de 127 e dá a volta: 150 - 256 = -106. É um estouro.
? Que operação desliga só o bit 2 de x?
+ x & ~(1 << 2)
- x | (1 << 2)
- x ^ 2
- x >> 2
= A máscara tem 1 em tudo, menos no bit 2. O "e" conserva os demais.

# Portas lógicas e álgebra booleana
> Álgebra booleana
Em 1937, Claude Shannon, aos 21 anos, mostrou em seu mestrado que circuitos com chaves obedecem à lógica de George Boole, criada quase um século antes. Projetar circuitos deixou de ser arte e virou matemática.

## As portas

@portas

| Porta | Saída 1 quando | Expressão |
|---|---|---|
| NOT | a entrada é 0 | A' |
| AND | todas são 1 | A·B |
| OR | alguma é 1 | A + B |
| NAND | nem todas são 1 | (A·B)' |
| NOR | nenhuma é 1 | (A + B)' |
| XOR | são diferentes | A ⊕ B |

Aqui, `+` é OU e `·` é E. Não confunda com aritmética: 1 + 1 = 1.

Por dentro, uma porta são poucos **transistores**, chaves minúsculas controladas por tensão. Um NAND usa quatro. Um processador atual tem dezenas de bilhões deles.

## As leis

| Lei | OU | E |
|---|---|---|
| Identidade | A + 0 = A | A·1 = A |
| Dominação | A + 1 = 1 | A·0 = 0 |
| Repetição | A + A = A | A·A = A |
| Complemento | A + A' = 1 | A·A' = 0 |
| Absorção | A + A·B = A | A·(A + B) = A |
| De Morgan | (A + B)' = A'·B' | (A·B)' = A' + B' |

Cada linha tem duas versões: troque E por OU e 0 por 1. É a **dualidade**.

## Simplificar é economizar

Menos portas significam menos área, menos energia e mais velocidade.

```passos F = A·B + A·B' + A'·B
A·B + A·B' + A'·B
> Três portas E, duas inversoras, um OU.
---
A·(B + B') + A'·B
> Põe A em evidência.
---
A·1 + A'·B = A + A'·B
> B + B' é sempre 1.
---
(A + A')·(A + B)
> Distributiva, na versão que não existe na aritmética comum.
---
A + B
> Uma única porta OU faz o mesmo.
```

## Da tabela para a expressão

Dado qualquer comportamento em tabela, a expressão sai mecanicamente: para cada linha com saída 1, escreva um E com as entradas (negadas, se forem 0). Depois junte tudo com OU. É a **soma de produtos**.

```python rodar
def soma_de_produtos(nomes, f):
    termos = []
    n = len(nomes)
    for i in range(2 ** n):
        v = [(i >> (n - 1 - k)) & 1 for k in range(n)]
        if f(*v):
            termos.append("·".join(nomes[k] + ("" if v[k] else "'") for k in range(n)))
    return " + ".join(termos)

print("maioria:", soma_de_produtos("ABC", lambda a, b, c: a + b + c >= 2))
print("XOR:", soma_de_produtos("AB", lambda a, b: a != b))
```

Isso prova algo forte: **qualquer** função lógica pode ser feita com NOT, AND e OR. E, como NAND faz os três, só com NAND.

```python rodar
def nand(a, b): return 0 if a and b else 1
def nao(a): return nand(a, a)
def e(a, b): return nao(nand(a, b))
def ou(a, b): return nand(nao(a), nao(b))
def xor(a, b):
    m = nand(a, b)
    return nand(nand(a, m), nand(b, m))

print("a b | e ou xor")
for a in (0, 1):
    for b in (0, 1):
        print(a, b, "|", e(a, b), ou(a, b), " ", xor(a, b))
```

## O mundo não é ideal

- **Níveis:** "1" é uma faixa de tensão. Em 3,3 V, algo acima de uns 2 V. Entre as faixas, terra de ninguém.
- **Atraso:** a saída leva um tempinho, na casa de bilionésimos de segundo ou menos.
- **Entrada solta:** um pino sem ligação capta ruído e lê valores aleatórios. Use um resistor que o puxe para 0 ou 1.

?? Um alarme toca (S) se o sistema está ligado (L) e a porta (P) ou a janela (J) abriu. Escreva S e calcule quantas portas são necessárias só com NAND.
== S = L·(P + J).
== Distribuindo, L·P + L·J. Por De Morgan, isso é NAND(NAND(L, P), NAND(L, J)): três portas NAND. Soma de produtos vira NAND de NANDs, um truque clássico.

? Simplifique A + A·B.
+ A
- B
- A·B
- 1
= Absorção: se A é 1, tudo é 1; se A é 0, tudo é 0. B não importa.
? Pela lei de De Morgan, (A·B)' é igual a
+ A' + B'
- A'·B'
- A + B
- (A + B)'
= A negação entra e troca o E por OU.
? Com qual porta, sozinha, se constrói qualquer circuito lógico?
+ NAND
- AND
- OR
- XOR
= Ligando as duas entradas ela vira NOT, e daí saem as demais. A NOR também serve.

# Mapas de Karnaugh
> Mapa de Karnaugh, Álgebra booleana
Simplificar com álgebra exige inspiração. Em 1953, Maurice Karnaugh criou um método visual em que você **enxerga** a simplificação. Funciona muito bem até quatro variáveis.

## A ideia

Dois termos que diferem em uma só variável se fundem: A·B·C + A·B·C' = A·B. O mapa coloca lado a lado exatamente as combinações que diferem em um bit.

Por isso a ordem das colunas é **00, 01, 11, 10**, e não 00, 01, 10, 11. Essa sequência, em que só um bit muda por vez, é o **código Gray**.

## Receita

1. Coloque 1 nas casas em que a saída é 1.
2. Circule grupos de 1, 2, 4, 8 ou 16 uns, sempre retângulos.
3. Faça os grupos **maiores** possíveis e em **menor número**.
4. Os grupos podem se sobrepor e **dar a volta** nas bordas.
5. Em cada grupo, ficam só as variáveis que **não mudam**.

```passos Função maioria de três
          BC
        00 01 11 10
   A 0 | 0  0  1  0
     1 | 0  1  1  1
> A saída é 1 quando pelo menos dois são 1.
---
        00 01 11 10
   A 0 | 0  0 [1] 0
     1 | 0  1 [1] 1
> Grupo vertical na coluna 11: A muda, B e C valem 1. Termo: B·C.
---
        00 01 11 10
   A 0 | 0  0  1  0
     1 | 0 [1  1] 1
> Grupo na linha de baixo: A = 1 e C = 1. Termo: A·C.
---
        00 01 11 10
   A 0 | 0  0  1  0
     1 | 0  1 [1  1]
> Último grupo: A = 1 e B = 1. Termo: A·B.
---
F = A·B + A·C + B·C
> De quatro termos com três variáveis para três termos com duas.
```

## Dar a volta

As bordas se tocam: a coluna 00 é vizinha da coluna 10. Num mapa de quatro variáveis, os quatro **cantos** formam um grupo. Imagine o mapa enrolado como uma rosquinha.

```texto
          CD
        00 01 11 10
AB 00 |  1  0  0  1
   01 |  0  0  0  0
   11 |  0  0  0  0
   10 |  1  0  0  1

Os quatro cantos: B = 0 e D = 0  ->  F = B'·D'
```

## Tanto faz

Às vezes, uma combinação nunca ocorre. Um mostrador recebe um algarismo de 0 a 9 em 4 bits; de 10 a 15, a saída não importa. Marque com **X** e trate como 1 ou 0, o que der o maior grupo. É liberdade gratuita.

## Um caso real: o mostrador de sete segmentos

```texto
     aaa
    f   b
    f   b
     ggg
    e   c
    e   c
     ddd
```

```python rodar
SEG = {0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc",
       5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg"}

def mostrar(n):
    s = SEG[n]
    p = lambda x, c: c if x in s else " "
    return [" " + p("a", "_") + " ",
            p("f", "|") + p("g", "_") + p("b", "|"),
            p("e", "|") + p("d", "_") + p("c", "|")]

linhas = ["", "", ""]
for n in [2, 0, 2, 7]:
    for i, l in enumerate(mostrar(n)):
        linhas[i] += l + " "
print("\n".join(linhas))
print("segmento e acende em:", [n for n in range(10) if "e" in SEG[n]])
```

O segmento **e** acende em 0, 2, 6 e 8. Com o mapa e os "tanto faz", a expressão é apenas B'·D' + C·D', onde D é o bit menos significativo.

```python rodar
E = {0, 2, 6, 8}
for n in range(10):
    B, C, D = (n >> 2) & 1, (n >> 1) & 1, n & 1
    f = (not B and not D) or (C and not D)
    assert bool(f) == (n in E)
print("expressão conferida para os 10 algarismos")
```

## E com mais variáveis?

A partir de cinco, o mapa fica confuso. O método tabular de **Quine-McCluskey** faz o mesmo de forma sistemática, e programas usam heurísticas para funções com centenas de entradas. Ninguém projeta um chip à mão com mapas; mas quem os entende sabe o que a ferramenta está fazendo.

?? Um grupo de 8 casas num mapa de 4 variáveis resulta em um termo com quantas variáveis?
== Uma. Cada vez que o grupo dobra, uma variável some: 1 casa tem 4 variáveis; 2 casas, 3; 4 casas, 2; 8 casas, 1.
== Por isso vale a pena sempre buscar o maior grupo.

? Por que as colunas do mapa seguem a ordem 00, 01, 11, 10?
+ Para que casas vizinhas difiram em um só bit
- Por ordem crescente de valor
- Para deixar os uns no centro
- Porque 10 nunca ocorre
= É o código Gray. Sem isso, juntar vizinhas não eliminaria uma variável.
? Num mapa de 3 variáveis, um grupo de 4 casas gera um termo com
+ 1 variável
- 2 variáveis
- 3 variáveis
- 4 variáveis
= O grupo de 4 elimina duas das três.
? O que se faz com as combinações marcadas com X (tanto faz)?
+ Usam-se como 1 ou como 0, conforme ajudar a simplificar
- São sempre 0
- São sempre 1
- São tratadas sempre como 0, para não acender nenhuma saída
= Como nunca ocorrem, a saída delas não importa.

# Circuitos combinacionais
> Combinacionais, Aritmética
Num circuito **combinacional**, a saída depende só das entradas daquele instante. Ele não lembra de nada. Com esse tipo de bloco se fazem as contas e as escolhas de um processador.

## Meio somador e somador completo

Somar dois bits dá duas saídas: a soma (A ⊕ B) e o vai-um (A·B). É o **meio somador**. Para as colunas seguintes, é preciso aceitar também o vai-um que chega: é o **somador completo**, com três entradas.

- Soma = A ⊕ B ⊕ Cin
- Cout = A·B + Cin·(A ⊕ B)

Encadeando oito deles, somam-se bytes:

```python rodar
def somador(a, b, cin):
    s = a ^ b ^ cin
    cout = (a & b) | (cin & (a ^ b))
    return s, cout

def somar(x, y, n=8, subtrai=0):
    c, r = subtrai, 0
    for i in range(n):
        a = (x >> i) & 1
        b = ((y >> i) & 1) ^ subtrai
        s, c = somador(a, b, c)
        r |= s << i
    return r, c

print("90 + 37 =", somar(90, 37))
print("90 - 37 =", somar(90, 37, 8, 1))
print("200 + 100 =", somar(200, 100), "(estourou: vai-um = 1)")
```

Um único sinal, `subtrai`, inverte os bits de y (com XOR) e injeta o +1. Lá está o complemento de dois, de graça.

```passos O vai-um viaja
 bit 3    bit 2    bit 1    bit 0
[  ?  ]  [  ?  ]  [  ?  ]  [ ok  ]
> 1111 + 0001. O bit 0 fica pronto e gera vai-um.
---
[  ?  ]  [  ?  ]  [ ok  ]<-[ ok  ]
> O bit 1 só pode terminar depois do bit 0.
---
[ ok  ]<-[ ok  ]<-[ ok  ]<-[ ok  ]
> O último esperou por todos. Com 64 bits, essa fila seria lenta.
```

A saída é calcular os vai-uns **antecipadamente**, com mais portas em paralelo (*carry lookahead*). É a troca eterna do hardware: mais área por mais velocidade.

## Multiplexador: escolher

Um **mux** tem várias entradas de dados, uma saída e bits de seleção. É o `if` do hardware.

$ saída = S'·A + S·B

Em software, só um lado do `if` é executado. Em hardware, **os dois lados são calculados**, e o mux escolhe. Um mux de 2ⁿ entradas também implementa qualquer função de n variáveis: ligue a tabela-verdade nas entradas. As FPGAs são feitas de milhares dessas tabelas.

## Decodificador: apontar

Recebe n bits e ativa **uma** entre 2ⁿ saídas. O endereço 101 ativa a linha 5. É assim que a memória encontra a posição pedida. O contrário é o codificador.

## Uma pequena ULA

A **unidade lógica e aritmética** calcula várias coisas ao mesmo tempo, e um mux escolhe o que sai.

```python rodar
def ula(op, a, b):
    resultados = {
        "000": (a + b) & 255,
        "001": (a - b) & 255,
        "010": a & b,
        "011": a | b,
        "100": a ^ b,
        "101": 1 if a < b else 0,
    }
    r = resultados[op]
    return r, "zero" if r == 0 else ""

for op, nome in [("000", "soma"), ("001", "subtrai"), ("010", "e"), ("101", "menor")]:
    print(nome, ula(op, 12, 12))
```

O aviso **zero** é como o processador decide um `if (a == b)`: subtrai e olha se deu zero.

## Atraso e caminho crítico

A saída só é confiável depois que o sinal atravessa o caminho mais longo, o **caminho crítico**. Ele define a velocidade máxima. Durante a transição, podem surgir valores errados por um instante, chamados *glitches*. A próxima aula mostra como se proteger deles.

?? Como fazer um comparador de igualdade de 8 bits com portas?
== Compare bit a bit com XNOR (dá 1 quando são iguais) e junte as oito saídas com um E.
== É combinacional e rápido: todos os bits são comparados ao mesmo tempo. Uma memória cache faz centenas dessas comparações a cada acesso.

? Quais são a soma e o vai-um de 1 + 1 + 1 em um somador completo?
+ Soma 1, vai-um 1
- Soma 0, vai-um 1
- Soma 1, vai-um 0
- Soma 3, vai-um 0
= 3 em binário é 11.
? Quantos bits de seleção tem um multiplexador de 8 entradas?
+ 3
- 8
- 4
- 1
= 2³ = 8.
? O que caracteriza um circuito combinacional?
+ A saída depende apenas das entradas atuais
- Ele guarda o valor anterior
- Ele precisa de um relógio
- Ele só tem uma entrada
= Não há memória. Quem lembra do passado são os circuitos sequenciais.

# Memória: latches e flip-flops
> Sequenciais
Até aqui, os circuitos esqueciam tudo. Para contar, guardar ou seguir passos, é preciso **memória**. O truque para criá-la é simples e genial: ligar a saída de volta à entrada.

## O latch SR

Duas portas NOR, cada uma alimentando a outra. Com S = 1 (*set*), a saída Q vai a 1. Com R = 1 (*reset*), vai a 0. E com S = R = 0? **Mantém o que estava.** Isso é um bit de memória.

```python rodar
def nor(a, b): return 0 if a or b else 1

q, nq = 0, 1
def latch(s, r):
    global q, nq
    for i in range(4):
        q, nq = nor(r, nq), nor(s, q)
    return q

for nome, s, r in [("set", 1, 0), ("nada", 0, 0), ("reset", 0, 1), ("nada", 0, 0)]:
    print("%-6s S=%d R=%d -> Q=%d" % (nome, s, r, latch(s, r)))
```

As duas linhas "nada" têm as mesmas entradas e saídas diferentes. É a prova de que há memória. S = R = 1 é proibido: ao soltar os dois juntos, ninguém sabe quem ganha.

## Um relógio para pôr ordem

Num circuito grande, sinais chegam em momentos diferentes. Quando é seguro gravar? Um **relógio** (*clock*) marca o compasso: um sinal que alterna 0 e 1 sem parar. A 3 GHz, três bilhões de vezes por segundo.

O **flip-flop D** copia a entrada D para a saída Q **apenas no instante da subida** do relógio. No resto do tempo, ignora o que se passa.

```passos Um flip-flop D no tempo
clock  __|‾‾|__|‾‾|__|‾‾|__
D      __|‾‾‾‾‾‾‾‾|________
Q      ??
> A cada subida do relógio, Q copia D.
---
clock  __|‾‾|__|‾‾|__|‾‾|__
D      __|‾‾‾‾‾‾‾‾|________
Q      __|‾‾‾‾‾
> Primeira subida: D é 1, então Q vira 1.
---
clock  __|‾‾|__|‾‾|__|‾‾|__
D      __|‾‾‾‾‾‾‾‾|________
Q      __|‾‾‾‾‾‾‾‾‾‾‾|_____
> Na terceira subida, D já caiu. Q só muda ali, e não quando D mudou.
```

O **latch** é sensível ao nível (transparente enquanto habilitado); o **flip-flop**, à borda. Quase todo projeto usa flip-flops.

## Registradores

Oito flip-flops com o mesmo relógio formam um **registrador** de 8 bits. Se a saída de um entra no próximo, tem-se um **registrador de deslocamento**: os bits andam em fila. Assim funciona a comunicação serial, e assim três pinos de um Arduino controlam oito LEDs.

```python rodar
reg = [0] * 8
for bit in [1, 0, 1, 1, 0, 0, 1, 0]:
    reg = [bit] + reg[:-1]
    print("".join(str(b) for b in reg))
```

## Quão rápido pode ser o relógio?

Entre dois registradores há lógica combinacional. O sinal precisa sair do primeiro, atravessar tudo e chegar **um pouco antes** da próxima subida.

$ período ≥ atraso do flip-flop + caminho crítico + tempo de preparação

Se o caminho mais lento leva 2 ns ao todo, o máximo é 500 MHz. Para ir além, corte a lógica ao meio com outro registrador: cada resultado demora mais ciclos, mas saem mais por segundo. É o **pipeline**.

## Metaestabilidade

Se D muda **exatamente** na subida, o flip-flop pode ficar indeciso, com a saída no meio do caminho por um tempo imprevisível. Isso acontece com sinais de fora, como um botão. A defesa é passar o sinal por dois flip-flops em série antes de usá-lo.

E os botões têm outro problema: o contato **quica** por alguns milissegundos, e um aperto vira dez. Espere uns 20 ms antes de aceitar.

?? Por que não ligar tudo sem relógio, cada parte avisando à seguinte quando terminou?
== Existem circuitos assim, assíncronos, que podem gastar menos energia. Mas são muito difíceis de projetar e testar.
== O relógio simplifica: basta garantir que tudo caiba num período. É uma troca de eficiência por tranquilidade.

? Em um latch SR de portas NOR, o que acontece com S = 0 e R = 0?
+ A saída mantém o valor anterior
- A saída vai a 0
- A saída vai a 1
- É uma combinação proibida
= É o estado de memória. O proibido é S = R = 1.
? Quando um flip-flop D atualiza a saída?
+ Na borda do relógio
- Sempre que D muda
- Enquanto o relógio está em 0
- Quando é desligado
= Mudanças em D fora desse instante são ignoradas.
? O caminho mais lento entre dois registradores leva 5 ns, com tudo incluído. Qual é a frequência máxima?
+ 200 MHz
- 5 GHz
- 50 MHz
- 500 MHz
= 1 ÷ 5 ns = 0,2 GHz.

# Contadores e divisores
> Sequenciais
Um relógio digital, um cronômetro, o tempo de um semáforo, a frequência de um motor: tudo começa com um circuito que sabe contar.

## Contar é dividir

Ligue um flip-flop para inverter a si mesmo a cada pulso. A saída alterna 0, 1, 0, 1: metade da frequência do relógio. Ligue outro na saída dele: um quarto. Com três, os bits, lidos juntos, contam de 0 a 7.

```passos Três flip-flops contando
pulso   Q2 Q1 Q0
  0      0  0  0
> Início.
---
pulso   Q2 Q1 Q0
  0      0  0  0
  1      0  0  1
  2      0  1  0
> Q0 inverte sempre. Q1 inverte quando Q0 volta a zero.
---
pulso   Q2 Q1 Q0
  3      0  1  1
  4      1  0  0
> Q2 só muda a cada quatro pulsos.
---
Q0: 1/2 da frequência    Q1: 1/4    Q2: 1/8
> O mesmo circuito é contador e divisor de frequência.
```

Os relógios de pulso têm um cristal que vibra **32.768** vezes por segundo. É 2¹⁵: quinze flip-flops, e sai exatamente um pulso por segundo.

## Assíncrono ou síncrono

No contador **em cascata** (assíncrono), cada flip-flop é disparado pelo anterior. É simples, mas a mudança se propaga como fofoca: ao passar de 0111 para 1000, por instantes aparecem 0110, 0100, 0000.

No **síncrono**, todos recebem o mesmo relógio, e uma lógica decide quem inverte: o bit i muda quando todos os anteriores são 1. Todos trocam juntos. É o que se usa em projetos sérios.

## Contar até onde eu quiser

Para contar de 0 a 9, detecte o 9 e volte a 0 no próximo pulso.

```python rodar
class Contador:
    def __init__(self, modulo):
        self.modulo, self.valor = modulo, 0
    def pulso(self):
        self.valor += 1
        if self.valor == self.modulo:
            self.valor = 0
            return 1
        return 0

unidade_s, dezena_s, minuto = Contador(10), Contador(6), Contador(60)
for tique in range(3725):
    if unidade_s.pulso():
        if dezena_s.pulso():
            minuto.pulso()
    if tique in (8, 9, 59, 3599, 3724):
        print("tique %4d: %02d:%d%d" % (tique + 1, minuto.valor, dezena_s.valor, unidade_s.valor))
```

Módulo 10 seguido de módulo 6: os segundos de um relógio. O vai-um de um alimenta o próximo.

## PWM: meio ligado

Um pino só sabe estar em 0 ou 1. Como deixar um LED com metade do brilho? Ligando e desligando **rápido demais para o olho**. Um contador e um comparador bastam:

$ saída = 1 enquanto contador < limite

```python rodar
def pwm(limite, periodo=16):
    return "".join("#" if c < limite else "_" for c in range(periodo))

for porcento in [25, 50, 75]:
    limite = 16 * porcento // 100
    print("%3d%% %s" % (porcento, pwm(limite) * 3))
```

A fração do tempo ligado é o **ciclo de trabalho**. Motores, fontes de alimentação e som digital usam essa ideia. O `analogWrite` do Arduino é isso.

## Temporizadores em microcontroladores

Eles são contadores com ajustes. Um relógio de 16 MHz dividido por 64 (o *prescaler*) dá 250 mil contagens por segundo. Contando até 250, tem-se um aviso a cada **1 ms**.

$ tempo = divisor × contagem ÷ frequência

Ajustando os dois números, você consegue quase qualquer intervalo, com precisão que um laço de espera jamais teria, e com o processador livre para outras coisas.

?? Com um relógio de 8 MHz, quero um aviso a cada 0,5 segundo usando um contador de 16 bits. Preciso de divisor?
== Meio segundo são 4 milhões de pulsos, e 16 bits só contam até 65.535. Precisa.
== Com divisor 64: 4.000.000 ÷ 64 = 62.500, que cabe. Com 8, daria 500.000, ainda grande demais.

? Quantos flip-flops são necessários para contar de 0 a 99 em binário?
+ 7
- 6
- 10
- 99
= 2⁷ = 128 ≥ 100, e 2⁶ = 64 não basta.
? Um sinal de 1 MHz passa por 4 flip-flops divisores em cascata. Qual é a frequência de saída?
+ 62,5 kHz
- 250 kHz
- 125 kHz
- 4 MHz
= Cada um divide por 2: 1 MHz ÷ 16.
? Um LED com PWM de 25% parece mais fraco porque
+ fica ligado um quarto do tempo
- recebe só um quarto da tensão
- a corrente é invertida
- o contador é mais lento
= A tensão é sempre a máxima quando está ligado. O olho faz a média.

# Máquinas de estados
> Sequenciais, Combinacionais
Um portão automático, um elevador, uma catraca, o protocolo da internet: todos podem ser descritos por **em que situação estou** e **o que me faz mudar**. A máquina de estados finitos é a ferramenta que liga circuitos, programas e teoria da computação.

## As peças

- **Estados:** as situações possíveis.
- **Entradas:** o que pode acontecer.
- **Transições:** de um estado, com uma entrada, para qual vou.
- **Saídas:** o que faço.

Em circuito: um registrador guarda o estado, uma lógica combinacional calcula o próximo, e outra calcula a saída.

```texto
           +-----------------+      +-------------+
entradas ->| lógica do       |----->| registrador |--+--> lógica
       +-->| próximo estado  |      | de estado   |  |    da saída -->
       |   +-----------------+      +-------------+  |
       +---------------------------------------------+
```

## Exemplo: o semáforo de pedestres

```passos Um cruzamento
[verde carros] --botão--> [amarelo]
> Alguém apertou o botão.
---
[amarelo] --3 s--> [vermelho carros, verde pedestre]
> O tempo também é uma entrada.
---
[verde pedestre] --15 s--> [pisca]
> Aviso de que vai fechar.
---
[pisca] --5 s--> [verde carros]
> Fecha o ciclo.
```

```python rodar
T = {
    ("carros", "botao"): "amarelo",
    ("amarelo", "tempo"): "pedestre",
    ("pedestre", "tempo"): "pisca",
    ("pisca", "tempo"): "carros",
}
SAIDA = {"carros": "carro VERDE    pedestre VERMELHO",
         "amarelo": "carro AMARELO  pedestre VERMELHO",
         "pedestre": "carro VERMELHO pedestre VERDE",
         "pisca": "carro VERMELHO pedestre PISCANDO"}

estado = "carros"
for evento in ["tempo", "botao", "botao", "tempo", "botao", "tempo", "tempo"]:
    estado = T.get((estado, evento), estado)
    print("%-6s -> %s" % (evento, SAIDA[estado]))
```

A tabela **é** o programa. Evento sem linha na tabela não muda nada: apertar o botão duas vezes é inofensivo. E veja que "os dois verdes ao mesmo tempo" não existe como estado, então nunca vai acontecer.

## Moore e Mealy

- **Moore:** a saída depende só do estado. Mais previsível.
- **Mealy:** depende do estado e da entrada. Costuma usar menos estados e reagir um pulso antes, mas pode deixar passar ruído da entrada.

## Detectar uma sequência

Um cadeado que abre com 1, 0, 1, 1. Cada estado significa "quanto do segredo já vi".

```python rodar
prox = {
    ("nada", 0): "nada",  ("nada", 1): "1",
    ("1", 0): "10",       ("1", 1): "1",
    ("10", 0): "nada",    ("10", 1): "101",
    ("101", 0): "10",     ("101", 1): "ABRE",
    ("ABRE", 0): "10",    ("ABRE", 1): "1",
}
e = "nada"
for b in [1, 0, 1, 0, 1, 1, 0, 1, 1]:
    e = prox[(e, b)]
    print(b, "->", e)
```

O detalhe que mais derruba gente: em "101", chegando um 0, **não** se volta a "nada", e sim a "10". O final do que foi visto já é o começo de uma nova tentativa. O segundo ABRE, no fim, aproveita o último 1 do primeiro.

## Do diagrama ao circuito

1. Desenhe os estados.
2. Dê um código binário a cada um. Com 5 estados, 3 bits.
3. Monte a tabela: estado atual e entrada → próximo estado.
4. Simplifique cada bit com Karnaugh ou com uma ferramenta.
5. Ligue aos flip-flops.

Outra opção é a codificação **one-hot**: um flip-flop por estado, só um ligado por vez. Gasta mais flip-flops e deixa a lógica simples e rápida. É comum em FPGAs.

## Não esqueça

- **Estado inicial:** o circuito acorda com valores aleatórios. Tenha um *reset*.
- **Estados que sobram:** com 3 bits e 5 estados, há 3 códigos inválidos. Mande todos para o inicial, ou um ruído trava a máquina para sempre.
- **Tempo máximo:** se o sensor de "porta fechada" quebrar, a máquina não pode esperar eternamente.

?? Em um robô de sumô, que estados você usaria?
== Esperando (5 segundos antes de começar), procurando, atacando e fugindo da borda.
== O sensor de borda deve ter prioridade em **todos** os estados. Colocar isso no desenho evita o clássico robô que persegue o adversário e cai da arena.

? Numa máquina de Moore, a saída depende
+ só do estado atual
- só da entrada
- do estado e da entrada
- do estado anterior
= Quando depende também da entrada, é uma máquina de Mealy.
? Quantos flip-flops, no mínimo, para uma máquina com 9 estados?
+ 4
- 3
- 9
- 5
= 2³ = 8 não basta; 2⁴ = 16 sim. Com one-hot, seriam 9.
? Por que tratar os códigos de estado não usados?
+ Um ruído pode levar a máquina a um deles, e ela precisa saber sair
- Eles gastam mais energia do que todos os estados usados pela máquina
- Porque a lei exige
- Para ter mais saídas
= Sem transições definidas, ela poderia ficar presa até alguém desligar.

# Conversores, memórias e barramentos
> Bases, Sequenciais
O mundo é contínuo: temperatura, som, luz. O circuito só entende zeros e uns. Esta aula mostra a fronteira entre os dois e como os blocos conversam entre si.

## Do contínuo ao número

Um **conversor analógico-digital** (ADC) mede uma tensão e devolve um inteiro. Dois ajustes importam.

**Resolução:** quantos degraus. Com 10 bits, 1.024 níveis. Numa faixa de 0 a 5 V, cada degrau vale 4,9 mV. Com 12 bits, 1,2 mV.

$ leitura = tensão ÷ referência × (2ⁿ − 1)

**Taxa de amostragem:** quantas medidas por segundo.

```python rodar
import math
def adc(tensao, bits=10, ref=5.0):
    return int(tensao / ref * (2 ** bits - 1) + 0.5)

for v in [0.0, 1.25, 2.5, 5.0]:
    print("%.2f V -> %d" % (v, adc(v)))
# sensor LM35: 10 mV por grau
leitura = 55
volts = leitura * 5.0 / 1023
print("LM35 leu", leitura, "-> %.1f °C" % (volts * 100))
```

## O teorema da amostragem

Para captar um sinal, amostre a **mais que o dobro** da sua maior frequência (Nyquist). O ouvido alcança 20 mil Hz, e por isso o CD usa 44.100 amostras por segundo.

Amostrando menos, surge uma frequência **falsa**: o *aliasing*. É por isso que rodas de carro parecem girar para trás nos filmes.

```passos Amostragem lenta demais
sinal real:   /\/\/\/\/\/\/\/\
> Uma onda rápida.
---
sinal real:   /\/\/\/\/\/\/\/\
amostras:     o     o     o     o
> Poucas medidas por ciclo.
---
o que se vê:  o----_____----‾‾‾‾o
> Ligando os pontos, aparece uma onda lenta que nunca existiu.
---
filtro -> conversor
> A defesa: cortar as frequências altas antes de converter. Depois, é tarde.
```

O caminho de volta, do número à tensão, é o DAC. Seu fone de ouvido depende de um.

## Tipos de memória

| Memória | Célula | Características |
|---|---|---|
| SRAM | 6 transistores | muito rápida, cara. Cache |
| DRAM | 1 transistor e 1 capacitor | densa, precisa ser reescrita o tempo todo. Memória principal |
| Flash | transistor que prende carga | guarda sem energia, apaga em blocos, gasta-se com o uso. SSD, pen drive |

O capacitor da DRAM vaza. A cada 64 ms, todas as linhas são lidas e regravadas: o **refresh**. Desligou, perdeu.

Uma memória com 16 linhas de endereço e 8 de dados tem 2¹⁶ posições de 1 byte: 64 KiB. Cada linha a mais **dobra** a capacidade.

## Barramentos

Um conjunto de fios compartilhado. Como vários componentes usam o mesmo fio sem brigar? Com saídas de **três estados**: 0, 1 e "solto". Só um fala; os outros se desligam.

Para economizar pinos, os sensores usam comunicação **serial**:

| | Fios | Como funciona | Bom para |
|---|---|---|---|
| UART | 2 | sem relógio; velocidade combinada | conversar com o PC, GPS |
| I²C | 2 | relógio e dados; cada peça tem endereço | muitos sensores lentos |
| SPI | 4 ou mais | um fio de seleção por peça | telas, cartões, velocidade |

## Detectar erros

Um bit pode virar no caminho. Um **bit de paridade** a mais torna par a quantidade de uns: se chegar ímpar, houve erro. Dois erros passam despercebidos. Com mais bits, dá para **corrigir**: o código de Hamming usa as posições 1, 2 e 4 como verificadores.

```python rodar
def codificar(d):
    p1 = d[0] ^ d[1] ^ d[3]
    p2 = d[0] ^ d[2] ^ d[3]
    p4 = d[1] ^ d[2] ^ d[3]
    return [p1, p2, d[0], p4, d[1], d[2], d[3]]

def corrigir(c):
    s = 0
    for i, b in enumerate(c):
        if b:
            s ^= i + 1
    if s:
        c[s - 1] ^= 1
    return s, c

c = codificar([1, 0, 1, 1])
print("enviado: ", c)
c[4] ^= 1
print("recebido:", c)
pos, certo = corrigir(c)
print("erro na posição", pos, "-> corrigido:", certo)
```

A soma XOR das posições que contêm 1 dá **exatamente** o lugar do erro. Memórias de servidores fazem isso a cada leitura.

?? Um microfone vai captar voz, com frequências até 4 kHz. Que taxa de amostragem usar?
== Mais que 8 kHz. É a taxa clássica da telefonia, com um filtro antes, cortando acima de uns 3,4 kHz.
== Taxas maiores dão mais folga ao filtro, ao custo de mais dados para guardar e processar.

? Um ADC de 8 bits com referência de 3,3 V tem degraus de cerca de
+ 13 mV
- 3,3 mV
- 41 mV
- 1 mV
= 3,3 V ÷ 256 ≈ 12,9 mV.
? Para amostrar um sinal de até 1 kHz sem distorção, a taxa deve ser
+ maior que 2 kHz
- igual a 1 kHz
- menor que 500 Hz
- exatamente 44,1 kHz
= Nyquist: mais que o dobro da maior frequência.
? Qual memória precisa ser reescrita constantemente para não perder os dados?
+ DRAM
- SRAM
- Flash
- ROM
= Cada bit é a carga de um capacitor minúsculo, que vaza em milissegundos.

# Descrever circuitos com texto: HDL @11
Ninguém desenha à mão um chip com bilhões de transistores. Escreve-se **texto**, e um programa transforma em portas. Parece programação. Quem trata como se fosse, erra.

## Não é um programa, é uma descrição

As duas linguagens mais usadas são **Verilog** e **VHDL**. Um multiplexador, que escolhe entre duas entradas:

```verilog
module escolhe(input a, input b, input s, output y);
  assign y = s ? b : a;
endmodule
```

Não é "faça isto agora". É "**existe** um circuito em que y está sempre ligado a esta expressão". Duas linhas `assign` não rodam uma depois da outra: são dois pedaços de circuito que funcionam **ao mesmo tempo**. Trocar a ordem delas não muda nada.

## Com relógio

```verilog
module contador(input clk, input zera, output reg [3:0] n);
  always @(posedge clk)
    if (zera) n <= 0;
    else      n <= n + 1;
endmodule
```

`always @(posedge clk)` diz: guarde o valor novo na **subida** do relógio. Isso cria flip-flops. E o `<=` faz todos os registradores lerem os valores **antigos** e mudarem juntos.

```python rodar
# O que o <= garante: trocar dois registradores sem variável de apoio
a, b = 1, 0
print("com <= (todos leem antes de gravar):")
for ciclo in range(3):
    a, b = b, a
    print("  ciclo", ciclo, "a =", a, "b =", b)
a, b = 1, 0
print("com = (um depois do outro):")
for ciclo in range(3):
    a = b
    b = a
    print("  ciclo", ciclo, "a =", a, "b =", b)
```

Trocar um sinal pelo outro é um dos erros mais comuns de quem começa. No segundo caso, um dos valores se perde.

## Do texto ao chip

```ordenar texto O caminho de um projeto digital
Escrever a descrição em Verilog ou VHDL
Simular com um banco de testes
Sintetizar: transformar em portas e flip-flops
Posicionar e ligar as portas no chip
Conferir se os sinais chegam a tempo
Gravar no FPGA ou mandar fabricar
```

O **banco de testes** é escrito na mesma linguagem, só para simular. Fabricar um chip custa milhões e leva meses, então mais da metade do esforço é **verificação**.

## FPGA: o chip que se refaz

Um **FPGA** tem milhares de tabelinhas verdade programáveis e fios configuráveis. Você grava o seu circuito nele em segundos e pode mudar amanhã. Placas de estudo custam pouco.

```classificar Onde cada um brilha?
Processador comum: controlar menus de uma tela; código que muda toda semana
FPGA: tratar vídeo em tempo real com atraso de microssegundos; protótipo de um chip; equipamento de telecomunicação em poucas unidades
Chip sob medida (ASIC): cem milhões de celulares; o menor consumo de energia possível
```

## O laço que não repete

`for` em Verilog não roda várias vezes: ele **copia** o circuito. Um laço de 32 voltas com um somador dentro cria 32 somadores. É rápido e ocupa espaço. Pensar "quanto hardware esta linha gera?" é a mudança de cabeça que separa quem programa de quem projeta.

?? Um aluno escreveu um `if` sem `else` em um bloco combinacional, e o sintetizador avisou "latch inferido". O que ele quis dizer?
== Quando a condição é falsa, você não disse quanto vale a saída. O circuito então precisa **lembrar** o valor anterior, e memória apareceu onde não devia.
== Dê um valor padrão antes do `if`, ou escreva o `else`.

? Em Verilog, duas instruções assign no mesmo módulo
+ funcionam ao mesmo tempo
- executam na ordem em que foram escritas
- dão erro
- são alternadas pelo relógio
= Cada uma descreve um pedaço do circuito.
? Um FPGA é
+ um chip cuja lógica pode ser configurada depois de fabricado
- um tipo de memória só de leitura
- um programa de computador
- um processador mais rápido
= Ele pode receber outro circuito a qualquer momento.
? Um for de 8 voltas com um somador dentro, ao ser sintetizado, tende a gerar
+ oito somadores
- um somador usado oito vezes
- um laço em software
- nenhum circuito
= O laço replica o hardware.

# Tempo: atrasos, riscos e relógio @12
Na aula, a porta E responde na hora. Na placa, ela leva alguns nanossegundos. Essa diferença explica por que existe um limite de gigahertz e por que alguns circuitos falham uma vez por semana, sem motivo aparente.

## O caminho mais lento manda

O sinal atravessa várias portas entre um flip-flop e outro. O relógio precisa esperar o **pior** caminho, o **caminho crítico**:

$ período ≥ atraso do flip-flop + lógica mais lenta + tempo de preparo

```python rodar
caminhos = {"soma de 8 bits em cascata": 8 * 0.4, "comparador": 1.2, "controle": 0.7}
flipflop, preparo = 0.3, 0.2
pior = max(caminhos.values())
for nome, a in sorted(caminhos.items(), key=lambda c: -c[1]):
    print("%s %.1f ns %s" % (nome + " " * (26 - len(nome)), a, "<- caminho crítico" if a == pior else ""))
print("frequência máxima: %.0f MHz" % (1000 / (flipflop + pior + preparo)))
print("soma partida em 2 estágios: %.0f MHz" % (1000 / (flipflop + pior / 2 + preparo)))
```

Melhorar o comparador não muda **nada**. Dividir a soma com um registrador no meio (**pipeline**) quase dobra a frequência. Cada resultado demora um ciclo a mais, mas sai um por ciclo.

Outra saída é o somador com **vai-um antecipado**: calcula os transportes todos de uma vez, com mais portas.

## Preparo e retenção

O dado precisa estar parado um pouco **antes** da borda do relógio (*setup*) e continuar parado um pouco **depois** (*hold*). Como uma foto: quem se mexe na hora sai borrado.

```ligar A violação e o que se faz
o dado chega tarde demais = baixar a frequência ou encurtar a lógica
o dado muda cedo demais = acrescentar atraso no caminho curto
sinal de outro relógio = passar por dois flip-flops
sinal de um botão = tirar o tremor, com um tempo de espera
```

## Metaestabilidade

Se o dado muda **bem** na borda, o flip-flop fica em cima do muro, como uma moeda em pé, por um tempo imprevisível. Um botão ou um sinal vindo de outro circuito não respeita o seu relógio, então isso **vai** acontecer. A defesa são dois flip-flops em série: o primeiro pode ficar indeciso, e há um ciclo inteiro para a moeda cair antes de o segundo olhar.

## Riscos (glitches)

Uma saída que deveria ficar em 1 pisca em 0 por um instante, porque um caminho é mais longo que o outro. Em circuitos com relógio, tanto faz: só se olha na borda. Mas nunca use a saída de lógica combinacional como **relógio** de outra coisa. Aquele piscar contaria como uma batida.

```classificar É problema em um circuito síncrono?
Sim: o caminho crítico é maior que o período; o sinal de zerar assíncrono recebe um glitch; dois relógios diferentes trocam dados direto
Não: a saída pisca no meio do ciclo e se acalma antes da borda; um caminho é muito mais rápido que os outros, com retenção respeitada; o comparador termina cedo e fica esperando
```

## Energia

$ potência dinâmica ≈ C × V² × f

Metade da frequência, metade da potência. E, com frequência menor, dá para baixar a **tensão**, que entra ao quadrado. É por isso que o celular baixa os dois quando você está só lendo.

?? Um circuito funciona na bancada e falha dentro da caixa, ao sol. Nada mudou no projeto. O que pode ser?
== Com calor, os transistores ficam mais lentos, e o caminho crítico estoura o período.
== Projeta-se para o pior caso: quente, tensão baixa, chip do lote mais lento.

? A frequência máxima de um circuito síncrono é definida
+ pelo caminho mais lento entre registradores
- pela média dos caminhos
- pelo número de entradas
- pela cor do LED
= O relógio espera o último sinal chegar.
? Passar um sinal externo por dois flip-flops em série serve para
+ reduzir o risco da metaestabilidade
- dobrar a velocidade
- inverter o sinal
- economizar energia
= Dá tempo para o primeiro se decidir.
? Reduzindo a tensão à metade, com a mesma frequência, a potência dinâmica fica
+ um quarto
- metade
- igual
- o dobro da anterior
= Ela depende do quadrado da tensão.

# Bits que se consertam @13
Um raio cósmico troca um bit da memória do seu computador. O código da barra é lido com um risco no meio. A sonda Voyager manda fotos de fora do Sistema Solar com menos energia que uma lâmpada. Em todos os casos, a mensagem chega certa. Como?

## Detectar: paridade

Acrescente um bit para que o total de uns seja **par**. Se chegar ímpar, algo mudou. Detecta um erro, não diz onde, e **dois** erros passam despercebidos.

Uma versão mais forte é o **CRC**: trata a mensagem como um polinômio e manda o resto de uma divisão. Está em todo pacote de rede e todo arquivo ZIP. O dígito verificador do CPF é a mesma ideia, em decimal.

## Corrigir: Hamming

Em 1950, Richard Hamming, irritado porque a máquina parava no fim de semana a cada erro, criou um código que se **conserta**. Quatro bits de dados, três de paridade. Cada paridade vigia um grupo diferente, de forma que o conjunto de alarmes **soletra a posição** do erro:

```python rodar
def codificar(d3, d5, d6, d7):
    return [d3 ^ d5 ^ d7, d3 ^ d6 ^ d7, d3, d5 ^ d6 ^ d7, d5, d6, d7]      # posições 1 a 7
def alarme(c):
    pos = 0
    for i, bit in enumerate(c, 1):
        if bit: pos ^= i
    return pos
c = codificar(1, 0, 1, 1)
print("enviado: ", c, "alarme", alarme(c))
for errado in [3, 6]:
    r = c[:]
    r[errado - 1] ^= 1
    onde = alarme(r)
    r[onde - 1] ^= 1
    print("bit", errado, "virou -> alarme diz", onde, "-> corrigido:", r == c)
r = c[:]
r[1] ^= 1; r[4] ^= 1
print("dois erros (2 e 5): alarme diz", alarme(r), "e 'corrige' o lugar errado")
```

Olhe a beleza: o ou exclusivo das posições que valem 1 dá **zero** quando tudo está certo e dá o endereço do defeito quando não está.

## Distância

A **distância de Hamming** é o número de posições em que duas palavras diferem. Se todas as palavras válidas diferem em ao menos d posições:

$ detecta até d − 1 erros
$ corrige até (d − 1) ÷ 2 erros

O código acima tem d = 3: corrige 1. Acrescentando uma paridade geral, d = 4: corrige um **e** avisa quando há dois. É o que fazem as memórias **ECC** dos servidores.

```completar texto Complete
Um código de distância 5 detecta até {{4}} erros
Um código de distância 5 corrige até {{2}} erros
A distância entre 10110 e 10011 é {{2}}
```

## Erros em rajada

Um risco no disco estraga centenas de bits **seguidos**. O código **Reed-Solomon** trabalha com blocos de bytes e aguenta rajadas. Está no CD, no QR code (que funciona com até 30% coberto, e por isso cabe uma logo no meio) e nas sondas espaciais.

Um truque simples ajuda qualquer código: o **entrelaçamento**. Embaralhe a ordem antes de gravar. A rajada, depois de desembaralhar, vira erros isolados, fáceis de corrigir.

```classificar Só detectar ou também corrigir?
Detectar e pedir de novo: um pacote na rede local; baixar um arquivo; digitar o CPF em um site
Corrigir no destino: foto de uma sonda distante; QR code riscado; memória de um servidor
```

A pergunta que decide: dá para **pedir de novo**? Se a resposta leva horas para voltar, ou se o original se perdeu, corrija ali mesmo.

?? Um código repete cada bit três vezes e decide pela maioria. Ele corrige um erro por bit. Por que quase ninguém usa?
== Gasta o triplo: 4 bits viram 12. O de Hamming faz o mesmo com **7**.
== Projetar códigos é gastar o mínimo de bits extras para a proteção necessária.

? Um único bit de paridade consegue
+ detectar um erro, sem dizer onde está
- corrigir um erro
- detectar dois erros
- corrigir dois erros
= Dois bits trocados mantêm a paridade certa.
? No código de Hamming (7,4), o resultado da verificação indica
+ a posição do bit errado
- o número de erros
- o valor da mensagem original
- a hora do erro
= Zero quer dizer que não há erro.
? Um código com distância mínima 3 corrige
+ 1 erro
- 2 erros
- 3 erros
- nenhum erro
= (3 − 1) ÷ 2 = 1.

# Projeto: um processador de brinquedo
> Combinacionais, Sequenciais
Você já tem todas as peças: somadores, multiplexadores, registradores, memória e máquinas de estados. Nesta última aula, elas viram um computador que roda programas.

## O que há dentro

```texto
+---------+    +-----------+    +--------------+
|   PC    |--->| memória   |--->| decodificador|---> sinais de
+---------+    | (programa)|    +--------------+     controle
     ^         +-----------+
     |  +1 ou salto
     |         +-----------+    +-----+
     +---------| registra- |--->| ULA |---+
               | dores     |<---+-----+   |
               +-----------+<-------------+
```

- **PC** (contador de programa): um registrador com o endereço da próxima instrução. É um contador que aceita saltos.
- **Memória:** o decodificador de endereços aponta uma linha.
- **Decodificador:** separa os bits da instrução e liga os sinais certos.
- **ULA:** calcula.
- **Mux:** por toda parte, escolhendo de onde vem cada valor.

## O formato da instrução

Nosso processador tem 8 registradores e instruções de 16 bits: 4 dizem **o quê**, 3 dizem o destino, e 9 trazem os operandos.

```passos Decodificando ADD R1, R2, R3
0001 001 010 011 000
> Dezesseis bits, lidos em pedaços.
---
0001 -> SOMA
> O código da operação vai para o decodificador, que manda a ULA somar.
---
001 -> destino R1
> Habilita a escrita no registrador 1.
---
010, 011 -> origem R2 e R3
> Dois multiplexadores escolhem que registradores vão para a ULA.
---
R1 recebe R2 + R3 na próxima subida do relógio
> E o PC anda 1. Uma instrução, um pulso.
```

## Simular

```python rodar
OPS = {"LDI": 0, "ADD": 1, "SUB": 2, "JNZ": 3, "OUT": 4, "HALT": 5}

def montar(linhas):
    prog = []
    for l in linhas:
        p = l.replace(",", "").split()
        op, a = OPS[p[0]], [int(x.strip("R")) for x in p[1:]]
        if p[0] in ("LDI", "JNZ"):
            w = op << 12 | a[0] << 9 | (a[1] & 511)
        else:
            a = a + [0] * (3 - len(a))
            w = op << 12 | a[0] << 9 | a[1] << 6 | a[2] << 3
        prog.append(w)
    return prog

def rodar(prog):
    R, pc, ciclos = [0] * 8, 0, 0
    while True:
        w = prog[pc]
        op, d, a, b, imm = w >> 12, w >> 9 & 7, w >> 6 & 7, w >> 3 & 7, w & 511
        pc += 1
        ciclos += 1
        if op == 0: R[d] = imm
        elif op == 1: R[d] = R[a] + R[b] & 65535
        elif op == 2: R[d] = R[a] - R[b] & 65535
        elif op == 3 and R[d] != 0: pc = imm
        elif op == 4: print("saída:", R[d])
        elif op == 5: return ciclos

# 6 x 7 por somas repetidas
prog = montar(["LDI R1, 6", "LDI R2, 7", "LDI R3, 0", "LDI R4, 1",
               "ADD R3, R3, R1", "SUB R2, R2, R4", "JNZ R2, 4", "OUT R3", "HALT"])
print("em binário:", ["{:04x}".format(w) for w in prog])
print("ciclos:", rodar(prog))
```

O programa virou números: `montar` é um **montador** (*assembler*). O processador só vê esses números. E a decisão, o laço, tudo o que faz um computador ser um computador, cabe em `JNZ`: se não for zero, mude o PC.

## O que falta para um de verdade

- **Acesso à memória de dados**, para vetores e pilha.
- **Pipeline:** começar a próxima instrução antes de terminar esta.
- **Cache:** porque a memória é centenas de vezes mais lenta.
- **Interrupções:** para reagir a um botão ou à rede.
- **Vários núcleos.**

Você verá cada um em Arquitetura de computadores.

## Descrever em vez de desenhar

Ninguém desenha bilhões de portas. Usa-se uma **linguagem de descrição de hardware**, como Verilog ou VHDL, e uma ferramenta gera o circuito.

```texto
module contador (input clk, input reset, output reg [3:0] q);
  always @(posedge clk)
    if (reset) q <= 0;
    else       q <= q + 1;
endmodule
```

Parece programa, mas não é: não descreve passos, e sim um circuito em que **tudo acontece ao mesmo tempo**, a cada subida do relógio. Esse é o maior tropeço de quem vem do software.

Para testar sem fabricar um chip, usa-se uma **FPGA**, um componente cheio de tabelas-verdade e flip-flops que você religa por programação. Placas para estudantes custam o preço de um jogo.

?? Que mudanças no circuito seriam necessárias para uma instrução `MUL`, de multiplicação?
== Um multiplicador ao lado da ULA e mais uma entrada no mux do resultado. No decodificador, um novo código.
== Mas ele tem um caminho mais longo e poderia obrigar o relógio **inteiro** a ser mais lento. Por isso, a multiplicação costuma levar vários ciclos.

? Qual é o papel do contador de programa (PC)?
+ Guardar o endereço da próxima instrução
- Contar quantos programas estão abertos agora
- Somar os registradores
- Medir o tempo de execução
= Normalmente avança uma posição. Um salto escreve nele um endereço novo.
? Uma instrução reserva 3 bits para indicar um registrador. Quantos registradores podem existir?
+ 8
- 3
- 6
- 16
= 2³ = 8.
? Qual é a principal diferença entre Verilog e uma linguagem como C?
+ Verilog descreve um circuito, cujas partes funcionam ao mesmo tempo
- Verilog é executado linha por linha, e C descreve partes simultâneas
- Verilog é mais lenta
- C não tem variáveis
= Não há "próxima linha": todos os blocos reagem juntos à subida do relógio.
