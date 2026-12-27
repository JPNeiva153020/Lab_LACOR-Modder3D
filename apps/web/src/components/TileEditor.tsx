import { useEffect, useMemo, useRef, useState } from 'react';
import { Eraser, RotateCw } from 'lucide-react';
import {
  FINISH_STRIPE_MM,
  RAMP_DEGREES,
  ROOM_COLS,
  ROOM_ROWS,
  TILES,
  TILE_GRID,
  TILE_MM,
  TILE_TEMPLATES,
  TRACK_GREEN_MM,
  TRACK_LINE_WIDTH_MM,
  boardSize,
  cellName,
  decodeTiles,
  emptyBoard,
  encodeTiles,
  inRoom,
  layoutTiles,
  maxTilePoints,
  roomFits,
  tileCenter,
  tileRoute,
  tileWarnings,
  type Heading,
  type Tile,
  type TileBoard,
  type TileKind,
} from '@lacor/physics-arena';

const GROUPS: { name: string; kinds: TileKind[] }[] = [
  { name: 'Começo e fim', kinds: ['start', 'finish'] },
  { name: 'Linha', kinds: ['straight', 'curve', 'corner', 'wave', 'zigzag', 'detour', 'arch', 'spike', 'saw'] },
  { name: 'Perigos', kinds: ['gap', 'gaps', 'gapCurve', 'bump', 'bumps', 'bumpSkew', 'bumpCurve', 'debris', 'obstacle', 'gate', 'corridor'] },
  { name: 'Altura', kinds: ['ramp', 'seesaw'] },
  { name: 'Cruzamentos', kinds: ['cross', 'tee'] },
];
const HALF = TILE_MM / 2;
const MOVES: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
/** Cantos do cruzamento, sem girar: cima-direita, baixo-direita, baixo-esquerda, cima-esquerda. */
const CORNERS = [[1, -1], [1, 1], [-1, 1], [-1, -1]] as const;
const button = 'min-h-8 px-2.5 rounded text-[12px] text-ink bg-raised hover:bg-raised/70 disabled:opacity-40';

type Tool = TileKind | 'room' | 'erase' | 'pick';

/** Desenho da pista vista de cima, com o que cada ladrilho tem. */
function BoardArt({ board }: { board: TileBoard }) {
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

function TilePicture({ kind }: { kind: TileKind }) {
  return (
    <svg viewBox="-150 -150 300 300" className="w-9 h-9 shrink-0 rounded-sm" aria-hidden="true">
      <rect x={-150} y={-150} width={300} height={300} fill="#f8fafc" />
      <BoardArt board={SAMPLES[kind]} />
      {kind === 'start' && <path d="M0 -70L-46 20H46Z" fill="#0284c7" />}
    </svg>
  );
}

/** Copia a pista para outro tamanho de mesa, sem mudar os ladrilhos de lugar. */
function resize(b: TileBoard, cols: number, rows: number): TileBoard {
  const next: TileBoard = { ...emptyBoard(cols, rows), rampDeg: b.rampDeg };
  b.cells.forEach((t, i) => {
    const [col, row] = [i % b.cols, Math.floor(i / b.cols)];
    if (t && col < cols && row < rows) next.cells[row * cols + col] = t;
  });
  if (b.room && roomFits(next, b.room.col, b.room.row)) next.room = b.room;
  return next;
}

interface TileEditorProps {
  initial: TileBoard;
  onApply: (tiles: TileBoard) => void;
  onClose: () => void;
  /** Troca para o desenho livre. */
  onFreeDraw?: () => void;
}

export function TileEditor({ initial, onApply, onClose, onFreeDraw }: TileEditorProps) {
  const [board, setBoard] = useState(initial);
  const [past, setPast] = useState<TileBoard[]>([]);
  const [tool, setTool] = useState<Tool>('pick');
  const [cell, setCell] = useState(() => Math.max(0, initial.cells.findIndex((t) => t?.kind === 'start')));
  const [code, setCode] = useState<string | null>(null);
  const [codeError, setCodeError] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  useEffect(() => rootRef.current?.focus(), []);

  const route = tileRoute(board);
  const warnings = useMemo(() => tileWarnings(board), [board]);
  const size = boardSize(board);
  const tile = inRoom(board, cell) ? null : board.cells[cell];
  const [col, row] = [cell % board.cols, Math.floor(cell / board.cols)];

  const update = (next: TileBoard) => {
    setPast((old) => [...old.slice(-49), board]);
    setBoard(next);
  };
  const setTile = (at: number, next: Tile | null) => {
    const cells = board.cells.map((t, i) => (i === at ? next : next?.kind === 'start' && t?.kind === 'start' ? null : t));
    update({ ...board, cells });
  };
  const turnTile = (at: number) => {
    const t = board.cells[at];
    if (t && !inRoom(board, at)) setTile(at, { ...t, rot: ((t.rot + 1) % 4) as Heading });
  };
  /** Gira a peça nova para encaixar no fim da linha, se ela for o próximo ladrilho. */
  const fitting = (at: number, kind: TileKind): Tile => {
    const made: Tile = { kind, rot: 0 };
    if (kind === 'start') return made;
    const tries = ([0, 1, 2, 3] as Heading[]).map((rot): [Tile, number] => {
      const cells = board.cells.map((t, i) => (i === at ? { kind, rot } : t));
      const { steps, closed } = tileRoute({ ...board, cells });
      // Cada giro que avança mais na linha é um encaixe melhor
      return [{ kind, rot }, steps.length + (closed ? 100 : 0)];
    });
    const best = Math.max(...tries.map(([, n]) => n));
    return best > route.steps.length ? tries.find(([, n]) => n === best)![0] : (tries.find(([t]) => t.rot === (board.cells[at]?.rot ?? 0))![0] ?? made);
  };
  const use = (at: number) => {
    setCell(at);
    if (tool === 'room') {
      const [c, r] = [Math.min(at % board.cols, board.cols - ROOM_COLS), Math.min(Math.floor(at / board.cols), board.rows - ROOM_ROWS)];
      if (roomFits(board, c, r)) update({ ...board, room: { col: c, row: r, flip: false } });
      setTool('pick');
      return;
    }
    if (inRoom(board, at)) {
      if (tool === 'erase') update({ ...board, room: null });
      return;
    }
    if (tool === 'erase') return board.cells[at] ? setTile(at, null) : undefined;
    if (tool !== 'pick') setTile(at, fitting(at, tool));
  };
  const cellFrom = (e: { clientX: number; clientY: number }) => {
    const matrix = svgRef.current?.getScreenCTM();
    if (!matrix) return -1;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
    const [c, r] = [Math.floor(p.x / TILE_MM + board.cols / 2), Math.floor(p.y / TILE_MM + board.rows / 2)];
    return c < 0 || r < 0 || c >= board.cols || r >= board.rows ? -1 : r * board.cols + c;
  };
  const load = (next: TileBoard) => {
    update(next);
    setCell(Math.max(0, next.cells.findIndex((t) => t?.kind === 'start')));
    setTool('pick');
  };
  const loadCode = () => {
    const decoded = decodeTiles(code ?? '');
    setCodeError(!decoded);
    if (!decoded) return;
    load(decoded);
    setCode(null);
  };
  const crossing = tile && (tile.kind === 'cross' || tile.kind === 'tee') ? tile : null;
  const center = tileCenter(board, cell);
  const roomPossible = roomFits(board, board.cols - ROOM_COLS, 0) && board.rows >= ROOM_ROWS;
  const select = 'h-8 bg-input border border-line rounded px-2 text-ink';
  const onPalette = (on: boolean) => `flex items-center gap-2 p-1 pr-2 rounded border text-left ${on ? 'border-accent bg-accent/15 text-accent-ink' : 'border-line bg-raised text-ink'}`;

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      role="dialog"
      aria-label="Montar pista por ladrilhos"
      data-testid="tile-editor"
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Escape') onClose();
        if ((e.ctrlKey || e.metaKey) && e.key === 'z' && past.length > 0 && !(e.target instanceof HTMLInputElement)) {
          setBoard(past.at(-1)!);
          setPast(past.slice(0, -1));
        }
      }}
      className="absolute inset-0 z-20 bg-panel flex flex-col p-3 gap-2 text-[12px] overflow-y-auto focus:outline-none"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-[14px] font-medium text-ink mr-auto">Montar pista da OBR</h2>
        <select
          aria-label="Começar de um modelo"
          data-testid="tile-template"
          value=""
          onChange={(e) => load(e.target.value === 'vazia' ? emptyBoard(board.cols, board.rows) : decodeTiles(TILE_TEMPLATES.find((t) => t.id === e.target.value)!.code)!)}
          className={select}
        >
          <option value="" disabled>
            Começar de um modelo
          </option>
          <option value="vazia">Mesa vazia</option>
          {TILE_TEMPLATES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        {onFreeDraw && (
          <button type="button" onClick={onFreeDraw} className={button}>
            Desenho livre
          </button>
        )}
        <button type="button" onClick={onClose} className={button}>
          Cancelar
        </button>
        <button
          type="button"
          data-testid="tile-apply"
          disabled={route.problem !== null}
          onClick={() => onApply(board)}
          className="min-h-8 px-3 rounded text-[12px] font-medium text-white bg-accent-solid hover:bg-accent-solid/85 disabled:opacity-50"
        >
          Usar esta pista
        </button>
      </div>

      <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-3">
        <div className="lg:w-[300px] shrink-0 lg:overflow-y-auto max-lg:max-h-[190px] overflow-y-auto space-y-2 pr-1" role="group" aria-label="Ladrilhos">
          <div className="grid grid-cols-2 gap-1.5">
            <button type="button" aria-pressed={tool === 'pick'} onClick={() => setTool('pick')} className={`${button} ${tool === 'pick' ? 'ring-1 ring-accent text-accent-ink' : ''}`}>
              Selecionar
            </button>
            <button type="button" aria-pressed={tool === 'erase'} onClick={() => setTool('erase')} className={`${button} inline-flex items-center justify-center gap-1.5 ${tool === 'erase' ? 'ring-1 ring-accent text-accent-ink' : ''}`}>
              <Eraser className="w-3.5 h-3.5" /> Apagar
            </button>
          </div>
          {GROUPS.map((g) => (
            <div key={g.name} className="space-y-1">
              <h3 className="text-ink-2">{g.name}</h3>
              <div className="grid grid-cols-2 gap-1.5">
                {g.kinds.map((k) => (
                  <button key={k} type="button" data-testid={`tile-tool-${k}`} aria-pressed={tool === k} onClick={() => setTool(k)} className={onPalette(tool === k)}>
                    <TilePicture kind={k} />
                    <span className="min-w-0">
                      <span className="block leading-tight">{TILES[k].name}</span>
                      {TILES[k].points > 0 && <span className="text-[11px] text-ink-2">{TILES[k].points} pontos</span>}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div className="space-y-1">
            <h3 className="text-ink-2">Resgate</h3>
            <button type="button" data-testid="tile-tool-room" disabled={!roomPossible} aria-pressed={tool === 'room'} onClick={() => setTool('room')} className={`${onPalette(tool === 'room')} w-full px-2 py-1.5 disabled:opacity-50`}>
              {roomPossible ? 'Sala de Resgate, 3 × 4 ladrilhos' : 'A Sala de Resgate precisa de uma mesa de 4 × 4 ou maior'}
            </button>
          </div>
        </div>

        <div className="flex-1 min-w-0 flex flex-col gap-2 min-h-[320px]">
          <svg
            ref={svgRef}
            data-testid="tile-board"
            viewBox={`${-size.width / 2} ${-size.depth / 2} ${size.width} ${size.depth}`}
            className="flex-1 min-h-[220px] w-full focus:outline-none"
            tabIndex={0}
            role="application"
            aria-label={`Mesa de ${board.cols} por ${board.rows} ladrilhos. Ladrilho ${cellName(board, cell)}: ${tile ? TILES[tile.kind].name : 'vazio'}. Setas mudam de lugar, Enter coloca, R gira, 1 a 4 põem marcas verdes no cruzamento.`}
            onKeyDown={(e) => {
              const move = MOVES[e.key];
              if (move) {
                e.preventDefault();
                setCell(Math.max(0, Math.min(board.rows - 1, row + move[1])) * board.cols + Math.max(0, Math.min(board.cols - 1, col + move[0])));
              } else if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                use(cell);
              } else if (crossing && '1234'.includes(e.key)) setTile(cell, { ...crossing, greens: (crossing.greens ?? 0) ^ (1 << (Number(e.key) - 1)) });
              else if (e.key === 'r' || e.key === 'R') turnTile(cell);
              else if (e.key === 'Delete' || e.key === 'Backspace') setTile(cell, null);
            }}
            onPointerDown={(e) => {
              const at = cellFrom(e);
              if (at >= 0) use(at);
            }}
          >
            <rect x={-size.width / 2} y={-size.depth / 2} width={size.width} height={size.depth} rx={16} fill="#dfe5ec" />
            {board.cells.map((t, i) => {
              const c = tileCenter(board, i);
              return <rect key={i} data-testid={`tile-cell-${cellName(board, i)}`} x={c.x - HALF} y={c.z - HALF} width={TILE_MM} height={TILE_MM} fill={t ? '#f8fafc' : '#eef2f6'} stroke="#a9b4c2" strokeWidth={4} className="cursor-pointer" />;
            })}
            <BoardArt board={board} />
            {board.cells.map((t, i) => {
              if (t?.kind !== 'start') return null;
              const c = tileCenter(board, i);
              return <path key={i} d="M0 -70L-46 20H46Z" transform={`translate(${c.x} ${c.z}) rotate(${t.rot * 90})`} fill="#0284c7" pointerEvents="none" />;
            })}
            <rect x={center.x - HALF + 5} y={center.z - HALF + 5} width={TILE_MM - 10} height={TILE_MM - 10} fill="none" stroke="#2563eb" strokeWidth={10} pointerEvents="none" />
            {crossing &&
              CORNERS.map(([x, z], q) => {
                const on = Boolean((crossing.greens ?? 0) & (1 << q));
                const [px, pz] = crossing.rot === 0 ? [x, z] : crossing.rot === 1 ? [-z, x] : crossing.rot === 2 ? [-x, -z] : [z, -x];
                return (
                  <rect
                    key={q}
                    role="button"
                    aria-label={on ? 'Tirar marca verde' : 'Pôr marca verde'}
                    data-testid={`tile-green-${q}`}
                    x={center.x + px * 68 - 40}
                    y={center.z + pz * 68 - 40}
                    width={80}
                    height={80}
                    rx={10}
                    fill={on ? 'rgba(21,128,61,0.55)' : 'rgba(21,128,61,0.12)'}
                    stroke="#15803d"
                    strokeWidth={5}
                    strokeDasharray={on ? undefined : '14 10'}
                    className="cursor-pointer"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setTile(cell, { ...crossing, greens: (crossing.greens ?? 0) ^ (1 << q) });
                    }}
                  />
                );
              })}
          </svg>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 min-h-8" data-testid="tile-tools">
            <strong className="font-medium text-ink">
              {cellName(board, cell)}: {inRoom(board, cell) ? 'Sala de Resgate' : tile ? TILES[tile.kind].name : 'vazio'}
            </strong>
            {tile && (
              <>
                <button type="button" data-testid="tile-turn" onClick={() => turnTile(cell)} className={`${button} inline-flex items-center gap-1.5`}>
                  <RotateCw className="w-3.5 h-3.5" /> Girar
                </button>
                {tile.kind !== 'start' && tile.kind !== 'finish' && (
                  <label className="flex items-center gap-1.5 text-ink">
                    <input type="checkbox" checked={Boolean(tile.checkpoint)} onChange={(e) => setTile(cell, { ...tile, checkpoint: e.target.checked || undefined })} />
                    Marcador laranja (checkpoint)
                  </label>
                )}
                {crossing && <span className="text-ink-2">Clique nos quadrados tracejados para pôr a marca verde.</span>}
              </>
            )}
            {inRoom(board, cell) && board.room && (
              <button type="button" onClick={() => update({ ...board, room: { ...board.room!, flip: !board.room!.flip } })} className={button}>
                Trocar entrada e saída
              </button>
            )}
            <span className="ml-auto flex flex-wrap items-center gap-2 text-ink-2">
              <label className="flex items-center gap-1.5">
                Mesa
                <select aria-label="Colunas" value={board.cols} onChange={(e) => { setCell(0); update(resize(board, Number(e.target.value), board.rows)); }} className={select}>
                  {Array.from({ length: TILE_GRID.maxCols - TILE_GRID.min + 1 }, (_, i) => <option key={i}>{TILE_GRID.min + i}</option>)}
                </select>
                ×
                <select aria-label="Linhas" value={board.rows} onChange={(e) => { setCell(0); update(resize(board, board.cols, Number(e.target.value))); }} className={select}>
                  {Array.from({ length: TILE_GRID.maxRows - TILE_GRID.min + 1 }, (_, i) => <option key={i}>{TILE_GRID.min + i}</option>)}
                </select>
              </label>
              <label className="flex items-center gap-1.5">
                Rampa
                <select value={board.rampDeg} onChange={(e) => update({ ...board, rampDeg: Number(e.target.value) as TileBoard['rampDeg'] })} className={select}>
                  {RAMP_DEGREES.map((d) => <option key={d} value={d}>{d}°</option>)}
                </select>
              </label>
              <button type="button" disabled={past.length === 0} onClick={() => { setBoard(past.at(-1)!); setPast(past.slice(0, -1)); }} className={button}>
                Desfazer
              </button>
              <button type="button" onClick={() => { setCode(code === null ? encodeTiles(board) : null); setCodeError(false); }} className={button}>
                {code === null ? 'Compartilhar' : 'Fechar texto'}
              </button>
            </span>
          </div>

          {code !== null && (
            <div className="space-y-1.5">
              <label className="block text-ink-2" htmlFor="tile-code">
                Copie este texto para mandar a pista à equipe, ou cole aqui o que você recebeu.
              </label>
              <div className="flex gap-2">
                <input id="tile-code" data-testid="tile-code" value={code} onFocus={(e) => e.target.select()} onChange={(e) => setCode(e.target.value)} className="flex-1 min-w-0 h-8 bg-input border border-line rounded px-2 text-ink select-text" />
                <button type="button" onClick={loadCode} className={button}>
                  Carregar
                </button>
              </div>
              {codeError && <p role="alert" className="text-danger-ink">Este texto não é uma pista de ladrilhos. Confira se ele foi copiado inteiro.</p>}
            </div>
          )}

          <div role="status" data-testid="tile-status" className="space-y-0.5">
            {route.problem ? (
              <p className="text-warn-ink">{route.problem}</p>
            ) : (
              <p className="text-ink">
                Pista pronta: {route.steps.length} ladrilhos no caminho, até {maxTilePoints(board)} pontos{board.room ? ', mais o multiplicador das vítimas' : ''}.
              </p>
            )}
            {warnings.map((w) => (
              <p key={w} className="text-ink-2">
                {w}
              </p>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
