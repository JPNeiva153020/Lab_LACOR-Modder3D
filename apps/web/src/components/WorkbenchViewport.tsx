import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CATALOG_BY_ID } from '@lacor/catalog';
import { makePinKey } from '@lacor/circuit-core';
import { useLabStore } from '../store/useLabStore.js';
import { createPrecisionGridMesh } from '../scene/gridShader.js';
import { buildComponentMesh, getPartBaseYOffset } from '../scene/componentBuilders.js';
import { buildWireMesh } from '../scene/wireBuilder.js';
import { simLiveState } from '../sim/simController.js';

declare global {
  interface Window {
    __LACOR_DEBUG__?: {
      getState: () => {
        viewMode: string;
        partCount: number;
        wireCount: number;
        ercCritical: number;
        ercWarning: number;
        presetId: string;
      };
      setCameraPreset: (preset: 'iso' | 'top' | 'closeup') => void;
      focusPart: (partId: string) => void;
      startSim: () => void;
      stopSim: () => void;
      selectFirmware: (id: string) => void;
      setDrawerOpen: (open: boolean) => void;
      getSimTelemetry: () => {
        running: boolean;
        cycles: number;
        simTimeMs: number;
        serialLineCount: number;
        servoAngleDeg: number | null;
        d13High: boolean;
      };
    };
  }
}

export function WorkbenchViewport() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const project = useLabStore((s) => s.project);
  const ercReport = useLabStore((s) => s.ercReport);
  const viewMode = useLabStore((s) => s.viewMode);
  const selectedPartId = useLabStore((s) => s.selectedPartId);
  const selectedWireId = useLabStore((s) => s.selectedWireId);
  const hoveredPin = useLabStore((s) => s.hoveredPin);
  const wiringStart = useLabStore((s) => s.wiringStart);
  const cameraCommand = useLabStore((s) => s.cameraCommand);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const partsGroupRef = useRef<THREE.Group | null>(null);
  const wiresGroupRef = useRef<THREE.Group | null>(null);
  const perspCamRef = useRef<THREE.PerspectiveCamera | null>(null);
  const orthoCamRef = useRef<THREE.OrthographicCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const ambientLightRef = useRef<THREE.AmbientLight | null>(null);
  const hoverMarkerRef = useRef<THREE.Mesh | null>(null);

  const activeCameraRef = useRef<THREE.Camera | null>(null);
  const orthoFrustumRef = useRef<number>(235);

  // Initialize Three.js scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 1000;
    const height = container.clientHeight || 700;
    const aspect = width / height;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#111317');
    sceneRef.current = scene;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 3D Perspective camera
    const persp = new THREE.PerspectiveCamera(40, aspect, 0.5, 2000);
    persp.position.set(14, 210, 215);
    perspCamRef.current = persp;

    // 2D Orthographic camera (top-down)
    const frustum = orthoFrustumRef.current;
    const ortho = new THREE.OrthographicCamera(
      (-frustum * aspect) / 2,
      (frustum * aspect) / 2,
      frustum / 2,
      -frustum / 2,
      0.5,
      1500,
    );
    ortho.position.set(10, 320, -12);
    ortho.lookAt(10, 0, -12);
    orthoCamRef.current = ortho;

    activeCameraRef.current = persp;

    const controls = new OrbitControls(persp, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(10, 0, -12);
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 28;
    controls.maxDistance = 520;
    controls.update();
    controlsRef.current = controls;

    // Studio technical lighting
    const hemi = new THREE.HemisphereLight('#dbeafe', '#1e293b', 0.9);
    scene.add(hemi);

    const ambient = new THREE.AmbientLight('#ffffff', 0.35);
    scene.add(ambient);
    ambientLightRef.current = ambient;

    const keyLight = new THREE.DirectionalLight('#ffffff', 1.25);
    keyLight.position.set(120, 210, 110);
    scene.add(keyLight);
    keyLightRef.current = keyLight;

    const rimLight = new THREE.DirectionalLight('#93c5fd', 0.45);
    rimLight.position.set(-140, 120, -130);
    scene.add(rimLight);

    // Infinite millimeter shader grid
    scene.add(createPrecisionGridMesh());

    const partsGroup = new THREE.Group();
    partsGroup.name = 'parts-root';
    scene.add(partsGroup);
    partsGroupRef.current = partsGroup;

    const wiresGroup = new THREE.Group();
    wiresGroup.name = 'wires-root';
    scene.add(wiresGroup);
    wiresGroupRef.current = wiresGroup;

    // Hover pin highlight sphere
    const hoverMarker = new THREE.Mesh(
      new THREE.SphereGeometry(1.45, 16, 16),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.9 }),
    );
    hoverMarker.visible = false;
    scene.add(hoverMarker);
    hoverMarkerRef.current = hoverMarker;

    // Raycasting & pointer interaction
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hitPoint = new THREE.Vector3();

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (ev: PointerEvent) => {
      const cam = activeCameraRef.current;
      if (!cam) return;
      updatePointer(ev);
      raycaster.setFromCamera(pointer, cam);

      if (raycaster.ray.intersectPlane(groundPlane, hitPoint)) {
        useLabStore.getState().setCursorMm([
          Number(hitPoint.x.toFixed(1)),
          Number(hitPoint.z.toFixed(1)),
        ]);
      }

      // Check pin hover
      const targets = partsGroupRef.current?.children ?? [];
      const hits = raycaster.intersectObjects(targets, true);
      const pinHit = hits.find((h) => h.object.userData?.kind === 'pin');

      if (pinHit) {
        const { partId, pinId } = pinHit.object.userData as { partId: string; pinId: string };
        const state = useLabStore.getState();
        const part = state.project.circuit.parts.find((p) => p.instanceId === partId);
        const manifest = part ? CATALOG_BY_ID[part.componentId] : undefined;
        const pinSpec = manifest?.pins.find((p) => p.id === pinId);
        if (part && pinSpec) {
          const worldPos = new THREE.Vector3();
          pinHit.object.getWorldPosition(worldPos);
          hoverMarker.position.copy(worldPos);
          hoverMarker.visible = true;

          const netId = state.ercReport.netlist.pinToNetId[makePinKey(partId, pinId)];
          const voltageLabel =
            pinSpec.nominalVoltageV !== undefined
              ? `${pinSpec.nominalVoltageV}V`
              : pinSpec.logicVoltageV !== undefined
                ? `Lógica ${pinSpec.logicVoltageV}V`
                : 'Passivo';

          state.setHoveredPin({
            partId,
            partLabel: part.label,
            pinId,
            pinName: pinSpec.name,
            pinType: pinSpec.type,
            voltageLabel,
            netId,
            reservedReason: pinSpec.reservedReason,
            screenX: ev.clientX,
            screenY: ev.clientY,
          });
          renderer.domElement.style.cursor = 'crosshair';
          return;
        }
      }

      hoverMarker.visible = false;
      if (useLabStore.getState().hoveredPin !== null) {
        useLabStore.getState().setHoveredPin(null);
      }
      renderer.domElement.style.cursor =
        useLabStore.getState().toolMode === 'wire' ? 'crosshair' : 'default';
    };

    const onPointerDown = (ev: PointerEvent) => {
      if (ev.button !== 0) return;
      const cam = activeCameraRef.current;
      if (!cam) return;
      updatePointer(ev);
      raycaster.setFromCamera(pointer, cam);

      const state = useLabStore.getState();

      // Check wire click in delete_wire mode
      if (state.toolMode === 'delete_wire') {
        const wireHits = raycaster.intersectObjects(wiresGroupRef.current?.children ?? [], true);
        const wHit = wireHits.find((h) => h.object.userData?.kind === 'wire');
        if (wHit) {
          state.removeWire(wHit.object.userData.wireId as string);
        }
        return;
      }

      const partHits = raycaster.intersectObjects(partsGroupRef.current?.children ?? [], true);
      const pinHit = partHits.find((h) => h.object.userData?.kind === 'pin');

      if (pinHit && state.toolMode === 'wire') {
        const { partId, pinId } = pinHit.object.userData as { partId: string; pinId: string };
        state.startOrFinishWire({ partId, pinId });
        return;
      }

      const bodyHit = partHits.find(
        (h) => h.object.userData?.kind === 'part_body' || h.object.userData?.kind === 'pin',
      );
      if (bodyHit?.object.userData?.partId) {
        state.selectPart(bodyHit.object.userData.partId as string);
        return;
      }

      const wireHits = raycaster.intersectObjects(wiresGroupRef.current?.children ?? [], true);
      const wHit = wireHits.find((h) => h.object.userData?.kind === 'wire');
      if (wHit?.object.userData?.wireId) {
        state.selectWire(wHit.object.userData.wireId as string);
        return;
      }

      state.selectPart(null);
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    // Resize observer
    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth || 1;
      const h = container.clientHeight || 1;
      const asp = w / h;
      persp.aspect = asp;
      persp.updateProjectionMatrix();

      const f = orthoFrustumRef.current;
      ortho.left = (-f * asp) / 2;
      ortho.right = (f * asp) / 2;
      ortho.top = f / 2;
      ortho.bottom = -f / 2;
      ortho.updateProjectionMatrix();

      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Debug bridge for deterministic Playwright QA
    window.__LACOR_DEBUG__ = {
      getState: () => {
        const s = useLabStore.getState();
        return {
          viewMode: s.viewMode,
          partCount: s.project.circuit.parts.length,
          wireCount: s.project.circuit.wires.length,
          ercCritical: s.ercReport.summary.critical,
          ercWarning: s.ercReport.summary.warning,
          presetId: s.project.id,
        };
      },
      setCameraPreset: (preset) => useLabStore.getState().requestCameraPreset(preset),
      focusPart: (partId) => useLabStore.getState().requestFocusPart(partId),
      startSim: () => useLabStore.getState().startSimulation(),
      stopSim: () => useLabStore.getState().stopSimulation(),
      selectFirmware: (id) => useLabStore.getState().selectFirmwarePreset(id),
      setDrawerOpen: (open) => useLabStore.getState().setDrawerOpen(open),
      getSimTelemetry: () => {
        const s = useLabStore.getState();
        return {
          running: simLiveState.running,
          cycles: simLiveState.cycles,
          simTimeMs: simLiveState.simTimeMs,
          serialLineCount: s.serialLogs.length,
          servoAngleDeg: simLiveState.servoAngleD9,
          d13High: Boolean(simLiveState.pins.D13),
        };
      },
    };

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      controls.update();

      // 60 FPS in-place dynamic updates from avr8js without rebuilding meshes
      if (partsGroupRef.current && simLiveState.running) {
        const d13High = Boolean(simLiveState.pins.D13);
        const targetAngle = simLiveState.servoAngleD9;
        partsGroupRef.current.traverse((obj) => {
          const role = obj.userData?.dynamicRole as string | undefined;
          if (!role) return;

          if (role === 'uno_led_l' && obj instanceof THREE.Mesh) {
            const mat = obj.material as THREE.MeshStandardMaterial;
            mat.emissiveIntensity = d13High ? 2.8 : 0.05;
          } else if (role === 'led_body' && obj instanceof THREE.Mesh) {
            const mat = obj.material as THREE.MeshStandardMaterial;
            const burning = Boolean(obj.userData.burning);
            const baseB = Number(obj.userData.baseBrightness ?? 0.8);
            if (!burning) {
              mat.emissiveIntensity = d13High ? 0.35 + baseB * 2.2 : 0.04;
            }
          } else if (role === 'servo_horn' && targetAngle !== null) {
            const targetRad = THREE.MathUtils.degToRad(targetAngle - 90);
            obj.rotation.y = THREE.MathUtils.lerp(obj.rotation.y, targetRad, 0.22);
          }
        });
      }

      const cam = activeCameraRef.current;
      if (cam) {
        renderer.render(scene, cam);
      }
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
      delete window.__LACOR_DEBUG__;
    };
  }, []);

  // Switch between 3D Perspective and 2D Orthographic top-down smoothly
  useEffect(() => {
    const controls = controlsRef.current;
    const persp = perspCamRef.current;
    const ortho = orthoCamRef.current;
    const keyLight = keyLightRef.current;
    const ambient = ambientLightRef.current;
    if (!controls || !persp || !ortho) return;

    const target = controls.target.clone();
    if (viewMode === '2d') {
      ortho.position.set(target.x, 320, target.z);
      ortho.lookAt(target.x, 0, target.z);
      ortho.zoom = 1.05;
      ortho.updateProjectionMatrix();
      activeCameraRef.current = ortho;
      controls.object = ortho;
      controls.enableRotate = false;
      controls.screenSpacePanning = true;
      controls.target.set(target.x, 0, target.z);
      controls.update();

      if (keyLight) keyLight.intensity = 0.7;
      if (ambient) ambient.intensity = 0.95;
    } else {
      persp.position.set(target.x + 12, 160, target.z + 165);
      activeCameraRef.current = persp;
      controls.object = persp;
      controls.enableRotate = true;
      controls.screenSpacePanning = false;
      controls.target.set(target.x, 0, target.z);
      controls.update();

      if (keyLight) keyLight.intensity = 1.25;
      if (ambient) ambient.intensity = 0.35;
    }
  }, [viewMode]);

  // Execute camera preset / focus commands
  useEffect(() => {
    if (!cameraCommand) return;
    const controls = controlsRef.current;
    const persp = perspCamRef.current;
    const ortho = orthoCamRef.current;
    if (!controls || !persp || !ortho) return;

    if (cameraCommand.kind === 'fit') {
      controls.target.set(8, 0, -10);
      if (viewMode === '3d') {
        persp.position.set(18, 165, 165);
      } else {
        ortho.position.set(8, 320, -10);
        ortho.zoom = 1.05;
        ortho.updateProjectionMatrix();
      }
      controls.update();
    } else if (cameraCommand.kind === 'focus_part' && cameraCommand.partId) {
      const part = project.circuit.parts.find((p) => p.instanceId === cameraCommand.partId);
      if (!part) return;
      const [px, pz] = part.positionMm;
      controls.target.set(px, 4, pz);
      if (viewMode === '3d') {
        persp.position.set(px + 25, 68, pz + 72);
      } else {
        ortho.position.set(px, 320, pz);
        ortho.zoom = 1.9;
        ortho.updateProjectionMatrix();
      }
      controls.update();
    } else if (cameraCommand.kind === 'preset') {
      if (cameraCommand.preset === 'closeup') {
        const focus = project.circuit.parts[0];
        const px = focus ? focus.positionMm[0] + 15 : 0;
        const pz = focus ? focus.positionMm[1] : 0;
        controls.target.set(px, 6, pz);
        persp.position.set(px + 18, 52, pz + 64);
        controls.update();
      } else if (cameraCommand.preset === 'iso') {
        controls.target.set(8, 0, -10);
        persp.position.set(18, 165, 165);
        controls.update();
      }
    }
  }, [cameraCommand, project.circuit.parts, viewMode]);

  // Rebuild parts & wires meshes when project / ERC / viewMode changes
  useEffect(() => {
    const partsRoot = partsGroupRef.current;
    const wiresRoot = wiresGroupRef.current;
    if (!partsRoot || !wiresRoot) return;

    partsRoot.clear();
    wiresRoot.clear();

    const partsById: Record<string, (typeof project.circuit.parts)[number]> = {};
    for (const part of project.circuit.parts) {
      partsById[part.instanceId] = part;
      const manifest = CATALOG_BY_ID[part.componentId];
      if (!manifest) continue;
      const mesh = buildComponentMesh({
        part,
        manifest,
        selected: part.instanceId === selectedPartId,
        alert: ercReport.partAlerts[part.instanceId] ?? 'none',
        ledState: ercReport.ledStates[part.instanceId],
        viewMode,
        baseYOffsetMm: getPartBaseYOffset(part, project.circuit.parts),
      });
      partsRoot.add(mesh);
    }

    project.circuit.wires.forEach((wire, idx) => {
      const wireMesh = buildWireMesh({
        wire,
        partsById,
        catalog: CATALOG_BY_ID,
        viewMode,
        alert: ercReport.wireAlerts[wire.id],
        selected: wire.id === selectedWireId,
        wireIndex: idx,
      });
      if (wireMesh) {
        wiresRoot.add(wireMesh);
      }
    });
  }, [project, ercReport, selectedPartId, selectedWireId, viewMode]);

  return (
    <div className="relative flex-1 h-full overflow-hidden bg-[#111317]">
      <div ref={containerRef} className="w-full h-full" />

      {/* Subtle top-left viewport HUD badge */}
      <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 text-[11px] font-mono-tech text-[#8b949e] bg-[#16191f]/90 border border-[#262c36] px-2.5 py-1 rounded">
        <span className="text-[#38bdf8] font-semibold">
          {viewMode === '3d' ? '3D · PERSPECTIVA' : '2D · ORTOGRÁFICO'}
        </span>
        <span>|</span>
        <span>GRID 2.54 / 10 mm</span>
        {wiringStart && (
          <>
            <span>|</span>
            <span className="text-[#f59e0b]">
              FIANDO: {wiringStart.partId}:{wiringStart.pinId} → clique no destino (ESC cancela)
            </span>
          </>
        )}
      </div>

      {/* Live electrical hover tooltip */}
      {hoveredPin && (
        <div
          className="pointer-events-none fixed z-50 bg-[#16191f]/95 border border-[#38bdf8]/70 px-2.5 py-1.5 rounded shadow-xl text-[11px] max-w-[260px]"
          style={{
            left: Math.min(window.innerWidth - 270, hoveredPin.screenX + 14),
            top: Math.min(window.innerHeight - 90, hoveredPin.screenY + 14),
          }}
        >
          <div className="font-mono-tech font-semibold text-[#e6edf3]">
            {hoveredPin.partLabel} · <span className="text-[#38bdf8]">{hoveredPin.pinName}</span>
          </div>
          <div className="font-mono-tech text-[#8b949e] mt-0.5 flex items-center gap-2">
            <span>{hoveredPin.voltageLabel}</span>
            <span>·</span>
            <span>{hoveredPin.netId ?? 'Livre'}</span>
          </div>
          {hoveredPin.reservedReason && (
            <div className="text-[#f59e0b] mt-1 leading-snug">{hoveredPin.reservedReason}</div>
          )}
        </div>
      )}
    </div>
  );
}
