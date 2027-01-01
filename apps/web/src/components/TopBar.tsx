import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Blocks,
  BookOpenCheck,
  Box,
  Cable,
  CheckCircle2,
  CircuitBoard,
  Code2,
  Copy,
  Download,
  Flag,
  Home,
  Maximize2,
  MessageCircleQuestionMark,
  MousePointer2,
  Palette,
  PanelLeft,
  PanelRight,
  Play,
  Puzzle,
  Redo2,
  RotateCcw,
  Scissors,
  Search,
  ShieldAlert,
  Square,
  Undo2,
  type LucideIcon,
} from 'lucide-react';
import { useProjectStore, type SaveStatus } from '../project/useProjectStore.js';
import { goBack, goStart, useTrail } from '../project/trail.js';
import { redoStudio, undoStudio, useStudioHistory } from '../project/studioRegistry.js';
import { useLabStore, type WorkspaceTab } from '../store/useLabStore.js';
import { useUiStore } from '../store/useUiStore.js';

const TABS: { id: WorkspaceTab; label: string; hint: string; icon: LucideIcon }[] = [
  { id: 'electronics', label: 'Eletrônica', hint: 'Ligar as peças, programar e simular', icon: CircuitBoard },
  { id: 'cad', label: 'CAD 3D', hint: 'Desenhar o chassi e outras peças', icon: Box },
  { id: 'assembly', label: 'Montagem 3D', hint: 'Juntar as peças no robô e conferir tamanho e peso', icon: Puzzle },
  { id: 'arena', label: 'Arena 3D', hint: 'Testar o robô na pista, na rampa ou no sumô', icon: Flag },
  { id: 'lego', label: 'EV3 e SPIKE', hint: 'Programar robôs LEGO em blocos ou Python', icon: Blocks },
];

const SAVE_LABEL: Record<SaveStatus, string> = {
  saved: 'Salvo',
  dirty: 'Salvando…',
  saving: 'Salvando…',
  error: 'Não salvo',
};

function IconButton({
  label,
  active = false,
  wide = false,
  children,
  ...rest
}: React.ComponentProps<'button'> & {
  label: string;
  active?: boolean;
  /** Só cabe em tela larga. */
  wide?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...rest}
      className={`w-8 h-8 shrink-0 rounded place-items-center disabled:opacity-35 ${wide ? 'hidden lg:grid' : 'grid'} ${
        active ? 'bg-raised text-ink' : 'text-ink-2 enabled:hover:bg-raised enabled:hover:text-ink'
      }`}
    >
      {children}
    </button>
  );
}

const GO = 'h-8 min-w-8 px-2 shrink-0 rounded flex items-center justify-center gap-1.5 text-[12px] text-ink-2 hover:bg-raised hover:text-ink';
/** Some onde a barra fica cheia: no celular e com tudo em uma linha só. */
const GO_TEXT = 'max-[640px]:hidden min-[1441px]:max-[1759px]:hidden';

/** Ajudas ao lado das abas: abrem por cima, sem trocar de estúdio. */
const HELP = 'max-[640px]:hidden h-full px-2 flex items-center gap-1.5 text-[12px] font-medium whitespace-nowrap border-b-2';

function ProjectName() {
  const name = useProjectStore((s) => s.currentName);
  const renameCurrent = useProjectStore((s) => s.renameCurrent);
  const [draft, setDraft] = useState(name);
  useEffect(() => setDraft(name), [name]);

  return (
    <input
      aria-label="Nome do projeto"
      data-testid="project-name"
      value={draft}
      maxLength={120}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        if (draft.trim()) renameCurrent(draft);
        else setDraft(name);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
      }}
      className="w-28 min-[1760px]:w-44 h-8 px-2 rounded bg-transparent hover:bg-raised focus:bg-input text-[13px] font-medium text-ink truncate"
    />
  );
}

function ElectronicsTools() {
  const viewMode = useLabStore((s) => s.viewMode);
  const toolMode = useLabStore((s) => s.toolMode);
  const selectedPartId = useLabStore((s) => s.selectedPartId);
  const lab = useLabStore.getState();

  return (
    <div className="flex items-center gap-0.5">
      <IconButton
        label="Selecionar (S)"
        active={toolMode === 'select'}
        aria-pressed={toolMode === 'select'}
        onClick={() => lab.setToolMode('select')}
      >
        <MousePointer2 className="w-4 h-4" />
      </IconButton>
      <IconButton
        label="Ligar fio (W)"
        active={toolMode === 'wire'}
        aria-pressed={toolMode === 'wire'}
        onClick={() => lab.setToolMode('wire')}
      >
        <Cable className="w-4 h-4" />
      </IconButton>
      <IconButton
        label="Cortar fio"
        active={toolMode === 'delete_wire'}
        aria-pressed={toolMode === 'delete_wire'}
        onClick={() => lab.setToolMode('delete_wire')}
      >
        <Scissors className="w-4 h-4" />
      </IconButton>
      <IconButton
        label="Duplicar peça (Ctrl+D)" wide
        data-testid="btn-duplicate"
        disabled={!selectedPartId}
        onClick={lab.duplicateSelectedPart}
      >
        <Copy className="w-4 h-4" />
      </IconButton>
      <button
        type="button"
        data-testid="btn-view-mode"
        onClick={lab.toggleViewMode}
        title="Alternar 2D e 3D (V)"
        className="h-8 px-2 rounded text-[12px] text-ink-2 hover:bg-raised hover:text-ink flex items-center gap-1.5"
      >
        {viewMode === '3d' ? <Box className="w-4 h-4" /> : <Square className="w-4 h-4" />}
        {viewMode === '3d' ? '3D' : '2D'}
      </button>
      <IconButton label="Enquadrar bancada (F)" onClick={lab.requestFitAll}>
        <Maximize2 className="w-4 h-4" />
      </IconButton>
    </div>
  );
}

function SimulationControls() {
  const simRunning = useLabStore((s) => s.simRunning);
  const simTimeMs = useLabStore((s) => s.simTimeMs);
  const drawerOpen = useLabStore((s) => s.drawerOpen);
  const rightOpen = useLabStore((s) => s.rightOpen);
  const { critical, warning } = useLabStore((s) => s.ercReport.summary);
  const lab = useLabStore.getState();

  return (
    <>
      <button
        type="button"
        data-testid="btn-erc-status"
        onClick={() => {
          lab.setRightTab('erc');
          if (!rightOpen) lab.toggleRight();
        }}
        title="Ver verificação elétrica (ERC)"
        className={`h-8 px-2 rounded text-[12px] flex items-center gap-1.5 whitespace-nowrap hover:bg-raised ${
          critical > 0 ? 'text-danger-ink' : warning > 0 ? 'text-warn-ink' : 'text-ok-ink'
        }`}
      >
        {critical > 0 ? (
          <ShieldAlert className="w-4 h-4" />
        ) : warning > 0 ? (
          <AlertTriangle className="w-4 h-4" />
        ) : (
          <CheckCircle2 className="w-4 h-4" />
        )}
        {critical > 0
          ? `${critical} crítico${critical > 1 ? 's' : ''}`
          : warning > 0
            ? `${warning} aviso${warning > 1 ? 's' : ''}`
            : 'ERC ok'}
      </button>
      <IconButton
        label="Código do firmware" wide
        data-testid="btn-code-drawer"
        active={drawerOpen}
        aria-pressed={drawerOpen}
        onClick={lab.toggleDrawer}
      >
        <Code2 className="w-4 h-4" />
      </IconButton>
      <IconButton label="Reiniciar placa" wide onClick={lab.resetSimulation}>
        <RotateCcw className="w-4 h-4" />
      </IconButton>
      <button
        type="button"
        data-testid="btn-sim-toggle"
        onClick={simRunning ? lab.stopSimulation : lab.startSimulation}
        className={`h-8 px-3 rounded text-[12px] font-medium flex items-center gap-1.5 ${
          simRunning ? 'bg-raised text-ink' : 'bg-accent-solid hover:bg-accent-solid/85 text-white'
        }`}
      >
        {simRunning ? (
          <>
            <Square className="w-3.5 h-3.5 fill-current" />
            Parar
            <span className="font-mono-tech text-ink-2">{(simTimeMs / 1000).toFixed(1)}s</span>
          </>
        ) : (
          <>
            <Play className="w-3.5 h-3.5 fill-current" />
            Simular
          </>
        )}
      </button>
    </>
  );
}

export function TopBar() {
  const tab = useLabStore((s) => s.workspaceTab);
  const setWorkspaceTab = useLabStore((s) => s.setWorkspaceTab);
  const leftOpen = useLabStore((s) => s.leftOpen);
  const rightOpen = useLabStore((s) => s.rightOpen);
  const toggleLeft = useLabStore((s) => s.toggleLeft);
  const toggleRight = useLabStore((s) => s.toggleRight);
  const saveStatus = useProjectStore((s) => s.saveStatus);
  const persistent = useProjectStore((s) => s.persistent);
  const from = useTrail((s) => s.from);
  const exportCurrent = useProjectStore((s) => s.exportCurrent);
  const setPaletteOpen = useUiStore((s) => s.setPaletteOpen);
  const aiOpen = useUiStore((s) => s.aiOpen);
  const manualOpen = useUiStore((s) => s.manualOpen);
  const hasManual = tab === 'lego' || tab === 'electronics';
  const toggleManual = () => useUiStore.getState().setManualOpen(!manualOpen);
  const toggleAi = () => useUiStore.getState().setAiOpen(!aiOpen);
  const setAppearanceOpen = useUiStore((s) => s.setAppearanceOpen);
  const viewing = useProjectStore((s) => s.viewing);
  const history = useStudioHistory((s) => s[tab]);
  const saveFailed = !persistent || saveStatus === 'error';

  // Abaixo de 1440 px as abas descem para a própria linha, em vez de ficarem sob os ícones
  return (
    <header className="min-h-11 shrink-0 bg-panel border-b border-line px-1.5 flex max-[1440px]:flex-wrap items-center gap-x-2 select-none">
      <div className="flex items-center gap-0.5 min-w-0">
        <button type="button" data-testid="go-back" aria-label={from ? `Voltar: ${from}` : 'Voltar'} title={from ? `Voltar: ${from}` : 'Voltar'} onClick={goBack} className={GO}>
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span className={GO_TEXT}>Voltar</span>
        </button>
        <button type="button" data-testid="btn-home" aria-label="Início" title="Início" onClick={() => void goStart()} className={GO}>
          <Home className="w-4 h-4 shrink-0" />
          <span className={GO_TEXT}>Início</span>
        </button>
        <ProjectName />
        <span
          data-testid="save-status"
          role="status"
          className={`max-[1440px]:inline min-[1441px]:hidden min-[1600px]:inline w-[60px] text-[11px] ${saveFailed ? 'text-warn-ink' : 'max-[640px]:hidden text-ink-3'}`}
        >
          {viewing ? 'Só vendo' : persistent ? SAVE_LABEL[saveStatus] : 'Não salvo'}
        </span>
      </div>

      <nav aria-label="Estúdios" className="flex items-center h-11 max-[1440px]:h-9 max-[1440px]:order-last max-[1440px]:w-full overflow-x-auto overflow-y-hidden">
        {TABS.map(({ id, label, hint, icon: Icon }) => (
          <button
            key={id}
            type="button"
            data-testid={`tab-${id}`}
            aria-current={tab === id ? 'page' : undefined}
            title={hint}
            onClick={() => setWorkspaceTab(id)}
            className={`h-full px-2 min-[1760px]:px-2.5 flex items-center gap-1.5 text-[12px] font-medium whitespace-nowrap border-b-2 ${
              tab === id
                ? 'border-accent text-ink'
                : 'border-transparent text-ink-2 hover:text-ink'
            }`}
          >
            <Icon className={`max-[1440px]:block min-[1441px]:hidden min-[1760px]:block w-4 h-4 ${tab === id ? 'text-accent-ink' : ''}`} />
            {label}
          </button>
        ))}
        <span aria-hidden="true" className="max-[640px]:hidden w-px h-5 mx-1 shrink-0 bg-line" />
        {hasManual && (
          <button
            type="button"
            data-testid="btn-manual"
            aria-pressed={manualOpen}
            title={tab === 'lego' ? 'Passo a passo para montar este robô de verdade' : 'Passo a passo para ligar este circuito de verdade'}
            onClick={toggleManual}
            className={`${HELP} ${manualOpen ? 'border-accent text-ink' : 'border-transparent text-ink-2 hover:text-ink'}`}
          >
            <BookOpenCheck className="w-4 h-4" />
            Manual
          </button>
        )}
        <button
          type="button"
          data-testid="btn-ai"
          aria-pressed={aiOpen}
          title="Assistentes que orientam na montagem, na programação e na equipe"
          onClick={toggleAi}
          className={`${HELP} ${aiOpen ? 'border-accent text-ink' : 'border-transparent text-ink-2 hover:text-ink'}`}
        >
          <MessageCircleQuestionMark className="w-4 h-4" />
          Assistentes
        </button>
      </nav>

      <div className="flex-auto max-[640px]:flex-none flex items-center justify-center min-h-11">
        {tab === 'electronics' && <ElectronicsTools />}
      </div>

      <div className="flex items-center gap-0.5 shrink-0 max-[640px]:shrink max-[640px]:flex-wrap">
        {tab !== 'arena' && tab !== 'lego' && (
          <>
            <IconButton
              label="Desfazer (Ctrl+Z)"
              data-testid="btn-undo"
              disabled={!history.canUndo}
              onClick={() => undoStudio(tab)}
            >
              <Undo2 className="w-4 h-4" />
            </IconButton>
            <IconButton
              label="Refazer (Ctrl+Y)"
              data-testid="btn-redo"
              disabled={!history.canRedo}
              onClick={() => redoStudio(tab)}
            >
              <Redo2 className="w-4 h-4" />
            </IconButton>
          </>
        )}
        <IconButton label="Exportar projeto" data-testid="btn-export" onClick={exportCurrent}>
          <Download className="w-4 h-4" />
        </IconButton>
        <span className="flex min-[641px]:hidden">
          {hasManual && (
            <IconButton label="Manual" data-testid="btn-manual-small" active={manualOpen} aria-pressed={manualOpen} onClick={toggleManual}>
              <BookOpenCheck className="w-4 h-4" />
            </IconButton>
          )}
          <IconButton label="Assistentes" data-testid="btn-ai-small" active={aiOpen} aria-pressed={aiOpen} onClick={toggleAi}>
            <MessageCircleQuestionMark className="w-4 h-4" />
          </IconButton>
        </span>
        <IconButton label="Aparência" wide data-testid="btn-appearance" onClick={() => setAppearanceOpen(true)}>
          <Palette className="w-4 h-4" />
        </IconButton>
        <IconButton
          label="Buscar comandos (Ctrl+K)" wide
          data-testid="btn-palette"
          onClick={() => setPaletteOpen(true)}
        >
          <Search className="w-4 h-4" />
        </IconButton>
        {tab === 'electronics' && (
          <>
            <SimulationControls />
            <IconButton
              label="Mostrar ou ocultar catálogo" wide
              aria-pressed={leftOpen}
              onClick={toggleLeft}
            >
              <PanelLeft className="w-4 h-4" />
            </IconButton>
            <IconButton
              label="Mostrar ou ocultar inspetor" wide
              aria-pressed={rightOpen}
              onClick={toggleRight}
            >
              <PanelRight className="w-4 h-4" />
            </IconButton>
          </>
        )}
      </div>
    </header>
  );
}
