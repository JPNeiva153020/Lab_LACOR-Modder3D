import { useRef, useState } from 'react';
import { MAX_OWN_POINTS, OWN_LIMIT_MM, TILE_MM, TRACK_LINE_WIDTH_MM, type OwnPath } from '@lacor/physics-arena';

const HALF = TILE_MM / 2;
const EXITS = [[0, 'Em frente', [0, -HALF]], [1, 'Direita', [HALF, 0]], [3, 'Esquerda', [-HALF, 0]]] as const;
const snap = (v: number) => Math.max(-OWN_LIMIT_MM, Math.min(OWN_LIMIT_MM, Math.round(v / 10) * 10)) + 0;
type Point = OwnPath['points'][number];
const START: Point[] = [{ x: 0, z: 100 }, { x: 0, z: 0 }];
const button = 'min-h-9 px-3 rounded text-[12px] text-ink bg-raised hover:bg-raised/70 disabled:opacity-40';

/** Desenha um ladrilho novo: a linha entra por baixo, passa pelos pontos e sai pelo lado escolhido. */
export function OwnTileEditor({ initial, onSave, onClose }: { initial?: OwnPath; onSave: (path: OwnPath) => void; onClose: () => void }) {
  const [out, setOut] = useState<OwnPath['out']>(initial?.out ?? 1);
  const [points, setPoints] = useState<Point[]>(initial?.points ?? START);
  const [at, setAt] = useState(0);
  const svg = useRef<SVGSVGElement | null>(null);
  const dragging = useRef(false);
  const exit = EXITS.find(([id]) => id === out)![2];
  const all: Point[] = [{ x: 0, z: HALF }, ...points, { x: exit[0], z: exit[1] }];
  const line = all.slice(0, -1).flatMap((p, i) => (p.gap ? [] : [`M${p.x} ${p.z}L${all[i + 1].x} ${all[i + 1].z}`])).join('');
  const full = points.length >= MAX_OWN_POINTS;

  const spot = (e: { clientX: number; clientY: number }) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse());
    return { x: snap(p.x), z: snap(p.y) };
  };
  const move = (i: number, to: { x: number; z: number }) => setPoints((old) => old.map((p, k) => (k === i ? { ...p, ...to } : p)));
  const add = (to: { x: number; z: number }) => {
    if (full) return;
    setPoints([...points, to]);
    setAt(points.length);
  };
  const KEYS: Record<string, [number, number]> = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] };

  return (
    <div role="dialog" aria-label="Criar ladrilho" data-testid="own-tile" className="absolute inset-0 z-10 bg-panel p-3 flex flex-col items-center gap-3 overflow-y-auto" onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }}>
      <div className="w-full max-w-[720px] flex flex-wrap items-center gap-2">
        <h2 className="text-[14px] font-medium text-ink mr-auto">Criar ladrilho</h2>
        <button type="button" onClick={onClose} className={button}>Cancelar</button>
        <button type="button" data-testid="own-save" disabled={points.length === 0} onClick={() => onSave({ out, points })} className="min-h-9 px-4 rounded text-[12px] font-medium text-white bg-accent-solid hover:bg-accent-solid/85 disabled:opacity-50">
          Guardar ladrilho
        </button>
      </div>
      <p className="w-full max-w-[720px] text-ink-2">A linha entra por baixo. Clique no quadrado para pôr o próximo ponto e arraste os pontos para mudar o desenho.</p>
      <div className="w-full max-w-[720px] flex flex-col sm:flex-row gap-4">
        <svg
          ref={svg}
          data-testid="own-board"
          viewBox={`${-HALF - 8} ${-HALF - 8} ${TILE_MM + 16} ${TILE_MM + 16}`}
          className="w-full max-w-[420px] aspect-square touch-none select-none"
          role="application"
          tabIndex={0}
          aria-label={`Ladrilho com ${points.length} pontos. Ponto escolhido: ${at + 1}. Setas movem, Delete tira.`}
          onKeyDown={(e) => {
            const by = KEYS[e.key];
            const p = points[at];
            if (by && p) {
              e.preventDefault();
              move(at, { x: snap(p.x + by[0]), z: snap(p.z + by[1]) });
            } else if ((e.key === 'Delete' || e.key === 'Backspace') && p) {
              setPoints(points.filter((_, k) => k !== at));
              setAt(Math.max(0, at - 1));
            }
          }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            const p = spot(e);
            const near = points.findIndex((q) => Math.hypot(q.x - p.x, q.z - p.z) <= 16);
            dragging.current = near >= 0 || !full;
            if (near >= 0) setAt(near);
            else add(p);
          }}
          onPointerMove={(e) => dragging.current && move(at, spot(e))}
          onPointerUp={() => (dragging.current = false)}
          onPointerCancel={() => (dragging.current = false)}
        >
          <rect x={-HALF} y={-HALF} width={TILE_MM} height={TILE_MM} fill="#f8fafc" stroke="#a9b4c2" strokeWidth={2} />
          {Array.from({ length: 9 }, (_, i) => (i + 1) * 30 - HALF).map((v) => <path key={v} d={`M${v} ${-HALF}V${HALF}M${-HALF} ${v}H${HALF}`} stroke="#dfe5ec" strokeWidth={1} />)}
          <path d={line} stroke="#14171c" strokeWidth={TRACK_LINE_WIDTH_MM} strokeLinecap="round" fill="none" />
          {points.map((p, i) => <circle key={i} cx={p.x} cy={p.z} r={i === at ? 9 : 7} fill={i === at ? '#00b0f0' : '#fff'} stroke="#0284c7" strokeWidth={3} />)}
        </svg>
        <div className="flex-1 space-y-4">
          <fieldset className="space-y-1.5">
            <legend className="text-ink mb-1">Por onde a linha sai</legend>
            <div className="flex flex-wrap gap-1.5">
              {EXITS.map(([id, label]) => (
                <button key={id} type="button" data-testid={`own-exit-${id}`} aria-pressed={out === id} onClick={() => setOut(id)} className={`${button} ${out === id ? 'ring-1 ring-accent text-accent-ink' : ''}`}>
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="space-y-1.5">
            <p className="text-ink">Ponto {Math.min(at + 1, points.length)} de {points.length}</p>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" disabled={!points[at]} onClick={() => { setPoints(points.filter((_, k) => k !== at)); setAt(Math.max(0, at - 1)); }} className={button}>Tirar ponto</button>
              <button type="button" onClick={() => { setPoints(START); setAt(0); }} className={button}>Recomeçar</button>
            </div>
            <label className="flex items-center gap-2 min-h-9 text-ink">
              <input type="checkbox" data-testid="own-gap" disabled={!points[at]} checked={Boolean(points[at]?.gap)} onChange={(e) => setPoints(points.map((p, k) => (k === at ? { x: p.x, z: p.z, ...(e.target.checked && { gap: true }) } : p)))} />
              Sem linha deste ponto até o próximo (gap)
            </label>
          </div>
          {full && <p className="text-warn-ink">Este ladrilho já tem {MAX_OWN_POINTS} pontos, o máximo.</p>}
        </div>
      </div>
    </div>
  );
}
