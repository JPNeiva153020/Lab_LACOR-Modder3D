import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Crosshair,
  RotateCw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  CATALOG_BY_ID,
  formatResistance,
  getResistorColorBands,
} from '@lacor/catalog';
import { generatePrePowerChecklist } from '@lacor/circuit-core';
import { useLabStore } from '../store/useLabStore.js';

export function RightInspector() {
  const rightOpen = useLabStore((s) => s.rightOpen);
  const rightTab = useLabStore((s) => s.rightTab);
  const setRightTab = useLabStore((s) => s.setRightTab);
  const project = useLabStore((s) => s.project);
  const ercReport = useLabStore((s) => s.ercReport);
  const selectedPartId = useLabStore((s) => s.selectedPartId);
  const movePart = useLabStore((s) => s.movePart);
  const rotatePart = useLabStore((s) => s.rotatePart);
  const updatePartAttr = useLabStore((s) => s.updatePartAttr);
  const removePart = useLabStore((s) => s.removePart);
  const requestFocusPart = useLabStore((s) => s.requestFocusPart);

  const [copiedChecklist, setCopiedChecklist] = useState(false);

  if (!rightOpen) return null;

  const selectedPart = project.circuit.parts.find((p) => p.instanceId === selectedPartId) ?? null;
  const manifest = selectedPart ? CATALOG_BY_ID[selectedPart.componentId] : null;
  const ledState = selectedPart ? ercReport.ledStates[selectedPart.instanceId] : undefined;

  const handleCopyChecklist = async () => {
    const md = generatePrePowerChecklist(project, ercReport, CATALOG_BY_ID);
    try {
      await navigator.clipboard.writeText(md);
    } catch {
      // Fallback ignored in headless environments
    }
    setCopiedChecklist(true);
    setTimeout(() => setCopiedChecklist(false), 2000);
  };

  return (
    <aside className="w-[292px] shrink-0 bg-[#16191f] border-l border-[#262c36] flex flex-col select-none">
      {/* Compact Tabs */}
      <div className="h-9 border-b border-[#262c36] grid grid-cols-2 text-[11px] font-medium">
        <button
          type="button"
          data-testid="tab-inspector"
          onClick={() => setRightTab('inspector')}
          className={`border-b-2 transition-colors ${
            rightTab === 'inspector'
              ? 'border-[#38bdf8] text-[#e6edf3] bg-[#1c2028]'
              : 'border-transparent text-[#8b949e] hover:text-[#e6edf3]'
          }`}
        >
          Inspetor
        </button>
        <button
          type="button"
          data-testid="tab-erc"
          onClick={() => setRightTab('erc')}
          className={`border-b-2 transition-colors flex items-center justify-center gap-1.5 ${
            rightTab === 'erc'
              ? 'border-[#38bdf8] text-[#e6edf3] bg-[#1c2028]'
              : 'border-transparent text-[#8b949e] hover:text-[#e6edf3]'
          }`}
        >
          <span>Motor ERC</span>
          <span
            className={`font-mono-tech text-[10px] px-1.5 rounded ${
              ercReport.summary.critical > 0
                ? 'bg-[#ef4444]/25 text-[#fca5a5]'
                : ercReport.summary.warning > 0
                  ? 'bg-[#f59e0b]/25 text-[#fcd34d]'
                  : 'bg-[#22c55e]/20 text-[#86efac]'
            }`}
          >
            {ercReport.issues.length}
          </span>
        </button>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-3">
        {rightTab === 'inspector' ? (
          selectedPart && manifest ? (
            <div className="space-y-3 text-[12px]">
              <div className="pb-2 border-b border-[#262c36]">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[#e6edf3]">{selectedPart.label}</div>
                    <div className="text-[11px] text-[#8b949e]">{manifest.name}</div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => rotatePart(selectedPart.instanceId, 90)}
                      title="Rotacionar 90°"
                      className="p-1.5 rounded bg-[#111317] border border-[#262c36] text-[#8b949e] hover:text-[#e6edf3]"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removePart(selectedPart.instanceId)}
                      title="Remover componente"
                      className="p-1.5 rounded bg-[#111317] border border-[#262c36] text-[#8b949e] hover:text-[#f87171]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="mt-1.5 text-[11px] text-[#8b949e] leading-relaxed">
                  {manifest.description}
                </p>
              </div>

              {/* Physical metrics */}
              <div className="grid grid-cols-2 gap-1.5 font-mono-tech text-[11px]">
                <div className="bg-[#111317] border border-[#262c36] rounded p-2">
                  <div className="text-[10px] text-[#6e7681]">DIMENSÕES</div>
                  <div className="text-[#e6edf3] mt-0.5">
                    {manifest.physical.dimensionsMm.width}×{manifest.physical.dimensionsMm.depth} mm
                  </div>
                </div>
                <div className="bg-[#111317] border border-[#262c36] rounded p-2">
                  <div className="text-[10px] text-[#6e7681]">MASSA REAL</div>
                  <div className="text-[#e6edf3] mt-0.5">{manifest.physical.massGrams} g</div>
                </div>
              </div>

              {/* Position X / Z */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-mono-tech uppercase text-[#8b949e]">
                  Posição na Bancada (mm · snap 2.54)
                </div>
                <div className="grid grid-cols-2 gap-2 font-mono-tech text-[11px]">
                  <label className="flex items-center justify-between bg-[#111317] border border-[#262c36] rounded px-2 py-1">
                    <span className="text-[#6e7681]">X</span>
                    <input
                      type="number"
                      step={2.54}
                      value={selectedPart.positionMm[0]}
                      onChange={(e) =>
                        movePart(selectedPart.instanceId, [
                          Number(e.target.value),
                          selectedPart.positionMm[1],
                        ])
                      }
                      className="w-16 bg-transparent text-right text-[#e6edf3] focus:outline-none"
                    />
                  </label>
                  <label className="flex items-center justify-between bg-[#111317] border border-[#262c36] rounded px-2 py-1">
                    <span className="text-[#6e7681]">Z</span>
                    <input
                      type="number"
                      step={2.54}
                      value={selectedPart.positionMm[1]}
                      onChange={(e) =>
                        movePart(selectedPart.instanceId, [
                          selectedPart.positionMm[0],
                          Number(e.target.value),
                        ])
                      }
                      className="w-16 bg-transparent text-right text-[#e6edf3] focus:outline-none"
                    />
                  </label>
                </div>
              </div>

              {/* Dynamic Component-Specific Controls */}
              {selectedPart.componentId === 'passive.resistor.tht' && (
                <div className="space-y-2 pt-2 border-t border-[#262c36]">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#8b949e]">Resistência</span>
                    <span className="font-mono-tech font-semibold text-[#38bdf8]">
                      {formatResistance(Number(selectedPart.attrs.resistanceOhms ?? 220))}
                    </span>
                  </div>
                  <select
                    value={Number(selectedPart.attrs.resistanceOhms ?? 220)}
                    onChange={(e) =>
                      updatePartAttr(selectedPart.instanceId, 'resistanceOhms', Number(e.target.value))
                    }
                    className="w-full h-7 bg-[#111317] border border-[#262c36] rounded px-2 font-mono-tech text-[11px] text-[#e6edf3]"
                  >
                    {[100, 220, 330, 470, 1000, 4700, 10000, 100000].map((v) => (
                      <option key={v} value={v}>
                        {formatResistance(v)}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-1.5 pt-1">
                    {getResistorColorBands(Number(selectedPart.attrs.resistanceOhms ?? 220)).map(
                      (b, i) => (
                        <span
                          key={i}
                          className="flex-1 h-2.5 rounded-sm border border-[#262c36]"
                          style={{ backgroundColor: b.hex }}
                          title={b.name}
                        />
                      ),
                    )}
                  </div>
                </div>
              )}

              {selectedPart.componentId === 'indicator.led.5mm' && (
                <div className="space-y-2 pt-2 border-t border-[#262c36]">
                  <div className="text-[11px] text-[#8b949e]">Cor do LED</div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['red', 'green', 'blue', 'yellow'] as const).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => updatePartAttr(selectedPart.instanceId, 'color', c)}
                        className={`py-1 rounded text-[10px] uppercase font-mono-tech border ${
                          selectedPart.attrs.color === c
                            ? 'border-[#38bdf8] bg-[#1d2430] text-white'
                            : 'border-[#262c36] bg-[#111317] text-[#8b949e]'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                  {ledState && (
                    <div className="bg-[#111317] border border-[#262c36] rounded p-2 font-mono-tech text-[11px]">
                      <div>
                        Corrente estimada:{' '}
                        <span className={ledState.burning ? 'text-[#ef4444]' : 'text-[#22c55e]'}>
                          {ledState.currentMa} mA
                        </span>
                      </div>
                      <div className="text-[#8b949e] text-[10px] mt-0.5">
                        Resistor em série: {formatResistance(ledState.seriesResistanceOhms)}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {selectedPart.componentId === 'actuator.servo.mg995' && (
                <div className="space-y-2 pt-2 border-t border-[#262c36]">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#8b949e]">Ângulo do Eixo (Preview)</span>
                    <span className="font-mono-tech font-semibold text-[#38bdf8]">
                      {Number(selectedPart.attrs.angleDeg ?? 90)}°
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={180}
                    step={5}
                    value={Number(selectedPart.attrs.angleDeg ?? 90)}
                    onChange={(e) =>
                      updatePartAttr(selectedPart.instanceId, 'angleDeg', Number(e.target.value))
                    }
                    className="w-full accent-[#38bdf8]"
                  />
                  <div className="text-[10px] font-mono-tech text-[#8b949e]">
                    Torque stall: 10,0 kgf·cm @ 6V · 1200 mA
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-[11px] text-[#8b949e] py-8 text-center">
              Clique em um componente na bancada para inspecionar medidas reais, massa e parâmetros.
            </div>
          )
        ) : (
          /* ERC Tab */
          <div className="space-y-2.5">
            <div className="flex items-center justify-between bg-[#111317] border border-[#262c36] rounded p-2 text-[11px] font-mono-tech">
              <span className="text-[#fca5a5]">{ercReport.summary.critical} Críticos</span>
              <span className="text-[#fcd34d]">{ercReport.summary.warning} Avisos</span>
              <span className="text-[#8b949e]">{ercReport.netlist.nets.length} Nets</span>
            </div>

            {ercReport.issues.length === 0 ? (
              <div className="p-3 rounded bg-[#22c55e]/10 border border-[#22c55e]/40 text-[11px] text-[#bbf7d0] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#22c55e] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Circuito aprovado no ERC estático</div>
                  <p className="text-[#86efac]/80 mt-0.5 leading-relaxed">
                    Sem curtos, conflitos 5V↔3,3V ou sobrecargas detectadas. Confira o checklist antes de energizar o hardware físico.
                  </p>
                </div>
              </div>
            ) : (
              ercReport.issues.map((issue) => {
                const isCrit = issue.severity === 'CRITICAL';
                return (
                  <div
                    key={issue.id}
                    className={`p-2.5 rounded border text-[11px] ${
                      isCrit
                        ? 'bg-[#ef4444]/10 border-[#ef4444]/50'
                        : 'bg-[#f59e0b]/10 border-[#f59e0b]/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-1.5 font-semibold text-[#e6edf3]">
                        {isCrit ? (
                          <ShieldAlert className="w-3.5 h-3.5 text-[#ef4444] shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 text-[#f59e0b] shrink-0 mt-0.5" />
                        )}
                        <span>{issue.title}</span>
                      </div>
                      {issue.affectedPartIds[0] && (
                        <button
                          type="button"
                          onClick={() => requestFocusPart(issue.affectedPartIds[0])}
                          title="Focar componente"
                          className="p-1 rounded hover:bg-white/10 text-[#8b949e] hover:text-white shrink-0"
                        >
                          <Crosshair className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="mt-1 text-[#cbd5e1] leading-snug">{issue.message}</p>
                    <div className="mt-1.5 pt-1.5 border-t border-white/10 text-[#94a3b8]">
                      <span className="font-semibold text-[#e6edf3]">Ação:</span> {issue.suggestion}
                    </div>
                  </div>
                );
              })
            )}

            <button
              type="button"
              onClick={handleCopyChecklist}
              className="w-full mt-2 h-8 rounded bg-[#1d222b] hover:bg-[#262d3a] border border-[#323b4a] text-[11px] font-medium text-[#e6edf3] flex items-center justify-center gap-1.5"
            >
              <ClipboardCheck className="w-3.5 h-3.5 text-[#38bdf8]" />
              <span>
                {copiedChecklist
                  ? 'Checklist Pré-Bancada copiado!'
                  : 'Copiar Checklist Pré-Energização (MD)'}
              </span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
