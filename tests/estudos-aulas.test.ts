import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { newQuickJSWASMModuleFromVariant } from 'quickjs-emscripten-core';
import { SUBJECTS } from '../apps/web/src/estudos/bank/subjects.js';
import { engine, type RunLang } from '../apps/web/src/estudos/code/engine.js';
import { LESSONS, parseLesson } from '../apps/web/src/estudos/lessons/index.js';

const require = createRequire(new URL('../apps/web/package.json', import.meta.url));
const run = engine({
  python: async (print) => (await import(/* @vite-ignore */ `file://${require.resolve('@micropython/micropython-webassembly-pyscript/micropython.mjs')}`)).loadMicroPython({ url: require.resolve('@micropython/micropython-webassembly-pyscript/micropython.wasm'), stdout: print, linebuffer: true, heapsize: 16 * 1024 * 1024 }),
  javascript: async () => newQuickJSWASMModuleFromVariant(import('@jitl/quickjs-wasmfile-release-sync')),
  sql: async () => (await require('sql.js')({ wasmBinary: readFileSync(require.resolve('sql.js/dist/sql-wasm.wasm')) })).Database,
});
const vizIds = [...readFileSync(new URL('../apps/web/src/estudos/viz/index.tsx', import.meta.url), 'utf8').matchAll(/^ {2}([a-z]+): \['/gm)].map((m) => m[1]);
const all = SUBJECTS.flatMap((s) => LESSONS[s.id].lessons.map(([title, body], i) => ({ id: `${s.id}:${i + 1}`, title, blocks: parseLesson(body) })));

describe('aulas', () => {
  it('três por matéria, com texto de verdade, algo para mexer em toda matéria e uma dica de mercado', () => {
    expect(all).toHaveLength(78);
    for (const s of SUBJECTS) {
      const mine = all.filter((l) => l.id.startsWith(`${s.id}:`));
      expect(mine.some((l) => l.blocks.some((b) => b.kind === 'viz')), `${s.id} sem figura`).toBe(true);
      expect(LESSONS[s.id].market.length, s.id).toBeGreaterThan(80);
    }
    for (const l of all) expect(l.blocks.map((b) => ('text' in b ? b.text : 'items' in b ? b.items.join(' ') : '')).join(' ').length, l.id).toBeGreaterThan(250);
    expect(new Set(all.map((l) => l.title)).size).toBe(78);
  });
  it('toda figura citada existe, e toda figura feita é usada', () => {
    const used = new Set(all.flatMap((l) => l.blocks.flatMap((b) => (b.kind === 'viz' ? [b.id as string] : []))));
    expect([...used].sort()).toEqual([...vizIds].sort());
  });
  it('todo código de aula com botão de rodar funciona e mostra algo', async () => {
    let n = 0;
    for (const l of all)
      for (const b of l.blocks) {
        if (b.kind !== 'code') continue;
        expect(['python', 'javascript', 'c', 'java', 'sql']).toContain(b.lang);
        if (!b.run) continue;
        n++;
        const out = await run({ lang: b.lang as RunLang, code: b.text });
        expect(out.error, `${l.id}\n${b.text}`).toBeUndefined();
        expect(out.output.trim(), l.id).not.toBe('');
      }
    expect(n).toBeGreaterThanOrEqual(40);
  });
});
