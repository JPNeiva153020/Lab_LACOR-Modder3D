import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ART } from '../art/index.js';
import { liveTopics } from '../guide/live.js';
import { useGuideContext } from '../guide/useGuideContext.js';
import { useGuideStore } from '../guide/useGuideStore.js';
import { useUiStore } from '../store/useUiStore.js';

/** O robô no canto da bancada: quando vê algo que merece atenção, oferece a pergunta pronta. */
export function GuideButton() {
  const context = useGuideContext(1500);
  const asked = useGuideStore((s) => s.asked);
  const { ask, skip } = useGuideStore.getState();
  const [quiet, setQuiet] = useState(false);
  const topic = liveTopics(context)
    .filter((t) => !asked.has(t.id))
    .sort((a, b) => (b.when?.(context) ?? 0) - (a.when?.(context) ?? 0))[0];
  // Uma oferta por vez: dispensou, ele espera a próxima novidade
  useEffect(() => setQuiet(false), [context]);
  const open = () => useUiStore.getState().setAiOpen(true);
  return (
    <div data-testid="guide-float" className="no-print absolute z-20 left-1/2 max-[900px]:left-3 bottom-12 -translate-x-1/2 max-[900px]:translate-x-0 flex items-end gap-1.5 max-w-[min(420px,calc(100%-24px))] pointer-events-none">
      <button type="button" data-testid="guide-open" aria-label="Falar com um assistente" title="Falar com um assistente" onClick={open} className="pointer-events-auto w-12 h-12 shrink-0 rounded-full bg-panel border border-line shadow-lg hover:border-accent overflow-hidden">
        <img src={ART.robo} alt="" className="w-full h-full object-cover" />
      </button>
      {topic && !quiet && (
        <div key={topic.id} className="guide-pop pointer-events-auto flex items-start rounded-xl rounded-bl-none bg-panel border border-line shadow-lg text-[12.5px]">
          <button
            type="button"
            data-testid="guide-offer"
            onClick={() => {
              ask(topic, context);
              open();
            }}
            className="text-left px-3 py-2 leading-snug text-ink hover:text-accent-ink break-words min-w-0"
          >
            {topic.ask}
          </button>
          <button
            type="button"
            data-testid="guide-dismiss"
            aria-label="Agora não"
            title="Agora não"
            onClick={() => {
              skip(topic.id);
              setQuiet(true);
            }}
            className="w-8 h-8 shrink-0 grid place-items-center text-ink-2 hover:text-ink"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
