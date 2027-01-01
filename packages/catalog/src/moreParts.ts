import type { ComponentManifest, PinSpec } from '@lacor/schema';

/**
 * Peças descritas em uma linha cada. As medidas são as nominais dos módulos mais vendidos:
 * placas de outros fabricantes podem mudar alguns milímetros.
 */
const PITCH = 2.54;

/** Letra do pino → tipo e tensões. */
const PIN_KINDS: Record<string, Pick<PinSpec, 'type'> & Partial<PinSpec>> = {
  /** alimentação que a peça recebe */
  p: { type: 'power' },
  /** alimentação que a peça entrega */
  p3: { type: 'power', nominalVoltageV: 3 },
  p33: { type: 'power', nominalVoltageV: 3.3 },
  p37: { type: 'power', nominalVoltageV: 3.7 },
  p45: { type: 'power', nominalVoltageV: 4.5 },
  p5: { type: 'power', nominalVoltageV: 5 },
  p74: { type: 'power', nominalVoltageV: 7.4 },
  p9: { type: 'power', nominalVoltageV: 9 },
  p12: { type: 'power', nominalVoltageV: 12 },
  p24: { type: 'power', nominalVoltageV: 24 },
  p32: { type: 'power', nominalVoltageV: 3.2 },
  p48: { type: 'power', nominalVoltageV: 4.8 },
  p6: { type: 'power', nominalVoltageV: 6 },
  p111: { type: 'power', nominalVoltageV: 11.1 },
  p148: { type: 'power', nominalVoltageV: 14.8 },
  p222: { type: 'power', nominalVoltageV: 22.2 },
  g: { type: 'ground' },
  a: { type: 'analog' },
  /** entrada digital de 5 V */
  d: { type: 'digital', logicMaxV: 5.5 },
  /** entrada digital que queima com 5 V */
  m: { type: 'digital', logicMaxV: 3.6 },
  /** saídas digitais */
  o5: { type: 'digital', logicVoltageV: 5 },
  o3: { type: 'digital', logicVoltageV: 3.3 },
  /** pinos de placa: 5 V e 3,3 V */
  b5: { type: 'digital', logicVoltageV: 5, logicMaxV: 5.5, maxCurrentMa: 40 },
  w5: { type: 'pwm', logicVoltageV: 5, logicMaxV: 5.5, maxCurrentMa: 40 },
  b3: { type: 'pwm', logicVoltageV: 3.3, logicMaxV: 3.6, maxCurrentMa: 20 },
  /** só entra sinal */
  i3: { type: 'analog', logicMaxV: 3.6 },
  da: { type: 'i2c_sda', logicMaxV: 5.5 },
  cl: { type: 'i2c_scl', logicMaxV: 5.5 },
  da3: { type: 'i2c_sda', logicMaxV: 3.6 },
  cl3: { type: 'i2c_scl', logicMaxV: 3.6 },
  x: { type: 'passive' },
  /** motores e contatos */
  s: { type: 'special' },
};

/** "VCC p|GND g|OUT o5 OUT (0V = chama)": id, letra do tipo e, se for outro, o nome. */
export function row(text: string, z: number, options: { y?: number; pitch?: number; centerX?: number } = {}): PinSpec[] {
  const { y = 2.5, pitch = PITCH, centerX = 0 } = options;
  const items = text.split('|');
  return items.map((item, i) => {
    const [id, kind, ...name] = item.trim().split(' ');
    return {
      id,
      name: name.join(' ') || id,
      ...PIN_KINDS[kind],
      posMm: [Number((centerX + (i - (items.length - 1) / 2) * pitch).toFixed(2)), y, z],
    };
  });
}

export type Volts = [min: number, max: number, logic?: number, currentMa?: number];

export interface Extra {
  attrs?: ComponentManifest['defaultAttrs'];
  stallMa?: number;
  holes?: Array<[x: number, z: number, diameter: number]>;
}

export const part = (
  id: string,
  name: string,
  shortName: string,
  category: ComponentManifest['category'],
  [width, depth, height]: [number, number, number],
  massGrams: number,
  volts: Volts | null,
  pins: PinSpec[],
  description: string,
  { attrs = {}, stallMa, holes = [] }: Extra = {},
): ComponentManifest => ({
  id,
  version: '1.0.0',
  name,
  shortName,
  description,
  category,
  tier: 'free',
  physical: {
    dimensionsMm: { width, depth, height },
    massGrams,
    centerOfMassMm: [0, Number((height / 3).toFixed(1)), 0],
    mountHoles: holes.map(([x, z, diameterMm], i) => ({ id: `h${i + 1}`, posMm: [x, 0, z], diameterMm })),
    cadCutoutProfile: { type: 'rect', widthMm: width + 0.6, depthMm: depth + 0.6, toleranceMm: 0.3 },
  },
  electrical: volts ? { vccMinV: volts[0], vccMaxV: volts[1], logicLevelV: volts[2], maxCurrentMa: volts[3], stallCurrentMa: stallMa } : { stallCurrentMa: stallMa },
  pins,
  defaultAttrs: attrs,
});

/** Mesma conta para cima e para baixo dos dois lados da placa. */
export const corners = (x: number, z: number, d: number): Extra['holes'] => [[-x, -z, d], [x, -z, d], [-x, z, d], [x, z, d]];

const NANO_TOP = 'D12 b5|D11 w5 D11 (PWM)|D10 w5 D10 (PWM)|D9 w5 D9 (PWM)|D8 b5|D7 b5|D6 w5 D6 (PWM)|D5 w5 D5 (PWM)|D4 b5|D3 w5 D3 (PWM)|D2 b5|GND_1 g GND|RST x RST|D0 b5 D0 (RX)|D1 b5 D1 (TX)';
const NANO_BOTTOM = 'D13 b5 D13 (LED)|3V3 p33 3.3V|AREF x|A0 a|A1 a|A2 a|A3 a|A4 a A4 (SDA)|A5 a A5 (SCL)|A6 a|A7 a|5V p5|RST_2 x RST|GND_2 g GND|VIN p VIN (7–12V)';
const MEGA_TOP =
  'SCL b5 SCL (D21)|SDA b5 SDA (D20)|AREF x|GND_3 g GND|D13 w5 D13 (LED)|D12 w5|D11 w5|D10 w5|D9 w5|D8 w5|D7 w5|D6 w5|D5 w5|D4 w5|D3 w5|D2 w5|D1 b5 D1 (TX)|D0 b5 D0 (RX)|D14 b5 D14 (TX3)|D15 b5 D15 (RX3)|D16 b5 D16 (TX2)|D17 b5 D17 (RX2)|D18 b5 D18 (TX1)|D19 b5 D19 (RX1)';
const MEGA_BOTTOM =
  'IOREF x|RST x RESET|3V3 p33 3.3V|5V p5|GND_1 g GND|GND_2 g GND|VIN p VIN (7–12V)|A0 a|A1 a|A2 a|A3 a|A4 a|A5 a|A6 a|A7 a|A8 a|A9 a|A10 a|A11 a|A12 a|A13 a|A14 a|A15 a';
const ESP32_TOP = 'VIN p5 VIN (5V)|GND_1 g GND|D13 b3 GPIO13|D12 b3 GPIO12|D14 b3 GPIO14|D27 b3 GPIO27|D26 b3 GPIO26|D25 b3 GPIO25|D33 b3 GPIO33|D32 b3 GPIO32|D35 i3 GPIO35 (só entrada)|D34 i3 GPIO34 (só entrada)|VN i3 GPIO39|VP i3 GPIO36|EN x EN';
const ESP32_BOTTOM = '3V3 p33 3.3V|GND_2 g GND|D15 b3 GPIO15|D2 b3 GPIO2 (LED)|D4 b3 GPIO4|RX2 b3 GPIO16|TX2 b3 GPIO17|D5 b3 GPIO5|D18 b3 GPIO18|D19 b3 GPIO19|D21 b3 GPIO21 (SDA)|RX0 b3 GPIO3|TX0 b3 GPIO1|D22 b3 GPIO22 (SCL)|D23 b3 GPIO23';
const NODEMCU_TOP = 'A0 i3|RSV_1 x RSV|RSV_2 x RSV|SD3 b3|SD2 b3|SD1 x|CMD x|SD0 x|CLK x|GND_1 g GND|3V3_1 p33 3.3V|EN x|RST x|GND_2 g GND|VIN p5 VIN (5V)';
const NODEMCU_BOTTOM = 'D0 b3 D0 (GPIO16)|D1 b3 D1 (SCL)|D2 b3 D2 (SDA)|D3 b3 D3 (GPIO0)|D4 b3 D4 (LED)|3V3_2 p33 3.3V|GND_3 g GND|D5 b3|D6 b3|D7 b3|D8 b3|RX b3|TX b3|GND_4 g GND|3V3_3 p33 3.3V';
const PICO_TOP = 'VBUS p5 VBUS (5V)|VSYS p VSYS|GND_1 g GND|EN x 3V3_EN|3V3 p33 3.3V|VREF x|GP28 b3 GP28 (ADC2)|AGND g AGND|GP27 b3 GP27 (ADC1)|GP26 b3 GP26 (ADC0)|RUN x|GP22 b3|GND_2 g GND|GP21 b3|GP20 b3|GP19 b3|GP18 b3|GND_3 g GND|GP17 b3|GP16 b3';
const PICO_BOTTOM = 'GP0 b3|GP1 b3|GND_4 g GND|GP2 b3|GP3 b3|GP4 b3 GP4 (SDA)|GP5 b3 GP5 (SCL)|GND_5 g GND|GP6 b3|GP7 b3|GP8 b3|GP9 b3|GND_6 g GND|GP10 b3|GP11 b3|GP12 b3|GP13 b3|GND_7 g GND|GP14 b3|GP15 b3';

const ANALOG_DIGITAL = 'VCC p|GND g|DO o5 DO (Digital)|AO a AO (Analógico)';
const I2C = 'VCC p|GND g|SCL cl|SDA da';

export const MORE_PARTS: ComponentManifest[] = [
  // ---------- placas ----------
  part('board.arduino.nano', 'Arduino Nano', 'Nano', 'mcu', [45, 18, 8], 7, [7, 12, 5], [...row(NANO_TOP, -7.62), ...row(NANO_BOTTOM, 7.62)],
    'O mesmo processador do Uno em uma placa que encaixa na protoboard. O código roda no simulador igual ao do Uno.'),
  part('board.arduino.mega', 'Arduino Mega 2560', 'Mega 2560', 'mcu', [101.6, 53.3, 15], 37, [7, 12, 5], [...row(MEGA_TOP, -24.1, { y: 10.2, centerX: 12 }), ...row(MEGA_BOTTOM, 24.1, { y: 10.2, centerX: 14 })],
    'Placa com muitos pinos e 4 seriais. O simulador roda o código nos pinos D0 a D13 e A0 a A5; os outros servem para conferir as ligações.'),
  part('board.esp32.devkit', 'ESP32 DevKit V1', 'ESP32', 'mcu', [51.5, 28.4, 9], 10, [5, 5.5, 3.3], [...row(ESP32_TOP, -12.7), ...row(ESP32_BOTTOM, 12.7)],
    'Wi-Fi e Bluetooth, dois núcleos e lógica de 3,3V: nunca ligue 5V direto em um GPIO.'),
  part('board.esp8266.nodemcu', 'NodeMCU ESP8266', 'NodeMCU', 'mcu', [48, 25.6, 9], 8, [5, 5.5, 3.3], [...row(NODEMCU_TOP, -11.43), ...row(NODEMCU_BOTTOM, 11.43)],
    'Wi-Fi de baixo custo com lógica de 3,3V e uma entrada analógica.'),
  part('board.rpi.pico', 'Raspberry Pi Pico', 'Pico', 'mcu', [51, 21, 4], 3, [1.8, 5.5, 3.3], [...row(PICO_TOP, -8.89), ...row(PICO_BOTTOM, 8.89)],
    'Placa RP2040 com 26 pinos de uso geral em 3,3V. Programa em MicroPython ou C++.'),

  // ---------- energia ----------
  part('power.battery.9v', 'Bateria 9V com Clip', 'Bateria 9V', 'base', [48.5, 26.5, 17.5], 46, null, row('VCC p9 +9V (Vermelho)|GND g GND (Preto)', 16, { y: 6, pitch: 5.08 }),
    'Boa para o VIN do Arduino. Fraca para motores: entrega pouca corrente.'),
  part('power.battery.3xaa', 'Suporte 3× Pilhas AA (4,5V)', '3× AA', 'base', [58, 47, 16], 80, null, row('VCC p45 +4,5V (Vermelho)|GND g GND (Preto)', 25, { y: 6, pitch: 5.08 }),
    'Energia separada para servos pequenos e motores de 3 a 6V.'),
  part('power.battery.18650', 'Suporte 1× 18650 (3,7V)', '1× 18650', 'base', [77, 21, 20], 55, null, row('VCC p37 +3,7V (Vermelho)|GND g GND (Preto)', 12.5, { y: 6, pitch: 5.08 }),
    'Bateria de lítio recarregável. Use carregador próprio e nunca encoste os dois fios.'),
  part('power.battery.18650x2', 'Suporte 2× 18650 (7,4V)', '2× 18650', 'base', [77, 41, 20], 108, null, row('VCC p74 +7,4V (Vermelho)|GND g GND (Preto)', 22.5, { y: 6, pitch: 5.08 }),
    'Duas baterias de lítio em série: energia de sobra para robôs com ponte H.'),
  part('power.battery.cr2032', 'Bateria CR2032 com Suporte', 'CR2032', 'base', [22, 28, 8], 5, null, row('VCC p3 +3V|GND g GND', 12.7),
    'Bateria tipo moeda para relógios e circuitos que gastam muito pouco.'),
  part('power.module.mb102', 'Fonte para Protoboard MB102', 'Fonte MB102', 'base', [53, 33, 14], 13, null, row('5V p5|3V3 p33 3.3V|GND g', 14),
    'Entrega 5V e 3,3V a partir de um adaptador de 6,5 a 12V ou de um cabo USB.'),
  part('power.regulator.lm2596', 'Regulador LM2596 (saída 5V)', 'LM2596', 'base', [43, 21, 14], 11, [7, 40], row('IN+ p IN+ (7–40V)|IN- g IN−|OUT- g OUT−|OUT+ p5 OUT+ (5V)', 8.6, { pitch: 7.62 }),
    'Baixa a tensão da bateria para 5V sem esquentar muito, com até 2A. Ajuste a saída no parafuso antes de ligar a placa.'),
  part('power.regulator.ams1117', 'Regulador AMS1117 3,3V', 'AMS1117', 'base', [25, 11, 7], 2, [4.5, 12], row('VIN p VIN (4,5–12V)|GND g|OUT p33 OUT (3,3V)', 3.8),
    'Transforma 5V em 3,3V para sensores e rádios, com até 800 mA.'),

  // ---------- motores e drivers ----------
  part('actuator.servo.sg90', 'Micro Servo SG90', 'SG90', 'actuator', [22.5, 12.2, 27], 9, [4.8, 6, 5], row('GND g GND (Marrom)|VCC p VCC (Vermelho)|PWM d Sinal (Laranja)', 9.5),
    'Servo leve de 180° para garras, braços e leques de sensor.', { attrs: { angleDeg: 90 }, stallMa: 650, holes: [[-13.9, 0, 2], [13.9, 0, 2]] }),
  part('driver.l9110s', 'Ponte H Dupla L9110S', 'L9110S', 'actuator', [29.5, 23, 13], 6, [2.5, 12, 5], [...row('B-1A d|B-1B d|GND g|VCC p|A-1A d|A-1B d', 9.5), ...row('OUTB1 s Motor B +|OUTB2 s Motor B −|OUTA1 s Motor A +|OUTA2 s Motor A −', -9, { y: 6, pitch: 5.08 })],
    'Driver pequeno para dois motores de até 800 mA. Funciona no robô da Arena.', { holes: [[-12, 0, 3], [12, 0, 3]] }),
  part('driver.drv8833', 'Ponte H Dupla DRV8833', 'DRV8833', 'actuator', [18.5, 16, 5], 2, [2.7, 10.8, 5], [...row('IN1 d|IN2 d|IN3 d|IN4 d|SLP d SLP (liga no 5V)|FLT o5', 6.5), ...row('OUT1 s|OUT2 s|OUT3 s|OUT4 s|GND g|VCC p VM (2,7–10,8V)', -6.5)],
    'Driver eficiente para dois motores N20 de até 1,5A. SLP precisa ficar em nível alto. Funciona no robô da Arena.'),
  part('driver.tb6612', 'Ponte H Dupla TB6612FNG', 'TB6612', 'actuator', [20.5, 20.5, 5], 3, [2.7, 5.5, 5], [...row('PWMA d|AIN2 d|AIN1 d|STBY d|BIN1 d|BIN2 d|PWMB d|GND_1 g GND', 8.9), ...row('VM p VM (até 13,5V)|VCC p VCC (Lógica)|GND g|AO1 s|AO2 s|BO2 s|BO1 s|GND_2 g GND', -8.9)],
    'Driver de seguidor de linha rápido: 1,2A por motor, com um pino de velocidade e dois de sentido em cada lado.'),
  part('driver.bts7960', 'Ponte H BTS7960 (43A)', 'BTS7960', 'actuator', [50, 50, 43], 66, [5, 5.5, 5], [...row('RPWM d|LPWM d|R_EN d|L_EN d|R_IS a|L_IS a|VCC p VCC (5V)|GND g', 22), ...row('B+ p B+ (6–27V)|B- g B−|M+ s|M- s', -21, { y: 8, pitch: 7.62 })],
    'Para um motor grande, como em sumô de 3 kg. Um módulo por motor.', { holes: corners(22, 22, 3) }),
  part('driver.a4988', 'Driver de Passo A4988', 'A4988', 'actuator', [20.3, 15.2, 12], 3, [3, 5.5, 5], [...row('DIR d|STEP d|SLP d|RST d|MS3 d|MS2 d|MS1 d|EN d', 6.35), ...row('GND_1 g GND|VCC p VDD (Lógica)|1B s|1A s|2A s|2B s|GND g|VM p VMOT (8–35V)', -6.35)],
    'Move um motor de passo: cada pulso em STEP anda um passo. Use um capacitor de 100 µF em VMOT.'),
  part('driver.mosfet.irf520', 'Módulo MOSFET IRF520', 'MOSFET', 'actuator', [33, 24, 18], 10, [3.3, 5.5, 5], [...row('SIG d SIG|VCC p|GND g', 10.5, { centerX: -8 }), ...row('V+ s V+ (carga)|V- s V− (carga)', -9.5, { y: 7, pitch: 5.08, centerX: -6 })],
    'Liga e desliga cargas de corrente contínua, como fitas de LED e bombas, com PWM.'),
  part('module.relay.1ch', 'Módulo Relé 1 Canal 5V', 'Relé 1 canal', 'actuator', [50, 26, 18.5], 15, [4.5, 5.5, 5], [...row('VCC p|GND g|IN d IN (liga em 0V)', 11.2), ...row('NC s NC|COM s COM|NO s NO', -10.5, { y: 8, pitch: 5.08 })],
    'Chave elétrica que o Arduino comanda. Este modelo liga quando IN vai a 0V. Tensão da tomada só com um adulto que saiba fazer.', { holes: corners(22.3, 10.3, 3) }),
  part('module.relay.2ch', 'Módulo Relé 2 Canais 5V', 'Relé 2 canais', 'actuator', [50.5, 38.5, 18.5], 30, [4.5, 5.5, 5], [...row('GND g|IN1 d IN1 (liga em 0V)|IN2 d IN2 (liga em 0V)|VCC p', 17), ...row('NO1 s|COM1 s|NC1 s|NO2 s|COM2 s|NC2 s', -16.5, { y: 8, pitch: 5.08 })],
    'Dois relés independentes. Cada um liga quando a entrada dele vai a 0V.', { holes: corners(22.5, 16.4, 3) }),
  part('module.relay.4ch', 'Módulo Relé 4 Canais 5V', 'Relé 4 canais', 'actuator', [75, 55, 18.5], 57, [4.5, 5.5, 5], [...row('GND g|IN1 d|IN2 d|IN3 d|IN4 d|VCC p', 25), ...row('NO1 s|COM1 s|NC1 s|NO2 s|COM2 s|NC2 s|NO3 s|COM3 s|NC3 s|NO4 s|COM4 s|NC4 s', -24.5, { y: 8, pitch: 5.08 })],
    'Quatro relés para automação. Os quatro ligados gastam perto de 300 mA: use fonte externa.', { holes: corners(34, 24.4, 3) }),
  part('actuator.stepper.28byj', 'Motor de Passo 28BYJ-48 + ULN2003', '28BYJ-48', 'actuator', [70, 32, 20], 42, [4.8, 5.5, 5], row('IN1 d|IN2 d|IN3 d|IN4 d|GND g|VCC p VCC (5V)', 14, { centerX: 17 }),
    'Motor lento e preciso: 2048 passos por volta. Os LEDs da placa mostram as bobinas ligadas.'),
  part('actuator.motor.nema17', 'Motor de Passo NEMA 17', 'NEMA 17', 'actuator', [42.3, 42.3, 40], 280, null, row('1A s|1B s|2A s|2B s', 24, { y: 8 }),
    'Motor de impressora 3D: 200 passos por volta e cerca de 4 kgf·cm. Precisa de um driver como o A4988.', { holes: corners(15.5, 15.5, 3) }),
  part('actuator.motor.vibration', 'Módulo Motor de Vibração', 'Vibração', 'actuator', [23, 15, 6], 3, [3, 5.3, 5, 70], row('IN d|VCC p|GND g', 5.5),
    'Vibra como um celular quando IN vai a nível alto. Bom para avisos sem som.'),
  part('actuator.fan.l9110', 'Módulo Ventilador L9110', 'Ventilador', 'actuator', [50, 26, 20], 12, [4.5, 5.5, 5, 400], row('VCC p|GND g|INA d|INB d', 11, { centerX: 16 }),
    'Hélice com driver na placa. INA gira para um lado, INB para o outro. Usado no robô que apaga vela.'),
  part('actuator.pump.mini', 'Mini Bomba de Água 3–6V', 'Bomba', 'actuator', [45, 24, 33], 28, null, row('M_POS s + (Vermelho)|M_NEG s − (Preto)', 14, { y: 6, pitch: 5.08 }),
    'Bomba submersível de até 120 L/h. Ligue por um relé ou MOSFET, nunca direto no Arduino.', { stallMa: 220 }),

  // ---------- luz, som e telas ----------
  part('indicator.led.rgb', 'LED RGB 5 mm (catodo comum)', 'LED RGB', 'indicator', [6, 8, 14], 0.4, null, row('R x Vermelho|COM x Catodo (−)|G x Verde|B x Azul', 0, { y: 1 }),
    'Três LEDs em um. Use um resistor de 220 Ω em cada cor e o pino mais comprido no GND.'),
  part('indicator.led.rgb.module', 'Módulo LED RGB KY-016', 'RGB KY-016', 'indicator', [15, 19, 14], 2, null, row('GND g|R d|G d|B d', 8),
    'LED RGB com os resistores já na placa. Misture cores com analogWrite().'),
  part('indicator.traffic.light', 'Semáforo de LEDs', 'Semáforo', 'indicator', [21, 56, 11], 7, null, row('R d Vermelho|Y d Amarelo|G d Verde|GND g', 25.5),
    'Três LEDs grandes com resistores. Ideal para o primeiro projeto com sequência e delay().'),
  part('indicator.laser.ky008', 'Módulo Laser KY-008', 'Laser', 'indicator', [15, 24, 8], 2, [4.5, 5.5, 5, 30], row('S d S (Sinal)|VCC p|GND g', 10.5),
    'Ponto vermelho de 5 mW. Nunca aponte para os olhos de ninguém.'),
  part('indicator.buzzer.passive', 'Buzzer Passivo KY-006', 'Buzzer KY-006', 'indicator', [15, 19, 11], 3, null, row('S d S (Sinal)|VCC p|GND g', 8),
    'Toca notas com tone(). Aqui ele só apita: a nota escolhida ainda não muda o som.'),
  part('display.7seg', 'Display de 7 Segmentos', '7 segmentos', 'indicator', [12.7, 19, 8], 2, null, [...row('E x|D x|COM x Catodo (−)|C x|DP x Ponto', 7.62, { y: 1 }), ...row('G x|F x|COM2 x Catodo (−)|A x|B x', -7.62, { y: 1 })],
    'Mostra um número acendendo 7 LEDs, de A a G. Catodo comum: use um resistor de 220 Ω em cada segmento.'),
  part('display.lcd1602', 'Display LCD 16×2 I²C', 'LCD 16×2', 'indicator', [80, 36, 19], 35, [4.5, 5.5, 5, 25], row('GND g|VCC p|SDA da|SCL cl', 16, { centerX: -30 }),
    'Duas linhas de 16 letras com só dois fios de dados. Endereço 0x27 ou 0x3F.', { holes: corners(37.5, 15.5, 3) }),
  part('display.tm1637', 'Display 4 Dígitos TM1637', 'TM1637', 'indicator', [42, 24, 12], 8, [3.3, 5.5, 5, 80], row('CLK d|DIO d|VCC p|GND g', 10.5),
    'Relógio ou placar de 4 números com dois pontos no meio.', { holes: corners(18.7, 9.7, 2.2) }),
  part('display.max7219', 'Matriz de LED 8×8 MAX7219', 'Matriz 8×8', 'indicator', [32, 50, 14], 12, [4.5, 5.5, 5, 320], row('VCC p|GND g|DIN d|CS d|CLK d', 23),
    '64 LEDs para carinhas, setas e textos que correm. Vários módulos ligam em fila.'),
  part('indicator.neopixel.8', 'Barra NeoPixel 8 LEDs', 'NeoPixel 8', 'indicator', [54, 10.2, 3], 3, [4, 5.5, 5, 480], row('GND g|VCC p|DIN d|DOUT o5', 3.4, { centerX: -20 }),
    'Oito LEDs WS2812B, cada um com a cor que você quiser, em um só pino.'),

  // ---------- sensores simulados ----------
  part('sensor.temp.lm35', 'Sensor de Temperatura LM35', 'LM35', 'sensor', [4.8, 3.8, 14], 0.3, [4, 30, 5, 1], row('VCC p +Vs|OUT a OUT (10 mV/°C)|GND g', 0, { y: 1 }),
    'Cada grau vale 10 mV: 25 °C dão 0,25V. Na placa real, invertido ele esquenta muito.', { attrs: { tempC: 25 } }),
  part('sensor.temp.tmp36', 'Sensor de Temperatura TMP36', 'TMP36', 'sensor', [4.8, 3.8, 14], 0.3, [2.7, 5.5, 5, 1], row('VCC p +Vs|OUT a OUT|GND g', 0, { y: 1 }),
    'Mede de −40 a 125 °C: 0,5V em 0 °C e mais 10 mV por grau.', { attrs: { tempC: 25 } }),
  part('sensor.temp.ky013', 'Módulo Termistor KY-013', 'Termistor', 'sensor', [15, 19, 7], 2, [3.3, 5.5, 5, 1], row('S a S (Sinal)|VCC p|GND g', 8),
    'NTC de 10 kΩ com resistor de 10 kΩ. Quanto mais quente, menor a leitura.', { attrs: { tempC: 25 } }),
  part('sensor.soil', 'Umidade do Solo Capacitivo', 'Umidade solo', 'sensor', [23, 98, 5], 15, [3.3, 5.5, 3, 5], row('GND g|VCC p|AOUT a', 45),
    'Não enferruja. Terra seca dá leitura alta e terra molhada, leitura baixa.', { attrs: { moisturePct: 40 } }),
  part('sensor.rain', 'Sensor de Chuva YL-83', 'Chuva', 'sensor', [40, 54, 8], 9, [3.3, 5.5, 5, 15], row(ANALOG_DIGITAL, 25),
    'Gotas na placa baixam a leitura de AO. DO vai a 0V quando passa do limite.', { attrs: { wetPct: 0 } }),
  part('sensor.water', 'Sensor de Nível de Água', 'Nível de água', 'sensor', [20, 62, 8], 4, [3, 5, 5, 20], row('S a S (Sinal)|VCC p|GND g', 28),
    'Mede até 4 cm de água pelas trilhas expostas. A leitura cresce com o nível.', { attrs: { levelPct: 0 } }),
  part('sensor.gas.mq2', 'Sensor de Gás e Fumaça MQ-2', 'MQ-2', 'sensor', [32, 22, 27], 7, [4.9, 5.1, 5, 160], row(ANALOG_DIGITAL, 9.5),
    'Percebe gás de cozinha e fumaça. Na vida real, espere alguns minutos para ele aquecer.', { attrs: { gasPct: 5 } }),
  part('sensor.gas.mq3', 'Sensor de Álcool MQ-3', 'MQ-3', 'sensor', [32, 22, 27], 7, [4.9, 5.1, 5, 160], row(ANALOG_DIGITAL, 9.5),
    'Percebe vapor de álcool. Serve para demonstração, não como bafômetro.', { attrs: { gasPct: 5 } }),
  part('sensor.gas.mq7', 'Sensor de Monóxido MQ-7', 'MQ-7', 'sensor', [32, 22, 27], 7, [4.9, 5.1, 5, 160], row(ANALOG_DIGITAL, 9.5),
    'Percebe monóxido de carbono. Para segurança de verdade, use um alarme certificado.', { attrs: { gasPct: 5 } }),
  part('sensor.gas.mq135', 'Sensor de Qualidade do Ar MQ-135', 'MQ-135', 'sensor', [32, 22, 27], 7, [4.9, 5.1, 5, 160], row(ANALOG_DIGITAL, 9.5),
    'Percebe amônia, benzeno e fumaça. Bom para projetos de feira de ciências.', { attrs: { gasPct: 5 } }),
  part('sensor.flame', 'Sensor de Chama', 'Chama', 'sensor', [15, 36, 8], 4, [3.3, 5.5, 5, 15], row('AO a AO (Analógico)|GND g|VCC p|DO o5 DO (0V = chama)', 16),
    'Vê a luz infravermelha do fogo a até 80 cm. Mais chama, menor a leitura.', { attrs: { flamePct: 0 } }),
  part('sensor.sound', 'Sensor de Som KY-037', 'Som', 'sensor', [15, 36, 14], 5, [3.3, 5.5, 5, 5], row('AO a AO (Analógico)|GND g|VCC p|DO o5 DO (5V = barulho)', 16),
    'Microfone com ajuste. DO vai a 5V quando o som passa do limite: dá para fazer uma luz de palmas.', { attrs: { soundPct: 10 } }),
  part('sensor.vibration', 'Sensor de Vibração SW-420', 'Vibração SW-420', 'sensor', [14, 32, 8], 3, [3.3, 5.5, 5, 15], row('VCC p|GND g|DO o5 DO (5V = vibrou)', 14.5),
    'DO vai a 5V quando a placa treme. Usado em alarmes e detectores de batida.', { attrs: { active: false } }),
  part('sensor.tilt', 'Sensor de Inclinação KY-020', 'Inclinação', 'sensor', [15, 19, 9], 2, [3.3, 5.5, 5, 1], row('S o5 S (0V = inclinado)|VCC p|GND g', 8),
    'Uma bolinha fecha o contato quando a placa inclina.', { attrs: { active: false } }),
  part('sensor.hall', 'Sensor Magnético Hall KY-003', 'Hall', 'sensor', [15, 19, 7], 2, [4.5, 5.5, 5, 5], row('S o5 S (0V = ímã)|VCC p|GND g', 8),
    'S vai a 0V perto de um ímã. Conte voltas de uma roda colando um ímã nela.', { attrs: { active: false } }),
  part('sensor.reed', 'Sensor de Porta (Reed)', 'Reed', 'sensor', [14, 36, 7], 3, [3.3, 5.5, 5, 15], row('VCC p|GND g|DO o5 DO (0V = ímã)', 16),
    'Chave de vidro que fecha perto de um ímã: é o sensor de porta dos alarmes.', { attrs: { active: false } }),
  part('sensor.touch', 'Sensor de Toque TTP223', 'Toque', 'sensor', [15, 11, 4], 1, [2, 5.5, 5, 1], row('GND g|OUT o5 OUT (5V = toque)|VCC p', 3.8),
    'Botão sem parte móvel. Sente o dedo até através de um plástico fino.', { attrs: { active: false } }),
  part('sensor.line.single', 'Sensor de Linha TCRT5000 (1 canal)', 'Linha 1 canal', 'sensor', [14, 32, 9], 3, [3.3, 5.5, 5, 25], row('VCC p|GND g|DO o5 DO (5V = preto)|AO a AO (Analógico)', 14.2),
    'Um olho para a linha ou para contar voltas. Preto dá leitura alta.', { attrs: { blackPct: 0 } }),
  part('sensor.optical', 'Sensor de Fenda Óptica KY-010', 'Fenda óptica', 'sensor', [15, 19, 11], 2, [3.3, 5.5, 5, 15], row('S o5 S (5V = bloqueado)|VCC p|GND g', 8),
    'Percebe algo passando na fenda. Com um disco furado, mede a velocidade da roda.', { attrs: { active: false } }),
  part('sensor.distance.sharp', 'Distância Sharp GP2Y0A21', 'Sharp 10–80 cm', 'sensor', [44.5, 18.9, 13.5], 4, [4.5, 5.5, 5, 40], row('OUT a|GND g|VCC p', 8, { pitch: 2 }),
    'Mede de 10 a 80 cm com luz infravermelha. A tensão cai quando o objeto se afasta.', { attrs: { distanceCm: 30 }, holes: [[-18.5, 0, 3.2], [18.5, 0, 3.2]] }),
  part('sensor.current', 'Sensor de Corrente ACS712 (5A)', 'ACS712', 'sensor', [31, 13, 14], 5, [4.5, 5.5, 5, 13], [...row('VCC p|OUT a|GND g', 4.8, { centerX: 11 }), ...row('IP+ s IP+ (carga)|IP- s IP− (carga)', -4, { y: 7, pitch: 5.08, centerX: -9 })],
    'Fica no caminho do fio que você quer medir. Sem corrente dá 2,5V, e cada ampère soma 185 mV.', { attrs: { currentA: 0 } }),
  part('sensor.voltage', 'Sensor de Tensão 0–25V', 'Tensão 25V', 'sensor', [28, 14, 13], 4, null, [...row('S a S (Sinal)|+ x + (sem uso)|- g −', 5, { centerX: 8 }), ...row('VIN+ s VCC (medir +)|VIN- s GND (medir −)', -4, { y: 7, pitch: 5.08, centerX: -7 })],
    'Divide a tensão por 5 para o Arduino medir a bateria do robô.', { attrs: { inputV: 7.4 } }),
  part('sensor.heart', 'Sensor de Pulso Cardíaco', 'Pulso', 'sensor', [16, 16, 4], 3, [3, 5.5, 5, 4], row('S a S (Sinal)|VCC p|GND g', 6),
    'Encoste a ponta do dedo para ver a batida. É para aprender, não para uso médico.'),
  part('passive.ldr', 'LDR 5 mm (sensor de luz)', 'LDR', 'passive', [5.1, 4.3, 6], 0.3, null, row('A x Terminal A|B x Terminal B', 0, { y: 1, pitch: 5.08 }),
    'A resistência cai com a luz. Monte um divisor com um resistor de 10 kΩ e leia o meio em A0.', { attrs: { lightPct: 60 } }),
  part('passive.ntc', 'Termistor NTC 10 kΩ', 'NTC 10k', 'passive', [5, 3, 6], 0.3, null, row('A x Terminal A|B x Terminal B', 0, { y: 1, pitch: 5.08 }),
    'A resistência cai com o calor: 10 kΩ em 25 °C. Monte um divisor com um resistor de 10 kΩ.', { attrs: { tempC: 25 } }),
  part('sensor.force', 'Sensor de Força FSR 402', 'Força', 'passive', [18.3, 60, 1], 1, null, row('A x Terminal A|B x Terminal B', 28, { y: 1 }),
    'Fita que sente o aperto do dedo. Monte um divisor com um resistor de 10 kΩ.', { attrs: { forceG: 0 } }),
  part('sensor.flex', 'Sensor Flexível 2,2"', 'Flexível', 'passive', [7, 73, 1], 1, null, row('A x Terminal A|B x Terminal B', 34, { y: 1 }),
    'Dobra como um dedo: 25 kΩ reto e perto de 100 kΩ dobrado. Usado em luvas que controlam robôs.', { attrs: { bendDeg: 0 } }),

  // ---------- comandos ----------
  part('input.potentiometer.slide', 'Potenciômetro Deslizante 10 kΩ', 'Pot deslizante', 'sensor', [75, 18, 20], 14, [3.3, 5.5], row('VCC p VCC (+)|SIG a Sinal|GND g GND (−)', 8),
    'O mesmo que o potenciômetro de girar, em forma de régua, como em mesa de som.', { attrs: { valuePct: 50 } }),
  part('input.trimpot', 'Trimpot 10 kΩ', 'Trimpot', 'sensor', [9.5, 9.5, 6], 1, [3.3, 5.5], row('VCC p VCC (+)|SIG a Sinal|GND g GND (−)', 0, { y: 1 }),
    'Potenciômetro pequeno, ajustado com chave de fenda.', { attrs: { valuePct: 50 } }),
  part('input.encoder', 'Encoder Rotativo KY-040', 'Encoder', 'sensor', [19, 32, 30], 10, [3.3, 5.5, 5, 10], row('CLK o5|DT o5|SW o5 SW (Botão)|VCC p|GND g', 13.5),
    'Gira sem fim e tem botão. CLK e DT mostram o sentido: cada clique tem quatro passos.', { attrs: { step: 0, pressed: false } }),
  part('input.switch.slide', 'Chave Deslizante', 'Chave', 'passive', [8.6, 4.4, 9], 1, null, row('1 x Lado 1|COM x Comum|2 x Lado 2', 0, { y: 1 }),
    'Liga o pino do meio a um dos lados. Serve de liga e desliga.', { attrs: { active: false } }),
  part('input.switch.limit', 'Chave Fim de Curso KW11', 'Fim de curso', 'passive', [20, 6.5, 16], 2, null, row('COM x Comum|NO x NO (fecha ao apertar)|NC x NC (abre ao apertar)', 4.6, { y: 1, pitch: 7.62 }),
    'Percebe quando algo encosta: para-choque de robô ou fim do trilho de uma impressora.', { attrs: { pressed: false } }),
  part('input.button.module', 'Módulo Botão KY-004', 'Botão KY-004', 'sensor', [15, 19, 9], 2, [3.3, 5.5, 5, 1], row('S o5 S (0V = apertado)|VCC p|GND g', 8),
    'Botão com resistor na placa: não precisa de INPUT_PULLUP.', { attrs: { pressed: false } }),
  part('input.keypad.4x4', 'Teclado Matricial 4×4', 'Teclado 4×4', 'sensor', [69, 77, 1], 8, null, row('R1 d Linha 1|R2 d Linha 2|R3 d Linha 3|R4 d Linha 4|C1 d Coluna 1|C2 d Coluna 2|C3 d Coluna 3|C4 d Coluna 4', 40, { y: 1 }),
    '16 teclas em 8 fios, para senhas e calculadoras.'),

  // ---------- módulos digitais ----------
  part('sensor.dht11', 'Temperatura e Umidade DHT11', 'DHT11', 'sensor', [15, 28, 9], 3, [3.3, 5.5, 5, 3], row('DATA o5|VCC p|GND g', 12.5),
    'Mede de 0 a 50 °C e de 20 a 90% de umidade, uma vez por segundo.'),
  part('sensor.dht22', 'Temperatura e Umidade DHT22', 'DHT22', 'sensor', [15.1, 25, 9], 3, [3.3, 5.5, 5, 3], row('VCC p|DATA o5|NC x (sem uso)|GND g', 11),
    'Versão mais precisa do DHT11: de −40 a 80 °C e de 0 a 100% de umidade.'),
  part('sensor.temp.ds18b20', 'Temperatura à Prova de Água DS18B20', 'DS18B20', 'sensor', [6, 50, 6], 20, [3, 5.5, 5, 2], row('VCC p VCC (Vermelho)|DATA o5 DATA (Amarelo)|GND g GND (Preto)', 27),
    'Ponta de aço para líquidos. Use um resistor de 4,7 kΩ entre DATA e VCC.'),
  part('sensor.imu.mpu6050', 'Acelerômetro e Giroscópio MPU6050', 'MPU6050', 'sensor', [21, 16, 3.5], 2, [3, 5, 3.3, 4], row('VCC p|GND g|SCL cl|SDA da|XDA x|XCL x|AD0 d|INT o3', 6.2),
    'Sente inclinação e giro em 6 eixos: base do robô que se equilibra e das curvas exatas.', { holes: [[-7.8, -5.2, 3], [7.8, -5.2, 3]] }),
  part('sensor.compass', 'Bússola HMC5883L', 'Bússola', 'sensor', [18, 14, 3.5], 1, [3, 5, 3.3, 1], row('VCC p|GND g|SCL cl|SDA da|DRDY o3', 5.2),
    'Mostra para onde fica o norte. Deixe longe dos motores.'),
  part('sensor.pressure.bmp280', 'Pressão e Altitude BMP280', 'BMP280', 'sensor', [15, 11.5, 2.5], 1, [1.8, 3.6, 3.3, 1], row('VCC p VCC (3,3V)|GND g|SCL cl3|SDA da3|CSB m|SDO o3', 4),
    'Mede pressão e temperatura com precisão de cerca de 1 metro de altura. Só aceita 3,3V.'),
  part('sensor.tof.vl53l0x', 'Distância a Laser VL53L0X', 'VL53L0X', 'sensor', [25, 11, 3], 1, [2.8, 5, 3.3, 20], row('VCC p|GND g|SCL cl|SDA da|INT o3|XSHUT d', 3.8),
    'Mede até 2 metros com um feixe fino, muito rápido: usado em sumô e labirinto.'),
  part('sensor.color.tcs34725', 'Sensor de Cor TCS34725', 'TCS34725', 'sensor', [20, 20, 4], 3, [3.3, 5, 3.3, 20], row('LED d|INT o3|SDA da|SCL cl|3V3 p33 3,3V (saída)|GND g|VCC p', 8),
    'Lê cores com filtro de infravermelho: muito usado para a marca verde da OBR.', { holes: [[-7.6, -7.6, 2.5], [7.6, -7.6, 2.5]] }),
  part('sensor.loadcell', 'Célula de Carga 5 kg + HX711', 'HX711', 'sensor', [80, 34, 14], 35, [2.6, 5.5, 5, 2], row('VCC p|DT o5|SCK d|GND g', 14.5, { centerX: -22 }),
    'Barra de alumínio que pesa até 5 kg, com o conversor HX711.'),
  part('sensor.gps', 'GPS NEO-6M', 'GPS', 'sensor', [36, 26, 9], 17, [3.3, 5.5, 3.3, 45], row('VCC p|RX d|TX o3|GND g', 11),
    'Mostra latitude e longitude ao ar livre. Dentro de casa o sinal some.', { holes: corners(16, 11, 3) }),
  part('sensor.ir.receiver', 'Receptor Infravermelho KY-022', 'Receptor IR', 'sensor', [15, 19, 8], 2, [2.7, 5.5, 5, 1], row('S o5 S (Sinal)|VCC p|GND g', 8),
    'Recebe os botões de um controle remoto comum de 38 kHz.'),
  part('indicator.ir.led', 'Emissor Infravermelho KY-005', 'Emissor IR', 'indicator', [15, 19, 8], 2, null, row('S d S (Sinal)|VCC p|GND g', 8),
    'LED invisível para imitar um controle remoto. A câmera do celular mostra ele aceso.'),
  part('module.rtc', 'Relógio DS3231', 'RTC DS3231', 'sensor', [38, 22, 14], 8, [3.3, 5.5, 5, 1], row(I2C + '|SQW o5|32K o5', 9),
    'Guarda data e hora por anos com uma bateria, mesmo com o Arduino desligado.'),
  part('module.sd', 'Módulo Cartão Micro SD', 'Micro SD', 'sensor', [24, 42, 6], 5, [4.5, 5.5, 5, 200], row('CS d|SCK d|MOSI d|MISO o5|VCC p|GND g', 19),
    'Grava leituras em um arquivo para abrir depois na planilha.', { holes: corners(10, 18.5, 2.2) }),
  part('module.rfid', 'Leitor RFID RC522', 'RFID RC522', 'sensor', [40, 60, 5], 9, [2.5, 3.6, 3.3, 26], row('SDA m SDA (CS)|SCK m|MOSI m|MISO o3|IRQ o3|GND g|RST m|VCC p VCC (3,3V)', 27.5),
    'Lê crachás e chaveiros por aproximação. A alimentação é de 3,3V: 5V queima.', { holes: [[-17, -22, 3.2], [17, -22, 3.2]] }),
  part('module.bluetooth.hc05', 'Bluetooth HC-05', 'HC-05', 'sensor', [15.2, 35.7, 5], 4, [3.6, 6, 3.3, 40], row('STATE o3|RX m RX (3,3V)|TX o3|GND g|VCC p|EN m', 16),
    'Controle o robô pelo celular Android. Use um divisor de tensão no pino RX.'),
  part('module.radio.nrf24', 'Rádio nRF24L01+', 'nRF24', 'sensor', [15, 29, 5], 2, [1.9, 3.6, 3.3, 14], [...row('VCC p VCC (3,3V)|CSN d|MOSI d|IRQ o3', 13), ...row('GND g|CE d|SCK d|MISO o3', 10.46)],
    'Liga dois Arduinos sem fio a até 100 m ao ar livre. Alimente em 3,3V.'),
  part('module.wifi.esp01', 'Wi-Fi ESP-01', 'ESP-01', 'sensor', [14.3, 24.8, 6], 2, [3, 3.6, 3.3, 300], [...row('GND g|GPIO2 m|GPIO0 m|RX m', 11), ...row('TX o3|EN m|RST m|VCC p VCC (3,3V)', 8.46)],
    'Põe o Arduino na internet por comandos na Serial. Precisa de uma fonte de 3,3V forte.'),

  // ---------- componentes avulsos ----------
  part('passive.diode', 'Diodo 1N4007', '1N4007', 'passive', [12.7, 2.7, 3], 0.3, null, row('A x Anodo (+)|K x Catodo (faixa)', 0, { y: 1, pitch: 12.7 }),
    'A corrente só passa do anodo para a faixa. Protege contra bateria invertida e picos de motor.'),
  part('passive.transistor.bc547', 'Transistor NPN BC547', 'BC547', 'passive', [4.8, 3.8, 14], 0.3, null, row('C x Coletor|B x Base|E x Emissor', 0, { y: 1 }),
    'Um sinal pequeno na base liga cargas de até 100 mA. Use um resistor de 1 kΩ na base.'),
  part('passive.transistor.tip120', 'Transistor Darlington TIP120', 'TIP120', 'passive', [10.2, 4.6, 26], 2, null, row('B x Base|C x Coletor|E x Emissor', 0, { y: 1 }),
    'Liga motores e solenoides de até 5A com um pino do Arduino. Ponha um diodo junto do motor.'),
];
