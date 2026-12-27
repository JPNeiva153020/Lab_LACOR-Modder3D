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
  ChevronDown,
  ChevronUp,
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
import { AlignPanel } from './AlignPanel.js';
import { featureBoxes } from '../cad/featureBoxes.js';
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
  const extraFeatureIds = useCadStore((s) => s.extraFeatureIds);
  const { toggleSelectFeature, moveFeatures } = useCadStore.getState();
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
    <div className="studio flex-1 flex min-h-0 overflow-hidden bg-input text-ink">
      {/* Left Panel: Resizable Dual Mode (Visual CSG Tree OR Code-CAD JS + Sliders) */}
      <aside
        style={{ width: `${sidebarWidth}px` }}
        className="shrink-0 bg-panel flex flex-col min-h-0"
      >
        {/* Preset Selector + New/Clear + Workbench Sync + Mode Toggle */}
        <div className="p-2.5 border-b border-line space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold tracking-wide text-ink-2 uppercase">
              Estúdio CAD 3D Dual
            </span>
            
          </div>

          <select
            aria-label="Selecionar peça CAD LACOR"
            data-testid="select-cad-preset"
            value={LACOR_CAD_PRESETS.some((p) => p.id === presetId) ? presetId : '__custom__'}
            onChange={(e) => {
              if (e.target.value !== '__custom__') loadCadPreset(e.target.value);
            }}
            className="w-full h-7 bg-input border border-line rounded px-2 text-[12px] text-ink focus:outline-none focus:border-accent"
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
              className="h-6 rounded bg-input hover:bg-raised border border-line text-[11px] text-ink flex items-center justify-center gap-1"
            >
              <FilePlus2 className="w-3 h-3 text-accent-ink" />
              <span>+ Novo Vazio</span>
            </button>
            <button
              type="button"
              data-testid="btn-cad-clear"
              onClick={clearCadFeatures}
              className="h-6 rounded bg-input hover:bg-raised border border-line hover:border-danger/50 text-[11px] text-ink flex items-center justify-center gap-1"
            >
              <Eraser className="w-3 h-3 text-danger-ink" />
              <span>Limpar Peças</span>
            </button>
          </div>

          {/* Electronics Workbench <-> CAD 3D Bridge (for MNR Cold Chain & Custom Robots!) */}
          <div className="p-2 rounded bg-input border border-line space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono-tech">
              <span className="text-ink-2 flex items-center gap-1">
                <Link2 className="w-3 h-3 text-ok-ink" />
                Bancada Eletrônica
              </span>
              <span className="text-ink">{workbenchParts.length} peças</span>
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
                className={`h-6 px-1.5 rounded text-[11px] border transition-colors ${
                  syncWorkbenchElectronics
                    ? 'bg-accent/20 border-accent/60 text-accent-ink font-medium'
                    : 'bg-panel border-line text-ink-2 hover:text-ink'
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
                className="h-6 px-1.5 rounded text-[11px] bg-accent/15 hover:bg-accent/25 border border-accent/50 text-accent-ink font-medium"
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
                  className="mt-1.5 pt-1.5 border-t border-line space-y-1.5"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="flex items-center gap-1 text-ok-ink font-mono-tech">
                      <Lock className="w-2.5 h-2.5" /> Pinos/Fios travados
                    </span>
                    <button
                      type="button"
                      onClick={() => resetWorkbenchPartPoses(workbenchParts)}
                      className="flex items-center gap-0.5 text-ink-2 hover:text-ink"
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
                          className={`w-full text-left px-1.5 py-0.5 rounded text-[11px] truncate border ${
                            active
                              ? 'bg-accent/20 border-accent/70 text-accent-ink'
                              : 'bg-panel border-line text-ink-2 hover:text-ink'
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
                            <span className="text-[11px] font-mono-tech text-ink-2">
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
                              className="h-5 bg-panel border border-line rounded px-1 font-mono-tech text-[11px]"
                            />
                          </label>
                        ))}
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        {(['RX', 'RY', 'RZ'] as const).map((ax, idx) => (
                          <label key={ax} className="flex flex-col gap-0.5">
                            <span className="text-[11px] font-mono-tech text-ink-2">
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
                              className="h-5 bg-panel border border-line rounded px-1 font-mono-tech text-[11px]"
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

          <div className="flex items-center gap-1 bg-input border border-line rounded p-0.5">
            <button
              type="button"
              data-testid="btn-cad-visual"
              onClick={() => setCadMode('visual')}
              className={`flex-1 h-6 rounded text-[12px] flex items-center justify-center gap-1 ${
                cadMode === 'visual'
                  ? 'bg-accent-solid text-white font-semibold'
                  : 'text-ink-2 hover:text-ink'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Visual (CSG)</span>
            </button>
            <button
              type="button"
              data-testid="btn-cad-code"
              onClick={() => setCadMode('code')}
              className={`flex-1 h-6 rounded text-[12px] flex items-center justify-center gap-1 ${
                cadMode === 'code'
                  ? 'bg-accent-solid text-white font-semibold'
                  : 'text-ink-2 hover:text-ink'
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
                <span className="text-[11px] uppercase tracking-wide text-ink-2 font-semibold">
                  Adicionar Operação
                </span>
                <button
                  type="button"
                  onClick={convertVisualToCode}
                  className="text-[11px] text-accent-ink hover:underline"
                >
                  Visual → Código
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={() => addFeature('box')}
                  className="h-7 rounded bg-raised hover:bg-raised border border-line text-[11px] flex items-center justify-center gap-1"
                >
                  <Box className="w-3 h-3 text-accent-ink" /> Caixa
                </button>
                <button
                  type="button"
                  onClick={() => addFeature('cylinder')}
                  className="h-7 rounded bg-raised hover:bg-raised border border-line text-[11px] flex items-center justify-center gap-1"
                >
                  <Plus className="w-3 h-3 text-warn-ink" /> Furo/Cil.
                </button>
                <button
                  type="button"
                  onClick={() => addFeature('ramp')}
                  className="h-7 rounded bg-raised hover:bg-raised border border-line text-[11px] flex items-center justify-center gap-1"
                >
                  <Triangle className="w-3 h-3 text-ok-ink" /> Rampa
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  data-testid="btn-add-sketch"
                  onClick={() => addSketchFeature('hex')}
                  className="h-7 rounded bg-raised hover:bg-raised border border-line text-[11px] flex items-center justify-center gap-1 text-ink"
                >
                  <Hexagon className="w-3 h-3 text-accent-ink" /> + Sketch 2D
                </button>
                <button
                  type="button"
                  data-testid="btn-import-stl"
                  onClick={() => stlInputRef.current?.click()}
                  className="h-7 rounded bg-raised hover:bg-raised border border-line text-[11px] flex items-center justify-center gap-1 text-ink"
                >
                  <Upload className="w-3 h-3 text-accent-ink" /> Importar .STL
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
                  className="h-7 rounded bg-raised hover:bg-raised border border-line text-[11px] flex items-center justify-center gap-1 text-ink"
                >
                  <Cpu className="w-3 h-3 text-accent-ink" /> Encaixe MG995
                </button>
                <button
                  type="button"
                  onClick={() => addFeature('mount_cutout', 'board.arduino.uno')}
                  className="h-7 rounded bg-raised hover:bg-raised border border-line text-[11px] flex items-center justify-center gap-1 text-ink"
                >
                  <Cpu className="w-3 h-3 text-ok-ink" /> Furos Uno R3
                </button>
              </div>
            </div>

            {/* CSG Feature Tree */}
            <div className="space-y-1">
              <div className="text-[11px] uppercase tracking-wide text-ink-2 font-semibold">
                Árvore Paramétrica ({visualDoc.features.length})
              </div>
              {visualDoc.features.map((feat) => {
                const isSel = feat.id === selectedFeatureId || extraFeatureIds.includes(feat.id);
                return (
                  <div
                    key={feat.id}
                    onClick={(e) => (e.shiftKey || e.ctrlKey || e.metaKey ? toggleSelectFeature : selectFeature)(feat.id)}
                    className={`px-2 py-1.5 rounded border cursor-pointer flex items-center justify-between gap-1 text-[12px] ${
                      isSel
                        ? 'bg-raised border-accent'
                        : 'bg-input border-line hover:border-line'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`font-mono-tech text-[11px] px-1 py-0.5 rounded uppercase ${
                          feat.op === 'subtract'
                            ? 'bg-danger/20 text-danger-ink'
                            : feat.op === 'intersect'
                              ? 'bg-accent/20 text-accent-ink'
                              : 'bg-ok/20 text-ok-ink'
                        }`}
                      >
                        {feat.op === 'subtract' ? 'CUT' : feat.op === 'intersect' ? 'INT' : 'ADD'}
                      </span>
                      <span className={`truncate ${feat.enabled ? '' : 'line-through opacity-50'}`}>
                        {feat.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {isSel &&
                        ([-1, 1] as const).map((step) => (
                          <button
                            key={step}
                            type="button"
                            aria-label={step < 0 ? 'Subir na árvore' : 'Descer na árvore'}
                            title={step < 0 ? 'Subir na árvore' : 'Descer na árvore'}
                            onClick={(e) => {
                              e.stopPropagation();
                              useCadStore.getState().moveFeature(feat.id, step);
                            }}
                            className="p-0.5 text-ink-2 hover:text-ink"
                          >
                            {step < 0 ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </button>
                        ))}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateFeature(feat.id, { enabled: !feat.enabled });
                        }}
                        className="p-0.5 text-ink-2 hover:text-ink"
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
                        className="p-0.5 text-ink-2 hover:text-danger-ink"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <AlignPanel count={extraFeatureIds.length + 1} boxes={featureBoxes} onMove={moveFeatures} />

            {/* Selected Feature Dimension / Position Editor */}
            {selectedFeat && (
              <div className="p-2 rounded bg-input border border-line space-y-2 text-[12px]">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-ink truncate">{selectedFeat.name}</span>
                  <select
                    value={selectedFeat.op}
                    onChange={(e) =>
                      updateFeature(selectedFeat.id, {
                        op: e.target.value as 'add' | 'subtract' | 'intersect',
                      })
                    }
                    className="h-6 bg-panel border border-line rounded px-1.5 text-[11px]"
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
                      <span className="text-[11px] text-ink-2 font-mono-tech">Pos {axis}</span>
                      <input
                        type="number"
                        step={1}
                        value={selectedFeat.positionMm[idx]}
                        onChange={(e) => {
                          const nextPos: [number, number, number] = [...selectedFeat.positionMm];
                          nextPos[idx] = Number(e.target.value) || 0;
                          updateFeature(selectedFeat.id, { positionMm: nextPos });
                        }}
                        className="h-6 bg-panel border border-line rounded px-1.5 font-mono-tech text-[11px]"
                      />
                    </label>
                  ))}
                </div>

                {/* Sketch 2D Parameters (Height, Fillet 2D, Draft Scale) */}
                {selectedFeat.kind === 'sketch' && (
                  <div className="grid grid-cols-3 gap-1">
                    <label className="flex flex-col gap-0.5">
                      <span className="text-[11px] text-ink-2 font-mono-tech">Alt (mm)</span>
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
                        className="h-6 bg-panel border border-line rounded px-1.5 font-mono-tech text-[11px]"
                      />
                    </label>
                    <label className="flex flex-col gap-0.5">
                      <span className="text-[11px] text-ink-2 font-mono-tech">Filete 2D</span>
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
                        className="h-6 bg-panel border border-line rounded px-1.5 font-mono-tech text-[11px]"
                      />
                    </label>
                    <label className="flex flex-col gap-0.5">
                      <span className="text-[11px] text-ink-2 font-mono-tech">Esc. Topo</span>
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
                        className="h-6 bg-panel border border-line rounded px-1.5 font-mono-tech text-[11px]"
                      />
                    </label>
                  </div>
                )}

                {/* Mirror & Array Pattern Modifiers */}
                <div className="grid grid-cols-2 gap-1 pt-1 border-t border-line">
                  <label className="flex flex-col gap-0.5">
                    <span className="text-[11px] text-ink-2 font-mono-tech">Espelhar</span>
                    <select
                      value={selectedFeat.mirrorAxis ?? 'none'}
                      onChange={(e) =>
                        updateFeature(selectedFeat.id, {
                          mirrorAxis: e.target.value as 'none' | 'x' | 'z',
                        })
                      }
                      className="h-6 bg-panel border border-line rounded px-1 text-[11px]"
                    >
                      <option value="none">Nenhum</option>
                      <option value="x">Simetria X</option>
                      <option value="z">Simetria Z</option>
                    </select>
                  </label>
                  <label className="flex flex-col gap-0.5">
                    <span className="text-[11px] text-ink-2 font-mono-tech">Padrão (Array)</span>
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
                      className="h-6 bg-panel border border-line rounded px-1 text-[11px]"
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
                        <span className="text-[11px] text-ink-2 font-mono-tech">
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
                          className="h-6 bg-panel border border-line rounded px-1.5 font-mono-tech text-[11px]"
                        />
                      </label>
                    ))}
                  </div>
                )}

                {selectedFeat.kind === 'cylinder' && (
                  <div className="grid grid-cols-2 gap-1">
                    <label className="flex flex-col gap-0.5">
                      <span className="text-[11px] text-ink-2 font-mono-tech">Raio (mm)</span>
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
                        className="h-6 bg-panel border border-line rounded px-1.5 font-mono-tech text-[11px]"
                      />
                    </label>
                    <label className="flex flex-col gap-0.5">
                      <span className="text-[11px] text-ink-2 font-mono-tech">Altura (mm)</span>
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
                        className="h-6 bg-panel border border-line rounded px-1.5 font-mono-tech text-[11px]"
                      />
                    </label>
                  </div>
                )}
              </div>
            )}

            {/* Real splitByPlane Slice Section */}
            <div className="p-2 rounded bg-input border border-line space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold flex items-center gap-1.5 text-ink">
                  <Scissors className="w-3.5 h-3.5 text-warn-ink" /> Fatiar Peça (splitByPlane)
                </span>
                <input
                  type="checkbox"
                  data-testid="toggle-cad-slice"
                  checked={visualDoc.slice.enabled}
                  onChange={(e) => updateSlice({ enabled: e.target.checked })}
                  className="accent-accent"
                />
              </div>
              {visualDoc.slice.enabled && (
                <div className="space-y-1.5 text-[11px] font-mono-tech">
                  <div className="flex items-center gap-1">
                    {(['x', 'y', 'z'] as const).map((ax) => (
                      <button
                        key={ax}
                        type="button"
                        onClick={() => updateSlice({ axis: ax })}
                        className={`flex-1 h-6 rounded border uppercase ${
                          visualDoc.slice.axis === ax
                            ? 'bg-accent/20 border-accent text-accent-ink'
                            : 'bg-panel border-line text-ink-2'
                        }`}
                      >
                        Plano {ax}
                      </button>
                    ))}
                  </div>
                  <label className="block">
                    <div className="flex justify-between text-ink-2">
                      <span>Deslocamento</span>
                      <span className="text-ink">{visualDoc.slice.offsetMm} mm</span>
                    </div>
                    <input
                      type="range"
                      min={-30}
                      max={30}
                      step={1}
                      value={visualDoc.slice.offsetMm}
                      onChange={(e) => updateSlice({ offsetMm: Number(e.target.value) })}
                      className="w-full accent-accent"
                    />
                  </label>
                  <label className="block">
                    <div className="flex justify-between text-ink-2">
                      <span>Explodir Metades</span>
                      <span className="text-ink">{visualDoc.slice.explodeMm} mm</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={30}
                      step={1}
                      value={visualDoc.slice.explodeMm}
                      onChange={(e) => updateSlice({ explodeMm: Number(e.target.value) })}
                      className="w-full accent-warn"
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
              <div className="p-2.5 border-b border-line space-y-2 bg-panel max-h-[210px] overflow-y-auto">
                <div className="text-[11px] uppercase tracking-wide text-ink-2 font-semibold flex items-center gap-1">
                  <SlidersHorizontal className="w-3 h-3 text-accent-ink" /> Parâmetros (`param()`)
                </div>
                {evalResult.params.map((p) => (
                  <label key={p.name} className="block text-[11px] font-mono-tech">
                    <div className="flex justify-between text-ink mb-0.5">
                      <span>{p.label}</span>
                      <span className="text-accent-ink font-semibold">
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
                      className="w-full accent-accent"
                    />
                  </label>
                ))}
              </div>
            )}

            <div ref={editorHostRef} className="flex-1 min-h-0 overflow-hidden" />

            {evalResult && !evalResult.ok && evalResult.error && (
              <div className="p-2 bg-danger/15 border-t border-danger/60 text-[11px] font-mono-tech text-danger-ink">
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
        className="studio-divider w-1.5 shrink-0 cursor-col-resize bg-raised hover:bg-accent transition-colors"
      />

      {/* Center: 3D CAD PBR Viewport */}
      <CadViewport />

      {/* Right Panel: Materials, Infill, Physics Telemetry (Volume, Mass, CoM) & STL Export */}
      <aside className="w-[272px] shrink-0 bg-panel border-l border-line p-3 flex flex-col gap-3 overflow-y-auto">
        <div className="space-y-1.5">
          <div className="text-[11px] uppercase tracking-wide text-ink-2 font-semibold">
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
                  className={`px-2 py-1.5 rounded border text-left flex items-center justify-between text-[12px] ${
                    active
                      ? 'bg-raised border-accent text-ink'
                      : 'bg-input border-line text-ink-2 hover:border-line'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-white/30"
                      style={{ backgroundColor: mat.colorHex }}
                    />
                    <span>{mat.name}</span>
                  </span>
                  <span className="font-mono-tech text-[11px] text-ink-2">
                    {mat.densityGCm3.toFixed(2)} g/cm³
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3D Printing Shell & Infill controls */}
        {activeMaterial.printable && (
          <div className="p-2.5 rounded bg-input border border-line space-y-2 text-[12px] font-mono-tech">
            <div className="text-[11px] uppercase tracking-wide text-ink-2 font-sans font-semibold">
              Impressão 3D (Casca + Infill)
            </div>
            <label className="block">
              <div className="flex justify-between text-ink-2">
                <span>Preenchimento (Infill)</span>
                <span className="text-accent-ink font-semibold">{visualDoc.infillPct}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                step={5}
                value={visualDoc.infillPct}
                onChange={(e) => setInfillPct(Number(e.target.value))}
                className="w-full accent-accent"
              />
            </label>
            <label className="block">
              <div className="flex justify-between text-ink-2">
                <span>Parede / Perímetro</span>
                <span className="text-ink">{visualDoc.wallMm.toFixed(1)} mm</span>
              </div>
              <input
                type="range"
                min={0.8}
                max={4.0}
                step={0.4}
                value={visualDoc.wallMm}
                onChange={(e) => setWallMm(Number(e.target.value))}
                className="w-full accent-accent"
              />
            </label>
          </div>
        )}

        {/* Live Physics Telemetry */}
        <div className="p-2.5 rounded bg-input border border-line space-y-2">
          <div className="text-[11px] uppercase tracking-wide text-ink-2 font-semibold">
            Propriedades Físicas (Tempo Real)
          </div>
          <div className="space-y-1.5 text-[12px] font-mono-tech">
            <div className="flex justify-between">
              <span className="text-ink-2">Volume</span>
              <span className="text-ink">
                {evalResult ? (evalResult.totalVolumeMm3 / 1000).toFixed(2) : '0.00'} cm³
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-2">Área Sup.</span>
              <span className="text-ink">
                {evalResult ? (evalResult.totalSurfaceAreaMm2 / 100).toFixed(1) : '0.0'} cm²
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-2">Dimensões</span>
              <span className="text-ink">
                {evalResult
                  ? `${evalResult.bboxSizeMm[0].toFixed(0)}×${evalResult.bboxSizeMm[1].toFixed(0)}×${evalResult.bboxSizeMm[2].toFixed(0)} mm`
                  : '—'}
              </span>
            </div>
            <div className="pt-1.5 border-t border-line flex justify-between">
              <span className="text-ink-2">Massa Peça CAD</span>
              <span className="text-accent-ink font-semibold">
                {evalResult ? evalResult.cadMassGrams.toFixed(2) : '0.00'} g
              </span>
            </div>
            {evalResult && evalResult.electronicsMassGrams > 0 && (
              <div className="flex justify-between">
                <span className="text-ink-2">Eletrônica Acoplada</span>
                <span className="text-ok-ink">+{evalResult.electronicsMassGrams.toFixed(1)} g</span>
              </div>
            )}
            <div className="flex justify-between text-[12px]">
              <span className="text-ink font-sans font-semibold">Massa Total</span>
              <span className="text-ink font-bold">
                {evalResult ? evalResult.totalMassGrams.toFixed(2) : '0.00'} g
              </span>
            </div>
            <div className="pt-1.5 border-t border-line">
              <div className="text-ink-2 text-[11px]">Centro de Massa (CoM)</div>
              <div className="text-accent-ink mt-0.5">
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
            className={`p-2.5 rounded border space-y-1.5 text-[11px] font-mono-tech ${
              evalResult.dfm.needsSupports || evalResult.dfm.thinWallWarning
                ? 'bg-warn/10 border-warn/50'
                : 'bg-input border-line'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase font-sans font-semibold text-ink flex items-center gap-1">
                {evalResult.dfm.needsSupports ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-warn-ink" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 text-ok-ink" />
                )}
                DFM Fabricação
              </span>
              <span
                className={
                  evalResult.dfm.needsSupports ? 'text-warn-ink font-semibold' : 'text-ok-ink'
                }
              >
                {evalResult.dfm.needsSupports ? 'Requer Suporte' : 'Sem Suporte'}
              </span>
            </div>
            <div className="flex justify-between text-ink-2">
              <span>Overhang (&gt;45°)</span>
              <span className="text-ink">
                {(evalResult.dfm.overhangAreaMm2 / 100).toFixed(1)} cm² ({evalResult.dfm.overhangPct}%)
              </span>
            </div>
            {evalResult.dfm.printable && (
              <div className="flex justify-between text-ink-2">
                <span>Filamento · Tempo</span>
                <span className="text-accent-ink">
                  {evalResult.dfm.filamentMeters.toFixed(1)} m · ~{evalResult.dfm.estimatedPrintMinutes} min
                </span>
              </div>
            )}
            <div className="flex justify-between text-ink-2">
              <span>Custo Mat. Est.</span>
              <span className="text-ink">R$ {evalResult.dfm.estimatedCostBrl.toFixed(2)}</span>
            </div>
          </div>
        )}

        {/* Fabrication Exports: Binary STL + Laser DXF/SVG (with Kerf) + BOM */}
        <div className="mt-auto space-y-2 pt-2 border-t border-line">
          <button
            type="button"
            data-testid="btn-export-stl"
            disabled={!evalResult?.ok || evalResult.parts.length === 0}
            onClick={handleExportStl}
            className="w-full h-8 rounded bg-accent-solid hover:bg-accent-solid/85 disabled:opacity-40 text-white font-semibold text-[12px] flex items-center justify-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar STL (Impressão 3D)</span>
          </button>

          {/* Laser Cutter Block (DXF + SVG + Kerf + Auto Sheets) */}
          <div className="p-2 rounded bg-input border border-line space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold uppercase text-ink">Corte Laser (MDF/Acrílico)</span>
              <span className="font-mono-tech text-accent-ink">Kerf {laserKerfMm.toFixed(2)}mm</span>
            </div>
            <div className="grid grid-cols-2 gap-1 text-[11px]">
              <select
                data-testid="select-laser-mode"
                value={laserMode}
                onChange={(e) => setLaserMode(e.target.value as 'auto_sheets' | 'top_projection')}
                className="h-6 bg-panel border border-line rounded px-1 text-ink"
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
                className="h-6 bg-panel border border-line rounded px-1.5 font-mono-tech text-ink"
              />
            </div>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                data-testid="btn-export-dxf"
                disabled={!evalResult?.ok || evalResult.parts.length === 0}
                onClick={() => void handleExportLaser('dxf')}
                className="h-7 rounded bg-accent/20 hover:bg-accent/30 border border-accent/60 text-accent-ink font-mono-tech text-[11px] font-semibold disabled:opacity-40"
              >
                Exportar .DXF
              </button>
              <button
                type="button"
                data-testid="btn-export-svg"
                disabled={!evalResult?.ok || evalResult.parts.length === 0}
                onClick={() => void handleExportLaser('svg')}
                className="h-7 rounded bg-raised hover:bg-raised/70 border border-line text-ink font-mono-tech text-[11px] font-semibold disabled:opacity-40"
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
            className="w-full h-7 rounded bg-raised hover:bg-raised border border-line text-ink text-[11px] flex items-center justify-center gap-1.5 disabled:opacity-40"
          >
            <FileText className="w-3.5 h-3.5 text-accent-ink" />
            <span>Exportar BOM (.md · Peças + CAD)</span>
          </button>

          {exportMsg && (
            <div className="text-[11px] font-mono-tech text-ok-ink text-center">{exportMsg}</div>
          )}
        </div>
      </aside>
    </div>
  );
}
