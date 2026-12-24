import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { EditorView, basicSetup } from 'codemirror';
import { EditorState } from '@codemirror/state';
import { cpp } from '@codemirror/lang-cpp';
import { oneDark } from '@codemirror/theme-one-dark';
import { Blocks, Code2, Cpu, FileCode2, Terminal, Trash2, Upload, X } from 'lucide-react';
import { FIRMWARE_PRESETS } from '@lacor/sim-kernel';
import { CATALOG_BY_ID } from '@lacor/catalog';
import { useProjectStore } from '../project/useProjectStore.js';
import { useLabStore } from '../store/useLabStore.js';

const BlocklyEditor = lazy(() =>
  import('./BlocklyEditor.js').then((m) => ({ default: m.BlocklyEditor })),
);

const lacorEditorTheme = EditorView.theme({
  '&': {
    height: '100%',
    fontSize: '12px',
    backgroundColor: '#111317',
  },
  '.cm-scroller': {
    fontFamily: "'JetBrains Mono', 'Cascadia Code', Consolas, monospace",
    overflow: 'auto',
  },
  '.cm-gutters': {
    backgroundColor: '#14171c',
    borderRight: '1px solid #262c36',
    color: '#6e7681',
  },
});

export function FirmwareDrawer() {
  const drawerOpen = useLabStore((s) => s.drawerOpen);
  const toggleDrawer = useLabStore((s) => s.toggleDrawer);
  const parts = useLabStore((s) => s.project.circuit.parts);
  const activeMcuPartId = useLabStore((s) => s.activeMcuPartId);
  const setActiveMcuPartId = useLabStore((s) => s.setActiveMcuPartId);
  const firmwareId = useLabStore((s) => s.firmwareId);
  const firmwareCode = useLabStore((s) => s.firmwareCode);
  const compileStatus = useLabStore((s) => s.compileStatus);
  const serialLogs = useLabStore((s) => s.serialLogs);
  const simRunning = useLabStore((s) => s.simRunning);
  const simCycles = useLabStore((s) => s.simCycles);
  const selectFirmwarePreset = useLabStore((s) => s.selectFirmwarePreset);
  const setFirmwareCode = useLabStore((s) => s.setFirmwareCode);
  const loadExternalHex = useLabStore((s) => s.loadExternalHex);
  const clearSerial = useLabStore((s) => s.clearSerial);

  const savedBlocks = useLabStore((s) => s.firmwareByPartId[s.activeMcuPartId ?? '']?.blocks);
  const projectId = useProjectStore((s) => s.currentId);
  const [editorMode, setEditorMode] = useState<'code' | 'blocks'>('code');
  const editorContainerRef = useRef<HTMLDivElement | null>(null);
  const editorViewRef = useRef<EditorView | null>(null);
  const serialEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Mount CodeMirror 6 when drawer opens in code mode
  useEffect(() => {
    if (!drawerOpen || editorMode !== 'code' || !editorContainerRef.current) return;

    const state = EditorState.create({
      doc: useLabStore.getState().firmwareCode,
      extensions: [
        basicSetup,
        cpp(),
        oneDark,
        lacorEditorTheme,
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            setFirmwareCode(update.state.doc.toString());
          }
        }),
      ],
    });

    const view = new EditorView({
      state,
      parent: editorContainerRef.current,
    });
    editorViewRef.current = view;

    return () => {
      view.destroy();
      editorViewRef.current = null;
    };
  }, [drawerOpen, editorMode, setFirmwareCode]);

  // Sync preset changes into CodeMirror
  useEffect(() => {
    const view = editorViewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== firmwareCode) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: firmwareCode },
      });
    }
  }, [firmwareId, firmwareCode]);

  // Auto-scroll Serial Monitor
  useEffect(() => {
    serialEndRef.current?.scrollIntoView({ behavior: 'auto' });
  }, [serialLogs.length]);

  if (!drawerOpen) return null;

  const mcuParts = parts.filter((p) => CATALOG_BY_ID[p.componentId]?.category === 'mcu');
  const activeMcu = mcuParts.find((p) => p.instanceId === activeMcuPartId) ?? mcuParts[0] ?? null;
  const isHeltecActive = activeMcu?.componentId === 'board.heltec.lora32_v3';

  const handleHexUpload = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    // Um HEX de ATmega328P tem menos de 100 KB; acima de 1 MB não é um programa.
    loadExternalHex(file.name, file.size > 1_000_000 ? '' : await file.text());
    ev.target.value = '';
  };

  return (
    <section
      className={`${
        editorMode === 'blocks' ? 'h-[310px]' : 'h-[235px]'
      } shrink-0 bg-panel border-t border-line flex flex-col select-none transition-[height] duration-150`}
    >
      {/* Drawer Header */}
      <div className="h-9 px-2.5 border-b border-line flex items-center justify-between gap-2 overflow-x-auto">
        <div className="flex items-center gap-2 min-w-0">
          <FileCode2 className="w-3.5 h-3.5 text-accent-ink shrink-0" />

          {/* Multi-MCU Board Selector (Arduino Uno / Heltec V3 independent code!) */}
          {mcuParts.length > 0 ? (
            <select
              aria-label="Selecionar placa microcontroladora"
              data-testid="select-mcu-target"
              value={activeMcu?.instanceId ?? ''}
              onChange={(e) => setActiveMcuPartId(e.target.value)}
              className={`h-6 rounded px-2 text-[12px] font-semibold border focus:outline-none ${
                isHeltecActive
                  ? 'bg-accent/40 border-accent/60 text-accent-ink'
                  : 'bg-accent/40 border-accent/60 text-accent-ink'
              }`}
            >
              {mcuParts.map((m) => {
                const man = CATALOG_BY_ID[m.componentId];
                return (
                  <option key={m.instanceId} value={m.instanceId} className="bg-input text-ink">
                    {m.label} · {man?.shortName ?? m.componentId}
                  </option>
                );
              })}
            </select>
          ) : (
            <span className="text-[12px] font-semibold text-ink">Sem MCU na bancada</span>
          )}

          {/* Code C++ vs Blockly Toggle */}
          <div className="flex items-center bg-input border border-line rounded p-0.5 text-[11px] font-mono-tech">
            <button
              type="button"
              data-testid="btn-fw-code"
              onClick={() => setEditorMode('code')}
              className={`px-2 py-0.5 rounded flex items-center gap-1 transition-colors ${
                editorMode === 'code'
                  ? 'bg-raised text-ink'
                  : 'text-ink-2 hover:text-ink'
              }`}
            >
              <Code2 className="w-3 h-3" />
              <span>C++</span>
            </button>
            <button
              type="button"
              data-testid="btn-fw-blocks"
              onClick={() => setEditorMode('blocks')}
              className={`px-2 py-0.5 rounded flex items-center gap-1 transition-colors ${
                editorMode === 'blocks'
                  ? 'bg-accent/30 text-accent-ink'
                  : 'text-ink-2 hover:text-ink'
              }`}
            >
              <Blocks className="w-3 h-3" />
              <span>Blocos</span>
            </button>
          </div>

          <select
            aria-label="Selecionar firmware demo"
            data-testid="select-firmware"
            value={firmwareId}
            onChange={(e) => selectFirmwarePreset(e.target.value)}
            className="h-6 bg-input border border-line rounded px-2 text-[12px] text-ink focus:outline-none focus:border-accent"
          >
            {FIRMWARE_PRESETS.map((fw) => (
              <option key={fw.id} value={fw.id}>
                {fw.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-6 px-2 rounded bg-input hover:bg-raised border border-line text-[11px] font-mono-tech text-ink flex items-center gap-1"
            title="Carregar binário Intel .hex compilado no Arduino IDE / arduino-cli"
          >
            <Upload className="w-3 h-3 text-accent-ink" />
            <span>Importar .HEX</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".hex"
            onChange={handleHexUpload}
            className="hidden"
          />
        </div>

        <div className="flex items-center gap-2">
          <div
            className={`font-mono-tech text-[11px] px-2 py-0.5 rounded border flex items-center gap-1.5 ${
              compileStatus.ok
                ? 'bg-input border-line text-ink-2'
                : 'bg-danger/15 border-danger/50 text-danger-ink'
            }`}
          >
            <Cpu className="w-3 h-3 text-accent-ink" />
            <span>{compileStatus.ok ? compileStatus.sourceLabel : compileStatus.error}</span>
          </div>

          <button
            type="button"
            onClick={toggleDrawer}
            title="Recolher Código & Serial"
            className="p-1 rounded hover:bg-raised text-ink-2 hover:text-ink"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Split body: CodeMirror 6 (60%) | Serial Monitor (40%) */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <div className="w-[60%] h-full border-r border-line flex flex-col min-w-0">
          {editorMode === 'code' ? (
            <div ref={editorContainerRef} className="flex-1 min-h-0 overflow-hidden" />
          ) : (
            <div className="flex-1 min-h-0 overflow-hidden">
              <Suspense
                fallback={
                  <div className="w-full h-full flex items-center justify-center text-[12px] font-mono-tech text-ink-2">
                    Carregando Google Blockly...
                  </div>
                }
              >
                <BlocklyEditor
                  key={`${projectId}:${activeMcuPartId}`}
                  savedBlocks={savedBlocks}
                  currentCode={firmwareCode}
                  onCodeGenerated={setFirmwareCode}
                />
              </Suspense>
            </div>
          )}
          <div className="h-5 px-2.5 bg-panel border-t border-line flex items-center justify-between text-[11px] font-mono-tech text-ink-3">
            <span>
              {isHeltecActive
                ? 'ESP32-S3 (Heltec LoRa 32 V3) · Código independente salvo por placa'
                : editorMode === 'blocks'
                  ? 'Google Blockly (Apache-2.0) → C++ ATmega328P ao vivo'
                  : 'avr8js (MIT) · Subset C++ nativo + Intel HEX externo'}
            </span>
            <span>Ciclos CPU: {simCycles.toLocaleString('pt-BR')}</span>
          </div>
        </div>

        <div className="w-[40%] h-full flex flex-col bg-input min-w-0">
          <div className="h-6 px-2.5 bg-panel border-b border-line flex items-center justify-between text-[11px] font-mono-tech text-ink-2">
            <div className="flex items-center gap-1.5">
              <Terminal className="w-3 h-3 text-ok-ink" />
              <span>SERIAL MONITOR · USART0 9600 bps</span>
              {simRunning && (
                <span className="w-1.5 h-1.5 rounded-full bg-ok animate-pulse" />
              )}
            </div>
            <button
              type="button"
              onClick={clearSerial}
              className="hover:text-ink flex items-center gap-1"
              title="Limpar Serial"
            >
              <Trash2 className="w-3 h-3" />
              <span>Limpar</span>
            </button>
          </div>

          <div
            data-testid="serial-monitor-output"
            className="flex-1 overflow-y-auto p-2 font-mono-tech text-[12px] leading-relaxed space-y-0.5 select-text"
          >
            {serialLogs.length === 0 ? (
              <div className="text-ink-3 italic">
                Clique em &quot;Simular&quot; para executar o binário AVR no ATmega328P virtual...
              </div>
            ) : (
              serialLogs.map((entry) => (
                <div key={entry.id} className="flex items-start gap-2">
                  <span className="text-ink-3 shrink-0">
                    [{String(entry.tsMs).padStart(5, ' ')} ms]
                  </span>
                  <span className="text-ok-ink break-all">{entry.line}</span>
                </div>
              ))
            )}
            <div ref={serialEndRef} />
          </div>
        </div>
      </div>
    </section>
  );
}
