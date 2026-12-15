import { CATALOG_BY_ID, calculateTotalMassGrams } from '@lacor/catalog';
import { useLabStore } from '../store/useLabStore.js';

export function StatusBar() {
  const project = useLabStore((s) => s.project);
  const ercReport = useLabStore((s) => s.ercReport);
  const viewMode = useLabStore((s) => s.viewMode);
  const cursorMm = useLabStore((s) => s.cursorMm);
  const mass = calculateTotalMassGrams(project.circuit.parts, CATALOG_BY_ID);

  return (
    <footer className="h-6 shrink-0 bg-[#14171c] border-t border-[#262c36] px-3 flex items-center justify-between text-[10px] font-mono-tech text-[#8b949e] select-none">
      <div className="flex items-center gap-3">
        <span className="text-[#38bdf8]">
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
        <span className="text-[#6e7681]">
          ATALHOS: [Ctrl+Z] Desfazer · [Ctrl+D] Duplicar · [R] Girar · [Del] Remover · [V] 2D/3D · [W] Fiar
        </span>
      </div>
    </footer>
  );
}
