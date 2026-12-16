import type { Manifold, ManifoldToplevel } from 'manifold-3d';
import type { ManifoldTracker } from './manifoldEngine.js';

export interface ParsedStlMesh {
  positions: Float32Array;
  indices: Uint32Array;
  triangleCount: number;
}

/**
 * Pure-TS Binary & ASCII STL parser with spatial vertex welding (1e-4 mm)
 * so imported meshes form clean indexed manifolds in `manifold-3d` (zero external deps).
 */
export function parseStlBuffer(buffer: ArrayBufferLike): ParsedStlMesh {
  if (buffer.byteLength < 84) {
    throw new Error('Arquivo STL inválido ou muito pequeno.');
  }

  const view = new DataView(buffer);
  const declaredTris = view.getUint32(80, true);
  const expectedBinarySize = 84 + declaredTris * 50;
  const isBinary = declaredTris > 0 && expectedBinarySize === buffer.byteLength;

  const rawVerts: number[] = [];

  if (isBinary) {
    let offset = 84;
    for (let t = 0; t < declaredTris; t++) {
      // Skip 12-byte normal
      offset += 12;
      for (let v = 0; v < 3; v++) {
        rawVerts.push(
          view.getFloat32(offset, true),
          view.getFloat32(offset + 4, true),
          view.getFloat32(offset + 8, true),
        );
        offset += 12;
      }
      offset += 2; // attribute byte count
    }
  } else {
    const text = new TextDecoder('utf-8').decode(buffer);
    const vertexRe = /vertex\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)\s+([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)/gi;
    let m: RegExpExecArray | null;
    while ((m = vertexRe.exec(text)) !== null) {
      rawVerts.push(Number(m[1]), Number(m[2]), Number(m[3]));
    }
  }

  const totalVerts = Math.floor(rawVerts.length / 3);
  if (totalVerts < 12 || totalVerts % 3 !== 0) {
    throw new Error('Não foi possível extrair triângulos válidos do arquivo STL.');
  }

  // Compute bounding box so we center XZ and seat base on Y = 0
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < rawVerts.length; i += 3) {
    const x = rawVerts[i];
    const y = rawVerts[i + 1];
    const z = rawVerts[i + 2];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;

  // Spatial weld vertices to 0.0001 mm so Manifold-3D recognizes shared edges cleanly
  const vertMap = new Map<string, number>();
  const weldedPositions: number[] = [];
  const indices = new Uint32Array(totalVerts);
  let nextIdx = 0;

  for (let i = 0; i < totalVerts; i++) {
    const x = rawVerts[i * 3] - cx;
    const y = rawVerts[i * 3 + 1] - minY;
    const z = rawVerts[i * 3 + 2] - cz;
    const key = `${Math.round(x * 10000)},${Math.round(y * 10000)},${Math.round(z * 10000)}`;
    let idx = vertMap.get(key);
    if (idx === undefined) {
      idx = nextIdx++;
      vertMap.set(key, idx);
      weldedPositions.push(x, y, z);
    }
    indices[i] = idx;
  }

  return {
    positions: new Float32Array(weldedPositions),
    indices,
    triangleCount: Math.floor(totalVerts / 3),
  };
}

/**
 * Converts welded indexed vertex/triangle buffers into a real `manifold-3d` Manifold solid
 * capable of CSG boolean cuts (e.g. M3 holes, slots, slicing).
 */
export function createManifoldFromStlData(
  tracker: ManifoldTracker,
  wasm: ManifoldToplevel,
  positions: number[] | Float32Array,
  indices: number[] | Uint32Array,
): Manifold {
  const vertProperties =
    positions instanceof Float32Array ? positions : new Float32Array(positions);
  const triVerts = indices instanceof Uint32Array ? indices : new Uint32Array(indices);
  const mesh = new wasm.Mesh({
    numProp: 3,
    vertProperties,
    triVerts,
  });
  mesh.merge();
  return tracker.track(new wasm.Manifold(mesh));
}
