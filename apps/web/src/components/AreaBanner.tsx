import type { ReactNode } from 'react';

/** Abre uma área com a arte dela ao fundo. */
export function AreaBanner({ art, title, children, side }: { art: string; title: ReactNode; children?: ReactNode; side?: ReactNode }) {
  return (
    <header className="art-card art-banner mb-7 min-h-[176px] sm:min-h-[208px] p-6 sm:p-8 flex flex-col justify-center items-start">
      <img src={art} alt="" draggable={false} />
      <h1 className="text-[30px] sm:text-[38px] leading-[1.08] font-bold tracking-tight">{title}</h1>
      {children && <p className="mt-2 max-w-[52ch] text-[15px] leading-relaxed text-[#b9c9dc]">{children}</p>}
      {side && <div className="mt-4">{side}</div>}
    </header>
  );
}
