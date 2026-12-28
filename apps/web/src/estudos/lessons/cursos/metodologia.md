mercado: Saber escrever um problema com clareza, procurar evidência e medir antes de opinar é o que separa quem palpita de quem decide. Vale no TCC, na iniciação científica e em qualquer empresa que faz testes antes de lançar.
referencias:
- Antonio Carlos Gil. **Como elaborar projetos de pesquisa**. O livro mais usado nas disciplinas de metodologia.
- Raul Wazlawick. **Metodologia de pesquisa para ciência da computação**. Exemplos da nossa área.
- [Biblioteca SOL da SBC](https://sol.sbc.org.br/). Artigos brasileiros de computação, abertos.
- [Google Acadêmico](https://scholar.google.com.br/). Busca de artigos e teses.
- [Resolução CNS 510/2016](https://bvsms.saude.gov.br/bvs/saudelegis/cns/2016/res0510_07_04_2016.html). Regras de ética em pesquisas em ciências humanas e sociais.

# Opinião, evidência e ciência
"Robô com roda grande é mais rápido." Alguém disse na oficina, e todos concordaram. É verdade? Como você saberia?

## Três jeitos de saber

- **Senso comum:** todo mundo diz. Às vezes está certo, às vezes não, e ninguém sabe quando.
- **Autoridade:** o professor disse. Economiza tempo, mas autoridades também erram.
- **Método científico:** fazemos uma pergunta, medimos de um jeito que outra pessoa possa repetir e aceitamos o resultado, mesmo que não agrade.

O que faz a ciência funcionar não é o jaleco. É a disposição de **estar errado em público**.

## Uma afirmação que pode cair

Uma hipótese científica precisa ser **refutável**: tem que existir um resultado que a derrubaria. A ideia é do filósofo Karl Popper.

"A roda de 68 mm faz o percurso em menos tempo que a de 56 mm, com o mesmo motor" pode cair: basta medir o contrário. "O robô tem uma energia especial" não pode, porque nenhum resultado a desmente. Por isso ela não é ciência.

```classificar Dá para refutar?
Dá: alunos que fazem revisão espaçada acertam mais na prova; esta ordenação é mais rápida que a outra em listas de 10 mil itens; o aplicativo gasta menos bateria com tema escuro
Não dá: todo programa bom é bonito por dentro; a tecnologia sempre encontra um caminho; existe um talento escondido em cada pessoa
```

## O ciclo

```passos Do palpite à evidência
Pergunta: a roda maior deixa o robô mais rápido?
> Uma dúvida específica.
---
Hipótese: com 68 mm, o tempo cai pelo menos 10%.
> Um palpite que pode dar errado.
---
Experimento: mesmo robô, mesma pista, mesma bateria, 10 voltas com cada roda.
> Muda uma coisa só.
---
Resultado: 68 mm foi 4% mais rápida na reta e saiu da pista em 3 das 10 voltas.
> O que aconteceu, sem enfeite.
---
Conclusão: nesta pista, o ganho de velocidade não compensa as saídas.
> E uma pergunta nova: e se baixarmos o ganho do controle?
```

## Mudar uma coisa por vez

Se você trocar a roda **e** a bateria, e melhorar, foi qual das duas? O que se muda de propósito é a **variável independente**. O que se mede é a **dependente**. O resto, que precisa ficar igual, é **controlado**.

```python rodar
import random
random.seed(5)
def volta(roda, bateria_nova):
    base = 20.0
    if roda == 68: base -= 0.8
    if bateria_nova: base -= 1.5
    return base + random.uniform(-0.6, 0.6)
def media(roda, bat):
    return sum(volta(roda, bat) for _ in range(20)) / 20
antes = media(56, False)
print("trocando tudo junto:  ganho de %.1f s" % (antes - media(68, True)))
print("só a roda:            ganho de %.1f s" % (antes - media(68, False)))
print("só a bateria:         ganho de %.1f s" % (antes - media(56, True)))
```

Quem trocou tudo junto foi para a internet dizer que a roda é maravilhosa. Quase todo o ganho era da bateria.

## Limites

Ciência não prova para sempre. Ela diz "com o que medimos até hoje, é assim". Um resultado novo pode mudar a resposta, e isso é força, não fraqueza.

?? Um curso anuncia: "95% dos nossos alunos conseguiram emprego". Que perguntas você faria?
== Quantos responderam? Os que não conseguiram costumam não responder.
== Emprego de quê, em quanto tempo? E quantos conseguiriam **sem** o curso? Falta o grupo de comparação.

? O que torna uma hipótese científica?
+ Existir um resultado que possa mostrar que ela é falsa
- Ser aceita pela maioria das pessoas
- Ter sido dita por um especialista
- Não poder ser contestada
= Se nada pode derrubá-la, nada foi testado.
? Em um teste do tamanho da roda sobre o tempo da volta, o tempo é a variável
+ dependente
- independente
- controlada
- confusa
= Ele é o que se mede. O tamanho da roda é o que se muda.
? Uma equipe trocou o motor e o programa ao mesmo tempo, e o robô melhorou. O que se pode concluir?
+ Que a combinação melhorou, sem saber qual mudança foi a responsável
- Que o motor é melhor
- Que o programa é melhor
- Que nenhuma mudança teve efeito
= Para saber a causa, muda-se uma coisa por vez.

# Do tema ao problema
"Meu TCC é sobre inteligência artificial." Isso não é um trabalho, é uma prateleira de biblioteca. O primeiro serviço do pesquisador é **cortar**.

## Funil

```passos Do assunto enorme à pergunta
Área: inteligência artificial
> Dá para escrever mil livros.
---
Tema: visão computacional em robôs
> Ainda são centenas de trabalhos.
---
Recorte: reconhecer vítimas em provas de resgate com câmera barata
> Já dá para imaginar o experimento.
---
Problema: um modelo pequeno, rodando no próprio robô, distingue bolinhas prateadas e pretas com que acerto sob luz variável?
> Uma pergunta que se responde medindo.
```

Cada passo diz **não** a um monte de coisas interessantes. É assim mesmo.

## O problema é uma pergunta

Um bom problema de pesquisa:

1. termina em **ponto de interrogação**;
2. ainda **não tem resposta** óbvia;
3. pode ser respondido com o **tempo, o dinheiro e os dados** que você tem;
4. importa para **alguém** além de você.

```classificar Problema de pesquisa ou não?
Serve: o tema escuro reduz o consumo de bateria deste aplicativo?; alunos com correção automática refazem mais exercícios?; qual destes três algoritmos perde menos a linha em curvas fechadas?
Não serve: o que é um banco de dados?; criar um aplicativo de lista de compras; a internet é boa ou ruim para a sociedade?
```

A primeira que não serve tem resposta em qualquer livro. A segunda é um produto, e não uma pergunta. A terceira é ampla demais e pede opinião.

## E se eu quero construir um sistema?

Em computação, é comum. O sistema é o **meio**; a pergunta é o que se aprende com ele. "Desenvolver um aplicativo de caronas" vira "agrupar caronas por horário de aula reduz o tempo de espera em relação à busca livre?". O aplicativo é construído para responder.

## Hipótese

É a resposta que você **aposta** antes de medir, com um motivo: "Sim, porque os horários concentram a procura". Trabalhos exploratórios podem não ter hipótese; aí se usam **perguntas** que orientam a busca.

## Objetivos

O **geral** é um só e responde ao problema. Os **específicos** são os degraus. Todos começam com verbo no infinitivo, e verbo que dá para **verificar**:

```classificar Verbo que dá para verificar?
Verificável: comparar; medir; implementar; identificar; classificar
Vago: conhecer; refletir sobre; entender melhor; conscientizar
```

```ordenar texto Do geral aos específicos, na ordem em que acontecem
Objetivo geral: avaliar o acerto de um modelo leve na detecção de vítimas sob luz variável
Montar um conjunto de imagens em quatro condições de luz
Treinar dois modelos que caibam no robô
Medir o acerto e o tempo de resposta de cada um
Comparar os resultados com a detecção simples por cor
```

## Justificativa

Responde a **"e daí?"**. Quem ganha, por que agora, o que falta no que já existe. Não é o lugar de contar que você gosta do tema.

?? Um aluno escreveu o objetivo específico "ler artigos sobre o tema". Está bom?
== Isso é **atividade**, faz parte do caminho de qualquer trabalho.
== O objetivo diria o resultado da leitura: "identificar quais técnicas de detecção já foram usadas em robôs de baixo custo".

? Qual opção é um problema de pesquisa bem formulado?
+ A revisão espaçada aumenta o acerto em provas de lógica no 1º período?
- Estudar inteligência artificial
- Fazer um site para a biblioteca
- A tecnologia melhora o mundo?
= Tem público, medida e uma resposta que ainda precisa ser buscada.
? Qual verbo é adequado a um objetivo específico?
+ Comparar
- Conscientizar
- Refletir
- Gostar
= Dá para verificar se a comparação foi feita.
? A justificativa de um trabalho explica
+ por que a pesquisa importa e para quem
- como os dados serão coletados
- o que cada autor escreveu
- os resultados obtidos
= O como fica no método.

# Buscar e escolher fontes
Você digita o tema na busca e aparecem dois milhões de resultados. Ler todos é impossível; ler os três primeiros é loteria. Existe um meio.

## Onde procurar

- **Google Acadêmico:** o mais amplo. Mostra quantas vezes cada texto foi citado.
- **SBC OpenLib (SOL):** computação no Brasil, aberto.
- **IEEE Xplore e ACM Digital Library:** as grandes da área. Muitas universidades pagam o acesso.
- **Portal de Periódicos da CAPES:** a porta das assinaturas, com a conta da universidade.
- **arXiv:** versões abertas, muitas **antes** da revisão por outros cientistas. Leia com mais cuidado.

## A expressão de busca

```texto
("line follower" OR "line-following") AND robot AND (PID OR "fuzzy control")
```

- **Aspas:** a frase exata.
- **OR:** sinônimos.
- **AND:** precisa ter os dois.
- **Menos** (ou NOT): tira um sentido que atrapalha.

```python rodar
artigos = [
    "A line follower robot with PID control",
    "Fuzzy control for a line-following robot",
    "PID control of room temperature",
    "Line follower robots in education",
]
def tem(texto, *opcoes):
    return any(o.lower() in texto.lower() for o in opcoes)
for a in artigos:
    passa = tem(a, "line follower", "line-following") and tem(a, "robot") and tem(a, "PID", "fuzzy control")
    print("entra " if passa else "fora  ", a)
```

O último ficou de fora por causa do terceiro grupo. Se ele importava, a expressão está apertada demais. Ajustar a busca faz parte do trabalho, e a versão final vai no texto.

## Bola de neve

Achou um artigo ótimo? Siga dois caminhos: **para trás**, nas referências dele; e **para a frente**, em "citado por". Em meia hora, você tem o mapa do assunto.

## Vale confiar?

```classificar Fonte para sustentar uma afirmação no trabalho
Boa base: artigo revisado por pares; livro de editora acadêmica; norma técnica oficial; tese defendida em universidade
Só ponto de partida: postagem em blog sem autor; resposta de uma IA; vídeo curto de rede social; página de empresa vendendo o produto
```

A Wikipédia e as ferramentas de IA ajudam a **entender** e a achar nomes. Mas a IA inventa referências com aparência perfeita: autor real, título plausível, artigo inexistente. **Abra** cada fonte que citar.

## Fichar enquanto lê

Uma linha por artigo, já na primeira leitura:

| Campo | Exemplo |
|---|---|
| Referência | Silva, 2024 |
| Pergunta | PID ou fuzzy em curvas? |
| Método | 2 robôs, 3 pistas, 20 voltas |
| Resultado | fuzzy sai menos, PID é mais rápido |
| Limite | só uma velocidade |
| Uso no meu trabalho | mesma pista, outra velocidade |

Trinta fichas assim já são metade da revisão. Sem elas, em dois meses você relê tudo.

## Revisão sistemática

Quando a **própria revisão** é a pesquisa, ela segue um protocolo publicado: bases, expressão, critérios de inclusão e de exclusão, e quantos ficaram em cada etapa. Outra pessoa, com o mesmo protocolo, chegaria ao mesmo conjunto.

?? Você achou um artigo de 2009 com 4 mil citações e um de 2025 com 3. Qual usar?
== Os dois, para coisas diferentes. O antigo é provavelmente a **base** da área; o novo mostra o **estado atual**.
== Citação mede atenção, com o tempo a favor dos velhos. Não mede acerto.

? Para achar textos com a frase exata "machine learning", você usa
+ aspas
- letras maiúsculas
- um ponto no final
- o símbolo de asterisco
= Sem aspas, a busca aceita as palavras separadas.
? O que é a técnica da bola de neve?
+ Seguir as referências de um bom artigo e quem o citou
- Baixar todos os resultados da busca
- Pedir artigos a dez colegas
- Ler os artigos em ordem alfabética
= Um bom artigo leva a outros, para trás e para a frente no tempo.
? Uma ferramenta de IA sugeriu uma referência perfeita para o seu trabalho. O que fazer?
+ Localizar e abrir o texto original antes de citar
- Citar, já que tem autor e ano
- Citar a própria IA como autora do artigo
- Trocar o ano para parecer mais recente
= Referências inventadas são comuns e têm aparência real.

# Citar, parafrasear e não copiar
Copiar um parágrafo e trocar três palavras é plágio. Copiar com o nome do autor, mas sem aspas, também tem problema. A regra de fundo é simples: o leitor precisa saber, em cada frase, **de quem é a ideia e de quem são as palavras**.

## Citação direta

As **palavras** do autor. Na norma brasileira (ABNT NBR 10520), a citação curta, de até três linhas, vai entre aspas no texto:

> Para Sobrenome (2024, p. 21), "aqui entram as palavras exatas do autor, sem mudar uma vírgula".

Acima de três linhas, vai em bloco separado, com recuo da margem esquerda, letra menor e **sem** aspas.

## Citação indireta

A **ideia** do autor com as **suas** palavras. Sem aspas, mas com a fonte. É a mais usada em computação, porque mostra que você entendeu.

```passos Do original à paráfrase
Original: "Equipes que escrevem os testes antes do código relataram menos defeitos após a entrega."
> Leia e entenda.
---
Troca de palavras: "Times que redigem os testes antes do código informaram menos erros depois da entrega."
> Isto ainda é cópia: a estrutura é idêntica.
---
Feche o original e explique para um colega.
> O truque que funciona.
---
"Escrever o teste primeiro parece reduzir os defeitos que chegam ao cliente, segundo o relato das próprias equipes (Autor, 2020)."
> Suas palavras, e com um detalhe crítico: é relato, e não medição.
```

## Citação de citação

Você leu Silva, que cita Popper. Se não leu Popper, seja honesto: Popper (1972 **apud** Silva, 2020). *Apud* é "citado por". Use pouco; o melhor é ir ao original.

## No fim, as referências

Tudo o que foi citado aparece na lista, e só o que foi citado. O formato da ABNT (NBR 6023) para livro e artigo:

```texto
SOBRENOME, Nome. Título do livro: subtítulo. Edição. Cidade: Editora, ano.

SOBRENOME, Nome. Título do artigo. Nome da Revista, cidade, v. 12, n. 3, p. 45-60, ano.

AUTOR. Título da página. Site, ano. Disponível em: endereço. Acesso em: 28 dez. 2026.
```

Congressos internacionais pedem outros estilos, como IEEE ou ACM. Ninguém formata na mão: **Zotero** e **Mendeley** guardam as fontes e escrevem a lista no estilo que você escolher. No LaTeX, o BibTeX faz o mesmo.

```classificar Precisa citar a fonte?
Precisa: uma frase copiada de um livro; a ideia de um artigo dita com suas palavras; um gráfico refeito com dados de outro; o trecho de código de um tutorial
Não precisa: o resultado do seu experimento; que Brasília é a capital do Brasil; a sua própria conclusão
```

## E a IA?

As regras mudam por instituição e por revista. O que quase todas pedem: **declare** o uso, **confira** tudo, e lembre que a responsabilidade é sua. A IA não pode ser autora, porque não responde pelo que escreve.

## Autoplágio

Reaproveitar o seu próprio trabalho anterior sem avisar também é problema. Diga "este trabalho amplia o de 2025" e cite a si mesmo.

?? Um colega pôs a referência no fim do parágrafo, mas copiou as frases sem aspas. Isso resolve?
== Não. A fonte informa de quem é a **ideia**. Sem aspas, o leitor pensa que as **palavras** são do colega.
== Ou põe aspas e página, ou escreve de verdade com as próprias palavras.

? Uma citação direta curta precisa de
+ aspas, autor, ano e página
- apenas o nome do autor no fim do trabalho
- recuo e letra menor
- autorização por escrito
= O recuo é para citações com mais de três linhas.
? Paráfrase sem indicar a fonte é
+ plágio, porque a ideia é de outra pessoa
- permitida, porque as palavras já mudaram
- permitida em trabalhos curtos
- o mesmo que citação direta
= Mudar as palavras não muda o dono da ideia.
? "Popper (1972 apud Silva, 2020)" quer dizer que
+ quem escreveu leu Silva, que cita Popper
- Popper citou Silva
- os dois escreveram juntos
- Silva traduziu o livro de Popper
= Apud é "citado por": o original não foi consultado.

# Escolher o método
Método é a receita que permite a outra pessoa repetir a sua pesquisa. Se ela não consegue repetir, você contou uma história.

## Quatro perguntas de classificação

As bancas adoram, e a tabela responde:

| Quanto a | Opções |
|---|---|
| Finalidade | básica (entender) ou aplicada (resolver) |
| Abordagem | quantitativa (números), qualitativa (significados) ou mista |
| Objetivo | exploratória, descritiva ou explicativa |
| Procedimento | experimento, estudo de caso, levantamento, bibliográfica, documental, pesquisa-ação |

- **Exploratória:** o assunto é novo, você está mapeando.
- **Descritiva:** conta como é. "Quantos alunos usam IA para estudar?"
- **Explicativa:** busca a causa. "Usar IA muda a nota?"

## O que cada procedimento permite dizer

- **Experimento:** você controla e mede. É o único que sustenta bem uma relação de **causa**.
- **Levantamento (survey):** pergunta a muitos. Mostra como está, e não o porquê.
- **Estudo de caso:** um caso a fundo. Rico em detalhes, difícil de generalizar.
- **Pesquisa-ação:** você participa e muda a situação enquanto estuda.
- **Pesquisa de desenvolvimento** (*design science*): constrói um artefato e **avalia** se ele resolve. Muito comum em sistemas de informação.

```ligar Que procedimento responde melhor?
Esta ordenação é mais rápida que a outra? = experimento
Quantos alunos do campus têm notebook? = levantamento
Como a empresa X implantou o ERP em um ano? = estudo de caso
O que já se publicou sobre robôs na escola? = pesquisa bibliográfica
Uma nova dinâmica melhora a minha turma, comigo dando a aula? = pesquisa-ação
```

## Amostra

Quase nunca dá para medir todos. Mede-se uma parte, a **amostra**, e se estende a conclusão. Isso só vale se a amostra **parece** com o todo.

```python rodar
import random
random.seed(8)
# 2000 alunos: 30% do turno da noite, que tem menos tempo para estudar
pop = [("noite", random.gauss(5, 1.5)) if i % 10 < 3 else ("manhã", random.gauss(8, 1.5)) for i in range(2000)] if hasattr(random, "gauss") else [("noite", 5 + random.uniform(-2, 2)) if i % 10 < 3 else ("manhã", 8 + random.uniform(-2, 2)) for i in range(2000)]
media = lambda l: sum(h for _, h in l) / len(l)
manha = [p for p in pop if p[0] == "manhã"]
sorteada = [random.choice(pop) for _ in range(80)]
facil = [random.choice(manha) for _ in range(80)]
print("média real:              %.1f horas por semana" % media(pop))
print("80 sorteados:            %.1f" % media(sorteada))
print("80 que passaram de manhã: %.1f" % media(facil))
```

A segunda amostra tem o **mesmo tamanho** e erra feio. Tamanho não conserta escolha torta. Amostra por conveniência (quem estava perto) é aceitável em um TCC, desde que você **diga** isso e não generalize.

## Validade e confiabilidade

- **Confiável:** repetindo, dá parecido.
- **Válido:** mede o que diz medir.

Uma balança desregulada em 2 kg é muito confiável e nada válida. "Número de linhas de código" é fácil de medir, e não mede produtividade.

?? Você quer saber se sua plataforma melhora as notas. Os alunos que mais usaram tiraram notas maiores. Pode concluir que ela funciona?
== Não. Os mais dedicados usam mais **e** estudam mais. A dedicação pode ser a causa das duas coisas.
== Para falar em causa, seria preciso sortear quem usa, ou ao menos comparar alunos com notas iguais **antes**.

? Qual procedimento sustenta melhor uma conclusão de causa e efeito?
+ Experimento com grupos sorteados
- Levantamento feito por questionário
- Estudo de um único caso
- Pesquisa bibliográfica
= O sorteio espalha as outras diferenças entre os grupos.
? Entrevistar só quem estava na biblioteca é uma amostra
+ por conveniência
- aleatória
- da população inteira
- estratificada
= Ela pode ser usada, mas a limitação precisa ser declarada.
? Um cronômetro sempre marca 1 segundo a menos. Ele é
+ confiável, mas não válido
- válido, mas não confiável
- válido e confiável
- aleatório
= Repete sempre o mesmo resultado, e o resultado está errado.

# Questionários e entrevistas
"Você gostou do nosso excelente aplicativo?" Todo mundo disse que sim. O questionário não mediu a opinião das pessoas. Mediu a educação delas.

## Perguntas que estragam a resposta

- **Que induzem:** "nosso excelente aplicativo".
- **Duplas:** "o sistema é rápido e bonito?". E se for só rápido?
- **Vagas:** "você usa muito?". Muito é quanto?
- **Que pedem futuro:** "você usaria?". As pessoas não sabem.
- **Que constrangem:** "você já colou em uma prova?", com o nome no topo.

```classificar O que há de errado na pergunta?
Induz a resposta: você concorda que estudar é importante?; quanto você amou o novo menu?
Pergunta duas coisas: o professor é claro e pontual?; o site é útil e fácil de usar?
É vaga: você estuda bastante?; você acessa com frequência?
```

O conserto da última: "Em quantos dias da **semana passada** você estudou fora da aula?". Um período certo, no passado, com número.

## Escalas

A **escala Likert** pede o grau de concordância, em geral com 5 pontos, de "discordo totalmente" a "concordo totalmente". Os pontos têm ordem, mas a distância entre eles não é certa. Por isso, prefira a **mediana** e a distribuição à média:

```python rodar
sala_a = [3] * 20
sala_b = [1] * 10 + [5] * 10
def resumo(nome, notas):
    print(nome, "média", sum(notas) / len(notas))
    for n in range(1, 6):
        print("  %d %s" % (n, "#" * notas.count(n)))
resumo("sala A", sala_a)
resumo("sala B", sala_b)
```

A mesma média, 3. Na sala A, todos indiferentes. Na B, metade ama e metade odeia. O número único esconderia a história.

Para medir usabilidade, há um questionário pronto e muito citado, o **SUS**: dez frases, nota de 0 a 100, com média de mercado perto de 68. Use instrumentos validados antes de inventar o seu.

## Entrevista

Questionário alcança muitos com pouco. Entrevista alcança poucos com muito. A **semiestruturada** tem um roteiro, mas deixa seguir o que aparecer.

- Comece fácil.
- Pergunte pela **última vez**: "Me conta da última vez que você travou em um exercício."
- Cale-se. O silêncio de três segundos traz a melhor parte.
- Grave **com autorização** e anote.

Com que quantidade parar? Quando as novas entrevistas só repetem o que você já ouviu. Isso se chama **saturação**.

## Antes de aplicar

```ordenar texto O caminho até as respostas
Listar o que preciso saber para responder ao problema
Escrever uma pergunta para cada item e cortar o resto
Testar com três pessoas parecidas com o público
Corrigir o que elas entenderam errado
Pedir a aprovação ética, se for o caso
Aplicar e guardar as respostas sem os nomes
```

O **teste piloto** da terceira linha é o que mais se pula, e o que mais salva. Depois de 200 respostas, não dá para consertar a pergunta.

?? Um formulário foi divulgado em um grupo de programação: "você usa IA para programar?". Deu 92%. O que se pode afirmar?
== Que 92% **de quem respondeu naquele grupo** usa. Não dos programadores, nem dos estudantes.
== Quem gosta do assunto responde mais. Esse desvio tem nome: viés de autosseleção.

? "O sistema é rápido e seguro?" é uma pergunta ruim porque
+ junta duas perguntas em uma
- é curta demais
- usa palavras difíceis
- pede um número
= Quem acha rápido e inseguro não tem como responder.
? Qual pergunta traz a resposta mais confiável?
+ Quantos dias você estudou na semana passada?
- Você estuda muito?
- Você vai estudar mais no próximo mês?
- Você concorda que devia estudar mais?
= Pede um fato passado, com período definido.
? Duas turmas têm média 3 em uma escala de 1 a 5. O que falta olhar?
+ Como as respostas se distribuem
- O nome de cada aluno
- A ordem das perguntas em inglês
- Nada, as turmas são iguais
= Todos no 3 e metade no 1 com metade no 5 dão a mesma média.

# Experimentos em computação
"Meu algoritmo é mais rápido." Mais rápido que qual, em que dados, em qual máquina, quantas vezes você mediu? Sem essas respostas, é propaganda.

## Comparar de forma justa

1. **Um concorrente de verdade** (*baseline*): o método simples e o melhor conhecido. Vencer um espantalho não vale.
2. **Os mesmos dados** para todos, de preferência públicos.
3. **A mesma máquina**, sem outros programas pesados.
4. **Várias repetições**, porque o tempo varia.
5. **Vários tamanhos**, porque o vencedor pode mudar.

```python rodar
def conta(v):        # ordenação por inserção, contando passos em vez de tempo
    v = list(v); passos = 0
    for i in range(1, len(v)):
        x, j = v[i], i - 1
        while j >= 0 and v[j] > x:
            v[j + 1] = v[j]; j -= 1; passos += 1
        v[j + 1] = x; passos += 1
    return passos
import random
random.seed(1)
for n in [10, 100, 400]:
    sorteado = [random.random() for _ in range(n)]
    print("%4d itens: sorteado %6d passos, quase ordenado %5d" % (n, conta(sorteado), conta(sorted(sorteado)[:-1] + [0])))
```

O mesmo algoritmo, no mesmo tamanho, muda muito conforme o **dado**. Dizer só "é rápido" esconde isso. Contar passos, quando dá, evita o ruído do relógio.

## Média sozinha não basta

Informe a **variação** junto: desvio padrão ou intervalo. "12,1 ± 0,3 s" e "12,1 ± 4 s" são resultados bem diferentes.

```python rodar
import random, math
random.seed(12)
def medir(media, espalha, n):
    return [media + random.uniform(-espalha, espalha) for _ in range(n)]
def resumo(v):
    m = sum(v) / len(v)
    d = math.sqrt(sum((x - m) ** 2 for x in v) / (len(v) - 1))
    return m, 1.96 * d / math.sqrt(len(v))
for n in [5, 30, 200]:
    a, b = medir(12.0, 1.5, n), medir(11.6, 1.5, n)
    (ma, ea), (mb, eb) = resumo(a), resumo(b)
    print("n=%3d  A = %.2f ± %.2f   B = %.2f ± %.2f   %s" % (n, ma, ea, mb, eb, "separados" if mb + eb < ma - ea or ma + ea < mb - eb else "se misturam"))
```

Com poucas medidas, a diferença some no ruído. O **teste estatístico** existe para isso: dizer se o que se viu poderia ser só sorte.

## Significativo não é importante

Um valor-p menor que 0,05 indica que, **se não houvesse diferença**, um resultado assim seria raro. Não diz o tamanho. Com um milhão de medidas, até 0,01% de ganho fica "significativo", e ninguém se importa. Informe sempre **quanto** melhorou.

E não teste vinte coisas para contar só a que deu certo. Com vinte tentativas, uma passa por sorte.

## Repetível

Publique o código, os dados, as versões e a **semente** do sorteio. Outra pessoa deveria apertar um botão e ver os seus números.

```classificar Ajuda ou atrapalha a repetição por outra pessoa?
Ajuda: publicar a semente do sorteio; informar o processador e a memória; colocar os dados em um repositório aberto; dizer a versão das bibliotecas
Atrapalha: "os testes foram feitos em um computador comum"; mostrar só o melhor resultado; dizer que o código está disponível mediante pedido
```

?? Um artigo mostra que o método novo vence em 9 de 10 conjuntos de dados. Os autores escolheram os conjuntos. O que você perguntaria?
== Por que esses dez? Houve outros testados e deixados de fora?
== O décimo é o mais interessante: por que perdeu? Um bom artigo responde sem ser perguntado.

? O que é um baseline em um experimento?
+ O método usado como referência de comparação
- A primeira linha do código
- O pior resultado possível
- O conjunto de dados de teste
= Sem referência, não se sabe se o resultado é bom.
? Por que repetir a medição várias vezes?
+ Porque os valores variam, e uma medida só pode ter sido sorte
- Porque o computador aprende com o uso
- Para o gráfico ter mais cores
- Porque a primeira medida é sempre a melhor
= As repetições permitem informar a média e a variação.
? Um ganho de 0,01% foi "estatisticamente significativo". Isso quer dizer que
+ provavelmente a diferença existe, mas pode ser irrelevante na prática
- o ganho é grande
- o método deve ser adotado
- o experimento está errado
= Significância fala da sorte, e não do tamanho do efeito.

# Ética e dados de pessoas
Em 2014, uma rede social mudou o que 689 mil pessoas viam, para testar se ficariam mais tristes. Ninguém foi avisado. O estudo foi publicado, e a reclamação correu o mundo. A pergunta era científica. O jeito, não.

## Consentimento

Quem participa precisa saber, em linguagem simples: o que vai acontecer, quais os riscos, o que será feito com os dados, e que pode **sair quando quiser**, sem prejuízo. No Brasil, isso vai no **TCLE**, o termo de consentimento livre e esclarecido. Menores de idade precisam da autorização dos responsáveis **e** do próprio assentimento.

"Livre" é a parte difícil. Se o professor pesquisa a própria turma e a participação "vale ponto", ninguém é livre para recusar.

## Comitê de ética

Pesquisa com seres humanos passa por um **CEP**, comitê de ética em pesquisa, pelo sistema Plataforma Brasil, **antes** da coleta. Há casos dispensados, como dados públicos sem identificação ou pesquisa de opinião pública anônima, conforme as regras do Conselho Nacional de Saúde. Na dúvida, pergunte ao comitê da sua instituição, e cedo: a resposta demora semanas.

```ordenar texto A ordem certa
Escrever o projeto e o termo de consentimento
Submeter ao comitê de ética
Esperar a aprovação
Convidar os participantes e colher o consentimento
Coletar os dados
Separar os nomes das respostas
Publicar os resultados sem identificar ninguém
```

## LGPD e dados pessoais

A lei brasileira de proteção de dados vale para pesquisa também. Colete **o mínimo**, para uma finalidade declarada, e proteja. Saúde, religião, raça, opinião política e biometria são **dados sensíveis**, com cuidado extra.

## Tirar o nome não basta

```python rodar
respostas = [
    {"curso": "CC", "idade": 19, "cidade": "Aracaju", "nota": 7},
    {"curso": "CC", "idade": 19, "cidade": "Aracaju", "nota": 9},
    {"curso": "SI", "idade": 20, "cidade": "Aracaju", "nota": 6},
    {"curso": "SI", "idade": 20, "cidade": "Aracaju", "nota": 8},
    {"curso": "CC", "idade": 47, "cidade": "Propriá", "nota": 3},
]
def grupos(campos):
    g = {}
    for r in respostas:
        chave = tuple(r[c] for c in campos)
        g.setdefault(chave, []).append(r["nota"])
    return g
for chave, notas in grupos(["curso", "idade", "cidade"]).items():
    print(chave, notas, "<- dá para saber quem é" if len(notas) == 1 else "")
```

Não há nome em lugar nenhum, e a última pessoa está exposta. O conserto é **agrupar**: faixa de idade em vez de idade, estado em vez de cidade, até ninguém ficar sozinho. É a ideia do **k-anonimato**.

## Honestidade com os resultados

- **Fabricar:** inventar dados.
- **Falsificar:** mudar ou esconder os que incomodam.
- **Plagiar:** já vimos.

Os três acabam com carreiras. E há o meio-termo, mais comum: contar só o que deu certo. Escreva também o que falhou. É o que mais ajuda quem vem depois.

```classificar Aceitável ou não?
Aceitável: excluir uma medida porque o sensor soltou, e dizer isso no texto; publicar um resultado negativo; agrupar as idades em faixas
Não aceitável: excluir as três voltas ruins sem contar; gravar a entrevista escondido; pôr como autor quem não participou
```

?? Você quer analisar mensagens públicas de uma rede social. Precisa pedir autorização a cada um?
== Dado público ainda é dado de **pessoas**. A lei e o comitê podem dispensar o consentimento, mas não o cuidado.
== Não reproduza a frase exata com nome: uma busca encontra o autor. Mostre números e exemplos reescritos.

? O participante de uma pesquisa pode desistir
+ a qualquer momento, sem prejuízo
- só antes de assinar o termo
- apenas com autorização do pesquisador
- só depois da publicação
= É parte do consentimento livre.
? Quando o projeto deve passar pelo comitê de ética?
+ Antes de começar a coleta
- Depois de analisar os dados
- Quando alguém reclamar
- Na semana da defesa
= A aprovação não vale para trás.
? Uma planilha sem nomes traz curso, idade e cidade, e só uma pessoa tem 47 anos em Propriá. O problema é que
+ ela pode ser identificada pela combinação
- falta o nome dela
- a idade deveria ser exata em meses
- a cidade não é um dado
= Combinações raras identificam. Agrupar em faixas resolve.

# Escrever o texto
Os dados estão prontos, o cursor pisca na página em branco, e a banca é em seis semanas. Escrever é trabalho, e não inspiração. E ninguém escreve na ordem em que se lê.

## A ordem de escrever

```ordenar texto Uma ordem que destrava
Tabelas e gráficos dos resultados
Método, enquanto você ainda lembra
Texto dos resultados e discussão
Introdução e trabalhos relacionados
Conclusão
Resumo e título
```

O resumo vem por último porque resume o que ainda não existia.

## A estrutura

- **Introdução:** contexto, problema, objetivo, contribuição e o que há em cada seção.
- **Fundamentação e trabalhos relacionados:** o que o leitor precisa saber, e quem já tentou.
- **Método:** o que foi feito, com detalhes para repetir.
- **Resultados:** o que deu, **sem** opinar.
- **Discussão:** o que significa, o que surpreendeu, os **limites**.
- **Conclusão:** responde ao problema e aponta o próximo passo. Nada novo aparece aqui.

Um teste rápido: o problema na introdução e a resposta na conclusão precisam **combinar**. Leia só as duas.

## O parágrafo

Uma ideia por parágrafo. A primeira frase diz qual. As outras sustentam.

> **Antes:** É de suma importância ressaltar que, no âmbito do desenvolvimento de software, a realização de testes automatizados configura-se como prática que pode vir a contribuir para a melhoria da qualidade.

> **Depois:** Testes automatizados reduzem defeitos. Na equipe estudada, os erros em produção caíram de 14 para 5 por mês após a adoção.

A segunda é mais curta e diz mais. Corte "é importante ressaltar que", "vale destacar que", "no que tange a". Se é importante, a frase mostra.

```classificar Resultado ou discussão?
Resultado: o método A acertou 87% das imagens; 14 dos 20 alunos terminaram a tarefa; o tempo caiu de 9 para 6 segundos
Discussão: a queda pode vir do cache aquecido; o resultado contraria o de Lima (2023); a amostra pequena limita a conclusão
```

## O resumo

Entre 150 e 500 palavras em trabalhos acadêmicos brasileiros, um parágrafo só, com cinco peças: **contexto, objetivo, método, resultado, conclusão**. O resultado traz **número**. "Os resultados foram satisfatórios" não informa nada.

```completar texto Complete o resumo
Alunos esquecem o conteúdo em poucos dias. ({{contexto}})
Este trabalho avalia a revisão espaçada em lógica. ({{objetivo}})
Comparamos duas turmas durante oito semanas. ({{método|metodo}})
A turma com revisão acertou 18% a mais. ({{resultado|resultados}})
```

## Figuras e tabelas

Toda figura tem número, legenda que se entende sozinha, fonte, e é **chamada no texto**: "A Figura 2 mostra...". Eixo sem nome e sem unidade é o erro que toda banca vê primeiro.

## Revisar

Espere um dia. Leia em voz alta. Troque frase de quatro linhas por duas. Peça a alguém de fora da área que conte de volta o que entendeu.

?? Na conclusão, o autor apresenta um gráfico novo e uma técnica que não estava no texto. Qual é o problema?
== A conclusão **fecha**. O leitor não viu o método daquilo, nem a discussão.
== Se o gráfico importa, ele vai para os resultados. Se não, sai.

? Em que seção se diz "a amostra pequena limita a generalização"?
+ Discussão
- Resultados
- Método
- Referências
= É interpretação sobre o alcance do que se achou.
? Por que escrever o resumo por último?
+ Porque ele resume o trabalho já pronto, com resultados
- Porque a banca não lê o resumo
- Porque ele deve conter as referências
- Porque é a parte mais longa
= Sem os resultados, ele viraria uma promessa.
? Qual frase é a mais adequada para um resumo?
+ O tempo médio caiu de 9,2 para 6,1 segundos.
- Os resultados obtidos foram bastante satisfatórios.
- É de suma importância ressaltar o desempenho.
- Como veremos adiante, houve melhora.
= Ela informa quanto, com números.

# Projeto: um pré-projeto em uma página
Vamos juntar tudo em um documento que você pode levar ao orientador amanhã. Uma página. Se não cabe em uma página, a ideia ainda não está clara.

## O modelo

| Parte | Tamanho | Pergunta |
|---|---|---|
| Título provisório | 1 linha | sobre o quê? |
| Problema | 2 frases e uma pergunta | o que não se sabe? |
| Justificativa | 3 frases | e daí? |
| Objetivos | 1 geral, 3 específicos | o que vou entregar? |
| Método | 5 frases | como vou responder? |
| Cronograma | 1 tabela | dá tempo? |
| Riscos | 2 frases | o que pode dar errado? |
| Referências | 5 fontes | quem já andou aqui? |

## Um exemplo preenchido

> **Título:** Revisão espaçada em exercícios de lógica no primeiro período.
> **Problema:** Alunos do primeiro período esquecem a sintaxe entre uma semana e outra. Existe evidência da revisão espaçada em línguas, mas pouca em programação. *A revisão espaçada aumenta o acerto em exercícios de repetição após quatro semanas?*
> **Justificativa:** Lógica tem alta reprovação. Se funcionar, custa quase nada adotar.
> **Objetivo geral:** avaliar o efeito da revisão espaçada no acerto após quatro semanas.
> **Método:** experimento com duas turmas da mesma disciplina, sorteadas. As duas fazem os mesmos exercícios; uma recebe revisões nos dias 1, 3, 7 e 16. Teste antes, teste depois, comparação dos ganhos. Submissão prévia ao comitê de ética.
> **Risco:** alunos que faltam. Plano: convidar 20% a mais e informar as desistências.

## O cronograma honesto

```python rodar
tarefas = [  # nome, início (semana), duração
    ("revisão de literatura", 1, 5), ("comitê de ética", 2, 6), ("preparar exercícios", 4, 4),
    ("teste piloto", 8, 1), ("coleta", 9, 5), ("análise", 14, 2), ("escrita", 5, 13), ("folga", 18, 2),
]
print(" " * 24 + "".join(str(s % 10) for s in range(1, 21)))
for nome, ini, dur in tarefas:
    print("%s%s" % (nome + " " * (24 - len(nome)), " " * (ini - 1) + "#" * dur))
```

Três coisas que quase todo cronograma esquece: o comitê **demora** e a coleta depende dele; a escrita começa cedo, e não no fim; e a **folga** não é preguiça, é experiência.

```ordenar texto As perguntas que o orientador vai fazer, da base ao detalhe
Qual é a pergunta que você quer responder?
Quem já tentou responder, e o que falta?
Por que este método responde a essa pergunta?
Que dados você precisa, e consegue ter?
O que você conclui se o resultado for o contrário do esperado?
Cabe no prazo?
```

A quinta é a melhor pergunta da lista. Se um resultado contrário **não ensina nada**, o experimento está mal desenhado.

## Quatro projetos possíveis na nossa área

1. Comparar três algoritmos em um problema real da sua cidade.
2. Avaliar a acessibilidade dos sites de vinte prefeituras com critérios da WCAG.
3. Medir o efeito de uma mudança de interface no tempo de uma tarefa.
4. Mapear, com protocolo, o que se publicou sobre robótica nas escolas do Nordeste.

Todos cabem em um semestre ou dois, com dados que você consegue.

## A defesa

Vinte minutos, uns quinze slides. Gaste metade no **resultado** e no que ele significa. Quando não souber responder, diga "não medi isso; seria um bom próximo passo". Banca respeita limite declarado e desconfia de quem sabe tudo.

?? Seu experimento deu o contrário do esperado, a duas semanas da entrega. O trabalho está perdido?
== Não. A pergunta foi respondida: a resposta é "não" ou "não nestas condições".
== Discuta por que pode ter sido assim e o que mudaria. Esconder ou forçar o resultado, isso sim, perde o trabalho.

? O que mostra que um experimento foi bem desenhado?
+ Qualquer resultado, até o contrário, ensina algo sobre a pergunta
- Ele sempre confirma a hipótese
- Ele usa o maior número de gráficos
- Ele dispensa o teste piloto
= Se só um dos resultados servisse, não haveria teste de verdade.
? Por que o comitê de ética aparece cedo no cronograma?
+ Porque a coleta só pode começar depois da aprovação
- Porque ele escreve a revisão de literatura
- Porque ele corrige o português
- Porque só atende no começo do ano
= E a análise costuma levar semanas.
? Em um pré-projeto, qual parte responde à pergunta "e daí?"
+ Justificativa
- Cronograma
- Método
- Referências
= Ela mostra quem ganha com a resposta e o que falta no que já existe.
