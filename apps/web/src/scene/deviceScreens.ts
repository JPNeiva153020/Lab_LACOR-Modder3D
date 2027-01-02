import * as THREE from 'three';
import type { DeviceView } from '@lacor/sim-kernel';

/** Onde fica a tela em cada peça: largura, fundo e centro, em milímetros. */
const SCREENS: Record<string, { w: number; d: number; at: [number, number, number]; round?: boolean }> = {
  'display.lcd1602': { w: 64.5, d: 16, at: [0, 9.1, 0] },
  'display.lcd2004': { w: 77, d: 26, at: [0, 9.1, -2] },
  'display.oled.ssd1306': { w: 23.2, d: 13, at: [0, 3.34, 2.2] },
  'display.nokia5110': { w: 34, d: 24, at: [0, 6.1, -3] },
  'display.tft': { w: 45, d: 65, at: [0, 5.1, -6] },
  'display.tft.round': { w: 32.8, d: 32.8, at: [0, 4.8, -4], round: true },
  'display.tm1637': { w: 29.6, d: 13.6, at: [0, 10.1, -2] },
  'display.max7219': { w: 32, d: 32, at: [0, 14, -8] },
};
const line = (n: number, step: number, y: number, z: number) => Array.from({ length: n }, (_, i): [number, number, number] => [(i - (n - 1) / 2) * step, y, z]);
/** LEDs endereçáveis que a peça tem. */
const PIXELS: Record<string, Array<[number, number, number]>> = {
  'indicator.neopixel.8': line(8, 6.4, 3.25, -1.6),
  'indicator.neopixel.strip': Array.from({ length: 6 }, (_, i) => [-40 + i * 18, 3.25, 0]),
  'indicator.neopixel.ring': Array.from({ length: 12 }, (_, i) => [Math.cos((i / 12) * Math.PI * 2) * 18, 3.25, Math.sin((i / 12) * Math.PI * 2) * 18]),
};

/** Tela e LEDs que só aparecem quando o código manda algo para a peça. */
export function addDeviceScreen(group: THREE.Group, kind: string, partId: string): void {
  const own = { kind: 'part_body', partId };
  const screen = SCREENS[kind];
  if (screen) {
    const mesh = new THREE.Mesh(screen.round ? new THREE.CircleGeometry(screen.w / 2, 48) : new THREE.PlaneGeometry(screen.w, screen.d), new THREE.MeshBasicMaterial({ toneMapped: false }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(...screen.at);
    mesh.visible = false;
    mesh.userData = { ...own, dynamicRole: 'screen', tall: screen.d > screen.w };
    group.add(mesh);
  }
  for (const [index, at] of (PIXELS[kind] ?? []).entries()) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.3, 20), new THREE.MeshBasicMaterial({ toneMapped: false }));
    mesh.position.set(...at);
    mesh.visible = false;
    mesh.userData = { ...own, dynamicRole: 'pixel', index };
    group.add(mesh);
  }
}

/** Passa para a cena o que a peça mostra agora. Só redesenha quando mudou. */
export function showDeviceView(mesh: THREE.Mesh, view: DeviceView | undefined): void {
  const mat = mesh.material as THREE.MeshBasicMaterial;
  if (mesh.userData.dynamicRole === 'pixel') {
    const color = view?.kind === 'pixels' ? view.colors[mesh.userData.index as number] : undefined;
    mesh.visible = Boolean(color);
    // O LED acende mais do que o número sugere aos olhos
    if (color) mat.color.setHex(color).multiplyScalar(1.35);
    return;
  }
  mesh.visible = view !== undefined;
  if (!view || mesh.userData.rev === view.rev) return;
  mesh.userData.rev = view.rev;
  let texture = mat.map as THREE.CanvasTexture | null;
  if (!texture) {
    texture = new THREE.CanvasTexture(document.createElement('canvas'));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    mat.map = texture;
    mat.needsUpdate = true;
  }
  const canvas = texture.image as HTMLCanvasElement;
  const before = canvas.width;
  paintDeviceView(canvas, view, Boolean(mesh.userData.tall));
  // A placa de vídeo não aceita a mesma textura com outro tamanho
  if (before !== canvas.width) texture.dispose();
  texture.needsUpdate = true;
}

/** Segmentos de A a G: posição e tamanho dentro de um dígito de 10 por 18. */
const SEGMENTS = [[2, 0.6, 6, 1.8], [7.8, 2, 1.8, 6.4], [7.8, 9.6, 1.8, 6.4], [2, 15.6, 6, 1.8], [0.4, 9.6, 1.8, 6.4], [0.4, 2, 1.8, 6.4], [2, 8.1, 6, 1.8]];

/** Desenha o que a peça mostra. Com `tall`, a imagem deitada é girada para caber na tela em pé. */
export function paintDeviceView(canvas: HTMLCanvasElement, view: DeviceView, tall = false): void {
  const size = (w: number, h: number) => {
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    return ctx;
  };
  if (view.kind === 'text') {
    const cols = view.rows[0]?.length ?? 16;
    const ctx = size(cols * 26 + 24, view.rows.length * 44 + 20);
    ctx.fillStyle = view.light ? '#2448e0' : '#101f5c';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = 'bold 34px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    view.rows.forEach((row, y) =>
      [...row].forEach((char, x) => {
        ctx.fillStyle = 'rgba(255,255,255,0.07)';
        ctx.fillRect(14 + x * 26, 12 + y * 44, 22, 40);
        ctx.fillStyle = view.light ? '#f4f7ff' : '#4a5fae';
        ctx.fillText(char, 25 + x * 26, 33 + y * 44);
      }),
    );
  } else if (view.kind === 'screen') {
    const k = Math.max(1, Math.round(512 / Math.max(view.w, view.h)));
    const turned = tall && view.w > view.h;
    const [w, h] = [view.w * k, view.h * k];
    const ctx = turned ? size(h, w) : size(w, h);
    if (turned) ctx.transform(0, 1, -1, 0, h, 0);
    ctx.scale(k, k);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, view.w, view.h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 1;
    for (const op of view.ops) {
      ctx.fillStyle = ctx.strokeStyle = op.color;
      if (op.op === 'fill') ctx.fillRect(0, 0, view.w, view.h);
      else if (op.op === 'box') ctx.fillRect(op.x, op.y, op.w, op.h);
      else if (op.op === 'rect') ctx.strokeRect(op.x + 0.5, op.y + 0.5, op.w - 1, op.h - 1);
      else if (op.op === 'text') {
        ctx.font = `bold ${op.size * 8.6}px monospace`;
        [...op.text].forEach((char, i) => ctx.fillText(char, op.x + op.size * (2.9 + i * 6), op.y + op.size * 4.1));
      } else if (op.op === 'line' || op.op === 'circle' || op.op === 'disc') {
        ctx.beginPath();
        if (op.op === 'line') {
          ctx.moveTo(op.x + 0.5, op.y + 0.5);
          ctx.lineTo(op.x2 + 0.5, op.y2 + 0.5);
        } else ctx.arc(op.x + 0.5, op.y + 0.5, Math.max(0.5, op.r), 0, Math.PI * 2);
        if (op.op === 'disc') ctx.fill();
        else ctx.stroke();
      }
    }
  } else if (view.kind === 'digits') {
    const ctx = size(504, 232);
    ctx.scale(10, 10);
    ctx.fillStyle = '#12151a';
    ctx.fillRect(0, 0, 50.4, 23.2);
    view.segments.forEach((bits, digit) => {
      const x = 2.2 + digit * 12 + (digit > 1 ? 1.2 : 0);
      SEGMENTS.forEach(([sx, sy, w, h], i) => {
        ctx.fillStyle = (bits >> i) & 1 ? '#ff3b30' : '#2a1416';
        ctx.fillRect(x + sx, 2.6 + sy, w, h);
      });
    });
    ctx.fillStyle = (view.segments[1] ?? 0) & 0x80 ? '#ff3b30' : '#2a1416';
    for (const y of [7.6, 13.8]) ctx.fillRect(25.1, y, 1.7, 1.7);
  } else if (view.kind === 'matrix') {
    const ctx = size(256, 256);
    ctx.fillStyle = '#12151a';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 64; i++) {
      ctx.fillStyle = ((view.rows[i >> 3] ?? 0) >> (7 - (i & 7))) & 1 ? '#ff3b30' : '#3a1a1c';
      ctx.beginPath();
      ctx.arc(16 + (i & 7) * 32, 16 + (i >> 3) * 32, 12.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
