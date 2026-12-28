import { HOUSE_CHALLENGES_2 } from './houseMore.js';
import { HOUSE_CHALLENGES_3 } from './houseMore3.js';
import { HOUSE_CHALLENGES_4 } from './houseMore4.js';
import { HOUSE_CHALLENGES_5 } from './houseMore5.js';
import { HOUSE_CHALLENGES_6 } from './houseMore6.js';
import { HOUSE_CHALLENGES_7 } from './houseMore7.js';
import { HOUSE_CHALLENGES_8 } from './houseMore8.js';
import type { Challenge } from './types.js';

/** Os projetos da Casa. Cada solução é testada em C++ e em Python em tests/projetos-casa.test.ts. */
const FIRST: Challenge[] = [
  {
    id: 'casa-chuva-varal',
    title: 'Chuva no varal',
    level: 'inicial',
    summary: 'Um alarme avisa quando começa a chover na roupa.',
    brief: 'Estendi a roupa e entrei para fazer o almoço. Quando vi, já tinha chovido em tudo. Quero um aviso assim que cair a primeira água.',
    goal: 'O alarme apita enquanto chove e fica quieto quando a placa seca.',
    sensors: [
      { ask: 'Como a casa vai saber que está chovendo?', part: 'chuva', options: ['solo', 'chuva', 'agua'], spots: ['telhado', 'varal'], why: 'O sensor de chuva precisa ficar a céu aberto, porque só percebe a gota que cai nele.' },
    ],
    outputs: [{ part: 'buzzer', device: 'sirene', label: 'Alarme da sala' }],
    phases: [
      { say: 'Dia de sol, roupa no varal.', secs: 1.4, read: [0], want: { buzzer: 'off' }, house: { sky: 'dia' } },
      { say: 'Começa a chover.', secs: 2.2, read: [70], want: { buzzer: 'on' }, house: { sky: 'chuva' } },
      { say: 'O sol volta e a placa seca.', secs: 1.8, read: [0], want: { buzzer: 'off' }, house: { sky: 'dia' } },
    ],
    hints: [
      'Primeiro veja os números. Com a placa seca a leitura fica perto de 1000. Mude a água da placa no painel da peça e veja o que acontece.',
      'Água faz a leitura cair. Escolha um limite no meio, como 700, e pergunte com if se a leitura está abaixo dele.',
      'Abaixo de 700, tone(8, 2000). Senão, noTone(8). Repita sempre no loop.',
    ],
    language: { best: 'blocks', why: 'É uma pergunta só: se choveu, apita. Em blocos dá para ver isso de uma vez.' },
    study: 'analogico',
    solution: {
      cpp: `void setup() {
  pinMode(8, OUTPUT);
}

void loop() {
  if (analogRead(A0) < 700) {
    tone(8, 2000);
  } else {
    noTone(8);
  }
  delay(50);
}`,
      python: `def setup():
    pinMode(8, OUTPUT)

def loop():
    if analogRead(A0) < 700:
        tone(8, 2000)
    else:
        noTone(8)
    delay(50)`,
    },
  },
  {
    id: 'casa-luz-noite',
    title: 'Luz que acende sozinha',
    level: 'inicial',
    summary: 'A varanda acende quando escurece e apaga de manhã.',
    brief: 'Chego tarde e a frente da casa está sempre escura. Se eu deixo a luz ligada, ela fica acesa o dia inteiro e a conta sobe.',
    goal: 'A luz da varanda acende de noite e apaga de dia.',
    sensors: [
      { ask: 'Como a casa vai saber que escureceu?', part: 'luz', options: ['luz', 'temp', 'presenca'], spots: ['janela', 'telhado', 'varal'], why: 'Ali o sensor vê a luz da rua. No meio da casa, uma lâmpada acesa pareceria dia.' },
    ],
    outputs: [{ part: 'branco', device: 'varanda', label: 'Luz da varanda' }],
    phases: [
      { say: 'Meio-dia, sol forte.', secs: 1.4, read: [85], want: { branco: 'off' }, house: { sky: 'dia' } },
      { say: 'Anoitece.', secs: 2, read: [4], want: { branco: 'on' }, house: { sky: 'noite' } },
      { say: 'Amanhece.', secs: 1.6, read: [80], want: { branco: 'off' }, house: { sky: 'dia' } },
    ],
    hints: [
      'Neste sensor, quanto mais escuro, maior a leitura. Mude a luz no painel da peça e confira na Serial.',
      'De dia a leitura fica abaixo de 300. De noite passa de 700. Um limite de 600 separa os dois.',
      'Se analogRead(A0) for maior que 600, digitalWrite(6, HIGH). Senão, LOW.',
    ],
    language: { best: 'blocks', why: 'Um sensor, uma decisão e uma luz: o começo ideal para blocos.' },
    study: 'analogico',
    solution: {
      cpp: `void setup() {
  pinMode(6, OUTPUT);
}

void loop() {
  if (analogRead(A0) > 600) {
    digitalWrite(6, HIGH);
  } else {
    digitalWrite(6, LOW);
  }
  delay(50);
}`,
      python: `def setup():
    pinMode(6, OUTPUT)

def loop():
    if analogRead(A0) > 600:
        digitalWrite(6, HIGH)
    else:
        digitalWrite(6, LOW)
    delay(50)`,
    },
  },
  {
    id: 'casa-campainha',
    title: 'Campainha de toque',
    level: 'inicial',
    summary: 'A visita encosta o dedo e a sala ouve.',
    brief: 'Minha campainha quebrou e as visitas ficam batendo palma na rua. Queria uma sem botão que afunda, que a chuva e a poeira não estraguem.',
    goal: 'O alarme da sala toca enquanto a visita está com o dedo no sensor.',
    sensors: [
      { ask: 'Como a visita vai chamar?', part: 'toque', options: ['som', 'toque', 'vibra'], spots: ['porta'], why: 'Na porta o dedo da visita alcança. O sensor de toque não tem parte móvel para quebrar.' },
    ],
    outputs: [{ part: 'buzzer', device: 'sirene', label: 'Campainha da sala' }],
    phases: [
      { say: 'Ninguém na porta.', secs: 1.2, read: [false], want: { buzzer: 'off' }, house: { sky: 'dia' } },
      { say: 'A visita chega, mas ainda não tocou.', secs: 1.2, read: [false], want: { buzzer: 'off' }, house: { sky: 'dia', person: 'porta' } },
      { say: 'A visita encosta o dedo.', secs: 1.6, read: [true], want: { buzzer: 'on' }, house: { sky: 'dia', person: 'porta' } },
      { say: 'A visita solta.', secs: 1.4, read: [false], want: { buzzer: 'off' }, house: { sky: 'dia', person: 'porta' } },
    ],
    hints: [
      'Este sensor só responde sim ou não. Use digitalRead, e não analogRead.',
      'Com o dedo encostado, o pino lê HIGH.',
      'Se digitalRead(2) for HIGH, tone(8, 1200). Senão, noTone(8).',
    ],
    language: { best: 'blocks', why: 'Só há duas situações, tocando ou não. Os blocos mostram as duas lado a lado.' },
    study: 'digital',
    solution: {
      cpp: `void setup() {
  pinMode(2, INPUT);
  pinMode(8, OUTPUT);
}

void loop() {
  if (digitalRead(2) == HIGH) {
    tone(8, 1200);
  } else {
    noTone(8);
  }
}`,
      python: `def setup():
    pinMode(2, INPUT)
    pinMode(8, OUTPUT)

def loop():
    if digitalRead(2) == HIGH:
        tone(8, 1200)
    else:
        noTone(8)`,
    },
  },
  {
    id: 'casa-porta-aberta',
    title: 'Porta esquecida aberta',
    level: 'inicial',
    summary: 'Uma luz vermelha mostra que a porta não foi fechada.',
    brief: 'As crianças saem correndo e deixam a porta aberta. O cachorro já fugiu duas vezes. Queria olhar da sala e saber se ela está fechada.',
    goal: 'O LED vermelho acende com a porta aberta e apaga com ela fechada.',
    sensors: [
      { ask: 'Como a casa vai saber se a porta está fechada?', part: 'ima', options: ['ima', 'presenca', 'som'], spots: ['porta'], why: 'Com o sensor no batente e um ímã na porta, os dois só se encontram quando ela fecha.' },
    ],
    outputs: [{ part: 'vermelho', device: 'luzPorta', label: 'Luz de aviso' }],
    phases: [
      { say: 'Porta fechada.', secs: 1.2, read: [true], want: { vermelho: 'off' }, house: { sky: 'dia' } },
      { say: 'Alguém sai e deixa a porta aberta.', secs: 1.8, read: [false], want: { vermelho: 'on' }, house: { sky: 'dia', doorOpen: true, person: 'porta' } },
      { say: 'A porta é fechada.', secs: 1.4, read: [true], want: { vermelho: 'off' }, house: { sky: 'dia' } },
    ],
    hints: [
      'O sensor vê o ímã, e o ímã encostado quer dizer porta fechada. Você quer avisar o contrário.',
      'Troque o ajuste “Ímã por perto” no painel da peça e veja na Serial o que digitalRead mostra em cada caso.',
      'Com o ímã longe, digitalRead(2) dá HIGH. É nessa hora que o LED do pino 11 acende.',
    ],
    language: { best: 'blocks', why: 'O desafio é pensar ao contrário, e o bloco “senão” deixa isso claro.' },
    study: 'digital',
    solution: {
      cpp: `void setup() {
  pinMode(2, INPUT);
  pinMode(11, OUTPUT);
}

void loop() {
  if (digitalRead(2) == HIGH) {
    digitalWrite(11, HIGH);  // sem ímã: porta aberta
  } else {
    digitalWrite(11, LOW);
  }
}`,
      python: `def setup():
    pinMode(2, INPUT)
    pinMode(11, OUTPUT)

def loop():
    if digitalRead(2) == HIGH:  # sem ímã: porta aberta
        digitalWrite(11, HIGH)
    else:
        digitalWrite(11, LOW)`,
    },
  },
  {
    id: 'casa-quadro-quente',
    title: 'Fio quente no quadro de luz',
    level: 'medio',
    summary: 'Corta a energia antes de o mau contato virar incêndio.',
    brief: 'Senti cheiro de queimado perto do quadro de luz. O eletricista disse que um fio frouxo esquenta muito antes do curto. Dá para descobrir isso a tempo?',
    goal: 'Acima de 60 °C o alarme toca e o relé corta a energia. Abaixo disso, tudo normal.',
    sensors: [
      { ask: 'Como a casa vai perceber o problema antes do curto?', part: 'temp', options: ['fogo', 'temp', 'luz'], spots: ['quadro'], why: 'O mau contato esquenta o fio antes de haver fogo. O termômetro precisa ficar perto do fio.' },
    ],
    outputs: [
      { part: 'buzzer', device: 'sirene', label: 'Alarme' },
      { part: 'rele', device: 'disjuntor', label: 'Corte de energia' },
    ],
    phases: [
      { say: 'Quadro a 32 °C, tudo normal.', secs: 1.4, read: [32], want: { buzzer: 'off', rele: 'off' }, house: { sky: 'dia' } },
      { say: 'Chuveiro ligado: 50 °C, ainda normal.', secs: 1.6, read: [50], want: { buzzer: 'off', rele: 'off' }, house: { sky: 'dia' } },
      { say: 'Um fio frouxo chega a 82 °C.', secs: 2.2, read: [82], want: { buzzer: 'on', rele: 'on' }, house: { sky: 'dia', hotWire: true } },
      { say: 'Sem corrente, o fio esfria para 35 °C.', secs: 1.8, read: [35], want: { buzzer: 'off', rele: 'off' }, house: { sky: 'dia' } },
    ],
    hints: [
      'Transforme a leitura em graus. No LM35 cada grau vale 0,01 V, e a leitura vai de 0 a 1023 para 0 a 5 V.',
      'Graus = leitura × 500 / 1023. Então 60 °C dão uma leitura perto de 123.',
      'Este relé liga com o pino em LOW. Comece com digitalWrite(7, HIGH) no setup, para a casa não ficar sem luz.',
    ],
    language: { best: 'python', why: 'Tem uma conta com vírgula. Em Python ela sai direto, sem escolher o tipo do número.' },
    study: 'analogico',
    solution: {
      cpp: `void setup() {
  pinMode(8, OUTPUT);
  pinMode(7, OUTPUT);
  digitalWrite(7, HIGH);  // relé desligado
}

void loop() {
  float graus = analogRead(A0) * 500.0 / 1023;
  if (graus > 60) {
    tone(8, 2500);
    digitalWrite(7, LOW);
  } else {
    noTone(8);
    digitalWrite(7, HIGH);
  }
  delay(100);
}`,
      python: `def setup():
    pinMode(8, OUTPUT)
    pinMode(7, OUTPUT)
    digitalWrite(7, HIGH)  # relé desligado

def loop():
    graus = analogRead(A0) * 500 / 1023
    if graus > 60:
        tone(8, 2500)
        digitalWrite(7, LOW)
    else:
        noTone(8)
        digitalWrite(7, HIGH)
    delay(100)`,
    },
  },
  {
    id: 'casa-rega-horta',
    title: 'Horta que se rega',
    level: 'medio',
    summary: 'Liga a água só quando a terra seca.',
    brief: 'Viajei uma semana e perdi a alface toda. Da outra vez deixei a torneira pingando e as raízes apodreceram. A horta precisa de água na medida.',
    goal: 'O irrigador liga com a terra seca e desliga quando ela fica úmida.',
    sensors: [
      { ask: 'Como a casa vai saber que a planta está com sede?', part: 'solo', options: ['chuva', 'temp', 'solo'], spots: ['horta'], why: 'Quem mostra a sede da planta é a terra em volta da raiz, e não o ar ou o céu.' },
    ],
    outputs: [{ part: 'rele', device: 'irrigador', label: 'Irrigador' }],
    phases: [
      { say: 'Terra úmida: 70%.', secs: 1.4, read: [70], want: { rele: 'off' }, house: { sky: 'dia' } },
      { say: 'Três dias de sol: 15%.', secs: 2.4, read: [15], want: { rele: 'on' }, house: { sky: 'dia', dryGarden: true } },
      { say: 'A água chega à raiz: 75%.', secs: 1.8, read: [75], want: { rele: 'off' }, house: { sky: 'dia' } },
    ],
    hints: [
      'Este sensor lê ao contrário do que parece: terra seca dá número alto.',
      'Úmida, a leitura fica perto de 350. Seca, perto de 530. Use um limite de 450.',
      'Acima de 450, digitalWrite(7, LOW) liga o relé. Senão, HIGH. No setup, comece com HIGH.',
    ],
    language: { best: 'cpp', why: 'A placa vai ficar meses ligada sozinha. C++ é a linguagem que você grava no Arduino de verdade.' },
    study: 'saidas',
    solution: {
      cpp: `const int SECA = 450;

void setup() {
  pinMode(7, OUTPUT);
  digitalWrite(7, HIGH);
}

void loop() {
  int terra = analogRead(A0);
  digitalWrite(7, terra > SECA ? LOW : HIGH);
  delay(100);
}`,
      python: `SECA = 450

def setup():
    pinMode(7, OUTPUT)
    digitalWrite(7, HIGH)

def loop():
    terra = analogRead(A0)
    digitalWrite(7, LOW if terra > SECA else HIGH)
    delay(100)`,
    },
  },
  {
    id: 'casa-ventilador',
    title: 'Ventilador sem liga e desliga',
    level: 'medio',
    summary: 'Refresca o quarto sem ficar piscando no limite.',
    brief: 'Meu ventilador automático enlouquece quando o quarto fica perto dos 28 graus: liga, desliga, liga, desliga. Ninguém dorme com isso.',
    goal: 'Liga acima de 28 °C e só desliga abaixo de 25 °C. No meio, continua como estava.',
    sensors: [
      { ask: 'Como o quarto vai saber que esquentou?', part: 'temp', options: ['luz', 'presenca', 'temp'], spots: ['quarto'], why: 'O que importa é o calor onde a pessoa dorme, e não o do telhado ou o da cozinha.' },
    ],
    outputs: [{ part: 'vento', device: 'ventilador', label: 'Ventilador do quarto' }],
    phases: [
      { say: 'Quarto a 23 °C.', secs: 1.2, read: [23], want: { vento: 'off' }, house: { sky: 'noite', person: 'quarto' } },
      { say: 'Esquenta para 31 °C.', secs: 1.8, read: [31], want: { vento: 'on' }, house: { sky: 'noite', person: 'quarto', heat: true } },
      { say: 'Começa a refrescar: 26,5 °C.', secs: 1.8, read: [26.5], want: { vento: 'on' }, house: { sky: 'noite', person: 'quarto', heat: true } },
      { say: 'Ficou bom: 23 °C.', secs: 1.6, read: [23], want: { vento: 'off' }, house: { sky: 'noite', person: 'quarto' } },
      { say: 'Sobe um pouco: 26,5 °C.', secs: 1.6, read: [26.5], want: { vento: 'off' }, house: { sky: 'noite', person: 'quarto' } },
    ],
    hints: [
      'Com um limite só não tem jeito. A 26,5 °C o ventilador às vezes fica ligado e às vezes desligado, conforme o que aconteceu antes.',
      'Use dois limites: um para ligar e outro para desligar. Entre eles, não mande nada: o pino guarda o último valor.',
      'if (graus > 28) liga. if (graus < 25) desliga. Sem else.',
    ],
    language: { best: 'cpp', why: 'Dois limites com nome, em const, deixam o código fácil de regular depois.' },
    study: 'analogico',
    solution: {
      cpp: `const float LIGA = 28;
const float DESLIGA = 25;

void setup() {
  pinMode(5, OUTPUT);
}

void loop() {
  float graus = analogRead(A0) * 500.0 / 1023;
  if (graus > LIGA) analogWrite(5, 220);
  if (graus < DESLIGA) analogWrite(5, 0);
  delay(100);
}`,
      python: `LIGA = 28
DESLIGA = 25

def setup():
    pinMode(5, OUTPUT)

def loop():
    graus = analogRead(A0) * 500 / 1023
    if graus > LIGA:
        analogWrite(5, 220)
    if graus < DESLIGA:
        analogWrite(5, 0)
    delay(100)`,
    },
  },
  {
    id: 'casa-luz-presenca',
    title: 'Luz que espera você passar',
    level: 'medio',
    summary: 'Acende com movimento e apaga 3 segundos depois.',
    brief: 'Levanto de madrugada e vou tateando até achar o interruptor. A luz automática que comprei apaga no instante em que eu paro de andar.',
    goal: 'A lâmpada acende com movimento e continua acesa por 3 segundos depois que ele para.',
    sensors: [
      { ask: 'Como a sala vai perceber que tem gente?', part: 'presenca', options: ['presenca', 'som', 'luz'], spots: ['parede'], why: 'Na parede da sala o sensor vê o cômodo inteiro. Ele sente o calor se mexendo, até no escuro.' },
    ],
    outputs: [{ part: 'rele', device: 'lampada', label: 'Lâmpada da sala' }],
    phases: [
      { say: 'Madrugada, sala vazia.', secs: 1.2, read: [false], want: { rele: 'off' }, house: { sky: 'noite' } },
      { say: 'Alguém entra na sala.', secs: 1.4, read: [true], want: { rele: 'on' }, house: { sky: 'noite', person: 'sala' } },
      { say: 'A pessoa para e procura os óculos.', secs: 2, read: [false], want: { rele: 'on' }, house: { sky: 'noite', person: 'sala' } },
      { say: 'Ela já voltou para a cama.', secs: 2.8, settle: 1.8, read: [false], want: { rele: 'off' }, house: { sky: 'noite' } },
    ],
    hints: [
      'delay(3000) trava a placa. Melhor guardar a hora do último movimento e comparar com a hora de agora.',
      'millis() conta os milissegundos desde que a placa ligou. Quando houver movimento, guarde: ultimo = millis().',
      'A lâmpada fica acesa enquanto millis() - ultimo < 3000. Cuidado com o começo: sem movimento nenhum ela não pode acender.',
    ],
    language: { best: 'cpp', why: 'Contar tempo com millis() é a base dos programas de Arduino que fazem várias coisas juntas.' },
    study: 'programar',
    solution: {
      cpp: `long ultimo = -3000;

void setup() {
  pinMode(2, INPUT);
  pinMode(7, OUTPUT);
  digitalWrite(7, HIGH);
}

void loop() {
  long agora = millis();
  if (digitalRead(2) == HIGH) ultimo = agora;
  if (agora - ultimo < 3000) {
    digitalWrite(7, LOW);
  } else {
    digitalWrite(7, HIGH);
  }
}`,
      python: `ultimo = -3000

def setup():
    pinMode(2, INPUT)
    pinMode(7, OUTPUT)
    digitalWrite(7, HIGH)

def loop():
    global ultimo
    agora = millis()
    if digitalRead(2) == HIGH:
        ultimo = agora
    if agora - ultimo < 3000:
        digitalWrite(7, LOW)
    else:
        digitalWrite(7, HIGH)`,
    },
  },
  {
    id: 'casa-toldo-varal',
    title: 'Varal que se cobre',
    level: 'dificil',
    summary: 'Um toldo fecha na chuva e espera secar para abrir.',
    brief: 'O alarme ajuda, mas ninguém está em casa à tarde. Quero que o varal se cubra sozinho. E chuva de verão vai e volta: não quero o toldo abrindo e fechando toda hora.',
    goal: 'O toldo fecha (90°) na chuva. Só abre (0°) depois de 3 segundos seguidos sem água.',
    sensors: [
      { ask: 'Como o varal vai saber da chuva?', part: 'chuva', options: ['luz', 'agua', 'chuva'], spots: ['telhado', 'varal'], why: 'A céu aberto o sensor molha junto com a roupa.' },
    ],
    outputs: [{ part: 'servo', device: 'toldo', label: 'Toldo do varal' }],
    phases: [
      { say: 'Sol: toldo aberto.', secs: 1.4, read: [0], want: { servo: [0, 12] }, house: { sky: 'dia' } },
      { say: 'Chove forte.', secs: 1.8, read: [80], want: { servo: [78, 102] }, house: { sky: 'chuva' } },
      { say: 'A chuva dá uma trégua.', secs: 1.8, read: [0], want: { servo: [78, 102] }, house: { sky: 'dia' } },
      { say: 'Volta a chover.', secs: 1.4, read: [65], want: { servo: [78, 102] }, house: { sky: 'chuva' } },
      { say: 'Parou, mas ainda faz pouco tempo.', secs: 2, read: [0], want: { servo: [78, 102] }, house: { sky: 'dia' } },
      { say: 'Mais de 3 segundos sem água.', secs: 2.8, settle: 1.8, read: [0], want: { servo: [0, 12] }, house: { sky: 'dia' } },
    ],
    hints: [
      'São duas regras diferentes: fechar é na hora, abrir é com paciência.',
      'Guarde em uma variável a última vez que choveu, com millis(). A cada leitura molhada, atualize.',
      'Se millis() - ultimaChuva < 3000, write(90). Senão, write(0). Comece ultimaChuva em -3000.',
    ],
    language: { best: 'python', why: 'A regra se lê quase como uma frase. Python deixa você pensar na lógica, e não na escrita.' },
    study: 'motores',
    solution: {
      cpp: `#include <Servo.h>
Servo toldo;
long ultimaChuva = -3000;

void setup() {
  toldo.attach(9);
  toldo.write(0);
}

void loop() {
  if (analogRead(A0) < 700) ultimaChuva = millis();
  if ((long)millis() - ultimaChuva < 3000) {
    toldo.write(90);
  } else {
    toldo.write(0);
  }
  delay(20);
}`,
      python: `toldo = Servo(9)
ultima_chuva = -3000

def setup():
    toldo.write(0)

def loop():
    global ultima_chuva
    if analogRead(A0) < 700:
        ultima_chuva = millis()
    if millis() - ultima_chuva < 3000:
        toldo.write(90)
    else:
        toldo.write(0)
    delay(20)`,
    },
  },
  {
    id: 'casa-persiana',
    title: 'Persiana que segue o sol',
    level: 'dificil',
    summary: 'Fecha aos poucos conforme a luz aumenta.',
    brief: 'De manhã eu quero claridade. Ao meio-dia o sol bate na tela da TV e esquenta tudo. Queria uma persiana que fosse acompanhando, sem ser só aberta ou fechada.',
    goal: 'No escuro a persiana fica em 0° (aberta), com sol forte em 180° (fechada) e no meio do caminho com luz média.',
    sensors: [
      { ask: 'Como a persiana vai medir o sol?', part: 'luz', options: ['temp', 'luz', 'fogo'], spots: ['janela'], why: 'Na janela o sensor mede a mesma luz que entra na sala.' },
    ],
    outputs: [{ part: 'servo', device: 'persiana', label: 'Persiana da sala' }],
    phases: [
      { say: 'Ainda escuro.', secs: 1.4, read: [3], want: { servo: [0, 35] }, house: { sky: 'noite' } },
      { say: 'Manhã de luz suave.', secs: 1.8, read: [25], want: { servo: [60, 120] }, house: { sky: 'chuva' } },
      { say: 'Sol forte na janela.', secs: 1.8, read: [92], want: { servo: [145, 180] }, house: { sky: 'dia' } },
      { say: 'Fim de tarde.', secs: 1.8, read: [25], want: { servo: [60, 120] }, house: { sky: 'chuva' } },
    ],
    hints: [
      'Um if só daria aberto ou fechado. Aqui cada valor de luz tem o seu ângulo.',
      'map(valor, deMin, deMax, paraMin, paraMax) muda a escala. Veja na Serial a leitura mais clara e a mais escura.',
      'No escuro a leitura fica perto de 900 e no sol perto de 100. Use map(leitura, 900, 100, 0, 180) e prenda com constrain entre 0 e 180.',
    ],
    language: { best: 'cpp', why: 'map e constrain são do próprio Arduino e resolvem isto em uma linha.' },
    study: 'motores',
    solution: {
      cpp: `#include <Servo.h>
Servo persiana;

void setup() {
  persiana.attach(9);
}

void loop() {
  int luz = analogRead(A0);
  persiana.write(constrain(map(luz, 900, 100, 0, 180), 0, 180));
  delay(40);
}`,
      python: `persiana = Servo(9)

def loop():
    luz = analogRead(A0)
    persiana.write(constrain(map(luz, 900, 100, 0, 180), 0, 180))
    delay(40)`,
    },
  },
  {
    id: 'casa-alarme',
    title: 'Alarme contra invasão',
    level: 'dificil',
    summary: 'Arma com um botão e só para quando você manda.',
    brief: 'Quero viajar tranquila. O alarme deve ficar desligado quando estou em casa e, se alguém abrir a porta com ele armado, tocar até eu apertar o botão. Fechar a porta não pode calar o alarme.',
    goal: 'Cada aperto arma ou desarma. Armado, o LED verde acende. Se a porta abrir, o alarme dispara e só para no botão.',
    sensors: [
      { ask: 'Como a casa vai saber que a porta abriu?', part: 'ima', options: ['ima', 'som', 'luz'], spots: ['porta'], why: 'O ímã na porta e o sensor no batente se separam no instante em que ela abre.' },
      { ask: 'Como você vai armar e desarmar?', part: 'botao', options: ['presenca', 'botao', 'vibra'], spots: ['parede', 'quarto'], why: 'O botão fica dentro de casa, longe da mão de quem entra pela porta.' },
    ],
    outputs: [
      { part: 'buzzer', device: 'sirene', label: 'Sirene' },
      { part: 'verde', device: 'luzAlarme', label: 'Luz de armado' },
    ],
    phases: [
      { say: 'Você está em casa, alarme desarmado.', secs: 1.2, read: [true, false], want: { buzzer: 'off', verde: 'off' }, house: { sky: 'dia', person: 'sala' } },
      { say: 'A porta abre, mas o alarme está desarmado.', secs: 1.2, read: [false, false], want: { buzzer: 'off', verde: 'off' }, house: { sky: 'dia', doorOpen: true } },
      { say: 'Você fecha a porta e aperta o botão.', secs: 0.9, settle: 0.5, read: [true, true], want: { buzzer: 'off', verde: 'on' }, house: { sky: 'noite', person: 'sala' } },
      { say: 'Botão solto, casa vazia.', secs: 1.4, read: [true, false], want: { buzzer: 'off', verde: 'on' }, house: { sky: 'noite' } },
      { say: 'Alguém abre a porta!', secs: 1.4, read: [false, false], want: { buzzer: 'on' }, house: { sky: 'noite', doorOpen: true, person: 'porta' } },
      { say: 'A porta é fechada para disfarçar.', secs: 1.4, read: [true, false], want: { buzzer: 'on' }, house: { sky: 'noite', person: 'porta' } },
      { say: 'Você aperta o botão.', secs: 0.9, settle: 0.5, read: [true, true], want: { buzzer: 'off', verde: 'off' }, house: { sky: 'noite', person: 'sala' } },
      { say: 'Botão solto: tudo em paz.', secs: 1.4, read: [true, false], want: { buzzer: 'off', verde: 'off' }, house: { sky: 'dia', person: 'sala' } },
    ],
    hints: [
      'O programa precisa lembrar de duas coisas: se está armado e se já disparou. Crie uma variável para cada uma.',
      'Para contar só um aperto, compare o botão de agora com o da volta anterior. Aja quando ele passar de solto para apertado.',
      'Este botão dá LOW apertado. No aperto: armado = !armado e disparou = false. Depois: se armado e a porta der HIGH, disparou = true.',
    ],
    language: { best: 'cpp', why: 'O programa guarda estados. Variáveis bool com nome deixam cada um deles à vista.' },
    study: 'programar',
    solution: {
      cpp: `bool armado = false;
bool disparou = false;
int antes = HIGH;

void setup() {
  pinMode(2, INPUT);
  pinMode(3, INPUT);
  pinMode(8, OUTPUT);
  pinMode(10, OUTPUT);
}

void loop() {
  int botao = digitalRead(3);
  if (botao == LOW && antes == HIGH) {
    armado = !armado;
    disparou = false;
  }
  antes = botao;

  if (armado && digitalRead(2) == HIGH) disparou = true;

  digitalWrite(10, armado ? HIGH : LOW);
  if (disparou) tone(8, 2800);
  else noTone(8);
  delay(20);
}`,
      python: `armado = False
disparou = False
antes = HIGH

def setup():
    pinMode(2, INPUT)
    pinMode(3, INPUT)
    pinMode(8, OUTPUT)
    pinMode(10, OUTPUT)

def loop():
    global armado, disparou, antes
    botao = digitalRead(3)
    if botao == LOW and antes == HIGH:
        armado = not armado
        disparou = False
    antes = botao

    if armado and digitalRead(2) == HIGH:
        disparou = True

    digitalWrite(10, HIGH if armado else LOW)
    if disparou:
        tone(8, 2800)
    else:
        noTone(8)
    delay(20)`,
    },
  },
  {
    id: 'casa-gas',
    title: 'Vazamento de gás na cozinha',
    level: 'dificil',
    summary: 'Ventila, avisa, fecha a válvula e só religa com ordem.',
    brief: 'O botijão fica dentro da cozinha. Um pouco de gás ao acender o fogão é normal. Um vazamento não é. E, se vazou de verdade, a válvula não pode reabrir sozinha.',
    goal: 'Gás médio: só o exaustor. Gás alto: exaustor, alarme e válvula fechada pelo relé. A válvula continua fechada até alguém apertar o botão.',
    sensors: [
      { ask: 'Como a cozinha vai sentir o vazamento?', part: 'gas', options: ['fogo', 'temp', 'gas'], spots: ['botijao'], why: 'O gás de botijão é mais pesado que o ar e se junta perto do chão. No teto o aviso chegaria tarde.' },
      { ask: 'Como alguém vai liberar o gás de novo?', part: 'botao', options: ['botao', 'som', 'presenca'], spots: ['parede', 'quarto'], why: 'O botão longe do botijão deixa a pessoa agir sem entrar no meio do gás.' },
    ],
    outputs: [
      { part: 'vento', device: 'exaustor', label: 'Exaustor' },
      { part: 'buzzer', device: 'sirene', label: 'Alarme' },
      { part: 'rele', device: 'valvula', label: 'Válvula fechada' },
    ],
    phases: [
      { say: 'Cozinha normal.', secs: 1.2, read: [5, false], want: { vento: 'off', buzzer: 'off', rele: 'off' }, house: { sky: 'dia' } },
      { say: 'Um pouco de gás ao acender o fogão.', secs: 1.6, read: [40, false], want: { vento: 'on', buzzer: 'off', rele: 'off' }, house: { sky: 'dia', gas: 0.3 } },
      { say: 'A mangueira solta: vazamento!', secs: 2, read: [85, false], want: { vento: 'on', buzzer: 'on', rele: 'on' }, house: { sky: 'dia', gas: 1 } },
      { say: 'O ar limpou, mas a mangueira continua solta.', secs: 1.8, read: [5, false], want: { vento: 'off', buzzer: 'off', rele: 'on' }, house: { sky: 'dia' } },
      { say: 'Mangueira trocada: alguém aperta o botão.', secs: 1, settle: 0.5, read: [5, true], want: { rele: 'off' }, house: { sky: 'dia', person: 'sala' } },
      { say: 'Tudo normal de novo.', secs: 1.4, read: [5, false], want: { vento: 'off', buzzer: 'off', rele: 'off' }, house: { sky: 'dia', person: 'sala' } },
    ],
    hints: [
      'São três coisas com regras próprias. Exaustor e alarme seguem o gás de agora. A válvula tem memória.',
      'As leituras ficam perto de 125 com ar limpo, 410 com pouco gás e 770 no vazamento. Limites de 300 e 600 separam os três.',
      'Use bool travada = false. Acima de 600, travada = true. Com o botão em LOW, travada = false. O relé fica em LOW enquanto travada.',
    ],
    language: { best: 'cpp', why: 'Segurança pede o caminho mais curto até a placa e regras escritas com todas as letras.' },
    study: 'programar',
    solution: {
      cpp: `bool travada = false;

void setup() {
  pinMode(3, INPUT);
  pinMode(5, OUTPUT);
  pinMode(8, OUTPUT);
  pinMode(7, OUTPUT);
  digitalWrite(7, HIGH);
}

void loop() {
  int gas = analogRead(A0);
  analogWrite(5, gas > 300 ? 255 : 0);

  if (gas > 600) {
    tone(8, 3000);
    travada = true;
  } else {
    noTone(8);
    if (digitalRead(3) == LOW) travada = false;
  }
  digitalWrite(7, travada ? LOW : HIGH);
  delay(30);
}`,
      python: `travada = False

def setup():
    pinMode(3, INPUT)
    pinMode(5, OUTPUT)
    pinMode(8, OUTPUT)
    pinMode(7, OUTPUT)
    digitalWrite(7, HIGH)

def loop():
    global travada
    gas = analogRead(A0)
    analogWrite(5, 255 if gas > 300 else 0)

    if gas > 600:
        tone(8, 3000)
        travada = True
    else:
        noTone(8)
        if digitalRead(3) == LOW:
            travada = False
    digitalWrite(7, LOW if travada else HIGH)
    delay(30)`,
    },
  },
];

const LEVEL_ORDER = ['inicial', 'medio', 'dificil'];
/** Todos, do mais fácil ao mais difícil. */
export const HOUSE_CHALLENGES: Challenge[] = [...FIRST, ...HOUSE_CHALLENGES_2, ...HOUSE_CHALLENGES_3, ...HOUSE_CHALLENGES_4, ...HOUSE_CHALLENGES_5, ...HOUSE_CHALLENGES_6, ...HOUSE_CHALLENGES_7, ...HOUSE_CHALLENGES_8].sort((a, b) => LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level));

export const findChallenge = (id: string | null | undefined): Challenge | undefined => HOUSE_CHALLENGES.find((c) => c.id === id);
