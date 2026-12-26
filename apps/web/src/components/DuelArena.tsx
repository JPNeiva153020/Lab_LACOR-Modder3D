import { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { DuelSide, DuelWinner } from '@lacor/physics-arena';
import { DuelRobotSchema, type DuelRobot } from '@lacor/schema';
import { cloudErrorText, showCode } from '../cloud/classes.js';
import { cloudAvailable } from '../cloud/config.js';
import { duels, type DuelState, type JoinDuel } from '../cloud/duels.js';
import { useCloudStore } from '../cloud/useCloudStore.js';
import { projectRepository, useProjectStore } from '../project/useProjectStore.js';
import { PROJECT_TEMPLATES, buildProjectFromTemplate } from '../project/templates.js';
import { packDuelRobot } from '../sim/duelRobot.js';
import { useUiStore } from '../store/useUiStore.js';
import { DuelFight } from './DuelFight.js';

const PLAIN = 'min-h-9 px-3 rounded bg-raised hover:bg-raised/70 disabled:opacity-60';
const PRIMARY = 'min-h-9 px-4 rounded bg-accent-solid text-white font-medium disabled:opacity-60';
const FIELD = 'w-full h-9 px-2.5 rounded bg-input border border-line text-[13px]';
const POLL_MS = 2000;
/** O robô do modelo Mini-Sumô, para treinar sem ter um segundo projeto. */
const HOUSE = 'house';

const REFUSED: Record<Exclude<JoinDuel['kind'], 'joined'>, string> = {
  none: 'Sala não encontrada. Confira o código; ele vale por um dia.',
  own: 'Este código é da sua própria sala. Passe para o outro competidor.',
  full: 'Esta sala já tem dois competidores.',
  blocked: 'Muitos códigos errados. Espere uma hora e tente de novo.',
};

async function robotOf(id: string): Promise<DuelRobot> {
  if (id === HOUSE) {
    const template = PROJECT_TEMPLATES.find((t) => t.id === 'mini-sumo');
    if (!template) throw new Error('O robô da casa não está neste site.');
    return packDuelRobot(await buildProjectFromTemplate(template, { projectId: HOUSE, now: new Date(0).toISOString() }));
  }
  await useProjectStore.getState().flush();
  const project = await projectRepository().get(id);
  if (!project) throw new Error('Escolha um projeto.');
  return packDuelRobot(project);
}

interface Fight {
  /** Luta nova, cena nova. */
  id: string;
  robots: Record<DuelSide, DuelRobot>;
  names: Record<DuelSide, string>;
  seed: number;
}

function localFight(a: DuelRobot, b: DuelRobot): Fight {
  const names = a.name === b.name ? { a: `${a.name} (azul)`, b: `${b.name} (vermelho)` } : { a: a.name, b: b.name };
  return { id: crypto.randomUUID(), robots: { a, b }, names, seed: crypto.getRandomValues(new Uint32Array(1))[0] >>> 1 };
}

function RobotSelect({ label, value, onChange }: { label: string; value: string; onChange: (id: string) => void }) {
  const projects = useProjectStore((s) => s.projects);
  return (
    <label className="block space-y-1">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={FIELD}>
        <option value={HOUSE}>Robô da casa (Mini-Sumô pronto)</option>
        {projects.map((p) => (
          <option key={p.projectId} value={p.projectId}>
            {p.name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function DuelArena() {
  const projects = useProjectStore((s) => s.projects);
  const signedIn = useCloudStore((s) => s.phase === 'ready');
  const mySumo = projects.find((p) => p.category === 'sumo')?.projectId ?? HOUSE;
  const [mine, setMine] = useState(mySumo);
  const [other, setOther] = useState(HOUSE);
  const [code, setCode] = useState('');
  const [roomId, setRoomId] = useState<string | null>(null);
  const [room, setRoom] = useState<DuelState | null>(null);
  const [fight, setFight] = useState<Fight | null>(null);
  /** Resultado que esta tela viu, e o que já foi confirmado pela sala. */
  const [seen, setSeen] = useState<DuelWinner | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const bout = useRef(0);
  const root = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const before = document.activeElement;
    root.current?.focus();
    return () => (before instanceof HTMLElement ? before.focus() : undefined);
  }, []);

  const attempt = async (task: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await task();
    } catch (err) {
      setError(cloudErrorText(err));
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setRoomId(null);
    setRoom(null);
    setFight(null);
    setSeen(null);
    bout.current = 0;
  };
  const exit = () => {
    if (roomId) void duels.leave(roomId).catch(() => undefined);
    useUiStore.getState().setDuelOpen(false);
  };

  useEffect(() => {
    if (!roomId) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const next = await duels.state(roomId, bout.current);
        if (!alive) return;
        setRoom(next);
        if (next.robots && next.bout !== bout.current) {
          const robots = { a: DuelRobotSchema.parse(next.robots.a), b: DuelRobotSchema.parse(next.robots.b) };
          bout.current = next.bout;
          setSeen(null);
          setError(null);
          setFight({
            id: `${roomId}:${next.bout}`,
            robots,
            names: { a: next.names.a ?? 'Azul', b: next.names.b ?? 'Vermelho' },
            seed: next.seed,
          });
        }
      } catch (err) {
        if (!alive) return;
        if (err instanceof Error && err.message === 'no_duel') {
          reset();
          return setError('O outro competidor saiu e a sala foi fechada.');
        }
        setError(err instanceof Error && err.name === 'ZodError' ? 'O robô do outro lado veio com defeito. Peça para ele mandar de novo.' : cloudErrorText(err));
      }
      if (alive) timer = setTimeout(() => void poll(), POLL_MS);
    };
    void poll();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [roomId]);

  const finish = (winner: DuelWinner) => {
    setSeen(winner);
    if (!roomId) return;
    const at = bout.current;
    // Sem o aviso o outro lado fica esperando; insiste algumas vezes se a internet falhar.
    const send = (left: number): void =>
      void duels.report(roomId, at, winner).catch(() => {
        if (left > 0) setTimeout(() => send(left - 1), 3000);
        else setError('Não foi possível avisar o resultado. Confira a internet.');
      });
    send(5);
  };

  const verdict = () => {
    if (!seen || !fight) return null;
    const text = seen === 'draw' ? 'Empate' : `${fight.names[seen]} venceu`;
    if (!room) return text;
    const { a, b } = room.results;
    if (!a || !b) return `${text}. Esperando o computador do outro lado terminar…`;
    if (a !== b) return 'Os dois computadores chegaram a resultados diferentes. Esta luta não vale ponto.';
    return `${text}. Placar da sala: ${fight.names.a} ${room.wins.a} × ${room.wins.b} ${fight.names.b}`;
  };
  const mySide = room?.side;
  const sent = Boolean(mySide && room?.waiting[mySide]);

  return (
    <div
      ref={root}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Duelo de sumô"
      data-testid="duel"
      onKeyDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-50 bg-canvas text-ink text-[13px] flex flex-col focus:outline-none"
    >
      <header className="h-12 px-3 flex items-center gap-2 border-b border-line shrink-0">
        <button type="button" aria-label="Sair do duelo" title="Sair do duelo" onClick={exit} className="w-9 h-9 rounded grid place-items-center hover:bg-raised">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <h2 className="text-[14px] font-medium whitespace-nowrap">Duelo de sumô</h2>
        {room && <span className="ml-auto text-ink-2 whitespace-nowrap">Sala {showCode(room.code)}</span>}
      </header>
      {error && (
        <p role="alert" className="px-4 pt-3 text-warn-ink">
          {error}
        </p>
      )}
      {fight && <DuelFight key={fight.id} robots={fight.robots} names={fight.names} seed={fight.seed} onDone={finish} />}
      {fight && seen && (
        <div className="p-4 border-t border-line flex flex-wrap items-end gap-3 shrink-0" data-testid="duel-result">
          <p role="status" className="w-full text-[14px] font-medium">
            {verdict()}
          </p>
          <div className="w-64 max-w-full">
            <RobotSelect label="Robô da próxima luta" value={mine} onChange={setMine} />
          </div>
          <button
            type="button"
            disabled={busy || sent}
            className={PRIMARY}
            onClick={() =>
              void attempt(async () => {
                const robot = await robotOf(mine);
                if (roomId) {
                  await duels.send(roomId, robot);
                  return setRoom(await duels.state(roomId, bout.current));
                }
                setSeen(null);
                setFight(localFight(robot, fight.robots.b));
              })
            }
          >
            {sent ? 'Esperando o outro aceitar…' : 'Revanche'}
          </button>
          {!roomId && (
            <button type="button" className={PLAIN} onClick={reset}>
              Trocar robôs
            </button>
          )}
        </div>
      )}
      {!fight && roomId && (
        <div className="flex-1 grid place-items-center p-6 text-center">
          <div className="space-y-3">
            <p>Passe este código para o outro competidor</p>
            <output data-testid="duel-code" className="block text-[32px] tracking-widest tabular-nums">
              {room ? showCode(room.code) : '…'}
            </output>
            <p className="text-ink-2">A luta começa sozinha quando ele entrar. Deixe esta tela aberta.</p>
          </div>
        </div>
      )}
      {!fight && !roomId && (
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-[760px] mx-auto p-6 space-y-6">
            <p className="text-ink-2">
              Cada robô luta sozinho, com o código e a fiação do projeto. A largada é sorteada. Melhor de três rodadas de 20 segundos: perde quem sair
              do dojô e, no fim do tempo, vence quem estiver mais perto do centro. Limite de 500 g.
            </p>
            <div className="max-w-sm">
              <RobotSelect label="Seu robô" value={mine} onChange={setMine} />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <section className="p-4 rounded-md bg-panel space-y-3">
                <h3 className="font-medium">Contra outra pessoa</h3>
                {signedIn ? (
                  <>
                    <p className="text-ink-2">O outro lado vê seu nome e o do robô. Seu código e seu circuito não são enviados.</p>
                    <button
                      type="button"
                      disabled={busy}
                      className={PRIMARY}
                      onClick={() => void attempt(async () => setRoomId(await duels.open(await robotOf(mine))))}
                    >
                      Criar sala
                    </button>
                    <form
                      className="flex gap-2 items-end"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void attempt(async () => {
                          const reply = await duels.join(code, await robotOf(mine));
                          if (reply.kind !== 'joined' || !reply.id) return setError(REFUSED[reply.kind as keyof typeof REFUSED]);
                          setRoomId(reply.id);
                        });
                      }}
                    >
                      <label className="flex-1 space-y-1">
                        <span>Ou entre com o código da sala</span>
                        <input required autoComplete="off" maxLength={12} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className={FIELD} />
                      </label>
                      <button type="submit" disabled={busy} className={PLAIN}>
                        Entrar
                      </button>
                    </form>
                  </>
                ) : cloudAvailable ? (
                  <>
                    <p className="text-ink-2">Para lutar pela internet, os dois precisam entrar na conta.</p>
                    <button
                      type="button"
                      className={PLAIN}
                      onClick={() => {
                        exit();
                        useCloudStore.getState().setDialogOpen(true);
                      }}
                    >
                      Entrar na conta
                    </button>
                  </>
                ) : (
                  <p className="text-ink-2">Este site ainda não tem contas ligadas. Use o duelo neste computador.</p>
                )}
              </section>
              <section className="p-4 rounded-md bg-panel space-y-3">
                <h3 className="font-medium">Neste computador</h3>
                <p className="text-ink-2">Dois projetos daqui. Para o de um colega, abra antes o arquivo dele.</p>
                <RobotSelect label="Adversário" value={other} onChange={setOther} />
                <button
                  type="button"
                  disabled={busy}
                  data-testid="duel-local"
                  className={PRIMARY}
                  onClick={() =>
                    void attempt(async () => {
                      setFight(localFight(await robotOf(mine), await robotOf(other)));
                    })
                  }
                >
                  Começar luta
                </button>
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
