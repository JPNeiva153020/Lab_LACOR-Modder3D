mercado: Documentação, mensagens de erro, cursos e boa parte das vagas remotas estão em inglês. Ler bem já muda o seu dia a dia; escrever e conversar abrem as vagas em equipes de outros países, que costumam pagar em dólar ou euro.
referencias:
- [MDN Web Docs](https://developer.mozilla.org/en-US/). Documentação clara, boa para treinar: a mesma página existe em português.
- [Google Technical Writing](https://developers.google.com/tech-writing). Curso gratuito de escrita técnica, em inglês.
- [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119). O significado oficial de must, should e may em normas.
- Raymond Murphy. **English Grammar in Use**. Gramática com exercícios, muito usada no mundo todo.

# Ler sem traduzir palavra por palavra
Abra qualquer página de documentação. Você não conhece umas dez palavras, trava na terceira linha e desiste. Quem lê bem em inglês também não conhece todas. A diferença é o que a pessoa faz com isso.

## Três velocidades

- **Skimming:** passar os olhos para saber do que trata. Leia o título, os subtítulos, a primeira frase de cada parágrafo e as figuras.
- **Scanning:** procurar uma informação certa, como quem busca um nome em uma lista. Um número, um parâmetro, uma palavra.
- **Leitura detalhada:** só do trecho que você achou.

Quem começa pela leitura detalhada da página inteira gasta uma hora para achar uma linha.

```passos Achar como mudar a porta de um servidor
título: "Getting started" | "Configuration" | "Deployment" | "FAQ"
> Skimming: qual parte trata disso? "Configuration".
---
Host ... Port ... Logging ... Timeouts ...
> Scanning: procure a palavra "port".
---
By default, the server listens on port 3000. Set the PORT environment variable to change it.
> Agora sim, leia com calma. São duas frases.
```

## Palavras que você já sabe

O vocabulário técnico tem muitos **cognatos**, palavras parecidas nas duas línguas: *function*, *variable*, *memory*, *process*, *information*, *security*. Eles ajudam a adivinhar o resto da frase.

E o próprio texto técnico dá pistas: o que está em fonte de código é nome, e não se traduz; o exemplo logo abaixo costuma explicar a frase de cima.

## A palavra desconhecida

Antes de abrir o tradutor, pergunte:

1. Ela **se repete**? Se aparece uma vez só, talvez não importe.
2. Dá para saber se é **ação, coisa ou qualidade**? Depois de *the* vem uma coisa; depois de *to* costuma vir uma ação.
3. O **exemplo** esclarece?
4. Ela se divide? *Un-readable*, *over-load*, *re-start*.

```ligar Junte a parte da palavra ao que ela acrescenta
un- (unsafe) = não, o contrário
re- (rebuild) = de novo
over- (overload) = demais
-less (stateless) = sem
-able (readable) = que pode ser
mis- (mismatch) = errado, que não combina
```

## O esqueleto da frase

Frases técnicas são compridas, mas o esqueleto é curto. Ache o **verbo principal**, e tudo se organiza:

> The configuration file, which is created when you run the installer, **stores** the credentials used by the server.

Esqueleto: *the file stores the credentials* (o arquivo guarda as credenciais). O resto é detalhe: qual arquivo, quais credenciais.

Cuidado com a pilha de nomes. Em inglês, a coisa principal vem **por último**: *user session timeout error* é um **erro**, de tempo esgotado, da sessão do usuário. Leia de trás para a frente.

```completar texto Leia de trás para a frente
database connection string = {{texto|string|cadeia}} de conexão do banco
password reset link = {{link}} para redefinir a senha
memory usage limit = {{limite}} de uso de memória
```

?? O que é um *file upload size limit*?
== O núcleo é a última palavra: **limit**. É um limite.
== De quê? De tamanho (*size*), do envio (*upload*) de arquivos (*file*): o limite de tamanho para envio de arquivos.

? Você precisa descobrir o valor padrão de um parâmetro em uma página longa. O melhor começo é
+ procurar o nome do parâmetro na página
- ler a página do início ao fim
- traduzir a página inteira
- decorar os subtítulos
= Isso é scanning: ir direto à informação e só então ler com calma.
? Em "server response time", a ideia principal é
+ tempo
- servidor
- resposta
- espera
= A pilha de nomes se lê de trás para a frente: tempo de resposta do servidor.
? Qual é o esqueleto de "The function, which takes two arguments, returns a list of all users created in the last week"?
+ The function returns a list
- Two arguments created users
- The last week returns users
- The function takes the week
= Achar o verbo principal, returns, organiza a frase. O resto são detalhes.

# As palavras que mais aparecem
Umas trezentas palavras cobrem a maior parte de uma documentação. Muitas você já usa sem perceber: *deploy*, *bug*, *login*. Vamos organizar as outras.

## Verbos de ação

| Inglês | Português | Exemplo |
|---|---|---|
| to retrieve / fetch | buscar | fetch the list of users |
| to store | guardar | store the token safely |
| to allow | permitir | allows you to sort |
| to prevent | impedir | prevents duplicate rows |
| to ensure | garantir | ensure the file exists |
| to handle | tratar, cuidar | handle errors |
| to provide | oferecer, passar | provide a valid key |
| to require | exigir | requires version 3 |
| to raise / throw | lançar (um erro) | raises ValueError |
| to rely on | depender de | relies on the cache |

## Pares que confundem

- **push** é empurrar; **pull** é puxar. Na porta e no Git.
- **raise** é levantar; **rise** é subir sozinho.
- **lose** é perder; **loose** é frouxo.
- **save** é salvar; **safe** é seguro.
- **delete** apaga de vez; **remove** tira de um lugar.

## Falsos amigos

São as palavras que parecem uma coisa e são outra:

```ligar Falsos amigos: qual é o sentido certo?
library = biblioteca
actually = na verdade
eventually = por fim, em algum momento
realize = perceber
pretend = fingir
support = dar suporte, ser compatível com
```

*Livraria* é *bookstore*. *Atualmente* é *currently*. E *eventual consistency*, em bancos de dados, quer dizer que os dados **acabam** iguais, e não que ficam iguais de vez em quando.

## Conectores, as placas do texto

São palavras pequenas que mudam tudo:

- **however**, **but**, **although**: vem um contrário. Preste atenção no que vem depois.
- **therefore**, **so**, **thus**: vem uma conclusão.
- **unless**: a menos que. *Do not delete the file unless you have a backup.*
- **otherwise**: senão.
- **instead**, **rather than**: em vez de.
- **while**, **whereas**: enquanto, comparando.
- **so far**, **yet**: até agora, ainda.

Quem ignora o *unless* lê o contrário do que está escrito.

```classificar O que o conector anuncia?
Contrário: however; although; whereas; but
Consequência: therefore; thus; so; as a result
Condição: unless; if; provided that; otherwise
```

## Como aprender de verdade

Lista decorada some em uma semana. Funciona melhor:

1. Anote a palavra **com a frase** em que apareceu.
2. Reveja em dias espaçados: amanhã, em três dias, em uma semana. É o que a revisão desta plataforma faz por você.
3. Use em uma frase sua, nem que seja em um comentário de código.

?? "The cache is not cleared unless the version changes." O que acontece se a versão **não** mudar?
== *Unless* é "a menos que": o cache não é limpo, a menos que a versão mude.
== Se a versão não mudar, o cache **continua lá**. Quem trocar *unless* por "se" entende o oposto.

? O que quer dizer "library" em programação?
+ Biblioteca
- Livraria
- Liberdade
- Lista de livros à venda
= Livraria é bookstore.
? "Eventually, all replicas will have the same value." A frase diz que as réplicas
+ vão acabar com o mesmo valor em algum momento
- de vez em quando têm o mesmo valor
- talvez nunca tenham o mesmo valor
- sempre têm o mesmo valor
= Eventually é "por fim", um falso amigo de "eventualmente".
? "Do not restart the server unless the update has finished." Quando se pode reiniciar?
+ Depois que a atualização terminar
- Enquanto a atualização roda
- Em qualquer momento
- Nunca
= Unless é "a menos que": só com a atualização terminada.

# Must, should e may
Uma palavra de três ou quatro letras decide se a sua implementação está certa ou errada. Na documentação de um protocolo, *must* e *should* têm até definição oficial, na RFC 2119.

## Os graus de obrigação

| Palavra | Força | Tradução |
|---|---|---|
| must, shall, required | obrigatório | deve (sem escolha) |
| must not, shall not | proibido | não pode |
| should, recommended | recomendado | deveria; fuja só com bom motivo |
| should not | desaconselhado | melhor não |
| may, optional | opcional | pode |
| can | capacidade | consegue, é possível |
| will | certeza | vai |

> Clients **must** send a valid token. They **should** retry after a few seconds. They **may** include a request ID.

Sem token, não funciona. Tentar de novo é o esperado. O identificador é por sua conta.

## A armadilha do "não"

- **must not** é proibido: *You must not share this key.*
- **do not have to** é "não precisa": *You don't have to restart.*
- **may not** quase sempre é proibição: *You may not copy this file.* Mas também pode ser "talvez não": *This may not work on Windows.* O sentido vem da frase.

```classificar Obrigatório, opcional ou proibido?
Obrigatório: The field must be unique.; A key is required.; Clients shall close the connection.
Opcional: You may add a comment.; The second argument is optional.; You don't have to log in.
Proibido: Tokens must not be stored in the browser.; You may not resell the data.; Do not edit this file.
```

## Condições

A documentação é cheia de "se isto, então aquilo":

- **If** the file exists, it **is overwritten**. Uma regra geral.
- **If** you call it twice, you **will get** an error. Uma consequência certa.
- **If** the server **were** down, you **would see** a 503. Uma suposição.
- **Once** the build finishes, the page reloads. *Once* aqui é "assim que", e não "uma vez".
- **As long as** the tab is open, the timer runs. Enquanto.

## Ordens com educação

Instruções usam o verbo puro, sem *you*: *Run the command. Open the file. Make sure the port is free.* Não é grosseria, é o estilo.

Já em conversa, um pedido direto soa seco. *Could you review my pull request?* é melhor que *Review my pull request*.

## Avisos e seus graus

- **Note:** uma informação útil.
- **Tip:** uma dica.
- **Caution / Warning:** pode dar problema.
- **Danger:** pode causar perda. Leia tudo antes.

```completar texto Complete com a palavra certa
You {{must}} set a password. (obrigatório)
You {{should}} use at least 12 characters. (recomendado)
You {{may|can}} also enable two-step login. (opcional)
You {{must not|may not|shall not}} share your account. (proibido)
```

?? A especificação diz: "Servers SHOULD support compression." Um servidor sem compressão está errado?
== Não está fora da norma: *should* é recomendação.
== Mas quem não segue precisa saber o porquê. E o **cliente** não pode contar com a compressão: precisa funcionar sem ela.

? "The name must be unique" quer dizer que
+ não pode haver dois nomes iguais
- seria bom evitar usar nomes iguais
- o nome é opcional
- só existe um nome no sistema
= Must é obrigação, sem escolha.
? "You don't have to close the file" significa que
+ não é preciso fechar o arquivo
- é proibido fechar o arquivo
- é obrigatório fechar o arquivo
- o arquivo não pode ser aberto
= Proibir seria "you must not close".
? "Once the upload completes, a link is generated." Quando o link é criado?
+ Assim que o envio termina
- Uma única vez em cada dia
- Antes do envio
- Se o envio falhar
= Once, no começo de uma condição, é "assim que".

# Ler mensagens de erro
O erro em vermelho parece um grito. Na verdade, é o computador contando o que viu, com endereço e tudo. Quem lê com calma resolve em um minuto o que outros resolvem em uma tarde.

## A anatomia

```texto
Traceback (most recent call last):
  File "main.py", line 12, in <module>
    total = soma(precos)
  File "main.py", line 4, in soma
    return a + "10"
TypeError: unsupported operand type(s) for +: 'int' and 'str'
```

- *Traceback (most recent call last)*: o caminho até o erro, com a chamada mais recente **por último**.
- *File "main.py", line 4*: o endereço.
- A **última linha** traz o tipo e a explicação. Em Python, comece por ela.

Em Java e JavaScript, a ordem é a contrária: a mensagem vem na **primeira** linha.

## O vocabulário do erro

```ligar O que cada mensagem está dizendo?
undefined variable = a variável não existe com esse nome
index out of range = posição fora da lista
missing required argument = faltou um argumento obrigatório
permission denied = você não tem autorização
connection refused = ninguém está atendendo nesse endereço ou porta
unexpected token = apareceu um símbolo onde ele não cabia
```

Mais algumas que valem ouro:

- **cannot read properties of undefined (reading 'name')**: você pediu `.name` de algo que não existe. O problema é o que vem **antes** do ponto.
- **expected ... but got / found ...**: esperava uma coisa e recebeu outra. Compare as duas.
- **address already in use**: outro programa já ocupa essa porta.
- **no such file or directory**: o caminho está errado, ou você está em outra pasta.
- **timed out**: demorou demais e desistiu.
- **out of memory**: acabou a memória.
- **deprecated**: ainda funciona, mas vai ser retirado. É aviso, e não erro.

```python rodar
# Provoque os erros e leia as mensagens
def tentar(nome, acao):
    try:
        acao()
    except Exception as e:
        print("%s -> %s: %s" % (nome, type(e).__name__, e))

tentar("lista[9]", lambda: [1, 2, 3][9])
tentar("int('abc')", lambda: int("abc"))
tentar("10 / 0", lambda: 10 / 0)
tentar("5 + '3'", lambda: 5 + "3")
tentar("variável que não existe", lambda: xpto)
```

## Um método em quatro perguntas

1. **What?** Que tipo de erro?
2. **Where?** Que arquivo e linha **meus**? Pule as linhas de bibliotecas.
3. **What was expected?** O que ele queria encontrar?
4. **What changed?** O que mudei desde a última vez que funcionou?

## Pesquisar o erro

Copie a parte **geral** da mensagem e tire o que é só seu: nomes de arquivo, caminhos, números. Em vez de `C:\Users\ana\projeto\main.py TypeError...`, procure `TypeError unsupported operand int and str python`. Entre aspas, a busca exige a frase exata.

E pesquise em inglês: há muito mais respostas.

```ordenar texto Do erro à solução
Ler a linha que traz o tipo e a mensagem
Achar a linha do seu código no caminho
Dizer com suas palavras o que ele esperava
Conferir o valor da variável naquela linha
Pesquisar a parte geral da mensagem, se ainda não estiver claro
Corrigir e rodar de novo o mesmo caso
```

?? `Error: listen EADDRINUSE: address already in use :::3000`. O que houve, e o que você faz?
== Algo já está escutando na porta 3000. Muitas vezes, é o seu próprio servidor, que ficou aberto em outra janela.
== Feche o outro ou use outra porta. Reinstalar tudo não ajudaria.

? Em Python, por onde começar a ler um Traceback?
+ Pela última linha
- Pela primeira linha
- Pelo nome do arquivo da biblioteca
- Pela linha mais comprida
= Ela traz o tipo do erro e a explicação. Depois se sobe até o seu código.
? "Missing required argument: 'email'" quer dizer que
+ faltou passar o email
- o email está escrito errado
- o email é opcional
- o email já existe
= Missing é ausente, required é obrigatório.
? "Cannot read properties of undefined (reading 'length')". Onde está o problema?
+ Na variável antes de .length, que está sem valor
- Na palavra length, escrita errado
- No tamanho da lista, que é grande demais
- No navegador, que é antigo
= Pediu-se o tamanho de algo que não existe. Investigue de onde veio aquela variável.

# Usar uma documentação de verdade
Uma documentação grande não é um livro. É uma cidade: ninguém anda por todas as ruas, mas é preciso saber ler o mapa.

## Os quatro tipos de página

- **Tutorial / Getting started:** leva você pela mão. Bom no primeiro dia.
- **How-to guide:** resolve um problema certo. "How to upload a file."
- **Reference / API:** a lista completa e seca de tudo.
- **Explanation / Concepts:** o porquê das coisas.

Procurar um porquê na referência, ou um parâmetro no tutorial, é entrar na rua errada.

```classificar Em que tipo de página está a resposta?
Tutorial: criar o meu primeiro projeto do zero; instalar e ver algo na tela
Referência: a lista de parâmetros de uma função; o valor padrão de timeout; o que a função devolve
Conceitos: por que o estado é imutável; quando usar fila em vez de chamada direta
```

## Ler uma assinatura

```python
sorted(iterable, /, *, key=None, reverse=False)
```

- **iterable:** obrigatório, porque não tem valor padrão.
- `/` e `*`: marcam que o primeiro vai só por posição, e os outros, só pelo nome.
- **key=None:** opcional; sem ele, vale `None`.

O texto que acompanha: *Return a new sorted list from the items in iterable.* A palavra-chave é **new**: a lista original não muda.

```python rodar
nomes = ["bia", "Ana", "caio"]
print(sorted(nomes))
print(sorted(nomes, key=lambda n: n.lower()))
print(sorted(nomes, reverse=True))
print("a original continua:", nomes)
```

## O vocabulário da referência

```ligar Termos da referência de uma função
returns = o que ela devolve
raises / throws = os erros que ela pode lançar
defaults to = se você não disser nada, vale isto
since version 3.9 = existe a partir dessa versão
in place = muda o próprio objeto, sem criar outro
side effects = o que ela altera além do resultado
```

*Sorts the list* **in place** e *returns a* **new** *list* são funções diferentes, e a confusão entre elas é um erro clássico: `lista = lista.sort()` deixa `lista` valendo `None`.

## Confira a versão

A página tem um seletor de versão, quase sempre no canto de cima. Exemplo que não funciona costuma ser documentação da versão 5 com a biblioteca na 3. Procure também:

- **Changelog / Release notes:** o que mudou.
- **Breaking changes:** o que vai quebrar.
- **Migration guide:** como passar para a nova.

## Ler o exemplo primeiro

Uma técnica honesta: vá direto ao exemplo, rode, mude um detalhe, veja o que acontece. Só depois leia o texto para entender o que surpreendeu. O código está em uma língua que você já fala.

?? A documentação diz: "Returns the index of the first match, or -1 if not found." Um colega escreveu `if (texto.indexOf('a')) {...}`. Funciona?
== Se 'a' estiver na posição 0, o resultado é 0, que vale como falso. Se não achar, é -1, que vale como verdadeiro. Está ao contrário nos dois casos.
== A frase da documentação já dizia o que comparar: `!== -1`.

? "The timeout defaults to 30 seconds." O que isso significa?
+ Sem outra indicação, o limite é de 30 segundos
- O limite é sempre de 30 segundos
- A função falha depois de 30 tentativas
- É preciso informar 30
= Defaults to indica o valor padrão.
? Uma função que ordena "in place"
+ altera a própria lista recebida
- devolve uma nova lista e mantém a original
- ordena só o primeiro item
- não funciona com textos
= Por isso, em Python, lista.sort() devolve None.
? O exemplo da documentação não funciona na sua máquina. O que conferir primeiro?
+ Se a versão da página é a que você tem instalada
- Se o computador é novo
- Se o texto está traduzido
- Se a página tem figuras
= Exemplos de uma versão mais nova são a causa mais comum.

# Escrever no código: nomes, comentários e commits
Quase todo projeto usa inglês nos nomes, mesmo em equipes brasileiras. Não é moda: a linguagem já é em inglês, e `if (usuario.isAtivo())` mistura duas línguas na mesma frase.

## Nomes que contam a história

- **Variáveis e classes** são coisas: `order`, `totalPrice`, `UserRepository`.
- **Funções** são ações: `calculateTotal`, `sendEmail`, `findById`.
- **Verdadeiro ou falso** é uma pergunta: `isActive`, `hasStock`, `canEdit`.
- **Listas** no plural: `users`, e não `userList`.

```ligar Junte o verbo ao que se espera da função
get = devolve algo que já existe
create = faz um novo
update = muda um existente
parse = transforma texto em dado
validate = confere se está certo
toggle = alterna entre ligado e desligado
```

Dois tropeços de brasileiros: a ordem (*price total* em vez de **total price**) e o plural de adjetivo (*actives users* em vez de **active users**; adjetivo em inglês não tem plural).

## Comentários

O comentário explica o **porquê**. O código já diz o quê.

```javascript
// Bad: adds one to the counter
counter += 1;

// Good: the API counts pages from 1, not from 0
page += 1;
```

Marcas comuns: `TODO` (falta fazer), `FIXME` (está errado, arrume), `HACK` (gambiarra consciente), `NOTE` (atenção).

## Mensagens de commit

O costume é usar o verbo no **imperativo**, como se completasse a frase "If applied, this commit will...":

```texto
Add password reset by email
Fix wrong total when the cart is empty
Remove unused images
Update React to version 19
Refactor order service into smaller functions
```

Nada de *Added* ou *Fixing*. E *fix bug* não diz nada: qual?

```ordenar texto Um commit bem escrito, de cima para baixo
Fix duplicate orders when the user double-clicks
The button stayed enabled while the request was running,
so a second click created another order.
Disable it until the response arrives.
Closes 142
```

A primeira linha resume, com até uns 50 caracteres. O corpo diz o problema e o porquê da solução.

## A descrição de um pull request

Um modelo que funciona:

> **What:** Adds a search box to the lessons page.
> **Why:** Students could not find a topic without opening each subject.
> **How to test:** Open /lessons, type "binary", press Enter.

Frases curtas. Presente simples. Ninguém espera literatura; espera clareza.

## Verificar o que escreveu

Leia em voz alta. Se perdeu o fôlego, quebre em duas. Um tradutor ajuda a conferir: traduza o seu inglês **de volta** para o português e veja se ainda diz o que você queria.

?? Que nome você daria a uma função que recebe um pedido e responde se ele já pode ser enviado?
== É uma pergunta de sim ou não: `canBeShipped(order)`, `isReadyToShip(order)`.
== `checkOrder` seria vago: confere o quê, e devolve o quê?

? Qual mensagem de commit segue o costume da área?
+ Add validation to the login form
- Added some stuff
- adding validations
- Fixed
= Verbo no imperativo e dizendo o quê.
? Qual nome é o melhor para uma variável que diz se o usuário é administrador?
+ isAdmin
- adminUser1
- user
- checkTheAdministrator
= Valor de sim ou não se lê como uma pergunta.
? Qual forma está certa em inglês?
+ active users
- actives users
- users actives
- actives user
= O adjetivo vem antes e não tem plural.

# Pedir ajuda e responder em fóruns
Você está travado há duas horas. Em algum lugar do mundo, alguém sabe a resposta e está disposto a ajudar de graça. O que decide se vai ajudar é a sua **pergunta**.

## A pergunta boa

Compare:

> "my code dont work please help urgent!!!"

> "sorted() ignores my key function when the list contains None. I expected the None values at the end, but I get TypeError: '<' not supported between instances of 'NoneType' and 'int'. Python 3.13. Minimal example below."

A segunda diz: o que tentei, o que esperava, o que aconteceu, onde, e como repetir. Quem lê já consegue pensar.

```ordenar texto A ordem de uma boa pergunta
Título com o problema específico
O que estou tentando fazer
O menor código que mostra o problema
O que eu esperava que acontecesse
O que aconteceu, com a mensagem de erro completa
Versões e o que já tentei
```

## O menor exemplo

*Minimal reproducible example* é o menor código que ainda mostra o defeito. Tire tudo que não importa. Em metade das vezes, você acha o erro sozinho no meio do caminho.

## Frases prontas

| Para | Em inglês |
|---|---|
| começar | I'm trying to ... |
| o esperado | I expected it to ... |
| o que houve | Instead, I get ... |
| o que tentei | I've already tried ..., but ... |
| fechar | Any ideas what I'm missing? |
| agradecer | Thanks, that solved it! |

E algumas para responder ou discordar com gentileza:

- *Could you share the full error message?*
- *It looks like ... is undefined at that point.*
- *I might be wrong, but ...*
- *That works, although it may be slow for large lists.*

```completar texto Complete a pergunta
I'm {{trying}} to read a CSV file.
I {{expected}} three columns, but I get only one.
I've {{already|also}} tried changing the separator.
What am I {{missing|doing wrong}}?
```

## Relatar um defeito

Uma *issue* em um projeto aberto pede quase as mesmas coisas, com nomes próprios:

- **Steps to reproduce:** os passos, numerados.
- **Expected behavior** e **Actual behavior**.
- **Environment:** sistema, navegador, versão.

Antes, procure se já existe. *Duplicate of 1203* é a resposta mais comum aos apressados.

## Tom

*Urgent*, *ASAP* e pontos de exclamação em série não aceleram nada: quem responde é voluntário. *Please* uma vez basta. E, quando resolver, volte e conte **como**. A próxima pessoa com o mesmo problema vai chegar pela busca. Talvez seja você, daqui a um ano.

?? Sua pergunta foi fechada como "needs details or clarity". O que falta, provavelmente?
== O menor exemplo, a mensagem completa ou a diferença entre o esperado e o obtido.
== Não é pessoal. Edite a mesma pergunta; ela pode ser reaberta.

? O que é um "minimal reproducible example"?
+ O menor código que ainda mostra o problema
- O projeto completo em um arquivo zip
- Uma foto da tela
- Um resumo sem código
= Quem ajuda precisa conseguir repetir o defeito em segundos.
? Qual frase descreve o comportamento esperado?
+ I expected the list to be sorted
- I get an empty list
- I have tried two solutions
- Thanks in advance
= I expected diz o que deveria ter acontecido.
? Qual título é o melhor para a pergunta?
+ TypeError when sorting a list that contains None
- Help!!!
- Python problem
- My homework does not work, please read
= Ele diz o erro e a situação, e quem sabe a resposta reconhece na hora.

# Ler um artigo científico
Artigos parecem escritos para não serem lidos. Mas eles têm sempre a mesma forma, e quem conhece a forma lê em vinte minutos o que tomaria uma tarde.

## O mapa

- **Abstract:** o resumo de tudo. Leia primeiro.
- **Introduction:** o problema e por que importa. No fim dela costuma vir *In this paper, we...*, a frase mais valiosa do artigo.
- **Related work:** o que outros já fizeram.
- **Method:** como fizeram.
- **Results:** o que deu. Olhe as tabelas e os gráficos.
- **Discussion / Limitations:** o que significa e onde falha.
- **Conclusion:** o resumo do fim, com os trabalhos futuros.

## Três passadas

```ordenar texto A leitura em três passadas
Ler título, resumo e conclusão
Ver as figuras e tabelas com suas legendas
Decidir se vale continuar
Ler a introdução e marcar a contribuição
Ler o método, pulando as demonstrações
Refazer a ideia com as próprias palavras
```

A maioria dos artigos para na terceira linha. Isso não é preguiça, é triagem: de vinte artigos, talvez três importem para o seu trabalho.

## A linguagem dos autores

| Frase | O que quer dizer |
|---|---|
| we propose | nós apresentamos algo novo |
| our approach outperforms | nosso método é melhor que |
| state of the art | o melhor resultado conhecido até agora |
| baseline | o método simples usado para comparar |
| we observe that | vimos que |
| this suggests that | isto indica, sem provar |
| to the best of our knowledge | até onde sabemos |
| future work | o que ficou por fazer |
| et al. | e outros autores |

Repare na diferença de força entre *shows*, *suggests* e *may*. Os autores escolhem com cuidado, e a notícia de jornal costuma apagar essa diferença.

```classificar Afirmação forte ou cautelosa?
Forte: The results show that; We prove that; This demonstrates
Cautelosa: This suggests that; It may be possible; The data appear to indicate
```

## Abreviações do meio do texto

- **e.g.** é "por exemplo"; **i.e.** é "isto é". Não são a mesma coisa.
- **w.r.t.** é "em relação a"; **vs.** é "contra", "comparado a".
- **resp.** é "respectivamente"; **cf.** é "compare com".

## Voz passiva

Artigos dizem *The robots were tested in ten arenas* (os robôs foram testados). A forma é o verbo *to be* mais o particípio: *was built*, *is shown*, *were collected*. Quem fez pouco importa; importa o que foi feito.

```completar texto Passe para a voz passiva
We trained the model. = The model was {{trained}}.
We collected the data in 2025. = The data were {{collected}} in 2025.
Figure 2 shows the results. = The results are {{shown}} in Figure 2.
```

?? O resumo diz: "Our method outperforms the baseline by 12% on dataset A, while results on dataset B are comparable." O método é melhor?
== No conjunto A, 12% melhor. No B, **igual**, na prática: *comparable* é o jeito educado de dizer que não ganhou.
== Pergunte por que não venceu no B. A resposta costuma estar em *Limitations*.

? Em um artigo, onde procurar primeiro a contribuição dos autores?
+ No resumo e no fim da introdução
- Nas referências
- Nos agradecimentos
- No meio do método
= A frase "In this paper, we..." costuma anunciar a contribuição.
? Qual a diferença entre "e.g." e "i.e."?
+ e.g. é "por exemplo", e i.e. é "isto é"
- e.g. é "isto é", e i.e. é "por exemplo"
- As duas significam "e outros"
- e.g. é usado só no fim da frase
= Depois de e.g. vêm exemplos; depois de i.e., a mesma ideia dita de outro jeito.
? "This suggests that sleep improves learning." A frase afirma que
+ há um indício de que o sono melhora o aprendizado
- está provado que o sono melhora muito o aprendizado
- o sono não tem efeito
- o estudo recomenda dormir mais
= Suggests é cauteloso: indica, sem provar.

# Reuniões, mensagens e conversas
"Can you hear me?" A reunião começou, todos falam rápido, e você entendeu metade. Boa notícia: reuniões de tecnologia são repetitivas. Umas trinta frases cobrem quase tudo.

## A reunião diária

O *daily* ou *stand-up* tem sempre três partes:

> **Yesterday** I finished the login page.
> **Today** I'm going to write the tests.
> **I'm blocked** by the API keys. / No blockers.

Repare nos tempos: passado para ontem (*finished*, *fixed*, *worked on*), *going to* para o plano, presente para o que trava.

```ligar Junte a frase à situação
I'm still working on it. = ainda não terminei
I'll take care of it. = pode deixar comigo
It's on my to-do list. = está anotado, mas não comecei
I'm blocked by the design. = não consigo seguir sem isso
It's ready for review. = terminei, alguém pode conferir
Let's take this offline. = vamos tratar disso depois, só nós
```

## Quando não entendeu

Todo mundo, inclusive nativos, pede para repetir. Finge que entendeu é o que dá problema.

- *Sorry, could you repeat that?*
- *Could you speak a bit slower, please?*
- *Just to make sure I understood: you want the report by Friday, right?*

A última é a melhor: repita com as suas palavras. Se entendeu errado, corrigem na hora.

## Prazos sem susto

*By Friday* é **até** sexta. *On Friday* é **na** sexta. *Until Friday* é algo que continua até sexta: *The site is down until Friday*. Trocar *by* por *until* já causou muito atraso.

Outras: *EOD* (fim do dia), *ETA* (previsão), *FYI* (para sua informação), *ASAP* (o quanto antes).

```completar texto Complete com by, on ou until
Please send the file {{by}} Monday. (no máximo até segunda)
The meeting is {{on}} Monday. (na segunda)
I'm on vacation {{until}} Monday. (continuo até segunda)
```

## Mensagens escritas

Curtas, com o pedido no começo:

> Hi Tom, could you review PR 88 today? It fixes the login error on Safari. No rush if you're busy; tomorrow works too.

Evite só *Hi* e esperar resposta. A pessoa está em outro fuso, e você perde um dia.

Para discordar sem criar clima: *I see your point, but...*, *Have we considered...?*, *My concern is that...*.

## A entrevista

Prepare em voz alta três coisas: quem você é (*I'm a computer science student focused on back-end*), um projeto (*I built..., which...*) e uma dificuldade que resolveu. A última segue o método **STAR**: *Situation, Task, Action, Result*.

```ordenar texto Conte uma dificuldade no formato STAR
Our robot kept missing the finish line.
I had to find the cause in two days.
I logged the sensor values and found a timing bug.
After the fix, it finished ten out of ten runs.
```

Sotaque não reprova ninguém. Silêncio, sim. *Let me think for a second* compra tempo com elegância.

?? O gerente escreve: "Can you get this done by EOD?" São 15h para você, e ele está cinco horas atrás. O que perguntar?
== *EOD in which time zone?* Fim do dia para ele pode ser meia-noite para você.
== Em equipe espalhada pelo mundo, escreva hora com fuso: *by 6 pm BRT*.

? "Please finish it by Thursday" pede para terminar
+ até quinta, no máximo
- somente na própria quinta
- depois de quinta
- toda quinta
= By marca o limite final.
? Na reunião diária, "I'm blocked by the database access" quer dizer que
+ não dá para avançar sem o acesso ao banco
- o banco de dados foi apagado
- a pessoa bloqueou o banco
- a tarefa terminou
= Blocked avisa que algo de fora impede o trabalho.
? Qual frase confirma se você entendeu bem?
+ Just to make sure I understood, you want both reports?
- Yes, yes, ok
- Can you hear me?
- Let's take this offline
= Repetir com as próprias palavras faz o engano aparecer na hora.

# Projeto: um README em inglês
O README é a porta do seu projeto. Um recrutador abre, lê por trinta segundos e decide se continua. Vamos escrever um, juntando tudo o que você viu.

## As partes

| Seção | Responde | Tempo verbal |
|---|---|---|
| título e uma frase | o que é? | presente |
| Features | o que faz? | presente ou imperativo |
| Getting started | como rodo? | imperativo |
| Usage | como uso? | exemplos |
| How it works | por que é assim? | presente |
| License | posso usar? | uma linha |

## A frase de abertura

Fórmula: **nome + is a + coisa + that + o que faz + for quem**.

> Line Tracker is a small web app that shows line-follower races in real time for students and judges.

Fuja de *This is my project for the college*. O leitor quer saber o que ele ganha.

## Um exemplo inteiro

```texto
# Line Tracker

A small web app that shows line-follower races in real time.

## Features
- Live scoreboard for up to 20 teams
- Works offline and syncs when the connection returns
- Export results to CSV

## Getting started
You need Node.js 22 or later.

1. Clone the repository.
2. Run `npm install`.
3. Run `npm start` and open http://localhost:3000.

## How it works
Each judge sends events to the server. The server stores them
in order, so a device that was offline can catch up.

## License
MIT
```

Conte os verbos: *clone*, *run*, *open*. Tudo no imperativo. *You need* é melhor que *It is necessary to have*.

```ordenar texto Coloque as partes de um README na ordem de quem lê
Line Tracker shows line-follower races in real time.
Features: live scoreboard and offline mode.
Getting started: clone, install and run.
Usage: open the page and choose a race.
Contributing: open an issue before a big change.
License: MIT.
```

## Erros comuns de quem fala português

- *It's necessary that you install* → **Install**
- *The system have* → **The system has** (*he, she, it* pedem o *s*)
- *Informations* → **information** (não tem plural)
- *In the moment* → **at the moment**
- *Explain me* → **explain to me**
- Frase sem sujeito: *Is fast* → **It is fast**

O último é o mais comum: em português dá para esconder o sujeito; em inglês, não.

```completar texto Corrija completando
{{It}} is easy to install.
The app {{has}} two screens. (have ou has?)
This {{information}} is saved in the browser. (information ou informations?)
Explain {{to}} me how it works.
```

## Revisar

1. Traduza de volta e compare.
2. Corte cada *very*, *really* e *just*.
3. Peça a alguém que **siga** as instruções em um computador limpo. Onde a pessoa parar, falta uma frase.

?? Um README diz: "This is a very powerful and innovative system developed with the most modern technologies." O que há de errado?
== Está gramaticalmente certo e não informa **nada**. Serviria para qualquer projeto.
== Troque por fatos: o que faz, para quem, com quais tecnologias, como rodar.

? Qual é a melhor primeira frase para um README?
+ Tide is a command-line tool that renames photos by date.
- This is my first project, sorry for the bugs.
- Welcome to the best project ever!
- The project was made in 2026 by three good friends of mine.
= Diz o que é e o que faz, em uma linha.
? Qual frase está correta?
+ The system has three modules.
- The system have three modules.
- System having three modules.
- Has three modules the system.
= Com he, she e it, o verbo have vira has.
? Por que "Is very fast" está errado em inglês?
+ Falta o sujeito: It is very fast
- Falta o plural de fast
- Very não existe
- O verbo deveria ser are
= Diferente do português, a frase em inglês precisa do sujeito escrito.
