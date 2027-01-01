import { ComponentManifestSchema, type ComponentManifest, type PinSpec } from '@lacor/schema';
import { ALL_MORE_PARTS } from './families.js';

const PITCH = 2.54;

function buildBreadboard400Pins(): PinSpec[] {
  const pins: PinSpec[] = [];
  const topY = 8.6;

  // 30 columns centered along X (-36.83 to +36.83)
  const colStartX = -((30 - 1) * PITCH) / 2;
  const topRows = ['e', 'd', 'c', 'b', 'a']; // closest to center channel -> outward
  const botRows = ['f', 'g', 'h', 'i', 'j'];

  for (let col = 1; col <= 30; col++) {
    const x = Number((colStartX + (col - 1) * PITCH).toFixed(2));
    topRows.forEach((row, idx) => {
      const z = Number((-3.81 - idx * PITCH).toFixed(2));
      pins.push({
        id: `${row}${col}`,
        name: `${row.toUpperCase()}${col}`,
        type: 'passive',
        posMm: [x, topY, z],
        breadboardGroup: `col_${col}_top`,
      });
    });
    botRows.forEach((row, idx) => {
      const z = Number((3.81 + idx * PITCH).toFixed(2));
      pins.push({
        id: `${row}${col}`,
        name: `${row.toUpperCase()}${col}`,
        type: 'passive',
        posMm: [x, topY, z],
        breadboardGroup: `col_${col}_bot`,
      });
    });
  }

  // Power rails (25 holes grouped in 5 clusters of 5, simplified continuous rail)
  const railStartX = -((25 - 1) * PITCH) / 2;
  for (let i = 1; i <= 25; i++) {
    const x = Number((railStartX + (i - 1) * PITCH).toFixed(2));
    pins.push(
      {
        id: `tp_${i}`,
        name: `Rail + (Sup ${i})`,
        type: 'passive',
        posMm: [x, topY, -22.86],
        breadboardGroup: 'rail_top_pos',
      },
      {
        id: `tn_${i}`,
        name: `Rail - (Sup ${i})`,
        type: 'passive',
        posMm: [x, topY, -20.32],
        breadboardGroup: 'rail_top_neg',
      },
      {
        id: `bp_${i}`,
        name: `Rail + (Inf ${i})`,
        type: 'passive',
        posMm: [x, topY, 20.32],
        breadboardGroup: 'rail_bot_pos',
      },
      {
        id: `bn_${i}`,
        name: `Rail - (Inf ${i})`,
        type: 'passive',
        posMm: [x, topY, 22.86],
        breadboardGroup: 'rail_bot_neg',
      },
    );
  }

  return pins;
}

function buildArduinoUnoPins(): PinSpec[] {
  const topY = 10.2;
  const topZ = -24.16;
  const botZ = 24.16;
  const pins: PinSpec[] = [];

  // Top header: GND, D13..D8, gap, D7..D0
  const topOrder: Array<{ id: string; name: string; type: PinSpec['type']; x: number }> = [
    { id: 'GND_3', name: 'GND', type: 'ground', x: -12.7 },
    { id: 'D13', name: 'D13 (LED)', type: 'digital', x: -10.16 },
    { id: 'D12', name: 'D12', type: 'digital', x: -7.62 },
    { id: 'D11', name: 'D11 (PWM)', type: 'pwm', x: -5.08 },
    { id: 'D10', name: 'D10 (PWM)', type: 'pwm', x: -2.54 },
    { id: 'D9', name: 'D9 (PWM)', type: 'pwm', x: 0.0 },
    { id: 'D8', name: 'D8', type: 'digital', x: 2.54 },
    { id: 'D7', name: 'D7', type: 'digital', x: 6.35 },
    { id: 'D6', name: 'D6 (PWM)', type: 'pwm', x: 8.89 },
    { id: 'D5', name: 'D5 (PWM)', type: 'pwm', x: 11.43 },
    { id: 'D4', name: 'D4', type: 'digital', x: 13.97 },
    { id: 'D3', name: 'D3 (PWM)', type: 'pwm', x: 16.51 },
    { id: 'D2', name: 'D2', type: 'digital', x: 19.05 },
    { id: 'D1', name: 'D1 (TX Serial)', type: 'digital', x: 21.59 },
    { id: 'D0', name: 'D0 (RX Serial)', type: 'digital', x: 24.13 },
  ];

  for (const p of topOrder) {
    pins.push({
      id: p.id,
      name: p.name,
      type: p.type,
      nominalVoltageV: p.type === 'ground' ? 0 : undefined,
      logicVoltageV: p.type === 'ground' ? undefined : 5.0,
      logicMaxV: p.type === 'ground' ? undefined : 5.5,
      maxCurrentMa: p.type === 'ground' ? undefined : 40,
      posMm: [p.x, topY, topZ],
    });
  }

  // Bottom Power header: IOREF, 3V3, 5V, GND_1, GND_2, VIN
  const powerOrder: Array<Omit<PinSpec, 'posMm'> & { x: number }> = [
    {
      id: 'IOREF',
      name: 'IOREF (5V Ref)',
      type: 'special',
      nominalVoltageV: 5.0,
      logicVoltageV: 5.0,
      reservedReason: 'IOREF é referência lógica (5V no Uno R3), não saída de alimentação 3,3V.',
      x: -10.16,
    },
    { id: '3V3', name: '3.3V', type: 'power', nominalVoltageV: 3.3, maxCurrentMa: 50, x: -5.08 },
    { id: '5V', name: '5V', type: 'power', nominalVoltageV: 5.0, maxCurrentMa: 500, x: -2.54 },
    { id: 'GND_1', name: 'GND', type: 'ground', nominalVoltageV: 0, x: 0.0 },
    { id: 'GND_2', name: 'GND', type: 'ground', nominalVoltageV: 0, x: 2.54 },
    { id: 'VIN', name: 'VIN (7-12V)', type: 'power', x: 5.08 },
  ];

  for (const p of powerOrder) {
    const { x, ...rest } = p;
    pins.push({ ...rest, posMm: [x, topY, botZ] });
  }

  // Bottom Analog / I2C header: A0..A5
  const analogIds = ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'];
  analogIds.forEach((id, idx) => {
    const x = Number((10.16 + idx * PITCH).toFixed(2));
    const type: PinSpec['type'] = id === 'A4' ? 'i2c_sda' : id === 'A5' ? 'i2c_scl' : 'analog';
    const name = id === 'A4' ? 'A4 (SDA · 5V)' : id === 'A5' ? 'A5 (SCL · 5V)' : id;
    pins.push({
      id,
      name,
      type,
      logicVoltageV: 5.0,
      logicMaxV: 5.5,
      maxCurrentMa: 40,
      posMm: [x, topY, botZ],
    });
  });

  return pins;
}

function buildHeltecV3Pins(): PinSpec[] {
  const topY = 3.4;
  const topZ = -10.16;
  const botZ = 10.16;

  const topRow: Array<Omit<PinSpec, 'posMm'>> = [
    { id: 'GND_1', name: 'GND', type: 'ground', nominalVoltageV: 0 },
    { id: '3V3', name: '3V3', type: 'power', nominalVoltageV: 3.3, maxCurrentMa: 300 },
    { id: 'GPIO4', name: 'GPIO4 (SDA rec.)', type: 'i2c_sda', logicVoltageV: 3.3, logicMaxV: 3.6, maxCurrentMa: 20 },
    { id: 'GPIO5', name: 'GPIO5 (SCL rec.)', type: 'i2c_scl', logicVoltageV: 3.3, logicMaxV: 3.6, maxCurrentMa: 20 },
    {
      id: 'GPIO17',
      name: 'GPIO17 (OLED SDA)',
      type: 'i2c_sda',
      logicVoltageV: 3.3,
      logicMaxV: 3.6,
      reservedReason: 'GPIO17 é reservado ao barramento I²C do OLED interno da Heltec V3.',
    },
    {
      id: 'GPIO18',
      name: 'GPIO18 (OLED SCL)',
      type: 'i2c_scl',
      logicVoltageV: 3.3,
      logicMaxV: 3.6,
      reservedReason: 'GPIO18 é reservado ao barramento I²C do OLED interno da Heltec V3.',
    },
    { id: 'GPIO35', name: 'GPIO35 (LED)', type: 'digital', logicVoltageV: 3.3, logicMaxV: 3.6, maxCurrentMa: 20 },
    {
      id: 'GPIO41',
      name: 'GPIO41 (JTAG)',
      type: 'digital',
      logicVoltageV: 3.3,
      logicMaxV: 3.6,
      reservedReason: 'GPIO41 tem função JTAG na Heltec V3; prefira GPIO4/GPIO5 para I²C externo.',
    },
    {
      id: 'GPIO42',
      name: 'GPIO42 (JTAG)',
      type: 'digital',
      logicVoltageV: 3.3,
      logicMaxV: 3.6,
      reservedReason: 'GPIO42 tem função JTAG na Heltec V3; prefira GPIO4/GPIO5 para I²C externo.',
    },
  ];

  const botRow: Array<Omit<PinSpec, 'posMm'>> = [
    { id: '5V', name: '5V (VBUS)', type: 'power', nominalVoltageV: 5.0, maxCurrentMa: 500 },
    { id: 'GND_2', name: 'GND', type: 'ground', nominalVoltageV: 0 },
    { id: 'GPIO1', name: 'GPIO1 (ADC)', type: 'analog', logicVoltageV: 3.3, logicMaxV: 3.6, maxCurrentMa: 20 },
    { id: 'GPIO2', name: 'GPIO2 (ADC)', type: 'analog', logicVoltageV: 3.3, logicMaxV: 3.6, maxCurrentMa: 20 },
    { id: 'GPIO3', name: 'GPIO3 (ADC)', type: 'analog', logicVoltageV: 3.3, logicMaxV: 3.6, maxCurrentMa: 20 },
    { id: 'GPIO6', name: 'GPIO6', type: 'digital', logicVoltageV: 3.3, logicMaxV: 3.6, maxCurrentMa: 20 },
    { id: 'GPIO7', name: 'GPIO7', type: 'digital', logicVoltageV: 3.3, logicMaxV: 3.6, maxCurrentMa: 20 },
    { id: 'GPIO19', name: 'GPIO19 (PWM)', type: 'pwm', logicVoltageV: 3.3, logicMaxV: 3.6, maxCurrentMa: 20 },
    { id: 'GPIO20', name: 'GPIO20 (PWM)', type: 'pwm', logicVoltageV: 3.3, logicMaxV: 3.6, maxCurrentMa: 20 },
  ];

  const startX = -((topRow.length - 1) * PITCH) / 2;
  const pins: PinSpec[] = [];

  topRow.forEach((p, idx) => {
    pins.push({ ...p, posMm: [Number((startX + idx * PITCH).toFixed(2)), topY, topZ] });
  });
  botRow.forEach((p, idx) => {
    pins.push({ ...p, posMm: [Number((startX + idx * PITCH).toFixed(2)), topY, botZ] });
  });

  return pins;
}

const rawCatalog: ComponentManifest[] = [
  {
    id: 'board.arduino.uno',
    version: '1.0.0',
    name: 'Arduino Uno R3',
    shortName: 'Uno R3',
    description: 'Placa ATmega328P com lógica 5V, 14 pinos digitais, 6 entradas analógicas e barramento I²C em A4/A5.',
    category: 'mcu',
    tier: 'free',
    physical: {
      dimensionsMm: { width: 68.6, depth: 53.4, height: 14.5 },
      massGrams: 25.0,
      centerOfMassMm: [0, 5.0, 0],
      mountHoles: [
        { id: 'm1', posMm: [-20.3, 0, -24.1], diameterMm: 3.2 },
        { id: 'm2', posMm: [31.7, 0, -19.0], diameterMm: 3.2 },
        { id: 'm3', posMm: [31.7, 0, 8.9], diameterMm: 3.2 },
        { id: 'm4', posMm: [-19.0, 0, 24.1], diameterMm: 3.2 },
      ],
      cadCutoutProfile: { type: 'rect', widthMm: 69.2, depthMm: 54.0, toleranceMm: 0.3 },
    },
    electrical: { vccMinV: 7.0, vccMaxV: 12.0, logicLevelV: 5.0, maxCurrentMa: 500 },
    pins: buildArduinoUnoPins(),
    defaultAttrs: { powered: true },
  },
  {
    id: 'board.heltec.lora32_v3',
    version: '1.0.0',
    name: 'Heltec WiFi LoRa 32 V3',
    shortName: 'Heltec V3',
    description: 'ESP32-S3 + rádio LoRa SX1262 + display OLED 0.96" I²C (GPIO17/18). Lógica estrita 3,3V.',
    category: 'mcu',
    tier: 'free',
    physical: {
      dimensionsMm: { width: 50.2, depth: 25.5, height: 10.2 },
      massGrams: 15.0,
      centerOfMassMm: [0, 4.5, 0],
      mountHoles: [],
      cadCutoutProfile: { type: 'rect', widthMm: 50.8, depthMm: 26.1, toleranceMm: 0.3 },
    },
    electrical: { vccMinV: 3.3, vccMaxV: 5.0, logicLevelV: 3.3, maxCurrentMa: 300 },
    pins: buildHeltecV3Pins(),
    defaultAttrs: { powered: true, oledText: 'LACOR MNR v3' },
  },
  {
    id: 'base.breadboard.400',
    version: '1.0.0',
    name: 'Protoboard 400 Pontos',
    shortName: 'Protoboard',
    description: 'Matriz de prototipagem 30 colunas (A–E e F–J) com trilhos duplos de alimentação (+/-) em passo 2,54 mm.',
    category: 'base',
    tier: 'free',
    physical: {
      dimensionsMm: { width: 82.0, depth: 55.0, height: 8.5 },
      massGrams: 42.0,
      centerOfMassMm: [0, 4.2, 0],
      mountHoles: [],
    },
    electrical: {},
    pins: buildBreadboard400Pins(),
    defaultAttrs: {},
  },
  {
    id: 'indicator.led.5mm',
    version: '1.0.0',
    name: 'LED Difuso 5 mm',
    shortName: 'LED 5mm',
    description: 'Diodo emissor de luz 5 mm (Vf ~2,0V, Imax 20 mA). Exige resistor limitador em série.',
    category: 'indicator',
    tier: 'free',
    physical: {
      dimensionsMm: { width: 5.8, depth: 5.8, height: 15.0 },
      massGrams: 0.5,
      centerOfMassMm: [0, 7.5, 0],
      mountHoles: [],
    },
    electrical: { forwardVoltageV: 2.0, maxCurrentMa: 20 },
    pins: [
      { id: 'ANODE', name: 'Anodo (+)', type: 'passive', posMm: [-1.27, 2.0, 0] },
      { id: 'CATHODE', name: 'Catodo (-)', type: 'passive', posMm: [1.27, 2.0, 0] },
    ],
    defaultAttrs: { color: 'red' },
  },
  {
    id: 'passive.resistor.tht',
    version: '1.0.0',
    name: 'Resistor THT 1/4W',
    shortName: 'Resistor',
    description: 'Resistor axial com código de 4 faixas dinâmicas conforme resistência configurada.',
    category: 'passive',
    tier: 'free',
    physical: {
      dimensionsMm: { width: 10.16, depth: 2.6, height: 4.0 },
      massGrams: 0.3,
      centerOfMassMm: [0, 2.5, 0],
      mountHoles: [],
    },
    electrical: {},
    pins: [
      { id: 'A', name: 'Terminal A', type: 'passive', posMm: [-5.08, 2.0, 0] },
      { id: 'B', name: 'Terminal B', type: 'passive', posMm: [5.08, 2.0, 0] },
    ],
    defaultAttrs: { resistanceOhms: 220 },
  },
  {
    id: 'sensor.sht31',
    version: '1.0.0',
    name: 'Sensirion SHT31 (I²C)',
    shortName: 'SHT31',
    description: 'Sensor digital de temperatura e umidade I²C (0x44/0x45). Limite absoluto em SDA/SCL: VDD + 0,3V.',
    category: 'sensor',
    tier: 'free',
    physical: {
      dimensionsMm: { width: 18.0, depth: 13.0, height: 4.5 },
      massGrams: 2.0,
      centerOfMassMm: [0, 2.0, 0],
      mountHoles: [
        { id: 'h1', posMm: [-6.5, 0, -4.0], diameterMm: 2.5 },
        { id: 'h2', posMm: [6.5, 0, -4.0], diameterMm: 2.5 },
      ],
      cadCutoutProfile: { type: 'rect', widthMm: 18.6, depthMm: 13.6, toleranceMm: 0.3 },
    },
    electrical: { vccMinV: 2.15, vccMaxV: 5.5, logicLevelV: 3.3 },
    pins: [
      { id: 'VIN', name: 'VIN (2.15–5.5V)', type: 'power', posMm: [-3.81, 3.0, 4.5] },
      { id: 'GND', name: 'GND', type: 'ground', posMm: [-1.27, 3.0, 4.5] },
      { id: 'SCL', name: 'SCL (I²C)', type: 'i2c_scl', posMm: [1.27, 3.0, 4.5] },
      { id: 'SDA', name: 'SDA (I²C)', type: 'i2c_sda', posMm: [3.81, 3.0, 4.5] },
    ],
    defaultAttrs: { tempC: 4.2, humidityPct: 58 },
  },
  {
    id: 'actuator.servo.mg995',
    version: '1.0.0',
    name: 'Servo Motor MG995',
    shortName: 'Servo MG995',
    description: 'Servo de alto torque (10 kgf·cm @ 6V) usado no Braço LACOR. Corrente de stall até 1,2 A.',
    category: 'actuator',
    tier: 'free',
    physical: {
      dimensionsMm: { width: 40.7, depth: 19.7, height: 42.9 },
      massGrams: 55.0,
      centerOfMassMm: [0, 18.0, 0],
      mountHoles: [
        { id: 'fl_1', posMm: [-24.5, 27.5, -5.0], diameterMm: 4.2 },
        { id: 'fl_2', posMm: [-24.5, 27.5, 5.0], diameterMm: 4.2 },
        { id: 'fr_1', posMm: [24.5, 27.5, -5.0], diameterMm: 4.2 },
        { id: 'fr_2', posMm: [24.5, 27.5, 5.0], diameterMm: 4.2 },
      ],
      cadCutoutProfile: { type: 'rect', widthMm: 41.2, depthMm: 20.2, toleranceMm: 0.3 },
    },
    electrical: { vccMinV: 4.8, vccMaxV: 7.2, stallCurrentMa: 1200, logicLevelV: 5.0 },
    pins: [
      { id: 'GND', name: 'GND (Marrom)', type: 'ground', posMm: [-22.0, 6.0, -2.54] },
      { id: 'VCC', name: 'VCC (Vermelho · 5–6V)', type: 'power', posMm: [-22.0, 6.0, 0] },
      { id: 'SIG', name: 'PWM (Laranja)', type: 'pwm', logicMaxV: 5.5, posMm: [-22.0, 6.0, 2.54] },
    ],
    defaultAttrs: { angleDeg: 90 },
    mechanicalActuator: {
      kind: 'rotary_servo',
      minAngleDeg: 0,
      maxAngleDeg: 180,
      stallTorqueKgCmAt6V: 10.0,
      speedSecPer60DegAt6V: 0.16,
      shaftOriginMm: [10.0, 42.9, 0],
      shaftAxis: [0, 1, 0],
    },
  },
  {
    id: 'input.button.tactile',
    version: '1.0.0',
    name: 'Botão Tátil 6×6 mm',
    shortName: 'Botão 6×6',
    description:
      'Chave momentânea THT de 4 terminais (ponte sobre o canal central da protoboard). Use INPUT_PULLUP ou resistor pull-down.',
    category: 'sensor',
    tier: 'free',
    physical: {
      dimensionsMm: { width: 6.2, depth: 7.8, height: 5.5 },
      massGrams: 0.4,
      centerOfMassMm: [0, 2.8, 0],
      mountHoles: [],
    },
    electrical: { logicLevelV: 5.0, maxCurrentMa: 50 },
    pins: [
      { id: '1A', name: 'Terminal 1A', type: 'passive', posMm: [-2.54, 1.5, -3.81] },
      { id: '2A', name: 'Terminal 2A', type: 'passive', posMm: [2.54, 1.5, -3.81] },
      { id: '1B', name: 'Terminal 1B', type: 'passive', posMm: [-2.54, 1.5, 3.81] },
      { id: '2B', name: 'Terminal 2B', type: 'passive', posMm: [2.54, 1.5, 3.81] },
    ],
    defaultAttrs: { pressed: false },
  },
  {
    id: 'indicator.buzzer.piezo',
    version: '1.0.0',
    name: 'Buzzer Piezo 5V Ativo',
    shortName: 'Buzzer 5V',
    description:
      'Sinalizador acústico piezoelétrico 5V (~25 mA). Respeite a polaridade (+ / −) ao conectar em pinos digitais.',
    category: 'indicator',
    tier: 'free',
    physical: {
      dimensionsMm: { width: 12.0, depth: 12.0, height: 9.5 },
      massGrams: 2.5,
      centerOfMassMm: [0, 4.8, 0],
      mountHoles: [],
    },
    electrical: { vccMinV: 3.3, vccMaxV: 5.5, maxCurrentMa: 30 },
    pins: [
      { id: 'POS', name: 'Positivo (+)', type: 'passive', posMm: [-3.81, 1.5, 0] },
      { id: 'NEG', name: 'Negativo (−)', type: 'ground', posMm: [3.81, 1.5, 0] },
    ],
    defaultAttrs: { frequencyHz: 2400 },
  },
  {
    id: 'display.oled.ssd1306',
    version: '1.0.0',
    name: 'Display OLED 0.96" SSD1306',
    shortName: 'OLED 0.96"',
    description:
      'Display gráfico I²C 128×64 (endereço 0x3C) compatível com 3,3V e 5V. Grupo E — Free.',
    category: 'indicator',
    tier: 'free',
    physical: {
      dimensionsMm: { width: 27.0, depth: 27.0, height: 4.5 },
      massGrams: 4.0,
      centerOfMassMm: [0, 2.2, 0],
      mountHoles: [
        { id: 'h1', posMm: [-11.0, 0, -11.0], diameterMm: 2.2 },
        { id: 'h2', posMm: [11.0, 0, -11.0], diameterMm: 2.2 },
        { id: 'h3', posMm: [-11.0, 0, 11.0], diameterMm: 2.2 },
        { id: 'h4', posMm: [11.0, 0, 11.0], diameterMm: 2.2 },
      ],
      cadCutoutProfile: { type: 'rect', widthMm: 27.4, depthMm: 27.4, toleranceMm: 0.3 },
    },
    electrical: { vccMinV: 3.3, vccMaxV: 5.0, logicLevelV: 5.0, maxCurrentMa: 25 },
    pins: [
      { id: 'GND', name: 'GND', type: 'ground', posMm: [-3.81, 3.0, -11.2] },
      { id: 'VCC', name: 'VCC (3.3–5V)', type: 'power', posMm: [-1.27, 3.0, -11.2] },
      { id: 'SCL', name: 'SCL (I²C)', type: 'i2c_scl', logicMaxV: 5.5, posMm: [1.27, 3.0, -11.2] },
      { id: 'SDA', name: 'SDA (I²C)', type: 'i2c_sda', logicMaxV: 5.5, posMm: [3.81, 3.0, -11.2] },
    ],
    defaultAttrs: { line1: 'LACOR ROBOT', line2: 'DIST: 28 cm', line3: 'MOTOR: READY' },
  },
  {
    id: 'sensor.hcsr04',
    version: '1.0.0',
    name: 'Ultrassônico HC-SR04',
    shortName: 'HC-SR04',
    description:
      'Sensor de distância por ultrassom (2–400 cm, alimentação 5V). Atenção: pino ECHO entrega 5V!',
    category: 'sensor',
    tier: 'free',
    physical: {
      dimensionsMm: { width: 45.0, depth: 20.0, height: 15.0 },
      massGrams: 9.0,
      centerOfMassMm: [0, 7.5, 0],
      mountHoles: [],
      cadCutoutProfile: { type: 'rect', widthMm: 45.6, depthMm: 20.6, toleranceMm: 0.3 },
    },
    electrical: { vccMinV: 4.5, vccMaxV: 5.5, logicLevelV: 5.0, maxCurrentMa: 15 },
    pins: [
      { id: 'VCC', name: 'VCC (5V)', type: 'power', posMm: [-3.81, 2.5, 8.5] },
      { id: 'TRIG', name: 'TRIG (5V)', type: 'digital', logicMaxV: 5.5, posMm: [-1.27, 2.5, 8.5] },
      { id: 'ECHO', name: 'ECHO (Saída 5V)', type: 'digital', logicVoltageV: 5.0, posMm: [1.27, 2.5, 8.5] },
      { id: 'GND', name: 'GND', type: 'ground', posMm: [3.81, 2.5, 8.5] },
    ],
    defaultAttrs: { distanceCm: 28 },
  },
  {
    id: 'sensor.color.tcs3200',
    version: '1.0.0',
    name: 'Sensor de Cor TCS3200',
    shortName: 'Cor TCS3200',
    description:
      'Lê a cor do piso com 4 LEDs brancos. S2 e S3 escolhem o filtro e OUT devolve pulsos: quanto mais curto o pulso, mais daquela cor.',
    category: 'sensor',
    tier: 'free',
    physical: {
      dimensionsMm: { width: 32.0, depth: 32.0, height: 12.0 },
      massGrams: 8.0,
      centerOfMassMm: [0, 4.0, 0],
      mountHoles: [
        { id: 'h1', posMm: [-13.0, 0, -13.0], diameterMm: 3.0 },
        { id: 'h2', posMm: [13.0, 0, -13.0], diameterMm: 3.0 },
      ],
      cadCutoutProfile: { type: 'rect', widthMm: 32.6, depthMm: 32.6, toleranceMm: 0.3 },
    },
    electrical: { vccMinV: 2.7, vccMaxV: 5.5, logicLevelV: 5.0, maxCurrentMa: 25 },
    pins: [
      { id: 'VCC', name: 'VCC (3–5V)', type: 'power', posMm: [-7.62, 2.5, 14.0] },
      { id: 'GND', name: 'GND', type: 'ground', posMm: [-5.08, 2.5, 14.0] },
      { id: 'S0', name: 'S0 (Escala)', type: 'digital', logicMaxV: 5.5, posMm: [-2.54, 2.5, 14.0] },
      { id: 'S1', name: 'S1 (Escala)', type: 'digital', logicMaxV: 5.5, posMm: [0, 2.5, 14.0] },
      { id: 'S2', name: 'S2 (Filtro)', type: 'digital', logicMaxV: 5.5, posMm: [2.54, 2.5, 14.0] },
      { id: 'S3', name: 'S3 (Filtro)', type: 'digital', logicMaxV: 5.5, posMm: [5.08, 2.5, 14.0] },
      { id: 'OUT', name: 'OUT (Pulsos)', type: 'digital', logicVoltageV: 5.0, posMm: [7.62, 2.5, 14.0] },
    ],
    defaultAttrs: { side: 'esquerda', surface: 'branco' },
  },
  {
    id: 'sensor.camera.serial',
    version: '1.0.0',
    name: 'Câmera com Visão (Serial)',
    shortName: 'Câmera Serial',
    description:
      'Câmera que acha a linha, a marca verde e as vítimas e manda os números pela Serial, 20 vezes por segundo, a 115200 bps.',
    category: 'sensor',
    tier: 'free',
    physical: {
      dimensionsMm: { width: 36.0, depth: 45.0, height: 30.0 },
      massGrams: 19.0,
      centerOfMassMm: [0, 9.0, -4.0],
      mountHoles: [
        { id: 'h1', posMm: [-14.0, 0, -18.5], diameterMm: 3.0 },
        { id: 'h2', posMm: [14.0, 0, -18.5], diameterMm: 3.0 },
      ],
      cadCutoutProfile: { type: 'rect', widthMm: 36.6, depthMm: 45.6, toleranceMm: 0.3 },
    },
    electrical: { vccMinV: 3.6, vccMaxV: 5.5, logicLevelV: 3.3, maxCurrentMa: 200 },
    pins: [
      { id: 'VCC', name: 'VCC (5V)', type: 'power', posMm: [-2.54, 2.5, 20.0] },
      { id: 'GND', name: 'GND', type: 'ground', posMm: [0, 2.5, 20.0] },
      { id: 'TX', name: 'TX (3,3V)', type: 'digital', logicVoltageV: 3.3, logicMaxV: 5.5, posMm: [2.54, 2.5, 20.0] },
    ],
    defaultAttrs: { heightMm: 110, tiltDeg: 55, fovDeg: 60, threshold: 45 },
  },
  {
    id: 'input.potentiometer.10k',
    version: '1.0.0',
    name: 'Potenciômetro Linear 10 kΩ',
    shortName: 'Pot 10k',
    description:
      'Divisor resistivo rotativo de 10 kΩ para leitura analógica (A0–A5) e controle de velocidade ou ângulo.',
    category: 'sensor',
    tier: 'free',
    physical: {
      dimensionsMm: { width: 17.0, depth: 17.0, height: 15.0 },
      massGrams: 5.0,
      centerOfMassMm: [0, 6.5, 0],
      mountHoles: [],
    },
    electrical: { vccMinV: 3.3, vccMaxV: 5.5 },
    pins: [
      { id: 'VCC', name: 'VCC (+)', type: 'power', posMm: [-2.54, 2.0, 8.2] },
      { id: 'SIG', name: 'Wiper (Sinal)', type: 'analog', posMm: [0, 2.0, 8.2] },
      { id: 'GND', name: 'GND (−)', type: 'ground', posMm: [2.54, 2.0, 8.2] },
    ],
    defaultAttrs: { valuePct: 50 },
  },
  {
    id: 'sensor.light.ky018',
    version: '1.0.0',
    name: 'Sensor de Luz KY-018 (LDR)',
    shortName: 'Luz KY-018',
    description:
      'LDR com resistor de 10 kΩ na placa. Entrega tensão para uma porta analógica: quanto mais luz, menor a leitura.',
    category: 'sensor',
    tier: 'free',
    physical: {
      dimensionsMm: { width: 15.0, depth: 20.0, height: 7.0 },
      massGrams: 1.0,
      centerOfMassMm: [0, 1.5, 0],
      mountHoles: [],
    },
    electrical: { vccMinV: 3.3, vccMaxV: 5.5, maxCurrentMa: 1 },
    pins: [
      { id: 'SIG', name: 'S (Sinal)', type: 'analog', posMm: [-2.54, 2.5, 8.5] },
      { id: 'VCC', name: 'VCC (pino do meio)', type: 'power', posMm: [0, 2.5, 8.5] },
      { id: 'GND', name: 'GND (−)', type: 'ground', posMm: [2.54, 2.5, 8.5] },
    ],
    defaultAttrs: { lightPct: 60 },
  },
  {
    id: 'sensor.pir.hcsr501',
    version: '1.0.0',
    name: 'Sensor de Presença HC-SR501',
    shortName: 'PIR HC-SR501',
    description:
      'Percebe pessoas pelo calor em movimento, até cerca de 7 m. OUT fica em 3,3V enquanto há movimento e em 0V sem ele.',
    category: 'sensor',
    tier: 'free',
    physical: {
      dimensionsMm: { width: 32.0, depth: 24.0, height: 25.0 },
      massGrams: 6.0,
      centerOfMassMm: [0, 9.0, 0],
      mountHoles: [
        { id: 'h1', posMm: [-14.0, 0, 0], diameterMm: 2.0 },
        { id: 'h2', posMm: [14.0, 0, 0], diameterMm: 2.0 },
      ],
      cadCutoutProfile: { type: 'circle', widthMm: 23.4, depthMm: 23.4, toleranceMm: 0.3 },
    },
    electrical: { vccMinV: 4.5, vccMaxV: 20.0, logicLevelV: 3.3, maxCurrentMa: 1 },
    pins: [
      { id: 'VCC', name: 'VCC (4,5–20V)', type: 'power', posMm: [-2.54, 2.5, 10.5] },
      { id: 'OUT', name: 'OUT (Saída 3,3V)', type: 'digital', logicVoltageV: 3.3, posMm: [0, 2.5, 10.5] },
      { id: 'GND', name: 'GND', type: 'ground', posMm: [2.54, 2.5, 10.5] },
    ],
    defaultAttrs: { motion: false },
  },
  {
    id: 'sensor.ir.fc51',
    version: '1.0.0',
    name: 'Sensor de Obstáculo IR FC-51',
    shortName: 'Obstáculo FC-51',
    description:
      'LED infravermelho e receptor lado a lado: OUT vai a 0V quando há algo perto. O alcance muda no parafuso azul, de 2 a 30 cm.',
    category: 'sensor',
    tier: 'free',
    physical: {
      dimensionsMm: { width: 14.2, depth: 31.3, height: 6.6 },
      massGrams: 3.4,
      centerOfMassMm: [0, 2.0, 0],
      mountHoles: [{ id: 'h1', posMm: [0, 0, -4.0], diameterMm: 3.0 }],
    },
    electrical: { vccMinV: 3.3, vccMaxV: 5.5, logicLevelV: 5.0, maxCurrentMa: 25 },
    pins: [
      { id: 'VCC', name: 'VCC (3,3–5V)', type: 'power', posMm: [-2.54, 2.5, 14.2] },
      { id: 'GND', name: 'GND', type: 'ground', posMm: [0, 2.5, 14.2] },
      { id: 'OUT', name: 'OUT (0V = obstáculo)', type: 'digital', logicVoltageV: 5.0, posMm: [2.54, 2.5, 14.2] },
    ],
    defaultAttrs: { distanceCm: 20, rangeCm: 10 },
  },
  {
    id: 'input.joystick.ky023',
    version: '1.0.0',
    name: 'Joystick KY-023',
    shortName: 'Joystick KY-023',
    description:
      'Dois potenciômetros de 10 kΩ e um botão. Solto, VRx e VRy ficam no meio da escala; apertado, SW vai ao GND (use INPUT_PULLUP).',
    category: 'sensor',
    tier: 'free',
    physical: {
      dimensionsMm: { width: 26.0, depth: 34.0, height: 32.0 },
      massGrams: 12.0,
      centerOfMassMm: [0, 9.0, 0],
      mountHoles: [
        { id: 'h1', posMm: [-10.0, 0, -13.5], diameterMm: 3.0 },
        { id: 'h2', posMm: [10.0, 0, -13.5], diameterMm: 3.0 },
        { id: 'h3', posMm: [-10.0, 0, 12.0], diameterMm: 3.0 },
        { id: 'h4', posMm: [10.0, 0, 12.0], diameterMm: 3.0 },
      ],
    },
    electrical: { vccMinV: 3.3, vccMaxV: 5.5, maxCurrentMa: 2 },
    pins: [
      { id: 'GND', name: 'GND', type: 'ground', posMm: [-5.08, 2.5, 15.5] },
      { id: 'VCC', name: '+5V', type: 'power', posMm: [-2.54, 2.5, 15.5] },
      { id: 'VRX', name: 'VRx (Eixo X)', type: 'analog', posMm: [0, 2.5, 15.5] },
      { id: 'VRY', name: 'VRy (Eixo Y)', type: 'analog', posMm: [2.54, 2.5, 15.5] },
      { id: 'SW', name: 'SW (Botão)', type: 'digital', logicMaxV: 5.5, posMm: [5.08, 2.5, 15.5] },
    ],
    defaultAttrs: { xPct: 50, yPct: 50, pressed: false },
  },
  {
    id: 'driver.l298n',
    version: '1.0.0',
    name: 'Ponte H Dupla L298N',
    shortName: 'Ponte H L298N',
    description:
      'Driver de potência duplo (2A/canal) para 2 motores DC com controle de sentido (IN1–IN4) e PWM (ENA/ENB).',
    category: 'actuator',
    tier: 'free',
    physical: {
      dimensionsMm: { width: 43.0, depth: 43.0, height: 27.0 },
      massGrams: 26.0,
      centerOfMassMm: [0, 11.0, 0],
      mountHoles: [
        { id: 'm1', posMm: [-18.5, 0, -18.5], diameterMm: 3.2 },
        { id: 'm2', posMm: [18.5, 0, -18.5], diameterMm: 3.2 },
        { id: 'm3', posMm: [-18.5, 0, 18.5], diameterMm: 3.2 },
        { id: 'm4', posMm: [18.5, 0, 18.5], diameterMm: 3.2 },
      ],
      cadCutoutProfile: { type: 'rect', widthMm: 43.6, depthMm: 43.6, toleranceMm: 0.3 },
    },
    electrical: { vccMinV: 5.0, vccMaxV: 12.0, logicLevelV: 5.0, maxCurrentMa: 2000 },
    pins: [
      { id: 'V12', name: '12V (Motor Power)', type: 'power', posMm: [-10.16, 4.5, 18.5] },
      { id: 'GND', name: 'GND Comum', type: 'ground', posMm: [-5.08, 4.5, 18.5] },
      { id: 'V5', name: '5V Lógica', type: 'power', posMm: [0, 4.5, 18.5] },
      { id: 'IN1', name: 'IN1 (Motor A+)', type: 'digital', logicMaxV: 5.5, posMm: [6.35, 5.5, 18.5] },
      { id: 'IN2', name: 'IN2 (Motor A-)', type: 'digital', logicMaxV: 5.5, posMm: [8.89, 5.5, 18.5] },
      { id: 'IN3', name: 'IN3 (Motor B+)', type: 'digital', logicMaxV: 5.5, posMm: [11.43, 5.5, 18.5] },
      { id: 'IN4', name: 'IN4 (Motor B-)', type: 'digital', logicMaxV: 5.5, posMm: [13.97, 5.5, 18.5] },
      { id: 'OUT1', name: 'OUT1 (Motor A)', type: 'passive', posMm: [-18.5, 4.5, -5.08] },
      { id: 'OUT2', name: 'OUT2 (Motor A)', type: 'passive', posMm: [-18.5, 4.5, 0] },
      { id: 'OUT3', name: 'OUT3 (Motor B)', type: 'passive', posMm: [18.5, 4.5, -5.08] },
      { id: 'OUT4', name: 'OUT4 (Motor B)', type: 'passive', posMm: [18.5, 4.5, 0] },
    ],
    defaultAttrs: {},
  },
  {
    id: 'actuator.motor.tt',
    version: '1.0.0',
    name: 'Motor DC TT + Roda Ø65 mm',
    shortName: 'Motor TT',
    description:
      'Motor DC 3–6V com caixa de redução 1:48 e roda emborrachada Ø65 mm. Exige driver Ponte H (nunca ligue direto no GPIO!).',
    category: 'actuator',
    tier: 'free',
    physical: {
      dimensionsMm: { width: 70.0, depth: 36.0, height: 32.0 },
      massGrams: 30.0,
      centerOfMassMm: [0, 14.0, 0],
      mountHoles: [],
    },
    electrical: { vccMinV: 3.0, vccMaxV: 6.0, stallCurrentMa: 800 },
    pins: [
      { id: 'M_POS', name: 'Motor (+)', type: 'passive', posMm: [-32.0, 10.0, -2.54] },
      { id: 'M_NEG', name: 'Motor (−)', type: 'passive', posMm: [-32.0, 10.0, 2.54] },
    ],
    defaultAttrs: { rpm: 140 },
    mechanicalActuator: {
      kind: 'dc_motor',
      stallTorqueKgCmAt6V: 0.8,
      shaftOriginMm: [12.0, 16.0, 14.0],
      shaftAxis: [0, 0, 1],
    },
  },
  {
    id: 'power.battery.4xaa',
    version: '1.0.0',
    name: 'Suporte 4× Pilhas AA (6V)',
    shortName: 'Bateria 6V',
    description:
      'Fonte externa 6,0V (4× AA em série) para alimentação dedicada de servos MG995 e pontes H L298N com GND comum.',
    category: 'base',
    tier: 'free',
    physical: {
      dimensionsMm: { width: 63.0, depth: 58.0, height: 16.0 },
      massGrams: 110.0,
      centerOfMassMm: [0, 8.0, 0],
      mountHoles: [],
    },
    electrical: { vccMinV: 4.8, vccMaxV: 6.4, maxCurrentMa: 2500 },
    pins: [
      { id: 'VCC_6V', name: '+6V (Vermelho)', type: 'power', nominalVoltageV: 6.0, maxCurrentMa: 2500, posMm: [32.5, 6.0, -5.08] },
      { id: 'GND', name: 'GND (Preto)', type: 'ground', nominalVoltageV: 0, posMm: [32.5, 6.0, 5.08] },
    ],
    defaultAttrs: { voltageV: 6.0 },
  },
  {
    id: 'module.level_shifter.4ch',
    version: '1.0.0',
    name: 'Conversor Lógico 5V↔3,3V',
    shortName: 'Level Shifter',
    description:
      'Conversor bidirecional I²C/UART de 4 canais (BSS138) para integrar com segurança Arduino Uno (5V) e Heltec/SHT31 (3,3V).',
    category: 'sensor',
    tier: 'free',
    physical: {
      dimensionsMm: { width: 15.2, depth: 12.7, height: 3.5 },
      massGrams: 2.0,
      centerOfMassMm: [0, 1.8, 0],
      mountHoles: [],
    },
    electrical: { vccMinV: 3.3, vccMaxV: 5.5 },
    pins: [
      { id: 'HV', name: 'HV (5V)', type: 'power', posMm: [-5.08, 2.5, -5.08] },
      { id: 'HV1', name: 'HV1 (5V I/O)', type: 'i2c_sda', posMm: [-2.54, 2.5, -5.08] },
      { id: 'HV2', name: 'HV2 (5V I/O)', type: 'i2c_scl', posMm: [0, 2.5, -5.08] },
      { id: 'GND_H', name: 'GND (HV)', type: 'ground', posMm: [2.54, 2.5, -5.08] },
      { id: 'LV', name: 'LV (3.3V)', type: 'power', posMm: [-5.08, 2.5, 5.08] },
      { id: 'LV1', name: 'LV1 (3.3V I/O)', type: 'i2c_sda', posMm: [-2.54, 2.5, 5.08] },
      { id: 'LV2', name: 'LV2 (3.3V I/O)', type: 'i2c_scl', posMm: [0, 2.5, 5.08] },
      { id: 'GND_L', name: 'GND (LV)', type: 'ground', posMm: [2.54, 2.5, 5.08] },
    ],
    defaultAttrs: {},
  },
  {
    id: 'actuator.motor.fa130',
    version: '1.0.0',
    name: 'Mini Motor DC FA-130 + Hélice 2 Pás',
    shortName: 'Motor FA-130',
    description:
      'Mini motor DC 3–6V FA-130 (25,3×20×15,1 mm, eixo Ø2×12 mm) com hélice leve de 2 pás para mini-drones DIY. Exige driver (L298N/MOSFET) e capacitor cerâmico 100 nF.',
    category: 'actuator',
    tier: 'free',
    physical: {
      dimensionsMm: { width: 37.3, depth: 20.0, height: 15.1 },
      massGrams: 17.5,
      centerOfMassMm: [-4.0, 7.5, 0],
      mountHoles: [],
    },
    electrical: { vccMinV: 3.0, vccMaxV: 6.0, stallCurrentMa: 1200 },
    pins: [
      { id: 'M_POS', name: 'Motor (+)', type: 'passive', posMm: [14.5, 8.5, -4.5] },
      { id: 'M_NEG', name: 'Motor (−)', type: 'passive', posMm: [14.5, 8.5, 4.5] },
    ],
    defaultAttrs: { propeller: true, direction: 'CW', rpm: 12500 },
    mechanicalActuator: {
      kind: 'dc_motor',
      stallTorqueKgCmAt6V: 0.12,
      shaftOriginMm: [-18.6, 7.5, 0],
      shaftAxis: [-1, 0, 0],
    },
  },
  {
    id: 'passive.capacitor.ceramic',
    version: '1.0.0',
    name: 'Capacitor Cerâmico 100 nF (104)',
    shortName: 'Cap. 100 nF',
    description:
      'Capacitor cerâmico disco não-polarizado (100 nF / código 104) para desacoplamento de ruído de escovas em motores DC e proteção do microcontrolador.',
    category: 'passive',
    tier: 'free',
    physical: {
      dimensionsMm: { width: 6.5, depth: 2.5, height: 7.5 },
      massGrams: 0.2,
      centerOfMassMm: [0, 4.0, 0],
      mountHoles: [],
    },
    electrical: {},
    pins: [
      { id: 'A', name: 'Terminal A', type: 'passive', posMm: [-2.54, 0.4, 0] },
      { id: 'B', name: 'Terminal B', type: 'passive', posMm: [2.54, 0.4, 0] },
    ],
    defaultAttrs: { capacitanceNf: 100 },
  },
  {
    id: 'passive.capacitor.electrolytic',
    version: '1.0.0',
    name: 'Capacitor Eletrolítico 470 µF 16V',
    shortName: 'Cap. 470 µF',
    description:
      'Capacitor eletrolítico polarizado de filtro bulk (470 µF / 16V) para estabilizar picos de corrente de motores na linha da bateria LiPo/6V. Atenção à polaridade!',
    category: 'passive',
    tier: 'free',
    physical: {
      dimensionsMm: { width: 8.0, depth: 8.0, height: 12.5 },
      massGrams: 1.2,
      centerOfMassMm: [0, 6.2, 0],
      mountHoles: [],
    },
    electrical: {},
    pins: [
      { id: 'POS', name: 'Positivo (+)', type: 'power', posMm: [-1.27, 0.4, 0] },
      { id: 'NEG', name: 'Negativo (−)', type: 'ground', posMm: [1.27, 0.4, 0] },
    ],
    defaultAttrs: { capacitanceUf: 470, voltageRatingV: 16 },
  },
  {
    id: 'power.battery.lipo2s',
    version: '1.0.0',
    name: 'Bateria LiPo 2S 7,4V 850 mAh',
    shortName: 'LiPo 2S 7.4V',
    description:
      'Bateria de polímero de lítio 2S (7,4V nominais, 25C, apenas 45 g) ideal para mini-drones, seguidores de linha e Mini-Sumô de alta descarga.',
    category: 'base',
    tier: 'free',
    physical: {
      dimensionsMm: { width: 55.0, depth: 30.0, height: 14.0 },
      massGrams: 45.0,
      centerOfMassMm: [0, 7.0, 0],
      mountHoles: [],
    },
    electrical: { vccMinV: 6.6, vccMaxV: 8.4, maxCurrentMa: 20000 },
    pins: [
      {
        id: 'VCC_7V4',
        name: '+7.4V (Vermelho)',
        type: 'power',
        nominalVoltageV: 7.4,
        maxCurrentMa: 20000,
        posMm: [29.0, 6.0, -2.54],
      },
      {
        id: 'GND',
        name: 'GND (Preto)',
        type: 'ground',
        nominalVoltageV: 0,
        posMm: [29.0, 6.0, 2.54],
      },
    ],
    defaultAttrs: { voltageV: 7.4, capacityMah: 850 },
  },
  {
    id: 'sensor.ir.line_5ch',
    version: '1.0.0',
    name: 'Barra Sensor IR 5× TCRT5000',
    shortName: 'Barra 5× IR',
    description:
      'Módulo óptico refletivo de 5 canais TCRT5000 para robôs seguidores de linha e detecção de borda branca em arenas de Mini-Sumô (3,3V–5V).',
    category: 'sensor',
    tier: 'free',
    physical: {
      dimensionsMm: { width: 66.0, depth: 16.0, height: 9.0 },
      massGrams: 7.5,
      centerOfMassMm: [0, 4.5, 0],
      mountHoles: [
        { id: 'M3_L', posMm: [-28.0, 0, 0], diameterMm: 3.2 },
        { id: 'M3_R', posMm: [28.0, 0, 0], diameterMm: 3.2 },
      ],
    },
    electrical: { vccMinV: 3.3, vccMaxV: 5.5, logicLevelV: 5.0 },
    pins: [
      { id: 'VCC', name: 'VCC (3.3–5V)', type: 'power', posMm: [-7.62, 2.6, -6.0] },
      { id: 'GND', name: 'GND', type: 'ground', posMm: [-5.08, 2.6, -6.0] },
      { id: 'S1', name: 'S1 (Esq. Ext.)', type: 'digital', posMm: [-2.54, 2.6, -6.0] },
      { id: 'S2', name: 'S2 (Esq.)', type: 'digital', posMm: [0, 2.6, -6.0] },
      { id: 'S3', name: 'S3 (Centro)', type: 'digital', posMm: [2.54, 2.6, -6.0] },
      { id: 'S4', name: 'S4 (Dir.)', type: 'digital', posMm: [5.08, 2.6, -6.0] },
      { id: 'S5', name: 'S5 (Dir. Ext.)', type: 'digital', posMm: [7.62, 2.6, -6.0] },
    ],
    defaultAttrs: { thresholdPct: 50 },
  },
];

export const CATALOG_COMPONENTS: ComponentManifest[] = [...rawCatalog, ...ALL_MORE_PARTS].map((item) =>
  ComponentManifestSchema.parse(item),
);

/** Sem prototype: um componentId "constructor" vindo de um arquivo não encontra nada. */
export const CATALOG_BY_ID: Record<string, ComponentManifest> = Object.assign(
  Object.create(null) as Record<string, ComponentManifest>,
  Object.fromEntries(CATALOG_COMPONENTS.map((c) => [c.id, c])),
);
