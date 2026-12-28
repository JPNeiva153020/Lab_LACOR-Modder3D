import { useMemo, useState, type ReactNode } from 'react';
import { Check, RotateCcw, X } from 'lucide-react';
import { hash, rng } from '../bank/index.js';
import type { Block } from '../lessons/parse.js';
import { PLAIN, PRIMARY } from '../ui.js';
import { Inline } from './LessonPage.js';

type Of<K> = Extract<Block, { kind: K }>;
type Say = { ok: boolean; text: string } | null;

function Frame({ title, how, say, children }: { title: string; how: string; say: Say; children: ReactNode }) {
  return (
    <section className="rounded-lg bg-panel p-5" aria-label={title} data-testid="activity">
      <h3 className="text-[17px] font-medium">{title}</h3>
      <p className="mt-0.5 mb-4 text-[14px] text-ink-2">{how}</p>
      {children}
      <p role="status" className={`mt-3 min-h-[1.5em] text-[15px] flex items-start gap-2 ${say?.ok ? 'text-ok-ink' : 'text-ink'}`}>
        {say?.ok && <Check aria-hidden className="w-5 h-5 shrink-0" />}
        {say?.text}
      </p>
    </section>
  );
}
const Again = ({ onClick }: { onClick: () => void }) => (
  <button type="button" className={PLAIN} onClick={onClick}>
    <RotateCcw className="w-4 h-4" />
    Refazer
  </button>
);
/** Embaralhado sempre igual para a mesma atividade, e nunca já na ordem certa. */
function mix<T>(list: T[], key: string): T[] {
  for (let i = 0; i < 9; i++) {
    const out = rng(hash(key) + i).shuffle(list);
    if (out.some((x, k) => x !== list[k])) return out;
  }
  return [...list].reverse();
}
const MONO = 'font-mono-tech text-[14px] whitespace-pre-wrap break-words';

function Order({ title, lines, lang }: Of<'order'>) {
  const pool = useMemo(() => mix(lines.map((_, i) => i), title), [lines, title]);
  const [put, setPut] = useState<number[]>([]);
  const [say, setSay] = useState<Say>(null);
  const code = lang !== 'texto';
  const row = `w-full text-left rounded-md px-3 py-2 min-h-10 ${code ? MONO : 'text-[15px]'}`;
  const check = () => {
    const bad = put.findIndex((id, i) => lines[id] !== lines[i]);
    setSay(bad < 0 ? { ok: true, text: 'Certo, tudo na ordem.' } : { ok: false, text: `As ${bad} primeiras estão certas. Reveja a posição ${bad + 1}.`.replace('As 0 primeiras estão certas. ', '').replace('As 1 primeiras estão certas', 'A primeira está certa') });
  };
  return (
    <Frame title={title} how="Toque nas linhas de baixo na ordem certa. Toque em uma já colocada para tirar." say={say}>
      <ol className="space-y-1.5 rounded-md bg-input p-2 min-h-[52px]" aria-label="Sua ordem">
        {put.map((id, i) => (
          <li key={id} className="flex items-stretch gap-2">
            <span className="w-6 self-center text-right text-[13px] text-ink-2 tabular-nums">{i + 1}</span>
            <button type="button" className={`${row} ${say?.ok ? 'bg-ok/12' : 'bg-raised'}`} disabled={say?.ok} onClick={() => (setPut(put.filter((x) => x !== id)), setSay(null))}>
              {lines[id]}
            </button>
          </li>
        ))}
        {!put.length && <li className="px-2 py-2 text-[14px] text-ink-2">Vazio. Comece pela primeira linha.</li>}
      </ol>
      <ul className="mt-3 space-y-1.5" aria-label="Linhas para usar">
        {pool
          .filter((id) => !put.includes(id))
          .map((id) => (
            <li key={id}>
              <button type="button" className={`${row} border border-line hover:bg-raised`} onClick={() => (setPut([...put, id]), setSay(null))}>
                {code ? lines[id].trimStart() : lines[id]}
              </button>
            </li>
          ))}
      </ul>
      <div className="mt-4 flex gap-2">
        {put.length === lines.length && !say?.ok && (
          <button type="button" className={PRIMARY} onClick={check}>
            Conferir
          </button>
        )}
        {put.length > 0 && <Again onClick={() => (setPut([]), setSay(null))} />}
      </div>
    </Frame>
  );
}

const plain = (s: string) => s.trim().replace(/\s+/g, ' ').replace(/[“”]/g, '"').toLowerCase();
function Fill({ title, text, lang }: Of<'fill'>) {
  const parts = useMemo(() => text.split(/\{\{(.+?)\}\}/), [text]);
  const gaps = parts.filter((_, i) => i % 2).map((g) => g.split('|'));
  const [given, setGiven] = useState<string[]>(() => gaps.map(() => ''));
  const [seen, setSeen] = useState(false);
  const right = given.map((g, i) => gaps[i].some((a) => plain(a) === plain(g)));
  const hits = right.filter(Boolean).length;
  const all = hits === gaps.length;
  return (
    <Frame title={title} how="Escreva o que falta em cada espaço." say={!seen ? null : all ? { ok: true, text: 'Tudo certo.' } : { ok: false, text: `${hits} de ${gaps.length} certas. Tente de novo nas marcadas, ou veja as respostas.` }}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSeen(true);
        }}
      >
        <div className={`rounded-md p-4 overflow-x-auto ${lang === 'texto' ? 'bg-input text-[16px] leading-[2.2] whitespace-pre-wrap' : 'bg-[#111317] text-[#c9d1d9] font-mono-tech text-[14px] leading-[2.2] whitespace-pre'}`}>
          {parts.map((p, i) =>
            i % 2 === 0 ? (
              p
            ) : (
              <input
                key={i}
                value={given[(i - 1) / 2]}
                aria-label={`Espaço ${(i + 1) / 2}`}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                onChange={(e) => (setSeen(false), setGiven(given.map((g, k) => (k === (i - 1) / 2 ? e.target.value : g))))}
                style={{ width: `${Math.max(4, ...gaps[(i - 1) / 2].map((a) => a.length)) + 2}ch` }}
                className={`mx-0.5 h-8 max-w-full px-2 rounded border-2 font-mono-tech text-[14px] bg-raised text-ink ${seen ? (right[(i - 1) / 2] ? 'border-ok' : 'border-danger') : 'border-line'}`}
              />
            ),
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="submit" className={PRIMARY} disabled={given.some((g) => !g.trim())}>
            Conferir
          </button>
          {seen && !all && (
            <button type="button" className={PLAIN} onClick={() => setGiven(gaps.map((g) => g[0]))}>
              Ver as respostas
            </button>
          )}
        </div>
      </form>
    </Frame>
  );
}

function Match({ title, pairs }: Of<'match'>) {
  const rights = useMemo(() => mix(pairs.map((_, i) => i), title), [pairs, title]);
  const [open, setOpen] = useState<number | null>(null);
  const [done, setDone] = useState<number[]>([]);
  const [miss, setMiss] = useState<{ at: number; count: number }>({ at: -1, count: 0 });
  const over = done.length === pairs.length;
  const say: Say = over ? { ok: true, text: miss.count ? `Todos os pares feitos, com ${miss.count} ${miss.count === 1 ? 'tentativa errada' : 'tentativas erradas'}.` : 'Todos os pares de primeira.' } : miss.at >= 0 ? { ok: false, text: 'Esse não é o par. Tente outro.' } : null;
  const base = 'w-full min-h-11 px-3 py-2 rounded-md border text-left text-[15px] flex items-center gap-2';
  const tag = (i: number) => <span className="w-5 h-5 shrink-0 rounded-full bg-ok text-white text-[12px] grid place-items-center tabular-nums">{done.indexOf(i) + 1}</span>;
  return (
    <Frame title={title} how="Escolha um item da primeira coluna e depois o par dele." say={say}>
      <div className="grid sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3">
        <ul className="space-y-1.5">
          {pairs.map(([left], i) => (
            <li key={left}>
              <button type="button" aria-pressed={open === i} disabled={done.includes(i)} onClick={() => (setOpen(i), setMiss({ ...miss, at: -1 }))} className={`${base} ${done.includes(i) ? 'border-ok bg-ok/12' : open === i ? 'border-accent bg-accent/15' : 'border-line hover:bg-raised'}`}>
                {done.includes(i) && tag(i)}
                <span className="font-medium">
                  <Inline text={left} />
                </span>
              </button>
            </li>
          ))}
        </ul>
        <ul className="space-y-1.5">
          {rights.map((i) => (
            <li key={i}>
              <button
                type="button"
                disabled={done.includes(i) || open === null}
                onClick={() => {
                  if (pairs[open!][1] === pairs[i][1]) {
                    setDone([...done, open!]);
                    setOpen(null);
                    setMiss({ ...miss, at: -1 });
                  } else setMiss({ at: i, count: miss.count + 1 });
                }}
                className={`${base} ${done.includes(i) ? 'border-ok bg-ok/12' : miss.at === i ? 'border-danger bg-danger/12' : 'border-line hover:bg-raised'}`}
              >
                {done.includes(i) && tag(i)}
                <span>
                  <Inline text={pairs[i][1]} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {over && (
        <div className="mt-4">
          <Again onClick={() => (setDone([]), setMiss({ at: -1, count: 0 }))} />
        </div>
      )}
    </Frame>
  );
}

function Sort({ title, groups }: Of<'sort'>) {
  const list = useMemo(() => mix(groups.flatMap(([name, items]) => items.map((text) => ({ text, name }))), title), [groups, title]);
  const [picks, setPicks] = useState<string[]>([]);
  const now = list[picks.length];
  const last = list[picks.length - 1];
  const hits = picks.filter((p, i) => p === list[i].name).length;
  const lastOk = last && picks.at(-1) === last.name;
  const say: Say = !last ? null : !now ? { ok: hits === list.length, text: `Você acertou ${hits} de ${list.length}.` } : { ok: lastOk, text: lastOk ? 'Certo.' : `"${last.text.replaceAll('`', '')}" é ${last.name}.` };
  return (
    <Frame title={title} how={now ? `Onde se encaixa? ${picks.length + 1} de ${list.length}` : 'Veja como ficou.'} say={say}>
      {now ? (
        <>
          <p className="rounded-md bg-input px-4 py-5 text-[18px] text-center min-h-[72px] grid place-items-center">
            <span>
              <Inline text={now.text} />
            </span>
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {groups.map(([name]) => (
              <button key={name} type="button" className={`${PLAIN} flex-1 min-w-[130px]`} onClick={() => setPicks([...picks, name])}>
                {name}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="grid sm:grid-cols-2 gap-4">
            {groups.map(([name]) => (
              <div key={name}>
                <h4 className="text-[14px] font-medium mb-1">{name}</h4>
                <ul className="text-[15px] space-y-1">
                  {list.map((x, i) =>
                    x.name === name ? (
                      <li key={x.text} className="flex gap-2">
                        {picks[i] === name ? <Check aria-label="Acertou" className="w-4 h-4 mt-1 shrink-0 text-ok-ink" /> : <X aria-label="Errou" className="w-4 h-4 mt-1 shrink-0 text-danger-ink" />}
                        <span>
                          <Inline text={x.text} />
                        </span>
                      </li>
                    ) : null,
                  )}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-4">
            <Again onClick={() => setPicks([])} />
          </div>
        </>
      )}
    </Frame>
  );
}

export function Activity({ b }: { b: Of<'order'> | Of<'fill'> | Of<'match'> | Of<'sort'> }) {
  return b.kind === 'order' ? <Order {...b} /> : b.kind === 'fill' ? <Fill {...b} /> : b.kind === 'match' ? <Match {...b} /> : <Sort {...b} />;
}
