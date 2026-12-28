import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { newQuickJSWASMModuleFromVariant } from 'quickjs-emscripten-core';
import { SUBJECTS } from '../apps/web/src/estudos/bank/subjects.js';
import { engine, type RunLang } from '../apps/web/src/estudos/code/engine.js';
import { OUTLINE } from '../apps/web/src/estudos/lessons/outline.js';
import { parseCourse, type Block } from '../apps/web/src/estudos/lessons/parse.js';
import { LESSONS_FOR_CERTIFICATE } from '../apps/web/src/estudos/awards.js';
import { topicsOf } from '../apps/web/src/estudos/bank/index.js';

const require = createRequire(new URL('../apps/web/package.json', import.meta.url));
const run = engine({
  python: async (print) => (await import(/* @vite-ignore */ `file://${require.resolve('@micropython/micropython-webassembly-pyscript/micropython.mjs')}`)).loadMicroPython({ url: require.resolve('@micropython/micropython-webassembly-pyscript/micropython.wasm'), stdout: print, linebuffer: true, heapsize: 16 * 1024 * 1024 }),
  javascript: async () => newQuickJSWASMModuleFromVariant(import('@jitl/quickjs-wasmfile-release-sync')),
  sql: async () => (await require('sql.js')({ wasmBinary: readFileSync(require.resolve('sql.js/dist/sql-wasm.wasm')) })).Database,
});
const vizIds = [...readFileSync(new URL('../apps/web/src/estudos/viz/index.tsx', import.meta.url), 'utf8').matchAll(/^ {2}([a-z]+): \['/gm)].map((m) => m[1]);
const folder = new URL('../apps/web/src/estudos/lessons/cursos/', import.meta.url);
const courses = readdirSync(folder).map((f) => ({ id: f.replace('.md', '') as (typeof SUBJECTS)[number]['id'], ...parseCourse(readFileSync(new URL(f, folder), 'utf8')) }));
const words = (blocks: Block[]) =>
  blocks.flatMap((b) => ('text' in b && b.kind !== 'code' ? [b.text] : b.kind === 'list' ? b.items : b.kind === 'think' ? [b.ask, b.answer] : b.kind === 'steps' ? b.frames.map((f) => f.note) : b.kind === 'table' ? b.rows.flat() : b.kind === 'order' ? b.lines : b.kind === 'match' ? b.pairs.flat() : b.kind === 'sort' ? b.groups.flat(2) : [])).join(' ').split(/\s+/).length;

describe('cursos', () => {
  it('o índice e as questões estão em dia com os textos', () => {
    execFileSync(process.execPath, ['scripts/aulas.mjs', '--check']);
  });
  it('toda matéria tem um curso completo, com referências e dica de mercado', () => {
    expect(courses.map((c) => c.id).sort()).toEqual(SUBJECTS.map((s) => s.id).sort());
    const titles = courses.flatMap((c) => c.lessons.map((l) => l.title));
    expect(new Set(titles).size).toBe(titles.length);
  });
  it.each(courses.map((c) => [c.id, c] as const))('%s: aulas longas, com algo para fazer', (id, c) => {
    expect(c.lessons.length).toBeGreaterThanOrEqual(LESSONS_FOR_CERTIFICATE);
    expect(c.lessons.map((l) => l.title)).toEqual(OUTLINE[id].map((l) => l.title));
    expect(c.market.length).toBeGreaterThan(80);
    expect(c.references.length).toBeGreaterThanOrEqual(3);
    for (const l of c.lessons) {
      expect.soft(words(l.blocks), l.title).toBeGreaterThan(330);
      expect(l.blocks.filter((b) => b.kind === 'title').length, l.title).toBeGreaterThanOrEqual(3);
      expect(l.blocks.some((b) => b.kind === 'think'), l.title).toBe(true);
      expect(l.blocks.some((b) => ['code', 'steps', 'viz', 'table', 'order', 'fill', 'match', 'sort'].includes(b.kind)), l.title).toBe(true);
      for (const b of l.blocks) {
        if (b.kind === 'steps') for (const f of b.frames) expect(f.note, `${l.title}: ${b.title}`).toBeTruthy();
        if (b.kind === 'order') expect(b.lines.every((x) => x.trim()) && new Set(b.lines).size, `${l.title}: ${b.title}`).toBeGreaterThanOrEqual(4);
        if (b.kind === 'fill') {
          const gaps = [...b.text.matchAll(/\{\{(.+?)\}\}/g)];
          expect(gaps.length, `${l.title}: ${b.title}`).toBeGreaterThanOrEqual(3);
          for (const [, g] of gaps) expect(g.split('|').every((x) => x.trim() === x && x), g).toBe(true);
        }
        if (b.kind === 'match') {
          expect(b.pairs.length, `${l.title}: ${b.title}`).toBeGreaterThanOrEqual(4);
          for (const side of [0, 1]) expect(new Set(b.pairs.map((p) => p[side] ?? '')).size, `${l.title}: ${b.title}`).toBe(b.pairs.length);
        }
        if (b.kind === 'sort') {
          expect(b.groups.length).toBeGreaterThanOrEqual(2);
          expect(b.groups.flatMap((g) => g[1]).length, `${l.title}: ${b.title}`).toBeGreaterThanOrEqual(6);
        }
        if (b.kind === 'table') for (const r of b.rows) expect(r.length, `${l.title}: ${r.join(' | ')}`).toBe(b.head.length);
      }
    }
    for (const l of OUTLINE[id]) for (const t of l.topics) expect(topicsOf(id), `${id}: ${t}`).toContain(t);
  });
  it('toda figura citada existe, e toda figura feita é usada', () => {
    const used = new Set(courses.flatMap((c) => c.lessons.flatMap((l) => l.blocks.flatMap((b) => (b.kind === 'viz' ? [b.id as string] : [])))));
    expect([...used].sort()).toEqual([...vizIds].sort());
  });
  it.each(courses.map((c) => [c.id, c] as const))('%s: todo código com botão de rodar funciona e mostra algo', async (id, c) => {
    const report: string[] = [];
    for (const [i, l] of c.lessons.entries())
      for (const b of l.blocks) {
        if (b.kind !== 'code' || !b.run) continue;
        const out = await run({ lang: b.lang as RunLang, code: b.text });
        const shown = [out.output, ...(out.tables ?? []).map((t) => [t.columns, ...t.rows].map((r) => r.join(' | ')).join('\n'))].join('\n').trim();
        expect(out.error, `${id}:${i + 1}\n${b.text}`).toBeUndefined();
        expect(shown, `${id}:${i + 1} ${l.title}`).not.toBe('');
        report.push(`## ${i + 1} ${l.title}\n${shown}`);
      }
    if (process.env.SAIDAS) writeFileSync(`${process.env.SAIDAS}/${id}.txt`, report.join('\n'));
  }, 20_000);
});
