import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, House } from 'lucide-react';
import type { RaceRun } from '@lacor/schema';
import { cloudErrorText, showCode } from '../cloud/classes.js';
import { cloudAvailable } from '../cloud/config.js';
import type { JoinDuel } from '../cloud/duels.js';
import { races, readRun, type RaceSide, type RaceState } from '../cloud/races.js';
import { useCloudStore } from '../cloud/useCloudStore.js';
import { HUBS } from '../lego/config.js';
import { useLegoGarage } from '../lego/useLegoGarage.js';
import { goStart } from '../project/trail.js';
import { HOUSE, OPEN_ROBOT, openRobot, robotById } from '../race/robots.js';
import { resultText, runRace, winnerOf, type RaceOutcome } from '../race/run.js';
import { useLegoStore } from '../store/useLegoStore.js';
import { useUiStore } from '../store/useUiStore.js';
import { DUEL_COLORS } from '../sumo/colors.js';
import { RaceChallenges } from './RaceChallenges.js';
import { RaceReplay, type Lane } from './RaceReplay.js';
import { RaceTable } from './RaceTable.js';
import { TrackOptions, readyTrackName } from './TrackOptions.js';

const PLAIN = 'min-h-9 px-3 rounded bg-raised hover:bg-raised/70 disabled:opacity-60';
const PRIMARY = 'min-h-9 px-4 rounded bg-accent-solid text-white font-medium disabled:opacity-60';
const FIELD = 'w-full h-9 px-2.5 rounded bg-input border border-line text-[13px]';
const POLL_MS = 2000;
const TABS = [
  ['race', 'Corrida'],
  ['challenges', 'Desafios'],
  ['table', 'Tabela'],
] as const;

const REFUSED: Record<Exclude<JoinDuel['kind'], 'joined'>, string> = {
  none: 'Sala não encontrada. Confira o código; ele vale por um dia.',
  own: 'Este código é da sua própria sala. Passe para a outra equipe.',
  full: 'Esta sala já tem duas equipes.',
  blocked: 'Muitos códigos errados. Espere uma hora e tente de novo.',
};

interface Watch {
  id: string;
  track: string;
  lanes: Lane[];
  /** Dito só depois que a corrida termina na tela. */
  verdict: string;
  /** Corrida da sala: o resultado já está no banco. */
  online: boolean;
}

export function RobotSelect({ label, value, onChange }: { label: string; value: string; onChange: (id: string) => void }) {
  const robots = useLegoGarage((s) => s.robots);
  const open = openRobot();
  return (
    <label className="block space-y-1">
      <span>{label}</span>
      <select data-testid="race-robot" value={value} onChange={(e) => onChange(e.target.value)} className={FIELD}>
        {open && <option value={OPEN_ROBOT}>{open.name} (projeto aberto)</option>}
        {robots.length > 0 && (
          <optgroup label="Meus robôs">
            {robots.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}, {HUBS[r.lego.hub].name}
              </option>
            ))}
          </optgroup>
        )}
        <optgroup label="Robôs de treino">
          {HOUSE.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </optgroup>
      </select>
    </label>
  );
}

export function SignInFirst({ children, onLeave }: { children: ReactNode; onLeave: () => void }) {
  if (!cloudAvailable) return <p className="text-ink-2">Este site ainda não tem contas ligadas.</p>;
  return (
    <>
      <p className="text-ink-2">{children}</p>
      <button
        type="button"
        className={PLAIN}
        onClick={() => {
          onLeave();
          useCloudStore.getState().setDialogOpen(true);
        }}
      >
        Entrar na conta
      </button>
    </>
  );
}

export function RaceArena() {
  const signedIn = useCloudStore((s) => s.phase === 'ready');
  const garage = useLegoGarage((s) => s.robots);
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('race');
  const [mine, setMine] = useState(() => (openRobot() ? OPEN_ROBOT : (garage[0]?.id ?? HOUSE[0].id)));
  const [other, setOther] = useState(HOUSE[1].id);
  const [track, setTrack] = useState(() => (openRobot() ? useLegoStore.getState().config.track : 'chicane_s'));
  const [code, setCode] = useState('');
  const [roomId, setRoomId] = useState<string | null>(null);
  const [room, setRoom] = useState<RaceState | null>(null);
  const [watch, setWatch] = useState<Watch | null>(null);
  const [ended, setEnded] = useState(false);
  /** Minha última corrida mandada para a sala. */
  const [sent, setSent] = useState<RaceOutcome | null>(null);
  const [share, setShare] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const round = useRef(0);
  const abort = useRef(new AbortController());
  const root = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const before = document.activeElement;
    root.current?.focus();
    abort.current = new AbortController();
    return () => {
      abort.current.abort();
      if (before instanceof HTMLElement) before.focus();
    };
  }, []);
  // Robô apagado ou projeto fechado: volta para um que existe
  useEffect(() => {
    const exists = (id: string) => (id === OPEN_ROBOT ? openRobot() !== null : [...garage, ...HOUSE].some((r) => r.id === id));
    if (!exists(mine)) setMine(HOUSE[0].id);
    if (!exists(other)) setOther(HOUSE[1].id);
  }, [garage, mine, other]);

  const attempt = async (task: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await task();
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) setError(cloudErrorText(err));
    } finally {
      setBusy(false);
      setShare(null);
    }
  };
  const simulate = (id: string, on: string, from = 0, part = 1) => runRace(robotById(id), on, (v) => setShare(from + v * part), abort.current.signal);
  const show = (next: Watch) => {
    setEnded(false);
    setWatch(next);
  };
  const exit = () => useUiStore.getState().setRaceOpen(false);
  const reset = () => {
    setRoomId(null);
    setRoom(null);
    setWatch(null);
    setSent(null);
    round.current = 0;
  };

  // Sair por qualquer caminho avisa a sala
  const inRoom = useRef(roomId);
  useEffect(() => void (inRoom.current = roomId), [roomId]);
  useEffect(
    () => () => {
      if (inRoom.current) void races.leave(inRoom.current).catch(() => undefined);
    },
    [],
  );

  useEffect(() => {
    if (!roomId) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const next = await races.state(roomId, round.current);
        if (!alive) return;
        setRoom(next);
        if (next.runs && next.round !== round.current) {
          const runs: Record<RaceSide, RaceRun> = { a: readRun(next.runs.a), b: readRun(next.runs.b) };
          round.current = next.round;
          setSent(null);
          setError(null);
          const names = { a: next.names.a ?? 'Azul', b: next.names.b ?? 'Vermelho' };
          show({
            id: `${roomId}:${next.round}`,
            track: runs.a.look.track,
            lanes: (['a', 'b'] as const).map((s) => ({ run: runs[s], name: names[s], color: DUEL_COLORS[s] })),
            verdict: `${next.winner === 'a' || next.winner === 'b' ? `${names[next.winner]} venceu` : 'Empate'}. Placar da sala: ${names.a} ${next.wins.a} × ${next.wins.b} ${names.b}`,
            online: true,
          });
        }
      } catch (err) {
        if (!alive) return;
        if (err instanceof Error && err.message === 'no_race') {
          reset();
          return setError('A outra equipe saiu e a sala foi fechada.');
        }
        setError(err instanceof Error && err.name === 'ZodError' ? 'A corrida do outro lado veio de outra versão do site. Os dois precisam recarregar a página.' : cloudErrorText(err));
      }
      if (alive) timer = setTimeout(() => void poll(), POLL_MS);
    };
    void poll();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [roomId]);

  const raceInRoom = () =>
    attempt(async () => {
      if (!roomId || !room) return;
      const run = await simulate(mine, room.track);
      await races.send(roomId, room.track, run);
      setSent(run);
      if (watch) setWatch(null);
    });

  const rival = room && room.names[room.side === 'a' ? 'b' : 'a'];
  const ready = room?.waiting[room.side] ? sent : null;
  const trackSelect = (value: string, onChange: (track: string) => void) => (
    <label className="block space-y-1">
      <span>Pista</span>
      <select data-testid="race-track" value={value} disabled={busy} onChange={(e) => onChange(e.target.value)} className={FIELD}>
        <TrackOptions />
        {!readyTrackName(value) && <option value={value}>Pista do projeto aberto</option>}
      </select>
    </label>
  );
  const progress = share !== null && (
    <div className="space-y-1" role="status">
      <p className="text-ink-2">O robô está correndo…</p>
      <div className="h-1.5 rounded bg-raised overflow-hidden">
        <div className="h-full bg-accent-solid" style={{ width: `${Math.round(share * 100)}%` }} />
      </div>
    </div>
  );

  return (
    <div
      ref={root}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Corrida de robôs"
      data-testid="race"
      onKeyDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-50 bg-canvas text-ink text-[13px] flex flex-col focus:outline-none"
    >
      <header className="min-h-12 px-3 py-1 flex items-center gap-2 border-b border-line shrink-0">
        <button type="button" aria-label="Voltar" title="Voltar" onClick={exit} className="h-9 min-w-9 px-2 shrink-0 rounded flex items-center justify-center gap-1.5 text-ink-2 hover:bg-raised hover:text-ink">
          <ArrowLeft className="w-4 h-4" />
          <span className="max-sm:hidden">Voltar</span>
        </button>
        <button type="button" aria-label="Início" title="Início" onClick={() => void goStart()} className="h-9 min-w-9 px-2 shrink-0 rounded flex items-center justify-center gap-1.5 text-ink-2 hover:bg-raised hover:text-ink">
          <House className="w-4 h-4" />
          <span className="max-sm:hidden">Início</span>
        </button>
        <h2 className={`text-[14px] font-medium whitespace-nowrap ${!roomId && !watch ? 'max-sm:sr-only' : ''}`}>Corrida de robôs</h2>
        {!roomId && !watch && (
          <div role="group" aria-label="O que abrir" className="sm:ml-2 flex gap-1">
            {TABS.map(([id, name]) => (
              <button key={id} type="button" data-testid={`race-tab-${id}`} aria-pressed={tab === id} onClick={() => setTab(id)} className={`h-9 px-3 rounded whitespace-nowrap ${tab === id ? 'bg-raised font-medium' : 'text-ink-2 hover:text-ink'}`}>
                {name}
              </button>
            ))}
          </div>
        )}
        {room && <span className="ml-auto text-ink-2 whitespace-nowrap">Sala {showCode(room.code)}</span>}
      </header>
      {error && (
        <p role="alert" className="px-4 pt-3 text-warn-ink">
          {error}
        </p>
      )}

      {watch && <RaceReplay key={watch.id} lanes={watch.lanes} track={watch.track} onEnd={() => setEnded(true)} />}
      {watch && ended && (
        <div className="p-4 border-t border-line flex flex-wrap items-end gap-3 shrink-0" data-testid="race-result">
          <p role="status" className="w-full text-[14px] font-medium">
            {watch.verdict}
          </p>
          {watch.online ? (
            <>
              <div className="w-64 max-w-full">
                <RobotSelect label="Robô da próxima corrida" value={mine} onChange={setMine} />
              </div>
              <button type="button" disabled={busy} className={PRIMARY} onClick={() => void raceInRoom()}>
                Correr de novo
              </button>
              <button type="button" disabled={busy} className={PLAIN} onClick={() => setWatch(null)}>
                Voltar à sala
              </button>
              {progress && <div className="w-full">{progress}</div>}
            </>
          ) : (
            <button type="button" className={PRIMARY} onClick={() => setWatch(null)}>
              Voltar
            </button>
          )}
        </div>
      )}

      {!watch && roomId && (
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-[520px] mx-auto p-4 sm:p-6 space-y-5">
            {!rival && (
              <div className="text-center space-y-2 py-4">
                <p>Passe este código para a outra equipe</p>
                <output data-testid="race-code" className="block text-[32px] tracking-widest tabular-nums">
                  {room ? showCode(room.code) : '…'}
                </output>
              </div>
            )}
            {room && (
              <>
                {rival && (
                  <p className="text-[15px] font-medium" data-testid="race-versus">
                    {room.names.a} {room.wins.a} × {room.wins.b} {room.names.b}
                  </p>
                )}
                {room.side === 'a' ? (
                  trackSelect(room.track, (next) =>
                    void attempt(async () => {
                      await races.setTrack(roomId, next);
                      setSent(null);
                      setRoom(await races.state(roomId, round.current));
                    }),
                  )
                ) : (
                  <p>Pista: {readyTrackName(room.track) ?? `desenhada por ${room.names.a}`}. Quem criou a sala escolhe.</p>
                )}
                <RobotSelect label="Seu robô" value={mine} onChange={setMine} />
                <button type="button" data-testid="race-go" disabled={busy} className={PRIMARY} onClick={() => void raceInRoom()}>
                  {ready ? 'Trocar minha corrida' : 'Correr'}
                </button>
                {progress}
                {ready && (
                  <p role="status" data-testid="race-sent">
                    Sua corrida: {resultText(ready)}. {ready.note ? `${ready.note} ` : ''}
                    {rival ? `Esperando ${rival}.` : 'Esperando a outra equipe entrar.'} Até lá, você pode trocar o robô e correr de novo.
                  </p>
                )}
                {rival && room.waiting[room.side === 'a' ? 'b' : 'a'] && <p role="status">{rival} já correu. Falta você.</p>}
              </>
            )}
            <button
              type="button"
              className={`${PLAIN} block`}
              onClick={() => {
                void races.leave(roomId).catch(() => undefined);
                reset();
              }}
            >
              Fechar a sala
            </button>
          </div>
        </div>
      )}

      {!watch && !roomId && (
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-[760px] mx-auto p-4 sm:p-6 space-y-6">
            {tab === 'race' && (
              <>
                <p className="text-ink-2">Cada robô corre sozinho na mesma pista, só pelo programa. Vence quem completar primeiro. Se ninguém completar, vence quem foi mais longe.</p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <RobotSelect label="Seu robô" value={mine} onChange={setMine} />
                  {trackSelect(track, setTrack)}
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    data-testid="race-solo"
                    disabled={busy}
                    className={PLAIN}
                    onClick={() =>
                      void attempt(async () => {
                        const run = await simulate(mine, track);
                        show({ id: crypto.randomUUID(), track, lanes: [{ run, name: run.name, color: DUEL_COLORS.a }], verdict: `Seu robô: ${resultText(run)}. ${run.note ?? ''}`, online: false });
                      })
                    }
                  >
                    Testar sozinho
                  </button>
                </div>
                {progress}

                <section className="p-4 rounded-md bg-panel space-y-3">
                  <h3 className="text-[14px] font-medium">Contra outra equipe, pela internet</h3>
                  {signedIn ? (
                    <>
                      <p className="text-ink-2">A outra equipe vê seu nome, a montagem e a corrida do robô. O programa não é enviado. Vitória completando a pista vale 3 pontos na tabela da liga, e completar vale 1. A mesma dupla pontua até três vezes por dia.</p>
                      <div className="flex flex-wrap gap-3 items-end">
                        <button type="button" data-testid="race-open" disabled={busy} className={PRIMARY} onClick={() => void attempt(async () => setRoomId(await races.open(track)))}>
                          Criar sala nesta pista
                        </button>
                        <form
                          className="flex gap-2 items-end"
                          onSubmit={(e) => {
                            e.preventDefault();
                            void attempt(async () => {
                              const reply = await races.join(code);
                              if (reply.kind !== 'joined' || !reply.id) return setError(REFUSED[reply.kind as keyof typeof REFUSED]);
                              setRoomId(reply.id);
                            });
                          }}
                        >
                          <label className="space-y-1">
                            <span>Ou entre com o código</span>
                            <input required data-testid="race-join" autoComplete="off" maxLength={12} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className={FIELD} />
                          </label>
                          <button type="submit" disabled={busy} className={PLAIN}>
                            Entrar
                          </button>
                        </form>
                      </div>
                    </>
                  ) : (
                    <SignInFirst onLeave={exit}>Para correr pela internet, as duas equipes precisam entrar na conta.</SignInFirst>
                  )}
                </section>

                <section className="p-4 rounded-md bg-panel space-y-3">
                  <h3 className="text-[14px] font-medium">Neste computador</h3>
                  <div className="flex flex-wrap gap-3 items-end">
                    <div className="w-64 max-w-full">
                      <RobotSelect label="Robô adversário" value={other} onChange={setOther} />
                    </div>
                    <button
                      type="button"
                      data-testid="race-local"
                      disabled={busy}
                      className={PLAIN}
                      onClick={() =>
                        void attempt(async () => {
                          const a = await simulate(mine, track, 0, 0.5);
                          const b = await simulate(other, track, 0.5, 0.5);
                          const won = winnerOf(a, b);
                          const names = a.name === b.name ? { a: `${a.name} (azul)`, b: `${b.name} (vermelho)` } : { a: a.name, b: b.name };
                          show({
                            id: crypto.randomUUID(),
                            track,
                            lanes: [
                              { run: a, name: names.a, color: DUEL_COLORS.a },
                              { run: b, name: names.b, color: DUEL_COLORS.b },
                            ],
                            verdict: won === 'draw' ? 'Empate' : `${names[won]} venceu`,
                            online: false,
                          });
                        })
                      }
                    >
                      Correr
                    </button>
                  </div>
                </section>
              </>
            )}
            {tab !== 'race' && !signedIn && <SignInFirst onLeave={exit}>Os desafios e a tabela da liga precisam de conta.</SignInFirst>}
            {tab === 'challenges' && signedIn && <RaceChallenges robotId={mine} onRobot={setMine} onLeave={exit} />}
            {tab === 'table' && signedIn && <RaceTable />}
          </div>
        </div>
      )}
    </div>
  );
}
