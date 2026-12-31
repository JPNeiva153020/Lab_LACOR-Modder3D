import { create } from 'zustand';

/** `from`: nome da página anterior dos estudos; null quando não há para onde voltar. */
export const useStudyTrail = create<{ from: string | null }>(() => ({ from: null }));

const KEY = 'lacor_trilha_estudos';
let names: string[] = [];
let at = 0;
let labels: (id: string) => string = (id) => id;
export const nameStudyPages = (f: typeof labels) => void (labels = f);

const here = () => labels(location.hash.replace(/^#\/?/, '').split(/[/?]/)[0]);
const outside = () => (document.referrer.startsWith(`${location.origin}/`) && !document.referrer.startsWith(`${location.origin}/estudos`) ? 'Laboratório' : null);

function publish(): void {
  names[at] = here();
  useStudyTrail.setState({ from: at > 0 ? names[at - 1] : outside() });
  try {
    sessionStorage.setItem(KEY, JSON.stringify(names));
  } catch {
    // Sem armazenamento, vale até recarregar
  }
}

/** Numera cada página aberta, para saber de onde a pessoa veio. O endereço já guarda o resto. */
export function startStudyTrail(): () => void {
  const saved = (history.state as { estudos?: number } | null)?.estudos;
  try {
    const old = JSON.parse(sessionStorage.getItem(KEY) ?? '[]') as string[];
    if (typeof saved === 'number' && Array.isArray(old) && old.length > saved) {
      names = old;
      at = saved;
    }
  } catch {
    // Trilha estragada: começa outra
  }
  const mark = () => history.replaceState({ estudos: at }, '');
  mark();
  publish();
  const onMove = () => {
    const to = (history.state as { estudos?: number } | null)?.estudos;
    if (typeof to === 'number') at = to;
    else {
      at += 1;
      names = names.slice(0, at);
      mark();
    }
    publish();
  };
  addEventListener('hashchange', onMove);
  return () => removeEventListener('hashchange', onMove);
}
