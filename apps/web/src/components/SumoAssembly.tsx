import { useMemo, useRef, useState } from 'react';
import { RotateCcw, RotateCw, Trash2 } from 'lucide-react';
import {
  EMPTY_MOUNTS,
  SUMO_BLADES,
  SUMO_FRONTS,
  frontDepthMm,
  sumoFrontId,
  SUMO_EYE_SLOTS,
  SUMO_WEIGHTS_MAX,
  SUMO_WEIGHT_GRAMS,
  eyeGroups,
  fits,
  freeSpot,
  looseMounts,
  sumoPieces,
  sumoRoom,
  turnDirection,
  usualEyeSpot,
  type SumoBuild,
  type SumoEyeSlot,
  type SumoFloor,
  type SumoMounts,
  type SumoPiece,
  type SumoPieceId,
  type SumoSpec,
} from '@lacor/physics-arena';
import { frontPath } from './SumoFronts.js';

const PLAIN = 'min-h-9 px-3 rounded bg-raised hover:bg-raised/70 disabled:opacity-60';
const PRIMARY = 'min-h-9 px-4 rounded bg-accent-solid text-white font-medium disabled:opacity-60';
const SLOTS = Object.keys(SUMO_EYE_SLOTS) as SumoEyeSlot[];
const FLOORS: { id: SumoFloor; name: string }[] = [
  { id: 'base', name: 'Embaixo' },
  { id: 'middle', name: 'Meio' },
  { id: 'top', name: 'Em cima' },
];
const FILL: Record<string, string> = { motors: '#94a3b8', battery: '#1d4ed8', board: '#0a7a49', driver: '#b91c1c', weight: '#6b7280', eye: '#111827' };
const STEPS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

interface Props {
  build: SumoBuild;
  spec: SumoSpec;
  onChange: (part: Partial<SumoBuild>) => void;
}

/** Montagem à mão: a pessoa põe cada peça no chassi, visto de cima. */
export function SumoAssembly({ build, spec, onChange }: Props) {
  const m = build.mounts ?? null;
  const svg = useRef<SVGSVGElement | null>(null);
  const drag = useRef<{ id: SumoPieceId; dx: number; dz: number } | null>(null);
  const [selected, setSelected] = useState<SumoPieceId | null>(null);
  const [floor, setFloor] = useState<SumoFloor>('base');
  const [full, setFull] = useState(false);
  const pieces = useMemo(() => (m ? sumoPieces(build, m) : []), [build, m]);

  // Os grupos de sensores acompanham: o programa pronto só lê o que o robô tem
  const save = (mounts: SumoMounts, part: Partial<SumoBuild> = {}) => onChange({ mounts, eyes: eyeGroups(mounts), ...part });

  if (!m) {
    return (
      <div className="space-y-4" data-testid="sumo-assembly-start">
        <p className="text-ink-2 max-w-[60ch]">
          Ponha cada peça no lugar que você quiser: motores, bateria, placa, ponte H, lastro e sensores. O lugar conta na luta: muda o equilíbrio, a força das
          rodas e o que os sensores enxergam.
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" data-testid="sumo-assembly-empty" className={PRIMARY} onClick={() => save(structuredClone(EMPTY_MOUNTS), { blade: 'nenhuma', rearBlade: false, skirts: false })}>
            Montar do zero
          </button>
          <button type="button" data-testid="sumo-assembly-loose" className={PLAIN} onClick={() => save(looseMounts(build))}>
            Partir deste robô
          </button>
        </div>
      </div>
    );
  }

  const withPiece = (id: SumoPieceId, at: { x: number; z: number; turn?: number }, base: SumoMounts = m): SumoMounts => {
    if (id === 'battery' || id === 'board' || id === 'driver') return { ...base, [id]: { x: at.x, z: at.z } };
    if (id.startsWith('weight:')) return { ...base, weights: base.weights.map((w, i) => (i === Number(id.slice(7)) ? { ...w, x: at.x, z: at.z } : w)) };
    if (id.startsWith('eye:')) {
      const slot = id.slice(4) as SumoEyeSlot;
      return { ...base, eyes: { ...base.eyes, [slot]: { x: at.x, z: at.z, turn: at.turn ?? base.eyes[slot]?.turn ?? 0 } } };
    }
    return base;
  };
  const move = (piece: SumoPiece, x: number, z: number) => {
    if (piece.id === 'motors') {
      if (build.motorCount === 4) return;
      const axleMm = Math.max(-10, Math.min(30, Math.round(z)));
      const moved = { ...piece, z: axleMm };
      if (fits(build, moved, pieces.filter((p) => p.id !== 'motors'))) onChange({ axleMm });
      return;
    }
    const room = sumoRoom(build);
    const inside = (v: number, half: number, size: number) => Math.max(-half + size / 2, Math.min(half - size / 2, Math.round(v)));
    const next = { x: inside(x, room.x, piece.w), z: inside(z, room.z, piece.d) };
    const others = pieces.filter((p) => p.id !== piece.id);
    if (fits(build, { ...piece, ...next }, others)) return save(withPiece(piece.id, next));
    // Encostou em outra peça: desliza no eixo que ainda está livre
    if (fits(build, { ...piece, x: next.x }, others)) save(withPiece(piece.id, { x: next.x, z: piece.z }));
    else if (fits(build, { ...piece, z: next.z }, others)) save(withPiece(piece.id, { x: piece.x, z: next.z }));
  };
  /** Põe uma peça nova no lugar livre mais perto do costumeiro. */
  const place = (id: SumoPieceId, next: SumoMounts, part: Partial<SumoBuild> = {}) => {
    const b = { ...build, ...part };
    const all = sumoPieces(b, next);
    const piece = all.find((p) => p.id === id)!;
    setFull(false);
    if (id !== 'motors') {
      const spot = freeSpot(b, piece, all.filter((p) => p.id !== id));
      if (!spot) return setFull(true);
      next = withPiece(id, { ...spot, turn: piece.turn }, next);
    } else if (!fits(b, piece, all.filter((p) => p.id !== id))) return setFull(true);
    setSelected(id);
    setFloor(piece.floor);
    save(next, part);
  };
  const take = (id: SumoPieceId) => {
    setSelected(null);
    setFull(false);
    if (id === 'motors') return save({ ...m, motors: false });
    if (id === 'battery' || id === 'board' || id === 'driver') return save({ ...m, [id]: null });
    if (id.startsWith('weight:')) return save({ ...m, weights: m.weights.filter((_, i) => i !== Number(id.slice(7))) });
    const eyes = { ...m.eyes };
    delete eyes[id.slice(4) as SumoEyeSlot];
    save({ ...m, eyes });
  };

  const toBoard = (e: { clientX: number; clientY: number }) => {
    const matrix = svg.current?.getScreenCTM();
    if (!matrix) return { x: 0, z: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
    return { x: p.x, z: p.y };
  };
  const active = pieces.find((p) => p.id === selected) ?? null;
  const turnBy = (by: number) => active && active.turn !== undefined && save(withPiece(active.id, { x: active.x, z: active.z, turn: (active.turn + by + 24) % 24 }));
  const weightAt = active?.id.startsWith('weight:') ? Number(active.id.slice(7)) : -1;

  const tray: { key: string; label: string; add: () => void }[] = [
    ...(m.motors ? [] : [{ key: 'motors', label: 'Motores com rodas', add: () => place('motors', { ...m, motors: true }) }]),
    ...(m.battery ? [] : [{ key: 'battery', label: 'Bateria', add: () => place('battery', { ...m, battery: { x: 0, z: 8 } }) }]),
    ...(m.board ? [] : [{ key: 'board', label: 'Placa Arduino', add: () => place('board', { ...m, board: { x: 0, z: 14 } }) }]),
    ...(m.driver ? [] : [{ key: 'driver', label: 'Ponte H', add: () => place('driver', { ...m, driver: { x: 0, z: -14 } }) }]),
    ...(m.weights.length < SUMO_WEIGHTS_MAX
      ? [{ key: 'weight', label: 'Lastro de 60 g', add: () => place(`weight:${m.weights.length}`, { ...m, weights: [...m.weights, { x: 0, z: 0, grams: 60 }] }) }]
      : []),
    ...SLOTS.filter((s) => !m.eyes[s]).map((s) => ({
      key: s,
      label: `Sensor: ${SUMO_EYE_SLOTS[s].name.toLowerCase()}`,
      add: () => place(`eye:${s}`, { ...m, eyes: { ...m.eyes, [s]: usualEyeSpot(build, s) } }),
    })),
    ...(build.blade === 'nenhuma' ? [{ key: 'blade', label: 'Garra de aço', add: () => onChange({ blade: 'aco' }) }] : []),
    ...(build.blade !== 'nenhuma' && !build.rearBlade ? [{ key: 'rear', label: 'Rampa atrás', add: () => onChange({ rearBlade: true }) }] : []),
    ...(build.skirts ? [] : [{ key: 'skirts', label: 'Chapas laterais', add: () => onChange({ skirts: true }) }]),
  ];
  const [hx, hz] = [build.widthMm / 2, build.lengthMm / 2];
  const wheels = pieces.filter((p) => p.id === 'motors');
  const order = (f: SumoFloor) => (f === floor ? 1 : 0);

  return (
    <div className="grid xl:grid-cols-[minmax(0,1fr)_220px] gap-4" data-testid="sumo-assembly">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Andar do robô">
          <span className="text-ink-2">Andar</span>
          {FLOORS.map((f) => (
            <button key={f.id} type="button" aria-pressed={floor === f.id} onClick={() => setFloor(f.id)} className={`min-h-8 px-3 rounded border ${floor === f.id ? 'border-accent bg-accent/15 text-accent-ink' : 'border-line bg-raised'}`}>
              {f.name}
            </button>
          ))}
        </div>
        <div className="min-h-9 flex flex-wrap items-center gap-2" data-testid="sumo-piece-tools">
          {active ? (
            <>
            <strong className="mr-1 font-medium">{active.name}</strong>
            {active.turn !== undefined && (
              <>
                <button type="button" aria-label="Virar para a esquerda" title="Virar para a esquerda" className={PLAIN} onClick={() => turnBy(-1)}>
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button type="button" aria-label="Virar para a direita" title="Virar para a direita" className={PLAIN} onClick={() => turnBy(1)}>
                  <RotateCw className="w-4 h-4" />
                </button>
              </>
            )}
            {weightAt >= 0 && (
              <label className="flex items-center gap-2">
                <input
                  type="range"
                  aria-label="Peso do lastro"
                  min={SUMO_WEIGHT_GRAMS[0]}
                  max={SUMO_WEIGHT_GRAMS[1]}
                  step={5}
                  value={m.weights[weightAt].grams}
                  onChange={(e) => save({ ...m, weights: m.weights.map((w, i) => (i === weightAt ? { ...w, grams: Number(e.target.value) } : w)) })}
                  className="accent-accent"
                />
                <span className="tabular-nums">{m.weights[weightAt].grams} g</span>
              </label>
            )}
            <button type="button" className={`${PLAIN} inline-flex items-center gap-1.5`} onClick={() => take(active.id)}>
              <Trash2 className="w-4 h-4" /> Tirar
            </button>
            </>
          ) : (
            <span className="text-ink-2">Clique numa peça para mexer nela.</span>
          )}
        </div>
        <svg
          ref={svg}
          viewBox="-70 -72 140 144"
          className="w-full max-h-[min(440px,44vh)] rounded bg-canvas touch-none select-none"
          onPointerMove={(e) => {
            const d = drag.current;
            const piece = d && pieces.find((p) => p.id === d.id);
            if (!d || !piece) return;
            const at = toBoard(e);
            move(piece, at.x - d.dx, at.z - d.dz);
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        >
          <text x={0} y={-62} textAnchor="middle" fontSize={5} fill="#9aa5b8">
            Frente
          </text>
          <rect x={-hx} y={-hz} width={build.widthMm} height={build.lengthMm} rx={3} fill="#232a35" stroke="#5b6b83" strokeWidth={0.8} />
          {build.blade !== 'nenhuma' && <path d={frontPath(sumoFrontId(build), hx, -hz - 3, frontDepthMm(SUMO_FRONTS[sumoFrontId(build)].outline) + 6)} fill="#cbd5e1" />}
          {build.rearBlade && <rect x={-hx} y={hz - 3} width={build.widthMm} height={6} fill="#cbd5e1" />}
          {build.skirts && [-1, 1].map((s) => <rect key={s} x={s * hx - 1} y={0} width={2} height={hz - 3} fill="#cbd5e1" />)}
          {wheels.flatMap((w) => [-1, 1].map((s) => <rect key={`${w.z}${s}`} x={s * (hx - 7.5) - 6.5} y={w.z - build.wheelMm / 2} width={13} height={build.wheelMm} rx={2} fill="#0b0d11" stroke="#5b6b83" strokeWidth={0.6} />))}
          {[...pieces]
            .sort((p, q) => order(p.floor) - order(q.floor))
            .map((p, i) => {
              const kind = p.id.split(':')[0];
              const here = p.floor === floor;
              const dir = p.turn === undefined ? null : turnDirection(p.turn);
              return (
                <g
                  key={`${p.id}${i}`}
                  role="button"
                  tabIndex={here ? 0 : -1}
                  aria-label={p.name}
                  aria-pressed={selected === p.id}
                  data-testid={`sumo-piece-${p.id}`}
                  opacity={here ? 1 : 0.28}
                  pointerEvents={here ? undefined : 'none'}
                  className="cursor-grab focus:outline-none"
                  onFocus={() => setSelected(p.id)}
                  onPointerDown={(e) => {
                    const at = toBoard(e);
                    setSelected(p.id);
                    drag.current = { id: p.id, dx: at.x - p.x, dz: at.z - p.z };
                    svg.current?.setPointerCapture(e.pointerId);
                  }}
                  onKeyDown={(e) => {
                    const step = STEPS[e.key];
                    if (step) {
                      e.preventDefault();
                      move(p, p.x + step[0], p.z + step[1]);
                    } else if (e.key === 'Delete' || e.key === 'Backspace') take(p.id);
                  }}
                >
                  {dir && <path d={`M${p.x} ${p.z}L${p.x + dir.dx * 60 - dir.dz * 8} ${p.z + dir.dz * 60 + dir.dx * 8}L${p.x + dir.dx * 60 + dir.dz * 8} ${p.z + dir.dz * 60 - dir.dx * 8}Z`} fill="#f59e0b" opacity={selected === p.id ? 0.35 : 0.12} pointerEvents="none" />}
                  <rect
                    x={p.x - p.w / 2}
                    y={p.z - p.d / 2}
                    width={p.w}
                    height={p.d}
                    rx={1.5}
                    fill={FILL[kind]}
                    stroke={selected === p.id ? '#fff' : '#0b0d11'}
                    strokeWidth={selected === p.id ? 1.2 : 0.5}
                    transform={p.turn ? `rotate(${p.turn * 15} ${p.x} ${p.z})` : undefined}
                  />
                  {p.w >= 28 && (
                    <text x={p.x} y={p.z + 1.6} textAnchor="middle" fontSize={4.6} fill="#fff" pointerEvents="none">
                      {kind === 'weight' ? `${m.weights[Number(p.id.slice(7))].grams} g` : p.name}
                    </text>
                  )}
                </g>
              );
            })}
          {pieces.length > 0 && (
            <g pointerEvents="none" transform={`translate(${spec.sideOffMm} ${spec.centerMm})`}>
              <circle r={2.6} fill="none" stroke="#fbbf24" strokeWidth={0.9} />
              <path d="M-4.5 0H4.5M0 -4.5V4.5" stroke="#fbbf24" strokeWidth={0.7} />
            </g>
          )}
        </svg>
        <p className="text-[12px] text-ink-2">Arraste as peças. A mira amarela é o centro do peso: perto do eixo das rodas, o robô agarra mais.</p>
      </div>
      <div className="space-y-3">
        <h4 className="font-medium">Peças para colocar</h4>
        {full && (
          <p role="alert" className="text-warn-ink">
            Não há espaço livre para esta peça. Mova ou tire outra do mesmo andar.
          </p>
        )}
        <div className="flex flex-wrap xl:flex-col gap-1.5">
          {tray.map((t) => (
            <button key={t.key} type="button" data-testid={`sumo-add-${t.key}`} className={`${PLAIN} text-left`} onClick={t.add}>
              {t.label}
            </button>
          ))}
        </div>
        {build.blade !== 'nenhuma' && <p className="text-[12px] text-ink-2">Garra: {SUMO_FRONTS[sumoFrontId(build)].name}, {SUMO_BLADES[build.blade].name.toLowerCase()}: mude na aba Garra. Tipo de motor, pneu e bateria ficam nas outras abas.</p>}
        <button type="button" className={PLAIN} onClick={() => onChange({ mounts: null })}>
          Deixar a oficina arrumar
        </button>
      </div>
    </div>
  );
}
