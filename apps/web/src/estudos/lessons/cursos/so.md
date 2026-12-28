mercado: Todo servidor da internet roda sobre um sistema operacional, quase sempre Linux. Quem entende processos, memória e permissões resolve em minutos problemas que travam uma equipe inteira.
referencias:
- Andrew Tanenbaum e Herbert Bos. **Sistemas operacionais modernos**. O livro mais usado nos cursos.
- Abraham Silberschatz e outros. **Fundamentos de sistemas operacionais**. O outro clássico, o do dinossauro na capa.
- Remzi e Andrea Arpaci-Dusseau. [Operating Systems: Three Easy Pieces](https://pages.cs.wisc.edu/~remzi/OSTEP/). Livro gratuito, em inglês, excelente.
- [Manual do Linux](https://man7.org/linux/man-pages/), a referência das chamadas de sistema.

# O que faz um sistema operacional
> Conceitos
Seu computador tem um processador com alguns núcleos, uma memória, um disco e uma tela. E você tem quarenta abas, um editor, música e um antivírus, todos achando que são donos da máquina. Alguém precisa organizar isso.

## Dois papéis

**Máquina mais fácil.** Você salva um arquivo sem saber se o disco é um SSD ou um pen drive. O sistema oferece ideias simples (arquivo, processo, janela) sobre um hardware complicado.

**Árbitro.** Divide processador, memória e dispositivos entre os programas, com justiça e segurança.

## Modo usuário e modo núcleo

Se qualquer programa pudesse mandar no disco, um joguinho apagaria tudo. Por isso o **processador** tem dois modos:

- **Núcleo** (*kernel*): pode tudo. Só o coração do sistema roda assim.
- **Usuário:** instruções perigosas são proibidas. Se tentar, o processador interrompe o programa.

Como um programa comum lê um arquivo? **Pede.** A porta de entrada é a **chamada de sistema**.

```passos read(arquivo, buffer, 100)
programa (modo usuário)
> O programa quer ler 100 bytes.
---
programa: coloca o número da chamada num registrador e executa "syscall"
> É uma instrução especial, que passa para o modo núcleo num endereço fixo.
---
núcleo: o arquivo existe? este usuário pode ler? o buffer é dele?
> O núcleo confere tudo. Não confia no programa.
---
núcleo: lê, copia para o buffer, volta ao modo usuário
> O programa recebe quantos bytes foram lidos e continua.
```

Isso custa centenas de ciclos. É por isso que as bibliotecas juntam vários `print` pequenos antes de fazer uma única chamada.

## Chamadas mais importantes no Linux

| Assunto | Chamadas |
|---|---|
| Processos | `fork`, `execve`, `wait`, `exit`, `kill` |
| Arquivos | `open`, `read`, `write`, `close` |
| Memória | `mmap`, `brk` |
| Rede | `socket`, `connect`, `accept` |

No Linux, `strace ls` mostra todas as que um comando simples faz. São dezenas.

## Tipos de núcleo

- **Monolítico** (Linux): tudo junto no modo núcleo. Rápido; um driver com defeito pode derrubar o sistema.
- **Micronúcleo** (QNX, Minix): o mínimo no núcleo, e drivers e arquivos como programas comuns. Mais robusto, com mais mensagens indo e vindo.
- **Híbrido** (Windows, macOS): um meio-termo.

A discussão sobre qual é melhor é famosa: em 1992, o professor Andrew Tanenbaum disse ao jovem Linus Torvalds que o Linux era obsoleto por ser monolítico. O Linux hoje roda na maior parte dos servidores e em todos os celulares Android.

## O que não é o sistema operacional

Navegador, editor e até a área de trabalho são programas comuns. O núcleo do Linux é o mesmo num servidor sem tela, numa TV e num celular. Uma **distribuição** (Ubuntu, Debian, Fedora) é o núcleo mais um conjunto de programas.

```python rodar
# um núcleo de brinquedo: só ele toca no "disco"
disco = {"notas.txt": ("ana", "9, 8, 10"), "senhas.txt": ("root", "segredo")}

def syscall(usuario, nome, *args):
    if nome == "ler":
        if args[0] not in disco:
            return "erro: não existe"
        dono, dados = disco[args[0]]
        if usuario not in (dono, "root"):
            return "erro: permissão negada"
        return dados
    return "erro: chamada desconhecida"

print(syscall("ana", "ler", "notas.txt"))
print(syscall("ana", "ler", "senhas.txt"))
print(syscall("root", "ler", "senhas.txt"))
```

?? Um programa entra em laço infinito, `while (1) {}`, sem nunca chamar o sistema. Como o sistema recupera o controle?
== Por uma interrupção do **relógio** do hardware, que dispara centenas de vezes por segundo. O núcleo assume, vê que o tempo do programa acabou e põe outro para rodar.
== Sem isso, o programa mandaria na máquina. Era assim no Windows 3.1: um programa travado congelava tudo.

? O que é uma chamada de sistema?
+ O pedido de um programa para o núcleo fazer algo por ele
- Uma ligação entre dois computadores feita pelo próprio sistema
- Um erro grave do sistema
- Uma função comum da linguagem C
= É a única passagem controlada do modo usuário para o modo núcleo.
? Por que existe o modo usuário?
+ Para impedir que programas comuns executem operações perigosas
- Para que os programas comuns rodem bem mais rápido que o núcleo
- Para economizar energia
- Para separar as contas de cada pessoa
= Quem garante a restrição é o próprio processador.
? Uma vantagem do micronúcleo é que
+ a falha de um driver não derruba o sistema todo
- ele é sempre mais rápido
- ele não usa memória
- ele dispensa chamadas de sistema
= Drivers rodam como processos separados, que podem ser reiniciados.

# Processos
> Processos
Um **programa** é uma receita guardada no disco. Um **processo** é a receita sendo feita: tem ingredientes na bancada, uma etapa atual e um cozinheiro. A mesma receita pode estar sendo feita três vezes ao mesmo tempo.

## O que o sistema guarda

Para cada processo, há uma ficha (o PCB):

- número (**PID**) e o do pai;
- registradores e o contador de programa, para continuar de onde parou;
- tabela de páginas de memória;
- arquivos abertos, usuário dono, prioridade.

Na memória, ele tem quatro regiões:

```texto
endereços altos  +-----------------+
                 | pilha           |  chamadas de função   (cresce para baixo)
                 |        v        |
                 |                 |
                 |        ^        |
                 | heap            |  malloc, objetos      (cresce para cima)
                 +-----------------+
                 | dados globais   |
                 +-----------------+
endereços baixos | código          |  só leitura
                 +-----------------+
```

## Estados

```passos A vida de um processo
[novo] -> [pronto]
> Foi criado e espera a vez.
---
[pronto] -> [executando]
> O escalonador o escolheu. Só um por núcleo pode estar aqui.
---
[executando] -> [bloqueado]
> Pediu dados do disco. Enquanto não chegam, não adianta lhe dar processador.
---
[bloqueado] -> [pronto]
> Os dados chegaram. Volta para a fila, e não direto para o processador.
---
[executando] -> [pronto]   ou   [terminado]
> Acabou o tempo dele, ou acabou o trabalho.
```

A maioria dos processos passa a vida **bloqueada**, esperando tecla, rede ou relógio. É por isso que centenas cabem em poucos núcleos.

## Troca de contexto

Trocar de processo é salvar os registradores de um e carregar os do outro. Custa poucos microssegundos, mais o prejuízo escondido: o cache está cheio de coisas do anterior.

## Criar: fork e exec

No Unix, criar um processo é curioso: ele se **clona**. `fork()` devolve 0 no filho e o PID do filho no pai. Depois, o filho costuma chamar `exec` e virar outro programa.

```c
pid_t pid = fork();
if (pid == 0) {
    execlp("ls", "ls", "-l", NULL);   // o filho vira o ls
} else {
    wait(NULL);                        // o pai espera
    printf("o ls terminou\n");
}
```

É exatamente o que o terminal faz a cada comando. Por que em duas etapas? Porque, entre elas, o filho pode arrumar a casa: trocar a saída por um arquivo, por exemplo. É assim que `ls > lista.txt` funciona.

Quantos processos existem após três `fork()` seguidos? Cada um dobra:

```python rodar
def processos(forks):
    vivos = ["P"]
    for i in range(forks):
        vivos = vivos + [p + "f" + str(i + 1) for p in vivos]
    return vivos

for n in range(1, 4):
    v = processos(n)
    print(n, "fork(s):", len(v), "processos", v if n < 3 else "")
```

## Órfãos e zumbis

- **Zumbi:** o filho terminou, e o pai ainda não leu o resultado com `wait`. Só a ficha permanece. Muitos zumbis indicam um pai mal programado.
- **Órfão:** o pai morreu antes. O processo 1 o adota.

## Conversar

Processos não enxergam a memória um do outro. Para trocar dados, usam **pipes** (`cat log | grep erro`), arquivos, sockets, memória compartilhada ou **sinais**: Ctrl+C manda o SIGINT; `kill -9` manda o SIGKILL, que não pode ser ignorado.

?? O navegador usa um processo por aba. Isso gasta mais memória. Por que fazem assim?
== Isolamento. Se uma página trava, as outras continuam. E uma página maliciosa não lê a memória da aba do banco.
== É a troca clássica entre custo e segurança. Threads seriam mais leves, mas dividiriam tudo.

? Um processo que espera a chegada de dados da rede está em que estado?
+ Bloqueado
- Pronto
- Executando
- Terminado
= Só volta a "pronto" quando os dados chegam.
? Um programa chama fork() duas vezes seguidas. Quantos processos existem no fim, contando o original?
+ 4
- 2
- 3
- 8
= Cada fork dobra: 1, 2, 4.
? O que é um processo zumbi?
+ Um processo terminado cujo pai ainda não leu o resultado
- Um processo em laço infinito, que ocupa todo o processador
- Um processo sem pai
- Um vírus
= Sobra apenas a ficha na tabela, até o pai chamar wait.

# Threads
> Threads, Processos
Uma **thread** é uma linha de execução. Todo processo tem pelo menos uma. Com várias, um editor consegue salvar o arquivo, checar a ortografia e responder ao teclado ao mesmo tempo.

## O que dividem, o que é de cada uma

| De todas | De cada uma |
|---|---|
| código | contador de programa |
| variáveis globais e heap | registradores |
| arquivos abertos | pilha (variáveis locais) |

Processos são casas separadas; threads são pessoas na mesma casa. É fácil conversar, basta falar. E é fácil brigar pela mesma panela.

Criar uma thread é bem mais barato que criar um processo, e trocar entre elas também, porque a memória é a mesma.

## Por que usar

- **Resposta:** a interface não congela durante um trabalho longo.
- **Espera:** enquanto uma aguarda a rede, outra trabalha.
- **Paralelismo:** usar vários núcleos numa conta grande.

```java
class Contador extends Thread {
    static int total = 0;

    public void run() {
        for (int i = 0; i < 100000; i++) total++;
    }

    public static void main(String[] args) throws Exception {
        Contador a = new Contador(), b = new Contador();
        a.start();
        b.start();
        a.join();   // espera terminar
        b.join();
        System.out.println(total);
    }
}
```

O que imprime? Deveria ser 200000. Na prática, 137412, depois 150883: **um número diferente a cada vez**. É a condição de corrida, tema da próxima aula.

## Mostrando a corrida em câmera lenta

Cada `yield` abaixo é um ponto em que o sistema poderia trocar de thread.

```python rodar
import random
random.seed(3)

def trabalho(mem, voltas):
    for i in range(voltas):
        lido = mem["total"]
        yield
        mem["total"] = lido + 1
        yield

for tentativa in range(3):
    mem = {"total": 0}
    threads = [trabalho(mem, 50), trabalho(mem, 50)]
    while threads:
        t = random.choice(threads)
        try:
            next(t)
        except StopIteration:
            threads.remove(t)
    print("tentativa", tentativa + 1, ": esperado 100, deu", mem["total"])
```

## Modelos

- **Threads do sistema:** o núcleo conhece cada uma. Podem usar vários núcleos. É o padrão em Java, C e C#.
- **Threads leves:** a linguagem administra milhares sobre poucas do sistema. Goroutines em Go, corrotinas em Kotlin, *virtual threads* no Java 21.

Uma thread do sistema reserva perto de 1 MB para a pilha. Dez mil delas pesam. Uma goroutine começa com 2 KB.

## Conjunto de threads

Criar uma thread por pedido é perigoso: numa enxurrada, o servidor morre de tanto trocar de contexto. Usa-se um **pool**: um número fixo de trabalhadoras e uma fila de tarefas.

```passos Um pool com 2 trabalhadoras
fila: [t1 t2 t3 t4]      T1: livre     T2: livre
> Quatro tarefas, duas threads.
---
fila: [t3 t4]            T1: t1        T2: t2
> Cada uma pega uma tarefa.
---
fila: [t4]               T1: t3        T2: t2
> T1 terminou e já pegou a próxima. Ninguém foi criado nem destruído.
```

Quantas threads? Para **contas**, tantas quantos são os núcleos. Para tarefas que **esperam** muito, bem mais.

## Threads ou processos?

Threads, se as partes dividem muitos dados. Processos, se você quer isolamento: a queda de um não derruba o resto. Uma falha de memória numa thread mata o processo **inteiro**.

?? Um programa que converte 1.000 fotos usa 64 threads num computador de 8 núcleos e fica mais lento que com 8. Por quê?
== Converter é conta pura: não há espera para aproveitar. Com 64, os núcleos passam parte do tempo trocando de contexto e enchendo o cache de dados de threads diferentes.
== Além disso, 64 fotos abertas ao mesmo tempo ocupam muito mais memória.

? O que as threads de um mesmo processo NÃO dividem?
+ A pilha
- O heap
- Os arquivos abertos
- O código
= Cada uma tem suas próprias chamadas de função e variáveis locais.
? Para que serve um pool de threads?
+ Reaproveitar um número limitado de threads em muitas tarefas
- Criar uma thread nova por tarefa
- Impedir o uso de vários núcleos
- Guardar o resultado das threads em disco
= Evita o custo de criar e destruir, e limita a carga.
? Uma thread acessa memória inválida e sofre uma falha. O que ocorre com as outras do mesmo processo?
+ Terminam junto, pois o processo inteiro é encerrado
- Continuam normalmente
- Ficam bloqueadas
- Continuam normalmente, pois cada uma tem a própria memória
= Elas compartilham o mesmo espaço de memória, e o sistema encerra o processo.

# Concorrência: corridas e travas
> Concorrência, Threads
Você e seu irmão têm um cartão da mesma conta, com 100 reais. Os dois sacam 80 ao mesmo tempo, em caixas diferentes. Se cada caixa lê o saldo antes de o outro gravar, saem 160 reais. Esse é o problema mais traiçoeiro da programação.

## Região crítica

É o trecho que mexe em algo compartilhado. A regra: **uma thread por vez**. Uma boa solução garante:

1. **Exclusão mútua:** nunca duas dentro.
2. **Progresso:** se ninguém está dentro, quem quer entra.
3. **Espera limitada:** ninguém espera para sempre.

## A trava (mutex)

```passos Dois saques protegidos
saldo = 100   trava: livre
> Antes de mexer no saldo, é preciso pegar a trava.
---
A: pegou a trava, leu 100        B: quer a trava, espera
> B fica bloqueado, sem gastar processador.
---
A: gravou 20, soltou             B: acordou, pegou a trava
> A terminou a operação inteira.
---
                                 B: leu 20, 80 > 20, recusado
> Agora B vê o valor certo.
```

```java
private final ReentrantLock trava = new ReentrantLock();

boolean sacar(int valor) {
    trava.lock();
    try {
        if (valor > saldo) return false;
        saldo -= valor;
        return true;
    } finally {
        trava.unlock();   // solta mesmo se der erro
    }
}
```

Note que a trava cobre a conferência **e** a gravação. Proteger só a gravação não resolve: o erro está no intervalo entre as duas.

## Como se faz uma trava?

`if (!ocupada) ocupada = true;` não serve: duas threads podem ler `false` juntas. O processador oferece instruções **atômicas**, que leem e escrevem num ato indivisível, como a *compare-and-swap*: "se vale X, troque por Y, e me diga se conseguiu".

```python rodar
class Celula:
    def __init__(self, v): self.v = v
    def cas(self, esperado, novo):     # no hardware, isto é uma instrução só
        if self.v == esperado:
            self.v = novo
            return True
        return False

def somar(c, voltas):
    for i in range(voltas):
        while True:
            lido = c.v
            yield
            if c.cas(lido, lido + 1):
                break

import random
random.seed(3)
c = Celula(0)
ts = [somar(c, 50), somar(c, 50)]
while ts:
    t = random.choice(ts)
    try: next(t)
    except StopIteration: ts.remove(t)
print("esperado 100, deu", c.v)
```

Se alguém mexeu no meio, o CAS falha, e a thread tenta de novo. Sem trava nenhuma, e correto.

## Semáforo

Um contador que permite **N** ao mesmo tempo. Pense num estacionamento com 3 vagas: `esperar()` diminui, e bloqueia se for zero; `sinalizar()` aumenta. O nome é de Edsger Dijkstra, de 1965.

## Produtor e consumidor

Um produz itens, outro consome, com um espaço limitado no meio. Dois semáforos: `vagas`, que começa em N, e `prontos`, que começa em 0; mais uma trava para a fila.

```python rodar
import random
random.seed(5)
fila, vagas, prontos = [], [3], [0]
registro = ""

def produtor(n):
    global registro
    for i in range(n):
        while vagas[0] == 0:
            registro += "p"
            yield
        vagas[0] -= 1
        fila.append(i)
        prontos[0] += 1
        registro += "P"
        yield

def consumidor(n):
    global registro
    for i in range(n):
        while prontos[0] == 0:
            registro += "c"
            yield
        prontos[0] -= 1
        assert fila.pop(0) == i
        vagas[0] += 1
        registro += "C"
        yield

ts = [produtor(12), consumidor(12)]
while ts:
    t = random.choice(ts)
    try: next(t)
    except StopIteration: ts.remove(t)
print(registro)
print("P produziu, C consumiu, minúscula: teve de esperar. Sobrou na fila:", len(fila))
```

Filas de mensagens, impressão e vídeo pela internet funcionam assim.

## Boas práticas

- Compartilhe o mínimo. Dado que ninguém divide não precisa de trava.
- Segure a trava pelo menor tempo, e nunca durante uma espera de rede.
- Use as estruturas prontas da linguagem, como `ConcurrentHashMap` e `BlockingQueue`.
- Testar não basta: a corrida aparece quando quer. Use detectores, como o ThreadSanitizer.

?? Uma lista é protegida por trava em `adicionar` e em `tamanho`. Este código é seguro? `if (lista.tamanho() < 10) lista.adicionar(x);`
== Não. Cada operação é segura sozinha, mas outra thread pode adicionar **entre** as duas.
== A trava precisa cobrir a sequência toda. É o erro chamado de "conferir e depois agir".

? O que é uma região crítica?
+ O trecho que acessa dados compartilhados e deve ter uma thread por vez
- A área da memória reservada para o núcleo do sistema operacional guardar dados
- A parte mais lenta do programa
- O código que trata erros
= Proteger demais deixa lento; proteger de menos causa corridas.
? Um semáforo iniciado em 4 permite
+ até quatro threads ao mesmo tempo
- que quatro threads usem quatro travas
- quatro segundos de espera
- no mínimo quatro threads
= A cada entrada, ele diminui. Em zero, os próximos esperam.
? Por que o unlock deve ficar em um bloco finally?
+ Para que a trava seja solta mesmo se ocorrer um erro
- Para o programa rodar mais rápido
- Porque o Java não aceita em outro lugar
- Para travar duas vezes
= Uma trava esquecida bloqueia todas as outras threads para sempre.

# Deadlock
> Deadlock, Concorrência
Dois carros se encontram numa ponte estreita, e nenhum dá ré. Cada um espera o outro. No computador, isso se chama **deadlock** (impasse), e o programa simplesmente para, sem mensagem de erro.

## Como acontece

```passos Duas travas, ordem trocada
A: pega T1                B: pega T2
> Até aqui, tudo certo.
---
A: tem T1, quer T2        B: tem T2, quer T1
> Cada um quer o que o outro tem.
---
A: espera B...            B: espera A...
> Nenhum solta o que tem. Para sempre.
---
A: T1 depois T2           B: T1 depois T2
> A correção: os dois pegam na mesma ordem. Quem chegar em segundo espera de mãos vazias.
```

Um exemplo real: transferir dinheiro da conta X para a Y trava X e depois Y. Ao mesmo tempo, alguém transfere de Y para X. Solução: trave sempre primeiro a conta de **menor número**.

## As quatro condições

O deadlock só existe se **todas** ocorrerem:

1. **Exclusão mútua:** o recurso é de um por vez.
2. **Posse e espera:** segura um enquanto pede outro.
3. **Sem confisco:** ninguém tira à força.
4. **Espera circular:** A espera B, que espera C, que espera A.

Quebre uma, e ele não ocorre.

| Quebrar | Como |
|---|---|
| Posse e espera | pedir tudo de uma vez, ou soltar antes de pedir |
| Sem confisco | desistir depois de um tempo (`tryLock`) |
| Espera circular | numerar as travas e pegar em ordem |

A ordem fixa é a mais usada, por ser a mais simples.

## Detectar

Desenhe quem espera quem. Um **ciclo** é um impasse. Bancos de dados fazem isso de verdade: acham o ciclo, escolhem uma vítima, desfazem a transação dela e devolvem um erro. Seu programa deve estar pronto para **tentar de novo**.

```python rodar
def achar_ciclo(espera):
    for inicio in espera:
        visto, x = [], inicio
        while x in espera and x not in visto:
            visto.append(x)
            x = espera[x]
        if x in visto:
            return visto[visto.index(x):] + [x]
    return None

print(achar_ciclo({"A": "B", "B": "C", "D": "A"}))
print(achar_ciclo({"A": "B", "B": "C", "C": "A", "D": "A"}))
```

## O jantar dos filósofos

Cinco filósofos, cinco garfos, um entre cada par. Para comer, são precisos os dois vizinhos. Se todos pegarem o da esquerda ao mesmo tempo, morrem de fome.

```python rodar
import random
def jantar(ordem_fixa, semente):
    random.seed(semente)
    garfo = [None] * 5
    comeu = [0] * 5
    def filosofo(i):
        a, b = i, (i + 1) % 5
        if ordem_fixa and a > b:
            a, b = b, a
        for vez in range(20):
            while garfo[a] is not None: yield False
            garfo[a] = i
            yield True
            while garfo[b] is not None: yield False
            garfo[b] = i
            yield True
            comeu[i] += 1
            garfo[a] = garfo[b] = None
            yield True
    ts, parados = [filosofo(i) for i in range(5)], 0
    while ts and parados < 400:
        t = random.choice(ts)
        try: parados = 0 if next(t) else parados + 1
        except StopIteration: ts.remove(t)
    return ("IMPASSE" if ts else "todos comeram"), comeu

for s in range(3):
    print("cada um pela esquerda:", *jantar(False, s))
print("garfo de menor número primeiro:", *jantar(True, 0))
```

Trocar a ordem de **um** filósofo resolve tudo, porque quebra o círculo.

## Os primos do deadlock

- **Livelock:** os dois cedem ao mesmo tempo, sem parar, como duas pessoas que desviam para o mesmo lado no corredor. A solução é esperar um tempo **aleatório**.
- **Inanição** (*starvation*): alguém nunca é atendido, porque sempre aparece outro com prioridade.
- **Inversão de prioridade:** a tarefa importante espera uma trava que está com a tarefa menos importante, que não roda porque uma mediana ocupa o processador. Quase perdeu a sonda Mars Pathfinder, em 1997. A solução foi emprestar a prioridade a quem segura a trava.

?? O algoritmo do banqueiro só concede um recurso se, depois disso, ainda houver uma ordem em que todos terminam. Por que quase ninguém o usa?
== Ele exige saber **antes** o máximo de recursos que cada processo pedirá, e quase nunca se sabe.
== Na prática, sistemas comuns ignoram o problema (o "algoritmo do avestruz") e deixam a prevenção para quem programa.

? Qual destas NÃO é uma condição necessária para o deadlock?
+ Ter mais de dois processos
- Espera circular
- Exclusão mútua
- Posse e espera
= Dois processos bastam. A quarta condição é a ausência de confisco.
? Qual é a forma mais comum de evitar deadlock entre travas?
+ Pegar as travas sempre na mesma ordem
- Usar mais threads
- Usar mais travas
- Aumentar a prioridade de todos
= Sem ordens diferentes, não se forma um círculo de espera.
? Duas threads detectam o conflito, soltam tudo e tentam de novo ao mesmo tempo, repetidamente. Isso é
+ livelock
- deadlock
- inanição
- troca de contexto
= Elas trabalham sem parar e não avançam. Uma espera aleatória resolve.

# Escalonamento
> Escalonamento, Processos
Há dez processos prontos e um núcleo livre. Quem vai? O **escalonador** decide, centenas de vezes por segundo, e sua escolha faz o computador parecer ágil ou travado.

## O que é um bom resultado

- **Tempo de retorno:** do pedido ao fim.
- **Tempo de espera:** quanto ficou na fila.
- **Tempo de resposta:** do pedido ao primeiro sinal de vida. O que você sente.
- **Vazão** e **justiça.**

Não dá para ser ótimo em tudo.

@escalonador

## Algoritmos

**FCFS** (primeiro a chegar): simples. Mas um trabalho de uma hora na frente faz cem trabalhinhos esperarem: o **efeito comboio**.

**SJF** (o mais curto primeiro): dá o menor tempo médio de espera possível. Problemas: é preciso adivinhar a duração, e os longos podem nunca rodar.

**Round-robin:** cada um recebe uma fatia (*quantum*) e volta para o fim da fila. Ótimo em resposta.

**Prioridades:** o mais importante primeiro. Para evitar inanição, a prioridade de quem espera vai subindo: é o **envelhecimento**.

```python rodar
def fcfs(ps):
    t, espera = 0, []
    for nome, dur in ps:
        espera.append(t)
        t += dur
    return sum(espera) / len(ps)

def rr(ps, q):
    fila, t, fim = [[n, d] for n, d in ps], 0, {}
    linha = ""
    while fila:
        p = fila.pop(0)
        usa = min(q, p[1])
        linha += p[0] * usa
        t += usa
        p[1] -= usa
        if p[1]: fila.append(p)
        else: fim[p[0]] = t
    return linha, sum(fim[n] - d for n, d in ps) / len(ps)

ps = [("A", 12), ("B", 3), ("C", 2)]
print("FCFS       A.. B C        espera média %.1f" % fcfs(ps))
print("SJF        C B A..        espera média %.1f" % fcfs(sorted(ps, key=lambda p: p[1])))
for q in [2, 4]:
    l, e = rr(ps, q)
    print("RR q=%d  %s  espera média %.1f" % (q, l, e))
```

## O tamanho da fatia

Muito pequena: o sistema gasta tudo trocando de contexto. Muito grande: vira FCFS. Se a troca custa 5 microssegundos e a fatia é de 10 microssegundos, um terço do tempo é perdido. O usual fica entre 1 e 10 milissegundos.

## Filas com realimentação

Ninguém conhece a duração, mas dá para **observar**. Várias filas, da mais à menos prioritária:

```passos MLFQ
Q1 (fatia curta):  [editor] [vídeo] [cálculo]
Q2 (fatia média):
Q3 (fatia longa):
> Todo mundo começa no topo.
---
Q1:  [editor] [vídeo]
Q2:  [cálculo]
Q3:
> Usou a fatia inteira? É do tipo que faz conta: desce.
---
Q1:  [editor]
Q2:  [vídeo]
Q3:  [cálculo]
> O editor sempre larga o processador antes do fim, esperando tecla. Fica no topo.
---
Q1:  [editor] [vídeo] [cálculo]
> De tempos em tempos, todos voltam ao topo, para ninguém ser esquecido.
```

Sem saber nada de antemão, o sistema descobre quem é interativo.

## Linux e a justiça

O Linux anota quanto tempo cada processo **já usou** e dá a vez a quem usou menos, com peso pela prioridade (`nice`, de -20 a 19). Até 2023, era o CFS, com os processos numa árvore rubro-negra. As versões recentes usam o EEVDF, que também leva em conta prazos.

Com vários núcleos, há mais um cuidado: a **afinidade**. Mudar um processo de núcleo perde o cache aquecido.

## Tempo real

Num freio ABS, atrasado é o mesmo que errado. Os sistemas de tempo real garantem **prazos**. Dois algoritmos: *rate monotonic* (o mais frequente tem prioridade fixa maior) e EDF (o prazo mais próximo primeiro). Você os reencontra em Robótica e embarcados.

?? Três tarefas chegam juntas, com durações 6, 2 e 4. Qual é a espera média com SJF? E com FCFS nessa ordem?
== SJF: ordem 2, 4, 6. Esperas 0, 2 e 6: média 2,67.
== FCFS: esperas 0, 6 e 8: média 4,67. Os mesmos trabalhos, terminando na mesma hora 12.

? Qual algoritmo minimiza a espera média, se as durações forem conhecidas?
+ O mais curto primeiro (SJF)
- Primeiro a chegar, primeiro a sair (FCFS)
- Round-robin
- Por sorteio
= Terminar logo os curtos tira muita gente da fila cedo.
? O que ocorre com uma fatia de tempo pequena demais no round-robin?
+ Muito tempo é gasto trocando de contexto
- Ele se comporta como FCFS
- Os processos longos nunca rodam
- A resposta fica pior
= A troca custa um valor fixo, que passa a pesar mais que o trabalho útil.
? Para que serve o envelhecimento (aging)?
+ Evitar que processos de baixa prioridade esperem para sempre
- Encerrar processos antigos
- Dar mais tempo de processador aos programas mais antigos
- Medir a idade do computador
= A prioridade sobe conforme a espera cresce.

# Gerência de memória
> Memória
A memória é um terreno, e todos querem um pedaço. Em Arquitetura, você viu como o processador traduz endereços. Aqui, a parte do sistema: a quem dar, quanto e, na falta, de quem tirar.

## Do mais simples ao atual

**Partes contíguas.** Cada processo ocupa um trecho inteiro. Quando saem e entram, ficam buracos: há 100 MB livres, mas espalhados em pedaços de 10. É a **fragmentação externa**.

**Paginação.** Corta tudo em pedaços iguais, de 4 KB, e espalha à vontade. Não há mais buracos inúteis. Sobra só um pouco na última página: **fragmentação interna**, de 2 KB em média.

## Só quando precisar

Ao abrir um programa de 200 MB, o sistema não carrega nada. Marca as páginas como ausentes. Quando uma é tocada, ocorre a falta de página, e só ela vem do disco. É a **paginação por demanda**: abre-se rápido, e as funções que você nunca usa nunca ocupam memória.

## Quem sai?

Memória cheia, e uma página nova precisa entrar. Quem expulsar?

- **Ótimo:** a que vai demorar mais para ser usada. Impossível, pois exige prever o futuro, mas serve de régua.
- **FIFO:** a mais antiga. Às vezes, joga fora justo a mais usada.
- **LRU:** a que está há mais tempo sem uso. O passado recente costuma prever o futuro próximo.
- **Relógio:** aproximação barata da LRU, com um bit "usada recentemente".

```python rodar
def simular(refs, quadros, politica):
    mem, faltas = [], 0
    for i, p in enumerate(refs):
        if p in mem:
            if politica == "LRU":
                mem.remove(p)
                mem.append(p)
            continue
        faltas += 1
        if len(mem) == quadros:
            if politica == "ótimo":
                resto = refs[i + 1:]
                fora = max(mem, key=lambda x: resto.index(x) if x in resto else 999)
                mem.remove(fora)
            else:
                mem.pop(0)
        mem.append(p)
    return faltas

refs = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1]
for pol in ["FIFO", "LRU", "ótimo"]:
    print("%-6s %d faltas com 3 quadros" % (pol, simular(refs, 3, pol)))

b = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]
print("FIFO com 3 quadros:", simular(b, 3, "FIFO"), " com 4 quadros:", simular(b, 4, "FIFO"))
```

A última linha é espantosa: **mais** memória, **mais** faltas. É a anomalia de Belady, que só atinge políticas como a FIFO. A LRU é imune.

```passos O algoritmo do relógio
 [A:1] [B:0] [C:1] [D:1]
   ^
> Cada página tem um bit. O ponteiro procura uma vítima.
---
 [A:0] [B:0] [C:1] [D:1]
         ^
> A tem bit 1: ganha uma segunda chance, e o bit vai a 0.
---
 [A:0] [E:1] [C:1] [D:1]
               ^
> B tem bit 0: sai. E entra no lugar dela.
```

## Thrashing

Se os processos ativos precisam de mais memória do que existe, cada um rouba as páginas do outro. O disco trabalha sem parar, e o processador fica ocioso. O sintoma: tudo lento, uso de processador **baixo**. A cura é rodar menos coisas ou comprar memória; um processador novo não ajuda.

O **conjunto de trabalho** de um processo são as páginas usadas num período recente. Se ele cabe, tudo flui.

## Quando não há saída

No Linux, o **OOM killer** escolhe um processo e o encerra para salvar o sistema. Em servidores, isso aparece como "meu banco de dados sumiu do nada". Olhe o registro do núcleo.

## malloc não é chamada de sistema

O programa pede memória ao sistema em pedaços grandes, e a **biblioteca** os divide. Por isso `free` nem sempre reduz o uso visto de fora: a biblioteca guarda para reaproveitar.

?? O monitor mostra 95% da memória em uso num servidor Linux sem lentidão nenhuma. É preocupante?
== Provavelmente não. O sistema usa a memória livre como **cache de disco**, e a devolve na hora em que alguém precisar. Memória parada é desperdício.
== Olhe a coluna "disponível", e não a "livre". Preocupe-se se houver troca constante com o disco.

? O que é fragmentação externa?
+ Memória livre em pedaços pequenos demais para serem úteis
- Espaço que sobra dentro da última página
- Um disco com defeito
- Páginas repetidas
= A paginação a elimina, porque qualquer quadro serve para qualquer página.
? Qual política expulsa a página que está há mais tempo sem ser usada?
+ LRU
- FIFO
- Ótimo
- Aleatória
= Least Recently Used. A FIFO expulsa a que entrou há mais tempo, mesmo que seja muito usada.
? Um servidor está lentíssimo, com o disco a 100% e o processador a 5%. Um forte suspeito é
+ falta de memória, com troca constante de páginas
- processador fraco
- excesso de núcleos, que disputam o mesmo programa
- a política SJF
= É o thrashing: os processos só esperam páginas.

# Sistemas de arquivos
> Arquivos
Um disco é uma sequência enorme de blocos numerados. Nada nele diz "foto do cachorro". O **sistema de arquivos** cria nomes, pastas, tamanhos e donos sobre esse deserto.

## O inode

No Linux, cada arquivo tem uma ficha, o **inode**: dono, permissões, datas, tamanho e **onde estão os blocos**. Uma coisa falta: o **nome**. Ele fica na pasta, que é só uma lista de "nome → número do inode".

```passos Abrir /casa/ana/nota.txt
inode 2 (a raiz) -> blocos -> "casa" = inode 11
> Tudo começa num número conhecido.
---
inode 11 -> blocos -> "ana" = inode 57
> Lê a pasta casa e procura ana.
---
inode 57 -> blocos -> "nota.txt" = inode 903
> Lê a pasta ana.
---
inode 903 -> permissões, tamanho, blocos 5010, 5011, 7200
> Achou a ficha. Agora pode ler os dados. O sistema guarda essas buscas em cache.
```

Daí saem três fatos curiosos:

- **Renomear** um arquivo de 50 GB é instantâneo: muda uma linha na pasta.
- Um arquivo pode ter **dois nomes** (*hard links*). Ele só some quando o último é apagado.
- **Apagar** não apaga os dados: tira o nome e marca os blocos como livres. Por isso, às vezes dá para recuperar.

Um **link simbólico** é diferente: um arquivinho que contém um caminho, como um atalho.

## Achar os blocos de um arquivo grande

A ficha tem tamanho fixo. O esquema clássico usa alguns ponteiros diretos, um para um bloco de ponteiros e um para blocos de blocos de ponteiros.

```python rodar
bloco, ponteiro = 4096, 4
por_bloco = bloco // ponteiro
def tamanho(b):
    for u in ["B", "KB", "MB", "GB", "TB"]:
        if b < 1024: return "%.0f %s" % (b, u)
        b /= 1024
total = 12
print("só 12 diretos:     ", tamanho(total * bloco))
for nome, nivel in [("+ 1 indireto", 1), ("+ 1 duplo", 2), ("+ 1 triplo", 3)]:
    total += por_bloco ** nivel
    print("%-19s" % (nome + ":"), tamanho(total * bloco))
```

Arquivos pequenos, que são a maioria, resolvem-se sem nenhum passo extra. Os sistemas atuais, como o ext4, usam **extensões**: "do bloco 5010, 800 seguidos".

## E se faltar luz?

Acrescentar dados mexe em três lugares: mapa de livres, inode e dados. Se a energia cai no meio, eles discordam. O **journal** resolve: primeiro escreve num diário o que vai fazer, depois faz. Ao religar, relê o diário e completa ou ignora.

Bancos de dados usam a mesma ideia, com outro nome (WAL).

## O dado está mesmo gravado?

`write` devolve sucesso quando o dado chegou à **memória** do sistema. O disco vem depois, em segundos. Para garantir, chame `fsync`. É a razão de "ejetar" o pen drive.

A receita segura para trocar um arquivo de configuração:

1. Escreva em `config.novo`.
2. `fsync`.
3. Renomeie para `config`. A troca de nome é **atômica**: quem ler verá o antigo ou o novo, nunca meio arquivo.

## Permissões

```texto
-rwxr-x---  ana  equipe  programa
 |  |  |
 |  |  +--- outros:  nada
 |  +------ grupo:   ler e executar
 +--------- dono:    ler, escrever, executar
```

Cada letra é um bit: r = 4, w = 2, x = 1. `rwxr-x---` é 750. Numa pasta, `x` significa poder **entrar**.

```python rodar
def simbolico(octal):
    return "".join("".join(l if int(d) & b else "-" for l, b in (("r", 4), ("w", 2), ("x", 1))) for d in octal)
for m in ["750", "644", "600", "777"]:
    print(m, simbolico(m))
```

`chmod 777` é a solução preguiçosa que dá poder total a todo mundo. Quase nunca é a resposta certa.

## Tudo é arquivo

No Unix, dispositivos e conexões também se leem e escrevem com `read` e `write`. `/dev/null` engole tudo; `/proc/cpuinfo` descreve o processador e nem existe no disco. Uma interface simples, reaproveitada para tudo.

?? O disco mostra 100% cheio. Você apaga um registro de 40 GB, e o espaço não volta. O que houve?
== Um programa ainda está com ele aberto. O nome sumiu, mas o inode continua em uso, e os blocos só são liberados quando o último usuário fechar.
== Reinicie o serviço, ou esvazie o arquivo em vez de apagá-lo. É uma pegadinha clássica de servidores.

? Onde fica guardado o nome de um arquivo, em sistemas do tipo Unix?
+ Na pasta que o contém
- No inode
- No primeiro bloco de dados
- No processador
= A pasta liga nomes a números de inode. Por isso um arquivo pode ter vários nomes.
? Para que serve o journal?
+ Deixar o sistema de arquivos coerente após uma queda de energia
- Guardar todas as versões antigas de cada arquivo do disco
- Compactar os dados
- Registrar quem abriu cada arquivo
= Ele anota a intenção antes de fazer. Na volta, completa ou descarta.
? A permissão 640 significa
+ dono lê e escreve, grupo lê, outros nada
- todos leem
- dono executa, grupo escreve
- dono lê, grupo escreve, outros só executam
= 6 = 4 + 2 (ler e escrever), 4 = ler, 0 = nada.

# Máquinas virtuais e contêineres
> Conceitos, Processos
"Na minha máquina funciona." A frase mais temida do software deu origem a uma indústria. A solução: entregue a máquina junto.

## Máquina virtual

Um **hipervisor** cria computadores de mentira, cada um com processador, memória e disco próprios, e um sistema operacional completo dentro.

- **Tipo 1:** roda direto no hardware (VMware ESXi, KVM). É o que os provedores de nuvem usam.
- **Tipo 2:** roda como um programa (VirtualBox).

Como o sistema de dentro acha que manda na máquina, mas não pode mandar? O processador tem um modo especial, que devolve o controle ao hipervisor quando o convidado tenta algo delicado.

## Contêiner

Mais leve: os processos rodam no **mesmo núcleo** do hospedeiro, mas enxergam um mundo separado. O Linux oferece duas peças:

- **Namespaces:** o que o processo **vê**. Outros PIDs, outra rede, outra árvore de arquivos.
- **Cgroups:** quanto ele **usa**. No máximo 512 MB e meio núcleo.

```passos Dois jeitos de empilhar
hardware
> A base é a mesma.
---
hardware | hipervisor | [SO + app] [SO + app]
> Máquinas virtuais: um sistema operacional inteiro para cada aplicativo.
---
hardware | Linux | [app] [app] [app] [app]
> Contêineres: um só núcleo, e cada aplicativo na sua bolha.
```

| | Máquina virtual | Contêiner |
|---|---|---|
| Tamanho | gigabytes | dezenas de megabytes |
| Partida | dezenas de segundos | menos de um segundo |
| Isolamento | forte | bom, mas o núcleo é dividido |
| Sistema | qualquer um | o mesmo núcleo do hospedeiro |

Um contêiner é, no fundo, um processo comum com viseira. No hospedeiro, `ps` o mostra na lista.

## Imagem em camadas

```texto
FROM python:3.13-slim
WORKDIR /app
COPY requisitos.txt .
RUN pip install -r requisitos.txt
COPY . .
USER 1000
CMD ["python", "app.py"]
```

Cada linha gera uma camada, guardada em cache. Copiar os requisitos **antes** do código faz com que uma mudança no código não reinstale as bibliotecas.

```python rodar
import hashlib, binascii
def construir(passos, cache):
    pai, feitas = "", 0
    for nome, conteudo in passos:
        h = binascii.hexlify(hashlib.sha256((pai + nome + conteudo).encode()).digest())[:8].decode()
        if h not in cache:
            cache.add(h)
            feitas += 1
        pai = h
    return feitas

def receita(codigo, bom):
    if bom:
        return [("base", "py"), ("copia req", "flask"), ("instala", ""), ("copia código", codigo)]
    return [("base", "py"), ("copia tudo", "flask" + codigo), ("instala", "")]

for bom in [False, True]:
    c = set()
    construir(receita("v1", bom), c)
    print("ordem boa: " if bom else "ordem ruim:", "refaz", construir(receita("v2", bom), c), "camada(s) ao mudar o código")
```

Na ordem ruim, a camada "instala" vem depois da que mudou, e é refeita. Na boa, só a última muda.

## Segurança

- Não rode como `root` dentro do contêiner.
- Use imagens oficiais e pequenas: menos coisa, menos falhas.
- **Nunca** coloque senhas na imagem. As camadas guardam tudo, mesmo o que foi "apagado" depois.
- Uma falha no núcleo atinge todos os contêineres. Para código não confiável, prefira máquinas virtuais.

## E o Kubernetes?

Com centenas de contêineres em dezenas de máquinas, alguém precisa decidir onde cada um roda, reiniciar os que caem e distribuir o acesso. Você declara "quero três cópias disto", e ele trabalha para manter. É o assunto de Sistemas distribuídos.

?? Contêineres Linux funcionam no Windows e no Mac. Como, se dependem do núcleo Linux?
== O Docker Desktop roda uma pequena **máquina virtual** com Linux, e os contêineres ficam dentro dela.
== No Windows, o WSL 2 é justamente isso: um núcleo Linux de verdade numa máquina virtual muito bem integrada.

? O que os contêineres de uma máquina compartilham?
+ O núcleo do sistema operacional
- A lista de processos
- O sistema de arquivos
- A memória, sem limites
= Por isso são leves. E por isso uma falha no núcleo atinge todos.
? No Linux, quem limita a memória que um contêiner pode usar?
+ Os cgroups
- Os namespaces
- O journal
- O hipervisor
= Namespaces cuidam do que ele vê; cgroups, de quanto ele usa.
? Quando uma máquina virtual é melhor que um contêiner?
+ Quando é preciso outro sistema operacional ou isolamento mais forte
- Quando se quer partida mais rápida e menor consumo de memória
- Quando há pouca memória
- Sempre
= Cada máquina virtual tem o seu próprio núcleo.

# Mão na massa: o terminal Linux
> Conceitos, Processos, Arquivos
Teoria sem terminal é como aprender a nadar por livro. Esta aula é um roteiro para praticar. No Windows, instale o WSL (`wsl --install`); no Mac, quase tudo funciona direto.

## Andar pela casa

```bash
pwd                  # onde estou
ls -la               # o que há aqui, com detalhes e ocultos
cd projetos          # entrar
mkdir teste          # criar pasta
cp a.txt b.txt       # copiar
mv b.txt teste/      # mover ou renomear
rm a.txt             # apagar (não existe lixeira!)
```

`rm -rf` apaga uma pasta inteira sem perguntar. Leia o caminho duas vezes antes do Enter.

## Ler e procurar

```bash
less registro.log               # ler com calma (q sai)
tail -f registro.log            # acompanhar ao vivo
grep -i erro registro.log       # linhas com "erro"
find . -name "*.py" -mtime -7   # .py alterados na última semana
```

## Encaixar comandos

A filosofia do Unix: programas pequenos, que fazem uma coisa bem e se ligam por `|`.

```passos Quais endereços mais acessam o site?
cat acesso.log
> Cada linha começa com o endereço de quem acessou.
---
cat acesso.log | cut -d' ' -f1
> Fica só com a primeira coluna.
---
... | sort | uniq -c
> Ordena para juntar os iguais, e conta cada um.
---
... | sort -rn | head -5
> Ordena do maior para o menor e mostra os cinco primeiros.
```

Todos rodam **ao mesmo tempo**, cada um consumindo o que o anterior produz: é o produtor e consumidor da aula 4. Em Python, a mesma ideia:

```python rodar
log = """10.0.0.5 GET /aulas 200
10.0.0.9 GET /login 401
10.0.0.5 GET /treino 200
10.0.0.9 GET /login 401
10.0.0.7 GET /aulas 200
10.0.0.9 GET /login 401"""

conta = {}
for linha in log.split("\n"):
    ip = linha.split(" ")[0]
    conta[ip] = conta.get(ip, 0) + 1
for ip, n in sorted(conta.items(), key=lambda p: -p[1])[:2]:
    print(n, ip)
suspeitos = {l.split()[0] for l in log.split("\n") if l.endswith("401")}
print("falhas de login vindas de:", suspeitos)
```

## Redirecionar

```bash
programa > saida.txt        # grava, substituindo
programa >> saida.txt       # acrescenta
programa 2> erros.txt       # só os erros
programa > tudo.txt 2>&1    # saída e erros
```

Todo processo nasce com três canais: 0 (entrada), 1 (saída) e 2 (erros).

## Investigar processos

```bash
ps aux | grep python     # quem está rodando
top                      # ao vivo (ou htop, mais bonito)
kill 4321                # pede que termine
kill -9 4321             # mata, sem direito a arrumar nada
```

Tente sempre `kill` simples antes. O `-9` não deixa o programa salvar nem fechar arquivos.

## Quando o servidor está estranho

1. `uptime`: a carga é maior que o número de núcleos?
2. `free -h`: há memória **disponível**?
3. `df -h`: o disco encheu?
4. `top`: quem está consumindo?
5. `journalctl -xe`: o que diz o registro?
6. `ss -tlnp`: quem está ouvindo em que porta?

Seis comandos, um minuto, e a maioria dos problemas aparece.

## Um script

```bash
#!/bin/bash
set -euo pipefail          # para no primeiro erro
destino="copia-$(date +%F).tar.gz"
tar -czf "$destino" projetos/
echo "cópia feita: $destino"
```

`set -euo pipefail` evita o desastre de continuar depois de uma falha. As aspas em `"$destino"` protegem contra nomes com espaço. Para rodar todo dia às 3h, use o `cron`: `0 3 * * * ~/copia.sh`.

## Desafios

1. Conte quantas linhas há em todos os `.py` de uma pasta.
2. Ache os 5 maiores arquivos do seu diretório pessoal.
3. Rode um programa que dorme 100 segundos, ache o PID dele e encerre-o.
4. Descubra que processo usa a porta 8080.

?? Que comando resolve o desafio 1? E por que `rm $PASTA/*` num script é perigoso?
== `find . -name "*.py" | xargs cat | wc -l`.
== Se a variável `PASTA` estiver vazia, o comando vira `rm /*`. O `set -u` faz o script parar ao usar uma variável não definida.

? O que faz o comando a | b?
+ Liga a saída de a à entrada de b
- Executa a ou b
- Executa b só se a falhar
- Copia a para b
= Os dois rodam ao mesmo tempo, ligados por um pipe.
? Qual é a diferença entre kill 100 e kill -9 100?
+ O primeiro pede que termine; o segundo encerra à força
- O primeiro encerra 100 processos; o segundo, apenas 9 deles
- O segundo espera 9 segundos
- Nenhuma
= O SIGTERM pode ser tratado pelo programa. O SIGKILL, não.
? O que faz programa >> registro.txt?
+ Acrescenta a saída ao final do arquivo
- Substitui o conteúdo do arquivo
- Lê o arquivo como entrada
- Grava só os erros
= Um único > substituiria o que havia antes.

# Como o computador liga @11
Você aperta o botão. A memória está **vazia**. Para ler o sistema do disco, é preciso um programa que saiba ler o disco. Mas os programas estão no disco. Como se sai disso?

## A corrente

Cada etapa é um pouco mais esperta e carrega a próxima. Em inglês, *bootstrap*: levantar-se puxando os próprios cadarços.

```ordenar texto Do botão à tela de entrada
O processador acorda e executa um endereço fixo
O firmware (UEFI) testa a memória e os aparelhos
O firmware acha o carregador no disco
O carregador põe o núcleo na memória
O núcleo monta a memória virtual e carrega os drivers
O núcleo inicia o primeiro processo
Os serviços sobem, e a tela de entrada aparece
```

O **firmware** fica em um chip na placa, e por isso existe antes do disco. O antigo chamava-se BIOS; o atual é o **UEFI**, que entende discos grandes e confere assinaturas.

## Inicialização segura

Se um programa malicioso se instala **antes** do sistema, nenhum antivírus o vê. No *Secure Boot*, cada etapa confere a **assinatura** da próxima:

```python rodar
import hashlib
def resumo(t): return "".join("%02x" % b for b in hashlib.sha256(t.encode()).digest())[:12]
pecas = {"carregador": "carrega o núcleo v5", "núcleo": "linux 6", "primeiro processo": "systemd"}
esperado = {nome: resumo(c) for nome, c in pecas.items()}
ordem = ["carregador", "núcleo", "primeiro processo"]
def ligar(disco):
    for nome in ordem:
        if resumo(disco[nome]) != esperado[nome]: return "PAROU: %s foi alterado" % nome
        print("  ok:", nome)
    return "sistema no ar"
print(ligar(pecas))
adulterado = dict(pecas); adulterado["núcleo"] = "linux 6 com espião"
print(ligar(adulterado))
```

O sistema real usa assinaturas com chave pública, e não uma lista de resumos, para poder atualizar as peças.

## O processo número 1

No Linux, o núcleo inicia um só programa: o **systemd**, com o PID 1. Ele é o avô de todos. Lê uma lista de serviços com dependências ("o banco precisa da rede") e sobe em **paralelo** o que não depende de ninguém. É uma ordenação topológica.

```python rodar
servico = {"disco": ([], 2), "rede": ([], 4), "registro": (["disco"], 1), "banco": (["disco", "rede"], 3), "site": (["banco"], 1), "tela": (["disco"], 2)}
fim = {}
while len(fim) < len(servico):
    for s in sorted(servico):
        dep, t = servico[s]
        if s not in fim and all(d in fim for d in dep):
            inicio = max([fim[d] for d in dep] or [0])
            fim[s] = inicio + t
            print("%s %s%s" % (s + " " * (9 - len(s)), " " * (3 * inicio), "###" * t))
print("em paralelo: %d s | um por um: %d s" % (max(fim.values()), sum(t for _, t in servico.values())))
```

A tela de entrada nem espera o banco. Por isso o computador "liga" rápido e continua trabalhando por alguns segundos.

## Desligar também é trabalho

Avisar os programas, esperar gravarem, descarregar o que está em memória, desmontar os discos. Puxar da tomada pula tudo isso. O **diário** do sistema de arquivos conserta a estrutura, e não o seu texto não salvo.

```ligar A mensagem na tela e onde a corrente quebrou
nada aparece, só bipes = teste da memória ou da placa
"nenhum dispositivo inicializável" = carregador não encontrado
pânico do núcleo ao montar a raiz = driver ou disco
tela preta depois do logotipo = parte gráfica
```

```classificar De quem é a responsabilidade?
Firmware: testar a memória; escolher de que disco iniciar
Carregador: mostrar o menu com dois sistemas; pôr o núcleo na memória
Núcleo: detectar o teclado; criar o primeiro processo
```

?? Depois de instalar o segundo sistema, o computador só inicia por ele. O primeiro foi apagado?
== Quase nunca. O novo carregador tomou o lugar do antigo e não o colocou no menu.
== Os dados estão lá. Um disco de recuperação refaz o carregador. **Não** formate.

? O firmware é necessário porque, ao ligar,
+ a memória está vazia e alguém precisa saber ler o disco
- o processador está quebrado
- a internet está desligada
- o disco apaga os dados
= Ele fica gravado em um chip da placa.
? No Secure Boot, cada etapa
+ confere a assinatura da próxima antes de executá-la
- pede a senha do usuário
- apaga o disco
- baixa uma nova versão
= Assim, um carregador adulterado é barrado.
? No Linux, o processo de PID 1
+ é iniciado pelo núcleo e inicia todos os demais serviços
- é o último a rodar
- é sempre o navegador
- só existe em servidores
= Costuma ser o systemd.

# Conversas entre processos @12
O sistema isola os processos para que um não estrague o outro. Mas o navegador precisa falar com o antivírus, e o `|` do terminal liga dois programas. Como conversar **através** do muro?

## As formas

```ligar O mecanismo e a comparação
cano (pipe) = uma mangueira de mão única entre dois programas
fila de mensagens = uma caixa de recados
memória compartilhada = uma lousa que os dois enxergam
socket = uma ligação telefônica, até para outra máquina
sinal = um tapinha no ombro
```

A **memória compartilhada** é a mais rápida, porque nada é copiado, e a mais perigosa: precisa de travas, como entre threads. As outras copiam os dados, e em troca o sistema cuida da ordem.

## O cano tem tamanho

Um cano guarda uns 64 KB. Se quem lê é lento, quem escreve **para** e espera. Se está vazio, quem lê espera. Essa regulagem automática chama-se **contrapressão**:

```python rodar
capacidade, cano = 3, []
produzir, consumir, feitos, linha = 0, 0, 0, []
for t in range(1, 25):
    if t % 1 == 0 and produzir < 8:
        if len(cano) < capacidade: produzir += 1; cano.append(produzir); a = "escreve %d" % produzir
        else: a = "ESPERA (cheio)"
    else: a = "terminou"
    b = "-"
    if t % 3 == 0:
        if cano: b = "lê %d" % cano.pop(0); feitos += 1
    print("t=%2d  %s  %s  no cano: %d" % (t, a + " " * (15 - len(a)), b + " " * (5 - len(b)), len(cano)))
    if feitos == 8: break
```

Sem a contrapressão, o rápido encheria a memória até derrubar o computador. A mesma ideia vale para filas entre servidores.

## Sinais

Um sinal é só um número, sem dados. Os famosos:

- **SIGINT:** o Ctrl+C. "Pare, por favor."
- **SIGTERM:** "termine com calma": salvar, fechar, sair.
- **SIGKILL:** o núcleo mata na hora. O programa **não** fica sabendo e não salva nada.
- **SIGSEGV:** você mexeu em memória que não é sua.

```ordenar texto Encerrar um serviço com educação
Mandar SIGTERM
O serviço para de aceitar pedidos novos
Termina os que estavam em andamento
Fecha arquivos e conexões
Sai com código zero
Se passar de 30 segundos, SIGKILL
```

É o que o sistema faz ao desligar, e o que os contêineres fazem ao atualizar. Um programa que ignora o SIGTERM perde pedidos a cada nova versão.

## Pais e filhos

No Unix, um processo nasce de outro: o `fork` **clona** o pai, e o `exec` troca o programa do clone. Parece desperdício copiar tudo para jogar fora. A cópia é preguiçosa: as páginas só são duplicadas quando alguém **escreve** nelas (*copy-on-write*).

Quando o filho termina, ele deixa um recado com o código de saída. Enquanto o pai não lê, o filho é um **zumbi**: não gasta memória, só ocupa uma linha na tabela. Se o pai morre antes, o filho é adotado pelo processo 1.

```classificar Que mecanismo usar?
Cano: a saída de um comando alimenta o outro; mandar o registro para um programa que filtra
Memória compartilhada: quadros de vídeo 4K entre dois programas; tabela enorme lida por dez processos
Socket: o aplicativo fala com o banco; dois programas em máquinas diferentes
```

?? Dois processos escrevem no mesmo arquivo de registro, e as linhas saem misturadas no meio. Como evitar?
== Abra em modo de **acréscimo** e escreva cada linha em uma única chamada curta. O sistema não mistura.
== Ou deixe um só processo dono do arquivo, e os outros mandam por um cano ou socket.

? Quando um cano está cheio, o processo que escreve
+ fica parado até haver espaço
- perde os dados
- é encerrado
- passa a escrever direto no disco
= É a contrapressão, que equilibra as velocidades.
? A diferença entre SIGTERM e SIGKILL é que o segundo
+ não pode ser tratado: o programa morre sem salvar
- é um pedido educado
- reinicia o computador
- só funciona no Windows
= Por isso tenta-se primeiro o SIGTERM.
? A memória compartilhada é a forma mais rápida de comunicação porque
+ os dados não precisam ser copiados entre os processos
- usa a internet
- não precisa de cuidado com concorrência
- é feita em hardware especial
= Em troca, exige travas.

# Quem pode mexer em quê: permissões e isolamento @13
Um aplicativo de lanterna pede acesso aos contatos. Por que o sistema precisa perguntar? Porque ele é o **único** capaz de dizer não. Um programa comum não abre arquivo, não liga a câmera, não acessa a rede. Ele **pede** ao núcleo.

## Dois mundos

O processador tem um **modo núcleo**, que pode tudo, e um **modo usuário**, que não pode quase nada. A passagem é a **chamada de sistema**. Cada uma é um balcão em que o núcleo confere: quem é você? tem permissão?

## rwx

No Unix, cada arquivo tem dono, grupo e três trios de letras:

```python rodar
def ler(octal):
    return "".join("".join(l if int(d) & b else "-" for l, b in (("r", 4), ("w", 2), ("x", 1))) for d in octal)
for modo, uso in [("755", "programa: todos rodam, só o dono muda"), ("644", "texto comum"), ("600", "chave secreta"), ("777", "convite para confusão")]:
    print(modo, ler(modo), uso)
def pode(quem, acao, dono, grupo, modo, grupos):
    d = modo[0] if quem == dono else modo[1] if grupo in grupos.get(quem, []) else modo[2]
    return bool(int(d) & {"ler": 4, "escrever": 2, "executar": 1}[acao])
grupos = {"ana": ["alunos"], "prof": ["professores"], "beto": ["alunos"]}
for quem, acao in [("prof", "escrever"), ("ana", "ler"), ("ana", "escrever")]:
    print(quem, acao, "->", pode(quem, acao, "prof", "alunos", "640", grupos))
```

Vale o **primeiro** trio que se aplica: se você é o dono, os outros não contam. Em uma **pasta**, o x significa "pode entrar", e o w, "pode criar e apagar". Por isso alguém consegue apagar um arquivo que nem consegue ler, se a pasta deixar.

Além disso, há listas mais finas (**ACL**), como no Windows: "Ana pode ler, Beto pode alterar".

## O superusuário

O **root** ignora tudo isso. Trabalhar como root o dia inteiro é dirigir sem freio: um `rm` errado leva o sistema. O `sudo` empresta o poder para **um** comando e deixa anotado.

O Linux ainda parte o poder em **capacidades**: um programa pode usar a porta 80 sem poder ler todos os arquivos.

## Caixas de areia

As permissões clássicas protegem um **usuário** do outro. Mas o joguinho que você baixou roda como **você**, e pode ler tudo o que é seu. Daí o isolamento por **aplicativo**:

```ligar A técnica e o que ela limita
um usuário por aplicativo, no Android = cada um só vê a própria pasta
espaços de nomes = o que o processo consegue enxergar
grupos de controle (cgroups) = quanto de memória e processador gasta
filtro de chamadas (seccomp) = que pedidos pode fazer ao núcleo
aba do navegador isolada = um site não alcança o outro
```

Juntando os três do meio, tem-se um **contêiner**.

```ordenar texto Do pedido à câmera ligada
O aplicativo faz uma chamada de sistema
O processador passa ao modo núcleo
O núcleo vê quem está pedindo
Se nunca foi autorizado, pergunta à pessoa
A pessoa permite só enquanto usa
O núcleo liga a câmera e acende o indicador
```

```classificar Segue o privilégio mínimo?
Sim: o servidor web roda com um usuário próprio, sem senha; a chave tem permissão 600; a lanterna só usa a luz
Não: chmod 777 para "resolver"; todos usam a conta do administrador; o aplicativo de notas pede a localização
```

?? "Dava permissão negada, aí pus 777 e funcionou." O que você diz ao colega?
== Funcionou para ele e para qualquer programa ou invasor daquela máquina.
== Veja **quem** precisa e **do quê**: mudar o dono, ou pôr o usuário no grupo. O erro estava certo, e era o aviso.

? A permissão 640 significa que
+ o dono lê e escreve, o grupo só lê, e os outros nada
- todos podem ler
- o grupo pode escrever
- só o root pode ler
= 6 = rw-, 4 = r--, 0 = ---.
? Um programa comum acessa um arquivo
+ pedindo ao núcleo por uma chamada de sistema
- falando direto com o disco
- mudando para o modo núcleo sozinho
- pela internet
= O núcleo confere a permissão antes de atender.
? O isolamento por aplicativo é necessário porque
+ um programa roda com os poderes da pessoa que o abriu
- os usuários não têm senha
- o disco é compartilhado por todos no mundo
- o root não existe mais
= As permissões por usuário não separam os seus próprios programas.
