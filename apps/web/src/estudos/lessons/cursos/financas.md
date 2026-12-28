mercado: Quem entende de sistemas e de finanças ao mesmo tempo é raro: há vagas em bancos, fintechs, ERPs e consultorias. E todo profissional de tecnologia, mais cedo ou mais tarde, precisa defender um orçamento ou decidir o preço do próprio trabalho.
referencias:
- Gregory Mankiw. **Introdução à economia**. O livro-texto mais usado do mundo.
- Samy Dana e Marcos Cordeiro Pires. **10x sem juros**. Leve, sobre decisões do dia a dia.
- José Carlos Marion. **Contabilidade básica**. Direto, para quem não é da área.
- [Banco Central: Cidadania financeira](https://www.bcb.gov.br/cidadaniafinanceira). Cursos gratuitos.
- [Calculadora do Cidadão](https://www3.bcb.gov.br/CALCIDADAO/publico/exibirFormCorrecaoValores.do?method=exibirFormCorrecaoValores). Correção por índices e parcelas, do Banco Central.

# Escolher é abrir mão
Você tem um sábado livre. Pode ganhar R$ 200 em um serviço, estudar para a prova ou dormir. Se estudar, quanto custou? Os R$ 200 que deixaram de entrar. Economia é o estudo dessas escolhas.

## Escassez e custo de oportunidade

Os recursos são limitados: tempo, dinheiro, gente. Escolher uma coisa é abrir mão de outra. O **custo de oportunidade** é o valor da **melhor** alternativa que ficou para trás.

Um servidor velho "de graça", porque já está pago, tem custo: o espaço, a energia e a hora de quem cuida dele poderiam estar em outro lugar.

## Custo afundado

O que já foi gasto e não volta **não deve** pesar na decisão. A equipe gastou seis meses em um módulo que ninguém quer. "Já investimos tanto!" não é motivo para gastar mais dois. A pergunta certa olha para a frente: daqui em diante, vale a pena?

```classificar Pesa ou não na decisão de continuar o projeto?
Deve pesar: quanto falta gastar; quanto ele vai render depois de pronto; o que a equipe faria no lugar dele
Não deve pesar: o que já foi gasto; o orgulho de quem começou; os meses que já se passaram
```

## Pensar na margem

Decisões boas comparam o **próximo** passo. Vale contratar mais um atendente? Não importa a média dos dez atuais, e sim quanto o décimo primeiro acrescenta.

```python rodar
# vendas por dia conforme o número de atendentes
vendas = [0, 40, 75, 104, 126, 141, 150, 154, 155]
ganho_por_venda, diaria = 8, 120
for n in range(1, len(vendas)):
    extra = (vendas[n] - vendas[n - 1]) * ganho_por_venda
    print("%dº atendente traz R$ %3d e custa R$ %d -> %s" % (n, extra, diaria, "vale" if extra > diaria else "não vale" if extra < diaria else "tanto faz"))
```

Cada atendente a mais acrescenta menos que o anterior: são os **rendimentos decrescentes**. O quinto empata; o sexto dá prejuízo, embora a loja venda mais com ele.

## Incentivos

Pessoas respondem a incentivos, nem sempre como se espera. Conta-se que, na Índia colonial, pagaram por cobra morta para acabar com elas, e as pessoas passaram a **criar** cobras. A história pode ser lenda; o efeito, não. Uma empresa que paga por defeito corrigido vai encontrar cada vez mais defeitos.

## Micro e macro

- **Microeconomia:** pessoas, empresas, preços.
- **Macroeconomia:** o país. Crescimento (PIB), inflação, desemprego, juros.

Para a TI, a segunda chega pelo dólar (nuvem e licenças) e pelos juros (que decidem se há dinheiro para projetos novos).

?? Você comprou o ingresso por R$ 80. No dia, está doente e com chuva. Um amigo diz: "vai, já pagou!". Ele está certo?
== Os R$ 80 se foram nos dois casos. Eles não ajudam a decidir.
== A pergunta é: **hoje**, prefiro ir ou ficar em casa? Se ingresso fosse de graça e a resposta for "ficar", fique.

? O custo de oportunidade de uma escolha é
+ o valor da melhor alternativa deixada de lado
- a soma de todas as alternativas
- o dinheiro já gasto
- o preço com desconto
= Só a melhor conta, porque você só poderia ter feito uma.
? "Já gastamos R$ 50 mil, não dá para parar agora" é o erro do
+ custo afundado
- custo variável
- rendimento decrescente
- custo fixo
= Dinheiro que não volta não deve decidir o futuro.
? O sexto atendente acrescenta R$ 72 por dia e custa R$ 120. A loja deve
+ não contratá-lo, mesmo que venda mais com ele
- contratá-lo, porque as vendas sobem
- demitir os outros cinco
- olhar só a média de vendas
= Na margem, ele custa mais do que traz.

# Oferta, demanda e preço
Em março de 2020, um frasco de álcool em gel de R$ 8 passou a R$ 40. O frasco era o mesmo. O que mudou foi quem queria comprar.

## As duas curvas

- **Demanda:** preço sobe, as pessoas compram **menos**.
- **Oferta:** preço sobe, mais gente quer **vender**.

Onde se cruzam, sobra e falta se acertam: é o **equilíbrio**.

```python rodar
demanda = lambda p: max(0, 100 - 4 * p)
oferta = lambda p: max(0, 6 * p - 20)
for p in range(4, 21, 2):
    d, o = demanda(p), oferta(p)
    situacao = "falta %d" % (d - o) if d > o else "sobra %d" % (o - d) if o > d else "EQUILÍBRIO"
    print("R$ %2d  querem %3d  oferecem %3d  %s" % (p, d, o, situacao))
```

Troque `100` por `150` na demanda (chegou uma pandemia) e veja o novo equilíbrio.

## Andar na curva ou mudar a curva

O preço caiu, e vendi mais: andei **na** curva. Um influenciador elogiou, e vendi mais **pelo mesmo preço**: a curva inteira se deslocou. Renda, gosto, preço de concorrentes e expectativa deslocam.

```ligar O que cada acontecimento faz?
o concorrente dobrou o preço = a procura pelo meu produto aumenta
nova máquina produz pela metade do custo = a oferta aumenta
a renda das famílias caiu = a procura por supérfluos diminui
o frete dos componentes disparou = a oferta diminui
```

## Elasticidade

O quanto a quantidade reage ao preço:

$ elasticidade = variação % da quantidade ÷ variação % do preço

- **Inelástica** (reage pouco): remédio, sal, o sistema do qual a empresa depende.
- **Elástica** (reage muito): o que tem substituto fácil, como um aplicativo entre vinte iguais.

```python rodar
def simular(nome, preco, vendas, elasticidade, aumento=0.10):
    antes = preco * vendas
    novas = vendas * (1 - elasticidade * aumento)
    depois = preco * (1 + aumento) * novas
    print("%-22s receita de %6.0f para %6.0f (%+.1f%%)" % (nome, antes, depois, 100 * (depois / antes - 1)))
simular("remédio (0,2)", 50, 1000, 0.2)
simular("lanche (1,0)", 15, 1000, 1.0)
simular("app com rivais (2,5)", 20, 1000, 2.5)
```

O mesmo aumento de 10% enriquece um e afunda o outro. Antes de mexer no preço, pergunte: **para onde meu cliente iria?**

## Preço de software

Produzir a segunda cópia de um programa custa quase nada. Por isso o preço não vem do custo, vem do **valor** para o cliente. Daí os planos: grátis, estudante, profissional. É a mesma coisa vendida a quem pode pagar preços diferentes.

E há o **efeito de rede**: cada usuário novo torna o produto melhor para os outros. É o que faz um aplicativo de mensagens dominar o país inteiro.

## Estruturas de mercado

```classificar Que tipo de mercado?
Concorrência forte: feirantes de tomate; entregadores do mesmo aplicativo
Oligopólio (poucos grandes): operadoras de celular; grandes provedores de nuvem
Monopólio (um só): a rede de água da cidade; o dono de uma patente única
```

?? Uma escola de programação baixou a mensalidade de R$ 200 para R$ 160 e passou de 100 para 115 alunos. Foi bom?
== A receita foi de 20.000 para 18.400. E 15 alunos a mais dão mais trabalho.
== A procura era inelástica: preço 20% menor trouxe só 15% de alunos. Talvez o motivo de não se matricularem fosse outro.

? Quando a quantidade procurada é maior que a oferecida, o preço tende a
+ subir
- cair
- ficar parado
- zerar
= Há falta, e os compradores disputam.
? Um produto com demanda inelástica teve aumento de preço. A receita tende a
+ aumentar
- diminuir
- zerar
- ficar igual
= A quantidade cai proporcionalmente menos que o preço sobe.
? O efeito de rede acontece quando
+ cada novo usuário aumenta o valor para os demais
- a internet fica lenta com muita gente
- o preço cai todo mês
- a empresa abre filiais
= Mensageiros e redes sociais são os exemplos clássicos.

# Juros: o preço do tempo
R$ 1.000 hoje ou R$ 1.000 daqui a um ano? Hoje, claro. Quanto precisaria ser daqui a um ano para você ficar em dúvida? A sua resposta é a sua **taxa de juros**.

## Simples e compostos

No **simples**, o juro é sempre sobre o valor inicial. No **composto**, sobre tudo que já acumulou: juro sobre juro. É o que se usa em quase tudo.

$ simples: M = C × (1 + i × n)
$ compostos: M = C × (1 + i)ⁿ

```python rodar
c, i = 1000, 0.02        # 2% ao mês
print("meses  simples  compostos")
for n in [1, 6, 12, 24, 60, 120]:
    print("%5d %8.0f %9.0f" % (n, c * (1 + i * n), c * (1 + i) ** n))
```

No primeiro mês, iguais. Em dez anos, três vezes maior. Agora ponha `i = 0.12`, um juro comum no rotativo do cartão, e olhe a linha de 24 meses. A dívida de mil reais vira mais de quinze mil.

Um atalho: divida 72 pela taxa, em porcento, para saber em quanto tempo **dobra**. A 2% ao mês, 36 meses.

## Taxas que enganam

1% ao mês **não** é 12% ao ano. É 12,68%:

$ (1 + 0,01)¹² − 1 = 0,1268

```python rodar
def ano(mes): return (1 + mes) ** 12 - 1
def mes(ano): return (1 + ano) ** (1 / 12) - 1
for m in [0.01, 0.02, 0.05, 0.12]:
    print("%4.1f%% ao mês = %6.1f%% ao ano" % (m * 100, ano(m) * 100))
print("15%% ao ano = %.2f%% ao mês, e não 1,25%%" % (mes(0.15) * 100))
```

O **CET** (custo efetivo total) junta juros, tarifas e seguros. É ele que se compara entre empréstimos, e a lei obriga a mostrar.

## Trazer para hoje

Se o dinheiro cresce para a frente, encolhe para trás. O **valor presente** de R$ 1.331 daqui a 3 anos, a 10% ao ano:

$ VP = 1331 ÷ 1,10³ = 1000

## Parcelas

```python rodar
def parcela(valor, i, n):
    return valor * i / (1 - (1 + i) ** -n)
valor, i, n = 3000, 0.03, 12
p = parcela(valor, i, n)
print("12 x R$ %.2f = R$ %.2f" % (p, p * n))
saldo = valor
for m in range(1, 13):
    juro = saldo * i
    saldo -= p - juro
    if m in (1, 2, 6, 12): print("mês %2d: juros %5.2f, amortiza %6.2f, resta %7.2f" % (m, juro, p - juro, abs(saldo)))
```

É a **tabela Price**: parcela fixa, com muito juro no começo. No sistema **SAC**, a amortização é fixa, a parcela começa maior e vai caindo, e o total de juros é menor.

"12 vezes sem juros ou 10% de desconto à vista": então há juros. Eles estão no preço.

## Inflação

Se o dinheiro rende 10% e os preços sobem 6%, o **ganho real** não é 4%:

$ real = 1,10 ÷ 1,06 − 1 = 3,77%

No Brasil, o índice oficial é o **IPCA**, e a taxa básica é a **Selic**, definida pelo Banco Central.

```completar texto Complete
Juro calculado também sobre juros anteriores: {{composto|compostos}}
Custo total de um empréstimo, com tarifas: {{CET}}
Índice oficial de inflação do Brasil: {{IPCA}}
Taxa básica de juros do país: {{Selic}}
```

?? Uma loja oferece um notebook por R$ 3.600 em 12 vezes "sem juros" ou R$ 3.240 à vista. Você tem o dinheiro, que rende 1% ao mês. O que é melhor?
== Pagar à vista poupa R$ 360, 10%. Guardar os R$ 3.240 e ir pagando R$ 300 por mês renderia bem menos que isso, porque o saldo diminui todo mês.
== À vista. O juro escondido nas parcelas passa de 1% ao mês.

? R$ 1.000 a 10% ao ano, em juros compostos, viram em 2 anos
+ R$ 1.210
- R$ 1.200
- R$ 1.100
- R$ 1.020
= 1000 × 1,1². Os 10 reais a mais são o juro sobre o juro.
? Uma taxa de 1% ao mês equivale, ao ano, a
+ 12,68%
- 12%
- 10%
- 13,5%
= (1,01)¹² − 1, porque os juros se acumulam.
? Um investimento rendeu 8% em um ano com inflação de 8%. O ganho real foi
+ zero
- 16%
- 8%
- 64%
= Compra-se exatamente o mesmo que antes.

# Contabilidade: a foto e o filme
O dono da lanchonete diz que vende muito, e não sabe para onde vai o dinheiro. A contabilidade existe há mais de 500 anos para responder a isso. Ela tem uma **foto** e um **filme**.

## A foto: balanço patrimonial

Em um dia, o que a empresa tem e a quem deve:

$ ativo = passivo + patrimônio líquido

- **Ativo:** bens e direitos. Dinheiro, estoque, computadores, valores a receber.
- **Passivo:** obrigações. Fornecedores, empréstimos, salários a pagar.
- **Patrimônio líquido:** o que é dos sócios.

Os dois lados são **sempre** iguais, porque tudo que a empresa tem veio de algum lugar.

```classificar Ativo, passivo ou patrimônio líquido?
Ativo: dinheiro no banco; estoque de peças; o que os clientes ainda vão pagar; os computadores
Passivo: empréstimo no banco; conta de luz que vence dia 10; imposto a pagar
Patrimônio líquido: capital que os sócios puseram; lucro que ficou na empresa
```

## Partidas dobradas

Cada fato mexe em **dois** lugares. O débito de um é o crédito do outro:

```python rodar
contas = {}
def lancar(historico, debita, credita, valor):
    contas[debita] = contas.get(debita, 0) + valor
    contas[credita] = contas.get(credita, 0) - valor
    print("%-34s D %-12s C %-12s %6d" % (historico, debita, credita, valor))
lancar("sócios abrem a empresa", "caixa", "capital", 10000)
lancar("compra de estoque a prazo", "estoque", "fornecedores", 4000)
lancar("computador à vista", "equipamento", "caixa", 3000)
lancar("venda a prazo", "clientes", "receita", 5000)
lancar("custo do que foi vendido", "custo", "estoque", 2500)
lancar("paga parte do fornecedor", "fornecedores", "caixa", 1500)
print("soma de tudo:", sum(contas.values()), "<- tem que dar zero")
for c in ["caixa", "clientes", "estoque", "equipamento", "fornecedores", "capital", "receita", "custo"]:
    print("  %-13s %6d" % (c, contas[c]))
```

É a primeira técnica de detecção de erros da história: se a soma não der zero, algo foi lançado errado. Bancos digitais funcionam assim por dentro até hoje.

## O filme: DRE

A **demonstração do resultado** conta um período:

```ordenar texto A DRE, de cima para baixo
Receita bruta das vendas
Impostos sobre as vendas e devoluções
Custo do que foi vendido
Lucro bruto
Despesas com pessoal, aluguel e divulgação
Resultado operacional
Juros pagos e recebidos
Imposto sobre o lucro
Lucro líquido
```

## Competência e caixa

Vendi em março para receber em maio. A venda é de **março** pelo regime de **competência**, que mostra se o negócio dá lucro. O dinheiro é de **maio** no **fluxo de caixa**, que mostra se dá para pagar o aluguel.

Empresas com lucro quebram por falta de caixa. É a causa mais triste, porque o negócio era bom.

## Depreciação

Um servidor de R$ 12.000 que dura 5 anos não é despesa de um mês só. Reparte-se: R$ 2.400 por ano. O dinheiro já saiu; a depreciação distribui o **custo** pelo tempo de uso.

?? A empresa comprou R$ 50 mil em estoque à vista. O lucro do mês caiu R$ 50 mil?
== Não. Trocou um ativo (dinheiro) por outro (estoque). Só vira custo quando é **vendido**.
== O caixa, sim, caiu R$ 50 mil. Por isso se olham os dois relatórios.

? A equação fundamental da contabilidade é
+ ativo = passivo + patrimônio líquido
- ativo + passivo = lucro
- receita = despesa
- lucro = caixa − estoque
= Tudo que a empresa tem veio de terceiros ou dos sócios.
? Uma venda feita em março e recebida em maio aparece no resultado, pelo regime de competência, em
+ março
- maio
- abril
- nos dois meses
= Vale o momento em que a venda aconteceu.
? Uma empresa lucrativa pode quebrar porque
+ faltou dinheiro em caixa para pagar as contas na data
- o ativo é igual ao passivo mais o patrimônio
- a depreciação levou o dinheiro
- o lucro é proibido
= Lucro no papel não paga boleto.

# Fluxo de caixa e capital de giro
Você ganhou o maior contrato da sua vida: R$ 60 mil. Começa amanhã, paga a equipe todo mês e recebe tudo daqui a 90 dias. Parabéns. Você pode quebrar em 60.

## O caminho do dinheiro

```python rodar
saldo = 8000
entradas = [2000, 2000, 2000, 62000, 2000]
saidas = [14000, 14000, 14000, 5000, 5000]
print("mês  entra   sai   saldo")
for m, (e, s) in enumerate(zip(entradas, saidas), 1):
    saldo += e - s
    print("%3d %6d %5d %7d %s" % (m, e, s, saldo, "<- NÃO PAGA" if saldo < 0 else ""))
print("o contrato deu lucro:", 60000 - 27000)
```

O contrato é ótimo, e o caixa fica negativo já no primeiro mês. Alternativas: pedir uma **entrada**, receber por **etapas**, ou ter um empréstimo combinado **antes**.

## Capital de giro

É o dinheiro que fica preso rodando: estoque parado e vendas a receber, menos o que os fornecedores deixam pagar depois.

$ ciclo de caixa = dias em estoque + dias para receber − dias para pagar

```python rodar
def ciclo(nome, estoque, receber, pagar, custo_dia):
    dias = estoque + receber - pagar
    print("%-24s %4d dias, prende R$ %d" % (nome, dias, max(0, dias) * custo_dia))
ciclo("loja de peças", 45, 30, 30, 800)
ciclo("mesma loja, melhor", 30, 15, 45, 800)
ciclo("supermercado", 15, 3, 45, 800)
ciclo("assinatura paga adiantada", 0, -30, 30, 800)
```

A mesma loja libera R$ 36 mil só mudando prazos, sem vender um item a mais. O supermercado e a assinatura têm ciclo **negativo**: recebem antes de pagar. O cliente e o fornecedor financiam o crescimento.

## Reservas

Uma empresa pequena prudente guarda de três a seis meses de custos fixos. Uma pessoa também: a reserva de emergência fica em algo seguro e que se saca no mesmo dia.

```classificar Melhora ou piora o caixa agora?
Melhora: cobrar metade na assinatura do contrato; vender o estoque parado com desconto; combinar 45 dias com o fornecedor
Piora: dar 60 dias para o cliente pagar; comprar estoque para o ano todo; pagar adiantado sem desconto
```

## Projetar

Quem olha só o saldo de hoje descobre o problema tarde demais. Um fluxo projetado de 13 semanas, atualizado toda segunda, cabe em uma planilha: o que entra, o que sai, quando. Ponha as entradas com pessimismo (cliente atrasa) e as saídas com realismo.

## Separar as contas

O erro número um do pequeno negócio: a conta da empresa paga o supermercado da família. Combine um **pró-labore**, um salário fixo dos sócios, e trate o resto como dinheiro da empresa.

?? Para fechar uma venda grande, o cliente pede 120 dias. O que você pode oferecer sem perder o negócio?
== Desconto para pagar antes, entrada de 30%, ou entrega por etapas com pagamento em cada uma.
== Se aceitar os 120, ponha no preço o custo desse dinheiro. Quatro meses de prazo **são** um empréstimo.

? O estoque fica 40 dias, o cliente paga em 30 e o fornecedor aceita 20. O ciclo de caixa é de
+ 50 dias
- 90 dias
- 10 dias
- 30 dias
= 40 + 30 − 20.
? Um negócio que recebe antes de pagar os fornecedores tem ciclo de caixa
+ negativo, e o crescimento se financia
- positivo, e precisa de empréstimos todo mês
- nulo, sempre
- impossível
= É o caso de assinaturas pagas adiantado.
? O pró-labore existe para
+ separar o dinheiro dos sócios do dinheiro da empresa
- pagar os impostos da loja
- comprar estoque
- substituir o lucro
= Sem ele, não se sabe se o negócio dá lucro.

# Custos e formação de preço
"Quanto você cobra por um site?" Você chuta R$ 800. Trabalha 60 horas. Ganhou R$ 13 por hora, antes do imposto. Preço chutado quase sempre é prejuízo com cara de cliente.

## Fixos e variáveis

- **Fixo:** existe mesmo sem vender. Aluguel, internet, salário.
- **Variável:** cresce com cada unidade. Matéria-prima, comissão, taxa do cartão, frete.

```classificar Fixo ou variável?
Fixo: aluguel da sala; mensalidade do sistema; salário da recepcionista
Variável: embalagem de cada produto; taxa do cartão; comissão do vendedor; servidor cobrado por uso
```

## Margem de contribuição

O que cada venda deixa para pagar os fixos:

$ margem = preço − custos variáveis
$ ponto de equilíbrio = custos fixos ÷ margem

```python rodar
preco, variavel, fixo = 50, 30, 6000
margem = preco - variavel
print("margem: R$ %d por unidade" % margem)
print("equilíbrio: %d unidades por mês" % (fixo // margem))
for q in [100, 200, 300, 400, 500]:
    lucro = q * margem - fixo
    print("%4d vendidas: %+6d %s" % (q, lucro, ("+" if lucro > 0 else "-") * (abs(lucro) // 400)))
print("com 10%% de desconto, o equilíbrio sobe para %d" % (fixo / (preco * 0.9 - variavel)))
```

Um desconto de 10% no preço tirou **25%** da margem, e agora é preciso vender um terço a mais só para empatar. O desconto não sai da receita, sai do **lucro**.

## Quanto vale a sua hora

```python rodar
quero_por_mes = 4000
impostos = 0.10
custos = 600                      # internet, luz, programas, contador
horas_vendidas = 4.5 * 20         # das 8 horas, só umas 4,5 são pagas pelo cliente
meses = 11                        # férias também existem
hora = (quero_por_mes * 12 / meses + custos) / (1 - impostos) / horas_vendidas
print("cobre pelo menos R$ %.0f por hora" % hora)
print("um site de 60 horas: R$ %.0f" % (hora * 60))
```

O erro mais comum é dividir o salário por 160 horas. Procurar cliente, fazer proposta, responder e estudar também tomam tempo, e ninguém paga por eles diretamente.

## Três formas de chegar ao preço

- **Pelo custo:** custo mais uma margem. É o **piso**.
- **Pelo mercado:** quanto os outros cobram. É a **referência**.
- **Pelo valor:** quanto o cliente ganha com aquilo. É o **teto**.

Um sistema que economiza R$ 5.000 por mês pode custar R$ 15.000, mesmo que leve três semanas.

## Margem não é marcação

Comprou por 60, vendeu por 100. A **marcação** (*markup*) sobre o custo é de 67%. A **margem** sobre o preço é de 40%. Quem quer margem de 40% e soma 40% ao custo cobra 84 e fica com 29%.

```completar texto Complete com um custo de 60 e um preço de 100
Lucro em reais: {{40}}
Margem sobre o preço, em porcento: {{40|40%}}
Para ter margem de 50%, o preço deveria ser {{120}}
```

?? Um cliente paga R$ 35 por um produto cujo custo total, com a parte dos fixos, é R$ 38. O custo variável é R$ 30. Aceita?
== Se há capacidade parada e isso não derruba o preço dos outros clientes, sim, **desta vez**: cada unidade deixa R$ 5 para ajudar nos fixos.
== Como regra, não. Se todos pagarem 35, os fixos não se pagam.

? Preço 80, custo variável 50, custos fixos 9.000. O ponto de equilíbrio é
+ 300 unidades
- 180 unidades
- 112 unidades
- 900 unidades
= 9.000 ÷ (80 − 50).
? Um produto custa 60 e é vendido por 100. A margem sobre o preço é
+ 40%
- 67%
- 60%
- 160%
= 40 ÷ 100. O 67% é a marcação sobre o custo.
? Um desconto de 10% em um produto com margem de 40% sobre o preço reduz o ganho por unidade em
+ 25%
- 10%
- 40%
- 4%
= De 40 para 30 em cada 100 de preço.

# Vale a pena investir?
Trocar os servidores custa R$ 100 mil e economiza R$ 35 mil por ano. Fazer ou não? Quem responde "sim, porque é mais moderno" perde a verba para quem trouxe a conta.

## Três réguas

- **Payback:** em quanto tempo volta. Simples e cega ao que vem depois.
- **VPL** (valor presente líquido): traz tudo para hoje e soma.
- **TIR** (taxa interna de retorno): a taxa que zera o VPL. Compare com a taxa mínima que você exige.

$ VPL = −investimento + Σ fluxo ÷ (1 + i)ᵗ

```python rodar
def vpl(i, fluxos):
    return sum(f / (1 + i) ** t for t, f in enumerate(fluxos))
def tir(fluxos):
    a, b = 0.0, 1.0
    for _ in range(60):
        m = (a + b) / 2
        if vpl(m, fluxos) > 0: a = m
        else: b = m
    return a
def payback(fluxos):
    s = 0
    for t, f in enumerate(fluxos):
        if s + f >= 0 and t: return t - 1 + -s / f
        s += f
projetos = {"servidores": [-100000] + [35000] * 5, "app interno": [-100000, 90000, 15000, 5000, 0, 0], "plataforma": [-100000, 0, 20000, 50000, 80000, 90000]}
for nome, f in projetos.items():
    print("%-12s payback %.1f anos  VPL %7.0f  TIR %4.1f%%" % (nome, payback(f), vpl(0.12, f), tir(f) * 100))
```

Leia o conflito. O **app** devolve mais rápido e destrói valor: VPL negativo. A **plataforma** demora mais e é a que mais vale. Quem olha só o payback escolhe o pior.

## A taxa muda tudo

```python rodar
fluxos = [-100000, 0, 20000, 50000, 80000, 90000]
for i in [0.05, 0.10, 0.15, 0.20, 0.25, 0.30]:
    v = sum(f / (1 + i) ** t for t, f in enumerate(fluxos))
    print("%3.0f%%  %8.0f %s" % (i * 100, v, "#" * max(0, int(v / 4000))))
```

Quando os juros do país sobem, projetos de retorno distante deixam de valer. É por isso que startups demitem quando a Selic sobe.

## O que entra no investimento de TI

O **custo total de propriedade** (TCO) inclui o que o vendedor não disse: implantação, treinamento, suporte, energia, atualização e a **saída**. O preço da licença costuma ser a menor parte.

```classificar Benefício fácil ou difícil de medir?
Fácil: três horas por dia que deixam de ser gastas digitando; a licença antiga que será cancelada; menos multas por atraso
Difícil: a imagem de empresa moderna; a equipe mais satisfeita; decisões melhores com dados melhores
```

Os difíceis são reais. Diga-os em palavras e, se puder, use uma faixa. Inventar um número exato tira o crédito dos outros.

## E se eu errar?

Refaça a conta com o pior caso razoável: custo 30% maior, benefício 30% menor. Se ainda der positivo, durma bem. Se um só número decide tudo, é **ele** que merece mais pesquisa. E guarde a conta: um ano depois, compare o previsto com o que aconteceu. Quase ninguém faz isso, e é assim que se aprende a prever.

?? Dois projetos têm TIR de 40% e de 20%. O primeiro investe R$ 1.000, e o segundo, R$ 1 milhão. A empresa exige 12% e só pode fazer um. Qual?
== O de 20%, provavelmente: em reais, cria muito mais valor. O VPL mostra isso; a TIR esconde o tamanho.
== Porcentagem não paga conta.

? Um projeto com VPL positivo a 12%
+ rende mais que 12% ao ano
- rende exatamente 12%
- dá prejuízo
- se paga em 12 meses
= O VPL seria zero se rendesse exatamente os 12%.
? O principal defeito do payback simples é
+ ignorar o que acontece depois que o dinheiro volta
- ser difícil de calcular
- exigir a taxa de juros
- só servir para projetos grandes
= Ele também não considera o valor do dinheiro no tempo.
? O custo total de propriedade de um sistema inclui
+ treinamento, suporte e saída, além da licença
- só a licença
- só o equipamento
- apenas os salários da TI
= A parte visível costuma ser a menor.

# Impostos e a vida de quem trabalha
O recrutador oferece R$ 6.000 na CLT ou R$ 8.500 como pessoa jurídica. O segundo parece muito melhor. Antes de aceitar, faça a conta inteira.

## O que vem em cada um

- **CLT:** férias com um terço a mais, 13º, FGTS (8% por mês), INSS, seguro-desemprego, aviso prévio, jornada definida.
- **PJ:** o valor combinado, e só. Férias, doença, imposto e contador são seus.

```python rodar
def clt(salario, beneficios=0):
    ano = salario * 12 + salario + salario / 3        # 12 meses, 13º e um terço de férias
    return (ano + salario * 13.33 * 0.08) / 12 + beneficios
def pj(valor, imposto=0.08, contador=300, meses=11, saude=400):
    return valor * meses / 12 * (1 - imposto) - contador - saude
print("CLT de 6000 vale por mês: %.0f" % clt(6000, beneficios=900))
print("PJ de 8500 vale por mês:  %.0f" % pj(8500))
v = 6000
while pj(v) < clt(6000, 900): v += 100
print("PJ para empatar: R$ %d" % v)
```

A conta é uma aproximação: não desconta INSS e imposto de renda da CLT, que variam com o salário, nem põe preço na estabilidade. Mas já mostra que R$ 8.500 **perde**. Refaça com as suas alíquotas e pergunte a um contador.

E há a parte legal: se há horário, chefe e exclusividade, pode ser vínculo de emprego disfarçado.

## Formas de empresa

```ligar Junte cada forma à sua descrição
MEI = limite baixo de faturamento e imposto fixo por mês
Simples Nacional = um boleto só, com alíquota que cresce com a receita
Lucro presumido = o governo supõe uma margem e cobra sobre ela
Lucro real = imposto sobre o lucro de fato apurado
```

Atenção: a maioria das atividades de **desenvolvimento de software não pode ser MEI**. A lista de ocupações permitidas é fechada e fica no portal do governo; confira antes de abrir.

## Impostos no preço

No Brasil, boa parte do imposto está **dentro** do preço do que se compra. Uma reforma aprovada em 2023 e regulamentada em 2025 troca, aos poucos, vários tributos (PIS, Cofins, ICMS, ISS e parte do IPI) por dois: a **CBS**, federal, e o **IBS**, de estados e municípios. A transição vai de 2026 a 2033. Sistemas de nota fiscal do país inteiro estão sendo refeitos por causa disso, e é trabalho para muita gente da nossa área.

## Finanças de quem começa

```ordenar texto Uma ordem prudente para o primeiro salário
Pagar as contas do mês
Quitar as dívidas de juro alto, como cartão e cheque especial
Juntar uma reserva de emergência
Investir na própria formação
Pensar no longo prazo
```

A segunda linha vem antes da terceira porque nenhum investimento seguro rende o que o rotativo do cartão cobra. Isto é uma ideia geral de educação financeira, e não recomendação para o seu caso.

## Golpes

Promessa de ganho **alto, garantido e rápido** é golpe. Sempre. Rende mais? Tem mais risco. Se depende de trazer amigos, é pirâmide. No Brasil, a CVM e o Banco Central publicam quem tem autorização.

?? Uma empresa oferece PJ com horário das 9h às 18h, chefe direto e proibição de outros clientes. O que observar?
== Essas são marcas de **emprego** (subordinação, habitualidade, pessoalidade), sem os direitos dele.
== Negocie sabendo disso: ou CLT, ou autonomia de verdade, com preço que cubra o que você perde.

? Na comparação entre CLT e PJ, o valor PJ precisa ser maior porque
+ férias, 13º, FGTS e benefícios passam a ser por sua conta
- PJ trabalha mais horas por lei
- a CLT não tem descontos
- PJ não paga imposto
= O salário da CLT vem acompanhado de outros valores.
? "Rendimento garantido de 5% ao mês, sem risco" indica
+ um provável golpe
- um título público
- a poupança
- o Tesouro Direto
= Retorno alto e garantido não existem juntos.
? No Simples Nacional, a empresa
+ paga vários tributos em um único boleto
- não paga imposto
- só pode ter um cliente
- precisa faturar acima de um milhão
= A alíquota cresce conforme a receita.

# Números de um negócio digital
"Temos 50 mil cadastros!" E daí? Quantos voltam? Quantos pagam? Quanto custou trazer cada um? Quatro números contam a história de um aplicativo por assinatura.

## Os quatro

- **MRR:** receita recorrente por mês.
- **Churn:** a porcentagem que cancela por mês.
- **CAC:** custo para conquistar um cliente.
- **LTV:** quanto um cliente rende enquanto fica.

$ tempo médio = 1 ÷ churn
$ LTV = mensalidade × margem ÷ churn

```python rodar
def analisar(nome, preco, margem, churn, cac):
    ltv = preco * margem / churn
    print("%-10s fica %4.1f meses, LTV R$ %5.0f, LTV/CAC %.1f, recupera o CAC em %4.1f meses" % (nome, 1 / churn, ltv, ltv / cac, cac / (preco * margem)))
analisar("hoje", 30, 0.8, 0.10, 150)
analisar("menos saída", 30, 0.8, 0.05, 150)
analisar("mais caro", 40, 0.8, 0.10, 150)
analisar("CAC menor", 30, 0.8, 0.10, 100)
```

Uma referência do mercado é LTV ao menos três vezes o CAC. Reduzir a saída pela metade **dobra** o LTV. Poucas ações rendem tanto. Por isso segurar quem já está vale mais que buscar gente nova.

## O balde furado

```python rodar
def crescer(novos, churn, meses=36):
    clientes, h = 0, []
    for _ in range(meses):
        clientes = clientes * (1 - churn) + novos
        h.append(clientes)
    return h
for churn in [0.03, 0.10, 0.20]:
    h = crescer(100, churn)
    print("saída %2.0f%%: mês 12 %4.0f, mês 36 %4.0f, teto %5.0f" % (churn * 100, h[11], h[35], 100 / churn))
```

Com a mesma entrada de 100 por mês, a saída de 20% trava em 500 clientes, **para sempre**. Quando o número para de subir, quase todo mundo anuncia mais. O problema é o furo.

## Métrica de vaidade

```classificar Vaidade ou útil para decidir?
Vaidade: total de cadastros desde o início; curtidas; downloads
Útil: quantos voltam na segunda semana; porcentagem que vira pagante; custo por cliente novo; receita por pessoa
```

Vaidade só sobe. Útil é a que pode cair e fazer você mudar algo.

## Funil

$ 10.000 visitas → 800 cadastros → 240 usam de verdade → 24 pagam

Cada passagem tem uma taxa: 8%, 30%, 10%. Melhorar **qualquer** uma em um terço aumenta o resultado final em um terço. Escolha a mais fácil, e não a mais famosa. Se três em cada dez pessoas que se cadastram nunca abrem a primeira aula, um botão "continuar de onde parei" pode valer mais que um mês inteiro de anúncios.

## Modelos de receita

```ligar Junte o modelo ao exemplo
assinatura = mensalidade de um editor de imagens
freemium = grátis para começar, pago para ter mais
comissão = aplicativo que fica com parte de cada corrida
publicidade = rede social gratuita
licença = compra única de um programa
por uso = nuvem cobrada por hora
```

?? Uma plataforma de estudos cobra R$ 20 por mês. Metade cancela em julho e dezembro. O churn médio é um bom número para ela?
== Esconde o motivo: são as **férias**. Não é insatisfação.
== Vale pensar em plano por semestre, ou em pausar em vez de cancelar. O número médio nunca teria sugerido isso.

? Com churn de 5% ao mês, o cliente fica em média
+ 20 meses
- 5 meses
- 12 meses
- 50 meses
= 1 ÷ 0,05.
? O CAC é
+ o custo médio para conquistar um cliente
- a receita de um cliente
- o cancelamento mensal
- o imposto da assinatura
= Some divulgação e vendas, e divida pelos clientes novos.
? Os clientes novos são constantes e a base parou de crescer. A causa mais provável é
+ a saída igualou a entrada
- o preço está baixo
- os servidores estão cheios
- faltam curtidas
= No balde furado, a base tende a um teto.

# Projeto: o plano financeiro do Lab
Vamos montar as contas de uma plataforma de estudos por assinatura, como a que você está usando. Todos os números são **inventados**, para treinar o raciocínio.

## Hipóteses à vista

Escreva cada suposição com um nome. Quando alguém discordar, muda-se **uma linha**, e a conta inteira se refaz:

```python rodar
H = {
    "preço por mês": 25.0, "taxa de pagamento": 0.05, "imposto": 0.08,
    "nuvem por aluno": 1.2, "fixo por mês": 4500.0,
    "novos no mês 1": 40, "crescimento dos novos": 0.10, "saída": 0.08, "custo por novo aluno": 30.0,
    "investimento": 15000.0,
}
def rodar(H, meses=24):
    alunos, caixa, pior, empate = 0, -H["investimento"], 0, None
    novos = H["novos no mês 1"]
    margem = H["preço por mês"] * (1 - H["taxa de pagamento"] - H["imposto"]) - H["nuvem por aluno"]
    linhas = []
    for m in range(1, meses + 1):
        alunos = alunos * (1 - H["saída"]) + novos
        lucro = alunos * margem - H["fixo por mês"] - novos * H["custo por novo aluno"]
        caixa += lucro
        pior = min(pior, caixa)
        if lucro > 0 and empate is None: empate = m
        linhas.append((m, alunos, lucro, caixa))
        novos *= 1 + H["crescimento dos novos"]
    return linhas, pior, empate, margem
linhas, pior, empate, margem = rodar(H)
print("cada aluno deixa R$ %.2f por mês" % margem)
for m, a, l, c in linhas:
    if m in (1, 3, 6, 12, 18, 24): print("mês %2d: %4.0f alunos, resultado %+7.0f, caixa %+8.0f" % (m, a, l, c))
print("primeiro mês no azul:", empate, "| dinheiro necessário: R$ %.0f" % -pior)
```

O último número é o mais importante do plano. Não é quanto você vai ganhar, é **quanto precisa ter** para chegar lá vivo.

Repare também na ordem dos fatos. O primeiro mês no azul é o oitavo, e mesmo assim o caixa acumulado continua negativo por muito tempo depois. Dar lucro no mês e recuperar o que se gastou são duas coisas diferentes, e confundir as duas já fechou muita empresa boa.

## O que mais importa?

Mude uma hipótese por vez, 20% para pior, e veja o estrago. É a **análise de sensibilidade**:

```python rodar
def necessario(preco=25.0, fixo=4500.0, novos=40, cresce=0.10, saida=0.08, cac=30.0):
    alunos, caixa, pior = 0, -15000.0, 0
    margem = preco * 0.87 - 1.2
    for m in range(24):
        alunos = alunos * (1 - saida) + novos
        caixa += alunos * margem - fixo - novos * cac
        pior = min(pior, caixa)
        novos *= 1 + cresce
    return -pior
base = necessario()
print("base: R$ %.0f" % base)
testes = [("preço 20% menor", dict(preco=20.0)), ("fixo 20% maior", dict(fixo=5400.0)), ("20% menos alunos novos", dict(novos=32)), ("crescimento 20% menor", dict(cresce=0.08)), ("saída 20% maior", dict(saida=0.096)), ("CAC 20% maior", dict(cac=36.0))]
for nome, mudanca in sorted(testes, key=lambda t: -necessario(**t[1])):
    d = necessario(**mudanca) - base
    print("%s %+7.0f %s" % (nome + " " * (24 - len(nome)), d, "#" * int(d / 400)))
```

As primeiras da lista são as que você precisa **confirmar com gente de verdade** antes de gastar.

## Decisões que a conta sugere

```classificar O que cada ação muda na conta?
Aumenta a margem por aluno: plano anual com menos taxa; reduzir o custo de nuvem
Reduz a saída: lembrete de estudo; plano de férias; conteúdo novo todo mês
Reduz o risco inicial: começar com uma turma piloto; adiar o aluguel de uma sala
```

## Apresentar

A apresentação cabe em cinco minutos. Três cenários (ruim, base, bom), as hipóteses à mostra, o dinheiro necessário, e a **primeira** coisa que vai testar. Leve uma página só, com o gráfico do caixa e a tabela de hipóteses, e deixe a planilha aberta no computador para responder perguntas mudando os números ali mesmo. Quem ouve não acredita nos seus números do mês 24, e faz bem. Acredita ou não no seu raciocínio.

?? Um professor sugere: "deixe grátis para todos no primeiro ano, depois cobre". O que a planilha ajuda a dizer?
== Zere o preço por 12 meses e veja o dinheiro necessário. Ele salta, porque os custos continuam.
== Pode ser uma boa estratégia se houver quem pague esse ano. E é bom testar cedo se **alguém** pagaria.

? Em um plano financeiro, o "dinheiro necessário" é
+ o ponto mais fundo do caixa acumulado
- o lucro do último mês
- a soma das receitas
- o valor da mensalidade
= É quanto se precisa ter para não parar no caminho.
? A análise de sensibilidade mostra
+ quais hipóteses mais mudam o resultado
- quem é o melhor cliente
- a cor do gráfico
- o imposto devido
= São essas que merecem ser confirmadas primeiro.
? Por que escrever as hipóteses separadas da conta?
+ Para poder discutir e mudar cada uma sem refazer tudo
- Para esconder os números
- Porque o banco exige
- Para o plano ficar maior
= A conversa passa a ser sobre suposições, e não sobre o resultado.
