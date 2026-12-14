import { useEffect } from 'react';
import { TopBar } from './components/TopBar.js';
import { CatalogSidebar } from './components/CatalogSidebar.js';
import { WorkbenchViewport } from './components/WorkbenchViewport.js';
import { RightInspector } from './components/RightInspector.js';
import { StatusBar } from './components/StatusBar.js';
import { FirmwareDrawer } from './components/FirmwareDrawer.js';
import { CadStudio } from './components/CadStudio.js';
import { useLabStore } from './store/useLabStore.js';

export function App() {
  const workspaceTab = useLabStore((s) => s.workspaceTab);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (target?.closest('.cm-editor')) return;

      const state = useLabStore.getState();
      if (state.workspaceTab !== 'electronics') return;

      const key = e.key.toLowerCase();
      if (key === 'v') {
        state.toggleViewMode();
      } else if (key === 's') {
        state.setToolMode('select');
      } else if (key === 'w') {
        state.setToolMode('wire');
      } else if (key === 'f') {
        state.requestFitAll();
      } else if (key === 'escape') {
        state.cancelWiring();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="w-screen h-screen flex flex-col bg-[#111317] text-[#e6edf3] overflow-hidden">
      <TopBar />
      {workspaceTab === 'electronics' ? (
        <>
          <main className="flex-1 flex min-h-0 overflow-hidden">
            <CatalogSidebar />
            <WorkbenchViewport />
            <RightInspector />
          </main>
          <FirmwareDrawer />
          <StatusBar />
        </>
      ) : (
        <main className="flex-1 flex min-h-0 overflow-hidden">
          <CadStudio />
        </main>
      )}
    </div>
  );
}
