import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { question } from '../bank/index.js';
import { today } from '../data.js';
import { GAPS, addDays, cardsOf, dueCards } from '../review.js';
import { answer, kept, useStudyStore } from '../store.js';
import { CARD, PLAIN, PRIMARY, Title } from '../ui.js';
import { QuestionCard } from './QuestionCard.js';

const NAMES = ['Nova', '2ª vez', '3ª vez', '4ª vez', '5ª vez', 'Firme'];
const inDays = (n: number) => (n === 1 ? 'amanhã' : `em ${n} dias`);
const LIMIT = 30;

export function ReviewPage() {
  const vault = useStudyStore((s) => s.vault);
  const now = today();
  // A fila fica parada durante a revisão, mesmo com os cartões mudando de data
  const [queue, setQueue] = useState<string[] | null>(null);
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [hits, setHits] = useState(0);
  const cards = useMemo(() => cardsOf(vault).filter((c) => question(c.id)), [vault]);
  const due = useMemo(() => dueCards(vault, now).filter((c) => question(c.id)), [vault, now]);
  const begin = () => {
    setQueue(due.slice(0, LIMIT).map((c) => c.id));
    setAt(0);
    setHits(0);
    setPicked(null);
  };

  const id = queue?.[at];
  const q = id ? question(id) : null;
  if (queue && q) {
    const card = kept<[number, string]>(vault, `card:${q.id}`);
    return (
      <>
        <Title side={<span className="text-[14px] text-ink-2 tabular-nums">{hits} certas</span>}>Revisão do dia</Title>
        <div className={CARD}>
          <QuestionCard
            key={q.id}
            q={q}
            picked={picked}
            reveal={picked !== null}
            number={`${at + 1} de ${queue.length}`}
            onPick={(i) => {
              if (picked !== null) return;
              setPicked(i);
              const hit = i === q.right;
              setHits(hits + Number(hit));
              answer(q, hit);
            }}
          />
          {picked !== null && (
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <button type="button" autoFocus className={PRIMARY} data-testid="review-next" onClick={() => (setPicked(null), setAt(at + 1))}>
                Próxima
                <ArrowRight className="w-4 h-4" />
              </button>
              {card && <span className="text-[14px] text-ink-2">Esta volta {inDays(Math.max(1, Math.round((Date.parse(card[1]) - Date.parse(now)) / 86_400_000)))}.</span>}
            </div>
          )}
        </div>
      </>
    );
  }
  const week = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(now, i + 1);
    return [new Date(`${day}T12:00:00Z`).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', timeZone: 'UTC' }), cards.filter((c) => c.due === day).length] as const;
  });
  return (
    <>
      <Title lead="As questões das aulas que você terminou, e as que errou, voltam um pouco antes de você esquecer. Quem acerta vê a questão cada vez mais espaçada.">Revisão do dia</Title>
      <section className={CARD}>
        {queue && at > 0 && <p className="mb-3 text-[15px]">Você acertou {hits} de {queue.length} nesta revisão. As erradas voltam amanhã.</p>}
        {due.length ? (
          <>
            <p className="text-[20px] font-medium">
              {due.length} {due.length === 1 ? 'questão' : 'questões'} para hoje
            </p>
            <p className="mt-1 mb-4 text-[15px] text-ink-2">{due.length > LIMIT ? `Vão ${LIMIT} por vez, das mais atrasadas para as mais novas.` : `Cerca de ${Math.max(1, Math.round(due.length * 0.75))} min.`}</p>
            <button type="button" className={PRIMARY} data-testid="review-go" onClick={begin}>
              Começar a revisão
            </button>
          </>
        ) : cards.length ? (
          <p className="text-[17px]">Nada para hoje. A próxima questão volta em {new Date(`${cards.map((c) => c.due).sort()[0]}T12:00:00Z`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: 'UTC' })}.</p>
        ) : (
          <>
            <p className="text-[17px] mb-4">Sua revisão ainda está vazia. Responda a conferência no fim de uma aula, e as questões dela voltam aqui no dia seguinte.</p>
            <a href="#/materias" className={PLAIN}>
              Escolher uma aula
            </a>
          </>
        )}
      </section>
      {cards.length > 0 && (
        <div className="mt-5 grid lg:grid-cols-2 gap-5">
          <section className={CARD} aria-labelledby="fila">
            <h2 id="fila" className="text-[17px] font-medium mb-3">
              Próximos dias
            </h2>
            <ul className="grid grid-cols-7 gap-1 text-center">
              {week.map(([name, n]) => (
                <li key={name}>
                  <span className={`block text-[20px] tabular-nums ${n ? 'font-medium' : 'text-ink-3'}`}>{n}</span>
                  <span className="block text-[12px] text-ink-2">{name.replace('.', '')}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className={CARD} aria-labelledby="memoria">
            <h2 id="memoria" className="text-[17px] font-medium mb-3">
              O quanto está firme
            </h2>
            <ul className="space-y-1.5 text-[14px]">
              {NAMES.map((name, box) => {
                const n = cards.filter((c) => c.box === box).length;
                return (
                  <li key={name} className="grid grid-cols-[64px_minmax(0,1fr)_36px_92px] items-center gap-3">
                    <span>{name}</span>
                    <span className="h-2 rounded-full bg-raised overflow-hidden" aria-hidden>
                      <span className="block h-full rounded-full bg-accent" style={{ width: `${(n / cards.length) * 100}%` }} />
                    </span>
                    <span className="text-right tabular-nums">{n}</span>
                    <span className="text-[13px] text-ink-2">volta {inDays(GAPS[box])}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      )}
    </>
  );
}
