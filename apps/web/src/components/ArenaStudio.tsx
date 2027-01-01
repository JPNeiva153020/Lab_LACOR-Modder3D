import { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { mergeStatic } from '../scene/mergeStatic.js';
import { createFrameLoop } from '../scene/frameLoop.js';
import { SmoothRun, TICK, ease, mixTelemetry } from '../scene/motion.js';
import { applyStudioLight } from '../scene/studioLight.js';
import {
  Activity,
  AlertTriangle,
  BatteryCharging,
  Box,
  Camera,
  Cpu,
  Crosshair,
  Flame,
  Gauge,
  Gamepad2,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Weight,
  Zap,
} from 'lucide-react';
import {
  ArenaPhysicsEngine,
  BATTERY_PRESETS,
  CHASSIS_MATERIALS,
  DEFAULT_ARENA_CONFIG,
  FLOOR_MATERIALS,
  LINE_ONLY_TRACKS,
  MOTOR_PRESETS,
  SUMO_RIVALS,
  TILE_TEMPLATES,
  TILE_TEMPLATE_GROUPS,
  encodeTiles,
  roundUp,
  tileTemplate,
  type TileTemplateGroup,
  decodeTiles,
  getTrackLayout,
  getTrackStartPose,
  rescueMultiplier,
  toCustomTrack,
  type ArenaScenarioId,
  type ArenaTelemetry,
  type BatteryPresetId,
  type ChassisMaterialId,
  type FloorMaterialId,
  type LineTrackTemplateId,
  type MotorPresetId,
  type RobotArenaConfig,
  type FirmwareSensors,
  type FirmwareStep,
  type SumoRivalId,
  type WheelTypeId,
} from '@lacor/physics-arena';
import {
  buildArenaRobotMesh,
  measureHull,
  buildArenaStageMesh,
  buildVictim,
  poseSeesaws,
  lineTrackOf,
  type ArenaRobotVisual,
  type ArenaStageVisual,
} from '../scene/robotArenaBuilder.js';
import { disposeObjectTree } from '../scene/disposeUtils.js';
import { wiredColors } from '../sim/benchInputs.js';
import { followsWiring, stepFirmwareRobot } from '../sim/firmwareRobot.js';
import { lineVolts, resolveRobotWiring } from '../sim/robotWiring.js';
import { describeView, SerialCamera } from '../sim/serialCamera.js';
import { simController, simLiveState } from '../sim/simController.js';
import { LACOR_CAD_PRESETS } from '@lacor/cad-kernel';
import { useProjectStore } from '../project/useProjectStore.js';
import { useLabStore } from '../store/useLabStore.js';
import { useCadStore } from '../store/useCadStore.js';
import { useAssemblyStore } from '../store/useAssemblyStore.js';
import { useArenaStore } from '../store/useArenaStore.js';
import { TrackLog } from '../sim/trackLog.js';
import { trackKeyOf } from '../sim/lapHistory.js';
import { LapPanel } from './LapPanel.js';
import { VisionPanel } from './VisionPanel.js';
import { PinScope, SerialPlot } from './SignalPlots.js';
import { Live, createFeed, useFeed } from './Live.js';
import { MissionPanel } from './MissionPanel.js';
import { TrackEditor } from './TrackEditor.js';
import { ObrScoreSheet } from './ObrScoreSheet.js';
import { TileEditor } from './TileEditor.js';

type ArenaCameraMode = 'follow' | 'free' | 'top';

declare global {
  interface Window {
    __LACOR_ARENA_DEBUG__?: {
      setScenario: (scenario: ArenaScenarioId) => void;
      setConfig: (partial: Partial<RobotArenaConfig>) => void;
      setRunning: (running: boolean) => void;
      setCameraMode: (mode: ArenaCameraMode) => void;
      stepFrames: (count: number) => ArenaTelemetry | null;
      reset: () => void;
      fireBall: () => boolean;
      enableCadChassis: () => Promise<void>;
      selectCadPreset: (presetId: string) => Promise<void>;
      loadCompiledAssembly: (presetId: string) => Promise<void>;
      getTelemetry: () => ArenaTelemetry;
      getPerfStats: () => { geometries: number; textures: number; calls: number };
    };
  }
}

interface ArenaStudioProps {
  active: boolean;
}

export function ArenaStudio({ active }: ArenaStudioProps) {
  const config = useArenaStore((s) => s.config);
  const setConfig = useArenaStore((s) => s.setConfig);
  const [running, setRunning] = useState(true);
  const [cameraMode, setCameraMode] = useState<ArenaCameraMode>('follow');
  const [ready, setReady] = useState(false);
  // O painel de números não redesenha a tela toda: isso roubava o tempo do robô na pista
  const [feed] = useState(() => createFeed<ArenaTelemetry>(new ArenaPhysicsEngine(DEFAULT_ARENA_CONFIG).getTelemetry()));
  const setTelemetry = feed.set;
  const [signals, setSignals] = useState<'serial' | 'pins' | null>(null);
  const [score, setScore] = useState({ won: 0, lost: 0 });
  const sumoResult = useFeed(feed, (t) => t.sumoResult);
  useEffect(() => {
    if (sumoResult) setScore((s) => ({ ...s, [sumoResult]: s[sumoResult] + 1 }));
  }, [sumoResult]);
  const simRunning = useLabStore((s) => s.simRunning);
  const startSimulation = useLabStore((s) => s.startSimulation);
  const stopSimulation = useLabStore((s) => s.stopSimulation);
  const parts = useLabStore((s) => s.project.circuit.parts);
  const netlist = useLabStore((s) => s.ercReport.netlist);
  const compileError = useLabStore((s) => (s.compileStatus.ok ? null : s.compileStatus.error));
  const wiring = useMemo(() => resolveRobotWiring(parts, netlist), [parts, netlist]);
  const wiringRef = useRef(wiring);
  wiringRef.current = wiring;
  const colorSides = useMemo(() => wiredColors(parts, netlist).map((c) => c.side), [parts, netlist]);
  const colorSidesRef = useRef(colorSides);
  colorSidesRef.current = colorSides;
  const recordProgress = useArenaStore((s) => s.recordProgress);
  const [trackLog] = useState(() => new TrackLog());
  const recordLap = useArenaStore((s) => s.recordLap);
  const [editingTrack, setEditingTrack] = useState<'tiles' | 'free' | null>(null);
  const [judging, setJudging] = useState(false);
  /** Pista por ladrilhos que veio da coleção, se for uma delas. */
  const readyTrack = useMemo(() => {
    const tiles = config.lineTrackTemplate === 'custom' ? config.customTrack?.tiles : undefined;
    const code = tiles && encodeTiles(tiles);
    return code ? TILE_TEMPLATES.find((t) => t.code === code) : undefined;
  }, [config.lineTrackTemplate, config.customTrack]);
  const cadEvalResult = useCadStore((s) => s.evalResult);
  const cadPresetId = useCadStore((s) => s.presetId);
  const cadDocName = useCadStore((s) => s.visualDoc.name);
  const arenaLaunchSeq = useAssemblyStore((s) => s.arenaLaunchSeq);
  const compiledArenaSpec = useAssemblyStore((s) => s.compiledArenaSpec);
  const lastLaunchSeqRef = useRef(0);
  const cadEvalRef = useRef(cadEvalResult);
  cadEvalRef.current = cadEvalResult;
  const wakeRenderRef = useRef<() => void>(() => {});

  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ArenaPhysicsEngine | null>(null);
  const runningRef = useRef(running);
  runningRef.current = running;
  const activeRef = useRef(active);
  activeRef.current = active;
  const cameraModeRef = useRef<ArenaCameraMode>(cameraMode);
  cameraModeRef.current = cameraMode;
  const configRef = useRef<RobotArenaConfig>(config);
  configRef.current = config;

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const robotVisRef = useRef<ArenaRobotVisual | null>(null);
  const stageVisRef = useRef<ArenaStageVisual | null>(null);
  const keysRef = useRef<Set<string>>(new Set());

  const syncVisualsFromTelemetry = (t: ArenaTelemetry, dtSec: number) => {
    const rVis = robotVisRef.current;
    if (rVis) {
      rVis.root.position.set(t.posMm[0], t.posMm[1], t.posMm[2]);
      rVis.root.quaternion.set(t.quat[0], t.quat[1], t.quat[2], t.quat[3]);

      // Spin wheels according to real Rapier wheel angular velocity
      rVis.leftWheel.rotation.x -= t.wheelAngularVelRadS[0] * dtSec;
      rVis.rightWheel.rotation.x -= t.wheelAngularVelRadS[1] * dtSec;

      // Update 8 front IR sensor green LEDs + glow halos in real time!
      for (let i = 0; i < 8; i++) {
        const activeLed = Boolean(t.irBinary[i]);
        const led = rVis.irLedMeshes[i];
        const glow = rVis.irGlowMeshes[i];
        if (led) {
          const mat = led.material as THREE.MeshStandardMaterial;
          mat.emissiveIntensity = activeLed ? 4.2 : 0.04;
          mat.color.set(activeLed ? '#bbf7d0' : '#475569');
        }
        if (glow) {
          const gMat = glow.material as THREE.MeshBasicMaterial;
          gMat.opacity = activeLed ? 0.55 : 0.0;
        }
      }

      // Tilt FTC turret barrel to match real launcherAngleDeg
      if (rVis.launcherBarrel) {
        rVis.launcherBarrel.rotation.x = THREE.MathUtils.degToRad(t.launcherAngleDeg - 25);
      }

      // Hide intact front assembly the instant physical RUPTURA snaps it off!
      rVis.frontAssembly.visible = !t.partDetached;

      // Structural stress / thermal visual tint on chassis
      if (t.structuralStatus === 'RUPTURA') {
        rVis.chassisMat.emissive.set('#dc2626');
        rVis.chassisMat.emissiveIntensity = 0.65;
      } else if (t.structuralStatus === 'ATENCAO' || t.thermalOverload) {
        rVis.chassisMat.emissive.set('#f59e0b');
        rVis.chassisMat.emissiveIntensity = 0.3;
      } else {
        rVis.chassisMat.emissive.set('#000000');
        rVis.chassisMat.emissiveIntensity = 0;
      }
    }

    const sVis = stageVisRef.current;
    if (sVis) {
      poseSeesaws(sVis.seesaws, t.seesaws);
      // Vítimas da Sala de Resgate: entram e saem com a pista
      while (sVis.victims.length > t.objects.length) {
        const ball = sVis.victims.pop()!;
        disposeObjectTree(ball);
        sVis.root.remove(ball);
      }
      t.objects.forEach((o, i) => {
        if (!sVis.victims[i]) sVis.root.add((sVis.victims[i] = buildVictim(o)));
        sVis.victims[i].position.set(...o.posMm);
        sVis.victims[i].quaternion.set(...o.quat);
      });
    }
    if (sVis?.sumoCrateMesh && t.sumoBoxPosMm && t.sumoBoxQuat) {
      sVis.sumoCrateMesh.position.set(t.sumoBoxPosMm[0], t.sumoBoxPosMm[1], t.sumoBoxPosMm[2]);
      sVis.sumoCrateMesh.quaternion.set(
        t.sumoBoxQuat[0],
        t.sumoBoxQuat[1],
        t.sumoBoxQuat[2],
        t.sumoBoxQuat[3],
      );
    }
    if (sVis?.ftcBallMeshes && t.ftcBalls.length > 0) {
      t.ftcBalls.forEach((b, idx) => {
        const mesh = sVis.ftcBallMeshes[idx];
        if (mesh) {
          mesh.position.set(b.posMm[0], b.posMm[1], b.posMm[2]);
        }
      });
    }
    if (sVis?.ftcOpponentMesh && t.ftcOpponentPosMm && t.ftcOpponentQuat) {
      sVis.ftcOpponentMesh.position.set(
        t.ftcOpponentPosMm[0],
        t.ftcOpponentPosMm[1],
        t.ftcOpponentPosMm[2],
      );
      sVis.ftcOpponentMesh.quaternion.set(
        t.ftcOpponentQuat[0],
        t.ftcOpponentQuat[1],
        t.ftcOpponentQuat[2],
        t.ftcOpponentQuat[3],
      );
    }
    if (sVis?.detachedPartMesh) {
      if (t.partDetached && t.brokenPartPosMm && t.brokenPartQuat) {
        sVis.detachedPartMesh.visible = true;
        sVis.detachedPartMesh.position.set(
          t.brokenPartPosMm[0],
          t.brokenPartPosMm[1],
          t.brokenPartPosMm[2],
        );
        sVis.detachedPartMesh.quaternion.set(
          t.brokenPartQuat[0],
          t.brokenPartQuat[1],
          t.brokenPartQuat[2],
          t.brokenPartQuat[3],
        );
      } else {
        sVis.detachedPartMesh.visible = false;
      }
    }
  };

  const rebuildSceneMeshes = (cfg: RobotArenaConfig) => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (robotVisRef.current) {
      disposeObjectTree(robotVisRef.current.root);
      scene.remove(robotVisRef.current.root);
    }
    if (stageVisRef.current) {
      disposeObjectTree(stageVisRef.current.root);
      scene.remove(stageVisRef.current.root);
    }
    const stageVis = buildArenaStageMesh(cfg);
    const robotVis = buildArenaRobotMesh(cfg, cadEvalRef.current, wiringRef.current.camera?.view);
    scene.add(stageVis.root);
    scene.add(robotVis.root);
    stageVisRef.current = stageVis;
    robotVisRef.current = robotVis;
    if (cfg.scenario === 'sumo_push') engineRef.current?.setRobotHull(measureHull(robotVis.root));
    const { leftWheel, rightWheel, frontAssembly, irLedMeshes, irGlowMeshes, launcherBarrel } = robotVis;
    mergeStatic(robotVis.root, [leftWheel, rightWheel, frontAssembly, ...irLedMeshes, ...irGlowMeshes, ...(launcherBarrel ? [launcherBarrel] : [])]);
    const { sumoCrateMesh, ftcBallMeshes, ftcOpponentMesh, detachedPartMesh } = stageVis;
    mergeStatic(stageVis.root, [...stageVis.seesaws, sumoCrateMesh, ...(ftcBallMeshes ?? []), ftcOpponentMesh, detachedPartMesh].filter((o) => o != null));

    // Position camera nicely for the scenario
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (cam && ctrl) {
      if (cfg.scenario === 'line_follower') {
        // Atrás da largada, olhando para onde o robô sai
        const start = getTrackStartPose(lineTrackOf(cfg));
        const [sin, cos] = [Math.sin(start.yawRad), Math.cos(start.yawRad)];
        cam.position.set(start.xMm + sin * 300, 310, start.zMm + cos * 300);
        ctrl.target.set(start.xMm - sin * 30, 20, start.zMm - cos * 30);
      } else if (cfg.scenario === 'torque_ramp') {
        cam.position.set(560, 420, 420);
        ctrl.target.set(0, 120, -180);
      } else if (cfg.scenario === 'ftc_modular') {
        cam.position.set(680, 620, 980);
        ctrl.target.set(0, 140, -180);
      } else {
        cam.position.set(420, 420, 520);
        ctrl.target.set(0, 45, 40);
      }
      ctrl.update();
    }
  };

  // Mount Three.js + Rapier3D engine once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#141820');
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      42,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      5,
      10000,
    );
    camera.position.set(-620, 310, 440);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    container.appendChild(renderer.domElement);

    applyStudioLight(scene, renderer, { extent: 1200, exposure: 0.9 });

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 120;
    controls.maxDistance = 2600;
    controlsRef.current = controls;

    const engine = new ArenaPhysicsEngine(configRef.current);
    engineRef.current = engine;

    let cancelled = false;
    let isInternalCamUpdate = false;
    let lastUiPush = 0;

    const serialCamera = new SerialCamera();
    const watchTrack = (sensors: FirmwareSensors, dtSec: number) => {
      const { camera } = wiringRef.current;
      if (!camera || camera.missing || configRef.current.scenario !== 'line_follower') return;
      serialCamera.step((line) => simController.offerSerial(line), lineTrackOf(configRef.current), sensors, camera.view, dtSec);
    };

    const firmwareStep: FirmwareStep = (sensors, dtSec) =>
      simLiveState.running
        ? stepFirmwareRobot(
            simController,
            wiringRef.current,
            sensors,
            dtSec,
            followsWiring(wiringRef.current, configRef.current.scenario),
            colorSidesRef.current,
            watchTrack,
          )
        : { running: false, d5: false, d6: false, d7: false, d8: false, servoAngleD9: null };

    const logTrack = (t: ArenaTelemetry) => {
      const { scenario, controlMode } = configRef.current;
      const lap = scenario === 'line_follower' ? trackLog.push(t, controlMode) : null;
      if (lap) recordLap(lap, useLabStore.getState().firmwareCode);
    };

    /** Voltas só contam para a missão quando é o código do aluno que dirige, e em pista pronta. */
    const noteProgress = (t: ArenaTelemetry) => {
      const { controlMode, scenario, lineTrackTemplate } = configRef.current;
      if (lineTrackTemplate === 'custom') return;
      if (controlMode === 'firmware' && scenario === 'line_follower' && simLiveState.running) recordProgress(t);
    };

    const run = new SmoothRun(engine.getTelemetry(), mixTelemetry);
    const renderFrame = (now: number, dtSec: number) => {
      let snap = engine.getTelemetry();
      // Largada, marcador ou outra pista: começa dali, sem deslizar até lá
      if (run.latest !== snap) run.sync(snap);
      if (runningRef.current) {
        const keys = keysRef.current;
        const forward =
          (keys.has('w') || keys.has('arrowup') ? 1 : 0) -
          (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
        const turn =
          (keys.has('d') || keys.has('arrowright') ? 1 : 0) -
          (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
        const strafe = (keys.has('e') ? 1 : 0) - (keys.has('q') ? 1 : 0);
        const fireBall = keys.has(' ');
        snap = run.advance(dtSec, () => {
          const next = engine.step(TICK, { forward, turn, strafe, fireBall }, firmwareStep);
          logTrack(next);
          return next;
        });
        syncVisualsFromTelemetry(snap, dtSec);
      }

      // Camera modes
      const camMode = cameraModeRef.current;
      if (camMode === 'follow') {
        const rx = snap.posMm[0];
        const ry = snap.posMm[1];
        const rz = snap.posMm[2];
        const desiredTarget = new THREE.Vector3(rx, ry + (configRef.current.scenario === 'ftc_modular' ? 80 : 18), rz);
        const desiredCam =
          configRef.current.scenario === 'line_follower'
            ? new THREE.Vector3(rx + 60, ry + 260, rz + 250)
            : configRef.current.scenario === 'torque_ramp'
              ? new THREE.Vector3(rx + 460, ry + 280, rz + 320)
              : configRef.current.scenario === 'ftc_modular'
                ? new THREE.Vector3(rx + 560, ry + 480, rz + 720)
                : new THREE.Vector3(rx + 360, ry + 320, rz + 380);
        controls.target.lerp(desiredTarget, ease(0.12, dtSec));
        camera.position.lerp(desiredCam, ease(0.08, dtSec));
      } else if (camMode === 'top') {
        const rx = snap.posMm[0];
        const rz = snap.posMm[2];
        const arena = configRef.current;
        const board = arena.scenario === 'line_follower' ? getTrackLayout(lineTrackOf(arena)) : null;
        if (board?.tiles) {
          // Pista por ladrilhos: do alto, a mesa inteira
          const half = Math.tan((camera.fov * Math.PI) / 360);
          const height = (1.12 * Math.max(board.board.depth, board.board.width / camera.aspect)) / 2 / half;
          controls.target.lerp(new THREE.Vector3(0, 0, 0), ease(0.14, dtSec));
          camera.position.lerp(new THREE.Vector3(0, height, 40), ease(0.1, dtSec));
        } else {
          controls.target.lerp(new THREE.Vector3(rx, 0, rz), ease(0.14, dtSec));
          camera.position.lerp(new THREE.Vector3(rx, 760, rz + 40), ease(0.1, dtSec));
        }
      }

      isInternalCamUpdate = true;
      controls.update();
      isInternalCamUpdate = false;
      renderer.render(scene, camera);

      if (runningRef.current && now - lastUiPush >= 70) {
        lastUiPush = now;
        setTelemetry(run.latest);
        noteProgress(run.latest);
      }

      return runningRef.current;
    };

    const loop = createFrameLoop({
      renderer,
      visible: () => activeRef.current && container.clientWidth > 0 && container.clientHeight > 0,
      draw: renderFrame,
    });
    loop.resize(container.clientWidth, container.clientHeight);
    const wakeRender = loop.wake;
    wakeRenderRef.current = () => wakeRender(4);
    controls.addEventListener('change', () => {
      if (!isInternalCamUpdate) loop.look(2);
    });

    engine.init().then(() => {
      if (cancelled) return;
      rebuildSceneMeshes(configRef.current);
      const t0 = engine.getTelemetry();
      syncVisualsFromTelemetry(t0, 0);
      setTelemetry(t0);
      setReady(true);
      loop.prepare(scene, camera);
    });

    const onKeyDown = (ev: KeyboardEvent) => {
      if (!activeRef.current) return;
      keysRef.current.add(ev.key.toLowerCase());
    };
    const onKeyUp = (ev: KeyboardEvent) => {
      keysRef.current.delete(ev.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const ro = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        loop.resize(w, h);
      }
    });
    ro.observe(container);

    window.__LACOR_ARENA_DEBUG__ = {
      setScenario: (scenario) => {
        setConfig((prev) => ({ ...prev, scenario }));
      },
      setConfig: (partial) => {
        setConfig((prev) => ({ ...prev, ...partial }));
      },
      setRunning: (r) => setRunning(r),
      setCameraMode: (m) => setCameraMode(m),
      stepFrames: (count) => {
        const eng = engineRef.current;
        if (!eng) return null;
        let t = eng.getTelemetry();
        for (let i = 0; i < count; i++) {
          t = eng.step(1 / 60, undefined, firmwareStep);
          logTrack(t);
        }
        syncVisualsFromTelemetry(t, 1 / 60);
        if (cameraModeRef.current === 'follow') {
          const [rx, ry, rz] = t.posMm;
          controls.target.set(rx, ry + (configRef.current.scenario === 'ftc_modular' ? 80 : 18), rz);
          const camOffset =
            configRef.current.scenario === 'line_follower'
              ? [60, 260, 250]
              : configRef.current.scenario === 'torque_ramp'
                ? [460, 280, 320]
                : configRef.current.scenario === 'ftc_modular'
                  ? [560, 480, 720]
                  : [360, 320, 380];
          camera.position.set(rx + camOffset[0], ry + camOffset[1], rz + camOffset[2]);
        }
        setTelemetry(t);
        noteProgress(t);
        wakeRender(2);
        return t;
      },
      reset: () => {
        const eng = engineRef.current;
        if (!eng) return;
        const t = eng.reset(configRef.current);
        syncVisualsFromTelemetry(t, 0);
        setTelemetry(t);
        wakeRender(3);
      },
      fireBall: () => {
        const ok = engineRef.current?.fireFtcBall() ?? false;
        wakeRender(3);
        return ok;
      },
      enableCadChassis: async () => {
        if (!useCadStore.getState().evalResult?.ok) {
          await useCadStore.getState().triggerEvaluate();
        }
        const ev = useCadStore.getState().evalResult;
        setConfig((prev) => ({
          ...prev,
          useCustomCadChassis: true,
          customCadMassGrams: ev?.ok ? ev.cadMassGrams : prev.customCadMassGrams,
        }));
      },
      selectCadPreset: async (presetId: string) => {
        useCadStore.getState().loadCadPreset(presetId);
        await useCadStore.getState().triggerEvaluate();
        const ev = useCadStore.getState().evalResult;
        setConfig((prev) => ({
          ...prev,
          useCustomCadChassis: true,
          customCadMassGrams: ev?.ok ? ev.cadMassGrams : prev.customCadMassGrams,
        }));
      },
      loadCompiledAssembly: async (presetId: string) => {
        useAssemblyStore.getState().loadAssemblyPreset(presetId);
        const spec = useAssemblyStore.getState().sendAssemblyToArena();
        if (spec.cadPresetId) {
          useCadStore.getState().loadCadPreset(spec.cadPresetId);
          await useCadStore.getState().triggerEvaluate();
        }
      },
      getTelemetry: () => engineRef.current?.getTelemetry() ?? feed.get(),
      getPerfStats: () => ({
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
        calls: renderer.info.render.calls,
      }),
    };

    return () => {
      cancelled = true;
      loop.stop();
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      delete window.__LACOR_ARENA_DEBUG__;
      controls.dispose();
      scene.environment?.dispose();
      renderer.dispose();
      engine.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Sync config changes into physics engine + 3D meshes
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || !ready) return;
    engine.updateConfig(config, true);
    rebuildSceneMeshes(config);
    const t = engine.getTelemetry();
    syncVisualsFromTelemetry(t, 0);
    setTelemetry(t);
    wakeRenderRef.current();
  }, [
    ready,
    config.scenario,
    config.lineTrackTemplate,
    config.customTrack,
    config.motorId,
    config.batteryId,
    config.chassisMaterial,
    config.chassisColorOverride,
    config.wheelType,
    config.showIrBar,
    config.showSumoBlade,
    config.showUltrasonicSensor,
    config.chassisThicknessMm,
    config.extraPayloadGrams,
    config.floorMaterial,
    config.rampAngleDeg,
    config.sumoBoxMassGrams,
    config.sumoRival,
    config.useCustomCadChassis,
    config.customCadMassGrams,
    config.compiledAssembly,
    cadEvalResult,
    wiring.camera?.view.heightMm,
    wiring.camera?.view.tiltDeg,
  ]);

  // Receive 1-click compiled Robot Assembly from Montagem 3D -> Rapier3D Arena!
  useEffect(() => {
    if (arenaLaunchSeq <= lastLaunchSeqRef.current || !compiledArenaSpec) return;
    lastLaunchSeqRef.current = arenaLaunchSeq;
    const spec = compiledArenaSpec;
    // Robô novo: as voltas do anterior não contam na missão
    useArenaStore.getState().resetProgress();
    setConfig((prev) => ({
      ...prev,
      scenario: spec.recommendedScenario,
      wheelType: spec.wheelType,
      motorId: spec.motorId,
      batteryId: spec.batteryId,
      showIrBar: spec.hasIrBar,
      showUltrasonicSensor: spec.hasUltrasonic,
      showSumoBlade: spec.hasSumoBlade,
      chassisColorOverride: spec.chassisColorHex,
      useCustomCadChassis: Boolean(spec.cadPresetId || useCadStore.getState().evalResult?.ok),
      customCadMassGrams: spec.totalMassGrams,
      compiledAssembly: spec,
    }));
  }, [arenaLaunchSeq, compiledArenaSpec]);

  // Live PID / throttle / controlMode updates without resetting world
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || !ready) return;
    engine.updateConfig(config, false);
  }, [
    ready,
    config.controlMode,
    config.pidKp,
    config.pidKi,
    config.pidKd,
    config.baseThrottlePct,
    config.ambientLightNoisePct,
  ]);

  // Wake RAF cleanly when tab becomes active or running toggles on
  useEffect(() => {
    if (active) {
      wakeRenderRef.current();
    }
  }, [active, running, cameraMode]);

  const handleReset = () => {
    const engine = engineRef.current;
    if (!engine) return;
    const t = engine.reset(config);
    syncVisualsFromTelemetry(t, 0);
    setTelemetry(t);
    wakeRenderRef.current();
  };

  const retryTrack = () => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.retryFromCheckpoint();
    const t = engine.step(1 / 60);
    syncVisualsFromTelemetry(t, 0);
    setTelemetry(t);
    wakeRenderRef.current();
  };

  // Tempos de pistas ou projetos diferentes não se comparam
  const projectId = useProjectStore((s) => s.currentId);
  useEffect(() => {
    const track = trackKeyOf(config);
    const saved = useArenaStore.getState().laps.filter((l) => l.track === track);
    trackLog.clear(Math.max(0, ...saved.map((l) => l.attempt)) + 1);
  }, [projectId, config.lineTrackTemplate, config.customTrack]);

  const exportTelemetry = () => {
    const url = URL.createObjectURL(new Blob([trackLog.toCsv()], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'telemetria-lacor.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // Código novo é tentativa nova: o robô volta para a largada.
  const firmwareCode = useLabStore((s) => s.firmwareCode);
  useEffect(() => {
    if (configRef.current.controlMode === 'firmware') handleReset();
  }, [firmwareCode]);

  const updatePartAttr = useLabStore((s) => s.updatePartAttr);
  const { camera } = wiring;
  const camPose = ({ posMm, yawDeg }: ArenaTelemetry) => ({ xMm: posMm[0], zMm: posMm[2], yawRad: (yawDeg * Math.PI) / 180 });
  const wired = followsWiring(wiring, config.scenario);
  const duel = config.scenario === 'sumo_push' && (config.sumoRival ?? 'box') !== 'box';
  const codeDrivesWheels = config.controlMode === 'firmware' && wired && wiring.motors !== null;

  const updateCfg = <K extends keyof RobotArenaConfig>(key: K, value: RobotArenaConfig[K]) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="studio flex-1 flex min-h-0 overflow-hidden bg-input select-none">
      {/* Left Configuration Sidebar */}
      <aside className="w-[276px] shrink-0 bg-panel border-r border-line flex flex-col overflow-y-auto p-3 space-y-3 text-[12px]">
        {config.compiledAssembly && (
          <div
            data-testid="arena-compiled-assembly-card"
            className="p-2.5 rounded border border-accent/60 bg-accent/10 space-y-1.5"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-mono-tech uppercase text-accent-ink font-semibold">
                Montagem 3D Ativa
              </span>
              <button
                type="button"
                onClick={() => {
                  useAssemblyStore.getState().clearCompiledArenaSpec();
                  setConfig((prev) => ({ ...prev, compiledAssembly: null }));
                }}
                className="text-[11px] text-ink-2 hover:text-ink underline"
              >
                Limpar
              </button>
            </div>
            <div className="font-semibold text-ink leading-snug">
              {config.compiledAssembly.assemblyName}
            </div>
            <div className="grid grid-cols-2 gap-1 font-mono-tech text-[11px] text-accent-ink">
              <span>Massa: {config.compiledAssembly.totalMassGrams.toFixed(1)} g</span>
              <span>Peças: {config.compiledAssembly.partCount}</span>
            </div>
            <div className="font-mono-tech text-[11px] text-warn-ink">
              CoM: X {config.compiledAssembly.comOffsetMm[0]} · Y {config.compiledAssembly.comOffsetMm[1]} · Z{' '}
              {config.compiledAssembly.comOffsetMm[2]} mm
            </div>
            {config.compiledAssembly.warnings.map((w, i) => (
              <div key={i} className="text-[11px] text-warn-ink leading-tight">
                ⚠ {w}
              </div>
            ))}
          </div>
        )}
        <div>
          <div className="text-[11px] font-mono-tech uppercase text-ink-2 mb-1.5">
            Cenário de Competição 
          </div>
          <div className="grid grid-cols-1 gap-1">
            {(
              [
                ['line_follower', 'Seguidor de linha'],
                ['torque_ramp', 'Rampa de Torque & Peso'],
                ['sumo_push', 'Mini-Sumô (Empurrão & Impacto)'],
                ['ftc_modular', 'Arena FTC Modular (Mecanum + Bolas)'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                data-testid={`arena-scenario-${id}`}
                onClick={() => updateCfg('scenario', id)}
                className={`min-h-8 px-2.5 py-1 rounded border text-left font-medium transition-colors ${
                  config.scenario === id
                    ? 'bg-accent/15 border-accent text-ink'
                    : 'bg-input border-line text-ink-2 hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {/* Track Map Template Selector (Line Follower) */}
          {config.scenario === 'line_follower' && (
            <>
              <label className="block space-y-1 pt-1">
                <span className="text-ink-2">Pista</span>
                <select
                  data-testid="arena-track-template"
                  value={readyTrack ? `obr:${readyTrack.id}` : (config.lineTrackTemplate ?? 'chicane_s')}
                  onChange={(e) => {
                    const id = e.target.value;
                    if (id.startsWith('obr:')) {
                      const tiles = decodeTiles(tileTemplate(id.slice(4)).code)!;
                      setConfig((prev) => ({ ...prev, customTrack: { points: [], tiles }, lineTrackTemplate: 'custom' }));
                    } else updateCfg('lineTrackTemplate', id as LineTrackTemplateId);
                  }}
                  className="w-full h-7 bg-input border border-line rounded px-2 text-ink"
                >
                  {LINE_ONLY_TRACKS.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.name}
                    </option>
                  ))}
                  {(Object.keys(TILE_TEMPLATE_GROUPS) as TileTemplateGroup[]).map((g) => (
                    <optgroup key={g} label={TILE_TEMPLATE_GROUPS[g]}>
                      {TILE_TEMPLATES.filter((t) => t.group === g).map((t) => (
                        <option key={t.id} value={`obr:${t.id}`}>
                          {t.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                  {config.customTrack && !readyTrack && <option value="custom">Minha pista</option>}
                </select>
              </label>
              <button
                type="button"
                data-testid="arena-draw-track"
                onClick={() => setEditingTrack(config.customTrack && !config.customTrack.tiles ? 'free' : 'tiles')}
                className="mt-1 w-full min-h-8 rounded text-[12px] text-accent-ink hover:bg-raised"
              >
                {config.customTrack ? 'Editar minha pista' : 'Montar pista da OBR por ladrilhos'}
              </button>
              <button type="button" data-testid="arena-sheet" onClick={() => setJudging(true)} className="w-full min-h-8 rounded text-[12px] text-accent-ink hover:bg-raised">
                Súmula do juiz
              </button>
              {(!config.customTrack || !config.customTrack.tiles) && (
                <button
                  type="button"
                  data-testid="arena-other-editor"
                  onClick={() => setEditingTrack(config.customTrack ? 'tiles' : 'free')}
                  className="w-full min-h-8 rounded text-[12px] text-accent-ink hover:bg-raised"
                >
                  {config.customTrack ? 'Montar pista da OBR por ladrilhos' : 'Desenhar pista livre'}
                </button>
              )}
            </>
          )}
        </div>

        {/* Scenario-Specific Controls */}
        <div className="pt-2 border-t border-line space-y-2">
          <div className="text-[11px] font-mono-tech uppercase text-ink-2">
            Controle & Condições de Pista
          </div>

          <div className="grid grid-cols-3 gap-1 bg-input p-0.5 rounded border border-line">
            <button
              type="button"
              onClick={() => updateCfg('controlMode', 'auto')}
              className={`h-6 rounded font-mono-tech text-[11px] ${
                config.controlMode === 'auto'
                  ? 'bg-accent/20 text-accent-ink'
                  : 'text-ink-2'
              }`}
            >
              Auto
            </button>
            <button
              type="button"
              onClick={() => updateCfg('controlMode', 'manual')}
              className={`h-6 rounded font-mono-tech text-[11px] flex items-center justify-center gap-0.5 ${
                config.controlMode === 'manual'
                  ? 'bg-accent/20 text-accent-ink'
                  : 'text-ink-2'
              }`}
            >
              <Gamepad2 className="w-3 h-3" />
              <span>WASD</span>
            </button>
            <button
              type="button"
              data-testid="arena-mode-firmware"
              onClick={() => updateCfg('controlMode', 'firmware')}
              className={`h-6 rounded font-mono-tech text-[11px] flex items-center justify-center gap-0.5 ${
                config.controlMode === 'firmware'
                  ? 'bg-accent/25 text-accent-ink'
                  : 'text-ink-2'
              }`}
            >
              <Cpu className="w-3 h-3" />
              <span>Código</span>
            </button>
          </div>

          {config.controlMode === 'firmware' && (
            <div className="space-y-2">
              <button
                type="button"
                data-testid="arena-avr-toggle"
                onClick={() => {
                  if (simRunning) {
                    stopSimulation();
                    return;
                  }
                  handleReset();
                  startSimulation();
                  setRunning(true);
                }}
                className={`w-full h-8 rounded text-[12px] font-medium ${
                  simRunning ? 'bg-raised text-ink' : 'bg-accent-solid hover:bg-accent-solid/85 text-white'
                }`}
              >
                {simRunning ? 'Parar o código' : 'Ligar o código'}
              </button>
              <button
                type="button"
                data-testid="arena-edit-code"
                onClick={() => {
                  useLabStore.getState().setWorkspaceTab('electronics');
                  useLabStore.getState().setDrawerOpen(true);
                }}
                className="w-full h-8 rounded text-[12px] text-accent-ink hover:bg-raised"
              >
                Editar o código
              </button>
              {compileError && (
                <p role="alert" className="text-danger-ink leading-snug">
                  {compileError}
                </p>
              )}
              <Live feed={feed}>{(telemetry) => wired && config.scenario !== 'torque_ramp' ? (
                <>
                  {config.scenario === 'sumo_push' && (
                    <p className="text-ink-2 leading-snug">
                      Os sensores de linha enxergam a borda branca do dojô. {duel ? 'Adversário' : 'Caixa'} a {telemetry.frontObstacleDistCm} cm.
                    </p>
                  )}
                  <LineReadings line={telemetry.lineBar} pins={wiring.line} />
                  <div className="flex justify-between text-ink-2">
                    <span>Rodas (esq. / dir.)</span>
                    <span className="tabular-nums text-ink">
                      {telemetry.wheelThrottle.map((v) => `${Math.round(v * 100)}%`).join(' / ')}
                    </span>
                  </div>
                  {config.scenario === 'line_follower' && wiring.missing.length > 0 && (
                    <div data-testid="arena-wiring-missing" className="text-warn-ink leading-snug">
                      Falta na bancada:
                      <ul className="mt-1 space-y-1 list-disc pl-4">
                        {wiring.missing.map((m) => (
                          <li key={m}>{m}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-ink-2 leading-snug">
                  D5 anda para a frente, D6 para trás e D7 vira. Obstáculo a {telemetry.frontObstacleDistCm} cm.
                </p>
              )}</Live>
            </div>
          )}

          {config.scenario === 'ftc_modular' && (
            <button
              type="button"
              data-testid="arena-fire-ball"
              onClick={() => {
                engineRef.current?.fireFtcBall();
                wakeRenderRef.current();
              }}
              className="w-full h-7 rounded bg-accent/20 hover:bg-accent/30 border border-accent/60 text-accent-ink font-mono-tech text-[11px] font-semibold flex items-center justify-center gap-1.5"
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>Disparar Bolinha (Espaço · Q/E Strafe)</span>
            </button>
          )}

          {!codeDrivesWheels && <div className="space-y-1">
            <div className="flex justify-between">
              <span className="text-ink-2">Potência Base (PWM)</span>
              <span className="font-mono-tech text-accent-ink">{config.baseThrottlePct}%</span>
            </div>
            <input
              type="range"
              min={25}
              max={100}
              step={5}
              value={config.baseThrottlePct}
              onChange={(e) => updateCfg('baseThrottlePct', Number(e.target.value))}
              className="w-full accent-accent"
            />
          </div>}

          {config.scenario === 'line_follower' && (
            <>
              {config.controlMode === 'auto' && <div className="grid grid-cols-3 gap-1.5 font-mono-tech text-[11px]">
                <label className="bg-input border border-line rounded p-1.5">
                  <div className="text-ink-3">Kp</div>
                  <input
                    type="number"
                    step={0.05}
                    min={0}
                    max={1}
                    value={config.pidKp}
                    onChange={(e) => updateCfg('pidKp', Number(e.target.value))}
                    className="w-full bg-transparent text-ink focus:outline-none"
                  />
                </label>
                <label className="bg-input border border-line rounded p-1.5">
                  <div className="text-ink-3">Ki</div>
                  <input
                    type="number"
                    step={0.01}
                    min={0}
                    max={0.5}
                    value={config.pidKi}
                    onChange={(e) => updateCfg('pidKi', Number(e.target.value))}
                    className="w-full bg-transparent text-ink focus:outline-none"
                  />
                </label>
                <label className="bg-input border border-line rounded p-1.5">
                  <div className="text-ink-3">Kd</div>
                  <input
                    type="number"
                    step={0.02}
                    min={0}
                    max={0.8}
                    value={config.pidKd}
                    onChange={(e) => updateCfg('pidKd', Number(e.target.value))}
                    className="w-full bg-transparent text-ink focus:outline-none"
                  />
                </label>
              </div>}
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-ink-2">Ruído dos sensores</span>
                  <span className="font-mono-tech text-warn-ink">
                    {config.ambientLightNoisePct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={60}
                  step={2}
                  value={config.ambientLightNoisePct}
                  aria-label="Ruído dos sensores"
                  data-testid="arena-sensor-noise"
                  onChange={(e) => updateCfg('ambientLightNoisePct', Number(e.target.value))}
                  className="w-full accent-warn"
                />
                <p className="text-ink-2 leading-snug">
                  Luz do ambiente, diferença entre sensores e falhas de eco. Teste com 20% ou mais antes da prova.
                </p>
              </div>
            </>
          )}

          {config.scenario === 'torque_ramp' && (
            <div className="space-y-1">
              <div className="flex justify-between">
                <span className="text-ink-2">Inclinação da Rampa</span>
                <span className="font-mono-tech text-accent-ink">{config.rampAngleDeg}°</span>
              </div>
              <input
                type="range"
                min={5}
                max={35}
                step={1}
                value={config.rampAngleDeg}
                onChange={(e) => updateCfg('rampAngleDeg', Number(e.target.value))}
                className="w-full accent-accent"
              />
            </div>
          )}

          {config.scenario === 'sumo_push' && (
            <div className="space-y-1">
              <label className="block space-y-1 pb-1">
                <span className="text-ink-2">Adversário</span>
                <select
                  data-testid="arena-sumo-rival"
                  value={config.sumoRival ?? 'box'}
                  onChange={(e) => {
                    updateCfg('sumoRival', e.target.value as SumoRivalId);
                    setScore({ won: 0, lost: 0 });
                  }}
                  className="w-full h-7 bg-input border border-line rounded px-2 text-ink"
                >
                  {Object.values(SUMO_RIVALS).map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </label>
              {duel && (
                <p className="text-ink-2 leading-snug pb-1">
                  Quem sai do dojô primeiro perde. O botão Reset começa outra rodada, com largada diferente.
                </p>
              )}
              <div className="flex justify-between">
                <span className="text-ink-2">{duel ? 'Peso do adversário' : 'Peso da caixa'}</span>
                <span className="font-mono-tech text-warn-ink">{config.sumoBoxMassGrams} g</span>
              </div>
              <input
                type="range"
                min={150}
                max={1500}
                step={50}
                value={config.sumoBoxMassGrams}
                onChange={(e) => updateCfg('sumoBoxMassGrams', Number(e.target.value))}
                className="w-full accent-warn"
              />
            </div>
          )}
        </div>

        {/* Robot Hardware, Appearance & Modular Attachments */}
        <div className="pt-2 border-t border-line space-y-2">
          <div className="text-[11px] font-mono-tech uppercase text-ink-2">
            Personalizar Robô & Hardware
          </div>

          {/* Toggle: Inject Real Manifold-3D CAD Chassis + Real Mass (unlocked for ALL scenarios!) */}
          <button
            type="button"
            data-testid="arena-use-cad-chassis"
            onClick={async () => {
              if (config.useCustomCadChassis) {
                setConfig((prev) => ({
                  ...prev,
                  useCustomCadChassis: false,
                  customCadMassGrams: null,
                }));
                return;
              }
              if (!useCadStore.getState().evalResult?.ok) {
                await useCadStore.getState().triggerEvaluate();
              }
              const ev = useCadStore.getState().evalResult;
              setConfig((prev) => ({
                ...prev,
                useCustomCadChassis: true,
                customCadMassGrams: ev?.ok ? ev.cadMassGrams : null,
              }));
            }}
            className={`w-full px-2.5 py-1.5 rounded border text-left transition-colors flex items-center justify-between gap-2 ${
              config.useCustomCadChassis
                ? 'bg-accent/20 border-accent text-accent-ink'
                : 'bg-input border-line text-ink-2 hover:text-ink'
            }`}
          >
            <span className="flex items-center gap-1.5 font-medium truncate">
              <Box className="w-3.5 h-3.5 text-accent-ink shrink-0" />
              <span className="truncate">
                {config.useCustomCadChassis ? `CAD: ${cadDocName}` : 'Usar Meu Chassi do CAD 3D'}
              </span>
            </span>
            <span className="font-mono-tech text-[11px] text-accent-ink shrink-0">
              {cadEvalResult?.ok ? `${cadEvalResult.cadMassGrams.toFixed(0)}g` : 'CAD'}
            </span>
          </button>

          {config.useCustomCadChassis && (
            <select
              data-testid="arena-cad-preset"
              value={cadPresetId}
              onChange={async (e) => {
                useCadStore.getState().loadCadPreset(e.target.value);
                await useCadStore.getState().triggerEvaluate();
                const ev = useCadStore.getState().evalResult;
                setConfig((prev) => ({
                  ...prev,
                  customCadMassGrams: ev?.ok ? ev.cadMassGrams : prev.customCadMassGrams,
                }));
              }}
              className="w-full h-7 bg-input border border-accent/50 rounded px-2 text-accent-ink"
            >
              {LACOR_CAD_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
              {!LACOR_CAD_PRESETS.some((p) => p.id === cadPresetId) && (
                <option value={cadPresetId}>{cadDocName}</option>
              )}
            </select>
          )}

          {/* Chassis Color Swatches */}
          <div className="space-y-1">
            <span className="text-ink-2 block">Cor / Acabamento do Chassi</span>
            <div className="flex items-center gap-1.5">
              {(
                [
                  [null, 'Padrão', 'linear-gradient(135deg,#2a303a 50%,#14171c 50%)'],
                  ['#f97316', 'Laranja LACOR', '#f97316'],
                  ['#0ea5e9', 'Ciano', '#0ea5e9'],
                  ['#dc2626', 'Vermelho', '#dc2626'],
                  ['#22c55e', 'Verde', '#22c55e'],
                  ['#f8fafc', 'Branco', '#f8fafc'],
                ] as const
              ).map(([hex, label, bg]) => {
                const activeSwatch = (config.chassisColorOverride ?? null) === hex;
                return (
                  <button
                    key={label}
                    type="button"
                    title={label}
                    onClick={() => updateCfg('chassisColorOverride', hex)}
                    className={`w-6 h-5 rounded border transition-transform ${
                      activeSwatch
                        ? 'border-accent scale-110 ring-1 ring-accent'
                        : 'border-line hover:border-line'
                    }`}
                    style={{ background: bg }}
                  />
                );
              })}
            </div>
          </div>

          {/* Wheel Type Selector */}
          <div className="space-y-1">
            <span className="text-ink-2 block">Tipo de Roda</span>
            <div className="grid grid-cols-3 gap-1 bg-input p-0.5 rounded border border-line">
              {(
                [
                  ['slick', 'Slick'],
                  ['offroad', 'Off-Road'],
                  ['mecanum', 'Mecanum'],
                ] as Array<[WheelTypeId, string]>
              ).map(([wt, lbl]) => (
                <button
                  key={wt}
                  type="button"
                  data-testid={`arena-wheel-${wt}`}
                  onClick={() => updateCfg('wheelType', wt)}
                  className={`h-6 rounded font-mono-tech text-[11px] transition-colors ${
                    (config.wheelType ?? 'slick') === wt
                      ? 'bg-accent/20 text-accent-ink font-semibold'
                      : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* Modular Snap-on Attachments */}
          <div className="space-y-1">
            <span className="text-ink-2 block">Módulos Encaixáveis</span>
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => updateCfg('showIrBar', config.showIrBar === false ? true : false)}
                className={`h-6 rounded border font-mono-tech text-[11px] transition-colors ${
                  config.showIrBar !== false
                    ? 'bg-accent/20 border-accent/60 text-accent-ink'
                    : 'bg-input border-line text-ink-3'
                }`}
              >
                Barra IR
              </button>
              <button
                type="button"
                data-testid="arena-toggle-blade"
                onClick={() => updateCfg('showSumoBlade', !config.showSumoBlade)}
                className={`h-6 rounded border font-mono-tech text-[11px] transition-colors ${
                  config.showSumoBlade
                    ? 'bg-accent/20 border-accent/60 text-accent-ink'
                    : 'bg-input border-line text-ink-3'
                }`}
              >
                Lâmina Sumô
              </button>
              <button
                type="button"
                data-testid="arena-toggle-hcsr04"
                onClick={() => updateCfg('showUltrasonicSensor', !config.showUltrasonicSensor)}
                className={`h-6 rounded border font-mono-tech text-[11px] transition-colors ${
                  config.showUltrasonicSensor
                    ? 'bg-accent/20 border-accent/60 text-accent-ink'
                    : 'bg-input border-line text-ink-3'
                }`}
              >
                HC-SR04
              </button>
            </div>
          </div>

          <label className="block space-y-1">
            <span className="text-ink-2">Par de Motores DC</span>
            <select
              value={config.motorId}
              onChange={(e) => updateCfg('motorId', e.target.value as MotorPresetId)}
              className="w-full h-7 bg-input border border-line rounded px-2 text-ink"
            >
              {Object.values(MOTOR_PRESETS).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-ink-2">Bateria (Queda de Tensão Real)</span>
            <select
              value={config.batteryId}
              onChange={(e) => updateCfg('batteryId', e.target.value as BatteryPresetId)}
              className="w-full h-7 bg-input border border-line rounded px-2 text-ink"
            >
              {Object.values(BATTERY_PRESETS).map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-ink-2">Material do Chassi (Fragilidade)</span>
            <select
              value={config.chassisMaterial}
              onChange={(e) => updateCfg('chassisMaterial', e.target.value as ChassisMaterialId)}
              className="w-full h-7 bg-input border border-line rounded px-2 text-ink"
            >
              {Object.values(CHASSIS_MATERIALS).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.yieldStrengthMpa} MPa)
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-1">
            <div className="flex justify-between">
              <span className="text-ink-2">Espessura Chassi</span>
              <span className="font-mono-tech text-accent-ink">{config.chassisThicknessMm} mm</span>
            </div>
            <input
              type="range"
              min={1.2}
              max={5.0}
              step={0.1}
              value={config.chassisThicknessMm}
              onChange={(e) => updateCfg('chassisThicknessMm', Number(e.target.value))}
              className="w-full accent-accent"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between">
              <span className="text-ink-2">Carga Extra (Lastro)</span>
              <span className="font-mono-tech text-accent-ink">+{config.extraPayloadGrams} g</span>
            </div>
            <input
              type="range"
              min={0}
              max={1000}
              step={50}
              value={config.extraPayloadGrams}
              onChange={(e) => updateCfg('extraPayloadGrams', Number(e.target.value))}
              className="w-full accent-accent"
            />
          </div>

          <label className="block space-y-1">
            <span className="text-ink-2">Piso / Coeficiente de Atrito</span>
            <select
              value={config.floorMaterial}
              onChange={(e) => updateCfg('floorMaterial', e.target.value as FloorMaterialId)}
              className="w-full h-7 bg-input border border-line rounded px-2 text-ink"
            >
              {Object.values(FLOOR_MATERIALS).map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </aside>

      {/* Center 3D Physics Viewport */}
      <div className="studio-view flex-1 relative min-w-0 min-h-0">
        <div ref={containerRef} className="w-full h-full" />
        {editingTrack === 'tiles' && active && (
          <TileEditor
            initial={config.customTrack?.tiles ?? decodeTiles(tileTemplate('facil').code)!}
            onClose={() => setEditingTrack(null)}
            onFreeDraw={() => setEditingTrack('free')}
            onApply={(tiles) => {
              setConfig((prev) => ({ ...prev, customTrack: { points: [], tiles }, lineTrackTemplate: 'custom' }));
              setEditingTrack(null);
            }}
          />
        )}
        {judging && active && <ObrScoreSheet board={config.lineTrackTemplate === 'custom' ? (config.customTrack?.tiles ?? null) : null} onClose={() => setJudging(false)} />}
        {editingTrack === 'free' && active && (
          <TrackEditor
            initial={config.customTrack && !config.customTrack.tiles ? config.customTrack : toCustomTrack(config.lineTrackTemplate ?? 'chicane_s')}
            onClose={() => setEditingTrack(null)}
            onApply={(customTrack) => {
              setConfig((prev) => ({ ...prev, customTrack, lineTrackTemplate: 'custom' }));
              setEditingTrack(null);
            }}
          />
        )}

        {/* Top-left Playback & Camera HUD */}
        <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-panel/90 backdrop-blur border border-line rounded-md px-2 py-1.5">
          <button
            type="button"
            data-testid="arena-play-toggle"
            onClick={() => setRunning((r) => !r)}
            className={`h-6 px-2.5 rounded text-[12px] font-medium flex items-center gap-1 border ${
              running
                ? 'bg-raised border-line text-ink'
                : 'bg-accent-solid border-accent-solid text-white'
            }`}
          >
            {running ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{running ? 'Pausar' : 'Rodar'}</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="h-6 px-2 rounded bg-input hover:bg-raised border border-line text-[12px] text-ink flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>

          <div className="w-px h-4 bg-raised mx-0.5" />

          <Camera className="w-3.5 h-3.5 text-ink-2" />
          {(
            [
              ['follow', 'Seguir'],
              ['free', 'Livre'],
              ['top', 'Topo'],
            ] as const
          ).map(([m, lbl]) => (
            <button
              key={m}
              type="button"
              onClick={() => setCameraMode(m)}
              className={`h-6 px-2 rounded font-mono-tech text-[11px] ${
                cameraMode === m
                  ? 'bg-accent-solid text-white font-semibold'
                  : 'text-ink-2 hover:text-ink'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        {/* Bottom-center Live 8-IR Sensor Array HUD (Line Follower) */}
        {config.scenario === 'line_follower' && config.controlMode !== 'firmware' && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-panel/92 backdrop-blur border border-line rounded-md px-3 py-1.5 flex items-center gap-3">
            <span className="font-mono-tech text-[11px] text-ink-2">BARRA 8× IR</span>
            <Live feed={feed}>{(telemetry) => (<>
            <div className="flex items-center gap-1.5">
              {telemetry.irBinary.map((on, idx) => (
                <div
                  key={idx}
                  className={`w-3.5 h-3.5 rounded-sm border transition-colors ${
                    on
                      ? 'bg-ok border-ok shadow-[0_0_8px_#22c55e]'
                      : 'bg-input border-line'
                  }`}
                  title={`Sensor IR ${idx + 1}: ${(telemetry.irSensors[idx] * 100).toFixed(0)}%`}
                />
              ))}
            </div>
            <span className="font-mono-tech text-[11px] text-accent-ink">
              ERR: {telemetry.lineError >= 0 ? '+' : ''}
              {telemetry.lineError.toFixed(2)}
            </span>
            </>)}</Live>
          </div>
        )}

        {/* Bottom-left live status pill */}
        <div
          data-testid="arena-status-pill"
          className="absolute bottom-14 left-3 bg-panel/90 backdrop-blur border border-line rounded px-2.5 py-1 font-mono-tech text-[11px] text-ink"
        >
          <Live feed={feed}>{(telemetry) => telemetry.statusMessage}</Live>
        </div>
      </div>

      {/* Right Live Engineering Telemetry Panel */}
      <div className="w-[268px] shrink-0 min-h-0 flex flex-col">
      <MissionPanel />
      <aside className="flex-1 min-h-0 bg-panel border-l border-line p-3 overflow-y-auto space-y-2.5 text-[12px]">
        <div className="flex items-center justify-between pb-1.5 border-b border-line">
          <span className="font-mono-tech text-[11px] uppercase text-ink-2 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-accent-ink" />
            Telemetria Física 60 Hz
          </span>
          <span className="font-mono-tech text-[11px] text-ink-3">
            <Live feed={feed}>{(telemetry) => `${telemetry.simTimeSec.toFixed(1)}s`}</Live>
          </span>
        </div>

        {config.scenario === 'line_follower' && <LapPanel onExport={exportTelemetry} canExport={() => !trackLog.isEmpty} />}

        {active && camera && config.scenario === 'line_follower' && config.controlMode === 'firmware' && (
          <div data-testid="arena-camera" className="rounded border border-line bg-input">
            <Live feed={feed}>{(telemetry) => (
            <VisionPanel
              camera={camera.view}
              track={lineTrackOf(config)}
              pose={camPose(telemetry)}
              objects={telemetry.objects}
              reading={
                camera.missing ?? `Serial: ${describeView(lineTrackOf(config), { pose: camPose(telemetry), objects: telemetry.objects }, camera.view)}`
              }
              onChange={(next) => {
                for (const key of ['heightMm', 'tiltDeg', 'fovDeg', 'threshold'] as const) {
                  if (next[key] !== camera.view[key]) updatePartAttr(camera.partId, key, next[key]);
                }
              }}
            />
            )}</Live>
          </div>
        )}

        {active && config.controlMode === 'firmware' && (
          <div className="rounded border border-line bg-input">
            <div className="flex">
              {(['serial', 'pins'] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  data-testid={`arena-signals-${id}`}
                  aria-expanded={signals === id}
                  onClick={() => setSignals(signals === id ? null : id)}
                  className={`flex-1 h-8 ${signals === id ? 'text-ink bg-raised' : 'text-ink-2 hover:text-ink'}`}
                >
                  {id === 'serial' ? 'Gráfico da Serial' : 'Osciloscópio'}
                </button>
              ))}
            </div>
            {signals === 'serial' && <SerialPlot />}
            {signals === 'pins' && <PinScope />}
          </div>
        )}

        <Live feed={feed}>{(telemetry) => (<>
        {/* Speed & Mass */}
        <div className="grid grid-cols-2 gap-1.5 font-mono-tech">
          <div className="bg-input border border-line rounded p-2">
            <div className="text-[11px] text-ink-3 flex items-center gap-1">
              <Gauge className="w-3 h-3 text-accent-ink" /> VELOCIDADE
            </div>
            <div className="text-[14px] font-semibold text-ink mt-0.5">
              {telemetry.speedMs.toFixed(2)} <span className="text-[11px] text-ink-2">m/s</span>
            </div>
          </div>
          <div className="bg-input border border-line rounded p-2">
            <div className="text-[11px] text-ink-3 flex items-center gap-1">
              <Weight className="w-3 h-3 text-warn-ink" /> MASSA TOTAL
            </div>
            <div className="text-[14px] font-semibold text-ink mt-0.5">
              {telemetry.totalMassGrams.toFixed(0)}{' '}
              <span className="text-[11px] text-ink-2">g</span>
            </div>
          </div>
        </div>

        {/* Motor Torque & Current */}
        <div className="bg-input border border-line rounded p-2.5 space-y-1.5 font-mono-tech">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-ink-2 flex items-center gap-1">
              <Zap className="w-3 h-3 text-accent-ink" /> TORQUE E/D
            </span>
            <span className="text-ink">
              {telemetry.motorTorqueKgCm[0].toFixed(2)} / {telemetry.motorTorqueKgCm[1].toFixed(2)}{' '}
              kgf·cm
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-ink-2">CORRENTE TOTAL</span>
            <span
              className={
                telemetry.totalCurrentA > 2.2 ? 'text-danger-ink font-semibold' : 'text-ok-ink'
              }
            >
              {telemetry.totalCurrentA.toFixed(2)} A
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-ink-2 flex items-center gap-1">
              <BatteryCharging className="w-3 h-3 text-ok-ink" /> BATERIA SOB CARGA
            </span>
            <span
              className={
                telemetry.voltageSagPct > 14 ? 'text-warn-ink font-semibold' : 'text-ink'
              }
            >
              {telemetry.batteryVoltageV.toFixed(2)} V (−{telemetry.voltageSagPct.toFixed(0)}%)
            </span>
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-ink-2 flex items-center gap-1">
              <Flame className="w-3 h-3 text-danger-ink" /> TEMP. MOTOR
            </span>
            <span
              className={
                telemetry.thermalOverload ? 'text-danger-ink font-semibold' : 'text-ink'
              }
            >
              {telemetry.motorTempC.toFixed(1)} °C
            </span>
          </div>
        </div>

        {/* Structural Integrity / Fragility Meter */}
        <div
          className={`rounded border p-2.5 space-y-1.5 ${
            telemetry.structuralStatus === 'RUPTURA'
              ? 'bg-danger/15 border-danger/60'
              : telemetry.structuralStatus === 'ATENCAO'
                ? 'bg-warn/15 border-warn/60'
                : 'bg-input border-line'
          }`}
        >
          <div className="flex items-center justify-between font-mono-tech text-[11px]">
            <span className="flex items-center gap-1 text-ink">
              {telemetry.structuralStatus === 'RUPTURA' ? (
                <ShieldAlert className="w-3.5 h-3.5 text-danger-ink" />
              ) : telemetry.structuralStatus === 'ATENCAO' ? (
                <AlertTriangle className="w-3.5 h-3.5 text-warn-ink" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5 text-ok-ink" />
              )}
              ESTRUTURA ({CHASSIS_MATERIALS[config.chassisMaterial].name.split(' ')[0]})
            </span>
            <span className="font-semibold text-ink">{telemetry.structuralStatus}</span>
          </div>
          <div className="w-full h-2 bg-raised rounded overflow-hidden">
            <div
              className={`h-full transition-all ${
                telemetry.structuralStatus === 'RUPTURA'
                  ? 'bg-danger'
                  : telemetry.structuralStatus === 'ATENCAO'
                    ? 'bg-warn'
                    : 'bg-ok'
              }`}
              style={{ width: `${Math.min(100, telemetry.stressPct)}%` }}
            />
          </div>
          <div className="text-[11px] font-mono-tech text-ink-2 flex justify-between">
            <span>Estresse: {telemetry.stressPct.toFixed(0)}% σy</span>
            <span>Inclinação: {telemetry.pitchDeg.toFixed(1)}°</span>
          </div>
        </div>

        {/* Scenario Objective Card */}
        <div className="bg-input border border-line rounded p-2.5 font-mono-tech text-[11px] space-y-1">
          <div className="text-ink-2 uppercase">Métrica do Teste</div>
          {config.scenario === 'line_follower' && (
            <>
              <div className="text-ink">
                Estado:{' '}
                <span className={telemetry.onLine ? 'text-ok-ink' : 'text-danger-ink'}>
                  {telemetry.onLine ? 'NA LINHA' : 'FORA DA LINHA'}
                </span>
              </div>
              {telemetry.obr ? (
                <div data-testid="obr-score" className="space-y-1">
                  <div className="text-ink">
                    Pontos da OBR: {telemetry.obr.points}
                    {telemetry.objects.some((o) => o.rescued) && ` × ${rescueMultiplier(telemetry.objects).toFixed(2).replace('.', ',')} = ${roundUp(telemetry.obr.points * rescueMultiplier(telemetry.objects))}`}
                  </div>
                  <div className="text-ink-2">
                    Ladrilho {telemetry.obr.step + 1} de {telemetry.obr.steps}
                  </div>
                  <div className="text-ink-2">Partida e marcadores: {telemetry.obr.tilePoints}</div>
                  {telemetry.obr.failures > 0 && <div className="text-ink-2">Falhas de progresso: {telemetry.obr.failures}</div>}
                  {telemetry.obr.finishWaitSec !== null && <div className="text-warn-ink">Na chegada: fique parado por {Math.ceil(telemetry.obr.finishWaitSec)} s</div>}
                  {telemetry.obr.finished && <div className="text-ok-ink">Prova completa</div>}
                  {!telemetry.obr.finished && (
                    <button type="button" data-testid="obr-retry" onClick={retryTrack} className="w-full min-h-8 rounded bg-raised hover:bg-raised/70 text-ink">
                      Nova tentativa do último marcador
                    </button>
                  )}
                </div>
              ) : (
                <div className="text-ink">Voltas completas: {telemetry.lapCount}</div>
              )}
              {telemetry.invalidLaps > 0 && (
                <div className="text-warn-ink">Voltas que não valeram: {telemetry.invalidLaps}</div>
              )}
              {telemetry.bestLapSec !== null && (
                <div className="text-ink">Melhor volta: {telemetry.bestLapSec.toFixed(1).replace('.', ',')} s</div>
              )}
              {telemetry.wheelSlip && (
                <div className="text-warn-ink">⚠ Derrapagem detectada na curva!</div>
              )}
            </>
          )}
          {config.scenario === 'torque_ramp' && (
            <>
              <div className="text-ink">
                Altura alcançada: <span className="text-accent-ink">{telemetry.rampHeightReachedMm} mm</span>
              </div>
              <div className={telemetry.rampClimbed ? 'text-ok-ink font-semibold' : 'text-ink-2'}>
                {telemetry.rampClimbed ? '✓ TOPO DA RAMPA CONQUISTADO!' : 'Em subida / teste de torque'}
              </div>
            </>
          )}
          {duel && (
            <>
              <div data-testid="sumo-score" className="text-ink tabular-nums">
                Rodadas: {score.won} {score.won === 1 ? 'vitória' : 'vitórias'} e {score.lost}{' '}
                {score.lost === 1 ? 'derrota' : 'derrotas'}
              </div>
              <div
                className={
                  telemetry.sumoResult === 'won'
                    ? 'text-ok-ink font-semibold'
                    : telemetry.sumoResult === 'lost'
                      ? 'text-danger-ink font-semibold'
                      : 'text-ink-2'
                }
              >
                {telemetry.sumoResult === 'won'
                  ? '✓ Você venceu a rodada'
                  : telemetry.sumoResult === 'lost'
                    ? '✕ Você perdeu a rodada'
                    : 'Luta em andamento'}
              </div>
            </>
          )}
          {config.scenario === 'sumo_push' && !duel && (
            <>
              <div className="text-ink">
                Deslocamento da caixa:{' '}
                <span className="text-accent-ink">{telemetry.sumoBoxDisplacementMm} mm</span>
              </div>
              <div
                className={
                  telemetry.sumoBoxPushedOut ? 'text-ok-ink font-semibold' : 'text-ink-2'
                }
              >
                {telemetry.sumoBoxPushedOut
                  ? '✓ CAIXA EXPULSA DO DOJÔ!'
                  : 'Teste de empuxo em andamento'}
              </div>
            </>
          )}
          {config.scenario === 'ftc_modular' && (
            <>
              <div className="text-ink">
                Placar FTC:{' '}
                <span className="text-accent-ink font-semibold">{telemetry.ftcScore} pts</span>
              </div>
              <div className="text-ink">
                Bolas restantes: {telemetry.ftcBallsRemaining} / 6
              </div>
              <div className="text-ink-2">
                Lançador: {telemetry.launcherAngleDeg}° · Mecanum 4WD
              </div>
            </>
          )}
        </div>
        </>)}</Live>
      </aside>
      </div>
    </div>
  );
}

/** Leitura de cada sensor como o analogRead vê, com o pino em que ele está ligado. */
function LineReadings({ line, pins }: { line: number[]; pins: Array<string | null> }) {
  return (
    <div className="grid grid-cols-5 gap-1 text-center" data-testid="arena-line-readings">
      {line.map((black, i) => (
        <div key={i}>
          <div className="h-8 rounded bg-input relative overflow-hidden">
            <div className="absolute inset-x-0 bottom-0 bg-accent" style={{ height: `${Math.round(black * 100)}%` }} />
          </div>
          <div className="mt-1 text-[11px] text-ink tabular-nums">
            {pins[i] ? Math.min(1023, Math.floor((lineVolts(black) / 5) * 1024)) : '–'}
          </div>
          <div className="text-[11px] text-ink-2">{pins[i] ?? 'solto'}</div>
        </div>
      ))}
    </div>
  );
}
