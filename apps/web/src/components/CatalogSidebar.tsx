import { useMemo, useState } from 'react';
import { Box, Plus, Search, X } from 'lucide-react';
import { CATALOG_BY_ID, CATALOG_COMPONENTS } from '@lacor/catalog';
import type { ThumbCircuit } from '../scene/thumbnails.js';
import { mergeParts, usePartsStore } from '../parts/usePartsStore.js';
import { useLabStore } from '../store/useLabStore.js';
import { useUiStore } from '../store/useUiStore.js';
import { Thumb } from './Thumb.js';

/** A peça sozinha, como ela aparece na bancada. */
const partCircuit = (componentId: string): ThumbCircuit => ({
  parts: [
    {
      instanceId: 'thumb',
      componentId,
      label: '',
      positionMm: [0, 0],
      rotationDeg: 0,
      attrs: { ...CATALOG_BY_ID[componentId]?.defaultAttrs },
    },
  ],
  wires: [],
});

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
  { id: 'base', label: 'Energia' },
];

/** Sem acentos, para "rele" achar "Relé". */
const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function CatalogSidebar() {
  const leftOpen = useLabStore((s) => s.leftOpen);
  const addPart = useLabStore((s) => s.addPart);
  const library = usePartsStore((s) => s.library);
  const projectParts = usePartsStore((s) => s.projectParts);
  const setPartsOpen = useUiStore((s) => s.setPartsOpen);
  const all = useMemo(
    () => [...mergeParts(library, projectParts), ...CATALOG_COMPONENTS],
    [library, projectParts],
  );
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const filtered = useMemo(() => {
    const words = plain(query).split(/\s+/).filter(Boolean);
    return all.filter((comp) => {
      if (categoryFilter !== 'all' && comp.category !== categoryFilter) return false;
      if (words.length === 0) return true;
      const hay = plain(`${comp.name} ${comp.shortName} ${comp.id} ${comp.description} ${CATEGORY_LABEL[comp.category] ?? ''}`);
      return words.every((w) => hay.includes(w));
    });
  }, [all, query, categoryFilter]);

  if (!leftOpen) return null;

  return (
    <aside className="w-[252px] max-lg:w-full max-lg:h-[54%] shrink-0 bg-panel border-r max-lg:border-r-0 max-lg:border-t border-line flex flex-col select-none">
      <div className="px-3 py-2 border-b border-line flex items-center justify-between">
        <span className="text-[12px] font-semibold uppercase tracking-wider text-ink-2">
          Catálogo LACOR
        </span>
        <span className="font-mono-tech text-[11px] text-ink-3">
          {filtered.length}/{all.length} peças
        </span>
      </div>

      {/* Search Bar & Category Chips */}
      <div className="p-2 border-b border-line space-y-1.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-ink-3 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            data-testid="catalog-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Pesquisar peça (LED, ESP32, L298N...)"
            className="w-full h-7 pl-7 pr-6 rounded bg-input border border-line text-[12px] text-ink placeholder-ink-3 focus:outline-none focus:border-accent"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 text-ink-3 hover:text-ink"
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
              className={`px-1.5 py-0.5 rounded text-[11px] font-mono-tech border transition-colors ${
                categoryFilter === cat.id
                  ? 'bg-accent/20 border-accent/60 text-accent-ink'
                  : 'bg-input border-line text-ink-2 hover:text-ink'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {filtered.length === 0 ? (
          <div className="text-[12px] text-ink-3 text-center py-6 px-2">
            Nenhuma peça encontrada para &quot;{query}&quot;.
          </div>
        ) : (
          filtered.map((comp) => (
            <button
              key={comp.id}
              type="button"
              onClick={() => addPart(comp.id)}
              className="w-full text-left p-2 rounded bg-input hover:bg-raised border border-line hover:border-accent/60 transition-colors group flex items-center gap-2"
            >
              <Thumb
                cacheKey={`${comp.id}@${comp.version}`}
                load={() => partCircuit(comp.id)}
                width={56}
                height={44}
                className="w-14"
                fallback={<Box className="w-4 h-4 text-ink-3" />}
              />

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[12px] font-medium text-ink truncate">
                    {comp.name}
                  </span>
                  <Plus className="w-3.5 h-3.5 text-ink-3 group-hover:text-accent-ink shrink-0" />
                </div>

                <div className="mt-0.5 flex items-center justify-between text-[11px] font-mono-tech text-ink-2">
                  <span>
                    {comp.physical.dimensionsMm.width}×{comp.physical.dimensionsMm.depth}mm ·{' '}
                    {comp.physical.massGrams}g
                  </span>
                  <span
                    className={`px-1 rounded uppercase ${
                      comp.tier === 'free'
                        ? 'bg-ok/15 text-ok-ink'
                        : 'bg-accent/15 text-accent-ink'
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
      <div className="p-2 border-t border-line">
        <button
          type="button"
          data-testid="open-parts"
          onClick={() => setPartsOpen(true)}
          className="w-full h-8 rounded text-[12px] text-accent-ink hover:bg-raised"
        >
          Peças da equipe e armário
        </button>
      </div>
    </aside>
  );
}
