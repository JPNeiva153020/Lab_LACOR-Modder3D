import { useEffect, useMemo, useRef, useState } from 'react';
import { CATALOG_COMPONENTS } from '@lacor/catalog';
import { allCustomParts, usePartsStore } from '../parts/usePartsStore.js';
import { pickProjectFile } from '../project/openFile.js';
import { redoStudio, undoStudio } from '../project/studioRegistry.js';
import { MISSIONS } from '../project/missions.js';
import { PROJECT_TEMPLATES } from '../project/templates.js';
import { matches } from '../project/textSearch.js';
import { useProjectStore } from '../project/useProjectStore.js';
import { useLabStore, type WorkspaceTab } from '../store/useLabStore.js';
import { useUiStore } from '../store/useUiStore.js';

interface Command {
  id: string;
  group: string;
  label: string;
  keywords?: string;
  shortcut?: string;
  run: () => void;
}

function buildCommands(tab: WorkspaceTab): Command[] {
  const lab = useLabStore.getState();
  const project = useProjectStore.getState();
  const go = (id: WorkspaceTab, label: string): Command => ({
    id: `go-${id}`,
    group: 'Ir para',
    label,
    run: () => lab.setWorkspaceTab(id),
  });
  /** Ações da bancada também funcionam a partir de outro estúdio. */
  const onBench = (fn: () => void) => () => {
    lab.setWorkspaceTab('electronics');
    fn();
  };

  return [
    go('electronics', 'Eletrônica'),
    go('cad', 'CAD 3D'),
    go('assembly', 'Montagem 3D'),
    go('arena', 'Arena 3D'),
    { ...go('lego', 'EV3 e SPIKE'), keywords: 'lego python blocos camera visao' },
    { id: 'home', group: 'Projeto', label: 'Ver todos os projetos', keywords: 'inicio home', run: () => void project.openHome() },
    { id: 'export', group: 'Projeto', label: 'Exportar projeto', keywords: 'salvar baixar arquivo', run: project.exportCurrent },
    { id: 'appearance', group: 'Projeto', label: 'Aparência: tema, cores e layout', keywords: 'claro escuro cor destaque personalizar', run: () => useUiStore.getState().setAppearanceOpen(true) },
    { id: 'ai', group: 'Projeto', label: 'Assistentes', keywords: 'ajuda duvida chatbot orientacao ia claude chatgpt gemini', run: () => useUiStore.getState().setAiOpen(true) },
    { id: 'import', group: 'Projeto', label: 'Abrir arquivo de projeto', keywords: 'importar', run: pickProjectFile },
    ...(tab === 'arena' || tab === 'lego'
      ? []
      : [
          { id: 'undo', group: 'Editar', label: 'Desfazer', shortcut: 'Ctrl+Z', run: () => undoStudio(tab) },
          { id: 'redo', group: 'Editar', label: 'Refazer', shortcut: 'Ctrl+Y', run: () => redoStudio(tab) },
        ]),
    {
      id: 'sim',
      group: 'Bancada',
      label: lab.simRunning ? 'Parar simulação' : 'Simular firmware',
      keywords: 'rodar executar play',
      run: onBench(lab.simRunning ? lab.stopSimulation : lab.startSimulation),
    },
    { id: 'code', group: 'Bancada', label: 'Editar código do firmware', keywords: 'arduino blocos serial', run: onBench(() => lab.setDrawerOpen(true)) },
    { id: 'view', group: 'Bancada', label: lab.viewMode === '3d' ? 'Ver em 2D' : 'Ver em 3D', shortcut: 'V', run: onBench(lab.toggleViewMode) },
    { id: 'wire', group: 'Bancada', label: 'Ligar fio', shortcut: 'W', keywords: 'conectar jumper', run: onBench(() => lab.setToolMode('wire')) },
    { id: 'fit', group: 'Bancada', label: 'Enquadrar bancada', shortcut: 'F', run: onBench(lab.requestFitAll) },
    { id: 'inventory', group: 'Bancada', label: 'Inventário de componentes', keywords: 'catalogo completo modelos estoque lista compra', run: () => useUiStore.getState().setInventory({}) },
    { id: 'kits', group: 'Bancada', label: 'Kit de peças do projeto', keywords: 'lista compra falta estoque montar', run: () => useUiStore.getState().setInventory({ kit: '' }) },
    { id: 'parts', group: 'Bancada', label: 'Peças da equipe e armário', keywords: 'cadastrar nova peça estoque inventario', run: () => useUiStore.getState().setPartsOpen(true) },
    ...[...allCustomParts(usePartsStore.getState()), ...CATALOG_COMPONENTS].map((part) => ({
      id: `add-${part.id}`,
      group: 'Adicionar peça',
      label: part.name,
      keywords: `${part.shortName} ${part.category} adicionar`,
      run: onBench(() => lab.addPart(part.id)),
    })),
    ...PROJECT_TEMPLATES.map((template) => ({
      id: `new-${template.id}`,
      group: 'Novo projeto',
      label: template.name,
      keywords: `${template.summary} novo criar modelo`,
      run: () => void project.createFromTemplate(template),
    })),
    ...MISSIONS.map((mission) => ({
      id: mission.id,
      group: 'Missão',
      label: mission.name,
      keywords: `${mission.summary} aprender aula treinamento`,
      run: () => void project.createFromTemplate(mission),
    })),
  ];
}

export function CommandPalette() {
  const tab = useLabStore((s) => s.workspaceTab);
  const setPaletteOpen = useUiStore((s) => s.setPaletteOpen);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const listRef = useRef<HTMLUListElement | null>(null);
  const commands = useMemo(() => buildCommands(tab), [tab]);
  const results = commands.filter((c) => matches(`${c.label} ${c.group} ${c.keywords ?? ''}`, query));
  const selected = results[Math.min(index, results.length - 1)];

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    return () => opener?.focus();
  }, []);

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [index, query]);

  const run = (command: Command | undefined) => {
    if (!command) return;
    setPaletteOpen(false);
    command.run();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setPaletteOpen(false);
    } else if (e.key === 'Enter') {
      run(selected);
    } else if (e.key === 'ArrowDown') {
      setIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      setIndex((i) => Math.max(i - 1, 0));
    } else if (e.key !== 'Tab') {
      return;
    }
    e.preventDefault();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex justify-center items-start pt-[12vh]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setPaletteOpen(false);
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Buscar comandos"
        data-testid="palette"
        className="w-[560px] max-w-[calc(100vw-32px)] rounded-lg bg-panel shadow-2xl overflow-hidden"
      >
        <input
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={selected ? `cmd-${selected.id}` : undefined}
          aria-label="Buscar comando, peça ou modelo"
          placeholder="Buscar comando, peça ou modelo"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIndex(0);
          }}
          onKeyDown={onKeyDown}
          className="w-full h-12 px-4 bg-transparent border-b border-line text-[14px] outline-none placeholder:text-ink-3"
        />
        <ul
          ref={listRef}
          id="palette-list"
          role="listbox"
          aria-label="Comandos"
          className="max-h-[50vh] overflow-y-auto p-1.5"
        >
          {results.map((c) => (
            <li
              key={c.id}
              id={`cmd-${c.id}`}
              role="option"
              aria-selected={c === selected}
              onMouseMove={() => setIndex(results.indexOf(c))}
              onClick={() => run(c)}
              className={`h-9 px-2.5 rounded flex items-center gap-3 text-[13px] cursor-pointer ${
                c === selected ? 'bg-raised' : ''
              }`}
            >
              <span className="flex-1 truncate">{c.label}</span>
              <span className="text-[12px] text-ink-2">{c.shortcut ?? c.group}</span>
            </li>
          ))}
        </ul>
        {results.length === 0 && (
          <p className="px-4 pb-4 pt-2 text-[13px] text-ink-2">Nenhum comando com “{query}”.</p>
        )}
      </div>
    </div>
  );
}
