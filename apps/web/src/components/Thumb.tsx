import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { ThumbCircuit } from '../scene/thumbnails.js';

interface ThumbProps {
  /** Muda quando o desenho deve ser refeito. */
  cacheKey: string;
  load: () => ThumbCircuit | null | Promise<ThumbCircuit | null>;
  width: number;
  height: number;
  className?: string;
  /** Aparece enquanto a imagem não existe ou quando o circuito está vazio. */
  fallback: ReactNode;
}

/** Miniatura 3D, desenhada só quando entra na tela. */
export function Thumb({ cacheKey, load, width, height, className = '', fallback }: ThumbProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const loadRef = useRef(load);
  loadRef.current = load;
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let alive = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        void import('../scene/thumbnails.js')
          .then((m) => m.circuitThumb(cacheKey, () => loadRef.current(), width * 2, height * 2))
          .then((url) => alive && setSrc(url));
      },
      { rootMargin: '120px' },
    );
    observer.observe(el);
    return () => {
      alive = false;
      observer.disconnect();
    };
  }, [cacheKey, width, height]);

  return (
    <span ref={ref} aria-hidden className={`grid place-items-center shrink-0 ${className}`} style={{ height }}>
      {src ? <img src={src} alt="" width={width} height={height} draggable={false} /> : fallback}
    </span>
  );
}
