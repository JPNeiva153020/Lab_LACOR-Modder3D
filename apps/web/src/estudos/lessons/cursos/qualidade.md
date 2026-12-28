mercado: Analista de qualidade (QA) e engenheiro de testes são funções próprias, e a automação com Playwright, Cypress ou JUnit aparece em quase toda vaga de desenvolvimento. A certificação CTFL do ISTQB é a mais pedida para começar.
referencias:
- Delamaro, Maldonado e Jino. **Introdução ao teste de software**. A referência brasileira.
- Glenford Myers. **The Art of Software Testing**. Clássico curto, em inglês.
- [Programa CTFL do BSTQB](https://bstqb.org.br/). O conteúdo da certificação, em português.
- Mauricio Aniche. **Testes automatizados de software**. Prático, em português.
- [Documentação do Playwright](https://playwright.dev/). Testes de tela, em inglês.

# O que é qualidade
Em 1996, o foguete Ariane 5 explodiu 37 segundos depois da partida. Um número grande demais foi colocado em um espaço pequeno demais. O trecho tinha funcionado por anos no Ariane 4. Funcionar antes não era o mesmo que ter qualidade agora.

## Erro, defeito e falha

- **Erro:** a pessoa se engana.
- **Defeito** (*bug*): o engano fica no código.
- **Falha:** o defeito é executado e o sistema faz o que não devia.

Um defeito pode dormir por anos. O do Ariane dormiu até a velocidade do foguete novo acordá-lo.

```classificar Erro, defeito ou falha?
Erro: a programadora entendeu que o desconto valia para todos; o analista esqueceu de perguntar sobre feriados
Defeito: no código está > em vez de >=; a tabela não tem a coluna do fuso horário
Falha: o cliente viu o preço negativo; o robô parou no meio da prova; o relatório saiu em branco
```

## Qualidade tem partes

A norma ISO/IEC 25010 divide a qualidade do produto em características. As que mais aparecem:

```ligar Junte a característica à pergunta que ela faz
adequação funcional = faz o que precisa?
desempenho = responde no tempo certo?
usabilidade = as pessoas conseguem usar?
confiabilidade = continua funcionando?
segurança = protege os dados?
manutenibilidade = dá para mudar sem medo?
portabilidade = roda em outros lugares?
```

Elas **brigam** entre si. Conferir a senha com um hash lento é mais seguro e menos rápido. Por isso qualidade começa combinando quais importam **neste** sistema. Em um jogo, desempenho; em um hospital, confiabilidade.

## Verificação e validação

**Verificação:** estamos construindo **certo**? O código segue o combinado?
**Validação:** estamos construindo a **coisa certa**? Alguém precisa disso?

Um sistema pode passar em todos os testes e ninguém usar.

## Sete verdades sobre teste

O programa da certificação ISTQB traz princípios que valem a pena entender:

1. Teste mostra que **há** defeitos, e nunca que não há.
2. Testar tudo é impossível.
3. Testar cedo sai mais barato.
4. Defeitos se **agrupam**: poucos módulos concentram a maioria.
5. Os mesmos testes, repetidos, deixam de achar coisas novas.
6. O teste depende do contexto.
7. "Sem defeitos" não quer dizer "útil".

```python rodar
# Princípio 2: quantas combinações tem um formulário simples?
campos = {"idade (0 a 120)": 121, "estado": 27, "curso": 40, "turno": 3, "bolsa": 2, "sexo": 3}
total = 1
for nome, n in campos.items():
    total *= n
    print("%-16s x %3d = %12d" % (nome, n, total))
print("a um teste por segundo: %.1f anos" % (total / 86400 / 365 * 10))
print("(com 10 nomes diferentes em cada combinação)")
```

Seis campos inocentes. Por isso o teste é a arte de **escolher** os poucos casos que mais ensinam.

## Qualidade se constrói

Testar no fim é como pesar o bolo depois de assado: informa, mas não conserta. A qualidade entra em cada passo: requisito claro, revisão de código, teste escrito junto, publicação automática. **Garantia** da qualidade cuida do processo; **controle** da qualidade confere o produto.

?? Um sistema tem zero falhas registradas em um mês. Isso é bom?
== Depende. Alguém está usando? Existe um jeito fácil de reclamar? Os erros são registrados?
== Ausência de notícia não é notícia boa. Verifique primeiro se você **saberia** de uma falha.

? O código tem `>` onde deveria ter `>=`, mas ninguém executou essa linha ainda. Isso é
+ um defeito
- uma falha
- um erro humano em andamento
- um requisito
= A falha só aparece quando a linha roda com o valor que incomoda.
? "Estamos construindo a coisa certa?" é a pergunta da
+ validação
- verificação
- compilação
- refatoração
= A verificação pergunta se estamos construindo do jeito certo.
? Por que não se testam todas as combinações possíveis?
+ Porque são tantas que o tempo não basta
- Porque a norma proíbe
- Porque as ferramentas só aceitam cem testes
- Porque combinações não causam defeitos
= Escolhem-se os casos que mais têm chance de revelar problemas.

# Escolher casos: classes e limites
Um campo aceita idades de 18 a 65. Você tem tempo para sete testes. Quais? Se testar 25, 30, 35, 40, 45, 50 e 55, fez o mesmo teste sete vezes.

## Classes de equivalência

Divida as entradas em grupos em que o sistema se comporta **do mesmo jeito**. Um representante de cada basta:

- menor que 18: recusa
- de 18 a 65: aceita
- maior que 65: recusa
- o que nem é idade: texto, vazio, negativo, decimal

As classes **inválidas** são as mais esquecidas, e onde moram os defeitos.

## Valor limite

Programadores erram nas **bordas**: `>` no lugar de `>=`. Teste cada limite e o vizinho:

```python rodar
def aceita_certo(i):   return 18 <= i <= 65
def aceita_errado(i):  return 18 < i <= 65        # o defeito clássico

meio = [25, 30, 45, 60]
bordas = [17, 18, 65, 66]
for nome, casos in [("valores do meio", meio), ("valores limite", bordas)]:
    achou = [i for i in casos if aceita_certo(i) != aceita_errado(i)]
    print("%-16s %s -> %s" % (nome, casos, "achou o defeito em %s" % achou if achou else "passou, e o defeito continua lá"))
```

Quatro testes no meio não viram nada. Quatro na borda pegaram.

Limites aparecem em todo lugar: lista vazia, com um item, cheia; primeiro e último dia do mês; texto com o tamanho máximo; meia-noite; 29 de fevereiro.

## Tabela de decisão

Quando a regra depende de **combinações**, faça uma tabela:

| | R1 | R2 | R3 | R4 |
|---|---|---|---|---|
| É aluno? | sim | sim | não | não |
| Compra acima de R$ 100? | sim | não | sim | não |
| Desconto | 20% | 10% | 5% | 0 |

Cada coluna é um teste. E montar a tabela revela a pergunta que ninguém fez: e se for aluno **e** funcionário?

```completar texto Complete os casos para uma nota de 0 a 10, com aprovação a partir de 6
Limite de baixo válido: {{0}}
Primeiro valor inválido abaixo, com uma casa decimal: {{-0,1|-0.1}}
Maior nota que ainda reprova, com uma casa decimal: {{5,9|5.9}}
Menor nota que aprova: {{6|6,0|6.0}}
Primeiro valor inválido acima, com uma casa decimal: {{10,1|10.1}}
```

## Pares

Três navegadores, três sistemas, quatro línguas, dois temas: 72 combinações. A técnica **par a par** (*pairwise*) garante que cada **dupla** de valores apareça junta ao menos uma vez, com cerca de 12 testes. Funciona porque a maioria dos defeitos de combinação envolve dois fatores.

## Transição de estados

Para coisas que têm vida (pedido, conta, semáforo), teste cada seta permitida e tente algumas **proibidas**: pagar um pedido já cancelado.

?? Um campo de senha aceita de 8 a 20 caracteres. Liste os tamanhos que você testaria.
== 7, 8, 20 e 21, que são as bordas; e 0, o vazio. Um valor do meio, como 12.
== Além do tamanho: só espaços, acentos, emoji (que pode contar como dois ou mais) e colar um texto de 10 mil letras.

? Um desconto vale de 10 a 20 itens. Qual conjunto testa melhor os limites?
+ 9, 10, 20 e 21
- 10, 12, 15 e 18
- 1, 50, 100 e 200
- 11, 13, 17 e 19
= Os dois lados de cada borda, onde se erra o sinal de comparação.
? Classes de equivalência servem para
+ escolher um representante de cada grupo que se comporta igual
- comparar duas versões do sistema
- ordenar os testes por duração
- criar classes no código
= Testar vários valores do mesmo grupo quase não acrescenta informação.
? A regra depende da combinação de três condições de sim ou não. A técnica indicada é
+ tabela de decisão
- teste de carga
- valor limite
- revisão ortográfica
= São 8 combinações, uma por coluna, e nenhuma é esquecida.

# Ver por dentro: cobertura
Na caixa preta, você só conhece a especificação. Na **caixa branca**, você lê o código e pergunta: que parte ainda não foi executada?

## Tipos de cobertura

```python rodar
def frete(valor, cliente_vip):
    total = 20
    if valor > 200 or cliente_vip:
        total = 0
    return total

executadas = set()
def frete_medido(valor, vip):
    executadas.add("inicio")
    if valor > 200 or vip:
        executadas.add("verdadeiro")
        return 0
    executadas.add("falso")
    return 20

frete_medido(300, False)
print("um teste:   ", sorted(executadas))
frete_medido(50, False)
print("dois testes:", sorted(executadas))
```

- **Comandos:** cada linha rodou? Um teste (300, não) já cobre todas as linhas de `frete`.
- **Decisões** (ramos): cada `if` foi verdadeiro **e** falso? Precisa de dois.
- **Condições:** cada parte do `ou` foi testada sozinha? Falta o caso (50, sim), em que quem decide é o vip.

Cada nível exige mais que o anterior. Cobertura de decisões inclui a de comandos; o contrário não vale.

## Complexidade ciclomática

Quantos caminhos independentes existem? Thomas McCabe propôs uma conta simples: decisões mais um.

$ M = número de decisões + 1

```python rodar
import re
codigo = '''
def nota(n, faltas):
    if faltas > 25:
        return "reprovado por falta"
    if n >= 7:
        return "aprovado"
    elif n >= 4 and faltas < 20:
        return "final"
    else:
        return "reprovado"
'''
decisoes = 0
for linha in codigo.split("\n"):
    for palavra in linha.replace(":", " ").split():
        if palavra in ("if", "elif", "for", "while", "and", "or"):
            decisoes += 1
print("decisões:", decisoes, " complexidade:", decisoes + 1)
```

Função com complexidade acima de 10 pede atenção: precisa de muitos testes e costuma estar fazendo coisas demais.

## Cobertura não é qualidade

Uma ferramenta de cobertura pinta de verde as linhas que rodaram e de vermelho as que não rodaram. Ela é ótima para achar o que foi esquecido. O que ela não sabe dizer é se alguém **olhou** para o resultado:

```javascript
test('soma', () => {
  somar(2, 2);        // executou. 100% de cobertura!
});                   // e não conferiu nada
```

Cobertura baixa é um alerta confiável: aquilo **não** foi testado. Cobertura alta garante pouco. Quando vira meta com prêmio, as pessoas escrevem testes como o de cima.

## Teste de mutação

Quem testa os testes? Uma ferramenta muda o código de propósito, troca `>` por `>=`, `+` por `-`, e roda tudo. Se algum teste falha, o mutante "morreu", e isso é bom. Se todos passam, seus testes não viram a mudança.

```classificar O mutante morre ou sobrevive? Os testes são: idade 10 recusa, idade 30 aceita, na regra "idade >= 18"
Morre: trocar >= por <=; fazer a função devolver sempre verdadeiro; fazer a função devolver sempre falso
Sobrevive: trocar >= por >; trocar 18 por 19; trocar 18 por 15
```

Rodar todos os testes para cada mutante é demorado, então costuma-se fazer isso só nas partes que mais importam, como o cálculo de um preço. Os três sobreviventes contam a mesma história: faltam os testes de 17 e 18.

?? A equipe tem 95% de cobertura, e os 5% que faltam são todos em tratamento de erro. Preocupa?
== Sim. São justamente as linhas que rodam no pior momento, e ninguém sabe se funcionam.
== Provoque os erros no teste: faça o banco de mentira falhar, a rede cair, o arquivo sumir.

? Um único teste passou por todas as linhas, mas o `if` só foi verdadeiro. A cobertura é total em
+ comandos, mas não em decisões
- decisões, mas não em comandos
- comandos e decisões
- nenhuma das duas
= Falta o caso em que a condição é falsa.
? Uma função tem três `if` e nenhum laço. Pela regra de decisões mais um, a complexidade ciclomática é
+ 4
- 3
- 6
- 1
= Três decisões mais um.
? No teste de mutação, um mutante que sobrevive indica que
+ os testes não perceberam uma mudança no comportamento
- o código original está errado
- a ferramenta falhou
- a cobertura é zero
= Falta um caso que diferencie o original do alterado.

# Testes de unidade que valem a pena
Um bom teste de unidade roda em milissegundos, conta uma história e falha por **um** motivo. Um ruim quebra a cada mudança e ensina a equipe a ignorar o vermelho.

## Preparar, agir, conferir

```python rodar
class Carrinho:
    def __init__(self):
        self.itens = []
    def por(self, nome, preco, qtd=1):
        if qtd < 1:
            raise ValueError("quantidade inválida")
        self.itens.append((nome, preco, qtd))
    def total(self):
        soma = sum(p * q for _, p, q in self.itens)
        return soma * 0.9 if soma >= 100 else soma

def test_abaixo_de_100_nao_tem_desconto():
    c = Carrinho()                 # preparar
    c.por("fio", 99)
    t = c.total()                  # agir
    assert t == 99                 # conferir

def test_a_partir_de_100_tem_10_por_cento():
    c = Carrinho()
    c.por("motor", 50, 2)
    assert c.total() == 90

def test_quantidade_zero_e_recusada():
    try:
        Carrinho().por("fio", 1, 0)
    except ValueError:
        return
    assert False, "deveria recusar"

for t in [test_abaixo_de_100_nao_tem_desconto, test_a_partir_de_100_tem_10_por_cento, test_quantidade_zero_e_recusada]:
    try:
        t(); print("passou", t.__name__)
    except AssertionError as e:
        print("FALHOU", t.__name__, e)
```

Leia só os **nomes**: eles são a documentação da regra. Troque `>= 100` por `> 100` e rode de novo.

## FIRST

```ligar Junte a letra ao que um bom teste precisa ser
Fast = roda em milissegundos
Isolated = não depende de outro teste
Repeatable = dá o mesmo resultado sempre
Self-validating = diz sozinho se passou
Timely = escrito junto com o código
```

## Dublês

A função usa o relógio, a rede ou o banco. Para testar só a regra, troque por um **dublê**:

- **Stub:** responde o que você mandou. "Finja que são 23h59."
- **Mock:** além disso, confere se foi chamado. "O e-mail foi mandado uma vez?"
- **Fake:** uma versão simples que funciona, como um banco na memória.

```python rodar
def saudacao(relogio):               # recebe o relógio, não busca sozinho
    h = relogio()
    return "bom dia" if h < 12 else "boa tarde" if h < 18 else "boa noite"
for h in [0, 11, 12, 17, 18, 23]:
    print(h, saudacao(lambda: h))
```

Se a função chamasse o relógio do sistema por dentro, você só poderia testar "boa noite" de noite. **Código difícil de testar costuma ser código mal dividido.**

## Exagero de mocks

Teste que confere cada chamada interna quebra quando você arruma o código sem mudar o resultado. Confira o **que** sai, e não o **como** se fez. Uma boa pergunta antes de criar um dublê: "se eu reescrever esta função por dentro, este teste ainda deveria passar?" Se a resposta é sim, ele não pode depender dos detalhes.

## Vermelho, verde, refatorar

No **TDD**, a ordem se inverte: escreva um teste que falha, faça passar com o mínimo, melhore. O ganho maior não é o teste, é pensar no **uso** antes da construção.

```ordenar texto Um ciclo de TDD
Escrever um teste para o próximo comportamento
Ver o teste falhar pelo motivo esperado
Escrever o mínimo de código para passar
Rodar todos os testes
Melhorar o código com os testes verdes
Escolher o próximo comportamento
```

A segunda linha parece boba e salva vidas: teste que nunca falhou pode estar testando nada.

?? Um teste passa quando roda sozinho e falha quando roda com os outros. O que investigar?
== Estado compartilhado: uma variável global, um arquivo ou uma linha no banco que outro teste mudou.
== Cada teste deve criar o que precisa. Rodar em ordem sorteada faz esse problema aparecer cedo.

? Qual é o melhor nome para um teste?
+ saque_acima_do_saldo_e_recusado
- teste1
- testar_conta
- funciona
= O nome diz a regra. Quando falha, já se sabe o que quebrou.
? Um dublê que confere se uma função foi chamada é um
+ mock
- stub
- fake
- log
= O stub só devolve respostas prontas.
? Por que ver o teste falhar antes de escrever o código?
+ Para ter certeza de que ele detecta a falta do comportamento
- Para gastar mais tempo
- Porque a ferramenta exige
- Para diminuir a cobertura
= Um teste que passa sem o código não está testando nada.

# Integração, sistema e aceitação
Cada peça passou no seu teste. Montadas, o sistema não liga. Em 1999, uma sonda da NASA se perdeu em Marte porque uma equipe usava libras e a outra, newtons. Cada lado estava "certo".

## Níveis

- **Unidade:** uma função ou classe.
- **Integração:** as peças conversando. Serviço com banco, sistema com sistema.
- **Sistema:** tudo junto, como o usuário vê.
- **Aceitação:** o **cliente** confere se atende ao combinado.

```classificar Em que nível esse defeito aparece primeiro?
Unidade: a função de juros divide por 12 duas vezes; a validação de CPF aceita letras
Integração: o serviço manda a data como dia/mês e o banco espera mês/dia; a consulta usa uma coluna que mudou de nome
Sistema: a página trava com 300 pessoas; no celular, o botão fica atrás do teclado
```

## A pirâmide

Muitos testes de unidade, alguns de integração, poucos de tela. O motivo é o preço:

```python rodar
niveis = [("unidade", 800, 0.005, 0.0001), ("integração", 120, 0.4, 0.001), ("tela", 25, 12, 0.01)]
for nome, quantos, segundos, instavel in niveis:
    chance = 1 - (1 - instavel) ** quantos
    print("%-11s %4d testes %6.0f s   chance de falso alarme: %4.0f%%" % (nome, quantos, quantos * segundos, chance * 100))
```

Vinte e cinco testes de tela levam mais que os outros novecentos juntos, e em quase uma de cada quatro vezes algum falha sem motivo. Isso não quer dizer "não faça". Quer dizer "faça os que valem": entrar, comprar, pagar.

## Montar aos poucos

- **Descendente:** começa por cima, com substitutos (*stubs*) embaixo.
- **Ascendente:** começa pela base, com condutores (*drivers*) chamando.
- **Tudo de uma vez** (*big bang*): quando falha, ninguém sabe onde.

## Testes de contrato

Duas equipes, dois serviços. A equipe A escreve: "eu peço assim e espero isto". Esse contrato vira um teste que roda **na esteira da equipe B**. Se B for mudar o formato, descobre antes de publicar.

## Teste de tela sem sofrimento

```javascript
test('aluna renova um livro', async ({ page }) => {
  await page.goto('/emprestimos');
  await page.getByRole('button', { name: 'Renovar' }).first().click();
  await expect(page.getByText('Novo prazo')).toBeVisible();
});
```

Procure os elementos pelo **papel e texto**, como a pessoa faria, e não por `div:nth-child(3)`. E nunca use "espere 5 segundos": espere **a condição**. Cinco segundos são demais na maioria das vezes e de menos no dia ruim.

## Aceitação, alfa e beta

**Alfa:** usuários testam dentro da empresa. **Beta:** usuários reais, no lugar deles. O **teste de fumaça** é o mais curto de todos: liga? Abre? Entra? Se não, nem comece os outros.

```ordenar texto Uma esteira que falha cedo
Conferir formatação e tipos
Rodar os testes de unidade
Rodar os testes de integração com banco de verdade
Publicar no ambiente de testes
Rodar o teste de fumaça
Rodar os poucos testes de tela
```

?? Um teste de tela falha uma vez a cada vinte. A equipe se acostumou a apertar "rodar de novo". Qual é o risco?
== No dia em que a falha for verdadeira, também vão apertar "rodar de novo".
== Teste instável deve ser consertado ou retirado. Confiança é o que ele tem de valor.

? Um serviço manda valores em centavos e o outro lê em reais. Que teste pega isso?
+ De integração
- De unidade em cada serviço
- De usabilidade
- De formatação
= Cada um está certo sozinho; o engano está na conversa.
? A pirâmide de testes recomenda
+ muitos testes de unidade e poucos de tela
- só testes de tela
- a mesma quantidade em cada nível
- nenhum teste de integração
= Os de tela são lentos e mais sujeitos a falso alarme.
? O teste de fumaça serve para
+ ver rápido se o básico funciona antes de testar o resto
- medir a temperatura do servidor
- testar todas as combinações
- substituir os testes de aceitação
= Se nem abre, não faz sentido rodar horas de testes.

# Testar o que não é função
O sistema faz tudo que foi pedido. Com uma pessoa. Com trezentas, leva 40 segundos por página. Funcionar é só o começo.

## Desempenho

- **Carga:** o volume esperado. Aguenta a segunda-feira de matrícula?
- **Estresse:** além do esperado, até quebrar. Quebra em quanto, e **como**? Volta sozinho?
- **Pico:** de zero a mil em segundos.
- **Resistência** (*soak*): carga normal por horas. Revela vazamento de memória.

```python rodar
# Um atendente leva 50 ms por pedido. O que acontece conforme chegam mais?
servico = 0.05
print("chegam/s  uso    tempo médio")
for chegam in [2, 10, 15, 18, 19, 19.8]:
    uso = chegam * servico
    tempo = servico / (1 - uso)
    print("%6.1f  %4.0f%%  %7.0f ms %s" % (chegam, uso * 100, tempo * 1000, "#" * int(tempo * 20)))
```

O tempo **não** cresce em linha reta. De 50% a 90% de uso, ele quintuplica. Por isso "está em 90%, ainda cabe mais 10" é um engano caro.

Informe percentis, e não a média: "95% das páginas em até 800 ms, com 300 pessoas".

## Segurança

Teste como quem quer quebrar: trocar o número no endereço, mandar um script no campo de nome, tentar mil senhas, abrir a página de administrador com conta comum. Ferramentas automáticas (como o OWASP ZAP) acham o básico. **Só teste sistemas seus ou com autorização por escrito.** Sem ela, é crime.

## Usabilidade e acessibilidade

- Cinco pessoas, uma tarefa, e você calado.
- Só com o **teclado**: dá para chegar em tudo e ver onde se está?
- Com leitor de tela: os botões têm nome?
- Contraste e zoom de 200%.

Ferramentas automáticas de acessibilidade encontram só uma parte dos problemas. O resto precisa de gente.

## Compatibilidade e recuperação

Outros navegadores, telas pequenas, internet lenta. E o teste que quase ninguém faz: puxar o cabo do banco no meio de uma gravação e ver o que sobra.

```ligar Que tipo de teste responde?
Aguenta 500 pessoas às 8h? = carga
Em quantas pessoas ele cai? = estresse
Fica lento depois de dois dias ligado? = resistência
Um cego consegue comprar? = acessibilidade
Um aluno consegue ver a nota do outro? = segurança
Volta sozinho depois da queda de energia? = recuperação
```

## Combinar antes

Requisito não funcional sem número não se testa. "Rápido" precisa virar "95% em até 1 segundo com 200 pessoas" **antes** do teste. Senão, o resultado vira discussão.

```completar texto Complete com o tipo de teste
Volume esperado no dia normal: teste de {{carga}}
Aumentar até quebrar: teste de {{estresse}}
Horas seguidas procurando vazamento: teste de {{resistência|resistencia}}
De zero a mil usuários em segundos: teste de {{pico}}
```

?? No teste de carga, o sistema respondeu bem com 1.000 usuários simulados. No dia, caiu com 400. O que pode ter sido diferente?
== Os usuários simulados pediam sempre a **mesma página**, que estava em cache. Pessoas de verdade pedem coisas diferentes.
== Outras causas: o banco de teste tinha poucas linhas; a máquina era maior; faltou a parte lenta, como o pagamento.

? Qual teste aumenta a carga além do previsto para achar o ponto de quebra?
+ Estresse
- Fumaça
- Regressão
- Unidade
= O de carga usa o volume esperado.
? O sistema fica mais lento a cada hora ligado. Que teste mostraria isso antes?
+ Resistência, com carga normal por muitas horas
- Um teste rápido de 1 minuto
- Teste de unidade
- Revisão das cores
= Costuma ser memória que não é devolvida.
? Você quer testar a segurança do site de uma loja que não é sua. É preciso
+ autorização por escrito do dono
- só avisar depois
- usar um navegador anônimo
- nada, se a intenção for boa
= Sem autorização, a tentativa de invasão é crime, seja qual for a intenção.

# Relatar e acompanhar defeitos
"Não funciona." Três dias depois, ninguém conseguiu repetir, e o defeito foi fechado. Ele continuava lá. O **relato** faz parte do trabalho.

## Um relato que se resolve

| Campo | Exemplo |
|---|---|
| Título | Total fica negativo ao aplicar dois cupons |
| Passos | 1. Pôr item de R$ 30. 2. Cupom A de R$ 20. 3. Cupom B de R$ 20. |
| Esperado | segundo cupom recusado |
| Obtido | total de −R$ 10 |
| Ambiente | versão 2.4.1, Chrome 143, Windows 11 |
| Anexo | foto da tela, código do erro |

Quem lê deve conseguir **repetir** sem falar com você.

```ordenar texto Do estranhamento ao relato
Notar que algo não está como deveria
Repetir para ver se acontece de novo
Tirar passos até achar o caminho mais curto
Ver se já foi relatado
Escrever passos, esperado e obtido
Conferir a correção quando ela chegar
```

## Severidade não é prioridade

- **Severidade:** o tamanho do estrago técnico.
- **Prioridade:** a pressa do negócio.

```classificar Como você classificaria?
Severidade alta, prioridade baixa: o sistema fecha em um celular de 2014 que quase ninguém usa; o relatório de um módulo que será desligado amanhã trava
Severidade baixa, prioridade alta: o nome do patrocinador está escrito errado na página inicial; o preço da promoção de hoje saiu com a cor de esgotado
As duas altas: o pagamento cobra duas vezes; qualquer pessoa vê os dados das outras
```

## O ciclo de vida

```passos A vida de um defeito
[ novo ]
> Alguém relatou.
---
[ novo ] -> [ aceito ]
> A triagem confirmou, deu prioridade e um responsável.
---
[ aceito ] -> [ em correção ] -> [ corrigido ]
> Junto com a correção vai um teste que falhava antes dela.
---
[ corrigido ] -> [ verificado ] -> [ fechado ]
> Quem confere não é quem corrigiu. Se voltar, é reaberto.
```

O teste da terceira etapa é regra de ouro: **todo defeito corrigido ganha um teste**. É o que garante que ele não volta em silêncio. Isso é teste de **regressão**.

## Achar onde entrou

Funcionava na versão de março e não funciona hoje. São 500 mudanças. A busca binária do Git (`git bisect`) testa o meio, joga fora metade e repete:

```python rodar
defeito_entrou = 347
def funciona(versao): return versao < defeito_entrou
bom, ruim, testes = 0, 500, 0
while ruim - bom > 1:
    meio = (bom + ruim) // 2
    testes += 1
    if funciona(meio): bom = meio
    else: ruim = meio
print("a mudança %d trouxe o defeito, achada em %d testes" % (ruim, testes))
```

## Causa raiz

Corrigir o sintoma é fácil. Pergunte "por quê?" várias vezes: o total ficou negativo. Por quê? Dois cupons. Por quê? A regra não estava escrita. Por quê? Ninguém perguntou ao comercial. O conserto que evita os **próximos** está no fim da lista.

?? Um defeito foi fechado como "não consigo reproduzir". Você o vê toda semana. O que fazer?
== Reabra com mais dados: hora exata, conta usada, o que fez antes, vídeo da tela.
== "Às vezes" costuma ter um motivo: internet lenta, dois cliques rápidos, virada do dia, duas abas abertas.

? O nome da empresa está errado na página inicial. Em geral, isso tem
+ severidade baixa e prioridade alta
- severidade alta e prioridade baixa
- as duas baixas
- as duas muito altas
= Tecnicamente é só um texto, mas todo mundo vê.
? O que deve acompanhar a correção de um defeito?
+ Um teste que falhava antes dela
- Um pedido de desculpas
- A troca de linguagem
- Um novo servidor
= Ele impede que o mesmo defeito volte sem ninguém notar.
? O teste de regressão confere se
+ o que já funcionava continua funcionando
- o sistema aguenta mais usuários
- o cliente gostou
- o código ficou menor
= Mudanças novas podem quebrar partes antigas.

# Revisão, padrões e análise estática
Dá para achar defeito sem rodar nada. Uma boa revisão encontra o que nenhum teste acharia: o nome confuso, a regra repetida, o caso que ninguém pensou.

## Revisão de código

Outra pessoa lê a mudança antes de ela entrar. Ganha-se três vezes: defeitos a menos, conhecimento espalhado e código mais claro, porque você escreve melhor sabendo que alguém vai ler.

O que funciona:

- mudanças **pequenas**. Com 50 linhas, dez comentários; com 1.000, "parece bom".
- comentar o **código**, e não a pessoa. "Aqui a lista pode vir vazia" em vez de "você esqueceu".
- perguntar. "O que acontece se o prazo já passou?"
- separar o que **impede** do que é gosto.

```classificar Comentário útil ou ruído?
Útil: se dois pedidos chegarem juntos, os dois passam por este if; este nome diz "lista", mas é um só item; falta o caso do mês com 31 dias
Ruído: eu faria diferente; que código feio; prefiro aspas simples
```

A última, sobre aspas, nem deveria ser assunto: uma ferramenta decide.

## Análise estática

Programas que leem o código sem executar: ESLint, SonarQube, Pylint, SpotBugs, o próprio compilador com tipos. Eles pegam variável não usada, comparação sempre verdadeira, texto do usuário indo direto para o SQL.

```python rodar
import re
codigo = """def calcular(preco, qtd, x):
    senha = "1234"
    if preco == None:
        return 0
    total = preco * qtd
    return total
    print("nunca roda")
"""
linhas = codigo.split("\n")
for i, l in enumerate(linhas, 1):
    if "== None" in l: print(i, "use 'is None'")
    if "senha = \"" in l: print(i, "senha escrita no código")
    if l.startswith("    return") and i < len(linhas) and linhas[i].startswith("    ") and not l.startswith("        "): print(i + 1, "código que nunca roda")
nomes = codigo.split("(")[1].split(")")[0].split(", ")
corpo = codigo.split("\n", 1)[1]
for n in nomes:
    if n not in corpo: print(1, "parâmetro '%s' não é usado" % n)
```

## Maus cheiros e refatoração

**Mau cheiro** não é defeito, é um sinal: função de 200 linhas, código repetido, classe que faz tudo, comentário que explica um trecho confuso, sete parâmetros. **Refatorar** é melhorar por dentro **sem mudar** o que se vê por fora. Só dá para fazer com testes, ou é loteria.

## Dívida técnica

Um atalho hoje cobra juros em toda mudança futura. Às vezes vale: a feira é sábado. O problema é a dívida que ninguém anotou. Registre, e reserve uma parte de cada ciclo para pagar.

## Normas e modelos

- **ISO/IEC 25010:** características de qualidade do produto.
- **ISO 9001:** gestão da qualidade em geral.
- **CMMI** e o brasileiro **MPS.BR:** níveis de maturidade do **processo** de uma empresa.

```ligar Junte cada termo à ideia
revisão de código = outra pessoa lê antes de entrar
análise estática = um programa lê sem executar
refatoração = melhora por dentro sem mudar por fora
dívida técnica = atalho que cobra juros depois
MPS.BR = modelo brasileiro de maturidade de processo
```

?? Um colega entregou uma mudança de 2.300 linhas e pediu revisão "rapidinho". O que propor?
== Dividir em partes que façam sentido sozinhas. Ninguém revisa 2.300 linhas com atenção.
== Se não der, sentem juntos: ele explica o caminho, e vocês leem os trechos de maior risco.

? Refatorar significa
+ melhorar a estrutura sem mudar o comportamento
- acrescentar uma função nova
- corrigir um defeito
- reescrever em outra linguagem
= Se o comportamento muda, é outra coisa.
? Por que revisões de mudanças pequenas funcionam melhor?
+ Porque quem lê consegue prestar atenção em tudo
- Porque mudanças pequenas não têm defeitos
- Porque a ferramenta limita o tamanho
- Porque não precisam de testes
= Com mil linhas, a revisão vira um "parece bom".
? Uma ferramenta avisa que o texto do usuário vai direto para o SQL, sem rodar o programa. Isso é
+ análise estática
- teste de carga
- teste de aceitação
- cobertura
= Ela examina o código parado.

# Automação e estratégia
"Vamos automatizar tudo!" Seis meses depois, a equipe conserta testes em vez de fazer o sistema. Automatizar é um investimento. Como todo investimento, tem conta.

## A conta

```python rodar
criar, manter, manual = 180, 6, 15       # minutos: criar o teste, manter por mês, fazer à mão
for vezes in [1, 4, 20, 100]:
    acumulado_auto, acumulado_mao = criar, 0
    mes = 0
    while acumulado_auto > acumulado_mao and mes < 60:
        mes += 1
        acumulado_auto += manter
        acumulado_mao += manual * vezes
    print("%3d vezes por mês: %s" % (vezes, "compensa em %d mês(es)" % mes if mes < 60 else "não compensa em 5 anos"))
```

E há um ganho fora da conta: o teste automático roda às 23h de sexta, sem cansaço e sem pular passos.

```classificar Automatizar ou fazer à mão?
Automatizar: o login, testado a cada mudança; o cálculo do frete com 40 combinações; a API que outros sistemas usam
À mão: a tela que vai mudar semana que vem; saber se a animação ficou agradável; explorar uma função nova sem roteiro
```

## Teste exploratório

Sem roteiro, mas com **missão** e tempo: "nos próximos 45 minutos, tentar perder dados de um rascunho". Você aprende, testa e decide o próximo passo ao mesmo tempo. Truques de quem é bom nisso: dois cliques rápidos, voltar no navegador no meio do pagamento, duas abas, colar 10 mil letras, desligar o wi-fi, mudar a hora do celular.

## Plano por risco

Não há tempo para testar tudo igual. Dê nota ao que pode dar errado:

$ risco = chance de falhar × estrago se falhar

```python rodar
partes = [("pagamento", 3, 5), ("busca", 4, 3), ("trocar a foto", 2, 1), ("permissões", 3, 5), ("relatório mensal", 4, 2), ("página sobre nós", 1, 1)]
for nome, chance, estrago in sorted(partes, key=lambda p: -p[1] * p[2]):
    r = chance * estrago
    print("%-18s %2d  %s" % (nome, r, "testar a fundo, automatizar" if r >= 12 else "casos principais" if r >= 6 else "olhada rápida"))
```

Quem decide o estrago é o negócio; quem estima a chance é a equipe (código novo, complicado ou que já deu problema tem chance alta).

## O plano de testes em uma página

```ordenar texto As perguntas de um plano enxuto
O que pode dar errado e doer mais?
O que vamos testar, e o que vamos deixar de fora?
Em que nível cada coisa será testada?
Que dados e ambientes precisamos?
Quem faz, e quando?
Com que resultado liberamos a versão?
```

A segunda e a última geram as conversas mais importantes. "Vamos liberar com três defeitos leves conhecidos" é uma decisão adulta, desde que seja **dita**.

## Dados de teste

Nunca copie dados reais de pessoas para o ambiente de testes sem disfarçar. Além da lei, há o clássico: o teste que mandou 5 mil e-mails para clientes de verdade.

?? Os testes automáticos levam 50 minutos. Os desenvolvedores passaram a juntar mudanças para rodar uma vez por dia. O que fazer?
== Meça o que demora. Em geral, poucos testes de tela tomam a maior parte: rode em paralelo ou troque por testes de integração.
== Separe: em 5 minutos, os essenciais a cada mudança; os demorados, algumas vezes ao dia.

? Qual teste vale mais a pena automatizar?
+ Um que é repetido a cada mudança do sistema
- Um que será feito uma única vez
- Um que avalia se a cor é bonita
- Um de uma tela que será descartada
= O custo de criar se paga na repetição.
? Pela conta de risco, o que testar primeiro?
+ O que tem alta chance de falhar e grande estrago
- O que é mais fácil de testar
- O que está em ordem alfabética
- O que nunca muda e ninguém usa
= Risco é a chance vezes o estrago.
? Teste exploratório é
+ investigar com uma missão, sem roteiro fechado
- rodar um script automático
- testar sem saber para quê
- conferir a cobertura
= A pessoa usa o que acabou de ver para decidir o próximo passo.

# Projeto: testar uma maquininha de troco
Um programa pequeno, um conjunto inteiro de decisões. A máquina recebe o preço e o valor pago e devolve o troco com o menor número de notas e moedas.

## A especificação

> O sistema recebe preço e pago, em centavos. Se o pago for menor, recusa. Se for igual, não há troco. Notas e moedas: 1000, 500, 200, 100, 50, 25, 10 e 5. O preço é sempre múltiplo de 5.

Antes de testar, **leia procurando buracos**: e se o preço for zero? E se a gaveta não tiver moedas de 10? E se pagarem com uma nota de 100 reais por um item de 5 centavos? A especificação não diz. Perguntar faz parte do teste.

## Os casos

| Técnica | Caso | Esperado |
|---|---|---|
| classe válida | 350, pago 500 | 150 = 100 + 50 |
| limite | 500, pago 500 | sem troco |
| limite | 500, pago 495 | recusa |
| limite | 495, pago 500 | 5 |
| inválida | preço −100 | recusa |
| inválida | preço 333 | recusa |
| grande | 5, pago 5000 | 4995, conferir a soma |

```python rodar
MOEDAS = [1000, 500, 200, 100, 50, 25, 10, 5]
def troco(preco, pago):
    if preco < 0 or preco % 5 or pago % 5:
        raise ValueError("valor inválido")
    if pago < preco:
        raise ValueError("falta dinheiro")
    falta, saida = pago - preco, []
    for m in MOEDAS:
        while falta >= m:
            saida.append(m)
            falta -= m
    return saida

def tenta(preco, pago):
    try: return troco(preco, pago)
    except ValueError as e: return str(e)

casos = [(350, 500, [100, 50]), (500, 500, []), (500, 495, "falta dinheiro"), (495, 500, [5]), (-100, 500, "valor inválido"), (333, 500, "valor inválido")]
for p, g, esperado in casos:
    veio = tenta(p, g)
    print("ok    " if veio == esperado else "FALHOU", p, g, veio)
```

## Testar por propriedade

Em vez de escolher exemplos, diga o que vale **sempre** e sorteie centenas:

```python rodar
import random
random.seed(7)
def troco(falta, moedas):
    saida = []
    for m in moedas:
        while falta >= m:
            saida.append(m); falta -= m
    return saida
def menor(falta, moedas):                    # a resposta certa, por força bruta
    melhor = [0] + [10**9] * falta
    for v in range(1, falta + 1):
        for m in moedas:
            if m <= v and melhor[v - m] + 1 < melhor[v]:
                melhor[v] = melhor[v - m] + 1
    return melhor[falta]
def conferir(moedas, nome):
    for _ in range(200):
        v = random.randint(1, 60) * 5
        t = troco(v, moedas)
        if sum(t) != v: return print(nome, "soma errada em", v)
        if len(t) != menor(v, moedas): return print(nome, "não é o menor: %d deu %s" % (v, t))
    print(nome, "200 sorteios, tudo certo")
conferir([200, 100, 50, 25, 10, 5], "sem falta de moedas: ")
conferir([200, 100, 50, 25, 10], "sem moeda de 5:      ")
```

A segunda função, `menor`, é lenta e simples: testa todas as possibilidades. Serve de **oráculo**, isto é, de resposta confiável para comparar. O último resultado é a descoberta: sem uma das moedas, pegar sempre a maior nem sempre dá certo. Nenhum dos sete casos escolhidos à mão mostraria isso.

## Relatório

O que entregar em um trabalho de teste: a especificação com as **dúvidas** que você levantou, a tabela de casos com a técnica de cada um, o resultado, os defeitos relatados, a cobertura e o que **não** foi testado, com o motivo.

```classificar O teste por propriedade cabe bem?
Cabe: ordenar mantém os mesmos itens; compactar e descompactar devolve o original; a soma do troco é a diferença
Cabe mal: a tela inicial está bonita; o texto do e-mail está correto; o cliente está satisfeito
```

?? Todos os testes passam. Você pode dizer que o programa está certo?
== Pode dizer: "nestas condições, com estes casos, não encontrei defeitos".
== E diga o que ficou de fora: gaveta sem moedas, valores enormes, dois pagamentos ao mesmo tempo.

? Uma propriedade que vale para qualquer troco correto é
+ a soma das notas e moedas é igual a pago menos preço
- o troco tem sempre três moedas
- o troco nunca usa notas
- o preço é sempre par
= Ela pode ser conferida em centenas de casos sorteados.
? A especificação não diz o que fazer se faltarem moedas. Quem testa deve
+ levantar a dúvida antes de decidir o resultado esperado
- inventar uma regra e seguir
- ignorar, porque não está escrito
- apagar a especificação
= Achar buracos na especificação é um dos maiores ganhos do teste.
? O que um relatório honesto de testes precisa trazer?
+ Também o que não foi testado, e por quê
- Só os testes que passaram
- Apenas a porcentagem de cobertura
- O nome de quem errou
= Quem decide a liberação precisa conhecer o risco que sobrou.
