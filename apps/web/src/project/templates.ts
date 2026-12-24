import {
  assemblyDocToSection,
  createEmptyProjectV2,
  type LacorProjectV2,
  type ProjectCategory,
  type ProjectStamp,
} from '@lacor/schema';
import { LACOR_PRESETS } from '@lacor/catalog';
import { FIRMWARE_PRESETS } from '@lacor/sim-kernel';
import { toCadDocument } from './cadSection.js';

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
  arenaConfig?: Record<string, string | number>;
  missionId?: string;
}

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
    arenaConfig: { motorId: 'n20_200rpm', extraPayloadGrams: 300 },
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
  const uno = project.electronics.parts.find((p) => p.componentId === 'board.arduino.uno');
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

  if (template.arenaScenario) {
    project.arena.config = {
      scenario: template.arenaScenario,
      controlMode: template.arenaControl ?? 'auto',
      ...template.arenaConfig,
    };
  }
  return project;
}
