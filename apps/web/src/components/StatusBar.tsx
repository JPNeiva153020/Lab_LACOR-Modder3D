import { CATALOG_BY_ID, calculateTotalMassGrams } from '@lacor/catalog';
import { useLabStore } from '../store/useLabStore.js';

export function StatusBar() {
  const project = useLabStore((s) => s.project);
  const ercReport = useLabStore((s) => s.ercReport);
  const viewMode = useLabStore((s) => s.viewMode);
  const cursorMm = useLabStore((s) => s.cursorMm);
  const mass = calculateTotalMassGrams(project.circuit.parts, CATALOG_BY_ID);

  return (
    <footer className="h-6 shrink-0 bg-panel border-t border-line px-3 flex max-lg:hidden items-center justify-between whitespace-nowrap overflow-hidden text-[11px] font-mono-tech text-ink-2 select-none">
      <div className="flex items-center gap-3">
        <span className="text-accent-ink">
          {viewMode === '3d' ? 'MODO 3D' : 'MODO 2D PLANO'}
        </span>
        <span>
          X: {cursorMm[0].toFixed(1)} mm · Z: {cursorMm[1].toFixed(1)} mm
        </span>
        <span>
          PEÇAS: {project.circuit.parts.length} · FIOS: {project.circuit.wires.length} · NETS:{' '}
          {ercReport.netlist.nets.length}
        </span>
      </div>
      <div className="flex items-center gap-3">
        <span>MASSA BANCADA: {mass.toFixed(1)} g</span>
        <span className="hidden 2xl:inline text-ink-3">
          ATALHOS: [Ctrl+Z] Desfazer · [Ctrl+D] Duplicar · [R] Girar · [Del] Remover · [V] 2D/3D · [W] Fiar
        </span>
      </div>
    </footer>
  );
}
