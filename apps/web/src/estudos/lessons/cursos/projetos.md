mercado: Analista de projetos, gerente de projetos, Scrum Master e product owner existem em toda empresa que faz software. Certificações como CAPM, PMP e PSM pesam no currículo, mas o que decide a entrevista é contar um projeto que você fez andar.
referencias:
- [Guia do Scrum](https://scrumguides.org/scrum-guide.html). Treze páginas, gratuito, com versão em português.
- PMI. **Guia PMBOK**. A referência mais conhecida da área.
- Ricardo Vargas. **Gerenciamento de projetos**. Em português, prático.
- [Manifesto Ágil](https://agilemanifesto.org/iso/ptbr/manifesto.html). Uma página que mudou a profissão.
- Frederick Brooks. **O mítico homem-mês**. De 1975, e continua verdadeiro.

# O que é um projeto
Construir a arena da competição é um projeto. Limpar a arena toda sexta não é. A diferença parece pequena e muda tudo: um projeto **termina**.

## Temporário e único

Um **projeto** é um esforço temporário para criar algo único. Tem começo, fim e um resultado que não existia. **Operação** é contínua e repetida.

```classificar Projeto ou operação?
Projeto: criar o site da oficina; mudar o servidor para a nuvem; organizar o torneio de 2027
Operação: responder aos chamados do dia; fazer a cópia de segurança toda noite; imprimir crachás toda semana
```

O fim de um projeto costuma **virar** operação. O site fica pronto, e alguém precisa mantê-lo. Combine quem, antes de entregar.

## O triângulo

Escopo, prazo e custo estão amarrados. Mexeu em um, os outros sentem:

- mais funções, com o mesmo prazo: precisa de mais gente ou de menos qualidade;
- menos prazo: tira escopo ou paga mais.

A **qualidade** fica no meio e é quem paga a conta em silêncio quando se finge que os três são fixos. A pergunta honesta ao cliente: "se apertar, qual dos três pode ceder?".

## Sucesso

Entregar no prazo e no custo algo que ninguém usa é um fracasso pontual. A Ópera de Sydney atrasou dez anos, custou catorze vezes o previsto e é o símbolo do país. Meça os dois: a **entrega** e o **benefício**.

## As fases

```ordenar texto O ciclo de vida de um projeto
Iniciação: por que fazer, quem patrocina, o termo de abertura
Planejamento: escopo, prazo, custo, riscos
Execução: fazer o trabalho
Encerramento: aceite, entrega e lições aprendidas
```

O **monitoramento e controle** anda junto com todas elas, comparando o previsto com o real.

O **termo de abertura** (*project charter*) cabe em uma página: objetivo, justificativa, resultado esperado, restrições, principais riscos, patrocinador e gerente. Ele dá **autoridade** a quem vai tocar.

## Quem é quem

- **Patrocinador:** quer o resultado, paga e destrava.
- **Gerente do projeto:** faz o trabalho fluir.
- **Equipe:** faz.
- **Partes interessadas:** ganham ou perdem com ele.

```python rodar
interessados = [("diretoria", 5, 2), ("alunos", 2, 5), ("patrocinador da feira", 4, 4), ("setor de limpeza", 2, 2), ("coordenação", 5, 5)]
for nome, poder, interesse in interessados:
    acao = "gerenciar de perto" if poder > 3 and interesse > 3 else "manter satisfeito" if poder > 3 else "manter informado" if interesse > 3 else "acompanhar"
    print("%-22s poder %d interesse %d -> %s" % (nome, poder, interesse, acao))
```

Repare na diretoria: muito poder, pouco interesse. É quem cancela o projeto por não saber dele.

?? O projeto acabou no prazo e no orçamento, com tudo que o contrato pedia. Seis meses depois, o sistema está abandonado. Foi sucesso?
== A gestão do projeto foi boa; o **resultado** falhou.
== Alguém devia ter perguntado, no meio do caminho: "isto ainda resolve o problema?". Cancelar cedo um projeto que perdeu o sentido é boa gestão.

? O que diferencia um projeto de uma operação?
+ Ele tem fim definido e um resultado único
- Ele custa mais caro
- Ele envolve computadores
- Ele não precisa de equipe
= A operação é contínua e repetitiva.
? O cliente quer mais funções, sem mudar prazo nem custo. O que tende a sofrer?
+ A qualidade
- O patrocinador
- O nome do projeto
- Nada, é sempre possível
= Se os três lados são fixos, a conta aparece na qualidade.
? O documento curto que autoriza o projeto e nomeia o gerente é o
+ termo de abertura
- cronograma
- relatório final
- manual do usuário
= Ele registra objetivo, justificativa e autoridade.

# Escopo e EAP
"Organizar um torneio de robótica." Por onde se começa? A frase é grande demais para caber em uma cabeça. A saída é quebrar em pedaços até cada um parecer possível.

## Escopo do produto e do projeto

- **Do produto:** o que a coisa terá. "O site mostra o placar."
- **Do projeto:** o trabalho para fazê-la. Inclui reuniões, testes, treinamento.

E a parte mais valiosa do documento: o que **não** está incluído. "A transmissão ao vivo não faz parte."

## A estrutura analítica

A **EAP** (em inglês, WBS) divide a **entrega** em partes cada vez menores. Repare: partes da entrega, com substantivos, e não uma lista de ações.

```texto
1 Torneio
  1.1 Arena
      1.1.1 Pista
      1.1.2 Iluminação
      1.1.3 Cercado de segurança
  1.2 Sistema
      1.2.1 Inscrição
      1.2.2 Placar
  1.3 Pessoas
      1.3.1 Juízes treinados
      1.3.2 Voluntários escalados
  1.4 Gestão do projeto
      1.4.1 Plano
      1.4.2 Encerramento
```

O último nível é o **pacote de trabalho**: pequeno o bastante para estimar, dar a alguém e saber se está pronto.

- **Regra dos 100%:** os filhos somam **todo** o pai, e nada além. Se não está na EAP, não será feito.
- **Tamanho:** entre 8 e 80 horas de trabalho por pacote é uma boa referência.

```python rodar
eap = {"Torneio": {"Arena": {"Pista": 24, "Iluminação": 10, "Cercado": 16}, "Sistema": {"Inscrição": 40, "Placar": 120}, "Pessoas": {"Juízes": 12, "Voluntários": 6}, "Gestão": {"Plano": 16, "Encerramento": 8}}}
def soma(no):
    return no if isinstance(no, int) else sum(soma(f) for f in no.values())
def mostrar(nome, no, nivel=0):
    aviso = ""
    if isinstance(no, int):
        aviso = "  <- dividir" if no > 80 else "  <- talvez juntar" if no < 8 else ""
    print("%s%s: %d h%s" % ("   " * nivel, nome, soma(no), aviso))
    if not isinstance(no, int):
        for f in sorted(no): mostrar(f, no[f], nivel + 1)
mostrar("Torneio", eap["Torneio"])
```

A gestão do projeto também é trabalho, e aparece na conta. Esquecê-la é um clássico.

## Dicionário da EAP

Para cada pacote, meia dúzia de linhas: descrição, critério de pronto, responsável, estimativa, dependências. "Pista **pronta** quando três robôs diferentes completam a volta sem tocar nas emendas."

```classificar Serve como item da EAP?
Entrega (serve): manual do juiz; pista montada; relatório de encerramento
Ação solta (reescrever): ligar para o fornecedor; pensar na iluminação; correr atrás de patrocínio
```

## Proteger o escopo

A **linha de base** é a versão aprovada. Mudança depois disso passa por uma conversa: o que entra, quanto custa, o que sai. Sem ela, ninguém consegue dizer se o projeto cresceu, porque não há com o que comparar. E há o vilão simpático, o **gold plating**: a equipe acrescenta um enfeite que ninguém pediu. Custa tempo e pode trazer defeito.

?? Na EAP do site, a soma dos pacotes dá 300 horas. A equipe calculou, no olho, 200. Em quem acreditar?
== Na soma, com cautela. Dividir faz aparecer o trabalho esquecido: testes, textos, acessos, treinamento.
== Se o cliente só tem 200, a conversa é sobre **quais pacotes saem**. Agora dá para tê-la.

? A regra dos 100% diz que a EAP
+ contém todo o trabalho do projeto, e só ele
- precisa estar 100% pronta em um dia
- deve ter exatamente 100 itens
- só vale para projetos grandes
= O que não está nela não será feito.
? O nível mais baixo da EAP é o
+ pacote de trabalho
- caminho crítico
- termo de abertura do projeto
- patrocinador
= É a unidade que se estima, se atribui e se confere.
? Acrescentar por conta própria algo que o cliente não pediu é chamado de
+ gold plating
- linha de base
- escopo do produto
- folga
= Parece gentileza, mas traz custo e risco não combinados.

# Prazo: a rede e o caminho crítico
Seis tarefas somam 30 dias. O projeto leva 30 dias? Só se forem feitas uma de cada vez. Quem define o prazo não é a soma, é o caminho **mais longo**.

## Dependências

- **Término-início:** pintar só depois de lixar. A mais comum.
- **Início-início:** escrever o manual começa junto com o sistema.
- **Término-término:** o treinamento acaba quando o manual acaba.
- **Início-término:** rara. O vigia antigo só sai quando o novo entra.

## Calcular

Para a frente, o **mais cedo** de cada tarefa. Para trás, o **mais tarde** sem atrasar o fim. A diferença é a **folga**.

```python rodar
tarefas = {  # nome: (dias, depende de)
    "A projeto": (3, []), "B peças": (7, ["A projeto"]), "C programa": (8, ["A projeto"]),
    "D montagem": (4, ["B peças"]), "E testes": (3, ["C programa", "D montagem"]), "F manual": (2, ["A projeto"]),
}
ordem = sorted(tarefas)
fim = {}
for t in ordem:
    dias, dep = tarefas[t]
    fim[t] = max([fim[d] for d in dep] or [0]) + dias
total = max(fim.values())
tarde = {}
for t in reversed(ordem):
    seguintes = [s for s in ordem if t in tarefas[s][1]]
    tarde[t] = min([tarde[s] - tarefas[s][0] for s in seguintes] or [total])
print("duração: %d dias" % total)
for t in ordem:
    dias = tarefas[t][0]
    folga = tarde[t] - fim[t]
    print("%s %s%s%s %s" % (t + " " * (11 - len(t)), " " * (fim[t] - dias), "#" * dias, "." * folga, "CRÍTICA" if folga == 0 else "folga %d" % folga))
```

O **caminho crítico** é A, B, D, E. Um dia de atraso em qualquer uma dessas atrasa tudo. Atrasar o manual em cinco dias não muda nada.

Mude a duração de "C programa" para 12 e rode: o caminho crítico **muda de lugar**. Por isso ele é recalculado toda semana.

## Encurtar

- **Compressão** (*crashing*): pôr mais recurso em tarefa **crítica**, começando pela mais barata de acelerar.
- **Paralelismo** (*fast tracking*): começar uma antes de a outra acabar. De graça, com risco de refazer.

Acelerar tarefa com folga é queimar dinheiro.

```classificar Vale pôr reforço aqui?
Vale: a montagem, que tem folga zero; os testes, no fim do caminho crítico; as peças, logo depois do projeto
Não vale: o manual, com 12 dias de folga; o programa, que espera a montagem de qualquer jeito; a escolha da capa do manual
```

## A lei de Brooks

Frederick Brooks, que liderou um sistema enorme na IBM, escreveu: **acrescentar gente a um projeto de software atrasado o atrasa ainda mais**. Os novos precisam aprender, tomam tempo dos antigos, e as conversas se multiplicam:

$ canais de comunicação = n × (n − 1) ÷ 2

```python rodar
for n in [2, 3, 5, 8, 12, 20]:
    print("%2d pessoas: %3d canais" % (n, n * (n - 1) // 2))
```

Nove mulheres não fazem um bebê em um mês.

## Marcos

Um **marco** é um ponto de verificação, com duração zero: "pista aprovada". Melhor cinco marcos claros que um cronograma com 400 linhas que ninguém atualiza.

?? O chefe viu que "F manual" está atrasado três dias e pediu hora extra. O que você diz?
== O manual tem folga; o projeto não atrasou. A hora extra ajudaria mais em "D montagem".
== É para isso que serve a rede: saber **qual** atraso importa.

? O caminho crítico de um projeto é
+ a sequência mais longa de tarefas dependentes
- a sequência com as tarefas mais difíceis
- o caminho mais barato
- a lista de riscos
= Ele determina a menor duração possível.
? Uma tarefa com folga de 5 dias atrasou 3. O projeto
+ continua no prazo
- atrasa 3 dias
- atrasa 5 dias
- precisa ser cancelado
= O atraso coube na folga. Restam 2 dias.
? Uma equipe passou de 4 para 8 pessoas. Os canais de comunicação passaram de 6 para
+ 28
- 12
- 16
- 8
= 8 × 7 ÷ 2 = 28. As conversas crescem bem mais que a equipe.

# Estimar sem adivinhar
"Quanto tempo leva?" "Umas duas semanas." Levou seis. Não foi mentira, foi otimismo, e ele tem nome: **falácia do planejamento**. Todos lembramos do caminho feliz e esquecemos do resto.

## Por que erramos

Estimamos o trabalho **sem interrupções**, sem doença, sem o servidor fora do ar. Esquecemos testes, ajustes e a espera pelos outros. E, pressionados, dizemos o número que o chefe quer ouvir.

## Técnicas

- **Por analogia:** parecido com o último, que levou 5 semanas. Rápida e boa, se houver registro.
- **Paramétrica:** 12 telas × 6 horas.
- **De baixo para cima:** some os pacotes da EAP. A mais precisa e trabalhosa.
- **Três pontos:** otimista, mais provável, pessimista.

$ esperado = (O + 4 × M + P) ÷ 6
$ desvio = (P − O) ÷ 6

```python rodar
import math
pacotes = [("inscrição", 3, 5, 13), ("placar", 4, 8, 20), ("juízes", 2, 3, 4), ("pista", 5, 6, 10)]
total, var = 0, 0
for nome, o, m, p in pacotes:
    e, d = (o + 4 * m + p) / 6, (p - o) / 6
    total += e
    var += d * d
    print("%-10s esperado %4.1f  desvio %.1f" % (nome, e, d))
s = math.sqrt(var)
print("soma dos 'mais prováveis': %d dias" % sum(m for _, _, m, _ in pacotes))
print("soma dos esperados:        %.1f dias" % total)
print("com cerca de 95%% de chance: até %.0f dias" % (total + 1.65 * s))
```

Olhe a diferença. A soma dos "mais prováveis" é o número que se costuma prometer, e tem **menos** de metade de chance. O lado ruim é mais comprido que o bom: uma tarefa pode atrasar 10 dias, mas não terminar 10 dias antes.

Diga um **intervalo**, com confiança: "entre 24 e 30 dias". Um número só parece certeza.

## Pontos e planning poker

Equipes ágeis comparam **tamanhos**: "isto é o dobro daquilo", com a escala 1, 2, 3, 5, 8, 13. No **planning poker**, todos mostram a carta ao mesmo tempo:

```ordenar texto Uma rodada de planning poker
Ler a história e tirar dúvidas
Cada um escolhe uma carta em segredo
Todos mostram ao mesmo tempo
Quem deu o maior e o menor explica o motivo
Votar de novo e combinar o número
```

O melhor da técnica está na quarta linha. Quem deu 13 sabe de algo que os outros não sabem.

## Velocidade

Se a equipe fez 21, 18, 24 e 19 pontos nas últimas semanas, a próxima deve ficar por volta de 20. Restam 120 pontos: de 5 a 7 semanas. Não compare equipes: o ponto de cada uma tem um tamanho.

```python rodar
import random
random.seed(3)
historico, faltam = [21, 18, 24, 19, 15, 22], 120
semanas = []
for _ in range(2000):                 # refaz o futuro 2000 vezes com base no passado
    pontos, s = 0, 0
    while pontos < faltam:
        pontos += random.choice(historico)
        s += 1
    semanas.append(s)
for n in range(min(semanas), max(semanas) + 1):
    print("até %d semanas: %3.0f%%" % (n, 100 * sum(x <= n for x in semanas) / len(semanas)))
```

Isso é uma simulação de **Monte Carlo**. "Meio a meio em 6 semanas, quase certo em 7" é uma frase muito mais útil que "acho que 6".

## Estimativa não é compromisso

Estimativa é uma **previsão**. Compromisso é uma **promessa**. Meta é um **desejo**. Boa parte das brigas vem de alguém transformar a primeira na segunda sem avisar.

?? O cliente ouviu "de 24 a 30 dias" e escreveu "24" no contrato. O que fazer?
== Fale **agora**, por escrito: 24 é o melhor caso.
== Ofereça a troca: para garantir 24, que parte do escopo fica para uma segunda entrega?

? Na estimativa de três pontos com O = 2, M = 5 e P = 14, o valor esperado é
+ 6
- 5
- 7
- 21
= (2 + 4 × 5 + 14) ÷ 6 = 36 ÷ 6.
? No planning poker, por que mostrar as cartas ao mesmo tempo?
+ Para ninguém ser influenciado pelo primeiro número
- Para o jogo ficar mais rápido
- Para o chefe decidir
- Para somar os pontos
= Quem vê o número do colega tende a chegar perto dele.
? "Deve levar entre 24 e 30 dias" é melhor que "24 dias" porque
+ mostra a incerteza que existe
- é um número maior
- evita qualquer cobrança
- dispensa o cronograma
= Um valor único parece certeza e vira promessa.

# Custo e valor agregado
Metade do prazo passou, e metade do dinheiro foi gasta. Está tudo bem? Só se metade do **trabalho** estiver pronta. Falta a terceira informação, e é ela que o **valor agregado** traz.

## Três números

- **VP** (valor planejado): quanto deveria estar pronto hoje.
- **VA** (valor agregado): quanto **está** pronto, pelo preço planejado.
- **CR** (custo real): quanto saiu do bolso.

$ IDC = VA ÷ CR (custo: acima de 1 é bom)
$ IDP = VA ÷ VP (prazo: acima de 1 é bom)

```python rodar
orcamento = 100000
def situacao(nome, planejado, feito, gasto):
    vp, va = orcamento * planejado, orcamento * feito
    idc, idp = va / gasto, va / vp
    fim = orcamento / idc
    print("%s\n  custo %.2f %s, prazo %.2f %s, no fim deve custar R$ %.0f" % (nome, idc, "bom" if idc >= 1 else "estourando", idp, "bom" if idp >= 1 else "atrasado", fim))
situacao("gastou metade, fez 40%", 0.5, 0.40, 50000)
situacao("gastou pouco... e fez menos ainda", 0.5, 0.25, 30000)
situacao("gastou mais, mas está adiantado", 0.5, 0.65, 60000)
```

O segundo é o caso que engana todo mundo. "Só gastamos 30 mil dos 50 previstos!" parece economia. É atraso, e ainda por cima cada real rendeu menos.

A projeção simples do final, orçamento ÷ IDC, costuma acertar mais que o otimismo do gerente.

## De que é feito o custo

- **Direto:** horas da equipe, licenças, peças.
- **Indireto:** luz, aluguel, administração.
- **Fixo** e **variável**.
- **Reserva de contingência:** para riscos **conhecidos**.
- **Reserva gerencial:** para os que ninguém imaginou.

Em software, a hora de pessoa é quase tudo. E a hora custa mais que o salário dividido: encargos, férias, equipamento.

```classificar Que situação é esta?
Atraso com economia aparente: gastou 30, devia ter gasto 50, e fez 25; o dinheiro sobra porque a contratação não saiu
Estouro de custo: fez 40 e gastou 50; cada entrega sai 25% mais cara que o previsto
Saudável: fez 52 e gastou 50, com 50 planejados; o IDC e o IDP estão acima de 1
```

## Quanto está pronto?

O programador diz "90%" há três semanas. Cuidado com a **síndrome dos 90%**. Regras objetivas ajudam:

- **0/100:** só conta quando acaba. Rígida e honesta, para pacotes pequenos.
- **50/50:** metade ao começar, metade ao acabar.
- **Marcos com peso:** desenho 20%, código 50%, testado 100%.

## Curva S

O gasto acumulado começa devagar, acelera no meio e desacelera no fim. Projeto que gasta em linha reta costuma estar preenchendo planilha, e não medindo.

?? O relatório mostra IDC 1,2 e IDP 0,7. Conte a história em uma frase.
== O que foi feito saiu barato, mas fizemos só 70% do que devíamos até aqui.
== Hipótese comum: falta gente. Há folga de dinheiro para acelerar o que é crítico.

? Um projeto tem VA de 40 e CR de 50. O IDC é
+ 0,8, acima do custo previsto
- 1,25, abaixo do custo previsto
- 0,8, abaixo do custo previsto
- 10, no prazo
= Cada real gasto entregou só 80 centavos do planejado.
? Um IDP de 0,9 indica
+ atraso em relação ao planejado
- adiantamento
- economia
- fim do projeto
= Entregou 90% do que deveria estar pronto na data.
? A regra 0/100 para medir o avanço
+ só conta a tarefa quando ela está terminada
- conta metade ao iniciar
- aceita a opinião de quem faz
- vale só no último dia
= Ela evita os eternos "90% prontos".

# Riscos do projeto
"O que pode dar errado?", perguntou a gerente. Silêncio. "E se o palestrante perder o voo?" Em dez minutos, a lista tinha trinta itens. Quase todos aconteceriam com alguém, um dia.

## Uma frase completa

Risco bem escrito tem **causa, evento e efeito**:

> Porque o único fornecedor da pista fica em outro estado (causa), a entrega **pode** atrasar (evento), deixando o torneio sem ensaio (efeito).

"Fornecedor" não é um risco, é uma palavra.

E risco é o que **pode** acontecer. O que já aconteceu é um **problema**, com outra lista.

## Bom também é risco

Uma empresa **pode** querer patrocinar. As **oportunidades** também se gerenciam: explorar, aumentar a chance, dividir com alguém ou aceitar.

## Avaliar em dinheiro

$ valor monetário esperado = probabilidade × impacto

```python rodar
riscos = [("fornecedor atrasa", 0.3, -8000), ("chove no dia", 0.2, -5000), ("quebra a impressora 3D", 0.4, -1500), ("patrocínio extra", 0.25, 6000)]
total = 0
for nome, p, v in riscos:
    total += p * v
    print("%-24s %3.0f%% x %6d = %6.0f" % (nome, p * 100, v, p * v))
print("reserva sugerida: R$ %.0f" % -total)
print("pior caso:        R$ %d" % -sum(v for _, _, v in riscos if v < 0))
```

A reserva cobre a **média**. Para o pior caso, ela não chega. Quem patrocina precisa saber dos dois números.

## Decidir com uma árvore

Alugar um galpão coberto (R$ 3.000, certo) ou arriscar a céu aberto (20% de chance de perder R$ 18.000)?

```passos Resolver uma árvore de decisão
galpão -> custo certo: 3.000
> Um ramo só.
---
céu aberto -> 20% chove: 18.000 | 80% não chove: 0
> Dois resultados possíveis.
---
céu aberto: 0,2 × 18.000 + 0,8 × 0 = 3.600
> O valor esperado do ramo.
---
3.000 < 3.600
> Na média, o galpão ganha. E ainda tira o susto, que não está na conta.
```

## Respostas e gatilhos

```classificar Que resposta foi dada ao risco?
Reduzir: ensaiar uma semana antes; ter um segundo juiz treinado
Transferir: fazer seguro dos equipamentos; contratar empresa para o som
Evitar: tirar os drones do evento; usar só tecnologia que já dominamos
Aceitar: não fazer nada quanto a um lanche atrasado; anotar e seguir
```

Cada risco grande precisa de um **dono**, um **plano B** e um **gatilho**: "se a pista não chegar até dia 10, usamos a pintada no chão". Sem o gatilho, a decisão fica para a véspera.

## Uma técnica que solta a língua

O **pré-morte**: imagine que o projeto fracassou. Cada pessoa escreve por quê. Falar de um fracasso imaginário é bem mais fácil que criticar o plano do chefe, e as pessoas contam o que já sabiam.

?? O registro tem 60 riscos, todos com nota "média". O que há de errado?
== Se tudo é médio, nada foi priorizado. A lista virou enfeite.
== Obrigue a escolher os **cinco** maiores, e gaste a energia neles. Reveja a cada duas semanas.

? Qual frase descreve bem um risco?
+ Como só uma pessoa conhece o sistema, sua saída pode parar os testes
- Fornecedor
- O servidor caiu ontem
- Precisamos ter cuidado
= Traz causa, evento incerto e efeito.
? Um risco tem 25% de chance e prejuízo de R$ 4.000. O valor esperado é
+ R$ 1.000
- R$ 4.000
- R$ 100
- R$ 16.000
= 0,25 × 4.000.
? O gatilho de um risco é
+ o sinal combinado que aciona o plano B
- a pessoa culpada
- o valor da reserva
- o relatório final
= Ele evita que a decisão seja adiada até ser tarde.

# Scrum de verdade
Reunião em pé todo dia, quadro com papéis coloridos e nada muda: isso é teatro. O Scrum tem treze páginas. Vale ler o que está nelas.

## A ideia

Quando não se sabe tudo no começo, planejar um ano é ficção. O Scrum aposta em **ciclos curtos**: faça um pedaço que funciona, mostre, aprenda, ajuste. Três pilares: **transparência, inspeção, adaptação**.

## Três papéis

- **Product Owner:** decide **o que** vem primeiro e por quê. É uma pessoa, e não um comitê.
- **Desenvolvedores:** decidem **como** e **quanto** cabe. Inclui quem testa e desenha.
- **Scrum Master:** cuida para que o jeito de trabalhar funcione e tira pedras do caminho. Não é chefe.

```classificar De quem é a decisão?
Product Owner: qual função entra primeiro; cancelar um item que perdeu o valor
Desenvolvedores: quantos itens cabem na sprint; que biblioteca usar; como dividir as tarefas
Scrum Master: ajudar a equipe a achar por que as reuniões não rendem; conversar com o setor que trava o acesso
```

## Cinco eventos

```ordenar texto Uma sprint, do começo ao fim
Planejamento: escolher a meta e os itens
Reunião diária: 15 minutos para ajustar o plano
Trabalho: construir e testar o incremento
Revisão: mostrar aos interessados e ouvir
Retrospectiva: escolher uma melhoria para a próxima
```

(A própria sprint é o quinto evento, que contém os outros. O trabalho acontece todos os dias.)

A reunião diária **não** é prestação de contas ao chefe. É a equipe perguntando: "estamos no caminho da meta?".

## Três artefatos, três compromissos

| Artefato | Compromisso |
|---|---|
| Product backlog: tudo que pode ser feito, em ordem | Meta do produto |
| Sprint backlog: o que faremos agora | Meta da sprint |
| Incremento: o que está pronto e funciona | Definição de pronto |

A **definição de pronto** é uma lista combinada: testado, revisado, publicado no ambiente de testes, texto conferido. Sem ela, "pronto" quer dizer "na minha máquina".

## O gráfico que conta a verdade

```python rodar
total, dias = 40, 10
restante = [40, 40, 38, 35, 35, 34, 28, 20, 12, 5, 0]
for d, r in enumerate(restante):
    ideal = total - total * d / dias
    linha = [" "] * 42
    linha[int(ideal)] = "."
    linha[r] = "o"
    print("dia %2d |%s" % (d, "".join(linha)))
print("        . ideal   o real")
```

Esse é o **burndown**. Seis dias quase parado e uma queda no fim: itens grandes demais, todos começados juntos, e terminados no susto.

## Onde costuma dar errado

- sprint sem **meta**, só uma lista;
- itens que "passam para a próxima" sempre;
- revisão sem **cliente**;
- retrospectiva em que se reclama e nada muda. Escolha **uma** melhoria e ponha no próximo backlog;
- pontos usados para comparar pessoas.

?? No meio da sprint, o diretor pede algo urgente direto a um desenvolvedor. O que o Scrum sugere?
== Levar ao **Product Owner**. Se for mais valioso que a meta, ele negocia com a equipe o que sai.
== Se acontece toda semana, talvez o trabalho seja de fluxo contínuo, e o **Kanban** sirva melhor.

? Quem decide a ordem do product backlog?
+ O Product Owner
- O Scrum Master
- O desenvolvedor mais experiente
- O diretor, em cada reunião diária
= Uma só pessoa responde por essa ordem.
? A retrospectiva serve para
+ melhorar a forma de trabalhar da equipe
- mostrar o produto ao cliente
- escolher os itens para a próxima sprint
- avaliar o desempenho de cada pessoa
= Mostrar o produto é papel da revisão.
? A definição de pronto existe para
+ todos terem o mesmo entendimento do que é terminar
- encerrar a sprint mais cedo
- substituir os testes
- dizer a data do lançamento
= Ela torna o incremento confiável.

# Kanban, híbridos e escolha do método
Uma equipe de suporte tentou fazer sprints. Na segunda, planejavam; na terça, o servidor caía, e o plano morria. O método não era ruim. Era para outro tipo de trabalho.

## Kanban

Nasceu nas fábricas da Toyota. Quatro práticas bastam para começar:

1. **Mostrar** o trabalho em um quadro.
2. **Limitar** o que está em andamento (WIP).
3. **Medir** quanto tempo leva.
4. **Melhorar** o fluxo aos poucos.

```texto
| A fazer | Fazendo (3) | Revisão (2) | Pronto |
|  F G H  |   C D E     |   A B       |        |
              cheio         cheio
```

A coluna "Fazendo" está no limite. Quem ficou livre **não puxa** o F: vai ajudar na revisão, que é onde o trabalho parou. Parece ineficiente. É o contrário.

## A lei de Little

$ tempo de ciclo = itens em andamento ÷ itens entregues por dia

```python rodar
por_dia = 2
for wip in [2, 4, 10, 20, 40]:
    print("%2d em andamento -> cada item leva %4.1f dias %s" % (wip, wip / por_dia, "#" * int(wip / por_dia)))
print()
# trocar de tarefa também custa: cada troca come 10% do dia
for juntas in [1, 2, 3, 5]:
    util = 1 - 0.1 * 2 * (juntas - 1)
    print("%d tarefas ao mesmo tempo: %3.0f%% do dia rende" % (juntas, util * 100))
```

Começar menos coisas faz todas terminarem antes. **Pare de começar, comece a terminar.**

## Cascata

Requisitos, projeto, código, teste, entrega, cada fase depois da outra. Virou o vilão das aulas, mas serve quando o resultado é **conhecido** e mudar custa caríssimo: uma ponte, um satélite, uma obra por contrato fechado.

```classificar Que abordagem combina melhor?
Preditiva (cascata): instalar 200 computadores iguais; cumprir uma norma com requisitos fixos; construir o prédio do laboratório
Ágil (sprints): aplicativo novo que ninguém sabe se vai agradar; jogo cuja diversão se descobre testando
Fluxo (Kanban): suporte técnico; correção de defeitos que chegam a qualquer hora
```

## Híbridos

A maioria das empresas mistura: orçamento e marcos anuais fixos, execução em sprints. Funciona, se a diretoria aceitar que o **escopo** de dentro muda. O **Scrumban** usa quadro com limites e mantém as reuniões que ajudam.

## XP e DevOps

A **Programação Extrema** (XP) cuida da parte técnica que o Scrum não diz: programar em par, teste primeiro, integração contínua, versões pequenas. Ágil sem isso acelera para o muro.

```ligar Junte o termo ao seu significado
WIP = quantidade de itens em andamento
lead time = tempo do pedido até a entrega
throughput = quantos itens saem por semana
gargalo = etapa que limita o ritmo de todas
sistema puxado = só se começa quando há espaço à frente
```

## Os valores

O Manifesto Ágil, de 2001, valoriza indivíduos e interações, software funcionando, colaboração com o cliente e resposta a mudanças **mais do que** processos, documentação, contratos e planos. "Mais do que", e não "em vez de". Documentação continua tendo valor.

?? A coluna "Teste" vive cheia, e a de "Fazendo" anda livre. Contratar mais programadores ajuda?
== Piora: chega mais trabalho no gargalo.
== Limite o "Fazendo", ponha programadores para ajudar a testar e pergunte por que tanta coisa volta.

? O limite de WIP serve para
+ fazer as tarefas terminarem mais rápido, com menos coisas abertas
- impedir as pessoas de trabalhar
- medir a produtividade individual
- aumentar o número de reuniões
= Pela lei de Little, menos itens abertos reduzem o tempo de cada um.
? Uma equipe tem 12 itens em andamento e entrega 3 por dia. Em média, cada item leva
+ 4 dias
- 36 dias
- 15 dias
- 9 dias
= 12 ÷ 3.
? Para uma equipe que atende chamados imprevisíveis, costuma servir melhor
+ Kanban
- cascata
- um cronograma anual detalhado
- sprints de três meses
= O fluxo contínuo aceita trabalho novo a qualquer momento.

# Pessoas, conflito e comunicação
O cronograma estava certo. O projeto afundou porque dois colegas pararam de se falar em março, e ninguém contou. Em projeto, quase todo problema técnico tem uma conversa que faltou.

## Fases de um grupo

O modelo de Bruce Tuckman descreve quatro: **formação** (todos educados), **conflito** (as diferenças aparecem), **normas** (combinam como trabalhar) e **desempenho**. O conflito é uma fase, e não o fim. Trocar metade da equipe manda todos de volta ao começo.

## Combinados

Vinte minutos no primeiro dia evitam meses de ruído: onde conversamos? Em quanto tempo se responde? Quando não se marca reunião? Como se decide quando há empate? O que fazemos se alguém some?

## Conflito

```ligar As cinco formas de lidar com conflito
colaborar = buscar o que resolve para os dois
ceder em parte = cada um abre mão de algo
acomodar = deixar o outro ganhar desta vez
impor = decidir e pronto
evitar = fingir que não viu
```

Todas têm hora. **Impor** serve para incêndio. **Acomodar**, quando importa mais para o outro. **Evitar** por meses é que destrói.

Fale do **fato**, do **efeito** e do **pedido**:

> "Os três últimos commits entraram sem teste (fato). Ontem gastei duas horas achando um defeito que veio deles (efeito). Podemos combinar que o teste vem junto? (pedido)"

Compare com "você é descuidado".

## Relatório de situação

Quem patrocina quer saber em um minuto. Cinco linhas:

```ordenar texto Um relatório de uma página, na ordem de quem lê
Situação geral: verde, amarelo ou vermelho, e por quê
O que foi entregue desde o último
O que vem agora
Riscos e problemas que preciso que você saiba
A decisão de que preciso de você, e até quando
```

Projeto "verde, verde, verde, vermelho" na última semana não mudou de uma hora para outra. Alguém teve medo de dizer **amarelo**.

```python rodar
semanas = [("1", 100, 100), ("2", 98, 97), ("3", 95, 90), ("4", 93, 82), ("5", 90, 74)]
for s, prazo, entregue in semanas:
    pior = min(prazo, entregue)
    cor = "verde" if pior >= 95 else "amarelo" if pior >= 85 else "VERMELHO"
    print("semana %s: %-8s entregue %d%% do previsto" % (s, cor, entregue))
print("a cor segue uma regra combinada, e não o humor de quem escreve")
```

## Decidir e lembrar

Toda reunião acaba com: decidimos o quê, quem faz, até quando. Se não coube em três linhas, não houve decisão. Um **registro de decisões** com o motivo evita refazer a mesma discussão em junho.

## Trabalho em grupo na faculdade

O caso do colega que some: combine as regras **antes**, divida em entregas pequenas com data, e converse na **primeira** falha. Pergunte se está tudo bem, de verdade. Muitas vezes há algo por trás. Se não resolver, leve ao professor cedo, com fatos.

?? Em toda reunião, só duas de sete pessoas falam. Depois, no corredor, as outras discordam. O que tentar?
== Dois minutos para cada um **escrever** antes de abrir a conversa; depois, ouvir todos, começando por quem tem menos cargo.
== Discordância só no corredor indica que falar na sala parece perigoso. Mostre que não é, agradecendo a primeira pessoa que discordar.

? Segundo Tuckman, a fase de conflito em um grupo
+ é uma etapa esperada antes de o grupo combinar suas normas
- indica que o grupo deve ser desfeito
- só acontece no fim
- nunca acontece em equipes boas
= Passar por ela com conversa leva ao desempenho.
? Qual frase dá um retorno construtivo?
+ Os dois últimos prazos passaram sem aviso, e travei nos testes. Podemos avisar com um dia?
- Você nunca cumpre nada
- Todo mundo está reclamando de você
- Deixa que eu faço tudo
= Traz fato, efeito e pedido.
? Um bom relatório ao patrocinador destaca
+ a decisão de que se precisa dele e até quando
- cada linha de código escrita
- os nomes de quem errou
- só as boas notícias
= Quem patrocina existe para destravar. Diga o que está travado.

# Projeto: o torneio de robótica em oito semanas
Hora de juntar tudo. A coordenação aprovou: um torneio com 16 equipes, em 8 semanas, com R$ 12.000. Você é responsável.

## Semana 0: uma página

> **Objetivo:** realizar um torneio de um dia para 16 equipes em 21 de março.
> **Por quê:** atrair calouros e testar a equipe antes da etapa estadual.
> **Sucesso:** 16 equipes competindo, fim até 18h, nota média do público acima de 8.
> **Fora:** transmissão ao vivo, alojamento.
> **Restrições:** R$ 12.000; ginásio só na véspera.
> **Patrocinadora:** coordenação. **Responsável:** você.

"Ginásio só na véspera" é a linha mais perigosa da página.

## O dinheiro

```python rodar
itens = [("pista e arena", 4200), ("troféus e medalhas", 1800), ("alimentação de voluntários", 1500), ("som e energia", 2200), ("divulgação", 600)]
base = sum(v for _, v in itens)
riscos = [("alugar gerador", 0.2, 2500), ("refazer peça da pista", 0.4, 900), ("comprar baterias extras", 0.3, 700)]
reserva = sum(p * v for _, p, v in riscos)
print("itens: %d  reserva: %.0f  total: %.0f de 12000" % (base, reserva, base + reserva))
print("sobra: %.0f; no pior caso: %d" % (12000 - base - reserva, 12000 - base - sum(v for _, _, v in riscos)))
```

No pior caso, faltam R$ 2.400. Leve esse número à coordenação **agora**: ou busca um patrocínio, ou já combina o que sai.

## A rede

```python rodar
t = {"regulamento": (1, []), "inscrição": (3, ["regulamento"]), "comprar pista": (3, ["regulamento"]), "montar e testar": (2, ["comprar pista"]), "treinar juízes": (1, ["regulamento"]), "ensaio geral": (1, ["montar e testar", "treinar juízes", "inscrição"])}
fim = {}
def acaba(n):
    if n not in fim:
        d, dep = t[n]
        fim[n] = max([acaba(x) for x in dep] or [0]) + d
    return fim[n]
for n in sorted(t, key=lambda n: (acaba(n) - t[n][0], n)):
    print("%s|%s%s" % (n + " " * (16 - len(n)), " " * (acaba(n) - t[n][0]), "#" * t[n][0]))
print("termina na semana", max(fim.values()), "de 8: folga de", 8 - max(fim.values()))
```

O caminho crítico passa pela **pista**. Encomende na semana 1, e não na 3.

## Os riscos que tiram o sono

```ligar Junte cada risco à sua resposta
a pista não chega a tempo = pista pintada em placas, pronta na semana 5
falta energia no ginásio = gerador reservado, com gatilho na véspera
menos de 16 equipes = chave que funciona com 8 ou 12
juiz falta no dia = dois reservas treinados
robôs quebram e atrasam as partidas = tempo técnico previsto na agenda
```

## Executar

Quadro na parede com limite de três tarefas em andamento por pessoa. Conversa de quinze minutos, duas vezes por semana. Relatório de cinco linhas toda sexta. O ensaio geral, na semana 7, é o teste do sistema inteiro: com quatro robôs, som, placar e relógio.

```ordenar texto O dia do torneio
Testar energia, som e placar às 6h
Receber as equipes e vistoriar os robôs
Reunir os capitães para repassar as regras
Rodar as classificatórias
Fazer uma pausa para consertos
Rodar as finais e premiar
Desmontar e conferir o que foi emprestado
```

## Encerrar

Todos querem ir embora, e é a etapa que se pula. Agradeça, pague, devolva, guarde os arquivos e faça a reunião de **lições aprendidas** em até uma semana, com três perguntas: o que repetir, o que mudar, o que nos surpreendeu. É o presente que você deixa para quem organizar o de 2028.

?? Faltam três semanas, e só 9 equipes se inscreveram. O que você faz primeiro?
== Descobre **por quê**, ligando para cinco escolas: a data? A taxa? Não souberam?
== Em paralelo, prepara a chave para 12. Prorrogar a inscrição sem saber a causa só adia a surpresa.

? No projeto do torneio, a tarefa que merece mais atenção no prazo é
+ a compra da pista, no caminho crítico
- a escolha da cor dos troféus
- a divulgação nas redes sociais
- a agenda do encerramento
= Atraso nela empurra montagem, teste e ensaio.
? O orçamento cobre a média dos riscos, mas não o pior caso. O certo é
+ avisar a patrocinadora agora e combinar o que fazer
- esconder para não preocupar
- cancelar o torneio
- aumentar os preços no dia
= Quem decide sobre o risco precisa conhecê-lo antes.
? Para que servem as lições aprendidas?
+ Para o próximo projeto não repetir os mesmos tropeços
- Para apontar culpados
- Para aumentar o relatório
- Para adiar o encerramento
= Registradas logo depois do fim, ainda estão frescas.
