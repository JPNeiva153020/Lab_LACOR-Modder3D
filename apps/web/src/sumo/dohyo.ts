import * as THREE from 'three';
import { DUEL_BORDER_M, DUEL_HEIGHT_M, DUEL_RADIUS_M } from '@lacor/physics-arena';

/** Dojô de mini-sumô nas medidas do regulamento, com o topo pintado. */
export function buildDohyo(): THREE.Group {
  const root = new THREE.Group();
  const radius = DUEL_RADIUS_M * 1000;
  const height = DUEL_HEIGHT_M * 1000;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const mm = 512 / radius;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 1024, 1024);
    ctx.fillStyle = '#17191e';
    ctx.beginPath();
    ctx.arc(512, 512, (radius - DUEL_BORDER_M * 1000) * mm, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.font = '700 90px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LACOR', 512, 300);
    ctx.fillText('LACOR', 512, 790);
    ctx.fillStyle = '#8a4b23';
    for (const y of [-50, 50]) ctx.fillRect(512 - 50 * mm, 512 + (y - 5) * mm, 100 * mm, 10 * mm);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const top = new THREE.Mesh(new THREE.CircleGeometry(radius, 96), new THREE.MeshStandardMaterial({ map, roughness: 0.55 }));
  top.rotation.x = -Math.PI / 2;
  top.position.y = height;
  const side = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, height - 0.2, 96, 1, true),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.7 }),
  );
  side.position.y = height / 2;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1400, 64), new THREE.MeshStandardMaterial({ color: '#2b313b', roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2;
  root.add(top, side, floor);
  for (const m of [top, side, floor]) m.receiveShadow = true;
  return root;
}
