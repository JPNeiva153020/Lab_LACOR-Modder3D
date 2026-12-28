import type { Lang, SubjectId } from './types.js';

/** Questão de escrever. A pessoa compara a própria resposta com a modelo e marca o que acertou. */
export interface Essay {
  subject: SubjectId;
  title: string;
  ask: string;
  code?: [Lang, string];
  answer: string;
  /** O que o corretor procura; cada item vale um ponto. */
  points: string[];
}

export const ESSAYS: Essay[] = [
  {
    subject: 'algoritmos',
    title: 'A busca que às vezes não termina',
    ask: 'A função abaixo procura um valor em uma lista ordenada. Em alguns casos, ela nunca termina.\na) Explique a ideia da busca binária.\nb) Aponte o erro e dê um exemplo de lista e valor em que ele aparece.\nc) Escreva a correção.\nd) Quantas comparações, no máximo, a versão correta faz em 1.000.000 de itens?',
    code: ['python', 'def busca(v, x):\n    ini, fim = 0, len(v) - 1\n    while ini <= fim:\n        meio = (ini + fim) // 2\n        if v[meio] == x:\n            return meio\n        if v[meio] < x:\n            ini = meio\n        else:\n            fim = meio - 1\n    return -1'],
    answer: 'A busca compara o item do meio com o procurado e descarta a metade em que ele não pode estar. O erro está em ini = meio: quando sobram um ou dois itens, meio é igual a ini, e o intervalo para de encolher. Com v = [1, 3] e x = 3, meio vale 0 para sempre. A correção é ini = meio + 1, já que o item do meio foi conferido. Como cada passo corta a lista ao meio, bastam cerca de 20 passos, pois 2 elevado a 20 passa de 1.000.000.',
    points: ['Disse que cada passo descarta metade da lista, e que ela precisa estar ordenada', 'Apontou ini = meio como o erro, porque o intervalo deixa de encolher', 'Deu um exemplo que de fato trava, como [1, 3] procurando 3', 'Corrigiu para ini = meio + 1', 'Chegou a cerca de 20 comparações'],
  },
  {
    subject: 'estruturas',
    title: 'Desfazer e refazer',
    ask: 'Um editor de desenho precisa dos botões Desfazer e Refazer.\na) Que estrutura de dados você usaria, e por quê?\nb) Descreva o que acontece ao desenhar, desfazer e refazer.\nc) O que fazer com o Refazer quando a pessoa desenha algo novo depois de desfazer?\nd) Qual o custo de cada operação?',
    answer: 'Duas pilhas, porque a última ação feita é a primeira a ser desfeita. Desenhar empilha a ação na pilha de desfazer. Desfazer tira do topo dela, reverte a ação e a empilha na de refazer. Refazer faz o caminho contrário. Se a pessoa desenha algo novo depois de desfazer, a pilha de refazer é esvaziada, porque aquele futuro deixou de existir. Empilhar e desempilhar custam O(1). Para limitar a memória, pode-se descartar as ações mais antigas.',
    points: ['Escolheu pilha e justificou com a ordem: a última que entra é a primeira que sai', 'Usou duas pilhas, uma para cada botão', 'Descreveu a ação passando de uma pilha para a outra', 'Esvaziou a pilha de refazer ao surgir uma ação nova', 'Disse que as operações são O(1)'],
  },
  {
    subject: 'complexidade',
    title: 'De quadrático a linear',
    ask: 'O código abaixo descobre se há dois números na lista que somam um alvo.\na) Qual a complexidade de tempo no pior caso? Justifique.\nb) Proponha uma solução O(n) e explique como funciona.\nc) O que ela gasta a mais?\nd) Se a primeira versão leva 1 segundo com 10.000 itens, estime o tempo dela com 100.000.',
    code: ['python', 'def tem_par(v, alvo):\n    for i in range(len(v)):\n        for j in range(i + 1, len(v)):\n            if v[i] + v[j] == alvo:\n                return True\n    return False'],
    answer: 'No pior caso, não há par, e todos os n(n−1)/2 pares são testados: O(n²). Para fazer em O(n), percorra a lista uma vez guardando em um conjunto os números já vistos. Para cada x, pergunte se alvo − x está no conjunto. Cada pergunta custa O(1) em média. O preço é a memória O(n) do conjunto. Com dez vezes mais dados, o custo quadrático cresce cem vezes: cerca de 100 segundos.',
    points: ['Respondeu O(n²) e justificou contando os pares', 'Propôs conjunto ou dicionário com os números já vistos', 'Explicou a procura por alvo − x', 'Citou a memória extra O(n)', 'Estimou cerca de 100 segundos'],
  },
  {
    subject: 'grafos',
    title: 'Rotas de entrega',
    ask: 'Uma empresa quer calcular rotas entre bairros. As ruas têm tempos diferentes, e algumas são de mão única.\na) Modele o problema como grafo: o que são os vértices, as arestas e os pesos?\nb) Que algoritmo acha o caminho mais rápido? Explique a ideia.\nc) Por que a busca em largura não serve?\nd) O que muda se alguma aresta tiver peso negativo?',
    answer: 'Vértices são cruzamentos ou bairros. Arestas são ruas, dirigidas por causa das mãos únicas. O peso é o tempo. O algoritmo de Dijkstra escolhe sempre o vértice não visitado mais próximo da origem, dá a distância dele como definitiva e melhora as distâncias dos vizinhos, com uma fila de prioridade. A busca em largura minimiza o número de ruas, e não o tempo. Com pesos negativos, Dijkstra pode errar, porque um vértice já fechado poderia melhorar depois. Usa-se Bellman-Ford.',
    points: ['Definiu vértices, arestas e pesos', 'Usou grafo dirigido por causa das mãos únicas', 'Escolheu Dijkstra e explicou que se fecha sempre o vértice mais próximo', 'Explicou que a busca em largura conta arestas, e não tempo', 'Disse que pesos negativos pedem Bellman-Ford'],
  },
  {
    subject: 'paradigmas',
    title: 'O mesmo problema em dois estilos',
    ask: 'Você recebe uma lista de pedidos e quer o total dos que foram pagos.\na) Descreva como seria a solução no estilo imperativo.\nb) Descreva no estilo funcional, citando as operações usadas.\nc) O que é uma função pura? Dê uma vantagem dela.\nd) Cite uma situação em que o estilo imperativo é melhor.',
    answer: 'No imperativo, cria-se uma variável total com zero e um laço que, para cada pedido pago, soma o valor nela. No funcional, filtram-se os pagos (filter), extraem-se os valores (map) e somam-se (reduce), sem alterar variáveis. Uma função pura devolve sempre o mesmo resultado para a mesma entrada e não altera nada fora dela. Por isso é fácil de testar, de reaproveitar e de rodar em paralelo. O imperativo costuma ser melhor quando se controla o hardware ou quando a memória e o desempenho são apertados, como em um microcontrolador.',
    points: ['Descreveu o laço com um acumulador que muda', 'Descreveu filter, map e reduce, ou equivalentes', 'Definiu função pura: mesmo resultado e sem efeito colateral', 'Citou uma vantagem real, como testar ou paralelizar', 'Deu uma situação plausível para o imperativo'],
  },
  {
    subject: 'linguagens',
    title: 'Escolher a linguagem',
    ask: 'Uma equipe vai construir: (1) o programa de um freio eletrônico, (2) um estudo de dados de vendas e (3) a tela interativa de um site.\na) Indique uma linguagem para cada um e justifique.\nb) Explique a diferença entre tipagem estática e dinâmica.\nc) O que muda entre uma linguagem compilada e uma interpretada?\nd) Por que "qual é a melhor linguagem?" é uma pergunta incompleta?',
    answer: 'Freio: C ou Rust, por darem controle da memória e tempo previsível, sem coletor de lixo. Dados: Python (ou R), pelas bibliotecas e pela rapidez de experimentar. Tela: JavaScript ou TypeScript, que o navegador executa. Na tipagem estática, os tipos são conferidos antes de rodar. Na dinâmica, durante a execução. A compilada é traduzida antes, em geral para código de máquina. A interpretada é traduzida enquanto roda, muitas vezes com um compilador JIT ajudando. A pergunta é incompleta porque a resposta depende do problema, da equipe, das bibliotecas e do prazo.',
    points: ['Escolheu C, C++, Rust ou Ada para o freio e citou controle ou previsibilidade', 'Escolheu Python ou R para os dados, citando as bibliotecas', 'Escolheu JavaScript ou TypeScript para a tela, citando o navegador', 'Diferenciou os tipos conferidos antes de rodar dos conferidos durante', 'Explicou que a melhor linguagem depende do contexto'],
  },
  {
    subject: 'poo',
    title: 'O if que não para de crescer',
    ask: 'Um sistema calcula o frete assim: se o tipo é "correios", faz uma conta; se é "motoboy", outra; se é "retirada", outra. A cada transportadora nova, alguém mexe nesse trecho.\na) Que princípio de projeto isso fere?\nb) Proponha uma solução com polimorfismo, dizendo as classes ou interfaces.\nc) Que padrão de projeto conhecido é esse?\nd) Dê uma vantagem para os testes.',
    answer: 'Fere o princípio aberto/fechado: para estender, é preciso alterar código que já funciona. Cria-se uma interface Frete com o método calcular(pedido), e uma classe para cada transportadora. O sistema recebe um Frete e chama calcular, sem saber qual é. Uma transportadora nova é uma classe nova. É o padrão Strategy. Cada regra pode ser testada sozinha, e nos testes do pedido entra um frete falso, com valor fixo.',
    points: ['Citou o princípio aberto/fechado, ou explicou a ideia dele', 'Criou uma interface comum com um método de cálculo', 'Fez uma classe para cada transportadora', 'Reconheceu o padrão Strategy', 'Citou o teste isolado de cada regra ou o uso de um objeto falso'],
  },
  {
    subject: 'discreta',
    title: 'Uma prova por indução',
    ask: 'Considere a soma 1 + 2 + ... + n.\na) Escreva a fórmula fechada.\nb) Prove a fórmula por indução, separando caso base, hipótese e passo.\nc) Por que o caso base é necessário?\nd) Onde essa soma aparece na análise de um algoritmo?',
    answer: 'A soma é n(n+1)/2. Base: com n = 1, a soma é 1, e a fórmula dá 1·2/2 = 1. Hipótese: vale para um certo k, ou seja, 1 + ... + k = k(k+1)/2. Passo: somando k+1, temos k(k+1)/2 + (k+1) = (k+1)(k+2)/2, que é a fórmula para k+1. Sem a base, a corrente de implicações nunca começa: daria para "provar" coisas falsas. A soma aparece em dois laços encaixados em que o de dentro cresce com o de fora, como na ordenação por seleção, e por isso ela é O(n²).',
    points: ['Escreveu n(n+1)/2', 'Conferiu o caso base com n = 1', 'Enunciou a hipótese para um k qualquer', 'Fez a conta do passo e chegou a (k+1)(k+2)/2', 'Explicou o papel da base ou ligou a soma a laços encaixados'],
  },
  {
    subject: 'calculo',
    title: 'A maior caixa',
    ask: 'De uma folha quadrada de 12 cm de lado, cortam-se quadrados de lado x nos quatro cantos e dobram-se as abas para formar uma caixa sem tampa.\na) Escreva o volume em função de x e diga que valores x pode ter.\nb) Derive e ache o x que dá o maior volume.\nc) Como você confirma que é um máximo?\nd) Que relação isso tem com o treino de uma rede neural?',
    answer: 'O fundo tem lado 12 − 2x, e a altura é x: V(x) = x(12 − 2x)², com 0 < x < 6. Derivando, V′(x) = (12 − 2x)² − 4x(12 − 2x) = (12 − 2x)(12 − 6x). Ela zera em x = 6, que não serve, pois dá volume zero, e em x = 2. O volume é 2 · 8² = 128 cm³. Antes de 2 a derivada é positiva, depois é negativa: é um máximo. No treino, também se usa a derivada para saber para que lado mexer, só que descendo o erro aos poucos, em milhões de variáveis.',
    points: ['Montou V(x) = x(12 − 2x)²', 'Limitou x entre 0 e 6', 'Derivou corretamente e achou x = 2', 'Calculou 128 cm³, ou confirmou o máximo pelo sinal da derivada', 'Ligou a derivada à descida do gradiente'],
  },
  {
    subject: 'algebra',
    title: 'Girar um desenho',
    ask: 'Um programa guarda os pontos de um desenho 2D.\na) Escreva a matriz que gira 90 graus no sentido anti-horário e aplique ao ponto (3, 1).\nb) Se o desenho deve girar e depois dobrar de tamanho, como juntar as duas operações em uma só matriz?\nc) A ordem das matrizes importa em geral? Dê um exemplo.\nd) O que significa, na prática, uma matriz ter determinante zero?',
    answer: 'A matriz é [[0, −1], [1, 0]], e o ponto (3, 1) vai para (−1, 3). Para juntar, multiplicam-se as matrizes, com a que age primeiro à direita: escala × rotação = [[0, −2], [2, 0]]. Em geral, a ordem importa: girar e depois esticar só na horizontal dá um resultado diferente de esticar e depois girar. Determinante zero significa que a transformação achata o plano em uma reta ou ponto. A área vira zero, há perda de informação e não existe inversa.',
    points: ['Escreveu a matriz de rotação correta', 'Chegou ao ponto (−1, 3)', 'Multiplicou as matrizes com a primeira operação à direita', 'Deu um exemplo em que a ordem muda o resultado', 'Explicou determinante zero como achatamento, sem volta'],
  },
  {
    subject: 'estatistica',
    title: 'O teste que acerta 99%',
    ask: 'Uma doença atinge 1 em cada 1.000 pessoas. Um teste acerta 99% dos doentes e 99% dos saudáveis. Uma pessoa sorteada ao acaso deu positivo.\na) Em um grupo de 100.000 pessoas, quantos positivos vêm de doentes e quantos de saudáveis?\nb) Qual a chance de essa pessoa estar doente?\nc) Por que a intuição erra?\nd) O que um segundo teste, independente, mudaria?',
    answer: 'Entre 100.000 pessoas, 100 estão doentes, e 99 delas dão positivo. Das 99.900 saudáveis, 1% dá positivo: 999. A chance é 99 / (99 + 999), cerca de 9%. A intuição ignora a raridade da doença: há tantos saudáveis que 1% deles supera todos os doentes. Com um segundo teste positivo e independente, a chance inicial passa a ser 9%, e o resultado sobe para perto de 91%.',
    points: ['Calculou 99 positivos entre os doentes', 'Calculou 999 positivos entre os saudáveis', 'Chegou a cerca de 9%', 'Explicou que a doença é rara, e os falsos positivos dominam', 'Disse que o segundo teste aumenta muito a certeza'],
  },
  {
    subject: 'digitais',
    title: 'O circuito da votação',
    ask: 'Três juízes apertam um botão cada. Uma luz deve acender quando pelo menos dois aprovarem.\na) Monte a tabela verdade.\nb) Escreva a expressão simplificada.\nc) Quantas portas ela usa, com portas de duas entradas?\nd) Qual a diferença entre um circuito combinacional, como este, e um sequencial?',
    answer: 'A saída é 1 nas linhas 011, 101, 110 e 111, e 0 nas outras quatro. Simplificando, S = AB + AC + BC. Com portas de duas entradas, são três E e duas OU: cinco portas. Dá para usar quatro com S = AB + C(A + B). No combinacional, a saída depende só das entradas de agora. No sequencial, depende também do que ficou guardado, com flip-flops e, em geral, um relógio.',
    points: ['Montou as oito linhas, com 1 em 011, 101, 110 e 111', 'Chegou a AB + AC + BC, ou equivalente', 'Contou cinco portas, ou quatro com a forma fatorada', 'Disse que o combinacional depende só das entradas atuais', 'Disse que o sequencial tem memória'],
  },
  {
    subject: 'arquitetura',
    title: 'A mesma soma, dez vezes mais lenta',
    ask: 'Dois programas somam os elementos de uma matriz enorme em C. Um percorre linha por linha, e o outro, coluna por coluna. O segundo é várias vezes mais lento, com o mesmo número de somas.\na) Explique o motivo.\nb) O que são localidade espacial e temporal?\nc) O que é uma linha de cache?\nd) Dê outro exemplo de código que melhora ao se pensar na cache.',
    answer: 'Em C, a matriz fica na memória linha após linha. Andando pela linha, os próximos elementos já vieram junto para a cache. Andando pela coluna, cada acesso cai longe do anterior e quase sempre precisa buscar na memória principal, que é muito mais lenta. Localidade espacial: quem usou um endereço logo usa os vizinhos. Temporal: quem usou um endereço logo usa o mesmo. A linha de cache é o bloco copiado de cada vez, em geral de 64 bytes. Outros exemplos: usar vetor em vez de lista encadeada, ou multiplicar matrizes em blocos.',
    points: ['Disse que a matriz é guardada linha a linha', 'Explicou que por coluna quase todo acesso falha na cache', 'Definiu localidade espacial', 'Definiu localidade temporal', 'Explicou a linha de cache, ou deu outro exemplo válido'],
  },
  {
    subject: 'so',
    title: 'Dois programas parados para sempre',
    ask: 'O processo A pegou a impressora e espera o scanner. O processo B pegou o scanner e espera a impressora.\na) Que nome tem essa situação?\nb) Cite e explique as quatro condições para ela acontecer.\nc) Proponha uma forma de evitá-la, dizendo que condição ela quebra.\nd) O que muitos sistemas de uso geral fazem na prática?',
    answer: 'É um impasse (deadlock). As condições são: exclusão mútua, em que o recurso é de um só por vez; posse e espera, em que o processo segura um e pede outro; não preempção, em que não se toma o recurso à força; e espera circular, em que há um ciclo de quem espera quem. Se todos pedirem os recursos sempre na mesma ordem (primeiro a impressora, depois o scanner), não se forma ciclo, e a espera circular é quebrada. Na prática, muitos sistemas ignoram o problema, por ser raro, e deixam a pessoa encerrar o programa. Bancos de dados detectam e cancelam uma das transações.',
    points: ['Deu o nome: impasse ou deadlock', 'Citou pelo menos três das quatro condições', 'Explicou as condições com sentido, e não só o nome', 'Propôs uma prevenção válida', 'Disse que condição a proposta quebra'],
  },
  {
    subject: 'embarcados',
    title: 'O alarme que perde o botão',
    ask: 'Um Arduino lê um sensor, liga um motor e usa delay(5000) entre as leituras. O botão de emergência às vezes não funciona.\na) Explique por quê.\nb) Reescreva a ideia sem delay, usando o tempo.\nc) Quando usar uma interrupção?\nd) Que cuidados tomar dentro da função de interrupção?',
    answer: 'Durante o delay, o programa fica parado e não lê o botão. Quem aperta e solta nesses 5 segundos não é percebido. A solução é guardar o instante da última leitura com millis() e, a cada volta do loop, ler o botão e perguntar se já se passaram 5.000 ms. Assim o loop roda milhares de vezes por segundo. A interrupção serve para o evento que não pode esperar nem ser perdido. A função dela deve ser curta, sem delay nem comunicação lenta, só marcando uma variável volatile para o loop tratar. Em um produto real, a emergência também corta a energia do motor por hardware.',
    points: ['Explicou que o delay bloqueia a leitura do botão', 'Propôs millis() com a comparação do tempo passado', 'Leu o botão em toda volta do loop', 'Usou a interrupção para eventos urgentes', 'Disse que a função deve ser curta, ou citou volatile'],
  },
  {
    subject: 'redes',
    title: 'O que acontece ao abrir um site',
    ask: 'Você digita um endereço no navegador e aperta Enter.\na) Descreva, em ordem, o papel do DNS, do TCP, do TLS e do HTTP.\nb) Por que o TCP faz um acordo em três passos antes de mandar dados?\nc) O que o cadeado do navegador garante e o que ele não garante?\nd) Por que uma chamada de vídeo costuma preferir UDP?',
    answer: 'O DNS transforma o nome em endereço IP. O TCP abre uma conexão confiável com esse IP. O TLS confere o certificado e combina as chaves da criptografia. O HTTP pede a página e recebe a resposta. No acordo em três passos (SYN, SYN-ACK, ACK), os dois lados confirmam que se ouvem e combinam os números de sequência. O cadeado garante que ninguém no caminho lê ou altera os dados e que o site é mesmo daquele domínio. Não garante que o dono seja honesto. No vídeo, um pedaço atrasado já não serve: é melhor perdê-lo do que esperar a retransmissão.',
    points: ['Colocou DNS, TCP, TLS e HTTP na ordem, com o papel de cada um', 'Explicou o acordo como confirmação dos dois lados', 'Disse que o cadeado protege o caminho e confirma o domínio', 'Disse que o cadeado não garante honestidade', 'Justificou o UDP pelo atraso da retransmissão'],
  },
  {
    subject: 'distribuidos',
    title: 'O pagamento cobrado duas vezes',
    ask: 'Um aplicativo manda "pagar R$ 50" ao servidor. A resposta não chega, e o aplicativo tenta de novo.\na) Que três coisas podem ter acontecido na primeira tentativa? O aplicativo consegue distingui-las?\nb) O que é uma operação idempotente?\nc) Proponha uma forma de tentar de novo sem cobrar duas vezes.\nd) Diante de uma queda na rede entre dois centros de dados, o que o teorema CAP diz?',
    answer: 'O pedido pode ter se perdido na ida; o servidor pode ter falhado no meio; ou pode ter cobrado, e a resposta se perdeu na volta. De fora, tudo parece igual: silêncio. Idempotente é a operação que, repetida, tem o mesmo efeito de uma vez. O aplicativo cria um identificador único do pagamento e o manda em toda tentativa. O servidor guarda os identificadores já processados e, se um se repete, devolve o resultado antigo sem cobrar. Pelo CAP, durante uma partição é preciso escolher: recusar pedidos para manter a consistência, ou responder sempre e aceitar dados divergentes por um tempo.',
    points: ['Citou perda na ida, falha no servidor e perda na volta', 'Disse que o aplicativo não consegue distinguir os casos', 'Definiu idempotência', 'Propôs um identificador único guardado no servidor', 'Explicou a escolha entre consistência e disponibilidade na partição'],
  },
  {
    subject: 'seguranca',
    title: 'O login vulnerável',
    ask: 'Veja a consulta montada pelo servidor em um login.\na) Que ataque é possível? Mostre um texto que o realiza.\nb) Como corrigir?\nc) A senha está guardada como texto puro. O que fazer, e por que um SHA-256 simples não basta?\nd) Cite mais duas proteções para o login.',
    code: ['javascript', `const sql = "SELECT * FROM usuarios WHERE email = '" + email + "' AND senha = '" + senha + "'";`],
    answer: "É injeção de SQL. Digitando ' OR '1'='1' -- no e-mail, a condição fica sempre verdadeira, e o resto vira comentário. A correção é a consulta parametrizada, em que os valores vão separados do comando e nunca são lidos como SQL. As senhas devem ser guardadas com uma função lenta própria para isso, como Argon2 ou bcrypt, com sal diferente por pessoa. O SHA-256 é rápido demais: uma placa de vídeo testa bilhões por segundo. Outras proteções: verificação em duas etapas, limite de tentativas, mensagem de erro que não revela se o e-mail existe e aviso de acesso novo.",
    points: ['Reconheceu a injeção de SQL', 'Mostrou um texto que torna a condição verdadeira', 'Corrigiu com consulta parametrizada', 'Indicou Argon2, bcrypt ou scrypt, com sal, por serem lentos', 'Citou duas proteções extras válidas'],
  },
  {
    subject: 'banco',
    title: 'A planilha que virou tabela',
    ask: 'Uma tabela guarda: pedido, data, nome do cliente, telefone do cliente, produto, preço do produto e quantidade. Cada linha é um produto de um pedido.\na) Cite dois problemas que surgem ao atualizar ou apagar dados.\nb) Proponha tabelas normalizadas, com chaves primárias e estrangeiras.\nc) Por que guardar o preço também no item do pedido não é um erro?\nd) O que uma transação garante ao gravar o pedido?',
    answer: 'Se o cliente muda de telefone, é preciso mudar várias linhas, e uma pode ficar para trás. Se o único pedido de um produto é apagado, perde-se o preço dele. Tabelas: cliente(id, nome, telefone), produto(id, nome, preço), pedido(id, data, cliente_id) e item(pedido_id, produto_id, quantidade, preço_cobrado), com chave primária composta no item. O preço cobrado é um fato histórico: se o produto encarecer, o pedido antigo não pode mudar. A transação garante que o pedido e todos os itens sejam gravados juntos, ou nenhum deles.',
    points: ['Citou dois problemas concretos, como telefone desatualizado e perda do produto', 'Separou cliente, produto, pedido e item', 'Indicou as chaves primárias e estrangeiras', 'Explicou o preço cobrado como fato histórico', 'Disse que a transação grava tudo ou nada'],
  },
  {
    subject: 'engsoft',
    title: 'O projeto que sempre atrasa',
    ask: 'Uma equipe entrega o sistema só no fim de um ano, e o cliente diz que não era aquilo.\na) O que uma forma iterativa de trabalhar mudaria?\nb) Escreva uma história de usuário com critérios de aceitação para a função "recuperar a senha".\nc) O gerente quer dobrar a equipe no último mês. Que risco há nisso?\nd) Como os testes automáticos ajudam em um projeto com entregas frequentes?',
    answer: 'Com ciclos de uma ou duas semanas e uma versão funcionando no fim de cada um, o cliente corrige o rumo cedo, quando é barato. História: como pessoa cadastrada, quero receber um link para criar outra senha, para voltar a usar minha conta. Critérios: o link vale por 30 minutos e só uma vez; a mensagem é a mesma para e-mail cadastrado ou não; a senha antiga deixa de valer. Dobrar a equipe no fim costuma atrasar mais, porque os novos precisam ser ensinados e a comunicação cresce (lei de Brooks). Os testes automáticos avisam em minutos se uma mudança quebrou algo que funcionava, e assim dá para entregar toda semana com segurança.',
    points: ['Explicou que o retorno do cliente chega cedo', 'Escreveu a história com quem, o quê e para quê', 'Deu critérios que podem ser conferidos', 'Citou o custo de ensinar e de se comunicar com os novos', 'Ligou os testes à detecção rápida do que quebrou'],
  },
  {
    subject: 'web',
    title: 'A página lenta no celular',
    ask: 'Uma loja abre bem no computador da equipe e leva 12 segundos em um celular simples com internet móvel.\na) Cite quatro causas prováveis.\nb) Para duas delas, explique a solução.\nc) Como medir, em vez de adivinhar?\nd) O que são HTML semântico e acessibilidade, e por que ajudam também quem não tem deficiência?',
    answer: 'Causas: imagens grandes demais, JavaScript em excesso, muitas requisições, fontes externas bloqueando a tela, falta de cache e servidor distante. Imagens: gerar tamanhos menores, usar WebP ou AVIF e carregar só as visíveis. JavaScript: dividir o código por página e adiar o que não é usado no início. Para medir, usa-se o Lighthouse ou o painel de rede com o celular lento simulado, e dados de visitantes reais. HTML semântico usa a etiqueta certa (button, nav, main). Com isso, leitores de tela, teclado e buscadores entendem a página. Contraste e botões grandes ajudam também quem está no sol ou com uma mão ocupada.',
    points: ['Citou quatro causas plausíveis', 'Explicou bem duas soluções', 'Propôs medir com Lighthouse, painel de rede ou dados reais', 'Definiu HTML semântico', 'Mostrou que acessibilidade ajuda todo mundo'],
  },
  {
    subject: 'ihc',
    title: 'O botão de apagar',
    ask: 'Em um aplicativo, o botão "Apagar tudo" fica ao lado de "Salvar", tem a mesma cor e age na hora.\na) Aponte dois problemas, usando princípios de usabilidade.\nb) Proponha um novo desenho.\nc) Por que oferecer "Desfazer" costuma ser melhor do que perguntar "Tem certeza?"\nd) Como você testaria a proposta com cinco pessoas?',
    answer: 'Falta prevenção de erro, porque uma ação destrutiva está colada na mais usada e age sem volta. Falta também diferença visual entre ações de peso diferente. Proposta: afastar o botão, dar a ele aparência discreta ou de perigo, com o nome do que será apagado, e oferecer Desfazer por alguns segundos. A pergunta vira hábito, e a pessoa confirma sem ler. O Desfazer só aparece quando é preciso e perdoa o erro. No teste, dou tarefas reais, sem ensinar o caminho, peço que pensem em voz alta, observo onde hesitam ou erram, corrijo e testo de novo.',
    points: ['Citou a falta de prevenção de erro ou de volta', 'Citou a falta de diferença visual ou a proximidade', 'Propôs um desenho que separa e diferencia as ações', 'Explicou que a confirmação vira hábito', 'Descreveu o teste com tarefas e observação, sem dar a resposta'],
  },
  {
    subject: 'automatos',
    title: 'O que uma expressão regular não consegue',
    ask: 'a) Descreva um autômato finito que aceita palavras de 0 e 1 com número par de uns.\nb) Explique por que nenhum autômato finito reconhece a linguagem de n letras a seguidas de n letras b.\nc) Que máquina reconhece essa linguagem, e como?\nd) Cite um exemplo real que depende dessa limitação.',
    answer: 'São dois estados, Par (inicial e final) e Ímpar. O 1 troca de estado, e o 0 mantém. Para a segunda linguagem, seria preciso lembrar quantos a foram lidos, e n não tem limite. Com um número finito de estados, duas quantidades diferentes de a cairiam no mesmo estado, e a máquina não saberia distingui-las. É o que formaliza o lema do bombeamento. Um autômato de pilha resolve: empilha a cada a, desempilha a cada b e aceita se a pilha acabar junto com a palavra. Na prática, expressões regulares não conferem parênteses, chaves ou etiquetas HTML aninhadas, e por isso os compiladores usam uma gramática.',
    points: ['Descreveu os dois estados e as transições', 'Marcou o estado Par como inicial e final', 'Justificou com a memória finita, ou com o lema do bombeamento', 'Usou um autômato de pilha e explicou como', 'Deu um exemplo como parênteses ou etiquetas aninhadas'],
  },
  {
    subject: 'compiladores',
    title: 'O caminho de uma linha de código',
    ask: 'Considere a linha: total = preco + taxa * 2\na) Liste os tokens que o analisador léxico produz.\nb) Descreva a árvore sintática e diga por que a multiplicação fica mais funda.\nc) Dê um erro que cada fase descobriria: léxica, sintática e semântica.\nd) Se taxa for a constante 5, que otimização o compilador pode fazer?',
    answer: 'Tokens: identificador total, atribuição, identificador preco, mais, identificador taxa, vezes, número 2. Na árvore, a raiz é a atribuição, com total de um lado e a soma do outro. A soma tem preco e a multiplicação de taxa por 2. O que está mais fundo é calculado antes, e isso representa a precedência. Erro léxico: um símbolo que não existe na linguagem, como 2 $ 3. Sintático: preco + * 2. Semântico: usar uma variável não declarada, ou somar texto com número em uma linguagem que não aceita. Com taxa igual a 5, o compilador calcula 5 * 2 = 10 antes de rodar (propagação e dobra de constantes) e gera total = preco + 10.',
    points: ['Listou os sete tokens', 'Montou a árvore com a atribuição na raiz e a soma abaixo', 'Explicou que a precedência vem da profundidade', 'Deu um erro correto para cada fase', 'Descreveu a dobra ou a propagação de constantes'],
  },
  {
    subject: 'ia',
    title: 'O modelo que acerta 98% e não serve',
    ask: 'Um modelo prevê falhas em máquinas. Só 2% dos registros são de falha. Ele acerta 98% e nunca avisou de uma falha.\na) Explique o que aconteceu.\nb) Que medidas você usaria no lugar da acurácia? Defina-as.\nc) O modelo vai muito bem no treino e mal no teste. Que nome tem isso, e o que fazer?\nd) Cite um cuidado ético ao usar um modelo parecido para decidir sobre pessoas.',
    answer: 'Ele aprendeu a responder sempre "não falha", o que acerta 98% por causa do desequilíbrio. Melhor usar a revocação (das falhas reais, quantas foram avisadas) e a precisão (dos avisos, quantos eram falhas), além da matriz de confusão. Ir bem no treino e mal no teste é sobreajuste: o modelo decorou. Ajudam mais dados, um modelo mais simples, regularização e parar o treino antes. Com pessoas, os dados podem carregar discriminações do passado. É preciso medir o erro por grupo, poder explicar a decisão e ter uma pessoa que a revise.',
    points: ['Disse que ele responde sempre a classe mais comum', 'Definiu a revocação', 'Definiu a precisão', 'Reconheceu o sobreajuste e deu uma solução', 'Citou viés, explicação ou revisão humana'],
  },
  {
    subject: 'grafica',
    title: 'Do cubo à tela',
    ask: 'Um cubo 3D precisa aparecer na tela.\na) Descreva, em ordem, as etapas do pipeline gráfico.\nb) O que produz a perspectiva, em termos de conta?\nc) Explique o z-buffer.\nd) Como se calcula a iluminação difusa em um ponto?',
    answer: 'Os vértices passam pela matriz do modelo (posição no mundo), pela da câmera e pela de projeção. Depois vêm a divisão pela profundidade, a passagem para pixels, a rasterização dos triângulos e o cálculo da cor de cada pixel, com o teste de profundidade. A perspectiva vem de dividir x e y pela distância à câmera: o que está longe fica menor. O z-buffer guarda, em cada pixel, a menor profundidade já desenhada. Um fragmento novo só é pintado se estiver mais perto. A luz difusa é proporcional ao cosseno do ângulo entre a normal e a direção da luz, isto é, ao produto escalar dos vetores unitários, com mínimo de zero.',
    points: ['Citou modelo, câmera e projeção, nessa ordem', 'Citou a rasterização e a cor dos pixels', 'Explicou a divisão pela profundidade', 'Explicou o z-buffer como a menor profundidade por pixel', 'Usou o produto escalar entre a normal e a luz'],
  },
  {
    subject: 'sociedade',
    title: 'O aplicativo que pede dados demais',
    ask: 'Um aplicativo de lanterna pede acesso a contatos, localização e microfone.\na) Que princípios da Lei Geral de Proteção de Dados (LGPD) isso fere?\nb) O que torna um consentimento válido?\nc) Cite três direitos do titular dos dados.\nd) Você trabalha na empresa e recebeu a tarefa de incluir esse pedido. O que faria?',
    answer: 'Fere a finalidade (é preciso um motivo legítimo e informado), a adequação e a necessidade (coletar só o mínimo). Uma lanterna não precisa de nada disso. O consentimento deve ser livre, informado e inequívoco, para uma finalidade específica, e pode ser retirado a qualquer momento. Entre os direitos estão saber se há tratamento, acessar os dados, corrigir, pedir a eliminação, levar os dados a outro serviço e retirar o consentimento. Como profissional, eu perguntaria o motivo, explicaria por escrito o risco legal e ético, proporia uma versão sem a coleta e procuraria o encarregado de dados. Se insistissem em algo ilegal, recusaria.',
    points: ['Citou finalidade ou adequação', 'Citou a necessidade: coletar o mínimo', 'Disse que o consentimento é livre, informado, específico e pode ser retirado', 'Listou três direitos corretos', 'Propôs uma atitude responsável, com alternativa ou registro'],
  },
];
