import { CUSTOM_PART_PREFIX } from '@lacor/catalog';
import type { CustomPart, PinSpec } from '@lacor/schema';

export type PinRole = 'power' | 'ground' | 'signal' | 'analog' | 'sda' | 'scl';

export const PIN_ROLES: Record<PinRole, { label: string; type: PinSpec['type'] }> = {
  power: { label: 'Alimentação (+)', type: 'power' },
  ground: { label: 'GND (−)', type: 'ground' },
  signal: { label: 'Sinal digital', type: 'digital' },
  analog: { label: 'Sinal analógico', type: 'analog' },
  sda: { label: 'I²C SDA', type: 'i2c_sda' },
  scl: { label: 'I²C SCL', type: 'i2c_scl' },
};

export const PART_CATEGORIES = {
  sensor: 'Sensor',
  actuator: 'Atuador',
  indicator: 'Sinalização',
  passive: 'Passivo',
  base: 'Base e suporte',
} as const;
export type PartCategory = keyof typeof PART_CATEGORIES;

/** O que a pessoa digita. Números ficam em texto, para aceitar vírgula. */
export interface PartForm {
  name: string;
  shortName: string;
  description: string;
  category: PartCategory;
  width: string;
  depth: string;
  height: string;
  mass: string;
  minV: string;
  maxV: string;
  pins: Array<{ name: string; role: PinRole }>;
}

export const EMPTY_FORM: PartForm = {
  name: '',
  shortName: '',
  description: '',
  category: 'sensor',
  width: '30',
  depth: '20',
  height: '10',
  mass: '5',
  minV: '',
  maxV: '5',
  pins: [
    { name: 'VCC', role: 'power' },
    { name: 'GND', role: 'ground' },
    { name: 'OUT', role: 'signal' },
  ],
};

export const MAX_PINS = 40;
const PITCH_MM = 2.54;

export type FormErrors = Partial<Record<keyof PartForm, string>>;
export type FormResult = { ok: true; part: CustomPart } | { ok: false; errors: FormErrors };

const numberOf = (text: string) => (text.trim() ? Number(text.trim().replace(',', '.')) : NaN);

/** Pinos em uma fileira na borda da frente; em duas quando não cabem. */
export function layoutPins(count: number, width: number, depth: number, height: number): PinSpec['posMm'][] {
  const perRow = Math.max(1, Math.min(count, Math.floor((width - 1) / PITCH_MM) + 1));
  const rows = Math.ceil(count / perRow);
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / perRow);
    const inRow = Math.min(perRow, count - row * perRow);
    const x = ((i % perRow) - (inRow - 1) / 2) * PITCH_MM;
    const z = depth / 2 - Math.min(1.5, depth / 4) - row * PITCH_MM;
    return [Number(x.toFixed(2)), Number((height + 0.8).toFixed(2)), Number(z.toFixed(2))];
  }).map((p) => (rows * PITCH_MM > depth ? [p[0], p[1], Math.max(p[2], -depth / 2)] : p)) as PinSpec['posMm'][];
}

/** Confere o formulário e monta a peça. Ao editar, id e versão vêm da peça antiga. */
export function buildPart(form: PartForm, id: string, previous?: CustomPart): FormResult {
  const errors: FormErrors = {};
  const name = form.name.trim();
  if (!name) errors.name = 'Dê um nome à peça.';
  else if (name.length > 80) errors.name = 'Use até 80 letras.';

  const inRange = (key: 'width' | 'depth' | 'height' | 'mass', min: number, max: number, unit: string) => {
    const value = numberOf(form[key]);
    if (!(value >= min && value <= max)) errors[key] = `Use de ${String(min).replace('.', ',')} a ${max} ${unit}.`;
    return value;
  };
  const width = inRange('width', 2, 400, 'mm');
  const depth = inRange('depth', 2, 400, 'mm');
  const height = inRange('height', 0.5, 300, 'mm');
  const massGrams = inRange('mass', 0, 5000, 'g');

  const hasPower = form.pins.some((p) => p.role === 'power');
  const minV = numberOf(form.minV);
  const maxV = numberOf(form.maxV);
  if (hasPower) {
    if (!(maxV > 0 && maxV <= 60)) errors.maxV = 'Diga a tensão máxima, até 60 V. Ela evita queimar a peça.';
    else if (form.minV.trim() && !(minV >= 0 && minV <= maxV)) errors.minV = 'Deve ser menor que a máxima.';
  }

  const pinNames = form.pins.map((p) => p.name.trim());
  const twoRows = width > 0 && depth > 0 ? Math.floor((width - 1) / PITCH_MM + 1) * Math.floor(depth / PITCH_MM + 1) : MAX_PINS;
  if (form.pins.length === 0) errors.pins = 'Coloque pelo menos um pino.';
  else if (form.pins.length > MAX_PINS) errors.pins = `Use até ${MAX_PINS} pinos.`;
  else if (pinNames.some((n) => !n)) errors.pins = 'Todo pino precisa de um nome.';
  else if (pinNames.some((n) => n.length > 16)) errors.pins = 'Use até 16 letras no nome do pino.';
  else if (new Set(pinNames.map((n) => n.toUpperCase())).size < pinNames.length) errors.pins = 'Há pinos com o mesmo nome.';
  else if (form.pins.length > twoRows) errors.pins = 'Os pinos não cabem neste tamanho. Aumente a peça.';

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const positions = layoutPins(form.pins.length, width, depth, height);
  return {
    ok: true,
    part: {
      id,
      version: String(Number(previous?.version ?? 0) + 1),
      name,
      shortName: (form.shortName.trim() || name).slice(0, 18),
      description: form.description.trim().slice(0, 300) || 'Peça cadastrada pela equipe.',
      category: form.category,
      tier: 'free',
      physical: {
        dimensionsMm: { width, depth, height },
        massGrams,
        centerOfMassMm: [0, height / 2, 0],
        mountHoles: [],
        cadCutoutProfile: { type: 'rect', widthMm: width + 0.6, depthMm: depth + 0.6, toleranceMm: 0.3 },
      },
      electrical: hasPower ? { ...(form.minV.trim() && { vccMinV: minV }), vccMaxV: maxV } : {},
      pins: form.pins.map(({ role }, i) => ({
        id: pinNames[i],
        name: pinNames[i],
        type: PIN_ROLES[role].type,
        posMm: positions[i],
      })),
      defaultAttrs: {},
    },
  };
}

export function formOf(part: CustomPart): PartForm {
  const text = (value: number | undefined) => (value === undefined ? '' : String(value).replace('.', ','));
  const { dimensionsMm, massGrams } = part.physical;
  const roles = Object.entries(PIN_ROLES) as Array<[PinRole, { type: string }]>;
  return {
    name: part.name,
    shortName: part.shortName,
    description: part.description,
    category: part.category in PART_CATEGORIES ? (part.category as PartCategory) : 'sensor',
    width: text(dimensionsMm.width),
    depth: text(dimensionsMm.depth),
    height: text(dimensionsMm.height),
    mass: text(massGrams),
    minV: text(part.electrical.vccMinV),
    maxV: text(part.electrical.vccMaxV),
    pins: part.pins.map((p) => ({ name: p.id, role: roles.find(([, r]) => r.type === p.type)?.[0] ?? 'signal' })),
  };
}

export const newPartId = (): string => `${CUSTOM_PART_PREFIX}${crypto.randomUUID().slice(0, 8)}`;
