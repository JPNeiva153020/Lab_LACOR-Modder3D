import { useEffect, useMemo, useRef, useState } from 'react';
import {
  LINE_ONLY_TRACKS,
  type LINE_TRACK_TEMPLATES,
  MAX_TRACK_POINTS,
  MIN_RAMP_SEGMENT_MM,
  MIN_TRACK_POINTS,
  TRACK_BOARD_DEPTH_MM,
  TRACK_BOARD_WIDTH_MM,
  TRACK_GREEN_MM,
  TRACK_LIMIT_MM,
  TRACK_LINE_WIDTH_MM,
  TRACK_OBSTACLE_MM,
  TRACK_RAMP_LENGTH_MM,
  TRACK_RAMP_MM,
  decodeTrack,
  encodeTrack,
  getTrackLayout,
  getTrackStartPose,
  toCustomTrack,
  type CustomTrack,
  type TrackControlPoint,
  type TrackPoint2D,
} from '@lacor/physics-arena';

const GRID_MM = 20;
const snap = (value: number, limit: number) =>
  Math.max(-limit, Math.min(limit, Math.round(value / GRID_MM) * GRID_MM)) + 0;
const onBoard = (p: TrackPoint2D) => ({ x: snap(p.x, TRACK_LIMIT_MM.x), z: snap(p.z, TRACK_LIMIT_MM.z) });

const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-GRID_MM, 0],
  ArrowRight: [GRID_MM, 0],
  ArrowUp: [0, -GRID_MM],
  ArrowDown: [0, GRID_MM],
};

interface TrackEditorProps {
  initial: CustomTrack;
  onApply: (track: CustomTrack) => void;
  onClose: () => void;
}

/** Desenho da pista vista de cima. Nada muda na Arena até "Usar esta pista". */
export function TrackEditor({ initial, onApply, onClose }: TrackEditorProps) {
  const [track, setTrack] = useState(initial);
  const [selected, setSelected] = useState(0);
  const [code, setCode] = useState<string | null>(null);
  const [codeError, setCodeError] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragging = useRef(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => rootRef.current?.focus(), []);

  const { points } = track;
  const layout = useMemo(() => getTrackLayout(track), [track]);
  const start = getTrackStartPose(track);
  const point = points[selected];
  const next = points[(selected + 1) % points.length];
  const { ramps } = layout;
  const rampFits = ramps.some(
    (r) => Math.abs(r.x - (point.x + next.x) / 2) < 1 && Math.abs(r.z - (point.z + next.z) / 2) < 1,
  );

  const line = useMemo(() => {
    let d = '';
    let lengthMm = 0;
    layout.points.forEach((p, i) => {
      const next = layout.points[(i + 1) % layout.points.length];
      lengthMm += Math.hypot(next.x - p.x, next.z - p.z);
      if (!layout.visible[i]) return;
      if (i === 0 || !layout.visible[i - 1]) d += `M${p.x} ${p.z}`;
      d += `L${next.x} ${next.z}`;
    });
    for (const [a, b] of layout.branches) d += `M${a.x} ${a.z}L${b.x} ${b.z}`;
    return { d, lengthMm };
  }, [layout]);

  const change = (index: number, patch: Partial<TrackControlPoint>) =>
    setTrack(({ points: old }) => ({ points: old.map((p, i) => (i === index ? { ...p, ...patch } : p)) }));

  const remove = (index: number) => {
    if (points.length <= MIN_TRACK_POINTS) return;
    setTrack({ points: points.filter((_, i) => i !== index) });
    setSelected(Math.max(0, index - 1));
  };

  const toBoard = (e: { clientX: number; clientY: number }): TrackPoint2D => {
    const matrix = svgRef.current?.getScreenCTM();
    if (!matrix) return { x: 0, z: 0 };
    const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
    return { x, z: y };
  };

  const addAt = (e: React.PointerEvent) => {
    if (points.length >= MAX_TRACK_POINTS) return;
    const at = toBoard(e);
    let nearest = 0;
    let best = Infinity;
    layout.points.forEach((p, i) => {
      const d = Math.hypot(p.x - at.x, p.z - at.z);
      if (d < best) [best, nearest] = [d, i];
    });
    const after = Math.floor(nearest / (layout.points.length / points.length));
    setTrack({ points: [...points.slice(0, after + 1), onBoard(at), ...points.slice(after + 1)] });
    setSelected(after + 1);
  };

  const loadCode = () => {
    const decoded = decodeTrack(code ?? '');
    setCodeError(!decoded);
    if (!decoded) return;
    setTrack(decoded);
    setSelected(0);
    setCode(null);
  };

  const button = 'min-h-8 px-2.5 rounded text-[12px] text-ink bg-raised hover:bg-raised/70 disabled:opacity-40';

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      role="dialog"
      aria-label="Desenhar pista"
      data-testid="track-editor"
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Escape') onClose();
      }}
      className="absolute inset-0 z-20 bg-panel flex flex-col p-3 gap-2 text-[12px] overflow-y-auto focus:outline-none"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-[14px] font-medium text-ink mr-auto">Desenhar pista</h2>
        <label className="flex items-center gap-2 text-ink-2">
          Começar de
          <select
            value=""
            onChange={(e) => {
              setTrack(toCustomTrack(e.target.value as keyof typeof LINE_TRACK_TEMPLATES));
              setSelected(0);
            }}
            className="h-8 bg-input border border-line rounded px-2 text-ink"
          >
            <option value="" disabled>
              Escolha um modelo
            </option>
            {LINE_ONLY_TRACKS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={onClose} className={button}>
          Cancelar
        </button>
        <button
          type="button"
          data-testid="track-apply"
          onClick={() => onApply(track)}
          className="min-h-8 px-3 rounded text-[12px] font-medium text-white bg-accent-solid hover:bg-accent-solid/85"
        >
          Usar esta pista
        </button>
      </div>

      <svg
        ref={svgRef}
        viewBox={`${-TRACK_BOARD_WIDTH_MM / 2} ${-TRACK_BOARD_DEPTH_MM / 2} ${TRACK_BOARD_WIDTH_MM} ${TRACK_BOARD_DEPTH_MM}`}
        className="flex-1 min-h-[220px] w-full touch-none"
      >
        <rect
          x={-TRACK_BOARD_WIDTH_MM / 2}
          y={-TRACK_BOARD_DEPTH_MM / 2}
          width={TRACK_BOARD_WIDTH_MM}
          height={TRACK_BOARD_DEPTH_MM}
          rx={20}
          fill="#f1f5f9"
        />
        {ramps.map((r) => (
          <g
            key={`${r.x},${r.z}`}
            data-testid="track-ramp"
            transform={`translate(${r.x} ${r.z}) rotate(${(-r.yawRad * 180) / Math.PI})`}
            pointerEvents="none"
          >
            <rect
              x={-TRACK_RAMP_MM.width / 2}
              y={-TRACK_RAMP_LENGTH_MM / 2}
              width={TRACK_RAMP_MM.width}
              height={TRACK_RAMP_LENGTH_MM}
              fill="#cbd5e1"
            />
            <rect x={-TRACK_RAMP_MM.width / 2} y={-TRACK_RAMP_MM.top / 2} width={TRACK_RAMP_MM.width} height={TRACK_RAMP_MM.top} fill="#94a3b8" />
          </g>
        ))}
        <path d={line.d} fill="none" stroke="#14171c" strokeWidth={TRACK_LINE_WIDTH_MM} strokeLinecap="round" strokeLinejoin="round" />
        <path
          data-testid="track-line"
          d={line.d}
          fill="none"
          stroke="transparent"
          strokeWidth={70}
          className="cursor-copy"
          onPointerDown={addAt}
        />
        {layout.greens.map((g) => (
          <rect
            key={`${g.x},${g.z}`}
            data-testid="track-green"
            x={-TRACK_GREEN_MM / 2}
            y={-TRACK_GREEN_MM / 2}
            width={TRACK_GREEN_MM}
            height={TRACK_GREEN_MM}
            transform={`translate(${g.x} ${g.z}) rotate(${(-g.yawRad * 180) / Math.PI})`}
            fill="#15803d"
            pointerEvents="none"
          />
        ))}
        {layout.obstacles.map((o) => (
          <rect
            key={`${o.x},${o.z}`}
            data-testid="track-obstacle"
            x={-TRACK_OBSTACLE_MM.side / 2}
            y={-TRACK_OBSTACLE_MM.side / 2}
            width={TRACK_OBSTACLE_MM.side}
            height={TRACK_OBSTACLE_MM.side}
            transform={`translate(${o.x} ${o.z}) rotate(${(-o.yawRad * 180) / Math.PI})`}
            fill="#ea580c"
            pointerEvents="none"
          />
        ))}
        <g transform={`translate(${start.xMm} ${start.zMm}) rotate(${(-start.yawRad * 180) / Math.PI})`} pointerEvents="none">
          <path d="M-70 0H70" stroke="#0284c7" strokeWidth={12} />
          <path d="M0 -110L-26 -64H26Z" fill="#0284c7" />
        </g>
        {points.map((p, i) => (
          <g
            key={i}
            role="button"
            tabIndex={0}
            aria-label={`Ponto ${i + 1}${i === 0 ? ', largada' : ''}`}
            aria-pressed={i === selected}
            data-testid={`track-point-${i}`}
            transform={`translate(${p.x} ${p.z})`}
            className="cursor-grab focus:outline-none"
            onFocus={() => setSelected(i)}
            onKeyDown={(e) => {
              const move = ARROWS[e.key];
              if (move) {
                e.preventDefault();
                change(i, onBoard({ x: p.x + move[0], z: p.z + move[1] }));
              } else if (e.key === 'Delete' || e.key === 'Backspace') remove(i);
            }}
            onPointerDown={(e) => {
              setSelected(i);
              dragging.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (dragging.current) change(i, onBoard(toBoard(e)));
            }}
            onPointerUp={() => (dragging.current = false)}
            onPointerCancel={() => (dragging.current = false)}
          >
            <circle r={48} fill="transparent" />
            {p.sharp ? (
              <rect x={-20} y={-20} width={40} height={40} fill={i === selected ? '#2563eb' : '#fff'} stroke="#2563eb" strokeWidth={8} />
            ) : (
              <circle r={22} fill={i === selected ? '#2563eb' : '#fff'} stroke="#2563eb" strokeWidth={8} />
            )}
          </g>
        ))}
      </svg>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-ink">
        <span className="text-ink-2 tabular-nums">Ponto {selected + 1}</span>
        <label className="flex items-center gap-1.5 min-h-8">
          <input type="checkbox" checked={Boolean(point?.sharp)} onChange={(e) => change(selected, { sharp: e.target.checked })} />
          Canto vivo
        </label>
        <label className="flex items-center gap-1.5 min-h-8">
          <input type="checkbox" checked={Boolean(point?.gap)} onChange={(e) => change(selected, { gap: e.target.checked })} />
          Falha na linha depois dele
        </label>
        <label className="flex items-center gap-1.5 min-h-8">
          <input
            type="checkbox"
            checked={Boolean(point?.obstacle)}
            onChange={(e) => change(selected, { obstacle: e.target.checked })}
          />
          Obstáculo depois dele
        </label>
        <label className="flex items-center gap-1.5 min-h-8">
          <input
            type="checkbox"
            data-testid="track-set-green"
            checked={Boolean(point?.green)}
            onChange={(e) => change(selected, e.target.checked ? { green: true, sharp: true } : { green: false })}
          />
          Cruzamento com marca verde
        </label>
        <label className="flex items-center gap-1.5 min-h-8">
          <input
            type="checkbox"
            data-testid="track-set-ramp"
            checked={Boolean(point?.ramp)}
            onChange={(e) => change(selected, { ramp: e.target.checked })}
          />
          Rampa depois dele
        </label>
        <button
          type="button"
          disabled={selected === 0}
          onClick={() => {
            setTrack({ points: [...points.slice(selected), ...points.slice(0, selected)] });
            setSelected(0);
          }}
          className={button}
        >
          Largar daqui
        </button>
        <button type="button" disabled={points.length <= MIN_TRACK_POINTS} onClick={() => remove(selected)} className={button}>
          Remover ponto
        </button>
        <span className="ml-auto text-ink-2 tabular-nums">
          {(line.lengthMm / 1000).toFixed(2).replace('.', ',')} m de pista
        </span>
      </div>

      {point?.ramp && !rampFits && (
        <p role="status" className="text-warn-ink">
          {point.obstacle
            ? 'O obstáculo ocupa o lugar da rampa. Tire um dos dois.'
            : `A rampa precisa de um trecho reto de ${MIN_RAMP_SEGMENT_MM / 10} cm. Afaste o próximo ponto ou use cantos vivos.`}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 text-ink-2">
        <span className="mr-auto">Arraste os pontos. Clique na linha para criar outro ponto.</span>
        <button
          type="button"
          onClick={() => {
            setCode(code === null ? encodeTrack(track) : null);
            setCodeError(false);
          }}
          className={button}
        >
          {code === null ? 'Compartilhar ou colar pista' : 'Fechar texto da pista'}
        </button>
      </div>
      {code !== null && (
        <div className="space-y-1.5">
          <label className="block text-ink-2" htmlFor="track-code">
            Copie este texto para mandar a pista à equipe, ou cole aqui o que você recebeu.
          </label>
          <div className="flex gap-2">
            <input
              id="track-code"
              data-testid="track-code"
              value={code}
              onFocus={(e) => e.target.select()}
              onChange={(e) => setCode(e.target.value)}
              className="flex-1 min-w-0 h-8 bg-input border border-line rounded px-2 text-ink select-text"
            />
            <button type="button" onClick={loadCode} className={button}>
              Carregar
            </button>
          </div>
          {codeError && (
            <p role="alert" className="text-danger-ink">
              Este texto não é uma pista. Confira se ele foi copiado inteiro.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
