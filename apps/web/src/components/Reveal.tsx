import { useEffect, useRef, type ReactNode } from 'react';

/** Aparece quando entra na tela, uma vez só. `from` diz de que lado chega. */
export function Reveal({ from = 'below', delay = 0, className = '', children }: { from?: 'below' | 'left' | 'right'; delay?: number; className?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = box.current!;
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        watch.disconnect();
        el.dataset.shown = '';
      },
      { rootMargin: '0px 0px -14% 0px' },
    );
    // Vigia o lugar, que não se mexe; quem entra é o conteúdo
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return (
    <div ref={box} className={`reveal-place ${className}`}>
      <div className={`reveal reveal-${from}`} style={delay ? { transitionDelay: `${delay}ms` } : undefined}>
        {children}
      </div>
    </div>
  );
}
