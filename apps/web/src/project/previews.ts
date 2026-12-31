import { CATALOG_BY_ID, LACOR_PRESETS } from '@lacor/catalog';
import type { CircuitPartInstance, LegoSection, Wire } from '@lacor/schema';
import { DEFAULT_CAMERA, defaultLego } from '../lego/config.js';
import type { ThumbCircuit, ThumbSource } from '../scene/thumbnails.js';
import type { ProjectTemplate } from './templates.js';

type Spot = [id: string, componentId: string, x: number, y: number, attrs?: Record<string, string | number | boolean>];
type Link = [from: string, to: string, color: string, ...waypoints: Array<[number, number]>];

const pin = (text: string) => {
  const [partId, pinId] = text.split(':');
  return { partId, pinId };
};
function circuit(spots: Spot[], links: Link[]): ThumbCircuit {
  return {
    parts: spots.map(([instanceId, componentId, x, y, attrs]): CircuitPartInstance => ({
      instanceId,
      componentId,
      label: '',
      positionMm: [x, y],
      rotationDeg: 0,
      attrs: { ...CATALOG_BY_ID[componentId].defaultAttrs, ...attrs },
    })),
    wires: links.map(([from, to, color, ...waypoints], i): Wire => ({ id: `w${i}`, from: pin(from), to: pin(to), color, waypoints })),
  };
}
const [RED, BLACK, ORANGE, GREEN, BLUE] = ['#ef4444', '#1f2937', '#f97316', '#22c55e', '#3b82f6'];

/** Missões que começam com a bancada vazia: a prévia mostra o que a pessoa vai montar. Conferido em tests/previas.test.ts. */
export const MISSION_GOALS: Record<string, () => ThumbCircuit> = {
  'first-led': () =>
    circuit(
      [
        ['u', 'board.arduino.uno', -30, 0, { powered: true }],
        ['r', 'passive.resistor.tht', 26, -14],
        ['l', 'indicator.led.5mm', 46, 12, { color: 'red' }],
      ],
      [
        ['u:D13', 'r:A', ORANGE],
        ['r:B', 'l:ANODE', RED],
        ['l:CATHODE', 'u:GND_1', BLACK],
      ],
    ),
  sonar: () =>
    circuit(
      [
        ['u', 'board.arduino.uno', -30, 0, { powered: true }],
        ['s', 'sensor.hcsr04', 42, 6],
      ],
      [
        ['u:5V', 's:VCC', RED],
        ['u:GND_1', 's:GND', BLACK],
        ['u:D2', 's:TRIG', ORANGE],
        ['u:D3', 's:ECHO', BLUE],
      ],
    ),
  motor: () =>
    circuit(
      [
        ['u', 'board.arduino.uno', -48, 26, { powered: true }],
        ['h', 'driver.l298n', 24, 14],
        ['m', 'actuator.motor.tt', 88, 14],
        ['b', 'power.battery.4xaa', -40, -44],
      ],
      [
        ['h:OUT1', 'm:M_POS', RED],
        ['h:OUT2', 'm:M_NEG', BLACK],
        ['b:VCC_6V', 'h:V12', RED],
        ['b:GND', 'h:GND', BLACK],
        ['u:GND_1', 'h:GND', BLACK],
        ['u:D5', 'h:IN1', GREEN],
        ['u:D6', 'h:IN2', BLUE],
      ],
    ),
};

const spike = (ports: LegoSection['ports'], camera?: true): (() => LegoSection) => () => ({ ...defaultLego('spike'), ports, ...(camera && { camera: { ...DEFAULT_CAMERA } }) });
const WHEELS = { A: 'motor_left', B: 'motor_right' } as const;
/** O robô LEGO como fica no fim de cada missão. */
export const MISSION_ROBOTS: Record<string, () => LegoSection> = {
  'lego-moves': spike(WHEELS),
  'lego-line': spike({ ...WHEELS, C: 'color_center' }),
  'lego-vision': spike(WHEELS, true),
  'lego-rescue': spike({ ...WHEELS, C: 'color_center', E: 'motor_tool', F: 'motor_claw' }, true),
};

/** O que mostrar no cartão de um modelo ou missão. Só o projeto em branco fica sem nada. */
export function templatePreview(template: ProjectTemplate): ThumbSource | null {
  if (template.lego) return { lego: (MISSION_ROBOTS[template.missionId ?? ''] ?? template.lego)() };
  return LACOR_PRESETS.find((p) => p.id === template.circuitId)?.circuit ?? MISSION_GOALS[template.missionId ?? '']?.() ?? null;
}

/** O que mostrar de um projeto salvo: o circuito ou, sem peças nele, o robô EV3 ou SPIKE. */
export const projectPreview = (project: { electronics: ThumbCircuit; lego?: LegoSection | null } | null | undefined): ThumbSource | null =>
  !project ? null : project.electronics.parts.length === 0 && project.lego ? { lego: project.lego } : project.electronics;
