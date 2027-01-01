import { useCallback, useEffect, useState } from 'react';
import { classes, cloudErrorText, type ClassSummary } from '../cloud/classes.js';
import { races, type ChallengeDetail, type ChallengeRow, type ChallengeSummary } from '../cloud/races.js';
import { useCloudStore } from '../cloud/useCloudStore.js';
import { PROJECT_TEMPLATES } from '../project/templates.js';
import { useInnerBack } from '../project/trail.js';
import { useProjectStore } from '../project/useProjectStore.js';
import { robotById } from '../race/robots.js';
import { resultText, runRace, type RaceOutcome } from '../race/run.js';
import { useLabStore } from '../store/useLabStore.js';
import { useLegoStore } from '../store/useLegoStore.js';
import { DUEL_COLORS } from '../sumo/colors.js';
import { ConfirmButton } from './ConfirmButton.js';
import { RaceReplay } from './RaceReplay.js';
import { RobotSelect } from './RaceArena.js';
import { TrackOptions, readyTrackName } from './TrackOptions.js';

const PLAIN = 'min-h-9 px-3 rounded bg-raised hover:bg-raised/70 disabled:opacity-60';
const PRIMARY = 'min-h-9 px-4 rounded bg-accent-solid text-white font-medium disabled:opacity-60';
const FIELD = 'w-full h-9 px-2.5 rounded bg-input border border-line text-[13px]';
const when = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const deadline = ({ dueAt, open }: { dueAt: string; open: boolean }) => `${open ? 'Até' : 'Terminou em'} ${when.format(new Date(dueAt))}`;

/** Data e hora locais no formato do campo, daqui a uma semana. */
function nextWeek(): string {
  const d = new Date(Date.now() + 7 * 86_400_000);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function NewChallenge({ teaching, everyone, onCreate }: { teaching: ClassSummary[]; everyone: boolean; onCreate: (title: string, track: string, due: string, classId: string | null) => Promise<void> }) {
  const [title, setTitle] = useState('');
  const [track, setTrack] = useState('chicane_s');
  const [due, setDue] = useState(nextWeek);
  const [to, setTo] = useState(everyone ? '' : teaching[0].id);
  const own = useLegoStore((s) => s.config.track);
  return (
    <details className="p-4 rounded-md bg-panel">
      <summary className="cursor-pointer font-medium" data-testid="challenge-new">
        Lançar um desafio
      </summary>
      <form
        className="mt-3 grid sm:grid-cols-2 gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void onCreate(title, track, new Date(due).toISOString(), to || null);
        }}
      >
        <label className="block space-y-1">
          <span>Nome do desafio</span>
          <input required minLength={2} maxLength={60} data-testid="challenge-title" value={title} onChange={(e) => setTitle(e.target.value)} className={FIELD} />
        </label>
        <label className="block space-y-1">
          <span>Pista</span>
          <select value={track} onChange={(e) => setTrack(e.target.value)} className={FIELD}>
            <TrackOptions />
            {!readyTrackName(own) && <option value={own}>Pista do projeto aberto</option>}
          </select>
        </label>
        <label className="block space-y-1">
          <span>Termina em</span>
          <input required type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} className={FIELD} />
        </label>
        <label className="block space-y-1">
          <span>Para quem</span>
          <select value={to} onChange={(e) => setTo(e.target.value)} className={FIELD}>
            {everyone && <option value="">Todos com conta</option>}
            {teaching.map((c) => (
              <option key={c.id} value={c.id}>
                Turma {c.name}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" data-testid="challenge-create" className={`${PRIMARY} justify-self-start`}>
          Lançar
        </button>
      </form>
    </details>
  );
}

/** Desafios com prazo: cada pessoa manda quantas corridas quiser, e vale a melhor. */
export function RaceChallenges({ robotId, onRobot, onLeave }: { robotId: string; onRobot: (id: string) => void; onLeave: () => void }) {
  const siteAdmin = useCloudStore((s) => s.profile?.siteAdmin === true);
  const canTeach = useCloudStore((s) => s.canTeach);
  const [list, setList] = useState<ChallengeSummary[] | null>(null);
  const [teaching, setTeaching] = useState<ClassSummary[]>([]);
  const [detail, setDetail] = useState<ChallengeDetail | null>(null);
  const [run, setRun] = useState<{ outcome: RaceOutcome; name: string; text: string } | null>(null);
  const [share, setShare] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => setList(await races.challenges()), []);
  const attempt = useCallback(async (task: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await task();
    } catch (err) {
      setError(cloudErrorText(err));
    } finally {
      setBusy(false);
      setShare(null);
    }
  }, []);
  useEffect(() => {
    void attempt(refresh);
    if (canTeach) classes.list().then((all) => setTeaching(all.filter((c) => c.teaching)), () => undefined);
  }, [attempt, refresh, canTeach]);

  const close = () => {
    setDetail(null);
    setRun(null);
    void attempt(refresh);
  };
  useInnerBack(detail !== null, close);

  const submit = (c: ChallengeDetail) =>
    attempt(async () => {
      setRun(null);
      const robot = robotById(robotId);
      const outcome = await runRace(robot, c.track, setShare);
      const best = await races.submit(c.id, outcome, robot);
      setRun({ outcome, name: robot.name, text: `${resultText(outcome)}. ${outcome.note ? `${outcome.note} ` : ''}${best ? 'Esta é a sua melhor corrida.' : 'Sua melhor corrida continua valendo.'}` });
      setDetail(await races.challenge(c.id));
    });
  const check = (c: ChallengeDetail, row: ChallengeRow) =>
    attempt(async () => {
      setRun(null);
      const outcome = await runRace(await races.robotOf(c.id, row.userId!), c.track, setShare);
      const same = outcome.ms === row.ms && outcome.progress === row.progress;
      setRun({ outcome, name: row.name, text: same ? `Conferido: ${resultText(outcome)}, igual ao enviado.` : `Diferente: aqui deu ${resultText(outcome)}, e foi enviado ${resultText(row)}.` });
    });
  /** Abre a pista no projeto atual, ou em um novo. */
  const practice = (c: ChallengeDetail) =>
    attempt(async () => {
      const project = useProjectStore.getState();
      if (project.currentId) project.closeHome();
      else await project.createFromTemplate(PROJECT_TEMPLATES.find((t) => t.id === 'lego-spike')!);
      useLabStore.getState().setWorkspaceTab('lego');
      useLegoStore.getState().update({ track: c.track });
      onLeave();
    });

  return (
    <section data-testid="challenges" className="space-y-4">
      {error && <p role="alert" className="text-warn-ink">{error}</p>}
      {!detail && (
        <>
          {(siteAdmin || teaching.length > 0) && (
            <NewChallenge
              key={`${siteAdmin}:${teaching.length}`}
              teaching={teaching}
              everyone={siteAdmin}
              onCreate={(title, track, due, classId) =>
                attempt(async () => {
                  const id = await races.create(title, track, due, classId);
                  setDetail(await races.challenge(id));
                })
              }
            />
          )}
          {!list && !error && <p className="text-ink-2">Abrindo os desafios…</p>}
          {list?.length === 0 && <p className="text-ink-2">Nenhum desafio ainda. Quando a LACOR ou o seu professor lançar um, ele aparece aqui.</p>}
          <ul className="space-y-2">
            {list?.map((c) => (
              <li key={c.id}>
                <button type="button" data-testid="challenge" disabled={busy} onClick={() => void attempt(async () => setDetail(await races.challenge(c.id)))} className="w-full p-4 rounded-md bg-panel border border-line hover:border-accent text-left flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <span className="text-[14px] font-medium">{c.title}</span>
                  <span className="text-ink-2">{c.className ? `Turma ${c.className}` : 'Aberto a todos'}</span>
                  <span className="text-ink-2">{deadline(c)}</span>
                  <span className="sm:ml-auto">{c.place ? `Você está em ${c.place}º de ${c.runs}` : `${c.runs} ${c.runs === 1 ? 'participante' : 'participantes'}`}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {detail && (
        <>
          <button type="button" className={PLAIN} onClick={close}>
            Todos os desafios
          </button>
          <div>
            <h3 className="text-[20px] font-bold break-words">{detail.title}</h3>
            <p className="text-ink-2">
              {detail.className ? `Turma ${detail.className}` : 'Aberto a todos'}. Pista: {readyTrackName(detail.track) ?? 'desenhada por quem organiza'}. {deadline(detail)}.
            </p>
          </div>
          {detail.open && (
            <div className="p-4 rounded-md bg-panel space-y-3">
              <div className="flex flex-wrap gap-3 items-end">
                <div className="w-64 max-w-full">
                  <RobotSelect label="Seu robô" value={robotId} onChange={onRobot} />
                </div>
                <button type="button" data-testid="challenge-send" disabled={busy} className={PRIMARY} onClick={() => void submit(detail)}>
                  Correr e enviar
                </button>
                <button type="button" data-testid="challenge-practice" disabled={busy} className={PLAIN} onClick={() => void practice(detail)}>
                  Treinar nesta pista
                </button>
              </div>
              <p className="text-ink-2">Corra quantas vezes quiser: vale a melhor. Seu nome, o nome do robô e o tempo aparecem na classificação. Quem organiza pode abrir o robô e o programa para conferir.</p>
            </div>
          )}
          {share !== null && (
            <div role="status" className="space-y-1">
              <p className="text-ink-2">O robô está correndo…</p>
              <div className="h-1.5 rounded bg-raised overflow-hidden">
                <div className="h-full bg-accent-solid" style={{ width: `${Math.round(share * 100)}%` }} />
              </div>
            </div>
          )}
          {run && (
            <div className="rounded-md bg-panel overflow-hidden" data-testid="challenge-run">
              <p role="status" className="p-4 font-medium">
                {run.text}
              </p>
              <div className="h-[380px] flex">
                <RaceReplay key={run.outcome.trace.length + run.name} lanes={[{ run: run.outcome, name: run.name, color: DUEL_COLORS.a }]} track={detail.track} onEnd={() => undefined} />
              </div>
            </div>
          )}
          <h4 className="text-[14px] font-medium">Classificação</h4>
          {detail.ranking.length === 0 && <p className="text-ink-2">Ninguém correu ainda.</p>}
          <ol className="divide-y divide-line">
            {detail.ranking.map((r) => (
              <li key={r.place} className={`py-2 px-1 flex flex-wrap items-center gap-x-3 gap-y-2 ${r.me ? 'bg-accent/10' : ''}`}>
                <span className="w-8 tabular-nums">{r.place}º</span>
                <span className="flex-1 min-w-[120px] break-words">
                  {r.me ? `${r.name} (você)` : r.name}
                  <span className="block text-ink-2">{r.robot}</span>
                </span>
                <span className="tabular-nums">{resultText(r)}</span>
                {r.userId && (
                  <span className="flex flex-wrap gap-2">
                    <button type="button" disabled={busy} className={PLAIN} onClick={() => void check(detail, r)}>
                      Conferir
                    </button>
                    <ConfirmButton
                      label="Tirar"
                      confirm="Tirar da classificação"
                      onConfirm={() =>
                        void attempt(async () => {
                          await races.drop(detail.id, r.userId!);
                          setDetail(await races.challenge(detail.id));
                        })
                      }
                    />
                  </span>
                )}
              </li>
            ))}
          </ol>
          {detail.manages && (
            <div className="flex flex-wrap gap-2 pt-2 border-t border-line">
              {detail.open && (
                <ConfirmButton
                  label="Encerrar agora"
                  confirm="Encerrar e dar os pontos"
                  onConfirm={() =>
                    void attempt(async () => {
                      await races.close(detail.id);
                      setDetail(await races.challenge(detail.id));
                    })
                  }
                />
              )}
              <ConfirmButton
                label="Excluir desafio"
                confirm="Excluir com as corridas e os pontos"
                onConfirm={() =>
                  void attempt(async () => {
                    await races.remove(detail.id);
                    close();
                  })
                }
              />
            </div>
          )}
        </>
      )}
    </section>
  );
}
