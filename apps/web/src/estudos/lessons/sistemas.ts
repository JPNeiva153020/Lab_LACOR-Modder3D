import type { LessonBook } from './types.js';

export const SISTEMAS_AULAS: LessonBook = {
  redes: {
    market: 'Todo sistema web depende de rede. Saber ler um código 404 ou 502, usar ping e entender DNS resolve boa parte dos chamados de um time de tecnologia.',
    lessons: [
      ['Camadas', `
A rede é dividida em camadas, e cada uma cuida de um problema. O modelo OSI tem sete. A internet usa uma versão com menos, o TCP/IP.

@camadas

Cada camada põe a própria etiqueta em volta da mensagem, como um envelope dentro do outro. No destino, os envelopes são abertos na ordem contrária. Por isso você troca o Wi-Fi pelo cabo e o navegador nem percebe.
`],
      ['Endereços IP', `
Um endereço IPv4 tem 32 bits, escritos em quatro números de 0 a 255. A máscara, como /24, diz quantos bits são da rede. O resto é da máquina.

Em uma rede /24 sobram 8 bits: 256 endereços. Tirando o da rede e o de broadcast, ficam 254 para as máquinas.

\`\`\`python rodar
ip = [192, 168, 10, 77]
mascara = 26
numero = 0
for parte in ip:
    numero = numero * 256 + parte
bloco = 2 ** (32 - mascara)
rede = numero // bloco * bloco
print("rede termina em", rede % 256)
print("broadcast termina em", rede % 256 + bloco - 1)
print("maquinas:", bloco - 2)
\`\`\`

O DNS traduz nomes em endereços, e o DHCP entrega um endereço para quem se conecta.
`],
      ['TCP, UDP e HTTP', `
O TCP combina a conversa antes, numera os pedaços e reenvia o que se perdeu. É usado em páginas, e-mail e arquivos. O UDP só envia: é mais rápido e aceita perdas, bom para jogo e chamada de vídeo.

O HTTP é a língua da web. O navegador pede com um verbo, e o servidor responde com um código.

- GET lê, POST cria, PUT troca, DELETE apaga.
- 200: deu certo. 301: mudou de endereço.
- 404: não existe. 403: sem permissão.
- 500: o servidor falhou.

O HTTPS é o HTTP dentro de um túnel cifrado pelo TLS. Quem está no meio do caminho vê com qual site você fala, mas não o conteúdo.
`],
    ],
  },
  distribuidos: {
    market: 'Vagas de nuvem e DevOps pedem Docker, filas e monitoramento. Os provedores têm planos grátis para aprender: comece publicando um projeto pequeno.',
    lessons: [
      ['Por que dividir', `
Um servidor só tem limite e pode cair. Um sistema distribuído usa várias máquinas que parecem uma.

- Escala vertical: trocar por uma máquina maior. Simples, mas tem teto.
- Escala horizontal: pôr mais máquinas iguais, com um balanceador na frente.

O preço é a rede: ela atrasa, falha e se divide. Um pedido sem resposta pode ter se perdido na ida ou na volta, e não dá para saber. Por isso, operações devem ser idempotentes: repetir não muda o resultado.

\`\`\`python rodar
feitos = set()
saldo = 100

def pagar(pedido, valor):
    global saldo
    if pedido in feitos:
        return "ja foi pago"
    feitos.add(pedido)
    saldo -= valor
    return "pago"

print(pagar("p1", 30), saldo)
print(pagar("p1", 30), saldo)
\`\`\`
`],
      ['Réplicas e consenso', `
Copiar os dados em várias máquinas protege contra falhas. Mas as cópias precisam concordar. Protocolos como Raft e Paxos decidem por maioria.

@replicas

O teorema CAP resume o dilema: quando a rede se divide, o sistema escolhe entre responder sempre (disponibilidade) ou só responder com o dado certo (consistência). Um banco prefere a consistência. Uma rede social aceita mostrar uma curtida atrasada.
`],
      ['Filas, contêineres e nuvem', `
Uma fila de mensagens separa quem pede de quem faz. O site recebe o vídeo e responde na hora, e outro serviço processa depois. Se ele cair, a fila guarda o trabalho.

Um contêiner leva o programa com tudo de que ele precisa e roda igual em qualquer lugar. É mais leve que uma máquina virtual porque divide o núcleo do sistema.

- IaaS: aluga a máquina, e você cuida do resto.
- PaaS: entrega o código, e o serviço roda.
- SaaS: usa o programa pronto, como o e-mail.

Disponibilidade se soma com cópias: dois servidores independentes com 99% no ar ficam os dois fora só 0,01% do tempo.
`],
    ],
  },
  seguranca: {
    market: 'Segurança tem muita vaga e pouca gente. Treine só em ambientes feitos para isso, como desafios CTF: testar sistema dos outros sem autorização é crime.',
    lessons: [
      ['Os três pilares e a cifra', `
- Confidencialidade: só vê quem pode.
- Integridade: ninguém altera sem ser notado.
- Disponibilidade: funciona quando é preciso.

Cifrar protege a confidencialidade. A cifra de César é a mais antiga e mostra a ideia de chave.

@cifra

Na cifra simétrica, a mesma chave fecha e abre (AES). Na assimétrica, há um par: o que a chave pública fecha, só a privada abre (RSA). O HTTPS usa a assimétrica para combinar uma chave e a simétrica para o resto, que é mais rápida.
`],
      ['Hash e senhas', `
Um hash transforma qualquer texto em um código de tamanho fixo, sem volta. Mudar uma letra muda o código inteiro. Um site sério não guarda a sua senha: guarda o hash.

Só que senhas comuns têm hashes conhecidos. Por isso se junta um sal, um texto sorteado para cada pessoa, e se usa um hash lento de propósito, como Argon2 ou bcrypt.

\`\`\`python rodar
# quanto demora testar todas as senhas?
por_segundo = 10 ** 10
for nome, opcoes, tamanho in [
    ("8 digitos", 10, 8),
    ("8 letras", 26, 8),
    ("12 letras e numeros", 62, 12),
]:
    s = opcoes ** tamanho / por_segundo
    print("%s: %.2f segundos, ou %.0f anos" % (nome, s, s / 31536000))
\`\`\`

O tamanho ajuda mais que símbolos estranhos. E a verificação em duas etapas protege mesmo se a senha vazar.
`],
      ['Ataques comuns e defesas', `
- Phishing: mensagem falsa que pede senha ou clique. Confira o endereço e desconfie da pressa.
- Injeção de SQL: o texto digitado vira comando. Defesa: consulta com parâmetros.
- XSS: um script entra na página de outra pessoa. Defesa: escapar o que o usuário escreve.
- Ransomware: sequestra os arquivos. Defesa: cópia de segurança fora da máquina.

\`\`\`python
# errado: o texto do usuário entra no comando
db.execute("SELECT * FROM aluno WHERE nome = '" + nome + "'")

# certo: o banco recebe o texto separado
db.execute("SELECT * FROM aluno WHERE nome = ?", [nome])
\`\`\`

Regra geral: dê a cada pessoa e programa só a permissão de que precisa. É o menor privilégio.
`],
    ],
  },
  banco: {
    market: 'SQL aparece em vaga de back-end, dados, suporte e até marketing. É a habilidade com melhor relação entre tempo de estudo e retorno.',
    lessons: [
      ['Tabelas e consultas', `
Um banco relacional guarda dados em tabelas. Cada linha é um registro. A chave primária identifica a linha, e a chave estrangeira aponta para outra tabela.

@tabelas

- WHERE filtra as linhas.
- JOIN junta tabelas pela chave.
- GROUP BY agrupa para contar ou somar.
- ORDER BY ordena o resultado.

Troque a consulta por: SELECT tipo, COUNT(*) FROM robo GROUP BY tipo;
`],
      ['Normalização', `
Guardar a cidade da equipe em cada aluno repete dados. Se a equipe muda de cidade e alguém esquece uma linha, o banco passa a ter duas verdades. Normalizar é separar em tabelas para cada fato morar em um lugar só.

- 1ª forma: um valor por campo, sem listas dentro da célula.
- 2ª forma: tudo depende da chave inteira.
- 3ª forma: nada depende de um campo que não é chave.

\`\`\`sql
-- repete a cidade em cada aluno
CREATE TABLE aluno (id INTEGER, nome TEXT, equipe TEXT, cidade TEXT);

-- cada fato em um lugar
CREATE TABLE equipe (id INTEGER PRIMARY KEY, nome TEXT, cidade TEXT);
CREATE TABLE aluno (id INTEGER PRIMARY KEY, nome TEXT,
  equipe_id INTEGER REFERENCES equipe(id));
\`\`\`

Às vezes se repete de propósito para ler mais rápido. Faça isso só depois de medir.
`],
      ['Transações e índices', `
Uma transação junta operações que valem todas ou nenhuma. Transferir dinheiro tira de uma conta e põe na outra: parar no meio seria um desastre. As garantias são chamadas de ACID.

- Atomicidade: tudo ou nada.
- Consistência: as regras do banco sempre valem.
- Isolamento: uma não atrapalha a outra.
- Durabilidade: gravou, não some.

Um índice é como o índice de um livro: acha a linha sem ler a tabela inteira. Mas cada gravação precisa atualizá-lo, então crie só para as buscas frequentes.

\`\`\`sql
BEGIN;
UPDATE conta SET saldo = saldo - 50 WHERE id = 1;
UPDATE conta SET saldo = saldo + 50 WHERE id = 2;
COMMIT;

CREATE INDEX aluno_por_equipe ON aluno (equipe_id);
\`\`\`
`],
    ],
  },
  engsoft: {
    market: 'Git, testes e revisão de código fazem parte do dia a dia de quase todo time. Um projeto seu no GitHub com README claro mostra isso melhor que um certificado.',
    lessons: [
      ['Requisitos e métodos ágeis', `
Requisito funcional diz o que o sistema faz: "o aluno entrega o projeto". O não funcional diz como: "a tela abre em 2 segundos".

O modelo cascata define tudo antes de começar. Os métodos ágeis entregam um pedaço a cada uma ou duas semanas e ajustam o rumo com quem usa.

@quadro

No Scrum há três papéis: Product Owner decide o que vale mais, Scrum Master tira obstáculos e os desenvolvedores constroem. O Kanban limita o trabalho em andamento: começar menos faz terminar mais.
`],
      ['Testes', `
Teste automático é um programa que confere outro. Cada mudança roda tudo de novo, e o defeito aparece antes de chegar em quem usa.

- Unidade: uma função sozinha. Rápido e em grande número.
- Integração: partes juntas, como código e banco.
- Ponta a ponta: o sistema todo, como uma pessoa usaria. Lento, em pequeno número.

\`\`\`python rodar
def desconto(preco, idade):
    if idade >= 60:
        return preco * 0.5
    return preco

def testar():
    assert desconto(100, 30) == 100
    assert desconto(100, 60) == 50, "60 anos ja tem desconto"
    assert desconto(100, 59) == 100
    print("todos passaram")

testar()
\`\`\`

Teste os limites: 59 e 60 revelam mais que 20 e 80. Troque >= por > e veja o teste acusar.
`],
      ['Git e qualidade', `
O Git guarda o histórico do código. Um commit é uma foto com uma mensagem. Um branch é uma linha separada para trabalhar sem atrapalhar os outros. O pull request pede que alguém revise antes de juntar.

Código bom é fácil de mudar. Procure alta coesão (cada parte faz uma coisa) e baixo acoplamento (uma parte sabe pouco da outra).

- Nomes que explicam: dias_atrasados é melhor que d2.
- Funções curtas, que cabem na tela.
- Nada repetido em três lugares.

Dívida técnica é o atalho de hoje que cobra juros amanhã. Às vezes vale a pena, desde que seja anotada e paga.
`],
    ],
  },
  web: {
    market: 'É a porta de entrada mais comum. Aprenda HTML, CSS e JavaScript antes de um framework: React fica fácil quando a base está firme.',
    lessons: [
      ['HTML e CSS', `
O HTML dá a estrutura: título, parágrafo, botão. O CSS dá a aparência: cor, tamanho, posição.

@pagina

Use a tag que tem o significado certo. Um button já funciona com teclado e leitor de tela, e uma div com clique não.

O CSS trata cada elemento como uma caixa: conteúdo, padding por dentro, borda e margin por fora. Com flex e grid você organiza as caixas em linhas e colunas que se ajustam ao celular.
`],
      ['JavaScript na página', `
O JavaScript dá comportamento. Ele roda no navegador, em uma única linha de execução, e não pode ficar parado esperando. Pedidos à internet são assíncronos: o programa segue, e a resposta chega depois.

\`\`\`javascript rodar
const produtos = [
  { nome: "Servo", preco: 25 },
  { nome: "Sensor", preco: 18 },
  { nome: "Motor", preco: 40 },
];
const baratos = produtos.filter((p) => p.preco < 30);
for (const p of baratos) console.log(p.nome + ": R$ " + p.preco);
console.log("Total: R$ " + baratos.reduce((s, p) => s + p.preco, 0));
\`\`\`

Um pedido com await espera a resposta sem travar a tela:

\`\`\`javascript
const resposta = await fetch("/api/projetos");
if (!resposta.ok) throw new Error("Falhou: " + resposta.status);
const projetos = await resposta.json();
\`\`\`
`],
      ['Cliente, servidor e API', `
O front-end roda no navegador. O back-end roda no servidor, onde ficam as regras e os dados. Eles conversam por uma API, em geral com HTTP e JSON.

Nunca confie só na validação do navegador: qualquer pessoa consegue alterá-la. O servidor confere tudo de novo.

Em uma API REST, o endereço é o recurso e o verbo é a ação:

- GET /projetos lista
- POST /projetos cria
- GET /projetos/7 mostra um
- DELETE /projetos/7 apaga

O HTTP não lembra quem você é entre um pedido e outro. Depois do login, o navegador manda um cookie ou token em cada pedido para o servidor reconhecer a sessão.
`],
    ],
  },
  ihc: {
    market: 'UX é uma carreira inteira, mas todo desenvolvedor ganha com ela. Assistir a cinco pessoas usando a sua tela ensina mais que semanas de opinião.',
    lessons: [
      ['Princípios de uma boa tela', `
Jakob Nielsen listou dez heurísticas para avaliar interfaces. Algumas das que mais ajudam:

- Mostrar o que está acontecendo: "Salvando…", "Salvo".
- Usar as palavras da pessoa, e não as do sistema.
- Deixar desfazer. O medo de errar trava quem está aprendendo.
- Manter padrão: o mesmo botão, no mesmo lugar, com o mesmo nome.
- Explicar o erro e dizer o que fazer.

A lei de Fitts diz que alvos grandes e próximos são mais fáceis de acertar. A lei de Hick diz que mais opções deixam a escolha mais lenta. Por isso, botões de celular precisam de uns 44 pixels, e menus longos cansam.
`],
      ['Acessibilidade', `
Acessibilidade é a tela funcionar para quem não vê, não ouve, não usa mouse ou está com o sol batendo no celular. O padrão internacional é a WCAG.

@contraste

- Contraste de 4,5 para 1 em texto comum.
- Tudo funciona só com o teclado, e o foco aparece.
- Imagem importante tem texto alternativo.
- Cor nunca é o único aviso: some um ícone ou uma palavra.
`],
      ['Pesquisar com pessoas', `
Você não é o usuário. Antes de desenhar, converse com quem vai usar e observe como a pessoa faz hoje.

- Persona: um retrato de quem usa, baseado em pesquisa.
- Protótipo: um rascunho barato, até de papel, para errar cedo.
- Teste de usabilidade: dê uma tarefa, fique em silêncio e observe.

No teste, peça "encontre e abra o seu último projeto", e não "o botão está claro?". O que a pessoa faz vale mais que o que ela diz. Poucos participantes já mostram os problemas mais graves. Corrija e teste de novo.
`],
    ],
  },
  sociedade: {
    market: 'Empresas contratam para cuidar de privacidade, licenças e acessibilidade. E entender de lei evita que o seu próprio projeto nasça com problema.',
    lessons: [
      ['Dados pessoais e LGPD', `
A LGPD é a lei brasileira de proteção de dados. Dado pessoal é qualquer informação que identifica alguém. Alguns são sensíveis, como saúde, religião e biometria, e pedem cuidado maior.

@lgpd

A pessoa pode saber o que você guarda, corrigir, pedir para apagar e retirar o consentimento. Na prática, colete só o necessário, diga para quê e apague quando acabar. Dados de crianças exigem ainda mais cuidado.
`],
      ['Licenças de software', `
Código publicado não é código livre. Sem licença, todos os direitos são do autor, mesmo no GitHub.

- MIT, BSD e Apache: pode usar em produto fechado, mantendo o aviso de autoria.
- GPL: pode usar, mas quem distribui o programa precisa abrir o código também.
- AGPL: como a GPL, e vale até para quem só oferece o programa pela internet.
- Creative Commons: para textos, imagens e vídeos.

Antes de usar uma biblioteca, leia a licença. Código gerado por IA também precisa de revisão: você responde pelo que publica.
`],
      ['Ética e impacto', `
Tecnologia tem consequências. Um modelo treinado com contratações antigas aprende os preconceitos delas e os repete em escala. Um aplicativo feito para prender a atenção cobra um preço de quem usa.

Perguntas úteis antes de lançar:

- Quem pode ser prejudicado se isto errar?
- Quem ficou fora dos dados e dos testes?
- A pessoa consegue entender e contestar a decisão?
- Quanto lixo eletrônico e energia isto gera?

A Sociedade Brasileira de Computação tem um código de ética. O resumo cabe em uma linha: o interesse das pessoas vem antes do interesse do código.
`],
    ],
  },
};
