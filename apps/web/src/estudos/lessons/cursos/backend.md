mercado: Back-end é uma das funções com mais vagas no Brasil. Java com Spring, C# com .NET, Node.js e Python dominam os anúncios. Entrevistas pedem API REST, SQL, autenticação, testes e o que acontece quando dois pedidos chegam juntos.
referencias:
- [MDN: HTTP](https://developer.mozilla.org/pt-BR/docs/Web/HTTP). Referência completa, boa parte em português.
- Martin Kleppmann. **Designing Data-Intensive Applications**. O livro mais citado da área, em inglês.
- Leonard Richardson e Mike Amundsen. **RESTful Web APIs**.
- [OWASP API Security Top 10](https://owasp.org/API-Security/). As falhas mais comuns em APIs.
- [The Twelve-Factor App](https://12factor.net/pt_br/). Doze regras curtas para serviços na web, em português.

# Do outro lado da tela
Você clica em "Inscrever", e a tela diz "Pronto". Entre as duas coisas, um programa que você nunca viu conferiu quem é você, se havia vaga, gravou no banco e respondeu. Esse programa é o **back-end**.

## Por que não fazer tudo no navegador?

Porque o navegador é do usuário. Qualquer pessoa abre as ferramentas do desenvolvedor, muda o código e manda o que quiser. Uma regra que só existe na tela é um pedido educado, não uma regra.

O servidor cuida do que precisa de confiança:

- **dados compartilhados**, que todos veem iguais;
- **regras** que não podem ser burladas (preço, vaga, nota);
- **segredos**, como a senha do banco e a chave do pagamento;
- **tarefas** que continuam com a tela fechada.

```classificar Onde esta regra precisa valer?
No servidor: o desconto só vale para aluno; a equipe tem no máximo 4 pessoas; só o juiz lança a nota; a senha do banco de dados
Basta na tela: avisar que o e-mail está sem arroba enquanto a pessoa digita; mostrar a senha ao tocar no olho; tema claro ou escuro
```

Repare: conferir o e-mail na tela é **conforto**. O servidor confere de novo, sempre.

## A vida de um pedido

```passos POST /inscricoes
navegador -> POST /inscricoes {"oficina": 7}
> O texto chega pela rede, na porta em que o servidor escuta.
---
roteador: POST + /inscricoes = função criarInscricao
> O método e o caminho escolhem o código.
---
autenticação: quem é? Ana, aluna.
> Sem identidade, para aqui: 401.
---
validação: oficina 7 existe? O corpo tem o formato certo?
> Dado ruim para aqui: 400.
---
regra: há vaga? Ana já está inscrita?
> A parte que só este sistema tem.
---
banco: grava. resposta: 201 Created {"id": 991}
> A tela mostra "Pronto".
```

Quase todo pedido, em qualquer linguagem, segue esse roteiro.

## Um servidor em miniatura

Um servidor é uma função que recebe um pedido e devolve uma resposta. Dá para escrever o esqueleto sem rede nenhuma:

```python rodar
inscricoes = []
vagas = {7: 2}

def criar(pedido):
    if not pedido.get("usuario"):
        return 401, "Entre na sua conta"
    oficina = pedido["corpo"].get("oficina")
    if oficina not in vagas:
        return 400, "Oficina não existe"
    if (pedido["usuario"], oficina) in inscricoes:
        return 409, "Você já está inscrito"
    if vagas[oficina] == 0:
        return 409, "Acabaram as vagas"
    vagas[oficina] -= 1
    inscricoes.append((pedido["usuario"], oficina))
    return 201, "Inscrito"

rotas = {("POST", "/inscricoes"): criar}

def servidor(metodo, caminho, usuario=None, corpo=None):
    acao = rotas.get((metodo, caminho))
    if not acao:
        return 404, "Não encontrado"
    return acao({"usuario": usuario, "corpo": corpo or {}})

for args in [("POST", "/inscricoes"), ("POST", "/inscricoes", "ana", {"oficina": 7}), ("POST", "/inscricoes", "ana", {"oficina": 7}), ("POST", "/inscricoes", "bia", {"oficina": 7}), ("POST", "/inscricoes", "caio", {"oficina": 7}), ("GET", "/nada")]:
    print(args[2] if len(args) > 2 else "sem conta", "->", *servidor(*args))
```

## O que uma estrutura pronta faz

Spring, Express, Django, FastAPI, ASP.NET: todos entregam o roteador, a leitura do corpo, a conversão para JSON e pontos onde encaixar autenticação. O que nenhum traz é a **regra do seu problema**. É nela que você vai passar o tempo.

## Processos e simultaneidade

Um servidor atende muita gente ao mesmo tempo. Há dois jeitos principais: uma linha de execução por pedido (Java tradicional), ou uma única linha que nunca fica parada esperando, trocando de tarefa a cada espera de rede ou de disco (Node.js). O segundo tem uma regra de ouro: **não trave o laço** com uma conta demorada, porque todos esperam junto.

?? A tela não deixa digitar quantidade negativa no carrinho. Um pedido chega ao servidor com quantidade -3. Como?
== Alguém montou o pedido sem usar a tela, com o `curl` ou com o console do navegador.
== Sem conferência no servidor, o total ficaria negativo, e a loja pagaria ao cliente. Isso já aconteceu em lojas de verdade.

? Por que a validação da tela não basta?
+ Porque o pedido pode ser enviado sem passar pela tela
- Porque o JavaScript é lento
- Porque o navegador não sabe comparar números
- Porque a tela não tem acesso ao teclado
= Quem controla o navegador é o usuário. A regra precisa valer no servidor.
? O que o roteador de um servidor faz?
+ Escolhe a função a partir do método e do caminho
- Conecta o servidor à internet
- Criptografa as senhas
- Guarda os dados em disco
= POST em /inscricoes leva a um código; GET no mesmo caminho, a outro.
? Em um servidor de laço único, como o Node.js, o que é preciso evitar?
+ Uma conta demorada que segure o laço
- Responder em JSON
- Ler do banco de dados
- Ter mais de uma rota
= Enquanto a conta roda, nenhum outro pedido é atendido.

# Desenhar uma API REST
Uma API é uma promessa: "se você pedir assim, eu respondo assado". Quem a usa não vê o seu código, só a promessa. Uma boa API se adivinha; uma ruim precisa de reunião.

## Recursos são substantivos

No estilo **REST**, o endereço diz **o quê**, e o método HTTP diz **o que fazer**:

| Pedido | Significado |
|---|---|
| GET /equipes | listar |
| POST /equipes | criar uma |
| GET /equipes/12 | ver a 12 |
| PATCH /equipes/12 | mudar uma parte |
| PUT /equipes/12 | trocar inteira |
| DELETE /equipes/12 | apagar |
| GET /equipes/12/partidas | partidas da equipe 12 |

`/criarEquipe` e `/getEquipes` são o cheiro de quem ainda pensa em funções. O verbo já está no método.

## Seguro e idempotente

- **Seguro:** não muda nada. GET é seguro. Por isso um robô de busca pode visitar todos os seus GET; se houver um `GET /apagar?id=3`, ele apaga.
- **Idempotente:** repetir dá o mesmo resultado. PUT e DELETE são; POST não.

A diferença aparece quando a internet falha no meio. O aplicativo não sabe se o pedido chegou. Com PUT, tenta de novo sem medo. Com POST, pode criar dois.

```python rodar
equipes = {}
proximo = [1]
def post(dados):
    id = proximo[0]
    proximo[0] += 1
    equipes[id] = dados
    return id
def put(id, dados):
    equipes[id] = dados

for tentativa in range(3):   # a rede falhou, e o aplicativo insistiu
    post({"nome": "Faísca"})
print("depois de 3 POST:", equipes)
equipes.clear()
for tentativa in range(3):
    put(50, {"nome": "Faísca"})
print("depois de 3 PUT: ", equipes)
```

Para um POST seguro contra repetição, como o de pagamento, o cliente manda uma **chave de idempotência**: um número único. O servidor guarda a resposta por chave e devolve a mesma se ela se repetir.

## O código da resposta

- **2xx deu certo:** 200 OK, 201 criado, 204 sem conteúdo.
- **4xx o erro é do pedido:** 400 formato ruim, 401 não sei quem é você, 403 sei quem é e não pode, 404 não existe, 409 conflito, 422 dado que não faz sentido, 429 pedidos demais.
- **5xx o erro é meu:** 500 algo quebrou, 503 estou fora do ar.

```ligar Que código devolver?
Token ausente = 401
Aluno tentando lançar nota = 403
E-mail já cadastrado = 409
JSON com vírgula sobrando = 400
Equipe criada = 201
O banco não respondeu = 503
```

O pecado clássico é responder 200 com `{"erro": "não encontrado"}`. O cache guarda, o monitoramento não vê, e quem usa a API precisa adivinhar.

## Listas grandes

Nunca devolva "todos". Use **paginação**. Por página (`?pagina=3`) é simples, mas repete ou pula itens se a lista muda no meio. Por **cursor** (`?depois=991`) continua de onde parou e usa bem o índice do banco.

```python rodar
itens = list(range(20, 0, -1))     # do mais novo para o mais velho
def pagina(n, tam=5):
    return itens[(n - 1) * tam:n * tam]
def cursor(depois=None, tam=5):
    return [x for x in itens if depois is None or x < depois][:tam]

p1, c1 = pagina(1), cursor()
itens.insert(0, 21)               # chegou um item novo
print("página:", p1, pagina(2), "<- o 16 repetiu")
print("cursor:", c1, cursor(c1[-1]))
```

## Versões e mudanças

Acrescentar um campo não quebra ninguém. Renomear ou tirar quebra. Quando for inevitável, publique `/v2` e mantenha a antiga por um prazo avisado. E documente em **OpenAPI**, um arquivo que descreve cada rota e gera página de consulta e código de cliente.

?? Um sistema tem a rota `POST /pedidos/88/cancelar`. É REST? É errado?
== Pela regra pura, seria um PATCH no pedido, mudando a situação.
== Mas "cancelar" tem regras próprias (estornar, avisar), e muita API boa usa um verbo nesses casos. A regra é um guia: o importante é ser previsível e igual no sistema inteiro.

? Qual rota segue o estilo REST para criar uma partida?
+ POST /partidas
- GET /criarPartida
- POST /partidas/criar/nova
- GET /partidas?acao=criar
= O endereço nomeia o recurso, e o método diz a ação.
? Um aluno com a conta aberta tenta apagar a equipe de outro. O código certo é
+ 403
- 401
- 200
- 500
= Sabemos quem ele é, mas ele não tem permissão. O 401 é para quem não se identificou.
? Por que repetir um PUT é seguro, e repetir um POST não?
+ O PUT é idempotente: o resultado final é o mesmo
- O PUT é mais rápido
- O POST não funciona em redes lentas
- O PUT é criptografado
= O POST repetido pode criar vários registros iguais.

# Organizar o código em camadas
O primeiro servidor de todo mundo é uma função de 200 linhas que lê o pedido, confere a regra, monta o SQL e escreve o JSON. Funciona, até precisar da mesma regra em outro lugar.

## Três camadas

- **Controlador:** fala HTTP. Lê o pedido, chama o serviço, escolhe o código da resposta.
- **Serviço:** a regra do negócio. Não sabe o que é HTTP nem SQL.
- **Repositório:** fala com o banco. Não sabe a regra.

```texto
pedido -> [controlador] -> [serviço] -> [repositório] -> banco
              HTTP           regra          SQL
```

A dependência vai em um sentido só. Se amanhã a inscrição também puder ser feita por um robô do Discord, muda só a primeira caixa.

```python rodar
class SemVaga(Exception):
    pass

class RepositorioEmMemoria:
    def __init__(self, vagas):
        self.vagas = dict(vagas)
        self.lista = []
    def vagas_de(self, oficina):
        return self.vagas[oficina]
    def gravar(self, aluno, oficina):
        self.vagas[oficina] -= 1
        self.lista.append((aluno, oficina))

class ServicoDeInscricao:
    def __init__(self, repositorio, avisar):
        self.repositorio = repositorio
        self.avisar = avisar
    def inscrever(self, aluno, oficina):
        if self.repositorio.vagas_de(oficina) == 0:
            raise SemVaga()
        self.repositorio.gravar(aluno, oficina)
        self.avisar(aluno, "Inscrição feita")

def controlador(servico, usuario, corpo):
    try:
        servico.inscrever(usuario, corpo["oficina"])
        return 201
    except SemVaga:
        return 409

avisos = []
servico = ServicoDeInscricao(RepositorioEmMemoria({7: 1}), lambda a, t: avisos.append((a, t)))
print(controlador(servico, "ana", {"oficina": 7}))
print(controlador(servico, "bia", {"oficina": 7}))
print(avisos)
```

## Receber as peças prontas

Repare que o serviço não cria o repositório: ele o **recebe** no construtor. Isso é **injeção de dependência**. O ganho apareceu ali mesmo: testamos a regra com um banco de mentira, na memória, e um "e-mail" que só anota em uma lista. Sem instalar nada, em milissegundos.

Spring e .NET fazem essa montagem sozinhos, lendo os tipos do construtor. O princípio é o mesmo.

```classificar Em que camada fica?
Controlador: ler o cabeçalho de autorização; devolver 404 quando não existe; transformar o resultado em JSON
Serviço: recusar inscrição depois do prazo; calcular o desconto; impedir que a equipe passe de 4 pessoas
Repositório: escrever o SELECT; transformar a linha da tabela em objeto; abrir a transação do banco
```

## Não devolva a linha do banco

A tabela `usuarios` tem `senha_hash`, `cpf` e `criado_em`. Se o controlador transforma a linha inteira em JSON, tudo vai para o navegador, mesmo que a tela só mostre o nome. Use um objeto de resposta (**DTO**) com os campos escolhidos:

```python rodar
import json
linha = {"id": 3, "nome": "Ana", "email": "ana@exemplo.br", "senha_hash": "x9f...", "cpf": "000.000.000-00"}
def publico(u):
    return {"id": u["id"], "nome": u["nome"]}
print(json.dumps(publico(linha)))
```

O caminho contrário também é perigoso. Se o código copia para o banco **todos** os campos que chegaram, alguém manda `{"nome": "Ana", "admin": true}` e vira administradora. O nome da falha é **atribuição em massa**.

## Configuração fora do código

Endereço do banco, chaves e modo de execução mudam entre a sua máquina, o teste e o ar. Ficam em **variáveis de ambiente**. Um bom teste: se o repositório virasse público agora, algum segredo vazaria?

## Quantas camadas?

Em um sistema pequeno, três bastam, e às vezes duas. Camada que só repassa a chamada é peso. A pergunta útil é: "se eu trocar X, quantos arquivos mudam?".

?? Um colega pôs a regra "máximo de 4 por equipe" no controlador da página web. Meses depois, fizeram o aplicativo de celular, com outro controlador. O que pode acontecer?
== O aplicativo aceita a quinta pessoa: a regra ficou para trás.
== No serviço, a regra valeria para as duas portas de entrada.

? Em qual camada fica a regra "não aceita inscrição depois do prazo"?
+ No serviço
- No controlador
- No repositório
- No navegador
= Assim ela vale para qualquer forma de entrada, e pode ser testada sem HTTP e sem banco.
? O que a injeção de dependência facilita?
+ Trocar o banco real por um de mentira nos testes
- Escrever SQL mais rápido
- Reduzir o tamanho do JSON
- Dispensar o uso de classes
= A peça recebe o que usa, em vez de criar por conta própria.
? O servidor grava no usuário todos os campos que vieram no JSON. Qual é o risco?
+ Alguém enviar um campo como admin e ganhar poder
- O JSON ficar grande demais
- A página abrir mais devagar
- O e-mail chegar repetido
= É a atribuição em massa. Copie só os campos permitidos.

# Conversar com o banco de dados
O gargalo de um sistema web quase nunca é a linguagem. É a conversa com o banco: consultas demais, sem índice, ou uma transação esquecida aberta.

## SQL na mão, construtor ou ORM

- **SQL na mão:** controle total, mais digitação.
- **Construtor de consultas:** monta o SQL com funções, conferindo nomes.
- **ORM** (mapeamento objeto-relacional): trabalha com objetos e gera o SQL. Hibernate, Entity Framework, Prisma, Django ORM.

O ORM acelera o comum: salvar, buscar por id, listar. Nas consultas difíceis, escreva SQL. Usar ORM não dispensa saber SQL; ele só esconde a conta até ela chegar.

## Sempre com parâmetros

```python rodar
def ruim(nome):
    return "SELECT * FROM alunos WHERE nome = '" + nome + "'"
print(ruim("Ana"))
print(ruim("x' OR '1'='1"))
```

O segundo texto devolve **todos** os alunos. É a injeção de SQL. O remédio é mandar o texto e o valor **separados**, e o banco nunca confunde um com o outro:

```javascript
await banco.query('SELECT * FROM alunos WHERE nome = $1', [nome]);
```

## O problema N + 1

Você lista 50 equipes e, para cada uma, busca o capitão. Uma consulta pela lista e cinquenta pelos capitães.

```python rodar
capitaes = {i: "aluno-%d" % i for i in range(1, 51)}
equipes = [{"id": i, "capitao_id": i} for i in range(1, 51)]
consultas = [0]
def banco(resultado, ms=[0]):
    consultas[0] += 1
    return resultado

lista = banco(equipes)
for e in lista:
    e["capitao"] = banco(capitaes[e["capitao_id"]])
print("uma por uma: %d consultas, cerca de %d ms" % (consultas[0], consultas[0] * 4))

consultas[0] = 0
lista = banco(equipes)
ids = [e["capitao_id"] for e in lista]
achados = banco({i: capitaes[i] for i in ids})      # WHERE id IN (...)
for e in lista:
    e["capitao"] = achados[e["capitao_id"]]
print("em lote:     %d consultas, cerca de %d ms" % (consultas[0], consultas[0] * 4))
```

Com dez registros no seu computador, ninguém percebe. Com dez mil no ar, o site para. ORMs caem nisso com facilidade, porque `equipe.capitao` parece só um campo. Ligue o registro de consultas durante o desenvolvimento e **conte**.

## Transações no lugar certo

Se a operação tem duas gravações que precisam acontecer juntas, elas ficam na mesma transação:

```sql rodar
CREATE TABLE conta (dono TEXT PRIMARY KEY, saldo INTEGER CHECK (saldo >= 0));
INSERT INTO conta VALUES ('ana', 100), ('bia', 20);
BEGIN;
UPDATE conta SET saldo = saldo - 70 WHERE dono = 'ana';
UPDATE conta SET saldo = saldo + 70 WHERE dono = 'bia';
COMMIT;
SELECT * FROM conta;
```

E um cuidado: **não chame serviços lentos com a transação aberta**. Se o envio do e-mail demora 5 segundos, as linhas ficam presas 5 segundos.

## Conexões são poucas

Abrir uma conexão leva tempo, e o banco aceita um número limitado. O **pool** mantém algumas abertas e empresta. Se cada pedido segura uma por 100 ms, e o pool tem 10, o teto é de 100 pedidos por segundo. Aumentar o pool nem sempre ajuda: encurtar o uso ajuda sempre.

$ pedidos por segundo = conexões ÷ tempo que cada pedido segura a conexão

## Migrações

A estrutura do banco também muda, e a mudança precisa ser repetível. **Migrações** são arquivos numerados, guardados com o código, aplicados uma vez e em ordem. Nunca edite uma já aplicada; escreva outra.

```ordenar texto Renomear a coluna "fone" para "telefone" sem parar o sistema
Criar a coluna telefone, vazia
Publicar código que grava nas duas
Copiar os valores antigos de fone para telefone
Publicar código que só lê e grava telefone
Apagar a coluna fone
```

?? A listagem de alunos é rápida no seu computador e leva 9 segundos no ar. O código é o mesmo. Que diferenças investigar?
== A **quantidade de dados** (20 linhas contra 80 mil): falta de índice e N + 1 só doem com volume.
== A **distância** até o banco: 0,1 ms no seu computador e 3 ms na rede, vezes o número de consultas.

? O que é o problema N + 1?
+ Uma consulta para a lista e mais uma para cada item dela
- Uma tabela com uma coluna a mais
- Um índice repetido
- Um erro de arredondamento
= Resolve-se buscando os relacionados em lote ou com uma junção.
? Como evitar injeção de SQL?
+ Enviar os valores como parâmetros, separados do comando
- Trocar aspas simples por duplas
- Esconder o nome das tabelas
- Usar apenas letras maiúsculas
= O banco recebe o valor como dado e nunca o executa.
? Por que não enviar um e-mail com a transação aberta?
+ Porque as linhas ficam presas enquanto o e-mail não sai
- Porque o banco não aceita texto longo
- Porque o e-mail seria apagado no COMMIT
- Porque transações só funcionam com números
= Transação deve ser curta. O envio vai para depois, de preferência em uma fila.

# Quem é você: sessões e tokens
O HTTP não tem memória: cada pedido chega como se fosse o primeiro. Se a pessoa entrou há cinco minutos, como o servidor sabe?

## Duas perguntas diferentes

- **Autenticação:** quem é você?
- **Autorização:** você pode fazer isso?

A primeira acontece uma vez, na entrada. A segunda, em **cada** pedido.

## Sessão com cookie

O servidor cria um código aleatório, guarda "esse código é da Ana" e manda o código em um cookie. O navegador devolve o cookie sozinho em todo pedido.

```passos Entrar com sessão
Ana -> e-mail e senha
> O servidor confere o hash da senha.
---
servidor: sessoes["f83a...c1"] = {usuario: 3, vence: 18h}
> Um código sorteado, impossível de adivinhar.
---
resposta: Set-Cookie: sessao=f83a...c1; HttpOnly; Secure; SameSite=Lax
> HttpOnly: o JavaScript da página não lê. Secure: só por HTTPS. SameSite: não vai junto em pedidos disparados por outros sites.
---
próximo pedido -> Cookie: sessao=f83a...c1
> O servidor procura o código e acha a Ana.
```

Para sair, basta apagar do lado do servidor. Vale na hora.

## Token assinado (JWT)

O **JWT** leva os dados **dentro** dele, com uma assinatura. O servidor não guarda nada: confere a assinatura e confia.

```python rodar
import json, binascii
def b64(t):
    return binascii.b2a_base64(t.encode()).decode().strip().rstrip("=").replace("+", "-").replace("/", "_")
def assina(texto, segredo):          # brinquedo! O de verdade usa HMAC-SHA256
    h = 7
    for c in texto + segredo:
        h = (h * 31 + ord(c)) % 2**32
    return "%08x" % h
def criar(dados, segredo):
    corpo = b64(json.dumps({"alg": "demo"})) + "." + b64(json.dumps(dados))
    return corpo + "." + assina(corpo, segredo)
def conferir(token, segredo):
    corpo, assinatura = token.rsplit(".", 1)
    return assina(corpo, segredo) == assinatura

t = criar({"id": 3, "papel": "aluno"}, "segredo-do-servidor")
print(t)
meio = t.split(".")[1]
print("qualquer um lê:", binascii.a2b_base64((meio + "=" * (-len(meio) % 4)).encode()).decode())
falso = t.split(".")[0] + "." + b64(json.dumps({"id": 3, "papel": "admin"})) + "." + t.split(".")[2]
print("original:", conferir(t, "segredo-do-servidor"), " adulterado:", conferir(falso, "segredo-do-servidor"))
```

Duas lições: o conteúdo é **legível** por qualquer um (não ponha segredo ali), e não dá para **alterar** sem quebrar a assinatura.

| | Sessão | JWT |
|---|---|---|
| Onde fica o estado | no servidor | no próprio token |
| Encerrar agora | apaga e pronto | difícil antes de vencer |
| Vários serviços | todos consultam o mesmo lugar | cada um confere sozinho |
| Tamanho | pequeno | maior, vai em todo pedido |

O comum é combinar: token de acesso curto (minutos) e um de renovação, guardado no servidor, que pode ser cancelado. Para um site comum, a sessão com cookie resolve e é mais simples.

## Entrar com o Google

**OAuth 2.0** é o protocolo para autorizar um aplicativo sem entregar a senha. O **OpenID Connect** acrescenta a identidade em cima dele. O site nunca vê a sua senha do Google; recebe um código, troca por um token e descobre quem você é.

## Autorização em cada objeto

A falha número um da lista da OWASP para APIs é esquecer de conferir o **dono**:

```python rodar
notas = {1: {"dono": "ana", "nota": 9}, 2: {"dono": "bia", "nota": 6}}
def errado(usuario, id):
    return 200, notas[id]              # está logado, então pode?
def certo(usuario, id):
    n = notas.get(id)
    return (200, n) if n and n["dono"] == usuario else (404, None)
print("errado:", errado("ana", 2))
print("certo: ", certo("ana", 2))
```

Ana trocou `/notas/1` por `/notas/2` no endereço e viu a nota da Bia. Responder 404, em vez de 403, nem revela que a nota existe.

?? Um sistema com JWT de validade de 30 dias demitiu um funcionário. Bloquearam a conta dele no banco. Ele ainda entra?
== Sim, enquanto o token não vencer, se ninguém consulta o banco. A assinatura continua válida.
== Por isso os tokens de acesso duram minutos, e a renovação confere se a conta continua ativa.

? O conteúdo de um JWT comum é
+ legível por qualquer um, mas não pode ser alterado sem invalidar a assinatura
- secreto, porque é criptografado
- guardado no banco do servidor
- a senha do usuário embaralhada
= Ele é assinado, e não cifrado.
? Para que serve o atributo HttpOnly do cookie?
+ Impedir que o JavaScript da página leia o cookie
- Obrigar o uso de HTTP sem criptografia
- Fazer o cookie durar para sempre
- Permitir o cookie em outros sites
= Se um script malicioso entrar na página, ele não consegue copiar a sessão.
? Ana está logada e acessa /notas/2, que é de Bia. O servidor deveria
+ conferir se a nota é dela e recusar
- mostrar, porque Ana está autenticada
- pedir a senha de Ana de novo e mostrar
- apagar a nota
= Estar autenticado não é estar autorizado. A conferência é feita objeto por objeto.

# Validar e tratar erros
Todo dado que vem de fora é suspeito: formulário, cabeçalho, arquivo, resposta de outro sistema. E toda operação pode falhar. Um bom back-end é, em boa parte, a resposta calma a essas duas frases.

## Validar na fronteira

Confira **tudo na entrada**, transforme em um objeto confiável e, dali para dentro, pare de desconfiar:

```python rodar
def ler_equipe(corpo):
    erros = {}
    nome = corpo.get("nome")
    if not isinstance(nome, str) or not 3 <= len(nome.strip()) <= 40:
        erros["nome"] = "Use de 3 a 40 letras"
    pessoas = corpo.get("pessoas")
    if not isinstance(pessoas, int) or isinstance(pessoas, bool) or not 1 <= pessoas <= 4:
        erros["pessoas"] = "De 1 a 4 pessoas"
    if erros:
        return None, erros
    return {"nome": nome.strip(), "pessoas": pessoas}, {}

for corpo in [{"nome": "  Faísca ", "pessoas": 3, "admin": True}, {"nome": "X", "pessoas": "3"}, {}]:
    print(ler_equipe(corpo))
```

Três detalhes que valem ouro: devolve **todos** os erros de uma vez, limita os **tamanhos** e ignora o campo `admin`, que ninguém pediu. Bibliotecas como Zod, Pydantic e Bean Validation fazem isso com menos código.

## Erros esperados e inesperados

- **Esperado:** faz parte do negócio. "Acabaram as vagas." Tem código 4xx e mensagem para a pessoa.
- **Inesperado:** defeito ou queda. Tem código 500, mensagem genérica para fora e detalhe completo no registro, para a equipe.

Nunca mostre o erro interno ao usuário. O texto `column "senha_hash" does not exist` ensina o seu banco a quem ataca.

```json
{
  "erro": "sem_vagas",
  "mensagem": "As vagas desta oficina acabaram. Você pode entrar na lista de espera.",
  "id": "req-7f21"
}
```

O campo `id` é o elo: a pessoa manda "req-7f21" para o suporte, e você acha o caso exato no registro.

## Chamar outro sistema

O serviço de pagamento pode demorar, cair ou responder besteira. Quatro defesas:

1. **Tempo limite** (*timeout*), sempre. Sem ele, um serviço travado prende todos os seus pedidos.
2. **Tentar de novo**, só se a operação for idempotente, e esperando cada vez mais, com um pouco de sorteio.
3. **Disjuntor** (*circuit breaker*): depois de várias falhas, pare de tentar por um tempo.
4. **Plano B:** mostrar o último valor conhecido, ou avisar e seguir.

```python rodar
import random
random.seed(3)
class Disjuntor:
    def __init__(self, limite=3, espera=5):
        self.falhas, self.limite, self.espera, self.abre_ate = 0, limite, espera, -1
    def chamar(self, agora, funcao):
        if agora < self.abre_ate:
            return "nem tentou"
        if funcao():
            self.falhas = 0
            return "ok"
        self.falhas += 1
        if self.falhas >= self.limite:
            self.abre_ate = agora + self.espera
            self.falhas = 0
            return "falhou, disjuntor abriu"
        return "falhou"

d = Disjuntor()
for t in range(16):
    fora_do_ar = 3 <= t <= 9
    print("%2d %s" % (t, d.chamar(t, lambda: not fora_do_ar)))
```

Por que o sorteio na espera? Se mil aplicativos caem juntos e todos tentam de novo em exatos 2 segundos, eles derrubam o serviço outra vez.

```completar texto Complete as defesas
Toda chamada para fora precisa de um {{tempo limite|timeout|limite de tempo}}.
Repetir sozinho só é seguro se a operação for {{idempotente}}.
Depois de muitas falhas seguidas, o {{disjuntor|circuit breaker}} para de tentar.
O erro interno vai para o {{registro|log}}, e não para a tela.
```

?? Um `try` envolve a função inteira, com um `catch` vazio "para não quebrar". O que há de errado?
== O erro some. A tela diz "Pronto", nada foi gravado, e ninguém fica sabendo.
== Só capture o que você sabe tratar. O resto sobe até um ponto único que registra e responde 500.

? O que devolver ao usuário quando ocorre um erro inesperado no banco?
+ Uma mensagem genérica, com um código para o suporte achar o caso
- O texto completo do erro do banco
- Código 200 com a lista vazia
- Nada, para não preocupar
= O detalhe vai para o registro interno. Para fora, ele ajudaria quem ataca.
? Por que uma chamada a outro serviço precisa de tempo limite?
+ Para que ele travado não prenda também o seu sistema
- Para a resposta chegar mais rápido
- Porque o HTTP exige
- Para economizar memória do navegador
= Sem limite, os pedidos se acumulam esperando, até nada mais ser atendido.
? Quando um serviço vizinho falha muito, o disjuntor (circuit breaker)
+ para de chamá-lo por um tempo
- desliga o servidor quando ele esquenta
- repete a chamada até dar certo
- divide os pedidos entre as cópias
= Dá tempo ao outro lado para se recuperar e evita esperas inúteis.

# Cache: lembrar para não refazer
A página inicial mostra o ranking. A consulta leva 400 ms, e mil pessoas abrem por minuto. O ranking muda a cada partida, de dez em dez minutos. Quantas vezes a conta precisa ser feita? Uma, e não mil.

## Onde guardar

Do mais perto para o mais longe do usuário:

- **navegador:** nem sai do aparelho;
- **CDN:** servidor na cidade;
- **memória do servidor:** rápida, mas cada cópia tem a sua;
- **Redis** ou similar: memória compartilhada entre as cópias;
- **banco:** a origem.

## O padrão mais comum

```python rodar
import random
random.seed(2)
guardado = {}
idas = [0]
def do_banco():
    idas[0] += 1
    return "ranking"
def buscar(agora, validade):
    if "r" in guardado and guardado["r"][1] > agora:
        return guardado["r"][0]
    valor = do_banco()
    guardado["r"] = (valor, agora + validade)
    return valor

for validade in [0, 10, 60, 600]:
    guardado.clear()
    idas[0] = 0
    for s in range(3600):
        for p in range(3):
            buscar(s, validade)
    print("validade %3d s: %5d idas ao banco em uma hora" % (validade, idas[0]))
```

Dez segundos de validade já derrubam 10.800 consultas para 360, quase **97%** a menos. Muitas vezes "quase agora" é bom o bastante.

## O difícil é invalidar

Há uma piada antiga: só existem duas coisas difíceis em computação, invalidar cache e dar nome às coisas. Quando o dado muda, o guardado fica velho. As saídas:

- **Validade curta:** aceita-se um atraso pequeno. Simples e robusto.
- **Apagar ao gravar:** quem muda o ranking apaga a chave. Exige lembrar de todos os lugares que mudam.
- **Chave com versão:** `ranking:v18`. Mudou, vira v19, e a antiga morre sozinha.

O mesmo truque aparece nos arquivos de site: `app-4f9c2.js` pode ficar guardado por um ano, porque, se mudar, muda de nome.

## O estouro da manada

A chave vence às 10h00m00s. Mil pedidos chegam nesse segundo, todos encontram vazio, e **todos** vão ao banco. É o efeito manada (*cache stampede*). Remédios: um só refaz enquanto os outros esperam ou recebem o valor velho; e sortear um pouco a validade, para que as chaves não vençam juntas.

## Cache no HTTP

```texto
Cache-Control: public, max-age=60        qualquer um guarda por 1 minuto
Cache-Control: private, max-age=60       só o navegador da pessoa
Cache-Control: no-store                  ninguém guarda (dados sensíveis)
ETag: "a81c"                             impressão digital do conteúdo
If-None-Match: "a81c"  ->  304           "não mudou, use o seu"
```

O erro perigoso é marcar como `public` uma resposta pessoal. A CDN guarda a página da Ana e entrega para a Bia. Isso já causou vazamentos reais em grandes lojas.

```classificar Pode ficar em cache compartilhado?
Pode: a logo do site; a lista pública de oficinas; o resultado final do torneio de 2024
Não pode: meus dados de cadastro; o saldo da conta; a página com o nome de quem entrou
```

## Vale a pena?

$ tempo médio = acerto × tempo do cache + (1 − acerto) × tempo da origem

```python rodar
for acerto in [0, 0.5, 0.8, 0.95, 0.99]:
    print("acerto %3.0f%%: %.1f ms em média" % (acerto * 100, acerto * 2 + (1 - acerto) * 400))
```

Antes de pôr cache, veja se a consulta não precisa só de um índice. Cache em cima de consulta ruim esconde o problema até a chave vencer.

?? Depois de mudar o nome no perfil, alguns usuários veem o nome novo e, ao recarregar, o velho. Depois o novo outra vez. O que explica?
== Há várias cópias do servidor, cada uma com cache na **própria memória**. A resposta depende de qual atendeu.
== Solução: cache compartilhado, com a chave apagada na gravação, ou não guardar esse dado.

? Uma resposta com dados pessoais deve levar qual cabeçalho?
+ Cache-Control: no-store
- Cache-Control: public, max-age=3600
- ETag sem validade
- Nenhum, o padrão sempre protege
= Assim nem o navegador nem a CDN guardam cópia.
? O que é o efeito manada no cache?
+ Muitos pedidos indo à origem juntos quando a chave vence
- Muitas chaves com o mesmo nome
- O cache ficar cheio de dados antigos
- Vários usuários com a mesma senha
= Deixe só um refazer o valor, e sorteie um pouco as validades.
? O arquivo app-4f9c2.js pode ficar um ano em cache porque
+ se o conteúdo mudar, o nome muda também
- JavaScript nunca muda
- o navegador ignora a validade
- a CDN confere o conteúdo a cada pedido novo
= O nome traz a impressão digital do conteúdo.

# Filas e tarefas em segundo plano
O aluno envia um vídeo de 200 MB, e o sistema precisa convertê-lo. Leva quatro minutos. A tela vai ficar girando quatro minutos? Não: responda "recebido" e trabalhe **depois**.

## Produtor, fila e consumidor

```passos O caminho de uma tarefa
[site] -> "converter video 88" -> [ fila ]      resposta: 202 Accepted
> O produtor guarda o recado e libera o usuário na hora.
---
[ fila: 88, 91, 92 ] -> [trabalhador A]: 88
> Um consumidor pega o próximo. Os outros esperam sem reclamar.
---
[trabalhador A] caiu no meio do 88
> Ele não confirmou. Depois de um tempo, o 88 volta para a fila.
---
[trabalhador B]: 88, pronto, confirma
> Só com a confirmação a mensagem é apagada.
```

A fila faz três favores: **desacopla** (o site não sabe quem converte), **amortece** o pico (a fila cresce, ninguém cai) e permite **escalar** só os trabalhadores.

RabbitMQ, SQS e Redis são filas comuns. O **Kafka** é um registro de eventos: a mensagem não some ao ser lida, e vários sistemas leem a mesma história, cada um no seu ritmo.

## A conta do pico

```python rodar
chegam = [5, 5, 40, 60, 40, 10, 5, 5, 5, 5, 5, 5]     # tarefas por minuto
def simular(trabalhadores, cada=10):
    fila, historia = 0, []
    for c in chegam:
        fila = max(0, fila + c - trabalhadores * cada)
        historia.append(fila)
    return historia
for t in [1, 2, 3, 6]:
    h = simular(t)
    print("%d trabalhadores: maior fila %3d, no fim %3d  %s" % (t, max(h), h[-1], h))
```

Se chega mais do que sai **em média**, a fila cresce para sempre. Meça o tamanho dela e, melhor ainda, a **idade** da mensagem mais velha.

## Pelo menos uma vez

A maioria das filas entrega **pelo menos uma vez**. Se o trabalhador termina e cai antes de confirmar, outro refaz. Portanto, toda tarefa precisa ser **idempotente**:

```python rodar
feitos = set()
saldo = [100]
def cobrar(mensagem):
    if mensagem["id"] in feitos:
        return "repetida, ignorada"
    feitos.add(mensagem["id"])
    saldo[0] -= mensagem["valor"]
    return "cobrada"
for m in [{"id": "a1", "valor": 30}, {"id": "a1", "valor": 30}, {"id": "a2", "valor": 10}]:
    print(m["id"], cobrar(m), "saldo", saldo[0])
```

## Mensagem envenenada

Uma mensagem com defeito faz o trabalhador cair. Ela volta, derruba o próximo, volta... Depois de algumas tentativas, mande-a para uma **fila de mortas** (*dead letter queue*), com alarme, para alguém olhar.

## Gravar e avisar sem perder nenhum

Você grava o pedido no banco e depois publica na fila. Se cair **entre** os dois, há pedido sem aviso. A solução conhecida é a **caixa de saída** (*outbox*): na mesma transação, grave o pedido e uma linha em uma tabela `saida`. Um processo à parte lê a tabela e publica. Ou os dois existem, ou nenhum.

## Tarefas com hora marcada

Limpar arquivos velhos às 3h, mandar o resumo de segunda. Cuidado quando há várias cópias do servidor: as três vão rodar a tarefa. Use uma trava no banco, ou um agendador de fora. E pense no fuso horário: o servidor costuma estar em UTC.

```classificar Responder na hora ou mandar para a fila?
Na hora: conferir a senha; descontar a vaga; mostrar o placar
Na fila: enviar 800 e-mails; converter um vídeo; gerar o relatório do semestre; avisar outro sistema que houve inscrição
```

## Como a tela fica sabendo

Três jeitos: a página pergunta de tempos em tempos (simples), o servidor mantém uma conexão e avisa (WebSocket ou *server-sent events*), ou o aviso chega por e-mail ou notificação.

?? A fila de e-mails tem 50 mil mensagens, e o cliente que acabou de pedir "esqueci a senha" vai esperar horas. O que mudar?
== Separar por **prioridade**: uma fila para o que alguém está esperando e outra para o envio em massa, com trabalhadores próprios.
== Só aumentar trabalhadores ajuda um pouco, e o próximo envio em massa repete o problema.

? Que código HTTP combina com "recebi, vou processar depois"?
+ 202
- 200
- 404
- 500
= 202 Accepted diz que o pedido foi aceito e ainda não terminou.
? Para que serve a fila de mensagens mortas?
+ Guardar as que falharam várias vezes, para alguém investigar
- Apagar as mensagens antigas
- Acelerar as mensagens urgentes
- Guardar as que já deram certo
= Sem ela, a mensagem com defeito volta sem parar e derruba os trabalhadores.
? O padrão da caixa de saída (outbox) evita qual problema?
+ Gravar no banco e cair antes de publicar o aviso
- A fila ficar grande demais
- Duas pessoas com a mesma senha
- O relógio do servidor atrasar
= O registro e o aviso entram na mesma transação do banco.

# Tempo real: WebSocket e companhia
No placar do torneio, o ponto precisa aparecer na tela de todos no instante em que o juiz aperta o botão. No HTTP comum, só o navegador pode começar a conversa. E agora?

## Quatro caminhos

| Jeito | Como funciona | Bom para |
|---|---|---|
| Perguntar sempre (*polling*) | a cada 5 s, "mudou?" | mudanças lentas, pouca gente |
| Espera longa (*long polling*) | o servidor segura a resposta até haver novidade | compatibilidade antiga |
| Eventos do servidor (SSE) | uma conexão, só do servidor para a tela | placar, notificações |
| WebSocket | conexão aberta nos dois sentidos | jogo, conversa, edição conjunta |

## A conta de perguntar sempre

```python rodar
pessoas = 2000
for intervalo in [1, 5, 30]:
    print("a cada %2d s: %5.0f pedidos por segundo, atraso médio de %.1f s" % (intervalo, pessoas / intervalo, intervalo / 2))
mudancas_por_minuto = 3
print("com conexão aberta: %d avisos por minuto, atraso quase zero" % (pessoas * mudancas_por_minuto))
```

Quase todas as perguntas recebem "nada mudou". Mesmo assim, para um painel com vinte pessoas, perguntar a cada 10 segundos é a solução mais simples e a mais difícil de quebrar.

## Como nasce um WebSocket

Começa como HTTP e pede para mudar de protocolo:

```texto
GET /placar HTTP/1.1
Upgrade: websocket
Connection: Upgrade

HTTP/1.1 101 Switching Protocols
```

Depois disso, os dois lados mandam mensagens quando quiserem, com poucos bytes de sobra.

```javascript
const canal = new WebSocket('wss://exemplo.br/placar');
canal.onmessage = (m) => mostrar(JSON.parse(m.data));
canal.onclose = () => setTimeout(conectar, esperaCrescente());
```

## O que muda no servidor

- **Conexão é estado.** Cada pessoa ocupa memória enquanto estiver com a página aberta.
- **Várias cópias não se conhecem.** Ana está ligada à cópia 1 e Bia à cópia 2. O ponto chega à cópia 1; quem avisa a Bia? Um canal comum entre elas, de **publicar e assinar** (*pub/sub*).
- **Quem caiu perde mensagens.** Numere os eventos. Ao voltar, a tela diz "parei no 41", e o servidor manda do 42 em diante.
- **Publicar uma versão nova derruba todos.** Todos voltam no mesmo segundo. Espalhe a volta com um sorteio.

```python rodar
class Placar:
    def __init__(self):
        self.eventos = []
    def ponto(self, equipe):
        self.eventos.append((len(self.eventos) + 1, equipe))
    def desde(self, n):
        return self.eventos[n:]

p = Placar()
for e in ["Faísca", "Trovão", "Faísca"]:
    p.ponto(e)
ultimo_visto = 3                 # Bia viu até aqui, e o wi-fi caiu
p.ponto("Trovão")
p.ponto("Trovão")
print("Bia voltou e recebe:", p.desde(ultimo_visto))
```

## Estado ou evento?

Mandar **o estado inteiro** ("5 a 3") é robusto: se uma mensagem se perder, a próxima corrige. Mandar **a mudança** ("ponto da Faísca") é menor, mas exige não perder nenhuma. Para um placar, mande o estado. Para um texto editado por dez pessoas, só a mudança serve.

## Segurança

Confira a identidade **ao abrir** a conexão, confira a origem do pedido e limite tamanho e quantidade de mensagens. E a autorização continua valendo em cada mensagem: estar na sala não dá direito de lançar ponto.

```ligar Qual jeito combina?
Conversa entre alunos = WebSocket
Placar que só o servidor atualiza = eventos do servidor (SSE)
Situação de um relatório que demora minutos = perguntar de tempos em tempos
Avisar outro sistema que o pagamento caiu = webhook, um POST do sistema deles para o seu
```

O **webhook** é tempo real entre servidores: você cadastra um endereço, e o outro sistema chama quando algo acontece. Como qualquer um pode chamar esse endereço, confira a **assinatura** que vem junto.

?? O placar funciona com 50 pessoas. Com 5.000, a cópia do servidor fica sem memória. Ninguém está lançando pontos. Por quê?
== Cada conexão aberta ocupa memória, mesmo parada.
== Caminhos: mais cópias com pub/sub entre elas, um serviço pronto de tempo real, ou SSE e perguntas com CDN na frente.

? Para um placar que só o servidor atualiza, qual opção é suficiente e mais simples que o WebSocket?
+ Eventos enviados pelo servidor (SSE)
- Recarregar a página à mão
- Um banco de dados por usuário
- Mandar e-mail a cada ponto
= A comunicação é só do servidor para a tela, então não é preciso a via dupla.
? Dois usuários estão ligados a cópias diferentes do servidor. Como os dois recebem o mesmo aviso?
+ As cópias trocam avisos por um canal de publicar e assinar
- Os navegadores conversam entre si
- O balanceador copia a mensagem
- Só um deles recebe, não há como resolver
= Cada cópia repassa o aviso para as conexões que ela tem.
? Como tratar as mensagens perdidas quando a conexão cai?
+ Numerar os eventos e pedir os que faltam ao voltar
- Aumentar o volume do aviso
- Proibir redes sem fio
- Mandar cada mensagem duas vezes
= O cliente informa o último número que viu e recebe só a diferença.

# Testar e proteger uma API
Funcionou quando você testou na mão. Vai funcionar na semana que vem, depois de dez mudanças de três pessoas? E quando alguém tentar de propósito quebrar?

## Três tamanhos de teste

- **De unidade:** só o serviço, com repositório de mentira. Milissegundos. Muitos.
- **De integração:** a rota inteira, com banco **de verdade**, criado para o teste. Alguns segundos. Vários.
- **De ponta a ponta:** navegador, servidor e banco. Lentos. Poucos, nos caminhos que pagam as contas.

Para uma API, os de integração rendem muito: pegam SQL errado, permissão esquecida e formato de resposta de uma vez.

```python rodar
# Uma API mínima e seus testes
class Api:
    def __init__(self):
        self.notas = {}
    def lancar(self, papel, aluno, nota):
        if papel != "juiz":
            return 403
        if not 0 <= nota <= 10:
            return 400
        self.notas[aluno] = nota
        return 201

casos = [
    ("juiz lança nota válida", ("juiz", "ana", 8), 201),
    ("aluno não lança", ("aluno", "ana", 10), 403),
    ("nota acima do limite", ("juiz", "ana", 11), 400),
    ("nota no limite", ("juiz", "ana", 10), 201),
    ("nota negativa", ("juiz", "ana", -1), 400),
]
api = Api()
for nome, args, esperado in casos:
    veio = api.lancar(*args)
    print("%-6s %s" % ("ok" if veio == esperado else "FALHOU", nome))
```

Dois dos cinco casos testam o que **não** pode acontecer. É o que mais falta nos projetos.

## A lista da OWASP para APIs

As falhas mais comuns, em linguagem simples:

1. Ver ou mudar **objeto de outra pessoa** trocando o número.
2. Autenticação fraca: tentativas sem limite, token que não vence.
3. Mostrar ou aceitar **campos demais**.
4. Consumo sem limite: listas sem fim, arquivos enormes.
5. Função de administrador acessível a qualquer um.
6. Buscar um endereço que o usuário mandou, e ele aponta para dentro da sua rede (**SSRF**).

```classificar Qual defesa resolve?
Limitar: mil tentativas de senha por minuto; arquivo de 4 GB no envio de foto; pedir 1 milhão de itens por página
Conferir permissão: trocar /notas/1 por /notas/2; aluno chamando /admin/usuarios
Filtrar campos: a resposta traz o hash da senha; o cadastro aceita "papel": "juiz"
```

## Limite de pedidos

O **balde de fichas** é o algoritmo clássico: o balde enche a um ritmo constante, e cada pedido gasta uma ficha. Permite uma rajada curta e segura o abuso.

```python rodar
class Balde:
    def __init__(self, capacidade, por_segundo):
        self.cap, self.taxa = capacidade, por_segundo
        self.fichas, self.antes = capacidade, 0
    def pedir(self, agora):
        self.fichas = min(self.cap, self.fichas + (agora - self.antes) * self.taxa)
        self.antes = agora
        if self.fichas >= 1:
            self.fichas -= 1
            return True
        return False

b = Balde(5, 1)
print("rajada de 8 no segundo 0:", ["ok" if b.pedir(0) else 429 for _ in range(8)])
print("mais 4 no segundo 3:     ", ["ok" if b.pedir(3) else 429 for _ in range(4)])
```

Limite por **conta** e por **endereço**. Só por endereço, você bloqueia uma escola inteira que sai pela mesma internet.

## CORS não é proteção do servidor

O **CORS** diz ao **navegador** quais sites podem ler as respostas da sua API. Ele protege o usuário de um site malicioso. Quem usa `curl` ignora o CORS por completo. A autorização continua sendo sua.

## Antes de ir ao ar

Nenhuma lista garante que não há falhas, mas esta pega as mais comuns. Faça na ordem, e repita a última linha a cada versão grande: quem conhece o sistema por dentro encontra em uma tarde o que um estranho levaria semanas para achar.

```ordenar texto Um roteiro de lançamento
Escrever os testes dos casos proibidos
Ligar o limite de pedidos e de tamanho
Conferir se nenhum segredo está no repositório
Publicar no ambiente de testes e rodar os testes de integração
Publicar no ar com os alarmes de erro ligados
Tentar invadir a própria API com uma conta comum
```

?? Todos os testes passam e a cobertura é de 100%. A API está segura?
== Cobertura diz que cada linha **rodou**, e não que o resultado foi conferido nem que os casos ruins foram tentados.
== Se ninguém escreveu "Ana tenta ver a nota da Bia", a falha está lá, com 100% de cobertura.

? Qual teste pega um SQL escrito errado?
+ O de integração, com um banco de verdade
- O de unidade, com repositório de mentira
- A conferência de tipos do JSON
- O teste de cores da tela
= O repositório de mentira nunca executa o SQL.
? O CORS protege a sua API de alguém que usa o curl?
+ Não, ele só orienta os navegadores
- Sim, bloqueia qualquer programa externo
- Sim, desde que haja HTTPS
- Só se o curl for antigo
= Quem não é navegador ignora o CORS. A proteção é a autorização.
? No balde de fichas com capacidade 5 e 1 ficha por segundo, uma rajada de 8 pedidos tem
+ 5 aceitos e 3 recusados
- 8 aceitos
- só 1 aceito e 7 recusados
- todos recusados
= O balde cheio permite a rajada de 5. O resto espera novas fichas.

# Projeto: a API de um torneio
Vamos desenhar, do pedido ao código, a API que um torneio de robótica usaria. É o tipo de projeto que cabe em um semestre e vale no portfólio.

## O pedido

"Equipes se inscrevem até sexta. O organizador sorteia as partidas. O juiz lança o resultado. O público vê a classificação ao vivo."

Antes de qualquer código, tire os **substantivos** (equipe, partida, resultado, classificação) e as **pessoas** (capitão, organizador, juiz, público).

## As rotas e quem pode

| Rota | Quem | Cuidado |
|---|---|---|
| POST /equipes | capitão | prazo, no máximo 4 pessoas |
| GET /equipes | todos | sem e-mail nem telefone |
| POST /partidas/sorteio | organizador | só uma vez |
| PATCH /partidas/9 | juiz daquela partida | só enquanto estiver aberta |
| GET /classificacao | todos | cache de 5 s |

A tabela já é meia especificação. Mostre-a ao cliente **antes** de programar.

## O modelo

```sql rodar
CREATE TABLE equipe (id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE);
CREATE TABLE partida (
  id INTEGER PRIMARY KEY,
  a INTEGER NOT NULL REFERENCES equipe, b INTEGER NOT NULL REFERENCES equipe,
  pontos_a INTEGER CHECK (pontos_a >= 0), pontos_b INTEGER CHECK (pontos_b >= 0),
  CHECK (a <> b), UNIQUE (a, b)
);
INSERT INTO equipe VALUES (1, 'Faísca'), (2, 'Trovão'), (3, 'Volt');
INSERT INTO partida VALUES (1, 1, 2, 3, 1), (2, 2, 3, 2, 2), (3, 1, 3, 0, 1), (4, 3, 1, NULL, NULL);
WITH lados AS (
  SELECT a AS equipe, pontos_a AS fez, pontos_b AS levou FROM partida WHERE pontos_a IS NOT NULL
  UNION ALL
  SELECT b, pontos_b, pontos_a FROM partida WHERE pontos_a IS NOT NULL
)
SELECT e.nome,
       SUM(CASE WHEN fez > levou THEN 3 WHEN fez = levou THEN 1 ELSE 0 END) AS pontos,
       SUM(fez) - SUM(levou) AS saldo
FROM lados JOIN equipe e ON e.id = lados.equipe
GROUP BY e.id ORDER BY pontos DESC, saldo DESC;
```

Decisão importante: a classificação **não** é uma tabela. Ela é calculada das partidas. Se fosse guardada, uma correção de resultado precisaria lembrar de corrigir os dois lugares.

## O ponto delicado

Dois juízes abrem a mesma partida e lançam resultados diferentes. O último vence, em silêncio? A saída é a **trava otimista**: cada linha tem um número de versão, e a gravação só vale se ele não mudou.

```python rodar
partida = {"placar": None, "versao": 1}
def lancar(placar, versao_lida):
    if partida["versao"] != versao_lida:
        return 409, "Outra pessoa mudou. Recarregue."
    partida["placar"], partida["versao"] = placar, partida["versao"] + 1
    return 200, partida["placar"]
v_joao = v_maria = partida["versao"]     # os dois abriram a tela
print("João: ", *lancar("3 a 1", v_joao))
print("Maria:", *lancar("2 a 1", v_maria))
```

Em SQL: `UPDATE partida SET ..., versao = versao + 1 WHERE id = 9 AND versao = 1`. Se mudou zero linhas, responda 409.

## Classificação ao vivo

Público de 500 pessoas, mudança a cada dois minutos. Comece com o GET e cache de 5 segundos na CDN: 500 pessoas viram um pedido a cada 5 segundos. Só parta para SSE se 5 segundos forem demais.

```ordenar texto Uma ordem de construção que sempre deixa algo funcionando
Criar as tabelas e a consulta da classificação
Publicar GET /equipes e GET /classificacao com dados de exemplo
Acrescentar entrada na conta e papéis
Fazer a inscrição de equipes, com prazo e limite
Fazer o lançamento de resultado, com trava otimista
Pôr cache, limite de pedidos e alarmes
Ensaiar o dia do torneio com gente de verdade
```

Na segunda linha, já há o que mostrar. Melhor que três semanas de "está quase".

## Para o portfólio

Um `README` com o problema, um desenho, como rodar em um comando, a lista de rotas e **duas decisões difíceis** com o porquê. Quem contrata lê as decisões, porque o resto todo mundo tem.

?? O organizador pede: "quero apagar uma equipe que desistiu". Ela já tem três partidas jogadas. O que fazer?
== Apagar quebra as partidas e muda a classificação das adversárias.
== Marque como **desistente**, com data, e trate na regra. Em sistemas com história, quase nada se apaga: muda-se a situação. E pergunte ao organizador o que o regulamento diz sobre as partidas já feitas.

? Por que calcular a classificação em vez de guardá-la em uma tabela?
+ Porque ela nunca fica diferente das partidas
- Porque tabelas não guardam números
- Porque calcular é sempre mais rápido
- Porque o SQL não ordena tabelas
= Dado derivado e guardado precisa ser corrigido em dois lugares.
? Como a trava otimista evita que um juiz apague o resultado do outro?
+ A gravação só vale se a versão lida ainda for a atual
- Ela bloqueia a tela do segundo juiz
- Ela soma os dois resultados
- Ela aceita só o primeiro login do dia
= Se a versão mudou, o servidor responde 409, e a pessoa recarrega.
? Uma equipe com partidas jogadas desistiu. A melhor saída costuma ser
+ marcar a situação como desistente e manter o histórico
- apagar a equipe e as partidas
- trocar o nome dela por outra equipe
- apagar o banco e recomeçar
= Apagar mudaria a história e a pontuação das adversárias.
