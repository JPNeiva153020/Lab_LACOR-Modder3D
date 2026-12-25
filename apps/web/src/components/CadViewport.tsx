import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { CAD_MATERIAL_BY_ID, type CadMeshPart } from '@lacor/cad-kernel';
import { CATALOG_BY_ID } from '@lacor/catalog';
import { selectedFeatureIds, useCadStore } from '../store/useCadStore.js';
import { useLabStore } from '../store/useLabStore.js';
import { createPrecisionGridMesh } from '../scene/gridShader.js';
import { applyStudioLight } from '../scene/studioLight.js';
import {
  describeMove,
  firstSolidHit,
  isTyping,
  lookFrom,
  onSceneClick,
  pickedId,
  readPose,
  type GizmoMode,
} from '../scene/directEdit.js';
import { describeSize } from '../cad/resizeFeature.js';
import { ViewCube, type ViewCubeHandle } from './ViewCube.js';
import { buildComponentMesh, getPartBaseYOffset } from '../scene/componentBuilders.js';

declare global {
  interface Window {
    __LACOR_CAD_DEBUG__?: {
      getState: () => {
        presetId: string;
        cadMode: string;
        materialId: string;
        evaluating: boolean;
        ok: boolean;
        watertight: boolean;
        partCount: number;
        totalVolumeMm3: number;
        cadMassGrams: number;
        totalMassGrams: number;
        paramCount: number;
        error?: string;
      };
      loadPreset: (presetId: string) => void;
      setCadMode: (mode: 'visual' | 'code') => void;
      setSliceEnabled: (enabled: boolean, axis?: 'x' | 'y' | 'z', explodeMm?: number) => void;
      setParam: (name: string, value: number) => void;
      setMaterial: (id: 'pla' | 'petg' | 'abs' | 'acrylic' | 'mdf' | 'aluminum' | 'steel') => void;
      setCameraPreset: (kind: 'iso' | 'front' | 'top' | 'fit') => void;
      orbitStep: (angleRad: number) => void;
      exportStlCheck: () => { ok: boolean; bytes: number; fileName: string };
      setSyncWorkbench: (enabled: boolean) => void;
      setWorkbenchPartPose: (
        instanceId: string,
        positionMm: [number, number, number],
        rotationDeg?: [number, number, number],
      ) => void;
    };
  }
}

function buildComMarker(com: [number, number, number]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(com[0], com[1], com[2]);

  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 20, 20),
    new THREE.MeshBasicMaterial({ color: '#facc15', depthTest: false }),
  );
  sphere.renderOrder = 999;
  g.add(sphere);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.5, 3.3, 24),
    new THREE.MeshBasicMaterial({
      color: '#0f172a',
      side: THREE.DoubleSide,
      depthTest: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.renderOrder = 998;
  g.add(ring);

  const axisSpecs: Array<{ dir: [number, number, number]; color: string }> = [
    { dir: [1, 0, 0], color: '#ef4444' },
    { dir: [0, 1, 0], color: '#22c55e' },
    { dir: [0, 0, 1], color: '#38bdf8' },
  ];
  for (const a of axisSpecs) {
    const pts = [
      new THREE.Vector3(-a.dir[0] * 7, -a.dir[1] * 7, -a.dir[2] * 7),
      new THREE.Vector3(a.dir[0] * 7, a.dir[1] * 7, a.dir[2] * 7),
    ];
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: a.color, depthTest: false }),
    );
    line.renderOrder = 999;
    g.add(line);
  }
  return g;
}

const GIZMO_BUTTONS: Array<[GizmoMode, string]> = [
  ['translate', 'Mover (G)'],
  ['rotate', 'Girar (R)'],
  ['scale', 'Esticar (S)'],
];

export function CadViewport() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const evalResult = useCadStore((s) => s.evalResult);
  const evaluating = useCadStore((s) => s.evaluating);
  const visualDoc = useCadStore((s) => s.visualDoc);
  const showWireframe = useCadStore((s) => s.showWireframe);
  const showCom = useCadStore((s) => s.showCom);
  const showDfmOverlay = useCadStore((s) => s.showDfmOverlay);
  const showElectronicsGhost = useCadStore((s) => s.showElectronicsGhost);
  const syncWorkbenchElectronics = useCadStore((s) => s.syncWorkbenchElectronics);
  const workbenchPartPoses = useCadStore((s) => s.workbenchPartPoses);
  const selectedWorkbenchPartId = useCadStore((s) => s.selectedWorkbenchPartId);
  const workbenchParts = useLabStore((s) => s.project.circuit.parts);
  const workbenchWires = useLabStore((s) => s.project.circuit.wires);
  const cameraCommand = useCadStore((s) => s.cameraCommand);

  const cadGroupRef = useRef<THREE.Group | null>(null);
  const overlayGroupRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const transformRef = useRef<TransformControls | null>(null);
  const attachedRef = useRef<{ kind: 'part' | 'feature'; id: string } | null>(null);
  const viewCubeRef = useRef<ViewCubeHandle | null>(null);
  const cadMode = useCadStore((s) => s.cadMode);
  const selectedFeatureId = useCadStore((s) => s.selectedFeatureId);
  const extraFeatureIds = useCadStore((s) => s.extraFeatureIds);
  const [liveSize, setLiveSize] = useState<string | null>(null);
  const markDirtyRef = useRef<() => void>(() => {});
  const [gizmoMode, setGizmoMode] = useState<GizmoMode>('translate');

  // Trigger initial evaluation on mount if not yet evaluated
  useEffect(() => {
    if (!useCadStore.getState().evalResult) {
      void useCadStore.getState().triggerEvaluate();
    }
  }, []);

  // Initialize Three.js Studio scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 900;
    const height = container.clientHeight || 650;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#141820');

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    applyStudioLight(scene, renderer, { extent: 170 });

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.5, 2000);
    camera.position.set(96, 80, 114);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 10, 0);
    controls.minDistance = 24;
    controls.maxDistance = 420;
    controls.update();
    controlsRef.current = controls;

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(800, 800),
      new THREE.ShadowMaterial({ opacity: 0.42 }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.02;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    scene.add(createPrecisionGridMesh());

    const cadGroup = new THREE.Group();
    cadGroup.name = 'cad-solids-root';
    scene.add(cadGroup);
    cadGroupRef.current = cadGroup;

    const overlayGroup = new THREE.Group();
    overlayGroup.name = 'cad-overlay-root';
    scene.add(overlayGroup);
    overlayGroupRef.current = overlayGroup;

    // On-demand rendering loop: sleeps at 0% GPU when idle or tab is hidden!
    let framesLeft = 2;
    let rafId = 0;
    const renderLoop = () => {
      rafId = 0;
      if (container.clientWidth === 0 || container.clientHeight === 0) return;
      controls.update();
      renderer.render(scene, camera);
      viewCubeRef.current?.sync(camera);
      framesLeft--;
      if (framesLeft > 0) {
        rafId = requestAnimationFrame(renderLoop);
      }
    };
    const markDirty = (frames = 2) => {
      framesLeft = Math.max(framesLeft, frames);
      if (!rafId) {
        rafId = requestAnimationFrame(renderLoop);
      }
    };
    markDirtyRef.current = markDirty;

    controls.addEventListener('change', () => markDirty(2));

    const tc = new TransformControls(camera, renderer.domElement);
    tc.setSize(0.75);
    tc.setTranslationSnap(1);
    tc.setRotationSnap(THREE.MathUtils.degToRad(5));
    tc.setMode('translate');
    scene.add(tc.getHelper());
    transformRef.current = tc;

    tc.addEventListener('dragging-changed', (ev) => {
      controls.enabled = !ev.value;
      markDirty(3);
    });
    tc.addEventListener('change', () => markDirty(2));
    tc.addEventListener('objectChange', () => {
      const obj = tc.object;
      if (!obj) return;
      const { features } = useCadStore.getState().visualDoc;
      const feature = features.find((f) => f.id === attachedRef.current?.id);
      setLiveSize(
        tc.mode === 'scale' && feature
          ? describeSize(feature, obj.scale.toArray())
          : describeMove(obj, tc.mode),
      );
      if (tc.mode !== 'translate' || !feature) return;
      const by = obj.position.clone().sub(new THREE.Vector3(...feature.positionMm));
      for (const holder of overlayGroup.children) {
        const extra = features.find((f) => f.id === holder.userData.extraFeatureId);
        if (extra) holder.position.set(...extra.positionMm).add(by);
      }
    });
    tc.addEventListener('mouseUp', () => {
      setLiveSize(null);
      const obj = tc.object;
      const attached = attachedRef.current;
      if (!obj || !attached) return;
      const store = useCadStore.getState();
      if (attached.kind === 'part') store.updateWorkbenchPartPose(attached.id, readPose(obj));
      else if (tc.mode === 'scale') store.scaleFeature(attached.id, obj.scale.toArray());
      else {
        const ids = selectedFeatureIds(store);
        const start = store.visualDoc.features.find((f) => f.id === attached.id)?.positionMm;
        if (tc.mode === 'translate' && start && ids.length > 1) {
          const { positionMm: end } = readPose(obj);
          const move: [number, number, number] = [end[0] - start[0], end[1] - start[1], end[2] - start[2]];
          store.moveFeatures(Object.fromEntries(ids.map((id) => [id, move])));
        } else store.updateFeature(attached.id, readPose(obj));
      }
    });

    const stopClicks = onSceneClick(renderer.domElement, camera, tc, (ray, add) => {
      const store = useCadStore.getState();
      const workbench = overlayGroup.children.filter((o) => o.userData.pickId);
      const hit = firstSolidHit(ray, [cadGroup, ...workbench]);
      const partId = pickedId(hit?.object ?? null);
      if (partId) return store.selectWorkbenchPart(partId);
      if (!hit) return add ? undefined : store.selectFeature(null);
      const runs = hit.object.userData.featureRuns as CadMeshPart['featureRuns'];
      const at = (hit.faceIndex ?? 0) * 3;
      const run = runs?.find((r) => at >= r.start && at < r.end);
      if (run) (add ? store.toggleSelectFeature : store.selectFeature)(run.featureId);
    });

    const onKeyDown = (ev: KeyboardEvent) => {
      if (container.clientWidth === 0 || isTyping(ev.target)) return;
      const k = ev.key.toLowerCase();
      const store = useCadStore.getState();
      const feature = store.cadMode === 'visual' && !store.selectedWorkbenchPartId ? store.selectedFeatureId : null;
      if (ev.ctrlKey || ev.metaKey) {
        if (k !== 'd' || !feature) return;
        ev.preventDefault();
        store.duplicateSelectedFeatures();
      } else if (k === 'g') setGizmoMode('translate');
      else if (k === 'r') setGizmoMode('rotate');
      else if (k === 's') setGizmoMode('scale');
      else if (k === 'escape') {
        store.selectFeature(null);
      } else if ((k === 'delete' || k === 'backspace') && feature) store.removeSelectedFeatures();
    };
    window.addEventListener('keydown', onKeyDown);

    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      markDirty(2);
    });
    resizeObserver.observe(container);

    window.__LACOR_CAD_DEBUG__ = {
      getState: () => {
        const s = useCadStore.getState();
        return {
          presetId: s.presetId,
          cadMode: s.cadMode,
          materialId: s.visualDoc.materialId,
          evaluating: s.evaluating,
          ok: s.evalResult?.ok ?? false,
          watertight: s.evalResult?.watertight ?? false,
          partCount: s.evalResult?.parts.length ?? 0,
          totalVolumeMm3: s.evalResult?.totalVolumeMm3 ?? 0,
          cadMassGrams: s.evalResult?.cadMassGrams ?? 0,
          totalMassGrams: s.evalResult?.totalMassGrams ?? 0,
          paramCount: s.evalResult?.params.length ?? 0,
          error: s.evalResult?.error,
        };
      },
      loadPreset: (presetId) => useCadStore.getState().loadCadPreset(presetId),
      setCadMode: (mode) => useCadStore.getState().setCadMode(mode),
      setSliceEnabled: (enabled, axis = 'x', explodeMm = 12) =>
        useCadStore.getState().updateSlice({ enabled, axis, explodeMm }),
      setParam: (name, value) => useCadStore.getState().setParamOverride(name, value),
      setMaterial: (id) => useCadStore.getState().setMaterial(id),
      setCameraPreset: (kind) => useCadStore.getState().requestCamera(kind),
      orbitStep: (angleRad) => {
        const offset = camera.position.clone().sub(controls.target);
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), angleRad);
        camera.position.copy(controls.target).add(offset);
        controls.update();
        markDirty(2);
      },
      exportStlCheck: () => useCadStore.getState().exportStlFile(),
      setSyncWorkbench: (enabled) => {
        const s = useCadStore.getState();
        if (s.syncWorkbenchElectronics !== enabled) s.toggleSyncWorkbenchElectronics();
        if (enabled) s.ensureWorkbenchPartPoses(useLabStore.getState().project.circuit.parts);
      },
      setWorkbenchPartPose: (instanceId, positionMm, rotationDeg) => {
        useCadStore.getState().ensureWorkbenchPartPoses(useLabStore.getState().project.circuit.parts);
        useCadStore.getState().selectWorkbenchPart(instanceId);
        useCadStore.getState().updateWorkbenchPartPose(instanceId, {
          positionMm,
          ...(rotationDeg ? { rotationDeg } : {}),
        });
      },
    };

    markDirty(4);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      stopClicks();
      resizeObserver.disconnect();
      tc.detach();
      tc.dispose();
      transformRef.current = null;
      controls.dispose();
      scene.environment?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
      delete window.__LACOR_CAD_DEBUG__;
    };
  }, []);

  // Peça eletrônica tem tamanho de verdade: não estica
  const canResize = cadMode === 'visual' && !(syncWorkbenchElectronics && selectedWorkbenchPartId);
  const mode = gizmoMode === 'scale' && !canResize ? 'translate' : gizmoMode;
  useEffect(() => {
    transformRef.current?.setMode(mode);
    markDirtyRef.current();
  }, [mode]);

  /** Enquadra pelo tamanho da peça; só ao abrir ou a pedido, nunca no meio da edição. */
  const placeCamera = (kind: 'fit' | 'iso' | 'front' | 'top') => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const result = useCadStore.getState().evalResult;
    const zoom = Math.max(1, Math.max(0, ...(result?.bboxSizeMm ?? [])) / 100);
    ctrl.target.set(0, zoom > 1 && result ? result.centerOfMassMm[1] : 10, 0);
    const from: Record<typeof kind, [number, number, number]> = {
      iso: [96, 80, 114],
      fit: [96, 80, 114],
      front: [0, 26, 120],
      top: [0, 140, 0.1],
    };
    cam.position.set(...from[kind]).multiplyScalar(zoom);
    ctrl.update();
    markDirtyRef.current();
  };
  const frameNextRef = useRef(true);

  // Camera commands
  useEffect(() => {
    if (!cameraCommand) return;
    placeCamera(cameraCommand.kind);
    frameNextRef.current = useCadStore.getState().evaluating;
  }, [cameraCommand]);

  // Peça recém-aberta: o tamanho só é conhecido quando a avaliação termina
  useEffect(() => {
    if (!evalResult?.ok || !frameNextRef.current) return;
    frameNextRef.current = false;
    placeCamera('iso');
  }, [evalResult]);

  // Rebuild CAD solid meshes + CoM marker + Electronic component preview overlay
  useEffect(() => {
    const cadRoot = cadGroupRef.current;
    const overlayRoot = overlayGroupRef.current;
    if (!cadRoot || !overlayRoot) return;

    // Dispose old geometries & materials cleanly (detach TransformControls first!)
    transformRef.current?.detach();
    attachedRef.current = null;
    cadRoot.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
        obj.geometry.dispose();
      }
    });
    cadRoot.clear();
    overlayRoot.clear();
    markDirtyRef.current();

    if (!evalResult || !evalResult.ok) return;

    const matSpec = CAD_MATERIAL_BY_ID[visualDoc.materialId] ?? CAD_MATERIAL_BY_ID.pla;

    evalResult.parts.forEach((part, idx) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(part.positions, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(part.normals, 3));
      geo.setIndex(new THREE.BufferAttribute(part.indices, 1));

      // Subtly distinguish sliced halves so internal cut planes stand out
      const baseColor = new THREE.Color(matSpec.colorHex);
      if (idx === 1) {
        baseColor.offsetHSL(0.06, -0.05, 0.08);
      }

      const mat = new THREE.MeshPhysicalMaterial({
        color: baseColor,
        metalness: matSpec.metalness,
        roughness: matSpec.roughness,
        clearcoat: matSpec.id === 'acrylic' ? 0.9 : 0.15,
        clearcoatRoughness: 0.25,
        transparent: matSpec.opacity < 0.99,
        opacity: matSpec.opacity,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.featureRuns = part.featureRuns;
      cadRoot.add(mesh);

      if (showWireframe) {
        const edgesGeo = new THREE.EdgesGeometry(geo, 18);
        const edgesMat = new THREE.LineBasicMaterial({
          color: '#0f172a',
          transparent: true,
          opacity: 0.48,
        });
        const lines = new THREE.LineSegments(edgesGeo, edgesMat);
        cadRoot.add(lines);
      }
    });

    // Real 3D electronic component fit-check overlay (synced full Electronics Workbench with free 3D repositioning OR preset ghost)
    if (syncWorkbenchElectronics && workbenchParts.length > 0) {
      let cx = 0;
      let cz = 0;
      for (const p of workbenchParts) {
        cx += p.positionMm[0];
        cz += p.positionMm[1];
      }
      cx /= workbenchParts.length;
      cz /= workbenchParts.length;

      const partCenters = new Map<string, THREE.Vector3>();
      const partHolders = new Map<string, THREE.Group>();

      for (const p of workbenchParts) {
        const manifest = CATALOG_BY_ID[p.componentId];
        if (!manifest) continue;
        const customPose = workbenchPartPoses[p.instanceId];
        const baseY = 3.5 + getPartBaseYOffset(p, workbenchParts);
        const pos: [number, number, number] = customPose
          ? customPose.positionMm
          : [p.positionMm[0] - cx, baseY, p.positionMm[1] - cz];
        const rot: [number, number, number] = customPose
          ? customPose.rotationDeg
          : [0, -p.rotationDeg, 0];

        const holder = new THREE.Group();
        holder.userData.pickId = p.instanceId;
        holder.position.set(pos[0], pos[1], pos[2]);
        holder.rotation.set(
          THREE.MathUtils.degToRad(rot[0]),
          THREE.MathUtils.degToRad(rot[1]),
          THREE.MathUtils.degToRad(rot[2]),
        );

        const mesh = buildComponentMesh({
          part: {
            ...p,
            positionMm: [0, 0],
            rotationDeg: 0,
          },
          manifest,
          selected: p.instanceId === selectedWorkbenchPartId,
          alert: 'none',
          viewMode: '3d',
          baseYOffsetMm: 0,
        });
        if (rot[0] !== 0 || rot[2] !== 0) {
          mesh.position.y -= manifest.physical.dimensionsMm.height / 2;
        }
        holder.add(mesh);
        overlayRoot.add(holder);
        partHolders.set(p.instanceId, holder);

        partCenters.set(
          p.instanceId,
          new THREE.Vector3(pos[0], pos[1] + manifest.physical.dimensionsMm.height * 0.55, pos[2]),
        );
      }

      // Attach interactive 3D TransformControls gizmo to selected workbench component
      const activeHolder = partHolders.get(selectedWorkbenchPartId ?? '');
      if (activeHolder && transformRef.current) {
        attachedRef.current = { kind: 'part', id: selectedWorkbenchPartId! };
        transformRef.current.attach(activeHolder);
      }

      // Draw translucent curved harness links showing electrical connections remain preserved!
      const seenPairs = new Set<string>();
      for (const w of workbenchWires) {
        const pairKey = [w.from.partId, w.to.partId].sort().join('::');
        if (w.from.partId === w.to.partId || seenPairs.has(pairKey)) continue;
        const a = partCenters.get(w.from.partId);
        const b = partCenters.get(w.to.partId);
        if (!a || !b) continue;
        seenPairs.add(pairKey);
        const mid = a.clone().lerp(b, 0.5);
        mid.y += Math.max(12, a.distanceTo(b) * 0.22);
        const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
        const lineGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(16));
        const lineMat = new THREE.LineBasicMaterial({
          color: '#38bdf8',
          transparent: true,
          opacity: 0.55,
        });
        overlayRoot.add(new THREE.Line(lineGeo, lineMat));
      }
    } else if (showElectronicsGhost && visualDoc.previewComponentId) {
      const manifest = CATALOG_BY_ID[visualDoc.previewComponentId];
      if (manifest) {
        const off = visualDoc.previewOffsetMm ?? [0, 0, 0];
        const ghostComp = buildComponentMesh({
          part: {
            instanceId: 'cad_preview_comp',
            componentId: manifest.id,
            label: manifest.shortName,
            positionMm: [off[0], off[2]],
            rotationDeg: 0,
            attrs: { ...manifest.defaultAttrs },
          },
          manifest,
          selected: false,
          alert: 'none',
          viewMode: '3d',
          baseYOffsetMm: off[1],
        });
        overlayRoot.add(ghostComp);
      }
    }

    // Forma selecionada: prévia translúcida presa à alça de mover, girar e esticar
    for (const id of cadMode === 'visual' && !attachedRef.current ? [selectedFeatureId, ...extraFeatureIds] : []) {
      const feature = visualDoc.features.find((f) => f.id === id && f.enabled);
      const shape = evalResult.shapes?.find((sh) => sh.featureId === id);
      if (!feature || !shape || !transformRef.current) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(shape.positions, 3));
      geo.setIndex(new THREE.BufferAttribute(shape.indices, 1));
      const color = feature.op === 'subtract' ? '#f87171' : '#38bdf8';
      const holder = new THREE.Group();
      holder.position.set(...feature.positionMm);
      // Mesma ordem de rotação do motor CAD: X, depois Y, depois Z
      holder.rotation.order = 'ZYX';
      holder.rotation.set(...(feature.rotationDeg.map(THREE.MathUtils.degToRad) as [number, number, number]));
      holder.add(
        new THREE.Mesh(
          geo,
          new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.18, depthWrite: false }),
        ),
        new THREE.LineSegments(
          new THREE.EdgesGeometry(geo, 20),
          new THREE.LineBasicMaterial({ color, depthTest: false }),
        ),
      );
      overlayRoot.add(holder);
      if (id === selectedFeatureId) {
        attachedRef.current = { kind: 'feature', id: feature.id };
        transformRef.current.attach(holder);
      } else holder.userData.extraFeatureId = id;
    }

    // Center of Mass (CoM) 3D target crosshair
    if (showCom && evalResult.parts.length > 0) {
      overlayRoot.add(buildComMarker(evalResult.centerOfMassMm));
    }

    // DFM Overhang (>45 deg) crimson 3D overlay directly on unsupported downward faces
    if (showDfmOverlay && evalResult.dfm && evalResult.dfm.overhangPositions.length >= 9) {
      const ovGeo = new THREE.BufferGeometry();
      ovGeo.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(evalResult.dfm.overhangPositions, 3),
      );
      ovGeo.computeVertexNormals();
      const ovMat = new THREE.MeshBasicMaterial({
        color: '#ef4444',
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      overlayRoot.add(new THREE.Mesh(ovGeo, ovMat));
    }

    markDirtyRef.current();
  }, [evalResult, visualDoc, showWireframe, showCom, showDfmOverlay, showElectronicsGhost, syncWorkbenchElectronics, workbenchPartPoses, selectedWorkbenchPartId, workbenchParts, workbenchWires, selectedFeatureId, extraFeatureIds, cadMode]);

  const totalTris = evalResult?.parts.reduce((acc, p) => acc + p.triangleCount, 0) ?? 0;

  return (
    <div className="relative flex-1 h-full overflow-hidden bg-input">
      <div ref={containerRef} className="w-full h-full" />

      {/* Top-left CAD kernel HUD */}
      <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-1.5 text-[11px] font-mono-tech text-ink-2 bg-panel/90 border border-line px-2 py-1 rounded">
        <span className="text-accent-ink font-semibold">CAD 3D</span>
        <span>|</span>
        {evaluating ? (
          <span className="text-warn-ink">CSG...</span>
        ) : evalResult?.ok ? (
          <>
            <span className="text-ok-ink">
              {evalResult.watertight ? 'OK' : 'Aberta'}
            </span>
            <span>|</span>
            <span>{totalTris.toLocaleString('pt-BR')} tris</span>
          </>
        ) : (
          <span className="text-danger-ink">Erro</span>
        )}
      </div>

      {/* Top-right compact viewport toggles */}
      <div className="absolute top-3 right-3 flex items-center gap-1 bg-panel/90 border border-line p-1 rounded text-[12px] font-mono-tech">
        {(cadMode === 'visual' || syncWorkbenchElectronics) && (
          <>
            {GIZMO_BUTTONS.filter(([id]) => id !== 'scale' || canResize).map(([id, label]) => (
              <button
                key={id}
                type="button"
                data-testid={`btn-cad-gizmo-${id}`}
                aria-pressed={mode === id}
                onClick={() => setGizmoMode(id)}
                className={`px-2 py-0.5 rounded ${
                  mode === id ? 'bg-accent/25 text-accent-ink font-semibold' : 'text-ink-2 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
            <span className="text-ink-3">|</span>
          </>
        )}
        <button
          type="button"
          onClick={() => useCadStore.getState().toggleWireframe()}
          className={`px-2 py-0.5 rounded ${
            showWireframe ? 'bg-accent/20 text-accent-ink' : 'text-ink-2 hover:text-white'
          }`}
        >
          Arestas
        </button>
        <button
          type="button"
          onClick={() => useCadStore.getState().toggleCom()}
          className={`px-2 py-0.5 rounded ${
            showCom ? 'bg-accent/20 text-accent-ink' : 'text-ink-2 hover:text-white'
          }`}
        >
          CoM
        </button>
        <button
          type="button"
          data-testid="btn-cad-dfm-toggle"
          title="Destacar faces de Overhang (>45°) que exigem suporte na impressão 3D"
          onClick={() => useCadStore.getState().toggleDfmOverlay()}
          className={`px-2 py-0.5 rounded ${
            showDfmOverlay ? 'bg-accent/20 text-accent-ink' : 'text-ink-2 hover:text-white'
          }`}
        >
          DFM
        </button>
        {visualDoc.previewComponentId && (
          <button
            type="button"
            onClick={() => useCadStore.getState().toggleElectronicsGhost()}
            className={`px-2 py-0.5 rounded ${
              showElectronicsGhost
                ? 'bg-accent/20 text-accent-ink'
                : 'text-ink-2 hover:text-white'
            }`}
          >
            Eletrônica
          </button>
        )}
        <button
          type="button"
          onClick={() => useCadStore.getState().requestCamera('iso')}
          className="px-2 py-0.5 rounded text-ink-2 hover:text-white"
        >
          Iso
        </button>
      </div>

      <ViewCube
        ref={viewCubeRef}
        onView={(from) => {
          if (cameraRef.current && controlsRef.current) lookFrom(cameraRef.current, controlsRef.current, from);
          markDirtyRef.current();
        }}
      />
      <div
        data-testid="cad-edit-hint"
        className="pointer-events-none absolute bottom-3 left-3 max-w-[70%] text-[12px] text-ink-2 bg-panel/90 border border-line px-2 py-1 rounded tabular-nums"
      >
        {liveSize ??
          (cadMode === 'code'
            ? 'Peça feita por código: mude os valores no painel.'
            : selectedFeatureId
              ? extraFeatureIds.length > 0
                ? 'Puxe as setas para mover todas juntas. Shift+clique tira ou põe uma forma.'
                : 'Puxe as setas. Shift+clique escolhe mais formas. Ctrl+D duplica, Delete apaga.'
              : 'Clique em uma forma para editar.')}
      </div>
    </div>
  );
}
