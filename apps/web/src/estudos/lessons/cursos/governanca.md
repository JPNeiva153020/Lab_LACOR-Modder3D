mercado: Analista de governança, de risco, de continuidade, auditor de sistemas e gestor de serviços (ITSM) trabalham em bancos, governo e grandes empresas. As certificações ITIL, COBIT e ISO 27001 aparecem em editais de concurso e em vagas de coordenação.
referencias:
- [COBIT, da ISACA](https://www.isaca.org/resources/cobit). O modelo de governança mais usado, em inglês.
- Aguinaldo Aragon Fernandes e Vladimir Ferraz de Abreu. **Implantando a governança de TI**. A referência brasileira.
- [Guia de governança do TCU](https://portal.tcu.gov.br/governanca). Voltado ao setor público, em português.
- [ITIL, da PeopleCert](https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1). Gestão de serviços.
- [Cartilhas do CERT.br](https://cartilha.cert.br/). Segurança em português claro.

# Governar não é gerenciar
Numa turma de TCC, quatro pessoas trabalham muito. Uma fez a tela, outra refez a mesma tela, ninguém fez o banco, e o orientador descobriu na véspera. Faltou esforço? Não. Faltou alguém que decidisse **quem decide**.

## A diferença

- **Governança:** define a direção, quem decide, e confere se está dando certo. **Avaliar, dirigir, monitorar.**
- **Gestão:** faz acontecer dentro dessa direção. **Planejar, construir, operar, medir.**

O conselho de um clube diz: "queremos disputar a primeira divisão, gastando até tanto". O técnico escolhe o time. Se o conselho escala o jogador, a governança invadiu a gestão. Se o técnico decide endividar o clube, foi o contrário.

```classificar Governança ou gestão?
Governança: aprovar quanto a empresa investe em tecnologia; definir que risco é aceitável; exigir relatório sobre os projetos principais
Gestão: escalar o plantão do fim de semana; escolher a ferramenta de backup; distribuir as tarefas da equipe
```

## Cinco perguntas

A governança de TI procura responder:

1. **Alinhamento:** a TI ajuda a empresa a chegar aonde ela quer?
2. **Valor:** o que gastamos volta em benefício?
3. **Risco:** sabemos o que pode dar errado?
4. **Recursos:** gente, sistemas e dinheiro estão bem usados?
5. **Desempenho:** como sabemos?

## Quem responde pelo quê: RACI

- **R** (*responsible*): executa.
- **A** (*accountable*): responde pelo resultado. **Um só** por linha.
- **C** (*consulted*): dá opinião antes.
- **I** (*informed*): fica sabendo.

| Atividade | Diretor | Gerente de TI | Analista | Usuário |
|---|---|---|---|---|
| Aprovar orçamento | A | R | C | I |
| Trocar o servidor | I | A | R | I |
| Aceitar o sistema novo | I | C | R | A |

```python rodar
raci = {
    "aprovar orçamento": {"diretor": "A", "gerente": "R", "analista": "C"},
    "trocar o servidor": {"gerente": "A", "analista": "R", "diretor": "I"},
    "responder incidente": {"analista": "R", "gerente": "I"},
    "liberar acesso": {"gerente": "A", "diretor": "A", "analista": "R"},
}
for tarefa, papeis in raci.items():
    donos = [p for p, l in papeis.items() if l == "A"]
    fazem = [p for p, l in papeis.items() if l == "R"]
    aviso = "ninguém responde!" if not donos else "dois donos, nenhum dono" if len(donos) > 1 else "ok"
    print("%-20s dono: %-22s faz: %-10s %s" % (tarefa, donos, fazem, aviso))
```

Duas das quatro linhas têm problema. São exatamente as que vão dar briga.

## Sinais de falta

Projetos parados que ninguém cancela, porque ninguém é dono. Três contratos do mesmo serviço. Prioridade decidida por quem grita. A TI que diz "sim" a tudo.

Governança não é papelada. Uma equipe de quatro pessoas resolve com meia página: quem decide o quê, e quando conferimos.

?? Dois diretores constam como responsáveis finais pelo mesmo sistema. Qual é o risco?
== Quando dá certo, os dois são donos; quando dá errado, cada um achava que era o outro.
== Por isso a regra do RACI: um único **A** por linha. Os demais podem ser consultados.

? Na matriz RACI, quem responde pelo resultado é o
+ A, accountable
- R, responsible
- C, consulted
- I, informed
= Deve haver um só por atividade.
? Definir quanto risco a empresa aceita correr é papel da
+ governança
- gestão de operações
- equipe de suporte
- área de compras
= Ela avalia, dirige e monitora; a gestão executa dentro desse limite.
? "A TI apoia os objetivos da empresa?" é a pergunta do
+ alinhamento estratégico
- controle de acesso
- equipe de balanceamento de carga
- inventário
= É o primeiro foco da governança de TI.

# COBIT e as normas
Ninguém precisa inventar governança do zero. Desde os anos 1990, gente do mundo todo escreve o que funcionou. O difícil é saber qual livro abrir.

## Quem cuida do quê

```ligar Junte cada referência ao seu assunto
COBIT = governança e gestão de TI de ponta a ponta
ITIL = gestão de serviços de TI
ISO/IEC 38500 = princípios de governança de TI para a direção
ISO/IEC 27001 = gestão da segurança da informação
ISO 22301 = continuidade de negócios
PMBOK = gestão de projetos
CMMI = maturidade dos processos
```

Eles se completam. Um resumo comum: o COBIT diz **o que** precisa ser cuidado; ITIL e ISO 27001 ajudam no **como**.

## COBIT 2019 por dentro

O modelo tem 40 objetivos em cinco domínios. Um é de governança:

- **EDM:** avaliar, dirigir e monitorar.

E quatro de gestão:

- **APO:** alinhar, planejar e organizar.
- **BAI:** construir, adquirir e implementar.
- **DSS:** entregar, atender e dar suporte.
- **MEA:** monitorar, analisar e avaliar.

```classificar Em que domínio do COBIT?
APO (planejar): definir a estratégia de TI; gerenciar o orçamento; tratar riscos
BAI (construir): gerenciar mudanças; definir requisitos; implantar um sistema
DSS (entregar): atender chamados; manter a operação; garantir a continuidade
MEA (avaliar): medir o desempenho; verificar se as leis são cumpridas
```

## Da meta da empresa à tarefa

A **cascata de objetivos** é a ideia mais útil do COBIT: cada coisa que a TI faz deve levar, de degrau em degrau, a algo que alguém de fora quer.

```passos Uma cascata
Parte interessada: o aluno quer se matricular sem fila
> Começa em gente de fora da TI.
---
Meta da empresa: atendimento digital confiável
> O que a universidade quer ser.
---
Meta da TI: portal disponível e rápido na semana de matrícula
> O que cabe à tecnologia.
---
Objetivo do COBIT: gerenciar disponibilidade e capacidade
> O que cuidar.
---
Tarefa: teste de carga em janeiro
> Se alguém perguntar "por que estamos fazendo isto?", a resposta sobe a escada.
```

## Níveis de capacidade

De 0 a 5: do "incompleto" ao "otimizado", passando por executado, gerenciado, definido e medido.

```python rodar
hoje = {"mudanças": 1, "incidentes": 3, "continuidade": 0, "acessos": 2}
alvo = {"mudanças": 3, "incidentes": 3, "continuidade": 3, "acessos": 4}
for p in sorted(hoje, key=lambda p: hoje[p] - alvo[p]):
    falta = alvo[p] - hoje[p]
    print("%s %s%s%s  falta %d" % (p + " " * (13 - len(p)), "#" * hoje[p], "." * falta, " " * (5 - alvo[p]), falta))
```

Nem tudo precisa ser 5. O nível certo depende do risco. Uma padaria com nível 5 em gestão de portfólio está desperdiçando dinheiro.

## Adotar sem afogar

O COBIT não se "implanta" inteiro. Escolha os três ou quatro objetivos que mais doem, melhore, meça, siga. E desconfie de quem começa pela compra da ferramenta.

?? Uma empresa se diz "certificada em COBIT". Isso existe?
== Pessoas se certificam em COBIT; ele é um modelo, e não uma norma de certificação de empresas.
== Empresas se certificam em normas como a ISO/IEC 27001, com auditoria externa.

? O domínio de governança do COBIT chama-se
+ EDM, avaliar, dirigir e monitorar
- DSS, entregar e dar suporte
- BAI, construir e implementar
- APO, planejar e organizar
= Os outros quatro domínios são de gestão.
? A norma para a gestão da segurança da informação é a
+ ISO/IEC 27001
- ISO 9001
- ISO 14001
- ISO 22301
= A 22301 trata da continuidade, e a 9001, da qualidade.
? A cascata de objetivos do COBIT serve para
+ ligar o trabalho da TI às necessidades das partes interessadas
- ordenar os servidores por tamanho
- calcular salários
- criar senhas
= Cada tarefa deve levar a algo que importa fora da TI.

# Serviços de TI com ITIL
O usuário não quer um servidor. Quer imprimir o boleto. A virada da **gestão de serviços** é essa: parar de falar do que temos e começar a falar do que a pessoa **consegue fazer**.

## Serviço

Um meio de entregar valor sem que o cliente cuide dos custos e riscos por trás. O e-mail da empresa é um serviço; o servidor de e-mail é só um componente.

## Incidente, problema, mudança

```ligar Vocabulário essencial do ITIL
incidente = uma interrupção que precisa voltar logo
problema = a causa por trás de um ou mais incidentes
erro conhecido = causa já entendida, com solução de contorno
requisição = pedido normal, como criar um acesso
mudança = alteração planejada em um serviço
solução de contorno = o que faz funcionar enquanto não se corrige a causa
```

A impressora travou: **incidente**. Reiniciar: **contorno**. Trava toda sexta: há um **problema**. O driver é velho: causa achada. Trocar em todas as máquinas: **mudança**.

A equipe que só apaga incêndio vive de incidentes. A que melhora reserva tempo para problemas.

## Prioridade

$ prioridade = impacto × urgência

```python rodar
fila = [
    ("impressora do 2º andar", 1, 2), ("folha não fecha, prazo hoje", 3, 3),
    ("novo papel de parede", 1, 1), ("sistema de vendas fora", 3, 3),
    ("diretor sem e-mail no celular", 1, 3), ("relatório lento", 2, 1),
]
nomes = {9: "P1: agora", 6: "P2: 4 horas", 4: "P2: 4 horas", 3: "P3: 1 dia", 2: "P4: 3 dias", 1: "P5: fila"}
for nome, impacto, urgencia in sorted(fila, key=lambda f: -f[1] * f[2]):
    print("%-12s %s" % (nomes[impacto * urgencia], nome))
```

Repare no diretor. Ele é importante; o **impacto** é de uma pessoa. Uma regra combinada antes protege a equipe na hora da pressão.

## Acordos

- **SLA:** com o cliente. "95% dos incidentes P1 resolvidos em 4 horas."
- **OLA:** entre equipes internas.
- **Contrato de apoio:** com o fornecedor.

Se o fornecedor do link promete 24 horas, você não pode prometer 4. Os de baixo precisam sustentar o de cima.

E cuidado com o **SLA melancia**: verde por fora, vermelho por dentro. Todos os números batidos, e o usuário furioso, porque cada chamado foi fechado sem resolver.

## ITIL 4 em uma frase

A versão atual fala em **sistema de valor do serviço**, com sete princípios. Três deles valem em qualquer trabalho: **foque no valor**, **comece de onde você está** e **avance aos poucos, com retorno**.

```ordenar texto O caminho de um incidente grave
Registrar com hora e quem avisou
Classificar por impacto e urgência
Avisar os afetados que já estamos vendo
Restaurar o serviço, mesmo com solução de contorno
Confirmar com quem reclamou
Abrir um problema para achar a causa
```

Na quarta linha está a prioridade certa: primeiro **voltar**, depois entender. Só guarde as evidências antes de reiniciar tudo.

?? O técnico passou cinco horas procurando a causa da queda, com o sistema fora do ar. Havia uma cópia pronta para assumir em dez minutos. O que faltou?
== Separar **incidente** de **problema**. O incidente pedia restaurar.
== A investigação seguiria depois, com calma e sem ninguém parado.

? A causa desconhecida de quedas que se repetem é, no ITIL,
+ um problema
- um incidente
- uma requisição
- um acordo
= Cada queda é um incidente.
? Pedir a criação de um acesso para um funcionário novo é
+ uma requisição
- um incidente
- um problema
- um erro conhecido
= Nada quebrou. É um pedido normal e previsto.
? O link de internet é contratado com reparo em até 24 horas. A TI pode prometer 4 horas ao cliente?
+ Não, a menos que haja um segundo link ou outra garantia
- Sim, porque o cliente não vai notar
- Sim, basta escrever no SLA
- Não, porque SLA só vale para software
= A promessa ao cliente depende dos acordos que a sustentam.

# Risco: decidir antes de acontecer
Em 2017, um vírus que sequestra arquivos parou hospitais, fábricas e o tribunal de justiça de São Paulo. A correção existia havia dois meses. O risco era conhecido. A decisão de adiar é que não foi de ninguém.

## O que é risco

- **Ameaça:** o que pode causar dano. Incêndio, invasor, distração.
- **Vulnerabilidade:** a fraqueza. Sistema sem atualização.
- **Risco:** a chance de a ameaça usar a fraqueza, com o **estrago** que isso traz.

$ exposição = probabilidade × impacto

## A matriz

```python rodar
riscos = {"vírus sequestra os arquivos": (3, 5), "servidor queima": (2, 4), "vazar dados de alunos": (2, 5), "faltar luz": (4, 2), "erro ao digitar nota": (5, 1), "enchente no prédio": (1, 5)}
for p in range(5, 0, -1):
    linha = "%d |" % p
    for i in range(1, 6):
        letras = "".join(chr(97 + k) for k, v in enumerate(sorted(riscos)) if riscos[v] == (p, i))
        nivel = p * i
        linha += " %-3s%s" % (letras, "!" if nivel >= 12 else "." if nivel >= 6 else " ")
    print(linha)
print("    1    2    3    4    5  impacto   (! alto, . médio)")
for k, v in enumerate(sorted(riscos)):
    print(" ", chr(97 + k), v, riscos[v][0] * riscos[v][1])
```

Cuidado com a multiplicação: "enchente" (1 × 5) e "erro de digitação" (5 × 1) empatam em 5 e são coisas bem diferentes. Impacto que **acaba com a empresa** merece atenção mesmo que seja raro.

## Quatro respostas

```classificar Qual é a resposta ao risco?
Reduzir: instalar as atualizações toda semana; treinar a equipe contra golpes; pôr um segundo servidor
Transferir: contratar um seguro; passar o pagamento para uma empresa especializada
Evitar: não guardar o número do cartão; desistir de lançar em um país com lei incerta
Aceitar: não proteger a planilha do cardápio; ficar com o risco pequeno e registrar isso
```

**Aceitar** é legítimo, com duas condições: alguém com autoridade decidiu, e está **escrito**. Fazer de conta que não viu não é aceitar.

## Quanto gastar

$ perda anual esperada = custo de uma ocorrência × vezes por ano

```python rodar
perda = 80000 * 0.3          # R$ 80 mil, uma vez a cada 3 anos e pouco
print("sem controle: R$ %.0f por ano" % perda)
for nome, custo, nova in [("backup testado", 6000, 0.05), ("equipe 24 horas", 90000, 0.02), ("só antivírus", 1500, 0.22)]:
    resta = 80000 * nova
    print("%-16s custa %6d, sobra %6.0f de perda, saldo %+7.0f" % (nome, custo, resta, perda - resta - custo))
```

O controle mais caro reduz mais o risco e dá **prejuízo**. Segurança perfeita não existe; existe a proporcional.

A conta não precisa ser exata para ser útil. Mesmo com números aproximados, ela mostra que duas das três opções valem a pena e que uma não se paga. O que sobra depois do controle é o **risco residual**. O quanto a direção topa carregar é o **apetite a risco**.

## Registro vivo

Uma planilha com risco, dono, resposta, prazo e situação. Revista todo trimestre. Risco **sem dono** é o que vai acontecer.

?? "Nunca aconteceu em 15 anos." Isso diz que a probabilidade é zero?
== Diz que não aconteceu **até agora**, talvez em outro cenário: menos usuários, sem internet, sem criminosos interessados.
== Pergunte aos vizinhos do ramo. O histórico dos outros é mais barato que o seu.

? Contratar um seguro contra incêndio é uma forma de
+ transferir o risco
- evitar o risco
- eliminar por completo o risco
- aceitar o risco
= O prejuízo financeiro passa em parte à seguradora. O incêndio continua possível.
? O risco que permanece depois dos controles é o risco
+ residual
- inerente
- transferido
- nulo
= Ele precisa caber no apetite a risco da organização.
? Um controle custa R$ 90 mil por ano para evitar uma perda esperada de R$ 24 mil. Pela conta financeira,
+ ele não compensa
- ele compensa sempre
- ele zera o risco
- a conta não pode ser feita
= Pode haver outros motivos, como lei ou vidas em jogo, mas eles precisam ser ditos.

# Política e segurança da informação
A senha do sistema está em um papel, embaixo do teclado. O firewall de última geração custou uma fortuna. Qual dos dois decide a segurança?

## Três objetivos

- **Confidencialidade:** só vê quem pode.
- **Integridade:** só muda quem pode, e nada se altera sem querer.
- **Disponibilidade:** está lá quando se precisa.

```classificar Qual objetivo foi quebrado?
Confidencialidade: a lista de salários foi mandada para todos; um notebook sem criptografia foi roubado
Integridade: alguém mudou uma nota no sistema; o arquivo chegou corrompido
Disponibilidade: o site caiu no dia da matrícula; um vírus trancou os arquivos
```

## A ISO/IEC 27001

Ela pede um **sistema de gestão da segurança da informação** (SGSI): conhecer os ativos, avaliar os riscos, escolher controles, medir, melhorar. A norma irmã, 27002, detalha os controles, agrupados em organizacionais, de pessoas, físicos e tecnológicos.

O motor é o ciclo **PDCA**:

```ordenar texto Planejar, fazer, checar, agir
Levantar os ativos e avaliar os riscos
Implantar os controles escolhidos
Fazer auditoria interna e medir
Corrigir o que falhou e recomeçar
```

## Uma política que se lê

Política de segurança de 80 páginas é assinada, e não lida. O que funciona: uma página de princípios, assinada pela direção, e normas curtas por assunto. Boa regra diz **o que fazer**, e não só o que é proibido:

> Precisa mandar um arquivo com dados de alunos? Use a pasta compartilhada com prazo. Nunca anexe em e-mail.

## Classificar a informação

Nem tudo merece cofre. Quatro rótulos bastam: **pública**, **interna**, **confidencial**, **restrita**. Cada um com sua regra de quem vê, como manda e como descarta. Se tudo é confidencial, nada é.

## Acessos

- **Privilégio mínimo:** só o necessário.
- **Segregação de funções:** quem pede não aprova, quem aprova não paga.
- **Revisão periódica:** quem mudou de setor perde o acesso antigo.
- **Desligamento:** no mesmo dia.

```python rodar
papeis = {"comprador": {"pedir"}, "gerente": {"aprovar"}, "financeiro": {"pagar"}}
pessoas = {"Ana": ["comprador"], "Beto": ["comprador", "gerente"], "Caio": ["financeiro"], "Dora": ["gerente", "financeiro"]}
conflitos = [{"pedir", "aprovar"}, {"aprovar", "pagar"}]
for p, ps in pessoas.items():
    pode = set()
    for x in ps:
        pode |= papeis[x]
    ruim = [sorted(c) for c in conflitos if c <= pode]
    print(p, sorted(pode), "CONFLITO %s" % ruim if ruim else "ok")
```

Beto pode pedir **e** aprovar a própria compra. Talvez seja a pessoa mais honesta do mundo. O controle existe para que ninguém precise descobrir.

## LGPD na governança

A lei pede base legal para cada uso, um **encarregado** pelos dados, registro das operações, e comunicação à autoridade e aos titulares em caso de incidente que possa causar risco ou dano relevante. Isso não é tarefa só da TI: é da empresa inteira.

?? Depois de um treinamento, a empresa mandou um golpe falso por e-mail, e 30% clicaram. Punir quem clicou?
== Se clicar dá punição, na próxima vez ninguém **avisa**. E o aviso rápido é o que salva.
== Meça também quantos **relataram** o e-mail. Esse é o número que deve subir.

? Um funcionário altera a própria frequência no sistema. Foi violada a
+ integridade
- disponibilidade
- confidencialidade
- usabilidade
= O dado foi mudado por quem não podia.
? A segregação de funções evita que
+ uma mesma pessoa controle todas as etapas de um processo sensível
- duas pessoas usem o mesmo computador
- os setores conversem
- os funcionários mudem de cargo
= Fraude passa a exigir combinação entre pessoas, o que é bem mais difícil.
? Uma política de segurança eficaz
+ é curta, clara e diz o que fazer
- tem o maior número possível de proibições
- fica guardada na TI
- vale só para estagiários
= Regra que ninguém lê não protege.

# Continuidade: e se pegar fogo?
Terça, 14h. O prédio está interditado, e ninguém sabe por quanto tempo. Os sistemas estão lá dentro, e as pessoas, na calçada. O que você faz nos próximos trinta minutos? Se a resposta começa com "bom...", falta um plano.

## Continuidade e recuperação

- **Plano de continuidade de negócios (PCN):** como a **empresa** segue funcionando. Pessoas, lugares, fornecedores, papel e caneta.
- **Plano de recuperação de desastres (PRD):** como a **tecnologia** volta.

O segundo é parte do primeiro. Servidor de pé sem ninguém para atender não adianta.

## Análise de impacto

A **BIA** pergunta a cada área: o que para se este sistema parar? Em quanto tempo dói? Em quanto tempo quebra?

- **RTO:** o tempo máximo para voltar.
- **RPO:** quanto dado se aceita perder, medido em tempo.
- **MTPD:** o ponto em que o estrago fica insuportável. O RTO precisa ser menor.

```python rodar
sistemas = {"pagamento": (2, 0.25), "matrícula": (8, 1), "e-mail": (24, 24), "biblioteca": (72, 24)}
copia_a_cada, restaurar_leva = 24, 10       # horas, como é hoje
for nome, (rto, rpo) in sistemas.items():
    problemas = []
    if copia_a_cada > rpo: problemas.append("perderia até %d h, aceita %s h" % (copia_a_cada, rpo))
    if restaurar_leva > rto: problemas.append("volta em %d h, precisa em %d h" % (restaurar_leva, rto))
    print("%-11s %s" % (nome, "; ".join(problemas) or "coberto"))
```

A mesma cópia diária serve para dois e não serve para dois. Gastar igual com todos é errar nos dois lados.

## Estratégias

| Local reserva | O que tem | Volta em | Custo |
|---|---|---|---|
| Frio | espaço e energia | dias | baixo |
| Morno | equipamentos, dados de ontem | horas | médio |
| Quente | tudo rodando, dados ao vivo | minutos | alto |

Com a nuvem, o "morno" ficou barato: a infraestrutura em código, desligada, pronta para subir em outra região.

## O plano que funciona às 14h de terça

```ordenar texto As primeiras horas de uma crise
Garantir que as pessoas estão bem
Reunir quem decide, no canal combinado
Avaliar o tamanho do estrago
Declarar a crise e acionar o plano
Avisar clientes e funcionários, com a verdade
Recuperar na ordem de prioridade da análise de impacto
Voltar ao normal e escrever o que aprendemos
```

Detalhes que derrubam planos: a lista de telefones estava no servidor que caiu; só uma pessoa tinha a senha, e ela estava de férias; o plano era de 2019.

## Testar

- **Leitura em grupo:** cada um lê a sua parte.
- **Mesa** (*tabletop*): "são 14h, pegou fogo. E agora?" Uma hora de conversa, muitas surpresas.
- **Simulação técnica:** restaurar de verdade em outro lugar.
- **Interrupção real:** desligar o principal. Só para quem já passou pelos outros.

```completar texto Complete as siglas
Tempo máximo para o sistema voltar: {{RTO}}
Quanto de dado se aceita perder: {{RPO}}
Análise que descobre o que dói mais parar: {{BIA}}
Plano que trata da parte tecnológica: {{PRD}}
```

?? O teste de restauração mostrou que voltar leva 10 horas, e o RTO do pagamento é de 2. Há dois caminhos. Quais?
== **Investir** para baixar o tempo, como uma réplica pronta. Ou **negociar** o RTO com o negócio, mostrando o custo de cada opção.
== O único caminho errado é deixar o papel dizendo 2 sabendo que são 10.

? O RPO de um sistema é de 1 hora, e a cópia é feita uma vez por dia. Então
+ pode-se perder até 24 horas de dados, mais do que o aceito
- está tudo dentro do combinado
- o sistema volta em 1 hora
- a cópia é frequente demais
= Para cumprir, a cópia precisa ser ao menos de hora em hora.
? A análise de impacto no negócio (BIA) serve para
+ descobrir quais processos são críticos e em quanto tempo
- escolher a marca do servidor
- calcular o imposto do ano
- demitir setores
= Dela saem o RTO e o RPO de cada um.
? O exercício de mesa (tabletop) é
+ uma conversa guiada sobre um cenário de crise
- o desligamento real do servidor principal da empresa
- a troca dos móveis do escritório
- um teste de velocidade da rede
= É barato e revela falhas do plano sem parar nada.

# Auditoria de sistemas
"Está tudo certo", disse o gerente. O auditor respondeu: "Ótimo. Pode me mostrar?" Auditoria é a profissão de trocar **confiança** por **evidência**.

## O que é

Um exame **independente** e metódico para dizer se controles existem, funcionam e seguem o combinado (lei, norma, política).

- **Interna:** gente da empresa, ligada à alta direção, e não à área auditada.
- **Externa:** outra empresa. Obrigatória para bancos e companhias abertas.

Independência é a palavra-chave. Ninguém audita o que ajudou a fazer.

## Tipos de controle

```classificar Que tipo de controle é?
Preventivo: exigir duas pessoas para aprovar um pagamento; pedir senha e código no celular; trancar a sala do servidor
Detectivo: conferir os registros de acesso; comparar o caixa com o banco todo dia; alarme de gravação fora do horário
Corretivo: restaurar uma cópia; bloquear a conta invadida; desfazer a mudança com defeito
```

## O caminho

```ordenar texto As fases de uma auditoria
Definir o escopo e os critérios
Entender o processo e seus riscos
Escolher os testes e a amostra
Coletar evidências
Avaliar e discutir os achados com a área
Escrever o relatório com recomendações
Voltar depois para ver se foi corrigido
```

## Evidência

Boa evidência é **suficiente**, **confiável** e **relevante**. Do mais fraco ao mais forte: o que disseram, o que o documento diz, o que eu observei, o que eu mesmo refiz.

```python rodar
# Teste do auditor: quem saiu da empresa ainda tem acesso?
desligados = {"beto": "2026-10-02", "lia": "2026-11-15", "rui": "2026-12-01"}
acessos = [("ana", "2026-12-20"), ("lia", "2026-12-18"), ("caio", "2026-12-21"), ("beto", "2026-09-30")]
ativos = {"ana", "caio", "lia", "rui"}
for nome, dia in desligados.items():
    usos = [d for n, d in acessos if n == nome and d > dia]
    if nome in ativos:
        print("%-5s saiu em %s e a conta está ativa%s" % (nome, dia, " E FOI USADA em %s" % usos if usos else ""))
```

Duas listas cruzadas valem mais que dez entrevistas. É o que se chama de **técnica de auditoria assistida por computador**.

## O achado bem escrito

Cinco partes: a **condição** (o que encontrei), o **critério** (como deveria ser), a **causa**, o **efeito** e a **recomendação**.

> Duas de três contas de pessoas desligadas continuam ativas (condição). A norma pede bloqueio em 24 horas (critério). O RH avisa a TI só no fim do mês (causa). Uma delas foi usada 33 dias depois da saída (efeito). Integrar o desligamento do RH ao sistema de acessos (recomendação).

Repare que a causa **não** é "a TI esqueceu". É um processo.

## Trilha de auditoria

O registro de quem fez o quê, quando e de onde. Para valer, ele não pode ser alterado por quem é registrado. Guarde fora do sistema, com hora confiável, e decida o prazo. Senha não vai para a trilha, nunca.

## Do outro lado da mesa

Vai ser auditado? Não esconda, não invente, não corra para criar o documento na véspera (a data aparece). Diga "não temos, e o plano é este". Auditor respeita plano e desconfia de perfeição.

?? O administrador do sistema é também quem cuida dos registros de auditoria dele. Qual é o problema?
== Ele pode apagar o próprio rastro.
== Mande os registros, na hora, para um lugar em que ele só possa **acrescentar**, administrado por outra pessoa.

? Conferir diariamente o caixa com o extrato do banco é um controle
+ detectivo
- preventivo
- corretivo
- físico
= Ele descobre a diferença depois que ela aconteceu.
? A qualidade mais importante de um auditor em relação à área auditada é
+ a independência
- a amizade
- a rapidez
- a chefia
= Quem depende da área, ou ajudou a fazer, não avalia com isenção.
? Qual evidência é a mais forte?
+ O próprio auditor refazer o teste e ver o resultado
- O gerente afirmar que funciona
- Um manual que descreve o controle
- Um colega contar que já viu funcionar
= Evidência obtida diretamente vale mais que relato.

# Medir, contratar e entregar valor
"A TI gasta demais." "A TI faz milagre com pouco." As duas frases são ditas na mesma empresa, no mesmo dia. Quem tem números encerra a conversa.

## Indicadores

- **De resultado** (KGI, *lag*): chegamos? "Disponibilidade no mês: 99,7%." Aparece tarde.
- **De desempenho** (KPI, *lead*): estamos no caminho? "92% das atualizações em dia." Dá tempo de agir.

Um bom indicador tem dono, fórmula, meta, frequência e, acima de tudo, uma **decisão** ligada a ele. Se o número mudar e ninguém fizer nada diferente, pare de medir.

> "Quando uma medida vira meta, deixa de ser boa medida." É a ideia conhecida como lei de Goodhart.

## Balanced Scorecard

Robert Kaplan e David Norton propuseram olhar quatro lados ao mesmo tempo:

```classificar Em que perspectiva do BSC?
Financeira: custo de TI por aluno; economia com o contrato novo
Cliente: satisfação com o atendimento; tempo para liberar um acesso
Processos internos: mudanças que deram errado; incidentes repetidos
Aprendizado: horas de treinamento; pessoas que sabem operar o sistema crítico
```

Só o financeiro engana: cortar treinamento melhora o número deste ano e estraga o do próximo.

## Escolher projetos

Há 30 pedidos e dinheiro para 6. **Gestão de portfólio** é decidir quais, com critério à vista:

```python rodar
pesos = {"estratégia": 4, "retorno": 3, "risco baixo": 2, "obrigação legal": 5}
projetos = {
    "adequação à LGPD": {"estratégia": 2, "retorno": 1, "risco baixo": 4, "obrigação legal": 5},
    "app do aluno": {"estratégia": 5, "retorno": 3, "risco baixo": 2, "obrigação legal": 0},
    "trocar o ERP": {"estratégia": 4, "retorno": 4, "risco baixo": 1, "obrigação legal": 0},
    "painel do diretor": {"estratégia": 2, "retorno": 2, "risco baixo": 5, "obrigação legal": 0},
}
nota = lambda p: sum(pesos[c] * v for c, v in projetos[p].items())
for p in sorted(projetos, key=nota, reverse=True):
    print("%3d  %s" % (nota(p), p))
```

A nota não manda; ela **organiza a conversa**. Se todos odiarem o resultado, algum peso está errado, e descobrir qual já valeu a reunião.

## Contratar

Terceirizar passa o **trabalho**, e não a **responsabilidade**. O contrato precisa dizer: o que será entregue e como se mede, o nível de serviço e a multa, de quem são os **dados** e o código, sigilo, e o que acontece **na saída**. A última cláusula é a que mais falta, e a que mais custa.

No setor público brasileiro, há regras próprias de planejamento, licitação e fiscalização, hoje com base na lei 14.133 de 2021.

## Mostrar valor

```ligar Traduza da língua da TI para a do negócio
99,9% de disponibilidade = a loja virtual ficou menos de 45 minutos fora no mês
migramos o banco = o relatório que levava 1 hora sai em 2 minutos
corrigimos 40 vulnerabilidades = fechamos a porta usada no ataque ao concorrente
reduzimos a dívida técnica = pedidos de mudança saem na metade do tempo
```

?? O indicador "chamados fechados por técnico" subiu 40%, e a satisfação caiu. O que houve?
== Mediram **quantidade**, e as pessoas deram quantidade: chamados fáceis primeiro, difíceis fechados sem solução.
== Combine medidas que se equilibram: resolvidos na primeira vez, reabertos, satisfação.

? O Balanced Scorecard acrescenta à visão financeira as perspectivas de
+ clientes, processos internos e aprendizado
- marketing, vendas e estoque
- passado, presente e futuro
- hardware, software e redes
= Ele equilibra o resultado de hoje com o que sustenta o de amanhã.
? Ao terceirizar um serviço, a empresa
+ continua responsável por ele perante os clientes
- deixa de ter qualquer responsabilidade
- não precisa mais medir
- perde o direito aos dados
= Passa a execução, e não a responsabilidade.
? Um indicador só faz sentido se
+ alguma decisão depende dele
- for calculado todo dia
- for sempre verde
- tiver muitas casas decimais
= Medir o que não muda nada é desperdício.

# Mudanças sem susto
A maioria das quedas não vem de hackers nem de incêndios. Vem de **nós mesmos**: alguém mudou alguma coisa. Por isso, controlar mudança é o controle que mais devolve.

## Tipos

- **Padrão:** repetida, conhecida, de baixo risco. Já está aprovada de antemão.
- **Normal:** passa por avaliação.
- **Emergencial:** não pode esperar. Aprova-se rápido e documenta-se **depois**, no mesmo dia.

```classificar Que tipo de mudança?
Padrão: criar uma conta com o roteiro de sempre; trocar uma impressora igual
Normal: atualizar o banco de dados; mudar a regra do cálculo da mensalidade
Emergencial: fechar uma falha que está sendo atacada agora; voltar um sistema fora do ar
```

Se 40% das mudanças são emergenciais, a emergência é o planejamento.

## As perguntas antes de mexer

O ITIL já ensinou isso com sete erres. Em português direto: quem pediu? Por quê? O que se ganha? O que pode dar errado? De que recursos precisa? Quem executa? Com que **outras** mudanças ela esbarra?

E a oitava, a mais importante: **como desfazer?**

```ordenar texto O roteiro de uma mudança normal
Registrar o pedido com o motivo
Avaliar risco e quem é afetado
Testar em um ambiente parecido
Aprovar com data e janela marcadas
Fazer a cópia e confirmar a volta atrás
Executar e conferir com uma lista
Encerrar e comparar com o previsto
```

## Conselho ou esteira?

O comitê semanal (CAB) aprovava tudo em reunião. Os estudos com equipes de software mostram que aprovação por gente distante do código atrasa **sem** reduzir falhas. O caminho atual: o controle vai para dentro da esteira. Revisão por um colega, testes automáticos, publicação gradual, volta em um clique. Tudo registrado, o que agrada também ao auditor.

O comitê continua útil para o que é grande, raro e atravessa áreas.

## Configuração: saber o que se tem

O **CMDB** é o inventário dos itens e de suas ligações. Responde a "se eu mexer aqui, quem sente?". Só vale se atualizado, e só se atualiza sozinho. Preenchido à mão, mente em dois meses.

```python rodar
mudancas = [("seg", "padrão", True), ("ter", "normal", True), ("qua", "emergencial", False), ("qui", "normal", True), ("sex", "normal", False), ("sex", "emergencial", True), ("sex", "normal", False)]
total = len(mudancas)
falhas = [m for m in mudancas if not m[2]]
print("taxa de falha: %.0f%%" % (100 * len(falhas) / total))
print("emergenciais:  %.0f%%" % (100 * sum(m[1] == "emergencial" for m in mudancas) / total))
por_dia = {}
for dia, _, ok in mudancas:
    a, b = por_dia.get(dia, (0, 0))
    por_dia[dia] = (a + 1, b + (not ok))
for dia in ["seg", "ter", "qua", "qui", "sex"]:
    a, b = por_dia[dia]
    print(dia, "#" * a, "falhas: %d" % b)
```

Sete mudanças são poucas para concluir. Mas a sexta-feira já merece uma pergunta.

## Pessoas também mudam

Sistema novo com gente contrariada fracassa. Conte **por que** antes de contar **o quê**, envolva quem usa, treine com casos reais, tenha apoio por perto no primeiro dia, e agradeça quem apontar defeito.

?? Um técnico "só reiniciou um serviço" às 11h, sem avisar. Meia hora de vendas perdida. Bronca nele?
== Pergunte primeiro: ele tinha como saber que aquilo afetava as vendas? Havia um caminho **fácil** para avisar?
== Se o processo leva três dias para aprovar um reinício, as pessoas vão pular o processo. Conserte o caminho.

? Uma mudança de baixo risco, repetida e com roteiro conhecido é chamada de
+ padrão
- emergencial
- normal
- proibida
= Ela já tem aprovação prévia.
? A pergunta mais importante antes de executar uma mudança é
+ como desfazer se der errado?
- quem vai levar a culpa?
- quanto tempo durou a última?
- que cor terá a tela?
= Sem volta atrás, qualquer erro vira crise.
? O CMDB serve para
+ saber quais itens existem e como dependem uns dos outros
- guardar as senhas da equipe
- registrar as férias
- medir a velocidade da internet
= Ele permite prever quem será afetado por uma mudança.

# Projeto: governança para o laboratório
Um laboratório de robótica da universidade tem 60 alunos, 8 robôs, impressoras 3D, um site e nenhuma regra escrita. Na semana passada, sumiram um motor e o acesso à conta do site: quem tinha a senha se formou. A coordenação pede: "organize isto, **sem** burocracia".

## 1. Quem decide

Uma tabela de cinco linhas:

| Decisão | Responde (A) | Faz (R) |
|---|---|---|
| comprar peças | coordenação | monitor |
| emprestar equipamento | monitor | monitor |
| publicar no site | líder de comunicação | equipe |
| dar e tirar acessos | líder técnico | líder técnico |
| usar robô de competição | capitão | equipe |

## 2. Inventário

Você não protege o que não sabe que tem. Comece pelos **ativos**: robôs, computadores, contas, domínio do site, arquivos dos projetos, fotos de alunos (dados pessoais!).

```python rodar
ativos = [  # nome, valor para o lab (1 a 5), tem dono, tem cópia ou reserva
    ("conta do site", 5, False, False), ("robô campeão", 5, True, False),
    ("código dos robôs", 5, True, True), ("fotos dos alunos", 3, False, True),
    ("impressora 3D", 3, True, False), ("multímetros", 1, False, True),
]
def urgencia(a):
    nome, valor, dono, reserva = a
    return valor * ((not dono) + (not reserva))
for a in sorted(ativos, key=urgencia, reverse=True):
    falta = [t for t, tem in [("dono", a[2]), ("reserva", a[3])] if not tem]
    print("%2d  %-18s falta: %s" % (urgencia(a), a[0], ", ".join(falta) or "nada"))
```

O topo da lista é a conta do site. Confere com a semana passada.

## 3. Três regras, e não trinta

```classificar Regra boa ou burocracia?
Boa: toda conta pertence ao laboratório e tem duas pessoas com acesso; saiu do lab, perde o acesso no mesmo dia; pegou equipamento, registra com foto e data
Burocracia: três assinaturas para usar o multímetro; relatório diário de quem entrou; formulário em papel para pedir a senha do wi-fi
```

O teste de cada regra: que **risco** ela reduz, e o custo é menor que ele?

## 4. O serviço

Defina o que o laboratório **oferece**: impressão em até 3 dias, empréstimo por 7, ajuda às terças. Isso é um catálogo de serviços, e cabe em um cartaz.

## 5. Continuidade

```passos O exercício de mesa do laboratório
"Hoje é véspera da competição, e o computador com o código queimou."
> Quem percebe? Quem decide? Leia em voz alta para o grupo.
---
"O código está no Git?" "Está... menos o ajuste de ontem."
> Primeira descoberta: o combinado precisa ser enviar no fim de cada treino.
---
"Que outro computador compila?" "O da Lia." "Ela viaja hoje."
> Segunda: ter dois computadores prontos.
---
"E a calibração dos sensores?" "Num papel."
> Terceira: foto do papel na pasta do projeto.
```

Vinte minutos, três melhorias, custo zero.

## 6. Medir

Quatro números por mês: equipamentos devolvidos no prazo, impressões entregues em 3 dias, contas com duas pessoas, dias desde o último sumiço. Um quadro na parede basta.

## O que entregar

Duas páginas: papéis, regras, catálogo, plano para três crises, indicadores e a data da próxima revisão. Se passar disso, ninguém lê, e você voltou ao começo.

?? O capitão da equipe resiste: "sempre foi na confiança, e funcionava". O que responder?
== A confiança continua. A regra existe para quando a pessoa de confiança **se forma**, viaja ou esquece.
== Comece pelo que **ele** ganha: robô reservado no nome dele na véspera da prova.

? O primeiro passo para proteger os ativos do laboratório é
+ saber quais existem e quem cuida de cada um
- comprar câmeras
- trocar todas as senhas
- proibir empréstimos
= Sem inventário, não se sabe nem o que sumiu.
? Uma regra só deve existir se
+ reduzir um risco que valha mais que o trabalho que ela dá
- for igual à de uma grande empresa
- tiver pelo menos três assinaturas
- for difícil de cumprir
= Controle proporcional é cumprido; exagerado é contornado.
? A conta do site ficou inacessível porque só um formado tinha a senha. A regra que evitaria isso é
+ contas do laboratório, com pelo menos duas pessoas com acesso
- senhas mais compridas
- trocar de fornecedor todo ano
- escrever a senha no quadro
= O problema era depender de uma única pessoa.
