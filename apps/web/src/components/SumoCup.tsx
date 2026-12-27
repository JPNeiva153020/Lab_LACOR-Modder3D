import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { SUMO_MOTORS, sumoSpec, type DuelSide } from '@lacor/physics-arena';
import type { Cup, CupScore, DuelRobot } from '@lacor/schema';
import { packSumoRobot } from '../sim/duelRobot.js';
import type { SumoControl } from '../sumo/controls.js';
import { ControlSelect } from './ControlSelect.js';
import {
  CUP_ROUNDS,
  CUP_SIZE,
  GROUP_ROUNDS,
  campaign,
  cupChampion,
  cupMatches,
  cupRivals,
  cupRound,
  matchSeed,
  myMatch,
  newCup,
  standings,
  withScore,
} from '../sumo/cup.js';
import { addTrophy, readCup, readTrophies, writeCup } from '../sumo/cupStore.js';
import { LEVELS, LEVEL_TEXT, type SumoLevel } from '../sumo/robots.js';
import { runMatches } from '../sumo/trainAll.js';
import { DUEL_COLORS } from '../sumo/colors.js';
import { DuelFight } from './DuelFight.js';
import { PhoneLink } from './PhoneLink.js';
import { SumoPreview } from './SumoPreview.js';

const PLAIN = 'min-h-9 px-3 rounded bg-raised hover:bg-raised/70 disabled:opacity-60';
const PRIMARY = 'min-h-9 px-4 rounded bg-accent-solid text-white font-medium disabled:opacity-60';
/** Durante a luta as outras rodam devagar, para não tirar fluidez de quem está pilotando. */
const lanesWhileFighting = () => ((navigator.hardwareConcurrency || 2) >= 8 ? 2 : 1);

interface Props {
  robotId: string;
  /** Escolha do robô, igual à da luta livre. */
  picker: ReactNode;
  load: (id: string) => Promise<DuelRobot>;
  onEdit: (() => void) | null;
}

interface Bout {
  round: number;
  index: number;
  robots: Record<DuelSide, DuelRobot>;
  names: Record<DuelSide, string>;
  seed: number;
}

const massOf = (r: DuelRobot) => sumoSpec(r.build, r.project?.massGrams).massG;
const lighterOf = (a: DuelRobot, b: DuelRobot): DuelSide => (massOf(b) < massOf(a) ? 'b' : 'a');

/** Campeonato: a pessoa e 31 robôs, dos grupos à final. As outras lutas acontecem de verdade, fora da tela. */
export function SumoCup({ robotId, picker, load, onEdit }: Props) {
  const [cup, setCup] = useState<Cup | null>(readCup);
  const [level, setLevel] = useState<SumoLevel>('medio');
  const [control, setControl] = useState<SumoControl>('program');
  const controls = useMemo<Record<DuelSide, SumoControl>>(() => ({ a: control, b: 'program' }), [control]);
  const [bout, setBout] = useState<Bout | null>(null);
  const [done, setDone] = useState<CupScore | null>(null);
  /** A pessoa saiu e pediu para ver como o campeonato termina. */
  const [watching, setWatching] = useState(false);
  const [saved, setSaved] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const live = useRef(cup);
  const robotName = useRef('Seu robô');

  const keep = useCallback((next: Cup | null) => {
    if (next && live.current && cupChampion(next) !== null && cupChampion(live.current) === null) {
      const done = campaign(next, robotName.current, Date.now());
      if (done) addTrophy(done);
    }
    live.current = next;
    setSaved(writeCup(next));
    setCup(next);
  }, []);
  const [mineName, setMineName] = useState('Seu robô');
  robotName.current = mineName;
  useEffect(() => {
    let alive = true;
    load(robotId).then(
      (r) => alive && setMineName(r.name),
      () => alive && setMineName('Seu robô'),
    );
    return () => {
      alive = false;
    };
  }, [robotId, load]);

  const rivals = useMemo(() => (cup ? cupRivals(cup) : []), [cup?.seed, cup?.level]);
  const packed = useRef(new Map<number, DuelRobot>());
  useEffect(() => packed.current.clear(), [rivals]);
  const rival = useCallback(
    (who: number): DuelRobot => {
      const known = packed.current.get(who) ?? packSumoRobot(rivals[who - 1]);
      packed.current.set(who, known);
      return known;
    },
    [rivals],
  );
  const nameOf = (who: number) => (who === 0 ? mineName : (rivals[who - 1]?.name ?? '–'));

  const round = cup ? cupRound(cup) : 0;
  const matches = cup ? cupMatches(cup, round) : null;
  const mine = cup && matches ? myMatch(cup) : null;
  const mineDone = mine !== null && Boolean(cup?.rounds[round]?.[mine]);
  const others = Boolean(matches?.some((m, i) => !m.includes(0) && !cup?.rounds[round]?.[i]));
  const fighting = bout !== null && done === null;
  const run = others && (fighting || mineDone || (mine === null && watching));

  // As outras lutas da rodada, com a mesma física e os mesmos programas
  useEffect(() => {
    const start = live.current;
    if (!run || !start) return;
    const control = new AbortController();
    const pairs = cupMatches(start, round) ?? [];
    const todo = pairs.flatMap((m, i) => (m.includes(0) || start.rounds[round]?.[i] ? [] : [i]));
    const list = todo.map((i) => ({ mine: rival(pairs[i][0]), rival: rival(pairs[i][1]), seed: matchSeed(start, round, i) }));
    runMatches(
      list,
      control.signal,
      (n, r) => {
        const now = live.current;
        if (now) keep(withScore(now, round, todo[n], { a: r.won, b: r.lost, winner: r.winner ?? 'draw' }, lighterOf(list[n].mine, list[n].rival)));
      },
      fighting ? lanesWhileFighting() : undefined,
    ).catch((err: unknown) => {
      if (!control.signal.aborted) setError(err instanceof Error ? err.message : String(err));
    });
    return () => control.abort();
  }, [run, round, fighting, rival, keep]);

  const prepare = async (): Promise<Bout | null> => {
    if (!cup || mine === null || !matches) return null;
    const robots = { a: await load(robotId), b: rival(matches[mine][1]) };
    return {
      round,
      index: mine,
      robots,
      names: { a: robots.a.name, b: robots.b.name },
      seed: matchSeed(cup, round, mine),
    };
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
  const record = (b: Bout, score: CupScore) => {
    if (live.current) keep(withScore(live.current, b.round, b.index, score, lighterOf(b.robots.a, b.robots.b)));
  };

  if (bout) {
    const saved = done && cup?.rounds[bout.round]?.[bout.index];
    const winner = saved ? saved.winner : done?.winner;
    return (
      <>
        <DuelFight
          key={`${bout.round}:${bout.index}`}
          robots={bout.robots}
          names={bout.names}
          seed={bout.seed}
          controls={controls}
          onDone={(w, score) => {
            const result = { ...score, winner: w };
            record(bout, result);
            setDone(result);
          }}
        />
        {done && (
          <div className="p-4 border-t border-line flex flex-wrap items-center gap-3 shrink-0" data-testid="cup-bout-result">
            <p role="status" className="mr-auto text-[14px] font-medium">
              {winner === 'draw' ? 'Empate' : winner === 'a' ? 'Você venceu' : 'Você perdeu'}
              {done.winner === 'draw' && winner !== 'draw' && ' no desempate: passa o robô mais leve'}
            </p>
            <button
              type="button"
              className={PRIMARY}
              onClick={() => {
                setBout(null);
                setDone(null);
              }}
            >
              Voltar ao campeonato
            </button>
          </div>
        )}
      </>
    );
  }

  const alerts = (
    <>
      {error && (
        <p role="alert" className="text-warn-ink">
          {error}
        </p>
      )}
      {!saved && (
        <p role="alert" className="text-warn-ink">
          O navegador não deixou guardar o campeonato. Ele some quando esta página fechar.
        </p>
      )}
    </>
  );

  const controlPicker = <ControlSelect label="Quem comanda seu robô" value={control} onChange={setControl} testId="cup-control" />;

  if (!cup) {
    return (
      <div className="w-full max-w-[960px] mx-auto p-4 sm:p-6 space-y-5" data-testid="cup-start">
        <p className="text-ink-2 max-w-[70ch]">
          São {CUP_SIZE} robôs em 8 grupos. Cada um luta 3 vezes no grupo e os 2 melhores passam para as oitavas, quartas, semifinal e final. Os outros robôs
          também lutam entre si, com a mesma física.
        </p>
        <fieldset>
          <legend className="mb-2 font-medium">Nível dos adversários</legend>
          <div className="grid sm:grid-cols-3 gap-2">
            {LEVELS.map((id) => (
              <button
                key={id}
                type="button"
                data-testid={`cup-level-${id}`}
                aria-pressed={level === id}
                onClick={() => setLevel(id)}
                className={`p-3 text-left rounded-md border ${level === id ? 'border-accent bg-accent/15' : 'border-line bg-panel hover:bg-raised'}`}
              >
                <span className="block font-medium">{LEVEL_TEXT[id].name}</span>
                <span className="block text-ink-2">{LEVEL_TEXT[id].cup}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <div className="max-w-md">{picker}</div>
        {alerts}
        <button
          type="button"
          data-testid="cup-new"
          disabled={busy}
          className={PRIMARY}
          onClick={() =>
            void attempt(async () => {
              // Robô que não passa na inspeção não entra
              await load(robotId);
              setWatching(false);
              keep(newCup(robotId, level, crypto.getRandomValues(new Uint32Array(1))[0] >>> 1));
            })
          }
        >
          Começar campeonato
        </button>
        <Campaigns />
      </div>
    );
  }

  const champion = cupChampion(cup);
  const table = standings(cup);
  const myGroup = table.findIndex((g) => g.some((s) => s.who === 0));
  const foe = mine !== null && matches ? matches[mine][1] : null;
  const foeRobot = foe !== null ? rivals[foe - 1] : null;
  const left = matches ? matches.filter((m, i) => !m.includes(0) && !cup.rounds[round]?.[i]).length : 0;
  /** Última rodada em que a pessoa lutou, para quem já saiu. */
  const lastRound = cup.rounds.reduce((last, _, r) => (cupMatches(cup, r)?.some((m) => m.includes(0)) ? r : last), 0);

  return (
    <div className="w-full max-w-[1080px] mx-auto p-4 sm:p-6 space-y-6" data-testid="cup">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h3 className="text-[18px] font-semibold" data-testid="cup-round">
          {champion === null ? CUP_ROUNDS[round] : 'Campeonato encerrado'}
        </h3>
        <span className="text-ink-2">Nível {LEVEL_TEXT[cup.level].name.toLowerCase()}</span>
        <button
          type="button"
          className={`${PLAIN} ml-auto`}
          onBlur={() => setLeaving(false)}
          onClick={() => {
            if (champion === null && !leaving) return setLeaving(true);
            setLeaving(false);
            keep(null);
          }}
        >
          {champion !== null ? 'Novo campeonato' : leaving ? 'Encerrar de vez' : 'Encerrar campeonato'}
        </button>
      </div>
      {alerts}

      {champion !== null ? (
        <p role="status" className="text-[15px]" data-testid="cup-champion">
          {champion === 0 ? `${mineName} é campeão. Você venceu o campeonato.` : `${nameOf(champion)} é o campeão. Você chegou até: ${CUP_ROUNDS[lastRound]}.`}
        </p>
      ) : foeRobot && !mineDone ? (
        <section aria-label="Sua luta" className="rounded-md bg-panel grid md:grid-cols-[1fr_1.2fr]">
          <div className="h-52 grid">
            <SumoPreview build={foeRobot.build} color={DUEL_COLORS.b} />
          </div>
          <div className="p-4 space-y-3">
            <div>
              <p className="text-ink-2">Seu adversário</p>
              <p className="text-[16px] font-medium">{foeRobot.name}</p>
              <p className="text-ink-2">
                {SUMO_MOTORS[foeRobot.build.motor].name}, {Math.round(sumoSpec(foeRobot.build).massG)} g, até{' '}
                {sumoSpec(foeRobot.build).topSpeedMs.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} m/s.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {picker}
              {controlPicker}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" data-testid="cup-fight" disabled={busy} className={PRIMARY} onClick={() => void attempt(async () => setBout(await prepare()))}>
                Lutar
              </button>
              {control === 'program' && (
                <button
                  type="button"
                  data-testid="cup-skip"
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
              {onEdit && (
                <button type="button" className={PLAIN} onClick={onEdit}>
                  Ajustar robô
                </button>
              )}
            </div>
            {control === 'phone' && <PhoneLink sides={['a']} names={{ a: mineName }} />}
          </div>
        </section>
      ) : (
        <div role="status" className="flex flex-wrap items-center gap-3" data-testid="cup-waiting">
          {mine === null && !watching ? (
            <>
              <p>Seu robô parou em: {CUP_ROUNDS[lastRound]}. O campeonato continua sem ele.</p>
              <button type="button" data-testid="cup-watch" className={PRIMARY} onClick={() => setWatching(true)}>
                Ver até a final
              </button>
            </>
          ) : (
            <p>{left === 1 ? 'Falta 1 luta' : `Faltam ${left} lutas`} nos outros dojôs para a rodada terminar.</p>
          )}
        </div>
      )}

      {round >= GROUP_ROUNDS && (
        <section aria-label="Mata-mata">
          <h4 className="mb-2 font-medium">Mata-mata</h4>
          <div className="overflow-x-auto pb-2">
            <div className="grid grid-cols-4 gap-4 min-w-[760px]">
              {CUP_ROUNDS.slice(GROUP_ROUNDS).map((title, k) => {
                const r = GROUP_ROUNDS + k;
                const list = cupMatches(cup, r);
                return (
                  <div key={title} className="flex flex-col">
                    <p className="mb-1.5 text-ink-2">{title}</p>
                    <ol className="flex-1 flex flex-col justify-around gap-2">
                      {Array.from({ length: 8 >> k }, (_, i) => {
                        const m = list?.[i];
                        const s = cup.rounds[r]?.[i];
                        return (
                          <li key={i} className="rounded bg-panel px-2.5 py-1.5">
                            {([0, 1] as const).map((n) => {
                              const who = m?.[n];
                              const won = s && s.winner === (n === 0 ? 'a' : 'b');
                              return (
                                <p key={n} className={`flex gap-2 ${won ? 'font-medium' : s ? 'text-ink-2' : ''}`}>
                                  <span className={`truncate ${who === 0 ? 'text-accent-ink' : ''}`}>{who === undefined ? 'A definir' : nameOf(who)}</span>
                                  <span className="ml-auto tabular-nums">{s ? (n === 0 ? s.a : s.b) : ''}</span>
                                </p>
                              );
                            })}
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      <section aria-label="Grupos">
        <h4 className="mb-2 font-medium">Grupos</h4>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-4">
          {[myGroup, ...table.map((_, g) => g).filter((g) => g !== myGroup)].map((g) => (
            <table key={g} className="w-full" data-testid={`cup-group-${g}`}>
              <caption className="text-left pb-1 text-ink-2">
                Grupo {'ABCDEFGH'[g]}
                {g === myGroup && ', o seu'}
              </caption>
              <thead className="text-[12px] text-ink-2">
                <tr>
                  <th scope="col" className="text-left font-normal">
                    Robô
                  </th>
                  <th scope="col" className="w-10 text-right font-normal">
                    Pts
                  </th>
                  <th scope="col" className="w-12 text-right font-normal">
                    Saldo
                  </th>
                </tr>
              </thead>
              <tbody>
                {table[g].map((s, i) => (
                  <tr key={s.who} className={`border-t border-line ${round >= GROUP_ROUNDS && i > 1 ? 'text-ink-2' : ''}`}>
                    <td className={`py-1 max-w-0 truncate ${s.who === 0 ? 'text-accent-ink font-medium' : ''}`}>{nameOf(s.who)}</td>
                    <td className="py-1 text-right tabular-nums">{s.points}</td>
                    <td className="py-1 text-right tabular-nums">{s.balance > 0 ? `+${s.balance}` : s.balance}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </div>
        <p className="mt-2 text-[12px] text-ink-2">Vitória vale 3 pontos e empate 1. O saldo é o de rodadas. Passam os dois primeiros.</p>
      </section>
    </div>
  );
}

/** Campeonatos já terminados neste navegador. */
function Campaigns() {
  const [list] = useState(readTrophies);
  if (list.length === 0) return null;
  const titles = list.filter((t) => t.reached === CUP_ROUNDS.length).length;
  return (
    <section aria-label="Suas campanhas" data-testid="cup-trophies">
      <h3 className="mb-2 font-medium">
        Suas campanhas{titles > 0 && `: ${titles} ${titles === 1 ? 'título' : 'títulos'}`}
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px]">
          <thead className="text-[12px] text-ink-2">
            <tr>
              {['Data', 'Nível', 'Robô', 'Chegou até', 'Vitórias'].map((h) => (
                <th key={h} scope="col" className={`font-normal pb-1 ${h === 'Vitórias' ? 'text-right' : 'text-left'}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.slice(0, 10).map((t) => (
              <tr key={t.at} className="border-t border-line">
                <td className="py-1.5 tabular-nums">{new Date(t.at).toLocaleDateString('pt-BR')}</td>
                <td>{LEVEL_TEXT[t.level].name}</td>
                <td className="max-w-48 truncate pr-3">{t.robot}</td>
                <td className={t.reached === CUP_ROUNDS.length ? 'text-ok-ink font-medium' : ''}>{CUP_ROUNDS[t.reached] ?? 'Campeão'}</td>
                <td className="text-right tabular-nums">
                  {t.wins} de {t.fights}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
