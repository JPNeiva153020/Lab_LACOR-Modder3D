import type { Challenge } from './types.js';

/** Terceira leva, nível médio: força regulável, memória, tempo e duas condições juntas. */
export const HOUSE_CHALLENGES_4: Challenge[] = [
  {
    id: 'casa-vaga',
    title: 'Semáforo da garagem',
    level: 'medio',
    summary: 'Verde, amarelo e vermelho para estacionar sem bater.',
    brief: 'A garagem é apertada. Já encostei o para-choque na parede duas vezes. Queria um sinal que dissesse quando parar.',
    goal: 'Verde com mais de 40 cm até a parede, amarelo entre 40 e 20 cm, vermelho com menos de 20 cm. Uma luz de cada vez.',
    sensors: [
      { ask: 'Como saber quanto falta para a parede?', part: 'distancia', options: ['distancia', 'presenca', 'vibra'], spots: ['vaga'], why: 'No fundo da garagem ele mede o espaço que resta. O sensor de vibração só avisaria depois da batida.' },
    ],
    outputs: [
      { part: 'verde', device: 'vagaVerde', label: 'Pode vir' },
      { part: 'amarelo', device: 'vagaAmarela', label: 'Devagar' },
      { part: 'vermelho', device: 'vagaVermelha', label: 'Pare' },
    ],
    phases: [
      { say: 'O carro está na entrada: 75 cm.', secs: 1.4, read: [75], want: { verde: 'on', amarelo: 'off', vermelho: 'off' }, house: { sky: 'dia', car: 1 } },
      { say: 'De ré, chegando: 30 cm.', secs: 1.7, read: [30], want: { verde: 'off', amarelo: 'on', vermelho: 'off' }, house: { sky: 'dia', car: 0.35 } },
      { say: 'Pare! 12 cm.', secs: 1.7, read: [12], want: { verde: 'off', amarelo: 'off', vermelho: 'on' }, house: { sky: 'dia', car: 0 } },
      { say: 'O carro sai de novo.', secs: 1.6, read: [75], want: { verde: 'on', amarelo: 'off', vermelho: 'off' }, house: { sky: 'dia', car: 1 } },
    ],
    hints: [
      'Este sensor lê mais alto quanto mais perto. Mude a distância no painel e anote as leituras.',
      'A 40 cm a leitura fica perto de 150, e a 20 cm perto de 273.',
      'Use if, else if e else: maior que 273, vermelho; maior que 150, amarelo; senão, verde. Em cada caso, apague os outros dois.',
    ],
    language: { best: 'python', why: 'Três caminhos ficam claros com if, elif e else.' },
    study: 'programar',
    solution: {
      cpp: `void setup() {
  pinMode(10, OUTPUT);
  pinMode(11, OUTPUT);
  pinMode(12, OUTPUT);
}

void loop() {
  int perto = analogRead(A0);
  bool pare = perto > 273;
  bool devagar = perto > 150 && !pare;
  digitalWrite(11, pare ? HIGH : LOW);
  digitalWrite(12, devagar ? HIGH : LOW);
  digitalWrite(10, !pare && !devagar ? HIGH : LOW);
  delay(50);
}`,
      python: `def luzes(verde, amarelo, vermelho):
    digitalWrite(10, verde)
    digitalWrite(12, amarelo)
    digitalWrite(11, vermelho)

def setup():
    pinMode(10, OUTPUT)
    pinMode(11, OUTPUT)
    pinMode(12, OUTPUT)

def loop():
    perto = analogRead(A0)
    if perto > 273:
        luzes(LOW, LOW, HIGH)
    elif perto > 150:
        luzes(LOW, HIGH, LOW)
    else:
        luzes(HIGH, LOW, LOW)
    delay(50)`,
    },
  },
  {
    id: 'casa-luz-regulavel',
    title: 'Luz na medida',
    level: 'medio',
    summary: 'Um controle na parede regula a força da luz.',
    brief: 'Para ler eu quero luz forte. Para ver filme, quase nada. Hoje só tenho aceso ou apagado, e fico levantando para trocar de abajur.',
    goal: 'A luz da sala acompanha o controle: em 0% apaga, em 50% fica pela metade, em 100% acende toda.',
    sensors: [
      { ask: 'Como a pessoa vai escolher a força da luz?', part: 'dial', options: ['botao', 'dial', 'toque'], spots: ['parede'], why: 'O controle deslizante dá todos os valores do meio. Botão e toque só dizem sim ou não.' },
    ],
    outputs: [{ part: 'branco', device: 'lampada', label: 'Luz da sala' }],
    phases: [
      { say: 'Controle no zero.', secs: 1.2, read: [0], want: { branco: 'off' }, house: { sky: 'noite', person: 'sala' } },
      { say: 'Luz de cinema: 20%.', secs: 1.5, read: [20], want: { branco: [0.1, 0.32] }, house: { sky: 'noite', person: 'sala' } },
      { say: 'Metade: 50%.', secs: 1.5, read: [50], want: { branco: [0.38, 0.62] }, house: { sky: 'noite', person: 'sala' } },
      { say: 'Hora de ler: 100%.', secs: 1.5, read: [100], want: { branco: [0.92, 1] }, house: { sky: 'noite', person: 'sala' } },
      { say: 'Apaga tudo.', secs: 1.3, read: [0], want: { branco: 'off' }, house: { sky: 'noite' } },
    ],
    hints: [
      'digitalWrite só conhece aceso e apagado. analogWrite conhece os valores do meio.',
      'A leitura vai de 0 a 1023, e o analogWrite de 0 a 255. Quantas vezes um cabe no outro?',
      'Divida por 4: analogWrite(6, analogRead(A0) / 4).',
    ],
    language: { best: 'cpp', why: 'O programa inteiro cabe em uma linha do loop.' },
    study: 'saidas',
    solution: {
      cpp: `void setup() {
  pinMode(6, OUTPUT);
}

void loop() {
  analogWrite(6, analogRead(A0) / 4);
  delay(20);
}`,
      python: `def setup():
    pinMode(6, OUTPUT)

def loop():
    analogWrite(6, analogRead(A0) // 4)
    delay(20)`,
    },
  },
  {
    id: 'casa-ventilador-velocidades',
    title: 'Ventilador de duas velocidades',
    level: 'medio',
    summary: 'Sopra fraco no morno e forte no calor.',
    brief: 'Meu ventilador só tem uma velocidade: furacão. Em noite morna eu passo frio, e em noite quente ele é ótimo.',
    goal: 'Até 26 °C fica desligado. De 26 a 31 °C gira perto da metade da força. Acima de 31 °C, com toda a força.',
    sensors: [
      { ask: 'O que decide a velocidade?', part: 'temp', options: ['ar', 'temp', 'presenca'], spots: ['quarto'], why: 'O vento precisa acompanhar o calor de onde a pessoa dorme.' },
    ],
    outputs: [{ part: 'vento', device: 'ventilador', label: 'Ventilador do quarto' }],
    phases: [
      { say: 'Noite fresca: 23 °C.', secs: 1.2, read: [23], want: { vento: 'off' }, house: { sky: 'noite', person: 'quarto' } },
      { say: 'Morna: 28 °C.', secs: 1.7, read: [28], want: { vento: [0.3, 0.7] }, house: { sky: 'noite', person: 'quarto' } },
      { say: 'Calor de verdade: 34 °C.', secs: 1.8, read: [34], want: { vento: [0.9, 1] }, house: { sky: 'noite', person: 'quarto', heat: true } },
      { say: 'Começa a refrescar: 28 °C.', secs: 1.6, read: [28], want: { vento: [0.3, 0.7] }, house: { sky: 'noite', person: 'quarto' } },
      { say: 'Fresca de novo: 23 °C.', secs: 1.4, read: [23], want: { vento: 'off' }, house: { sky: 'noite', person: 'quarto' } },
    ],
    hints: [
      'São três situações, então são dois limites.',
      'Transforme em graus: analogRead(A0) * 500.0 / 1023. A força vai de 0 a 255 no analogWrite.',
      'Acima de 31, analogWrite(5, 255). Senão, acima de 26, analogWrite(5, 120). Senão, 0.',
    ],
    language: { best: 'python', why: 'A escada de if, elif e else mostra os três casos em ordem.' },
    study: 'motores',
    solution: {
      cpp: `void setup() {
  pinMode(5, OUTPUT);
}

void loop() {
  float graus = analogRead(A0) * 500.0 / 1023;
  if (graus > 31) analogWrite(5, 255);
  else if (graus > 26) analogWrite(5, 120);
  else analogWrite(5, 0);
  delay(100);
}`,
      python: `def setup():
    pinMode(5, OUTPUT)

def loop():
    graus = analogRead(A0) * 500 / 1023
    if graus > 31:
        analogWrite(5, 255)
    elif graus > 26:
        analogWrite(5, 120)
    else:
        analogWrite(5, 0)
    delay(100)`,
    },
  },
  {
    id: 'casa-abajur-toque',
    title: 'Abajur de um toque',
    level: 'medio',
    summary: 'Um toque acende, outro toque apaga.',
    brief: 'Toda noite procuro o interruptor do abajur no escuro e derrubo o copo d’água. Queria só encostar o dedo no criado-mudo.',
    goal: 'Cada toque troca o abajur: apagado vira aceso, aceso vira apagado. Segurar o dedo conta como um toque só.',
    sensors: [
      { ask: 'Como mandar no abajur sem enxergar?', part: 'toque', options: ['luz', 'som', 'toque'], spots: ['quarto'], why: 'Ao lado da cama a mão alcança deitada. Com som, uma tosse acenderia a luz.' },
    ],
    outputs: [{ part: 'rele', device: 'luzCama', label: 'Abajur' }],
    phases: [
      { say: 'Quarto escuro.', secs: 1.1, read: [false], want: { rele: 'off' }, house: { sky: 'noite', person: 'quarto' } },
      { say: 'Você encosta e segura o dedo.', secs: 1.8, settle: 0.3, read: [true], want: { rele: 'on' }, house: { sky: 'noite', person: 'quarto' } },
      { say: 'Solta: continua aceso.', secs: 1.4, settle: 0.1, read: [false], want: { rele: 'on' }, house: { sky: 'noite', person: 'quarto' } },
      { say: 'Outro toque apaga.', secs: 1.2, settle: 0.3, read: [true], want: { rele: 'off' }, house: { sky: 'noite', person: 'quarto' } },
      { say: 'Solta: continua apagado.', secs: 1.3, settle: 0.1, read: [false], want: { rele: 'off' }, house: { sky: 'noite', person: 'quarto' } },
    ],
    hints: [
      'O abajur precisa lembrar de como está. Guarde isso em uma variável.',
      'Troque só no começo do toque: agora está HIGH e na volta anterior do loop estava LOW.',
      'if (dedo == HIGH && antes == LOW) aceso = !aceso; antes = dedo; depois mande o relé: LOW liga.',
    ],
    language: { best: 'cpp', why: 'Guardar a leitura anterior é um truque que você vai usar em todo robô com botão.' },
    study: 'programar',
    solution: {
      cpp: `bool aceso = false;
int antes = LOW;

void setup() {
  pinMode(2, INPUT);
  pinMode(7, OUTPUT);
  digitalWrite(7, HIGH);
}

void loop() {
  int dedo = digitalRead(2);
  if (dedo == HIGH && antes == LOW) aceso = !aceso;
  antes = dedo;
  digitalWrite(7, aceso ? LOW : HIGH);
  delay(20);
}`,
      python: `aceso = False
antes = LOW

def setup():
    pinMode(2, INPUT)
    pinMode(7, OUTPUT)
    digitalWrite(7, HIGH)

def loop():
    global aceso, antes
    dedo = digitalRead(2)
    if dedo == HIGH and antes == LOW:
        aceso = not aceso
    antes = dedo
    digitalWrite(7, LOW if aceso else HIGH)
    delay(20)`,
    },
  },
  {
    id: 'casa-cafe',
    title: 'Café quando amanhece',
    level: 'medio',
    summary: 'A cafeteira liga com o sol e desliga sozinha.',
    brief: 'Acordo com o sol, e a primeira coisa que quero é café pronto. Só que já esqueci a cafeteira ligada o dia todo.',
    goal: 'Quando amanhece, a cafeteira liga por 3 segundos e desliga. Só liga outra vez no próximo amanhecer.',
    sensors: [
      { ask: 'Como a cafeteira vai saber que amanheceu?', part: 'luz', options: ['luz', 'temp', 'som'], spots: ['janela', 'telhado', 'varal'], why: 'O sensor virado para a rua percebe o dia chegando em qualquer época do ano.' },
    ],
    outputs: [{ part: 'rele', device: 'cafeteira', label: 'Cafeteira' }],
    phases: [
      { say: 'Ainda é noite.', secs: 1.2, read: [2], want: { rele: 'off' }, house: { sky: 'noite', person: 'quarto' } },
      { say: 'Amanhece.', secs: 2.4, settle: 0.4, read: [65], want: { rele: 'on' }, house: { sky: 'dia', person: 'quarto' } },
      { say: 'Café pronto. O dia continua claro.', secs: 2.8, settle: 1.2, read: [80], want: { rele: 'off' }, house: { sky: 'dia', person: 'cozinha' } },
      { say: 'Anoitece.', secs: 1.4, read: [2], want: { rele: 'off' }, house: { sky: 'noite' } },
      { say: 'Outro dia nasce.', secs: 1.8, settle: 0.4, read: [65], want: { rele: 'on' }, house: { sky: 'dia', person: 'quarto' } },
    ],
    hints: [
      'O que importa é a mudança de escuro para claro, e não estar claro.',
      'Guarde em uma variável se na volta anterior era dia. Agora é dia e antes não era: amanheceu.',
      'No amanhecer, guarde millis() em “inicio”. O relé fica em LOW enquanto millis() - inicio for menor que 3000.',
    ],
    language: { best: 'python', why: 'Fica fácil dar nome às coisas: dia, antes, inicio.' },
    study: 'programar',
    solution: {
      cpp: `bool antes = false;
long inicio = -3000;

void setup() {
  pinMode(7, OUTPUT);
  digitalWrite(7, HIGH);
}

void loop() {
  long agora = millis();
  bool dia = analogRead(A0) < 300;
  if (dia && !antes) inicio = agora;
  antes = dia;
  digitalWrite(7, agora - inicio < 3000 ? LOW : HIGH);
  delay(20);
}`,
      python: `antes = False
inicio = -3000

def setup():
    pinMode(7, OUTPUT)
    digitalWrite(7, HIGH)

def loop():
    global antes, inicio
    agora = millis()
    dia = analogRead(A0) < 300
    if dia and not antes:
        inicio = agora
    antes = dia
    digitalWrite(7, LOW if agora - inicio < 3000 else HIGH)
    delay(20)`,
    },
  },
  {
    id: 'casa-comedouro',
    title: 'Ração na medida',
    level: 'medio',
    summary: 'Um aperto libera uma porção, e só uma.',
    brief: 'As crianças adoram dar comida para o Thor e enchem o pote até transbordar. O veterinário já reclamou do peso dele.',
    goal: 'Cada aperto abre o comedouro (90°) por 2 segundos e fecha (0°), mesmo se a pessoa continuar segurando o botão.',
    sensors: [
      { ask: 'Como pedir uma porção?', part: 'botao', options: ['presenca', 'botao', 'som'], spots: ['parede', 'quarto', 'cozinha'], why: 'O botão fica dentro de casa. Com sensor de presença, o próprio cachorro se serviria.' },
    ],
    outputs: [{ part: 'servo', device: 'comedouro', label: 'Portinha da ração' }],
    phases: [
      { say: 'Comedouro fechado.', secs: 1.2, read: [false], want: { servo: [0, 12] }, house: { sky: 'dia', dog: 'dorme' } },
      { say: 'Uma criança aperta e não solta.', secs: 1.5, settle: 0.4, read: [true], want: { servo: [78, 102] }, house: { sky: 'dia', dog: 'acordado', person: 'sala' } },
      { say: 'Ela continua segurando.', secs: 2.2, settle: 1, read: [true], want: { servo: [0, 12] }, house: { sky: 'dia', dog: 'acordado', person: 'sala' } },
      { say: 'Enfim solta.', secs: 1.2, settle: 0.2, read: [false], want: { servo: [0, 12] }, house: { sky: 'dia', dog: 'acordado' } },
      { say: 'Hora do jantar: outro aperto.', secs: 1.4, settle: 0.4, read: [true], want: { servo: [78, 102] }, house: { sky: 'noite', dog: 'acordado', person: 'sala' } },
    ],
    hints: [
      'O que vale é o momento em que o botão desce, e não quanto tempo ele fica apertado.',
      'O botão lê LOW apertado. Compare com a leitura anterior para achar o começo do aperto.',
      'No começo do aperto, guarde millis(). Se passaram menos de 2000 ms, write(90). Senão, write(0).',
    ],
    language: { best: 'cpp', why: 'Junta botão, tempo e servo: três coisas que todo robô usa.' },
    study: 'motores',
    solution: {
      cpp: `#include <Servo.h>

Servo portinha;
int antes = HIGH;
long abriu = -2000;

void setup() {
  pinMode(2, INPUT);
  portinha.attach(9);
  portinha.write(0);
}

void loop() {
  long agora = millis();
  int botao = digitalRead(2);
  if (botao == LOW && antes == HIGH) abriu = agora;
  antes = botao;
  portinha.write(agora - abriu < 2000 ? 90 : 0);
  delay(20);
}`,
      python: `portinha = Servo(9)
antes = HIGH
abriu = -2000

def setup():
    pinMode(2, INPUT)
    portinha.write(0)

def loop():
    global antes, abriu
    agora = millis()
    botao = digitalRead(2)
    if botao == LOW and antes == HIGH:
        abriu = agora
    antes = botao
    portinha.write(90 if agora - abriu < 2000 else 0)
    delay(20)`,
    },
  },
  {
    id: 'casa-exaustor',
    title: 'Exaustor que acompanha a fumaça',
    level: 'medio',
    summary: 'Pouca fumaça, pouco barulho. Muita fumaça, força total.',
    brief: 'O exaustor faz tanto barulho que ninguém conversa na cozinha. Para um ovo frito não precisa daquilo tudo.',
    goal: 'Sem fumaça o exaustor para. Com 35% gira perto da metade da força. Com 80%, com toda a força.',
    sensors: [
      { ask: 'O que o exaustor precisa medir?', part: 'gas', options: ['som', 'gas', 'agua'], spots: ['fogao'], why: 'No teto, em cima do fogão, a fumaça passa antes de se espalhar.' },
    ],
    outputs: [{ part: 'vento', device: 'exaustor', label: 'Exaustor' }],
    phases: [
      { say: 'Fogão apagado.', secs: 1.2, read: [4], want: { vento: 'off' }, house: { sky: 'dia' } },
      { say: 'Ovo frito: 35%.', secs: 1.7, read: [35], want: { vento: [0.25, 0.65] }, house: { sky: 'dia', flame: true, smoke: 0.3, person: 'cozinha' } },
      { say: 'Fritura pesada: 80%.', secs: 1.8, read: [80], want: { vento: [0.9, 1] }, house: { sky: 'dia', flame: true, smoke: 1, person: 'cozinha' } },
      { say: 'Só um resto: 35%.', secs: 1.6, read: [35], want: { vento: [0.25, 0.65] }, house: { sky: 'dia', smoke: 0.3 } },
      { say: 'Ar limpo.', secs: 1.4, read: [4], want: { vento: 'off' }, house: { sky: 'dia' } },
    ],
    hints: [
      'A força precisa subir junto com a leitura. map() faz essa conversão.',
      'Sem fumaça a leitura fica perto de 115, com 35% perto de 380, e com 80% perto de 770.',
      'Abaixo de 200, analogWrite(5, 0). Senão, map(leitura, 200, 750, 60, 255) preso com constrain entre 0 e 255.',
    ],
    language: { best: 'cpp', why: 'map e constrain são as ferramentas de quem controla motor com sensor.' },
    study: 'motores',
    solution: {
      cpp: `void setup() {
  pinMode(5, OUTPUT);
}

void loop() {
  int fumaca = analogRead(A0);
  if (fumaca < 200) {
    analogWrite(5, 0);
  } else {
    analogWrite(5, constrain(map(fumaca, 200, 750, 60, 255), 0, 255));
  }
  delay(50);
}`,
      python: `def setup():
    pinMode(5, OUTPUT)

def loop():
    fumaca = analogRead(A0)
    if fumaca < 200:
        analogWrite(5, 0)
    else:
        analogWrite(5, constrain(map(fumaca, 200, 750, 60, 255), 0, 255))
    delay(50)`,
    },
  },
  {
    id: 'casa-rega-noturna',
    title: 'Rega só depois do sol',
    level: 'medio',
    summary: 'Espera escurecer para a água não evaporar.',
    brief: 'Reguei a horta ao meio-dia e metade da água sumiu no calor. Minha vizinha ensinou: planta se rega quando o sol vai embora.',
    goal: 'O irrigador liga apenas quando a terra está seca e já escureceu.',
    sensors: [
      { ask: 'Como saber se a planta tem sede?', part: 'solo', options: ['solo', 'chuva', 'temp'], spots: ['horta'], why: 'A umidade que conta é a da terra em volta da raiz.' },
      { ask: 'Como saber que o sol se foi?', part: 'luz', options: ['som', 'temp', 'luz'], spots: ['janela', 'telhado', 'varal'], why: 'Virado para fora, ele vê a claridade do céu.' },
    ],
    outputs: [{ part: 'rele', device: 'irrigador', label: 'Irrigador' }],
    phases: [
      { say: 'Terra úmida, meio-dia.', secs: 1.2, read: [70, 85], want: { rele: 'off' }, house: { sky: 'dia' } },
      { say: 'A terra secou, mas o sol está forte.', secs: 1.7, read: [15, 90], want: { rele: 'off' }, house: { sky: 'dia', dryGarden: true } },
      { say: 'Escurece, terra seca.', secs: 2, read: [15, 3], want: { rele: 'on' }, house: { sky: 'noite', dryGarden: true } },
      { say: 'Terra úmida: 70%.', secs: 1.6, read: [70, 3], want: { rele: 'off' }, house: { sky: 'noite' } },
    ],
    hints: [
      'As duas coisas precisam ser verdade: seca e escuro.',
      'Terra seca: analogRead(A0) maior que 450. Escuro: analogRead(A1) maior que 600.',
      'Junte com && (em Python, and). Se valer, digitalWrite(7, LOW) liga o irrigador. Senão, HIGH.',
    ],
    language: { best: 'python', why: 'A regra vira quase uma frase: if seca and escuro.' },
    study: 'programar',
    solution: {
      cpp: `void setup() {
  pinMode(7, OUTPUT);
  digitalWrite(7, HIGH);
}

void loop() {
  bool seca = analogRead(A0) > 450;
  bool escuro = analogRead(A1) > 600;
  digitalWrite(7, seca && escuro ? LOW : HIGH);
  delay(100);
}`,
      python: `def setup():
    pinMode(7, OUTPUT)
    digitalWrite(7, HIGH)

def loop():
    seca = analogRead(A0) > 450
    escuro = analogRead(A1) > 600
    digitalWrite(7, LOW if seca and escuro else HIGH)
    delay(100)`,
    },
  },
  {
    id: 'casa-rega-chuva',
    title: 'Regar na chuva, não',
    level: 'medio',
    summary: 'Se está chovendo, a torneira fica fechada.',
    brief: 'Meu irrigador tem um relógio que liga todo dia, faça sol ou chuva. Ver a mangueira ligada em pleno temporal dói no bolso.',
    goal: 'O irrigador liga com a terra seca, mas nunca enquanto estiver chovendo.',
    sensors: [
      { ask: 'Como saber que a terra secou?', part: 'solo', options: ['agua', 'solo', 'luz'], spots: ['horta'], why: 'Enterrado, ele mede a água que a raiz encontra.' },
      { ask: 'E como saber que está chovendo?', part: 'chuva', options: ['chuva', 'agua', 'som'], spots: ['telhado', 'varal'], why: 'A céu aberto, as primeiras gotas já mudam a leitura.' },
    ],
    outputs: [{ part: 'rele', device: 'irrigador', label: 'Irrigador' }],
    phases: [
      { say: 'Terra úmida, tempo bom.', secs: 1.2, read: [70, 0], want: { rele: 'off' }, house: { sky: 'dia' } },
      { say: 'Terra seca, e começa a chover.', secs: 1.8, read: [18, 75], want: { rele: 'off' }, house: { sky: 'chuva', dryGarden: true } },
      { say: 'Era só uma pancada: ainda seca.', secs: 1.9, read: [18, 0], want: { rele: 'on' }, house: { sky: 'dia', dryGarden: true } },
      { say: 'Agora está molhada.', secs: 1.5, read: [75, 0], want: { rele: 'off' }, house: { sky: 'dia' } },
    ],
    hints: [
      'Pense em duas perguntas: precisa de água? Já está caindo água de graça?',
      'Seca: analogRead(A0) maior que 450. Chovendo: analogRead(A1) menor que 700.',
      'Ligue com seca && !chovendo. O ! quer dizer “não”. Em Python: seca and not chovendo.',
    ],
    language: { best: 'cpp', why: 'Bom lugar para conhecer o ! do C++.' },
    study: 'programar',
    solution: {
      cpp: `void setup() {
  pinMode(7, OUTPUT);
  digitalWrite(7, HIGH);
}

void loop() {
  bool seca = analogRead(A0) > 450;
  bool chovendo = analogRead(A1) < 700;
  digitalWrite(7, seca && !chovendo ? LOW : HIGH);
  delay(100);
}`,
      python: `def setup():
    pinMode(7, OUTPUT)
    digitalWrite(7, HIGH)

def loop():
    seca = analogRead(A0) > 450
    chovendo = analogRead(A1) < 700
    digitalWrite(7, LOW if seca and not chovendo else HIGH)
    delay(100)`,
    },
  },
  {
    id: 'casa-campainha-pisca',
    title: 'Campainha que pisca a luz',
    level: 'medio',
    summary: 'A luz da sala pisca para quem está de fone.',
    brief: 'Minha filha joga com fone de ouvido e nunca escuta a campainha. Já deixei a pizza esfriar do lado de fora.',
    goal: 'Um toque na porta faz a luz da sala piscar. Ela continua piscando por 3 segundos depois que o dedo sai.',
    sensors: [
      { ask: 'Como a visita vai chamar?', part: 'toque', options: ['toque', 'temp', 'luz'], spots: ['porta'], why: 'Fica na porta e responde só ao dedo de quem chama.' },
    ],
    outputs: [{ part: 'branco', device: 'lampada', label: 'Luz da sala' }],
    phases: [
      { say: 'Ninguém na porta.', secs: 1.2, read: [false], want: { branco: 'off' }, house: { sky: 'noite', person: 'sala' } },
      { say: 'A pizza chegou: um toque.', secs: 1.9, read: [true], want: { branco: [0.25, 0.75] }, house: { sky: 'noite', person: 'porta' } },
      { say: 'O entregador espera. A luz continua piscando.', secs: 2.2, settle: 0.4, read: [false], want: { branco: [0.25, 0.75] }, house: { sky: 'noite', person: 'porta' } },
      { say: 'A luz sossega.', secs: 2.6, settle: 1.2, read: [false], want: { branco: 'off' }, house: { sky: 'noite', person: 'sala' } },
    ],
    hints: [
      'Dá para piscar sem delay: o relógio millis() já vai mudando sozinho.',
      'millis() / 200 % 2 vale 0 por 200 ms e 1 pelos 200 ms seguintes, para sempre.',
      'Guarde millis() a cada volta com o dedo encostado. Se passaram menos de 3000 ms, digitalWrite(6, millis() / 200 % 2). Senão, LOW.',
    ],
    language: { best: 'cpp', why: 'O resto da divisão (%) transforma o relógio em pisca-pisca.' },
    study: 'programar',
    solution: {
      cpp: `long ultimo = -3000;

void setup() {
  pinMode(2, INPUT);
  pinMode(6, OUTPUT);
}

void loop() {
  long agora = millis();
  if (digitalRead(2) == HIGH) ultimo = agora;
  if (agora - ultimo < 3000 && agora / 200 % 2 == 0) {
    digitalWrite(6, HIGH);
  } else {
    digitalWrite(6, LOW);
  }
}`,
      python: `ultimo = -3000

def setup():
    pinMode(2, INPUT)
    pinMode(6, OUTPUT)

def loop():
    global ultimo
    agora = millis()
    if digitalRead(2) == HIGH:
        ultimo = agora
    if agora - ultimo < 3000 and agora // 200 % 2 == 0:
        digitalWrite(6, HIGH)
    else:
        digitalWrite(6, LOW)`,
    },
  },
  {
    id: 'casa-luz-bebe',
    title: 'Luz suave para o bebê',
    level: 'medio',
    summary: 'Com o choro, o abajur acende bem fraquinho.',
    brief: 'Quando ele chora de madrugada, acendo a luz e ele desperta de vez. Se fosse uma luz bem fraca, dava para ver e ele dormia de novo.',
    goal: 'O choro acende o abajur com pouca força, entre 10% e 40%. Ele apaga 3 segundos depois do último choro.',
    sensors: [
      { ask: 'Como o abajur vai saber do choro?', part: 'som', options: ['luz', 'som', 'ar'], spots: ['quarto'], why: 'Perto do berço, o choro é muito mais alto que os barulhos da rua.' },
    ],
    outputs: [{ part: 'branco', device: 'luzCama', label: 'Abajur' }],
    phases: [
      { say: 'O bebê dorme.', secs: 1.2, read: [6], want: { branco: 'off' }, house: { sky: 'noite', baby: 'dorme' } },
      { say: 'Ele acorda chorando.', secs: 1.8, read: [85], want: { branco: [0.1, 0.4] }, house: { sky: 'noite', baby: 'chora' } },
      { say: 'Para e toma fôlego.', secs: 1.4, settle: 0.1, read: [10], want: { branco: [0.1, 0.4] }, house: { sky: 'noite', baby: 'dorme' } },
      { say: 'Chora mais um pouco.', secs: 1.4, settle: 0.1, read: [80], want: { branco: [0.1, 0.4] }, house: { sky: 'noite', baby: 'chora', person: 'quarto' } },
      { say: 'Dormiu.', secs: 4.2, settle: 3.2, read: [6], want: { branco: 'off' }, house: { sky: 'noite', baby: 'dorme' } },
    ],
    hints: [
      'São dois problemas: pouca luz, e esperar um tempo antes de apagar.',
      'Choro passa de 850 na leitura; use o limite 750. Para luz fraca, analogWrite(6, 60).',
      'Guarde millis() a cada choro. Se passaram menos de 3000 ms, analogWrite(6, 60). Senão, 0.',
    ],
    language: { best: 'python', why: 'O programa fica curto e dá para trocar a força da luz em um número só.' },
    study: 'saidas',
    solution: {
      cpp: `long choro = -3000;

void setup() {
  pinMode(6, OUTPUT);
}

void loop() {
  long agora = millis();
  if (analogRead(A0) > 750) choro = agora;
  analogWrite(6, agora - choro < 3000 ? 60 : 0);
  delay(20);
}`,
      python: `choro = -3000

def setup():
    pinMode(6, OUTPUT)

def loop():
    global choro
    agora = millis()
    if analogRead(A0) > 750:
        choro = agora
    analogWrite(6, 60 if agora - choro < 3000 else 0)
    delay(20)`,
    },
  },
  {
    id: 'casa-tonel',
    title: 'Tonel que guarda a chuva',
    level: 'medio',
    summary: 'Abre a calha na chuva e fecha antes de transbordar.',
    brief: 'Coloquei um tonel para juntar água da chuva e lavar o quintal. Se a tampa fica aberta entra sujeira, e se enche demais vira uma lagoa.',
    goal: 'A tampa da calha abre (90°) quando chove e o tonel tem espaço. Fecha (0°) quando para de chover ou quando ele passa de 85%.',
    sensors: [
      { ask: 'Como saber que está chovendo?', part: 'chuva', options: ['som', 'chuva', 'luz'], spots: ['telhado', 'varal'], why: 'A céu aberto ele se molha com as primeiras gotas.' },
      { ask: 'Como saber se ainda cabe água?', part: 'agua', options: ['solo', 'chuva', 'agua'], spots: ['cisterna'], why: 'Dentro do tonel ele acompanha a água subindo.' },
    ],
    outputs: [{ part: 'servo', device: 'calha', label: 'Tampa da calha' }],
    phases: [
      { say: 'Tempo seco, tonel com 25%.', secs: 1.3, read: [0, 25], want: { servo: [0, 12] }, house: { sky: 'dia', barrel: 0.25 } },
      { say: 'Começa a chover.', secs: 1.8, read: [80, 45], want: { servo: [78, 102] }, house: { sky: 'chuva', barrel: 0.45 } },
      { say: 'Ainda chove, tonel com 95%.', secs: 1.8, read: [80, 95], want: { servo: [0, 12] }, house: { sky: 'chuva', barrel: 0.95 } },
      { say: 'Você usou metade, e continua chovendo.', secs: 1.7, read: [80, 45], want: { servo: [78, 102] }, house: { sky: 'chuva', barrel: 0.45 } },
      { say: 'O sol voltou.', secs: 1.5, read: [0, 60], want: { servo: [0, 12] }, house: { sky: 'dia', barrel: 0.6 } },
    ],
    hints: [
      'A tampa só abre com duas condições: chove e cabe.',
      'Chovendo: analogRead(A0) menor que 700. Cabe água: analogRead(A1) menor que 610.',
      'Se as duas valerem, write(90). Senão, write(0).',
    ],
    language: { best: 'cpp', why: 'Dois sensores e um servo: igual aos robôs que decidem antes de se mexer.' },
    study: 'motores',
    solution: {
      cpp: `#include <Servo.h>

Servo tampa;

void setup() {
  tampa.attach(9);
  tampa.write(0);
}

void loop() {
  bool chove = analogRead(A0) < 700;
  bool cabe = analogRead(A1) < 610;
  tampa.write(chove && cabe ? 90 : 0);
  delay(50);
}`,
      python: `tampa = Servo(9)

def setup():
    tampa.write(0)

def loop():
    chove = analogRead(A0) < 700
    cabe = analogRead(A1) < 610
    tampa.write(90 if chove and cabe else 0)
    delay(50)`,
    },
  },
  {
    id: 'casa-geladeira-paciente',
    title: 'Geladeira com paciência',
    level: 'medio',
    summary: 'Só reclama se a porta ficar aberta por muito tempo.',
    brief: 'O alarme da geladeira funcionou, mas agora ele apita até quando pego um copo d’água. A família quer jogar tudo fora.',
    goal: 'O alarme toca só depois de 2 segundos seguidos com a porta aberta, e para quando ela fecha.',
    sensors: [
      { ask: 'Como saber que a porta está aberta?', part: 'luz', options: ['luz', 'vibra', 'agua'], spots: ['geladeira'], why: 'Lá dentro é escuro. Qualquer luz quer dizer porta aberta.' },
    ],
    outputs: [{ part: 'buzzer', device: 'sirene', label: 'Alarme' }],
    phases: [
      { say: 'Porta fechada.', secs: 2.6, read: [1], want: { buzzer: 'off' }, house: { sky: 'dia' } },
      { say: 'Só um copo d’água.', secs: 1.4, settle: 0.1, read: [75], want: { buzzer: 'off' }, house: { sky: 'dia', fridgeOpen: true, person: 'cozinha' } },
      { say: 'Fechou.', secs: 1.2, settle: 0.1, read: [1], want: { buzzer: 'off' }, house: { sky: 'dia' } },
      { say: 'Alguém abre de novo.', secs: 1.4, settle: 0.1, read: [75], want: { buzzer: 'off' }, house: { sky: 'dia', fridgeOpen: true, person: 'cozinha' } },
      { say: 'E esquece aberta.', secs: 2.4, settle: 1, read: [75], want: { buzzer: 'on' }, house: { sky: 'dia', fridgeOpen: true } },
      { say: 'A porta é fechada.', secs: 1.4, settle: 0.4, read: [1], want: { buzzer: 'off' }, house: { sky: 'dia' } },
    ],
    hints: [
      'Você precisa saber há quanto tempo ela está aberta, sem somar as aberturas curtas.',
      'Enquanto estiver fechada, guarde millis() a cada volta. Quando abrir, esse número para de mudar.',
      'Aberta: analogRead(A0) menor que 600. Se millis() - fechada passar de 2000, tone. Senão, noTone.',
    ],
    language: { best: 'python', why: 'Só uma variável de tempo, e o alarme deixa de ser chato.' },
    study: 'programar',
    solution: {
      cpp: `long fechada = 0;

void setup() {
  pinMode(8, OUTPUT);
}

void loop() {
  long agora = millis();
  if (analogRead(A0) > 600) fechada = agora;  // escuro: fechada agora
  if (agora - fechada > 2000) tone(8, 1500);
  else noTone(8);
  delay(20);
}`,
      python: `fechada = 0

def setup():
    pinMode(8, OUTPUT)

def loop():
    global fechada
    agora = millis()
    if analogRead(A0) > 600:  # escuro: fechada agora
        fechada = agora
    if agora - fechada > 2000:
        tone(8, 1500)
    else:
        noTone(8)
    delay(20)`,
    },
  },
  {
    id: 'casa-correio-cheio',
    title: 'Três cartas na caixa',
    level: 'medio',
    summary: 'Conta as cartas e avisa quando vale a pena buscar.',
    brief: 'Aqui chove muito e o portão é longe. Não quero sair por uma conta de luz só. Com três cartas, aí sim eu vou.',
    goal: 'O LED amarelo acende na terceira carta. O botão da sala apaga a luz e zera a contagem.',
    sensors: [
      { ask: 'Como contar cada carta que entra?', part: 'feixe', options: ['som', 'feixe', 'presenca'], spots: ['correio'], why: 'Cada carta que cai corta o feixe uma vez. O sensor de presença contaria também quem passa na calçada.' },
      { ask: 'Como avisar que você já buscou?', part: 'botao', options: ['botao', 'luz', 'ima'], spots: ['parede', 'quarto'], why: 'Um botão dentro de casa deixa a decisão com você.' },
    ],
    outputs: [{ part: 'amarelo', device: 'luzAviso', label: 'Aviso na sala' }],
    phases: [
      { say: 'Caixa vazia.', secs: 1.1, read: [false, false], want: { amarelo: 'off' }, house: { sky: 'dia' } },
      { say: 'Primeira carta.', secs: 0.6, settle: 0.1, read: [true, false], want: { amarelo: 'off' }, house: { sky: 'dia', person: 'correio', mail: 1 } },
      { say: 'Só uma, dá para esperar.', secs: 1, settle: 0.1, read: [false, false], want: { amarelo: 'off' }, house: { sky: 'dia', mail: 1 } },
      { say: 'Segunda carta.', secs: 0.6, settle: 0.1, read: [true, false], want: { amarelo: 'off' }, house: { sky: 'dia', person: 'correio', mail: 2 } },
      { say: 'O carteiro sai.', secs: 1, settle: 0.1, read: [false, false], want: { amarelo: 'off' }, house: { sky: 'dia', mail: 2 } },
      { say: 'Terceira carta!', secs: 0.8, settle: 0.3, read: [true, false], want: { amarelo: 'on' }, house: { sky: 'dia', person: 'correio', mail: 3 } },
      { say: 'A luz espera por você.', secs: 1.3, settle: 0.1, read: [false, false], want: { amarelo: 'on' }, house: { sky: 'dia', mail: 3 } },
      { say: 'Você buscou e apertou o botão.', secs: 0.9, settle: 0.3, read: [false, true], want: { amarelo: 'off' }, house: { sky: 'dia', person: 'sala' } },
      { say: 'Conta de novo do zero.', secs: 1.1, settle: 0.1, read: [false, false], want: { amarelo: 'off' }, house: { sky: 'dia' } },
    ],
    hints: [
      'Uma variável guarda quantas cartas entraram. Some 1 só no começo de cada corte do feixe.',
      'Começo do corte: digitalRead(2) está HIGH e na volta anterior estava LOW.',
      'Com cartas >= 3, acenda o pino 12. O botão no pino 3 lê LOW apertado: nessa hora, cartas = 0.',
    ],
    language: { best: 'cpp', why: 'Um contador com ++ é uma das coisas mais usadas em C++.' },
    study: 'digital',
    solution: {
      cpp: `int cartas = 0;
int antes = LOW;

void setup() {
  pinMode(2, INPUT);
  pinMode(3, INPUT);
  pinMode(12, OUTPUT);
}

void loop() {
  int feixe = digitalRead(2);
  if (feixe == HIGH && antes == LOW) cartas++;
  antes = feixe;
  if (digitalRead(3) == LOW) cartas = 0;
  digitalWrite(12, cartas >= 3 ? HIGH : LOW);
  delay(20);
}`,
      python: `cartas = 0
antes = LOW

def setup():
    pinMode(2, INPUT)
    pinMode(3, INPUT)
    pinMode(12, OUTPUT)

def loop():
    global cartas, antes
    feixe = digitalRead(2)
    if feixe == HIGH and antes == LOW:
        cartas += 1
    antes = feixe
    if digitalRead(3) == LOW:
        cartas = 0
    digitalWrite(12, HIGH if cartas >= 3 else LOW)
    delay(20)`,
    },
  },
  {
    id: 'casa-termostato',
    title: 'Você escolhe a temperatura',
    level: 'medio',
    summary: 'O ventilador liga acima do ponto que você marcou.',
    brief: 'Eu sinto frio, meu marido sente calor. Com temperatura fixa no programa, toda noite alguém reclama. Queremos um controle na parede.',
    goal: 'O controle marca de 18 °C (em 0%) a 32 °C (em 100%). O ventilador liga quando o quarto está mais quente que o ponto marcado.',
    sensors: [
      { ask: 'Como a pessoa vai marcar a temperatura?', part: 'dial', options: ['toque', 'botao', 'dial'], spots: ['parede'], why: 'O controle deslizante guarda a posição escolhida e aceita qualquer valor do meio.' },
      { ask: 'Como medir o calor do quarto?', part: 'temp', options: ['temp', 'ar', 'luz'], spots: ['quarto'], why: 'O termômetro fica onde a pessoa dorme, e não perto do fogão.' },
    ],
    outputs: [{ part: 'vento', device: 'ventilador', label: 'Ventilador do quarto' }],
    phases: [
      { say: 'Marcado 25 °C, quarto a 22 °C.', secs: 1.3, read: [50, 22], want: { vento: 'off' }, house: { sky: 'noite', person: 'quarto' } },
      { say: 'O quarto chega a 28 °C.', secs: 1.7, read: [50, 28], want: { vento: 'on' }, house: { sky: 'noite', person: 'quarto', heat: true } },
      { say: 'Ela sobe o controle: 30 °C.', secs: 1.7, read: [88, 28], want: { vento: 'off' }, house: { sky: 'noite', person: 'quarto', heat: true } },
      { say: 'Ele desce o controle: 20 °C.', secs: 1.7, read: [15, 28], want: { vento: 'on' }, house: { sky: 'noite', person: 'quarto', heat: true } },
    ],
    hints: [
      'O limite deixa de ser um número fixo: ele vem do controle.',
      'map(analogRead(A0), 0, 1023, 18, 32) transforma a posição em graus.',
      'graus = analogRead(A1) * 500.0 / 1023. Se graus > marcado, analogWrite(5, 200). Senão, 0.',
    ],
    language: { best: 'cpp', why: 'Dois números de lugares diferentes, comparados na mesma unidade.' },
    study: 'analogico',
    solution: {
      cpp: `void setup() {
  pinMode(5, OUTPUT);
}

void loop() {
  int marcado = map(analogRead(A0), 0, 1023, 18, 32);
  float graus = analogRead(A1) * 500.0 / 1023;
  if (graus > marcado) analogWrite(5, 200);
  else analogWrite(5, 0);
  delay(100);
}`,
      python: `def setup():
    pinMode(5, OUTPUT)

def loop():
    marcado = map(analogRead(A0), 0, 1023, 18, 32)
    graus = analogRead(A1) * 500 / 1023
    if graus > marcado:
        analogWrite(5, 200)
    else:
        analogWrite(5, 0)
    delay(100)`,
    },
  },
];
