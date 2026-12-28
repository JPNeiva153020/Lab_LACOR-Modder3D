import { useState } from 'react';
import { BookOpen, Check, ChevronDown, ChevronUp, Lightbulb, MapPin, Play } from 'lucide-react';
import { benchFor, isLinked } from '../challenges/bench.js';
import { useOf } from '../challenges/parts.js';
import { spotOf } from '../challenges/places.js';
import { useChallengeProgress } from '../challenges/progress.js';
import { findChallenge, sceneOf, SCENES } from '../challenges/scenes.js';
import { useProjectStore } from '../project/useProjectStore.js';
import { useLabStore } from '../store/useLabStore.js';
import { useUiStore } from '../store/useUiStore.js';
import { readPicks } from './ChallengeStage.js';

/** Guia do projeto de cenário, ao lado da bancada. */
export function ChallengePanel() {
  const current = useProjectStore((s) => s.currentChallenge);
  const challenge = findChallenge(current?.id);
  const picks = challenge ? readPicks(challenge, current?.picks) : null;
  const parts = useLabStore((s) => s.project.circuit.parts);
  const netlist = useLabStore((s) => s.ercReport.netlist);
  const finished = useChallengeProgress((s) => s.done.includes(challenge?.id ?? ''));
  const [open, setOpen] = useState(true);
  const [hints, setHints] = useState(0);
  const [showWires, setShowWires] = useState(false);
  if (!challenge || !picks) return null;

  const { links } = benchFor(challenge, picks);
  const { setStage, openLesson, setHomeArea } = useUiStore.getState();
  const ready = links.map((l) => isLinked(l, parts, netlist.pinToNetId));
  const count = ready.filter(Boolean).length;

  return (
    <section aria-label="Projeto" data-testid="challenge-panel" className="w-full min-h-0 flex-1 overflow-y-auto bg-panel border-l border-b border-line text-[12px]">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="w-full min-h-10 px-3 py-2 flex items-center gap-2 text-left hover:bg-raised">
        <span className="flex-1 text-[13px] font-medium">{challenge.title}</span>
        {finished && <Check aria-label="Concluído" className="w-4 h-4 text-ok-ink" />}
        {open ? <ChevronUp className="w-4 h-4 text-ink-2" /> : <ChevronDown className="w-4 h-4 text-ink-2" />}
      </button>
      {open && (
        <div className="px-3 pb-3">
          <p className="leading-snug text-ink-2">{challenge.goal}</p>
          <button type="button" data-testid="challenge-try" onClick={() => setStage({ challengeId: challenge.id, mode: 'test' })} className="mt-3 w-full min-h-10 px-3 rounded-md bg-accent-solid hover:bg-accent-solid/85 text-white text-[13px] font-medium flex items-center justify-center gap-2">
            <Play className="w-4 h-4" />
            Testar {SCENES[sceneOf(challenge)].at}
          </button>

          <ul className="mt-3 space-y-1">
            {picks.map((p, i) => (
              <li key={i} className="flex items-start gap-1.5 leading-snug">
                <MapPin className="mt-px w-3.5 h-3.5 shrink-0 text-ink-2" />
                {useOf(p.part).label}: {spotOf(p.spot).name}
              </li>
            ))}
          </ul>
          <button type="button" data-testid="challenge-replan" onClick={() => setStage({ challengeId: challenge.id, mode: 'plan' })} className="mt-1 h-8 -ml-1.5 px-1.5 rounded text-accent-ink hover:bg-raised">
            Trocar a peça ou o lugar
          </button>

          <h3 className="mt-3 text-[13px] font-medium">
            Ligações <span className="font-normal text-ink-2">({count} de {links.length} fios)</span>
          </h3>
          {showWires ? (
            <table className="mt-1 w-full">
              <thead className="sr-only">
                <tr>
                  <th>Peça e pino</th>
                  <th>Vai em</th>
                </tr>
              </thead>
              <tbody>
                {links.map((l, i) => (
                  <tr key={`${l.from.join()}${l.to}`} className="border-t border-line align-top">
                    <td className="py-1 pr-2">
                      <span className="inline-block w-2 h-2 mr-1.5 rounded-full" style={{ background: l.color }} />
                      {l.part} · <span className="font-mono-tech">{l.pin}</span>
                    </td>
                    <td className="py-1 text-right whitespace-nowrap">
                      {l.to}
                      {ready[i] ? <Check aria-label="ligado" className="inline ml-1 w-3.5 h-3.5 text-ok-ink" /> : <span className="inline-block w-[18px]" />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <button type="button" data-testid="challenge-wires" onClick={() => setShowWires(true)} className="mt-1 h-8 -ml-1.5 px-1.5 rounded text-accent-ink hover:bg-raised">
              Ver onde vai cada fio
            </button>
          )}

          <h3 className="mt-3 text-[13px] font-medium">Dicas</h3>
          <ol className="mt-1 space-y-1.5 leading-snug text-ink-2">
            {challenge.hints.slice(0, hints).map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ol>
          {hints < challenge.hints.length && (
            <button type="button" data-testid="challenge-hint" onClick={() => setHints(hints + 1)} className="mt-1 h-8 -ml-1.5 px-1.5 rounded flex items-center gap-1 text-accent-ink hover:bg-raised">
              <Lightbulb className="w-3.5 h-3.5" />
              {hints === 0 ? 'Quero uma dica' : 'Outra dica'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              openLesson(`projeto:${challenge.id}`);
              setHomeArea('learn');
              void useProjectStore.getState().openHome();
            }}
            className="h-8 -ml-1.5 px-1.5 rounded flex items-center gap-1 text-accent-ink hover:bg-raised"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Aula deste projeto
          </button>
        </div>
      )}
    </section>
  );
}
