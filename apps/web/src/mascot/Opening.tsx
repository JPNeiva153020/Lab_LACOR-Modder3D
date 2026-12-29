import { useEffect, useRef, useState } from 'react';
import { Logo } from '../components/Logo.js';
import { holdStage, openingDone, wantsOpening } from './gate.js';
import type { Framing, Stage } from './stage.js';

/** Internet lenta não segura ninguém: passou disto, a pessoa entra sem abertura. */
const PATIENCE_MS = 6000;
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Onde o robô vai ficar na tela que está por baixo, medido na tela inteira. */
function destination(): Framing | null {
  const place = document.querySelector<HTMLElement>('[data-mascot]');
  const r = place?.getBoundingClientRect();
  if (!place || !r?.height) return null;
  const { x, y, far } = JSON.parse(place.dataset.mascot!) as Framing;
  return {
    x: (2 * (r.left + (r.width * (1 + x)) / 2)) / innerWidth - 1,
    y: (2 * (r.top + (r.height * (1 + y)) / 2)) / innerHeight - 1,
    far: (far * innerHeight) / r.height,
  };
}

/** Abertura: o logo acende, o O vira portal, o robô sai e dá tchau. */
export function Opening() {
  const [step, setStep] = useState<'load' | 'play' | 'leave' | 'gone'>(() => {
    if (!wantsOpening()) return 'gone';
    holdStage();
    return 'load';
  });
  const box = useRef<HTMLDivElement | null>(null);
  const stage = useRef<Stage | null>(null);
  const over = useRef(step === 'gone');

  const finish = () => {
    if (over.current) return;
    over.current = true;
    stage.current?.skip();
    if (box.current) stage.current?.unmount(box.current);
    openingDone();
    setStep('gone');
  };

  useEffect(() => {
    if (over.current) return;
    const page = async () => {
      // A tela de baixo é montada antes, para não disputar com a animação
      for (let i = 0; i < 25 && !document.querySelector('[data-mascot]'); i++) await wait(100);
      await wait(120);
    };
    const late = setTimeout(finish, PATIENCE_MS);
    void (async () => {
      const [s] = await Promise.all([import('./stage.js').then((m) => m.mascotStage()), page()]);
      if (over.current || !box.current) return;
      clearTimeout(late);
      stage.current = s;
      s.mount(box.current, { x: 0, y: 0, far: innerWidth < innerHeight ? 9.6 : 7.4 });
      setStep('play');
      await s.opening(() => {
        const to = destination();
        if (to) s.glide(to);
        setStep('leave');
      });
      finish();
    })().catch(finish);
    const onKey = (e: KeyboardEvent) => {
      // Depois da abertura, o teclado é da página
      if (!over.current && ['Escape', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        finish();
      }
    };
    addEventListener('keydown', onKey);
    return () => {
      clearTimeout(late);
      removeEventListener('keydown', onKey);
    };
    // Roda uma vez só
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (step === 'gone') return null;
  return (
    <div data-testid="opening" data-step={step} role="status" aria-label="Abrindo o Lab LACOR Modder3D" onClick={finish} className="opening fixed inset-0 z-[100] overflow-hidden">
      <div className="opening-back absolute inset-0" />
      {step === 'load' && (
        <div className="splash absolute inset-0">
          <Logo />
          <i />
        </div>
      )}
      <div ref={box} className="absolute inset-0" />
      {step === 'play' && (
        <button type="button" data-testid="opening-skip" className="absolute right-5 bottom-5 min-h-11 px-5 rounded-full border border-white/20 bg-white/5 text-[13px] text-white/80 hover:text-white hover:bg-white/10">
          Pular abertura
        </button>
      )}
    </div>
  );
}
