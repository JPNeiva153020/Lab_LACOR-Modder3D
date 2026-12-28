mercado: Empresas contratam para cuidar de privacidade, licenças e acessibilidade. E entender de lei evita que o seu próprio projeto nasça com problema.
referencias:
- [Lei Geral de Proteção de Dados](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm), Lei 13.709/2018, texto oficial.
- [Marco Civil da Internet](https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2014/lei/l12965.htm), Lei 12.965/2014, texto oficial.
- [Código de Ética da Sociedade Brasileira de Computação](https://www.sbc.org.br/) e os guias da [ANPD](https://www.gov.br/anpd/).
- Paulo Cesar Masiero. **Ética em computação**. Livro brasileiro, usado em muitos cursos.
- Virginia Eubanks. **Automating inequality**, e Cathy O'Neil. **Algoritmos de destruição em massa**.

# A computação muda o mundo
> Ética, Inclusão
Um programa que você escreve numa tarde pode decidir quem recebe um empréstimo, que notícia alguém lê ou se um avião corrige a rota. Poucas profissões têm um poder tão grande e tão invisível. Esta matéria é sobre usá-lo bem.

## Tecnologia não é neutra

Um martelo serve para casas e para vidraças. Mas programas não são martelos: eles trazem **decisões embutidas**. Que campos o formulário tem? Quem aparece primeiro na lista? O que acontece com quem não tem celular? Alguém escolheu, mesmo que sem notar.

Dois exemplos opostos do mesmo poder:

- O **Pix**, lançado em 2020, levou pagamento instantâneo e gratuito a milhões de pessoas que mal usavam bancos.
- Sistemas de pontuação sem explicação já negaram serviços a pessoas que nunca souberam o motivo, nem a quem reclamar.

## Efeitos em camadas

```passos Um aplicativo de entregas, visto em ondas
efeito direto: a comida chega em casa
> É o que a equipe planejou.
---
segundo efeito: restaurantes que vivem só de entrega; motos por toda parte
> Ninguém pediu isso numa história de usuário.
---
terceiro efeito: trabalhadores sem vínculo definido, e um algoritmo como chefe
> Novas leis e disputas na justiça.
---
quarto efeito: ruas, trânsito e hábitos diferentes
> A cidade mudou. Pergunte sempre: "e depois, o que acontece?".
```

## Quem é afetado?

Os **interessados** (*stakeholders*) vão além de quem usa. Num sistema de câmeras da escola: a direção usa, os alunos são filmados, os pais se preocupam, os funcionários também aparecem. Só um desses grupos costuma estar na reunião.

Um exercício rápido, antes de começar qualquer projeto:

1. Quem ganha com isto?
2. Quem pode ser prejudicado, mesmo que por engano?
3. Quem ficou de fora e nem vai reclamar?
4. O que acontece se der muito certo? E se cair em mãos erradas?

## O que a escala faz

Um funcionário com um preconceito prejudica dezenas. Um programa com o mesmo preconceito prejudica todos, do mesmo jeito, todos os dias:

```python rodar
def prejudicados(decisoes_por_dia, erro, dias): return int(decisoes_por_dia * erro * dias)
print("um atendente, 2%% de erro, por ano:  %7d" % prejudicados(40, 0.02, 250))
print("um sistema,  2%% de erro, por ano:   %7d" % prejudicados(100000, 0.02, 365))
print("um sistema 'melhor', 0.5%%, por ano: %7d" % prejudicados(100000, 0.005, 365))
```

O sistema com quatro vezes menos erros que o atendente ainda erra com quase mil vezes mais gente. "É melhor que um humano" não basta: é preciso um caminho para **corrigir** cada erro.

## O computador na história do trabalho

Toda tecnologia extinguiu ocupações e criou outras. Datilógrafos sumiram, e surgiram programadores. O saldo pode até ser positivo **na média**, mas a média não paga as contas de quem perdeu o emprego aos 50 anos. A pergunta séria não é só "quantos empregos?", e sim "para quem, onde e com que apoio na mudança?".

?? Uma escola quer reconhecimento facial na entrada, para controlar presença. Liste dois benefícios, dois riscos e uma alternativa.
== Benefícios: rapidez e aviso aos pais. Riscos: erros maiores com alguns grupos, e um banco de rostos de menores, que é dado sensível e não se troca se vazar.
== Alternativa: um cartão com código, que cumpre a finalidade guardando muito menos.

? Por que se diz que um programa não é neutro?
+ Porque ele carrega as decisões de quem o projetou
- Porque ele tem preferências próprias
- Porque é escrito em inglês
- Porque consome energia
= O que incluir, o que ignorar e o que mostrar primeiro são escolhas humanas.
? Quem são os interessados (stakeholders) de um sistema de câmeras?
+ Todos os afetados, inclusive os que são filmados
- Apenas quem comprou o sistema
- Somente os programadores
- Só quem assiste às imagens
= Quem não usa também pode sofrer os efeitos.
? Por que um erro pequeno em um sistema automático pode ser grave?
+ Ele se repete em larga escala, com muitas pessoas
- Computadores nunca erram
- Ele nunca aparece em nenhum dos testes feitos pela equipe
- Porque não há eletricidade
= Uma taxa baixa multiplicada por milhões de decisões atinge muita gente.

# Ética: decidir quando não há resposta pronta
> Ética
A lei diz o mínimo. A ética começa depois dela: o que é permitido, mas será que é certo? Não é uma questão de gosto. Há séculos de reflexão para nos ajudar a pensar com método.

## Três lentes

- **Consequências** (utilitarismo): o que produz mais bem para mais gente? Fraqueza: pode sacrificar uma minoria.
- **Deveres** (Kant): há coisas que não se fazem, mesmo que deem certo. Eu aceitaria que **todos** fizessem o mesmo? Fraqueza: deveres entram em conflito.
- **Virtudes** (Aristóteles): o que faria uma pessoa honesta, corajosa, justa? Fraqueza: diz pouco sobre o caso concreto.

Um bom hábito é olhar pelas três. Quando elas concordam, vá em frente. Quando discordam, você achou um **dilema**, e vale conversar com mais gente.

```passos Você achou uma falha grave no sistema de um cliente
o fato: qualquer pessoa consegue ver os exames dos pacientes
> Primeiro, o que se sabe com certeza.
---
consequências: calar evita vergonha agora; se vazar, milhares são prejudicados
> A balança pende para avisar.
---
deveres: a confiança do paciente não é nossa para gastar
> Avisar, de novo.
---
virtudes: uma pessoa honesta e corajosa contaria, com calma e por escrito
> As três concordam. O difícil não é saber, é FAZER.
---
como: ao responsável, por escrito, com o conserto proposto; se for ignorado, subir um degrau
> E nunca explorar a falha "para provar", nem publicar antes do conserto.
```

## O código da profissão

A **SBC** tem um código de ética, e a **ACM**, a maior associação mundial, também. As ideias em comum:

- contribuir para o bem-estar das pessoas;
- evitar causar dano;
- ser honesto sobre o que sabe e o que não sabe;
- não discriminar;
- respeitar privacidade, sigilo e propriedade intelectual;
- só aceitar trabalho para o qual tem competência.

## "Eu só cumpri ordens"

No escândalo dos carros a diesel da Volkswagen, revelado em 2015, um programa detectava quando o carro estava em teste e **mudava** as emissões. Alguém escreveu aquele código. Engenheiros foram condenados à prisão. "Mandaram fazer" não os livrou.

No outro extremo está o acaso: em 1983, o soviético Stanislav Petrov viu o sistema anunciar mísseis chegando. Desconfiou da máquina, não acionou o ataque e estava certo: era um erro. Manter um **humano** capaz de discordar já evitou o pior.

## Perguntas de bolso

- Eu contaria isto à minha família?
- E se fosse notícia amanhã?
- E se fosse feito **comigo**?
- Quem não está na sala para se defender?

## Discordar no trabalho

Fale cedo, com fatos e uma alternativa. "Se guardarmos o CPF, precisaremos protegê-lo; dá para usar só o número da matrícula" funciona melhor que "isso é antiético". Registre por escrito. Se for ilegal, recuse e procure os canais de denúncia ou um advogado.

?? Seu chefe pede para o aplicativo coletar a localização das pessoas o dia todo, "porque um dia pode ser útil". O que você responde?
== Pergunte a finalidade. Coletar sem finalidade definida contraria a LGPD, e cada dado guardado é um risco.
== Ofereça uma saída: pedir a localização só na hora do uso, com explicação, e não guardá-la.

? A pergunta "e se todos fizessem o mesmo?" vem da ética
+ dos deveres
- das consequências
- das virtudes
- do mercado
= É a ideia de Kant: agir por regras que poderiam valer para todos.
? Você encontra uma falha de segurança em um sistema alheio. A conduta correta é
+ avisar o responsável em particular e dar tempo para o conserto
- publicar os detalhes na internet no mesmo dia, para alertar todos
- copiar os dados para provar
- ignorar
= Chama-se divulgação responsável, e protege quem usa o sistema.
? Qual afirmação combina com os códigos de ética da área?
+ Aceitar apenas trabalho para o qual se tem competência
- Obedecer sempre ao cliente, sem questionar
- Esconder as limitações do sistema
- Guardar todos os dados possíveis
= Honestidade sobre os próprios limites é um dos princípios centrais.

# Privacidade e a LGPD
> LGPD
"Não tenho nada a esconder." Então por que fecha a porta do banheiro? Privacidade não é esconder coisa errada. É poder **escolher** quem sabe o quê sobre você.

## O que é dado pessoal

É qualquer informação ligada a uma pessoa identificada **ou identificável**. Nome, claro. Mas também a placa do carro, o endereço IP, a voz. Alguns são **sensíveis**: origem racial, religião, opinião política, saúde, vida sexual, genética e biometria.

@lgpd

Tirar o nome não basta. Combinações entregam a pessoa:

```python rodar
import random
random.seed(4)
pessoas = [(random.randint(1, 365), random.randint(1950, 2015), random.choice("MF"), random.randint(1, 40)) for i in range(1500)]
def unicos(chave):
    conta = {}
    for p in pessoas:
        k = chave(p); conta[k] = conta.get(k, 0) + 1
    return 100 * sum(1 for p in pessoas if conta[chave(p)] == 1) / len(pessoas)
print("só o sexo:                       %5.1f%% únicos" % unicos(lambda p: p[2]))
print("ano de nascimento e sexo:        %5.1f%%" % unicos(lambda p: (p[1], p[2])))
print("nascimento completo e sexo:      %5.1f%%" % unicos(lambda p: (p[0], p[1], p[2])))
print("nascimento, sexo e bairro:       %5.1f%%" % unicos(lambda p: p))
```

Numa cidade de 1.500 habitantes, a data de nascimento e o sexo já apontam quase todo mundo, sem nome nenhum. Em cidades grandes, basta juntar o bairro ou o CEP: a pesquisadora Latanya Sweeney estimou que esses três dados identificavam 87% dos moradores dos Estados Unidos.

## Quem é quem

- **Titular:** a pessoa a quem os dados se referem.
- **Controlador:** quem decide para que usar.
- **Operador:** quem trata os dados em nome dele, como uma empresa de nuvem.
- **Encarregado:** o contato para o público e para a autoridade.
- **ANPD:** a Agência Nacional de Proteção de Dados, que orienta, fiscaliza e pune.

## Precisa de um motivo legal

Tratar dados exige uma **base legal**. Consentimento é a mais famosa, e é só uma de dez. Outras: cumprir uma lei, executar um contrato, proteger a vida, legítimo interesse. A loja não precisa pedir licença para usar seu endereço na entrega que você comprou. Para mandar propaganda, a conversa é outra.

O consentimento precisa ser **livre, informado e inequívoco**, para um fim determinado, e poder ser retirado com a mesma facilidade. Caixinha já marcada não serve.

## Os princípios

```passos Um formulário de inscrição para um torneio
nome, idade, escola, CPF, religião, renda, foto, endereço, telefone
> "Vai que um dia precisa."
---
finalidade: para que serve cada um?
> Religião e renda: para nada. Fora.
---
necessidade: dá para cumprir com menos?
> Endereço? Só a cidade. Idade? Só a categoria. CPF? Só se o certificado exigir.
---
transparência: "usamos seu telefone para avisar de mudanças no horário"
> Ao lado do campo, e não numa página que ninguém lê.
---
prazo: apagar os telefones 30 dias depois do torneio
> Dado que não existe não vaza.
---
nome, categoria, escola, cidade, telefone
> De nove campos para cinco. O formulário ficou mais curto, e mais gente vai terminar.
```

## Direitos do titular

Confirmar que há tratamento, acessar, corrigir, levar para outro serviço, apagar o que foi tratado com consentimento, saber com quem foi compartilhado e pedir **revisão** de decisões automáticas.

## Crianças e adolescentes

O tratamento deve atender ao **melhor interesse** deles, e para crianças a LGPD prevê o consentimento de um dos pais ou responsável. Desde março de 2026 vale também o **ECA Digital** (Lei 15.211/2025), com deveres para serviços que menores possam acessar: verificação de idade confiável, ferramentas para os pais e limites à publicidade dirigida. A fiscalização é da ANPD.

## Punições

De advertência a multa de até 2% do faturamento, limitada a R$ 50 milhões por infração, além de bloqueio dos dados. E há o dano que não se mede: perder a confiança.

?? Um professor publica no mural a lista de notas com nome completo. Tem problema? E se usar só a matrícula?
== Nota ligada ao nome é dado pessoal, e expor a turma não é necessário para informar cada aluno.
== A matrícula ajuda pouco se todos conhecem as dos colegas. O melhor é cada um ver só a sua.

? Qual destes é um dado pessoal sensível, pela LGPD?
+ Informação sobre saúde
- Nome da rua
- Placa do carro
- Endereço de e-mail
= Os outros também são dados pessoais, mas os sensíveis têm proteção reforçada.
? O princípio da necessidade significa
+ coletar apenas o mínimo para a finalidade
- coletar tudo o que for possível
- pedir sempre o CPF
- guardar os dados para sempre
= Menos dados, menos risco para todos.
? Quem decide para que os dados pessoais serão usados é o
+ controlador
- titular
- operador
- encarregado
= O operador age por ordem dele, e o titular é a pessoa dona dos dados.

# Marco Civil e a vida em rede
> Marco Civil, Ética
Antes de 2014, a internet brasileira não tinha uma lei própria. Juízes decidiam casos iguais de formas opostas. O **Marco Civil da Internet** (Lei 12.965/2014), construído com consulta pública, ficou conhecido como a "constituição da internet" do país.

## Três pilares

- **Liberdade de expressão**, com responsabilidade.
- **Privacidade:** o conteúdo das comunicações é inviolável, salvo ordem judicial.
- **Neutralidade da rede:** o provedor deve tratar todos os pacotes com igualdade, sem distinguir por conteúdo, origem ou serviço.

```passos O que a neutralidade impede
sua operadora vende internet e também tem um serviço de filmes
> Até aqui, tudo normal.
---
o concorrente começa a travar, só ele
> Tentador para a operadora, que quer vender o seu.
---
"pague mais R$ 10 e ele volta a ficar rápido"
> É isto que a neutralidade proíbe: escolher vencedores no meio do caminho.
---
priorizar chamadas de emergência ou conter um ataque: pode
> Há exceções técnicas, previstas em regulamento.
```

## Registros

O provedor de **conexão** guarda por 1 ano quem usou qual endereço IP e quando. O de **aplicação**, por 6 meses os acessos ao serviço. Só entrega com ordem judicial. É assim que se investiga um golpe: a página informa o IP e a hora, e a operadora diz de quem era a linha.

Repare no limite: são registros de acesso, e não o conteúdo das conversas.

## Quem responde pelo que é publicado?

O **autor**, sempre. E a plataforma? Pelo texto do artigo 19, ela só respondia se descumprisse uma ordem judicial, com exceção de imagens íntimas divulgadas sem consentimento, em que bastava a notificação da vítima.

Em junho de 2025, o Supremo Tribunal Federal decidiu, por 8 votos a 3, que essa regra era **parcialmente inconstitucional**. Em linhas gerais, em várias situações a plataforma pode responder se for notificada e não agir, e tem deveres maiores diante de conteúdos muito graves. Para crimes contra a honra, a regra da ordem judicial continua, e mensagens privadas têm tratamento à parte. O tribunal pediu que o Congresso faça uma lei nova. Se você trabalha com isso, confira a situação atual: o tema está em movimento.

É um equilíbrio delicado. Exigir pouco deixa vítimas sem defesa. Exigir demais leva as empresas a apagar tudo o que for polêmico, por medo.

## Crimes digitais

- **Invadir dispositivo** alheio é crime (artigo 154-A do Código Penal, da chamada Lei Carolina Dieckmann, de 2012), com pena aumentada em 2021.
- **Estelionato** por meio eletrônico tem pena própria e mais alta.
- Divulgar cena íntima sem consentimento, perseguir (*stalking*) e praticar racismo pela internet também são crimes.

"Era só brincadeira" e "a senha era fácil" não são defesas.

## Desinformação

Mentiras são mais novas e surpreendentes que a verdade, e por isso correm mais. Um modelo simples mostra o que um pouco de freio faz:

```python rodar
def alcance(repassam, rodadas=10, contatos=8, inicio=5):
    total = atual = inicio
    for r in range(rodadas):
        atual = atual * contatos * repassam
        total += atual
    return int(total)
for p in [0.30, 0.20, 0.13, 0.08]:
    print("cada um repassa a %2d%% dos contatos: %7d pessoas" % (p * 100, alcance(p)))
```

Há um limiar: abaixo de um repasse por pessoa, em média, a mentira morre sozinha. Parar dez segundos para conferir tem efeito multiplicado.

Antes de repassar: quem publicou? Quando? Outros veículos confirmam? A imagem é mesmo daquele fato? Está me deixando com raiva **de propósito**?

?? A operadora oferece um plano em que um aplicativo de mensagens não gasta a franquia, e os outros gastam. Isso fere a neutralidade?
== Há debate. Quem defende diz que beneficia o consumidor e não muda a velocidade. Quem critica diz que favorece o serviço que já é grande e dificulta a entrada de novos.
== Autoridades brasileiras já analisaram planos assim sem proibi-los em geral. É um bom exemplo de regra clara com fronteira discutível.

? A neutralidade da rede exige que o provedor
+ trate os pacotes igualmente, sem privilegiar serviços
- não opine sobre política
- ofereça a mesma velocidade para todos os clientes
- bloqueie sites polêmicos
= A igualdade é no transporte dos dados, com exceções técnicas.
? Pelo Marco Civil, os registros de acesso só são entregues mediante
+ ordem judicial
- pedido de qualquer pessoa
- pagamento de uma taxa
- pedido de outra empresa
= É uma proteção da privacidade que ainda permite investigar crimes.
? Descobrir a senha de um colega e entrar na conta dele é
+ crime, mesmo que a senha seja fácil
- permitido, se nada for apagado
- permitido entre amigos
- apenas falta de educação
= Invadir sem autorização já é ilícito, qualquer que seja a facilidade.

# Direitos autorais e licenças
> Direitos autorais, Licenças
O código que você escreve é uma **obra**, como uma música. Você já nasce dono dele, sem registrar nada. E o código dos outros, inclusive o que está aberto no GitHub, também tem dono.

## O que a lei protege

No Brasil, a **Lei do Software** (9.609/1998) e a **Lei de Direitos Autorais** (9.610/1998).

- Protege a **expressão** (o texto do código), e não a **ideia**. Pode-se fazer outro editor 3D; não se pode copiar o código deste.
- Vale por 50 anos, contados do ano seguinte ao da publicação.
- O registro no INPI é opcional e serve de prova.
- O programa feito por um empregado, no trabalho para o qual foi contratado, pertence em regra ao **empregador**.
- Você pode fazer uma cópia de segurança do que comprou.

Nomes e logotipos são outro assunto: **marca**. E invenções técnicas podem ter **patente**, mas programas em si, no Brasil, não têm.

## Sem licença, não pode

Publicar não é liberar. Um repositório **sem** arquivo de licença significa "todos os direitos reservados". Dá para ler, e não para usar.

| Licença | Usar em produto fechado? | Obrigação principal |
|---|---|---|
| MIT, BSD | sim | manter o aviso de autoria |
| Apache 2.0 | sim | idem, e traz regras sobre patentes |
| MPL 2.0 | sim | abrir as mudanças nos arquivos dela |
| LGPL | sim, como biblioteca | permitir trocar a biblioteca |
| GPL | não, se for distribuir | abrir o programa inteiro sob GPL |
| AGPL | não, nem como serviço na rede | idem, até sem distribuir |

As duas grandes famílias são as **permissivas** e as **recíprocas** (*copyleft*). A segunda usa o direito autoral para garantir que o livre continue livre.

```passos Você quer usar uma biblioteca no seu produto
achou: "motor-3d", resolve tudo
> Antes de instalar, a pergunta: qual é a licença?
---
arquivo LICENSE: MIT
> Pode. Guarde o aviso de autoria e siga.
---
mas ela depende de "calc-rapido": GPL-3.0
> As dependências das dependências também contam!
---
opções: trocar de biblioteca, abrir o seu programa, ou comprar outra licença do autor
> Descobrir na véspera do lançamento sai muito caro.
---
automatize: a CI confere as licenças a cada mudança
> Este laboratório faz isso: nenhuma GPL ou AGPL entra sem alguém ver.
```

```python rodar
pacotes = {"meu-app": ("própria", ["motor-3d", "botoes"]), "motor-3d": ("MIT", ["calc-rapido", "vetores"]),
           "botoes": ("Apache-2.0", []), "calc-rapido": ("GPL-3.0", []), "vetores": ("BSD-3", [])}
permitidas = {"própria", "MIT", "Apache-2.0", "BSD-3"}
def conferir(nome, caminho=()):
    licenca, deps = pacotes[nome]
    caminho = caminho + (nome,)
    achados = [] if licenca in permitidas else [(" -> ".join(caminho), licenca)]
    for d in deps: achados += conferir(d, caminho)
    return achados
for caminho, licenca in conferir("meu-app"):
    print("ATENÇÃO:", caminho, "é", licenca)
```

## Textos, imagens e sons

"Achei no Google" não é licença. Procure obras em **Creative Commons** e leia as letras: **BY** (cite o autor), **SA** (compartilhe igual), **NC** (não comercial), **ND** (sem alterar). CC0 é domínio público.

## Código aberto não é de graça

É software com **liberdades**: usar, estudar, mudar e distribuir. Pode ser vendido. E costuma ser mantido por poucas pessoas cansadas. A falha Heartbleed, de 2014, estava numa biblioteca usada por boa parte da internet e cuidada por uma equipe minúscula. Se sua empresa depende de um projeto, contribua.

## E a inteligência artificial?

Duas questões estão em aberto no mundo todo: treinar modelos com obras protegidas é permitido? E quem é o autor do que a máquina gera? Tribunais de vários países dão respostas diferentes. Enquanto isso: leia os termos da ferramenta, revise o que ela gera e lembre-se de que você **responde** pelo que publica.

?? Um colega achou no GitHub um código perfeito para o trabalho, sem licença. O que ele pode fazer?
== Ler e aprender com a ideia, e escrever a sua versão. Copiar, não.
== Ou pedir ao autor que acrescente uma licença. Muita gente simplesmente esqueceu, e responde rápido.

? Um repositório público sem licença
+ mantém todos os direitos com o autor
- é de domínio público
- segue automaticamente a MIT
- pode ser vendido por qualquer um
= Poder ler não é poder usar.
? Usar uma biblioteca GPL em um programa que será distribuído obriga a
+ liberar o programa sob a GPL
- pagar ao autor
- registrar no INPI
- nada
= É a reciprocidade: quem recebe as liberdades precisa passá-las adiante.
? O direito autoral sobre software protege
+ o código escrito, e não a ideia
- a ideia, e não o código
- somente o nome do programa
- apenas os programas já registrados
= Outra pessoa pode criar um programa com a mesma função, desde que não copie.

# Justiça nos algoritmos
> Ética, Inclusão
Em 2018, soube-se que a Amazon havia abandonado um programa de triagem de currículos: ele aprendera a rebaixar mulheres. Ninguém escreveu essa regra. O sistema a **descobriu** sozinho, em dez anos de contratações de homens.

## De onde vem o viés

- **História:** os dados contam um passado injusto.
- **Representação:** faltam grupos nos dados. O estudo *Gender Shades* (2018) mediu sistemas comerciais que identificavam o gênero em fotos: o erro ficava abaixo de 1% para homens de pele clara e chegava a 34,7% para mulheres de pele escura.
- **Medida:** o que se mede não é o que se quer. "Número de prisões" não mede crime; mede onde a polícia estava.
- **Uso:** um modelo feito para uma cidade é aplicado em outra.

```passos Um círculo que se alimenta sozinho
bairros A e B têm o mesmo número de crimes; no passado, A teve mais patrulha
> O histórico mostra mais registros em A.
---
o sistema prevê: "A é mais perigoso". Mandam mais patrulha para A
> Ele seguiu os dados à risca.
---
mais patrulha em A -> mais registros em A
> B tem os mesmos crimes, que ninguém viu.
---
os novos dados "confirmam" a previsão
> O modelo parece ótimo. Mediu a si mesmo.
```

```python rodar
import random
random.seed(1)
registros = {"A": 60, "B": 40}                 # um pequeno desequilíbrio no passado
for ano in range(1, 7):
    alvo = max(registros, key=registros.get)
    patrulha = {b: (80 if b == alvo else 20) for b in registros}   # segue a previsão
    for b in registros:                                            # crime REAL igual nos dois
        registros[b] += sum(1 for i in range(100) if random.random() < 0.5 * patrulha[b] / 100)
    t = sum(registros.values())
    print("ano %d: A tem %.0f%% dos registros" % (ano, 100 * registros["A"] / t))
print("crimes de verdade: 50% em cada bairro")
```

## O que é ser justo?

Parece óbvio, até tentar escrever em código. Três definições razoáveis:

1. Aprovar a **mesma proporção** em cada grupo.
2. Errar na **mesma proporção** em cada grupo.
3. A mesma nota **significar** a mesma chance em cada grupo.

Pesquisadores provaram que, quando os grupos têm taxas diferentes na realidade, em geral **não dá** para cumprir todas ao mesmo tempo. Foi o centro da disputa sobre o COMPAS, um sistema dos Estados Unidos que estimava a chance de uma pessoa voltar a cometer crimes. Uma investigação de 2016 mostrou que ele errava contra pessoas negras quase o dobro das vezes; a empresa respondeu que a nota valia o mesmo para todos. Ambos tinham números corretos, com definições diferentes de justiça. Escolher uma é decisão da **sociedade**, e não do programador sozinho.

```python rodar
def analisar(nome, casos):
    """cada caso: (o sistema negou?, a pessoa pagaria?)"""
    bons = [n for n, paga in casos if paga]
    print("grupo %s: negou %.0f%% no total; entre os que pagariam, negou %.0f%%" % (nome,
          100 * sum(n for n, _ in casos) / len(casos), 100 * sum(bons) / len(bons)))
analisar("1", [(0, 1)] * 72 + [(1, 1)] * 8 + [(1, 0)] * 15 + [(0, 0)] * 5)
analisar("2", [(0, 1)] * 48 + [(1, 1)] * 22 + [(1, 0)] * 25 + [(0, 0)] * 5)
```

Ambos os grupos foram atendidos pelo "mesmo" sistema. Entre quem pagaria direitinho, o segundo é barrado três vezes mais. A média geral jamais mostraria isso: **meça por grupo**.

## Tirar a coluna resolve?

Não. Sem "raça", sobram o bairro, a escola e o nome, que funcionam como substitutos (*proxies*). Pior: sem a coluna, você nem consegue **medir** a injustiça.

## O que fazer

- Pergunte se o sistema precisa existir.
- Documente de onde vieram os dados e quem falta.
- Teste por grupo, antes e **depois** de publicar.
- Explique as decisões a quem foi afetado, e ofereça revisão por uma pessoa.
- Tenha gente diversa na equipe: quem já sofreu o problema o enxerga primeiro.

## Regras

A LGPD garante o pedido de revisão de decisões automatizadas. A União Europeia aprovou em 2024 o *AI Act*, que classifica os usos por **risco**. No Brasil, o projeto do marco legal da IA (PL 2338/2023) passou no Senado em dezembro de 2024 e, no fim de 2026, ainda aguardava votação na Câmara. Confira o andamento.

?? Um banco diz: "nosso modelo não usa sexo nem raça, logo é justo". O que você perguntaria?
== "Vocês mediram a taxa de erro por grupo?" Outras colunas podem trazer a mesma informação, disfarçada.
== "Quem foi negado sabe por quê, e tem a quem recorrer?"

? Um sistema treinado com decisões antigas e preconceituosas tende a
+ repetir e ampliar o preconceito
- corrigir o preconceito por conta própria
- ignorar os dados
- ser sempre neutro
= Ele aprende os padrões que encontra, inclusive os injustos.
? Remover a coluna "raça" dos dados
+ não garante justiça, pois outras colunas podem substituí-la
- garante justiça, pois o modelo não tem mais como saber
- é proibido por lei
- torna o modelo mais lento
= Bairro, escola e nome carregam parte da mesma informação.
? Para descobrir um viés, o melhor é
+ medir os erros separadamente para cada grupo
- olhar só o acerto médio
- aumentar a velocidade do modelo
- confiar na intuição da equipe
= Uma média boa pode esconder um grupo muito prejudicado.

# Inclusão digital
> Inclusão, Ética
Um serviço que só existe em aplicativo é um avanço para muitos e uma porta fechada para outros. Inclusão não é "dar computador": é garantir que todos consigam **usar** e **ganhar** com a tecnologia.

## Quatro degraus

```passos O que falta para Dona Lúcia marcar a consulta pelo aplicativo?
acesso: ela tem um celular antigo e internet pré-paga
> O aplicativo tem 180 MB. Já acabou aqui.
---
habilidade: ela manda áudio, mas nunca criou uma senha com símbolos
> Ter o aparelho não é saber usar.
---
desenho: letra pequena, tempo de sessão curto, "token" enviado por e-mail
> Ela não tem e-mail. Quem projetou nunca pensou nisso.
---
proveito: conseguiu, mas o posto não olha a agenda do sistema
> Sem um serviço real do outro lado, a tecnologia não serviu de nada.
```

No Brasil, a pesquisa **TIC Domicílios**, do Cetic.br, acompanha isso todo ano. Ela mostra um país em que a grande maioria está conectada, e uma parte enorme, sobretudo de menor renda, usa **só o celular**. Preencher um currículo ou estudar programação numa tela de seis polegadas, com franquia que acaba, é outra internet.

## Quem fica de fora

- quem mora longe, em áreas rurais e periferias;
- quem tem pouca escolaridade;
- idosos;
- pessoas com deficiência;
- quem não lê português, inclusive povos indígenas e surdos que usam a Libras como primeira língua.

## Projetar para incluir

- **Leve:** funcione em celular simples e rede ruim. Meça em megabytes e em reais.
- **Sem internet**, quando der: guarde e envie depois.
- **Linguagem simples**, com áudio e imagens.
- **Caminhos alternativos:** telefone, balcão, papel. Sempre.
- **Acessível**, como manda a Lei Brasileira de Inclusão.

```python rodar
planos = {"franquia de 3 GB por R$ 20": 20 / 3000, "Wi-Fi de casa": 0.0002}
paginas = {"página leve (0,3 MB)": 0.3, "página comum (2,5 MB)": 2.5, "vídeo-aula de 20 min (200 MB)": 200}
for p, custo in planos.items():
    print(p)
    for nome, mb in paginas.items():
        print("   %-30s R$ %.3f | 20 por mês: R$ %6.2f" % (nome, mb * custo, 20 * mb * custo))
```

Vinte vídeo-aulas esvaziam a franquia do mês inteiro. Oferecer o **texto** da aula ao lado do vídeo é uma decisão de inclusão.

## Quem faz a tecnologia

Mulheres são cerca de um quinto ou menos dos formandos em computação no Brasil, embora tenham sido pioneiras: Ada Lovelace escreveu o primeiro algoritmo publicado para uma máquina, Grace Hopper criou um dos primeiros compiladores, e a equipe de Margaret Hamilton programou a Apollo. Programas como o **Meninas Digitais**, da SBC, trabalham para mudar isso. Pessoas negras e indígenas também são minoria nas equipes. Não é só uma questão de justiça: equipes parecidas entre si têm os mesmos pontos cegos.

## Tecnologia assistiva

Leitores de tela, legendas, teclados virtuais, controle pelo olhar, próteses impressas em 3D. Muita coisa nasce em laboratórios de escola. Se quiser um projeto com impacto, procure uma instituição da sua cidade e pergunte o que falta. **Com** as pessoas, e não apenas para elas: "nada sobre nós sem nós".

## E você

Dá para começar pequeno: ensine alguém da família a reconhecer um golpe, ofereça uma oficina na escola do bairro, traduza a documentação de um projeto aberto.

?? A prefeitura vai trocar o atendimento presencial por um aplicativo, "para modernizar". O que você recomendaria?
== Somar, e não trocar. O aplicativo reduz a fila, e o balcão fica melhor para quem precisa dele.
== Medir quem **parou** de ser atendido, e não só quantos baixaram o aplicativo.

? Dar um celular a uma pessoa garante a inclusão digital?
+ Não: ainda faltam conexão, habilidade e serviços que ela consiga usar
- Sim, pois com o aparelho a pessoa já consegue usar qualquer tipo de serviço
- Sim, se for novo
- Não, só computadores incluem
= O acesso é o primeiro de vários degraus.
? Uma boa prática para usuários com internet limitada é
+ oferecer versões leves e que funcionem sem conexão
- usar vídeos em alta resolução
- exigir a versão mais nova do celular
- atualizar a página a cada segundo
= Peso é custo para quem paga por megabyte.
? Quem escreveu o primeiro algoritmo publicado para uma máquina?
+ Ada Lovelace
- Bill Gates
- Alan Turing
- Grace Hopper
= Em 1843, nas notas sobre a máquina analítica de Charles Babbage.

# Computação e meio ambiente
> Sustentabilidade, Ética
"Está na nuvem" parece leve. A nuvem é feita de galpões com milhares de máquinas, água, cobre e eletricidade. O digital tem peso, e ele pode ser medido e reduzido.

## O ciclo de vida

```passos A vida de um celular
mineração: cobre, lítio, cobalto, ouro
> Dezenas de elementos químicos num só aparelho, alguns extraídos em condições terríveis.
---
fabricação e transporte
> Aqui está a MAIOR parte da emissão de carbono de um celular, antes de você ligá-lo.
---
uso: três anos de carga
> O consumo em casa é pequeno. O dos servidores que ele acessa, nem tanto.
---
descarte: gaveta, lixo comum ou reciclagem
> No lixo comum, chumbo e mercúrio vão para o solo e a água.
```

Conclusão prática: o aparelho mais verde é o que **você já tem**. Dobrar a vida útil quase corta pela metade o impacto por ano.

## Lixo eletrônico

O mundo produziu cerca de **62 milhões de toneladas** em 2022, segundo a ONU, e menos de um quarto foi reciclado de forma adequada. O Brasil está entre os maiores geradores. A Política Nacional de Resíduos Sólidos (2010) prevê a **logística reversa**: fabricantes e lojas devem receber de volta. Procure um ponto de coleta. E apague seus dados antes.

Placas velhas são uma mina: há mais ouro numa tonelada delas do que numa tonelada de minério.

## Energia

Os centros de dados consumiram em torno de 1,5% da eletricidade do mundo em 2024, segundo a Agência Internacional de Energia, e a fatia cresce depressa, puxada pela inteligência artificial. Um índice mede a eficiência do prédio:

$ PUE = energia total ÷ energia dos computadores

O ideal seria 1. Os melhores chegam a 1,1; prédios antigos passam de 2, gastando com refrigeração tanto quanto com o cálculo. E a refrigeração costuma usar **água**, o que importa muito em regiões secas.

```python rodar
def ano(watts, uso, pue, g_por_kwh):
    kwh = watts * uso * 24 * 365 / 1000 * pue
    return kwh, kwh * g_por_kwh / 1000
casos = [("servidor antigo, sempre ligado, prédio velho", 400, 0.7, 2.0, 100),
         ("o mesmo, em prédio eficiente",                 400, 0.7, 1.1, 100),
         ("eficiente, em país movido a carvão",           400, 0.7, 1.1, 700),
         ("eficiente, desligado à noite",                 400, 0.4, 1.1, 100)]
for nome, w, u, p, g in casos:
    kwh, co2 = ano(w, u, p, g)
    print("%-46s %5.0f kWh  %5.0f kg de CO2" % (nome, kwh, co2))
```

O mesmo programa emite sete vezes mais conforme **onde** roda. A eletricidade brasileira, com muita água, vento e sol, é das mais limpas. (Os números de emissão aqui são arredondados, para comparar.)

## Programar mais verde

- **Algoritmo melhor:** de n² para n log n é a maior economia que existe.
- **Guardar em cache** em vez de recalcular.
- **Mandar menos:** imagens menores, páginas leves.
- **Desligar** o que ninguém usa. Servidores esquecidos são comuns.
- **Escolher a hora:** trabalhos pesados quando há sol ou vento de sobra.
- **Modelo do tamanho certo:** não use um gigante de IA para separar e-mails.

Cuidado com o **paradoxo de Jevons**: quando algo fica mais eficiente e barato, passa-se a usar muito mais, e o total pode **crescer**. Eficiência sem limite não basta.

## O outro lado da balança

A computação também ajuda: prevê enchentes, vigia queimadas por satélite, equilibra a rede elétrica, reduz viagens. O desafio é fazer mais disso com menos.

## Obsolescência e conserto

Bateria colada, peça bloqueada, sistema sem atualização. O movimento pelo **direito ao conserto** cresce no mundo. Saber abrir, soldar e trocar uma peça, como se aprende em robótica, é também um ato ambiental.

?? Sua escola vai jogar fora 20 computadores de dez anos. Que ideias você proporia, da melhor para a pior?
== Usar de novo: um sistema leve, como o Linux, revive a maioria para estudo.
== Doar ou aproveitar peças em robótica. O que sobrar vai para um ponto de coleta de eletrônicos, com os discos apagados.

? Em um celular, a maior parte das emissões de carbono costuma ocorrer
+ na fabricação
- na recarga diária
- ao desligar
- na troca da capa
= Por isso prolongar a vida do aparelho ajuda tanto.
? O que indica um PUE de 2,0?
+ Metade da energia vai para algo além dos computadores
- O prédio tem duas máquinas
- O centro é 100% eficiente
- Os servidores trabalham com o dobro da velocidade
= Para cada 1 kWh de cálculo, outro 1 kWh vai para refrigeração e perdas.
? Pelo paradoxo de Jevons, tornar um recurso mais eficiente
+ pode aumentar o consumo total
- sempre reduz o consumo total dele
- não muda nada
- acaba com o recurso
= Fica mais barato, e as pessoas passam a usar mais.

# Trabalho, profissão e futuro
> Ética, Inclusão
Que profissional você vai ser? A área muda rápido, e algumas coisas mudam devagar: responsabilidade, boa comunicação e a disposição de continuar aprendendo.

## Precisa de diploma ou registro?

No Brasil, em 2026, programar **não** exige registro em conselho. Há quem defenda a regulamentação, para dar garantias à sociedade, e quem a critique, por fechar portas; a SBC historicamente defende o exercício livre. O diploma, ainda assim, abre concursos, pós-graduação e oportunidades no exterior, e dá uma base que envelhece devagar.

## Formas de trabalhar

- **CLT:** férias, 13º, FGTS e a proteção da lei.
- **Pessoa jurídica:** mais dinheiro na nota e menos rede de proteção. Faça as contas **inteiras** antes de comparar.
- **Estágio:** ligado ao curso, com jornada limitada por lei.
- **Autônomo:** liberdade, e você também vira vendas e cobrança.

```python rodar
def clt(salario):
    """valor anual aproximado de um contrato CLT, com 13º, terço de férias e FGTS"""
    return salario * 12 + salario + salario / 3 + salario * 0.08 * 13.33
def pj(nota, imposto=0.10, contador=250, meses=11):
    """onze meses, porque férias de PJ não são pagas"""
    return nota * meses * (1 - imposto) - contador * 12
s = 5000
print("CLT de R$ %d vale por ano: R$ %.0f" % (s, clt(s)))
for nota in [5000, 6500, 8000]:
    print("PJ de R$ %d por mês:        R$ %.0f" % (nota, pj(nota)))
```

São valores brutos e simplificados, sem os descontos da CLT nem saúde e previdência por conta própria. Mas já se vê que uma PJ de mesmo valor paga bem menos.

## Contratos e segredos

Leia antes de assinar, em especial: de quem é o que você criar **fora** do expediente, o que é confidencial (o NDA) e se há restrição para trabalhar em concorrentes. Mudar de empresa levando o código é crime, e não "portfólio".

## Saúde

A área tem fama de virar noites. Isso produz defeitos, e não software. Pausas para os olhos, cadeira na altura certa, sono e gente fora da tela são parte do ofício. O **esgotamento** (*burnout*) é reconhecido pela OMS como um fenômeno ligado ao trabalho. Procure ajuda cedo.

## A inteligência artificial e o seu lugar

```passos O que muda na rotina de quem programa
antes: digitar código era a parte demorada
> Decorar comandos valia muito.
---
agora: a máquina rascunha em segundos
> E o rascunho pode estar errado com total confiança.
---
sobe de valor: entender o problema, dividir em partes, revisar, testar
> É preciso SABER para avaliar o que ela entrega.
---
sobe de valor: conversar com pessoas, decidir, responder pelo resultado
> Uma máquina não assina embaixo.
```

Para quem estuda: use a IA como **professora** que explica de cinco jeitos, e não como quem faz a lição. Se ela resolve sempre, quem não aprende é você. Tente primeiro, compare depois.

## Aprender sem parar

- Fundamentos primeiro: algoritmos, redes, sistemas. Duram décadas.
- Uma ferramenta por vez, com um projeto.
- Ensine. Nada mostra melhor os seus buracos.
- Participe: grupos locais, eventos da SBC, torneios, código aberto.

## Voluntariado e extensão

Projetos de extensão, como um laboratório de robótica aberto a escolas, juntam tudo desta matéria: conhecimento, inclusão e responsabilidade. Contam no currículo e contam mais ainda na vida de quem recebe.

?? Uma empresa oferece PJ de R$ 7.000. Outra, CLT de R$ 5.500. O que comparar além do número?
== O total anual com férias, 13º, FGTS, plano de saúde e impostos; o que acontece se você adoecer; e a estabilidade.
== E o que não tem preço de tabela: com quem você vai aprender, a jornada real e o ambiente.

? No Brasil, para trabalhar como programador é obrigatório
+ nenhum registro em conselho profissional
- ter registro no CREA
- ter carteira da SBC
- ser aprovado no ENADE
= A profissão não é regulamentada. O diploma ajuda, mas não é exigência legal.
? Usar em um novo emprego o código da empresa anterior é
+ ilegal, pois o código pertence a ela
- normal, já que você o escreveu
- permitido depois de um mês
- obrigatório
= O que se leva é o aprendizado. O código, em regra, é do empregador.
? Com o avanço da IA, ganha importância
+ saber especificar, revisar e testar
- decorar a sintaxe de muitas linguagens
- digitar rápido
- evitar conversar com clientes
= A máquina escreve; alguém precisa saber se está certo e se era isso mesmo.

# Desinformação e o que as redes amplificam @11
Um vídeo falso de um candidato roda por três dias. O desmentido alcança um décimo das pessoas. Quem criou o vídeo tem culpa. E quem **desenhou** o sistema que o entregou a dois milhões de telas?

## Três palavras

```ligar O termo e o que ele quer dizer
informação errada = falsa, sem intenção de enganar
desinformação = falsa e proposital
informação maliciosa = verdadeira, usada para prejudicar
deepfake = imagem ou voz criada para parecer real
```

A sua tia que compartilha uma cura falsa está na primeira. A distinção importa, porque o remédio é outro.

## O que o algoritmo premia

A rede social ordena o que você vê. Se a meta é **tempo de uso**, ganha o que prende. E o que mais prende costuma ser o que dá raiva ou medo. Ninguém programou "espalhe mentiras". Programaram "maximize cliques".

```python rodar
import random
random.seed(5)
posts = [("receita de bolo", 0.02, 1), ("estudo com ressalvas", 0.01, 3), ("boato assustador", 0.09, -3), ("notícia correta e seca", 0.03, 3), ("briga entre famosos", 0.07, 0)]
def simular(nota):
    alcance = {p[0]: 100 for p in posts}
    for rodada in range(6):
        total = sum(alcance[p[0]] * nota(p) for p in posts)
        for p in posts: alcance[p[0]] += int(600 * alcance[p[0]] * nota(p) / total)
    return sorted(alcance.items(), key=lambda x: -x[1])
print("ordenar por cliques:")
for nome, a in simular(lambda p: p[1]): print("  %5d %s" % (a, nome))
print("cliques, com peso para a qualidade da fonte:")
for nome, a in simular(lambda p: p[1] * 2 ** p[2]): print("  %5d %s" % (a, nome))
```

O conteúdo é o mesmo. Mudou **uma linha** da fórmula. É uma decisão de projeto, com efeitos sobre eleições e vacinas, e alguém da área de computação a escreveu.

## Bolhas

Se o sistema só mostra o que você já gosta, você passa a achar que todos pensam igual. A pesquisa é mais dividida do que se diz: muita gente ainda topa com opiniões contrárias. O que se vê com clareza é que grupos pequenos e **muito** ativos parecem ser a maioria.

## Conferir em um minuto

```ordenar texto Antes de compartilhar
Parar, se a notícia deu raiva ou medo
Ver quem publicou, e se existe mesmo
Procurar a mesma notícia em outras fontes
Conferir a data
Buscar a imagem em um buscador de imagens
Na dúvida, não passar adiante
```

Quem verifica bem faz uma **leitura lateral**: sai da página e vê o que outros dizem dela, em vez de ficar examinando se o site "parece sério".

## Imagens e vozes falsas

Hoje se clona uma voz com segundos de áudio. Procurar defeitos na mão ou na piscada funciona cada vez menos. O caminho é a **origem**: assinaturas que acompanham a foto desde a câmera, e marcas nas imagens geradas. E um cuidado em casa: combine uma **palavra-chave** com a família, para o golpe do "filho em apuros".

Há um efeito colateral, o **dividendo do mentiroso**: quando tudo pode ser falso, quem foi pego de verdade diz que é montagem.

```classificar De quem é a tarefa?
Da plataforma: não recomendar o que já foi desmentido; mostrar por que você está vendo isto; dificultar contas automáticas
De cada pessoa: ler antes de compartilhar; corrigir em particular, sem humilhar
Da lei: exigir transparência sobre anúncios políticos; punir fraudes
```

## O equilíbrio difícil

Apagar demais cala gente honesta. Apagar de menos deixa a mentira vencer. Medidas intermediárias ajudam: **atrito** ("você não abriu o artigo; quer ler antes?"), limite de encaminhamentos, contexto ao lado. Transparência e direito a recurso valem para qualquer escolha.

?? Você cuida do grupo da escola e aparece uma acusação grave contra um professor, sem prova. O que fazer, como administrador?
== Tirar do ar enquanto se apura, e orientar quem acusa a procurar os canais corretos: a direção, a ouvidoria, a polícia.
== Deixar circular pode destruir um inocente. Abafar pode proteger um culpado. O canal certo cuida dos dois riscos.

? Desinformação é o conteúdo falso
+ criado ou espalhado com intenção de enganar
- publicado por engano
- escrito com erros de português
- que ninguém leu
= Sem intenção, é informação errada.
? Quando uma rede ordena o conteúdo só por cliques, tende a favorecer
+ o que provoca emoções fortes
- o que é mais correto
- o que é mais antigo
- o que tem mais texto
= A meta escolhida molda o que se espalha.
? A leitura lateral consiste em
+ sair da página e ver o que outras fontes dizem sobre ela
- ler o texto na horizontal
- conferir se o site é bonito
- reler a notícia três vezes
= É o que os verificadores profissionais fazem.

# Vigilância, crianças e bem-estar digital @12
Uma câmera na porta da escola reconhece rostos e marca a presença. Prático. Agora ela também sabe quem chegou triste, com quem, e a que horas. O mesmo aparelho, a mesma instalação. Onde fica a linha?

## A pergunta da proporção

Antes de vigiar, quatro perguntas:

```ordenar texto O teste da proporcionalidade
Qual é o objetivo, com clareza?
A medida realmente ajuda a atingi-lo?
Existe um jeito menos invasivo?
O ganho compensa o que se perde?
Quem fiscaliza, e quando isso acaba?
```

Para marcar presença, uma lista ou um cartão funcionam. O rosto é um dado **sensível**, pela LGPD, e não se troca como uma senha: vazou, vazou para sempre.

Reconhecimento facial na rua erra, e erra mais com quem já é mais abordado. Se o sistema acerta 99,9% e examina 100 mil pessoas por dia, em busca de dez procurados:

```python rodar
pessoas, procurados = 100000, 10
acha, engano = 0.99, 0.001
certos = procurados * acha
falsos = (pessoas - procurados) * engano
print("alarmes certos por dia: %.0f" % certos)
print("inocentes parados:      %.0f" % falsos)
print("de cada 100 alarmes, %.0f são de verdade" % (100 * certos / (certos + falsos)))
```

É o teorema de Bayes na calçada. Uma taxa de erro minúscula, multiplicada por uma multidão, vira uma centena de pessoas constrangidas por dia.

## Quem sabe que é vigiado, muda

Mesmo sem punição, as pessoas pesquisam menos sobre temas delicados, falam menos, arriscam menos. É o **efeito inibidor**. "Quem não deve não teme" ignora isso, e ignora que as regras sobre o que se "deve" mudam com o governo.

## Crianças e adolescentes

O Brasil tem regras próprias: o ECA, a LGPD (dados tratados no **melhor interesse** da criança) e, desde 2025, uma lei específica para o ambiente digital, apelidada de ECA Digital. Quem projeta precisa pensar em idade, exposição, publicidade e contato com estranhos **antes** de publicar.

```classificar Projeto que cuida ou que explora?
Cuida: conta de adolescente fechada por padrão; pausa sugerida depois de um tempo; denúncia com resposta em prazo curto
Explora: recompensa por entrar todo dia sem falta; caixa-surpresa paga; rolagem sem fim à meia-noite
```

## Padrões escuros

São telas feitas para você fazer o que **não** quer:

```ligar O truque e o nome
entrar é um clique, sair são cinco ligações = armadilha de barata
"não, prefiro pagar mais caro" = culpa no botão
a taxa só aparece na última tela = custo escondido
"só restam 2!", e não é verdade = falsa escassez
aceitar em verde, recusar em cinza claro = interferência visual
```

Funcionam no curto prazo. Depois vêm o cancelamento, a reclamação e, cada vez mais, a multa.

## E você?

O uso problemático não se mede só em horas. A pergunta é: isso está tirando o **sono**, a escola, as pessoas? Medidas simples têm efeito: notificações só de gente, celular fora do quarto, tela em cinza. Se estiver pesado, procure ajuda. O CVV atende no **188**, de graça, a qualquer hora.

?? A escola quer um aplicativo que mostre aos pais, ao vivo, cada site que o filho visita. Você faria?
== Pergunte pelo objetivo. Segurança? Um filtro de conteúdo perigoso e uma conversa resolvem com muito menos.
== Vigiar tudo pode impedir um adolescente de buscar ajuda, justamente sobre a própria casa.

? O dado biométrico, como o rosto, exige mais cuidado porque
+ não pode ser trocado se vazar
- ocupa muito espaço
- é difícil de fotografar
- só vale por um dia
= Além disso, a LGPD o classifica como sensível.
? Um sistema com erro de 0,1% que examina 100 mil pessoas por dia gera cerca de
+ 100 alarmes falsos por dia
- só 1 alarme falso em cada dia
- nenhum alarme falso
- 10 mil alarmes falsos
= A taxa pequena é aplicada a uma multidão.
? Dificultar de propósito o cancelamento de um serviço é um exemplo de
+ padrão escuro
- acessibilidade
- software livre
- criptografia
= É um desenho contra o interesse de quem usa.

# Inteligência artificial: autoria, trabalho e regras @13
Um aluno entrega um texto feito por uma IA. Uma ilustradora vê o seu estilo copiado por uma máquina que "aprendeu" com os desenhos dela, sem pedir. Um médico aceita a sugestão do programa, e ela estava errada. Quem responde?

## De quem é a obra

A lei brasileira de direitos autorais protege criações do **espírito humano**. Um resultado gerado só apertando um botão tende a não ter autor. Quando há escolha, montagem e edição de uma pessoa, a parte **dela** pode ser protegida. O assunto está em discussão em vários países, e as respostas ainda mudam.

Do outro lado, está o **treino** com obras alheias. Os criadores pedem autorização e pagamento. As empresas falam em aprendizado a partir do que é público. Há processos em andamento, e vale acompanhar.

```classificar O que é mais seguro fazer?
Tranquilo: usar uma IA para revisar o seu texto e dizer isso; gerar ideias e escolher; pedir uma explicação e conferir em outra fonte
Problema: entregar como seu um trabalho inteiro gerado; pôr dados de clientes em um serviço público; imitar o estilo de uma artista viva para vender
```

## Na escola

Proibir tudo não funciona, e liberar tudo esvazia o aprendizado. O que ajuda é a pergunta: **o que esta tarefa quer que eu aprenda?** Se é escrever, escrever com a IA tira o exercício. Se é analisar dados, ela pode ajudar no código.

```python rodar
def conselho(objetivo, etapa):
    if etapa == objetivo: return "faça você: é justamente o que se quer treinar"
    return "a IA pode ajudar; confira e conte que usou"
for etapa in ["escrever o argumento", "corrigir a ortografia", "formatar as referências"]:
    print("trabalho de redação,", etapa, "->", conselho("escrever o argumento", etapa))
for etapa in ["escrever o laço", "escrever o relatório"]:
    print("lista de programação,", etapa, "->", conselho("escrever o laço", etapa))
```

E detectores automáticos de texto de IA **erram**, inclusive acusando gente inocente. Não servem como prova sozinhos.

## Quem responde

Uma ferramenta não vai a julgamento. A responsabilidade recai sobre quem **fez**, quem **vendeu** e quem **usou**, conforme o papel de cada um. Para isso funcionar, é preciso rastro: que versão, com que dados, quem aprovou.

```ligar A situação e quem precisa se explicar primeiro
advogado citou processos que a IA inventou = o advogado, que devia conferir
carro liberado com falha conhecida = o fabricante
banco negou crédito sem dizer por quê = o banco
escola puniu com base em um detector = a escola
```

## Regras por risco

A **União Europeia** aprovou em 2024 uma lei que classifica os usos por **risco**: alguns proibidos (pontuar cidadãos), alguns com muitas exigências (saúde, emprego, justiça), outros só com aviso ("você fala com uma máquina"). O Brasil vem discutindo um projeto de linha parecida: confira em que ponto ele está quando ler isto.

```ordenar texto Do risco maior ao menor
Dar notas às pessoas pelo comportamento social
Decidir quem recebe um transplante
Selecionar currículos
Atender clientes em um bate-papo
Sugerir a próxima música
```

## Trabalho

Tarefas somem, empregos mudam. Quem perde e quem ganha depende de decisões: treinamento, jornada, divisão do ganho. Também há o trabalho **invisível**: pessoas mal pagas, em países pobres, que rotulam imagens violentas para que o modelo aprenda a evitá-las.

E o gasto: treinar e usar modelos enormes consome energia e água. Usar o menor modelo que resolve é uma boa prática técnica **e** ambiental.

?? Uma ONG quer usar uma IA para responder a pessoas em crise, de madrugada, porque não tem voluntários. O que pesar?
== O benefício é real, e o risco é altíssimo: uma resposta errada pode custar uma vida.
== Um meio-termo: a máquina só reconhece a urgência e **transfere** para gente, com os contatos de emergência sempre visíveis e sem fingir ser humana.

? A lei brasileira de direitos autorais protege
+ criações do espírito humano
- qualquer arquivo de computador
- resultados de sorteio
- apenas livros impressos
= Por isso o que é gerado sem contribuição humana tende a não ter autor.
? Detectores automáticos de texto gerado por IA
+ erram e não devem ser a única prova
- são infalíveis
- são obrigatórios por lei
- só funcionam com imagens
= Pessoas inocentes já foram acusadas.
? A lei europeia de inteligência artificial organiza as exigências
+ pelo risco de cada uso
- pelo tamanho do computador
- pela linguagem de programação
- pelo preço do produto
= Quanto maior o possível dano, maiores as obrigações.

# Projeto: avaliar o impacto antes de lançar
> LGPD, Ética, Licenças, Inclusão
Vamos fazer com um projeto o que empresas sérias fazem antes de publicar: uma **avaliação de impacto**. O caso: a escola quer um aplicativo que mostra o ranking dos alunos no treino de programação, com foto, para animar a turma.

## 1. Descrever sem enfeite

O que coleta: nome, foto, turma, notas de cada exercício, horário de uso. Quem vê: todos os alunos. Quem cuida: um professor. Guarda por quanto tempo? Ninguém tinha pensado. Primeira descoberta.

## 2. As perguntas da LGPD

| Pergunta | Resposta | Ação |
|---|---|---|
| Para quê? | animar a turma | dá para fazer sem expor? |
| Tudo é necessário? | horário e foto, não | retirar |
| São menores? | sim | envolver os responsáveis |
| Quem acessa? | todos veem tudo | restringir |
| Quando apaga? | nunca | fim do ano letivo |
| E se vazar? | notas de menores expostas | plano de resposta |

## 3. Quem pode sair ferido

```passos O ranking, visto por três alunos
Ana, 1º lugar: "que legal!"
> É em quem a equipe pensou.
---
Beto, 15º: "tanto faz"
> Não atrapalha, e também não anima.
---
Caio, 30º, com foto: vira piada no intervalo e para de treinar
> O aplicativo conseguiu o OPOSTO do que queria, justo com quem mais precisava.
---
nova ideia: cada um vê a própria evolução; a turma tem uma meta em conjunto
> Anima mais gente e expõe menos. A melhor solução ética também era o melhor produto.
```

## 4. Medir riscos

Uma matriz simples: chance × gravidade, de 1 a 5.

```python rodar
riscos = [("aluno humilhado pelo ranking", 4, 4, "trocar por evolução individual"),
          ("vazamento de notas", 2, 5, "acesso por conta; apagar no fim do ano"),
          ("aluno sem celular fica de fora", 3, 4, "usar também o laboratório"),
          ("foto sem autorização", 4, 3, "não usar fotos"),
          ("servidor fora do ar na aula", 3, 2, "lista impressa")]
def nivel(n): return "ALTO " if n >= 15 else "MÉDIO" if n >= 8 else "baixo"
for nome, c, g, acao in sorted(riscos, key=lambda r: -r[1] * r[2]):
    print("%2d %s %-32s -> %s" % (c * g, nivel(c * g), nome, acao))
```

Comece pelo topo. Os números são palpites, e tudo bem: o valor está na conversa que eles provocam.

## 5. Licenças e autoria

Os ícones vieram de onde? A biblioteca de gráficos é MIT? A lista de exercícios foi copiada de um livro? Faça a planilha **agora**, com três itens, e não depois, com trezentos.

## 6. Inclusão e acessibilidade

Funciona só com o teclado? As cores da evolução têm rótulo? Um aluno com dislexia consegue ler? Há alternativa para quem não tem internet em casa?

## 7. Contar às pessoas

Um aviso de privacidade que alguém **leia**:

> Guardamos seu nome, sua turma e suas notas de treino, para mostrar a **você** como está evoluindo. Só você e seu professor veem. Apagamos tudo em dezembro. Quer ver, corrigir ou apagar antes? Fale com a professora Rita.

Quarenta palavras que respondem ao quê, para quê, quem, até quando e como reclamar.

## 8. Decidir e registrar

Três saídas possíveis: lançar com as mudanças, voltar à prancheta ou **não fazer**. A terceira também é uma vitória. Registre a decisão, quem participou e quando será revista. Projetos mudam, e a avaliação envelhece junto.

## Sua vez

Escolha um aplicativo que você usa todo dia. Leia o aviso de privacidade e responda: o que coleta que não precisaria? Quem fica de fora? O que ele quer que você faça, e isso é bom para você? Escreva uma página. É o tipo de análise que distingue um profissional.

?? O diretor diz: "a avaliação de impacto vai atrasar o projeto duas semanas". Como responder?
== Duas horas de conversa já acham os maiores riscos. Não precisa de duas semanas.
== E compare com o custo de retirar o aplicativo do ar depois de uma reclamação dos pais: o projeto inteiro perdido, mais a confiança.

? O melhor momento de avaliar o impacto de um sistema é
+ antes de construir, e de novo quando ele mudar
- depois da primeira reclamação
- somente se houver multa
- nunca, se o código for aberto
= Mudar uma ideia no papel custa quase nada.
? No caso do ranking, qual mudança reduz o dano e mantém o objetivo?
+ Mostrar a cada aluno a própria evolução
- Aumentar as fotos
- Mostrar só os últimos colocados
- Publicar o ranking na internet
= O objetivo era motivar, e não expor.
? Um bom aviso de privacidade
+ diz em linguagem simples o que é guardado, para quê e até quando
- usa termos jurídicos bem detalhados e ocupa várias das páginas do site
- usa termos jurídicos difíceis
- fica escondido no rodapé
= Transparência só existe quando as pessoas conseguem entender.
