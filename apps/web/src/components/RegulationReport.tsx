import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { HAND_CHECKS, checkRobot, limitsOf, partList, type Limits } from '../project/regulation.js';
import { useProjectStore } from '../project/useProjectStore.js';
import { useAssemblyStore } from '../store/useAssemblyStore.js';
import { useLabStore } from '../store/useLabStore.js';

const STORAGE_KEY = 'lacor_modder3d_inspection_v1';
interface Saved {
  team: string;
  event: string;
  limits: Record<string, Limits>;
}

function load(): Saved {
  const empty: Saved = { team: '', event: '', limits: {} };
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<Saved>;
    const text = (v: unknown) => (typeof v === 'string' ? v.slice(0, 80) : '');
    const limits: Record<string, Limits> = {};
    for (const [id, value] of Object.entries(raw.limits ?? {})) {
      const field = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null);
      limits[id] = { width: field(value.width), depth: field(value.depth), height: field(value.height), mass: field(value.mass) };
    }
    return { team: text(raw.team), event: text(raw.event), limits };
  } catch {
    return empty;
  }
}

const FIELDS: Array<[keyof Limits, string]> = [
  ['width', 'Largura (mm)'],
  ['depth', 'Comprimento (mm)'],
  ['height', 'Altura (mm)'],
  ['mass', 'Peso (g)'],
];

/** Folha para levar à inspeção: medidas do robô 3D contra os limites da prova. */
export function RegulationReport({ onClose }: { onClose: () => void }) {
  const { doc, analysis } = useAssemblyStore();
  const critical = useLabStore((s) => s.ercReport.summary.critical);
  const project = useProjectStore((s) => s.currentName);
  const [saved, setSaved] = useState(load);
  const limits = saved.limits[doc.gaugeId] ?? limitsOf(analysis);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    rootRef.current?.focus();
    return () => before?.focus?.();
  }, []);

  const save = (patch: Partial<Saved>) => {
    const next = { ...saved, ...patch };
    setSaved(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Sem localStorage, os campos valem só até fechar.
    }
  };

  const checks = checkRobot(analysis, limits, critical);
  const failed = checks.filter((c) => !c.ok).length;
  const input = 'w-full h-8 bg-input border border-line rounded px-2 text-ink select-text';

  return createPortal(
    <div className="report-layer fixed inset-0 z-50 bg-black/60 grid place-items-center p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={rootRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Relatório para a inspeção"
        data-testid="regulation-report"
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Escape') onClose();
        }}
        className="report-box w-full max-w-[860px] max-h-full overflow-hidden bg-panel border border-line rounded-lg flex text-[12px] text-ink focus:outline-none"
      >
        <div className="no-print w-[220px] shrink-0 p-3 space-y-3 border-r border-line overflow-y-auto">
          <label className="block space-y-1">
            <span className="text-ink-2">Equipe</span>
            <input value={saved.team} maxLength={80} onChange={(e) => save({ team: e.target.value })} className={input} />
          </label>
          <label className="block space-y-1">
            <span className="text-ink-2">Evento</span>
            <input value={saved.event} maxLength={80} onChange={(e) => save({ event: e.target.value })} className={input} />
          </label>
          <p className="text-ink-2 leading-snug">Limites da prova. Eles mudam a cada edição: confira no regulamento. Vazio é sem limite.</p>
          {FIELDS.map(([key, label]) => (
            <label key={key} className="block space-y-1">
              <span className="text-ink-2">{label}</span>
              <input
                type="number"
                min={1}
                data-testid={`limit-${key}`}
                value={limits[key] ?? ''}
                onChange={(e) => {
                  const value = Number(e.target.value);
                  save({ limits: { ...saved.limits, [doc.gaugeId]: { ...limits, [key]: value > 0 ? value : null } } });
                }}
                className={input}
              />
            </label>
          ))}
          <button type="button" data-testid="report-print" onClick={() => window.print()} className="w-full min-h-9 rounded font-medium text-white bg-accent-solid hover:bg-accent-solid/85">
            Imprimir ou salvar em PDF
          </button>
          <button type="button" onClick={onClose} className="w-full min-h-8 rounded bg-raised text-ink">
            Fechar
          </button>
        </div>

        <article className="report-page flex-1 min-w-0 overflow-y-auto bg-white text-black p-6 space-y-4 select-text">
          <header>
            <h2 className="text-[18px] font-semibold">{project || doc.name}</h2>
            <p>
              Equipe: {saved.team || '________________'} · Evento: {saved.event || '________________'} · Data: {new Date().toLocaleDateString('pt-BR')}
            </p>
          </header>
          <p className="text-[14px] font-medium" data-testid="report-result">
            {failed === 0 ? 'Dentro dos limites informados.' : `${failed} ${failed === 1 ? 'item precisa' : 'itens precisam'} de ajuste.`}
          </p>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-black">
                <th className="py-1">Item</th>
                <th>No projeto</th>
                <th>Limite</th>
                <th>Resultado</th>
                <th>Medido no dia</th>
              </tr>
            </thead>
            <tbody>
              {checks.map((c) => (
                <tr key={c.label} className="border-b border-neutral-300">
                  <td className="py-1.5">{c.label}</td>
                  <td>{c.measured}</td>
                  <td>{c.limit}</td>
                  <td className={c.ok ? '' : 'font-bold'}>{c.ok ? 'Certo' : 'Ajustar'}</td>
                  <td>________</td>
                </tr>
              ))}
            </tbody>
          </table>
          <section>
            <h3 className="font-semibold">Conferir à mão</h3>
            <ul>
              {HAND_CHECKS.map((text) => (
                <li key={text}>☐ {text}</li>
              ))}
            </ul>
          </section>
          <section>
            <h3 className="font-semibold">Peças do robô</h3>
            <table className="w-full text-left">
              <tbody>
                {partList(doc.parts).map((p) => (
                  <tr key={p.name} className="border-b border-neutral-300">
                    <td className="py-1">{p.name}</td>
                    <td className="w-12">{p.count}×</td>
                    <td className="w-20 text-right">{Number(p.grams.toFixed(1)).toLocaleString('pt-BR')} g</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <p>Medidas calculadas no modelo 3D. Quem decide é a inspeção do evento.</p>
          <p className="pt-6">Responsável: ______________________________</p>
        </article>
      </div>
    </div>,
    document.body,
  );
}
