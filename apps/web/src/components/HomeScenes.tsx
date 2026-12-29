import { useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { ART } from '../art/index.js';

const SCENES = [
  ['casa', 'Casa', 'O varal molha quando chove. A caixa-d’água transborda.'],
  ['fazenda', 'Fazenda', 'A raposa ronda o galinheiro. A estufa esquenta demais.'],
  ['hospital', 'Hospital', 'O soro está acabando. As vacinas não podem esquentar.'],
  ['cidade', 'Cidade', 'A rua alaga. O trem vem aí e a cancela está aberta.'],
  ['fabrica', 'Fábrica', 'A prensa precisa parar se houver uma mão por perto.'],
] as const;

/** Os cinco cenários no mesmo lugar: a cena fica parada na tela e troca conforme a pessoa rola. */
export function HomeScenes({ onEnter }: { onEnter: () => void }) {
  const track = useRef<HTMLElement | null>(null);
  const [at, setAt] = useState(0);

  /** Quanto dá para rolar com a cena parada na tela. */
  const range = () => {
    const page = track.current!.closest<HTMLElement>('[data-testid="home-page"]')!;
    const start = track.current!.getBoundingClientRect().top - page.getBoundingClientRect().top + page.scrollTop;
    return { page, start, length: track.current!.offsetHeight - page.clientHeight };
  };
  useEffect(() => {
    const { page } = range();
    const read = () => {
      const { start, length } = range();
      const part = Math.floor(((page.scrollTop - start) / Math.max(1, length)) * SCENES.length);
      setAt(Math.max(0, Math.min(SCENES.length - 1, part)));
    };
    read();
    page.addEventListener('scroll', read, { passive: true });
    return () => page.removeEventListener('scroll', read);
  }, []);
  const show = (i: number) => {
    const { page, start, length } = range();
    page.scrollTo({ top: start + (length * (i + 0.5)) / SCENES.length, behavior: 'smooth' });
  };

  const [, name, problem] = SCENES[at];
  return (
    <section ref={track} aria-labelledby="cenarios" data-testid="home-scenes" className="home-track">
      <div className="home-stay flex flex-col py-6 sm:py-8">
        <h2 id="cenarios" className="max-w-[16ch] text-[32px] sm:text-[48px] leading-[1.04] font-bold tracking-tight">
          Resolva um problema de verdade
        </h2>
        <div className="relative flex-1 min-h-0 my-4">
          {SCENES.map(([id], i) => (
            <img key={id} src={ART[id]} alt="" draggable={false} decoding="async" loading="lazy" data-on={i === at || undefined} className="home-scene" />
          ))}
        </div>
        <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
          <p className="flex-1 min-w-[260px]" aria-live="off">
            <span className="block font-display text-[22px] font-bold">{name}</span>
            <span className="block mt-1 min-h-[2.9em] sm:min-h-0 text-[16px] leading-snug text-ink-2">{problem}</span>
          </p>
          <div className="flex items-center" aria-label="Cenários">
            {SCENES.map(([id, label], i) => (
              <button key={id} type="button" aria-label={label} title={label} aria-pressed={i === at} onClick={() => show(i)} className="h-11 px-1 grid place-items-center">
                <span className={`block h-1.5 rounded-full transition-all ${i === at ? 'w-8 bg-accent-solid' : 'w-4 bg-ink-3/50'}`} />
              </button>
            ))}
          </div>
          <button type="button" data-testid="open-scenarios" onClick={onEnter} className="min-h-11 px-5 rounded-full bg-accent-solid hover:bg-accent-solid/85 text-white text-[14px] font-semibold flex items-center gap-2">
            Entrar nos cenários
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
