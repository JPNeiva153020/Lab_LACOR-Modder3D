import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Eraser, LayoutGrid, Pencil, Plus, Redo2, RotateCw, Undo2, X } from 'lucide-react';
import {
  OBR_RULES,
  RAMP_DEGREES,
  ROOM_COLS,
  ROOM_ROWS,
  TILES,
  TILE_GRID,
  TILE_MM,
  boardSize,
  cellName,
  decodeTiles,
  emptyBoard,
  encodeTiles,
  inRoom,
  maxTilePoints,
  roomFits,
  ruleWarnings,
  tileCenter,
  tileRoute,
  tileWarnings,
  type Heading,
  type ObrRule,
  type OwnPath,
  type Tile,
  type TileBoard,
  type TileKind,
} from '@lacor/physics-arena';
import { BoardArt, TilePicture } from './TileArt.js';
import { OwnTileEditor } from './OwnTileEditor.js';
import { TrackGallery } from './TrackGallery.js';
import { downloadPicture, readOwnTiles, readRule, saveOwnTiles, saveRule } from './trackShelf.js';

const GROUPS: { name: string; kinds: TileKind[] }[] = [
  { name: 'Retas', kinds: ['straight', 'wave', 'weave', 'zigSoft', 'zigzag', 'zigTight', 'detour', 'sharpS', 'stairs', 'crenel', 'arrow', 'arch', 'spike', 'saw'] },
  { name: 'Curvas', kinds: ['curve', 'corner', 'chamfer', 'diagonal', 'step', 'longWay', 'twinCurve', 'twinDiagonal', 'twinMix'] },
  { name: 'Gaps', kinds: ['gapShort', 'gap', 'gapLong', 'gapMax', 'gaps', 'gaps3', 'gapOff', 'gapCurve'] },
  { name: 'Cruzamentos', kinds: ['cross', 'tee', 'roundRight', 'roundAhead', 'roundLong', 'plaza'] },
  { name: 'Perigos', kinds: ['obstacle', 'seesaw', 'ramp', 'rampGap', 'bump', 'bumps', 'bumpSkew', 'bumpsSkew', 'bumpCurve', 'gate', 'debris', 'debrisCurve', 'corridor'] },
];
const OWN = 'Criados';
const HALF = TILE_MM / 2;
const MOVES: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
/** Cantos do cruzamento, sem girar: cima-direita, baixo-direita, baixo-esquerda, cima-esquerda. */
const CORNERS = [[1, -1], [1, 1], [-1, 1], [-1, -1]] as const;
const button = 'min-h-8 px-2.5 rounded text-[12px] text-ink bg-raised hover:bg-raised/70 disabled:opacity-40';

type Tool = TileKind | 'room' | 'erase' | 'pick';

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
  const [future, setFuture] = useState<TileBoard[]>([]);
  const [group, setGroup] = useState(GROUPS[0].name);
  const [gallery, setGallery] = useState(false);
  const [own, setOwn] = useState<OwnPath[]>(readOwnTiles);
  /** Qual ladrilho criado está na mão. */
  const [ownAt, setOwnAt] = useState(0);
  const [creating, setCreating] = useState(false);
  const [rule, setRule] = useState<ObrRule>(readRule);
  const [cell, setCell] = useState(() => Math.max(0, initial.cells.findIndex((t) => t?.kind === 'start')));
  const [code, setCode] = useState<string | null>(null);
  const [codeError, setCodeError] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  useEffect(() => rootRef.current?.focus(), []);

  const route = tileRoute(board);
  const warnings = useMemo(() => [...ruleWarnings(board, rule), ...tileWarnings(board)], [board, rule]);
  const size = boardSize(board);
  const tile = inRoom(board, cell) ? null : board.cells[cell];
  const [col, row] = [cell % board.cols, Math.floor(cell / board.cols)];

  const update = (next: TileBoard) => {
    setPast((old) => [...old.slice(-49), board]);
    setFuture([]);
    setBoard(next);
  };
  const undo = () => {
    if (past.length === 0) return;
    setFuture([board, ...future]);
    setBoard(past.at(-1)!);
    setPast(past.slice(0, -1));
  };
  const redo = () => {
    if (future.length === 0) return;
    setPast([...past, board]);
    setBoard(future[0]);
    setFuture(future.slice(1));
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
    const shape = kind === 'own' ? { path: own[ownAt] } : {};
    const made: Tile = { kind, rot: 0, ...shape };
    if (kind === 'start') return made;
    const tries = ([0, 1, 2, 3] as Heading[]).map((rot): [Tile, number] => {
      const cells = board.cells.map((t, i) => (i === at ? { kind, rot, ...shape } : t));
      const { steps, closed } = tileRoute({ ...board, cells });
      // Cada giro que avança mais na linha é um encaixe melhor
      return [{ kind, rot, ...shape }, steps.length + (closed ? 100 : 0)];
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

  const keepOwn = (list: OwnPath[]) => {
    setOwn(list);
    saveOwnTiles(list);
  };
  const piece = (k: TileKind) => (
    <button key={k} type="button" data-testid={`tile-tool-${k}`} aria-pressed={tool === k} onClick={() => setTool(k)} className={onPalette(tool === k)}>
      <TilePicture kind={k} />
      <span className="min-w-0">
        <span className="block leading-tight">{TILES[k].name}</span>
        {TILES[k].points > 0 && <span className="text-[11px] text-ink-2">{TILES[k].points} pontos</span>}
        {TILES[k].training && <span className="block text-[11px] text-ink-2">só treino</span>}
      </span>
    </button>
  );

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
        if (!(e.ctrlKey || e.metaKey) || e.target instanceof HTMLInputElement) return;
        const key = e.key.toLowerCase();
        if (key === 'z') (e.shiftKey ? redo : undo)();
        else if (key === 'y') redo();
      }}
      className="absolute inset-0 z-20 bg-panel flex flex-col p-3 gap-2 text-[12px] overflow-y-auto focus:outline-none"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-[14px] font-medium text-ink mr-auto">Montar pista da OBR</h2>
        <button type="button" data-testid="tile-gallery" onClick={() => setGallery(true)} className="min-h-8 px-3 rounded text-[12px] font-medium text-accent-ink bg-accent/15 hover:bg-accent/25 inline-flex items-center gap-1.5">
          <LayoutGrid className="w-3.5 h-3.5" /> Pistas prontas e sorteio
        </button>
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
          <div className="grid grid-cols-2 gap-1.5">{(['start', 'finish'] as const).map(piece)}</div>
          <div role="tablist" aria-label="Tipos de ladrilho" className="flex flex-wrap gap-1">
            {[...GROUPS.map((g) => g.name), OWN].map((name) => (
              <button key={name} type="button" role="tab" data-testid={`tile-group-${name}`} aria-selected={group === name} onClick={() => setGroup(name)} className={`min-h-7 px-2.5 rounded-full ${group === name ? 'bg-accent-solid text-white' : 'bg-raised text-ink-2 hover:text-ink'}`}>
                {name}
              </button>
            ))}
          </div>
          <div role="tabpanel" className="grid grid-cols-2 gap-1.5">
            {GROUPS.find((g) => g.name === group)?.kinds.map(piece)}
            {group === OWN &&
              own.map((path, i) => {
                const on = tool === 'own' && ownAt === i;
                return (
                  <div key={i} className="relative">
                    <button type="button" data-testid={`tile-own-${i}`} aria-pressed={on} onClick={() => { setOwnAt(i); setTool('own'); }} className={`${onPalette(on)} w-full`}>
                      <TilePicture kind="own" path={path} />
                      <span>Meu {i + 1}</span>
                    </button>
                    <button type="button" aria-label={`Tirar meu ladrilho ${i + 1} da lista`} onClick={() => { keepOwn(own.filter((_, k) => k !== i)); if (tool === 'own') setTool('pick'); setOwnAt(0); }} className="absolute top-0.5 right-0.5 p-1 rounded text-ink-2 hover:text-ink">
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            {group === OWN && (
              <button type="button" data-testid="tile-create" onClick={() => setCreating(true)} className={`${onPalette(false)} min-h-11 border-dashed justify-center`}>
                <Plus className="w-4 h-4" /> Criar ladrilho
              </button>
            )}
          </div>
          {group === OWN && <p className="text-ink-2">Desenhe a linha como quiser. O ladrilho fica guardado neste aparelho e vai junto no texto da pista.</p>}
          <button type="button" data-testid="tile-tool-room" disabled={!roomPossible} aria-pressed={tool === 'room'} onClick={() => setTool('room')} className={`${onPalette(tool === 'room')} w-full px-2 py-1.5 disabled:opacity-50`}>
            {roomPossible ? 'Sala de Resgate, 3 × 4 ladrilhos' : 'A Sala de Resgate precisa de uma mesa de 4 × 4 ou maior'}
          </button>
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
                {tile.kind === 'own' && tile.path && (
                  <button type="button" onClick={() => setCreating(true)} className={`${button} inline-flex items-center gap-1.5`}>
                    <Pencil className="w-3.5 h-3.5" /> Copiar e mudar
                  </button>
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
                Prova
                <select data-testid="tile-rule" value={rule} onChange={(e) => { const next = e.target.value as ObrRule; setRule(next); saveRule(next); }} className={select}>
                  {(Object.keys(OBR_RULES) as ObrRule[]).map((id) => <option key={id} value={id}>{OBR_RULES[id].name}</option>)}
                </select>
              </label>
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
              <button type="button" aria-label="Desfazer" title="Desfazer (Ctrl+Z)" disabled={past.length === 0} onClick={undo} className={button}>
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button type="button" data-testid="tile-redo" aria-label="Refazer" title="Refazer (Ctrl+Y)" disabled={future.length === 0} onClick={redo} className={button}>
                <Redo2 className="w-3.5 h-3.5" />
              </button>
              <button type="button" data-testid="tile-picture" title="Baixar a pista como imagem" onClick={() => svgRef.current && void downloadPicture(svgRef.current, size)} className={`${button} inline-flex items-center gap-1.5`}>
                <Download className="w-3.5 h-3.5" /> Imagem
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
      {gallery && (
        <TrackGallery
          current={route.problem ? null : board}
          onClose={() => setGallery(false)}
          onEmpty={() => { load(emptyBoard(board.cols, board.rows)); setGallery(false); }}
          onPick={(next) => { load(next); setGallery(false); }}
        />
      )}
      {creating && (
        <OwnTileEditor
          initial={tile?.path}
          onClose={() => setCreating(false)}
          onSave={(path) => {
            keepOwn([...own, path]);
            setOwnAt(own.length);
            setGroup(OWN);
            setTool('own');
            setCreating(false);
          }}
        />
      )}
    </div>
  );
}
