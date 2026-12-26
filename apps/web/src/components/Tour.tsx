import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PROJECT_TEMPLATES, buildProjectFromTemplate } from '../project/templates.js';
import { TOUR_STEPS } from '../project/tourSteps.js';
import { useProjectStore } from '../project/useProjectStore.js';
import { useLabStore } from '../store/useLabStore.js';
import { useUiStore } from '../store/useUiStore.js';

const SEEN_KEY = 'lacor_tour_seen';
const LABEL = 'o tutorial';
const PLAIN = 'min-h-9 px-3 rounded bg-raised hover:bg-raised/70 disabled:opacity-60';
const PRIMARY = 'min-h-9 px-4 rounded bg-accent-solid text-white font-medium disabled:opacity-60';
const GAP = 12;

const wasSeen = () => {
  try {
    return localStorage.getItem(SEEN_KEY) !== null;
  } catch {
    return true;
  }
};
const markSeen = () => {
  try {
    localStorage.setItem(SEEN_KEY, '1');
  } catch {
    // Sem armazenamento, o convite volta na próxima visita.
  }
};

/** Convite na primeira visita. Quem não quer, pula e não vê mais. */
export function TourInvite() {
  const [skipped, setSkipped] = useState(false);
  const tourOpen = useUiStore((s) => s.tourStep !== null);
  if (skipped || tourOpen || wasSeen()) return null;
  return (
    <section data-testid="tour-invite" className="mt-6 p-4 rounded-md bg-panel flex flex-wrap items-center gap-3 text-[13px]">
      <p className="flex-1 min-w-[220px]">
        <strong className="block font-medium text-[14px]">Primeira vez aqui?</strong>
        Veja em dois minutos como montar, programar e testar um robô.
      </p>
      <button type="button" className={PRIMARY} onClick={() => useUiStore.getState().setTourStep(0)}>
        Ver o tutorial
      </button>
      <button
        type="button"
        className={PLAIN}
        onClick={() => {
          markSeen();
          setSkipped(true);
        }}
      >
        Pular
      </button>
    </section>
  );
}

/** Deixa na tela o que o passo mostra. O projeto de exemplo é aberto só para olhar: nada é salvo. */
async function prepare(step: number): Promise<void> {
  const { studio } = TOUR_STEPS[step];
  const project = useProjectStore.getState();
  if (!studio) {
    if (project.viewing === LABEL) project.closeViewed();
    else if (!project.homeOpen) await project.openHome();
    return;
  }
  if (project.viewing !== LABEL) {
    const template = PROJECT_TEMPLATES.find((t) => t.id === 'line-follower');
    if (!template) throw new Error('Modelo do tutorial ausente.');
    await project.viewProject(
      await buildProjectFromTemplate(template, { projectId: `prj_${crypto.randomUUID()}`, now: new Date().toISOString() }),
      LABEL,
    );
  }
  useLabStore.getState().setWorkspaceTab(studio);
}

export function Tour({ step }: { step: number }) {
  const { title, text, target } = TOUR_STEPS[step];
  const [box, setBox] = useState<DOMRect | null>(null);
  const [size, setSize] = useState({ w: 320, h: 180 });
  const card = useRef<HTMLDivElement | null>(null);
  const go = useUiStore.getState().setTourStep;
  const close = () => {
    markSeen();
    go(null);
    const project = useProjectStore.getState();
    if (project.viewing === LABEL) project.closeViewed();
  };

  useEffect(() => {
    let alive = true;
    let scrolled = false;
    setBox(null);
    const place = () => {
      const el = target ? document.querySelector(target) : null;
      if (!alive) return;
      if (el && !scrolled) {
        // No alto, sobra lugar para o cartão embaixo.
        el.scrollIntoView({ block: 'start', inline: 'nearest' });
        scrolled = true;
      }
      const next = el?.getBoundingClientRect() ?? null;
      setBox((prev) => (prev && next && prev.x === next.x && prev.y === next.y && prev.width === next.width ? prev : next));
    };
    void prepare(step)
      .catch(() => undefined)
      .then(() => {
        place();
        if (alive) card.current?.focus();
      });
    // Os estúdios abrem aos poucos; o destaque acompanha o alvo.
    const timer = setInterval(place, 200);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [step, target]);

  useLayoutEffect(() => {
    const r = card.current?.getBoundingClientRect();
    if (r) setSize((s) => (s.w === r.width && s.h === r.height ? s : { w: r.width, h: r.height }));
  }, [step, box]);

  const clamp = (v: number, max: number) => Math.max(GAP, Math.min(v, max - GAP));
  const visible = box && box.width > 0 ? box : null;
  const above = visible ? visible.bottom + GAP + size.h > innerHeight && visible.top > size.h + GAP : false;
  const position = visible
    ? {
        left: clamp(visible.left + visible.width / 2 - size.w / 2, innerWidth - size.w),
        top: clamp(above ? visible.top - GAP - size.h : visible.bottom + GAP, innerHeight - size.h),
      }
    : { left: (innerWidth - size.w) / 2, top: (innerHeight - size.h) / 2 };
  const last = step === TOUR_STEPS.length - 1;

  return (
    <div className={`fixed inset-0 z-[60] ${visible ? '' : 'bg-black/60'}`} data-testid="tour">
      {visible && (
        <div
          aria-hidden
          className="absolute rounded-md ring-2 ring-accent"
          style={{
            left: visible.left - 4,
            top: visible.top - 4,
            width: visible.width + 8,
            height: visible.height + 8,
            boxShadow: '0 0 0 200vmax rgb(0 0 0 / 0.6)',
          }}
        />
      )}
      <div
        ref={card}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        aria-describedby="tour-text"
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Escape') close();
          if (e.key === 'ArrowRight' && !last) go(step + 1);
          if (e.key === 'ArrowLeft' && step > 0) go(step - 1);
          if (e.key === 'Tab') {
            // O resto da tela está coberto: o foco circula só no cartão.
            const buttons = [...e.currentTarget.querySelectorAll('button')];
            const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
            e.preventDefault();
            buttons.at((at + (e.shiftKey ? -1 : 1)) % buttons.length)?.focus();
          }
        }}
        style={position}
        className="absolute w-[320px] max-w-[calc(100vw-24px)] p-4 rounded-lg bg-panel border border-line text-[13px] space-y-3 focus:outline-none"
      >
        <h2 id="tour-title" className="text-[14px] font-medium">
          {title}
        </h2>
        <p id="tour-text">{text}</p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-auto text-ink-2 tabular-nums whitespace-nowrap">
            {step + 1} de {TOUR_STEPS.length}
          </span>
          {!last && (
            <button type="button" data-testid="tour-skip" className="min-h-9 px-2 rounded text-ink-2 hover:text-ink" onClick={close}>
              Pular
            </button>
          )}
          {step > 0 && (
            <button type="button" className={PLAIN} onClick={() => go(step - 1)}>
              Voltar
            </button>
          )}
          <button type="button" data-testid="tour-next" className={PRIMARY} onClick={() => (last ? close() : go(step + 1))}>
            {last ? 'Começar' : 'Avançar'}
          </button>
        </div>
      </div>
    </div>
  );
}
