import { Suspense, lazy, useEffect, useState } from 'react';
import { TopBar } from './components/TopBar.js';
import { CatalogSidebar } from './components/CatalogSidebar.js';
import { BenchContextBar } from './components/BenchContextBar.js';
import { MissionPanel } from './components/MissionPanel.js';
import { RightInspector } from './components/RightInspector.js';
import { BenchTabs } from './components/BenchTabs.js';
import { StatusBar } from './components/StatusBar.js';
import { HomeHub } from './components/HomeHub.js';
import { CommandPalette } from './components/CommandPalette.js';
import { AccountDialog } from './components/AccountDialog.js';
import { ViewBanner } from './components/ViewBanner.js';
import { Tour } from './components/Tour.js';
import { AppearanceDialog } from './components/AppearanceDialog.js';
import { useCloudStore } from './cloud/useCloudStore.js';
import { startUsage } from './cloud/usage.js';
import { PartsDialog } from './components/PartsDialog.js';
import { redoStudio, undoStudio } from './project/studioRegistry.js';
import { findMission } from './project/missions.js';
import { startTrail } from './project/trail.js';
import { useProjectStore } from './project/useProjectStore.js';
import { useLabStore } from './store/useLabStore.js';
import { useUiStore } from './store/useUiStore.js';

// Fora do primeiro carregamento: a tela inicial abre sem o 3D e sem os editores
const WorkbenchViewport = lazy(() => import('./components/WorkbenchViewport.js').then((m) => ({ default: m.WorkbenchViewport })));
const FirmwareDrawer = lazy(() => import('./components/FirmwareDrawer.js').then((m) => ({ default: m.FirmwareDrawer })));
const GuidePanel = lazy(() => import('./components/GuidePanel.js').then((m) => ({ default: m.GuidePanel })));
const InventoryDialog = lazy(() => import('./components/InventoryDialog.js').then((m) => ({ default: m.InventoryDialog })));
const AssemblyManual = lazy(() => import('./components/AssemblyManual.js').then((m) => ({ default: m.AssemblyManual })));
const CadStudio = lazy(() =>
  import('./components/CadStudio.js').then((m) => ({ default: m.CadStudio })),
);
const AssemblyStudio = lazy(() =>
  import('./components/AssemblyStudio.js').then((m) => ({ default: m.AssemblyStudio })),
);
const ArenaStudio = lazy(() =>
  import('./components/ArenaStudio.js').then((m) => ({ default: m.ArenaStudio })),
);
const ChallengeStage = lazy(() => import('./components/ChallengeStage.js').then((m) => ({ default: m.ChallengeStage })));
const ChallengePanel = lazy(() => import('./components/ChallengePanel.js').then((m) => ({ default: m.ChallengePanel })));
const DuelArena = lazy(() => import('./components/DuelArena.js').then((m) => ({ default: m.DuelArena })));
const RaceArena = lazy(() => import('./components/RaceArena.js').then((m) => ({ default: m.RaceArena })));
const LegoStudio = lazy(() =>
  import('./components/LegoStudio.js').then((m) => ({ default: m.LegoStudio })),
);

export function App() {
  const workspaceTab = useLabStore((s) => s.workspaceTab);
  const ready = useProjectStore((s) => s.ready);
  const currentId = useProjectStore((s) => s.currentId);
  const currentMissionId = useProjectStore((s) => s.currentMissionId);
  const homeOpen = useProjectStore((s) => s.homeOpen);
  const notice = useProjectStore((s) => s.notice);
  const dismissNotice = useProjectStore((s) => s.dismissNotice);
  const paletteOpen = useUiStore((s) => s.paletteOpen);
  const studioMission = findMission(currentMissionId)?.usesStudios;
  const partsOpen = useUiStore((s) => s.partsOpen);
  const inventory = useUiStore((s) => s.inventory);
  const aiOpen = useUiStore((s) => s.aiOpen);
  const manualOpen = useUiStore((s) => s.manualOpen);
  const hasManual = workspaceTab === 'lego' || workspaceTab === 'electronics';
  const stage = useUiStore((s) => s.stage);
  const inChallenge = useProjectStore((s) => s.currentChallenge !== null);
  /** No projeto de cenário, o guia usa a coluna toda até a pessoa escolher uma peça ou abrir a conferência. */
  const rightOpen = useLabStore((s) => s.rightOpen);
  const picking = useLabStore((s) => s.selectedPartId !== null || s.rightTab === 'erc');
  const duelOpen = useUiStore((s) => s.duelOpen);
  const raceOpen = useUiStore((s) => s.raceOpen);
  const tourStep = useUiStore((s) => s.tourStep);
  const appearanceOpen = useUiStore((s) => s.appearanceOpen);
  // Lazy-mount secondary studios on first visit, then keep alive with CSS `hidden`
  const [cadMounted, setCadMounted] = useState(false);
  const [assemblyMounted, setAssemblyMounted] = useState(false);
  const [arenaMounted, setArenaMounted] = useState(false);
  const [legoMounted, setLegoMounted] = useState(false);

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
    if (workspaceTab === 'lego' && !legoMounted) {
      setLegoMounted(true);
    }
  }, [workspaceTab, cadMounted, assemblyMounted, arenaMounted, legoMounted]);

  useEffect(() => {
    startUsage();
    // Guarda o laboratório para abrir sem internet; sem service worker tudo funciona igual.
    if (import.meta.env.PROD && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined);
    }
  }, []);
  const accountOpen = useCloudStore((s) => s.dialogOpen);
  useEffect(() => (ready ? startTrail() : undefined), [ready]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const project = useProjectStore.getState();
      const ui = useUiStore.getState();
      const key = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;

      if (mod && key === 'k' && project.currentId && !project.homeOpen) {
        e.preventDefault();
        ui.setPaletteOpen(!ui.paletteOpen);
        return;
      }
      if (ui.paletteOpen || ui.duelOpen || ui.raceOpen || ui.stage || ui.tourStep !== null || project.homeOpen) return;

      const target = e.target instanceof HTMLElement ? e.target : null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (target?.closest('.cm-editor, .blocklySvg')) return;

      const state = useLabStore.getState();
      if (mod && (key === 'z' || key === 'y')) {
        e.preventDefault();
        if (key === 'y' || e.shiftKey) redoStudio(state.workspaceTab);
        else undoStudio(state.workspaceTab);
        return;
      }
      if (state.workspaceTab !== 'electronics') return;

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
    <div className="w-screen h-screen flex flex-col bg-canvas text-ink overflow-hidden">
      {currentId && (
        <>
          <TopBar />
          <div className="flex-1 flex min-h-0 relative">
          <div className="flex-1 flex flex-col min-w-0 min-h-0 relative">

          {/* Electronics Workspace (kept alive when hidden; on-demand render sleeps at 0% GPU) */}
          <div
            className={`flex-1 flex flex-col min-h-0 overflow-hidden ${
              workspaceTab === 'electronics' ? '' : 'hidden'
            }`}
          >
            <main className="flex-1 flex max-lg:flex-col min-h-0 overflow-hidden">
              <CatalogSidebar />
              <div className="relative flex-1 flex min-w-0 min-h-0 max-lg:order-first">
                <Suspense fallback={<div className="flex-1 grid place-items-center text-[12px] text-ink-2">Abrindo a bancada…</div>}>
                  <WorkbenchViewport />
                </Suspense>
                <BenchContextBar />
              </div>
              <div className={`shrink-0 flex flex-col min-h-0 max-lg:w-full max-lg:h-[54%] max-lg:overflow-y-auto max-lg:[&>*]:flex-none max-lg:[&>*]:max-h-none ${rightOpen ? '' : 'max-lg:hidden'} ${currentMissionId || inChallenge ? 'w-[292px]' : ''}`}>
                <MissionPanel key={currentId} />
                {inChallenge && (
                  <Suspense fallback={null}>
                    <ChallengePanel key={`${currentId}-projeto`} />
                  </Suspense>
                )}
                {(!inChallenge || picking) && <RightInspector />}
              </div>
            </main>
            <Suspense fallback={<div className="h-9 shrink-0 bg-panel border-t border-line" />}>
              <FirmwareDrawer />
            </Suspense>
            <StatusBar />
            <BenchTabs projectId={currentId} guided={inChallenge || currentMissionId !== null} />
          </div>

          {/* Dual 3D CAD Studio (lazy-mounted once, then kept alive for instant tab switching) */}
          {cadMounted && (
            <main
              className={`flex-1 flex max-lg:flex-col min-h-0 overflow-hidden ${
                workspaceTab === 'cad' ? '' : 'hidden'
              }`}
            >
              <Suspense
                fallback={
                  <div className="flex-1 flex items-center justify-center text-xs font-mono-tech text-ink-2">
                    Carregando CAD 3D…
                  </div>
                }
              >
                <CadStudio />
                {studioMission && <div className="w-[250px] max-lg:w-full max-lg:max-h-[34%] max-lg:overflow-y-auto shrink-0 flex flex-col bg-panel"><MissionPanel key={currentId} /></div>}
              </Suspense>
            </main>
          )}

          {/* Free 3D Mechanical Assembly Studio (lazy-mounted once, kept alive) */}
          {assemblyMounted && (
            <main
              className={`flex-1 flex max-lg:flex-col min-h-0 overflow-hidden ${
                workspaceTab === 'assembly' ? '' : 'hidden'
              }`}
            >
              <Suspense
                fallback={
                  <div className="flex-1 flex items-center justify-center text-xs font-mono-tech text-ink-2">
                    Carregando Montagem 3D…
                  </div>
                }
              >
                <AssemblyStudio active={workspaceTab === 'assembly' && !homeOpen} />
                {studioMission && <div className="w-[250px] max-lg:w-full max-lg:max-h-[34%] max-lg:overflow-y-auto shrink-0 flex flex-col bg-panel"><MissionPanel key={currentId} /></div>}
              </Suspense>
            </main>
          )}

          {/* Rapier3D Physics Arena Studio (lazy-mounted once, pauses RAF cleanly when hidden) */}
          {arenaMounted && (
            <main
              className={`flex-1 flex max-lg:flex-col min-h-0 overflow-hidden ${
                workspaceTab === 'arena' ? '' : 'hidden'
              }`}
            >
              <Suspense
                fallback={
                  <div className="flex-1 flex items-center justify-center text-xs font-mono-tech text-ink-2">
                    Carregando Arena 3D…
                  </div>
                }
              >
                <ArenaStudio active={workspaceTab === 'arena' && !homeOpen} />
              </Suspense>
            </main>
          )}

          {legoMounted && (
            <main className={`flex-1 flex max-lg:flex-col min-h-0 overflow-hidden ${workspaceTab === 'lego' ? '' : 'hidden'}`}>
              <Suspense
                fallback={
                  <div className="flex-1 flex items-center justify-center text-[12px] text-ink-2">Carregando a oficina EV3 e SPIKE…</div>
                }
              >
                <LegoStudio key={currentId} active={workspaceTab === 'lego' && !homeOpen} />
              </Suspense>
            </main>
          )}
          {manualOpen && hasManual && (
            <Suspense fallback={<div className="absolute inset-0 z-30 grid place-items-center bg-panel text-[12px] text-ink-2">Escrevendo o manual…</div>}>
              <AssemblyManual key={`${currentId}-${workspaceTab}`} kind={workspaceTab === 'lego' ? 'lego' : 'circuit'} />
            </Suspense>
          )}
          </div>
          {aiOpen && (
            <Suspense fallback={<div className="w-[360px] max-[900px]:absolute max-[900px]:inset-0 max-[900px]:w-full z-40 shrink-0 bg-panel border-l border-line p-3 text-[12px] text-ink-2">Chamando os assistentes…</div>}>
              <GuidePanel />
            </Suspense>
          )}
          </div>
        </>
      )}
      {!homeOpen && <ViewBanner />}
      {ready && (homeOpen || !currentId) && <HomeHub />}
      {paletteOpen && <CommandPalette />}
      {partsOpen && currentId && <PartsDialog />}
      {inventory && currentId && (
        <Suspense fallback={<div className="fixed inset-0 z-50 bg-black/60 grid place-items-center text-[13px] text-white">Abrindo o inventário…</div>}>
          <InventoryDialog start={inventory} />
        </Suspense>
      )}
      {appearanceOpen && <AppearanceDialog />}
      {accountOpen && <AccountDialog />}
      {duelOpen && (
        <Suspense fallback={<div className="fixed inset-0 z-50 bg-canvas grid place-items-center text-[13px] text-ink-2">Abrindo o dojô…</div>}>
          <DuelArena />
        </Suspense>
      )}
      {raceOpen && (
        <Suspense fallback={<div className="fixed inset-0 z-50 bg-canvas grid place-items-center text-[13px] text-ink-2">Abrindo a pista…</div>}>
          <RaceArena />
        </Suspense>
      )}
      {stage && (
        <Suspense fallback={<div className="fixed inset-0 z-50 bg-canvas grid place-items-center text-[13px] text-ink-2">Abrindo a casa…</div>}>
          <ChallengeStage />
        </Suspense>
      )}
      {tourStep !== null && ready && <Tour step={tourStep} />}
      {notice && (
        <div
          role="alert"
          className="fixed bottom-10 left-1/2 -translate-x-1/2 z-50 w-max max-w-[min(560px,calc(100vw-24px))] rounded-md bg-raised shadow-2xl pl-4 pr-2 py-2 flex items-center gap-3 text-[13px]"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={dismissNotice}
            className="h-8 px-2.5 rounded text-ink-2 hover:text-ink shrink-0"
          >
            Fechar
          </button>
        </div>
      )}
    </div>
  );
}
