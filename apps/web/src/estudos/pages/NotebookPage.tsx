import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { SUBJECT, isSubject } from '../bank/subjects.js';
import { OUTLINE } from '../lessons/outline.js';
import { useStudyStore } from '../store.js';
import { CARD, FIELD, PLAIN, PRIMARY, Title } from '../ui.js';
import { fold } from './SearchPage.js';

export function NotebookPage() {
  const vault = useStudyStore((s) => s.vault);
  const [text, setText] = useState('');
  const notes = useMemo(
    () =>
      Object.entries(vault)
        .flatMap(([key, [at, value]]) => {
          const [kind, subject, n] = key.split(':');
          if (kind !== 'note' || !isSubject(subject) || typeof value !== 'string' || !value.trim()) return [];
          const lesson = OUTLINE[subject].find((l) => l.id === Number(n));
          return lesson ? [{ subject, lesson, at, value }] : [];
        })
        .sort((a, b) => b.at - a.at),
    [vault],
  );
  const wanted = fold(text);
  const shown = notes.filter((n) => fold(`${n.value} ${n.lesson.title} ${SUBJECT[n.subject].name}`).includes(wanted));
  const save = () => {
    const body = notes.map((n) => `## ${SUBJECT[n.subject].name}: ${n.lesson.title}\n\n${n.value.trim()}\n`).join('\n');
    const url = URL.createObjectURL(new Blob([`# Meu caderno\n\n${body}`], { type: 'text/markdown' }));
    Object.assign(document.createElement('a'), { href: url, download: 'caderno-lacor.md' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };
  return (
    <>
      <Title
        lead="Tudo que você anotou no fim das aulas, em um lugar só. Vale em qualquer aparelho em que você entrar."
        side={
          notes.length > 0 && (
            <button type="button" className={PLAIN} onClick={save}>
              <Download className="w-4 h-4" />
              Baixar
            </button>
          )
        }
      >
        Caderno
      </Title>
      {notes.length ? (
        <>
          <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Procurar nas anotações" aria-label="Procurar nas anotações" className={`${FIELD} w-full max-w-[420px] mb-5`} />
          <ul className="space-y-4" data-testid="notes">
            {shown.map((n) => (
              <li key={`${n.subject}${n.lesson.id}`} className={CARD}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <a href={`#/materias/${n.subject}/${n.lesson.id}`} className="text-[16px] font-medium text-accent-ink hover:underline">
                    {n.lesson.title}
                  </a>
                  <span className="text-[13px] text-ink-2">
                    {SUBJECT[n.subject].name}, {new Date(n.at).toLocaleDateString('pt-BR')}
                  </span>
                </div>
                <p className="mt-2 text-[16px] leading-relaxed whitespace-pre-wrap break-words max-w-[75ch]">{n.value}</p>
              </li>
            ))}
          </ul>
          {!shown.length && <p className="text-[15px]">Nenhuma anotação com essas palavras.</p>}
        </>
      ) : (
        <div className={CARD}>
          <p className="text-[17px] mb-4">O caderno está vazio. No fim de cada aula há um espaço para escrever com as suas palavras o que entendeu.</p>
          <a href="#/materias" className={PRIMARY}>
            Abrir uma aula
          </a>
        </div>
      )}
    </>
  );
}
