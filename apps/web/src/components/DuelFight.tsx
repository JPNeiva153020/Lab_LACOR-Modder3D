import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  DUEL_ROUNDS,
  SumoDuel,
  duelScore,
  type DuelPose,
  type DuelReason,
  type DuelSide,
  type DuelTelemetry,
  type DuelWinner,
} from '@lacor/physics-arena';
import type { DuelRobot } from '@lacor/schema';
import { createFrameLoop } from '../scene/frameLoop.js';
import { TICK, mixNumber, mixPoint, mixTurn } from '../scene/motion.js';
import { applyStudioLight } from '../scene/studioLight.js';
import { disposeObjectTree } from '../scene/disposeUtils.js';
import { duelBody, duelDriver } from '../sim/duelRobot.js';
import { CONTROL_TEXT, KEYS, humanInput, type HumanInput, type SumoControl } from '../sumo/controls.js';
import { DUEL_COLORS } from '../sumo/colors.js';
import { tellPhones, usePhone } from '../sumo/phone.js';
import { buildDohyo } from '../sumo/dohyo.js';
import { buildSumoRobot, openFront, tiltRobot, type SumoMesh } from '../sumo/robotMesh.js';
import { Joystick } from './Joystick.js';

const SIDES = ['a', 'b'] as const;
/** Os 5 segundos parados da regra. */
const COUNTDOWN_SEC = 5;
/** Depois de cada rodada, o lance final passa de novo, devagar. */
const REPLAY_FRAMES = 100;
const REPLAY_SPEED = 0.3;
const AFTER_MS = 1200;
/** Em computador lento a luta passa devagar, em vez de travar a tela. O resultado é o mesmo. */
const FRAME_BUDGET_MS = 14;
const HIDDEN_TICK_MS = 1000;
const PANEL_MS = 120;
const SPEEDS = [
  { value: 1, label: 'Normal' },
  { value: 0.5, label: 'Metade' },
  { value: 0.25, label: 'Um quarto' },
];

interface Props {
  robots: Record<DuelSide, DuelRobot>;
  names: Record<DuelSide, string>;
  seed: number;
  controls: Record<DuelSide, SumoControl>;
  onDone: (winner: DuelWinner, score: Record<DuelSide, number>) => void;
}
interface Round {
  winner: DuelWinner;
  reason: DuelReason;
}
interface Frame {
  pose: DuelPose;
  lifted: number;
  from: DuelTelemetry['liftedFrom'];
}
const mixFrame = (a: Frame, b: Frame, k: number): Frame => ({
  ...b,
  lifted: mixNumber(a.lifted, b.lifted, k),
  pose: { ...b.pose, pos: mixPoint(a.pose.pos, b.pose.pos, k), quat: mixTurn(a.pose.quat, b.pose.quat, k), open: mixNumber(a.pose.open, b.pose.open, k) },
});
/** O filme em um instante entre dois passos: sem isto a câmera lenta passa aos pulos. */
const filmAt = (film: Record<DuelSide, Frame>[], at: number): Record<DuelSide, Frame> | undefined => {
  const i = Math.max(0, Math.min(film.length - 1, Math.floor(at)));
  const [now, next] = [film[i], film[i + 1]];
  return now && next ? { a: mixFrame(now.a, next.a, at - i), b: mixFrame(now.b, next.b, at - i) } : now;
};
type Phase = { kind: 'countdown'; left: number; again: boolean } | { kind: 'fight'; round: number; sec: number } | { kind: 'replay' } | { kind: 'over' };

export function roundText({ winner, reason }: Round, names: Record<DuelSide, string>): string {
  if (winner === 'draw') return reason === 'both' ? 'os dois saíram juntos, empate' : 'empate, ninguém empurrou mais que o outro';
  const [won, lost] = [names[winner], names[winner === 'a' ? 'b' : 'a']];
  if (reason === 'pushed') return `${won} empurrou ${lost} para fora`;
  if (reason === 'alone') return `${lost} saiu sozinho do dojô`;
  return `o juiz deu a vitória para ${won}, que empurrou mais`;
}

const dec = (v: number, digits = 1) => v.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits });

function Panel({ side, name, control, data, right }: { side: DuelSide; name: string; control: SumoControl; data: DuelTelemetry | null; right?: boolean }) {
  const phoneOn = usePhone((s) => s.on[side]);
  const state = !data
    ? 'Esperando a largada'
    : data.lifted > 0.25
      ? 'Erguido: perdeu peso nas rodas'
      : data.touching && data.slipping
        ? 'Empurrando e patinando'
        : data.touching
          ? 'Empurrando'
          : data.edges.includes(0)
            ? 'Na borda'
            : Object.values(data.eyes).includes(true)
              ? 'Vendo o adversário'
              : 'Procurando';
  const rows: [string, string][] = [
    ['Velocidade', data ? `${dec(Math.abs(data.speedMs), 2)} m/s` : '–'],
    ['Força no chão', data ? `${dec(Math.abs(data.pushN))} de ${dec(data.gripN)} N` : '–'],
    ['Erguido', data ? `${Math.round(data.lifted * 100)}%` : '–'],
  ];
  return (
    <section aria-label={name} data-testid={`duel-panel-${side}`} className={`flex-1 min-w-0 px-3 py-2 ${right ? 'border-l border-line' : ''}`}>
      <p className="truncate">{state}</p>
      <dl className="mt-1 grid grid-cols-[1fr_auto] gap-x-3 text-[12px]">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-ink-2 truncate">{label}</dt>
            <dd className="tabular-nums text-right whitespace-nowrap">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-1 text-[12px] text-ink-2 truncate">{control === 'program' ? 'Programa no comando' : control === 'phone' ? (phoneOn ? 'Celular no comando' : 'Celular desligado: leia o código de novo') : `${CONTROL_TEXT[control].name}: ${CONTROL_TEXT[control].hint}`}</p>
    </section>
  );
}

/** Roda e mostra a melhor de três. Sem pessoa no comando, depende só dos robôs e da semente. */
export function DuelFight({ robots, names, seed, controls, onDone }: Props) {
  const box = useRef<HTMLDivElement | null>(null);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [phase, setPhase] = useState<Phase>({ kind: 'countdown', left: COUNTDOWN_SEC, again: false });
  const [data, setData] = useState<Record<DuelSide, DuelTelemetry> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [speed, setSpeed] = useState(1);
  const rate = useRef(speed);
  rate.current = speed;
  const skip = useRef(false);
  const done = useRef(onDone);
  done.current = onDone;
  const [humans] = useState(
    () =>
      Object.fromEntries(
        SIDES.flatMap((side) => {
          const control = controls[side];
          return control === 'program' ? [] : [[side, humanInput(control, side)]];
        }),
      ) as Partial<Record<DuelSide, HumanInput>>,
  );

  // Na fase de captura: a janela do duelo não deixa as teclas chegarem ao resto do site
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable="true"]');
      if (e.type === 'keydown' && (typing || e.ctrlKey || e.metaKey || e.altKey)) return;
      for (const side of SIDES) {
        const control = controls[side];
        if (control !== 'wasd' && control !== 'arrows') continue;
        const move = KEYS[control][e.code];
        if (!move) continue;
        if (!typing) e.preventDefault();
        if (e.type === 'keydown') humans[side]?.held.add(move);
        else humans[side]?.held.delete(move);
      }
    };
    const drop = () => SIDES.forEach((side) => {
        humans[side]?.held.clear();
        Object.assign(humans[side]?.stick ?? {}, { forward: 0, turn: 0 });
      });
    window.addEventListener('keydown', press, true);
    window.addEventListener('keyup', press, true);
    window.addEventListener('blur', drop);
    return () => {
      window.removeEventListener('keydown', press, true);
      window.removeEventListener('keyup', press, true);
      window.removeEventListener('blur', drop);
    };
  }, [controls, humans]);

  useEffect(() => {
    const host = box.current;
    if (!host) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#141820');
    const camera = new THREE.PerspectiveCamera(36, 1, 5, 6000);
    camera.position.set(760, 560, 0);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    host.appendChild(renderer.domElement);
    applyStudioLight(scene, renderer, { extent: 700, exposure: 0.9 });
    const orbit = new OrbitControls(camera, renderer.domElement);
    orbit.target.set(0, 20, 0);
    orbit.maxPolarAngle = Math.PI / 2 - 0.04;
    orbit.minDistance = 250;
    orbit.maxDistance = 1800;
    // As setas são dos robôs, não da câmera
    orbit.enablePan = false;

    const dohyo = buildDohyo();
    scene.add(dohyo);
    const mesh = (side: DuelSide): SumoMesh => {
      const made = buildSumoRobot(robots[side].build, DUEL_COLORS[side], Boolean(robots[side].project?.sonars.length));
      scene.add(made.root);
      return made;
    };
    const visuals: Record<DuelSide, SumoMesh> = { a: mesh('a'), b: mesh('b') };

    let alive = true;
    let duel: SumoDuel | null = null;
    const results: Round[] = [];
    let attempt = 0;
    let last = performance.now();
    let owed = 0;
    let starting = false;
    let countdown = 0;
    let shown = '';
    let panelAt = 0;
    let film: Record<DuelSide, Frame>[] = [];
    let playhead = 0;
    let nextAt = 0;
    let finished = false;

    const show = (next: Phase) => {
      const key = JSON.stringify(next);
      if (key !== shown) setPhase(next);
      shown = key;
    };
    const start = async () => {
      starting = true;
      skip.current = false;
      const driver = (side: DuelSide) => humans[side]?.driver ?? duelDriver(robots[side]);
      const next = await SumoDuel.create({ a: duelBody(robots.a), b: duelBody(robots.b) }, { a: driver('a'), b: driver('b') }, seed, results.length, attempt);
      if (!alive) return next.dispose();
      duel?.dispose();
      duel = next;
      owed = nextAt = playhead = 0;
      film = [];
      countdown = COUNTDOWN_SEC;
      starting = false;
      setData(null);
    };
    const fail = (err: unknown) => {
      alive = false;
      setError(err instanceof Error ? err.message : String(err));
    };
    const capture = (d: SumoDuel): Record<DuelSide, Frame> => {
      const one = (side: DuelSide): Frame => {
        const t = d.telemetry(side);
        return { pose: d.pose(side), lifted: t.lifted, from: t.liftedFrom };
      };
      return { a: one('a'), b: one('b') };
    };
    const draw = (now: Record<DuelSide, Frame>, dt: number) => {
      for (const side of SIDES) {
        const { pose, lifted, from } = now[side];
        const v = visuals[side];
        v.root.position.set(...pose.pos);
        v.root.quaternion.set(...pose.quat);
        for (const w of v.left) w.rotation.x -= pose.wheels[0] * dt;
        for (const w of v.right) w.rotation.x -= pose.wheels[1] * dt;
        tiltRobot(v, robots[side].build, lifted, from);
        openFront(v, pose.open);
      }
    };
    const panel = (d: SumoDuel, now: number, force = false) => {
      if (!force && now - panelAt < PANEL_MS) return;
      panelAt = now;
      setData({ a: d.telemetry('a'), b: d.telemetry('b') });
    };

    const advance = (now: number) => {
      const dt = Math.min(1, (now - last) / 1000);
      last = now;
      if (!duel || starting || finished) return;
      if (countdown > 0) {
        countdown = skip.current ? 0 : countdown - dt;
        skip.current = false;
        draw(capture(duel), 0);
        return show({ kind: 'countdown', left: Math.max(1, Math.ceil(countdown)), again: attempt > 0 });
      }
      if (!duel.winner && !duel.restart) {
        const simulated = dt * rate.current;
        owed += simulated;
        const until = performance.now() + Math.max(FRAME_BUDGET_MS, dt * 500);
        try {
          while (owed >= TICK && !duel.winner && !duel.restart && performance.now() < until) {
            duel.step();
            film.push(capture(duel));
            if (film.length > REPLAY_FRAMES) film.shift();
            owed -= TICK;
          }
        } catch (err) {
          return fail(err);
        }
        owed = Math.min(owed, 1 / 30);
        // Rodada decidida: mostra o último passo, e não o meio do caminho até ele
        const ahead = duel.winner ? 1 : Math.min(1, owed / TICK);
        draw(filmAt(film, Math.max(0, film.length - 2) + ahead) ?? capture(duel), simulated);
        show({ kind: 'fight', round: results.length + 1, sec: Math.floor(duel.elapsedSec) });
        panel(duel, now);
        if (duel.winner && duel.reason) {
          results.push({ winner: duel.winner, reason: duel.reason });
          setRounds([...results]);
          panel(duel, now, true);
          nextAt = now + AFTER_MS;
          skip.current = false;
        } else if (duel.restart) {
          attempt += 1;
          void start().catch(fail);
        }
        return;
      }
      if (now < nextAt && !skip.current) return;
      if (playhead < film.length && !skip.current) {
        show({ kind: 'replay' });
        draw(filmAt(film, playhead)!, dt * REPLAY_SPEED);
        playhead += dt * 60 * REPLAY_SPEED;
        if (playhead >= film.length) nextAt = now + AFTER_MS;
        return;
      }
      const { a, b, winner } = duelScore(results.map((r) => r.winner));
      if (results.length >= DUEL_ROUNDS || Math.max(a, b) > DUEL_ROUNDS / 2) {
        finished = true;
        show({ kind: 'over' });
        draw(film.at(-1) ?? capture(duel), 0);
        return done.current(winner, { a, b });
      }
      attempt = 0;
      void start().catch(fail);
    };

    const loop = createFrameLoop({
      renderer,
      visible: () => true,
      draw: (now) => {
        if (!alive) return false;
        advance(now);
        orbit.update();
        renderer.render(scene, camera);
        return true;
      },
    });
    // Com a janela minimizada não há quadros, e o outro lado ficaria esperando o resultado.
    const hidden = setInterval(() => {
      if (alive && document.hidden) advance(performance.now());
    }, HIDDEN_TICK_MS);

    const resize = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = host;
      if (!w || !h) return;
      camera.aspect = w / h;
      // Em tela estreita, abre a lente para o dojô caber inteiro
      camera.fov = camera.aspect >= 1.2 ? 41 : Math.min(75, 49 / camera.aspect);
      camera.updateProjectionMatrix();
      loop.resize(w, h);
    });
    resize.observe(host);
    void start().catch(fail);
    loop.wake();
    return () => {
      alive = false;
      loop.stop();
      clearInterval(hidden);
      resize.disconnect();
      orbit.dispose();
      disposeObjectTree(dohyo);
      for (const side of SIDES) disposeObjectTree(visuals[side].root);
      scene.environment?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      duel?.dispose();
    };
  }, [robots, seed, humans]);

  const { a, b } = duelScore(rounds.map((r) => r.winner));
  const latest = rounds.at(-1);
  // O celular recebe o placar e a contagem
  const left = phase.kind === 'countdown' ? phase.left : null;
  useEffect(() => {
    if (controls.a !== 'phone' && controls.b !== 'phone') return;
    const won = latest?.winner;
    const text =
      left !== null
        ? `Rodada ${rounds.length + 1}: largada em ${left}`
        : phase.kind === 'fight'
          ? `Rodada ${rounds.length + 1}: lute!`
          : phase.kind === 'over'
            ? a === b ? 'Luta empatada' : `${names[a > b ? 'a' : 'b']} venceu a luta`
            : 'Replay na tela do computador';
    tellPhones({ names, a, b, text, last: won === 'a' || won === 'b' ? won : null });
  }, [controls, names, a, b, left, phase.kind, rounds.length, latest]);
  useEffect(() => () => tellPhones(null), []);
  const status = error
    ? `A luta parou: ${error}`
    : phase.kind === 'countdown'
      ? phase.again
        ? 'O juiz mandou recomeçar a rodada'
        : `Rodada ${rounds.length + 1}: ninguém se mexe até a largada`
      : phase.kind === 'fight'
        ? `Rodada ${phase.round} · ${phase.sec} s`
        : '';
  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <div className="p-3 pb-1 flex items-center justify-center gap-4 text-[14px]" data-testid="duel-score">
        <span className="flex-1 min-w-0 flex items-center gap-2">
          <i className="w-3 h-3 rounded-full shrink-0" style={{ background: DUEL_COLORS.a }} />
          <span className="truncate">{names.a}</span>
        </span>
        <strong className="text-[20px] tabular-nums shrink-0">
          {a} × {b}
        </strong>
        <span className="flex-1 min-w-0 justify-end flex items-center gap-2">
          <span className="truncate">{names.b}</span>
          <i className="w-3 h-3 rounded-full shrink-0" style={{ background: DUEL_COLORS.b }} />
        </span>
      </div>
      <p className="px-3 text-center text-ink-2 tabular-nums min-h-5">{status}</p>
      <p role="status" className="px-3 pb-2 text-center min-h-7" data-testid="duel-round">
        {latest && `Rodada ${rounds.length}: ${roundText(latest, names)}`}
      </p>
      <div className="relative flex-1 min-h-0">
        <div ref={box} className="absolute inset-0" />
        {phase.kind === 'countdown' && !error && (
          <div className="absolute inset-0 grid place-items-center pointer-events-none">
            <span data-testid="duel-countdown" className="text-[88px] font-semibold tabular-nums leading-none">
              {phase.left}
            </span>
          </div>
        )}
        {phase.kind === 'replay' && <span className="absolute left-3 top-3 px-2 py-1 rounded bg-panel">Replay em câmera lenta</span>}
        {!error && (phase.kind === 'countdown' || phase.kind === 'replay') && (
          <button type="button" data-testid="duel-skip" className="absolute right-3 top-3 min-h-9 px-3 rounded bg-raised hover:bg-raised/70" onClick={() => (skip.current = true)}>
            {phase.kind === 'replay' ? 'Pular replay' : 'Largar agora'}
          </button>
        )}
        {SIDES.map((side) => {
          const human = humans[side];
          if (!human || controls[side] === 'phone') return null;
          const right = side === 'b' || !humans.b;
          return (
            <Joystick
              key={side}
              label={`Controle de ${names[side]}`}
              color={DUEL_COLORS[side]}
              className={`absolute bottom-0 h-44 w-44 ${right ? 'right-0' : 'left-0'} ${controls[side] === 'touch' ? '' : 'hidden pointer-coarse:block'}`}
              onMove={(forward, turn) => Object.assign(human.stick, { forward, turn })}
            />
          );
        })}
      </div>
      <div className="border-t border-line flex shrink-0">
        <Panel side="a" name={names.a} control={controls.a} data={data?.a ?? null} />
        <Panel side="b" name={names.b} control={controls.b} data={data?.b ?? null} right />
      </div>
      <fieldset className="px-3 py-2 border-t border-line flex flex-wrap items-center gap-x-4 gap-y-1 shrink-0">
        <legend className="float-left mr-4 text-ink-2">Velocidade da luta</legend>
        {SPEEDS.map((s) => (
          <label key={s.value} className="flex items-center gap-1.5 cursor-pointer">
            <input type="radio" name="duel-speed" checked={speed === s.value} onChange={() => setSpeed(s.value)} className="accent-accent" />
            {s.label}
          </label>
        ))}
      </fieldset>
    </div>
  );
}
