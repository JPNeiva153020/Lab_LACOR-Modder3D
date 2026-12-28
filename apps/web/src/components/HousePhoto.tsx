import { useEffect, useRef, useState } from 'react';

/** Foto de um projeto de cenário. Só é desenhada quando chega perto da tela. */
export function HousePhoto({ id, className }: { id: string; className: string }) {
  const [src, setSrc] = useState<string>();
  const box = useRef<HTMLSpanElement | null>(null);
  useEffect(() => {
    let alive = true;
    const watch = new IntersectionObserver(
      (seen) => {
        if (!seen.some((s) => s.isIntersecting)) return;
        watch.disconnect();
        void import('../challenges/houseThumbs.js').then((m) => m.houseThumb(id)).then((url) => alive && setSrc(url));
      },
      { rootMargin: '600px' },
    );
    watch.observe(box.current!);
    return () => {
      alive = false;
      watch.disconnect();
    };
  }, [id]);
  return (
    <span ref={box} className={`block bg-raised overflow-hidden ${className}`}>
      {src && <img src={src} alt="" draggable={false} className="w-full h-full object-cover" />}
    </span>
  );
}
