import type { CircuitPartInstance, ComponentManifest } from '@lacor/schema';
import { CATALOG_BY_ID } from '@lacor/catalog';
import type { CadEvalResult } from './types.js';

export interface FabricationBomOptions {
  cadDocName: string;
  materialName: string;
  wallMm: number;
  infillPct: number;
  cadResult: CadEvalResult;
  electronicsParts: CircuitPartInstance[];
  catalog?: Record<string, ComponentManifest>;
}

/**
 * Generates a complete Engineering Bill of Materials (BOM) in Markdown
 * combining mechanical CAD fabrication metrics + grouped electronic components.
 */
export function generateFabricationBomMarkdown(opts: FabricationBomOptions): string {
  const catalog = opts.catalog ?? CATALOG_BY_ID;
  const dfm = opts.cadResult.dfm;
  const [bx, by, bz] = opts.cadResult.bboxSizeMm;

  const lines: string[] = [
    `# Lista de Materiais & Fabricação (BOM) — ${opts.cadDocName}`,
    ``,
    `## 1. Estrutura Mecânica (CAD 3D · Manifold-3D)`,
    `- **Material:** ${opts.materialName}`,
    `- **Dimensões (L × A × P):** ${bx.toFixed(1)} × ${by.toFixed(1)} × ${bz.toFixed(1)} mm`,
    `- **Volume:** ${(opts.cadResult.totalVolumeMm3 / 1000).toFixed(2)} cm³ · **Área Superficial:** ${(opts.cadResult.totalSurfaceAreaMm2 / 100).toFixed(1)} cm²`,
    `- **Massa da Peça CAD:** ${opts.cadResult.cadMassGrams.toFixed(2)} g (Parede ${opts.wallMm.toFixed(1)} mm · Infill ${opts.infillPct}%)`,
    `- **Centro de Massa (CoM):** X ${opts.cadResult.centerOfMassMm[0].toFixed(1)} mm · Y ${opts.cadResult.centerOfMassMm[1].toFixed(1)} mm · Z ${opts.cadResult.centerOfMassMm[2].toFixed(1)} mm`,
    `- **Integridade da Malha:** ${opts.cadResult.watertight ? 'Watertight OK (Pronta para fatiador/laser)' : 'Verificar malha'}`,
  ];

  if (dfm) {
    lines.push(
      `- **DFM Impressão 3D:** ${dfm.needsSupports ? `Requer Suporte (Overhang ${dfm.overhangPct}% / ${(dfm.overhangAreaMm2 / 100).toFixed(1)} cm²)` : 'Sem suporte necessário (Overhang OK)'}`,
      `- **Estimativa de Material:** ${dfm.printable ? `${dfm.filamentMeters.toFixed(2)} m de filamento Ø1,75 mm · ~${dfm.estimatedPrintMinutes} min` : 'Corte Laser / Usinagem'} · Custo est. R$ ${dfm.estimatedCostBrl.toFixed(2)}`,
    );
  }

  lines.push(``, `## 2. Eletrônica Acoplada (Bancada LACOR)`);

  if (opts.electronicsParts.length === 0) {
    lines.push(`- Nenhum componente eletrônico na bancada.`);
  } else {
    const grouped = new Map<
      string,
      { qty: number; manifest: ComponentManifest; name: string }
    >();
    for (const part of opts.electronicsParts) {
      const m = catalog[part.componentId];
      if (!m) continue;
      const name = String(part.attrs.model ?? m.name);
      const key = `${m.id} ${name}`;
      const existing = grouped.get(key);
      if (existing) existing.qty += 1;
      else grouped.set(key, { qty: 1, manifest: m, name });
    }

    lines.push(
      `| Qtd | Componente | Dimensões (mm) | Massa Unit. | Massa Total |`,
      `| :---: | :--- | :---: | :---: | :---: |`,
    );

    let totalElecMass = 0;
    for (const { qty, manifest, name } of grouped.values()) {
      const subMass = qty * manifest.physical.massGrams;
      totalElecMass += subMass;
      const d = manifest.physical.dimensionsMm;
      lines.push(
        `| ${qty}× | ${name} | ${d.width}×${d.depth}×${d.height} | ${manifest.physical.massGrams.toFixed(1)} g | ${subMass.toFixed(1)} g |`,
      );
    }

    const grandTotal = opts.cadResult.cadMassGrams + totalElecMass;
    lines.push(
      ``,
      `- **Massa Total Eletrônica:** ${totalElecMass.toFixed(1)} g`,
      `- **Massa Total Estimada (CAD + Eletrônica):** **${grandTotal.toFixed(1)} g**`,
    );
  }

  return `${lines.join('\n')}\n`;
}
