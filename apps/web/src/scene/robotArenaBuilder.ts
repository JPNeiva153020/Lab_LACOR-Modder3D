import * as THREE from 'three';
import { cyl, rbox } from './partShapes.js';
import { buildSpokedWheel } from './wheelBuilder.js';
import type { CadEvalResult } from '@lacor/cad-kernel';
import {
  CHASSIS_MATERIALS,
  FLOOR_MATERIALS,
  FTC_ARENA_SIZE_M,
  FTC_BALL_RADIUS_M,
  FTC_TRUSS_Z_M,
  HULL_SPLIT_MM,
  LINE_TRACK_TEMPLATES,
  MINI_SUMO_MM,
  RESCUE_MM,
  roomWalls,
  type ArenaObject,
  RAMP_LENGTH_M,
  RAMP_START_Z_M,
  RAMP_WIDTH_M,
  SUMO_DOHYO_HEIGHT_M,
  SUMO_DOHYO_RADIUS_M,
  BUMP_MM,
  FINISH_STRIPE_MM,
  CORRIDOR_MM,
  GATE_MM,
  STICK_MM,
  SEESAW,
  SEESAW_PIVOT_MM,
  TILE_MM,
  headingYaw,
  tileCenter,
  type TileScene,
  TRACK_LINE_WIDTH_MM,
  encodeTrack,
  getTrackLayout,
  getTrackStartPose,
  TRACK_GREEN_MM,
  TRACK_OBSTACLE_MM,
  TRACK_RAMP_LENGTH_MM,
  TRACK_RAMP_MM,
  type HullSlice,
  type TrackRef,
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

export function getMcuTopTexture(): THREE.CanvasTexture {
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

let lastCustomTrackKey = '';

function getLineTrackTexture(
  floorHex: string,
  track: TrackRef = 'chicane_s',
): THREE.CanvasTexture {
  const custom = typeof track !== 'string';
  const name = custom || track === 'custom' ? 'Minha pista' : LINE_TRACK_TEMPLATES[track].name;
  const key = `arena_track_${custom ? encodeTrack(track) : track}_${floorHex}`;
  if (custom && key !== lastCustomTrackKey) {
    // Cada ajuste no desenho gera uma textura de 11 MB: só a atual fica na memória
    texCache.get(lastCustomTrackKey)?.dispose();
    texCache.delete(lastCustomTrackKey);
    lastCustomTrackKey = key;
  }
  const { board, tiles } = getTrackLayout(track);
  // Mesa grande pede mais pontos para a linha não borrar
  const wide = board.width > 2600 ? 3072 : 2560;
  const [texW, texH] = tiles ? [wide, Math.round((wide * board.depth) / board.width)] : [2048, 1400];
  return makeTex(key, texW, texH, (ctx, w, h) => {
    ctx.fillStyle = floorHex;
    ctx.fillRect(0, 0, w, h);

    if (!tiles) {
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
    }

    const mmToX = (xMm: number) => ((xMm + board.width / 2) / board.width) * w;
    const mmToY = (zMm: number) => ((zMm + board.depth / 2) / board.depth) * h;

    if (tiles) {
      // Cada ladrilho é uma placa: contorno a lápis, como o manual descreve
      const { cells } = tiles.board;
      ctx.fillStyle = '#cbd3dc';
      ctx.fillRect(0, 0, w, h);
      cells.forEach((tile, cell) => {
        if (!tile) return;
        const { x, z } = tileCenter(tiles.board, cell);
        const [x0, y0, side] = [mmToX(x - TILE_MM / 2), mmToY(z - TILE_MM / 2), mmToX(TILE_MM) - mmToX(0)];
        ctx.fillStyle = '#f6f8fa';
        ctx.fillRect(x0, y0, side, side);
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.6)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x0 + 1, y0 + 1, side - 2, side - 2);
      });
    } else {
    // Decorative corner racing chevrons (Video 3 competition board style)
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 8;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(mmToX(-920 + i * 34), mmToY(-620));
      ctx.lineTo(mmToX(-870 + i * 34), mmToY(-570));
      ctx.stroke();
    }
    }

    // Start/Finish checkered marker across the left straight (x = -620, z = +140)
    ctx.fillStyle = '#0ea5e9';
    const start = getTrackStartPose(track);
    ctx.save();
    ctx.translate(mmToX(start.xMm), mmToY(start.zMm));
    ctx.rotate(-start.yawRad);
    ctx.fillRect(mmToX(-70) - mmToX(0), -6, mmToX(140) - mmToX(0), 12);
    ctx.restore();

    // Exact closed black track line matching lineTrack.ts centerline for this template!
    const { points, visible, branches, greens, room } = getTrackLayout(track);
    for (const { color, x, z, opensZ } of room?.zones ?? []) {
      ctx.fillStyle = color === 'green' ? '#15803d' : '#c51f1f';
      ctx.beginPath();
      ctx.moveTo(mmToX(x), mmToY(z));
      ctx.lineTo(mmToX(x - RESCUE_MM.zone), mmToY(z));
      ctx.lineTo(mmToX(x), mmToY(z + RESCUE_MM.zone * opensZ));
      ctx.fill();
    }
    for (const { z, tape } of room?.doors ?? []) {
      const [x0, x1] = [-1, 1].map((s) => mmToX(room!.minX - RESCUE_MM.wall / 2 + (s * RESCUE_MM.tape) / 2));
      ctx.fillStyle = tape === 'silver' ? '#aab4c0' : '#14171c';
      ctx.fillRect(x0, mmToY(z - RESCUE_MM.door / 2), x1 - x0, mmToY(RESCUE_MM.door) - mmToY(0));
    }
    ctx.strokeStyle = '#14171c';
    ctx.lineWidth = (TRACK_LINE_WIDTH_MM / board.width) * w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    points.forEach((p, i) => {
      if (!visible[i]) return;
      const next = points[(i + 1) % points.length];
      if (i === 0 || !visible[i - 1]) ctx.moveTo(mmToX(p.x), mmToY(p.z));
      ctx.lineTo(mmToX(next.x), mmToY(next.z));
    });
    for (const [a, b] of branches) {
      ctx.moveTo(mmToX(a.x), mmToY(a.z));
      ctx.lineTo(mmToX(b.x), mmToY(b.z));
    }
    ctx.stroke();

    ctx.fillStyle = '#15803d';
    for (const { x, z, yawRad } of greens) {
      ctx.save();
      ctx.translate(mmToX(x), mmToY(z));
      ctx.rotate(-yawRad);
      const half = (mmToX(TRACK_GREEN_MM) - mmToX(0)) / 2;
      ctx.fillRect(-half, -half, half * 2, half * 2);
      ctx.restore();
    }

    if (tiles?.finish) {
      const { x, z, yawRad } = tiles.finish;
      const px = (mm: number) => mmToX(mm) - mmToX(0);
      ctx.save();
      ctx.translate(mmToX(x), mmToY(z));
      ctx.rotate(-yawRad);
      ctx.fillStyle = '#c51f1f';
      ctx.fillRect(-px(TILE_MM / 2), -px(FINISH_STRIPE_MM / 2), px(TILE_MM), px(FINISH_STRIPE_MM));
      ctx.restore();
    }
    if (tiles) return;

    // Subtle LACOR watermark + active template label in track center
    ctx.fillStyle = 'rgba(100, 116, 139, 0.28)';
    ctx.font = 'bold 40px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`LAB LACOR · ${name.toUpperCase()}`, mmToX(room ? -256 : -40), mmToY(0), room ? mmToX(640) - mmToX(0) : undefined);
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

function getTeamPlateTexture(
  teamLabel: string,
  bgHex: string,
  accentHex: string,
): THREE.CanvasTexture {
  return makeTex(`arena_team_plate_${teamLabel}_${bgHex}`, 512, 128, (ctx, w, h) => {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, w, 14);
    ctx.fillRect(0, h - 14, w, 14);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 18, w - 16, h - 36);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 44px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(teamLabel, w / 2, h / 2 + 2);
  });
}

function makeMecanumWheelMesh(
  x: number,
  y: number,
  z: number,
  radiusMm: number,
  widthMm: number,
  angleSign: 1 | -1,
): THREE.Group {
  const wg = new THREE.Group();
  wg.position.set(x, y, z);

  const hubMat = new THREE.MeshStandardMaterial({ color: '#1e242d', metalness: 0.55, roughness: 0.38 });
  const ringMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.86, roughness: 0.22 });
  const rollerMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.62 });

  const hub = new THREE.Mesh(cyl(radiusMm * 0.86, radiusMm * 0.86, widthMm, 22), hubMat);
  hub.rotation.z = Math.PI / 2;
  wg.add(hub);

  // Side machined aluminum plates + center axle hex nut
  for (const sx of [-widthMm * 0.51, widthMm * 0.51]) {
    const rim = new THREE.Mesh(cyl(radiusMm * 0.66, radiusMm * 0.66, 1.8, 18), ringMat);
    rim.rotation.z = Math.PI / 2;
    rim.position.x = sx;
    wg.add(rim);
  }
  const nut = new THREE.Mesh(cyl(radiusMm * 0.24, radiusMm * 0.24, widthMm + 4, 6), ringMat);
  nut.rotation.z = Math.PI / 2;
  wg.add(nut);

  // 10 angled rollers at +-45 deg
  const rollerCount = 10;
  for (let i = 0; i < rollerCount; i++) {
    const a = (i / rollerCount) * Math.PI * 2;
    const roller = new THREE.Mesh(
      new THREE.CylinderGeometry(radiusMm * 0.19, radiusMm * 0.19, widthMm * 1.04, 8),
      rollerMat,
    );
    roller.position.set(0, Math.cos(a) * radiusMm * 0.94, Math.sin(a) * radiusMm * 0.94);
    roller.rotation.x = a;
    roller.rotation.z = (angleSign * Math.PI) / 4;
    wg.add(roller);
  }
  return wg;
}

function buildFtcRobotMesh(
  cfg: RobotArenaConfig,
  customCadResult?: CadEvalResult | null,
): ArenaRobotVisual {
  const root = new THREE.Group();
  const matInfo = CHASSIS_MATERIALS[cfg.chassisMaterial];
  const accentHex = cfg.chassisColorOverride ?? '#dc2626';
  const useCad = Boolean(
    cfg.useCustomCadChassis && customCadResult?.ok && customCadResult.parts.length > 0,
  );
  const uChannelMat = new THREE.MeshStandardMaterial({
    map: cfg.chassisColorOverride ? null : getUChannelTexture(),
    color:
      cfg.chassisColorOverride ??
      (cfg.chassisMaterial === 'aluminum_6061' || cfg.chassisMaterial === 'carbon_fiber'
        ? '#e2e8f0'
        : matInfo.colorHex),
    metalness: cfg.chassisMaterial === 'cardboard' ? 0.05 : 0.72,
    roughness: cfg.chassisMaterial === 'cardboard' ? 0.85 : 0.28,
  });

  // Perimeter perforated U-Channel chassis (200 x 36 x 220 mm)
  for (const sx of [-88, 88]) {
    const rail = new THREE.Mesh(rbox(24, 34, 210), uChannelMat);
    rail.position.set(sx, 8, 0);
    root.add(rail);
  }
  for (const sz of [-96, 96]) {
    const cross = new THREE.Mesh(rbox(196, 34, 24), uChannelMat);
    cross.position.set(0, 8, sz);
    root.add(cross);
  }

  // 4 Anodized corner gussets + Team LACOR side plates
  const gussetMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    metalness: 0.65,
    roughness: 0.28,
  });
  for (const sx of [-98, 98]) {
    for (const sz of [-102, 102]) {
      const gusset = new THREE.Mesh(rbox(10, 38, 12), gussetMat);
      gusset.position.set(sx, 8, sz);
      root.add(gusset);
    }
  }
  const teamPlateMat = new THREE.MeshStandardMaterial({
    map: getTeamPlateTexture('LACOR · 38575', '#181c24', accentHex),
    roughness: 0.35,
    metalness: 0.2,
  });
  for (const sx of [-101.5, 101.5]) {
    const plate = new THREE.Mesh(rbox(2.5, 32, 168), teamPlateMat);
    plate.position.set(sx, 10, 0);
    root.add(plate);
  }

  // Center structural deck plate (or injected Custom CAD 3D solid!)
  const deckMat = new THREE.MeshStandardMaterial({
    map: !cfg.chassisColorOverride && cfg.chassisMaterial === 'carbon_fiber' ? getCarbonFiberTexture() : null,
    color: cfg.chassisColorOverride ?? (cfg.chassisMaterial === 'carbon_fiber' ? '#ffffff' : matInfo.colorHex),
    roughness: matInfo.roughness,
    metalness: matInfo.metalness,
  });
  if (useCad && customCadResult) {
    const cadBody = buildCustomCadChassisGroup(customCadResult, deckMat);
    cadBody.group.position.set(0, 10, 0);
    root.add(cadBody.group);
  } else {
    const deck = new THREE.Mesh(rbox(156, 4.5, 170), deckMat);
    deck.position.set(0, -6, 0);
    root.add(deck);
  }

  // 4 Machined Mecanum Wheels with 10 angled yellow rollers at +-45 deg!
  const leftWheel = makeMecanumWheelMesh(-114, -2, 56, 28, 26, 1);
  const rightWheel = makeMecanumWheelMesh(114, -2, 56, 28, 26, -1);
  const frontLeft = makeMecanumWheelMesh(-114, -2, -56, 28, 26, -1);
  const frontRight = makeMecanumWheelMesh(114, -2, -56, 28, 26, 1);
  root.add(leftWheel, rightWheel, frontLeft, frontRight);

  // Front compliant ribbed green roller intake + side brackets (grouped so physical rupture detaches it!)
  const frontAssembly = new THREE.Group();
  const intakeMat = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.52 });
  const intakeCore = new THREE.Mesh(cyl(12, 12, 148, 18), intakeMat);
  intakeCore.rotation.z = Math.PI / 2;
  intakeCore.position.set(0, 6, -116);
  frontAssembly.add(intakeCore);
  for (let i = -3; i <= 3; i++) {
    const fin = new THREE.Mesh(cyl(17.5, 17.5, 4.5, 12), intakeMat);
    fin.rotation.z = Math.PI / 2;
    fin.position.set(i * 21, 6, -116);
    frontAssembly.add(fin);
  }
  const bracketMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.78, roughness: 0.28 });
  for (const sx of [-80, 80]) {
    const arm = new THREE.Mesh(rbox(8, 20, 34), bracketMat);
    arm.position.set(sx, 8, -104);
    frontAssembly.add(arm);
  }
  if (cfg.showSumoBlade) {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(168, 4, 24),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.9, roughness: 0.2 }),
    );
    blade.position.set(0, -14, -124);
    blade.rotation.x = 0.45;
    frontAssembly.add(blade);
  }
  root.add(frontAssembly);

  // Turret Launcher Assembly with dual anodized side plates + spur gears + flywheel hood
  const turretPlateMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.62, roughness: 0.32 });
  const brassGearMat = new THREE.MeshStandardMaterial({ color: '#d4af37', metalness: 0.85, roughness: 0.25 });
  for (const sx of [-42, 42]) {
    const sidePlate = new THREE.Mesh(rbox(7, 56, 86), turretPlateMat);
    sidePlate.position.set(sx, 40, -8);
    root.add(sidePlate);
    const gear = new THREE.Mesh(cyl(15, 15, 5, 16), brassGearMat);
    gear.rotation.z = Math.PI / 2;
    gear.position.set(sx + (sx > 0 ? 6 : -6), 54, -16);
    root.add(gear);
  }
  const turretCore = new THREE.Mesh(rbox(76, 40, 74), turretPlateMat);
  turretCore.position.set(0, 34, -8);
  root.add(turretCore);

  const launcherBarrel = new THREE.Group();
  launcherBarrel.position.set(0, 62, -16);
  const chute = new THREE.Mesh(
    new THREE.BoxGeometry(62, 42, 92),
    new THREE.MeshStandardMaterial({
      color: '#0ea5e9',
      roughness: 0.28,
      metalness: 0.25,
      transparent: true,
      opacity: 0.78,
    }),
  );
  chute.position.set(0, 12, -26);
  launcherBarrel.add(chute);
  const hoodTrim = new THREE.Mesh(rbox(66, 6, 94), gussetMat);
  hoodTrim.position.set(0, 34, -26);
  launcherBarrel.add(hoodTrim);
  const flywheel = new THREE.Mesh(
    new THREE.CylinderGeometry(24, 24, 18, 20),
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

  const battShort = cfg.batteryId === 'aa_4x' ? '4xAA 6V' : cfg.batteryId === 'lipo_3s' ? '3S LiPo' : '2S LiPo';
  const lipo = new THREE.Mesh(
    new THREE.BoxGeometry(74, 18, 28),
    new THREE.MeshStandardMaterial({ map: getLipoLabelTexture(battShort), roughness: 0.4 }),
  );
  lipo.position.set(0, 12, 74);
  root.add(lipo);

  if (cfg.showUltrasonicSensor) {
    const usGroup = buildMiniUltrasonicMesh();
    usGroup.position.set(0, 34, -98);
    root.add(usGroup);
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

export function buildMiniUltrasonicMesh(): THREE.Group {
  const g = new THREE.Group();
  const pcb = new THREE.Mesh(
    new THREE.BoxGeometry(45, 20, 2.2),
    new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.36 }),
  );
  g.add(pcb);
  // Matte-black L-bracket mounting base so the HC-SR04 sits physically grounded on the chassis deck
  const bracketMat = new THREE.MeshStandardMaterial({ color: '#1e242e', roughness: 0.58, metalness: 0.2 });
  const basePlate = new THREE.Mesh(rbox(45, 2.6, 8.5), bracketMat);
  basePlate.position.set(0, -10.3, 3.2);
  g.add(basePlate);
  const rearRib = new THREE.Mesh(rbox(45, 5.2, 2.2), bracketMat);
  rearRib.position.set(0, -7.8, 1.8);
  g.add(rearRib);
  const canMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.88, roughness: 0.22 });
  const meshMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.5, roughness: 0.6 });
  for (const sx of [-13, 13]) {
    const can = new THREE.Mesh(cyl(8, 8, 12, 18), canMat);
    can.rotation.x = Math.PI / 2;
    can.position.set(sx, 0, -6.5);
    g.add(can);
    const screen = new THREE.Mesh(cyl(6.2, 6.2, 0.8, 14), meshMat);
    screen.rotation.x = Math.PI / 2;
    screen.position.set(sx, 0, -12.6);
    g.add(screen);
  }
  return g;
}

interface CustomCadPlacement {
  group: THREE.Group;
  halfX: number;
  halfZ: number;
  minY: number;
  maxY: number;
}

function buildCustomCadChassisGroup(
  cadResult: CadEvalResult,
  mat: THREE.MeshStandardMaterial,
): CustomCadPlacement {
  const cadGroup = new THREE.Group();
  const [sx, sy, sz] = cadResult.bboxSizeMm;
  const maxDim = Math.max(10, sx, sy, sz);
  // Fit custom CAD solid neatly onto the 128 mm competition wheelbase preserving aspect ratio
  const scale = Math.min(1.15, 128 / maxDim);

  const cx = cadResult.centerOfMassMm[0];
  const cy = cadResult.centerOfMassMm[1];
  const cz = cadResult.centerOfMassMm[2];

  const box = new THREE.Box3();
  for (const part of cadResult.parts) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(part.positions.slice(), 3));
    if (part.normals.length === part.positions.length) {
      geo.setAttribute('normal', new THREE.BufferAttribute(part.normals.slice(), 3));
    } else {
      geo.computeVertexNormals();
    }
    geo.setIndex(new THREE.BufferAttribute(part.indices.slice(), 1));
    geo.computeBoundingBox();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(-cx * scale, -cy * scale, -cz * scale);
    mesh.scale.setScalar(scale);
    cadGroup.add(mesh);
    if (geo.boundingBox) {
      const partBox = geo.boundingBox.clone();
      partBox.min.multiplyScalar(scale).add(mesh.position);
      partBox.max.multiplyScalar(scale).add(mesh.position);
      box.union(partBox);
    }
  }
  // Rest the bottom of the CAD solid cleanly at y = -7 mm (just above wheel ground plane)
  const yShift = Number.isFinite(box.min.y) ? -7 - box.min.y : 0;
  cadGroup.position.set(0, yShift, 0);
  const halfX = Number.isFinite(box.max.x) ? Math.max(36, (box.max.x - box.min.x) / 2) : 50;
  const halfZ = Number.isFinite(box.max.z) ? Math.max(40, (box.max.z - box.min.z) / 2) : 60;
  const minY = -7;
  const maxY = Number.isFinite(box.max.y) ? box.max.y + yShift : 14;
  return { group: cadGroup, halfX, halfZ, minY, maxY };
}

/**
 * Builds the Video-3-inspired Competition Robot in millimeter scale (1 unit = 1 mm).
 * Center of rigid body is at y = 0; wheels touch bottom around y = -18 mm.
 */
export function buildArenaRobotMesh(
  cfg: RobotArenaConfig,
  customCadResult?: CadEvalResult | null,
  camera?: { heightMm: number; tiltDeg: number } | null,
): ArenaRobotVisual {
  const visual = buildArenaRobotBody(cfg, customCadResult);
  if (camera && cfg.scenario === 'line_follower') addCameraMast(visual.root, camera);
  return visual;
}

/** Câmera em um mastro, na altura e na inclinação escolhidas na bancada. */
function addCameraMast(root: THREE.Group, { heightMm, tiltDeg }: { heightMm: number; tiltDeg: number }): void {
  const floor = new THREE.Box3().setFromObject(root).min.y;
  const mat = (color: string, roughness = 0.5) => new THREE.MeshStandardMaterial({ color, roughness });
  const add = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, at: [number, number, number]) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...at);
    mesh.castShadow = true;
    parent.add(mesh);
  };
  const head = new THREE.Group();
  head.position.set(0, floor + heightMm, -70);
  head.rotation.x = -(tiltDeg * Math.PI) / 180;
  add(head, rbox(36, 45, 1.6), mat('#16181c'), [0, 0, 0]);
  add(head, rbox(16, 16, 5), mat('#23272e'), [0, 4, -3]);
  add(head, new THREE.CylinderGeometry(7, 7, 12, 32).rotateX(Math.PI / 2), mat('#23272e'), [0, 4, -11]);
  add(head, new THREE.CylinderGeometry(5, 5, 0.4, 28).rotateX(Math.PI / 2), mat('#3b82f6', 0.1), [0, 4, -17.1]);
  root.add(head);
  const deck = -4;
  const top = floor + heightMm;
  for (const x of [-11, 11]) add(root, rbox(4, top - deck, 4), mat('#f97316', 0.4), [x, (top + deck) / 2, -62]);
  add(root, rbox(26, 4, 12), mat('#f97316', 0.4), [0, top - 2, -65]);
}

function buildArenaRobotBody(cfg: RobotArenaConfig, customCadResult?: CadEvalResult | null): ArenaRobotVisual {
  if (cfg.scenario === 'ftc_modular') {
    return buildFtcRobotMesh(cfg, customCadResult);
  }
  const root = new THREE.Group();
  const matInfo = CHASSIS_MATERIALS[cfg.chassisMaterial];
  const thick = Math.max(1.2, Math.min(5.0, cfg.chassisThicknessMm));
  const useCad = Boolean(
    cfg.useCustomCadChassis && customCadResult?.ok && customCadResult.parts.length > 0,
  );
  const customHex = cfg.chassisColorOverride ?? null;

  const chassisMat = new THREE.MeshStandardMaterial({
    userData: { live: true },
    color:
      customHex ??
      (useCad
        ? '#38bdf8'
        : cfg.chassisMaterial === 'carbon_fiber'
          ? '#ffffff'
          : matInfo.colorHex),
    map: !useCad && !customHex && cfg.chassisMaterial === 'carbon_fiber' ? getCarbonFiberTexture() : null,
    roughness: useCad ? 0.34 : matInfo.roughness,
    metalness: useCad ? 0.28 : matInfo.metalness,
  });

  let cadPlacement: CustomCadPlacement | null = null;
  if (useCad && customCadResult) {
    cadPlacement = buildCustomCadChassisGroup(customCadResult, chassisMat);
    root.add(cadPlacement.group);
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

  // Default tapered-chassis hardware (only rendered when NOT replaced by a custom CAD solid!)
  if (!useCad) {
    for (const sx of [-29, 29]) {
      const rail = new THREE.Mesh(rbox(3.5, 4.5, 36), orangeMat);
      rail.position.set(sx, -2.2 + thick, -32);
      root.add(rail);
    }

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

    for (const side of [-1, 1]) {
      const can = new THREE.Mesh(rbox(16, 10, 12), steelMat);
      can.position.set(side * 12, 1 + thick, 18);
      root.add(can);

      const gearbox = new THREE.Mesh(rbox(10, 10, 12), brassMat);
      gearbox.position.set(side * 25, 1 + thick, 18);
      root.add(gearbox);

      const clamp = new THREE.Mesh(rbox(8, 12.5, 16), orangeMat);
      clamp.position.set(side * 16, 1.8 + thick, 18);
      root.add(clamp);

      const shaft = new THREE.Mesh(cyl(1.8, 1.8, 22, 12), steelMat);
      shaft.rotation.z = Math.PI / 2;
      shaft.position.set(side * 42, 1 + thick, 18);
      root.add(shaft);
    }
  }

  // Selectable Wheel Type: Slick Racing / Knobby Off-Road / Mecanum Rollers
  const wheelType = cfg.wheelType ?? 'slick';
  const wheelX = cadPlacement ? Math.max(54, Math.min(68, cadPlacement.halfX + 8)) : 58;
  const wheelZ = cadPlacement ? Math.min(24, cadPlacement.halfZ * 0.32) : 18;
  const makeWheel = (side: -1 | 1): THREE.Group => {
    if (wheelType === 'mecanum') {
      return makeMecanumWheelMesh(side * wheelX, -1.5, wheelZ, 17, 18, side === -1 ? 1 : -1);
    }

    const wg = new THREE.Group();
    wg.position.set(side * wheelX, -1.5, wheelZ);

    const isOffroad = wheelType === 'offroad';
    const tireR = isOffroad ? 18.2 : 16.5;
    const tireW = isOffroad ? 21 : 16;

    const rubberMat = new THREE.MeshStandardMaterial({
      color: isOffroad ? '#1c2026' : '#16191f',
      roughness: isOffroad ? 0.94 : 0.85,
      metalness: 0.04,
    });
    wg.add(buildSpokedWheel(tireR, tireW, rubberMat, isOffroad ? steelMat : orangeMat));

    if (isOffroad) {
      const lugMat = new THREE.MeshStandardMaterial({ color: '#0f1216', roughness: 0.96 });
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const lug = new THREE.Mesh(rbox(tireW + 0.6, 2.4, 3.6), lugMat);
        lug.position.set(0, Math.cos(a) * tireR, Math.sin(a) * tireR);
        lug.rotation.x = a;
        wg.add(lug);
      }
    }

    return wg;
  };

  const leftWheel = makeWheel(-1);
  const rightWheel = makeWheel(1);
  root.add(leftWheel);
  root.add(rightWheel);
  if (wheelType === 'mecanum') {
    root.add(
      makeMecanumWheelMesh(-58, -1.5, -36, 17, 18, -1),
      makeMecanumWheelMesh(58, -1.5, -36, 17, 18, 1),
    );
  }

  // Green Custom MCU PCB mounted cleanly on standoffs or atop the custom CAD deck
  const deckTopY = cadPlacement ? Math.max(4, cadPlacement.maxY + 1.5) : 15.2 + thick;
  const mcuZ = cadPlacement ? Math.min(20, cadPlacement.halfZ * 0.28) : 22;
  const pcbSide = new THREE.MeshStandardMaterial({ color: '#0a5c36', roughness: 0.4 });
  const pcbTop = new THREE.MeshStandardMaterial({ map: getMcuTopTexture(), roughness: 0.34 });
  const mcu = new THREE.Mesh(new THREE.BoxGeometry(cadPlacement ? 58 : 74, 2.0, cadPlacement ? 38 : 48), [
    pcbSide,
    pcbSide,
    pcbTop,
    pcbSide,
    pcbSide,
    pcbSide,
  ]);
  mcu.position.set(0, deckTopY, mcuZ);
  root.add(mcu);

  // Central QFP MCU chip on top of PCB
  const qfp = new THREE.Mesh(rbox(12, 1.8, 12), darkMat);
  qfp.position.set(0, deckTopY + 1.9, mcuZ);
  root.add(qfp);

  // Rear 2S LiPo / Battery Pack strapped neatly behind/under MCU
  const battShort = cfg.batteryId === 'aa_4x' ? '4xAA 6V' : cfg.batteryId === 'lipo_3s' ? '3S LiPo' : '2S LiPo';
  const batt = new THREE.Mesh(
    new THREE.BoxGeometry(52, 11, 20),
    new THREE.MeshStandardMaterial({ map: getLipoLabelTexture(battShort), roughness: 0.4 }),
  );
  const battY = cadPlacement ? Math.max(2, cadPlacement.minY + 12) : 2 + thick;
  const battZ = cadPlacement ? Math.min(34, cadPlacement.halfZ * 0.55) : 46;
  batt.position.set(0, battY, battZ);
  root.add(batt);

  if (!useCad) {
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
  }

  // Front modular attachments (IR bar / Sumo wedge blade / HC-SR04) adapted to CAD front edge
  const frontEdgeZ = cadPlacement ? -cadPlacement.halfZ : -76;
  const frontAssembly = new THREE.Group();
  const irLedMeshes: THREE.Mesh[] = [];
  const irGlowMeshes: THREE.Mesh[] = [];

  if (cfg.showIrBar !== false) {
    const irZ = cadPlacement ? frontEdgeZ - 4 : -76;
    const irBar = new THREE.Mesh(rbox(86, 2.4, 14), darkMat);
    irBar.position.set(0, -3.5 + thick, irZ);
    frontAssembly.add(irBar);

    for (const ex of [-44, 44]) {
      const cap = new THREE.Mesh(rbox(3.2, 5.2, 15), orangeMat);
      cap.position.set(ex, -2.5 + thick, irZ);
      frontAssembly.add(cap);
    }

    if (!useCad) {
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
    }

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
      led.position.set(lx, -1.6 + thick, irZ);
      frontAssembly.add(led);
      irLedMeshes.push(led);

      const glowMat = new THREE.MeshBasicMaterial({
        color: '#4ade80',
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });
      const glow = new THREE.Mesh(glowGeo, glowMat);
      glow.position.set(lx, -0.6 + thick, irZ);
      frontAssembly.add(glow);
      irGlowMeshes.push(glow);
    }
  }

  if (cfg.showSumoBlade) {
    const bladeZ = cadPlacement ? frontEdgeZ - 8 : -88;
    const blade = new THREE.Mesh(rbox(96, 3.2, 24), steelMat);
    blade.position.set(0, -8.5 + thick, bladeZ);
    blade.rotation.x = 0.46;
    frontAssembly.add(blade);
    const lip = new THREE.Mesh(rbox(96, 2.2, 5), orangeMat);
    lip.position.set(0, -14.0 + thick, bladeZ - 10);
    lip.rotation.x = 0.46;
    frontAssembly.add(lip);
  }

  if (cfg.showUltrasonicSensor) {
    const usGroup = buildMiniUltrasonicMesh();
    const usY = cadPlacement ? cadPlacement.maxY + 10.5 : 12 + thick;
    const usZ = cadPlacement ? -Math.max(18, cadPlacement.halfZ * 0.44) : -56;
    usGroup.position.set(0, usY, usZ);
    root.add(usGroup);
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
      const plate = new THREE.Mesh(rbox(52, 4.2, 24), weightMat);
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
  sumoCrateMesh: THREE.Object3D | null;
  ftcBallMeshes: THREE.Mesh[];
  ftcOpponentMesh: THREE.Group | null;
  detachedPartMesh: THREE.Group;
  /** Gangorras da pista por ladrilhos: giram com a física. */
  seesaws: THREE.Group[];
  /** Vítimas em cena; quem mostra a pista as cria. */
  victims: THREE.Mesh[];
}

/** Inclina cada gangorra como a física diz. */
export function poseSeesaws(seesaws: THREE.Group[], tilts: number[]): void {
  seesaws.forEach((g, i) => (g.rotation.x = tilts[i] ?? 0));
}

/**
 * Builds the 3D arena floor/ramp/dohyo/FTC stage matching Rapier3D's exact geometry in mm (1 unit = 1 mm).
 */
export const lineTrackOf = ({ lineTrackTemplate = 'chicane_s', customTrack }: RobotArenaConfig): TrackRef =>
  lineTrackTemplate === 'custom' ? (customTrack ?? 'chicane_s') : lineTrackTemplate;

/** Rampa com a linha por cima. O pedaço some quando há uma falha no mesmo trecho. */
function buildTrackRamp(deckHex: string, hasGap: boolean): THREE.Group {
  const { slope, top, height, width } = TRACK_RAMP_MM;
  const half = TRACK_RAMP_LENGTH_MM / 2;
  const group = new THREE.Group();
  const profile = new THREE.Shape([
    new THREE.Vector2(-half, 0),
    new THREE.Vector2(-top / 2, height),
    new THREE.Vector2(top / 2, height),
    new THREE.Vector2(half, 0),
  ]);
  const body = new THREE.Mesh(
    new THREE.ExtrudeGeometry(profile, { depth: width, bevelEnabled: false }),
    [
      new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.7 }),
      new THREE.MeshStandardMaterial({ color: deckHex, roughness: 0.5 }),
    ],
  );
  // O perfil nasce no plano XY; vira para correr no eixo Z, o sentido da pista
  body.rotation.y = Math.PI / 2;
  body.position.x = -width / 2;
  group.add(body);

  const lineMat = new THREE.MeshStandardMaterial({ color: '#14171c', roughness: 0.5 });
  const angle = Math.atan2(height, slope);
  const deck = Math.hypot(slope, height);
  const strip = (length: number, y: number, z: number, tilt: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(TRACK_LINE_WIDTH_MM, 1, length), lineMat);
    mesh.position.set(0, y, z);
    mesh.rotation.x = tilt;
    group.add(mesh);
  };
  strip(deck, height / 2, (top + slope) / 2, angle);
  strip(deck, height / 2, -(top + slope) / 2, -angle);
  if (!hasGap) strip(top, height, 0, 0);
  group.traverse((o) => {
    o.receiveShadow = true;
    o.castShadow = o === body;
  });
  return group;
}

/** Uma vítima: esfera prateada e brilhante para a viva, preta fosca para a morta. */
export function buildVictim({ kind, radiusMm }: Pick<ArenaObject, 'kind' | 'radiusMm'>): THREE.Mesh {
  const material =
    kind === 'live'
      ? new THREE.MeshStandardMaterial({ color: '#e3e8ee', roughness: 0.24, metalness: 0.85 })
      : new THREE.MeshStandardMaterial({ color: '#16181c', roughness: 0.7 });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(radiusMm, 32, 22), material);
  ball.castShadow = true;
  ball.receiveShadow = true;
  return ball;
}

/** Placa com o desenho do piso por cima, na altura e na inclinação do ladrilho. */
function tileSlab(heightAt: (x: number, z: number) => number, bottom: (x: number, z: number) => number, uvAt: (x: number, z: number) => [number, number]): THREE.BufferGeometry {
  const half = TILE_MM / 2;
  const corners: Array<[number, number]> = [[-half, -half], [-half, half], [half, half], [half, -half]];
  const [pos, uv]: [number[], number[]] = [[], []];
  const quad = (points: Array<[number, number, number]>, uvs: Array<[number, number]>) => {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      pos.push(...points[i]);
      uv.push(...uvs[i]);
    }
  };
  quad(corners.map(([x, z]) => [x, heightAt(x, z), z]), corners.map(([x, z]) => uvAt(x, z)));
  const top = pos.length / 3;
  corners.forEach(([x0, z0], i) => {
    const [x1, z1] = corners[(i + 1) % 4];
    quad([[x0, bottom(x0, z0), z0], [x1, bottom(x1, z1), z1], [x1, heightAt(x1, z1), z1], [x0, heightAt(x0, z0), z0]], [[0, 0], [0, 0], [0, 0], [0, 0]]);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.addGroup(0, top, 0);
  g.addGroup(top, pos.length / 3 - top, 1);
  g.computeVertexNormals();
  return g;
}

/** Rampas, tablados, lombadas, passagens, gangorras e marcadores. Devolve o que se mexe. */
function buildTileStage(root: THREE.Group, tiles: TileScene, size: { width: number; depth: number }, floorMat: THREE.Material): THREE.Group[] {
  const wood = new THREE.MeshStandardMaterial({ color: '#b98d5b', roughness: 0.75 });
  const orange = new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.6 });
  const white = new THREE.MeshStandardMaterial({ color: '#f4f5f7', roughness: 0.55 });
  const black = new THREE.MeshStandardMaterial({ color: '#14171c', roughness: 0.6 });
  const add = (parent: THREE.Object3D, mesh: THREE.Mesh, x: number, y: number, z: number) => {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  /** Ponto do ladrilho girado → lugar dele no desenho do piso. */
  const uvFrom = (cx: number, cz: number, yaw: number) => (x: number, z: number): [number, number] => {
    const [wx, wz] = [cx + x * Math.cos(yaw) + z * Math.sin(yaw), cz - x * Math.sin(yaw) + z * Math.cos(yaw)];
    return [(wx + size.width / 2) / size.width, 1 - (wz + size.depth / 2) / size.depth];
  };
  const half = TILE_MM / 2;

  for (const t of tiles.raised) {
    const yaw = headingYaw(t.heading);
    const slab = tileSlab((_x, z) => t.from + ((t.to - t.from) * (half - z)) / TILE_MM + 0.3, () => 0, uvFrom(t.x, t.z, yaw));
    add(root, new THREE.Mesh(slab, [floorMat, wood]), t.x, 0, t.z).rotation.y = yaw;
  }

  for (const { x, z, y, yawRad, skew = 0 } of tiles.bumps) {
    const { depth, height, width } = BUMP_MM;
    const arch = new THREE.Shape([
      new THREE.Vector2(-depth / 2, 0),
      new THREE.Vector2(-depth / 6, height),
      new THREE.Vector2(depth / 6, height),
      new THREE.Vector2(depth / 2, 0),
    ]);
    const g = new THREE.Group();
    const body = add(g, new THREE.Mesh(new THREE.ExtrudeGeometry(arch, { depth: width, bevelEnabled: false }), white), -width / 2, 0, 0);
    body.rotation.y = Math.PI / 2;
    // A linha continua por cima da lombada
    const line = new THREE.ExtrudeGeometry(arch, { depth: TRACK_LINE_WIDTH_MM, bevelEnabled: false });
    line.scale(1.01, 1.06, 1);
    // Lombada torta: a linha cruza na diagonal dela
    const at = line.getAttribute('position');
    if (skew) for (let i = 0; i < at.count; i++) at.setZ(i, at.getZ(i) + at.getX(i) * Math.tan(skew));
    add(g, new THREE.Mesh(line, black), -TRACK_LINE_WIDTH_MM / 2, 0, 0).rotation.y = Math.PI / 2;
    g.position.set(x, y, z);
    g.rotation.y = yawRad;
    root.add(g);
  }

  for (const { x, z, y, yawRad } of tiles.gates) {
    const { inside, post } = GATE_MM;
    const g = new THREE.Group();
    for (const side of [-1, 1]) add(g, new THREE.Mesh(rbox(post, inside, post), orange), (side * (inside + post)) / 2, inside / 2, 0);
    add(g, new THREE.Mesh(rbox(inside + 2 * post, post, post), orange), 0, inside + post / 2, 0);
    g.position.set(x, y, z);
    g.rotation.y = yawRad;
    root.add(g);
  }

  for (const { x, z, y, yawRad } of tiles.sticks) {
    const { length, width, height } = STICK_MM;
    add(root, new THREE.Mesh(rbox(length, height, width), wood), x, y + height / 2, z).rotation.y = yawRad;
  }
  for (const { x, z, y, yawRad } of tiles.walls) {
    const { thick, height } = CORRIDOR_MM;
    add(root, new THREE.Mesh(rbox(thick, height, TILE_MM - 4), white), x, y + height / 2, z).rotation.y = yawRad;
  }

  for (const { x, z, y } of tiles.checkpoints) add(root, new THREE.Mesh(new THREE.CylinderGeometry(12, 12, 30, 20), orange), x, y + 15, z);

  return tiles.seesaws.map(({ x, z, y, yawRad }) => {
    const base = new THREE.Group();
    base.position.set(x, y, z);
    base.rotation.y = yawRad;
    const pivot = SEESAW_PIVOT_MM - SEESAW.thickMm;
    add(base, new THREE.Mesh(new THREE.CylinderGeometry(7, 7, TILE_MM - 20, 20), black), 0, pivot, 0).rotation.z = Math.PI / 2;
    for (const side of [-1, 1]) add(base, new THREE.Mesh(rbox(14, pivot + 8, 34), wood), side * (half - 16), (pivot + 8) / 2, 0);
    const plank = new THREE.Group();
    plank.position.y = SEESAW_PIVOT_MM;
    add(plank, new THREE.Mesh(tileSlab(() => 0.3, () => -SEESAW.thickMm, uvFrom(x, z, yawRad)), [floorMat, wood]), 0, 0, 0);
    plank.rotation.x = (SEESAW.deg * Math.PI) / 180;
    base.add(plank);
    root.add(base);
    return plank;
  });
}

export function buildArenaStageMesh(cfg: RobotArenaConfig): ArenaStageVisual {
  const root = new THREE.Group();
  const floor = FLOOR_MATERIALS[cfg.floorMaterial];
  let sumoCrateMesh: THREE.Object3D | null = null;
  const ftcBallMeshes: THREE.Mesh[] = [];
  let ftcOpponentMesh: THREE.Group | null = null;
  const seesaws: THREE.Group[] = [];

  if (cfg.scenario === 'line_follower') {
    const { board: size, tiles } = getTrackLayout(lineTrackOf(cfg));
    const floorMat = new THREE.MeshStandardMaterial({
        map: getLineTrackTexture(floor.colorHex, lineTrackOf(cfg)),
        roughness: 0.32,
        metalness: 0.04,
      });
    const board = new THREE.Mesh(new THREE.BoxGeometry(size.width, 20, size.depth), floorMat);
    board.position.y = -10;
    board.receiveShadow = true;
    root.add(board);

    const { side, height } = TRACK_OBSTACLE_MM;
    if (tiles) seesaws.push(...buildTileStage(root, tiles, size, floorMat));
    for (const { x, z, yawRad, y = 0 } of getTrackLayout(lineTrackOf(cfg)).obstacles) {
      const box = new THREE.Mesh(
        rbox(side, height, side),
        new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.7 }),
      );
      box.position.set(x, y + height / 2, z);
      box.rotation.y = yawRad;
      box.castShadow = true;
      box.receiveShadow = true;
      root.add(box);
    }

    const track = getTrackLayout(lineTrackOf(cfg));
    for (const { x, z, yawRad } of track.ramps) {
      const middle = track.points.findIndex((p, i) => !track.visible[i] && Math.hypot(p.x - x, p.z - z) < 120);
      const ramp = buildTrackRamp(floor.colorHex, middle >= 0);
      ramp.position.set(x, 0, z);
      ramp.rotation.y = yawRad;
      root.add(ramp);
    }

    for (const { x, z, size } of track.room ? roomWalls(track.room) : []) {
      const wall = new THREE.Mesh(rbox(...size), new THREE.MeshStandardMaterial({ color: '#eef1f4', roughness: 0.65 }));
      wall.position.set(x, size[1] / 2, z);
      wall.castShadow = true;
      wall.receiveShadow = true;
      root.add(wall);
    }

    // Subtle dark competition border frame
    const frameMat = new THREE.MeshStandardMaterial({ color: '#1e242e', roughness: 0.6 });
    const curbs: Array<[number, number, number, number, number, number]> = [
      [0, 10, -size.depth / 2 - 12, size.width + 48, 24, 24],
      [0, 10, size.depth / 2 + 12, size.width + 48, 24, 24],
      [-size.width / 2 - 12, 10, 0, 24, 24, size.depth],
      [size.width / 2 + 12, 10, 0, 24, 24, size.depth],
    ];
    for (const [x, y, z, w, h, d] of curbs) {
      const m = new THREE.Mesh(rbox(w, h, d), frameMat);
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
    const launch = new THREE.Mesh(rbox(rampW, thick, 800), deckMat);
    launch.position.set(0, -thick / 2, startZ + 400);
    launch.receiveShadow = true;
    root.add(launch);

    // Inclined ramp slab
    const ramp = new THREE.Mesh(rbox(rampW, thick, rampLen), deckMat);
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
      const rail = new THREE.Mesh(rbox(16, 45, rampLen), railMat);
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
    if (cfg.sumoRival && cfg.sumoRival !== 'box') {
      sumoCrateMesh = buildMiniSumo(cfg.sumoRival === 'competidor' ? '#dc2626' : '#d97706').root;
      root.add(sumoCrateMesh);
      return { root, sumoCrateMesh, ftcBallMeshes, ftcOpponentMesh, detachedPartMesh: buildDetachedPart(root), seesaws, victims: [] };
    }
    const crateTex = getCrateBadgeTexture(cfg.sumoBoxMassGrams);
    const crateMat = new THREE.MeshStandardMaterial({
      map: crateTex,
      roughness: 0.45,
      metalness: 0.12,
    });
    sumoCrateMesh = new THREE.Mesh(rbox(110, 90, 110), crateMat);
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
      const wMesh = new THREE.Mesh(rbox(ww, 120, wd), wallMat);
      wMesh.position.set(wx, 60, wz);
      root.add(wMesh);
    }

    // Central FTC Aluminum A-Frame Scoring Truss with diagonal legs + Hexagonal Baskets + AprilTags!
    const trussZ = FTC_TRUSS_Z_M * 1000;
    const alumMat = new THREE.MeshStandardMaterial({
      map: getUChannelTexture(),
      color: '#e2e8f0',
      metalness: 0.82,
      roughness: 0.24,
    });
    const footMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55 });
    for (const lx of [-580, 580]) {
      // Angled A-frame front & back diagonal legs meeting at top apex
      for (const sideZ of [-1, 1]) {
        const leg = new THREE.Mesh(rbox(36, 700, 36), alumMat);
        leg.position.set(lx, 330, trussZ + sideZ * 105);
        leg.rotation.x = -sideZ * 0.28;
        leg.castShadow = true;
        root.add(leg);

        const foot = new THREE.Mesh(rbox(72, 14, 72), footMat);
        foot.position.set(lx, 7, trussZ + sideZ * 200);
        root.add(foot);
      }
      const brace = new THREE.Mesh(rbox(32, 32, 340), alumMat);
      brace.position.set(lx, 180, trussZ);
      root.add(brace);
    }
    const crossbar = new THREE.Mesh(rbox(1220, 52, 44), alumMat);
    crossbar.position.set(0, 310, trussZ);
    root.add(crossbar);
    const topBar = new THREE.Mesh(rbox(1220, 38, 38), alumMat);
    topBar.position.set(0, 648, trussZ);
    root.add(topBar);

    // Red & Blue elevated scoring baskets + polycarbonate shields + AprilTag markers
    const basketConfigs: Array<{ x: number; color: string; tagId: number }> = [
      { x: -340, color: '#dc2626', tagId: 11 },
      { x: 340, color: '#2563eb', tagId: 12 },
    ];
    for (const b of basketConfigs) {
      const frameMat = new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.34, metalness: 0.2 });
      const polyMat = new THREE.MeshStandardMaterial({
        color: b.color,
        transparent: true,
        opacity: 0.42,
        roughness: 0.2,
      });
      const back = new THREE.Mesh(rbox(360, 260, 18), frameMat);
      back.position.set(b.x, 480, trussZ - 120);
      root.add(back);

      const tray = new THREE.Mesh(rbox(360, 18, 220), frameMat);
      tray.position.set(b.x, 360, trussZ - 10);
      root.add(tray);

      const rim = new THREE.Mesh(rbox(368, 16, 16), alumMat);
      rim.position.set(b.x, 588, trussZ + 96);
      root.add(rim);

      for (const sx of [-174, 174]) {
        const side = new THREE.Mesh(rbox(12, 220, 220), polyMat);
        side.position.set(b.x + sx, 470, trussZ - 10);
        root.add(side);
      }

      const tag = new THREE.Mesh(
        new THREE.PlaneGeometry(88, 88),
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

    // Patrolling blocking opponent robot (Team 17176 Mecanum defender with real wheels & team plates!)
    const opp = new THREE.Group();
    const oppUChan = new THREE.MeshStandardMaterial({
      map: getUChannelTexture(),
      color: '#60a5fa',
      metalness: 0.68,
      roughness: 0.32,
    });
    const oppBody = new THREE.Mesh(new THREE.BoxGeometry(200, 38, 200), oppUChan);
    oppBody.castShadow = true;
    opp.add(oppBody);
    const oppPlateMat = new THREE.MeshStandardMaterial({
      map: getTeamPlateTexture('TEAM 17176', '#1e3a8a', '#38bdf8'),
      roughness: 0.35,
    });
    for (const sz of [-101.5, 101.5]) {
      const plate = new THREE.Mesh(rbox(176, 32, 3), oppPlateMat);
      plate.position.set(0, 2, sz);
      opp.add(plate);
    }
    const oppTop = new THREE.Mesh(
      new THREE.BoxGeometry(148, 14, 120),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45 }),
    );
    oppTop.position.y = 26;
    opp.add(oppTop);
    opp.add(
      makeMecanumWheelMesh(-108, -4, 58, 26, 22, 1),
      makeMecanumWheelMesh(108, -4, 58, 26, 22, -1),
      makeMecanumWheelMesh(-108, -4, -58, 26, 22, -1),
      makeMecanumWheelMesh(108, -4, -58, 26, 22, 1),
    );
    root.add(opp);
    ftcOpponentMesh = opp;
  }

  return { root, sumoCrateMesh, ftcBallMeshes, ftcOpponentMesh, detachedPartMesh: buildDetachedPart(root), seesaws, victims: [] };
}

/** Robô adversário do sumô. A origem é o centro do casco, a 24 mm do piso; a frente é -Z. */
/** Mini-sumô de 100 × 100 mm. Nada passa das medidas que a física usa para o contato. */
export function buildMiniSumo(color: string): { root: THREE.Group; leftWheel: THREE.Group; rightWheel: THREE.Group } {
  const root = new THREE.Group();
  const halfX = MINI_SUMO_MM.width / 2;
  const front = -MINI_SUMO_MM.depth / 2;
  const back = MINI_SUMO_MM.depth / 2;
  const floor = -MINI_SUMO_MM.height / 2;
  const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.18 });
  const dark = new THREE.MeshStandardMaterial({ color: '#181c22', roughness: 0.6 });
  const steel = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.25, metalness: 0.85 });
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material | THREE.Material[], x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    root.add(mesh);
    return mesh;
  };

  // Rampa de aço: a ponta rente ao chão é a primeira parte a tocar o outro robô
  const wedge = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(38, 0), new THREE.Vector2(38, 30)]);
  const blade = add(
    new THREE.ExtrudeGeometry(wedge, { depth: MINI_SUMO_MM.width, bevelEnabled: false }),
    steel,
    halfX,
    floor + 0.6,
    front,
  );
  blade.rotation.y = -Math.PI / 2;
  // Entre as rodas, o casco estreita; atrás delas, volta à largura toda
  add(rbox(68, 30, 62), paint, 0, 2, back - 31);
  add(rbox(MINI_SUMO_MM.width, 24, 12), paint, 0, 2, back - 6);
  add(rbox(60, 3, 46), dark, 0, 18.5, 22);
  const board = new THREE.MeshStandardMaterial({ color: '#0a5c36', roughness: 0.4 });
  const boardTop = new THREE.MeshStandardMaterial({ map: getMcuTopTexture(), roughness: 0.34 });
  add(new THREE.BoxGeometry(54, 2, 40), [board, board, boardTop, board, board, board], 0, 22, 22);
  const sonar = buildMiniUltrasonicMesh();
  sonar.position.set(0, 28, -8);
  root.add(sonar);

  const wheel = (side: -1 | 1) => {
    const group = new THREE.Group();
    group.position.set(side * (halfX - 7.5), floor + 16.5, 14);
    group.add(buildSpokedWheel(16.5, 13, dark, steel));
    root.add(group);
    return group;
  };
  const [leftWheel, rightWheel] = [wheel(-1), wheel(1)];
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true;
  });
  return { root, leftWheel, rightWheel };
}

/** Contorno do robô como ele aparece na tela, para a física usar no contato. */
export function measureHull(robot: THREE.Object3D): HullSlice[] {
  robot.updateMatrixWorld(true);
  const toRobot = robot.matrixWorld.clone().invert();
  const slices: HullSlice[] = [
    { halfX: 0, zFrom: HULL_SPLIT_MM, zTo: HULL_SPLIT_MM },
    { halfX: 0, zFrom: HULL_SPLIT_MM, zTo: HULL_SPLIT_MM },
  ];
  const [rear, front] = slices;
  const at = new THREE.Vector3();
  robot.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const points = o.geometry.getAttribute('position');
    const matrix = toRobot.clone().multiply(o.matrixWorld);
    for (let i = 0; i < points.count; i++) {
      at.fromBufferAttribute(points, i).applyMatrix4(matrix);
      const slice = at.z >= HULL_SPLIT_MM ? rear : front;
      slice.halfX = Math.max(slice.halfX, Math.abs(at.x));
      rear.zTo = Math.max(rear.zTo, at.z);
      front.zFrom = Math.min(front.zFrom, at.z);
    }
  });
  return slices.filter((s) => s.zTo - s.zFrom > 1 && s.halfX > 1);
}

/** Barra da frente que se solta na ruptura; fica escondida até lá. */
function buildDetachedPart(root: THREE.Group): THREE.Group {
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
    const cap = new THREE.Mesh(rbox(4, 6.5, 17), brokenCapMat);
    cap.position.set(ex, 0.5, 0);
    detachedPartMesh.add(cap);
  }
  root.add(detachedPartMesh);
  return detachedPartMesh;
}
