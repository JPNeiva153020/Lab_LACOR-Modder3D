mercado: Java, C#, Kotlin e boa parte do código em Python e TypeScript usam objetos. Em entrevistas, saber quando NÃO usar herança impressiona mais que decorar os 23 padrões.
referencias:
- Eric Freeman e Elisabeth Robson. **Use a cabeça! Padrões de projetos**. Divertido e com exemplos em Java.
- Robert C. Martin. **Código limpo**. Sobre nomes, funções e classes.
- Erich Gamma e outros. **Padrões de projeto**. O livro original dos 23 padrões.
- [Refactoring Guru](https://refactoring.guru/pt-br/design-patterns), padrões ilustrados, em português.

# Pensar em objetos
> Classes
Um programa pequeno cabe na cabeça: algumas variáveis, algumas funções. Quando ele cresce para dezenas de milhares de linhas, surge a pergunta: quem pode mexer em quê? A **orientação a objetos** responde juntando os dados e as funções que cuidam deles numa coisa só.

## Do dado solto ao objeto

Imagine o placar de um torneio guardado em variáveis soltas.

```python rodar
nome = "Faísca"
pontos = 55
faltas = 2

def aplicar_falta(pontos, faltas):
    return pontos - 5, faltas + 1

pontos, faltas = aplicar_falta(pontos, faltas)
print(nome, pontos, faltas)
```

Com uma equipe, tudo bem. Com vinte, você teria vinte grupos de três variáveis, e nada impediria alguém de misturar os pontos de uma com as faltas de outra. O objeto amarra o que anda junto.

```python rodar
class Equipe:
    def __init__(self, nome):
        self.nome = nome
        self.pontos = 0
        self.faltas = 0

    def marcar(self, pontos):
        self.pontos += pontos

    def cometer_falta(self):
        self.faltas += 1
        self.pontos = max(0, self.pontos - 5)

a = Equipe("Faísca")
b = Equipe("Trovão")
a.marcar(55)
a.cometer_falta()
b.marcar(3)
b.cometer_falta()
print(a.nome, a.pontos, a.faltas)
print(b.nome, b.pontos, b.faltas)
```

Veja o ganho em `cometer_falta`: a regra "os pontos nunca ficam negativos" mora num lugar só. Quem usa a equipe não precisa lembrar dela.

## Classe e objeto

A **classe** é a planta; o **objeto** é a casa construída. Da mesma planta saem muitas casas, cada uma com seus moradores. Diz-se que o objeto é uma **instância** da classe.

@classes

- **Atributos:** o que o objeto sabe. É o seu estado.
- **Métodos:** o que o objeto faz. É o seu comportamento.
- **Construtor:** o método que prepara o objeto ao nascer. Em Python, `__init__`; em Java, tem o nome da classe.
- **self** ou **this:** "eu mesmo", o objeto que recebeu a mensagem.

Ao escrever `a.marcar(55)`, pense numa mensagem: "Faísca, marque 55". O Python traduz para `Equipe.marcar(a, 55)`. É por isso que `self` aparece como primeiro parâmetro.

## Identidade não é igualdade

Dois objetos com os mesmos valores ainda são dois objetos, como gêmeos. E duas variáveis podem apontar para o mesmo.

```passos Quem aponta para quem
a = Equipe("Faísca")
a ----> [ nome: Faísca, pontos: 0 ]
> Um objeto, um nome.
---
a = Equipe("Faísca")
b = a
a ----> [ nome: Faísca, pontos: 0 ]
b ------^
> b = a não cria nada: dá um segundo nome ao mesmo objeto.
---
b.marcar(10)
a ----> [ nome: Faísca, pontos: 10 ]
b ------^
> A mudança feita por b aparece em a.
---
c = Equipe("Faísca")
a ----> [ nome: Faísca, pontos: 10 ]
c ----> [ nome: Faísca, pontos: 0 ]
> Agora sim, outro objeto, com vida própria.
```

## Como achar as classes

Leia a descrição do problema. **Substantivos** costumam virar classes ou atributos; **verbos**, métodos. "Cada equipe inscreve robôs e disputa partidas": Equipe, Robô e Partida; inscrever e disputar. Depois corte: se um substantivo não tem comportamento nem regras, talvez baste ser um atributo.

?? Um colega criou a classe `CalculadoraDeMedia` com um único método `calcular(notas)` e nenhum atributo. O que você diria?
== Que uma função resolveria. Sem estado para guardar, o objeto não acrescenta nada. Nem tudo precisa ser classe.
== Em Java, onde todo método mora numa classe, o equivalente é um método `static`.

? O que é um objeto?
+ Uma instância concreta de uma classe, com seu próprio estado
- O arquivo em que a classe é escrita, com todos os seus métodos
- Uma função sem parâmetros
- O conjunto de todas as classes
= A classe descreve. Cada objeto criado a partir dela tem seus próprios valores.
? Após a = Equipe("X"), b = a e b.marcar(5), quanto vale a.pontos, que começou em 0?
+ 5
- 0
- 10
- Depende da ordem dos métodos
= a e b são dois nomes para o mesmo objeto.
? Qual é o papel do construtor?
+ Deixar o objeto pronto e válido desde o nascimento
- Apagar o objeto da memória quando ele não é mais usado
- Copiar outro objeto
- Mostrar o objeto na tela
= Um objeto que nasce incompleto obriga todos os outros a conferir se ele já está pronto.

# Encapsulamento
> Encapsulamento
Ao dirigir, você usa volante e pedais, sem encostar no motor. Se a fábrica trocar o motor por um elétrico, você continua sabendo dirigir. **Encapsular** é isso: mostrar o que dá para fazer e esconder como é feito.

## O problema de deixar tudo aberto

```python rodar
class Conta:
    def __init__(self):
        self.saldo = 0

c = Conta()
c.saldo = -5000
print("saldo:", c.saldo)
```

Nada impediu um saldo impossível. E, pior, quando ele aparecer, qualquer uma das 40 mil linhas do sistema pode ser a culpada.

## Fechar a porta e abrir uma janela

```python rodar
class Conta:
    def __init__(self):
        self._saldo = 0

    @property
    def saldo(self):
        return self._saldo

    def depositar(self, valor):
        if valor <= 0:
            raise ValueError("o depósito precisa ser positivo")
        self._saldo += valor

    def sacar(self, valor):
        if valor > self._saldo:
            return False
        self._saldo -= valor
        return True

c = Conta()
c.depositar(100)
print(c.sacar(150), c.saldo)
print(c.sacar(30), c.saldo)
```

Agora o saldo só muda por dois caminhos, e os dois conferem as regras. Se um dia ficar errado, há dois lugares para olhar.

Em Python, o sublinhado de `_saldo` é um acordo: "não mexa, é interno". Em Java, C# e C++, a linguagem impõe:

```java
public class Conta {
    private long centavos;

    public void depositar(long valor) {
        if (valor <= 0) throw new IllegalArgumentException("valor inválido");
        centavos += valor;
    }

    public long getCentavos() {
        return centavos;
    }
}
```

| Visibilidade | Quem acessa |
|---|---|
| `private` | só a própria classe |
| `protected` | a classe e as filhas (em Java, também o pacote) |
| `public` | todo mundo |

A regra: comece com tudo `private` e abra só o que for preciso. Abrir depois é fácil; fechar depois quebra quem já usava.

## Invariante: a promessa da classe

Um **invariante** é algo sempre verdadeiro sobre o objeto: "o saldo nunca é negativo", "a data final vem depois da inicial". O construtor o estabelece, e cada método público o mantém. Encapsular existe para que essa promessa possa ser cumprida.

## Get e set não são encapsulamento

Muita gente aprende a deixar o atributo privado e, em seguida, criar um `getX` e um `setX` para cada um. Isso só escreve o acesso público de um jeito mais longo. Compare:

- `conta.setSaldo(conta.getSaldo() - 50)`: a regra ficou com quem usa.
- `conta.sacar(50)`: a regra ficou com a conta.

O princípio tem um nome bom: **diga, não pergunte**. Em vez de pedir os dados para decidir, mande o objeto fazer.

## Cuidado com o vazamento

```python rodar
class Turma:
    def __init__(self):
        self._alunos = []

    def matricular(self, nome):
        if len(self._alunos) < 2:
            self._alunos.append(nome)

    def lista_aberta(self):
        return self._alunos

    def lista_segura(self):
        return tuple(self._alunos)

t = Turma()
t.matricular("Ana")
t.matricular("Bia")
t.lista_aberta().append("Penetra")
print(t.lista_segura())
```

Devolver a lista interna entregou a chave da casa: alguém furou o limite de vagas sem passar por `matricular`. Devolva uma cópia ou uma versão que não pode ser alterada.

?? A classe `Temperatura` guarda graus Celsius e oferece `emFahrenheit()`. Um dia decidem guardar em Kelvin. O que quebra?
== Se o atributo era privado, nada fora da classe: os métodos convertem e continuam respondendo o mesmo. Se era público, todos que o liam passam a receber valores errados, sem mensagem de erro.
== Essa liberdade de mudar por dentro é o maior retorno do encapsulamento.

? Qual chamada segue a ideia de "diga, não pergunte"?
+ pedido.cancelar()
- if pedido.getStatus() == 1: pedido.setStatus(9)
- pedido.status = 9
- status = pedido.getStatus()
= Quem sabe quando um pedido pode ser cancelado é o próprio pedido. A regra fica dentro dele.
? Por que começar com atributos privados?
+ Abrir o acesso depois é fácil; fechá-lo quebra quem já usa
- Atributos privados ocupam menos memória e são lidos mais depressa
- A linguagem não aceita públicos
- Para gastar menos memória
= O que é público vira compromisso com todos que usam a classe.
? Um método devolve a lista interna do objeto. Qual é o risco?
+ Quem a recebe pode alterá-la sem passar pelas regras da classe
- A lista é apagada ao ser devolvida
- O objeto fica duplicado
- Nenhum: se o atributo é privado, a lista também fica protegida
= A referência é a mesma lista. Devolva uma cópia ou uma versão imutável.

# Construtores e objetos bem formados
> Construtor, Sobrecarga
Um objeto malformado é uma bomba-relógio: ele nasce num lugar e explode em outro, longe e tarde. O construtor é a melhor chance de impedir isso.

## Nasceu, está pronto

```python rodar
class Partida:
    def __init__(self, equipe_a, equipe_b, minutos=3):
        if equipe_a == equipe_b:
            raise ValueError("uma equipe não joga contra si mesma")
        if minutos <= 0:
            raise ValueError("duração inválida")
        self.equipe_a = equipe_a
        self.equipe_b = equipe_b
        self.minutos = minutos

p = Partida("Faísca", "Trovão")
print(p.equipe_a, "x", p.equipe_b, p.minutos, "min")
try:
    Partida("Faísca", "Faísca")
except ValueError as e:
    print("recusada:", e)
```

Quem recebe uma `Partida` tem certeza de que ela é válida. Nenhuma outra função precisa conferir de novo. O erro aparece na linha que causou o problema.

O oposto é o objeto que nasce vazio e é preenchido aos poucos: `p = Partida()`, depois `p.setA(...)`, depois `p.setB(...)`. Entre uma linha e outra, existe uma partida sem adversário.

## Sobrecarga: vários jeitos de construir

Em Java, C# e C++, uma classe pode ter vários construtores e métodos de mesmo nome, com **parâmetros diferentes**. O compilador escolhe pelo tipo e pela quantidade.

```java
class Retangulo {
    private final double largura, altura;

    Retangulo(double largura, double altura) {
        this.largura = largura;
        this.altura = altura;
    }

    Retangulo(double lado) {
        this(lado, lado);
    }
}
```

`this(lado, lado)` chama o outro construtor, para não repetir código. Python não tem sobrecarga: usa valores padrão ou **métodos de fábrica**, que têm a vantagem de possuir um nome.

```python rodar
class Cor:
    def __init__(self, r, g, b):
        self.r, self.g, self.b = r, g, b

    @classmethod
    def de_hex(cls, texto):
        texto = texto.lstrip("#")
        return cls(int(texto[0:2], 16), int(texto[2:4], 16), int(texto[4:6], 16))

    @classmethod
    def cinza(cls, tom):
        return cls(tom, tom, tom)

    def __repr__(self):
        return "Cor(%d, %d, %d)" % (self.r, self.g, self.b)

print(Cor.de_hex("#00B0F0"))
print(Cor.cinza(128))
```

`Cor.de_hex(...)` diz mais que `new Cor(...)`.

## Objetos que não mudam

Uma data, uma cor, um valor em dinheiro: faz sentido alterar? 7 não vira 8; você passa a usar outro número. Objetos **imutáveis** são criados e nunca mudam. Operações devolvem um novo.

Vantagens: podem ser compartilhados sem medo, inclusive entre *threads*; servem de chave em dicionários; não há surpresa do tipo "quem mudou isso?". Em Java, um `record`; em C#, `record` também; em Kotlin, `data class` com `val`.

## Membros da classe, não do objeto

`static`, em Java e C#, marca algo que pertence à **classe**: existe um só, dividido por todos. Serve para constantes e funções utilitárias. Um contador `static` de quantos objetos foram criados é o exemplo clássico. Evite usá-lo para guardar estado que muda: vira uma variável global disfarçada, que atrapalha os testes.

Em Python, há uma armadilha parecida:

```python rodar
class Robo:
    pecas = []

    def __init__(self, nome):
        self.nome = nome

a = Robo("A")
b = Robo("B")
a.pecas.append("motor")
print(b.nome, "tem", b.pecas)
```

`pecas` foi criada na classe, então os dois robôs dividem a mesma lista. Crie-a dentro do construtor, com `self.pecas = []`.

?? O construtor de uma classe tem 11 parâmetros, e metade é opcional. Como melhorar?
== Primeiro, desconfie: talvez sejam duas ou três classes grudadas. `rua, numero, cidade, cep` pedem uma classe `Endereco`.
== Se realmente forem muitos, use um construtor em etapas, o padrão *Builder*: `Robo.novo("Faísca").comMotores(2).comSensor("cor").montar()`. Em Python e Kotlin, parâmetros com nome já resolvem.

? Qual é a vantagem de validar no construtor?
+ Objetos inválidos nunca chegam a existir
- O programa fica mais curto
- Os atributos podem ser públicos
- Não é preciso testar a classe
= Todo o resto do sistema pode confiar no objeto que recebe.
? O que distingue métodos sobrecarregados em Java?
+ A quantidade ou os tipos dos parâmetros
- O nome do método
- O tipo de retorno, somente
- A ordem em que foram escritos
= O nome é igual. Mudar só o tipo de retorno não basta, pois o compilador não saberia qual escolher.
? Por que objetos imutáveis são seguros de compartilhar?
+ Ninguém consegue alterá-los, então não há efeito surpresa
- Cada método que os recebe trabalha com uma cópia toda nova
- Eles ficam sempre na pilha
- Só um método pode acessá-los
= Quem recebe a referência só pode ler. Qualquer mudança produz outro objeto.

# Herança
> Herança, Classe abstrata
Um robô de sumô e um seguidor de linha têm nome, bateria e motores. Escrever isso duas vezes é repetir erros em dobro. A **herança** permite que uma classe aproveite outra e acrescente o que tem de diferente.

## Pai e filhas

```python rodar
class Robo:
    def __init__(self, nome):
        self.nome = nome
        self.bateria = 100

    def andar(self):
        self.bateria -= 10
        return self.nome + " andou"

class Sumo(Robo):
    def __init__(self, nome, peso):
        super().__init__(nome)
        self.peso = peso

    def empurrar(self):
        self.bateria -= 25
        return self.nome + " empurrou com " + str(self.peso) + " kg"

s = Sumo("Trovão", 1.4)
print(s.andar())
print(s.empurrar())
print("bateria:", s.bateria)
print(isinstance(s, Robo))
```

`Sumo(Robo)` lê-se "Sumo **é um** Robo". Ele recebeu `andar` sem escrever nada. `super()` chama a versão da classe-mãe; esquecer essa linha deixaria o objeto sem nome nem bateria.

## Sobrescrever

A filha pode trocar um comportamento, escrevendo um método com o mesmo nome. Em Java, anote com `@Override`: se você errar o nome, o compilador avisa, em vez de criar um método novo que ninguém chama.

```passos Quem responde a s.andar()?
Robo      andar()  carregar()
  ^
Sumo      empurrar()
  ^
s
> A busca começa na classe do objeto: Sumo tem andar? Não.
---
Robo      andar()  carregar()   <- achou aqui
  ^
Sumo      empurrar()
  ^
s
> Sobe para a mãe: Robo tem. Usa esse.
---
Robo      andar()  carregar()
  ^
Sumo      andar()  empurrar()   <- agora acha aqui
  ^
s
> Se Sumo escrever o próprio andar, a busca para antes. Foi sobrescrito.
```

## Classe abstrata

Faz sentido criar um "robô" genérico, sem dizer de que tipo? Se não faz, a classe é **abstrata**: serve só para ser estendida. Ela pode ter métodos sem corpo, que as filhas são **obrigadas** a escrever.

```java
abstract class Robo {
    protected final String nome;

    protected Robo(String nome) {
        this.nome = nome;
    }

    void rodada() {
        ligar();
        agir();
        desligar();
    }

    protected abstract void agir();

    private void ligar() { System.out.println(nome + " ligou"); }
    private void desligar() { System.out.println(nome + " desligou"); }
}
```

A mãe define o roteiro da rodada e deixa um buraco, `agir()`, para cada filha preencher. Esse desenho tem nome: *Template Method*.

## O teste do "é um"

Antes de herdar, diga a frase em voz alta. "Sumô é um robô": certo. "Carro é um motor": errado, o carro **tem** um motor. "Pilha é uma lista": cuidado, pois uma lista permite inserir no meio, e uma pilha não deveria. O próprio Java cometeu esse erro: a classe `Stack` herda de `Vector` e aceita inserção no meio.

## Os perigos

- **Acoplamento forte.** A filha depende de detalhes da mãe. Uma mudança inocente em cima quebra dez classes embaixo.
- **Árvores fundas.** Com cinco níveis, entender um método exige abrir cinco arquivos.
- **Explosão de classes.** Sumô com câmera, sumô sem câmera, seguidor com câmera… Cada combinação vira uma classe.

A próxima aula mostra a saída. Por enquanto, guarde: herança é para **especialização de comportamento**, não para economizar digitação.

?? Um quadrado é um retângulo, diz a geometria. Então `Quadrado` pode herdar de `Retangulo`, que tem `setLargura` e `setAltura`?
== Na programação, não. Um código que recebe um retângulo faz `setLargura(5)` e `setAltura(4)`, e espera área 20. Se for um quadrado, mudar a altura muda também a largura, e a área dá 16.
== O quadrado quebra uma promessa que o retângulo fazia. Se os dois fossem imutáveis, sem os métodos `set`, a herança seria segura.

? O que faz super().__init__(nome) dentro da classe filha?
+ Executa o construtor da classe-mãe para preparar a parte herdada
- Cria um segundo objeto
- Apaga o construtor da mãe
- Cria um segundo objeto, da classe-mãe, ligado ao objeto da filha
= Sem isso, os atributos definidos pela mãe não existiriam no objeto.
? Qual relação justifica herança?
+ Gato e Animal
- Carro e Roda
- Pedido e Cliente
- Livro e Página
= Gato é um animal. Nas demais, um tem ou usa o outro.
? Para que serve um método abstrato?
+ Obrigar as classes filhas a fornecer sua própria versão
- Deixar o método mais rápido
- Impedir que as classes filhas mudem o que ele faz
- Torná-lo acessível a todos
= A mãe declara que o comportamento existe, sem dizer como. Quem não o escrever continua abstrato.

# Composição
> Composição, Herança
"Prefira composição a herança" é um dos conselhos mais repetidos do livro de padrões de 1994. **Compor** é montar um objeto a partir de outros, como se monta um robô com peças: ele não é um motor, ele tem motores.

## O problema das combinações

Os robôs têm um jeito de se mover (rodas, esteiras) e um jeito de atacar (rampa, garra). Com herança, você escreveria `RoboRodasRampa`, `RoboRodasGarra`, `RoboEsteiraRampa`, `RoboEsteiraGarra`. Com 5 movimentos e 6 ataques, 30 classes.

Com composição, 11 peças e uma única classe de robô.

```python rodar
class Rodas:
    def mover(self):
        return "rola a 1,2 m/s"

class Esteiras:
    def mover(self):
        return "rasteja a 0,5 m/s com muita aderência"

class Rampa:
    def atacar(self):
        return "entra por baixo e levanta"

class Garra:
    def atacar(self):
        return "agarra e arrasta"

class Robo:
    def __init__(self, nome, movimento, ataque):
        self.nome = nome
        self.movimento = movimento
        self.ataque = ataque

    def lutar(self):
        print(self.nome, self.movimento.mover(), "e", self.ataque.atacar())

r = Robo("Faísca", Rodas(), Rampa())
r.lutar()
r.ataque = Garra()
r.lutar()
```

E um bônus que a herança não dá: trocar a peça **durante a execução**. Um objeto não muda de classe-mãe no meio da luta, mas pode trocar de ataque.

## Delegar

Quando o robô recebe `lutar`, ele repassa partes do trabalho às peças. Isso é **delegação**. Cada peça é pequena, tem um só assunto e pode ser testada sozinha.

```passos Uma chamada, várias peças
principal --> robo.lutar()
> O pedido chega ao robô.
---
principal --> robo.lutar() --> movimento.mover()
> O robô não sabe se mover. Delega.
---
principal --> robo.lutar() --> movimento.mover()
                           --> ataque.atacar()
> Também não sabe atacar. Delega.
---
principal <-- "rola... e entra por baixo..."
> O robô só junta as respostas. Trocar uma peça não mexe nele.
```

## Tipos de ligação

- **Associação:** um conhece o outro. Aluno e professor.
- **Agregação:** o todo tem partes que vivem sem ele. Uma equipe tem jogadores; se ela acabar, eles continuam.
- **Composição (sentido estrito):** a parte não existe sem o todo. Um pedido e seus itens.

Nos diagramas UML, a agregação é um losango vazio, e a composição, um losango cheio.

## Receber de fora

Repare que `Robo` **recebe** as peças prontas, em vez de criá-las com `Rodas()` lá dentro. Parece detalhe, mas é o que permite trocar. Tem nome pomposo, **injeção de dependência**, e uma ideia simples: não fabrique o que você usa; peça.

O maior beneficiado é o teste. Uma classe que envia e-mails, recebendo o carteiro de fora, pode ser testada com um carteiro de mentira:

```python rodar
class CarteiroFalso:
    def __init__(self):
        self.enviados = []

    def enviar(self, para, texto):
        self.enviados.append((para, texto))

class Inscricao:
    def __init__(self, carteiro):
        self.carteiro = carteiro

    def confirmar(self, email):
        self.carteiro.enviar(email, "Sua inscrição foi confirmada")

falso = CarteiroFalso()
Inscricao(falso).confirmar("ana@exemplo.com")
assert falso.enviados == [("ana@exemplo.com", "Sua inscrição foi confirmada")]
print("teste passou, sem enviar nada de verdade")
```

## Então herança não presta?

Presta, em três condições: a relação "é um" é verdadeira e permanente; a filha cumpre tudo o que a mãe promete; e a árvore é rasa, com um ou dois níveis. Componentes de interface gráfica e exceções são bons exemplos.

| Pergunta | Se sim |
|---|---|
| O comportamento pode mudar com o programa rodando? | composição |
| Existem várias dimensões que se combinam? | composição |
| Quero usar só parte do que a outra oferece? | composição |
| É mesmo uma versão especial, e sempre será? | herança |

?? `Gerente` herda de `Funcionario`. Um dia, a Ana é promovida. Qual é o problema?
== Um objeto não troca de classe. Seria preciso criar outro, copiar tudo e achar todos os lugares que apontavam para o antigo.
== Com composição, `Funcionario` tem um `cargo`, e a promoção é `ana.cargo = Gerente()`. Cargo é algo que se **tem** por um tempo, não algo que se **é**.

? Um sistema tem 4 formas de pagamento e 3 de entrega, combinadas livremente. Quantas classes de estratégia bastam com composição?
+ 7
- 12
- 1
- 24
= 4 + 3 peças, combinadas dentro do pedido. Com herança seriam 4 × 3 = 12 combinações.
? O que é injeção de dependência?
+ O objeto recebe de fora aquilo de que precisa
- O objeto cria tudo de que precisa
- Uma falha de segurança em SQL
- Herdar de várias classes
= Assim dá para trocar a peça, inclusive por uma falsa durante os testes.
? Qual ligação é composição no sentido estrito?
+ Um pedido e seus itens
- Um professor e seus alunos
- Uma equipe e seus jogadores
- Uma biblioteca e seus leitores
= Os itens não têm vida fora do pedido. Nas outras, as partes continuam existindo sozinhas.

# Polimorfismo e interfaces
> Polimorfismo, Interfaces
A palavra vem do grego: muitas formas. A mesma mensagem, `desenhar()`, faz o círculo desenhar um círculo e o quadrado, um quadrado. Quem manda não precisa saber com quem está falando.

## O fim do if por tipo

```python rodar
import math

class Circulo:
    def __init__(self, r):
        self.r = r
    def area(self):
        return math.pi * self.r ** 2

class Retangulo:
    def __init__(self, l, a):
        self.l, self.a = l, a
    def area(self):
        return self.l * self.a

class Triangulo:
    def __init__(self, b, h):
        self.b, self.h = b, h
    def area(self):
        return self.b * self.h / 2

formas = [Circulo(1), Retangulo(2, 3), Triangulo(4, 5)]
total = 0
for f in formas:
    total += f.area()
print("área total: %.2f" % total)
```

Sem polimorfismo, o laço teria `if tipo == "circulo"… elif tipo == "retangulo"…`. E esse mesmo encadeamento se repetiria no cálculo do perímetro, no desenho, na gravação. Para acrescentar um hexágono, seria preciso achar todos eles. Aqui, basta escrever a classe `Hexagono`; o laço nem fica sabendo.

## Interface: o contrato

Em linguagens de tipagem estática, o contrato é escrito.

```java
interface Forma {
    double area();
}

record Circulo(double r) implements Forma {
    public double area() { return Math.PI * r * r; }
}

record Retangulo(double l, double a) implements Forma {
    public double area() { return l * a; }
}

static double total(List<Forma> formas) {
    double t = 0;
    for (Forma f : formas) t += f.area();
    return t;
}
```

`total` aceita qualquer coisa que cumpra o contrato, inclusive classes que ainda não foram escritas. Uma classe pode implementar várias interfaces, mas em Java só estende uma classe.

Python não exige declarar: se o objeto tem o método, serve. É a **tipagem pato** (*duck typing*): se anda como pato e grasna como pato, é pato.

## Interface ou classe abstrata?

| | Interface | Classe abstrata |
|---|---|---|
| Diz | o que se sabe **fazer** | o que se **é** |
| Guarda estado | não | sim |
| Quantas por classe (Java) | várias | uma |
| Exemplo | Comparable, Closeable | Robo, InputStream |

## Como a máquina decide

Com `f.area()`, o compilador não sabe qual método será executado; depende do objeto. A decisão ocorre durante a execução: é a **ligação dinâmica**. Cada objeto traz um ponteiro para a tabela de métodos da sua classe.

```passos f.area() por dentro
f ---> objeto [ classe: •, r: 1 ]
> A variável aponta para o objeto.
---
f ---> objeto [ classe: •, r: 1 ]
                        |
                        v
               tabela de Circulo
               area -> código do círculo
> O objeto aponta para a tabela da sua classe.
---
               tabela de Circulo
               area -> código do círculo   <== executa
> Na tabela está o endereço do método. São duas consultas, quase de graça.
```

Não confunda com a **sobrecarga**, em que há vários métodos de mesmo nome e parâmetros diferentes, escolhidos na compilação. Sobrecarga: mesmo nome, assinaturas diferentes, mesma classe. Sobrescrita: mesma assinatura, classes diferentes.

## Programe para a interface

Declare `List<String> nomes = new ArrayList<>()`, e não `ArrayList<String> nomes`. A variável promete só o que você precisa. Se amanhã outra lista for melhor, muda-se uma palavra. A ideia vale em qualquer escala: dependa do **que** algo faz, não de **quem** faz.

?? Quando um `if` por tipo é melhor que polimorfismo?
== Quando os tipos são fixos e as **operações** é que não param de crescer. Numa calculadora, os nós da árvore são sempre número, soma e produto, mas surgem imprimir, derivar, simplificar. Com classes, cada operação nova mexe em todas elas.
== Linguagens modernas têm o `match` com conferência de casos para isso. Objetos facilitam acrescentar tipos; funções com casos facilitam acrescentar operações.

? Qual é a vantagem do polimorfismo ao criar um tipo novo de forma?
+ O código que usa formas não precisa mudar
- O programa roda mais rápido
- Não é preciso escrever o cálculo da área
- Todas as formas passam a ter os mesmos atributos
= Basta que a classe nova cumpra o contrato.
? O que é ligação dinâmica?
+ A escolha do método durante a execução, conforme a classe do objeto
- A escolha do método durante a compilação, conforme o tipo da variável
- A troca do tipo de uma variável
- A escolha do método pelo número de parâmetros
= A última opção descreve a sobrecarga, resolvida na compilação.
? Em Java, uma classe pode
+ implementar várias interfaces e estender uma única classe
- estender várias classes e implementar uma interface
- estender e implementar quantas quiser
- implementar no máximo uma interface
= A herança única evita conflitos de estado entre duas mães.

# Coesão, acoplamento e SOLID
> SOLID
Dois programas podem ter as mesmas classes e funcionar igual; num, uma mudança leva dez minutos, no outro, uma semana de sustos. A diferença tem dois nomes: **coesão** e **acoplamento**.

- **Coesão:** quanto as partes de uma classe têm a ver umas com as outras. Queremos alta.
- **Acoplamento:** quanto uma classe depende das outras. Queremos baixo.

O **SOLID** reúne cinco princípios que levam a isso. Não são leis; são perguntas a fazer quando algo está difícil de mudar.

## S: responsabilidade única

Uma classe deve ter **um motivo para mudar**. Se `Relatorio` calcula os números, monta o HTML e envia o e-mail, ela muda quando muda a conta, o visual ou o servidor. São três classes.

## O: aberto e fechado

Aberto para extensão, fechado para modificação. Acrescentar um comportamento deveria ser **escrever código novo**, e não mexer no que já funciona.

```python rodar
class SemDesconto:
    def aplicar(self, v):
        return v

class Estudante:
    def aplicar(self, v):
        return v * 0.5

class Cupom:
    def __init__(self, valor):
        self.valor = valor
    def aplicar(self, v):
        return max(0, v - self.valor)

def total(preco, descontos):
    for d in descontos:
        preco = d.aplicar(preco)
    return preco

print(total(100, [Estudante()]))
print(total(100, [Estudante(), Cupom(20)]))
print(total(100, [Cupom(20), Estudante()]))
```

Um desconto novo é uma classe nova. A função `total` fica fechada. Note as duas últimas linhas: a ordem dos descontos muda o preço. O desenho deixou visível uma regra de negócio que precisa ser decidida.

## L: substituição de Liskov

Onde se espera a mãe, qualquer filha deve servir, **sem surpresas**. Se `Pinguim` herda de `Ave` e `voar()` lança um erro, quem recebe uma ave não pode confiar em `voar()`. O problema não está no pinguim, e sim em ter dito que toda ave voa. O nome é de Barbara Liskov, ganhadora do Prêmio Turing.

## I: segregação de interfaces

Ninguém deve depender de métodos que não usa. Uma interface `Maquina` com `imprimir`, `escanear` e `enviarFax` obriga a impressora simples a fingir. Prefira três interfaces pequenas.

## D: inversão de dependência

As regras importantes não devem depender de detalhes. Os dois dependem de uma abstração.

```passos Virando a seta
[ Matrícula ] ----> [ BancoMySQL ]
> A regra de negócio conhece o banco. Trocar o banco mexe na regra, e testá-la exige um banco ligado.
---
[ Matrícula ] ----> ( Repositório )
> A regra passa a pedir só o que precisa: "algo que guarde e busque alunos".
---
[ Matrícula ] ----> ( Repositório ) <---- [ BancoMySQL ]
                                    <---- [ MemóriaParaTestes ]
> O banco é que se adapta ao contrato. A seta do detalhe agora aponta para dentro.
```

## Sinais de alerta

- Para mudar uma coisa, você edita sete arquivos.
- Uma classe com mil linhas e nome vago, como `Gerenciador` ou `Utils`.
- `a.getB().getC().getD().fazer()`: você conhece a família inteira. A **lei de Demeter** aconselha falar só com os amigos próximos.
- Testar uma regra simples exige montar meio sistema.

## Sem exagero

Aplicar SOLID em tudo desde o primeiro dia produz o oposto: cinquenta interfaces com uma única implementação cada, e ninguém acha onde a coisa acontece. Uma boa medida é esperar a **segunda** ou terceira variação antes de abstrair. Enquanto houver um só tipo de desconto, uma conta direta basta.

?? "Classes pequenas são sempre melhores". Concorda?
== Não. Quebrar uma ideia coesa em dez pedaços aumenta o acoplamento: para entender uma ação, é preciso saltar entre dez arquivos.
== O tamanho é consequência. A pergunta certa é se o que está junto muda junto.

? Uma classe calcula salários, gera PDF e envia e-mails. Qual princípio ela fere mais claramente?
+ Responsabilidade única
- Substituição de Liskov
- Segregação de interfaces
- Aberto e fechado
= Há três motivos diferentes para ela mudar.
? Uma classe filha lança "não suportado" em um método herdado. Que princípio está em risco?
+ Substituição de Liskov
- Responsabilidade única
- Inversão de dependência
- Encapsulamento
= Quem recebe a filha no lugar da mãe leva um susto. A hierarquia prometeu mais do que podia.
? O que se deseja em um bom projeto?
+ Alta coesão e baixo acoplamento
- Baixa coesão e alto acoplamento
- Alta coesão e alto acoplamento
- Baixa coesão e baixo acoplamento
= O que pertence à mesma ideia fica junto, e as ideias dependem pouco umas das outras.

# Padrões de projeto
> Padrões
Um **padrão de projeto** é uma solução conhecida para um problema que se repete, com um nome combinado. O nome é metade do valor: dizer "usei um Observer" explica em uma palavra o que tomaria um parágrafo. Os 23 clássicos foram reunidos em 1994 por quatro autores, a "gangue dos quatro". Estes são os que mais aparecem.

## Strategy: trocar o algoritmo

Você já o usou na aula de composição: o ataque do robô é um objeto trocável. Use quando houver várias formas de fazer a mesma coisa. Em linguagens com funções como valores, basta passar a função: `sorted(lista, key=...)` é um Strategy de uma linha.

## Observer: avise quem se interessa

Quando a pontuação muda, o placar, o som e o histórico precisam reagir. A partida não deveria conhecer nenhum deles.

```python rodar
class Partida:
    def __init__(self):
        self.pontos = 0
        self.interessados = []

    def observar(self, funcao):
        self.interessados.append(funcao)

    def marcar(self, p):
        self.pontos += p
        for avisar in self.interessados:
            avisar(self.pontos)

historico = []
jogo = Partida()
jogo.observar(lambda p: print("placar:", p))
jogo.observar(historico.append)
jogo.observar(lambda p: print("som de vitória!") if p >= 10 else None)
jogo.marcar(5)
jogo.marcar(7)
print("histórico:", historico)
```

Cliques de botão, notificações e planilhas funcionam assim. O cuidado: quem se inscreve e nunca se retira continua na lista, e isso segura memória.

## Factory: quem cria decide

Quando a escolha da classe depende de um dado, concentre a decisão num lugar.

```python rodar
class Ultrassom:
    def ler(self): return "distância"
class Cor:
    def ler(self): return "vermelho"

TIPOS = {"ultrassom": Ultrassom, "cor": Cor}

def criar_sensor(tipo):
    if tipo not in TIPOS:
        raise ValueError("sensor desconhecido: " + tipo)
    return TIPOS[tipo]()

for t in ["cor", "ultrassom"]:
    print(t, "->", criar_sensor(t).ler())
```

O resto do programa pede "um sensor de cor" e não sabe qual classe veio.

## Adapter: o adaptador de tomada

Você tem uma biblioteca que oferece `getTemp()` em Fahrenheit, e o sistema espera `temperatura()` em Celsius. Não altere nenhum dos dois: escreva uma classe no meio que traduza. É o padrão mais útil ao integrar sistemas de terceiros, e isola o seu código deles.

## Decorator: camadas

Embrulhe um objeto em outro com a mesma interface, acrescentando algo. `Compactado(Cifrado(Arquivo("x")))` grava num arquivo, cifra e compacta, em qualquer combinação. O `@decorador` do Python é parente próximo, aplicado a funções.

## Singleton: use com desconfiança

Garante que exista um único objeto de uma classe, com acesso global. É o mais famoso e o mais criticado: é uma variável global bem-vestida, esconde dependências e atrapalha os testes. Quase sempre é melhor criar o objeto uma vez, no início do programa, e passá-lo a quem precisa.

## Resumo para reconhecer

| Situação | Padrão |
|---|---|
| Várias formas de fazer a mesma coisa | Strategy |
| Muitos precisam saber quando algo muda | Observer |
| A classe a criar depende de um dado | Factory |
| Interfaces que não se encaixam | Adapter |
| Acrescentar recursos combináveis | Decorator |
| Simplificar o uso de algo complicado | Facade |
| Construção com muitos passos | Builder |
| Desfazer e refazer ações | Command |

## O erro do entusiasta

Depois de aprender padrões, dá vontade de usar todos. Um padrão tem custo: mais classes, mais voltas. Ele deve **resolver um incômodo que você já sentiu**. Comece simples; quando a segunda variação aparecer, o padrão certo costuma se revelar.

?? Como você faria o desfazer de um editor de desenhos com o padrão Command?
== Cada ação vira um objeto com `fazer()` e `desfazer()`: mover guarda a posição antiga, apagar guarda a figura. As ações feitas vão para uma pilha.
== Ctrl+Z tira do topo e chama `desfazer()`. Aqui se encontram duas matérias: uma pilha de objetos polimórficos.

? O placar, o som e o histórico devem reagir quando a pontuação muda. Qual padrão se encaixa?
+ Observer
- Singleton
- Adapter
- Builder
= A partida avisa uma lista de interessados, sem saber quem são.
? Você precisa usar uma biblioteca cujos métodos não combinam com os do seu sistema. Qual padrão ajuda?
+ Adapter
- Observer
- Strategy
- Command
= Uma classe intermediária traduz um lado para o outro, sem alterar nenhum deles.
? Qual é a principal crítica ao Singleton?
+ Funciona como variável global, esconde dependências e atrapalha testes
- Cria um objeto novo a cada chamada, o que gasta memória demais
- Só existe em Java
- Não permite métodos
= Qualquer parte do código pode depender dele sem declarar isso, e os testes passam a dividir estado.

# Diagramas de classe
> Classes, Composição
Antes de construir uma casa, desenha-se a planta. A **UML** é uma linguagem de desenhos para software. Você não precisa dominar seus catorze diagramas; o de classes e o de sequência resolvem a maior parte das conversas.

## A caixa

```texto
+------------------------+
|        Equipe          |   nome da classe
+------------------------+
| - nome: String         |   atributos
| - pontos: int          |
+------------------------+
| + marcar(p: int): void |   métodos
| + total(): int         |
+------------------------+

+ público    - privado    # protegido
```

Num quadro branco, só o nome e dois ou três métodos já bastam. Desenhe o que ajuda a conversa, não tudo o que existe.

## As linhas

| Símbolo | Significado | Leitura |
|---|---|---|
| seta com triângulo vazio | herança | Sumo é um Robo |
| a mesma, tracejada | implementa interface | Cor implementa Sensor |
| linha simples | associação | Aluno conhece Professor |
| losango vazio | agregação | Equipe tem Jogadores |
| losango cheio | composição | Pedido é dono dos Itens |
| seta tracejada | dependência | Relatorio usa Impressora |

O losango fica do lado do **todo**. O triângulo aponta para a **mãe**.

## Quantos de cada lado

A **multiplicidade** diz quantos objetos participam: `1`, `0..1`, `*` (zero ou mais), `1..*` (um ou mais), `2..4`.

```texto
Torneio  1 ◆──────── 1..*  Partida
Partida  *  ──────── 2     Equipe
Equipe   1 ◇──────── 1..5  Jogador
```

Leia: um torneio é composto por uma ou mais partidas; cada partida tem exatamente duas equipes; uma equipe pode estar em várias partidas e tem de um a cinco jogadores. Esses números são regras do negócio. Discuti-los no desenho custa minutos; descobri-los no código custa dias.

## Do desenho ao código

Multiplicidade `*` vira lista; `1` vira atributo obrigatório no construtor; `0..1` vira atributo que pode faltar.

```python rodar
class Partida:
    def __init__(self, equipes):
        if len(equipes) != 2:
            raise ValueError("uma partida tem exatamente 2 equipes")
        self.equipes = equipes
        self.vencedora = None

class Torneio:
    def __init__(self, nome):
        self.nome = nome
        self.partidas = []

    def criar_partida(self, a, b):
        p = Partida([a, b])
        self.partidas.append(p)
        return p

t = Torneio("Copa LACOR")
p = t.criar_partida("Faísca", "Trovão")
print(t.nome, len(t.partidas), p.equipes, p.vencedora)
```

O `Torneio` cria as partidas, porque o losango é cheio: elas nascem e morrem com ele.

## Diagrama de sequência

O de classes mostra a **estrutura**; o de sequência, a **conversa** ao longo do tempo.

```passos Um aluno se inscreve
Tela         Inscrição      Banco
 |  inscrever  |              |
 |------------>|              |
> A pessoa toca no botão, e a tela avisa a regra de negócio.
---
Tela         Inscrição      Banco
 |------------>|  há vaga?    |
 |             |------------->|
> A regra pergunta ao banco.
---
Tela         Inscrição      Banco
 |------------>|------------->|
 |             |<-------------|
 |             |  sim, 3      |
> O banco responde.
---
Tela         Inscrição      Banco
 |------------>|------------->|
 |             |<-------------|
 |             |   grava      |
 |             |------------->|
 |<------------|              |
 |  confirmada |              |
> Grava e confirma. E se duas pessoas pedirem a última vaga ao mesmo tempo? O desenho faz a pergunta aparecer.
```

## Quando desenhar

Desenhe para pensar, para explicar e para decidir em grupo. Evite manter diagramas detalhados de tudo: o código muda toda semana, e um desenho desatualizado engana. Um esquema geral, com os poucos blocos principais, envelhece bem.

?? Num sistema de biblioteca, qual é a relação entre Livro (a obra) e Exemplar (o volume na estante)?
== Um livro tem zero ou mais exemplares: `1` para `*`. São classes diferentes: título e autor são do livro; número de tombo e estado de conservação, do exemplar.
== Quem empresta leva um **exemplar**. Juntar os dois numa classe só é um erro clássico que aparece quando chega a segunda cópia.

? O que indica um losango cheio num diagrama de classes?
+ Composição: as partes não vivem sem o todo
- Herança
- Herança: a parte é um tipo especial do todo
- Um método privado
= O losango fica do lado do todo. Vazio, seria agregação.
? A multiplicidade 0..1 ao lado de Orientador, vista a partir de Aluno, significa que
+ o aluno pode ter um orientador ou nenhum
- o aluno tem pelo menos um orientador
- o orientador tem no máximo um aluno
- há exatamente um orientador em todo o sistema
= O número junto a uma classe diz quantos dela se ligam a cada objeto do outro lado.
? Qual diagrama mostra a ordem das mensagens entre objetos?
+ De sequência
- De classes
- De casos de uso
- De implantação
= O tempo corre de cima para baixo, e cada seta é uma mensagem.

# Interfaces: o contrato antes da peça @11
A tomada da sua casa não sabe se vai receber um abajur ou um secador. Ela promete um formato. Quem respeita o formato, funciona. Uma **interface** é a tomada do programa.

## Só a promessa

Uma interface diz **o que** se pode pedir, e não **como** é feito:

```java
interface Sensor {
    double ler();
    String unidade();
}
class Ultrassom implements Sensor {
    public double ler() { return medirEco() / 58.0; }
    public String unidade() { return "cm"; }
}
```

Quem recebe um `Sensor` funciona com qualquer um, inclusive com os que serão inventados no ano que vem.

Em Python não é preciso declarar: se tem o método, serve. É a **tipagem do pato**: se anda como pato e grasna como pato, é um pato.

```python rodar
class Ultrassom:
    unidade = "cm"
    def ler(self): return 23.4
class Temperatura:
    unidade = "graus"
    def ler(self): return 31.0
class DeMentira:
    unidade = "cm"
    def __init__(self, valores): self.valores = list(valores)
    def ler(self): return self.valores.pop(0)
def relatorio(sensores): return ["%.1f %s" % (s.ler(), s.unidade) for s in sensores]
print(relatorio([Ultrassom(), Temperatura()]))
def distancia_segura(sensor): return all(sensor.ler() > 10 for _ in range(3))
print("três leituras boas:", distancia_segura(DeMentira([50, 40, 30])))
print("uma leitura curta: ", distancia_segura(DeMentira([50, 4, 30])))
```

O `DeMentira` testou a regra de segurança **sem robô**. Esse é um dos maiores ganhos.

## Interface, classe abstrata ou classe?

```ligar O recurso e o que ele traz
interface = só promessas, e se pode cumprir várias
classe abstrata = promessas e um pedaço já pronto
classe comum = tudo pronto, dá para criar objetos
herança múltipla = juntar pedaços prontos, com risco de conflito
```

Use a abstrata quando os filhos dividem **código**. Use a interface quando dividem só o **papel**.

## Pequenas e do ponto de vista de quem usa

Uma interface com vinte métodos obriga todos a cumprir coisas que não fazem. Quebre: `Leitor`, `Gravador`, `Fechavel`. E escreva a interface pensando em quem **chama**: a tela de reservas precisa de "sala livre?" e "reservar", e não de tudo o que o banco sabe fazer.

```classificar Boa ou má interface?
Boa: Notificador com enviar(pessoa, texto); Ordenavel com comparar(outro); Pagamento com cobrar e estornar
Má: Gerenciador com 25 métodos; Ave com voar(), e o pinguim lança um erro; ServicoMySQL, com o nome do produto no contrato
```

## Injeção de dependência

O nome assusta, e a ideia é simples: não **crie** dentro da classe aquilo de que ela depende. **Receba** pronto.

```completar python Deixe a classe independente do tipo de aviso
class Inscricao:
    def __init__(self, {{avisador}}):
        self.avisador = {{avisador}}
    def confirmar(self, equipe):
        self.{{avisador}}.enviar(equipe, "inscrição confirmada")
```

Hoje passa-se um que manda e-mail. No teste, um que só anota. Amanhã, um de WhatsApp. A classe não muda.

?? Só existe **uma** implementação e ninguém pensa em outra. Vale criar a interface mesmo assim?
== Geralmente não: é um arquivo a mais para abrir. Criar depois é fácil.
== Vale quando a implementação fala com o mundo (rede, banco, relógio), porque o **teste** já é a segunda implementação.

? Uma interface define
+ o que um objeto sabe fazer, sem dizer como
- o código completo de uma classe
- a cor da tela
- os valores das variáveis
= Quem a implementa decide o como.
? Receber a dependência pronta, no lugar de criá-la dentro da classe,
+ permite trocá-la, inclusive por uma de mentira nos testes
- deixa o programa mais lento
- impede o uso de interfaces
- obriga a usar herança
= É a injeção de dependência.
? Se o Pinguim precisa lançar um erro em voar(), o problema é que
+ a interface promete algo que nem todos cumprem
- o pinguim não é uma ave
- falta herança múltipla
- o método deveria ser privado
= Separe em papéis menores.

# Objetos iguais, cópias e imutáveis @12
`Ponto(2, 3) == Ponto(2, 3)` é falso. Você jura que são iguais. O computador olhou para os **endereços**. Igualdade, cópia e mutação causam defeitos silenciosos, que passam por todos os testes e aparecem na sexta à noite.

## Mesmo objeto ou mesmo valor?

- **Identidade:** são a mesma coisa na memória? (`is` no Python, `==` entre objetos no Java)
- **Igualdade:** valem o mesmo? (`==` no Python, `equals` no Java)

Você define o que é "valer o mesmo":

```python rodar
class Ponto:
    def __init__(self, x, y): self.x, self.y = x, y
class PontoBom:
    def __init__(self, x, y): self.x, self.y = x, y
    def __eq__(self, o): return isinstance(o, PontoBom) and (self.x, self.y) == (o.x, o.y)
    def __hash__(self): return hash((self.x, self.y))
print("sem __eq__:", Ponto(2, 3) == Ponto(2, 3))
print("com __eq__:", PontoBom(2, 3) == PontoBom(2, 3))
visitados = {PontoBom(2, 3), PontoBom(2, 3), PontoBom(5, 1)}
print("pontos diferentes no conjunto:", len(visitados))
```

**Regra inseparável:** quem define a igualdade define o **hash**, com os mesmos campos. Se dois iguais têm hashes diferentes, o conjunto e o dicionário não os reconhecem.

## Entidade ou valor?

```classificar Compara-se pelo quê?
Valor (pelo conteúdo): uma quantia de 50 reais; uma data; uma cor; uma coordenada
Entidade (pela identidade): um aluno; um pedido; um robô com número de série
```

Dois alunos chamados Ana Souza, nascidos no mesmo dia, são **duas** pessoas. Já duas notas de 50 valem o mesmo.

## A cópia que não copia

```python rodar
turma = {"nome": "Robótica", "alunos": ["Ana", "Beto"]}
apelido = turma
rasa = dict(turma)
funda = {"nome": turma["nome"], "alunos": list(turma["alunos"])}
turma["nome"] = "Robótica 2"
turma["alunos"].append("Caio")
for nome, t in [("apelido", apelido), ("rasa   ", rasa), ("funda  ", funda)]:
    print(nome, t["nome"], t["alunos"])
```

A cópia **rasa** copiou a casca: o nome ficou, e a lista por dentro é a mesma. A **funda** copia tudo.

O parente mais famoso desse defeito no Python:

```python rodar
def inscrever(nome, lista=[]):       # a lista é criada UMA vez, na definição
    lista.append(nome)
    return lista
print(inscrever("Ana"))
print(inscrever("Beto"), "<- a Ana não devia estar aqui")
```

## Imutável: o problema some

Um objeto que **não muda** pode ser compartilhado sem medo, serve de chave e não precisa de trava entre threads. "Mudar" é criar outro:

```ordenar python Um dinheiro que não muda
class Dinheiro:
    def __init__(self, centavos):
        self._centavos = centavos
    def mais(self, outro):
        return Dinheiro(self._centavos + outro._centavos)
    def __str__(self):
        return "R$ %d,%02d" % (self._centavos // 100, self._centavos % 100)
```

`@dataclass(frozen=True)` no Python e `record` no Java fazem tudo isso, com igualdade e hash, em uma linha.

## Não entregue as chaves

Se `equipe.integrantes()` devolve a lista **interna**, qualquer um pode apagar gente sem passar pelas suas regras. Devolva uma cópia ou uma visão só de leitura.

```ligar O sintoma e a causa
some do dicionário depois de alterado = mudou um campo usado no hash
dois iguais no mesmo conjunto = igualdade sem hash
mexi na cópia e mudou o original = cópia rasa
a lista já começa cheia = valor padrão mutável
```

?? Um objeto foi posto em um conjunto e depois teve um campo alterado. `obj in conjunto` diz falso. Ele sumiu?
== Está lá, na gaveta do hash **antigo**. A busca olha a gaveta nova e não acha.
== Por isso, chaves devem ser imutáveis.

? Ao definir a igualdade de uma classe por seus campos, é preciso também definir
+ o hash, com os mesmos campos
- a ordem alfabética
- o construtor vazio
- um método de impressão
= Senão, conjuntos e dicionários se comportam errado.
? Uma cópia rasa de um objeto que contém uma lista
+ compartilha a mesma lista com o original
- copia também a lista
- apaga a lista
- transforma a lista em texto
= Só a casca é duplicada.
? Objetos imutáveis facilitam a vida porque
+ podem ser compartilhados sem que ninguém os altere
- ocupam zero memória
- não precisam de construtor
- só guardam números
= Quem precisa de outro valor cria outro objeto.

# Genéricos e coleções @13
Uma caixa que aceita qualquer coisa também entrega qualquer coisa. Você guardou um robô, e alguém pôs uma pizza. O erro só aparece quando o programa manda a pizza andar. **Genéricos** põem uma etiqueta na caixa, e o compilador passa a conferir tudo o que entra e sai.

## Antes e depois

```java
List caixa = new ArrayList();          // antes: aceita tudo
caixa.add("pizza");
Robo r = (Robo) caixa.get(0);          // explode ao rodar

List<Robo> robos = new ArrayList<>();  // depois
robos.add("pizza");                    // nem compila
Robo r2 = robos.get(0);                // sem conversão
```

O erro andou do **cliente** para o **programador**. É a melhor viagem que um erro pode fazer.

## Escrever um genérico

`T` é um tipo que será escolhido depois:

```java
class Par<A, B> {
    private final A primeiro; private final B segundo;
    Par(A a, B b) { primeiro = a; segundo = b; }
    A primeiro() { return primeiro; }
}
static <T extends Comparable<T>> T maior(List<T> itens) { ... }
```

O `extends Comparable` é um **limite**: aceito qualquer tipo, **desde que** saiba se comparar. Sem ele, não haveria como achar o maior.

Podemos imitar a conferência em Python, para ver a ideia funcionando:

```python rodar
class Caixa:
    def __init__(self, tipo): self.tipo, self.itens = tipo, []
    def por(self, item):
        if not isinstance(item, self.tipo):
            raise TypeError("esta caixa é de %s, e veio %s" % (self.tipo.__name__, type(item).__name__))
        self.itens.append(item)
        return self
pesos = Caixa(int)
pesos.por(980).por(420)
try: pesos.por("pizza")
except TypeError as e: print("recusado:", e)
print("maior:", max(pesos.itens))
```

## A pegadinha

Um Gato é um Animal. Uma `List<Gato>` é uma `List<Animal>`? **Não**. Se fosse, alguém poria um cachorro na lista de gatos.

- Se você só **lê**, aceite `? extends Animal`.
- Se só **põe**, aceite `? super Gato`.

Kotlin e C# dizem isso com `out` e `in`, que são mais fáceis de lembrar.

## Escolher a coleção

```ligar A necessidade e a coleção
ordem de chegada, com acesso pela posição = lista
sem repetidos = conjunto
achar pelo nome = mapa
sempre o mais urgente = fila de prioridade
atender na ordem, entrando e saindo pelas pontas = fila dupla
```

```python rodar
nomes = ["Ana", "Beto", "Ana", "Caio", "Beto", "Ana"]
print("sem repetidos:", sorted(set(nomes)))
vezes = {}
for n in nomes: vezes[n] = vezes.get(n, 0) + 1
print("contagem:", sorted(vezes.items()))
grupos = {}
for n in sorted(set(nomes)): grupos.setdefault(len(n), []).append(n)
print("por tamanho do nome:", sorted(grupos.items()))
```

Contar e agrupar são os dois usos de mapa que você mais vai escrever na vida.

```classificar Que coleção?
Lista: as voltas de um robô, em ordem; os passos de uma receita
Conjunto: quem já votou; as cores que apareceram
Mapa: o telefone de cada aluno; quantos pontos tem cada equipe
```

## Percorrer sem saber como é por dentro

O **iterador** deixa o mesmo `for` andar por lista, conjunto, árvore ou arquivo. Implemente-o, e a sua classe entra no clube:

```python teste Uma contagem regressiva que funciona no for
class Contagem:
    def __init__(self, inicio): self.inicio = inicio
    def __iter__(self):
        n = self.inicio
        while n > 0:
            yield n
            n -= 1
---
assert list(Contagem(3)) == [3, 2, 1]
assert sum(Contagem(4)) == 10
assert list(Contagem(0)) == []
c = Contagem(2)
assert list(c) == list(c)
```

Nunca **remova** itens da lista que está percorrendo: o laço pula elementos, ou, no Java, lança um erro. Monte outra.

?? Um método recebe `ArrayList<Aluno>`. Um colega sugere trocar para `List<Aluno>`, ou até `Iterable<Aluno>`. Por quê?
== Peça **o mínimo** de que precisa. Se só vai percorrer, qualquer coisa percorrível serve.
== Quem chama fica livre para usar outra coleção, e a sua função serve em mais lugares.

? A principal vantagem dos genéricos é
+ descobrir erros de tipo antes de rodar o programa
- diminuir o número de classes
- acelerar a internet
- dispensar os testes
= A caixa etiquetada recusa o tipo errado já na compilação.
? Uma lista de Gato não pode ser usada como lista de Animal porque
+ alguém poderia acrescentar um animal que não é gato
- Gato não é Animal
- listas não aceitam objetos
- os nomes são diferentes
= A leitura seria segura, mas a escrita, não.
? Para contar quantas vezes cada nome aparece, a coleção mais adequada é
+ o mapa, com o nome como chave
- a fila
- o conjunto
- a pilha
= Cada chave guarda a sua contagem.

# Projeto guiado: controle de um torneio
> Classes, Encapsulamento, Polimorfismo
Vamos juntar tudo num projeto pequeno, do pedido até o código, tomando decisões como se toma no trabalho.

## O pedido

"Preciso controlar um torneio de robôs. Há equipes. As partidas podem ser de sumô, em que vence quem ganhar mais rounds, ou de resgate, em que vence quem fizer mais pontos e, no empate, quem levar menos tempo. Vitória vale 3 pontos na classificação, empate vale 1."

## Passo 1: achar as responsabilidades

Substantivos: torneio, equipe, partida, sumô, resgate, classificação. Quem sabe o quê?

- **Equipe:** só o nome. Os pontos da classificação são dela? Não exatamente: eles **resultam** das partidas. Guardar os dois abre espaço para discordarem.
- **Partida:** sabe quem jogou e quem venceu. A regra muda com a modalidade, então aqui há polimorfismo.
- **Torneio:** guarda as partidas e calcula a classificação.

Essa decisão sobre os pontos vale ouro: **não guarde o que pode ser calculado**, até que o cálculo fique lento.

## Passo 2: o contrato

Toda partida responde a uma pergunta: quem venceu? A resposta é uma equipe ou `None`, em caso de empate. Com isso, o torneio não precisa saber nada sobre sumô.

## Passo 3: escrever

```python rodar
class Partida:
    def __init__(self, a, b):
        if a == b:
            raise ValueError("uma equipe não enfrenta a si mesma")
        self.a, self.b = a, b

    def vencedora(self):
        raise NotImplementedError

class Sumo(Partida):
    def __init__(self, a, b, rounds):
        super().__init__(a, b)
        self.rounds = tuple(rounds)

    def vencedora(self):
        de_a = self.rounds.count(self.a)
        de_b = self.rounds.count(self.b)
        if de_a == de_b:
            return None
        return self.a if de_a > de_b else self.b

class Resgate(Partida):
    def __init__(self, a, b, marca_a, marca_b):
        super().__init__(a, b)
        self.marca_a, self.marca_b = marca_a, marca_b

    def vencedora(self):
        pontos_a, tempo_a = self.marca_a
        pontos_b, tempo_b = self.marca_b
        chave_a = (pontos_a, -tempo_a)
        chave_b = (pontos_b, -tempo_b)
        if chave_a == chave_b:
            return None
        return self.a if chave_a > chave_b else self.b

class Torneio:
    def __init__(self):
        self._partidas = []

    def registrar(self, partida):
        self._partidas.append(partida)

    def classificacao(self):
        pontos = {}
        for p in self._partidas:
            v = p.vencedora()
            for equipe in (p.a, p.b):
                ganho = 1 if v is None else 3 if v == equipe else 0
                pontos[equipe] = pontos.get(equipe, 0) + ganho
        return sorted(pontos.items(), key=lambda par: (-par[1], par[0]))

t = Torneio()
t.registrar(Sumo("Faísca", "Trovão", ["Faísca", "Trovão", "Faísca"]))
t.registrar(Resgate("Trovão", "Cometa", (80, 120), (80, 95)))
t.registrar(Sumo("Cometa", "Faísca", ["Cometa", "Faísca"]))
for equipe, pontos in t.classificacao():
    print(equipe, pontos)

assert Resgate("A", "B", (50, 10), (40, 5)).vencedora() == "A"
assert Resgate("A", "B", (50, 10), (50, 10)).vencedora() is None
```

## Passo 4: revisar com olhos críticos

- **Encapsulamento:** `_partidas` é interna, e a classificação sai como lista nova.
- **Validação no nascimento:** uma equipe contra si mesma nem chega a existir.
- **Aberto e fechado:** uma modalidade nova, como dança, é uma classe nova. `Torneio` não muda.
- **Truque de comparação:** as tuplas `(pontos, -tempo)` são comparadas item a item. O menos inverte o tempo, porque menor é melhor.

O que ainda incomoda? As equipes são textos soltos: "Faisca" sem acento viraria outra equipe. Um próximo passo seria uma classe `Equipe`, cadastrada no torneio, e `registrar` recusaria desconhecidas.

```passos Evoluir em passos pequenos
[funciona]
> Comece com a versão mais simples que atende ao pedido.
---
[funciona] -> [testes]
> Escreva os testes antes de mexer.
---
[funciona] -> [testes] -> [melhora uma coisa]
> Mude um ponto por vez e rode os testes.
---
[funciona] -> [testes] -> [melhora] -> [testes passam] -> [guarda]
> Passou? Registre no Git e siga. Isso é refatorar: mudar a forma sem mudar o comportamento.
```

## O pedido muda

"Agora, no resgate, vitória vale 3 pontos, mas no sumô vale 2." Onde você mexeria? Um caminho: cada partida passa a responder também `pontos_da_vitoria()`, com 3 na classe-mãe e 2 em `Sumo`. O `Torneio` troca um número fixo por essa pergunta. Duas linhas. É esse o teste de um bom projeto: **a mudança pequena no pedido vira uma mudança pequena no código**.

?? Se `Equipe` guardasse seus pontos e uma partida precisasse ser anulada, o que aconteceria?
== Seria preciso lembrar de descontar das duas equipes exatamente o que foi somado. Se alguém esquecer, a classificação fica errada para sempre.
== Calculando a partir das partidas, basta remover a partida da lista. Uma única fonte da verdade não tem com quem discordar.

? Por que os pontos da classificação não ficam guardados na equipe, neste projeto?
+ Podem ser calculados das partidas, e guardar os dois permitiria que discordassem
- Uma equipe não pode ter atributos numéricos, segundo as regras da orientação a objetos
- Ficaria mais lento somar
- Porque Python não permite
= Uma informação calculada a partir de outra não precisa de uma segunda cópia para manter em dia.
? Para incluir uma modalidade nova, o que precisa mudar na classe Torneio?
+ Nada
- O cálculo da classificação
- O método registrar
- Um if com o nome da modalidade
= Torneio só depende de vencedora(). A classe nova cumpre esse contrato.
? O que é refatorar?
+ Melhorar a estrutura do código sem mudar o que ele faz
- Acrescentar funções novas
- Reescrever o código do zero, em outra linguagem
- Corrigir erros de cálculo
= Os testes garantem que o comportamento continuou igual.
