import { describe, expect, it } from 'vitest';
import { AvrSimulationRunner, HOST_CLASSES, compileArduinoSubsetToAvr, type BenchDevice } from '@lacor/sim-kernel';

const dev = (kind: string, pins: Record<string, number>, attrs: Record<string, unknown> = {}, i2c = false): BenchDevice => ({ id: 'p1', kind, pins, attrs, i2c });
const bus = (kind: string, attrs: Record<string, unknown> = {}) => dev(kind, { SDA: 18, SCL: 19 }, attrs, true);

function run(code: string, devices: BenchDevice[], ms = 200, volts: Record<string, number> = {}) {
  const c = compileArduinoSubsetToAvr(code);
  if (!c.ok) throw new Error(`linha ${c.line}: ${c.error}`);
  const runner = new AvrSimulationRunner();
  let serial = '';
  const notes: string[] = [];
  runner.onSerialByte((b) => (serial += String.fromCharCode(b)));
  runner.onNote((n) => notes.push(n));
  runner.loadWords(c.flashWords);
  runner.setDevices(devices);
  runner.setDeviceVolts(volts);
  runner.stepCycles(16_000 * ms);
  return { runner, notes, serial: () => serial, view: (id = 'p1') => runner.deviceState.views.get(id) as never as Record<string, never> };
}
const sketch = (top: string, setup: string, loop = '') => `${top}\nvoid setup() {\n Serial.begin(115200);\n${setup}\n}\nvoid loop() {\n${loop}\n}`;

describe('bibliotecas do código falam com a peça ligada', () => {
  it('DHT22 lê a temperatura escolhida e avisa quando o fio está no pino errado', () => {
    const code = sketch('#include <DHT.h>\n#define DHTPIN 2\n#define DHTTYPE DHT22\nDHT dht(DHTPIN, DHTTYPE);', 'dht.begin();\nfloat t = dht.readTemperature();\nif (isnan(t)) Serial.println("sem sensor");\nelse { Serial.println(t); Serial.println(dht.readHumidity(), 1); }');
    expect(run(code, [dev('sensor.dht22', { DATA: 2 }, { tempC: 31.5, humidityPct: 48 })]).serial()).toBe('31.50\n48.0\n');
    const wrong = run(code, [dev('sensor.dht22', { DATA: 3 }, { tempC: 31.5 })]);
    expect(wrong.serial()).toBe('sem sensor\n');
    expect(wrong.notes).toHaveLength(1);
    expect(wrong.notes[0]).toContain('pino 2');
  });

  it('LCD mostra texto, número e limpa', () => {
    const code = sketch('#include <Wire.h>\n#include <LiquidCrystal_I2C.h>\nLiquidCrystal_I2C lcd(0x27, 16, 2);\nint n = 42;', 'lcd.init();\nlcd.backlight();\nlcd.print("Ola LACOR");\nlcd.setCursor(3, 1);\nlcd.print(n);\nlcd.print(1.5);\nSerial.print("fim");');
    const r = run(code, [bus('display.lcd1602')]);
    expect(r.view().rows).toEqual(['Ola LACOR       ', '   421.50       ']);
    expect(r.view().light).toBe(true);
    expect(r.serial()).toBe('fim');
  });

  it('função que escreve na Serial não vaza para a tela', () => {
    const code = sketch('LiquidCrystal_I2C lcd(0x27, 16, 2);\nint ler() { Serial.print("lendo"); return 7; }', 'lcd.init();\nlcd.print(ler());');
    const r = run(code, [bus('display.lcd1602')]);
    expect(r.serial()).toBe('lendo');
    expect((r.view().rows as string[])[0].trim()).toBe('7');
  });

  it('NeoPixel acende a cor pedida', () => {
    const code = sketch('Adafruit_NeoPixel fita(8, 6, NEO_GRB + NEO_KHZ800);', 'fita.begin();\nfor (int i = 0; i < 8; i++) fita.setPixelColor(i, fita.Color(255, i, 0));\nfita.show();');
    expect(run(code, [dev('indicator.neopixel.8', { DIN: 6 })]).view().colors).toEqual(Array.from({ length: 8 }, (_, i) => 0xff0000 | (i << 8)));
  });

  it('Wire conversa com registradores: MPU6050 e relógio', () => {
    const code = sketch('#include <Wire.h>', 'Wire.begin();\nWire.beginTransmission(0x68);\nWire.write(0x3B);\nSerial.println(Wire.endTransmission());\nWire.requestFrom(0x68, 6);\nint x = (Wire.read() << 8) | Wire.read();\nint y = (Wire.read() << 8) | Wire.read();\nint z = (Wire.read() << 8) | Wire.read();\nSerial.println(x);\nSerial.println(z);\nWire.beginTransmission(0x10);\nSerial.println(Wire.endTransmission());');
    const [ok, x, z, nobody] = run(code, [bus('sensor.imu.mpu6050', { tiltXDeg: 30 })]).serial().trim().split('\n').map(Number);
    expect([ok, nobody]).toEqual([0, 2]);
    expect(x).toBeCloseTo(8192, -1);
    expect(z).toBeGreaterThan(14000);
  });

  it('MPU6050 da Adafruit preenche os eventos', () => {
    const code = sketch('Adafruit_MPU6050 mpu;', 'if (!mpu.begin()) Serial.println("nao");\nsensors_event_t a, g, temp;\nmpu.getEvent(&a, &g, &temp);\nSerial.println(a.acceleration.z);\nSerial.println(temp.temperature, 1);');
    expect(run(code, [bus('sensor.imu.mpu6050', { tempC: 27 })]).serial()).toBe('9.81\n27.0\n');
  });

  it('teclado 4x4 entrega a tecla uma vez por aperto', () => {
    const code = sketch("#include <Keypad.h>\nconst byte L = 4;\nconst byte C = 4;\nchar teclas[L][C] = {{'1','2','3','A'},{'4','5','6','B'},{'7','8','9','C'},{'*','0','#','D'}};\nbyte linhas[L] = {9, 8, 7, 6};\nbyte colunas[C] = {5, 4, 3, 2};\nKeypad teclado = Keypad(makeKeymap(teclas), linhas, colunas, L, C);", '', 'char t = teclado.getKey();\nif (t) Serial.print(t);');
    const pins = { R1: 9, R2: 8, R3: 7, R4: 6, C1: 5, C2: 4, C3: 3, C4: 2 };
    expect(run(code, [dev('input.keypad.4x4', pins, { key7: true })]).serial()).toBe('6');
  });

  it('teclado também funciona varrendo os pinos na mão', () => {
    const code = sketch('', 'pinMode(5, INPUT_PULLUP);\npinMode(4, INPUT_PULLUP);\npinMode(9, OUTPUT);\npinMode(8, OUTPUT);\ndigitalWrite(9, LOW);\ndigitalWrite(8, HIGH);\nSerial.print(digitalRead(5));\nSerial.print(digitalRead(4));\ndigitalWrite(9, HIGH);\ndigitalWrite(8, LOW);\nSerial.print(digitalRead(4));');
    expect(run(code, [dev('input.keypad.4x4', { R1: 9, R2: 8, C1: 5, C2: 4 }, { key2: true })]).serial()).toBe('101');
  });

  it('74HC595 recebe o byte do shiftOut e o segundo em cascata recebe o que sobra', () => {
    const top = 'void manda(byte v) { shiftOut(11, 13, MSBFIRST, v); }';
    const code = sketch(top, 'pinMode(11, OUTPUT);\npinMode(13, OUTPUT);\npinMode(10, OUTPUT);\ndigitalWrite(10, LOW);\nmanda(0x81);\nmanda(0x0F);\ndigitalWrite(10, HIGH);');
    const a = dev('ic.74hc595', { SER: 11, SRCLK: 13, RCLK: 10 });
    const b = { ...dev('ic.74hc595', { SRCLK: 13, RCLK: 10 }), id: 'p2', from: 'p1' };
    const { outputs } = run(code, [b, a]).runner.deviceState;
    const byte = (id: string) => [...'HGFEDCBA'].map((q) => outputs[`${id}/Q${q}`]).join('');
    expect(byte('p1')).toBe('00001111');
    expect(byte('p2')).toBe('10000001');
  });

  it('motor de passo gira o ângulo certo com a Stepper e com o A4988', () => {
    const r = run(sketch('#include <Stepper.h>\nStepper motor(2048, 8, 10, 9, 11);', 'motor.setSpeed(15);\nmotor.step(512);'), [dev('actuator.stepper.28byj', { IN1: 8, IN2: 9, IN3: 10, IN4: 11 })], 1500);
    expect(Math.abs(Number(r.view().deg))).toBeGreaterThan(88);
    expect(Math.abs(Number(r.view().deg))).toBeLessThan(92);
    const s = run(sketch('', 'pinMode(3, OUTPUT);\npinMode(4, OUTPUT);\ndigitalWrite(4, HIGH);\nfor (int i = 0; i < 50; i++) { digitalWrite(3, HIGH); delayMicroseconds(500); digitalWrite(3, LOW); delayMicroseconds(500); }'), [dev('driver.a4988', { STEP: 3, DIR: 4 })]);
    expect(Number(s.view().deg)).toBeCloseTo(90);
  });

  it('OLED, TM1637, matriz e balança', () => {
    const oled = run(sketch('Adafruit_SSD1306 tela(128, 64, &Wire, -1);', 'tela.begin(SSD1306_SWITCHCAPVCC, 0x3C);\ntela.clearDisplay();\ntela.setTextSize(2);\ntela.setTextColor(SSD1306_WHITE);\ntela.setCursor(0, 10);\ntela.println("Oi");\ntela.print(12);\ntela.display();'), [bus('display.oled.ssd1306')]);
    expect((oled.view().ops as Array<{ op: string; text?: string; y?: number }>).filter((o) => o.op === 'text').map((o) => [o.text, o.y])).toEqual([['Oi', 10], ['12', 26]]);
    expect(run(sketch('TM1637Display d(2, 3);', 'd.setBrightness(5);\nd.showNumberDec(-7);'), [dev('display.tm1637', { CLK: 2, DIO: 3 })]).view().segments).toEqual([0, 0, 0x40, 0x07]);
    expect(run(sketch('LedControl m = LedControl(12, 11, 10, 1);', 'm.shutdown(0, false);\nm.clearDisplay(0);\nm.setLed(0, 2, 0, true);\nm.setRow(0, 7, B11110000);'), [dev('display.max7219', { DIN: 12, CLK: 11, CS: 10 })]).view().rows).toEqual([0, 0, 0x80, 0, 0, 0, 0, 0xf0]);
    expect(run(sketch('HX711 balanca;', 'balanca.begin(3, 2);\nbalanca.set_scale(420.0);\nSerial.println(balanca.get_units(5), 0);'), [dev('sensor.loadcell', { DT: 3, SCK: 2 }, { weightG: 500 })]).serial()).toBe('701\n');
  });

  it('DS18B20, cor, relógio, distância e infravermelho', () => {
    expect(run(sketch('OneWire fio(4);\nDallasTemperature s(&fio);', 's.begin();\ns.requestTemperatures();\nSerial.println(s.getTempCByIndex(0));'), [dev('sensor.temp.ds18b20', { DATA: 4 }, { tempC: 18.25 })]).serial()).toBe('18.25\n');
    expect(run(sketch('Adafruit_TCS34725 cor = Adafruit_TCS34725(TCS34725_INTEGRATIONTIME_50MS, TCS34725_GAIN_4X);', 'cor.begin();\nuint16_t r, g, b, c;\ncor.getRawData(&r, &g, &b, &c);\nSerial.println(r > g && r > b);'), [bus('sensor.color.tcs34725', { surface: 'vermelho' })]).serial()).toBe('1\n');
    const clock = run(sketch('RTC_DS3231 rtc;', 'rtc.begin();\nrtc.adjust(DateTime(2027, 3, 15, 10, 30, 0));\nDateTime agora = rtc.now();\nSerial.print(agora.year());\nSerial.print(agora.month());\nSerial.print(agora.hour());\nSerial.print(rtc.now().minute());'), [bus('module.rtc')]);
    expect(clock.serial()).toBe('202731030');
    expect(run(sketch('VL53L0X laser;', 'laser.init();\nSerial.println(laser.readRangeSingleMillimeters());'), [bus('sensor.tof.vl53l0x', { distanceCm: 12 })]).serial()).toBe('120\n');
    expect(run(sketch('#include <IRremote.hpp>', 'IrReceiver.begin(5, ENABLE_LED_FEEDBACK);', 'if (IrReceiver.decode()) { Serial.println(IrReceiver.decodedIRData.command, HEX); IrReceiver.resume(); }'), [dev('sensor.ir.receiver', { S: 5 }, { pressed: true, remoteKey: 1 })]).serial()).toBe('C\n');
  });

  it('erro no uso vira recado com a linha', () => {
    const bad = (code: string) => compileArduinoSubsetToAvr(code);
    expect(bad(sketch('DHT d(2, DHT11);', 'd.voar();'))).toMatchObject({ ok: false, line: 4 });
    expect(bad(sketch('Servo s;\nAdafruit_SSD1306 t(128);', ''))).toMatchObject({ ok: false });
  });

  it('nenhum nome de biblioteca se repete', () => {
    const names = HOST_CLASSES.flatMap((k) => k.names);
    expect(new Set(names).size).toBe(names.length);
  });
});
