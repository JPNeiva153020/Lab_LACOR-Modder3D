import { newQuickJSWASMModuleFromVariant, newVariant, type QuickJSSyncVariant } from 'quickjs-emscripten-core';
import quickjsWasm from '@jitl/quickjs-wasmfile-release-sync/wasm?url';
import pythonWasm from '@micropython/micropython-webassembly-pyscript/micropython.wasm?url';
import sqlWasm from 'sql.js/dist/sql-wasm-browser.wasm?url';
import { engine, type Job } from './engine.js';

const run = engine({
  python: async (print) => {
    const { loadMicroPython } = await import('@micropython/micropython-webassembly-pyscript/micropython.mjs');
    return loadMicroPython({ url: pythonWasm, stdout: print, linebuffer: true, heapsize: 32 * 1024 * 1024 });
  },
  javascript: async () => {
    const base = (await import('@jitl/quickjs-wasmfile-release-sync')).default as unknown as QuickJSSyncVariant;
    return newQuickJSWASMModuleFromVariant(newVariant(base, { wasmLocation: quickjsWasm }));
  },
  sql: async () => {
    const { default: init } = await import('sql.js/dist/sql-wasm-browser.js');
    return (await init({ locateFile: () => sqlWasm })).Database;
  },
});

addEventListener('message', (e: MessageEvent<Job>) => {
  void run(e.data).then(
    (outcome) => postMessage({ outcome }),
    (error: unknown) => postMessage({ outcome: { output: '', error: { message: `Não foi possível rodar: ${String(error)}` } } }),
  );
});
// Só depois de o arquivo todo carregar a página começa a contar o tempo
postMessage({ ready: true });
