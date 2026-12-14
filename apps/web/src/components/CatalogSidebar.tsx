import { Plus } from 'lucide-react';
import { CATALOG_COMPONENTS } from '@lacor/catalog';
import { useLabStore } from '../store/useLabStore.js';

const CATEGORY_LABEL: Record<string, string> = {
  mcu: 'Microcontroladores',
  base: 'Base & Protoboard',
  sensor: 'Sensores',
  actuator: 'Atuadores',
  indicator: 'Sinalização',
  passive: 'Passivos',
};

export function CatalogSidebar() {
  const leftOpen = useLabStore((s) => s.leftOpen);
  const addPart = useLabStore((s) => s.addPart);

  if (!leftOpen) return null;

  return (
    <aside className="w-[244px] shrink-0 bg-[#16191f] border-r border-[#262c36] flex flex-col select-none">
      <div className="px-3 py-2 border-b border-[#262c36] flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8b949e]">
          Catálogo LACOR v0.1
        </span>
        <span className="font-mono-tech text-[10px] text-[#6e7681]">
          {CATALOG_COMPONENTS.length} peças
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {CATALOG_COMPONENTS.map((comp) => (
          <button
            key={comp.id}
            type="button"
            onClick={() => addPart(comp.id)}
            className="w-full text-left p-2 rounded bg-[#111317] hover:bg-[#1c212b] border border-[#242a35] hover:border-[#38bdf8]/60 transition-colors group"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[12px] font-medium text-[#e6edf3] truncate">
                {comp.name}
              </span>
              <Plus className="w-3.5 h-3.5 text-[#6e7681] group-hover:text-[#38bdf8] shrink-0" />
            </div>

            <div className="mt-1 flex items-center justify-between text-[10px] font-mono-tech text-[#8b949e]">
              <span>
                {comp.physical.dimensionsMm.width}×{comp.physical.dimensionsMm.depth} mm ·{' '}
                {comp.physical.massGrams} g
              </span>
              <span
                className={`px-1 py-0.2 rounded uppercase ${
                  comp.tier === 'free'
                    ? 'bg-[#22c55e]/15 text-[#86efac]'
                    : 'bg-[#38bdf8]/15 text-[#7dd3fc]'
                }`}
              >
                {comp.tier === 'free' ? 'Free' : 'Pro/LACOR'}
              </span>
            </div>

            <div className="mt-1 text-[10px] text-[#6e7681]">
              {CATEGORY_LABEL[comp.category] ?? comp.category}
            </div>
          </button>
        ))}
      </div>
    </aside>
  );
}
