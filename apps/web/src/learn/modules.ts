import type { StudyModule } from './types.js';

const ARDUINO = 'https://docs.arduino.cc';

/** Na ordem em que um iniciante deve seguir. Todos ficam abertos. */
export const STUDY_MODULES: StudyModule[] = [
  {
    id: 'eletricidade',
    title: 'Eletricidade sem mistério',
    summary: 'Tensão, corrente, resistência e como não queimar nada.',
    lessons: [
      {
        title: 'Tensão, corrente e resistência',
        text: [
          'Pense em uma caixa d’água. A altura dela empurra a água: isso é a tensão, medida em volts (V). A água que passa no cano é a corrente, medida em ampères (A). Um cano apertado segura a água: isso é a resistência, medida em ohms (Ω).',
          'As três andam juntas: tensão = corrente × resistência. É a Lei de Ohm. Com 5 V e um resistor de 250 Ω, passam 5 ÷ 250 = 0,02 A, ou 20 mA.',
          'A corrente só anda em caminho fechado. Ela sai do positivo, passa pelas peças e volta ao GND. Se o caminho se abre em qualquer ponto, tudo para.',
        ],
      },
      {
        title: 'Por que o LED precisa de resistor',
        text: [
          'Um LED vermelho segura cerca de 2 V e, passando disso, deixa correr corrente demais. Sozinho em 5 V, ele queima e pode estragar o pino da placa.',
          'O resistor fica com a sobra. Sobram 5 − 2 = 3 V. Para passarem 14 mA, a conta é 3 ÷ 0,014, cerca de 220 Ω. Por isso 220 Ω aparece em quase todo circuito com LED.',
          'LED tem lado certo: a perna maior vai no positivo. Ao contrário ele só não acende.',
        ],
      },
      {
        title: 'Curto-circuito e energia',
        text: [
          'Curto é ligar o positivo direto no GND, sem nada no meio. A resistência é quase zero, a corrente dispara, o fio esquenta e a bateria de lítio pode pegar fogo.',
          'A placa também tem limite. Um pino do Arduino Uno entrega no máximo 40 mA, e o ideal é ficar em 20 mA. Motor, relé grande e fita de LED precisam de fonte própria.',
          'Quando há duas fontes no mesmo projeto, os GNDs precisam estar unidos. Sem isso o sinal não tem de onde ser medido.',
        ],
      },
    ],
    practice: ['mission-find-fault', 'mission-first-led'],
    links: [
      { label: 'PhET: monte circuitos com pilhas e lâmpadas', url: 'https://phet.colorado.edu/pt_BR/simulations/circuit-construction-kit-dc' },
      { label: 'SparkFun: tensão, corrente e resistência (inglês)', url: 'https://learn.sparkfun.com/tutorials/voltage-current-resistance-and-ohms-law' },
    ],
    quiz: [
      { ask: 'Um resistor de 500 Ω está ligado em 5 V. Quanta corrente passa?', options: ['10 mA', '100 mA', '2,5 A'], right: 0, why: '5 ÷ 500 = 0,01 A, que é 10 mA.' },
      { ask: 'O que acontece com um LED ligado direto em 5 V, sem resistor?', options: ['Acende mais fraco', 'Passa corrente demais e ele queima', 'Nada, ele se protege sozinho'], right: 1, why: 'Quem limita a corrente do LED é o resistor.' },
      { ask: 'O que é um curto-circuito?', options: ['Um circuito com poucos fios', 'Um fio partido', 'Positivo e GND ligados sem nada no meio'], right: 2, why: 'Sem resistência no caminho, a corrente dispara.' },
      { ask: 'Seu motor tem bateria própria e a placa usa o USB. O que não pode faltar?', options: ['Unir os dois GNDs', 'Unir os dois positivos', 'Um LED em cada fonte'], right: 0, why: 'O sinal é medido em relação ao GND, que precisa ser o mesmo.' },
      { ask: 'O LED não acende e está tudo ligado. O que testar primeiro, com a energia desligada?', options: ['Tirar o resistor', 'Aumentar a tensão', 'Virar o LED'], right: 2, why: 'LED ao contrário não conduz. Tirar o resistor ou subir a tensão pode queimá-lo.' },
    ],
  },
  {
    id: 'arduino',
    title: 'A placa e a protoboard',
    summary: 'O que cada pino faz e como montar sem solda.',
    lessons: [
      {
        title: 'O que é o Arduino',
        text: [
          'O Arduino é um computador pequeno que repete um programa só. Ele lê os pinos de entrada, decide e muda os pinos de saída, milhares de vezes por segundo.',
          'No Uno, os pinos de 0 a 13 são digitais: ligado ou desligado. Os marcados com ~ (3, 5, 6, 9, 10 e 11) também controlam força. De A0 a A5 são as entradas analógicas, que medem tensão.',
          'Evite os pinos 0 e 1. É por eles que a placa conversa com o computador.',
        ],
      },
      {
        title: 'Protoboard por dentro',
        text: [
          'Os furos de cada fileira de cinco são o mesmo ponto elétrico. Duas pernas na mesma fileira estão ligadas entre si; em fileiras diferentes, não.',
          'O vão do meio separa os lados. É ali que se encaixa um chip ou um botão, com as pernas de um lado e do outro.',
          'Aqui no sistema, passe o mouse em um furo e veja quais acendem juntos.',
        ],
      },
      {
        title: '5 V ou 3,3 V?',
        text: [
          'Uno, Nano e Mega trabalham em 5 V. ESP32, ESP8266 e Pico trabalham em 3,3 V, e um sinal de 5 V pode queimar um pino delas.',
          'Para juntar os dois mundos se usa um conversor de nível. A conferência do sistema avisa quando você liga um sinal alto demais em uma peça.',
          'Escolha a placa pelo projeto: Uno para aprender, Nano para caber, Mega para muitos pinos, ESP32 para Wi-Fi.',
        ],
      },
    ],
    practice: ['mission-first-led', 'training-blink'],
    links: [
      { label: 'SparkFun: como usar a protoboard (inglês)', url: 'https://learn.sparkfun.com/tutorials/how-to-use-a-breadboard' },
      { label: 'Arduino: guias oficiais (inglês)', url: `${ARDUINO}/learn/` },
    ],
    quiz: [
      { ask: 'Quais pinos do Uno medem uma tensão entre 0 e 5 V?', options: ['0 e 1', 'De A0 a A5', 'Os marcados com ~'], right: 1, why: 'As entradas analógicas são A0 a A5.' },
      { ask: 'Você pôs as duas pernas do LED na mesma fileira de cinco furos. O que acontece?', options: ['Acende normalmente', 'Acende mais forte', 'Não acende, porque as pernas ficam ligadas entre si'], right: 2, why: 'A fileira é um ponto só: a corrente passa por ela e não pelo LED.' },
      { ask: 'O que significa o ~ ao lado do número do pino?', options: ['Controla força, com PWM', 'Só serve de entrada', 'Está com defeito'], right: 0, why: 'São os pinos 3, 5, 6, 9, 10 e 11.' },
      { ask: 'Um sensor de 5 V vai mandar sinal para uma ESP32. O que usar?', options: ['Ligação direta', 'Um conversor de nível', 'Um fio mais grosso'], right: 1, why: 'Os pinos da ESP32 aguentam 3,3 V.' },
      { ask: 'Por que deixar livres os pinos 0 e 1?', options: ['São de 12 V', 'São os mais fracos', 'A placa os usa para falar com o computador'], right: 2, why: 'Uma peça ali pode atrapalhar a gravação e o monitor serial.' },
    ],
  },
  {
    id: 'programar',
    title: 'Programar do zero',
    summary: 'setup, loop, variáveis, decisões e tempo, em Blocos, Python ou C++.',
    lessons: [
      {
        title: 'setup e loop',
        text: [
          'Todo programa da placa tem duas partes. O setup roda uma vez, ao ligar, e serve para preparar os pinos. O loop roda sem parar.',
          'O computador faz só o que está escrito, uma linha depois da outra. Se algo saiu errado, use o botão Passo: ele roda um comando por vez e mostra as variáveis.',
        ],
        code: {
          cpp: 'void setup() {\n  pinMode(13, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(13, HIGH);\n  delay(500);\n  digitalWrite(13, LOW);\n  delay(500);\n}\n',
          python: 'def setup():\n    pinMode(13, OUTPUT)\n\ndef loop():\n    digitalWrite(13, HIGH)\n    delay(500)\n    digitalWrite(13, LOW)\n    delay(500)\n',
        },
      },
      {
        title: 'Guardar e decidir',
        text: [
          'Variável é uma caixa com nome que guarda um valor. O if faz uma pergunta e escolhe o caminho: se for verdade, faz uma coisa; senão, faz outra.',
          'Um sinal de = guarda um valor. Dois sinais, ==, perguntam se é igual. Trocar um pelo outro é o erro mais comum de quem começa.',
        ],
        code: {
          cpp: 'void setup() {\n  pinMode(13, OUTPUT);\n  Serial.begin(9600);\n}\n\nvoid loop() {\n  int leitura = analogRead(A0);\n  Serial.println(leitura);\n  if (leitura > 600) {\n    digitalWrite(13, HIGH);\n  } else {\n    digitalWrite(13, LOW);\n  }\n  delay(100);\n}\n',
          python: 'def setup():\n    pinMode(13, OUTPUT)\n\ndef loop():\n    leitura = analogRead(A0)\n    print(leitura)\n    if leitura > 600:\n        digitalWrite(13, HIGH)\n    else:\n        digitalWrite(13, LOW)\n    delay(100)\n',
        },
      },
      {
        title: 'Esperar sem travar',
        text: [
          'Durante um delay a placa não faz mais nada: não lê botão nem sensor. Em projeto pequeno tudo bem. Em um alarme, isso faz perder o aviso.',
          'A saída é usar millis(), que conta os milissegundos desde que a placa ligou. Você guarda a hora do evento e pergunta quanto tempo já passou.',
        ],
        code: {
          cpp: 'unsigned long antes = 0;\nbool aceso = false;\n\nvoid setup() {\n  pinMode(13, OUTPUT);\n}\n\nvoid loop() {\n  if (millis() - antes >= 500) {\n    antes = millis();\n    aceso = !aceso;\n    digitalWrite(13, aceso);\n  }\n}\n',
          python: 'antes = 0\naceso = False\n\ndef setup():\n    pinMode(13, OUTPUT)\n\ndef loop():\n    global antes, aceso\n    if millis() - antes >= 500:\n        antes = millis()\n        aceso = not aceso\n        digitalWrite(13, aceso)\n',
        },
      },
      {
        title: 'Qual linguagem escolher',
        text: [
          'Blocos são ótimos para começar: não há erro de digitação e a lógica fica à vista. Python tem menos símbolos e se lê quase como frase. C++ é a língua da placa e a que você vai achar nos exemplos de Arduino pelo mundo.',
          'Aqui as três chegam ao mesmo lugar, porque o sistema traduz Blocos e Python para C++. Clique em C++ para ver a tradução. No Arduino real, leve o código em C++.',
        ],
      },
    ],
    practice: ['casa-luz-noite', 'casa-rega-horta', 'casa-bomba'],
    links: [
      { label: 'Arduino: lista de todos os comandos (inglês)', url: `${ARDUINO}/language-reference/` },
      { label: 'Tutorial oficial de Python em português', url: 'https://docs.python.org/pt-br/3/tutorial/' },
    ],
    quiz: [
      { ask: 'Quantas vezes o setup roda?', options: ['Uma, quando a placa liga', 'Sem parar', 'Uma por segundo'], right: 0, why: 'Quem se repete é o loop.' },
      { ask: 'Qual pergunta se a leitura é igual a 10?', options: ['if (leitura = 10)', 'if (leitura == 10)', 'if (leitura : 10)'], right: 1, why: 'Um = só guarda o valor; == compara.' },
      { ask: 'O alarme tem um delay(5000) no loop. Qual é o risco?', options: ['A placa esquenta', 'O delay gasta memória', 'Ele não percebe nada durante 5 segundos'], right: 2, why: 'No delay a placa não lê os sensores.' },
      { ask: 'Para que serve o monitor serial?', options: ['Aumentar a tensão', 'Ver os valores que o programa está lendo', 'Desligar a placa'], right: 1, why: 'Ver os números é o primeiro passo para escolher o limite.' },
      { ask: 'Em Python, como se marca o que está dentro do if?', options: ['Pelo recuo no começo da linha', 'Com chaves { }', 'Com ponto e vírgula'], right: 0, why: 'Em C++ são as chaves; em Python, o recuo.' },
    ],
  },
  {
    id: 'saidas',
    title: 'Fazer acontecer: luz, som e relé',
    summary: 'LED, buzzer, PWM, MOSFET e relé.',
    lessons: [
      {
        title: 'Ligar e desligar',
        text: [
          'Diga primeiro que o pino é saída, com pinMode. Depois digitalWrite põe o pino em HIGH (5 V) ou LOW (0 V).',
          'Nem toda peça liga em HIGH. O módulo de relé deste sistema liga em LOW. Por isso o código dele costuma começar no setup com HIGH, para nada disparar ao ligar a placa.',
        ],
      },
      {
        title: 'Meia força com PWM',
        text: [
          'O pino não sabe entregar 2,5 V. Ele liga e desliga tão rápido que o olho vê a média. Isso é PWM.',
          'analogWrite vai de 0 (sempre desligado) a 255 (sempre ligado). Com 128, o LED fica aceso metade do tempo. Só funciona nos pinos marcados com ~.',
        ],
        code: {
          cpp: 'void setup() {\n  pinMode(11, OUTPUT);\n}\n\nvoid loop() {\n  for (int forca = 0; forca <= 255; forca = forca + 5) {\n    analogWrite(11, forca);\n    delay(20);\n  }\n}\n',
          python: 'def setup():\n    pinMode(11, OUTPUT)\n\ndef loop():\n    for forca in range(0, 256, 5):\n        analogWrite(11, forca)\n        delay(20)\n',
        },
      },
      {
        title: 'Som',
        text: [
          'Som é vibração. tone(8, 2500) faz o pino 8 vibrar 2500 vezes por segundo, e noTone(8) para. Números maiores dão som mais agudo.',
          'Buzzer ativo apita só com energia. O passivo precisa do tone. Se o seu ficou mudo com digitalWrite, provavelmente é passivo.',
        ],
      },
      {
        title: 'Comandar coisas grandes',
        text: [
          'Um pino entrega pouca corrente. Para ligar uma bomba, ele comanda outra peça que aguenta: um MOSFET, rápido e bom para PWM, ou um relé, que separa os dois circuitos.',
          'O relé tem três contatos. COM é o comum. NO fica aberto até o relé ligar. NC faz o contrário: fica fechado até o relé ligar. Para cortar a energia em um perigo, NC é uma boa escolha.',
          'Trabalhar com a rede elétrica da casa pode matar. Isso é para um eletricista.',
        ],
      },
    ],
    practice: ['casa-campainha', 'casa-quadro-quente'],
    links: [
      { label: 'Arduino: PWM explicado (inglês)', url: `${ARDUINO}/learn/microcontrollers/analog-output/` },
      { label: 'Arduino: exemplos prontos (inglês)', url: `${ARDUINO}/built-in-examples/` },
    ],
    quiz: [
      { ask: 'analogWrite(9, 128) deixa o LED como?', options: ['Apagado', 'Aceso cerca de metade do tempo', 'Piscando uma vez por segundo'], right: 1, why: '128 é a metade de 255. A piscada é rápida demais para o olho.' },
      { ask: 'Seu módulo de relé liga em nível baixo. O que o desliga?', options: ['digitalWrite(7, HIGH)', 'digitalWrite(7, LOW)', 'noTone(7)'], right: 0, why: 'Se LOW liga, HIGH desliga.' },
      { ask: 'Qual comando faz um buzzer passivo tocar?', options: ['digitalWrite', 'analogRead', 'tone'], right: 2, why: 'O passivo precisa de um sinal que oscila.' },
      { ask: 'Você quer ligar uma bomba de 300 mA. Como fazer?', options: ['Direto no pino 13', 'Em dois pinos juntos', 'Por um MOSFET ou relé, com fonte própria'], right: 2, why: 'O pino entrega no máximo 40 mA.' },
      { ask: 'No relé, o contato NO fica como antes de ligar?', options: ['Aberto', 'Fechado', 'Metade aberto'], right: 0, why: 'NO vem de “normalmente aberto”.' },
    ],
  },
  {
    id: 'digital',
    title: 'Sensores de sim ou não',
    summary: 'Botão, porta, presença, toque e distância.',
    lessons: [
      {
        title: 'Ler um pino',
        text: [
          'digitalRead devolve HIGH ou LOW. O sensor já decidiu: há ou não há ímã, dedo, movimento.',
          'Antes de programar, descubra o que o seu sensor manda em cada situação. Neste sistema, o botão em módulo e o sensor de porta com o ímã encostado dão LOW; o de toque e o de presença dão HIGH quando percebem algo.',
        ],
      },
      {
        title: 'O pino que ninguém segura',
        text: [
          'Um pino sem nada ligado pega ruído do ar e lê valores ao acaso. Com um botão solto acontece isso.',
          'INPUT_PULLUP resolve: um resistor dentro da placa segura o pino em HIGH. O botão liga o pino ao GND, então apertado lê LOW.',
        ],
        code: {
          cpp: 'void setup() {\n  pinMode(2, INPUT_PULLUP);\n  pinMode(13, OUTPUT);\n}\n\nvoid loop() {\n  if (digitalRead(2) == LOW) {\n    digitalWrite(13, HIGH);\n  } else {\n    digitalWrite(13, LOW);\n  }\n}\n',
          python: 'def setup():\n    pinMode(2, INPUT_PULLUP)\n    pinMode(13, OUTPUT)\n\ndef loop():\n    if digitalRead(2) == LOW:\n        digitalWrite(13, HIGH)\n    else:\n        digitalWrite(13, LOW)\n',
        },
      },
      {
        title: 'Um aperto, uma ação',
        text: [
          'O loop roda milhares de vezes enquanto o seu dedo aperta. Para armar e desarmar um alarme com o mesmo botão, conte só a mudança: estava solto e agora está apertado.',
          'O contato de metal também quica por alguns milésimos de segundo e parece vários apertos. Um delay de 30 a 50 ms depois da mudança resolve.',
        ],
        code: {
          cpp: 'bool armado = false;\nint antes = HIGH;\n\nvoid setup() {\n  pinMode(2, INPUT_PULLUP);\n  pinMode(13, OUTPUT);\n}\n\nvoid loop() {\n  int agora = digitalRead(2);\n  if (antes == HIGH && agora == LOW) {\n    armado = !armado;\n    delay(40);\n  }\n  antes = agora;\n  digitalWrite(13, armado);\n}\n',
          python: 'armado = False\nantes = HIGH\n\ndef setup():\n    pinMode(2, INPUT_PULLUP)\n    pinMode(13, OUTPUT)\n\ndef loop():\n    global armado, antes\n    agora = digitalRead(2)\n    if antes == HIGH and agora == LOW:\n        armado = not armado\n        delay(40)\n    antes = agora\n    digitalWrite(13, armado)\n',
        },
      },
      {
        title: 'Distância pelo eco',
        text: [
          'O HC-SR04 manda um som agudo e espera o eco. pulseIn mede quantos microssegundos ele levou. Divida por 58 e terá centímetros.',
          'O som bate melhor em superfície lisa e de frente. Almofada absorve; parede inclinada joga o eco para longe.',
        ],
      },
    ],
    practice: ['casa-porta-aberta', 'casa-alarme', 'casa-fechadura', 'mission-sonar'],
    links: [{ label: 'Arduino: pinos digitais (inglês)', url: `${ARDUINO}/learn/microcontrollers/digital-pins/` }],
    quiz: [
      { ask: 'Com INPUT_PULLUP e o botão ligado ao GND, o que se lê quando ele está apertado?', options: ['HIGH', 'LOW', 'Um número de 0 a 1023'], right: 1, why: 'Apertado, o pino vai direto ao GND.' },
      { ask: 'Um pino de entrada sem nada ligado lê o quê?', options: ['Sempre LOW', 'Sempre HIGH', 'Valores ao acaso'], right: 2, why: 'Sem um resistor segurando, ele pega ruído.' },
      { ask: 'A pessoa sentou para ler e a luz com sensor PIR apagou. Por quê?', options: ['O PIR só percebe movimento', 'O PIR mede distância', 'Faltou resistor'], right: 0, why: 'Quem fica parado some para ele. Costuma-se manter a luz acesa por um tempo.' },
      { ask: 'O eco do HC-SR04 levou 580 microssegundos. Qual é a distância?', options: ['58 cm', '5,8 cm', '10 cm'], right: 2, why: '580 ÷ 58 = 10.' },
      { ask: 'Você quer saber se a porta está aberta. Qual sensor combina?', options: ['Sensor magnético com ímã', 'Sensor de som', 'Termômetro'], right: 0, why: 'O ímã vai na porta e o sensor no batente.' },
    ],
  },
  {
    id: 'analogico',
    title: 'Sensores que medem quanto',
    summary: 'Luz, temperatura, umidade e gás, e como escolher o limite.',
    lessons: [
      {
        title: 'De 0 a 1023',
        text: [
          'analogRead transforma a tensão do pino em um número: 0 V vira 0 e 5 V vira 1023. Metade da tensão dá perto de 512.',
          'O número sozinho não diz a unidade. No LM35, cada grau vale 10 mV, então a temperatura é leitura × 500 ÷ 1023.',
        ],
        code: {
          cpp: 'void setup() {\n  Serial.begin(9600);\n}\n\nvoid loop() {\n  int graus = analogRead(A0) * 500L / 1023;\n  Serial.println(graus);\n  delay(500);\n}\n',
          python: 'def setup():\n    pass\n\ndef loop():\n    graus = analogRead(A0) * 500 / 1023\n    print(graus)\n    delay(500)\n',
        },
      },
      {
        title: 'Escolher o limite',
        text: [
          'Não copie o limite da internet. Meça nas duas situações e fique no meio. Se a placa de chuva seca lê 1000 e molhada lê 400, use 700.',
          'Veja também o sentido. Na chuva, o número cai quando molha; na luz do KY-018, ele sobe quando escurece. Errar o sentido faz tudo funcionar ao contrário.',
        ],
      },
      {
        title: 'Parar de piscar',
        text: [
          'Perto do limite a leitura treme e a lâmpada fica ligando e desligando. Use dois limites: liga acima de 650 e desliga só abaixo de 550. No meio, fica como estava.',
          'Outra ajuda é tirar a média de várias leituras seguidas.',
        ],
        code: {
          cpp: 'bool aceso = false;\n\nvoid setup() {\n  pinMode(13, OUTPUT);\n}\n\nvoid loop() {\n  int luz = analogRead(A0);\n  if (luz > 650) {\n    aceso = true;\n  }\n  if (luz < 550) {\n    aceso = false;\n  }\n  digitalWrite(13, aceso);\n  delay(50);\n}\n',
          python: 'aceso = False\n\ndef setup():\n    pinMode(13, OUTPUT)\n\ndef loop():\n    global aceso\n    luz = analogRead(A0)\n    if luz > 650:\n        aceso = True\n    if luz < 550:\n        aceso = False\n    digitalWrite(13, aceso)\n    delay(50)\n',
        },
      },
      {
        title: 'O lugar vale tanto quanto a peça',
        text: [
          'O sensor só sabe o que acontece onde ele está. Um termômetro em cima do fogão não diz a temperatura do quarto. Um sensor de luz ao lado da lâmpada que ele controla vê a própria lâmpada.',
          'O gás de botijão é mais pesado que o ar e se junta perto do chão. O gás encanado natural sobe. O lugar certo muda com o que se quer medir.',
        ],
      },
    ],
    practice: ['casa-chuva-varal', 'casa-geladeira', 'casa-quadro-quente', 'casa-gas'],
    links: [
      { label: 'Arduino: entradas analógicas (inglês)', url: `${ARDUINO}/learn/microcontrollers/analog-input/` },
      { label: 'Makeability Lab: aulas de sensores (inglês)', url: 'https://makeabilitylab.github.io/physcomp/' },
    ],
    quiz: [
      { ask: 'Um sensor entrega 2,5 V no pino A0. Quanto analogRead devolve?', options: ['Perto de 250', 'Perto de 512', '2,5'], right: 1, why: '2,5 V é a metade de 5 V, e 512 é a metade de 1023.' },
      { ask: 'Terra seca lê 530 e molhada lê 350. Qual limite escolher?', options: ['350', '530', '440'], right: 2, why: 'O meio do caminho dá folga para os dois lados.' },
      { ask: 'A luz pisca sem parar no fim da tarde. O que resolve?', options: ['Usar dois limites, um para ligar e outro para desligar', 'Trocar o LED', 'Tirar o resistor'], right: 0, why: 'Entre os dois limites a luz fica como estava.' },
      { ask: 'Onde pôr o sensor para perceber vazamento de botijão?', options: ['No teto', 'Perto do chão', 'No jardim'], right: 1, why: 'Esse gás é mais pesado que o ar.' },
      { ask: 'O LM35 entrega 0,30 V. Qual é a temperatura?', options: ['3 °C', '300 °C', '30 °C'], right: 2, why: 'São 10 mV por grau: 300 mV ÷ 10 = 30.' },
    ],
  },
  {
    id: 'motores',
    title: 'Movimento: motores e servos',
    summary: 'Ponte H, servo, motor de passo e energia para mover.',
    lessons: [
      {
        title: 'Três tipos de motor',
        text: [
          'Motor comum gira livre enquanto tem energia: bom para rodas e hélices. Servo vai até um ângulo e fica: bom para garras e cancelas. Motor de passo anda em passinhos exatos: bom para máquinas.',
          'Escolha pela pergunta. Precisa rodar sem parar? Motor comum. Precisa parar em 90°? Servo. Precisa andar 2,5 mm certinhos? Motor de passo.',
        ],
      },
      {
        title: 'Servo',
        text: [
          'O servo tem três fios: GND, energia e sinal. O ângulo é dito pela largura de um pulso, e a biblioteca Servo cuida disso.',
          'Mudar devagar evita trancos. Mova alguns graus por vez, com uma pausa curta.',
        ],
        code: {
          cpp: '#include <Servo.h>\nServo porta;\n\nvoid setup() {\n  porta.attach(9);\n}\n\nvoid loop() {\n  porta.write(0);\n  delay(1000);\n  porta.write(90);\n  delay(1000);\n}\n',
          python: 'porta = Servo(9)\n\ndef setup():\n    pass\n\ndef loop():\n    porta.write(0)\n    delay(1000)\n    porta.write(90)\n    delay(1000)\n',
        },
      },
      {
        title: 'Ponte H',
        text: [
          'Para inverter um motor é preciso inverter a corrente. A ponte H faz isso com dois pinos: um HIGH e o outro LOW anda para a frente; ao contrário, para trás; os dois iguais, para.',
          'Com PWM em um dos pinos você controla a força. Um robô de duas rodas vira quando uma roda anda mais que a outra.',
        ],
      },
      {
        title: 'Energia para mover',
        text: [
          'Ao arrancar, um motor puxa várias vezes a corrente normal. A tensão cai e a placa reinicia. Se o seu robô reinicia sozinho ao andar, comece olhando a bateria.',
          'Use bateria própria para os motores, una os GNDs e ponha um capacitor grande perto da ponte H.',
        ],
      },
    ],
    practice: ['mission-motor', 'casa-toldo-varal', 'casa-ventilador', 'casa-portao'],
    links: [
      { label: 'Arduino: servos (inglês)', url: `${ARDUINO}/learn/electronics/servo-motors/` },
      { label: 'SparkFun: escolher o motor certo (inglês)', url: 'https://learn.sparkfun.com/tutorials/motors-and-selecting-the-right-one' },
    ],
    quiz: [
      { ask: 'Você quer abrir uma cancela até 90° e parar. Qual motor?', options: ['Servo', 'Motor comum', 'Motor de vibração'], right: 0, why: 'O servo vai até o ângulo e segura.' },
      { ask: 'Como se inverte o giro de um motor com ponte H?', options: ['Aumentando a tensão', 'Trocando qual dos dois pinos está em HIGH', 'Tirando o GND'], right: 1, why: 'Isso inverte o sentido da corrente no motor.' },
      { ask: 'O robô reinicia toda vez que arranca. Causa mais provável?', options: ['Código comprido', 'Roda pequena', 'A tensão cai com a corrente do motor'], right: 2, why: 'O arranque puxa muita corrente e a placa fica sem tensão.' },
      { ask: 'Com a roda direita mais rápida que a esquerda, para onde o robô vai?', options: ['Para a esquerda', 'Para a direita', 'Em linha reta'], right: 0, why: 'A roda mais rápida dá a volta por fora.' },
      { ask: 'Posso ligar um motor direto no pino do Arduino?', options: ['Sim, se for pequeno', 'Não, use uma ponte H ou outro driver', 'Sim, com PWM'], right: 1, why: 'O motor puxa mais corrente do que o pino aguenta e devolve picos de tensão.' },
    ],
  },
  {
    id: 'memoria',
    title: 'Programas com memória',
    summary: 'Lembrar o que aconteceu, contar o tempo e saber em que situação a casa está.',
    lessons: [
      {
        title: 'Variável é memória',
        text: [
          'Um programa que só olha para o agora esquece tudo a cada volta do loop. Para lembrar que o portão está aberto ou que já passaram três cartas, guarde isso em uma variável criada fora do loop.',
          'Em Python, para mudar dentro de uma função uma variável criada fora dela, escreva global e o nome. Sem isso ele cria outra, que some no fim da volta.',
          'Essa memória vive enquanto há energia. Se a luz cair, o programa recomeça com os valores do início.',
        ],
      },
      {
        title: 'Acontecimento não é estado',
        text: [
          '“O botão está apertado” é um estado e dura muitas voltas. “O botão foi apertado” é um acontecimento e vale uma vez. Para pegar o acontecimento, compare a leitura de agora com a da volta anterior.',
          'No exemplo, cada aperto troca a luz. Sem a variável antes, ela trocaria dezenas de vezes por segundo.',
        ],
        code: {
          cpp: `bool aceso = false;
int antes = HIGH;

void setup() {
  pinMode(2, INPUT);
  pinMode(11, OUTPUT);
}

void loop() {
  int botao = digitalRead(2);
  if (botao == LOW && antes == HIGH) aceso = !aceso;
  antes = botao;
  digitalWrite(11, aceso ? HIGH : LOW);
  delay(20);
}`,
          python: `aceso = False
antes = HIGH

def setup():
    pinMode(2, INPUT)
    pinMode(11, OUTPUT)

def loop():
    global aceso, antes
    botao = digitalRead(2)
    if botao == LOW and antes == HIGH:
        aceso = not aceso
    antes = botao
    digitalWrite(11, HIGH if aceso else LOW)
    delay(20)`,
        },
      },
      {
        title: 'O relógio da placa',
        text: [
          'millis() diz há quantos milissegundos a placa está ligada. Guarde esse número quando algo acontece e depois subtraia: agora menos guardado é o tempo que passou.',
          'Com isso você faz três coisas diferentes. Prolongar: a luz fica acesa mais um pouco. Exigir: o alarme só toca se o sinal durar. Limitar: a cafeteira desliga sozinha.',
          'O programa não para, como pararia com um delay longo. Ele continua ouvindo os sensores enquanto conta.',
        ],
        code: {
          cpp: `long ultimo = -2000;

void setup() {
  pinMode(2, INPUT);
  pinMode(6, OUTPUT);
}

void loop() {
  long agora = millis();
  if (digitalRead(2) == HIGH) ultimo = agora;
  digitalWrite(6, agora - ultimo < 2000 ? HIGH : LOW);
  delay(20);
}`,
          python: `ultimo = -2000

def setup():
    pinMode(2, INPUT)
    pinMode(6, OUTPUT)

def loop():
    global ultimo
    agora = millis()
    if digitalRead(2) == HIGH:
        ultimo = agora
    digitalWrite(6, HIGH if agora - ultimo < 2000 else LOW)
    delay(20)`,
        },
      },
      {
        title: 'Histerese: dois limites',
        text: [
          'Perto de um limite, a leitura sobe e desce um pouquinho, e a saída fica ligando e desligando. Use um limite para ligar e outro para desligar. No meio, não mande nada: fica como estava.',
          'Repare que são dois “se” separados. Um “senão” estragaria a memória, porque daria uma ordem também no meio.',
        ],
        code: {
          cpp: `void setup() {
  pinMode(5, OUTPUT);
}

void loop() {
  int calor = analogRead(A0);
  if (calor > 57) digitalWrite(5, HIGH);
  if (calor < 51) digitalWrite(5, LOW);
  delay(50);
}`,
          python: `def setup():
    pinMode(5, OUTPUT)

def loop():
    calor = analogRead(A0)
    if calor > 57:
        digitalWrite(5, HIGH)
    if calor < 51:
        digitalWrite(5, LOW)
    delay(50)`,
        },
      },
      {
        title: 'Máquina de estados',
        text: [
          'Um alarme pode estar desligado, vigiando ou disparado. O mesmo movimento vale coisas diferentes em cada situação. Guarde a situação em uma variável e pergunte primeiro por ela.',
          'Antes de programar, desenhe um círculo para cada estado e uma seta para cada mudança, com o que a provoca. Se uma seta não tem motivo, falta alguma coisa. Se um círculo não tem saída, o programa vai travar ali.',
        ],
      },
    ],
    practice: ['casa-portao-botao', 'casa-bomba-sol', 'casa-bicicleta-esbarrao', 'casa-batida-secreta', 'casa-contar-pessoas', 'casa-hora-tela'],
    links: [
      { label: 'Arduino: exemplo de piscar sem delay (inglês)', url: 'https://docs.arduino.cc/built-in-examples/digital/BlinkWithoutDelay/' },
      { label: 'Arduino: perceber a mudança de um botão (inglês)', url: 'https://docs.arduino.cc/built-in-examples/digital/StateChangeDetection/' },
    ],
    quiz: [
      { ask: 'Onde criar a variável que lembra se o portão está aberto?', options: ['Dentro do loop', 'Fora do loop', 'Tanto faz'], right: 1, why: 'Criada dentro, ela recomeça do zero a cada volta.' },
      { ask: 'Você segura o botão e a luz troca sem parar. O que falta?', options: ['Um delay maior', 'Outro botão', 'Comparar com a leitura anterior'], right: 2, why: 'Só a passagem de solto para apertado deve trocar a luz.' },
      { ask: 'ultimo guarda 4000 e millis() dá 5500. Quanto tempo passou?', options: ['1,5 segundo', '5,5 segundos', '9,5 segundos'], right: 0, why: '5500 − 4000 = 1500 ms.' },
      { ask: 'A bomba liga abaixo de 30% e desliga acima de 85%. O que ela faz em 50%?', options: ['Sempre liga', 'Continua como estava', 'Sempre desliga'], right: 1, why: 'Entre os dois limites o programa não manda nada.' },
      { ask: 'Um cano estourou, e o piso secou. Quem deve reabrir a água?', options: ['Uma pessoa, depois do conserto', 'O próprio sensor', 'Um temporizador'], right: 0, why: 'O sensor só sabe que secou, e não que o cano foi consertado.' },
    ],
  },
  {
    id: 'casa',
    title: 'Casa inteligente',
    summary: 'Como sensores, placa e aparelhos trabalham juntos, com energia e segurança.',
    lessons: [
      {
        title: 'Sentir, decidir, agir',
        text: [
          'Todo projeto da casa tem três partes. O sensor transforma algo do mundo em tensão. A placa lê essa tensão e decide. A saída devolve a decisão ao mundo, com luz, som, movimento ou um aparelho ligado.',
          'E há a quarta parte: o próprio mundo. A bomba enche a caixa, e o sensor vê a água subir. Quando o que a saída faz volta para o sensor, o sistema se corrige sozinho.',
          'Se algo falha, siga o caminho nessa ordem. O sensor mudou o número? A placa entendeu? A saída recebeu a ordem?',
        ],
      },
      {
        title: 'Escolher a peça e o lugar',
        text: [
          'Pergunte o que muda quando a coisa acontece. Porta aberta: o ímã se afasta. TV ligada: passa corrente. Vento forte: o poste treme. Às vezes não existe peça para a coisa, mas existe para o efeito.',
          'Depois pense no lugar. O sensor só conhece o que chega até ele. Um termômetro na sala não sabe da casinha do cachorro, e um sensor de luz ao lado da lâmpada vai enganar a si mesmo.',
        ],
      },
      {
        title: 'Corrente, tensão e consumo',
        text: [
          'Tensão, em volts, é a força que empurra. Corrente, em ampères, é o quanto passa. A potência é uma vezes a outra: 127 V × 2 A = 254 W. Potência vezes tempo é o que aparece na conta de luz.',
          'O sensor de corrente entra no caminho do fio e lê perto de 512 sem corrente. O de tensão divide por 5 para caber na entrada de 5 V da placa.',
          'O pino do Arduino entrega no máximo 40 mA, e o ideal é ficar em 20. Para uma lâmpada, uma bomba ou uma TV, ele aciona um relé, e o relé aguenta o aparelho.',
        ],
      },
      {
        title: 'Uma regra pede, outra permite',
        text: [
          'A horta precisa de água: isso é um pedido. Há água no tonel e não está sol: isso é uma permissão. Escreva cada uma em sua variável e junte no fim. O programa fica fácil de ler e de consertar.',
          'Quando duas regras brigam, decida antes qual manda. Quase sempre deve ganhar a que evita machucar alguém ou quebrar algo.',
        ],
        code: {
          cpp: `void setup() {
  pinMode(7, OUTPUT);
  digitalWrite(7, HIGH);
}

void loop() {
  bool precisa = analogRead(A0) > 465;
  bool pode = analogRead(A1) > 298;
  digitalWrite(7, precisa && pode ? LOW : HIGH);
  delay(50);
}`,
          python: `def setup():
    pinMode(7, OUTPUT)
    digitalWrite(7, HIGH)

def loop():
    precisa = analogRead(A0) > 465
    pode = analogRead(A1) > 298
    digitalWrite(7, LOW if precisa and pode else HIGH)
    delay(50)`,
        },
      },
      {
        title: 'E se falhar?',
        text: [
          'Um fio solta, a energia cai, o sensor molha. Pergunte como a casa fica em cada caso e escolha o jeito menos perigoso: o portão não fecha em cima de ninguém, e a água fica cortada.',
          'Aqui a casa é simulada, e você pode errar à vontade. Na de verdade, fogo, gás, rede elétrica e portão pedem equipamento certificado e um profissional. O Arduino serve para aprender e para avisar, e não para ser a única proteção.',
        ],
      },
    ],
    practice: ['casa-tv-esquecida', 'casa-painel', 'casa-tomada-economica', 'casa-rega-tonel', 'casa-toldo-vento', 'casa-horta-completa'],
    links: [
      { label: 'Khan Academy: circuitos elétricos em português', url: 'https://pt.khanacademy.org/science/physics/circuits-topic' },
      { label: 'PhET: monte circuitos no navegador, em português', url: 'https://phet.colorado.edu/pt_BR/simulations/circuit-construction-kit-dc' },
    ],
    quiz: [
      { ask: 'O alarme não toca. O que conferir primeiro?', options: ['A cor do fio', 'Se o número do sensor muda', 'O nome do projeto'], right: 1, why: 'Siga o caminho: sensor, placa, saída.' },
      { ask: 'Um aparelho de 127 V puxa 2 A. Qual a potência?', options: ['64 W', '129 W', '254 W'], right: 2, why: 'Potência é tensão vezes corrente: 127 × 2 = 254.' },
      { ask: 'Sem corrente nenhuma, o que o sensor de corrente lê?', options: ['Perto de 512', '0', '1023'], right: 0, why: 'O zero dele fica no meio da escala, porque a corrente pode ir para os dois lados.' },
      { ask: 'Por que usar um relé para ligar uma bomba?', options: ['Para ela girar mais devagar', 'Porque o pino não aguenta a corrente dela', 'Para medir a água'], right: 1, why: 'O pino só move o contato. A corrente grande passa pelo relé.' },
      { ask: 'Chove e venta forte. O toldo abre ou recolhe?', options: ['Abre, por causa da roupa', 'Fica trocando', 'Recolhe, para não quebrar'], right: 2, why: 'Ganha a regra que evita o estrago maior.' },
    ],
  },
  {
    id: 'comunicacao',
    title: 'Telas, módulos e comunicação',
    summary: 'Serial, I²C, SPI e módulos que já entregam o dado pronto.',
    lessons: [
      {
        title: 'Conversar por fios',
        text: [
          'Serial usa um fio para falar e outro para ouvir, cruzados: o TX de um vai no RX do outro. É a conversa entre duas peças.',
          'I²C usa dois fios, SDA e SCL, para várias peças. Cada uma tem um endereço, como o número de uma casa. No Uno, SDA é o A4 e SCL é o A5.',
          'SPI usa mais fios e é mais rápido. É o caso do cartão SD e de algumas telas.',
        ],
      },
      {
        title: 'Bibliotecas',
        text: [
          'Ninguém escreve tudo do zero. Uma biblioteca é código pronto que sabe falar com a peça. No Arduino IDE, procure o nome da peça em Ferramentas, Gerenciar bibliotecas.',
          'Aqui na simulação funcionam os comandos do Arduino e as bibliotecas mais usadas: Servo, telas LCD e OLED, DHT, fita de LED, teclado, relógio, balança e várias outras. Use a mesma linha #include da placa real. Se a peça não responder, o monitor serial diz qual fio conferir.',
        ],
      },
      {
        title: 'Sem fio',
        text: [
          'Bluetooth serve para comandar de perto, pelo celular. Wi-Fi liga o projeto à rede da casa. LoRa manda poucos dados a quilômetros. RFID lê um cartão encostado.',
          'Pense no que você precisa: distância, quantidade de dados e bateria. Nenhum ganha nos três.',
          'Se o projeto entra na internet, use senha forte e nunca publique o código com a senha do Wi-Fi dentro.',
        ],
      },
    ],
    practice: ['cold-chain'],
    links: [
      { label: 'Arduino: I²C (inglês)', url: `${ARDUINO}/learn/communication/wire/` },
      { label: 'Arduino: SPI (inglês)', url: `${ARDUINO}/learn/communication/spi/` },
    ],
    quiz: [
      { ask: 'Em uma ligação serial, o TX de uma peça vai em qual pino da outra?', options: ['TX', 'RX', 'GND'], right: 1, why: 'Quem fala se liga em quem ouve.' },
      { ask: 'Como várias peças dividem os dois fios do I²C?', options: ['Falam todas juntas', 'Cada uma tem uma cor de fio', 'Cada uma tem um endereço'], right: 2, why: 'A placa chama pelo endereço e só aquela responde.' },
      { ask: 'No Arduino Uno, quais são os pinos do I²C?', options: ['A4 e A5', '0 e 1', '9 e 10'], right: 0, why: 'SDA é o A4 e SCL é o A5.' },
      { ask: 'Um sensor no sítio, a 2 km, manda uma temperatura por hora. Qual rádio combina?', options: ['Bluetooth', 'RFID', 'LoRa'], right: 2, why: 'LoRa vai longe, gasta pouco e manda poucos dados.' },
      { ask: 'O que é uma biblioteca?', options: ['Código pronto para usar uma peça', 'Uma caixa de componentes', 'Um tipo de cabo'], right: 0, why: 'Ela esconde os detalhes da conversa com a peça.' },
    ],
  },
  {
    id: 'linha',
    title: 'Seguidor de linha',
    summary: 'Do primeiro robô ao controle PID.',
    lessons: [
      {
        title: 'Como ele enxerga',
        text: [
          'Cada sensor manda luz infravermelha no chão. O branco devolve bastante e o preto quase nada. Com dois sensores ao lado da linha, quando um vê preto o robô vira para aquele lado.',
          'Sensores mais à frente avisam a curva antes, mas balançam mais. A altura também conta: perto do chão, de 3 a 10 mm, a leitura é mais firme.',
        ],
      },
      {
        title: 'Virar o quanto precisa',
        text: [
          'Ligar e desligar rodas funciona, mas o robô anda em zigue-zague. Melhor é medir quanto a linha fugiu do centro, o erro, e corrigir na mesma medida. É o controle proporcional, o P.',
          'O D olha se o erro está crescendo ou diminuindo e segura o balanço. O I soma erros antigos e tira um desvio que nunca some. Quase todo seguidor anda bem só com P e D.',
        ],
      },
      {
        title: 'Ajustar na pista',
        text: [
          'Comece devagar e só com P. Aumente até ele balançar e volte um pouco. Ponha D até o balanço sumir. Só depois suba a velocidade, um pouco por vez.',
          'Mude um número por vez e anote o tempo da volta. Na aba Arena você repete a mesma pista quantas vezes quiser.',
        ],
      },
    ],
    practice: ['mission-line', 'line-follower', 'line-camera'],
    links: [{ label: 'Pybricks: Python para robôs LEGO (inglês)', url: 'https://pybricks.com/' }],
    quiz: [
      { ask: 'Por que o sensor distingue a linha preta?', options: ['O preto devolve pouca luz', 'O preto é mais quente', 'O preto conduz energia'], right: 0, why: 'O sensor mede a luz que volta.' },
      { ask: 'O que é o erro no controle do seguidor?', options: ['Um defeito no código', 'O tempo da volta', 'O quanto a linha está longe do centro do robô'], right: 2, why: 'A correção é calculada a partir dele.' },
      { ask: 'O robô segue a linha, mas balança muito. O que tentar?', options: ['Aumentar mais o P', 'Baixar um pouco o P ou aumentar o D', 'Aumentar a velocidade'], right: 1, why: 'P alto demais corrige com exagero; o D segura.' },
      { ask: 'Qual a ordem certa do ajuste?', options: ['Velocidade, D, P', 'P devagar, depois D, depois velocidade', 'Tudo ao mesmo tempo'], right: 1, why: 'Mudando uma coisa por vez você sabe o que melhorou.' },
      { ask: 'O que acontece se os sensores ficam muito altos?', options: ['A leitura fica fraca e confusa', 'O robô fica mais rápido', 'Nada'], right: 0, why: 'A luz se espalha antes de voltar.' },
    ],
  },
  {
    id: 'competicao',
    title: 'OBR e sumô',
    summary: 'O que cada prova pede e como treinar.',
    lessons: [
      {
        title: 'A prova de resgate da OBR',
        text: [
          'O robô segue uma linha preta sem ajuda. No caminho há falhas na linha, cruzamentos, obstáculos, lombadas e rampas. Marcas verdes dizem para que lado virar.',
          'No fim fica a área de resgate, onde o robô procura as vítimas e as leva ao lugar certo.',
          'As regras mudam a cada ano. Baixe sempre a versão atual no site oficial antes de projetar o robô.',
        ],
      },
      {
        title: 'Estratégia vale ponto',
        text: [
          'Um robô que termina devagar costuma pontuar mais que um rápido que se perde. Resolva primeiro o que aparece mais: linha, falhas e curvas fechadas.',
          'Escreva o programa em estados: seguindo, desviando, subindo, resgatando. Cada estado tem um jeito de agir e uma condição de saída.',
        ],
      },
      {
        title: 'Sumô de robôs',
        text: [
          'Dois robôs tentam empurrar o outro para fora do dojô, um círculo preto com borda branca. Sensores embaixo veem a borda; sensores na frente acham o adversário.',
          'Ganha quem tem aderência: peso no limite, centro de massa baixo e pneus limpos. Uma rampa na frente levanta o rival e tira o apoio dele.',
          'A regra mais importante do código é a borda. Fugir dela vem antes de atacar.',
        ],
      },
      {
        title: 'A garra do robô de sumô',
        text: [
          'A garra é a parte da frente, onde um robô bate no outro. A mais comum é a lâmina reta: rente ao chão, ela entra por baixo e tira o peso das rodas do rival.',
          'O formato muda a luta. A quilha em V desvia quem vem de frente. A boca e a pinça seguram, para o rival não escapar de lado. Dentes finos entram rápido e aproveitam os vãos do outro. Dobradiça e mola mantêm a ponta colada no chão. O escudo quase não deixa ninguém entrar por baixo, mas também levanta pouco.',
          'Não existe a melhor de todas. Na oficina, troque só a garra, treine contra os robôs da casa e compare os resultados. Mudar uma coisa por vez mostra o que de fato ajudou.',
          'Braços e bandeiras abrem depois da largada. Antes de montar um robô real, confira se o regulamento da sua prova permite.',
        ],
      },
    ],
    practice: ['obr-tiles', 'obr-green', 'mini-sumo'],
    links: [
      { label: 'OBR: site oficial e regulamentos', url: 'https://obr.robocup.org.br/' },
      { label: 'RoboCup Brasil', url: 'https://robocup.org.br/wp/' },
    ],
    quiz: [
      { ask: 'Na pista de resgate, o que a marca verde indica?', options: ['Fim da prova', 'Para que lado virar no cruzamento', 'Onde parar para carregar'], right: 1, why: 'O robô precisa ler a marca antes do cruzamento.' },
      { ask: 'No sumô, o que o robô deve verificar primeiro?', options: ['A borda do dojô', 'O tempo de luta', 'A cor do rival'], right: 0, why: 'Atacar sem olhar a borda é sair sozinho.' },
      { ask: 'Seu robô é rápido e se perde em metade das voltas. O que fazer?', options: ['Trocar a cor do chassi', 'Aumentar a velocidade', 'Diminuir até ele terminar sempre'], right: 2, why: 'Terminar vale mais. A velocidade vem depois.' },
      { ask: 'Para que serve a rampa na frente do robô de sumô?', options: ['Deixar mais leve', 'Levantar o rival e tirar o apoio dele', 'Refrescar o motor'], right: 1, why: 'Sem as rodas bem no chão, ele não empurra.' },
      { ask: 'Onde conferir as regras deste ano?', options: ['No site oficial da competição', 'Em um vídeo antigo', 'Com o time do ano passado'], right: 0, why: 'O regulamento muda de um ano para o outro.' },
    ],
  },
  {
    id: 'lego',
    title: 'EV3 e SPIKE',
    summary: 'Motores, sensores, blocos e Python nos robôs LEGO.',
    lessons: [
      {
        title: 'O bloco e as portas',
        text: [
          'No EV3, os motores vão nas portas A, B, C e D, e os sensores nas portas 1 a 4. No SPIKE Prime há seis portas, de A a F, e qualquer uma aceita motor ou sensor.',
          'Diga ao programa em que porta está cada coisa. Porta trocada é o motivo mais comum de o robô não obedecer.',
        ],
      },
      {
        title: 'Andar e virar com precisão',
        text: [
          'Os motores LEGO contam os graus que giraram. Para andar uma distância, use a roda: distância = diâmetro × 3,14 × voltas. Uma roda de 5,6 cm anda 17,6 cm por volta.',
          'Para virar, dá para calcular pela distância entre as rodas ou usar o giroscópio. O giroscópio precisa ficar parado ao ligar, para achar o zero.',
        ],
      },
      {
        title: 'Sensor de cor na linha',
        text: [
          'No modo de luz refletida, o sensor dá de 0 a 100: preto dá pouco, branco dá muito. Mire no meio dos dois e siga a borda da linha, não o centro.',
          'Meça preto e branco no local da prova. A luz da sala muda os números.',
        ],
      },
      {
        title: 'Blocos ou Python',
        text: [
          'Na aba EV3 e SPIKE você monta o caminho com blocos ou escreve em Python, e o robô anda na pista virtual. O SPIKE também aceita uma câmera na simulação.',
          'Comece com blocos para entender a ordem das ações. Passe para Python quando o programa ficar comprido.',
        ],
      },
    ],
    practice: ['mission-lego-moves', 'mission-lego-line', 'lego-spike', 'lego-ev3'],
    links: [
      { label: 'LEGO Education: aulas em português', url: 'https://education.lego.com/pt-br/lessons/' },
      { label: 'Pybricks: Python nos dois robôs (inglês)', url: 'https://pybricks.com/' },
    ],
    quiz: [
      { ask: 'No EV3, onde se liga o sensor de cor?', options: ['Nas portas 1 a 4', 'Nas portas A a D', 'Em qualquer uma'], right: 0, why: 'A a D são dos motores. No SPIKE é que qualquer porta serve.' },
      { ask: 'Uma roda anda 17,6 cm por volta. Quantas voltas para 88 cm?', options: ['3', '10', '5'], right: 2, why: '88 ÷ 17,6 = 5.' },
      { ask: 'Preto lê 10 e branco lê 80. Qual valor mirar para seguir a borda?', options: ['10', '45', '80'], right: 1, why: 'O meio entre os dois é 45.' },
      { ask: 'O que fazer ao ligar um robô com giroscópio?', options: ['Deixá-lo parado', 'Girá-lo uma volta', 'Virá-lo de cabeça para baixo'], right: 0, why: 'Ele usa esse momento para achar o zero.' },
      { ask: 'O robô funcionava em casa e erra na competição. O que refazer?', options: ['O chassi', 'A medida de preto e branco', 'O nome do programa'], right: 1, why: 'A luz do lugar muda a leitura.' },
    ],
  },
  {
    id: 'montagem',
    title: 'Peças em 3D e montagem',
    summary: 'Desenhar, imprimir e montar um robô que para em pé.',
    lessons: [
      {
        title: 'Desenhar uma peça',
        text: [
          'Na aba CAD 3D quase tudo nasce de um desenho plano que ganha altura. Comece pelo contorno, dê a espessura e só depois faça os furos.',
          'Meça a peça real com paquímetro e trabalhe em milímetros. Furo para parafuso M3 costuma ter 3,2 a 3,4 mm, porque o plástico encolhe um pouco.',
        ],
      },
      {
        title: 'Pensar na impressão',
        text: [
          'A impressora faz camada sobre camada. Uma parte solta no ar cai: vire a peça ou use suporte. A peça quebra mais fácil entre as camadas, então deite o que vai sofrer força.',
          'Parede de 2 a 3 mm serve para a maioria dos suportes. Exporte em STL e abra no programa da impressora.',
        ],
      },
      {
        title: 'Peso e equilíbrio',
        text: [
          'O centro de massa é o ponto em que o peso se equilibra. Quanto mais baixo e mais perto das rodas motrizes, mais firme e com mais tração fica o robô.',
          'A bateria é o mais pesado: use-a para acertar o equilíbrio. A aba Montagem mostra a massa e o centro de massa enquanto você move as peças.',
        ],
      },
    ],
    practice: ['mission-own-robot', 'blank'],
    links: [{ label: 'FreeCAD: programa livre de desenho 3D, com guia em português', url: 'https://wiki.freecad.org/Main_Page/pt-br' }],
    quiz: [
      { ask: 'Que furo desenhar para um parafuso M3 passar?', options: ['3,0 mm exatos', '3,2 a 3,4 mm', '5 mm'], right: 1, why: 'A folga compensa o plástico, que encolhe.' },
      { ask: 'Onde a peça impressa quebra mais fácil?', options: ['Entre as camadas', 'No meio de uma camada', 'Nos cantos de cima'], right: 0, why: 'A união entre camadas é mais fraca que o fio inteiro.' },
      { ask: 'O robô tomba para a frente ao frear. O que ajuda?', options: ['Bateria mais alta', 'Rodas mais lisas', 'Bateria mais baixa e para trás'], right: 2, why: 'Isso baixa e recua o centro de massa.' },
      { ask: 'Qual arquivo levar para a impressora 3D?', options: ['STL', 'JPG', 'MP3'], right: 0, why: 'O STL descreve a forma; o programa da impressora a divide em camadas.' },
      { ask: 'Uma parte da peça fica solta no ar. O que fazer?', options: ['Imprimir mais rápido', 'Virar a peça ou usar suporte', 'Nada, ela gruda sozinha'], right: 1, why: 'Cada camada precisa de algo embaixo.' },
    ],
  },
];

export const findModule = (id: string | null | undefined): StudyModule | undefined => STUDY_MODULES.find((m) => m.id === id);
