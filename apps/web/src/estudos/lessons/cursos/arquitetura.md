mercado: Saber por que um programa é lento, escolher uma máquina na nuvem, programar para GPU ou para um microcontrolador: tudo parte de entender como o processador trabalha.
referencias:
- David Patterson e John Hennessy. **Organização e projeto de computadores**. A referência mundial, com edição em RISC-V.
- William Stallings. **Arquitetura e organização de computadores**. Muito usado no Brasil.
- Andrew Tanenbaum. **Organização estruturada de computadores**. Explica o computador em camadas.
- [Compiler Explorer](https://godbolt.org/). Escreva C e veja, na hora, as instruções que o processador recebe.

# Por dentro do computador
> Von Neumann, Processador
Do celular ao supercomputador, quase todos seguem o mesmo plano de 1945. Entenda uma vez e você entenderá todos.

## O modelo de von Neumann

Cinco partes:

- **Unidade de controle:** lê as instruções e dá ordens.
- **Unidade lógica e aritmética (ULA):** faz as contas.
- **Memória:** guarda dados **e** programas.
- **Entrada e saída:** teclado, tela, rede, disco.
- **Barramentos:** os caminhos entre as partes.

A novidade era o **programa armazenado**. Antes, para mudar a tarefa, mudavam-se fios. Com o programa na memória, instalar um aplicativo é só copiar bytes. Uma consequência curiosa: instrução e dado são o mesmo tipo de coisa, e só o jeito de ler os distingue. É o que permite existirem compiladores e, infelizmente, também alguns ataques.

@cpu

## O ciclo de instrução

O processador repete isto, bilhões de vezes por segundo, do ligar ao desligar:

```passos Buscar, decodificar, executar
PC = 100     memória[100]: "some R1 e R2 em R3"
> O contador de programa (PC) diz onde está a próxima instrução.
---
BUSCAR: traz a instrução; PC vira 104
> Ela vem da memória, e o PC já avança.
---
DECODIFICAR: é uma soma, com R1 e R2, destino R3
> Os bits são separados, e os sinais certos são ligados.
---
EXECUTAR: a ULA calcula R1 + R2
> A conta propriamente dita.
---
ESCREVER: R3 recebe o resultado
> E volta ao começo, agora com o PC em 104.
```

## A hierarquia de memória

Memória rápida é cara e pequena; memória barata é grande e lenta. A solução é ter todas.

| Nível | Tamanho típico | Tempo aproximado |
|---|---|---|
| Registradores | centenas de bytes | menos de 1 ns |
| Cache L1 | dezenas de KB | 1 ns |
| Cache L2 | 1 MB | 4 ns |
| Cache L3 | dezenas de MB | 15 ns |
| Memória principal | 16 GB | 80 ns |
| SSD | 1 TB | 80 mil ns |
| Internet, outro continente | tudo | 150 milhões de ns |

Para sentir a diferença, imagine que 1 ns durasse 1 segundo. Ler a L1 levaria um segundo; a memória, um minuto e meio; o SSD, quase um dia; um pacote do outro lado do mundo, quase **cinco anos**.

```python rodar
niveis = [("L1", 1), ("L2", 4), ("L3", 15), ("RAM", 80), ("SSD", 80000), ("Rede", 150000000)]
for nome, ns in niveis:
    s = ns
    if s < 60: t = "%d segundos" % s
    elif s < 86400: t = "%.1f minutos" % (s / 60) if s < 3600 else "%.1f horas" % (s / 3600)
    else: t = "%.1f anos" % (s / 86400 / 365)
    print("%-5s se 1 ns fosse 1 s: %s" % (nome, t))
```

## Harvard e a mistura

No modelo de **Harvard**, programa e dados têm memórias e caminhos separados, e dá para buscar os dois ao mesmo tempo. Microcontroladores como o do Arduino Uno são assim. Os processadores de computador misturam: memória única, mas caches L1 separadas para instruções e dados.

## Ligando a máquina

Ao receber energia, o PC é posto num endereço fixo, onde está o *firmware* (UEFI). Ele confere o equipamento, acha o disco e carrega o começo do sistema operacional, que carrega o resto. Um programa pequeno que chama outro maior.

?? Se programa e dados estão na mesma memória, o que impede um programa de alterar a si mesmo?
== No projeto original, nada. Já foi até usado como truque de velocidade.
== Hoje, o sistema marca cada região: pode ler, escrever ou executar. A regra "nunca escrever **e** executar" no mesmo lugar bloqueia vários ataques.

? O que caracteriza o modelo de von Neumann?
+ Programa e dados guardados na mesma memória
- Uma memória para cada programa
- Ausência de unidade de controle
- Execução de todas as instruções ao mesmo tempo
= É o conceito de programa armazenado.
? Qual é a função do contador de programa (PC)?
+ Indicar o endereço da próxima instrução
- Contar os programas abertos
- Guardar o resultado das somas
- Medir a temperatura do processador
= A cada busca ele avança, e um salto coloca nele outro endereço.
? Por que existe uma hierarquia de memórias?
+ Porque memória rápida é cara e pequena, e a grande é lenta
- Porque o sistema operacional exige pelo menos quatro memórias
- Para guardar cópias de segurança
- Porque cada programa usa um nível
= Com vários níveis, tem-se quase a velocidade do topo com a capacidade da base.

# A linguagem do processador
> Processador, RISC e CISC
O processador não entende Python nem C. Entende algumas dezenas de instruções simples, escritas em bits. O conjunto delas é a **arquitetura do conjunto de instruções** (ISA): o contrato entre o software e o hardware.

## Registradores e instruções

As contas acontecem em **registradores**, poucas gavetas dentro do processador. No RISC-V são 32. O resto fica na memória e precisa ser trazido.

```assembly
lw   t0, 0(a0)      # traz da memória para t0
lw   t1, 4(a0)      # traz o vizinho (4 bytes depois)
add  t2, t0, t1     # t2 = t0 + t1
sw   t2, 8(a0)      # leva t2 para a memória
```

Em C, isso é `v[2] = v[0] + v[1];`. Só há quatro famílias de instrução:

- **Contas:** `add`, `sub`, `and`, `sll`.
- **Memória:** `lw` (carrega) e `sw` (guarda).
- **Desvios:** `beq` (salta se igual), `bne`, `blt`.
- **Chamadas:** `jal` (salta e guarda o endereço de volta).

## Como um laço vira saltos

```c rodar
#include <stdio.h>

int main() {
    int v[5] = {4, 8, 15, 16, 23};
    int soma = 0;
    int i = 0;
    while (i < 5) {
        soma = soma + v[i];
        i = i + 1;
    }
    printf("soma = %d\n", soma);
    return 0;
}
```

```assembly
      li   t0, 0          # soma = 0
      li   t1, 0          # i = 0
laco: bge  t1, a1, fim    # se i >= n, sai
      lw   t2, 0(a0)      # t2 = *p
      add  t0, t0, t2     # soma += t2
      addi a0, a0, 4      # p anda um inteiro
      addi t1, t1, 1      # i++
      j    laco           # volta
fim:
```

Não existe `while` no processador. Só "compare e salte".

## Como uma instrução vira bits

```passos add t2, t0, t1 em 32 bits
0000000  00110  00101  000  00111  0110011
> Trinta e dois bits, em seis campos.
---
                                   0110011
> O código da operação: conta entre registradores.
---
0000000                000
> Dois campos que escolhem qual conta: soma.
---
         00110  00101       00111
> Registradores 6 (t1), 5 (t0) e 7 (t2). Cinco bits escolhem um entre 32.
```

## RISC e CISC

- **CISC** (x86, da Intel e AMD): muitas instruções, algumas complexas, de tamanhos variados. Uma só pode ler a memória, somar e gravar.
- **RISC** (ARM, RISC-V): poucas, simples, todas do mesmo tamanho. Só `load` e `store` tocam na memória.

O RISC facilita o pipeline e gasta menos energia, e por isso domina os celulares. Por dentro, os x86 atuais traduzem suas instruções complexas em pequenas operações no estilo RISC. A distinção hoje é mais de contrato do que de motor.

O **RISC-V** tem um atrativo extra: é **aberto**. Qualquer pessoa ou universidade pode fabricar um processador com ele sem pagar licença.

## Chamar uma função

1. Coloque os argumentos nos registradores combinados (`a0`, `a1`…).
2. `jal` salta e guarda o endereço de volta em `ra`.
3. A função guarda na **pilha** o que vai estragar.
4. Deixa o resultado em `a0` e volta com `ret`.

Essa **convenção de chamada** permite que um código em C chame outro em Rust. Se a função chama outra, `ra` também precisa ir para a pilha, ou o caminho de volta se perde.

## Endianness

O inteiro 0x12345678 ocupa 4 bytes. Em que ordem? *Little-endian* começa pelo menor: 78 56 34 12. É o usado por x86 e, na prática, por ARM. Protocolos de rede usam *big-endian*. Trocar as bolas dá números absurdos.

?? Por que um programa compilado para um PC com x86 não roda num celular com ARM?
== As instruções são outras: os mesmos bits significam coisas diferentes. É preciso compilar de novo ou traduzir durante a execução.
== A Apple fez isso com o Rosetta, ao trocar x86 por ARM nos Macs. Java e Python contornam o problema com uma máquina virtual em cada plataforma.

? No RISC-V, quais instruções acessam a memória?
+ Só as de carga e armazenamento, como lw e sw
- Todas
- Todas elas, inclusive as de soma e de desvio
- Só os desvios
= As contas usam apenas registradores, o que simplifica o projeto.
? Quantos bits são precisos para indicar um entre 32 registradores?
+ 5
- 32
- 6
- 4
= 2⁵ = 32.
? O que diferencia o RISC do CISC?
+ Instruções simples e de tamanho fixo, em vez de complexas e variadas
- O RISC não tem registradores
- O RISC tem mais instruções, e cada uma faz várias tarefas de uma vez
- O RISC não permite saltos
= A regularidade facilita dividir a execução em etapas.

# Medir desempenho
> Desempenho
Um processador de 4 GHz é mais rápido que um de 3 GHz? Não necessariamente. Desempenho tem uma equação, e saber usá-la evita comprar errado e otimizar o que não importa.

## A equação

$ tempo = instruções × CPI × período do relógio

- **Instruções:** quantas o programa executa. Depende do algoritmo, do compilador e da ISA.
- **CPI:** ciclos por instrução, em média. Depende do projeto do processador.
- **Período:** 1 ÷ frequência.

A frequência é só um dos três fatores.

```python rodar
def tempo(instrucoes, cpi, ghz):
    return instrucoes * cpi / (ghz * 1e9)

a = tempo(10e9, 2.0, 4.0)
b = tempo(10e9, 1.2, 3.0)
print("A (4 GHz, CPI 2,0): %.1f s" % a)
print("B (3 GHz, CPI 1,2): %.1f s" % b)
print("B é %.2f vezes mais rápido" % (a / b))
```

## CPI médio

Cada tipo de instrução tem seu custo. Pese pela frequência.

| Tipo | Uso | Ciclos |
|---|---|---|
| Conta | 50% | 1 |
| Memória | 30% | 5 |
| Desvio | 20% | 2 |

CPI = 0,5 × 1 + 0,3 × 5 + 0,2 × 2 = 2,4. A memória responde por 1,5 dos 2,4. Ali está o alvo.

## A lei de Amdahl

Melhorar uma parte só ajuda na proporção em que ela é usada.

$ ganho = 1 ÷ [(1 − p) + p ÷ s]

p é a fração melhorada, e s, quantas vezes ficou mais rápida.

```passos Um programa de 100 s, 80% paralelizável
[####################] 100 s
 20 s fixos | 80 s paralelos
> Com um núcleo.
---
20 + 80/4 = 40 s      ganho 2,5×
> Com 4 núcleos.
---
20 + 80/16 = 25 s     ganho 4×
> Com 16.
---
20 + 80/∞ = 20 s      ganho 5×
> Com infinitos núcleos, nunca passa de 5 vezes. Os 20 s sequenciais mandam.
```

```python rodar
def amdahl(p, s): return 1 / ((1 - p) + p / s)
for p in [0.5, 0.8, 0.95]:
    print("p = %d%%:" % (100 * p), ["%d núcleos: %.1fx" % (n, amdahl(p, n)) for n in (2, 8, 64)])
```

A moral vale para qualquer otimização: deixar 100 vezes mais rápido algo que ocupa 1% do tempo dá 1% de ganho. **Meça antes** para saber onde o tempo está.

## Comparar com honestidade

- **Tempo de resposta:** quanto demora uma tarefa. Importa a quem espera.
- **Vazão:** quantas tarefas por hora. Importa a quem administra um servidor.

Um avião leva 3 horas para o outro lado do país com 180 pessoas; um navio leva dias, com milhares de toneladas. Quem é mais rápido? Depende da carga.

Use programas **reais** como medida. Fabricantes adoram números de pico que nenhum programa alcança. Um conjunto padronizado, como o SPEC, usa a média geométrica de vários.

## O fim da corrida do relógio

De 1985 a 2005, a frequência dobrou várias vezes, até perto de 4 GHz, e parou. A razão é o calor: a potência cresce com a tensão ao quadrado vezes a frequência, e a tensão não pôde mais ser reduzida. Desde então, o ganho vem de **mais núcleos**, mais trabalho por ciclo e circuitos especializados, como GPUs.

A **lei de Moore**, a observação de que o número de transistores num chip dobra a cada dois anos, continua com fôlego menor. O recado para quem programa: a velocidade não cai mais do céu.

?? Um site gasta 60% do tempo no banco de dados, 30% na rede e 10% no seu código. Um colega quer reescrever o código numa linguagem 10 vezes mais rápida. Vale a pena?
== Pela lei de Amdahl: 1 ÷ (0,9 + 0,01) = 1,099. Dez por cento de ganho, após meses de trabalho.
== Dobrar a velocidade do banco, com um índice por exemplo, dá 1 ÷ (0,4 + 0,3) = 1,43. Uma linha de SQL.

? Um programa executa 2 bilhões de instruções, com CPI 1,5, a 3 GHz. Quanto tempo leva?
+ 1 s
- 0,67 s
- 4,5 s
- 2 s
= 2 × 1,5 ÷ 3 = 1.
? 50% de um programa ficou infinitamente rápido. Qual é o ganho máximo?
+ 2 vezes
- 50 vezes
- Infinito
- 1,5 vez
= A outra metade continua igual: 1 ÷ 0,5 = 2.
? Por que a frequência dos processadores parou de subir por volta de 2005?
+ Por causa do calor gerado
- Por falta de demanda
- Porque os programas ficaram menores
- Porque a memória ficou mais rápida
= A potência dissipada passou do que era viável resfriar.

# Pipeline
> Pipeline, Execução
Lavar, secar, dobrar. Com quatro cestos de roupa, você espera o primeiro estar dobrado para começar a lavar o segundo? Claro que não. O **pipeline** aplica essa ideia às instruções.

## Linha de montagem

O caminho clássico tem cinco etapas:

1. **IF:** busca a instrução.
2. **ID:** decodifica e lê registradores.
3. **EX:** executa na ULA.
4. **MEM:** acessa a memória.
5. **WB:** escreve no registrador.

```passos Três instruções sobrepostas
ciclo:  1   2   3   4   5   6   7
i1      IF
> A primeira é buscada.
---
ciclo:  1   2   3   4   5   6   7
i1      IF  ID  EX
i2          IF  ID
i3              IF
> No ciclo 3, três instruções estão em andamento.
---
ciclo:  1   2   3   4   5   6   7
i1      IF  ID  EX  MEM WB
i2          IF  ID  EX  MEM WB
i3              IF  ID  EX  MEM WB
> Cada uma ainda leva 5 ciclos, mas termina uma por ciclo.
```

O pipeline não reduz o tempo de **uma** instrução. Aumenta a **vazão**. Com n instruções e 5 etapas, são n + 4 ciclos em vez de 5n: quase 5 vezes melhor.

## Quando a linha engasga: conflitos

**Conflito de dados.** A segunda precisa do resultado da primeira, que ainda não foi escrito.

```assembly
add t0, t1, t2
sub t3, t0, t4    # precisa de t0 agora!
```

A solução é o **adiantamento** (*forwarding*): um atalho leva o resultado da saída da ULA direto para a entrada, sem esperar a escrita. Um caso não tem jeito: um `lw` seguido do uso do valor. A memória só responde no fim de MEM, e é preciso esperar **um ciclo** (uma bolha).

**Conflito de controle.** Num desvio, qual é a próxima instrução? Só se sabe depois de comparar. Enquanto isso, a linha não pode parar.

**Conflito estrutural.** Duas instruções querem o mesmo circuito no mesmo ciclo. Evita-se com caches separadas de instruções e dados.

```python rodar
def ciclos(prog, atalho=True):
    total, prontos = 0, {}
    for i, (op, destino, fontes) in enumerate(prog):
        ex = total + 1
        for f in fontes:
            if f in prontos:
                ex = max(ex, prontos[f])
        if op == "lw":
            prontos[destino] = ex + (2 if atalho else 3)
        elif destino:
            prontos[destino] = ex + (1 if atalho else 3)
        total = ex
    return total + 4

prog = [("lw", "t0", ["a0"]), ("add", "t1", ["t0", "t2"]),
        ("sub", "t3", ["t1", "t0"]), ("sw", None, ["t3"])]
print("sem atalho:", ciclos(prog, False), "ciclos")
print("com atalho:", ciclos(prog, True), "ciclos")
print("sem conflito nenhum:", len(prog) + 4)
```

## Adivinhar o desvio

Processadores apostam. O **preditor de desvios** olha o histórico ("este laço voltou nas últimas 50 vezes, vai voltar de novo") e segue em frente. Acertou, ganhou tempo. Errou, joga fora o que fez, perdendo de 10 a 20 ciclos. Os atuais acertam mais de 95%.

```python rodar
def preditor(historico):
    estado, acertos = 1, 0     # 0,1: não salta   2,3: salta
    for saltou in historico:
        acertos += (estado >= 2) == saltou
        estado = min(3, estado + 1) if saltou else max(0, estado - 1)
    return 100 * acertos // len(historico)

import random
random.seed(1)
print("laço de 100 voltas:", preditor(([True] * 99 + [False]) * 5), "%")
print("dados ao acaso:    ", preditor([random.random() < 0.5 for i in range(500)]), "%")
```

Há uma consequência visível: um `if` dentro de um laço pode rodar bem mais rápido com o vetor **ordenado** do que embaralhado, com exatamente o mesmo número de operações. Previsível é rápido.

## Além de um por ciclo

- **Superescalar:** vários pipelines lado a lado, até 6 ou 8 instruções por ciclo.
- **Fora de ordem:** se uma instrução espera a memória, as que não dependem dela passam na frente. Os resultados são confirmados na ordem original.
- **Execução especulativa:** faz antes de saber se devia. Em 2018, os ataques Spectre e Meltdown mostraram que o trabalho descartado deixa rastros no cache, por onde vazavam segredos.

?? Por que não fazer um pipeline de 100 etapas, com relógio altíssimo?
== Cada desvio errado custaria quase 100 ciclos, e os registradores entre as etapas acrescentam atraso e consumo.
== A Intel tentou 31 etapas no Pentium 4. Esquentou demais, rendeu pouco, e a empresa voltou para perto de 14.

? Que medida de desempenho o pipeline melhora?
+ A quantidade de instruções concluídas por segundo
- O tempo de uma instrução isolada
- O tamanho da memória
- O número de registradores
= Cada instrução continua passando por todas as etapas.
? add t0, t1, t2 seguido de sub t3, t0, t4 é um exemplo de
+ conflito de dados
- conflito estrutural
- conflito de controle
- falta de cache
= A segunda precisa de t0 antes de ele ser escrito. O adiantamento resolve.
? O que acontece quando o preditor de desvios erra?
+ As instruções iniciadas por engano são descartadas
- O programa dá um resultado errado
- O computador reinicia
- Nada, o tempo é o mesmo
= O resultado continua certo, mas os ciclos gastos no caminho errado se perdem.

# Cache
> Cache, Memória
O processador faz várias contas em 1 ns, e a memória responde em 80. Sem ajuda, ele passaria quase o tempo todo esperando. O **cache** é uma memória pequena e rápida que guarda o que provavelmente será usado de novo.

## Por que funciona: localidade

- **Temporal:** o que você usou agora, usará logo. A variável do laço, por exemplo.
- **Espacial:** se usou uma posição, usará as vizinhas. Um vetor percorrido em ordem.

Por isso o cache não traz um byte: traz um **bloco** (ou linha) de 64 bytes. Leu `v[0]`, ganhou `v[1]` até `v[15]` de brinde.

- **Acerto** (*hit*): estava lá.
- **Falha** (*miss*): precisa buscar no nível de baixo.

$ tempo médio = tempo do acerto + taxa de falha × penalidade

Com acerto de 1 ns, falha de 5% e penalidade de 80 ns: 1 + 0,05 × 80 = 5 ns. Reduzir as falhas de 5% para 2% leva a 2,6 ns: quase o dobro da velocidade.

## Onde guardar?

O endereço é dividido em três: **rótulo**, **índice** e **deslocamento** dentro do bloco.

```passos Cache direto com 4 linhas de 4 bytes
endereço 22 = 01 01 10
> Em binário, com 6 bits.
---
endereço 22 = 01 | 01 | 10
         rótulo  índice  deslocamento
> 2 bits escolhem o byte, 2 escolhem a linha, o resto é o rótulo.
---
linha 01:  rótulo guardado = 00  ->  FALHA
> A linha está ocupada por outro bloco com o mesmo índice.
---
linha 01:  rótulo 01, bytes 20 a 23
> Busca o bloco e troca. A próxima leitura do 21 será um acerto.
```

- **Mapeamento direto:** cada bloco só tem um lugar. Simples; dois blocos podem brigar pela mesma linha.
- **Totalmente associativo:** pode ir para qualquer linha. É preciso comparar com todas.
- **Associativo por conjuntos:** 8 lugares possíveis, por exemplo. É o que se usa.

Quando precisa expulsar alguém, sai o que está há mais tempo sem uso (LRU, ou algo parecido).

```python rodar
def simular(acessos, conjuntos, vias, bloco=4):
    cache = [[] for i in range(conjuntos)]
    s = ""
    for e in acessos:
        b = e // bloco
        c = cache[b % conjuntos]
        if b in c:
            c.remove(b)
            s += "A"
        else:
            s += "."
            if len(c) == vias:
                c.pop(0)
        c.append(b)
    return s

seq = list(range(16))
print("em ordem:   ", simular(seq, 4, 1))
briga = [0, 16, 0, 16, 0, 16, 0, 16]
print("direto:     ", simular(briga, 4, 1))
print("2 vias:     ", simular(briga, 2, 2))
```

`A` é acerto. Em ordem, 3 em cada 4 acertam. Na "briga", o cache direto falha **sempre**, embora só dois blocos sejam usados. Com duas vias e o mesmo tamanho total, o problema some.

## O teste que surpreende

Somar uma matriz por linhas ou por colunas: mesma conta, tempos bem diferentes.

```python rodar
N = 16
def falhas(ordem):
    cache, n = [], 0
    for i, j in ordem:
        b = (i * N + j) // 8
        if b in cache:
            cache.remove(b)
        else:
            n += 1
            if len(cache) == 8:
                cache.pop(0)
        cache.append(b)
    return n

print("por linhas: ", falhas([(i, j) for i in range(N) for j in range(N)]), "falhas em", N * N)
print("por colunas:", falhas([(i, j) for j in range(N) for i in range(N)]), "falhas em", N * N)
```

Por linhas, segue-se a ordem da memória. Por colunas, cada acesso salta para outro bloco. Em matrizes grandes, a diferença passa de 10 vezes. Em C, deixe o **último índice no laço de dentro**.

## Escrever

- **Escrita direta** (*write-through*): grava no cache e na memória. Simples e lento.
- **Escrita de volta** (*write-back*): marca a linha como suja e só grava ao ser expulsa. É o comum.

## Vários núcleos

Cada núcleo tem seu cache. Se um altera um valor, a cópia do outro fica velha. O hardware mantém a **coerência**: ao escrever, invalida as outras cópias. Isso cria uma armadilha, o **falso compartilhamento**: dois núcleos mexem em variáveis diferentes que moram no mesmo bloco, e ele fica pulando de um para o outro.

?? Por que uma lista ligada é, na prática, bem mais lenta de percorrer que um vetor, se ambos são O(n)?
== No vetor, os vizinhos vêm juntos no bloco. Na lista, cada nó pode estar em qualquer lugar: uma falha por nó.
== A notação O conta operações como se todas custassem igual. O cache mostra que não custam.

? Ler v[0], v[1], v[2]… em sequência aproveita principalmente a
+ localidade espacial
- localidade temporal
- escrita de volta
- previsão de desvio
= Os vizinhos vieram no mesmo bloco.
? Acerto em 2 ns, 10% de falhas, penalidade de 100 ns. Qual é o tempo médio de acesso?
+ 12 ns
- 10 ns
- 102 ns
- 92 ns
= 2 + 0,1 × 100.
? Em C, qual forma de percorrer uma matriz grande costuma ser mais rápida?
+ Linha por linha
- Coluna por coluna
- Na diagonal
- Em ordem aleatória
= É a ordem em que os elementos estão na memória, o que aproveita cada bloco trazido.

# Memória principal e virtual
> Memória, Execução
Cada programa acha que tem a memória inteira só para si, começando do zero. É uma ilusão, criada em conjunto pelo processador e pelo sistema operacional. Chama-se **memória virtual**, e resolve três problemas de uma vez.

## Os três problemas

1. **Proteção:** um programa não pode ler nem estragar a memória do outro.
2. **Organização:** cada um usa os endereços que quiser, sem combinar com ninguém.
3. **Espaço:** a soma pode passar da memória física.

## Páginas

A memória virtual é dividida em **páginas** de 4 KB, e a física, em **quadros** do mesmo tamanho. Uma **tabela de páginas**, uma por processo, diz em que quadro está cada página.

```passos Traduzindo o endereço 0x2A34
endereço virtual 0x2A34
> Com páginas de 4 KB, os 12 bits finais (3 algarismos hexa) são a posição dentro da página.
---
página 2   |   deslocamento A34
> O resto é o número da página.
---
tabela:  0 -> quadro 7
         1 -> disco
         2 -> quadro 5
> A página 2 está no quadro 5.
---
endereço físico 0x5A34
> Troca-se só o começo. O deslocamento não muda.
```

```python rodar
tabela = {0: 7, 1: None, 2: 5}
def traduzir(v):
    pagina, desloc = v >> 12, v & 0xFFF
    if pagina not in tabela:
        return "endereço inválido: o programa é encerrado"
    if tabela[pagina] is None:
        return "falta de página: buscar no disco"
    return hex(tabela[pagina] << 12 | desloc)

for v in [0x2A34, 0x0010, 0x1000, 0x9000]:
    print(hex(v), "->", traduzir(v))
```

O último caso é a famosa **falha de segmentação**: o programa tocou num endereço que não é dele.

## TLB: o cache da tradução

Consultar a tabela a cada acesso dobraria (ou pior) o tempo. O processador guarda as traduções recentes num cache minúsculo, a **TLB**. Com mais de 99% de acerto, o custo quase some.

## Tabelas de vários níveis

Com 48 bits de endereço e páginas de 4 KB, uma tabela única teria 68 bilhões de linhas **por processo**. Como quase tudo está vazio, usa-se uma árvore: uma tabela aponta para outras, e só existem os galhos usados. Os PCs atuais usam quatro níveis.

## Falta de página

Se a página está no disco, o processador avisa o sistema (uma exceção). Ele busca a página, atualiza a tabela, e a instrução é refeita. Custa dezenas de milhares de vezes mais que um acesso normal. Se a memória acaba e tudo vira troca com o disco, o computador se arrasta: é o *thrashing*.

A mesma ideia permite truques bonitos:

- **Cópia na escrita:** ao duplicar um processo, os dois dividem as mesmas páginas, marcadas só para leitura. Copia-se apenas a que alguém alterar.
- **Arquivo mapeado:** um arquivo aparece como memória e é lido conforme o uso.
- **Bibliotecas compartilhadas:** uma cópia física, vista por cem programas.

## A memória física

A DRAM é uma grade. Abrir uma linha é caro; ler várias colunas dela, barato. É mais um motivo para acessar em sequência. Os módulos **DDR** transferem nas duas bordas do relógio, e **dois canais** dobram a vazão. Dois pentes de 8 GB costumam render mais que um de 16.

- **Latência:** quanto demora para chegar o primeiro byte. Melhorou pouco em vinte anos.
- **Largura de banda:** quantos bytes por segundo. Melhorou muito.

?? O que muda se as páginas forem de 2 MB em vez de 4 KB?
== Cada entrada da TLB cobre 512 vezes mais memória, então há menos falhas de tradução. Ótimo para bancos de dados.
== Em troca, quem precisa de 5 KB gasta 2 MB. É a fragmentação interna.

? Com páginas de 4 KB, quantos bits do endereço são o deslocamento?
+ 12
- 4
- 10
- 32
= 2¹² = 4096.
? Para que serve a TLB?
+ Guardar traduções recentes de páginas
- Guardar os dados mais usados
- Prever desvios
- Aumentar o espaço em disco
= Sem ela, cada acesso exigiria consultar antes a tabela de páginas na memória.
? Na memória virtual, quando ocorre uma falta de página?
+ A página existe, mas não está na memória física
- Um arquivo corrompido
- A memória física cheia
- Um erro que sempre encerra o programa
= O sistema a traz do disco, e a instrução é repetida. O programa nem percebe, a não ser pela demora.

# Entrada e saída
> Entrada e saída
Um processador que não fala com ninguém é um aquecedor caro. Teclado, disco, rede e tela são muito mais lentos que ele, e cada um do seu jeito. Como conversar sem ficar parado?

## Falar com um dispositivo

Cada dispositivo tem registradores: de **estado**, de **comando** e de **dados**. No esquema mais comum, eles aparecem como **endereços de memória**. Escrever no endereço 0x4000 não guarda nada: acende o LED. É a **E/S mapeada em memória**.

## Três maneiras de esperar

**1. Perguntar sem parar** (*polling*). "Chegou? Chegou? Chegou?" Simples e reage rápido, mas ocupa o processador.

**2. Interrupção.** O dispositivo avisa. O processador termina a instrução atual, guarda onde estava, atende e volta. É a campainha da porta, em vez de olhar pelo olho mágico a cada minuto.

**3. DMA.** Para blocos grandes, nem os bytes passam pelo processador. Um circuito à parte copia direto entre dispositivo e memória, e avisa uma vez, no fim.

```passos Uma interrupção
programa: ... soma ... multiplica ...
> O processador trabalha tranquilo.
---
programa: ... soma ... multiplica ...
teclado:                    ! tecla
> O teclado liga um fio de aviso.
---
guarda PC e registradores -> tabela: teclado = rotina 33
> O processador salva onde estava e procura quem cuida daquele aviso.
---
rotina 33: lê a tecla, põe numa fila, retorna
> Curta e rápida. O trabalho pesado fica para depois.
---
programa: ... continua como se nada tivesse acontecido
> Restaura tudo e segue.
```

```python rodar
def custo(metodo, blocos, bytes_por_bloco):
    if metodo == "interrupção por byte":
        return blocos * bytes_por_bloco * 1000
    if metodo == "DMA":
        return blocos * 2000
    return blocos * 100000

livre = 1e9 * 3
for m in ["perguntar sem parar", "interrupção por byte", "DMA"]:
    c = custo(m, 25000, 4096)
    print("%-22s %6.2f%% de um núcleo de 3 GHz" % (m, 100 * c / livre))
```

A conta é para ler 100 MB por segundo em blocos de 4 KB, com custos ilustrativos em ciclos. Uma interrupção por byte seria **inviável**; o DMA custa menos de 2%.

## Discos

**HD:** pratos girando e um braço. O tempo é dominado pela mecânica: mover o braço e esperar o setor passar, uns 10 ms. Leitura em sequência é ótima; espalhada, péssima.

**SSD:** sem partes móveis. Lê em dezenas de microssegundos, em qualquer lugar. Mas a flash só apaga em **blocos grandes** e se desgasta. Um controlador interno espalha as gravações e recicla blocos velhos. Por isso, um SSD quase cheio fica mais lento.

## RAID

Vários discos trabalhando como um.

| Nível | Ideia | Aguenta perder |
|---|---|---|
| 0 | divide os dados: mais rápido | nenhum |
| 1 | espelho | 1 |
| 5 | divide, com paridade | 1 |
| 6 | divide, com duas paridades | 2 |

A paridade é um XOR. Se um disco morre, o XOR dos outros **reconstrói** o que faltava:

```python rodar
d1, d2, d3 = 0b10110010, 0b01101100, 0b11100001
p = d1 ^ d2 ^ d3
print("paridade:       {:08b}".format(p))
print("disco 2 perdido: {:08b}".format(d1 ^ d3 ^ p), "recuperado:", (d1 ^ d3 ^ p) == d2)
```

RAID **não é backup**. Ele copia fielmente até o arquivo que você apagou por engano.

## Barramentos atuais

- **PCI Express:** placas de vídeo e SSDs. Várias pistas em paralelo, cada uma serial.
- **USB:** o mesmo conector para tudo, com o computador no comando.
- **SATA:** discos mais antigos.

Curiosidade: antes usavam-se muitos fios em paralelo. Em altas velocidades, os sinais deixam de chegar juntos. Poucos fios, muito rápidos, venceram.

?? Placas de rede de 100 Gb/s chegam a voltar para o *polling*. Por quê?
== Com milhões de pacotes por segundo, haveria milhões de interrupções, e o processador só faria isso.
== Se sempre há trabalho esperando, perguntar nunca é em vão. A interrupção é ótima quando os eventos são raros.

? Qual é a vantagem da interrupção sobre o polling?
+ O processador trabalha em outra coisa enquanto espera
- Os dados chegam mais rápido
- Não precisa de rotina de atendimento
- Funciona sem hardware
= Ele só é incomodado quando há algo a fazer.
? O que o DMA faz?
+ Transfere blocos entre dispositivo e memória sem passar pelo processador
- Aumenta a frequência do relógio do processador durante as transferências
- Prevê a próxima instrução
- Compacta os arquivos do disco
= O processador só prepara a transferência e é avisado no fim.
? RAID 1 com dois discos de 1 TB oferece
+ 1 TB, tolerando a perda de um disco
- 2 TB, tolerando a perda de um disco
- 2 TB, sem tolerar perdas
- 1 TB, sem tolerar perdas
= Um é o espelho do outro. O RAID 0 é que somaria os 2 TB, sem proteção.

# Paralelismo e placas de vídeo
> Desempenho, Processador
Se um núcleo não fica mais rápido, use vários. Só que dividir trabalho dá trabalho. Nove cozinheiros não assam um bolo nove vezes mais rápido.

## Quatro tipos de paralelismo

| Nível | O que acontece | Quem cuida |
|---|---|---|
| Instrução | várias por ciclo | o processador, sozinho |
| Dados (SIMD) | uma instrução, muitos dados | compilador ou você |
| Threads | vários núcleos, mesma memória | você |
| Máquinas | muitos computadores em rede | você, com mais sofrimento |

## SIMD

Uma instrução AVX soma **8 números** de 32 bits de uma vez. É como carimbar uma folha inteira em vez de escrever cada linha. Bibliotecas como NumPy usam isso, e é parte da razão de serem dezenas de vezes mais rápidas que um laço em Python.

```passos Somar dois vetores
a: [1 2 3 4 5 6 7 8]
b: [8 7 6 5 4 3 2 1]
> Oito somas a fazer.
---
um por vez:  1+8  2+7  3+6  4+5 ...    8 ciclos
> Do jeito escalar.
---
[1 2 3 4 5 6 7 8]
        +
[8 7 6 5 4 3 2 1]
        =
[9 9 9 9 9 9 9 9]                      1 ciclo
> Com registradores largos, uma única instrução.
```

## CPU e GPU

A **CPU** é feita para **latência**: poucos núcleos poderosos, caches enormes, previsão de desvios. Resolve depressa tarefas complicadas.

A **GPU** é feita para **vazão**: milhares de núcleos simples que executam o mesmo programa sobre dados diferentes. Nasceu para calcular a cor de milhões de pontos, e se mostrou perfeita para multiplicar matrizes.

Um professor de matemática resolve uma integral difícil; mil alunos fazem um milhão de somas. Qual é melhor? Depende da tarefa.

A GPU sofre com:
- **Desvios:** se metade do grupo segue um caminho e metade outro, os dois são executados em sequência.
- **Transferência:** levar os dados até ela custa. Só compensa com trabalho grande.
- **Dependências:** se cada passo precisa do anterior, não há o que dividir.

```python rodar
def compensa(itens, us_cpu, us_gpu, nucleos, copia_us):
    cpu = itens * us_cpu
    gpu = copia_us + itens * us_gpu / nucleos
    return cpu, gpu

for itens in [1000, 100000, 10000000]:
    c, g = compensa(itens, 0.01, 0.1, 2000, 500)
    print("%9d itens: CPU %9.0f us, GPU %6.0f us -> %s" % (itens, c, g, "GPU" if g < c else "CPU"))
```

## Classificação de Flynn

- **SISD:** uma instrução, um dado. O núcleo clássico.
- **SIMD:** uma instrução, muitos dados. AVX e, em espírito, GPU.
- **MIMD:** muitas instruções, muitos dados. Vários núcleos, *clusters*.
- **MISD:** quase inexistente.

## Núcleos dividindo memória

Threads em núcleos diferentes leem e escrevem os mesmos endereços. Além da coerência de cache, há uma surpresa: os processadores **reordenam** as escritas. Um núcleo pode ver as alterações de outro fora de ordem! Por isso, use as ferramentas da linguagem (travas, tipos atômicos), que inserem as barreiras necessárias, e nunca uma variável comum como sinal.

**Hyper-threading** faz um núcleo parecer dois: enquanto uma thread espera a memória, a outra usa a ULA. O ganho é de uns 20 a 30%, não de 100%.

## Processadores especializados

Quando a tarefa é sempre a mesma, um circuito sob medida ganha por muito: menos energia e mais velocidade. Decodificar vídeo, cifrar, reconhecer rostos (NPU), treinar redes (TPU). Um celular atual tem uma dúzia de processadores diferentes. É o caminho que restou depois do fim da corrida do relógio.

?? Por que o Python comum não acelera com threads em cálculos pesados?
== O interpretador tradicional tem uma trava global (GIL) que deixa uma thread executar de cada vez. Threads ajudam só a esperar rede e disco.
== Para cálculo, use vários **processos**, bibliotecas em C ou a versão sem GIL, oferecida nas versões recentes.

? Que tipo de tarefa a GPU faz melhor?
+ A mesma conta sobre milhões de dados independentes
- Um cálculo em que cada passo depende do resultado anterior
- Muitos desvios imprevisíveis
- Abrir arquivos pequenos
= Ela tem milhares de núcleos simples, que rendem quando todos fazem o mesmo.
? O que é SIMD?
+ Uma instrução aplicada a vários dados ao mesmo tempo
- Várias instruções sobre um só dado
- Vários programas em um núcleo
- Uma memória dividida entre computadores
= Single Instruction, Multiple Data.
? Um programa ganha pouco ao passar de 8 para 64 núcleos. Uma causa provável é
+ a parte sequencial, conforme a lei de Amdahl
- excesso de memória
- o tamanho da tela
- o uso de números inteiros
= A fração que não se divide limita o ganho, por mais núcleos que haja.

# Do código em C ao desempenho
> Execução, Cache, Desempenho
Esta aula junta tudo do ponto de vista de quem programa. Você vai aprender a escrever código que o processador gosta de executar, e a descobrir quando isso importa.

## O caminho do código

```passos De .c a processo
media.c
> O texto que você escreveu.
---
media.c -> compilador -> media.s
> Vira assembly da arquitetura escolhida.
---
media.s -> montador -> media.o
> Vira bits, com buracos onde faltam endereços de outras partes.
---
media.o + biblioteca -> ligador -> media
> Junta as peças e preenche os buracos.
---
media -> carregador -> processo em execução
> O sistema cria as páginas e aponta o PC para o início.
```

O compilador faz muito por você: elimina contas repetidas, guarda variáveis em registradores, desenrola laços, usa SIMD. Compile com `-O2`. Medir desempenho sem otimização é medir a coisa errada.

## Dados: organize para o cache

Você tem 1 milhão de robôs, cada um com nome, posição, cor e bateria, e quer a média das baterias.

- **Vetor de estruturas:** tudo de um robô junto. Cada bloco trazido tem uma bateria e um monte de coisa inútil.
- **Estrutura de vetores:** um vetor só de baterias. O bloco inteiro é útil.

```python rodar
BLOCO = 64
def blocos(passo_bytes, n):
    return len({(i * passo_bytes) // BLOCO for i in range(n)})

n = 10000
print("vetor de estruturas (64 bytes cada):", blocos(64, n), "blocos lidos")
print("vetor só de baterias (4 bytes):     ", blocos(4, n), "blocos lidos")
```

Dezesseis vezes menos memória trafegada. Motores de jogos são organizados em torno dessa ideia.

## Alinhamento

O compilador coloca cada campo num endereço múltiplo do seu tamanho, deixando buracos.

```c
struct Ruim  { char a; double x; char b; };   // 24 bytes: 1 + 7 vazios + 8 + 1 + 7 vazios
struct Melhor { double x; char a; char b; };  // 16 bytes
```

Declarar do maior para o menor economiza um terço.

## Desvios e contas caras

- Uma divisão custa de 10 a 40 ciclos; uma soma, 1. Compiladores trocam divisões por constantes por multiplicações.
- `if` imprevisível dentro de laço quente dói. Às vezes dá para trocar por uma conta.
- Uma chamada de sistema custa centenas de ciclos. Leia arquivos em blocos, e não byte a byte.
- Alocar memória dentro do laço custa mais do que parece.

```c rodar
#include <stdio.h>

int main() {
    int v[8] = {12, 200, 45, 130, 128, 7, 255, 90};
    int comIf = 0;
    int semIf = 0;
    for (int i = 0; i < 8; i++) {
        if (v[i] >= 128) {
            comIf = comIf + v[i];
        }
        semIf = semIf + v[i] * (v[i] >= 128);
    }
    printf("%d %d\n", comIf, semIf);
    return 0;
}
```

Os dois dão o mesmo resultado. O segundo não tem desvio dentro do laço. Compiladores costumam fazer essa troca sozinhos: confira antes de sujar o código.

## Meça

Use um **perfilador** (`perf` no Linux, Instruments no Mac, o do Visual Studio). Ele diz quais funções consomem o tempo e, com contadores do processador, quantas falhas de cache e desvios errados houve.

A ordem certa das otimizações:

1. Algoritmo e estrutura de dados.
2. Menos trabalho: não calcule o que não usa, guarde o que se repete.
3. Memória: localidade.
4. Paralelismo.
5. Truques de baixo nível, só no ponto medido.

A frase famosa de Donald Knuth lembra que otimizar cedo demais é a raiz de muitos males. Ele completava que, nos poucos por cento críticos, não se deve deixar passar a chance.

## Quando a legibilidade ganha

Na maioria do código, ganhar alguns nanossegundos não muda nada, e a clareza economiza horas de gente. Reserve os truques para o trecho que o perfilador apontou, e explique num comentário **por que** ele é esquisito.

?? Um laço que soma `v[i]` com passo 1 e outro com passo 16 (de 16 em 16 inteiros) percorrem o mesmo vetor gigante. O segundo faz 16 vezes menos somas. Ele é 16 vezes mais rápido?
== Não: leva quase o mesmo tempo. Com inteiros de 4 bytes, 16 deles enchem um bloco de 64 bytes, então os dois trazem **todos** os blocos da memória.
== O gargalo é a memória, não a soma. É a forma mais direta de ver o cache em ação.

? O que costuma trazer o maior ganho de desempenho?
+ Trocar o algoritmo por um de menor complexidade
- Trocar divisões por deslocamentos
- Reordenar os campos de uma struct
- Usar nomes curtos de variáveis
= Passar de O(n²) para O(n log n) vale mais que qualquer truque de instrução.
? O que faz o ligador (linker)?
+ Junta os arquivos objeto e resolve os endereços entre eles
- Traduz C para assembly
- Executa o programa
- Procura erros de lógica no código antes da compilação
= Ele preenche os endereços das funções definidas em outros arquivos e bibliotecas.
? Para somar um único campo de um milhão de registros, a melhor organização é
+ um vetor só com aquele campo
- uma lista ligada de registros
- um vetor de estruturas grandes
- um arquivo por registro
= Cada bloco trazido da memória conterá só dados úteis.

# Linha do tempo e novas arquiteturas
> Von Neumann, Desempenho, RISC e CISC
Para fechar, de onde veio tudo isso e para onde vai. A história da arquitetura é a história de um gargalo trocado por outro.

## Oitenta anos em oito paradas

| Ano | Marco | O que mudou |
|---|---|---|
| 1945 | ENIAC | válvulas, 30 toneladas, reprogramado com fios |
| 1948 | Manchester Baby | primeiro programa armazenado a rodar |
| 1964 | IBM System/360 | uma ISA, várias máquinas compatíveis |
| 1971 | Intel 4004 | o processador inteiro num chip, 2.300 transistores |
| 1985 | ARM1 e o RISC | instruções simples, pouco consumo |
| 2005 | dois núcleos no PC | o fim da corrida do relógio |
| 2007 | CUDA | a GPU vira máquina de cálculo |
| 2010 em diante | RISC-V, TPU, NPU | ISA aberta e chips especializados |

A maior ideia da lista talvez seja a de 1964: **separar o contrato do projeto**. O mesmo programa roda na máquina barata e na cara. É por isso que um jogo de vinte anos ainda abre no seu PC.

```python rodar
marcos = [(1971, 2300), (1985, 275000), (1993, 3.1e6), (2006, 291e6), (2023, 100e9)]
base_ano, base = marcos[0]
print("ano   real           se dobrasse a cada 2 anos")
for ano, n in marcos:
    print(ano, "%14d %14d" % (n, base * 2 ** ((ano - base_ano) / 2)))
```

Impressionante: a previsão de Gordon Moore, feita com poucos pontos num gráfico, acertou a ordem de grandeza por cinquenta anos.

## O muro da memória

Entre 1980 e hoje, os processadores ficaram milhares de vezes mais rápidos, e a memória, em latência, menos de dez. Boa parte do que você estudou (cache, pipeline fora de ordem, predição) existe para esconder essa distância. As respostas mais novas: memória empilhada ao lado do processador (HBM), nas GPUs de IA, e fazer contas **dentro** da memória.

## Energia é o novo limite

Num acesso à memória gasta-se centenas de vezes mais energia que numa soma. Mover dados custa mais que calcular. Num celular, isso é bateria; num centro de dados, é a conta de luz de uma cidade.

```passos Como economizar energia
um núcleo forte, sempre ligado
> Rápido e faminto.
---
núcleos fortes + núcleos econômicos
> Tarefas leves vão para os econômicos. É o desenho dos celulares e dos PCs atuais.
---
+ circuitos dedicados: vídeo, som, IA
> Cada tarefa comum no circuito que a faz gastando menos.
---
+ desligar o que não está em uso
> Boa parte do chip fica apagada a cada instante. Não haveria como resfriar tudo ligado.
```

## Chiplets

Um chip enorme tem mais chance de sair com defeito. A solução é fabricar vários pequenos e uni-los no mesmo encapsulamento. É o que permite processadores com 100 núcleos.

## Computação quântica, sem mágica

Um **qubit** pode estar numa combinação de 0 e 1. Com n deles, o estado envolve 2ⁿ números. Mas, ao medir, você obtém **um** resultado. O truque é fazer as respostas erradas se cancelarem. Isso funciona para poucos problemas: fatorar (o que ameaça o RSA), simular moléculas, algumas buscas. Não é um computador comum mais veloz, e os atuais ainda erram muito. Por precaução, a criptografia resistente a eles já está sendo adotada.

## O que fica desta matéria

- O processador só sabe buscar, decodificar e executar.
- A memória é o gargalo, e a localidade é o remédio.
- O ganho está sempre limitado pela parte que você não melhorou.
- Paralelismo ajuda quando o trabalho se divide.
- Medir vence a intuição.

?? Seu colega diz que assembly é inútil hoje. O que você responderia?
== Quase ninguém precisa **escrever**. Mas saber **ler** ajuda a entender por que um trecho é lento, a investigar uma falha estranha e a analisar programas suspeitos.
== E há quem escreva: sistemas operacionais, compiladores, criptografia e microcontroladores bem apertados.

? Qual foi a grande contribuição do IBM System/360?
+ Uma mesma arquitetura para máquinas de preços diferentes
- O primeiro transistor
- O primeiro chip com vários núcleos juntos na mesma pastilha
- A criação da internet
= Separou o contrato (ISA) da implementação, e os programas passaram a sobreviver às máquinas.
? O que se chama de muro da memória?
+ A diferença crescente entre a velocidade do processador e a da memória
- O limite de endereços que um processador de 32 bits consegue alcançar sozinho
- A proteção entre processos
- O fim do espaço em disco
= Caches e execução fora de ordem existem em grande parte para contorná-lo.
? Sobre computadores quânticos, é correto dizer que
+ podem acelerar alguns problemas específicos, como a fatoração
- são versões mais rápidas de qualquer computador
- já substituíram os processadores comuns
- resolvem qualquer problema NP-completo rapidamente
= O ganho depende de algoritmos especiais, conhecidos só para certos problemas.

# Adivinhar o futuro: superescalares @11
Seu processador executa instruções **fora de ordem**, aposta para que lado o `if` vai e desfaz tudo quando erra. Ele faz isso bilhões de vezes por segundo, e você nunca percebeu.

## Mais de uma por vez

O pipeline termina, no melhor caso, uma instrução por ciclo. Um processador **superescalar** tem várias unidades de conta e começa quatro, seis, até oito por ciclo. Isso só funciona se elas não dependerem umas das outras:

```classificar Podem executar ao mesmo tempo?
Sim: a = b + c e d = e × f; ler x da memória e somar y com z
Não: a = b + c e d = a × 2; gravar em x e depois ler x; achar o endereço e só então buscar o que está nele; decidir o desvio e executar o que vem dele, sem apostar
```

## Fora de ordem

Se a segunda instrução espera um dado da memória, por que parar a terceira, que não tem nada com isso? O processador olha uma janela de centenas de instruções, executa o que já pode e **entrega os resultados na ordem original**. Para o programa, parece tudo em fila.

## Prever desvios

A cada `if`, ele não sabe para onde ir. Em vez de esperar, **aposta**. Um previsor simples guarda dois bits por desvio: precisa errar duas vezes seguidas para mudar de ideia.

```python rodar
def prever(historia):
    estado, acertos = 1, 0                 # 0 e 1: aposta "não"; 2 e 3: aposta "sim"
    for foi in historia:
        acertos += (estado >= 2) == foi
        estado = min(3, estado + 1) if foi else max(0, estado - 1)
    return 100 * acertos / len(historia)
laco = ([True] * 9 + [False]) * 100
alterna = [True, False] * 500
import random
random.seed(1)
acaso = [random.random() < 0.5 for _ in range(1000)]
for nome, h in [("laço de 10 voltas", laco), ("alterna sempre", alterna), ("ao acaso", acaso)]:
    print("%s acerta %.0f%%" % (nome + " " * (20 - len(nome)), prever(h)))
```

Os previsores reais guardam o **padrão** recente e acertam mais de 95%, inclusive o que alterna. Contra o puro acaso, ninguém ganha.

Errar custa caro: joga-se fora o trabalho de 15 a 20 ciclos. Daí um resultado famoso: somar só os valores grandes de uma lista **ordenada** pode ser várias vezes mais rápido que na mesma lista embaralhada. As contas são iguais. A diferença é a previsão.

$ custo médio = ciclos base + (fração de desvios × taxa de erro × penalidade)

Com 20% de desvios, 5% de erro e 20 ciclos de penalidade, são 0,2 ciclo a mais por instrução. Parece pouco. Em um processador que faz 4 por ciclo, é quase dobrar o tempo.

## O preço da aposta

Em 2018, pesquisadores divulgaram o **Spectre** e o **Meltdown**. O processador desfazia a aposta errada, mas deixava **rastros no cache**. Medindo o tempo de acesso, um programa conseguia ler dados de outro. Todo mundo teve de atualizar o sistema, com perda de desempenho.

Foi uma lição para a área: um detalhe que "não aparece para o programa" pode aparecer no **relógio**.

?? Um programador troca o `if` de dentro do laço por uma conta sem desvio, como `soma += valor * (valor > 100)`. Quando isso ajuda?
== Quando a condição é imprevisível, porque não há aposta para errar.
== Se o desvio é previsível, a versão com `if` pode até ganhar, pois pula a conta. Meça antes.

? Um processador superescalar é aquele que
+ inicia várias instruções no mesmo ciclo
- tem mais memória
- funciona sem relógio
- executa só uma instrução por vez
= Ele aproveita instruções independentes entre si.
? Quando a previsão de desvio erra, o processador
+ descarta o trabalho adiantado e recomeça no caminho certo
- desliga
- mostra uma mensagem de erro
- continua no caminho errado
= Esse descarte custa vários ciclos.
? O Spectre explorou
+ os rastros que a execução especulativa deixava no cache
- senhas fracas
- um defeito do teclado
- a falta de antivírus
= O resultado era desfeito, mas o tempo de acesso o denunciava.

# Muitos núcleos, uma memória @12
Dois cozinheiros, uma só lista de compras colada na geladeira. Cada um tirou uma **foto** da lista para não ir até lá toda hora. Um riscou o leite. O outro comprou leite. É o problema da **coerência de cache**.

## Por que mais núcleos

Até perto de 2005, esperava-se o relógio dobrar. Aí o calor venceu: a potência sobe com a frequência e com o quadrado da tensão. A saída foi pôr **mais** processadores no mesmo chip, em vez de um mais rápido.

Cada núcleo tem os seus caches L1 e L2. O L3 costuma ser de todos.

## O protocolo MESI

Cada linha de cache tem um estado, e os núcleos se avisam:

```ligar Os quatro estados do MESI
Modificado = só eu tenho, e está diferente da memória
Exclusivo = só eu tenho, igual à memória
Compartilhado = outros também têm, igual à memória
Inválido = minha cópia não vale mais
```

Quando um núcleo escreve, os outros são obrigados a marcar as suas cópias como **inválidas**. Vamos acompanhar:

```python rodar
estado = {"A": "I", "B": "I"}
trocas = 0
def outro(n): return "B" if n == "A" else "A"
def ler(n):
    global trocas
    if estado[n] == "I":
        trocas += 1
        if estado[outro(n)] == "I": estado[n] = "E"
        else: estado[n] = estado[outro(n)] = "S"
def escrever(n):
    global trocas
    if estado[n] in ("I", "S"): trocas += 1
    estado[outro(n)] = "I"
    estado[n] = "M"
for acao, n in [("lê", "A"), ("escreve", "A"), ("lê", "B"), ("escreve", "B"), ("escreve", "A"), ("escreve", "B"), ("escreve", "B")]:
    (ler if acao == "lê" else escrever)(n)
    print("%s %s -> A:%s B:%s, mensagens %d" % (n, acao, estado["A"], estado["B"], trocas))
```

A última escrita foi de graça, porque B já era o dono. As anteriores ficaram jogando a linha de um lado para o outro. É o **pingue-pongue** de cache.

## Compartilhamento falso

O cache trabalha com **linhas** de 64 bytes. Se a variável do núcleo A e a do núcleo B são **vizinhas**, elas caem na mesma linha, e cada escrita de um invalida o outro, embora ninguém compartilhe nada de verdade. O programa com oito threads fica mais lento que com uma. A cura é afastar as variáveis, para cada uma ter a sua linha.

## A lei de Amdahl

$ ganho = 1 ÷ ((1 − p) + p ÷ n)

```python rodar
for p in [0.5, 0.9, 0.99]:
    print("%2.0f%% paralelo:" % (p * 100), "  ".join("%d núcleos %.1fx" % (n, 1 / ((1 - p) + p / n)) for n in [2, 8, 64]), " máximo %.0fx" % (1 / (1 - p)))
```

Se só metade do trabalho se divide, **mil** núcleos não chegam a dobrar a velocidade. A parte que não se divide manda.

## Núcleos diferentes

Celulares e notebooks misturam núcleos **grandes** (rápidos) e **pequenos** (econômicos). O sistema manda a música tocar no pequeno e o jogo rodar no grande. Por isso contar núcleos na propaganda diz pouco.

?? Um programa com 8 threads somando em um contador único ficou mais lento que com 1. O que fazer?
== Cada thread soma em um contador **próprio**, em linhas de cache separadas. No fim, juntam-se os oito.
== O contador único obriga a linha a viajar entre os núcleos a cada soma.

? No protocolo MESI, quando um núcleo escreve em uma linha compartilhada, as cópias dos outros
+ ficam inválidas
- são atualizadas sem aviso
- continuam valendo
- vão para o disco
= Eles terão de buscar o valor novo.
? Pela lei de Amdahl, um programa 90% paralelo pode ficar, no máximo,
+ 10 vezes mais rápido
- 90 vezes mais rápido
- 2 vezes mais rápido
- infinitamente mais rápido
= 1 ÷ (1 − 0,9).
? O compartilhamento falso acontece quando
+ variáveis independentes ficam na mesma linha de cache
- dois programas têm o mesmo nome
- a memória está cheia
- a rede cai
= A coerência trabalha com linhas inteiras, e não com variáveis.

# Discos, SSD e RAID @13
Se um acesso à memória cache levasse 1 segundo, buscar algo no disco rígido levaria **quatro meses**. Todo o desenho dos bancos de dados e dos sistemas de arquivos nasce dessa conta.

## O disco que gira

Um braço precisa ir até a trilha (**busca**) e esperar o setor passar embaixo dele (**latência rotacional**). A 7.200 rotações por minuto, a espera média é de meia volta:

$ 60 ÷ 7200 ÷ 2 = 4,2 ms

Some uns 8 ms de busca: 12 ms por acesso, menos de 100 acessos por segundo. Em compensação, ler **em sequência** é rápido, porque o braço não se mexe.

```python rodar
def tempo(nome, acesso_ms, mb_s, pedacos, kb):
    total = pedacos * (acesso_ms + kb / 1024 / mb_s * 1000)
    print("%s %6d pedaços de %6d KB: %8.2f s" % (nome, pedacos, kb, total / 1000))
for nome, acesso, vel in [("disco", 12, 180), ("SSD  ", 0.08, 3000)]:
    tempo(nome, acesso, vel, 1, 1024 * 1024)
    tempo(nome, acesso, vel, 100000, 4)
```

Ler 1 GB seguido: 6 segundos contra menos de 1. Ler 400 MB **espalhados** em pedacinhos: 20 minutos contra 8 segundos. É por isso que trocar o disco por um SSD parece trocar de computador.

## Como o SSD escreve

O SSD guarda carga elétrica em células. Ele lê e grava em **páginas** (uns 16 KB), mas só apaga em **blocos** de centenas de páginas. Para mudar uma página, grava a nova em outro lugar e marca a velha como lixo. Um controlador faz a faxina depois e espalha as gravações, porque cada célula aguenta um número limitado de ciclos.

Consequência prática: SSD quase cheio fica lento, porque falta espaço para essa dança.

## RAID: juntar discos

```ligar Os níveis mais comuns
RAID 0 = reparte os dados: rápido, e um disco quebrado perde tudo
RAID 1 = espelho: tudo em dobro
RAID 5 = um disco de paridade espalhada: aguenta uma falha
RAID 6 = duas paridades: aguenta duas falhas
RAID 10 = espelhos repartidos: rápido e seguro, gasta metade
```

O truque do RAID 5 é o **ou exclusivo**, que se desfaz sozinho:

```python rodar
d1, d2, d3 = 0b10110010, 0b01101100, 0b11100001
paridade = d1 ^ d2 ^ d3
print("paridade: {:08b}".format(paridade))
recuperado = d1 ^ d3 ^ paridade              # o disco 2 queimou
print("disco 2 era {:08b}, recuperei {:08b}: {}".format(d2, recuperado, d2 == recuperado))
```

## RAID não é cópia de segurança

Se você apaga um arquivo por engano, o espelho apaga junto, na hora, com muita eficiência. Vírus também. O RAID protege contra **disco queimado**, e só.

```classificar O que resolve?
RAID: um disco parou no meio do expediente; o servidor não pode desligar por uma peça; trocar um disco sem parar o sistema
Cópia de segurança: apaguei a pasta errada ontem; um vírus trancou os arquivos; o prédio pegou fogo
```

?? Um RAID 5 com discos de 16 TB comprados no mesmo dia perdeu um disco. Por que os técnicos preferem RAID 6 nesse tamanho?
== Reconstruir leva mais de um dia, lendo **todos** os outros sem parar. É a hora em que o segundo, da mesma idade, falha.
== Com duas paridades, ainda há uma rede de proteção.

? Um disco rígido é lento em acessos espalhados porque
+ o braço precisa se mover e esperar o disco girar
- os dados são criptografados
- o cabo é comprido
- ele apaga os dados antes de ler
= Em leitura sequencial, esse custo quase desaparece.
? O RAID 1
+ mantém uma cópia igual em outro disco
- soma a velocidade e não protege
- usa paridade
- substitui a cópia de segurança
= Se um disco falha, o outro continua.
? No RAID 5, o disco perdido é recalculado com
+ o ou exclusivo dos demais, incluindo a paridade
- a soma dos tamanhos
- uma cópia na nuvem
- a média dos valores
= A operação XOR se desfaz quando aplicada de novo.
