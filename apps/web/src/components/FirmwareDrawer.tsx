import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { EditorView, basicSetup } from 'codemirror';
import { EditorState } from '@codemirror/state';
import { cpp } from '@codemirror/lang-cpp';
import { oneDark } from '@codemirror/theme-one-dark';
import { Blocks, Code2, Cpu, FileCode2, Play, Snail, StepForward, Terminal, Trash2, Upload, X } from 'lucide-react';
import { FIRMWARE_PRESETS } from '@lacor/sim-kernel';
import { CATALOG_BY_ID } from '@lacor/catalog';
import type { WheelPins } from '../blocks/generateCpp.js';
import { wiredSonars } from '../sim/benchInputs.js';
import { resolveRobotWiring } from '../sim/robotWiring.js';
import { useProjectStore } from '../project/useProjectStore.js';
import { simController, type DebugStop } from '../sim/simController.js';
import { lacorEditorTheme, stopAtLine, stoppedLine } from './stoppedLine.js';
import { PinScope, SerialPlot } from './SignalPlots.js';
import { useLabStore } from '../store/useLabStore.js';

/** Pinos que a bancada ligou ao sensor de distância e à ponte H, para os blocos usarem. */
function blockPins(): { sonarPins?: { trig: string; echo: string }; wheelPins?: WheelPins } {
  const { project, ercReport } = useLabStore.getState();
  const { parts } = project.circuit;
  const [sonar] = wiredSonars(parts, ercReport.netlist).filter((s) => s.trig <= 13 && s.echo <= 13);
  const { motors } = resolveRobotWiring(parts, ercReport.netlist);
  const wheels = motors
    ? [motors.left.forward, motors.left.reverse, motors.right.forward, motors.right.reverse].map((pin) =>
        Number(pin?.slice(1)),
      )
    : [];
  // Sem PWM nos quatro pinos não há controle de força
  const usable = wheels.length === 4 && wheels.every((pin) => [3, 5, 6, 9, 10, 11].includes(pin));
  return {
    sonarPins: sonar && { trig: String(sonar.trig), echo: String(sonar.echo) },
    wheelPins: usable ? (wheels as unknown as WheelPins) : undefined,
  };
}

const PYTHON_START = `def setup():
    pinMode(13, OUTPUT)

def loop():
    digitalWrite(13, HIGH)
    delay(500)
    digitalWrite(13, LOW)
    delay(500)
`;

const PythonEditor = lazy(() => import('./PythonEditor.js'));
const BlocklyEditor = lazy(() =>
  import('./BlocklyEditor.js').then((m) => ({ default: m.BlocklyEditor })),
);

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

  const startSimulation = useLabStore((s) => s.startSimulation);
  const debug = useLabStore((s) => s.debug);
  const slowMotion = useLabStore((s) => s.slowMotion);
  const stepSimulation = useLabStore((s) => s.stepSimulation);
  const toggleSlowMotion = useLabStore((s) => s.toggleSlowMotion);
  const continueSimulation = useLabStore((s) => s.continueSimulation);
  /** Continua na tela enquanto um delay não termina, para não piscar. */
  const lastStop = useRef<DebugStop | null>(null);
  if (!debug) lastStop.current = null;
  else if (debug.stop) lastStop.current = debug.stop;
  const stop = lastStop.current;

  const savedBlocks = useLabStore((s) => s.firmwareByPartId[s.activeMcuPartId ?? '']?.blocks);
  const python = useLabStore((s) => s.firmwareByPartId[s.activeMcuPartId ?? '']?.python);
  const language = useLabStore((s) => s.firmwareByPartId[s.activeMcuPartId ?? '']?.language ?? 'cpp');
  const setPythonCode = useLabStore((s) => s.setPythonCode);
  const projectId = useProjectStore((s) => s.currentId);
  const inChallenge = useProjectStore((s) => s.currentChallenge !== null);
  const workspaceTab = useLabStore((s) => s.workspaceTab);
  const [output, setOutput] = useState<'serial' | 'plot' | 'scope'>('serial');
  const [editorMode, setEditorMode] = useState<'code' | 'blocks' | 'python'>('code');
  // Cada projeto e cada placa abrem na linguagem em que foram escritos
  useEffect(() => {
    const { firmwareByPartId, activeMcuPartId: id } = useLabStore.getState();
    const saved = firmwareByPartId[id ?? '']?.language ?? 'cpp';
    setEditorMode(saved === 'cpp' ? 'code' : saved);
  }, [projectId, activeMcuPartId]);
  const editorContainerRef = useRef<HTMLDivElement | null>(null);
  const editorViewRef = useRef<EditorView | null>(null);
  const [serialInput, setSerialInput] = useState('');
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
        stoppedLine,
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

  useEffect(() => {
    const view = editorViewRef.current;
    if (!view) return;
    const line = stop?.line ?? null;
    view.dispatch({ effects: stopAtLine(view.state, line) });
  }, [stop, editorMode, drawerOpen]);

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
        editorMode !== 'code' || output !== 'serial' || inChallenge ? 'h-[310px]' : 'h-[235px]'
      } max-lg:h-[56dvh] shrink-0 bg-panel border-t border-line flex flex-col select-none transition-[height] duration-150`}
    >
      {/* Drawer Header */}
      <div className="h-9 px-2.5 border-b border-line flex items-center justify-between gap-2 overflow-x-auto">
        <div className="flex items-center gap-2 min-w-0 max-lg:shrink-0">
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
            <button
              type="button"
              data-testid="btn-fw-python"
              onClick={() => setEditorMode('python')}
              className={`px-2 py-0.5 rounded transition-colors ${editorMode === 'python' ? 'bg-accent/30 text-accent-ink' : 'text-ink-2 hover:text-ink'}`}
            >
              Python
            </button>
          </div>

          {editorMode !== 'blocks' && (
            <div className="flex items-center gap-1 text-[11px]">
              <button
                type="button"
                data-testid="fw-step"
                title="Roda um comando e para"
                disabled={debug !== null && !debug.stop}
                onClick={stepSimulation}
                className="h-6 px-2 rounded bg-input hover:bg-raised border border-line text-ink flex items-center gap-1 whitespace-nowrap disabled:opacity-50"
              >
                <StepForward className="w-3 h-3 text-accent-ink" />
                Passo
              </button>
              <button
                type="button"
                data-testid="fw-slow"
                title="Dá um passo sozinho a cada meio segundo"
                aria-pressed={slowMotion}
                onClick={toggleSlowMotion}
                className={`h-6 px-2 rounded border flex items-center gap-1 whitespace-nowrap ${
                  slowMotion ? 'bg-accent/20 border-accent text-accent-ink' : 'bg-input hover:bg-raised border-line text-ink'
                }`}
              >
                <Snail className="w-3 h-3" />
                Devagar
              </button>
              {debug && (
                <button
                  type="button"
                  data-testid="fw-continue"
                  title="Segue na velocidade normal"
                  onClick={continueSimulation}
                  className="h-6 px-2 rounded bg-input hover:bg-raised border border-line text-ink flex items-center gap-1 whitespace-nowrap"
                >
                  <Play className="w-3 h-3 text-ok-ink" />
                  Continuar
                </button>
              )}
            </div>
          )}

          <select
            aria-label="Selecionar firmware demo"
            data-testid="select-firmware"
            value={firmwareId}
            onChange={(e) => selectFirmwarePreset(e.target.value)}
            className="h-6 bg-input border border-line rounded px-2 text-[12px] text-ink focus:outline-none focus:border-accent"
          >
            {!FIRMWARE_PRESETS.some((fw) => fw.id === firmwareId) && <option value={firmwareId}>Meu código</option>}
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

        <div className="flex items-center gap-2 max-lg:shrink-0">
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
      <div className="flex-1 flex max-lg:flex-col min-h-0 overflow-hidden">
        <div className="w-[60%] max-lg:w-full max-lg:flex-1 max-lg:min-h-0 h-full border-r border-line flex flex-col min-w-0">
          {editorMode === 'code' ? (
            <div ref={editorContainerRef} className="flex-1 min-h-0 overflow-hidden" />
          ) : editorMode === 'python' ? (
            <>
              {language !== 'python' && (
                <div className="shrink-0 px-2.5 py-1.5 bg-raised flex items-center gap-3 text-[12px]">
                  <span className="flex-1">A placa está usando o código em {language === 'blocks' ? 'Blocos' : 'C++'}.</span>
                  <button type="button" data-testid="python-use" onClick={() => setPythonCode(python ?? PYTHON_START)} className="h-7 px-2.5 rounded bg-accent-solid text-white">
                    Usar este Python
                  </button>
                </div>
              )}
              <div className="flex-1 min-h-0 overflow-hidden">
                <Suspense fallback={<p className="p-3 text-[12px] text-ink-2">Abrindo o editor…</p>}>
                  <PythonEditor
                    key={`${projectId}:${activeMcuPartId}`}
                    code={python ?? PYTHON_START}
                    line={stop?.line ?? null}
                    onChange={(next) => next !== (python ?? PYTHON_START) && setPythonCode(next)}
                    onRun={startSimulation}
                  />
                </Suspense>
              </div>
            </>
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
                  {...blockPins()}
                  savedBlocks={savedBlocks}
                  currentCode={firmwareCode}
                  onCodeGenerated={setFirmwareCode}
                />
              </Suspense>
            </div>
          )}
          <div className="h-5 max-lg:hidden px-2.5 bg-panel border-t border-line flex items-center justify-between text-[11px] font-mono-tech text-ink-3">
            <span>
              {isHeltecActive
                ? 'ESP32-S3 (Heltec LoRa 32 V3) · Código independente salvo por placa'
                : editorMode === 'blocks'
                  ? 'Google Blockly (Apache-2.0) → C++ ATmega328P ao vivo'
                  : editorMode === 'python'
                    ? 'Python com os comandos do Arduino. O sistema traduz para a placa.'
                  : 'avr8js (MIT) · Subset C++ nativo + Intel HEX externo'}
            </span>
            <span>Ciclos CPU: {simCycles.toLocaleString('pt-BR')}</span>
          </div>
        </div>

        <div className="w-[40%] max-lg:w-full max-lg:h-[34%] h-full flex flex-col bg-input min-w-0">
          {stop && (
            <div data-testid="debug-variables" className="max-h-[50%] shrink-0 overflow-y-auto border-b border-line text-[12px]">
              <div className="h-6 px-2.5 bg-panel flex items-center text-ink-2">
                Variáveis na linha {stop.line}
                {debug && !debug.stop && <span className="ml-auto">esperando o comando terminar</span>}
              </div>
              {stop.variables.length === 0 ? (
                <p className="px-2.5 py-1.5 text-ink-2">Este código ainda não tem variáveis aqui.</p>
              ) : (
                <dl className="px-2.5 py-1 grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5 select-text">
                  {stop.variables.map((v, i) => (
                    <div key={`${v.name}-${i}`} className="contents">
                      <dt className="text-ink-2">{v.name}</dt>
                      <dd className="text-ink tabular-nums break-all">
                        {v.text}
                        {v.fixed && <span className="text-ink-2"> (fixo)</span>}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          )}
          <div className="h-6 px-2.5 bg-panel border-b border-line flex items-center justify-between text-[11px] font-mono-tech text-ink-2">
            <div className="flex items-center gap-1.5">
              <Terminal className="w-3 h-3 text-ok-ink" />
              {(
                [
                  ['serial', 'Serial'],
                  ['plot', 'Gráfico'],
                  ['scope', 'Osciloscópio'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  data-testid={`output-${id}`}
                  aria-pressed={output === id}
                  onClick={() => setOutput(id)}
                  className={`px-2 h-6 ${output === id ? 'text-ink bg-raised' : 'hover:text-ink'}`}
                >
                  {label}
                </button>
              ))}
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

          {output !== 'serial' && workspaceTab === 'electronics' && (
            <div className="flex-1 min-h-0 overflow-y-auto">{output === 'plot' ? <SerialPlot /> : <PinScope />}</div>
          )}
          <div
            data-testid="serial-monitor-output"
            hidden={output !== 'serial'}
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
          {output === 'serial' && workspaceTab === 'electronics' && (
            <form
              className="flex shrink-0 border-t border-line"
              onSubmit={(e) => {
                e.preventDefault();
                simController.sendSerial(serialInput);
                setSerialInput('');
              }}
            >
              <input
                data-testid="serial-input"
                aria-label="Mandar texto para o Arduino"
                placeholder={simRunning ? 'Mandar para o Arduino' : 'Ligue a simulação para mandar texto'}
                disabled={!simRunning}
                maxLength={200}
                value={serialInput}
                onChange={(e) => setSerialInput(e.target.value)}
                className="flex-1 min-w-0 h-7 px-2 bg-input text-[12px] font-mono-tech text-ink placeholder:text-ink-3"
              />
              <button type="submit" disabled={!simRunning} className="px-3 text-[12px] text-accent-ink hover:bg-raised disabled:text-ink-3">
                Enviar
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
