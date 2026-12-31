import { HOSPITAL_START } from './hospitalMore.js';
import { HOSPITAL_MIDDLE } from './hospitalMore2.js';
import { HOSPITAL_HARD } from './hospitalMore3.js';
import { simple } from './houseMore6.js';
import { byLevel } from './recipes.js';
import type { Challenge } from './types.js';

const LIST: Challenge[] = [
  {
    id: 'hospital-soro',
    title: 'Soro no fim',
    level: 'inicial',
    summary: 'Avisa a enfermagem antes de o frasco secar.',
    brief: 'Cuido de doze leitos. Quando um frasco de soro acaba e ninguém vê, o paciente fica sem o remédio até eu passar de novo.',
    goal: 'O alarme toca com menos de 20% de soro no frasco e para quando ele é trocado.',
    sensors: [
      { ask: 'Como saber quanto soro resta?', part: 'agua', options: ['agua', 'chuva', 'corrente'], spots: ['soro'], why: 'No frasco, ele mede a altura do líquido, gota a gota.' },
    ],
    outputs: [{ part: 'buzzer', device: 'sirene', label: 'Aviso no corredor' }],
    phases: [
      { say: 'Frasco cheio: 90%.', secs: 1.2, read: [90], want: { buzzer: 'off' }, house: { sky: 'dia', fx: { soro: 0.9 } } },
      { say: 'Uma hora depois: 45%.', secs: 1.4, read: [45], want: { buzzer: 'off' }, house: { sky: 'dia', fx: { soro: 0.45 } } },
      { say: 'Quase no fim: 8%.', secs: 1.8, read: [8], want: { buzzer: 'on' }, house: { sky: 'dia', fx: { soro: 0.08 } } },
      { say: 'A enfermeira troca o frasco.', secs: 1.5, read: [90], want: { buzzer: 'off' }, house: { sky: 'dia', fx: { soro: 0.9, enfermeira: 1 } } },
    ],
    hints: [
      'A leitura desce junto com o soro. Veja os números com o frasco cheio e quase vazio.',
      'Com 45% a leitura fica perto de 446. Com 8%, perto de 188. O limite de 20% dá cerca de 297.',
      'Se analogRead(A0) for menor que 297, tone(8, 2000). Senão, noTone(8).',
    ],
    language: { best: 'blocks', why: 'É uma pergunta só, e dá para testar baixando o nível na peça.' },
    study: 'analogico',
    solution: simple({ analog: '< 297' }, { tone: 2000 }),
  },
  {
    id: 'hospital-gel',
    title: 'Álcool em gel sem encostar',
    level: 'inicial',
    summary: 'A bomba solta o álcool quando a mão chega perto.',
    brief: 'Todo mundo aperta o mesmo frasco para limpar as mãos. O lugar mais tocado do hospital virou justamente ele.',
    goal: 'A bomba liga com uma mão a menos de 20 cm e desliga quando ela sai.',
    sensors: [
      { ask: 'Como notar a mão sem ninguém tocar em nada?', part: 'distancia', options: ['toque', 'botao', 'distancia'], spots: ['gel'], why: 'Ele mede de longe o que está na frente. O toque e o botão passariam os germes adiante.' },
    ],
    outputs: [{ part: 'rele', device: 'bombaGel', label: 'Bomba do álcool' }],
    phases: [
      { say: 'Ninguém por perto: 70 cm.', secs: 1.2, read: [70], want: { rele: 'off' }, house: { sky: 'dia', fx: { mao: 0 } } },
      { say: 'Uma visita passa: 45 cm.', secs: 1.4, read: [45], want: { rele: 'off' }, house: { sky: 'dia', fx: { mao: 0.2 } } },
      { say: 'Ela estende a mão: 12 cm.', secs: 1.7, read: [12], want: { rele: 'on' }, house: { sky: 'dia', fx: { mao: 1 } } },
      { say: 'Ela tira a mão.', secs: 1.4, read: [70], want: { rele: 'off' }, house: { sky: 'dia', fx: { mao: 0 } } },
    ],
    hints: [
      'Neste sensor, mais perto dá leitura maior.',
      'A 20 cm a leitura é cerca de 273. O relé liga ao contrário: LOW liga e HIGH desliga.',
      'Se analogRead(A0) for maior que 273, digitalWrite(7, LOW). Senão, digitalWrite(7, HIGH).',
    ],
    language: { best: 'blocks', why: 'O desafio está em entender o relé, que liga com LOW. O programa continua curto.' },
    study: 'saidas',
    solution: {
      cpp: `void setup() {
  pinMode(7, OUTPUT);
  digitalWrite(7, HIGH);
}

void loop() {
  if (analogRead(A0) > 273) {
    digitalWrite(7, LOW);
  } else {
    digitalWrite(7, HIGH);
  }
  delay(50);
}`,
      python: `def setup():
    pinMode(7, OUTPUT)
    digitalWrite(7, HIGH)

def loop():
    if analogRead(A0) > 273:
        digitalWrite(7, LOW)
    else:
        digitalWrite(7, HIGH)
    delay(50)`,
    },
  },
  {
    id: 'hospital-vacinas',
    title: 'Vacinas em perigo',
    level: 'medio',
    summary: 'Vigia as doses contra o calor e também contra o congelamento.',
    brief: 'Vacina estraga se passar de 8 °C, e também se congelar. No feriado a geladeira esfriou demais, e perdemos duzentas doses sem ninguém perceber.',
    goal: 'O LED amarelo e o alarme ligam se a temperatura ficar fora de 2 a 8 °C por mais de 1,5 segundo. Abrir a porta rapidinho não dispara nada.',
    sensors: [
      { ask: 'O que vigiar para salvar as doses?', part: 'temp', options: ['temp', 'luz', 'ima'], spots: ['vacinas'], why: 'O que estraga a vacina é a temperatura. Ele mede o ar bem ao lado das doses.' },
    ],
    outputs: [
      { part: 'amarelo', device: 'avisoVacina', label: 'Luz da geladeira' },
      { part: 'buzzer', device: 'sirene', label: 'Alarme do corredor' },
    ],
    phases: [
      { say: 'Tudo certo: 5 °C.', secs: 1.2, read: [5], want: { amarelo: 'off', buzzer: 'off' }, house: { sky: 'dia' } },
      { say: 'Alguém pega uma dose: 11 °C por um instante.', secs: 1.1, settle: 0.1, read: [11], want: { amarelo: 'off', buzzer: 'off' }, house: { sky: 'dia', fx: { vacinaAberta: 1 } } },
      { say: 'Porta fechada: 5 °C.', secs: 1, settle: 0.1, read: [5], want: { amarelo: 'off', buzzer: 'off' }, house: { sky: 'dia' } },
      { say: 'Falta energia e esquenta: 13 °C.', secs: 2.8, settle: 1.9, read: [13], want: { amarelo: 'on', buzzer: 'on' }, house: { sky: 'noite', fx: { vacinaQuente: 1 } } },
      { say: 'A energia volta: 5 °C.', secs: 1.3, read: [5], want: { amarelo: 'off', buzzer: 'off' }, house: { sky: 'dia' } },
      { say: 'O termostato falha: 0 °C.', secs: 2.8, settle: 1.9, read: [0], want: { amarelo: 'on', buzzer: 'on' }, house: { sky: 'dia' } },
    ],
    hints: [
      'O lugar seguro fica entre dois limites. Fora dele pode ser quente ou frio demais.',
      'Cada grau vale cerca de 2: 2 °C lê 4 e 8 °C lê 16. Guarde millis() sempre que estiver dentro da faixa.',
      'Se t >= 4 e t <= 16, bom = agora. O aviso liga quando agora - bom > 1500.',
    ],
    language: { best: 'python', why: '“Quando foi a última vez que estava bom?” é uma pergunta só, e resolve o calor e o frio.' },
    study: 'memoria',
    solution: {
      cpp: `long bom = 0;

void setup() {
  pinMode(12, OUTPUT);
  pinMode(8, OUTPUT);
}

void loop() {
  long agora = millis();
  int t = analogRead(A0);
  if (t >= 4 && t <= 16) bom = agora;
  if (agora - bom > 1500) {
    digitalWrite(12, HIGH);
    tone(8, 2500);
  } else {
    digitalWrite(12, LOW);
    noTone(8);
  }
  delay(30);
}`,
      python: `bom = 0

def setup():
    pinMode(12, OUTPUT)
    pinMode(8, OUTPUT)

def loop():
    global bom
    agora = millis()
    t = analogRead(A0)
    if t >= 4 and t <= 16:
        bom = agora
    if agora - bom > 1500:
        digitalWrite(12, HIGH)
        tone(8, 2500)
    else:
        digitalWrite(12, LOW)
        noTone(8)
    delay(30)`,
    },
  },
  {
    id: 'hospital-chamado',
    title: 'Chamado que não se perde',
    level: 'medio',
    summary: 'A luz fica acesa até alguém entrar no quarto.',
    brief: 'Apertei o botão e a luz só piscou. A enfermeira estava em outro quarto, não viu, e eu esperei meia hora achando que ela vinha.',
    goal: 'Um aperto no botão acende o LED vermelho. Ele só apaga quando a enfermeira toca o sensor na porta.',
    sensors: [
      { ask: 'Com o que o paciente chama?', part: 'botao', options: ['botao', 'temp', 'distancia'], spots: ['leito'], why: 'Preso na cama, ele fica ao alcance da mão mesmo de quem não consegue se levantar.' },
      { ask: 'Como a enfermeira avisa que chegou?', part: 'toque', options: ['som', 'toque', 'agua'], spots: ['batente'], why: 'No batente, ela só consegue tocar se tiver ido até o quarto.' },
    ],
    outputs: [{ part: 'vermelho', device: 'luzQuarto', label: 'Luz do quarto' }],
    phases: [
      { say: 'Tudo calmo.', secs: 1.1, read: [false, false], want: { vermelho: 'off' }, house: { sky: 'noite', fx: { chamando: 0 } } },
      { say: 'O paciente aperta o botão.', secs: 0.6, settle: 0.15, read: [true, false], want: { vermelho: 'on' }, house: { sky: 'noite', fx: { chamando: 1 } } },
      { say: 'Ele solta, e a luz continua.', secs: 1.6, settle: 0.1, read: [false, false], want: { vermelho: 'on' }, house: { sky: 'noite', fx: { chamando: 0 } } },
      { say: 'A enfermeira chega e toca na porta.', secs: 0.8, settle: 0.2, read: [false, true], want: { vermelho: 'off' }, house: { sky: 'noite', fx: { enfermeira: 1 } } },
      { say: 'Chamado atendido.', secs: 1.2, settle: 0.1, read: [false, false], want: { vermelho: 'off' }, house: { sky: 'noite', fx: { enfermeira: 1 } } },
      { say: 'Mais tarde, ele chama de novo.', secs: 0.7, settle: 0.15, read: [true, false], want: { vermelho: 'on' }, house: { sky: 'noite', fx: { chamando: 1 } } },
    ],
    hints: [
      'O botão solto não quer dizer que o pedido acabou. O programa precisa se lembrar dele.',
      'Crie uma variável chamando. Este botão lê LOW apertado, e o toque lê HIGH.',
      'Botão LOW: chamando = true. Toque HIGH: chamando = false. A luz copia a variável.',
    ],
    language: { best: 'cpp', why: 'Uma variável de sim ou não guarda o pedido. É a menor memória que existe.' },
    study: 'memoria',
    solution: {
      cpp: `bool chamando = false;

void setup() {
  pinMode(2, INPUT);
  pinMode(3, INPUT);
  pinMode(11, OUTPUT);
}

void loop() {
  if (digitalRead(2) == LOW) chamando = true;
  if (digitalRead(3) == HIGH) chamando = false;
  digitalWrite(11, chamando ? HIGH : LOW);
  delay(20);
}`,
      python: `chamando = False

def setup():
    pinMode(2, INPUT)
    pinMode(3, INPUT)
    pinMode(11, OUTPUT)

def loop():
    global chamando
    if digitalRead(2) == LOW:
        chamando = True
    if digitalRead(3) == HIGH:
        chamando = False
    digitalWrite(11, HIGH if chamando else LOW)
    delay(20)`,
    },
  },
  {
    id: 'hospital-ambulancia',
    title: 'Ambulância chegando',
    level: 'dificil',
    summary: 'Cancela, luz e bipes preparam a urgência antes de a maca entrar.',
    brief: 'Cada segundo conta. Hoje o motorista desce para levantar a cancela, e a equipe só descobre que ele chegou quando a maca já está na porta.',
    goal: 'Com a ambulância a menos de 25 cm, a cancela sobe (90°) e fica por mais 1 segundo depois que ela passa. A luz acende e o alarme bipa até a maca atravessar a porta.',
    sensors: [
      { ask: 'Como notar a ambulância na rampa?', part: 'distancia', options: ['distancia', 'gas', 'luz'], spots: ['rampa'], why: 'Virado para a rampa, ele mede o que para diante da cancela.' },
      { ask: 'Como saber que a maca entrou?', part: 'feixe', options: ['som', 'solo', 'feixe'], spots: ['urgencia'], why: 'A maca corta o feixe ao passar pela porta. Quando ele volta, ela já entrou inteira.' },
    ],
    outputs: [
      { part: 'servo', device: 'cancelaRampa', label: 'Cancela' },
      { part: 'branco', device: 'luzUrgencia', label: 'Luz da rampa' },
      { part: 'buzzer', device: 'sirene', label: 'Aviso da equipe' },
    ],
    phases: [
      { say: 'Rampa livre.', secs: 1.2, read: [80, false], want: { servo: [0, 12], branco: 'off', buzzer: 'off' }, house: { sky: 'noite', fx: { ambulancia: 0 } } },
      { say: 'Uma ambulância para na cancela.', secs: 2, settle: 0.4, read: [15, false], want: { servo: [78, 102], branco: 'on', buzzer: [0.2, 0.8] }, house: { sky: 'noite', fx: { ambulancia: 1 } } },
      { say: 'Ela entra. A cancela desce, e os bipes continuam.', secs: 2.6, settle: 1.4, read: [80, false], want: { servo: [0, 12], branco: 'on', buzzer: [0.2, 0.8] }, house: { sky: 'noite', fx: { ambulancia: 2, maca: 0.2 } } },
      { say: 'A maca passa pela porta.', secs: 0.6, settle: 0.1, read: [80, true], want: { branco: 'on' }, house: { sky: 'noite', fx: { ambulancia: 2, maca: 0.8 } } },
      { say: 'Paciente dentro: silêncio.', secs: 1.4, settle: 0.4, read: [80, false], want: { servo: [0, 12], branco: 'off', buzzer: 'off' }, house: { sky: 'noite', fx: { ambulancia: 2, maca: 1.5 } } },
      { say: 'Chega outra, e tudo recomeça.', secs: 1.8, settle: 0.4, read: [15, false], want: { servo: [78, 102], branco: 'on', buzzer: [0.2, 0.8] }, house: { sky: 'noite', fx: { ambulancia: 1 } } },
    ],
    hints: [
      'A cancela segue a ambulância. A luz e os bipes seguem o paciente. São duas memórias separadas.',
      'A 25 cm a leitura é cerca de 225. A maca terminou de passar quando o feixe vai de HIGH para LOW.',
      'Para bipar sem delay: se espera e agora % 500 < 250, tone(8, 2200). Senão, noTone(8).',
    ],
    language: { best: 'cpp', why: 'Três saídas com tempos próprios andam juntas quando ninguém para o programa com delay longo.' },
    study: 'memoria',
    solution: {
      cpp: `#include <Servo.h>

Servo cancela;
long vista = -1000;
bool espera = false;
int antes = LOW;

void setup() {
  pinMode(3, INPUT);
  pinMode(6, OUTPUT);
  pinMode(8, OUTPUT);
  cancela.attach(9);
  cancela.write(0);
}

void loop() {
  long agora = millis();
  if (analogRead(A0) > 225) {
    vista = agora;
    espera = true;
  }
  int feixe = digitalRead(3);
  if (feixe == LOW && antes == HIGH) espera = false;
  antes = feixe;

  cancela.write(agora - vista < 1000 ? 90 : 0);
  digitalWrite(6, espera ? HIGH : LOW);
  if (espera && agora % 500 < 250) {
    tone(8, 2200);
  } else {
    noTone(8);
  }
  delay(20);
}`,
      python: `cancela = Servo(9)
vista = -1000
espera = False
antes = LOW

def setup():
    pinMode(3, INPUT)
    pinMode(6, OUTPUT)
    pinMode(8, OUTPUT)
    cancela.write(0)

def loop():
    global vista, espera, antes
    agora = millis()
    if analogRead(A0) > 225:
        vista = agora
        espera = True
    feixe = digitalRead(3)
    if feixe == LOW and antes == HIGH:
        espera = False
    antes = feixe

    cancela.write(90 if agora - vista < 1000 else 0)
    digitalWrite(6, HIGH if espera else LOW)
    if espera and agora % 500 < 250:
        tone(8, 2200)
    else:
        noTone(8)
    delay(20)`,
    },
  },
  {
    id: 'hospital-isolamento',
    title: 'Porta do isolamento',
    level: 'dificil',
    summary: 'Limpa o ar antes de abrir e não deixa duas pessoas se cruzarem.',
    brief: 'No quarto de isolamento o ar não pode escapar para o corredor. Se a porta abre na hora errada, o hospital inteiro corre risco.',
    goal: 'Um toque liga o exaustor e a luz vermelha por 2 segundos. Depois a porta abre (90°) por 2,5 segundos e fecha. Com alguém na antecâmara, o toque não faz nada.',
    sensors: [
      { ask: 'Como pedir para entrar?', part: 'toque', options: ['toque', 'vibra', 'temp'], spots: ['isolamento'], why: 'Do lado de fora, é um pedido claro e fácil de limpar.' },
      { ask: 'Como saber se há alguém entre as portas?', part: 'presenca', options: ['agua', 'presenca', 'dial'], spots: ['antecamara'], why: 'Do teto ele vê o espaço inteiro entre as duas portas.' },
    ],
    outputs: [
      { part: 'vento', device: 'exaustorIsolamento', label: 'Exaustor' },
      { part: 'vermelho', device: 'luzIsolamento', label: 'Espere' },
      { part: 'servo', device: 'portaIsolamento', label: 'Porta' },
    ],
    phases: [
      { say: 'Porta fechada.', secs: 1.1, read: [false, false], want: { vento: 'off', vermelho: 'off', servo: [0, 12] }, house: { sky: 'dia', fx: { visitante: 0 } } },
      { say: 'O médico toca o sensor.', secs: 0.4, settle: 0.15, read: [true, false], want: { vento: 'on', vermelho: 'on', servo: [0, 12] }, house: { sky: 'dia', fx: { visitante: 0.1 } } },
      { say: 'O ar é renovado.', secs: 1.3, settle: 0.1, read: [false, false], want: { vento: 'on', vermelho: 'on', servo: [0, 12] }, house: { sky: 'dia', fx: { visitante: 0.1 } } },
      { say: 'Pronto: a porta abre.', secs: 1.5, settle: 0.8, read: [false, false], want: { vento: 'off', vermelho: 'off', servo: [78, 102] }, house: { sky: 'dia', fx: { visitante: 0.5 } } },
      { say: 'Ele entra, e ela fecha.', secs: 2.3, settle: 1.7, read: [false, true], want: { vento: 'off', servo: [0, 12] }, house: { sky: 'dia', fx: { visitante: 1 } } },
      { say: 'Alguém toca com ele ainda lá.', secs: 0.5, settle: 0.1, read: [true, true], want: { vento: 'off', vermelho: 'off', servo: [0, 12] }, house: { sky: 'dia', fx: { visitante: 1 } } },
      { say: 'Nada acontece.', secs: 2.6, settle: 0.1, read: [false, true], want: { vento: 'off', vermelho: 'off', servo: [0, 12] }, house: { sky: 'dia', fx: { visitante: 1 } } },
      { say: 'Antecâmara vazia, novo toque.', secs: 0.6, settle: 0.2, read: [true, false], want: { vento: 'on', vermelho: 'on', servo: [0, 12] }, house: { sky: 'dia' } },
    ],
    hints: [
      'O sistema passa por três etapas: parado, limpando e aberto. Guarde em qual delas ele está.',
      'Use uma variável etapa (0, 1, 2) e outra com o instante em que a etapa começou.',
      'Etapa 1 vira 2 depois de 2000 ms, e etapa 2 vira 0 depois de 2500 ms. O toque só vale na etapa 0 e sem ninguém dentro.',
    ],
    language: { best: 'cpp', why: 'É uma máquina de estados. Cada etapa tem um número, e as saídas só olham para ele.' },
    study: 'memoria',
    solution: {
      cpp: `#include <Servo.h>

Servo porta;
int etapa = 0;
long comeco = 0;

void setup() {
  pinMode(2, INPUT);
  pinMode(3, INPUT);
  pinMode(5, OUTPUT);
  pinMode(11, OUTPUT);
  porta.attach(9);
  porta.write(0);
}

void loop() {
  long agora = millis();
  if (etapa == 0 && digitalRead(2) == HIGH && digitalRead(3) == LOW) {
    etapa = 1;
    comeco = agora;
  } else if (etapa == 1 && agora - comeco > 2000) {
    etapa = 2;
    comeco = agora;
  } else if (etapa == 2 && agora - comeco > 2500) {
    etapa = 0;
  }

  digitalWrite(5, etapa == 1 ? HIGH : LOW);
  digitalWrite(11, etapa == 1 ? HIGH : LOW);
  porta.write(etapa == 2 ? 90 : 0);
  delay(20);
}`,
      python: `porta = Servo(9)
etapa = 0
comeco = 0

def setup():
    pinMode(2, INPUT)
    pinMode(3, INPUT)
    pinMode(5, OUTPUT)
    pinMode(11, OUTPUT)
    porta.write(0)

def loop():
    global etapa, comeco
    agora = millis()
    if etapa == 0 and digitalRead(2) == HIGH and digitalRead(3) == LOW:
        etapa = 1
        comeco = agora
    elif etapa == 1 and agora - comeco > 2000:
        etapa = 2
        comeco = agora
    elif etapa == 2 and agora - comeco > 2500:
        etapa = 0

    digitalWrite(5, HIGH if etapa == 1 else LOW)
    digitalWrite(11, HIGH if etapa == 1 else LOW)
    porta.write(90 if etapa == 2 else 0)
    delay(20)`,
    },
  },
];

export const HOSPITAL_CHALLENGES: Challenge[] = byLevel('hospital', LIST, HOSPITAL_START, HOSPITAL_MIDDLE, HOSPITAL_HARD);
