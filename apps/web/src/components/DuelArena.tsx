import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, House } from 'lucide-react';
import {
  DEFAULT_SUMO_BUILD,
  DUEL_RESTARTS,
  DUEL_ROUND_SEC,
  SUMO_FRONTS,
  SUMO_MAX_GRAMS,
  SUMO_MOTORS,
  sumoFrontId,
  sumoSpec,
  type DuelSide,
  type DuelWinner,
  type SumoBuild,
} from '@lacor/physics-arena';
import type { DuelRobot } from '@lacor/schema';
import { cloudErrorText, showCode } from '../cloud/classes.js';
import { cloudAvailable } from '../cloud/config.js';
import { duels, type DuelState, type JoinDuel } from '../cloud/duels.js';
import { useCloudStore } from '../cloud/useCloudStore.js';
import { projectRepository, useProjectStore } from '../project/useProjectStore.js';
import { packDuelRobot, packSumoRobot, readDuelRobot } from '../sim/duelRobot.js';
import { goStart, useInnerBack } from '../project/trail.js';
import { useUiStore } from '../store/useUiStore.js';
import { shareable, type SumoControl } from '../sumo/controls.js';
import { HOUSE_ROBOTS, LEVELS, LEVEL_TEXT, type SumoRobot } from '../sumo/robots.js';
import { DEFAULT_STRATEGY } from '../sumo/strategy.js';
import { GARAGE_MAX, useGarage } from '../sumo/useGarage.js';
import { DUEL_COLORS } from '../sumo/colors.js';
import { usePhone } from '../sumo/phone.js';
import { ControlSelect } from './ControlSelect.js';
import { DuelFight } from './DuelFight.js';
import { PhoneLink } from './PhoneLink.js';
import { SumoCup } from './SumoCup.js';
import { SumoLeague } from './SumoLeague.js';
import { SumoPreview } from './SumoPreview.js';
import { SumoTraining } from './SumoTraining.js';
import { SumoWorkshop } from './SumoWorkshop.js';

const PLAIN = 'min-h-9 px-3 rounded bg-raised hover:bg-raised/70 disabled:opacity-60';
const PRIMARY = 'min-h-9 px-4 rounded bg-accent-solid text-white font-medium disabled:opacity-60';
const FIELD = 'w-full h-9 px-2.5 rounded bg-input border border-line text-[13px]';
const POLL_MS = 2000;
const AUTONOMOUS: Record<DuelSide, SumoControl> = { a: 'program', b: 'program' };
const SIDE_NAME: Record<DuelSide, string> = { a: 'Azul', b: 'Vermelho' };

const REFUSED: Record<Exclude<JoinDuel['kind'], 'joined'>, string> = {
  none: 'Sala não encontrada. Confira o código; ele vale por um dia.',
  own: 'Este código é da sua própria sala. Passe para o outro competidor.',
  full: 'Esta sala já tem dois competidores.',
  blocked: 'Muitos códigos errados. Espere uma hora e tente de novo.',
};

/** Robô da casa ou da oficina; os outros ids são de projetos. */
const sumoRobot = (id: string): SumoRobot | undefined => HOUSE_ROBOTS.find((r) => r.id === id) ?? useGarage.getState().robots.find((r) => r.id === id);

async function robotOf(id: string): Promise<DuelRobot> {
  const robot = sumoRobot(id);
  if (robot) return packSumoRobot(robot);
  await useProjectStore.getState().flush();
  const project = await projectRepository().get(id);
  if (!project) throw new Error('Escolha um robô.');
  return packDuelRobot(project);
}

interface Fight {
  /** Luta nova, cena nova. */
  id: string;
  robots: Record<DuelSide, DuelRobot>;
  names: Record<DuelSide, string>;
  seed: number;
  controls: Record<DuelSide, SumoControl>;
}

function localFight(a: DuelRobot, b: DuelRobot, controls: Record<DuelSide, SumoControl>): Fight {
  const names = a.name === b.name ? { a: `${a.name} (azul)`, b: `${b.name} (vermelho)` } : { a: a.name, b: b.name };
  return { id: crypto.randomUUID(), robots: { a, b }, names, seed: crypto.getRandomValues(new Uint32Array(1))[0] >>> 1, controls };
}

function RobotSelect({ label, value, onChange }: { label: string; value: string; onChange: (id: string) => void }) {
  const projects = useProjectStore((s) => s.projects);
  const garage = useGarage((s) => s.robots);
  const groups = [
    { label: 'Meus robôs', items: garage },
    ...LEVELS.map((level) => ({ label: `Robôs da casa, nível ${LEVEL_TEXT[level].name.toLowerCase()}`, items: HOUSE_ROBOTS.filter((r) => r.level === level) })),
    { label: 'Meus projetos', items: projects.map((p) => ({ id: p.projectId, name: p.name })) },
  ].filter((g) => g.items.length > 0);
  return (
    <label className="block space-y-1">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={FIELD}>
        {groups.map((g) => (
          <optgroup key={g.label} label={g.label}>
            {g.items.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}

interface CornerProps {
  side: DuelSide;
  robotId: string;
  control: SumoControl;
  onRobot: (id: string) => void;
  onControl: (control: SumoControl) => void;
  onEdit: (robot: SumoRobot) => void;
}

/** Um lado do dojô: o robô, quem comanda e a porta da oficina. */
function Corner({ side, robotId, control, onRobot, onControl, onEdit }: CornerProps) {
  const garage = useGarage((s) => s.robots);
  const house = HOUSE_ROBOTS.find((r) => r.id === robotId);
  const own = garage.find((r) => r.id === robotId);
  const known = own ?? house;
  const [fromProject, setFromProject] = useState<{ id: string; build?: SumoBuild; massG?: number; why?: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const full = garage.length >= GARAGE_MAX;

  useEffect(() => {
    setDeleting(false);
    if (known) return;
    let alive = true;
    robotOf(robotId).then(
      (r) => alive && setFromProject({ id: robotId, build: r.build, massG: r.project?.massGrams }),
      (err: unknown) => alive && setFromProject({ id: robotId, why: err instanceof Error ? err.message : String(err) }),
    );
    return () => {
      alive = false;
    };
  }, [robotId, known]);

  const project = !known && fromProject?.id === robotId ? fromProject : null;
  const build = known?.build ?? project?.build;
  const spec = build && sumoSpec(build, project?.massG);
  return (
    <section aria-label={`Lado ${SIDE_NAME[side].toLowerCase()}`} data-testid={`duel-corner-${side}`} className="rounded-md bg-panel flex flex-col">
      <h3 className="px-4 pt-3 font-medium flex items-center gap-2">
        <i className="w-3 h-3 rounded-full" style={{ background: DUEL_COLORS[side] }} />
        {SIDE_NAME[side]}
      </h3>
      <div className="h-48 grid">
        {build ? <SumoPreview build={build} color={DUEL_COLORS[side]} /> : <p className="self-center px-6 text-center text-ink-2">{project?.why ?? 'Abrindo o projeto…'}</p>}
      </div>
      <div className="p-4 pt-2 space-y-3 flex-1 flex flex-col">
        <RobotSelect label="Robô" value={robotId} onChange={onRobot} />
        {side === 'b' && (
          <div role="group" aria-label="Sortear adversário por nível" className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1">Sortear</span>
            {LEVELS.map((level) => (
              <button
                key={level}
                type="button"
                data-testid={`duel-level-${level}`}
                aria-pressed={house?.level === level}
                className={`min-h-8 px-3 rounded border ${house?.level === level ? 'border-accent bg-accent/15 text-accent-ink' : 'border-line bg-raised'}`}
                onClick={() => {
                  const list = HOUSE_ROBOTS.filter((r) => r.level === level && r.id !== robotId);
                  if (list.length > 0) onRobot(list[Math.floor(Math.random() * list.length)].id);
                }}
              >
                {LEVEL_TEXT[level].name}
              </button>
            ))}
          </div>
        )}
        {build && spec && (
          <p className="text-ink-2">
            {house && !own ? `${house.summary} ` : ''}
            {build.blade === 'nenhuma' ? 'Sem garra' : `Garra: ${SUMO_FRONTS[sumoFrontId(build)].name}`}. {SUMO_MOTORS[build.motor].name}, {Math.round(spec.massG)} g, até {spec.topSpeedMs.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} m/s.
          </p>
        )}
        <ControlSelect label="Quem comanda" value={control} onChange={onControl} />
        <div className="flex flex-wrap gap-2 mt-auto">
          {own && (
            <button type="button" className={PLAIN} onClick={() => onEdit(own)}>
              Editar robô
            </button>
          )}
          {known && (
            <button
              type="button"
              disabled={full}
              className={PLAIN}
              onClick={() => onEdit({ id: crypto.randomUUID(), name: `${known.name.slice(0, 50)} (cópia)`, build: known.build, strategy: known.strategy, code: known.code })}
            >
              {own ? 'Duplicar' : 'Copiar e editar'}
            </button>
          )}
          <button
            type="button"
            disabled={full}
            className={PLAIN}
            onClick={() => onEdit({ id: crypto.randomUUID(), name: 'Meu robô', build: DEFAULT_SUMO_BUILD, strategy: DEFAULT_STRATEGY, code: null })}
          >
            Novo robô
          </button>
          {own && (
            <button type="button" className={PLAIN} onClick={() => (deleting ? useGarage.getState().remove(own.id) : setDeleting(true))}>
              {deleting ? 'Apagar de vez' : 'Apagar'}
            </button>
          )}
        </div>
        {full && <p className="text-ink-2">A oficina guarda até {GARAGE_MAX} robôs. Apague um para criar outro.</p>}
      </div>
    </section>
  );
}

export function DuelArena() {
  const projects = useProjectStore((s) => s.projects);
  const signedIn = useCloudStore((s) => s.phase === 'ready');
  const garage = useGarage((s) => s.robots);
  const saved = useGarage((s) => s.saved);
  const loose = useGarage((s) => s.loose.length);
  const [mine, setMine] = useState(() => garage[0]?.id ?? projects.find((p) => p.category === 'sumo')?.projectId ?? 'casa-relampago');
  const [other, setOther] = useState('casa-sentinela');
  const [controls, setControls] = useState(AUTONOMOUS);
  const [editing, setEditing] = useState<{ side: DuelSide; robot: SumoRobot } | null>(null);
  const [mode, setMode] = useState<'free' | 'cup' | 'league'>('free');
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
    return () => {
      usePhone.getState().close();
      if (before instanceof HTMLElement) before.focus();
    };
  }, []);

  // Robô ou projeto apagado: volta para um que existe
  useEffect(() => {
    const exists = (id: string) => sumoRobot(id) !== undefined || projects.some((p) => p.projectId === id);
    if (!exists(mine)) setMine('casa-relampago');
    if (!exists(other)) setOther('casa-sentinela');
  }, [garage, projects, mine, other]);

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
    useUiStore.getState().setDuelOpen(false);
  };
  // Sair pelo botão, pelo Início ou pelo voltar do navegador avisa a sala do mesmo jeito
  const inRoom = useRef(roomId);
  useEffect(() => void (inRoom.current = roomId), [roomId]);
  useEffect(
    () => () => {
      if (inRoom.current) void duels.leave(inRoom.current).catch(() => undefined);
    },
    [],
  );
  useInnerBack(editing !== null, () => setEditing(null));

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
          const robots = { a: readDuelRobot(next.robots.a), b: readDuelRobot(next.robots.b) };
          bout.current = next.bout;
          setSeen(null);
          setError(null);
          setFight({
            id: `${roomId}:${next.bout}`,
            robots,
            names: { a: next.names.a ?? 'Azul', b: next.names.b ?? 'Vermelho' },
            seed: next.seed,
            controls: AUTONOMOUS,
          });
        }
      } catch (err) {
        if (!alive) return;
        if (err instanceof Error && err.message === 'no_duel') {
          reset();
          return setError('O outro competidor saiu e a sala foi fechada.');
        }
        setError(err instanceof Error && err.name === 'ZodError' ? 'O robô do outro lado veio com defeito ou de uma versão antiga do site. Peça para ele recarregar a página e mandar de novo.' : cloudErrorText(err));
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
        {!editing && (
          <>
            <button type="button" aria-label="Voltar" title="Voltar" onClick={exit} className="h-9 min-w-9 px-2 shrink-0 rounded flex items-center justify-center gap-1.5 text-ink-2 hover:bg-raised hover:text-ink">
              <ArrowLeft className="w-4 h-4" />
              <span className="max-sm:hidden">Voltar</span>
            </button>
            <button type="button" data-testid="duel-start" aria-label="Início" title="Início" onClick={() => void goStart()} className="h-9 min-w-9 px-2 shrink-0 rounded flex items-center justify-center gap-1.5 text-ink-2 hover:bg-raised hover:text-ink">
              <House className="w-4 h-4" />
              <span className="max-sm:hidden">Início</span>
            </button>
          </>
        )}
        <h2 className={`text-[14px] font-medium whitespace-nowrap ${!editing && !fight && !roomId ? 'max-sm:sr-only' : ''}`}>{editing ? 'Oficina de sumô' : 'Duelo de sumô'}</h2>
        {!editing && !fight && !roomId && (
          <div role="group" aria-label="Tipo de disputa" className="sm:ml-2 flex gap-1">
            {(
              [
                ['free', 'Luta livre'],
                ['cup', 'Campeonato'],
                ['league', 'Torneio'],
              ] as const
            ).map(([id, name]) => (
              <button key={id} type="button" data-testid={`duel-mode-${id}`} aria-pressed={mode === id} onClick={() => setMode(id)} className={`h-9 px-3 rounded whitespace-nowrap ${mode === id ? 'bg-raised font-medium' : 'text-ink-2 hover:text-ink'}`}>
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
      {fight && <DuelFight key={fight.id} robots={fight.robots} names={fight.names} seed={fight.seed} controls={fight.controls} onDone={finish} />}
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
                setFight(localFight(robot, fight.robots.b, fight.controls));
              })
            }
          >
            {sent ? 'Esperando o outro aceitar…' : 'Revanche'}
          </button>
          {!roomId && (
            <button type="button" className={PLAIN} onClick={reset}>
              Voltar à oficina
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
      {editing && (
        <SumoWorkshop
          key={editing.robot.id}
          start={editing.robot}
          color={DUEL_COLORS[editing.side]}
          onCancel={() => setEditing(null)}
          onSave={(robot) => {
            useGarage.getState().put(robot);
            (editing.side === 'a' ? setMine : setOther)(robot.id);
            setEditing(null);
          }}
        />
      )}
      {mode === 'cup' && !fight && !roomId && !editing && (
        <div className="flex-1 min-h-0 overflow-y-auto flex flex-col">
          <SumoCup
            robotId={mine}
            load={robotOf}
            picker={<RobotSelect label="Seu robô" value={mine} onChange={setMine} />}
            onEdit={(() => {
              const own = garage.find((r) => r.id === mine);
              return own ? () => setEditing({ side: 'a', robot: own }) : null;
            })()}
          />
        </div>
      )}
      {mode === 'league' && !fight && !roomId && !editing && (
        <div className="flex-1 min-h-0 overflow-y-auto flex flex-col">
          <SumoLeague load={robotOf} first={mine} picker={(value, onChange) => <RobotSelect label="Robô" value={value} onChange={onChange} />} />
        </div>
      )}
      {mode === 'free' && !fight && !roomId && !editing && (
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-[960px] mx-auto p-4 sm:p-6 space-y-5">
            {!saved && (
              <p role="alert" className="text-warn-ink">
                O navegador não deixou guardar o robô. Ele some quando esta página fechar.
              </p>
            )}
            <div className="grid md:grid-cols-2 gap-4">
              {(['a', 'b'] as const).map((side) => (
                <Corner
                  key={side}
                  side={side}
                  robotId={side === 'a' ? mine : other}
                  control={controls[side]}
                  onRobot={side === 'a' ? setMine : setOther}
                  onControl={(next) => {
                    const rival = side === 'a' ? 'b' : 'a';
                    const taken = !shareable(next) && controls[rival] === next;
                    setControls({ ...controls, [side]: next, ...(taken ? { [rival]: 'program' } : {}) });
                  }}
                  onEdit={(robot) => setEditing({ side, robot })}
                />
              ))}
            </div>
            <PhoneLink sides={(['a', 'b'] as const).filter((side) => controls[side] === 'phone')} />
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <button
                type="button"
                disabled={busy}
                data-testid="duel-local"
                className={PRIMARY}
                onClick={() => void attempt(async () => setFight(localFight(await robotOf(mine), await robotOf(other), controls)))}
              >
                Começar luta
              </button>
              <p className="text-ink-2">
                {controls.a === 'program' && controls.b === 'program' ? 'Categoria autônomo: os dois lutam pelo programa.' : 'Categoria rádio controle: há uma pessoa no comando.'}
              </p>
            </div>

            <SumoTraining robotId={mine} load={robotOf} />

            <section className="p-4 rounded-md bg-panel space-y-3">
              <h3 className="font-medium">Contra outra pessoa, pela internet</h3>
              {signedIn ? (
                <>
                  <p className="text-ink-2">
                    Vai o robô do lado azul, sempre pelo programa. O outro lado vê seu nome, o robô e as peças. Seu código e seu circuito não são enviados.
                  </p>
                  <div className="flex flex-wrap gap-3 items-end">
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
                      <label className="space-y-1">
                        <span>Ou entre com o código da sala</span>
                        <input required autoComplete="off" maxLength={12} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className={FIELD} />
                      </label>
                      <button type="submit" disabled={busy} className={PLAIN}>
                        Entrar
                      </button>
                    </form>
                  </div>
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
                <p className="text-ink-2">Este site ainda não tem contas ligadas. Lute neste computador.</p>
              )}
            </section>

            <details>
              <summary className="cursor-pointer">Regras da luta</summary>
              <ul className="mt-2 pl-5 list-disc space-y-1 text-ink-2">
                <li>Dojô de 77 cm com borda branca de 2,5 cm. Robô de até {SUMO_MAX_GRAMS} g e 10 × 10 cm na largada. Depois, braços e bandeiras podem abrir; confira o regulamento da sua competição.</li>
                <li>Melhor de três rodadas de até {DUEL_ROUND_SEC} segundos. Todos ficam parados 5 segundos antes da largada.</li>
                <li>Perde a rodada quem encostar primeiro fora do dojô.</li>
                <li>Largada de frente na primeira rodada, lado a lado na segunda e de costas na terceira.</li>
                <li>Se os dois travarem ou caírem juntos, o juiz recomeça até {DUEL_RESTARTS} vezes. Depois vence quem empurrou mais.</li>
              </ul>
            </details>
            <p className="text-ink-2">
              {signedIn ? 'Os robôs da oficina ficam na sua conta e abrem em qualquer computador.' : 'Os robôs da oficina ficam guardados neste navegador.'}
            </p>
            {signedIn && loose > 0 && (
              <div className="flex flex-wrap items-center gap-3">
                <p>{loose === 1 ? 'Há 1 robô' : `Há ${loose} robôs`} só neste computador. Se for seu, guarde na conta.</p>
                <button type="button" data-testid="sumo-adopt" disabled={garage.length >= GARAGE_MAX} className={PLAIN} onClick={() => useGarage.getState().adopt()}>
                  Guardar na conta
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
