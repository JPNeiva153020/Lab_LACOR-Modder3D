import { FARM_START } from './farmMore.js';
import { FARM_MIDDLE } from './farmMore2.js';
import { FARM_HARD } from './farmMore3.js';
import { simple } from './houseMore6.js';
import type { Challenge } from './types.js';

const LIST: Challenge[] = [
  {
    id: 'fazenda-cocho',
    title: 'Cocho sem água',
    level: 'inicial',
    summary: 'Uma luz no celeiro avisa que os animais vão ficar com sede.',
    brief: 'Uma vaca bebe mais de cinquenta litros por dia. No calor de ontem o cocho secou, e só fui ver à noite.',
    goal: 'O LED amarelo acende com menos de 25% de água no cocho e apaga quando ele é enchido.',
    sensors: [
      { ask: 'Como saber quanta água resta no cocho?', part: 'agua', options: ['solo', 'agua', 'presenca'], spots: ['cocho'], why: 'De pé dentro do cocho, ele mede até onde a água chega.' },
    ],
    outputs: [{ part: 'amarelo', device: 'avisoCocho', label: 'Luz do celeiro' }],
    phases: [
      { say: 'Cocho cheio: 80%.', secs: 1.2, read: [80], want: { amarelo: 'off' }, house: { sky: 'dia', fx: { cocho: 0.8 } } },
      { say: 'As vacas bebem: 45%.', secs: 1.4, read: [45], want: { amarelo: 'off' }, house: { sky: 'dia', fx: { cocho: 0.45 } } },
      { say: 'Tarde quente: só 10%.', secs: 1.8, read: [10], want: { amarelo: 'on' }, house: { sky: 'dia', fx: { cocho: 0.1 } } },
      { say: 'Você enche o cocho.', secs: 1.5, read: [80], want: { amarelo: 'off' }, house: { sky: 'dia', fx: { cocho: 0.8 } } },
    ],
    hints: [
      'Menos água dá leitura menor. Imprima os valores com o cocho cheio e quase vazio.',
      'Com 45% a leitura fica perto de 446. Com 10%, perto de 210. O limite de 25% dá cerca de 332.',
      'Se analogRead(A0) for menor que 332, digitalWrite(12, HIGH). Senão, LOW.',
    ],
    language: { best: 'blocks', why: 'Um “se, senão” resolve, e você vê a leitura cair junto com a água.' },
    study: 'analogico',
    solution: simple({ analog: '< 332' }, { pin: 12 }),
  },
  {
    id: 'fazenda-raposa',
    title: 'Raposa no galinheiro',
    level: 'inicial',
    summary: 'O alarme toca quando algo se mexe entre as galinhas à noite.',
    brief: 'Já perdi quatro galinhas este mês. A raposa entra de madrugada, sem barulho nenhum, e os cachorros nem acordam.',
    goal: 'À noite, o alarme toca enquanto algo se mexe no galinheiro. Com as galinhas dormindo, fica em silêncio.',
    sensors: [
      { ask: 'Como notar um bicho que não faz barulho?', part: 'presenca', options: ['som', 'temp', 'presenca'], spots: ['ninhada'], why: 'Ele sente o calor que se move. Galinha dormindo no poleiro não se mexe, e raposa entrando, sim.' },
    ],
    outputs: [{ part: 'buzzer', device: 'sirene', label: 'Alarme do galinheiro' }],
    phases: [
      { say: 'As galinhas dormem.', secs: 1.3, read: [false], want: { buzzer: 'off' }, house: { sky: 'noite', fx: { galinhas: 3 } } },
      { say: 'Uma raposa se aproxima.', secs: 1.8, read: [true], want: { buzzer: 'on' }, house: { sky: 'noite', fx: { galinhas: 3, raposa: 1 } } },
      { say: 'Ela foge do barulho.', secs: 1.5, read: [false], want: { buzzer: 'off' }, house: { sky: 'noite', fx: { galinhas: 3 } } },
    ],
    hints: [
      'Este sensor só diz sim ou não: HIGH quando algo quente se mexe.',
      'digitalRead(2) entrega HIGH com movimento e LOW sem.',
      'Se digitalRead(2) for HIGH, tone(8, 2600). Senão, noTone(8).',
    ],
    language: { best: 'blocks', why: 'É uma pergunta de sim ou não. Dois blocos encaixados já resolvem.' },
    study: 'digital',
    solution: simple({ digital: 'HIGH' }, { tone: 2600 }),
  },
  {
    id: 'fazenda-estufa',
    title: 'Estufa que respira',
    level: 'medio',
    summary: 'A janela do teto abre aos poucos, conforme esquenta.',
    brief: 'Ou eu deixo a janela aberta e as mudas passam frio, ou fecho e elas cozinham. Passo o dia indo e voltando com a escada.',
    goal: 'A janela fica fechada (0°) até 25 °C, abre aos poucos e chega a 90° aos 40 °C.',
    sensors: [
      { ask: 'O que decide a abertura da janela?', part: 'temp', options: ['luz', 'temp', 'solo'], spots: ['estufaDentro'], why: 'Entre as mudas ele sente o calor preso lá dentro, que é bem maior que o de fora.' },
    ],
    outputs: [{ part: 'servo', device: 'janelaEstufa', label: 'Janela do teto' }],
    phases: [
      { say: 'Manhã fresca: 20 °C.', secs: 1.3, read: [20], want: { servo: [0, 8] }, house: { sky: 'dia', fx: { calor: 0 } } },
      { say: 'Sol nascendo: 28 °C, só uma fresta.', secs: 1.5, read: [28], want: { servo: [8, 30] }, house: { sky: 'dia', fx: { calor: 0.25 } } },
      { say: 'Meio da manhã: 33 °C, meia abertura.', secs: 1.5, read: [33], want: { servo: [34, 62] }, house: { sky: 'dia', fx: { calor: 0.6 } } },
      { say: 'Meio-dia: 43 °C, toda aberta.', secs: 1.6, read: [43], want: { servo: [82, 98] }, house: { sky: 'dia', fx: { calor: 1 } } },
      { say: 'Anoitece: 18 °C.', secs: 1.5, read: [18], want: { servo: [0, 8] }, house: { sky: 'noite', fx: { calor: 0 } } },
    ],
    hints: [
      'Aqui não há “se”. O ângulo acompanha a temperatura.',
      'Cada grau vale cerca de 2 na leitura: 25 °C dá 51 e 40 °C dá 82. map(leitura, 51, 82, 0, 90) faz a conta.',
      'Prenda o resultado: janela.write(constrain(map(leitura, 51, 82, 0, 90), 0, 90)).',
    ],
    language: { best: 'cpp', why: 'map e constrain resolvem em uma linha o que tomaria vários “se”.' },
    study: 'motores',
    solution: {
      cpp: `#include <Servo.h>

Servo janela;

void setup() {
  janela.attach(9);
  janela.write(0);
}

void loop() {
  int leitura = analogRead(A0);
  janela.write(constrain(map(leitura, 51, 82, 0, 90), 0, 90));
  delay(30);
}`,
      python: `janela = Servo(9)

def setup():
    janela.write(0)

def loop():
    leitura = analogRead(A0)
    janela.write(constrain(map(leitura, 51, 82, 0, 90), 0, 90))
    delay(30)`,
    },
  },
  {
    id: 'fazenda-espantalho',
    title: 'Espantalho que se mexe',
    level: 'medio',
    summary: 'Ele balança os braços quando os pássaros pousam no milho.',
    brief: 'Meu espantalho funcionou por uma semana. Agora os pássaros pousam no chapéu dele para comer o meu milho.',
    goal: 'Com pássaros na roça, os braços balançam entre 40° e 140°. Eles seguem por mais 2 segundos e depois descansam em 0°.',
    sensors: [
      { ask: 'Como saber que os pássaros chegaram?', part: 'presenca', options: ['presenca', 'inclina', 'luz'], spots: ['roca'], why: 'Do poste ele vê as fileiras inteiras e sente o calor dos bichos se mexendo.' },
    ],
    outputs: [{ part: 'servo', device: 'espantalho', label: 'Braços do espantalho' }],
    phases: [
      { say: 'Roça tranquila.', secs: 1.2, read: [false], want: { servo: [0, 10] }, house: { sky: 'dia' } },
      { say: 'Pássaros descem no milho.', secs: 2.2, settle: 0.4, read: [true], want: { servo: [60, 120] }, house: { sky: 'dia', fx: { passaros: 1 } } },
      { say: 'Eles param quietos, comendo.', secs: 1.6, settle: 0.1, read: [false], want: { servo: [60, 120] }, house: { sky: 'dia', fx: { passaros: 1 } } },
      { say: 'Foram embora.', secs: 1.8, settle: 0.8, read: [false], want: { servo: [0, 10] }, house: { sky: 'dia' } },
    ],
    hints: [
      'São dois tempos: um para lembrar dos pássaros e outro para o vai e vem.',
      'Guarde visto = millis() a cada movimento. Enquanto agora - visto < 2000, os braços balançam.',
      'agora % 600 vai de 0 a 599 e recomeça. Abaixo de 300 escreva 40, acima escreva 140.',
    ],
    language: { best: 'python', why: 'O resto da divisão (%) cria um vai e vem sem parar o programa com delay.' },
    study: 'memoria',
    solution: {
      cpp: `#include <Servo.h>

Servo bracos;
long visto = -2000;

void setup() {
  pinMode(2, INPUT);
  bracos.attach(9);
  bracos.write(0);
}

void loop() {
  long agora = millis();
  if (digitalRead(2) == HIGH) visto = agora;
  if (agora - visto < 2000) {
    bracos.write(agora % 600 < 300 ? 40 : 140);
  } else {
    bracos.write(0);
  }
  delay(20);
}`,
      python: `bracos = Servo(9)
visto = -2000

def setup():
    pinMode(2, INPUT)
    bracos.write(0)

def loop():
    global visto
    agora = millis()
    if digitalRead(2) == HIGH:
        visto = agora
    if agora - visto < 2000:
        bracos.write(40 if agora % 600 < 300 else 140)
    else:
        bracos.write(0)
    delay(20)`,
    },
  },
  {
    id: 'fazenda-silo',
    title: 'Silo que se enche',
    level: 'dificil',
    summary: 'A rosca sobe o grão, para na hora certa e se protege se travar.',
    brief: 'Na última safra uma pedra travou a rosca do silo. O motor ficou forçando até pegar fogo. O silo encher sozinho é bom, mas ele precisa saber a hora de desistir.',
    goal: 'A rosca liga com o grão a mais de 55 cm da tampa e para a menos de 20 cm. Mais de 3 A por meio segundo é trava: ela para de vez e o LED vermelho acende.',
    sensors: [
      { ask: 'Como medir o grão sem entrar no silo?', part: 'distancia', options: ['agua', 'distancia', 'luz'], spots: ['siloTopo'], why: 'Da tampa, ele mede o espaço vazio até o topo da pilha. Quanto mais grão, menor a distância.' },
      { ask: 'Como perceber que a rosca travou?', part: 'corrente', options: ['corrente', 'som', 'temp'], spots: ['roscaMotor'], why: 'Motor travado puxa muito mais corrente. O fio conta isso antes de o motor esquentar.' },
    ],
    outputs: [
      { part: 'rele', device: 'roscaSilo', label: 'Motor da rosca' },
      { part: 'vermelho', device: 'roscaTravada', label: 'Rosca travada' },
    ],
    phases: [
      { say: 'Silo pela metade: 35 cm até a tampa.', secs: 1.2, read: [35, 0], want: { rele: 'off', vermelho: 'off' }, house: { sky: 'dia', fx: { grao: 0.6 } } },
      { say: 'Grão baixo: a rosca arranca com 4 A.', secs: 0.4, settle: 0.12, read: [65, 4], want: { rele: 'on', vermelho: 'off' }, house: { sky: 'dia', fx: { grao: 0.15 } } },
      { say: 'Pegou velocidade: 1,5 A.', secs: 1.3, settle: 0.1, read: [58, 1.5], want: { rele: 'on', vermelho: 'off' }, house: { sky: 'dia', fx: { grao: 0.3 } } },
      { say: 'Enchendo: 35 cm.', secs: 1.4, settle: 0.1, read: [35, 1.5], want: { rele: 'on', vermelho: 'off' }, house: { sky: 'dia', fx: { grao: 0.6 } } },
      { say: 'Cheio: 14 cm. A rosca para.', secs: 1.3, read: [14, 0], want: { rele: 'off', vermelho: 'off' }, house: { sky: 'dia', fx: { grao: 0.95 } } },
      { say: 'Você usa o grão, e ela volta a encher.', secs: 1.3, read: [65, 1.5], want: { rele: 'on', vermelho: 'off' }, house: { sky: 'dia', fx: { grao: 0.15 } } },
      { say: 'Uma pedra trava a rosca: 4,5 A.', secs: 1.8, settle: 0.9, read: [65, 4.5], want: { rele: 'off', vermelho: 'on' }, house: { sky: 'dia', fx: { grao: 0.15, pedra: 1 } } },
      { say: 'Sem força no fio, ela continua parada.', secs: 1.4, settle: 0.2, read: [65, 0], want: { rele: 'off', vermelho: 'on' }, house: { sky: 'dia', fx: { grao: 0.15, pedra: 1 } } },
    ],
    hints: [
      'São duas histórias: encher entre dois limites, e se proteger. A proteção manda na outra.',
      'Distância: 55 cm lê perto de 113 e 20 cm perto de 273. Corrente: 3 A lê perto de 625.',
      'Guarde normal = agora sempre que a corrente estiver abaixo de 625. Se agora - normal > 500, travou = true, e ninguém volta para false.',
    ],
    language: { best: 'cpp', why: 'São três memórias com nomes claros: enchendo, normal e travou.' },
    study: 'memoria',
    solution: {
      cpp: `bool enchendo = false;
bool travou = false;
long normal = 0;

void setup() {
  pinMode(7, OUTPUT);
  pinMode(11, OUTPUT);
  digitalWrite(7, HIGH);
}

void loop() {
  long agora = millis();
  int vazio = analogRead(A0);
  if (vazio < 113) enchendo = true;
  if (vazio > 273) enchendo = false;

  if (analogRead(A1) < 625) normal = agora;
  if (agora - normal > 500) travou = true;

  digitalWrite(7, enchendo && !travou ? LOW : HIGH);
  digitalWrite(11, travou ? HIGH : LOW);
  delay(20);
}`,
      python: `enchendo = False
travou = False
normal = 0

def setup():
    pinMode(7, OUTPUT)
    pinMode(11, OUTPUT)
    digitalWrite(7, HIGH)

def loop():
    global enchendo, travou, normal
    agora = millis()
    vazio = analogRead(A0)
    if vazio < 113:
        enchendo = True
    if vazio > 273:
        enchendo = False

    if analogRead(A1) < 625:
        normal = agora
    if agora - normal > 500:
        travou = True

    digitalWrite(7, LOW if enchendo and not travou else HIGH)
    digitalWrite(11, HIGH if travou else LOW)
    delay(20)`,
    },
  },
  {
    id: 'fazenda-galinhas',
    title: 'Todas em casa?',
    level: 'dificil',
    summary: 'A portinhola conta as galinhas antes de fechar para a noite.',
    brief: 'Eu fechava o galinheiro no horário certo. Um dia a Pintada se atrasou e dormiu do lado de fora. Não quero que isso aconteça de novo.',
    goal: 'De dia a portinhola fica aberta (90°). No escuro, ela só fecha (0°) depois que 3 galinhas entram. Se em 4 segundos falta alguma, o alarme toca até ela chegar.',
    sensors: [
      { ask: 'Como saber que anoiteceu?', part: 'luz', options: ['temp', 'luz', 'som'], spots: ['mourao'], why: 'No meio do pasto não há sombra nem lâmpada para enganar a leitura.' },
      { ask: 'Como contar as galinhas que entram?', part: 'feixe', options: ['feixe', 'presenca', 'solo'], spots: ['portinhola'], why: 'Na passagem estreita só cabe uma por vez, e cada uma corta o feixe uma vez.' },
    ],
    outputs: [
      { part: 'servo', device: 'portinhola', label: 'Portinhola' },
      { part: 'buzzer', device: 'sirene', label: 'Falta galinha' },
    ],
    phases: [
      { say: 'Dia claro, galinhas no pasto.', secs: 1.3, read: [80, false], want: { servo: [78, 102], buzzer: 'off' }, house: { sky: 'dia', fx: { galinhas: 0 } } },
      { say: 'Anoitece e nenhuma entrou.', secs: 0.9, settle: 0.1, read: [12, false], want: { servo: [78, 102], buzzer: 'off' }, house: { sky: 'noite', fx: { galinhas: 0 } } },
      { say: 'A primeira passa.', secs: 0.3, settle: 0.05, read: [12, true], want: { servo: [78, 102] }, house: { sky: 'noite', fx: { galinhas: 1 } } },
      { say: 'Uma dentro.', secs: 0.5, settle: 0.05, read: [12, false], want: { servo: [78, 102], buzzer: 'off' }, house: { sky: 'noite', fx: { galinhas: 1 } } },
      { say: 'A segunda passa.', secs: 0.3, settle: 0.05, read: [12, true], want: { servo: [78, 102] }, house: { sky: 'noite', fx: { galinhas: 2 } } },
      { say: 'Falta a Pintada, e o alarme chama.', secs: 3, settle: 2.3, read: [12, false], want: { servo: [78, 102], buzzer: 'on' }, house: { sky: 'noite', fx: { galinhas: 2 } } },
      { say: 'Ela chega correndo.', secs: 0.3, settle: 0.05, read: [12, true], want: {}, house: { sky: 'noite', fx: { galinhas: 3 } } },
      { say: 'Três dentro: porta fechada e silêncio.', secs: 1.5, settle: 0.4, read: [12, false], want: { servo: [0, 12], buzzer: 'off' }, house: { sky: 'noite', fx: { galinhas: 3 } } },
      { say: 'Amanhece e ela abre.', secs: 1.4, read: [80, false], want: { servo: [78, 102], buzzer: 'off' }, house: { sky: 'dia', fx: { galinhas: 0 } } },
    ],
    hints: [
      'De dia, zere tudo: a contagem e o relógio da noite. Assim cada noite começa limpa.',
      'Conte só no instante em que o feixe passa de LOW para HIGH. No escuro a leitura de luz passa de 500.',
      'Se dentro >= 3, porta em 0. Senão, porta em 90, e toque se agora - escureceu > 4000.',
    ],
    language: { best: 'python', why: 'O programa se lê como a rotina da fazenda: se é dia, se todas entraram, se falta uma.' },
    study: 'memoria',
    solution: {
      cpp: `#include <Servo.h>

Servo porta;
int dentro = 0;
int antes = LOW;
long escureceu = 0;

void setup() {
  pinMode(3, INPUT);
  pinMode(8, OUTPUT);
  porta.attach(9);
  porta.write(90);
}

void loop() {
  long agora = millis();
  int feixe = digitalRead(3);
  if (analogRead(A0) < 500) {
    dentro = 0;
    escureceu = agora;
  } else if (feixe == HIGH && antes == LOW) {
    dentro++;
  }
  antes = feixe;

  porta.write(dentro >= 3 ? 0 : 90);
  if (dentro < 3 && agora - escureceu > 4000) {
    tone(8, 1800);
  } else {
    noTone(8);
  }
  delay(20);
}`,
      python: `porta = Servo(9)
dentro = 0
antes = LOW
escureceu = 0

def setup():
    pinMode(3, INPUT)
    pinMode(8, OUTPUT)
    porta.write(90)

def loop():
    global dentro, antes, escureceu
    agora = millis()
    feixe = digitalRead(3)
    if analogRead(A0) < 500:
        dentro = 0
        escureceu = agora
    elif feixe == HIGH and antes == LOW:
        dentro += 1
    antes = feixe

    porta.write(0 if dentro >= 3 else 90)
    if dentro < 3 and agora - escureceu > 4000:
        tone(8, 1800)
    else:
        noTone(8)
    delay(20)`,
    },
  },
];

const by = (level: Challenge['level']): Challenge[] => LIST.filter((c) => c.level === level).map((c) => ({ ...c, scene: 'fazenda' }));
export const FARM_CHALLENGES: Challenge[] = [...by('inicial'), ...FARM_START, ...by('medio'), ...FARM_MIDDLE, ...by('dificil'), ...FARM_HARD];
