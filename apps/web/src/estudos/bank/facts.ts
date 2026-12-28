import type { Facts, SubjectId } from './types.js';

/** Afirmações usadas nas questões de I, II e III. */
export const FACTS: Record<SubjectId, Facts> = {
  algoritmos: {
    yes: ['Todo laço "para" pode ser reescrito como um laço "enquanto".', 'Uma função pode chamar a si mesma.', 'Um algoritmo pode ser descrito em português, sem linguagem de programação.', 'Um vetor pode ser percorrido do fim para o começo.', 'A busca binária exige dados ordenados.', 'Todo algoritmo recursivo pode ser reescrito com repetição e uma pilha.'],
    no: [['Um algoritmo pode ter infinitos passos.', 'Ele precisa terminar.'], ['Recursão sempre usa menos memória que repetição.', 'Cada chamada ocupa espaço na pilha.'], ['A busca linear só funciona em vetor ordenado.', 'Ela funciona em qualquer ordem.'], ['O bubble sort é a escolha certa para milhões de itens.', 'Ele custa O(n²).'], ['O operador OU exige que as duas condições sejam verdadeiras.', 'Isso é o E.']],
  },
  estruturas: {
    yes: ['Inserir no início de uma lista encadeada custa O(1).', 'Uma fila pode ser feita com duas pilhas.', 'Chamadas de função são controladas com uma pilha.', 'Um heap binário pode ser guardado em um vetor.', 'Uma árvore AVL se rebalanceia com rotações.', 'Em uma tabela hash, a busca custa O(1) em média.'],
    no: [['Em uma pilha, o primeiro item a entrar é o primeiro a sair.', 'Isso é a fila.'], ['Acessar o item do meio de uma lista encadeada custa O(1).', 'É preciso andar nó a nó: O(n).'], ['Toda árvore binária é uma árvore binária de busca.', 'Falta a regra de ordem das chaves.'], ['Tabelas hash guardam as chaves em ordem crescente.', 'A posição vem da função hash.'], ['Remover do início de um vetor não move nenhum item.', 'Os outros precisam andar uma posição.']],
  },
  complexidade: {
    yes: ['O(2n) e O(n) são a mesma classe.', 'Um algoritmo O(n) é também O(n²), pois O é um limite superior.', 'Ordenar por comparação exige pelo menos da ordem de n log n comparações no pior caso.', 'Para n pequeno, um algoritmo O(n²) pode ser mais rápido que um O(n log n).', 'P está contido em NP.', 'Um algoritmo pode trocar mais memória por menos tempo.'],
    no: [['O(n²) é sempre exatamente o quadrado do tempo de O(n).', 'A notação fala de crescimento, sem constantes.'], ['O melhor caso basta para comparar algoritmos.', 'O pior caso e o caso médio dizem mais.'], ['Problemas NP não podem ser resolvidos.', 'Eles têm solução; não se conhece forma rápida para todos.'], ['A complexidade depende da marca do processador.', 'Ela é independente da máquina.'], ['O quicksort custa O(n log n) no pior caso.', 'No pior caso ele custa O(n²).']],
  },
  grafos: {
    yes: ['Toda árvore é um grafo sem ciclos.', 'O número de vértices de grau ímpar é sempre par.', 'A busca em profundidade pode ser feita com recursão.', 'Uma matriz de adjacência de grafo não dirigido é simétrica.', 'Bellman-Ford aceita arestas com peso negativo.', 'Todo grafo bipartido não tem ciclo de tamanho ímpar.'],
    no: [['Dijkstra funciona com qualquer peso, até negativo.', 'Os pesos não podem ser negativos.'], ['Um grafo completo com 4 vértices tem 4 arestas.', 'Ele tem 6: 4 × 3 ÷ 2.'], ['A busca em largura usa uma pilha.', 'Ela usa uma fila.'], ['Todo grafo conexo tem ciclo.', 'Uma árvore é conexa e não tem ciclo.'], ['A árvore geradora mínima dá o menor caminho entre todos os pares.', 'Ela minimiza o custo total, e não cada caminho.']],
  },
  linguagens: {
    yes: ['Todo programa TypeScript é traduzido para JavaScript antes de rodar no navegador.', 'Java e Kotlin podem rodar na mesma máquina virtual, a JVM.', 'Em C, quem programa é responsável por liberar a memória pedida com malloc.', 'Rust verifica em tempo de compilação quem é o dono de cada dado.', 'A mesma linguagem pode ter mais de um compilador ou interpretador.', 'Go tem coletor de lixo.', 'SQL descreve o resultado desejado, e o banco escolhe como buscar.'],
    no: [['JavaScript é uma versão simplificada de Java.', 'São linguagens diferentes; só o nome é parecido.'], ['Python não tem tipos.', 'Todo valor tem tipo; ele só é conferido durante a execução.'], ['Existe uma linguagem melhor que as outras para qualquer projeto.', 'A escolha depende do problema, da equipe e do ambiente.'], ['C++ tem coletor de lixo obrigatório.', 'A memória é liberada por destrutores e ponteiros inteligentes.'], ['Programas em C rodam em qualquer sistema sem recompilar.', 'O executável é feito para um processador e um sistema.'], ['PHP roda no navegador de quem visita o site.', 'Ele roda no servidor e envia a página pronta.']],
  },
  paradigmas: {
    yes: ['Uma linguagem pode ter mais de um paradigma.', 'SQL é uma linguagem declarativa.', 'Em programação funcional, funções podem ser passadas como parâmetro.', 'Python tem tipagem dinâmica.', 'Dados imutáveis facilitam programas concorrentes.', 'A recursão de cauda pode ser otimizada para não crescer a pilha.'],
    no: [['Tipagem dinâmica quer dizer ausência de tipos.', 'Os valores têm tipo, conferido na execução.'], ['Só linguagens puramente funcionais têm funções anônimas.', 'JavaScript, Python e Java também têm.'], ['Linguagens interpretadas não podem ser orientadas a objetos.', 'Python e Ruby são exemplos.'], ['Uma função pura pode gravar em arquivo.', 'Isso é um efeito colateral.'], ['C libera a memória de malloc automaticamente.', 'O programador precisa chamar free.']],
  },
  poo: {
    yes: ['Um objeto tem estado e comportamento.', 'Uma classe pode implementar várias interfaces em Java.', 'Atributos privados não são acessados direto por outras classes.', 'Uma classe filha herda métodos públicos da mãe.', 'Um método estático pode ser chamado sem criar objeto.', 'Composição representa a relação "tem um".'],
    no: [['Java permite herdar de várias classes ao mesmo tempo.', 'Só de uma classe; interfaces podem ser várias.'], ['Uma interface pode ser instanciada com new, sozinha.', 'É preciso uma classe que a implemente.'], ['Todos os objetos de uma classe têm os mesmos valores nos atributos.', 'Cada objeto tem os seus.'], ['Encapsular é deixar todos os atributos públicos.', 'É o contrário: esconder e controlar o acesso.'], ['O construtor precisa devolver um valor.', 'Ele não tem tipo de retorno.']],
  },
  discreta: {
    yes: ['O conjunto vazio é subconjunto de todo conjunto.', '"Se p, então q" equivale a "não p ou q".', 'Todo número primo maior que 2 é ímpar.', 'A soma de dois números ímpares é par.', 'Uma função bijetora tem inversa.', 'A contrapositiva tem o mesmo valor lógico da implicação.'],
    no: [['A recíproca de uma implicação verdadeira é sempre verdadeira.', '"Se é cão, é animal" vale, e a recíproca não.'], ['0 é um número primo.', 'Primos têm exatamente dois divisores positivos.'], ['O conjunto {1, 2} é diferente de {2, 1}.', 'Em conjuntos a ordem não importa.'], ['Um exemplo prova que algo vale para todos os números.', 'Um exemplo só pode derrubar, como contraexemplo.'], ['"p ou q" é falsa quando só uma delas é falsa.', 'Basta uma verdadeira para o OU ser verdadeiro.']],
  },
  calculo: {
    yes: ['Toda função derivável em um ponto é contínua nele.', 'A derivada da soma é a soma das derivadas.', 'A integral definida de uma função positiva é a área sob a curva.', 'A derivada de eˣ é eˣ.', 'Derivada positiva em um intervalo indica função crescente nele.', 'A aceleração é a derivada da velocidade.'],
    no: [['Toda função contínua é derivável.', '|x| é contínua em 0 e não tem derivada ali.'], ['A derivada do produto é o produto das derivadas.', 'A regra é f′g + fg′.'], ['Derivada zero garante máximo ou mínimo.', 'x³ tem derivada 0 em 0 e não tem extremo ali.'], ['O limite de uma função em um ponto é sempre o valor dela no ponto.', 'Só quando ela é contínua ali.'], ['A derivada de ln(x) é eˣ.', 'É 1/x.']],
  },
  algebra: {
    yes: ['O produto de matrizes é associativo.', 'A transposta da transposta é a matriz original.', 'Uma matriz com duas linhas iguais tem determinante zero.', 'Vetores ortogonais têm produto escalar zero.', 'Uma rotação não muda o comprimento dos vetores.', 'Um sistema linear pode ter infinitas soluções.'],
    no: [['O produto de matrizes é comutativo.', 'Em geral AB ≠ BA.'], ['Toda matriz quadrada tem inversa.', 'Só as de determinante diferente de zero.'], ['O produto escalar de dois vetores é um vetor.', 'É um número.'], ['Somar uma matriz 2×3 com uma 3×2 é possível.', 'As dimensões precisam ser iguais.'], ['Um sistema linear pode ter exatamente duas soluções.', 'Ele tem nenhuma, uma ou infinitas.']],
  },
  estatistica: {
    yes: ['A probabilidade de um evento fica entre 0 e 1.', 'Um valor extremo puxa a média mais que a mediana.', 'A soma das probabilidades de todos os resultados possíveis é 1.', 'A variância é o quadrado do desvio padrão.', 'Uma amostra grande e enviesada continua enviesada.', 'Correlação perto de −1 indica relação linear forte e inversa.'],
    no: [['Depois de 5 caras seguidas, coroa fica mais provável.', 'Os lançamentos são independentes.'], ['Correlação alta prova que uma coisa causa a outra.', 'Pode haver uma terceira causa.'], ['O desvio padrão pode ser negativo.', 'Ele é uma raiz quadrada, nunca negativa.'], ['Toda distribuição tem média igual à mediana.', 'Só vale para casos como as simétricas.'], ['Correlação zero garante independência.', 'Pode existir relação não linear.']],
  },
  digitais: {
    yes: ['Qualquer função lógica pode ser feita só com portas NAND.', 'Um dígito hexadecimal representa 4 bits.', 'Flip-flops guardam um bit.', 'Um decodificador de 3 entradas pode ter 8 saídas.', 'Em complemento de dois existe só um zero.', 'A porta XOR detecta se dois bits são diferentes.'],
    no: [['Circuitos combinacionais têm memória.', 'A saída depende só das entradas atuais.'], ['Com 8 bits em complemento de dois se representa o 200.', 'O máximo é 127.'], ['O binário 1010 vale 12.', 'Vale 10.'], ['A porta OR dá 0 quando só uma entrada é 1.', 'Ela dá 1.'], ['Todo circuito sequencial dispensa clock.', 'Os síncronos usam clock.']],
  },
  arquitetura: {
    yes: ['A cache é menor e mais rápida que a RAM.', 'O contador de programa aponta a próxima instrução.', 'Registradores ficam dentro do processador.', 'Um processador de vários núcleos pode executar threads ao mesmo tempo.', 'Previsão de desvio errada faz o pipeline descartar trabalho.', 'Acessar uma matriz na ordem da memória aproveita melhor a cache.'],
    no: [['Dobrar o clock sempre dobra a velocidade do programa.', 'Memória e disco podem ser o limite.'], ['O SSD é mais rápido que a RAM.', 'A RAM é muito mais rápida.'], ['O pipeline reduz o tempo de cada instrução isolada.', 'Ele aumenta a vazão.'], ['Dobrar os núcleos dobra a velocidade de qualquer programa.', 'A parte sequencial limita o ganho.'], ['A ULA guarda os arquivos do usuário.', 'Ela faz contas e operações lógicas.']],
  },
  so: {
    yes: ['Trocar de contexto tem custo.', 'Semáforos podem garantir exclusão mútua.', 'Memória virtual permite programas maiores que a RAM.', 'Chamadas de sistema pedem serviços ao núcleo.', 'Um deadlock envolve espera circular.', 'Paginação elimina a fragmentação externa.'],
    no: [['Threads do mesmo processo têm memórias totalmente separadas.', 'Elas compartilham a memória do processo.'], ['Um processo bloqueado usa o processador enquanto espera.', 'Ele fica fora até o evento ocorrer.'], ['SJF nunca deixa um processo longo esperando demais.', 'Processos longos podem sofrer inanição.'], ['O modo usuário pode executar qualquer instrução do processador.', 'Instruções privilegiadas exigem o modo núcleo.'], ['Round Robin escolhe sempre o processo mais curto.', 'Ele dá fatias iguais em rodízio.']],
  },
  embarcados: {
    yes: ['Uma ponte H inverte o sentido de um motor DC.', 'O PWM varia a média da tensão ligando e desligando.', 'Um resistor de pull-up evita entrada flutuante.', 'Microcontroladores têm processador, memória e periféricos no mesmo chip.', 'Rotinas de interrupção devem ser curtas.', 'O giroscópio mede velocidade de rotação.'],
    no: [['Um pino de Arduino alimenta direto um motor de tração.', 'A corrente é pequena; use um driver.'], ['O delay() deixa o resto do programa rodando.', 'Ele para o laço principal.'], ['O encoder mede a cor do piso.', 'Ele mede rotação.'], ['Duas fontes no mesmo circuito dispensam GND comum.', 'Sem GND comum o sinal não tem referência.'], ['Aumentar sem limite o ganho proporcional deixa o robô mais estável.', 'Ganho alto demais faz oscilar.']],
  },
  redes: {
    yes: ['O TCP confirma a entrega dos dados.', 'Um endereço IPv6 tem 128 bits.', 'O DHCP entrega endereços IP automaticamente.', 'O switch usa endereços MAC para encaminhar quadros.', 'HTTPS usa TLS.', 'O TTL evita que um pacote circule para sempre.'],
    no: [['O UDP garante a ordem de chegada.', 'Ele não garante nem a entrega.'], ['O endereço MAC muda a cada site visitado.', 'Ele identifica a placa de rede no enlace.'], ['10.0.0.5 é um endereço público.', 'A faixa 10.0.0.0/8 é privada.'], ['O DNS criptografa as páginas.', 'Ele traduz nomes. Quem protege é o TLS.'], ['O modelo OSI tem 5 camadas.', 'Ele tem 7.']],
  },
  distribuidos: {
    yes: ['Mensagens na rede podem se perder ou atrasar.', 'Réplicas aumentam a disponibilidade.', 'Contêineres iniciam mais rápido que máquinas virtuais.', 'Tentar de novo com espera crescente evita sobrecarregar um serviço.', 'O consenso por maioria impede dois líderes válidos no mesmo mandato.', 'Dividir os dados entre servidores é chamado de sharding.'],
    no: [['Os relógios de todos os servidores marcam exatamente a mesma hora.', 'Eles sempre têm alguma diferença.'], ['Microsserviços sempre são melhores que um sistema único.', 'Eles trazem custo de rede e de operação.'], ['Réplicas dispensam backup.', 'Um apagamento errado é copiado para todas.'], ['Com a rede partida dá para ter consistência forte e disponibilidade total.', 'É o que o teorema CAP nega.'], ['Se não veio resposta, o pedido com certeza não foi executado.', 'A resposta pode ter se perdido na volta.']],
  },
  seguranca: {
    yes: ['Um hash não pode ser "descriptografado".', 'O sal impede que senhas iguais tenham hashes iguais.', 'Dados vindos do usuário devem ser validados no servidor.', 'Backups ajudam contra ransomware.', 'Dois fatores protegem mesmo se a senha vazar.', 'A chave privada nunca deve ser compartilhada.'],
    no: [['O cadeado do navegador garante que o site é honesto.', 'Ele só indica conexão cifrada com aquele endereço.'], ['Base64 é uma forma de criptografia.', 'É só codificação: qualquer um desfaz.'], ['Validar no navegador basta para proteger o sistema.', 'O atacante pode pular o navegador.'], ['Trocar letras por números deixa a senha imune a ataques.', 'Os dicionários já testam essas trocas.'], ['Na criptografia simétrica cada pessoa tem um par de chaves.', 'Par de chaves é da assimétrica.']],
  },
  banco: {
    yes: ['Uma chave estrangeira pode aceitar NULL.', 'Uma tabela tem no máximo uma chave primária.', 'Índices aceleram buscas e custam nas escritas.', 'COUNT(*) conta linhas mesmo com colunas nulas.', 'Uma chave primária pode ter mais de uma coluna.', 'ROLLBACK desfaz a transação aberta.'],
    no: [['NULL é igual a zero.', 'NULL é ausência de valor.'], ['WHERE pode filtrar o resultado de SUM().', 'Para grupos se usa HAVING.'], ['DELETE sem WHERE apaga só a primeira linha.', 'Ele apaga todas as linhas da tabela.'], ['INNER JOIN mostra linhas sem correspondência.', 'Quem mantém é o OUTER JOIN.'], ['A comparação coluna = NULL encontra os nulos.', 'É preciso usar IS NULL.']],
  },
  engsoft: {
    yes: ['Corrigir um erro cedo costuma custar menos.', 'Um commit deve conter uma mudança coerente.', 'Testes automáticos ajudam a refatorar com segurança.', 'O MVP serve para aprender com usuários reais.', 'Revisão de código também espalha conhecimento na equipe.', 'Refatorar é melhorar o código sem mudar o que ele faz.'],
    no: [['Métodos ágeis proíbem documentação.', 'Eles valorizam mais o software funcionando, sem proibir documentos.'], ['Colocar mais gente em um projeto atrasado sempre o acelera.', 'Pode atrasar mais, segundo a Lei de Brooks.'], ['Testes provam que não existem erros.', 'Eles mostram erros, mas não a ausência deles.'], ['Requisitos não mudam depois de assinados.', 'Eles mudam, e o processo precisa lidar com isso.'], ['No Scrum, o Scrum Master é o chefe que distribui tarefas.', 'A equipe se organiza; ele cuida do processo.']],
  },
  web: {
    yes: ['GET não deve alterar dados no servidor.', 'O localStorage continua depois de fechar o navegador.', 'O CSS Grid organiza linhas e colunas.', 'JSON é um formato de texto.', 'Um cookie HttpOnly não é lido por JavaScript.', 'O código do front-end pode ser visto pelo usuário.'],
    no: [['Uma senha de API pode ficar no JavaScript da página.', 'Qualquer visitante consegue ver.'], ['O código 500 quer dizer que a página não existe.', 'Isso é o 404; 500 é erro do servidor.'], ['Uma div com onclick é tão acessível quanto um button.', 'Falta foco e teclado.'], ['Java e JavaScript são a mesma linguagem.', 'Só o nome é parecido.'], ['O HTTP lembra sozinho quem fez o pedido anterior.', 'Ele não guarda estado.']],
  },
  ihc: {
    yes: ['Mensagens de erro devem dizer como resolver.', 'Cinco usuários já revelam boa parte dos problemas de uma tela.', 'Todo recurso deve funcionar só com o teclado.', 'Padrões conhecidos reduzem o aprendizado.', 'Confirmar antes de apagar previne erros.', 'Legendas ajudam surdos e também quem está sem som.'],
    no: [['Quem cria o sistema é o melhor testador dele.', 'Ele já sabe o caminho.'], ['Acessibilidade serve só para pessoas cegas.', 'Ela ajuda muitos perfis e situações.'], ['Quanto mais opções na tela, mais rápida é a escolha.', 'A Lei de Hick diz o contrário.'], ['Perguntar a opinião substitui observar o uso.', 'O que se diz e o que se faz são diferentes.'], ['O erro do usuário é sempre culpa dele.', 'Em geral é o projeto que induz ao erro.']],
  },
  automatos: {
    yes: ['Toda linguagem finita é regular.', 'AFD e AFN reconhecem as mesmas linguagens.', 'Toda linguagem regular é livre de contexto.', 'O complemento de uma linguagem regular é regular.', 'Existem problemas que nenhum algoritmo resolve.', 'Uma expressão regular pode descrever uma linguagem infinita.'],
    no: [['Um autômato finito reconhece aⁿbⁿ para todo n.', 'Ele não consegue contar sem limite.'], ['Um AFN é mais poderoso que um AFD.', 'Eles têm o mesmo poder.'], ['Máquinas de Turing resolvem o problema da parada.', 'Ele é indecidível.'], ['Um AFD pode ter duas transições com o mesmo símbolo saindo do mesmo estado.', 'Isso o tornaria não determinístico.'], ['Todo autômato precisa ter um só estado final.', 'Pode ter vários, ou nenhum.']],
  },
  compiladores: {
    yes: ['O analisador léxico pode ser feito com autômatos finitos.', 'Uma gramática livre de contexto descreve a sintaxe da linguagem.', 'Eliminar código morto não muda o resultado do programa.', 'Bytecode pode rodar em sistemas diferentes.', 'A análise de tipos faz parte da análise semântica.', 'Uma árvore sintática abstrata deixa de lado detalhes como parênteses.'],
    no: [['O compilador encontra todos os erros de lógica.', 'Ele encontra erros de forma e de tipo.'], ['A análise léxica monta a árvore do programa.', 'Quem monta é a análise sintática.'], ['Interpretadores não precisam analisar o código.', 'Eles também fazem análise léxica e sintática.'], ['Otimizar pode mudar o resultado, desde que fique rápido.', 'O resultado precisa ser mantido.'], ['Comentários viram instruções de máquina.', 'Eles são descartados na análise léxica.']],
  },
  ia: {
    yes: ['Aprendizado supervisionado usa exemplos com resposta.', 'Mais dados de qualidade ajudam a reduzir sobreajuste.', 'O k-means precisa que se escolha o número de grupos.', 'A função de perda mede o erro do modelo.', 'Um modelo pode repetir preconceitos presentes nos dados.', 'Modelos de linguagem podem gerar respostas falsas com aparência correta.'],
    no: [['Acurácia alta sempre indica bom modelo.', 'Em classes desbalanceadas ela engana.'], ['Uma rede neural entende o mundo como uma pessoa.', 'Ela ajusta números para reproduzir padrões.'], ['O teste deve ser feito com os dados do treino.', 'É preciso usar dados não vistos.'], ['Todo sistema de IA usa redes neurais.', 'Busca, regras e árvores também são IA.'], ['Aumentar as camadas sempre melhora o resultado.', 'Pode causar sobreajuste e dificultar o treino.']],
  },
  grafica: {
    yes: ['Imagens vetoriais podem ser ampliadas sem perder qualidade.', 'O JPG perde informação ao comprimir.', 'O PNG aceita transparência.', 'A normal de uma face indica para onde ela aponta.', 'Uma textura é uma imagem aplicada sobre um modelo.', 'Em perspectiva, objetos distantes parecem menores.'],
    no: [['O JPG aceita fundo transparente.', 'Quem aceita é o PNG, entre outros.'], ['Girar e mover sempre comutam.', 'A ordem muda o resultado.'], ['Telas formam cores misturando ciano, magenta e amarelo.', 'Telas usam vermelho, verde e azul.'], ['Mais triângulos sempre deixam a cena mais rápida.', 'Eles custam processamento.'], ['Na projeção ortográfica, o que está longe fica menor.', 'O tamanho não muda com a distância.']],
  },
  sociedade: {
    yes: ['A LGPD vale também para dados em papel.', 'Biometria é dado pessoal sensível.', 'Software livre pode ser vendido.', 'O consentimento pode ser retirado pela pessoa.', 'Lixo eletrônico tem metais tóxicos e deve ter descarte próprio.', 'O programa de computador é protegido por direito autoral no Brasil.'],
    no: [['Tudo que está na internet é de uso livre.', 'O autor mantém os direitos.'], ['A LGPD proíbe qualquer coleta de dados.', 'Ela permite com base legal e finalidade.'], ['Código aberto é sempre de domínio público.', 'Ele tem dono e licença.'], ['Só empresas grandes seguem a LGPD.', 'Ela vale para todos que tratam dados, com regras mais simples para pequenos.'], ['Um algoritmo é neutro porque é matemática.', 'Ele reflete dados e escolhas de quem o criou.']],
  },
};
