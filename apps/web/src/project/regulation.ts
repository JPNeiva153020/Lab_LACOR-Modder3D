import type { AssemblyAnalysisReport } from '@lacor/cad-kernel';
import type { AssemblyPartNode } from '@lacor/schema';

/** Limites da prova. Vazio quer dizer que a prova não limita. */
export interface Limits {
  width: number | null;
  depth: number | null;
  height: number | null;
  mass: number | null;
}

export interface Check {
  label: string;
  measured: string;
  limit: string;
  ok: boolean;
}

export const limitsOf = ({ gauge }: Pick<AssemblyAnalysisReport, 'gauge'>): Limits => ({
  width: gauge.maxSizeMm?.[0] ?? null,
  height: gauge.maxSizeMm?.[1] ?? null,
  depth: gauge.maxSizeMm?.[2] ?? null,
  mass: gauge.maxMassGrams,
});

const show = (value: number, unit: string) => `${String(Number(value.toFixed(1))).replace('.', ',')} ${unit}`;

export function checkRobot(analysis: AssemblyAnalysisReport, limits: Limits, criticalIssues: number): Check[] {
  const [width, height, depth] = analysis.bboxSizeMm;
  const size = (label: string, value: number, limit: number | null, unit: string): Check => ({
    label,
    measured: show(value, unit),
    limit: limit === null ? 'sem limite' : `até ${show(limit, unit)}`,
    ok: limit === null || value <= limit,
  });
  return [
    size('Largura', width, limits.width, 'mm'),
    size('Comprimento', depth, limits.depth, 'mm'),
    size('Altura', height, limits.height, 'mm'),
    size('Peso', analysis.totalMassGrams, limits.mass, 'g'),
    {
      label: 'Peças que se atravessam',
      measured: String(analysis.collisions.length),
      limit: 'nenhuma',
      ok: analysis.collisions.length === 0,
    },
    { label: 'Erros elétricos críticos', measured: String(criticalIssues), limit: 'nenhum', ok: criticalIssues === 0 },
  ];
}

/** Lista de peças com repetidas somadas, da mais pesada para a mais leve. */
export function partList(parts: AssemblyPartNode[]): Array<{ name: string; count: number; grams: number }> {
  const rows = new Map<string, { name: string; count: number; grams: number }>();
  for (const part of parts) {
    const name = part.name.replace(/ \((Bancada)\)$/, '');
    const row = rows.get(name) ?? { name, count: 0, grams: 0 };
    rows.set(name, { name, count: row.count + 1, grams: row.grams + part.massGrams });
  }
  return [...rows.values()].sort((a, b) => b.grams - a.grams);
}

export const HAND_CHECKS = [
  'Limites conferidos no regulamento desta edição',
  'Robô pesado na balança, com a bateria',
  'Robô medido com régua ou gabarito, na posição de largada',
  'Bateria carregada e bem presa',
  'Rodas, parafusos e conectores firmes',
  'Chave de ligar ao alcance da mão',
];
