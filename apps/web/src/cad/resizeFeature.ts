import type { CadFeatureNode } from '@lacor/cad-kernel';

type Scale = [number, number, number];

/** Meio milímetro é o passo do arraste; nada fica menor que isso. */
const step = (mm: number) => Math.max(0.5, Math.round(mm * 2) / 2);
/** Num raio, vale o eixo que o usuário puxou. */
const pulled = (...scales: number[]) => scales.reduce((a, b) => (Math.abs(b - 1) > Math.abs(a - 1) ? b : a));

/** Medidas novas de uma forma esticada pela alça 3D. Peças do catálogo têm tamanho fixo. */
export function resizeFeature({ kind, params }: CadFeatureNode, [x, y, z]: Scale): CadFeatureNode['params'] {
  switch (kind) {
    case 'box':
      return { width: step((params.width ?? 20) * x), height: step((params.height ?? 10) * y), depth: step((params.depth ?? 20) * z) };
    case 'ramp':
      return { width: step((params.width ?? 60) * x), height: step((params.height ?? 20) * y), depth: step((params.depth ?? 30) * z) };
    case 'cylinder':
      return { radius: step((params.radius ?? 8) * pulled(x, z)), height: step((params.height ?? 12) * y) };
    case 'sphere':
      return { radius: step((params.radius ?? 10) * pulled(x, y, z)) };
    case 'sketch':
      return {
        height: step((params.height ?? 5) * y),
        ...(params.points2d && { points2d: params.points2d.map(([a, b]): [number, number] => [a * x, b * z]) }),
      };
    case 'stl_import':
      return { stlPositions: params.stlPositions?.map((v, i) => v * [x, y, z][i % 3]) };
    case 'mount_cutout':
      return { cutHeightMm: step((params.cutHeightMm ?? 24) * y) };
  }
}

const mm = (value: number) => String(Math.round(value * 10) / 10).replace('.', ',');

/** Medidas para mostrar enquanto o usuário estica a forma. */
export function describeSize(feature: CadFeatureNode, scale: Scale): string {
  const p = resizeFeature(feature, scale);
  if (p.width !== undefined) return `${mm(p.width)} × ${mm(p.height!)} × ${mm(p.depth!)} mm`;
  if (p.radius !== undefined) {
    return `Ø ${mm(p.radius * 2)}${p.height === undefined ? '' : ` × ${mm(p.height)}`} mm`;
  }
  if (p.cutHeightMm !== undefined) return `Altura do corte: ${mm(p.cutHeightMm)} mm`;
  return scale.map((s) => `${Math.round(Math.abs(s) * 100)}%`).join(' × ');
}
