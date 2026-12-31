import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, Check, CircleDashed, Play, RotateCcw, X, House } from 'lucide-react';
import type { FirmwareLanguage } from '@lacor/schema';
import { CATALOG_BY_ID } from '@lacor/catalog';
import { isPartKey, useOf, type PartKey } from '../challenges/parts.js';
import { isSpotId, spotOf, spotsIn, type Device } from '../challenges/places.js';
import { useChallengeProgress } from '../challenges/progress.js';
import { findChallenge, nextChallenge, sceneOf, SCENES } from '../challenges/scenes.js';
import { beginChallenge, changePicks, tryAtHome } from '../challenges/session.js';
import { pickProblems, type Trial, type TrialFrame, type TrialStart } from '../challenges/trial.js';
import { LEVELS, type Challenge, type Pick } from '../challenges/types.js';
import { useProjectStore } from '../project/useProjectStore.js';
import { audioEngine } from '../sim/audioEngine.js';
import { goStart } from '../project/trail.js';
import { useUiStore } from '../store/useUiStore.js';
import { HouseView } from './HouseView.js';
import { Thumb } from './Thumb.js';

/** Tempo de processador que a placa simulada pode gastar por quadro. Acima disso o teste anda mais devagar, sem travar a tela. */
const BUDGET_MS = 12;
const SLICE_MS = 8;

const PRIMARY = 'w-full min-h-11 px-4 rounded-md bg-accent-solid hover:bg-accent-solid/85 text-white text-[14px] font-medium disabled:opacity-50';
const PLAIN = 'w-full min-h-10 px-4 rounded-md bg-raised hover:bg-raised/70 text-[13px]';
export const LANGUAGE_NAMES: Record<FirmwareLanguage, string> = { blocks: 'Blocos', python: 'Python', cpp: 'C++' };

/** As escolhas gravadas no projeto, se ainda valem. */
export function readPicks(challenge: Challenge, saved: Array<{ part: string; spot: string }> | undefined): Pick[] | null {
  if (!saved || saved.length !== challenge.sensors.length) return null;
  const picks = saved.flatMap((p) => (isPartKey(p.part) && isSpotId(p.spot) ? [{ part: p.part, spot: p.spot }] : []));
  return picks.length === saved.length ? picks : null;
}

export function PartThumb({ part, size = 56 }: { part: PartKey; size?: number }) {
  const { componentId, attrs } = useOf(part);
  return (
    <Thumb
      cacheKey={`parte-${part}`}
      load={() => ({ parts: [{ instanceId: part, componentId, label: '', positionMm: [0, 0], rotationDeg: 0, attrs: { ...CATALOG_BY_ID[componentId].defaultAttrs, ...attrs } }], wires: [] })}
      width={size}
      height={size}
      fallback={<span />}
    />
  );
}

function showLesson(id: string): void {
  const ui = useUiStore.getState();
  ui.openLesson(`projeto:${id}`);
  ui.setHomeArea('learn');
  ui.setStage(null);
  if (!useProjectStore.getState().homeOpen) void useProjectStore.getState().openHome();
}

function Plan({ challenge, saved }: { challenge: Challenge; saved: Pick[] | null }) {
  const busy = useProjectStore((s) => s.busy);
  const [draft, setDraft] = useState<Array<Partial<Pick>>>(() => saved ?? challenge.sensors.map(() => ({})));
  const [role, setRole] = useState(0);
  const [language, setLanguage] = useState<FirmwareLanguage>(challenge.language.best);
  const change = (patch: Partial<Pick>, index = role) => setDraft((all) => all.map((p, i) => (i === index ? { ...p, ...patch } : p)));
  const ready = draft.every((p): p is Pick => Boolean(p.part && p.spot));
  const current = draft[role];
  const { house } = challenge.phases[0];
  const scene = sceneOf(challenge);
  const go = () => {
    if (!ready) return;
    if (saved) {
      changePicks(challenge, saved, draft as Pick[]);
      useUiStore.getState().setStage(null);
    } else void beginChallenge(challenge, draft as Pick[], language);
  };

  return (
    <>
      <div className="flex-1 min-h-0 min-w-0">
        <HouseView scene={scene} placed={draft} chosen={current.spot} onSpot={(spot) => change({ spot })} live={() => ({ house, devices: {}, moving: false })} />
      </div>
      <aside className="lg:w-[380px] max-lg:max-h-[58%] shrink-0 overflow-y-auto bg-panel border-line max-lg:border-t lg:border-l p-4 text-[13px]">
        <p className="text-[14px] leading-relaxed">“{challenge.brief}”</p>
        <p className="mt-3 text-ink-2 leading-snug">
          <span className="text-ink font-medium">O que precisa acontecer: </span>
          {challenge.goal}
        </p>
        <button type="button" data-testid="stage-lesson" onClick={() => showLesson(challenge.id)} className="mt-2 min-h-9 -ml-1.5 px-1.5 rounded flex items-center gap-1.5 text-accent-ink hover:bg-raised">
          <BookOpen className="w-4 h-4" />
          Ver a aula deste projeto
        </button>

        {challenge.sensors.length > 1 && (
          <div role="tablist" aria-label="Sensores do projeto" className="mt-5 flex gap-1">
            {challenge.sensors.map((s, i) => (
              <button key={s.ask} type="button" role="tab" aria-selected={role === i} onClick={() => setRole(i)} className={`flex-1 min-h-10 px-2 rounded-md text-left leading-tight ${role === i ? 'bg-accent/15 font-medium' : 'bg-raised text-ink-2'}`}>
                Sensor {i + 1}
                {draft[i].part && draft[i].spot && <Check aria-label="escolhido" className="inline ml-1.5 w-3.5 h-3.5 text-ok-ink" />}
              </button>
            ))}
          </div>
        )}

        <h2 className="mt-5 text-[14px] font-medium">{challenge.sensors[role].ask}</h2>
        <ul className="mt-2 space-y-1.5">
          {challenge.sensors[role].options.map((key) => (
            <li key={key}>
              <button
                type="button"
                data-testid={`pick-${key}`}
                aria-pressed={current.part === key}
                onClick={() => change({ part: key })}
                className={`w-full p-2 rounded-md flex items-center gap-3 text-left border ${current.part === key ? 'border-accent bg-accent/10' : 'border-transparent bg-raised hover:bg-raised/70'}`}
              >
                <PartThumb part={key} />
                <span>
                  <span className="block font-medium">{useOf(key).label}</span>
                  <span className="block text-ink-2 leading-snug">{useOf(key).does}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>

        <label className="mt-5 block text-[14px] font-medium" htmlFor="lugar">
          Em que lugar {SCENES[scene].of} ele fica?
        </label>
        <select
          id="lugar"
          data-testid="pick-spot"
          value={current.spot ?? ''}
          onChange={(e) => isSpotId(e.target.value) && change({ spot: e.target.value })}
          className="mt-2 w-full h-10 px-2.5 rounded-md bg-input border border-line text-[13px]"
        >
          <option value="" disabled>
            Toque em um ponto do cenário ou escolha aqui
          </option>
          {spotsIn(scene).map((id) => (
            <option key={id} value={id}>
              {spotOf(id).name}
            </option>
          ))}
        </select>
        {current.spot && <p className="mt-2 text-ink-2 leading-snug">Este lugar {spotOf(current.spot).trait}.</p>}

        {!saved && (
          <>
            <h2 className="mt-5 text-[14px] font-medium">Como você quer programar?</h2>
            <div role="radiogroup" aria-label="Linguagem" className="mt-2 grid grid-cols-3 gap-1.5">
              {(['blocks', 'python', 'cpp'] as const).map((id) => (
                <button key={id} type="button" role="radio" aria-checked={language === id} data-testid={`lang-${id}`} onClick={() => setLanguage(id)} className={`min-h-10 rounded-md border ${language === id ? 'border-accent bg-accent/10 font-medium' : 'border-transparent bg-raised hover:bg-raised/70'}`}>
                  {LANGUAGE_NAMES[id]}
                </button>
              ))}
            </div>
            <p className="mt-2 text-ink-2 leading-snug">
              Sugestão: {LANGUAGE_NAMES[challenge.language.best]}. {challenge.language.why}
            </p>
          </>
        )}
        <button type="button" data-testid="stage-go" disabled={!ready || busy} onClick={go} className={`${PRIMARY} mt-6`}>
          {saved ? 'Guardar e voltar à bancada' : 'Montar na bancada'}
        </button>
        {!ready && <p className="mt-2 text-center text-ink-2">Escolha a peça e o lugar{challenge.sensors.length > 1 ? ' de cada sensor' : ''}.</p>}
      </aside>
    </>
  );
}

const valueText = (part: PartKey, value: number | boolean): string => {
  const { shows, unit } = useOf(part);
  return typeof value === 'boolean' ? `${shows}: ${value ? 'sim' : 'não'}` : `${shows}: ${String(value).replace('.', ',')}${unit}`;
};

function Test({ challenge, picks }: { challenge: Challenge; picks: Pick[] }) {
  const finish = useChallengeProgress((s) => s.finish);
  const { setStage } = useUiStore.getState();
  const [run, setRun] = useState(0);
  const [fast, setFast] = useState(false);
  const [start, setStart] = useState<TrialStart | null>(null);
  // Também para a simulação da bancada, por isso fora da montagem da tela
  useEffect(() => setStart(tryAtHome(challenge, picks)), [challenge, picks, run]);
  const trial: Trial | null = start?.ok ? start.trial : null;
  const [frame, setFrame] = useState<TrialFrame | null>(null);
  const speed = useRef(1);
  speed.current = fast ? 3 : 1;
  const shown = useRef('');
  const wrongPicks = pickProblems(challenge, picks);

  useEffect(() => {
    shown.current = '';
    setFrame(trial?.frame ?? null);
    return () => audioEngine.setBuzzerActive(false);
  }, [trial]);

  const live = (dt: number) => {
    const until = performance.now() + BUDGET_MS;
    for (let left = dt * 1000 * speed.current; trial && !trial.done && left > 0 && performance.now() < until; left -= SLICE_MS) trial.advance(Math.min(left, SLICE_MS));
    const now = trial?.frame;
    const at = Math.min(now?.phase ?? 0, challenge.phases.length - 1);
    const devices: Partial<Record<Device, number>> = {};
    for (const { part, device } of challenge.outputs) devices[device] = trial?.done ? 0 : (now?.outputs[part] ?? 0);
    audioEngine.setBuzzerActive(Boolean(trial && !trial.done && (now?.outputs.buzzer ?? 0) > 0.05));
    const key = `${now?.phase}`;
    if (now && key !== shown.current) {
      shown.current = key;
      queueMicrotask(() => setFrame({ ...now, results: [...now.results] }));
    }
    return { house: challenge.phases[at].house, devices, moving: Boolean(trial && !trial.done) };
  };

  const results = frame?.results ?? [];
  const done = results.length === challenge.phases.length;
  const passed = done && results.every((r) => r.ok);
  useEffect(() => {
    if (passed) finish(challenge.id);
  }, [passed, challenge.id, finish]);
  const now = Math.min(frame?.phase ?? 0, challenge.phases.length - 1);
  const next = nextChallenge(challenge);
  const place = SCENES[sceneOf(challenge)];

  return (
    <>
      <div className="relative flex-1 min-h-0 min-w-0">
        <HouseView scene={sceneOf(challenge)} placed={picks} live={live} />
        {trial && (
          <div className="absolute inset-x-0 top-3 flex justify-center px-3 pointer-events-none">
            <p className="max-w-full px-4 py-2 rounded-md bg-black/75 text-white text-[14px] text-center" aria-live="polite">
              {done ? (passed ? `${place.the} funcionou em todas as situações.` : 'O teste acabou. Veja o que falhou.') : challenge.phases[now].say}
            </p>
          </div>
        )}
        {trial && !done && (
          <ul className="absolute left-3 bottom-3 space-y-1 pointer-events-none">
            {picks.map((p, i) => {
              const felt = frame?.felt[i];
              return felt === null || felt === undefined ? null : (
                <li key={i} className="px-2.5 py-1 rounded bg-black/70 text-white text-[12px] tabular-nums">
                  {valueText(p.part, felt)}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <aside className="lg:w-[380px] max-lg:max-h-[50%] shrink-0 overflow-y-auto bg-panel border-line max-lg:border-t lg:border-l p-4 text-[13px]" data-testid="trial-panel">
        {start && !start.ok ? (
          <div role="alert">
            <h2 className="text-[15px] font-medium">Ainda não dá para testar</h2>
            <p className="mt-2 leading-snug">{start.error}</p>
            <button type="button" className={`${PRIMARY} mt-4`} onClick={() => setStage(null)}>
              {start.where === 'code' ? 'Corrigir o código' : 'Corrigir na bancada'}
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <h2 className="flex-1 text-[15px] font-medium">Teste {place.at}</h2>
              <button type="button" aria-pressed={fast} onClick={() => setFast(!fast)} className={`h-8 px-2.5 rounded ${fast ? 'bg-accent/20 text-accent-ink' : 'bg-raised text-ink-2'}`}>
                3× mais rápido
              </button>
            </div>
            <ol className="mt-3 space-y-2.5">
              {challenge.phases.map((phase, i) => {
                const result = results[i];
                return (
                  <li key={phase.say} data-testid={`phase-${i}`} data-state={result ? (result.ok ? 'ok' : 'fail') : i === now ? 'now' : 'wait'} className="flex gap-2.5">
                    <span className={`mt-px w-[18px] h-[18px] shrink-0 rounded-full grid place-items-center ${result ? (result.ok ? 'bg-ok/20 text-ok-ink' : 'bg-danger/20 text-danger-ink') : i === now ? 'bg-accent-solid text-white' : 'bg-raised text-ink-2'}`}>
                      {result ? result.ok ? <Check aria-label="Certo" className="w-3 h-3" /> : <X aria-label="Falhou" className="w-3 h-3" /> : i === now ? <Play aria-hidden className="w-2.5 h-2.5" /> : <CircleDashed aria-hidden className="w-3 h-3" />}
                    </span>
                    <div className="leading-snug">
                      <span className={result || i === now ? '' : 'text-ink-2'}>{phase.say}</span>
                      {result?.problems.map((p) => (
                        <p key={p} className="mt-0.5 text-danger-ink">
                          {p}
                        </p>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ol>
            {done && (
              <div role="status" className="mt-5 pt-4 border-t border-line">
                {passed ? (
                  <>
                    <h3 className="text-[15px] font-medium text-ok-ink">Projeto concluído</h3>
                    {challenge.sensors.map((s) => (
                      <p key={s.ask} className="mt-2 leading-snug">
                        {s.why}
                      </p>
                    ))}
                    {next && (
                      <button type="button" className={`${PRIMARY} mt-4`} onClick={() => setStage({ challengeId: next.id, mode: 'plan' })}>
                        Próximo: {next.title}
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <h3 className="text-[15px] font-medium">{wrongPicks.length ? 'O problema começa na escolha' : 'O que olhar agora'}</h3>
                    {wrongPicks.length ? (
                      wrongPicks.map((p) => (
                        <p key={p} className="mt-2 leading-snug">
                          {p}
                        </p>
                      ))
                    ) : (
                      <p className="mt-2 leading-snug">A peça e o lugar estão certos. Confira os fios e a parte do código que decide a situação em vermelho.</p>
                    )}
                    <button type="button" data-testid="trial-fix" className={`${PRIMARY} mt-4`} onClick={() => setStage(wrongPicks.length ? { challengeId: challenge.id, mode: 'plan' } : null)}>
                      {wrongPicks.length ? 'Escolher de novo' : 'Voltar à bancada'}
                    </button>
                  </>
                )}
                <button type="button" data-testid="trial-again" className={`${PLAIN} mt-2 flex items-center justify-center gap-2`} onClick={() => setRun(run + 1)}>
                  <RotateCcw className="w-4 h-4" />
                  Ver de novo
                </button>
              </div>
            )}
          </>
        )}
      </aside>
    </>
  );
}

/** Tela cheia do cenário: escolher peça e lugar e, depois de montar, ver tudo funcionando. */
export function ChallengeStage() {
  const stage = useUiStore((s) => s.stage);
  const open = useProjectStore((s) => s.currentChallenge);
  const homeOpen = useProjectStore((s) => s.homeOpen);
  const challenge = findChallenge(stage?.challengeId);
  const close = () => useUiStore.getState().setStage(null);
  const mine = !homeOpen && open?.id === challenge?.id ? open : null;
  const saved = useMemo(() => (challenge ? readPicks(challenge, mine?.picks) : null), [challenge, mine]);
  const dialog = useRef<HTMLDivElement | null>(null);
  useEffect(() => dialog.current?.focus(), []);
  if (!stage || !challenge) return null;
  return (
    <div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-label={challenge.title}
      tabIndex={-1}
      data-testid="challenge-stage"
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Escape') close();
      }}
      className="fixed inset-0 z-50 bg-canvas flex flex-col outline-none"
    >
      <header className="h-13 shrink-0 px-2 bg-panel border-b border-line flex items-center gap-2">
        <button type="button" data-testid="stage-close" onClick={close} className="h-10 px-3 rounded-md flex items-center gap-2 text-[13px] text-ink-2 hover:bg-raised hover:text-ink">
          <ArrowLeft className="w-4 h-4" />
          Voltar
        </button>
        <button type="button" data-testid="stage-start" aria-label="Início" title="Início" onClick={() => void goStart()} className="h-10 px-3 rounded-md flex items-center gap-2 text-[13px] text-ink-2 hover:bg-raised hover:text-ink">
          <House className="w-4 h-4" />
          <span className="max-sm:hidden">Início</span>
        </button>
        <h1 className="flex-1 min-w-0 truncate text-[15px] font-medium">{challenge.title}</h1>
        <span className="px-2 text-[13px] text-ink-2">{LEVELS[challenge.level]}</span>
      </header>
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
        {stage.mode === 'test' && saved ? <Test key={challenge.id} challenge={challenge} picks={saved} /> : <Plan key={challenge.id} challenge={challenge} saved={saved} />}
      </div>
    </div>
  );
}
