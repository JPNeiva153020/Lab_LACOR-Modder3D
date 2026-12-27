import { defineConfig } from 'vitest/config';

export default defineConfig({
  // O selo contra cópia só existe no site publicado
  plugins: [
    {
      name: 'sem-selo',
      resolveId: (id) => (id === 'virtual:lacor-seal' ? `\0${id}` : undefined),
      load: (id) => (id === '\0virtual:lacor-seal' ? 'export default null' : undefined),
    },
  ],
  test: {
    include: [
      'packages/**/src/**/*.test.ts',
      'apps/**/src/**/*.test.ts',
      'tests/**/*.test.ts',
    ],
    environment: 'node',
  },
});
