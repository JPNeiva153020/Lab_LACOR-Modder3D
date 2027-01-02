import type { ComponentManifest } from '@lacor/schema';
import type { PartBehavior, PartControl } from './partBehavior.js';

const range = (key: string, label: string, min: number, max: number, unit: string, step = 1): PartControl => ({ key, label, min, max, unit, step });
const only = (...controls: PartControl[]): PartBehavior => ({ controls });
const keys = (names: string[]): PartBehavior => only(...names.map((n, i) => ({ key: `key${i + 1}`, label: `Tecla ${n}`, hold: true as const })));

const TEMP = range('tempC', 'Temperatura', -10, 100, ' °C', 0.5);
const HUMIDITY = range('humidityPct', 'Umidade do ar', 0, 100, '%');
const TILT = [range('tiltXDeg', 'Inclinar de lado', -90, 90, '°'), range('tiltYDeg', 'Inclinar para a frente', -90, 90, '°'), range('spinDps', 'Velocidade de giro', -250, 250, ' °/s')];
const PRESSURE = range('pressureHpa', 'Pressão do ar', 900, 1100, ' hPa');
const BPM = range('bpm', 'Batimentos por minuto', 40, 180, '');
const FINGER: PartControl = { key: 'active', label: 'Dedo no sensor', toggle: true };
const channels = (prefix: string, n: number, from = 0) => Array.from({ length: n }, (_, i) => `${prefix}${i + from}`);

/** Peças que respondem ao código por um protocolo, e o que o aluno muda nelas. */
export const DEVICE_BEHAVIOR: Record<string, PartBehavior> = {
  'sensor.dht11': only({ ...TEMP, min: 0, max: 50, step: 1 }, HUMIDITY),
  'sensor.dht22': only({ ...TEMP, min: -40, max: 80 }, HUMIDITY),
  'sensor.temp.ds18b20': only({ ...TEMP, min: -55, max: 125 }),
  'sensor.imu.mpu6050': only(...TILT),
  'sensor.imu.9dof': only(...TILT),
  'sensor.compass': only(range('headingDeg', 'Direção', 0, 359, '°')),
  'sensor.pressure.bmp280': only(TEMP, PRESSURE),
  'sensor.air.i2c': only(TEMP, HUMIDITY, PRESSURE),
  'sensor.tof.vl53l0x': only(range('distanceCm', 'Distância do objeto', 3, 200, ' cm')),
  'sensor.color.tcs34725': only({ key: 'surface', label: 'Cor na frente do sensor', choices: ['branco', 'preto', 'verde', 'vermelho', 'azul'] }),
  'sensor.loadcell': only(range('weightG', 'Peso na balança', 0, 5000, ' g', 10)),
  'sensor.gps': only(range('lat', 'Latitude', -34, 5, '°', 0.01), range('lng', 'Longitude', -74, -34, '°', 0.01)),
  'sensor.ir.receiver': only(range('remoteKey', 'Tecla do controle', 0, 9, ''), { key: 'pressed', label: 'Apertar no controle remoto', hold: true }),
  'sensor.sht31': {},
  'sensor.temp.ir': only(range('objectC', 'Temperatura do objeto', -20, 300, ' °C'), { ...TEMP, label: 'Temperatura do ar' }),
  'sensor.thermocouple': only(range('tempC', 'Temperatura na ponta', 0, 800, ' °C')),
  'sensor.light.i2c': only(range('lux', 'Luz no ambiente', 0, 20_000, ' lux', 50)),
  'sensor.power.i2c': only(range('busV', 'Tensão do circuito', 0, 26, ' V', 0.1), range('currentMa', 'Corrente', 0, 3200, ' mA', 10)),
  'sensor.heart': only(BPM),
  'sensor.heart.i2c': only(FINGER, BPM),
  'sensor.touch.i2c': keys(channels('', 12)),
  'sensor.voltage.ac': only(range('mainsV', 'Tensão da rede', 0, 240, ' V')),
  'sensor.flow': only(range('litersMin', 'Água passando', 0, 30, ' L/min', 0.5)),
  'sensor.dust': { controls: [range('dust', 'Poeira no ar', 0, 500, ' µg/m³', 5)], volts: (a) => ({ VO: Math.min(3.6, 0.6 + Number(a.dust ?? 0) / 200) }) },
  // Invertido e com um resistor, conduz mais quanto mais luz recebe
  'sensor.photodiode': { controls: [range('lightPct', 'Luz no fotodiodo', 0, 100, '%')], ends: ['A', 'K'], ohms: (a) => 1_000_000 / 10 ** (Number(a.lightPct ?? 50) / 33) },

  'input.keypad.4x4': keys(['1', '2', '3', 'A', '4', '5', '6', 'B', '7', '8', '9', 'C', '*', '0', '#', 'D']),
  'input.keypad.3x4': keys(['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#']),
  'module.rfid': only({ key: 'active', label: 'Cartão perto do leitor', toggle: true }),
};

const loose = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`key${i + 1}`, false]));

/** O que cada peça já traz ao chegar na bancada. */
export const DEVICE_DEFAULTS: Record<string, ComponentManifest['defaultAttrs']> = {
  'sensor.dht11': { tempC: 25, humidityPct: 60 },
  'sensor.dht22': { tempC: 25, humidityPct: 60 },
  'sensor.temp.ds18b20': { tempC: 25 },
  'sensor.imu.mpu6050': { tiltXDeg: 0, tiltYDeg: 0, spinDps: 0 },
  'sensor.imu.9dof': { tiltXDeg: 0, tiltYDeg: 0, spinDps: 0 },
  'sensor.compass': { headingDeg: 0 },
  'sensor.pressure.bmp280': { tempC: 25, pressureHpa: 1013 },
  'sensor.air.i2c': { tempC: 25, humidityPct: 60, pressureHpa: 1013 },
  'sensor.tof.vl53l0x': { distanceCm: 30 },
  'sensor.color.tcs34725': { surface: 'branco' },
  'sensor.loadcell': { weightG: 0 },
  'sensor.gps': { lat: -10.95, lng: -37.07 },
  'sensor.ir.receiver': { remoteKey: 1, pressed: false },
  'sensor.temp.ir': { objectC: 36, tempC: 25 },
  'sensor.thermocouple': { tempC: 25 },
  'sensor.light.i2c': { lux: 300 },
  'sensor.power.i2c': { busV: 5, currentMa: 120 },
  'sensor.heart': { bpm: 75 },
  'sensor.heart.i2c': { active: true, bpm: 75 },
  'sensor.voltage.ac': { mainsV: 127 },
  'sensor.flow': { litersMin: 5 },
  'sensor.dust': { dust: 50 },
  'module.rfid': { active: false },
  'input.keypad.4x4': loose(16),
  'input.keypad.3x4': loose(12),
  'sensor.touch.i2c': loose(12),
};

/** Peças em que o nível de um fio vem de dentro delas, por comando do código. */
export const DEVICE_OUTPUTS: Record<string, string[]> = {
  'ic.74hc595': ['QA', 'QB', 'QC', 'QD', 'QE', 'QF', 'QG', 'QH'],
  'module.expander': channels('P', 8),
  'ic.mcp23017': [...channels('GPA', 8), ...channels('GPB', 8)],
  'module.dac': ['OUT'],
  'driver.pca9685': channels('CH', 16),
};
/** Peças que medem a tensão de outros fios para o código. */
export const DEVICE_INPUTS: Record<string, string[]> = {
  'module.adc': channels('A', 4),
  'ic.mcp3008': channels('CH', 8),
  'module.expander': channels('P', 8),
  'ic.mcp23017': [...channels('GPA', 8), ...channels('GPB', 8)],
  'ic.74hc165': channels('D', 8),
  'ic.cd4051': channels('Y', 8),
  'ic.cd4052': [...channels('X', 4), ...channels('Y', 4)],
  'ic.cd4053': ['AX', 'AY', 'BX', 'BY', 'CX', 'CY'],
  'module.mux16': channels('C', 16),
};

/** Tudo o que o código alcança pelos pinos: entra na lista que vai para o simulador. */
export const CODE_DEVICES = new Set([
  ...Object.keys(DEVICE_BEHAVIOR),
  ...Object.keys(DEVICE_OUTPUTS),
  ...Object.keys(DEVICE_INPUTS),
  'display.lcd1602',
  'display.lcd2004',
  'display.oled.ssd1306',
  'display.tm1637',
  'display.max7219',
  'display.nokia5110',
  'display.tft',
  'display.tft.round',
  'indicator.neopixel.8',
  'indicator.neopixel.strip',
  'indicator.neopixel.ring',
  'module.rtc',
  'module.bluetooth.hc05',
  'ic.eeprom',
  'driver.a4988',
  'driver.tb6600',
  'actuator.stepper.28byj',
  'actuator.motor.nema17',
  'actuator.motor.nema23',
]);
