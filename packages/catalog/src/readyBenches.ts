import { CATALOG_BY_ID } from './components.js';
import type { ProjectDocument } from '@lacor/schema';

type Bench = { id: string; name: string; description: string; parts: Array<[id: string, componentId: string, x: number, z: number, attrs?: Record<string, number | string | boolean>]>; links: string[] };

const COLORS = ['#38bdf8', '#facc15', '#10b981', '#f97316', '#a855f7', '#f472b6', '#22d3ee', '#a3e635'];
const five = (id: string) => [`uno_1:5V>${id}:VCC`, `uno_1:GND_1>${id}:GND`];
const bus = (id: string) => [...five(id), `uno_1:A4>${id}:SDA`, `uno_1:A5>${id}:SCL`];

/** Bancadas prontas com peças que o código comanda por biblioteca. */
const BENCHES: Bench[] = [
  {
    id: 'preset-termometro-lcd',
    name: 'Termômetro com tela',
    description: 'DHT22 mede o ar e o LCD mostra temperatura e umidade.',
    parts: [['dht', 'sensor.dht22', 55, 35], ['lcd', 'display.lcd1602', 60, -25]],
    links: [...five('dht'), 'uno_1:D2>dht:DATA', ...bus('lcd')],
  },
  {
    id: 'preset-trena-oled',
    name: 'Trena eletrônica',
    description: 'O ultrassom mede a distância e a tela OLED mostra o número e uma barra.',
    parts: [['sonar', 'sensor.hcsr04', 60, 40], ['oled', 'display.oled.ssd1306', 55, -20]],
    links: [...five('sonar'), 'uno_1:D7>sonar:TRIG', 'uno_1:D8>sonar:ECHO', ...bus('oled')],
  },
  {
    id: 'preset-fita-led',
    name: 'Barra de luz colorida',
    description: 'O potenciômetro escolhe a cor de oito LEDs endereçáveis.',
    parts: [['pot', 'input.potentiometer.10k', 55, 35], ['r1', 'passive.resistor.tht', 42, -35, { resistanceOhms: 330 }], ['fita', 'indicator.neopixel.8', 75, -10]],
    links: [...five('pot'), 'uno_1:A0>pot:SIG', ...five('fita'), 'uno_1:D6>r1:A', 'r1:B>fita:DIN'],
  },
  {
    id: 'preset-cofre-teclado',
    name: 'Cofre com senha',
    description: 'Digite 2580 no teclado: o LCD confirma e o servo destranca.',
    parts: [['teclado', 'input.keypad.4x4', 85, 50], ['lcd', 'display.lcd1602', 70, -30], ['servo', 'actuator.servo.sg90', 10, 85], ['pilhas', 'power.battery.4xaa', -60, 95]],
    links: [
      ...['R1', 'R2', 'R3', 'R4', 'C1', 'C2', 'C3', 'C4'].map((pin, i) => `uno_1:D${i + 2}>teclado:${pin}`),
      ...bus('lcd'),
      'pilhas:VCC_6V>servo:VCC',
      'pilhas:GND>servo:GND',
      'uno_1:GND_2>pilhas:GND',
      'uno_1:D10>servo:PWM',
    ],
  },
  {
    id: 'preset-relogio-digital',
    name: 'Relógio de mesa',
    description: 'O módulo de relógio guarda a hora e o display de quatro dígitos mostra.',
    parts: [['rtc', 'module.rtc', 55, 35], ['visor', 'display.tm1637', 60, -20]],
    links: [...bus('rtc'), ...five('visor'), 'uno_1:D2>visor:CLK', 'uno_1:D3>visor:DIO'],
  },
  {
    id: 'preset-motor-passo',
    name: 'Ponteiro com motor de passo',
    description: 'O potenciômetro escolhe o ângulo e o motor de passo vai até ele.',
    parts: [['pot', 'input.potentiometer.10k', 50, 45], ['motor', 'actuator.stepper.28byj', 75, -10]],
    links: [...five('pot'), 'uno_1:A0>pot:SIG', ...five('motor'), ...[1, 2, 3, 4].map((n) => `uno_1:D${n + 7}>motor:IN${n}`)],
  },
];

const wireColor = (from: string, i: number) => (/:(5V|VCC)/.test(from) ? '#ef4444' : from.includes(':GND') ? '#1f2937' : COLORS[i % COLORS.length]);

export const READY_BENCHES: ProjectDocument[] = BENCHES.map(({ id, name, description, parts, links }) => ({
  schemaVersion: '1.0',
  id,
  name,
  description,
  circuit: {
    parts: [
      { instanceId: 'uno_1', componentId: 'board.arduino.uno', label: 'Arduino Uno', positionMm: [-40, 10], rotationDeg: 0, attrs: { powered: true } },
      ...parts.map(([instanceId, componentId, x, z, attrs]) => ({ instanceId, componentId, label: CATALOG_BY_ID[componentId].shortName, positionMm: [x, z] as [number, number], rotationDeg: 0 as const, attrs: { ...CATALOG_BY_ID[componentId].defaultAttrs, ...attrs } })),
    ],
    wires: links.map((link, i) => {
      const [from, to] = link.split('>').map((ref) => ({ partId: ref.split(':')[0], pinId: ref.split(':')[1] }));
      return { id: `w${i + 1}`, from, to, color: wireColor(link, i) };
    }),
  },
}));
