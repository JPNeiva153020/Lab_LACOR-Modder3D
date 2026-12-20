import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DIR = path.join(ROOT, 'docs', 'masterplan');
const OUT_FILE = path.join(DIR, 'MASTERPLAN-PRODUTO-FINAL-COMPLETO.md');
const MIN_WORDS = 11000; // Ensures deep, non-trivial multi-chapter specification; A4 density accounts for tables & Mermaid diagrams

function readChapterFiles() {
  return fs
    .readdirSync(DIR)
    .filter((f) => /^\d{2}-.*\.md$/i.test(f))
    .sort((a, b) => a.localeCompare(b));
}

function extractTitle(content, fallback) {
  const m = content.match(/^#\s+(.+)$/m);
  return m ? m[1].trim() : fallback;
}

const files = readChapterFiles();
if (files.length === 0) {
  console.error('[build-masterplan] FAIL: No chapter files found in docs/masterplan/.');
  process.exit(1);
}

const chapters = files.map((file) => {
  const content = fs.readFileSync(path.join(DIR, file), 'utf8').trim();
  const title = extractTitle(content, file);
  const words = content.split(/\s+/).filter(Boolean).length;
  const lines = content.split(/\r?\n/).length;
  const mermaidBlocks = (content.match(/```mermaid/g) ?? []).length;
  const tableRows = (content.match(/^\|/gm) ?? []).length;
  return { file, title, content, words, lines, mermaidBlocks, tableRows };
});

const totalWords = chapters.reduce((acc, c) => acc + c.words, 0);
const totalLines = chapters.reduce((acc, c) => acc + c.lines, 0);
const totalMermaid = chapters.reduce((acc, c) => acc + c.mermaidBlocks, 0);
const totalTableRows = chapters.reduce((acc, c) => acc + c.tableRows, 0);

// Practical A4 formatted technical document estimate (prose + Markdown tables + rendered Mermaid diagrams + headers):
// ~300 words per page of dense text, + ~1 page per 20 table rows, + ~0.55 page per rendered diagram, + 2 cover/TOC pages.
const estPages = Math.round(
  2 +
    totalWords / 360 +
    totalTableRows / 24 +
    totalMermaid * 0.6 +
    chapters.length * 0.35,
);

const tocLines = chapters.map((c, idx) => `${idx + 1}. **${c.title}** — \`${c.file}\` *(${c.words.toLocaleString('en-US')} palavras, ${c.lines} linhas)*`);

const header = `# Lab LACOR Modder3D — Masterplan Completo do Protótipo ao Produto Final (Edição Consolidada)

> **Documento consolidado automaticamente** por \`scripts/build-masterplan.mjs\` a partir dos ${chapters.length} capítulos modulares em \`docs/masterplan/\`.  
> **Baseline verificada:** \`main\` @ \`697b885\` · **Política:** Proprietário (*All Rights Reserved*), Zero GPL/LGPL/AGPL no cliente · **Assinaturas:** arquitetura sem valores/preços definidos.  
> **Métricas reais desta edição:** **${totalWords.toLocaleString('en-US')} palavras** · **${totalLines.toLocaleString('en-US')} linhas** · **${totalTableRows} linhas de tabela** · **${totalMermaid} diagramas Mermaid** · **~${estPages} páginas A4 estimadas** (com tabelas e diagramas renderizados).

## Sumário Consolidado

${tocLines.join('\n')}

---
`;

const body = chapters.map((c) => c.content).join('\n\n---\n\n');
const fullDoc = `${header}\n${body}\n`;

fs.writeFileSync(OUT_FILE, fullDoc, 'utf8');
const bytes = Buffer.byteLength(fullDoc, 'utf8');

console.log(`[build-masterplan] Consolidated ${chapters.length} chapters -> docs/masterplan/MASTERPLAN-PRODUTO-FINAL-COMPLETO.md`);
console.log(`  - Words: ${totalWords}`);
console.log(`  - Lines: ${totalLines}`);
console.log(`  - Table rows: ${totalTableRows}`);
console.log(`  - Mermaid diagrams: ${totalMermaid}`);
console.log(`  - Size: ${(bytes / 1024).toFixed(1)} KB`);
console.log(`  - Estimated formatted A4 pages: ~${estPages}`);

for (const c of chapters) {
  console.log(`    * ${c.file}: ${c.words} words, ${c.lines} lines, ${c.mermaidBlocks} diagrams`);
}

if (totalWords < MIN_WORDS) {
  console.error(`[build-masterplan] FAIL: Consolidated word count (${totalWords}) is below minimum threshold (${MIN_WORDS}).`);
  process.exit(1);
}
console.log('[build-masterplan] PASS.');
