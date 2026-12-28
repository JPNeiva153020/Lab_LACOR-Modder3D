mercado: Saber programar abre a porta; saber trabalhar em equipe, testar e versionar mantém você lá dentro. Entrevistas perguntam sobre Git, testes e como você lida com prazos.
referencias:
- Ian Sommerville. **Engenharia de software**. O livro-texto mais usado nos cursos.
- Marco Tulio Valente. [Engenharia de Software Moderna](https://engsoftmoderna.info/). Brasileiro, atual e gratuito na internet.
- Roger Pressman e Bruce Maxim. **Engenharia de software: uma abordagem profissional**.
- [Pro Git](https://git-scm.com/book/pt-br/v2). Livro oficial do Git, gratuito e em português.

# Por que software falha
> Processos, Qualidade, Planejamento
Programar é resolver um problema. **Engenharia de software** é continuar resolvendo por dez anos, com vinte pessoas entrando e saindo, sem que tudo desmorone. São habilidades diferentes.

## A crise que deu nome à área

Em 1968, uma conferência da OTAN reuniu especialistas preocupados: projetos atrasavam, estouravam o orçamento e não funcionavam. Ali se popularizou o termo "engenharia de software". Meio século depois, melhoramos muito, e os motivos dos fracassos continuam parecidos: requisitos mal entendidos, prazos irreais, falta de testes e de conversa.

Alguns casos que todo profissional conhece:

- **Ariane 5 (1996):** o foguete explodiu 37 segundos após a partida. Reaproveitaram um código do modelo anterior, em que um número nunca passava de 32.767. No novo, passou.
- **Therac-25 (1985 a 1987):** um defeito de software em máquina de radioterapia matou pacientes.
- **Knight Capital (2012):** um servidor ficou com a versão antiga do programa. Em 45 minutos, a empresa perdeu mais de 400 milhões de dólares.

Nenhum deles foi falta de talento. Foi falta de **processo**: revisão, teste, conferência antes de publicar.

## Complexidade essencial e acidental

Fred Brooks, no ensaio "Não existe bala de prata" (1986), separou duas dificuldades:

- **Essencial:** vem do problema. Um sistema de impostos é complicado porque os impostos são.
- **Acidental:** vem das ferramentas e das nossas escolhas. Nome ruim, código duplicado, configuração manual.

Não há mágica para a primeira. A segunda, dá para reduzir todo dia.

## O custo do conserto

```passos Um mal-entendido viajando pelo projeto
na conversa inicial: "ah, eu quis dizer por turma, não por aluno"
> Custo: um minuto.
---
no código: mudar três funções
> Custo: uma manhã.
---
nos testes: refazer dados e telas
> Custo: alguns dias.
---
com o sistema no ar: converter os dados, avisar todos, corrigir relatórios já entregues
> Custo: semanas, e a confiança das pessoas.
```

Quanto mais cedo se descobre, mais barato. Quase todas as práticas desta matéria (protótipos, entregas curtas, testes automáticos) servem para **descobrir antes**.

## A lei de Brooks

"Pôr mais gente num projeto atrasado o atrasa mais." Os novos precisam aprender, e os caminhos de conversa explodem:

$ canais = n × (n − 1) ÷ 2

```python rodar
for n in [3, 5, 8, 15, 50]:
    print("%2d pessoas: %4d canais de conversa" % (n, n * (n - 1) // 2))

def prazo(pessoas, trabalho=200, conversa=0.02, treino=10):
    util = pessoas * max(0.1, 1 - conversa * (pessoas - 1))
    return trabalho / util + (treino if pessoas > 5 else 0)
print()
for n in [3, 5, 8, 12, 20, 30]:
    print("%2d pessoas: %.0f dias" % (n, prazo(n)))
```

O modelo é um brinquedo, mas mostra a forma da curva: até certo ponto ajuda, e depois piora. Por isso, times pequenos.

## O que é qualidade?

Para quem usa: funciona, é rápido, não perde meus dados. Para quem mantém: consigo entender, mudar e testar. A segunda ninguém vê, e é ela que decide se a primeira vai durar.

?? Um colega diz: "não temos tempo para testes, o prazo é sexta". O que você responderia?
== Pergunte quanto tempo a equipe gastou no último mês consertando defeitos. Costuma ser mais do que os testes custariam.
== Um acordo possível: testar o caminho que, se quebrar, causa mais prejuízo. Não é tudo ou nada.

? Segundo a lei de Brooks, acrescentar pessoas a um projeto atrasado tende a
+ atrasá-lo ainda mais
- resolver o atraso na mesma proporção
- não ter efeito
- reduzir o custo
= Há o tempo de treinar os novos e muito mais conversa para coordenar.
? O que é complexidade acidental?
+ A que vem das ferramentas e escolhas, e não do problema
- A que faz parte do próprio problema
- A causada por acidentes de hardware
- A dos sistemas de trânsito
= Ela pode ser reduzida. A essencial só pode ser organizada.
? Quando é mais barato corrigir um mal-entendido?
+ Na conversa sobre os requisitos
- Durante a programação
- Na fase de testes
- Depois da publicação
= Quanto mais tarde, mais coisas foram construídas em cima do engano.

# Requisitos: descobrir o que construir
> Requisitos
O pedido foi "um botão para exportar". A equipe fez um lindo exportador para PDF. O cliente queria abrir no Excel. Ninguém errou código; erraram o **problema**.

## Dois tipos

- **Funcionais:** o que o sistema faz. "O professor lança notas."
- **Não funcionais:** como ele deve ser. "Abre em menos de 2 segundos num celular simples", "guarda os dados por 5 anos".

Os não funcionais costumam ser esquecidos e são os que decidem a arquitetura. E precisam ser **mensuráveis**: "deve ser rápido" não é requisito, é desejo.

## Como descobrir

- **Entrevista:** pergunte sobre o passado concreto ("como foi a última vez que você fez isso?"), e não sobre o futuro ("você usaria?"). As pessoas são gentis e dizem sim.
- **Observação:** veja a pessoa trabalhando. Ela não conta os passos que faz sem pensar.
- **Protótipo:** um desenho no papel gera mais correções que um documento de 40 páginas.
- **Os cinco porquês.**

```passos "Quero um botão de exportar"
por que exportar?  "Para mandar as notas à secretaria."
> Já não é sobre o botão.
---
por que mandar?  "Eles digitam no sistema deles."
> Alguém redigita tudo à mão, toda semana.
---
por que digitar?  "Os sistemas não se falam."
> Achamos o problema real.
---
solução: uma integração, ou um arquivo no formato que a secretaria importa
> O botão bonito para PDF não teria ajudado ninguém.
```

## Histórias de usuário

Um formato curto que obriga a dizer **quem** e **por quê**:

> Como **professora**, quero **ver quem não entregou** a atividade, para **avisar a família a tempo**.

E os **critérios de aceite**, que dizem quando está pronto:

- Dado que o prazo passou, quando abro a turma, então vejo a lista de quem não entregou.
- Aluno com atestado não aparece.
- Turma vazia mostra uma mensagem, e não uma tela em branco.

Uma boa história é pequena, tem valor sozinha e pode ser testada. A sigla é INVEST: independente, negociável, valiosa, estimável, pequena (*small*) e testável.

## Do critério ao teste

O formato "dado, quando, então" vira teste quase sem tradução:

```python rodar
def nao_entregaram(turma, prazo, hoje):
    if hoje <= prazo:
        return []
    return [a["nome"] for a in turma if not a["entregou"] and not a.get("atestado")]

turma = [dict(nome="Ana", entregou=True), dict(nome="Beto", entregou=False),
         dict(nome="Caio", entregou=False, atestado=True)]

print("prazo passou:       ", nao_entregaram(turma, prazo=10, hoje=11))
print("ainda no prazo:     ", nao_entregaram(turma, prazo=10, hoje=10))
print("turma vazia:        ", nao_entregaram([], prazo=10, hoje=11))
```

A segunda linha obriga a decidir: **no dia** do prazo, já conta como atrasado? Escrever o exemplo faz a dúvida aparecer. É para isso que ele serve.

## Priorizar

Nem tudo cabe. O método **MoSCoW** separa: precisa ter, deveria ter, poderia ter, não terá agora. Se tudo é "precisa", ninguém priorizou. Outra pergunta boa: "se só pudéssemos entregar **uma** coisa nesta semana, qual seria?".

O **MVP** (produto mínimo viável) é a menor versão que ensina algo real. Não é uma versão malfeita: é uma versão **pequena** e boa.

## Requisitos mudam

E devem. As pessoas só descobrem o que querem quando usam. A resposta não é um contrato mais rígido, e sim entregas curtas, para que a mudança custe pouco.

?? Transforme em requisito verificável: "o sistema deve ser fácil de usar".
== Algo como: "9 em cada 10 professores, no primeiro acesso e sem ajuda, conseguem lançar as notas de uma turma em até 5 minutos".
== Agora dá para medir, com um teste com cinco ou dez pessoas.

? "O sistema deve responder em até 1 segundo com 500 usuários" é um requisito
+ não funcional
- funcional
- inválido
- de aparência e interface
= Fala de qualidade (desempenho), e não de uma função nova.
? Qual pergunta costuma render mais em uma entrevista de requisitos?
+ "Conte como foi a última vez que você fez isso"
- "Você usaria este sistema?"
- "Você gosta da cor azul?"
- "Este sistema é uma boa ideia, não é?"
= Fatos do passado são mais confiáveis que promessas e opiniões.
? Para que servem os critérios de aceite?
+ Definir quando a história está pronta
- Escolher a linguagem de programação ideal
- Calcular o salário da equipe
- Substituir a conversa com o usuário
= Eles evitam o "achei que estava pronto" e podem virar testes automáticos.

# Processos: da cascata ao ágil
> Ágil, Processos, Planejamento
Construir uma ponte exige projeto completo antes do primeiro pilar. Software pode crescer aos poucos. Entender essa diferença mudou a forma de trabalhar.

## Cascata

Requisitos, projeto, código, testes, entrega. Uma fase de cada vez. Parece lógico, e o defeito é cruel: o usuário só vê algo no **fim**, quando errar custa mais. Ainda faz sentido quando os requisitos são fixos e a falha é gravíssima, como em equipamentos médicos.

## O Manifesto Ágil

Em 2001, dezessete pessoas escreveram o que valorizavam **mais**:

- indivíduos e interações, mais que processos e ferramentas;
- software funcionando, mais que documentação abrangente;
- colaboração com o cliente, mais que negociação de contratos;
- responder a mudanças, mais que seguir um plano.

"Mais que" não quer dizer "em vez de". Ágil sem nenhum plano é só bagunça.

## Scrum

@quadro

```passos Um ciclo (sprint) de duas semanas
backlog do produto: [login] [notas] [relatório] [chat] ...
> A lista ordenada de tudo. Quem decide a ordem é o Product Owner.
---
planejamento: a equipe puxa [login] [notas] para a sprint
> Quem faz é quem diz quanto cabe.
---
todo dia, 15 minutos: o que atrapalha a meta?
> Não é prestação de contas ao chefe. É a equipe se ajustando.
---
revisão: mostrar funcionando a quem usa
> Funcionando de verdade. Não em slides.
---
retrospectiva: o que vamos mudar no nosso jeito de trabalhar?
> A mais importante, e a primeira a ser cortada. Escolha UMA melhoria por vez.
```

Três papéis: **Product Owner** (o que e por quê), **desenvolvedores** (como) e **Scrum Master** (cuida do processo e tira pedras do caminho).

## Kanban

Sem ciclos fixos. Um quadro, colunas e um **limite** de tarefas em andamento. Se "revisão" aceita 3 e está cheia, ninguém começa coisa nova: ajuda a revisar. "Pare de começar, comece a terminar."

Por que limitar ajuda? A **lei de Little**:

$ tempo de entrega = tarefas em andamento ÷ tarefas concluídas por dia

```python rodar
for wip in [4, 10, 30]:
    print("%2d tarefas abertas, 2 concluídas por dia: cada uma leva %.0f dias" % (wip, wip / 2))
```

A equipe trabalha no mesmo ritmo; só a fila cresce. Quem abre 30 coisas entrega cada uma duas semanas depois.

## Estimar

Pessoas estimam mal em horas e razoavelmente em **comparações**. Pontos: "esta é o dobro daquela". No *planning poker*, todos mostram a carta ao mesmo tempo. Se um diz 2 e outro 13, ótimo: alguém sabe algo que os demais não sabem. **Conversem.**

E use o histórico, com faixas em vez de promessas:

```python rodar
import random
random.seed(5)
historico = [18, 24, 15, 27, 21, 12, 23]          # pontos por sprint
def previsao(falta, vezes=2000):
    r = []
    for i in range(vezes):
        resta, s = falta, 0
        while resta > 0:
            resta -= random.choice(historico)
            s += 1
        r.append(s)
    r.sort()
    return r[vezes // 2], r[int(vezes * 0.9)]
meio, seguro = previsao(120)
print("faltam 120 pontos: 50%% de chance em %d sprints, 90%% em %d" % (meio, seguro))
```

"Provavelmente em 6, quase certo em 7" é mais honesto, e mais útil, que "dia 14 de março".

## Erros comuns

- Usar pontos para comparar equipes ou cobrar pessoas. Na semana seguinte, tudo vale o dobro.
- Reunião diária de 45 minutos.
- "Sprint" sem entregar nada utilizável.
- Mudar o nome das reuniões e manter o resto igual.

?? Na metade da sprint, o diretor traz uma tarefa urgente. O que fazer?
== O Product Owner decide: se entrar, algo do mesmo tamanho **sai**. O tempo não estica.
== Se toda semana tem uma urgência, talvez Kanban combine mais, ou valha reservar 20% da capacidade para imprevistos.

? Qual é o principal problema do modelo em cascata?
+ O usuário só vê o resultado no final, quando corrigir é caro
- Ele não permite escrever a documentação antes de programar
- Ele exige testes
- Ele entrega cedo demais
= As entregas curtas do ágil atacam justamente isso.
? Para que serve limitar as tarefas em andamento no Kanban?
+ Terminar antes de começar mais, o que encurta o tempo de entrega
- Dar menos trabalho à equipe
- Garantir que cada pessoa da equipe tenha várias tarefas abertas juntas
- Aumentar o número de reuniões
= Pela lei de Little, menos coisas abertas ao mesmo tempo saem mais rápido.
? Quem define a ordem do backlog do produto no Scrum?
+ Product Owner
- Scrum Master
- O desenvolvedor mais antigo
- Os testadores
= Ele responde pelo valor do produto. A equipe decide quanto cabe na sprint.

# Git: a máquina do tempo
> Versionamento
`trabalho_final.doc`, `trabalho_final2.doc`, `trabalho_final_AGORA_VAI.doc`. O Git acaba com isso, e ainda deixa vinte pessoas mexerem no mesmo projeto sem se atropelar.

## A ideia

Um **commit** é uma foto do projeto inteiro, com autor, data, mensagem e um ponteiro para a foto anterior. O histórico é um grafo dessas fotos. Cada uma tem um nome único, o **hash** do conteúdo: mude uma vírgula, e o nome muda.

```python rodar
import hashlib, binascii
def h(t): return binascii.hexlify(hashlib.sha256(t.encode()).digest()).decode()[:7]
def commit(pai, arquivos, msg): return h(str(pai) + str(sorted(arquivos.items())) + msg)

c1 = commit(None, {"robo.py": "andar()"}, "primeira versão")
c2 = commit(c1, {"robo.py": "andar(); virar()"}, "faz a curva")
print(c1, "<-", c2)
c1b = commit(None, {"robo.py": "andar(  )"}, "primeira versão")
print("alterar o passado muda tudo adiante:", commit(c1b, {"robo.py": "andar(); virar()"}, "faz a curva"))
```

## Três lugares

```passos O caminho de uma mudança
pasta de trabalho: robo.py modificado
> Você editou. O Git percebeu, mas não guardou nada.
---
git add robo.py  ->  área de preparação
> Você escolhe o que entra na próxima foto.
---
git commit -m "Corrige a curva para a esquerda"  ->  repositório local
> A foto foi tirada. Funciona sem internet.
---
git push  ->  repositório remoto (GitHub)
> Agora a equipe pode ver.
```

O dia a dia cabe em poucos comandos:

```bash
git status                    # onde estou? use sem parar
git pull                      # traz as novidades
git switch -c corrige-curva   # cria um ramo e entra nele
git add -p                    # escolhe trecho por trecho
git commit -m "..."           
git push -u origin corrige-curva
git log --oneline --graph     # o desenho da história
```

## Ramos

Um **ramo** (*branch*) é só um nome que aponta para um commit. Criar custa nada. Trabalhe num ramo, peça revisão (*pull request*) e só então junte ao principal.

## Conflitos

Duas pessoas mudaram a **mesma linha**. O Git não adivinha:

```text
<<<<<<< HEAD
velocidade = 60
=======
velocidade = 80
>>>>>>> corrige-curva
```

Apague as marcas, deixe o que deve ficar (às vezes, uma combinação), teste e faça o commit. Não é erro seu: é uma **decisão** que precisa de gente. Ramos curtos têm poucos conflitos.

## Desfazer sem pânico

| Situação | Comando |
|---|---|
| Descartar mudanças de um arquivo | `git restore robo.py` |
| Tirar da preparação | `git restore --staged robo.py` |
| Corrigir a última mensagem, antes do push | `git commit --amend` |
| Desfazer um commit já publicado | `git revert abc123` |
| "Perdi tudo!" | `git reflog` |

O `revert` cria um commit novo, que faz o contrário. Seguro para todos. Já `git reset --hard` e `git push --force` **reescrevem** a história: num ramo compartilhado, apagam o trabalho dos outros.

## Boas mensagens

Complete a frase: "se aplicado, este commit vai…". Ruim: `ajustes`. Boa: `Evita divisão por zero quando o sensor não responde`. O **porquê** vale mais que o quê, pois o quê já está no código.

## Achar o culpado (a linha, não a pessoa)

`git bisect` faz busca binária na história: você diz "aqui funcionava, aqui não", e ele testa o meio. Mil commits em dez passos.

O que **nunca** vai para o Git: senhas, chaves, arquivos gerados, a pasta `node_modules`. Use `.gitignore` desde o primeiro dia.

?? Você fez um commit com uma senha e já deu push. Apagar o arquivo e fazer outro commit resolve?
== Não. A senha continua no histórico, à vista de quem voltar um commit.
== **Troque a senha imediatamente**, porque deve ser considerada conhecida. Só depois limpe o histórico, combinando com a equipe.

? O que é um commit?
+ Um retrato do projeto, com autor, mensagem e ligação ao anterior
- Uma cópia do projeto enviada para a nuvem todas as noites
- Um erro de programação
- Um ramo novo
= Ele existe no seu computador. Só vai para o remoto com push.
? Como desfazer, com segurança, um commit que a equipe já baixou?
+ git revert
- git reset --hard seguido de push --force
- Apagar o repositório
- Editar o histórico à mão
= Ele acrescenta um commit contrário, sem reescrever o passado dos outros.
? Quando ocorre um conflito de merge?
+ Quando dois ramos mudam as mesmas linhas de formas diferentes
- Sempre que duas pessoas usam o Git
- Quando falta internet
- Quando duas pessoas criam ramos diferentes no mesmo dia
= O Git junta sozinho mudanças em lugares diferentes. Na mesma linha, alguém precisa decidir.

# Testes automáticos
> Qualidade
Você mudou uma linha. O resto ainda funciona? Conferir tudo à mão leva uma tarde, e ninguém faz. Um computador confere em dez segundos, **toda vez**.

## Um teste

Três partes: preparar, agir, conferir.

```python rodar
def media(notas):
    if not notas:
        return None
    return sum(notas) / len(notas)

def testar(nome, obtido, esperado):
    print("ok  " if obtido == esperado else "FALHOU", nome, "" if obtido == esperado else "esperado %s, veio %s" % (esperado, obtido))

testar("duas notas", media([6, 8]), 7)
testar("uma nota", media([10]), 10)
testar("sem notas", media([]), None)
testar("com decimais", media([7, 8]), 7.5)
```

Bibliotecas como pytest, Vitest e JUnit fazem isso com muito mais conforto.

## A pirâmide

```passos Quantos de cada tipo?
unidade: uma função por vez
> Muitos, centenas ou milhares. Rodam em milissegundos e apontam o lugar exato.
---
unidade + integração: duas ou mais partes reais, como código e banco
> Menos. Pegam erros de encaixe.
---
unidade + integração + ponta a ponta: um navegador de verdade, clicando
> Poucos. Lentos e frágeis, mas provam que o usuário consegue.
```

Este laboratório tem mais de mil testes automáticos. Cada mudança só é publicada se todos passarem.

## O que testar

Não teste tudo: teste o que **pode quebrar**.

- O caminho feliz.
- As **bordas**: vazio, um, o limite, um a mais.
- Entradas inválidas.
- Todo defeito corrigido ganha um teste, para nunca voltar.

Para uma faixa de 0 a 10, os melhores valores são -1, 0, 10 e 11. Erros moram nas fronteiras.

```python rodar
def conceito(n):
    if n < 0 or n > 10: return "inválida"
    if n >= 9: return "A"
    if n > 7: return "B"        # o combinado era: B a partir de 7
    return "C"

casos = [(-0.1, "inválida"), (0, "C"), (6.9, "C"), (7, "B"), (8.9, "B"), (9, "A"), (10, "A"), (10.1, "inválida")]
for n, esperado in casos:
    r = conceito(n)
    print("%5s -> %-9s %s" % (n, r, "" if r == esperado else "<-- ERRO, esperado " + esperado))
```

Só a borda exata revelou o `>` no lugar do `>=`. Corrija e rode de novo.

## TDD

Escreva o teste **antes**: vermelho (falha), verde (passa com o mínimo de código), refatore. Obriga a pensar em como a função será **usada**. Nem todos usam sempre; vale a experiência.

## Cobertura

"90% das linhas foram executadas pelos testes." Útil para achar o que **ninguém** testou. Enganoso como meta: dá para executar uma linha sem conferir nada. Uma verificação melhor é a **mutação**: estrague o código de propósito e veja se algum teste reclama.

```python rodar
def original(a, b): return a if a > b else b
mutantes = {"troca > por <": lambda a, b: a if a < b else b, "troca > por >=": lambda a, b: a if a >= b else b,
            "devolve sempre a": lambda a, b: a}
fracos = [(5, 3)]
bons = [(5, 3), (3, 5), (4, 4)]
for nome, casos in [("suite fraca", fracos), ("suite boa", bons)]:
    vivos = [m for m, f in mutantes.items() if all(f(*c) == original(*c) for c in casos)]
    print(nome, "| 100% de cobertura | defeitos que passaram:", sorted(vivos))
```

(O `>=` sobrevive porque dá o mesmo resultado: é um mutante **equivalente**.)

## Código testável

Difícil de testar costuma ser mal projetado. Passe as dependências por fora: em vez de a função ler o relógio do sistema, receba a hora. Aí o teste escolhe a data que quiser.

?? Um teste passa quase sempre e falha uma vez em cada vinte, sem motivo aparente. O que fazer?
== É um teste instável (*flaky*). Causas comuns: depender da ordem, do relógio, da rede ou de uma espera fixa.
== Não o ignore: a equipe aprende a desprezar o vermelho, e um dia será um defeito real. Conserte ou retire.

? Quais valores testam melhor um campo que aceita de 1 a 100?
+ 0, 1, 100 e 101
- 40, 50 e 60
- Só 50
- 1000 e 2000
= Os defeitos se concentram nas fronteiras.
? Por que ter muitos testes de unidade e poucos de ponta a ponta?
+ Os de unidade são rápidos e mostram onde está o erro
- Os de ponta a ponta são proibidos
- Os de unidade testam o sistema inteiro
- Os de ponta a ponta não usam o navegador
= Os de ponta a ponta são valiosos, porém lentos e frágeis.
? Uma cobertura de 100% garante que o programa não tem defeitos?
+ Não, pois uma linha pode ser executada sem que o resultado seja conferido
- Sim, em qualquer caso
- Sim, se os testes forem rápidos
- Sim, pois todas as linhas foram executadas e conferidas pelo menos uma vez
= Ela mostra o que não foi testado, e não a qualidade do que foi.

# UML: desenhar para conversar
> UML
Uma parede com caixas e setas economiza uma hora de reunião. A **UML** é um conjunto de desenhos padronizados, criado nos anos 1990. Você não precisa dos catorze tipos. Precisa de uns quatro, e de saber quando parar.

## Casos de uso: quem faz o quê

Bonequinhos (atores) ligados a ovais (objetivos). Mostra o **limite** do sistema.

```texto
   Professor ------( Lançar notas )
        \----------( Ver relatório )-------- Coordenação
   Aluno ----------( Ver minhas notas )
```

## Classes: do que é feito

```texto
+---------------------+          +------------------+
|       Equipe        | 1     *  |       Robo       |
|---------------------|<>--------|------------------|
| - nome: String      |          | - peso: double   |
|---------------------|          |------------------|
| + inscrever(t)      |          | + lutar(r): bool |
+---------------------+          +------------------+
                                          ^
                                          |  (triângulo vazio)
                                   +------+------+
                                   |  RoboSumo   |
                                   +-------------+
```

| Símbolo | Significa |
|---|---|
| `+` / `-` / `#` | público / privado / protegido |
| linha simples | associação: conhece |
| losango vazio | agregação: tem, mas existem separados |
| losango cheio | composição: a parte morre com o todo |
| triângulo vazio | herança: é um |
| `1`, `*`, `0..1` | quantos |

## Sequência: quem fala com quem, e quando

O mais útil de todos. O tempo desce.

```passos Um login
navegador -> servidor: POST /login (e-mail, senha)
> Cada participante é uma coluna; cada mensagem, uma seta.
---
servidor -> banco: busca a conta pelo e-mail
banco --> servidor: sal e resumo
> Setas tracejadas são respostas.
---
servidor: confere a senha
> Uma seta para si mesmo.
---
[se confere]  servidor --> navegador: 200 + cookie
[senão]       servidor --> navegador: 401
> O quadro "alt" mostra os caminhos possíveis. É aí que aparecem os casos esquecidos.
```

## Estados: a vida de uma coisa

Perfeito para pedidos, robôs e telas.

```texto
 (●) --> [Rascunho] --enviar--> [Em análise] --aprovar--> [Publicado] --> (◉)
              ^                      |
              +-------recusar--------+
```

Esse desenho vira código quase direto, e impede transições absurdas:

```python rodar
regras = {("rascunho", "enviar"): "análise", ("análise", "aprovar"): "publicado", ("análise", "recusar"): "rascunho"}
class Projeto:
    def __init__(self): self.estado = "rascunho"
    def fazer(self, acao):
        novo = regras.get((self.estado, acao))
        if novo is None:
            return "não posso %s um projeto em %s" % (acao, self.estado)
        self.estado = novo
        return "agora está em " + novo

p = Projeto()
for a in ["aprovar", "enviar", "recusar", "enviar", "aprovar", "enviar"]:
    print("%-8s ->" % a, p.fazer(a))
```

As regras viraram uma tabela, e não uma pilha de `if`. Para acrescentar o estado "arquivado", basta mais uma linha, e tudo o que não está na tabela continua proibido. Projetos sérios de robótica, elevadores e máquinas de café são programados assim.

E uma pergunta que o desenho provoca: o que acontece com um projeto **publicado** que o autor quer corrigir? Falta uma seta. Melhor descobrir agora.

## Quanto desenhar

- Desenhe para **conversar** ou para **pensar**, e não para cumprir tabela.
- Um quadro branco fotografado vale.
- Diagramas em texto (Mermaid, PlantUML) moram no Git, ao lado do código, e envelhecem menos.
- Um diagrama desatualizado é pior que nenhum.

O modelo **C4** é uma alternativa popular para arquitetura: contexto, contêineres, componentes e código, como o zoom de um mapa.

?? Uma nota fiscal tem itens. Se a nota for apagada, os itens perdem o sentido. Uma turma tem alunos; se ela acabar, eles continuam. Que símbolos usar?
== Nota e itens: composição, losango **cheio**. Turma e alunos: agregação, losango **vazio**.
== No banco, a primeira costuma virar `ON DELETE CASCADE`, e a segunda, não.

? Qual diagrama mostra a ordem das mensagens trocadas entre as partes?
+ Sequência
- Classes
- Casos de uso
- Implantação
= Nele, o tempo corre de cima para baixo.
? Um triângulo vazio na ponta de uma linha representa
+ herança
- composição
- uma mensagem
- um estado
= Lê-se "é um": RoboSumo é um Robo.
? Para mostrar as fases de um pedido (criado, pago, enviado), o melhor é o diagrama de
+ estados
- classes
- casos de uso
- pacotes
= Ele mostra as situações possíveis e o que faz passar de uma a outra.

# Projeto e padrões
> Qualidade, UML, Dívida técnica
Código que funciona é o mínimo. Código bem **projetado** aceita mudanças sem que um ajuste na tela quebre o cálculo do frete.

## Coesão e acoplamento

- **Coesão alta:** cada módulo cuida de um assunto.
- **Acoplamento baixo:** módulos sabem pouco uns dos outros.

Teste rápido: se você muda A e precisa mexer em B, C e D, o acoplamento é alto. Se o nome do módulo tem "e" ou "utilidades", a coesão é baixa.

## Princípios SOLID

- **S**, responsabilidade única: uma razão para mudar.
- **O**, aberto e fechado: acrescente sem alterar o que existe.
- **L**, substituição de Liskov: a subclasse funciona onde a mãe funciona.
- **I**, interfaces pequenas.
- **D**, dependa de abstrações, e não de detalhes.

## Padrões de projeto

Em 1994, quatro autores catalogaram soluções que se repetiam. São nomes úteis: "use um Observer" economiza dez minutos de explicação.

```passos Observer: "me avise quando mudar"
botão: lista de interessados = []
> Ele não sabe quem são, nem quantos.
---
tela.inscrever(botão)    som.inscrever(botão)
> Os interessados se cadastram.
---
botão apertado -> avisa todos
> A tela redesenha, o som toca. O botão não mudou uma linha.
---
estatística.inscrever(botão)
> Uma função nova, sem tocar no código antigo.
```

**Strategy** troca o algoritmo sem mexer em quem usa:

```python rodar
def sem_padrao(tipo, valor):
    if tipo == "pix": return valor * 0.95
    elif tipo == "cartao": return valor * 1.03
    elif tipo == "boleto": return valor + 2
# cada forma nova abre esta função de novo

formas = {"pix": lambda v: v * 0.95, "cartao": lambda v: v * 1.03, "boleto": lambda v: v + 2}
def total(forma, valor): return round(formas[forma](valor), 2)

formas["vale"] = lambda v: max(0, v - 50)       # novidade sem alterar total()
for f in sorted(formas):
    print("%-7s" % f, total(f, 100))
```

Outros que você vai encontrar: **Adapter** (encaixa interfaces diferentes, como um adaptador de tomada), **Factory** (centraliza a criação), **Decorator** (acrescenta comportamento em volta) e **Facade** (uma porta simples para um sistema complicado).

O **Singleton**, uma única instância global, é o mais famoso e o mais criticado: esconde dependências e atrapalha testes.

Padrão é remédio, não vitamina. Usar um sem ter o problema só complica.

## Arquitetura

- **Camadas:** tela, regras, dados. Cada uma só fala com a de baixo.
- **Hexagonal** ou limpa: as **regras** no centro, sem saber de banco nem de web. Trocar o banco não toca nelas.
- **Monólito modular:** um programa só, bem dividido por dentro. O melhor começo para quase todos.
- **Microsserviços:** vários programas pequenos. Resolvem problemas de **organização** com muitas equipes, e trazem todos os de sistemas distribuídos.

## Refatorar

Melhorar a estrutura **sem mudar o comportamento**, em passos pequenos, com testes verdes entre um e outro. Sinais de que é hora: função longa, código duplicado, muitos parâmetros, um comentário explicando o que o nome deveria dizer.

```python rodar
def antes(p):
    t = 0
    for i in p:
        if i[2] > 10: t += i[1] * i[2] * 0.9
        else: t += i[1] * i[2]
    return t

MINIMO_ATACADO, DESCONTO = 10, 0.9
def subtotal(preco, qtd):
    cheio = preco * qtd
    return cheio * DESCONTO if qtd > MINIMO_ATACADO else cheio
def depois(itens): return sum(subtotal(preco, qtd) for _, preco, qtd in itens)

pedido = [("roda", 5.0, 4), ("parafuso", 0.5, 100)]
print(antes(pedido), depois(pedido), antes(pedido) == depois(pedido))
```

## Dívida técnica

Um atalho hoje é um empréstimo: você entrega antes e paga **juros** a cada mudança. Às vezes compensa. Mas anote, e pague. Dívida ignorada vira o sistema em que ninguém quer mexer. A regra do escoteiro: deixe o código um pouco mais limpo do que o encontrou.

?? A equipe quer reescrever do zero um sistema feio, mas que funciona há oito anos. Bom plano?
== Raramente. As "gambiarras" costumam ser casos reais aprendidos na marra, e durante a reescrita o negócio não espera.
== Melhor substituir aos poucos: isole uma parte, faça a nova, desvie o uso para ela, repita. É a figueira estranguladora (*strangler fig*).

? O que se busca em um bom projeto?
+ Alta coesão e baixo acoplamento
- Baixa coesão e alto acoplamento
- Poucos arquivos, bem grandes
- Muitos padrões de projeto
= Cada módulo com um assunto, sabendo pouco sobre os outros.
? Refatorar é
+ melhorar a estrutura sem mudar o que o programa faz
- acrescentar funções novas
- corrigir defeitos e acrescentar funções
- reescrever tudo do zero
= Os testes garantem que o comportamento continuou o mesmo.
? Qual padrão permite que vários objetos sejam avisados quando outro muda?
+ Observer
- Singleton
- Adapter
- Factory
= Os interessados se inscrevem, e quem muda avisa a lista, sem conhecê-los.

# Revisão, integração e entrega
> Integração contínua, Versionamento, Qualidade
Entre "funciona no meu computador" e "está no ar para todos" existe um caminho. As melhores equipes o percorrem várias vezes por dia, sem medo. O segredo é automatizar cada passo.

## Revisão de código

Antes de juntar ao ramo principal, outra pessoa lê. Encontra defeitos, sim, mas o maior ganho é **espalhar conhecimento**: ninguém é o único que entende uma parte.

Para quem pede:

- Mudanças **pequenas**. Em 50 linhas, acham-se 10 problemas; em 1.000, "parece bom".
- Diga o quê, o porquê e como testar.

Para quem revisa:

- Critique o código, nunca a pessoa. "Aqui pode vir vazio?" em vez de "você esqueceu".
- Separe o que **impede** a entrega do que é gosto.
- Elogie o que ficou bom.
- Responda no mesmo dia: revisão parada trava os outros.

## Integração contínua (CI)

```passos O que acontece a cada push
push
> Um servidor limpo baixa o projeto. Nada de "na minha máquina".
---
instala -> verifica o estilo -> verifica os tipos
> Os mais rápidos primeiro. Falhou em 20 segundos? Avisa logo.
---
testes de unidade -> integração -> monta o pacote
> Partes independentes rodam ao mesmo tempo.
---
testes no navegador -> busca de segredos e falhas conhecidas
> Se algo fica vermelho, o botão de juntar é bloqueado.
---
verde: pode juntar
> O ramo principal está sempre em condição de ser publicado.
```

```yaml
on: [push, pull_request]
jobs:
  conferir:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - run: npm run lint && npm run typecheck
      - run: npm test
      - run: npm run build
```

"Contínua" quer dizer **todos os dias**. Um ramo que vive três semanas sozinho terá uma junção dolorosa, com ou sem robô.

## Entrega contínua (CD)

- **Entrega contínua:** sempre pronto para publicar, com um clique.
- **Implantação contínua:** passou, publicou, sem clique.

## Publicar com segurança

- **Azul e verde:** duas cópias do ambiente. Publica na parada, testa e vira a chave. Voltar é virar de novo.
- **Canário:** 1% dos usuários primeiro. Tudo bem? 10%, 50%, 100%.
- **Chave de função** (*feature flag*): o código vai desligado e é ligado depois, para quem você quiser.

```python rodar
import hashlib
def ligado(funcao, usuario, porcento):
    d = hashlib.sha256((funcao + ":" + usuario).encode()).digest()
    return (d[0] * 256 + d[1]) % 100 < porcento

pessoas = ["user%d" % i for i in range(1000)]
antes = set()
for p in [1, 10, 50, 100]:
    agora = {u for u in pessoas if ligado("nova-arena", u, p)}
    print("%3d%%: %4d pessoas | quem já tinha continua tendo: %s" % (p, len(agora), antes <= agora))
    antes = agora
```

Por usar o hash da pessoa, e não um sorteio, ninguém vê a novidade aparecer e sumir.

## Versões

`2.5.1` na convenção semântica: **maior** (quebra algo), **menor** (acrescenta), **correção**. De 2.5.1 para 3.0.0: leia as notas antes.

## Medir a entrega

A pesquisa DORA acompanha milhares de equipes com quatro medidas: com que **frequência** publicam, quanto **demora** do commit ao ar, que **porcentagem** das publicações dá problema e em quanto tempo se **recuperam**. O achado: as que publicam mais vezes também quebram **menos**. Passos pequenos são mais seguros.

?? Uma equipe publica uma vez por mês, numa sexta à noite, com todos de plantão, e sempre dá problema. O que propor?
== Publicar **mais** vezes, com menos coisa em cada uma. Se quebrar, há dez mudanças para investigar, e não trezentas.
== Automatize os passos manuais, um por semana. E publique na terça de manhã, com todos descansados.

? O que faz a integração contínua?
+ Confere automaticamente cada mudança com testes e verificações
- Une duas empresas
- Mantém todos em reunião
- Junta o trabalho de todos só no fim do projeto, de uma vez só
= O problema aparece minutos depois do push, e não semanas depois.
? Um lançamento canário é
+ liberar para poucos usuários e ampliar aos poucos
- publicar para todos de uma vez
- testar só no computador do desenvolvedor
- publicar à noite
= Se algo der errado, poucos são afetados, e volta-se atrás.
? De acordo com o versionamento semântico, passar de 1.4.2 para 2.0.0 indica
+ mudanças incompatíveis com a versão anterior
- apenas correções
- só funções novas compatíveis
- uma versão de testes
= O primeiro número muda quando algo que funcionava pode deixar de funcionar.

# Trabalhar em equipe
> Planejamento, Ágil, Processos
Pergunte a quem tem vinte anos de profissão qual foi a parte mais difícil. Quase ninguém responde "algoritmos". Respondem: **pessoas**.

## Conversar bem

- **Peça ajuda cedo.** A regra dos 30 minutos: travou meia hora tentando, pergunte. Travar dois dias em silêncio é caro.
- **Pergunte direito:** o que quero fazer, o que tentei, o que esperava, o que aconteceu, a mensagem de erro **em texto**.
- **Diga más notícias logo.** "Vai atrasar" na segunda é um ajuste. Na sexta, é uma crise.
- **Confirme por escrito** o que se combinou. Memórias divergem.

```passos Uma pergunta ruim e uma boa
"Oi, tá dando erro no robô, sabe o que é?"
> Obriga o outro a fazer cinco perguntas antes de ajudar.
---
"Quero que o robô pare a 10 cm da parede."
> O objetivo.
---
"Uso o ultrassom na porta 2. Ele para a 25 cm."
> O que acontece, com números.
---
"Testei outra porta e outro sensor: igual. O código está neste link, linha 40."
> O que já foi descartado e onde olhar. Muitas vezes, ao escrever isso, você mesmo descobre.
```

## Dividir o trabalho

Quebre em pedaços que uma pessoa termine em um ou dois dias e que possam ser **mostrados**. "Fazer o back-end" não é tarefa. "Salvar a nota e mostrar na lista" é: atravessa tudo, de ponta a ponta, e já dá para usar.

O caminho crítico (de Grafos) diz o que não pode atrasar:

```python rodar
tarefas = {"requisitos": (3, []), "tela": (4, ["requisitos"]), "banco": (2, ["requisitos"]),
           "regras": (5, ["banco"]), "integrar": (2, ["tela", "regras"]), "testar": (2, ["integrar"])}
fim, veio = {}, {}
def termina(t):
    if t not in fim:
        d, deps = tarefas[t]
        antes = max(deps, key=termina) if deps else None
        veio[t] = antes
        fim[t] = d + (fim[antes] if antes else 0)
    return fim[t]
ultimo = max(tarefas, key=termina)
caminho, t = [], ultimo
while t: caminho.insert(0, t); t = veio[t]
print("prazo mínimo:", fim[ultimo], "dias")
print("não podem atrasar:", " -> ".join(caminho))
```

A tela tem folga; as regras, não. Se alguém está livre, ajude nas regras.

## Decidir em grupo

- Escreva a decisão, as opções e o **porquê**, em meia página. É o ADR (registro de decisão). Daqui a um ano, ninguém perguntará "quem inventou isso?".
- Decisão fácil de desfazer: escolha logo e siga. Difícil: pense com calma.
- **Discorde e se comprometa:** defenda sua ideia; decidido outro caminho, ajude-o a dar certo.

## Segurança psicológica

Uma pesquisa do Google com 180 equipes procurou o que as melhores tinham em comum. Não era a soma de talentos. Era as pessoas se sentirem seguras para perguntar, errar e discordar. Quem lidera dá o tom, dizendo primeiro "não sei" e "errei".

## Papéis

Desenvolvimento, projeto de interface, produto, qualidade, dados, operações. Em equipe pequena, todos usam vários chapéus. O que não pode é um chapéu **sem cabeça**: decidam quem responde por cada assunto.

## E a inteligência artificial?

Assistentes escrevem código rápido, e isso muda o trabalho: menos digitação, mais **especificar e revisar**. Você continua responsável pelo que entrega. Não aceite o que não entende, teste como se fosse de um desconhecido e não cole nela segredos nem dados de pessoas.

## Contribuir com código aberto

A melhor escola de equipe que existe: comece por uma documentação confusa ou uma tarefa marcada como "good first issue". Leia as regras do projeto, faça uma mudança pequena, aceite a revisão com gratidão.

?? Num trabalho em grupo, um colega não faz a parte dele. O que tentar antes de brigar ou fazer tudo sozinho?
== Converse em particular e pergunte: pode haver um problema pessoal, vergonha de não saber ou tarefa mal explicada. Ofereça fazer uma parte juntos.
== Combinem algo pequeno, com data. Se continuar, tragam o fato ao grupo ou ao professor, sem ataques: o que foi combinado e o que aconteceu.

? Qual é a melhor forma de dividir o trabalho?
+ Em pedaços pequenos que atravessam o sistema e podem ser mostrados
- Em partes grandes, uma por pessoa, para juntar no fim
- Tudo para a pessoa mais experiente
- Por ordem alfabética
= Entregas verticais revelam cedo os problemas de encaixe.
? Você percebe na segunda-feira que não vai cumprir o prazo de sexta. O melhor é
+ avisar logo e propor alternativas
- esperar até quinta para ver se melhora
- trabalhar escondido à noite
- entregar pela metade sem comentar
= Cedo, ainda dá para cortar escopo, pedir ajuda ou renegociar.
? O que é um ADR?
+ Um registro curto de uma decisão e seus motivos
- Um tipo de teste automático
- Um relatório de horas trabalhadas
- Um diagrama da UML
= Ele explica a quem chegar depois por que as coisas são como são.

# Código que envelhece bem: refatoração @11
O programa funciona. Mesmo assim, ninguém quer mexer nele. Cada mudança pequena leva dias e quebra outra coisa. O nome desse peso é **dívida técnica**, e ela cobra juros.

## O que é refatorar

**Refatorar** é mudar a estrutura **sem mudar o comportamento**. Quem usa não percebe nada. Não é corrigir defeito, nem acrescentar função. Misturar as três coisas em uma só mudança é receita para não saber o que quebrou.

A condição para começar: **testes**. Sem eles, você não está refatorando, está torcendo.

## Cheiros

Martin Fowler e Kent Beck chamaram de **maus cheiros** os sinais de que algo merece atenção:

```ligar O cheiro e o remédio usual
função com 200 linhas = extrair funções menores
o mesmo trecho em três lugares = extrair e chamar
sete parâmetros = agrupar em um objeto
número solto no meio da conta = dar nome a uma constante
comentário explicando o que o trecho faz = transformar o comentário em nome de função
```

## Ao vivo

```python rodar
def preco_v1(t, q, c):
    if t == 1:
        p = 50 * q
        if q > 10:
            p = p - p * 0.1
        if c == "RN": p = p + 30
        else: p = p + 15
    else:
        p = 80 * q
        if q > 10:
            p = p - p * 0.1
        if c == "RN": p = p + 30
        else: p = p + 15
    return p

PRECO = {1: 50, 2: 80}
FRETE = {"RN": 30}
FRETE_COMUM = 15
def com_desconto(valor, quantidade):
    return valor * 0.9 if quantidade > 10 else valor
def preco_v2(tipo, quantidade, estado):
    valor = com_desconto(PRECO[tipo] * quantidade, quantidade)
    return valor + FRETE.get(estado, FRETE_COMUM)

iguais = all(abs(preco_v1(t, q, e) - preco_v2(t, q, e)) < 1e-9 for t in [1, 2] for q in range(30) for e in ["RN", "SE"])
print("as duas dão o mesmo em todos os casos:", iguais)
```

Repare no teste do fim: comparar a versão velha com a nova em **muitos** casos é uma ótima rede quando ninguém escreveu testes antes.

## Um passo de cada vez

```ordenar texto O ciclo seguro
Rodar os testes: tudo verde
Fazer uma mudança pequena de estrutura
Rodar os testes de novo
Gravar no Git com uma mensagem clara
Repetir
```

Se ficou vermelho, **desfaça**. Como o passo foi pequeno, você perde dois minutos, e não a tarde.

## Dívida boa e dívida ruim

Ward Cunningham criou a metáfora: entregar logo, com uma solução imperfeita, é como pegar um empréstimo. Pode valer a pena, **se** você pagar depois.

```classificar Dívida consciente ou descuido?
Consciente: simplificamos para testar a ideia, e anotamos o que falta; usamos uma planilha no primeiro mês, com data para trocar; copiamos o módulo, e a junção está marcada para março
Descuido: ninguém sabia que existia função pronta para isso; sem testes porque não deu tempo, de novo; a senha ficou escrita no código
```

## Quando não

Código que ninguém toca há três anos e funciona não precisa ficar bonito. A **regra do escoteiro** é mais útil: deixe o lugar um pouco mais limpo do que encontrou, **quando** passar por ele.

E desconfie da vontade de **reescrever tudo**. O código velho carrega centenas de correções que ninguém lembra. Troque por partes, mantendo o sistema vivo.

?? Você precisa pôr uma função nova em um arquivo confuso. Refatora antes, depois ou junto?
== Antes, se a bagunça atrapalha: primeiro deixe a mudança fácil, depois faça a mudança fácil. Em **dois** commits.
== Junto é o pior: na revisão, ninguém distingue o que mudou de comportamento.

? Depois de uma refatoração bem feita, quem usa o programa
+ não percebe nenhuma diferença
- encontra funções novas na tela
- vê menos defeitos que antes
- precisa aprender a usá-lo de novo
= Refatorar melhora a estrutura e mantém o comportamento.
? O que torna a refatoração segura é
+ ter testes que rodam a cada passo
- fazer tudo de uma vez
- trabalhar à noite
- apagar o histórico
= Eles avisam na hora se o comportamento mudou.
? Dívida técnica é
+ o custo futuro de uma solução apressada
- o preço das licenças
- o salário da equipe
- um defeito de hardware
= Como em um empréstimo, quanto mais se adia, mais juros.

# Arquitetura: as decisões caras @12
Trocar o nome de uma variável leva dez segundos. Trocar o banco de dados leva seis meses. **Arquitetura** é o conjunto das decisões do segundo tipo. Quem escolhe sem perceber que está escolhendo paga caro.

## Os desenhos mais comuns

```ligar O estilo e a sua ideia
camadas = tela, regras e dados, cada uma só fala com a vizinha
hexagonal = as regras no centro, e o mundo ligado por adaptadores
monólito = um só programa, uma só publicação
microsserviços = vários programas pequenos, cada um com o seu banco
eventos = quem faz avisa, e quem se interessa reage
```

Nenhum é "o melhor". Cada um **compra** algo e **paga** com outra coisa.

## A regra que mais importa

As partes que mudam por motivos diferentes devem ficar separadas, e as **regras do negócio** não devem conhecer detalhes. A regra "aluno com multa não reserva" continua verdadeira com outro banco, outra tela, outro serviço de e-mail.

```python rodar
class ReservaServico:                      # regra pura: não sabe de banco nem de tela
    def __init__(self, repositorio, avisar):
        self.repositorio, self.avisar = repositorio, avisar
    def reservar(self, aluno, sala):
        if self.repositorio.multa(aluno): return "recusada: há multa"
        if self.repositorio.ocupada(sala): return "recusada: sala ocupada"
        self.repositorio.gravar(aluno, sala)
        self.avisar(aluno, "reserva da " + sala)
        return "confirmada"

class RepositorioDeMentira:                # um adaptador; outro falaria com o PostgreSQL
    def __init__(self): self.reservas, self.multas = {"sala 2": "Ana"}, ["Caio"]
    def multa(self, aluno): return aluno in self.multas
    def ocupada(self, sala): return sala in self.reservas
    def gravar(self, aluno, sala): self.reservas[sala] = aluno

servico = ReservaServico(RepositorioDeMentira(), lambda quem, texto: print("  (aviso para %s: %s)" % (quem, texto)))
for aluno, sala in [("Beto", "sala 1"), ("Beto", "sala 2"), ("Caio", "sala 3")]:
    print(aluno, sala, "->", servico.reservar(aluno, sala))
```

O teste rodou sem banco e sem internet. Essa facilidade é um **sinal** de arquitetura saudável.

## Monólito primeiro

Microsserviços resolvem problemas de **muita gente** trabalhando junta e de partes com cargas muito diferentes. Em troca, trazem rede, falhas parciais, monitoramento e publicação de dez coisas. Uma equipe de quatro pessoas quase sempre vai mais rápido com um **monólito bem dividido** por dentro. Se um dia for preciso separar, as fronteiras já existem.

```classificar Monólito ou serviços separados?
Monólito: equipe de quatro pessoas; produto ainda procurando clientes; as partes mudam sempre juntas
Serviços: quarenta equipes publicando todo dia; só o processamento de vídeo precisa de cem máquinas; uma parte tem exigência legal própria
```

## Anotar o porquê

Daqui a um ano alguém vai perguntar: "por que usamos isso?". Um **registro de decisão** (ADR) responde em uma página:

```texto
ADR 7: guardar as fotos fora do banco
Contexto: 40 GB de fotos; a cópia do banco leva 3 horas.
Decisão: fotos em armazenamento de objetos; no banco, só o endereço.
Consequências: cópia em 10 minutos. Precisamos apagar fotos órfãs.
Situação: aceita em 12/03.
```

## Atributos de qualidade

"Rápido, seguro e barato" não orienta ninguém. Escreva **cenários**: "com 500 alunos reservando ao mesmo tempo, 95% das respostas em menos de 1 segundo". Aí dá para comparar opções e testar. Atributos brigam entre si: mais segurança costuma custar conveniência, e o papel da arquitetura é **escolher** em qual lado ceder.

?? O banco caiu, e o site inteiro ficou fora, inclusive a página de "quem somos". O que a arquitetura poderia ter feito?
== Páginas que não dependem do banco deveriam ser servidas sem ele, e as que dependem, degradar com uma mensagem clara.
== Pergunte de cada peça: "se ela cair, o que cai junto?". A resposta deveria ser pequena.

? Decisões de arquitetura se distinguem por serem
+ caras de mudar depois
- as primeiras que se escrevem
- secretas
- feitas só por gerentes
= Por isso merecem mais atenção e registro.
? Para uma equipe pequena em um produto novo, costuma ser melhor começar com
+ um monólito bem dividido por dentro
- cinquenta microsserviços
- nenhum projeto
- dois bancos de dados
= Evita o custo da distribuição antes de ele ser necessário.
? Um registro de decisão (ADR) guarda
+ o contexto, a escolha e as consequências
- o código-fonte
- a lista de defeitos
- as senhas do sistema
= Ele explica o porquê, que o código não conta.

# Achar o defeito com método @13
São 23h, o sistema falha, e a tentação é mudar qualquer coisa e ver se passa. Às vezes passa. Aí você não sabe **o que** consertou, nem se consertou. Depurar é investigação, e investigação tem método.

## O roteiro

```ordenar texto Do relato à correção
Reproduzir o problema
Reduzir ao menor caso que ainda falha
Levantar uma hipótese
Fazer um teste que possa derrubar a hipótese
Achar a causa e corrigir
Escrever um teste automático para o defeito não voltar
```

O primeiro é o mais importante. O que se repete quando se quer está **meio resolvido**. "Às vezes falha" pede mais dados: que horas, que usuário, que navegador, que tamanho de arquivo.

## Dividir ao meio

Mil versões separam a última boa da primeira ruim. Testar uma por uma? Teste a do **meio**. O `git bisect` faz isso:

```python rodar
import random
random.seed(8)
primeira_ruim = random.randint(2, 1000)
testes, boa, ruim = 0, 1, 1000
while ruim - boa > 1:
    meio = (boa + ruim) // 2
    testes += 1
    if meio >= primeira_ruim: ruim = meio
    else: boa = meio
print("a versão %d trouxe o defeito, achada em %d testes (confere: %s)" % (ruim, testes, ruim == primeira_ruim))
```

A mesma ideia serve para dados: o arquivo de 10 mil linhas quebra? Tente com a primeira metade.

## Ler o rastro

A mensagem de erro com a pilha de chamadas assusta e **conta tudo**. Em Python, comece pela **última linha** (o que houve) e suba até a primeira linha que é do **seu** código:

```texto
Traceback (most recent call last):
  File "site.py", line 88, in atender
    total = somar(pedido)
  File "loja.py", line 12, in somar
    return sum(item["preco"] for item in pedido["itens"])
KeyError: 'preco'
```

Existe um item sem preço. A pergunta seguinte não é "como evitar o erro na linha 12", e sim "**quem** deixou entrar um item sem preço?".

## Causa e sintoma

Pôr um `try` em volta esconde. A técnica dos **cinco porquês** ajuda a descer:

```passos O pedido veio com total zero
por quê? O item não tinha preço, e o programa usou 0.
> Aqui muita gente para, e troca o 0 por outra coisa.
---
por quê? O cadastro aceitou salvar sem preço.
> Falta uma validação.
---
por quê? A importação da planilha pula a validação.
> Achamos a porta dos fundos.
---
por quê? Ela grava direto no banco, por ser mais rápida.
> Causa. A correção é passar pela mesma regra, e uma restrição NOT NULL no banco.
```

## Os que se escondem

```classificar Que pista combina com cada tipo?
Concorrência: some quando ponho um print; falha uma vez a cada mil, sem padrão
Ambiente: só acontece no computador do cliente; começou depois de atualizar o sistema
Dados: só com um cliente específico; só com nomes que têm apóstrofo
```

O primeiro grupo tem até apelido, *heisenbug*: observar muda o comportamento, porque o `print` altera os tempos.

## Duas ajudas baratas

**Explique em voz alta**, linha por linha, para um colega ou um patinho de borracha. No meio da explicação, você se ouve dizendo algo que não é verdade.

**Vá dormir.** Depois de duas horas sem avanço, uma pausa rende mais que a terceira.

?? Um defeito foi corrigido em março e voltou em julho. O que faltou?
== Um teste automático que reproduza o problema. Sem ele, qualquer mudança pode trazê-lo de volta.
== Escreva o teste **antes** da correção: ele deve falhar, e depois passar. É a prova de que você achou a causa.

? O primeiro passo da depuração é
+ conseguir reproduzir o problema
- reescrever o módulo
- culpar a biblioteca
- acrescentar um try
= Sem reproduzir, não há como saber se foi corrigido.
? Para achar entre 1000 versões a que trouxe o defeito, dividindo ao meio, bastam cerca de
+ 10 testes
- 500 testes
- 100 testes
- 1000 testes
= 2 elevado a 10 é 1024.
? Escrever um teste que reproduz o defeito, antes de corrigi-lo, serve para
+ provar que a causa foi achada e impedir que volte
- atrasar a entrega
- substituir a correção
- agradar o gerente
= Ele falha antes e passa depois.

# Projeto: do problema à versão 1.0
> Requisitos, Planejamento, Qualidade, Integração contínua
Vamos percorrer um projeto real do começo ao fim: um sistema para emprestar as peças de robótica da escola. Use o mesmo roteiro no seu trabalho de conclusão ou na sua primeira empresa.

## Semana 0: entender

Você conversa com a professora Rita. Hoje, os empréstimos ficam num caderno. Problemas: sensores somem, ninguém sabe com quem estão, e na véspera do torneio falta motor.

O pedido dela era "um aplicativo com código de barras". O **problema** é saber com quem está cada peça e cobrar a devolução.

## O menor produto útil

```passos Cortar até doer
lista de desejos: código de barras, fotos, relatórios, aplicativo, multa, estoque mínimo, login com Google
> Seis meses de trabalho.
---
o que resolve a dor? registrar empréstimo, registrar devolução, ver o que está atrasado
> Três telas.
---
versão 0.1: uma pessoa usa (Rita), num computador, sem login
> Uma semana. E ela já para de usar o caderno.
---
aprendemos: ela empresta KITS, e não peças
> Se tivéssemos feito tudo antes, estaria tudo errado.
```

## Histórias da primeira entrega

1. Como Rita, quero registrar que levei o kit X para o aluno Y até o dia Z.
2. Como Rita, quero registrar a devolução.
3. Como Rita, quero ver os atrasados, dos mais antigos aos mais novos.

## As regras, separadas da tela

```python rodar
class Emprestimos:
    def __init__(self): self.abertos = {}
    def emprestar(self, kit, aluno, hoje, prazo):
        if kit in self.abertos:
            return "o kit %s já está com %s" % (kit, self.abertos[kit][0])
        if prazo <= hoje: return "o prazo precisa ser depois de hoje"
        if any(a == aluno and p < hoje for a, p in self.abertos.values()):
            return "%s tem devolução atrasada" % aluno
        self.abertos[kit] = (aluno, prazo)
        return "ok"
    def devolver(self, kit):
        return "ok" if self.abertos.pop(kit, None) else "o kit %s não estava emprestado" % kit
    def atrasados(self, hoje):
        return [(k, a, hoje - p) for k, (a, p) in sorted(self.abertos.items(), key=lambda x: x[1][1]) if p < hoje]

e = Emprestimos()
testes = [
    ("empresta", e.emprestar("EV3-1", "Ana", 1, 8), "ok"),
    ("não empresta o mesmo", e.emprestar("EV3-1", "Beto", 2, 9), "o kit EV3-1 já está com Ana"),
    ("prazo inválido", e.emprestar("EV3-2", "Beto", 5, 5), "o prazo precisa ser depois de hoje"),
    ("no dia do prazo, não atrasou", e.atrasados(8), []),
    ("um dia depois, atrasou", e.atrasados(9), [("EV3-1", "Ana", 1)]),
    ("quem deve não leva outro", e.emprestar("EV3-2", "Ana", 9, 12), "Ana tem devolução atrasada"),
    ("devolve", e.devolver("EV3-1"), "ok"),
    ("devolver duas vezes", e.devolver("EV3-1"), "o kit EV3-1 não estava emprestado"),
]
for nome, obtido, esperado in testes:
    print("ok    " if obtido == esperado else "FALHOU", nome)
```

A classe não sabe se há site, aplicativo ou banco. Por isso os testes são instantâneos, e a tela pode mudar à vontade.

## Quadro e ritmo

Quatro colunas: A fazer, Fazendo (no máximo 2), Revisão, Pronto. E uma definição de **pronto** que todos aceitam: código revisado, testado, publicado e **mostrado à Rita**.

## Publicar desde o primeiro dia

Ponha no ar, no primeiro dia, uma página que só diz "olá". Parece bobo, e resolve antes o que costuma explodir no fim: domínio, banco, permissões, CI. Depois é só ir enchendo.

## Riscos

| Risco | Chance | Impacto | O que fazer |
|---|---|---|---|
| Rita não ter tempo | alta | alto | combinar 15 min toda sexta |
| Perder os dados | baixa | alto | backup diário e teste de restauração |
| Só um da equipe entender o código | média | alto | revisar e programar em dupla |
| Querer fazer tudo | alta | médio | lista "não faremos agora", à vista |

## A versão 1.0

Vai para uso real quando resolve o problema, e não quando está completa. Acompanhe: Rita voltou ao caderno em algum momento? **Por quê?** A resposta é o próximo item do backlog.

E escreva um README: o que é, como rodar, como testar, a quem perguntar. O teste do README: um colega consegue rodar em 10 minutos, sem falar com você?

## Seu próximo passo

Escolha um problema pequeno e **real** de alguém que você conhece. Faça a versão 0.1 em uma semana. Um projeto simples, no ar, com testes e uma pessoa usando, vale mais num currículo que dez tutoriais copiados.

?? A versão 0.1 está pronta, e Rita diz: "está ótimo!", mas uma semana depois o caderno continua em uso. O que fazer?
== Acreditar no **comportamento**, e não no elogio. Vá até lá e observe um empréstimo de verdade.
== Talvez o computador fique longe do armário, ou o caderno seja mais rápido na correria. A solução pode ser um celular com três botões grandes, e não mais funções.

? O que é um MVP?
+ A menor versão que resolve o problema central e ensina algo
- Uma versão cheia de defeitos
- O projeto completo
- A versão completa, com todas as funções que foram pedidas no início
= É pequena no escopo, e não na qualidade.
? Por que publicar uma página simples já no primeiro dia?
+ Para resolver cedo os problemas de infraestrutura e publicação
- Para ganhar visitas
- Para não precisar escrever testes nem documentação depois
- Porque a hospedagem exige
= O que costuma dar errado no fim passa a ser resolvido no começo.
? Separar as regras do sistema da tela permite
+ testar rápido e trocar a interface sem refazer a lógica
- usar menos computadores
- dispensar o banco de dados
- usar uma linguagem só, sem dividir o código em arquivos
= As regras não dependem de como são mostradas.
