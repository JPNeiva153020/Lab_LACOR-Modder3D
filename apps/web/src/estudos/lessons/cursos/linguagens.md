mercado: Vagas pedem uma linguagem principal, um banco com SQL e Git. Quem domina uma aprende a segunda em semanas, porque as ideias se repetem e só a escrita muda.
referencias:
- [Pesquisa de desenvolvedores do Stack Overflow, 2026](https://stackoverflow.blog/2026/10/06/the-results-of-the-2026-developer-survey-are-here/): o que as pessoas usam no trabalho.
- [Índice TIOBE](https://www.tiobe.com/tiobe-index/): popularidade medida por buscas, atualizada todo mês.
- Robert Sebesta. **Conceitos de linguagens de programação**. O livro que compara as linguagens por dentro.
- [Exercism](https://exercism.org/): exercícios gratuitos em dezenas de linguagens.

# O que diferencia uma linguagem da outra
Existem milhares de linguagens de programação, e umas vinte respondem por quase todo o mercado. Por que tantas? Porque cada uma nasceu para resolver um incômodo: C queria escrever um sistema operacional sem usar Assembly; JavaScript queria animar páginas; Rust queria a velocidade do C sem seus acidentes.

Para entender qualquer linguagem nova, faça a ela as mesmas cinco perguntas. Elas organizam esta matéria inteira.

## 1. Como o texto vira ação?

O processador só entende instruções numéricas. Alguém precisa traduzir.

- **Compilada para a máquina** (C, C++, Rust, Go): um compilador traduz tudo antes e gera um executável. Roda rápido, mas serve para um tipo de processador e sistema.
- **Interpretada** (Python, PHP, Ruby): outro programa lê o seu código e o executa na hora. Fácil de testar, mais lenta.
- **Máquina virtual** (Java, C#, Kotlin): o compilador gera um código intermediário, que uma máquina virtual executa em qualquer sistema. Durante a execução, as partes mais usadas são traduzidas para código de máquina. Isso se chama **compilação JIT** (*just in time*), e o JavaScript dos navegadores também usa.

```texto
C      programa.c  --compilador-->  executável         --> processador
Java   Main.java   --compilador-->  bytecode  --JVM--> --> processador
Python script.py   -------------->  interpretador      --> processador
```

A divisão não é da linguagem em si, e sim da ferramenta. Existe interpretador de C e compilador de Python.

## 2. Quando os tipos são conferidos?

Na tipagem **estática**, o tipo de cada variável é conhecido antes de rodar, e o compilador recusa a mistura errada. Na **dinâmica**, o erro só aparece quando a linha é executada. Rode e veja: esta função aceita um número e também um texto.

```python rodar
def dobro(x):
    return x * 2

print(dobro(21))
print(dobro("oi"))
```

Dobrar um texto funcionou, porque em Python `"oi" * 2` tem sentido. Era o que se queria? Em Java, uma função que pede número recusaria o texto antes de o programa existir.

A troca é real: tipos estáticos dão mais trabalho no começo e poupam sustos em projetos grandes. Por isso linguagens dinâmicas ganharam tipos opcionais: Python tem anotações, e JavaScript ganhou o TypeScript.

## 3. Quem limpa a memória?

- **Você** (C): pede com `malloc` e devolve com `free`. Controle total, erros graves.
- **Um coletor de lixo** (Python, Java, C#, Go, JavaScript): a linguagem descobre o que não é mais usado e recolhe. Confortável, com pequenas pausas.
- **O compilador** (Rust): regras de posse dizem, antes de rodar, quando cada dado morre.

## 4. Que estilo ela incentiva?

Orientado a objetos, funcional, procedural. Quase todas as modernas misturam estilos. A matéria Paradigmas aprofunda isso.

## 5. Quem anda com ela?

Bibliotecas, documentação, comunidade, vagas. Uma linguagem brilhante sem bibliotecas obriga você a escrever tudo. É o motivo de Python dominar a ciência de dados: não pela velocidade, mas pelo que já está pronto nela.

## O retrato de hoje

Duas medidas respeitadas dão respostas diferentes, porque perguntam coisas diferentes. A pesquisa do Stack Overflow de 2026 perguntou o que as pessoas **usam**: JavaScript lidera, com 62%, seguido de SQL, HTML/CSS e Python, com 58% cada. O índice TIOBE conta **buscas na internet**: em dezembro de 2026, Python está em primeiro, com 22%, seguido de C, Java e C++.

?? O próprio Python é escrito, em sua maior parte, em C. Como uma linguagem pode ser feita com outra?
== O interpretador é um programa como qualquer outro: lê um texto, entende e faz o que ele manda. Pode ser escrito em qualquer linguagem. O primeiro compilador de C, por sua vez, foi escrito com ferramentas anteriores a ele, e depois reescrito em C e compilado pela versão anterior de si mesmo.

? Um programa em Java compilado no Windows roda no Linux sem ser recompilado. Por quê?
+ O bytecode é executado pela máquina virtual, que existe nos dois sistemas
- O Linux traduz os executáveis do Windows na hora em que são abertos nele
- O Java é interpretado direto do texto
- O processador converte as instruções
= O compilador gera um código intermediário igual para todos. Quem muda de um sistema para outro é a JVM.
? Em uma linguagem de tipagem dinâmica, quando aparece o erro de somar um texto com um número?
+ Quando a linha é executada
- Na compilação, sempre
- Ao salvar o arquivo
- Nunca, a soma é permitida
= Se a linha estiver num caminho raro do programa, o erro pode levar meses para aparecer. Por isso os testes pesam mais nessas linguagens.
? O que faz um coletor de lixo?
+ Libera a memória dos dados que o programa não consegue mais alcançar
- Apaga do disco os arquivos temporários que o programa criou enquanto rodava
- Remove do código as funções sem uso
- Fecha programas parados
= Ele segue as referências a partir das variáveis vivas. O que não é alcançado por ninguém pode ser recolhido.

# Python
Criada por Guido van Rossum e lançada em 1991, Python foi feita para ser lida. A ideia central é que se passa mais tempo lendo código do que escrevendo. Hoje é a primeira linguagem de muita gente e a língua franca da ciência de dados e da inteligência artificial.

## O jeito Python

Não há chaves nem ponto e vírgula: o recuo define os blocos. Funções comuns já vêm prontas. O que em outras linguagens toma cinco linhas costuma caber em uma, ainda legível.

```python rodar
notas = {"Ana": 8.5, "Beto": 5.0, "Caio": 9.2, "Duda": 6.1}

aprovados = [nome for nome, n in notas.items() if n >= 6]
print(sorted(aprovados))

media = sum(notas.values()) / len(notas)
print(f"média da turma: {media:.2f}")
```

Duas marcas da linguagem estão aí. A **compreensão de lista**, `[x for x in ... if ...]`, monta uma lista a partir de outra numa frase quase em inglês. E a **f-string**, um texto com `f` na frente, aceita valores entre chaves: `{media:.2f}` mostra com duas casas.

## Funções que recebem funções

```python rodar
equipes = [("Faísca", 55), ("Trovão", 45), ("Cometa", 60)]
equipes.sort(key=lambda e: e[1], reverse=True)
for posicao, (nome, pontos) in enumerate(equipes, 1):
    print(posicao, nome, pontos)
```

O `lambda` é uma função sem nome, escrita no lugar. `enumerate` numera, e os parênteses em `(nome, pontos)` desmontam cada par em duas variáveis.

## Geradores: um valor por vez

Uma função com `yield` devolve um valor, pausa e continua de onde parou. Assim dá para percorrer um arquivo de 50 GB sem carregá-lo na memória, ou uma sequência que nem tem fim.

```python rodar
def pares():
    n = 0
    while True:
        yield n
        n += 2

for p in pares():
    if p > 10:
        break
    print(p)
```

## Onde brilha

- **Dados e IA:** NumPy, pandas, scikit-learn e PyTorch.
- **Automação:** renomear mil arquivos, ler planilhas, baixar páginas.
- **Servidores web:** Django e FastAPI.
- **Ensino e robótica:** o SPIKE Prime e o EV3 rodam MicroPython, uma versão enxuta. É ela que executa os códigos destas aulas.

## Onde sofre

Um laço de contas em Python puro pode ser dezenas de vezes mais lento que em C. O segredo das bibliotecas de dados é que o miolo delas é C, C++ ou Fortran, e o Python só dá as ordens. Na versão tradicional, só uma *thread* executa Python por vez, por causa de uma trava chamada GIL; desde a versão 3.13 existe uma variante sem ela, que vem amadurecendo. Aplicativos de celular também não são seu forte.

## Pegadinha famosa

Um valor padrão é criado **uma vez**, quando a função é definida, e reaproveitado em todas as chamadas.

```python rodar
def guardar(item, lista=[]):
    lista.append(item)
    return lista

print(guardar("a"))
print(guardar("b"))
```

A segunda chamada devolve os dois itens. O certo é usar `lista=None` e criar a lista dentro da função.

?? Por que se diz "não use laço em Python para contas com milhões de números, use NumPy"?
== Em um laço, para cada soma o interpretador descobre o tipo dos valores, procura a operação certa e cria um objeto novo. Com `a + b` do NumPy, uma única ordem dispara um laço em C sobre números vizinhos na memória. O trabalho é o mesmo; o que some é a burocracia por item.

? O que produz [x * x for x in range(4) if x % 2 == 1]?
+ [1, 9]
- [0, 1, 4, 9]
- [1, 4, 9]
- [0, 4]
= Os ímpares de 0 a 3 são 1 e 3. Os quadrados deles são 1 e 9.
? Para que serve um gerador com yield?
+ Produzir valores um por vez, sem guardar todos na memória
- Rodar a função em outro processador
- Gerar números aleatórios
- Impedir que a função seja chamada duas vezes
= A função pausa a cada yield e retoma quando o próximo valor é pedido.
? As bibliotecas de dados em Python são rápidas porque
+ o miolo delas é compilado, em C ou parecido
- o Python é mais rápido que C para números
- elas usam apenas números inteiros
- elas dispensam o processador
= O Python organiza o trabalho e chama código compilado para as contas pesadas.

# JavaScript e TypeScript
JavaScript foi criada em 1995, por Brendan Eich, em cerca de dez dias, para dar vida às páginas do Netscape. Mais de trinta anos depois, é a única linguagem que todos os navegadores executam diretamente, e com o Node.js saiu deles para os servidores. Apesar do nome, não tem parentesco com Java; foi escolha de marketing.

## Objetos soltos e funções em toda parte

Um objeto não precisa de classe: abra chaves e escreva. É daí que vem o **JSON**, o formato em que sistemas do mundo todo trocam dados.

```javascript rodar
const robo = { nome: 'Faísca', sensores: ['cor', 'giro'], peso: 0.9 };
robo.pontos = 55;

const { nome, pontos } = robo;
console.log(`${nome} fez ${pontos} pontos`);
console.log(JSON.stringify(robo));

const pesos = [0.9, 1.4, 1.1];
const leves = pesos.filter((p) => p < 1.2).map((p) => p * 1000);
console.log(leves);
```

`const` impede trocar a variável, `let` permite. O antigo `var` tem regras de escopo confusas; não o use em código novo. `(p) => p < 1.2` é uma **função de seta**.

## Uma fila de tarefas, uma linha de execução

O navegador não pode congelar enquanto espera a internet. Por isso o JavaScript nunca espera parado: ele pede, registra o que fazer quando chegar e segue. Uma só linha de execução trabalha, e as respostas aguardam numa fila. É o **laço de eventos**.

```passos O laço de eventos
código:  console.log(1)   pedir dados   console.log(2)
fila:    (vazia)
tela:    1
> Roda a primeira linha.
---
código:                   pedir dados   console.log(2)
fila:    (vazia)          pedido viajando na rede
tela:    1
> O pedido sai pela rede. O programa não espera.
---
código:                                 console.log(2)
fila:    chegou a resposta
tela:    1 2
> A resposta pode chegar cedo, mas espera a vez: o código atual vai até o fim.
---
código:  (acabou)
fila:    (vazia)
tela:    1 2 dados
> Só agora a resposta sai da fila e é tratada.
```

Hoje se escreve isso com `async` e `await`, que dão cara de sequência a algo que não bloqueia:

```javascript
async function mostrarClima(cidade) {
  const resposta = await fetch(`/api/clima?cidade=${encodeURIComponent(cidade)}`);
  if (!resposta.ok) throw new Error('o servidor recusou');
  const dados = await resposta.json();
  console.log(dados.temperatura);
}
```

## As conversões que assustam

```javascript rodar
console.log('5' + 1, '5' - 1);
console.log('' == 0, '' === 0);
console.log([10, 9, 1].sort());
```

O `+` com texto cola; o `-` converte em número. `==` converte antes de comparar, `===` não: use sempre o de três sinais. E `sort` sem instruções ordena como **texto**, em que "10" vem antes de "9". O certo é `sort((a, b) => a - b)`.

## TypeScript: o mesmo, com tipos

Criada pela Microsoft em 2012, TypeScript é JavaScript mais um sistema de tipos. O navegador não a conhece: os tipos são conferidos e depois **apagados**, sobrando JavaScript comum.

```typescript
interface Robo {
  nome: string;
  peso: number;
  sensores?: string[];
}

function maisLeve(robos: Robo[]): Robo | undefined {
  return [...robos].sort((a, b) => a.peso - b.peso)[0];
}

maisLeve([{ nome: 'Faísca', peso: '0.9' }]);
// Erro antes de rodar: 'string' não serve para 'number'
```

O `?` diz que o campo é opcional, e `Robo | undefined` avisa que a lista pode estar vazia, obrigando quem chama a tratar esse caso. Em projetos com mais de uma pessoa, virou o padrão. Este site é escrito em TypeScript.

## Onde brilha e onde sofre

Interfaces (React, Vue, Angular), servidores com muitas conexões (Node.js) e aplicativos híbridos (React Native, Electron). Sofre em contas pesadas, que travam a única linha de execução, e no peso das dependências: um projeto simples pode baixar centenas de pacotes de terceiros, e cada um é um risco a vigiar.

?? Se um programa fizer um laço de 10 segundos no navegador, por que até os botões param de responder?
== Porque o clique também é um evento na mesma fila. Enquanto o laço não termina, ninguém tira o próximo da fila.
== A saída é dividir o trabalho em pedaços ou usar um *Web Worker*, uma segunda linha de execução. É o que esta página faz para rodar os seus códigos sem travar.

? O que mostra console.log('3' + 4)?
+ 34
- 7
- Erro de tipos
- 3 4
= Se um dos lados é texto, o + junta como texto.
? O que acontece com os tipos do TypeScript quando o programa roda no navegador?
+ Já não existem; foram conferidos e apagados na compilação
- O navegador os confere a cada chamada
- Viram comentários
- Deixam o programa mais lento
= O resultado é JavaScript puro. Por isso dados vindos de fora ainda precisam ser validados durante a execução.
? Por que se recomenda === em vez de ==?
+ Porque === compara sem converter os tipos
- Porque == só funciona com textos
- Porque === é mais curto
- Porque == altera as variáveis
= As conversões do == produzem surpresas, como '' == 0 ser verdadeiro.

# Java
Lançada pela Sun em 1995 com o lema "escreva uma vez, rode em qualquer lugar", Java sustenta bancos, governos, companhias aéreas e boa parte dos sistemas internos das grandes empresas. É a linguagem mais comum nas disciplinas de orientação a objetos no Brasil.

## Tudo mora em uma classe

```java rodar
public class Main {
    static double media(int[] notas) {
        int soma = 0;
        for (int n : notas) {
            soma += n;
        }
        return (double) soma / notas.length;
    }

    public static void main(String[] args) {
        int[] notas = {7, 9, 6};
        System.out.println("Média: " + media(notas));
    }
}
```

Leia as partes. Todo programa começa no método `main`. Cada variável declara seu tipo. `(double) soma` converte antes de dividir; sem isso, a divisão entre inteiros jogaria as casas decimais fora. É mais texto que em Python, e a intenção é essa: em um sistema com 2 milhões de linhas e 200 pessoas, a clareza vale mais que a concisão.

## Objetos e contratos

```java
interface Sensor {
    double ler();
}

class Ultrassom implements Sensor {
    private final int porta;

    Ultrassom(int porta) {
        this.porta = porta;
    }

    @Override
    public double ler() {
        return Hardware.distancia(porta);
    }
}
```

A **interface** é um contrato: diz o que um sensor sabe fazer, não como. `private` esconde a porta de quem está fora, `final` impede que mude. Um robô que recebe um `Sensor` aceita qualquer um que cumpra o contrato, inclusive um falso, usado nos testes.

## Java moderno

A imagem de linguagem verbosa vem dos anos 2000. As versões recentes têm `var` para deduzir o tipo, **records** para classes que só carregam dados e **streams** para processar coleções:

```java
record Aluno(String nome, double nota) {}

List<String> aprovados = alunos.stream()
    .filter(a -> a.nota() >= 6)
    .map(Aluno::nome)
    .sorted()
    .toList();
```

O `record` de uma linha substitui umas quarenta: construtor, leitura dos campos, comparação e texto.

## A máquina virtual

A JVM é o maior patrimônio do Java. Ela observa o programa enquanto roda, descobre os trechos quentes e os traduz para código de máquina otimizado. Por isso um servidor Java começa mais devagar e, minutos depois, chega perto de C++. Outras linguagens aproveitam a mesma máquina: Kotlin, Scala e Clojure.

## A pegadinha do igual

Entre objetos, `==` pergunta "são o mesmo objeto na memória?". Para comparar o conteúdo de textos, use `equals`.

```java rodar
public class Main {
    public static void main(String[] args) {
        String digitado = "lacor";
        System.out.println(digitado.equals("lacor"));
        System.out.println(digitado.toUpperCase().equals("LACOR"));
        int x = 7;
        System.out.println(x / 2 + " e " + x / 2.0);
    }
}
```

## Onde brilha

Servidores corporativos com **Spring Boot**, processamento de grandes volumes (Hadoop, Kafka e Spark nasceram na JVM) e aplicativos Android mais antigos. Sofre em programas pequenos e rápidos, em que o tempo de partida pesa, e consome mais memória que as linguagens compiladas para a máquina.

?? Uma aplicação Java fica lenta por meio segundo de vez em quando, sem motivo aparente. Que parte da JVM você investigaria primeiro?
== O coletor de lixo. Quando a memória reservada está quase cheia, ele trabalha mais e pode pausar o programa. Olhe o registro do coletor e veja se há objetos demais sendo criados ou guardados sem necessidade.
== Coletores modernos, como o ZGC, foram feitos para manter essas pausas abaixo de um milissegundo.

? Em Java, o que resulta de 9 / 2 entre dois inteiros?
+ 4
- 4.5
- 5
- Um erro de compilação
= A divisão entre inteiros descarta as casas decimais. Com 9 / 2.0 o resultado é 4.5.
? Como comparar o conteúdo de dois textos em Java?
+ a.equals(b)
- a == b
- a = b
- a.compare = b
= == compara se são o mesmo objeto. Às vezes dá certo por acaso, o que torna o erro difícil de achar.
? O que é uma interface em Java?
+ Um contrato com os métodos que uma classe se compromete a ter
- A janela do programa
- Uma classe pronta que só pode ser usada uma vez no programa
- Um arquivo de configuração
= Quem usa a interface não precisa conhecer a classe concreta, o que permite trocar uma pela outra.

# C
Dennis Ritchie criou C por volta de 1972 para reescrever o Unix. Meio século depois, ela está no núcleo do Linux, do Windows e do macOS, no interpretador do Python, no micro-ondas e na placa do seu robô. Aprender C é aprender como o computador funciona.

## Perto da máquina

C tem poucas palavras e quase nenhuma mágica. Cada linha corresponde a poucas instruções do processador, e você enxerga a memória.

```c rodar
#include <stdio.h>

int maior(int v[], int n) {
    int m = v[0];
    for (int i = 1; i < n; i++) {
        if (v[i] > m) {
            m = v[i];
        }
    }
    return m;
}

int main() {
    int leituras[5] = {12, 48, 7, 33, 21};
    printf("maior: %d\n", maior(leituras, 5));
    return 0;
}
```

O vetor não sabe o próprio tamanho, por isso passamos o `n` junto. `%d` no `printf` é o lugar onde entra um inteiro; `%f` serve para reais, `%s` para textos, `%c` para uma letra.

## Ponteiros

Um **ponteiro** é uma variável que guarda um endereço. `&x` significa "o endereço de x"; `*p` significa "o que está no endereço p". Imagine um papel com o número de uma casa: copiar o papel é barato, e quem tem o papel pode ir lá e mexer na casa.

```c rodar
#include <stdio.h>

void trocar(int *a, int *b) {
    int reserva = *a;
    *a = *b;
    *b = reserva;
}

int main() {
    int x = 3, y = 8;
    trocar(&x, &y);
    printf("x = %d, y = %d\n", x, y);
    return 0;
}
```

Sem ponteiros, a função receberia cópias, trocaria as cópias e nada mudaria lá fora. É por isso que o `scanf`, que lê do teclado, pede `&idade`: ele precisa saber onde guardar.

## Memória na mão

Variáveis locais vivem na **pilha** e somem no fim da função. Para algo maior ou que dure mais, pede-se espaço no **heap**, e quem pede devolve.

```c
int *v = malloc(1000 * sizeof(int));
if (v == NULL) {
    return 1;              // não havia memória
}
v[0] = 42;
free(v);                   // devolve
v = NULL;                  // evita usar por engano
```

Três acidentes clássicos nascem aqui: esquecer o `free` (vazamento), usar depois do `free` (dados corrompidos) e liberar duas vezes. O compilador não avisa.

## O que dá errado e ninguém conta

Escrever na posição 10 de um vetor de 5 não gera erro. O programa grava em cima do que estiver ali: outra variável ou o endereço de retorno da função. A linguagem chama isso de **comportamento indefinido**: qualquer coisa pode acontecer, até parecer que funciona. Boa parte das falhas de segurança mais graves da história começou assim, no chamado estouro de *buffer*.

Compile sempre com os avisos ligados (`gcc -Wall -Wextra`) e, nos testes, com `-fsanitize=address`, que acusa esses acessos na hora.

## Onde brilha

Sistemas operacionais, *drivers*, bancos de dados (SQLite, PostgreSQL), microcontroladores e a base de quase todas as outras linguagens. A linguagem do Arduino é C++ com uma biblioteca simpática por cima. Evite C para sites e sistemas comerciais: o risco não compensa.

?? `int v[5]; int *p = v; p = p + 2;` Para onde p aponta?
== Para `v[2]`. Somar 2 a um ponteiro anda 2 **itens**, não 2 bytes: com `int` de 4 bytes, o endereço aumenta 8. E `v[2]` é, por definição, só outra forma de escrever `*(v + 2)`.

? Em C, o que significa *p quando p é um ponteiro para inteiro?
+ O inteiro guardado no endereço que p contém
- O endereço da variável p
- O dobro de p
- O tamanho de p em bytes
= O asterisco segue o ponteiro até o valor. O endereço de uma variável se obtém com &.
? O que acontece ao gravar em v[7] num vetor declarado como int v[5]?
+ O comportamento é indefinido: pode corromper outros dados sem aviso
- O vetor cresce até 8 posições
- O programa sempre para com uma mensagem que mostra a linha do erro
- O valor vai para v[4]
= C não confere limites durante a execução. O erro pode aparecer bem longe da causa.
? Por que uma função que troca dois valores em C recebe ponteiros?
+ Porque os parâmetros são cópias; com o endereço ela altera os originais
- Porque ponteiros são mais rápidos que inteiros
- Porque em C uma função só pode receber endereços, e nunca valores comuns
- Para evitar o uso da pilha
= A cópia do endereço ainda leva ao lugar certo, e é lá que a troca acontece.

# C++
Bjarne Stroustrup começou em 1979 o que chamava de "C com classes". A ideia que guia C++ até hoje: dar ferramentas de alto nível **sem cobrar por elas** na execução. Você só paga pelo que usa. É a linguagem dos jogos grandes, dos navegadores, dos programas de edição de vídeo e do ROS, a base da robótica profissional.

## Por cima de C

Quase todo programa em C também é válido em C++, mas programar bem nas duas é diferente. Em C++ moderno raramente se escreve `malloc`, ponteiro cru ou vetor de tamanho fixo.

```cpp
#include <algorithm>
#include <iostream>
#include <vector>

int main() {
    std::vector<int> v = {29, 10, 14, 37, 13};
    std::sort(v.begin(), v.end());

    for (int x : v) {
        std::cout << x << ' ';
    }
    std::cout << "\nmaior: " << v.back() << '\n';
}
```

`std::vector` é o vetor que cresce, e devolve a memória sozinho ao fim do bloco. `std::sort` faz parte da **biblioteca padrão**, que traz também mapas, conjuntos, filas e dezenas de algoritmos muito otimizados.

## A grande ideia: RAII

O nome é feio (*resource acquisition is initialization*), a ideia é linda. Um objeto **pega** um recurso ao nascer, no construtor, e o **devolve** ao morrer, no destrutor. Como C++ garante que o destrutor roda quando a variável sai do bloco, mesmo se houver um erro no meio, é impossível esquecer de devolver.

```cpp
void salvar(const Pista& pista) {
    std::ofstream arquivo("pista.txt");   // abre
    std::lock_guard trava(mutex_pista);   // tranca
    arquivo << pista.texto();
}   // destranca e fecha aqui, sempre
```

Com a memória, quem faz isso são os **ponteiros inteligentes**. `std::unique_ptr` tem um único dono e libera quando ele morre. `std::shared_ptr` conta quantos donos existem e libera quando o último sai.

## Modelos: um código, vários tipos

```cpp
template <typename T>
T maior(T a, T b) {
    return a > b ? a : b;
}

maior(3, 8);        // gera uma versão para int
maior(2.5, 1.0);    // e outra para double
```

O compilador escreve uma versão para cada tipo usado. Diferente do Java, não há custo algum durante a execução. O preço é a compilação lenta e mensagens de erro quilométricas.

## Sem coletor de lixo: quando importa

Um jogo a 60 quadros por segundo tem 16 milissegundos por quadro. Uma pausa de 20 do coletor é um engasgo visível. Num robô que corrige a rota mil vezes por segundo, seria uma batida. C++ não tem essas pausas, e essa previsibilidade vale tanto quanto a velocidade.

## O lado difícil

C++ acumulou quarenta anos de recursos sem retirar quase nenhum. Há várias formas de iniciar uma variável, e todos os perigos de C continuam lá para quem os procurar. Equipes combinam um subconjunto e o seguem à risca. Para começar, fique com `vector`, `string`, `unique_ptr`, `const` e referências (`&`).

```texto
passar por valor        f(Pista p)          copia tudo
passar por referência   f(Pista& p)         usa o original, pode alterar
referência constante    f(const Pista& p)   usa o original, só leitura
```

A terceira é a escolha padrão para objetos grandes que você só quer ler.

?? Dois objetos guardam `shared_ptr` um para o outro, e ninguém mais os usa. O que acontece?
== Nada, e esse é o problema. Cada um mantém a contagem do outro em 1, então nenhum é liberado: um ciclo que vaza memória.
== A saída é o `std::weak_ptr`, que observa sem contar. Em geral, o pai tem posse do filho, e o filho apenas observa o pai.

? O que é RAII em C++?
+ O objeto pega o recurso ao ser criado e o devolve ao ser destruído
- Um coletor de lixo opcional
- O coletor de lixo devolve o recurso quando a memória está acabando
- Um tipo de herança múltipla
= Como o destrutor roda ao sair do bloco, mesmo com erro, o recurso nunca fica preso.
? Qual é a melhor forma de passar um objeto grande que a função só vai ler?
+ Por referência constante
- Por valor
- Por ponteiro obtido com malloc
- Por variável global
= Não copia e garante que a função não altera o original.
? Por que jogos e robôs costumam preferir C++ a linguagens com coletor de lixo?
+ Porque o tempo de resposta é previsível, sem pausas do coletor
- Porque os programas ficam mais curtos e fáceis de escrever
- Porque C++ impede erros de memória
- Porque só C++ desenha em 3D
= A velocidade média conta, mas uma pausa na hora errada é o que estraga a experiência ou o controle.

# C# e a plataforma .NET
A Microsoft lançou C# (lê-se "cê charp") no ano 2000, sob a liderança de Anders Hejlsberg, que mais tarde criaria também o TypeScript. Começou parecida com Java e seguiu caminho próprio. Hoje é gratuita, de código aberto, e roda em Windows, Linux e macOS.

## Um Java que não parou

```csharp
var alunos = new List<Aluno>
{
    new("Ana", 8.5),
    new("Beto", 5.0),
    new("Caio", 9.2),
};

var aprovados = alunos
    .Where(a => a.Nota >= 6)
    .OrderByDescending(a => a.Nota)
    .Select(a => a.Nome);

foreach (var nome in aprovados)
{
    Console.WriteLine(nome);
}

record Aluno(string Nome, double Nota);
```

Mostra Caio e Ana. Repare que não há classe nem `Main` em volta: programas pequenos podem começar direto na primeira linha.

## LINQ: perguntas aos dados

`Where`, `OrderBy` e `Select` fazem parte do **LINQ**, a marca registrada da linguagem. A mesma pergunta funciona sobre uma lista na memória, um arquivo XML ou um banco de dados. No último caso, com o Entity Framework, a biblioteca **traduz a expressão para SQL** e só busca as linhas necessárias.

Um cuidado: a consulta é preguiçosa. Nada acontece na linha em que ela é escrita; só roda quando alguém percorre o resultado. Se percorrer duas vezes, roda duas vezes.

## Propriedades e nulos

```csharp
class Robo
{
    public required string Nome { get; init; }
    public int Pontos { get; private set; }
    public string? Patrocinador { get; set; }

    public void Marcar(int p) => Pontos += p;
}

int tamanho = robo.Patrocinador?.Length ?? 0;
```

Uma **propriedade** parece um campo para quem usa, mas permite controlar leitura e escrita: aqui, todos leem os pontos e só a própria classe altera. O `?` em `string?` declara que pode não haver valor, e o compilador avisa se você usar sem conferir. `?.` só continua se houver valor, e `??` diz o que usar quando não há. São defesas contra a referência nula, que seu inventor, Tony Hoare, chamou de "erro de um bilhão de dólares".

## async e await nasceram aqui

A forma de escrever código que espera sem bloquear, hoje presente em JavaScript, Python e Rust, ficou popular com C# em 2012.

```csharp
async Task<string> BaixarAsync(HttpClient http, string url)
{
    using var resposta = await http.GetAsync(url);
    resposta.EnsureSuccessStatusCode();
    return await resposta.Content.ReadAsStringAsync();
}
```

Enquanto espera a rede, a *thread* volta para o grupo e atende outra pessoa. Assim um servidor cuida de milhares de conexões com poucas dezenas de *threads*.

## Onde brilha

- **Jogos com Unity:** o motor mais usado em jogos independentes e de celular. É a porta de entrada mais divertida.
- **Sistemas de empresas:** ASP.NET Core nos servidores, muito comum em indústrias, saúde e governo.
- **Programas para Windows.**

A parte da linguagem que mais se confunde é a diferença entre `class` e `struct`. A classe é uma **referência**: copiar a variável dá dois nomes ao mesmo objeto. A struct é um **valor**: copiar duplica o conteúdo. No Unity, a posição é uma struct, e por isso alterar uma cópia dela não move o objeto.

?? Por que uma consulta LINQ percorrida duas vezes sobre um banco pode deixar um site lento?
== Porque são duas idas ao banco, com o mesmo SQL. Se você precisa dos resultados mais de uma vez, guarde-os com `ToList()`, que executa na hora e mantém a lista na memória.
== O inverso também é erro: chamar `ToList()` cedo demais traz a tabela inteira e filtra no servidor de aplicação.

? O que significa robo?.Nome em C#?
+ Lê o nome se robo não for nulo; senão, dá nulo
- Pergunta se o robô tem nome
- Lança um erro se robo for nulo
- Cria um robô novo se não existir
= O operador ?. interrompe a cadeia ao encontrar nulo, sem derrubar o programa.
? Uma consulta LINQ é executada quando
+ alguém percorre o resultado
- a linha com Where é lida
- o programa é compilado
- a variável é declarada
= Ela é preguiçosa. Chamar ToList() força a execução naquele ponto.
? Qual é a diferença entre class e struct em C#?
+ class é copiada por referência; struct, por valor
- class guarda só números; struct guarda só textos
- class só existe no Windows
- Nenhuma, são sinônimos
= Copiar uma variável de classe cria um segundo nome para o mesmo objeto. Copiar uma struct duplica os dados.

# Go
Em 2007, três veteranos do Google (Robert Griesemer, Rob Pike e Ken Thompson, este um dos criadores do Unix) estavam cansados de esperar a compilação de C++. Criaram Go, lançada em 2009, com uma obsessão: simplicidade. A especificação inteira se lê numa tarde.

## Pequena de propósito

```go
package main

import "fmt"

type Robo struct {
	Nome   string
	Pontos int
}

func (r *Robo) Marcar(p int) {
	r.Pontos += p
}

func main() {
	r := Robo{Nome: "Faísca"}
	r.Marcar(55)
	fmt.Println(r.Nome, r.Pontos)
}
```

Não há classes nem herança: há **structs** com métodos ao lado. `:=` declara deduzindo o tipo. Só existe um laço, o `for`, que faz todos os papéis. Uma variável sem uso não compila. Até a formatação é decidida: a ferramenta `gofmt` arruma o código, e a discussão sobre espaços acaba.

## Erros são valores

Go não tem `try` nem `catch`. A função devolve o resultado **e** o erro, e quem chama decide ali mesmo.

```go
dados, err := os.ReadFile("pista.json")
if err != nil {
	return fmt.Errorf("lendo a pista: %w", err)
}
```

Isso se repete muito, e é a crítica mais comum à linguagem. Quem defende responde que, ao ler o código, você vê cada ponto que pode falhar e o que acontece ali.

## Goroutines: o motivo da fama

Pôr `go` antes de uma chamada faz a função rodar ao mesmo tempo que o resto. Uma *goroutine* começa com poucos kilobytes, contra cerca de um megabyte de uma *thread* do sistema, então um programa pode ter centenas de milhares.

Para conversarem, elas usam **canais**, tubos por onde um lado envia e o outro recebe. O lema da linguagem: não se comunique dividindo memória; divida memória se comunicando.

```go
func buscar(url string, saida chan<- string) {
	resp, err := http.Get(url)
	if err != nil {
		saida <- url + ": falhou"
		return
	}
	defer resp.Body.Close()
	saida <- url + ": " + resp.Status
}

func main() {
	urls := []string{"https://a.exemplo", "https://b.exemplo", "https://c.exemplo"}
	saida := make(chan string)
	for _, u := range urls {
		go buscar(u, saida)
	}
	for range urls {
		fmt.Println(<-saida)
	}
}
```

```passos Três buscas ao mesmo tempo
main     | dispara a, b, c
buscar a | ======
buscar b | ===
buscar c | =========
canal    |
> As três começam juntas. O main espera no canal.
---
main     | recebe "b: 200 OK"
buscar a | ======
buscar b | === fim
buscar c | =========
> A mais rápida responde primeiro, seja qual for a ordem do disparo.
---
main     | recebe "a: 200 OK"
buscar a | ====== fim
buscar c | =========
> O main recebe a segunda.
---
main     | recebe "c: 200 OK" e termina
buscar c | ========= fim
> O tempo total foi o da mais lenta, e não a soma das três.
```

`defer` marca algo para o fim da função, aconteça o que acontecer. Aqui, fechar a conexão.

## Onde brilha

Serviços de rede e ferramentas de infraestrutura. Docker, Kubernetes, Terraform e Prometheus são escritos em Go. O resultado da compilação é **um único arquivo**, sem dependências: copie para o servidor e rode. Tem coletor de lixo, com pausas muito curtas. Sofre em interfaces gráficas, ciência de dados e onde se quer extrair o último ciclo do processador.

?? No exemplo das três buscas, o que aconteceria se o main recebesse do canal quatro vezes?
== Na quarta, ele esperaria por alguém que nunca vai enviar. Go percebe que todas as goroutines estão paradas e encerra com "all goroutines are asleep - deadlock!".
== Se houvesse outra goroutine ativa, não haveria aviso: aquela ficaria presa para sempre. É o vazamento de goroutines, o primo moderno do vazamento de memória.

? Como Go trata falhas esperadas, como um arquivo que não existe?
+ A função devolve um valor de erro, que deve ser verificado
- Com try e catch
- Lança uma exceção, que precisa ser capturada com try e catch
- Ignorando e devolvendo zero
= O erro é um segundo valor de retorno. Quem chama compara com nil e decide.
? Para que serve um canal (chan) em Go?
+ Passar valores entre goroutines com segurança
- Abrir uma conexão de rede
- Guardar constantes
- Declarar uma classe
= Um lado envia e o outro recebe. A troca também sincroniza os dois.
? Por que é fácil instalar num servidor um programa escrito em Go?
+ A compilação gera um único executável, sem dependências externas
- Ele roda no navegador do servidor
- O servidor recompila o texto sozinho
- Todo servidor já vem com o interpretador de Go instalado nele
= Não é preciso instalar interpretador, máquina virtual nem bibliotecas.

# Rust
Microsoft e Google já relataram, cada um sobre seus produtos, que cerca de 70% das falhas graves de segurança vinham de erros de memória em C e C++. Rust, que começou como projeto pessoal de Graydon Hoare e foi adotado pela Mozilla, propõe algo que parecia impossível: a velocidade de C, sem coletor de lixo e sem esses erros. Em dezembro de 2026 alcançou a 9ª posição do TIOBE, a melhor de sua história.

## Posse: cada dado tem um dono

São três regras, conferidas **antes** de o programa rodar:

1. Cada valor tem exatamente um dono.
2. Quando o dono sai de cena, o valor é liberado.
3. Passar o valor adiante transfere a posse.

```rust
fn main() {
    let a = String::from("pista");
    let b = a;              // a posse passou para b
    println!("{b}");
    // println!("{a}");     // não compila: a não é mais dono
}
```

Em C, `a` e `b` apontariam para o mesmo lugar, e liberar os dois seria um desastre. Rust recusa o programa.

## Empréstimo: usar sem ser dono

Entregar a posse para toda função seria um incômodo. Por isso existe o **empréstimo**, com `&`.

```rust
fn tamanho(texto: &String) -> usize {
    texto.len()
}

fn acrescentar(texto: &mut String) {
    texto.push_str(" 2");
}
```

E uma regra de ouro: ao mesmo tempo, ou **muitos leitores**, ou **um único escritor**. Nunca os dois. É como um documento: dez pessoas podem ler juntas, mas, se alguém vai reescrever, os outros esperam. Isso elimina uma categoria inteira de erros, inclusive as disputas entre *threads*.

## Sem nulo, sem exceção

Se um valor pode faltar, o tipo diz isso. `Option` é `Some(valor)` ou `None`; `Result` é `Ok(valor)` ou `Err(erro)`. O compilador obriga a tratar os dois lados.

```rust
fn dividir(a: f64, b: f64) -> Option<f64> {
    if b == 0.0 { None } else { Some(a / b) }
}

match dividir(10.0, 4.0) {
    Some(r) => println!("deu {r}"),
    None => println!("não dá para dividir por zero"),
}
```

O `match` precisa cobrir **todos** os casos. Se amanhã você criar mais uma possibilidade, o compilador aponta cada lugar que esqueceu dela. Para passar o erro adiante basta um `?` no fim da chamada.

## Brigar com o compilador

No começo, o programa simplesmente não compila, e as mensagens falam em *borrow checker*. A dica: leia-as inteiras. São das melhores que existem, e quase sempre sugerem o conserto. O ditado da comunidade é "se compila, funciona". Exagero, já que a lógica ainda pode estar errada, mas com um fundo de verdade.

O preço é a curva de aprendizado e a compilação demorada. O ganho aparece depois: menos noites atrás de um erro que só acontece uma vez por mês.

## Onde brilha

Partes do núcleo do Linux, do Windows e do Android, navegadores, bancos de dados, WebAssembly e ferramentas de linha de comando. Também em embarcados, onde não há espaço para um coletor de lixo. Para um site comum ou um protótipo, costuma ser mais rigor do que o problema pede.

?? Por que "muitos leitores ou um escritor" também evita erro em programa de uma só thread?
== Imagine percorrer uma lista e, no meio, acrescentar itens a ela. Se faltar espaço, a lista muda de lugar na memória, e quem a percorria passa a ler lixo. Em C++ isso compila.
== Em Rust, o laço está lendo a lista, então ninguém pode alterá-la. O programa nem compila.

? Em Rust, o que acontece após let b = a, se a é um String?
+ A posse passa para b, e a não pode mais ser usado
- a e b dividem o mesmo texto livremente
- O texto é copiado por inteiro
- O programa falha ao rodar
= A transferência é conferida na compilação. Para ter duas cópias de verdade, escreve-se a.clone().
? Como Rust representa um valor que pode não existir?
+ Com Option, que é Some ou None
- Com null
- Com o número zero
- Com uma exceção
= O tipo avisa, e o compilador exige que o caso None seja tratado.
? Qual combinação de empréstimos Rust aceita ao mesmo tempo para o mesmo dado?
+ Vários de leitura
- Dois de escrita
- Um de escrita e um de leitura
- Um de escrita e vários de leitura
= Ou muitos leitores, ou um único escritor. Assim ninguém lê algo que está sendo mudado.

# PHP e Ruby
Duas linguagens dos anos 1990 que moldaram a web. Saem pouco nas manchetes, e continuam pagando muitas contas: a maior parte dos sites do mundo cujo código de servidor se conhece usa PHP, sobretudo por causa do WordPress.

## PHP: página com programa dentro

Rasmus Lerdorf criou PHP em 1994 para acompanhar as visitas ao seu currículo. A ideia era simples: escrever HTML e, no meio dele, abrir um trecho que o **servidor** executa antes de enviar.

```php
<?php
$equipes = ['Faísca' => 55, 'Cometa' => 60, 'Trovão' => 45];
arsort($equipes);
?>
<ol>
<?php foreach ($equipes as $nome => $pontos): ?>
  <li><?= htmlspecialchars($nome) ?>: <?= $pontos ?></li>
<?php endforeach; ?>
</ol>
```

Quem visita recebe só a lista pronta; o código nunca sai do servidor. Toda variável começa com `$`, e o mesmo tipo `array` serve de lista e de dicionário.

```passos O caminho de um pedido
navegador                      servidor
   |  GET /placar.php  ------>  |
> A pessoa pede a página.
---
navegador                      servidor
   |                            |  PHP roda placar.php
   |                            |  consulta o banco
> O servidor executa o programa do começo ao fim, só para esse pedido.
---
navegador                      servidor
   |  <------  HTML pronto      |
> Volta texto HTML. Nenhuma linha de PHP vai junto.
---
navegador                      servidor
   |                            |  (memória limpa)
> O pedido acaba e tudo é esquecido. O próximo começa do zero.
```

Esse "nasce, responde e morre" é a grande simplicidade do PHP: um erro num pedido não contamina o seguinte, e não há memória para vazar por semanas.

## O PHP de hoje

A fama ruim vem de códigos antigos, com SQL montado por colagem de texto e funções de nomes inconsistentes. A linguagem mudou bastante: tem tipos declarados, enumerações, classes somente leitura e desempenho muito maior desde a versão 7. Os sistemas novos usam o **Laravel** ou o **Symfony**.

```php
final readonly class Aluno
{
    public function __construct(
        public string $nome,
        public float $nota,
    ) {}

    public function aprovado(): bool
    {
        return $this->nota >= 6;
    }
}
```

Dois cuidados que não envelhecem. Use sempre **consultas preparadas** ao falar com o banco, para que o texto digitado nunca vire comando. E passe o que vem da pessoa por `htmlspecialchars` antes de mostrar.

## Ruby: feita para a felicidade

Yukihiro Matsumoto, o Matz, lançou Ruby em 1995 com um objetivo raro: deixar quem programa feliz. Tudo é objeto, até os números, e o código tenta parecer uma frase.

```ruby
notas = { ana: 8.5, beto: 5.0, caio: 9.2 }

aprovados = notas.select { |_, nota| nota >= 6 }
aprovados.each { |nome, nota| puts "#{nome}: #{nota}" }

3.times { puts "Robótica!" }
puts "pista".reverse.upcase unless notas.empty?
```

Os trechos entre chaves são **blocos**, pedaços de código que se entregam a um método. `3.times` e `unless` ("a menos que") mostram o espírito.

O que levou Ruby ao mundo foi o **Ruby on Rails**, de 2004. Ele espalhou uma ideia que quase todos copiaram: **convenção em vez de configuração**. Se a classe se chama `Aluno`, a tabela se chama `alunos`, e ninguém precisa escrever isso em lugar nenhum. GitHub, Shopify e Airbnb começaram com ele.

## Vale aprender?

PHP: sim, para trabalhar com sites de pequenas e médias empresas, lojas virtuais e WordPress, com hospedagem barata e muitos trabalhos avulsos. Ruby: há menos vagas, mas o Rails ainda é um dos jeitos mais rápidos de uma pessoa sozinha pôr um produto no ar.

?? Uma loja em PHP mostra o nome do cliente com `<?= $nome ?>`, sem mais nada. Alguém se cadastra com o nome `<script>…</script>`. E agora?
== O navegador de quem abrir a página executa o que está no nome, como se fosse da loja: rouba a sessão, troca o conteúdo. É o ataque chamado XSS.
== `htmlspecialchars($nome)` troca `<` por `&lt;`, e o texto aparece na tela em vez de rodar. O Laravel faz isso sozinho nas suas páginas.

? Onde o código PHP de um site é executado?
+ No servidor, antes de a página ser enviada
- No navegador de quem visita
- No roteador
- Metade em cada lado
= O visitante recebe apenas o resultado, geralmente HTML.
? O que quer dizer "convenção em vez de configuração", no Rails?
+ Seguindo nomes combinados, as partes se ligam sem precisar declarar
- Não é permitido configurar nada
- As configurações ficam no banco
- Cada projeto descreve todas as suas regras em um arquivo próprio
= A classe Aluno já procura a tabela alunos. Só se configura o que foge do costume.
? Para que serve htmlspecialchars ao mostrar um texto digitado pelo usuário?
+ Evita que o texto seja executado como parte da página
- Corrige a ortografia
- Acelera a página
- Deixa o texto em letras maiúsculas antes de guardar
= Os sinais de HTML viram texto comum, o que bloqueia a injeção de scripts.

# Kotlin e Swift
Para criar aplicativos de celular nativos, há duas plataformas e duas linguagens. **Kotlin** é a escolha do Google para Android desde 2019. **Swift** é a da Apple para iPhone, iPad e Mac. Nasceram perto uma da outra, em 2011 e 2014, e são tão parecidas que aprender uma é meio caminho para a outra.

## Lado a lado

```kotlin
data class Aluno(val nome: String, val nota: Double)

fun aprovados(turma: List<Aluno>): List<String> =
    turma.filter { it.nota >= 6 }
         .sortedByDescending { it.nota }
         .map { it.nome }
```

```swift
struct Aluno {
    let nome: String
    let nota: Double
}

func aprovados(_ turma: [Aluno]) -> [String] {
    turma.filter { $0.nota >= 6 }
         .sorted { $0.nota > $1.nota }
         .map { $0.nome }
}
```

As duas deduzem tipos, preferem valores que não mudam (`val` e `let`) e tratam funções como valores. `it`, em Kotlin, e `$0`, em Swift, são o item da vez.

## O nulo sob controle

As duas atacam o mesmo problema: usar algo que não existe. Um `String` comum **nunca** é nulo. Se puder faltar, o tipo ganha uma interrogação, e o compilador não deixa usar sem conferir.

| Ideia | Kotlin | Swift |
|---|---|---|
| Pode não existir | `String?` | `String?` |
| Continuar só se existir | `nome?.length` | `nome?.count` |
| Valor de reserva | `nome ?: "sem nome"` | `nome ?? "sem nome"` |
| Usar se existir | `nome?.let { ... }` | `if let nome { ... }` |
| "Eu garanto" (perigoso) | `nome!!` | `nome!` |

A última linha derruba o aplicativo se você estiver errado. Trate cada `!` como um alerta na revisão do código.

## Telas que se descrevem

O jeito antigo de fazer telas era dar ordens: ache o texto, mude o valor, esconda o botão. O atual é **declarativo**: você descreve como a tela deve ser para cada estado, e ela se atualiza quando o estado muda. No Android é o Jetpack Compose; na Apple, o SwiftUI.

```swift
struct Contador: View {
    @State private var pontos = 0

    var body: some View {
        VStack {
            Text("Pontos: \(pontos)")
            Button("Marcar") { pontos += 5 }
        }
    }
}
```

Não há nenhuma linha dizendo "atualize o texto". A tela é uma função do estado. É a mesma ideia do React na web.

## Diferenças que importam

- **Kotlin** roda na JVM e conversa com qualquer biblioteca Java. Uma empresa pode adotá-la arquivo por arquivo. Também é usada em servidores, e o Kotlin Multiplatform permite dividir a lógica entre Android e iOS.
- **Swift** é compilada para a máquina. Em vez de coletor de lixo, conta referências (ARC): cada objeto sabe quantos apontam para ele e some quando chega a zero. Dois objetos que se apontam nunca somem, e aí se usa uma referência `weak`.
- Em Swift, `struct` é valor, copiada ao ser passada, e é a escolha padrão. `class` é referência.

## Nativo ou multiplataforma?

Um aplicativo nativo usa tudo o que o aparelho oferece, com o melhor desempenho, e custa dois projetos. **Flutter** (com a linguagem Dart) e **React Native** (com JavaScript) fazem os dois com um código só. Para um formulário, uma loja ou uma rede social, costumam bastar. Para câmera avançada, realidade aumentada ou jogos, o nativo ainda compensa.

Um detalhe prático: publicar para iPhone exige um Mac e uma conta paga de desenvolvedor. Para Android, qualquer computador serve.

?? Num aplicativo, a tela guarda uma função que usa a própria tela, e a função fica guardada na tela. Em Swift, o que acontece ao fechá-la?
== Ela continua na memória. A tela segura a função, a função segura a tela, e a contagem de nenhuma chega a zero. Escreve-se `[weak self]` na função para quebrar o ciclo.
== Em Kotlin, o coletor de lixo percebe que ninguém de fora alcança o par e recolhe os dois.

? Em Kotlin, val nome: String? significa que
+ nome pode não ter valor, e o compilador exige conferir antes de usar
- nome é uma pergunta
- nome pode mudar de tipo durante a execução, como em Python ou JavaScript
- nome é sempre nulo
= A interrogação faz parte do tipo. Sem ela, o valor nunca é nulo.
? O que é uma interface declarativa?
+ Descreve-se a tela para cada estado, e ela se atualiza quando o estado muda
- O programador escreve, passo a passo, como alterar cada elemento desenhado na tela
- A tela é desenhada num editor e nunca muda
- Uma tela que só mostra texto
= Compose, SwiftUI e React seguem essa ideia. Ela evita telas que ficam desatualizadas por esquecimento.
? Como Swift decide quando liberar um objeto?
+ Conta quantas referências apontam para ele e libera ao chegar a zero
- Espera um coletor passar de tempos em tempos e apagar o que não é mais usado
- O programador chama free
- Libera tudo ao fechar o aplicativo
= É o ARC. A desvantagem é o ciclo entre dois objetos, resolvido com referências fracas.

# SQL, R e as linguagens de dados
Nem toda linguagem serve para fazer programas inteiros. Algumas são especialistas: fazem uma coisa só, e melhor do que as gerais. As mais importantes para quem trabalha com dados são SQL e R.

## SQL: diga o quê, não o como

Criada na IBM nos anos 1970, SQL conversa com bancos de dados. Está em praticamente toda empresa, e na pesquisa do Stack Overflow de 2026 aparece com 58% de uso, ao lado de Python.

Nas linguagens que você viu até aqui, descrevemos os passos. Em SQL descrevemos **o resultado**, e o banco decide o caminho.

```sql rodar
CREATE TABLE partidas (equipe TEXT, rodada INTEGER, pontos INTEGER);
INSERT INTO partidas VALUES
  ('Faísca', 1, 30), ('Trovão', 1, 45), ('Cometa', 1, 25),
  ('Faísca', 2, 40), ('Trovão', 2, 20), ('Cometa', 2, 50);

SELECT equipe, SUM(pontos) AS total, MAX(pontos) AS melhor
FROM partidas
GROUP BY equipe
HAVING SUM(pontos) > 65
ORDER BY total DESC;
```

Leia como uma frase: da tabela partidas, agrupe por equipe, some os pontos, fique com quem passou de 65 e ordene do maior para o menor. Em nenhum momento dissemos para percorrer linhas.

Escrever numa ordem e executar em outra confunde no começo. O banco pensa assim:

```passos A ordem em que o banco executa
FROM -> WHERE -> GROUP BY -> HAVING -> SELECT -> ORDER BY
^^^^
> Primeiro, de onde vêm as linhas.
---
FROM -> WHERE -> GROUP BY -> HAVING -> SELECT -> ORDER BY
        ^^^^^
> Filtra linha por linha. Ainda não existem somas.
---
FROM -> WHERE -> GROUP BY -> HAVING -> SELECT -> ORDER BY
                 ^^^^^^^^
> Junta as linhas em grupos.
---
FROM -> WHERE -> GROUP BY -> HAVING -> SELECT -> ORDER BY
                             ^^^^^^
> Filtra os grupos. Aqui, sim, dá para usar SUM.
---
FROM -> WHERE -> GROUP BY -> HAVING -> SELECT -> ORDER BY
                                       ^^^^^^
> Escolhe e calcula as colunas.
---
FROM -> WHERE -> GROUP BY -> HAVING -> SELECT -> ORDER BY
                                                 ^^^^^^^^
> Por último, a ordem de exibição.
```

Por isso `WHERE SUM(pontos) > 65` dá erro: no WHERE, a soma ainda não existe. A matéria Banco de dados aprofunda tudo isso.

## R: a língua da estatística

R nasceu em 1993, feita por estatísticos para estatísticos. Tudo é vetor, e as contas valem para o vetor inteiro de uma vez.

```r
notas <- c(7.5, 8.2, 5.9, 9.1, 6.4)
horas <- c(5, 7, 2, 9, 4)

mean(notas)
sd(notas)

modelo <- lm(notas ~ horas)     # reta que melhor explica as notas
summary(modelo)

plot(horas, notas)
abline(modelo)
```

Quatro linhas entregam uma regressão completa, com testes de significância, e um gráfico. O `~` lê-se "em função de". Com o conjunto de pacotes **tidyverse**, e nele o **ggplot2**, R produz alguns dos gráficos mais bonitos da ciência. É muito usada em saúde, biologia, ciências sociais e pesquisa acadêmica.

Atenção a um hábito diferente: em R, a contagem começa em 1.

## Python ou R para dados?

| Situação | Tende a ganhar |
|---|---|
| Artigo científico, teste estatístico, gráfico para publicação | R |
| Modelo que vai rodar dentro de um produto | Python |
| Redes neurais e IA | Python |
| Buscar e resumir o que já está num banco | SQL |

Não é uma disputa. O caminho comum é SQL para trazer os dados já resumidos e Python ou R para analisá-los. Trazer a tabela inteira para filtrar depois é o erro mais caro de quem está começando.

## Outras especialistas

- **MATLAB** (e o gratuito Octave): matrizes, sinais e controle, muito forte na engenharia.
- **Julia:** contas científicas com escrita simples e velocidade perto de C.
- **Bash e PowerShell:** automatizar tarefas do sistema.
- **HTML e CSS:** descrevem o conteúdo e a aparência de páginas. São linguagens, mas não de programação: não têm decisões nem laços no sentido usual.

?? Uma analista baixa 40 milhões de linhas de vendas para o computador e usa Python para somar por mês. O que você sugeriria?
== Fazer a soma no banco, com `GROUP BY` por mês. Vêm 12 linhas em vez de 40 milhões, a rede agradece, e o banco usa índices e vários núcleos.
== A regra: leve a pergunta até os dados, e não os dados até a pergunta.

? Por que não se pode escrever WHERE SUM(pontos) > 65?
+ O WHERE filtra linhas antes de os grupos existirem
- SUM só aceita números inteiros
- WHERE só funciona com texto
- Falta um ORDER BY
= Para filtrar o resultado de uma soma, usa-se HAVING, que age depois do agrupamento.
? O que significa dizer que SQL é declarativa?
+ Descreve-se o resultado, e o banco escolhe os passos
- Todas as variáveis precisam ser declaradas
- Ela só declara tabelas, sem consultar
- Os comandos são executados de baixo para cima
= O mesmo SELECT pode ser executado de muitas formas. O otimizador do banco escolhe uma.
? Em qual cenário R costuma ser a escolha natural?
+ Análise estatística para um artigo científico
- Sistema operacional
- Controle dos motores de um robô pequeno
- Firmware de um sensor
= Foi criada por estatísticos, com testes, modelos e gráficos prontos.

# Escolher e aprender uma linguagem
"Qual é a melhor linguagem?" é como perguntar qual é a melhor ferramenta da oficina. Depende do que você vai consertar. Esta aula dá um método para escolher e um plano para aprender qualquer uma.

## Comece pelo destino

| Quero fazer | Primeira linguagem | Depois |
|---|---|---|
| Sites e telas | JavaScript | TypeScript |
| Dados e IA | Python | SQL |
| Sistemas de empresas | Java ou C# | SQL |
| Aplicativos Android | Kotlin | Java |
| Aplicativos iPhone | Swift | Kotlin |
| Jogos | C# com Unity | C++ |
| Robótica | Python | C e C++ |
| Infraestrutura e nuvem | Go ou Python | Bash |
| Sistemas operacionais e embarcados | C | Rust |
| Ainda não sei | Python | JavaScript |

## O mesmo problema, quatro vozes

Conte os números pares de uma lista. Compare o que cada linguagem exige que você diga.

```python rodar
v = [3, 8, 5, 12, 7, 4]
print(sum(1 for x in v if x % 2 == 0))
```

```javascript rodar
const v = [3, 8, 5, 12, 7, 4];
console.log(v.filter((x) => x % 2 === 0).length);
```

```java rodar
public class Main {
    public static void main(String[] args) {
        int[] v = {3, 8, 5, 12, 7, 4};
        int pares = 0;
        for (int x : v) {
            if (x % 2 == 0) pares++;
        }
        System.out.println(pares);
    }
}
```

```c rodar
#include <stdio.h>
int main() {
    int v[] = {3, 8, 5, 12, 7, 4};
    int pares = 0;
    for (int i = 0; i < 6; i++) {
        if (v[i] % 2 == 0) pares++;
    }
    printf("%d\n", pares);
    return 0;
}
```

A lógica é idêntica nas quatro. Muda o quanto fica escondido: Python e JavaScript escondem o laço, Java mostra o laço e os tipos, C mostra também o tamanho do vetor. **Aprender a programar** é aprender o que há em comum; **aprender uma linguagem** é aprender as diferenças.

## Comparando as principais

| Linguagem | Execução | Tipos | Memória |
|---|---|---|---|
| Python | interpretada | dinâmicos | coletor |
| JavaScript | JIT no navegador ou Node | dinâmicos | coletor |
| Java | máquina virtual com JIT | estáticos | coletor |
| C# | máquina virtual com JIT | estáticos | coletor |
| Go | compilada | estáticos | coletor |
| C | compilada | estáticos | manual |
| C++ | compilada | estáticos | destrutores |
| Rust | compilada | estáticos | posse |
| Swift | compilada | estáticos | contagem de referências |

## Plano para a segunda linguagem

1. **Primeiro dia:** instale, rode um "olá" e descubra como ver os erros.
2. **Primeira semana:** variáveis, decisões, laços, funções, listas e dicionários. Você já sabe as ideias; procure só como se escreve.
3. **Segunda semana:** refaça três programas seus na linguagem nova. É a melhor comparação possível.
4. **Terceira semana:** aprenda o que ela tem de **diferente**. É a hora da posse em Rust, dos canais em Go, das promessas em JavaScript. Quem pula esse passo escreve "Java em Python".
5. **Daí em diante:** um projeto pequeno e completo, com testes, publicado. Leia código de quem é bom nela.

## Conselhos que poupam meses

- Fique na **primeira** linguagem até resolver problemas sozinho. Trocar toda semana dá a sensação de avanço e não ensina nada.
- Ignore brigas de internet. Toda linguagem muito usada tem defeitos conhecidos; as que não têm reclamações são as que ninguém usa.
- Fundamentos duram décadas: algoritmos, estruturas de dados, redes, bancos. Bibliotecas da moda duram poucos anos.
- Assistentes de IA escrevem código rápido em qualquer linguagem. Justamente por isso, saber **ler e julgar** código ficou mais valioso.

?? Uma empresa tem um sistema em Java com 15 anos, que funciona. Uma pessoa nova propõe reescrever tudo em Rust, porque é mais rápido. Que perguntas você faria?
== O sistema é lento hoje? Onde, medido? A lentidão está na linguagem ou no banco? Quem da equipe sabe Rust? Quanto tempo ficaremos sem novidades? E as regras escondidas em 15 anos de correções, quem as conhece?
== Quase sempre a resposta é melhorar a parte que dói e deixar o resto em paz. Reescrita completa é um dos erros mais caros da área.

? Uma pessoa que nunca programou quer trabalhar com ciência de dados. Qual caminho faz mais sentido?
+ Python e, em seguida, SQL
- C++ e, em seguida, Assembly
- Swift e, em seguida, Kotlin
- Todas ao mesmo tempo
= Python tem as bibliotecas da área e é acolhedor para começar. SQL traz os dados, que quase sempre estão num banco.
? Qual característica Go e Java têm em comum?
+ Coletor de lixo e tipos estáticos
- Memória liberada à mão
- Tipos dinâmicos
- Execução em máquina virtual
= As duas conferem tipos antes e recolhem memória sozinhas. Mas Go é compilada direto para a máquina, sem máquina virtual.
? O que mais ajuda a aprender uma segunda linguagem?
+ Refazer nela programas que você já fez na primeira
- Decorar todos os comandos antes de escrever
- Esquecer a primeira
- Começar pelas bibliotecas mais avançadas
= O problema já está resolvido na sua cabeça, então toda a atenção vai para o que muda na escrita.
