import { useState } from 'react';
import { ArrowRight, MapPinned } from 'lucide-react';
import { ART } from '../art/index.js';
import { lastScene, rememberScene } from '../challenges/lastScene.js';
import { HomePanel } from './HomePanel.js';

const SCENES = [
  { id: 'casa', name: 'Casa', enter: 'Entrar na casa', problem: 'O varal molha quando chove. A caixa-d’água transborda.' },
  { id: 'fazenda', name: 'Fazenda', enter: 'Entrar na fazenda', problem: 'A raposa ronda o galinheiro. A estufa esquenta demais.' },
  { id: 'hospital', name: 'Hospital', enter: 'Entrar no hospital', problem: 'O soro está acabando. As vacinas não podem esquentar.' },
  { id: 'cidade', name: 'Cidade', enter: 'Entrar na cidade', problem: 'A rua alaga. O trem vem aí e a cancela está aberta.' },
  { id: 'fabrica', name: 'Fábrica', enter: 'Entrar na fábrica', problem: 'A prensa precisa parar se houver uma mão por perto.' },
] as const;

/** Os cinco cenários em quadros: escolher um mostra a cena e o problema de quem vive ali. */
export function HomeScenes({ onEnter }: { onEnter: () => void }) {
  const [at, setAt] = useState(() => Math.max(0, SCENES.findIndex((s) => s.id === lastScene())));
  const { id, name, enter, problem } = SCENES[at];
  return (
    <HomePanel
      id="cenarios"
      icon={MapPinned}
      name="Projetos reais"
      title="Resolva problemas reais em cinco cenários 3D"
      text="Escolha um lugar e ouça o problema de quem vive ali. Você monta o circuito, programa e volta à cena para ver se funcionou."
      layout="below"
    >
      <div className="grid lg:grid-cols-[210px_1fr]">
        <div role="group" aria-label="Escolha o cenário" className="max-lg:border-b lg:border-r border-line p-3 grid grid-cols-5 lg:grid-cols-1 gap-2">
          {SCENES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              data-testid={`pick-${s.id}`}
              aria-pressed={i === at}
              onClick={() => setAt(i)}
              className={`min-w-0 rounded-lg border-2 p-1.5 sm:p-2 flex flex-col items-center gap-1 ${i === at ? 'border-accent bg-accent/10 font-semibold' : 'border-line bg-panel hover:bg-raised text-ink-2'}`}
            >
              <img src={ART[s.id]} alt="" draggable={false} loading="lazy" className="w-full h-9 sm:h-12 object-contain" />
              <span className="text-[12px] sm:text-[14px]">{s.name}</span>
            </button>
          ))}
        </div>
        <div className="min-w-0 flex flex-col">
          <div className="relative h-[230px] sm:h-[400px] lg:h-auto lg:flex-1 lg:min-h-[400px] m-4 sm:m-6">
            {SCENES.map((s, i) => (
              <img key={s.id} src={ART[s.id]} alt="" draggable={false} decoding="async" loading="lazy" data-on={i === at || undefined} className="home-scene" />
            ))}
          </div>
          <div className="border-t border-line p-5 flex flex-wrap items-center gap-x-8 gap-y-4">
            <p className="flex-1 basis-[240px]" aria-live="polite">
              <span className="block text-[17px] font-semibold">{name}</span>
              <span className="block mt-0.5 text-[15px] leading-snug text-ink-2">{problem}</span>
            </p>
            <button
              type="button"
              data-testid="open-scenarios"
              onClick={() => {
                rememberScene(id);
                onEnter();
              }}
              className="min-h-11 px-5 rounded-full bg-accent-solid hover:bg-accent-solid/85 text-white text-[14px] font-semibold flex items-center gap-2"
            >
              {enter}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </HomePanel>
  );
}
