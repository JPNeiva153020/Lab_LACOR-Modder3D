import type { CadVisualDoc } from '@lacor/cad-kernel';
import type { CadDocumentV2 } from '@lacor/schema';

export function toCadDocument(
  doc: CadVisualDoc,
  extra: Pick<CadDocumentV2, 'mode' | 'codeSource' | 'paramOverrides'>,
): CadDocumentV2 {
  return { ...doc, ...extra };
}

export function fromCadDocument(saved: CadDocumentV2): CadVisualDoc {
  const { mode: _mode, codeSource: _code, paramOverrides: _params, ...doc } = saved;
  return doc;
}
