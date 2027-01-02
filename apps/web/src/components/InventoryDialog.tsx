import { Suspense, lazy, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Box, ChevronDown, Download, Minus, Plus, Search, TriangleAlert, X } from 'lucide-react';
import { CATALOG_BY_ID } from '@lacor/catalog';
import { LEVELS, MASTER_LIST, PRIORITIES, SECTIONS, WORKS, compatibility, howItWorks, inventoryCsv, searchModels, type MasterItem, type Priority, type Works } from '../parts/masterList.js';
import { usePartsStore } from '../parts/usePartsStore.js';
import { useProjectStore } from '../project/useProjectStore.js';
import { useLabStore } from '../store/useLabStore.js';
import { useUiStore } from '../store/useUiStore.js';
import { partCircuit } from './CatalogSidebar.js';
import { Thumb } from './Thumb.js';

const KitPanel = lazy(() => import('./KitPanel.js').then((m) => ({ default: m.KitPanel })));

const PAGE = 40;
const select = 'h-9 min-w-0 bg-input border border-line rounded px-2 text-[13px] text-ink';
const TONE: Record<Works, string> = { sim: 'bg-ok/15 text-ok-ink', wiring: 'bg-accent/15 text-accent-ink', assembly: 'bg-warn/15 text-warn-ink', sheet: 'bg-raised text-ink-2' };

/** Leva o modelo para a bancada ou para a Montagem. */
async function place(item: MasterItem): Promise<void> {
  const lab = useLabStore.getState();
  if (item.works === 'assembly') {
    lab.setWorkspaceTab('assembly');
    const { useAssemblyStore } = await import('../store/useAssemblyStore.js');
    useAssemblyStore.getState().addCatalogPart(item.componentId!, item.name);
  } else {
    lab.setWorkspaceTab('electronics');
    lab.addPart(item.componentId!, { model: item.name, ...item.attrs });
  }
}

function Row({ item, count, open, onOpen, onPlaced }: { item: MasterItem; count: number | undefined; open: boolean; onOpen: () => void; onPlaced: (text: string) => void }) {
  const setStock = usePartsStore((s) => s.setStock);
  /** Na tela inicial não há bancada para receber a peça. */
  const away = useProjectStore((s) => s.homeOpen || !s.currentId);
  const part = item.componentId ? CATALOG_BY_ID[item.componentId] : undefined;
  return (
    <li className="border-b border-line" style={{ contentVisibility: 'auto', containIntrinsicSize: '64px' }}>
      <div className="flex items-center gap-3 max-sm:flex-wrap px-4 py-2">
        <button type="button" aria-expanded={open} onClick={onOpen} className="flex-1 min-w-0 max-sm:basis-full flex items-center gap-3 text-left">
          <ChevronDown className={`w-4 h-4 shrink-0 text-ink-3 transition-transform ${open ? '' : '-rotate-90'}`} />
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-[14px] font-medium text-ink">{item.name}</span>
              <span className={`px-1.5 rounded text-[11px] ${TONE[item.works]}`}>{WORKS[item.works].label}</span>
              {item.mains && (
                <span className="inline-flex items-center gap-1 text-[11px] text-danger-ink">
                  <TriangleAlert className="w-3 h-3" /> tomada
                </span>
              )}
            </span>
            <span className="block text-[13px] leading-snug text-ink-2">{item.note}</span>
          </span>
        </button>
        <div className="flex items-center shrink-0 max-sm:ml-7" role="group" aria-label={`Quantidade de ${item.name}`}>
          <button type="button" aria-label="Tirar uma" disabled={!count} onClick={() => setStock(item.key, (count ?? 0) - 1)} className="w-8 h-8 grid place-items-center rounded hover:bg-raised disabled:opacity-30">
            <Minus className="w-3.5 h-3.5" />
          </button>
          <input
            inputMode="numeric"
            aria-label={`Quantidade de ${item.name}`}
            placeholder="0"
            value={count ?? ''}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '');
              setStock(item.key, digits ? Number(digits) : null);
            }}
            className="w-11 h-8 bg-input border border-line rounded text-center text-[13px] text-ink"
          />
          <button type="button" aria-label="Somar uma" onClick={() => setStock(item.key, (count ?? 0) + 1)} className="w-8 h-8 grid place-items-center rounded hover:bg-raised">
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
        <span className="w-[104px] shrink-0 flex justify-end">
          {part && !away && (
            <button
              type="button"
              onClick={() => void place(item).then(() => onPlaced(`${item.name} ${item.works === 'assembly' ? 'foi para a Montagem 3D.' : 'está na bancada.'}`))}
              className="h-8 px-2.5 rounded text-[12px] bg-raised hover:bg-raised/70 text-ink"
            >
              {item.works === 'assembly' ? 'Pôr no robô' : 'Pôr na mesa'}
            </button>
          )}
        </span>
      </div>
      {open && (
        <div className="px-4 pb-4 sm:pl-11 flex gap-4 max-sm:flex-col">
          {part && <Thumb cacheKey={`${part.id}@${item.name}`} load={() => partCircuit(part.id, { model: item.name, ...item.attrs })} width={148} height={110} className="w-[148px] shrink-0" fallback={<Box className="w-6 h-6 text-ink-3" />} />}
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13px] leading-snug max-w-[70ch] content-start">
            {(
              [
                ['Aplicação', item.note],
                ['Como funciona', howItWorks(item)],
                ['Combina com', compatibility(item)],
                ['No sistema', WORKS[item.works].help],
                ['Dificuldade', LEVELS[item.level]],
                ['Compra', PRIORITIES[item.priority]],
                ['Atenção', part && item.approx ? `Usa a peça mais parecida da bancada, ${part.name}. Confira os pinos no manual do seu modelo.` : undefined],
              ] as Array<[string, string | undefined]>
            ).map(([term, text]) =>
              text ? (
                <div key={term} className="contents">
                  <dt className="text-ink-3">{term}</dt>
                  <dd className="text-ink">{text}</dd>
                </div>
              ) : null,
            )}
          </dl>
        </div>
      )}
    </li>
  );
}

/** Inventário mestre: todos os modelos, com aplicação, dificuldade, prioridade e quantidade. */
export function InventoryDialog({ start }: { start: { query?: string; works?: Works; kit?: string } }) {
  const close = () => useUiStore.getState().setInventory(null);
  const stock = usePartsStore((s) => s.stock);
  const saved = usePartsStore((s) => s.saved);
  const [kit, setKit] = useState(start.kit !== undefined);
  const [query, setQuery] = useState(start.query ?? '');
  const [section, setSection] = useState(-1);
  const [works, setWorks] = useState<Works | ''>(start.works ?? '');
  const [level, setLevel] = useState(0);
  const [priority, setPriority] = useState<Priority | ''>('');
  const [owned, setOwned] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const rootRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const text = useDeferredValue(query);

  const ownedNow = owned ? stock : null;
  const list = useMemo(
    () =>
      searchModels(text).filter(
        (i) => (section < 0 || i.section === section) && (!works || i.works === works) && (!level || i.level === level) && (!priority || i.priority === priority) && (!ownedNow || ownedNow[i.key] > 0),
      ),
    [text, section, works, level, priority, ownedNow],
  );
  const filtered = Boolean(query || section >= 0 || works || level || priority || owned);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    rootRef.current?.querySelector('input')?.focus();
    return () => before?.focus?.();
  }, []);
  useEffect(() => {
    setShown(PAGE);
    listRef.current?.scrollTo(0, 0);
  }, [text, section, works, level, priority, owned]);
  const more = shown < list.length;
  useEffect(() => {
    const end = endRef.current;
    if (!end || !more) return;
    const observer = new IntersectionObserver(([e]) => e.isIntersecting && setShown((n) => n + PAGE), { root: listRef.current, rootMargin: '400px' });
    observer.observe(end);
    return () => observer.disconnect();
  }, [more, shown]);

  const download = () => {
    const url = URL.createObjectURL(new Blob([inventoryCsv(list, stock)], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'inventario-lacor.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 grid place-items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div
        ref={rootRef}
        role="dialog"
        aria-modal="true"
        aria-label="Inventário de componentes"
        data-testid="inventory"
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Escape') close();
        }}
        className="w-full max-w-[1040px] h-full sm:h-[min(820px,100%)] min-h-0 bg-panel sm:border border-line sm:rounded-lg flex flex-col text-ink"
      >
        <div className="flex items-center gap-3 px-4 pt-3">
          <h2 className="text-[17px] font-semibold mr-auto max-sm:sr-only">Inventário de componentes</h2>
          <div role="group" aria-label="O que ver" className="flex p-0.5 rounded bg-input border border-line max-sm:mr-auto">
            {([['Peças', false], ['Kits por projeto', true]] as const).map(([label, on]) => (
              <button key={label} type="button" aria-pressed={kit === on} data-testid={on ? 'inventory-kits' : 'inventory-parts'} onClick={() => setKit(on)} className={`h-8 px-3 rounded text-[13px] ${kit === on ? 'bg-raised text-ink font-medium' : 'text-ink-2 hover:text-ink'}`}>
                {label}
              </button>
            ))}
          </div>
          <button type="button" hidden={kit} aria-label="Baixar planilha" onClick={download} className="h-9 px-3 rounded text-[13px] bg-raised hover:bg-raised/70 inline-flex items-center gap-1.5">
            <Download className="w-4 h-4" /> <span className="max-sm:hidden">Baixar planilha</span>
          </button>
          <button type="button" aria-label="Fechar" onClick={close} className="w-9 h-9 grid place-items-center rounded hover:bg-raised">
            <X className="w-4 h-4" />
          </button>
        </div>
        {kit && (
          <Suspense fallback={<p className="px-4 py-10 text-center text-[14px] text-ink-2">Abrindo os kits…</p>}>
            <KitPanel
              start={start.kit}
              onFind={(name) => {
                setQuery(name);
                setSection(-1);
                setWorks('');
                setLevel(0);
                setPriority('');
                setOwned(false);
                setKit(false);
              }}
            />
          </Suspense>
        )}
        <div hidden={kit} className="px-4 py-3 border-b border-line space-y-2">
          <div className="flex gap-2 max-sm:flex-col">
            <label className="relative flex-1">
              <Search className="w-4 h-4 text-ink-3 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                data-testid="inventory-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Modelo ou uso: BC547, vazamento de gás, drone"
                aria-label="Procurar componente"
                className="w-full h-9 pl-9 pr-2 rounded bg-input border border-line text-[14px] text-ink placeholder-ink-3"
              />
            </label>
            <select aria-label="Categoria" value={section} onChange={(e) => setSection(Number(e.target.value))} className={`${select} sm:w-[260px]`}>
              <option value={-1}>Todas as categorias</option>
              {SECTIONS.map((name, i) => (
                <option key={name} value={i}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <select aria-label="Como funciona no sistema" value={works} onChange={(e) => setWorks(e.target.value as Works | '')} className={select}>
              <option value="">No sistema: todas</option>
              {Object.entries(WORKS).map(([id, { label }]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
            <select aria-label="Dificuldade" value={level} onChange={(e) => setLevel(Number(e.target.value))} className={select}>
              <option value={0}>Dificuldade: todas</option>
              {Object.entries(LEVELS).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
            <select aria-label="Prioridade de compra" value={priority} onChange={(e) => setPriority(e.target.value as Priority | '')} className={select}>
              <option value="">Compra: todas</option>
              {Object.entries(PRIORITIES).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
            <label className="h-9 flex items-center gap-2 text-[13px] text-ink-2">
              <input type="checkbox" checked={owned} onChange={(e) => setOwned(e.target.checked)} className="w-4 h-4 accent-[var(--color-accent-solid)]" />
              Só o que temos
            </label>
            <span role="status" data-testid="inventory-count" className="col-span-2 sm:ml-auto text-[13px] text-ink-2">
              {notice || (filtered ? `${list.length} de ${MASTER_LIST.length.toLocaleString('pt-BR')}` : `${MASTER_LIST.length.toLocaleString('pt-BR')} componentes em ${SECTIONS.length} categorias`)}
            </span>
          </div>
          {!saved && <p role="alert" className="text-[13px] text-danger-ink">O navegador não deixou guardar as quantidades. Baixe a planilha para não perder a contagem.</p>}
        </div>
        <div ref={listRef} hidden={kit} className="flex-1 min-h-0 overflow-y-auto">
          {list.length ? (
            <ul>
              {list.slice(0, shown).map((item) => (
                <Row key={item.key} item={item} count={stock[item.key]} open={open === item.key} onOpen={() => setOpen(open === item.key ? null : item.key)} onPlaced={setNotice} />
              ))}
            </ul>
          ) : (
            <p className="px-4 py-10 text-center text-[14px] text-ink-2">{owned && !query ? 'Você ainda não contou nenhuma peça. Desmarque "Só o que temos" e anote as quantidades.' : 'Nada encontrado. Tente outra palavra ou tire um filtro.'}</p>
          )}
          <div ref={endRef} />
        </div>
      </div>
    </div>
  );
}
