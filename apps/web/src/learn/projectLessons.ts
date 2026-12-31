import { SCENE_LESSONS } from './sceneLessons.js';

/** A aula de cada projeto de cenário. */
export interface ProjectLesson {
  /** Nome da ideia que o projeto ensina. */
  idea: string;
  text: string;
  /** Onde isso existe fora daqui. */
  real: string;
  /** O que mudar depois que funcionar. */
  tryIt: string;
}

const l = (idea: string, text: string, real: string, tryIt: string): ProjectLesson => ({ idea, text, real, tryIt });

/** A aula vem junto com o projeto ou, nos mais antigos, desta lista. */
export const lessonOf = (c: { id: string; lesson?: ProjectLesson }): ProjectLesson => c.lesson ?? PROJECT_LESSONS[c.id];

export const PROJECT_LESSONS: Record<string, ProjectLesson> = {
  ...SCENE_LESSONS,
  // Inicial
  'casa-chuva-varal': l(
    'Água conduz, e isso vira número',
    'A placa tem trilhas de metal que não se encostam. Uma gota faz a ponte entre elas e a corrente passa. Quanto mais água, menor a leitura: aqui, número baixo quer dizer molhado.',
    'O limpador automático de muitos carros usa outro truque: uma luz dentro do vidro, que se espalha quando há gotas do lado de fora.',
    'Suba e desça o limite no código. Com qual deles o alarme toca já na garoa?',
  ),
  'casa-luz-noite': l(
    'Um limite separa o dia da noite',
    'O sensor não sabe o que é noite. Ele só entrega um número que muda com a claridade. Quem decide é você, ao escolher o ponto em que o programa passa a dizer “escureceu”.',
    'Os postes da rua fazem isso com uma peça no alto, a fotocélula. Cada um acende por conta própria.',
    'Mude o limite para a luz acender mais cedo, ainda no fim da tarde.',
  ),
  'casa-campainha': l(
    'O dedo muda um campo elétrico',
    'O sensor de toque não tem parte que se mexe. O corpo guarda um pouco de carga elétrica, e o dedo por perto muda a carga da plaquinha. O módulo transforma isso em sim ou não.',
    'A tela do celular funciona assim, com uma grade de pontos sensíveis embaixo do vidro.',
    'Troque o número dentro de tone por 400 e depois por 3000. Qual som chama mais atenção?',
  ),
  'casa-porta-aberta': l(
    'Uma chave que o ímã fecha',
    'Dentro da peça há duas lâminas finas de metal. O ímã preso na porta faz uma encostar na outra. Porta fechada, ímã perto, lâminas juntas: LOW. Porta aberta, elas se soltam: HIGH.',
    'Alarmes de casa e notebooks que apagam a tela ao fechar usam um ímã do mesmo jeito.',
    'Inverta o programa para a luz acender com a porta fechada. Em que situação isso seria útil?',
  ),
  'casa-goteira': l(
    'Seco não é zero',
    'Quem começa espera que o sensor leia zero quando nada acontece. Este lê quase o máximo quando está seco, e cai com a água. Antes de escrever o código, veja sempre o valor de repouso.',
    'Existem sensores de vazamento prontos, vendidos para pôr embaixo da máquina de lavar e do filtro.',
    'Descubra o menor pingo que o seu limite percebe: vá baixando a água na placa e veja quando o alarme para.',
  ),
  'casa-vaso': l(
    'A terra úmida deixa a corrente passar',
    'A água da terra leva sais dissolvidos, e eles conduzem eletricidade. Terra seca segura a corrente. O módulo mede essa diferença, e aqui terra seca dá número maior.',
    'Plantações grandes têm sensores enterrados em vários pontos, para regar só o pedaço que precisa.',
    'Um cacto quer terra bem mais seca. Que limite você usaria para ele?',
  ),
  'casa-tv-esquecida': l(
    'Aparelho ligado puxa corrente',
    'O sensor de corrente fica no caminho do fio e mede o campo magnético em volta dele. Como a corrente pode ir para os dois lados, o ponto sem corrente fica no meio da escala, perto de 512, e não em zero.',
    'O medidor digital da rua mede a corrente e a tensão da casa inteira. Da multiplicação das duas sai a conta de luz.',
    'Um carregador de celular puxa bem menos que a TV. Baixe o limite e veja até onde o sensor ainda separa ligado de desligado.',
  ),
  'casa-bicicleta': l(
    'A gravidade fecha o contato',
    'Uma peça solta dentro do sensor rola conforme a posição dele. Em pé, os contatos ficam de um jeito. Tombado, ficam de outro. É mecânica pura transformada em sinal elétrico.',
    'Aquecedores portáteis têm um sensor assim, que os desliga quando caem no tapete.',
    'Troque o som por um LED piscando com delay e veja qual chama mais atenção de longe.',
  ),
  'casa-lixeira-cheia': l(
    'Medir o vazio para saber do cheio',
    'Pôr um sensor dentro do lixo seria um problema. Da tampa ele mede o espaço que sobra. Pouco espaço quer dizer lixeira cheia. Muitas medidas são feitas assim, pela conta inversa.',
    'Algumas cidades têm lixeiras que avisam o caminhão, e ele só passa nas que estão cheias.',
    'Faça o aviso acender com a lixeira pela metade. O limite sobe ou desce?',
  ),
  'casa-painel': l(
    'Dividir a tensão para poder medir',
    'A entrada do Arduino aguenta até 5 V, e o painel passa de 18 V. Dois resistores em série repartem a tensão e entregam só um quinto dela. Você mede o pedaço e calcula o todo.',
    'O aplicativo dos sistemas solares mostra a tensão de cada fileira de painéis. É assim que se descobre uma placa suja ou quebrada.',
    'Calcule a leitura para 10 V: divida por 5, depois por 5 V, e multiplique por 1023. Confira na bancada.',
  ),
  'casa-som-alto': l(
    'O som balança em volta do meio',
    'O microfone transforma o vaivém do ar em tensão. O silêncio fica no meio da escala, perto de 512, e o barulho afasta a leitura desse ponto. Por isso o limite é um número alto.',
    'Aparelhos que medem decibéis em fábricas e shows partem da mesma ideia, com um microfone calibrado.',
    'Ache um limite que ignore a conversa e pegue a TV alta.',
  ),
  'casa-quarto-frio': l(
    'Do grau ao número do Arduino',
    'O LM35 dá 10 mV por grau: 20 °C são 0,2 V. A entrada divide 5 V em 1023 degraus, e cada grau vale cerca de 2 deles. Com essa conta, qualquer temperatura vira limite.',
    'Em maternidades, a incubadora mede a temperatura o tempo todo e avisa por tão pouco quanto meio grau.',
    'Calcule o limite para 18 °C e teste. Ele fica acima ou abaixo de 41?',
  ),
  'casa-sol-forte': l(
    'A mesma peça, outra pergunta',
    'Você já usou luz para saber se é noite. Aqui interessa a outra ponta da escala: o sol a pino. A peça é a mesma. O que muda é o limite e o lado da comparação.',
    'Óculos que escurecem na rua reagem ao sol sem eletrônica nenhuma: a lente tem uma substância que muda com a luz ultravioleta.',
    'Junte as duas ideias: acenda o LED amarelo no sol forte e o branco à noite.',
  ),
  'casa-casinha-quente': l(
    'O lugar faz parte da medida',
    'O sensor só conhece o ar que toca nele. O mesmo termômetro dá um valor na sala e outro na casinha, e os dois estão certos. Escolher o lugar é tão importante quanto escolher a peça.',
    'Estações de meteorologia deixam o termômetro na sombra, em uma caixa branca com ventilação, para o sol não o enganar.',
    'Na tela do cenário, mude o sensor para outro lugar da casa e veja o teste falhar. Leia o motivo.',
  ),
  'casa-luz-garagem': l(
    'Calor que se move',
    'Toda pessoa emite calor em forma de infravermelho. O sensor de presença tem duas janelas sensíveis e percebe quando esse calor passa de uma para a outra. Quem fica parado some para ele.',
    'Corredores de prédio acendem a luz assim. É por isso que ela apaga quando você fica quieto esperando o elevador.',
    'A luz apaga assim que você para. O que você guardaria no programa para ela esperar um pouco?',
  ),
  'casa-carro-em-casa': l(
    'Sentir um ímã sem encostar',
    'Um ímã perto do sensor Hall empurra para o lado a corrente que passa dentro dele, e isso cria uma pequena tensão. Não há contato nem desgaste, mesmo com poeira e óleo por perto.',
    'O carro usa sensores Hall para saber a velocidade das rodas e a posição do motor.',
    'Faça a luz mostrar o contrário: vaga livre. Em qual das duas formas a falta de energia engana menos?',
  ),
  'casa-tonel-cheio': l(
    'Nem todo sensor sobe em linha reta',
    'De 10% para 30% de água a leitura sobe muito. De 70% para 90% ela sobe pouco. Isso é comum. Em vez de calcular na regra de três, meça o valor no ponto que interessa.',
    'O marcador de combustível do carro também tem tabela: o tanque é torto, e metade da altura não é metade do volume.',
    'Anote a leitura a cada 10% de água e desenhe os pontos no papel. Que forma aparece?',
  ),
  'casa-ventania': l(
    'Medir pelo efeito',
    'Nenhuma peça da lista mede vento. Mas o vento balança o poste, e isso dá para sentir. Quando falta o sensor direto, procure o que a coisa provoca em volta.',
    'Pontes e prédios altos têm sensores que acompanham o balanço para avisar quando o vento passa do seguro.',
    'Em que outro lugar da casa este mesmo sensor contaria algo útil?',
  ),
  'casa-chamar-ajuda': l(
    'Entrada que descansa em HIGH',
    'O módulo do botão tem um resistor que segura o pino em HIGH. Apertar liga o pino ao GND, e ele vai a LOW. Parece ao contrário, mas é o jeito mais comum, porque o pino nunca fica solto no ar.',
    'Hospitais têm esse botão em todo leito. Alguns avisam até se o fio for arrancado da parede.',
    'Faça o som intermitente, com meio segundo ligado e meio desligado, enquanto o botão estiver apertado.',
  ),
  'casa-caixa-cheia': l(
    'Avisar antes de transbordar',
    'O sensor lê o quanto está mergulhado. O alarme em 90%, e não em 100%, deixa tempo para alguém agir. Todo limite de aviso precisa dessa folga.',
    'A boia da caixa d’água faz o mesmo sem eletricidade: ela sobe e fecha a entrada.',
    'Mude para avisar em 70% e pense: aviso cedo demais também deixa de ser ouvido?',
  ),
  'casa-choro-bebe': l(
    'Levar um aviso para outro cômodo',
    'O sensor fica em um lugar e a saída em outro. O programa é o fio que liga os dois. Separar onde se sente de onde se avisa é o que torna uma casa automática útil.',
    'A babá eletrônica leva o som inteiro. A sua leva só o que importa: chorou ou não.',
    'Ponha também o alarme sonoro com uma nota baixa e decida qual aviso você preferiria de noite.',
  ),
  'casa-geladeira': l(
    'Usar um sensor para outra coisa',
    'Quem mede luz também descobre se uma porta está aberta, desde que o lado de dentro seja escuro. Pense no que muda quando a coisa acontece, e a peça certa aparece.',
    'A luz da própria geladeira acende por um botão que a porta aperta quando fecha.',
    'Imagine a geladeira aberta em uma cozinha totalmente escura. O que o seu programa faria?',
  ),
  'casa-correio': l(
    'Cortar um feixe de luz',
    'De um lado há uma luz infravermelha, do outro um receptor. A carta entra no meio e corta o caminho. Nada encosta nela, e até um envelope fino funciona.',
    'As impressoras percebem a folha assim, e a porta do elevador usa a mesma ideia para não fechar em cima de você.',
    'Troque a luz fixa por uma que pisca, para chamar mais atenção de quem passa.',
  ),
  'casa-pote-vazio': l(
    'O limite do outro lado',
    'Na caixa d’água o problema era ter demais. Aqui é ter de menos. O sensor e a peça são iguais, e só o sinal da comparação vira: de maior para menor.',
    'Cafeteiras automáticas param e pedem água do mesmo jeito.',
    'Faça dois avisos no mesmo pote: amarelo quando está acabando e vermelho quando acabou.',
  ),
  'casa-remedios': l(
    'Um sinal simples para um perigo sério',
    'O programa tem só duas saídas possíveis, e isso é uma vantagem. Quanto mais simples um aviso de segurança, menos jeitos ele tem de falhar.',
    'Farmácias de hospital registram cada abertura de gaveta, com hora e nome.',
    'Se o fio do sensor soltar, o alarme toca ou fica mudo? Teste tirando o fio na bancada.',
  ),
  'casa-fogo-aceso': l(
    'Ver a luz que o olho não vê',
    'Fogo emite luz visível e muito infravermelho. O sensor procura essa parte invisível. O sol também emite, então ele deve apontar para o fogão, e não para a janela.',
    'Aquecedores a gás conferem se a chama está acesa e, se ela some, fecham o gás.',
    'Meça a leitura com fogo fraco e com fogo forte. O seu limite pega os dois?',
  ),
  'casa-fumaca': l(
    'Um sensor que precisa esquentar',
    'O MQ-2 tem um aquecedor dentro. O material quente reage com o gás e muda de resistência. Na peça real, espere alguns minutos depois de ligar para confiar no número.',
    'Detectores de fumaça de teto costumam usar luz: a fumaça entra em uma câmara escura e espalha um feixe.',
    'Bife na chapa faz um pouco de fumaça. Ache um limite que não toque todo almoço.',
  ),
  'casa-vidro': l(
    'O material leva a pancada até o sensor',
    'Uma batida viaja pelo vidro e pela madeira muito melhor que pelo ar. Colado na janela, o sensor sente a pancada e não ouve a conversa.',
    'Vitrines têm sensores parecidos, que disparam antes de o vidro terminar de quebrar.',
    'Troque o lugar do sensor para a parede da sala. O que ele deixa de perceber?',
  ),
  'casa-geladeira-quente': l(
    'Números pequenos também servem',
    'A 10 °C o LM35 dá só 0,1 V, e a leitura fica perto de 20. Cada passo do Arduino vale meio grau. Para uma geladeira basta. Para medir décimos seria preciso outro sensor.',
    'Postos de vacina têm termômetros que registram a temperatura o dia todo, porque poucos graus estragam as doses.',
    'O DS18B20 é outro termômetro da biblioteca. Leia a aula dele e compare com o LM35.',
  ),
  'casa-travesseiro': l(
    'Avisar por outro sentido',
    'Luz e som não chegam a todo mundo. Um motor com um peso torto no eixo treme quando gira, e o corpo sente. Trocar a saída muda quem pode usar o projeto.',
    'O celular no silencioso faz exatamente isso, com um motor menor que uma moeda.',
    'Faça o motor tremer em dois pulsos curtos. É mais fácil de reconhecer?',
  ),
  'casa-ar-parado': l(
    'Do aviso para a ação',
    'Até aqui a casa só avisava. Agora ela resolve: mede o ar e liga o ventilador. Quando a saída muda aquilo que o sensor mede, o sistema se corrige sozinho.',
    'Escolas instalaram medidores de gás carbônico para saber a hora de abrir a janela.',
    'Observe perto do limite: o ventilador fica ligando e desligando? O módulo Programas com memória resolve isso.',
  ),
  'casa-escapamento': l(
    'O perigo que não tem cheiro',
    'O monóxido de carbono sai de motores e aquecedores, e ninguém o sente. O sensor existe porque o corpo não avisa. Aqui você aprende o princípio. Para a vida real, use um detector certificado.',
    'Em muitos países o detector de monóxido é obrigatório em casas com aquecedor a gás.',
    'O alarme fica na sala. Por que não na garagem, junto do sensor?',
  ),
  'casa-piscina': l(
    'Falso alarme também custa',
    'O sensor de presença percebe pessoas e bichos. Em volta da piscina, é melhor um alarme a mais que um a menos. Em outro projeto, a escolha poderia ser a contrária.',
    'Piscinas públicas somam cerca, alarme e salva-vidas. Um sensor nunca substitui um adulto olhando.',
    'O que você acrescentaria para o alarme não tocar quando os adultos estão nadando?',
  ),
  'casa-terra-encharcada': l(
    'Demais também faz mal',
    'Raízes precisam de ar, e terra encharcada as sufoca. É o mesmo sensor da planta com sede, com o limite na outra ponta da escala.',
    'Campos de futebol têm canos embaixo da grama para escoar a chuva forte.',
    'Junte os dois avisos: um LED para terra seca e outro para terra encharcada.',
  ),

  // Médio
  'casa-quadro-quente': l(
    'Relé: um dedo elétrico',
    'O pino do Arduino é fraco demais para uma casa. O relé usa essa força pequena para mover um contato que liga e desliga a corrente grande. Os dois lados nem se encostam.',
    'Aquele clique ao ligar a seta de muitos carros é um relé. Mexer com a rede elétrica de verdade é trabalho de eletricista.',
    'Tire a linha que põe o relé em HIGH no setup e veja o que acontece ao ligar a placa.',
  ),
  'casa-rega-horta': l(
    'Fechar o ciclo',
    'A terra seca liga a água, a água molha a terra e a terra úmida desliga a água. O resultado volta para o começo. Isso se chama malha fechada e é o coração da automação.',
    'O ferro de passar faz o mesmo com calor: esquenta, desliga, esfria e liga de novo.',
    'O que aconteceria com a horta se o sensor saísse da terra?',
  ),
  'casa-ventilador': l(
    'Dois limites em vez de um',
    'Com um limite só, a temperatura fica dançando em volta dele e o ventilador liga e desliga sem parar. Com um para ligar e outro para desligar, ele decide e sossega. O nome disso é histerese.',
    'Geladeira e ar-condicionado trabalham assim, para o motor não partir a cada minuto.',
    'Aproxime os dois limites, 27 e 26, e veja quantas vezes ele troca.',
  ),
  'casa-luz-presenca': l(
    'Contar tempo sem parar o programa',
    'delay faz a placa dormir, e dormindo ela não vê ninguém passar. Com millis() você anota a hora do último movimento e compara com a hora de agora, sem parar de olhar.',
    'A luz de dentro do carro espera uns segundos depois que a porta fecha.',
    'Escreva a versão com delay(3000) e passe duas vezes seguidas na frente do sensor. O que muda?',
  ),
  'casa-bomba': l(
    'Encher de uma vez',
    'Bomba sofre mais ao partir do que ao funcionar. Ligar em 30% e parar em 85% faz ela trabalhar poucas vezes, por mais tempo. No meio, o programa não manda nada e a bomba continua.',
    'A caixa de prédios altos funciona assim, com uma boia embaixo e outra em cima.',
    'Se o poço secar, esta bomba roda para sempre. Que limite de tempo você colocaria?',
  ),
  'casa-lavadora': l(
    'Perceber que algo terminou',
    'Fim não é um sinal, é a falta dele. A máquina para de tremer por instantes entre uma etapa e outra. Só o silêncio que dura é o fim de verdade.',
    'O carro usa a mesma ideia para desligar os faróis: espera um tempo depois que tudo parou.',
    'Diminua a espera para meio segundo. Em que momento ele avisa errado?',
  ),
  'casa-aquario': l(
    'Uma faixa boa no meio',
    'Peixe tropical quer nem frio nem quente. Dois limites criam três regiões, e cada uma pede uma ação. São duas perguntas separadas, não um “se, senão”.',
    'Estufas de plantas seguem faixas para temperatura, umidade e luz ao mesmo tempo.',
    'Acrescente um LED verde que acende só quando a água está na faixa boa.',
  ),
  'casa-luz-quintal': l(
    'E: as duas coisas ao mesmo tempo',
    'De dia não precisa de luz. À noite, sem ninguém, também não. O E só dá verdadeiro quando os dois lados são verdadeiros, e a luz acende na hora certa.',
    'Refletores com sensor vendidos em loja têm dois ajustes: um para a luz e outro para o tempo.',
    'Troque o E por OU e descreva quando ela passa a acender.',
  ),
  'casa-vaga': l(
    'Dividir uma medida em faixas',
    'Dois limites cortam a distância em três pedaços. A ordem das perguntas importa: comece pelo mais perto, porque quem está a 10 cm também está a menos de 40.',
    'O apito do sensor de ré acelera do mesmo jeito, conforme o carro se aproxima.',
    'Faça o vermelho piscar quando faltarem menos de 12 cm.',
  ),
  'casa-luz-regulavel': l(
    'Meia luz com um pino que só liga e desliga',
    'O pino pisca centenas de vezes por segundo, rápido demais para o olho. Quanto mais tempo aceso em cada piscada, mais claro parece. Isso é PWM. A leitura vai até 1023 e a saída até 255, por isso dividir por 4.',
    'A tela do celular costuma ajustar o brilho assim.',
    'Filme o LED real em câmera lenta com o celular, se tiver um. Dá para ver as piscadas.',
  ),
  'casa-ventilador-velocidades': l(
    'Força em degraus',
    'O mesmo PWM que regula a luz regula o motor: com menos tempo ligado, ele gira mais devagar. Com força pequena demais ele zumbe e não sai do lugar.',
    'A ventoinha do computador acelera sozinha quando o processador esquenta.',
    'Procure o menor valor de analogWrite que ainda faz o ventilador girar.',
  ),
  'casa-abajur-toque': l(
    'O instante do toque',
    'Um dedo encostado dura muitas voltas do programa. Se cada volta trocasse a luz, ela piscaria feito louca. O que interessa é a passagem de solto para encostado, e para vê-la é preciso lembrar da volta anterior.',
    'O botão de ligar da TV funciona assim: segurar não faz a TV ficar ligando e desligando.',
    'Tire a comparação com o antes e segure o dedo. Conte quantas vezes a luz troca.',
  ),
  'casa-cafe': l(
    'O amanhecer é um acontecimento',
    '“Está claro” dura o dia todo. “Clareou” acontece uma vez. Comparar a leitura de agora com a anterior transforma um estado em um acontecimento, e o café passa uma vez só.',
    'O despertador do celular também dispara na passagem do minuto, e não durante a hora inteira.',
    'E se uma nuvem escurecer a janela às dez da manhã? Pense em como não passar outro café.',
  ),
  'casa-comedouro': l(
    'O tempo manda, não o dedo',
    'O aperto só dá a partida. Quem define a porção são os 2 segundos. Assim uma criança segurando o botão não esvazia o pote de ração.',
    'O servo tem um motor, engrenagens e um sensor de posição dentro. Ele se corrige sozinho até chegar ao ângulo pedido.',
    'Faça o comedouro recusar outro aperto antes de 5 segundos.',
  ),
  'casa-exaustor': l(
    'Responder na medida do problema',
    'Em vez de ligar ou desligar, a força acompanha a fumaça. map faz a regra de três entre duas escalas, e constrain segura o resultado dentro do que a saída aceita.',
    'A direção do carro fica mais leve ou mais firme conforme a velocidade, em uma conta parecida.',
    'Tire o constrain e ponha fumaça em 100%. O que acontece com a força?',
  ),
  'casa-rega-noturna': l(
    'Precisar e poder',
    'A terra seca diz que a horta precisa. A noite diz que pode. Regar no sol forte desperdiça água, que evapora antes de chegar à raiz. Muitas máquinas separam essas duas perguntas.',
    'Irrigação de fazenda roda de madrugada, quando há menos vento, menos sol e energia mais barata.',
    'Acrescente um LED amarelo que avisa: a horta precisa, mas está esperando a noite.',
  ),
  'casa-rega-chuva': l(
    'A palavra NÃO no programa',
    'O ponto de exclamação inverte a resposta: !chovendo é verdadeiro quando não chove. Com E e NÃO você escreve quase toda regra do dia a dia.',
    'Jardins públicos têm sensor de chuva para não passar a vergonha de regar no meio do temporal.',
    'Escreva a frase inteira em português antes de programar. Depois troque cada palavra por código.',
  ),
  'casa-campainha-pisca': l(
    'Piscar sem delay',
    'Divida millis() por 200 e veja se o resultado é par ou ímpar: ele troca a cada 200 ms. A luz pisca e o programa continua livre para sentir outro toque.',
    'Casas de pessoas surdas usam luz que pisca na campainha, no telefone e no alarme de incêndio.',
    'Troque 200 por 80 e por 500. Qual ritmo parece urgente?',
  ),
  'casa-luz-bebe': l(
    'Pouca luz é uma escolha',
    'analogWrite com 60, de um máximo de 255, dá luz para enxergar sem acordar ninguém de vez. O tempo de 3 segundos evita que o abajur pisque entre um soluço e outro.',
    'Corredores de hospital têm luz fraca perto do chão pelo mesmo motivo.',
    'Faça a luz apagar aos poucos, diminuindo o valor a cada volta.',
  ),
  'casa-tonel': l(
    'Dois sensores, uma tampa',
    'Chover não basta: precisa caber. O programa decide a cada volta com as duas respostas. Quando o tonel enche no meio da chuva, a tampa fecha sem ninguém pedir.',
    'Casas com cisterna descartam os primeiros litros da chuva, que lavam a sujeira do telhado.',
    'Junte essa ideia: só abra a tampa depois de 2 segundos de chuva.',
  ),
  'casa-geladeira-paciente': l(
    'Quanto tempo faz?',
    'Guarde a hora toda vez que a porta estiver fechada. Com ela aberta, essa hora para de mudar, e a diferença até agora diz há quanto tempo está assim.',
    'O carro espera alguns segundos antes de apitar o cinto, para dar tempo de você o prender.',
    'Aumente a frequência do som conforme o tempo passa.',
  ),
  'casa-correio-cheio': l(
    'Contar acontecimentos',
    'Contar exige duas coisas: perceber só o começo de cada passagem e guardar o total em uma variável. Zerar é outra ação, com outro botão.',
    'Fábricas contam garrafas e caixas com um feixe de luz na esteira.',
    'Acenda o LED verde com uma carta e o amarelo com três.',
  ),
  'casa-termostato': l(
    'O limite também pode ser uma entrada',
    'Até aqui o limite estava escrito no programa. Agora quem mora na casa o escolhe em um controle. O programa compara duas leituras, depois de pôr as duas na mesma unidade.',
    'O termostato da parede e o botão da geladeira são isso: você marca, e a máquina persegue o valor.',
    'Faça o controle ir de 22 a 26 °C. O ajuste fica mais fino?',
  ),
  'casa-lixeira-maos': l(
    'Abrir já, fechar com calma',
    'A tampa abre assim que você chega e espera para fechar. Reagir rápido em um sentido e devagar no outro deixa a máquina agradável, porque ela não fecha na sua mão.',
    'As portas de supermercado abrem na hora e esperam uns segundos vazias antes de fechar.',
    'Se alguém ficar conversando na frente dela, a tampa fica aberta. Como você limitaria isso?',
  ),
  'casa-tomada-economica': l(
    'O gasto de quem parece desligado',
    'Muitos aparelhos continuam puxando um pouco de energia à espera do controle remoto. Cortar na tomada zera esse gasto. O tempo de espera evita desligar com alguém quieto no sofá.',
    'Hotéis cortam a energia do quarto quando o hóspede tira o cartão da parede.',
    'Dois segundos servem para o teste. Quanto você usaria em uma sala de verdade?',
  ),
  'casa-bomba-sol': l(
    'Só gastar quando há',
    'O sol muda o tempo todo, e o motor precisa de força firme para partir. Com 15 V para ligar e 11 V para desligar, uma nuvem passageira não vira um liga e desliga que estraga a bomba.',
    'Em lugares sem rede elétrica, bombas solares enchem o reservatório de dia para usar a água à noite. O tanque vira a bateria.',
    'Junte o nível da caixa: com ela cheia, a bomba não precisa ligar mesmo com sol.',
  ),
  'casa-estender': l(
    'Traduzir uma frase em condição',
    '“Dá para estender quando há sol e não chove.” A frase já tem o E e o NÃO. Escrever a regra em português primeiro evita metade dos erros.',
    'Aplicativos de tempo misturam várias medidas para dizer coisas simples, como “leve guarda-chuva”.',
    'Acrescente o vento: roupa leve não vai ao varal na ventania.',
  ),
  'casa-poste': l(
    'Três estados em uma lâmpada',
    'Nem tudo é ligado ou desligado. Apagada, fraca e forte são três respostas para duas perguntas. Monte uma tabela com as combinações antes de escrever o código.',
    'Algumas estradas e ciclovias têm postes que ficam fracos e clareiam quando alguém se aproxima.',
    'Faça a passagem de fraco para forte ser suave, somando aos poucos.',
  ),
  'casa-dois-avisos': l(
    'Avisar antes de proibir',
    'O amarelo dá a chance de corrigir antes do vermelho. Dar nome às faixas, como medio e alto, garante que só uma luz acenda por vez.',
    'Hospitais e bibliotecas têm um painel em forma de orelha que muda de cor com o barulho.',
    'Deixe o vermelho aceso por 2 segundos depois do pico, para dar tempo de todos verem.',
  ),
  'casa-rega-tonel': l(
    'A condição de segurança',
    'Uma pergunta pede a ação e a outra dá a permissão. Sem permissão, nada liga. Este tipo de trava protege a máquina até dos erros do resto do programa.',
    'O micro-ondas não liga com a porta aberta, por mais que você aperte o botão. É a mesma trava.',
    'Acenda o vermelho quando a horta tem sede e o tonel está vazio. É hora de alguém ajudar.',
  ),
  'casa-portao-botao': l(
    'Lembrar do próprio estado',
    'O botão é igual para abrir e para fechar. Quem sabe a diferença é a variável aberto. O programa guarda como está o mundo e, a cada aperto, faz o contrário.',
    'O controle de garagem costuma ter um botão só, pelo mesmo motivo.',
    'Se faltar energia, a variável volta para o começo. O portão pode estar aberto. Que sensor contaria a verdade?',
  ),
  'casa-cafe-botao': l(
    'Um pulso com duração certa',
    'Você aperta por um instante, e a saída fica ligada pelo tempo combinado. O programa guarda a hora da partida e compara. Se ninguém voltar, desliga do mesmo jeito.',
    'O micro-ondas e o secador de mãos trabalham assim. Desligar sozinho evita muito incêndio.',
    'Faça um segundo aperto cancelar o café.',
  ),
  'casa-bicicleta-esbarrao': l(
    'Exigir que o sinal dure',
    'Um esbarrão dura pouco, e um roubo dura mais. Contar o tempo separa os dois sem trocar de sensor. É trocar um pouco de rapidez por muita certeza.',
    'O alarme do carro também tolera uma pancada leve antes de disparar.',
    'Diminua para 0,3 segundo e aumente para 3. O que cada escolha deixa passar?',
  ),
  'casa-calha-regulada': l(
    'Servo com paradas no meio',
    'O servo vai a qualquer ângulo, e não só aos extremos. Aqui três faixas de chuva viram três posições. Poucas posições deixam o movimento calmo e fácil de conferir.',
    'Comportas de represa abrem em etapas, conforme a água que chega.',
    'Use map para a abertura acompanhar a chuva sem degraus. Qual das duas versões você prefere ver funcionando?',
  ),
  'casa-registro': l(
    'Falha que fica travada',
    'O piso seca, mas o cano continua quebrado. Se a água voltasse sozinha, o vazamento voltaria junto. Certos problemas devem parar tudo e esperar uma pessoa.',
    'Elevadores e máquinas de fábrica param em falha e só voltam depois que alguém libera.',
    'Faça a luz vermelha ficar acesa enquanto o registro estiver fechado, mesmo com o alarme já calado.',
  ),

  // Difícil
  'casa-toldo-varal': l(
    'Desconfiar da boa notícia',
    'A chuva fina para e volta. Fechar é urgente, abrir não é. Cada gota renova a hora anotada, e o toldo só abre quando ela fica velha.',
    'O limpador do carro dá mais uma passada depois que você o desliga, para limpar o resto.',
    'Mude a espera para 1 segundo e invente uma chuva que engane o toldo.',
  ),
  'casa-persiana': l(
    'De uma escala para outra',
    'A luz vai de 100 a 900, ao contrário, e o servo vai de 0 a 180. map cuida da troca, inclusive quando uma escala desce enquanto a outra sobe. constrain cuida do que passa da ponta.',
    'Prédios modernos movem persianas ao longo do dia para gastar menos com ar-condicionado.',
    'Faça a persiana mexer só quando a mudança passar de 10 graus, para o motor descansar.',
  ),
  'casa-alarme': l(
    'Armado, disparado, em paz',
    'O programa tem estados, e o mesmo acontecimento vale coisas diferentes em cada um. Porta aberta em paz não é nada. Porta aberta com o alarme armado dispara, e fechar a porta não o cala.',
    'Todo alarme comercial tem esses mesmos estados, com mais sensores em volta.',
    'Desenhe três círculos com os estados e setas com o que leva de um ao outro. Compare com o código.',
  ),
  'casa-gas': l(
    'Resposta em níveis e trava',
    'Pouco gás pede ventilação. Muito gás pede tudo ao mesmo tempo, e a válvula travada até alguém conferir. O programa sobe sozinho de nível, mas só uma pessoa libera a volta.',
    'Na vida real, com cheiro de gás, não acenda nem apague luz: abra as janelas, saia e chame ajuda.',
    'Por que o botão não deve destravar enquanto o gás ainda está alto? Teste apertando nessa hora.',
  ),
  'casa-portao': l(
    'A segurança fala por último',
    'O botão dá a ordem, mas a presença vem depois no programa e pode mudá-la. Quando duas regras escrevem na mesma saída, vale a última. Ponha ali a que protege.',
    'Portões de verdade têm fotocélula e um limite de força no motor, porque um sensor só pode falhar.',
    'Troque a ordem das duas partes do código e veja em que situação o portão passa a errar.',
  ),
  'casa-fogao-esquecido': l(
    'Cruzar duas histórias',
    'Fogo aceso é normal. Cozinha vazia também. As duas coisas juntas, por tempo demais, são perigo. O programa guarda a hora em que viu alguém e mede a ausência.',
    'Há fogões que se apagam quando ninguém aparece por alguns minutos, feitos para quem tem problema de memória.',
    'Faça um aviso curto na metade do tempo, antes de fechar o gás.',
  ),
  'casa-fechadura': l(
    'Contagem que esquece',
    'Três toques só valem juntos. Se um demora, a conta volta ao zero. Sem isso, um toque de manhã, outro à tarde e outro à noite abririam a porta.',
    'O caixa eletrônico também desiste se você demora para digitar.',
    'Exija quatro toques e diminua o tempo. Em que ponto fica difícil até para você?',
  ),
  'casa-bebedouro': l(
    'Perceber que não funcionou',
    'O programa abre a água e espera o resultado. Se o nível não sobe em 3 segundos, algo falhou: faltou água ou o cano entupiu. Em vez de insistir, ele para e chama.',
    'Lavadoras mostram um código de erro quando a água não chega no tempo esperado.',
    'Tente de novo uma vez antes de acusar o erro.',
  ),
  'casa-segredo': l(
    'A ordem é a senha',
    'Os dois sensores são simples, e o segredo está na sequência e no prazo. O primeiro passo abre uma permissão que vence. O segundo só vale dentro dela.',
    'O código que chega por SMS também tem prazo curto e só serve depois da senha.',
    'Faça a permissão ser cancelada se alguém tocar na porta antes do botão.',
  ),
  'casa-viagem': l(
    'Dividir o tempo em turnos',
    'O tempo desde o começo, dividido pelo tamanho do turno, dá o número do turno. O resto por 2 diz de quem é a vez. Uma linha de conta substitui vários temporizadores.',
    'Tomadas para viagem fazem parecido e ainda sorteiam os horários.',
    'Use random para variar a duração, e a casa fica mais convincente.',
  ),
  'casa-alarme-saida': l(
    'Desenhar a máquina de estados',
    'Desligado, saindo, vigiando e disparado: quatro estados, um número guardado. Cada um tem suas luzes e suas portas de saída. O programa fica longo, mas cada pedaço é fácil.',
    'Semáforos, elevadores e robôs de competição são programados desse jeito.',
    'Acrescente um tempo de entrada: ao chegar, você tem 3 segundos para desarmar.',
  ),
  'casa-persiana-manual': l(
    'Automático que respeita você',
    'O sol muda a persiana só na passagem do claro para o escuro. Entre uma passagem e outra, a sua escolha vale. Automação que desfaz o que a pessoa acabou de fazer irrita.',
    'O ar do carro tem o modo automático, e ele para de mandar no que você ajusta à mão.',
    'Compare com um programa que olha só o sol, sem o antes. O que acontece com a sua escolha?',
  ),
  'casa-religador': l(
    'Dar uma segunda chance, não dez',
    'Uma queda pode ser passageira. Duas seguidas são defeito. O programa conta as quedas e trava na segunda, porque insistir em um defeito esquenta o fio.',
    'A rede da rua tem religadores: a luz pisca, volta e, se o galho ainda está no fio, desliga de vez.',
    'Faça a contagem esquecer uma queda depois de um tempo sem problemas.',
  ),
  'casa-garagem-respira': l(
    'Cada saída com o seu prazo',
    'O alarme para cedo, com o ar melhorando. O portão espera mais, até ter certeza. A mesma leitura alimenta duas decisões, cada uma com seu limite e sua pressa.',
    'Garagens de prédio ligam exaustores enormes quando o monóxido sobe.',
    'O que deve acontecer se alguém tentar fechar o portão com o ar ainda ruim?',
  ),
  'casa-despertar': l(
    'Transformar tempo em brilho',
    'O tempo desde o amanhecer, dividido por 16, vira um número de 0 a 255 em 4 segundos. Uma saída que cresce com o tempo se chama rampa e evita trancos.',
    'Trens de metrô arrancam em rampa. Sem ela, todo mundo cairia.',
    'O olho percebe mais a mudança no escuro. Tente uma rampa que começa bem devagar.',
  ),
  'casa-timer': l(
    'Empurrar o fim para a frente',
    'Em vez de contar para baixo, guarde a hora em que acaba. Cada toque soma 2 segundos a esse fim. O que falta é sempre fim menos agora.',
    'O botão de mais 30 segundos do micro-ondas funciona assim.',
    'Pisque o LED quando faltar menos de 1 segundo.',
  ),
  'casa-piscina-pausa': l(
    'Desligar com data para voltar',
    'Alarme desligado e esquecido é pior que nenhum. A pausa vence sozinha, e ninguém precisa lembrar de ligar de novo. A luz verde mostra que a proteção está suspensa.',
    'Sistemas de segurança de verdade têm o modo de teste, que também expira.',
    'Faça a luz verde piscar no último segundo da pausa.',
  ),
  'casa-portao-paciente': l(
    'Esperar o caminho ficar livre',
    'A contagem para fechar só anda com a passagem vazia. Com o carro embaixo, a hora anotada se renova e a espera recomeça do zero.',
    'A porta do elevador reabre e recomeça a contar cada vez que alguém entra.',
    'Se um carro estragar embaixo do portão, que aviso o morador deveria receber?',
  ),
  'casa-rega-pulsos': l(
    'Dar tempo para o efeito aparecer',
    'A água demora para descer até o sensor. Regar sem parar passa do ponto antes de a leitura mudar. Um pouco, uma pausa, uma nova medida: assim o sistema enxerga o que fez.',
    'Quem cozinha põe um pouco de sal, mexe, prova e só então põe mais.',
    'Mude o pulso para 0,5 segundo. Demora mais, mas para mais perto do alvo?',
  ),
  'casa-latido': l(
    'Só mudar de ideia com certeza',
    'O aviso tem uma opinião guardada. A leitura precisa discordar dela por 2 segundos seguidos para mudá-la. A mesma regra vale para acender e para apagar.',
    'Programas que reconhecem fala usam algo parecido para saber quando você terminou a frase.',
    'Use tempos diferentes: 2 segundos para acender e 5 para apagar.',
  ),
  'casa-hora-tela': l(
    'Somar pedaços de tempo',
    'Um cronômetro normal conta tudo. Este só anda quando a TV está ligada: a cada volta, soma o tempinho que passou se a corrente estiver lá. As pausas não entram na conta.',
    'O horímetro de tratores e geradores soma as horas de uso para marcar a revisão.',
    'Mostre no monitor serial quanto tempo ainda resta.',
  ),
  'casa-batida-secreta': l(
    'O intervalo carrega a mensagem',
    'Uma batida sozinha não diz nada. O tempo entre duas batidas diz. O programa mede cada pausa e confere se ela cai na janela certa, nem curta nem longa.',
    'O código Morse e o controle remoto da TV enviam tudo assim, com pulsos e pausas.',
    'Crie uma batida de três toques: uma pausa curta e outra longa.',
  ),
  'casa-rega-alternada': l(
    'O resto da divisão faz rodízio',
    'Cada anoitecer soma um na conta. O resto da divisão por 2 dá 1, 0, 1, 0, e a rega acontece noite sim, noite não. Com resto por 3, seria uma a cada três.',
    'Rodízio de carros, escalas de plantão e calendários usam a mesma conta.',
    'Se faltar luz, a contagem recomeça do zero. Em qual noite isso atrapalha?',
  ),
  'casa-choro-escala': l(
    'Aumentar o aviso aos poucos',
    'O programa guarda o começo do choro e o último som. A distância entre eles é a duração, e cada nível de aviso espera a sua. O silêncio curto, de quem respira, não apaga a história.',
    'Nos aviões, o aviso começa com uma luz, passa a um som e termina com uma voz.',
    'Acrescente um terceiro nível que toca na sala depois de 5 segundos.',
  ),
  'casa-disjuntor': l(
    'Quanto pior, menos espera',
    'Motor ligando puxa muito por um instante, e isso é normal. Fio sobrecarregado aguenta um pouco e depois derrete. Curto não pode esperar. Um limite de tempo para cada tamanho de problema resolve os três casos.',
    'O disjuntor do quadro tem duas partes: uma lâmina que entorta com o calor e um ímã que reage na hora ao curto.',
    'Crie um nível entre os dois: 4 A por meio segundo.',
  ),
  'casa-horta-completa': l(
    'Precisa e pode, cada um no seu canto',
    'A sede da horta tem memória, com um limite para começar e outro para parar. A permissão não tem: muda na hora com a chuva e o sol. Separadas, as duas ideias ficam simples.',
    'Controladores de irrigação de fazenda leem a previsão do tempo antes de abrir a água.',
    'Junte o tonel: sem água guardada, não adianta poder nem precisar.',
  ),
  'casa-boa-noite': l(
    'Uma sequência que não prende o programa',
    'Um único instante guardado comanda três ações. Cada uma pergunta quanto tempo passou desde o toque. Como não há delay, o segundo toque funciona até no meio da sequência.',
    'Cinema faz isso ao começar o filme: luz, cortina e som em ordem, com um botão.',
    'Ponha a fechadura da porta na sequência e pense no que o segundo toque deve fazer com ela.',
  ),
  'casa-hora-remedio': l(
    'Uma tarefa que se abre e se fecha',
    'Amanhecer abre a tarefa. O armário aberto a fecha. O alarme só pergunta se ela ainda está aberta e há quanto tempo. Avisar é fácil, e saber se foi feito é o que ajuda.',
    'Caixinhas eletrônicas de remédio avisam a família quando a tampa do dia não abriu.',
    'Abrir o armário não prova que ele tomou o remédio. Que outra pista ajudaria?',
  ),
  'casa-toldo-vento': l(
    'Quando duas regras brigam',
    'A chuva manda abrir, e o vento manda recolher. O programa precisa de uma ordem de importância. Roupa molhada seca de novo, e toldo quebrado não se conserta sozinho.',
    'Toldos elétricos de loja têm um sensor de vento que ganha de qualquer botão.',
    'Avise o morador quando a roupa ficar na chuva porque o vento não deixou abrir.',
  ),
  'casa-contar-pessoas': l(
    'A ordem mostra o sentido',
    'Cada sensor sozinho só diz que alguém passou. Porta e depois sala é entrada. Sala e depois porta é saída. O programa guarda quem disparou primeiro e esquece se o segundo demorar.',
    'O mouse e os motores com encoder usam dois sensores assim para saber para que lado giram.',
    'Duas pessoas entrando coladas contam como uma. Como você perceberia isso?',
  ),
  'casa-vazamento-escondido': l(
    'Comparar com você mesmo ontem',
    'Não há um nível certo para a caixa. O que denuncia o vazamento é a queda em uma hora em que ninguém usa água. O programa guarda uma foto do começo da noite e compara com ela.',
    'Companhias de água procuram vazamentos olhando o consumo da madrugada, quando ele deveria ser quase zero.',
    'Alguém levanta e bebe água à noite. Que tamanho de queda você aceitaria sem avisar?',
  ),
};
