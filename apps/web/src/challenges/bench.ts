import { createEmptyProjectV2, type CircuitPartInstance, type FirmwareLanguage, type LacorProjectV2, type ProjectStamp, type Wire } from '@lacor/schema';
import { CATALOG_BY_ID } from '@lacor/catalog';
import { makePinKey } from '@lacor/circuit-core';
import { pythonToArduino } from '@lacor/sim-kernel';
import { generateLacorCpp } from '../blocks/generateCpp.js';
import { useOf } from './parts.js';
import type { Challenge, Pick } from './types.js';

export const UNO = 'uno';
export const sensorId = (index: number) => `sensor_${index + 1}`;

/** Pino do Arduino em que a solução liga cada sensor: A0, A1… ou D2, D3… */
export const sensorPin = (picks: Pick[], index: number): string =>
  useOf(picks[index].part).kind === 'analog' ? `A${index}` : `D${index + 2}`;

export interface Link {
  /** Peça e pino, para a tabela de ligações. */
  part: string;
  pin: string;
  to: string;
  from: [partId: string, pinId: string];
  into: [partId: string, pinId: string];
  color: string;
  signal: boolean;
}

const RED = '#ef4444';
const BLACK = '#4b5563';
const SIGNALS = ['#38bdf8', '#facc15', '#a78bfa', '#4ade80', '#fb923c'];
const part = (instanceId: string, componentId: string, label: string, positionMm: [number, number], attrs = {}): CircuitPartInstance => ({
  instanceId,
  componentId,
  label,
  positionMm,
  rotationDeg: 0,
  attrs: { ...CATALOG_BY_ID[componentId].defaultAttrs, ...attrs },
});

/** Peças soltas na bancada e a lista de ligações que resolve o projeto. */
export function benchFor(challenge: Challenge, picks: Pick[]): { parts: CircuitPartInstance[]; links: Link[] } {
  const parts = [part(UNO, 'board.arduino.uno', 'Arduino Uno', [0, 0])];
  const links: Link[] = [];
  let color = 0;
  const connect = (instanceId: string, label: string, use: ReturnType<typeof useOf>, pin: string, signalFrom: [string, string] = [instanceId, use.signal]) => {
    const add = (pinId: string, to: string, tone: string, from: [string, string] = [instanceId, pinId]) =>
      links.push({ part: label, pin: pinId, to, from, into: [UNO, to === 'GND' ? 'GND_1' : to], color: tone, signal: tone !== RED && tone !== BLACK });
    if (use.power) add(use.power, '5V', RED);
    add(use.ground, 'GND', BLACK);
    add(use.signal, pin, SIGNALS[color++ % SIGNALS.length], signalFrom);
  };
  /** Distribui em fila, centrada no Arduino, sem encostar uma peça na outra. */
  const row = (items: Array<{ id: string; componentId: string; label: string; attrs?: object }>, z: number) => {
    const widths = items.map((i) => CATALOG_BY_ID[i.componentId].physical.dimensionsMm.width + 24);
    let x = -widths.reduce((a, b) => a + b, 0) / 2;
    items.forEach((item, i) => {
      parts.push(part(item.id, item.componentId, item.label, [Math.round(x + widths[i] / 2), z], item.attrs));
      x += widths[i];
    });
  };

  row(picks.map((p, i) => ({ id: sensorId(i), componentId: useOf(p.part).componentId, label: useOf(p.part).label })), -80);
  picks.forEach((p, i) => connect(sensorId(i), useOf(p.part).label, useOf(p.part), sensorPin(picks, i)));

  row(
    challenge.outputs.flatMap(({ part: key }) => {
      const use = useOf(key);
      const resistor = { id: `resistor_${key}`, componentId: 'passive.resistor.tht', label: `Resistor do ${use.label}`, attrs: { resistanceOhms: 220 } };
      return [...(use.signal === 'ANODE' ? [resistor] : []), { id: key, componentId: use.componentId, label: use.label, attrs: use.attrs }];
    }),
    85,
  );
  for (const { part: key } of challenge.outputs) {
    const use = useOf(key);
    if (use.signal === 'ANODE') {
      connect(key, use.label, use, use.pin!, [`resistor_${key}`, 'A']);
      const tone = links[links.length - 1].color;
      links[links.length - 1] = { ...links[links.length - 1], part: `Resistor do ${use.label}`, pin: 'A' };
      links.push({ part: `Resistor do ${use.label}`, pin: 'B', to: `${use.label}, perna comprida`, from: [`resistor_${key}`, 'B'], into: [key, 'ANODE'], color: tone, signal: true });
    } else connect(key, use.label, use, use.pin!);
  }
  return { parts, links };
}

export const toWires = (links: Link[]): Wire[] =>
  links.map(({ from, into, color }, i) => ({
    id: `fio_${i + 1}`,
    from: { partId: from[0], pinId: from[1] },
    to: { partId: into[0], pinId: into[1] },
    color,
  }));

/** A ligação já existe? Vale qualquer pino da placa que faça o mesmo papel, e fios que passam pela protoboard. */
export function isLinked(link: Link, parts: CircuitPartInstance[], pinToNetId: Record<string, string>): boolean {
  const net = pinToNetId[makePinKey(...link.from)];
  const board = parts.find((p) => p.componentId === 'board.arduino.uno');
  if (!net || !board) return false;
  const target = link.into[1];
  const same = (id: string) => (target.startsWith('GND') ? id.startsWith('GND') : link.signal ? id[0] === target[0] && /^\w\d+$/.test(id) : id === target);
  return CATALOG_BY_ID[board.componentId].pins.some(({ id }) => same(id) && pinToNetId[makePinKey(board.instanceId, id)] === net);
}

/** O que já vem escrito. No nível inicial, a leitura do sensor vem pronta para a pessoa ver os números. */
export function starterCode(challenge: Challenge, picks: Pick[], language: FirmwareLanguage): { code: string; blocks?: string; python?: string } {
  if (language === 'blocks') {
    const blocks = { blocks: { languageVersion: 0, blocks: [{ type: 'lacor_setup_loop', x: 18, y: 14 }] } };
    return { code: generateLacorCpp(null), blocks: JSON.stringify(blocks) };
  }
  const reads = challenge.level === 'inicial'
    ? picks.map((p, i) => {
        const pin = sensorPin(picks, i);
        return useOf(p.part).kind === 'analog' ? `analogRead(${pin})` : `digitalRead(${pin.slice(1)})`;
      })
    : [];
  if (language === 'python') {
    const python = [
      `# ${challenge.goal}`,
      '',
      'def setup():',
      '    # diga quais pinos são saída, como pinMode(8, OUTPUT)',
      '    pass',
      '',
      'def loop():',
      ...(reads.length ? [`    leitura = ${reads[0]}`, '    print(leitura)', '    # decida aqui o que fazer com a leitura', '    delay(100)'] : ['    # leia o sensor e decida o que fazer', '    delay(50)']),
      '',
    ].join('\n');
    const made = pythonToArduino(python);
    return { code: made.ok ? made.code : '', python };
  }
  return {
    code: [
      `// ${challenge.goal}`,
      '',
      'void setup() {',
      ...(reads.length ? ['  Serial.begin(9600);'] : []),
      '  // diga quais pinos são saída, como pinMode(8, OUTPUT);',
      '}',
      '',
      'void loop() {',
      ...(reads.length ? [`  int leitura = ${reads[0]};`, '  Serial.println(leitura);', '  // decida aqui o que fazer com a leitura', '  delay(100);'] : ['  // leia o sensor e decida o que fazer', '  delay(50);']),
      '}',
      '',
    ].join('\n'),
  };
}

/** O projeto que abre na bancada. No nível inicial a energia já vem ligada: falta o fio de sinal. */
export function buildChallengeProject(challenge: Challenge, picks: Pick[], language: FirmwareLanguage, stamp: ProjectStamp): LacorProjectV2 {
  const project = createEmptyProjectV2(stamp, { name: challenge.title, description: challenge.goal, category: 'other' });
  const { parts, links } = benchFor(challenge, picks);
  project.electronics.parts = parts;
  project.electronics.wires = challenge.level === 'inicial' ? toWires(links.filter((l) => !l.signal)) : [];
  project.electronics.firmwaresByMcuId[UNO] = { firmwareId: 'custom', language, ...starterCode(challenge, picks, language) };
  project.metadata.challenge = { id: challenge.id, picks };
  return project;
}
