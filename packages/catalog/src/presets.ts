import { READY_BENCHES } from './readyBenches.js';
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
          positionMm: [28.03, 16.19],
          rotationDeg: 0,
          attrs: { resistanceOhms: 220 },
        },
        {
          instanceId: 'led_1',
          componentId: 'indicator.led.5mm',
          label: 'D1 · LED Vermelho',
          positionMm: [47.08, 16.19],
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
        // Uno D13 -> BB a8 (e8 acoplado a R1:A) -> BB a12 (R1:B) -> BB a17 (D1:ANODE) -> BB a18 (D1:CATHODE) -> Uno GND
        {
          id: 'w1',
          from: { partId: 'uno_1', pinId: 'D13' },
          to: { partId: 'bb_1', pinId: 'a8' },
          color: '#f59e0b',
          waypoints: [
            [-66.16, -14],
            [22.95, -14],
          ],
        },
        {
          id: 'w2',
          from: { partId: 'bb_1', pinId: 'a12' },
          to: { partId: 'bb_1', pinId: 'a17' },
          color: '#ef4444',
          waypoints: [
            [33.11, 1.5],
            [45.81, 1.5],
          ],
        },
        {
          id: 'w3',
          from: { partId: 'bb_1', pinId: 'a18' },
          to: { partId: 'uno_1', pinId: 'GND_3' },
          color: '#1f2937',
          waypoints: [
            [48.35, -18],
            [-68.7, -18],
          ],
        },
        // Heltec V3 (3.3V) <-> SHT31 via GPIO4/GPIO5 (seguro!)
        {
          id: 'w4',
          from: { partId: 'heltec_1', pinId: '3V3' },
          to: { partId: 'sht_1', pinId: 'VIN' },
          color: '#ef4444',
          waypoints: [
            [-49.62, -65],
            [4, -65],
            [4, -32],
            [20.19, -32],
          ],
        },
        {
          id: 'w5',
          from: { partId: 'heltec_1', pinId: 'GND_1' },
          to: { partId: 'sht_1', pinId: 'GND' },
          color: '#1f2937',
          waypoints: [
            [-52.16, -68],
            [0, -68],
            [0, -29],
            [22.73, -29],
          ],
        },
        {
          id: 'w6',
          from: { partId: 'heltec_1', pinId: 'GPIO4' },
          to: { partId: 'sht_1', pinId: 'SDA' },
          color: '#22c55e',
          waypoints: [
            [-47.08, -62],
            [8, -62],
            [8, -35],
            [27.81, -35],
          ],
        },
        {
          id: 'w7',
          from: { partId: 'heltec_1', pinId: 'GPIO5' },
          to: { partId: 'sht_1', pinId: 'SCL' },
          color: '#eab308',
          waypoints: [
            [-44.54, -59.5],
            [11.5, -59.5],
            [11.5, -37.5],
            [25.27, -37.5],
          ],
        },
        // Servo MG995 PWM signal on D9 + common GND (external VCC -> 0 ERC warnings)
        {
          id: 'w8',
          from: { partId: 'uno_1', pinId: 'D9' },
          to: { partId: 'servo_1', pinId: 'SIG' },
          color: '#38bdf8',
          waypoints: [
            [-56, -22],
            [50, -22],
            [50, -43.46],
          ],
        },
        {
          id: 'w9',
          from: { partId: 'uno_1', pinId: 'GND_2' },
          to: { partId: 'servo_1', pinId: 'GND' },
          color: '#334155',
          waypoints: [
            [-53.46, 54],
            [-10, 54],
            [-10, -25.5],
            [46, -25.5],
            [46, -48.54],
          ],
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
          waypoints: [
            [-52.16, -34],
            [26.73, -34],
          ],
        },
        {
          id: 'w_led_gnd',
          from: { partId: 'led_1', pinId: 'CATHODE' },
          to: { partId: 'uno_1', pinId: 'GND_3' },
          color: '#1f2937',
          waypoints: [
            [29.27, -38],
            [-54.7, -38],
          ],
        },
        {
          id: 'w_srv_vcc',
          from: { partId: 'uno_1', pinId: '5V' },
          to: { partId: 'servo_1', pinId: 'VCC' },
          color: '#dc2626',
          waypoints: [
            [-44.54, 34],
            [18, 34],
            [18, 22],
          ],
        },
        {
          id: 'w_srv_gnd',
          from: { partId: 'uno_1', pinId: 'GND_1' },
          to: { partId: 'servo_1', pinId: 'GND' },
          color: '#1f2937',
          waypoints: [
            [-42, 38],
            [14, 38],
            [14, 19.46],
          ],
        },
        {
          id: 'w_srv_sig',
          from: { partId: 'uno_1', pinId: 'D9' },
          to: { partId: 'servo_1', pinId: 'SIG' },
          color: '#f97316',
          waypoints: [
            [-42, -30],
            [8, -30],
            [8, 24.54],
          ],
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
          waypoints: [
            [-53.08, 55],
            [18, 55],
            [18, 34],
            [32.19, 34],
          ],
        },
        {
          id: 'w_mnr_gnd',
          from: { partId: 'uno_1', pinId: 'GND_1' },
          to: { partId: 'sht_1', pinId: 'GND' },
          color: '#1f2937',
          waypoints: [
            [-48, 59],
            [22, 59],
            [22, 37],
            [34.73, 37],
          ],
        },
        {
          id: 'w_mnr_sda',
          from: { partId: 'uno_1', pinId: 'A4' },
          to: { partId: 'sht_1', pinId: 'SDA' },
          color: '#ef4444',
          waypoints: [
            [-27.68, 51],
            [39.81, 51],
          ],
        },
        {
          id: 'w_mnr_scl',
          from: { partId: 'uno_1', pinId: 'A5' },
          to: { partId: 'sht_1', pinId: 'SCL' },
          color: '#eab308',
          waypoints: [
            [-25.14, 48],
            [37.27, 48],
          ],
        },
        // Misuse of IOREF and Heltec GPIO17 (OLED)
        {
          id: 'w_mnr_ioref',
          from: { partId: 'uno_1', pinId: 'IOREF' },
          to: { partId: 'res_1', pinId: 'A' },
          color: '#a855f7',
          waypoints: [
            [-58.16, 63],
            [62, 63],
            [62, -20],
            [44.92, -20],
          ],
        },
        {
          id: 'w_mnr_oled',
          from: { partId: 'heltec_1', pinId: 'GPIO17' },
          to: { partId: 'res_1', pinId: 'B' },
          color: '#38bdf8',
          waypoints: [
            [-10, -56],
            [55.08, -56],
          ],
        },
      ],
    },
  },
  {
    schemaVersion: '1.0',
    id: 'preset-robot-drive',
    name: 'Robô LACOR — L298N + Motor TT + HC-SR04 + OLED + 4×AA',
    description:
      'Bancada de robótica completa: Arduino Uno controlando Ponte H L298N + Motor DC TT alimentados por 4×AA (6V) com GND comum, sensor HC-SR04, Display OLED SSD1306 e Buzzer 5V.',
    circuit: {
      parts: [
        {
          instanceId: 'uno_1',
          componentId: 'board.arduino.uno',
          label: 'U1 · Arduino Uno',
          positionMm: [-58, 22],
          rotationDeg: 0,
          attrs: { powered: true },
        },
        {
          instanceId: 'bat_1',
          componentId: 'power.battery.4xaa',
          label: 'B1 · Bateria 6V (4×AA)',
          positionMm: [-58, -48],
          rotationDeg: 0,
          attrs: { voltageV: 6.0 },
        },
        {
          instanceId: 'l298_1',
          componentId: 'driver.l298n',
          label: 'DRV1 · Ponte H L298N',
          positionMm: [24, -44],
          rotationDeg: 0,
          attrs: {},
        },
        {
          instanceId: 'motor_1',
          componentId: 'actuator.motor.tt',
          label: 'M1 · Motor TT + Roda',
          positionMm: [94, -44],
          rotationDeg: 0,
          attrs: { rpm: 140 },
        },
        {
          instanceId: 'oled_1',
          componentId: 'display.oled.ssd1306',
          label: 'DISP1 · OLED 0.96"',
          positionMm: [18, 26],
          rotationDeg: 0,
          attrs: { line1: 'LACOR ROBOT', line2: 'DIST: 28 cm', line3: 'MOTOR: READY' },
        },
        {
          instanceId: 'ultra_1',
          componentId: 'sensor.hcsr04',
          label: 'US1 · HC-SR04',
          positionMm: [72, 24],
          rotationDeg: 0,
          attrs: { distanceCm: 28 },
        },
        {
          instanceId: 'buz_1',
          componentId: 'indicator.buzzer.piezo',
          label: 'BZ1 · Buzzer 5V',
          positionMm: [108, 24],
          rotationDeg: 0,
          attrs: { frequencyHz: 2400 },
        },
      ],
      wires: [
        // 4xAA 6V -> L298N V12 & Common GND
        {
          id: 'wr_bat_pos',
          from: { partId: 'bat_1', pinId: 'VCC_6V' },
          to: { partId: 'l298_1', pinId: 'V12' },
          color: '#ef4444',
          waypoints: [
            [-14, -53.08],
            [-14, -18],
            [13.84, -18],
          ],
        },
        {
          id: 'wr_bat_gnd',
          from: { partId: 'bat_1', pinId: 'GND' },
          to: { partId: 'l298_1', pinId: 'GND' },
          color: '#1f2937',
          waypoints: [
            [-18, -42.92],
            [-18, -14],
            [18.92, -14],
          ],
        },
        // Common GND Uno <-> L298N
        {
          id: 'wr_uno_gnd_drv',
          from: { partId: 'uno_1', pinId: 'GND_3' },
          to: { partId: 'l298_1', pinId: 'GND' },
          color: '#334155',
          waypoints: [
            [-70.7, -14],
            [18.92, -14],
          ],
        },
        // Uno D5/D6 -> L298N IN1/IN2
        {
          id: 'wr_in1',
          from: { partId: 'uno_1', pinId: 'D5' },
          to: { partId: 'l298_1', pinId: 'IN1' },
          color: '#38bdf8',
          waypoints: [
            [-46.57, -10],
            [30.35, -10],
          ],
        },
        {
          id: 'wr_in2',
          from: { partId: 'uno_1', pinId: 'D6' },
          to: { partId: 'l298_1', pinId: 'IN2' },
          color: '#a855f7',
          waypoints: [
            [-49.11, -6],
            [32.89, -6],
          ],
        },
        // L298N OUT3/OUT4 -> Motor TT
        {
          id: 'wr_m_pos',
          from: { partId: 'l298_1', pinId: 'OUT3' },
          to: { partId: 'motor_1', pinId: 'M_POS' },
          color: '#f97316',
          waypoints: [
            [52, -49.08],
            [52, -46.54],
          ],
        },
        {
          id: 'wr_m_neg',
          from: { partId: 'l298_1', pinId: 'OUT4' },
          to: { partId: 'motor_1', pinId: 'M_NEG' },
          color: '#eab308',
          waypoints: [
            [54, -44],
            [54, -41.46],
          ],
        },
        // Uno A4/A5 -> OLED SDA/SCL + 5V/GND
        {
          id: 'wr_oled_sda',
          from: { partId: 'uno_1', pinId: 'A4' },
          to: { partId: 'oled_1', pinId: 'SDA' },
          color: '#22c55e',
          waypoints: [
            [-37.68, 56],
            [0, 56],
            [0, 6],
            [21.81, 6],
          ],
        },
        {
          id: 'wr_oled_scl',
          from: { partId: 'uno_1', pinId: 'A5' },
          to: { partId: 'oled_1', pinId: 'SCL' },
          color: '#eab308',
          waypoints: [
            [-35.14, 53],
            [-4, 53],
            [-4, 9],
            [19.27, 9],
          ],
        },
        // Uno D8 -> Buzzer POS & GND
        {
          id: 'wr_buz_sig',
          from: { partId: 'uno_1', pinId: 'D8' },
          to: { partId: 'buz_1', pinId: 'POS' },
          color: '#f59e0b',
          waypoints: [
            [-55.46, -2],
            [104.19, -2],
          ],
        },
        {
          id: 'wr_buz_gnd',
          from: { partId: 'buz_1', pinId: 'NEG' },
          to: { partId: 'uno_1', pinId: 'GND_2' },
          color: '#1f2937',
          waypoints: [
            [111.81, 59],
            [-55.46, 59],
          ],
        },
      ],
    },
  },
  {
    schemaVersion: '1.0',
    id: 'preset-drone-quad-mdf',
    name: 'Drone Quadricóptero DIY MDF — 4× FA-130 + Capacitores + LiPo 2S',
    description:
      'Conjunto completo de mini-drone DIY em chassi MDF: Arduino Uno, 2× Pontes H L298N (4 canais), 4× Mini Motores FA-130 com hélices 2 pás (2 CW + 2 CCW), 4× capacitores cerâmicos 100 nF em paralelo nos motores, eletrolítico 470 µF bulk e Bateria LiPo 2S 7,4V.',
    circuit: {
      parts: [
        {
          instanceId: 'uno_1',
          componentId: 'board.arduino.uno',
          label: 'U1 · Controladora Uno',
          positionMm: [0, 8],
          rotationDeg: 0,
          attrs: { powered: true },
        },
        {
          instanceId: 'lipo_1',
          componentId: 'power.battery.lipo2s',
          label: 'B1 · LiPo 2S 7,4V',
          positionMm: [-86, 8],
          rotationDeg: 0,
          attrs: { voltageV: 7.4, capacityMah: 850 },
        },
        {
          instanceId: 'cap_bulk',
          componentId: 'passive.capacitor.electrolytic',
          label: 'C_BULK · 470 µF 16V',
          positionMm: [-48, -28],
          rotationDeg: 0,
          attrs: { capacitanceUf: 470, voltageRatingV: 16 },
        },
        {
          instanceId: 'drv_front',
          componentId: 'driver.l298n',
          label: 'DRV1 · L298N Dianteiro',
          positionMm: [0, -56],
          rotationDeg: 0,
          attrs: {},
        },
        {
          instanceId: 'drv_rear',
          componentId: 'driver.l298n',
          label: 'DRV2 · L298N Traseiro',
          positionMm: [0, 68],
          rotationDeg: 0,
          attrs: {},
        },
        {
          instanceId: 'm_fl',
          componentId: 'actuator.motor.fa130',
          label: 'M1 · FA-130 Front-Esq (CW)',
          positionMm: [-86, -58],
          rotationDeg: 0,
          attrs: { propeller: true, direction: 'CW', rpm: 12500 },
        },
        {
          instanceId: 'm_fr',
          componentId: 'actuator.motor.fa130',
          label: 'M2 · FA-130 Front-Dir (CCW)',
          positionMm: [86, -58],
          rotationDeg: 180,
          attrs: { propeller: true, direction: 'CCW', rpm: 12500 },
        },
        {
          instanceId: 'm_rl',
          componentId: 'actuator.motor.fa130',
          label: 'M3 · FA-130 Tras-Esq (CCW)',
          positionMm: [-86, 62],
          rotationDeg: 0,
          attrs: { propeller: true, direction: 'CCW', rpm: 12500 },
        },
        {
          instanceId: 'm_rr',
          componentId: 'actuator.motor.fa130',
          label: 'M4 · FA-130 Tras-Dir (CW)',
          positionMm: [86, 62],
          rotationDeg: 180,
          attrs: { propeller: true, direction: 'CW', rpm: 12500 },
        },
        {
          instanceId: 'c_fl',
          componentId: 'passive.capacitor.ceramic',
          label: 'C1 · 100 nF (M1)',
          positionMm: [-54, -58],
          rotationDeg: 90,
          attrs: { capacitanceNf: 100 },
        },
        {
          instanceId: 'c_fr',
          componentId: 'passive.capacitor.ceramic',
          label: 'C2 · 100 nF (M2)',
          positionMm: [54, -58],
          rotationDeg: 90,
          attrs: { capacitanceNf: 100 },
        },
        {
          instanceId: 'c_rl',
          componentId: 'passive.capacitor.ceramic',
          label: 'C3 · 100 nF (M3)',
          positionMm: [-54, 62],
          rotationDeg: 90,
          attrs: { capacitanceNf: 100 },
        },
        {
          instanceId: 'c_rr',
          componentId: 'passive.capacitor.ceramic',
          label: 'C4 · 100 nF (M4)',
          positionMm: [54, 62],
          rotationDeg: 90,
          attrs: { capacitanceNf: 100 },
        },
      ],
      wires: [
        // LiPo 2S (+7.4V) -> Bulk Capacitor (+) -> Both L298N V12
        {
          id: 'wd_vcc_cap',
          from: { partId: 'lipo_1', pinId: 'VCC_7V4' },
          to: { partId: 'cap_bulk', pinId: 'POS' },
          color: '#ef4444',
          waypoints: [
            [-54, -20],
            [-49.27, -20],
          ],
        },
        {
          id: 'wd_vcc_f',
          from: { partId: 'cap_bulk', pinId: 'POS' },
          to: { partId: 'drv_front', pinId: 'V12' },
          color: '#ef4444',
          waypoints: [
            [-49.27, -34],
            [-10.16, -34],
          ],
        },
        {
          id: 'wd_vcc_r',
          from: { partId: 'lipo_1', pinId: 'VCC_7V4' },
          to: { partId: 'drv_rear', pinId: 'V12' },
          color: '#dc2626',
          waypoints: [
            [-50, 88],
            [-10.16, 88],
          ],
        },
        // Common GND: LiPo -> Bulk Cap (-) -> Both L298N GND -> Uno GND
        {
          id: 'wd_gnd_cap',
          from: { partId: 'lipo_1', pinId: 'GND' },
          to: { partId: 'cap_bulk', pinId: 'NEG' },
          color: '#1f2937',
          waypoints: [
            [-50, -16],
            [-46.73, -16],
          ],
        },
        {
          id: 'wd_gnd_f',
          from: { partId: 'cap_bulk', pinId: 'NEG' },
          to: { partId: 'drv_front', pinId: 'GND' },
          color: '#1f2937',
          waypoints: [
            [-46.73, -31],
            [-5.08, -31],
          ],
        },
        {
          id: 'wd_gnd_r',
          from: { partId: 'lipo_1', pinId: 'GND' },
          to: { partId: 'drv_rear', pinId: 'GND' },
          color: '#1f2937',
          waypoints: [
            [-44, 92],
            [-5.08, 92],
          ],
        },
        {
          id: 'wd_gnd_uno',
          from: { partId: 'cap_bulk', pinId: 'NEG' },
          to: { partId: 'uno_1', pinId: 'GND_3' },
          color: '#334155',
          waypoints: [
            [-40, -24],
            [-12.7, -24],
          ],
        },
        // Uno PWM/Digital -> Front L298N IN1..IN4
        {
          id: 'wd_f_in1',
          from: { partId: 'uno_1', pinId: 'D3' },
          to: { partId: 'drv_front', pinId: 'IN1' },
          color: '#38bdf8',
        },
        {
          id: 'wd_f_in2',
          from: { partId: 'uno_1', pinId: 'D5' },
          to: { partId: 'drv_front', pinId: 'IN2' },
          color: '#0ea5e9',
        },
        {
          id: 'wd_f_in3',
          from: { partId: 'uno_1', pinId: 'D6' },
          to: { partId: 'drv_front', pinId: 'IN3' },
          color: '#a855f7',
        },
        {
          id: 'wd_f_in4',
          from: { partId: 'uno_1', pinId: 'D9' },
          to: { partId: 'drv_front', pinId: 'IN4' },
          color: '#8b5cf6',
        },
        // Uno -> Rear L298N IN1..IN4
        {
          id: 'wd_r_in1',
          from: { partId: 'uno_1', pinId: 'D10' },
          to: { partId: 'drv_rear', pinId: 'IN1' },
          color: '#22c55e',
          waypoints: [
            [42, -16],
            [42, 92],
            [6.35, 92],
          ],
        },
        {
          id: 'wd_r_in2',
          from: { partId: 'uno_1', pinId: 'D11' },
          to: { partId: 'drv_rear', pinId: 'IN2' },
          color: '#10b981',
          waypoints: [
            [45, -18],
            [45, 95],
            [8.89, 95],
          ],
        },
        {
          id: 'wd_r_in3',
          from: { partId: 'uno_1', pinId: 'D4' },
          to: { partId: 'drv_rear', pinId: 'IN3' },
          color: '#f59e0b',
          waypoints: [
            [48, -14],
            [48, 98],
            [11.43, 98],
          ],
        },
        {
          id: 'wd_r_in4',
          from: { partId: 'uno_1', pinId: 'D7' },
          to: { partId: 'drv_rear', pinId: 'IN4' },
          color: '#eab308',
          waypoints: [
            [51, -12],
            [51, 101],
            [13.97, 101],
          ],
        },
        // Front-Left Motor M1 + 100nF Ceramic Cap C1 in parallel
        { id: 'wd_m1_p', from: { partId: 'drv_front', pinId: 'OUT1' }, to: { partId: 'c_fl', pinId: 'A' }, color: '#f97316' },
        { id: 'wd_m1_n', from: { partId: 'drv_front', pinId: 'OUT2' }, to: { partId: 'c_fl', pinId: 'B' }, color: '#64748b' },
        { id: 'wd_c1_p', from: { partId: 'c_fl', pinId: 'A' }, to: { partId: 'm_fl', pinId: 'M_POS' }, color: '#f97316' },
        { id: 'wd_c1_n', from: { partId: 'c_fl', pinId: 'B' }, to: { partId: 'm_fl', pinId: 'M_NEG' }, color: '#64748b' },
        // Front-Right Motor M2 + 100nF Ceramic Cap C2 in parallel
        { id: 'wd_m2_p', from: { partId: 'drv_front', pinId: 'OUT3' }, to: { partId: 'c_fr', pinId: 'A' }, color: '#f97316' },
        { id: 'wd_m2_n', from: { partId: 'drv_front', pinId: 'OUT4' }, to: { partId: 'c_fr', pinId: 'B' }, color: '#64748b' },
        { id: 'wd_c2_p', from: { partId: 'c_fr', pinId: 'A' }, to: { partId: 'm_fr', pinId: 'M_POS' }, color: '#f97316' },
        { id: 'wd_c2_n', from: { partId: 'c_fr', pinId: 'B' }, to: { partId: 'm_fr', pinId: 'M_NEG' }, color: '#64748b' },
        // Rear-Left Motor M3 + 100nF Ceramic Cap C3 in parallel
        { id: 'wd_m3_p', from: { partId: 'drv_rear', pinId: 'OUT1' }, to: { partId: 'c_rl', pinId: 'A' }, color: '#f97316' },
        { id: 'wd_m3_n', from: { partId: 'drv_rear', pinId: 'OUT2' }, to: { partId: 'c_rl', pinId: 'B' }, color: '#64748b' },
        { id: 'wd_c3_p', from: { partId: 'c_rl', pinId: 'A' }, to: { partId: 'm_rl', pinId: 'M_POS' }, color: '#f97316' },
        { id: 'wd_c3_n', from: { partId: 'c_rl', pinId: 'B' }, to: { partId: 'm_rl', pinId: 'M_NEG' }, color: '#64748b' },
        // Rear-Right Motor M4 + 100nF Ceramic Cap C4 in parallel
        { id: 'wd_m4_p', from: { partId: 'drv_rear', pinId: 'OUT3' }, to: { partId: 'c_rr', pinId: 'A' }, color: '#f97316' },
        { id: 'wd_m4_n', from: { partId: 'drv_rear', pinId: 'OUT4' }, to: { partId: 'c_rr', pinId: 'B' }, color: '#64748b' },
        { id: 'wd_c4_p', from: { partId: 'c_rr', pinId: 'A' }, to: { partId: 'm_rr', pinId: 'M_POS' }, color: '#f97316' },
        { id: 'wd_c4_n', from: { partId: 'c_rr', pinId: 'B' }, to: { partId: 'm_rr', pinId: 'M_NEG' }, color: '#64748b' },
      ],
    },
  },
  {
    schemaVersion: '1.0',
    id: 'preset-line-follower-v2',
    name: 'Robô Seguidor de Linha V2 — Barra 5× IR + L298N + 2× TT + LiPo 2S',
    description:
      'Arquitetura completa de seguidor de linha PID: Arduino Uno lendo Barra 5× TCRT5000 (A0–A4), Ponte H L298N acionando 2 Motores DC TT com capacitores 100 nF + filtro bulk 470 µF na LiPo 2S 7,4V.',
    circuit: {
      parts: [
        {
          instanceId: 'uno_1',
          componentId: 'board.arduino.uno',
          label: 'U1 · Arduino Uno (PID)',
          positionMm: [-18, 12],
          rotationDeg: 0,
          attrs: { powered: true },
        },
        {
          instanceId: 'ir_bar',
          componentId: 'sensor.ir.line_5ch',
          label: 'IR1 · Barra 5× TCRT5000',
          positionMm: [-18, 66],
          rotationDeg: 0,
          attrs: { thresholdPct: 50 },
        },
        {
          instanceId: 'l298_1',
          componentId: 'driver.l298n',
          label: 'DRV1 · Ponte H L298N',
          positionMm: [-18, -54],
          rotationDeg: 0,
          attrs: {},
        },
        {
          instanceId: 'lipo_1',
          componentId: 'power.battery.lipo2s',
          label: 'B1 · LiPo 2S 7,4V',
          positionMm: [-100, -10],
          rotationDeg: 0,
          attrs: { voltageV: 7.4, capacityMah: 850 },
        },
        {
          instanceId: 'cap_bulk',
          componentId: 'passive.capacitor.electrolytic',
          label: 'C_BULK · 470 µF 16V',
          positionMm: [-58, -32],
          rotationDeg: 0,
          attrs: { capacitanceUf: 470, voltageRatingV: 16 },
        },
        {
          instanceId: 'm_left',
          componentId: 'actuator.motor.tt',
          label: 'M1 · Motor Esq. TT',
          positionMm: [-98, -58],
          rotationDeg: 180,
          attrs: { rpm: 160 },
        },
        {
          instanceId: 'm_right',
          componentId: 'actuator.motor.tt',
          label: 'M2 · Motor Dir. TT',
          positionMm: [76, -58],
          rotationDeg: 0,
          attrs: { rpm: 160 },
        },
        {
          instanceId: 'c_left',
          componentId: 'passive.capacitor.ceramic',
          label: 'C1 · 100 nF (M1)',
          positionMm: [-52, -58],
          rotationDeg: 90,
          attrs: { capacitanceNf: 100 },
        },
        {
          instanceId: 'c_right',
          componentId: 'passive.capacitor.ceramic',
          label: 'C2 · 100 nF (M2)',
          positionMm: [24, -58],
          rotationDeg: 90,
          attrs: { capacitanceNf: 100 },
        },
      ],
      wires: [
        // LiPo 7.4V -> Bulk Cap -> L298N V12 & Common GND
        { id: 'wl_vcc_cap', from: { partId: 'lipo_1', pinId: 'VCC_7V4' }, to: { partId: 'cap_bulk', pinId: 'POS' }, color: '#ef4444' },
        { id: 'wl_vcc_drv', from: { partId: 'cap_bulk', pinId: 'POS' }, to: { partId: 'l298_1', pinId: 'V12' }, color: '#ef4444' },
        { id: 'wl_gnd_cap', from: { partId: 'lipo_1', pinId: 'GND' }, to: { partId: 'cap_bulk', pinId: 'NEG' }, color: '#1f2937' },
        { id: 'wl_gnd_drv', from: { partId: 'cap_bulk', pinId: 'NEG' }, to: { partId: 'l298_1', pinId: 'GND' }, color: '#1f2937' },
        { id: 'wl_gnd_uno', from: { partId: 'cap_bulk', pinId: 'NEG' }, to: { partId: 'uno_1', pinId: 'GND_3' }, color: '#334155' },
        // Uno D5, D6, D9 e D10 (todos com PWM) -> L298N IN1..IN4
        { id: 'wl_in1', from: { partId: 'uno_1', pinId: 'D5' }, to: { partId: 'l298_1', pinId: 'IN1' }, color: '#38bdf8' },
        { id: 'wl_in2', from: { partId: 'uno_1', pinId: 'D6' }, to: { partId: 'l298_1', pinId: 'IN2' }, color: '#0ea5e9' },
        { id: 'wl_in3', from: { partId: 'uno_1', pinId: 'D9' }, to: { partId: 'l298_1', pinId: 'IN3' }, color: '#a855f7' },
        { id: 'wl_in4', from: { partId: 'uno_1', pinId: 'D10' }, to: { partId: 'l298_1', pinId: 'IN4' }, color: '#8b5cf6' },
        // L298N -> Ceramic Caps -> Left & Right TT Motors
        { id: 'wl_ml_p', from: { partId: 'l298_1', pinId: 'OUT1' }, to: { partId: 'c_left', pinId: 'A' }, color: '#f97316' },
        { id: 'wl_ml_n', from: { partId: 'l298_1', pinId: 'OUT2' }, to: { partId: 'c_left', pinId: 'B' }, color: '#64748b' },
        { id: 'wl_cl_p', from: { partId: 'c_left', pinId: 'A' }, to: { partId: 'm_left', pinId: 'M_POS' }, color: '#f97316' },
        { id: 'wl_cl_n', from: { partId: 'c_left', pinId: 'B' }, to: { partId: 'm_left', pinId: 'M_NEG' }, color: '#64748b' },
        { id: 'wl_mr_p', from: { partId: 'l298_1', pinId: 'OUT3' }, to: { partId: 'c_right', pinId: 'A' }, color: '#f97316' },
        { id: 'wl_mr_n', from: { partId: 'l298_1', pinId: 'OUT4' }, to: { partId: 'c_right', pinId: 'B' }, color: '#64748b' },
        { id: 'wl_cr_p', from: { partId: 'c_right', pinId: 'A' }, to: { partId: 'm_right', pinId: 'M_POS' }, color: '#f97316' },
        { id: 'wl_cr_n', from: { partId: 'c_right', pinId: 'B' }, to: { partId: 'm_right', pinId: 'M_NEG' }, color: '#64748b' },
        // IR 5-ch Bar -> Uno 5V, GND, A0..A4
        { id: 'wl_ir_vcc', from: { partId: 'uno_1', pinId: '5V' }, to: { partId: 'ir_bar', pinId: 'VCC' }, color: '#ef4444' },
        { id: 'wl_ir_gnd', from: { partId: 'uno_1', pinId: 'GND_2' }, to: { partId: 'ir_bar', pinId: 'GND' }, color: '#1f2937' },
        { id: 'wl_ir_s1', from: { partId: 'ir_bar', pinId: 'S1' }, to: { partId: 'uno_1', pinId: 'A0' }, color: '#22c55e' },
        { id: 'wl_ir_s2', from: { partId: 'ir_bar', pinId: 'S2' }, to: { partId: 'uno_1', pinId: 'A1' }, color: '#10b981' },
        { id: 'wl_ir_s3', from: { partId: 'ir_bar', pinId: 'S3' }, to: { partId: 'uno_1', pinId: 'A2' }, color: '#eab308' },
        { id: 'wl_ir_s4', from: { partId: 'ir_bar', pinId: 'S4' }, to: { partId: 'uno_1', pinId: 'A3' }, color: '#f59e0b' },
        { id: 'wl_ir_s5', from: { partId: 'ir_bar', pinId: 'S5' }, to: { partId: 'uno_1', pinId: 'A4' }, color: '#38bdf8' },
      ],
    },
  },
  {
    schemaVersion: '1.0',
    id: 'preset-sumo-500g-v2',
    name: 'Robô Mini-Sumô 500g V2 — HC-SR04 + IR Borda + L298N + 2× TT + LiPo 2S',
    description:
      'Eletrônica completa de Mini-Sumô 500g: Arduino Uno, Ultrassônico HC-SR04 para busca do oponente, Barra IR para detecção da borda branca do dojô, Buzzer 5s regulamentar, Ponte H L298N, 2× Motores TT com capacitores 100 nF + 470 µF e LiPo 2S 7,4V.',
    circuit: {
      parts: [
        {
          instanceId: 'uno_1',
          componentId: 'board.arduino.uno',
          label: 'U1 · Arduino Uno (Sumô)',
          positionMm: [-10, 12],
          rotationDeg: 0,
          attrs: { powered: true },
        },
        {
          instanceId: 'us_front',
          componentId: 'sensor.hcsr04',
          label: 'US1 · HC-SR04 (Oponente)',
          positionMm: [62, 16],
          rotationDeg: 0,
          attrs: { distanceCm: 22 },
        },
        {
          instanceId: 'ir_edge',
          componentId: 'sensor.ir.line_5ch',
          label: 'IR1 · Sensor Borda Dojô',
          positionMm: [-10, 68],
          rotationDeg: 0,
          attrs: { thresholdPct: 45 },
        },
        {
          instanceId: 'buz_1',
          componentId: 'indicator.buzzer.piezo',
          label: 'BZ1 · Contagem 5s Sumô',
          positionMm: [58, 54],
          rotationDeg: 0,
          attrs: { frequencyHz: 2600 },
        },
        {
          instanceId: 'l298_1',
          componentId: 'driver.l298n',
          label: 'DRV1 · Ponte H L298N',
          positionMm: [-10, -54],
          rotationDeg: 0,
          attrs: {},
        },
        {
          instanceId: 'lipo_1',
          componentId: 'power.battery.lipo2s',
          label: 'B1 · LiPo 2S 7,4V',
          positionMm: [-96, -8],
          rotationDeg: 0,
          attrs: { voltageV: 7.4, capacityMah: 850 },
        },
        {
          instanceId: 'cap_bulk',
          componentId: 'passive.capacitor.electrolytic',
          label: 'C_BULK · 470 µF 16V',
          positionMm: [-54, -30],
          rotationDeg: 0,
          attrs: { capacitanceUf: 470, voltageRatingV: 16 },
        },
        {
          instanceId: 'm_left',
          componentId: 'actuator.motor.tt',
          label: 'M1 · Tração Esq.',
          positionMm: [-92, -58],
          rotationDeg: 180,
          attrs: { rpm: 140 },
        },
        {
          instanceId: 'm_right',
          componentId: 'actuator.motor.tt',
          label: 'M2 · Tração Dir.',
          positionMm: [84, -58],
          rotationDeg: 0,
          attrs: { rpm: 140 },
        },
        {
          instanceId: 'c_left',
          componentId: 'passive.capacitor.ceramic',
          label: 'C1 · 100 nF (M1)',
          positionMm: [-46, -58],
          rotationDeg: 90,
          attrs: { capacitanceNf: 100 },
        },
        {
          instanceId: 'c_right',
          componentId: 'passive.capacitor.ceramic',
          label: 'C2 · 100 nF (M2)',
          positionMm: [30, -58],
          rotationDeg: 90,
          attrs: { capacitanceNf: 100 },
        },
      ],
      wires: [
        // LiPo 7.4V -> Bulk Cap -> L298N V12 & Common GND
        { id: 'ws_vcc_cap', from: { partId: 'lipo_1', pinId: 'VCC_7V4' }, to: { partId: 'cap_bulk', pinId: 'POS' }, color: '#ef4444' },
        { id: 'ws_vcc_drv', from: { partId: 'cap_bulk', pinId: 'POS' }, to: { partId: 'l298_1', pinId: 'V12' }, color: '#ef4444' },
        { id: 'ws_gnd_cap', from: { partId: 'lipo_1', pinId: 'GND' }, to: { partId: 'cap_bulk', pinId: 'NEG' }, color: '#1f2937' },
        { id: 'ws_gnd_drv', from: { partId: 'cap_bulk', pinId: 'NEG' }, to: { partId: 'l298_1', pinId: 'GND' }, color: '#1f2937' },
        { id: 'ws_gnd_uno', from: { partId: 'cap_bulk', pinId: 'NEG' }, to: { partId: 'uno_1', pinId: 'GND_3' }, color: '#334155' },
        // Uno D5..D8 -> L298N IN1..IN4
        { id: 'ws_in1', from: { partId: 'uno_1', pinId: 'D5' }, to: { partId: 'l298_1', pinId: 'IN1' }, color: '#38bdf8' },
        { id: 'ws_in2', from: { partId: 'uno_1', pinId: 'D6' }, to: { partId: 'l298_1', pinId: 'IN2' }, color: '#0ea5e9' },
        { id: 'ws_in3', from: { partId: 'uno_1', pinId: 'D7' }, to: { partId: 'l298_1', pinId: 'IN3' }, color: '#a855f7' },
        { id: 'ws_in4', from: { partId: 'uno_1', pinId: 'D8' }, to: { partId: 'l298_1', pinId: 'IN4' }, color: '#8b5cf6' },
        // L298N -> Ceramic Caps -> Left & Right Motors
        { id: 'ws_ml_p', from: { partId: 'l298_1', pinId: 'OUT1' }, to: { partId: 'c_left', pinId: 'A' }, color: '#f97316' },
        { id: 'ws_ml_n', from: { partId: 'l298_1', pinId: 'OUT2' }, to: { partId: 'c_left', pinId: 'B' }, color: '#64748b' },
        { id: 'ws_cl_p', from: { partId: 'c_left', pinId: 'A' }, to: { partId: 'm_left', pinId: 'M_POS' }, color: '#f97316' },
        { id: 'ws_cl_n', from: { partId: 'c_left', pinId: 'B' }, to: { partId: 'm_left', pinId: 'M_NEG' }, color: '#64748b' },
        { id: 'ws_mr_p', from: { partId: 'l298_1', pinId: 'OUT3' }, to: { partId: 'c_right', pinId: 'A' }, color: '#f97316' },
        { id: 'ws_mr_n', from: { partId: 'l298_1', pinId: 'OUT4' }, to: { partId: 'c_right', pinId: 'B' }, color: '#64748b' },
        { id: 'ws_cr_p', from: { partId: 'c_right', pinId: 'A' }, to: { partId: 'm_right', pinId: 'M_POS' }, color: '#f97316' },
        { id: 'ws_cr_n', from: { partId: 'c_right', pinId: 'B' }, to: { partId: 'm_right', pinId: 'M_NEG' }, color: '#64748b' },
        // HC-SR04 -> Uno 5V, GND, D9 (TRIG), D10 (ECHO) routed cleanly in front of transducers!
        {
          id: 'ws_us_vcc',
          from: { partId: 'uno_1', pinId: '5V' },
          to: { partId: 'us_front', pinId: 'VCC' },
          color: '#ef4444',
          waypoints: [
            [-12.54, 42],
            [58.19, 42],
          ],
        },
        {
          id: 'ws_us_gnd',
          from: { partId: 'uno_1', pinId: 'GND_1' },
          to: { partId: 'us_front', pinId: 'GND' },
          color: '#1f2937',
          waypoints: [
            [-10, 45],
            [65.81, 45],
          ],
        },
        {
          id: 'ws_us_trig',
          from: { partId: 'uno_1', pinId: 'D9' },
          to: { partId: 'us_front', pinId: 'TRIG' },
          color: '#22c55e',
          waypoints: [
            [-10, -18],
            [32, -18],
            [32, 36],
            [60.73, 36],
          ],
        },
        {
          id: 'ws_us_echo',
          from: { partId: 'uno_1', pinId: 'D10' },
          to: { partId: 'us_front', pinId: 'ECHO' },
          color: '#eab308',
          waypoints: [
            [-12.54, -21],
            [35, -21],
            [35, 39],
            [63.27, 39],
          ],
        },
        // IR Edge Bar -> Uno 5V, GND, A0/A1
        { id: 'ws_ir_vcc', from: { partId: 'uno_1', pinId: '5V' }, to: { partId: 'ir_edge', pinId: 'VCC' }, color: '#ef4444' },
        { id: 'ws_ir_gnd', from: { partId: 'uno_1', pinId: 'GND_2' }, to: { partId: 'ir_edge', pinId: 'GND' }, color: '#1f2937' },
        { id: 'ws_ir_s1', from: { partId: 'ir_edge', pinId: 'S1' }, to: { partId: 'uno_1', pinId: 'A0' }, color: '#10b981' },
        { id: 'ws_ir_s5', from: { partId: 'ir_edge', pinId: 'S5' }, to: { partId: 'uno_1', pinId: 'A1' }, color: '#38bdf8' },
        // 5-second Sumo countdown buzzer on D11 + GND
        { id: 'ws_buz_p', from: { partId: 'uno_1', pinId: 'D11' }, to: { partId: 'buz_1', pinId: 'POS' }, color: '#f59e0b' },
        { id: 'ws_buz_n', from: { partId: 'buz_1', pinId: 'NEG' }, to: { partId: 'uno_1', pinId: 'GND_2' }, color: '#1f2937' },
      ],
    },
  },
];

const follower = rawPresets.find((p) => p.id === 'preset-line-follower-v2')!;
const sonarWire = (id: string, uno: string, sonar: string, color: string) => ({
  id,
  from: { partId: 'uno_1', pinId: uno },
  to: { partId: 'us_front', pinId: sonar },
  color,
});

/** O seguidor de linha com um ultrassom na frente, para as pistas com obstáculo. */
const followerWithSonar = {
  ...follower,
  id: 'preset-line-follower-sonar',
  name: 'Seguidor de Linha com Ultrassom — Resgate estilo OBR',
  description: 'O seguidor de linha com um HC-SR04 em D2 (TRIG) e D3 (ECHO) para enxergar obstáculos.',
  circuit: {
    parts: [
      ...follower.circuit.parts,
      {
        instanceId: 'us_front',
        componentId: 'sensor.hcsr04',
        label: 'US1 · HC-SR04 (Obstáculo)',
        positionMm: [62, 40],
        rotationDeg: 0,
        attrs: { distanceCm: 80 },
      },
    ],
    wires: [
      ...follower.circuit.wires,
      sonarWire('wl_us_vcc', '5V', 'VCC', '#ef4444'),
      sonarWire('wl_us_gnd', 'GND_1', 'GND', '#1f2937'),
      sonarWire('wl_us_trig', 'D2', 'TRIG', '#22c55e'),
      sonarWire('wl_us_echo', 'D3', 'ECHO', '#eab308'),
    ],
  },
};

const colorSensor = (instanceId: string, side: 'esquerda' | 'direita', positionMm: [number, number], out: string) => ({
  part: {
    instanceId,
    componentId: 'sensor.color.tcs3200',
    label: `${side === 'esquerda' ? 'COR1' : 'COR2'} · TCS3200 (${side})`,
    positionMm,
    rotationDeg: 0,
    attrs: { side, surface: 'branco' },
  },
  wires: (
    [
      ['5V', 'VCC', '#ef4444'],
      ['GND_2', 'GND', '#1f2937'],
      // S0 alto e S1 baixo: escala de 20%, a mais usada com o Uno
      ['5V', 'S0', '#ef4444'],
      ['GND_2', 'S1', '#1f2937'],
      ['D4', 'S2', '#a855f7'],
      ['D7', 'S3', '#38bdf8'],
      [out, 'OUT', '#22c55e'],
    ] as const
  ).map(([uno, pin, color]) => ({
    id: `wl_${instanceId}_${pin.toLowerCase()}`,
    from: { partId: 'uno_1', pinId: uno },
    to: { partId: instanceId, pinId: pin },
    color,
  })),
});
const colorPair = [
  colorSensor('cor_esq', 'esquerda', [-78, 66], 'D8'),
  colorSensor('cor_dir', 'direita', [44, 82], 'D12'),
];

/** Resgate completo: linha, obstáculo e marca verde. */
const followerWithColor = {
  ...followerWithSonar,
  id: 'preset-line-follower-color',
  name: 'Seguidor de Linha com Sensores de Cor — Marca verde estilo OBR',
  description: 'O seguidor com ultrassom e dois TCS3200. S2 em D4, S3 em D7 e as saídas em D8 (esquerda) e D12 (direita).',
  circuit: {
    parts: [...followerWithSonar.circuit.parts, ...colorPair.map((c) => c.part)],
    wires: [...followerWithSonar.circuit.wires, ...colorPair.flatMap((c) => c.wires)],
  },
};

/** A câmera no lugar da barra de sensores: o texto dela chega no D0. */
const followerWithCamera = {
  ...follower,
  id: 'preset-line-follower-camera',
  name: 'Seguidor de Linha com Câmera — Visão no Arduino',
  description: 'O seguidor de linha com uma câmera com visão ligada ao D0 (RX). Ela manda a posição da linha pela Serial.',
  circuit: {
    parts: [
      ...follower.circuit.parts.filter((p) => p.instanceId !== 'ir_bar'),
      {
        instanceId: 'cam_1',
        componentId: 'sensor.camera.serial',
        label: 'CAM1 · Câmera com visão',
        positionMm: [62, 40],
        rotationDeg: 0,
        attrs: { heightMm: 110, tiltDeg: 55, fovDeg: 60, threshold: 45 },
      },
    ],
    wires: [
      ...follower.circuit.wires.filter((w) => w.from.partId !== 'ir_bar' && w.to.partId !== 'ir_bar'),
      ...(
        [
          ['5V', 'VCC', '#ef4444'],
          ['GND_2', 'GND', '#1f2937'],
          ['D0', 'TX', '#22c55e'],
        ] as const
      ).map(([uno, pin, color]) => ({
        id: `wl_cam_${pin.toLowerCase()}`,
        from: { partId: 'uno_1', pinId: uno },
        to: { partId: 'cam_1', pinId: pin },
        color,
      })),
    ],
  },
};

export const LACOR_PRESETS: ProjectDocument[] = [...rawPresets, followerWithSonar, followerWithColor, followerWithCamera, ...READY_BENCHES].map((p) =>
  ProjectDocumentSchema.parse(p),
);
