import seal from 'virtual:lacor-seal';
import { CLOUD_KEY, CLOUD_URL } from '../cloud/config.js';
import { isHome, reveal } from './cipher.js';

/** Conferido em mais de um lugar, sempre de novo: tirar uma das conferências não libera as outras. */
export const atHome = (): boolean => !seal || isHome(location.hostname, seal.salt, seal.homes);

/** Marca invisível deste build, posta no texto de direitos autorais. */
export const sealMark = seal?.mark ?? '';

let told = false;

/** Fora de casa: troca a tela pelo aviso e avisa o laboratório do endereço da cópia, sem dizer nada de quem abriu. */
export function closeCopy(): void {
  if (!seal || told) return;
  told = true;
  const [title, ...lines] = reveal(seal.note, seal.salt).split('\n');
  const box = document.createElement('main');
  box.setAttribute('role', 'alert');
  box.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:grid;place-content:center;gap:12px;padding:24px;background:#151921;color:#f1f5f9;font:16px/1.5 system-ui,sans-serif';
  const head = document.createElement('h1');
  head.textContent = title;
  head.style.cssText = 'margin:0;font-size:24px;font-weight:600';
  box.append(head, ...lines.map((text) => Object.assign(document.createElement('p'), { textContent: text, style: 'margin:0;max-width:60ch' })));
  document.body.replaceChildren(box);
  document.title = title;
  console.warn([title, ...lines].join('\n'));
  if (!CLOUD_URL || !location.hostname.includes('.')) return;
  void fetch(`${CLOUD_URL}/rest/v1/rpc/report_copy`, {
    method: 'POST',
    headers: { apikey: CLOUD_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_host: location.hostname }),
  }).catch(() => undefined);
}
