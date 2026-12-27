import { useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { sumoSpec, type DuelSide } from '@lacor/physics-arena';
import { LEAGUE_MAX, LEAGUE_MIN, type CupScore, type DuelRobot, type League } from '@lacor/schema';
import { DUEL_COLORS } from '../sumo/colors.js';
import { shareable, type SumoControl } from '../sumo/controls.js';
import { readLeague, writeLeague } from '../sumo/cupStore.js';
import { ALL_MAX, leagueChampions, leagueMatches, leagueTable, nextMatch, roundName, withLeagueScore } from '../sumo/league.js';
import { runMatches } from '../sumo/trainAll.js';
import { ControlSelect } from './ControlSelect.js';
import { DuelFight } from './DuelFight.js';
import { PhoneLink } from './PhoneLink.js';

const PLAIN = 'min-h-9 px-3 rounded bg-raised hover:bg-raised/70 disabled:opacity-60';
const PRIMARY = 'min-h-9 px-4 rounded bg-accent-solid text-white font-medium disabled:opacity-60';
const KINDS = [
  { id: 'all', name: 'Todos contra todos', hint: `Cada um luta com todos. Vence quem somar mais pontos. Até ${ALL_MAX} pessoas.` },
  { id: 'knockout', name: 'Mata-mata', hint: `Quem perde sai, até a final. Até ${LEAGUE_MAX} pessoas.` },
] as const;

interface Props {
  first: string;
  load: (id: string) => Promise<DuelRobot>;
  picker: (value: string, onChange: (id: string) => void) => ReactNode;
}
interface Bout {
  id: number;
  robots: Record<DuelSide, DuelRobot>;
  names: Record<DuelSide, string>;
  seed: number;
}
type Entrant = League['entrants'][number];

const massOf = (r: DuelRobot) => sumoSpec(r.build, r.project?.massGrams).massG;

/** Torneio entre pessoas, uma luta por vez nesta tela. */
export function SumoLeague({ first, load, picker }: Props) {
  const [league, setLeague] = useState<League | null>(readLeague);
  const [kind, setKind] = useState<League['kind']>('all');
  const [entrants, setEntrants] = useState<Entrant[]>([]);
  const [name, setName] = useState('');
  const [robotId, setRobotId] = useState(first);
  const [controls, setControls] = useState<Record<DuelSide, SumoControl>>({ a: 'program', b: 'program' });
  const [bout, setBout] = useState<Bout | null>(null);
  const [done, setDone] = useState<CupScore | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [saved, setSaved] = useState(true);

  const keep = (next: League | null) => {
    setSaved(writeLeague(next));
    setLeague(next);
  };
  const attempt = async (task: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await task();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };
  const alerts = (
    <>
      {error && (
        <p role="alert" className="text-warn-ink">
          {error}
        </p>
      )}
      {!saved && (
        <p role="alert" className="text-warn-ink">
          O navegador não deixou guardar o torneio. Ele some quando esta página fechar.
        </p>
      )}
    </>
  );

  if (!league) {
    const max = kind === 'all' ? ALL_MAX : LEAGUE_MAX;
    const typed = name.trim();
    const repeated = entrants.some((e) => e.name.toLowerCase() === typed.toLowerCase());
    return (
      <div className="w-full max-w-[960px] mx-auto p-4 sm:p-6 space-y-5" data-testid="league-start">
        <p className="text-ink-2 max-w-[70ch]">
          Para a turma ou os amigos, neste computador. Cada pessoa entra com um robô e pode lutar pelo programa, pelo teclado ou com o próprio celular na mão.
        </p>
        <fieldset>
          <legend className="mb-2 font-medium">Formato</legend>
          <div className="grid sm:grid-cols-2 gap-2">
            {KINDS.map((k) => (
              <button
                key={k.id}
                type="button"
                data-testid={`league-kind-${k.id}`}
                aria-pressed={kind === k.id}
                onClick={() => setKind(k.id)}
                className={`p-3 text-left rounded-md border ${kind === k.id ? 'border-accent bg-accent/15' : 'border-line bg-panel hover:bg-raised'}`}
              >
                <span className="block font-medium">{k.name}</span>
                <span className="block text-ink-2">{k.hint}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <form
          className="grid sm:grid-cols-[1fr_1fr_auto] gap-3 items-end"
          onSubmit={(e) => {
            e.preventDefault();
            void attempt(async () => {
              // Robô que não passa na inspeção não entra
              const robot = await load(robotId);
              setEntrants([...entrants, { name: typed, robotId, robot: robot.name }]);
              setName('');
            });
          }}
        >
          <label className="block space-y-1">
            <span>Nome de quem compete</span>
            <input
              value={name}
              maxLength={40}
              autoComplete="off"
              data-testid="league-name"
              onChange={(e) => setName(e.target.value)}
              className="w-full h-9 px-2.5 rounded bg-input border border-line text-[13px]"
            />
          </label>
          {picker(robotId, setRobotId)}
          <button type="submit" data-testid="league-add" disabled={busy || !typed || repeated || entrants.length >= max} className={PLAIN}>
            Incluir
          </button>
        </form>
        {repeated && <p className="text-warn-ink">Já há alguém com este nome.</p>}
        <section aria-label="Competidores">
          <h3 className="mb-1 font-medium">
            Competidores: {entrants.length} de até {max}
          </h3>
          {entrants.length === 0 && <p className="text-ink-2">Inclua pelo menos {LEAGUE_MIN}.</p>}
          <ul>
            {entrants.map((e) => (
              <li key={e.name} className="flex items-center gap-2 border-t border-line first:border-t-0">
                <span className="flex-1 min-w-0 truncate py-2">{e.name}</span>
                <span className="min-w-0 truncate text-ink-2">{e.robot}</span>
                <button type="button" aria-label={`Tirar ${e.name}`} className="w-9 h-9 grid place-items-center rounded hover:bg-raised" onClick={() => setEntrants(entrants.filter((x) => x !== e))}>
                  <X className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        </section>
        {alerts}
        <button
          type="button"
          data-testid="league-new"
          disabled={entrants.length < LEAGUE_MIN || entrants.length > max}
          className={PRIMARY}
          onClick={() => keep({ v: 1, kind, seed: crypto.getRandomValues(new Uint32Array(1))[0] >>> 1, entrants, scores: [] })}
        >
          Sortear e começar
        </button>
        {entrants.length > max && <p className="text-warn-ink">Todos contra todos vai até {ALL_MAX} pessoas. Escolha o mata-mata.</p>}
      </div>
    );
  }

  const nameOf = (who: number | null) => (who === null ? 'A definir' : league.entrants[who].name);
  const next = nextMatch(league);
  const matches = leagueMatches(league);
  const champions = leagueChampions(league);
  const record = (b: Bout, score: CupScore) => keep(withLeagueScore(league, b.id, score, massOf(b.robots.b) < massOf(b.robots.a) ? 'b' : 'a'));
  const prepare = async (): Promise<Bout | null> => {
    if (!next || next.a === null || next.b === null) return null;
    const robots = { a: await load(league.entrants[next.a].robotId), b: await load(league.entrants[next.b].robotId) };
    return { id: next.id, robots, names: { a: nameOf(next.a), b: nameOf(next.b) }, seed: (Math.imul(league.seed ^ 0x51ed270b, 31) + next.id * 977) >>> 1 };
  };

  if (bout) {
    const winner = (done && league.scores[bout.id]?.winner) ?? done?.winner;
    return (
      <>
        <DuelFight
          key={bout.id}
          robots={bout.robots}
          names={bout.names}
          seed={bout.seed}
          controls={controls}
          onDone={(w, score) => {
            record(bout, { ...score, winner: w });
            setDone({ ...score, winner: w });
          }}
        />
        {done && winner && (
          <div className="p-4 border-t border-line flex flex-wrap items-center gap-3 shrink-0">
            <p role="status" className="mr-auto text-[14px] font-medium">
              {winner === 'draw' ? 'Empate' : `${bout.names[winner]} venceu`}
              {done.winner === 'draw' && winner !== 'draw' && ' no desempate'}
            </p>
            <button
              type="button"
              data-testid="league-back"
              className={PRIMARY}
              onClick={() => {
                setBout(null);
                setDone(null);
              }}
            >
              Voltar ao torneio
            </button>
          </div>
        )}
      </>
    );
  }

  const rounds = [...new Set(matches.map((m) => m.round))];
  return (
    <div className="w-full max-w-[1080px] mx-auto p-4 sm:p-6 space-y-6" data-testid="league">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h3 className="text-[18px] font-semibold">{champions ? 'Torneio encerrado' : next && roundName(league, next.round)}</h3>
        <span className="text-ink-2">{KINDS.find((k) => k.id === league.kind)?.name}</span>
        <button
          type="button"
          className={`${PLAIN} ml-auto`}
          onBlur={() => setLeaving(false)}
          onClick={() => {
            if (!champions && !leaving) return setLeaving(true);
            setLeaving(false);
            setEntrants(league.entrants);
            setKind(league.kind);
            keep(null);
          }}
        >
          {champions ? 'Novo torneio' : leaving ? 'Encerrar de vez' : 'Encerrar torneio'}
        </button>
      </div>
      {alerts}
      {champions && (
        <p role="status" className="text-[15px]" data-testid="league-champion">
          {champions.length === 1 ? `${nameOf(champions[0])} venceu o torneio.` : `Título dividido: ${champions.map(nameOf).join(', ')}.`}
        </p>
      )}
      {next && (
        <section aria-label="Próxima luta" className="p-4 rounded-md bg-panel space-y-4">
          <div className="grid sm:grid-cols-2 gap-x-6 gap-y-4">
            {(['a', 'b'] as const).map((side) => (
              <div key={side} className="space-y-2">
                <p className="flex items-center gap-2 text-[16px] font-medium">
                  <i className="w-3 h-3 rounded-full" style={{ background: DUEL_COLORS[side] }} />
                  {nameOf(next[side])}
                </p>
                <ControlSelect
                  label="Quem comanda"
                  value={controls[side]}
                  testId={`league-control-${side}`}
                  onChange={(c) => {
                    const rival = side === 'a' ? 'b' : 'a';
                    setControls({ ...controls, [side]: c, ...(!shareable(c) && controls[rival] === c ? { [rival]: 'program' } : {}) });
                  }}
                />
              </div>
            ))}
          </div>
          <PhoneLink sides={(['a', 'b'] as const).filter((s) => controls[s] === 'phone')} names={{ a: nameOf(next.a), b: nameOf(next.b) }} />
          <div className="flex flex-wrap gap-2">
            <button type="button" data-testid="league-fight" disabled={busy} className={PRIMARY} onClick={() => void attempt(async () => setBout(await prepare()))}>
              Lutar
            </button>
            {controls.a === 'program' && controls.b === 'program' && (
              <button
                type="button"
                data-testid="league-skip"
                disabled={busy}
                className={PLAIN}
                onClick={() =>
                  void attempt(async () => {
                    const b = await prepare();
                    if (!b) return;
                    await runMatches([{ mine: b.robots.a, rival: b.robots.b, seed: b.seed }], new AbortController().signal, (_, r) =>
                      record(b, { a: r.won, b: r.lost, winner: r.winner ?? 'draw' }),
                    );
                  })
                }
              >
                {busy ? 'Lutando…' : 'Ver só o resultado'}
              </button>
            )}
          </div>
        </section>
      )}
      {league.kind === 'all' && (
        <section aria-label="Tabela" className="overflow-x-auto">
          <table className="w-full max-w-xl" data-testid="league-table">
            <caption className="text-left pb-1 font-medium">Tabela</caption>
            <thead className="text-[12px] text-ink-2">
              <tr>
                {['Competidor', 'Pontos', 'Lutas', 'Saldo'].map((h, i) => (
                  <th key={h} scope="col" className={`font-normal pb-1 ${i ? 'text-right w-16' : 'text-left'}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {leagueTable(league).map((r) => (
                <tr key={r.who} className="border-t border-line">
                  <td className="py-1.5">{nameOf(r.who)}</td>
                  <td className="text-right tabular-nums">{r.points}</td>
                  <td className="text-right tabular-nums">{r.fights}</td>
                  <td className="text-right tabular-nums">{r.balance > 0 ? `+${r.balance}` : r.balance}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-[12px] text-ink-2">Vitória vale 3 pontos e empate 1. O saldo é o de rodadas.</p>
        </section>
      )}
      <section aria-label="Lutas">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4">
          {rounds.map((r) => (
            <div key={r}>
              <h4 className="mb-1 text-ink-2">{roundName(league, r)}</h4>
              <ol>
                {matches
                  .filter((m) => m.round === r)
                  .map((m) => {
                    const s = league.scores[m.id];
                    return (
                      <li key={m.id} className="py-1.5 border-t border-line">
                        {(['a', 'b'] as const).map((side) => (
                          <p key={side} className={`flex gap-2 ${s?.winner === side ? 'font-medium' : s ? 'text-ink-2' : ''}`}>
                            <span className="truncate">{nameOf(m[side])}</span>
                            <span className="ml-auto tabular-nums">{s?.[side]}</span>
                          </p>
                        ))}
                      </li>
                    );
                  })}
              </ol>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
