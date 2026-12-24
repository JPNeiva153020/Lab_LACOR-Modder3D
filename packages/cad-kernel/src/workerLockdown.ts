/**
 * Tira do Web Worker tudo o que não é cálculo antes de rodar Código CAD.
 *
 * Um projeto pode vir de outra pessoa, e filtrar palavras no texto não basta
 * (`'con' + 'structor'` passa por qualquer lista). Sem rede, sem banco de dados e
 * sem como compilar texto, o script só consegue desenhar.
 *
 * A função é autocontida: os testes a executam dentro de um contexto isolado.
 */
export function lockdownWorkerScope(scope: object): void {
  const allowed = new Set([
    // Linguagem
    'Object', 'Array', 'String', 'Number', 'Boolean', 'Symbol', 'BigInt', 'Math', 'JSON', 'Date', 'RegExp',
    'Map', 'Set', 'WeakMap', 'WeakSet', 'WeakRef', 'FinalizationRegistry', 'Promise', 'Iterator', 'Intl',
    'Error', 'TypeError', 'RangeError', 'SyntaxError', 'ReferenceError', 'EvalError', 'URIError', 'AggregateError',
    'ArrayBuffer', 'DataView', 'Int8Array', 'Uint8Array', 'Uint8ClampedArray', 'Int16Array', 'Uint16Array',
    'Int32Array', 'Uint32Array', 'Float16Array', 'Float32Array', 'Float64Array', 'BigInt64Array', 'BigUint64Array',
    'parseInt', 'parseFloat', 'isNaN', 'isFinite', 'NaN', 'Infinity', 'undefined',
    'encodeURIComponent', 'decodeURIComponent', 'globalThis',
    // O que o motor de geometria e a troca de mensagens usam
    'WebAssembly', 'TextDecoder', 'TextEncoder', 'performance', 'console', 'self',
    'postMessage', 'onmessage', 'addEventListener', 'removeEventListener', 'dispatchEvent',
    'constructor', 'toString', 'valueOf', 'hasOwnProperty', 'isPrototypeOf', 'propertyIsEnumerable',
    'toLocaleString', '__proto__', '__defineGetter__', '__defineSetter__', '__lookupGetter__', '__lookupSetter__',
  ]);

  const blockedCompiler = function () {
    throw new Error('Código CAD não pode criar código a partir de texto.');
  };
  // Mesmo prototype, para `instanceof Function` seguir valendo no motor de geometria.
  blockedCompiler.prototype = Function.prototype;
  const kinds = [
    function () {},
    async function () {},
    function* () {},
    async function* () {},
  ];
  for (const fn of kinds) {
    Object.defineProperty(Object.getPrototypeOf(fn), 'constructor', {
      value: blockedCompiler,
      writable: false,
      configurable: false,
    });
  }

  const block = (owner: object, name: string, value?: unknown) => {
    try {
      if (Object.getOwnPropertyDescriptor(owner, name)?.configurable) delete (owner as Record<string, unknown>)[name];
      Object.defineProperty(owner, name, { value, writable: false, configurable: false });
    } catch {
      // Propriedade fixa do navegador: a conferência abaixo decide se dá para seguir.
    }
  };
  for (let owner: object | null = scope; owner && owner !== Object.prototype; owner = Object.getPrototypeOf(owner)) {
    for (const name of Object.getOwnPropertyNames(owner)) {
      if (!allowed.has(name) && name !== 'Function') block(owner, name);
    }
  }
  block(scope, 'Function', blockedCompiler);

  const scopeView = scope as Record<string, unknown>;
  for (const name of ['fetch', 'XMLHttpRequest', 'WebSocket', 'indexedDB', 'caches', 'navigator', 'importScripts', 'eval']) {
    if (scopeView[name] !== undefined) throw new Error(`Não foi possível isolar o Código CAD (${name}).`);
  }
}
