import type { LacorProjectV2, ProjectCategory } from '@lacor/schema';

const DB_NAME = 'lacor_modder3d';
const DB_VERSION = 1;

/** Resumo exibido na tela inicial, separado do documento para listar sem carregar malhas. */
export interface ProjectSummary {
  projectId: string;
  name: string;
  category: ProjectCategory;
  createdAt: string;
  updatedAt: string;
  partCount: number;
}

export class ProjectConflictError extends Error {
  constructor() {
    super('O projeto foi alterado em outra aba.');
  }
}

export interface ProjectRepository {
  list: () => Promise<ProjectSummary[]>;
  get: (projectId: string) => Promise<LacorProjectV2 | null>;
  /**
   * `expectedUpdatedAt` é a versão que esta aba leu ou gravou por último; se o banco tiver
   * outra, a gravação falha em vez de sobrescrever o trabalho de outra aba.
   */
  put: (project: LacorProjectV2, expectedUpdatedAt: string | null) => Promise<void>;
  remove: (projectId: string) => Promise<void>;
}

export function summarize(project: LacorProjectV2): ProjectSummary {
  return {
    projectId: project.projectId,
    name: project.metadata.name,
    category: project.metadata.category,
    createdAt: project.metadata.createdAt,
    updatedAt: project.metadata.updatedAt,
    partCount: project.electronics.parts.length,
  };
}

const byRecent = (a: ProjectSummary, b: ProjectSummary) => b.updatedAt.localeCompare(a.updatedAt);

function asPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function whenDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error('Gravação cancelada pelo navegador.'));
    tx.onerror = () => reject(tx.error);
  });
}

export async function openIndexedDbRepository(factory: IDBFactory): Promise<ProjectRepository> {
  const opening = factory.open(DB_NAME, DB_VERSION);
  opening.onupgradeneeded = () => {
    opening.result.createObjectStore('docs', { keyPath: 'projectId' });
    opening.result.createObjectStore('summaries', { keyPath: 'projectId' });
  };
  const db = await asPromise(opening);
  db.onversionchange = () => db.close();

  return {
    list: async () => {
      const store = db.transaction('summaries').objectStore('summaries');
      return ((await asPromise(store.getAll())) as ProjectSummary[]).sort(byRecent);
    },
    get: async (projectId) => {
      const store = db.transaction('docs').objectStore('docs');
      return ((await asPromise(store.get(projectId))) as LacorProjectV2 | undefined) ?? null;
    },
    put: async (project, expectedUpdatedAt) => {
      const tx = db.transaction(['docs', 'summaries'], 'readwrite');
      const done = whenDone(tx);
      const summaries = tx.objectStore('summaries');
      const stored = (await asPromise(summaries.get(project.projectId))) as
        | ProjectSummary
        | undefined;
      if (stored && stored.updatedAt !== expectedUpdatedAt) {
        done.catch(() => undefined);
        tx.abort();
        throw new ProjectConflictError();
      }
      tx.objectStore('docs').put(project);
      summaries.put(summarize(project));
      await done;
    },
    remove: async (projectId) => {
      const tx = db.transaction(['docs', 'summaries'], 'readwrite');
      tx.objectStore('docs').delete(projectId);
      tx.objectStore('summaries').delete(projectId);
      await whenDone(tx);
    },
  };
}

/** Usado quando o navegador bloqueia IndexedDB; a interface avisa que nada fica salvo. */
export function createMemoryRepository(): ProjectRepository {
  const docs = new Map<string, LacorProjectV2>();
  return {
    list: async () => [...docs.values()].map(summarize).sort(byRecent),
    get: async (id) => docs.get(id) ?? null,
    put: async (project, expectedUpdatedAt) => {
      const stored = docs.get(project.projectId);
      if (stored && stored.metadata.updatedAt !== expectedUpdatedAt) throw new ProjectConflictError();
      docs.set(project.projectId, project);
    },
    remove: async (id) => {
      docs.delete(id);
    },
  };
}
