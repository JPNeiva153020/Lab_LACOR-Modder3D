import { devicesOf } from '../lego/parts.js';
import type { AgentId, GuideContext, Topic } from './types.js';

// O que cada assistente sabe. As dicas vão da pista ao como fazer: a pessoa pensa antes de ver a resposta.

const lego = ({ snap }: GuideContext) => snap.tab === 'lego';
const bench = ({ snap }: GuideContext) => snap.tab === 'electronics';
const has = (c: GuideContext, device: string) => lego(c) && devicesOf(c.snap.lego).some((d) => d.startsWith(device));
const uses = (c: GuideContext, word: string) => lego(c) && c.snap.lego.code.includes(word);
const on = (test: boolean, score = 5) => (test ? score : 1);
const t = (agent: AgentId, id: string, ask: string, words: string, tips: Topic['tips'], when?: Topic['when']): Topic => ({ id, agent, ask, words, tips, ...(when && { when }) });
const cm = (mm: number) => `${(mm / 10).toFixed(1).replace('.', ',')} cm`;

export const TOPICS: Topic[] = [
  // Montagem
  t('montagem', 'm-comeco', 'Por onde eu começo a montar?', 'iniciar primeiro robo zero ideia nao sei', [
    'Antes das peças, responda: o que o robô precisa fazer? Andar, seguir linha, pegar algo? A resposta escolhe o resto.',
    'A ordem que funciona: motores e rodas, apoio, central, sensores e, só no fim, o que é especial, como braço ou garra.',
    'No painel, abra Montar peça por peça. Se for a primeira vez, use a estrutura pronta e mude uma parte. Do zero fica para o segundo robô.',
  ], (c) => on(lego(c) && !c.snap.lego.build?.extras?.length, 4)),
  t('montagem', 'm-manual', 'Como monto este robô na vida real?', 'manual passo bancada verdade fisico lista pecas imprimir', [
    'O sistema escreve o manual do robô que está na tela, com a lista de peças e um desenho por passo.',
    'Toque em Manual de montagem, no alto da tela. Dá para girar o desenho e também imprimir.',
  ], (c) => on(lego(c), 3)),
  t('montagem', 'm-firme', 'Como deixo a estrutura mais firme?', 'balanca mole frouxa torta quebra desmonta solta reforco triangulo forte', [
    'Segure o robô e torça de leve. Onde ele entorta primeiro?',
    'Uma peça presa por um ponto só gira. Presa por dois pontos, trava. E um triângulo não entorta nunca.',
    'Ponha uma viga atravessada entre as duas compridas, ou uma peça em L no canto que balança, com dois pinos em cada lado.',
  ], (c) => on(c.building, 4)),
  t('montagem', 'm-peso', 'Meu robô está pesado demais?', 'leve gramas massa diminuir lento', (c) => [
    `Hoje ele pesa ${Math.round(c.layout.grams)} g. Peso ajuda a roda a agarrar, mas gasta bateria e demora para parar. O que dele não faz falta?`,
    'Olhe as peças da caixa primeiro: contrapeso, chapas e placas grandes pesam mais do que vigas.',
    'Tire uma por vez e rode a pista. Se o tempo não piorar e nada balançar, ela não fazia falta.',
  ], (c) => on(lego(c) && c.layout.grams > 900, 6)),
  t('montagem', 'm-equilibrio', 'O robô está equilibrado?', 'centro massa tomba cai empina rampa', (c) => {
    const back = c.layout.comMm[2];
    return [
      `O centro do peso está ${cm(Math.abs(back))} ${back >= 0 ? 'atrás' : 'à frente'} do eixo das rodas e a ${cm(c.layout.comMm[1])} do chão. Para onde ele cai se você frear de repente?`,
      'O ideal é o peso ficar entre as rodas e a esfera, mais perto das rodas. E baixo: peso alto tomba na rampa.',
      'Para mudar, mexa primeiro na central, que é a mais pesada. Só use contrapeso se não der para mudar o lugar dela.',
    ];
  }, (c) => on(lego(c), 3)),
  t('montagem', 'm-roda', 'Que roda eu uso?', 'pneu tamanho grande pequena diametro aro', (c) => {
    const { wheel, motor } = c.layout.build;
    return [
      `A sua tem ${String(wheel.diameter).replace('.', ',')} mm. Cada volta dela anda ${cm(Math.PI * wheel.diameter)}. Você precisa de velocidade ou de força?`,
      `Roda grande corre mais e passa melhor por redutor; roda pequena tem mais força e precisão. Com a sua e o ${motor.name.toLowerCase()}, o máximo fica perto de ${Math.round(((motor.freeRpm * Math.PI * wheel.diameter) / 60) * 0.85 / 10)} cm por segundo.`,
      'Troque em Rodas, no painel. Lembre de corrigir o diâmetro no programa, no comando DriveBase: sem isso, ele erra todas as distâncias.',
    ];
  }, (c) => on(lego(c), 2)),
  t('montagem', 'm-largura', 'Rodas longe ou perto uma da outra?', 'bitola distancia entre eixo curva largo estreito', [
    'Imagine um carrinho de bebê bem estreito e um bem largo. Qual vira mais rápido? Qual tomba mais fácil?',
    'Estreito gira rápido e passa em lugar apertado. Largo fica firme e anda mais reto.',
    'Mude a distância entre as rodas no painel e atualize o mesmo número no DriveBase. Depois teste o giro de 90 graus.',
  ]),
  t('montagem', 'm-engrenagem', 'Como ganho força ou velocidade com engrenagens?', 'reducao relacao dentes transmissao torque rapido forte', [
    'Conte os dentes das duas. A do motor é menor ou maior que a outra?',
    'Motor na pequena e roda na grande: mais força e menos velocidade. O contrário: mais velocidade e menos força. Uma de 12 girando uma de 36 dá 3 vezes a força.',
    'Para elas se tocarem, a distância entre os eixos, em mm, é a soma dos dentes dividida por 2. 8 e 24 dentes: 16 mm, que são 2 furos.',
    'No simulador, a engrenagem ocupa lugar e pesa, mas quem move as rodas é o motor ligado direto. Use-a para planejar a montagem de verdade.',
  ]),
  t('montagem', 'm-braco', 'Como faço um braço que levanta?', 'garra pegar erguer motor tool alavanca subir', [
    'O braço é uma alavanca. Quanto mais comprido, mais força o motor precisa para levantar a mesma coisa.',
    'Deixe o motor do braço perto do centro do robô e faça o braço só do tamanho necessário para alcançar o chão.',
    'Ligue um motor em uma porta livre e escolha Motor do braço. Para pegar, ligue outro como Motor da garra. O sistema monta e calcula até onde ele desce.',
  ], (c) => on(has(c, 'motor_tool') || has(c, 'motor_claw'), 5)),
  t('montagem', 'm-centrais', 'Como prendo duas centrais no mesmo robô?', 'segunda central hub dois bloco unir ligar juntas', [
    'As duas precisam virar um corpo só. O que liga uma na outra hoje?',
    'Viga que passa pelos furos dos dois lados das duas centrais é o jeito mais firme. Uma embaixo da outra também precisa de espaço para a tela.',
    'Em Ligar centrais, na caixa, há torres e chapas prontas. O botão Prender a segunda central põe as vigas para você ver um jeito que funciona.',
  ], (c) => on(lego(c) && Boolean(c.snap.lego.second), 6)),
  t('montagem', 'm-pinos', 'Qual pino eu uso?', 'preto cinza azul atrito liso eixo conector pin', [
    'A peça deve ficar parada ou girar?',
    'Parada: pino com atrito. Girando: pino liso. Para juntar três vigas: pino longo. Para ligar furo redondo com furo em cruz: pino com ponta de eixo.',
  ], (c) => on(c.building, 3)),
  t('montagem', 'm-encaixe', 'A peça não encaixa. E agora?', 'nao entra longe furo ima encaixar alinhar', [
    'Os furos das duas estão virados para o mesmo lado? Pino só entra com os furos alinhados.',
    'Use Girar, Levantar ou Rolar até os furos combinarem. Depois toque em Encaixar.',
    'Se aparecer que não há furo por perto, aproxime mais a peça ou ponha um conector no meio do caminho.',
  ], (c) => on(c.building, 5)),
  t('montagem', 'm-kit', 'Que peças eu preciso comprar?', 'lista comprar kit faltando preco conseguir falta', [
    'O manual separa o que vem no kit do que você precisa conseguir.',
    'Abra Manual de montagem e veja a primeira página. Antes de comprar, procure uma peça do kit que faça o mesmo serviço.',
  ], (c) => on(lego(c), 2)),
  t('montagem', 'm-impressa', 'Posso usar peça impressa em 3D?', 'imprimir 3d cad suporte fabricada impressora', [
    'No laboratório, sim. Na prova, depende do regulamento da sua edição: confira antes.',
    'Desenhe na aba CAD 3D. Deixe os furos com 5 mm de diâmetro e 8 mm entre os centros, e teste um pedaço pequeno antes da peça inteira.',
  ]),

  // Programação
  t('programacao', 'p-linha', 'Como o robô segue a linha?', 'seguidor preto branco sensor cor reflexao logica', [
    'Imagine andar no escuro com a mão na borda de uma mesa. Você não fica em cima: fica na beirada. O robô faz igual.',
    'A beirada é onde o sensor vê metade preto e metade branco. Mais claro, ele vira para um lado; mais escuro, para o outro.',
    'Meça o preto e o branco da sua pista e some os dois. A metade é o seu alvo. Erro = leitura − alvo, e a curva é o erro vezes um número pequeno.',
    'Trecho para estudar: erro = sensor.reflection() - alvo. Depois: robot.drive(velocidade, erro * ganho). Comece com ganho 1 e ajuste.',
  ], (c) => on(has(c, 'color'), 5)),
  t('programacao', 'p-sai', 'Por que o robô sai da linha?', 'perde linha curva foge escapa passa reto', (c) => [
    'Olhe em que lugar ele sai. É sempre na mesma curva ou cada vez em um lugar?',
    'Sempre na mesma: ele está rápido demais ou corrige pouco. Em lugares diferentes: o alvo entre preto e branco está errado, ou a luz mudou.',
    Object.keys(c.layout.eyes).length > 0
      ? `O seu sensor está ${cm(Math.max(...Object.values(c.layout.eyes).map((e) => e.aheadMm)))} à frente do eixo e a ${cm(Math.min(...Object.values(c.layout.eyes).map((e) => e.heightMm)))} do chão. Primeiro baixe a velocidade pela metade. Se parar de sair, aumente aos poucos, mexendo no ganho.`
      : 'O seu robô está sem sensor de cor: ele não tem como ver a linha. Ligue um em uma porta.',
  ], (c) => on(has(c, 'color'), 5)),
  t('programacao', 'p-treme', 'Por que ele anda tremendo?', 'zigue zague balanca oscila pid kp ganho', [
    'Ele corrige demais. É como virar o volante todo por causa de uma curvinha.',
    'Diminua o ganho, o número que multiplica o erro, até ele quase não conseguir fazer a curva. Depois suba um pouquinho.',
    'Ainda treme? Some uma parte que olha a mudança do erro: (erro - erro_anterior) * kd. Ela freia a correção antes de passar do ponto.',
  ], (c) => on(uses(c, 'drive('), 4)),
  t('programacao', 'p-pid', 'O que é PID?', 'controle proporcional integral derivativo kp ki kd', [
    'São três jeitos de corrigir um erro: pelo tamanho dele agora, pelo que foi juntando e pela pressa com que ele muda.',
    'P olha o agora. I olha o passado e tira um erro pequeno que nunca some. D olha a mudança e segura o balanço.',
    'Ordem para ajustar: só P até quase tremer, depois D até parar de tremer. I só no fim, bem pequeno. Muita equipe nem usa o I.',
  ]),
  t('programacao', 'p-reto', 'Como faço andar reto uma distância certa?', 'straight distancia cm andar frente medida drivebase', (c) => [
    `Uma volta da roda anda ${cm(Math.PI * c.layout.build.wheel.diameter)}. Quantas voltas dão a distância que você quer?`,
    'O DriveBase faz essa conta: robot.straight(300) anda 30 cm. Ele só acerta se o diâmetro e a distância entre as rodas estiverem certos.',
    'Anda sempre demais, ou sempre de menos? Mude o diâmetro no programa aos décimos, até a medida da fita bater.',
  ], (c) => on(lego(c), 3)),
  t('programacao', 'p-curva', 'Como faço virar 90 graus certinho?', 'turn girar graus angulo giroscopio gyro esquina', [
    'Peça quatro giros de 90 seguidos. Ele deveria parar virado para onde começou. Passou ou faltou?',
    'Se erra sempre igual, o número da distância entre as rodas está errado. Passou do ponto: diminua. Faltou: aumente.',
    'Para mais precisão, use o giroscópio: gire devagar e pare quando o ângulo chegar perto de 90. Frear leva tempo, então pare um pouco antes.',
  ], (c) => on(lego(c), 3)),
  t('programacao', 'p-verde', 'Como viro na marca verde?', 'verde marcacao encruzilhada cruzamento esquerda direita obr', [
    'A marca verde diz para que lado virar. Quais sensores enxergam o lado da linha?',
    'Ao ver verde, não vire na hora. Pare, confirme com mais uma leitura e só então avance um pouco e gire.',
    'Cor pela metade engana: na borda do preto com o branco, o sensor pode dizer verde. Peça duas leituras seguidas iguais antes de acreditar.',
  ], (c) => on(has(c, 'color'), 4)),
  t('programacao', 'p-obstaculo', 'Como desvio de um obstáculo?', 'caixa bater parede distancia ultrassom contornar', [
    'Desenhe o caminho no papel: sair, passar do lado, voltar. Quantas curvas são?',
    'O programa é uma sequência: viu a menos de tantos centímetros, gira, anda, gira de volta, anda, e procura a linha.',
    'O final não pode ser por distância fixa: ande devagar até o sensor de cor ver o preto. Assim funciona com obstáculo de outro tamanho.',
  ], (c) => on(has(c, 'distance') || has(c, 'touch'), 4)),
  t('programacao', 'p-garra', 'Como programo a garra para pegar e soltar?', 'vitima bola pegar fechar abrir resgate run_until_stalled', [
    'Garra não precisa saber o tamanho do objeto. O que acontece com o motor quando ela aperta algo?',
    'Ele trava. O comando run_until_stalled gira até travar: é assim que ela fecha em qualquer tamanho.',
    'Sequência: abrir, descer o braço, avançar, fechar até travar, subir. Espere um instante entre fechar e subir.',
  ], (c) => on(has(c, 'motor_claw'), 6)),
  t('programacao', 'p-blocos', 'Blocos ou Python: qual eu uso?', 'linguagem comecar scratch texto diferenca', [
    'Os dois fazem o mesmo. Você quer aprender a lógica ou já sabe a lógica e quer escrever mais rápido?',
    'Comece nos blocos. Quando o desenho ficar maior que a tela, passe para o Python: o sistema já mostra o mesmo programa em texto.',
  ], (c) => on(lego(c), 2)),
  t('programacao', 'p-repetir', 'Como faço algo repetir ou esperar?', 'loop while for laco repetir wait esperar tempo', [
    'Repetir para sempre: while True. Repetir certo número de vezes: for i in range(4).',
    'Dentro do laço, ponha wait(10). Sem isso, o programa corre tanto que os motores não acompanham.',
    'O que está mais para dentro, com 4 espaços, é o que repete. Confira se não ficou uma linha de fora.',
  ]),
  t('programacao', 'p-funcao', 'Meu programa está uma bagunça. Como organizo?', 'organizar funcao def limpar grande codigo nome', [
    'Ache um pedaço que aparece duas vezes. Ele pede um nome.',
    'Ponha esse pedaço em uma função: def desviar(): e os comandos embaixo. Depois chame desviar() nos dois lugares.',
    'Deixe os números que você mais muda no alto, com nome: VELOCIDADE = 120. Assim você acha rápido na prova.',
  ], (c) => on(lego(c) && c.snap.lego.code.split('\n').length > 60, 5)),
  t('programacao', 'p-testar', 'Como acho o erro do meu programa?', 'debug depurar print erro bug nao funciona testar', [
    'O que você esperava que acontecesse, e o que aconteceu? Escreva as duas frases.',
    'Faça o robô contar o que está vendo: print(sensor.reflection()). O texto aparece embaixo do editor.',
    'Rode com Uma linha e veja em qual comando ele sai do que você esperava. Mude só uma coisa de cada vez.',
  ], (c) => on(lego(c), 4)),
  t('programacao', 'p-duas', 'Como as duas centrais conversam?', 'broadcast observe radio mensagem comunicacao central', [
    'Uma fala e a outra escuta. Qual delas decide, e qual obedece?',
    'Quem fala usa hub.ble.broadcast(valor). Quem escuta usa hub.ble.observe(canal), que devolve None quando não ouviu nada.',
    'Trate o None: se não ouviu, continue o que estava fazendo. E mande a mesma mensagem várias vezes, porque alguma pode se perder.',
  ], (c) => on(lego(c) && Boolean(c.snap.lego.second), 6)),
  t('programacao', 'p-camera', 'Como uso a câmera no programa?', 'visao computacional camera blob line foto', [
    'A câmera já devolve a resposta pronta: onde está a linha, a marca ou a vítima. O que você quer que ela procure?',
    'camera.line() dá de -100 a 100: zero é linha no meio. Se vier None, ela não viu nada. Trate esse caso primeiro.',
    'Veja a imagem no painel da câmera e ajuste o limite até a linha aparecer inteira, sem sombra junto.',
  ], (c) => on(lego(c) && c.snap.lego.camera !== null, 6)),
  t('programacao', 'p-arduino', 'Como começo um código de Arduino?', 'setup loop pinmode digitalwrite arduino comecar', [
    'Todo código tem duas partes: setup, que roda uma vez, e loop, que repete para sempre. O que é do começo e o que é de sempre?',
    'No setup, diga o que cada pino faz: pinMode(13, OUTPUT). No loop, mande: digitalWrite(13, HIGH).',
    'Teste com um LED antes de ligar sensor e motor. Se o LED pisca, a placa e o caminho até ela estão certos.',
  ], (c) => on(bench(c), 5)),
  t('programacao', 'p-delay', 'O delay atrapalha o meu robô?', 'delay millis parar travado tempo arduino', [
    'Durante o delay, a placa não lê sensor nenhum. É como andar de olhos fechados.',
    'Para piscar um LED, tudo bem. Para seguir linha, use millis(): guarde a hora e compare, sem parar o resto.',
  ], (c) => on(bench(c) && c.snap.firmware.includes('delay('), 4)),

  // Eletrônica
  t('eletronica', 'e-comeco', 'Qual é o primeiro circuito para montar?', 'comecar iniciante primeiro led simples bancada vazia', [
    'Acender um LED. Parece pouco, mas ensina energia, GND, resistor e programa de uma vez.',
    'Você precisa de um Arduino Uno, um LED e um resistor. Qual das pernas do LED é a positiva?',
    'Pino 13 no resistor, resistor na perna comprida do LED e perna curta no GND. Aperte Simular.',
  ], (c) => on(bench(c) && c.snap.parts.length < 3, 7)),
  t('eletronica', 'e-manual', 'Em que ordem eu ligo os fios na vida real?', 'manual ligar passo ordem fios bancada verdade', [
    'Primeiro o GND, depois a energia e por último os sinais. Tudo com a placa desligada.',
    'O sistema faz a lista fio por fio: abra Manual de montagem, no alto da tela.',
  ], (c) => on(bench(c) && c.snap.wires.length > 0, 5)),
  t('eletronica', 'e-gnd', 'O que é GND e por que tudo liga nele?', 'terra negativo comum zero volt', [
    'Para medir a altura de alguém, você parte do chão. O GND é o chão da eletricidade.',
    'Se duas placas não têm o mesmo GND, uma não entende o sinal da outra. Por isso o fio entre elas é obrigatório.',
  ], (c) => on(bench(c), 3)),
  t('eletronica', 'e-resistor', 'Para que serve o resistor do LED?', 'resistor led queima ohm corrente valor 220 330', [
    'O LED não sabe parar de puxar corrente. O que acontece com ele sem nada no caminho?',
    'O resistor segura a corrente. Conta: (tensão da fonte − tensão do LED) ÷ corrente.',
    'Com 5 V, LED vermelho de 2 V e 15 mA: 3 ÷ 0,015 = 200 ohms. Use o valor de cima que você tiver: 220 ou 330.',
  ], (c) => on(bench(c), 3)),
  t('eletronica', 'e-motor', 'Como ligo um motor no Arduino?', 'motor ponte h driver l298n tb6612 transistor corrente', [
    'Um pino do Arduino é uma torneirinha; o motor precisa de uma mangueira. O que fica no meio?',
    'Uma ponte H, como L298N ou TB6612. O Arduino manda a ordem, e a bateria manda a força.',
    'Bateria no driver, motor no driver, dois pinos do Arduino para o sentido e um com PWM para a velocidade. Una os GND.',
  ], (c) => on(bench(c), 4)),
  t('eletronica', 'e-bateria', 'Que bateria eu uso?', 'lipo pilha 18650 tensao volts mah duracao energia', [
    'Duas perguntas: quantos volts o seu driver aceita, e quanto tempo o robô precisa funcionar?',
    'Os mAh dizem quanto dura: 1000 mAh entregam 1 A por cerca de uma hora. Pilha comum cai muito quando o motor puxa.',
    'LiPo 2S dá 7,4 V e muita corrente, mas exige cuidado: carregador próprio, saco antichama e nunca abaixo de 3 V por célula. Peça ajuda de um adulto.',
  ], (c) => on(bench(c), 3)),
  t('eletronica', 'e-tensao', 'Posso ligar peça de 3,3 V em 5 V?', '3v3 5v nivel logico queima conversor esp32 raspberry tensao', [
    'Veja no nome do pino quanto ele aguenta. Passar do limite pode queimar na hora.',
    'De 3,3 V para 5 V, o sinal quase sempre é entendido. De 5 V para 3,3 V, precisa de divisor com dois resistores ou de um conversor de nível.',
    'O echo do HC-SR04 é o caso clássico: ele devolve 5 V. Em ESP32 ou Raspberry, ponha o divisor.',
  ], (c) => on(bench(c), 3)),
  t('eletronica', 'e-i2c', 'Como ligo vários sensores I2C?', 'i2c sda scl endereco vl53l0x oled mpu6050 dois iguais', [
    'I2C é uma rua com casas: todos no mesmo fio, cada um com seu endereço. O que acontece se dois tiverem o mesmo número?',
    'Todos dividem SDA, SCL, energia e GND. Sensores diferentes convivem bem.',
    'Dois iguais brigam. Use um multiplicador TCA9548A, ou ligue um por vez e mude o endereço pelo pino XSHUT, no caso do VL53L0X.',
  ]),
  t('eletronica', 'e-placa', 'Arduino, ESP32 ou Raspberry: qual escolher?', 'placa qual melhor escolher pico jetson comparar', [
    'O que ela vai fazer: ler sensores, falar por Wi-Fi ou enxergar com câmera?',
    'Ler sensores e mover: Arduino ou Pico. Sem fio: ESP32. Câmera com visão de verdade: Raspberry Pi 4, 5 ou Jetson.',
    'Comece pela mais simples que resolve. Placa forte gasta mais bateria e demora para ligar, e isso conta na prova.',
  ], (c) => on(bench(c), 3)),
  t('eletronica', 'e-hub', 'Como junto eletrônica com SPIKE ou EV3?', 'placa porta spike ev3 arduino integrar board placa eletronica', [
    'A placa lê os sensores e conta o resultado para a central. Quem decide continua sendo a central.',
    'Na aba EV3 e SPIKE, use Ligar placa de eletrônica e marque os sensores. No programa, chame placa.position() ou placa.left().',
    'Na bancada, a tensão da porta e o fio certo importam muito. Leia a ficha da central e confira se a sua prova permite eletrônica própria.',
  ], (c) => on(has(c, 'board'), 7)),
  t('eletronica', 'e-ruido', 'O sensor lê valores malucos. Por quê?', 'ruido leitura errada instavel pulando valor analog', [
    'Ele erra sempre, ou só quando os motores ligam?',
    'Só com motor: é ruído na energia. Capacitor perto do driver, fios de sinal longe dos fios do motor e GND bem firme.',
    'Sempre: fio solto, pino errado ou luz da sala mudando. Mostre o valor no Serial e mexa em um fio por vez.',
  ], (c) => on(bench(c), 3)),
  t('eletronica', 'e-queimou', 'Acho que queimei uma peça. O que eu faço?', 'queimou fumaca cheiro quente curto', [
    'Desligue tudo agora: USB e bateria. Não toque em peça quente.',
    'Espere esfriar e procure o curto antes de trocar qualquer coisa. Peça nova no mesmo circuito queima igual.',
    'Monte o mesmo circuito na bancada do laboratório: a verificação elétrica costuma apontar o que deu errado. Anote, para a equipe não repetir.',
  ]),

  // Estratégia
  t('estrategia', 's-prioridade', 'O que eu melhoro primeiro?', 'prioridade comecar foco importante pontos', (c) => [
    'O que mais fez o robô perder ponto nas últimas cinco tentativas? Se vocês não sabem, comecem a anotar hoje.',
    `Ordem que costuma valer a pena: terminar sempre, depois terminar com todos os pontos e só então terminar rápido.${c.snap.legoRun.error ? ' O seu programa está parando com erro: esse é o primeiro.' : ''}`,
    'Rode dez vezes sem mexer em nada e conte quantas deram certo. Menos de oito? Ainda não é hora de acelerar.',
  ], () => 5),
  t('estrategia', 's-tempo', 'Como diminuo o tempo de volta?', 'rapido velocidade tempo segundos acelerar volta', [
    'Onde ele gasta mais tempo: nas retas, nas curvas ou parado pensando?',
    'Tire as esperas que sobraram. Depois acelere só nas retas e freie antes da curva.',
    'Suba a velocidade de 10 em 10 por cento. Quando ele errar uma vez em cinco, volte um passo: esse é o seu limite hoje.',
  ], (c) => on(lego(c), 4)),
  t('estrategia', 's-teste', 'Como eu testo direito?', 'testar metodo anotar tabela repetir experimento', [
    'Mudou duas coisas e melhorou. Qual das duas ajudou? Por isso, mude uma só.',
    'Faça uma tabela: o que mudou, cinco tempos e quantas vezes saiu da linha.',
    'Guarde uma cópia do programa que funciona antes de cada mudança. Na véspera da prova, ela vale ouro.',
  ], () => 4),
  t('estrategia', 's-pista', 'Como treino para uma pista que eu não conheço?', 'pista nova surpresa diferente ladrilho obr aleatoria', [
    'Seu robô decorou a pista ou entendeu a linha? Mude a pista e descubra.',
    'Monte pistas por ladrilhos com um desafio de cada vez: curva fechada, falha na linha, redutor, rampa, verde.',
    'Peça para um colega montar uma pista sem você ver. Rode uma vez só, como na prova, e anote onde falhou.',
  ], (c) => on(lego(c), 4)),
  t('estrategia', 's-resgate', 'Vale a pena ir buscar as vítimas?', 'vitima resgate sala multiplicador bola risco pontos', [
    'Faça a conta com a sua tabela de pontos: quanto elas somam, e quantas vezes em dez você consegue?',
    'Se acerta metade das vezes, o ganho real é metade dos pontos. Compare com o que você perde se ficar preso lá.',
    'Combine um tempo limite. Passou dele, o robô sai. Use Sortear vítimas para treinar com posições diferentes.',
  ], (c) => on(has(c, 'motor_claw'), 5)),
  t('estrategia', 's-dia', 'O que levar e conferir no dia da prova?', 'checklist dia competicao mala levar vespera', [
    'Pense no que já deu errado em treino. Cada erro pede uma peça reserva na mala.',
    'Leve: baterias carregadas, cabos, rodas, pinos, fita, régua, pano para limpar as rodas e o programa em dois lugares.',
    'Ao chegar: meça o preto e o branco da pista de lá, ajuste o alvo e rode a parte mais simples primeiro.',
  ], () => 3),
  t('estrategia', 's-luz', 'A luz do lugar muda tudo. O que eu faço?', 'luz iluminacao calibrar sombra sala claro sensor', [
    'O sensor mede a luz que volta do chão. Se a sala muda, o número muda.',
    'Não escreva o alvo fixo: faça o robô medir o preto e o branco antes de largar e calcular a metade.',
    'Uma capa em volta do sensor tapa a luz de fora. Ela está em Para a OBR, na caixa de peças.',
  ], (c) => on(has(c, 'color'), 3)),
  t('estrategia', 's-sumo', 'Como monto um robô bom de sumô?', 'sumo luta empurrar dojo adversario lutar', [
    'Quem empurra mais: quem tem motor forte ou quem tem roda que não patina? Os dois precisam andar juntos.',
    'Peso perto do limite, baixo e em cima das rodas. Na frente, uma rampa rente ao chão, para levantar o outro.',
    'No programa, a borda vem antes de tudo: viu branco, volta. Só depois procura o adversário. Treine contra os níveis mais difíceis da área de sumô.',
  ]),
  t('estrategia', 's-regra', 'Onde confiro o que é permitido?', 'regulamento regra permitido proibido manual limite', [
    'No manual oficial da edição deste ano. As regras mudam, então o do ano passado pode enganar.',
    'Leia procurando quatro coisas: tamanho e peso, peças e placas permitidas, pontos e o que elimina.',
    'Anotem as dúvidas e perguntem à organização por escrito, com antecedência.',
  ], () => 2),

  // Equipe
  t('equipe', 'q-papeis', 'Como divido as tarefas da equipe?', 'papeis funcao dividir quem faz montador programador capitao', [
    'Pergunte a cada um: o que você gosta de fazer, e o que quer aprender? São respostas diferentes.',
    'Papéis que funcionam: montagem, programação, testes e registro. Cada papel tem um dono e um ajudante.',
    'Troquem o ajudante a cada duas semanas. Se alguém faltar no dia da prova, ninguém fica sem saber.',
  ], () => 5),
  t('equipe', 'q-lider', 'Como ser um bom líder?', 'lideranca capitao liderar mandar motivar', [
    'Líder não é quem faz tudo. É quem garante que todos sabam o que fazer. Todos sabem, hoje?',
    'Comece a reunião com três perguntas: o que ficou pronto, o que está travado e qual é o próximo passo.',
    'Elogie na frente de todos e corrija em particular. E assuma primeiro o seu próprio erro: o resto da equipe copia.',
  ], () => 4),
  t('equipe', 'q-conflito', 'Dois colegas estão brigando. E agora?', 'briga conflito discussao desentendimento raiva conversa', [
    'A briga é sobre o robô ou sobre como um falou com o outro? As duas pedem conversas diferentes.',
    'Ouça um de cada vez, sem o outro interromper. Repita o que entendeu e pergunte se é isso.',
    'Se for sobre o robô, testem as duas ideias e deixem a pista decidir. Se envolver ofensa ou ameaça, chamem o professor responsável.',
  ], () => 3),
  t('equipe', 'q-prazo', 'Como faço um cronograma até a prova?', 'cronograma prazo calendario semana planejamento tempo data', [
    'Comece pelo fim: a data da prova. A última semana é só para treinar, sem peça nova.',
    'Divida o resto em três partes: robô que anda e segue linha, desafios da pista e ajustes.',
    'Cada semana termina com algo que funciona e um vídeo curto. Atrasou? Corte uma função, não os testes.',
  ], () => 4),
  t('equipe', 'q-reuniao', 'Nossas reuniões não rendem. O que mudar?', 'reuniao encontro produtivo conversa foco perder tempo', [
    'No último encontro, quanto tempo foi de bancada e quanto foi de conversa?',
    'Escrevam no quadro uma meta só para o dia, com hora para acabar.',
    'Cinco minutos no fim para anotar o que funcionou e o que falta. A próxima reunião começa lendo isso.',
  ], () => 3),
  t('equipe', 'q-ninguem', 'Só eu trabalho na equipe. O que eu faço?', 'sozinho ninguem ajuda preguica desmotivado participar', [
    'Eles sabem o que fazer, ou estão esperando alguém dizer? Às vezes falta convite, não vontade.',
    'Dê tarefas pequenas e com fim: achar estas 12 peças, medir o preto em cinco lugares.',
    'Mostre o resultado do que cada um fez. Se continuar igual, converse em particular e pergunte o que está acontecendo.',
  ], () => 3),
  t('equipe', 'q-apresentar', 'Como apresento o nosso projeto?', 'apresentacao banca juiz falar entrevista tecnica explicar', [
    'Conte em uma frase o problema que vocês resolveram. Um amigo de fora entenderia?',
    'Roteiro de três minutos: o desafio, a ideia, o que deu errado e como consertaram, o resultado.',
    'O erro consertado é a melhor parte: levem a tabela de testes ou a peça antiga. Cada um fala do que fez.',
  ], () => 3),
  t('equipe', 'q-diario', 'O que escrever no diário da equipe?', 'diario bordo registro caderno anotar documentar', [
    'Escreva para alguém que não estava lá. O que essa pessoa precisa saber para continuar?',
    'Data, quem estava, o que tentaram, o que aconteceu e a próxima ação. Uma foto vale meia página.',
  ], () => 2),
  t('equipe', 'q-perdemos', 'Fomos mal na prova. Como seguir?', 'perdemos derrota triste desanimo frustrado mal nervoso', [
    'Primeiro, descansem. Nada de conversa técnica no mesmo dia.',
    'Depois respondam juntos: o que funcionou, o que falhou e o que depende só da gente?',
    'Escolham uma coisa para consertar e marquem a data. Equipe que volta com um plano já melhorou.',
  ], () => 2),

  // Dúvidas do sistema
  t('duvidas', 'd-perguntar', 'Não sei o que perguntar. Me ajuda?', 'nao sei perdido ajuda travado comecar o que fazer', [
    'Responda só isto: você está montando, programando ou testando?',
    'Montando: toque em uma peça do robô e volte aqui, que aparecem perguntas sobre ela. Programando: rode o programa, e eu leio o erro. Testando: fale com o assistente de Estratégia.',
    'Também vale escrever do seu jeito, como “ele cai na subida”. Eu procuro o mais parecido.',
  ], () => 6),
  t('duvidas', 'd-abas', 'Para que serve cada aba?', 'abas menu telas eletronica cad montagem arena onde', [
    'Eletrônica liga peças e fios. CAD 3D desenha peças. Montagem 3D junta tudo. Arena 3D testa na pista. EV3 e SPIKE é para robôs LEGO.',
    'Para robô LEGO, você só precisa da última. Para robô com Arduino, siga da esquerda para a direita.',
  ], () => 5),
  t('duvidas', 'd-rodar', 'Como faço o robô andar na tela?', 'rodar simular play iniciar comecar testar andar', [
    'Na aba EV3 e SPIKE, aperte Rodar. Na Eletrônica, aperte Simular.',
    'Não andou? Veja se os dois motores estão ligados em portas e se o programa manda algum motor girar.',
    'Se for a primeira vez, escolha um dos Programas prontos no painel e rode. Depois mude um número e veja o que acontece.',
  ], () => 4),
  t('duvidas', 'd-salvar', 'Onde meu projeto fica salvo?', 'salvar guardar perder arquivo nuvem exportar conta', [
    'Ele se salva sozinho enquanto você mexe. Veja a palavra Salvo, no alto da tela.',
    'Para levar a outro computador ou guardar uma cópia, use Exportar projeto. O arquivo abre de novo em qualquer lugar.',
  ], () => 3),
  t('duvidas', 'd-desfazer', 'Fiz besteira. Como volto?', 'desfazer voltar apaguei ctrl z errei', [
    'Ctrl+Z desfaz. Na montagem livre, há setas de desfazer e refazer no painel.',
    'Para voltar o robô à largada, use Largada. Isso não apaga nada do programa.',
  ], () => 3),
  t('duvidas', 'd-pista', 'Como troco ou crio a pista?', 'pista trocar criar ladrilho desenhar mapa', [
    'Na aba EV3 e SPIKE, escolha em Pista, no painel da esquerda.',
    'Para criar, toque em Montar pista por ladrilhos: escolha o ladrilho, toque no lugar e gire.',
  ], (c) => on(lego(c), 4)),
  t('duvidas', 'd-estudar', 'Onde eu estudo desde o começo?', 'aula curso aprender estudar licao iniciante', [
    'Na página inicial, em Aprender, há aulas curtas. Em Projetos reais, há projetos do mais fácil ao mais difícil.',
    'Uma boa ordem: uma aula, um projeto fácil e uma mudança sua em cima dele.',
  ], () => 3),
  t('duvidas', 'd-corrida', 'Como corro contra outra equipe?', 'corrida competir sala desafio liga equipe codigo', [
    'Um cria a sala e passa o código. O outro entra com esse código.',
    'Vá em Eventos LACOR, na página inicial, e toque em Abrir a corrida. Os dois robôs precisam estar guardados na conta.',
  ], () => 2),
  t('duvidas', 'd-mexe', 'O assistente pode montar por mim?', 'fazer por mim automatico montar sozinho pronto', [
    'Não. Eu olho, explico e dou pistas. Quem monta e programa é você.',
    'Se quiser um ponto de partida, use a estrutura pronta ou um dos Programas prontos e mude a partir deles.',
  ], () => 2),
  t('duvidas', 'd-lento', 'O sistema está lento. O que fazer?', 'lento travando devagar celular computador fraco', [
    'Feche outras abas do navegador e deixe só o laboratório.',
    'Se o computador tem placa de vídeo, confira se o navegador está usando: nas configurações dele, procure aceleração de hardware.',
  ]),
  t('duvidas', 'd-real', 'O que muda do simulador para o robô de verdade?', 'real simulador diferenca verdade funciona igual', [
    'No simulador, a bateria não acaba, o chão é limpo e a roda é sempre igual. Na mesa, nada disso é verdade.',
    'A lógica passa igual. Os números, como alvo da linha e ganho, você mede de novo.',
    'Leve o programa para o robô, rode devagar e ajuste um número por vez, na ordem: alvo, velocidade, ganho.',
  ], () => 3),
];
