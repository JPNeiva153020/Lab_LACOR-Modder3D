import type { Challenge } from './types.js';

/** Terceira leva, nível inicial: um sensor, uma decisão e uma saída. */
export const HOUSE_CHALLENGES_3: Challenge[] = [
  {
    id: 'casa-correio',
    title: 'Chegou carta',
    level: 'inicial',
    summary: 'Uma luz na sala acende quando a carta cai na caixa.',
    brief: 'Minha mãe tem 78 anos e vai até o portão três vezes por dia para ver se chegou carta. Quase sempre volta de mãos vazias.',
    goal: 'O LED amarelo da sala acende enquanto houver carta na caixa e apaga quando ela é retirada.',
    sensors: [
      { ask: 'Como a caixa vai perceber a carta?', part: 'feixe', options: ['feixe', 'som', 'temp'], spots: ['correio'], why: 'A carta fica no meio da fenda e corta o feixe de luz. Papel não faz barulho nem esquenta.' },
    ],
    outputs: [{ part: 'amarelo', device: 'luzAviso', label: 'Aviso na sala' }],
    phases: [
      { say: 'Caixa vazia.', secs: 1.2, read: [false], want: { amarelo: 'off' }, house: { sky: 'dia' } },
      { say: 'O carteiro deixa uma carta.', secs: 1.6, read: [true], want: { amarelo: 'on' }, house: { sky: 'dia', person: 'correio', mail: 1 } },
      { say: 'Ele vai embora e a carta fica.', secs: 1.5, read: [true], want: { amarelo: 'on' }, house: { sky: 'dia', mail: 1 } },
      { say: 'Você busca a carta.', secs: 1.5, read: [false], want: { amarelo: 'off' }, house: { sky: 'dia', person: 'correio' } },
    ],
    hints: [
      'O sensor só responde sim ou não: algo cortou o feixe, ou não.',
      'Com a carta na fenda, digitalRead(2) dá HIGH.',
      'Se digitalRead(2) for HIGH, digitalWrite(12, HIGH). Senão, LOW.',
    ],
    language: { best: 'blocks', why: 'Uma pergunta de sim ou não cabe em um bloco “se, senão”.' },
    study: 'digital',
    solution: {
      cpp: `void setup() {
  pinMode(2, INPUT);
  pinMode(12, OUTPUT);
}

void loop() {
  if (digitalRead(2) == HIGH) {
    digitalWrite(12, HIGH);
  } else {
    digitalWrite(12, LOW);
  }
}`,
      python: `def setup():
    pinMode(2, INPUT)
    pinMode(12, OUTPUT)

def loop():
    if digitalRead(2) == HIGH:
        digitalWrite(12, HIGH)
    else:
        digitalWrite(12, LOW)`,
    },
  },
  {
    id: 'casa-pote-vazio',
    title: 'Pote do cachorro vazio',
    level: 'inicial',
    summary: 'Avisa na sala quando a água do cachorro está acabando.',
    brief: 'No calor o Thor bebe tudo em uma tarde. Como o pote fica no fundo do quintal, só descubro quando ele vem me chamar com a língua de fora.',
    goal: 'O LED amarelo acende com menos de 30% de água no pote e apaga quando alguém enche.',
    sensors: [
      { ask: 'Como saber quanta água sobrou?', part: 'agua', options: ['chuva', 'solo', 'agua'], spots: ['pote'], why: 'Mergulhado no pote, o sensor de nível lê menos à medida que a água baixa.' },
    ],
    outputs: [{ part: 'amarelo', device: 'luzAviso', label: 'Aviso na sala' }],
    phases: [
      { say: 'Pote cheio: 85%.', secs: 1.3, read: [85], want: { amarelo: 'off' }, house: { sky: 'dia', bowl: 0.85, dog: 'dorme' } },
      { say: 'Ele bebeu um pouco: 55%.', secs: 1.4, read: [55], want: { amarelo: 'off' }, house: { sky: 'dia', bowl: 0.55, dog: 'acordado' } },
      { say: 'Quase seco: 10%.', secs: 1.9, read: [10], want: { amarelo: 'on' }, house: { sky: 'dia', bowl: 0.1, dog: 'acordado', heat: true } },
      { say: 'Alguém enche o pote.', secs: 1.5, read: [85], want: { amarelo: 'off' }, house: { sky: 'dia', bowl: 0.85, dog: 'acordado' } },
    ],
    hints: [
      'Aqui o problema é a falta de água. A leitura cai junto com o nível.',
      'Com 55% a leitura fica perto de 490. Com 10%, perto de 210. O limite de 30% dá cerca de 360.',
      'Se analogRead(A0) for menor que 360, digitalWrite(12, HIGH). Senão, LOW.',
    ],
    language: { best: 'blocks', why: 'É igual ao alarme da caixa d’água, só que com o sinal de menor.' },
    study: 'analogico',
    solution: {
      cpp: `void setup() {
  pinMode(12, OUTPUT);
}

void loop() {
  if (analogRead(A0) < 360) {
    digitalWrite(12, HIGH);
  } else {
    digitalWrite(12, LOW);
  }
  delay(50);
}`,
      python: `def setup():
    pinMode(12, OUTPUT)

def loop():
    if analogRead(A0) < 360:
        digitalWrite(12, HIGH)
    else:
        digitalWrite(12, LOW)
    delay(50)`,
    },
  },
  {
    id: 'casa-remedios',
    title: 'Armário de remédios',
    level: 'inicial',
    summary: 'Apita quando a portinha dos remédios é aberta.',
    brief: 'Minha filha de 3 anos aprendeu a subir na cama e alcança o armário de remédios. Preciso ouvir na mesma hora se aquela portinha abrir.',
    goal: 'O alarme toca com o armário aberto e para quando ele é fechado.',
    sensors: [
      { ask: 'Como saber que a portinha abriu?', part: 'ima', options: ['presenca', 'ima', 'som'], spots: ['remedios'], why: 'O ímã vai na portinha e o sensor na borda. O sensor de presença apitaria sempre que alguém andasse no quarto.' },
    ],
    outputs: [{ part: 'buzzer', device: 'sirene', label: 'Alarme' }],
    phases: [
      { say: 'Armário fechado.', secs: 1.2, read: [true], want: { buzzer: 'off' }, house: { sky: 'dia' } },
      { say: 'Alguém anda pelo quarto.', secs: 1.3, read: [true], want: { buzzer: 'off' }, house: { sky: 'dia', person: 'quarto' } },
      { say: 'A portinha abre.', secs: 1.8, read: [false], want: { buzzer: 'on' }, house: { sky: 'dia', medicineOpen: true } },
      { say: 'Você fecha o armário.', secs: 1.4, read: [true], want: { buzzer: 'off' }, house: { sky: 'dia' } },
    ],
    hints: [
      'O ímã encostado quer dizer fechado. Você quer o contrário disso.',
      'Com a portinha aberta o ímã fica longe, e digitalRead(2) dá HIGH.',
      'Se digitalRead(2) for HIGH, tone(8, 2200). Senão, noTone(8).',
    ],
    language: { best: 'blocks', why: 'Dá para testar os dois casos trocando só um ajuste da peça.' },
    study: 'digital',
    solution: {
      cpp: `void setup() {
  pinMode(2, INPUT);
  pinMode(8, OUTPUT);
}

void loop() {
  if (digitalRead(2) == HIGH) {
    tone(8, 2200);  // ímã longe: armário aberto
  } else {
    noTone(8);
  }
}`,
      python: `def setup():
    pinMode(2, INPUT)
    pinMode(8, OUTPUT)

def loop():
    if digitalRead(2) == HIGH:  # ímã longe: armário aberto
        tone(8, 2200)
    else:
        noTone(8)`,
    },
  },
  {
    id: 'casa-fogo-aceso',
    title: 'Fogo aceso?',
    level: 'inicial',
    summary: 'Uma luz na sala mostra se alguma boca ficou acesa.',
    brief: 'Já saí de casa e voltei do meio do caminho achando que tinha deixado o fogo aceso. Queria olhar para a porta, ver uma luz apagada e sair tranquila.',
    goal: 'O LED vermelho perto da porta fica aceso enquanto houver fogo no fogão.',
    sensors: [
      { ask: 'Como a casa vai ver a chama?', part: 'fogo', options: ['temp', 'gas', 'fogo'], spots: ['bocas'], why: 'De frente para as bocas, ele enxerga a chama na hora. O termômetro demoraria e o gás queimado não sobra no ar.' },
    ],
    outputs: [{ part: 'vermelho', device: 'luzPorta', label: 'Luz perto da porta' }],
    phases: [
      { say: 'Fogão apagado.', secs: 1.2, read: [0], want: { vermelho: 'off' }, house: { sky: 'dia' } },
      { say: 'O almoço está no fogo.', secs: 1.8, read: [85], want: { vermelho: 'on' }, house: { sky: 'dia', flame: true, person: 'cozinha' } },
      { say: 'Ninguém na cozinha, fogo aceso.', secs: 1.5, read: [80], want: { vermelho: 'on' }, house: { sky: 'dia', flame: true, person: 'sala' } },
      { say: 'Fogo apagado: pode sair.', secs: 1.5, read: [0], want: { vermelho: 'off' }, house: { sky: 'dia', person: 'porta' } },
    ],
    hints: [
      'Mude “Fogo à frente” no painel da peça. A leitura desce quando o fogo aparece.',
      'Sem fogo a leitura passa de 1000. Com fogo cai para menos de 250. Um limite de 600 separa bem.',
      'Se analogRead(A0) for menor que 600, digitalWrite(11, HIGH). Senão, LOW.',
    ],
    language: { best: 'blocks', why: 'Um bom primeiro contato com um sensor que lê ao contrário.' },
    study: 'analogico',
    solution: {
      cpp: `void setup() {
  pinMode(11, OUTPUT);
}

void loop() {
  if (analogRead(A0) < 600) {
    digitalWrite(11, HIGH);
  } else {
    digitalWrite(11, LOW);
  }
  delay(50);
}`,
      python: `def setup():
    pinMode(11, OUTPUT)

def loop():
    if analogRead(A0) < 600:
        digitalWrite(11, HIGH)
    else:
        digitalWrite(11, LOW)
    delay(50)`,
    },
  },
  {
    id: 'casa-fumaca',
    title: 'Fumaça na cozinha',
    level: 'inicial',
    summary: 'O alarme separa o vapor do almoço da fumaça de verdade.',
    brief: 'O alarme que comprei tocava até com pão na chapa. Cansei e tirei a pilha. Quero um que fique quieto com pouca fumaça e grite quando for sério.',
    goal: 'O alarme toca acima de 50% de fumaça e fica quieto com pouca.',
    sensors: [
      { ask: 'Como a cozinha vai sentir a fumaça?', part: 'gas', options: ['chuva', 'gas', 'luz'], spots: ['fogao'], why: 'Fumaça é quente e sobe. No teto o sensor a encontra primeiro.' },
    ],
    outputs: [{ part: 'buzzer', device: 'sirene', label: 'Alarme' }],
    phases: [
      { say: 'Cozinha limpa.', secs: 1.2, read: [4], want: { buzzer: 'off' }, house: { sky: 'dia' } },
      { say: 'Pão na chapa: 25%.', secs: 1.6, read: [25], want: { buzzer: 'off' }, house: { sky: 'dia', flame: true, person: 'cozinha', smoke: 0.2 } },
      { say: 'O óleo queimou: 80%.', secs: 2, read: [80], want: { buzzer: 'on' }, house: { sky: 'dia', flame: true, smoke: 1 } },
      { say: 'A fumaça se foi.', secs: 1.5, read: [6], want: { buzzer: 'off' }, house: { sky: 'dia' } },
    ],
    hints: [
      'A leitura sobe com a fumaça. O segredo é escolher um limite que não seja sensível demais.',
      'Com 25% a leitura fica perto de 300. Com 80%, perto de 770. A metade, 50%, dá cerca de 512.',
      'Se analogRead(A0) for maior que 512, tone(8, 3000). Senão, noTone(8).',
    ],
    language: { best: 'blocks', why: 'Troque o número do limite e teste de novo até o pão na chapa não incomodar.' },
    study: 'analogico',
    solution: {
      cpp: `void setup() {
  pinMode(8, OUTPUT);
}

void loop() {
  if (analogRead(A0) > 512) {
    tone(8, 3000);
  } else {
    noTone(8);
  }
  delay(50);
}`,
      python: `def setup():
    pinMode(8, OUTPUT)

def loop():
    if analogRead(A0) > 512:
        tone(8, 3000)
    else:
        noTone(8)
    delay(50)`,
    },
  },
  {
    id: 'casa-vidro',
    title: 'Batida no vidro',
    level: 'inicial',
    summary: 'O alarme toca se alguém força a janela.',
    brief: 'Entraram na casa do vizinho pela janela da sala. A nossa é igual. Quero um barulho bem alto assim que mexerem no vidro.',
    goal: 'O alarme toca enquanto o vidro treme e para quando a janela fica quieta.',
    sensors: [
      { ask: 'O que o vidro faz quando batem nele?', part: 'vibra', options: ['vibra', 'luz', 'ima'], spots: ['janela'], why: 'Colado na janela, ele sente o vidro tremer antes de quebrar. O ímã só avisaria com a janela já aberta.' },
    ],
    outputs: [{ part: 'buzzer', device: 'sirene', label: 'Alarme' }],
    phases: [
      { say: 'Noite calma.', secs: 1.3, read: [false], want: { buzzer: 'off' }, house: { sky: 'noite' } },
      { say: 'Alguém bate no vidro.', secs: 1.8, read: [true], want: { buzzer: 'on' }, house: { sky: 'noite', knock: true } },
      { say: 'Com o barulho, a pessoa foge.', secs: 1.5, read: [false], want: { buzzer: 'off' }, house: { sky: 'noite' } },
    ],
    hints: [
      'O sensor de vibração responde sim ou não. Use digitalRead.',
      'Tremendo, o pino lê HIGH.',
      'Se digitalRead(2) for HIGH, tone(8, 3200). Senão, noTone(8).',
    ],
    language: { best: 'blocks', why: 'Três blocos resolvem: ler, decidir e tocar.' },
    study: 'digital',
    solution: {
      cpp: `void setup() {
  pinMode(2, INPUT);
  pinMode(8, OUTPUT);
}

void loop() {
  if (digitalRead(2) == HIGH) {
    tone(8, 3200);
  } else {
    noTone(8);
  }
}`,
      python: `def setup():
    pinMode(2, INPUT)
    pinMode(8, OUTPUT)

def loop():
    if digitalRead(2) == HIGH:
        tone(8, 3200)
    else:
        noTone(8)`,
    },
  },
  {
    id: 'casa-geladeira-quente',
    title: 'Geladeira que parou',
    level: 'inicial',
    summary: 'Avisa quando a comida começa a esquentar.',
    brief: 'A geladeira queimou em um sábado e só notamos na segunda. Foi tudo para o lixo. Um aviso no começo salvaria a comida.',
    goal: 'O LED vermelho acende quando a geladeira passa de 10 °C e apaga quando ela volta a gelar.',
    sensors: [
      { ask: 'Como saber que ela não está gelando?', part: 'temp', options: ['temp', 'luz', 'vibra'], spots: ['geladeira'], why: 'O que estraga a comida é o calor. A luz diz se a porta abriu, e não se está frio.' },
    ],
    outputs: [{ part: 'vermelho', device: 'luzPorta', label: 'Luz de aviso' }],
    phases: [
      { say: 'Gelando bem: 4 °C.', secs: 1.3, read: [4], want: { vermelho: 'off' }, house: { sky: 'dia' } },
      { say: 'Abriram a porta: 7 °C, ainda bom.', secs: 1.4, read: [7], want: { vermelho: 'off' }, house: { sky: 'dia', fridgeOpen: true, person: 'cozinha' } },
      { say: 'O motor parou: 16 °C.', secs: 1.9, read: [16], want: { vermelho: 'on' }, house: { sky: 'noite' } },
      { say: 'Consertada: 4 °C.', secs: 1.5, read: [4], want: { vermelho: 'off' }, house: { sky: 'dia' } },
    ],
    hints: [
      'O LM35 dá números pequenos: cada grau vale só dois pontos na leitura, mais ou menos.',
      'Com 7 °C a leitura fica perto de 14. Com 10 °C, perto de 20. Com 16 °C, perto de 33.',
      'Se analogRead(A0) for maior que 20, digitalWrite(11, HIGH). Senão, LOW.',
    ],
    language: { best: 'blocks', why: 'Você usa a leitura direto, sem fazer a conta de graus.' },
    study: 'analogico',
    solution: {
      cpp: `void setup() {
  pinMode(11, OUTPUT);
}

void loop() {
  if (analogRead(A0) > 20) {  // 20 na leitura é perto de 10 graus
    digitalWrite(11, HIGH);
  } else {
    digitalWrite(11, LOW);
  }
  delay(50);
}`,
      python: `def setup():
    pinMode(11, OUTPUT)

def loop():
    if analogRead(A0) > 20:  # 20 na leitura é perto de 10 graus
        digitalWrite(11, HIGH)
    else:
        digitalWrite(11, LOW)
    delay(50)`,
    },
  },
  {
    id: 'casa-travesseiro',
    title: 'Campainha para quem não ouve',
    level: 'inicial',
    summary: 'O botão da porta faz o travesseiro tremer.',
    brief: 'Meu avô é surdo e mora sozinho. Quando chego à noite, toco e ele não acorda. Pensei em algo embaixo do travesseiro que tremesse.',
    goal: 'O motor do travesseiro treme enquanto o botão da porta está apertado.',
    sensors: [
      { ask: 'O que a visita vai usar para chamar?', part: 'botao', options: ['luz', 'botao', 'som'], spots: ['porta'], why: 'O botão na porta só responde a quem quer chamar. Um sensor de som dispararia com qualquer carro.' },
    ],
    outputs: [{ part: 'tremor', device: 'tremor', label: 'Motor no travesseiro' }],
    phases: [
      { say: 'Ele dorme.', secs: 1.2, read: [false], want: { tremor: 'off' }, house: { sky: 'noite', person: 'quarto' } },
      { say: 'Você aperta o botão da porta.', secs: 1.8, read: [true], want: { tremor: 'on' }, house: { sky: 'noite', person: 'quarto' } },
      { say: 'Você solta o botão.', secs: 1.5, read: [false], want: { tremor: 'off' }, house: { sky: 'noite', person: 'quarto' } },
    ],
    hints: [
      'Veja na Serial o que o pino mostra com o botão solto e com ele apertado. Tem uma surpresa.',
      'Este botão lê LOW quando está apertado.',
      'Se digitalRead(2) for HIGH, está solto: digitalWrite(13, LOW). Senão, digitalWrite(13, HIGH).',
    ],
    language: { best: 'blocks', why: 'Se ficar ao contrário, basta trocar os dois blocos de lugar.' },
    study: 'digital',
    solution: {
      cpp: `void setup() {
  pinMode(2, INPUT);
  pinMode(13, OUTPUT);
}

void loop() {
  if (digitalRead(2) == LOW) {  // apertado
    digitalWrite(13, HIGH);
  } else {
    digitalWrite(13, LOW);
  }
}`,
      python: `def setup():
    pinMode(2, INPUT)
    pinMode(13, OUTPUT)

def loop():
    if digitalRead(2) == LOW:  # apertado
        digitalWrite(13, HIGH)
    else:
        digitalWrite(13, LOW)`,
    },
  },
  {
    id: 'casa-ar-parado',
    title: 'Ar pesado no quarto',
    level: 'inicial',
    summary: 'O ventilador liga quando o ar do quarto fica abafado.',
    brief: 'No inverno dormimos com tudo fechado e acordamos com dor de cabeça. Meu professor disse que é o ar que não se renova.',
    goal: 'O ventilador liga quando o ar pesado passa de 40% e desliga quando o ar melhora.',
    sensors: [
      { ask: 'Como o quarto vai saber que o ar está ruim?', part: 'ar', options: ['temp', 'presenca', 'ar'], spots: ['quarto'], why: 'O ar fica pesado mesmo em noite fria, então o termômetro não ajudaria. O sensor precisa respirar o mesmo ar de quem dorme.' },
    ],
    outputs: [{ part: 'vento', device: 'ventilador', label: 'Ventilador do quarto' }],
    phases: [
      { say: 'Quarto arejado.', secs: 1.3, read: [8], want: { vento: 'off' }, house: { sky: 'noite' } },
      { say: 'Você deita e fecha tudo: 25%.', secs: 1.5, read: [25], want: { vento: 'off' }, house: { sky: 'noite', person: 'quarto', stuffy: 0.25 } },
      { say: 'Horas depois: 70%.', secs: 2, read: [70], want: { vento: 'on' }, house: { sky: 'noite', person: 'quarto', stuffy: 1 } },
      { say: 'O ar se renovou.', secs: 1.5, read: [10], want: { vento: 'off' }, house: { sky: 'noite', person: 'quarto' } },
    ],
    hints: [
      'Quanto pior o ar, maior a leitura.',
      'Com 25% a leitura fica perto de 300. Com 40%, perto de 425. Com 70%, perto de 680.',
      'Se analogRead(A0) for maior que 425, digitalWrite(5, HIGH). Senão, LOW.',
    ],
    language: { best: 'blocks', why: 'Leitura, limite e motor: a base de quase todo projeto com sensor.' },
    study: 'motores',
    solution: {
      cpp: `void setup() {
  pinMode(5, OUTPUT);
}

void loop() {
  if (analogRead(A0) > 425) {
    digitalWrite(5, HIGH);
  } else {
    digitalWrite(5, LOW);
  }
  delay(50);
}`,
      python: `def setup():
    pinMode(5, OUTPUT)

def loop():
    if analogRead(A0) > 425:
        digitalWrite(5, HIGH)
    else:
        digitalWrite(5, LOW)
    delay(50)`,
    },
  },
  {
    id: 'casa-escapamento',
    title: 'Carro ligado na garagem',
    level: 'inicial',
    summary: 'Alarme para um gás que ninguém vê nem cheira.',
    brief: 'Meu marido esquenta o motor com o portão fechado. Li que a fumaça do escapamento tem um gás sem cheiro que faz a pessoa desmaiar.',
    goal: 'O alarme toca quando o monóxido passa de 40% e para quando o ar limpa.',
    sensors: [
      { ask: 'Qual sensor reconhece o gás do escapamento?', part: 'monoxido', options: ['fogo', 'monoxido', 'som'], spots: ['vaga'], why: 'No fundo da garagem, junto do escapamento, o gás aparece primeiro. O nariz não percebe, o sensor sim.' },
    ],
    outputs: [{ part: 'buzzer', device: 'sirene', label: 'Alarme' }],
    phases: [
      { say: 'Motor desligado.', secs: 1.2, read: [3], want: { buzzer: 'off' }, house: { sky: 'dia', exhaust: 0 } },
      { say: 'O motor acabou de ligar: 20%.', secs: 1.5, read: [20], want: { buzzer: 'off' }, house: { sky: 'dia', exhaust: 0.25 } },
      { say: 'Portão fechado, motor ligado: 75%.', secs: 2, read: [75], want: { buzzer: 'on' }, house: { sky: 'dia', exhaust: 1 } },
      { say: 'Motor desligado, o ar limpa.', secs: 1.5, read: [5], want: { buzzer: 'off' }, house: { sky: 'dia', exhaust: 0 } },
    ],
    hints: [
      'A leitura sobe com o gás, como no sensor de fumaça.',
      'Com 20% a leitura fica perto de 255. Com 40%, perto de 425.',
      'Se analogRead(A0) for maior que 425, tone(8, 2800). Senão, noTone(8).',
    ],
    language: { best: 'blocks', why: 'O programa é curto. O que importa aqui é acertar a peça e o lugar.' },
    study: 'analogico',
    solution: {
      cpp: `void setup() {
  pinMode(8, OUTPUT);
}

void loop() {
  if (analogRead(A0) > 425) {
    tone(8, 2800);
  } else {
    noTone(8);
  }
  delay(50);
}`,
      python: `def setup():
    pinMode(8, OUTPUT)

def loop():
    if analogRead(A0) > 425:
        tone(8, 2800)
    else:
        noTone(8)
    delay(50)`,
    },
  },
  {
    id: 'casa-piscina',
    title: 'Alguém perto da piscina',
    level: 'inicial',
    summary: 'O alarme toca quando alguém chega à borda.',
    brief: 'Montamos uma piscina no quintal e meu sobrinho ainda não sabe nadar. Ninguém pode chegar perto sem a gente saber.',
    goal: 'O alarme toca enquanto houver alguém se mexendo na borda da piscina.',
    sensors: [
      { ask: 'Como perceber uma criança chegando?', part: 'presenca', options: ['agua', 'toque', 'presenca'], spots: ['piscina'], why: 'Ele sente a pessoa na borda, antes da água. O sensor de nível só mudaria depois do mergulho.' },
    ],
    outputs: [{ part: 'buzzer', device: 'sirene', label: 'Alarme' }],
    phases: [
      { say: 'Quintal vazio.', secs: 1.2, read: [false], want: { buzzer: 'off' }, house: { sky: 'dia' } },
      { say: 'Alguém chega à borda.', secs: 1.8, read: [true], want: { buzzer: 'on' }, house: { sky: 'dia', person: 'piscina' } },
      { say: 'Um adulto leva a criança.', secs: 1.4, read: [false], want: { buzzer: 'off' }, house: { sky: 'dia' } },
    ],
    hints: [
      'O sensor de presença responde sim ou não.',
      'Com alguém se mexendo, digitalRead(2) dá HIGH.',
      'Se digitalRead(2) for HIGH, tone(8, 2500). Senão, noTone(8).',
    ],
    language: { best: 'blocks', why: 'Simples de montar. No nível difícil este projeto volta com uma pausa para adultos.' },
    study: 'digital',
    solution: {
      cpp: `void setup() {
  pinMode(2, INPUT);
  pinMode(8, OUTPUT);
}

void loop() {
  if (digitalRead(2) == HIGH) {
    tone(8, 2500);
  } else {
    noTone(8);
  }
}`,
      python: `def setup():
    pinMode(2, INPUT)
    pinMode(8, OUTPUT)

def loop():
    if digitalRead(2) == HIGH:
        tone(8, 2500)
    else:
        noTone(8)`,
    },
  },
  {
    id: 'casa-terra-encharcada',
    title: 'Água demais na horta',
    level: 'inicial',
    summary: 'Avisa quando a terra está encharcada.',
    brief: 'Perdi os tomates duas vezes. Achei que era falta de água e reguei mais. A raiz tinha apodrecido de tanta água.',
    goal: 'O LED vermelho acende com a terra acima de 80% de umidade e apaga quando ela escorre.',
    sensors: [
      { ask: 'Como ver a água que está embaixo da terra?', part: 'solo', options: ['solo', 'agua', 'chuva'], spots: ['horta'], why: 'Enterrado perto da raiz, ele mede o que a planta sente. A superfície pode parecer seca.' },
    ],
    outputs: [{ part: 'vermelho', device: 'luzPorta', label: 'Aviso de não regar' }],
    phases: [
      { say: 'Terra boa: 55%.', secs: 1.3, read: [55], want: { vermelho: 'off' }, house: { sky: 'dia' } },
      { say: 'Choveu a noite toda: 95%.', secs: 2, read: [95], want: { vermelho: 'on' }, house: { sky: 'chuva', soggy: true } },
      { say: 'Parou de chover, a poça continua.', secs: 1.5, read: [90], want: { vermelho: 'on' }, house: { sky: 'dia', soggy: true } },
      { say: 'A água escorreu: 60%.', secs: 1.5, read: [60], want: { vermelho: 'off' }, house: { sky: 'dia' } },
    ],
    hints: [
      'Neste sensor, quanto mais água, menor a leitura.',
      'Com 60% a leitura fica perto de 390. Com 80%, perto de 325. Com 95%, perto de 280.',
      'Se analogRead(A0) for menor que 325, digitalWrite(11, HIGH). Senão, LOW.',
    ],
    language: { best: 'blocks', why: 'Compare com a horta que se rega: o mesmo sensor, com a pergunta contrária.' },
    study: 'analogico',
    solution: {
      cpp: `void setup() {
  pinMode(11, OUTPUT);
}

void loop() {
  if (analogRead(A0) < 325) {
    digitalWrite(11, HIGH);
  } else {
    digitalWrite(11, LOW);
  }
  delay(50);
}`,
      python: `def setup():
    pinMode(11, OUTPUT)

def loop():
    if analogRead(A0) < 325:
        digitalWrite(11, HIGH)
    else:
        digitalWrite(11, LOW)
    delay(50)`,
    },
  },
];
