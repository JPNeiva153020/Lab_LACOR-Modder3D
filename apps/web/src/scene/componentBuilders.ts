import * as THREE from 'three';
import type { CircuitPartInstance, ComponentManifest } from '@lacor/schema';
import { getResistorColorBands } from '@lacor/catalog';
import type { LedEvalState, PartAlertKind } from '@lacor/circuit-core';
import {
  getArduinoUnoSilkscreen,
  getBreadboardTexture,
  getHeltecOledTexture,
  getHeltecSilkscreen,
  getSht31Silkscreen,
} from './silkscreen.js';

export interface BuildPartOptions {
  part: CircuitPartInstance;
  manifest: ComponentManifest;
  selected: boolean;
  alert: PartAlertKind;
  ledState?: LedEvalState;
  viewMode: '2d' | '3d';
  baseYOffsetMm?: number;
}

const METAL_MAT = new THREE.MeshStandardMaterial({
  color: '#cbd5e1',
  metalness: 0.88,
  roughness: 0.24,
});

const GOLD_MAT = new THREE.MeshStandardMaterial({
  color: '#d4af37',
  metalness: 0.9,
  roughness: 0.22,
});

const BLACK_PLASTIC_MAT = new THREE.MeshStandardMaterial({
  color: '#1b1f26',
  metalness: 0.08,
  roughness: 0.65,
});

const DARK_CHIP_MAT = new THREE.MeshStandardMaterial({
  color: '#15181e',
  metalness: 0.15,
  roughness: 0.45,
});

const LED_HEX: Record<string, string> = {
  red: '#ef4444',
  green: '#22c55e',
  blue: '#3b82f6',
  yellow: '#eab308',
};

function addPinHitboxes(
  group: THREE.Group,
  part: CircuitPartInstance,
  manifest: ComponentManifest,
  showVisualDots: boolean,
): void {
  // For breadboard (400 pins), use a single InstancedMesh for the socket holes
  if (manifest.id === 'base.breadboard.400') {
    const holeGeo = new THREE.BoxGeometry(1.15, 0.4, 1.15);
    const holeMat = new THREE.MeshStandardMaterial({
      color: '#1f2937',
      roughness: 0.9,
      metalness: 0.1,
    });
    const inst = new THREE.InstancedMesh(holeGeo, holeMat, manifest.pins.length);
    const dummy = new THREE.Object3D();
    manifest.pins.forEach((pin, idx) => {
      dummy.position.set(pin.posMm[0], pin.posMm[1], pin.posMm[2]);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    inst.userData = { kind: 'part_body', partId: part.instanceId };
    group.add(inst);
    return;
  }

  const pinGeo = new THREE.CylinderGeometry(0.62, 0.62, 1.4, 10);
  const hitGeo = new THREE.SphereGeometry(1.15, 10, 10);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });

  for (const pin of manifest.pins) {
    const isPower = pin.type === 'power';
    const isGnd = pin.type === 'ground';
    const dotMat = showVisualDots
      ? new THREE.MeshStandardMaterial({
          color: isPower ? '#ef4444' : isGnd ? '#334155' : '#e2b74a',
          metalness: 0.75,
          roughness: 0.3,
        })
      : GOLD_MAT;

    const pinMesh = new THREE.Mesh(pinGeo, dotMat);
    pinMesh.position.set(pin.posMm[0], pin.posMm[1], pin.posMm[2]);
    pinMesh.userData = {
      kind: 'pin',
      partId: part.instanceId,
      pinId: pin.id,
    };
    group.add(pinMesh);

    const hit = new THREE.Mesh(hitGeo, hitMat);
    hit.position.set(pin.posMm[0], pin.posMm[1] + 0.3, pin.posMm[2]);
    hit.userData = {
      kind: 'pin',
      partId: part.instanceId,
      pinId: pin.id,
    };
    group.add(hit);
  }
}

function buildArduinoUno(group: THREE.Group, part: CircuitPartInstance): void {
  const w = 68.6;
  const d = 53.4;
  const pcbH = 1.6;

  // Main PCB with high-res silkscreen
  const sideMat = new THREE.MeshStandardMaterial({ color: '#094552', roughness: 0.6 });
  const topMat = new THREE.MeshStandardMaterial({
    map: getArduinoUnoSilkscreen(),
    roughness: 0.42,
    metalness: 0.08,
  });
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(w, pcbH, d), [
    sideMat,
    sideMat,
    topMat,
    sideMat,
    sideMat,
    sideMat,
  ]);
  pcb.position.y = pcbH / 2;
  pcb.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(pcb);

  // USB-B metallic port (left-top)
  const usb = new THREE.Mesh(new THREE.BoxGeometry(16.0, 10.8, 12.0), METAL_MAT);
  usb.position.set(-w / 2 + 5.0, pcbH + 5.4, -13.0);
  group.add(usb);

  // DC Barrel Jack (left-bottom)
  const barrel = new THREE.Mesh(new THREE.BoxGeometry(14.0, 10.6, 9.0), BLACK_PLASTIC_MAT);
  barrel.position.set(-w / 2 + 6.0, pcbH + 5.3, 18.0);
  group.add(barrel);

  // ATmega328P DIP-28 chip + socket
  const chip = new THREE.Mesh(new THREE.BoxGeometry(35.0, 3.8, 8.2), DARK_CHIP_MAT);
  chip.position.set(10.0, pcbH + 2.4, 8.0);
  group.add(chip);

  // 16 MHz metallic crystal oscillator
  const xtal = new THREE.Mesh(new THREE.BoxGeometry(10.5, 3.2, 4.2), METAL_MAT);
  xtal.position.set(-16.5, pcbH + 1.6, -4.5);
  group.add(xtal);

  // Red tactile RESET button
  const resetBase = new THREE.Mesh(new THREE.BoxGeometry(6.0, 2.0, 6.0), METAL_MAT);
  resetBase.position.set(-25.5, pcbH + 1.0, -21.0);
  group.add(resetBase);
  const resetCap = new THREE.Mesh(
    new THREE.CylinderGeometry(1.8, 1.8, 1.4, 12),
    new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.4 }),
  );
  resetCap.position.set(-25.5, pcbH + 2.5, -21.0);
  group.add(resetCap);

  // Female pin header plastic housings
  const topHeader1 = new THREE.Mesh(new THREE.BoxGeometry(18.5, 8.5, 2.6), BLACK_PLASTIC_MAT);
  topHeader1.position.set(-5.08, pcbH + 4.25, -24.16);
  group.add(topHeader1);

  const topHeader2 = new THREE.Mesh(new THREE.BoxGeometry(16.0, 8.5, 2.6), BLACK_PLASTIC_MAT);
  topHeader2.position.set(12.7, pcbH + 4.25, -24.16);
  group.add(topHeader2);

  const botPowerHeader = new THREE.Mesh(new THREE.BoxGeometry(18.5, 8.5, 2.6), BLACK_PLASTIC_MAT);
  botPowerHeader.position.set(-2.54, pcbH + 4.25, 24.16);
  group.add(botPowerHeader);

  const botAnalogHeader = new THREE.Mesh(new THREE.BoxGeometry(16.0, 8.5, 2.6), BLACK_PLASTIC_MAT);
  botAnalogHeader.position.set(16.51, pcbH + 4.25, 24.16);
  group.add(botAnalogHeader);

  // Onboard ON (green) & L (amber) SMD LEDs
  const onLed = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 1.0, 1.2),
    new THREE.MeshStandardMaterial({
      color: '#22c55e',
      emissive: '#22c55e',
      emissiveIntensity: 1.6,
    }),
  );
  onLed.position.set(20.0, pcbH + 0.5, -8.5);
  group.add(onLed);

  const lLed = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 1.0, 1.2),
    new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#f59e0b',
      emissiveIntensity: 0.4,
    }),
  );
  lLed.position.set(-10.0, pcbH + 0.5, -13.5);
  lLed.userData = { dynamicRole: 'uno_led_l', partId: part.instanceId };
  group.add(lLed);
}

function buildHeltecV3(group: THREE.Group, part: CircuitPartInstance): void {
  const w = 50.2;
  const d = 25.5;
  const pcbH = 1.6;

  const sideMat = new THREE.MeshStandardMaterial({ color: '#14171d', roughness: 0.65 });
  const topMat = new THREE.MeshStandardMaterial({
    map: getHeltecSilkscreen(),
    roughness: 0.48,
    metalness: 0.1,
  });
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(w, pcbH, d), [
    sideMat,
    sideMat,
    topMat,
    sideMat,
    sideMat,
    sideMat,
  ]);
  pcb.position.y = pcbH / 2;
  pcb.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(pcb);

  // USB-C port (left edge)
  const usbc = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.2, 9.0), METAL_MAT);
  usbc.position.set(-w / 2 + 2.8, pcbH + 1.6, 0);
  group.add(usbc);

  // OLED 0.96" display assembly mounted on center-right
  const oledFrame = new THREE.Mesh(new THREE.BoxGeometry(26.0, 4.4, 15.0), BLACK_PLASTIC_MAT);
  oledFrame.position.set(2.0, pcbH + 2.2, 0);
  group.add(oledFrame);

  const oledText = String(part.attrs.oledText ?? 'LACOR MNR v3');
  const oledScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(23.2, 12.2),
    new THREE.MeshStandardMaterial({
      map: getHeltecOledTexture(oledText),
      emissive: '#38bdf8',
      emissiveMap: getHeltecOledTexture(oledText),
      emissiveIntensity: 0.9,
      roughness: 0.15,
    }),
  );
  oledScreen.rotation.x = -Math.PI / 2;
  oledScreen.position.set(2.0, pcbH + 4.46, 0);
  group.add(oledScreen);

  // U.FL golden LoRa antenna connector (right edge)
  const ufl = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 1.4, 12), GOLD_MAT);
  ufl.position.set(w / 2 - 4.0, pcbH + 0.7, 0);
  group.add(ufl);
}

function buildBreadboard(group: THREE.Group, part: CircuitPartInstance): void {
  const w = 82.0;
  const d = 55.0;
  const h = 8.4;

  const sideMat = new THREE.MeshStandardMaterial({ color: '#d4d8df', roughness: 0.6 });
  const topMat = new THREE.MeshStandardMaterial({
    map: getBreadboardTexture(),
    roughness: 0.52,
    metalness: 0.04,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [
    sideMat,
    sideMat,
    topMat,
    sideMat,
    sideMat,
    sideMat,
  ]);
  body.position.y = h / 2;
  body.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(body);
}

function buildLed5mm(
  group: THREE.Group,
  part: CircuitPartInstance,
  ledState?: LedEvalState,
): void {
  const colorKey = String(part.attrs.color ?? 'red');
  const baseHex = LED_HEX[colorKey] ?? LED_HEX.red;
  const brightness = ledState?.brightness ?? 0.25;
  const burning = ledState?.burning ?? false;

  // Two metallic legs
  const legA = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 6.0, 8), METAL_MAT);
  legA.position.set(-1.27, 3.0, 0);
  group.add(legA);

  const legC = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 5.2, 8), METAL_MAT);
  legC.position.set(1.27, 2.6, 0);
  group.add(legC);

  const domeMat = new THREE.MeshStandardMaterial({
    color: burning ? '#ff2222' : baseHex,
    emissive: burning ? '#ff1111' : baseHex,
    emissiveIntensity: burning ? 2.6 : 0.2 + brightness * 1.9,
    roughness: 0.18,
    metalness: 0.05,
    transparent: true,
    opacity: 0.9,
  });

  // Rim + body + dome
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 1.0, 20), domeMat);
  rim.position.y = 6.2;
  rim.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(rim);

  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 5.2, 20), domeMat);
  cyl.position.y = 9.2;
  cyl.userData = {
    kind: 'part_body',
    partId: part.instanceId,
    dynamicRole: 'led_body',
    baseBrightness: brightness,
    burning,
  };
  group.add(cyl);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(2.5, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    domeMat,
  );
  dome.position.y = 11.8;
  dome.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(dome);

  // Overcurrent / burn warning halo
  if (burning) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 5.6, 24),
      new THREE.MeshBasicMaterial({
        color: '#ef4444',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 15.2;
    group.add(ring);
  }
}

function buildResistor(group: THREE.Group, part: CircuitPartInstance): void {
  const ohms = Number(part.attrs.resistanceOhms ?? 220);
  const bands = getResistorColorBands(ohms);

  // Bent axial leads
  const leadL = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 4.0, 8), METAL_MAT);
  leadL.position.set(-5.08, 2.0, 0);
  group.add(leadL);

  const leadR = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 4.0, 8), METAL_MAT);
  leadR.position.set(5.08, 2.0, 0);
  group.add(leadR);

  const leadTop = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 10.16, 8), METAL_MAT);
  leadTop.rotation.z = Math.PI / 2;
  leadTop.position.set(0, 3.8, 0);
  group.add(leadTop);

  // Ceramic body (tan/beige with rounded ends)
  const bodyMat = new THREE.MeshStandardMaterial({
    color: '#d9c39e',
    roughness: 0.42,
    metalness: 0.05,
  });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 6.4, 18), bodyMat);
  body.rotation.z = Math.PI / 2;
  body.position.set(0, 3.8, 0);
  body.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(body);

  // 4 dynamic color bands
  const bandPositions = [-2.1, -0.8, 0.5, 2.0];
  bands.forEach((band, idx) => {
    const bandMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.34, 1.34, 0.65, 18),
      new THREE.MeshStandardMaterial({
        color: band.hex,
        roughness: 0.35,
        metalness: idx === 3 ? 0.65 : 0.08,
      }),
    );
    bandMesh.rotation.z = Math.PI / 2;
    bandMesh.position.set(bandPositions[idx], 3.8, 0);
    group.add(bandMesh);
  });
}

function buildSht31(group: THREE.Group, part: CircuitPartInstance): void {
  const w = 18.0;
  const d = 13.0;
  const pcbH = 1.6;

  const sideMat = new THREE.MeshStandardMaterial({ color: '#451d55', roughness: 0.55 });
  const topMat = new THREE.MeshStandardMaterial({
    map: getSht31Silkscreen(),
    roughness: 0.4,
    metalness: 0.08,
  });
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(w, pcbH, d), [
    sideMat,
    sideMat,
    topMat,
    sideMat,
    sideMat,
    sideMat,
  ]);
  pcb.position.y = pcbH / 2;
  pcb.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(pcb);

  // Sensirion SMD white sensor package with membrane window
  const sensorPkg = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.9, 2.8),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 }),
  );
  sensorPkg.position.set(0, pcbH + 0.45, -1.0);
  group.add(sensorPkg);

  const membrane = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.75, 0.15, 12),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.6 }),
  );
  membrane.position.set(0, pcbH + 0.92, -1.0);
  group.add(membrane);
}

function buildServoMg995(group: THREE.Group, part: CircuitPartInstance): void {
  const angleDeg = Number(part.attrs.angleDeg ?? 90);

  // Main black housing
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(40.7, 36.0, 19.7), BLACK_PLASTIC_MAT);
  mainBody.position.y = 18.0;
  mainBody.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(mainBody);

  // Mounting flanges (left & right ears with 4 screw holes)
  const flange = new THREE.Mesh(new THREE.BoxGeometry(54.0, 2.5, 19.7), BLACK_PLASTIC_MAT);
  flange.position.y = 27.5;
  group.add(flange);

  // Top gearbox cap
  const topCap = new THREE.Mesh(
    new THREE.BoxGeometry(40.7, 4.0, 19.7),
    new THREE.MeshStandardMaterial({ color: '#242933', roughness: 0.5, metalness: 0.15 }),
  );
  topCap.position.y = 38.0;
  group.add(topCap);

  // Output brass spline shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.0, 4.0, 16), GOLD_MAT);
  shaft.position.set(10.0, 41.5, 0);
  group.add(shaft);

  // Articulated white servo horn rotating dynamically to angleDeg
  const hornPivot = new THREE.Group();
  hornPivot.position.set(10.0, 43.2, 0);
  hornPivot.rotation.y = THREE.MathUtils.degToRad(angleDeg - 90);
  hornPivot.userData = { dynamicRole: 'servo_horn', partId: part.instanceId };

  const hornMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.35 });
  const hornHub = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 2.2, 16), hornMat);
  hornPivot.add(hornHub);

  const hornArm = new THREE.Mesh(new THREE.BoxGeometry(22.0, 1.8, 5.2), hornMat);
  hornArm.position.set(9.0, 0, 0);
  hornPivot.add(hornArm);

  const hornScrew = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 2.6, 10), METAL_MAT);
  hornPivot.add(hornScrew);

  group.add(hornPivot);
}

export function buildComponentMesh(opts: BuildPartOptions): THREE.Group {
  const { part, manifest, selected, alert, ledState, viewMode, baseYOffsetMm = 0 } = opts;
  const group = new THREE.Group();
  group.name = `part:${part.instanceId}`;
  group.position.set(part.positionMm[0], baseYOffsetMm, part.positionMm[1]);
  group.rotation.y = THREE.MathUtils.degToRad(-part.rotationDeg);

  switch (manifest.id) {
    case 'board.arduino.uno':
      buildArduinoUno(group, part);
      break;
    case 'board.heltec.lora32_v3':
      buildHeltecV3(group, part);
      break;
    case 'base.breadboard.400':
      buildBreadboard(group, part);
      break;
    case 'indicator.led.5mm':
      buildLed5mm(group, part, ledState);
      break;
    case 'passive.resistor.tht':
      buildResistor(group, part);
      break;
    case 'sensor.sht31':
      buildSht31(group, part);
      break;
    case 'actuator.servo.mg995':
      buildServoMg995(group, part);
      break;
    default: {
      const fallback = new THREE.Mesh(
        new THREE.BoxGeometry(
          manifest.physical.dimensionsMm.width,
          manifest.physical.dimensionsMm.height,
          manifest.physical.dimensionsMm.depth,
        ),
        BLACK_PLASTIC_MAT,
      );
      fallback.position.y = manifest.physical.dimensionsMm.height / 2;
      group.add(fallback);
    }
  }

  addPinHitboxes(group, part, manifest, viewMode === '2d');

  // Selection or ERC alert outline frame on the workbench plane
  const { width, depth } = manifest.physical.dimensionsMm;
  if (selected || alert !== 'none') {
    const pad = 2.4;
    const outlineColor =
      alert === 'burn' || alert === 'critical'
        ? '#ef4444'
        : alert === 'warning'
          ? '#f59e0b'
          : '#38bdf8';

    const hw = width / 2 + pad;
    const hd = depth / 2 + pad;
    const pts = [
      new THREE.Vector3(-hw, 0.25, -hd),
      new THREE.Vector3(hw, 0.25, -hd),
      new THREE.Vector3(hw, 0.25, hd),
      new THREE.Vector3(-hw, 0.25, hd),
      new THREE.Vector3(-hw, 0.25, -hd),
    ];
    const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const line = new THREE.Line(
      lineGeo,
      new THREE.LineBasicMaterial({ color: outlineColor }),
    );
    group.add(line);
  }

  return group;
}

export function getPartBaseYOffset(
  part: CircuitPartInstance,
  allParts: CircuitPartInstance[],
): number {
  if (part.componentId !== 'passive.resistor.tht' && part.componentId !== 'indicator.led.5mm') {
    return 0;
  }
  const [px, pz] = part.positionMm;
  for (const other of allParts) {
    if (other.componentId !== 'base.breadboard.400') continue;
    const [bx, bz] = other.positionMm;
    if (Math.abs(px - bx) <= 41 && Math.abs(pz - bz) <= 27.5) {
      return 8.4; // Mounted on top surface of the 400-pt breadboard
    }
  }
  return 0;
}

export function getPinWorldPosition(
  part: CircuitPartInstance,
  manifest: ComponentManifest,
  pinId: string,
  baseYOffsetMm = 0,
): THREE.Vector3 | null {
  const pin = manifest.pins.find((p) => p.id === pinId);
  if (!pin) return null;

  const local = new THREE.Vector3(pin.posMm[0], pin.posMm[1], pin.posMm[2]);
  const rad = THREE.MathUtils.degToRad(-part.rotationDeg);
  local.applyAxisAngle(new THREE.Vector3(0, 1, 0), rad);
  local.x += part.positionMm[0];
  local.y += baseYOffsetMm;
  local.z += part.positionMm[1];
  return local;
}
