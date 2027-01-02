import { CATALOG_BY_ID, LEADED_PARTS, formatResistance, isCustomPart } from '@lacor/catalog';
import type { CircuitPartInstance } from '@lacor/schema';
import { MASTER_LIST, PRIORITIES, type MasterItem } from './masterList.js';

/** O que um projeto põe na mesa. */
export interface KitSource {
  parts: CircuitPartInstance[];
  /** Fios entre peças, que na mesa são jumpers. */
  wires: number;
}
export interface KitLine {
  id: string;
  name: string;
  /** Valores ou modelos pedidos, como "8 de 220 Ω". */
  detail: string;
  need: number;
  /** O que a equipe anotou que tem. */
  have: number;
  missing: number;
  /** Nome para procurar no inventário. */
  find: string;
}

interface Need {
  id: string;
  name: string;
  need: number;
  details: Map<string, number>;
  matches: (item: MasterItem) => boolean;
}

const COLORS: Record<string, string> = { red: 'vermelho', green: 'verde', blue: 'azul', yellow: 'amarelo', white: 'branco' };
const JUMPERS = new Set(['Jumper macho-macho', 'Jumper macho-fêmea', 'Jumper fêmea-fêmea']);

function needsOf({ parts, wires }: KitSource): Map<string, Need> {
  const needs = new Map<string, Need>();
  for (const { componentId, attrs } of parts) {
    const manifest = CATALOG_BY_ID[componentId];
    if (!manifest) continue;
    const color = componentId === 'indicator.led.5mm' ? String(attrs.color ?? 'red') : null;
    const id = color ? `${componentId}:${color}` : componentId;
    const known = needs.get(id) ?? {
      id,
      name: color ? `LED ${COLORS[color] ?? color}` : manifest.name,
      need: 0,
      details: new Map<string, number>(),
      matches: (item: MasterItem) => item.componentId === componentId && (!color || (item.attrs.color ?? 'white') === color),
    };
    known.need++;
    const detail = componentId === 'passive.resistor.tht' ? formatResistance(Number(attrs.resistanceOhms ?? 220)) : typeof attrs.model === 'string' ? attrs.model : '';
    if (detail) known.details.set(detail, (known.details.get(detail) ?? 0) + 1);
    needs.set(id, known);
  }
  // Na tela a perna do LED recebe o fio direto; na mesa ela precisa de uma protoboard
  if (parts.some((p) => LEADED_PARTS.has(p.componentId)) && !parts.some((p) => p.componentId.startsWith('base.breadboard'))) {
    const id = 'base.breadboard.400';
    needs.set(id, { id, name: CATALOG_BY_ID[id].name, need: 1, details: new Map(), matches: (item) => item.componentId === id });
  }
  if (wires > 0) needs.set('jumper', { id: 'jumper', name: 'Jumpers', need: wires, details: new Map(), matches: (item) => JUMPERS.has(item.name) });
  return needs;
}

/** Kit que atende qualquer um destes projetos, um por vez, para cada equipe. */
export function kitFor(sources: KitSource[], teams: number, stock: Record<string, number>): KitLine[] {
  const all = new Map<string, Need>();
  for (const source of sources) {
    for (const [id, need] of needsOf(source)) {
      const known = all.get(id);
      if (!known) all.set(id, need);
      else {
        known.need = Math.max(known.need, need.need);
        for (const [detail, n] of need.details) known.details.set(detail, Math.max(known.details.get(detail) ?? 0, n));
      }
    }
  }
  return [...all.values()]
    .map(({ id, name, need, details, matches }) => {
      const models = MASTER_LIST.filter(matches);
      // Quem contou nos dois lugares contou as mesmas peças
      const have = Math.max(stock[id] ?? 0, models.reduce((sum, item) => sum + (stock[item.key] ?? 0), 0));
      // Resistores de vários valores: um projeto usa poucos, mas a lista precisa de todos
      const values = [...details.values()].reduce((a, b) => a + b, 0);
      const total = Math.max(need, id === 'passive.resistor.tht' ? values : 0) * teams;
      const best = models.find((m) => !m.approx && PRIORITIES[m.priority] === PRIORITIES.a) ?? models[0];
      return { id, name, detail: [...details].map(([d, n]) => `${n * teams} de ${d}`).join(', '), need: total, have, missing: Math.max(0, total - have), find: isCustomPart(id) ? '' : (best?.name ?? '') };
    })
    .sort((a, b) => Number(b.missing > 0) - Number(a.missing > 0) || a.name.localeCompare(b.name, 'pt-BR'));
}

/** Planilha com o que falta, para levar à loja. */
export function shoppingCsv(title: string, teams: number, lines: KitLine[]): string {
  const cell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const rows = [
    [`Lista de compra: ${title}`, '', '', '', `${teams} ${teams === 1 ? 'equipe' : 'equipes'}`],
    ['Peça', 'Comprar', 'Precisa', 'Já tem', 'Valores e modelos'],
    ...lines.filter((l) => l.missing > 0).map((l) => [l.name, l.missing, l.need, l.have, l.detail]),
  ];
  return `\uFEFF${rows.map((r) => r.map(cell).join(';')).join('\r\n')}`;
}
