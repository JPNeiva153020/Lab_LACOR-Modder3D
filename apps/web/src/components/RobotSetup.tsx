import { useEffect, useMemo, useState } from 'react';
import { LEGO_COLORS, type LegoBuild, type LegoColor, type LegoSection } from '@lacor/schema';
import { BEST_COLOR_HEIGHT, COLOR_HEIGHT_RANGE, MAX_AHEAD_MM, MAX_SIDE_MM, MAX_TRACK_MM, MOTORS, WHEELS, layoutRobot, type MotorSize, type WheelId } from '../lego/parts.js';
import { FRAME_COLOR, LEGO_HEX } from '../scene/legoParts.js';
import { useLegoStore } from '../store/useLegoStore.js';

const show = (value: number, digits = 0) => value.toFixed(digits).replace('.', ',');

function Range({ id, label, value, min, max, onChange }: { id: string; label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className="flex justify-between text-ink-2">
        {label} <span className="text-ink tabular-nums">{show(value)} mm</span>
      </span>
      <input data-testid={id} type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-accent" />
    </label>
  );
}

const COLOR_NAME: Record<LegoColor, string> = {
  azure: 'Azul-celeste', yellow: 'Amarelo', red: 'Vermelho', orange: 'Laranja', green: 'Verde',
  blue: 'Azul', purple: 'Roxo', white: 'Branco', gray: 'Cinza', black: 'Preto',
};

export function Swatches({ id, label, value, onChange }: { id: string; label: string; value: LegoColor | undefined; onChange: (color: LegoColor) => void }) {
  return (
    <div role="group" aria-label={`Cor: ${label}`} data-testid={id}>
      <span className="text-ink-2">{label}</span>
      <div className="mt-1 flex justify-between">
        {LEGO_COLORS.map((color) => (
          <button
            key={color}
            type="button"
            title={COLOR_NAME[color]}
            aria-label={COLOR_NAME[color]}
            aria-pressed={value === color}
            onClick={() => onChange(color)}
            style={{ background: LEGO_HEX[color] }}
            className={`w-[18px] h-[18px] rounded-sm border ${value === color ? 'border-transparent ring-2 ring-accent-ink ring-offset-1 ring-offset-panel' : 'border-line'}`}
          />
        ))}
      </div>
    </div>
  );
}

/** Montagem do robô: rodas, motores e lugar dos sensores, com o peso e as medidas que saem disso. */
export function RobotSetup({ config }: { config: LegoSection }) {
  const { adjust } = useLegoStore.getState();
  const { hub, ports } = config;
  const { build, parts, grams, estimatedGrams, sizeMm, comMm, loadedComMm, frontSupportMm, armFixed } = useMemo(() => layoutRobot(config), [config]);
  const [weight, setWeight] = useState('');
  useEffect(() => setWeight(build.weighedGrams === null ? '' : show(build.weighedGrams)), [build.weighedGrams]);
  const fitted = Object.values(ports);
  const tips = loadedComMm !== null && -loadedComMm > frontSupportMm;
  const rows = useMemo(() => {
    const byName = new Map<string, { count: number; grams: number; estimated: boolean }>();
    for (const { spec } of parts) {
      const row = byName.get(spec.name) ?? { count: 0, grams: 0, estimated: Boolean(spec.estimated) };
      byName.set(spec.name, { ...row, count: row.count + 1, grams: row.grams + spec.grams });
    }
    return [...byName].sort((a, b) => b[1].grams - a[1].grams);
  }, [parts]);
  const saveWeight = () => {
    const typed = Number(weight.replace(',', '.'));
    if (!weight.trim()) adjust({ weighedGrams: undefined });
    else if (Number.isFinite(typed)) adjust({ weighedGrams: Math.min(5000, Math.max(100, typed)) });
    else setWeight(build.weighedGrams === null ? '' : show(build.weighedGrams));
  };
  const change = (key: keyof LegoBuild) => (value: number) => adjust({ [key]: value });
  const select = 'w-full h-8 bg-input border border-line rounded px-2 text-ink';

  return (
    <fieldset data-testid="robot-setup" className="space-y-2">
      <legend className="mb-1.5 text-ink">Montagem</legend>
      <label className="block space-y-1">
        <span className="text-ink-2">Rodas</span>
        <select data-testid="lego-wheel" value={build.wheelId} onChange={(e) => adjust({ wheel: e.target.value as WheelId })} className={select}>
          {Object.entries(WHEELS[hub]).map(([id, wheel]) => (
            <option key={id} value={id}>
              {wheel.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1">
        <span className="text-ink-2">Motores das rodas</span>
        <select data-testid="lego-motor" value={build.motorSize} onChange={(e) => adjust({ motor: e.target.value as MotorSize })} className={select}>
          {Object.entries(MOTORS[hub]).map(([id, motor]) => (
            <option key={id} value={id}>
              {id === 'medium' ? 'Médio' : 'Grande'}: {motor.freeRpm} rpm, {motor.stallNcm} N·cm
            </option>
          ))}
        </select>
      </label>
      <Range id="lego-axle-track" label="Entre as rodas" value={build.trackMm} min={build.minTrackMm} max={MAX_TRACK_MM} onChange={change('axleTrackMm')} />
      {fitted.some((d) => d.startsWith('color')) && (
        <>
          <Range id="lego-color-ahead" label="Sensor de cor à frente" value={build.colorAheadMm} min={build.minAheadMm} max={MAX_AHEAD_MM} onChange={change('colorAheadMm')} />
          <Range id="lego-color-height" label="Sensor de cor ao chão" value={build.colorHeightMm} min={COLOR_HEIGHT_RANGE[0]} max={COLOR_HEIGHT_RANGE[1]} onChange={change('colorHeightMm')} />
          {Math.abs(build.colorHeightMm - BEST_COLOR_HEIGHT[hub]) > 6 && (
            <p className="text-[11px] text-warn-ink leading-snug">Este sensor lê melhor a {BEST_COLOR_HEIGHT[hub]} mm do chão.</p>
          )}
        </>
      )}
      {(fitted.includes('color_left') || fitted.includes('color_right')) && (
        <Range id="lego-color-side" label="Sensores ao centro" value={build.colorSideMm} min={build.minSideMm} max={MAX_SIDE_MM} onChange={change('colorSideMm')} />
      )}

      {armFixed && <p className="text-[11px] text-ink-2 leading-snug">Sem o motor do braço, a garra fica sempre baixa. Ligue-o em outra porta para ela levantar.</p>}
      {tips && (
        <p data-testid="robot-tips" className="text-[11px] text-warn-ink leading-snug">
          Com o braço baixo e uma vítima na garra, este robô tomba para a frente. Avance o sensor de cor, que leva junto a esfera de apoio, ou use um hub mais pesado.
        </p>
      )}

      <dl data-testid="robot-measures" className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 tabular-nums pt-1">
        {[
          ['Peso', `${show(grams)} g`],
          ['Largura', `${show(sizeMm[0])} mm`],
          ['Comprimento', `${show(sizeMm[2])} mm`],
          ['Altura', `${show(sizeMm[1])} mm`],
          ['Centro de massa', `${show(comMm[1])} mm do chão`],
        ].map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-ink-2">{label}</dt>
            <dd className="text-ink text-right">{value}</dd>
          </div>
        ))}
      </dl>
      <label className="flex items-center gap-2">
        <span className="flex-1 text-ink-2">Peso na balança (g)</span>
        <input
          data-testid="lego-weighed"
          inputMode="decimal"
          value={weight}
          placeholder={show(estimatedGrams)}
          onChange={(e) => setWeight(e.target.value)}
          onBlur={saveWeight}
          onKeyDown={(e) => e.key === 'Enter' && saveWeight()}
          className="w-20 h-8 bg-input border border-line rounded px-2 text-ink text-right tabular-nums"
        />
      </label>
      <details>
        <summary className="cursor-pointer text-ink-2 hover:text-ink">Cores do robô</summary>
        <div className="mt-1.5 space-y-2">
          <Swatches id="lego-frame-color" label="Estrutura" value={config.build?.frameColor ?? FRAME_COLOR[hub][0]} onChange={(frameColor) => adjust({ frameColor })} />
          <Swatches id="lego-accent-color" label="Detalhes e braço" value={config.build?.accentColor ?? FRAME_COLOR[hub][1]} onChange={(accentColor) => adjust({ accentColor })} />
          <Swatches id="lego-wheel-color" label="Rodas" value={config.build?.wheelColor} onChange={(wheelColor) => adjust({ wheelColor })} />
        </div>
      </details>
      <details>
        <summary className="cursor-pointer text-ink-2 hover:text-ink">Peso de cada peça</summary>
        <table data-testid="robot-parts" className="w-full mt-1.5 tabular-nums">
          <tbody>
            {rows.map(([name, row]) => (
              <tr key={name}>
                <td className="py-0.5 pr-2 text-ink-2">
                  {row.count > 1 ? `${row.count} × ` : ''}
                  {name}
                </td>
                <td className="py-0.5 text-right text-ink whitespace-nowrap">
                  {row.estimated ? '≈ ' : ''}
                  {show(row.grams, 1)} g
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-1 text-[11px] text-ink-2 leading-snug">Cada peça tem o peso publicado dela; o sinal ≈ marca as que não têm. O que a equipe puser na montagem livre entra na soma. Pese o robô pronto e escreva o valor acima para a simulação usar o real.</p>
      </details>
    </fieldset>
  );
}
