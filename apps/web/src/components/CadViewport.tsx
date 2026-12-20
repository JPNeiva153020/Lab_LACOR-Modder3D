import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CAD_MATERIAL_BY_ID } from '@lacor/cad-kernel';
import { CATALOG_BY_ID } from '@lacor/catalog';
import { useCadStore } from '../store/useCadStore.js';
import { useLabStore } from '../store/useLabStore.js';
import { createPrecisionGridMesh } from '../scene/gridShader.js';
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
  const attachedPartIdRef = useRef<string | null>(null);
  const markDirtyRef = useRef<() => void>(() => {});
  const [gizmoMode, setGizmoMode] = useState<'translate' | 'rotate'>('translate');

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
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.7;
    pmrem.dispose();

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

    // Studio CAD lighting
    scene.add(new THREE.HemisphereLight('#e2edff', '#1e2633', 0.85));
    scene.add(new THREE.AmbientLight('#ffffff', 0.28));

    const keyLight = new THREE.DirectionalLight('#ffffff', 1.35);
    keyLight.position.set(95, 165, 110);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.camera.left = -170;
    keyLight.shadow.camera.right = 170;
    keyLight.shadow.camera.top = 170;
    keyLight.shadow.camera.bottom = -170;
    keyLight.shadow.camera.near = 10;
    keyLight.shadow.camera.far = 420;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#93c5fd', 0.6);
    rimLight.position.set(-120, 90, -110);
    scene.add(rimLight);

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
    tc.addEventListener('mouseUp', () => {
      const obj = tc.object;
      const pid = attachedPartIdRef.current;
      if (!obj || !pid) return;
      useCadStore.getState().updateWorkbenchPartPose(pid, {
        positionMm: [
          Number(obj.position.x.toFixed(1)),
          Number(obj.position.y.toFixed(1)),
          Number(obj.position.z.toFixed(1)),
        ],
        rotationDeg: [
          Math.round(THREE.MathUtils.radToDeg(obj.rotation.x)),
          Math.round(THREE.MathUtils.radToDeg(obj.rotation.y)),
          Math.round(THREE.MathUtils.radToDeg(obj.rotation.z)),
        ],
      });
    });

    const onKeyDown = (ev: KeyboardEvent) => {
      const tag = (ev.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = ev.key.toLowerCase();
      if (k === 'g') {
        setGizmoMode('translate');
        tc.setMode('translate');
        markDirty(2);
      } else if (k === 'r') {
        setGizmoMode('rotate');
        tc.setMode('rotate');
        markDirty(2);
      }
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
      resizeObserver.disconnect();
      tc.detach();
      tc.dispose();
      transformRef.current = null;
      controls.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
      delete window.__LACOR_CAD_DEBUG__;
    };
  }, []);

  // Keep TransformControls gizmo mode synchronized with toolbar buttons
  useEffect(() => {
    const tc = transformRef.current;
    if (!tc) return;
    tc.setMode(gizmoMode);
    markDirtyRef.current();
  }, [gizmoMode]);

  // Camera commands
  useEffect(() => {
    if (!cameraCommand) return;
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;

    ctrl.target.set(0, 10, 0);
    if (cameraCommand.kind === 'iso' || cameraCommand.kind === 'fit') {
      cam.position.set(96, 80, 114);
    } else if (cameraCommand.kind === 'front') {
      cam.position.set(0, 26, 120);
    } else if (cameraCommand.kind === 'top') {
      cam.position.set(0, 140, 0.1);
    }
    ctrl.update();
    markDirtyRef.current();
  }, [cameraCommand]);

  // Rebuild CAD solid meshes + CoM marker + Electronic component preview overlay
  useEffect(() => {
    const cadRoot = cadGroupRef.current;
    const overlayRoot = overlayGroupRef.current;
    if (!cadRoot || !overlayRoot) return;

    // Dispose old geometries & materials cleanly (detach TransformControls first!)
    transformRef.current?.detach();
    attachedPartIdRef.current = null;
    cadRoot.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
        obj.geometry.dispose();
      }
    });
    cadRoot.clear();
    overlayRoot.clear();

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
      const activeId = selectedWorkbenchPartId ?? workbenchParts[0]?.instanceId ?? null;
      const activeHolder = activeId ? partHolders.get(activeId) : null;
      if (activeHolder && transformRef.current) {
        attachedPartIdRef.current = activeId;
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

    // Auto-frame large CAD parts (>140 mm, e.g. 216 mm Drone MDF) on preset load
    const maxSpan = Math.max(...evalResult.bboxSizeMm);
    if (maxSpan > 140 && cameraRef.current && controlsRef.current) {
      const dist = maxSpan * 1.24;
      cameraRef.current.position.set(dist * 0.78, dist * 0.74, dist * 0.88);
      controlsRef.current.target.set(0, evalResult.centerOfMassMm[1], 0);
      controlsRef.current.update();
    }
    markDirtyRef.current();
  }, [evalResult, visualDoc, showWireframe, showCom, showDfmOverlay, showElectronicsGhost, syncWorkbenchElectronics, workbenchPartPoses, selectedWorkbenchPartId, workbenchParts, workbenchWires]);

  const totalTris = evalResult?.parts.reduce((acc, p) => acc + p.triangleCount, 0) ?? 0;

  return (
    <div className="relative flex-1 h-full overflow-hidden bg-[#111317]">
      <div ref={containerRef} className="w-full h-full" />

      {/* Top-left CAD kernel HUD */}
      <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-1.5 text-[10.5px] font-mono-tech text-[#8b949e] bg-[#16191f]/90 border border-[#262c36] px-2 py-1 rounded">
        <span className="text-[#38bdf8] font-semibold">MANIFOLD-3D</span>
        <span>|</span>
        {evaluating ? (
          <span className="text-[#f59e0b]">CSG...</span>
        ) : evalResult?.ok ? (
          <>
            <span className="text-[#86efac]">
              {evalResult.watertight ? 'OK' : 'Aberta'}
            </span>
            <span>|</span>
            <span>{totalTris.toLocaleString('pt-BR')} tris</span>
          </>
        ) : (
          <span className="text-[#f87171]">Erro</span>
        )}
      </div>

      {/* Top-right compact viewport toggles */}
      <div className="absolute top-3 right-3 flex items-center gap-1 bg-[#16191f]/90 border border-[#262c36] p-1 rounded text-[11px] font-mono-tech">
        {syncWorkbenchElectronics && workbenchParts.length > 0 && (
          <>
            <button
              type="button"
              data-testid="btn-cad-gizmo-translate"
              onClick={() => setGizmoMode('translate')}
              className={`px-2 py-0.5 rounded ${
                gizmoMode === 'translate'
                  ? 'bg-[#38bdf8]/25 text-[#7dd3fc] font-semibold'
                  : 'text-[#8b949e] hover:text-white'
              }`}
            >
              Mover (G)
            </button>
            <button
              type="button"
              data-testid="btn-cad-gizmo-rotate"
              onClick={() => setGizmoMode('rotate')}
              className={`px-2 py-0.5 rounded ${
                gizmoMode === 'rotate'
                  ? 'bg-[#f97316]/25 text-[#fdba74] font-semibold'
                  : 'text-[#8b949e] hover:text-white'
              }`}
            >
              Girar (R)
            </button>
            <span className="text-[#2d3543]">|</span>
          </>
        )}
        <button
          type="button"
          onClick={() => useCadStore.getState().toggleWireframe()}
          className={`px-2 py-0.5 rounded ${
            showWireframe ? 'bg-[#38bdf8]/20 text-[#7dd3fc]' : 'text-[#8b949e] hover:text-white'
          }`}
        >
          Arestas
        </button>
        <button
          type="button"
          onClick={() => useCadStore.getState().toggleCom()}
          className={`px-2 py-0.5 rounded ${
            showCom ? 'bg-[#facc15]/20 text-[#fde047]' : 'text-[#8b949e] hover:text-white'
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
            showDfmOverlay ? 'bg-[#ef4444]/25 text-[#fca5a5]' : 'text-[#8b949e] hover:text-white'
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
                ? 'bg-[#22c55e]/20 text-[#86efac]'
                : 'text-[#8b949e] hover:text-white'
            }`}
          >
            Eletrônica
          </button>
        )}
        <button
          type="button"
          onClick={() => useCadStore.getState().requestCamera('iso')}
          className="px-2 py-0.5 rounded text-[#8b949e] hover:text-white"
        >
          Iso
        </button>
      </div>
    </div>
  );
}
