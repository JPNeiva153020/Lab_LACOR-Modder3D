import { ProjectDocumentSchema, type ProjectDocument } from '@lacor/schema';

const rawPresets: ProjectDocument[] = [
  {
    schemaVersion: '1.0',
    id: 'preset-blink-safe',
    name: 'Treinamento LACOR — Blink Seguro + MNR I²C OK',
    description:
      'Circuito validado sem falhas ERC: Arduino Uno acionando LED 5 mm via resistor de 220 Ω na protoboard + Heltec V3 lendo SHT31 em 3,3V via GPIO4/GPIO5.',
    circuit: {
      parts: [
        {
          instanceId: 'uno_1',
          componentId: 'board.arduino.uno',
          label: 'U1 · Arduino Uno',
          positionMm: [-56, 20],
          rotationDeg: 0,
          attrs: { powered: true },
        },
        {
          instanceId: 'bb_1',
          componentId: 'base.breadboard.400',
          label: 'BB1 · Protoboard 400',
          positionMm: [42, 20],
          rotationDeg: 0,
          attrs: {},
        },
        {
          instanceId: 'res_1',
          componentId: 'passive.resistor.tht',
          label: 'R1 · 220 Ω',
          positionMm: [25, 16],
          rotationDeg: 0,
          attrs: { resistanceOhms: 220 },
        },
        {
          instanceId: 'led_1',
          componentId: 'indicator.led.5mm',
          label: 'D1 · LED Vermelho',
          positionMm: [48, 16],
          rotationDeg: 0,
          attrs: { color: 'red' },
        },
        {
          instanceId: 'heltec_1',
          componentId: 'board.heltec.lora32_v3',
          label: 'U2 · Heltec V3',
          positionMm: [-42, -46],
          rotationDeg: 0,
          attrs: { powered: true, oledText: 'LACOR MNR OK' },
        },
        {
          instanceId: 'sht_1',
          componentId: 'sensor.sht31',
          label: 'S1 · SHT31',
          positionMm: [24, -46],
          rotationDeg: 0,
          attrs: { tempC: 4.2, humidityPct: 58 },
        },
        {
          instanceId: 'servo_1',
          componentId: 'actuator.servo.mg995',
          label: 'M1 · MG995 (Braço)',
          positionMm: [84, -46],
          rotationDeg: 0,
          attrs: { angleDeg: 90 },
        },
      ],
      wires: [
        // Uno D13 -> Resistor A -> Resistor B -> LED Anode -> LED Cathode -> Uno GND
        {
          id: 'w1',
          from: { partId: 'uno_1', pinId: 'D13' },
          to: { partId: 'res_1', pinId: 'A' },
          color: '#f59e0b',
        },
        {
          id: 'w2',
          from: { partId: 'res_1', pinId: 'B' },
          to: { partId: 'led_1', pinId: 'ANODE' },
          color: '#ef4444',
        },
        {
          id: 'w3',
          from: { partId: 'led_1', pinId: 'CATHODE' },
          to: { partId: 'uno_1', pinId: 'GND_3' },
          color: '#1f2937',
        },
        // Heltec V3 (3.3V) <-> SHT31 via GPIO4/GPIO5 (seguro!)
        {
          id: 'w4',
          from: { partId: 'heltec_1', pinId: '3V3' },
          to: { partId: 'sht_1', pinId: 'VIN' },
          color: '#ef4444',
        },
        {
          id: 'w5',
          from: { partId: 'heltec_1', pinId: 'GND_1' },
          to: { partId: 'sht_1', pinId: 'GND' },
          color: '#1f2937',
        },
        {
          id: 'w6',
          from: { partId: 'heltec_1', pinId: 'GPIO4' },
          to: { partId: 'sht_1', pinId: 'SDA' },
          color: '#22c55e',
        },
        {
          id: 'w7',
          from: { partId: 'heltec_1', pinId: 'GPIO5' },
          to: { partId: 'sht_1', pinId: 'SCL' },
          color: '#eab308',
        },
        // Servo MG995 PWM signal on D9 + common GND (external VCC -> 0 ERC warnings)
        {
          id: 'w8',
          from: { partId: 'uno_1', pinId: 'D9' },
          to: { partId: 'servo_1', pinId: 'SIG' },
          color: '#38bdf8',
        },
        {
          id: 'w9',
          from: { partId: 'uno_1', pinId: 'GND_2' },
          to: { partId: 'servo_1', pinId: 'GND' },
          color: '#334155',
        },
      ],
    },
  },
  {
    schemaVersion: '1.0',
    id: 'preset-led-burn',
    name: 'Falha Comum — LED Sem Resistor + MG995 no 5V',
    description:
      'Demonstração do ERC preventivo: LED ligado diretamente em D13→GND sem resistor limitador (sobrecorrente) e Servo MG995 puxando corrente direto do 5V do Arduino Uno.',
    circuit: {
      parts: [
        {
          instanceId: 'uno_1',
          componentId: 'board.arduino.uno',
          label: 'U1 · Arduino Uno',
          positionMm: [-42, 0],
          rotationDeg: 0,
          attrs: { powered: true },
        },
        {
          instanceId: 'led_1',
          componentId: 'indicator.led.5mm',
          label: 'D1 · LED Sem Resistor',
          positionMm: [28, -22],
          rotationDeg: 0,
          attrs: { color: 'red' },
        },
        {
          instanceId: 'servo_1',
          componentId: 'actuator.servo.mg995',
          label: 'M1 · MG995 (1.2A Stall)',
          positionMm: [52, 22],
          rotationDeg: 0,
          attrs: { angleDeg: 135 },
        },
      ],
      wires: [
        {
          id: 'w_led_pos',
          from: { partId: 'uno_1', pinId: 'D13' },
          to: { partId: 'led_1', pinId: 'ANODE' },
          color: '#ef4444',
        },
        {
          id: 'w_led_gnd',
          from: { partId: 'led_1', pinId: 'CATHODE' },
          to: { partId: 'uno_1', pinId: 'GND_3' },
          color: '#1f2937',
        },
        {
          id: 'w_srv_vcc',
          from: { partId: 'uno_1', pinId: '5V' },
          to: { partId: 'servo_1', pinId: 'VCC' },
          color: '#dc2626',
        },
        {
          id: 'w_srv_gnd',
          from: { partId: 'uno_1', pinId: 'GND_1' },
          to: { partId: 'servo_1', pinId: 'GND' },
          color: '#1f2937',
        },
        {
          id: 'w_srv_sig',
          from: { partId: 'uno_1', pinId: 'D9' },
          to: { partId: 'servo_1', pinId: 'SIG' },
          color: '#f97316',
        },
      ],
    },
  },
  {
    schemaVersion: '1.0',
    id: 'preset-mnr-level-mismatch',
    name: 'Caso Real MNR 2026 — Conflito 5V vs 3,3V & Pinos Reservados',
    description:
      'Reproduz o diagnóstico real da MNR LACOR: SHT31 alimentado em 3,3V conectado ao barramento I²C 5V do Uno (A4/A5), uso do pino IOREF e uso do GPIO17 reservado do OLED na Heltec V3.',
    circuit: {
      parts: [
        {
          instanceId: 'uno_1',
          componentId: 'board.arduino.uno',
          label: 'U1 · Arduino Uno (5V)',
          positionMm: [-48, 22],
          rotationDeg: 0,
          attrs: { powered: true },
        },
        {
          instanceId: 'sht_1',
          componentId: 'sensor.sht31',
          label: 'S1 · SHT31 (3.3V)',
          positionMm: [36, 22],
          rotationDeg: 0,
          attrs: { tempC: 4.8, humidityPct: 62 },
        },
        {
          instanceId: 'heltec_1',
          componentId: 'board.heltec.lora32_v3',
          label: 'U2 · Heltec V3 (3.3V)',
          positionMm: [-10, -40],
          rotationDeg: 0,
          attrs: { powered: true, oledText: 'WARN: GPIO17' },
        },
        {
          instanceId: 'res_1',
          componentId: 'passive.resistor.tht',
          label: 'R1 · 10 kΩ',
          positionMm: [50, -40],
          rotationDeg: 0,
          attrs: { resistanceOhms: 10000 },
        },
      ],
      wires: [
        // SHT31 powered by 3.3V on Uno, but SDA/SCL on 5V A4/A5!
        {
          id: 'w_mnr_vcc',
          from: { partId: 'uno_1', pinId: '3V3' },
          to: { partId: 'sht_1', pinId: 'VIN' },
          color: '#f97316',
        },
        {
          id: 'w_mnr_gnd',
          from: { partId: 'uno_1', pinId: 'GND_1' },
          to: { partId: 'sht_1', pinId: 'GND' },
          color: '#1f2937',
        },
        {
          id: 'w_mnr_sda',
          from: { partId: 'uno_1', pinId: 'A4' },
          to: { partId: 'sht_1', pinId: 'SDA' },
          color: '#ef4444',
        },
        {
          id: 'w_mnr_scl',
          from: { partId: 'uno_1', pinId: 'A5' },
          to: { partId: 'sht_1', pinId: 'SCL' },
          color: '#eab308',
        },
        // Misuse of IOREF and Heltec GPIO17 (OLED)
        {
          id: 'w_mnr_ioref',
          from: { partId: 'uno_1', pinId: 'IOREF' },
          to: { partId: 'res_1', pinId: 'A' },
          color: '#a855f7',
        },
        {
          id: 'w_mnr_oled',
          from: { partId: 'heltec_1', pinId: 'GPIO17' },
          to: { partId: 'res_1', pinId: 'B' },
          color: '#38bdf8',
        },
      ],
    },
  },
];

export const LACOR_PRESETS: ProjectDocument[] = rawPresets.map((p) =>
  ProjectDocumentSchema.parse(p),
);
