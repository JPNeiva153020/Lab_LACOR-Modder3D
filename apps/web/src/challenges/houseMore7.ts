import type { Challenge } from './types.js';

/** Quarta leva, nível médio: duas condições, tempo, contagem e memória curta. */
export const HOUSE_CHALLENGES_7: Challenge[] = [
  {
    id: 'casa-lixeira-maos',
    title: 'Lixeira que abre sozinha',
    level: 'medio',
    summary: 'A tampa levanta quando você chega com o lixo.',
    brief: 'Com um saco em cada mão, preciso pôr um deles no chão para abrir a tampa. E ela vive suja.',
    goal: 'Com alguém a menos de 25 cm, a tampa abre (90°). Ela fecha (0°) 1,5 segundo depois que a pessoa se afasta.',
    sensors: [
      { ask: 'Como a lixeira vai notar você?', part: 'distancia', options: ['distancia', 'toque', 'som'], spots: ['lixeira'], why: 'Virado para a frente, ele mede quem chega perto. Ninguém precisa encostar em nada.' },
    ],
    outputs: [{ part: 'servo', device: 'lixeira', label: 'Tampa' }],
    phases: [
      { say: 'Ninguém por perto: 80 cm.', secs: 1.2, read: [80], want: { servo: [0, 12] }, house: { sky: 'dia' } },
      { say: 'Alguém passa longe: 50 cm.', secs: 1.3, read: [50], want: { servo: [0, 12] }, house: { sky: 'dia', person: 'correio' } },
      { say: 'Você chega: 14 cm.', secs: 1.5, settle: 0.5, read: [14], want: { servo: [78, 102] }, house: { sky: 'dia', person: 'lixeira' } },
      { say: 'Você se afasta e ela espera.', secs: 1.2, settle: 0.1, read: [80], want: { servo: [78, 102] }, house: { sky: 'dia', trash: 0.6 } },
      { say: 'A tampa fecha.', secs: 1.6, settle: 0.8, read: [80], want: { servo: [0, 12] }, house: { sky: 'dia', trash: 0.6 } },
    ],
    hints: [
      'Perto dá leitura alta neste sensor. Imprima os valores a 50 cm e a 14 cm.',
      'A 25 cm a leitura é cerca de 225. Guarde millis() toda vez que alguém estiver perto.',
      'Se agora - visto < 1500, tampa.write(90). Senão, tampa.write(0).',
    ],
    language: { best: 'python', why: 'Guardar “quando vi alguém pela última vez” fica fácil de ler em Python.' },
    study: 'motores',
    solution: {
      cpp: `#include <Servo.h>

Servo tampa;
long visto = -1500;

void setup() {
  tampa.attach(9);
  tampa.write(0);
}

void loop() {
  long agora = millis();
  if (analogRead(A0) > 225) visto = agora;
  tampa.write(agora - visto < 1500 ? 90 : 0);
  delay(30);
}`,
      python: `tampa = Servo(9)
visto = -1500

def setup():
    tampa.write(0)

def loop():
    global visto
    agora = millis()
    if analogRead(A0) > 225:
        visto = agora
    tampa.write(90 if agora - visto < 1500 else 0)
    delay(30)`,
    },
  },
  {
    id: 'casa-tomada-economica',
    title: 'Tomada que desliga sozinha',
    level: 'medio',
    summary: 'Sem ninguém na sala, a TV fica sem energia.',
    brief: 'Saem todos da sala e a TV continua falando sozinha. Mesmo desligada no controle, aquela luzinha fica acesa a noite toda.',
    goal: 'A tomada fica ligada com alguém na sala e por mais 2 segundos. Depois disso, ela corta a energia.',
    sensors: [
      { ask: 'Como saber que a sala está em uso?', part: 'presenca', options: ['luz', 'temp', 'presenca'], spots: ['parede'], why: 'Da parede da sala ele vê o sofá e a TV.' },
    ],
    outputs: [{ part: 'rele', device: 'tomada', label: 'Tomada da TV' }],
    phases: [
      { say: 'Sala vazia.', secs: 1.2, read: [false], want: { rele: 'off' }, house: { sky: 'noite', tv: true } },
      { say: 'Você senta para ver TV.', secs: 1.5, settle: 0.4, read: [true], want: { rele: 'on' }, house: { sky: 'noite', tv: true, person: 'sala' } },
      { say: 'Fica parado, sem se mexer.', secs: 1.5, settle: 0.1, read: [false], want: { rele: 'on' }, house: { sky: 'noite', tv: true, person: 'sala' } },
      { say: 'Mexe o braço.', secs: 0.8, settle: 0.1, read: [true], want: { rele: 'on' }, house: { sky: 'noite', tv: true, person: 'sala' } },
      { say: 'Vai dormir e a TV ainda espera.', secs: 1.6, settle: 0.1, read: [false], want: { rele: 'on' }, house: { sky: 'noite', tv: true, person: 'quarto' } },
      { say: 'A tomada corta a energia.', secs: 1.6, settle: 0.7, read: [false], want: { rele: 'off' }, house: { sky: 'noite', tv: true, person: 'quarto' } },
    ],
    hints: [
      'O sensor só vê movimento. Quem está parado no sofá some para ele.',
      'Guarde millis() a cada movimento e veja quanto tempo passou.',
      'Se agora - ultimo < 2000, relé em LOW (ligado). Senão, HIGH.',
    ],
    language: { best: 'python', why: 'O programa fica com três ideias: ver, lembrar e decidir.' },
    study: 'casa',
    solution: {
      cpp: `long ultimo = -2000;

void setup() {
  pinMode(2, INPUT);
  pinMode(7, OUTPUT);
  digitalWrite(7, HIGH);
}

void loop() {
  long agora = millis();
  if (digitalRead(2) == HIGH) ultimo = agora;
  digitalWrite(7, agora - ultimo < 2000 ? LOW : HIGH);
  delay(30);
}`,
      python: `ultimo = -2000

def setup():
    pinMode(2, INPUT)
    pinMode(7, OUTPUT)
    digitalWrite(7, HIGH)

def loop():
    global ultimo
    agora = millis()
    if digitalRead(2) == HIGH:
        ultimo = agora
    digitalWrite(7, LOW if agora - ultimo < 2000 else HIGH)
    delay(30)`,
    },
  },
  {
    id: 'casa-bomba-sol',
    title: 'Bomba movida a sol',
    level: 'medio',
    summary: 'Só bombeia água quando o painel dá conta.',
    brief: 'Liguei a bomba no painel solar. Quando passa nuvem ela tenta partir sem força, faz um barulho feio e para. Isso vai queimar o motor.',
    goal: 'A bomba liga com o painel acima de 15 V e só desliga abaixo de 11 V. Entre os dois, ela continua como estava.',
    sensors: [
      { ask: 'Como saber se há energia para a bomba?', part: 'tensao', options: ['tensao', 'luz', 'agua'], spots: ['painel'], why: 'A tensão do painel diz se há força de verdade para o motor.' },
    ],
    outputs: [{ part: 'rele', device: 'bomba', label: 'Bomba' }],
    phases: [
      { say: 'Amanhecendo: 8 V.', secs: 1.2, read: [8], want: { rele: 'off' }, house: { sky: 'dia', tank: 0.3 } },
      { say: 'Sol subindo: 13 V, ainda pouco.', secs: 1.3, read: [13], want: { rele: 'off' }, house: { sky: 'dia', tank: 0.3 } },
      { say: 'Sol alto: 18 V.', secs: 1.6, read: [18], want: { rele: 'on' }, house: { sky: 'dia', tank: 0.45 } },
      { say: 'Uma nuvem: 13 V, e ela aguenta.', secs: 1.5, read: [13], want: { rele: 'on' }, house: { sky: 'dia', tank: 0.6 } },
      { say: 'Fechou o tempo: 7 V.', secs: 1.5, read: [7], want: { rele: 'off' }, house: { sky: 'chuva', tank: 0.6 } },
    ],
    hints: [
      'Com 13 V há duas respostas certas. Depende do que vinha antes.',
      '15 V dão leitura perto de 614. 11 V dão perto de 450.',
      'Acima de 614, relé em LOW. Abaixo de 450, HIGH. No meio, não escreva nada.',
    ],
    language: { best: 'blocks', why: 'Dois blocos “se” separados, sem “senão”, fazem a memória aparecer.' },
    study: 'memoria',
    solution: {
      cpp: `void setup() {
  pinMode(7, OUTPUT);
  digitalWrite(7, HIGH);
}

void loop() {
  int volts = analogRead(A0);
  if (volts > 614) digitalWrite(7, LOW);
  if (volts < 450) digitalWrite(7, HIGH);
  delay(50);
}`,
      python: `def setup():
    pinMode(7, OUTPUT)
    digitalWrite(7, HIGH)

def loop():
    volts = analogRead(A0)
    if volts > 614:
        digitalWrite(7, LOW)
    if volts < 450:
        digitalWrite(7, HIGH)
    delay(50)`,
    },
  },
  {
    id: 'casa-estender',
    title: 'Hora de estender a roupa',
    level: 'medio',
    summary: 'Uma luz diz quando há sol e nenhuma chuva.',
    brief: 'Lavo a roupa cedo e fico indo à janela para ver se já dá para estender. Às vezes há sol e chuva ao mesmo tempo.',
    goal: 'O LED amarelo acende só quando há sol (acima de 60%) e a placa de chuva está seca. Faltando uma das duas coisas, fica apagado.',
    sensors: [
      { ask: 'Como saber se há sol no quintal?', part: 'luz', options: ['luz', 'temp', 'presenca'], spots: ['varal', 'telhado'], why: 'Ao lado do varal ele recebe o sol que vai secar a roupa.' },
      { ask: 'Como saber se está chovendo?', part: 'chuva', options: ['agua', 'chuva', 'vibra'], spots: ['varal', 'telhado'], why: 'A céu aberto, a placa molha na primeira gota.' },
    ],
    outputs: [{ part: 'amarelo', device: 'luzAviso', label: 'Pode estender' }],
    phases: [
      { say: 'Manhã fechada, sem chuva.', secs: 1.2, read: [35, 0], want: { amarelo: 'off' }, house: { sky: 'chuva' } },
      { say: 'Abre o sol.', secs: 1.5, read: [90, 0], want: { amarelo: 'on' }, house: { sky: 'dia' } },
      { say: 'Sol com chuva!', secs: 1.5, read: [88, 65], want: { amarelo: 'off' }, house: { sky: 'chuva' } },
      { say: 'A chuva passa e seca.', secs: 1.5, read: [90, 0], want: { amarelo: 'on' }, house: { sky: 'dia' } },
      { say: 'Anoitece.', secs: 1.5, read: [3, 0], want: { amarelo: 'off' }, house: { sky: 'noite' } },
    ],
    hints: [
      'São duas perguntas, e as duas precisam ser sim.',
      'Sol forte lê abaixo de 97 em A0. Placa seca lê acima de 800 em A1.',
      'Junte com E: em C++ é &&, em Python é and.',
    ],
    language: { best: 'python', why: 'and se lê como na frase: há sol e não há chuva.' },
    study: 'programar',
    solution: {
      cpp: `void setup() {
  pinMode(12, OUTPUT);
}

void loop() {
  bool sol = analogRead(A0) < 97;
  bool seco = analogRead(A1) > 800;
  digitalWrite(12, sol && seco ? HIGH : LOW);
  delay(50);
}`,
      python: `def setup():
    pinMode(12, OUTPUT)

def loop():
    sol = analogRead(A0) < 97
    seco = analogRead(A1) > 800
    digitalWrite(12, HIGH if sol and seco else LOW)
    delay(50)`,
    },
  },
  {
    id: 'casa-poste',
    title: 'Poste que economiza',
    level: 'medio',
    summary: 'De noite fica fraco, e brilha forte com alguém por perto.',
    brief: 'A luz da frente apagada dá medo, e acesa a noite toda pesa na conta. Vi na rua uns postes que ficam no meio-termo.',
    goal: 'De dia, apagado. De noite, luz fraca (perto de 20%). Com alguém na entrada, força total.',
    sensors: [
      { ask: 'Como saber que é noite?', part: 'luz', options: ['temp', 'som', 'luz'], spots: ['janela', 'telhado', 'varal'], why: 'Virado para a rua e longe da própria lâmpada, para ela não o enganar.' },
      { ask: 'Como saber que alguém chegou?', part: 'presenca', options: ['presenca', 'vibra', 'ima'], spots: ['garagem'], why: 'Na entrada ele vê quem chega a pé ou de carro.' },
    ],
    outputs: [{ part: 'branco', device: 'varanda', label: 'Luz da frente' }],
    phases: [
      { say: 'De dia, com gente passando.', secs: 1.2, read: [85, true], want: { branco: 'off' }, house: { sky: 'dia', person: 'garagem' } },
      { say: 'Anoitece, rua vazia.', secs: 1.5, read: [3, false], want: { branco: [0.1, 0.35] }, house: { sky: 'noite' } },
      { say: 'Alguém chega.', secs: 1.5, read: [3, true], want: { branco: [0.9, 1] }, house: { sky: 'noite', person: 'garagem' } },
      { say: 'Entrou em casa.', secs: 1.5, read: [3, false], want: { branco: [0.1, 0.35] }, house: { sky: 'noite', person: 'sala' } },
      { say: 'Amanhece.', secs: 1.4, read: [85, false], want: { branco: 'off' }, house: { sky: 'dia' } },
    ],
    hints: [
      'São três respostas: apagado, fraco e forte. Comece pela pergunta “é dia?”.',
      'Para a luz fraca use analogWrite(6, 50). O máximo é 255.',
      'Se claro, 0. Senão, se há alguém, 255. Senão, 50.',
    ],
    language: { best: 'python', why: 'if, elif e else mostram os três casos um embaixo do outro.' },
    study: 'saidas',
    solution: {
      cpp: `void setup() {
  pinMode(3, INPUT);
  pinMode(6, OUTPUT);
}

void loop() {
  bool noite = analogRead(A0) > 600;
  if (!noite) {
    analogWrite(6, 0);
  } else if (digitalRead(3) == HIGH) {
    analogWrite(6, 255);
  } else {
    analogWrite(6, 50);
  }
  delay(50);
}`,
      python: `def setup():
    pinMode(3, INPUT)
    pinMode(6, OUTPUT)

def loop():
    noite = analogRead(A0) > 600
    if not noite:
        analogWrite(6, 0)
    elif digitalRead(3) == HIGH:
        analogWrite(6, 255)
    else:
        analogWrite(6, 50)
    delay(50)`,
    },
  },
  {
    id: 'casa-dois-avisos',
    title: 'Dois avisos de barulho',
    level: 'medio',
    summary: 'Amarelo pede calma e vermelho pede silêncio.',
    brief: 'Dou aula em casa para seis crianças. Se eu peço silêncio toda hora, ninguém me ouve mais. Queria uma luz que falasse por mim.',
    goal: 'Até 40% de barulho, tudo apagado. De 40 a 70%, só o amarelo. Acima de 70%, só o vermelho.',
    sensors: [
      { ask: 'Como medir o barulho da turma?', part: 'som', options: ['som', 'ar', 'vibra'], spots: ['parede'], why: 'No meio da sala ele ouve todos por igual.' },
    ],
    outputs: [
      { part: 'amarelo', device: 'luzAviso', label: 'Calma' },
      { part: 'vermelho', device: 'luzPorta', label: 'Silêncio' },
    ],
    phases: [
      { say: 'Todos lendo: 12%.', secs: 1.2, read: [12], want: { amarelo: 'off', vermelho: 'off' }, house: { sky: 'dia', person: 'sala' } },
      { say: 'Trabalho em grupo: 55%.', secs: 1.5, read: [55], want: { amarelo: 'on', vermelho: 'off' }, house: { sky: 'dia', person: 'sala' } },
      { say: 'Virou festa: 90%.', secs: 1.5, read: [90], want: { amarelo: 'off', vermelho: 'on' }, house: { sky: 'dia', person: 'sala' } },
      { say: 'Baixaram a voz: 50%.', secs: 1.4, read: [50], want: { amarelo: 'on', vermelho: 'off' }, house: { sky: 'dia', person: 'sala' } },
      { say: 'Silêncio de novo: 10%.', secs: 1.4, read: [10], want: { amarelo: 'off', vermelho: 'off' }, house: { sky: 'dia', person: 'sala' } },
    ],
    hints: [
      'São três faixas, e dois limites separam três faixas.',
      '40% dá leitura perto de 708, e 70% dá perto de 856.',
      'Vermelho se leitura > 856. Amarelo se leitura > 708 e não for vermelho.',
    ],
    language: { best: 'python', why: 'Dar nome a cada faixa evita acender as duas luzes juntas.' },
    study: 'analogico',
    solution: {
      cpp: `void setup() {
  pinMode(11, OUTPUT);
  pinMode(12, OUTPUT);
}

void loop() {
  int barulho = analogRead(A0);
  bool alto = barulho > 856;
  bool medio = barulho > 708 && !alto;
  digitalWrite(11, alto ? HIGH : LOW);
  digitalWrite(12, medio ? HIGH : LOW);
  delay(50);
}`,
      python: `def setup():
    pinMode(11, OUTPUT)
    pinMode(12, OUTPUT)

def loop():
    barulho = analogRead(A0)
    alto = barulho > 856
    medio = barulho > 708 and not alto
    digitalWrite(11, HIGH if alto else LOW)
    digitalWrite(12, HIGH if medio else LOW)
    delay(50)`,
    },
  },
  {
    id: 'casa-rega-tonel',
    title: 'Rega com água da chuva',
    level: 'medio',
    summary: 'Rega a horta, mas só se houver água no tonel.',
    brief: 'A bomba da horta puxa do tonel. No mês seco ela ligou com o tonel vazio, rodou a noite inteira sem água e queimou.',
    goal: 'O irrigador liga com a terra abaixo de 35% e o tonel acima de 20%. Com o tonel vazio, ele não liga de jeito nenhum.',
    sensors: [
      { ask: 'Como saber se a horta tem sede?', part: 'solo', options: ['chuva', 'solo', 'luz'], spots: ['horta'], why: 'Junto das raízes, ele mede o que as plantas sentem.' },
      { ask: 'Como saber se há água para bombear?', part: 'agua', options: ['agua', 'presenca', 'temp'], spots: ['cisterna'], why: 'Mergulhado no tonel, ele protege a bomba de rodar a seco.' },
    ],
    outputs: [{ part: 'rele', device: 'irrigador', label: 'Irrigador' }],
    phases: [
      { say: 'Terra úmida, tonel cheio.', secs: 1.2, read: [65, 80], want: { rele: 'off' }, house: { sky: 'dia', barrel: 0.8 } },
      { say: 'Terra seca: 15%.', secs: 1.6, read: [15, 80], want: { rele: 'on' }, house: { sky: 'dia', barrel: 0.8, dryGarden: true } },
      { say: 'O tonel acaba: 5%.', secs: 1.6, read: [18, 5], want: { rele: 'off' }, house: { sky: 'dia', barrel: 0.05, dryGarden: true } },
      { say: 'Choveu e o tonel encheu.', secs: 1.6, read: [22, 70], want: { rele: 'on' }, house: { sky: 'dia', barrel: 0.7, dryGarden: true } },
      { say: 'Horta regada.', secs: 1.4, read: [65, 55], want: { rele: 'off' }, house: { sky: 'dia', barrel: 0.55 } },
    ],
    hints: [
      'Uma condição pede água. A outra dá permissão.',
      'Terra seca lê acima de 465 em A0. Tonel com 20% lê perto de 298 em A1.',
      'Relé em LOW só se solo > 465 E tonel > 298.',
    ],
    language: { best: 'cpp', why: 'Condição de segurança com && é o que você vai ver em máquinas reais.' },
    study: 'casa',
    solution: {
      cpp: `void setup() {
  pinMode(7, OUTPUT);
  digitalWrite(7, HIGH);
}

void loop() {
  bool sede = analogRead(A0) > 465;
  bool temAgua = analogRead(A1) > 298;
  digitalWrite(7, sede && temAgua ? LOW : HIGH);
  delay(50);
}`,
      python: `def setup():
    pinMode(7, OUTPUT)
    digitalWrite(7, HIGH)

def loop():
    sede = analogRead(A0) > 465
    tem_agua = analogRead(A1) > 298
    digitalWrite(7, LOW if sede and tem_agua else HIGH)
    delay(50)`,
    },
  },
  {
    id: 'casa-portao-botao',
    title: 'Portão de um botão só',
    level: 'medio',
    summary: 'Um aperto abre e o próximo fecha.',
    brief: 'Perdi o controle do portão. Queria um botão simples na entrada: apertou, abriu; apertou de novo, fechou.',
    goal: 'Cada aperto troca o portão entre aberto (90°) e fechado (0°). Segurar o botão conta como um aperto só.',
    sensors: [
      { ask: 'Como você vai dar a ordem?', part: 'botao', options: ['botao', 'luz', 'chuva'], spots: ['garagem'], why: 'Na moldura do portão, ele fica ao alcance de quem chega.' },
    ],
    outputs: [{ part: 'servo', device: 'portao', label: 'Portão' }],
    phases: [
      { say: 'Portão fechado.', secs: 1.2, read: [false], want: { servo: [0, 12] }, house: { sky: 'dia' } },
      { say: 'Você aperta.', secs: 0.8, settle: 0.4, read: [true], want: { servo: [78, 102] }, house: { sky: 'dia', person: 'garagem' } },
      { say: 'Solta, e ele continua aberto.', secs: 1.5, settle: 0.1, read: [false], want: { servo: [78, 102] }, house: { sky: 'dia', person: 'garagem' } },
      { say: 'Aperta de novo e segura.', secs: 1.6, settle: 0.4, read: [true], want: { servo: [0, 12] }, house: { sky: 'dia', person: 'garagem' } },
      { say: 'Solta, e ele fica fechado.', secs: 1.3, settle: 0.1, read: [false], want: { servo: [0, 12] }, house: { sky: 'dia' } },
    ],
    hints: [
      'O programa precisa lembrar se o portão está aberto. Use uma variável para isso.',
      'Troque só no instante em que o botão passa de solto (HIGH) para apertado (LOW).',
      'Se antes era HIGH e agora é LOW: aberto = !aberto. No fim do loop, antes = agora.',
    ],
    language: { best: 'cpp', why: 'Comparar o agora com o antes é a base de todo botão bem feito.' },
    study: 'memoria',
    solution: {
      cpp: `#include <Servo.h>

Servo portao;
bool aberto = false;
int antes = HIGH;

void setup() {
  pinMode(2, INPUT);
  portao.attach(9);
  portao.write(0);
}

void loop() {
  int botao = digitalRead(2);
  if (botao == LOW && antes == HIGH) aberto = !aberto;
  antes = botao;
  portao.write(aberto ? 90 : 0);
  delay(30);
}`,
      python: `portao = Servo(9)
aberto = False
antes = HIGH

def setup():
    pinMode(2, INPUT)
    portao.write(0)

def loop():
    global aberto, antes
    botao = digitalRead(2)
    if botao == LOW and antes == HIGH:
        aberto = not aberto
    antes = botao
    portao.write(90 if aberto else 0)
    delay(30)`,
    },
  },
  {
    id: 'casa-cafe-botao',
    title: 'Café na dose certa',
    level: 'medio',
    summary: 'Um toque liga a cafeteira pelo tempo exato.',
    brief: 'Minha cafeteira não desliga sozinha. Já fui trabalhar duas vezes com ela ligada, e a jarra trincou.',
    goal: 'Um aperto liga a cafeteira por 3 segundos (na vida real seriam minutos). Depois ela desliga, mesmo que ninguém volte.',
    sensors: [
      { ask: 'Como pedir o café?', part: 'botao', options: ['temp', 'botao', 'gas'], spots: ['cozinha'], why: 'Na parede da cozinha, ao lado da cafeteira.' },
    ],
    outputs: [{ part: 'rele', device: 'cafeteira', label: 'Cafeteira' }],
    phases: [
      { say: 'Cafeteira desligada.', secs: 1.2, read: [false], want: { rele: 'off' }, house: { sky: 'dia', person: 'cozinha' } },
      { say: 'Você aperta e solta logo.', secs: 0.6, settle: 0.2, read: [true], want: { rele: 'on' }, house: { sky: 'dia', person: 'cozinha' } },
      { say: 'O café vai passando.', secs: 2, settle: 0.1, read: [false], want: { rele: 'on' }, house: { sky: 'dia' } },
      { say: 'Pronto: ela desliga sozinha.', secs: 2, settle: 1.3, read: [false], want: { rele: 'off' }, house: { sky: 'dia' } },
      { say: 'Mais um café.', secs: 0.6, settle: 0.2, read: [true], want: { rele: 'on' }, house: { sky: 'dia', person: 'cozinha' } },
    ],
    hints: [
      'O botão dá a partida. Quem desliga é o tempo.',
      'Ao apertar (LOW), guarde millis() em uma variável chamada inicio.',
      'Enquanto agora - inicio < 3000, relé em LOW. Depois, HIGH.',
    ],
    language: { best: 'python', why: 'Um temporizador cabe em poucas linhas.' },
    study: 'memoria',
    solution: {
      cpp: `long inicio = -3000;

void setup() {
  pinMode(2, INPUT);
  pinMode(7, OUTPUT);
  digitalWrite(7, HIGH);
}

void loop() {
  long agora = millis();
  if (digitalRead(2) == LOW) inicio = agora;
  digitalWrite(7, agora - inicio < 3000 ? LOW : HIGH);
  delay(30);
}`,
      python: `inicio = -3000

def setup():
    pinMode(2, INPUT)
    pinMode(7, OUTPUT)
    digitalWrite(7, HIGH)

def loop():
    global inicio
    agora = millis()
    if digitalRead(2) == LOW:
        inicio = agora
    digitalWrite(7, LOW if agora - inicio < 3000 else HIGH)
    delay(30)`,
    },
  },
  {
    id: 'casa-bicicleta-esbarrao',
    title: 'Esbarrão não é roubo',
    level: 'medio',
    summary: 'O alarme da bicicleta ignora um tranco rápido.',
    brief: 'O alarme da bicicleta funciona bem demais. O cachorro encosta e ele dispara. Os vizinhos já nem olham.',
    goal: 'O alarme só toca se a bicicleta ficar tombada por mais de 1 segundo. Ele para quando ela volta a ficar em pé.',
    sensors: [
      { ask: 'Como sentir a bicicleta tombar?', part: 'inclina', options: ['inclina', 'som', 'temp'], spots: ['bici'], why: 'Preso no quadro, ele acompanha a posição da bicicleta.' },
    ],
    outputs: [{ part: 'buzzer', device: 'sirene', label: 'Alarme' }],
    phases: [
      { say: 'Bicicleta em pé na garagem.', secs: 1.2, read: [false], want: { buzzer: 'off' }, house: { sky: 'dia', car: 0 } },
      { say: 'O cachorro esbarra.', secs: 0.6, settle: 0.1, read: [true], want: { buzzer: 'off' }, house: { sky: 'dia', car: 0, bikeDown: true, dog: 'acordado' } },
      { say: 'Ela volta ao lugar.', secs: 1.3, settle: 0.1, read: [false], want: { buzzer: 'off' }, house: { sky: 'dia', car: 0, dog: 'acordado' } },
      { say: 'Alguém a deita para levar.', secs: 0.9, settle: 0.1, read: [true], want: { buzzer: 'off' }, house: { sky: 'noite', car: 0, bikeDown: true, person: 'garagem' } },
      { say: 'Passou de 1 segundo!', secs: 1.4, settle: 0.4, read: [true], want: { buzzer: 'on' }, house: { sky: 'noite', car: 0, bikeDown: true, person: 'garagem' } },
      { say: 'A pessoa solta e foge.', secs: 1.3, settle: 0.3, read: [false], want: { buzzer: 'off' }, house: { sky: 'noite', car: 0 } },
    ],
    hints: [
      'Meça há quanto tempo ela está tombada, em vez de olhar só o agora.',
      'Enquanto ela estiver em pé, guarde millis() a cada volta.',
      'Se agora - emPe > 1000, toque o alarme. Em pé, essa conta volta a zero.',
    ],
    language: { best: 'cpp', why: 'Filtrar um sinal rápido demais tem nome na eletrônica: debounce.' },
    study: 'memoria',
    solution: {
      cpp: `long emPe = 0;

void setup() {
  pinMode(2, INPUT);
  pinMode(8, OUTPUT);
}

void loop() {
  long agora = millis();
  if (digitalRead(2) == HIGH) emPe = agora;
  if (agora - emPe > 1000) tone(8, 2600);
  else noTone(8);
  delay(30);
}`,
      python: `em_pe = 0

def setup():
    pinMode(2, INPUT)
    pinMode(8, OUTPUT)

def loop():
    global em_pe
    agora = millis()
    if digitalRead(2) == HIGH:
        em_pe = agora
    if agora - em_pe > 1000:
        tone(8, 2600)
    else:
        noTone(8)
    delay(30)`,
    },
  },
  {
    id: 'casa-calha-regulada',
    title: 'Calha com três posições',
    level: 'medio',
    summary: 'Abre pouco na garoa e tudo na tempestade.',
    brief: 'Na garoa a água da calha vem limpa e devagar. Na tempestade ela jorra e espirra para todo lado se a passagem não abrir inteira.',
    goal: 'Seco: passagem fechada (0°). Garoa: metade (45°). Chuva forte: toda aberta (90°).',
    sensors: [
      { ask: 'Como medir a força da chuva?', part: 'chuva', options: ['agua', 'som', 'chuva'], spots: ['telhado', 'varal'], why: 'Quanto mais água cai na placa, mais a leitura muda. Ela diz se chove e também quanto.' },
    ],
    outputs: [{ part: 'servo', device: 'calha', label: 'Passagem da calha' }],
    phases: [
      { say: 'Céu limpo.', secs: 1.2, read: [0], want: { servo: [0, 10] }, house: { sky: 'dia', barrel: 0.2 } },
      { say: 'Garoa: 25%.', secs: 1.5, read: [25], want: { servo: [35, 55] }, house: { sky: 'chuva', barrel: 0.35 } },
      { say: 'Tempestade: 85%.', secs: 1.6, read: [85], want: { servo: [80, 100] }, house: { sky: 'chuva', barrel: 0.8, wind: true } },
      { say: 'Volta a garoar: 30%.', secs: 1.5, read: [30], want: { servo: [35, 55] }, house: { sky: 'chuva', barrel: 0.9 } },
      { say: 'Parou e secou.', secs: 1.4, read: [0], want: { servo: [0, 10] }, house: { sky: 'dia', barrel: 0.9 } },
    ],
    hints: [
      'São três posições. Dois limites bastam para separá-las.',
      'Seca lê perto de 1003, garoa perto de 800 e tempestade perto de 350.',
      'Acima de 900, 0°. Senão, acima de 600, 45°. Senão, 90°.',
    ],
    language: { best: 'python', why: 'A ordem das perguntas importa, e if, elif e else deixam isso claro.' },
    study: 'motores',
    solution: {
      cpp: `#include <Servo.h>

Servo passagem;

void setup() {
  passagem.attach(9);
  passagem.write(0);
}

void loop() {
  int placa = analogRead(A0);
  if (placa > 900) passagem.write(0);
  else if (placa > 600) passagem.write(45);
  else passagem.write(90);
  delay(50);
}`,
      python: `passagem = Servo(9)

def setup():
    passagem.write(0)

def loop():
    placa = analogRead(A0)
    if placa > 900:
        passagem.write(0)
    elif placa > 600:
        passagem.write(45)
    else:
        passagem.write(90)
    delay(50)`,
    },
  },
  {
    id: 'casa-registro',
    title: 'Vazamento que fecha o registro',
    level: 'medio',
    summary: 'Corta a água na hora e só volta quando você manda.',
    brief: 'O cano estourou enquanto eu trabalhava. Um alarme não ajudaria, porque não havia ninguém para ouvir. A casa precisava fechar a água sozinha.',
    goal: 'Com água no piso, o registro fecha e o alarme toca. O registro continua fechado mesmo com o piso seco, até alguém apertar o botão.',
    sensors: [
      { ask: 'Como descobrir o vazamento?', part: 'chuva', options: ['chuva', 'luz', 'som'], spots: ['pia'], why: 'No piso do armário ele molha no começo do vazamento.' },
      { ask: 'Como avisar que o conserto foi feito?', part: 'botao', options: ['presenca', 'botao', 'temp'], spots: ['cozinha'], why: 'Só uma pessoa sabe se o cano foi consertado. Por isso um botão, e não um sensor.' },
    ],
    outputs: [
      { part: 'rele', device: 'registro', label: 'Fecha o registro' },
      { part: 'buzzer', device: 'sirene', label: 'Alarme' },
    ],
    phases: [
      { say: 'Tudo seco, com água na torneira.', secs: 1.2, read: [0, false], want: { rele: 'off', buzzer: 'off' }, house: { sky: 'dia' } },
      { say: 'O cano estoura!', secs: 1.6, settle: 0.4, read: [80, false], want: { rele: 'on', buzzer: 'on' }, house: { sky: 'dia', leak: 1 } },
      { say: 'O piso seca, sem ninguém em casa.', secs: 1.5, read: [0, false], want: { rele: 'on', buzzer: 'off' }, house: { sky: 'dia' } },
      { say: 'Consertou e apertou o botão.', secs: 0.8, settle: 0.3, read: [0, true], want: { rele: 'off', buzzer: 'off' }, house: { sky: 'dia', person: 'cozinha' } },
      { say: 'A água voltou.', secs: 1.3, settle: 0.1, read: [0, false], want: { rele: 'off', buzzer: 'off' }, house: { sky: 'dia', person: 'cozinha' } },
    ],
    hints: [
      'O alarme segue o piso molhado. O registro tem memória.',
      'Use uma variável fechado. A água a torna verdadeira e só o botão a torna falsa.',
      'Se placa < 800, fechado = true. Senão, se o botão for LOW, fechado = false.',
    ],
    language: { best: 'cpp', why: 'Falha que trava até alguém liberar é regra em segurança de máquinas.' },
    study: 'memoria',
    solution: {
      cpp: `bool fechado = false;

void setup() {
  pinMode(3, INPUT);
  pinMode(7, OUTPUT);
  pinMode(8, OUTPUT);
  digitalWrite(7, HIGH);
}

void loop() {
  bool molhado = analogRead(A0) < 800;
  if (molhado) {
    fechado = true;
    tone(8, 3000);
  } else {
    noTone(8);
    if (digitalRead(3) == LOW) fechado = false;
  }
  digitalWrite(7, fechado ? LOW : HIGH);
  delay(30);
}`,
      python: `fechado = False

def setup():
    pinMode(3, INPUT)
    pinMode(7, OUTPUT)
    pinMode(8, OUTPUT)
    digitalWrite(7, HIGH)

def loop():
    global fechado
    molhado = analogRead(A0) < 800
    if molhado:
        fechado = True
        tone(8, 3000)
    else:
        noTone(8)
        if digitalRead(3) == LOW:
            fechado = False
    digitalWrite(7, LOW if fechado else HIGH)
    delay(30)`,
    },
  },
];
