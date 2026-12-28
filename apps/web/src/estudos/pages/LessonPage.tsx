import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronDown, Circle } from 'lucide-react';
import { SUBJECT } from '../bank/subjects.js';
import type { Lang, SubjectId } from '../bank/types.js';
import type { RunLang } from '../code/engine.js';
import { isDone } from '../data.js';
import { OF_SUBJECT, newSeed, toCode } from '../exam.js';
import type { Course, Block } from '../lessons/parse.js';
import { OUTLINE } from '../lessons/outline.js';
import { answer, finish, kept, saveNote, useStudyStore } from '../store.js';
import { CARD, Code, PLAIN, PRIMARY, Runnable, Title, go } from '../ui.js';
import { Say, useSteps } from '../viz/parts.js';
import { Viz } from '../viz/index.js';
import { Activity } from './Activity.js';
import { QuestionCard } from './QuestionCard.js';
import { lessonQuiz, passMark } from '../lessons/quiz.js';

/** `código`, **termo**, *outra língua* e [nome](endereço) dentro de uma linha. */
export function Inline({ text }: { text: string }) {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\(https:\/\/[^)\s]+\)|\*(?=[^\s*])(?:`[^`]+`|[^*`])*[^\s*]\*(?![\w*]))/).map((part, i): ReactNode => {
    if (i % 2 === 0) return part;
    if (part.startsWith('`'))
      return (
        <code key={i} className="font-mono-tech text-[0.88em] px-1.5 py-0.5 rounded bg-raised break-words">
          {part.slice(1, -1)}
        </code>
      );
    if (part.startsWith('**'))
      return (
        <strong key={i} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    if (part.startsWith('*'))
      return (
        <em key={i}>
          <Inline text={part.slice(1, -1)} />
        </em>
      );
    const [, name, url] = /^\[(.+)\]\((.+)\)$/.exec(part)!;
    return (
      <a key={i} href={url} target="_blank" rel="noopener noreferrer" className="text-accent-ink underline underline-offset-2">
        {name}
      </a>
    );
  });
}

function Steps({ title, frames }: Extract<Block, { kind: 'steps' }>) {
  const { at, controls } = useSteps(frames.length, 2200);
  // O quadro mais alto reserva o espaço: a página não pula quando o passo muda
  const lines = Math.max(...frames.map((f) => f.art.split('\n').length));
  return (
    <figure className="rounded-lg bg-panel p-5" data-testid="steps">
      <figcaption className="text-[15px] font-medium mb-4">{title}</figcaption>
      <pre tabIndex={0} aria-label="Desenho do passo" className="font-mono-tech text-[14px] leading-[1.6] overflow-x-auto" style={{ minHeight: `${lines * 1.6}em` }}>
        {frames[at].art}
      </pre>
      <div className="mt-3 mb-4 min-h-[3em]">
        <Say>
          <Inline text={frames[at].note} />
        </Say>
      </div>
      {controls}
    </figure>
  );
}

const TEXT = 'text-[17px] leading-[1.75] max-w-[70ch]';
/** Altura do editor pelo tamanho do código, contando a quebra das linhas compridas. */
function editorHeight(text: string): string {
  const lines = text.split('\n').reduce((s, l) => s + Math.max(1, Math.ceil(l.length / 85)), 0);
  return lines <= 7 ? 'h-[160px]' : lines <= 12 ? 'h-[250px]' : lines <= 18 ? 'h-[350px]' : 'h-[430px]';
}
function Piece({ b, id }: { b: Block; id?: string }) {
  switch (b.kind) {
    case 'text':
      return (
        <p className={TEXT}>
          <Inline text={b.text} />
        </p>
      );
    case 'title':
      return (
        <h2 id={id} tabIndex={-1} className="text-[22px] font-semibold tracking-tight pt-6 scroll-mt-6 outline-none">
          {b.text}
        </h2>
      );
    case 'formula':
      return <p className="py-2 text-[20px] text-center overflow-x-auto font-serif whitespace-nowrap">{b.text}</p>;
    case 'list': {
      const Tag = b.ordered ? 'ol' : 'ul';
      return (
        <Tag className={`${TEXT} ${b.ordered ? 'list-decimal' : 'list-disc'} pl-6 space-y-2 marker:text-ink-3`}>
          {b.items.map((t) => (
            <li key={t}>
              <Inline text={t} />
            </li>
          ))}
        </Tag>
      );
    }
    case 'table':
      return (
        <div className="overflow-x-auto">
          <table className="text-[15px] text-left min-w-[420px]">
            <thead>
              <tr>
                {b.head.map((c, i) => (
                  <th key={i} className="font-medium pr-6 py-2 border-b border-line align-bottom">
                    <Inline text={c} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((c, k) => (
                    <td key={k} className="pr-6 py-2 border-b border-line align-top">
                      <Inline text={c} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'think':
      return (
        <details className="rounded-lg border border-line group">
          <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden p-4 flex items-start gap-3 text-[17px] leading-relaxed hover:bg-panel rounded-lg">
            <span className="flex-1">
              <span className="text-[13px] text-ink-2 block mb-1">Pense antes de abrir</span>
              <Inline text={b.ask} />
            </span>
            <ChevronDown aria-hidden className="w-5 h-5 mt-1 shrink-0 text-ink-2 group-open:rotate-180" />
          </summary>
          <div className="px-4 pb-4 space-y-3">
            {b.answer.split('\n').map((t) => (
              <p key={t} className={TEXT}>
                <Inline text={t} />
              </p>
            ))}
          </div>
        </details>
      );
    case 'steps':
      return <Steps {...b} />;
    case 'order':
    case 'fill':
    case 'match':
    case 'sort':
      return <Activity b={b} />;
    case 'viz':
      return <Viz id={b.id} />;
    case 'code':
      if (!b.run) return <Code lang={b.lang} text={b.text} />;
      return <Runnable lang={b.lang as Lang as RunLang} start={b.text} height={editorHeight(b.text)} />;
  }
}

function Quiz({ id, n, next: after }: { id: SubjectId; n: number; next: number | null }) {
  const done = useStudyStore((s) => isDone(s.study, 'aula', `${id}:${n}`));
  const [list, setList] = useState(() => lessonQuiz(id, n, newSeed()));
  const [shown, setShown] = useState<string[]>([]);
  const [picked, setPicked] = useState<number[]>([]);
  const pass = passMark(list.length);
  const hits = picked.filter((p, i) => p === list[i].right).length;
  const over = picked.length === list.length;
  const pick = (i: number) => {
    const q = list[picked.length];
    const next = [...picked, i];
    answer(q, i === q.right, true);
    setPicked(next);
    if (next.length === list.length && next.filter((p, k) => p === list[k].right).length >= pass) finish('aula', `${id}:${n}`);
  };
  return (
    <section className="mt-12" aria-labelledby="conferir" data-testid="lesson-quiz">
      <h2 id="conferir" tabIndex={-1} className="text-[22px] font-semibold tracking-tight outline-none scroll-mt-6">
        Confira o que ficou
      </h2>
      <p className="mt-1 mb-4 text-[15px] text-ink-2">{done && !picked.length ? 'Aula terminada. Responda de novo se quiser treinar.' : `Acerte ${pass} de ${list.length} para terminar a aula.`}</p>
      <div className="space-y-4">
        {list.slice(0, Math.min(list.length, picked.length + 1)).map((q, i) => (
          <div key={q.id} className={CARD}>
            <QuestionCard q={q} number={`${i + 1} de ${list.length}`} picked={picked[i] ?? null} reveal={i < picked.length} onPick={pick} />
          </div>
        ))}
      </div>
      {over && (
        <div className="mt-5 flex flex-wrap items-center gap-3" role="status">
          <p className="text-[16px] w-full">{hits >= pass ? `Você acertou ${hits} de ${list.length}. Aula terminada.` : `Você acertou ${hits} de ${list.length}. Releia a parte que ficou difícil e tente de novo.`}</p>
          {hits >= pass &&
            (after ? (
              <a href={`#/materias/${id}/${after}`} className={PRIMARY} data-testid="next-lesson">
                Próxima aula
                <ArrowRight className="w-4 h-4" />
              </a>
            ) : (
              <button type="button" className={PRIMARY} onClick={() => go(`/simulado?prova=${toCode(OF_SUBJECT(id))}`)}>
                Fazer a prova da matéria
              </button>
            ))}
          <button
            type="button"
            className={hits >= pass ? PLAIN : PRIMARY}
            onClick={() => {
              const before = [...shown, ...list.map((q) => q.id)];
              setShown(before);
              setList(lessonQuiz(id, n, newSeed(), new Set(before)));
              setPicked([]);
            }}
          >
            Tentar de novo
          </button>
        </div>
      )}
    </section>
  );
}

function Notes({ item }: { item: string }) {
  const [text, setText] = useState(() => kept<string>(useStudyStore.getState().vault, `note:${item}`) ?? '');
  return (
    <label className="block text-[14px]">
      <span className="font-medium">Minhas anotações</span>
      <textarea
        value={text}
        maxLength={4000}
        rows={7}
        onChange={(e) => {
          setText(e.target.value);
          saveNote(item, e.target.value);
        }}
        placeholder="Escreva com as suas palavras o que entendeu"
        className="mt-2 w-full p-3 rounded-md bg-input border border-line text-[14px] leading-relaxed resize-y"
      />
      <span className="block mt-1 text-[12px] text-ink-2">Só você vê. Todas ficam no <a href="#/caderno" className="text-accent-ink hover:underline">caderno</a>.</span>
    </label>
  );
}

const jump = (id: string) => {
  const el = document.getElementById(id);
  el?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  el?.focus({ preventScroll: true });
};

/** Quanto da aula já passou pela tela. */
function ReadBar() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = document.querySelector('[data-scroll]');
    if (!box) return;
    const on = () => bar.current && (bar.current.style.transform = `scaleX(${Math.min(1, box.scrollTop / Math.max(1, box.scrollHeight - box.clientHeight))})`);
    on();
    box.addEventListener('scroll', on, { passive: true });
    return () => box.removeEventListener('scroll', on);
  }, []);
  return <div ref={bar} aria-hidden className="fixed top-0 inset-x-0 h-[3px] bg-accent origin-left z-20" style={{ transform: 'scaleX(0)' }} />;
}

export function LessonPage({ id, n, course }: { id: SubjectId; n: number; course: Course }) {
  const study = useStudyStore((s) => s.study);
  const list = OUTLINE[id];
  const at = list.findIndex((l) => l.id === n);
  const [before, after] = [list[at - 1], list[at + 1]];
  const { title, blocks } = course.lessons[at];
  const titles = blocks.flatMap((b, i) => (b.kind === 'title' ? [{ text: b.text, id: `parte-${i}` }] : []));
  return (
    <div className="grid xl:grid-cols-[minmax(0,1fr)_280px] gap-x-12 gap-y-10 items-start">
      <ReadBar />
      <article data-testid="lesson" className="min-w-0 max-w-[860px]">
        <a href={`#/materias/${id}`} className="inline-flex items-center gap-1.5 text-[14px] text-ink-2 hover:text-ink mb-3">
          <ArrowLeft className="w-4 h-4" />
          {SUBJECT[id].name}
        </a>
        <Title lead={`Aula ${at + 1} de ${list.length}, cerca de ${list[at].minutes} minutos`}>{title}</Title>
        <div className="space-y-5">
          {blocks.map((b, i) => (
            <Piece key={i} b={b} id={`parte-${i}`} />
          ))}
        </div>
        <Quiz id={id} n={n} next={after?.id ?? null} />
        <nav aria-label="Outras aulas" className="mt-12 pt-5 border-t border-line flex flex-wrap justify-between gap-4 text-[15px]">
          {before ? (
            <a href={`#/materias/${id}/${before.id}`} className="inline-flex items-center gap-2 text-accent-ink hover:underline">
              <ArrowLeft className="w-4 h-4" />
              {before.title}
            </a>
          ) : (
            <span />
          )}
          {after && (
            <a href={`#/materias/${id}/${after.id}`} className="inline-flex items-center gap-2 text-accent-ink hover:underline">
              {after.title}
              <ArrowRight className="w-4 h-4" />
            </a>
          )}
        </nav>
      </article>
      <aside className="space-y-8 xl:sticky xl:top-6 xl:max-h-[calc(100vh-3rem)] xl:overflow-y-auto max-w-[860px]">
        {titles.length > 1 && (
          <nav aria-labelledby="nesta-aula">
            <h2 id="nesta-aula" className="text-[14px] font-medium mb-2">
              Nesta aula
            </h2>
            <ul className="text-[14px] text-ink-2">
              {[...titles, { text: 'Confira o que ficou', id: 'conferir' }].map((t) => (
                <li key={t.id}>
                  <button type="button" onClick={() => jump(t.id)} className="py-1.5 text-left hover:text-ink">
                    {t.text}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <Notes key={`${id}:${n}`} item={`${id}:${n}`} />
        <nav aria-labelledby="todas-aulas">
          <h2 id="todas-aulas" className="text-[14px] font-medium mb-2">
            Todas as aulas
          </h2>
          <ol className="text-[14px]">
            {list.map((l) => (
              <li key={l.title}>
                <a href={`#/materias/${id}/${l.id}`} aria-current={l.id === n ? 'page' : undefined} className={`flex gap-2 py-1.5 hover:text-ink ${l.id === n ? 'text-ink font-medium' : 'text-ink-2'}`}>
                  {isDone(study, 'aula', `${id}:${l.id}`) ? <Check aria-label="Terminada" className="w-4 h-4 mt-0.5 text-ok-ink shrink-0" /> : <Circle aria-hidden className="w-4 h-4 mt-0.5 text-ink-3 shrink-0" />}
                  {l.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </aside>
    </div>
  );
}
