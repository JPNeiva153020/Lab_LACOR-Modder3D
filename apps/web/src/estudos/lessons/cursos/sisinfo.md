mercado: Analista de sistemas, analista de negócios, analista de processos e consultor de ERP trabalham na ponte entre a empresa e a tecnologia. SAP e TOTVS, em especial, têm muita vaga e pouca gente preparada no Brasil.
referencias:
- Kenneth Laudon e Jane Laudon. **Sistemas de informação gerenciais**. O livro-texto mais usado da área.
- Ludwig von Bertalanffy. **Teoria geral dos sistemas**. A origem da ideia de sistema.
- [Especificação do BPMN 2.0](https://www.omg.org/spec/BPMN/2.0.2/). O padrão oficial, em inglês.
- [Lei 14.063 e assinaturas eletrônicas](https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2020/lei/l14063.htm). O texto da lei.
- [Portal da Nota Fiscal Eletrônica](https://www.nfe.fazenda.gov.br/portal/principal.aspx). Como o sistema brasileiro funciona.

# Dado, informação e decisão
"37." Isso é um dado. "A temperatura do paciente é 37 °C." Isso é informação. "Está normal, pode ir para casa." Isso é decisão, e alguém que sabe medicina a tomou.

## A escada

- **Dado:** um registro sem contexto.
- **Informação:** dado organizado, com sentido para alguém.
- **Conhecimento:** saber o que fazer com a informação.

Uma empresa pode ter terabytes do primeiro e quase nada do segundo.

```classificar Dado, informação ou decisão?
Dado: 1.284; 2026-03-14; SE
Informação: vendemos 1.284 pães ontem, 20% abaixo da média; Sergipe concentra 60% dos pedidos
Decisão: vamos assar menos pão às segundas; abrir um ponto de entrega em Aracaju
```

## Qualidade da informação

Uma informação útil é **correta**, chega **a tempo**, é **completa** o bastante, é **relevante** e **clara**. O relatório perfeito que chega depois da reunião vale zero. O número de ontem à noite, com pequena margem de erro, pode valer milhões.

## O que é um sistema de informação

Não é só o programa. É um conjunto de **pessoas**, **processos**, **dados** e **tecnologia** que coleta, processa, guarda e distribui informação para apoiar decisões.

Tire qualquer um dos quatro e ele para. O programa mais caro do mundo, com a equipe anotando em papel "porque é mais rápido", é um sistema de informação quebrado. A parte que falhou é a de pessoas e processos, e nenhuma compra de equipamento conserta isso.

```python rodar
vendas = [("seg", 180), ("ter", 210), ("qua", 205), ("qui", 215), ("sex", 260), ("sáb", 310), ("dom", 120)]
print("dados:", [v for _, v in vendas])
media = sum(v for _, v in vendas) / len(vendas)
print("informação: média de %.0f por dia" % media)
for dia, v in vendas:
    desvio = 100 * (v - media) / media
    print("  %s %3d %+4.0f%% %s" % (dia, v, desvio, "#" * (v // 10)))
pior = min(vendas, key=lambda x: x[1])
print("decisão possível: rever a escala de", pior[0])
```

## O que a informação faz pela empresa

- **Operar:** vender, receber, entregar.
- **Controlar:** estamos dentro do previsto?
- **Decidir:** abrir outra loja?
- **Competir:** fazer algo que o concorrente não consegue copiar rápido.

Um exemplo clássico do último: programas de pontos. O cartão da farmácia não serve para dar desconto. Serve para saber quem compra o quê, quando, e prever a próxima compra.

?? Uma loja colocou tablets para os vendedores registrarem as visitas. Três meses depois, só 10% das visitas estão lá. O sistema falhou?
== O programa pode estar perfeito. O **sistema de informação** falhou: o registro toma tempo de venda, e o vendedor ganha por venda.
== A solução está no processo e no incentivo. Trocar de programa daria no mesmo.

? "Vendemos 1.284 pães ontem, 20% abaixo da média" é
+ informação
- dado
- uma decisão
- sistema
= O número ganhou contexto e comparação.
? Quais são os componentes de um sistema de informação?
+ Pessoas, processos, dados e tecnologia
- Teclado, mouse, monitor e uma impressora
- Entrada e saída de dinheiro
- Programas e computadores, apenas
= A tecnologia é só uma das partes.
? Um relatório exato que chega depois da decisão falhou em qual qualidade?
+ Oportunidade, o tempo certo
- Correção
- Clareza
- Segurança
= Informação tem prazo de validade.

# Pensar em sistemas
A empresa cortou o estoque para economizar. As entregas atrasaram, clientes foram embora, a receita caiu, e cortaram mais estoque. Cada decisão parecia razoável. O **conjunto** andou para trás.

## A teoria geral dos sistemas

Nos anos 1950, o biólogo Ludwig von Bertalanffy notou que células, cidades e empresas têm uma estrutura em comum. Um **sistema** é um conjunto de partes que se relacionam para um fim. O vocabulário ficou:

```ligar Junte o conceito ao exemplo da cantina
entrada = ingredientes e pedidos
processamento = cozinhar e montar
saída = o lanche pronto
retroalimentação = a reclamação de que veio frio
fronteira = o balcão que separa a cantina do pátio
ambiente = a escola, o preço do gás, o clima
```

- **Sistema aberto:** troca com o ambiente. Toda empresa é.
- **Sistema fechado:** não troca. Quase só existe em teoria.
- **Subsistema:** um sistema dentro de outro. O estoque dentro da loja.
- **Sinergia:** o todo faz mais que as partes separadas. Uma roda, um motor e um sensor em cima da mesa não seguem linha.
- **Entropia:** sem energia e cuidado, tudo tende à desordem. Cadastro sem manutenção apodrece.
- **Homeostase:** a capacidade de voltar ao equilíbrio.
- **Equifinalidade:** dá para chegar ao mesmo resultado por caminhos diferentes.

## Laços

**Retroalimentação negativa** corrige: o termostato desliga quando esquenta. "Negativa" aqui é boa. **Retroalimentação positiva** amplia: quanto mais gente em uma rede social, mais gente quer entrar. Para o bem ou para o mal, como no caso do estoque.

```python rodar
# O mesmo negócio com dois jeitos de reagir ao atraso
def simular(regra, meses=10):
    estoque, clientes = 100.0, 100.0
    historia = []
    for _ in range(meses):
        falta = max(0, clientes - estoque)
        clientes = clientes - falta * 0.5 + 2
        if regra == "cortar":                 # receita caiu? corta mais estoque
            estoque *= 0.92
        else:                                 # faltou? repõe a diferença
            estoque += falta * 0.8
        historia.append(round(clientes))
    return historia
print("cortar sempre:", simular("cortar"))
print("corrigir:     ", simular("corrigir"))
```

A primeira regra é um laço que piora sozinho. A segunda estabiliza.

## Olhar o todo

O pensamento sistêmico traz três perguntas práticas:

1. Se eu mexer aqui, **quem mais** sente?
2. O efeito aparece **quando**? Muitas vezes, meses depois, em outro setor.
3. O problema é a pessoa ou a **estrutura**? Se três pessoas diferentes falharam no mesmo lugar, o lugar está errado.

Melhorar cada parte sozinha pode piorar o conjunto: o setor de compras que ganha por comprar barato enche o galpão com o que não vende.

```classificar Que tipo de retroalimentação é?
Negativa (corrige): o robô seguidor de linha vira quando sai do centro; a loja repõe quando o estoque chega ao mínimo; o corpo sua no calor
Positiva (amplia): cada boato assusta mais gente, que espalha o boato; mais usuários atraem mais usuários; juros sobre a dívida
```

?? O suporte técnico recebeu meta de fechar chamados em 10 minutos. O tempo médio caiu, e o número de chamados dobrou. Explique.
== Fecham sem resolver, e a pessoa liga de novo. O subsistema melhorou no próprio número, e o sistema piorou.
== Uma medida melhor seria "resolvido na primeira ligação", que olha para o objetivo do todo.

? O conceito de que o todo faz mais que a soma das partes chama-se
+ sinergia
- entropia
- fronteira
- entrada
= Peças soltas não seguem linha; montadas, sim.
? Um termostato que desliga o aquecedor quando esquenta é exemplo de retroalimentação
+ negativa
- positiva
- aberta
- nula
= Negativa porque se opõe ao desvio, trazendo de volta ao equilíbrio.
? Um cadastro de clientes sem cuidado vai ficando desatualizado. Na teoria dos sistemas, isso é
+ entropia
- sinergia
- equifinalidade
- homeostase
= Sem energia para manter a ordem, o sistema se desorganiza.

# Os tipos de sistema na empresa
O caixa do supermercado e o painel do diretor olham para as mesmas vendas. Mas um precisa registrar em meio segundo, e o outro, comparar cinco anos. São sistemas diferentes.

## A pirâmide

- **Operacional:** o dia a dia. Milhares de decisões pequenas e repetidas.
- **Tático** (gerencial): semanas e meses. "Quantos caixas abrir no sábado?"
- **Estratégico:** anos. "Vamos abrir em Maceió?"

```ligar Junte a sigla ao que ela faz
SPT = registra as transações do dia a dia
SIG = resume a operação em relatórios para gerentes
SAD = compara cenários para uma decisão difícil
SIE = mostra à diretoria poucos indicadores
ERP = integra as áreas em um banco comum
CRM = cuida do relacionamento com clientes
SCM = cuida da cadeia de fornecedores
```

O de baixo alimenta o de cima. Se o caixa registra errado, o painel do diretor mente com gráficos lindos.

## SPT: não pode falhar

Um sistema de transações (SPT, ou TPS em inglês) precisa ser rápido, estar sempre no ar e nunca perder nem duplicar. É aqui que valem as propriedades ACID do banco de dados.

## SAD: "e se?"

O sistema de apoio à decisão não decide. Ele deixa **testar** hipóteses:

```python rodar
def lucro(preco, custo=6.0, fixo=3000, base=1200, queda=80):
    vendidos = max(0, base - queda * (preco - 10))
    return (preco - custo) * vendidos - fixo, vendidos
print("preço  vendas   lucro")
for p in [9, 10, 12, 14, 15, 16, 18, 20]:
    l, v = lucro(p)
    print("%5.0f %7.0f %8.0f %s" % (p, v, l, "#" * max(0, int(l / 200))))
print("e se o custo subir para 8?")
melhor = max(range(9, 24), key=lambda p: lucro(p, custo=8)[0])
print("melhor preço passa a ser", melhor)
```

O modelo é simples e pode estar errado. A pessoa olha e pondera: "a 15 perco clientes para o vizinho?". A decisão é **semiestruturada**: parte conta, parte julgamento.

- **Estruturada:** tem regra. "Repor quando chegar a 20." Dá para automatizar.
- **Semiestruturada:** conta ajuda, não resolve. Onde pôr a loja.
- **Não estruturada:** única, com muito julgamento. Mudar de ramo.

```classificar Que tipo de decisão?
Estruturada: liberar crédito até R$ 200 para cliente em dia; repor o estoque mínimo; calcular o imposto
Semiestruturada: definir o preço de um produto novo; escolher o bairro da próxima loja
Não estruturada: comprar o concorrente; responder a uma crise de imagem
```

## Sistemas por área

Vendas, finanças, produção, pessoas: cada área pode ter o seu. O problema começa quando **não conversam**. O cliente muda de endereço em vendas, e a entrega vai para o antigo. Essas ilhas se chamam **silos**, e são o motivo da próxima aula.

?? O dono de três padarias pede um painel com "tudo em tempo real". Ele olha o painel uma vez por semana. O que você proporia?
== Um resumo semanal com quatro ou cinco números e a comparação com a semana anterior.
== Tempo real custa caro e serve a quem age **na hora**, como o caixa e a cozinha. Para o nível estratégico, o que importa é a tendência.

? O sistema que registra cada venda no caixa é um
+ sistema de processamento de transações
- sistema de apoio à decisão
- sistema de informação executiva
- sistema especialista
= É a base operacional, da qual os outros dependem.
? Escolher o bairro de uma nova loja é uma decisão
+ semiestruturada
- estruturada
- automática
- operacional
= Os números ajudam, mas é preciso julgamento.
? Silos de informação são
+ sistemas de áreas diferentes que não trocam dados
- cópias de segurança em outro prédio
- bancos de dados muito grandes
- relatórios secretos da diretoria
= O mesmo cliente existe em vários lugares, com dados diferentes.

# ERP: uma empresa, um banco de dados
Um cliente compra uma cadeira. Vendas anota, o estoque dá baixa, o fiscal emite a nota, o financeiro lança o valor a receber, compras repõe a madeira. Em cinco planilhas, são cinco digitações e cinco chances de erro.

## Uma digitação só

O **ERP** (sistema integrado de gestão) põe as áreas sobre o **mesmo banco**. Registrou a venda, o resto acontece:

```sql rodar
CREATE TABLE estoque (produto TEXT PRIMARY KEY, qtd INTEGER CHECK (qtd >= 0), minimo INTEGER);
CREATE TABLE receber (cliente TEXT, valor REAL, vence TEXT);
CREATE TABLE comprar (produto TEXT);
CREATE TABLE venda (id INTEGER PRIMARY KEY, cliente TEXT, produto TEXT, qtd INTEGER, preco REAL);
CREATE TRIGGER ao_vender AFTER INSERT ON venda BEGIN
  UPDATE estoque SET qtd = qtd - new.qtd WHERE produto = new.produto;
  INSERT INTO receber VALUES (new.cliente, new.qtd * new.preco, date('2026-12-28', '+30 days'));
  INSERT INTO comprar SELECT produto FROM estoque WHERE produto = new.produto AND qtd < minimo;
END;
INSERT INTO estoque VALUES ('cadeira', 12, 10), ('mesa', 5, 2);
INSERT INTO venda (cliente, produto, qtd, preco) VALUES ('Escola Sol', 'cadeira', 4, 150);
SELECT * FROM estoque;
SELECT * FROM receber;
SELECT * FROM comprar;
```

Um `INSERT`, quatro áreas atualizadas. ERPs de verdade fazem isso no programa, e não em gatilhos, mas a ideia é a mesma.

## Os módulos

Finanças, contabilidade, fiscal, compras, estoque, produção, vendas, pessoas. Compra-se por partes. No Brasil, os nomes mais comuns são **TOTVS** e **SAP**; entre pequenas empresas, Omie, Bling e Conta Azul; em código aberto, o **Odoo**.

## Adaptar o quê?

A grande discussão de toda implantação: mudar o **sistema** para a empresa, ou a **empresa** para o sistema?

- **Parametrizar:** ligar opções que já existem. Bom.
- **Customizar:** programar por cima. Caro, e cada atualização vira um susto.

A regra prática: siga o padrão no que é igual em toda empresa (contas a pagar) e adapte só no que faz a sua empresa ser **diferente**.

```ordenar texto Uma implantação com chance de dar certo
Mapear como os processos funcionam hoje
Decidir quais vão mudar para seguir o padrão
Limpar e migrar os dados
Treinar quem vai usar, com casos reais
Rodar em paralelo com o antigo por um período curto
Virar a chave e dar apoio por perto nas primeiras semanas
```

## Por que tantas falham

As causas que se repetem: diretoria ausente, prazo irreal, dados sujos, pouco treinamento e customização demais. Quase nunca é a tecnologia. A frase que resume: **não é um projeto de TI, é um projeto da empresa que usa TI**.

## Integrar em vez de trocar

Às vezes, o melhor é **ligar** os sistemas que existem, por APIs ou por um barramento de integração. Mais barato no começo, com um custo: decidir qual é a **fonte da verdade** de cada dado. Se o endereço do cliente existe em dois, quem manda?

?? O gerente do depósito quer manter a planilha dele "só por garantia" depois do ERP. Qual é o problema?
== Em duas semanas, os números serão diferentes, e ninguém saberá qual vale.
== Descubra o que a planilha tem que o sistema não tem. Muitas vezes é uma informação que ninguém pediu na análise.

? A principal característica de um ERP é
+ um banco de dados comum às áreas da empresa
- funcionar só na nuvem
- substituir todos os funcionários
- ser gratuito
= A informação entra uma vez e vale para todos.
? Ligar uma opção que já existe no ERP é
+ parametrizar
- customizar o ERP
- migrar
- programar
= Customizar é escrever código por cima, o que encarece as atualizações.
? Uma causa frequente de fracasso na implantação de ERP é
+ falta de treinamento e dados sujos
- excesso de apoio da diretoria
- seguir o processo padrão do sistema
- implantar por partes
= Os problemas costumam ser de pessoas, dados e processo.

# Desenhar processos com BPMN
Pergunte a cinco pessoas como funciona o reembolso de viagem. Virão cinco respostas, e uma delas será "eu mando para a Márcia". Antes de automatizar, é preciso **enxergar** o processo.

## O que é um processo de negócio

Uma sequência de atividades que transforma algo e entrega valor a **alguém**. Ele atravessa setores, e é justo nas passagens de um para outro que se perde tempo.

A **gestão por processos** (BPM) é um ciclo: mapear como é (**as-is**), analisar, desenhar como deveria ser (**to-be**), implantar, medir, recomeçar.

## BPMN: os símbolos que bastam

```ligar Símbolos do BPMN
círculo fino = evento de início
círculo grosso = evento de fim
retângulo arredondado = tarefa
losango com X = só um caminho segue
losango com + = todos os caminhos seguem juntos
piscina = um participante, como a empresa ou o cliente
raia = quem faz, dentro da piscina
```

Setas **cheias** ligam tarefas da mesma piscina. Setas **tracejadas** são mensagens entre piscinas. Misturar as duas é o erro mais comum nas provas.

```texto
 Reembolso
+-----------+--------------------------------------------------+
| Viajante  | (o)->[Enviar notas]          [Corrigir]<---+     |
|           |           |                       |        |     |
+-----------+-----------|-----------------------|--------|-----+
| Chefe     |           +->[Conferir]<----------+        |     |
|           |                  |                         |     |
|           |                 <X>-- faltou nota ---------+     |
|           |                  | tudo certo                    |
+-----------+------------------|-------------------------------+
| Financeiro|                  +->[Pagar]->(O)                 |
+-----------+--------------------------------------------------+
```

## Medir antes de melhorar

```python rodar
# tarefa: minutos de trabalho, horas de espera antes dela
processo = [("Enviar notas", 15, 0), ("Conferir", 5, 72), ("Corrigir", 10, 24), ("Conferir de novo", 5, 72), ("Pagar", 3, 48)]
trabalho = sum(t for _, t, _ in processo)
espera = sum(e for _, _, e in processo) * 60
for nome, t, e in processo:
    print("%-17s trabalho %2d min  espera %3d h %s" % (nome, t, e, "." * (e // 6)))
print("trabalho: %d min, tempo total: %.1f dias" % (trabalho, (trabalho + espera) / 60 / 24))
print("aproveitamento: %.2f%%" % (100 * trabalho / (trabalho + espera)))
```

Trinta e oito minutos de trabalho em nove dias. Dar um computador mais rápido ao financeiro não mudaria nada. O que resolve é a **espera** e o **retrabalho**: um formulário que não aceita envio sem nota elimina duas linhas inteiras.

## Melhorar

Perguntas na ordem certa: dá para **eliminar** esta etapa? **Juntar** com outra? Fazer **ao mesmo tempo**? Só no fim: dá para **automatizar**?

Automatizar um processo ruim entrega o ruim mais rápido. É por isso que o desenho vem antes da compra do sistema, e que quem executa a tarefa todo dia precisa estar na sala quando ele é feito.

```classificar Que melhoria é esta?
Eliminar: tirar a assinatura que ninguém confere; não pedir um documento que a empresa já tem
Fazer junto: financeiro e estoque analisam em paralelo; a visita e o orçamento no mesmo dia
Automatizar: o sistema avisa quem está com a tarefa parada; a nota é lida pela câmera
```

?? O chefe aprova 100% dos reembolsos abaixo de R$ 50, sempre. O que o desenho *to-be* deveria trazer?
== Aprovação automática abaixo de R$ 50, com conferência por **amostra**.
== Uma decisão que sempre dá o mesmo resultado não é decisão, é espera.

? No BPMN, uma raia indica
+ quem é responsável pelas tarefas
- o tempo de cada tarefa
- o custo do processo
- um erro no fluxo
= Ela fica dentro da piscina, que é o participante.
? O mapeamento "as-is" mostra
+ como o processo é hoje
- como ele deveria ser
- quanto custa o sistema
- quem será demitido
= O desenho do futuro é o to-be.
? Um processo tem 40 minutos de trabalho e 9 dias de duração. Onde atacar?
+ Nas esperas entre as etapas
- Na velocidade de digitação dos pedidos
- No número de computadores
- Na cor do formulário
= Quase todo o tempo é de fila e retrabalho.

# Comércio e documentos eletrônicos
Às 23h de um domingo, você compra um cabo, paga com Pix, recebe a nota por e-mail e acompanha a entrega. Nenhuma pessoa apertou um botão do outro lado. O que aconteceu por trás?

## Os modelos

- **B2C:** empresa vende para pessoa. Loja virtual.
- **B2B:** empresa para empresa. Muito maior em valor, e quase invisível.
- **C2C:** pessoa para pessoa. OLX.
- **G2C / B2G:** com o governo. Imposto de renda, licitação eletrônica.
- **Marketplace:** um shopping de muitos vendedores, que cobra comissão.

```classificar Que modelo é?
B2C: comprar um tênis no site da marca; assinar um serviço de filmes
B2B: a padaria compra farinha do moinho; uma fábrica compra parafusos por um sistema
C2C: vender a bicicleta usada em um aplicativo
G2C: entregar a declaração do imposto de renda; emitir um documento digital
```

## Os caminhos do dinheiro

| Meio | Como funciona | Cuidados |
|---|---|---|
| Cartão | adquirente, bandeira, banco emissor; cai em dias | contestação (*chargeback*) |
| Pix | direto entre contas, em segundos, a qualquer hora | conferir o aviso no servidor, e não a foto do comprovante |
| Boleto | paga-se depois | parte nunca é paga; o estoque fica preso |

O Pix é do **Banco Central** e funciona 24 horas, todos os dias. Para uma loja, o importante é o **aviso automático**: o banco chama o seu sistema quando o dinheiro cai.

Nunca guarde o número do cartão no seu banco. Use um provedor, que devolve um **código** (*token*) no lugar. As regras de quem guarda cartão (PCI DSS) são pesadas de propósito.

## Nota fiscal eletrônica

A **NF-e** é um arquivo **XML**, assinado com o certificado digital da empresa e **autorizado** pela Secretaria da Fazenda antes de a mercadoria sair. O papel que acompanha, o DANFE, é só um resumo. O consumidor recebe a NFC-e.

```passos O caminho da nota
loja monta o XML com itens, impostos e CNPJ
> Cada campo tem regra: código do produto, alíquota, unidade.
---
assina com o certificado digital
> Prova quem emitiu e que nada foi mudado.
---
envia à Fazenda -> autorizada, com protocolo
> Ou rejeitada, com o código do erro. Sem autorização, não há nota.
---
mercadoria sai com o DANFE e a chave de 44 números
> Qualquer um consulta a chave no portal.
```

## Assinatura e certificado

A assinatura digital usa chaves públicas: garante **autoria** e **integridade**. No Brasil, a ICP-Brasil é a cadeia oficial de certificados. A lei 14.063 define três níveis: simples, avançada (como a do gov.br) e qualificada (com certificado ICP-Brasil).

## O que a lei pede da loja

O decreto do comércio eletrônico e o Código de Defesa do Consumidor exigem identificação da empresa (CNPJ, endereço), preço claro com frete, e o **direito de arrependimento**: 7 dias para devolver, sem explicar, em compra feita fora da loja física. E a LGPD vale para cada dado do cliente.

?? Um cliente manda a foto do comprovante de Pix e pede que liberem o produto. O vendedor deve confiar?
== Não. Fotos são fáceis de editar, e um Pix agendado também gera comprovante.
== Só vale o que o **banco** confirma ao sistema da loja.

? A nota fiscal eletrônica só vale depois de
+ autorizada pela Secretaria da Fazenda
- impressa em papel timbrado
- enviada por e-mail ao cliente
- paga pelo comprador
= O DANFE impresso é só uma representação.
? O prazo de arrependimento em compras pela internet é de
+ 7 dias
- 30 dias
- 24 horas
- 90 dias
= Está no Código de Defesa do Consumidor, para compras fora do estabelecimento.
? Uma indústria que compra peças de outra por um sistema é exemplo de
+ B2B
- B2C
- C2C
- G2C
= Empresa para empresa.

# Decidir com pesquisa operacional
Você tem 40 horas de máquina, 60 kg de plástico e dois produtos. Quantos de cada fazer para ganhar mais? Testar todas as combinações na cabeça não dá. **Pesquisa operacional** é a matemática de usar bem o que é limitado.

## Montar o modelo

Três perguntas viram três partes:

1. O que eu decido? **Variáveis**: x carrinhos, y robôs.
2. O que eu quero? **Função objetivo**: maior lucro.
3. O que me limita? **Restrições**.

$ maximizar 30x + 50y
$ 1x + 2y ≤ 40 (horas de máquina)
$ 3x + 2y ≤ 60 (kg de plástico)
$ x ≥ 0, y ≥ 0

Tudo aqui é **linear**: dobrou a produção, dobrou o gasto. Por isso o nome **programação linear**. "Programação" no sentido de planejar.

## A resposta está no canto

Desenhe as restrições. Elas cercam uma região, a das soluções **viáveis**. Um resultado bonito: o melhor ponto está sempre em um **vértice** dela.

```python rodar
for y in range(24, -1, -2):
    linha = "%2d " % y
    for x in range(0, 24):
        ok = x + 2 * y <= 40 and 3 * x + 2 * y <= 60
        linha += "." if ok else " "
    print(linha)
print("   " + "0         10        20")
cantos = [(0, 0), (20, 0), (10, 15), (0, 20)]
for x, y in cantos:
    print("vértice (%2d, %2d): lucro %d" % (x, y, 30 * x + 50 * y))
```

Dez carrinhos e quinze robôs: 1.050. Repare que fazer só robôs, que dão mais lucro cada um, rende menos.

O método **simplex**, de George Dantzig, caminha de vértice em vértice melhorando sempre. Resolve problemas com milhares de variáveis: escala de tripulação, mistura de ração, rotas.

## Quanto vale mais uma hora?

```python rodar
def melhor(horas, plastico):
    return max((30 * x + 50 * y, x, y) for x in range(0, 61) for y in range(0, 61) if x + 2 * y <= horas and 3 * x + 2 * y <= plastico)
base = melhor(40, 60)
print("hoje:            ", base)
print("4 horas a mais:  ", melhor(44, 60), "ganho", melhor(44, 60)[0] - base[0])
print("4 kg a mais:     ", melhor(40, 64), "ganho", melhor(40, 64)[0] - base[0])
```

Isso é o **preço-sombra**: quanto o lucro aumenta por unidade de um recurso. Quatro horas trazem 90, ou R$ 22,50 por hora; quatro quilos trazem só 10. Se a hora extra custa menos que R$ 22,50, contrate. O relatório do modelo já traz esse número.

## Outros problemas da família

```ligar Junte o problema ao seu nome
levar mercadoria de 3 depósitos a 10 lojas gastando menos = problema de transporte
dar cada tarefa a uma pessoa = problema de designação
escolher itens que cabem no caminhão = problema da mochila
visitar 20 cidades e voltar = caixeiro-viajante
quantos caixas abrir para a fila não passar de 5 minutos = teoria das filas
quando e quanto comprar = controle de estoque
```

Se a resposta precisa ser **inteira** (não dá para fazer 2,7 robôs), é programação inteira, bem mais difícil. Arredondar pode dar uma resposta inviável ou longe da melhor.

## Filas

$ uso = chegadas ÷ capacidade

Com um caixa que atende 12 por hora e 11 chegando, o uso é 92%, e a fila média passa de 10 pessoas. Um segundo caixa derruba a espera para quase nada. O custo do caixa parado compra a paciência do cliente.

?? O modelo disse para produzir zero carrinhos. O dono da loja discorda: "o carrinho traz o cliente que compra o robô". Quem está certo?
== O dono sabe algo que não está no modelo: um produto puxa o outro.
== Ponha isso na conta, como uma restrição (ao menos 5 carrinhos) ou no lucro. O modelo é tão bom quanto o que lhe contaram.

? Em um problema de programação linear, a solução ótima fica
+ em um vértice da região viável
- no centro da região
- fora da região viável
- sempre na origem
= Por isso o simplex só visita os vértices.
? O preço-sombra de um recurso indica
+ quanto o objetivo melhora com uma unidade a mais dele
- o preço de mercado do produto
- o custo total da produção
- o imposto sobre o recurso
= Ele diz até quanto vale pagar por mais daquele recurso.
? "Horas de máquina ≤ 40" é, no modelo,
+ uma restrição
- a função objetivo
- uma variável de decisão
- o resultado
= Ela limita o que se pode escolher.

# Arquitetura corporativa
A empresa tem 240 sistemas. Três fazem a mesma coisa. Um deles só o Alberto sabe mexer, e o Alberto se aposenta em junho. Alguém precisa ter o **mapa da cidade**.

## Quatro camadas

O modelo mais conhecido, o **TOGAF**, separa a empresa em quatro arquiteturas:

- **Negócio:** objetivos, processos, quem faz.
- **Dados:** que informações existem, e quem é dono de cada uma.
- **Aplicações:** que sistemas existem e como conversam.
- **Tecnologia:** servidores, redes, nuvem.

```classificar Em que camada está a pergunta?
Negócio: qual processo atende o cliente que quer devolver?; quem aprova uma compra?
Dados: onde está o endereço certo do cliente?; o que chamamos de "aluno ativo"?
Aplicações: que sistema emite o boleto?; se desligarmos o antigo, quem para?
Tecnologia: em que servidor roda o portal?; a versão do banco ainda recebe correções?
```

Lidas de cima para baixo, contam o porquê. De baixo para cima, contam o **impacto**: se este servidor cair, quais processos param?

```python rodar
usa = {"matrícula": ["portal"], "folha": ["rh"], "biblioteca": ["acervo"], "portal": ["srv1", "banco"], "rh": ["banco"], "acervo": ["srv2"]}
processos = ["matrícula", "folha", "biblioteca"]
def depende(x, alvo):
    return x == alvo or any(depende(y, alvo) for y in usa.get(x, []))
for alvo in ["banco", "srv1", "srv2"]:
    print("se cair", alvo, "->", [p for p in processos if depende(p, alvo)])
```

## O alinhamento

O tema mais repetido da área: a TI caminha para o mesmo lado que a empresa? Sinais de que não: a TI entrega no prazo o que ninguém usa; o negócio contrata sistemas escondido, a **TI invisível** (*shadow IT*).

A planilha secreta do setor é um pedido de socorro, e não um crime.

## Arquitetura da informação

Com o mesmo dado em cinco sistemas, é preciso decidir:

- **Dado mestre:** a versão oficial de cliente, produto, fornecedor.
- **Dono do dado:** a **área** responsável, e não a TI.
- **Glossário:** o que cada palavra quer dizer. "Aluno ativo" para o financeiro é quem paga; para a coordenação, quem assiste. Dois relatórios, dois números, uma briga.

## Do hoje ao amanhã

```ordenar texto O trabalho do arquiteto, em ciclo
Entender a estratégia da empresa
Desenhar como está hoje
Desenhar o alvo de daqui a três anos
Listar as diferenças
Ordenar as mudanças por valor e risco
Acompanhar e corrigir o mapa
```

Sistema antigo que funciona é chamado de **legado**. Trocar tudo de uma vez é o jeito mais conhecido de fracassar. O padrão do **estrangulador** (*strangler fig*) vai cercando: cada função nova nasce fora, e a antiga perde pedaços até poder ser desligada.

## Medida justa

Arquitetura de 300 páginas que ninguém consulta é decoração. O mapa útil cabe em uma parede, tem data e é corrigido quando muda.

?? A diretoria quer desligar um sistema antigo "que ninguém usa mais". Como confirmar?
== Veja os registros de acesso de **um ano inteiro**. Há sistemas usados só em janeiro, na declaração anual.
== Depois, desligue por um tempo sem apagar, com o telefone por perto.

? Na arquitetura corporativa, "quem é dono do cadastro de clientes?" pertence à camada de
+ dados
- tecnologia
- redes
- aplicações
= E o dono deve ser uma área do negócio.
? Shadow IT é
+ tecnologia usada pelas áreas sem o conhecimento da TI
- o modo escuro dos sistemas
- um ataque à rede
- a cópia de segurança noturna
= Costuma indicar uma necessidade que não foi atendida.
? O padrão estrangulador serve para
+ substituir um sistema antigo aos poucos
- desligar tudo em uma única noite
- limitar o uso da internet
- comprimir o banco de dados
= Cada parte migrada reduz o antigo até ele poder ser desligado.

# Sistemas que decidem e aprendem
O banco responde ao pedido de cartão em três segundos. Nenhum gerente leu. Quem decidiu, com que critério, e quem responde se estiver errado?

## Da regra ao modelo

- **Sistema especialista:** regras escritas por gente. "Se atrasou 3 vezes, recusa." Explica cada decisão.
- **Modelo aprendido:** encontra padrões em milhares de casos. Acerta mais e explica menos.
- **Automação de processos** (RPA): um robô de software que clica nas telas como uma pessoa. Bom para ligar sistemas antigos sem API; frágil quando a tela muda.

```python rodar
regras = [
    ("atrasos > 2", lambda c: c["atrasos"] > 2, "recusar"),
    ("renda baixa para o limite", lambda c: c["pedido"] > c["renda"] * 2, "analisar"),
    ("cliente antigo e em dia", lambda c: c["anos"] >= 2 and c["atrasos"] == 0, "aprovar"),
]
def decidir(c):
    for nome, vale, saida in regras:
        if vale(c):
            return saida, nome
    return "analisar", "nenhuma regra se aplicou"
for c in [{"atrasos": 0, "renda": 3000, "pedido": 2000, "anos": 5}, {"atrasos": 3, "renda": 9000, "pedido": 500, "anos": 9}, {"atrasos": 0, "renda": 1500, "pedido": 5000, "anos": 3}, {"atrasos": 1, "renda": 3000, "pedido": 900, "anos": 1}]:
    print("%-9s porque: %s" % decidir(c))
```

A segunda coluna, o **porquê**, é o que falta em muito sistema moderno.

## O direito de saber

A LGPD dá à pessoa o direito de pedir **revisão** de decisões tomadas só por tratamento automatizado que afetem seus interesses, como crédito e perfil profissional, e informações sobre os critérios. Guarde os dados usados, a versão do modelo e o motivo. Sem isso, não há como responder.

## O passado copiado

Um modelo de contratação aprende com quem foi contratado antes. Se antes só contratavam de um grupo, ele aprende a preferência como se fosse mérito. Tirar a coluna "sexo" não basta: o bairro, o esporte e a escola contam a mesma história.

```classificar Onde a pessoa precisa continuar no comando?
Pode ser automático: sugerir o próximo filme; separar e-mails de propaganda; repor o estoque mínimo
Precisa de gente: negar um tratamento médico; reprovar alguém em uma vaga; bloquear a conta de quem recebe benefício
```

A pergunta que decide: **qual é o estrago se errar, e dá para desfazer?**

## Gestão do conhecimento

Nem tudo que a empresa sabe está em banco. O **conhecimento explícito** está escrito. O **tácito** está na cabeça e nas mãos: como o Alberto sabe, pelo barulho, que a máquina vai parar. Os autores Nonaka e Takeuchi descreveram como um vira o outro: conversar, escrever, combinar, praticar.

```ligar As quatro conversões do conhecimento
socialização = aprender vendo a pessoa fazer
externalização = pôr no papel o que se sabe de cabeça
combinação = juntar dois manuais em um novo
internalização = praticar o manual até virar hábito
```

Uma base interna de respostas, hoje muitas vezes com IA por cima, é útil **se** alguém cuida dela. Resposta velha é pior que nenhuma.

?? Um robô de RPA preenche 500 pedidos por dia no sistema antigo. Numa segunda, a tela ganhou um campo novo, e ele digitou tudo deslocado. Como evitar?
== O robô deve **conferir** antes de enviar: o rótulo do campo é o esperado? E parar na dúvida, avisando alguém.
== RPA é uma ponte provisória. Onde der, use uma API.

? Uma vantagem do sistema de regras sobre um modelo aprendido é
+ explicar com clareza cada decisão
- acertar sempre mais
- dispensar pessoas para escrever as regras
- funcionar sem dados do caso
= Sabe-se exatamente qual regra foi aplicada.
? Tirar a coluna "sexo" dos dados garante uma decisão justa?
+ Não, outros dados podem carregar a mesma informação
- Sim, sempre
- Sim, se houver muitos dados
- Não, porque a coluna é obrigatória
= Bairro, escola ou hobby podem servir de substitutos.
? O conhecimento que está na experiência da pessoa e é difícil de escrever chama-se
+ tácito
- explícito
- digital
- estruturado
= Ele se passa principalmente pela convivência e pela prática.

# Projeto: consultoria para a papelaria
Dona Célia tem uma papelaria com três funcionários. Vende bem em fevereiro, sofre em junho, e o caderno de fiado sumiu na semana passada. Ela pergunta: "Que sistema eu compro?" Você já sabe que a resposta não começa por aí.

## 1. Diagnóstico

Converse, observe um dia de movimento e desenhe o processo da venda. O que apareceu:

- 20 minutos por dia procurando preço;
- faltam produtos em fevereiro e sobram em junho;
- fiado no caderno, cerca de R$ 4 mil, sem saber de quem é o atraso;
- a nota fiscal é feita uma vez por semana pelo contador.

## 2. Achar os produtos que importam

A **curva ABC**: poucos itens fazem quase todo o faturamento.

```python rodar
vendas = {"mochila": 9800, "caderno": 7600, "tinta de impressora": 4100, "caneta": 1500, "papel A4": 1400, "cola": 420, "régua": 260, "clipe": 180, "adesivo": 140, "borracha": 100}
total, acumulado = sum(vendas.values()), 0
for nome, v in sorted(vendas.items(), key=lambda x: -x[1]):
    antes = 100 * acumulado / total
    acumulado += v
    classe = "A" if antes < 80 else "B" if antes < 95 else "C"
    print("%s %-20s %5d  %3.0f%% acumulado" % (classe, nome, v, 100 * acumulado / total))
```

Três produtos somam mais de 80%. O cuidado fino de estoque começa neles. Para o clipe, basta comprar uma caixa grande.

## 3. Quando repor

$ ponto de pedido = venda por dia × dias de entrega + reserva

```python rodar
for nome, por_dia, entrega, reserva in [("caderno em fevereiro", 25, 6, 50), ("caderno em junho", 3, 6, 6), ("mochila em fevereiro", 6, 10, 20)]:
    print("%-22s pedir quando restarem %d" % (nome, por_dia * entrega + reserva))
```

O número muda com a **época**. É isso que a experiência de Dona Célia sabia e nunca tinha escrito.

## 4. A proposta

```ordenar texto Uma proposta em ondas, começando pelo que mais dói
Cadastrar os 200 produtos que mais vendem, com código de barras
Passar o fiado para um cadastro com data e aviso de cobrança
Emitir a nota do consumidor na hora da venda
Usar o ponto de pedido nos produtos da classe A
Olhar o painel mensal: vendas, estoque parado e fiado
Pensar em vender pela internet
```

Um sistema pronto de mensalidade baixa atende as cinco primeiras. **Não** é caso de programar do zero. Dizer isso é parte de ser um bom profissional.

## 5. Riscos

```classificar Risco e resposta
Pessoas: a funcionária mais antiga não gosta de computador; ninguém registra quando a fila cresce
Dados: 40 produtos com nome repetido; preços diferentes na etiqueta e no caderno
Negócio: a internet cai em dia de movimento; fevereiro está chegando e não é hora de trocar tudo
```

O último é o mais importante. Comece em **março**.

## 6. Medir se valeu

Escolha antes: tempo para achar um preço (20 minutos por dia para 2), fiado vencido (de "não sei" para menos de R$ 800), faltas dos dez itens principais em fevereiro (de 6 para 1). Sem medida combinada, em seis meses a conversa será sobre gosto.

?? Um vendedor oferece a Dona Célia um ERP completo, com módulo de produção e folha, por dez vezes o preço. "Assim a senhora já fica preparada para crescer." O que você diria?
== Ela pagaria todo mês por módulos que não usa, e a complexidade atrapalharia quem vende.
== Pergunte: o sistema simples **exporta os dados**? Se sim, trocar depois é possível, e crescer não é problema.

? Na curva ABC, os itens da classe A são
+ poucos e responsáveis pela maior parte do valor
- os mais baratos
- os que vencem primeiro
- os que começam com a letra A
= Eles merecem o controle mais cuidadoso.
? O estoque vende 10 unidades por dia, a entrega demora 5 dias e a reserva é de 15. O ponto de pedido é
+ 65
- 50
- 25
- 150
= 10 × 5 + 15.
? Por que não implantar o sistema em fevereiro, no caso da papelaria?
+ Porque é o pico de vendas, e qualquer tropeço sai caro
- Porque os sistemas não funcionam no verão
- Porque o mês tem 28 dias
- Porque a lei não permite
= Escolher a hora é parte do plano.
