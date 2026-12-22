import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** Caixa com quinas levemente arredondadas; peças muito finas continuam com quina viva. */
export function rbox(w: number, h: number, d: number, radius?: number): THREE.BoxGeometry {
  const min = Math.min(w, h, d);
  if (min < 1.5) return new THREE.BoxGeometry(w, h, d);
  const r = Math.min(radius ?? Math.min(min * 0.12, 0.7), min / 2 - 0.05);
  return new RoundedBoxGeometry(w, h, d, r > 1 ? 3 : 1, r);
}

/** Cilindro com chanfro nas bordas. Sem grupos: não serve para lista de materiais. */
export function can(radius: number, height: number, bevel = 0.4, segments = 36): THREE.LatheGeometry {
  const b = Math.min(bevel, radius * 0.4, height * 0.4);
  const h = height / 2;
  const half: [number, number][] = [
    [radius - b - 0.01, h],
    [radius - b, h],
    [radius - b * 0.3, h - b * 0.3],
    [radius, h - b],
    [radius, h - b - 0.01],
  ];
  const profile = [
    new THREE.Vector2(0, -h),
    ...[...half].map(([x, y]) => new THREE.Vector2(x, -y)),
    ...[...half].reverse().map(([x, y]) => new THREE.Vector2(x, y)),
    new THREE.Vector2(0, h),
  ];
  return new THREE.LatheGeometry(profile, segments);
}

export function cyl(rTop: number, rBottom: number, h: number, segments = 24): THREE.BufferGeometry {
  if (rTop === rBottom && rTop >= 1.5 && h >= 1.5) {
    return can(rTop, h, Math.min(0.35, rTop * 0.12), Math.max(segments, 32));
  }
  return new THREE.CylinderGeometry(rTop, rBottom, h, rTop > 2 ? Math.max(segments, 32) : segments);
}

/**
 * Recomputes top-down planar UVs directly from final world-aligned (x, z) coordinates
 * so silkscreen CanvasTextures align sub-millimeter accurately on ExtrudeGeometry.
 */
export function applyPlanarTopUVs(geometry: THREE.BufferGeometry, width: number, depth: number): void {
  const pos = geometry.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) + width / 2) / width;
    uv[i * 2 + 1] = 1 - (pos.getZ(i) + depth / 2) / depth;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/**
 * Placa de circuito centrada na origem, com cantos arredondados e furos reais.
 * Materiais: [faces, borda].
 */
export function pcbPlate(
  w: number,
  d: number,
  holes: ReadonlyArray<readonly [number, number, number]> = [],
  thickness = 1.6,
): THREE.ExtrudeGeometry {
  const r = 1.2;
  const x = w / 2;
  const y = d / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y);
  shape.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(x, y - r);
  shape.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  shape.lineTo(-x + r, y);
  shape.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(-x, -y + r);
  shape.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  for (const [hx, hz, hr] of holes) {
    const hole = new THREE.Path();
    hole.absarc(hx, -hz, hr, 0, Math.PI * 2, true);
    shape.holes.push(hole);
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 8,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -thickness / 2, 0);
  applyPlanarTopUVs(geo, w, d);
  return geo;
}

/** Disco serrilhado (botão giratório, tampa) com eixo em Y. */
export function knurled(radius: number, height: number, ridges = 30): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i <= ridges * 2; i++) {
    const a = (i / (ridges * 2)) * Math.PI * 2;
    const r = i % 2 === 0 ? radius : radius * 0.94;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height - 0.8,
    bevelEnabled: true,
    bevelThickness: 0.4,
    bevelSize: 0.4,
    bevelOffset: -0.4,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -height / 2 + 0.4, 0);
  return geo;
}

/** Pneu com eixo em Z: ombros arredondados e banda com sulcos. */
export function tire(radius: number, width: number, innerRadius: number): THREE.BufferGeometry {
  const h = width / 2;
  const s = Math.min(1.6, h * 0.35);
  const profile: [number, number][] = [
    [innerRadius, -h + 0.6],
    [innerRadius + 0.6, -h],
    [radius - s, -h],
    [radius - s * 0.3, -h + s * 0.3],
    [radius, -h + s],
  ];
  const lanes = 3;
  const lane = (width - s * 2) / lanes;
  for (let i = 1; i < lanes; i++) {
    const c = -h + s + lane * i;
    profile.push([radius, c - 0.45], [radius - 0.7, c - 0.35], [radius - 0.7, c + 0.35], [radius, c + 0.45]);
  }
  profile.push(
    [radius, h - s],
    [radius - s * 0.3, h - s * 0.3],
    [radius - s, h],
    [innerRadius + 0.6, h],
    [innerRadius, h - 0.6],
    [innerRadius, -h + 0.6],
  );
  const geo = new THREE.LatheGeometry(
    profile.map(([x, y]) => new THREE.Vector2(x, y)),
    40,
  );
  geo.rotateX(Math.PI / 2);
  return geo;
}

/** Pá de hélice ao longo de +Z, com corda variável e torção do cubo à ponta. */
export function propellerBlade(length: number, hand: 1 | -1): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-1.3, 0);
  shape.bezierCurveTo(-3.6, length * 0.25, -3.4, length * 0.7, -1.2, length);
  shape.quadraticCurveTo(0.6, length * 1.03, 1.5, length * 0.94);
  shape.bezierCurveTo(2.7, length * 0.6, 2.4, length * 0.25, 1.3, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.5,
    bevelEnabled: true,
    bevelThickness: 0.2,
    bevelSize: 0.2,
    bevelSegments: 1,
    curveSegments: 14,
  });
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const chord = pos.getX(i);
    const span = pos.getY(i);
    const thick = pos.getZ(i) - 0.25;
    const twist = hand * (0.62 - 0.4 * Math.min(1, Math.max(0, span / length)));
    pos.setXYZ(
      i,
      thick * Math.cos(twist) + chord * Math.sin(twist),
      chord * Math.cos(twist) - thick * Math.sin(twist),
      span,
    );
  }
  geo.computeVertexNormals();
  return geo;
}

/** Mola de contato com eixo em X. */
export function spring(radius: number, length: number, turns: number, wire: number): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  const steps = turns * 9;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = t * turns * Math.PI * 2;
    const r = radius * (1 - 0.45 * t);
    pts.push(new THREE.Vector3((t - 0.5) * length, Math.sin(a) * r, Math.cos(a) * r));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), steps, wire, 5, false);
}
