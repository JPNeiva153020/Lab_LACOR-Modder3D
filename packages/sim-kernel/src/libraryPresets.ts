import type { FirmwarePreset } from './firmwarePresets.js';

/** Programas prontos com as bibliotecas mais usadas. Os mesmos rodam na placa real. */
export const LIBRARY_PRESETS: FirmwarePreset[] = [
  {
    id: 'fw-termometro-lcd',
    name: 'Termômetro com DHT22 e LCD',
    description: 'Lê temperatura e umidade e escreve nas duas linhas do LCD.',
    code: `#include <DHT.h>
#include <LiquidCrystal_I2C.h>

DHT dht(2, DHT22);
LiquidCrystal_I2C lcd(0x27, 16, 2);

void setup() {
  Serial.begin(9600);
  dht.begin();
  lcd.init();
  lcd.backlight();
}

void loop() {
  float temperatura = dht.readTemperature();
  float umidade = dht.readHumidity();

  if (isnan(temperatura)) {
    Serial.println("DHT22 sem resposta: confira os fios");
  } else {
    lcd.setCursor(0, 0);
    lcd.print("Temp: ");
    lcd.print(temperatura, 1);
    lcd.print(" C  ");
    lcd.setCursor(0, 1);
    lcd.print("Umid: ");
    lcd.print(umidade, 0);
    lcd.print(" %  ");
    Serial.println(temperatura);
  }
  delay(1000);
}
`,
  },
  {
    id: 'fw-trena-oled',
    name: 'Trena com ultrassom e OLED',
    description: 'Mostra a distância em centímetros e uma barra que cresce.',
    code: `#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

const int TRIG = 7;
const int ECHO = 8;
Adafruit_SSD1306 tela(128, 64, &Wire, -1);

void setup() {
  Serial.begin(9600);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  tela.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  tela.setTextColor(SSD1306_WHITE);
}

void loop() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long tempo = pulseIn(ECHO, HIGH, 30000);
  int cm = tempo / 58;

  tela.clearDisplay();
  tela.setTextSize(1);
  tela.setCursor(0, 0);
  tela.print("Distancia");
  tela.setTextSize(3);
  tela.setCursor(0, 16);
  tela.print(cm);
  tela.print(" cm");
  int barra = constrain(map(cm, 0, 200, 0, 124), 0, 124);
  tela.drawRect(0, 50, 128, 12, SSD1306_WHITE);
  tela.fillRect(2, 52, barra, 8, SSD1306_WHITE);
  tela.display();

  Serial.println(cm);
  delay(150);
}
`,
  },
  {
    id: 'fw-fita-led',
    name: 'Cores na barra de LEDs',
    description: 'O potenciômetro percorre as cores e um ponto claro passeia pela barra.',
    code: `#include <Adafruit_NeoPixel.h>

const int QUANTOS = 8;
Adafruit_NeoPixel barra(QUANTOS, 6, NEO_GRB + NEO_KHZ800);
int ponto = 0;

void setup() {
  barra.begin();
  barra.setBrightness(180);
  barra.show();
}

void loop() {
  int posicao = analogRead(A0);
  int vermelho = map(posicao, 0, 1023, 255, 0);
  int azul = map(posicao, 0, 1023, 0, 255);

  for (int i = 0; i < QUANTOS; i++) {
    if (i == ponto) barra.setPixelColor(i, barra.Color(255, 255, 255));
    else barra.setPixelColor(i, barra.Color(vermelho, 40, azul));
  }
  barra.show();

  ponto = (ponto + 1) % QUANTOS;
  delay(120);
}
`,
  },
  {
    id: 'fw-cofre-teclado',
    name: 'Cofre com teclado, LCD e servo',
    description: 'A senha 2580 destranca por três segundos. O * apaga o que foi digitado.',
    code: `#include <Keypad.h>
#include <Servo.h>
#include <LiquidCrystal_I2C.h>

char teclas[4][4] = {
  {'1', '2', '3', 'A'},
  {'4', '5', '6', 'B'},
  {'7', '8', '9', 'C'},
  {'*', '0', '#', 'D'}
};
byte linhas[4] = {2, 3, 4, 5};
byte colunas[4] = {6, 7, 8, 9};
Keypad teclado = Keypad(makeKeymap(teclas), linhas, colunas, 4, 4);
LiquidCrystal_I2C lcd(0x27, 16, 2);
Servo trava;

char senha[5] = "2580";
int certas = 0;
int digitadas = 0;

void recomecar() {
  certas = 0;
  digitadas = 0;
  lcd.clear();
  lcd.print("Digite a senha");
  lcd.setCursor(0, 1);
}

void setup() {
  trava.attach(10);
  trava.write(0);
  lcd.init();
  lcd.backlight();
  recomecar();
}

void loop() {
  char tecla = teclado.getKey();
  if (!tecla) return;
  if (tecla == '*') {
    recomecar();
    return;
  }

  lcd.print("*");
  if (tecla == senha[digitadas]) certas++;
  digitadas++;
  if (digitadas < 4) return;

  lcd.clear();
  if (certas == 4) {
    lcd.print("Aberto!");
    trava.write(90);
    delay(3000);
    trava.write(0);
  } else {
    lcd.print("Senha errada");
    delay(1200);
  }
  recomecar();
}
`,
  },
  {
    id: 'fw-relogio-digital',
    name: 'Relógio com DS3231 e TM1637',
    description: 'Mostra hora e minuto, com os dois pontos piscando a cada segundo.',
    code: `#include <Wire.h>
#include <RTClib.h>
#include <TM1637Display.h>

RTC_DS3231 rtc;
TM1637Display visor(2, 3);

void setup() {
  Serial.begin(9600);
  rtc.begin();
  visor.setBrightness(5);
}

void loop() {
  DateTime agora = rtc.now();
  int valor = agora.hour() * 100 + agora.minute();

  if (agora.second() % 2 == 0) visor.showNumberDecEx(valor, 0b01000000, true);
  else visor.showNumberDec(valor, true);

  delay(200);
}
`,
  },
  {
    id: 'fw-motor-passo',
    name: 'Motor de passo segue o potenciômetro',
    description: 'Uma volta do 28BYJ-48 tem 2048 passos. O ponteiro vai ao ângulo escolhido.',
    code: `#include <Stepper.h>

const int PASSOS = 2048;
Stepper motor(PASSOS, 8, 10, 9, 11);
int atual = 0;

void setup() {
  Serial.begin(9600);
  motor.setSpeed(12);
}

void loop() {
  int destino = map(analogRead(A0), 0, 1023, 0, 1536);
  int falta = destino - atual;

  if (abs(falta) > 12) {
    int passo = constrain(falta, -32, 32);
    motor.step(passo);
    atual = atual + passo;
    Serial.println(atual * 360L / PASSOS);
  }
}
`,
  },
];
