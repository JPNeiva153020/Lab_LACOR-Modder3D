import { useEffect, useRef, useState } from 'react';
import { ART } from '../art/index.js';
import { stageFree } from './gate.js';
import type { Act, Framing, Stage } from './stage.js';

const ACTS: Act[] = ['Joinha', 'Comemorar', 'Tchau'];

/** O robô da LACOR em 3D. Se a placa de vídeo não ajudar, fica o desenho dele. */
export function Mascot({ x, y, far, className = '' }: Framing & { className?: string }) {
  const box = useRef<HTMLDivElement | null>(null);
  const stage = useRef<Stage | null>(null);
  const turn = useRef(0);
  const [still, setStill] = useState(false);
  useEffect(() => {
    const host = box.current!;
    let alive = true;
    void stageFree()
      .then(() => import('./stage.js'))
      .then((m) => m.mascotStage())
      .then((s) => {
        if (!alive) return;
        stage.current = s;
        s.mount(host, { x, y, far });
      })
      .catch(() => alive && setStill(true));
    return () => {
      alive = false;
      stage.current?.unmount(host);
    };
  }, [x, y, far]);
  return (
    <div ref={box} aria-hidden data-mascot={JSON.stringify({ x, y, far })} onClick={() => stage.current?.act(ACTS[turn.current++ % ACTS.length])} className={`mascot relative overflow-hidden ${className}`}>
      {still && <img src={ART.robo} alt="" draggable={false} className="absolute inset-y-[8%] h-[84%] -translate-x-1/2" style={{ left: `${50 + x * 50}%` }} />}
    </div>
  );
}
