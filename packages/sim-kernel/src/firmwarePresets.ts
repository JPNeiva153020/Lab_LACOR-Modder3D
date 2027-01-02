import { LIBRARY_PRESETS } from './libraryPresets.js';

export interface FirmwarePreset {
  id: string;
  name: string;
  description: string;
  code: string;
}

export const FIRMWARE_PRESETS: FirmwarePreset[] = [
  {
    id: 'fw-blink-serial',
    name: 'Blink D13 + Serial Monitor (LACOR)',
    description: 'Pisca LED onboard (L) e LED externo na protoboard via D13, enviando telemetria real pela UART 9600 bps.',
    code: `// Lab LACOR Modder3D — Firmware ATmega328P (avr8js real)
void setup() {
  Serial.begin(9600);
  pinMode(LED_BUILTIN, OUTPUT);
  Serial.println("[LACOR] Boot ATmega328P @ 16MHz OK");
}

void loop() {
  digitalWrite(LED_BUILTIN, HIGH);
  Serial.println("[LACOR] D13 = HIGH (LED ACESO)");
  delay(450);

  digitalWrite(LED_BUILTIN, LOW);
  Serial.println("[LACOR] D13 = LOW (LED APAGADO)");
  delay(450);
}
`,
  },
  {
    id: 'fw-servo-sweep',
    name: 'Servo MG995 Sweep (25° ↔ 155°) + LED',
    description: 'Aciona o Servo MG995 via Timer1 em D9 (PB1) em três posições, alternando o LED D13 e imprimindo ângulos na Serial.',
    code: `// Lab LACOR Modder3D — Controle Servo MG995 (Braço LACOR)
#include <Servo.h>
Servo bracoServo;

void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);
  bracoServo.attach(9);
  Serial.println("[MG995] Inicializando atuador em D9...");
}

void loop() {
  digitalWrite(13, HIGH);
  bracoServo.write(25);
  Serial.println("[MG995] Angulo = 25 deg");
  delay(550);

  digitalWrite(13, LOW);
  bracoServo.write(90);
  Serial.println("[MG995] Angulo = 90 deg (CENTRO)");
  delay(550);

  digitalWrite(13, HIGH);
  bracoServo.write(155);
  Serial.println("[MG995] Angulo = 155 deg");
  delay(550);

  digitalWrite(13, LOW);
  bracoServo.write(90);
  Serial.println("[MG995] Retorno = 90 deg");
  delay(550);
}
`,
  },
  {
    id: 'fw-mnr-telemetry',
    name: 'Telemetria MNR 2026 — Cadeia de Frio',
    description: 'Emite quadros de monitoramento térmico pela UART e sinaliza status no LED D13.',
    code: `// Lab LACOR Modder3D — Telemetria MNR Cadeia de Frio
void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);
  Serial.println("[MNR] Gateway Serial 9600bps pronto");
}

void loop() {
  digitalWrite(13, HIGH);
  Serial.println("[MNR] SHT31=4.2C | UMID=58% | STATUS=OK | LoRa=TX");
  delay(500);

  digitalWrite(13, LOW);
  Serial.println("[MNR] Aguardando proximo ciclo de leitura...");
  delay(500);
}
`,
  },
  {
    id: 'fw-robot-patrol',
    name: 'Robô LACOR — Motor TT (D5/D6) + Buzzer (D8) + Serial',
    description: 'Aciona a Ponte H L298N em D5/D6 (avanço, parada e ré), dispara alerta sonoro no Buzzer D8 e envia telemetria Serial.',
    code: `// Lab LACOR Modder3D — Robô Patrulha (L298N + Motor TT + Buzzer)
void setup() {
  Serial.begin(9600);
  pinMode(5, OUTPUT);
  pinMode(6, OUTPUT);
  pinMode(8, OUTPUT);
  pinMode(13, OUTPUT);
  Serial.println("[ROBO] L298N + HC-SR04 + OLED prontos");
}

void loop() {
  digitalWrite(5, HIGH);
  digitalWrite(6, LOW);
  digitalWrite(13, HIGH);
  noTone(8);
  Serial.println("[ROBO] AVANCAR (D5=HIGH, D6=LOW) | Roda CW");
  delay(900);

  digitalWrite(5, LOW);
  digitalWrite(6, LOW);
  tone(8, 2400);
  Serial.println("[ROBO] OBSTACULO! Buzzer D8 ON");
  delay(350);

  noTone(8);
  digitalWrite(5, LOW);
  digitalWrite(6, HIGH);
  digitalWrite(13, LOW);
  Serial.println("[ROBO] RE (D5=LOW, D6=HIGH) | Roda CCW");
  delay(700);
}
`,
  },
  {
    id: 'fw-obstacle-avoidance',
    name: 'Robô Autônomo Desvia-Obstáculo (HC-SR04 + if/else)',
    description:
      'Lê a distância em tempo real do sensor HC-SR04 (ou da Arena 3D em HIL): se < 30 cm recua, gira e aciona o buzzer; senão avança.',
    code: `// Desvia de obstáculos com o HC-SR04. Confira se os pinos são os que você ligou.
const int TRIG = 9;
const int ECHO = 10;

int distanciaCm() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long tempo = pulseIn(ECHO, HIGH, 30000);
  if (tempo == 0) return 400;  // sem eco: caminho livre
  return tempo / 58;
}

void setup() {
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  Serial.begin(9600);
  pinMode(5, OUTPUT);
  pinMode(6, OUTPUT);
  pinMode(7, OUTPUT);
  pinMode(8, OUTPUT);
  Serial.println("[AUTO] Modo Desvia-Obstaculo HC-SR04 ativo");
}

void loop() {
  if (distanciaCm() < 30) {
    tone(8, 2400);
    digitalWrite(5, LOW);
    digitalWrite(6, HIGH);
    digitalWrite(7, HIGH);
    Serial.println("[AUTO] OBSTACULO < 30cm! Recuando + Girando");
    delay(300);
  } else {
    noTone(8);
    digitalWrite(5, HIGH);
    digitalWrite(6, LOW);
    digitalWrite(7, LOW);
    Serial.println("[AUTO] Pista livre -> Avancando");
    delay(250);
  }
}
`,
  },
  {
    id: 'fw-line-follower',
    name: 'Seguidor de linha (5 sensores + ponte H)',
    description:
      'Lê a barra de 5 sensores em A0–A4 e controla as duas rodas por PWM. Anda de verdade na pista da Arena.',
    code: `// Seguidor de linha: mude os valores e veja o robô reagir na Arena 3D
const int ESQ_FRENTE = 5;   // IN1
const int ESQ_RE     = 6;   // IN2
const int DIR_FRENTE = 9;   // IN3
const int DIR_RE     = 10;  // IN4

int velocidade = 130;  // 0 a 255
int kp = 50;           // força da correção
int kd = 90;           // suaviza a correção

int ultimoErro = 0;

void setup() {
  Serial.begin(9600);
  pinMode(ESQ_FRENTE, OUTPUT);
  pinMode(ESQ_RE, OUTPUT);
  pinMode(DIR_FRENTE, OUTPUT);
  pinMode(DIR_RE, OUTPUT);
  Serial.println("Seguidor pronto");
}

// -200 = linha toda à esquerda, 0 = no centro, 200 = toda à direita
int lerErro() {
  int soma = 0;
  int total = 0;
  for (int i = 0; i < 5; i++) {
    int leitura = analogRead(A0 + i) / 10;  // preto lê alto
    if (leitura > 30) {
      soma += leitura * (i - 2);
      total += leitura;
    }
  }
  // Perdeu a linha: continua virando para o último lado em que ela estava
  if (total == 0) return ultimoErro < 0 ? -250 : 250;
  return soma * 10 / total * 10;
}

void roda(int frente, int re, int forca) {
  forca = constrain(forca, -255, 255);
  if (forca >= 0) {
    analogWrite(re, 0);
    analogWrite(frente, forca);
  } else {
    analogWrite(frente, 0);
    analogWrite(re, -forca);
  }
}

void loop() {
  int erro = lerErro();
  int correcao = erro * kp / 100 + (erro - ultimoErro) * kd / 100;
  roda(ESQ_FRENTE, ESQ_RE, velocidade + correcao);
  roda(DIR_FRENTE, DIR_RE, velocidade - correcao);
  ultimoErro = erro;
  delay(8);
}
`,
  },
  {
    id: 'fw-line-start',
    name: 'Seguidor de linha (para completar)',
    description: 'O robô só anda reto. Falta ler os sensores e corrigir o rumo.',
    code: `// O robô anda reto. Complete o loop() para ele seguir a linha.
// Sensores: A0 (esquerda) a A4 (direita). Preto lê perto de 900, branco perto de 80.

void setup() {
  pinMode(5, OUTPUT);   // roda esquerda, frente
  pinMode(6, OUTPUT);   // roda esquerda, ré
  pinMode(9, OUTPUT);   // roda direita, frente
  pinMode(10, OUTPUT);  // roda direita, ré
}

// Força de cada roda: 0 (parada) a 255 (máxima)
void rodas(int esquerda, int direita) {
  analogWrite(5, esquerda);
  analogWrite(9, direita);
}

void loop() {
  rodas(110, 110);
  delay(5);
}
`,
  },
  {
    id: 'fw-sonar-cm',
    name: 'Medir distância (HC-SR04)',
    description: 'Mede com pulseIn() e mostra em centímetros. É o mesmo código que se usa na placa real.',
    code: `// Mude os pinos para os que você ligou
const int TRIG = 2;
const int ECHO = 3;

float medirCm() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);

  // Tempo de ida e volta do som; 0 quando não houve eco
  unsigned long duracao = pulseIn(ECHO, HIGH, 30000);
  return duracao * 0.0343 / 2;
}

void setup() {
  Serial.begin(9600);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
}

void loop() {
  float cm = medirCm();
  if (cm == 0) {
    Serial.println("Sem eco: confira os fios");
  } else {
    Serial.print("Distancia: ");
    Serial.print(cm, 1);
    Serial.println(" cm");
  }
  delay(250);
}
`,
  },
  {
    id: 'fw-blink-millis',
    name: 'Piscar sem travar (millis)',
    description: 'Pisca o LED sem delay(), para o programa poder fazer outra coisa ao mesmo tempo.',
    code: `const unsigned long INTERVALO = 500;  // em milissegundos

unsigned long ultimaTroca = 0;
bool aceso = false;

void setup() {
  Serial.begin(9600);
  pinMode(LED_BUILTIN, OUTPUT);
}

void loop() {
  unsigned long agora = millis();
  if (agora - ultimaTroca >= INTERVALO) {
    ultimaTroca = agora;
    aceso = !aceso;
    digitalWrite(LED_BUILTIN, aceso);
    Serial.println(agora);
  }
  // Aqui o programa continua livre para ler botões e sensores
}
`,
  },
  {
    id: 'fw-line-pid',
    name: 'Seguidor de linha com PID (competição)',
    description: 'PID com ganhos decimais e tempo medido. Ajuste KP, KI e KD olhando o gráfico da Arena.',
    code: `// PID: a correção depende do erro, da soma dos erros e da velocidade com que ele muda
const float KP = 70.0;
const float KI = 10.0;
const float KD = 3.0;
const int BASE = 150;   // 0 a 255

float ultimoErro = 0;
float soma = 0;
unsigned long antes = 0;

void setup() {
  pinMode(5, OUTPUT);
  pinMode(6, OUTPUT);
  pinMode(9, OUTPUT);
  pinMode(10, OUTPUT);
  antes = micros();
}

// -2.0 = linha na ponta esquerda, 0 = no centro, 2.0 = na ponta direita
float lerErro() {
  long pesos = 0;
  long total = 0;
  for (int i = 0; i < 5; i++) {
    int preto = map(analogRead(A0 + i), 80, 900, 0, 1000);
    if (preto < 200) continue;
    pesos += (long)preto * (i - 2);
    total += preto;
  }
  if (total == 0) return ultimoErro < 0 ? -2.6 : 2.6;  // perdeu a linha
  return (float)pesos / total;
}

void roda(int frente, int re, int forca) {
  forca = constrain(forca, -255, 255);
  analogWrite(frente, max(forca, 0));
  analogWrite(re, max(-forca, 0));
}

void loop() {
  float erro = lerErro();
  unsigned long agora = micros();
  float dt = (agora - antes) / 1000000.0;
  antes = agora;

  soma = constrain(soma + erro * dt, -1.0, 1.0);
  float correcao = KP * erro + KI * soma + KD * (erro - ultimoErro) / dt;
  ultimoErro = erro;

  roda(5, 6, BASE + correcao);
  roda(9, 10, BASE - correcao);
  delay(4);
}
`,
  },
  {
    id: 'fw-line-camera',
    name: 'Seguidor de linha com câmera (visão)',
    description: 'Lê o texto que a câmera manda pela Serial e vira conforme a posição e o ângulo da linha na foto.',
    code: `// A câmera manda uma linha por foto, como: L-12 A5 G999 V999
// L = linha (-100 esquerda, 100 direita), A = ângulo, G = marca verde, V = vítima. 999 = não achou.
// Na placa real, solte o fio do D0 para gravar o código.
const int ESQ_FRENTE = 5;
const int ESQ_RE     = 6;
const int DIR_FRENTE = 9;
const int DIR_RE     = 10;

const int BASE = 110;        // 0 a 255
const float KP = 1.5;        // força da posição da linha
const float KA = 0.8;        // força do ângulo da linha

int lado = 1;                // para onde a linha foi vista por último
unsigned long ultimaFoto = 0;

void roda(int frente, int re, int forca) {
  forca = constrain(forca, -255, 255);
  analogWrite(frente, max(forca, 0));
  analogWrite(re, max(-forca, 0));
}

void andar(int esquerda, int direita) {
  roda(ESQ_FRENTE, ESQ_RE, esquerda);
  roda(DIR_FRENTE, DIR_RE, direita);
}

// O número que vem depois de uma letra do texto
int valor(const String& foto, char letra) {
  return foto.substring(foto.indexOf(letra) + 1).toInt();
}

void setup() {
  Serial.begin(115200);
}

void loop() {
  if (Serial.available()) {
    String foto = Serial.readStringUntil('\\n');
    ultimaFoto = millis();
    int linha = valor(foto, 'L');
    int angulo = valor(foto, 'A');
    if (linha != 999) {
      lado = linha < 0 ? -1 : 1;
      int curva = linha * KP + angulo * KA;
      andar(BASE + curva, BASE - curva);
    } else {
      andar(110 * lado, -110 * lado);   // perdeu a linha: gira para o último lado
    }
  }
  if (millis() - ultimaFoto > 500) andar(0, 0);   // câmera desligada: pare
}
`,
  },
  {
    id: 'fw-obr',
    name: 'Resgate estilo OBR: falhas, cruzamento e obstáculo',
    description:
      'Segue a linha, passa reto nas falhas e nos cruzamentos e contorna a caixa que o ultrassom encontra.',
    code: `const int ESQ_FRENTE = 5;
const int ESQ_RE     = 6;
const int DIR_FRENTE = 9;
const int DIR_RE     = 10;
const int TRIG = 2;
const int ECHO = 3;

const int BASE = 120;        // 0 a 255
const int KP = 60;
const int KD = 90;
const int PERTO_CM = 9;      // distância para começar o desvio

int ultimoErro = 0;
unsigned long viuLinha = 0;  // última vez em que viu a linha
int ladoQuina = 0;           // -1 ou 1: só uma ponta da barra viu preto
unsigned long viuQuina = 0;
unsigned long mediu = 0;     // última medida do ultrassom

void setup() {
  Serial.begin(9600);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
}

void roda(int frente, int re, int forca) {
  forca = constrain(forca, -255, 255);
  analogWrite(frente, max(forca, 0));
  analogWrite(re, max(-forca, 0));
}

void andar(int esquerda, int direita) {
  roda(ESQ_FRENTE, ESQ_RE, esquerda);
  roda(DIR_FRENTE, DIR_RE, direita);
}

bool preto(int sensor) {
  return analogRead(A0 + sensor) > 450;
}

int distanciaCm() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long tempo = pulseIn(ECHO, HIGH, 6000);
  if (tempo == 0) return 400;  // sem eco: caminho livre
  return tempo / 58;
}

// Sai pela direita, dá a volta na caixa e reencontra a linha.
// Os tempos valem para este robô: com outro motor ou peso, ajuste os delays.
void desviar() {
  Serial.println("Obstaculo: desviando");
  andar(130, -130);
  delay(130);
  andar(120, 120);
  delay(120);
  andar(80, 150);
  delay(500);
  while (!preto(1) && !preto(2) && !preto(3)) {
    delay(2);
  }
  // Chegou de lado: avança até o eixo das rodas ficar na linha e gira para a direita
  andar(110, 110);
  delay(130);
  andar(90, -90);
  while (!preto(2)) {
    delay(1);
  }
  ultimoErro = 0;
}

void loop() {
  if (millis() - mediu > 60) {
    mediu = millis();
    if (distanciaCm() < PERTO_CM) desviar();
  }

  int soma = 0;
  int total = 0;
  for (int i = 0; i < 5; i++) {
    if (preto(i)) {
      soma += i - 2;
      total++;
    }
  }

  // Quina: só uma ponta vê preto. No cruzamento, as duas veem.
  if (preto(0) != preto(4)) {
    ladoQuina = preto(4) ? 1 : -1;
    viuQuina = millis();
  }

  if (total > 0) {
    int erro = soma * 10 / total;  // -20 a 20
    int correcao = (erro * KP + (erro - ultimoErro) * KD) / 10;
    andar(BASE + correcao, BASE - correcao);
    ultimoErro = erro;
    viuLinha = millis();
  } else if (viuLinha - viuQuina > 150 && millis() - viuLinha < 500) {
    andar(BASE, BASE);             // sumiu sem quina: é uma falha, siga reto
  } else if (ladoQuina < 0) {
    andar(-110, 130);              // quina à esquerda
  } else {
    andar(130, -110);
  }
  delay(5);
}
`,
  },
  {
    id: 'fw-obr-completo',
    name: 'Prova da OBR completa: verde, beco, obstáculo, rampa e chegada',
    description:
      'Junta tudo: segue a linha, passa falhas, contorna o obstáculo, obedece às marcas verdes, volta no beco sem saída e para na faixa vermelha.',
    code: `const int ESQ_FRENTE = 5;
const int ESQ_RE     = 6;
const int DIR_FRENTE = 9;
const int DIR_RE     = 10;
const int S2 = 4;
const int S3 = 7;
const int COR_ESQ = 8;
const int COR_DIR = 12;
const int TRIG = 2;
const int ECHO = 3;

const int BASE = 145;        // 0 a 255. Muito baixo, falta força na rampa
const int KP = 60;
const int KD = 160;
const int PERTO_CM = 9;      // distância para começar o desvio
const int VERDE = 1;
const int VERMELHO = 2;

int ultimoErro = 0;
unsigned long viuLinha = 0;  // última vez em que viu a linha
int ladoQuina = 0;           // -1 ou 1: só uma ponta da barra viu preto
unsigned long viuQuina = 0;
unsigned long verdeEsq = 0;  // quando cada lado viu a marca verde
unsigned long verdeDir = 0;
unsigned long mediu = 0;     // última medida do ultrassom

void setup() {
  Serial.begin(9600);
  pinMode(S2, OUTPUT);
  pinMode(S3, OUTPUT);
  pinMode(COR_ESQ, INPUT);
  pinMode(COR_DIR, INPUT);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
}

void roda(int frente, int re, int forca) {
  forca = constrain(forca, -255, 255);
  analogWrite(frente, max(forca, 0));
  analogWrite(re, max(-forca, 0));
}

void andar(int esquerda, int direita) {
  roda(ESQ_FRENTE, ESQ_RE, esquerda);
  roda(DIR_FRENTE, DIR_RE, direita);
}

bool preto(int sensor) {
  return analogRead(A0 + sensor) > 450;
}

// Pulso curto = muita luz da cor escolhida em S2 e S3
int umaCor(int saida) {
  digitalWrite(S2, LOW);
  digitalWrite(S3, LOW);
  long vermelho = pulseIn(saida, LOW, 2500);
  digitalWrite(S2, HIGH);
  digitalWrite(S3, HIGH);
  long verde = pulseIn(saida, LOW, 2500);
  if (vermelho == 0 || verde == 0) return 0;
  if (vermelho >= 90 && verde * 2 < vermelho) return VERDE;  // no preto, os dois são longos
  if (vermelho < 90 && vermelho * 2 < verde) return VERMELHO;  // no branco, os dois são curtos
  return 0;
}

// Na borda da linha, uma leitura sozinha engana. Só vale a cor vista duas vezes seguidas
int cor(int saida) {
  int vista = umaCor(saida);
  if (vista == 0) return 0;
  return umaCor(saida) == vista ? vista : 0;
}

int distanciaCm() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long tempo = pulseIn(ECHO, HIGH, 6000);
  if (tempo == 0) return 400;  // sem eco: caminho livre
  return tempo / 58;
}

// Sai pela direita, dá a volta na caixa e reencontra a linha.
// Os tempos valem para este robô: com outro motor ou peso, ajuste os delays.
void desviar() {
  Serial.println("Obstaculo: desviando");
  andar(0, 0);
  delay(200);                            // para antes: a volta sai sempre igual
  andar(130, -130);
  delay(100);
  andar(120, 120);
  delay(60);
  andar(60, 150);
  delay(300);
  while (!preto(1) && !preto(2) && !preto(3)) {
    delay(2);
  }
  // Chegou de lado: avança até o eixo das rodas ficar na linha e gira para a direita
  andar(110, 110);
  delay(130);
  andar(90, -90);
  while (!preto(2)) {
    delay(1);
  }
  ultimoErro = 0;
}

// Leva o eixo das rodas até o cruzamento e gira até achar a linha do lado certo.
// Os tempos valem para este robô: com outro motor ou peso, ajuste os delays.
void virar(int lado) {
  if (lado < 0) Serial.println("Verde: esquerda");
  else Serial.println("Verde: direita");
  andar(110, 110);
  delay(150);
  andar(100 * lado, -100 * lado);
  delay(180);                            // sai de cima da linha que segue reto
  while (!preto(2)) {
    delay(1);
  }
  ultimoErro = 0;
  verdeEsq = 0;
  verdeDir = 0;
  ladoQuina = 0;
  viuQuina = millis();
  viuLinha = millis();
}

// Gira no lugar até alguma ponta da barra ver a linha ou o tempo acabar
bool girar(int lado, int tempo) {
  unsigned long comecou = millis();
  andar(120 * lado, -120 * lado);
  while (millis() - comecou < tempo) {
    for (int i = 0; i < 5; i++) {
      if (preto(i)) return true;
    }
  }
  return false;
}

// Passou da quina: procura de um lado, depois do outro. Sem linha, volta ao rumo de antes
bool procurar(int lado) {
  if (lado == 0) lado = 1;
  return girar(lado, 210) || girar(-lado, 420) || girar(lado, 210);
}

// Duas marcas verdes: beco sem saída. Dá meia-volta e volta por onde veio.
void meiaVolta() {
  Serial.println("Beco: meia-volta");
  andar(110, 110);
  delay(150);
  andar(110, -110);
  delay(290);                            // passa da linha que cruza
  while (!preto(2)) {
    delay(1);
  }
  ultimoErro = 0;
  verdeEsq = 0;
  verdeDir = 0;
  ladoQuina = 0;
  viuQuina = millis();
  viuLinha = millis();
}

void loop() {
  if (millis() - mediu > 60) {
    mediu = millis();
    if (distanciaCm() < PERTO_CM) desviar();
  }

  int corEsq = cor(COR_ESQ);
  int corDir = cor(COR_DIR);
  if (corEsq == VERDE) verdeEsq = millis();
  if (corDir == VERDE) verdeDir = millis();
  if (corEsq == VERMELHO && corDir == VERMELHO) {
    Serial.println("Chegada");
    andar(0, 0);                         // o manual pede 5 segundos parado
    while (true) {
      delay(100);
    }
  }

  int soma = 0;
  int total = 0;
  for (int i = 0; i < 5; i++) {
    if (preto(i)) {
      soma += i - 2;
      total++;
    }
  }

  // Cruzamento com marca verde vista há pouco: obedece à marca
  bool esquerda = verdeEsq > 0 && millis() - verdeEsq < 400;
  bool direita = verdeDir > 0 && millis() - verdeDir < 400;
  if (total >= 4 && (esquerda || direita)) {
    if (esquerda && direita) meiaVolta();
    else if (esquerda) virar(-1);
    else virar(1);
    return;
  }

  // Quina: só uma ponta vê preto. No cruzamento, as duas veem.
  if (preto(0) != preto(4)) {
    ladoQuina = preto(4) ? 1 : -1;
    viuQuina = millis();
  }

  if (total > 0) {
    int erro = soma * 10 / total;  // -20 a 20
    int correcao = (erro * KP + (erro - ultimoErro) * KD) / 10;
    andar(BASE + correcao, BASE - correcao);
    ultimoErro = erro;
    viuLinha = millis();
  } else if (viuLinha - viuQuina <= 150) {
    viuQuina = 0;                  // sumiu logo depois da quina
    if (!procurar(ladoQuina)) viuLinha = millis();
  } else if (millis() - viuLinha < 500) {
    andar(BASE, BASE);             // sumiu sem quina: é uma falha, siga reto
  } else if (ladoQuina < 0) {
    andar(-110, 130);              // quina à esquerda
  } else {
    andar(130, -110);
  }
  delay(3);
}
`,
  },
  {
    id: 'fw-cor',
    name: 'Ler a cor do piso (TCS3200)',
    description: 'Mostra no Serial os pulsos de vermelho, verde e azul. Use para achar os números da sua marca verde.',
    code: `const int S2 = 4;
const int S3 = 7;
const int OUT = 8;

void setup() {
  Serial.begin(9600);
  pinMode(S2, OUTPUT);
  pinMode(S3, OUTPUT);
  pinMode(OUT, INPUT);
}

// Pulso curto = muita luz daquela cor
int ler(int s2, int s3) {
  digitalWrite(S2, s2);
  digitalWrite(S3, s3);
  delayMicroseconds(300);
  return pulseIn(OUT, LOW, 5000);
}

void loop() {
  int vermelho = ler(LOW, LOW);
  int verde = ler(HIGH, HIGH);
  int azul = ler(LOW, HIGH);

  Serial.print("R ");
  Serial.print(vermelho);
  Serial.print("  G ");
  Serial.print(verde);
  Serial.print("  B ");
  Serial.print(azul);
  if (vermelho > 90 && verde * 2 < vermelho && verde < azul) Serial.print("  VERDE");
  Serial.println();
  delay(300);
}
`,
  },
  {
    id: 'fw-obr-verde',
    name: 'Resgate estilo OBR: marca verde e rampa',
    description:
      'Segue a linha, sobe a rampa, passa reto nas falhas e vira para o lado da marca verde nos cruzamentos.',
    code: `const int ESQ_FRENTE = 5;
const int ESQ_RE     = 6;
const int DIR_FRENTE = 9;
const int DIR_RE     = 10;
const int S2 = 4;
const int S3 = 7;
const int COR_ESQ = 8;
const int COR_DIR = 12;

const int BASE = 145;        // 0 a 255. Muito baixo, falta força na rampa
const int KP = 60;
const int KD = 90;

int ultimoErro = 0;
unsigned long viuLinha = 0;  // última vez em que viu a linha
int ladoQuina = 0;           // -1 ou 1: só uma ponta da barra viu preto
unsigned long viuQuina = 0;
int ladoVerde = 0;           // -1 ou 1: lado da última marca verde
unsigned long viuVerde = 0;

void setup() {
  Serial.begin(9600);
  pinMode(S2, OUTPUT);
  pinMode(S3, OUTPUT);
  pinMode(COR_ESQ, INPUT);
  pinMode(COR_DIR, INPUT);
}

void roda(int frente, int re, int forca) {
  forca = constrain(forca, -255, 255);
  analogWrite(frente, max(forca, 0));
  analogWrite(re, max(-forca, 0));
}

void andar(int esquerda, int direita) {
  roda(ESQ_FRENTE, ESQ_RE, esquerda);
  roda(DIR_FRENTE, DIR_RE, direita);
}

bool preto(int sensor) {
  return analogRead(A0 + sensor) > 450;
}

// Pulso curto = muita luz da cor escolhida em S2 e S3
bool verde(int saida) {
  digitalWrite(S2, LOW);
  digitalWrite(S3, LOW);
  long vermelho = pulseIn(saida, LOW, 2500);
  if (vermelho < 90) return false;       // branco reflete muito vermelho
  digitalWrite(S2, HIGH);
  digitalWrite(S3, HIGH);
  long tomVerde = pulseIn(saida, LOW, 2500);
  return tomVerde > 0 && tomVerde * 2 < vermelho;  // no preto, os dois são longos
}

// Leva o eixo das rodas até o cruzamento e gira até achar a linha do lado certo.
// Os tempos valem para este robô: com outro motor ou peso, ajuste os delays.
void virar(int lado) {
  if (lado < 0) Serial.println("Verde: esquerda");
  else Serial.println("Verde: direita");
  andar(110, 110);
  delay(150);
  andar(100 * lado, -100 * lado);
  delay(180);                            // sai de cima da linha que segue reto
  while (!preto(2)) {
    delay(1);
  }
  ultimoErro = 0;
  ladoVerde = 0;
  ladoQuina = 0;
  viuLinha = millis();
}

void loop() {
  if (verde(COR_ESQ)) {
    ladoVerde = -1;
    viuVerde = millis();
  } else if (verde(COR_DIR)) {
    ladoVerde = 1;
    viuVerde = millis();
  }

  int soma = 0;
  int total = 0;
  for (int i = 0; i < 5; i++) {
    if (preto(i)) {
      soma += i - 2;
      total++;
    }
  }

  // Cruzamento com marca verde vista há pouco: obedece à marca
  if (total >= 4 && ladoVerde != 0 && millis() - viuVerde < 400) {
    virar(ladoVerde);
    return;
  }

  // Quina: só uma ponta vê preto. No cruzamento, as duas veem.
  if (preto(0) != preto(4)) {
    ladoQuina = preto(4) ? 1 : -1;
    viuQuina = millis();
  }

  if (total > 0) {
    int erro = soma * 10 / total;  // -20 a 20
    int correcao = (erro * KP + (erro - ultimoErro) * KD) / 10;
    andar(BASE + correcao, BASE - correcao);
    ultimoErro = erro;
    viuLinha = millis();
  } else if (viuLinha - viuQuina > 150 && millis() - viuLinha < 500) {
    andar(BASE, BASE);             // sumiu sem quina: é uma falha, siga reto
  } else if (ladoQuina < 0) {
    andar(-110, 130);              // quina à esquerda
  } else {
    andar(130, -110);
  }
  delay(3);
}
`,
  },
  {
    id: 'fw-sumo',
    name: 'Mini-Sumô: procurar e empurrar',
    description: 'Gira até achar o oponente com o ultrassom, avança e volta quando vê a borda branca do dojô.',
    code: `const int ESQ_FRENTE = 5;
const int ESQ_RE     = 6;
const int DIR_FRENTE = 7;
const int DIR_RE     = 8;
const int TRIG = 9;
const int ECHO = 10;
const int ALCANCE_CM = 60;

void setup() {
  Serial.begin(9600);
  for (int pino = 5; pino <= 9; pino++) pinMode(pino, OUTPUT);
  // Na competição, espere os 5 segundos da regra aqui: delay(5000);
}

int distancia() {
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  unsigned long us = pulseIn(ECHO, HIGH, 12000);
  if (us == 0) return 999;
  return us / 58;
}

// 1 = frente, -1 = ré, 0 = parada
void rodas(int esquerda, int direita) {
  digitalWrite(ESQ_FRENTE, esquerda > 0);
  digitalWrite(ESQ_RE, esquerda < 0);
  digitalWrite(DIR_FRENTE, direita > 0);
  digitalWrite(DIR_RE, direita < 0);
}

// Branco lê baixo: é a borda do dojô
bool naBorda() {
  return analogRead(A0) < 500 || analogRead(A1) < 500;
}

void loop() {
  if (naBorda()) {
    Serial.println("Borda! Voltando");
    rodas(-1, -1);
    delay(350);
  } else if (distancia() < ALCANCE_CM) {
    rodas(1, 1);
  } else {
    rodas(1, -1);  // gira procurando
  }
}
`,
  },
  ...LIBRARY_PRESETS,
];
