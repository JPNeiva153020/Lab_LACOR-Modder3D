import { Suspense, lazy, useEffect, useState } from 'react';
import { TopBar } from './components/TopBar.js';
import { CatalogSidebar } from './components/CatalogSidebar.js';
import { WorkbenchViewport } from './components/WorkbenchViewport.js';
import { RightInspector } from './components/RightInspector.js';
import { StatusBar } from './components/StatusBar.js';
import { FirmwareDrawer } from './components/FirmwareDrawer.js';
import { useLabStore } from './store/useLabStore.js';

const CadStudio = lazy(() =>
  import('./components/CadStudio.js').then((m) => ({ default: m.CadStudio })),
);
const AssemblyStudio = lazy(() =>
  import('./components/AssemblyStudio.js').then((m) => ({ default: m.AssemblyStudio })),
);
const ArenaStudio = lazy(() =>
  import('./components/ArenaStudio.js').then((m) => ({ default: m.ArenaStudio })),
);

export function App() {
  const workspaceTab = useLabStore((s) => s.workspaceTab);
  // Lazy-mount secondary studios on first visit, then keep alive with CSS `hidden`
  const [cadMounted, setCadMounted] = useState(false);
  const [assemblyMounted, setAssemblyMounted] = useState(false);
  const [arenaMounted, setArenaMounted] = useState(false);

  useEffect(() => {
    if (workspaceTab === 'cad' && !cadMounted) {
      setCadMounted(true);
    }
    if (workspaceTab === 'assembly' && !assemblyMounted) {
      setAssemblyMounted(true);
    }
    if (workspaceTab === 'arena' && !arenaMounted) {
      setArenaMounted(true);
    }
  }, [workspaceTab, cadMounted, assemblyMounted, arenaMounted]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (target?.closest('.cm-editor')) return;

      const state = useLabStore.getState();
      if (state.workspaceTab !== 'electronics') return;

      const key = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;

      // Global Undo / Redo / Duplicate shortcuts
      if (mod && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          state.redo();
        } else {
          state.undo();
        }
        return;
      }
      if (mod && key === 'y') {
        e.preventDefault();
        state.redo();
        return;
      }
      if (mod && key === 'd') {
        e.preventDefault();
        state.duplicateSelectedPart();
        return;
      }

      if (mod) return;

      if (key === 'v') {
        state.toggleViewMode();
      } else if (key === 's') {
        state.setToolMode('select');
      } else if (key === 'w') {
        state.setToolMode('wire');
      } else if (key === 'f') {
        state.requestFitAll();
      } else if (key === 'r' && state.selectedPartId) {
        state.rotatePart(state.selectedPartId, 90);
      } else if (key === 'delete' || key === 'backspace') {
        if (state.selectedWireId) {
          state.removeWire(state.selectedWireId);
        } else if (state.selectedPartId) {
          state.removePart(state.selectedPartId);
        }
      } else if (key === 'escape') {
        state.cancelWiring();
        state.selectWire(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="w-screen h-screen flex flex-col bg-[#111317] text-[#e6edf3] overflow-hidden">
      <TopBar />

      {/* Electronics Workspace (kept alive when hidden; on-demand render sleeps at 0% GPU) */}
      <div
        className={`flex-1 flex flex-col min-h-0 overflow-hidden ${
          workspaceTab === 'electronics' ? '' : 'hidden'
        }`}
      >
        <main className="flex-1 flex min-h-0 overflow-hidden">
          <CatalogSidebar />
          <WorkbenchViewport />
          <RightInspector />
        </main>
        <FirmwareDrawer />
        <StatusBar />
      </div>

      {/* Dual 3D CAD Studio (lazy-mounted once, then kept alive for instant tab switching) */}
      {cadMounted && (
        <main
          className={`flex-1 flex min-h-0 overflow-hidden ${
            workspaceTab === 'cad' ? '' : 'hidden'
          }`}
        >
          <Suspense
            fallback={
              <div className="flex-1 flex items-center justify-center text-xs font-mono-tech text-[#8b949e]">
                Carregando Modelador CAD 3D (Manifold-3D WASM)...
              </div>
            }
          >
            <CadStudio />
          </Suspense>
        </main>
      )}

      {/* Free 3D Mechanical Assembly Studio (lazy-mounted once, kept alive) */}
      {assemblyMounted && (
        <main
          className={`flex-1 flex min-h-0 overflow-hidden ${
            workspaceTab === 'assembly' ? '' : 'hidden'
          }`}
        >
          <Suspense
            fallback={
              <div className="flex-1 flex items-center justify-center text-xs font-mono-tech text-[#8b949e]">
                Carregando Montador Mecânico 3D (Assembly Studio)...
              </div>
            }
          >
            <AssemblyStudio active={workspaceTab === 'assembly'} />
          </Suspense>
        </main>
      )}

      {/* Rapier3D Physics Arena Studio (lazy-mounted once, pauses RAF cleanly when hidden) */}
      {arenaMounted && (
        <main
          className={`flex-1 flex min-h-0 overflow-hidden ${
            workspaceTab === 'arena' ? '' : 'hidden'
          }`}
        >
          <Suspense
            fallback={
              <div className="flex-1 flex items-center justify-center text-xs font-mono-tech text-[#8b949e]">
                Carregando Arena Física Rapier3D (WASM)...
              </div>
            }
          >
            <ArenaStudio active={workspaceTab === 'arena'} />
          </Suspense>
        </main>
      )}
    </div>
  );
}
