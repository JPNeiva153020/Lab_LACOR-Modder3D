import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { PinRef, PinSpec } from '@lacor/schema';
import { CATALOG_BY_ID, formatResistance } from '@lacor/catalog';
import { makePinKey, runErc } from '@lacor/circuit-core';
import { useLabStore } from '../store/useLabStore.js';
import { createPrecisionGridMesh, updateGridTheme } from '../scene/gridShader.js';
import { applyStudioLight } from '../scene/studioLight.js';
import {
  buildComponentMesh,
  findBreadboardHoleAtWorldXZ,
  formatBreadboardGroupLabel,
  getPartBaseYOffset,
  getPinWorldPosition,
  snapPartToBreadboardIfOver,
} from '../scene/componentBuilders.js';
import { buildWireMesh, getWireEditableHandles } from '../scene/wireBuilder.js';
import { createFrameLoop } from '../scene/frameLoop.js';
import { mergePart, pickRaycaster } from '../scene/mergeStatic.js';
import { disposeObjectTree } from '../scene/disposeUtils.js';
import { showDeviceView } from '../scene/deviceScreens.js';
import { simController, simLiveState } from '../sim/simController.js';
import { gripAngle } from '../scene/morePartsBuilder.js';
import { lampLevel, levelOf, spinSpeed, wiredOutputs, type PartOutputs } from '../sim/benchOutputs.js';
import { audioEngine } from '../sim/audioEngine.js';

const WIRE_QUICK_COLORS = ['#ef4444', '#1f2937', '#22c55e', '#eab308', '#38bdf8', '#a855f7'];
const WP_HANDLE_GEO = new THREE.SphereGeometry(1.45, 14, 14);
const WP_RING_GEO = new THREE.RingGeometry(1.55, 2.05, 18);
WP_RING_GEO.rotateX(-Math.PI / 2);
const MID_HANDLE_GEO = new THREE.SphereGeometry(1.05, 12, 12);
const SHARED_HANDLE_GEOS = new Set<THREE.BufferGeometry>([
  WP_HANDLE_GEO,
  WP_RING_GEO,
  MID_HANDLE_GEO,
]);

const WP_HANDLE_MAT = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
const WP_RING_MAT = new THREE.MeshBasicMaterial({
  color: '#f8fafc',
  side: THREE.DoubleSide,
});
const MID_HANDLE_MAT = new THREE.MeshBasicMaterial({
  color: '#22c55e',
  transparent: true,
  opacity: 0.78,
});

declare global {
  interface Window {
    __LACOR_DEBUG__?: {
      getState: () => {
        viewMode: string;
        theme2d: string;
        toolMode: string;
        partCount: number;
        wireCount: number;
        ercCritical: number;
        ercWarning: number;
        presetId: string;
      };
      setViewMode: (mode: '2d' | '3d') => void;
      setTheme2d: (theme: 'dark' | 'light') => void;
      setToolMode: (mode: 'select' | 'wire' | 'delete_wire') => void;
      hoverPin: (partId: string, pinId: string) => void;
      hoverPart: (partId: string) => void;
      clearHover: () => void;
      selectWire: (wireId: string | null) => void;
      movePart: (partId: string, pos: [number, number]) => void;
      startWire: (partId: string, pinId: string) => void;
      previewWireTo: (partId: string, pinId: string) => void;
      setCameraPreset: (
        preset:
          | 'iso'
          | 'top'
          | 'closeup'
          | 'closeup_uno'
          | 'closeup_heltec'
          | 'closeup_breadboard'
          | 'closeup_servo',
      ) => void;
      orbitStep: (angleRad: number) => void;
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
      getPerfStats: () => { geometries: number; textures: number; calls: number };
      addWireDirect: (from: PinRef, to: PinRef, color?: string) => void;
    };
  }
}

const DIDACTIC_COMPONENT_TIPS: Record<string, { summary: string; tip: string }> = {
  'board.arduino.uno': {
    summary: 'Lógica 5V · ATmega328P (16 MHz) · 25 g',
    tip: 'Pinos I²C (A4/A5) operam em 5V; use conversor lógico com sensores 3,3V.',
  },
  'board.heltec.lora32_v3': {
    summary: 'Lógica 3,3V · ESP32-S3 + LoRa · 15 g',
    tip: 'Prefira GPIO4/GPIO5 para I²C externo (GPIO17/18 são do OLED interno).',
  },
  'base.breadboard.400': {
    summary: '400 pts · Passo 2,54 mm · 42 g',
    tip: 'Fileiras A–E e F–J conduzem por coluna; trilhos +/- conduzem na horizontal.',
  },
  'indicator.led.5mm': {
    summary: 'Vf ~2,0V · Imax 20 mA',
    tip: 'Exige resistor em série; lado plano = Catodo (−), perna maior = Anodo (+).',
  },
  'passive.resistor.tht': {
    summary: '1/4W · 4 faixas de cor',
    tip: 'Limita corrente no circuito; encaixe direto nos furos da protoboard acopla na coluna.',
  },
  'sensor.sht31': {
    summary: 'I²C (0x44) · 2,15–5,5V · 2 g',
    tip: 'Limite absoluto em SDA/SCL: VDD + 0,3V (alimente em 3,3V na Heltec V3).',
  },
  'actuator.servo.mg995': {
    summary: '10 kgf·cm · Stall 1,2 A · 55 g',
    tip: 'Alimente VCC (5–6V) em fonte externa e compartilhe o GND com o microcontrolador.',
  },
  'input.button.tactile': {
    summary: '4 pinos THT · 0,4 g',
    tip: 'Encaixa sobre o canal central da protoboard (e/f); use INPUT_PULLUP no Arduino.',
  },
  'indicator.buzzer.piezo': {
    summary: '5V Ativo · 2,4 kHz · 2 g',
    tip: 'Pino (+) em D8 para tone()/noTone(); emita alertas sonoros no simulador.',
  },
  'display.oled.ssd1306': {
    summary: 'I²C 0x3C · 128×64 · 4 g',
    tip: 'Conecte SDA/SCL no barramento I²C; escreva nela com a biblioteca Adafruit_SSD1306.',
  },
  'sensor.hcsr04': {
    summary: '2–400 cm · 5V · 9 g',
    tip: 'ECHO entrega 5V! Use divisor resistivo ou Conversor Lógico ao ligar em ESP32/Heltec.',
  },
  'sensor.color.tcs3200': {
    summary: 'Cor do piso · 3–5V · 8 g',
    tip: 'S0 no 5V e S1 no GND para a escala de 20%. S2 e S3 escolhem a cor; leia OUT com pulseIn().',
  },
  'sensor.camera.serial': {
    summary: 'Visão · 115200 bps · 19 g',
    tip: 'TX no D0 (RX) do Arduino. Na placa real, solte esse fio para gravar o código.',
  },
  'input.potentiometer.10k': {
    summary: 'Linear 10 kΩ · 5 g',
    tip: 'Ligue VCC/GND nas extremidades e Wiper (SIG) em A0–A5; gire o knob pelo Inspetor.',
  },
  'sensor.light.ky018': {
    summary: 'LDR · analógico · 1 g',
    tip: 'Ligue S em A0–A5. Mais luz dá leitura menor; mude a luz no Inspetor.',
  },
  'sensor.pir.hcsr501': {
    summary: 'Presença até 7 m · 6 g',
    tip: 'OUT entrega 3,3V com movimento: serve para o Arduino e para o ESP32.',
  },
  'sensor.ir.fc51': {
    summary: 'Obstáculo 2–30 cm · 3,4 g',
    tip: 'OUT é invertido: LOW quer dizer que há algo perto.',
  },
  'input.joystick.ky023': {
    summary: '2 eixos + botão · 12 g',
    tip: 'VRx e VRy em portas analógicas; SW em uma digital com INPUT_PULLUP.',
  },
  'driver.l298n': {
    summary: 'Ponte H Dupla · 2A/canal · 26 g',
    tip: 'Alimente +12V/6V na bateria externa e compartilhe GND com o Arduino; IN1/IN2 controlam sentido.',
  },
  'actuator.motor.tt': {
    summary: 'DC 3–6V · 1:48 · 30 g',
    tip: 'Nunca ligue direto em GPIO! Use as saídas OUT1/OUT2 da Ponte H L298N.',
  },
  'power.battery.4xaa': {
    summary: '6,0V Externo · 2,5 A · 110 g',
    tip: 'Fonte dedicada para L298N e MG995; sempre interligue o GND com o microcontrolador.',
  },
  'module.level_shifter.4ch': {
    summary: 'Bidirecional 5V↔3,3V · 2 g',
    tip: 'Ligue HV em 5V, LV em 3,3V e proteja sensores/ESP32 contra sinais 5V.',
  },
};

const FIT_DIRECTION = new THREE.Vector3(0.06, 0.72, 0.69).normalize();

/** Menor afastamento, na direção padrão da câmera, em que a caixa inteira cabe na tela. */
function fitOffset(
  box: THREE.Box3,
  target: THREE.Vector3,
  camera: THREE.PerspectiveCamera,
): THREE.Vector3 {
  const right = new THREE.Vector3(0, 1, 0).cross(FIT_DIRECTION).normalize();
  const up = FIT_DIRECTION.clone().cross(right);
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.84;
  const tanH = tanV * camera.aspect;
  let distance = 120;
  for (let i = 0; i < 8; i++) {
    const corner = new THREE.Vector3(
      i & 1 ? box.max.x : box.min.x,
      i & 2 ? box.max.y : box.min.y,
      i & 4 ? box.max.z : box.min.z,
    ).sub(target);
    const depth = corner.dot(FIT_DIRECTION);
    distance = Math.max(
      distance,
      depth + Math.abs(corner.dot(right)) / tanH,
      depth + Math.abs(corner.dot(up)) / tanV,
    );
  }
  return FIT_DIRECTION.clone().multiplyScalar(Math.min(distance, 740));
}

export function WorkbenchViewport() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const project = useLabStore((s) => s.project);
  const ercReport = useLabStore((s) => s.ercReport);
  const viewMode = useLabStore((s) => s.viewMode);
  const theme2d = useLabStore((s) => s.theme2d);
  const selectedPartId = useLabStore((s) => s.selectedPartId);
  const selectedWireId = useLabStore((s) => s.selectedWireId);
  const hoveredPin = useLabStore((s) => s.hoveredPin);
  const hoveredPart = useLabStore((s) => s.hoveredPart);
  const wiringStart = useLabStore((s) => s.wiringStart);
  const wiringWaypoints = useLabStore((s) => s.wiringWaypoints);
  const cameraCommand = useLabStore((s) => s.cameraCommand);
  const simRunning = useLabStore((s) => s.simRunning);
  const debugging = useLabStore((s) => s.debug !== null);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const partsGroupRef = useRef<THREE.Group | null>(null);
  const wiresGroupRef = useRef<THREE.Group | null>(null);
  const wireHandlesGroupRef = useRef<THREE.Group | null>(null);
  const highlightGroupRef = useRef<THREE.Group | null>(null);
  const ghostWireGroupRef = useRef<THREE.Group | null>(null);
  const shadowPlaneRef = useRef<THREE.Mesh | null>(null);
  const gridMeshRef = useRef<THREE.Mesh | null>(null);
  const perspCamRef = useRef<THREE.PerspectiveCamera | null>(null);
  const orthoCamRef = useRef<THREE.OrthographicCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const ambientLightRef = useRef<THREE.AmbientLight | null>(null);
  const hoverMarkerRef = useRef<THREE.Mesh | null>(null);
  const markDirtyRef = useRef<(frames?: number) => void>(() => {});
  const firstBuildRef = useRef(true);
  const prepareRef = useRef<() => void>(() => {});

  const activeCameraRef = useRef<THREE.Camera | null>(null);
  const orthoFrustumRef = useRef<number>(235);
  const dragStateRef = useRef<{
    partId: string;
    offsetX: number;
    offsetZ: number;
    startX: number;
    startZ: number;
    lastX: number;
    lastZ: number;
    snapped: boolean;
    moved: boolean;
  } | null>(null);
  const wireDragRef = useRef<{
    wireId: string;
    wpIndex: number;
    lastX: number;
    lastZ: number;
  } | null>(null);

  // Initialize Three.js scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 1000;
    const height = container.clientHeight || 700;
    const aspect = width / height;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#141820');
    sceneRef.current = scene;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    keyLightRef.current = applyStudioLight(scene, renderer, { extent: 220 });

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
    controls.maxDistance = 760;
    controls.update();
    controlsRef.current = controls;

    // Luz uniforme só para a vista técnica 2D
    const ambient = new THREE.AmbientLight('#ffffff', 0);
    scene.add(ambient);
    ambientLightRef.current = ambient;

    // Shadow-receiving workbench matte plane over infinite millimeter grid
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1000, 1000),
      new THREE.ShadowMaterial({ opacity: 0.44 }),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.02;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);
    shadowPlaneRef.current = shadowPlane;

    // Infinite millimeter shader grid
    const gridMesh = createPrecisionGridMesh();
    scene.add(gridMesh);
    gridMeshRef.current = gridMesh;

    const partsGroup = new THREE.Group();
    partsGroup.name = 'parts-root';
    scene.add(partsGroup);
    partsGroupRef.current = partsGroup;

    const wiresGroup = new THREE.Group();
    wiresGroup.name = 'wires-root';
    scene.add(wiresGroup);
    wiresGroupRef.current = wiresGroup;

    const wireHandlesGroup = new THREE.Group();
    wireHandlesGroup.name = 'wire-handles-root';
    scene.add(wireHandlesGroup);
    wireHandlesGroupRef.current = wireHandlesGroup;

    const highlightGroup = new THREE.Group();
    highlightGroup.name = 'continuity-highlight-root';
    scene.add(highlightGroup);
    highlightGroupRef.current = highlightGroup;

    const ghostWireGroup = new THREE.Group();
    ghostWireGroup.name = 'ghost-wire-root';
    scene.add(ghostWireGroup);
    ghostWireGroupRef.current = ghostWireGroup;

    // Hover pin highlight sphere
    const hoverMarker = new THREE.Mesh(
      new THREE.SphereGeometry(1.45, 16, 16),
      new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.9 }),
    );
    hoverMarker.visible = false;
    scene.add(hoverMarker);
    hoverMarkerRef.current = hoverMarker;

    // Helper: highlight wires belonging to active netId in-place without geometry rebuild
    let activeHighlightNetId: string | null = null;
    const applyWireNetHighlight = (netId: string | null) => {
      if (activeHighlightNetId === netId) return;
      activeHighlightNetId = netId;
      const wiresRoot = wiresGroupRef.current;
      if (!wiresRoot) return;
      for (const child of wiresRoot.children) {
        const wNetId = child.userData?.netId as string | null;
        const isMatch = Boolean(netId && wNetId === netId);
        const hasAlert = Boolean(child.userData?.hasAlert);
        const baseColor = String(child.userData?.baseColor ?? '#38bdf8');
        child.traverse((obj) => {
          if (obj instanceof THREE.Mesh && obj.userData?.wireRole === 'core') {
            if (obj.material instanceof THREE.MeshBasicMaterial) {
              obj.material.color.set(isMatch ? '#38bdf8' : baseColor);
            } else {
              const mat = obj.material as THREE.MeshStandardMaterial;
              if (isMatch) {
                mat.emissive.set('#38bdf8');
                mat.emissiveIntensity = 0.85;
              } else if (hasAlert) {
                mat.emissive.set(baseColor);
                mat.emissiveIntensity = 0.45;
              } else {
                mat.emissive.set('#000000');
                mat.emissiveIntensity = 0;
              }
            }
          }
        });
      }
    };

    // Helper: render breadboard rail/column & net continuity rings
    let lastHighlightKey = '';
    const renderContinuityHighlight = (
      partId: string | null,
      pinSpec: PinSpec | null,
      netId: string | undefined,
    ) => {
      const key = `${partId ?? ''}:${pinSpec?.id ?? ''}:${netId ?? ''}`;
      if (key === lastHighlightKey) return;
      lastHighlightKey = key;

      const root = highlightGroupRef.current;
      if (!root) return;
      root.clear();

      applyWireNetHighlight(netId ?? null);
      if (!partId || !pinSpec) return;

      const state = useLabStore.getState();
      const allParts = state.project.circuit.parts;
      const is2d = state.viewMode === '2d';
      const ringGeo = new THREE.RingGeometry(0.55, 1.18, 16);
      ringGeo.rotateX(-Math.PI / 2);

      // 1) Highlight all holes in the same breadboardGroup (column A-E / F-J or power rail)
      if (pinSpec.breadboardGroup) {
        const bbPart = allParts.find((p) => p.instanceId === partId);
        const bbManifest = bbPart ? CATALOG_BY_ID[bbPart.componentId] : undefined;
        if (bbPart && bbManifest) {
          const groupPins = bbManifest.pins.filter(
            (p) => p.breadboardGroup === pinSpec.breadboardGroup,
          );
          const isPosRail = pinSpec.breadboardGroup.endsWith('_pos');
          const isNegRail = pinSpec.breadboardGroup.endsWith('_neg');
          const railColor = isPosRail ? '#ef4444' : isNegRail ? '#3b82f6' : '#22c55e';
          const ringMat = new THREE.MeshBasicMaterial({
            color: railColor,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.92,
          });
          const positions: THREE.Vector3[] = [];
          for (const gp of groupPins) {
            const wp = getPinWorldPosition(bbPart, bbManifest, gp.id, 0);
            if (!wp) continue;
            const y = is2d ? 49.4 : wp.y + 0.35;
            positions.push(new THREE.Vector3(wp.x, y, wp.z));
            const ring = new THREE.Mesh(ringGeo, ringMat);
            ring.position.set(wp.x, y, wp.z);
            root.add(ring);
          }
          // Translucent continuity bar linking the first and last hole of the column/rail
          if (positions.length >= 2) {
            const first = positions[0];
            const last = positions[positions.length - 1];
            const len = first.distanceTo(last);
            const bar = new THREE.Mesh(
              new THREE.PlaneGeometry(len + 1.2, 1.45),
              new THREE.MeshBasicMaterial({
                color: railColor,
                transparent: true,
                opacity: 0.28,
                side: THREE.DoubleSide,
                depthWrite: false,
              }),
            );
            bar.rotation.x = -Math.PI / 2;
            const dx = last.x - first.x;
            const dz = last.z - first.z;
            bar.rotation.z = -Math.atan2(dz, dx);
            bar.position.set(
              (first.x + last.x) / 2,
              first.y - 0.05,
              (first.z + last.z) / 2,
            );
            root.add(bar);
          }
        }
      }

      // 2) Highlight every non-breadboard pin on the same electrical NET across the workbench
      if (netId) {
        const net = state.ercReport.netlist.netById[netId];
        if (net) {
          const netRingMat = new THREE.MeshBasicMaterial({
            color: '#38bdf8',
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.95,
          });
          for (const entry of net.pins) {
            if (entry.partId === partId && entry.spec.breadboardGroup === pinSpec.breadboardGroup) {
              continue;
            }
            const baseY = getPartBaseYOffset(entry.part, allParts);
            const wp = getPinWorldPosition(entry.part, entry.manifest, entry.pinId, baseY);
            if (!wp) continue;
            const y = is2d ? 49.6 : wp.y + 0.45;
            const ring = new THREE.Mesh(ringGeo, netRingMat);
            ring.position.set(wp.x, y, wp.z);
            root.add(ring);
          }
        }
      }
    };

    // Helper: render elastic ghost wire from wiringStart -> waypoints -> targetPos
    const renderGhostWire = (
      targetPos: THREE.Vector3 | null,
      severity: 'CRITICAL' | 'WARNING' | null = null,
    ) => {
      const root = ghostWireGroupRef.current;
      if (!root) return;
      root.clear();

      const state = useLabStore.getState();
      if (!state.wiringStart || !targetPos) return;

      const startPart = state.project.circuit.parts.find(
        (p) => p.instanceId === state.wiringStart!.partId,
      );
      const startManifest = startPart ? CATALOG_BY_ID[startPart.componentId] : undefined;
      if (!startPart || !startManifest) return;

      const startWorld = getPinWorldPosition(
        startPart,
        startManifest,
        state.wiringStart.pinId,
        getPartBaseYOffset(startPart, state.project.circuit.parts),
      );
      if (!startWorld) return;

      const is2d = state.viewMode === '2d';
      const y = is2d ? 50.2 : Math.max(startWorld.y, targetPos.y) + 8;
      const pts: THREE.Vector3[] = [
        new THREE.Vector3(startWorld.x, is2d ? y : startWorld.y + 4, startWorld.z),
        ...state.wiringWaypoints.map(([wx, wz]) => new THREE.Vector3(wx, y, wz)),
        new THREE.Vector3(targetPos.x, is2d ? y : targetPos.y + 4, targetPos.z),
      ];

      const ghostColor =
        severity === 'CRITICAL'
          ? '#ef4444'
          : severity === 'WARNING'
            ? '#f59e0b'
            : state.wireColor;

      const mat = new THREE.MeshBasicMaterial({
        color: ghostColor,
        transparent: true,
        opacity: severity ? 0.95 : 0.78,
      });

      const upVec = new THREE.Vector3(0, 1, 0);
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const dist = a.distanceTo(b);
        if (dist < 0.1) continue;
        const seg = new THREE.Mesh(
          new THREE.CylinderGeometry(severity ? 0.85 : 0.65, severity ? 0.85 : 0.65, dist, 8),
          mat,
        );
        seg.position.copy(a).add(b).multiplyScalar(0.5);
        seg.quaternion.setFromUnitVectors(upVec, b.clone().sub(a).normalize());
        root.add(seg);
      }

      // Render clickable waypoint dots
      const wpGeo = new THREE.CylinderGeometry(1.1, 1.1, 0.8, 12);
      const wpMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
      for (let i = 1; i < pts.length - 1; i++) {
        const dot = new THREE.Mesh(wpGeo, wpMat);
        dot.position.copy(pts[i]);
        root.add(dot);
      }
    };

    // Helper: pre-click ERC preview when wiring to a candidate target pin
    const evaluatePreClickErc = (
      from: PinRef,
      to: PinRef,
    ): { severity: 'CRITICAL' | 'WARNING'; title: string } | null => {
      if (from.partId === to.partId && from.pinId === to.pinId) return null;
      const state = useLabStore.getState();
      const tentative = {
        id: '__preview__',
        from,
        to,
        color: state.wireColor,
      };
      const previewReport = runErc(
        state.project.circuit.parts,
        [...state.project.circuit.wires, tentative],
        CATALOG_BY_ID,
      );
      const existingIds = new Set(state.ercReport.issues.map((i) => i.id));
      const newCritical = previewReport.issues.find(
        (i) =>
          i.severity === 'CRITICAL' &&
          (!existingIds.has(i.id) || i.affectedWireIds.includes('__preview__')),
      );
      if (newCritical) {
        return { severity: 'CRITICAL', title: newCritical.title };
      }
      const newWarn = previewReport.issues.find(
        (i) =>
          i.severity === 'WARNING' &&
          (!existingIds.has(i.id) || i.affectedWireIds.includes('__preview__')),
      );
      if (newWarn) {
        return { severity: 'WARNING', title: newWarn.title };
      }
      return null;
    };

    // Shared pin-hover activator (used both by real mouse move and __LACOR_DEBUG__)
    const activatePinHover = (
      partId: string,
      pinId: string,
      screenX: number,
      screenY: number,
    ) => {
      const state = useLabStore.getState();
      const part = state.project.circuit.parts.find((p) => p.instanceId === partId);
      const manifest = part ? CATALOG_BY_ID[part.componentId] : undefined;
      const pinSpec = manifest?.pins.find((p) => p.id === pinId);
      if (!part || !manifest || !pinSpec) return;

      const worldPos = getPinWorldPosition(
        part,
        manifest,
        pinId,
        getPartBaseYOffset(part, state.project.circuit.parts),
      );
      if (!worldPos) return;

      const netId = state.ercReport.netlist.pinToNetId[makePinKey(partId, pinId)];
      const net = netId ? state.ercReport.netlist.netById[netId] : undefined;

      let ercPreview: { severity: 'CRITICAL' | 'WARNING'; title: string } | null = null;
      if (state.toolMode === 'wire' && state.wiringStart) {
        ercPreview = evaluatePreClickErc(state.wiringStart, { partId, pinId });
        renderGhostWire(worldPos, ercPreview?.severity ?? null);
      }

      const markerY = state.viewMode === '2d' ? 50.4 : worldPos.y + 0.3;
      hoverMarker.position.set(worldPos.x, markerY, worldPos.z);
      (hoverMarker.material as THREE.MeshBasicMaterial).color.set(
        ercPreview?.severity === 'CRITICAL'
          ? '#ef4444'
          : ercPreview?.severity === 'WARNING'
            ? '#f59e0b'
            : '#38bdf8',
      );
      hoverMarker.visible = true;

      renderContinuityHighlight(partId, pinSpec, netId);

      let voltageLabel = 'Passivo';
      if (pinSpec.nominalVoltageV !== undefined) {
        voltageLabel = `${pinSpec.nominalVoltageV}V`;
      } else if (pinSpec.logicVoltageV !== undefined) {
        voltageLabel = `Lógica ${pinSpec.logicVoltageV}V`;
      } else if (net) {
        if (net.hasPower && net.maxSupplyVoltageV > 0) {
          voltageLabel = `Rail ${net.maxSupplyVoltageV}V`;
        } else if (net.hasMcuDigitalSource && net.maxLogicVoltageV > 0) {
          voltageLabel = `Sinal ${net.maxLogicVoltageV}V`;
        } else if (net.hasGround) {
          voltageLabel = 'GND (0V)';
        }
      }

      state.setHoveredPin({
        partId,
        partLabel: part.label,
        pinId,
        pinName: pinSpec.name,
        pinType: pinSpec.type,
        voltageLabel,
        netId,
        breadboardGroup: pinSpec.breadboardGroup,
        breadboardGroupLabel: pinSpec.breadboardGroup
          ? formatBreadboardGroupLabel(pinSpec.breadboardGroup)
          : undefined,
        reservedReason: pinSpec.reservedReason,
        ercPreview,
        screenX,
        screenY,
      });
    };

    // Raycasting & pointer interaction
    const raycaster = pickRaycaster();
    const pointer = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hitPoint = new THREE.Vector3();

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const resolveHoveredPinFromHits = (
      hits: THREE.Intersection[],
    ): { partId: string; pinId: string } | null => {
      const pinHit = hits.find((h) => h.object.userData?.kind === 'pin');
      if (pinHit) {
        return pinHit.object.userData as { partId: string; pinId: string };
      }
      // O(1) breadboard hole hit-testing when cursor is over breadboard body/sockets
      const bodyHit = hits.find((h) => h.object.userData?.kind === 'part_body');
      if (bodyHit?.object.userData?.partId) {
        const partId = bodyHit.object.userData.partId as string;
        const state = useLabStore.getState();
        const part = state.project.circuit.parts.find((p) => p.instanceId === partId);
        const manifest = part ? CATALOG_BY_ID[part.componentId] : undefined;
        if (part && manifest?.id === 'base.breadboard.400') {
          const hole = findBreadboardHoleAtWorldXZ(part, manifest, bodyHit.point.x, bodyHit.point.z);
          if (hole) {
            return { partId, pinId: hole.id };
          }
        }
      }
      return null;
    };

    let lastHoverTs = 0;

    const onPointerMove = (ev: PointerEvent) => {
      const cam = activeCameraRef.current;
      if (!cam) return;

      // Skip ALL raycasting and React cursor updates while orbiting/panning the camera (0 lag!)
      if (ev.buttons !== 0 && !dragStateRef.current && !wireDragRef.current) {
        return;
      }

      updatePointer(ev);
      raycaster.setFromCamera(pointer, cam);

      const hasGroundHit = raycaster.ray.intersectPlane(groundPlane, hitPoint) !== null;

      // Direct mouse drag of wire waypoint handle (2D & 3D)
      const wDrag = wireDragRef.current;
      if (wDrag && hasGroundHit) {
        const sx = Number((Math.round(hitPoint.x / 2.54) * 2.54).toFixed(2));
        const sz = Number((Math.round(hitPoint.z / 2.54) * 2.54).toFixed(2));
        if (sx !== wDrag.lastX || sz !== wDrag.lastZ) {
          wDrag.lastX = sx;
          wDrag.lastZ = sz;
          useLabStore.getState().moveWireWaypoint(wDrag.wireId, wDrag.wpIndex, [sx, sz]);
        }
        renderer.domElement.style.cursor = 'grabbing';
        markDirtyRef.current(2);
        return;
      }

      // Direct 60 FPS GPU-only drag of selected component (commits Zustand + ERC once on pointerup!)
      const drag = dragStateRef.current;
      if (drag && hasGroundHit) {
        const state = useLabStore.getState();
        const part = state.project.circuit.parts.find((p) => p.instanceId === drag.partId);
        if (part) {
          const rawPos: [number, number] = [
            hitPoint.x + drag.offsetX,
            hitPoint.z + drag.offsetZ,
          ];
          const { pos, snappedToBreadboard } = snapPartToBreadboardIfOver(
            part,
            rawPos,
            state.project.circuit.parts,
          );
          if (pos[0] !== drag.lastX || pos[1] !== drag.lastZ) {
            const dx = pos[0] - drag.lastX;
            const dz = pos[1] - drag.lastZ;
            drag.lastX = pos[0];
            drag.lastZ = pos[1];
            drag.snapped = snappedToBreadboard;
            drag.moved = true;

            const meshObj = partsGroupRef.current?.getObjectByName(`part:${drag.partId}`);
            if (meshObj) {
              meshObj.position.x = pos[0];
              meshObj.position.z = pos[1];
            }
            // Visually carry seated breadboard parts along during drag
            if (part.componentId === 'base.breadboard.400' && partsGroupRef.current) {
              const halfW = part.rotationDeg === 90 || part.rotationDeg === 270 ? 27.5 : 41.0;
              const halfD = part.rotationDeg === 90 || part.rotationDeg === 270 ? 41.0 : 27.5;
              for (const other of state.project.circuit.parts) {
                if (other.instanceId === part.instanceId) continue;
                const om = CATALOG_BY_ID[other.componentId];
                if (!om || !['passive', 'indicator', 'sensor'].includes(om.category)) continue;
                if (
                  Math.abs(other.positionMm[0] - drag.startX) <= halfW &&
                  Math.abs(other.positionMm[1] - drag.startZ) <= halfD
                ) {
                  const childObj = partsGroupRef.current.getObjectByName(`part:${other.instanceId}`);
                  if (childObj) {
                    childObj.position.x += dx;
                    childObj.position.z += dz;
                  }
                }
              }
            }
          }
        }
        renderer.domElement.style.cursor = 'grabbing';
        markDirtyRef.current(2);
        return;
      }

      // Throttle idle hover raycasting & cursor coordinate readout to 30 Hz max
      const now = performance.now();
      if (now - lastHoverTs < 33) return;
      lastHoverTs = now;

      if (hasGroundHit) {
        useLabStore.getState().setCursorMm([
          Number(hitPoint.x.toFixed(1)),
          Number(hitPoint.z.toFixed(1)),
        ]);
      }

      // Check wire handle hover first so grabbing bend nodes feels effortless
      const handleHits = raycaster.intersectObjects(wireHandlesGroupRef.current?.children ?? [], true);
      if (handleHits.some((h) => h.object.userData?.kind === 'wire_wp' || h.object.userData?.kind === 'wire_mid')) {
        renderer.domElement.style.cursor = 'grab';
        return;
      }

      // Check pin or breadboard hole hover
      const targets = partsGroupRef.current?.children ?? [];
      const hits = raycaster.intersectObjects(targets, true);
      const resolvedPin = resolveHoveredPinFromHits(hits);

      if (resolvedPin) {
        activatePinHover(resolvedPin.partId, resolvedPin.pinId, ev.clientX, ev.clientY);
        if (useLabStore.getState().hoveredPart !== null) {
          useLabStore.getState().setHoveredPart(null);
        }
        renderer.domElement.style.cursor = 'crosshair';
        markDirtyRef.current(2);
        return;
      }

      if (hoverMarker.visible) {
        hoverMarker.visible = false;
        markDirtyRef.current(2);
      }
      renderContinuityHighlight(null, null, undefined);
      if (useLabStore.getState().hoveredPin !== null) {
        useLabStore.getState().setHoveredPin(null);
      }

      // Concise non-obstructive didactic info when hovering a component body
      const bodyHit = hits.find((h) => h.object.userData?.kind === 'part_body');
      const hitPartId = bodyHit?.object.userData?.partId as string | undefined;
      const currState = useLabStore.getState();
      if (hitPartId && currState.toolMode !== 'wire') {
        if (currState.hoveredPart?.partId !== hitPartId) {
          const part = currState.project.circuit.parts.find((p) => p.instanceId === hitPartId);
          const manifest = part ? CATALOG_BY_ID[part.componentId] : undefined;
          if (part && manifest) {
            const baseTip = DIDACTIC_COMPONENT_TIPS[manifest.id] ?? {
              summary: `${manifest.physical.massGrams} g`,
              tip: manifest.description,
            };
            const summary =
              manifest.id === 'passive.resistor.tht'
                ? `${formatResistance(Number(part.attrs.resistanceOhms ?? 220))} · ${baseTip.summary}`
                : baseTip.summary;
            currState.setHoveredPart({
              partId: hitPartId,
              shortName: part.label,
              summary,
              tip: baseTip.tip,
            });
          }
        }
      } else if (currState.hoveredPart !== null) {
        currState.setHoveredPart(null);
      }

      const state = useLabStore.getState();
      if (state.toolMode === 'wire' && state.wiringStart && hasGroundHit) {
        const snappedTarget = new THREE.Vector3(
          Math.round(hitPoint.x / 2.54) * 2.54,
          0,
          Math.round(hitPoint.z / 2.54) * 2.54,
        );
        renderGhostWire(snappedTarget, null);
        markDirtyRef.current(2);
      } else if (ghostWireGroup.children.length > 0) {
        ghostWireGroup.clear();
        markDirtyRef.current(2);
      }

      renderer.domElement.style.cursor = state.toolMode === 'wire' ? 'crosshair' : 'default';
    };

    const onPointerDown = (ev: PointerEvent) => {
      if (ev.button !== 0) return;
      const cam = activeCameraRef.current;
      if (!cam) return;
      updatePointer(ev);
      raycaster.setFromCamera(pointer, cam);

      const state = useLabStore.getState();

      // 1) Check draggable wire bend-point / midpoint '+' handle first (works in 2D & 3D!)
      if (state.toolMode === 'select' && state.selectedWireId) {
        const hHits = raycaster.intersectObjects(wireHandlesGroupRef.current?.children ?? [], true);
        const wpHit = hHits.find(
          (h) => h.object.userData?.kind === 'wire_wp' || h.object.userData?.kind === 'wire_mid',
        );
        if (wpHit && raycaster.ray.intersectPlane(groundPlane, hitPoint)) {
          const data = wpHit.object.userData as {
            kind: 'wire_wp' | 'wire_mid';
            wireId: string;
            wpIndex?: number;
            segmentIndex?: number;
          };
          state.pushHistorySnapshot();
          let activeWpIndex = data.wpIndex ?? 0;
          if (data.kind === 'wire_mid') {
            activeWpIndex = state.insertWireWaypoint(data.wireId, data.segmentIndex ?? 0, [
              hitPoint.x,
              hitPoint.z,
            ]);
          }
          wireDragRef.current = {
            wireId: data.wireId,
            wpIndex: activeWpIndex,
            lastX: hitPoint.x,
            lastZ: hitPoint.z,
          };
          controls.enabled = false;
          renderer.domElement.style.cursor = 'grabbing';
          markDirtyRef.current(2);
          return;
        }
      }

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
      const resolvedPin = resolveHoveredPinFromHits(partHits);

      if (state.toolMode === 'wire') {
        if (resolvedPin) {
          state.startOrFinishWire(resolvedPin);
          ghostWireGroup.clear();
          markDirtyRef.current(2);
          return;
        }
        // Clicking empty canvas while wiring appends a 2.54 mm-snapped waypoint
        if (state.wiringStart && raycaster.ray.intersectPlane(groundPlane, hitPoint)) {
          state.addWiringWaypoint([hitPoint.x, hitPoint.z]);
          renderGhostWire(
            new THREE.Vector3(
              Math.round(hitPoint.x / 2.54) * 2.54,
              0,
              Math.round(hitPoint.z / 2.54) * 2.54,
            ),
            null,
          );
          markDirtyRef.current(2);
          return;
        }
        return;
      }

      const bodyHit = partHits.find(
        (h) => h.object.userData?.kind === 'part_body' || h.object.userData?.kind === 'pin',
      );
      if (bodyHit?.object.userData?.partId) {
        const partId = bodyHit.object.userData.partId as string;
        state.selectPart(partId);

        // Start direct drag-and-drop in Select mode (push 1 undo snapshot at drag start)
        if (state.toolMode === 'select' && raycaster.ray.intersectPlane(groundPlane, hitPoint)) {
          const part = state.project.circuit.parts.find((p) => p.instanceId === partId);
          if (part) {
            state.pushHistorySnapshot();
            dragStateRef.current = {
              partId,
              offsetX: part.positionMm[0] - hitPoint.x,
              offsetZ: part.positionMm[1] - hitPoint.z,
              startX: part.positionMm[0],
              startZ: part.positionMm[1],
              lastX: part.positionMm[0],
              lastZ: part.positionMm[1],
              snapped: false,
              moved: false,
            };
            controls.enabled = false;
            renderer.domElement.style.cursor = 'grabbing';
          }
        }
        return;
      }

      const wireHits = raycaster.intersectObjects(wiresGroupRef.current?.children ?? [], true);
      const wHit = wireHits.find((h) => h.object.userData?.kind === 'wire');
      if (wHit?.object.userData?.wireId) {
        state.selectWire(wHit.object.userData.wireId as string);
        return;
      }

      state.selectPart(null);
      state.selectWire(null);
    };

    const onPointerUp = () => {
      const drag = dragStateRef.current;
      if (drag && drag.moved) {
        useLabStore.getState().movePart(drag.partId, [drag.lastX, drag.lastZ], drag.snapped);
      }
      if (dragStateRef.current || wireDragRef.current) {
        dragStateRef.current = null;
        wireDragRef.current = null;
        controls.enabled = true;
        renderer.domElement.style.cursor = 'default';
        markDirtyRef.current(2);
      }
    };

    const onContextMenu = (ev: MouseEvent) => {
      const state = useLabStore.getState();
      if (state.toolMode === 'wire' && state.wiringStart) {
        ev.preventDefault();
        state.popWiringWaypoint();
        ghostWireGroup.clear();
        markDirtyRef.current(2);
        return;
      }
      // Right-click a wire waypoint handle to delete that bend point
      const cam = activeCameraRef.current;
      if (cam && state.selectedWireId) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, cam);
        const hHits = raycaster.intersectObjects(wireHandlesGroupRef.current?.children ?? [], true);
        const wpHit = hHits.find((h) => h.object.userData?.kind === 'wire_wp');
        if (wpHit) {
          ev.preventDefault();
          const { wireId, wpIndex } = wpHit.object.userData as { wireId: string; wpIndex: number };
          state.removeWireWaypoint(wireId, wpIndex);
          markDirtyRef.current(2);
        }
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('pointerup', onPointerUp);

    // On-demand render loop: 0% GPU when idle or hidden; 60 FPS only when animating/simulating!
    let outputsFor: unknown = null;
    let outputs: Record<string, PartOutputs> = {};
    const renderLoop = () => {
      controls.update();

      if (partsGroupRef.current && (simLiveState.running || simLiveState.stepping)) {
        const d13High = Boolean(simLiveState.pins.D13);
        const { project, ercReport } = useLabStore.getState();
        if (outputsFor !== ercReport) {
          outputsFor = ercReport;
          outputs = wiredOutputs(project.circuit.parts, ercReport.netlist);
        }
        audioEngine.setBuzzerActive(
          simLiveState.running && Object.values(outputs).some((o) => levelOf(o.sound, simLiveState) > 0.05),
          2400,
        );

        partsGroupRef.current.traverse((obj) => {
          const role = obj.userData?.dynamicRole as string | undefined;
          if (!role) return;
          const out = outputs[obj.userData.partId as string];
          const light = out?.lamps[0] ? lampLevel(out.lamps[0], simLiveState) : 0;

          if (role === 'uno_led_l' && obj instanceof THREE.Mesh) {
            const mat = obj.material as THREE.MeshStandardMaterial;
            mat.emissiveIntensity = d13High ? 2.8 : 0.05;
          } else if (role === 'led_die' && obj instanceof THREE.Mesh) {
            const mat = obj.material as THREE.MeshStandardMaterial;
            const burning = Boolean(obj.userData.burning);
            // Ligado por chip ou transistor, a conta dos fios parados dá zero
            const baseB = Number(obj.userData.baseBrightness) || 0.6;
            if (!burning) {
              mat.emissiveIntensity = 0.04 + light * (0.76 + baseB * 3.8);
            }
          } else if (role === 'led_body' && obj instanceof THREE.Mesh) {
            const mat = obj.material as THREE.MeshPhysicalMaterial;
            const burning = Boolean(obj.userData.burning);
            // Ligado por chip ou transistor, a conta dos fios parados dá zero
            const baseB = Number(obj.userData.baseBrightness) || 0.6;
            if (!burning) {
              mat.emissiveIntensity = 0.02 + light * (0.12 + baseB * 0.65);
            }
          } else if ((role === 'screen' || role === 'pixel') && obj instanceof THREE.Mesh) {
            showDeviceView(obj, simController.deviceViews.get(obj.userData.partId as string));
          } else if (role === 'step') {
            const view = simController.deviceViews.get(out?.view ?? (obj.userData.partId as string));
            if (view?.kind === 'angle') obj.rotation.y = -THREE.MathUtils.degToRad(view.deg);
          } else if (role === 'lamp' && obj instanceof THREE.Mesh) {
            const mat = obj.material as THREE.MeshStandardMaterial;
            const of = (name: string) => {
              const lamp = out?.lamps.find((l) => l.name === name);
              return lamp ? lampLevel(lamp, simLiveState) : 0;
            };
            if (obj.userData.lamp === 'rgb') {
              const [r, g, b] = [of('red'), of('green'), of('blue')];
              mat.emissive.setRGB(r, g, b);
              mat.emissiveIntensity = r + g + b > 0 ? 2.2 : 0;
            } else mat.emissiveIntensity = of(obj.userData.lamp as string) * 2.6;
          } else if (role === 'spin' && out?.spin) {
            const speed = spinSpeed(out.spin, simLiveState);
            const axis = obj.userData.axis as string;
            if (axis === 'x' || axis === 'y' || axis === 'z') obj.rotation[axis] += speed * 0.7;
            else if (axis === 'slide') {
              // Haste: vai com corrente e volta com a mola
              obj.userData.home ??= obj.position.clone();
              const [x, y, z] = obj.userData.travel as [number, number, number];
              const push = Math.abs(speed);
              const home = obj.userData.home as THREE.Vector3;
              obj.position.lerp(new THREE.Vector3(home.x + x * push, home.y + y * push, home.z + z * push), 0.25);
            } else {
              // Vibração: treme em volta do lugar
              obj.userData.home ??= obj.position.clone();
              const home = obj.userData.home as THREE.Vector3;
              const phase = simLiveState.simTimeMs * 0.9;
              obj.position.set(home.x + Math.sin(phase) * 0.35 * speed, home.y, home.z + Math.cos(phase * 1.3) * 0.35 * speed);
            }
          } else if (role === 'servo_horn' && out?.servo && simLiveState.servos[out.servo] !== undefined) {
            const targetRad = THREE.MathUtils.degToRad(simLiveState.servos[out.servo] - 90);
            obj.rotation.y = THREE.MathUtils.lerp(obj.rotation.y, targetRad, 0.22);
          } else if (role === 'servo_spin' && out?.servo) {
            // Servo contínuo: 90 é parado, e cada lado gira para um sentido
            obj.rotation.y += (((simLiveState.servos[out.servo] ?? 90) - 90) / 90) * 0.12;
          } else if (role === 'esc_spin' && out?.servo) {
            obj.rotation.y += ((simLiveState.servos[out.servo] ?? 0) / 180) * 0.9;
          } else if (role === 'grip' && out?.servo && simLiveState.servos[out.servo] !== undefined) {
            obj.rotation.y = THREE.MathUtils.lerp(obj.rotation.y, gripAngle(simLiveState.servos[out.servo], Number(obj.userData.side)), 0.22);
          } else if (role === 'tt_wheel' && out?.spin) {
            obj.rotation.z -= 0.16 * spinSpeed(out.spin, simLiveState);
          }
        });
      }

      const cam = activeCameraRef.current;
      if (cam) {
        renderer.render(scene, cam);
      }

      return simLiveState.running || simLiveState.stepping;
    };

    const loop = createFrameLoop({
      renderer,
      draw: renderLoop,
      visible: () => container.clientWidth > 0 && container.clientHeight > 0,
    });
    const markDirty = loop.wake;
    markDirtyRef.current = markDirty;
    prepareRef.current = () => loop.prepare(scene, activeCameraRef.current ?? persp);

    controls.addEventListener('change', () => loop.look(2));

    // Resize observer
    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      const asp = w / h;
      persp.aspect = asp;
      persp.updateProjectionMatrix();

      const f = orthoFrustumRef.current;
      ortho.left = (-f * asp) / 2;
      ortho.right = (f * asp) / 2;
      ortho.top = f / 2;
      ortho.bottom = -f / 2;
      ortho.updateProjectionMatrix();

      loop.resize(w, h);
    });
    resizeObserver.observe(container);

    // Debug bridge for deterministic Playwright QA
    window.__LACOR_DEBUG__ = {
      getState: () => {
        const s = useLabStore.getState();
        return {
          viewMode: s.viewMode,
          theme2d: s.theme2d,
          toolMode: s.toolMode,
          partCount: s.project.circuit.parts.length,
          wireCount: s.project.circuit.wires.length,
          ercCritical: s.ercReport.summary.critical,
          ercWarning: s.ercReport.summary.warning,
          presetId: s.project.id,
        };
      },
      setViewMode: (mode) => useLabStore.getState().setViewMode(mode),
      setTheme2d: (theme) => useLabStore.getState().setTheme2d(theme),
      setToolMode: (mode) => useLabStore.getState().setToolMode(mode),
      hoverPin: (partId, pinId) => {
        const cam = activeCameraRef.current;
        const rect = renderer.domElement.getBoundingClientRect();
        const s = useLabStore.getState();
        const part = s.project.circuit.parts.find((p) => p.instanceId === partId);
        const manifest = part ? CATALOG_BY_ID[part.componentId] : undefined;
        let sx = rect.left + rect.width * 0.52;
        let sy = rect.top + rect.height * 0.48;
        if (cam && part && manifest) {
          const wp = getPinWorldPosition(
            part,
            manifest,
            pinId,
            getPartBaseYOffset(part, s.project.circuit.parts),
          );
          if (wp) {
            const proj = wp.clone().project(cam);
            sx = rect.left + ((proj.x + 1) / 2) * rect.width;
            sy = rect.top + ((-proj.y + 1) / 2) * rect.height;
          }
        }
        activatePinHover(partId, pinId, sx, sy);
      },
      hoverPart: (partId) => {
        const s = useLabStore.getState();
        const part = s.project.circuit.parts.find((p) => p.instanceId === partId);
        const manifest = part ? CATALOG_BY_ID[part.componentId] : undefined;
        if (!part || !manifest) return;
        const baseTip = DIDACTIC_COMPONENT_TIPS[manifest.id] ?? {
          summary: `${manifest.physical.massGrams} g`,
          tip: manifest.description,
        };
        const summary =
          manifest.id === 'passive.resistor.tht'
            ? `${formatResistance(Number(part.attrs.resistanceOhms ?? 220))} · ${baseTip.summary}`
            : baseTip.summary;
        s.setHoveredPart({
          partId,
          shortName: part.label,
          summary,
          tip: baseTip.tip,
        });
      },
      clearHover: () => {
        hoverMarker.visible = false;
        renderContinuityHighlight(null, null, undefined);
        ghostWireGroup.clear();
        useLabStore.getState().setHoveredPin(null);
        useLabStore.getState().setHoveredPart(null);
        markDirty(2);
      },
      selectWire: (wireId) => {
        useLabStore.getState().selectWire(wireId);
        markDirty(2);
      },
      movePart: (partId, pos) => {
        useLabStore.getState().movePart(partId, pos, false);
        markDirty(2);
      },
      startWire: (partId, pinId) => {
        const s = useLabStore.getState();
        s.setToolMode('wire');
        s.startOrFinishWire({ partId, pinId });
        markDirty(2);
      },
      previewWireTo: (partId, pinId) => {
        window.__LACOR_DEBUG__?.hoverPin(partId, pinId);
        markDirty(2);
      },
      setCameraPreset: (preset) => useLabStore.getState().requestCameraPreset(preset),
      orbitStep: (angleRad) => {
        const offset = persp.position.clone().sub(controls.target);
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), angleRad);
        persp.position.copy(controls.target).add(offset);
        controls.update();
        markDirty(2);
      },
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
      getPerfStats: () => ({
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
        calls: renderer.info.render.calls,
      }),
      addWireDirect: (from, to, color) => {
        const s = useLabStore.getState();
        if (color) s.setWireColor(color);
        s.startOrFinishWire(from);
        s.startOrFinishWire(to);
        markDirty(2);
      },
    };

    loop.resize(width, height);

    return () => {
      loop.stop();
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      scene.environment?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
      delete window.__LACOR_DEBUG__;
    };
  }, []);

  // Wake on-demand loop when AVR simulation starts
  useEffect(() => {
    if (simRunning || debugging) {
      markDirtyRef.current(4);
    }
  }, [simRunning, debugging]);

  // Clear ghost wire whenever wiring is cancelled
  useEffect(() => {
    if (!wiringStart) {
      ghostWireGroupRef.current?.clear();
      markDirtyRef.current(2);
    }
  }, [wiringStart, wiringWaypoints]);

  // Switch between 3D Perspective and 2D Orthographic top-down smoothly + 2D Light/Dark theme
  useEffect(() => {
    const controls = controlsRef.current;
    const persp = perspCamRef.current;
    const ortho = orthoCamRef.current;
    const keyLight = keyLightRef.current;
    const ambient = ambientLightRef.current;
    const scene = sceneRef.current;
    const shadowPlane = shadowPlaneRef.current;
    const gridMesh = gridMeshRef.current;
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

      if (keyLight) {
        keyLight.intensity = 0.9;
        keyLight.castShadow = false;
      }
      if (ambient) ambient.intensity = 1.5;
      if (shadowPlane) shadowPlane.visible = false;
      if (scene) {
        scene.background = new THREE.Color(theme2d === 'light' ? '#eef2f6' : '#141820');
      }
      if (gridMesh) updateGridTheme(gridMesh, theme2d);
    } else {
      persp.position.set(target.x + 12, 160, target.z + 165);
      activeCameraRef.current = persp;
      controls.object = persp;
      controls.enableRotate = true;
      controls.screenSpacePanning = false;
      controls.target.set(target.x, 0, target.z);
      controls.update();

      if (keyLight) {
        keyLight.intensity = 2.1;
        keyLight.castShadow = true;
      }
      if (ambient) ambient.intensity = 0;
      if (shadowPlane) shadowPlane.visible = true;
      if (scene) scene.background = new THREE.Color('#141820');
      if (gridMesh) updateGridTheme(gridMesh, 'dark');
    }
    markDirtyRef.current(2);
  }, [viewMode, theme2d]);

  // Execute camera preset / focus commands
  useEffect(() => {
    if (!cameraCommand) return;
    const controls = controlsRef.current;
    const persp = perspCamRef.current;
    const ortho = orthoCamRef.current;
    if (!controls || !persp || !ortho) return;

    if (cameraCommand.kind === 'fit') {
      const box = new THREE.Box3();
      for (const part of project.circuit.parts) {
        const size = CATALOG_BY_ID[part.componentId]?.physical.dimensionsMm;
        if (!size) continue;
        const sideways = part.rotationDeg % 180 !== 0;
        const hw = (sideways ? size.depth : size.width) / 2;
        const hd = (sideways ? size.width : size.depth) / 2;
        const [x, z] = part.positionMm;
        box.expandByPoint(new THREE.Vector3(x - hw, 0, z - hd));
        box.expandByPoint(new THREE.Vector3(x + hw, size.height, z + hd));
      }
      // Bancada vazia: mostra uma área do tamanho de um Arduino com folga
      if (box.isEmpty()) box.set(new THREE.Vector3(-60, 0, -50), new THREE.Vector3(60, 20, 50));
      const center = box.getCenter(new THREE.Vector3()).setY(0);
      controls.target.copy(center);
      if (viewMode === '3d') {
        persp.position.copy(center).add(fitOffset(box, center, persp));
      } else {
        const size = box.getSize(new THREE.Vector3());
        ortho.position.set(center.x, 320, center.z);
        ortho.zoom = Math.min(
          4,
          (0.82 * (ortho.right - ortho.left)) / Math.max(size.x, 1),
          (0.82 * (ortho.top - ortho.bottom)) / Math.max(size.z, 1),
        );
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
      if (cameraCommand.preset === 'closeup' || cameraCommand.preset === 'closeup_uno') {
        const uno = project.circuit.parts.find((p) => p.componentId === 'board.arduino.uno');
        const px = uno ? uno.positionMm[0] : 0;
        const pz = uno ? uno.positionMm[1] : 0;
        controls.target.set(px + 2, 5, pz);
        persp.position.set(px + 20, 48, pz + 56);
        controls.update();
      } else if (cameraCommand.preset === 'closeup_heltec') {
        const h = project.circuit.parts.find((p) => p.componentId === 'board.heltec.lora32_v3');
        const px = h ? h.positionMm[0] + 22 : 0;
        const pz = h ? h.positionMm[1] : -46;
        controls.target.set(px, 5, pz);
        persp.position.set(px + 14, 46, pz + 54);
        controls.update();
      } else if (cameraCommand.preset === 'closeup_breadboard') {
        const r = project.circuit.parts.find((p) => p.componentId === 'passive.resistor.tht');
        const px = r ? r.positionMm[0] + 10 : 35;
        const pz = r ? r.positionMm[1] : 16;
        controls.target.set(px, 12, pz);
        persp.position.set(px + 6, 32, pz + 36);
        controls.update();
      } else if (cameraCommand.preset === 'closeup_servo') {
        const s = project.circuit.parts.find((p) => p.componentId === 'actuator.servo.mg995');
        const px = s ? s.positionMm[0] : 84;
        const pz = s ? s.positionMm[1] : -46;
        controls.target.set(px, 24, pz);
        persp.position.set(px - 22, 54, pz + 62);
        controls.update();
      } else if (cameraCommand.preset === 'iso') {
        controls.target.set(10, 0, -12);
        persp.position.set(14, 210, 215);
        controls.update();
      }
    }
    markDirtyRef.current(2);
  }, [cameraCommand, project.circuit.parts, viewMode]);

  // Rebuild parts, wires, and interactive wire edit handles (with GPU disposal!)
  useEffect(() => {
    const partsRoot = partsGroupRef.current;
    const wiresRoot = wiresGroupRef.current;
    const handlesRoot = wireHandlesGroupRef.current;
    if (!partsRoot || !wiresRoot) return;

    // Só refaz o que mudou: escolher uma peça não reconstrói a bancada inteira
    const kept = new Map<string, THREE.Object3D>();
    for (const root of [partsRoot, wiresRoot]) {
      for (const child of root.children) kept.set(String(child.userData.buildKey), child);
    }
    const reuse = (key: string, root: THREE.Object3D, build: () => THREE.Object3D | null): THREE.Object3D | null => {
      const old = kept.get(key);
      if (old) {
        kept.delete(key);
        return old;
      }
      const made = build();
      if (made) {
        made.userData.buildKey = key;
        root.add(made);
      }
      return made;
    };
    if (handlesRoot) disposeObjectTree(handlesRoot, SHARED_HANDLE_GEOS);

    handlesRoot?.clear();

    const partsById: Record<string, (typeof project.circuit.parts)[number]> = {};
    for (const part of project.circuit.parts) {
      partsById[part.instanceId] = part;
      const manifest = CATALOG_BY_ID[part.componentId];
      if (!manifest) continue;
      const look = {
        selected: part.instanceId === selectedPartId,
        alert: ercReport.partAlerts[part.instanceId] ?? 'none',
        ledState: ercReport.ledStates[part.instanceId],
        viewMode,
      };
      const baseYOffsetMm = getPartBaseYOffset(part, project.circuit.parts);
      const { positionMm, ...shape } = part;
      const mesh = reuse(`peça ${JSON.stringify([shape, look])}`, partsRoot, () => {
        const made = buildComponentMesh({ part, manifest, ...look, baseYOffsetMm });
        mergePart(made);
        return made;
      });
      mesh?.position.set(positionMm[0], baseYOffsetMm, positionMm[1]);
    }

    project.circuit.wires.forEach((wire, idx) => {
      const fromKey = makePinKey(wire.from.partId, wire.from.pinId);
      const wireNetId = ercReport.netlist.pinToNetId[fromKey];
      const isSelected = wire.id === selectedWireId;
      const look = { viewMode, theme2d, netId: wireNetId, alert: ercReport.wireAlerts[wire.id], selected: isSelected, wireIndex: idx };
      const ends = [wire.from, wire.to].map(({ partId }) => {
        const end = partsById[partId];
        return end && [end.componentId, end.positionMm, end.rotationDeg, getPartBaseYOffset(end, project.circuit.parts)];
      });
      reuse(`fio ${JSON.stringify([wire, ends, look])}`, wiresRoot, () => {
        const made = buildWireMesh({ wire, partsById, catalog: CATALOG_BY_ID, ...look });
        if (made) mergePart(made);
        return made;
      });

      // Render Tinkercad-style draggable bend-point nodes + '+' midpoint pull handles for selected wire!
      if (isSelected && handlesRoot) {
        const handles = getWireEditableHandles(wire, partsById, CATALOG_BY_ID, viewMode, idx);
        if (handles) {
          for (const wp of handles.waypoints) {
            const node = new THREE.Mesh(WP_HANDLE_GEO, WP_HANDLE_MAT);
            node.position.copy(wp.pos);
            node.userData = { kind: 'wire_wp', wireId: wire.id, wpIndex: wp.wpIndex };
            handlesRoot.add(node);

            const ring = new THREE.Mesh(WP_RING_GEO, WP_RING_MAT);
            ring.position.set(wp.pos.x, wp.pos.y + 0.05, wp.pos.z);
            handlesRoot.add(ring);
          }
          for (const mid of handles.midpoints) {
            const midNode = new THREE.Mesh(MID_HANDLE_GEO, MID_HANDLE_MAT);
            midNode.position.copy(mid.pos);
            midNode.userData = {
              kind: 'wire_mid',
              wireId: wire.id,
              segmentIndex: mid.segmentIndex,
            };
            handlesRoot.add(midNode);
          }
        }
      }
    });

    for (const old of kept.values()) {
      old.removeFromParent();
      disposeObjectTree(old);
    }
    if (firstBuildRef.current) prepareRef.current();
    firstBuildRef.current = false;
    markDirtyRef.current(2);
  }, [project, ercReport, selectedPartId, selectedWireId, viewMode, theme2d]);

  // Auto-frame camera cleanly whenever the user switches to a different project/preset
  useEffect(() => {
    const partsRoot = partsGroupRef.current;
    const persp = perspCamRef.current;
    const ctrl = controlsRef.current;
    if (!partsRoot || !persp || !ctrl || project.circuit.parts.length === 0) return;

    const box = new THREE.Box3().setFromObject(partsRoot);
    if (box.isEmpty()) return;
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxSpan = Math.max(120, size.x, size.z);
    const dist = Math.min(620, Math.max(195, maxSpan * 1.18));
    ctrl.target.set(center.x, 4, center.z);
    persp.position.set(center.x, dist * 0.82, center.z + dist * 0.92);
    ctrl.update();
    markDirtyRef.current(3);
  }, [project.id]);

  const selectedWire = selectedWireId
    ? project.circuit.wires.find((w) => w.id === selectedWireId) ?? null
    : null;

  return (
    <div className="relative flex-1 h-full overflow-hidden bg-input">
      <div ref={containerRef} className="w-full h-full" />

      {/* Subtle top-left viewport HUD badge */}
      <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 text-[12px] font-mono-tech text-ink-2 bg-panel/90 border border-line px-2.5 py-1 rounded">
        <span className="text-accent-ink font-semibold">
          {viewMode === '3d'
            ? '3D · PERSPECTIVA'
            : theme2d === 'light'
              ? '2D · PAPEL TÉCNICO'
              : '2D · ORTOGRÁFICO'}
        </span>
        <span>|</span>
        <span>GRID 2.54 / 10 mm</span>
      </div>

      {wiringStart && (
        <p
          role="status"
          data-testid="wire-hint"
          className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 w-max max-w-[calc(100%-24px)] rounded bg-panel/95 border border-line px-3 py-1.5 text-[12px] text-ink"
        >
          Fio saindo de {project.circuit.parts.find((p) => p.instanceId === wiringStart.partId)?.label ?? 'peça'}, pino {wiringStart.pinId}. Clique no pino de destino.{' '}
          <span className="text-ink-2">Clique no vazio para dobrar, Esc cancela.</span>
        </p>
      )}

      {/* Floating Wire Quick-Edit Bar (shown when a jumper is selected in 2D or 3D) */}
      {selectedWire && !wiringStart && (
        <div
          data-testid="wire-quick-bar"
          className="absolute top-3 right-3 flex items-center gap-2 bg-panel/95 border border-accent/70 px-2.5 py-1 rounded shadow-lg text-[11px] font-mono-tech"
        >
          <span className="text-accent-ink font-semibold whitespace-nowrap">
            FIO {selectedWire.from.pinId}→{selectedWire.to.pinId}
          </span>
          <span className="text-ink-2 hidden 2xl:inline">
            Arraste nós azuis ou pontos verdes (+) · Botão direito remove dobra
          </span>
          <div className="flex items-center gap-1 pl-1 border-l border-line">
            {WIRE_QUICK_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => useLabStore.getState().updateWireColor(selectedWire.id, hex)}
                className={`w-3 h-3 rounded-full border ${
                  selectedWire.color === hex ? 'border-white scale-110' : 'border-line'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
          {selectedWire.waypoints && selectedWire.waypoints.length > 0 && (
            <button
              type="button"
              onClick={() => useLabStore.getState().clearWireWaypoints(selectedWire.id)}
              className="px-1.5 py-0.5 rounded bg-raised hover:bg-raised text-ink"
            >
              Limpar Dobras
            </button>
          )}
          <button
            type="button"
            onClick={() => useLabStore.getState().removeWire(selectedWire.id)}
            className="px-1.5 py-0.5 rounded bg-danger/20 hover:bg-danger/35 text-danger-ink"
          >
            Excluir
          </button>
        </div>
      )}

      {/* Ultra-compact non-obstructive floating pin pill */}
      {hoveredPin && (
        <div
          className={`pointer-events-none fixed z-50 bg-canvas/90 backdrop-blur-sm border px-2 py-1 rounded shadow-lg text-[11px] max-w-[260px] ${
            hoveredPin.ercPreview?.severity === 'CRITICAL'
              ? 'border-danger'
              : hoveredPin.ercPreview?.severity === 'WARNING'
                ? 'border-warn'
                : 'border-accent/60'
          }`}
          style={{
            left: Math.min(window.innerWidth - 270, hoveredPin.screenX + 16),
            top: Math.min(window.innerHeight - 80, hoveredPin.screenY + 14),
          }}
        >
          <div className="font-mono-tech flex items-center gap-1.5 whitespace-nowrap">
            <span className="font-semibold text-accent-ink">{hoveredPin.pinName}</span>
            <span className="text-ink-3">·</span>
            <span className="text-ink">{hoveredPin.voltageLabel}</span>
            {hoveredPin.breadboardGroupLabel && (
              <>
                <span className="text-ink-3">·</span>
                <span className="text-ok-ink">{hoveredPin.breadboardGroupLabel}</span>
              </>
            )}
            {hoveredPin.netId && (
              <>
                <span className="text-ink-3">·</span>
                <span className="text-ink-2">{hoveredPin.netId}</span>
              </>
            )}
          </div>
          {hoveredPin.ercPreview && (
            <div
              className={`mt-1 px-1.5 py-0.5 rounded text-[11px] font-semibold leading-snug ${
                hoveredPin.ercPreview.severity === 'CRITICAL'
                  ? 'bg-danger/20 text-danger-ink border border-danger/50'
                  : 'bg-warn/20 text-warn-ink border border-warn/50'
              }`}
            >
              ⚠ ERC ({hoveredPin.ercPreview.severity}): {hoveredPin.ercPreview.title}
            </div>
          )}
        </div>
      )}

      {/* Non-obstructive docked didactic strip at bottom-left (never covers the assembly!) */}
      {(hoveredPart || hoveredPin?.reservedReason) && (
        <div
          data-testid="didactic-hover-bar"
          className="pointer-events-none absolute bottom-2.5 left-3 right-3 max-w-[780px] bg-panel/90 backdrop-blur-sm border border-line px-2.5 py-1 rounded text-[12px] flex items-center gap-2 truncate"
        >
          {hoveredPin?.reservedReason ? (
            <>
              <span className="font-mono-tech text-[11px] px-1.5 py-0.5 rounded bg-warn/20 text-warn-ink shrink-0">
                AVISO PINO
              </span>
              <span className="text-ink truncate">{hoveredPin.reservedReason}</span>
            </>
          ) : (
            hoveredPart && (
              <>
                <span className="font-mono-tech font-semibold text-accent-ink shrink-0">
                  {hoveredPart.shortName}
                </span>
                <span className="font-mono-tech text-[11px] text-ok-ink shrink-0">
                  {hoveredPart.summary}
                </span>
                <span className="text-ink-3 shrink-0">—</span>
                <span className="text-ink truncate">{hoveredPart.tip}</span>
              </>
            )
          )}
        </div>
      )}
    </div>
  );
}
