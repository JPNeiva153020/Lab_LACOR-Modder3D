import type { Challenge } from './types.js';

/** Terceira leva, nível difícil: estados, sequências, tempo e segurança no mesmo programa. */
export const HOUSE_CHALLENGES_5: Challenge[] = [
  {
    id: 'casa-bebedouro',
    title: 'Bebedouro que percebe a falta d’água',
    level: 'dificil',
    summary: 'Enche o pote sozinho e avisa se a água não chegar.',
    brief: 'Fiz um bebedouro automático para o Thor. Um dia faltou água na rua, a válvula ficou aberta à toa e ele passou a tarde com sede.',
    goal: 'Abaixo de 30% a válvula abre e só fecha acima de 70%. Se em 3 segundos o pote não encher, ela fecha e o LED vermelho acende até alguém resolver.',
    sensors: [
      { ask: 'Como acompanhar a água do pote?', part: 'agua', options: ['agua', 'solo', 'presenca'], spots: ['pote'], why: 'Mergulhado no pote, ele mostra se a água está mesmo subindo. É assim que o programa descobre a falha.' },
    ],
    outputs: [
      { part: 'rele', device: 'bebedouro', label: 'Válvula do bebedouro' },
      { part: 'vermelho', device: 'luzPorta', label: 'Aviso de falta d’água' },
    ],
    phases: [
      { say: 'Pote cheio: 85%.', secs: 1.2, read: [85], want: { rele: 'off', vermelho: 'off' }, house: { sky: 'dia', bowl: 0.85, dog: 'dorme' } },
      { say: 'O Thor bebeu: 15%.', secs: 1.6, settle: 0.4, read: [15], want: { rele: 'on', vermelho: 'off' }, house: { sky: 'dia', bowl: 0.15, dog: 'acordado' } },
      { say: 'Enchendo: 50%.', secs: 1.1, settle: 0.1, read: [50], want: { rele: 'on', vermelho: 'off' }, house: { sky: 'dia', bowl: 0.5, dog: 'acordado' } },
      { say: 'Encheu: 80%.', secs: 1.4, settle: 0.4, read: [80], want: { rele: 'off', vermelho: 'off' }, house: { sky: 'dia', bowl: 0.8, dog: 'dorme' } },
      { say: 'Baixou de novo: 15%.', secs: 2.2, settle: 0.4, read: [15], want: { rele: 'on', vermelho: 'off' }, house: { sky: 'dia', bowl: 0.15, dog: 'acordado' } },
      { say: 'Falta água na rua, e o pote não enche.', secs: 2.6, settle: 1.2, read: [15], want: { rele: 'off', vermelho: 'on' }, house: { sky: 'dia', bowl: 0.15, dog: 'acordado' } },
      { say: 'Alguém enche com a jarra.', secs: 1.5, settle: 0.4, read: [80], want: { rele: 'off', vermelho: 'off' }, house: { sky: 'dia', bowl: 0.8, dog: 'acordado' } },
    ],
    hints: [
      'São três estados: parado, enchendo e com erro. Escreva no papel o que faz passar de um para outro.',
      'A 30% a leitura fica perto de 364, e a 70% perto de 556. Ao começar a encher, guarde millis().',
      'Enchendo há mais de 3000 ms: enchendo = false e erro = true. Pote acima de 556: os dois viram false.',
    ],
    language: { best: 'cpp', why: 'Máquinas de verdade desconfiam do próprio resultado. Aqui você programa essa desconfiança.' },
    study: 'programar',
    solution: {
      cpp: `bool enchendo = false;
bool erro = false;
long inicio = 0;

void setup() {
  pinMode(7, OUTPUT);
  pinMode(11, OUTPUT);
  digitalWrite(7, HIGH);
}

void loop() {
  long agora = millis();
  int nivel = analogRead(A0);
  if (nivel > 556) {
    enchendo = false;
    erro = false;
  }
  if (nivel < 364 && !enchendo && !erro) {
    enchendo = true;
    inicio = agora;
  }
  if (enchendo && agora - inicio > 3000) {
    enchendo = false;
    erro = true;
  }
  digitalWrite(7, enchendo ? LOW : HIGH);
  digitalWrite(11, erro ? HIGH : LOW);
  delay(20);
}`,
      python: `enchendo = False
erro = False
inicio = 0

def setup():
    pinMode(7, OUTPUT)
    pinMode(11, OUTPUT)
    digitalWrite(7, HIGH)

def loop():
    global enchendo, erro, inicio
    agora = millis()
    nivel = analogRead(A0)
    if nivel > 556:
        enchendo = False
        erro = False
    if nivel < 364 and not enchendo and not erro:
        enchendo = True
        inicio = agora
    if enchendo and agora - inicio > 3000:
        enchendo = False
        erro = True
    digitalWrite(7, LOW if enchendo else HIGH)
    digitalWrite(11, HIGH if erro else LOW)
    delay(20)`,
    },
  },
  {
    id: 'casa-segredo',
    title: 'O segredo do correio',
    level: 'dificil',
    summary: 'A porta só abre para quem sabe a ordem certa.',
    brief: 'Quero que meus filhos entrem sem chave. Pensei em um botão escondido na caixa de correio: aperta lá e depois toca na porta. Quem só tocar na porta não entra.',
    goal: 'Depois do botão do correio há 4 segundos para tocar na porta. Na ordem certa, a fechadura abre (90°) por 3 segundos. Fora dela, continua trancada.',
    sensors: [
      { ask: 'Qual é a primeira parte do segredo?', part: 'botao', options: ['botao', 'chuva', 'som'], spots: ['correio'], why: 'Dentro da caixa ninguém vê o botão, e ele só responde ao dedo.' },
      { ask: 'E a segunda parte, já na porta?', part: 'toque', options: ['presenca', 'toque', 'vibra'], spots: ['porta'], why: 'O toque é um gesto de propósito. Com sensor de presença, bastaria passar na frente.' },
    ],
    outputs: [{ part: 'servo', device: 'fechadura', label: 'Fechadura da porta' }],
    phases: [
      { say: 'Porta trancada.', secs: 1, read: [false, false], want: { servo: [0, 12] }, house: { sky: 'dia' } },
      { say: 'Um estranho toca só na porta.', secs: 1.2, settle: 0.2, read: [false, true], want: { servo: [0, 12] }, house: { sky: 'dia', person: 'porta' } },
      { say: 'Desiste e vai embora.', secs: 1, settle: 0.1, read: [false, false], want: { servo: [0, 12] }, house: { sky: 'dia' } },
      { say: 'Seu filho aperta o botão do correio.', secs: 0.7, settle: 0.1, read: [true, false], want: { servo: [0, 12] }, house: { sky: 'dia', person: 'correio' } },
      { say: 'Caminha até a porta.', secs: 1.4, settle: 0.1, read: [false, false], want: { servo: [0, 12] }, house: { sky: 'dia' } },
      { say: 'Toca na porta: abriu!', secs: 0.9, settle: 0.4, read: [false, true], want: { servo: [78, 102] }, house: { sky: 'dia', person: 'porta' } },
      { say: 'Entra com calma.', secs: 1.6, settle: 0.1, read: [false, false], want: { servo: [78, 102] }, house: { sky: 'dia', person: 'porta' } },
      { say: 'Trancou sozinha.', secs: 2.2, settle: 1, read: [false, false], want: { servo: [0, 12] }, house: { sky: 'dia' } },
      { say: 'Outro toque, sem o segredo.', secs: 1.2, settle: 0.2, read: [false, true], want: { servo: [0, 12] }, house: { sky: 'dia', person: 'porta' } },
    ],
    hints: [
      'O botão do correio não abre nada. Ele só dá uma permissão que vence.',
      'Guarde millis() quando o botão (LOW) for apertado. No toque, veja se passaram menos de 4000 ms.',
      'Deu certo: guarde o instante em “abriu” e cancele a permissão. O servo fica em 90 enquanto agora - abriu < 3000.',
    ],
    language: { best: 'cpp', why: 'Duas marcas de tempo com papéis diferentes. Bons nomes evitam confusão.' },
    study: 'programar',
    solution: {
      cpp: `#include <Servo.h>

Servo trava;
long segredo = -4000;
long abriu = -3000;

void setup() {
  pinMode(2, INPUT);
  pinMode(3, INPUT);
  trava.attach(9);
  trava.write(0);
}

void loop() {
  long agora = millis();
  if (digitalRead(2) == LOW) segredo = agora;
  if (digitalRead(3) == HIGH && agora - segredo < 4000) {
    abriu = agora;
    segredo = agora - 4000;  // a permissão vale uma vez só
  }
  trava.write(agora - abriu < 3000 ? 90 : 0);
  delay(20);
}`,
      python: `trava = Servo(9)
segredo = -4000
abriu = -3000

def setup():
    pinMode(2, INPUT)
    pinMode(3, INPUT)
    trava.write(0)

def loop():
    global segredo, abriu
    agora = millis()
    if digitalRead(2) == LOW:
        segredo = agora
    if digitalRead(3) == HIGH and agora - segredo < 4000:
        abriu = agora
        segredo = agora - 4000  # a permissão vale uma vez só
    trava.write(90 if agora - abriu < 3000 else 0)
    delay(20)`,
    },
  },
  {
    id: 'casa-viagem',
    title: 'Casa que finge ter gente',
    level: 'dificil',
    summary: 'Na viagem, as luzes se revezam à noite.',
    brief: 'Viajamos quinze dias e entraram aqui porque estava sempre tudo apagado. Se as luzes trocassem de cômodo, ninguém saberia que a casa está vazia.',
    goal: 'O botão liga e desliga o modo viagem. Nele, ao escurecer, a luz da sala acende por 1,5 segundo, depois o abajur por 1,5 segundo, e assim por diante. De dia, tudo apagado.',
    sensors: [
      { ask: 'Como saber que anoiteceu?', part: 'luz', options: ['temp', 'luz', 'chuva'], spots: ['janela', 'telhado', 'varal'], why: 'Virado para a rua. Dentro de casa, ele seria enganado pelas próprias lâmpadas.' },
      { ask: 'Como avisar que você vai viajar?', part: 'botao', options: ['botao', 'presenca', 'som'], spots: ['parede', 'quarto'], why: 'Só quem mora sabe quando vai viajar. Um botão deixa isso claro.' },
    ],
    outputs: [
      { part: 'rele', device: 'lampada', label: 'Luz da sala' },
      { part: 'branco', device: 'luzCama', label: 'Abajur do quarto' },
    ],
    phases: [
      { say: 'Dia normal.', secs: 1, read: [85, false], want: { rele: 'off', branco: 'off' }, house: { sky: 'dia' } },
      { say: 'Malas prontas: você aperta o botão.', secs: 0.8, settle: 0.2, read: [85, true], want: { rele: 'off', branco: 'off' }, house: { sky: 'dia', person: 'sala' } },
      { say: 'A casa fica vazia.', secs: 1.2, settle: 0.1, read: [85, false], want: { rele: 'off', branco: 'off' }, house: { sky: 'dia' } },
      { say: 'Escurece: alguém na sala?', secs: 1.5, settle: 0.3, read: [3, false], want: { rele: 'on', branco: 'off' }, house: { sky: 'noite' } },
      { say: 'Agora parece que foi deitar.', secs: 1.5, settle: 0.3, read: [3, false], want: { rele: 'off', branco: 'on' }, house: { sky: 'noite' } },
      { say: 'Voltou para a sala.', secs: 1.4, settle: 0.3, read: [3, false], want: { rele: 'on', branco: 'off' }, house: { sky: 'noite' } },
      { say: 'Amanhece.', secs: 1.4, settle: 0.4, read: [85, false], want: { rele: 'off', branco: 'off' }, house: { sky: 'dia' } },
      { say: 'Você volta e desliga o modo.', secs: 0.8, settle: 0.3, read: [85, true], want: { rele: 'off', branco: 'off' }, house: { sky: 'dia', person: 'sala' } },
      { say: 'Noite em casa: nada acende sozinho.', secs: 2.4, settle: 0.3, read: [3, false], want: { rele: 'off', branco: 'off' }, house: { sky: 'noite', person: 'quarto' } },
    ],
    hints: [
      'Resolva em partes: primeiro o botão que troca o modo, depois a noite, por último o revezamento.',
      'Guarde o instante em que escureceu. O tempo desde então diz de quem é a vez.',
      '(agora - inicio) / 1500 % 2 vale 0 na vez da sala e 1 na vez do abajur.',
    ],
    language: { best: 'python', why: 'Com nomes como viagem, escuro e vez, o programa quase se explica.' },
    study: 'programar',
    solution: {
      cpp: `bool viagem = false;
int botaoAntes = HIGH;
bool escuroAntes = false;
long inicio = 0;

void setup() {
  pinMode(3, INPUT);
  pinMode(6, OUTPUT);
  pinMode(7, OUTPUT);
  digitalWrite(7, HIGH);
}

void loop() {
  long agora = millis();
  int botao = digitalRead(3);
  if (botao == LOW && botaoAntes == HIGH) viagem = !viagem;
  botaoAntes = botao;

  bool escuro = analogRead(A0) > 600;
  if (escuro && !escuroAntes) inicio = agora;
  escuroAntes = escuro;

  bool sala = false;
  bool quarto = false;
  if (viagem && escuro) {
    if ((agora - inicio) / 1500 % 2 == 0) sala = true;
    else quarto = true;
  }
  digitalWrite(7, sala ? LOW : HIGH);
  digitalWrite(6, quarto ? HIGH : LOW);
  delay(20);
}`,
      python: `viagem = False
botao_antes = HIGH
escuro_antes = False
inicio = 0

def setup():
    pinMode(3, INPUT)
    pinMode(6, OUTPUT)
    pinMode(7, OUTPUT)
    digitalWrite(7, HIGH)

def loop():
    global viagem, botao_antes, escuro_antes, inicio
    agora = millis()
    botao = digitalRead(3)
    if botao == LOW and botao_antes == HIGH:
        viagem = not viagem
    botao_antes = botao
    escuro = analogRead(A0) > 600
    if escuro and not escuro_antes:
        inicio = agora
    escuro_antes = escuro
    vez = (agora - inicio) // 1500 % 2
    ligado = viagem and escuro
    digitalWrite(7, LOW if ligado and vez == 0 else HIGH)
    digitalWrite(6, HIGH if ligado and vez == 1 else LOW)
    delay(20)`,
    },
  },
  {
    id: 'casa-alarme-saida',
    title: 'Alarme com tempo para sair',
    level: 'dificil',
    summary: 'Você arma, sai com calma, e só então ele vigia.',
    brief: 'Meu alarme dispara em mim mesmo toda manhã. Eu armo, dou dois passos até a porta e a sirene acorda o prédio.',
    goal: 'O botão arma. Por 3 segundos o LED amarelo fica aceso e nada dispara. Depois acende o vermelho, e qualquer movimento liga a sirene até um novo aperto, que desarma tudo.',
    sensors: [
      { ask: 'Como você vai armar e desarmar?', part: 'botao', options: ['som', 'luz', 'botao'], spots: ['quarto'], why: 'Longe da porta: quem invade não encontra o botão a tempo.' },
      { ask: 'Como perceber alguém na sala?', part: 'presenca', options: ['temp', 'presenca', 'toque'], spots: ['parede'], why: 'Da parede da sala ele vê quem entra por qualquer lado.' },
    ],
    outputs: [
      { part: 'amarelo', device: 'luzAviso', label: 'Saia agora' },
      { part: 'vermelho', device: 'luzPorta', label: 'Armado' },
      { part: 'buzzer', device: 'sirene', label: 'Sirene' },
    ],
    phases: [
      { say: 'Desarmado, com gente em casa.', secs: 1.2, read: [false, true], want: { amarelo: 'off', vermelho: 'off', buzzer: 'off' }, house: { sky: 'dia', person: 'sala' } },
      { say: 'Você aperta o botão.', secs: 0.6, settle: 0.2, read: [true, true], want: { amarelo: 'on', vermelho: 'off', buzzer: 'off' }, house: { sky: 'dia', person: 'quarto' } },
      { say: 'Atravessa a sala para sair.', secs: 1.6, settle: 0.1, read: [false, true], want: { amarelo: 'on', vermelho: 'off', buzzer: 'off' }, house: { sky: 'dia', person: 'sala' } },
      { say: 'Já saiu. O alarme está armado.', secs: 2.2, settle: 1.1, read: [false, false], want: { amarelo: 'off', vermelho: 'on', buzzer: 'off' }, house: { sky: 'dia' } },
      { say: 'Alguém entra!', secs: 1.3, settle: 0.4, read: [false, true], want: { vermelho: 'on', buzzer: 'on' }, house: { sky: 'noite', person: 'sala' } },
      { say: 'E se esconde sem se mexer.', secs: 1.5, settle: 0.1, read: [false, false], want: { vermelho: 'on', buzzer: 'on' }, house: { sky: 'noite' } },
      { say: 'Você volta e desarma.', secs: 0.7, settle: 0.3, read: [true, true], want: { amarelo: 'off', vermelho: 'off', buzzer: 'off' }, house: { sky: 'noite', person: 'quarto' } },
      { say: 'Tudo calmo de novo.', secs: 1.3, settle: 0.1, read: [false, true], want: { amarelo: 'off', vermelho: 'off', buzzer: 'off' }, house: { sky: 'noite', person: 'sala' } },
    ],
    hints: [
      'Use um número para o estado: 0 desarmado, 1 saindo, 2 armado, 3 disparado.',
      'O botão leva de 0 para 1, e de qualquer outro para 0. O tempo leva de 1 para 2. O movimento leva de 2 para 3.',
      'No fim do loop, acenda conforme o estado: 1 amarelo, 2 ou 3 vermelho, 3 sirene.',
    ],
    language: { best: 'cpp', why: 'Isto é uma máquina de estados. Quem domina essa ideia programa qualquer robô.' },
    study: 'competicao',
    solution: {
      cpp: `int estado = 0;  // 0 desarmado, 1 saindo, 2 armado, 3 disparado
int antes = HIGH;
long inicio = 0;

void setup() {
  pinMode(2, INPUT);
  pinMode(3, INPUT);
  pinMode(8, OUTPUT);
  pinMode(11, OUTPUT);
  pinMode(12, OUTPUT);
}

void loop() {
  int botao = digitalRead(2);
  if (botao == LOW && antes == HIGH) {
    if (estado == 0) {
      estado = 1;
      inicio = millis();
    } else {
      estado = 0;
    }
  }
  antes = botao;
  if (estado == 1 && (long)millis() - inicio > 3000) estado = 2;
  if (estado == 2 && digitalRead(3) == HIGH) estado = 3;

  digitalWrite(12, estado == 1 ? HIGH : LOW);
  digitalWrite(11, estado >= 2 ? HIGH : LOW);
  if (estado == 3) tone(8, 3000);
  else noTone(8);
  delay(20);
}`,
      python: `estado = 0  # 0 desarmado, 1 saindo, 2 armado, 3 disparado
antes = HIGH
inicio = 0

def setup():
    pinMode(2, INPUT)
    pinMode(3, INPUT)
    pinMode(8, OUTPUT)
    pinMode(11, OUTPUT)
    pinMode(12, OUTPUT)

def loop():
    global estado, antes, inicio
    botao = digitalRead(2)
    if botao == LOW and antes == HIGH:
        if estado == 0:
            estado = 1
            inicio = millis()
        else:
            estado = 0
    antes = botao
    if estado == 1 and millis() - inicio > 3000:
        estado = 2
    if estado == 2 and digitalRead(3) == HIGH:
        estado = 3
    digitalWrite(12, HIGH if estado == 1 else LOW)
    digitalWrite(11, HIGH if estado >= 2 else LOW)
    if estado == 3:
        tone(8, 3000)
    else:
        noTone(8)
    delay(20)`,
    },
  },
  {
    id: 'casa-persiana-manual',
    title: 'Persiana que aceita opinião',
    level: 'dificil',
    summary: 'Trabalha sozinha, mas obedece quando você manda.',
    brief: 'A persiana automática ficou ótima, só que às vezes eu quero sol e ela insiste em fechar. Briguei com ela a manhã inteira.',
    goal: 'Com sol forte ela fecha (180°), sem sol ela abre (0°). O botão inverte a posição, e a sua escolha vale até o sol mudar.',
    sensors: [
      { ask: 'Como a persiana vai sentir o sol?', part: 'luz', options: ['luz', 'temp', 'ar'], spots: ['janela'], why: 'Na janela ele mede a mesma luz que entraria na sala.' },
      { ask: 'Como você vai discordar dela?', part: 'botao', options: ['vibra', 'botao', 'presenca'], spots: ['parede', 'quarto'], why: 'Um aperto é uma ordem clara, que não se confunde com alguém passando.' },
    ],
    outputs: [{ part: 'servo', device: 'persiana', label: 'Persiana da sala' }],
    phases: [
      { say: 'Manhã nublada.', secs: 1.3, read: [12, false], want: { servo: [0, 15] }, house: { sky: 'chuva' } },
      { say: 'O sol aparece forte.', secs: 1.6, read: [92, false], want: { servo: [165, 180] }, house: { sky: 'dia' } },
      { say: 'Você quer sol e aperta o botão.', secs: 0.9, settle: 0.4, read: [92, true], want: { servo: [0, 15] }, house: { sky: 'dia', person: 'sala' } },
      { say: 'Ela respeita sua escolha.', secs: 1.8, settle: 0.1, read: [92, false], want: { servo: [0, 15] }, house: { sky: 'dia', person: 'sala' } },
      { say: 'Passa uma nuvem.', secs: 1.4, read: [12, false], want: { servo: [0, 15] }, house: { sky: 'chuva' } },
      { say: 'O sol volta: ela decide de novo.', secs: 1.6, read: [92, false], want: { servo: [165, 180] }, house: { sky: 'dia' } },
    ],
    hints: [
      'Se você escrever a posição do servo a cada volta só pela luz, o botão nunca ganha.',
      'Mude a posição apenas em dois momentos: quando o sol muda, ou quando o botão começa a ser apertado.',
      'Guarde solAntes. Se sol != solAntes, fechada = sol. Se apertou, fechada = !fechada. No fim, write(fechada ? 180 : 0).',
    ],
    language: { best: 'cpp', why: 'Automático e manual convivendo é um problema clássico de quem projeta máquinas.' },
    study: 'programar',
    solution: {
      cpp: `#include <Servo.h>

Servo persiana;
bool solAntes = false;
bool fechada = false;
int antes = HIGH;

void setup() {
  pinMode(3, INPUT);
  persiana.attach(9);
  persiana.write(0);
}

void loop() {
  bool sol = analogRead(A0) < 300;
  if (sol != solAntes) fechada = sol;
  solAntes = sol;

  int botao = digitalRead(3);
  if (botao == LOW && antes == HIGH) fechada = !fechada;
  antes = botao;

  persiana.write(fechada ? 180 : 0);
  delay(20);
}`,
      python: `persiana = Servo(9)
sol_antes = False
fechada = False
antes = HIGH

def setup():
    pinMode(3, INPUT)
    persiana.write(0)

def loop():
    global sol_antes, fechada, antes
    sol = analogRead(A0) < 300
    if sol != sol_antes:
        fechada = sol
    sol_antes = sol
    botao = digitalRead(3)
    if botao == LOW and antes == HIGH:
        fechada = not fechada
    antes = botao
    persiana.write(180 if fechada else 0)
    delay(20)`,
    },
  },
  {
    id: 'casa-religador',
    title: 'Disjuntor que dá uma segunda chance',
    level: 'dificil',
    summary: 'Religa uma vez. Se o fio esquentar de novo, trava.',
    brief: 'O corte de energia funciona, mas às vezes era só o chuveiro e o ferro ligados juntos. Queria que ele tentasse voltar sozinho. Só não quero que fique insistindo em um fio ruim.',
    goal: 'Acima de 60 °C corta a energia. Depois de 3 segundos, já frio, religa. No segundo corte trava, acende o LED vermelho e espera o botão.',
    sensors: [
      { ask: 'Como perceber o fio esquentando?', part: 'temp', options: ['temp', 'fogo', 'som'], spots: ['quadro'], why: 'Encostado no fio, ele sente o aquecimento antes de haver fumaça.' },
      { ask: 'Como o eletricista avisa que consertou?', part: 'botao', options: ['ima', 'luz', 'botao'], spots: ['parede', 'quarto'], why: 'Religar depois de uma falha repetida precisa ser decisão de uma pessoa.' },
    ],
    outputs: [
      { part: 'rele', device: 'disjuntor', label: 'Corte de energia' },
      { part: 'vermelho', device: 'luzPorta', label: 'Travado: chame alguém' },
    ],
    phases: [
      { say: 'Tudo normal: 32 °C.', secs: 1.2, read: [32, false], want: { rele: 'off', vermelho: 'off' }, house: { sky: 'dia' } },
      { say: 'Chuveiro e ferro juntos: 80 °C.', secs: 1.2, settle: 0.4, read: [80, false], want: { rele: 'on', vermelho: 'off' }, house: { sky: 'dia', hotWire: true } },
      { say: 'Sem corrente, esfria: 35 °C.', secs: 1.4, settle: 0.1, read: [35, false], want: { rele: 'on', vermelho: 'off' }, house: { sky: 'dia' } },
      { say: 'Passou o tempo: a energia volta.', secs: 2.2, settle: 0.9, read: [35, false], want: { rele: 'off', vermelho: 'off' }, house: { sky: 'dia' } },
      { say: 'Esquentou de novo: 80 °C.', secs: 1.3, settle: 0.4, read: [80, false], want: { rele: 'on', vermelho: 'on' }, house: { sky: 'noite', hotWire: true } },
      { say: 'Esfriou, mas agora não religa.', secs: 4.2, settle: 0.1, read: [35, false], want: { rele: 'on', vermelho: 'on' }, house: { sky: 'noite' } },
      { say: 'Fio trocado, botão apertado.', secs: 1.2, settle: 0.4, read: [32, true], want: { rele: 'off', vermelho: 'off' }, house: { sky: 'dia', person: 'sala' } },
      { say: 'Tudo normal.', secs: 1.2, settle: 0.1, read: [32, false], want: { rele: 'off', vermelho: 'off' }, house: { sky: 'dia' } },
    ],
    hints: [
      'Conte os cortes. Um corte só conta quando a energia estava ligada e o fio esquentou.',
      'No corte, guarde millis() e some 1 em “quedas”. Religue só se quedas for menor que 2, estiver frio e tiverem passado 3000 ms.',
      'O botão (LOW apertado) zera quedas e religa. O LED vermelho acende com cortado && quedas >= 2.',
    ],
    language: { best: 'cpp', why: 'As redes elétricas usam aparelhos com essa mesma lógica, chamados religadores.' },
    study: 'programar',
    solution: {
      cpp: `bool cortado = false;
int quedas = 0;
long hora = 0;

void setup() {
  pinMode(3, INPUT);
  pinMode(7, OUTPUT);
  pinMode(11, OUTPUT);
  digitalWrite(7, HIGH);
}

void loop() {
  long agora = millis();
  float graus = analogRead(A0) * 500.0 / 1023;
  bool quente = graus > 60;
  if (quente && !cortado) {
    cortado = true;
    quedas++;
    hora = agora;
  }
  if (cortado && !quente && quedas < 2 && agora - hora > 3000) cortado = false;
  if (digitalRead(3) == LOW && !quente) {
    cortado = false;
    quedas = 0;
  }
  digitalWrite(7, cortado ? LOW : HIGH);
  digitalWrite(11, cortado && quedas >= 2 ? HIGH : LOW);
  delay(20);
}`,
      python: `cortado = False
quedas = 0
hora = 0

def setup():
    pinMode(3, INPUT)
    pinMode(7, OUTPUT)
    pinMode(11, OUTPUT)
    digitalWrite(7, HIGH)

def loop():
    global cortado, quedas, hora
    agora = millis()
    quente = analogRead(A0) * 500 / 1023 > 60
    if quente and not cortado:
        cortado = True
        quedas += 1
        hora = agora
    if cortado and not quente and quedas < 2 and agora - hora > 3000:
        cortado = False
    if digitalRead(3) == LOW and not quente:
        cortado = False
        quedas = 0
    digitalWrite(7, LOW if cortado else HIGH)
    digitalWrite(11, HIGH if cortado and quedas >= 2 else LOW)
    delay(20)`,
    },
  },
  {
    id: 'casa-garagem-respira',
    title: 'Garagem que se abre sozinha',
    level: 'dificil',
    summary: 'Com gás perigoso, abre o portão e só fecha com o ar limpo.',
    brief: 'O alarme da garagem toca, mas e se a pessoa já estiver tonta? Quero que o portão abra sozinho e que não feche cedo demais.',
    goal: 'Acima de 60% de monóxido, toca o alarme e abre o portão (90°). Abaixo de 25% o alarme para, e o portão só fecha (0°) após 3 segundos seguidos de ar limpo.',
    sensors: [
      { ask: 'Como sentir o gás do escapamento?', part: 'monoxido', options: ['monoxido', 'ar', 'som'], spots: ['vaga'], why: 'O MQ-7 é feito para o monóxido, e no fundo da garagem o gás se junta primeiro.' },
    ],
    outputs: [
      { part: 'servo', device: 'portao', label: 'Portão da garagem' },
      { part: 'buzzer', device: 'sirene', label: 'Alarme' },
    ],
    phases: [
      { say: 'Ar limpo.', secs: 1.2, read: [3], want: { servo: [0, 12], buzzer: 'off' }, house: { sky: 'dia' } },
      { say: 'Motor ligado há pouco: 40%.', secs: 1.5, read: [40], want: { servo: [0, 12], buzzer: 'off' }, house: { sky: 'dia', exhaust: 0.4 } },
      { say: 'Perigo: 80%.', secs: 1.8, settle: 0.5, read: [80], want: { servo: [78, 102], buzzer: 'on' }, house: { sky: 'dia', exhaust: 1 } },
      { say: 'O ar entra: 40%.', secs: 1.5, settle: 0.1, read: [40], want: { servo: [78, 102], buzzer: 'on' }, house: { sky: 'dia', exhaust: 0.4 } },
      { say: 'Quase limpo: 10%.', secs: 1.8, settle: 0.4, read: [10], want: { servo: [78, 102], buzzer: 'off' }, house: { sky: 'dia', exhaust: 0.08 } },
      { say: 'Uma rajada traz mais gás: 40%.', secs: 1.4, settle: 0.1, read: [40], want: { servo: [78, 102], buzzer: 'off' }, house: { sky: 'dia', exhaust: 0.4 } },
      { say: 'Limpou de novo: 5%.', secs: 2.2, settle: 0.1, read: [5], want: { servo: [78, 102], buzzer: 'off' }, house: { sky: 'dia' } },
      { say: 'Mais de 3 segundos limpo: fecha.', secs: 2.4, settle: 1.2, read: [5], want: { servo: [0, 12], buzzer: 'off' }, house: { sky: 'dia' } },
    ],
    hints: [
      'Alarme e portão têm regras diferentes. Dê uma variável para cada um.',
      'A 60% a leitura fica perto de 597, e a 25% perto de 297. Entre as duas, o alarme continua como estava.',
      'Guarde millis() sempre que a leitura estiver acima de 297. O portão fecha quando esse instante ficar a mais de 3000 ms.',
    ],
    language: { best: 'cpp', why: 'Abrir rápido e fechar devagar é a regra de ouro dos sistemas de segurança.' },
    study: 'motores',
    solution: {
      cpp: `#include <Servo.h>

Servo portao;
bool alarme = false;
bool aberto = false;
long sujo = 0;

void setup() {
  pinMode(8, OUTPUT);
  portao.attach(9);
  portao.write(0);
}

void loop() {
  long agora = millis();
  int gas = analogRead(A0);
  if (gas > 597) {
    alarme = true;
    aberto = true;
  }
  if (gas < 297) alarme = false;
  if (gas > 297) sujo = agora;
  if (agora - sujo > 3000) aberto = false;

  if (alarme) tone(8, 2800);
  else noTone(8);
  portao.write(aberto ? 90 : 0);
  delay(20);
}`,
      python: `portao = Servo(9)
alarme = False
aberto = False
sujo = 0

def setup():
    pinMode(8, OUTPUT)
    portao.write(0)

def loop():
    global alarme, aberto, sujo
    agora = millis()
    gas = analogRead(A0)
    if gas > 597:
        alarme = True
        aberto = True
    if gas < 297:
        alarme = False
    if gas > 297:
        sujo = agora
    if agora - sujo > 3000:
        aberto = False
    if alarme:
        tone(8, 2800)
    else:
        noTone(8)
    portao.write(90 if aberto else 0)
    delay(20)`,
    },
  },
  {
    id: 'casa-despertar',
    title: 'Acordar sem susto',
    level: 'dificil',
    summary: 'O abajur clareia aos poucos quando o dia nasce.',
    brief: 'Meu despertador parece uma sirene e eu acordo de mau humor. Queria que a luz fosse chegando devagar, como o sol, e apagasse com um toque.',
    goal: 'Ao amanhecer, o abajur vai de apagado até a força total em 4 segundos. Um toque apaga, e ele só recomeça no próximo amanhecer.',
    sensors: [
      { ask: 'Como saber que o dia nasceu?', part: 'luz', options: ['som', 'luz', 'temp'], spots: ['janela', 'telhado', 'varal'], why: 'Do lado de fora ele vê o céu clarear. Ao lado da cama, veria o próprio abajur.' },
      { ask: 'Como dizer “já acordei”?', part: 'toque', options: ['toque', 'chuva', 'vibra'], spots: ['quarto'], why: 'Um toque ao lado da cama funciona até de olhos fechados.' },
    ],
    outputs: [{ part: 'branco', device: 'luzCama', label: 'Abajur' }],
    phases: [
      { say: 'Noite.', secs: 1.2, read: [2, false], want: { branco: 'off' }, house: { sky: 'noite', person: 'quarto' } },
      { say: 'O dia nasce: luz fraquinha.', secs: 1.4, settle: 0.4, read: [70, false], want: { branco: [0.08, 0.38] }, house: { sky: 'dia', person: 'quarto' } },
      { say: 'Mais claro.', secs: 1.4, settle: 0.2, read: [70, false], want: { branco: [0.4, 0.72] }, house: { sky: 'dia', person: 'quarto' } },
      { say: 'Luz total.', secs: 2.2, settle: 1.4, read: [70, false], want: { branco: [0.95, 1] }, house: { sky: 'dia', person: 'quarto' } },
      { say: 'Um toque: já acordei.', secs: 0.8, settle: 0.3, read: [70, true], want: { branco: 'off' }, house: { sky: 'dia', person: 'quarto' } },
      { say: 'Continua apagado.', secs: 1.6, settle: 0.1, read: [70, false], want: { branco: 'off' }, house: { sky: 'dia' } },
    ],
    hints: [
      'A força da luz depende do tempo desde o amanhecer. Guarde esse instante.',
      'Em 4000 ms a força vai de 0 a 255. Dividir o tempo por 16 dá quase isso.',
      'Se acordando: analogWrite(6, constrain((agora - inicio) / 16, 0, 255)). O toque faz acordando = false.',
    ],
    language: { best: 'python', why: 'A conta do tempo vira luz em uma linha, sem nenhum delay grande.' },
    study: 'saidas',
    solution: {
      cpp: `bool acordando = false;
bool diaAntes = false;
long inicio = 0;

void setup() {
  pinMode(3, INPUT);
  pinMode(6, OUTPUT);
}

void loop() {
  long agora = millis();
  bool dia = analogRead(A0) < 300;
  if (dia && !diaAntes) {
    acordando = true;
    inicio = agora;
  }
  diaAntes = dia;
  if (digitalRead(3) == HIGH) acordando = false;

  if (acordando) analogWrite(6, constrain((agora - inicio) / 16, 0, 255));
  else analogWrite(6, 0);
  delay(20);
}`,
      python: `acordando = False
dia_antes = False
inicio = 0

def setup():
    pinMode(3, INPUT)
    pinMode(6, OUTPUT)

def loop():
    global acordando, dia_antes, inicio
    agora = millis()
    dia = analogRead(A0) < 300
    if dia and not dia_antes:
        acordando = True
        inicio = agora
    dia_antes = dia
    if digitalRead(3) == HIGH:
        acordando = False
    if acordando:
        analogWrite(6, constrain((agora - inicio) // 16, 0, 255))
    else:
        analogWrite(6, 0)
    delay(20)`,
    },
  },
  {
    id: 'casa-timer',
    title: 'Timer de cozinha',
    level: 'dificil',
    summary: 'Cada toque soma tempo. No fim, ele apita e para.',
    brief: 'O bolo queima porque eu esqueço de olhar o relógio. No celular a mão suja atrapalha. Quero encostar o cotovelo na parede e pronto.',
    goal: 'Cada toque soma 2 segundos. O LED amarelo fica aceso durante a contagem. No fim ele apaga e o alarme toca por 1,5 segundo.',
    sensors: [
      { ask: 'Como marcar o tempo com a mão suja?', part: 'toque', options: ['ima', 'dial', 'toque'], spots: ['cozinha'], why: 'Um toque de cotovelo na parede da cozinha basta, e a superfície lisa é fácil de limpar.' },
    ],
    outputs: [
      { part: 'amarelo', device: 'luzAviso', label: 'Contando' },
      { part: 'buzzer', device: 'sirene', label: 'Acabou' },
    ],
    phases: [
      { say: 'Timer parado.', secs: 1.9, read: [false], want: { amarelo: 'off', buzzer: 'off' }, house: { sky: 'dia' } },
      { say: 'Primeiro toque: 2 segundos.', secs: 0.4, settle: 0.1, read: [true], want: { amarelo: 'on', buzzer: 'off' }, house: { sky: 'dia', flame: true, person: 'cozinha' } },
      { say: 'Solta.', secs: 0.4, settle: 0.1, read: [false], want: { amarelo: 'on', buzzer: 'off' }, house: { sky: 'dia', flame: true, person: 'cozinha' } },
      { say: 'Segundo toque: mais 2.', secs: 0.4, settle: 0.1, read: [true], want: { amarelo: 'on', buzzer: 'off' }, house: { sky: 'dia', flame: true, person: 'cozinha' } },
      { say: 'Contando.', secs: 2.6, settle: 0.1, read: [false], want: { amarelo: 'on', buzzer: 'off' }, house: { sky: 'dia', flame: true } },
      { say: 'Quatro segundos: acabou!', secs: 1.3, settle: 0.5, read: [false], want: { amarelo: 'off', buzzer: 'on' }, house: { sky: 'dia', flame: true } },
      { say: 'O aviso para sozinho.', secs: 2.2, settle: 0.8, read: [false], want: { amarelo: 'off', buzzer: 'off' }, house: { sky: 'dia', person: 'cozinha' } },
    ],
    hints: [
      'Em vez de contar para trás, guarde a hora em que deve acabar.',
      'No começo de cada toque: se não estava contando, fim = agora. Depois, sempre, fim = fim + 2000.',
      'Quando agora passar de fim, pare de contar e guarde esse instante em “apito”. Toque enquanto agora - apito < 1500.',
    ],
    language: { best: 'cpp', why: 'Um timer com long e millis(): a base dos cronômetros de competição.' },
    study: 'programar',
    solution: {
      cpp: `bool contando = false;
int antes = LOW;
long fim = 0;
long apito = -1500;

void setup() {
  pinMode(2, INPUT);
  pinMode(8, OUTPUT);
  pinMode(12, OUTPUT);
}

void loop() {
  long agora = millis();
  int dedo = digitalRead(2);
  if (dedo == HIGH && antes == LOW) {
    if (!contando) fim = agora;
    contando = true;
    fim = fim + 2000;
  }
  antes = dedo;
  if (contando && agora >= fim) {
    contando = false;
    apito = agora;
  }
  digitalWrite(12, contando ? HIGH : LOW);
  if (agora - apito < 1500) tone(8, 2000);
  else noTone(8);
  delay(20);
}`,
      python: `contando = False
antes = LOW
fim = 0
apito = -1500

def setup():
    pinMode(2, INPUT)
    pinMode(8, OUTPUT)
    pinMode(12, OUTPUT)

def loop():
    global contando, antes, fim, apito
    agora = millis()
    dedo = digitalRead(2)
    if dedo == HIGH and antes == LOW:
        if not contando:
            fim = agora
        contando = True
        fim = fim + 2000
    antes = dedo
    if contando and agora >= fim:
        contando = False
        apito = agora
    digitalWrite(12, HIGH if contando else LOW)
    if agora - apito < 1500:
        tone(8, 2000)
    else:
        noTone(8)
    delay(20)`,
    },
  },
  {
    id: 'casa-piscina-pausa',
    title: 'Piscina com pausa para adultos',
    level: 'dificil',
    summary: 'O adulto pausa o alarme, e ele volta sozinho.',
    brief: 'O alarme da piscina é ótimo, mas toca quando os adultos vão nadar. Já aconteceu de desligar e esquecer desligado. Isso é pior que não ter alarme.',
    goal: 'Alguém na borda dispara o alarme. O botão dá uma pausa de 4 segundos com o LED verde aceso. Acabou a pausa, a vigilância volta sozinha.',
    sensors: [
      { ask: 'Como perceber alguém na borda?', part: 'presenca', options: ['agua', 'presenca', 'luz'], spots: ['piscina'], why: 'Virado para a borda ele vê a pessoa antes de ela entrar na água.' },
      { ask: 'Como o adulto pede a pausa?', part: 'botao', options: ['som', 'ima', 'botao'], spots: ['parede', 'quarto'], why: 'Dentro de casa e na altura de um adulto, longe da mão da criança.' },
    ],
    outputs: [
      { part: 'buzzer', device: 'sirene', label: 'Alarme' },
      { part: 'verde', device: 'luzAlarme', label: 'Em pausa' },
    ],
    phases: [
      { say: 'Quintal vazio.', secs: 1.1, read: [false, false], want: { buzzer: 'off', verde: 'off' }, house: { sky: 'dia' } },
      { say: 'Uma criança chega à borda.', secs: 1.5, settle: 0.4, read: [true, false], want: { buzzer: 'on', verde: 'off' }, house: { sky: 'dia', person: 'piscina' } },
      { say: 'Ela sai de perto.', secs: 1.2, settle: 0.4, read: [false, false], want: { buzzer: 'off', verde: 'off' }, house: { sky: 'dia' } },
      { say: 'Um adulto aperta o botão.', secs: 0.8, settle: 0.3, read: [false, true], want: { buzzer: 'off', verde: 'on' }, house: { sky: 'dia', person: 'sala' } },
      { say: 'E vai nadar.', secs: 2.4, settle: 0.1, read: [true, false], want: { buzzer: 'off', verde: 'on' }, house: { sky: 'dia', person: 'piscina' } },
      { say: 'A pausa acabou, e tem gente na borda.', secs: 3, settle: 1.9, read: [true, false], want: { buzzer: 'on', verde: 'off' }, house: { sky: 'dia', person: 'piscina' } },
      { say: 'Todos saíram.', secs: 1.3, settle: 0.4, read: [false, false], want: { buzzer: 'off', verde: 'off' }, house: { sky: 'dia' } },
    ],
    hints: [
      'O botão não desliga o alarme. Ele só empresta 4 segundos.',
      'Enquanto o botão estiver em LOW, guarde millis() em “pausa”. Em pausa quer dizer agora - pausa < 4000.',
      'Verde aceso em pausa. Sirene só com presença e fora da pausa.',
    ],
    language: { best: 'cpp', why: 'Em segurança, o normal é vigiar. Quem precisa de prazo é a exceção.' },
    study: 'programar',
    solution: {
      cpp: `long pausa = -4000;

void setup() {
  pinMode(2, INPUT);
  pinMode(3, INPUT);
  pinMode(8, OUTPUT);
  pinMode(10, OUTPUT);
}

void loop() {
  long agora = millis();
  if (digitalRead(3) == LOW) pausa = agora;
  bool emPausa = agora - pausa < 4000;
  digitalWrite(10, emPausa ? HIGH : LOW);
  if (digitalRead(2) == HIGH && !emPausa) tone(8, 2500);
  else noTone(8);
  delay(20);
}`,
      python: `pausa = -4000

def setup():
    pinMode(2, INPUT)
    pinMode(3, INPUT)
    pinMode(8, OUTPUT)
    pinMode(10, OUTPUT)

def loop():
    global pausa
    agora = millis()
    if digitalRead(3) == LOW:
        pausa = agora
    em_pausa = agora - pausa < 4000
    digitalWrite(10, HIGH if em_pausa else LOW)
    if digitalRead(2) == HIGH and not em_pausa:
        tone(8, 2500)
    else:
        noTone(8)
    delay(20)`,
    },
  },
  {
    id: 'casa-portao-paciente',
    title: 'Portão que espera o carro',
    level: 'dificil',
    summary: 'Fecha sozinho, mas nunca em cima do carro.',
    brief: 'Vivo esquecendo o portão aberto. Coloquei para fechar sozinho e ele desceu no teto do carro, porque eu demorei para manobrar.',
    goal: 'O botão abre o portão (90°). Ele fecha (0°) depois de 3 segundos com a passagem livre. Com o carro embaixo, a espera recomeça.',
    sensors: [
      { ask: 'Como pedir para abrir?', part: 'botao', options: ['som', 'botao', 'temp'], spots: ['parede', 'quarto'], why: 'Dentro de casa, só quem mora consegue abrir.' },
      { ask: 'Como ver o carro na passagem?', part: 'distancia', options: ['distancia', 'vibra', 'ima'], spots: ['garagem'], why: 'Na moldura do portão ele mede quanto espaço há livre à frente. Um carro parado também aparece, o que o sensor de presença não garante.' },
    ],
    outputs: [{ part: 'servo', device: 'portao', label: 'Portão da garagem' }],
    phases: [
      { say: 'Portão fechado.', secs: 1.1, read: [false, 78], want: { servo: [0, 12] }, house: { sky: 'dia', car: 0 } },
      { say: 'Você aperta o botão.', secs: 0.7, settle: 0.3, read: [true, 78], want: { servo: [78, 102] }, house: { sky: 'dia', car: 0, person: 'sala' } },
      { say: 'Entra no carro com calma.', secs: 1.6, settle: 0.1, read: [false, 78], want: { servo: [78, 102] }, house: { sky: 'dia', car: 0 } },
      { say: 'O carro para bem no portão.', secs: 3.8, settle: 0.1, read: [false, 14], want: { servo: [78, 102] }, house: { sky: 'dia', car: 0.7 } },
      { say: 'Saiu: passagem livre.', secs: 2, settle: 0.1, read: [false, 78], want: { servo: [78, 102] }, house: { sky: 'dia', car: 1 } },
      { say: 'Mais de 3 segundos livre: fecha.', secs: 2.4, settle: 1.4, read: [false, 78], want: { servo: [0, 12] }, house: { sky: 'dia', car: 1 } },
    ],
    hints: [
      'Pense em uma contagem que recomeça toda vez que algo aparece na passagem.',
      'A 30 cm a leitura do sensor de distância fica perto de 192. Mais perto que isso, ela sobe.',
      'Se o botão estiver LOW, aberto = true e livre = agora. Se a leitura passar de 192, livre = agora. Se agora - livre > 3000, aberto = false.',
    ],
    language: { best: 'cpp', why: 'Recomeçar um relógio é um truque curto que resolve muita coisa.' },
    study: 'motores',
    solution: {
      cpp: `#include <Servo.h>

Servo portao;
bool aberto = false;
long livre = 0;

void setup() {
  pinMode(2, INPUT);
  portao.attach(9);
  portao.write(0);
}

void loop() {
  long agora = millis();
  if (digitalRead(2) == LOW) {
    aberto = true;
    livre = agora;
  }
  if (analogRead(A1) > 192) livre = agora;  // algo na passagem
  if (agora - livre > 3000) aberto = false;
  portao.write(aberto ? 90 : 0);
  delay(20);
}`,
      python: `portao = Servo(9)
aberto = False
livre = 0

def setup():
    pinMode(2, INPUT)
    portao.write(0)

def loop():
    global aberto, livre
    agora = millis()
    if digitalRead(2) == LOW:
        aberto = True
        livre = agora
    if analogRead(A1) > 192:  # algo na passagem
        livre = agora
    if agora - livre > 3000:
        aberto = False
    portao.write(90 if aberto else 0)
    delay(20)`,
    },
  },
  {
    id: 'casa-rega-pulsos',
    title: 'Rega que deixa a terra beber',
    level: 'dificil',
    summary: 'Água em pulsos, para não escorrer pela calçada.',
    brief: 'Quando a terra está muito seca, a água escorre por cima e vai parar na rua. Meu avô regava um pouco, esperava, e regava de novo.',
    goal: 'Com a terra seca, o irrigador liga por 1,5 segundo e espera 1,5 segundo, repetindo até a umidade passar de 60%.',
    sensors: [
      { ask: 'Como saber se a água já chegou à raiz?', part: 'solo', options: ['agua', 'solo', 'chuva'], spots: ['horta'], why: 'Enterrado, ele só muda quando a água desceu de verdade.' },
    ],
    outputs: [{ part: 'rele', device: 'irrigador', label: 'Irrigador' }],
    phases: [
      { say: 'Terra úmida: 70%.', secs: 1.2, read: [70], want: { rele: 'off' }, house: { sky: 'dia' } },
      { say: 'Terra seca: primeiro pulso.', secs: 1.5, settle: 0.3, read: [12], want: { rele: 'on' }, house: { sky: 'dia', dryGarden: true } },
      { say: 'Pausa: a terra bebe.', secs: 1.5, settle: 0.3, read: [25], want: { rele: 'off' }, house: { sky: 'dia', dryGarden: true } },
      { say: 'Umidade em 45%: segundo pulso.', secs: 1.5, settle: 0.3, read: [45], want: { rele: 'on' }, house: { sky: 'dia' } },
      { say: 'Nova pausa.', secs: 1.4, settle: 0.3, read: [52], want: { rele: 'off' }, house: { sky: 'dia' } },
      { say: 'Chegou a 75%: não precisa mais.', secs: 2.4, settle: 0.4, read: [75], want: { rele: 'off' }, house: { sky: 'dia' } },
    ],
    hints: [
      'Começar a regar e parar de regar têm limites diferentes: abaixo de 30% começa, acima de 60% termina.',
      'Neste sensor, 30% dá perto de 480 e 60% perto de 390. Ao começar, guarde millis().',
      'Enquanto estiver regando, (agora - inicio) % 3000 < 1500 diz que é hora do pulso.',
    ],
    language: { best: 'cpp', why: 'Dois limites e um ciclo de tempo: é o programa de um irrigador de lavoura.' },
    study: 'saidas',
    solution: {
      cpp: `bool regando = false;
long inicio = 0;

void setup() {
  pinMode(7, OUTPUT);
  digitalWrite(7, HIGH);
}

void loop() {
  long agora = millis();
  int terra = analogRead(A0);
  if (terra > 480 && !regando) {
    regando = true;
    inicio = agora;
  }
  if (terra < 390) regando = false;
  bool pulso = regando && (agora - inicio) % 3000 < 1500;
  digitalWrite(7, pulso ? LOW : HIGH);
  delay(20);
}`,
      python: `regando = False
inicio = 0

def setup():
    pinMode(7, OUTPUT)
    digitalWrite(7, HIGH)

def loop():
    global regando, inicio
    agora = millis()
    terra = analogRead(A0)
    if terra > 480 and not regando:
        regando = True
        inicio = agora
    if terra < 390:
        regando = False
    pulso = regando and (agora - inicio) % 3000 < 1500
    digitalWrite(7, LOW if pulso else HIGH)
    delay(20)`,
    },
  },
  {
    id: 'casa-latido',
    title: 'Latido que é latido mesmo',
    level: 'dificil',
    summary: 'Ignora um barulho solto e só avisa se ele insistir.',
    brief: 'O Thor late para avisar que algo está errado no quintal. Fiz um aviso com sensor de som, mas ele acende com trovão, moto e até espirro.',
    goal: 'O LED vermelho acende depois de 2 segundos seguidos de barulho forte, e apaga depois de 2 segundos seguidos de silêncio.',
    sensors: [
      { ask: 'Como escutar o cachorro?', part: 'som', options: ['som', 'vibra', 'presenca'], spots: ['casinha'], why: 'Perto da casinha o latido chega forte, e o barulho da sala quase não chega.' },
    ],
    outputs: [{ part: 'vermelho', device: 'luzPorta', label: 'Aviso na sala' }],
    phases: [
      { say: 'Quintal quieto.', secs: 1.2, read: [8], want: { vermelho: 'off' }, house: { sky: 'noite', dog: 'dorme' } },
      { say: 'Um trovão.', secs: 0.9, settle: 0.1, read: [90], want: { vermelho: 'off' }, house: { sky: 'chuva', dog: 'acordado' } },
      { say: 'Silêncio outra vez.', secs: 1.6, settle: 0.1, read: [8], want: { vermelho: 'off' }, house: { sky: 'noite', dog: 'acordado' } },
      { say: 'O Thor começa a latir.', secs: 1.7, settle: 0.1, read: [85], want: { vermelho: 'off' }, house: { sky: 'noite', dog: 'late' } },
      { say: 'E não para.', secs: 2, settle: 0.7, read: [85], want: { vermelho: 'on' }, house: { sky: 'noite', dog: 'late' } },
      { say: 'Respira por um segundo.', secs: 1, settle: 0.1, read: [10], want: { vermelho: 'on' }, house: { sky: 'noite', dog: 'acordado' } },
      { say: 'Late mais.', secs: 1.2, settle: 0.1, read: [85], want: { vermelho: 'on' }, house: { sky: 'noite', dog: 'late' } },
      { say: 'Você foi ver, e ele sossega.', secs: 3.8, settle: 2.4, read: [8], want: { vermelho: 'off' }, house: { sky: 'noite', dog: 'dorme' } },
    ],
    hints: [
      'As duas regras são uma só: o aviso muda quando o som discorda dele por 2 segundos.',
      'Barulho forte: leitura acima de 750. Enquanto barulho e aviso forem iguais, guarde millis().',
      'Se barulho for diferente de aviso por mais de 2000 ms, aviso = barulho.',
    ],
    language: { best: 'cpp', why: 'Este filtro de tempo serve para qualquer sensor que “treme”, de botão a sensor de linha.' },
    study: 'competicao',
    solution: {
      cpp: `bool aviso = false;
long igual = 0;

void setup() {
  pinMode(11, OUTPUT);
}

void loop() {
  long agora = millis();
  bool barulho = analogRead(A0) > 750;
  if (barulho == aviso) igual = agora;
  if (agora - igual > 2000) aviso = barulho;
  digitalWrite(11, aviso ? HIGH : LOW);
  delay(20);
}`,
      python: `aviso = False
igual = 0

def setup():
    pinMode(11, OUTPUT)

def loop():
    global aviso, igual
    agora = millis()
    barulho = analogRead(A0) > 750
    if barulho == aviso:
        igual = agora
    if agora - igual > 2000:
        aviso = barulho
    digitalWrite(11, HIGH if aviso else LOW)
    delay(20)`,
    },
  },
];
