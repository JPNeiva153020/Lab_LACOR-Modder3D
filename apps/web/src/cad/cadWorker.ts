/// <reference lib="webworker" />
import manifoldWasmUrl from 'manifold-3d/manifold.wasm?url';
import {
  evaluateCodeCad,
  evaluateVisualDoc,
  type CadEvalResult,
  type CadMaterialId,
  type CadVisualDoc,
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

export type CadWorkerRequest = CadWorkerPayload & { seq: number };

export interface CadWorkerResponse {
  seq: number;
  result: CadEvalResult;
}

self.onmessage = async (ev: MessageEvent<CadWorkerRequest>) => {
  const req = ev.data;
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

  const response: CadWorkerResponse = { seq: req.seq, result };
  self.postMessage(response, transferables);
};
