import type { ComponentManifest } from '@lacor/schema';
import { CATALOG_BY_ID } from './components.js';

/** Todo id de peça cadastrada começa assim, para nunca trocar uma peça do catálogo. */
export const CUSTOM_PART_PREFIX = 'custom.';
export const isCustomPart = (componentId: string): boolean => componentId.startsWith(CUSTOM_PART_PREFIX);

/** Troca a lista de peças cadastradas que a bancada, o CAD e a montagem conhecem. */
export function setCustomParts(parts: ComponentManifest[]): void {
  for (const id of Object.keys(CATALOG_BY_ID)) if (isCustomPart(id)) delete CATALOG_BY_ID[id];
  for (const part of parts) if (isCustomPart(part.id)) CATALOG_BY_ID[part.id] = part;
}
