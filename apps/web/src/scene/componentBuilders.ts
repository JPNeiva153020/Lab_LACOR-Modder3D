import * as THREE from 'three';
import type { CircuitPartInstance, ComponentManifest } from '@lacor/schema';
import { getResistorColorBands } from '@lacor/catalog';
import type { LedEvalState, PartAlertKind } from '@lacor/circuit-core';
import {
  getArduinoUnoSilkscreen,
  getBreadboardTexture,
  getDipChipTexture,
  getEspShieldTexture,
  getHeltecOledTexture,
  getHeltecSilkscreen,
  getMg995LabelTexture,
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

const LED_CRYSTAL_HEX: Record<string, string> = {
  red: '#dc2626',
  green: '#16a34a',
  blue: '#2563eb',
  yellow: '#eab308',
};

const LED_EMISSIVE_HEX: Record<string, string> = {
  red: '#ff1e1e',
  green: '#22ff55',
  blue: '#3b82f6',
  yellow: '#facc15',
};

/**
 * Recomputes top-down planar UVs directly from final world-aligned (x, z) coordinates
 * so silkscreen CanvasTextures align sub-millimeter accurately on ExtrudeGeometry.
 */
function applyPlanarTopUVs(geometry: THREE.BufferGeometry, width: number, depth: number): void {
  const pos = geometry.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    uv[i * 2] = (x + width / 2) / width;
    uv[i * 2 + 1] = 1 - (z + depth / 2) / depth;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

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
  const dot2dGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.5, 10);

  for (const pin of manifest.pins) {
    if (isUno) {
      // Authentic female socket cavity on top of black header
      const cavity = new THREE.Mesh(cavityGeo, SOCKET_CAVITY_MAT);
      cavity.position.set(pin.posMm[0], pin.posMm[1], pin.posMm[2]);
      cavity.userData = { kind: 'pin', partId: part.instanceId, pinId: pin.id };
      group.add(cavity);

      if (viewMode === '2d') {
        const isPower = pin.type === 'power';
        const isGnd = pin.type === 'ground';
        const dot = new THREE.Mesh(
          dot2dGeo,
          new THREE.MeshBasicMaterial({
            color: isPower ? '#ef4444' : isGnd ? '#64748b' : '#facc15',
          }),
        );
        dot.position.set(pin.posMm[0], pin.posMm[1] + 0.25, pin.posMm[2]);
        group.add(dot);
      }
    } else if (manifest.id === 'board.heltec.lora32_v3' || manifest.id === 'sensor.sht31') {
      // Male gold header pin + silver solder fillet cone
      const mPin = new THREE.Mesh(malePinGeo, GOLD_MAT);
      mPin.position.set(pin.posMm[0], pin.posMm[1] + 0.6, pin.posMm[2]);
      mPin.userData = { kind: 'pin', partId: part.instanceId, pinId: pin.id };
      group.add(mPin);

      const solder = new THREE.Mesh(solderConeGeo, SOLDER_MAT);
      solder.position.set(pin.posMm[0], 1.9, pin.posMm[2]);
      group.add(solder);
    }

    const hit = new THREE.Mesh(hitGeo, hitMat);
    hit.position.set(pin.posMm[0], pin.posMm[1] + 0.3, pin.posMm[2]);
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
    roughness: 0.38,
    metalness: 0.08,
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
  const usbShell = new THREE.Mesh(new THREE.BoxGeometry(16.2, 10.8, 12.0), STEEL_MAT);
  usbShell.position.y = 5.4;
  usbGroup.add(usbShell);
  const usbCavity = new THREE.Mesh(new THREE.BoxGeometry(0.8, 7.6, 8.4), SOCKET_CAVITY_MAT);
  usbCavity.position.set(-7.85, 5.4, 0);
  usbGroup.add(usbCavity);
  const usbTongue = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 2.4, 5.6),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.4 }),
  );
  usbTongue.position.set(-7.5, 5.4, 0);
  usbGroup.add(usbTongue);
  group.add(usbGroup);

  // Realistic DC Barrel Jack P4 (hollow cylinder + metallic center pin)
  const dcGroup = new THREE.Group();
  dcGroup.position.set(-hw + 6.4, pcbH, 18.0);
  const dcBody = new THREE.Mesh(new THREE.BoxGeometry(14.2, 10.8, 9.0), HEADER_PLASTIC_MAT);
  dcBody.position.y = 5.4;
  dcGroup.add(dcBody);
  const dcHole = new THREE.Mesh(
    new THREE.CylinderGeometry(3.1, 3.1, 1.0, 18),
    SOCKET_CAVITY_MAT,
  );
  dcHole.rotation.z = Math.PI / 2;
  dcHole.position.set(-6.8, 5.6, 0);
  dcGroup.add(dcHole);
  const dcPin = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 2.4, 12), STEEL_MAT);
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
    const base = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.7, 6.6), HEADER_PLASTIC_MAT);
    base.position.set(cx, pcbH + 0.35, cz);
    group.add(base);
    const can = new THREE.Mesh(new THREE.CylinderGeometry(3.05, 3.05, 5.2, 22), BRUSHED_ALUM_MAT);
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
  const regBody = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.7, 3.5), DARK_IC_MAT);
  regBody.position.set(-18.5, pcbH + 0.85, 17.5);
  group.add(regBody);
  const regTab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.5, 1.8), STEEL_MAT);
  regTab.position.set(-18.5, pcbH + 0.35, 15.1);
  group.add(regTab);

  // ATmega16U2 QFN USB interface chip + 16 MHz oval crystal
  const u2Chip = new THREE.Mesh(new THREE.BoxGeometry(5.0, 1.0, 5.0), DARK_IC_MAT);
  u2Chip.position.set(-15.5, pcbH + 0.5, -13.0);
  u2Chip.rotation.y = Math.PI / 4;
  group.add(u2Chip);

  const xtal = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 3.0, 16), STEEL_MAT);
  xtal.scale.set(2.4, 1, 1);
  xtal.position.set(-15.5, pcbH + 1.5, -4.5);
  group.add(xtal);

  // ATmega328P DIP-28: socket + laser-etched body + 28 metallic legs via InstancedMesh
  const dipSocket = new THREE.Mesh(new THREE.BoxGeometry(36.0, 2.2, 9.6), HEADER_PLASTIC_MAT);
  dipSocket.position.set(8.5, pcbH + 1.1, 8.2);
  group.add(dipSocket);

  const dipTopMat = new THREE.MeshStandardMaterial({
    map: getDipChipTexture(),
    roughness: 0.45,
    metalness: 0.1,
  });
  const dipChip = new THREE.Mesh(new THREE.BoxGeometry(35.0, 3.2, 7.6), [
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
  const legGeo = new THREE.BoxGeometry(0.65, 2.6, 0.9);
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
    const base = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.4, 7.6), HEADER_PLASTIC_MAT);
    base.position.set(cx, pcbH + 1.2, cz);
    group.add(base);
    const pGeo = new THREE.BoxGeometry(0.64, 7.2, 0.64);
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
  const rstBase = new THREE.Mesh(new THREE.BoxGeometry(6.0, 2.2, 6.0), STEEL_MAT);
  rstBase.position.set(-25.8, pcbH + 1.1, -21.0);
  group.add(rstBase);
  const rstCap = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 1.9, 1.6, 18),
    new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.35 }),
  );
  rstCap.position.set(-25.8, pcbH + 2.9, -21.0);
  group.add(rstCap);

  // Female header blocks (clean matte black plastic housings)
  const addHeaderBlock = (x: number, z: number, lenMm: number) => {
    const h = new THREE.Mesh(new THREE.BoxGeometry(lenMm, 8.5, 2.54), HEADER_PLASTIC_MAT);
    h.position.set(x, pcbH + 4.25, z);
    group.add(h);
  };
  addHeaderBlock(-5.08, -24.16, 18.2);
  addHeaderBlock(12.7, -24.16, 15.6);
  addHeaderBlock(-2.54, 24.16, 18.2);
  addHeaderBlock(16.51, 24.16, 15.6);

  // SMD 0805 LEDs (ON green, L amber live-driven, TX/RX subtle)
  const addSmdLed = (x: number, z: number, color: string, intensity: number, dynamicRole?: string) => {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.55, 1.3),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.5 }),
    );
    base.position.set(x, pcbH + 0.28, z);
    group.add(base);
    const lens = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.65, 1.0),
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

  // USB-C port with hollow dark interior
  const usbc = new THREE.Mesh(new THREE.BoxGeometry(7.6, 3.2, 9.0), STEEL_MAT);
  usbc.position.set(-w / 2 + 3.0, pcbH + 1.6, 0);
  group.add(usbc);
  const usbcHole = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.8, 6.8), SOCKET_CAVITY_MAT);
  usbcHole.position.set(-w / 2 - 0.65, pcbH + 1.6, 0);
  group.add(usbcHole);

  // Silver RF/MCU metal shield engraved "ESP32-S3 · LoRa SX1262"
  const shieldTopMat = new THREE.MeshStandardMaterial({
    map: getEspShieldTexture(),
    metalness: 0.85,
    roughness: 0.28,
  });
  const shield = new THREE.Mesh(new THREE.BoxGeometry(13.5, 2.4, 13.5), [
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
  const stripGeo = new THREE.BoxGeometry(23.5, 2.2, 2.4);
  const stripT = new THREE.Mesh(stripGeo, HEADER_PLASTIC_MAT);
  stripT.position.set(0, pcbH + 1.1, -10.16);
  group.add(stripT);
  const stripB = new THREE.Mesh(stripGeo, HEADER_PLASTIC_MAT);
  stripB.position.set(0, pcbH + 1.1, 10.16);
  group.add(stripB);

  // 0.96" OLED assembly: plastic carrier + dark glass bezel + crisp emissive screen + copper FPC ribbon
  const oledHolder = new THREE.Mesh(new THREE.BoxGeometry(25.0, 3.8, 14.8), HEADER_PLASTIC_MAT);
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
  const fpc = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 9.5), COPPER_MAT);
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
  const ufl = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 1.4, 14), GOLD_MAT);
  ufl.position.set(w / 2 - 4.0, pcbH + 0.7, 1.0);
  group.add(ufl);

  const jst = new THREE.Mesh(
    new THREE.BoxGeometry(5.0, 2.8, 4.2),
    new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.4 }),
  );
  jst.position.set(-w / 2 + 8.5, pcbH + 1.4, 7.6);
  group.add(jst);

  // 2 SMD Tactile buttons (RST & PRG)
  for (const bz of [-4.2, 4.2]) {
    const bBody = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 2.4), STEEL_MAT);
    bBody.position.set(w / 2 - 4.2, pcbH + 0.6, bz);
    group.add(bBody);
    const bBtn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.7, 0.7, 0.7, 10),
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

  // Subtle recessed dark groove along center channel
  const channel = new THREE.Mesh(
    new THREE.BoxGeometry(w - 4, 0.5, 2.6),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.7 }),
  );
  channel.position.set(0, h - 0.15, 0);
  group.add(channel);

  // Iconic dovetail interlocking tabs on the sides
  const tabGeo = new THREE.BoxGeometry(2.2, 5.2, 5.0);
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
  ledState?: LedEvalState,
): void {
  const colorKey = String(part.attrs.color ?? 'red');
  const crystalHex = LED_CRYSTAL_HEX[colorKey] ?? LED_CRYSTAL_HEX.red;
  const emissiveHex = LED_EMISSIVE_HEX[colorKey] ?? LED_EMISSIVE_HEX.red;
  const brightness = ledState?.brightness ?? 0.25;
  const burning = ledState?.burning ?? false;

  // Rectangular metallic leads (anode longer/bent slightly)
  const legA = new THREE.Mesh(new THREE.BoxGeometry(0.45, 6.2, 0.45), STEEL_MAT);
  legA.position.set(-1.27, 3.1, 0);
  group.add(legA);

  const legC = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.4, 0.45), STEEL_MAT);
  legC.position.set(1.27, 2.7, 0);
  group.add(legC);

  // Visible internal metal electrodes (anode post + cathode anvil cup) inside acrylic lens!
  const innerPost = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.2, 0.35), STEEL_MAT);
  innerPost.position.set(-0.95, 7.8, 0);
  group.add(innerPost);

  const innerAnvil = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.4, 0.42), STEEL_MAT);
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
}

function buildResistor(group: THREE.Group, part: CircuitPartInstance): void {
  const ohms = Number(part.attrs.resistanceOhms ?? 220);
  const bands = getResistorColorBands(ohms);

  // Smooth bent metallic lead wire via TubeGeometry (authentic U-bent THT leads)
  const leadCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-5.08, 0.0, 0),
    new THREE.Vector3(-5.08, 3.2, 0),
    new THREE.Vector3(-4.6, 3.85, 0),
    new THREE.Vector3(4.6, 3.85, 0),
    new THREE.Vector3(5.08, 3.2, 0),
    new THREE.Vector3(5.08, 0.0, 0),
  ]);
  const leadMesh = new THREE.Mesh(new THREE.TubeGeometry(leadCurve, 32, 0.28, 8, false), STEEL_MAT);
  group.add(leadMesh);

  // Classic "dog-bone" lathe ceramic resistor body (wider end caps, tapered waist)
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.28, -3.3),
    new THREE.Vector2(1.15, -3.2),
    new THREE.Vector2(1.32, -2.5),
    new THREE.Vector2(1.22, -1.7),
    new THREE.Vector2(1.08, -1.1),
    new THREE.Vector2(1.08, 1.1),
    new THREE.Vector2(1.22, 1.7),
    new THREE.Vector2(1.32, 2.5),
    new THREE.Vector2(1.15, 3.2),
    new THREE.Vector2(0.28, 3.3),
  ];
  const bodyGeo = new THREE.LatheGeometry(profile, 24);
  bodyGeo.rotateZ(-Math.PI / 2);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: '#d8bc8e',
    roughness: 0.36,
    metalness: 0.04,
  });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.set(0, 3.85, 0);
  body.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(body);

  // 4 crisp color bands hugging the dog-bone contour
  const bandSpecs: Array<{ x: number; r: number }> = [
    { x: -2.05, r: 1.28 },
    { x: -0.75, r: 1.12 },
    { x: 0.55, r: 1.12 },
    { x: 2.05, r: 1.28 },
  ];
  bands.forEach((band, idx) => {
    const spec = bandSpecs[idx];
    const bandMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(spec.r, spec.r, 0.56, 22),
      new THREE.MeshStandardMaterial({
        color: band.hex,
        roughness: idx === 3 ? 0.25 : 0.34,
        metalness: idx === 3 ? 0.8 : 0.06,
      }),
    );
    bandMesh.rotation.z = Math.PI / 2;
    bandMesh.position.set(spec.x, 3.85, 0);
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
    roughness: 0.38,
    metalness: 0.08,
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
    new THREE.BoxGeometry(2.8, 0.95, 2.8),
    new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.32 }),
  );
  sensorPkg.position.set(0, pcbH + 0.5, -1.2);
  group.add(sensorPkg);

  const membrane = new THREE.Mesh(
    new THREE.CylinderGeometry(0.82, 0.82, 0.18, 16),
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
      new THREE.BoxGeometry(1.5, 0.55, 0.85),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 }),
    );
    smdBody.position.set(sx, pcbH + 0.3, sz);
    group.add(smdBody);
    for (const side of [-0.7, 0.7]) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.6, 0.9), STEEL_MAT);
      cap.position.set(sx + side, pcbH + 0.3, sz);
      group.add(cap);
    }
  }

  // Black header insulator strip
  const hdr = new THREE.Mesh(new THREE.BoxGeometry(10.4, 2.2, 2.4), HEADER_PLASTIC_MAT);
  hdr.position.set(0, pcbH + 1.1, 4.5);
  group.add(hdr);
}

function buildServoMg995(group: THREE.Group, part: CircuitPartInstance): void {
  const angleDeg = Number(part.attrs.angleDeg ?? 90);

  // Lower case + mid case + top gearbox cap in technical graphite (clearly legible!)
  const lowerCase = new THREE.Mesh(new THREE.BoxGeometry(40.7, 9.5, 19.7), SERVO_CAP_MAT);
  lowerCase.position.y = 4.75;
  lowerCase.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(lowerCase);

  const labelMat = new THREE.MeshStandardMaterial({
    map: getMg995LabelTexture(),
    roughness: 0.32,
    metalness: 0.15,
  });
  // Lower body below mounting flange (y: 9.5..27.0) holds the full unobstructed MG995 label!
  const midCase = new THREE.Mesh(new THREE.BoxGeometry(40.7, 17.5, 19.7), [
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
  const upperMid = new THREE.Mesh(new THREE.BoxGeometry(40.7, 7.2, 19.7), SERVO_BODY_MAT);
  upperMid.position.y = 30.6;
  upperMid.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(upperMid);

  // Top gearbox cap + stepped gear boss
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(40.7, 5.2, 19.7), SERVO_CAP_MAT);
  topCap.position.y = 36.8;
  topCap.userData = { kind: 'part_body', partId: part.instanceId };
  group.add(topCap);

  const gearBoss = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.6, 2.4, 24), SERVO_CAP_MAT);
  gearBoss.position.set(10.0, 40.4, 0);
  group.add(gearBoss);

  // 4 stainless corner screws on top cap
  const screwGeo = new THREE.CylinderGeometry(1.15, 1.15, 0.8, 12);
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
  const grommet = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.2, 7.6), HEADER_PLASTIC_MAT);
  grommet.position.set(-21.0, 6.0, 0);
  group.add(grommet);
  const ribbonColors: Array<[number, string]> = [
    [-2.54, '#7c3f1d'],
    [0, '#dc2626'],
    [2.54, '#f97316'],
  ];
  for (const [rz, col] of ribbonColors) {
    const lead = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.65, 4.5, 10),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 }),
    );
    lead.rotation.z = Math.PI / 2;
    lead.position.set(-23.2, 6.0, rz);
    group.add(lead);
  }

  // Output splined brass shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.0, 3.8, 20), GOLD_MAT);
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
  const hornScrew = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 1.6, 16), STEEL_MAT);
  hornScrew.position.y = 1.4;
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
        HEADER_PLASTIC_MAT,
      );
      fallback.position.y = manifest.physical.dimensionsMm.height / 2;
      group.add(fallback);
    }
  }

  addPinHitboxes(group, part, manifest, viewMode);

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
