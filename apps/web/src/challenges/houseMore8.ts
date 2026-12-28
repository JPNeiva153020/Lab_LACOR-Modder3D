import type { Challenge } from './types.js';

/** Quarta leva, nível difícil: ritmo, ordem, contagem, tempo acumulado e comparação com o passado. */
export const HOUSE_CHALLENGES_8: Challenge[] = [
  {
    id: 'casa-hora-tela',
    title: 'Hora da tela',
    level: 'dificil',
    summary: 'Soma o tempo de TV, avisa e depois desliga.',
    brief: 'O combinado é uma hora de TV por dia. Meu filho desliga, volta, desliga de novo, e no fim ninguém sabe quanto foi.',
    goal: 'Some só o tempo com a TV ligada. Com 3 segundos, o LED amarelo avisa. Com 4,5 segundos, a tomada desliga. O botão dos pais zera a conta.',
    sensors: [
      { ask: 'Como saber quando a TV está ligada de verdade?', part: 'corrente', options: ['corrente', 'presenca', 'som'], spots: ['tomada'], why: 'A corrente só passa com a TV ligada. Gente na sala não quer dizer TV ligada.' },
      { ask: 'Como os pais liberam mais tempo?', part: 'botao', options: ['temp', 'botao', 'luz'], spots: ['quarto'], why: 'No quarto dos pais, longe do sofá.' },
    ],
    outputs: [
      { part: 'amarelo', device: 'luzAviso', label: 'Está acabando' },
      { part: 'rele', device: 'tomada', label: 'Tomada da TV' },
    ],
    phases: [
      { say: 'TV desligada.', secs: 1.2, read: [0, false], want: { amarelo: 'off', rele: 'on' }, house: { sky: 'dia' } },
      { say: 'Liga a TV.', secs: 1.6, settle: 0.1, read: [1.4, false], want: { amarelo: 'off', rele: 'on' }, house: { sky: 'dia', person: 'sala', tv: true } },
      { say: 'Desliga para lanchar: a conta para.', secs: 1.5, settle: 0.1, read: [0, false], want: { amarelo: 'off', rele: 'on' }, house: { sky: 'dia', person: 'cozinha' } },
      { say: 'Liga de novo.', secs: 1.1, settle: 0.1, read: [1.4, false], want: { amarelo: 'off', rele: 'on' }, house: { sky: 'dia', person: 'sala', tv: true } },
      { say: 'Passou de 3 segundos somados.', secs: 1.4, settle: 0.6, read: [1.4, false], want: { amarelo: 'on', rele: 'on' }, house: { sky: 'dia', person: 'sala', tv: true } },
      { say: 'Acabou: a tomada desliga.', secs: 1.3, settle: 0.7, read: [1.4, false], want: { rele: 'off' }, house: { sky: 'dia', person: 'sala', tv: true } },
      { say: 'Insistir no controle não adianta.', secs: 1.2, settle: 0.1, read: [0, false], want: { rele: 'off' }, house: { sky: 'dia', person: 'sala', tv: true } },
      { say: 'Os pais apertam o botão.', secs: 0.8, settle: 0.3, read: [0, true], want: { amarelo: 'off', rele: 'on' }, house: { sky: 'dia', person: 'quarto' } },
      { say: 'Mais um pouco de TV.', secs: 1.4, settle: 0.1, read: [1.4, false], want: { amarelo: 'off', rele: 'on' }, house: { sky: 'dia', person: 'sala', tv: true } },
    ],
    hints: [
      'Um cronômetro comum contaria também o lanche. Este só anda com a TV ligada.',
      'A cada volta do loop, veja quanto tempo passou desde a volta anterior. Some isso só se a corrente for maior que 531.',
      'usado = usado + (agora - antes). Amarelo com usado > 3000. Tomada ligada só com usado < 4500.',
    ],
    language: { best: 'cpp', why: 'Somar pedaços de tempo é como funciona o horímetro de um trator.' },
    study: 'memoria',
    solution: {
      cpp: `long usado = 0;
long antes = 0;

void setup() {
  pinMode(3, INPUT);
  pinMode(7, OUTPUT);
  pinMode(12, OUTPUT);
  digitalWrite(7, LOW);
}

void loop() {
  long agora = millis();
  if (analogRead(A0) > 531) usado = usado + (agora - antes);
  antes = agora;
  if (digitalRead(3) == LOW) usado = 0;
  digitalWrite(12, usado > 3000 ? HIGH : LOW);
  digitalWrite(7, usado < 4500 ? LOW : HIGH);
  delay(20);
}`,
      python: `usado = 0
antes = 0

def setup():
    pinMode(3, INPUT)
    pinMode(7, OUTPUT)
    pinMode(12, OUTPUT)
    digitalWrite(7, LOW)

def loop():
    global usado, antes
    agora = millis()
    if analogRead(A0) > 531:
        usado = usado + (agora - antes)
    antes = agora
    if digitalRead(3) == LOW:
        usado = 0
    digitalWrite(12, HIGH if usado > 3000 else LOW)
    digitalWrite(7, LOW if usado < 4500 else HIGH)
    delay(20)`,
    },
  },
  {
    id: 'casa-batida-secreta',
    title: 'Batida secreta',
    level: 'dificil',
    summary: 'A porta reconhece o ritmo de quem é da casa.',
    brief: 'Meus filhos perdem a chave toda semana. Eles têm um jeito só deles de bater: uma batida, uma pausa, outra batida.',
    goal: 'Duas batidas com pausa entre 0,8 e 2 segundos abrem a porta (90°) por 3 segundos. Batidas rápidas ou lentas demais não abrem.',
    sensors: [
      { ask: 'Como ouvir a batida na porta?', part: 'vibra', options: ['luz', 'toque', 'vibra'], spots: ['porta'], why: 'Preso no batente, ele sente a pancada na madeira e ignora as conversas da rua.' },
    ],
    outputs: [{ part: 'servo', device: 'fechadura', label: 'Fechadura' }],
    phases: [
      { say: 'Porta trancada.', secs: 1, read: [false], want: { servo: [0, 12] }, house: { sky: 'dia' } },
      { say: 'Um vendedor bate.', secs: 0.3, settle: 0.05, read: [true], want: { servo: [0, 12] }, house: { sky: 'dia', person: 'porta' } },
      { say: 'Pausa curta.', secs: 0.3, settle: 0.05, read: [false], want: { servo: [0, 12] }, house: { sky: 'dia', person: 'porta' } },
      { say: 'Bate de novo, com pressa.', secs: 0.3, settle: 0.05, read: [true], want: { servo: [0, 12] }, house: { sky: 'dia', person: 'porta' } },
      { say: 'Não abriu, e ele desiste.', secs: 2.3, settle: 0.05, read: [false], want: { servo: [0, 12] }, house: { sky: 'dia' } },
      { say: 'Seu filho bate uma vez.', secs: 0.3, settle: 0.05, read: [true], want: { servo: [0, 12] }, house: { sky: 'dia', person: 'porta' } },
      { say: 'Conta até um.', secs: 0.9, settle: 0.05, read: [false], want: { servo: [0, 12] }, house: { sky: 'dia', person: 'porta' } },
      { say: 'Bate a segunda vez.', secs: 0.3, settle: 0.08, read: [true], want: {}, house: { sky: 'dia', person: 'porta' } },
      { say: 'Abriu!', secs: 1.8, settle: 0.3, read: [false], want: { servo: [78, 102] }, house: { sky: 'dia', person: 'porta' } },
      { say: 'Trancou sozinha.', secs: 2.2, settle: 1.3, read: [false], want: { servo: [0, 12] }, house: { sky: 'dia' } },
    ],
    hints: [
      'O segredo está no tempo entre uma batida e a outra.',
      'Marque millis() no começo de cada batida, quando a leitura passa de LOW para HIGH.',
      'pausa = agora - ultima. Se pausa > 800 e pausa < 2000, guarde abriu = agora. Depois atualize ultima.',
    ],
    language: { best: 'cpp', why: 'Reconhecer um padrão no tempo é o primeiro passo para código Morse e controle remoto.' },
    study: 'memoria',
    solution: {
      cpp: `#include <Servo.h>

Servo trava;
int antes = LOW;
long ultima = -5000;
long abriu = -3000;

void setup() {
  pinMode(2, INPUT);
  trava.attach(9);
  trava.write(0);
}

void loop() {
  long agora = millis();
  int batida = digitalRead(2);
  if (batida == HIGH && antes == LOW) {
    long pausa = agora - ultima;
    if (pausa > 800 && pausa < 2000) abriu = agora;
    ultima = agora;
  }
  antes = batida;
  trava.write(agora - abriu < 3000 ? 90 : 0);
  delay(10);
}`,
      python: `trava = Servo(9)
antes = LOW
ultima = -5000
abriu = -3000

def setup():
    pinMode(2, INPUT)
    trava.write(0)

def loop():
    global antes, ultima, abriu
    agora = millis()
    batida = digitalRead(2)
    if batida == HIGH and antes == LOW:
        pausa = agora - ultima
        if pausa > 800 and pausa < 2000:
            abriu = agora
        ultima = agora
    antes = batida
    trava.write(90 if agora - abriu < 3000 else 0)
    delay(10)`,
    },
  },
  {
    id: 'casa-rega-alternada',
    title: 'Rega noite sim, noite não',
    level: 'dificil',
    summary: 'Conta as noites sem usar relógio nem internet.',
    brief: 'O alecrim gosta de água um dia sim, outro não. O temporizador da loja só sabe fazer todo dia.',
    goal: 'Ao anoitecer, regue por 2 segundos. Na noite seguinte, não regue. Na outra, regue de novo.',
    sensors: [
      { ask: 'Como contar os dias sem relógio?', part: 'luz', options: ['temp', 'luz', 'solo'], spots: ['janela', 'telhado', 'varal'], why: 'Cada pôr do sol é um dia a mais. O sensor de luz vira calendário.' },
    ],
    outputs: [{ part: 'rele', device: 'irrigador', label: 'Irrigador' }],
    phases: [
      { say: 'Primeiro dia.', secs: 1.2, read: [85], want: { rele: 'off' }, house: { sky: 'dia' } },
      { say: 'Primeira noite: rega.', secs: 1.6, settle: 0.3, read: [3], want: { rele: 'on' }, house: { sky: 'noite' } },
      { say: 'Regou o bastante.', secs: 1.6, settle: 0.8, read: [3], want: { rele: 'off' }, house: { sky: 'noite' } },
      { say: 'Segundo dia.', secs: 1.2, read: [85], want: { rele: 'off' }, house: { sky: 'dia' } },
      { say: 'Segunda noite: descanso.', secs: 1.8, settle: 0.1, read: [3], want: { rele: 'off' }, house: { sky: 'noite' } },
      { say: 'Terceiro dia.', secs: 1.2, read: [85], want: { rele: 'off' }, house: { sky: 'dia' } },
      { say: 'Terceira noite: rega de novo.', secs: 1.6, settle: 0.3, read: [3], want: { rele: 'on' }, house: { sky: 'noite' } },
    ],
    hints: [
      'Você não precisa saber que horas são, só contar quantas vezes anoiteceu.',
      'Conte na passagem do claro para o escuro, e guarde millis() nesse instante.',
      'noites % 2 == 1 vale nas noites ímpares. Regue só nelas, enquanto agora - inicio < 2000.',
    ],
    language: { best: 'python', why: 'O resto da divisão (%) é um truque que serve para tudo que se alterna.' },
    study: 'memoria',
    solution: {
      cpp: `int noites = 0;
bool antes = false;
long inicio = 0;

void setup() {
  pinMode(7, OUTPUT);
  digitalWrite(7, HIGH);
}

void loop() {
  long agora = millis();
  bool escuro = analogRead(A0) > 600;
  if (escuro && !antes) {
    noites = noites + 1;
    inicio = agora;
  }
  antes = escuro;
  bool regar = noites % 2 == 1 && agora - inicio < 2000;
  digitalWrite(7, regar ? LOW : HIGH);
  delay(30);
}`,
      python: `noites = 0
antes = False
inicio = 0

def setup():
    pinMode(7, OUTPUT)
    digitalWrite(7, HIGH)

def loop():
    global noites, antes, inicio
    agora = millis()
    escuro = analogRead(A0) > 600
    if escuro and not antes:
        noites = noites + 1
        inicio = agora
    antes = escuro
    regar = noites % 2 == 1 and agora - inicio < 2000
    digitalWrite(7, LOW if regar else HIGH)
    delay(30)`,
    },
  },
  {
    id: 'casa-choro-escala',
    title: 'Choro que chama aos poucos',
    level: 'dificil',
    summary: 'Primeiro uma luz. Se o choro continua, o travesseiro treme.',
    brief: 'Às vezes o bebê resmunga e volta a dormir. Outras vezes chora de verdade. Não quero acordar à toa, nem deixar de acordar.',
    goal: 'Depois de 1 segundo de choro, o abajur acende. Depois de 3 segundos, o travesseiro também treme. Um respiro curto não zera. Com 1 segundo de silêncio, tudo desliga.',
    sensors: [
      { ask: 'Como ouvir o bebê?', part: 'som', options: ['som', 'presenca', 'ar'], spots: ['quarto'], why: 'No quarto, perto do berço. Bebê que dorme também se mexe, e o choro é som.' },
    ],
    outputs: [
      { part: 'branco', device: 'luzCama', label: 'Abajur' },
      { part: 'tremor', device: 'tremor', label: 'Travesseiro' },
    ],
    phases: [
      { say: 'O bebê dorme.', secs: 1.2, read: [5], want: { branco: 'off', tremor: 'off' }, house: { sky: 'noite', baby: 'dorme', person: 'quarto' } },
      { say: 'Um resmungo.', secs: 0.5, settle: 0.1, read: [85], want: { branco: 'off', tremor: 'off' }, house: { sky: 'noite', baby: 'chora' } },
      { say: 'Voltou a dormir.', secs: 1.6, settle: 0.1, read: [5], want: { branco: 'off', tremor: 'off' }, house: { sky: 'noite', baby: 'dorme' } },
      { say: 'Começa a chorar.', secs: 0.8, settle: 0.1, read: [85], want: { branco: 'off', tremor: 'off' }, house: { sky: 'noite', baby: 'chora' } },
      { say: 'Continua chorando.', secs: 1.6, settle: 0.5, read: [85], want: { branco: 'on', tremor: 'off' }, house: { sky: 'noite', baby: 'chora' } },
      { say: 'Não vai parar sozinho.', secs: 1.6, settle: 0.9, read: [90], want: { branco: 'on', tremor: 'on' }, house: { sky: 'noite', baby: 'chora' } },
      { say: 'Para um instante e respira.', secs: 0.6, settle: 0.1, read: [10], want: { branco: 'on', tremor: 'on' }, house: { sky: 'noite', baby: 'chora' } },
      { say: 'Colo resolve tudo.', secs: 1.8, settle: 0.8, read: [5], want: { branco: 'off', tremor: 'off' }, house: { sky: 'noite', baby: 'dorme', person: 'quarto' } },
    ],
    hints: [
      'Guarde dois instantes: quando o choro começou e quando você ouviu som pela última vez.',
      'O silêncio só vale depois de 1000 ms sem som. A duração do choro é ultimo - inicio.',
      'Abajur com duração > 1000 e travesseiro com duração > 3000. Os dois só enquanto chorando for verdadeiro.',
    ],
    language: { best: 'cpp', why: 'Aviso que aumenta aos poucos é usado em hospital e em avião.' },
    study: 'memoria',
    solution: {
      cpp: `bool chorando = false;
long inicio = 0;
long ultimo = 0;

void setup() {
  pinMode(6, OUTPUT);
  pinMode(13, OUTPUT);
}

void loop() {
  long agora = millis();
  if (analogRead(A0) > 806) {
    if (!chorando) {
      chorando = true;
      inicio = agora;
    }
    ultimo = agora;
  }
  if (chorando && agora - ultimo > 1000) chorando = false;
  long duracao = ultimo - inicio;
  digitalWrite(6, chorando && duracao > 1000 ? HIGH : LOW);
  digitalWrite(13, chorando && duracao > 3000 ? HIGH : LOW);
  delay(20);
}`,
      python: `chorando = False
inicio = 0
ultimo = 0

def setup():
    pinMode(6, OUTPUT)
    pinMode(13, OUTPUT)

def loop():
    global chorando, inicio, ultimo
    agora = millis()
    if analogRead(A0) > 806:
        if not chorando:
            chorando = True
            inicio = agora
        ultimo = agora
    if chorando and agora - ultimo > 1000:
        chorando = False
    duracao = ultimo - inicio
    digitalWrite(6, HIGH if chorando and duracao > 1000 else LOW)
    digitalWrite(13, HIGH if chorando and duracao > 3000 else LOW)
    delay(20)`,
    },
  },
  {
    id: 'casa-disjuntor',
    title: 'Disjuntor que sabe esperar',
    level: 'dificil',
    summary: 'Tolera um pico rápido e corta na hora em um curto.',
    brief: 'Toda vez que a geladeira liga, meu disjuntor eletrônico desarma. Ela puxa muito por um instante e já normaliza. Mas em um curto ele não pode esperar nada.',
    goal: 'Acima de 4,5 A, corte na hora. Acima de 3 A, corte só depois de 1,5 segundo. Depois do corte, o LED vermelho acende e só o botão religa.',
    sensors: [
      { ask: 'Como medir o quanto a casa está puxando?', part: 'corrente', options: ['temp', 'corrente', 'luz'], spots: ['quadro'], why: 'No quadro passa a corrente da casa toda. O calor do fio só apareceria tarde demais.' },
      { ask: 'Como religar?', part: 'botao', options: ['botao', 'presenca', 'som'], spots: ['parede', 'quarto', 'cozinha'], why: 'Religar é decisão de gente, depois de olhar o que houve.' },
    ],
    outputs: [
      { part: 'rele', device: 'disjuntor', label: 'Corte da energia' },
      { part: 'vermelho', device: 'luzPorta', label: 'Energia cortada' },
    ],
    phases: [
      { say: 'Consumo normal: 1,5 A.', secs: 1.2, read: [1.5, false], want: { rele: 'off', vermelho: 'off' }, house: { sky: 'dia' } },
      { say: 'A geladeira parte: 3,6 A.', secs: 0.8, settle: 0.1, read: [3.6, false], want: { rele: 'off', vermelho: 'off' }, house: { sky: 'dia' } },
      { say: 'Normalizou.', secs: 1.2, settle: 0.1, read: [1.8, false], want: { rele: 'off', vermelho: 'off' }, house: { sky: 'dia' } },
      { say: 'Ferro, forno e secador: 3,6 A.', secs: 1.2, settle: 0.1, read: [3.6, false], want: { rele: 'off', vermelho: 'off' }, house: { sky: 'dia', person: 'cozinha' } },
      { say: 'Ninguém desliga, e o fio esquenta.', secs: 1.3, settle: 0.6, read: [3.6, false], want: { rele: 'on', vermelho: 'on' }, house: { sky: 'dia', hotWire: true } },
      { say: 'Sem energia, nada consome.', secs: 1.2, settle: 0.1, read: [0, false], want: { rele: 'on', vermelho: 'on' }, house: { sky: 'dia' } },
      { say: 'Desliga o forno e religa no botão.', secs: 0.8, settle: 0.3, read: [0, true], want: { rele: 'off', vermelho: 'off' }, house: { sky: 'dia', person: 'sala' } },
      { say: 'Tudo voltou: 1,2 A.', secs: 1.2, settle: 0.1, read: [1.2, false], want: { rele: 'off', vermelho: 'off' }, house: { sky: 'dia' } },
      { say: 'Curto-circuito: 5 A!', secs: 1.2, settle: 0.15, read: [5, false], want: { rele: 'on', vermelho: 'on' }, house: { sky: 'dia', hotWire: true } },
    ],
    hints: [
      'São dois perigos diferentes: o muito forte, que não espera, e o médio, que só faz mal se durar.',
      '3 A dão leitura perto de 626, e 4,5 A dão perto de 682.',
      'Enquanto a leitura for menor que 626, guarde normal = agora. Corte se leitura > 682 ou se agora - normal > 1500.',
    ],
    language: { best: 'cpp', why: 'Os disjuntores de verdade seguem essa ideia, chamada curva de disparo.' },
    study: 'casa',
    solution: {
      cpp: `bool cortado = false;
long normal = 0;

void setup() {
  pinMode(3, INPUT);
  pinMode(7, OUTPUT);
  pinMode(11, OUTPUT);
  digitalWrite(7, HIGH);
}

void loop() {
  long agora = millis();
  int corrente = analogRead(A0);
  if (corrente < 626) normal = agora;
  if (corrente > 682 || agora - normal > 1500) cortado = true;
  else if (digitalRead(3) == LOW) cortado = false;
  digitalWrite(7, cortado ? LOW : HIGH);
  digitalWrite(11, cortado ? HIGH : LOW);
  delay(20);
}`,
      python: `cortado = False
normal = 0

def setup():
    pinMode(3, INPUT)
    pinMode(7, OUTPUT)
    pinMode(11, OUTPUT)
    digitalWrite(7, HIGH)

def loop():
    global cortado, normal
    agora = millis()
    corrente = analogRead(A0)
    if corrente < 626:
        normal = agora
    if corrente > 682 or agora - normal > 1500:
        cortado = True
    elif digitalRead(3) == LOW:
        cortado = False
    digitalWrite(7, LOW if cortado else HIGH)
    digitalWrite(11, HIGH if cortado else LOW)
    delay(20)`,
    },
  },
  {
    id: 'casa-horta-completa',
    title: 'Horta que pensa em tudo',
    level: 'dificil',
    summary: 'Junta terra, chuva e sol antes de abrir a água.',
    brief: 'Já fiz a horta que rega na terra seca. Aí ela regou ao meio-dia e queimou as folhas. Depois regou embaixo de chuva. Quero uma que faça certo.',
    goal: 'Comece a regar com a terra abaixo de 30% e pare acima de 50%. Nunca regue com sol nem com chuva: espere a hora certa.',
    sensors: [
      { ask: 'Como saber se a terra precisa de água?', part: 'solo', options: ['solo', 'agua', 'temp'], spots: ['horta'], why: 'Só a terra diz se as plantas têm sede.' },
      { ask: 'Como saber se já está chovendo?', part: 'chuva', options: ['som', 'chuva', 'vibra'], spots: ['varal', 'telhado'], why: 'A céu aberto, longe do irrigador, para ele não a molhar.' },
      { ask: 'Como fugir do sol forte?', part: 'luz', options: ['presenca', 'temp', 'luz'], spots: ['janela', 'varal', 'telhado'], why: 'A luz diz se o sol já baixou.' },
    ],
    outputs: [{ part: 'rele', device: 'irrigador', label: 'Irrigador' }],
    phases: [
      { say: 'Noite, terra úmida.', secs: 1.2, read: [60, 0, 3], want: { rele: 'off' }, house: { sky: 'noite' } },
      { say: 'Meio-dia, terra seca: espera.', secs: 1.5, read: [18, 0, 90], want: { rele: 'off' }, house: { sky: 'dia', dryGarden: true } },
      { say: 'Anoitece: agora sim.', secs: 1.5, read: [18, 0, 5], want: { rele: 'on' }, house: { sky: 'noite', dryGarden: true } },
      { say: 'Terra em 40%, ainda regando.', secs: 1.4, settle: 0.1, read: [40, 0, 5], want: { rele: 'on' }, house: { sky: 'noite' } },
      { say: 'Começa a chover: pausa.', secs: 1.5, read: [42, 70, 5], want: { rele: 'off' }, house: { sky: 'noite' } },
      { say: 'Parou de chover, e falta um pouco.', secs: 1.4, read: [43, 0, 5], want: { rele: 'on' }, house: { sky: 'noite' } },
      { say: 'Terra em 60%: chega.', secs: 1.4, read: [60, 0, 5], want: { rele: 'off' }, house: { sky: 'noite' } },
      { say: 'Baixou para 40%, e não precisa.', secs: 1.4, settle: 0.1, read: [40, 0, 5], want: { rele: 'off' }, house: { sky: 'noite' } },
    ],
    hints: [
      'Separe duas perguntas: “a horta precisa?” e “agora pode?”. A primeira tem memória.',
      'Precisa: vira verdadeiro acima de 481 (30%) e falso abaixo de 420 (50%). Pode: placa seca e pouca luz.',
      'Relé em LOW só com precisa E chuva > 800 E luz > 430.',
    ],
    language: { best: 'python', why: 'Com as variáveis precisa e pode, a última linha se lê sozinha.' },
    study: 'casa',
    solution: {
      cpp: `bool precisa = false;

void setup() {
  pinMode(7, OUTPUT);
  digitalWrite(7, HIGH);
}

void loop() {
  int terra = analogRead(A0);
  if (terra > 481) precisa = true;
  if (terra < 420) precisa = false;
  bool pode = analogRead(A1) > 800 && analogRead(A2) > 430;
  digitalWrite(7, precisa && pode ? LOW : HIGH);
  delay(50);
}`,
      python: `precisa = False

def setup():
    pinMode(7, OUTPUT)
    digitalWrite(7, HIGH)

def loop():
    global precisa
    terra = analogRead(A0)
    if terra > 481:
        precisa = True
    if terra < 420:
        precisa = False
    pode = analogRead(A1) > 800 and analogRead(A2) > 430
    digitalWrite(7, LOW if precisa and pode else HIGH)
    delay(50)`,
    },
  },
  {
    id: 'casa-boa-noite',
    title: 'Boa noite, casa',
    level: 'dificil',
    summary: 'Um toque na cabeceira faz a ronda por você.',
    brief: 'Toda noite faço a mesma volta: fecho a persiana, apago a luz, ligo o vigia. Quando deito, lembro que faltou uma coisa.',
    goal: 'Um toque fecha a persiana (180°). Um segundo depois a luz da sala apaga. Aos 2,5 segundos o LED vermelho mostra a casa vigiada. Outro toque desfaz tudo de uma vez.',
    sensors: [
      { ask: 'Como dar boa noite sem levantar?', part: 'toque', options: ['som', 'toque', 'temp'], spots: ['quarto'], why: 'Na cabeceira, um dedo basta. O som dispararia com a TV ou um espirro.' },
    ],
    outputs: [
      { part: 'servo', device: 'persiana', label: 'Persiana' },
      { part: 'rele', device: 'lampada', label: 'Luz da sala' },
      { part: 'vermelho', device: 'luzPorta', label: 'Casa vigiada' },
    ],
    phases: [
      { say: 'Fim de noite, casa acesa.', secs: 1.2, read: [false], want: { servo: [0, 10], rele: 'on', vermelho: 'off' }, house: { sky: 'noite', person: 'sala' } },
      { say: 'Você deita e toca na cabeceira.', secs: 0.8, settle: 0.4, read: [true], want: { servo: [165, 180], rele: 'on', vermelho: 'off' }, house: { sky: 'noite', person: 'quarto' } },
      { say: 'A luz da sala apaga.', secs: 1.5, settle: 0.4, read: [false], want: { servo: [165, 180], rele: 'off', vermelho: 'off' }, house: { sky: 'noite', person: 'quarto' } },
      { say: 'A casa está vigiada.', secs: 1.5, settle: 0.5, read: [false], want: { servo: [165, 180], rele: 'off', vermelho: 'on' }, house: { sky: 'noite', person: 'quarto' } },
      { say: 'De manhã, outro toque.', secs: 0.8, settle: 0.4, read: [true], want: { servo: [0, 15], rele: 'on', vermelho: 'off' }, house: { sky: 'dia', person: 'quarto' } },
      { say: 'Bom dia, casa.', secs: 1.3, settle: 0.1, read: [false], want: { servo: [0, 10], rele: 'on', vermelho: 'off' }, house: { sky: 'dia', person: 'sala' } },
    ],
    hints: [
      'O toque só troca o modo. O tempo desde a troca decide o que já aconteceu.',
      'No toque (de LOW para HIGH), troque noite = !noite e guarde millis().',
      'Com t = agora - inicio: persiana se noite, luz apagada se noite e t > 1000, vermelho se noite e t > 2500.',
    ],
    language: { best: 'cpp', why: 'Sequência sem delay: a casa continua ouvindo você no meio dela.' },
    study: 'memoria',
    solution: {
      cpp: `#include <Servo.h>

Servo persiana;
bool noite = false;
int antes = LOW;
long inicio = 0;

void setup() {
  pinMode(2, INPUT);
  pinMode(7, OUTPUT);
  pinMode(11, OUTPUT);
  persiana.attach(9);
  persiana.write(0);
}

void loop() {
  long agora = millis();
  int toque = digitalRead(2);
  if (toque == HIGH && antes == LOW) {
    noite = !noite;
    inicio = agora;
  }
  antes = toque;
  long t = agora - inicio;
  persiana.write(noite ? 180 : 0);
  digitalWrite(7, noite && t > 1000 ? HIGH : LOW);
  digitalWrite(11, noite && t > 2500 ? HIGH : LOW);
  delay(20);
}`,
      python: `persiana = Servo(9)
noite = False
antes = LOW
inicio = 0

def setup():
    pinMode(2, INPUT)
    pinMode(7, OUTPUT)
    pinMode(11, OUTPUT)
    persiana.write(0)

def loop():
    global noite, antes, inicio
    agora = millis()
    toque = digitalRead(2)
    if toque == HIGH and antes == LOW:
        noite = not noite
        inicio = agora
    antes = toque
    t = agora - inicio
    persiana.write(180 if noite else 0)
    digitalWrite(7, HIGH if noite and t > 1000 else LOW)
    digitalWrite(11, HIGH if noite and t > 2500 else LOW)
    delay(20)`,
    },
  },
  {
    id: 'casa-hora-remedio',
    title: 'Hora do remédio',
    level: 'dificil',
    summary: 'Lembra de manhã e só insiste se o armário não abrir.',
    brief: 'Meu pai toma remédio ao acordar. Alarme de celular ele desliga dormindo e esquece. O aviso tinha que saber se ele abriu mesmo o armário.',
    goal: 'Quando amanhece, o LED amarelo acende. Se em 2,5 segundos o armário não abrir, o alarme toca. Abrir o armário desliga os dois até a manhã seguinte.',
    sensors: [
      { ask: 'Como saber que amanheceu?', part: 'luz', options: ['luz', 'som', 'chuva'], spots: ['janela', 'telhado', 'varal'], why: 'Virado para a rua ele vê o dia nascer e ignora a luz do quarto.' },
      { ask: 'Como saber se ele pegou o remédio?', part: 'ima', options: ['presenca', 'ima', 'temp'], spots: ['remedios'], why: 'A portinha aberta é a melhor pista. Alguém no quarto não quer dizer remédio tomado.' },
    ],
    outputs: [
      { part: 'amarelo', device: 'luzAviso', label: 'Falta o remédio' },
      { part: 'buzzer', device: 'sirene', label: 'Alarme' },
    ],
    phases: [
      { say: 'Noite.', secs: 1.2, read: [3, true], want: { amarelo: 'off', buzzer: 'off' }, house: { sky: 'noite', person: 'quarto' } },
      { say: 'Amanhece.', secs: 1.7, settle: 0.3, read: [85, true], want: { amarelo: 'on', buzzer: 'off' }, house: { sky: 'dia', person: 'quarto' } },
      { say: 'Ele esqueceu.', secs: 2, settle: 1.1, read: [85, true], want: { amarelo: 'on', buzzer: 'on' }, house: { sky: 'dia', person: 'sala' } },
      { say: 'Abre o armário.', secs: 1.2, settle: 0.3, read: [85, false], want: { amarelo: 'off', buzzer: 'off' }, house: { sky: 'dia', person: 'quarto', medicineOpen: true } },
      { say: 'Fecha, e o dia segue.', secs: 1.4, settle: 0.1, read: [85, true], want: { amarelo: 'off', buzzer: 'off' }, house: { sky: 'dia', person: 'sala' } },
      { say: 'Outra noite.', secs: 1.2, settle: 0.1, read: [3, true], want: { amarelo: 'off', buzzer: 'off' }, house: { sky: 'noite', person: 'quarto' } },
      { say: 'Nova manhã: ele já vai ao armário.', secs: 1, settle: 0.3, read: [85, true], want: { amarelo: 'on', buzzer: 'off' }, house: { sky: 'dia', person: 'quarto' } },
      { say: 'Remédio tomado na hora.', secs: 1, settle: 0.3, read: [85, false], want: { amarelo: 'off', buzzer: 'off' }, house: { sky: 'dia', person: 'quarto', medicineOpen: true } },
      { say: 'Nada toca.', secs: 2.2, settle: 0.1, read: [85, true], want: { amarelo: 'off', buzzer: 'off' }, house: { sky: 'dia' } },
    ],
    hints: [
      'A manhã abre uma tarefa. O armário aberto fecha a tarefa.',
      'Pegue só a passagem do escuro para o claro. Se olhar só o claro, a tarefa reabre logo depois.',
      'falta fica verdadeiro ao amanhecer e falso com digitalRead(3) em HIGH. O alarme toca com falta e agora - inicio > 2500.',
    ],
    language: { best: 'python', why: 'A variável falta conta a história toda.' },
    study: 'memoria',
    solution: {
      cpp: `bool falta = false;
bool diaAntes = true;
long inicio = 0;

void setup() {
  pinMode(3, INPUT);
  pinMode(8, OUTPUT);
  pinMode(12, OUTPUT);
}

void loop() {
  long agora = millis();
  bool dia = analogRead(A0) < 300;
  if (dia && !diaAntes) {
    falta = true;
    inicio = agora;
  }
  diaAntes = dia;
  if (digitalRead(3) == HIGH) falta = false;
  digitalWrite(12, falta ? HIGH : LOW);
  if (falta && agora - inicio > 2500) tone(8, 2400);
  else noTone(8);
  delay(20);
}`,
      python: `falta = False
dia_antes = True
inicio = 0

def setup():
    pinMode(3, INPUT)
    pinMode(8, OUTPUT)
    pinMode(12, OUTPUT)

def loop():
    global falta, dia_antes, inicio
    agora = millis()
    dia = analogRead(A0) < 300
    if dia and not dia_antes:
        falta = True
        inicio = agora
    dia_antes = dia
    if digitalRead(3) == HIGH:
        falta = False
    digitalWrite(12, HIGH if falta else LOW)
    if falta and agora - inicio > 2500:
        tone(8, 2400)
    else:
        noTone(8)
    delay(20)`,
    },
  },
  {
    id: 'casa-toldo-vento',
    title: 'Toldo que foge do vento',
    level: 'dificil',
    summary: 'Cobre a roupa na chuva, mas recolhe na ventania.',
    brief: 'O toldo do varal salvou minha roupa da chuva e morreu na primeira ventania. O vento entrou por baixo e arrancou tudo.',
    goal: 'Com chuva, o toldo abre (90°). Com vento, recolhe na hora (0°), mesmo chovendo. Ele só volta depois de 2,5 segundos sem vento.',
    sensors: [
      { ask: 'Como saber que está chovendo?', part: 'chuva', options: ['chuva', 'agua', 'luz'], spots: ['telhado', 'varal'], why: 'A céu aberto, sente a primeira gota.' },
      { ask: 'Como sentir a ventania?', part: 'vibra', options: ['som', 'presenca', 'vibra'], spots: ['varal'], why: 'O poste do varal é o que segura o toldo. Se ele treme, o toldo corre perigo.' },
    ],
    outputs: [{ part: 'servo', device: 'toldo', label: 'Toldo' }],
    phases: [
      { say: 'Sol e roupa no varal.', secs: 1.2, read: [0, false], want: { servo: [0, 12] }, house: { sky: 'dia' } },
      { say: 'Começa a chover.', secs: 1.4, settle: 0.5, read: [70, false], want: { servo: [78, 102] }, house: { sky: 'chuva' } },
      { say: 'Uma rajada de vento!', secs: 0.8, settle: 0.4, read: [70, true], want: { servo: [0, 12] }, house: { sky: 'chuva', wind: true } },
      { say: 'Uma calmaria curta.', secs: 1.4, settle: 0.1, read: [70, false], want: { servo: [0, 12] }, house: { sky: 'chuva' } },
      { say: 'Outra rajada.', secs: 0.5, settle: 0.1, read: [70, true], want: { servo: [0, 12] }, house: { sky: 'chuva', wind: true } },
      { say: 'O vento para. Ele espera.', secs: 2, settle: 0.1, read: [70, false], want: { servo: [0, 12] }, house: { sky: 'chuva' } },
      { say: 'Agora é seguro abrir.', secs: 1.8, settle: 0.9, read: [70, false], want: { servo: [78, 102] }, house: { sky: 'chuva' } },
      { say: 'A chuva passa.', secs: 1.4, settle: 0.5, read: [0, false], want: { servo: [0, 12] }, house: { sky: 'dia' } },
    ],
    hints: [
      'Quando duas regras brigam, decida qual manda. Aqui é a que evita quebrar o toldo.',
      'Guarde millis() a cada tremor. Vento “acabou” quer dizer 2500 ms sem nenhum.',
      'Abra só se chove E agora - vento > 2500. Comece com vento = -2500, para não esperar ao ligar.',
    ],
    language: { best: 'cpp', why: 'Prioridade entre regras aparece em todo robô e em todo carro moderno.' },
    study: 'casa',
    solution: {
      cpp: `#include <Servo.h>

Servo toldo;
long vento = -2500;

void setup() {
  pinMode(3, INPUT);
  toldo.attach(9);
  toldo.write(0);
}

void loop() {
  long agora = millis();
  if (digitalRead(3) == HIGH) vento = agora;
  bool chove = analogRead(A0) < 800;
  bool calmo = agora - vento > 2500;
  toldo.write(chove && calmo ? 90 : 0);
  delay(30);
}`,
      python: `toldo = Servo(9)
vento = -2500

def setup():
    pinMode(3, INPUT)
    toldo.write(0)

def loop():
    global vento
    agora = millis()
    if digitalRead(3) == HIGH:
        vento = agora
    chove = analogRead(A0) < 800
    calmo = agora - vento > 2500
    toldo.write(90 if chove and calmo else 0)
    delay(30)`,
    },
  },
  {
    id: 'casa-contar-pessoas',
    title: 'Quantos entraram?',
    level: 'dificil',
    summary: 'Descobre pela ordem se a pessoa entrou ou saiu.',
    brief: 'A luz da sala apaga quando ficamos parados vendo filme. Se a casa soubesse quantas pessoas estão lá dentro, isso não aconteceria.',
    goal: 'Porta e depois sala: entrou um. Sala e depois porta: saiu um. A luz fica acesa enquanto houver alguém dentro.',
    sensors: [
      { ask: 'Como perceber alguém bem na porta?', part: 'distancia', options: ['luz', 'distancia', 'temp'], spots: ['porta'], why: 'No batente, a leitura muda na hora em que alguém cruza a frente dele.' },
      { ask: 'Como perceber alguém já dentro da sala?', part: 'presenca', options: ['presenca', 'solo', 'botao'], spots: ['parede'], why: 'Da parede ele cobre a sala. A ordem entre os dois mostra o sentido.' },
    ],
    outputs: [{ part: 'rele', device: 'lampada', label: 'Luz da sala' }],
    phases: [
      { say: 'Sala vazia.', secs: 1.2, read: [80, false], want: { rele: 'off' }, house: { sky: 'noite' } },
      { say: 'Alguém cruza a porta.', secs: 0.5, settle: 0.1, read: [15, false], want: { rele: 'off' }, house: { sky: 'noite', doorOpen: true, person: 'porta' } },
      { say: 'Entrou: um na sala.', secs: 1.2, settle: 0.3, read: [80, true], want: { rele: 'on' }, house: { sky: 'noite', person: 'sala' } },
      { say: 'Senta e fica parado.', secs: 2, settle: 0.1, read: [80, false], want: { rele: 'on' }, house: { sky: 'noite', person: 'sala' } },
      { say: 'Chega mais uma pessoa.', secs: 0.5, settle: 0.1, read: [15, false], want: { rele: 'on' }, house: { sky: 'noite', doorOpen: true, person: 'porta' } },
      { say: 'Agora são duas.', secs: 0.8, settle: 0.1, read: [80, true], want: { rele: 'on' }, house: { sky: 'noite', person: 'sala' } },
      { say: 'Filme: ninguém se mexe.', secs: 2, settle: 0.1, read: [80, false], want: { rele: 'on' }, house: { sky: 'noite', person: 'sala', tv: true } },
      { say: 'Uma levanta.', secs: 0.6, settle: 0.1, read: [80, true], want: { rele: 'on' }, house: { sky: 'noite', person: 'sala' } },
      { say: 'Sai pela porta.', secs: 0.6, settle: 0.1, read: [15, false], want: { rele: 'on' }, house: { sky: 'noite', doorOpen: true, person: 'porta' } },
      { say: 'Ainda há uma lá dentro.', secs: 2, settle: 0.1, read: [80, false], want: { rele: 'on' }, house: { sky: 'noite', person: 'sala' } },
      { say: 'Ela também levanta.', secs: 0.6, settle: 0.1, read: [80, true], want: { rele: 'on' }, house: { sky: 'noite', person: 'sala' } },
      { say: 'E vai embora.', secs: 0.9, settle: 0.4, read: [15, false], want: { rele: 'off' }, house: { sky: 'noite', doorOpen: true, person: 'porta' } },
      { say: 'Sala vazia e apagada.', secs: 1.3, settle: 0.1, read: [80, false], want: { rele: 'off' }, house: { sky: 'noite' } },
    ],
    hints: [
      'Um sensor só diz que alguém passou. Dois, em ordem, dizem para onde.',
      'Guarde qual sensor disparou primeiro (1 porta, 2 sala) e quando. Depois de 1500 ms, esqueça.',
      'Disparou a sala com primeiro == 1: pessoas + 1. Disparou a porta com primeiro == 2: pessoas - 1.',
    ],
    language: { best: 'cpp', why: 'É assim que lojas contam clientes, e que um robô sabe para que lado a roda gira.' },
    study: 'memoria',
    solution: {
      cpp: `int pessoas = 0;
int primeiro = 0;  // 0 nada, 1 porta, 2 sala
long quando = 0;
bool portaAntes = false;
bool salaAntes = false;

void setup() {
  pinMode(3, INPUT);
  pinMode(7, OUTPUT);
  digitalWrite(7, HIGH);
}

void loop() {
  long agora = millis();
  bool porta = analogRead(A0) > 225;
  bool sala = digitalRead(3) == HIGH;
  if (agora - quando > 1500) primeiro = 0;

  if (porta && !portaAntes) {
    if (primeiro == 2) {
      if (pessoas > 0) pessoas = pessoas - 1;
      primeiro = 0;
    } else {
      primeiro = 1;
      quando = agora;
    }
  }
  if (sala && !salaAntes) {
    if (primeiro == 1) {
      pessoas = pessoas + 1;
      primeiro = 0;
    } else {
      primeiro = 2;
      quando = agora;
    }
  }
  portaAntes = porta;
  salaAntes = sala;
  digitalWrite(7, pessoas > 0 ? LOW : HIGH);
  delay(20);
}`,
      python: `pessoas = 0
primeiro = 0  # 0 nada, 1 porta, 2 sala
quando = 0
porta_antes = False
sala_antes = False

def setup():
    pinMode(3, INPUT)
    pinMode(7, OUTPUT)
    digitalWrite(7, HIGH)

def loop():
    global pessoas, primeiro, quando, porta_antes, sala_antes
    agora = millis()
    porta = analogRead(A0) > 225
    sala = digitalRead(3) == HIGH
    if agora - quando > 1500:
        primeiro = 0
    if porta and not porta_antes:
        if primeiro == 2:
            if pessoas > 0:
                pessoas = pessoas - 1
            primeiro = 0
        else:
            primeiro = 1
            quando = agora
    if sala and not sala_antes:
        if primeiro == 1:
            pessoas = pessoas + 1
            primeiro = 0
        else:
            primeiro = 2
            quando = agora
    porta_antes = porta
    sala_antes = sala
    digitalWrite(7, LOW if pessoas > 0 else HIGH)
    delay(20)`,
    },
  },
  {
    id: 'casa-vazamento-escondido',
    title: 'Vazamento escondido',
    level: 'dificil',
    summary: 'Compara a caixa d’água do começo da noite com a de agora.',
    brief: 'A conta de água dobrou e não achei nenhuma poça. O encanador disse: olhe a caixa antes de dormir e de novo ao acordar. Só que eu esqueço.',
    goal: 'Ao anoitecer, guarde o nível da caixa. Se ele cair durante a noite, quando ninguém usa água, o LED vermelho acende. Ele só apaga de dia, com a caixa cheia de novo.',
    sensors: [
      { ask: 'Como acompanhar a água da caixa?', part: 'agua', options: ['agua', 'chuva', 'vibra'], spots: ['caixa'], why: 'Dentro da caixa ele vê até um vazamento que ninguém enxerga.' },
      { ask: 'Como saber que é hora de ninguém usar água?', part: 'luz', options: ['som', 'luz', 'temp'], spots: ['janela', 'telhado', 'varal'], why: 'À noite a casa dorme. Nível que cai no escuro não é banho.' },
    ],
    outputs: [{ part: 'vermelho', device: 'luzPorta', label: 'Vazamento' }],
    phases: [
      { say: 'Caixa cheia: 90%.', secs: 1.2, read: [90, 85], want: { vermelho: 'off' }, house: { sky: 'dia', tank: 0.9 } },
      { say: 'Banho e louça: 65%.', secs: 1.4, settle: 0.1, read: [65, 85], want: { vermelho: 'off' }, house: { sky: 'dia', tank: 0.65, person: 'cozinha' } },
      { say: 'Anoitece com 65%.', secs: 1.3, settle: 0.1, read: [65, 3], want: { vermelho: 'off' }, house: { sky: 'noite', tank: 0.65 } },
      { say: 'A água só balança: 63%.', secs: 1.3, settle: 0.1, read: [63, 3], want: { vermelho: 'off' }, house: { sky: 'noite', tank: 0.63 } },
      { say: 'De madrugada caiu para 45%.', secs: 1.5, settle: 0.3, read: [45, 3], want: { vermelho: 'on' }, house: { sky: 'noite', tank: 0.45 } },
      { say: 'Amanhece, e o aviso continua.', secs: 1.4, settle: 0.1, read: [45, 85], want: { vermelho: 'on' }, house: { sky: 'dia', tank: 0.45, person: 'sala' } },
      { say: 'Cano consertado, caixa cheia.', secs: 1.4, settle: 0.4, read: [90, 85], want: { vermelho: 'off' }, house: { sky: 'dia', tank: 0.9 } },
      { say: 'Nova noite, nível firme.', secs: 1.5, settle: 0.1, read: [90, 3], want: { vermelho: 'off' }, house: { sky: 'noite', tank: 0.9 } },
    ],
    hints: [
      'Não existe um número certo de água. O que importa é a diferença desde o anoitecer.',
      'Na passagem do claro para o escuro, guarde a leitura da caixa em uma variável.',
      'De noite, se nivel < guardado - 40, vaza = true. De dia, se nivel > guardado, vaza = false.',
    ],
    language: { best: 'cpp', why: 'Comparar com o próprio passado é como os sistemas de verdade acham defeitos.' },
    study: 'memoria',
    solution: {
      cpp: `bool vaza = false;
bool noiteAntes = false;
int guardado = 0;

void setup() {
  pinMode(11, OUTPUT);
}

void loop() {
  int nivel = analogRead(A0);
  bool noite = analogRead(A1) > 600;
  if (noite && !noiteAntes) guardado = nivel;
  noiteAntes = noite;
  if (noite && nivel < guardado - 40) vaza = true;
  if (!noite && nivel > guardado) vaza = false;
  digitalWrite(11, vaza ? HIGH : LOW);
  delay(50);
}`,
      python: `vaza = False
noite_antes = False
guardado = 0

def setup():
    pinMode(11, OUTPUT)

def loop():
    global vaza, noite_antes, guardado
    nivel = analogRead(A0)
    noite = analogRead(A1) > 600
    if noite and not noite_antes:
        guardado = nivel
    noite_antes = noite
    if noite and nivel < guardado - 40:
        vaza = True
    if not noite and nivel > guardado:
        vaza = False
    digitalWrite(11, HIGH if vaza else LOW)
    delay(50)`,
    },
  },
];
