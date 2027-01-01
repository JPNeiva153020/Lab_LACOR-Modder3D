import { CATALOG_BY_ID } from '@lacor/catalog';
import { PART_GUIDE } from '../learn/partGuide.js';
import { NOT_SIMULATED } from '../sim/simulated.js';
import source from './masterList.txt?raw';

/**
 * Inventário mestre: modelos comerciais, cada um ligado à peça da bancada que tem os mesmos fios.
 * No texto, `@família 2b` vale para as linhas seguintes: dificuldade 1 a 3 e prioridade a, b ou c.
 * `~` avisa que a pinagem pode mudar, `-` é ficha de consulta e `!` é tensão de tomada.
 */
export type Works = 'sim' | 'wiring' | 'assembly' | 'sheet';
export type Priority = 'a' | 'b' | 'c';
export interface MasterItem {
  /** Chave da quantidade no armário. */
  key: string;
  name: string;
  /** Aplicação real deste modelo. */
  note: string;
  section: number;
  componentId: string | null;
  approx: boolean;
  level: 1 | 2 | 3;
  priority: Priority;
  mains: boolean;
  works: Works;
  attrs: Record<string, string>;
  /** Texto sem acento, para a busca. */
  hay: string;
}

export const WORKS: Record<Works, { label: string; help: string }> = {
  sim: { label: 'Simula', help: 'Entra na bancada e funciona junto com o circuito ou o código.' },
  wiring: { label: 'Confere ligação', help: 'Entra na bancada com os pinos e a tensão conferidos. A simulação não imita o funcionamento dela.' },
  assembly: { label: 'Montagem 3D', help: 'Peça mecânica: entra na Montagem com medida e peso.' },
  sheet: { label: 'Ficha', help: 'Só consulta: para que serve, dificuldade e quantidade. Não entra na bancada.' },
};
export const LEVELS = { 1: 'Fácil', 2: 'Médio', 3: 'Avançado' } as const;
export const PRIORITIES: Record<Priority, string> = { a: 'Comprar primeiro', b: 'Quando o projeto pedir', c: 'Só em projeto específico' };

/** Sem acentos e sem diferença entre "x" e "×", para "rele" achar "Relé". */
export const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').replace(/×/g, 'x').replace(/’/g, "'").toLowerCase();

const worksAs = (id: string | null): Works => (!id ? 'sheet' : id.startsWith('mech.') ? 'assembly' : NOT_SIMULATED.has(id) ? 'wiring' : 'sim');

export const SECTIONS: string[] = [];
export const MASTER_LIST: MasterItem[] = [];

let family = { componentId: null as string | null, approx: false, level: 1 as 1 | 2 | 3, priority: 'b' as Priority, mains: false, attrs: {} as Record<string, string> };
const taken = new Set<string>();
for (const line of source.split(/\r?\n/)) {
  if (line.startsWith('# ')) SECTIONS.push(line.slice(2));
  else if (line.startsWith('@')) {
    const [, tilde, id, level, priority, mains, attrs] = /^@(~?)(\S+) ([123])([abc])( !)?(?: (\{.*\}))?$/.exec(line)!;
    family = { componentId: id === '-' ? null : id, approx: tilde === '~', level: Number(level) as 1 | 2 | 3, priority: priority as Priority, mains: Boolean(mains), attrs: attrs ? (JSON.parse(attrs) as Record<string, string>) : {} };
  } else if (line) {
    const [name, note] = line.split(' = ');
    const section = SECTIONS.length - 1;
    const slug = plain(name).replace(/\+/g, ' plus').replace(/[^a-z0-9Ω]+/g, '-').replace(/^-|-$/g, '');
    const key = taken.has(slug) ? `${slug}-${section + 1}` : slug;
    taken.add(key);
    const part = family.componentId ? CATALOG_BY_ID[family.componentId] : undefined;
    MASTER_LIST.push({ ...family, key: `m:${key}`, name, note, section, works: worksAs(family.componentId), hay: plain(`${name} ${note} ${SECTIONS[section]} ${part?.name ?? ''}`) });
  }
}

export function searchModels(query: string, list = MASTER_LIST): MasterItem[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  if (!words.length) return list;
  /** Primeiro o nome igual, depois o que começa com a busca, o que a contém e, por fim, o uso. */
  const whole = words.join(' ');
  const named = ({ name }: MasterItem) => {
    const n = plain(name);
    return n === whole ? 0 : n.startsWith(whole) ? 1 : words.every((w) => n.includes(w)) ? 2 : 3;
  };
  return list.filter((item) => words.every((w) => item.hay.includes(w))).sort((a, b) => named(a) - named(b));
}

const volts = (v: number) => `${String(v).replace('.', ',')} V`;

/** Com que placas e tensões a peça combina, tirado dos pinos que a bancada confere. */
export function compatibility({ componentId, works, mains }: MasterItem): string {
  const danger = mains ? ' Trabalha com a tensão da tomada: só com um profissional ao lado.' : '';
  const part = componentId ? CATALOG_BY_ID[componentId] : undefined;
  if (!part) return `Não liga em pino de placa.${danger}`.replace('Não liga em pino de placa. Trabalha', 'Trabalha');
  if (works === 'assembly') {
    const { width, depth, height } = part.physical.dimensionsMm;
    return `Na Montagem 3D: ${[width, depth, height].map((n) => Math.round(n)).join(' × ')} mm, ${String(part.physical.massGrams).replace('.', ',')} g.`;
  }
  const { vccMinV: min, vccMaxV: max, logicLevelV: logic } = part.electrical;
  const range = min && max ? `Alimentação de ${min === max ? volts(min) : `${volts(min)} a ${volts(max)}`}. ` : '';
  const bus = part.pins.some((p) => p.type === 'i2c_sda') && part.category !== 'mcu' ? 'Usa os dois fios do I2C. ' : '';
  let fits = '';
  if (part.category === 'mcu') fits = logic === 3.3 ? 'Os pinos aceitam até 3,3 V: peça de 5 V pede conversor de nível.' : 'Os pinos trabalham com 5 V: peça de 3,3 V pede conversor de nível.';
  else if (part.id.startsWith('actuator.servo') || part.id === 'actuator.gripper') fits = 'O sinal serve em qualquer placa. Com mais de um servo, use fonte à parte e GND em comum.';
  else if (part.id.startsWith('driver.')) fits = 'Fica entre a placa e o motor, com o GND em comum.';
  else if (part.pins.some((p) => p.id === 'M_POS')) fits = 'Precisa de driver, relé ou transistor: nunca direto no pino da placa.';
  else if (min && max) {
    if (min <= 3.3 && max >= 5) fits = 'Combina com Arduino de 5 V e com ESP32 e Pico.';
    else if (max < 4.5) fits = 'Combina com ESP32 e Pico. No Uno, só com alimentação de 3,3 V e conversor de nível.';
    else if (min <= 5) fits = logic === 3.3 ? 'Alimente com 5 V; o sinal de 3,3 V serve em qualquer placa.' : 'Combina com Uno, Nano e Mega. No ESP32 e no Pico, só com conversor de nível.';
    else fits = 'Pede fonte própria, com o GND ligado ao da placa.';
  } else if (!part.id.startsWith('power.')) fits = 'Serve em circuito de qualquer placa.';
  else fits = 'Confira a tensão de saída antes de ligar a placa.';
  return `${range}${bus}${fits}${danger}`;
}

/** Como funciona, tirado da área de aprender. */
export const howItWorks = (item: MasterItem): string | undefined => (item.componentId ? PART_GUIDE[item.componentId]?.[1] : undefined);

/** Planilha para compra e contagem, aberta direto no Excel em português. */
export function inventoryCsv(list: MasterItem[], stock: Record<string, number>): string {
  const cell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const head = ['Categoria', 'Componente', 'Aplicação', 'Compatibilidade', 'Dificuldade', 'Prioridade', 'No Lab LACOR', 'Peça usada na bancada', 'Quantidade'];
  const rows = list.map((i) => [SECTIONS[i.section], i.name, i.note, compatibility(i), LEVELS[i.level], PRIORITIES[i.priority], WORKS[i.works].label, i.componentId ? CATALOG_BY_ID[i.componentId].name : '', stock[i.key] ?? '']);
  return `\uFEFF${[head, ...rows].map((r) => r.map(cell).join(';')).join('\r\n')}`;
}
