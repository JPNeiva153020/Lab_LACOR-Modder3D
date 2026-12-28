mercado: Analista de requisitos, analista de negócios e product owner vivem de transformar conversa em algo que dá para construir. Desenvolvedor que sabe perguntar e desenhar um modelo refaz menos trabalho, e costuma virar a referência da equipe.
referencias:
- Raul Wazlawick. **Análise e design orientados a objetos para sistemas de informação**. Em português, com muitos exemplos.
- Ian Sommerville. **Engenharia de software**. Os capítulos de requisitos e modelagem.
- Martin Fowler. **UML Essencial**. Curto e prático.
- [Especificação da UML](https://www.omg.org/spec/UML/). O texto oficial da OMG, em inglês.
- [Mermaid](https://mermaid.js.org/). Diagramas escritos como texto, bons para guardar no Git.

# O que o cliente quer de verdade
Um dono de academia pediu: "quero um aplicativo com reconhecimento facial na catraca". Três perguntas depois, o problema apareceu: alunos emprestavam o cartão. Uma foto na tela da recepção, quando o cartão passa, resolvia por um décimo do preço.

## Necessidade, desejo e solução

O cliente quase sempre chega com uma **solução** pronta. O trabalho de análise é voltar um passo:

- **Problema:** gente que não paga está entrando.
- **Necessidade:** saber se quem passa é o dono do cartão.
- **Solução:** reconhecimento facial, foto na tela, catraca com digital...

Quem anota a solução constrói o que foi pedido. Quem acha a necessidade constrói o que resolve.

```classificar Necessidade ou solução?
Necessidade: saber quais alunos estão com mensalidade atrasada; evitar que dois professores reservem a mesma sala; reduzir a fila na secretaria
Solução: um botão vermelho na tela inicial; usar inteligência artificial; mandar mensagem automática às 8h; trocar a planilha por um banco de dados
```

## Quem é afetado

**Partes interessadas** (*stakeholders*) são todos que usam, pagam, sofrem ou mandam no sistema. Na academia: aluno, recepcionista, dono, contador, técnico da catraca. O contador nunca foi à reunião, e é ele quem vai dizer, no último dia, que falta o relatório fiscal.

Uma técnica simples: para cada pessoa, pergunte o que ela **faz** com o sistema, o que **ganha** e o que **teme**.

## Escutar melhor

- **"Me mostra."** Peça para ver a pessoa trabalhando. Ela esquece de contar o que faz sem pensar, como anotar em um papelzinho colado no monitor. O papelzinho é um requisito.
- **"E quando dá errado?"** As exceções são metade do sistema.
- **"Por quê?"** Várias vezes, com gentileza.
- **"Quantos?"** Dez pedidos por dia e dez mil pedem sistemas diferentes.

```passos Uma conversa que sai da solução e chega ao problema
Cliente: preciso exportar tudo para Excel.
> Uma solução. Anote, e siga perguntando.
---
Analista: o que você faz com a planilha?
> Procure o uso.
---
Cliente: separo os inadimplentes e ligo para eles toda sexta.
> Apareceu a tarefa.
---
Analista: e se o sistema já mostrasse essa lista, com o telefone?
> Uma ideia para testar a compreensão.
---
Cliente: aí eu nem precisava da planilha!
> O requisito verdadeiro: ver os inadimplentes da semana.
```

## Outras fontes

Entrevista não é a única. **Observação** mostra o que ninguém conta. **Questionário** alcança muita gente. **Documentos** (o formulário de papel, a planilha velha) mostram os campos que importam. **Oficinas** com várias áreas juntas resolvem na hora as brigas que levariam semanas de e-mail. E o **sistema antigo** é uma especificação viva, com manias incluídas.

?? O dono pede "um relatório com todos os dados". O que perguntar?
== "Que decisão você toma com ele?" Relatório que não muda nenhuma decisão é papel.
== Depois: com que frequência, de qual período, quem lê. Muitas vezes, três números na tela bastam.

? O cliente diz: "quero um chatbot". O primeiro passo da análise é
+ entender que problema ele quer resolver com isso
- escolher a melhor ferramenta de chatbot
- calcular o preço do chatbot
- recusar o pedido
= Chatbot é uma solução. A necessidade ainda não foi dita.
? Quem é parte interessada em um sistema de matrícula?
+ Todos que usam, pagam, mantêm ou são afetados por ele
- Só quem paga pelo desenvolvimento
- Só os alunos
- Apenas os programadores
= Esquecer alguém, como o setor financeiro, costuma aparecer tarde e custar caro.
? Por que observar a pessoa trabalhando, além de entrevistá-la?
+ Porque ela esquece de contar o que faz no automático
- Porque entrevistas são proibidas
- Porque observar dispensa o cliente
- Porque assim se mede a produtividade dela
= Atalhos, papéis colados e exceções aparecem na prática, e não na conversa.

# Escrever requisitos que dá para testar
"O sistema deve ser rápido, seguro e fácil de usar." Três desejos, nenhum requisito. Como você provaria, no dia da entrega, que cumpriu?

## Funcional e não funcional

- **Requisito funcional (RF):** o que o sistema **faz**. "O sistema permite cancelar uma reserva até 2 horas antes."
- **Requisito não funcional (RNF):** **quão bem** faz, ou sob que limites. Desempenho, segurança, usabilidade, disponibilidade, compatibilidade.
- **Regra de negócio (RN):** existe mesmo sem computador. "Aluno com multa não pega livro."

```classificar Qual é o tipo?
Funcional: o aluno renova o empréstimo pelo celular; o sistema envia aviso dois dias antes do prazo; o bibliotecário cadastra um exemplar
Não funcional: a busca responde em até 1 segundo com 50 mil títulos; as senhas são guardadas com hash; o sistema funciona nas duas últimas versões do Chrome
Regra de negócio: cada aluno pode ter 3 livros; livro reservado não pode ser renovado; a multa é de R$ 1 por dia
```

## Pôr número no adjetivo

| Desejo | Requisito |
|---|---|
| rápido | 95% das buscas em até 1 s, com 200 pessoas usando |
| fácil | 8 em cada 10 pessoas novas reservam em menos de 2 min, sem ajuda |
| sempre no ar | disponível 99,5% do mês, das 6h às 23h |
| seguro | após 5 senhas erradas, a conta espera 15 min |

De onde vem o número? Da conversa e do sistema atual. "Hoje demora 20 segundos, e todo mundo reclama" já é um começo.

## As doenças do texto

- **Ambíguo:** "o sistema avisa o aluno e o professor quando *ele* atrasar". Ele quem?
- **Composto:** "cadastra, altera e imprime". São três.
- **Incompleto:** "envia um aviso". Por onde, quando, para quem?
- **Solução disfarçada:** "usar um menu suspenso azul".
- **Impossível de testar:** "amigável", "robusto", "flexível".

```python rodar
suspeitas = ["fácil", "rápido", "amigável", "adequado", "etc", "robusto", "se possível", "e/ou", "vários"]
requisitos = [
    "O sistema deve ser rápido e amigável.",
    "O aluno cancela a reserva até 2 horas antes do início.",
    "O sistema aceita vários formatos, como PDF, etc.",
    "95% das buscas respondem em até 1 segundo.",
]
for r in requisitos:
    achadas = [p for p in suspeitas if p in r.lower()]
    print("REVER" if achadas else "ok   ", r, achadas or "")
```

Um programa de dez linhas já pega a metade. A outra metade precisa de gente lendo.

## Critérios de aceitação

São o combinado de "pronto". O formato **Dado, Quando, Então** ajuda:

```ordenar texto Monte o critério de aceitação da renovação
Dado que Ana tem um livro que vence amanhã
E que ninguém reservou esse livro
Quando Ana toca em "Renovar"
Então o prazo aumenta 7 dias
E o sistema mostra a nova data
```

Cada critério vira um teste. Escreva também o caminho triste: dado que **há** reserva, então a renovação é recusada, com o motivo.

## Prioridade

Tudo é urgente? Então nada é. O método **MoSCoW** divide em: precisa ter (*must*), deveria (*should*), poderia (*could*) e **desta vez não** (*won't*). A última lista é a mais útil: combina em voz alta o que fica de fora.

?? "O sistema deve suportar muitos usuários simultâneos." Reescreva.
== Descubra o número e a situação: "Com 500 alunos se inscrevendo no mesmo minuto, 95% dos pedidos respondem em até 2 segundos, sem perder inscrições."
== Agora há um teste de carga possível, e uma decisão de projeto junto.

? Qual requisito não funcional está bem escrito?
+ A tela de busca abre em até 2 segundos em rede 4G
- O sistema deve ser muito rápido
- O sistema deve ter um visual moderno
- O sistema permite buscar livros
= Dá para medir. O último é funcional.
? "Aluno com multa não pega livro emprestado" é
+ uma regra de negócio
- um requisito não funcional
- um critério de desempenho
- uma solução técnica
= A regra vale até em uma biblioteca de papel.
? O que os critérios de aceitação definem?
+ Quando uma função pode ser considerada pronta
- Quem vai programar
- O preço do sistema
- A linguagem usada
= Eles viram os testes que decidem se foi entregue o combinado.

# Histórias de usuário
Um documento de 200 páginas leva três meses para ficar pronto e está errado no dia seguinte. As equipes ágeis usam algo menor: um cartão que serve de **lembrete para uma conversa**.

## O formato

> **Como** aluna, **quero** ver quais livros vencem esta semana **para** não pagar multa.

Quem, o quê, **para quê**. A terceira parte é a que mais se esquece, e é a que permite achar uma solução melhor.

Uma boa história segue a ideia dos **três C**: o **cartão** (a frase), a **conversa** (os detalhes ditos em voz alta) e a **confirmação** (os critérios de aceitação).

## INVEST

```ligar Junte cada letra de INVEST ao que ela pede
Independente = pode ser feita sem esperar outra
Negociável = os detalhes ainda estão abertos
Valiosa = alguém ganha algo com ela
Estimável = a equipe consegue dizer o tamanho
Sucinta = cabe em poucos dias
Testável = dá para saber se ficou pronta
```

## Fatiar

"Como aluno, quero pagar a mensalidade" é grande demais: cartão, boleto, Pix, recibo, estorno. Uma história gigante se chama **épico**. O jeito **errado** de cortar é por camada: primeiro o banco, depois o servidor, depois a tela. Nada funciona até a última.

O jeito certo é em **fatia vertical**: cada pedaço atravessa tudo e já serve para alguém.

```ordenar texto Fatias de "pagar a mensalidade", da mais simples à mais completa
Pagar com Pix, copiando o código
Ver o recibo depois de pagar
Pagar com cartão, à vista
Receber aviso três dias antes do vencimento
Pagar com cartão, em parcelas
```

Se o projeto parar na segunda, já existe um sistema que recebe dinheiro.

Outras formas de fatiar: por **regra** (primeiro sem desconto), por **caminho** (primeiro o feliz), por **dado** (primeiro só pessoa física), por **quantidade** (primeiro sem paginação).

## Mapa de histórias

Uma lista única esconde o todo. No **mapa** (*story mapping*), a linha de cima é a jornada da pessoa, e embaixo ficam as histórias, da essencial à de luxo:

| Achar | Reservar | Retirar | Devolver |
|---|---|---|---|
| buscar por título | reservar um livro | mostrar o código | registrar na recepção |
| filtrar por área | fila de espera | aviso de "chegou" | lembrete de prazo |
| ver sugestões | reservar em grupo | armário automático | avaliar o livro |

A primeira linha de histórias, sozinha, já é um sistema inteiro e pequeno. Essa é a primeira versão.

## Quando a história não basta

Sistema de hospital, avião ou banco precisa de documento, por lei e por segurança. História também é fraca para requisitos não funcionais, que valem para **todas** as telas. Escreva esses à parte, como restrições.

?? "Como sistema, quero gravar os dados no banco para persistir as informações." O que há de estranho?
== Sistema não quer nada. Falta uma **pessoa** e um ganho.
== É uma tarefa técnica. Ela existe dentro de alguma história, como "Como aluna, quero achar minha reserva amanhã".

? Em uma história de usuário, a parte "para..." serve para
+ mostrar o ganho e permitir soluções melhores
- dizer a data de entrega
- indicar a tecnologia
- nomear o programador
= Sem o porquê, a equipe só executa o que foi pedido.
? O que é uma fatia vertical?
+ Uma parte pequena que atravessa tela, regra e banco e já é útil
- Só as tabelas do banco
- Só o desenho das telas
- Metade da documentação
= Por camada, nada funciona até o fim.
? Uma história grande demais, que precisa ser dividida, é chamada de
+ épico
- sprint
- critério
- protótipo
= Ela é quebrada em histórias que cabem em poucos dias.

# Casos de uso
O caso de uso responde a uma pergunta: **o que alguém consegue fazer com o sistema, do começo ao fim, inclusive quando dá errado?** É mais detalhado que a história, e ótimo para achar buracos.

## O diagrama

```texto
            +------------ Biblioteca ------------+
            |                                    |
 Aluno -----|--- ( Reservar livro )              |
   |        |          |  <<include>>            |
   |        |          v                         |
   |        |    ( Conferir situação )           |
   |        |          ^                         |
   |        |          |  <<include>>            |
   +--------|--- ( Renovar empréstimo )          |
            |          ^                         |
            |          |  <<extend>>             |
            |    ( Avisar fila de espera )       |
            |                                    |
            |    ( Cadastrar exemplar ) ---------|--- Bibliotecário
            +------------------------------------+
```

- **Ator:** um **papel** fora do sistema. Pode ser gente, outro sistema ou até o relógio. Ana que trabalha na biblioteca e também estuda é dois atores.
- **Caso de uso:** um objetivo completo, com verbo. "Reservar livro", e não "clicar em OK".
- **Fronteira:** o retângulo. O que está fora não será programado.
- **include:** sempre acontece, e foi separado para não repetir.
- **extend:** acontece **às vezes**, sob uma condição.

```classificar Include ou extend?
Include (sempre): todo saque confere a senha; toda matrícula gera um comprovante; toda venda baixa o estoque
Extend (às vezes): na compra acima de R$ 500, oferecer parcelas; no saque noturno, limitar o valor; se o cliente pedir, imprimir recibo
```

## O texto vale mais que o desenho

O diagrama é o índice. O conteúdo está na descrição:

> **Caso de uso:** Renovar empréstimo
> **Ator:** Aluno
> **Pré-condição:** o aluno entrou na conta e tem um empréstimo aberto.
> **Fluxo principal:**
> 1. O aluno abre "Meus empréstimos".
> 2. O sistema mostra os livros e os prazos.
> 3. O aluno escolhe um livro e pede a renovação.
> 4. O sistema confere as regras e estende o prazo em 7 dias.
> 5. O sistema mostra a nova data.
>
> **Alternativos:**
> 4a. O livro está reservado: o sistema recusa e mostra a data de devolução.
> 4b. Já houve 3 renovações: o sistema recusa e explica.
> 4c. O empréstimo está atrasado: o sistema recusa e mostra a multa.
>
> **Pós-condição:** o novo prazo está gravado.

Os alternativos são numerados pelo passo em que se separam. Para achá-los, passe por cada passo e pergunte: **"e se não?"**

```python rodar
def renovar(emp, hoje):
    if hoje > emp["prazo"]:
        return "4c: atrasado, multa de R$ %d" % (hoje - emp["prazo"])
    if emp["reservado"]:
        return "4a: reservado por outra pessoa"
    if emp["renovacoes"] >= 3:
        return "4b: limite de renovações"
    emp["prazo"] += 7
    emp["renovacoes"] += 1
    return "5: novo prazo, dia %d" % emp["prazo"]

for e in [{"prazo": 20, "reservado": False, "renovacoes": 0}, {"prazo": 20, "reservado": True, "renovacoes": 0}, {"prazo": 20, "reservado": False, "renovacoes": 3}, {"prazo": 15, "reservado": False, "renovacoes": 0}]:
    print(renovar(e, 18))
```

Cada linha do caso de uso virou um `if`, e cada alternativo é um teste. Foi por isso que valeu escrever.

## Tamanho certo

"Gerenciar biblioteca" é grande demais. "Digitar o título" é pequeno demais. O teste: a pessoa se levantaria da cadeira **satisfeita** depois de fazer isso?

?? O sistema precisa mandar lembretes todos os dias às 8h, sem ninguém pedir. Quem é o ator?
== O **tempo**, ou um agendador. Costuma-se desenhar um ator chamado "Relógio".
== Ator é quem dispara a interação de fora, e não precisa ser gente.

? No diagrama de casos de uso, um ator representa
+ um papel que interage com o sistema por fora
- uma pessoa específica da empresa
- uma tela do sistema
- uma tabela do banco
= A mesma pessoa pode ter vários papéis.
? "Conferir senha" acontece em todo saque. A relação é
+ include
- extend
- generalização
- composição
= Extend é para o que acontece só em certas condições.
? Como achar os fluxos alternativos?
+ Perguntando "e se não?" em cada passo do fluxo principal
- Contando o número de atores
- Olhando o diagrama de classes
- Copiando de outro sistema
= Cada passo que pode falhar ou mudar dá origem a um alternativo.

# Diagrama de classes
Antes de programar, vale descobrir quais **coisas** existem no problema e como se ligam. O diagrama de classes é esse mapa. Ele serve para pensar, e não para enfeitar.

## Primeiro, o domínio

Pegue o texto dos requisitos e marque os substantivos: "O **aluno** faz **reservas** de **livros**. Cada livro tem vários **exemplares**. O **empréstimo** tem **prazo** e pode gerar **multa**."

Depois, limpe: *prazo* é um dado do empréstimo, e não uma classe. *Livro* e *exemplar* são diferentes, e essa é a descoberta mais importante: a obra "Dom Casmurro" é uma, e a biblioteca tem cinco cópias. Quem é emprestado é o **exemplar**.

## A notação

```texto
+--------------------+         1    0..* +--------------------+
|       Aluno        |-------------------|     Emprestimo     |
+--------------------+   faz             +--------------------+
| - nome: String     |                   | - prazo: Date      |
| - matricula: String|                   | - renovacoes: int  |
+--------------------+                   +--------------------+
| + podePegar(): bool|                   | + renovar(): void  |
+--------------------+                   +--------------------+
                                                0..* |
                                                     | 1
 +--------------+ 1       1..* +---------------------+
 |     Obra     |<>------------|      Exemplar       |
 +--------------+              +---------------------+
```

Três partes: nome, atributos, operações. O `-` é privado, o `+` é público.

A **multiplicidade** fica na ponta: `1`, `0..1`, `0..*`, `1..*`. Leia dos dois lados: "um aluno faz zero ou muitos empréstimos; cada empréstimo é de **um** aluno".

## Os tipos de linha

```ligar Junte a relação ao seu significado
associação = um conhece o outro
agregação (losango vazio) = tem partes que existem sem ele
composição (losango cheio) = tem partes que morrem com ele
generalização (triângulo vazio) = é um tipo de
dependência (linha tracejada) = usa por um momento
realização (tracejada com triângulo) = cumpre o contrato de uma interface
```

Item de pedido e pedido: **composição**, porque o item não faz sentido sozinho. Time e jogador: **agregação**, porque o jogador continua existindo. A diferença entre agregação e associação é tão discutida que muita gente usa só associação. Composição, sim, muda o programa: apagar o pedido apaga os itens.

## Do diagrama ao código

```python rodar
class Exemplar:
    def __init__(self, codigo):
        self.codigo, self.emprestado = codigo, False

class Obra:
    def __init__(self, titulo, quantos):          # composição: a obra cria os exemplares
        self.titulo = titulo
        self.exemplares = [Exemplar("%s-%d" % (titulo[:3], i + 1)) for i in range(quantos)]
    def livre(self):
        return next((e for e in self.exemplares if not e.emprestado), None)

class Aluno:
    LIMITE = 2
    def __init__(self, nome):
        self.nome, self.emprestimos = nome, []     # 0..*
    def pegar(self, obra):
        e = obra.livre()
        if len(self.emprestimos) >= self.LIMITE:
            return "%s já tem %d" % (self.nome, self.LIMITE)
        if e is None:
            return "sem exemplar de " + obra.titulo
        e.emprestado = True
        self.emprestimos.append(e)                 # 1 exemplar por empréstimo
        return "%s levou %s" % (self.nome, e.codigo)

dom, vidas = Obra("Dom Casmurro", 1), Obra("Vidas Secas", 2)
ana, bia = Aluno("Ana"), Aluno("Bia")
for quem, obra in [(ana, dom), (bia, dom), (ana, vidas), (ana, vidas)]:
    print(quem.pegar(obra))
```

## Classe de associação

Onde fica a **nota**? No aluno não: ele tem várias. Na disciplina também não. A nota é do **encontro** dos dois: a matrícula. Sempre que uma relação de muitos para muitos tem dados próprios, nasce uma classe no meio.

?? Um colega desenhou `Aluno` como subclasse de `Pessoa`, e `Professor` também. Um professor resolve fazer uma segunda graduação. E agora?
== Um objeto não pode ser das duas subclasses ao mesmo tempo, na maioria das linguagens.
== Aluno e professor são **papéis**, e papéis mudam. Melhor: uma `Pessoa` que **tem** vínculos.

? "Um pedido tem de 1 a muitos itens, e os itens não existem sem ele." A relação é
+ composição
- generalização
- dependência
- realização
= A vida da parte depende do todo.
? A nota de um aluno em uma disciplina deve ficar
+ na classe que representa a matrícula
- na classe Aluno
- na classe Disciplina
- em uma variável global
= Ela pertence ao encontro dos dois, uma classe de associação.
? A multiplicidade 0..1 em uma ponta significa
+ nenhum ou um
- exatamente um
- um ou muitos
- zero vírgula um
= O primeiro número é o mínimo, e o segundo é o máximo.

# Diagrama de sequência
O diagrama de classes mostra quem existe. O de sequência mostra uma **cena**: quem fala com quem, e em que ordem. É o melhor desenho para descobrir que falta alguém no elenco.

## Como se lê

O tempo desce. Cada participante tem uma linha vertical, a **linha de vida**. Seta cheia é um pedido; seta tracejada é a resposta.

```texto
Aluno        Tela         Servico        Repositorio
  |  renovar(8) |             |               |
  |------------>|  renovar(8) |               |
  |             |------------>|  buscar(8)    |
  |             |             |-------------->|
  |             |             |<- - emprestimo|
  |             |             |               |
  |             |             |-- podeRenovar() (ele mesmo)
  |             |             |  salvar(e)    |
  |             |             |-------------->|
  |             |<- - novaData|               |
  |<- - mostra  |             |               |
```

Repare no detalhe: a tela não fala com o repositório. Se falasse, a regra poderia ser pulada. O desenho deixa isso visível em um segundo.

## Quadros

Um retângulo em volta de parte das mensagens muda o comportamento:

- **alt:** se e senão.
- **opt:** só se a condição valer.
- **loop:** repete.
- **par:** ao mesmo tempo.
- **ref:** "veja o outro diagrama".

```classificar Qual quadro usar?
alt: se o pagamento passou, mostra o recibo; senão, mostra o erro
opt: se o cliente marcou, manda e-mail
loop: para cada item do carrinho, confere o estoque
par: consulta o frete em três transportadoras de uma vez; carrega a foto e os comentários ao mesmo tempo; avisa o estoque e o financeiro juntos
```

## Síncrona ou assíncrona

Seta com a ponta **cheia**: espera a resposta. Seta com a ponta **aberta**: manda e segue. Confundir as duas no desenho é confundir "a tela trava 5 segundos" com "a tela responde na hora".

## Escrever em texto

Ferramentas como Mermaid e PlantUML desenham a partir de texto. O diagrama mora no Git, junto do código, e a mudança aparece na revisão:

```texto
sequenceDiagram
  Aluno->>Tela: renovar(8)
  Tela->>Servico: renovar(8)
  Servico->>Repositorio: buscar(8)
  Repositorio-->>Servico: empréstimo
  alt há reserva
    Servico-->>Tela: recusado
  else livre
    Servico->>Repositorio: salvar
    Servico-->>Tela: nova data
  end
```

```ordenar texto Ponha as mensagens de uma compra em ordem
Cliente envia o pedido à loja
Loja confere o estoque
Loja pede a cobrança ao serviço de pagamento
Pagamento responde que foi aprovado
Loja grava o pedido e baixa o estoque
Loja mostra o número do pedido ao cliente
```

## Quando desenhar

Não desenhe todos os casos. Desenhe os que envolvem **três ou mais** participantes, os que passam por outro sistema, e aquele que ninguém da equipe explica do mesmo jeito. Um desenho no quadro, com foto, muitas vezes basta.

?? No diagrama, um mesmo objeto recebe quinze mensagens e todos os outros recebem uma. O que isso sugere?
== Ele sabe e faz tudo. É a "classe deus": qualquer mudança mexe nela.
== Procure responsabilidades que podem ir para quem tem os dados. O diagrama ajudou antes de existir uma linha de código.

? O que a direção vertical representa no diagrama de sequência?
+ O tempo, de cima para baixo
- A importância de cada classe
- A herança entre classes
- O tamanho das mensagens
= Mensagem mais abaixo acontece depois.
? O quadro "alt" serve para
+ mostrar caminhos alternativos, como se e senão
- repetir mensagens
- apagar um objeto
- indicar ações ao mesmo tempo
= Repetição é loop; ao mesmo tempo é par.
? O que diferencia uma mensagem assíncrona?
+ Quem envia segue sem esperar a resposta
- Ela nunca chega
- Ela é sempre mais lenta
- Ela vai de baixo para cima
= Na síncrona, quem chama espera.

# Atividades e estados
Dois diagramas para comportamento. O de **atividades** mostra o caminho de um trabalho. O de **estados** mostra a vida de **uma coisa**.

## Atividades: um fluxograma com superpoderes

```texto
   (•)
    |
 [Receber pedido]
    |
   < tem estoque? >--- não --->[Avisar cliente]--->(◎)
    | sim
  ===========        barra: separa em paralelo
   |        |
[Cobrar] [Separar]
   |        |
  ===========        barra: espera os dois
    |
 [Enviar] --> (◎)
```

- Bolinha cheia: início. Alvo: fim.
- **Losango:** decisão. Sai por **um** caminho.
- **Barra:** separa (*fork*) em caminhos que andam **juntos**, e outra barra (*join*) espera **todos**.
- **Raias:** colunas que dizem quem faz o quê.

Confundir losango com barra é o erro mais comum. Losango escolhe; barra divide e espera.

Este diagrama é o mais fácil de mostrar para quem não é da área: qualquer pessoa da secretaria consegue seguir as setas com o dedo e dizer "não, aqui primeiro a gente liga para o aluno". Use-o para descobrir o processo **como ele é**, antes de propor como deveria ser.

```python rodar
cobrar, separar, embalar, enviar = 5, 20, 10, 3
print("um depois do outro: %d min" % (cobrar + separar + embalar + enviar))
print("cobrar em paralelo: %d min" % (max(cobrar, separar + embalar) + enviar))
```

O tempo da parte paralela é o do caminho **mais demorado**.

## Estados: a vida de um objeto

Um empréstimo nasce, vence, atrasa, é devolvido. Nem toda mudança é permitida:

```texto
          renovar / prazo+7
             +-----+
             v     |
 (•)--->[ Aberto ]-+---- devolver ----->[ Devolvido ]--->(◎)
             |                               ^
      prazo venceu                           |
             v                               |
        [ Atrasado ]-- devolver / gera multa-+
```

A seta leva `evento [condição] / ação`. Exemplo: `renovar [sem reserva] / prazo+7`.

O valor aparece no que **não** está desenhado: não há seta de Devolvido para Aberto. Se o sistema permitir, é defeito. E de Atrasado não se renova.

```python rodar
transicoes = {
    ("aberto", "renovar"): "aberto", ("aberto", "vencer"): "atrasado",
    ("aberto", "devolver"): "devolvido", ("atrasado", "devolver"): "devolvido",
}
def viver(eventos):
    estado = "aberto"
    for e in eventos:
        novo = transicoes.get((estado, e))
        if novo is None:
            return "%s: '%s' não é permitido" % (estado, e)
        estado = novo
    return estado
print(viver(["renovar", "renovar", "devolver"]))
print(viver(["vencer", "renovar"]))
print(viver(["devolver", "devolver"]))
```

Os dois últimos casos foram recusados sem nenhum `if` escrito para eles: bastou a combinação não existir. A tabela é o diagrama. Trocar uma pilha de `if` por ela deixa a regra em um lugar só.

## Qual usar?

```classificar Atividades ou estados?
Atividades: o processo de matrícula, com aluno, secretaria e financeiro; os passos para publicar uma versão; como uma compra passa por três setores
Estados: um pedido que vai de criado a entregue; um semáforo; a conta que pode estar ativa, bloqueada ou encerrada
```

A pergunta que decide: estou seguindo o **trabalho** ou uma **coisa**?

?? Em um sistema, `pedido` tem os campos `pago`, `enviado` e `cancelado`, todos verdadeiro ou falso. Que problema os estados mostrariam?
== Três campos permitem 8 combinações, inclusive "cancelado e enviado e não pago". Quase todas são impossíveis no mundo real.
== Um campo só, `situacao`, com as transições permitidas, elimina os absurdos.

? No diagrama de atividades, a barra que separa o fluxo indica
+ caminhos que acontecem ao mesmo tempo
- uma escolha entre dois caminhos
- o fim do processo
- um erro
= A escolha é o losango.
? O diagrama de estados descreve
+ a vida de um objeto e as mudanças permitidas
- a ordem das mensagens entre objetos
- as tabelas do banco
- as telas do sistema
= Ordem de mensagens é o de sequência.
? Dois ramos paralelos levam 5 e 30 minutos e se encontram em uma barra. A parte paralela leva
+ 30 minutos
- 35 minutos
- 5 minutos
- 25 minutos
= A barra de junção espera o mais demorado.

# Protótipos e validação
Mostre um desenho ruim, e as pessoas falam. Mostre um documento de 60 páginas, e elas assinam sem ler. É por isso que o protótipo economiza meses.

## Níveis de detalhe

- **Papel ou quadro:** dez minutos. Serve para discutir o caminho.
- **Esqueleto de tela** (*wireframe*): sem cor, só posição. Discute o que aparece e onde.
- **Protótipo navegável** (Figma e parecidos): parece pronto e é só imagem. Serve para testar com usuários.
- **Prova técnica:** código descartável para responder "dá para fazer?".

Comece pelo mais feio que responda à pergunta. Protótipo bonito cedo demais traz comentário sobre a cor do botão, e ninguém nota que falta uma etapa.

```classificar Qual protótipo responde melhor?
Papel: em quantos passos fica a matrícula?; o que aparece primeiro na tela inicial?
Navegável: pessoas novas acham o botão de cancelar?; a ordem das telas faz sentido para quem nunca viu?
Prova técnica: a câmera do celular lê esse código de barras gasto?; o banco aguenta essa consulta em 1 segundo?
```

## Testar com cinco pessoas

Dê uma **tarefa**, e não uma visita guiada: "você precisa devolver um livro atrasado; mostre como faria". Depois, cale-se. Não ajude. A vontade de explicar é o sinal de que a tela falhou.

Com poucas pessoas, os maiores problemas já se repetem. É melhor testar com cinco, corrigir e testar com mais cinco do que testar uma vez só com dez.

## Verificar e validar

- **Verificação:** o documento está certo? Completo, sem contradição, testável?
- **Validação:** é o documento **certo**? É disso que a pessoa precisa?

Contradições são comuns em textos longos. O RF12 diz que o aluno cancela até 2 horas antes; o RN04 diz 24 horas. Uma **revisão em grupo**, com uma pessoa lendo em voz alta, encontra essas.

```ordenar texto Um ciclo de validação de uma semana
Segunda: escrever as três tarefas que o usuário precisa conseguir
Terça: desenhar o esqueleto das telas no papel
Quarta: montar o protótipo navegável
Quinta: testar com cinco pessoas, sem ajudar
Sexta: decidir o que muda e atualizar os requisitos
```

## O custo de descobrir tarde

```python rodar
# Custo relativo para corrigir o mesmo engano, conforme a fase (ordem de grandeza)
fases = [("conversa", 1), ("projeto", 5), ("código", 10), ("testes", 20), ("no ar", 100)]
for nome, custo in fases:
    print("%-9s %4d %s" % (nome, custo, "#" * (custo // 2 or 1)))
```

Os números exatos variam e são discutidos entre pesquisadores. A direção, ninguém discute: no papel, é uma borracha; no ar, é código, dado gravado errado e cliente irritado.

## Mostrar o que falta

Um risco do protótipo bonito: o cliente pensa que está pronto. "Já funciona, é só ligar!" Diga desde o começo: isto é um **desenho**. Deixar algo visivelmente de rascunho ajuda.

?? No teste, quatro das cinco pessoas tocaram na foto do livro esperando abrir detalhes, e nada acontece. Elas erraram?
== Quem errou foi a tela. Se quase todos esperam uma coisa, essa coisa é o requisito.
== Faça a foto abrir os detalhes, ou mude a aparência para não parecer tocável.

? Validar requisitos é responder à pergunta
+ estamos construindo a coisa certa?
- o código compila?
- o documento tem capa?
- quantas linhas foram escritas?
= Construir certo a coisa é a verificação.
? Durante um teste com usuário, a pessoa trava. O que você faz?
+ Observa e anota, sem ajudar de imediato
- Explica onde clicar
- Encerra o teste
- Pede para ela ler o manual
= O travamento é a informação que você foi buscar.
? Por que começar com desenhos simples no papel?
+ Porque se discute o caminho, e mudar custa quase nada
- Porque o cliente prefere papel
- Porque as cores não importam em sistemas
- Porque é a versão final
= O detalhe visual cedo demais desvia a conversa.

# Quando os requisitos mudam
"Só mais uma coisinha." Toda semana, uma. No fim, o projeto dobrou, o prazo não, e ninguém sabe dizer quando aconteceu. Mudança é normal. Mudança **invisível** é que mata.

## Por que mudam

O cliente só entende o que quer quando vê funcionando. A lei muda. O concorrente lança algo. Alguém importante não foi ouvido. Congelar tudo no primeiro dia só garante entregar o que não serve mais.

## O caminho de uma mudança

```ordenar texto Do pedido à decisão
Registrar o pedido, com quem pediu e por quê
Ver o que ele afeta: telas, regras, banco, testes
Estimar o custo e o efeito no prazo
Decidir com quem responde pelo projeto
Atualizar os requisitos e avisar todos
Fazer, testar e entregar
```

Em equipes ágeis, o caminho é mais curto: a mudança entra na lista, ganha prioridade, e **outra coisa sai** ou desce. A frase que resolve: "Dá para fazer. O que tiramos para caber?"

## Rastreabilidade

Se a regra da multa mudar, o que mexer? A **matriz de rastreabilidade** liga cada requisito à sua origem, ao código e ao teste:

| Requisito | Origem | Onde está | Testes |
|---|---|---|---|
| RF07 renovar | entrevista, Ana | servico/renovar | T21, T22 |
| RN04 limite de 3 | regulamento, art. 8 | servico/renovar | T22 |
| RF09 multa | financeiro | servico/multa | T30 |

```python rodar
liga = {"RF07": ["renovar"], "RN04": ["renovar", "tela_emprestimos"], "RF09": ["multa", "relatorio"]}
testes = {"renovar": ["T21", "T22"], "multa": ["T30"], "relatorio": [], "tela_emprestimos": ["T40"]}
def impacto(req):
    partes = liga[req]
    t = [x for p in partes for x in testes[p]]
    sem = [p for p in partes if not testes[p]]
    print(req, "-> mexe em", partes, "| rodar", t, "| SEM TESTE: %s" % sem if sem else "")
for r in liga:
    impacto(r)
```

O programa achou uma parte sem teste nenhum. Em sistemas críticos, a matriz é obrigatória. Nos outros, o número da história no commit já resolve boa parte.

## Crescimento sem controle

O **scope creep** é o escopo que incha aos poucos. Sinais: pedidos no corredor, "já que está mexendo aí", ninguém sabe dizer o que **não** será feito.

```classificar Ajuda ou alimenta o descontrole?
Ajuda: escrever o que fica de fora; responder com o efeito no prazo; ter uma pessoa que decide a prioridade
Alimenta: aceitar pedido por mensagem e não anotar; programar um extra de surpresa; dizer sim para não desagradar
```

Repare no "extra de surpresa". Fazer o que ninguém pediu também é problema: precisa de teste, manutenção e pode estar errado.

## Versões

Requisito também tem versão. Guarde no Git ou em uma ferramenta que mostre quem mudou, quando e por quê. Em uma discussão de seis meses depois, o histórico vale mais que a memória.

?? O diretor pede, no corredor, "um filtro por data, coisa de cinco minutos". O que você responde?
== "Claro, me manda por escrito que eu vejo o que afeta." Sem grosseria, e o pedido passa a existir.
== O filtro pode ser simples. Mas o relatório usa outra data, o índice do banco não cobre, e a exportação também precisa. Cinco minutos viram dois dias, e agora isso fica visível.

? O que a matriz de rastreabilidade permite responder?
+ O que é afetado se este requisito mudar
- Quem é o melhor programador
- Qual a cor de cada tela
- Quanto custa o servidor
= Ela liga requisito, origem, código e teste.
? Um pedido novo chega com o prazo já apertado. A atitude mais saudável é
+ mostrar o custo e combinar o que sai para ele entrar
- aceitar e não avisar ninguém
- recusar todos os pedidos
- trabalhar de madrugada em segredo
= A decisão é de quem responde pelo projeto, com informação na mão.
? Scope creep é
+ o crescimento do escopo sem controle
- um defeito de memória
- um tipo de diagrama
- a primeira reunião feita com o cliente
= Acontece aos poucos, com pedidos pequenos que ninguém registra.

# Projeto: analisar um sistema de caronas
Vamos percorrer a análise inteira de um sistema pequeno: **caronas entre alunos** da universidade. Tente cada etapa antes de ver a resposta.

## 1. Problema e pessoas

Ônibus cheio à noite, carros com lugares vazios. Partes interessadas: quem dirige, quem pega carona, a universidade (segurança), as famílias.

O medo mais citado nas conversas: **"não vou entrar no carro de um estranho"**. Um sistema que ignora isso está tecnicamente perfeito e vazio.

## 2. Requisitos

```classificar Separe os requisitos do sistema de caronas
Funcional: o motorista publica uma carona com origem, horário e vagas; o passageiro pede uma vaga; os dois avaliam a viagem
Não funcional: a busca responde em até 1 segundo; o telefone só aparece depois da confirmação; funciona em celular com tela de 360 pontos
Regra de negócio: só entra quem tem e-mail da universidade; não se pede vaga em carona cheia; cancelar com menos de 1 hora conta como falta
```

## 3. História com critério

> Como aluna do turno da noite, quero ver só caronas de pessoas do meu curso para me sentir segura.

*Dado* que há 10 caronas para o meu bairro, 3 delas do meu curso, *quando* ligo o filtro "meu curso", *então* vejo só as 3.

## 4. Modelo

```texto
Pessoa 1 ---- 0..* Carona        (dirige)
Pessoa 1 ---- 0..* Pedido        (faz)
Carona 1 ---- 0..* Pedido
Pedido 1 ---- 0..2 Avaliacao     (uma de cada lado)
```

Motorista e passageiro **não** são classes: são papéis de `Pessoa`. A mesma Bia dirige na terça e pega carona na quinta.

## 5. Estados do pedido

```python rodar
regra = {
    ("pedido", "aceitar"): "confirmado", ("pedido", "recusar"): "recusado", ("pedido", "cancelar"): "cancelado",
    ("confirmado", "cancelar"): "cancelado", ("confirmado", "concluir"): "concluído",
    ("concluído", "avaliar"): "avaliado",
}
estados = sorted({a for a, _ in regra} | set(regra.values()))
eventos = sorted({e for _, e in regra})
print("%-11s" % "" + "".join("%-12s" % e for e in eventos))
for s in estados:
    print("%-11s" % s + "".join("%-12s" % (regra.get((s, e), "-")) for e in eventos))
```

Leia a tabela procurando buracos. O que acontece se o motorista cancela a **carona**, com três pedidos confirmados? Falta um evento. A tabela mostrou.

## 6. A cena mais difícil

```passos Dois pedidos para a última vaga
Ana -> pedir vaga (resta 1)
> O sistema registra o pedido 1, situação "pedido".
---
Caio -> pedir vaga (resta 1)
> Pedir ainda não ocupa a vaga. Os dois esperam.
---
motorista -> aceitar pedido 1
> Vagas: 0. O pedido de Ana fica confirmado.
---
motorista -> aceitar pedido 2
> Recusado: carona cheia. Isto precisa estar escrito em algum requisito.
```

Nenhum dos requisitos da lista dizia **quando** a vaga é ocupada: no pedido ou no aceite. Descobrir isso agora custou uma conversa.

## Entregáveis de uma boa análise

1. Uma página com problema, pessoas e o que fica **de fora** (pagamento, rota no mapa).
2. Requisitos numerados e priorizados.
3. Casos de uso dos três principais objetivos.
4. Diagrama de classes do domínio e um de estados.
5. Protótipo testado com cinco pessoas, com o que mudou.

?? A universidade pede acesso a todas as conversas entre motoristas e passageiros, "por segurança". Isso é um requisito?
== É um pedido de uma parte interessada, e entra em conflito com outras e com a lei de proteção de dados.
== O papel da análise é achar a necessidade (agir em caso de denúncia) e propor algo proporcional: botão de denúncia, com acesso só à conversa denunciada.

? Por que "motorista" não deve ser uma classe à parte neste sistema?
+ Porque é um papel que a mesma pessoa assume em alguns dias
- Porque motoristas não usam o sistema
- Porque a UML proíbe
- Porque faltam atributos
= A mesma pessoa dirige em um dia e pega carona em outro.
? A tabela de estados ajudou a encontrar
+ situações sem regra definida
- erros de português
- o preço do projeto
- a cor das telas
= Cada célula vazia pede a pergunta "isso pode acontecer?".
? Escrever o que fica de fora do sistema serve para
+ alinhar expectativas e conter o crescimento do escopo
- aumentar o tamanho do documento
- esconder problemas do cliente
- dispensar os requisitos
= O que não é dito vira cobrança no dia da entrega.
