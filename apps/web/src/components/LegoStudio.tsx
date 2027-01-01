import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Camera, CircuitBoard, Dices, Download, FastForward, PanelLeft, Play, RotateCcw, Square, StepForward } from 'lucide-react';
import { ArenaPhysicsEngine, DEFAULT_ARENA_CONFIG, decodeTiles, encodeTiles, encodeTrack, rescueMultiplier, roundUp, tileTemplate, type ArenaTelemetry } from '@lacor/physics-arena';
import { LEGO_BOARDS, LEGO_BOARD_MODULES, LEGO_CAMERAS, LEGO_HUBS, type LegoBoardModel, type LegoCameraModel, type LegoDevice } from '@lacor/schema';
import type { PythonStatus } from '@lacor/sim-kernel';
import { DEVICES, HUBS, PROGRAMS, arenaConfigOf, devicesFor, isStock, trackOf, type Brain, type LegoProgram, type ProgramId } from '../lego/config.js';
import { LegoRobot } from '../lego/robot.js';
import { disposeObjectTree } from '../scene/disposeUtils.js';
import { buildLegoRobot, type LegoRobotVisual } from '../scene/legoRobot.js';
import { ObrScoreSheet } from './ObrScoreSheet.js';
import { TileEditor } from './TileEditor.js';
import { buildArenaStageMesh, buildVictim, poseSeesaws } from '../scene/robotArenaBuilder.js';
import { mergeStatic } from '../scene/mergeStatic.js';
import { createFrameLoop } from '../scene/frameLoop.js';
import { SmoothRun, TICK, ease, mixNumber, mixTelemetry } from '../scene/motion.js';
import { applyStudioLight } from '../scene/studioLight.js';
import { useProjectStore } from '../project/useProjectStore.js';
import { CODE_WIDTH, usePrefs } from '../store/prefs.js';
import { useArenaStore } from '../store/useArenaStore.js';
import { useLegoStore } from '../store/useLegoStore.js';
import { Live, createFeed, useFeed } from './Live.js';
import { MissionPanel } from './MissionPanel.js';
import { RobotSetup } from './RobotSetup.js';
import { RobotShelf } from './RobotShelf.js';
import { TrackOptions, readyTrackName } from './TrackOptions.js';
import { FreeBuildPanel } from './FreeBuildPanel.js';
import { BOARDS, BOARD_MODULES, CAMERAS, DEFAULT_BOARD, devicesOf, layoutRobot } from '../lego/parts.js';
import { viewAheadMm } from '../lego/vision.js';
import type { Pick } from '../lego/freeBuild.js';
import { createFreeBuildTool, type FreeBuildTool } from '../scene/freeBuildTool.js';
import { VisionPanel } from './VisionPanel.js';

const LegoBlocks = lazy(() => import('./LegoBlocks.js'));
const PythonEditor = lazy(() => import('./PythonEditor.js'));

/** Altura do centro do robô parado no chão, na física. */
const GROUND_MM = 44.3;
const MAX_LINES = 200;

declare global {
  interface Window {
    __LACOR_LEGO_DEBUG__?: { run: () => void; advance: (seconds: number) => ArenaTelemetry | null };
  }
}

/** O robô em um passo da física. */
interface Shot {
  t: ArenaTelemetry;
  arm: number;
  claw: number;
}
const mixShot = (a: Shot, b: Shot, k: number): Shot => ({ t: mixTelemetry(a.t, b.t, k), arm: mixNumber(a.arm, b.arm, k), claw: mixNumber(a.claw, b.claw, k) });

interface View {
  telemetry: ArenaTelemetry | null;
  status: (PythonStatus & { brain: Brain }) | null;
  line: number;
  paused: boolean;
  variables: Array<[string, string]>;
}
const IDLE: View = { telemetry: null, status: null, line: 0, paused: false, variables: [] };

export function LegoStudio({ active }: { active: boolean }) {
  const config = useLegoStore((s) => s.config);
  const { update, setHub, plug, toggleCamera, toggleSecond, toggleBoard, loadProgram, recordProgress } = useLegoStore.getState();
  const [tiling, setTiling] = useState(false);
  const [judging, setJudging] = useState(false);
  const customTrack = useArenaStore((s) => s.config.customTrack);
  const projectName = useProjectStore((s) => s.currentName);
  const projectId = useProjectStore((s) => s.currentId);
  const { hub, ports, camera, track, mode, code, build, second, board } = config;
  const [brainTab, setBrain] = useState<Brain>(1);
  const brain: Brain = second ? brainTab : 1;
  const hasBoard = devicesOf(config).includes('board');
  const { codeSide, codeWidth, setupOpen, set: setPrefs } = usePrefs();
  const [running, setRunning] = useState(false);
  const [fast, setFast] = useState(false);
  const [follow, setFollow] = useState(true);
  // Os números da corrida redesenham só o quadro deles, e não a tela toda: isso roubava o tempo do robô na pista
  const [feed] = useState(() => createFeed<View>(IDLE));
  const setView = feed.set;
  const [lines, setLines] = useState<string[]>([]);
  const [building, setBuilding] = useState(false);
  const [magnet, setMagnet] = useState(true);
  const live = useRef({ active, running, fast, follow, building, magnet });
  live.current = { active, running, fast, follow, building, magnet };

  const containerRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);
  const outputRef = useRef<HTMLDivElement | null>(null);
  const world = useRef<{
    engine: ArenaPhysicsEngine;
    ready: boolean;
    scene: THREE.Scene;
    stage: THREE.Object3D | null;
    seesaws: THREE.Group[];
    robotMesh: LegoRobotVisual | null;
    robot: LegoRobot | null;
    /** Vítimas da Sala de Resgate, na ordem da física. */
    victims: THREE.Mesh[];
    start: [number, number];
    output: string[];
    /** Linhas de import do programa em uso. */
    imports: Set<number>;
    tool: FreeBuildTool;
    /** Aproxima a vista do robô. */
    zoom: () => void;
    wake: () => void;
    advance: (steps: number) => void;
    push: () => void;
  } | null>(null);

  const [pick, setPick] = useState<Pick | null>(null);
  const [stepMm, setStepMm] = useState(8);

  /** Rodada das vítimas: 0 é a posição de treino, as outras são sorteadas. */
  const round = useRef(0);
  const trackRef = useMemo(() => trackOf(track) ?? 'chicane_s', [track]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#141820');
    const eye = new THREE.PerspectiveCamera(42, 1, 5, 10000);
    eye.position.set(-380, 330, 480);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    container.appendChild(renderer.domElement);
    applyStudioLight(scene, renderer, { extent: 1200, exposure: 0.9 });
    const controls = new OrbitControls(eye, renderer.domElement);
    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 150;
    controls.maxDistance = 2600;
    controls.target.set(-620, 40, 90);

    const engine = new ArenaPhysicsEngine(arenaConfigOf(useLegoStore.getState().config));
    let closed = false;
    let pushedAt = 0;

    const shot = (): Shot => ({ t: engine.getTelemetry(), arm: state.robot?.armDeg ?? 0, claw: state.robot?.clawDeg ?? 0 });
    const smooth = new SmoothRun<Shot>({ t: engine.getTelemetry(), arm: 0, claw: 0 }, mixShot);
    const place = ({ t, arm, claw }: Shot = shot()) => {
      const mesh = state.robotMesh;
      if (!mesh) return;
      // Parado antes da largada, o robô já aparece com as rodas no chão
      mesh.root.position.set(t.posMm[0], t.simTimeSec === 0 ? GROUND_MM : t.posMm[1], t.posMm[2]);
      mesh.root.quaternion.set(...t.quat);
      for (const i of [0, 1]) mesh.setHub(state.robot?.brains[i]?.screen.screen ?? '', state.robot?.brains[i]?.screen.light ?? null, i === 1);
      mesh.setArm(arm);
      mesh.setClaw(claw);
      poseSeesaws(state.seesaws, t.seesaws);
      t.objects.forEach((o, i) => {
        const ball = state.victims[i];
        if (!ball) return;
        ball.position.set(...o.posMm);
        ball.quaternion.set(...o.quat);
        // Entregue: o juiz já a retirou, fica só a marca de onde parou
        const material = ball.material as THREE.MeshStandardMaterial;
        material.transparent = o.rescued !== null;
        material.opacity = o.rescued ? 0.4 : 1;
      });
    };
    const push = () => {
      const { robot } = state;
      const telemetry = engine.getTelemetry();
      setView({
        telemetry,
        status: robot?.status ?? null,
        line: robot?.python.line ?? 0,
        paused: robot?.python.paused ?? false,
        // Só para ler: o programa continua com todas as casas
        variables: (robot?.python.variables() ?? []).map(([name, value]) => [name, value.replace(/^(-?\d+\.\d{2})\d+$/, '$1')]),
      });
      setLines((old) => (old.length === state.output.length && old.at(-1) === state.output.at(-1) ? old : [...state.output]));
    };
    /** Um passo da física e do programa, ou null se a corrida parou ou espera o passo a passo. */
    const tick = (): Shot | null => {
      const { robot, imports } = state;
      if (!robot || robot.python.paused || !live.current.running) return null;
      const t = engine.step(TICK, undefined, (s, dt) => robot.step(s, dt));
      // Volta em pista desenhada não conta para a missão: ela pode ser minúscula
      if (typeof trackOf(useLegoStore.getState().config.track) === 'string') recordProgress(t, state.start, robot.used);
      // Importar biblioteca não tem o que ver: o passo a passo pula essas linhas
      if (robot.python.paused && imports.has(robot.python.line)) robot.python.step();
      if ((!robot.running || robot.status.state === 'error') && Math.abs(t.speedMs) < 0.005) {
        setRunning(false);
        live.current.running = false;
      }
      return shot();
    };
    const roll = (t: ArenaTelemetry, sec: number) => {
      state.robotMesh?.spin(-1, -t.wheelAngularVelRadS[0] * sec);
      state.robotMesh?.spin(1, -t.wheelAngularVelRadS[1] * sec);
    };
    const advance = (steps: number) => {
      for (let i = 0; i < steps; i++) {
        const now = tick();
        if (!now) break;
        roll(now.t, TICK);
      }
      place();
    };
    const draw = (now: number, elapsed: number) => {
      let seen = engine.getTelemetry();
      if (live.current.running) {
        // Largada ou outra pista: começa dali, sem deslizar até lá
        if (smooth.latest.t !== engine.getTelemetry()) smooth.sync(shot());
        const sec = elapsed * (live.current.fast ? 4 : 1);
        const at = smooth.advance(sec, tick);
        place(at);
        seen = at.t;
        if (!state.robot?.python.paused) roll(at.t, sec);
        if (now - pushedAt > 120 || !live.current.running) {
          pushedAt = now;
          push();
        }
      }
      let gliding = false;
      if (live.current.follow && !live.current.building) {
        const [x, , z] = seen.posMm;
        const shift = new THREE.Vector3(x, 40, z).sub(controls.target).multiplyScalar(ease(0.12, elapsed));
        controls.target.add(shift);
        eye.position.add(shift);
        gliding = shift.length() > 0.2;
      }
      controls.update();
      renderer.render(scene, eye);
      if (gliding) loop.look(2);
      return live.current.running;
    };
    const loop = createFrameLoop({
      renderer,
      visible: () => !closed && live.current.active && container.clientWidth > 0,
      draw,
    });
    const wake = () => loop.wake(4);
    controls.addEventListener('change', () => loop.look(2));
    const observer = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = container;
      if (w === 0 || h === 0) return;
      eye.aspect = w / h;
      eye.updateProjectionMatrix();
      loop.resize(w, h);
    });
    observer.observe(container);

    const tool = createFreeBuildTool({
      scene,
      eye,
      dom: renderer.domElement,
      controls,
      wake,
      onPick: setPick,
      onMove: (picked, delta) => useLegoStore.getState().movePick(picked, delta, live.current.magnet),
    });
    const zoom = () => {
      const [x, , z] = engine.getTelemetry().posMm;
      controls.target.set(x, 50, z);
      eye.position.set(x - 230, 220, z - 270);
      wake();
    };
    const state: NonNullable<typeof world.current> = {
      engine, ready: false, scene, stage: null, seesaws: [], robotMesh: null, robot: null, victims: [], start: [0, 0], output: [], imports: new Set(), tool, zoom, wake, advance, push,
    };
    world.current = state;
    void engine.init().then(() => {
      if (closed) return;
      state.ready = true;
      place();
      push();
      loop.prepare(scene, eye);
    });
    return () => {
      closed = true;
      loop.stop();
      observer.disconnect();
      tool.dispose();
      controls.dispose();
      disposeObjectTree(scene);
      scene.environment?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      world.current = null;
    };
  }, []);

  /** Volta à largada e desliga o programa. */
  const rewind = () => {
    const w = world.current;
    if (!w) return;
    setRunning(false);
    w.robot = null;
    w.output = [];
    if (w.ready) w.engine.reset({ ...DEFAULT_ARENA_CONFIG, ...arenaConfigOf(useLegoStore.getState().config), victimRound: round.current });
    const t = w.engine.getTelemetry();
    w.start = [t.posMm[0], t.posMm[2]];
    w.robotMesh?.root.position.set(t.posMm[0], GROUND_MM, t.posMm[2]);
    w.robotMesh?.root.quaternion.set(...t.quat);
    w.robotMesh?.setHub('', null);
    w.robotMesh?.setHub('', null, true);
    w.robotMesh?.setArm(0);
    w.robotMesh?.setClaw(0);
    for (const ball of w.victims) {
      disposeObjectTree(ball);
      w.scene.remove(ball);
    }
    w.victims = t.objects.map((o) => {
      const ball = buildVictim(o);
      ball.position.set(...o.posMm);
      w.scene.add(ball);
      return ball;
    });
    setLines([]);
    w.push();
    w.wake();
  };

  const layout = useMemo(() => layoutRobot({ hub, ports, camera, build, second, board }), [hub, ports, camera, build, second, board]);
  /** Duas centrais sem nada que as una não são um robô só. */
  const apart = layout.hub2Held === 0;
  const secondPorts = JSON.stringify(second?.ports ?? null);
  // Trocar peça, câmera ou pista remonta o robô na largada
  useEffect(() => {
    const w = world.current;
    if (!w) return;
    for (const old of [w.stage, w.robotMesh?.root]) {
      if (!old) continue;
      disposeObjectTree(old);
      w.scene.remove(old);
    }
    const { root, seesaws } = buildArenaStageMesh({ ...DEFAULT_ARENA_CONFIG, ...arenaConfigOf(config) });
    w.stage = root;
    w.seesaws = seesaws;
    mergeStatic(root, seesaws);
    w.robotMesh = buildLegoRobot(config, GROUND_MM);
    w.scene.add(w.stage, w.robotMesh.root);
    rewind();
  }, [hub, ports, secondPorts, board, camera?.heightMm, camera?.tiltDeg, camera?.model, camera === null, track, build]);

  // As alças voltam para a peça depois que o robô é redesenhado
  useEffect(() => {
    world.current?.tool.show(building ? world.current.robotMesh : null, layout, pick, stepMm);
  }, [building, layout, pick, stepMm, track]);
  useEffect(() => useLegoStore.setState({ bench: { building: building && active, pick } }), [building, active, pick]);
  const toggleBuilding = (on: boolean) => {
    setBuilding(on);
    setPick(null);
    if (!on) return;
    rewind();
    world.current?.zoom();
  };

  useEffect(() => {
    if (active) world.current?.wake();
  }, [active, running]);
  useEffect(() => {
    const el = outputRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  const start = (stepping: boolean) => {
    const w = world.current;
    if (!w?.ready || apart) return;
    setBuilding(false);
    rewind();
    const { output } = w;
    w.imports = new Set(useLegoStore.getState().config.code.split('\n').flatMap((l, i) => (/^(from|import)\b/.test(l) ? [i + 1] : [])));
    w.robot = new LegoRobot(useLegoStore.getState().config, (text) => {
      output.push(text);
      if (output.length > MAX_LINES) output.splice(0, output.length - MAX_LINES);
    });
    if (stepping) w.robot.python.step();
    setRunning(true);
    live.current.running = true;
    w.push();
    w.wake();
  };
  const step = () => {
    const w = world.current;
    if (!w?.robot || !w.robot.running) return start(true);
    w.robot.python.step();
    setRunning(true);
    w.wake();
  };
  const stop = () => {
    setRunning(false);
    const w = world.current;
    if (w) w.robot = null;
    w?.push();
  };

  useEffect(() => {
    window.__LACOR_LEGO_DEBUG__ = {
      run: () => start(false),
      advance: (seconds) => {
        world.current?.advance(Math.round(seconds * 60));
        world.current?.push();
        world.current?.wake();
        return world.current?.engine.getTelemetry() ?? null;
      },
    };
    return () => {
      delete window.__LACOR_LEGO_DEBUG__;
    };
  });

  const download = () => {
    const url = URL.createObjectURL(new Blob([brain === 2 ? second!.code : code], { type: 'text/x-python' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectName.normalize('NFD').replace(/[^\w-]+/g, '-').slice(0, 40) || 'programa'}${second ? `-central-${brain}` : ''}.py`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // Erro, pausa e linha mudam pouco: só eles redesenham a tela
  const failedText = useFeed(feed, ({ status }) => (status?.state === 'error' ? JSON.stringify(status) : null));
  const failed = useMemo(() => (failedText ? (JSON.parse(failedText) as Extract<PythonStatus, { state: 'error' }> & { brain: Brain }) : null), [failedText]);
  const paused = useFeed(feed, (v) => v.paused);
  const pausedLine = useFeed(feed, (v) => (v.paused ? v.line : 0));
  const hasVictims = useFeed(feed, (v) => (v.telemetry?.objects.length ?? 0) > 0);
  const failure = failed ? `${second ? `central ${failed.brain}, ` : ''}${failed.line ? `linha ${failed.line}: ` : ''}${failed.message}` : null;
  useEffect(() => useLegoStore.setState({ lastRun: { output: lines, error: failure } }), [lines, failure]);
  const mark = failed ? (failed.brain === brain ? failed.line : null) : running && brain === 1 && paused ? pausedLine : null;
  const poseOf = (t: ArenaTelemetry | null) => t ? { xMm: t.posMm[0], zMm: t.posMm[2], yawRad: (t.yawDeg * Math.PI) / 180 } : { xMm: -620, zMm: 140, yawRad: 0 };
  const wired = board ?? DEFAULT_BOARD;
  const freeForBoard = [ports, second?.ports].some((used) => used && HUBS[hub].ports.some((p) => !used[p] && devicesFor(hub, p).includes('board')));
  const [dropping, setDropping] = useState(false);
  const ownTrack = customTrack ? encodeTrack(customTrack) : null;
  const select = 'w-full h-8 bg-input border border-line rounded px-2 text-ink';
  const tool = 'h-8 px-2.5 rounded bg-raised hover:bg-raised/70 text-ink flex items-center gap-1.5 text-[12px]';

  return (
    <div data-testid="lego-studio" className="studio flex-1 flex min-h-0 min-w-0">
      <aside hidden={!setupOpen} className="w-[236px] shrink-0 bg-panel border-r border-line overflow-y-auto text-[12px]">
        <div className="[&>section]:max-h-none">
          <MissionPanel />
        </div>
        <div className="p-3 space-y-3">
          <div className="grid grid-cols-2 gap-1 bg-input p-0.5 rounded border border-line" role="group" aria-label="Hub">
            {LEGO_HUBS.map((id) => (
              <button
                key={id}
                type="button"
                data-testid={`lego-hub-${id}`}
                aria-pressed={hub === id}
                onClick={() => setHub(id)}
                className={`h-7 rounded ${hub === id ? 'bg-raised text-ink' : 'text-ink-2 hover:text-ink'}`}
              >
                {HUBS[id].name}
              </button>
            ))}
          </div>

          <fieldset className="space-y-1.5">
            <legend className="mb-1.5 text-ink">{second ? 'Portas da central 1' : 'Portas'}</legend>
            {HUBS[hub].ports.map((port) => (
              <label key={port} className="flex items-center gap-2">
                <span className="w-5 text-ink-2 font-mono-tech">{port}</span>
                <select
                  data-testid={`lego-port-${port}`}
                  value={ports[port] ?? ''}
                  onChange={(e) => plug(port, (e.target.value || null) as LegoDevice | null)}
                  className={select}
                >
                  <option value="">Vazia</option>
                  {devicesFor(hub, port).map((d) => (
                    <option key={d} value={d}>
                      {DEVICES[d]}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </fieldset>
          {second && (
            <fieldset data-testid="lego-second-ports" className="space-y-1.5">
              <legend className="mb-1.5 text-ink">Portas da central 2</legend>
              {HUBS[hub].ports.map((port) => (
                <label key={port} className="flex items-center gap-2">
                  <span className="w-5 text-ink-2 font-mono-tech">{port}</span>
                  <select
                    data-testid={`lego-port2-${port}`}
                    value={second.ports[port] ?? ''}
                    onChange={(e) => plug(port, (e.target.value || null) as LegoDevice | null, 2)}
                    className={select}
                  >
                    <option value="">Vazia</option>
                    {devicesFor(hub, port).map((d) => (
                      <option key={d} value={d}>
                        {DEVICES[d]}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
              <p className="text-[11px] text-ink-2 leading-snug">
                Cada central roda o próprio programa, e as duas conversam pelo rádio.{hub === 'ev3' ? ' No EV3 de verdade, essa conversa usa outra biblioteca, a pybricks.messaging.' : ''}
              </p>
            </fieldset>
          )}
          <button
            type="button"
            data-testid="lego-second"
            aria-pressed={Boolean(second)}
            onClick={() => {
              if (second && !dropping && !isStock(config)) return setDropping(true);
              setDropping(false);
              setBrain(second ? 1 : 2);
              toggleSecond();
            }}
            className={`w-full min-h-8 rounded ${second ? 'bg-accent/15 text-accent-ink' : 'bg-raised text-ink'}`}
          >
            {dropping && second ? 'Tirar e apagar o programa dela' : second ? 'Tirar a segunda central' : 'Pôr uma segunda central'}
          </button>

          <button
            type="button"
            data-testid="lego-camera"
            aria-pressed={camera !== null}
            onClick={toggleCamera}
            className={`w-full min-h-8 rounded flex items-center justify-center gap-1.5 ${camera ? 'bg-accent/15 text-accent-ink' : 'bg-raised text-ink'}`}
          >
            <Camera className="w-4 h-4" />
            {camera ? 'Câmera ligada' : 'Ligar câmera'}
          </button>
          {camera && (
            <label className="block space-y-1">
              <span className="text-ink-2">Modelo da câmera</span>
              <select data-testid="lego-camera-model" value={camera.model ?? 'openmv'} onChange={(e) => update({ camera: { ...camera, model: e.target.value as LegoCameraModel } })} className={select}>
                {LEGO_CAMERAS.map((id) => (
                  <option key={id} value={id}>
                    {CAMERAS[id].name}
                  </option>
                ))}
              </select>
              <span className="block text-[11px] text-ink-2 leading-snug">{CAMERAS[camera.model ?? 'openmv'].note}</span>
            </label>
          )}

          <button
            type="button"
            data-testid="lego-board"
            aria-pressed={hasBoard}
            disabled={!hasBoard && !freeForBoard}
            title={!hasBoard && !freeForBoard ? 'Libere uma porta de sensor ou ligue a segunda central' : undefined}
            onClick={toggleBoard}
            className={`w-full min-h-8 rounded flex items-center justify-center gap-1.5 disabled:text-ink-3 ${hasBoard ? 'bg-accent/15 text-accent-ink' : 'bg-raised text-ink'}`}
          >
            <CircuitBoard className="w-4 h-4" />
            {hasBoard ? 'Placa de eletrônica ligada' : 'Ligar placa de eletrônica'}
          </button>
          {hasBoard && (
            <fieldset data-testid="lego-board-setup" className="space-y-1.5">
              <legend className="sr-only">Placa de eletrônica</legend>
              <select data-testid="lego-board-model" aria-label="Modelo da placa" value={wired.model} onChange={(e) => update({ board: { ...wired, model: e.target.value as LegoBoardModel } })} className={select}>
                {LEGO_BOARDS.map((id) => (
                  <option key={id} value={id}>
                    {BOARDS[id].short}
                  </option>
                ))}
              </select>
              {LEGO_BOARD_MODULES.map((id) => (
                <label key={id} className="flex gap-2 items-start cursor-pointer">
                  <input
                    type="checkbox"
                    data-testid={`lego-module-${id}`}
                    checked={wired.modules.includes(id)}
                    onChange={(e) => update({ board: { ...wired, modules: LEGO_BOARD_MODULES.filter((m) => (m === id ? e.target.checked : wired.modules.includes(m))) } })}
                    className="mt-0.5"
                  />
                  <span>
                    <span className="block text-ink">{BOARD_MODULES[id].name}</span>
                    <code className="block text-[11px] text-ink-2 font-mono-tech">{BOARD_MODULES[id].note}</code>
                  </span>
                </label>
              ))}
              <p className="text-[11px] text-ink-2 leading-snug">A placa lê os sensores e manda o resultado para a central pela porta. Confira no regulamento da sua prova se a eletrônica é permitida.</p>
            </fieldset>
          )}

          <RobotSetup config={config} />
          <FreeBuildPanel config={config} building={building && active} pick={pick} step={stepMm} magnet={magnet} onMagnet={setMagnet} onBuilding={toggleBuilding} onPick={setPick} onStep={setStepMm} />

          <label className="block space-y-1">
            <span className="text-ink-2">Pista</span>
            <select data-testid="lego-track" value={track} onChange={(e) => update({ track: e.target.value })} className={select}>
              <TrackOptions />
              {ownTrack && <option value={ownTrack}>Minha pista da Arena</option>}
              {typeof trackRef !== 'string' && track !== ownTrack && !readyTrackName(track) && <option value={track}>Pista do projeto</option>}
            </select>
          </label>
          <button type="button" data-testid="lego-tiles" onClick={() => setTiling(true)} className="w-full min-h-8 rounded text-accent-ink hover:bg-raised">
            Montar pista por ladrilhos
          </button>
          <button type="button" data-testid="lego-sheet" onClick={() => setJudging(true)} className="w-full min-h-8 rounded text-accent-ink hover:bg-raised">
            Súmula do juiz
          </button>

          <label className="block space-y-1">
            <span className="text-ink-2">Programas prontos</span>
            <select
              data-testid="lego-program"
              value=""
              onChange={(e) => e.target.value && loadProgram(e.target.value as ProgramId)}
              className={select}
            >
              <option value="">Trocar o programa…</option>
              {(Object.entries(PROGRAMS) as Array<[ProgramId, LegoProgram]>).map(([id, p]) => (
                <option key={id} value={id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>

          <RobotShelf key={projectId} config={config} />

          <p className="text-[11px] text-ink-2 leading-snug">
            Os comandos são os da biblioteca Pybricks. LEGO, SPIKE e MINDSTORMS são marcas do Grupo LEGO, que não patrocina nem apoia este laboratório.
          </p>
        </div>
      </aside>

      <div className="studio-view relative flex-1 min-w-0 order-2">
        <div ref={containerRef} className="absolute inset-0" />
        {apart && (
          <div role="alert" data-testid="hubs-apart" className="absolute z-10 left-1/2 -translate-x-1/2 top-16 w-[min(92%,26rem)] rounded-lg border border-line bg-panel p-3 text-[12px] text-ink space-y-2 shadow-lg">
            <p>A segunda central está solta. Para rodar, as duas precisam estar presas por peças, no mesmo robô.</p>
            <button type="button" onClick={() => useLegoStore.getState().fastenHubs()} className="h-8 px-3 rounded bg-accent-solid hover:bg-accent-solid/85 text-white">
              Prender com vigas
            </button>
          </div>
        )}
        {judging && active && <ObrScoreSheet board={(typeof trackRef !== 'string' && trackRef.tiles) || null} onClose={() => setJudging(false)} />}
        {tiling && active && (
          <TileEditor
            initial={(typeof trackRef !== 'string' && trackRef.tiles) || decodeTiles(tileTemplate('facil').code)!}
            onClose={() => setTiling(false)}
            onApply={(tiles) => {
              update({ track: encodeTiles(tiles) });
              setTiling(false);
            }}
          />
        )}
        <div className="absolute top-2 left-2 right-2 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="lego-setup"
            aria-pressed={setupOpen}
            aria-label="Portas e montagem"
            title="Mostrar ou ocultar portas e montagem"
            onClick={() => setPrefs({ setupOpen: !setupOpen })}
            className={tool}
          >
            <PanelLeft className="w-4 h-4" />
          </button>
          {running && !paused ? (
            <button type="button" data-testid="lego-stop" onClick={stop} className={tool}>
              <Square className="w-3.5 h-3.5" /> Parar
            </button>
          ) : (
            <button
              type="button"
              data-testid="lego-run"
              title="Rodar (Ctrl+Enter)"
              onClick={() => {
                const robot = world.current?.robot;
                if (running && robot) {
                  robot.python.resume();
                  world.current?.wake();
                } else start(false);
              }}
              className="h-8 px-3 rounded bg-accent-solid hover:bg-accent-solid/85 text-white flex items-center gap-1.5 text-[12px] font-medium"
            >
              <Play className="w-3.5 h-3.5" /> {running ? 'Continuar' : 'Rodar'}
            </button>
          )}
          <button type="button" data-testid="lego-step" onClick={step} title="Roda uma linha e para" className={tool}>
            <StepForward className="w-3.5 h-3.5" /> Uma linha
          </button>
          <button type="button" data-testid="lego-reset" onClick={rewind} className={tool}>
            <RotateCcw className="w-3.5 h-3.5" /> Largada
          </button>
          {hasVictims && (
            <button
              type="button"
              data-testid="lego-shuffle"
              title="Põe as vítimas em outros lugares, como em cada rodada da prova"
              onClick={() => {
                round.current = 1 + Math.floor(Math.random() * 9999);
                rewind();
              }}
              className={tool}
            >
              <Dices className="w-3.5 h-3.5" /> Sortear vítimas
            </button>
          )}
          <button type="button" aria-pressed={fast} onClick={() => setFast(!fast)} className={`${tool} ${fast ? 'text-accent-ink' : ''}`}>
            <FastForward className="w-3.5 h-3.5" /> 4×
          </button>
          <label className={`${tool} cursor-pointer`}>
            <input type="checkbox" checked={follow} onChange={(e) => { setFollow(e.target.checked); world.current?.wake(); }} /> Seguir o robô
          </label>
        </div>
        <Live feed={feed}>{({ telemetry: t }) => {
          if (!t) return null;
          const victims = t.objects;
          return (
          <dl data-testid="lego-readout" className="absolute bottom-2 left-2 px-3 py-2 rounded bg-panel/90 grid grid-cols-[auto_auto] gap-x-3 text-[12px] tabular-nums">
            {[
              ['Tempo', `${t.simTimeSec.toFixed(1).replace('.', ',')} s`],
              ['Velocidade', `${Math.round(t.speedMs * 1000)} mm/s`],
              ...(t.obr
                ? [
                    ['Pontos da OBR', victims.some((o) => o.rescued) ? `${t.obr.points} × ${rescueMultiplier(victims).toFixed(2).replace('.', ',')} = ${roundUp(t.obr.points * rescueMultiplier(victims))}` : String(t.obr.points)],
                    ['Ladrilho', `${t.obr.step + 1} de ${t.obr.steps}`],
                  ]
                : []),
              ...(victims.length > 0
                ? [
                    ['Vítimas entregues', `${victims.filter((o) => o.rescued).length} de ${victims.length}`],
                    ['Multiplicador', `× ${rescueMultiplier(victims).toFixed(2).replace('.', ',')}`],
                  ]
                : [['Volta', t.lapTimesSec.length > 0 ? `${t.lapTimesSec.at(-1)!.toFixed(1).replace('.', ',')} s` : `${Math.round(t.lapProgress * 100)}%`]]),
            ].map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-ink-2">{label}</dt>
                <dd className="text-ink text-right">{value}</dd>
              </div>
            ))}
          </dl>
          );
        }}</Live>
      </div>

      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Largura do editor"
        aria-valuemin={CODE_WIDTH.min}
        aria-valuemax={CODE_WIDTH.max}
        aria-valuenow={codeWidth}
        tabIndex={0}
        data-testid="lego-divider"
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          const [x, width] = [e.clientX, panelRef.current?.offsetWidth ?? codeWidth];
          const handle = e.currentTarget;
          const move = (m: PointerEvent) => setPrefs({ codeWidth: width + (codeSide === 'left' ? m.clientX - x : x - m.clientX) });
          handle.addEventListener('pointermove', move);
          handle.addEventListener('lostpointercapture', () => handle.removeEventListener('pointermove', move), { once: true });
        }}
        onKeyDown={(e) => {
          const grow = { ArrowLeft: -20, ArrowRight: 20 }[e.key];
          if (grow) setPrefs({ codeWidth: codeWidth + (codeSide === 'left' ? grow : -grow) });
        }}
        className={`studio-divider w-1.5 shrink-0 cursor-col-resize touch-none bg-raised hover:bg-accent ${codeSide === 'left' ? 'order-1' : 'order-3'}`}
      />
      <section
        ref={panelRef}
        style={{ width: `min(${codeWidth}px, 55vw)` }}
        className={`studio-code shrink-0 bg-panel flex flex-col min-h-0 ${codeSide === 'left' ? '' : 'order-4'}`}
      >
        <div className="h-9 shrink-0 px-2 flex items-center gap-1 border-b border-line text-[12px]">
          {(['blocks', 'python'] as const).map((id) => (
            <button
              key={id}
              type="button"
              data-testid={`lego-mode-${id}`}
              aria-pressed={mode === id}
              onClick={() => {
                setBrain(1);
                update({ mode: id });
              }}
              className={`h-7 px-3 rounded ${mode === id ? 'bg-raised text-ink' : 'text-ink-2 hover:text-ink'}`}
            >
              {id === 'blocks' ? 'Blocos' : 'Python'}
            </button>
          ))}
          {second && (
            <div role="group" aria-label="Programa de qual central" className="ml-2 pl-2 flex gap-1 border-l border-line">
              {([1, 2] as const).map((n) => (
                <button key={n} type="button" data-testid={`lego-brain-${n}`} aria-pressed={brain === n} onClick={() => setBrain(n)} className={`h-7 px-2 rounded whitespace-nowrap ${brain === n ? 'bg-raised text-ink' : 'text-ink-2 hover:text-ink'}`}>
                  Central {n}
                </button>
              ))}
            </div>
          )}
          <button type="button" onClick={download} title="Baixar o programa em .py" aria-label="Baixar o programa em .py" className="ml-auto h-7 w-7 grid place-items-center rounded text-ink-2 hover:text-ink hover:bg-raised">
            <Download className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 min-h-[140px]">
          <Suspense fallback={<p className="p-3 text-[12px] text-ink-2">Carregando o editor…</p>}>
            {second && brain === 2 ? (
              <PythonEditor key="2" code={second.code} line={mark} onChange={(next) => update({ second: { ...second, code: next } })} onRun={() => start(false)} />
            ) : mode === 'python' ? (
              <PythonEditor code={code} line={mark} onChange={(next) => update({ code: next })} onRun={() => start(false)} />
            ) : (
              active && (
                <LegoBlocks config={config} onChange={(next, blocks) => {
                  const { config: now } = useLegoStore.getState();
                  if (now.blocks !== blocks || (next !== null && next !== now.code)) update({ blocks, ...(next !== null && { code: next }) });
                }} />
              )
            )}
          </Suspense>
        </div>
        <div className="shrink-0 max-h-[52%] overflow-y-auto border-t border-line">
          {failed && (
            <p role="alert" data-testid="lego-error" className="px-3 py-2 text-[12px] text-danger-ink leading-snug">
              {second ? `Central ${failed.brain}. ` : ''}
              {failed.line ? `Linha ${failed.line}: ` : ''}
              {failed.message}
            </p>
          )}
          {mode === 'blocks' && running && paused && (
            <p data-testid="lego-paused-at" className="px-3 py-2 text-[12px] text-ink-2">
              Próximo comando: <code className="text-ink font-mono-tech">{code.split('\n')[pausedLine - 1]?.trim()}</code>
            </p>
          )}
          <Live feed={feed}>{({ variables }) => variables.length > 0 && (
            <dl data-testid="lego-variables" className="px-3 py-2 flex flex-wrap gap-x-4 gap-y-0.5 text-[11px] font-mono-tech border-b border-line">
              {variables.map(([name, value]) => (
                <div key={name} className="flex gap-1.5">
                  <dt className="text-ink-2">{name}</dt>
                  <dd className="text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          )}</Live>
          <div ref={outputRef} data-testid="lego-output" aria-label="Saída do programa" className="h-[76px] overflow-y-auto px-3 py-1.5 text-[11px] font-mono-tech text-ink whitespace-pre-wrap select-text">
            {lines.length > 0 ? lines.join('\n') : <span className="text-ink-2">O que o programa escrever com print aparece aqui.</span>}
          </div>
          {camera && <Live feed={feed}>{({ telemetry }) => <VisionPanel camera={camera} track={trackRef} pose={poseOf(telemetry)} objects={telemetry?.objects ?? []} aheadMm={viewAheadMm(layout.cameraAheadMm)} onChange={(next) => update({ camera: next })} />}</Live>}
        </div>
      </section>
    </div>
  );
}
