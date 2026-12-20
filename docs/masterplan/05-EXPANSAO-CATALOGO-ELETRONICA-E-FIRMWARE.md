# 05 — Expansão do Catálogo, Motor ERC v2, Firmware Real e Editor UGC

Este capítulo planeja o crescimento estruturado da biblioteca de peças de **21 componentes atuais (`v0.1`) → 80+ (`V1.0`) → 150+ (`V2.0`)**, a evolução do motor elétrico preventivo **ERC v2**, a arquitetura multi-motor de simulação (AVR real, ESP32/QEMU, MicroPython e SPICE analógico) e o funcionamento técnico do **Editor de Componentes Customizados (`Component Forge`)**.

---

## 1. Roadmap de Expansão do Catálogo (8 Famílias Padronizadas)

Todos os novos componentes seguem o mesmo contrato unificado: manifesto JSON validado por Zod v4 + asset `.glb` PBR (LOD0/LOD1) com âncoras `pin_*`/`mount_hole_*` + massa e dimensões reais de datasheet + modelo elétrico/mecânico.

| Família | Já no Protótipo v0.1 (`21`) | Alvo V1.0 (`80+`) | Alvo V2.0 (`150+`) |
| --- | --- | --- | --- |
| **1. MCUs & Placas** | Arduino Uno R3, Heltec WiFi LoRa 32 V3 | Arduino Nano, Mega 2560, ESP32 DevKit v1, ESP32-C3 SuperMini, Raspberry Pi Pico (RP2040), STM32 Blue Pill | Teensy 4.1, Arduino Pro Mini, ESP32-CAM, NodeMCU v2, Placa Custom LACOR |
| **2. Sensores de Competição & IoT** | SHT31 (I²C), HC-SR04, Barra IR 5× TCRT5000 | Barra IR 8× e 16× (QTR-8RC/QTR-8A), TCRT5000 individual, TCS34725 (cor OBR), VL53L0X (ToF laser), MPU6050 (IMU 6 eixos), Neo-6M GPS (UART), BMP280, DS18B20, Endstop/Fim de curso | BNO085 (IMU 9 eixos), Lidar VL53L5CX, INA219 (sensor corrente/tensão), HX711 (célula de carga), DHT22, LDR, MQ-2, Termopar MAX6675, Encoder óptico/magnético AS5600 |
| **3. Atuadores & Propulsão** | Servo MG995, Motor TT Amarelo 1:48, Mini Motor FA-130 | Micro Servo SG90, Servo DS3218 (20 kg·cm), Motor N20 (100/200/600/1000 RPM), Motor JGA25-370 (c/ encoder), Motor Brushless 1806/2204 (drone/combate), Solenoide 5V | Motor de Passo NEMA 17, 28BYJ-48, Atuador Linear, Motor Coreless 8520 (mini-drone), Motor Brushless Inrunner 2845 (combate), Bomba d'água mini |
| **4. Drivers & Eletrônica de Potência** | Ponte H L298N, Level Shifter 4ch I²C | **TB6612FNG** (mosfet eficiente), **DRV8833**, **BTS7960** (Sumô alta corrente), MOSFET canal N (IRLZ44N / IRF520), ESC Brushless 12A/30A, Relé 1/2/4 canais, ULN2003, Driver A4988/TMC2209 | Controladora Vesc Mini, Driver DRV8871, Relé de Estado Sólido (SSR), Diodo Flyback 1N4007/Schottky SS34, Optoacoplador PC817 |
| **5. Energia & Proteção** | Bateria 4×AA, Bateria LiPo 2S 7,4V | LiPo 1S (3,7V), LiPo 3S (11,1V), LiPo 4S, Célula 18650 (suporte 1x/2x/3x), Buck LM2596, Buck-Boost MT3608, Carregador TP4056, Chave Gangorra/Slide, Fusível/PTC, Conector XT60/JST | BMS 2S/3S, Fonte de Bancada Regulável Virtual (0–30V / 0–5A), Capacitor Supercap, Chave Geral Kill-Switch (OBR/Combate), Reguladores 7805/AMS1117-3.3 |
| **6. Displays, Áudio & Comunicação** | OLED SSD1306 128×64, Buzzer Piezo | LCD 16×2 I²C, Display TFT ST7735, Matriz LED 8×8, Fita WS2812B (NeoPixel), Módulo Bluetooth HC-05, nRF24L01+, MicroSD SPI, Receptor RC FlySky/ELRS | E-Paper 2.13", Display ILI9341 touch, LoRa SX1278/SX1262 avulso, CAN Transceiver MCP2515, DFPlayer Mini |
| **7. Passivos, Entrada & Prototipagem** | Protoboard 400 pts, LED 5mm, Resistor THT, Botão Tátil, Potenciômetro 10k, Cap. Cerâmico 104, Cap. Eletrolítico | Protoboard 830 pts, Mini 170 pts, Perfboard soldável, Joystick Analógico 2 eixos, Keypad 4×4, Encoder Rotativo EC11, DIP Switch, Barra de Pinos, Resistor variável/Shunt, LED RGB 4 pinos, LED IR + Fotodiodo | TrimPot multivoltas, Resistor de Potência, Termistor NTC, Transistor NPN/PNP (2N2222, BC547, TIP122), Amp-Op LM358, CI 555, CI 74HC595 |
| **8. Mecânica Padronizada** *(Montagem 3D)* | Rodas Slick/Off-Road/Mecanum, Hélices 2 pás CW/CCW | Perfis em U/L (tipo FTC/alumínio), Eixos Ø2/3/4/5/6 mm, Acoplamentos D-shaft, Rolamentos 608/623/MR105, Engrenagens retas (módulo 0.5/1.0), Roda boba (*caster*), Espaçadores Latão M3, Parafusos/Porcas M2/M3/M4, Hélices 3 pás/5" | Polias GT2 e correias, Cremalheiras, Chifres/Horns de servo metálicos, Amortecedores, Armas Spinner/Drum/Bar (combate), Ganchos/Garras paramétricas, Juntas Cardan |

---

## 2. Motor ERC v2 (Regras Preventivas Elétricas, Térmicas e Didáticas)

Evoluindo das regras básicas do protótipo para **22 verificações preventivas explicativas** (cada alerta traz *Causa*, *Consequência física*, *Ação corretiva* e destaque visual direto na cena 2D/3D):

| Código | Severidade | Regra / Fenômeno Verificado |
| --- | :---: | --- |
| `ERC_SHORT_VCC_GND` | CRITICAL | Curto-circuito direto entre trilho de alimentação e `GND` |
| `ERC_LOGIC_LEVEL_MISMATCH` | CRITICAL | Conflito direto de nível lógico `5V ↔ 3,3V` sem *level shifter* ou divisor |
| `ERC_REVERSE_POLARITY_LIPO` | CRITICAL | Inversão de polaridade em bateria LiPo / capacitor eletrolítico / CI |
| `ERC_LED_NO_RESISTOR` | CRITICAL | LED alimentado sem resistor limitador em série (exibe corrente estimada em mA) |
| `ERC_MOTOR_DIRECT_GPIO` | CRITICAL | Motor DC/solenoide conectado diretamente a pino GPIO de MCU |
| `ERC_SERVO_MCU_OVERCURRENT` | CRITICAL | Servo de alto torque (MG995/DS3218) drenando do regulador `5V` do Arduino |
| `ERC_LIPO_UNREGULATED_MCU` | CRITICAL | LiPo 2S/3S ligada direto no pino `5V` ou `3V3` sem regulador Buck |
| `ERC_ESC_VOLTAGE_RATING` | CRITICAL | Tensão de bateria excede limite de células do ESC/driver |
| `ERC_NO_COMMON_GND` | CRITICAL | Duas fontes de alimentação distintas (ex.: LiPo + USB) sem referência `GND` comum |
| `ERC_MISSING_KILL_SWITCH` | WARNING | Montagem de combate/alta corrente sem chave geral de corte de emergência |
| `ERC_MOTOR_NO_DECOUPLING_CAP` | WARNING | Motor escovado sem capacitor cerâmico `100 nF` anti-ruído nos terminais |
| `ERC_NO_FLYBACK_DIODE` | WARNING | Carga indutiva (relé/solenoide/motor direto em transistor) sem diodo *flyback* |
| `ERC_I2C_MISSING_PULLUP` | WARNING | Barramento I²C sem resistores *pull-up* detectados (considera internos conhecidos) |
| `ERC_I2C_ADDRESS_CONFLICT` | CRITICAL | Dois módulos I²C no mesmo barramento com endereço idêntico (ex.: dois `0x3C`) |
| `ERC_UART_TX_TX_CONFLICT` | CRITICAL | `TX` ligado em `TX` em vez de cruzado `TX ↔ RX` |
| `ERC_RESERVED_GPIO_USAGE` | WARNING | Uso de pino reservado interno (OLED/LoRa/JTAG/Flash da Heltec V3 ou ESP32) |
| `ERC_IOREF_MISUSE` | CRITICAL | Uso de `IOREF` como fonte de corrente para atuadores/sensores |
| `ERC_CURRENT_BUDGET_EXCEEDED` | CRITICAL | Soma das correntes de pico ultrapassa capacidade do regulador ou conector |
| `ERC_WIRE_GAUGE_UNDERSIZED` | WARNING | Fio de sinal fino usado em malha de potência (`> 2 A`) |
| `ERC_HARNESS_TOO_SHORT` | WARNING | Distância 3D real no CAD/Montagem excede comprimento padrão do jumper |
| `ERC_RESISTOR_POWER_RATING` | WARNING | Dissipação $P = I^2 R$ excede potência nominal do resistor (ex.: `1/4 W`) |
| `ERC_FLOATING_INPUT` | INFO | Entrada digital de botão sem *pull-up* ou *pull-down* definido |

---

## 3. Arquitetura Multi-Motor de Firmware e Simulação Elétrica

1. **Camada 1 — `avr8js` Rápido no Cliente (Arduino Uno/Nano/Mega):**
   - Executa `.hex` **real** (compilado pelo backend `arduino-cli` ou importado localmente) a 16 MHz com periféricos reais (`PORT`, `ADC`, `USART0`, `Timer0/1/2`, `TWI/I²C`, `SPI`).
   - Modo fallback offline: mantém o assembler rápido embutido para códigos didáticos básicos quando o usuário estiver desconectado do backend.
2. **Camada 2 — `QEMU Espressif` Isolado (ESP32 / Heltec WiFi LoRa 32 V3 — V1.5/V2):**
   - Roda em container Docker dedicado (`apps/worker-qemu`) comunicando estado de GPIOs, display OLED SSD1306 virtual, I²C e pacote de rádio LoRa virtual entre duas placas simuladas via WebSocket.
3. **Camada 3 — `MicroPython WASM` (Cliente):**
   - Permite que turmas iniciantes programem Pico/ESP32 em Python direto no navegador com REPL interativo.
4. **Camada 4 — `ngspice-wasm` (*lazy load* em Worker — V2):**
   - Acionado apenas ao abrir o **Multímetro Virtual**, **Osciloscópio** ou modo **Análise Analógica**, calculando tensões nodais reais, curva de descarga de capacitor RC, divisor de tensão e queda de tensão sob carga de bateria.
5. **Camada 5 — Ponte `Web Serial API` (Hardware Real):**
   - Permite gravar o mesmo firmware validado diretamente na placa Arduino ou ESP32 via cabo USB no Chrome/Edge, fechando o ciclo *Simular → Gravar → Testar no Mundo Real*.

---

## 4. Especificação Técnica do Editor de Componentes Customizados (`Component Forge`)

Para permitir liberdade total na expansão do catálogo pelos próprios usuários e equipes:

```json
{
  "schemaVersion": "1.0",
  "id": "custom.usr_abc.color_tcs34725_mini",
  "name": "Sensor de Cor TCS34725 (Custom Equipe)",
  "category": "sensor",
  "massGrams": 2.4,
  "dimensionsMm": { "width": 20.4, "height": 4.2, "depth": 20.4 },
  "model": { "kind": "glb", "assetHash": "sha256:...", "lodTriangleCount": 1420 },
  "electrical": {
    "logicVoltageV": 3.3,
    "supplyRangeV": [3.0, 5.0],
    "idleCurrentMa": 0.25,
    "maxCurrentMa": 15,
    "i2cAddress": "0x29"
  },
  "pins": [
    { "id": "VIN", "name": "VIN", "type": "POWER_IN", "anchorMm": [-7.62, 2.0, 8.2] },
    { "id": "GND", "name": "GND", "type": "GND", "anchorMm": [-5.08, 2.0, 8.2] },
    { "id": "SCL", "name": "SCL", "type": "I2C_SCL", "anchorMm": [-2.54, 2.0, 8.2] },
    { "id": "SDA", "name": "SDA", "type": "I2C_SDA", "anchorMm": [0.0, 2.0, 8.2] }
  ],
  "mountHolesMm": [
    { "id": "m3_1", "x": -7.5, "z": -7.5, "diameterMm": 3.2 },
    { "id": "m3_2", "x": 7.5, "z": -7.5, "diameterMm": 3.2 }
  ],
  "behavior": {
    "runtime": "lacor-sandbox-v1",
    "scriptHash": "sha256:..."
  }
}
```

### Garantias de Segurança do Script UGC

- Executado em **Web Worker dedicado** com `globalThis` higienizado (sem `fetch`, `XMLHttpRequest`, `WebSocket`, `localStorage`, `importScripts`, `indexedDB` ou `DOM`).
- *Watchdog* de tempo máximo por tick (`<= 2 ms` médio, corte forçado em `100 ms` contínuos).
- Verificação estática AST antes da execução proibindo `eval`, `Function`, `globalThis`, `constructor` traversal e alocações ilimitadas.
- Validador de `.glb` rejeita arquivos acima de `3 MB`, mais de `15.000` triângulos ou com texturas externas não embutidas.
