import {
  assemblyDocToSection,
  createEmptyProjectV2,
  type LacorProjectV2,
  type LegoSection,
  type ProjectCategory,
  type ProjectStamp,
} from '@lacor/schema';
import { isSimulatedBoard, LACOR_PRESETS } from '@lacor/catalog';
import { tileTemplate } from '@lacor/physics-arena';
import { FIRMWARE_PRESETS } from '@lacor/sim-kernel';
import { DEFAULT_CAMERA, PROGRAMS, defaultLego } from '../lego/config.js';
import { toCadDocument } from './cadSection.js';

/** Treino em sala ou preparo para prova e evento. */
export type HomeArea = 'training' | 'events';

export interface ProjectTemplate {
  id: string;
  name: string;
  summary: string;
  category: ProjectCategory;
  circuitId?: string;
  cadId?: string;
  assemblyId?: string;
  firmwareId?: string;
  arenaScenario?: string;
  /** Quem dirige o robô ao abrir a Arena. */
  arenaControl?: 'auto' | 'firmware';
  arenaConfig?: Record<string, string | number | boolean>;
  missionId?: string;
  /** Abas da tela inicial em que aparece; sem isto, sai da categoria. */
  areas?: HomeArea[];
  /** Robô EV3 ou SPIKE com que o projeto abre. */
  lego?: () => LegoSection;
}

const EVENT_CATEGORIES: ProjectCategory[] = ['line_follower', 'sumo', 'drone'];
export const areasOf = (t: ProjectTemplate): HomeArea[] =>
  t.areas ?? [!t.missionId && EVENT_CATEGORIES.includes(t.category) ? 'events' : 'training'];

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    id: 'blank',
    name: 'Projeto em branco',
    summary: 'Bancada, CAD e montagem vazios.',
    category: 'blank',
  },
  {
    id: 'training-blink',
    name: 'Primeiro circuito',
    summary: 'Arduino Uno, LED com resistor e sensor I²C, já ligados.',
    category: 'training',
    circuitId: 'preset-blink-safe',
  },
  {
    id: 'weather-lcd',
    name: 'Termômetro com tela',
    summary: 'DHT22 mede o ar e o LCD mostra. Mude a temperatura na peça e veja o número mudar.',
    category: 'training',
    circuitId: 'preset-termometro-lcd',
    firmwareId: 'fw-termometro-lcd',
  },
  {
    id: 'ruler-oled',
    name: 'Trena eletrônica',
    summary: 'Ultrassom e tela OLED, com número e barra.',
    category: 'training',
    circuitId: 'preset-trena-oled',
    firmwareId: 'fw-trena-oled',
  },
  {
    id: 'light-bar',
    name: 'Barra de luz colorida',
    summary: 'Oito LEDs que mudam de cor pelo potenciômetro.',
    category: 'training',
    circuitId: 'preset-fita-led',
    firmwareId: 'fw-fita-led',
  },
  {
    id: 'keypad-safe',
    name: 'Cofre com senha',
    summary: 'Teclado, LCD e servo que destranca.',
    category: 'training',
    circuitId: 'preset-cofre-teclado',
    firmwareId: 'fw-cofre-teclado',
  },
  {
    id: 'desk-clock',
    name: 'Relógio de mesa',
    summary: 'Módulo de relógio e display de quatro dígitos.',
    category: 'training',
    circuitId: 'preset-relogio-digital',
    firmwareId: 'fw-relogio-digital',
  },
  {
    id: 'stepper-pointer',
    name: 'Ponteiro com motor de passo',
    summary: 'O ponteiro para no ângulo que você escolher.',
    category: 'training',
    circuitId: 'preset-motor-passo',
    firmwareId: 'fw-motor-passo',
  },
  {
    id: 'line-follower',
    name: 'Seguidor de linha',
    summary: 'Barra de 5 sensores, ponte H, chassi, montagem e pista.',
    category: 'line_follower',
    circuitId: 'preset-line-follower-v2',
    cadId: 'cad-line-follower-v2',
    assemblyId: 'asm-line-follower-v2',
    firmwareId: 'fw-line-follower',
    arenaScenario: 'line_follower',
    arenaControl: 'firmware',
  },
  {
    id: 'obr-rescue',
    name: 'Resgate estilo OBR',
    summary: 'Seguidor com ultrassom em pista com falhas, cruzamento e obstáculo.',
    category: 'line_follower',
    circuitId: 'preset-line-follower-sonar',
    cadId: 'cad-line-follower-v2',
    assemblyId: 'asm-line-follower-v2',
    firmwareId: 'fw-obr',
    arenaScenario: 'line_follower',
    arenaControl: 'firmware',
    arenaConfig: { lineTrackTemplate: 'obr_completa' },
  },
  {
    id: 'obr-green',
    name: 'Resgate com marca verde e rampa',
    summary: 'Dois sensores de cor escolhem o lado nos cruzamentos, e o robô sobe a rampa.',
    category: 'line_follower',
    circuitId: 'preset-line-follower-color',
    cadId: 'cad-line-follower-v2',
    assemblyId: 'asm-line-follower-v2',
    firmwareId: 'fw-obr-verde',
    arenaScenario: 'line_follower',
    arenaControl: 'firmware',
    arenaConfig: { lineTrackTemplate: 'obr_verde' },
  },
  {
    id: 'obr-tiles',
    name: 'Prova da OBR por ladrilhos',
    summary: 'Rampa, gangorra, marcas verdes, obstáculo e chegada, com a pontuação do manual de 2026.',
    category: 'line_follower',
    circuitId: 'preset-line-follower-color',
    cadId: 'cad-line-follower-v2',
    assemblyId: 'asm-line-follower-v2',
    firmwareId: 'fw-obr-completo',
    arenaScenario: 'line_follower',
    arenaControl: 'firmware',
    arenaConfig: { lineTrackTemplate: 'custom', customTrack: tileTemplate('medio').code },
  },
  {
    id: 'line-camera',
    name: 'Seguidor com câmera',
    summary: 'Visão computacional no Arduino: a câmera acha a linha e avisa pela Serial.',
    category: 'line_follower',
    circuitId: 'preset-line-follower-camera',
    cadId: 'cad-line-follower-v2',
    assemblyId: 'asm-line-follower-v2',
    firmwareId: 'fw-line-camera',
    arenaScenario: 'line_follower',
    arenaControl: 'firmware',
    arenaConfig: { showIrBar: false },
  },
  {
    id: 'mini-sumo',
    name: 'Mini-Sumô 500 g',
    summary: 'Rampa frontal, ultrassom, gabarito oficial e dohyo.',
    category: 'sumo',
    circuitId: 'preset-sumo-500g-v2',
    cadId: 'cad-sumo-wedge-v2',
    assemblyId: 'asm-sumo-500g-v2',
    firmwareId: 'fw-sumo',
    arenaScenario: 'sumo_push',
    arenaControl: 'firmware',
    // Sem peso e torque o robô patina e não move a caixa
    arenaConfig: { motorId: 'n20_200rpm', extraPayloadGrams: 300, showSumoBlade: true, showUltrasonicSensor: true },
  },
  {
    id: 'drone',
    name: 'Drone quadricóptero',
    summary: 'Chassi em MDF, quatro motores e cálculo de empuxo.',
    category: 'drone',
    circuitId: 'preset-drone-quad-mdf',
    cadId: 'cad-drone-mdf-quad',
    assemblyId: 'asm-drone-mdf-quad',
  },
  {
    id: 'cold-chain',
    name: 'Cadeia de frio MNR',
    summary: 'Conflito real de 5V com 3,3V para diagnosticar, com case.',
    category: 'iot',
    circuitId: 'preset-mnr-level-mismatch',
    cadId: 'cad-mnr-coldchain',
  },
  {
    id: 'patrol-robot',
    name: 'Robô de patrulha',
    summary: 'L298N, motores TT, ultrassom e OLED com firmware pronto.',
    category: 'robot',
    circuitId: 'preset-robot-drive',
    firmwareId: 'fw-robot-patrol',
  },
  {
    id: 'lego-spike',
    name: 'Seguidor SPIKE',
    summary: 'Hub, dois motores e sensor de cor, em blocos ou Python.',
    category: 'line_follower',
    areas: ['training', 'events'],
    lego: () => defaultLego('spike'),
  },
  {
    id: 'lego-ev3',
    name: 'Seguidor EV3',
    summary: 'O mesmo desafio com as portas e os sensores do EV3.',
    category: 'line_follower',
    areas: ['training', 'events'],
    lego: () => defaultLego('ev3'),
  },
  {
    id: 'lego-vision',
    name: 'SPIKE com câmera',
    summary: 'Visão computacional: acha a linha e a marca verde na imagem.',
    category: 'line_follower',
    areas: ['training', 'events'],
    lego: () => {
      const base = { ...defaultLego('spike'), camera: { ...DEFAULT_CAMERA }, track: 'obr_verde' };
      return { ...base, code: PROGRAMS.green.code(base) };
    },
  },
];

const clone = <T>(value: T): T => structuredClone(value);

export async function buildProjectFromTemplate(
  template: ProjectTemplate,
  stamp: ProjectStamp,
): Promise<LacorProjectV2> {
  const project = createEmptyProjectV2(stamp, {
    name: template.name,
    description: template.summary,
    category: template.category,
  });

  if (template.missionId) project.metadata.missionId = template.missionId;

  const circuit = LACOR_PRESETS.find((p) => p.id === template.circuitId);
  if (template.circuitId && !circuit) throw new Error(`Modelo ausente: ${template.circuitId}`);
  if (circuit) {
    project.electronics.parts = clone(circuit.circuit.parts);
    project.electronics.wires = clone(circuit.circuit.wires);
  }

  const firmware = FIRMWARE_PRESETS.find((f) => f.id === template.firmwareId);
  const uno = project.electronics.parts.find((p) => isSimulatedBoard(p.componentId));
  if (firmware && uno) {
    project.electronics.firmwaresByMcuId[uno.instanceId] = {
      firmwareId: firmware.id,
      code: firmware.code,
    };
  }

  if (template.cadId || template.assemblyId) {
    const { LACOR_ASSEMBLY_PRESETS, LACOR_CAD_PRESETS } = await import('@lacor/cad-kernel');
    const cad = LACOR_CAD_PRESETS.find((p) => p.id === template.cadId);
    if (template.cadId && !cad) throw new Error(`Modelo ausente: ${template.cadId}`);
    if (cad) {
      project.cad.documents = [
        toCadDocument(clone(cad.visualDoc), {
          mode: 'visual',
          codeSource: cad.codeSource,
          paramOverrides: {},
        }),
      ];
      project.cad.activeDocumentId = cad.visualDoc.id;
    }
    const assembly = LACOR_ASSEMBLY_PRESETS.find((p) => p.id === template.assemblyId);
    if (template.assemblyId && !assembly) throw new Error(`Modelo ausente: ${template.assemblyId}`);
    if (assembly) project.assembly = assemblyDocToSection(clone(assembly));
  }

  if (template.lego) project.lego = template.lego();

  if (template.arenaScenario) {
    project.arena.config = {
      scenario: template.arenaScenario,
      controlMode: template.arenaControl ?? 'auto',
      ...template.arenaConfig,
    };
  }
  return project;
}
