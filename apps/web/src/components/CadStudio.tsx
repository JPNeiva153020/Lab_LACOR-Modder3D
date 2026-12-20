import { useEffect, useRef, useState } from 'react';
import { EditorView, basicSetup } from 'codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { oneDark } from '@codemirror/theme-one-dark';
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  Code2,
  Cpu,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FilePlus2,
  FileText,
  Hexagon,
  Layers,
  Link2,
  Lock,
  Plus,
  RotateCcw,
  Scissors,
  SlidersHorizontal,
  Trash2,
  Triangle,
  Upload,
} from 'lucide-react';
import { CAD_MATERIALS, CAD_MATERIAL_BY_ID, LACOR_CAD_PRESETS } from '@lacor/cad-kernel';
import { useCadStore } from '../store/useCadStore.js';
import { useLabStore } from '../store/useLabStore.js';
import { CadViewport } from './CadViewport.js';

export function CadStudio() {
  const presetId = useCadStore((s) => s.presetId);
  const cadMode = useCadStore((s) => s.cadMode);
  const visualDoc = useCadStore((s) => s.visualDoc);
  const codeSource = useCadStore((s) => s.codeSource);
  const evalResult = useCadStore((s) => s.evalResult);
  const selectedFeatureId = useCadStore((s) => s.selectedFeatureId);
  const syncWorkbenchElectronics = useCadStore((s) => s.syncWorkbenchElectronics);
  const workbenchPartPoses = useCadStore((s) => s.workbenchPartPoses);
  const selectedWorkbenchPartId = useCadStore((s) => s.selectedWorkbenchPartId);
  const laserKerfMm = useCadStore((s) => s.laserKerfMm);
  const laserMode = useCadStore((s) => s.laserMode);
  const workbenchParts = useLabStore((s) => s.project.circuit.parts);

  const loadCadPreset = useCadStore((s) => s.loadCadPreset);
  const newBlankCadProject = useCadStore((s) => s.newBlankCadProject);
  const clearCadFeatures = useCadStore((s) => s.clearCadFeatures);
  const toggleSyncWorkbenchElectronics = useCadStore((s) => s.toggleSyncWorkbenchElectronics);
  const selectWorkbenchPart = useCadStore((s) => s.selectWorkbenchPart);
  const ensureWorkbenchPartPoses = useCadStore((s) => s.ensureWorkbenchPartPoses);
  const updateWorkbenchPartPose = useCadStore((s) => s.updateWorkbenchPartPose);
  const resetWorkbenchPartPoses = useCadStore((s) => s.resetWorkbenchPartPoses);
  const generateEnclosureFromWorkbench = useCadStore((s) => s.generateEnclosureFromWorkbench);
  const setCadMode = useCadStore((s) => s.setCadMode);
  const convertVisualToCode = useCadStore((s) => s.convertVisualToCode);
  const selectFeature = useCadStore((s) => s.selectFeature);
  const addFeature = useCadStore((s) => s.addFeature);
  const addSketchFeature = useCadStore((s) => s.addSketchFeature);
  const importStlBuffer = useCadStore((s) => s.importStlBuffer);
  const updateFeature = useCadStore((s) => s.updateFeature);
  const removeFeature = useCadStore((s) => s.removeFeature);
  const updateSlice = useCadStore((s) => s.updateSlice);
  const setMaterial = useCadStore((s) => s.setMaterial);
  const setWallMm = useCadStore((s) => s.setWallMm);
  const setInfillPct = useCadStore((s) => s.setInfillPct);
  const setCodeSource = useCadStore((s) => s.setCodeSource);
  const setParamOverride = useCadStore((s) => s.setParamOverride);
  const setLaserKerfMm = useCadStore((s) => s.setLaserKerfMm);
  const setLaserMode = useCadStore((s) => s.setLaserMode);
  const triggerEvaluate = useCadStore((s) => s.triggerEvaluate);
  const exportStlFile = useCadStore((s) => s.exportStlFile);
  const exportLaserFile = useCadStore((s) => s.exportLaserFile);
  const exportBomFile = useCadStore((s) => s.exportBomFile);
  const stlInputRef = useRef<HTMLInputElement | null>(null);

  const [exportMsg, setExportMsg] = useState<string | null>(null);
  const [sidebarWidth, setSidebarWidth] = useState(348);
  const resizingRef = useRef(false);
  const editorHostRef = useRef<HTMLDivElement | null>(null);
  const editorViewRef = useRef<EditorView | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onMove = (ev: MouseEvent) => {
      if (!resizingRef.current) return;
      setSidebarWidth(Math.max(280, Math.min(740, ev.clientX)));
    };
    const onUp = () => {
      if (resizingRef.current) {
        resizingRef.current = false;
        document.body.style.cursor = '';
      }
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  // Mount CodeMirror 6 JS editor when in Code-CAD mode
  useEffect(() => {
    if (cadMode !== 'code' || !editorHostRef.current) return;

    const view = new EditorView({
      doc: useCadStore.getState().codeSource,
      extensions: [
        basicSetup,
        javascript(),
        oneDark,
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            const nextCode = update.state.doc.toString();
            setCodeSource(nextCode);
            if (debounceRef.current) clearTimeout(debounceRef.current);
            debounceRef.current = setTimeout(() => {
              void triggerEvaluate();
            }, 240);
          }
        }),
        EditorView.theme({
          '&': { height: '100%', fontSize: '11px' },
          '.cm-scroller': { overflow: 'auto' },
        }),
      ],
      parent: editorHostRef.current,
    });
    editorViewRef.current = view;

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      view.destroy();
      editorViewRef.current = null;
    };
  }, [cadMode, setCodeSource, triggerEvaluate]);

  // Sync external preset/code changes into CodeMirror
  useEffect(() => {
    const view = editorViewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== codeSource) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: codeSource },
      });
    }
  }, [codeSource]);

  const selectedFeat = visualDoc.features.find((f) => f.id === selectedFeatureId) ?? null;
  const activeMaterial = CAD_MATERIAL_BY_ID[visualDoc.materialId] ?? CAD_MATERIAL_BY_ID.pla;

  const handleExportStl = () => {
    const res = exportStlFile();
    if (res.ok) {
      setExportMsg(`Exportado ${res.fileName} (${(res.bytes / 1024).toFixed(1)} KB)`);
      setTimeout(() => setExportMsg(null), 3500);
    }
  };

  const handleExportLaser = async (format: 'dxf' | 'svg') => {
    const res = await exportLaserFile(format);
    if (res.ok) {
      setExportMsg(
        `Laser ${format.toUpperCase()}: ${res.sheetCount} chapa(s) · ${(res.bytes / 1024).toFixed(1)} KB`,
      );
      setTimeout(() => setExportMsg(null), 4000);
    } else if (res.error) {
      setExportMsg(`Erro laser: ${res.error}`);
      setTimeout(() => setExportMsg(null), 4000);
    }
  };

  const handleExportBom = () => {
    const res = exportBomFile(workbenchParts);
    if (res.ok) {
      setExportMsg(`Exportada BOM: ${res.fileName}`);
      setTimeout(() => setExportMsg(null), 3500);
    }
  };

  const handleStlFilePicked = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (!file) return;
    const buf = await file.arrayBuffer();
    const res = importStlBuffer(file.name, buf);
    setExportMsg(res.ok ? `STL importado: ${file.name}` : `Erro STL: ${res.error}`);
    setTimeout(() => setExportMsg(null), 4000);
  };

  return (
    <div className="flex-1 flex min-h-0 overflow-hidden bg-[#111317] text-[#e6edf3]">
      {/* Left Panel: Resizable Dual Mode (Visual CSG Tree OR Code-CAD JS + Sliders) */}
      <aside
        style={{ width: `${sidebarWidth}px` }}
        className="shrink-0 bg-[#16191f] flex flex-col min-h-0"
      >
        {/* Preset Selector + New/Clear + Workbench Sync + Mode Toggle */}
        <div className="p-2.5 border-b border-[#262c36] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold tracking-wide text-[#8b949e] uppercase">
              Estúdio CAD 3D Dual
            </span>
            <span className="font-mono-tech text-[10px] text-[#38bdf8]">Apache-2.0</span>
          </div>

          <select
            aria-label="Selecionar peça CAD LACOR"
            data-testid="select-cad-preset"
            value={LACOR_CAD_PRESETS.some((p) => p.id === presetId) ? presetId : '__custom__'}
            onChange={(e) => {
              if (e.target.value !== '__custom__') loadCadPreset(e.target.value);
            }}
            className="w-full h-7 bg-[#111317] border border-[#2a313d] rounded px-2 text-[11px] text-[#e6edf3] focus:outline-none focus:border-[#38bdf8]"
          >
            {!LACOR_CAD_PRESETS.some((p) => p.id === presetId) && (
              <option value="__custom__">{visualDoc.name}</option>
            )}
            {LACOR_CAD_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              data-testid="btn-cad-new"
              onClick={newBlankCadProject}
              className="h-6 rounded bg-[#111317] hover:bg-[#1e2430] border border-[#2a313d] text-[10px] text-[#e6edf3] flex items-center justify-center gap-1"
            >
              <FilePlus2 className="w-3 h-3 text-[#38bdf8]" />
              <span>+ Novo Vazio</span>
            </button>
            <button
              type="button"
              data-testid="btn-cad-clear"
              onClick={clearCadFeatures}
              className="h-6 rounded bg-[#111317] hover:bg-[#2a181c] border border-[#2a313d] hover:border-[#ef4444]/50 text-[10px] text-[#cbd5e1] flex items-center justify-center gap-1"
            >
              <Eraser className="w-3 h-3 text-[#f87171]" />
              <span>Limpar Peças</span>
            </button>
          </div>

          {/* Electronics Workbench <-> CAD 3D Bridge (for MNR Cold Chain & Custom Robots!) */}
          <div className="p-2 rounded bg-[#111317] border border-[#262c36] space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-mono-tech">
              <span className="text-[#8b949e] flex items-center gap-1">
                <Link2 className="w-3 h-3 text-[#22c55e]" />
                Bancada Eletrônica
              </span>
              <span className="text-[#cbd5e1]">{workbenchParts.length} peças</span>
            </div>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                data-testid="btn-cad-sync-workbench"
                onClick={() => {
                  const nextOn = !syncWorkbenchElectronics;
                  toggleSyncWorkbenchElectronics();
                  if (nextOn) ensureWorkbenchPartPoses(workbenchParts);
                }}
                className={`h-6 px-1.5 rounded text-[10px] border transition-colors ${
                  syncWorkbenchElectronics
                    ? 'bg-[#22c55e]/20 border-[#22c55e]/60 text-[#86efac] font-medium'
                    : 'bg-[#16191f] border-[#262c36] text-[#8b949e] hover:text-[#e6edf3]'
                }`}
              >
                {syncWorkbenchElectronics ? '● Bancada Visível' : 'Mostrar Bancada'}
              </button>
              <button
                type="button"
                data-testid="btn-cad-gen-enclosure"
                onClick={() => {
                  generateEnclosureFromWorkbench(workbenchParts);
                  ensureWorkbenchPartPoses(workbenchParts);
                }}
                className="h-6 px-1.5 rounded text-[10px] bg-[#38bdf8]/15 hover:bg-[#38bdf8]/25 border border-[#38bdf8]/50 text-[#7dd3fc] font-medium"
              >
                Gerar Case
              </button>
            </div>
            {syncWorkbenchElectronics && workbenchParts.length > 0 && (() => {
              const selPart =
                workbenchParts.find((p) => p.instanceId === selectedWorkbenchPartId) ??
                workbenchParts[0];
              const selPose = selPart
                ? (workbenchPartPoses[selPart.instanceId] ?? {
                    positionMm: [0, 3.5, 0] as [number, number, number],
                    rotationDeg: [0, -selPart.rotationDeg, 0] as [number, number, number],
                  })
                : null;
              return (
                <div
                  data-testid="cad-workbench-reposition"
                  className="mt-1.5 pt-1.5 border-t border-[#262c36] space-y-1.5"
                >
                  <div className="flex items-center justify-between text-[9.5px]">
                    <span className="flex items-center gap-1 text-[#86efac] font-mono-tech">
                      <Lock className="w-2.5 h-2.5" /> Pinos/Fios travados
                    </span>
                    <button
                      type="button"
                      onClick={() => resetWorkbenchPartPoses(workbenchParts)}
                      className="flex items-center gap-0.5 text-[#8b949e] hover:text-[#e6edf3]"
                    >
                      <RotateCcw className="w-2.5 h-2.5" /> Resetar
                    </button>
                  </div>
                  <div className="max-h-20 overflow-y-auto space-y-0.5 pr-0.5">
                    {workbenchParts.map((p) => {
                      const active = selPart?.instanceId === p.instanceId;
                      return (
                        <button
                          key={p.instanceId}
                          type="button"
                          onClick={() => {
                            ensureWorkbenchPartPoses(workbenchParts);
                            selectWorkbenchPart(p.instanceId);
                          }}
                          className={`w-full text-left px-1.5 py-0.5 rounded text-[10px] truncate border ${
                            active
                              ? 'bg-[#38bdf8]/20 border-[#38bdf8]/70 text-[#e0f2fe]'
                              : 'bg-[#16191f] border-[#262c36] text-[#94a3b8] hover:text-white'
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                  {selPart && selPose && (
                    <div className="space-y-1">
                      <div className="grid grid-cols-3 gap-1">
                        {(['X', 'Y', 'Z'] as const).map((ax, idx) => (
                          <label key={ax} className="flex flex-col gap-0.5">
                            <span className="text-[9px] font-mono-tech text-[#8b949e]">
                              Pos {ax}
                            </span>
                            <input
                              type="number"
                              step={1}
                              data-testid={`cad-wb-pos-${ax.toLowerCase()}`}
                              value={selPose.positionMm[idx]}
                              onChange={(e) => {
                                const next: [number, number, number] = [...selPose.positionMm];
                                next[idx] = Number(e.target.value) || 0;
                                updateWorkbenchPartPose(selPart.instanceId, { positionMm: next });
                              }}
                              className="h-5 bg-[#16191f] border border-[#2a313d] rounded px-1 font-mono-tech text-[10px]"
                            />
                          </label>
                        ))}
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        {(['RX', 'RY', 'RZ'] as const).map((ax, idx) => (
                          <label key={ax} className="flex flex-col gap-0.5">
                            <span className="text-[9px] font-mono-tech text-[#8b949e]">
                              {ax}°
                            </span>
                            <input
                              type="number"
                              step={15}
                              data-testid={`cad-wb-rot-${ax.toLowerCase()}`}
                              value={selPose.rotationDeg[idx]}
                              onChange={(e) => {
                                const next: [number, number, number] = [...selPose.rotationDeg];
                                next[idx] = Number(e.target.value) || 0;
                                updateWorkbenchPartPose(selPart.instanceId, { rotationDeg: next });
                              }}
                              className="h-5 bg-[#16191f] border border-[#2a313d] rounded px-1 font-mono-tech text-[10px]"
                            />
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          <div className="flex items-center gap-1 bg-[#111317] border border-[#262c36] rounded p-0.5">
            <button
              type="button"
              data-testid="btn-cad-visual"
              onClick={() => setCadMode('visual')}
              className={`flex-1 h-6 rounded text-[11px] flex items-center justify-center gap-1 ${
                cadMode === 'visual'
                  ? 'bg-[#38bdf8] text-[#0b1117] font-semibold'
                  : 'text-[#8b949e] hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Visual (CSG)</span>
            </button>
            <button
              type="button"
              data-testid="btn-cad-code"
              onClick={() => setCadMode('code')}
              className={`flex-1 h-6 rounded text-[11px] flex items-center justify-center gap-1 ${
                cadMode === 'code'
                  ? 'bg-[#38bdf8] text-[#0b1117] font-semibold'
                  : 'text-[#8b949e] hover:text-white'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>Code-CAD (JS)</span>
            </button>
          </div>
        </div>

        {cadMode === 'visual' ? (
          <div className="flex-1 overflow-y-auto p-2.5 space-y-3">
            {/* Add Primitive / Electronic Cutout Toolbar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-wide text-[#8b949e] font-semibold">
                  Adicionar Operação
                </span>
                <button
                  type="button"
                  onClick={convertVisualToCode}
                  className="text-[10px] text-[#38bdf8] hover:underline"
                >
                  Visual → Código
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={() => addFeature('box')}
                  className="h-7 rounded bg-[#1d222b] hover:bg-[#272e3a] border border-[#2d3543] text-[10px] flex items-center justify-center gap-1"
                >
                  <Box className="w-3 h-3 text-[#38bdf8]" /> Caixa
                </button>
                <button
                  type="button"
                  onClick={() => addFeature('cylinder')}
                  className="h-7 rounded bg-[#1d222b] hover:bg-[#272e3a] border border-[#2d3543] text-[10px] flex items-center justify-center gap-1"
                >
                  <Plus className="w-3 h-3 text-[#f59e0b]" /> Furo/Cil.
                </button>
                <button
                  type="button"
                  onClick={() => addFeature('ramp')}
                  className="h-7 rounded bg-[#1d222b] hover:bg-[#272e3a] border border-[#2d3543] text-[10px] flex items-center justify-center gap-1"
                >
                  <Triangle className="w-3 h-3 text-[#22c55e]" /> Rampa
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  data-testid="btn-add-sketch"
                  onClick={() => addSketchFeature('hex')}
                  className="h-7 rounded bg-[#1d222b] hover:bg-[#272e3a] border border-[#2d3543] text-[10px] flex items-center justify-center gap-1 text-[#cbd5e1]"
                >
                  <Hexagon className="w-3 h-3 text-[#a855f7]" /> + Sketch 2D
                </button>
                <button
                  type="button"
                  data-testid="btn-import-stl"
                  onClick={() => stlInputRef.current?.click()}
                  className="h-7 rounded bg-[#1d222b] hover:bg-[#272e3a] border border-[#2d3543] text-[10px] flex items-center justify-center gap-1 text-[#cbd5e1]"
                >
                  <Upload className="w-3 h-3 text-[#f97316]" /> Importar .STL
                </button>
                <input
                  ref={stlInputRef}
                  type="file"
                  accept=".stl"
                  onChange={handleStlFilePicked}
                  className="hidden"
                />
              </div>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => addFeature('mount_cutout', 'actuator.servo.mg995')}
                  className="h-7 rounded bg-[#1d222b] hover:bg-[#272e3a] border border-[#2d3543] text-[10px] flex items-center justify-center gap-1 text-[#cbd5e1]"
                >
                  <Cpu className="w-3 h-3 text-[#38bdf8]" /> Encaixe MG995
                </button>
                <button
                  type="button"
                  onClick={() => addFeature('mount_cutout', 'board.arduino.uno')}
                  className="h-7 rounded bg-[#1d222b] hover:bg-[#272e3a] border border-[#2d3543] text-[10px] flex items-center justify-center gap-1 text-[#cbd5e1]"
                >
                  <Cpu className="w-3 h-3 text-[#22c55e]" /> Furos Uno R3
                </button>
              </div>
            </div>

            {/* CSG Feature Tree */}
            <div className="space-y-1">
              <div className="text-[10px] uppercase tracking-wide text-[#8b949e] font-semibold">
                Árvore Paramétrica ({visualDoc.features.length})
              </div>
              {visualDoc.features.map((feat) => {
                const isSel = feat.id === selectedFeatureId;
                return (
                  <div
                    key={feat.id}
                    onClick={() => selectFeature(feat.id)}
                    className={`px-2 py-1.5 rounded border cursor-pointer flex items-center justify-between gap-1 text-[11px] ${
                      isSel
                        ? 'bg-[#1f2937] border-[#38bdf8]'
                        : 'bg-[#111317] border-[#262c36] hover:border-[#374151]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`font-mono-tech text-[9px] px-1 py-0.5 rounded uppercase ${
                          feat.op === 'subtract'
                            ? 'bg-[#ef4444]/20 text-[#fca5a5]'
                            : feat.op === 'intersect'
                              ? 'bg-[#a855f7]/20 text-[#d8b4fe]'
                              : 'bg-[#22c55e]/20 text-[#86efac]'
                        }`}
                      >
                        {feat.op === 'subtract' ? 'CUT' : feat.op === 'intersect' ? 'INT' : 'ADD'}
                      </span>
                      <span className={`truncate ${feat.enabled ? '' : 'line-through opacity-50'}`}>
                        {feat.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateFeature(feat.id, { enabled: !feat.enabled });
                        }}
                        className="p-0.5 text-[#8b949e] hover:text-white"
                      >
                        {feat.enabled ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeFeature(feat.id);
                        }}
                        className="p-0.5 text-[#8b949e] hover:text-[#f87171]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Selected Feature Dimension / Position Editor */}
            {selectedFeat && (
              <div className="p-2 rounded bg-[#111317] border border-[#262c36] space-y-2 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#cbd5e1] truncate">{selectedFeat.name}</span>
                  <select
                    value={selectedFeat.op}
                    onChange={(e) =>
                      updateFeature(selectedFeat.id, {
                        op: e.target.value as 'add' | 'subtract' | 'intersect',
                      })
                    }
                    className="h-6 bg-[#16191f] border border-[#2a313d] rounded px-1.5 text-[10px]"
                  >
                    <option value="add">Unir (ADD)</option>
                    <option value="subtract">Cortar (CUT)</option>
                    <option value="intersect">Interseção</option>
                  </select>
                </div>

                {/* Position X / Y / Z */}
                <div className="grid grid-cols-3 gap-1">
                  {(['X', 'Y', 'Z'] as const).map((axis, idx) => (
                    <label key={axis} className="flex flex-col gap-0.5">
                      <span className="text-[9px] text-[#8b949e] font-mono-tech">Pos {axis}</span>
                      <input
                        type="number"
                        step={1}
                        value={selectedFeat.positionMm[idx]}
                        onChange={(e) => {
                          const nextPos: [number, number, number] = [...selectedFeat.positionMm];
                          nextPos[idx] = Number(e.target.value) || 0;
                          updateFeature(selectedFeat.id, { positionMm: nextPos });
                        }}
                        className="h-6 bg-[#16191f] border border-[#2a313d] rounded px-1.5 font-mono-tech text-[10px]"
                      />
                    </label>
                  ))}
                </div>

                {/* Sketch 2D Parameters (Height, Fillet 2D, Draft Scale) */}
                {selectedFeat.kind === 'sketch' && (
                  <div className="grid grid-cols-3 gap-1">
                    <label className="flex flex-col gap-0.5">
                      <span className="text-[9px] text-[#8b949e] font-mono-tech">Alt (mm)</span>
                      <input
                        type="number"
                        min={1}
                        step={0.5}
                        value={selectedFeat.params.height ?? 4}
                        onChange={(e) =>
                          updateFeature(selectedFeat.id, {
                            params: { height: Math.max(0.5, Number(e.target.value) || 1) },
                          })
                        }
                        className="h-6 bg-[#16191f] border border-[#2a313d] rounded px-1.5 font-mono-tech text-[10px]"
                      />
                    </label>
                    <label className="flex flex-col gap-0.5">
                      <span className="text-[9px] text-[#8b949e] font-mono-tech">Filete 2D</span>
                      <input
                        type="number"
                        min={0}
                        max={12}
                        step={0.5}
                        value={selectedFeat.params.fillet2dMm ?? 3}
                        onChange={(e) =>
                          updateFeature(selectedFeat.id, {
                            params: { fillet2dMm: Math.max(0, Number(e.target.value) || 0) },
                          })
                        }
                        className="h-6 bg-[#16191f] border border-[#2a313d] rounded px-1.5 font-mono-tech text-[10px]"
                      />
                    </label>
                    <label className="flex flex-col gap-0.5">
                      <span className="text-[9px] text-[#8b949e] font-mono-tech">Esc. Topo</span>
                      <input
                        type="number"
                        min={0.2}
                        max={1.8}
                        step={0.1}
                        value={selectedFeat.params.scaleTop ?? 1}
                        onChange={(e) =>
                          updateFeature(selectedFeat.id, {
                            params: { scaleTop: Math.max(0.2, Number(e.target.value) || 1) },
                          })
                        }
                        className="h-6 bg-[#16191f] border border-[#2a313d] rounded px-1.5 font-mono-tech text-[10px]"
                      />
                    </label>
                  </div>
                )}

                {/* Mirror & Array Pattern Modifiers */}
                <div className="grid grid-cols-2 gap-1 pt-1 border-t border-[#262c36]">
                  <label className="flex flex-col gap-0.5">
                    <span className="text-[9px] text-[#8b949e] font-mono-tech">Espelhar</span>
                    <select
                      value={selectedFeat.mirrorAxis ?? 'none'}
                      onChange={(e) =>
                        updateFeature(selectedFeat.id, {
                          mirrorAxis: e.target.value as 'none' | 'x' | 'z',
                        })
                      }
                      className="h-6 bg-[#16191f] border border-[#2a313d] rounded px-1 text-[10px]"
                    >
                      <option value="none">Nenhum</option>
                      <option value="x">Simetria X</option>
                      <option value="z">Simetria Z</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-0.5">
                    <span className="text-[9px] text-[#8b949e] font-mono-tech">Padrão (Array)</span>
                    <select
                      value={selectedFeat.pattern?.kind ?? 'none'}
                      onChange={(e) => {
                        const kind = e.target.value as 'none' | 'linear' | 'circular';
                        updateFeature(selectedFeat.id, {
                          pattern:
                            kind === 'none'
                              ? { kind: 'none', count: 1 }
                              : {
                                  kind,
                                  count: selectedFeat.pattern?.count && selectedFeat.pattern.count > 1 ? selectedFeat.pattern.count : 4,
                                  stepMm: selectedFeat.pattern?.stepMm ?? 14,
                                  radiusMm: selectedFeat.pattern?.radiusMm ?? 18,
                                },
                        });
                      }}
                      className="h-6 bg-[#16191f] border border-[#2a313d] rounded px-1 text-[10px]"
                    >
                      <option value="none">Nenhum</option>
                      <option value="linear">Linear (X)</option>
                      <option value="circular">Circular (Y)</option>
                    </select>
                  </label>
                </div>

                {/* Dimensions */}
                {(selectedFeat.kind === 'box' || selectedFeat.kind === 'ramp') && (
                  <div className="grid grid-cols-3 gap-1">
                    {(['width', 'height', 'depth'] as const).map((dim) => (
                      <label key={dim} className="flex flex-col gap-0.5">
                        <span className="text-[9px] text-[#8b949e] font-mono-tech">
                          {dim === 'width' ? 'Larg' : dim === 'height' ? 'Alt' : 'Prof'}
                        </span>
                        <input
                          type="number"
                          min={1}
                          step={1}
                          value={selectedFeat.params[dim] ?? 10}
                          onChange={(e) =>
                            updateFeature(selectedFeat.id, {
                              params: { [dim]: Math.max(1, Number(e.target.value) || 1) },
                            })
                          }
                          className="h-6 bg-[#16191f] border border-[#2a313d] rounded px-1.5 font-mono-tech text-[10px]"
                        />
                      </label>
                    ))}
                  </div>
                )}

                {selectedFeat.kind === 'cylinder' && (
                  <div className="grid grid-cols-2 gap-1">
                    <label className="flex flex-col gap-0.5">
                      <span className="text-[9px] text-[#8b949e] font-mono-tech">Raio (mm)</span>
                      <input
                        type="number"
                        min={0.5}
                        step={0.5}
                        value={selectedFeat.params.radius ?? 4}
                        onChange={(e) =>
                          updateFeature(selectedFeat.id, {
                            params: { radius: Math.max(0.5, Number(e.target.value) || 0.5) },
                          })
                        }
                        className="h-6 bg-[#16191f] border border-[#2a313d] rounded px-1.5 font-mono-tech text-[10px]"
                      />
                    </label>
                    <label className="flex flex-col gap-0.5">
                      <span className="text-[9px] text-[#8b949e] font-mono-tech">Altura (mm)</span>
                      <input
                        type="number"
                        min={1}
                        step={1}
                        value={selectedFeat.params.height ?? 12}
                        onChange={(e) =>
                          updateFeature(selectedFeat.id, {
                            params: { height: Math.max(1, Number(e.target.value) || 1) },
                          })
                        }
                        className="h-6 bg-[#16191f] border border-[#2a313d] rounded px-1.5 font-mono-tech text-[10px]"
                      />
                    </label>
                  </div>
                )}
              </div>
            )}

            {/* Real splitByPlane Slice Section */}
            <div className="p-2 rounded bg-[#111317] border border-[#262c36] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold flex items-center gap-1.5 text-[#cbd5e1]">
                  <Scissors className="w-3.5 h-3.5 text-[#f59e0b]" /> Fatiar Peça (splitByPlane)
                </span>
                <input
                  type="checkbox"
                  data-testid="toggle-cad-slice"
                  checked={visualDoc.slice.enabled}
                  onChange={(e) => updateSlice({ enabled: e.target.checked })}
                  className="accent-[#38bdf8]"
                />
              </div>
              {visualDoc.slice.enabled && (
                <div className="space-y-1.5 text-[10px] font-mono-tech">
                  <div className="flex items-center gap-1">
                    {(['x', 'y', 'z'] as const).map((ax) => (
                      <button
                        key={ax}
                        type="button"
                        onClick={() => updateSlice({ axis: ax })}
                        className={`flex-1 h-6 rounded border uppercase ${
                          visualDoc.slice.axis === ax
                            ? 'bg-[#38bdf8]/20 border-[#38bdf8] text-[#7dd3fc]'
                            : 'bg-[#16191f] border-[#262c36] text-[#8b949e]'
                        }`}
                      >
                        Plano {ax}
                      </button>
                    ))}
                  </div>
                  <label className="block">
                    <div className="flex justify-between text-[#8b949e]">
                      <span>Deslocamento</span>
                      <span className="text-[#e6edf3]">{visualDoc.slice.offsetMm} mm</span>
                    </div>
                    <input
                      type="range"
                      min={-30}
                      max={30}
                      step={1}
                      value={visualDoc.slice.offsetMm}
                      onChange={(e) => updateSlice({ offsetMm: Number(e.target.value) })}
                      className="w-full accent-[#38bdf8]"
                    />
                  </label>
                  <label className="block">
                    <div className="flex justify-between text-[#8b949e]">
                      <span>Explodir Metades</span>
                      <span className="text-[#e6edf3]">{visualDoc.slice.explodeMm} mm</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={30}
                      step={1}
                      value={visualDoc.slice.explodeMm}
                      onChange={(e) => updateSlice({ explodeMm: Number(e.target.value) })}
                      className="w-full accent-[#f59e0b]"
                    />
                  </label>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Code-CAD Mode: Automatic param() Sliders + CodeMirror 6 JS Editor */
          <div className="flex-1 flex flex-col min-h-0">
            {evalResult && evalResult.params.length > 0 && (
              <div className="p-2.5 border-b border-[#262c36] space-y-2 bg-[#13161c] max-h-[210px] overflow-y-auto">
                <div className="text-[10px] uppercase tracking-wide text-[#8b949e] font-semibold flex items-center gap-1">
                  <SlidersHorizontal className="w-3 h-3 text-[#38bdf8]" /> Parâmetros (`param()`)
                </div>
                {evalResult.params.map((p) => (
                  <label key={p.name} className="block text-[10px] font-mono-tech">
                    <div className="flex justify-between text-[#cbd5e1] mb-0.5">
                      <span>{p.label}</span>
                      <span className="text-[#38bdf8] font-semibold">
                        {p.value} {p.unit ?? 'mm'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={p.min}
                      max={p.max}
                      step={p.step}
                      value={p.value}
                      onChange={(e) => setParamOverride(p.name, Number(e.target.value))}
                      className="w-full accent-[#38bdf8]"
                    />
                  </label>
                ))}
              </div>
            )}

            <div ref={editorHostRef} className="flex-1 min-h-0 overflow-hidden" />

            {evalResult && !evalResult.ok && evalResult.error && (
              <div className="p-2 bg-[#ef4444]/15 border-t border-[#ef4444]/60 text-[10px] font-mono-tech text-[#fca5a5]">
                {evalResult.error}
              </div>
            )}
          </div>
        )}
      </aside>

      {/* Draggable Vertical Resize Handle (expand Code-CAD / Feature Sidebar smoothly!) */}
      <div
        data-testid="cad-sidebar-resizer"
        title="Arraste para expandir ou recolher o painel CAD / Código"
        onMouseDown={() => {
          resizingRef.current = true;
          document.body.style.cursor = 'col-resize';
        }}
        className="w-1.5 shrink-0 cursor-col-resize bg-[#262c36] hover:bg-[#38bdf8] transition-colors"
      />

      {/* Center: 3D CAD PBR Viewport */}
      <CadViewport />

      {/* Right Panel: Materials, Infill, Physics Telemetry (Volume, Mass, CoM) & STL Export */}
      <aside className="w-[272px] shrink-0 bg-[#16191f] border-l border-[#262c36] p-3 flex flex-col gap-3 overflow-y-auto">
        <div className="space-y-1.5">
          <div className="text-[10px] uppercase tracking-wide text-[#8b949e] font-semibold">
            Material & Densidade
          </div>
          <div className="grid grid-cols-1 gap-1">
            {CAD_MATERIALS.map((mat) => {
              const active = mat.id === visualDoc.materialId;
              return (
                <button
                  key={mat.id}
                  type="button"
                  onClick={() => setMaterial(mat.id)}
                  className={`px-2 py-1.5 rounded border text-left flex items-center justify-between text-[11px] ${
                    active
                      ? 'bg-[#1f2937] border-[#38bdf8] text-white'
                      : 'bg-[#111317] border-[#262c36] text-[#9ca3af] hover:border-[#374151]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-white/30"
                      style={{ backgroundColor: mat.colorHex }}
                    />
                    <span>{mat.name}</span>
                  </span>
                  <span className="font-mono-tech text-[10px] text-[#8b949e]">
                    {mat.densityGCm3.toFixed(2)} g/cm³
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3D Printing Shell & Infill controls */}
        {activeMaterial.printable && (
          <div className="p-2.5 rounded bg-[#111317] border border-[#262c36] space-y-2 text-[11px] font-mono-tech">
            <div className="text-[10px] uppercase tracking-wide text-[#8b949e] font-sans font-semibold">
              Impressão 3D (Casca + Infill)
            </div>
            <label className="block">
              <div className="flex justify-between text-[#8b949e]">
                <span>Preenchimento (Infill)</span>
                <span className="text-[#38bdf8] font-semibold">{visualDoc.infillPct}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                step={5}
                value={visualDoc.infillPct}
                onChange={(e) => setInfillPct(Number(e.target.value))}
                className="w-full accent-[#38bdf8]"
              />
            </label>
            <label className="block">
              <div className="flex justify-between text-[#8b949e]">
                <span>Parede / Perímetro</span>
                <span className="text-[#e6edf3]">{visualDoc.wallMm.toFixed(1)} mm</span>
              </div>
              <input
                type="range"
                min={0.8}
                max={4.0}
                step={0.4}
                value={visualDoc.wallMm}
                onChange={(e) => setWallMm(Number(e.target.value))}
                className="w-full accent-[#38bdf8]"
              />
            </label>
          </div>
        )}

        {/* Live Physics Telemetry */}
        <div className="p-2.5 rounded bg-[#111317] border border-[#262c36] space-y-2">
          <div className="text-[10px] uppercase tracking-wide text-[#8b949e] font-semibold">
            Propriedades Físicas (Tempo Real)
          </div>
          <div className="space-y-1.5 text-[11px] font-mono-tech">
            <div className="flex justify-between">
              <span className="text-[#8b949e]">Volume</span>
              <span className="text-[#e6edf3]">
                {evalResult ? (evalResult.totalVolumeMm3 / 1000).toFixed(2) : '0.00'} cm³
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8b949e]">Área Sup.</span>
              <span className="text-[#e6edf3]">
                {evalResult ? (evalResult.totalSurfaceAreaMm2 / 100).toFixed(1) : '0.0'} cm²
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8b949e]">Dimensões</span>
              <span className="text-[#e6edf3]">
                {evalResult
                  ? `${evalResult.bboxSizeMm[0].toFixed(0)}×${evalResult.bboxSizeMm[1].toFixed(0)}×${evalResult.bboxSizeMm[2].toFixed(0)} mm`
                  : '—'}
              </span>
            </div>
            <div className="pt-1.5 border-t border-[#262c36] flex justify-between">
              <span className="text-[#8b949e]">Massa Peça CAD</span>
              <span className="text-[#38bdf8] font-semibold">
                {evalResult ? evalResult.cadMassGrams.toFixed(2) : '0.00'} g
              </span>
            </div>
            {evalResult && evalResult.electronicsMassGrams > 0 && (
              <div className="flex justify-between">
                <span className="text-[#8b949e]">Eletrônica Acoplada</span>
                <span className="text-[#86efac]">+{evalResult.electronicsMassGrams.toFixed(1)} g</span>
              </div>
            )}
            <div className="flex justify-between text-[12px]">
              <span className="text-[#cbd5e1] font-sans font-semibold">Massa Total</span>
              <span className="text-white font-bold">
                {evalResult ? evalResult.totalMassGrams.toFixed(2) : '0.00'} g
              </span>
            </div>
            <div className="pt-1.5 border-t border-[#262c36]">
              <div className="text-[#8b949e] text-[10px]">Centro de Massa (CoM)</div>
              <div className="text-[#fde047] mt-0.5">
                X:{evalResult?.centerOfMassMm[0].toFixed(1) ?? '0.0'} · Y:
                {evalResult?.centerOfMassMm[1].toFixed(1) ?? '0.0'} · Z:
                {evalResult?.centerOfMassMm[2].toFixed(1) ?? '0.0'} mm
              </div>
            </div>
          </div>
        </div>

        {/* DFM 3D Printing & Fabrication Diagnostics Card */}
        {evalResult?.ok && evalResult.dfm && (
          <div
            data-testid="cad-dfm-card"
            className={`p-2.5 rounded border space-y-1.5 text-[10.5px] font-mono-tech ${
              evalResult.dfm.needsSupports || evalResult.dfm.thinWallWarning
                ? 'bg-[#f59e0b]/10 border-[#f59e0b]/50'
                : 'bg-[#111317] border-[#262c36]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-sans font-semibold text-[#cbd5e1] flex items-center gap-1">
                {evalResult.dfm.needsSupports ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-[#f59e0b]" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#22c55e]" />
                )}
                DFM Fabricação
              </span>
              <span
                className={
                  evalResult.dfm.needsSupports ? 'text-[#fcd34d] font-semibold' : 'text-[#86efac]'
                }
              >
                {evalResult.dfm.needsSupports ? 'Requer Suporte' : 'Sem Suporte'}
              </span>
            </div>
            <div className="flex justify-between text-[#8b949e]">
              <span>Overhang (&gt;45°)</span>
              <span className="text-[#e6edf3]">
                {(evalResult.dfm.overhangAreaMm2 / 100).toFixed(1)} cm² ({evalResult.dfm.overhangPct}%)
              </span>
            </div>
            {evalResult.dfm.printable && (
              <div className="flex justify-between text-[#8b949e]">
                <span>Filamento · Tempo</span>
                <span className="text-[#38bdf8]">
                  {evalResult.dfm.filamentMeters.toFixed(1)} m · ~{evalResult.dfm.estimatedPrintMinutes} min
                </span>
              </div>
            )}
            <div className="flex justify-between text-[#8b949e]">
              <span>Custo Mat. Est.</span>
              <span className="text-[#e6edf3]">R$ {evalResult.dfm.estimatedCostBrl.toFixed(2)}</span>
            </div>
          </div>
        )}

        {/* Fabrication Exports: Binary STL + Laser DXF/SVG (with Kerf) + BOM */}
        <div className="mt-auto space-y-2 pt-2 border-t border-[#262c36]">
          <button
            type="button"
            data-testid="btn-export-stl"
            disabled={!evalResult?.ok || evalResult.parts.length === 0}
            onClick={handleExportStl}
            className="w-full h-8 rounded bg-[#38bdf8] hover:bg-[#7dd3fc] disabled:opacity-40 text-[#0b1117] font-semibold text-[11.5px] flex items-center justify-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar STL (Impressão 3D)</span>
          </button>

          {/* Laser Cutter Block (DXF + SVG + Kerf + Auto Sheets) */}
          <div className="p-2 rounded bg-[#111317] border border-[#262c36] space-y-1.5">
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-semibold uppercase text-[#cbd5e1]">Corte Laser (MDF/Acrílico)</span>
              <span className="font-mono-tech text-[#f97316]">Kerf {laserKerfMm.toFixed(2)}mm</span>
            </div>
            <div className="grid grid-cols-2 gap-1 text-[10px]">
              <select
                data-testid="select-laser-mode"
                value={laserMode}
                onChange={(e) => setLaserMode(e.target.value as 'auto_sheets' | 'top_projection')}
                className="h-6 bg-[#16191f] border border-[#2a313d] rounded px-1 text-[#cbd5e1]"
              >
                <option value="auto_sheets">Auto Chapas</option>
                <option value="top_projection">Projeção Topo</option>
              </select>
              <input
                type="number"
                data-testid="input-laser-kerf"
                min={0}
                max={0.8}
                step={0.05}
                value={laserKerfMm}
                onChange={(e) => setLaserKerfMm(Number(e.target.value) || 0)}
                title="Compensação de Kerf do feixe laser (mm)"
                className="h-6 bg-[#16191f] border border-[#2a313d] rounded px-1.5 font-mono-tech text-[#e6edf3]"
              />
            </div>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                data-testid="btn-export-dxf"
                disabled={!evalResult?.ok || evalResult.parts.length === 0}
                onClick={() => void handleExportLaser('dxf')}
                className="h-7 rounded bg-[#f97316]/20 hover:bg-[#f97316]/30 border border-[#f97316]/60 text-[#fed7aa] font-mono-tech text-[10px] font-semibold disabled:opacity-40"
              >
                Exportar .DXF
              </button>
              <button
                type="button"
                data-testid="btn-export-svg"
                disabled={!evalResult?.ok || evalResult.parts.length === 0}
                onClick={() => void handleExportLaser('svg')}
                className="h-7 rounded bg-[#22c55e]/20 hover:bg-[#22c55e]/30 border border-[#22c55e]/60 text-[#bbf7d0] font-mono-tech text-[10px] font-semibold disabled:opacity-40"
              >
                Exportar .SVG
              </button>
            </div>
          </div>

          <button
            type="button"
            data-testid="btn-export-bom"
            disabled={!evalResult?.ok}
            onClick={handleExportBom}
            className="w-full h-7 rounded bg-[#1d222b] hover:bg-[#272e3a] border border-[#2d3543] text-[#cbd5e1] text-[10.5px] flex items-center justify-center gap-1.5 disabled:opacity-40"
          >
            <FileText className="w-3.5 h-3.5 text-[#38bdf8]" />
            <span>Exportar BOM (.md · Peças + CAD)</span>
          </button>

          {exportMsg && (
            <div className="text-[10px] font-mono-tech text-[#86efac] text-center">{exportMsg}</div>
          )}
        </div>
      </aside>
    </div>
  );
}
