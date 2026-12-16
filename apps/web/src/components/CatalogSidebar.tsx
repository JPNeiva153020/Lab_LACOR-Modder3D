import { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { CATALOG_COMPONENTS } from '@lacor/catalog';
import { useLabStore } from '../store/useLabStore.js';

const CATEGORY_LABEL: Record<string, string> = {
  mcu: 'Microcontroladores',
  base: 'Base & Energia',
  sensor: 'Sensores',
  actuator: 'Atuadores',
  indicator: 'Sinalização',
  passive: 'Passivos',
};

const CATEGORY_PILLS: Array<{ id: string; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'mcu', label: 'MCU' },
  { id: 'sensor', label: 'Sensores' },
  { id: 'actuator', label: 'Atuadores' },
  { id: 'indicator', label: 'Sinal' },
  { id: 'passive', label: 'Passivos' },
  { id: 'base', label: 'Base' },
];

function ComponentThumbSvg({ componentId }: { componentId: string }) {
  switch (componentId) {
    case 'board.arduino.uno':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <rect x="4" y="6" width="28" height="24" rx="2" fill="#0b6e80" stroke="#38bdf8" strokeWidth="1" />
          <rect x="2" y="10" width="6" height="6" rx="1" fill="#cbd5e1" />
          <rect x="2" y="21" width="6" height="5" rx="1" fill="#1e293b" />
          <rect x="13" y="18" width="14" height="5" rx="0.8" fill="#181c22" />
          <line x1="10" y1="8.5" x2="29" y2="8.5" stroke="#111827" strokeWidth="2.2" />
          <line x1="10" y1="27.5" x2="29" y2="27.5" stroke="#111827" strokeWidth="2.2" />
        </svg>
      );
    case 'board.heltec.lora32_v3':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <rect x="5" y="9" width="26" height="18" rx="2" fill="#1f242d" stroke="#64748b" strokeWidth="1" />
          <rect x="9" y="13" width="13" height="10" rx="1" fill="#07131e" stroke="#38bdf8" strokeWidth="1" />
          <line x1="11" y1="16" x2="20" y2="16" stroke="#38bdf8" strokeWidth="1.2" />
          <line x1="11" y1="19" x2="17" y2="19" stroke="#7dd3fc" strokeWidth="1.2" />
          <rect x="24" y="14" width="5" height="8" rx="0.6" fill="#cbd5e1" />
        </svg>
      );
    case 'base.breadboard.400':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <rect x="3" y="7" width="30" height="22" rx="2" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
          <line x1="6" y1="10" x2="30" y2="10" stroke="#ef4444" strokeWidth="1.2" />
          <line x1="6" y1="26" x2="30" y2="26" stroke="#2563eb" strokeWidth="1.2" />
          <rect x="5" y="17" width="26" height="2" fill="#cbd5e1" />
          <g fill="#334155">
            <circle cx="9" cy="14" r="1" /><circle cx="14" cy="14" r="1" /><circle cx="19" cy="14" r="1" /><circle cx="24" cy="14" r="1" /><circle cx="27" cy="14" r="1" />
            <circle cx="9" cy="22" r="1" /><circle cx="14" cy="22" r="1" /><circle cx="19" cy="22" r="1" /><circle cx="24" cy="22" r="1" /><circle cx="27" cy="22" r="1" />
          </g>
        </svg>
      );
    case 'indicator.led.5mm':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <line x1="14" y1="22" x2="14" y2="33" stroke="#cbd5e1" strokeWidth="1.8" />
          <line x1="22" y1="22" x2="22" y2="30" stroke="#cbd5e1" strokeWidth="1.8" />
          <path d="M11 22 V14 A7 7 0 0 1 25 14 V22 Z" fill="#ef4444" stroke="#fca5a5" strokeWidth="1" />
          <rect x="9.5" y="21" width="17" height="2.6" rx="1" fill="#dc2626" />
          <circle cx="16" cy="13" r="2.2" fill="#ffffff" opacity="0.65" />
        </svg>
      );
    case 'passive.resistor.tht':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <line x1="2" y1="18" x2="34" y2="18" stroke="#cbd5e1" strokeWidth="2" />
          <rect x="8" y="12.5" width="20" height="11" rx="4" fill="#dfc08a" stroke="#a68452" strokeWidth="1" />
          <rect x="11.5" y="12.8" width="2.5" height="10.4" fill="#dc2626" />
          <rect x="16" y="12.8" width="2.5" height="10.4" fill="#dc2626" />
          <rect x="20.5" y="12.8" width="2.5" height="10.4" fill="#7c2d12" />
          <rect x="24.5" y="12.8" width="2" height="10.4" fill="#eab308" />
        </svg>
      );
    case 'sensor.sht31':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <rect x="6" y="8" width="24" height="20" rx="2" fill="#6b21a8" stroke="#c084fc" strokeWidth="1" />
          <rect x="14" y="13" width="8" height="8" rx="1" fill="#f8fafc" />
          <circle cx="10" cy="12" r="1.6" fill="#eab308" />
          <circle cx="26" cy="12" r="1.6" fill="#eab308" />
        </svg>
      );
    case 'actuator.servo.mg995':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <rect x="6" y="12" width="24" height="18" rx="1.5" fill="#1e242d" stroke="#64748b" strokeWidth="1" />
          <rect x="9" y="16" width="18" height="9" rx="1" fill="#0f3d7a" />
          <circle cx="22" cy="9" r="3.5" fill="#e2e8f0" />
          <rect x="12" y="7.5" width="12" height="3" rx="1.5" fill="#f8fafc" />
        </svg>
      );
    case 'input.button.tactile':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <rect x="9" y="9" width="18" height="18" rx="2" fill="#cbd5e1" stroke="#64748b" strokeWidth="1" />
          <circle cx="18" cy="18" r="5.5" fill="#1e293b" stroke="#38bdf8" strokeWidth="1" />
          <circle cx="12" cy="12" r="1.2" fill="#334155" /><circle cx="24" cy="12" r="1.2" fill="#334155" />
          <circle cx="12" cy="24" r="1.2" fill="#334155" /><circle cx="24" cy="24" r="1.2" fill="#334155" />
        </svg>
      );
    case 'indicator.buzzer.piezo':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <circle cx="18" cy="18" r="12" fill="#181c22" stroke="#64748b" strokeWidth="1.2" />
          <circle cx="18" cy="18" r="3.5" fill="#090b0f" stroke="#d4af37" strokeWidth="1" />
          <text x="10.5" y="20.5" fill="#f8fafc" fontSize="8" fontWeight="bold">+</text>
        </svg>
      );
    case 'display.oled.ssd1306':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <rect x="5" y="5" width="26" height="26" rx="2" fill="#0f3566" stroke="#38bdf8" strokeWidth="1" />
          <rect x="7" y="11" width="22" height="15" rx="1" fill="#030712" />
          <rect x="8.5" y="12.5" width="19" height="3" fill="#facc15" />
          <line x1="9" y1="19" x2="25" y2="19" stroke="#38bdf8" strokeWidth="1.6" />
          <line x1="9" y1="22.5" x2="20" y2="22.5" stroke="#7dd3fc" strokeWidth="1.4" />
        </svg>
      );
    case 'sensor.hcsr04':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <rect x="3" y="10" width="30" height="16" rx="2" fill="#0c4a8a" stroke="#60a5fa" strokeWidth="1" />
          <circle cx="11" cy="18" r="5.2" fill="#cbd5e1" stroke="#334155" strokeWidth="1" />
          <circle cx="25" cy="18" r="5.2" fill="#cbd5e1" stroke="#334155" strokeWidth="1" />
          <circle cx="11" cy="18" r="3" fill="#1e293b" />
          <circle cx="25" cy="18" r="3" fill="#1e293b" />
        </svg>
      );
    case 'input.potentiometer.10k':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <circle cx="18" cy="17" r="10" fill="#1d4ed8" stroke="#60a5fa" strokeWidth="1" />
          <circle cx="18" cy="17" r="6" fill="#1e242d" />
          <line x1="18" y1="17" x2="22" y2="12" stroke="#f8fafc" strokeWidth="2" strokeLinecap="round" />
          <line x1="13" y1="27" x2="13" y2="33" stroke="#cbd5e1" strokeWidth="1.8" />
          <line x1="18" y1="27" x2="18" y2="33" stroke="#cbd5e1" strokeWidth="1.8" />
          <line x1="23" y1="27" x2="23" y2="33" stroke="#cbd5e1" strokeWidth="1.8" />
        </svg>
      );
    case 'driver.l298n':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <rect x="5" y="5" width="26" height="26" rx="2" fill="#991b1b" stroke="#f87171" strokeWidth="1" />
          <rect x="10" y="7" width="16" height="10" rx="1" fill="#181c22" />
          <rect x="8" y="23" width="10" height="5" fill="#2563eb" />
          <circle cx="24" cy="21" r="2.6" fill="#111827" stroke="#cbd5e1" strokeWidth="0.8" />
        </svg>
      );
    case 'actuator.motor.tt':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <rect x="4" y="13" width="8" height="10" rx="1.5" fill="#cbd5e1" />
          <rect x="11" y="11" width="14" height="14" rx="1.5" fill="#eab308" stroke="#ca8a04" strokeWidth="1" />
          <circle cx="27" cy="18" r="7.5" fill="#181b20" stroke="#eab308" strokeWidth="2" />
          <circle cx="27" cy="18" r="2.2" fill="#f8fafc" />
        </svg>
      );
    case 'power.battery.4xaa':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <rect x="5" y="6" width="26" height="24" rx="2" fill="#171a20" stroke="#475569" strokeWidth="1" />
          {[9, 14, 19, 24].map((y) => (
            <g key={y}>
              <rect x="8" y={y} width="14" height="3.4" rx="0.8" fill="#334155" />
              <rect x="22" y={y} width="6" height="3.4" rx="0.8" fill="#d97706" />
            </g>
          ))}
        </svg>
      );
    case 'actuator.motor.fa130':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <rect x="11" y="12" width="16" height="12" rx="3" fill="#cbd5e1" stroke="#64748b" strokeWidth="1" />
          <rect x="26" y="13" width="4" height="10" rx="1" fill="#e7e2d3" />
          <line x1="4" y1="18" x2="11" y2="18" stroke="#94a3b8" strokeWidth="1.8" />
          <ellipse cx="6.5" cy="11" rx="2" ry="6" fill="#facc15" />
          <ellipse cx="6.5" cy="25" rx="2" ry="6" fill="#facc15" />
          <circle cx="6.5" cy="18" r="2.2" fill="#eab308" />
        </svg>
      );
    case 'passive.capacitor.ceramic':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <line x1="13" y1="21" x2="13" y2="33" stroke="#cbd5e1" strokeWidth="1.8" />
          <line x1="23" y1="21" x2="23" y2="33" stroke="#cbd5e1" strokeWidth="1.8" />
          <circle cx="18" cy="15" r="8.5" fill="#d97706" stroke="#f59e0b" strokeWidth="1" />
          <text x="18" y="17.5" textAnchor="middle" fill="#111827" fontSize="6.5" fontWeight="bold" fontFamily="monospace">104</text>
        </svg>
      );
    case 'passive.capacitor.electrolytic':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <line x1="14" y1="24" x2="14" y2="33" stroke="#cbd5e1" strokeWidth="1.8" />
          <line x1="22" y1="24" x2="22" y2="31" stroke="#cbd5e1" strokeWidth="1.8" />
          <rect x="10" y="7" width="16" height="18" rx="2" fill="#1e293b" stroke="#64748b" strokeWidth="1" />
          <rect x="21" y="7.5" width="4.5" height="17" fill="#cbd5e1" />
          <line x1="22.3" y1="13" x2="24.2" y2="13" stroke="#111827" strokeWidth="1.4" />
          <line x1="22.3" y1="19" x2="24.2" y2="19" stroke="#111827" strokeWidth="1.4" />
        </svg>
      );
    case 'power.battery.lipo2s':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <rect x="4" y="9" width="24" height="18" rx="2" fill="#181c24" stroke="#f97316" strokeWidth="1.2" />
          <rect x="7" y="12" width="18" height="12" rx="1" fill="#f97316" />
          <text x="16" y="20.5" textAnchor="middle" fill="#111827" fontSize="7.5" fontWeight="bold" fontFamily="monospace">2S</text>
          <line x1="28" y1="14" x2="34" y2="14" stroke="#ef4444" strokeWidth="2" />
          <line x1="28" y1="22" x2="34" y2="22" stroke="#475569" strokeWidth="2" />
        </svg>
      );
    case 'sensor.ir.line_5ch':
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <rect x="3" y="11" width="30" height="14" rx="2" fill="#181c24" stroke="#64748b" strokeWidth="1" />
          {[7, 12.5, 18, 23.5, 29].map((x) => (
            <g key={x}>
              <rect x={x - 1.8} y="15" width="3.6" height="5" rx="0.6" fill="#2563eb" />
              <circle cx={x} cy="22" r="1.1" fill="#22c55e" />
            </g>
          ))}
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
          <rect x="6" y="9" width="24" height="18" rx="2" fill="#1d4ed8" stroke="#93c5fd" strokeWidth="1" />
          <text x="18" y="20.5" textAnchor="middle" fill="#ffffff" fontSize="8" fontFamily="monospace">5↔3V</text>
        </svg>
      );
  }
}

export function CatalogSidebar() {
  const leftOpen = useLabStore((s) => s.leftOpen);
  const addPart = useLabStore((s) => s.addPart);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CATALOG_COMPONENTS.filter((comp) => {
      if (categoryFilter !== 'all' && comp.category !== categoryFilter) return false;
      if (!q) return true;
      const hay = `${comp.name} ${comp.shortName} ${comp.id} ${comp.description} ${CATEGORY_LABEL[comp.category] ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [query, categoryFilter]);

  if (!leftOpen) return null;

  return (
    <aside className="w-[252px] shrink-0 bg-[#16191f] border-r border-[#262c36] flex flex-col select-none">
      <div className="px-3 py-2 border-b border-[#262c36] flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8b949e]">
          Catálogo LACOR
        </span>
        <span className="font-mono-tech text-[10px] text-[#6e7681]">
          {filtered.length}/{CATALOG_COMPONENTS.length} peças
        </span>
      </div>

      {/* Search Bar & Category Chips */}
      <div className="p-2 border-b border-[#262c36] space-y-1.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#6e7681] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            data-testid="catalog-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Pesquisar peça (LED, ESP32, L298N...)"
            className="w-full h-7 pl-7 pr-6 rounded bg-[#111317] border border-[#2a313d] text-[11px] text-[#e6edf3] placeholder-[#6e7681] focus:outline-none focus:border-[#38bdf8]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#6e7681] hover:text-[#e6edf3]"
              title="Limpar pesquisa"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1">
          {CATEGORY_PILLS.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-1.5 py-0.5 rounded text-[9px] font-mono-tech border transition-colors ${
                categoryFilter === cat.id
                  ? 'bg-[#38bdf8]/20 border-[#38bdf8]/60 text-[#7dd3fc]'
                  : 'bg-[#111317] border-[#262c36] text-[#8b949e] hover:text-[#e6edf3]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {filtered.length === 0 ? (
          <div className="text-[11px] text-[#6e7681] text-center py-6 px-2">
            Nenhuma peça encontrada para &quot;{query}&quot;.
          </div>
        ) : (
          filtered.map((comp) => (
            <button
              key={comp.id}
              type="button"
              onClick={() => addPart(comp.id)}
              className="w-full text-left p-2 rounded bg-[#111317] hover:bg-[#1c212b] border border-[#242a35] hover:border-[#38bdf8]/60 transition-colors group flex items-center gap-2"
            >
              <div className="rounded bg-[#16191f] border border-[#262c36] p-1 shrink-0">
                <ComponentThumbSvg componentId={comp.id} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11.5px] font-medium text-[#e6edf3] truncate">
                    {comp.name}
                  </span>
                  <Plus className="w-3.5 h-3.5 text-[#6e7681] group-hover:text-[#38bdf8] shrink-0" />
                </div>

                <div className="mt-0.5 flex items-center justify-between text-[9.5px] font-mono-tech text-[#8b949e]">
                  <span>
                    {comp.physical.dimensionsMm.width}×{comp.physical.dimensionsMm.depth}mm ·{' '}
                    {comp.physical.massGrams}g
                  </span>
                  <span
                    className={`px-1 rounded uppercase ${
                      comp.tier === 'free'
                        ? 'bg-[#22c55e]/15 text-[#86efac]'
                        : 'bg-[#38bdf8]/15 text-[#7dd3fc]'
                    }`}
                  >
                    {comp.tier === 'free' ? 'Free' : 'Pro'}
                  </span>
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </aside>
  );
}
