import { CATALOG_BY_ID } from '@lacor/catalog';
import { LEGO_DEVICES, LEGO_PORTS, LegoBuildSchema, LegoSectionSchema, type CircuitPartInstance, type LegoSection, type Wire } from '@lacor/schema';
import { MAX_SOURCE_CHARS, compileArduinoSubsetToAvr, parsePython } from '@lacor/sim-kernel';
import { z } from 'zod';
import { DEFAULT_CAMERA, HUBS, devicesFor } from '../lego/config.js';
import { findFreeSpot } from '../store/freeSpot.js';

/** Pedaço da resposta: texto corrido ou bloco de código. */
export type ReplyPart = { kind: 'text'; text: string } | { kind: 'code'; language: string; text: string };

/** Separa texto e blocos. Um bloco sem fim, de resposta cortada, vira texto: não pode ser usado. */
export function splitReply(reply: string): ReplyPart[] {
  const parts: ReplyPart[] = [];
  const fence = /^```([\w+-]*)[^\S\n]*\n([\s\S]*?)\n?^```[^\S\n]*$/gm;
  let from = 0;
  for (const match of reply.matchAll(fence)) {
    const before = reply.slice(from, match.index).trim();
    if (before) parts.push({ kind: 'text', text: before });
    parts.push({ kind: 'code', language: match[1].toLowerCase(), text: match[2] });
    from = match.index + match[0].length;
  }
  const rest = reply.slice(from).trim();
  if (rest) parts.push({ kind: 'text', text: rest });
  return parts;
}

export type Suggestion =
  | { kind: 'python'; code: string }
  | { kind: 'firmware'; code: string }
  | { kind: 'lego'; config: LegoSection }
  | { kind: 'circuit'; parts: CircuitPartInstance[]; wires: Wire[] };

export type Checked = { ok: true; suggestion: Suggestion } | { ok: false; reason: string };

const LegoPatchSchema = z.strictObject({
  lego: z.strictObject({
    ports: z.partialRecord(z.enum(LEGO_PORTS), z.enum(LEGO_DEVICES).nullable()).optional(),
    build: LegoBuildSchema.omit({ weighedGrams: true }).strict().optional(),
    camera: LegoSectionSchema.shape.camera.unwrap().unwrap().partial().strict().nullable().optional(),
  }),
});

const NAME = /^[\w-]{1,40}$/;
const CircuitPatchSchema = z.strictObject({
  circuit: z.strictObject({
    parts: z.array(z.strictObject({ id: z.string().regex(NAME), model: z.string().max(80) })).max(40).default([]),
    wires: z.array(z.string().max(120)).max(120).default([]),
  }),
});

const fail = (reason: string): Checked => ({ ok: false, reason });

interface Bench {
  parts: CircuitPartInstance[];
  wires: Wire[];
}

function checkLego(value: unknown, current: LegoSection): Checked {
  const parsed = LegoPatchSchema.safeParse(value);
  if (!parsed.success) return fail('A montagem sugerida tem algo que este robô não aceita.');
  const { ports = {}, build, camera } = parsed.data.lego;
  const next: LegoSection['ports'] = { ...current.ports };
  for (const port of Object.keys(ports) as Array<keyof typeof ports>) {
    const device = ports[port];
    if (device && (!HUBS[current.hub].ports.includes(port) || !devicesFor(current.hub, port).includes(device))) {
      return fail(`A peça ${device} não encaixa na porta ${port} do ${HUBS[current.hub].name}.`);
    }
    for (const other of Object.keys(next) as Array<keyof typeof next>) if (device && next[other] === device) delete next[other];
    if (device) next[port] = device;
    else delete next[port];
  }
  const merged = {
    ...current,
    ports: next,
    ...(build && { build: { ...current.build, ...build } }),
    ...(camera !== undefined && { camera: camera && { ...DEFAULT_CAMERA, ...current.camera, ...camera } }),
  };
  return { ok: true, suggestion: { kind: 'lego', config: merged } };
}

function checkCircuit(value: unknown, bench: Bench): Checked {
  const parsed = CircuitPatchSchema.safeParse(value);
  if (!parsed.success) return fail('As peças ou os fios vieram em um formato que o laboratório não entende.');
  const { parts, wires } = parsed.data.circuit;
  if (parts.length + wires.length === 0) return fail('A sugestão não traz nenhuma peça nem fio.');
  const known = new Map(bench.parts.map((p) => [p.instanceId, p]));
  const added: CircuitPartInstance[] = [];
  for (const { id, model } of parts) {
    const manifest = Object.hasOwn(CATALOG_BY_ID, model) ? CATALOG_BY_ID[model] : undefined;
    if (!manifest) return fail(`Não existe a peça ${model} no catálogo.`);
    if (known.has(id)) return fail(`Já existe uma peça chamada ${id}. Talvez esta sugestão já esteja na bancada.`);
    const all = [...bench.parts, ...added];
    const part: CircuitPartInstance = {
      instanceId: id,
      componentId: model,
      label: `${manifest.shortName} #${all.filter((p) => p.componentId === model).length + 1}`,
      positionMm: findFreeSpot(all, model, [0, 55]),
      rotationDeg: 0,
      attrs: { ...manifest.defaultAttrs },
    };
    added.push(part);
    known.set(id, part);
  }
  const pins = (text: string) => {
    const [partId, pinId] = text.trim().split(':');
    const part = known.get(partId);
    return part && CATALOG_BY_ID[part.componentId]?.pins.some((p) => p.id === pinId) ? { partId, pinId } : null;
  };
  const newWires: Wire[] = [];
  for (const [i, text] of wires.entries()) {
    const ends = text.split('>').map(pins);
    const [from, to] = ends;
    if (ends.length !== 2 || !from || !to) return fail(`O fio “${text}” usa uma peça ou um pino que não existe.`);
    if (from.partId === to.partId && from.pinId === to.pinId) return fail(`O fio “${text}” liga um pino nele mesmo.`);
    const names = [from.pinId, to.pinId].join(' ');
    const color = /GND|CATHODE|NEG/.test(names) ? '#1f2937' : /VCC|5V|3V3|VIN|V12/.test(names) ? '#ef4444' : ['#22c55e', '#eab308', '#38bdf8', '#a855f7'][i % 4];
    const taken = new Set([...bench.wires, ...newWires].map((w) => w.id));
    let n = i + 1;
    while (taken.has(`ia_${n}`)) n++;
    newWires.push({ id: `ia_${n}`, from, to, color });
  }
  return { ok: true, suggestion: { kind: 'circuit', parts: added, wires: newWires } };
}

/**
 * Confere um bloco antes de oferecer o botão Usar. Só devolve algo que o laboratório
 * já aceitaria se a pessoa tivesse feito à mão; null quando o bloco é só um exemplo.
 */
export function checkBlock({ language, text }: { language: string; text: string }, lego: LegoSection, bench: Bench): Checked | null {
  if (language === 'python' || language === 'py') {
    if (text.length > MAX_SOURCE_CHARS) return fail('O programa é grande demais para o editor.');
    try {
      parsePython(text);
    } catch (e) {
      return fail(`O programa sugerido não roda aqui: ${e instanceof Error ? e.message : 'erro ao ler'}`);
    }
    return { ok: true, suggestion: { kind: 'python', code: text } };
  }
  if (['cpp', 'c++', 'arduino', 'ino', 'c'].includes(language)) {
    const result = compileArduinoSubsetToAvr(text);
    if (!result.ok) return fail(`O código sugerido não compila aqui: ${result.error}`);
    return { ok: true, suggestion: { kind: 'firmware', code: text } };
  }
  if (language !== 'json') return null;
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return fail('O bloco JSON está incompleto.');
  }
  if (!value || typeof value !== 'object') return null;
  if ('lego' in value) return checkLego(value, lego);
  if ('circuit' in value) return checkCircuit(value, bench);
  return null;
}
