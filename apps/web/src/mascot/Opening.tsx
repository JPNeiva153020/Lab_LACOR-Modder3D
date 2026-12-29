import { useEffect, useRef, useState } from 'react';
import { Logo } from '../components/Logo.js';
import tallFile from './abertura-celular.mp4';
import wideFile from './abertura.mp4';
import { clip } from './clip.js';
import { holdStage, openingDone, wantsOpening } from './gate.js';

/** Internet lenta não segura ninguém: passou disto sem começar, a pessoa entra sem abertura. */
const PATIENCE_MS = 6000;
/** O vídeo tem 7,3 s. Se engasgar no meio, também não segura. */
const LONGEST_MS = 12_000;
const LEAVE_MS = 700;
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Abertura: o logo acende, o O vira portal, o robô chega e dá tchau. */
export function Opening() {
  const [step, setStep] = useState<'load' | 'play' | 'leave' | 'gone'>(() => {
    if (!wantsOpening()) return 'gone';
    holdStage();
    return 'load';
  });
  const [tall] = useState(() => innerWidth < innerHeight);
  const video = useRef<HTMLVideoElement | null>(null);
  const over = useRef(step === 'gone');
  const limit = useRef<ReturnType<typeof setTimeout>>(undefined);

  const finish = () => {
    if (over.current) return;
    over.current = true;
    clearTimeout(limit.current);
    openingDone();
    setStep('gone');
  };

  useEffect(() => {
    if (over.current) return;
    limit.current = setTimeout(finish, PATIENCE_MS);
    void (async () => {
      const page = async () => {
        // A tela de baixo é montada antes, para não disputar com a animação
        for (let i = 0; i < 25 && !document.querySelector('[data-mascot]'); i++) await wait(100);
      };
      const [url] = await Promise.all([clip(tall ? tallFile : wideFile), page()]);
      if (over.current || !video.current) return;
      if (video.current.src !== url) video.current.src = url;
      await video.current.play();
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
      clearTimeout(limit.current);
      removeEventListener('keydown', onKey);
    };
    // Roda uma vez só
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (step === 'gone') return null;
  return (
    <div data-testid="opening" data-step={step} role="status" aria-label="Abrindo o Lab LACOR Modder3D" onClick={finish} className="opening fixed inset-0 z-[100] overflow-hidden">
      <video
        ref={video}
        data-tall={tall}
        muted
        playsInline
        onPlaying={() => {
          if (step !== 'load') return;
          clearTimeout(limit.current);
          limit.current = setTimeout(finish, LONGEST_MS);
          setStep('play');
        }}
        onEnded={() => {
          if (over.current) return;
          setStep('leave');
          clearTimeout(limit.current);
          limit.current = setTimeout(finish, LEAVE_MS);
        }}
        onError={finish}
      />
      {step === 'load' && (
        <div className="splash absolute inset-0">
          <Logo />
          <i />
        </div>
      )}
      {step === 'play' && (
        <button type="button" data-testid="opening-skip" className="absolute right-5 bottom-5 min-h-11 px-5 rounded-full border border-white/20 bg-black/40 text-[13px] text-white/80 hover:text-white hover:bg-black/60">
          Pular abertura
        </button>
      )}
    </div>
  );
}
