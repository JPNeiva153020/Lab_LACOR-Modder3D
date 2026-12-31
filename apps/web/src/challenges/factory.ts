import { FACTORY_START } from './factoryMore.js';
import { FACTORY_MIDDLE } from './factoryMore2.js';
import { FACTORY_HARD } from './factoryMore3.js';
import { byLevel } from './recipes.js';
import { simple } from './houseMore6.js';
import type { Challenge } from './types.js';

const LIST: Challenge[] = [
  {
    id: 'fabrica-prensa',
    title: 'Mão longe da prensa',
    level: 'inicial',
    summary: 'A prensa para no instante em que algo cruza a entrada.',
    brief: 'A prensa desce com força de tonelada e não sabe o que há embaixo. Meu pai perdeu dois dedos em uma igual a esta.',
    goal: 'A prensa funciona com a entrada livre e para enquanto algo corta o feixe de luz.',
    sensors: [
      { ask: 'Como proteger a mão antes que ela chegue lá?', part: 'feixe', options: ['temp', 'feixe', 'som'], spots: ['prensa'], why: 'O feixe cobre a entrada. A mão precisa cortá-lo antes de chegar à prensa.' },
    ],
    outputs: [{ part: 'rele', device: 'prensa', label: 'Motor da prensa' }],
    phases: [
      { say: 'Entrada livre: a prensa trabalha.', secs: 1.4, read: [false], want: { rele: 'on' }, house: { sky: 'dia', fx: { maoPrensa: 0 } } },
      { say: 'O operador estende a mão.', secs: 1.8, read: [true], want: { rele: 'off' }, house: { sky: 'dia', fx: { maoPrensa: 1 } } },
      { say: 'Ele tira a mão, e ela volta.', secs: 1.5, read: [false], want: { rele: 'on' }, house: { sky: 'dia', fx: { maoPrensa: 0 } } },
    ],
    hints: [
      'Aqui o normal é estar ligado. O sensor serve para desligar.',
      'Feixe cortado lê HIGH. O relé liga com LOW e desliga com HIGH.',
      'Se digitalRead(2) for HIGH, digitalWrite(7, HIGH), que desliga. Senão, digitalWrite(7, LOW).',
    ],
    language: { best: 'blocks', why: 'Um “se, senão” protege uma vida. Vale montar e ver acontecer.' },
    study: 'digital',
    solution: simple({ digital: 'HIGH' }, { pin: 7 }),
  },
  {
    id: 'fabrica-etiqueta',
    title: 'Caixa sem etiqueta',
    level: 'inicial',
    summary: 'Uma luz denuncia a caixa que passou sem identificação.',
    brief: 'Caixa sem etiqueta sai daqui e ninguém mais sabe para onde vai. Na semana passada foram onze.',
    goal: 'O LED vermelho acende com uma caixa clara, sem etiqueta, diante do sensor. Com etiqueta preta ele fica apagado.',
    sensors: [
      { ask: 'Como ver a etiqueta preta na caixa clara?', part: 'faixa', options: ['faixa', 'vibra', 'temp'], spots: ['etiqueta'], why: 'Ele ilumina a caixa e mede a luz que volta. A etiqueta preta devolve quase nada.' },
    ],
    outputs: [{ part: 'vermelho', device: 'luzEtiqueta', label: 'Caixa com defeito' }],
    phases: [
      { say: 'Caixa com etiqueta preta: 90%.', secs: 1.4, read: [90], want: { vermelho: 'off' }, house: { sky: 'dia', fx: { caixa: -1.7 } } },
      { say: 'Esta veio sem: 10%.', secs: 1.8, read: [10], want: { vermelho: 'on' }, house: { sky: 'dia', fx: { caixa: -1.7, semEtiqueta: 1 } } },
      { say: 'Etiqueta desbotada, mas está lá: 70%.', secs: 1.5, read: [70], want: { vermelho: 'off' }, house: { sky: 'dia', fx: { caixa: -1.7 } } },
    ],
    hints: [
      'O sensor devolve um número alto para o escuro e baixo para o claro.',
      'Com a etiqueta, a leitura passa de 650. Sem ela, fica perto de 164. Qualquer limite no meio serve.',
      'Se analogRead(A0) for menor que 400, digitalWrite(11, HIGH). Senão, LOW.',
    ],
    language: { best: 'blocks', why: 'Achar um bom limite é o segredo. Os blocos deixam trocar o número e testar na hora.' },
    study: 'linha',
    solution: simple({ analog: '< 400' }, { pin: 11 }),
  },
  {
    id: 'fabrica-lote',
    title: 'Quatro peças por caixa',
    level: 'medio',
    summary: 'Conta as peças que caem e troca a caixa sozinha.',
    brief: 'Conto peça por peça o dia inteiro. Depois do almoço já não sei se foram três ou quatro, e o cliente reclama dos dois jeitos.',
    goal: 'A esteira espera parada enquanto as peças caem. Na quarta, o LED verde acende e ela anda por 2 segundos. Aí a conta volta ao zero.',
    sensors: [
      { ask: 'Como contar peças que caem depressa?', part: 'feixe', options: ['luz', 'corrente', 'feixe'], spots: ['calhaPecas'], why: 'Cada peça corta o feixe uma vez ao cair pelo tubo. É rápido e não encosta em nada.' },
    ],
    outputs: [
      { part: 'rele', device: 'esteira', label: 'Esteira' },
      { part: 'verde', device: 'loteCheio', label: 'Caixa completa' },
    ],
    phases: [
      { say: 'Caixa vazia no lugar.', secs: 1.1, read: [false], want: { rele: 'off', verde: 'off' }, house: { sky: 'dia', fx: { caixa: -0.45, pecas: 0 } } },
      { say: 'Cai a primeira peça.', secs: 0.35, settle: 0.05, read: [true], want: { rele: 'off', verde: 'off' }, house: { sky: 'dia', fx: { caixa: -0.45, pecas: 1 } } },
      { say: 'Uma na caixa.', secs: 0.5, settle: 0.05, read: [false], want: { rele: 'off', verde: 'off' }, house: { sky: 'dia', fx: { caixa: -0.45, pecas: 1 } } },
      { say: 'A segunda.', secs: 0.35, settle: 0.05, read: [true], want: { rele: 'off', verde: 'off' }, house: { sky: 'dia', fx: { caixa: -0.45, pecas: 2 } } },
      { say: 'Duas na caixa.', secs: 0.5, settle: 0.05, read: [false], want: { rele: 'off', verde: 'off' }, house: { sky: 'dia', fx: { caixa: -0.45, pecas: 2 } } },
      { say: 'A terceira.', secs: 0.35, settle: 0.05, read: [true], want: { rele: 'off', verde: 'off' }, house: { sky: 'dia', fx: { caixa: -0.45, pecas: 3 } } },
      { say: 'Três: ainda falta uma.', secs: 0.9, settle: 0.05, read: [false], want: { rele: 'off', verde: 'off' }, house: { sky: 'dia', fx: { caixa: -0.45, pecas: 3 } } },
      { say: 'A quarta!', secs: 0.35, settle: 0.1, read: [true], want: { verde: 'on' }, house: { sky: 'dia', fx: { caixa: -0.45, pecas: 4 } } },
      { say: 'Caixa completa: a esteira leva.', secs: 1.4, settle: 0.1, read: [false], want: { rele: 'on', verde: 'on' }, house: { sky: 'dia', fx: { caixa: 3.6, pecas: 4 } } },
      { say: 'Chega a próxima, e ela para.', secs: 1.4, settle: 0.7, read: [false], want: { rele: 'off', verde: 'off' }, house: { sky: 'dia', fx: { caixa: -0.45, pecas: 0 } } },
      { say: 'Cai uma peça, e a conta recomeçou.', secs: 0.8, settle: 0.1, read: [true], want: { rele: 'off', verde: 'off' }, house: { sky: 'dia', fx: { caixa: -0.45, pecas: 1 } } },
    ],
    hints: [
      'Uma peça passa na frente do sensor por vários ciclos do programa. Ela só pode contar uma vez.',
      'Compare com a leitura anterior: conte quando antes era LOW e agora é HIGH.',
      'Na quarta, guarde cheia = agora e zere a conta. A esteira anda enquanto agora - cheia < 2000.',
    ],
    language: { best: 'python', why: 'Contar, comparar e zerar ficam em linhas separadas, fáceis de conferir.' },
    study: 'memoria',
    solution: {
      cpp: `int pecas = 0;
int antes = LOW;
long cheia = -2000;

void setup() {
  pinMode(2, INPUT);
  pinMode(7, OUTPUT);
  pinMode(10, OUTPUT);
  digitalWrite(7, HIGH);
}

void loop() {
  long agora = millis();
  int feixe = digitalRead(2);
  if (feixe == HIGH && antes == LOW) pecas++;
  antes = feixe;

  if (pecas == 4) {
    cheia = agora;
    pecas = 0;
  }
  bool anda = agora - cheia < 2000;
  digitalWrite(7, anda ? LOW : HIGH);
  digitalWrite(10, anda ? HIGH : LOW);
  delay(10);
}`,
      python: `pecas = 0
antes = LOW
cheia = -2000

def setup():
    pinMode(2, INPUT)
    pinMode(7, OUTPUT)
    pinMode(10, OUTPUT)
    digitalWrite(7, HIGH)

def loop():
    global pecas, antes, cheia
    agora = millis()
    feixe = digitalRead(2)
    if feixe == HIGH and antes == LOW:
        pecas += 1
    antes = feixe

    if pecas == 4:
        cheia = agora
        pecas = 0
    if agora - cheia < 2000:
        digitalWrite(7, LOW)
        digitalWrite(10, HIGH)
    else:
        digitalWrite(7, HIGH)
        digitalWrite(10, LOW)
    delay(10)`,
    },
  },
  {
    id: 'fabrica-partida',
    title: 'Partida sem tranco',
    level: 'medio',
    summary: 'A esteira ganha velocidade aos poucos e para na hora.',
    brief: 'A esteira arranca de uma vez e derruba tudo o que está em cima. Todo começo de turno alguém junta frascos do chão.',
    goal: 'Com o dedo no sensor, o motor vai de zero à força total em 3 segundos. Tirou o dedo, ele para na hora e recomeça do zero.',
    sensors: [
      { ask: 'Como o operador segura a esteira ligada?', part: 'toque', options: ['toque', 'inclina', 'solo'], spots: ['painelFabrica'], why: 'Ela só anda com o dedo ali. Se o operador se afasta, ela para.' },
    ],
    outputs: [{ part: 'vento', device: 'esteira', label: 'Motor da esteira' }],
    phases: [
      { say: 'Esteira parada, caixa em cima.', secs: 1.1, read: [false], want: { vento: 'off' }, house: { sky: 'dia', fx: { caixa: -3, operador: 1 } } },
      { say: 'O operador encosta: ela sai devagar.', secs: 1, settle: 0.3, read: [true], want: { vento: [0.06, 0.36] }, house: { sky: 'dia', fx: { caixa: -2.4, operador: 1 } } },
      { say: 'Ganha velocidade.', secs: 1, settle: 0.1, read: [true], want: { vento: [0.38, 0.68] }, house: { sky: 'dia', fx: { caixa: -0.8, operador: 1 } } },
      { say: 'Força total.', secs: 1.8, settle: 1.3, read: [true], want: { vento: [0.94, 1] }, house: { sky: 'dia', fx: { caixa: 2, operador: 1 } } },
      { say: 'Ele tira o dedo: para na hora.', secs: 1.2, settle: 0.2, read: [false], want: { vento: 'off' }, house: { sky: 'dia', fx: { caixa: 2, operador: 1 } } },
      { say: 'Encosta de novo, e começa do zero.', secs: 0.9, settle: 0.3, read: [true], want: { vento: [0.05, 0.36] }, house: { sky: 'dia', fx: { caixa: 2.4, operador: 1 } } },
    ],
    hints: [
      'A força depende de há quanto tempo o dedo está ali.',
      'Enquanto ninguém toca, faça solto = millis(). O tempo de toque é agora - solto.',
      'analogWrite(5, constrain(map(agora - solto, 0, 3000, 0, 255), 0, 255)).',
    ],
    language: { best: 'cpp', why: 'O tempo entra no map no lugar de um sensor, e a rampa aparece sozinha.' },
    study: 'motores',
    solution: {
      cpp: `long solto = 0;

void setup() {
  pinMode(2, INPUT);
  pinMode(5, OUTPUT);
}

void loop() {
  long agora = millis();
  if (digitalRead(2) == LOW) solto = agora;
  long tempo = agora - solto;
  analogWrite(5, constrain(map(tempo, 0, 3000, 0, 255), 0, 255));
  delay(20);
}`,
      python: `solto = 0

def setup():
    pinMode(2, INPUT)
    pinMode(5, OUTPUT)

def loop():
    global solto
    agora = millis()
    if digitalRead(2) == LOW:
        solto = agora
    tempo = agora - solto
    analogWrite(5, constrain(map(tempo, 0, 3000, 0, 255), 0, 255))
    delay(20)`,
    },
  },
  {
    id: 'fabrica-separador',
    title: 'Separador de caixas',
    level: 'dificil',
    summary: 'Empurra as caixas grandes e para quando a caçamba enche.',
    brief: 'As caixas grandes vão para outro caminhão. Hoje alguém fica de pé, empurrando uma por uma, e às vezes empurra a errada.',
    goal: 'Caixa a menos de 25 cm do pórtico é grande: o braço empurra (90°) por 1,2 segundo e volta. Depois de 3, a esteira para e o LED vermelho acende até o operador apertar o botão.',
    sensors: [
      { ask: 'Como medir a altura de quem passa?', part: 'distancia', options: ['som', 'distancia', 'hall'], spots: ['portico'], why: 'De cima para baixo: quanto mais alta a caixa, menor a distância até ela.' },
      { ask: 'Como o operador avisa que esvaziou?', part: 'botao', options: ['botao', 'chuva', 'corrente'], spots: ['painelFabrica'], why: 'Só uma pessoa sabe que a caçamba foi trocada de verdade.' },
    ],
    outputs: [
      { part: 'servo', device: 'desvio', label: 'Braço que empurra' },
      { part: 'rele', device: 'esteira', label: 'Esteira' },
      { part: 'vermelho', device: 'cacambaCheia', label: 'Caçamba cheia' },
    ],
    phases: [
      { say: 'Esteira andando, vazia.', secs: 1.1, read: [60, false], want: { servo: [0, 12], rele: 'on', vermelho: 'off' }, house: { sky: 'dia', fx: { caixa: -3 } } },
      { say: 'Caixa pequena: deixa passar.', secs: 1, settle: 0.1, read: [40, false], want: { servo: [0, 12], rele: 'on' }, house: { sky: 'dia', fx: { caixa: 2.2 } } },
      { say: 'Ela segue o caminho.', secs: 0.7, settle: 0.1, read: [60, false], want: { servo: [0, 12], rele: 'on' }, house: { sky: 'dia', fx: { caixa: 3.6 } } },
      { say: 'Uma grande: empurra.', secs: 0.9, settle: 0.2, read: [17, false], want: { servo: [78, 102], rele: 'on' }, house: { sky: 'dia', fx: { caixa: 2.95, caixaGrande: 1 } } },
      { say: 'O braço volta.', secs: 1.1, settle: 0.6, read: [60, false], want: { servo: [0, 12], rele: 'on', vermelho: 'off' }, house: { sky: 'dia', fx: { cheias: 1 } } },
      { say: 'Mais uma grande.', secs: 0.9, settle: 0.2, read: [17, false], want: { servo: [78, 102], rele: 'on' }, house: { sky: 'dia', fx: { caixa: 2.95, caixaGrande: 1, cheias: 1 } } },
      { say: 'Duas na caçamba.', secs: 1.1, settle: 0.6, read: [60, false], want: { servo: [0, 12], rele: 'on', vermelho: 'off' }, house: { sky: 'dia', fx: { cheias: 2 } } },
      { say: 'A terceira.', secs: 0.9, settle: 0.2, read: [17, false], want: { servo: [78, 102] }, house: { sky: 'dia', fx: { caixa: 2.95, caixaGrande: 1, cheias: 2 } } },
      { say: 'Caçamba cheia: tudo para.', secs: 1.8, settle: 0.7, read: [60, false], want: { servo: [0, 12], rele: 'off', vermelho: 'on' }, house: { sky: 'dia', fx: { cheias: 3 } } },
      { say: 'O operador troca a caçamba e aperta.', secs: 0.6, settle: 0.15, read: [60, true], want: { rele: 'on', vermelho: 'off' }, house: { sky: 'dia', fx: { cheias: 0, operador: 1 } } },
      { say: 'A linha volta a andar.', secs: 1.1, settle: 0.1, read: [60, false], want: { servo: [0, 12], rele: 'on', vermelho: 'off' }, house: { sky: 'dia', fx: { cheias: 0, operador: 1 } } },
    ],
    hints: [
      'Conte cada caixa grande uma vez só, no instante em que ela aparece.',
      'A 25 cm a leitura é cerca de 225. Guarde se a leitura anterior já era de caixa grande.',
      'empurrando = agora - viu < 1200. cheia = grandes >= 3 e não empurrando: assim a terceira ainda é empurrada.',
    ],
    language: { best: 'cpp', why: 'Três saídas dependem de duas contas simples. Dar nome a elas deixa o resto curto.' },
    study: 'memoria',
    solution: {
      cpp: `#include <Servo.h>

Servo braco;
int grandes = 0;
bool antes = false;
long viu = -1200;

void setup() {
  pinMode(3, INPUT);
  pinMode(7, OUTPUT);
  pinMode(11, OUTPUT);
  braco.attach(9);
  braco.write(0);
}

void loop() {
  long agora = millis();
  bool grande = analogRead(A0) > 225;
  if (grande && !antes) {
    grandes++;
    viu = agora;
  }
  antes = grande;
  if (digitalRead(3) == LOW) grandes = 0;

  bool empurrando = agora - viu < 1200;
  bool cheia = grandes >= 3 && !empurrando;
  braco.write(empurrando ? 90 : 0);
  digitalWrite(7, cheia ? HIGH : LOW);
  digitalWrite(11, cheia ? HIGH : LOW);
  delay(20);
}`,
      python: `braco = Servo(9)
grandes = 0
antes = False
viu = -1200

def setup():
    pinMode(3, INPUT)
    pinMode(7, OUTPUT)
    pinMode(11, OUTPUT)
    braco.write(0)

def loop():
    global grandes, antes, viu
    agora = millis()
    grande = analogRead(A0) > 225
    if grande and not antes:
        grandes += 1
        viu = agora
    antes = grande
    if digitalRead(3) == LOW:
        grandes = 0

    empurrando = agora - viu < 1200
    cheia = grandes >= 3 and not empurrando
    braco.write(90 if empurrando else 0)
    digitalWrite(7, HIGH if cheia else LOW)
    digitalWrite(11, HIGH if cheia else LOW)
    delay(20)`,
    },
  },
  {
    id: 'fabrica-motor',
    title: 'Motor que pede socorro',
    level: 'dificil',
    summary: 'Percebe o defeito antes da quebra e desliga se passar do limite.',
    brief: 'Quando o motor grande quebra, a fábrica fica três dias parada. O mecânico diz que ele sempre avisa antes. Só que ninguém escuta.',
    goal: 'Tremor por mais de 1 segundo acende o LED amarelo. Acima de 80 °C o motor desliga e o alarme toca. Ele só volta abaixo de 50 °C e sem tremor.',
    sensors: [
      { ask: 'Qual é o primeiro sinal de um rolamento gasto?', part: 'vibra', options: ['vibra', 'luz', 'agua'], spots: ['mancal'], why: 'A peça gasta sai do centro e treme muito antes de esquentar.' },
      { ask: 'E o sinal de que não dá mais para esperar?', part: 'temp', options: ['som', 'distancia', 'temp'], spots: ['mancal'], why: 'Colado na carcaça, ele mede o calor do próprio motor.' },
    ],
    outputs: [
      { part: 'rele', device: 'motorGrande', label: 'Motor' },
      { part: 'amarelo', device: 'avisoMotor', label: 'Chame o mecânico' },
      { part: 'buzzer', device: 'sirene', label: 'Parada de emergência' },
    ],
    phases: [
      { say: 'Motor saudável: 35 °C.', secs: 1.2, read: [false, 35], want: { rele: 'on', amarelo: 'off', buzzer: 'off' }, house: { sky: 'dia' } },
      { say: 'Uma empilhadeira passa e treme o chão.', secs: 0.7, settle: 0.1, read: [true, 38], want: { rele: 'on', amarelo: 'off', buzzer: 'off' }, house: { sky: 'dia', fx: { treme: 0.4 } } },
      { say: 'Foi só isso.', secs: 0.8, settle: 0.1, read: [false, 38], want: { rele: 'on', amarelo: 'off', buzzer: 'off' }, house: { sky: 'dia' } },
      { say: 'Agora ele treme sem parar: 62 °C.', secs: 2.2, settle: 1.3, read: [true, 62], want: { rele: 'on', amarelo: 'on', buzzer: 'off' }, house: { sky: 'dia', fx: { treme: 1, fumaca: 0.25 } } },
      { say: 'Passou do limite: 90 °C.', secs: 1.5, settle: 0.3, read: [true, 90], want: { rele: 'off', buzzer: 'on' }, house: { sky: 'dia', fx: { treme: 1, fumaca: 1 } } },
      { say: 'Esfriando: 65 °C. Ainda não.', secs: 1.4, settle: 0.2, read: [false, 65], want: { rele: 'off', amarelo: 'off', buzzer: 'on' }, house: { sky: 'dia', fx: { fumaca: 0.4 } } },
      { say: 'Consertado e frio: 40 °C.', secs: 1.5, read: [false, 40], want: { rele: 'on', amarelo: 'off', buzzer: 'off' }, house: { sky: 'dia' } },
    ],
    hints: [
      'São dois níveis: o amarelo pede atenção, e a parada não negocia.',
      '80 °C lê perto de 164 e 50 °C perto de 102. Entre os dois, vale o que já estava decidido.',
      'Guarde calmo = agora quando não há tremor. Amarelo: agora - calmo > 1000. Só volte com t < 102 e sem tremor.',
    ],
    language: { best: 'python', why: 'O programa vira a lista de regras que o mecânico daria.' },
    study: 'memoria',
    solution: {
      cpp: `bool parado = false;
long calmo = 0;

void setup() {
  pinMode(2, INPUT);
  pinMode(7, OUTPUT);
  pinMode(12, OUTPUT);
  pinMode(8, OUTPUT);
}

void loop() {
  long agora = millis();
  bool treme = digitalRead(2) == HIGH;
  int t = analogRead(A1);
  if (!treme) calmo = agora;
  if (t > 164) parado = true;
  if (t < 102 && !treme) parado = false;

  digitalWrite(7, parado ? HIGH : LOW);
  digitalWrite(12, agora - calmo > 1000 ? HIGH : LOW);
  if (parado) {
    tone(8, 3000);
  } else {
    noTone(8);
  }
  delay(20);
}`,
      python: `parado = False
calmo = 0

def setup():
    pinMode(2, INPUT)
    pinMode(7, OUTPUT)
    pinMode(12, OUTPUT)
    pinMode(8, OUTPUT)

def loop():
    global parado, calmo
    agora = millis()
    treme = digitalRead(2) == HIGH
    t = analogRead(A1)
    if not treme:
        calmo = agora
    if t > 164:
        parado = True
    if t < 102 and not treme:
        parado = False

    digitalWrite(7, HIGH if parado else LOW)
    digitalWrite(12, HIGH if agora - calmo > 1000 else LOW)
    if parado:
        tone(8, 3000)
    else:
        noTone(8)
    delay(20)`,
    },
  },
];

export const FACTORY_CHALLENGES: Challenge[] = byLevel('fabrica', LIST, FACTORY_START, FACTORY_MIDDLE, FACTORY_HARD);
