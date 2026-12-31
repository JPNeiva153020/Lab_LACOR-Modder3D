import { useMemo } from 'react';
import { FINISH_STRIPE_MM, TILES, TILE_MM, TRACK_GREEN_MM, TRACK_LINE_WIDTH_MM, boardSize, layoutTiles, tileCenter, type OwnPath, type TileBoard, type TileKind } from '@lacor/physics-arena';

const HALF = TILE_MM / 2;

/** Desenho da pista vista de cima, com o que cada ladrilho tem. */
export function BoardArt({ board }: { board: TileBoard }) {
  const layout = useMemo(() => layoutTiles(board), [board]);
  const { tiles, obstacles, greens, branches, room } = layout;
  const line = useMemo(() => {
    let d = '';
    layout.points.forEach((p, i) => {
      if (!layout.visible[i]) return;
      const next = layout.points[(i + 1) % layout.points.length];
      if (i === 0 || !layout.visible[i - 1]) d += `M${p.x} ${p.z}`;
      d += `L${next.x} ${next.z}`;
    });
    for (const [a, b] of branches) d += `M${a.x} ${a.z}L${b.x} ${b.z}`;
    return d;
  }, [layout, branches]);
  const at = ({ x, z, yawRad }: { x: number; z: number; yawRad: number }) => `translate(${x} ${z}) rotate(${(-yawRad * 180) / Math.PI})`;
  return (
    <g pointerEvents="none">
      {tiles.raised.map((t) => (
        <g key={`${t.x},${t.z}`} transform={at({ ...t, yawRad: (-t.heading * Math.PI) / 2 })}>
          <rect x={-HALF} y={-HALF} width={TILE_MM} height={TILE_MM} fill={t.from === t.to ? '#e6d3b8' : '#d3b48c'} />
          {t.from !== t.to && [-90, 0, 90].map((y) => <path key={y} d={t.to > t.from ? `M-110 ${y + 22}L-85 ${y - 22}L-60 ${y + 22}` : `M-110 ${y - 22}L-85 ${y + 22}L-60 ${y - 22}`} fill="none" stroke="#7c5a2e" strokeWidth={9} />)}
        </g>
      ))}
      {tiles.seesaws.map((t) => (
        <g key={`${t.x},${t.z}`} transform={at(t)}>
          <rect x={-HALF + 8} y={-HALF + 8} width={TILE_MM - 16} height={TILE_MM - 16} fill="#c9dcf2" />
          <path d={`M${-HALF + 8} 0H${HALF - 8}`} stroke="#1d4ed8" strokeWidth={8} strokeDasharray="22 12" />
        </g>
      ))}
      <path d={line} fill="none" stroke="#14171c" strokeWidth={TRACK_LINE_WIDTH_MM} strokeLinecap="round" strokeLinejoin="round" />
      {tiles.bumps.map((t) => (
        <rect key={`${t.x},${t.z}`} x={-120} y={-18} width={240} height={36} rx={14} transform={at(t)} fill="#fff" stroke="#64748b" strokeWidth={5} />
      ))}
      {tiles.sticks.map((t) => (
        <rect key={`${t.x},${t.z}`} x={-30} y={-5} width={60} height={10} rx={4} transform={at(t)} fill="#b98d5b" stroke="#7c5a2e" strokeWidth={3} />
      ))}
      {tiles.walls.map((t) => (
        <rect key={`${t.x},${t.z}`} x={-8} y={-HALF + 2} width={16} height={TILE_MM - 4} transform={at(t)} fill="#94a3b8" stroke="#475569" strokeWidth={4} />
      ))}
      {greens.map((g) => (
        <rect key={`${g.x},${g.z}`} x={g.x - TRACK_GREEN_MM / 2} y={g.z - TRACK_GREEN_MM / 2} width={TRACK_GREEN_MM} height={TRACK_GREEN_MM} fill="#15803d" />
      ))}
      {obstacles.map((o) => (
        <rect key={`${o.x},${o.z}`} x={-50} y={-50} width={100} height={100} transform={at(o)} fill="#ea580c" />
      ))}
      {tiles.gates.map((g) => (
        <g key={`${g.x},${g.z}`} transform={at(g)} fill="#ea580c">
          <rect x={-145} y={-10} width={290} height={20} opacity={0.45} />
          <rect x={-145} y={-14} width={24} height={28} />
          <rect x={121} y={-14} width={24} height={28} />
        </g>
      ))}
      {tiles.finish && <rect x={-HALF} y={-FINISH_STRIPE_MM / 2} width={TILE_MM} height={FINISH_STRIPE_MM} transform={at(tiles.finish)} fill="#c51f1f" />}
      {tiles.checkpoints.map((c) => (
        <circle key={`${c.x},${c.z}`} cx={c.x} cy={c.z} r={17} fill="#ea580c" stroke="#7c2d12" strokeWidth={4} />
      ))}
      {room && (
        <g>
          <rect x={room.minX - 6} y={room.minZ - 6} width={room.maxX - room.minX + 12} height={room.maxZ - room.minZ + 12} fill="#fff" stroke="#64748b" strokeWidth={12} />
          {room.zones.map((z) => (
            <path key={z.color} d={`M${z.x} ${z.z}h-300L${z.x} ${z.z + 300 * z.opensZ}Z`} fill={z.color === 'green' ? '#15803d' : '#c51f1f'} />
          ))}
          {room.doors.map((d) => (
            <g key={d.tape}>
              <rect x={room.minX - 18} y={d.z - 125} width={30} height={250} fill={d.tape === 'silver' ? '#aab4c0' : '#14171c'} />
              <text x={room.minX + 40} y={d.z + 14} fontSize={44} fill="#334155">
                {d.tape === 'silver' ? 'Entrada' : 'Saída'}
              </text>
            </g>
          ))}
          <text x={(room.minX + room.maxX) / 2} y={(room.minZ + room.maxZ) / 2} textAnchor="middle" fontSize={54} fill="#334155">
            Sala de Resgate
          </text>
        </g>
      )}
    </g>
  );
}

const sample = (kind: TileKind): TileBoard => ({ cols: 1, rows: 1, rampDeg: 15, room: null, cells: [{ kind, rot: 0 }] });
const SAMPLES = Object.fromEntries((Object.keys(TILES) as TileKind[]).map((k) => [k, sample(k)])) as Record<TileKind, TileBoard>;

export function TilePicture({ kind, path }: { kind: TileKind; path?: OwnPath }) {
  const board = useMemo<TileBoard>(() => (path ? { cols: 1, rows: 1, rampDeg: 15, room: null, cells: [{ kind, rot: 0, path }] } : SAMPLES[kind]), [kind, path]);
  return (
    <svg viewBox="-150 -150 300 300" className="w-9 h-9 shrink-0 rounded-sm" aria-hidden="true">
      <rect x={-150} y={-150} width={300} height={300} fill="#f8fafc" />
      <BoardArt board={board} />
      {kind === 'start' && <path d="M0 -70L-46 20H46Z" fill="#0284c7" />}
    </svg>
  );
}

/** Miniatura da pista inteira. */
export function TrackPicture({ board }: { board: TileBoard }) {
  const { width, depth } = boardSize(board);
  return (
    <svg viewBox={`${-width / 2} ${-depth / 2} ${width} ${depth}`} className="w-full h-full" aria-hidden="true">
      {board.cells.map((t, i) => {
        if (!t) return null;
        const c = tileCenter(board, i);
        return <rect key={i} x={c.x - HALF} y={c.z - HALF} width={TILE_MM} height={TILE_MM} fill="#f8fafc" stroke="#a9b4c2" strokeWidth={4} />;
      })}
      <BoardArt board={board} />
      {board.cells.map((t, i) => {
        if (t?.kind !== 'start') return null;
        const c = tileCenter(board, i);
        return <path key={i} d="M0 -90L-60 30H60Z" transform={`translate(${c.x} ${c.z}) rotate(${t.rot * 90})`} fill="#0284c7" />;
      })}
    </svg>
  );
}
