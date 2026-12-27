import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { HOUSE_CHALLENGES } from '../challenges/house.js';
import { useOf } from '../challenges/parts.js';
import { useChallengeProgress } from '../challenges/progress.js';
import { LEVELS, type Level } from '../challenges/types.js';
import { useUiStore } from '../store/useUiStore.js';
import { LANGUAGE_NAMES } from './ChallengeStage.js';

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

function Photo({ id, className }: { id: string; className: string }) {
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    let alive = true;
    void import('../challenges/houseThumbs.js').then((m) => m.houseThumb(id)).then((url) => alive && setSrc(url));
    return () => {
      alive = false;
    };
  }, [id]);
  return <span className={`block bg-raised overflow-hidden ${className}`}>{src && <img src={src} alt="" draggable={false} className="w-full h-full object-cover" />}</span>;
}

/** Vitrine dos projetos de cenário. */
export function ScenariosArea() {
  const done = useChallengeProgress((s) => s.done);
  const [level, setLevel] = useState<Level | null>(null);
  const [search, setSearch] = useState('');
  const { setStage } = useUiStore.getState();
  const words = plain(search).split(/\s+/).filter(Boolean);
  const shown = HOUSE_CHALLENGES.filter((c) => {
    if (level && c.level !== level) return false;
    const text = plain([c.title, c.summary, c.brief, ...c.sensors.map((s) => useOf(s.part).label), ...c.outputs.map((o) => useOf(o.part).label)].join(' '));
    return words.every((w) => text.includes(w));
  });
  const next = HOUSE_CHALLENGES.find((c) => !done.includes(c.id));
  const count = HOUSE_CHALLENGES.filter((c) => done.includes(c.id)).length;

  return (
    <>
      <h1 className="text-[22px] font-semibold tracking-tight">Projetos da casa</h1>
      <p className="mt-1 max-w-[62ch] text-[14px] text-ink-2">
        Um morador conta o problema. Você entra na casa, escolhe a peça e o lugar, monta, programa e volta para ver se funcionou.
      </p>

      {next && (
        <button type="button" data-testid="scenario-next" onClick={() => setStage({ challengeId: next.id, mode: 'plan' })} className="mt-6 w-full rounded-lg overflow-hidden bg-panel hover:bg-raised text-left flex flex-col md:flex-row">
          <Photo key={next.id} id={next.id} className="md:w-[46%] aspect-[2/1] shrink-0" />
          <span className="flex-1 p-5 flex flex-col justify-center">
            <span className="block text-[13px] text-ink-2">{count === 0 ? 'Comece por este' : `${count} de ${HOUSE_CHALLENGES.length} concluídos. Agora:`}</span>
            <span className="block mt-0.5 text-[18px] font-semibold">{next.title}</span>
            <span className="block mt-1 max-w-[56ch] text-[14px] leading-snug text-ink-2">“{next.brief}”</span>
          <span className="mt-4 self-start h-10 px-5 rounded-md bg-accent-solid text-white text-[14px] font-medium grid place-items-center">Entrar na casa</span>
          </span>
        </button>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-2">
        {([null, 'inicial', 'medio', 'dificil'] as const).map((id) => (
          <button key={id ?? 'todos'} type="button" data-testid={`level-${id ?? 'todos'}`} aria-pressed={level === id} onClick={() => setLevel(id)} className={`h-9 px-3.5 rounded-full text-[13px] ${level === id ? 'bg-accent-solid text-white' : 'bg-panel text-ink-2 hover:bg-raised hover:text-ink'}`}>
            {id ? LEVELS[id] : 'Todos'}
          </button>
        ))}
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Procurar projeto" placeholder="Procurar: chuva, servo, gás…" className="h-9 w-full sm:w-60 sm:ml-auto px-3 rounded-md bg-input border border-line text-[13px]" />
      </div>

      <ul className="mt-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {shown.map((c) => (
          <li key={c.id}>
            <button type="button" data-testid={c.id} onClick={() => setStage({ challengeId: c.id, mode: 'plan' })} className="w-full h-full rounded-lg overflow-hidden bg-panel hover:bg-raised text-left flex flex-col">
              <Photo id={c.id} className="w-full aspect-[2/1]" />
              <span className="flex-1 p-4 flex flex-col">
              <span className="text-[15px] font-medium">{c.title}</span>
              <span className="mt-0.5 text-[13px] leading-snug text-ink-2">{c.summary}</span>
              <span className="mt-auto pt-3 text-[12px] text-ink-2 flex items-center gap-1.5">
                {LEVELS[c.level]}, {LANGUAGE_NAMES[c.language.best]}
                {done.includes(c.id) && (
                  <span className="ml-auto flex items-center gap-1 text-ok-ink">
                    <Check className="w-3.5 h-3.5" />
                    Concluído
                  </span>
                )}
              </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {shown.length === 0 && <p className="mt-4 text-[13px] text-ink-2">Nenhum projeto com essa busca. Tente outra palavra ou outro nível.</p>}
      <p className="mt-6 text-[13px] text-ink-2">Alarmes, gás e rede elétrica de verdade precisam de equipamento certificado e de um profissional. Aqui você aprende como eles pensam.</p>
    </>
  );
}
