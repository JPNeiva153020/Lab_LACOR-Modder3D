import * as THREE from 'three';
import type { CircuitPartInstance, ComponentManifest, PinSpec } from '@lacor/schema';
import { CATALOG_BY_ID, LEADED_PARTS, getResistorColorBands, isCustomPart } from '@lacor/catalog';
import type { LedEvalState, PartAlertKind } from '@lacor/circuit-core';
import {
  getArduinoUnoSilkscreen,
  getBadgeTexture,
  getBreadboardTexture,
  getBuzzerTopTexture,
  getDipChipTexture,
  getEspShieldTexture,
  getFr4MicroBumpTexture,
  getHcsr04Silkscreen,
  getHeltecOledTexture,
  getHeltecSilkscreen,
  getL298nSilkscreen,
  getLed2dTechnicalTexture,
  getLevelShifterSilkscreen,
  getMattePlasticGrainTexture,
  getMg995LabelTexture,
  getMg995Top2dTexture,
  getOledSsd1306Texture,
  getSht31Silkscreen,
} from './silkscreen.js';
import { addDeviceScreen } from './deviceScreens.js';
import { buildMorePart, hasLook } from './morePartsBuilder.js';
import {
  applyPlanarTopUVs,
  can,
  cyl,
  knurled,
  pcbPlate,
  propellerBlade,
  rbox,
  spring,
  tire,
} from './partShapes.js';

export interface BuildPartOptions {
  part: CircuitPartInstance;
  manifest: ComponentManifest;
  selected: boolean;
  alert: PartAlertKind;
  ledState?: LedEvalState;
  viewMode: '2d' | '3d';
  baseYOffsetMm?: number;
}

// Calibrated PBR Materials (respond richly to RoomEnvironment IBL)
const STEEL_MAT = new THREE.MeshStandardMaterial({
  color: '#dce3ec',
  metalness: 0.92,
  roughness: 0.2,
});

const BRUSHED_ALUM_MAT = new THREE.MeshStandardMaterial({
  color: '#d1d8e0',
  metalness: 0.88,
  roughness: 0.28,
});

const GOLD_MAT = new THREE.MeshStandardMaterial({
  color: '#e5be4d',
  metalness: 0.94,
  roughness: 0.18,
});

const COPPER_MAT = new THREE.MeshStandardMaterial({
  color: '#d97843',
  metalness: 0.92,
  roughness: 0.22,
});

const HEADER_PLASTIC_MAT = new THREE.MeshStandardMaterial({
  color: '#20252d',
  metalness: 0.06,
  roughness: 0.56,
});

const SOCKET_CAVITY_MAT = new THREE.MeshStandardMaterial({
  color: '#090b0e',
  metalness: 0.1,
  roughness: 0.9,
});

const DARK_IC_MAT = new THREE.MeshStandardMaterial({
  color: '#1b1f26',
  metalness: 0.12,
  roughness: 0.42,
});

const SERVO_BODY_MAT = new THREE.MeshStandardMaterial({
  color: '#2d3440',
  metalness: 0.14,
  roughness: 0.44,
});

const SERVO_CAP_MAT = new THREE.MeshStandardMaterial({
  color: '#373f4e',
  metalness: 0.16,
  roughness: 0.38,
});

const SOLDER_MAT = new THREE.MeshStandardMaterial({
  color: '#cfd8e3',
  metalness: 0.9,
  roughness: 0.25,
});

/** Placas pequenas com barra de pinos macho. */
const SMALL_MODULES = new Set(['sensor.light.ky018', 'sensor.pir.hcsr501', 'sensor.ir.fc51', 'input.joystick.ky023', 'sensor.camera.serial']);

const LED_CRYSTAL_HEX: Record<string, string> = {
  red: '#dc2626',
  green: '#16a34a',
  blue: '#2563eb',
  white: '#dfe7ee',
  yellow: '#eab308',
};

const LED_EMISSIVE_HEX: Record<string, string> = {
  red: '#ff1e1e',
  green: '#22ff55',
  blue: '#3b82f6',
  white: '#f4f8ff',
  yellow: '#facc15',
};

function addPinHitboxes(
  group: THREE.Group,
  part: CircuitPartInstance,
  manifest: ComponentManifest,
  viewMode: '2d' | '3d',
): void {
  // Breadboard 400: crisp proportional 0.86 mm sockets via InstancedMesh
  if (manifest.id === 'base.breadboard.400') {
    const holeGeo = new THREE.BoxGeometry(0.86, 0.3, 0.86);
    const holeMat = new THREE.MeshStandardMaterial({
      color: '#252c36',
      roughness: 0.88,
      metalness: 0.1,
    });
    const inst = new THREE.InstancedMesh(holeGeo, holeMat, manifest.pins.length);
    const dummy = new THREE.Object3D();
    manifest.pins.forEach((pin, idx) => {
      dummy.position.set(pin.posMm[0], pin.posMm[1] - 0.12, pin.posMm[2]);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    inst.userData = { kind: 'part_body', partId: part.instanceId };
    group.add(inst);
    return;
  }

  const isUno = manifest.id === 'board.arduino.uno';
  const hitGeo = new THREE.SphereGeometry(1.15, 10, 10);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const cavityGeo = new THREE.BoxGeometry(1.15, 0.4, 1.15);
  const malePinGeo = new THREE.CylinderGeometry(0.38, 0.38, 3.6, 8);
  const solderConeGeo = new THREE.CylinderGeometry(0.45, 0.85, 0.65, 10);
  const dot2dGeo = new THREE.CylinderGeometry(0.76, 0.76, 0.5, 12);
  const dotRingGeo = new THREE.RingGeometry(0.76, 1.02, 14);
  dotRingGeo.rotateX(-Math.PI / 2);

  const get2dPinColor = (pin: PinSpec): string => {
    if (pin.reservedReason) return '#f59e0b';
    if (pin.type === 'power') return '#ef4444';
    if (pin.type === 'ground') return '#64748b';
    if (pin.type === 'i2c_sda' || pin.type === 'i2c_scl') return '#22c55e';
    if (pin.type === 'pwm') return '#38bdf8';
    return '#facc15';
  };

  for (const pin of manifest.pins) {
    if (isUno) {
      // Authentic female socket cavity on top of black header
      const cavity = new THREE.Mesh(cavityGeo, SOCKET_CAVITY_MAT);
      cavity.position.set(pin.posMm[0], pin.posMm[1], pin.posMm[2]);
      cavity.userData = { kind: 'pin', partId: part.instanceId, pinId: pin.id };
      group.add(cavity);
    } else if (
      manifest.id === 'board.heltec.lora32_v3' ||
      manifest.id === 'sensor.sht31' ||
      manifest.id === 'display.oled.ssd1306' ||
      manifest.id === 'sensor.hcsr04' ||
      manifest.id === 'sensor.color.tcs3200' ||
      SMALL_MODULES.has(manifest.id) ||
      isCustomPart(manifest.id) ||
      (hasLook(manifest.id) && !LEADED_PARTS.has(manifest.id)) ||
      manifest.id === 'module.level_shifter.4ch'
    ) {
      // Male gold header pin + silver solder fillet cone
      const mPin = new THREE.Mesh(malePinGeo, GOLD_MAT);
      mPin.position.set(pin.posMm[0], pin.posMm[1] + 0.6, pin.posMm[2]);
      mPin.userData = { kind: 'pin', partId: part.instanceId, pinId: pin.id };
      group.add(mPin);

      const solder = new THREE.Mesh(solderConeGeo, SOLDER_MAT);
      solder.position.set(pin.posMm[0], isCustomPart(manifest.id) ? pin.posMm[1] - 0.8 : 1.9, pin.posMm[2]);
      group.add(solder);
    }

    if (
      viewMode === '2d' &&
      (isUno ||
        manifest.id === 'board.heltec.lora32_v3' ||
        manifest.id === 'sensor.sht31' ||
        manifest.id === 'actuator.servo.mg995' ||
        manifest.id === 'display.oled.ssd1306' ||
        manifest.id === 'sensor.hcsr04' ||
        manifest.id === 'sensor.color.tcs3200' ||
        SMALL_MODULES.has(manifest.id) ||
        isCustomPart(manifest.id) ||
        hasLook(manifest.id) ||
        manifest.id === 'input.potentiometer.10k' ||
        manifest.id === 'driver.l298n' ||
        manifest.id === 'actuator.motor.tt' ||
        manifest.id === 'power.battery.4xaa' ||
        manifest.id === 'module.level_shifter.4ch')
    ) {
      const padY =
        manifest.id === 'actuator.servo.mg995' ? 46.2 : pin.posMm[1] + 2.4;
      const dot = new THREE.Mesh(
        dot2dGeo,
        new THREE.MeshBasicMaterial({ color: get2dPinColor(pin) }),
      );
      dot.position.set(pin.posMm[0], padY, pin.posMm[2]);
      dot.userData = { kind: 'pin', partId: part.instanceId, pinId: pin.id };
      group.add(dot);

      const ring = new THREE.Mesh(
        dotRingGeo,
        new THREE.MeshBasicMaterial({ color: '#e2e8f0', side: THREE.DoubleSide }),
      );
      ring.position.set(pin.posMm[0], padY + 0.28, pin.posMm[2]);
      group.add(ring);
    }

    const hit = new THREE.Mesh(hitGeo, hitMat);
    const hitY =
      viewMode === '2d' && manifest.id === 'actuator.servo.mg995'
        ? 46.4
        : pin.posMm[1] + (viewMode === '2d' ? 2.4 : 0.3);
    hit.position.set(pin.posMm[0], hitY, pin.posMm[2]);
    hit.userData = { kind: 'pin', partId: part.instanceId, pinId: pin.id };
    group.add(hit);
  }
}

function buildArduinoUno(group: THREE.Group, part: CircuitPartInstance): void {
  const w = 68.6;
  const d = 53.4;
  const pcbH = 1.6;

  // Authentic asymmetric Arduino Uno R3 outline with right-edge notches & real M3 holes
  const shape = new THREE.Shape();
  const hw = w / 2;
  const hd = d / 2;
  // In Shape coordinates, Y maps to -Z after rotateX(-PI/2)
  shape.moveTo(-hw, -hd);
  shape.lineTo(hw - 2.6, -hd);
  shape.lineTo(hw, -hd + 2.6);
  shape.lineTo(hw, hd - 16.0);
  shape.lineTo(hw - 2.6, hd - 13.4);
  shape.lineTo(hw - 2.6, hd - 2.6);
  shape.lineTo(hw - 5.2, hd);
  shape.lineTo(-hw, hd);
  shape.closePath();

  const mountHolesMm: Array<[number, number]> = [
    [-20.3, -24.1],
    [31.7, -19.0],
    [31.7, 8.9],
    [-19.0, 24.1],
  ];
  for (const [hx, hz] of mountHolesMm) {
    const hole = new THREE.Path();
    hole.absarc(hx, -hz, 1.6, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }

  const pcbGeo = new THREE.ExtrudeGeometry(shape, {
    depth: pcbH,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.14,
    bevelSegments: 2,
  });
  pcbGeo.rotateX(-Math.PI / 2);
  applyPlanarTopUVs(pcbGeo, w, d);

  const pcbTopMat = new THREE.MeshStandardMaterial({
    map: getArduinoUnoSilkscreen(),
    bumpMap: getFr4MicroBumpTexture(),
    bumpScale: 0.08,
    roughness: 0.36,
    metalness: 0.1,
  });
  const pcbEdgeMat = new THREE.MeshStandardMaterial({
    color: '#0a4854',
    roughness: 0.6,
  });
  const pcb = new THREE.Mesh(pcbGeo, [pcbTopMat, pcbEdgeMat]);
  pcb.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(pcb);

  // Plated gold mounting rings around real holes
  const ringGeo = new THREE.RingGeometry(1.65, 2.55, 20);
  ringGeo.rotateX(-Math.PI / 2);
  for (const [hx, hz] of mountHolesMm) {
    const ring = new THREE.Mesh(ringGeo, GOLD_MAT);
    ring.position.set(hx, pcbH + 0.17, hz);
    group.add(ring);
  }

  // Realistic USB-B metallic port (hollow front opening + white tongue)
  const usbGroup = new THREE.Group();
  usbGroup.position.set(-hw + 5.2, pcbH, -13.0);
  const usbShell = new THREE.Mesh(rbox(16.2, 10.8, 12.0), STEEL_MAT);
  usbShell.position.y = 5.4;
  usbGroup.add(usbShell);
  const usbCavity = new THREE.Mesh(rbox(0.8, 7.6, 8.4), SOCKET_CAVITY_MAT);
  usbCavity.position.set(-7.85, 5.4, 0);
  usbGroup.add(usbCavity);
  const usbTongue = new THREE.Mesh(
    rbox(1.2, 2.4, 5.6),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.4 }),
  );
  usbTongue.position.set(-7.5, 5.4, 0);
  usbGroup.add(usbTongue);
  group.add(usbGroup);

  // Realistic DC Barrel Jack P4 (hollow cylinder + metallic center pin)
  const dcGroup = new THREE.Group();
  dcGroup.position.set(-hw + 6.4, pcbH, 18.0);
  const dcBody = new THREE.Mesh(rbox(14.2, 10.8, 9.0), HEADER_PLASTIC_MAT);
  dcBody.position.y = 5.4;
  dcGroup.add(dcBody);
  const dcHole = new THREE.Mesh(
    cyl(3.1, 3.1, 1.0, 18),
    SOCKET_CAVITY_MAT,
  );
  dcHole.rotation.z = Math.PI / 2;
  dcHole.position.set(-6.8, 5.6, 0);
  dcGroup.add(dcHole);
  const dcPin = new THREE.Mesh(cyl(0.95, 0.95, 2.4, 12), STEEL_MAT);
  dcPin.rotation.z = Math.PI / 2;
  dcPin.position.set(-6.2, 5.6, 0);
  dcGroup.add(dcPin);
  group.add(dcGroup);

  // 2 Silver SMD Electrolytic Capacitors (Ø 6.3 mm) with black polarity cap
  const capPositions: Array<[number, number]> = [
    [-16.2, 9.5],
    [-9.2, 9.5],
  ];
  for (const [cx, cz] of capPositions) {
    const base = new THREE.Mesh(rbox(6.6, 0.7, 6.6), HEADER_PLASTIC_MAT);
    base.position.set(cx, pcbH + 0.35, cz);
    group.add(base);
    const can = new THREE.Mesh(cyl(3.05, 3.05, 5.2, 22), BRUSHED_ALUM_MAT);
    can.position.set(cx, pcbH + 3.2, cz);
    group.add(can);
    const pol = new THREE.Mesh(
      new THREE.CylinderGeometry(3.07, 3.07, 0.16, 22, 1, false, 0, Math.PI * 0.75),
      DARK_IC_MAT,
    );
    pol.position.set(cx, pcbH + 5.82, cz);
    group.add(pol);
  }

  // SOT-223 Voltage Regulator (AMS1117) near barrel jack
  const regBody = new THREE.Mesh(rbox(6.4, 1.7, 3.5), DARK_IC_MAT);
  regBody.position.set(-18.5, pcbH + 0.85, 17.5);
  group.add(regBody);
  const regTab = new THREE.Mesh(rbox(3.2, 0.5, 1.8), STEEL_MAT);
  regTab.position.set(-18.5, pcbH + 0.35, 15.1);
  group.add(regTab);

  // ATmega16U2 QFN USB interface chip + 16 MHz oval crystal
  const u2Chip = new THREE.Mesh(rbox(5.0, 1.0, 5.0), DARK_IC_MAT);
  u2Chip.position.set(-15.5, pcbH + 0.5, -13.0);
  u2Chip.rotation.y = Math.PI / 4;
  group.add(u2Chip);

  const xtal = new THREE.Mesh(cyl(2.0, 2.0, 3.0, 16), STEEL_MAT);
  xtal.scale.set(2.4, 1, 1);
  xtal.position.set(-15.5, pcbH + 1.5, -4.5);
  group.add(xtal);

  // ATmega328P DIP-28: socket + laser-etched body + 28 metallic legs via InstancedMesh
  const dipSocket = new THREE.Mesh(rbox(36.0, 2.2, 9.6), HEADER_PLASTIC_MAT);
  dipSocket.position.set(8.5, pcbH + 1.1, 8.2);
  group.add(dipSocket);

  const dipTopMat = new THREE.MeshStandardMaterial({
    map: getDipChipTexture(),
    roughness: 0.45,
    metalness: 0.1,
  });
  const dipChip = new THREE.Mesh(rbox(35.0, 3.2, 7.6), [
    DARK_IC_MAT,
    DARK_IC_MAT,
    dipTopMat,
    DARK_IC_MAT,
    DARK_IC_MAT,
    DARK_IC_MAT,
  ]);
  dipChip.position.set(8.5, pcbH + 3.6, 8.2);
  group.add(dipChip);

  // 28 bent metallic legs (14 top, 14 bottom)
  const legGeo = rbox(0.65, 2.6, 0.9);
  const legsInst = new THREE.InstancedMesh(legGeo, STEEL_MAT, 28);
  const legDummy = new THREE.Object3D();
  for (let i = 0; i < 14; i++) {
    const lx = 8.5 - 16.51 + i * 2.54;
    legDummy.position.set(lx, pcbH + 2.4, 8.2 - 4.15);
    legDummy.updateMatrix();
    legsInst.setMatrixAt(i, legDummy.matrix);
    legDummy.position.set(lx, pcbH + 2.4, 8.2 + 4.15);
    legDummy.updateMatrix();
    legsInst.setMatrixAt(14 + i, legDummy.matrix);
  }
  legsInst.instanceMatrix.needsUpdate = true;
  group.add(legsInst);

  // 2x ICSP 2x3 gold pin headers (right edge & near 16U2)
  const addIcsp = (cx: number, cz: number) => {
    const base = new THREE.Mesh(rbox(5.2, 2.4, 7.6), HEADER_PLASTIC_MAT);
    base.position.set(cx, pcbH + 1.2, cz);
    group.add(base);
    const pGeo = rbox(0.64, 7.2, 0.64);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 2; c++) {
        const pin = new THREE.Mesh(pGeo, GOLD_MAT);
        pin.position.set(cx - 1.27 + c * 2.54, pcbH + 3.6, cz - 2.54 + r * 2.54);
        group.add(pin);
      }
    }
  };
  addIcsp(29.0, 0.0);
  addIcsp(-15.5, -20.5);

  // Tactile RESET button (metallic housing + 4 solder tabs + red cap)
  const rstBase = new THREE.Mesh(rbox(6.0, 2.2, 6.0), STEEL_MAT);
  rstBase.position.set(-25.8, pcbH + 1.1, -21.0);
  group.add(rstBase);
  const rstCap = new THREE.Mesh(
    cyl(1.75, 1.9, 1.6, 18),
    new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.35 }),
  );
  rstCap.position.set(-25.8, pcbH + 2.9, -21.0);
  group.add(rstCap);

  // Female header blocks (clean matte black plastic housings)
  const addHeaderBlock = (x: number, z: number, lenMm: number) => {
    const h = new THREE.Mesh(rbox(lenMm, 8.5, 2.54), HEADER_PLASTIC_MAT);
    h.position.set(x, pcbH + 4.25, z);
    group.add(h);
  };
  addHeaderBlock(-5.08, -24.16, 18.2);
  addHeaderBlock(15.24, -24.16, 20.6);
  addHeaderBlock(-2.54, 24.16, 18.2);
  addHeaderBlock(16.51, 24.16, 15.6);

  // SMD 0805 LEDs (ON green, L amber live-driven, TX/RX subtle)
  const addSmdLed = (x: number, z: number, color: string, intensity: number, dynamicRole?: string) => {
    const base = new THREE.Mesh(
      rbox(2.2, 0.55, 1.3),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.5 }),
    );
    base.position.set(x, pcbH + 0.28, z);
    group.add(base);
    const lens = new THREE.Mesh(
      rbox(1.4, 0.65, 1.0),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: intensity,
        roughness: 0.2,
      }),
    );
    lens.position.set(x, pcbH + 0.72, z);
    if (dynamicRole) {
      lens.userData = { dynamicRole, partId: part.instanceId };
    }
    group.add(lens);
  };
  addSmdLed(20.0, -8.5, '#22c55e', 1.8);
  addSmdLed(-10.0, -13.5, '#f59e0b', 0.3, 'uno_led_l');
  addSmdLed(-10.0, -10.0, '#f59e0b', 0.12);
  addSmdLed(-10.0, -6.5, '#f59e0b', 0.12);
}

function buildHeltecV3(group: THREE.Group, part: CircuitPartInstance): void {
  const w = 50.2;
  const d = 25.5;
  const pcbH = 1.6;

  const sideMat = new THREE.MeshStandardMaterial({ color: '#171b22', roughness: 0.55 });
  const topMat = new THREE.MeshStandardMaterial({
    map: getHeltecSilkscreen(),
    roughness: 0.42,
    metalness: 0.12,
  });
  const pcb = new THREE.Mesh(rbox(w, pcbH, d), [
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

  // USB-C port with hollow dark interior
  const usbc = new THREE.Mesh(rbox(7.6, 3.2, 9.0), STEEL_MAT);
  usbc.position.set(-w / 2 + 3.0, pcbH + 1.6, 0);
  group.add(usbc);
  const usbcHole = new THREE.Mesh(rbox(0.6, 1.8, 6.8), SOCKET_CAVITY_MAT);
  usbcHole.position.set(-w / 2 - 0.65, pcbH + 1.6, 0);
  group.add(usbcHole);

  // Silver RF/MCU metal shield engraved "ESP32-S3 · LoRa SX1262"
  const shieldTopMat = new THREE.MeshStandardMaterial({
    map: getEspShieldTexture(),
    metalness: 0.85,
    roughness: 0.28,
  });
  const shield = new THREE.Mesh(rbox(13.5, 2.4, 13.5), [
    BRUSHED_ALUM_MAT,
    BRUSHED_ALUM_MAT,
    shieldTopMat,
    BRUSHED_ALUM_MAT,
    BRUSHED_ALUM_MAT,
    BRUSHED_ALUM_MAT,
  ]);
  shield.position.set(-10.5, pcbH + 1.2, 0);
  group.add(shield);

  // Plastic header strips along both edges
  const stripGeo = rbox(23.5, 2.2, 2.4);
  const stripT = new THREE.Mesh(stripGeo, HEADER_PLASTIC_MAT);
  stripT.position.set(0, pcbH + 1.1, -10.16);
  group.add(stripT);
  const stripB = new THREE.Mesh(stripGeo, HEADER_PLASTIC_MAT);
  stripB.position.set(0, pcbH + 1.1, 10.16);
  group.add(stripB);

  // 0.96" OLED assembly: plastic carrier + dark glass bezel + crisp emissive screen + copper FPC ribbon
  const oledHolder = new THREE.Mesh(rbox(25.0, 3.8, 14.8), HEADER_PLASTIC_MAT);
  oledHolder.position.set(4.5, pcbH + 1.9, 0);
  group.add(oledHolder);

  const oledText = String(part.attrs.oledText ?? 'LACOR MNR v3');
  const oledTex = getHeltecOledTexture(oledText);
  const oledScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(22.4, 11.6),
    new THREE.MeshStandardMaterial({
      map: oledTex,
      emissive: '#38bdf8',
      emissiveMap: oledTex,
      emissiveIntensity: 1.0,
      roughness: 0.12,
      metalness: 0.1,
    }),
  );
  oledScreen.rotation.x = -Math.PI / 2;
  oledScreen.position.set(4.5, pcbH + 3.86, 0);
  group.add(oledScreen);

  // Copper-orange FPC flex ribbon folded under OLED edge
  const fpc = new THREE.Mesh(rbox(2.6, 2.2, 9.5), COPPER_MAT);
  fpc.position.set(-8.6, pcbH + 2.2, 0);
  group.add(fpc);

  // Iconic 2.4 GHz copper helical spring antenna on right edge
  const helixPts: THREE.Vector3[] = [];
  const turns = 6;
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    const angle = t * turns * Math.PI * 2;
    helixPts.push(
      new THREE.Vector3(
        w / 2 - 2.6 + Math.cos(angle) * 1.45,
        pcbH + 1.5 + t * 9.5,
        -5.8 + Math.sin(angle) * 1.45,
      ),
    );
  }
  const springGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPts), 56, 0.28, 6, false);
  group.add(new THREE.Mesh(springGeo, COPPER_MAT));

  // U.FL golden LoRa antenna connector + white JST battery connector
  const ufl = new THREE.Mesh(cyl(1.45, 1.45, 1.4, 14), GOLD_MAT);
  ufl.position.set(w / 2 - 4.0, pcbH + 0.7, 1.0);
  group.add(ufl);

  const jst = new THREE.Mesh(
    rbox(5.0, 2.8, 4.2),
    new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.4 }),
  );
  jst.position.set(-w / 2 + 8.5, pcbH + 1.4, 7.6);
  group.add(jst);

  // 2 SMD Tactile buttons (RST & PRG)
  for (const bz of [-4.2, 4.2]) {
    const bBody = new THREE.Mesh(rbox(3.2, 1.2, 2.4), STEEL_MAT);
    bBody.position.set(w / 2 - 4.2, pcbH + 0.6, bz);
    group.add(bBody);
    const bBtn = new THREE.Mesh(
      cyl(0.7, 0.7, 0.7, 10),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 }),
    );
    bBtn.position.set(w / 2 - 4.2, pcbH + 1.45, bz);
    group.add(bBtn);
  }
}

function buildBreadboard(group: THREE.Group, part: CircuitPartInstance): void {
  const w = 82.0;
  const d = 55.0;
  const h = 8.4;

  // Main body with real recessed central DIP channel (2 halves + lower spine)
  const sideMat = new THREE.MeshStandardMaterial({ color: '#dfe4ec', roughness: 0.5 });
  const topMat = new THREE.MeshStandardMaterial({
    map: getBreadboardTexture(),
    roughness: 0.46,
    metalness: 0.03,
  });

  const body = new THREE.Mesh(rbox(w, h, d), [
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

  // Subtle recessed dark groove along center channel
  const channel = new THREE.Mesh(
    rbox(w - 4, 0.5, 2.6),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.7 }),
  );
  channel.position.set(0, h - 0.15, 0);
  group.add(channel);

  // Iconic dovetail interlocking tabs on the sides
  const tabGeo = rbox(2.2, 5.2, 5.0);
  for (const tz of [-14, 14]) {
    const tabL = new THREE.Mesh(tabGeo, sideMat);
    tabL.position.set(-w / 2 - 0.9, h / 2 - 0.6, tz);
    group.add(tabL);
    const tabR = new THREE.Mesh(tabGeo, sideMat);
    tabR.position.set(w / 2 + 0.9, h / 2 - 0.6, tz);
    group.add(tabR);
  }
}

function buildLed5mm(
  group: THREE.Group,
  part: CircuitPartInstance,
  ledState: LedEvalState | undefined,
  viewMode: '2d' | '3d',
): void {
  const colorKey = String(part.attrs.color ?? 'red');
  const crystalHex = LED_CRYSTAL_HEX[colorKey] ?? LED_CRYSTAL_HEX.red;
  const emissiveHex = LED_EMISSIVE_HEX[colorKey] ?? LED_EMISSIVE_HEX.red;
  const brightness = ledState?.brightness ?? 0.25;
  const burning = ledState?.burning ?? false;

  // Rectangular metallic leads (anode longer/bent slightly)
  const legA = new THREE.Mesh(rbox(0.45, 6.2, 0.45), STEEL_MAT);
  legA.position.set(-1.27, 3.1, 0);
  group.add(legA);

  const legC = new THREE.Mesh(rbox(0.45, 5.4, 0.45), STEEL_MAT);
  legC.position.set(1.27, 2.7, 0);
  group.add(legC);

  // Visible internal metal electrodes (anode post + cathode anvil cup) inside acrylic lens!
  const innerPost = new THREE.Mesh(rbox(0.42, 3.2, 0.35), STEEL_MAT);
  innerPost.position.set(-0.95, 7.8, 0);
  group.add(innerPost);

  const innerAnvil = new THREE.Mesh(rbox(1.4, 3.4, 0.42), STEEL_MAT);
  innerAnvil.position.set(0.65, 8.0, 0);
  group.add(innerAnvil);

  // Emissive semiconductor die inside the anvil cup (rich ruby red, never washed-out salmon!)
  const dieMat = new THREE.MeshStandardMaterial({
    color: emissiveHex,
    emissive: emissiveHex,
    emissiveIntensity: burning ? 5.0 : 0.4 + brightness * 3.2,
    roughness: 0.1,
  });
  const innerDie = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 14), dieMat);
  innerDie.position.set(0.25, 9.6, 0);
  innerDie.userData = {
    dynamicRole: 'led_die',
    partId: part.instanceId,
    baseBrightness: brightness,
    burning,
  };
  group.add(innerDie);

  // Crystal acrylic dome (LatheGeometry with bottom flange + smooth hemisphere)
  const lathePts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 5.6),
    new THREE.Vector2(2.9, 5.6),
    new THREE.Vector2(2.9, 6.6),
    new THREE.Vector2(2.5, 6.7),
    new THREE.Vector2(2.5, 11.4),
  ];
  for (let i = 1; i <= 10; i++) {
    const a = (i / 10) * (Math.PI / 2);
    lathePts.push(new THREE.Vector2(Math.cos(a) * 2.5, 11.4 + Math.sin(a) * 2.5));
  }
  const domeGeo = new THREE.LatheGeometry(lathePts, 28);
  const domeMat = new THREE.MeshPhysicalMaterial({
    color: burning ? '#ff1111' : crystalHex,
    emissive: burning ? '#ff0000' : crystalHex,
    emissiveIntensity: burning ? 1.4 : 0.08 + brightness * 0.55,
    roughness: 0.08,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });

  const domeMesh = new THREE.Mesh(domeGeo, domeMat);
  domeMesh.userData = {
    kind: 'part_body',
    partId: part.instanceId,
    dynamicRole: 'led_body',
    baseBrightness: brightness,
    burning,
  };
  group.add(domeMesh);

  // Overcurrent burn ring alert
  if (burning) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 5.5, 28),
      new THREE.MeshBasicMaterial({
        color: '#ef4444',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 14.8;
    group.add(ring);
  }

  // 2D-only technical overlay: crisp D-shaped LED icon + exact pin contacts (ZERO overlap on adjacent holes!)
  if (viewMode === '2d') {
    // Hide translucent 3D dome & internal electrodes in 2D to prevent confusing overlap over 6 holes
    domeMesh.visible = false;
    innerDie.visible = false;
    innerPost.visible = false;
    innerAnvil.visible = false;

    const led2d = new THREE.Mesh(
      new THREE.PlaneGeometry(4.7, 4.7),
      new THREE.MeshBasicMaterial({
        map: getLed2dTechnicalTexture(crystalHex, burning),
        transparent: true,
        depthWrite: false,
      }),
    );
    led2d.rotation.x = -Math.PI / 2;
    led2d.position.set(0, 15.2, 0);
    led2d.userData = { kind: 'part_body', partId: part.instanceId };
    group.add(led2d);

    // Exact metallic pin contact dots directly over the 2 plugged breadboard holes (-1.27 & +1.27)
    const pinDotGeo = cyl(0.46, 0.46, 0.4, 12);
    const anodeDot = new THREE.Mesh(pinDotGeo, new THREE.MeshBasicMaterial({ color: '#fca5a5' }));
    anodeDot.position.set(-1.27, 15.5, 0);
    group.add(anodeDot);

    const cathodeDot = new THREE.Mesh(pinDotGeo, new THREE.MeshBasicMaterial({ color: '#e2e8f0' }));
    cathodeDot.position.set(1.27, 15.5, 0);
    group.add(cathodeDot);
  }
}

function buildResistor(
  group: THREE.Group,
  part: CircuitPartInstance,
  _viewMode: '2d' | '3d',
): void {
  const ohms = Number(part.attrs.resistanceOhms ?? 220);
  const bands = getResistorColorBands(ohms);

  // Smooth bent metallic lead wire via TubeGeometry (authentic thick tinned-copper THT leads)
  const leadCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-5.08, 0.0, 0),
    new THREE.Vector3(-5.08, 3.2, 0),
    new THREE.Vector3(-4.55, 4.0, 0),
    new THREE.Vector3(4.55, 4.0, 0),
    new THREE.Vector3(5.08, 3.2, 0),
    new THREE.Vector3(5.08, 0.0, 0),
  ]);
  const leadMesh = new THREE.Mesh(new THREE.TubeGeometry(leadCurve, 28, 0.36, 10, false), STEEL_MAT);
  group.add(leadMesh);

  // Robust authentic "dog-bone" ceramic carbon-film resistor body (visible in both 3D & 2D!)
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.36, -3.55),
    new THREE.Vector2(1.36, -3.4),
    new THREE.Vector2(1.56, -2.55),
    new THREE.Vector2(1.44, -1.75),
    new THREE.Vector2(1.28, -1.05),
    new THREE.Vector2(1.28, 1.05),
    new THREE.Vector2(1.44, 1.75),
    new THREE.Vector2(1.56, 2.55),
    new THREE.Vector2(1.36, 3.4),
    new THREE.Vector2(0.36, 3.55),
  ];
  const bodyGeo = new THREE.LatheGeometry(profile, 28);
  bodyGeo.rotateZ(-Math.PI / 2);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: '#dfc08a',
    roughness: 0.3,
    metalness: 0.04,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.set(0, 4.0, 0);
  body.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(body);

  // 4 wide, crisp, unmistakable color bands hugging the dog-bone contour (no floating text box!)
  const bandSpecs: Array<{ x: number; r: number; w: number }> = [
    { x: -2.2, r: 1.52, w: 0.78 },
    { x: -0.78, r: 1.33, w: 0.76 },
    { x: 0.62, r: 1.33, w: 0.76 },
    { x: 2.2, r: 1.52, w: 0.72 },
  ];
  bands.forEach((band, idx) => {
    const spec = bandSpecs[idx];
    const bandMesh = new THREE.Mesh(
      cyl(spec.r, spec.r, spec.w, 24),
      new THREE.MeshStandardMaterial({
        color: band.hex,
        roughness: idx === 3 ? 0.22 : 0.3,
        metalness: idx === 3 ? 0.86 : 0.06,
      }),
    );
    bandMesh.rotation.z = Math.PI / 2;
    bandMesh.position.set(spec.x, 4.0, 0);
    bandMesh.userData = { kind: 'part_body', partId: part.instanceId };
    group.add(bandMesh);
  });
}

function buildSht31(group: THREE.Group, part: CircuitPartInstance): void {
  const w = 18.0;
  const d = 13.0;
  const pcbH = 1.6;

  // Purple breakout PCB with 2 real drilled M2.5 mounting holes
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, -d / 2);
  shape.lineTo(w / 2, -d / 2);
  shape.lineTo(w / 2, d / 2);
  shape.lineTo(-w / 2, d / 2);
  shape.closePath();

  for (const hx of [-6.5, 6.5]) {
    const hole = new THREE.Path();
    hole.absarc(hx, 4.0, 1.25, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }

  const pcbGeo = new THREE.ExtrudeGeometry(shape, {
    depth: pcbH,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.1,
    bevelSegments: 2,
  });
  pcbGeo.rotateX(-Math.PI / 2);
  applyPlanarTopUVs(pcbGeo, w, d);

  const pcbTopMat = new THREE.MeshStandardMaterial({
    map: getSht31Silkscreen(),
    bumpMap: getFr4MicroBumpTexture(),
    bumpScale: 0.08,
    roughness: 0.36,
    metalness: 0.1,
  });
  const pcbSideMat = new THREE.MeshStandardMaterial({ color: '#451a5c', roughness: 0.55 });
  const pcb = new THREE.Mesh(pcbGeo, [pcbTopMat, pcbSideMat]);
  pcb.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(pcb);

  // ENIG gold rings around M2.5 holes
  const ringGeo = new THREE.RingGeometry(1.25, 2.0, 16);
  ringGeo.rotateX(-Math.PI / 2);
  for (const hx of [-6.5, 6.5]) {
    const ring = new THREE.Mesh(ringGeo, GOLD_MAT);
    ring.position.set(hx, pcbH + 0.12, -4.0);
    group.add(ring);
  }

  // Sensirion SHT31 DFN-8 sensor package + white PTFE filter membrane
  const sensorPkg = new THREE.Mesh(
    rbox(2.8, 0.95, 2.8),
    new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.32 }),
  );
  sensorPkg.position.set(0, pcbH + 0.5, -1.2);
  group.add(sensorPkg);

  const membrane = new THREE.Mesh(
    cyl(0.82, 0.82, 0.18, 16),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 }),
  );
  membrane.position.set(0, pcbH + 1.0, -1.2);
  group.add(membrane);

  // 4 realistic 0603 SMD passives (pull-up resistors + decoupling cap) with silver end caps
  const smds: Array<[number, number, string]> = [
    [-4.2, -1.2, '#1e293b'],
    [-4.2, 0.6, '#1e293b'],
    [4.2, -1.2, '#1e293b'],
    [4.2, 0.6, '#92400e'], // ceramic cap
  ];
  for (const [sx, sz, col] of smds) {
    const smdBody = new THREE.Mesh(
      rbox(1.5, 0.55, 0.85),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 }),
    );
    smdBody.position.set(sx, pcbH + 0.3, sz);
    group.add(smdBody);
    for (const side of [-0.7, 0.7]) {
      const cap = new THREE.Mesh(rbox(0.32, 0.6, 0.9), STEEL_MAT);
      cap.position.set(sx + side, pcbH + 0.3, sz);
      group.add(cap);
    }
  }

  // Black header insulator strip
  const hdr = new THREE.Mesh(rbox(10.4, 2.2, 2.4), HEADER_PLASTIC_MAT);
  hdr.position.set(0, pcbH + 1.1, 4.5);
  group.add(hdr);
}

function buildServoMg995(
  group: THREE.Group,
  part: CircuitPartInstance,
  viewMode: '2d' | '3d',
): void {
  const angleDeg = Number(part.attrs.angleDeg ?? 90);

  // Lower case + mid case + top gearbox cap in technical graphite (clearly legible!)
  const lowerCase = new THREE.Mesh(rbox(40.7, 9.5, 19.7), SERVO_CAP_MAT);
  lowerCase.position.y = 4.75;
  lowerCase.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(lowerCase);

  const labelMat = new THREE.MeshStandardMaterial({
    map: getMg995LabelTexture(),
    roughness: 0.32,
    metalness: 0.15,
  });
  // Lower body below mounting flange (y: 9.5..27.0) holds the full unobstructed MG995 label!
  const midCase = new THREE.Mesh(rbox(40.7, 17.5, 19.7), [
    SERVO_BODY_MAT,
    SERVO_BODY_MAT,
    SERVO_BODY_MAT,
    SERVO_BODY_MAT,
    labelMat,
    labelMat,
  ]);
  midCase.position.y = 18.25;
  midCase.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(midCase);

  // Upper body above mounting flange (y: 27.0..34.2)
  const upperMid = new THREE.Mesh(rbox(40.7, 7.2, 19.7), SERVO_BODY_MAT);
  upperMid.position.y = 30.6;
  upperMid.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(upperMid);

  // Top gearbox cap + stepped gear boss
  const topCap = new THREE.Mesh(rbox(40.7, 5.2, 19.7), SERVO_CAP_MAT);
  topCap.position.y = 36.8;
  topCap.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(topCap);

  const gearBoss = new THREE.Mesh(cyl(6.2, 6.6, 2.4, 24), SERVO_CAP_MAT);
  gearBoss.position.set(10.0, 40.4, 0);
  group.add(gearBoss);

  // 4 stainless corner screws on top cap
  const screwGeo = cyl(1.15, 1.15, 0.8, 12);
  for (const [sx, sz] of [
    [-17.8, -7.4],
    [-17.8, 7.4],
    [17.8, -7.4],
    [17.8, 7.4],
  ]) {
    const screw = new THREE.Mesh(screwGeo, STEEL_MAT);
    screw.position.set(sx, 39.6, sz);
    group.add(screw);
  }

  // Mounting flanges with 4 REAL drilled holes (ExtrudeGeometry)
  const flShape = new THREE.Shape();
  flShape.moveTo(-27.2, -9.85);
  flShape.lineTo(27.2, -9.85);
  flShape.lineTo(27.2, 9.85);
  flShape.lineTo(-27.2, 9.85);
  flShape.closePath();

  for (const [hx, hz] of [
    [-24.5, -5.0],
    [-24.5, 5.0],
    [24.5, -5.0],
    [24.5, 5.0],
  ]) {
    const h = new THREE.Path();
    h.absarc(hx, -hz, 2.1, 0, Math.PI * 2, true);
    flShape.holes.push(h);
  }
  const flGeo = new THREE.ExtrudeGeometry(flShape, {
    depth: 2.5,
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSize: 0.18,
    bevelSegments: 2,
  });
  flGeo.rotateX(-Math.PI / 2);
  const flange = new THREE.Mesh(flGeo, SERVO_CAP_MAT);
  flange.position.y = 27.5;
  group.add(flange);

  // 3-wire flat ribbon exit (brown, red, orange) + rubber strain relief on left side
  const grommet = new THREE.Mesh(rbox(2.4, 3.2, 7.6), HEADER_PLASTIC_MAT);
  grommet.position.set(-21.0, 6.0, 0);
  group.add(grommet);
  const ribbonColors: Array<[number, string]> = [
    [-2.54, '#7c3f1d'],
    [0, '#dc2626'],
    [2.54, '#f97316'],
  ];
  for (const [rz, col] of ribbonColors) {
    const lead = new THREE.Mesh(
      cyl(0.65, 0.65, 4.5, 10),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 }),
    );
    lead.rotation.z = Math.PI / 2;
    lead.position.set(-23.2, 6.0, rz);
    group.add(lead);
  }

  // Output splined brass shaft
  const shaft = new THREE.Mesh(cyl(3.0, 3.0, 3.8, 20), GOLD_MAT);
  shaft.position.set(10.0, 42.2, 0);
  group.add(shaft);

  // Articulated white nylon servo horn with 5 REAL circular linkage holes!
  const hornPivot = new THREE.Group();
  hornPivot.position.set(10.0, 43.8, 0);
  hornPivot.rotation.y = THREE.MathUtils.degToRad(angleDeg - 90);
  hornPivot.userData = { dynamicRole: 'servo_horn', partId: part.instanceId };

  const hornShape = new THREE.Shape();
  hornShape.absarc(0, 0, 4.2, Math.PI / 2, (3 * Math.PI) / 2, false);
  hornShape.lineTo(20.5, -2.1);
  hornShape.absarc(20.5, 0, 2.1, -Math.PI / 2, Math.PI / 2, false);
  hornShape.lineTo(0, 4.2);

  for (let i = 0; i < 5; i++) {
    const h = new THREE.Path();
    h.absarc(7.0 + i * 3.0, 0, 0.72, 0, Math.PI * 2, true);
    hornShape.holes.push(h);
  }

  const hornGeo = new THREE.ExtrudeGeometry(hornShape, {
    depth: 2.0,
    bevelEnabled: true,
    bevelThickness: 0.2,
    bevelSize: 0.2,
    bevelSegments: 2,
  });
  hornGeo.rotateX(-Math.PI / 2);
  const hornMat = new THREE.MeshStandardMaterial({
    color: '#f1f5f9',
    roughness: 0.34,
    metalness: 0.04,
  });
  const hornMesh = new THREE.Mesh(hornGeo, hornMat);
  hornMesh.position.y = -0.8;
  hornPivot.add(hornMesh);

  // Center Phillips screw
  const hornScrew = new THREE.Mesh(cyl(1.5, 1.5, 1.6, 16), STEEL_MAT);
  hornScrew.position.y = 1.4;
  hornPivot.add(hornScrew);

  group.add(hornPivot);

  // 2D-only top technical plate + explicit GND / VCC / SIG pin tags
  if (viewMode === '2d') {
    const topPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(20.5, 11.2),
      new THREE.MeshBasicMaterial({
        map: getMg995Top2dTexture(),
      }),
    );
    topPlate.rotation.x = -Math.PI / 2;
    topPlate.position.set(-7.6, 40.3, 0);
    group.add(topPlate);

    const pinTags: Array<{ label: string; z: number; bg: string; fg: string; border: string }> = [
      { label: 'GND', z: -2.54, bg: '#1e293b', fg: '#e2e8f0', border: '#64748b' },
      { label: 'VCC', z: 0, bg: '#7f1d1d', fg: '#fecaca', border: '#ef4444' },
      { label: 'SIG', z: 2.54, bg: '#0c4a6e', fg: '#bae6fd', border: '#38bdf8' },
    ];
    for (const tag of pinTags) {
      const tagMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(5.2, 2.0),
        new THREE.MeshBasicMaterial({
          map: getBadgeTexture(tag.label, tag.bg, tag.fg, tag.border),
          transparent: true,
          depthWrite: false,
        }),
      );
      tagMesh.rotation.x = -Math.PI / 2;
      tagMesh.position.set(-26.8, 50.6, tag.z);
      group.add(tagMesh);
    }
  }
}

function buildTactileButton(group: THREE.Group, part: CircuitPartInstance): void {
  const pressed = Boolean(part.attrs.pressed);

  // 4 metallic bent gull-wing leads spanning the breadboard center channel
  const legGeo = rbox(0.55, 2.6, 0.55);
  for (const [lx, lz] of [
    [-2.54, -3.81],
    [2.54, -3.81],
    [-2.54, 3.81],
    [2.54, 3.81],
  ]) {
    const leg = new THREE.Mesh(legGeo, STEEL_MAT);
    leg.position.set(lx, 1.3, lz);
    group.add(leg);
  }

  // Molded 6x6 mm matte black housing
  const body = new THREE.Mesh(
    rbox(6.0, 2.8, 6.0),
    new THREE.MeshStandardMaterial({
      color: '#1b1f26',
      bumpMap: getMattePlasticGrainTexture(),
      bumpScale: 0.05,
      roughness: 0.5,
    }),
  );
  body.position.y = 2.6;
  body.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(body);

  // Brushed stainless steel top retaining plate
  const plate = new THREE.Mesh(rbox(5.6, 0.35, 5.6), BRUSHED_ALUM_MAT);
  plate.position.y = 4.1;
  plate.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(plate);

  // 4 black corner heat-stake rivets
  const rivetGeo = cyl(0.45, 0.45, 0.45, 10);
  for (const [rx, rz] of [
    [-2.1, -2.1],
    [2.1, -2.1],
    [-2.1, 2.1],
    [2.1, 2.1],
  ]) {
    const r = new THREE.Mesh(rivetGeo, DARK_IC_MAT);
    r.position.set(rx, 4.2, rz);
    group.add(r);
  }

  // Tactile round actuator plunger
  const cap = new THREE.Mesh(
    cyl(1.75, 1.85, pressed ? 0.9 : 1.7, 20),
    new THREE.MeshStandardMaterial({
      color: pressed ? '#38bdf8' : '#262d38',
      roughness: 0.35,
    }),
  );
  cap.position.y = pressed ? 4.6 : 5.0;
  cap.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(cap);
}

function buildPiezoBuzzer(group: THREE.Group, part: CircuitPartInstance): void {
  // 2 metallic pins at -3.81 (+) and +3.81 (-)
  const pinGeo = cyl(0.38, 0.38, 3.2, 10);
  for (const px of [-3.81, 3.81]) {
    const pin = new THREE.Mesh(pinGeo, STEEL_MAT);
    pin.position.set(px, 1.5, 0);
    group.add(pin);
  }

  // Matte black cylindrical acoustic enclosure (Ø12 x 9.2 mm)
  const sideMat = new THREE.MeshStandardMaterial({
    color: '#181c22',
    bumpMap: getMattePlasticGrainTexture(),
    bumpScale: 0.06,
    roughness: 0.52,
    metalness: 0.06,
  });
  const topMat = new THREE.MeshStandardMaterial({
    map: getBuzzerTopTexture(),
    roughness: 0.42,
    metalness: 0.08,
  });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(6.0, 6.0, 8.6, 32), [
    sideMat,
    topMat,
    sideMat,
  ]);
  body.position.y = 5.4;
  const lip = new THREE.Mesh(new THREE.TorusGeometry(5.75, 0.32, 10, 40), sideMat);
  lip.rotation.x = Math.PI / 2;
  lip.position.y = 9.65;
  group.add(lip);
  body.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(body);

  // Subtle brass piezo disc visible inside central sound port
  const disc = new THREE.Mesh(cyl(1.1, 1.1, 0.2, 16), GOLD_MAT);
  disc.position.y = 9.75;
  group.add(disc);
}

function buildOledSsd1306(group: THREE.Group, part: CircuitPartInstance): void {
  const line1 = String(part.attrs.line1 ?? 'LACOR ROBOT');
  const line2 = String(part.attrs.line2 ?? 'DIST: 28 cm');
  const line3 = String(part.attrs.line3 ?? 'MOTOR: READY');

  const pcb = new THREE.Mesh(
    rbox(27.0, 1.6, 27.0),
    new THREE.MeshStandardMaterial({
      color: '#0f3566',
      bumpMap: getFr4MicroBumpTexture(),
      bumpScale: 0.04,
      roughness: 0.36,
      metalness: 0.08,
    }),
  );
  pcb.position.y = 0.8;
  pcb.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(pcb);

  // 4 corner gold mounting rings
  const ringGeo = cyl(1.8, 1.8, 1.7, 16);
  for (const [mx, mz] of [
    [-11.0, -11.0],
    [11.0, -11.0],
    [-11.0, 11.0],
    [11.0, 11.0],
  ]) {
    const ring = new THREE.Mesh(ringGeo, GOLD_MAT);
    ring.position.set(mx, 0.85, mz);
    group.add(ring);
  }

  // Black bezel + glossy OLED screen
  const bezel = new THREE.Mesh(rbox(25.2, 1.6, 17.5), DARK_IC_MAT);
  bezel.position.set(0, 2.4, 2.2);
  bezel.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(bezel);

  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(23.2, 13.0),
    new THREE.MeshStandardMaterial({
      map: getOledSsd1306Texture(line1, line2, line3),
      emissive: '#38bdf8',
      emissiveMap: getOledSsd1306Texture(line1, line2, line3),
      emissiveIntensity: 0.85,
      roughness: 0.12,
      metalness: 0.08,
    }),
  );
  screen.rotation.x = -Math.PI / 2;
  screen.position.set(0, 3.25, 2.2);
  screen.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(screen);
  addDeviceScreen(group, 'display.oled.ssd1306', part.instanceId);

  // 4-pin top header plastic base
  const headerBase = new THREE.Mesh(rbox(10.4, 2.4, 2.54), HEADER_PLASTIC_MAT);
  headerBase.position.set(0, 2.4, -11.2);
  group.add(headerBase);
}

function buildHcsr04(group: THREE.Group, part: CircuitPartInstance): void {
  const pcbSideMat = new THREE.MeshStandardMaterial({ color: '#0a3a6e', roughness: 0.4 });
  const pcbTopMat = new THREE.MeshStandardMaterial({
    map: getHcsr04Silkscreen(),
    bumpMap: getFr4MicroBumpTexture(),
    bumpScale: 0.04,
    roughness: 0.34,
  });
  const pcb = new THREE.Mesh(pcbPlate(45.0, 20.0, [[-20.5, -8, 1], [20.5, -8, 1], [-20.5, 8, 1], [20.5, 8, 1]]), [pcbTopMat, pcbSideMat]);
  pcb.position.y = 0.8;
  pcb.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(pcb);

  // Transdutores com borda virada e tela metálica recuada
  const shellGeo = new THREE.LatheGeometry(
    (
      [
        [7.8, 1.6],
        [7.8, 12.9],
        [7.55, 13.35],
        [7.1, 13.4],
        [6.8, 13.15],
        [6.8, 12.2],
      ] as const
    ).map(([x, y]) => new THREE.Vector2(x, y)),
    44,
  );
  const gridMat = new THREE.MeshStandardMaterial({
    map: getUltrasonicMeshTexture(),
    roughness: 0.5,
    metalness: 0.55,
  });
  for (const tx of [-12.8, 12.8]) {
    const shell = new THREE.Mesh(shellGeo, BRUSHED_ALUM_MAT);
    shell.position.set(tx, 0, -0.8);
    shell.userData = { kind: 'part_body', partId: part.instanceId };
    group.add(shell);
    const face = new THREE.Mesh(new THREE.CircleGeometry(6.85, 36), gridMat);
    face.rotation.x = -Math.PI / 2;
    face.position.set(tx, 12.5, -0.8);
    face.userData = { kind: 'part_body', partId: part.instanceId };
    group.add(face);
  }

  // Central quartz crystal oscillator
  const xtal = new THREE.Mesh(rbox(9.0, 2.6, 3.6), STEEL_MAT);
  xtal.position.set(0, 2.9, -5.8);
  group.add(xtal);

  // 4-pin header block
  const hdr = new THREE.Mesh(rbox(10.6, 2.4, 2.54), HEADER_PLASTIC_MAT);
  hdr.position.set(0, 2.2, 8.5);
  group.add(hdr);
}

/** TCS3200 olhando para baixo no robô; na bancada, os LEDs ficam para cima. */
function buildColorSensor(group: THREE.Group, part: CircuitPartInstance): void {
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.userData = { kind: 'part_body', partId: part.instanceId };
    group.add(mesh);
    return mesh;
  };
  const top = new THREE.MeshStandardMaterial({
    map: makeCanvasTexture('tcs3200_pcb_v1', 512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#14532d';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.font = 'bold 34px monospace';
      ctx.fillText('TCS3200', w / 2, 46);
      ctx.font = 'bold 21px monospace';
      ['VCC', 'GND', 'S0', 'S1', 'S2', 'S3', 'OUT'].forEach((label, i) => {
        ctx.save();
        ctx.translate(w / 2 + (i - 3) * 2.54 * 16 + 7, h - 62);
        ctx.rotate(-Math.PI / 2);
        ctx.textAlign = 'left';
        ctx.fillText(label, 0, 0);
        ctx.restore();
      });
    }),
    roughness: 0.4,
  });
  const edge = new THREE.MeshStandardMaterial({ color: '#0f3d22', roughness: 0.5 });
  add(pcbPlate(32, 32, [[-13, -13, 1.5], [13, -13, 1.5]]), [top, edge], 0, 0.8, 0);
  // Capa preta em volta do chip: bloqueia a luz de fora
  const shade = new THREE.LatheGeometry(
    [[5.6, 0], [5.6, 6], [4.6, 6], [4.6, 0]].map(([x, y]) => new THREE.Vector2(x, y)),
    36,
  );
  add(shade, HEADER_PLASTIC_MAT, 0, 1.6, -2);
  add(rbox(4.4, 1.4, 4.4), DARK_IC_MAT, 0, 2.3, -2);
  const ledMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', emissive: '#e0f2fe', emissiveIntensity: 0.55, roughness: 0.2 });
  for (const [x, z] of [[-10, -9], [10, -9], [-10, 5], [10, 5]]) {
    add(cyl(2.4, 2.4, 5, 20), ledMat, x, 4.1, z);
    add(new THREE.SphereGeometry(2.4, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), ledMat, x, 6.6, z);
  }
  add(rbox(18.2, 2.4, 2.54), HEADER_PLASTIC_MAT, 0, 2.2, 14);
}

type AddMesh = (geometry: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], x: number, y: number, z: number) => THREE.Mesh;

/** Módulo pequeno: placa no tamanho real, nome e pinos impressos, barra de pinos e as peças de cima. */
function buildSmallModule(group: THREE.Group, part: CircuitPartInstance, manifest: ComponentManifest, color: string, dress: (add: AddMesh) => void): void {
  const { width, depth } = manifest.physical.dimensionsMm;
  const add: AddMesh = (geometry, material, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.userData = { kind: 'part_body', partId: part.instanceId };
    group.add(mesh);
    return mesh;
  };
  const perMm = 16;
  const top = new THREE.MeshStandardMaterial({
    map: makeCanvasTexture(`module_${manifest.id}`, Math.round(width * perMm), Math.round(depth * perMm), (ctx, w, h) => {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 22px monospace';
      for (const { id, posMm } of manifest.pins) {
        ctx.save();
        ctx.translate(w / 2 + posMm[0] * perMm + 7, h / 2 + (posMm[2] - 1.5) * perMm);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(id, 0, 0);
        ctx.restore();
      }
    }),
    roughness: 0.4,
  });
  const holes = manifest.physical.mountHoles.map((m): [number, number, number] => [m.posMm[0], m.posMm[2], m.diameterMm / 2]);
  add(pcbPlate(width, depth, holes), [top, new THREE.MeshStandardMaterial({ color, roughness: 0.5 })], 0, 0.8, 0);
  add(rbox(manifest.pins.length * 2.54, 2.4, 2.4), HEADER_PLASTIC_MAT, 0, 2.2, manifest.pins[0].posMm[2]);
  dress(add);
}

const CUSTOM_PART_COLOR: Record<string, string> = {
  mcu: '#1e3a8a',
  sensor: '#14532d',
  actuator: '#7c2d12',
  indicator: '#581c87',
  base: '#334155',
  passive: '#3f3f46',
};

/** Peça cadastrada pela equipe: placa com nome e pinos, no tamanho real informado. */
function buildCustomPart(group: THREE.Group, part: CircuitPartInstance, manifest: ComponentManifest): void {
  const { width, depth, height } = manifest.physical.dimensionsMm;
  const color = CUSTOM_PART_COLOR[manifest.category] ?? '#334155';
  const scale = 512 / Math.max(width, depth);
  const [w, h] = [Math.max(64, Math.round(width * scale)), Math.max(64, Math.round(depth * scale))];
  const label = makeCanvasTexture(`custom_${manifest.shortName}_${color}_${w}x${h}`, w, h, (ctx) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(248,250,252,0.6)';
    ctx.lineWidth = 5;
    ctx.strokeRect(9, 9, w - 18, h - 18);
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const size = Math.min(h * 0.3, (w * 1.45) / Math.max(4, manifest.shortName.length));
    ctx.font = `bold ${Math.round(size)}px monospace`;
    ctx.fillText(manifest.shortName, w / 2, h * 0.45, w - 36);
  });
  const side = new THREE.MeshStandardMaterial({ color, roughness: 0.55 });
  const top = new THREE.MeshStandardMaterial({ map: label, roughness: 0.45 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), [side, side, top, side, side, side]);
  body.position.y = height / 2;
  body.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(body);
}

function buildPotentiometer(group: THREE.Group, part: CircuitPartInstance): void {
  const pct = Math.max(0, Math.min(100, Number(part.attrs.valuePct ?? 50)));
  const angleRad = THREE.MathUtils.degToRad((pct / 100) * 270 - 135);

  // Blue potentiometer base housing
  const base = new THREE.Mesh(
    cyl(8.2, 8.2, 6.2, 24),
    new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.44, metalness: 0.1 }),
  );
  base.position.y = 3.1;
  base.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(base);

  // Metallic bushing
  const bushing = new THREE.Mesh(cyl(3.5, 3.5, 2.4, 18), BRUSHED_ALUM_MAT);
  bushing.position.y = 7.4;
  group.add(bushing);

  // Rotating knurled knob with white pointer
  const knobGroup = new THREE.Group();
  knobGroup.position.y = 11.4;
  knobGroup.rotation.y = -angleRad;
  const knob = new THREE.Mesh(
    knurled(6.0, 6.2),
    new THREE.MeshStandardMaterial({
      color: '#1e242d',
      bumpMap: getMattePlasticGrainTexture(),
      bumpScale: 0.08,
      roughness: 0.5,
    }),
  );
  knob.userData = { kind: 'part_body', partId: part.instanceId };
  knobGroup.add(knob);

  const pointer = new THREE.Mesh(
    rbox(0.9, 0.4, 4.6),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 }),
  );
  pointer.position.set(0, 3.25, -2.0);
  knobGroup.add(pointer);
  group.add(knobGroup);

  // 3 metallic front pins
  for (const px of [-2.54, 0, 2.54]) {
    const pin = new THREE.Mesh(rbox(0.6, 2.8, 0.6), STEEL_MAT);
    pin.position.set(px, 1.4, 8.2);
    group.add(pin);
  }
}

function buildL298n(group: THREE.Group, part: CircuitPartInstance): void {
  const pcbSideMat = new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.4 });
  const pcbTopMat = new THREE.MeshStandardMaterial({
    map: getL298nSilkscreen(),
    bumpMap: getFr4MicroBumpTexture(),
    bumpScale: 0.04,
    roughness: 0.34,
  });
  const pcb = new THREE.Mesh(pcbPlate(43.0, 43.0, [[-18.5, -18.5, 1.6], [18.5, -18.5, 1.6], [-18.5, 18.5, 1.6], [18.5, 18.5, 1.6]]), [pcbTopMat, pcbSideMat]);
  pcb.position.y = 0.8;
  pcb.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(pcb);

  // Iconic black finned aluminum heatsink
  const hsMat = new THREE.MeshStandardMaterial({
    color: '#181c22',
    metalness: 0.65,
    roughness: 0.34,
  });
  const hsBack = new THREE.Mesh(rbox(24.0, 23.0, 2.8), hsMat);
  hsBack.position.set(0, 13.1, -6.5);
  hsBack.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(hsBack);

  for (let i = -2; i <= 2; i++) {
    const fin = new THREE.Mesh(rbox(2.0, 23.0, 9.5), hsMat);
    fin.position.set(i * 5.0, 13.1, -11.5);
    group.add(fin);
  }

  // Multiwatt-15 L298N IC mounted against heatsink
  const ic = new THREE.Mesh(rbox(19.0, 12.0, 4.2), DARK_IC_MAT);
  ic.position.set(0, 8.5, -3.0);
  group.add(ic);

  // Capacitores com luva, faixa de polaridade e tampa de alumínio
  const sleeveMat = new THREE.MeshStandardMaterial({ color: '#141a26', roughness: 0.38 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.45 });
  for (const cx of [-8.0, 8.0]) {
    const inner = new THREE.Mesh(can(3.45, 10.4, 0.5), BRUSHED_ALUM_MAT);
    inner.position.set(cx, 6.8, 5.5);
    group.add(inner);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 9.6, 32, 1, true), sleeveMat);
    sleeve.position.set(cx, 6.4, 5.5);
    group.add(sleeve);
    const stripe = new THREE.Mesh(
      new THREE.CylinderGeometry(3.63, 3.63, 9.6, 8, 1, true, 0.2, 0.7),
      stripeMat,
    );
    stripe.position.copy(sleeve.position);
    group.add(stripe);
    for (const rot of [0, Math.PI / 2]) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.06, 0.3), DARK_IC_MAT);
      vent.rotation.y = rot;
      vent.position.set(cx, 12.02, 5.5);
      group.add(vent);
    }
  }

  // Bornes de parafuso: um furo e um parafuso por via
  const termMat = new THREE.MeshStandardMaterial({ color: '#1f55c9', roughness: 0.4 });
  const addTerminal = (ways: number, x: number, z: number, turn: number) => {
    const block = new THREE.Group();
    block.position.set(x, 1.6, z);
    block.rotation.y = turn;
    const base = new THREE.Mesh(rbox(ways * 5.08 + 0.6, 6.4, 7.2, 0.4), termMat);
    base.position.y = 3.2;
    base.userData = { kind: 'part_body', partId: part.instanceId };
    const top = new THREE.Mesh(rbox(ways * 5.08 + 0.6, 2.6, 5.2, 0.4), termMat);
    top.position.set(0, 7.2, -0.6);
    block.add(base, top);
    for (let i = 0; i < ways; i++) {
      const wx = (i - (ways - 1) / 2) * 5.08;
      const screw = new THREE.Mesh(can(1.75, 0.6, 0.15, 20), STEEL_MAT);
      screw.position.set(wx, 8.55, -0.6);
      const slot = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.08, 0.5), DARK_IC_MAT);
      slot.position.set(wx, 8.87, -0.6);
      slot.rotation.y = 0.5 + i * 0.9;
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.0, 0.2), SOCKET_CAVITY_MAT);
      mouth.position.set(wx, 2.7, 3.56);
      block.add(screw, slot, mouth);
    }
    group.add(block);
  };
  addTerminal(3, -5.08, 17.4, 0);
  addTerminal(2, -17.4, -2.54, -Math.PI / 2);
  addTerminal(2, 17.4, -2.54, Math.PI / 2);

  // Diodos de proteção ao lado do CI
  for (const dx of [-13, -10.2, 10.2, 13]) {
    const diode = new THREE.Mesh(rbox(2.0, 1.8, 3.6, 0.2), DARK_IC_MAT);
    diode.position.set(dx, 2.5, 5.5);
    group.add(diode);
  }

  // Control pin header (IN1..IN4)
  const ctrlHdr = new THREE.Mesh(rbox(11.0, 2.8, 2.54), HEADER_PLASTIC_MAT);
  ctrlHdr.position.set(10.16, 3.0, 18.5);
  group.add(ctrlHdr);
  for (const ix of [6.35, 8.89, 11.43, 13.97]) {
    const p = new THREE.Mesh(cyl(0.35, 0.35, 5.5, 8), GOLD_MAT);
    p.position.set(ix, 5.0, 18.5);
    group.add(p);
  }
}

function buildMotorTt(group: THREE.Group, part: CircuitPartInstance): void {
  const yellowMat = new THREE.MeshStandardMaterial({
    color: '#eab308',
    bumpMap: getMattePlasticGrainTexture(),
    bumpScale: 0.05,
    roughness: 0.38,
    metalness: 0.04,
  });

  // Caixa de redução em duas metades, com parafusos e aba de fixação
  const gearbox = new THREE.Mesh(rbox(38.0, 21.0, 18.0, 2.2), yellowMat);
  gearbox.position.set(6.0, 15.5, -4.0);
  gearbox.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(gearbox);
  const seam = new THREE.Mesh(
    rbox(38.08, 21.08, 1.5, 0.2),
    new THREE.MeshStandardMaterial({ color: '#b98a06', roughness: 0.6 }),
  );
  seam.scale.z = 0.3;
  seam.position.set(6.0, 15.5, -4.0);
  group.add(seam);
  for (const [sx, sy] of [
    [-10, 7.5],
    [-10, 23.5],
    [22, 7.5],
    [22, 23.5],
  ]) {
    const screw = new THREE.Mesh(can(1.5, 19.0, 0.2, 18), STEEL_MAT);
    screw.rotation.x = Math.PI / 2;
    screw.position.set(sx, sy, -4.0);
    group.add(screw);
  }
  const tabShape = new THREE.Shape();
  tabShape.moveTo(0, -4);
  tabShape.lineTo(3.5, -4);
  tabShape.absarc(3.5, 0, 4, -Math.PI / 2, Math.PI / 2, false);
  tabShape.lineTo(0, 4);
  tabShape.closePath();
  const tabHole = new THREE.Path();
  tabHole.absarc(3.6, 0, 1.6, 0, Math.PI * 2, true);
  tabShape.holes.push(tabHole);
  const mountTab = new THREE.Mesh(
    new THREE.ExtrudeGeometry(tabShape, { depth: 2.4, bevelEnabled: false, curveSegments: 12 }),
    yellowMat,
  );
  mountTab.position.set(24.6, 15.5, -5.2);
  group.add(mountTab);

  // Motor DC com tampa traseira preta e cinta de retenção
  const motorCan = new THREE.Mesh(can(9.2, 17.0, 0.9, 44), BRUSHED_ALUM_MAT);
  motorCan.rotation.z = Math.PI / 2;
  motorCan.position.set(-20.5, 15.5, -4.0);
  motorCan.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(motorCan);
  const motorCap = new THREE.Mesh(can(8.9, 3.4, 0.6, 40), HEADER_PLASTIC_MAT);
  motorCap.rotation.z = Math.PI / 2;
  motorCap.position.set(-30.4, 15.5, -4.0);
  group.add(motorCap);
  const strap = new THREE.Mesh(can(9.5, 3.2, 0.3, 44), HEADER_PLASTIC_MAT);
  strap.rotation.z = Math.PI / 2;
  strap.position.set(-17.0, 15.5, -4.0);
  group.add(strap);

  // 2 copper solder tabs at M_POS / M_NEG
  const copperMat = new THREE.MeshStandardMaterial({ color: '#d97706', metalness: 0.85, roughness: 0.25 });
  for (const tz of [-2.54, 2.54]) {
    const tab = new THREE.Mesh(rbox(3.2, 2.2, 1.0), copperMat);
    tab.position.set(-32.0, 10.0, tz);
    group.add(tab);
  }

  // White output shaft extending toward +Z
  const shaft = new THREE.Mesh(
    cyl(2.6, 2.6, 12.0, 16),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 }),
  );
  shaft.rotation.x = Math.PI / 2;
  shaft.position.set(12.0, 16.0, 8.0);
  group.add(shaft);

  // Rotating Wheel Group (Ø32 mm workbench scale sitting flush on y=0, rubber tire + yellow 6-spoke hub)
  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(12.0, 16.0, 13.0);
  wheelPivot.userData = { dynamicRole: 'tt_wheel', partId: part.instanceId };

  const tireMat = new THREE.MeshStandardMaterial({
    color: '#181b20',
    bumpMap: getMattePlasticGrainTexture(),
    bumpScale: 0.1,
    roughness: 0.82,
    metalness: 0.04,
  });
  const rubber = new THREE.Mesh(tire(16.0, 9.5, 11.4), tireMat);
  rubber.userData = { kind: 'part_body', partId: part.instanceId };
  wheelPivot.add(rubber);

  // Aro vazado de 5 raios; um deles é branco para o giro ficar visível
  const rimProfile = (
    [
      [10.2, -4.4],
      [11.6, -4.7],
      [11.6, 4.7],
      [10.2, 4.4],
      [10.2, -4.4],
    ] as const
  ).map(([x, y]) => new THREE.Vector2(x, y));
  const rimGeo = new THREE.LatheGeometry(rimProfile, 48);
  rimGeo.rotateX(Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, yellowMat);
  rim.userData = { kind: 'part_body', partId: part.instanceId };
  wheelPivot.add(rim);
  const hub = new THREE.Mesh(can(4.0, 9.8, 0.6, 28), yellowMat);
  hub.rotation.x = Math.PI / 2;
  wheelPivot.add(hub);
  const hubScrew = new THREE.Mesh(can(1.6, 1.6, 0.3, 18), STEEL_MAT);
  hubScrew.rotation.x = Math.PI / 2;
  hubScrew.position.z = 4.9;
  wheelPivot.add(hubScrew);
  const spokeGeo = rbox(7.6, 2.6, 5.2, 0.6);
  const markMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 });
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const spoke = new THREE.Mesh(spokeGeo, i === 0 ? markMat : yellowMat);
    spoke.position.set(Math.cos(angle) * 7.0, Math.sin(angle) * 7.0, 1.2);
    spoke.rotation.z = angle;
    wheelPivot.add(spoke);
  }
  group.add(wheelPivot);
}

function buildBattery4xAA(group: THREE.Group, part: CircuitPartInstance): void {
  const holderMat = new THREE.MeshStandardMaterial({
    color: '#171a20',
    bumpMap: getMattePlasticGrainTexture(),
    bumpScale: 0.06,
    roughness: 0.54,
    metalness: 0.06,
  });

  // Bandeja aberta: fundo, paredes e divisórias baixas entre as pilhas
  const addTray = (w: number, h: number, d: number, x: number, z: number) => {
    const wall = new THREE.Mesh(rbox(w, h, d, 0.6), holderMat);
    wall.position.set(x, h / 2, z);
    wall.userData = { kind: 'part_body', partId: part.instanceId };
    group.add(wall);
  };
  addTray(63.0, 3.0, 58.0, 0, 0);
  addTray(2.0, 13.5, 58.0, -30.5, 0);
  addTray(2.0, 13.5, 58.0, 30.5, 0);
  addTray(63.0, 11.0, 1.8, 0, -28.1);
  addTray(63.0, 11.0, 1.8, 0, 28.1);
  for (const dz of [-13.5, 0, 13.5]) addTray(59.0, 6.5, 1.6, 0, dz);

  // 4 realistic AA cells (copper top + matte black body + silver positive terminal)
  const copperMat = new THREE.MeshStandardMaterial({ color: '#b45309', metalness: 0.72, roughness: 0.28 });
  const cellBodyMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.36, metalness: 0.25 });
  for (let i = 0; i < 4; i++) {
    const cz = -20.25 + i * 13.5;
    const body = new THREE.Mesh(cyl(6.2, 6.2, 36.0, 20), cellBodyMat);
    body.rotation.z = Math.PI / 2;
    body.position.set(-5.0, 9.5, cz);
    body.userData = { kind: 'part_body', partId: part.instanceId };
    group.add(body);

    const copperCap = new THREE.Mesh(cyl(6.25, 6.25, 13.0, 20), copperMat);
    copperCap.rotation.z = Math.PI / 2;
    copperCap.position.set(19.0, 9.5, cz);
    group.add(copperCap);

    const nib = new THREE.Mesh(cyl(2.2, 2.2, 2.2, 14), STEEL_MAT);
    nib.rotation.z = Math.PI / 2;
    nib.position.set(26.2, 9.5, cz);
    group.add(nib);

    const coil = new THREE.Mesh(spring(4.2, 6.0, 4, 0.45), STEEL_MAT);
    coil.position.set(-26.2, 9.5, cz);
    group.add(coil);
  }

  // Red (+6V) & Black (GND) exit terminal blocks on +X
  const redLead = new THREE.Mesh(
    rbox(3.2, 3.0, 3.0),
    new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.4 }),
  );
  redLead.position.set(32.5, 6.0, -5.08);
  group.add(redLead);

  const blkLead = new THREE.Mesh(
    rbox(3.2, 3.0, 3.0),
    new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.4 }),
  );
  blkLead.position.set(32.5, 6.0, 5.08);
  group.add(blkLead);
}

function buildLevelShifter(group: THREE.Group, part: CircuitPartInstance): void {
  const sideMat = new THREE.MeshStandardMaterial({ color: '#1e3a8a', roughness: 0.4 });
  const topMat = new THREE.MeshStandardMaterial({
    map: getLevelShifterSilkscreen(),
    bumpMap: getFr4MicroBumpTexture(),
    bumpScale: 0.04,
    roughness: 0.34,
  });
  const pcb = new THREE.Mesh(rbox(15.2, 1.6, 12.7), [
    sideMat,
    sideMat,
    topMat,
    sideMat,
    sideMat,
    sideMat,
  ]);
  pcb.position.y = 0.8;
  pcb.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(pcb);

  // 4 tiny SOT-23 BSS138 MOSFETs in the middle
  const fetGeo = rbox(1.6, 0.9, 2.4);
  for (let i = 0; i < 4; i++) {
    const fet = new THREE.Mesh(fetGeo, DARK_IC_MAT);
    fet.position.set(-4.5 + i * 3.0, 2.05, 0);
    group.add(fet);
  }
}

const localTexCache = new Map<string, THREE.CanvasTexture>();

function makeCanvasTexture(
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture {
  const cached = localTexCache.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  tex.needsUpdate = true;
  localTexCache.set(key, tex);
  return tex;
}

function getUltrasonicMeshTexture(): THREE.CanvasTexture {
  return makeCanvasTexture('ultrasonic_mesh_v1', 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#8b95a3';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#14181f';
    const step = 12;
    for (let row = 0; row * step < h; row++) {
      for (let col = 0; col * step < w + step; col++) {
        ctx.beginPath();
        ctx.arc(col * step + (row % 2) * (step / 2), row * step, 4.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
}

function getLipo2sLabelTexture(): THREE.CanvasTexture {
  return makeCanvasTexture('lipo2s_label_v1', 512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#14171d';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(18, 18, w - 36, h - 36);
    ctx.fillStyle = '#111827';
    ctx.fillRect(26, 26, w - 52, 62);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LACOR · LiPo 2S', w / 2, 57);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 52px monospace';
    ctx.fillText('7.4V 850mAh', w / 2, 146);
    ctx.font = 'bold 26px monospace';
    ctx.fillText('25C HIGH DISCHARGE · 45g', w / 2, 204);
  });
}

function getIrBarSilkscreenTexture(): THREE.CanvasTexture {
  return makeCanvasTexture('ir_bar_5ch_v2', 512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#151921';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(248,250,252,0.72)';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    // Print cleanly on unobstructed left and right wings (away from center 7-pin header!)
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('LACOR', 22, 34);
    ctx.textAlign = 'right';
    ctx.fillText('5x TCRT5000', w - 22, 34);
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    const labels = ['S1', 'S2', 'S3', 'S4', 'S5'];
    labels.forEach((lbl, idx) => {
      ctx.fillText(lbl, 92 + idx * 82, 114);
    });
  });
}

function getCeramicCap104Texture(): THREE.CanvasTexture {
  return makeCanvasTexture('cap_ceramic_104_v1', 128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w * 0.44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#18181b';
    ctx.font = 'bold 38px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('104', w / 2, h / 2 + 2);
  });
}

function getElectrolyticWrapTexture(uf: number, volts: number): THREE.CanvasTexture {
  return makeCanvasTexture(`cap_elec_${uf}_${volts}`, 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, w, h);
    // Silver negative polarity stripe
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(w - 46, 0, 38, h);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 34px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('−', w - 27, 42);
    ctx.fillText('−', w - 27, 94);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 26px monospace';
    ctx.fillText(`${uf}µF`, 96, 52);
    ctx.font = 'bold 22px monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`${volts}V 105°C`, 96, 88);
  });
}

function buildMiniMotorFa130(group: THREE.Group, part: CircuitPartInstance): void {
  // Exact FA-130 geometry matching reference photo (25.3 x 20.0 x 15.1 mm body + 12 mm Ø2 mm shaft)
  const canMat = new THREE.MeshStandardMaterial({
    color: '#c9d2dc',
    metalness: 0.86,
    roughness: 0.28,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: '#e7e2d3',
    roughness: 0.52,
    metalness: 0.04,
  });

  // Flattened-stadium profile extruded along X (length 23.0 mm)
  const w = 10.0; // half-width (20 mm total along Z)
  const h = 7.55; // half-height (15.1 mm total along Y)
  const shape = new THREE.Shape();
  shape.moveTo(-w + 4.5, -h);
  shape.lineTo(w - 4.5, -h);
  shape.quadraticCurveTo(w, -h, w, 0);
  shape.quadraticCurveTo(w, h, w - 4.5, h);
  shape.lineTo(-w + 4.5, h);
  shape.quadraticCurveTo(-w, h, -w, 0);
  shape.quadraticCurveTo(-w, -h, -w + 4.5, -h);
  shape.closePath();

  const canGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 22.5,
    bevelEnabled: true,
    bevelThickness: 0.6,
    bevelSize: 0.5,
    bevelSegments: 2,
  });
  canGeo.rotateY(Math.PI / 2);
  const can = new THREE.Mesh(canGeo, canMat);
  can.position.set(-10.5, 7.55, 0);
  can.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(can);

  // Twin cooling slots on top face of steel can
  const slotMat = new THREE.MeshStandardMaterial({ color: '#1e242d', roughness: 0.8 });
  for (const sz of [-2.4, 2.4]) {
    const slot = new THREE.Mesh(rbox(2.6, 0.3, 1.4), slotMat);
    slot.position.set(7.5, 15.65, sz);
    group.add(slot);
  }

  // Rear cream-white nylon end-cap (+X side)
  const endCap = new THREE.Mesh(rbox(3.2, 13.8, 18.6), capMat);
  endCap.position.set(13.8, 7.55, 0);
  endCap.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(endCap);
  const rearBoss = new THREE.Mesh(cyl(3.2, 3.6, 1.6, 16), capMat);
  rearBoss.rotation.z = Math.PI / 2;
  rearBoss.position.set(16.0, 7.55, 0);
  group.add(rearBoss);

  // Two brass solder tabs (M_POS at z=-4.5, M_NEG at z=+4.5)
  for (const tz of [-4.5, 4.5]) {
    const tab = new THREE.Mesh(rbox(1.4, 3.4, 2.2), GOLD_MAT);
    tab.position.set(14.5, 8.5, tz);
    group.add(tab);
  }

  // Front bearing boss + Ø2 x 12 mm stainless steel shaft (-X side)
  const frontBoss = new THREE.Mesh(cyl(3.0, 3.3, 1.8, 16), canMat);
  frontBoss.rotation.z = Math.PI / 2;
  frontBoss.position.set(-11.8, 7.55, 0);
  group.add(frontBoss);

  const shaft = new THREE.Mesh(cyl(1.0, 1.0, 12.0, 14), STEEL_MAT);
  shaft.rotation.z = Math.PI / 2;
  shaft.position.set(-18.2, 7.55, 0);
  group.add(shaft);

  // Optional bright yellow 2-blade CW/CCW drone propeller (matching DIY Drone reference photo!)
  if (part.attrs.propeller !== false) {
    const propGroup = new THREE.Group();
    propGroup.position.set(-22.8, 7.55, 0);
    const propMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      roughness: 0.34,
      metalness: 0.06,
    });
    const hub = new THREE.Mesh(cyl(3.2, 3.6, 4.2, 16), propMat);
    hub.rotation.z = Math.PI / 2;
    propGroup.add(hub);
    const nut = new THREE.Mesh(cyl(1.8, 1.8, 1.6, 6), STEEL_MAT);
    nut.rotation.z = Math.PI / 2;
    nut.position.x = -2.6;
    propGroup.add(nut);

    const pitchSign = part.attrs.direction === 'CCW' ? -1 : 1;
    for (const turn of [0, Math.PI]) {
      const blade = new THREE.Mesh(propellerBlade(24.0, pitchSign), propMat);
      blade.rotation.x = turn;
      propGroup.add(blade);
    }
    group.add(propGroup);
  }
}

function buildCeramicCapacitor(group: THREE.Group, part: CircuitPartInstance): void {
  // Twin silver THT leads (5.08 mm pitch: -2.54 / +2.54) extending cleanly up to the raised disc
  for (const lx of [-2.54, 2.54]) {
    const lead = new THREE.Mesh(cyl(0.32, 0.32, 7.2, 8), STEEL_MAT);
    lead.position.set(lx, 3.6, 0);
    group.add(lead);
  }
  // Crisp dipped mustard-amber ceramic disc ("104") raised above Dupont connector hoods!
  const edgeMat = new THREE.MeshStandardMaterial({
    color: '#d97706',
    roughness: 0.34,
    metalness: 0.05,
  });
  const faceMat = new THREE.MeshStandardMaterial({
    map: getCeramicCap104Texture(),
    roughness: 0.36,
    metalness: 0.04,
  });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 3.0, 24), [
    edgeMat,
    faceMat,
    faceMat,
  ]);
  disc.rotation.x = Math.PI / 2;
  disc.position.set(0, 8.8, 0);
  disc.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(disc);
}

function buildElectrolyticCapacitor(group: THREE.Group, part: CircuitPartInstance): void {
  const uf = Number(part.attrs.capacitanceUf ?? 470);
  const volts = Number(part.attrs.voltageRatingV ?? 16);
  // Polarized leads: POS (-1.27), NEG (+1.27)
  for (const lx of [-1.27, 1.27]) {
    const lead = new THREE.Mesh(cyl(0.32, 0.32, 2.4, 8), STEEL_MAT);
    lead.position.set(lx, 1.2, 0);
    group.add(lead);
  }
  const wrapMat = new THREE.MeshStandardMaterial({
    map: getElectrolyticWrapTexture(uf, volts),
    roughness: 0.36,
    metalness: 0.22,
  });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 4.0, 10.2, 24), [
    wrapMat,
    BRUSHED_ALUM_MAT,
    DARK_IC_MAT,
  ]);
  body.position.set(0, 7.2, 0);
  const inner = new THREE.Mesh(can(3.8, 10.6, 0.5), BRUSHED_ALUM_MAT);
  inner.position.set(0, 7.35, 0);
  group.add(inner);
  for (const rot of [0, Math.PI / 2]) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.06, 0.3), DARK_IC_MAT);
    vent.rotation.y = rot;
    vent.position.set(0, 12.68, 0);
    group.add(vent);
  }
  body.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(body);
}

function buildLipo2sBattery(group: THREE.Group, part: CircuitPartInstance): void {
  const wrapSide = new THREE.MeshStandardMaterial({ color: '#181c24', roughness: 0.48 });
  const wrapTop = new THREE.MeshStandardMaterial({
    map: getLipo2sLabelTexture(),
    roughness: 0.38,
  });
  const pack = new THREE.Mesh(rbox(55.0, 14.0, 30.0, 2.4), [
    wrapSide,
    wrapSide,
    wrapTop,
    wrapSide,
    wrapSide,
    wrapSide,
  ]);
  pack.position.set(0, 7.0, 0);
  pack.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(pack);

  // Red (+7.4V) and Black (GND) silicone power leads exiting right side
  for (const [lz, col] of [
    [-2.54, '#ef4444'],
    [2.54, '#111827'],
  ] as const) {
    const wire = new THREE.Mesh(
      cyl(0.95, 0.95, 5.5, 10),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 }),
    );
    wire.rotation.z = Math.PI / 2;
    wire.position.set(28.5, 6.0, lz);
    group.add(wire);
  }
  // White 3-pin JST-XH balance connector on side
  const bal = new THREE.Mesh(
    rbox(6.5, 5.0, 9.0),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 }),
  );
  bal.position.set(29.0, 4.5, 9.5);
  group.add(bal);
  for (const dz of [-2.5, 0, 2.5]) {
    const socket = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.6, 1.5), SOCKET_CAVITY_MAT);
    socket.position.set(32.3, 4.5, 9.5 + dz);
    group.add(socket);
  }
  // Fita de fechamento do pacote
  for (const tx of [-24.5, 24.5]) {
    const band = new THREE.Mesh(
      rbox(3.0, 14.2, 30.2, 2.4),
      new THREE.MeshStandardMaterial({ color: '#0f1218', roughness: 0.32 }),
    );
    band.position.set(tx, 7.0, 0);
    group.add(band);
  }
}

function buildIrLineBar5Ch(group: THREE.Group, part: CircuitPartInstance): void {
  const pcbSide = new THREE.MeshStandardMaterial({ color: '#11141a', roughness: 0.55 });
  const pcbTop = new THREE.MeshStandardMaterial({
    map: getIrBarSilkscreenTexture(),
    roughness: 0.36,
  });
  const pcb = new THREE.Mesh(pcbPlate(66.0, 16.0, [[-28, 0, 1.6], [28, 0, 1.6]]), [pcbTop, pcbSide]);
  pcb.position.set(0, 1.2, 0);
  pcb.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(pcb);

  // 5 TCRT5000 optical sensors along front edge + 5 green indicator LEDs
  const tcrtMat = new THREE.MeshStandardMaterial({ color: '#14171d', roughness: 0.5 });
  const irEmitMat = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.25 });
  const irRecvMat = new THREE.MeshStandardMaterial({ color: '#090b0f', roughness: 0.2 });
  const smdLedMat = new THREE.MeshStandardMaterial({
    color: '#22c55e',
    emissive: '#22c55e',
    emissiveIntensity: 0.7,
  });

  for (let i = 0; i < 5; i++) {
    const sx = (i - 2) * 11.5;
    const housing = new THREE.Mesh(rbox(8.5, 5.2, 5.2), tcrtMat);
    housing.position.set(sx, 4.6, 4.2);
    group.add(housing);
    const emit = new THREE.Mesh(cyl(1.3, 1.3, 1.4, 12), irEmitMat);
    emit.position.set(sx - 1.9, 7.3, 4.2);
    group.add(emit);
    const recv = new THREE.Mesh(cyl(1.3, 1.3, 1.4, 12), irRecvMat);
    recv.position.set(sx + 1.9, 7.3, 4.2);
    group.add(recv);
    const led = new THREE.Mesh(rbox(1.8, 0.7, 1.2), smdLedMat);
    led.position.set(sx, 2.3, -1.2);
    group.add(led);
  }

  // 7-pin header block along rear edge (VCC, GND, S1..S5)
  const hdr = new THREE.Mesh(rbox(18.2, 2.6, 2.5), HEADER_PLASTIC_MAT);
  hdr.position.set(0, 3.2, -6.0);
  group.add(hdr);

  // Gold M3 mounting rings on left/right ends
  const ringGeo = new THREE.RingGeometry(1.6, 2.6, 16);
  ringGeo.rotateX(-Math.PI / 2);
  for (const hx of [-28.0, 28.0]) {
    const ring = new THREE.Mesh(ringGeo, GOLD_MAT);
    ring.position.set(hx, 2.08, 0);
    group.add(ring);
  }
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
      buildLed5mm(group, part, ledState, viewMode);
      break;
    case 'passive.resistor.tht':
      buildResistor(group, part, viewMode);
      break;
    case 'sensor.sht31':
      buildSht31(group, part);
      break;
    case 'actuator.servo.mg995':
      buildServoMg995(group, part, viewMode);
      break;
    case 'input.button.tactile':
      buildTactileButton(group, part);
      break;
    case 'indicator.buzzer.piezo':
      buildPiezoBuzzer(group, part);
      break;
    case 'display.oled.ssd1306':
      buildOledSsd1306(group, part);
      break;
    case 'sensor.hcsr04':
      buildHcsr04(group, part);
      break;
    case 'sensor.color.tcs3200':
      buildColorSensor(group, part);
      break;
    case 'input.potentiometer.10k':
      buildPotentiometer(group, part);
      break;
    case 'sensor.light.ky018':
      buildSmallModule(group, part, manifest, '#15181d', (add) => {
        add(cyl(2.55, 2.55, 2.1, 28), new THREE.MeshStandardMaterial({ color: '#d9a441', roughness: 0.5 }), 0, 4.6, -5);
        // Trilha em zigue-zague do LDR
        const track = new THREE.MeshStandardMaterial({ color: '#7c2d12', roughness: 0.6 });
        for (let i = 0; i < 5; i++) add(rbox(3.2, 0.16, 0.34), track, i % 2 ? 0.35 : -0.35, 5.7, -6.5 + i * 0.75);
        add(rbox(1.6, 0.6, 3.2), DARK_IC_MAT, 3.6, 1.9, 1.5);
      });
      break;
    case 'sensor.pir.hcsr501':
      buildSmallModule(group, part, manifest, '#14532d', (add) => {
        const lens = new THREE.MeshPhysicalMaterial({ color: '#f1f5f9', roughness: 0.35, transmission: 0.25, thickness: 2 });
        add(rbox(23, 3.4, 19.6), lens, 0, 3.3, -2);
        add(new THREE.SphereGeometry(9.7, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#eef2f6', roughness: 0.4, flatShading: true }), 0, 5, -2).scale.y = 2;
        for (const x of [-13.6, 13.6]) add(cyl(1.9, 1.9, 1.4, 18), new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.5 }), x, 2.3, 8);
      });
      break;
    case 'sensor.ir.fc51':
      buildSmallModule(group, part, manifest, '#1e3a8a', (add) => {
        for (const [x, color] of [[-3.2, '#dbe4ee'], [3.2, '#17191d']] as const) {
          const lamp = new THREE.MeshStandardMaterial({ color, roughness: 0.2 });
          add(cyl(2.4, 2.4, 4.2, 24), lamp, x, 4, -13.2).rotation.x = Math.PI / 2;
          add(new THREE.SphereGeometry(2.4, 20, 12), lamp, x, 4, -15.3);
        }
        add(rbox(6.6, 4, 6.6), new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.45 }), 0, 3.6, 3);
        add(cyl(1.5, 1.5, 0.5, 18), BRUSHED_ALUM_MAT, 0, 5.8, 3);
        add(rbox(4.8, 1.4, 3.8), DARK_IC_MAT, 0, 2.3, 9);
      });
      break;
    case 'sensor.camera.serial':
      buildSmallModule(group, part, manifest, '#16181c', (add) => {
        const barrel = new THREE.MeshStandardMaterial({ color: '#23272e', roughness: 0.55 });
        add(rbox(16, 5, 16), barrel, 0, 4.1, -5);
        add(cyl(7, 7, 12, 36), barrel, 0, 12.5, -5);
        add(cyl(7.5, 7.5, 3, 36), barrel, 0, 17, -5);
        add(cyl(5, 5, 0.3, 32), new THREE.MeshPhysicalMaterial({ color: '#3b82f6', roughness: 0.08, clearcoat: 1 }), 0, 18.6, -5);
        add(rbox(9, 2, 9), DARK_IC_MAT, 0, 2.6, 11);
        for (const x of [-13, 13]) add(rbox(3, 1.2, 1.6), new THREE.MeshStandardMaterial({ color: '#e2e8f0', emissive: '#e0f2fe', emissiveIntensity: 0.4 }), x, 2.2, -12);
      });
      break;
    case 'input.joystick.ky023':
      buildSmallModule(group, part, manifest, '#111318', (add) => {
        add(rbox(16, 11, 16), BRUSHED_ALUM_MAT, 0, 7.1, -2);
        for (const [x, z] of [[-9.6, -2], [0, -11.6]]) add(rbox(x ? 3.4 : 10, 9, x ? 10 : 3.4), new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.5 }), x, 6.6, z);
        const stick = new THREE.Group();
        stick.position.set(0, 11, -2);
        stick.rotation.z = -((Number(part.attrs.xPct ?? 50) - 50) / 50) * 0.42;
        stick.rotation.x = ((Number(part.attrs.yPct ?? 50) - 50) / 50) * 0.42;
        const press = part.attrs.pressed ? -1.2 : 0;
        const black = new THREE.MeshStandardMaterial({ color: '#1b1e24', roughness: 0.6 });
        stick.add(add(cyl(2, 2, 12, 20), black, 0, 6 + press, 0));
        stick.add(add(cyl(9.5, 8.6, 4.4, 40), black, 0, 14.5 + press, 0));
        stick.add(add(new THREE.SphereGeometry(9.5, 36, 12, 0, Math.PI * 2, 0, Math.PI / 2), black, 0, 16.6 + press, 0));
        stick.children[2].scale.y = 0.36;
        group.add(stick);
      });
      break;
    case 'driver.l298n':
      buildL298n(group, part);
      break;
    case 'actuator.motor.tt':
      buildMotorTt(group, part);
      break;
    case 'power.battery.4xaa':
      buildBattery4xAA(group, part);
      break;
    case 'module.level_shifter.4ch':
      buildLevelShifter(group, part);
      break;
    case 'actuator.motor.fa130':
      buildMiniMotorFa130(group, part);
      break;
    case 'passive.capacitor.ceramic':
      buildCeramicCapacitor(group, part);
      break;
    case 'passive.capacitor.electrolytic':
      buildElectrolyticCapacitor(group, part);
      break;
    case 'power.battery.lipo2s':
      buildLipo2sBattery(group, part);
      break;
    case 'sensor.ir.line_5ch':
      buildIrLineBar5Ch(group, part);
      break;
    default: {
      if (hasLook(manifest.id)) buildMorePart(group, part, manifest, makeCanvasTexture);
      else buildCustomPart(group, part, manifest);
    }
  }

  // Peça mecânica não recebe fio
  if (!manifest.id.startsWith('mech.')) addPinHitboxes(group, part, manifest, viewMode);

  // Enable realistic shadows on solid geometry (excluding transparent LED dome & hitboxes)
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj.visible) {
      const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      if (mat && !mat.transparent) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    }
  });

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

const THT_BREADBOARD_PARTS = new Set([
  'passive.resistor.tht',
  'passive.capacitor.ceramic',
  'passive.capacitor.electrolytic',
  'indicator.led.5mm',
  'input.button.tactile',
  'indicator.buzzer.piezo',
  ...LEADED_PARTS,
]);

export function getPartBaseYOffset(
  part: CircuitPartInstance,
  allParts: CircuitPartInstance[],
): number {
  if (!THT_BREADBOARD_PARTS.has(part.componentId)) {
    return 0;
  }
  const [px, pz] = part.positionMm;
  for (const other of allParts) {
    if (other.componentId !== 'base.breadboard.400') continue;
    const [bx, bz] = other.positionMm;
    if (Math.abs(px - bx) <= 41 && Math.abs(pz - bz) <= 27.5) {
      return 8.4;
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

const breadboardPinMapCache = new WeakMap<ComponentManifest, Map<string, PinSpec>>();

function getBreadboardPinMap(manifest: ComponentManifest): Map<string, PinSpec> {
  let map = breadboardPinMapCache.get(manifest);
  if (!map) {
    map = new Map(manifest.pins.map((p) => [p.id, p]));
    breadboardPinMapCache.set(manifest, map);
  }
  return map;
}

/**
 * O(1) arithmetic hole hit-tester for base.breadboard.400.
 * Transforms world (X, Z) into breadboard local space and resolves the exact socket within 1.15 mm.
 */
export function findBreadboardHoleAtWorldXZ(
  part: CircuitPartInstance,
  manifest: ComponentManifest,
  worldX: number,
  worldZ: number,
): PinSpec | null {
  if (manifest.id !== 'base.breadboard.400') return null;

  const dx = worldX - part.positionMm[0];
  const dz = worldZ - part.positionMm[1];
  const invRad = THREE.MathUtils.degToRad(part.rotationDeg);
  const cos = Math.cos(invRad);
  const sin = Math.sin(invRad);
  const lx = dx * cos + dz * sin;
  const lz = -dx * sin + dz * cos;

  const PITCH = 2.54;
  const TOL = 1.15;
  const pinMap = getBreadboardPinMap(manifest);

  // Power rails (25 holes each, centered at X = -30.48..+30.48)
  const railZMap: Array<[number, string]> = [
    [-22.86, 'tp'],
    [-20.32, 'tn'],
    [20.32, 'bp'],
    [22.86, 'bn'],
  ];
  for (const [rz, prefix] of railZMap) {
    if (Math.abs(lz - rz) <= TOL) {
      const idx = Math.round((lx + 30.48) / PITCH) + 1;
      if (idx >= 1 && idx <= 25) {
        const expectedX = -30.48 + (idx - 1) * PITCH;
        if (Math.abs(lx - expectedX) <= TOL) {
          return pinMap.get(`${prefix}_${idx}`) ?? null;
        }
      }
      return null;
    }
  }

  // Main matrix (30 columns, rows a-e top and f-j bottom)
  const col = Math.round((lx + 36.83) / PITCH) + 1;
  if (col < 1 || col > 30) return null;
  const expectedX = -36.83 + (col - 1) * PITCH;
  if (Math.abs(lx - expectedX) > TOL) return null;

  if (lz < 0) {
    const rowIdx = Math.round((-lz - 3.81) / PITCH);
    if (rowIdx >= 0 && rowIdx <= 4) {
      const expectedZ = -(3.81 + rowIdx * PITCH);
      if (Math.abs(lz - expectedZ) <= TOL) {
        const topRows = ['e', 'd', 'c', 'b', 'a'];
        return pinMap.get(`${topRows[rowIdx]}${col}`) ?? null;
      }
    }
  } else {
    const rowIdx = Math.round((lz - 3.81) / PITCH);
    if (rowIdx >= 0 && rowIdx <= 4) {
      const expectedZ = 3.81 + rowIdx * PITCH;
      if (Math.abs(lz - expectedZ) <= TOL) {
        const botRows = ['f', 'g', 'h', 'i', 'j'];
        return pinMap.get(`${botRows[rowIdx]}${col}`) ?? null;
      }
    }
  }

  return null;
}

export function formatBreadboardGroupLabel(group: string): string {
  if (group === 'rail_top_pos') return 'Trilho + Superior';
  if (group === 'rail_top_neg') return 'Trilho − Superior';
  if (group === 'rail_bot_pos') return 'Trilho + Inferior';
  if (group === 'rail_bot_neg') return 'Trilho − Inferior';
  const match = /^col_(\d+)_(top|bot)$/.exec(group);
  if (match) {
    return `Coluna ${match[1]} (${match[2] === 'top' ? 'A–E' : 'F–J'})`;
  }
  return group;
}

/**
 * Snaps THT parts (Resistor / LED) directly onto exact breadboard sockets when dragged over a breadboard.
 */
/** As duas fileiras caem em furos com a peça bem no meio da protoboard? */
const rowsOnGrid = (rows: Set<number>): boolean => [...rows].every((z) => Math.abs((((Math.abs(z) - 3.81) / 2.54) % 1) - 0) < 0.05);

export function snapPartToBreadboardIfOver(
  part: CircuitPartInstance,
  rawPos: [number, number],
  allParts: CircuitPartInstance[],
): { pos: [number, number]; snappedToBreadboard: boolean } {
  const isTht = THT_BREADBOARD_PARTS.has(part.componentId);
  if (isTht) {
    const PITCH = 2.54;
    for (const other of allParts) {
      if (other.componentId !== 'base.breadboard.400') continue;
      if (other.rotationDeg !== 0 && other.rotationDeg !== 180) continue;
      const [bx, bz] = other.positionMm;
      const lx = rawPos[0] - bx;
      const lz = rawPos[1] - bz;
      if (Math.abs(lx) <= 40 && Math.abs(lz) <= 26) {
        const pins = CATALOG_BY_ID[part.componentId]?.pins ?? [];
        // Pernas em meio passo: o centro da peça cai entre duas colunas
        const isHalfCol = pins.length > 0 && Math.abs((Math.abs(pins[0].posMm[0]) / PITCH) % 1 - 0.5) < 0.2;
        const isButton = part.componentId === 'input.button.tactile';
        const horizontal = part.rotationDeg % 180 === 0;
        let snappedLx: number;
        if (isHalfCol && horizontal) {
          // LED (-1.27/+1.27) & Buzzer (-3.81/+3.81) have odd half-pitch spacing
          const colBase = Math.max(1, Math.min(29, Math.round((lx + 36.83) / PITCH - 0.5) + 1));
          snappedLx = -36.83 + (colBase - 0.5) * PITCH;
        } else {
          const col = Math.max(1, Math.min(30, Math.round((lx + 36.83) / PITCH) + 1));
          snappedLx = -36.83 + (col - 1) * PITCH;
        }
        // Tactile button straddles the center channel (z = 0 -> pins at -3.81 & +3.81 = rows e & f!)
        if (isButton && Math.abs(lz) < 5.0) {
          return {
            pos: [Number((bx + snappedLx).toFixed(2)), Number(bz.toFixed(2))],
            snappedToBreadboard: true,
          };
        }
        // Placas e displays com duas fileiras de pernas ficam sobre o canal central
        const rows = new Set(pins.map((p) => p.posMm[2]));
        if (!isButton && LEADED_PARTS.has(part.componentId) && rows.size === 2) {
          return { pos: [Number((bx + snappedLx).toFixed(2)), Number((bz + 1.27 * (rowsOnGrid(rows) ? 0 : 1)).toFixed(2))], snappedToBreadboard: true };
        }
        // Snap Z to closest main row (a-e or f-j)
        const candidateRows = [
          -13.97, -11.43, -8.89, -6.35, -3.81, 3.81, 6.35, 8.89, 11.43, 13.97,
        ];
        let bestLz = candidateRows[0];
        let bestDist = Infinity;
        for (const r of candidateRows) {
          const d = Math.abs(lz - r);
          if (d < bestDist) {
            bestDist = d;
            bestLz = r;
          }
        }
        return {
          pos: [Number((bx + snappedLx).toFixed(2)), Number((bz + bestLz).toFixed(2))],
          snappedToBreadboard: true,
        };
      }
    }
  }

  return {
    pos: [
      Number((Math.round(rawPos[0] / 2.54) * 2.54).toFixed(2)),
      Number((Math.round(rawPos[1] / 2.54) * 2.54).toFixed(2)),
    ],
    snappedToBreadboard: false,
  };
}
