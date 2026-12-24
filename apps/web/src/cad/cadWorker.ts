/// <reference lib="webworker" />
import manifoldWasmUrl from 'manifold-3d/manifold.wasm?url';
import {
  evaluateCodeCad,
  evaluateLaserExportFromCodeCad,
  evaluateLaserExportFromVisualDoc,
  evaluateVisualDoc,
  initManifold,
  lockdownWorkerScope,
  type CadEvalResult,
  type CadMaterialId,
  type CadVisualDoc,
  type LaserExportResult,
} from '@lacor/cad-kernel';

export type CadWorkerPayload =
  | {
      kind: 'visual';
      doc: CadVisualDoc;
    }
  | {
      kind: 'code';
      code: string;
      paramOverrides: Record<string, number>;
      materialId: CadMaterialId;
      wallMm: number;
      infillPct: number;
      previewComponentId?: string;
      previewOffsetMm?: [number, number, number];
    };

export type CadWorkerLaserPayload =
  | {
      kind: 'export_laser_visual';
      doc: CadVisualDoc;
      mode: 'auto_sheets' | 'top_projection';
      kerfMm: number;
    }
  | {
      kind: 'export_laser_code';
      code: string;
      paramOverrides: Record<string, number>;
      materialId: CadMaterialId;
      wallMm: number;
      infillPct: number;
      docName: string;
      mode: 'auto_sheets' | 'top_projection';
      kerfMm: number;
    };

export type CadWorkerRequest = (CadWorkerPayload | CadWorkerLaserPayload) & { seq: number };

export type CadWorkerResponse =
  | { seq: number; kind: 'eval'; result: CadEvalResult }
  | { seq: number; kind: 'laser'; result: LaserExportResult };

const send = self.postMessage.bind(self) as (msg: CadWorkerResponse, transfer?: Transferable[]) => void;
let locked = false;

/** O motor de geometria precisa da rede uma única vez; depois dela nada mais precisa. */
async function isolate(): Promise<void> {
  if (locked) return;
  await initManifold(manifoldWasmUrl);
  if (locked) return;
  lockdownWorkerScope(self);
  locked = true;
}

self.onmessage = async (ev: MessageEvent<CadWorkerRequest>) => {
  const req = ev.data;
  await isolate();

  if (req.kind === 'export_laser_visual') {
    const result = await evaluateLaserExportFromVisualDoc(
      req.doc,
      { mode: req.mode, kerfMm: req.kerfMm, docName: req.doc.name },
      manifoldWasmUrl,
    );
    send({ seq: req.seq, kind: 'laser', result } satisfies CadWorkerResponse);
    return;
  }

  if (req.kind === 'export_laser_code') {
    const result = await evaluateLaserExportFromCodeCad(
      req.code,
      {
        paramOverrides: req.paramOverrides,
        materialId: req.materialId,
        wallMm: req.wallMm,
        infillPct: req.infillPct,
        wasmUrl: manifoldWasmUrl,
      },
      { mode: req.mode, kerfMm: req.kerfMm, docName: req.docName },
    );
    send({ seq: req.seq, kind: 'laser', result } satisfies CadWorkerResponse);
    return;
  }

  let result: CadEvalResult;
  if (req.kind === 'visual') {
    result = await evaluateVisualDoc(req.doc, manifoldWasmUrl);
  } else {
    result = await evaluateCodeCad(req.code, {
      paramOverrides: req.paramOverrides,
      materialId: req.materialId,
      wallMm: req.wallMm,
      infillPct: req.infillPct,
      previewComponentId: req.previewComponentId,
      previewOffsetMm: req.previewOffsetMm,
      wasmUrl: manifoldWasmUrl,
    });
  }

  // Zero-copy transfer of geometry typed arrays back to main thread
  const transferables: Transferable[] = [];
  for (const part of result.parts) {
    transferables.push(part.positions.buffer, part.normals.buffer, part.indices.buffer);
  }

  const response: CadWorkerResponse = { seq: req.seq, kind: 'eval', result };
  for (const shape of result.shapes ?? []) transferables.push(shape.positions.buffer, shape.indices.buffer);
  send(response, transferables);
};
