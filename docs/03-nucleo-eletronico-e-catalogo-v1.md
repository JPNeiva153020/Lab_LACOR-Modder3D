# 03 — Núcleo Eletrônico (Clean-Room) e Catálogo Prioritário V1

**Última atualização:** 14/12/2026

## 1. Estudo Interno Clean-Room: Wokwi × Velxio × Tinkercad

| Subsistema | Tinkercad Circuits | Wokwi | Velxio *(ref. conceitual AGPLv3)* | Decisão da Nossa Plataforma |
| --- | --- | --- | --- | --- |
| **Grafo / Netlist** | Matriz 2D fixa proprietária; fios ideais de `0 Ω`. | `diagram.json` declarativo (`parts` + `connections`). | Zustand + `NetlistBuilder` com **Union-Find**. | **`.lacorproj.json` declarativo + Union-Find** em $O(\alpha(N))$ cobrindo protoboard, fios e trilhas. |
| **Componentes** | Fechado, 2D, sem medidas físicas para CAD. | `wokwi-elements` (SVG, MIT) + `.chip.json` + C/WASM (`wokwi-api.h`). | Catálogo modular TS mapeado para SPICE/digital. | **Manifesto Unificado (JSON + `.glb` + Script TS):** elétrica, ERC, dimensões reais (mm), furos CAD, massa (g) e comportamento. |
| **Execução MCU** | ISS AVR próprio; sem ESP32; *jitter* em protocolos rápidos. | `avr8js` (MIT) + emuladores dedicados ESP32/RP2040/STM32. | `avr8js`/`rp2040js` no cliente + **QEMU** backend via WebSocket. | **`avr8js` (MIT) + MicroPython WASM (MIT)** em Web Worker na V1; **QEMU ESP32/Heltec V3** no backend na V1.1/V2. |
| **Protocolos** | Abstração restrita. | API de eventos (`i2c_init`, `spi_init`, `uart_init`) de alta performance. | Listeners de registradores/portas. | **Barramento de Protocolos em TS (Clean-Room):** `I2CBus`, `SPIBus`, `UARTChannel`, `PWMChannel` reutilizáveis em qualquer placa. |
| **Elétrica / Analógica** | Modelo misto simplificado (mascara quedas reais). | Digital-first. | `ngspice-wasm` (BSD-3) *lazy* acoplado ao MCU. | **Camada Dupla:** **Motor ERC Preventivo** instantâneo sempre ativo + **`ngspice-wasm` (BSD-3)** sob demanda em Web Worker. |
| **Loop & UI** | Acoplado ao frame do navegador. | Clock virtual separado da renderização. | Lotes de ciclos a ~60 FPS + *dirty-checking*. | **Web Worker com lotes determinísticos + *dirty-checking*** para fluidez em PCs modestos. |

---

## 2. Contrato JSON do Manifesto Unificado de Componente

Cada peça do catálogo unifica **eletrônica, ERC, CAD 3D (medidas/furos) e física (massa/CoM/torque)** em um único manifesto:

```json
{
  "id": "actuator.servo.mg995",
  "version": "1.0.0",
  "name": "Servo Motor MG995 (Engrenagem Metálica)",
  "category": "actuator",
  "tier": "pro",
  "physical": {
    "dimensionsMm": { "width": 40.7, "depth": 19.7, "height": 42.9 },
    "massGrams": 55.0,
    "centerOfMassMm": [0, 0, -4.0],
    "model3d": "assets/components/mg995/model.glb",
    "mountHoles": [
      { "id": "fl_1", "posMm": [-24.5, -5.0, 27.5], "diameterMm": 4.2 },
      { "id": "fl_2", "posMm": [-24.5,  5.0, 27.5], "diameterMm": 4.2 },
      { "id": "fr_1", "posMm": [ 24.5, -5.0, 27.5], "diameterMm": 4.2 },
      { "id": "fr_2", "posMm": [ 24.5,  5.0, 27.5], "diameterMm": 4.2 }
    ],
    "cadCutoutProfile": { "type": "rect", "widthMm": 41.2, "depthMm": 20.2, "toleranceMm": 0.3 }
  },
  "electrical": {
    "vccMinV": 4.8,
    "vccMaxV": 7.2,
    "stallCurrentMa": 1200,
    "ercRules": [
      {
        "code": "HIGH_CURRENT_ON_MCU_REGULATOR",
        "severity": "WARNING",
        "message": "MG995 consome até 1,2 A em stall; alimente por fonte externa com GND comum."
      }
    ]
  },
  "pins": [
    { "id": "GND", "type": "ground", "pos3dMm": [-15, -10, 5] },
    { "id": "VCC", "type": "power", "voltageRangeV": [4.8, 7.2], "pos3dMm": [-15, -7.46, 5] },
    { "id": "SIG", "type": "digital_in", "logicMaxV": 5.5, "protocol": "PWM_SERVO_50HZ", "pos3dMm": [-15, -4.92, 5] }
  ],
  "mechanicalActuator": {
    "kind": "rotary_servo",
    "stallTorqueKgCmAt6V": 10.0,
    "speedSecPer60DegAt6V": 0.16,
    "shaftOriginMm": [10.0, 0, 42.9],
    "shaftAxis": [0, 0, 1]
  },
  "behaviorModule": "behaviors/actuators/servo_pwm.ts"
}
```

---

## 3. Catálogo Prioritário da V1 — 20 Componentes Reais

*(Decisão confirmada em 14/12/2026: **Grupo E inteiro fica no plano Free**.)*

### Grupo A — Microcontroladores & Placas (3)
| # | Componente | Dimensões / Massa (ref.) | Tensão / Lógica | Regra ERC Crítica | Plano |
| --- | --- | --- | --- | --- | --- |
| 1 | **Arduino Uno R3** | `68,6 × 53,4 mm` · `25 g` | `7–12V` VIN / `5V` lógica | Alerta em `IOREF` (5V, não 3,3V) e corrente > 40 mA/pino ou > 200 mA total. | **Free** |
| 2 | **Arduino Nano (ATmega328P)** | `45 × 18 mm` · `7 g` | `7–12V` VIN / `5V` lógica | Limite de corrente no regulador 5V/3,3V. | **Free** |
| 3 | **Heltec WiFi LoRa 32 V3 (ESP32-S3 + OLED + SX1262)** | `50,2 × 25,5 mm` · `~15 g` | `5V` USB / **`3,3V` lógica** | Bloqueia/alerta 5V nos GPIOs; alerta `GPIO17/18` (OLED interno), pinos LoRa e JTAG (`GPIO41/42`). | **Pro / LACOR** |

### Grupo B — Base & Alimentação (4)
| # | Componente | Dimensões / Massa (ref.) | Especificação | Regra ERC Crítica | Plano |
| --- | --- | --- | --- | --- | --- |
| 4 | **Protoboard 400 / 830 pontos** | `82/165 × 55 mm` · `40–80 g` | Trilhas A–E / F–J + barramentos | Detecta curto nos trilhos de alimentação e pontes invertidas. | **Free** |
| 5 | **Suporte 4× Pilhas AA (6V)** | `63 × 58 × 16 mm` · `~110 g` | `6V` nominal · `R_int` configurável | Alerta polaridade invertida ou conexão em `3.3V`. | **Free** |
| 6 | **Bateria LiPo 2S (7,4V) + Regulador Buck 5V** | `70 × 35 × 15 mm` · `~105 g` | `7,4V` / saída `5V` até `3A` | Alerta curto de alta corrente, polaridade e ausência de GND comum. | **Pro / LACOR** |
| 7 | **Conversor de Nível Lógico Bidirecional (4 ch 5V↔3,3V)** | `15,2 × 12,7 mm` · `2 g` | `HV=5V` / `LV=3,3V` | Valida `HV`, `LV`, `GND` comum e limpa alerta 5V↔3,3V. | **Pro / LACOR** |

### Grupo C — Sensores (6)
| # | Componente | Dimensões / Massa (ref.) | Protocolo / Lógica | Regra ERC Crítica | Plano |
| --- | --- | --- | --- | --- | --- |
| 8 | **Ultrassônico HC-SR04** | `45 × 20 × 15 mm` · `9 g` | `TRIG`/`ECHO` · `5V` | Alerta se `ECHO` (5V) ligar direto em GPIO 3,3V. | **Free** |
| 9 | **Sensor IR de Linha TCRT5000 (Simples)** | `32 × 14 × 7 mm` · `4 g` | Digital + Analógico (`3,3–5V`) | Valida VCC/GND e pino compatível. | **Free** |
| 10 | **Barra 5 Sensores IR (Seguidor de Linha)** | `65 × 16 × 10 mm` · `12 g` | 5× Analógico/Digital (`3,3–5V`) | Alerta polaridade e conflito de pinos analógicos. | **Pro / LACOR** |
| 11 | **Sensirion SHT31 (Temp./Umidade I²C)** | `18 × 13 mm` · `2 g` | I²C (`0x44`/`0x45`) · `2,15–5,5V` | Alerta crítico se `VDD=3,3V` com `SDA/SCL` puxados a `5V` (`VDD+0,3V`). | **Pro / LACOR** |
| 12 | **Módulo GPS NEO-6M (UART/NMEA)** | `36 × 26 mm` · `18 g` | UART `9600 bps` · `3,3V` lógica | Alerta crítico se `TX` 5V do Uno ligar direto em `RX` 3,3V do GPS. | **Pro / LACOR** |
| 13 | **Potenciômetro Linear 10 kΩ + Botão Tátil** | Padrão THT · `~5 g` | Analógico / Digital | Detecta pino flutuante sem `INPUT_PULLUP` ou pull-down. | **Free** |

### Grupo D — Atuadores & Drivers de Potência (4)
| # | Componente | Dimensões / Massa (ref.) | Elétrica / Mecânica | Regra ERC Crítica | Plano |
| --- | --- | --- | --- | --- | --- |
| 14 | **Servo SG90 (Micro)** | `23 × 12,2 × 29 mm` · `9 g` | `4,8–6V` · `1,8 kgf·cm` | Alerta ao ligar múltiplos servos no 5V USB do Arduino. | **Free** |
| 15 | **Servo MG995 (Engrenagem Metálica — Braço LACOR)** | `40,7 × 19,7 × 42,9 mm` · `55 g` | `4,8–7,2V` · `10 kgf·cm` · `1,2A stall` | Alerta obrigatório se alimentado pelo regulador 5V do MCU sem fonte externa. | **Pro / LACOR** |
| 16 | **Ponte H Dupla (L298N e TB6612FNG)** | L298N `43×43 mm` (`26 g`) · TB6612 `20×20 mm` (`4 g`) | 2 canais DC + PWM (`ENA`/`ENB`) | Valida GND comum + alerta sobre queda de ~2V no L298N. | **Free (L298N)** / **Pro (TB6612)** |
| 17 | **Motor DC c/ Redução + Roda (TT & N20 Metálico)** | TT `70×22×19 mm` (`30 g`) · Roda `Ø65 mm` | `3–6V` (TT) / `6–12V` (N20) | Alerta crítico se ligado diretamente a pino GPIO sem driver/transistor. | **Free (TT)** / **Pro (N20)** |

### Grupo E — Display, Sinalização & Passivos Essenciais (3) — **Todo Free**
| # | Componente | Dimensões / Massa (ref.) | Função | Regra ERC Crítica | Plano |
| --- | --- | --- | --- | --- | --- |
| 18 | **Display OLED 0.96" SSD1306 (I²C 128×64)** | `27 × 27 mm` · `4 g` | Framebuffer real de pixels via I²C (`0x3C`/`0x3D`) | Valida endereço I²C e alimentação compatível. | **Free** |
| 19 | **LED (5 mm — cores) + Buzzer Piezo** | Padrão THT · `1–3 g` | Brilho PWM real + áudio (`tone()` via Web Audio) | Alerta crítico de LED sem resistor limitador (calcula corrente e sinaliza queima). | **Free** |
| 20 | **Kit Passivos & Chaves (Resistor, Capacitor, NPN 2N2222 / MOSFET IRLZ44N, Diodo 1N4007)** | Padrão THT · `< 2 g` | Divisores, desacoplamento e acionamento de cargas | Valida polaridade de diodo/eletrolítico e resistor de base em BJT. | **Free** |
