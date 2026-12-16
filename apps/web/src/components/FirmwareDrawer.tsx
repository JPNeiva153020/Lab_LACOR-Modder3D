import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { EditorView, basicSetup } from 'codemirror';
import { EditorState } from '@codemirror/state';
import { cpp } from '@codemirror/lang-cpp';
import { oneDark } from '@codemirror/theme-one-dark';
import { Blocks, Code2, Cpu, FileCode2, Terminal, Trash2, Upload, X } from 'lucide-react';
import { FIRMWARE_PRESETS } from '@lacor/sim-kernel';
import { CATALOG_BY_ID } from '@lacor/catalog';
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
    const text = await file.text();
    loadExternalHex(file.name, text);
    ev.target.value = '';
  };

  return (
    <section
      className={`${
        editorMode === 'blocks' ? 'h-[310px]' : 'h-[235px]'
      } shrink-0 bg-[#16191f] border-t border-[#262c36] flex flex-col select-none transition-[height] duration-150`}
    >
      {/* Drawer Header */}
      <div className="h-9 px-2.5 border-b border-[#262c36] flex items-center justify-between gap-2 overflow-x-auto">
        <div className="flex items-center gap-2 min-w-0">
          <FileCode2 className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />

          {/* Multi-MCU Board Selector (Arduino Uno / Heltec V3 independent code!) */}
          {mcuParts.length > 0 ? (
            <select
              aria-label="Selecionar placa microcontroladora"
              data-testid="select-mcu-target"
              value={activeMcu?.instanceId ?? ''}
              onChange={(e) => setActiveMcuPartId(e.target.value)}
              className={`h-6 rounded px-2 text-[11px] font-semibold border focus:outline-none ${
                isHeltecActive
                  ? 'bg-[#3b0764]/40 border-[#a855f7]/60 text-[#e9d5ff]'
                  : 'bg-[#0c4a6e]/40 border-[#38bdf8]/60 text-[#bae6fd]'
              }`}
            >
              {mcuParts.map((m) => {
                const man = CATALOG_BY_ID[m.componentId];
                return (
                  <option key={m.instanceId} value={m.instanceId} className="bg-[#111317] text-[#e6edf3]">
                    {m.label} · {man?.shortName ?? m.componentId}
                  </option>
                );
              })}
            </select>
          ) : (
            <span className="text-[11px] font-semibold text-[#e6edf3]">Sem MCU na bancada</span>
          )}

          {/* Code C++ vs Blockly Toggle */}
          <div className="flex items-center bg-[#111317] border border-[#2a313d] rounded p-0.5 text-[10px] font-mono-tech">
            <button
              type="button"
              data-testid="btn-fw-code"
              onClick={() => setEditorMode('code')}
              className={`px-2 py-0.5 rounded flex items-center gap-1 transition-colors ${
                editorMode === 'code'
                  ? 'bg-[#262f3d] text-[#e6edf3]'
                  : 'text-[#8b949e] hover:text-[#e6edf3]'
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
                  ? 'bg-[#0284c7]/30 text-[#7dd3fc]'
                  : 'text-[#8b949e] hover:text-[#e6edf3]'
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
            className="h-6 bg-[#111317] border border-[#2a313d] rounded px-2 text-[11px] text-[#e6edf3] focus:outline-none focus:border-[#38bdf8]"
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
            className="h-6 px-2 rounded bg-[#111317] hover:bg-[#1e2430] border border-[#2a313d] text-[10px] font-mono-tech text-[#cbd5e1] flex items-center gap-1"
            title="Carregar binário Intel .hex compilado no Arduino IDE / arduino-cli"
          >
            <Upload className="w-3 h-3 text-[#38bdf8]" />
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
            className={`font-mono-tech text-[10px] px-2 py-0.5 rounded border flex items-center gap-1.5 ${
              compileStatus.ok
                ? 'bg-[#111317] border-[#262c36] text-[#8b949e]'
                : 'bg-[#ef4444]/15 border-[#ef4444]/50 text-[#fca5a5]'
            }`}
          >
            <Cpu className="w-3 h-3 text-[#38bdf8]" />
            <span>{compileStatus.ok ? compileStatus.sourceLabel : compileStatus.error}</span>
          </div>

          <button
            type="button"
            onClick={toggleDrawer}
            title="Recolher Código & Serial"
            className="p-1 rounded hover:bg-[#232934] text-[#8b949e] hover:text-[#e6edf3]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Split body: CodeMirror 6 (60%) | Serial Monitor (40%) */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <div className="w-[60%] h-full border-r border-[#262c36] flex flex-col min-w-0">
          {editorMode === 'code' ? (
            <div ref={editorContainerRef} className="flex-1 min-h-0 overflow-hidden" />
          ) : (
            <div className="flex-1 min-h-0 overflow-hidden">
              <Suspense
                fallback={
                  <div className="w-full h-full flex items-center justify-center text-[11px] font-mono-tech text-[#8b949e]">
                    Carregando Google Blockly...
                  </div>
                }
              >
                <BlocklyEditor onCodeGenerated={(code) => setFirmwareCode(code)} />
              </Suspense>
            </div>
          )}
          <div className="h-5 px-2.5 bg-[#14171c] border-t border-[#262c36] flex items-center justify-between text-[10px] font-mono-tech text-[#6e7681]">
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

        <div className="w-[40%] h-full flex flex-col bg-[#0e1014] min-w-0">
          <div className="h-6 px-2.5 bg-[#14171c] border-b border-[#262c36] flex items-center justify-between text-[10px] font-mono-tech text-[#8b949e]">
            <div className="flex items-center gap-1.5">
              <Terminal className="w-3 h-3 text-[#22c55e]" />
              <span>SERIAL MONITOR · USART0 9600 bps</span>
              {simRunning && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e] animate-pulse" />
              )}
            </div>
            <button
              type="button"
              onClick={clearSerial}
              className="hover:text-[#e6edf3] flex items-center gap-1"
              title="Limpar Serial"
            >
              <Trash2 className="w-3 h-3" />
              <span>Limpar</span>
            </button>
          </div>

          <div
            data-testid="serial-monitor-output"
            className="flex-1 overflow-y-auto p-2 font-mono-tech text-[11px] leading-relaxed space-y-0.5 select-text"
          >
            {serialLogs.length === 0 ? (
              <div className="text-[#6e7681] italic">
                Clique em &quot;Simular&quot; para executar o binário AVR no ATmega328P virtual...
              </div>
            ) : (
              serialLogs.map((entry) => (
                <div key={entry.id} className="flex items-start gap-2">
                  <span className="text-[#475569] shrink-0">
                    [{String(entry.tsMs).padStart(5, ' ')} ms]
                  </span>
                  <span className="text-[#86efac] break-all">{entry.line}</span>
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
