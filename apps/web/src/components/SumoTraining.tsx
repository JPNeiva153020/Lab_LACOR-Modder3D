import { useEffect, useRef, useState } from 'react';
import type { DuelRobot } from '@lacor/schema';
import { packSumoRobot } from '../sim/duelRobot.js';
import { HOUSE_ROBOTS } from '../sumo/robots.js';
import { trainAll } from '../sumo/trainAll.js';
import { trainingTip, type MatchResult } from '../sumo/training.js';

const PLAIN = 'min-h-9 px-3 rounded bg-raised hover:bg-raised/70 disabled:opacity-60';
const HOUSE = HOUSE_ROBOTS.map((r) => ({ id: r.id, robot: packSumoRobot(r) }));
/** A mesma máquina com o mesmo programa: lutar contra a própria cópia não ensina nada. */
const rivalsOf = (mine: DuelRobot) => HOUSE.filter(({ robot }) => robot.flash !== mine.flash || JSON.stringify(robot.build) !== JSON.stringify(mine.build));
/** Sempre a mesma: assim a diferença entre dois testes vem do robô, não do sorteio. */
const SEED = 2026;

interface Props {
  robotId: string;
  load: (id: string) => Promise<DuelRobot>;
}

/** O robô do lado azul contra todos os da casa, sem parar para assistir. */
export function SumoTraining({ robotId, load }: Props) {
  const [run, setRun] = useState<{ robotId: string; name: string; rivals: typeof HOUSE; results: (MatchResult | undefined)[]; busy: boolean } | null>(null);
  const [before, setBefore] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const stop = useRef<AbortController | null>(null);
  useEffect(() => () => stop.current?.abort(), []);

  const start = async () => {
    const control = new AbortController();
    stop.current = control;
    setError(null);
    if (run && complete) {
      setBefore({ ...before, [run.robotId]: wins });
    }
    try {
      const mine = await load(robotId);
      const rivals = rivalsOf(mine);
      const results: (MatchResult | undefined)[] = rivals.map(() => undefined);
      const show = (busy: boolean) => setRun({ robotId, name: mine.name, rivals, results: [...results], busy });
      show(true);
      await trainAll(mine, rivals.map((r) => r.robot), SEED, control.signal, (i, result) => {
        results[i] = result;
        show(true);
      });
      show(false);
    } catch (err) {
      const asked = control.signal.aborted;
      control.abort();
      if (asked) return setRun((r) => r && { ...r, busy: false });
      setRun(null);
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const wins = run?.results.filter((r) => r?.winner === 'a').length ?? 0;
  const last = run ? before[run.robotId] : undefined;
  const complete = run !== null && !run.busy && run.results.every(Boolean);
  const tip = run && complete ? trainingTip(run.results.flatMap((r) => r ?? [])) : null;
  return (
    <section className="p-4 rounded-md bg-panel space-y-3" data-testid="sumo-training">
      <h3 className="font-medium">Treino contra os robôs da casa</h3>
      <p className="text-ink-2">O robô azul enfrenta todos, pelo programa, sem você precisar assistir. Mude uma peça e teste de novo para comparar.</p>
      <button type="button" data-testid="sumo-train" className={PLAIN} onClick={() => (run?.busy ? stop.current?.abort() : void start())}>
        {run?.busy ? 'Parar treino' : 'Treinar'}
      </button>
      {error && (
        <p role="alert" className="text-warn-ink">
          {error}
        </p>
      )}
      {run && (
        <>
          <table className="w-full max-w-md">
            <caption className="text-left pb-1">{run.name}</caption>
            <thead className="sr-only">
              <tr>
                <th>Adversário</th>
                <th>Placar</th>
                <th>Resultado</th>
              </tr>
            </thead>
            <tbody>
              {run.rivals.map(({ id, robot }, i) => {
                const r = run.results[i];
                return (
                  <tr key={id} className="border-t border-line">
                    <td className="py-1.5">{robot.name}</td>
                    <td className="py-1.5 text-right tabular-nums">{r ? `${r.won} × ${r.lost}` : ''}</td>
                    <td className="py-1.5 pl-4 w-28 text-ink-2">
                      {r ? (r.winner ? { a: 'Venceu', b: 'Perdeu', draw: 'Empatou' }[r.winner] : 'Sem decisão') : run.busy ? 'Lutando…' : '–'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {complete && (
            <p role="status" data-testid="sumo-train-total">
              Venceu {wins} de {run.rivals.length}
              {last === undefined ? '.' : last === wins ? ', igual ao treino anterior.' : `. No treino anterior foram ${last}.`} {tip}
            </p>
          )}
        </>
      )}
    </section>
  );
}
