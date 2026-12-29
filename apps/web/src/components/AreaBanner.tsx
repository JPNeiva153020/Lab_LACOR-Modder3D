import type { ReactNode } from 'react';

/** Abre uma área: título, uma frase e, onde ajuda, uma cena do laboratório sem moldura. */
export function AreaBanner({ art, title, children, side }: { art?: string; title: ReactNode; children?: ReactNode; side?: ReactNode }) {
  return (
    <header className={`mb-7 flex items-center gap-8 ${art ? 'sm:min-h-[190px]' : 'pt-1'}`}>
      <div className="flex-1 min-w-0">
        <h1 className="text-[32px] sm:text-[42px] leading-[1.06] font-bold tracking-tight">{title}</h1>
        {children && <p className="mt-3 max-w-[56ch] text-[15px] sm:text-[16px] leading-relaxed text-ink-2">{children}</p>}
        {side && <div className="mt-4">{side}</div>}
      </div>
      {art && <img src={art} alt="" draggable={false} className="max-sm:hidden w-[min(34%,300px)] max-h-[210px] object-contain shrink-0" />}
    </header>
  );
}
