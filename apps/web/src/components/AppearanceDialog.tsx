import { replayOpening } from '../mascot/gate.js';
import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { ACCENTS, DEFAULT_PREFS, MOTIONS, THEMES, usePrefs, type Prefs } from '../store/prefs.js';
import { qualityMode, setQualityMode, type QualityMode } from '../scene/quality.js';
import { useUiStore } from '../store/useUiStore.js';

const QUALITY: Record<QualityMode, [name: string, about: string]> = {
  auto: ['Automática', 'Se o computador não acompanhar, a imagem fica menos nítida só enquanto você mexe e volta inteira ao parar.'],
  max: ['Máxima', 'Sempre com toda a nitidez. Para computador com placa de vídeo.'],
  light: ['Leve', 'Menos nitidez o tempo todo, com as mesmas peças e detalhes. Para computador simples.'],
};

const chip = (on: boolean) => `min-h-8 px-3 rounded border ${on ? 'border-accent bg-accent/15 text-accent-ink' : 'border-line bg-raised text-ink'}`;

/** Cores e organização da tela. Vale para este navegador, não vai no projeto. */
export function AppearanceDialog() {
  const prefs = usePrefs();
  const [quality, setQuality] = useState(qualityMode);
  const pickQuality = (mode: QualityMode) => {
    setQualityMode(mode);
    setQuality(mode);
  };
  const close = () => useUiStore.getState().setAppearanceOpen(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const before = document.activeElement;
    rootRef.current?.focus();
    return () => (before instanceof HTMLElement ? before.focus() : undefined);
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 grid place-items-center p-4" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div
        ref={rootRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Aparência"
        data-testid="appearance-dialog"
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Escape') close();
        }}
        className="w-full max-w-[420px] max-h-full overflow-y-auto bg-panel border border-line rounded-lg text-[12px] text-ink focus:outline-none"
      >
        <div className="flex items-center p-3 border-b border-line">
          <h2 className="text-[14px] font-medium mr-auto">Aparência</h2>
          <button type="button" aria-label="Fechar" onClick={close} className="w-8 h-8 grid place-items-center rounded hover:bg-raised">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-3 space-y-4">
          <fieldset>
            <legend className="mb-1.5 text-ink-2">Tema</legend>
            <div className="flex flex-wrap gap-1.5">
              {(Object.entries(THEMES) as Array<[Prefs['theme'], string]>).map(([id, name]) => (
                <button key={id} type="button" data-testid={`theme-${id}`} aria-pressed={prefs.theme === id} onClick={() => prefs.set({ theme: id })} className={chip(prefs.theme === id)}>
                  {name}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-ink-2">As cenas 3D e os editores de código continuam escuros nos dois temas.</p>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-ink-2">Cor de destaque</legend>
            <div className="flex flex-wrap gap-1.5">
              {(Object.entries(ACCENTS) as Array<[Prefs['accent'], string]>).map(([id, name]) => (
                <button key={id} type="button" data-testid={`accent-${id}`} aria-pressed={prefs.accent === id} onClick={() => prefs.set({ accent: id })} className={`${chip(prefs.accent === id)} flex items-center gap-1.5`}>
                  <span data-accent={id} className="w-3 h-3 rounded-full bg-accent" />
                  {name}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-ink-2">Animações</legend>
            <div className="flex flex-wrap gap-1.5">
              {(Object.entries(MOTIONS) as Array<[Prefs['motion'], string]>).map(([id, name]) => (
                <button key={id} type="button" data-testid={`motion-${id}`} aria-pressed={prefs.motion === id} onClick={() => prefs.set({ motion: id })} className={chip(prefs.motion === id)}>
                  {name}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-ink-2">Editor na aba EV3 e SPIKE</legend>
            <div className="flex gap-1.5">
              {([['left', 'À esquerda'], ['right', 'À direita']] as const).map(([id, name]) => (
                <button key={id} type="button" data-testid={`code-${id}`} aria-pressed={prefs.codeSide === id} onClick={() => prefs.set({ codeSide: id })} className={chip(prefs.codeSide === id)}>
                  {name}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-ink-2">Arraste a divisa entre o editor e a cena para mudar a largura.</p>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-ink-2">Ícone dos assistentes na barra de cima</legend>
            <div className="flex gap-1.5">
              {([[true, 'Manter'], [false, 'Tirar']] as const).map(([on, name]) => (
                <button key={name} type="button" data-testid={`assistant-${on ? 'on' : 'off'}`} aria-pressed={prefs.assistant === on} onClick={() => prefs.set({ assistant: on })} className={chip(prefs.assistant === on)}>
                  {name}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-ink-2">Sem o ícone, você ainda os chama pela busca: Ctrl+K e “Assistentes”.</p>
          </fieldset>
          <fieldset>
            <legend className="mb-1.5 text-ink-2">Imagem 3D neste computador</legend>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(QUALITY) as QualityMode[]).map((id) => (
                <button key={id} type="button" data-testid={`quality-${id}`} aria-pressed={quality === id} onClick={() => pickQuality(id)} className={chip(quality === id)}>
                  {QUALITY[id][0]}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-ink-2">{QUALITY[quality][1]}</p>
          </fieldset>
          <button type="button" data-testid="replay-opening" onClick={replayOpening} className="min-h-8 px-3 mr-2 rounded bg-raised hover:bg-raised/70">
            Ver a abertura de novo
          </button>
          <button
            type="button"
            data-testid="appearance-reset"
            onClick={() => {
              prefs.set(DEFAULT_PREFS);
              pickQuality('auto');
            }}
            className="min-h-8 px-3 rounded bg-raised hover:bg-raised/70">
            Voltar ao padrão
          </button>
        </div>
      </div>
    </div>
  );
}
