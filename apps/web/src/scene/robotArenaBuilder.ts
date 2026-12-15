import * as THREE from 'three';
import type { CadEvalResult } from '@lacor/cad-kernel';
import {
  CHASSIS_MATERIALS,
  FLOOR_MATERIALS,
  FTC_ARENA_SIZE_M,
  FTC_BALL_RADIUS_M,
  FTC_TRUSS_Z_M,
  RAMP_LENGTH_M,
  RAMP_START_Z_M,
  RAMP_WIDTH_M,
  SUMO_DOHYO_HEIGHT_M,
  SUMO_DOHYO_RADIUS_M,
  TRACK_BOARD_DEPTH_MM,
  TRACK_BOARD_WIDTH_MM,
  TRACK_LINE_WIDTH_MM,
  getTrackCenterlinePoints,
  type RobotArenaConfig,
} from '@lacor/physics-arena';

const texCache = new Map<string, THREE.CanvasTexture>();

function makeTex(
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture {
  const existing = texCache.get(key);
  if (existing) return existing;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  tex.needsUpdate = true;
  texCache.set(key, tex);
  return tex;
}

/**
 * 2x2 diagonal twill Carbon-Fiber weave texture (Video 3 benchmark aesthetic).
 */
function getCarbonFiberTexture(): THREE.CanvasTexture {
  const tex = makeTex('arena_carbon_3k_v1', 128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#14171c';
    ctx.fillRect(0, 0, w, h);
    const cell = 16;
    for (let y = 0; y < h; y += cell) {
      for (let x = 0; x < w; x += cell) {
        const phase = ((x / cell + y / cell) % 2 + 2) % 2;
        const grad = ctx.createLinearGradient(x, y, x + cell, y + cell);
        if (phase === 0) {
          grad.addColorStop(0, '#2a303a');
          grad.addColorStop(0.5, '#191d24');
          grad.addColorStop(1, '#0f1217');
        } else {
          grad.addColorStop(0, '#12151a');
          grad.addColorStop(0.5, '#262c36');
          grad.addColorStop(1, '#151920');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, cell - 1, cell - 1);
      }
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(0.06, 0.06);
  return tex;
}

function getMcuTopTexture(): THREE.CanvasTexture {
  return makeTex('arena_mcu_lf07_v1', 512, 384, (ctx, w, h) => {
    ctx.fillStyle = '#0e7a48';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(248,250,252,0.8)';
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, w - 28, h - 28);

    // Gold pin headers along left/right edges
    for (let i = 0; i < 12; i++) {
      const py = 54 + i * 24;
      ctx.fillStyle = '#d4af37';
      ctx.beginPath();
      ctx.arc(38, py, 7, 0, Math.PI * 2);
      ctx.arc(w - 38, py, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('LACOR LF-07', w / 2, h - 42);
    ctx.fillStyle = '#bbf7d0';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('PID 8-IR · 16MHz', w / 2, 50);
  });
}

function getLipoLabelTexture(shortName: string): THREE.CanvasTexture {
  return makeTex(`arena_batt_${shortName}`, 256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#181c22';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(10, 12, w - 20, h - 24);
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 32px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(shortName.slice(0, 14), w / 2, h / 2);
  });
}

function getLineTrackTexture(floorHex: string): THREE.CanvasTexture {
  return makeTex(`arena_track_v1_${floorHex}`, 2048, 1400, (ctx, w, h) => {
    ctx.fillStyle = floorHex;
    ctx.fillRect(0, 0, w, h);

    // Subtle matte competition board grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 2;
    for (let x = 0; x < w; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 128) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const mmToX = (xMm: number) => ((xMm + TRACK_BOARD_WIDTH_MM / 2) / TRACK_BOARD_WIDTH_MM) * w;
    const mmToY = (zMm: number) => ((zMm + TRACK_BOARD_DEPTH_MM / 2) / TRACK_BOARD_DEPTH_MM) * h;

    // Decorative corner racing chevrons (Video 3 competition board style)
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 8;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(mmToX(-920 + i * 34), mmToY(-620));
      ctx.lineTo(mmToX(-870 + i * 34), mmToY(-570));
      ctx.stroke();
    }

    // Start/Finish checkered marker across the left straight (x = -620, z = +140)
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(mmToX(-690), mmToY(134), mmToX(-550) - mmToX(-690), 12);

    // Exact closed black track line matching lineTrack.ts centerline!
    const pts = getTrackCenterlinePoints(16);
    ctx.strokeStyle = '#14171c';
    ctx.lineWidth = (TRACK_LINE_WIDTH_MM / TRACK_BOARD_WIDTH_MM) * w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((p, idx) => {
      const px = mmToX(p.x);
      const py = mmToY(p.z);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.stroke();

    // Subtle LACOR watermark in track center
    ctx.fillStyle = 'rgba(100, 116, 139, 0.28)';
    ctx.font = 'bold 44px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('LAB LACOR · PISTA PID', mmToX(-80), mmToY(0));
  });
}

function getSumoDohyoTexture(): THREE.CanvasTexture {
  return makeTex('arena_sumo_dohyo_v1', 1024, 1024, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = '#12151a';
    ctx.fillRect(0, 0, w, h);

    // Crisp white tawara border ring
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.47, 0, Math.PI * 2);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 36;
    ctx.stroke();

    // Two shikiri starting lines
    ctx.fillStyle = '#92400e';
    ctx.fillRect(cx - 110, cy - 120, 220, 18);
    ctx.fillRect(cx - 110, cy + 102, 220, 18);

    ctx.fillStyle = 'rgba(226, 232, 240, 0.25)';
    ctx.font = 'bold 42px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('MINI-SUMÔ LACOR', cx, cy + 14);
  });
}

function getCrateBadgeTexture(massGrams: number): THREE.CanvasTexture {
  const label = massGrams >= 1000 ? `${(massGrams / 1000).toFixed(2)} kg` : `${massGrams} g`;
  return makeTex(`arena_crate_${massGrams}`, 256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#b45309';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    // Hazard stripe top/bottom
    ctx.fillStyle = '#facc15';
    ctx.fillRect(20, 24, w - 40, 26);
    ctx.fillRect(20, h - 50, w - 40, 26);

    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 48px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w / 2, h / 2 - 6);
    ctx.font = 'bold 22px monospace';
    ctx.fillStyle = '#fde68a';
    ctx.fillText('CARGA TESTE', w / 2, h / 2 + 40);
  });
}

export interface ArenaRobotVisual {
  root: THREE.Group;
  leftWheel: THREE.Group;
  rightWheel: THREE.Group;
  irLedMeshes: THREE.Mesh[];
  irGlowMeshes: THREE.Mesh[];
  chassisMat: THREE.MeshStandardMaterial;
  frontAssembly: THREE.Group;
  launcherBarrel?: THREE.Group;
}

function getUChannelTexture(): THREE.CanvasTexture {
  const tex = makeTex('arena_uchannel_v1', 256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    for (let x = 24; x < w; x += 36) {
      // Main goBILDA center bore
      ctx.fillStyle = '#1e242d';
      ctx.beginPath();
      ctx.arc(x, h / 2, 10, 0, Math.PI * 2);
      ctx.fill();
      // 4 surrounding M4 mounting holes
      for (const [dx, dy] of [
        [-11, -14],
        [11, -14],
        [-11, 14],
        [11, 14],
      ]) {
        ctx.beginPath();
        ctx.arc(x + dx, h / 2 + dy, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function getFtcEvaFloorTexture(): THREE.CanvasTexture {
  return makeTex('arena_ftc_eva_v1', 1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#6b7280';
    ctx.fillRect(0, 0, w, h);
    // 6x6 interlocking EVA foam tiles
    const tile = w / 6;
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.45)';
    ctx.lineWidth = 4;
    for (let i = 0; i <= 6; i++) {
      ctx.beginPath();
      ctx.moveTo(i * tile, 0);
      ctx.lineTo(i * tile, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * tile);
      ctx.lineTo(w, i * tile);
      ctx.stroke();
    }
    // Red & Blue alliance gaffer tape zones
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 10;
    ctx.strokeRect(36, 36, w / 2 - 56, h - 72);
    ctx.strokeStyle = '#2563eb';
    ctx.strokeRect(w / 2 + 20, 36, w / 2 - 56, h - 72);

    ctx.fillStyle = 'rgba(248, 250, 252, 0.22)';
    ctx.font = 'bold 46px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('LAB LACOR · ARENA FTC', w / 2, h - 80);
  });
}

function getAprilTagTexture(tagId: number): THREE.CanvasTexture {
  return makeTex(`arena_apriltag_${tagId}`, 128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(12, 12, w - 24, h - 24);
    const cell = 14;
    let seed = tagId * 9973 + 13;
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        if ((seed >>> 24) % 2 === 0) {
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(22 + c * cell, 22 + r * cell, cell, cell);
        }
      }
    }
  });
}

function buildFtcRobotMesh(cfg: RobotArenaConfig): ArenaRobotVisual {
  const root = new THREE.Group();
  const matInfo = CHASSIS_MATERIALS[cfg.chassisMaterial];
  const uChannelMat = new THREE.MeshStandardMaterial({
    map: getUChannelTexture(),
    color: cfg.chassisMaterial === 'aluminum_6061' || cfg.chassisMaterial === 'carbon_fiber' ? '#e2e8f0' : matInfo.colorHex,
    metalness: cfg.chassisMaterial === 'cardboard' ? 0.05 : 0.72,
    roughness: cfg.chassisMaterial === 'cardboard' ? 0.85 : 0.3,
  });

  // Perimeter perforated U-Channel chassis (200 x 36 x 220 mm)
  for (const sx of [-88, 88]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(24, 34, 210), uChannelMat);
    rail.position.set(sx, 8, 0);
    root.add(rail);
  }
  for (const sz of [-96, 96]) {
    const cross = new THREE.Mesh(new THREE.BoxGeometry(196, 34, 24), uChannelMat);
    cross.position.set(0, 8, sz);
    root.add(cross);
  }
  // Center structural deck plate
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(156, 4, 170),
    new THREE.MeshStandardMaterial({
      map: cfg.chassisMaterial === 'carbon_fiber' ? getCarbonFiberTexture() : null,
      color: cfg.chassisMaterial === 'carbon_fiber' ? '#ffffff' : matInfo.colorHex,
      roughness: matInfo.roughness,
      metalness: matInfo.metalness,
    }),
  );
  deck.position.set(0, -6, 0);
  root.add(deck);

  // 4 Mecanum Wheels with angled yellow/gold rollers at +-45 deg!
  const makeMecanumWheel = (x: number, z: number, angleSign: 1 | -1): THREE.Group => {
    const wg = new THREE.Group();
    wg.position.set(x, -2, z);
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(28, 28, 24, 20),
      new THREE.MeshStandardMaterial({ color: '#1e242d', metalness: 0.5, roughness: 0.4 }),
    );
    hub.rotation.z = Math.PI / 2;
    wg.add(hub);

    const rollerMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.65 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const roller = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 26, 8), rollerMat);
      roller.position.set(0, Math.cos(a) * 28, Math.sin(a) * 28);
      roller.rotation.x = a;
      roller.rotation.z = (angleSign * Math.PI) / 4;
      wg.add(roller);
    }
    return wg;
  };

  const leftWheel = makeMecanumWheel(-112, 56, 1);
  const rightWheel = makeMecanumWheel(112, 56, -1);
  const frontLeft = makeMecanumWheel(-112, -56, -1);
  const frontRight = makeMecanumWheel(112, -56, 1);
  root.add(leftWheel, rightWheel, frontLeft, frontRight);

  // Front compliant orange roller intake (grouped so physical rupture can detach it!)
  const frontAssembly = new THREE.Group();
  const intake = new THREE.Mesh(
    new THREE.CylinderGeometry(14, 14, 150, 18),
    new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.5 }),
  );
  intake.rotation.z = Math.PI / 2;
  intake.position.set(0, 6, -112);
  frontAssembly.add(intake);
  root.add(frontAssembly);

  // Turret Launcher Assembly (tilts with launcherAngleDeg)
  const turretBase = new THREE.Mesh(
    new THREE.BoxGeometry(84, 52, 84),
    new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.5, roughness: 0.35 }),
  );
  turretBase.position.set(0, 38, -8);
  root.add(turretBase);

  const launcherBarrel = new THREE.Group();
  launcherBarrel.position.set(0, 62, -16);
  const chute = new THREE.Mesh(
    new THREE.BoxGeometry(62, 42, 92),
    new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.35, metalness: 0.25 }),
  );
  chute.position.set(0, 12, -26);
  launcherBarrel.add(chute);
  // Flywheel inside shooter
  const flywheel = new THREE.Mesh(
    new THREE.CylinderGeometry(24, 24, 16, 20),
    new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.4 }),
  );
  flywheel.rotation.z = Math.PI / 2;
  flywheel.position.set(0, 26, -34);
  launcherBarrel.add(flywheel);
  root.add(launcherBarrel);

  // Control Hub / Arduino + Rear LiPo Battery
  const hubBox = new THREE.Mesh(
    new THREE.BoxGeometry(72, 16, 48),
    new THREE.MeshStandardMaterial({ map: getMcuTopTexture(), roughness: 0.35 }),
  );
  hubBox.position.set(0, 28, 62);
  root.add(hubBox);

  root.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  return {
    root,
    leftWheel,
    rightWheel,
    irLedMeshes: [],
    irGlowMeshes: [],
    chassisMat: uChannelMat,
    frontAssembly,
    launcherBarrel,
  };
}

function buildCustomCadChassisGroup(
  cadResult: CadEvalResult,
  mat: THREE.MeshStandardMaterial,
): THREE.Group {
  const cadGroup = new THREE.Group();
  const [sx, sy, sz] = cadResult.bboxSizeMm;
  const maxDim = Math.max(10, sx, sy, sz);
  // Fit custom CAD solid neatly onto the 128 mm competition wheelbase preserving aspect ratio
  const scale = Math.min(1.15, 128 / maxDim);

  const cx = cadResult.centerOfMassMm[0];
  const cy = cadResult.centerOfMassMm[1];
  const cz = cadResult.centerOfMassMm[2];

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
    mesh.position.set(-cx * scale, -cy * scale, -cz * scale);
    mesh.scale.setScalar(scale);
    cadGroup.add(mesh);
  }
  return cadGroup;
}

/**
 * Builds the Video-3-inspired Competition Robot in millimeter scale (1 unit = 1 mm).
 * Center of rigid body is at y = 0; wheels touch bottom around y = -18 mm.
 */
export function buildArenaRobotMesh(
  cfg: RobotArenaConfig,
  customCadResult?: CadEvalResult | null,
): ArenaRobotVisual {
  if (cfg.scenario === 'ftc_modular') {
    return buildFtcRobotMesh(cfg);
  }
  const root = new THREE.Group();
  const matInfo = CHASSIS_MATERIALS[cfg.chassisMaterial];
  const thick = Math.max(1.2, Math.min(5.0, cfg.chassisThicknessMm));
  const useCad = Boolean(
    cfg.useCustomCadChassis && customCadResult?.ok && customCadResult.parts.length > 0,
  );

  const chassisMat = new THREE.MeshStandardMaterial({
    color: useCad
      ? '#38bdf8'
      : cfg.chassisMaterial === 'carbon_fiber'
        ? '#ffffff'
        : matInfo.colorHex,
    map: !useCad && cfg.chassisMaterial === 'carbon_fiber' ? getCarbonFiberTexture() : null,
    roughness: useCad ? 0.34 : matInfo.roughness,
    metalness: useCad ? 0.28 : matInfo.metalness,
  });

  if (useCad && customCadResult) {
    const cadChassis = buildCustomCadChassisGroup(customCadResult, chassisMat);
    cadChassis.position.set(0, 6, 4);
    root.add(cadChassis);
  } else {
    // Tapered competition chassis silhouette (rear deck + narrow waist + front nose)
    const shape = new THREE.Shape();
    shape.moveTo(-48, 56);
    shape.lineTo(48, 56);
    shape.lineTo(52, 16);
    shape.lineTo(30, -8);
    shape.lineTo(28, -56);
    shape.lineTo(44, -68);
    shape.lineTo(44, -80);
    shape.lineTo(-44, -80);
    shape.lineTo(-44, -68);
    shape.lineTo(-28, -56);
    shape.lineTo(-30, -8);
    shape.lineTo(-52, 16);
    shape.closePath();

    const chassisGeo = new THREE.ExtrudeGeometry(shape, {
      depth: thick,
      bevelEnabled: true,
      bevelThickness: 0.4,
      bevelSize: 0.4,
      bevelSegments: 2,
    });
    chassisGeo.rotateX(Math.PI / 2);

    const chassisMesh = new THREE.Mesh(chassisGeo, chassisMat);
    chassisMesh.position.y = -5 + thick;
    root.add(chassisMesh);
  }

  const orangeMat = new THREE.MeshStandardMaterial({
    color: '#f97316',
    roughness: 0.36,
    metalness: 0.06,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#d4af37',
    metalness: 0.88,
    roughness: 0.24,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: '#dce3ec',
    metalness: 0.92,
    roughness: 0.2,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: '#181c22',
    roughness: 0.55,
    metalness: 0.1,
  });

  // Orange 3D-printed side edge rails (iconic Video 3 touch)
  for (const sx of [-29, 29]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(3.5, 4.5, 36), orangeMat);
    rail.position.set(sx, -2.2 + thick, -32);
    root.add(rail);
  }

  // 4 Hexagonal Brass Standoffs + M3 Screws
  const standoffGeo = new THREE.CylinderGeometry(2.6, 2.6, 20, 6);
  const screwGeo = new THREE.CylinderGeometry(2.0, 2.0, 1.4, 12);
  for (const [sx, sz] of [
    [-34, 42],
    [34, 42],
    [-34, 2],
    [34, 2],
  ]) {
    const st = new THREE.Mesh(standoffGeo, brassMat);
    st.position.set(sx, 5 + thick, sz);
    root.add(st);

    const sc = new THREE.Mesh(screwGeo, steelMat);
    sc.position.set(sx, 16.5 + thick, sz);
    root.add(sc);
  }

  // Twin N20 Micro Metal Gearmotors + Orange 3D-printed motor clamps
  for (const side of [-1, 1]) {
    const can = new THREE.Mesh(new THREE.BoxGeometry(16, 10, 12), steelMat);
    can.position.set(side * 12, 1 + thick, 18);
    root.add(can);

    const gearbox = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 12), brassMat);
    gearbox.position.set(side * 25, 1 + thick, 18);
    root.add(gearbox);

    const clamp = new THREE.Mesh(new THREE.BoxGeometry(8, 12.5, 16), orangeMat);
    clamp.position.set(side * 16, 1.8 + thick, 18);
    root.add(clamp);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 22, 12), steelMat);
    shaft.rotation.z = Math.PI / 2;
    shaft.position.set(side * 42, 1 + thick, 18);
    root.add(shaft);
  }

  // Slick Black Rubber Racing Tires + Orange Hubs (leftWheel / rightWheel)
  const makeWheel = (side: -1 | 1): THREE.Group => {
    const wg = new THREE.Group();
    wg.position.set(side * 58, -1.5, 18);

    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(16.5, 16.5, 16, 28),
      new THREE.MeshStandardMaterial({ color: '#16191f', roughness: 0.85, metalness: 0.04 }),
    );
    tire.rotation.z = Math.PI / 2;
    wg.add(tire);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(11.0, 11.0, 16.8, 20), orangeMat);
    hub.rotation.z = Math.PI / 2;
    wg.add(hub);

    // Subtle silver spoke bar so tire rotation is visibly crisp
    const bar = new THREE.Mesh(new THREE.BoxGeometry(17.2, 2.6, 17.5), steelMat);
    wg.add(bar);

    return wg;
  };

  const leftWheel = makeWheel(-1);
  const rightWheel = makeWheel(1);
  root.add(leftWheel);
  root.add(rightWheel);

  // Green Custom MCU PCB mounted on top of brass standoffs
  const pcbSide = new THREE.MeshStandardMaterial({ color: '#0a5c36', roughness: 0.4 });
  const pcbTop = new THREE.MeshStandardMaterial({ map: getMcuTopTexture(), roughness: 0.34 });
  const mcu = new THREE.Mesh(new THREE.BoxGeometry(74, 2.0, 48), [
    pcbSide,
    pcbSide,
    pcbTop,
    pcbSide,
    pcbSide,
    pcbSide,
  ]);
  mcu.position.set(0, 15.2 + thick, 22);
  root.add(mcu);

  // Central QFP MCU chip on top of PCB
  const qfp = new THREE.Mesh(new THREE.BoxGeometry(14, 1.8, 14), darkMat);
  qfp.position.set(0, 17.1 + thick, 22);
  root.add(qfp);

  // Rear 2S LiPo / Battery Pack strapped at rear
  const battShort = cfg.batteryId === 'aa_4x' ? '4xAA 6V' : cfg.batteryId === 'lipo_3s' ? '3S LiPo' : '2S LiPo';
  const batt = new THREE.Mesh(
    new THREE.BoxGeometry(58, 13, 22),
    new THREE.MeshStandardMaterial({ map: getLipoLabelTexture(battShort), roughness: 0.4 }),
  );
  batt.position.set(0, 2 + thick, 46);
  root.add(batt);

  // Red & Black power leads from battery to MCU
  for (const [bx, col] of [
    [22, '#ef4444'],
    [27, '#1f2937'],
  ] as const) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bx, 6 + thick, 46),
      new THREE.Vector3(bx + 12, 12 + thick, 44),
      new THREE.Vector3(bx + 4, 16 + thick, 34),
    ]);
    root.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(curve, 14, 1.25, 8, false),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.42 }),
      ),
    );
  }

  // Front 8-Channel IR Sensor Array Bar (grouped in frontAssembly so physical rupture snaps it off!)
  const frontAssembly = new THREE.Group();
  const irBar = new THREE.Mesh(new THREE.BoxGeometry(86, 2.4, 14), darkMat);
  irBar.position.set(0, -3.5 + thick, -76);
  frontAssembly.add(irBar);

  // Orange end-caps on IR bar
  for (const ex of [-44, 44]) {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(3.2, 5.2, 15), orangeMat);
    cap.position.set(ex, -2.5 + thick, -76);
    frontAssembly.add(cap);
  }

  // Tidy 8-wire flat ribbon cable running from IR bar back up to MCU (exact Video 3 look!)
  for (let i = 0; i < 8; i++) {
    const wx = (i - 3.5) * 2.6;
    const isOuterPower = i === 0 || i === 7;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(wx, -2.2 + thick, -70),
      new THREE.Vector3(wx, -1.8 + thick, -16),
      new THREE.Vector3(wx, 14.8 + thick, -2),
    ]);
    root.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(curve, 16, 0.9, 6, false),
        new THREE.MeshStandardMaterial({
          color: isOuterPower ? '#ef4444' : '#262b33',
          roughness: 0.48,
        }),
      ),
    );
  }

  // 8 Individual Glowing Green IR Indicator LEDs on top of the front bar!
  const irLedMeshes: THREE.Mesh[] = [];
  const irGlowMeshes: THREE.Mesh[] = [];
  const ledGeo = new THREE.BoxGeometry(5.2, 1.4, 4.2);
  const glowGeo = new THREE.CircleGeometry(6.5, 16);
  glowGeo.rotateX(-Math.PI / 2);

  for (let i = 0; i < 8; i++) {
    const lx = (i - 3.5) * 9.5;
    const ledMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      emissive: '#22c55e',
      emissiveIntensity: 0.05,
      roughness: 0.25,
    });
    const led = new THREE.Mesh(ledGeo, ledMat);
    led.position.set(lx, -1.6 + thick, -76);
    frontAssembly.add(led);
    irLedMeshes.push(led);

    const glowMat = new THREE.MeshBasicMaterial({
      color: '#4ade80',
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const glow = new THREE.Mesh(glowGeo, glowMat);
    glow.position.set(lx, -0.6 + thick, -76);
    frontAssembly.add(glow);
    irGlowMeshes.push(glow);
  }
  root.add(frontAssembly);

  // Visual extra payload weight blocks stacked neatly on the rear deck when extraPayloadGrams > 0
  if (cfg.extraPayloadGrams > 0) {
    const plates = Math.max(1, Math.min(5, Math.ceil(cfg.extraPayloadGrams / 200)));
    const weightMat = new THREE.MeshStandardMaterial({
      color: '#475569',
      metalness: 0.82,
      roughness: 0.35,
    });
    for (let p = 0; p < plates; p++) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(52, 4.2, 24), weightMat);
      plate.position.set(0, 18.8 + thick + p * 4.8, 30);
      root.add(plate);
    }
  }

  root.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (m && !m.transparent) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    }
  });

  return { root, leftWheel, rightWheel, irLedMeshes, irGlowMeshes, chassisMat, frontAssembly };
}

export interface ArenaStageVisual {
  root: THREE.Group;
  sumoCrateMesh: THREE.Mesh | null;
  ftcBallMeshes: THREE.Mesh[];
  ftcOpponentMesh: THREE.Group | null;
  detachedPartMesh: THREE.Group;
}

/**
 * Builds the 3D arena floor/ramp/dohyo/FTC stage matching Rapier3D's exact geometry in mm (1 unit = 1 mm).
 */
export function buildArenaStageMesh(cfg: RobotArenaConfig): ArenaStageVisual {
  const root = new THREE.Group();
  const floor = FLOOR_MATERIALS[cfg.floorMaterial];
  let sumoCrateMesh: THREE.Mesh | null = null;
  const ftcBallMeshes: THREE.Mesh[] = [];
  let ftcOpponentMesh: THREE.Group | null = null;

  if (cfg.scenario === 'line_follower') {
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(TRACK_BOARD_WIDTH_MM, 20, TRACK_BOARD_DEPTH_MM),
      new THREE.MeshStandardMaterial({
        map: getLineTrackTexture(floor.colorHex),
        roughness: 0.32,
        metalness: 0.04,
      }),
    );
    board.position.y = -10;
    board.receiveShadow = true;
    root.add(board);

    // Subtle dark competition border frame
    const frameMat = new THREE.MeshStandardMaterial({ color: '#1e242e', roughness: 0.6 });
    const curbs: Array<[number, number, number, number, number, number]> = [
      [0, 10, -TRACK_BOARD_DEPTH_MM / 2 - 12, TRACK_BOARD_WIDTH_MM + 48, 24, 24],
      [0, 10, TRACK_BOARD_DEPTH_MM / 2 + 12, TRACK_BOARD_WIDTH_MM + 48, 24, 24],
      [-TRACK_BOARD_WIDTH_MM / 2 - 12, 10, 0, 24, 24, TRACK_BOARD_DEPTH_MM],
      [TRACK_BOARD_WIDTH_MM / 2 + 12, 10, 0, 24, 24, TRACK_BOARD_DEPTH_MM],
    ];
    for (const [x, y, z, w, h, d] of curbs) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), frameMat);
      m.position.set(x, y, z);
      m.receiveShadow = true;
      root.add(m);
    }
  } else if (cfg.scenario === 'torque_ramp') {
    const theta = (Math.max(0, Math.min(35, cfg.rampAngleDeg)) * Math.PI) / 180;
    const rampLen = RAMP_LENGTH_M * 1000;
    const rampW = RAMP_WIDTH_M * 1000;
    const startZ = RAMP_START_Z_M * 1000;
    const thick = 40;

    const deckMat = new THREE.MeshStandardMaterial({
      color: floor.colorHex,
      roughness: cfg.floorMaterial === 'high_grip_sandpaper' ? 0.92 : 0.46,
      metalness: 0.08,
    });

    // Launch pad
    const launch = new THREE.Mesh(new THREE.BoxGeometry(rampW, thick, 800), deckMat);
    launch.position.set(0, -thick / 2, startZ + 400);
    launch.receiveShadow = true;
    root.add(launch);

    // Inclined ramp slab
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(rampW, thick, rampLen), deckMat);
    ramp.position.set(
      0,
      (rampLen / 2) * Math.sin(theta) - (thick / 2) * Math.cos(theta),
      startZ - (rampLen / 2) * Math.cos(theta) - (thick / 2) * Math.sin(theta),
    );
    ramp.rotation.x = theta;
    ramp.receiveShadow = true;
    ramp.castShadow = true;
    root.add(ramp);

    // Summit finish platform
    const topY = rampLen * Math.sin(theta);
    const topZ = startZ - rampLen * Math.cos(theta);
    const summit = new THREE.Mesh(
      new THREE.BoxGeometry(rampW, thick, 700),
      new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.45 }),
    );
    summit.position.set(0, topY - thick / 2, topZ - 350);
    summit.receiveShadow = true;
    root.add(summit);

    // Aluminum side guard rails
    const railMat = new THREE.MeshStandardMaterial({
      color: '#64748b',
      metalness: 0.72,
      roughness: 0.3,
    });
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(16, 45, rampLen), railMat);
      rail.position.set(
        side * (rampW / 2 + 8),
        (rampLen / 2) * Math.sin(theta) + 18,
        startZ - (rampLen / 2) * Math.cos(theta),
      );
      rail.rotation.x = theta;
      root.add(rail);
    }
  } else if (cfg.scenario === 'sumo_push') {
    // sumo_push: Outer studio floor + raised Mini-Sumo Dohyo + weighted crate
    const outer = new THREE.Mesh(
      new THREE.PlaneGeometry(2800, 2800),
      new THREE.MeshStandardMaterial({ color: '#1e242d', roughness: 0.85 }),
    );
    outer.rotation.x = -Math.PI / 2;
    outer.receiveShadow = true;
    root.add(outer);

    const dohyoR = SUMO_DOHYO_RADIUS_M * 1000;
    const dohyoH = SUMO_DOHYO_HEIGHT_M * 1000;
    const sideMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5 });
    const topMat = new THREE.MeshStandardMaterial({
      map: getSumoDohyoTexture(),
      roughness: 0.38,
      metalness: 0.05,
    });
    const dohyo = new THREE.Mesh(new THREE.CylinderGeometry(dohyoR, dohyoR, dohyoH, 64), [
      sideMat,
      topMat,
      sideMat,
    ]);
    dohyo.position.y = dohyoH / 2;
    dohyo.receiveShadow = true;
    dohyo.castShadow = true;
    root.add(dohyo);

    // Weighted dynamic crate
    const crateTex = getCrateBadgeTexture(cfg.sumoBoxMassGrams);
    const crateMat = new THREE.MeshStandardMaterial({
      map: crateTex,
      roughness: 0.45,
      metalness: 0.12,
    });
    sumoCrateMesh = new THREE.Mesh(new THREE.BoxGeometry(110, 90, 110), crateMat);
    sumoCrateMesh.castShadow = true;
    sumoCrateMesh.receiveShadow = true;
    root.add(sumoCrateMesh);
  } else if (cfg.scenario === 'ftc_modular') {
    const size = FTC_ARENA_SIZE_M * 1000;
    const matFloor = new THREE.Mesh(
      new THREE.BoxGeometry(size, 20, size),
      new THREE.MeshStandardMaterial({
        map: getFtcEvaFloorTexture(),
        roughness: 0.78,
        metalness: 0.04,
      }),
    );
    matFloor.position.y = -10;
    matFloor.receiveShadow = true;
    root.add(matFloor);

    // Clear polycarbonate-style dark arena perimeter walls
    const wallMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.4,
      metalness: 0.3,
    });
    const half = size / 2;
    for (const [wx, wz, ww, wd] of [
      [0, -half - 16, size + 32, 32],
      [0, half + 16, size + 32, 32],
      [-half - 16, 0, 32, size],
      [half + 16, 0, 32, size],
    ]) {
      const wMesh = new THREE.Mesh(new THREE.BoxGeometry(ww, 120, wd), wallMat);
      wMesh.position.set(wx, 60, wz);
      root.add(wMesh);
    }

    // Central FTC Aluminum A-Frame Scoring Truss with Red & Blue Hexagonal Baskets + AprilTags!
    const trussZ = FTC_TRUSS_Z_M * 1000;
    const alumMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      metalness: 0.82,
      roughness: 0.25,
    });
    for (const lx of [-580, 580]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(44, 680, 44), alumMat);
      leg.position.set(lx, 340, trussZ);
      leg.castShadow = true;
      root.add(leg);
    }
    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(1220, 56, 44), alumMat);
    crossbar.position.set(0, 310, trussZ);
    root.add(crossbar);

    // Red & Blue elevated scoring baskets + AprilTag markers (Video 2!)
    const basketConfigs: Array<{ x: number; color: string; tagId: number }> = [
      { x: -340, color: '#dc2626', tagId: 11 },
      { x: 340, color: '#2563eb', tagId: 12 },
    ];
    for (const b of basketConfigs) {
      const frameMat = new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.35 });
      const back = new THREE.Mesh(new THREE.BoxGeometry(360, 250, 20), frameMat);
      back.position.set(b.x, 480, trussZ - 120);
      root.add(back);

      const tray = new THREE.Mesh(new THREE.BoxGeometry(360, 18, 220), frameMat);
      tray.position.set(b.x, 360, trussZ - 10);
      root.add(tray);

      for (const sx of [-174, 174]) {
        const side = new THREE.Mesh(
          new THREE.BoxGeometry(14, 210, 220),
          new THREE.MeshStandardMaterial({
            color: b.color,
            transparent: true,
            opacity: 0.45,
          }),
        );
        side.position.set(b.x + sx, 465, trussZ - 10);
        root.add(side);
      }

      // AprilTag visual marker plate on the front rim
      const tag = new THREE.Mesh(
        new THREE.PlaneGeometry(84, 84),
        new THREE.MeshBasicMaterial({ map: getAprilTagTexture(b.tagId) }),
      );
      tag.position.set(b.x, 312, trussZ + 26);
      root.add(tag);
    }

    // 6 dynamic yellow wiffle ball meshes
    const ballGeo = new THREE.SphereGeometry(FTC_BALL_RADIUS_M * 1000, 18, 18);
    const ballMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      roughness: 0.38,
      metalness: 0.05,
    });
    for (let i = 0; i < 6; i++) {
      const ball = new THREE.Mesh(ballGeo, ballMat);
      ball.castShadow = true;
      root.add(ball);
      ftcBallMeshes.push(ball);
    }

    // Patrolling blocking opponent robot (Team 17176 low-profile Mecanum defender!)
    const opp = new THREE.Group();
    const oppBody = new THREE.Mesh(
      new THREE.BoxGeometry(210, 42, 210),
      new THREE.MeshStandardMaterial({
        map: getUChannelTexture(),
        color: '#60a5fa',
        metalness: 0.65,
        roughness: 0.35,
      }),
    );
    oppBody.castShadow = true;
    opp.add(oppBody);
    const oppTop = new THREE.Mesh(
      new THREE.BoxGeometry(150, 14, 120),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45 }),
    );
    oppTop.position.y = 26;
    opp.add(oppTop);
    root.add(opp);
    ftcOpponentMesh = opp;
  }

  // Detached broken front bumper/IR piece (hidden until physical RUPTURA snaps it off!)
  const detachedPartMesh = new THREE.Group();
  detachedPartMesh.visible = false;
  const brokenBar = new THREE.Mesh(
    new THREE.BoxGeometry(86, 4.0, 16),
    new THREE.MeshStandardMaterial({ color: '#181c22', emissive: '#dc2626', emissiveIntensity: 0.35 }),
  );
  brokenBar.castShadow = true;
  detachedPartMesh.add(brokenBar);
  const brokenCapMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.4 });
  for (const ex of [-44, 44]) {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(4, 6.5, 17), brokenCapMat);
    cap.position.set(ex, 0.5, 0);
    detachedPartMesh.add(cap);
  }
  root.add(detachedPartMesh);

  return { root, sumoCrateMesh, ftcBallMeshes, ftcOpponentMesh, detachedPartMesh };
}
