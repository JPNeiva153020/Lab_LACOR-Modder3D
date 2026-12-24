import { create } from 'zustand';
import { isCustomPart, setCustomParts } from '@lacor/catalog';
import { CustomPartSchema, MAX_CUSTOM_PARTS, type CustomPart, type LacorProjectV2 } from '@lacor/schema';

const STORAGE_KEY = 'lacor_modder3d_parts_v1';
const FILE_FORMAT = 'lacor-parts';
const MAX_FILE_CHARS = 2 * 1024 * 1024;
const MAX_STOCK = 9999;

interface PartsState {
  /** Peças cadastradas neste navegador. */
  library: CustomPart[];
  /** Peças que vieram dentro do projeto aberto. */
  projectParts: CustomPart[];
  /** Quantas unidades de cada peça a equipe tem. Sem número, ninguém contou ainda. */
  stock: Record<string, number>;
  /** false quando o navegador não deixou guardar. */
  saved: boolean;

  savePart: (part: CustomPart) => void;
  removePart: (id: string) => void;
  setStock: (id: string, count: number | null) => void;
  setProjectParts: (parts: CustomPart[]) => void;
  exportFile: () => string;
  /** Junta o arquivo de outra pessoa ao que já existe. Devolve um erro ou o que entrou. */
  importFile: (text: string) => { ok: true; added: number; updated: number } | { ok: false; error: string };
}

const versionOf = (part: CustomPart) => Number(part.version) || 0;

/** Junta as listas; quando a mesma peça aparece duas vezes, fica a versão mais nova. */
export function mergeParts(...lists: CustomPart[][]): CustomPart[] {
  const byId = new Map<string, CustomPart>();
  for (const part of lists.flat()) {
    const known = byId.get(part.id);
    if (!known || versionOf(part) > versionOf(known)) byId.set(part.id, part);
  }
  return [...byId.values()];
}

/** Lê uma lista de peças de fora, ignorando o que estiver estragado. */
function readParts(raw: unknown): CustomPart[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, MAX_CUSTOM_PARTS).flatMap((item) => {
    const parsed = CustomPartSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

function readStock(raw: unknown): Record<string, number> {
  if (typeof raw !== 'object' || raw === null) return {};
  return Object.fromEntries(
    Object.entries(raw)
      .slice(0, 2000)
      .filter(([, n]) => Number.isInteger(n) && n >= 0 && n <= MAX_STOCK),
  );
}

function load(): Pick<PartsState, 'library' | 'stock'> {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, unknown>;
    return { library: readParts(raw.parts), stock: readStock(raw.stock) };
  } catch {
    return { library: [], stock: {} };
  }
}

export const allCustomParts = (s: Pick<PartsState, 'library' | 'projectParts'>) => mergeParts(s.library, s.projectParts);

export const usePartsStore = create<PartsState>((set, get) => {
  const commit = (patch: Partial<Pick<PartsState, 'library' | 'stock' | 'projectParts'>>) => {
    const next = { ...get(), ...patch };
    let { saved } = next;
    if (patch.library || patch.stock) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ parts: next.library, stock: next.stock }));
        saved = true;
      } catch {
        saved = false;
      }
    }
    // O catálogo muda antes da tela, que já o lê ao redesenhar
    setCustomParts(allCustomParts(next));
    set({ ...patch, saved });
  };
  const initial = load();
  setCustomParts(initial.library);

  return {
    ...initial,
    projectParts: [],
    saved: true,

    savePart: (part) => {
      const { library } = get();
      const known = library.some((p) => p.id === part.id);
      commit({ library: known ? library.map((p) => (p.id === part.id ? part : p)) : [...library, part] });
    },
    removePart: (id) => {
      const { [id]: _gone, ...stock } = get().stock;
      commit({ library: get().library.filter((p) => p.id !== id), stock });
    },
    setStock: (id, count) => {
      const { [id]: _old, ...rest } = get().stock;
      commit({ stock: count === null ? rest : { ...rest, [id]: Math.max(0, Math.min(MAX_STOCK, Math.round(count))) } });
    },
    setProjectParts: (projectParts) => commit({ projectParts }),

    exportFile: () => JSON.stringify({ format: FILE_FORMAT, version: 1, parts: get().library, stock: get().stock }, null, 2),
    importFile: (text) => {
      const invalid = { ok: false as const, error: 'Este arquivo não é uma lista de peças do Lab LACOR.' };
      if (text.length > MAX_FILE_CHARS) return { ok: false, error: 'Arquivo grande demais (limite de 2 MB).' };
      let raw: Record<string, unknown>;
      try {
        raw = JSON.parse(text) as Record<string, unknown>;
      } catch {
        return invalid;
      }
      if (raw?.format !== FILE_FORMAT) return invalid;
      const incoming = readParts(raw.parts);
      const { library, stock } = get();
      const merged = mergeParts(library, incoming);
      if (merged.length > MAX_CUSTOM_PARTS) return { ok: false, error: `O limite é de ${MAX_CUSTOM_PARTS} peças cadastradas.` };
      const added = merged.length - library.length;
      const updated = library.filter((p) => !merged.includes(p)).length;
      commit({ library: merged, stock: { ...stock, ...readStock(raw.stock) } });
      return { ok: true, added, updated };
    },
  };
});

/** Quantas vezes cada peça aparece na bancada do projeto. */
export function countUses(parts: Array<{ componentId: string }>): Record<string, number> {
  const uses: Record<string, number> = {};
  for (const { componentId } of parts) uses[componentId] = (uses[componentId] ?? 0) + 1;
  return uses;
}

/** As peças cadastradas de que o projeto precisa para abrir em outro computador. */
export function customPartsOf(project: Pick<LacorProjectV2, 'electronics' | 'assembly'>): CustomPart[] {
  const ids = new Set([
    ...project.electronics.parts.map((p) => p.componentId),
    ...project.assembly.parts.map((p) => p.refId),
  ]);
  return allCustomParts(usePartsStore.getState()).filter((p) => isCustomPart(p.id) && ids.has(p.id));
}
