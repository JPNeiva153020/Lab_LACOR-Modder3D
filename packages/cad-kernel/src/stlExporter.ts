import type { CadEvalResult } from './types.js';

/**
 * Serializes evaluated watertight CadMeshPart(s) into a standard Binary STL buffer
 * (80-byte header + uint32 triangleCount + 50 bytes per triangle, little-endian).
 */
export function exportCadResultToBinaryStl(
  result: CadEvalResult,
  headerText = 'Lab LACOR Modder3D - Manifold-3D Watertight STL (mm)',
): Uint8Array {
  let totalTris = 0;
  for (const part of result.parts) {
    totalTris += Math.floor(part.indices.length / 3);
  }

  const buffer = new ArrayBuffer(84 + totalTris * 50);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  // 80-byte ASCII header
  for (let i = 0; i < Math.min(headerText.length, 80); i++) {
    bytes[i] = headerText.charCodeAt(i) & 0x7f;
  }

  // uint32 triangle count
  view.setUint32(80, totalTris, true);

  let offset = 84;
  for (const part of result.parts) {
    const pos = part.positions;
    const idx = part.indices;
    for (let t = 0; t + 2 < idx.length; t += 3) {
      const i0 = idx[t] * 3;
      const i1 = idx[t + 1] * 3;
      const i2 = idx[t + 2] * 3;

      const x0 = pos[i0];
      const y0 = pos[i0 + 1];
      const z0 = pos[i0 + 2];
      const x1 = pos[i1];
      const y1 = pos[i1 + 1];
      const z1 = pos[i1 + 2];
      const x2 = pos[i2];
      const y2 = pos[i2 + 1];
      const z2 = pos[i2 + 2];

      // Compute face normal (e1 x e2)
      const ux = x1 - x0;
      const uy = y1 - y0;
      const uz = z1 - z0;
      const vx = x2 - x0;
      const vy = y2 - y0;
      const vz = z2 - z0;

      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz);
      if (len > 1e-12) {
        nx /= len;
        ny /= len;
        nz /= len;
      } else {
        nx = 0;
        ny = 1;
        nz = 0;
      }

      // Normal
      view.setFloat32(offset, nx, true);
      view.setFloat32(offset + 4, ny, true);
      view.setFloat32(offset + 8, nz, true);
      // Vertex 0
      view.setFloat32(offset + 12, x0, true);
      view.setFloat32(offset + 16, y0, true);
      view.setFloat32(offset + 20, z0, true);
      // Vertex 1
      view.setFloat32(offset + 24, x1, true);
      view.setFloat32(offset + 28, y1, true);
      view.setFloat32(offset + 32, z1, true);
      // Vertex 2
      view.setFloat32(offset + 36, x2, true);
      view.setFloat32(offset + 40, y2, true);
      view.setFloat32(offset + 44, z2, true);
      // Attribute byte count
      view.setUint16(offset + 48, 0, true);
      offset += 50;
    }
  }

  return bytes;
}
