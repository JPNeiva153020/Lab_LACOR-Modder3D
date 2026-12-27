import { useRef, useState } from 'react';

interface Props {
  label: string;
  /** both: uma alavanca só. As outras andam numa direção, para jogar com os dois polegares. */
  axis?: 'both' | 'forward' | 'turn';
  /** Precisa posicionar a caixa: relative ou absolute. */
  className?: string;
  size?: number;
  color?: string;
  onMove: (forward: number, turn: number) => void;
}

const DEAD = 0.12;
const free = (v: number) => (Math.abs(v) < DEAD ? 0 : v);

/** Alavanca na tela: o ponto onde o dedo encosta é o centro. */
export function Joystick({ label, axis = 'both', className = 'relative', size = 132, color = 'var(--color-accent)', onMove }: Props) {
  const [at, setAt] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const start = useRef<{ id: number; x: number; y: number } | null>(null);
  const reach = size / 2 - 18;
  const end = () => {
    start.current = null;
    setAt(null);
    onMove(0, 0);
  };
  const shape = axis === 'forward' ? { width: size * 0.5, height: size } : axis === 'turn' ? { width: size, height: size * 0.5 } : { width: size, height: size };
  return (
    <div
      role="group"
      aria-label={label}
      className={`touch-none select-none ${className}`}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if (start.current) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        const box = e.currentTarget.getBoundingClientRect();
        start.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
        setAt({ x: e.clientX - box.left, y: e.clientY - box.top, dx: 0, dy: 0 });
      }}
      onPointerMove={(e) => {
        const s = start.current;
        if (!s || s.id !== e.pointerId) return;
        let dx = axis === 'forward' ? 0 : e.clientX - s.x;
        let dy = axis === 'turn' ? 0 : e.clientY - s.y;
        const far = Math.hypot(dx, dy);
        if (far > reach) [dx, dy] = [(dx / far) * reach, (dy / far) * reach];
        setAt((now) => now && { ...now, dx, dy });
        onMove(free(-dy / reach), free(dx / reach));
      }}
      onPointerUp={(e) => start.current?.id === e.pointerId && end()}
      onPointerCancel={(e) => start.current?.id === e.pointerId && end()}
      onLostPointerCapture={(e) => start.current?.id === e.pointerId && end()}
    >
      <div
        aria-hidden="true"
        className="absolute rounded-full border-2 border-ink/25 bg-ink/10 grid place-items-center -translate-x-1/2 -translate-y-1/2 pointer-events-none"
        style={{ ...shape, left: at ? at.x : '50%', top: at ? at.y : '50%' }}
      >
        <span className="w-14 h-14 rounded-full" style={{ background: color, transform: `translate(${at?.dx ?? 0}px, ${at?.dy ?? 0}px)`, opacity: at ? 1 : 0.75 }} />
      </div>
    </div>
  );
}
