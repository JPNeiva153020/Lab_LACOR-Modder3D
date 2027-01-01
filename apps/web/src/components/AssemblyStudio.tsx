import { useUiStore } from '../store/useUiStore.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { describeMove, firstSolidHit, isTyping, lookFrom, onSceneClick, pickedId, readPose } from '../scene/directEdit.js';
import { ViewCube, type ViewCubeHandle } from './ViewCube.js';
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  Download,
  Fan,
  FilePlus2,
  Magnet,
  Play,
  Pause,
  Rocket,
  ShieldAlert,
  Trash2,
  Weight,
  Wrench,
  Zap,
} from 'lucide-react';
import type { AssemblyGaugeId, AssemblyPartNode } from '@lacor/schema';
import { CATALOG_BY_ID } from '@lacor/catalog';
import { mergeParts, usePartsStore } from '../parts/usePartsStore.js';
import {
  CAD_MATERIAL_BY_ID,
  COMPETITION_GAUGES,
  LACOR_ASSEMBLY_PRESETS,
  LACOR_CAD_PRESETS,
  getPartAabb,
  type AssemblyAnalysisReport,
  type CadEvalResult,
} from '@lacor/cad-kernel';
import { cadWorkerClient } from '../cad/cadWorkerClient.js';
import { cyl, propellerBlade } from '../scene/partShapes.js';
import { buildSpokedWheel } from '../scene/wheelBuilder.js';
import { mergePart } from '../scene/mergeStatic.js';
import { disposeObjectTree } from '../scene/disposeUtils.js';
import { createFrameLoop } from '../scene/frameLoop.js';
import { applyStudioLight } from '../scene/studioLight.js';
import { buildComponentMesh } from '../scene/componentBuilders.js';
import { AlignPanel } from './AlignPanel.js';
import { RegulationReport } from './RegulationReport.js';
import { selectedIds, useAssemblyStore } from '../store/useAssemblyStore.js';
import { useCadStore } from '../store/useCadStore.js';
import { useLabStore } from '../store/useLabStore.js';

declare global {
  interface Window {
    __LACOR_ASSEMBLY_DEBUG__?: {
      selectPreset: (id: string) => void;
      setSpinPreview: (spin: boolean) => void;
      getAnalysis: () => AssemblyAnalysisReport;
    };
  }
}

const cadPresetMeshCache = new Map<string, CadEvalResult>();

function buildCadResultGroup(cadResult: CadEvalResult, colorHex: string): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.42,
    metalness: 0.14,
  });
  for (const part of cadResult.parts) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(part.positions.slice(), 3));
    if (part.normals.length === part.positions.length) {
      geo.setAttribute('normal', new THREE.BufferAttribute(part.normals.slice(), 3));
    } else {
      geo.computeVertexNormals();
    }
    geo.setIndex(new THREE.BufferAttribute(part.indices.slice(), 1));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);
  }
  return g;
}

function buildAssemblyWheelMesh(kind: string): THREE.Group {
  const wg = new THREE.Group();
  const isOff = kind === 'wheel.offroad';
  const isMec = kind === 'wheel.mecanum';
  const radius = isMec ? 22 : isOff ? 18 : 16.5;
  const width = isMec ? 22 : 16;

  // Seated with bottom at y = 0 (center at y = radius)
  const pivot = new THREE.Group();
  pivot.position.y = radius;
  pivot.userData = { spinRole: 'wheel' };

  const tireMat = new THREE.MeshStandardMaterial({
    color: '#181c22',
    roughness: isOff ? 0.94 : 0.82,
  });
  const hubMat = new THREE.MeshStandardMaterial({
    color: isOff ? '#cbd5e1' : isMec ? '#334155' : '#f97316',
    metalness: isOff ? 0.8 : 0.25,
    roughness: 0.32,
  });

  if (isMec) {
    const core = new THREE.Mesh(cyl(radius * 0.8, radius * 0.8, width, 32), hubMat);
    core.rotation.z = Math.PI / 2;
    core.castShadow = true;
    pivot.add(core);
  } else {
    pivot.add(buildSpokedWheel(radius, width, tireMat, hubMat));
  }

  if (isOff) {
    const lugMat = new THREE.MeshStandardMaterial({ color: '#0f1216', roughness: 0.96 });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const lug = new THREE.Mesh(new THREE.BoxGeometry(width + 0.8, 2.4, 3.6), lugMat);
      lug.position.set(0, Math.cos(a) * radius, Math.sin(a) * radius);
      lug.rotation.x = a;
      pivot.add(lug);
    }
  } else if (isMec) {
    const rollerMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.6 });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const r = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.8, width + 1, 8), rollerMat);
      r.position.set(0, Math.cos(a) * (radius - 1), Math.sin(a) * (radius - 1));
      r.rotation.x = a;
      r.rotation.z = Math.PI / 4;
      pivot.add(r);
    }
  }

  wg.add(pivot);
  return wg;
}

function buildAssemblyPropellerMesh(dir: 'CW' | 'CCW', colorHex = '#facc15'): THREE.Group {
  const pg = new THREE.Group();
  const spinGroup = new THREE.Group();
  spinGroup.position.y = 3;
  spinGroup.userData = { spinRole: 'propeller', spinSign: dir === 'CW' ? 1 : -1 };

  const propMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.34,
    metalness: 0.06,
  });
  const nutMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    metalness: 0.9,
    roughness: 0.2,
  });

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.0, 4.4, 16), propMat);
  spinGroup.add(hub);
  const nut = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 2.0, 6), nutMat);
  nut.position.y = 3.0;
  spinGroup.add(nut);

  const pitchSign = dir === 'CCW' ? -1 : 1;
  for (const turn of [0, Math.PI]) {
    const arm = new THREE.Group();
    const blade = new THREE.Mesh(propellerBlade(25.0, pitchSign), propMat);
    blade.rotation.z = Math.PI / 2;
    blade.castShadow = true;
    arm.rotation.y = turn;
    arm.add(blade);
    spinGroup.add(arm);
  }
  pg.add(spinGroup);
  return pg;
}

function buildComMarkerWithPlumb(com: [number, number, number]): THREE.Group {
  const g = new THREE.Group();
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(3.4, 18, 18),
    new THREE.MeshBasicMaterial({ color: '#facc15' }),
  );
  sphere.position.set(com[0], com[1], com[2]);
  g.add(sphere);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 5.4, 24),
    new THREE.MeshBasicMaterial({ color: '#0b1117', side: THREE.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(com[0], 0.25, com[2]);
  g.add(ring);

  const plumbGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(com[0], com[1], com[2]),
    new THREE.Vector3(com[0], 0.2, com[2]),
  ]);
  g.add(new THREE.Line(plumbGeo, new THREE.LineBasicMaterial({ color: '#facc15' })));
  return g;
}

interface AssemblyStudioProps {
  active: boolean;
}

export function AssemblyStudio({ active }: AssemblyStudioProps) {
  const presetId = useAssemblyStore((s) => s.presetId);
  const doc = useAssemblyStore((s) => s.doc);
  const analysis = useAssemblyStore((s) => s.analysis);
  const selectedPartId = useAssemblyStore((s) => s.selectedPartId);
  const showGauge = useAssemblyStore((s) => s.showGauge);
  const showCom = useAssemblyStore((s) => s.showCom);
  const showMates = useAssemblyStore((s) => s.showMates);
  const spinPreview = useAssemblyStore((s) => s.spinPreview);
  const activeCadMesh = useAssemblyStore((s) => s.activeCadMesh);
  const needsCadMesh = useAssemblyStore(
    (s) => !s.activeCadMesh && s.doc.parts.some((p) => p.sourceKind === 'cad_active'),
  );

  // Ao reabrir um projeto, a malha do chassi vindo do CAD é recalculada (não vai no arquivo)
  useEffect(() => {
    if (!needsCadMesh) return;
    let cancelled = false;
    void useCadStore
      .getState()
      .triggerEvaluate()
      .then(() => {
        const mesh = useCadStore.getState().evalResult;
        if (!cancelled && mesh?.ok && mesh.parts.length > 0) {
          useAssemblyStore.getState().setActiveCadMesh(mesh);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [needsCadMesh]);

  const loadAssemblyPreset = useAssemblyStore((s) => s.loadAssemblyPreset);
  const newBlankAssembly = useAssemblyStore((s) => s.newBlankAssembly);
  const setGaugeId = useAssemblyStore((s) => s.setGaugeId);
  const selectPart = useAssemblyStore((s) => s.selectPart);
  const extraIds = useAssemblyStore((s) => s.extraIds);
  const { toggleSelect, moveParts } = useAssemblyStore.getState();
  const [reportOpen, setReportOpen] = useState(false);
  const addCatalogPart = useAssemblyStore((s) => s.addCatalogPart);
  const library = usePartsStore((s) => s.library);
  const projectParts = usePartsStore((s) => s.projectParts);
  const customParts = useMemo(() => mergeParts(library, projectParts), [library, projectParts]);
  const addWheelPart = useAssemblyStore((s) => s.addWheelPart);
  const addPropellerPart = useAssemblyStore((s) => s.addPropellerPart);
  const addActiveCadChassis = useAssemblyStore((s) => s.addActiveCadChassis);
  const importWorkbenchElectronics = useAssemblyStore((s) => s.importWorkbenchElectronics);
  const sendAssemblyToArena = useAssemblyStore((s) => s.sendAssemblyToArena);
  const updatePart = useAssemblyStore((s) => s.updatePart);
  const removePart = useAssemblyStore((s) => s.removePart);
  const snapSelectedPartToChassis = useAssemblyStore((s) => s.snapSelectedPartToChassis);
  const toggleGauge = useAssemblyStore((s) => s.toggleGauge);
  const toggleCom = useAssemblyStore((s) => s.toggleCom);
  const toggleMates = useAssemblyStore((s) => s.toggleMates);
  const toggleSpinPreview = useAssemblyStore((s) => s.toggleSpinPreview);
  const exportAssemblyJson = useAssemblyStore((s) => s.exportAssemblyJson);

  const [cadVersion, setCadVersion] = useState(0);
  const [exportMsg, setExportMsg] = useState<string | null>(null);
  const [gizmoMode, setGizmoMode] = useState<'translate' | 'rotate'>('translate');

  const containerRef = useRef<HTMLDivElement | null>(null);
  const partsRootRef = useRef<THREE.Group | null>(null);
  const overlayRootRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const transformRef = useRef<TransformControls | null>(null);
  const attachedPartIdRef = useRef<string | null>(null);
  const viewCubeRef = useRef<ViewCubeHandle | null>(null);
  const [liveSize, setLiveSize] = useState<string | null>(null);
  const activeRef = useRef(active);
  activeRef.current = active;
  const spinRef = useRef(spinPreview);
  spinRef.current = spinPreview;
  const wakeRef = useRef<() => void>(() => {});

  // Ensure any referenced `cad_preset` meshes are evaluated once via cadWorkerClient
  useEffect(() => {
    let cancelled = false;
    const needed = doc.parts
      .filter((p) => p.sourceKind === 'cad_preset' && !cadPresetMeshCache.has(p.refId))
      .map((p) => p.refId);
    if (needed.length === 0) return;

    (async () => {
      for (const refId of needed) {
        const preset = LACOR_CAD_PRESETS.find((cp) => cp.id === refId);
        if (!preset) continue;
        const res = await cadWorkerClient.evaluate({ kind: 'visual', doc: preset.visualDoc });
        if (res.ok && !cancelled) {
          cadPresetMeshCache.set(refId, res);
          setCadVersion((v) => v + 1);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [doc.parts]);

  // Mount Three.js Studio scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#131720');

    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      1,
      4000,
    );
    camera.position.set(170, 150, 210);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    container.appendChild(renderer.domElement);

    applyStudioLight(scene, renderer, { extent: 200 });

    const grid = new THREE.GridHelper(320, 32, '#38bdf8', '#1e293b');
    (grid.material as THREE.Material).opacity = 0.28;
    (grid.material as THREE.Material).transparent = true;
    scene.add(grid);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(360, 360),
      new THREE.ShadowMaterial({ opacity: 0.32 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.05;
    floor.receiveShadow = true;
    scene.add(floor);

    const partsRoot = new THREE.Group();
    const overlayRoot = new THREE.Group();
    scene.add(partsRoot, overlayRoot);
    partsRootRef.current = partsRoot;
    overlayRootRef.current = overlayRoot;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 40;
    controls.maxDistance = 900;
    controlsRef.current = controls;

    const tc = new TransformControls(camera, renderer.domElement);
    tc.setSize(0.75);
    tc.setTranslationSnap(1);
    tc.setRotationSnap(THREE.MathUtils.degToRad(5));
    tc.setMode('translate');
    scene.add(tc.getHelper());
    transformRef.current = tc;

    const wakeForGizmo = () => loop.wake(3);
    tc.addEventListener('dragging-changed', (ev) => {
      controls.enabled = !ev.value;
      wakeForGizmo();
    });
    tc.addEventListener('change', wakeForGizmo);
    tc.addEventListener('objectChange', () => {
      const { object } = tc;
      if (!object) return;
      setLiveSize(describeMove(object, tc.mode));
      const { doc: current, selectedPartId: id, extraIds: extra } = useAssemblyStore.getState();
      const start = current.parts.find((p) => p.id === id)?.positionMm;
      if (!start || tc.mode !== 'translate' || extra.length === 0) return;
      for (const holder of partsRoot.children) {
        const part = current.parts.find((p) => p.id === holder.userData.pickId);
        if (!part || part.locked || !extra.includes(part.id)) continue;
        holder.position.set(...part.positionMm).add(object.position).sub(new THREE.Vector3(...start));
      }
      overlayRoot.children.forEach((o) => o instanceof THREE.BoxHelper && o.update());
    });
    tc.addEventListener('mouseUp', () => {
      setLiveSize(null);
      const obj = tc.object;
      const pid = attachedPartIdRef.current;
      if (!obj || !pid) return;
      const store = useAssemblyStore.getState();
      const start = store.doc.parts.find((p) => p.id === pid)?.positionMm;
      const ids = selectedIds(store);
      if (tc.mode === 'translate' && start && ids.length > 1) {
        const { positionMm: end } = readPose(obj);
        const move: [number, number, number] = [end[0] - start[0], end[1] - start[1], end[2] - start[2]];
        store.moveParts(Object.fromEntries(ids.map((id) => [id, move])));
      } else store.updatePart(pid, readPose(obj));
    });

    const stopClicks = onSceneClick(renderer.domElement, camera, tc, (ray, add) => {
      const id = pickedId(firstSolidHit(ray, [partsRoot])?.object ?? null);
      const store = useAssemblyStore.getState();
      if (add) id && store.toggleSelect(id);
      else store.selectPart(id);
    });

    const onKeyDown = (ev: KeyboardEvent) => {
      if (!activeRef.current || isTyping(ev.target)) return;
      const k = ev.key.toLowerCase();
      const { selectedPartId: id, duplicateSelected, removeSelected, selectPart: select } = useAssemblyStore.getState();
      if (ev.ctrlKey || ev.metaKey) {
        if (k !== 'd' || !id) return;
        ev.preventDefault();
        duplicateSelected();
      } else if (k === 'g') setGizmoMode('translate');
      else if (k === 'r') setGizmoMode('rotate');
      else if (k === 'escape') select(null);
      else if ((k === 'delete' || k === 'backspace') && id) removeSelected();
    };
    window.addEventListener('keydown', onKeyDown);

    const renderFrame = (_now: number, dt: number) => {
      if (spinRef.current && partsRootRef.current) {
        partsRootRef.current.traverse((obj) => {
          if (obj.userData.spinRole === 'propeller') {
            obj.rotation.y += (obj.userData.spinSign ?? 1) * dt * 14;
          } else if (obj.userData.spinRole === 'wheel') {
            obj.rotation.x -= dt * 3.5;
          }
        });
      }

      controls.update();
      renderer.render(scene, camera);
      viewCubeRef.current?.sync(camera);

      return spinRef.current;
    };

    const loop = createFrameLoop({
      renderer,
      visible: () => activeRef.current && container.clientWidth > 0 && container.clientHeight > 0,
      draw: renderFrame,
    });
    wakeRef.current = () => loop.wake(4);
    controls.addEventListener('change', () => loop.look(2));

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

    window.__LACOR_ASSEMBLY_DEBUG__ = {
      selectPreset: (id) => useAssemblyStore.getState().loadAssemblyPreset(id),
      setSpinPreview: (spin) => {
        if (useAssemblyStore.getState().spinPreview !== spin) {
          useAssemblyStore.getState().toggleSpinPreview();
        }
      },
      getAnalysis: () => useAssemblyStore.getState().analysis,
    };

    loop.resize(container.clientWidth, container.clientHeight);
    loop.prepare(scene, camera);

    return () => {
      loop.stop();
      window.removeEventListener('keydown', onKeyDown);
      stopClicks();
      ro.disconnect();
      delete window.__LACOR_ASSEMBLY_DEBUG__;
      tc.detach();
      tc.dispose();
      transformRef.current = null;
      controls.dispose();
      scene.environment?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    const tc = transformRef.current;
    if (!tc) return;
    tc.setMode(gizmoMode);
    wakeRef.current();
  }, [gizmoMode]);

  // Rebuild 3D Assembly scene & engineering overlays whenever doc / analysis / overlays change
  useEffect(() => {
    const partsRoot = partsRootRef.current;
    const overlayRoot = overlayRootRef.current;
    if (!partsRoot || !overlayRoot) return;

    transformRef.current?.detach();
    attachedPartIdRef.current = null;
    // Só refaz o que mudou: mover ou escolher uma peça não reconstrói as outras
    const kept = new Map<string, THREE.Object3D>();
    for (const holder of partsRoot.children) kept.set(String(holder.userData.pickId), holder.children[0]);
    partsRoot.clear();
    disposeObjectTree(overlayRoot);
    overlayRoot.clear();

    const collidingIds = new Set<string>();
    for (const c of analysis.collisions) {
      collidingIds.add(c.partAId);
      collidingIds.add(c.partBId);
    }

    for (const part of doc.parts) {
      const cached = part.sourceKind === 'cad_preset' ? cadPresetMeshCache.get(part.refId) : undefined;
      const { positionMm: _at, rotationDeg, ...shape } = part;
      const lying = rotationDeg[0] !== 0 || rotationDeg[2] !== 0;
      const isSelected = part.id === selectedPartId || extraIds.includes(part.id);
      const buildKey = JSON.stringify([shape, lying, isSelected, collidingIds.has(part.id)]);
      const cadMesh = part.sourceKind === 'cad_active' ? activeCadMesh : cached;
      const old = kept.get(part.id);
      const reused = old?.userData.buildKey === buildKey && old.userData.cadMesh === cadMesh;
      let nodeObj: THREE.Object3D | null = reused ? old : null;

      if (reused) kept.delete(part.id);
      else if (part.sourceKind === 'cad_preset') {
        if (cached) {
          nodeObj = buildCadResultGroup(cached, part.colorHex ?? '#38bdf8');
        } else {
          const fallback = new THREE.Mesh(
            new THREE.BoxGeometry(part.dimensionsMm[0], part.dimensionsMm[1], part.dimensionsMm[2]),
            new THREE.MeshStandardMaterial({ color: part.colorHex ?? '#64748b', roughness: 0.6 }),
          );
          fallback.position.y = part.dimensionsMm[1] / 2;
          nodeObj = fallback;
        }
      } else if (part.sourceKind === 'cad_active' && activeCadMesh) {
        nodeObj = buildCadResultGroup(activeCadMesh, part.colorHex ?? '#38bdf8');
      } else if (part.sourceKind === 'catalog') {
        const manifest = CATALOG_BY_ID[part.refId];
        if (manifest) {
          const attrs = { ...manifest.defaultAttrs };
          if (manifest.id === 'actuator.motor.fa130') {
            attrs.propeller = false; // Separate propeller child spins independently!
          }
          nodeObj = buildComponentMesh({
            part: {
              instanceId: part.id,
              componentId: manifest.id,
              label: part.name,
              positionMm: [0, 0],
              rotationDeg: 0,
              attrs,
            },
            manifest,
            selected: isSelected,
            alert: collidingIds.has(part.id) ? 'critical' : 'none',
            viewMode: '3d',
            baseYOffsetMm: 0,
          });
        }
      } else if (part.sourceKind === 'wheel') {
        nodeObj = buildAssemblyWheelMesh(part.refId);
      } else if (part.sourceKind === 'propeller') {
        nodeObj = buildAssemblyPropellerMesh(part.spinDirection ?? 'CW', part.colorHex ?? '#facc15');
      }

      if (nodeObj && !reused) {
        if (part.sourceKind === 'catalog' && lying) nodeObj.position.y -= part.dimensionsMm[1] / 2;
        Object.assign(nodeObj.userData, { buildKey, cadMesh });
        mergePart(nodeObj);
      }
      if (nodeObj) {
        const holder = new THREE.Group();
        holder.userData.pickId = part.id;
        holder.position.set(part.positionMm[0], part.positionMm[1], part.positionMm[2]);
        holder.rotation.set(
          THREE.MathUtils.degToRad(part.rotationDeg[0]),
          THREE.MathUtils.degToRad(part.rotationDeg[1]),
          THREE.MathUtils.degToRad(part.rotationDeg[2]),
        );
        holder.add(nodeObj);
        partsRoot.add(holder);
        if (extraIds.length > 0 && (part.id === selectedPartId || extraIds.includes(part.id))) {
          overlayRoot.add(new THREE.BoxHelper(holder, part.id === selectedPartId ? '#f8fafc' : '#3b82f6'));
        }
        if (part.id === selectedPartId && !part.locked && transformRef.current) {
          attachedPartIdRef.current = part.id;
          transformRef.current.attach(holder);
        }
      }
    }

    for (const gone of kept.values()) disposeObjectTree(gone);

    // Official Competition Inspection Gauge Box
    if (showGauge && analysis.gauge.maxSizeMm) {
      const [gw, gh, gd] = analysis.gauge.maxSizeMm;
      const gColor = analysis.gaugeCheck.passed ? '#22c55e' : '#ef4444';
      const boxGeo = new THREE.BoxGeometry(gw, gh, gd);
      const edges = new THREE.EdgesGeometry(boxGeo);
      const wire = new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({ color: gColor, transparent: true, opacity: 0.85 }),
      );
      wire.position.set(0, gh / 2, 0);
      overlayRoot.add(wire);

      const fill = new THREE.Mesh(
        boxGeo,
        new THREE.MeshBasicMaterial({
          color: gColor,
          transparent: true,
          opacity: 0.04,
          depthWrite: false,
        }),
      );
      fill.position.set(0, gh / 2, 0);
      overlayRoot.add(fill);
    }

    // Composite 3D Center of Mass (CoM) + Plumb Line
    if (showCom && doc.parts.length > 0) {
      overlayRoot.add(buildComMarkerWithPlumb(analysis.centerOfMassMm));
    }

    // Mates & Thrust Vectors
    if (showMates) {
      const anchorGeo = new THREE.SphereGeometry(2.4, 12, 12);
      const anchorMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
      for (const mate of doc.mates) {
        const dot = new THREE.Mesh(anchorGeo, anchorMat);
        dot.position.set(mate.anchorMm[0], mate.anchorMm[1], mate.anchorMm[2]);
        overlayRoot.add(dot);

        if (mate.jointKind === 'thruster_prop') {
          const arrow = new THREE.ArrowHelper(
            new THREE.Vector3(mate.axis[0], mate.axis[1], mate.axis[2]).normalize(),
            new THREE.Vector3(mate.anchorMm[0], mate.anchorMm[1] + 5, mate.anchorMm[2]),
            28,
            0x22c55e,
            7,
            4,
          );
          overlayRoot.add(arrow);
        }
      }
    }

    wakeRef.current();
  }, [doc, analysis, selectedPartId, extraIds, showGauge, showCom, showMates, cadVersion, activeCadMesh]);

  // Auto-frame camera cleanly when switching assembly presets
  useEffect(() => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const gaugeH = analysis.gauge.maxSizeMm?.[1] ?? 0;
    const maxSpan = Math.max(
      125,
      analysis.bboxSizeMm[0],
      analysis.bboxSizeMm[2],
      analysis.gauge.maxSizeMm?.[0] ?? 0,
      gaugeH * 1.15,
    );
    const dist = maxSpan * 1.38;
    cam.position.set(dist * 0.78, dist * 0.72, dist * 0.94);
    ctrl.target.set(0, Math.max(22, Math.max(analysis.bboxSizeMm[1], gaugeH) * 0.42), 0);
    ctrl.update();
    wakeRef.current();
  }, [presetId]);

  useEffect(() => {
    if (active) wakeRef.current();
  }, [active, spinPreview]);

  const selectedPart: AssemblyPartNode | null =
    doc.parts.find((p) => p.id === selectedPartId) ?? null;

  const handleImportActiveCad = async () => {
    let ev = useCadStore.getState().evalResult;
    if (!ev?.ok) {
      await useCadStore.getState().triggerEvaluate();
      ev = useCadStore.getState().evalResult;
    }
    if (!ev?.ok) return;
    const cadDoc = useCadStore.getState().visualDoc;
    const mat = CAD_MATERIAL_BY_ID[cadDoc.materialId] ?? CAD_MATERIAL_BY_ID.pla;
    addActiveCadChassis(ev, cadDoc.name, mat.colorHex);
  };

  const handleExport = () => {
    const res = exportAssemblyJson();
    if (res.ok) {
      setExportMsg(`Exportado ${res.fileName} (${(res.bytes / 1024).toFixed(1)} KB)`);
      setTimeout(() => setExportMsg(null), 3500);
    }
  };

  return (
    <div className="studio flex-1 flex min-h-0 overflow-hidden bg-input text-ink select-none">
      {/* Left Sidebar: Presets, Palette, Parts Tree & Mate Snap */}
      <aside className="w-[288px] shrink-0 bg-panel border-r border-line flex flex-col min-h-0 overflow-y-auto p-3 space-y-3 text-[12px]">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono-tech uppercase text-ink-2">
              Montador Mecânico 3D
            </span>
            <button
              type="button"
              data-testid="btn-assembly-new"
              onClick={newBlankAssembly}
              className="px-1.5 py-0.5 rounded bg-input hover:bg-raised border border-line text-[11px] text-ink flex items-center gap-1"
            >
              <FilePlus2 className="w-3 h-3 text-accent-ink" /> Nova Vazia
            </button>
          </div>

          <select
            data-testid="select-assembly-preset"
            value={presetId}
            onChange={(e) => loadAssemblyPreset(e.target.value)}
            className="w-full h-7 bg-input border border-line rounded px-2 text-ink"
          >
            {LACOR_ASSEMBLY_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
            {presetId === 'asm-custom-blank' && (
              <option value="asm-custom-blank">Nova Montagem Livre (Do Zero)</option>
            )}
          </select>
        </div>

        {/* Add Parts Palette */}
        <div className="pt-2 border-t border-line space-y-1.5">
          <div className="text-[11px] font-mono-tech uppercase text-ink-2">
            Adicionar Peças & Atuadores
          </div>
          <button
            type="button"
            data-testid="btn-assembly-add-cad"
            onClick={() => void handleImportActiveCad()}
            className="w-full h-7 rounded bg-accent/15 hover:bg-accent/25 border border-accent/50 text-accent-ink font-medium flex items-center justify-center gap-1.5"
          >
            <Box className="w-3.5 h-3.5" />
            <span>Inserir Peça Atual do CAD 3D</span>
          </button>
          <button
            type="button"
            data-testid="btn-assembly-import-workbench"
            onClick={() => {
              const wbParts = useLabStore.getState().project.circuit.parts;
              const wbPoses = useCadStore.getState().workbenchPartPoses;
              const count = importWorkbenchElectronics(wbParts, wbPoses);
              if (count > 0) {
                setExportMsg(`${count} peça(s) importada(s) da Bancada (conexões preservadas)`);
                setTimeout(() => setExportMsg(null), 3500);
              }
            }}
            className="w-full h-7 rounded bg-raised hover:bg-raised/70 border border-line text-ink font-medium flex items-center justify-center gap-1.5"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Importar Bancada Eletrônica</span>
          </button>
          <button
            type="button"
            data-testid="open-mechanics"
            onClick={() => useUiStore.getState().setInventory({ works: 'assembly' })}
            className="w-full h-7 rounded bg-raised hover:bg-raised/70 border border-line text-ink font-medium"
          >
            Rodas, engrenagens e chassis
          </button>
          <div className="grid grid-cols-3 gap-1 text-[11px]">
            {(
              [
                ['board.arduino.uno', 'Uno R3'],
                ['board.heltec.lora32_v3', 'Heltec V3'],
                ['power.battery.lipo2s', 'LiPo 2S'],
                ['actuator.motor.fa130', 'FA-130'],
                ['actuator.servo.mg995', 'MG995'],
                ['sensor.hcsr04', 'HC-SR04'],
                ['sensor.ir.line_5ch', 'Barra IR'],
                ['sensor.color.tcs3200', 'Sensor cor'],
              ] as Array<[string, string]>
            ).concat(customParts.map((p) => [p.id, p.shortName])).map(([cid, lbl]) => (
              <button
                key={cid}
                type="button"
                onClick={() => addCatalogPart(cid)}
                className="h-6 px-1 truncate rounded bg-input hover:bg-raised border border-line text-ink"
              >
                + {lbl}
              </button>
            ))}
            <button
              type="button"
              onClick={() => addWheelPart('wheel.slick')}
              className="h-6 rounded bg-input hover:bg-raised border border-line text-ink"
            >
              + Slick
            </button>
            <button
              type="button"
              onClick={() => addWheelPart('wheel.offroad')}
              className="h-6 rounded bg-input hover:bg-raised border border-line text-ink"
            >
              + OffRoad
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1 text-[11px]">
            <button
              type="button"
              onClick={() => addWheelPart('wheel.mecanum')}
              className="h-6 rounded bg-input hover:bg-raised border border-line text-ink"
            >
              + Mecanum
            </button>
            <button
              type="button"
              onClick={() => addPropellerPart('CW')}
              className="h-6 rounded bg-accent/15 hover:bg-accent/25 border border-accent/40 text-accent-ink"
            >
              + Hélice CW
            </button>
            <button
              type="button"
              onClick={() => addPropellerPart('CCW')}
              className="h-6 rounded bg-accent/15 hover:bg-accent/25 border border-accent/40 text-accent-ink"
            >
              + Hélice CCW
            </button>
          </div>
        </div>

        {/* Assembly Parts & Mates Tree */}
        <div className="pt-2 border-t border-line space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono-tech uppercase text-ink-2">
            <span>Peças ({doc.parts.length})</span>
            <span>Juntas ({doc.mates.length})</span>
          </div>
          <div className="space-y-1 max-h-[190px] overflow-y-auto pr-0.5">
            {doc.parts.map((p) => {
              const sel = p.id === selectedPartId || extraIds.includes(p.id);
              const mate = doc.mates.find((m) => m.childPartId === p.id);
              return (
                <div
                  key={p.id}
                  onClick={(e) => (e.shiftKey || e.ctrlKey || e.metaKey ? toggleSelect(p.id) : selectPart(p.id))}
                  className={`px-2 py-1 rounded border cursor-pointer flex items-center justify-between gap-1 ${
                    sel
                      ? 'bg-raised border-accent'
                      : 'bg-input border-line hover:border-line'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium text-ink">{p.name}</div>
                    <div className="text-[11px] font-mono-tech text-ink-2">
                      {p.massGrams}g {mate ? `· ${mate.jointKind}` : ''}
                    </div>
                  </div>
                  {!p.locked && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removePart(p.id);
                      }}
                      className="p-0.5 text-ink-3 hover:text-danger-ink"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <AlignPanel
          count={extraIds.length + 1}
          boxes={() => {
            const store = useAssemblyStore.getState();
            return selectedIds(store).map((id) => ({ id, ...getPartAabb(store.doc.parts.find((p) => p.id === id)!) }));
          }}
          onMove={moveParts}
        />

        {/* Selected Part Transform & Magnetic Mate Snap */}
        {selectedPart && extraIds.length === 0 && (
          <div className="p-2 rounded bg-input border border-line space-y-2">
            <div className="flex items-center justify-between gap-1">
              <span className="font-semibold text-ink truncate">{selectedPart.name}</span>
              <button
                type="button"
                data-testid="btn-assembly-snap"
                onClick={snapSelectedPartToChassis}
                className="px-1.5 py-0.5 rounded bg-accent/20 hover:bg-accent/30 border border-accent/60 text-accent-ink text-[11px] flex items-center gap-1 shrink-0"
              >
                <Magnet className="w-3 h-3" /> Snap
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(['X', 'Y', 'Z'] as const).map((ax, idx) => (
                <label key={ax} className="flex flex-col gap-0.5">
                  <span className="text-[11px] font-mono-tech text-ink-2">Pos {ax}</span>
                  <input
                    type="number"
                    step={1}
                    value={selectedPart.positionMm[idx]}
                    onChange={(e) => {
                      const next: [number, number, number] = [...selectedPart.positionMm];
                      next[idx] = Number(e.target.value) || 0;
                      updatePart(selectedPart.id, { positionMm: next });
                    }}
                    className="h-6 bg-panel border border-line rounded px-1 font-mono-tech text-[11px]"
                  />
                </label>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(['RX', 'RY', 'RZ'] as const).map((ax, idx) => (
                <label key={ax} className="flex flex-col gap-0.5">
                  <span className="text-[11px] font-mono-tech text-ink-2">{ax}°</span>
                  <input
                    type="number"
                    step={15}
                    value={selectedPart.rotationDeg[idx]}
                    onChange={(e) => {
                      const next: [number, number, number] = [...selectedPart.rotationDeg];
                      next[idx] = Number(e.target.value) || 0;
                      updatePart(selectedPart.id, { rotationDeg: next });
                    }}
                    className="h-6 bg-panel border border-line rounded px-1 font-mono-tech text-[11px]"
                  />
                </label>
              ))}
            </div>
          </div>
        )}
      </aside>

      {/* Center 3D Assembly Viewport */}
      <div className="studio-view flex-1 relative min-w-0 min-h-0">
        <div ref={containerRef} className="w-full h-full" />

        {/* Top-left HUD */}
        <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 text-[12px] font-mono-tech text-ink-2 bg-panel/90 border border-line px-2.5 py-1 rounded">
          <Wrench className="w-3.5 h-3.5 text-accent-ink" />
          <span className="text-accent-ink font-semibold">MONTAGEM 3D</span>
          <span>|</span>
          <span>{analysis.partCount} peças</span>
          <span>|</span>
          <span>{analysis.mateCount} juntas</span>
        </div>

        {/* Top-right Overlay Toggles */}
        <div className="absolute top-3 right-3 flex items-center gap-1 bg-panel/90 border border-line p-1 rounded text-[12px] font-mono-tech">
          <button
            type="button"
            data-testid="btn-assembly-gizmo-translate"
            onClick={() => setGizmoMode('translate')}
            className={`px-2 py-0.5 rounded ${
              gizmoMode === 'translate'
                ? 'bg-accent/25 text-accent-ink font-semibold'
                : 'text-ink-2 hover:text-ink'
            }`}
          >
            Mover (G)
          </button>
          <button
            type="button"
            data-testid="btn-assembly-gizmo-rotate"
            onClick={() => setGizmoMode('rotate')}
            className={`px-2 py-0.5 rounded ${
              gizmoMode === 'rotate'
                ? 'bg-accent/25 text-accent-ink font-semibold'
                : 'text-ink-2 hover:text-ink'
            }`}
          >
            Girar (R)
          </button>
          <span className="text-ink-3">|</span>
          <button
            type="button"
            data-testid="btn-assembly-spin"
            onClick={toggleSpinPreview}
            className={`px-2 py-0.5 rounded flex items-center gap-1 ${
              spinPreview ? 'bg-accent/20 text-accent-ink' : 'text-ink-2 hover:text-ink'
            }`}
          >
            {spinPreview ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>Girar</span>
          </button>
          <button
            type="button"
            data-testid="btn-assembly-gauge"
            onClick={toggleGauge}
            className={`px-2 py-0.5 rounded ${
              showGauge ? 'bg-accent/20 text-accent-ink' : 'text-ink-2 hover:text-ink'
            }`}
          >
            Gabarito
          </button>
          <button
            type="button"
            onClick={toggleCom}
            className={`px-2 py-0.5 rounded ${
              showCom ? 'bg-accent/20 text-accent-ink' : 'text-ink-2 hover:text-ink'
            }`}
          >
            CoM
          </button>
          <button
            type="button"
            onClick={toggleMates}
            className={`px-2 py-0.5 rounded ${
              showMates ? 'bg-accent/20 text-accent-ink' : 'text-ink-2 hover:text-ink'
            }`}
          >
            Juntas
          </button>
        </div>
        <ViewCube
          ref={viewCubeRef}
          canSeeBelow={false}
          onView={(from) => {
            if (cameraRef.current && controlsRef.current) lookFrom(cameraRef.current, controlsRef.current, from);
            wakeRef.current();
          }}
        />
        <div
          data-testid="assembly-edit-hint"
          className="pointer-events-none absolute bottom-12 left-3 max-w-[70%] text-[12px] text-ink-2 bg-panel/90 border border-line px-2 py-1 rounded tabular-nums"
        >
          {liveSize ??
            (selectedPart?.locked
              ? 'Esta peça é a base da montagem e fica fixa.'
              : selectedPart
                ? extraIds.length > 0
                  ? 'Puxe as setas para mover todas juntas. Shift+clique tira ou põe uma peça.'
                  : 'Puxe as setas. Shift+clique escolhe mais peças. Ctrl+D duplica, Delete apaga.'
                : 'Clique em uma peça para editar.')}
        </div>
      </div>

      {/* Right Panel: Competition Gauge, Composite CoM, Drone TWR Calculator & Collision Check */}
      <aside className="w-[278px] shrink-0 bg-panel border-l border-line p-3 overflow-y-auto flex flex-col gap-3 text-[12px]">
        {/* Official Competition Gauge */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-mono-tech uppercase text-ink-2">
            Gabarito Oficial de Competição
          </div>
          <select
            data-testid="select-assembly-gauge"
            value={doc.gaugeId}
            onChange={(e) => setGaugeId(e.target.value as AssemblyGaugeId)}
            className="w-full h-7 bg-input border border-line rounded px-2 text-ink"
          >
            {Object.values(COMPETITION_GAUGES).map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>

          <div
            data-testid="assembly-gauge-card"
            className={`p-2.5 rounded border font-mono-tech text-[11px] space-y-1 ${
              analysis.gaugeCheck.passed
                ? 'bg-ok/10 border-ok/50'
                : 'bg-danger/15 border-danger/60'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-sans font-semibold text-ink flex items-center gap-1">
                {analysis.gaugeCheck.passed ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-ok-ink" />
                ) : (
                  <ShieldAlert className="w-3.5 h-3.5 text-danger-ink" />
                )}
                Inspeção Gabarito
              </span>
              <span
                className={`font-semibold ${
                  analysis.gaugeCheck.passed ? 'text-ok-ink' : 'text-danger-ink'
                }`}
              >
                {analysis.gaugeCheck.passed ? 'APROVADO' : 'REPROVADO'}
              </span>
            </div>
            <div className="text-ink">
              Dimensões: {analysis.bboxSizeMm[0]}×{analysis.bboxSizeMm[1]}×{analysis.bboxSizeMm[2]} mm
            </div>
            {analysis.gaugeCheck.violations.map((v, i) => (
              <div key={i} className="text-danger-ink text-[11px]">
                • {v}
              </div>
            ))}
          </div>
        </div>

        {/* Composite Mass & 3D Center of Mass */}
        <div className="p-2.5 rounded bg-input border border-line space-y-1.5 font-mono-tech text-[11px]">
          <div className="text-[11px] font-sans font-semibold uppercase text-ink-2 flex items-center gap-1">
            <Weight className="w-3.5 h-3.5 text-warn-ink" />
            Massa & CoM Composto
          </div>
          <div className="flex justify-between">
            <span className="text-ink-2">Massa Total</span>
            <span className="text-ink font-bold text-[12px]">
              {analysis.totalMassGrams.toFixed(1)} g
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink-2">Centro de Massa</span>
            <span className="text-accent-ink">
              X:{analysis.centerOfMassMm[0]} · Y:{analysis.centerOfMassMm[1]} · Z:
              {analysis.centerOfMassMm[2]}
            </span>
          </div>
          <div className="pt-1 border-t border-line flex justify-between text-[11px] text-ink-2">
            <span>Fixas: {analysis.jointCounts.fixed}</span>
            <span>Motores: {analysis.jointCounts.revolute_motor}</span>
            <span>Hélices: {analysis.jointCounts.thruster_prop}</span>
          </div>
        </div>

        {/* Drone Thrust-to-Weight Ratio (TWR) Calculator */}
        {analysis.droneTwr && (
          <div
            data-testid="assembly-twr-card"
            className={`p-2.5 rounded border space-y-1.5 font-mono-tech text-[11px] ${
              analysis.droneTwr.status === 'VOA_BEM'
                ? 'bg-ok/10 border-ok/50'
                : analysis.droneTwr.status === 'NO_LIMITE'
                  ? 'bg-warn/10 border-warn/50'
                  : 'bg-danger/15 border-danger/60'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-sans font-semibold text-ink flex items-center gap-1">
                <Fan className="w-3.5 h-3.5 text-accent-ink" />
                Calculadora Voo (TWR)
              </span>
              <span className="font-bold text-[12px] text-ok-ink">
                TWR {analysis.droneTwr.twr.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-ink">
              <span>Empuxo Total</span>
              <span>{analysis.droneTwr.totalThrustGrams.toFixed(0)} gf</span>
            </div>
            <div className="flex justify-between text-ink">
              <span>Balanço CW / CCW</span>
              <span className={analysis.droneTwr.torqueBalanced ? 'text-ok-ink' : 'text-danger-ink'}>
                {analysis.droneTwr.cwCount} CW / {analysis.droneTwr.ccwCount} CCW
              </span>
            </div>
            <div className="font-sans text-[11px] text-ink leading-snug pt-1 border-t border-line">
              {analysis.droneTwr.advice}
            </div>
          </div>
        )}

        {/* Static Collision / Interference Detector */}
        <div
          className={`p-2.5 rounded border font-mono-tech text-[11px] space-y-1 ${
            analysis.collisions.length === 0
              ? 'bg-input border-line'
              : 'bg-danger/15 border-danger/60'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-sans font-semibold text-ink flex items-center gap-1">
              {analysis.collisions.length === 0 ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-ok-ink" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5 text-danger-ink" />
              )}
              Colisões Estáticas
            </span>
            <span className={analysis.collisions.length === 0 ? 'text-ok-ink' : 'text-danger-ink'}>
              {analysis.collisions.length}
            </span>
          </div>
          {analysis.collisions.length === 0 ? (
            <div className="font-sans text-[11px] text-ink-2">
              Nenhuma interferência geométrica detectada entre peças não acopladas.
            </div>
          ) : (
            analysis.collisions.map((c, idx) => (
              <div key={idx} className="text-[11px] text-danger-ink">
                • {c.partAName} ↔ {c.partBName}
              </div>
            ))
          )}
        </div>

        <div className="mt-auto space-y-1.5 pt-2 border-t border-line">
          <button
            type="button"
            data-testid="btn-regulation-report"
            onClick={() => setReportOpen(true)}
            className="w-full h-8 rounded bg-raised hover:bg-raised/70 text-ink text-[12px]"
          >
            Relatório para a inspeção
          </button>
          <button
            type="button"
            data-testid="btn-send-assembly-to-arena"
            onClick={async () => {
              const spec = sendAssemblyToArena();
              if (spec.cadPresetId) {
                useCadStore.getState().loadCadPreset(spec.cadPresetId);
                await useCadStore.getState().triggerEvaluate();
              }
              useLabStore.getState().setWorkspaceTab('arena');
            }}
            className="w-full h-8 rounded bg-accent-solid hover:bg-accent-solid/85 text-white font-semibold text-[12px] flex items-center justify-center gap-1.5"
          >
            <Rocket className="w-3.5 h-3.5" />
            <span>Enviar Montagem → Arena 3D</span>
          </button>
          <button
            type="button"
            data-testid="btn-export-assembly"
            onClick={handleExport}
            className="w-full h-8 rounded bg-accent-solid hover:bg-accent-solid/85 text-white font-semibold text-[12px] flex items-center justify-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar Montagem (.assembly.json)</span>
          </button>
          {exportMsg && (
            <div className="text-[11px] font-mono-tech text-ok-ink text-center">{exportMsg}</div>
          )}
        </div>
      </aside>
      {reportOpen && <RegulationReport onClose={() => setReportOpen(false)} />}
    </div>
  );
}
