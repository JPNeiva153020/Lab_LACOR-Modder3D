import { useState } from 'react';
import { Download } from 'lucide-react';
import type { ControlMode } from '@lacor/physics-arena';
import type { SavedLap } from '@lacor/schema';
import { summarizeVersions, trackKeyOf } from '../sim/lapHistory.js';
import { LOST_ERROR, bestLap } from '../sim/trackLog.js';
import { useArenaStore } from '../store/useArenaStore.js';
import { useLabStore } from '../store/useLabStore.js';

type LapSamples = SavedLap['samples'];

const DRIVER: Record<ControlMode, string> = { firmware: 'Código', auto: 'Auto', manual: 'WASD' };
const number = (value: number, digits: number) => value.toFixed(digits).replace('.', ',');

const W = 240;
const H = 84;
const yOf = (error: number) => H / 2 + (error / LOST_ERROR) * (H / 2 - 3);
const pathOf = (samples: LapSamples) =>
  samples.map(([progress, error], i) => `${i ? 'L' : 'M'}${(progress * W).toFixed(1)} ${yOf(error).toFixed(1)}`).join('');

const errorAt = (samples: LapSamples, progress: number) =>
  samples.reduce((a, b) => (Math.abs(b[0] - progress) < Math.abs(a[0] - progress) ? b : a), samples[0])?.[1] ?? 0;
const describe = (error: number) =>
  Math.abs(error) >= LOST_ERROR
    ? 'perdeu a linha'
    : Math.abs(error) < 0.05
      ? 'no centro'
      : `${number(Math.abs(error), 1)} para a ${error < 0 ? 'esquerda' : 'direita'}`;

/** Voltas da pista atual guardadas no projeto: última contra a melhor e resultado de cada versão do código. */
export function LapPanel({ onExport, canExport }: { onExport: () => void; canExport: () => boolean }) {
  const track = useArenaStore((s) => trackKeyOf(s.config));
  const allLaps = useArenaStore((s) => s.laps);
  const codeVersions = useArenaStore((s) => s.codeVersions);
  const { clearLaps, keepCode } = useArenaStore.getState();
  const firmwareCode = useLabStore((s) => s.firmwareCode);
  const laps = allLaps.filter((l) => l.track === track);
  const versions = summarizeVersions({ laps: allLaps, codeVersions }, track);
  const fastest = Math.min(...versions.map((v) => v.bestSec ?? Infinity));
  const [cursor, setCursor] = useState<number | null>(null);
  const best = bestLap(laps);
  const last = laps.at(-1);
  if (!best || !last) return null;
  const compared = best === last ? [last] : [best, last];

  return (
    <section aria-label="Voltas" data-testid="lap-panel" className="rounded border border-line bg-input p-2.5 space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-[13px] font-medium text-ink">Voltas</h3>
        <button type="button" onClick={() => window.confirm('Apagar as voltas desta pista e as versões do código usadas só nela?') && clearLaps()} className="h-7 px-1.5 rounded text-ink-2 hover:text-ink hover:bg-raised">
          Limpar
        </button>
      </div>

      <figure>
        <figcaption className="text-ink-2 leading-snug">Distância do centro da linha ao longo da volta</figcaption>
        <div className="mt-1 flex gap-3 text-[11px] text-ink-2">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-accent" /> Última
          </span>
          {best !== last && (
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-ink-2" /> Melhor
            </span>
          )}
        </div>
        <div className="relative">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label={`Erro médio da última volta: ${number(last.rmsError, 2)}. Da melhor volta: ${number(best.rmsError, 2)}.`}
            className="mt-1 w-full block touch-none"
            onPointerMove={(e) => {
              const box = e.currentTarget.getBoundingClientRect();
              setCursor(Math.max(0, Math.min(1, (e.clientX - box.left) / box.width)));
            }}
            onPointerLeave={() => setCursor(null)}
          >
            <line x1={0} x2={W} y1={H / 2} y2={H / 2} stroke="var(--color-line)" />
            {compared.map((lap) => (
              <path
                key={lap === last ? 'last' : 'best'}
                d={pathOf(lap.samples)}
                fill="none"
                stroke={lap === last ? 'var(--color-accent)' : 'var(--color-ink-2)'}
                strokeWidth={lap === last ? 2 : 1.5}
                strokeLinejoin="round"
              />
            ))}
            {cursor !== null && (
              <line x1={cursor * W} x2={cursor * W} y1={0} y2={H} stroke="var(--color-ink-3)" strokeWidth={1} />
            )}
          </svg>
          <div className="flex justify-between text-[11px] text-ink-2">
            <span>Largada</span>
            <span>Chegada</span>
          </div>
        </div>
        <p className="min-h-8 text-[11px] text-ink-2 leading-snug tabular-nums">
          {cursor === null
            ? 'Em cima é esquerda; embaixo, direita. Passe o mouse para ler.'
            : `Em ${Math.round(cursor * 100)}% da volta: ${compared
                .map((lap) => `${lap === last ? 'última' : 'melhor'} ${describe(errorAt(lap.samples, cursor))}`)
                .join('; ')}.`}
        </p>
      </figure>

      <div className="max-h-40 overflow-y-auto">
        <table className="w-full text-[11px] tabular-nums">
          <thead className="text-ink-2 text-left">
            <tr>
              <th className="font-normal py-1" title="Tentativa e volta">Volta</th>
              <th className="font-normal">Quem dirige</th>
              <th className="font-normal text-right">Erro</th>
              <th className="font-normal text-right">Tempo</th>
            </tr>
          </thead>
          <tbody>
            {[...laps].reverse().map((lap, i) => (
              <tr key={laps.length - i} className="border-t border-line text-ink">
                <td className="py-1">
                  {lap.attempt}.{lap.lap}
                </td>
                <td>
                  {DRIVER[lap.driver]}
                  {lap.version ? ` v${lap.version}` : ''}
                </td>
                <td className="text-right">{number(lap.rmsError, 2)}</td>
                <td className={`text-right ${lap === best ? 'text-ok-ink font-semibold' : ''}`}>
                  {lap === best ? 'melhor ' : ''}
                  {number(lap.timeSec, 2)} s
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {versions.length > 0 && (
        <div data-testid="code-versions" className="space-y-1">
          <h4 className="text-[12px] font-medium text-ink">Versões do código</h4>
          <ul className="max-h-40 overflow-y-auto text-[11px] tabular-nums">
            {versions.map(({ version, laps: count, bestSec, meanSec }) => (
              <li key={version.number} className="flex items-center gap-2 border-t border-line py-1">
                <span className="flex-1 min-w-0 text-ink">
                  <span className="font-semibold">v{version.number}</span>{' '}
                  <span className={bestSec === fastest ? 'text-ok-ink' : ''}>{bestSec === null ? 'sem volta' : `melhor ${number(bestSec, 2)} s`}</span>
                  {meanSec !== null && (
                    <span className="block text-ink-2">
                      média {number(meanSec, 2)} s em {count} {count === 1 ? 'volta' : 'voltas'}
                    </span>
                  )}
                </span>
                {version.code === firmwareCode ? (
                  <span className="text-ink-2">em uso</span>
                ) : (
                  <button
                    type="button"
                    data-testid={`use-version-${version.number}`}
                    title="O código atual também fica guardado"
                    onClick={() => {
                      keepCode(firmwareCode);
                      useLabStore.getState().setFirmwareCode(version.code);
                    }}
                    className="h-7 px-2 rounded bg-raised hover:bg-raised/70 text-ink"
                  >
                    Usar
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        type="button"
        data-testid="lap-export"
        onClick={onExport}
        disabled={!canExport()}
        title={canExport() ? undefined : 'A telemetria completa vale para as voltas feitas agora'}
        className="disabled:opacity-50 w-full h-8 rounded bg-raised hover:bg-raised/70 text-ink flex items-center justify-center gap-1.5"
      >
        <Download className="w-3.5 h-3.5" />
        Baixar telemetria (CSV)
      </button>
    </section>
  );
}
