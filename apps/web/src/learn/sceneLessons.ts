import type { ProjectLesson } from './projectLessons.js';

const l = (idea: string, text: string, real: string, tryIt: string): ProjectLesson => ({ idea, text, real, tryIt });

/** Aulas dos projetos da fazenda, do hospital, da cidade e da fábrica. */
export const SCENE_LESSONS: Record<string, ProjectLesson> = {
  'fazenda-cocho': l(
    'A leitura desce junto com a água',
    'A régua do sensor tem trilhas de metal, e a água as liga. Quanto mais trilha molhada, mais corrente passa e maior o número. O programa só precisa saber a partir de que número a sede vira problema.',
    'Bebedouros de criação têm uma boia que abre a água sozinha. O aviso eletrônico entra quando a boia emperra ou o cano entope.',
    'Suba o limite para 40%. O aviso chega mais cedo, mas quantas vezes por dia ele vai acender à toa?',
  ),
  'fazenda-raposa': l(
    'Ver o calor que se move',
    'Todo bicho quente emite infravermelho, uma luz que o olho não vê. O PIR compara duas regiões do que está à frente. Se o calor passa de uma para a outra, ele avisa. Parado, até um animal grande some para ele.',
    'As câmeras que fotografam onças na mata dormem quase o tempo todo. Um PIR as acorda quando algo passa.',
    'Troque o som contínuo por bipes curtos. Em qual dos dois você acordaria mais rápido?',
  ),
  'fazenda-estufa': l(
    'Responder na medida, sem ligar e desligar',
    'Muitos projetos têm só dois estados. Aqui a saída acompanha a entrada: um pouco mais quente, um pouco mais aberta. Isso se chama controle proporcional. map faz a regra de três, e constrain segura o resultado nas pontas.',
    'Estufas comerciais abrem o teto assim, com motores ligados a termômetros. Algumas usam só um cilindro de cera, que incha com o calor.',
    'Faça a janela chegar a 90° já aos 35 °C. O que muda no map?',
  ),
  'fazenda-espantalho': l(
    'Um vai e vem sem parar o programa',
    'agora % 600 é o resto da divisão do relógio por 600. Ele cresce de 0 a 599 e recomeça, para sempre. Metade desse ciclo manda o braço para um lado, e a outra metade para o outro. Com delay, o sensor ficaria cego durante a espera.',
    'Aeroportos espantam pássaros com sons, luzes e até robôs em forma de falcão. Eles variam o susto, porque os pássaros se acostumam.',
    'Faça o balanço ficar mais rápido enquanto os pássaros se mexem e mais lento no fim.',
  ),
  'fazenda-silo': l(
    'A proteção manda em todo o resto',
    'Encher entre dois limites é a parte fácil. A outra regra vigia a corrente: um motor travado não gira, mas continua puxando força, e isso vira calor. Meio segundo de tolerância perdoa o arranque, que também puxa muito.',
    'Motores industriais têm um relé térmico que faz esse papel. Depois que ele desarma, alguém precisa ir até lá e rearmar.',
    'Diminua a tolerância para 200 ms. O que acontece no arranque?',
  ),
  'fazenda-galinhas': l(
    'Fechar por condição, não por horário',
    'Um horário fixo não sabe o que está acontecendo. Este programa junta três informações: está escuro, quantas entraram e há quanto tempo espera. A porta só fecha quando a condição que importa é verdadeira.',
    'Existem portinholas automáticas à venda para galinheiros. Boa parte usa só luz ou horário, e a galinha atrasada fica de fora.',
    'E se uma galinha sair de novo? Pense em como dois feixes, um depois do outro, mostrariam o sentido da passagem.',
  ),
  'hospital-soro': l(
    'Avisar antes de acabar',
    'Um alarme em 0% chega tarde. O limite de 20% cria uma folga para alguém ouvir, vir e trocar o frasco. Escolher um limite é decidir quanto tempo você quer dar às pessoas.',
    'Bombas de infusão contam as gotas com um feixe de luz e apitam quando o gotejamento para. Um equipamento médico passa por muitos testes antes de chegar ao leito.',
    'Se cada 10% dura um minuto, que limite daria cinco minutos de folga?',
  ),
  'hospital-gel': l(
    'O relé que liga ao contrário',
    'O relé é uma chave movida por eletroímã: um sinal fraco comanda um aparelho forte. Neste módulo, LOW liga e HIGH desliga. Por isso o setup escreve HIGH logo no começo, e a bomba não dispara quando a placa acorda.',
    'Torneiras de shopping e secadores de mão usam um sensor infravermelho parecido com este.',
    'Limite a dose: faça a bomba parar depois de 1 segundo, mesmo com a mão ainda lá.',
  ),
  'hospital-vacinas': l(
    'Dois limites e um lugar seguro no meio',
    'Muitos alarmes vigiam um lado só. Aqui o perigo está nos dois, e o que é bom fica no meio. Em vez de tratar calor e frio separados, o programa pergunta há quanto tempo a leitura não está boa.',
    'A maior parte das vacinas viaja entre 2 e 8 °C da fábrica até o posto. Esse caminho se chama cadeia de frio, e cada geladeira tem a temperatura registrada.',
    'Mostre o motivo do alarme: um tom grave para frio demais e um agudo para quente demais.',
  ),
  'hospital-chamado': l(
    'Um pedido dura mais que o aperto',
    'O botão conta o que acontece agora. O pedido precisa durar até ser atendido. A variável chamando faz essa ponte: um sensor a acende e outro a apaga. Quem monta com fios chama isso de trava, ou memória de um bit.',
    'Em aviões, elevadores e hospitais, a luz de chamada fica acesa até alguém cancelar no local. Assim um pedido não se perde.',
    'Faça a luz piscar se o chamado passar de 5 segundos sem resposta.',
  ),
  'hospital-ambulancia': l(
    'Dois relógios no mesmo programa',
    'A cancela depende da ambulância. A luz e os bipes dependem do paciente. São histórias com começos e fins diferentes. Cada uma tem a própria memória, e o loop passa pelas duas centenas de vezes por segundo.',
    'Em algumas cidades, a ambulância avisa os semáforos por rádio, e eles abrem caminho antes de ela chegar.',
    'Acelere os bipes quando a ambulância entrar, para a equipe saber que falta pouco.',
  ),
  'hospital-isolamento': l(
    'Uma etapa de cada vez',
    'Parado, limpando, aberto. O programa está sempre em uma só etapa, e cada uma sabe quando passar para a próxima. Isso é uma máquina de estados. Situações proibidas, como abrir durante a limpeza, simplesmente não existem nela.',
    'Quartos de isolamento têm antecâmara, e o ar é puxado para dentro. As duas portas não abrem juntas. Submarinos e estações espaciais usam a mesma ideia.',
    'Desenhe as três etapas em um papel, com setas. Depois acrescente uma quarta: limpar também na saída.',
  ),
  'cidade-alagamento': l(
    'Medir onde o problema começa',
    'A água procura o ponto mais baixo. No bueiro ela sobe primeiro, e o aviso sai antes de a rua encher. O mesmo sensor na calçada só diria o que todos já estão vendo.',
    'Cidades que alagam têm réguas e sensores em rios e córregos. O aviso segue por sirene e por mensagem para os celulares da região.',
    'Use dois limites: amarelo com 30% e vermelho com 60%.',
  ),
  'cidade-trem': l(
    'O som anda mais rápido no aço',
    'O tremor viaja pelo aço a cerca de 5 mil metros por segundo, quinze vezes mais rápido que o som no ar. Preso ao trilho, o sensor percebe o trem muito antes de ele aparecer.',
    'Ferrovias costumam usar outro truque: o trem fecha um circuito elétrico entre os dois trilhos, e o sinal sabe que aquele trecho está ocupado.',
    'Faça o sino alternar entre dois tons, como nas passagens de nível.',
  ),
  'cidade-cancela': l(
    'Rápido para fechar, lento para abrir',
    'Um erro para cada lado tem peso diferente. Fechar à toa custa alguns segundos. Abrir cedo pode custar uma vida. Por isso a cancela desce no primeiro tremor e só sobe depois de um bom tempo de silêncio.',
    'Portas de elevador, freios de trem e sinais de trânsito seguem essa regra. Na dúvida, o sistema escolhe o lado mais seguro.',
    'E se o sensor quebrar e ficar mudo? Pense em como a cancela poderia descobrir isso.',
  ),
  'cidade-fonte': l(
    'Transformar uma coisa em outra',
    'O microfone entrega um número e o LED aceita um número. No meio está só o map, que troca uma escala pela outra. Com isso o som vira luz. Trocando as pontas, luz vira som, e calor vira movimento.',
    'Os grandes espetáculos de fontes combinam bombas, luzes e música. Muitos são programados antes, nota por nota.',
    'Inverta a escala: a luz cheia no silêncio, apagando com a música.',
  ),
  'cidade-semaforo': l(
    'Guardar o pedido e atender na hora certa',
    'O aperto pode chegar em um mau momento. O programa anota em pediu e segue o ciclo. Quando o verde já durou o bastante, ele consulta a anotação. Quem pede não precisa esperar com o dedo no botão.',
    'O primeiro semáforo elétrico é de mais de cem anos atrás. Os de hoje conversam entre si para o carro pegar uma sequência de verdes.',
    'Acrescente um bipe durante o vermelho, para quem não enxerga saber que pode atravessar.',
  ),
  'cidade-radar': l(
    'Velocidade é distância dividida por tempo',
    'Os dois sensores estão a uma distância fixa. Então o tempo entre eles já conta a velocidade: metade do tempo, o dobro dela. Com 2 metros em 0,6 segundo, o carro vai a 3,3 metros por segundo, ou 12 km/h.',
    'Muitos radares fixos usam laços de fio enterrados no asfalto. O metal do carro muda o campo magnético do laço, e o aparelho mede o tempo entre um laço e o outro.',
    'Mostre a velocidade na Serial: 7200 dividido pelo tempo em milissegundos dá km/h.',
  ),
  'fabrica-prensa': l(
    'Ligado é o normal, e o sensor desliga',
    'Na maioria dos projetos o sensor liga algo. Na segurança é o contrário: a máquina trabalha enquanto está tudo certo, e qualquer dúvida a faz parar.',
    'Prensas de verdade têm cortinas com dezenas de feixes, com dois circuitos que conferem um ao outro. Uma placa comum não pode fazer esse papel sozinha.',
    'Se o fio do sensor soltar, o que a prensa faz? Descubra tirando o fio na bancada.',
  ),
  'fabrica-etiqueta': l(
    'Claro devolve luz, escuro engole',
    'O sensor acende um infravermelho e mede quanto volta. A caixa clara reflete, a etiqueta preta absorve. É o mesmo sensor que segue a linha no chão, agora virado de lado para uma esteira.',
    'Fábricas conferem rótulos com câmeras, que leem até a data. O princípio de aprovar ou separar é o mesmo.',
    'E se a caixa for preta e a etiqueta branca? O que muda no programa?',
  ),
  'fabrica-lote': l(
    'Contar a chegada, não a presença',
    'O loop roda muitas vezes enquanto uma única peça corta o feixe. Se contasse a cada leitura, uma peça viraria dezenas. O programa guarda a leitura anterior e conta só a passagem de LOW para HIGH.',
    'Máquinas que enchem cartelas de comprimidos contam assim, com feixes de luz, várias unidades por segundo.',
    'Troque o 4 por uma constante no começo do código. Assim um lote de 6 muda em um lugar só.',
  ),
  'fabrica-partida': l(
    'O tempo também entra no map',
    'map não precisa de um sensor. Aqui ele recebe o tempo de toque e devolve a força do motor. O pino liga e desliga centenas de vezes por segundo, e a fração ligada é a força. Neste projeto, o módulo com hélice faz o papel do motor da esteira.',
    'Elevadores e trens do metrô aceleram em rampa, por conforto e para gastar menos as peças. O aparelho que faz isso nas fábricas se chama inversor de frequência.',
    'Faça também uma parada suave, de 1 segundo. Em que caso ela seria perigosa?',
  ),
  'fabrica-separador': l(
    'Contas com nome deixam o código curto',
    'empurrando e cheia não são sensores. São conclusões que o programa tira. Depois de calculadas, cada saída olha só para elas. Quando algo falha, você confere uma conclusão de cada vez.',
    'Centros de distribuição separam milhares de pacotes por hora com leitores e braços que empurram cada um para a rampa certa.',
    'Conte também as pequenas e acenda outra luz a cada dez.',
  ),
  'fabrica-motor': l(
    'Ouvir o defeito antes da quebra',
    'Um rolamento gasto primeiro treme, depois esquenta, e só então quebra. Cada sinal pede uma resposta: o tremor agenda o conserto, o calor para tudo. E, para religar, o motor precisa esfriar bem mais do que o ponto em que parou.',
    'Isso se chama manutenção preditiva. Turbinas, elevadores e trens têm sensores de vibração ligados o tempo todo.',
    'Some o tempo total de tremor do dia. Ele conta mais sobre o motor do que um tremor isolado.',
  ),
};
