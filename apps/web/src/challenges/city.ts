import { CITY_START } from './cityMore.js';
import { CITY_MIDDLE } from './cityMore2.js';
import { CITY_HARD } from './cityMore3.js';
import { byLevel } from './recipes.js';
import { simple } from './houseMore6.js';
import type { Challenge } from './types.js';

const LIST: Challenge[] = [
  {
    id: 'cidade-alagamento',
    title: 'Rua alagada',
    level: 'inicial',
    summary: 'Uma placa luminosa avisa os motoristas antes da água.',
    brief: 'Quando chove forte, esta rua enche em minutos. Já vi três carros parados no meio da água, porque de noite ninguém enxerga a poça.',
    goal: 'O LED vermelho da placa acende com mais de 30% de água no bueiro e apaga quando ela escoa.',
    sensors: [
      { ask: 'Como saber que a rua está enchendo?', part: 'agua', options: ['luz', 'agua', 'vibra'], spots: ['bueiro'], why: 'O bueiro é o ponto mais baixo: a água sobe ali antes de tomar a rua.' },
    ],
    outputs: [{ part: 'vermelho', device: 'placaRua', label: 'Placa de pare' }],
    phases: [
      { say: 'Tempo seco.', secs: 1.2, read: [0], want: { vermelho: 'off' }, house: { sky: 'dia', fx: { enchente: 0 } } },
      { say: 'Chove, e o bueiro dá conta: 15%.', secs: 1.5, read: [15], want: { vermelho: 'off' }, house: { sky: 'chuva', fx: { enchente: 0.1 } } },
      { say: 'A água sobe: 70%.', secs: 1.9, read: [70], want: { vermelho: 'on' }, house: { sky: 'chuva', fx: { enchente: 1 } } },
      { say: 'A chuva passa e a rua seca.', secs: 1.5, read: [5], want: { vermelho: 'off' }, house: { sky: 'dia', fx: { enchente: 0 } } },
    ],
    hints: [
      'Mais água dá leitura maior. Compare o bueiro com pouca e com muita água.',
      'Com 15% a leitura fica perto de 257. Com 70%, perto de 556. O limite de 30% dá cerca de 364.',
      'Se analogRead(A0) for maior que 364, digitalWrite(11, HIGH). Senão, LOW.',
    ],
    language: { best: 'blocks', why: 'Um limite e uma luz. É o jeito mais direto de ver um sensor salvar alguém.' },
    study: 'analogico',
    solution: simple({ analog: '> 364' }, { pin: 11 }),
  },
  {
    id: 'cidade-trem',
    title: 'O trem vem vindo',
    level: 'inicial',
    summary: 'O trilho treme antes de o trem aparecer, e o sino toca.',
    brief: 'O trem sai do túnel sem dar tempo de nada. Quem atravessa a linha com fone de ouvido só percebe quando ele já está em cima.',
    goal: 'O sino toca enquanto o trilho treme e para quando o trem vai embora.',
    sensors: [
      { ask: 'Como saber do trem antes de vê-lo?', part: 'vibra', options: ['vibra', 'luz', 'distancia'], spots: ['trilho'], why: 'O aço leva o tremor para longe. O trilho “ouve” o trem ainda dentro do túnel.' },
    ],
    outputs: [{ part: 'buzzer', device: 'sirene', label: 'Sino da passagem' }],
    phases: [
      { say: 'Linha vazia.', secs: 1.2, read: [false], want: { buzzer: 'off' }, house: { sky: 'dia', fx: { trem: 0 } } },
      { say: 'O trilho começa a tremer.', secs: 1.3, read: [true], want: { buzzer: 'on' }, house: { sky: 'dia', fx: { trem: 0.05 } } },
      { say: 'O trem cruza a rua.', secs: 1.7, read: [true], want: { buzzer: 'on' }, house: { sky: 'dia', fx: { trem: 1 } } },
      { say: 'Ele passou.', secs: 1.5, read: [false], want: { buzzer: 'off' }, house: { sky: 'dia', fx: { trem: 2 } } },
    ],
    hints: [
      'O sensor responde sim ou não. Tremendo, ele entrega HIGH.',
      'Leia com digitalRead(2) e use um “se, senão”.',
      'Se digitalRead(2) for HIGH, tone(8, 1500). Senão, noTone(8).',
    ],
    language: { best: 'blocks', why: 'São só dois caminhos: tremendo ou parado.' },
    study: 'digital',
    solution: simple({ digital: 'HIGH' }, { tone: 1500 }),
  },
  {
    id: 'cidade-cancela',
    title: 'Cancela da linha do trem',
    level: 'medio',
    summary: 'Desce antes do trem e só sobe com a linha livre de verdade.',
    brief: 'A cancela antiga subia no intervalo entre um vagão e outro. Um motorista mais apressado quase entrou no meio do trem.',
    goal: 'Com o trilho tremendo, a cancela desce (0°) e a luz vermelha acende. Ela só sobe (90°) depois de 2 segundos sem nenhum tremor.',
    sensors: [
      { ask: 'Como saber se ainda há trem?', part: 'vibra', options: ['hall', 'som', 'vibra'], spots: ['trilho'], why: 'O trilho treme com qualquer vagão. O silêncio longo é o sinal de que acabou.' },
    ],
    outputs: [
      { part: 'servo', device: 'cancelaTrem', label: 'Cancela' },
      { part: 'vermelho', device: 'luzTrem', label: 'Luz da passagem' },
    ],
    phases: [
      { say: 'Linha livre, cancela aberta.', secs: 1.3, read: [false], want: { servo: [78, 102], vermelho: 'off' }, house: { sky: 'dia', fx: { trem: 0, carro: -4 } } },
      { say: 'O trilho treme: ela desce.', secs: 1.3, settle: 0.4, read: [true], want: { servo: [0, 12], vermelho: 'on' }, house: { sky: 'dia', fx: { trem: 0.05, carro: 2.6 } } },
      { say: 'A locomotiva passa.', secs: 1, settle: 0.1, read: [true], want: { servo: [0, 12], vermelho: 'on' }, house: { sky: 'dia', fx: { trem: 0.9, carro: 2.6 } } },
      { say: 'Entre dois vagões, o tremor some.', secs: 1.2, settle: 0.1, read: [false], want: { servo: [0, 12], vermelho: 'on' }, house: { sky: 'dia', fx: { trem: 1.05, carro: 2.6 } } },
      { say: 'O último vagão.', secs: 0.8, settle: 0.1, read: [true], want: { servo: [0, 12], vermelho: 'on' }, house: { sky: 'dia', fx: { trem: 1.4, carro: 2.6 } } },
      { say: 'Silêncio, mas ela ainda espera.', secs: 1.5, settle: 0.1, read: [false], want: { servo: [0, 12], vermelho: 'on' }, house: { sky: 'dia', fx: { trem: 2, carro: 2.6 } } },
      { say: 'Linha livre: ela sobe.', secs: 1.7, settle: 1, read: [false], want: { servo: [78, 102], vermelho: 'off' }, house: { sky: 'dia', fx: { trem: 2, carro: 6.4 } } },
    ],
    hints: [
      'Descer é na hora. Subir é que precisa de paciência.',
      'Guarde tremeu = millis() a cada tremor. Quanto tempo faz desde o último?',
      'Se agora - tremeu < 2000, cancela.write(0) e LED aceso. Senão, 90 e apagado.',
    ],
    language: { best: 'python', why: 'A regra de segurança cabe em uma linha: faz menos de 2 segundos que tremeu?' },
    study: 'memoria',
    solution: {
      cpp: `#include <Servo.h>

Servo cancela;
long tremeu = -2000;

void setup() {
  pinMode(2, INPUT);
  pinMode(11, OUTPUT);
  cancela.attach(9);
  cancela.write(90);
}

void loop() {
  long agora = millis();
  if (digitalRead(2) == HIGH) tremeu = agora;
  bool trem = agora - tremeu < 2000;
  cancela.write(trem ? 0 : 90);
  digitalWrite(11, trem ? HIGH : LOW);
  delay(20);
}`,
      python: `cancela = Servo(9)
tremeu = -2000

def setup():
    pinMode(2, INPUT)
    pinMode(11, OUTPUT)
    cancela.write(90)

def loop():
    global tremeu
    agora = millis()
    if digitalRead(2) == HIGH:
        tremeu = agora
    if agora - tremeu < 2000:
        cancela.write(0)
        digitalWrite(11, HIGH)
    else:
        cancela.write(90)
        digitalWrite(11, LOW)
    delay(20)`,
    },
  },
  {
    id: 'cidade-fonte',
    title: 'Fonte que dança',
    level: 'medio',
    summary: 'A luz da água cresce com o volume da banda.',
    brief: 'Domingo tem banda na praça, e a fonte fica lá no meio, sempre igual. Queria que ela participasse da festa.',
    goal: 'A luz da fonte acompanha o som: apagada no silêncio, pela metade com música suave e no máximo com a banda toda.',
    sensors: [
      { ask: 'Como a fonte vai ouvir a música?', part: 'som', options: ['som', 'luz', 'presenca'], spots: ['coreto'], why: 'Ao lado da caixa de som, ele ouve a banda e quase não ouve os carros.' },
    ],
    outputs: [{ part: 'branco', device: 'fonte', label: 'Luz da fonte' }],
    phases: [
      { say: 'Praça em silêncio.', secs: 1.2, read: [0], want: { branco: 'off' }, house: { sky: 'noite', fx: { musica: 0 } } },
      { say: 'Só o violão: 40%.', secs: 1.6, read: [40], want: { branco: [0.25, 0.52] }, house: { sky: 'noite', fx: { musica: 0.4 } } },
      { say: 'Entra a sanfona: 70%.', secs: 1.6, read: [70], want: { branco: [0.56, 0.84] }, house: { sky: 'noite', fx: { musica: 0.7 } } },
      { say: 'A banda toda: 100%.', secs: 1.8, read: [100], want: { branco: [0.9, 1] }, house: { sky: 'noite', fx: { musica: 1 } } },
      { say: 'Fim da música.', secs: 1.4, read: [0], want: { branco: 'off' }, house: { sky: 'noite', fx: { musica: 0 } } },
    ],
    hints: [
      'O LED não precisa ficar só aceso ou apagado. analogWrite aceita de 0 a 255.',
      'No silêncio este sensor já lê perto de 511. Com o som no máximo, perto de 1003.',
      'analogWrite(6, constrain(map(som, 520, 1000, 0, 255), 0, 255)).',
    ],
    language: { best: 'cpp', why: 'Ler, converter e escrever: o som vira luz em duas linhas.' },
    study: 'saidas',
    solution: {
      cpp: `void setup() {
  pinMode(6, OUTPUT);
}

void loop() {
  int som = analogRead(A0);
  analogWrite(6, constrain(map(som, 520, 1000, 0, 255), 0, 255));
  delay(20);
}`,
      python: `def setup():
    pinMode(6, OUTPUT)

def loop():
    som = analogRead(A0)
    analogWrite(6, constrain(map(som, 520, 1000, 0, 255), 0, 255))
    delay(20)`,
    },
  },
  {
    id: 'cidade-semaforo',
    title: 'Semáforo com botão de pedestre',
    level: 'dificil',
    summary: 'Fecha para os carros quando alguém pede, sem travar o trânsito.',
    brief: 'As crianças da escola atravessam correndo, porque o sinal nunca fecha. Mas, se ele fechar a cada aperto, a avenida para.',
    goal: 'O verde fica aceso até alguém apertar o botão e dura no mínimo 2 segundos. Depois vêm 1 segundo de amarelo, 3 de vermelho e o verde de novo. Um aperto adiantado fica guardado.',
    sensors: [
      { ask: 'Como o pedestre pede para atravessar?', part: 'botao', options: ['botao', 'feixe', 'dial'], spots: ['semaforo'], why: 'No poste da calçada, só aperta quem quer mesmo atravessar.' },
    ],
    outputs: [
      { part: 'verde', device: 'sinalVerde', label: 'Verde dos carros' },
      { part: 'amarelo', device: 'sinalAmarelo', label: 'Amarelo' },
      { part: 'vermelho', device: 'sinalVermelho', label: 'Vermelho' },
    ],
    phases: [
      { say: 'Sinal verde, carros passando.', secs: 2.4, read: [false], want: { verde: 'on', amarelo: 'off', vermelho: 'off' }, house: { sky: 'dia', fx: { carro: 6 } } },
      { say: 'Uma aluna aperta o botão.', secs: 0.3, settle: 0.08, read: [true], want: {}, house: { sky: 'dia', fx: { pedestre: 0, carro: -5 } } },
      { say: 'Amarelo.', secs: 0.6, settle: 0.1, read: [false], want: { verde: 'off', amarelo: 'on', vermelho: 'off' }, house: { sky: 'dia', fx: { pedestre: 0, carro: -2.9 } } },
      { say: 'Vermelho: ela atravessa.', secs: 2.6, settle: 0.4, read: [false], want: { verde: 'off', amarelo: 'off', vermelho: 'on' }, house: { sky: 'dia', fx: { pedestre: 1, carro: -2.9 } } },
      { say: 'Verde de novo.', secs: 1.2, settle: 0.8, read: [false], want: { verde: 'on', amarelo: 'off', vermelho: 'off' }, house: { sky: 'dia', fx: { carro: 4 } } },
      { say: 'Outro aluno aperta cedo demais.', secs: 0.3, settle: 0.05, read: [true], want: { verde: 'on', vermelho: 'off' }, house: { sky: 'dia', fx: { pedestre: 0, carro: 6 } } },
      { say: 'O pedido espera a vez dele.', secs: 0.6, settle: 0.05, read: [false], want: { verde: 'on', amarelo: 'off' }, house: { sky: 'dia', fx: { pedestre: 0, carro: 6 } } },
      { say: 'Agora sim: amarelo.', secs: 0.9, settle: 0.5, read: [false], want: { verde: 'off', amarelo: 'on' }, house: { sky: 'dia', fx: { pedestre: 0, carro: -2.9 } } },
      { say: 'E vermelho.', secs: 2, settle: 0.8, read: [false], want: { verde: 'off', amarelo: 'off', vermelho: 'on' }, house: { sky: 'dia', fx: { pedestre: 1, carro: -2.9 } } },
    ],
    hints: [
      'Guarde duas coisas: a cor de agora e se alguém pediu.',
      'cor pode ser 0 (verde), 1 (amarelo) ou 2 (vermelho). mudou guarda o instante da última troca.',
      'Verde vira amarelo se pediu e agora - mudou > 2000. Ao virar vermelho, apague o pedido.',
    ],
    language: { best: 'cpp', why: 'Todo semáforo é uma máquina de estados: uma cor de cada vez, cada uma com o seu tempo.' },
    study: 'memoria',
    solution: {
      cpp: `int cor = 0;
bool pediu = false;
long mudou = 0;

void troca(int nova) {
  cor = nova;
  mudou = millis();
}

void setup() {
  pinMode(2, INPUT);
  pinMode(10, OUTPUT);
  pinMode(12, OUTPUT);
  pinMode(11, OUTPUT);
}

void loop() {
  long passou = millis() - mudou;
  if (digitalRead(2) == LOW) pediu = true;

  if (cor == 0 && pediu && passou > 2000) {
    troca(1);
  } else if (cor == 1 && passou > 1000) {
    troca(2);
    pediu = false;
  } else if (cor == 2 && passou > 3000) {
    troca(0);
  }

  digitalWrite(10, cor == 0 ? HIGH : LOW);
  digitalWrite(12, cor == 1 ? HIGH : LOW);
  digitalWrite(11, cor == 2 ? HIGH : LOW);
  delay(20);
}`,
      python: `cor = 0
pediu = False
mudou = 0

def setup():
    pinMode(2, INPUT)
    pinMode(10, OUTPUT)
    pinMode(12, OUTPUT)
    pinMode(11, OUTPUT)

def loop():
    global cor, pediu, mudou
    agora = millis()
    passou = agora - mudou
    if digitalRead(2) == LOW:
        pediu = True

    if cor == 0 and pediu and passou > 2000:
        cor = 1
        mudou = agora
    elif cor == 1 and passou > 1000:
        cor = 2
        mudou = agora
        pediu = False
    elif cor == 2 and passou > 3000:
        cor = 0
        mudou = agora

    digitalWrite(10, HIGH if cor == 0 else LOW)
    digitalWrite(12, HIGH if cor == 1 else LOW)
    digitalWrite(11, HIGH if cor == 2 else LOW)
    delay(20)`,
    },
  },
  {
    id: 'cidade-radar',
    title: 'Radar da escola',
    level: 'dificil',
    summary: 'Mede a velocidade pelo tempo entre dois pontos da rua.',
    brief: 'Tem placa, tem lombada, e mesmo assim passam voando na porta da escola. Quero que o motorista veja na hora se exagerou.',
    goal: 'O tempo entre a lombada e o sensor do asfalto diz a velocidade. Menos de 0,6 segundo: LED vermelho e alarme por 2 segundos. Mais que isso: LED verde por 1,5 segundo.',
    sensors: [
      { ask: 'Como marcar o começo da medida?', part: 'vibra', options: ['vibra', 'temp', 'ima'], spots: ['lombada'], why: 'A lombada treme no instante em que o pneu bate nela.' },
      { ask: 'Como marcar o fim, sem nada no caminho?', part: 'hall', options: ['agua', 'hall', 'toque'], spots: ['asfalto'], why: 'Nesta maquete cada carro leva um ímã embaixo, e o sensor enterrado o percebe sem encostar.' },
    ],
    outputs: [
      { part: 'verde', device: 'radarVerde', label: 'Obrigado' },
      { part: 'vermelho', device: 'radarVermelho', label: 'Devagar!' },
      { part: 'buzzer', device: 'sirene', label: 'Alarme' },
    ],
    phases: [
      { say: 'Rua vazia.', secs: 1.1, read: [false, false], want: { verde: 'off', vermelho: 'off', buzzer: 'off' }, house: { sky: 'dia', fx: { carro: -3 } } },
      { say: 'Um carro passa na lombada.', secs: 0.3, settle: 0.05, read: [true, false], want: { verde: 'off', vermelho: 'off' }, house: { sky: 'dia', fx: { carro: 0.75 } } },
      { say: 'Vai com calma.', secs: 0.7, settle: 0.05, read: [false, false], want: { verde: 'off', vermelho: 'off' }, house: { sky: 'dia', fx: { carro: 1.6 } } },
      { say: 'Chega ao segundo sensor.', secs: 0.3, settle: 0.08, read: [false, true], want: { vermelho: 'off', buzzer: 'off' }, house: { sky: 'dia', fx: { carro: 2.55 } } },
      { say: 'Verde: velocidade boa.', secs: 1, settle: 0.1, read: [false, false], want: { verde: 'on', vermelho: 'off', buzzer: 'off' }, house: { sky: 'dia', fx: { carro: 6 } } },
      { say: 'O painel apaga.', secs: 1.1, settle: 0.6, read: [false, false], want: { verde: 'off', vermelho: 'off', buzzer: 'off' }, house: { sky: 'dia', fx: { carro: -3 } } },
      { say: 'Outro carro vem voando.', secs: 0.3, settle: 0.05, read: [true, false], want: { verde: 'off', vermelho: 'off' }, house: { sky: 'dia', fx: { carro: 0.75 } } },
      { say: 'Já está no segundo sensor!', secs: 0.3, settle: 0.08, read: [false, true], want: { verde: 'off' }, house: { sky: 'dia', fx: { carro: 3 } } },
      { say: 'Vermelho e alarme.', secs: 1.4, settle: 0.1, read: [false, false], want: { verde: 'off', vermelho: 'on', buzzer: 'on' }, house: { sky: 'dia', fx: { carro: 7 } } },
      { say: 'Silêncio de novo.', secs: 1.3, settle: 0.8, read: [false, false], want: { verde: 'off', vermelho: 'off', buzzer: 'off' }, house: { sky: 'dia', fx: { carro: -3 } } },
    ],
    hints: [
      'Velocidade é distância dividida por tempo. A distância é fixa, então basta medir o tempo.',
      'Marque entrou quando a lombada treme pela primeira vez. No instante em que o Hall vai de HIGH para LOW, calcule tempo = agora - entrou.',
      'Se tempo < 600, multa = agora. Senão, elogio = agora. Cada luz fica acesa enquanto o relógio dela não vence.',
    ],
    language: { best: 'cpp', why: 'É o mesmo cálculo de um radar de verdade, com dois instantes e uma subtração.' },
    study: 'memoria',
    solution: {
      cpp: `long entrou = 0;
long multa = -2000;
long elogio = -1500;
int lombada = LOW;
int asfalto = HIGH;

void setup() {
  pinMode(2, INPUT);
  pinMode(3, INPUT);
  pinMode(10, OUTPUT);
  pinMode(11, OUTPUT);
  pinMode(8, OUTPUT);
}

void loop() {
  long agora = millis();
  int a = digitalRead(2);
  int b = digitalRead(3);
  if (a == HIGH && lombada == LOW) entrou = agora;
  if (b == LOW && asfalto == HIGH) {
    if (agora - entrou < 600) multa = agora;
    else elogio = agora;
  }
  lombada = a;
  asfalto = b;

  digitalWrite(10, agora - elogio < 1500 ? HIGH : LOW);
  if (agora - multa < 2000) {
    digitalWrite(11, HIGH);
    tone(8, 2800);
  } else {
    digitalWrite(11, LOW);
    noTone(8);
  }
  delay(10);
}`,
      python: `entrou = 0
multa = -2000
elogio = -1500
lombada = LOW
asfalto = HIGH

def setup():
    pinMode(2, INPUT)
    pinMode(3, INPUT)
    pinMode(10, OUTPUT)
    pinMode(11, OUTPUT)
    pinMode(8, OUTPUT)

def loop():
    global entrou, multa, elogio, lombada, asfalto
    agora = millis()
    a = digitalRead(2)
    b = digitalRead(3)
    if a == HIGH and lombada == LOW:
        entrou = agora
    if b == LOW and asfalto == HIGH:
        if agora - entrou < 600:
            multa = agora
        else:
            elogio = agora
    lombada = a
    asfalto = b

    digitalWrite(10, HIGH if agora - elogio < 1500 else LOW)
    if agora - multa < 2000:
        digitalWrite(11, HIGH)
        tone(8, 2800)
    else:
        digitalWrite(11, LOW)
        noTone(8)
    delay(10)`,
    },
  },
];

export const CITY_CHALLENGES: Challenge[] = byLevel('cidade', LIST, CITY_START, CITY_MIDDLE, CITY_HARD);
