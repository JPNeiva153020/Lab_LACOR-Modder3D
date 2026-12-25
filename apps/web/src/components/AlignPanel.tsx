import { alignMoves, distributeMoves, type AlignTo, type Box, type Moves } from '../scene/align.js';

const AXES: Array<[axis: 0 | 1 | 2, name: string, labels: Record<AlignTo, string>]> = [
  [0, 'Lados', { min: 'Esquerda', center: 'Meio', max: 'Direita' }],
  [2, 'Frente', { min: 'Frente', center: 'Meio', max: 'Trás' }],
  [1, 'Altura', { min: 'Base', center: 'Meio', max: 'Topo' }],
];

/** Aparece com duas ou mais peças escolhidas. */
export function AlignPanel({ boxes, count, onMove }: { boxes: () => Box[]; count: number; onMove: (moves: Moves) => void }) {
  if (count < 2) return null;
  const button = 'min-h-7 rounded bg-raised hover:bg-raised/70 text-ink text-[11px] px-1';
  return (
    <section data-testid="align-panel" aria-label="Alinhar" className="p-2 rounded bg-input border border-line space-y-1.5 text-[12px]">
      <p className="text-ink">{count} selecionadas</p>
      <p className="text-ink-2 leading-snug">A primeira que você escolheu fica parada, e as outras vão até ela.</p>
      {AXES.map(([axis, name, labels]) => (
        <div key={axis} className="grid grid-cols-[44px_1fr_1fr_1fr] gap-1 items-center">
          <span className="text-ink-2 text-[11px]">{name}</span>
          {(['min', 'center', 'max'] as const).map((to) => (
            <button key={to} type="button" data-testid={`align-${axis}-${to}`} className={button} onClick={() => onMove(alignMoves(boxes(), axis, to))}>
              {labels[to]}
            </button>
          ))}
        </div>
      ))}
      {count > 2 && (
        <div className="grid grid-cols-[44px_1fr_1fr_1fr] gap-1 items-center">
          <span className="text-ink-2 text-[11px]">Espaçar</span>
          {AXES.map(([axis, name]) => (
            <button key={axis} type="button" data-testid={`distribute-${axis}`} className={button} onClick={() => onMove(distributeMoves(boxes(), axis))}>
              {name}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
