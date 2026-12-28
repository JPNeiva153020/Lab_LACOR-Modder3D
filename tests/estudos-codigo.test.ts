import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { newQuickJSWASMModuleFromVariant } from 'quickjs-emscripten-core';
import { engine } from '../apps/web/src/estudos/code/engine.js';
import { PROBLEMS, argsFor, equal, languagesOf, solution, starter, type CodeLang } from '../apps/web/src/estudos/code/problems.js';
import { SCHEMA, SQL_PROBLEMS, TABLES } from '../apps/web/src/estudos/code/sql.js';

const require = createRequire(new URL('../apps/web/package.json', import.meta.url));
const run = engine({
  python: async (print) => {
    const { loadMicroPython } = await import(/* @vite-ignore */ `file://${require.resolve('@micropython/micropython-webassembly-pyscript/micropython.mjs')}`);
    return loadMicroPython({ url: require.resolve('@micropython/micropython-webassembly-pyscript/micropython.wasm'), stdout: print, linebuffer: true, heapsize: 16 * 1024 * 1024 });
  },
  javascript: async () => newQuickJSWASMModuleFromVariant(import('@jitl/quickjs-wasmfile-release-sync')),
  sql: async () => {
    const init = require('sql.js');
    return (await init({ wasmBinary: readFileSync(require.resolve('sql.js/dist/sql-wasm.wasm')) })).Database;
  },
});

const check = async (p: (typeof PROBLEMS)[number], lang: CodeLang, code: string) => {
  const out = await run({ lang, code, call: { fn: p.fn, cases: p.tests.map((t) => argsFor(lang, t)), inPlace: p.inPlace } });
  expect(out.error, `${p.id} ${lang}`).toBeUndefined();
  return p.tests.map((t, i) => ({ ok: equal(out.results![i].value, p.answer(...structuredClone(t))), got: out.results![i], want: p.answer(...structuredClone(t)) }));
};

describe('exercícios de código', () => {
  it('ids únicos, três níveis, e pelo menos 25 exercícios em cada linguagem', () => {
    expect(new Set(PROBLEMS.map((p) => p.id)).size).toBe(PROBLEMS.length);
    for (const lang of ['python', 'javascript', 'c', 'java'] as const) expect(PROBLEMS.filter((p) => languagesOf(p).includes(lang)).length, lang).toBeGreaterThanOrEqual(25);
    for (const l of [1, 2, 3]) expect(PROBLEMS.filter((p) => p.level === l).length).toBeGreaterThanOrEqual(9);
  });
  it.each(PROBLEMS.map((p) => [p.id, p] as const))('%s: a solução passa em toda linguagem, e o começo vazio não passa', async (_id, p) => {
    for (const lang of languagesOf(p)) {
      const good = await check(p, lang, solution(p, lang));
      expect(good.filter((r) => !r.ok), `${lang}\n${solution(p, lang)}`).toEqual([]);
      const out = await run({ lang, code: starter(p, lang), call: { fn: p.fn, cases: p.tests.map((t) => argsFor(lang, t)), inPlace: p.inPlace } });
      expect(p.tests.every((t, i) => equal(out.results?.[i].value, p.answer(...structuredClone(t)))), `${p.id} ${lang} vazio`).toBe(false);
    }
  });
});

describe('programas livres e erros', () => {
  it('mostra a saída em cada linguagem', async () => {
    expect((await run({ lang: 'python', code: 'for i in range(3):\n    print(f"n={i}")' })).output).toBe('n=0\nn=1\nn=2');
    expect((await run({ lang: 'javascript', code: 'console.log("oi", [1, 2], { a: 1 });' })).output).toBe('oi [1,2] {"a":1}\n');
    expect((await run({ lang: 'c', code: 'int main() { printf("oi\\n"); }' })).output).toBe('oi\n');
    expect((await run({ lang: 'java', code: 'class A { public static void main(String[] a) { System.out.println("oi"); } }' })).output).toBe('oi\n');
  });
  it('explica o erro em português, com a linha', async () => {
    expect((await run({ lang: 'python', code: 'x = 1\nprint(y)' })).error).toMatchObject({ line: 2, message: expect.stringContaining('"y" não existe') });
    expect((await run({ lang: 'python', code: 'if True\n    pass' })).error!.message).toContain('não entendeu');
    expect((await run({ lang: 'javascript', code: 'let a = 1;\nb();' })).error).toMatchObject({ line: 2, message: expect.stringContaining('nome não existe') });
    expect((await run({ lang: 'javascript', code: 'function f() { f(); }\nf();' })).error!.message).toContain('vezes demais');
    expect((await run({ lang: 'javascript', code: 'x(', call: { fn: 'x', cases: [[]] } })).error!.message).toContain('não entendeu');
    expect((await run({ lang: 'python', code: 'a = 1', call: { fn: 'f', cases: [[1]] } })).results![0].error).toContain('Não encontrei a função');
    expect((await run({ lang: 'javascript', code: 'function f() {}', call: { fn: 'f', cases: [[1]] } })).results![0].error).toContain('return');
  });
  it('laço sem fim em JavaScript é cortado, e o código não alcança o navegador nem o programa anterior', async () => {
    expect((await run({ lang: 'javascript', code: 'while (true) {}' })).error!.message).toContain('passou do tempo');
    expect((await run({ lang: 'javascript', code: 'console.log(typeof fetch, typeof localStorage, typeof self, typeof postMessage)' })).output).toBe('undefined undefined undefined undefined\n');
    await run({ lang: 'python', code: 'segredo = 5' });
    expect((await run({ lang: 'python', code: 'print(segredo)' })).error).toBeTruthy();
  }, 15_000);
});

describe('SQL', () => {
  it('toda solução roda, tem linhas, e só usa as tabelas mostradas', async () => {
    for (const p of SQL_PROBLEMS) {
      const out = await run({ lang: 'sql', code: p.solution, setup: SCHEMA });
      expect(out.error, p.id).toBeUndefined();
      expect(out.tables![0].rows.length, p.id).toBeGreaterThan(0);
    }
    for (const [t, columns] of TABLES) expect((await run({ lang: 'sql', code: `SELECT * FROM ${t}`, setup: SCHEMA })).tables![0].columns).toEqual(columns);
    expect((await run({ lang: 'sql', code: 'SELECT x FROM aluno', setup: SCHEMA })).error!.message).toContain('coluna "x" não existe');
    expect((await run({ lang: 'sql', code: 'SELECT * FROM nada', setup: SCHEMA })).error!.message).toContain('tabela "nada" não existe');
  });
});
