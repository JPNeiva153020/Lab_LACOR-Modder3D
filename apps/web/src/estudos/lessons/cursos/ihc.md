mercado: UX é uma carreira inteira, mas todo desenvolvedor ganha com ela. Assistir a cinco pessoas usando a sua tela ensina mais que semanas de opinião.
referencias:
- Simone Barbosa e colegas. **Interação Humano-Computador e Experiência do Usuário**. Livro brasileiro, usado na maioria dos cursos.
- Don Norman. **O design do dia a dia**. Depois dele, você nunca mais olha uma porta do mesmo jeito.
- [As 10 heurísticas de Nielsen](https://www.nngroup.com/articles/ten-usability-heuristics/), no site do próprio grupo (em inglês).
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/), o padrão internacional de acessibilidade na web.
- [Leis de UX](https://lawsofux.com/pt/), resumo visual e em português.

# A culpa não é do usuário
> Usabilidade, Modelos mentais
Você já empurrou uma porta que era de puxar? Sentiu-se bobo? Don Norman, que estudou isso a vida toda, diz que a boba era a **porta**. Uma porta que precisa de um aviso "PUXE" foi mal desenhada. Esta matéria é sobre fazer portas que não precisam de aviso.

## O que é usabilidade

A norma ISO 9241-11 dá uma definição que se pode medir. Pessoas **específicas**, com objetivos específicos, num contexto específico, conseguem usar com:

- **Eficácia:** chegam ao fim?
- **Eficiência:** com que esforço e em quanto tempo?
- **Satisfação:** como se sentem?

Repare nas palavras "específicas". Não existe tela "fácil" em abstrato. O painel de um avião é ótimo para o piloto e impossível para o passageiro. A primeira pergunta é sempre: **fácil para quem, fazendo o quê, onde?**

## Usabilidade, UX e interface

- **Interface (UI):** o que se vê e toca.
- **Usabilidade:** o quanto dá para usar bem.
- **Experiência (UX):** tudo o que a pessoa vive, do anúncio ao suporte.

Um aplicativo de entrega pode ter telas lindas e uma experiência ruim, se a comida chega fria.

## Os dois abismos

Norman descreve toda interação como a travessia de dois abismos:

```passos Aquecer um prato num micro-ondas desconhecido
objetivo: comida quente
> A pessoa pensa no resultado, e não na máquina.
---
abismo da EXECUÇÃO: "que botão eu aperto?"
> 24 botões: Pipoca, Descongelar, Potência, Relógio... Quanto mais ela precisa adivinhar, maior o abismo.
---
aperta "1" e depois "Início"
> Uma ação.
---
abismo da AVALIAÇÃO: "funcionou?"
> A luz acende, o prato gira, o tempo cai. Três respostas claras: abismo pequeno.
---
objetivo alcançado? sim -> fim    não -> tenta de novo, com uma ideia melhor da máquina
> Cada volta ensina um pouco de como a máquina funciona.
```

Bom projeto encurta os dois: mostra **o que dá para fazer** e **o que aconteceu**.

## As pistas

- **Possibilidade** (*affordance*): o que dá para fazer com a coisa. Um botão pode ser apertado.
- **Sinal** (*signifier*): o que **mostra** isso. O relevo, a sombra, a palavra.
- **Mapeamento:** a relação entre o controle e o efeito. Os quatro botões do fogão em linha, com as bocas em quadrado, confundem há décadas.
- **Resposta** (*feedback*): o que confirma a ação.
- **Restrição:** o que impede o erro. O conector que só entra de um lado.

Boa parte das telas ruins tem a possibilidade e não tem o sinal: aquele texto que era clicável, e ninguém sabia.

## Quanto tempo sem resposta?

Jakob Nielsen resumiu três limites, que valem desde os anos 1960:

```python rodar
def resposta(segundos):
    if segundos <= 0.1: return "parece instantâneo: não precisa de nada"
    if segundos <= 1:   return "a pessoa nota, mas não perde o fio: mude o botão"
    if segundos <= 10:  return "mostre que está trabalhando"
    return "mostre quanto falta e deixe fazer outra coisa"

for s in [0.05, 0.4, 3, 45]:
    print("%5.2f s -> %s" % (s, resposta(s)))
```

## Erros: deslizes e enganos

- **Deslize:** eu sabia o certo e fiz errado. Cliquei no botão vizinho. Cura: distância, desfazer.
- **Engano:** eu tinha a ideia errada. Achei que "arquivar" apagava. Cura: explicar melhor, usar palavras do mundo da pessoa.

Quando alguém diz "fui burro" diante da sua tela, anote. Quem falhou foi a tela.

?? Um elevador tem os botões "abrir porta" e "fechar porta" lado a lado, com ícones quase iguais. As pessoas fecham a porta em cima dos outros. É deslize ou engano? Como melhorar?
== Deslize: elas sabem o que querem, mas erram o alvo ou trocam os desenhos na pressa.
== Afaste os botões, faça "abrir" bem maior e de outra cor, e escreva a palavra. O erro mais grave precisa ser o mais difícil de cometer.

? Segundo a norma ISO 9241-11, a usabilidade envolve
+ eficácia, eficiência e satisfação, em um contexto específico
- beleza, cor e tipografia
- velocidade do processador, memória e tamanho da tela do aparelho
- número de telas e de botões
= Ela sempre depende de quem usa, com que objetivo e em que situação.
? O que é um sinal (signifier)?
+ A pista que mostra onde e como agir
- O erro cometido pelo usuário
- O tempo de resposta do sistema
- A opinião do cliente
= A possibilidade pode existir sem ser notada. O sinal é o que a torna visível.
? A pessoa sabia o que fazer, mas clicou no botão ao lado. Isso é
+ um deslize
- um engano de modelo mental
- falta de inteligência
- um problema de rede
= Deslizes se combatem com espaço, tamanho e a chance de desfazer.

# Como a mente funciona diante da tela
> Memória, Modelos mentais
Você projeta para uma máquina muito especial: olhos que só enxergam bem no centro, uma memória curtíssima e uma atenção que foge. Conhecer os limites dela é como conhecer a memória do Arduino: não dá para ignorar.

## Atenção é um facho de luz

Só vemos com nitidez uma área do tamanho do polegar com o braço esticado. O resto é borrão, completado pelo cérebro. Por isso, uma mensagem de erro no alto da página não é vista por quem olha o botão, lá embaixo. Ponha a resposta **perto de onde a pessoa está olhando**.

E as pessoas não leem telas: **varrem**. Passam pelos títulos, começos de linha, palavras em destaque. Escreva para isso.

## A memória de trabalho

Em 1956, George Miller falou em "sete, mais ou menos dois" itens. Pesquisas posteriores, como as de Nelson Cowan, baixaram para uns **quatro**. O truque é agrupar:

```passos Decorar um número de telefone
7 9 9 8 8 1 2 3 4 5 6
> Onze itens. Quase ninguém repete depois de uma leitura.
---
79  98812  3456
> Três blocos. O mesmo conteúdo, e cabe na memória.
---
(79) 98812-3456
> O formato mostra os blocos. É por isso que campos de cartão separam de quatro em quatro.
```

Consequência: nunca peça que a pessoa **lembre** de algo de uma tela para usar em outra. Leve a informação junto. **Reconhecer** é muito mais fácil do que **recordar**, e é por isso que menus venceram comandos para a maioria.

## Lei de Hick: escolher cansa

$ tempo = b × log₂(n + 1)

```python rodar
import math
for n in [2, 4, 8, 16, 32]:
    print("%2d opções parecidas: %.2f s" % (n, 0.15 * math.log2(n + 1) + 0.2))
```

O tempo cresce devagar, mas cresce. E vale para opções que a pessoa **conhece**. Se precisar ler uma a uma, fica muito pior: aí ele cresce em linha reta. Por isso, dê um bom padrão e esconda o avançado até ser pedido (**revelação progressiva**).

## Modelos mentais

Um **modelo mental** é a teoria que a pessoa tem sobre como a coisa funciona. Pode estar errada e mesmo assim guiar tudo. Muita gente põe o ar-condicionado em 16 graus "para gelar mais rápido". Não gela: o compressor já trabalha no máximo. O modelo dela é o de uma torneira; a máquina é um interruptor.

Você tem duas saídas: fazer a tela combinar com o modelo que ela **já tem** (a lixeira, a pasta, o carrinho) ou ensinar um novo com muito cuidado. A lei de Jakob resume: as pessoas passam a maior parte do tempo em **outros** aplicativos e esperam que o seu funcione igual.

## O olho agrupa sozinho

As leis da Gestalt, do começo do século 20, continuam valendo:

- **Proximidade:** o que está junto parece da mesma família.
- **Semelhança:** mesma cor ou forma, mesma função.
- **Continuidade:** o olho segue linhas.
- **Fechamento:** completamos o que falta.
- **Região comum:** uma caixa em volta une.

A mais útil é a primeira. A maior parte das telas bagunçadas se arruma mexendo só nos **espaços**: menos entre o rótulo e o seu campo, mais entre um grupo e o próximo.

## Hábito

Ações repetidas viram automáticas. É ótimo para a rapidez e perigoso nas confirmações: depois da vigésima janela "Tem certeza?", o dedo aperta "Sim" sem ler. Por isso, **desfazer** protege mais do que perguntar.

?? Um formulário tem 18 campos numa página só. Muita gente desiste. O que a memória e a atenção sugerem?
== Primeiro, corte: quais campos são mesmo necessários? Cada um cobra um preço.
== Depois, agrupe em três ou quatro blocos com título, ou em etapas curtas, mostrando quanto falta e guardando o que já foi preenchido.

? Por que um menu costuma ser mais fácil que uma linha de comando para iniciantes?
+ Reconhecer uma opção exige menos memória do que recordar um comando
- O menu executa os comandos mais depressa do que o terminal consegue
- O comando é sempre mais lento
- O menu tem mais opções
= Reconhecimento em vez de memorização é uma das heurísticas clássicas.
? Pela lei de Hick, aumentar o número de opções
+ aumenta o tempo da decisão
- diminui o tempo da decisão
- não tem efeito
- elimina os erros
= O crescimento é logarítmico para opções conhecidas, e pior quando é preciso ler todas.
? O que é um modelo mental?
+ A ideia que a pessoa tem de como o sistema funciona
- O desenho da tela feito no papel
- O diagrama de classes do sistema
- O teste de inteligência do usuário
= Quando a tela contraria esse modelo, aparecem os enganos.

# As dez heurísticas de Nielsen
> Heurísticas, Avaliação
Em 1994, Jakob Nielsen resumiu centenas de problemas de usabilidade em dez regras gerais. Elas são chamadas de **heurísticas** porque são guias, e não leis. Com elas na cabeça, você enxerga defeitos em qualquer tela em minutos.

## As cinco primeiras: diálogo

1. **Mostre o estado do sistema.** "Salvando…", "Salvo às 14:02". Silêncio gera cliques repetidos.
2. **Fale a língua da pessoa.** "Não achamos esse e-mail", e não "Erro 404 na entidade usuário".
3. **Dê controle e saída.** Desfazer, cancelar, voltar. Ninguém pode ficar preso.
4. **Seja consistente.** A mesma palavra para a mesma coisa. "Excluir", "Apagar" e "Remover" na mesma tela fazem a pessoa procurar uma diferença que não existe.
5. **Previna erros.** Melhor que uma boa mensagem é não deixar errar: um calendário em vez de um campo livre para data.

## As cinco últimas: apoio

6. **Reconhecer em vez de lembrar.** Mostre os últimos arquivos.
7. **Atalhos para quem já sabe.** Ctrl+Z, favoritos. O iniciante nem nota; o experiente agradece.
8. **Visual enxuto.** Cada elemento disputa atenção com os outros.
9. **Ajude a sair do erro.** O que houve, por quê e o que fazer.
10. **Ajuda à mão.** Curta, no lugar em que a dúvida nasce.

```passos Consertando uma mensagem de erro
"Erro inesperado (0x80070057)"
> Quebra as heurísticas 2 e 9. O que a pessoa faz com isso?
---
"Arquivo inválido"
> Está em português, mas não diz por que nem o que fazer. E soa como acusação.
---
"Não conseguimos abrir trovao.pdf. Aqui só entram arquivos STL."
> Agora há o motivo.
---
"Não conseguimos abrir trovao.pdf, porque aqui só entram arquivos STL. [Escolher outro arquivo]"
> E há a saída, a um clique. Também dá para prevenir: mostrar só arquivos STL na janela de escolha.
```

## Avaliação heurística

É um método, e dos mais baratos. De três a cinco avaliadores examinam a interface **separadamente**, anotam cada problema com a heurística violada e só depois juntam as listas. Por que vários? Porque cada um acha coisas diferentes:

```python rodar
import random
random.seed(8)
problemas = list(range(40))
dificuldade = [random.random() * 0.6 + 0.1 for p in problemas]
achados = set()
for avaliador in range(1, 8):
    seus = {p for p in problemas if random.random() < dificuldade[p] * 0.85}
    novos = seus - achados
    achados |= seus
    print("avaliador %d: achou %2d, novos %2d, total %2d de 40" % (avaliador, len(seus), len(novos), len(achados)))
```

Cinco pessoas acharam 29 dos 31 problemas. A sexta trouxe dois, e a sétima, nenhum novo.

Dê uma nota de **gravidade** a cada problema, pensando em três coisas: com que frequência acontece, quanto atrapalha e se a pessoa aprende a contornar.

| Nota | Significa |
|---|---|
| 0 | não é um problema |
| 1 | só estética |
| 2 | pequeno, arrume se der |
| 3 | grande, prioridade |
| 4 | catástrofe: não publique assim |

## Os limites

A avaliação heurística é feita por **especialistas**. Eles acham muita coisa que incomodaria pouca gente e deixam passar problemas que só aparecem com o usuário real, no trabalho real. Ela não substitui o teste com pessoas: prepara o terreno, para que o teste não seja gasto com o que já se sabia.

?? Um aplicativo tem um botão "Limpar" ao lado de "Enviar", num formulário longo, sem confirmação nem desfazer. Quais heurísticas são violadas?
== Prevenção de erros (o botão perigoso está grudado no principal) e controle e liberdade (não há como voltar).
== A melhor correção é **tirar** o "Limpar". Quase ninguém quer apagar um formulário inteiro.

? "Enviando… 40%" atende principalmente a qual heurística?
+ Visibilidade do estado do sistema
- Ajuda e documentação
- Atalhos para experientes
- Reconhecimento em vez de memorização
= A pessoa sabe que o sistema está trabalhando e quanto falta.
? Na avaliação heurística, os avaliadores devem
+ examinar a interface separadamente e depois juntar os achados
- examinar juntos, seguindo o mais experiente
- ser sempre usuários finais
- alterar o código durante a avaliação
= Se avaliarem juntos, um influencia o outro e a variedade se perde.
? Qual é a melhor mensagem de erro?
+ "Sua senha precisa de 8 letras ou mais. Faltam 3."
- "Erro de validação no campo 2"
- "Senha inválida!"
- "Algo deu errado"
= Ela diz o motivo e exatamente o que fazer, sem culpar ninguém.

# Alvos, movimento e a lei de Fitts
> Lei de Fitts, Usabilidade
Em 1954, o psicólogo Paul Fitts mediu pessoas batendo com uma caneta em plaquinhas. Achou uma fórmula que descreve, até hoje, o mouse, o dedo na tela e o controle do videogame. É uma das leis mais sólidas de toda a área.

## A fórmula

$ T = a + b × log₂(D ÷ W + 1)

**D** é a distância até o alvo e **W** é a largura dele. **a** e **b** dependem do aparelho e da pessoa. O logaritmo é o **índice de dificuldade**, medido em bits.

```python rodar
import math
def fitts(d, w, a=0.1, b=0.15): return a + b * math.log2(d / w + 1)

print("alvo de 44 px a 400 px: %.2f s" % fitts(400, 44))
print("o dobro da distância:   %.2f s" % fitts(800, 44))
print("metade do tamanho:      %.2f s" % fitts(400, 22))
print("dobro dos dois:         %.2f s" % fitts(800, 88))
```

Dobrar a distância custa o mesmo que cortar o tamanho pela metade. E dobrar **os dois** não muda nada. Por isso, afastar um botão só compensa se ele também crescer.

## O que isso muda no projeto

- **O principal é grande.** O secundário, menor.
- **O que se usa junto fica perto.** Campo de busca e botão de busca.
- **O perigoso fica longe** do frequente.
- **A área que aceita o clique pode ser maior que o desenho.** O rótulo ligado à caixinha dobra o alvo de graça.

## As bordas são infinitas

```passos Por que os cantos da tela são especiais?
botão no meio: passou um pouco, errou
> O ponteiro precisa frear exatamente em cima.
---
botão na borda: o ponteiro BATE e para
> Não dá para passar. Na direção da borda, o alvo tem largura infinita.
---
botão no canto: infinito em duas direções
> É por isso que Iniciar e Fechar ficam em cantos. Basta jogar o mouse.
---
botão a 5 pixels da borda
> Perde toda a vantagem por causa de uma folguinha "bonita".
```

No toque, isso não vale: o dedo não bate na borda, e as capas atrapalham.

## O dedo

A ponta do dedo cobre uns 10 milímetros e **esconde** o que toca. As recomendações: 44 pontos (Apple), 48 (Google) e, no padrão de acessibilidade WCAG 2.2, no mínimo 24 pixels, ou espaço em volta.

Segurando o celular com uma mão, o polegar alcança bem a parte de **baixo** e mal o alto. Ações frequentes embaixo; as raras e perigosas, em cima.

## Medir sem usuário: o modelo de teclas

O **KLM** estima o tempo de um especialista somando operadores: apertar uma tecla (cerca de 0,2 s), apontar (1,1 s), trocar a mão entre mouse e teclado (0,4 s) e **pensar** (1,35 s).

```python rodar
tempos = {"K": 0.2, "P": 1.1, "H": 0.4, "M": 1.35, "B": 0.1}
def klm(passos): return sum(tempos[p] for p in passos)
print("copiar pelo menu (mão ao mouse, pensar, apontar, clicar, duas vezes): %.2f s" % klm("HMPBBPBB"))
print("copiar com Ctrl+C:  %.2f s" % klm("MKK"))
economia = klm("HMPBBPBB") - klm("MKK")
print("em 200 cópias por dia: %.0f minutos" % (economia * 200 / 60))
```

Para quem repete a tarefa o dia inteiro, um atalho paga o seu custo em uma semana. Para quem a faz uma vez por mês, não muda nada. De novo: **para quem?**

## Alvos que se mexem

O pior alvo é o que muda de lugar. Um anúncio carrega, a página desce, e seu dedo já ia tocar. É o mesmo problema que o CLS mede em Desenvolvimento Web. Reserve os espaços.

?? Num aplicativo de caixa, "Cancelar venda" tem o mesmo tamanho de "Finalizar" e fica logo ao lado. O que a lei de Fitts sugere?
== Tornar **mais difícil** o que é perigoso: afastar e diminuir o "Cancelar venda", e ampliar o "Finalizar".
== E permitir desfazer por alguns segundos, porque deslizes sempre vão acontecer.

? Segundo a lei de Fitts, um alvo é atingido mais rápido quando está
+ perto e é grande
- longe e é pequeno
- perto e é pequeno
- colorido, em qualquer posição
= O tempo cresce com a distância e cai com o tamanho.
? Por que os cantos da tela são fáceis de acertar com o mouse?
+ O ponteiro para na borda, como se o alvo não tivesse fim
- Porque ficam mais perto da mão
- Porque são coloridos
- Porque o sistema acelera o mouse ali
= Não é preciso frear com precisão.
? Uma caixa de seleção pequena pode ficar mais fácil de tocar se
+ o texto ao lado também for clicável
- ela ficar mais clara
- ela for para o rodapé
- o texto for retirado
= Ligar o rótulo ao campo aumenta o alvo sem mudar o desenho.

# Conhecer as pessoas
> Pesquisa, Usabilidade
A frase mais repetida da área é "você não é o usuário". Você conhece o sistema por dentro, tem uma tela grande e não está com pressa no ponto de ônibus. O jeito de descobrir como os outros pensam é um só: ir até eles.

## Que pergunta você tem?

O método depende da pergunta:

| Pergunta | Método |
|---|---|
| Por que as pessoas fazem isso? | entrevista, observação |
| Quantas fazem isso? | questionário, dados de uso |
| Conseguem usar esta tela? | teste de usabilidade |
| Qual das duas versões rende mais? | teste A/B |

Os dois primeiros grupos são **qualitativo** (por quê) e **quantitativo** (quanto). Um sem o outro engana: os números dizem que 40% desistem na etapa 3; só a observação diz que o botão parecia desativado.

## Entrevistar

- Pergunte por **histórias**, e não por opiniões: "me conte a última vez que você montou um robô".
- Perguntas abertas. "Como foi?" em vez de "foi difícil?".
- Fique em silêncio depois da resposta. O melhor costuma vir em seguida.
- "Por quê?" e "me mostra?" são as suas melhores ferramentas.

```passos Uma pergunta que induz e o seu conserto
"Você não acha que esta tela nova ficou mais fácil?"
> A pessoa quer agradar. Dirá que sim.
---
"O que você acha desta tela?"
> Melhor, mas ainda pede opinião sobre algo que ela não usou.
---
"Você quer mandar o seu projeto para a professora. Me mostra como faria?"
> Agora ela age, e você vê onde ela trava.
---
"O que você esperava que acontecesse ao tocar ali?"
> Feita na hora em que ela hesita, revela o modelo mental.
```

## Observar

Vá aonde a coisa acontece. Na **investigação contextual**, você é o aprendiz: a pessoa trabalha, você olha e pergunta. Note os remendos: o papelzinho colado no monitor, a planilha paralela, a foto da tela. Cada remendo é um requisito que ninguém contou.

## Juntar o que aprendeu

- **Diagrama de afinidade:** cada observação em um papel; agrupe por semelhança; dê nome aos grupos.
- **Persona:** um retrato fictício **baseado em dados**. "Marta, 52, professora, usa o celular do filho, tem medo de apagar tudo." Serve para trocar "o usuário" por alguém concreto: "a Marta acharia este botão?".
- **Mapa da jornada:** as etapas, o que ela faz, pensa e sente, e onde dói.

Persona inventada numa sala, sem ter falado com ninguém, é só preconceito com foto.

## Questionários

Parecem fáceis e são os mais traiçoeiros. Uma ideia por pergunta ("é rápido **e** bonito?" não dá para responder). Escalas equilibradas. Poucas perguntas. E teste com três pessoas antes de mandar a trezentas.

```python rodar
import random
random.seed(3)
populacao = [random.random() < 0.30 for i in range(5000)]     # 30% têm dificuldade
entusiastas = [random.random() < 0.08 for i in range(5000)]   # quem responde por gosto
for nome, grupo in [("sorteio de toda a escola", populacao), ("só o grupo do clube de robótica", entusiastas)]:
    for n in [20, 200, 2000]:
        amostra = [random.choice(grupo) for i in range(n)]
        print("%-32s n = %4d: %.0f%% com dificuldade" % (nome, n, 100 * sum(amostra) / n))
```

Uma amostra enorme das pessoas **erradas** só erra com mais certeza.

## Ética

Peça autorização, explique o uso, deixe desistir a qualquer momento e guarde só o necessário. Com menores de idade, também a autorização dos responsáveis. Pesquisas acadêmicas com pessoas passam por um comitê de ética.

?? O chefe diz: "não precisamos de pesquisa, eu conheço nossos clientes". Como responder sem brigar?
== Proponha algo pequeno: cinco conversas de vinte minutos nesta semana, e ele assiste a uma.
== Se ele estiver certo, você ganha confirmação barata. Se não, um vídeo de um cliente travado convence mais que qualquer argumento.

? Para entender **por que** as pessoas abandonam uma etapa, o melhor é
+ observar e entrevistar algumas delas
- contar quantas abandonaram
- mudar a cor do botão
- perguntar aos programadores
= Os números mostram onde dói. A causa aparece na conversa e na observação.
? Uma persona deve ser construída a partir de
+ dados de pesquisa com pessoas reais
- imaginação da equipe
- fotos de banco de imagens
- gostos do diretor
= Sem dados, ela só dá um rosto aos palpites.
? Qual é a melhor pergunta para uma entrevista?
+ "Como foi a última vez que você precisou disso?"
- "Você usaria este aplicativo?"
- "Não é muito mais fácil assim?"
- "De 0 a 10, quanto você ama robôs?"
= Fatos vividos são mais confiáveis que previsões e gentilezas.

# Do rabisco ao protótipo
> Prototipação, Usabilidade
Jogar fora um desenho de cinco minutos não dói. Jogar fora três meses de código dói tanto que ninguém joga. Por isso se faz **protótipo**: para errar enquanto é barato.

## Fidelidade

```passos Quatro versões da mesma tela
rabisco no papel, 5 minutos
> Só a ideia. Faça vários! Ninguém tem pena de criticar um rabisco.
---
esqueleto (wireframe): caixas cinza, textos reais
> Estrutura e hierarquia, sem cor para distrair.
---
maquete (mockup): cores, letras, imagens
> Parece pronto, mas não funciona. A conversa passa a ser sobre aparência.
---
protótipo navegável: clica e muda de tela
> Dá para testar com pessoas. Ferramentas como Figma e Penpot fazem isso sem código.
```

A regra é usar a **menor** fidelidade que responda à sua dúvida. "As pessoas entendem a ordem das etapas?" cabe no papel. "Esta animação ajuda?" exige algo mais real. Cuidado: um protótipo bonito demais recebe comentários sobre a cor, e não sobre o fluxo.

## Diverge, converge

Primeiro, **muitas** ideias; depois, escolha. O exercício "oito malucos" é simples: dobre uma folha em oito e desenhe oito versões da tela em oito minutos. As três primeiras são óbvias. As boas costumam vir depois da quinta, quando o óbvio acabou.

O duplo diamante descreve o processo inteiro: abrir para entender o problema, fechar para defini-lo; abrir para imaginar soluções, fechar para entregar.

## Teste de papel

Desenhe cada tela em uma folha. Uma pessoa faz o papel de "computador" e troca as folhas conforme a outra toca. Parece brincadeira e acha problemas graves em meia hora.

## Hierarquia visual

O olho precisa saber por onde começar. Você controla isso com **tamanho**, **peso**, **cor**, **espaço** e **posição**. Teste do olho apertado: afaste-se, aperte os olhos até a tela borrar. O que ainda salta? Se não for o mais importante, ajuste.

Use poucos valores e repita-os. Uma escala faz tudo parecer combinado:

```python rodar
base, razao = 16, 1.25
print("letras:  ", [round(base * razao ** i) for i in range(-1, 5)])
print("espaços: ", [4 * 2 ** i for i in range(5)])
sorteados = [13, 17, 15, 22, 21, 37]
print("ao acaso:", sorteados, "<- parece desalinhado, e ninguém sabe dizer por quê")
```

## Os estados esquecidos

Quem desenha só a tela cheia de dados perfeitos deixa quatro para o programador inventar às pressas:

| Estado | Pergunta |
|---|---|
| vazio | primeiro uso: o que a pessoa faz agora? |
| carregando | o que aparece enquanto espera? |
| erro | o que houve, e qual é a saída? |
| cheio demais | 1 item, 10 mil itens, nome com 60 letras |

O estado **vazio** é o mais valioso: é a primeira impressão. "Nenhum projeto" é um beco. "Você ainda não tem projetos. Comece por um destes" é um convite.

## Sistema de design

Com o tempo, junte botões, campos, cores e espaços num só conjunto, com nome e regras de uso. É o **sistema de design**. Todos param de reinventar o botão, e uma melhoria chega a todas as telas.

?? A equipe apresentou ao cliente uma maquete colorida e perfeita logo na primeira reunião. Ele passou uma hora falando do azul. O que fazer na próxima?
== Levar esqueletos sem cor, com textos reais, e pedir que ele **faça uma tarefa**, em vez de "o que achou?".
== Dizer antes o que se quer decidir hoje: "vamos falar da ordem das etapas; as cores ficam para quinta".

? Qual a principal vantagem de um protótipo em papel?
+ É barato de fazer e de jogar fora
- Mostra as cores finais
- Substitui o teste com pessoas
- Funciona sem que haja ninguém por perto
= Quanto menos custa, mais ideias se experimentam.
? O que é um wireframe?
+ Um esqueleto da tela, sem o acabamento visual
- A versão final do sistema
- Um cabo de rede
- Um relatório de testes
= Ele discute estrutura e prioridade, sem a distração das cores.
? O estado vazio de uma lista deve
+ explicar a situação e oferecer o próximo passo
- ficar em branco
- ficar totalmente em branco, para não distrair ninguém
- esconder o menu
= É a primeira tela que a pessoa nova encontra.

# Testar com gente de verdade
> Avaliação, Pesquisa
Aqui está a atividade que mais melhora um produto por hora gasta. Você não precisa de laboratório nem de câmera especial. Precisa de cinco pessoas, algumas tarefas e a coragem de ficar **calado**.

## O roteiro

1. **Escolha tarefas reais**, e não instruções. "Você quer mostrar seu robô a um amigo", e não "clique em Compartilhar".
2. **Recrute** gente parecida com quem vai usar. Seu colega de equipe não serve.
3. **Acalme:** "estamos testando a tela, e não você. Não existe resposta errada."
4. **Peça para pensar em voz alta.**
5. **Observe e anote.** Não ajude, não explique, não defenda.
6. **Converse no fim.**

```passos O momento mais difícil do teste
a pessoa procura o botão há 20 segundos
> Você sabe onde está. Dói.
---
"É ali em cima, à direita."
> Pronto: você acabou de esconder o problema mais importante do dia.
---
melhor: (silêncio)
> Vinte segundos de silêncio valem ouro.
---
"O que você está procurando? Como imagina que ele seria?"
> Se ela travar de vez, pergunte, e não responda. Anote as PALAVRAS que ela usa: viram o nome do botão.
```

## Por que cinco bastam?

Nielsen e Landauer estimaram que cada participante revela uns 31% dos problemas. Com n pessoas:

$ encontrados = 1 − (1 − 0,31)ⁿ

```python rodar
for n in [1, 2, 3, 5, 8, 15]:
    p = 1 - (1 - 0.31) ** n
    print("%2d pessoas: %3.0f%% %s" % (n, p * 100, "#" * int(p * 30)))
```

Cinco acham uns 85%. Melhor do que testar com quinze é testar com cinco, **consertar** e testar com outras cinco. A conta vale para um grupo parecido: se professores e alunos usam diferente, são cinco de **cada**. E os 31% são uma média; em sistemas complicados, o número cai.

## O que medir

- **Taxa de sucesso:** quantos concluem sozinhos.
- **Tempo** e **erros** na tarefa.
- **SUS:** um questionário de dez frases, com nota de 0 a 100. A média histórica é 68.

```python rodar
def sus(respostas):
    """dez notas de 1 a 5; as frases ímpares são positivas, e as pares, negativas"""
    soma = 0
    for i, r in enumerate(respostas):
        soma += (r - 1) if i % 2 == 0 else (5 - r)
    return soma * 2.5

pessoas = {"Ana": [5, 1, 5, 2, 4, 1, 5, 1, 4, 2], "Beto": [3, 3, 3, 4, 3, 3, 2, 4, 2, 4], "Lia": [4, 2, 4, 1, 4, 2, 5, 2, 4, 1]}
notas = {n: sus(r) for n, r in pessoas.items()}
print(notas)
print("média: %.1f" % (sum(notas.values()) / len(notas)))
```

O 68 **não** é 68% de acerto: é apenas o meio da escala, na prática. E a média escondeu o Beto. O que houve com ele?

## Teste A/B

Metade das pessoas vê a versão A, metade, a B, sorteadas. Mede-se uma coisa só. Precisa de **muita** gente e diz qual rende mais, sem explicar por quê. É ótimo para ajustes finos e inútil para descobrir o que construir. As contas estão em Estatística.

## Depois

Liste os problemas, com quantos participantes tropeçaram e a gravidade. Conserte os três piores. Resista a consertar tudo de uma vez. E guarde os vídeos curtos: nada convence mais uma equipe do que ver três pessoas travando no mesmo lugar.

?? No teste, quatro de cinco pessoas não concluíram a tarefa, mas todas disseram que "o aplicativo é ótimo". Em que acreditar?
== No comportamento. As pessoas são gentis e costumam culpar a si mesmas.
== Investigue onde travaram. E desconfie de elogios feitos na sua frente.

? Durante o teste de usabilidade, o participante trava. O que fazer?
+ Observar e, se preciso, perguntar o que ele esperava
- Mostrar logo o botão certo
- Encerrar o teste
- Mostrar onde fica o botão, para não atrasar o fim do teste
= A dificuldade é exatamente o que você foi descobrir.
? Por que se recomendam rodadas com cerca de cinco participantes?
+ Elas mostram a maior parte dos problemas graves, e sobra verba para consertar e repetir
- Porque é o mínimo exigido por lei
- Cinco pessoas bastam para provar estatisticamente qual das duas telas é a mais rápida de usar
- Porque o sexto participante atrapalha
= Os ganhos caem depressa. Várias rodadas pequenas rendem mais que uma grande.
? Um teste A/B responde bem à pergunta
+ "Qual das duas versões converte mais?"
- "Por que as pessoas estão frustradas?"
- "Que produto deveríamos criar?"
- "O que é um botão?"
= Ele compara resultados em grande escala, mas não explica os motivos.

# Acessibilidade
> Acessibilidade, Usabilidade
A Organização Mundial da Saúde estima que uma em cada seis pessoas tenha alguma deficiência significativa. E a rampa da calçada, feita para a cadeira de rodas, ajuda o carrinho de bebê, a mala e quem torceu o pé. Projetar para as pontas melhora para todos.

## Permanente, temporária, situacional

| Sentido | Permanente | Temporária | Situacional |
|---|---|---|---|
| Tato | um braço | braço quebrado | bebê no colo |
| Visão | cegueira | catarata | sol na tela |
| Audição | surdez | otite | ônibus barulhento |
| Fala | mudez | laringite | biblioteca |

## Os quatro princípios

O padrão **WCAG** pede que o conteúdo seja:

- **Perceptível:** texto alternativo, legendas, contraste.
- **Operável:** só com o teclado, sem armadilhas, com tempo suficiente.
- **Compreensível:** linguagem clara, comportamento previsível.
- **Robusto:** funciona com leitores de tela.

Há três níveis: A, AA e AAA. O AA é a meta comum. No Brasil, a Lei Brasileira de Inclusão (13.146/2015) exige acessibilidade em sites de empresas e do governo, e a norma ABNT NBR 17225 detalha os requisitos.

## Contraste

@contraste

A conta compara o brilho das duas cores:

$ contraste = (claro + 0,05) ÷ (escuro + 0,05)

```python rodar
def brilho(cor):
    def linear(c):
        c = c / 255
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = [linear(int(cor[i:i + 2], 16)) for i in (1, 3, 5)]
    return 0.2126 * r + 0.7152 * g + 0.0722 * b

def contraste(a, b):
    x, y = sorted([brilho(a), brilho(b)])
    return (y + 0.05) / (x + 0.05)

for nome, letra, fundo in [("preto no branco", "#000000", "#ffffff"), ("cinza-claro no branco", "#aaaaaa", "#ffffff"),
                           ("cinza-médio no branco", "#767676", "#ffffff"), ("amarelo no branco", "#ffff00", "#ffffff"),
                           ("azul no branco", "#0b63ce", "#ffffff")]:
    c = contraste(letra, fundo)
    print("%-23s %5.2f  %s" % (nome, c, "passa" if c >= 4.5 else "só letra grande" if c >= 3 else "reprova"))
```

O verde pesa dez vezes mais que o azul na conta, porque o olho é muito mais sensível a ele.

## Nunca só a cor

Cerca de 8% dos homens distinguem mal o vermelho do verde. "Os campos em vermelho estão errados" não diz nada a eles. Acrescente um ícone, uma palavra, um traço.

## Teclado e leitor de tela

```passos O que um leitor de tela diz
<div onclick="salvar()">💾</div>
> "Disquete." E nem recebe foco: quem usa teclado não chega aqui.
---
<button>💾</button>
> "Disquete, botão." Melhora: dá para focar e apertar Enter.
---
<button aria-label="Salvar projeto">💾</button>
> "Salvar projeto, botão." Agora sim.
---
<button><span aria-hidden="true">💾</span> Salvar projeto</button>
> O melhor: a palavra fica visível para todos, e ninguém precisa adivinhar o ícone.
```

Prefira sempre o elemento certo do HTML. O **ARIA** é para quando não há um. A primeira regra do ARIA é: não use ARIA se puder evitar. Mal usado, piora.

## Roteiro de dez minutos

1. Largue o mouse. Percorra tudo com Tab, Enter e Esc. O foco aparece? A ordem faz sentido?
2. Aumente o zoom para 200%. Algo some?
3. Ponha a tela em preto e branco. Ainda dá para entender?
4. Ligue o leitor de tela (NVDA, VoiceOver, TalkBack) e tente uma tarefa **de olhos fechados**.
5. Rode o axe ou o Lighthouse. Eles acham talvez um terço dos problemas; o resto é com você.

## Linguagem simples

Dislexia, baixa escolaridade, pressa, língua estrangeira: frases curtas ajudam a todos. Uma ideia por frase. Palavras comuns. O mais importante primeiro. E nada de texto piscando: além de irritar, pode causar crises em quem tem epilepsia fotossensível.

?? Um colega diz: "não temos usuários cegos, então não vale a pena". O que responder?
== Como ele sabe? Se o site não funciona para eles, claro que foram embora sem avisar.
== E há o resto: contraste, teclado, letras maiores e legendas servem a muita gente, todos os dias. Fora a lei, e o fato de que corrigir depois custa muito mais.

? O contraste mínimo, no nível AA, para textos de tamanho comum é
+ 4,5 para 1
- 2 para 1
- 10 para 1, sempre
- 21 para 1
= Para letras grandes, 3 para 1 bastam. 21 é o máximo possível, preto no branco.
? Marcar os campos com erro apenas em vermelho é um problema porque
+ quem distingue mal as cores não perceberá
- vermelho é difícil de imprimir
- vermelho deixa a página lenta
- a lei proíbe o vermelho
= Some à cor um ícone e um texto que explique.
? Qual a melhor escolha para um botão?
+ O elemento button do HTML, com texto visível
- Uma div com um evento de clique
- Uma imagem sem descrição
- Um texto sublinhado
= Ele já funciona com teclado e é anunciado corretamente pelos leitores de tela.

# Escrever, convencer sem enganar
> Usabilidade, Heurísticas, Pesquisa
A maior parte de uma interface é **texto**. E a maior parte dos textos foi escrita às pressas, por quem não era o destinatário. Trocar palavras é a melhoria mais barata que existe.

## Palavras que ajudam

- **Botões dizem o que vai acontecer.** "Enviar projeto", e não "OK".
- **O começo carrega o peso.** "Apague 3 fotos para liberar espaço", e não "Para que seja possível liberar…".
- **Sem jargão.** "Entrar", e não "Autenticar credenciais".
- **Sem culpar.** "Não achamos esse código", e não "você digitou errado".

```passos A janela que todos erram
"Tem certeza que deseja cancelar a operação?  [OK] [Cancelar]"
> Cancelar... o cancelamento? Metade das pessoas trava.
---
"Tem certeza?  [Sim] [Não]"
> Obriga a reler a pergunta para saber o que é "sim".
---
"Apagar o projeto Trovão?  [Apagar] [Manter]"
> Os botões se explicam sozinhos.
---
"Projeto Trovão apagado.  [Desfazer]"
> Nem precisou de janela. Rápido para quem quis, e seguro para quem se enganou.
```

## O texto cabe a quem?

Existe até conta para isso. O índice de Flesch, adaptado ao português, usa o tamanho das frases e das palavras:

```python rodar
import re
def silabas(palavra):
    antes, n = False, 0
    for l in palavra.lower():
        v = l in "aeiouáéíóúâêôãõà"
        if v and not antes: n += 1
        antes = v
    return max(1, n)

def facilidade(texto):
    frases = max(1, sum(texto.count(p) for p in ".!?"))
    palavras = [p.strip(".,!?;:") for p in texto.split()]
    return 248.835 - 1.015 * len(palavras) / frases - 84.6 * sum(silabas(p) for p in palavras) / len(palavras)

dificil = "Informamos que a impossibilidade de processamento da solicitação decorre da inexistência de documentação comprobatória."
facil = "Falta um papel. Mande a foto do seu RG e nós seguimos com o pedido."
for t in [dificil, facil]:
    print("%4.0f  %s" % (facilidade(t), t))
```

Quanto maior, mais fácil; negativo é muito difícil. É só um termômetro (nossa contagem de sílabas é simplificada), mas aponta os trechos que precisam de cuidado.

## Padrões enganosos

O mesmo conhecimento que ajuda pode **manipular**. São os *dark patterns*:

- **Armadilha de saída:** assinar com um clique, cancelar só por telefone.
- **Confirmação que humilha:** "Não, eu prefiro pagar mais caro".
- **Custo escondido:** a taxa que só aparece no fim.
- **Urgência falsa:** "só restam 2!", todos os dias.
- **Caixa já marcada**, que autoriza o envio de dados.

Rendem hoje e custam depois: reclamações, cancelamentos, processos. O Código de Defesa do Consumidor e a LGPD já alcançam vários deles. Um teste simples: você ficaria à vontade se a pessoa **soubesse** por que a tela foi feita assim?

## Atenção não é recurso infinito

Rolagem sem fim, reprodução automática, sequências de dias que você "perde". São escolhas de projeto, e têm efeitos, sobretudo em crianças. Bons produtos respeitam o tempo: deixam acabar, deixam silenciar, deixam sair.

## Conversas e inteligência artificial

Interfaces de conversa trazem de volta um problema antigo: a caixa vazia não mostra **o que dá para fazer**. Dê exemplos clicáveis. Mostre que a resposta pode estar errada e de onde veio. Peça confirmação antes de ações que não têm volta. E deixe sempre um caminho para uma pessoa.

## Outras culturas

"Data: 03/04" é abril no Brasil e março nos Estados Unidos. Palavras em alemão estouram botões. Em árabe, a tela inteira espelha. Nomes não cabem em "nome e sobrenome". Se vai traduzir, prepare o projeto cedo.

?? Um site mostra "ACEITAR TUDO", enorme e verde, e "gerenciar preferências", em cinza minúsculo. É só bom design para a tarefa principal?
== Não. O destaque serve à empresa, e não à pessoa. Recusar deveria ser tão fácil quanto aceitar.
== Pela LGPD, o consentimento precisa ser **livre** e informado. Empurrar a escolha enfraquece isso.

? Qual é o melhor texto para um botão que apaga um arquivo?
+ "Apagar arquivo"
- "OK"
- "Sim"
- "Confirmar operação"
= A pessoa entende o que vai acontecer sem precisar reler a pergunta.
? O que são padrões enganosos (dark patterns)?
+ Telas feitas para levar a pessoa a algo que ela não queria
- Telas com fundo escuro, usadas para poupar a bateria
- Erros de programação
- Senhas fracas
= Eles usam o conhecimento sobre o comportamento contra o usuário.
? Em uma interface de conversa com IA, é importante
+ mostrar exemplos do que se pode pedir e avisar que a resposta pode errar
- esconder que é uma IA
- impedir que a pessoa saia
- executar logo o que foi pedido, sem mostrar antes o que é que vai acontecer
= A caixa vazia não dá pistas, e a confiança precisa ser calibrada.

# Formulários que não irritam @11
O formulário é onde o sistema **pede** algo. É também onde as pessoas desistem. A diferença entre um cadastro terminado e um abandonado costuma estar em detalhes de cinco minutos.

## A primeira pergunta: precisa mesmo?

Cada campo a mais custa desistências. Para cada um, pergunte: o que acontece se eu **não** tiver isso agora? O sexo, o segundo telefone e "como nos conheceu" quase sempre podem esperar ou sumir. E a LGPD concorda: peça só o necessário.

## Detalhes que valem ouro

```ligar O problema e o conserto
texto de exemplo que some ao digitar = rótulo sempre visível, acima do campo
teclado de letras para digitar o CEP = campo do tipo numérico
data em três listas = um campo só, aceitando dia, mês e ano
CPF recusado por causa dos pontos = aceitar com e sem, e limpar depois
senha recusada depois de enviar = mostrar as regras antes, e ticar ao vivo
```

O quarto é o mais fácil e o mais ignorado: **a máquina** deve se adaptar.

```python rodar
def limpar_cpf(texto):
    n = "".join(c for c in texto if "0" <= c <= "9")
    if len(n) != 11: return None, "O CPF tem 11 números. Você digitou %d." % len(n)
    if n == n[0] * 11: return None, "Confira o CPF: todos os números são iguais."
    for t in (9, 10):
        s = sum(int(n[i]) * (t + 1 - i) for i in range(t))
        if (s * 10 % 11) % 10 != int(n[t]): return None, "Confira o CPF: há algum número trocado."
    return n, "ok"
for t in ["529.982.247-25", " 52998224725 ", "529 982 247 25", "529982247", "529.982.247-52", "11111111111"]:
    print(repr(t), "->", limpar_cpf(t)[1])
```

Três jeitos de escrever, todos aceitos. E cada recusa diz **o que houve**, e não "valor inválido".

## Quando avisar do erro

- **Enquanto a pessoa digita o e-mail:** cedo demais. Ninguém gosta de bronca no meio da frase.
- **Ao sair do campo:** bom momento.
- **Só no fim:** tarde, e ela precisa caçar o erro.

Ao enviar com erros: leve o foco ao primeiro, mostre a mensagem **ao lado** do campo e **não apague** o resto. Formulário que esvazia tudo é imperdoável.

```classificar Boa ou má mensagem de erro?
Boa: "Esse e-mail já tem conta. Quer entrar?"; "A data de volta é antes da ida."; "Falta o número da casa. Se não tiver, escreva S/N."
Má: "Erro 422"; "Campo inválido"; "Você preencheu errado"
```

## Longo? Divida

Em etapas, com um assunto por tela, uma barra de progresso **honesta** e rascunho salvo. Comece pelo fácil: quem já respondeu três perguntas tende a continuar.

```ordenar texto A ordem mais confortável para uma inscrição
Nome da equipe
Cidade e escola
Quem são os integrantes
Documentos dos integrantes
Conferir tudo em uma página
Enviar e receber um número de protocolo
```

## Acessível de fábrica

Rótulo ligado ao campo (`<label for>`), erro anunciado ao leitor de tela, ordem do Tab igual à visual, e nunca **só** a cor vermelha para indicar o problema. Permita **colar** a senha: proibir atrapalha os gerenciadores de senha e deixa todos menos seguros.

?? Um site pede para digitar o e-mail duas vezes, "para confirmar". Ajuda?
== Quase todo mundo copia e cola, inclusive o erro. É trabalho a mais por pouco ganho.
== Melhor: mostrar grande o que foi digitado, sugerir a correção de "gmial.com", e mandar um link de confirmação.

? A melhor hora para avisar de um erro em um campo costuma ser
+ quando a pessoa sai dele
- na primeira letra digitada
- só depois de enviar tudo
- no dia seguinte
= Nem interrompe, nem deixa para o fim.
? Um CPF digitado com pontos e traço deve ser
+ aceito, e o sistema tira a pontuação
- recusado
- apagado
- corrigido pela pessoa
= A máquina se adapta ao jeito humano de escrever.
? Usar só o texto de exemplo dentro do campo como rótulo é ruim porque
+ ele some quando se começa a digitar
- ocupa muito espaço
- é difícil de programar
- aumenta a letra
= A pessoa esquece o que era pedido e não consegue conferir.

# Medir a experiência com números @12
"Ficou melhor?" "Ficou!" Quem respondeu foi quem fez. Observar cinco pessoas mostra **onde** estão os problemas. Para saber **se** melhorou, e quanto, é preciso medir.

## Três coisas para medir

A norma ISO 9241 define usabilidade por três palavras: eficácia, eficiência e satisfação. Uma quarta medida, a facilidade de aprender, costuma ir junto:

```ligar O aspecto e como se mede
eficácia = quantos conseguem terminar a tarefa
eficiência = quanto tempo e quantos passos levam
satisfação = como se sentiram, em um questionário
aprendizado = quanto melhoram da primeira para a terceira vez
```

Uma pode melhorar e a outra piorar. Terminou mais rápido e saiu com raiva? Conta também.

## O questionário SUS

O **System Usability Scale**, de John Brooke, tem dez frases, com notas de 1 a 5. As ímpares são elogios, e as pares, críticas. A conta que todo mundo erra:

- ímpar: nota − 1
- par: 5 − nota
- some e multiplique por 2,5

```python teste Calcule a nota do SUS
def sus(notas):
    pontos = 0
    for i, n in enumerate(notas, 1):
        pontos += n - 1 if i % 2 == 1 else 5 - n
    return pontos * 2.5
---
assert sus([5, 1, 5, 1, 5, 1, 5, 1, 5, 1]) == 100
assert sus([3] * 10) == 50
assert sus([1, 5] * 5) == 0
assert sus([4, 2, 4, 2, 5, 1, 4, 2, 4, 3]) == 77.5
```

O resultado vai de 0 a 100 e **não é porcentagem**. A média de centenas de estudos fica perto de **68**. Tirar 60 não é "passou por pouco": é abaixo do comum.

## Tempo engana na média

Uma pessoa foi atender o telefone no meio da tarefa. A média vai para o espaço. Use a **mediana**:

```python rodar
antes = [48, 52, 55, 61, 63, 70, 74, 310]
depois = [31, 33, 36, 38, 41, 44, 52, 95]
def mediana(v):
    v = sorted(v); n = len(v)
    return (v[(n - 1) // 2] + v[n // 2]) / 2
for nome, v in [("antes ", antes), ("depois", depois)]:
    print(nome, "média %.0f s, mediana %.0f s" % (sum(v) / len(v), mediana(v)))
```

E não misture quem **desistiu** com quem terminou: quem desiste rápido faria o tempo parecer ótimo.

## Vigiar o uso real

Um **funil** mostra em que etapa as pessoas somem:

```python rodar
funil = [("abriu a página", 1000), ("começou a inscrição", 620), ("dados da equipe", 560), ("documentos", 210), ("enviou", 190)]
for (n1, a), (n2, b) in zip(funil, funil[1:]):
    perda = 100 * (a - b) / a
    print("%s -> %s: perde %2.0f%% %s" % (n1, n2, perda, "#" * int(perda / 3)))
```

O número diz **onde**: nos documentos. Não diz **por quê**. Para isso, volte a observar pessoas. Os dois métodos se completam.

```classificar Número ou conversa?
Medir com muitos: a versão nova é mais rápida?; em que etapa mais desistem?; a nota subiu desde o ano passado?
Observar poucos: por que param nos documentos?; que palavra eles esperavam ler?; como eles resolvem isso hoje?
```

## Métricas que se voltam contra você

"Tempo na página" subiu 40%. Bom? Em um texto, talvez. Em um pagamento, as pessoas estão **perdidas**. Escolha a medida que cresce quando a **pessoa** ganha, e não só a empresa. E lembre a lei de Goodhart: quando a medida vira meta, ela deixa de ser boa medida.

?? A tarefa foi concluída por 9 de 10 pessoas na versão A e por 8 de 10 na B. A é melhor?
== Não dá para dizer: uma pessoa de diferença em dez é acaso puro.
== Com amostras pequenas, use o que você **viu**. Para comparar taxas, precisa de centenas.

? A nota média do SUS em muitos estudos é cerca de
+ 68
- 50
- 95
- 10
= Por isso 60 já é um resultado fraco.
? Para resumir tempos de tarefa com um valor muito fora do comum, prefere-se
+ a mediana
- a média
- o maior valor
- a soma
= Um único valor extremo puxa a média.
? Um funil mostra que 60% desistem na etapa dos documentos. Para saber o motivo,
+ deve-se observar e ouvir algumas pessoas fazendo a tarefa
- basta olhar o gráfico por mais tempo
- deve-se tirar a etapa do gráfico
- é preciso aumentar a página
= O número mostra onde; a observação, por quê.

# Telas de todo tamanho, vozes e gestos @13
A mesma pessoa usa um relógio de 4 cm, um celular no ônibus, um monitor de 27 polegadas e a voz enquanto cozinha. Encolher a tela do computador para caber no relógio não é projetar. O que muda não é o tamanho: é a **situação**.

## Contexto primeiro

```ligar A situação e o que ela exige
no ônibus, uma mão ocupada = botões grandes ao alcance do polegar
na cozinha, mãos molhadas = voz, ou passos que avançam sozinhos
no sol forte = muito contraste
em uma competição, com pressa = uma informação por tela
no trabalho, oito horas por dia = atalhos de teclado e densidade
```

A última linha é importante. Quem usa o sistema o dia inteiro **quer** muita coisa na tela. "Limpo e vazio" não é bom para todos.

## O polegar

A maioria segura o celular com uma das mãos. O polegar alcança bem a parte de **baixo**. Ações principais ficam ali; as perigosas, longe. Alvos com ao menos 44 a 48 pontos, com espaço entre eles.

```python rodar
import math
def tempo(dist_mm, larg_mm, a=0.1, b=0.12): return a + b * math.log2(dist_mm / larg_mm + 1) if hasattr(math, "log2") else a + b * math.log(dist_mm / larg_mm + 1) / math.log(2)
for nome, d, l in [("botão grande embaixo", 25, 12), ("botão grande no topo", 110, 12), ("link pequeno no topo", 110, 3)]:
    print("%s %.2f s" % (nome + " " * (22 - len(nome)), tempo(d, l)))
```

É a lei de Fitts, agora com o dedo. E o dedo ainda **tampa** o que toca.

## Gestos são invisíveis

Arrastar para o lado apaga a mensagem. Quem contou? Ninguém. Gesto não tem rótulo, e por isso deve ser sempre um **atalho** para algo que também existe em um botão. Use os que todo mundo já conhece: tocar, rolar, beliscar.

## Falar com a máquina

Na voz, não há menu para olhar. Regras que ajudam:

- diga **o que é possível**: "Você pode ouvir as notícias ou marcar um alarme";
- no máximo três opções, porque a memória de curto prazo é pequena;
- **confirme** de forma implícita: "Alarme às sete da manhã, marcado";
- quando não entender, não repita a mesma pergunta: mude-a.

```texto
Ruim:  "Não entendi. Repita."  "Não entendi. Repita."
Bom:   "Não entendi a hora. Diga, por exemplo: sete da manhã."
```

E voz não serve para tudo: ninguém dita a senha no ônibus, nem compara dez passagens de ouvido.

```classificar Que forma de interação serve melhor?
Tela: comparar cinco preços; escolher uma foto; conferir um pedido antes de pagar
Voz: ligar o cronômetro com a mão na massa; perguntar as horas no escuro; pedir uma música dirigindo
Vibração ou som curto: avisar que o robô terminou; confirmar um toque; chamar atenção sem tirar o olho da pista
```

## Realidade virtual

Se a cabeça vira e a imagem demora, o corpo reclama: **enjoo**. A meta é menos de 20 milésimos de segundo e pelo menos 72 quadros por segundo. Não mova a câmera sozinha. E não obrigue a pessoa a ficar de braço erguido: em dois minutos, cansa.

## Adaptar sem esconder

O **design responsivo** rearranja a página pelo espaço. Comece pela tela **pequena**: ela obriga a decidir o que importa. O que não pode: tirar funções no celular. Para muita gente, ele é o **único** computador.

```ordenar texto Projetar partindo do pequeno
Listar o que a pessoa veio fazer
Desenhar a tela mais estreita, com o essencial
Testar com o dedo, em um aparelho de verdade
Alargar até a tela ficar com espaço sobrando
Decidir o que ganha com o espaço novo
Conferir com letra aumentada em 200%
```

?? O placar da competição fica ótimo no notebook e ilegível no telão, a 15 metros. Por quê, se o telão é maior?
== O que conta é o tamanho no **olho**: 15 metros encolhem tudo. Uma regra prática: a letra precisa ter perto de 1/200 da distância, ou 7,5 cm.
== E, no telão, menos coisas: tempo e pontos. O resto, no celular de quem quiser.

? Um gesto como "arrastar para apagar" deve ser
+ um atalho, com um botão equivalente visível
- a única forma de fazer a ação
- diferente em cada tela
- escondido de propósito
= Gestos não têm rótulo, e nem todos os descobrem.
? Em uma conversa por voz, o ideal é oferecer
+ poucas opções por vez
- todas as opções de uma vez
- só respostas de uma letra
- textos longos
= Não há onde reler o que foi dito.
? Começar o projeto pela tela menor ajuda porque
+ obriga a decidir o que é essencial
- a tela grande é inútil
- é mais barato imprimir
- dispensa testes
= Depois se acrescenta, conforme o espaço.

# Projeto: do problema à tela testada
> Pesquisa, Prototipação, Avaliação, Heurísticas
Vamos aplicar tudo num caso: os novatos do clube de robótica abrem o programa de montagem, olham a tela por um minuto e chamam o professor. São 30 alunos, e um professor só.

## 1. Entender

Você observa seis novatos. Anota fatos, e não julgamentos:

- 5 de 6 clicaram primeiro no **centro** da tela vazia.
- 4 não notaram a lista de peças, à esquerda.
- 3 disseram "bloquinhos" ao procurar as peças.
- 2 arrastaram uma peça sem querer e não sabiam desfazer.

O problema não é "a tela é feia". É: **os novatos não descobrem como pôr a primeira peça**.

## 2. Definir o sucesso

Antes de desenhar: "9 em cada 10 novatos põem a primeira peça em até 60 segundos, sem ajuda". Hoje, 2 de 6 conseguem, e nenhum dentro desse tempo.

## 3. Imaginar

```passos Ideias, da mais óbvia à melhor
um tutorial em vídeo de 4 minutos
> Quem tem pressa pula. E não há vídeo na hora da dúvida.
---
setas e balões explicando cada botão, ao abrir
> Oito balões. No terceiro, todos clicam em "pular".
---
no centro vazio: "Arraste uma peça para cá"
> Está exatamente onde 5 de 6 clicaram.
---
no centro vazio: três peças grandes, prontas para tocar, e "Desfazer" sempre visível
> A pessoa aprende FAZENDO. A primeira ação dá certo, e o medo passa.
```

## 4. Testar no papel, com três novatos

Um deles toca na peça e espera; nada indica que ela foi para a mesa. Falta **resposta**. Acrescente uma animação curta e a peça já selecionada.

## 5. Avaliar com as heurísticas

| Problema | Heurística | Gravidade |
|---|---|---|
| "Primitivas" em vez de "Peças" | língua da pessoa | 3 |
| Desfazer escondido no menu | controle e liberdade | 3 |
| Peça some se cair fora da mesa | prevenção de erros | 4 |
| Cinza sobre cinza na lista | contraste | 3 |

## 6. Medir de novo

```python rodar
antes  = [None, 95, None, 140, None, None]            # segundos; None = não conseguiu
depois = [22, 31, 18, 75, 40, 27, 35, None, 29, 24]

def resumo(nome, t):
    ok = sorted(x for x in t if x is not None)
    meio = ok[len(ok) // 2] if len(ok) % 2 else (ok[len(ok) // 2 - 1] + ok[len(ok) // 2]) / 2
    em60 = sum(1 for x in ok if x <= 60)
    print("%-7s concluíram %d de %d | mediana %.0f s | em até 60 s: %d%%" % (nome, len(ok), len(t), meio, 100 * em60 / len(t)))

resumo("antes", antes)
resumo("depois", depois)
```

De 0% para 80% dentro do prazo. **Não** chegou aos 90% combinados. Seja honesto com a meta: olhe os dois que ficaram de fora. Um não percebeu que dava para tocar; o outro usa leitor de tela, e as peças não tinham nome. Os dois casos ensinam a próxima rodada.

(Usamos a mediana, e não a média, porque um único caso demorado puxaria a média.)

## 7. Contar

Um bom relatório cabe em uma página: o problema, o que fizemos, antes e depois, o que falta. Abra com um vídeo de 30 segundos do "antes". E guarde o que **não** funcionou, para ninguém propor de novo os oito balões.

## O seu projeto

1. Escolha uma tela que você ou um colega fez.
2. Defina **uma** tarefa e uma meta com número.
3. Observe três pessoas, calado.
4. Mude **uma** coisa.
5. Observe outras três.

Guarde o antes e o depois. Isso é um **portfólio** de UX: não telas bonitas, e sim problemas entendidos e melhoras medidas.

?? Depois da mudança, os novatos começam em 30 segundos, mas os veteranos reclamam que as três peças gigantes atrapalham. O que fazer?
== Mostrar as peças só quando o projeto está vazio **e** a pessoa é nova, ou deixar dispensar de vez.
== É a heurística 7: ajudar o iniciante sem atrasar quem já sabe.

? Qual é uma boa meta de usabilidade?
+ "9 em cada 10 novatos põem a primeira peça em até 60 segundos"
- "A tela deve ser bonita, moderna e intuitiva para todo o mundo que a usar"
- "O design deve ser moderno"
- "Os usuários devem gostar"
= Ela diz quem, o quê e quanto. Dá para saber se foi alcançada.
? Por que usar a mediana para resumir tempos de tarefa?
+ Um único tempo muito alto não a distorce
- Ela é sempre maior que a média
- Ela dispensa os participantes
- Ela só vale para números inteiros
= Tempos costumam ter alguns valores muito longos, que puxam a média.
? Qual é o melhor primeiro passo diante de "os novatos não conseguem começar"?
+ Observar novatos tentando e registrar onde travam
- Gravar um tutorial longo que explique todos os botões
- Trocar as cores
- Acrescentar mais botões
= Antes da solução, é preciso saber qual é o problema.
