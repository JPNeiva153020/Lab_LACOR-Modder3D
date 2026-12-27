import type { Challenge } from './types.js';

/** Segunda leva de projetos da Casa: garagem, caixa d'água, lavanderia, aquário e berço. */
export const HOUSE_CHALLENGES_2: Challenge[] = [
  {
    id: 'casa-caixa-cheia',
    title: 'Caixa d’água transbordando',
    level: 'inicial',
    summary: 'Um alarme avisa antes de a água ir embora pelo ladrão.',
    brief: 'A boia da caixa d’água estragou e a água ficou caindo no quintal a noite inteira. Só percebi quando chegou a conta. Quero ouvir um aviso quando ela estiver cheia demais.',
    goal: 'O alarme toca quando a caixa passa de 90% e para quando o nível baixa.',
    sensors: [
      { ask: 'Como a casa vai saber que a caixa encheu?', part: 'agua', options: ['chuva', 'agua', 'solo'], spots: ['caixa'], why: 'O sensor de nível fica com as trilhas mergulhadas: quanto mais a água sobe, maior a leitura.' },
    ],
    outputs: [{ part: 'buzzer', device: 'sirene', label: 'Alarme da sala' }],
    phases: [
      { say: 'Caixa pela metade.', secs: 1.4, read: [50], want: { buzzer: 'off' }, house: { sky: 'dia', tank: 0.5 } },
      { say: 'A boia trava e a água transborda.', secs: 2.4, read: [97], want: { buzzer: 'on' }, house: { sky: 'dia', tank: 1 } },
      { say: 'Alguém fecha o registro e o nível baixa.', secs: 1.8, read: [55], want: { buzzer: 'off' }, house: { sky: 'dia', tank: 0.55 } },
    ],
    hints: [
      'Mude o nível da água no painel da peça e olhe a leitura. Ela sobe junto com a água.',
      'Pela metade a leitura fica perto de 470. Quase cheia, passa de 640. Escolha um limite entre as duas.',
      'Se analogRead(A0) for maior que 600, tone(8, 2000). Senão, noTone(8).',
    ],
    language: { best: 'blocks', why: 'Uma leitura, um limite e um som: dá para montar em poucos blocos.' },
    study: 'analogico',
    solution: {
      cpp: `void setup() {
  pinMode(8, OUTPUT);
}

void loop() {
  if (analogRead(A0) > 600) {
    tone(8, 2000);
  } else {
    noTone(8);
  }
  delay(50);
}`,
      python: `def setup():
    pinMode(8, OUTPUT)

def loop():
    if analogRead(A0) > 600:
        tone(8, 2000)
    else:
        noTone(8)
    delay(50)`,
    },
  },
  {
    id: 'casa-choro-bebe',
    title: 'Choro do bebê',
    level: 'inicial',
    summary: 'Uma luz na sala acende quando o bebê chora no quarto.',
    brief: 'Meu pai cuida do neto, mas não escuta bem. Quando o bebê acorda chorando no quarto, ele só descobre muito depois. Um aviso que desse para ver resolveria.',
    goal: 'O LED vermelho da sala acende com o choro e apaga com o quarto em silêncio.',
    sensors: [
      { ask: 'Como a casa vai perceber que o bebê acordou chorando?', part: 'som', options: ['vibra', 'presenca', 'som'], spots: ['quarto'], why: 'O choro é um som, e perto do berço ele chega mais forte que o barulho do resto da casa.' },
    ],
    outputs: [{ part: 'vermelho', device: 'luzPorta', label: 'Luz de aviso da sala' }],
    phases: [
      { say: 'O bebê dorme.', secs: 1.4, read: [8], want: { vermelho: 'off' }, house: { sky: 'noite', baby: 'dorme' } },
      { say: 'Um carro passa na rua: barulho baixo.', secs: 1.4, read: [30], want: { vermelho: 'off' }, house: { sky: 'noite', baby: 'dorme' } },
      { say: 'O bebê acorda chorando.', secs: 2.2, read: [80], want: { vermelho: 'on' }, house: { sky: 'noite', baby: 'chora' } },
      { say: 'Ele ganha colo e dorme de novo.', secs: 1.6, read: [8], want: { vermelho: 'off' }, house: { sky: 'noite', baby: 'dorme', person: 'quarto' } },
    ],
    hints: [
      'O sensor de som nunca lê zero: em silêncio a leitura já fica no meio, perto de 550.',
      'Um carro na rua chega a cerca de 660. O choro passa de 850. O limite precisa ficar entre os dois.',
      'Se analogRead(A0) for maior que 750, digitalWrite(11, HIGH). Senão, LOW.',
    ],
    language: { best: 'blocks', why: 'O segredo está em escolher o limite. Em blocos você muda o número e testa de novo.' },
    study: 'analogico',
    solution: {
      cpp: `void setup() {
  pinMode(11, OUTPUT);
}

void loop() {
  if (analogRead(A0) > 750) {
    digitalWrite(11, HIGH);
  } else {
    digitalWrite(11, LOW);
  }
  delay(50);
}`,
      python: `def setup():
    pinMode(11, OUTPUT)

def loop():
    if analogRead(A0) > 750:
        digitalWrite(11, HIGH)
    else:
        digitalWrite(11, LOW)
    delay(50)`,
    },
  },
  {
    id: 'casa-geladeira',
    title: 'Geladeira aberta',
    level: 'inicial',
    summary: 'Apita enquanto a porta da geladeira não for fechada.',
    brief: 'De noite alguém pega água e não fecha a geladeira direito. De manhã o leite está quente e o motor trabalhou sem parar.',
    goal: 'O alarme toca com a geladeira aberta e para quando ela fecha.',
    sensors: [
      { ask: 'O que muda lá dentro quando a porta abre?', part: 'luz', options: ['luz', 'som', 'fogo'], spots: ['geladeira'], why: 'Fechada, a geladeira é totalmente escura. Abriu, a luz entra: é o sinal mais fácil de perceber.' },
    ],
    outputs: [{ part: 'buzzer', device: 'sirene', label: 'Alarme' }],
    phases: [
      { say: 'Geladeira fechada.', secs: 1.3, read: [1], want: { buzzer: 'off' }, house: { sky: 'noite' } },
      { say: 'Alguém abre e esquece aberta.', secs: 2.2, read: [75], want: { buzzer: 'on' }, house: { sky: 'noite', fridgeOpen: true } },
      { say: 'A porta é fechada.', secs: 1.6, read: [1], want: { buzzer: 'off' }, house: { sky: 'noite' } },
    ],
    hints: [
      'Este sensor lê alto no escuro e baixo na luz. Porta fechada é o escuro.',
      'No escuro a leitura passa de 900. Com a luz acesa fica abaixo de 300. Use 600 como limite.',
      'Se analogRead(A0) for menor que 600, tone(8, 1500). Senão, noTone(8).',
    ],
    language: { best: 'blocks', why: 'É o contrário da luz da varanda. Compare os dois projetos lado a lado em blocos.' },
    study: 'analogico',
    solution: {
      cpp: `void setup() {
  pinMode(8, OUTPUT);
}

void loop() {
  if (analogRead(A0) < 600) {
    tone(8, 1500);
  } else {
    noTone(8);
  }
  delay(50);
}`,
      python: `def setup():
    pinMode(8, OUTPUT)

def loop():
    if analogRead(A0) < 600:
        tone(8, 1500)
    else:
        noTone(8)
    delay(50)`,
    },
  },
  {
    id: 'casa-bomba',
    title: 'Bomba que enche a caixa',
    level: 'medio',
    summary: 'Liga com a caixa baixa e só para com ela cheia.',
    brief: 'Aqui a água da rua chega fraca e a caixa só enche com bomba. Se eu esqueço de ligar, falta água no banho. Se esqueço de desligar, transborda.',
    goal: 'A bomba liga abaixo de 30% e só desliga acima de 85%. No meio, continua como estava.',
    sensors: [
      { ask: 'Como a bomba vai saber quando trabalhar?', part: 'agua', options: ['agua', 'chuva', 'temp'], spots: ['caixa'], why: 'O que decide é quanta água há dentro da caixa.' },
    ],
    outputs: [{ part: 'rele', device: 'bomba', label: 'Bomba d’água' }],
    phases: [
      { say: 'Caixa a 60%.', secs: 1.3, read: [60], want: { rele: 'off' }, house: { sky: 'dia', tank: 0.6 } },
      { say: 'Banhos e louça: 15%.', secs: 1.8, read: [15], want: { rele: 'on' }, house: { sky: 'dia', tank: 0.15 } },
      { say: 'Enchendo: 55%.', secs: 1.8, read: [55], want: { rele: 'on' }, house: { sky: 'dia', tank: 0.55 } },
      { say: 'Cheia: 95%.', secs: 1.6, read: [95], want: { rele: 'off' }, house: { sky: 'dia', tank: 0.93 } },
      { say: 'Um pouco de uso: 55%.', secs: 1.6, read: [55], want: { rele: 'off' }, house: { sky: 'dia', tank: 0.55 } },
    ],
    hints: [
      'Com 55% a bomba às vezes está ligada e às vezes não. Um limite só não resolve: você precisa de dois.',
      'A 30% a leitura fica perto de 360, e a 85% perto de 610. Entre as duas, não mude nada.',
      'Dois if sem senão: abaixo de 360, digitalWrite(7, LOW), que liga o relé. Acima de 610, HIGH.',
    ],
    language: { best: 'cpp', why: 'É o mesmo raciocínio dos controles de bomba de verdade, que ficam anos ligados.' },
    study: 'saidas',
    solution: {
      cpp: `const int BAIXA = 360;
const int CHEIA = 610;

void setup() {
  pinMode(7, OUTPUT);
  digitalWrite(7, HIGH);  // relé desligado
}

void loop() {
  int nivel = analogRead(A0);
  if (nivel < BAIXA) digitalWrite(7, LOW);
  if (nivel > CHEIA) digitalWrite(7, HIGH);
  delay(100);
}`,
      python: `BAIXA = 360
CHEIA = 610

def setup():
    pinMode(7, OUTPUT)
    digitalWrite(7, HIGH)  # relé desligado

def loop():
    nivel = analogRead(A0)
    if nivel < BAIXA:
        digitalWrite(7, LOW)
    if nivel > CHEIA:
        digitalWrite(7, HIGH)
    delay(100)`,
    },
  },
  {
    id: 'casa-lavadora',
    title: 'A roupa está pronta',
    level: 'medio',
    summary: 'Avisa quando a máquina de lavar para de vez.',
    brief: 'Minha máquina é antiga e não apita. Esqueço a roupa molhada lá dentro e ela fica com cheiro ruim. Só que a máquina também para no molho, e aí não acabou.',
    goal: 'Depois de lavar, com 2 segundos seguidos sem tremer, o alarme toca por 3 segundos e para sozinho.',
    sensors: [
      { ask: 'Como saber, por fora, que a máquina está trabalhando?', part: 'vibra', options: ['agua', 'vibra', 'luz'], spots: ['lavadora'], why: 'A máquina treme enquanto trabalha. O sensor colado nela sente isso sem abrir nada.' },
    ],
    outputs: [{ part: 'buzzer', device: 'sirene', label: 'Aviso de roupa pronta' }],
    phases: [
      { say: 'Máquina parada desde ontem.', secs: 2.6, read: [false], want: { buzzer: 'off' }, house: { sky: 'dia' } },
      { say: 'Lavando.', secs: 1.6, read: [true], want: { buzzer: 'off' }, house: { sky: 'dia', washing: true } },
      { say: 'Molho: para um pouquinho.', secs: 1.2, read: [false], want: { buzzer: 'off' }, house: { sky: 'dia' } },
      { say: 'Centrifugando.', secs: 1.6, read: [true], want: { buzzer: 'off' }, house: { sky: 'dia', washing: true } },
      { say: 'Parou de vez.', secs: 3.6, settle: 2.3, read: [false], want: { buzzer: 'on' }, house: { sky: 'dia' } },
      { say: 'O aviso já tocou.', secs: 3, settle: 1.7, read: [false], want: { buzzer: 'off' }, house: { sky: 'dia' } },
    ],
    hints: [
      'Você precisa lembrar de duas coisas: se a máquina já trabalhou e há quanto tempo parou.',
      'Enquanto tremer, guarde millis() em uma variável. A diferença para agora diz há quanto tempo ela está quieta.',
      'Toque só se já lavou e o tempo parado estiver entre 2000 e 5000 ms.',
    ],
    language: { best: 'python', why: 'A regra tem “e” e “entre”. Em Python ela se lê quase como na conversa.' },
    study: 'programar',
    solution: {
      cpp: `bool lavou = false;
long ultimo = 0;

void setup() {
  pinMode(2, INPUT);
  pinMode(8, OUTPUT);
}

void loop() {
  long agora = millis();
  if (digitalRead(2) == HIGH) {
    lavou = true;
    ultimo = agora;
  }
  long parada = agora - ultimo;
  if (lavou && parada > 2000 && parada < 5000) tone(8, 1800);
  else noTone(8);
  delay(20);
}`,
      python: `lavou = False
ultimo = 0

def setup():
    pinMode(2, INPUT)
    pinMode(8, OUTPUT)

def loop():
    global lavou, ultimo
    agora = millis()
    if digitalRead(2) == HIGH:
        lavou = True
        ultimo = agora
    parada = agora - ultimo
    if lavou and parada > 2000 and parada < 5000:
        tone(8, 1800)
    else:
        noTone(8)
    delay(20)`,
    },
  },
  {
    id: 'casa-aquario',
    title: 'Aquário na temperatura certa',
    level: 'medio',
    summary: 'Aquece a água fria e avisa se ela esquentar demais.',
    brief: 'No inverno a água do aquário gela e os peixes ficam parados no fundo. Uma vez o aquecedor travou ligado e quase cozinhou todo mundo.',
    goal: 'Abaixo de 24 °C o aquecedor liga. Acima de 30 °C o alarme toca. Entre os dois, tudo desligado.',
    sensors: [
      { ask: 'Como acompanhar o conforto dos peixes?', part: 'temp', options: ['agua', 'luz', 'temp'], spots: ['aquario'], why: 'Quem sente frio é o peixe: o termômetro, protegido por uma capa, fica na água dele.' },
    ],
    outputs: [
      { part: 'rele', device: 'aquecedor', label: 'Aquecedor' },
      { part: 'buzzer', device: 'sirene', label: 'Alarme' },
    ],
    phases: [
      { say: 'Água a 26 °C.', secs: 1.3, read: [26], want: { rele: 'off', buzzer: 'off' }, house: { sky: 'dia' } },
      { say: 'Noite fria: 21 °C.', secs: 1.9, read: [21], want: { rele: 'on', buzzer: 'off' }, house: { sky: 'noite' } },
      { say: 'Aqueceu: 26 °C.', secs: 1.5, read: [26], want: { rele: 'off', buzzer: 'off' }, house: { sky: 'noite' } },
      { say: 'Sol direto no vidro: 33 °C.', secs: 1.9, read: [33], want: { rele: 'off', buzzer: 'on' }, house: { sky: 'dia' } },
      { say: 'Cortina fechada: 27 °C.', secs: 1.5, read: [27], want: { rele: 'off', buzzer: 'off' }, house: { sky: 'dia' } },
    ],
    hints: [
      'São duas perguntas separadas: está frio demais? Está quente demais?',
      'O LM35 dá 10 mV por grau: graus = analogRead(A0) * 500.0 / 1023.',
      'graus < 24 liga o relé com LOW, senão HIGH. Em outro if, graus > 30 toca o alarme.',
    ],
    language: { best: 'python', why: 'A conta de graus tem vírgula, e Python cuida disso sozinho.' },
    study: 'analogico',
    solution: {
      cpp: `void setup() {
  pinMode(7, OUTPUT);
  pinMode(8, OUTPUT);
  digitalWrite(7, HIGH);  // relé desligado
}

void loop() {
  float graus = analogRead(A0) * 500.0 / 1023;
  if (graus < 24) digitalWrite(7, LOW);
  else digitalWrite(7, HIGH);
  if (graus > 30) tone(8, 2200);
  else noTone(8);
  delay(100);
}`,
      python: `def setup():
    pinMode(7, OUTPUT)
    pinMode(8, OUTPUT)
    digitalWrite(7, HIGH)  # relé desligado

def loop():
    graus = analogRead(A0) * 500 / 1023
    if graus < 24:
        digitalWrite(7, LOW)
    else:
        digitalWrite(7, HIGH)
    if graus > 30:
        tone(8, 2200)
    else:
        noTone(8)
    delay(100)`,
    },
  },
  {
    id: 'casa-luz-quintal',
    title: 'Luz do quintal que economiza',
    level: 'medio',
    summary: 'Só acende se for noite e houver alguém chegando.',
    brief: 'Troquei a luz da frente por uma com sensor de presença. Agora ela acende ao meio-dia, toda vez que o carteiro passa. Quero que ela só trabalhe no escuro.',
    goal: 'A luz acende apenas quando está escuro e há alguém na entrada. Faltou uma das duas, fica apagada.',
    sensors: [
      { ask: 'Como a casa vai saber que está escuro?', part: 'luz', options: ['temp', 'luz', 'som'], spots: ['janela', 'telhado', 'varal'], why: 'Ali o sensor vê a claridade da rua.' },
      { ask: 'E como vai saber que chegou alguém?', part: 'presenca', options: ['presenca', 'ima', 'toque'], spots: ['garagem', 'porta'], why: 'Virado para a entrada, ele sente o calor de quem se aproxima antes de a pessoa tocar em nada.' },
    ],
    outputs: [{ part: 'rele', device: 'varanda', label: 'Luz da frente' }],
    phases: [
      { say: 'Meio-dia, ninguém na rua.', secs: 1.2, read: [85, false], want: { rele: 'off' }, house: { sky: 'dia' } },
      { say: 'O carteiro passa de dia.', secs: 1.5, read: [85, true], want: { rele: 'off' }, house: { sky: 'dia', person: 'garagem' } },
      { say: 'Noite, rua vazia.', secs: 1.5, read: [4, false], want: { rele: 'off' }, house: { sky: 'noite' } },
      { say: 'Você chega do trabalho.', secs: 1.8, read: [4, true], want: { rele: 'on' }, house: { sky: 'noite', person: 'garagem' } },
      { say: 'Você já entrou.', secs: 1.5, read: [4, false], want: { rele: 'off' }, house: { sky: 'noite' } },
    ],
    hints: [
      'São duas condições, e as duas precisam ser verdade ao mesmo tempo.',
      'Escuro: analogRead(A0) maior que 600. Gente: digitalRead(3) igual a HIGH. Junte com && (em Python, and).',
      'Se as duas valerem, digitalWrite(7, LOW), que liga o relé. Senão, HIGH.',
    ],
    language: { best: 'cpp', why: 'Bom lugar para conhecer o && do C++, que aparece em quase todo programa de robô.' },
    study: 'programar',
    solution: {
      cpp: `void setup() {
  pinMode(3, INPUT);
  pinMode(7, OUTPUT);
  digitalWrite(7, HIGH);
}

void loop() {
  bool escuro = analogRead(A0) > 600;
  bool gente = digitalRead(3) == HIGH;
  if (escuro && gente) digitalWrite(7, LOW);
  else digitalWrite(7, HIGH);
  delay(50);
}`,
      python: `def setup():
    pinMode(3, INPUT)
    pinMode(7, OUTPUT)
    digitalWrite(7, HIGH)

def loop():
    escuro = analogRead(A0) > 600
    gente = digitalRead(3) == HIGH
    if escuro and gente:
        digitalWrite(7, LOW)
    else:
        digitalWrite(7, HIGH)
    delay(50)`,
    },
  },
  {
    id: 'casa-portao',
    title: 'Portão que não prende ninguém',
    level: 'dificil',
    summary: 'Abre e fecha no botão, e volta se alguém passar embaixo.',
    brief: 'O portão da garagem desceu com meu sobrinho embaixo. Foi só um susto, mas nunca mais. Se houver alguém na passagem, ele tem de abrir na hora.',
    goal: 'Cada aperto abre (90°) ou fecha (0°). Com alguém na passagem, o portão abre e fica aberto até um novo aperto.',
    sensors: [
      { ask: 'Como você vai mandar no portão?', part: 'botao', options: ['som', 'botao', 'ima'], spots: ['parede', 'quarto'], why: 'O botão fica dentro de casa, onde só quem mora alcança.' },
      { ask: 'Como o portão vai ver quem está embaixo?', part: 'presenca', options: ['vibra', 'luz', 'presenca'], spots: ['garagem'], why: 'Na moldura do portão ele cobre a passagem inteira, antes de encostar em alguém.' },
    ],
    outputs: [{ part: 'servo', device: 'portao', label: 'Portão da garagem' }],
    phases: [
      { say: 'Portão fechado.', secs: 1.2, read: [false, false], want: { servo: [0, 12] }, house: { sky: 'dia' } },
      { say: 'Você aperta o botão.', secs: 1, settle: 0.5, read: [true, false], want: { servo: [78, 102] }, house: { sky: 'dia', person: 'sala' } },
      { say: 'Botão solto: continua aberto.', secs: 1.3, read: [false, false], want: { servo: [78, 102] }, house: { sky: 'dia' } },
      { say: 'Outro aperto fecha.', secs: 1, settle: 0.5, read: [true, false], want: { servo: [0, 12] }, house: { sky: 'dia', person: 'sala' } },
      { say: 'Botão solto.', secs: 1, read: [false, false], want: { servo: [0, 12] }, house: { sky: 'dia' } },
      { say: 'Alguém entra embaixo do portão!', secs: 1.4, read: [false, true], want: { servo: [78, 102] }, house: { sky: 'dia', person: 'garagem' } },
      { say: 'A pessoa saiu: espera sua ordem.', secs: 1.4, read: [false, false], want: { servo: [78, 102] }, house: { sky: 'dia' } },
      { say: 'Você manda fechar.', secs: 1.2, settle: 0.5, read: [true, false], want: { servo: [0, 12] }, house: { sky: 'dia', person: 'sala' } },
    ],
    hints: [
      'Guarde em uma variável se o portão deve estar aberto. O botão troca o valor dela; a presença só pode deixar verdadeiro.',
      'O botão lê LOW apertado. Para contar um aperto só, compare com a leitura da volta anterior.',
      'Depois do botão, teste a presença: se digitalRead(3) for HIGH, aberto = true. No fim, escreva 90 ou 0 no servo.',
    ],
    language: { best: 'cpp', why: 'A ordem das regras decide quem manda. Em C++ ela fica escrita linha por linha.' },
    study: 'motores',
    solution: {
      cpp: `#include <Servo.h>

Servo portao;
bool aberto = false;
int antes = HIGH;

void setup() {
  pinMode(2, INPUT);
  pinMode(3, INPUT);
  portao.attach(9);
  portao.write(0);
}

void loop() {
  int botao = digitalRead(2);
  if (botao == LOW && antes == HIGH) aberto = !aberto;
  antes = botao;
  if (digitalRead(3) == HIGH) aberto = true;  // segurança vem por último
  portao.write(aberto ? 90 : 0);
  delay(20);
}`,
      python: `portao = Servo(9)
aberto = False
antes = HIGH

def setup():
    pinMode(2, INPUT)
    pinMode(3, INPUT)
    portao.write(0)

def loop():
    global aberto, antes
    botao = digitalRead(2)
    if botao == LOW and antes == HIGH:
        aberto = not aberto
    antes = botao
    if digitalRead(3) == HIGH:  # segurança vem por último
        aberto = True
    portao.write(90 if aberto else 0)
    delay(20)`,
    },
  },
  {
    id: 'casa-fogao-esquecido',
    title: 'Panela esquecida no fogo',
    level: 'dificil',
    summary: 'Fecha o gás se o fogo ficar sozinho por muito tempo.',
    brief: 'Minha avó põe o feijão no fogo e vai ver novela. Já queimou três panelas. Não quero que apite toda vez que ela dá dois passos, só quando ela esquecer mesmo.',
    goal: 'Fogo aceso por 3 segundos sem ninguém na cozinha: toca o alarme e fecha a válvula. Só volta ao normal quando alguém aparece.',
    sensors: [
      { ask: 'Como saber que o fogo está aceso?', part: 'fogo', options: ['gas', 'fogo', 'luz'], spots: ['bocas'], why: 'De frente para as bocas o sensor enxerga a chama direto, antes de qualquer fumaça.' },
      { ask: 'Como saber se alguém está cuidando?', part: 'presenca', options: ['som', 'presenca', 'toque'], spots: ['cozinha'], why: 'Na parede da cozinha ele vê quem está em volta do fogão, e não quem passa na sala.' },
    ],
    outputs: [
      { part: 'buzzer', device: 'sirene', label: 'Alarme' },
      { part: 'rele', device: 'valvula', label: 'Válvula fechada' },
    ],
    phases: [
      { say: 'Fogão apagado, cozinha vazia.', secs: 4, settle: 3.2, read: [0, false], want: { buzzer: 'off', rele: 'off' }, house: { sky: 'dia' } },
      { say: 'Alguém acende o fogo.', secs: 1.4, read: [80, true], want: { buzzer: 'off', rele: 'off' }, house: { sky: 'dia', flame: true, person: 'cozinha' } },
      { say: 'Sai por um instante.', secs: 2, read: [80, false], want: { buzzer: 'off', rele: 'off' }, house: { sky: 'dia', flame: true } },
      { say: 'Volta e mexe a panela.', secs: 1.2, read: [80, true], want: { buzzer: 'off', rele: 'off' }, house: { sky: 'dia', flame: true, person: 'cozinha' } },
      { say: 'Vai ver novela e esquece.', secs: 4.6, settle: 3.3, read: [80, false], want: { buzzer: 'on', rele: 'on' }, house: { sky: 'dia', flame: true } },
      { say: 'Sem gás, o fogo apaga. Ninguém veio.', secs: 1.6, read: [0, false], want: { buzzer: 'on', rele: 'on' }, house: { sky: 'dia' } },
      { say: 'Ela volta para a cozinha.', secs: 1.4, read: [0, true], want: { buzzer: 'off', rele: 'off' }, house: { sky: 'dia', person: 'cozinha' } },
    ],
    hints: [
      'Conte o tempo desde o último instante em que estava tudo bem: fogo apagado ou alguém por perto.',
      'Guarde esse instante com millis(). Passou de 3000 ms, ligue uma variável “travado”. Só a presença desliga.',
      'A chama derruba a leitura: abaixo de 600 há fogo. O relé liga com LOW.',
    ],
    language: { best: 'cpp', why: 'Tempo, memória e segurança no mesmo programa: é assim que os equipamentos de verdade pensam.' },
    study: 'programar',
    solution: {
      cpp: `long seguro = 0;
bool travado = false;

void setup() {
  pinMode(3, INPUT);
  pinMode(7, OUTPUT);
  pinMode(8, OUTPUT);
  digitalWrite(7, HIGH);
}

void loop() {
  bool fogo = analogRead(A0) < 600;
  bool gente = digitalRead(3) == HIGH;
  if (gente) travado = false;
  if (gente || !fogo) seguro = millis();
  if ((long)millis() - seguro > 3000) travado = true;
  digitalWrite(7, travado ? LOW : HIGH);
  if (travado) tone(8, 2600);
  else noTone(8);
  delay(20);
}`,
      python: `seguro = 0
travado = False

def setup():
    pinMode(3, INPUT)
    pinMode(7, OUTPUT)
    pinMode(8, OUTPUT)
    digitalWrite(7, HIGH)

def loop():
    global seguro, travado
    fogo = analogRead(A0) < 600
    gente = digitalRead(3) == HIGH
    if gente:
        travado = False
    if gente or not fogo:
        seguro = millis()
    if millis() - seguro > 3000:
        travado = True
    digitalWrite(7, LOW if travado else HIGH)
    if travado:
        tone(8, 2600)
    else:
        noTone(8)
    delay(20)`,
    },
  },
  {
    id: 'casa-fechadura',
    title: 'Três toques para entrar',
    level: 'dificil',
    summary: 'A porta abre com três toques seguidos e fecha sozinha.',
    brief: 'Perco a chave toda semana. Pensei em uma senha simples só da família: três toques rápidos no sensor. Um toque de curioso não pode abrir.',
    goal: 'Três toques seguidos abrem a fechadura (90°) por 3 segundos. Se passar 1,5 segundo sem toque, a contagem volta a zero.',
    sensors: [
      { ask: 'Onde a família vai bater a senha?', part: 'toque', options: ['som', 'luz', 'toque'], spots: ['porta'], why: 'Na porta, ele conta cada dedo encostado e não se confunde com o barulho da rua.' },
    ],
    outputs: [{ part: 'servo', device: 'fechadura', label: 'Fechadura da porta' }],
    phases: [
      { say: 'Porta trancada.', secs: 1, read: [false], want: { servo: [0, 12] }, house: { sky: 'dia' } },
      { say: 'Um curioso encosta uma vez.', secs: 0.5, settle: 0.1, read: [true], want: { servo: [0, 12] }, house: { sky: 'dia', person: 'porta' } },
      { say: 'E fica esperando.', secs: 2.4, read: [false], want: { servo: [0, 12] }, house: { sky: 'dia', person: 'porta' } },
      { say: 'Você chega: primeiro toque.', secs: 0.4, settle: 0.1, read: [true], want: { servo: [0, 12] }, house: { sky: 'dia', person: 'porta' } },
      { say: 'Solta.', secs: 0.4, settle: 0.1, read: [false], want: { servo: [0, 12] }, house: { sky: 'dia', person: 'porta' } },
      { say: 'Segundo toque.', secs: 0.4, settle: 0.1, read: [true], want: { servo: [0, 12] }, house: { sky: 'dia', person: 'porta' } },
      { say: 'Solta.', secs: 0.4, settle: 0.1, read: [false], want: { servo: [0, 12] }, house: { sky: 'dia', person: 'porta' } },
      { say: 'Terceiro toque.', secs: 0.6, settle: 0.2, read: [true], want: { servo: [78, 102] }, house: { sky: 'dia', person: 'porta' } },
      { say: 'Tempo para entrar.', secs: 1.6, settle: 0.1, read: [false], want: { servo: [78, 102] }, house: { sky: 'dia', person: 'porta' } },
      { say: 'Trancou de novo.', secs: 2.4, settle: 1.3, read: [false], want: { servo: [0, 12] }, house: { sky: 'dia' } },
    ],
    hints: [
      'Conte só o começo de cada toque: agora está HIGH e na volta anterior estava LOW.',
      'Guarde millis() a cada toque. Se a diferença passar de 1500, zere a contagem.',
      'Na contagem 3, guarde o instante em que abriu e zere. Enquanto passarem menos de 3000 ms desse instante, o servo fica em 90.',
    ],
    language: { best: 'cpp', why: 'Contador e dois relógios com millis(): um ótimo treino para quem vai competir.' },
    study: 'motores',
    solution: {
      cpp: `#include <Servo.h>

Servo trava;
int toques = 0;
int antes = LOW;
long ultimo = 0;
long abriu = -3000;

void setup() {
  pinMode(2, INPUT);
  trava.attach(9);
  trava.write(0);
}

void loop() {
  long agora = millis();
  int dedo = digitalRead(2);
  if (dedo == HIGH && antes == LOW) {
    toques = toques + 1;
    ultimo = agora;
  }
  antes = dedo;
  if (agora - ultimo > 1500) toques = 0;
  if (toques == 3) {
    abriu = agora;
    toques = 0;
  }
  trava.write(agora - abriu < 3000 ? 90 : 0);
  delay(20);
}`,
      python: `trava = Servo(9)
toques = 0
antes = LOW
ultimo = 0
abriu = -3000

def setup():
    pinMode(2, INPUT)
    trava.write(0)

def loop():
    global toques, antes, ultimo, abriu
    agora = millis()
    dedo = digitalRead(2)
    if dedo == HIGH and antes == LOW:
        toques = toques + 1
        ultimo = agora
    antes = dedo
    if agora - ultimo > 1500:
        toques = 0
    if toques == 3:
        abriu = agora
        toques = 0
    trava.write(90 if agora - abriu < 3000 else 0)
    delay(20)`,
    },
  },
];
