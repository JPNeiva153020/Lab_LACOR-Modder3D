mercado: Vagas de nuvem e DevOps estão entre as mais bem pagas. Os provedores têm planos grátis para aprender: comece publicando um projeto pequeno, com monitoramento.
referencias:
- Maarten van Steen e Andrew Tanenbaum. [Distributed Systems](https://www.distributed-systems.net/). A 4ª edição digital é gratuita no site do autor.
- George Coulouris e outros. **Sistemas distribuídos: conceitos e projeto**. O livro-texto mais usado em português.
- Martin Kleppmann. **Designing Data-Intensive Applications**. O preferido de quem trabalha na área.
- [Site Reliability Engineering](https://sre.google/books/). Livros gratuitos do Google sobre manter sistemas no ar.

# Muitas máquinas, um sistema
> Conceitos, Escala
Um sistema distribuído, disse Leslie Lamport, é aquele em que a falha de um computador que você nem sabia que existia deixa o seu inutilizável. É piada e definição ao mesmo tempo.

## Por que dividir

- **Tamanho:** a carga não cabe em uma máquina.
- **Confiança:** uma cai, as outras seguem.
- **Distância:** um servidor perto de cada pessoa.
- **Natureza:** um caixa eletrônico e o banco já **são** separados.

Se nenhum desses motivos existe, **não divida**. Um único servidor bem feito aguenta muito mais do que se imagina.

## Duas formas de crescer

| | Vertical | Horizontal |
|---|---|---|
| Como | máquina maior | mais máquinas |
| Mudança no código | nenhuma | pode ser grande |
| Limite | a maior máquina à venda | quase nenhum |
| Se quebrar | tudo para | perde uma parte |

## O que complica tudo

Três coisas que você tem num programa comum e **perde** aqui:

1. **Memória em comum.** Só há mensagens.
2. **Relógio em comum.** Cada máquina tem o seu, e eles discordam.
3. **Falha total.** Aqui, a falha é **parcial**: metade funciona, e a outra metade, quem sabe.

```passos O pedido sem resposta
A ---- "tire 50 reais" ----> B
> A manda e espera.
---
A ---- X
> Hipótese 1: o pedido se perdeu. Nada aconteceu.
---
A ---- "tire 50" ----> B (fez)  X ---- "ok"
> Hipótese 2: B fez, e a resposta se perdeu.
---
A ---- "tire 50" ----> B (ocupado, vai fazer daqui a pouco)
> Hipótese 3: ainda vai fazer.
---
para A, as três são IDÊNTICAS: silêncio
> Não existe jeito de saber. Este é o problema central da área.
```

## Idempotência: a saída

Se não dá para saber, repita. E faça com que repetir **não cause dano**. Mande junto um identificador único:

```python rodar
import random
random.seed(4)
saldo, feitos = 100, {}

def servidor(pedido_id, valor):
    global saldo
    if pedido_id not in feitos:
        saldo -= valor
        feitos[pedido_id] = saldo
    return feitos[pedido_id]

def cliente(pedido_id, valor):
    tentativas = 0
    while True:
        tentativas += 1
        if random.random() < 0.4: continue              # pedido perdido
        r = servidor(pedido_id, valor)
        if random.random() < 0.4: continue              # resposta perdida
        return r, tentativas

for i in range(3):
    r, t = cliente("pagamento-%d" % i, 10)
    print("pagamento", i, "-> saldo", r, "em", t, "tentativa(s)")
print("saldo final:", saldo)
```

Várias tentativas, três débitos. Todo sistema de pagamento sério funciona assim.

## As ilusões clássicas

Peter Deutsch listou o que os iniciantes supõem, e é falso: a rede é confiável; a latência é zero; a banda é infinita; a rede é segura; a topologia não muda; há um único administrador; transportar não custa nada; a rede é homogênea.

Uma chamada de função leva nanossegundos. Pela rede, meio milissegundo no mesmo prédio e 150 ms entre continentes. Esconder isso atrás de uma função com nome bonito não muda a física.

?? Quais destas operações são idempotentes: "defina o volume em 30", "aumente o volume em 5", "apague o arquivo X", "acrescente uma linha ao registro"?
== A primeira e a terceira: repetir leva ao mesmo estado final.
== As outras, não. Para torná-las seguras, use um identificador por pedido, ou transforme-as: "o volume passa a ser 35".

? O que é uma falha parcial?
+ Uma parte do sistema falha enquanto o resto continua funcionando
- Um erro que dura pouco tempo
- Uma falha que só atinge o usuário
- O desligamento de todas as máquinas por apenas alguns poucos segundos
= É a marca dos sistemas distribuídos, e o que torna difícil saber o que aconteceu.
? Uma operação idempotente é aquela que
+ pode ser repetida sem mudar o resultado
- nunca falha
- é executada por duas máquinas ao mesmo tempo
- não usa a rede
= Diante do silêncio, dá para tentar de novo sem medo.
? Acrescentar mais servidores iguais é escalar
+ horizontalmente
- verticalmente
- temporariamente
- por software
= Vertical é trocar por uma máquina maior.

# Balancear a carga
> Balanceamento, Escala
Com dez servidores iguais, alguém precisa decidir quem atende. É o **balanceador de carga**: um endereço único na frente, distribuindo atrás.

## Como escolher

- **Rodízio** (*round-robin*): um para cada, em ordem. Bom se os pedidos são parecidos.
- **Menos conexões:** para o mais livre. Bom se variam muito.
- **Ao acaso, melhor de dois:** sorteie dois e escolha o menos ocupado. Quase tão bom quanto olhar todos, e muito mais barato.
- **Por hash:** a mesma pessoa sempre no mesmo servidor.

```python rodar
import random
def simular(escolher, n=10, pedidos=2000):
    random.seed(7)
    carga = [0] * n
    for i in range(pedidos):
        carga[escolher(carga, i)] += 1 if random.random() < 0.9 else 10
    return max(carga), min(carga)

def dois(c, i):
    a, b = random.randint(0, len(c) - 1), random.randint(0, len(c) - 1)
    return a if c[a] <= c[b] else b

for nome, f in [("ao acaso", lambda c, i: random.randint(0, len(c) - 1)),
                ("rodízio", lambda c, i: i % len(c)),
                ("melhor de dois", dois),
                ("menos carregado", lambda c, i: c.index(min(c)))]:
    mx, mn = simular(f)
    print("%-16s mais cheio %d   mais vazio %d" % (nome, mx, mn))
```

Veja quanto se ganha ao comparar apenas dois.

## Está vivo?

O balanceador pergunta a cada poucos segundos: `GET /saude`. Falhou três vezes, sai da lista. Voltou, retorna.

O que `/saude` deve conferir? Se ela testar o banco, e o banco tropeçar, **todos** os servidores saem de uma vez, e um problema pequeno vira um apagão. Separe: "estou vivo?" (senão, reinicie) e "posso receber?" (senão, me poupe).

## Sem estado

Para que qualquer servidor atenda qualquer pessoa, nada pode ficar guardado **nele**. A sessão vai para um lugar comum (Redis, banco) ou para um cookie assinado. Arquivos enviados vão para um serviço de armazenamento, e não para o disco local.

Um servidor sem estado pode morrer a qualquer hora. Essa é a meta.

## Dividir os dados

E quando o **banco** não cabe em uma máquina? **Particionamento** (*sharding*): alunos de A a M num banco, de N a Z noutro. Ou por hash da chave. Mas o hash simples tem um defeito:

```passos O que acontece ao acrescentar um servidor
servidor = hash(chave) % 4
> Quatro servidores. Simples e equilibrado.
---
servidor = hash(chave) % 5
> Entrou o quinto. Quase todas as chaves mudam de lugar!
---
hash consistente: servidores e chaves em um círculo
> Cada chave pertence ao próximo servidor no sentido do relógio.
---
entra o quinto em um ponto do círculo
> Só as chaves daquele arco mudam: cerca de 1/5.
```

```python rodar
import hashlib
def h(t): return int.from_bytes(hashlib.sha256(t.encode()).digest()[:6], "big")
chaves = ["aluno%d" % i for i in range(600)]

mudou = sum(h(c) % 4 != h(c) % 5 for c in chaves)
print("resto da divisão: %.0f%% das chaves mudam" % (100 * mudou / 600))

def anel(n): return sorted((h("s%d-%d" % (s, v)), s) for s in range(n) for v in range(30))
def dono(a, c):
    x, lo, hi = h(c), 0, len(a)
    while lo < hi:
        m = (lo + hi) // 2
        if a[m][0] < x: lo = m + 1
        else: hi = m
    return a[lo % len(a)][1]
a4, a5 = anel(4), anel(5)
print("hash consistente: %.0f%%" % (100 * sum(dono(a4, c) != dono(a5, c) for c in chaves) / 600))
```

Cassandra e DynamoDB usam essa ideia. Particionar tem um preço alto: consultas que cruzam partições ficam caras. Deixe para quando não houver outro jeito. Antes: índices, cache, réplicas de leitura, máquina maior.

## A partição quente

Particionar por usuário parece ótimo, até uma celebridade com cem milhões de seguidores cair numa delas. Sempre pergunte: a carga é **uniforme**?

?? Um site usa rodízio entre 4 servidores e guarda o carrinho de compras na memória de cada um. Os clientes reclamam que o carrinho "some e volta". Por quê?
== Cada pedido cai em um servidor diferente, e só um deles conhece aquele carrinho.
== Remendo: prender a pessoa a um servidor. Mas, se ele cair, o carrinho vai junto. Certo: guardar o carrinho fora, num lugar que todos leem.

? Para que qualquer servidor possa atender qualquer pedido, eles devem
+ não guardar estado localmente
- ter o mesmo endereço IP
- ficar na mesma sala
- atender uma única pessoa por vez
= Sessões e arquivos vão para um lugar compartilhado.
? Qual a vantagem do hash consistente?
+ Poucas chaves mudam de lugar ao acrescentar ou remover um servidor
- Ele cifra os dados
- Ele elimina a necessidade de réplicas
- Todas as chaves são redistribuídas por igual a cada novo servidor que entra
= Com o resto da divisão, quase tudo mudaria.
? Um teste de saúde que falha quando o banco está lento pode
+ tirar todos os servidores do ar ao mesmo tempo
- aumentar a velocidade do banco naquele momento
- impedir ataques
- corrigir o banco
= Todos dependem do mesmo banco, e todos seriam considerados doentes juntos.

# Replicar os dados
> Consistência, Falhas
Uma cópia só é um acidente esperando a hora. Com três, você sobrevive a perdas e lê mais rápido. O problema muda de lugar: agora as cópias precisam **concordar**.

@replicas

## Líder e seguidores

A forma mais comum. Um **líder** recebe as gravações e manda para os **seguidores**, que atendem leituras.

- **Síncrona:** só confirma quando o seguidor também gravou. Seguro e mais lento.
- **Assíncrona:** confirma logo. Rápido, mas, se o líder morrer, os últimos dados somem.
- **Meio-termo:** espera **um** seguidor.

## O atraso aparece na tela

```passos "Cadê meu comentário?"
Ana publica -> líder grava
> O líder confirma: "publicado!".
---
Ana recarrega -> leitura vai para um seguidor, 200 ms atrasado
> Ele ainda não recebeu.
---
Ana: "sumiu!" e publica de novo
> Agora há dois comentários.
---
solução: por alguns segundos, Ana lê do líder
> Garantia de "ler o que eu mesmo escrevi".
```

## Níveis de consistência

Do mais forte ao mais fraco:

| Nível | Promessa |
|---|---|
| Linearizável | como se houvesse uma única cópia |
| Causal | uma resposta nunca aparece antes da pergunta |
| Ler o que escrevi | vejo minhas próprias mudanças |
| Eventual | um dia todas ficam iguais, se pararem de escrever |

Mais forte é mais fácil de programar e mais lento. Escolha **por dado**: o saldo pede o primeiro; as curtidas, o último.

## Quóruns

Com N cópias, grave em W e leia de R. Se **W + R > N**, os grupos se cruzam, e toda leitura encontra ao menos uma cópia nova.

```python rodar
import random
random.seed(2)
def leituras_velhas(n, w, r, vezes=600):
    velhas = 0
    for i in range(vezes):
        copias = sorted([1] * w + [0] * (n - w), key=lambda x: random.random())    # 1 = versão nova
        lidas = set()
        while len(lidas) < r: lidas.add(random.randint(0, n - 1))
        velhas += max(copias[j] for j in lidas) == 0
    return 100 * velhas / vezes

for n, w, r in [(3, 1, 1), (3, 2, 1), (3, 2, 2), (3, 3, 1), (5, 3, 3)]:
    print("N=%d W=%d R=%d  W+R>N? %-3s  leituras desatualizadas: %.0f%%" % (n, w, r, "sim" if w + r > n else "não", leituras_velhas(n, w, r)))
```

Com N=3 e W=R=2, uma máquina pode cair, e tudo segue.

## Duas pessoas escrevem ao mesmo tempo

Em sistemas que aceitam gravação em vários lugares, há **conflitos**. Saídas:

- **A última vence.** Simples; perde dados. E "última" segundo qual relógio?
- **Guardar as duas** e deixar alguém decidir. É o que o Git faz.
- **CRDT:** estruturas que se juntam sem conflito, em qualquer ordem. Editores colaborativos usam.

```python rodar
class Contador:                       # um CRDT: cada nó soma só no seu espaço
    def __init__(self, eu): self.eu, self.n = eu, {}
    def mais(self): self.n[self.eu] = self.n.get(self.eu, 0) + 1
    def juntar(self, outro):
        for k, v in outro.n.items(): self.n[k] = max(self.n.get(k, 0), v)
    def valor(self): return sum(self.n.values())

a, b = Contador("a"), Contador("b")
for i in range(3): a.mais()
for i in range(2): b.mais()          # sem conexão entre eles
a.juntar(b)
b.juntar(a)
b.juntar(a)                           # repetir não estraga
print(a.valor(), b.valor())
```

## Réplica não é backup

Um `DELETE` errado se replica em milissegundos. Backup é uma cópia **parada no tempo**, guardada em outro lugar. Você precisa dos dois.

?? Um banco com 5 cópias usa W = 3. Qual o menor R que garante ler o dado mais novo? E quantas máquinas podem cair sem parar as gravações?
== R = 3, porque 3 + 3 = 6 > 5.
== Para gravar, são necessárias 3 vivas. Portanto, 2 podem cair.

? Em um sistema com N = 3, W = 2 e R = 2, toda leitura
+ encontra ao menos uma cópia atualizada
- pode vir de uma cópia antiga
- precisa de três máquinas
- vai ao líder
= Como 2 + 2 > 3, os conjuntos sempre têm uma máquina em comum.
? O que é consistência eventual?
+ As cópias ficam iguais depois de algum tempo, se não houver novas gravações
- Toda leitura devolve a gravação mais recente, em qualquer uma das cópias do dado
- Toda leitura traz o valor mais novo
- Os dados só são conferidos em eventos
= Serve bem para curtidas e contadores, e mal para saldos.
? Por que uma réplica não substitui o backup?
+ Um apagamento por engano também é replicado
- Réplicas são mais lentas
- Réplicas não guardam textos
- Backup é obrigatório por lei
= O backup permite voltar a um momento anterior ao erro.

# O teorema CAP
> CAP, Consistência
Em 2000, Eric Brewer enunciou um limite: quando a rede se parte, um sistema com cópias precisa escolher entre **responder** e **estar certo**. Não dá para ter os dois.

## As três letras

- **C** (consistência): todos veem o mesmo dado, o mais recente.
- **A** (disponibilidade): todo pedido recebe uma resposta útil.
- **P** (tolerância a partição): continua funcionando mesmo com a rede cortada.

```passos Dois bancos e um cabo rompido
[Aracaju: saldo 100] ======== [Recife: saldo 100]
> Rede boa: as cópias se falam, e tudo está certo.
---
[Aracaju: 100]  ====X====  [Recife: 100]
> O cabo foi cortado. As duas estão vivas e não se enxergam.
---
saque de 80 em Aracaju: 20         em Recife, alguém pede 80
> E agora? Recife não sabe do saque.
---
opção CP: Recife responde "tente mais tarde"
> Consistente, mas indisponível.
---
opção AP: Recife entrega os 80
> Disponível, mas inconsistente. O saldo real virou -60, e alguém acertará depois.
```

## O que ele NÃO diz

"Escolha dois de três" é um resumo ruim. Você não escolhe o P: cabos **vão** romper. A escolha é entre C e A, e **só durante a partição**. No resto do tempo, dá para ter os dois.

E a escolha não é do sistema inteiro, e sim de **cada operação**: um site pode mostrar produtos (A) e travar o pagamento (C).

## PACELC: a versão completa

Se há **P**artição, escolha entre **A** e **C**. **E**, senão, entre **L**atência e **C**onsistência. Mesmo com a rede boa, conferir com as outras cópias custa tempo.

| Sistema | Na partição | No normal |
|---|---|---|
| PostgreSQL com réplica síncrona | C | C |
| DynamoDB, Cassandra (padrão) | A | latência |
| Spanner, CockroachDB | C | C |

## O exemplo do banco surpreende

Caixas eletrônicos costumam escolher **A**! Sem conexão, permitem saques pequenos e acertam depois. O prejuízo eventual é menor que o de deixar todos sem dinheiro. É uma decisão de **negócio**, e não de tecnologia.

```python rodar
class Copia:
    def __init__(self, nome, modo): self.nome, self.modo, self.saldo, self.pendentes = nome, modo, 100, []
    def sacar(self, v, conectado, outra, limite=30):
        if conectado:
            if self.saldo < v: return "saldo insuficiente"
            self.saldo -= v
            outra.saldo = self.saldo
            return "ok"
        if self.modo == "CP": return "indisponível"
        if self.modo == "AP" and v > limite: return "sem conexão, até %d" % limite
        self.saldo -= v
        self.pendentes.append(v)
        return "ok (acerto depois)"

for modo in ["CP", "AP"]:
    a, b = Copia("Aracaju", modo), Copia("Recife", modo)
    print(modo, "| conectado:", a.sacar(50, True, b), "| rede partida:", a.sacar(30, False, b), "/", b.sacar(30, False, a), end=" ")
    real = 50 - sum(a.pendentes) - sum(b.pendentes)
    print("| saldo verdadeiro ao reconectar:", real)
```

No modo AP, os dois saques de 30 passaram, com 50 na conta: o saldo ficou negativo em 10. O **limite** controla o tamanho do estrago.

## Projetar para a reconciliação

Quem escolhe A precisa responder: ao reconectar, como as versões se juntam? Um carrinho de compras une os itens dos dois lados, e um item apagado pode reaparecer. Um saldo soma os lançamentos. Um texto pede ajuda a um humano.

A melhor pergunta para quem encomenda o sistema não é "quer consistência ou disponibilidade?". É: **"se a conexão cair, prefere recusar o cliente ou correr o risco de um erro que consertamos depois?"**

?? Um sistema de reserva de assentos de cinema fica sem conexão entre duas cidades. CP ou AP?
== Depende do custo. AP pode vender o mesmo assento duas vezes, com briga na sala. CP recusa vendas.
== Um caminho do meio: reservar para cada cidade uma parte dos assentos. Cada lado vende os seus sem consultar o outro. Muitas vezes, mudar o problema vale mais do que escolher uma letra.

? O teorema CAP obriga a escolher quando
+ a rede entre as cópias se parte
- o sistema tem muitos usuários ativos
- o disco enche
- há apenas um servidor
= Com a rede boa, é possível ter consistência e disponibilidade.
? Um sistema que recusa pedidos durante a partição, para não errar, prefere
+ consistência
- disponibilidade
- latência baixa
- as duas
= É um sistema CP. Quem responde mesmo sem ter certeza é AP.
? Caixas eletrônicos que liberam saques pequenos sem conexão mostram que
+ a escolha é de negócio, comparando o custo do erro com o de parar
- bancos não se importam com o saldo
- o teorema CAP está errado
- a consistência é sempre obrigatória quando o sistema lida com dinheiro
= O limite do valor controla o tamanho do prejuízo possível.

# Tempo e ordem
> Relógios, Consistência
"O que aconteceu primeiro?" Numa máquina, a resposta é óbvia. Em duas, com relógios que discordam por milissegundos, pode não haver resposta.

## Relógios mentem

Um cristal de quartzo adianta ou atrasa segundos por dia. O **NTP** corrige pela internet, com erro de alguns milissegundos, e pode até **voltar** no tempo.

Consequência: nunca meça duração com a hora do dia. Use o relógio **monotônico**, que só avança (`time.monotonic()`, `performance.now()`).

E nunca decida quem escreveu por último comparando horários de máquinas diferentes:

```python rodar
eventos = [("servidor A", 1000 + 0, "nome = Ana"), ("servidor B", 1005 - 30, "nome = Ana Clara")]
print("ordem real: A escreveu primeiro, B corrigiu 5 ms depois")
print("vence pelo horário:", max(eventos, key=lambda e: e[1])[2], "(o relógio de B está 30 ms atrasado)")
```

A correção foi descartada, sem nenhum erro no registro.

## O relógio de Lamport

Em 1978, Leslie Lamport percebeu: muitas vezes não precisamos da **hora**, e sim da **ordem**. Uma causa vem antes do efeito. Regras:

1. Cada máquina tem um contador e soma 1 a cada evento.
2. Toda mensagem leva o contador.
3. Quem recebe faz `meu = max(meu, recebido) + 1`.

```passos Três máquinas conversando
A: 1 (envia a B)      B: 0          C: 1
> Cada uma no seu ritmo. C fez algo sozinha.
---
A: 1                  B: max(0, 1) + 1 = 2
> Receber só pode vir depois de enviar.
---
B: 3 (envia a C)      C: max(1, 3) + 1 = 4
> A ordem de causa e efeito foi preservada: 1 < 2 < 3 < 4.
---
e o evento 1 de C, comparado ao evento 1 de A?
> Ninguém influenciou ninguém. São concorrentes: não há "antes".
```

Se X causou Y, então L(X) < L(Y). O contrário **não** vale: um número menor não prova causa.

## Relógios vetoriais

Para saber se dois eventos são **concorrentes**, guarde um contador por máquina.

```python rodar
def comparar(a, b):
    menor = all(x <= y for x, y in zip(a, b))
    maior = all(x >= y for x, y in zip(a, b))
    if menor and maior: return "iguais"
    if menor: return "o 1º veio antes"
    if maior: return "o 2º veio antes"
    return "CONCORRENTES: conflito a resolver"

v = {"original": [1, 0, 0], "edição da Ana": [2, 0, 0], "edição do Beto": [1, 1, 0], "juntando as duas": [2, 1, 1]}
for x, y in [("original", "edição da Ana"), ("edição da Ana", "edição do Beto"), ("edição do Beto", "juntando as duas")]:
    print("%s x %s: %s" % (x, y, comparar(v[x], v[y])))
```

É assim que um sistema distingue "versão mais nova" de "duas edições ao mesmo tempo".

## Ordem total

Às vezes é preciso que **todos** vejam a mesma sequência: um extrato, uma fila de comandos. Dois caminhos:

- **Um dono da ordem:** uma máquina numera. Simples; se ela cair, é preciso eleger outra.
- **Consenso:** todas concordam, uma posição por vez. É o assunto da próxima aula.

O Google foi por outro lado: pôs GPS e relógios atômicos em seus centros de dados e criou uma hora com **margem de erro conhecida**. O sistema espera a incerteza passar antes de confirmar. São uns poucos milissegundos.

## Na prática

- Guarde datas em **UTC** e converta só na tela.
- Tenha uma sequência do banco para ordenar, em vez da hora.
- IDs que já nascem ordenados (UUIDv7, ULID) ajudam nos índices.
- O horário de verão pode voltar. Use a biblioteca de fusos, nunca `- 3 horas`.

?? Dois eventos têm marcas de Lamport 5 e 9. O que você pode concluir?
== Que o 9 não causou o 5. Só isso.
== O 5 pode ter causado o 9 ou podem ser independentes. Para decidir, é preciso o relógio vetorial.

? Como atualizar o relógio de Lamport ao receber uma mensagem com marca 7, estando em 4?
+ Passa a 8
- Passa a 5
- Passa a 7
- Continua em 4
= max(4, 7) + 1 = 8.
? Dois eventos são concorrentes quando
+ nenhum dos dois pode ter influenciado o outro
- ocorrem no mesmo milissegundo
- acontecem na mesma máquina
- têm o mesmo resultado
= Não se trata de simultaneidade no relógio, e sim da falta de ligação causal.
? Para medir quanto tempo uma função levou, deve-se usar
+ um relógio monotônico
- a hora do dia
- o relógio de outra máquina
- o fuso horário local
= A hora do dia pode ser corrigida e até voltar durante a medição.

# Consenso
> Consenso, Falhas
Cinco servidores precisam concordar sobre uma coisa só: quem é o líder. Mensagens se perdem, máquinas caem e voltam. Como garantir que nunca haverá **dois** líderes?

## Por que é difícil

Há uma prova famosa, de 1985 (Fischer, Lynch e Paterson): se as mensagens podem demorar qualquer tempo e uma máquina pode falhar, **nenhum** algoritmo garante consenso em tempo limitado. Na prática, contorna-se com prazos e um pouco de sorte: a segurança é garantida sempre, e o progresso, quase sempre.

## A maioria

O truque central: qualquer decisão precisa de **mais da metade**. Duas maiorias de um mesmo grupo sempre têm alguém em comum, e essa pessoa não vota duas vezes.

| Máquinas | Maioria | Falhas toleradas |
|---|---|---|
| 3 | 2 | 1 |
| 4 | 3 | 1 |
| 5 | 3 | 2 |
| 7 | 4 | 3 |

Quatro não toleram mais que três. Por isso, usam-se números **ímpares**.

## Raft

O Paxos, de Lamport, é correto e famoso por ser difícil. Em 2014, Diego Ongaro e John Ousterhout criaram o **Raft** com um objetivo incomum: ser **compreensível**.

```passos Uma eleição
S1 líder    S2    S3    S4    S5       mandato 1
> O líder manda um sinal de vida a cada 50 ms.
---
S1 X        S2 ...  S3 ...  S4 ...  S5 ...
> Caiu. Cada um espera um tempo ALEATÓRIO, de 150 a 300 ms.
---
S3: "mandato 2, votem em mim!"
> O prazo de S3 acabou primeiro. O sorteio evita que todos se candidatem juntos.
---
S3 recebe votos de S2, S4 e o próprio: 3 de 5
> Maioria: é o novo líder. Cada um vota uma vez por mandato.
---
S1 volta, achando que é líder do mandato 1
S3: "estamos no mandato 2"  ->  S1 vira seguidor
> O número do mandato derruba líderes antigos.
```

```python rodar
import random
random.seed(11)
def eleicao(vivos, total=5):
    mandato, rodadas = 1, 0
    while rodadas < 10:
        rodadas += 1
        mandato += 1
        prazos = {s: random.randint(150, 300) for s in vivos}
        primeiro = min(prazos.values())
        candidatos = [s for s in vivos if prazos[s] - primeiro < 10]    # quase juntos: dividem votos
        votos = {c: 1 for c in candidatos}
        for s in vivos:
            if s not in candidatos: votos[random.choice(candidatos)] += 1
        for c in votos:
            if votos[c] > total // 2: return "líder S%d no mandato %d, com %d votos" % (c, mandato, votos[c])
    return "sem maioria: ninguém é eleito"

print("5 vivos:", eleicao([1, 2, 3, 4, 5]))
print("3 vivos:", eleicao([2, 3, 4]))
print("2 vivos:", eleicao([2, 5]))
```

Com 2 de 5, o sistema **para**, de propósito. É a escolha CP: melhor parar do que ter dois líderes (*split brain*).

## Um diário replicado

Eleito, o líder recebe comandos e os replica. Um comando está **confirmado** quando a maioria o gravou. Todos aplicam os mesmos comandos, na mesma ordem, e chegam ao mesmo estado. Um novo líder só é eleito se tiver tudo o que foi confirmado.

## Onde está no mundo real

- **etcd**, o cérebro do Kubernetes, usa Raft.
- CockroachDB, TiDB, Kafka e muitos outros também.
- Serviços de trava e de "quem é o principal".

Você quase nunca implementa consenso. **Usa** quem já o fez, e testou por anos.

## Quando alguém mente

Até aqui, máquinas falham **parando**. E se uma mandar informações falsas? São as falhas **bizantinas**. Tolerar f delas exige 3f + 1 máquinas. Aviões e blockchains lidam com isso. O Bitcoin troca o voto por trabalho: quem gasta mais energia tem mais peso.

## Transações entre serviços

O **commit em duas fases** pergunta a todos "pode?" e depois manda "faça". Se o coordenador morrer no meio, todos ficam presos. Sistemas modernos preferem a **saga**: uma sequência de passos, cada um com sua **compensação**. Reservou o voo, reservou o hotel, falhou o carro: cancele o hotel e o voo.

?? Uma empresa tem dois centros de dados e quer que o sistema continue se **qualquer um** cair. Com 5 servidores, como dividir?
== 3 e 2. Se cair o de 3, sobram 2 e não há maioria. Não existe divisão em dois lugares que funcione.
== É preciso um **terceiro** lugar, mesmo com uma única máquina pequena: 2, 2 e 1. Aí a queda de qualquer um deixa pelo menos 3.

? Quantas falhas um grupo de 5 máquinas tolera, usando maioria?
+ 2
- 3
- 1
- 4
= São necessárias 3 vivas para formar a maioria.
? Por que o Raft usa prazos aleatórios nas eleições?
+ Para evitar que vários se candidatem ao mesmo tempo e dividam os votos
- Para confundir invasores
- Para economizar rede
- Para que o servidor mais rápido seja sempre o líder escolhido pelo grupo
= Quem acorda primeiro costuma ganhar antes que os outros se candidatem.
? O que é split brain?
+ Dois lados do sistema agindo como líderes ao mesmo tempo
- Um servidor com dois processadores
- A divisão das tarefas de um líder entre os vários serviços
- A perda de todos os dados
= Exigir maioria impede que isso ocorra: só um lado pode tê-la.

# Mensagens e eventos
> Mensagens, Falhas, Conceitos
Um site recebe um vídeo de 1 GB. Converter leva dez minutos. Você deixaria a pessoa olhando para uma tela parada? A resposta moderna: anote o pedido, responda "recebido" e trabalhe **depois**.

## Fila

```passos Um pedido na fila
site -> [ converter video 7 ] -> fila
> O site responde em 50 ms.
---
fila: [ 7 ]  ->  trabalhador A pega
> A mensagem fica invisível para os outros, mas não some.
---
trabalhador A cai no meio
> Não houve confirmação.
---
fila: [ 7 ] reaparece -> trabalhador B pega, termina, confirma
> Só agora ela é apagada. O trabalho não se perdeu.
```

O que se ganha:

- **Desacoplar:** o site não precisa saber quem converte.
- **Absorver picos:** a fila cresce na hora do almoço e esvazia depois.
- **Tolerar quedas:** o trabalho espera.

## Uma vez, pelo menos uma, no máximo uma

- **No máximo uma:** pode perder.
- **Pelo menos uma:** pode repetir. É o padrão.
- **Exatamente uma:** pela rede, não existe. O que existe é "pelo menos uma" **mais** idempotência.

```python rodar
import random
random.seed(9)
fila = [("msg%d" % i, 0) for i in range(8)]
efeito, vistos, mortas, entregas = 0, set(), [], 0
while fila:
    m, tentativas = fila.pop(0)
    entregas += 1
    if m == "msg3" or random.random() < 0.3:          # falhou antes de terminar
        if tentativas >= 3: mortas.append(m)
        else: fila.append((m, tentativas + 1))
        continue
    if m not in vistos:
        vistos.add(m)
        efeito += 1
    if random.random() < 0.3:                          # fez, mas a confirmação se perdeu
        fila.append((m, tentativas))
print("entregas:", entregas, "| efeitos:", efeito, "| fila de erros:", mortas)
```

A `msg3` tem um defeito e falharia para sempre. Depois de algumas tentativas, vai para a **fila de mensagens mortas**, para um humano olhar. Sem isso, uma mensagem envenenada entope tudo.

## Fila ou registro de eventos?

| | Fila (RabbitMQ, SQS) | Registro (Kafka) |
|---|---|---|
| Depois de lida | some | fica guardada |
| Quem lê | um trabalhador | quantos quiserem, cada um no seu ritmo |
| Reler o passado | não | sim |
| Bom para | tarefas | fatos: "pedido criado" |

No Kafka, a ordem é garantida **dentro de uma partição**. Ponha a mesma chave (o id do cliente) para os eventos que precisam de ordem.

## Arquitetura por eventos

Em vez de "mande o e-mail", "baixe o estoque" e "avise a entrega", o serviço de pedidos anuncia: **pedido criado**. Quem se interessa, reage. Acrescentar um serviço novo não muda os antigos.

O preço: ninguém vê o fluxo inteiro. "Por que o e-mail não saiu?" vira uma investigação. Leve um **identificador de correlação** em todas as mensagens.

## A caixa de saída

Gravar no banco **e** publicar a mensagem são dois sistemas. Se cair entre um e outro, discordam. Solução: grave o pedido **e** a mensagem no mesmo banco, na mesma transação, numa tabela `saida`. Um processo à parte lê essa tabela e publica. Simples e à prova de quedas.

## Contrapressão

Se chegam 100 por segundo e se processam 80, a fila cresce para sempre. Monitore o **tamanho** e a **idade** da mensagem mais velha. Ponha limite, e recuse com educação quando encher. Uma fila infinita só adia o problema e o deixa maior.

?? Uma loja processa pagamento, nota fiscal e e-mail no próprio pedido, em sequência. Às vezes o servidor de e-mail demora 30 s. O que mudar?
== Só o pagamento precisa ser resolvido na hora. Nota e e-mail vão para filas.
== O cliente recebe a confirmação em um segundo, e um e-mail atrasado deixa de derrubar vendas.

? Uma fila com entrega "pelo menos uma vez" exige que o consumidor
+ seja capaz de receber a mesma mensagem duas vezes sem causar dano
- processe todas as mensagens em ordem e em menos de um segundo cada
- tenha apenas um trabalhador
- apague a fila todo dia
= Se a confirmação se perde, a mensagem volta. Daí a idempotência.
? Para que serve uma fila de mensagens mortas?
+ Guardar as que falharam muitas vezes, para análise
- Guardar as que já foram processadas
- Acelerar a entrega
- Apagar mensagens antigas
= Ela impede que uma mensagem defeituosa trave as outras.
? O que diferencia o Kafka de uma fila tradicional?
+ Os eventos ficam guardados e podem ser relidos por vários consumidores
- Cada evento é apagado assim que o primeiro consumidor termina de lê-lo
- Ele não guarda nada em disco
- Ele dispensa rede
= Cada consumidor controla a posição em que está na leitura.

# Nuvem e contêineres
> Nuvem, Contêineres, Escala
Há vinte anos, abrir um site grande exigia comprar servidores e esperar semanas. Hoje, alugam-se mil máquinas por uma hora, com um comando. É a **nuvem**: computação como conta de luz.

## O quanto você cuida

| Modelo | Você cuida de | Exemplo |
|---|---|---|
| Servidor próprio | tudo | a máquina na sua sala |
| IaaS | sistema, programas, dados | EC2, máquina virtual |
| PaaS | código e dados | Render, App Engine |
| Funções (*serverless*) | uma função | Lambda, Cloudflare Workers |
| SaaS | só usa | Gmail, Google Docs |

Descendo a tabela, menos trabalho e menos controle. Este laboratório usa hospedagem de páginas e um banco gerenciado, e ninguém da equipe cuida de servidores.

## Regiões e zonas

Uma **região** (São Paulo) tem várias **zonas**: prédios com energia e rede separadas. Pôr cópias em duas zonas protege da queda de uma. Entre regiões, a latência já pesa.

## Contêineres e Kubernetes

Um contêiner empacota o programa com tudo de que ele precisa. Com dezenas deles, entra o **Kubernetes**: você **declara** o estado desejado, e ele trabalha para chegar lá.

```yaml
apiVersion: apps/v1
kind: Deployment
metadata: { name: site }
spec:
  replicas: 3
  template:
    spec:
      containers:
        - name: site
          image: lacor/site:1.4.2
          resources: { limits: { memory: 256Mi, cpu: 500m } }
```

```passos O laço de controle
desejado: 3 cópias     real: 3
> Tudo certo. Ele continua olhando.
---
desejado: 3            real: 2     (uma máquina queimou)
> Percebeu a diferença.
---
cria 1 em outra máquina
> Ninguém foi acordado às 3 da manhã.
---
desejado: versão 1.5   real: 1.4
> Troca uma cópia por vez, conferindo a saúde de cada uma. Falhou? Para e volta.
```

É um controle de malha fechada, igual ao do robô: medir, comparar, corrigir.

```python rodar
import math
def escala(atual, uso, alvo=60, minimo=2, maximo=10):
    return max(minimo, min(maximo, math.ceil(atual * uso / alvo)))

copias = 2
for hora, demanda in [(8, 90), (10, 260), (12, 700), (14, 420), (20, 120), (3, 20)]:
    uso = demanda / copias
    novas = escala(copias, uso)
    print("%2dh demanda %3d: %2d cópias a %3.0f%% -> %d" % (hora, demanda, copias, uso, novas))
    copias = novas
```

O **escalonamento automático** segue a demanda. Note que ele reage **depois**: às 12h, a carga chegou antes das máquinas. Para picos previsíveis, agende.

**Você precisa de Kubernetes?** Com menos de uns dez serviços, provavelmente não. Um PaaS resolve com um décimo do esforço.

## Funções sob demanda

Você envia uma função, e paga por execução. Zero uso, zero custo. Limitações: tempo máximo, nenhuma memória entre chamadas e o **arranque a frio**, que é a demora da primeira vez.

## Infraestrutura como código

Clicar em painéis não se repete nem se revisa. Com Terraform ou parecidos, a infraestrutura é um arquivo no Git. Caiu a região? Rode de novo em outra.

## A conta

A nuvem cobra por tudo, em especial pela **saída de dados**. Histórias de contas de milhares de dólares por um laço infinito são reais. No primeiro dia:

1. Crie um **alerta de gastos**.
2. Ative o segundo fator na conta principal.
3. Desligue o que não usa.
4. Nunca ponha chaves no código.

Nem sempre é mais barato: carga constante e previsível pode custar menos em servidores próprios. O que se compra é **flexibilidade**.

?? Um site de inscrições recebe 50 visitas por dia, e 200 mil no dia da abertura. Que modelo escolher?
== É o caso perfeito para serverless ou escalonamento automático: um servidor dimensionado para o pico ficaria parado 364 dias.
== Mas teste o banco: ele costuma ser o gargalo, porque não cresce tão fácil. Uma fila de espera protege.

? Qual modelo exige que você cuide apenas do código e dos dados?
+ PaaS
- IaaS
- SaaS
- Servidor próprio
= No IaaS, o sistema operacional ainda é responsabilidade sua.
? Como o Kubernetes age quando uma cópia de um serviço morre?
+ Compara o estado real com o desejado e cria outra
- Reinicia todas as máquinas do conjunto, por segurança
- Desliga todas as outras
- Reinstala o sistema
= É um laço de controle: ele corrige continuamente a diferença.
? Qual deve ser uma das primeiras providências em uma conta de nuvem?
+ Configurar um alerta de gastos
- Contratar a maior máquina
- Desativar o segundo fator
- Publicar as chaves para a equipe
= Um erro de configuração pode gerar uma conta enorme em poucas horas.

# Feito para falhar
> Falhas, Cache, Conceitos
Em um centro de dados com dez mil discos, algum quebra todos os dias. Você não evita falhas: **projeta para elas**.

## A conta da disponibilidade

| Disponibilidade | Fora do ar por ano |
|---|---|
| 99% | 3,7 dias |
| 99,9% | 8,8 horas |
| 99,99% | 53 minutos |
| 99,999% | 5 minutos |

Em **série** (todos precisam funcionar), multiplique. Em **paralelo** (basta um), multiplique as falhas.

```python rodar
def serie(*p):
    r = 1
    for x in p: r *= x
    return r
def paralelo(p, n): return 1 - (1 - p) ** n

print("site que depende de 10 serviços de 99,9%%: %.2f%%" % (100 * serie(*[0.999] * 10)))
print("dois servidores de 99%% em paralelo: %.2f%%" % (100 * paralelo(0.99, 2)))
s = serie(paralelo(0.99, 3), 0.9995)
print("três servidores + um banco de 99,95%%: %.3f%%" % (100 * s))
```

Na última linha, o banco sozinho limita tudo. O elo que não tem cópia manda na conta. E ela supõe falhas **independentes**: dois servidores no mesmo prédio caem juntos.

## Prazo em tudo

Toda chamada pela rede precisa de um tempo máximo. Sem ele, um serviço lento prende suas threads, você fica lento, quem depende de você também, e o sistema inteiro para. É a **falha em cascata**. Lento é pior que morto.

## Repetir com juízo

Mil clientes falham e tentam de novo **ao mesmo tempo**: você derruba o serviço que tentava se levantar. Espere cada vez mais, e com sorteio:

$ espera = aleatório(0, base × 2ⁿ)

```python rodar
import random
random.seed(1)
def pico(espera):
    chegadas = {}
    for cliente in range(1000):
        t = 0
        for n in range(4):
            t += espera(n)
            chegadas[int(t)] = chegadas.get(int(t), 0) + 1
    return max(chegadas.values())
print("espera fixa de 1 s:         pico de", pico(lambda n: 1), "pedidos por segundo")
print("dobrando, sem sorteio:      pico de", pico(lambda n: 2 ** n))
print("dobrando, com sorteio:      pico de", pico(lambda n: random.random() * 2 ** (n + 2)))
```

E limite o número de tentativas. Se cada uma de 4 camadas repete 3 vezes, são 81 pedidos embaixo para cada um em cima.

## Disjuntor

```passos Circuit breaker
FECHADO: tudo passa
> Funcionamento normal. Contam-se as falhas.
---
5 falhas seguidas -> ABERTO
> Nem tenta: responde erro na hora, ou um resultado reserva. O outro serviço respira.
---
depois de 30 s -> MEIO ABERTO: deixa passar UM pedido
> É o teste.
---
deu certo -> FECHADO      falhou -> ABERTO de novo
> Igual ao disjuntor da sua casa, mas que se religa sozinho.
```

## Degradar com elegância

O serviço de recomendações caiu? Mostre os mais vendidos. O ranking não responde? Mostre o de cinco minutos atrás. A pessoa quase nem nota. Decida **antes** o que é essencial.

## Enxergar

- **Métricas:** números no tempo. Taxa de erro, latência (p99), saturação.
- **Registros:** o que aconteceu, com identificador do pedido.
- **Rastros:** o caminho de um pedido por todos os serviços, com o tempo de cada um.

Alerte sobre o que o **usuário** sente ("2% dos pedidos falham"), e não sobre causas ("processador a 80%").

## Quebrar de propósito

A Netflix criou o *Chaos Monkey*, que desliga servidores em horário comercial. Se vai quebrar, que quebre com todos acordados. Comece pequeno: num ambiente de teste, desligue o banco e veja o que o usuário vê.

## Depois do incidente

Escreva uma análise **sem culpados**: linha do tempo, impacto, causas, o que muda. "Foi erro humano" nunca é a causa: pergunte por que o sistema permitiu.

?? Seu site chama um serviço de previsão do tempo, que ficou lento: 20 s por resposta. Seu site inteiro travou, até as páginas que não usam previsão. Por quê?
== As threads (ou conexões) ficaram todas presas esperando, e não sobrou nenhuma para o resto.
== Prazo de 1 s, disjuntor, um conjunto separado de conexões só para esse serviço e a última previsão guardada em cache.

? Um sistema depende de dois serviços em série, cada um com 99%. A disponibilidade é de cerca de
+ 98%
- 99%
- 99,99%
- 50%
= 0,99 × 0,99 = 0,9801.
? Por que somar um sorteio à espera entre tentativas?
+ Para os clientes não voltarem todos no mesmo instante
- Para que o servidor não descubra quem é que está tentando
- Para gastar menos memória
- Para medir a latência
= Sem ele, todos esperam o mesmo tempo e batem juntos de novo.
? O que faz um disjuntor (circuit breaker)?
+ Para de chamar por um tempo um serviço que está falhando
- Repete a chamada sem parar até o serviço voltar a responder
- Cifra as mensagens
- Aumenta o número de tentativas
= Protege quem chama e dá espaço para o outro se recuperar.

# Repartir os dados: partições @11
Um banco com 40 terabytes não cabe em uma máquina. Você tem dez. Onde fica o cadastro da Ana? A resposta parece simples até o dia em que chega a décima primeira.

## Replicar não é particionar

- **Replicar:** a **mesma** coisa em várias máquinas. Para não perder e ler mais rápido.
- **Particionar** (*sharding*): coisas **diferentes** em cada uma. Para caber e escrever mais rápido.

Sistemas grandes fazem os dois: cada partição tem três cópias.

## Por faixa ou por hash

- **Por faixa:** A a F na máquina 1, G a M na 2. Bom para buscar intervalos ("pedidos de março"). Ruim quando todos caem na mesma: se a chave é a data, **hoje** vai inteiro para uma só.
- **Por hash:** embaralha e reparte por igual. Perde a busca por intervalo.

```classificar Faixa ou hash?
Faixa: buscar as medições entre 14h e 15h; listar clientes em ordem alfabética; somar os pedidos de uma semana
Hash: carrinhos de compra por usuário; sessões de quem está conectado; perfis buscados pelo identificador
```

## O problema do resto

A ideia óbvia é `hash(chave) % número_de_máquinas`. Veja o que acontece ao passar de 10 para 11:

```python rodar
def h(t):
    x = 2166136261
    for c in t: x = ((x ^ ord(c)) * 16777619) & 0xFFFFFFFF
    x ^= x >> 15
    return (x * 2654435761) & 0xFFFFFFFF
chaves = ["cliente%d" % i for i in range(3000)]
mudou = sum(h(c) % 10 != h(c) % 11 for c in chaves)
print("com resto: %.0f%% das chaves trocam de máquina" % (100 * mudou / len(chaves)))
def anel(maquinas, pontos=80):
    return sorted((h("m%d-%d" % (m, p)), m) for m in range(maquinas) for p in range(pontos))
def dono(a, chave):
    x, i, j = h(chave), 0, len(a)
    while i < j:
        m = (i + j) // 2
        if a[m][0] < x: i = m + 1
        else: j = m
    return a[i % len(a)][1]
a10, a11 = anel(10), anel(11)
mudou = sum(dono(a10, c) != dono(a11, c) for c in chaves)
print("com o anel: %.0f%%" % (100 * mudou / len(chaves)))
carga = [0] * 10
for c in chaves: carga[dono(a10, c)] += 1
print("carga por máquina (ideal 300):", carga)
```

Com o resto, quase **tudo** muda de lugar: dias movendo terabytes. O **hash consistente** põe máquinas e chaves em um círculo, e cada chave pertence à próxima máquina no sentido horário. A nova só rouba um pedacinho das vizinhas, perto de 1/11.

Os 80 **pontos virtuais** por máquina equilibram a carga. Mude para 1 e veja a diferença.

## A partição quente

Um cantor famoso tem 100 milhões de seguidores. O hash reparte **chaves**, e não acessos. A máquina que guarda o cantor derrete. Remédios: um cache na frente, ou quebrar aquela chave em dez pedaços e juntar na leitura.

```ordenar texto Acrescentar uma máquina sem parar o sistema
Pôr a máquina nova no anel, ainda sem atender
Copiar para ela os dados do trecho que será seu
Mandar as escritas novas para a velha e para a nova
Conferir se as duas concordam
Passar as leituras para a nova
Apagar o trecho da máquina antiga
```

## O que fica difícil

Juntar tabelas que estão em máquinas diferentes, ou gravar em duas de uma vez. Por isso a **chave de partição** é a decisão mais importante: ponha junto o que se consulta junto. Em uma loja, o cliente e os pedidos **dele** na mesma máquina.

?? Um sistema de escolas foi particionado por `escola_id`. Uma escola tem 200 mil alunos, e as outras, 500. O que acontece?
== Uma partição fica enorme e quente, por mais máquinas que se acrescentem.
== Dá para dar uma partição própria a ela, ou usar uma chave composta: escola **e** série.

? Particionar os dados significa
+ guardar pedaços diferentes em máquinas diferentes
- copiar tudo em todas as máquinas
- apagar os dados antigos
- compactar o banco
= A cópia da mesma coisa é a replicação.
? O hash consistente é preferido ao resto da divisão porque, ao acrescentar uma máquina,
+ só uma pequena parte das chaves muda de lugar
- nenhuma chave precisa existir
- as chaves ficam em ordem alfabética
- as máquinas ficam mais rápidas
= Com o resto, quase todas mudariam.
? Uma "partição quente" é aquela que
+ recebe muito mais acessos que as outras
- está perto do servidor
- foi criada hoje
- guarda dados apagados
= Repartir as chaves não garante repartir os acessos.

# Chamar uma função em outra máquina @12
`total = calcular_frete(cep)`. Se a função está no mesmo programa, leva um microssegundo e sempre responde. Se está em outra máquina, leva mil vezes mais e pode **nunca** responder. A linha de código é igual. E aí mora o perigo.

## RPC

A **chamada remota de procedimento** (RPC) esconde a rede: um pedaço de código no cliente empacota os argumentos, manda, espera e desempacota. O **gRPC**, criado no Google, é o mais usado hoje entre serviços internos.

Primeiro se escreve o **contrato**:

```texto
service Frete {
  rpc Calcular (Pedido) returns (Resposta);
}
message Pedido   { string cep = 1; int32 gramas = 2; }
message Resposta { int32 centavos = 1; int32 dias = 2; }
```

E ferramentas geram o código para cada linguagem.

## Empacotar

JSON é texto: fácil de ler, repetitivo. **Protocol Buffers** é binário: manda o **número** do campo, e não o nome. Costuma ficar bem menor e mais rápido de abrir.

```python rodar
import json
pedido = {"cep": "49000000", "gramas": 1500}
texto = json.dumps(pedido).encode()
def varint(n):
    b = bytearray()
    while n > 127: b.append(n & 127 | 128); n >>= 7
    b.append(n)
    return bytes(b)
cep = pedido["cep"].encode()
binario = bytes([1 << 3 | 2, len(cep)]) + cep + bytes([2 << 3]) + varint(pedido["gramas"])
print(len(texto), "bytes em JSON:", texto.decode())
print(len(binario), "bytes no estilo Protobuf:", " ".join("%02x" % b for b in binario))
```

Como o que viaja é o número, dá para **renomear** um campo sem quebrar ninguém. O que nunca se pode fazer é **reaproveitar** um número antigo com outro sentido.

## As falácias

Nos anos 1990, engenheiros da Sun listaram o que todo iniciante supõe, e é falso:

```classificar Verdade ou falácia?
Falácia: a rede é confiável; o tempo de resposta é zero; a rede é segura; há um só administrador
Verdade: uma mensagem pode chegar duas vezes; a resposta pode se perder depois de o trabalho ter sido feito; a rota pode mudar no meio do dia
```

## Não respondeu. E agora?

Quando o tempo esgota, você **não sabe** se o outro lado fez. Três contratos possíveis:

- **No máximo uma vez:** não repete. Pode não acontecer.
- **Ao menos uma vez:** repete até confirmar. Pode acontecer em dobro.
- **Exatamente uma vez:** não existe na rede. Imita-se com "ao menos uma" mais uma **chave de idempotência**, que faz o servidor reconhecer a repetição.

```ligar A operação e o que fazer em caso de silêncio
consultar o saldo = repetir sem medo
cobrar no cartão = repetir com a mesma chave de idempotência
registrar uma visita na página = deixar para lá
definir a temperatura em 22 graus = repetir, pois dá no mesmo
```

## Prazo que viaja junto

O usuário espera 2 segundos. O site chama o pedido, que chama o estoque, que chama o banco. Se cada um esperar 2, o último ainda trabalha quando o usuário já foi embora. Passe o **prazo que resta** em cada chamada: "tenho 1,4 segundo". Quem recebe com prazo vencido nem começa.

?? Para montar uma tela, o programa busca o nome de cada um dos 50 alunos com uma chamada remota por aluno, a 20 ms cada. Quanto demora, e como melhorar?
== Um segundo inteiro, só de rede.
== Uma chamada que receba os 50 identificadores leva quase o mesmo que uma. Chamada remota deve ser **grossa**: pedir muito de uma vez.

? A principal diferença entre uma chamada local e uma remota é que a remota
+ pode falhar ou atrasar sem que se saiba o que aconteceu
- usa outra sintaxe
- não aceita argumentos
- é sempre mais segura
= O silêncio não diz se o trabalho foi feito.
? No Protocol Buffers, renomear um campo não quebra os outros programas porque
+ na mensagem viaja o número do campo
- os nomes são secretos
- todos usam a mesma linguagem
- o servidor corrige os nomes
= O nome só existe no contrato e no código gerado.
? "Ao menos uma vez" com chave de idempotência equivale, na prática, a
+ o efeito acontecer uma só vez
- a mensagem nunca se perder na rede
- não precisar de servidor
- processar tudo em dobro
= As repetições são reconhecidas e ignoradas.

# Desfazer em vários lugares: sagas @13
Comprar uma viagem: passagem, hotel e carro, em três empresas. A passagem foi, o hotel foi, e o carro acabou. Em um banco só, seria um `ROLLBACK`. Aqui, cada empresa tem o **seu** banco.

## A promessa coletiva: 2PC

O **commit em duas fases** tenta estender a transação. Um coordenador pergunta a todos "podem confirmar?". Se todos dizem sim, manda confirmar.

```passos O commit em duas fases
coordenador -> todos: "preparem"
> Cada um grava o que faria, trava os dados e responde sim ou não.
---
todos -> coordenador: "sim"
> A partir daqui, quem disse sim NÃO pode voltar atrás sozinho.
---
coordenador -> todos: "confirmem"
> E se o coordenador cair bem agora?
---
participantes: esperando, com tudo travado
> Não podem confirmar nem desistir. O sistema inteiro para.
```

Garante o tudo ou nada, e o preço é essa **espera travada**. Funciona dentro de um mesmo banco distribuído, onde o coordenador é replicado. Entre empresas, ninguém aceita ficar travado pelo outro.

## Saga: passos e desfeitos

Uma **saga** é uma sequência de transações pequenas, cada uma com a sua **compensação**. Se a terceira falha, desfazem-se a segunda e a primeira, na ordem contrária:

```python rodar
def saga(passos, falha_em):
    feitos = []
    for nome, desfazer in passos:
        if nome == falha_em:
            print("  %s: FALHOU" % nome)
            for n, d in reversed(feitos): print("     compensar: %s" % d)
            return "cancelada, nada ficou pela metade"
        print("  %s: ok" % nome)
        feitos.append((nome, desfazer))
    return "completa"
viagem = [("reservar passagem", "cancelar passagem"), ("reservar hotel", "cancelar hotel"), ("reservar carro", "cancelar carro"), ("cobrar cartão", "estornar cartão")]
print(saga(viagem, None))
print(saga(viagem, "reservar carro"))
```

Compensar **não** é apagar. O estorno aparece na fatura. Entre um passo e outro, alguém pode ver a passagem reservada sem hotel. A saga abre mão do **isolamento**, e o sistema precisa mostrar isso com honestidade: "reserva em andamento".

## A ordem importa

Ponha **por último** o que não tem volta:

```classificar Dá para compensar?
Fácil de desfazer: reservar um assento; separar um item no estoque; bloquear um valor no cartão
Difícil ou impossível: enviar um e-mail; despachar o caminhão; abrir a tranca da porta
```

Por isso a loja **reserva** o valor no cartão, separa o produto e só cobra de fato quando despacha.

## Quem rege

- **Orquestração:** um serviço central chama cada passo. Fácil de acompanhar e de depurar.
- **Coreografia:** cada um escuta eventos e reage. "Pedido criado" faz o estoque separar, que avisa "estoque separado", que faz o pagamento cobrar. Desacoplado, e ninguém tem o desenho inteiro.

Com três passos, tanto faz. Com oito, prefira o maestro.

## O elo que falta

Gravar no banco e avisar a fila são **duas** ações. Se cair entre elas, o pedido existe, e ninguém fica sabendo. O padrão **caixa de saída** (*outbox*) grava o aviso em uma tabela, na **mesma transação** do pedido, e outro processo lê a tabela e envia.

```ordenar texto O padrão caixa de saída
Abrir a transação no banco do pedido
Gravar o pedido
Gravar o aviso na tabela de saída
Confirmar a transação
Um processo lê a tabela e envia o aviso à fila
Marcar o aviso como enviado
```

O aviso pode sair duas vezes, se cair antes do último passo. De novo, quem recebe precisa ser idempotente.

?? A compensação "estornar cartão" também falhou, porque a operadora está fora do ar. E agora?
== Repetir, com esperas crescentes, até conseguir. Compensações precisam ser **repetíveis**.
== Depois de um limite, avisar uma pessoa. Todo sistema de sagas precisa de uma tela com as que ficaram paradas.

? O principal defeito do commit em duas fases é
+ deixar os participantes travados se o coordenador falhar
- permitir que só metade confirme
- não usar mensagens
- funcionar só com um banco
= Quem disse sim precisa esperar a decisão.
? Em uma saga, quando um passo falha,
+ executam-se as compensações dos anteriores, na ordem contrária
- o banco faz um rollback geral
- recomeça-se do primeiro passo
- os anteriores são ignorados
= Cada transação pequena já foi confirmada, então precisa ser compensada.
? O padrão caixa de saída resolve o problema de
+ gravar no banco e avisar os outros sem perder nenhum dos dois
- enviar e-mails em massa
- diminuir o tamanho do banco
- escolher o líder
= Pedido e aviso são gravados na mesma transação.

# Projeto: desenhar um sistema grande
> Escala, Cache, Balanceamento, Conceitos
"Desenhe um encurtador de links para cem milhões de usuários." É uma pergunta típica de entrevista e um ótimo exercício. O segredo não é decorar a resposta: é seguir um **método**.

## Passo 1: perguntar

- O que precisa fazer? Criar um link curto; redirecionar; contar cliques.
- Quantos? 10 milhões de links novos por mês; 100 leituras para cada criação.
- O que não pode falhar? O redirecionamento. A contagem pode atrasar.
- Os links expiram? Podem ser adivinhados?

## Passo 2: fazer contas

```python rodar
novos_mes, leituras_por_link, bytes_por_link = 10e6, 100, 500
seg = 30 * 86400
escrita = novos_mes / seg
leitura = escrita * leituras_por_link
print("gravações: %.0f por segundo" % escrita)
print("leituras:  %.0f por segundo (pico de uns %.0f)" % (leitura, leitura * 5))
print("em 5 anos: %.0f milhões de links, %.0f GB" % (novos_mes * 60 / 1e6, novos_mes * 60 * bytes_por_link / 1e9))
n = 0
while 62 ** n < novos_mes * 60 * 100: n += 1
print("código com %d letras e números basta: %.1e combinações" % (n, 62 ** n))
```

Surpresa: 300 GB e 4 gravações por segundo cabem em **um** banco comum. O desafio é a leitura, e ela é perfeita para cache. Muita gente pula as contas e desenha vinte serviços sem necessidade.

## Passo 3: o mais simples que funciona

```passos O desenho cresce só quando precisa
usuário -> servidor -> banco
> Versão 1. Funciona, e já dá para publicar.
---
usuário -> balanceador -> [servidor ×3] -> banco
> Um servidor caindo já não derruba tudo. Os servidores não guardam estado.
---
... -> [servidor ×3] -> cache -> banco (líder + réplica)
> 20% dos links recebem a maior parte dos cliques. O cache absorve quase tudo.
---
servidor -> fila -> contador de cliques -> banco de relatórios
> Contar não pode atrasar o redirecionamento.
---
usuário -> borda (CDN) -> ...
> Redirecionar perto da pessoa: de 150 ms para 15.
```

## Passo 4: o ponto difícil

Como gerar o código curto?

- **Hash do endereço**, cortado em 7: há colisões; é preciso conferir.
- **Contador** convertido para base 62: sem colisões. Mas quem conta, com vários servidores? E os links ficam em sequência, fáceis de adivinhar.
- **Faixas:** cada servidor reserva mil números por vez. Se cair, perdem-se alguns, e ninguém se importa.

```python rodar
ALFABETO = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"
M = 62 ** 7
def codificar(n):
    n = (n * 1580030173 + 7919) % M          # embaralha sem colidir
    s = ""
    for i in range(7): n, r = divmod(n, 62); s = ALFABETO[r] + s
    return s
print([codificar(i) for i in range(1, 5)])
print("3 mil códigos, repetidos:", 3000 - len({codificar(i) for i in range(3000)}))
```

A multiplicação por um número sem fatores comuns com M embaralha a sequência e **nunca** repete: é Matemática Discreta trabalhando. (Embaralhar não é segurança: quem conhece a fórmula desfaz.)

## Passo 5: e se…

| Falha | O que acontece |
|---|---|
| Um servidor cai | o balanceador o retira |
| O cache cai | o banco recebe tudo: aguenta? Limite a carga |
| O líder do banco cai | a réplica assume; criar links para por segundos; redirecionar continua |
| Um link viraliza | o cache resolve; cuidado com a "manada" quando ele expira |
| Alguém cria milhões de links | limite por pessoa; verificar endereços maliciosos |

A **manada**: a chave popular expira, e mil pedidos vão juntos ao banco. Deixe **um** buscar, e os outros esperarem, ou renove antes de vencer.

## 301 ou 302?

O 301 (permanente) é guardado pelo navegador: rápido, mas os próximos cliques não passam por você, e a contagem se perde. O 302 passa sempre. Uma decisão de negócio escondida num número.

## Pratique

Com o mesmo roteiro, desenhe: um chat, um ranking ao vivo, um serviço de notificações, um torneio de sumô com dez mil espectadores. Sempre nessa ordem: perguntar, calcular, simplificar, atacar o difícil, imaginar falhas.

?? Num ranking ao vivo com 1 milhão de jogadores, todos abrem a tela ao mesmo tempo. Consultar o banco a cada pedido não dá. Que ideia simples resolve?
== Calcular o top 100 **uma vez por segundo** e servir o mesmo resultado, do cache, para todos. Um milhão de pedidos vira uma consulta por segundo.
== Ninguém percebe um segundo de atraso num ranking. A posição de cada um pode ser consultada à parte, com um conjunto ordenado do Redis.

? Qual deve ser o primeiro passo ao projetar um sistema grande?
+ Entender os requisitos e estimar os números
- Escolher o banco de dados da moda
- Criar vinte microsserviços
- Comprar servidores
= As contas dizem onde está o gargalo e evitam complexidade inútil.
? Por que mandar a contagem de cliques para uma fila?
+ Para ela não atrasar o redirecionamento
- Para os cliques valerem mais
- Porque filas são mais baratas que bancos
- Para impedir cliques repetidos
= O essencial responde já, e o secundário é processado depois.
? O que é o problema da manada em um cache?
+ Muitos pedidos vão juntos ao banco quando uma chave popular expira
- O cache guarda dados demais
- Usuários demais se cadastram
- O cache apaga primeiro as chaves mais usadas, para liberar mais espaço
= Deixar só um pedido buscar o valor, ou renovar antes do prazo, resolve.
