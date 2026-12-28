mercado: Mesmo sem abrir empresa, saber achar um problema, testar barato e contar uma ideia com clareza vale em entrevista, em projeto de extensão e dentro das empresas, onde se chama intraempreendedorismo. Para quem quer abrir, há editais, incubadoras e bolsas voltadas a tecnologia.
referencias:
- Eric Ries. **A startup enxuta**. Construir, medir, aprender.
- Rob Fitzpatrick. **The Mom Test**. Como entrevistar sem se enganar; curto, em inglês.
- Alexander Osterwalder e Yves Pigneur. **Business Model Generation**. O livro do quadro de modelo de negócios.
- [Sebrae](https://sebrae.com.br/). Cursos gratuitos e atendimento.
- [INPI](https://www.gov.br/inpi/pt-br). Marcas, patentes e programas de computador.

# Problema antes da ideia
"Tenho uma ideia de aplicativo que vai valer milhões. Assina este sigilo antes?" Uma das causas mais citadas para o fim de startups é simples: **ninguém precisava daquilo**.

## Apaixone-se pelo problema

A ideia é um palpite sobre uma solução. O problema é real, com ou sem você. Quem se apega à ideia ignora os sinais; quem se apega ao problema muda de ideia sem sofrer.

Bons problemas são:

- **frequentes:** acontecem toda semana;
- **dolorosos:** a pessoa já tentou resolver;
- **caros:** em tempo, dinheiro ou vergonha;
- **de gente que dá para encontrar**.

```python rodar
problemas = {  # frequência, dor, gasto atual, facilidade de achar as pessoas (1 a 5)
    "esquecer onde estacionou": (2, 2, 1, 5), "peça de robô que quebra na véspera": (3, 5, 4, 4),
    "nota fiscal de quem vende pouco": (4, 4, 3, 3), "escolher um filme": (4, 1, 1, 5),
}
for p, n in sorted(problemas.items(), key=lambda x: -(x[1][0] * x[1][1] + 2 * x[1][2] + x[1][3])):
    print("%3d  %s" % (n[0] * n[1] + 2 * n[2] + n[3], p))
```

O peso dobrado no "gasto atual" é de propósito. Se a pessoa já paga, mesmo que por uma gambiarra, o problema dói de verdade.

## Onde achar

Olhe para as gambiarras: a planilha com cores, o grupo de mensagens que virou sistema, a senha no papel. Cada uma é alguém resolvendo sozinho o que não existe pronto. E olhe para o que **você** conhece por dentro: um setor, uma escola, um esporte.

## Empreender não é só abrir empresa

```ligar Tipos de empreendedor
de oportunidade = viu uma chance e escolheu
por necessidade = precisava de renda
intraempreendedor = cria algo novo dentro da empresa
social = mede o sucesso pelo impacto
serial = já está na terceira empresa
```

## Inovação

Inovar é pôr algo novo **em uso**. Invenção parada na gaveta não é inovação.

- **Incremental:** um pouco melhor. A maioria.
- **Radical:** muda a forma de fazer.
- **Disruptiva** (termo de Clayton Christensen): começa pior e mais barata, para quem não era atendido, e sobe. As câmeras digitais dos primeiros celulares eram ruins. E acabaram com a câmera compacta.

Novidade também pode estar no processo, no preço ou no atendimento, e não só no produto.

```classificar Que tipo de inovação?
Incremental: bateria que dura 10% mais; tela de cadastro com dois campos a menos
Radical: o primeiro GPS em um celular; a vacina de RNA mensageiro
Disruptiva: curso em vídeo simples para quem nunca pagaria faculdade; banco sem agência para quem não tinha conta
```

?? Um amigo diz: "todo mundo precisa disso". O que responder?
== "Quem **mais** precisa, a ponto de usar uma versão feia amanhã?" Se é para todo mundo, não dá para achar ninguém.
== Comece por um grupo pequeno em que o problema dói muito.

? Um bom sinal de que o problema é real é que as pessoas
+ já gastam tempo ou dinheiro com uma solução improvisada
- acham a ideia bonita
- dizem que usariam um dia
- nunca pensaram nele
= Comportamento vale mais que opinião.
? Inovação é
+ algo novo posto em uso, gerando valor
- qualquer ideia diferente
- uma patente guardada
- tecnologia cara
= Ideia sem uso é, no máximo, invenção.
? Uma solução mais simples e barata que começa atendendo quem não era atendido e depois domina o mercado é
+ disruptiva
- incremental
- radical
- social
= É o sentido original de Clayton Christensen.

# Conversar com clientes
Sua mãe vai dizer que a ideia é linda. Seus amigos também. Todos mentem por carinho. Rob Fitzpatrick chamou de **teste da mãe** o jeito de perguntar em que nem a sua mãe consegue mentir.

## Três regras

1. Fale da **vida da pessoa**, e não da sua ideia.
2. Pergunte sobre o **passado** concreto, e não sobre o futuro.
3. **Escute** mais do que fala.

| Em vez de | Pergunte |
|---|---|
| Você usaria um app de caronas? | Como você veio hoje? E ontem? |
| Quanto pagaria? | Quanto isso já te custou? |
| É um problema para você? | Me conta da última vez que aconteceu. |
| Gostou da ideia? | O que você já tentou para resolver? |

```classificar Boa pergunta ou armadilha?
Boa: quando foi a última vez que faltou uma peça?; o que você fez?; quem mais passa por isso, e posso falar com a pessoa?
Armadilha: você acha uma boa ideia?; você compraria se fosse barato?; não seria ótimo ter isso no celular?
```

## Ouvir de verdade

Elogio não é dado: "que legal!" quer dizer "quero que você fique feliz". Também desconfie de "eu **sempre**", "eu **nunca**", "eu **usaria**". Peça o último caso.

Sinais que valem: a pessoa se inclina, mostra a planilha dela, xinga o problema, pergunta quando fica pronto, indica outras três.

O melhor sinal é um **compromisso**: tempo (aceita testar por uma semana), reputação (apresenta ao chefe) ou dinheiro (paga adiantado).

## Quantas conversas?

```python rodar
import random
random.seed(9)
problemas = {"falta de peça": 0.6, "prazo da entrega": 0.35, "preço": 0.3, "não saber qual comprar": 0.2, "devolução": 0.08}
ouvidos = set()
for n in range(1, 21):
    novos = [p for p, chance in problemas.items() if random.random() < chance and p not in ouvidos]
    ouvidos |= set(novos)
    if novos: print("conversa %2d: ouvi pela primeira vez: %s" % (n, ", ".join(novos)))
print("ouvi", len(ouvidos), "de", len(problemas), "em 20 conversas")
```

Quase tudo aparece nas primeiras. Quando três conversas seguidas não trazem nada novo **daquele grupo**, pare e decida.

```ordenar texto Uma entrevista de vinte minutos
Explicar que está estudando o assunto, sem contar a ideia
Pedir que conte como faz hoje
Pedir a última vez que deu problema
Perguntar o que já tentou e quanto custou
Ficar em silêncio e deixar completar
Pedir indicação de mais uma pessoa
Anotar logo depois, com as palavras dela
```

## Anotar

Guarde **frases**, e não conclusões. "Comprei de um rapaz de Itabaiana às 11 da noite" vale mais que "tem dificuldade em comprar". Depois, em grupo, junte as parecidas.

?? Em dez conversas, sete pessoas elogiaram a ideia e nenhuma aceitou testar. O que isso diz?
== As ações disseram "não" com educação.
== Volte a perguntar pela última vez que o problema aconteceu. Talvez ele seja raro, ou a sua solução resolva a parte que não dói.

? Qual pergunta traz a informação mais confiável?
+ Como você resolveu isso da última vez?
- Você compraria este produto?
- Você acha a ideia boa?
- Quanto você pagaria no futuro?
= Fala de um fato passado, e não de uma opinião.
? O sinal mais forte de interesse é
+ a pessoa pagar ou se comprometer com um teste
- a pessoa dizer que adorou
- uma curtida
- a pessoa prometer pensar
= Compromisso custa algo, e elogio não.
? Quando parar de entrevistar um grupo?
+ Quando as conversas deixam de trazer novidade
- Depois de exatamente cem pessoas
- Assim que alguém elogiar
- Só depois do lançamento
= É a ideia de saturação.

# Proposta de valor e modelo de negócio
"É tipo um Uber, mas para livros, com inteligência artificial." Ninguém entendeu. Se em uma frase não dá para dizer **para quem** e **por quê**, falta pensar, e não divulgar.

## Uma frase

> Para **[quem]** que **[dificuldade]**, o **[nome]** é **[o quê]** que **[ganho principal]**. Diferente de **[o que usam hoje]**, ele **[diferença]**.

Para **equipes de robótica escolar** que **perdem treino por falta de peça**, o **Peça Já** é um **serviço de aluguel** que **entrega no mesmo dia**. Diferente de **comprar pela internet**, ele **não prende dinheiro em peça usada uma vez**.

## O quadro

O **Business Model Canvas** põe o negócio inteiro em uma página, com nove blocos:

```ligar Os blocos do quadro e a pergunta de cada um
segmentos de clientes = para quem?
proposta de valor = que problema resolvemos?
canais = como chegamos até eles?
relacionamento = como conquistamos e mantemos?
fontes de receita = quem paga, por quê e como?
recursos principais = o que precisamos ter?
atividades principais = o que precisamos fazer bem?
parcerias = com quem contamos?
estrutura de custos = onde vai o dinheiro?
```

Preencha com papel adesivo, porque tudo ali é **hipótese**. O **Lean Canvas** é uma variação para quem está começando: troca alguns blocos por problema, solução, métricas e vantagem difícil de copiar.

## Quem usa e quem paga

Nem sempre é a mesma pessoa. A criança usa, a mãe paga, a escola indica. São três propostas de valor diferentes. Plataformas têm dois lados: sem motorista, não há passageiro, e sem passageiro, não há motorista.

```python rodar
# O problema do ovo e da galinha em uma plataforma de dois lados
def simular(motoristas, passageiros, ajuda=0, semanas=8):
    h = []
    for s in range(semanas):
        atende = min(1, motoristas * 4 / max(1, passageiros))      # chance de achar carona
        ocupa = min(1, passageiros / max(1, motoristas * 4))       # chance de encher o carro
        passageiros *= 0.7 + 0.6 * atende
        motoristas = motoristas * (0.7 + 0.6 * ocupa) + (ajuda if s < 3 else 0)
        h.append("%d/%d" % (motoristas, passageiros))
    return h
print("motoristas/passageiros por semana")
print("equilibrado:        ", simular(20, 80))
print("só passageiros:     ", simular(2, 80))
print("com reforço inicial:", simular(2, 80, ajuda=6))
```

A saída clássica: comece **pequeno e denso**. Um bairro, um turno, um curso. E garanta um dos lados à mão no começo.

## Concorrência

"Não temos concorrentes" assusta quem ouve: ou não procurou, ou não há mercado. O maior concorrente quase sempre é **não fazer nada**, seguido da planilha.

```classificar Vantagem difícil ou fácil de copiar?
Difícil: contrato de exclusividade com as escolas; uma comunidade que cria conteúdo; dados de cinco anos que ninguém mais tem
Fácil: uma cor bonita; ser o mais barato; uma função nova no aplicativo
```

?? O quadro ficou lindo e completo na primeira tarde. O que fazer com ele agora?
== Marcar as duas ou três caixas que, se estiverem **erradas**, derrubam tudo. Em geral, "o cliente se importa" e "ele paga".
== O próximo passo é testar essas, e não detalhar as outras.

? Uma boa proposta de valor deixa claro
+ para quem é, que problema resolve e por que é diferente
- a lista de todas as funções
- a tecnologia usada
- o nome dos sócios
= O cliente precisa se reconhecer nela.
? No quadro de modelo de negócios, tudo o que se escreve no início deve ser tratado como
+ hipótese a ser testada
- decisão final
- contrato
- um segredo industrial
= Ele muda conforme se aprende com clientes.
? Em uma plataforma de dois lados, uma boa forma de começar é
+ focar um grupo pequeno e garantir um dos lados
- lançar no país inteiro
- esperar os dois lados aparecerem sozinhos
- cobrar caro dos primeiros
= Densidade vale mais que tamanho no início.

# Testar barato: MVP e experimentos
O Dropbox começou com um **vídeo** de três minutos mostrando algo que ainda não estava pronto para todos. A lista de espera foi de 5 mil para 75 mil pessoas em uma noite. O teste veio antes do produto.

## O que é (e o que não é)

O **MVP** (produto mínimo viável) é a menor coisa que permite **aprender** se uma hipótese é verdadeira. Não é a primeira versão ruim. Às vezes nem é um programa.

O ciclo de Eric Ries: **construir, medir, aprender**. O segredo é planejar ao contrário: o que quero aprender? Que medida mostraria? Qual o mínimo a construir?

## Formas de MVP

```ligar Junte o tipo de teste ao que se faz
página de espera = descreve o produto e conta quem deixa o contato
concierge = faz tudo à mão, com o cliente sabendo
mágico de Oz = parece automático, mas há gente por trás
vídeo = mostra como seria
pré-venda = cobra antes de produzir
protótipo navegável = telas que parecem prontas
```

O **concierge** é o mais subestimado. Quer um aplicativo que monta cardápio? Monte o cardápio de cinco pessoas, por mensagem, durante um mês. Você aprende o que nenhum formulário diria.

```classificar O que cada teste responde melhor?
As pessoas querem?: página de espera com botão de comprar; pré-venda para 20 pessoas
Resolve o problema?: concierge com cinco famílias; protótipo usado em um treino de verdade
Dá para fazer?: medir se o sensor lê a 2 metros; conferir se o modelo roda no celular
```

## Combinar antes

Escreva a hipótese com número e prazo:

> Acreditamos que **capitães de equipe** vão **pagar R$ 15** para alugar um motor por uma semana. Saberemos que estamos certos se **8 de 20** pagarem até o dia 30.

Sem o número **antes**, qualquer resultado vira "foi bom, considerando...".

## O acaso no teste

```python rodar
import random
random.seed(6)
def sorte(chance, pessoas, minimo):
    # quantas vezes, em 4000 testes, o resultado passaria do mínimo só por acaso?
    return sum(sum(random.random() < chance for _ in range(pessoas)) >= minimo for _ in range(4000)) / 4000
print("Se só 20% das pessoas realmente comprassem:")
for pessoas, minimo in [(5, 2), (20, 8), (50, 20)]:
    print("  %2d de %2d (40%%): aconteceria por sorte em %4.1f%% dos testes" % (minimo, pessoas, 100 * sorte(0.2, pessoas, minimo)))
```

Dois em cinco não prova quase nada. Oito em vinte já convence.

## Pivotar ou insistir

**Pivotar** é mudar a estratégia mantendo o que se aprendeu: outro público, outro problema, outra forma de cobrar. O YouTube começou como site de encontros em vídeo. Marque a data da conversa "continuar, mudar ou parar" **antes** de começar. Cansados, todos escolhem insistir.

?? O grupo quer passar seis meses construindo a plataforma "completa" para então lançar. O que propor?
== "Qual é a frase que, se for falsa, joga fora os seis meses?" Teste essa nas próximas duas semanas.
== Quase sempre dá para fazer à mão com dez pessoas.

? O objetivo principal de um MVP é
+ aprender se uma hipótese é verdadeira com o menor esforço
- lançar o produto completo
- impressionar investidores
- gastar todo o orçamento
= Se não ensina nada, não é MVP, é só uma versão pequena.
? No teste do tipo concierge,
+ o serviço é feito à mão para poucos clientes
- um robô atende todos
- ninguém sabe o que está sendo vendido
- o produto é vendido em hotéis
= Aprende-se muito com pouca tecnologia.
? Por que definir o número de sucesso antes do teste?
+ Para não justificar qualquer resultado depois
- Para o teste acabar mais cedo
- Porque a lei exige
- Para agradar o cliente
= Depois de ver o resultado, a tendência é achar que foi bom.

# Contar a ideia: o pitch
Você tem três minutos, uma banca cansada e onze equipes na fila. Eles não vão lembrar das suas doze funções. Vão lembrar de **uma** história.

## A estrutura

```ordenar texto Um pitch de três minutos
Uma cena real do problema, com uma pessoa
O tamanho: quantas pessoas passam por isso
A solução, mostrada em vez de descrita
A prova: o que já testamos e o que aconteceu
Como ganha dinheiro
Por que esta equipe
O pedido: o que vocês querem de quem ouve
```

A última linha é a mais esquecida. "Obrigado" não é um pedido. "Precisamos de três escolas para o piloto de março" é.

## Abrir com gente

> Fraco: "O mercado de educação tecnológica movimenta bilhões."

> Forte: "Sexta à noite, véspera da etapa estadual. O motor da equipe da Júlia queimou. A loja mais próxima abre na segunda."

## Mercado sem mágica

- **TAM:** todo mundo que poderia, no mundo.
- **SAM:** quem você consegue atender.
- **SOM:** quem vai conquistar nos primeiros anos.

"Se pegarmos só 1% de um mercado de bilhões" faz a banca revirar os olhos. Conte **de baixo para cima**:

```python rodar
escolas = 120                 # com robótica na região
equipes_por_escola = 2
alugueis_por_ano = 6
preco = 25
total = escolas * equipes_por_escola * alugueis_por_ano * preco
print("região inteira: R$ %d por ano" % total)
for fatia in [0.1, 0.25, 0.5]:
    print("  com %2.0f%%: R$ %d por ano, R$ %d por mês" % (fatia * 100, total * fatia, total * fatia / 12))
print("conclusão: aluguel de peça, sozinho, não sustenta uma empresa aqui")
```

Uma conta honesta às vezes diz **não**. Melhor ouvir dela, em dez linhas, que da vida, em dois anos. Talvez o caminho seja vender a escolas um pacote anual, ou começar maior que a região.

## Os slides

Um por ideia, poucas palavras, letra grande. Se a banca lê, não ouve. Gráfico com um só destaque. E uma demonstração **gravada**, porque a internet do auditório falha.

```classificar Ajuda ou atrapalha o pitch?
Ajuda: um número que você mediu; a foto do cliente usando; admitir o que ainda não sabe
Atrapalha: "não temos concorrentes"; ler o slide em voz alta; uma lista com 14 funções
```

## As perguntas

Elas valem mais que a apresentação. Prepare as cinco mais prováveis: quem paga? E se o grande copiar? Quanto custa conquistar um cliente? Por que ninguém fez? O que vocês já erraram?

Não sabe? "Ainda não medimos. Vamos descobrir assim: ...". Ninguém perde ponto por isso.

?? A banca pergunta: "e se uma empresa grande fizer igual na semana que vem?" Qual resposta convence?
== A que mostra algo que ela **não** faria ou demoraria a ter: relação com as escolas, foco em um público pequeno demais para ela, dados próprios.
== "Nossa tecnologia é única" raramente resiste à segunda pergunta.

? Como começar um pitch com força?
+ Com uma cena concreta de alguém vivendo o problema
- Com a história da faculdade dos sócios
- Com a lista de tecnologias
- Com o preço do produto
= Quem ouve precisa sentir o problema antes de ouvir a solução.
? Estimar o mercado "de baixo para cima" é
+ contar clientes possíveis e quanto cada um pagaria
- pegar 1% de um número enorme
- copiar o valor de um concorrente
- somar o dinheiro dos sócios
= Cada número pode ser conferido e discutido.
? O que não pode faltar no final de um pitch?
+ Um pedido claro a quem está ouvindo
- Um slide em que se lê apenas "obrigado"
- A lista de funções
- O código-fonte
= Sem pedido, a boa impressão não vira nada.

# Equipe, sócios e combinados
Dois amigos abriram uma empresa meio a meio, com um aperto de mão. Um saiu no quarto mês, para um emprego. Três anos depois, a empresa valia muito, e metade ainda era dele. Conflito entre sócios mata mais empresas que concorrente.

## Com quem

Procure quem **completa**, e não quem repete. Três programadores e ninguém que goste de vender é um time de futebol com três goleiros. O trio clássico: alguém que constrói, alguém que vende, alguém que cuida de como a coisa é usada.

Antes de serem sócios, façam algo pequeno juntos, com prazo. Duas semanas de trabalho mostram mais que dois anos de amizade.

## As conversas difíceis

```ordenar texto Conversas para ter antes de abrir, das mais fáceis às mais delicadas
O que cada um vai fazer
Quantas horas por semana cada um pode dar
Quanto dinheiro cada um põe
Como decidimos quando discordarmos
O que acontece se alguém quiser sair
E se for preciso pedir para alguém sair?
```

Se vocês não conseguem ter a última conversa **agora**, com a empresa valendo zero, não conseguirão quando valer milhões.

## Conquistar a parte aos poucos

O **vesting** resolve a história do começo. Cada sócio ganha a sua parte com o tempo. Um modelo comum: quatro anos, com um ano de carência (*cliff*).

```python rodar
def parte(meses, total=50.0, prazo=48, carencia=12):
    return 0 if meses < carencia else total * min(meses, prazo) / prazo
for m in [4, 11, 12, 24, 36, 48]:
    print("saiu no mês %2d: fica com %4.1f%% %s" % (m, parte(m), "#" * int(parte(m))))
```

Quem sai no quarto mês leva zero. Quem fica dois anos leva metade da sua parte. Justo para quem sai e para quem fica.

## Dividir igual?

Dividir em partes iguais evita a conversa, e não o problema. Pensem em quem larga o emprego, quem põe dinheiro, quem trouxe o quê, e principalmente no trabalho **que vem pela frente**, que é quase todo.

## O papel

O **acordo de sócios** registra tudo isso: papéis, vesting, saída, desempate, sigilo, e de quem é o **código**. Se um colega programou sem contrato, a empresa pode não ser dona do próprio sistema. Procure um advogado; muitas universidades têm núcleo de prática jurídica.

```classificar Precisa estar escrito?
Escrever: de quem é o código; o que acontece se alguém sair; quem decide em caso de empate; quanto cada um investiu
Não precisa: quem compra o café; a cor da sala; o horário do almoço
```

## Cultura

Cultura é o que as pessoas fazem quando ninguém está olhando. Ela nasce dos cinco primeiros: se o fundador responde mensagem às duas da manhã, essa é a regra, seja o que for que esteja na parede.

?? Um colega quer ser sócio "com a ideia", e você faria tudo. Ele pede 50%. O que pensar?
== A ideia é o ponto de partida e vai mudar. O trabalho dos próximos quatro anos é que vale.
== Convide-o para assumir uma parte real do trabalho, com vesting. Se só há a ideia, não há sociedade.

? No vesting de quatro anos com um ano de carência, quem sai no oitavo mês
+ não leva participação
- leva 8/48 da sua parte
- leva a parte inteira
- precisa pagar uma multa
= Antes da carência, nada foi conquistado.
? Uma equipe com três programadores deveria procurar, em geral,
+ alguém com habilidades que faltam, como vendas
- mais um programador
- um sócio que só dê a ideia
- ninguém, porque um bom produto se vende sozinho
= Sócios que se completam cobrem mais partes do negócio.
? O acordo de sócios serve para
+ combinar por escrito regras como saída, papéis e propriedade do código
- dividir o lucro do primeiro mês
- registrar a marca
- substituir a amizade
= Feito cedo, protege a empresa e a relação.

# Abrir, registrar e proteger
Você já tem dez clientes pagando por Pix na sua conta pessoal. Está na hora de existir oficialmente. Dá menos medo do que parece.

## Que tipo de empresa

- **MEI:** uma pessoa, faturamento anual limitado, imposto fixo mensal. Só para as ocupações da lista oficial, e a maioria das ligadas a **desenvolvimento de software não está nela**.
- **SLU** (sociedade limitada unipessoal): um dono, com patrimônio separado, sem capital mínimo.
- **LTDA:** dois ou mais sócios. A mais comum.
- **S.A.:** dividida em ações. Para quem recebe investimento maior.
- **Inova Simples:** um regime simplificado para testar negócios inovadores.

A palavra **limitada** importa: em regra, a dívida da empresa não alcança a sua casa. Em regra, porque misturar as contas pode derrubar essa proteção.

```ordenar texto O caminho até a primeira nota
Escolher o tipo de empresa e a atividade (CNAE) com um contador
Consultar se o nome e o endereço podem ser usados
Assinar o contrato social
Registrar na Junta Comercial e receber o CNPJ
Fazer a inscrição municipal e os alvarás
Emitir a primeira nota fiscal
```

## Propriedade intelectual

```ligar Que proteção vale para cada coisa?
o nome e o símbolo = marca, registrada no INPI
o código do programa = direito autoral, com registro opcional no INPI
uma invenção técnica = patente
a forma de um produto = desenho industrial
a receita secreta = segredo de negócio, protegido por sigilo e contrato
```

O programa de computador é protegido por **direito autoral** (lei 9.609) desde que nasce, por 50 anos. O registro ajuda a provar a data e a autoria. A **ideia** em si não se protege: só a sua expressão.

Antes de pintar a fachada, pesquise a marca no site do INPI. Domínio livre na internet não quer dizer marca livre.

## Código aberto dentro do seu produto

Toda biblioteca tem licença. **MIT**, **BSD** e **Apache** deixam usar em produto fechado, mantendo o aviso de autoria. **GPL** pede que, ao **distribuir** o programa, você distribua também o seu código. **AGPL** estende isso a quem usa pela rede. Descubra antes, e não na véspera da venda da empresa.

```python rodar
pacotes = {"botoes-bonitos": "MIT", "leitor-pdf": "AGPL-3.0", "graficos": "Apache-2.0", "compactador": "GPL-3.0", "sem-dono": "nenhuma"}
regra = {"MIT": "pode, mantendo o aviso", "Apache-2.0": "pode, mantendo o aviso", "GPL-3.0": "cuidado ao distribuir", "AGPL-3.0": "cuidado até em site", "nenhuma": "não pode: sem licença, todos os direitos são do autor"}
for p, l in pacotes.items():
    print("%-15s %-11s %s" % (p, l, regra[l]))
```

A última linha surpreende: código **sem licença** no GitHub não é livre.

## Contratos e dados

Com o cliente: o que será feito, prazo, preço, o que não está incluído, de quem é o código, sigilo. Com os usuários: termos de uso e política de privacidade que digam a verdade, conforme a LGPD. Copiar a política de outro site é prometer o que você não faz.

?? Um freelancer fez a logo por R$ 100, sem contrato. A empresa cresceu, e ele reclama direitos. O que faltou?
== Um documento de **cessão de direitos**: pagar pelo trabalho não transfere, sozinho, todos os direitos sobre ele.
== Duas linhas por escrito, na época, resolveriam.

? No Brasil, um programa de computador é protegido principalmente por
+ direito autoral
- patente
- marca
- desenho industrial
= A proteção nasce com a criação, e o registro é opcional.
? Uma biblioteca com licença MIT pode ser usada em um produto fechado?
+ Sim, mantendo o aviso de autoria e a licença
- Não, de forma alguma
- Sim, e pode apagar o nome do autor
- Só com pagamento mensal
= É uma licença permissiva.
? Um código publicado no GitHub sem nenhuma licença
+ não pode ser usado livremente, porque os direitos são do autor
- é de domínio público
- segue a licença MIT
- pertence ao GitHub
= Publicar não é o mesmo que autorizar o uso.

# Dinheiro para começar
"Precisamos de um investidor." Talvez precisem de um **cliente**. O dinheiro mais barato que existe é o de quem compra.

## As fontes

```ligar Junte a fonte ao que ela pede em troca
clientes = um produto que resolve
recursos próprios (bootstrapping) = paciência, e crescer mais devagar
subvenção e editais = projeto escrito e prestação de contas
investidor-anjo = uma parte da empresa
venture capital = uma parte maior e crescimento rápido
empréstimo = devolução com juros, dê certo ou não
financiamento coletivo = entregar o que foi prometido a centenas de pessoas
```

No Brasil, procure editais da **Finep**, das fundações estaduais (em Sergipe, a **Fapitec**), do **CNPq**, programas do **Sebrae** e a incubadora da sua universidade ou parque tecnológico. Subvenção não pede parte da empresa: é dinheiro para inovar, com relatório.

## Diluição

```python rodar
def rodada(nome, antes, entra, donos):
    depois = antes + entra
    fatia = entra / depois
    donos = {d: p * (1 - fatia) for d, p in donos.items()}
    donos[nome] = fatia
    print("%s põe R$ %d mil: a empresa passa a valer R$ %d mil" % (nome, entra, depois))
    for d, p in donos.items(): print("   %-10s %5.1f%% = R$ %6.0f mil" % (d, p * 100, p * depois))
    return donos
d = rodada("anjo", 900, 100, {"Ana": 0.5, "Caio": 0.5})
d = rodada("fundo", 4000, 1000, d)
```

Ana foi de 50% para 36%, e a fatia dela foi de R$ 450 mil para R$ 1,8 milhão. Diluir não é ruim, se o bolo cresce. Diluir muito e cedo é que tira a vontade de quem faz.

- **Pre-money:** valor antes do dinheiro. **Post-money:** depois.

## Nem todo negócio é startup

**Startup**, no sentido mais usado, busca um modelo **repetível e escalável** em um cenário de muita incerteza. Uma agência de sites que cresce contratando pessoas é uma empresa ótima, e não é uma startup. Só **escalável** interessa a fundos: eles precisam que um acerto pague dez erros.

```classificar Que fonte combina mais?
Clientes e recursos próprios: agência de sites; consultoria; loja de peças
Edital ou subvenção: sensor novo que ainda precisa de dois anos de pesquisa; tecnologia para pessoas com deficiência
Investidor: plataforma que pode atender o país inteiro com a mesma equipe; aplicativo que cresce 20% ao mês e precisa acelerar
```

## Fôlego

$ meses de vida = dinheiro em caixa ÷ gasto líquido por mês

Com R$ 60 mil e um gasto de R$ 10 mil por mês, são 6 meses. Captar costuma levar de 4 a 6. Ou seja: comece **ontem**.

?? Um investidor oferece R$ 50 mil por 40% da empresa, no primeiro mês. O que pensar?
== Ele avaliou a empresa em R$ 125 mil. Nas próximas rodadas, vocês ficariam com tão pouco que ninguém mais investiria.
== Procure alternativas (edital, clientes) ou outra forma, como um valor menor por uma fatia menor.

? Uma subvenção de edital de inovação
+ não exige participação na empresa, mas pede prestação de contas
- precisa ser devolvida com juros
- dá ao governo parte das ações
- é paga só depois do lucro
= É dinheiro público para inovar, com regras.
? A empresa vale R$ 800 mil antes e recebe R$ 200 mil. O investidor fica com
+ 20%
- 25%
- 80%
- 10%
= 200 ÷ (800 + 200).
? Com R$ 90 mil em caixa e gasto líquido de R$ 15 mil por mês, restam
+ 6 meses
- 9 meses
- 15 meses
- 75 meses
= 90 ÷ 15.

# Crescer sem quebrar
O aplicativo foi citado em um canal grande. Dez mil pessoas em uma tarde. Na semana seguinte, sobraram duzentas. O que faltou não foi divulgação.

## Encaixe primeiro

O **encaixe entre produto e mercado** (*product-market fit*) é quando as pessoas voltam sozinhas e contam aos outros. Antes dele, divulgar é encher um balde furado. Um teste conhecido, de Sean Ellis: "como você se sentiria se não pudesse mais usar?". Se ao menos 40% dizem **"muito chateado"**, há algo ali.

## Coortes: a verdade por turma

```python rodar
turmas = {"jan": [100, 38, 25, 20, 19, 19], "fev": [140, 60, 45, 41, 40], "mar": [120, 66, 54, 51]}
print("turma  entrou  " + "  ".join("mês%d" % i for i in range(1, 6)))
for t, v in turmas.items():
    print("%-6s %5d   " % (t, v[0]) + "  ".join("%3.0f%%" % (100 * x / v[0]) for x in v[1:]))
```

Leia de cima para baixo: cada turma segura mais gente que a anterior. O produto está **melhorando**. E leia para o lado: a curva **para de cair** em 19%, 29%, 42%. Curva que chega a um chão indica que alguém realmente precisa daquilo.

O total de cadastros esconderia as duas notícias.

## O funil pirata

Dave McClure resumiu em **AARRR**:

```ordenar texto As cinco etapas do funil
Aquisição: como nos acham
Ativação: a primeira vez que dá certo
Retenção: voltam
Receita: pagam
Recomendação: trazem outros
```

A **ativação** é a mais ignorada. Descubra o "momento em que caiu a ficha": o primeiro robô que andou, a primeira nota que subiu. Faça a pessoa chegar lá em cinco minutos.

## Canais

Conteúdo, busca, indicação, parcerias, anúncios, eventos. Teste vários com pouco, e concentre-se no **um** que funcionar. Anúncio só quando o cliente render mais do que custa.

## Testes A/B

Mostre duas versões, sorteando quem vê qual, e compare. Decida **antes** o tamanho da amostra: olhar todo dia e parar quando "ganhou" faz quase qualquer coisa ganhar.

```classificar Cresce de forma saudável?
Saudável: metade dos novos veio por indicação; a turma de março ficou mais que a de janeiro; o suporte por cliente está caindo
Alerta: dobramos o anúncio para manter o mesmo número; muitos cadastros e pouca volta; cada cliente novo dá prejuízo
```

## Crescer por dentro

Com 5 pessoas, tudo se resolve falando. Com 15, alguém fica sem saber. Com 50, é preciso processo. Cada etapa quebra o que funcionava na anterior. Isso é normal, e avisar a equipe ajuda.

?? Os anúncios trazem mil cadastros por semana a R$ 2 cada. Só 3% usam uma segunda vez. O chefe quer dobrar a verba. O que mostrar?
== Que cada pessoa que **fica** custa cerca de R$ 67, e quanto ela rende.
== Dobrar a retenção de 3% para 6% traz o mesmo resultado que dobrar a verba, sem gastar por mês.

? Um sinal de encaixe entre produto e mercado é
+ as pessoas voltarem sozinhas e indicarem a outras
- muitos downloads no dia do lançamento
- uma reportagem no jornal
- ter um escritório bonito
= Retenção e indicação não se compram.
? A análise de coortes compara
+ grupos de pessoas que entraram na mesma época, ao longo do tempo
- concorrentes do mesmo setor
- preços de cada mês
- salários da equipe
= Ela mostra se as turmas novas ficam mais que as antigas.
? No funil AARRR, a etapa em que a pessoa percebe o valor pela primeira vez é a
+ ativação
- aquisição
- receita
- recomendação
= Aquisição é chegar; ativação é dar certo.

# Projeto: da oficina ao piloto em quatro semanas
Escolha um problema da sua universidade. Em quatro semanas, sem escrever um sistema, você vai saber se vale a pena. Vamos percorrer com um exemplo: **peças de robótica que faltam na véspera**.

## Semana 1: ouvir

Quinze conversas de vinte minutos. Regra: ninguém fala da ideia. O que apareceu no exemplo:

```python rodar
frases = [("motor queimou na véspera", "Júlia"), ("comprei errado, não encaixou", "Rui"), ("frete custou mais que a peça", "Lia"), ("motor queimou na véspera", "Teo"), ("não sei qual comprar", "Bia"), ("comprei errado, não encaixou", "Ivo"), ("tenho gaveta cheia de peça parada", "Ana"), ("tenho gaveta cheia de peça parada", "Rui"), ("comprei errado, não encaixou", "Edu"), ("tenho gaveta cheia de peça parada", "Teo")]
contagem = {}
for f, quem in frases:
    contagem.setdefault(f, []).append(quem)
for f, q in sorted(contagem.items(), key=lambda x: -len(x[1])):
    print("%d %s  %s" % (len(q), "#" * len(q), f))
```

Surpresa: o problema não é só faltar. É que **sobra** na gaveta do vizinho. A ideia mudou antes de custar um centavo: em vez de loja, uma **troca** entre equipes.

## Semana 2: a hipótese

> Acreditamos que **equipes da região** vão **emprestar peças paradas** se houver um registro e uma multa combinada. Saberemos se **6 de 10** equipes puserem ao menos 5 peças na lista e houver **8 empréstimos** em duas semanas.

E a pergunta que poderia matar tudo: "você emprestaria para um **adversário**?".

## Semana 3: o teste à mão

```ordenar texto O piloto sem programar nada
Criar uma planilha com peça, dono e estado
Pedir a dez equipes que listem o que está parado
Abrir um grupo para os pedidos
Combinar a entrega nos treinos de sábado
Anotar cada pedido, inclusive os que ninguém atendeu
Perguntar no fim o que quase fez desistirem
```

Os pedidos **não atendidos** são ouro: dizem o que comprar primeiro.

## Semana 4: decidir

```python rodar
meta = {"equipes com 5 peças": 6, "empréstimos": 8}
veio = {"equipes com 5 peças": 7, "empréstimos": 5}
pedidos, atendidos, devolvidas_ok = 14, 5, 5
for k in meta:
    print("%s: %d de %d -> %s" % (k, veio[k], meta[k], "passou" if veio[k] >= meta[k] else "não passou"))
print("pedidos atendidos: %.0f%%" % (100 * atendidos / pedidos))
print("devolvidas em ordem: %.0f%%" % (100 * devolvidas_ok / atendidos))
```

Uma meta passou, e a outra não. Leia com calma: as pessoas **oferecem** e **devolvem**. A procura existe, com 14 pedidos. O que falhou foi o **encontro**: tinham uma coisa e pediam outra. O próximo teste não é um aplicativo. É pedir antes a lista do que mais quebra.

## O que entregar

1. O quadro de modelo de negócio, com o que mudou marcado em outra cor.
2. As quinze conversas, resumidas em frases.
3. A hipótese, a meta, o resultado.
4. A decisão, **continuar, mudar ou parar**, com o motivo.
5. Um pitch de três minutos.

"Parar" é uma nota dez, se o aprendizado for honesto.

```classificar Conclusão honesta ou autoengano?
Honesta: a procura existe, mas não por aquelas peças; ninguém quis emprestar motor, só cabo; ainda não sabemos se pagariam por isso
Autoengano: quase batemos a meta, então deu certo; se tivéssemos o aplicativo, todos usariam; as pessoas ainda não entenderam a ideia
```

?? Depois do piloto, um integrante quer começar o aplicativo "porque agora temos validação". O que perguntar?
== "Qual parte do trabalho à mão ficou pesada demais?" Programe **só** essa.
== Com 5 empréstimos em duas semanas, a planilha está longe do limite.

? No exemplo, as conversas mudaram a ideia porque mostraram que
+ havia peças paradas em algumas equipes e falta em outras
- ninguém tinha problemas com peças
- as equipes queriam um jogo
- o frete era gratuito
= O problema real era de encontro, e não de loja.
? Por que registrar os pedidos que não foram atendidos?
+ Eles mostram o que as pessoas procuram e não encontram
- Para cobrar multa
- Para aumentar os números do relatório
- Porque a lei exige
= É a procura que o piloto ainda não supre.
? Terminar o projeto com a decisão de parar é
+ um bom resultado, se foi baseado no que se aprendeu
- sempre um fracasso
- proibido em editais
- motivo para esconder os dados
= Descobrir cedo que não vale economiza anos.
