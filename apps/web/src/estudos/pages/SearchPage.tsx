import { useEffect, useState } from 'react';
import { SUBJECT } from '../bank/subjects.js';
import type { SubjectId } from '../bank/types.js';
import { OUTLINE } from '../lessons/outline.js';
import { FIELD, Title, useRoute } from '../ui.js';

/** Sem acento e em minúsculas, para comparar. */
export const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

interface Hit {
  subject: SubjectId;
  id: number;
  title: string;
  /** Subtítulos e termos em que a busca bateu. */
  parts: string[];
  score: number;
}
/** Tira o final que muda: normalização, normalizar e normalizado viram a mesma raiz. */
const root = (w: string) => (w.length < 6 ? w : w.replace(/(coes|cao|ndo|dos|das|do|da|r|s)$/, '').replace(/^(.{5,})[aeio]$/, '$1'));
export function search(index: Record<string, string[][]>, text: string): Hit[] {
  const words = fold(text).split(/\s+/).filter((w) => w.length > 1).map(root);
  if (!words.length) return [];
  const out: Hit[] = [];
  for (const [subject, lessons] of Object.entries(index) as Array<[SubjectId, string[][]]>)
    OUTLINE[subject].forEach(({ id, title }, i) => {
      const parts = (lessons[i] ?? []).slice(0, -1);
      const head = fold(title);
      const all = `${head} ${fold(SUBJECT[subject].name)} ${parts.map(fold).join(' ')} ${lessons[i]?.at(-1) ?? ''}`;
      if (!words.every((w) => all.includes(w))) return;
      const found = parts.filter((p) => words.some((w) => fold(p).includes(w)));
      out.push({ subject, id, title, parts: found.slice(0, 4), score: words.filter((w) => head.includes(w)).length * 10 + words.filter((w) => found.some((p) => fold(p).includes(w))).length * 4 + Math.min(3, found.length) });
    });
  return out.sort((a, b) => b.score - a.score).slice(0, 40);
}

export function SearchPage() {
  const { query } = useRoute();
  const [text, setText] = useState(query.get('q') ?? '');
  const [index, setIndex] = useState<Record<string, string[][]> | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    import('../lessons/busca.js').then(
      (m) => setIndex(m.INDEX),
      () => setFailed(true),
    );
  }, []);
  const hits = index ? search(index, text) : [];
  const typed = fold(text).length > 1;
  return (
    <>
      <Title lead="Procure um assunto em todas as aulas: normalização, juros compostos, Docker, ponteiro.">Buscar</Title>
      <input type="search" autoFocus value={text} onChange={(e) => setText(e.target.value)} aria-label="Buscar nas aulas" placeholder="O que você quer entender?" className={`${FIELD} w-full h-12! text-[17px]!`} data-testid="search" />
      <p className="mt-3 text-[14px] text-ink-2" role="status">
        {failed ? 'A busca não abriu. Confira a internet e entre de novo nesta página.' : !typed ? '' : !index ? 'Abrindo a busca…' : hits.length ? `${hits.length === 40 ? 'As 40 aulas mais próximas' : `${hits.length} ${hits.length === 1 ? 'aula' : 'aulas'}`}` : 'Nenhuma aula com essas palavras. Tente uma palavra só, ou o nome da área.'}
      </p>
      <ul className="mt-3 rounded-lg bg-panel divide-y divide-line overflow-hidden" data-testid="hits">
        {hits.map((h) => (
          <li key={`${h.subject}${h.id}`}>
            <a href={`#/materias/${h.subject}/${h.id}`} className="block px-5 py-3.5 hover:bg-raised">
              <span className="flex flex-wrap justify-between gap-x-4">
                <span className="text-[16px] font-medium">{h.title}</span>
                <span className="text-[13px] text-ink-2">{SUBJECT[h.subject].name}</span>
              </span>
              {h.parts.length > 0 && <span className="block mt-0.5 text-[14px] text-ink-2">{h.parts.join(' · ')}</span>}
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}
