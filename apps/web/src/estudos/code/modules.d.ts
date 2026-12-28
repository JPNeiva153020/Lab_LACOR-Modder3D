declare module '@micropython/micropython-webassembly-pyscript/micropython.mjs' {
  export function loadMicroPython(options: { url: string; stdout: (line: string) => void; linebuffer: boolean; heapsize: number }): Promise<{ runPython: (code: string) => unknown }>;
}
declare module 'sql.js/dist/sql-wasm-browser.js' {
  interface Database {
    run: (sql: string) => void;
    exec: (sql: string) => Array<{ columns: string[]; values: unknown[][] }>;
    close: () => void;
  }
  export default function init(options: { locateFile: () => string }): Promise<{ Database: new () => Database }>;
}
declare module '*.wasm?url' {
  const url: string;
  export default url;
}
declare module '@jitl/quickjs-wasmfile-release-sync/wasm?url' {
  const url: string;
  export default url;
}
