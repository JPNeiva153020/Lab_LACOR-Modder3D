/** Deixa o Three.js criar texturas no Node: o que importa aqui é a forma, não a pintura. */
export function fakeCanvas(): void {
  const ctx: object = new Proxy(
    {},
    {
      get: (_t, key) => {
        if (key === 'measureText') return () => ({ width: 1 });
        if (String(key).endsWith('Gradient')) return () => ({ addColorStop: () => undefined });
        if (String(key).endsWith('ImageData')) return () => ({ data: new Uint8ClampedArray(4 * 512 * 512) });
        return () => undefined;
      },
      set: () => true,
    },
  );
  const canvas = () => ({ getContext: () => ctx, width: 1, height: 1 });
  Object.assign(globalThis, { document: { createElement: canvas } });
}
