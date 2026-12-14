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
];
