import { useMemo, useState } from 'react';
import { Check, Download, Search } from 'lucide-react';
import { LACOR_PRESETS } from '@lacor/catalog';
import { benchFor } from '../challenges/bench.js';
import { SCENES, SCENE_IDS } from '../challenges/scenes.js';
import { LEVELS, type Challenge } from '../challenges/types.js';
import type { SceneId } from '../challenges/places.js';
import { kitFor, shoppingCsv, type KitSource } from '../parts/kits.js';
import { usePartsStore } from '../parts/usePartsStore.js';
import { PROJECT_TEMPLATES } from '../project/templates.js';
import { useProjectStore } from '../project/useProjectStore.js';
import { useLabStore } from '../store/useLabStore.js';

const select = 'block h-9 w-full min-w-0 bg-input border border-line rounded px-2 text-[13px] text-ink';
const fromChallenge = (c: Challenge): KitSource => {
  const { parts, links } = benchFor(c, c.sensors.map((s) => ({ part: s.part, spot: s.spots[0] })));
  return { parts, wires: links.length };
};
const TEMPLATES = PROJECT_TEMPLATES.flatMap((t) => {
  const circuit = LACOR_PRESETS.find((p) => p.id === t.circuitId)?.circuit;
  return circuit ? [{ id: t.id, name: t.name, source: { parts: circuit.parts, wires: circuit.wires.length } }] : [];
});
const NOTHING = { parts: [], wires: [] };
type Group = 'aberto' | 'modelos' | SceneId;

/** O que cada projeto pede, o que a equipe já tem e o que falta comprar. */
export function KitPanel({ start, onFind }: { start?: string; onFind: (name: string) => void }) {
  const bench = useLabStore((s) => s.project.circuit);
  const away = useProjectStore((s) => s.homeOpen || !s.currentId);
  const { parts, wires } = away ? NOTHING : bench;
  const stock = usePartsStore((s) => s.stock);
  const [group, setGroup] = useState<Group>(SCENE_IDS.find((id) => id === start) ?? (parts.length ? 'aberto' : 'modelos'));
  const [chosen, setChosen] = useState('todos');
  const [teams, setTeams] = useState(1);
  const [onlyMissing, setOnlyMissing] = useState(false);

  const { title, sources } = useMemo((): { title: string; sources: KitSource[] } => {
    if (group === 'aberto') return { title: 'Projeto aberto', sources: [{ parts, wires: wires.length }] };
    if (group === 'modelos') {
      const list = TEMPLATES.filter((t) => chosen === 'todos' || t.id === chosen);
      return { title: chosen === 'todos' ? 'Todos os modelos prontos' : (list[0]?.name ?? ''), sources: list.map((t) => t.source) };
    }
    const { name, challenges } = SCENES[group];
    const list = challenges.filter((c) => chosen === 'todos' || c.level === chosen || c.id === chosen);
    const level = LEVELS[chosen as keyof typeof LEVELS];
    return { title: chosen === 'todos' ? `${name}: todos os projetos` : level ? `${name}: nível ${level.toLowerCase()}` : (list[0]?.title ?? ''), sources: list.map(fromChallenge) };
  }, [group, chosen, parts, wires]);
  const lines = useMemo(() => kitFor(sources, teams, stock), [sources, teams, stock]);
  const missing = lines.filter((l) => l.missing > 0);
  const shown = onlyMissing ? missing : lines;

  const download = () => {
    const url = URL.createObjectURL(new Blob([shoppingCsv(title, teams, lines)], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lista-de-compra-lacor.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <>
      <div className="px-4 py-3 border-b border-line space-y-3">
        <div className="grid sm:grid-cols-[1fr_1.6fr_auto] gap-2">
          <label className="text-[12px] text-ink-2">
            De onde
            <select
              data-testid="kit-group"
              value={group}
              onChange={(e) => {
                setGroup(e.target.value as Group);
                setChosen('todos');
              }}
              className={select}
            >
              {parts.length > 0 && <option value="aberto">Projeto aberto</option>}
              <option value="modelos">Modelos prontos</option>
              {SCENE_IDS.map((id) => (
                <option key={id} value={id}>
                  Projetos reais: {SCENES[id].name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-[12px] text-ink-2">
            Projeto
            <select data-testid="kit-project" value={chosen} disabled={group === 'aberto'} onChange={(e) => setChosen(e.target.value)} className={`${select} disabled:opacity-50`}>
              <option value="todos">{group === 'aberto' ? 'O que está na bancada' : 'Um kit que serve para todos'}</option>
              {group === 'modelos' &&
                TEMPLATES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              {group !== 'aberto' &&
                group !== 'modelos' &&
                Object.entries(LEVELS).map(([level, label]) => (
                  <optgroup key={level} label={label}>
                    <option value={level}>Todos do nível {label.toLowerCase()}</option>
                    {SCENES[group].challenges.filter((c) => c.level === level).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </optgroup>
                ))}
            </select>
          </label>
          <label className="text-[12px] text-ink-2">
            Equipes
            <input data-testid="kit-teams" type="number" min={1} max={60} value={teams} onChange={(e) => setTeams(Math.max(1, Math.min(60, Math.round(Number(e.target.value)) || 1)))} className={`${select} sm:w-20`} />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <p role="status" data-testid="kit-summary" className="text-[14px] text-ink mr-auto">
            {missing.length === 0 ? 'Kit completo: dá para montar hoje.' : `Você tem ${lines.length - missing.length} de ${lines.length} itens. ${missing.length === 1 ? 'Falta 1.' : `Faltam ${missing.length}.`}`}
          </p>
          <label className="h-9 flex items-center gap-2 text-[13px] text-ink-2">
            <input type="checkbox" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} className="w-4 h-4 accent-[var(--color-accent-solid)]" />
            Só o que falta
          </label>
          <button type="button" disabled={missing.length === 0} onClick={download} className="h-9 px-3 rounded text-[13px] bg-accent-solid text-white font-medium hover:opacity-90 disabled:opacity-40 inline-flex items-center gap-1.5">
            <Download className="w-4 h-4" /> Baixar lista de compra
          </button>
        </div>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto">
        <table className="w-full text-[14px]" data-testid="kit-lines">
          <thead className="sticky top-0 bg-panel text-[12px] text-ink-3">
            <tr className="border-b border-line">
              <th className="text-left font-normal px-4 py-2">Peça</th>
              <th className="text-right font-normal px-2 w-16">Precisa</th>
              <th className="text-right font-normal px-2 w-14">Tem</th>
              <th className="text-right font-normal pl-2 pr-4 w-24">Falta</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((l) => (
              <tr key={l.id} className="border-b border-line">
                <td className="px-4 py-2">
                  {l.find ? (
                    <button type="button" title="Contar no inventário" onClick={() => onFind(l.find)} className="text-left font-medium hover:text-accent-ink inline-flex items-center gap-1.5">
                      {l.name} <Search className="w-3.5 h-3.5 text-ink-3 shrink-0" />
                    </button>
                  ) : (
                    <span className="font-medium">{l.name}</span>
                  )}
                  {l.detail && <span className="block text-[12px] text-ink-2">{l.detail}</span>}
                </td>
                <td className="text-right px-2 tabular-nums">{l.need}</td>
                <td className="text-right px-2 tabular-nums text-ink-2">
                  {l.find ? (
                    l.have
                  ) : (
                    <input
                      inputMode="numeric"
                      aria-label={`Quantidade de ${l.name}`}
                      value={l.have}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '');
                        usePartsStore.getState().setStock(l.id, digits ? Number(digits) : null);
                      }}
                      className="w-11 h-7 bg-input border border-line rounded text-center text-ink"
                    />
                  )}
                </td>
                <td className="text-right pl-2 pr-4 tabular-nums">{l.missing ? <span className="font-semibold text-warn-ink">{l.missing}</span> : <Check aria-label="Completo" className="w-4 h-4 text-ok-ink inline" />}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="px-4 py-3 text-[12px] leading-snug text-ink-2">Um projeto por vez em cada equipe: as peças voltam para a caixa e servem para o próximo. Toque na lupa para anotar quantas vocês têm.</p>
      </div>
    </>
  );
}
