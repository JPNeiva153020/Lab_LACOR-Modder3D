import { Moon, Sun } from 'lucide-react';
import { useLabStore } from '../store/useLabStore.js';

const WIRE_PALETTE: [string, string][] = [
  ['#ef4444', 'vermelho'],
  ['#1f2937', 'preto'],
  ['#22c55e', 'verde'],
  ['#eab308', 'amarelo'],
  ['#38bdf8', 'azul'],
  ['#a855f7', 'roxo'],
];

/** Controles que só valem no modo atual. Ficam na bancada para a TopBar caber em 1280 px. */
export function BenchContextBar() {
  const viewMode = useLabStore((s) => s.viewMode);
  const theme2d = useLabStore((s) => s.theme2d);
  const toolMode = useLabStore((s) => s.toolMode);
  const wireColor = useLabStore((s) => s.wireColor);
  const lab = useLabStore.getState();
  const wiring = toolMode === 'wire';
  if (!wiring && viewMode !== '2d') return null;

  return (
    <div className="absolute top-12 left-3 h-9 px-1.5 rounded bg-panel border border-line flex items-center gap-1">
      {wiring && (
        <div className="flex items-center" role="group" aria-label="Cor do fio">
          {WIRE_PALETTE.map(([hex, label]) => (
            <button
              key={hex}
              type="button"
              onClick={() => lab.setWireColor(hex)}
              aria-label={`Fio ${label}`}
              aria-pressed={wireColor === hex}
              title={`Fio ${label}`}
              className="w-7 h-7 grid place-items-center rounded hover:bg-raised"
            >
              <span
                className={`w-4 h-4 rounded-full border-2 ${
                  wireColor === hex ? 'border-ink' : 'border-ink-3/50'
                }`}
                style={{ backgroundColor: hex }}
              />
            </button>
          ))}
        </div>
      )}
      {viewMode === '2d' && (
        <button
          type="button"
          data-testid="btn-theme-2d"
          onClick={lab.toggleTheme2d}
          className="h-7 px-2 rounded text-[12px] text-ink-2 hover:bg-raised hover:text-ink flex items-center gap-1.5"
        >
          {theme2d === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          {theme2d === 'dark' ? 'Papel claro' : 'Fundo escuro'}
        </button>
      )}
    </div>
  );
}
