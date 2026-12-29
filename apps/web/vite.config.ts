import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { cloudOriginOf } from './cloudOrigin.js';
import { conceal, fingerprint, hide } from './src/seal/cipher.js';

/**
 * Só no build: o servidor de desenvolvimento precisa de script embutido para recarregar.
 * 'wasm-unsafe-eval' libera os motores de física e geometria, não eval de texto.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "font-src 'self' data:",
  // Além da própria página, só as três IAs que a pessoa pode ligar (src/ai/providers.ts)
  "connect-src 'self' https://api.anthropic.com https://api.openai.com https://generativelanguage.googleapis.com",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
];

/** A nuvem das contas só entra na lista quando o build tem uma (.env.example). */
const csp = (cloudOrigin: string) =>
  CSP.map((rule) => (cloudOrigin && rule.startsWith('connect-src') ? `${rule} ${cloudOrigin} ${cloudOrigin.replace(/^http/, 'ws')}` : rule)).join('; ');

const contentSecurityPolicy = (cloudOrigin: string): Plugin => ({
  name: 'lacor-csp',
  apply: 'build',
  transformIndexHtml: () => [
    { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: csp(cloudOrigin) }, injectTo: 'head-prepend' },
    { tag: 'meta', attrs: { name: 'referrer', content: 'no-referrer' }, injectTo: 'head-prepend' },
  ],
});

/** Lido por hospedagens como a Cloudflare. O que está aqui não funciona dentro do HTML. */
const HEADERS = `/*
  Content-Security-Policy: frame-ancestors 'self'
  X-Frame-Options: SAMEORIGIN
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
  Cross-Origin-Opener-Policy: same-origin
  Strict-Transport-Security: max-age=31536000
  X-Robots-Tag: noindex, nofollow
`;
const protection: Plugin = {
  name: 'lacor-protection',
  apply: 'build',
  // Depois da minificação, que tira os comentários.
  generateBundle(_options, bundle) {
    for (const file of Object.values(bundle)) if (file.type === 'chunk') file.code = `${NOTICE}\n${file.code}`;
  },
  // Fora da lista do sw.js: são da hospedagem, não do sistema.
  writeBundle: ({ dir }) => {
    writeFileSync(join(dir ?? 'dist', '_headers'), HEADERS);
    writeFileSync(join(dir ?? 'dist', '404.html'), NOT_FOUND);
  },
};

/**
 * Sem este arquivo a Cloudflare responde a tela inicial, com 200, para arquivo que falta. Quem entrasse
 * no meio de uma publicação guardaria essa página no lugar de um script, e o sw.js não perceberia.
 */
const NOT_FOUND =
  '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Página não encontrada</title><p>Esta página não existe. <a href="/">Abrir o Lab LACOR Modder3D</a></p></html>\n';

const NOTICE = '/*! (c) 2026 Joao Pedro Neiva, Vinicius Prado & LACOR. All Rights Reserved. Proprietary: copying or reverse engineering is prohibited. */';

/** Onde o sistema pode abrir. Domínio novo entra aqui antes de publicar nele. */
export const HOMES = ['lab-lacor.pages.dev', 'localhost', '127.0.0.1', '[::1]'];
const COPY_NOTE = [
  'Cópia não autorizada',
  'Este sistema é o Lab LACOR Modder3D, de João Pedro Neiva, Vinícius Prado e LACOR. Todos os direitos reservados.',
  'Ele foi copiado para um endereço que não é o dele, por isso não abre aqui. O endereço desta cópia pode ser registrado.',
  'O sistema verdadeiro está em https://lab-lacor.pages.dev',
].join('\n');

/** Só no build: endereços permitidos, aviso cifrado e a marca que identifica esta publicação. */
const seal: Plugin = {
  name: 'lacor-seal',
  resolveId: (id) => (id === 'virtual:lacor-seal' ? `\0${id}` : undefined),
  load(id) {
    if (id !== '\0virtual:lacor-seal') return undefined;
    if (this.meta.watchMode || process.env.NODE_ENV !== 'production') return 'export default null';
    const day = new Date().toISOString().slice(0, 10);
    const salt = fingerprint(`lacor:${day}`).slice(0, 24);
    return `export default ${JSON.stringify({
      salt,
      homes: HOMES.map((home) => fingerprint(`${salt}|${home}`)),
      note: conceal(COPY_NOTE, salt),
      mark: hide(`LACOR ${day} ${fingerprint(`Neiva|Prado|LACOR|${day}`).slice(0, 12)}`),
    })}`;
  },
};

/** Alfabetos que a interface em português não usa ficam fora do pacote sem internet, e os vídeos também. */
const SKIP_OFFLINE = /-(cyrillic|greek|vietnamese)(-ext)?-|\.mp4$/;

/**
 * Os estudos (/estudos/) são outra página do mesmo site. O que só ela usa fica fora do pacote sem
 * internet: quem abre o laboratório não baixa nada a mais por causa dela.
 */
function onlyInStudies(bundle: Record<string, { type: string } & Partial<Chunk>>): (name: string) => boolean {
  const reach = (start: string[]) => {
    const seen = new Set<string>();
    const walk = (name: string) => {
      const file = bundle[name];
      if (!file || seen.has(name)) return;
      seen.add(name);
      for (const next of [...(file.imports ?? []), ...(file.dynamicImports ?? []), ...(file.viteMetadata?.importedCss ?? []), ...(file.viteMetadata?.importedAssets ?? [])]) walk(next);
    };
    start.forEach(walk);
    return seen;
  };
  const entry = (studies: boolean) => Object.keys(bundle).filter((n) => bundle[n].isEntry && bundle[n].facadeModuleId?.replaceAll('\\', '/').endsWith('/estudos/index.html') === studies);
  const lab = reach(entry(false));
  const studies = reach(entry(true));
  // O executor de código e os motores das linguagens não aparecem na lista de importações: são reconhecidos pelo nome
  return (name) => name.startsWith('estudos/') || (studies.has(name) && !lab.has(name)) || STUDY_FILES.test(name);
}
interface Chunk {
  isEntry: boolean;
  facadeModuleId: string | null;
  imports: string[];
  dynamicImports: string[];
  viteMetadata?: { importedCss: Set<string>; importedAssets: Set<string> };
}
const STUDY_FILES = /^assets\/(estudos-|micropython-|sql-wasm|emscripten-module)/;

/** Monta o sw.js com a lista exata de arquivos deste build. */
const offline: Plugin = {
  name: 'lacor-offline',
  apply: 'build',
  enforce: 'post',
  generateBundle(_options, bundle) {
    const publicDir = join(import.meta.dirname, 'public');
    const publicFiles = readdirSync(publicDir, { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile())
      .map((f) => join(f.parentPath, f.name));
    const studies = onlyInStudies(bundle);
    const hash = createHash('sha256');
    const names = Object.keys(bundle).filter((name) => !SKIP_OFFLINE.test(name) && !studies(name)).sort();
    for (const name of names) {
      const file = bundle[name];
      hash.update(name).update(file.type === 'chunk' ? file.code : file.source);
    }
    for (const file of publicFiles) hash.update(readFileSync(file));
    const worker = readFileSync(join(import.meta.dirname, 'src/sw.js'), 'utf8');
    // Mudou o próprio sw.js: versão nova, e o que estava guardado é baixado de novo.
    hash.update(worker);
    const files = [
      './',
      ...names.filter((name) => name !== 'index.html'),
      ...publicFiles.map((file) => file.slice(publicDir.length + 1).replaceAll('\\', '/')),
    ];
    this.emitFile({
      type: 'asset',
      fileName: 'sw.js',
      source:
        `const VERSION = ${JSON.stringify(hash.digest('hex').slice(0, 12))};\n` +
        `const FILES = ${JSON.stringify(files)};\n` +
        worker,
    });
  },
};

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), contentSecurityPolicy(cloudOriginOf(loadEnv(mode, import.meta.dirname))), protection, seal, offline],
  // Só o Python dos estudos usa; ele é carregado à parte, quando alguém roda um código
  esbuild: { supported: { 'top-level-await': true } },
  optimizeDeps: {
    exclude: ['manifold-3d'],
  },
  worker: {
    format: 'es',
    // O mesmo nome e conteúdo do pedaço da página: a física não é baixada duas vezes
    rollupOptions: {
      output: {
        manualChunks: (id) => (id.includes('node_modules/@dimforge/rapier3d-compat/') ? 'vendor-rapier' : undefined),
        entryFileNames: ({ facadeModuleId }) => `assets/${facadeModuleId?.includes('/estudos/') ? 'estudos-' : ''}[name]-[hash].js`,
        chunkFileNames: ({ moduleIds }) => `assets/${moduleIds.some((id) => /quickjs|@jitl|sql\.js|micropython|browser-external/.test(id)) ? 'estudos-' : ''}[name]-[hash].js`,
      },
    },
  },
  build: {
    rollupOptions: {
      input: { index: join(import.meta.dirname, 'index.html'), estudos: join(import.meta.dirname, 'estudos/index.html') },
      output: {
        manualChunks(id) {
          // Peças pequenas que todos usam: sem isto o Rollup as guarda dentro do Blockly, e a tela inicial o baixa inteiro
          if (id.includes('commonjsHelpers') || id.includes('vite/preload-helper') || /node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'vendor-react';
          if (id.includes('node_modules/three/')) return 'vendor-three';
          if (id.includes('node_modules/blockly/')) return 'vendor-blockly';
          if (id.includes('node_modules/@dimforge/rapier3d-compat/')) return 'vendor-rapier';
          // Só os estudos usam estas linguagens no editor
          if (/node_modules\/(@codemirror\/lang-(java|python|sql)|@lezer\/(java|python))\//.test(id)) return 'estudos-linguagens';
          if (id.includes('node_modules/@codemirror/') || id.includes('node_modules/codemirror/')) {
            return 'vendor-codemirror';
          }
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
}));
