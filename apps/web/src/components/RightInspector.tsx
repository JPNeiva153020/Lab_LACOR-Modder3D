import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Crosshair,
  RotateCw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  CATALOG_BY_ID,
  PART_BEHAVIOR,
  isCustomPart,
  type PartControl,
  formatResistance,
  getResistorColorBands,
} from '@lacor/catalog';
import { generatePrePowerChecklist } from '@lacor/circuit-core';
import { useUiStore } from '../store/useUiStore.js';
import { useProjectStore } from '../project/useProjectStore.js';
import type { CircuitPartInstance } from '@lacor/schema';
import { DeviceScreen } from './DeviceScreen.js';
import { NOT_SIMULATED } from '../sim/simulated.js';
import { useLabStore } from '../store/useLabStore.js';

/** Peças cujo estado na bancada se ajusta com barras. */
const BENCH_SLIDERS: Record<string, Array<[key: string, label: string, min: number, max: number, unit: string]>> = {
  'sensor.light.ky018': [['lightPct', 'Luz no ambiente', 0, 100, '%']],
  'sensor.ir.fc51': [
    ['distanceCm', 'Distância do objeto', 1, 60, ' cm'],
    ['rangeCm', 'Alcance ajustado', 2, 30, ' cm'],
  ],
  'sensor.camera.serial': [
    ['heightMm', 'Altura', 90, 220, ' mm'],
    ['tiltDeg', 'Inclinação', 20, 85, '°'],
    ['fovDeg', 'Abertura', 35, 100, '°'],
    ['threshold', 'Limiar do escuro', 5, 90, '%'],
  ],
  'input.joystick.ky023': [
    ['xPct', 'Eixo X', 0, 100, '%'],
    ['yPct', 'Eixo Y', 0, 100, '%'],
  ],
};

/** Abre a explicação da peça na área de aprender. O projeto continua aberto por trás. */
function studyPart(id: string): void {
  const ui = useUiStore.getState();
  ui.openLesson(`peca:${id}`);
  ui.setHomeArea('learn');
  void useProjectStore.getState().openHome();
}

function PartControlField({ control, value, onChange }: { control: PartControl; value: string | number | boolean | undefined; onChange: (value: number | boolean | string) => void }) {
  if ('toggle' in control) {
    return (
      <label className="flex items-center gap-2 pt-2 text-[12px] text-ink">
        <input type="checkbox" data-testid={`attr-${control.key}`} checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
        {control.label}
      </label>
    );
  }
  if ('hold' in control) {
    const set = (on: boolean) => on !== Boolean(value) && onChange(on);
    return (
      <button
        type="button"
        data-testid={`attr-${control.key}`}
        onPointerDown={() => set(true)}
        onPointerUp={() => set(false)}
        onPointerLeave={() => set(false)}
        className={`mt-2 w-full min-h-8 rounded text-[12px] border ${value ? 'bg-accent/25 border-accent text-accent-ink' : 'bg-input border-line text-ink hover:border-accent'}`}
      >
        {control.label}
      </button>
    );
  }
  if ('choices' in control) {
    return (
      <label className="block pt-2 text-[12px] text-ink-2">
        {control.label}
        <select data-testid={`attr-${control.key}`} value={String(value ?? control.choices[0])} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full h-8 bg-input border border-line rounded px-2 text-ink">
          {control.choices.map((c) => (
            <option key={c} value={c}>
              {c[0].toUpperCase() + c.slice(1)}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <label className="block pt-2 text-[12px]">
      <span className="flex justify-between text-ink-2">
        {control.label}
        <span className="font-mono-tech font-semibold text-accent-ink">
          {String(Number(value ?? control.min)).replace('.', ',')}
          {control.unit}
        </span>
      </span>
      <input type="range" data-testid={`attr-${control.key}`} min={control.min} max={control.max} step={control.step ?? 1} value={Number(value ?? control.min)} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-accent" />
    </label>
  );
}

const isKey = (c: PartControl) => 'hold' in c && /^key\d+$/.test(c.key);

/** Teclado na mesma arrumação da peça. */
function KeyGrid({ part }: { part: CircuitPartInstance }) {
  const keys = (PART_BEHAVIOR[part.componentId]?.controls ?? []).filter(isKey);
  const updatePartAttr = useLabStore((s) => s.updatePartAttr);
  if (keys.length === 0) return null;
  return (
    <div className={`grid gap-1.5 pt-2 ${keys.length === 16 ? 'grid-cols-4' : 'grid-cols-3'}`}>
      {keys.map(({ key, label }) => {
        const on = Boolean(part.attrs[key]);
        const set = (value: boolean) => value !== on && updatePartAttr(part.instanceId, key, value);
        return (
          <button
            key={key}
            type="button"
            aria-label={label}
            data-testid={`attr-${key}`}
            onPointerDown={() => set(true)}
            onPointerUp={() => set(false)}
            onPointerLeave={() => set(false)}
            className={`h-10 rounded border font-mono-tech text-[15px] ${on ? 'bg-accent/25 border-accent text-accent-ink' : 'bg-input border-line text-ink hover:border-accent'}`}
          >
            {label.replace('Tecla ', '')}
          </button>
        );
      })}
    </div>
  );
}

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
  const setActiveMcuPartId = useLabStore((s) => s.setActiveMcuPartId);
  const setDrawerOpen = useLabStore((s) => s.setDrawerOpen);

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
    <aside className="w-[292px] max-lg:w-full flex-1 min-h-0 bg-panel border-l border-line flex flex-col select-none">
      {/* Compact Tabs */}
      <div className="h-9 border-b border-line grid grid-cols-2 text-[12px] font-medium">
        <button
          type="button"
          data-testid="tab-inspector"
          onClick={() => setRightTab('inspector')}
          className={`border-b-2 transition-colors ${
            rightTab === 'inspector'
              ? 'border-accent text-ink bg-raised'
              : 'border-transparent text-ink-2 hover:text-ink'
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
              ? 'border-accent text-ink bg-raised'
              : 'border-transparent text-ink-2 hover:text-ink'
          }`}
        >
          <span>Motor ERC</span>
          <span
            className={`font-mono-tech text-[11px] px-1.5 rounded ${
              ercReport.summary.critical > 0
                ? 'bg-danger/25 text-danger-ink'
                : ercReport.summary.warning > 0
                  ? 'bg-warn/25 text-warn-ink'
                  : 'bg-ok/20 text-ok-ink'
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
              <div className="pb-2 border-b border-line">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-ink">{selectedPart.label}</div>
                    <div className="text-[12px] text-ink-2">{manifest.name}</div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => rotatePart(selectedPart.instanceId, 90)}
                      title="Rotacionar 90°"
                      className="p-1.5 rounded bg-input border border-line text-ink-2 hover:text-ink"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removePart(selectedPart.instanceId)}
                      title="Remover componente"
                      className="p-1.5 rounded bg-input border border-line text-ink-2 hover:text-danger-ink"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="mt-1.5 text-[12px] text-ink-2 leading-relaxed">
                  {manifest.description}
                </p>
                {manifest.category === 'mcu' && (
                  <button
                    type="button"
                    data-testid="btn-edit-mcu-code"
                    onClick={() => {
                      setActiveMcuPartId(selectedPart.instanceId);
                      setDrawerOpen(true);
                    }}
                    className="mt-2 w-full h-7 rounded bg-accent/15 hover:bg-accent/25 border border-accent/50 text-accent-ink text-[12px] font-medium flex items-center justify-center gap-1.5"
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    <span>Editar Código desta Placa</span>
                  </button>
                )}
              </div>

              {/* Physical metrics */}
              <div className="grid grid-cols-2 gap-1.5 font-mono-tech text-[12px]">
                <div className="bg-input border border-line rounded p-2">
                  <div className="text-[11px] text-ink-3">DIMENSÕES</div>
                  <div className="text-ink mt-0.5">
                    {manifest.physical.dimensionsMm.width}×{manifest.physical.dimensionsMm.depth} mm
                  </div>
                </div>
                <div className="bg-input border border-line rounded p-2">
                  <div className="text-[11px] text-ink-3">MASSA REAL</div>
                  <div className="text-ink mt-0.5">{manifest.physical.massGrams} g</div>
                </div>
              </div>

              {/* Position X / Z */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-mono-tech uppercase text-ink-2">
                  Posição na Bancada (mm · snap 2.54)
                </div>
                <div className="grid grid-cols-2 gap-2 font-mono-tech text-[12px]">
                  <label className="flex items-center justify-between bg-input border border-line rounded px-2 py-1">
                    <span className="text-ink-3">X</span>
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
                      className="w-16 bg-transparent text-right text-ink focus:outline-none"
                    />
                  </label>
                  <label className="flex items-center justify-between bg-input border border-line rounded px-2 py-1">
                    <span className="text-ink-3">Z</span>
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
                      className="w-16 bg-transparent text-right text-ink focus:outline-none"
                    />
                  </label>
                </div>
              </div>

              {/* Dynamic Component-Specific Controls */}
              {selectedPart.componentId === 'passive.resistor.tht' && (
                <div className="space-y-2 pt-2 border-t border-line">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-ink-2">Resistência</span>
                    <span className="font-mono-tech font-semibold text-accent-ink">
                      {formatResistance(Number(selectedPart.attrs.resistanceOhms ?? 220))}
                    </span>
                  </div>
                  <select
                    value={Number(selectedPart.attrs.resistanceOhms ?? 220)}
                    onChange={(e) =>
                      updatePartAttr(selectedPart.instanceId, 'resistanceOhms', Number(e.target.value))
                    }
                    className="w-full h-7 bg-input border border-line rounded px-2 font-mono-tech text-[12px] text-ink"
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
                          className="flex-1 h-2.5 rounded-sm border border-line"
                          style={{ backgroundColor: b.hex }}
                          title={b.name}
                        />
                      ),
                    )}
                  </div>
                </div>
              )}

              {selectedPart.componentId === 'indicator.led.5mm' && (
                <div className="space-y-2 pt-2 border-t border-line">
                  <div className="text-[12px] text-ink-2">Cor do LED</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {([['red', 'Vermelho'], ['green', 'Verde'], ['blue', 'Azul'], ['yellow', 'Amarelo'], ['white', 'Branco']] as const).map(([c, name]) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => updatePartAttr(selectedPart.instanceId, 'color', c)}
                        className={`py-1.5 rounded text-[12px] border ${
                          selectedPart.attrs.color === c
                            ? 'border-accent bg-raised text-ink'
                            : 'border-line bg-input text-ink-2'
                        }`}
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                  {ledState && (
                    <div className="bg-input border border-line rounded p-2 font-mono-tech text-[12px]">
                      <div>
                        Corrente estimada:{' '}
                        <span className={ledState.burning ? 'text-danger-ink' : 'text-ok-ink'}>
                          {ledState.currentMa} mA
                        </span>
                      </div>
                      <div className="text-ink-2 text-[11px] mt-0.5">
                        Resistor em série: {formatResistance(ledState.seriesResistanceOhms)}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {selectedPart.componentId === 'actuator.motor.fa130' && (
                <div className="space-y-2 pt-2 border-t border-line">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-ink-2">Hélice 2 Pás (Drone)</span>
                    <button
                      type="button"
                      onClick={() =>
                        updatePartAttr(
                          selectedPart.instanceId,
                          'propeller',
                          selectedPart.attrs.propeller === false,
                        )
                      }
                      className={`px-2 py-0.5 rounded font-mono-tech text-[11px] border ${
                        selectedPart.attrs.propeller !== false
                          ? 'bg-accent/20 border-accent/60 text-accent-ink'
                          : 'bg-input border-line text-ink-2'
                      }`}
                    >
                      {selectedPart.attrs.propeller !== false ? 'Montada' : 'Sem Hélice'}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['CW', 'CCW'] as const).map((dir) => (
                      <button
                        key={dir}
                        type="button"
                        onClick={() => updatePartAttr(selectedPart.instanceId, 'direction', dir)}
                        className={`py-1 rounded text-[11px] font-mono-tech border ${
                          (selectedPart.attrs.direction ?? 'CW') === dir
                            ? 'border-accent bg-raised text-ink'
                            : 'border-line bg-input text-ink-2'
                        }`}
                      >
                        Sentido {dir}
                      </button>
                    ))}
                  </div>
                  <div className="text-[11px] font-mono-tech text-ink-2">
                    FA-130 · 25,3×20×15,1 mm · 1200 mA stall
                  </div>
                </div>
              )}

              {selectedPart.componentId === 'passive.capacitor.ceramic' && (
                <div className="space-y-2 pt-2 border-t border-line">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-ink-2">Capacitância</span>
                    <span className="font-mono-tech font-semibold text-accent-ink">
                      {Number(selectedPart.attrs.capacitanceNf ?? 100)} nF
                    </span>
                  </div>
                  <select
                    value={Number(selectedPart.attrs.capacitanceNf ?? 100)}
                    onChange={(e) =>
                      updatePartAttr(selectedPart.instanceId, 'capacitanceNf', Number(e.target.value))
                    }
                    className="w-full h-7 bg-input border border-line rounded px-2 font-mono-tech text-[12px] text-ink"
                  >
                    {[10, 100, 220, 1000].map((v) => (
                      <option key={v} value={v}>
                        {v >= 1000 ? `${v / 1000} µF` : `${v} nF`}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {selectedPart.componentId === 'passive.capacitor.electrolytic' && (
                <div className="space-y-2 pt-2 border-t border-line">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-ink-2">Capacitância Bulk</span>
                    <span className="font-mono-tech font-semibold text-accent-ink">
                      {Number(selectedPart.attrs.capacitanceUf ?? 470)} µF (16V)
                    </span>
                  </div>
                  <select
                    value={Number(selectedPart.attrs.capacitanceUf ?? 470)}
                    onChange={(e) =>
                      updatePartAttr(selectedPart.instanceId, 'capacitanceUf', Number(e.target.value))
                    }
                    className="w-full h-7 bg-input border border-line rounded px-2 font-mono-tech text-[12px] text-ink"
                  >
                    {[100, 470, 1000].map((v) => (
                      <option key={v} value={v}>
                        {v} µF / 16V
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {selectedPart.componentId === 'actuator.servo.mg995' && (
                <div className="space-y-2 pt-2 border-t border-line">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-ink-2">Ângulo do Eixo (Preview)</span>
                    <span className="font-mono-tech font-semibold text-accent-ink">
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
                    className="w-full accent-accent"
                  />
                  <div className="text-[11px] font-mono-tech text-ink-2">
                    Torque stall: 10,0 kgf·cm @ 6V · 1200 mA
                  </div>
                </div>
              )}

              {selectedPart.componentId === 'sensor.hcsr04' && (
                <div className="space-y-2 pt-2 border-t border-line">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-ink-2">Distância do Obstáculo</span>
                    <span className="font-mono-tech font-semibold text-accent-ink">
                      {Number(selectedPart.attrs.distanceCm ?? 28)} cm
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={400}
                    step={1}
                    value={Number(selectedPart.attrs.distanceCm ?? 28)}
                    onChange={(e) => {
                      const cm = Number(e.target.value);
                      updatePartAttr(selectedPart.instanceId, 'distanceCm', cm);
                    }}
                    className="w-full accent-accent"
                  />
                  <div className="text-[11px] font-mono-tech text-ink-2">
                    Eco estimado: {Math.round(Number(selectedPart.attrs.distanceCm ?? 28) * 58)} µs (5V)
                  </div>
                </div>
              )}

              {selectedPart.componentId === 'sensor.color.tcs3200' && (
                <div className="space-y-2 pt-2 border-t border-line text-[12px]">
                  <label className="flex items-center justify-between gap-2">
                    <span className="text-ink-2">Lado no robô</span>
                    <select
                      data-testid="color-side"
                      value={String(selectedPart.attrs.side ?? 'esquerda')}
                      onChange={(e) => updatePartAttr(selectedPart.instanceId, 'side', e.target.value)}
                      className="h-7 bg-input border border-line rounded px-2 text-ink"
                    >
                      <option value="esquerda">Esquerda</option>
                      <option value="direita">Direita</option>
                    </select>
                  </label>
                  <label className="flex items-center justify-between gap-2">
                    <span className="text-ink-2">Piso no teste de bancada</span>
                    <select
                      data-testid="color-surface"
                      value={String(selectedPart.attrs.surface ?? 'branco')}
                      onChange={(e) => updatePartAttr(selectedPart.instanceId, 'surface', e.target.value)}
                      className="h-7 bg-input border border-line rounded px-2 text-ink"
                    >
                      {['branco', 'preto', 'verde', 'vermelho', 'azul'].map((c) => (
                        <option key={c} value={c}>
                          {c[0].toUpperCase() + c.slice(1)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <p className="text-ink-2 leading-snug">Na Arena, ele lê a cor da pista embaixo do robô.</p>
                </div>
              )}

              {selectedPart.componentId === 'sensor.camera.serial' && (
                <p className="text-[12px] text-ink-2 leading-snug">
                  Na pista da Arena, a câmera manda uma linha por foto, como L-12 A5 G999 V999: linha, ângulo, verde e vítima.
                  999 quer dizer que não achou. Na bancada, imite a câmera escrevendo essa linha no monitor serial.
                </p>
              )}

              {selectedPart.componentId === 'input.potentiometer.10k' && (
                <div className="space-y-2 pt-2 border-t border-line">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-ink-2">Posição do Knob</span>
                    <span className="font-mono-tech font-semibold text-accent-ink">
                      {Number(selectedPart.attrs.valuePct ?? 50)}% (
                      {((Number(selectedPart.attrs.valuePct ?? 50) / 100) * 5).toFixed(2)} V)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={Number(selectedPart.attrs.valuePct ?? 50)}
                    onChange={(e) => {
                      const pct = Number(e.target.value);
                      updatePartAttr(selectedPart.instanceId, 'valuePct', pct);
                    }}
                    className="w-full accent-accent"
                  />
                </div>
              )}

              {(BENCH_SLIDERS[selectedPart.componentId] ?? []).map(([key, label, min, max, unit]) => {
                const value = Number(selectedPart.attrs[key]);
                return (
                  <label key={key} className="block pt-2 text-[12px]">
                    <span className="flex justify-between text-ink-2">
                      {label}
                      <span className="font-mono-tech font-semibold text-accent-ink">
                        {value}
                        {unit}
                      </span>
                    </span>
                    <input
                      type="range"
                      data-testid={`attr-${key}`}
                      min={min}
                      max={max}
                      value={value}
                      onChange={(e) => updatePartAttr(selectedPart.instanceId, key, Number(e.target.value))}
                      className="w-full accent-accent"
                    />
                  </label>
                );
              })}

              <KeyGrid part={selectedPart} />
              {(PART_BEHAVIOR[selectedPart.componentId]?.controls ?? []).filter((c) => !isKey(c)).map((control) => (
                <PartControlField key={control.key} control={control} value={selectedPart.attrs[control.key] ?? manifest?.defaultAttrs?.[control.key]} onChange={(v) => updatePartAttr(selectedPart.instanceId, control.key, v)} />
              ))}
              {manifest && !isCustomPart(manifest.id) && (
                <button type="button" data-testid="part-study" onClick={() => studyPart(selectedPart.componentId)} className="mt-2 h-8 -ml-1.5 px-1.5 rounded flex items-center gap-1 text-[12px] text-accent-ink hover:bg-raised">
                  <BookOpen className="w-3.5 h-3.5" />
                  Como esta peça funciona
                </button>
              )}
              {selectedPart.componentId.startsWith('display.') && <DeviceScreen key={selectedPart.instanceId} partId={selectedPart.instanceId} />}
              {NOT_SIMULATED.has(selectedPart.componentId) && (
                <p data-testid="part-not-simulated" className="pt-2 text-[12px] text-warn-ink leading-snug">
                  Esta peça serve para montar e conferir os fios. O que ela faz com o código ligado ainda não é simulado.
                </p>
              )}

              {selectedPart.componentId === 'sensor.pir.hcsr501' && (
                <label className="flex items-center gap-2 pt-2 border-t border-line text-[12px]">
                  <input
                    type="checkbox"
                    data-testid="attr-motion"
                    checked={Boolean(selectedPart.attrs.motion)}
                    onChange={(e) => updatePartAttr(selectedPart.instanceId, 'motion', e.target.checked)}
                  />
                  Alguém se movendo na frente
                </label>
              )}

              {['input.button.tactile', 'input.joystick.ky023'].includes(selectedPart.componentId) && (
                <div className="space-y-2 pt-2 border-t border-line">
                  <div className="text-[12px] text-ink-2">Atuação Manual (Simulador)</div>
                  <button
                    type="button"
                    onMouseDown={() => {
                      updatePartAttr(selectedPart.instanceId, 'pressed', true);
                    }}
                    onMouseUp={() => {
                      updatePartAttr(selectedPart.instanceId, 'pressed', false);
                    }}
                    onMouseLeave={() => {
                      if (selectedPart.attrs.pressed) {
                        updatePartAttr(selectedPart.instanceId, 'pressed', false);
                      }
                    }}
                    className={`w-full h-8 rounded font-mono-tech text-[12px] font-semibold border transition-colors ${
                      selectedPart.attrs.pressed
                        ? 'bg-accent/25 border-accent text-accent-ink'
                        : 'bg-input border-line text-ink hover:border-accent'
                    }`}
                  >
                    {selectedPart.attrs.pressed ? 'Pressionado' : 'Segurar Botão (Pressionar)'}
                  </button>
                </div>
              )}

              {selectedPart.componentId === 'display.oled.ssd1306' && (
                <div className="space-y-1.5 pt-2 border-t border-line">
                  <div className="text-[12px] text-ink-2">Texto da tela enquanto o código não escreve nela</div>
                  {(['line1', 'line2', 'line3'] as const).map((key, idx) => (
                    <input
                      key={key}
                      type="text"
                      maxLength={18}
                      value={String(selectedPart.attrs[key] ?? '')}
                      onChange={(e) => updatePartAttr(selectedPart.instanceId, key, e.target.value)}
                      placeholder={`Linha ${idx + 1}`}
                      className="w-full h-7 bg-input border border-line rounded px-2 font-mono-tech text-[12px] text-ink focus:outline-none focus:border-accent"
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="text-[12px] text-ink-2 py-8 text-center">
              Clique em um componente na bancada para inspecionar medidas reais, massa e parâmetros.
            </div>
          )
        ) : (
          /* ERC Tab */
          <div className="space-y-2.5">
            <div className="flex items-center justify-between bg-input border border-line rounded p-2 text-[12px] font-mono-tech">
              <span className="text-danger-ink">{ercReport.summary.critical} Críticos</span>
              <span className="text-warn-ink">{ercReport.summary.warning} Avisos</span>
              <span className="text-ink-2">{ercReport.netlist.nets.length} Nets</span>
            </div>

            {ercReport.issues.length === 0 ? (
              <div className="p-3 rounded bg-ok/10 border border-ok/40 text-[12px] text-ok-ink flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-ok-ink shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Circuito aprovado no ERC estático</div>
                  <p className="text-ok-ink/80 mt-0.5 leading-relaxed">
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
                    className={`p-2.5 rounded border text-[12px] ${
                      isCrit
                        ? 'bg-danger/10 border-danger/50'
                        : 'bg-warn/10 border-warn/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-1.5 font-semibold text-ink">
                        {isCrit ? (
                          <ShieldAlert className="w-3.5 h-3.5 text-danger-ink shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5 text-warn-ink shrink-0 mt-0.5" />
                        )}
                        <span>{issue.title}</span>
                      </div>
                      {issue.affectedPartIds[0] && (
                        <button
                          type="button"
                          onClick={() => requestFocusPart(issue.affectedPartIds[0])}
                          title="Focar componente"
                          className="p-1 rounded hover:bg-raised text-ink-2 hover:text-ink shrink-0"
                        >
                          <Crosshair className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <p className="mt-1 text-ink leading-snug">{issue.message}</p>
                    <div className="mt-1.5 pt-1.5 border-t border-white/10 text-ink-2">
                      <span className="font-semibold text-ink">Ação:</span> {issue.suggestion}
                    </div>
                  </div>
                );
              })
            )}

            <button
              type="button"
              onClick={handleCopyChecklist}
              className="w-full mt-2 h-8 rounded bg-raised hover:bg-raised border border-line text-[12px] font-medium text-ink flex items-center justify-center gap-1.5"
            >
              <ClipboardCheck className="w-3.5 h-3.5 text-accent-ink" />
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
