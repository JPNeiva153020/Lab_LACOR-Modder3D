import { useRef } from 'react';
import {
  AlertTriangle,
  Box,
  Cable,
  CheckCircle2,
  Code2,
  Copy,
  Cpu,
  Download,
  Flag,
  FolderOpen,
  Maximize2,
  Moon,
  MousePointer2,
  PanelLeft,
  PanelRight,
  Play,
  Redo2,
  RotateCcw,
  Scissors,
  ShieldAlert,
  Square,
  Sun,
  Undo2,
  Wrench,
} from 'lucide-react';
import { CATALOG_BY_ID, LACOR_PRESETS, calculateTotalMassGrams } from '@lacor/catalog';
import { useLabStore } from '../store/useLabStore.js';

const WIRE_PALETTE = ['#ef4444', '#1f2937', '#22c55e', '#eab308', '#38bdf8', '#a855f7'];

export function TopBar() {
  const workspaceTab = useLabStore((s) => s.workspaceTab);
  const setWorkspaceTab = useLabStore((s) => s.setWorkspaceTab);
  const project = useLabStore((s) => s.project);
  const ercReport = useLabStore((s) => s.ercReport);
  const historyPast = useLabStore((s) => s.historyPast);
  const historyFuture = useLabStore((s) => s.historyFuture);
  const selectedPartId = useLabStore((s) => s.selectedPartId);
  const undo = useLabStore((s) => s.undo);
  const redo = useLabStore((s) => s.redo);
  const duplicateSelectedPart = useLabStore((s) => s.duplicateSelectedPart);
  const exportProjectJson = useLabStore((s) => s.exportProjectJson);
  const importProjectJson = useLabStore((s) => s.importProjectJson);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const viewMode = useLabStore((s) => s.viewMode);
  const theme2d = useLabStore((s) => s.theme2d);
  const toolMode = useLabStore((s) => s.toolMode);
  const wireColor = useLabStore((s) => s.wireColor);
  const loadPreset = useLabStore((s) => s.loadPreset);
  const setViewMode = useLabStore((s) => s.setViewMode);
  const toggleTheme2d = useLabStore((s) => s.toggleTheme2d);
  const setToolMode = useLabStore((s) => s.setToolMode);
  const setWireColor = useLabStore((s) => s.setWireColor);
  const setRightTab = useLabStore((s) => s.setRightTab);
  const toggleLeft = useLabStore((s) => s.toggleLeft);
  const toggleRight = useLabStore((s) => s.toggleRight);
  const requestFitAll = useLabStore((s) => s.requestFitAll);
  const simRunning = useLabStore((s) => s.simRunning);
  const simTimeMs = useLabStore((s) => s.simTimeMs);
  const drawerOpen = useLabStore((s) => s.drawerOpen);
  const startSimulation = useLabStore((s) => s.startSimulation);
  const stopSimulation = useLabStore((s) => s.stopSimulation);
  const resetSimulation = useLabStore((s) => s.resetSimulation);
  const toggleDrawer = useLabStore((s) => s.toggleDrawer);

  const totalMass = calculateTotalMassGrams(project.circuit.parts, CATALOG_BY_ID);
  const { critical, warning } = ercReport.summary;

  const handleSaveProject = () => {
    const json = exportProjectJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.id || 'projeto-lacor'}.lacorproj.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleOpenProject = (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    file.text().then((txt) => {
      importProjectJson(txt);
    });
    ev.target.value = '';
  };

  return (
    <header className="h-10 shrink-0 bg-[#16191f] border-b border-[#262c36] px-2.5 flex items-center justify-between gap-2 select-none">
      {/* Left: brand + workspace switcher + preset selector */}
      <div className="flex items-center gap-2 min-w-0">
        {workspaceTab === 'electronics' && (
          <button
            type="button"
            onClick={toggleLeft}
            title="Alternar Catálogo"
            className="p-1.5 rounded hover:bg-[#232934] text-[#8b949e] hover:text-[#e6edf3]"
          >
            <PanelLeft className="w-4 h-4" />
          </button>
        )}

        <div className="flex items-center gap-1.5 pr-2 border-r border-[#262c36] shrink-0">
          <Cpu className="w-4 h-4 text-[#38bdf8]" />
          <span className="text-[12px] font-semibold tracking-tight text-[#e6edf3] whitespace-nowrap">
            Lab LACOR <span className="text-[#8b949e] font-normal">Modder3D</span>
          </span>
          <span className="font-mono-tech text-[10px] px-1.5 py-0.5 rounded bg-[#1d222b] border border-[#2d3543] text-[#8b949e]">
            v0.1
          </span>
        </div>

        {/* Workspace Mode Switcher: Electronics <-> Dual 3D CAD */}
        <div className="flex items-center bg-[#111317] border border-[#262c36] rounded p-0.5 shrink-0">
          <button
            type="button"
            data-testid="tab-electronics"
            onClick={() => setWorkspaceTab('electronics')}
            className={`px-2 h-6 rounded text-[11px] font-medium whitespace-nowrap ${
              workspaceTab === 'electronics'
                ? 'bg-[#232936] text-[#e6edf3]'
                : 'text-[#8b949e] hover:text-[#e6edf3]'
            }`}
          >
            Eletrônica
          </button>
          <button
            type="button"
            data-testid="tab-cad"
            onClick={() => setWorkspaceTab('cad')}
            className={`px-2 h-6 rounded text-[11px] font-medium whitespace-nowrap flex items-center gap-1 ${
              workspaceTab === 'cad'
                ? 'bg-[#38bdf8] text-[#0b1117] font-semibold'
                : 'text-[#8b949e] hover:text-[#e6edf3]'
            }`}
          >
            <Box className="w-3 h-3" />
            <span>CAD 3D</span>
          </button>
          <button
            type="button"
            data-testid="tab-assembly"
            onClick={() => setWorkspaceTab('assembly')}
            className={`px-2 h-6 rounded text-[11px] font-medium whitespace-nowrap flex items-center gap-1 ${
              workspaceTab === 'assembly'
                ? 'bg-[#f97316] text-[#0b1117] font-semibold'
                : 'text-[#8b949e] hover:text-[#e6edf3]'
            }`}
          >
            <Wrench className="w-3 h-3" />
            <span>Montagem 3D</span>
          </button>
          <button
            type="button"
            data-testid="tab-arena"
            onClick={() => setWorkspaceTab('arena')}
            className={`px-2 h-6 rounded text-[11px] font-medium whitespace-nowrap flex items-center gap-1 ${
              workspaceTab === 'arena'
                ? 'bg-[#22c55e] text-[#08120c] font-semibold'
                : 'text-[#8b949e] hover:text-[#e6edf3]'
            }`}
          >
            <Flag className="w-3 h-3" />
            <span>Arena 3D</span>
          </button>
        </div>

        {workspaceTab === 'electronics' && (
          <select
            aria-label="Selecionar cenário LACOR"
            value={project.id}
            onChange={(e) => loadPreset(e.target.value)}
            className="h-7 bg-[#111317] border border-[#2a313d] rounded px-2 text-[11px] text-[#e6edf3] focus:outline-none focus:border-[#38bdf8] max-w-[260px] truncate"
          >
            {LACOR_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Center: tool modes + wire color + 2D/3D toggle (Electronics only) */}
      {workspaceTab === 'electronics' ? (
      <div className="flex items-center gap-1.5">
        <div className="flex items-center bg-[#111317] border border-[#262c36] rounded p-0.5">
          <button
            type="button"
            onClick={() => setToolMode('select')}
            title="Selecionar (S)"
            className={`px-2 h-6 rounded text-[11px] flex items-center gap-1 ${
              toolMode === 'select'
                ? 'bg-[#232936] text-[#e6edf3]'
                : 'text-[#8b949e] hover:text-[#e6edf3]'
            }`}
          >
            <MousePointer2 className="w-3.5 h-3.5" />
            <span>Selecionar</span>
          </button>
          <button
            type="button"
            onClick={() => setToolMode('wire')}
            title="Conectar Fio (W)"
            className={`px-2 h-6 rounded text-[11px] flex items-center gap-1 ${
              toolMode === 'wire'
                ? 'bg-[#38bdf8]/20 text-[#38bdf8]'
                : 'text-[#8b949e] hover:text-[#e6edf3]'
            }`}
          >
            <Cable className="w-3.5 h-3.5" />
            <span>Fiar</span>
          </button>
          <button
            type="button"
            onClick={() => setToolMode('delete_wire')}
            title="Cortar Fio"
            className={`px-2 h-6 rounded text-[11px] flex items-center gap-1 ${
              toolMode === 'delete_wire'
                ? 'bg-[#ef4444]/20 text-[#f87171]'
                : 'text-[#8b949e] hover:text-[#e6edf3]'
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
          </button>
        </div>

        {toolMode === 'wire' && (
          <div className="flex items-center gap-1 bg-[#111317] border border-[#262c36] rounded px-1.5 h-7">
            {WIRE_PALETTE.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setWireColor(hex)}
                aria-label={`Cor do fio ${hex}`}
                className={`w-3.5 h-3.5 rounded-full border ${
                  wireColor === hex ? 'border-white scale-110' : 'border-[#475569]'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        )}

        {/* Dual 2D <-> 3D Toggle */}
        <div className="flex items-center bg-[#111317] border border-[#262c36] rounded p-0.5 ml-1">
          <button
            type="button"
            data-testid="btn-mode-2d"
            onClick={() => setViewMode('2d')}
            className={`px-2.5 h-6 rounded text-[11px] font-mono-tech flex items-center gap-1 ${
              viewMode === '2d'
                ? 'bg-[#38bdf8] text-[#0b1117] font-semibold'
                : 'text-[#8b949e] hover:text-[#e6edf3]'
            }`}
          >
            <Square className="w-3 h-3" />
            <span>2D</span>
          </button>
          <button
            type="button"
            data-testid="btn-mode-3d"
            onClick={() => setViewMode('3d')}
            className={`px-2.5 h-6 rounded text-[11px] font-mono-tech flex items-center gap-1 ${
              viewMode === '3d'
                ? 'bg-[#38bdf8] text-[#0b1117] font-semibold'
                : 'text-[#8b949e] hover:text-[#e6edf3]'
            }`}
          >
            <Box className="w-3 h-3" />
            <span>3D</span>
          </button>
        </div>

        {viewMode === '2d' && (
          <button
            type="button"
            data-testid="btn-theme-2d"
            onClick={toggleTheme2d}
            title={
              theme2d === 'dark'
                ? 'Alternar para Papel Técnico Claro (2D)'
                : 'Alternar para Fundo Escuro Técnico (2D)'
            }
            className={`h-7 px-2 rounded border text-[11px] font-mono-tech flex items-center gap-1 ${
              theme2d === 'light'
                ? 'bg-[#e2e8f0] border-[#94a3b8] text-[#0f172a] font-semibold'
                : 'bg-[#111317] border-[#262c36] text-[#cbd5e1] hover:text-white'
            }`}
          >
            {theme2d === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-[#facc15]" />
                <span>Claro</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-[#334155]" />
                <span>Escuro</span>
              </>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={requestFitAll}
          title="Enquadrar Bancada (F)"
          className="p-1.5 rounded hover:bg-[#232934] text-[#8b949e] hover:text-[#e6edf3]"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>

        {/* Undo / Redo / Duplicate / Save & Open .lacorproj.json */}
        <div className="flex items-center gap-0.5 pl-1 border-l border-[#262c36]">
          <button
            type="button"
            data-testid="btn-undo"
            disabled={historyPast.length === 0}
            onClick={undo}
            title="Desfazer (Ctrl+Z)"
            className="p-1.5 rounded hover:bg-[#232934] text-[#8b949e] hover:text-[#e6edf3] disabled:opacity-30"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            data-testid="btn-redo"
            disabled={historyFuture.length === 0}
            onClick={redo}
            title="Refazer (Ctrl+Y)"
            className="p-1.5 rounded hover:bg-[#232934] text-[#8b949e] hover:text-[#e6edf3] disabled:opacity-30"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            data-testid="btn-duplicate"
            disabled={!selectedPartId}
            onClick={duplicateSelectedPart}
            title="Duplicar Peça (Ctrl+D)"
            className="p-1.5 rounded hover:bg-[#232934] text-[#8b949e] hover:text-[#e6edf3] disabled:opacity-30"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleSaveProject}
            title="Salvar .lacorproj.json"
            className="p-1.5 rounded hover:bg-[#232934] text-[#8b949e] hover:text-[#e6edf3]"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Abrir .lacorproj.json"
            className="p-1.5 rounded hover:bg-[#232934] text-[#8b949e] hover:text-[#e6edf3]"
          >
            <FolderOpen className="w-3.5 h-3.5" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.lacorproj.json"
            onChange={handleOpenProject}
            className="hidden"
          />
        </div>

        {/* Real AVR Simulation Controls */}
        <div className="flex items-center gap-1 ml-1 pl-2 border-l border-[#262c36]">
          <button
            type="button"
            data-testid="btn-sim-toggle"
            onClick={simRunning ? stopSimulation : startSimulation}
            className={`h-7 px-2.5 rounded text-[11px] font-medium flex items-center gap-1.5 border ${
              simRunning
                ? 'bg-[#ef4444]/20 border-[#ef4444]/60 text-[#fca5a5] hover:bg-[#ef4444]/30'
                : 'bg-[#22c55e]/20 border-[#22c55e]/60 text-[#86efac] hover:bg-[#22c55e]/30'
            }`}
          >
            {simRunning ? (
              <>
                <Square className="w-3 h-3 fill-current" />
                <span>Parar</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Simular</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={resetSimulation}
            title="Resetar MCU"
            className="p-1.5 rounded hover:bg-[#232934] text-[#8b949e] hover:text-[#e6edf3]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {simRunning && (
            <span className="font-mono-tech text-[10px] px-1.5 py-0.5 rounded bg-[#111317] border border-[#22c55e]/40 text-[#86efac]">
              16MHz · {(simTimeMs / 1000).toFixed(1)}s
            </span>
          )}

          <button
            type="button"
            data-testid="btn-code-drawer"
            onClick={toggleDrawer}
            className={`h-7 px-2 rounded border text-[11px] flex items-center gap-1 ${
              drawerOpen
                ? 'bg-[#38bdf8]/20 border-[#38bdf8]/60 text-[#7dd3fc]'
                : 'bg-[#111317] border-[#262c36] text-[#8b949e] hover:text-[#e6edf3]'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Código</span>
          </button>
        </div>
      </div>
      ) : workspaceTab === 'cad' ? (
        <div className="hidden md:flex items-center gap-2 text-[11px] font-mono-tech text-[#8b949e]">
          <span className="text-[#38bdf8]">MODELADOR 3D DUAL</span>
          <span>·</span>
          <span>Manifold-3D WASM (Apache-2.0) · Sketch/Hull/STL · DFM · Laser DXF/SVG</span>
        </div>
      ) : workspaceTab === 'assembly' ? (
        <div className="hidden md:flex items-center gap-2 text-[11px] font-mono-tech text-[#8b949e]">
          <span className="text-[#f97316]">MONTADOR MECÂNICO 3D (ASSEMBLY)</span>
          <span>·</span>
          <span>Mates · CoM Composto · Gabarito Oficial · Calculadora TWR Drone</span>
        </div>
      ) : (
        <div className="hidden md:flex items-center gap-2 text-[11px] font-mono-tech text-[#8b949e]">
          <span className="text-[#22c55e]">ARENA FÍSICA RAPIER3D</span>
          <span>·</span>
          <span>60 Hz · Curva Torque×RPM · Voltage Sag · Fragilidade Estrutural · 8× IR PID</span>
        </div>
      )}

      {/* Right: Mass + ERC status pill + inspector toggle */}
      {workspaceTab === 'electronics' ? (
      <div className="flex items-center gap-2 shrink-0">
        <div className="hidden lg:flex items-center gap-1.5 font-mono-tech text-[11px] text-[#8b949e] px-2 py-0.5 rounded bg-[#111317] border border-[#262c36] whitespace-nowrap shrink-0">
          <span>MASSA</span>
          <span className="text-[#e6edf3] font-semibold">{totalMass.toFixed(1)} g</span>
        </div>

        <button
          type="button"
          data-testid="btn-erc-status"
          onClick={() => setRightTab('erc')}
          className={`h-7 px-2.5 rounded border text-[11px] font-mono-tech flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
            critical > 0
              ? 'bg-[#ef4444]/15 border-[#ef4444]/60 text-[#fca5a5]'
              : warning > 0
                ? 'bg-[#f59e0b]/15 border-[#f59e0b]/60 text-[#fcd34d]'
                : 'bg-[#22c55e]/15 border-[#22c55e]/50 text-[#86efac]'
          }`}
        >
          {critical > 0 ? (
            <ShieldAlert className="w-3.5 h-3.5 text-[#ef4444]" />
          ) : warning > 0 ? (
            <AlertTriangle className="w-3.5 h-3.5 text-[#f59e0b]" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5 text-[#22c55e]" />
          )}
          <span>
            ERC: {critical > 0 ? `${critical} CRÍT` : warning > 0 ? `${warning} AVISO` : 'OK'}
          </span>
        </button>

        <button
          type="button"
          onClick={toggleRight}
          title="Alternar Inspetor / ERC"
          className="p-1.5 rounded hover:bg-[#232934] text-[#8b949e] hover:text-[#e6edf3]"
        >
          <PanelRight className="w-4 h-4" />
        </button>
      </div>
      ) : (
        <div className="flex items-center gap-2 shrink-0 font-mono-tech text-[11px] text-[#86efac]">
          <span className="px-2 py-0.5 rounded bg-[#22c55e]/15 border border-[#22c55e]/40">
            {workspaceTab === 'arena' ? 'Rapier3D WASM (Apache-2.0)' : 'Web Worker Isolado'}
          </span>
        </div>
      )}
    </header>
  );
}
