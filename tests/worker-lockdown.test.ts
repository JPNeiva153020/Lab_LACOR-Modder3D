import { Worker } from 'node:worker_threads';
import { describe, expect, it } from 'vitest';
import { evaluateCodeCad, lockdownWorkerScope, validateCodeCadSecurity } from '@lacor/cad-kernel';

/** Roda os trechos dentro de um worker de verdade, já isolado, e devolve o resultado de cada um. */
async function runLocked(snippets: string[]): Promise<string[]> {
  // Memória compartilhada: o canal de mensagens do Node usa Buffer, que o isolamento remove.
  const shared = new SharedArrayBuffer(16_384);
  const worker = new Worker(
    `const { snippets, shared } = require('node:worker_threads').workerData;
     const encoder = new TextEncoder();
     const { store, notify } = Atomics;
     const compile = eval;
     for (const name of ['fetch', 'WebSocket', 'XMLHttpRequest', 'indexedDB', 'caches', 'navigator', 'importScripts'])
       Object.defineProperty(globalThis, name, { value: () => 0, configurable: true, writable: true });
     (${lockdownWorkerScope.toString()})(globalThis);
     const results = snippets.map((code) => {
       try { return String(compile(code)); } catch (err) { return 'erro: ' + err.message; }
     });
     const bytes = encoder.encode(JSON.stringify(results));
     new Uint8Array(shared, 4).set(bytes);
     store(new Int32Array(shared, 0, 1), 0, bytes.length);
     notify(new Int32Array(shared, 0, 1), 0);
     for (;;);`,
    { eval: true, execArgv: [], workerData: { snippets, shared } },
  );
  worker.on('error', () => undefined);
  const length = new Int32Array(shared, 0, 1);
  const waited = Atomics.waitAsync(length, 0, 0, 4000);
  await waited.value;
  await worker.terminate();
  if (length[0] === 0) throw new Error('O worker não respondeu.');
  return JSON.parse(new TextDecoder().decode(new Uint8Array(shared, 4, length[0]).slice())) as string[];
}

describe('isolamento do Código CAD', () => {
  it('nada de rede, armazenamento ou canais fica ao alcance', async () => {
    const names = [
      'fetch', 'indexedDB', 'caches', 'importScripts', 'XMLHttpRequest', 'WebSocket', 'navigator',
      'BroadcastChannel', 'setTimeout', 'eval', 'process', 'require',
    ];
    expect(await runLocked(names.map((n) => `typeof ${n}`))).toEqual(names.map(() => 'undefined'));
    expect(
      await runLocked(['[1, 2, 3].map((v) => Math.sqrt(v * v)).join()', '(() => {}) instanceof Function']),
    ).toEqual(['1,2,3', 'true']);
  });

  it('não compila texto por nenhum dos construtores de função', async () => {
    const results = await runLocked([
      "[]['con' + 'structor']['con' + 'structor']('return 1')()",
      "(async () => {})['con' + 'structor']('return 1')()",
      "(function* () {})['con' + 'structor']('return 1')()",
      "(async function* () {})['con' + 'structor']('return 1')()",
      "Function('return 1')()",
    ]);
    for (const result of results) expect(result).toContain('criar código a partir de texto');
  });

  it('o isolamento não pode ser desfeito', async () => {
    const [assigned, redefined] = await runLocked([
      'delete globalThis.fetch; globalThis.fetch = 1; typeof fetch',
      "Object.defineProperty(globalThis, 'fetch', { value: 1 })",
    ]);
    expect(assigned).toBe('undefined');
    expect(redefined).toContain('erro:');
  });
});

describe('filtro de texto do Código CAD', () => {
  it.each([
    'const a = "//"; fetch("https://evil.test");',
    'const a = "/*"; self.close(); const b = "*/";',
    'import/**/("https://evil.test");',
    'const r = /"/; import("https://evil.test"); const s = /"/;',
  ])('recusa: %s', (code) => {
    expect(validateCodeCadSecurity(code).ok).toBe(false);
  });

  it('comentário comum não atrapalha', async () => {
    const res = await evaluateCodeCad('// a window do documento\nreturn cad.box(10, 10, 10);', {
      materialId: 'pla',
      wallMm: 1.6,
      infillPct: 100,
    });
    expect(res.ok).toBe(true);
  });
});
