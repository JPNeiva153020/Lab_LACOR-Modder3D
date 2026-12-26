import type { LacorProjectV2, ProjectCategory } from '@lacor/schema';
import type { Fingerprint } from '../cloud/mergeProjects.js';

export type TeamRole = 'owner' | 'member';

const DB_NAME = 'lacor_modder3d';
const DB_VERSION = 2;

/** Resumo exibido na tela inicial, separado do documento para listar sem carregar malhas. */
export interface ProjectSummary {
  projectId: string;
  name: string;
  category: ProjectCategory;
  createdAt: string;
  updatedAt: string;
  partCount: number;
}

/** Liga um projeto deste navegador à conta que o guarda na nuvem. Sem ligação, ele é só daqui. */
export interface CloudLink {
  projectId: string;
  userId: string;
  /** Revisão da nuvem que este navegador conhece; 0 quando ainda não subiu. */
  rev: number;
  /** `updatedAt` do projeto quando ficou igual à nuvem; diferente do atual = falta enviar. */
  syncedAt: string | null;
  /** O que cada parte continha na última vez em que ficou igual à nuvem. */
  base?: Fingerprint;
  /** Projeto de equipe: a pessoa é dona ou entrou pelo código. */
  team?: TeamRole | null;
  /** `updatedAt` do último envio sem resposta: reconhece o próprio envio se a rede cair. */
  sending?: string;
  /** Excluído aqui, falta excluir na nuvem. */
  deleted?: boolean;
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
  links: () => Promise<CloudLink[]>;
  /** Lê e troca a ligação em um passo só; devolver null apaga. */
  editLink: (
    projectId: string,
    edit: (previous: CloudLink | null) => CloudLink | null,
  ) => Promise<void>;
}

export function summarize(project: LacorProjectV2): ProjectSummary {
  return {
    projectId: project.projectId,
    // Um registro danificado não pode derrubar a lista inteira.
    name: project.metadata.name ?? 'Projeto sem nome',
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
  opening.onupgradeneeded = (event) => {
    if (event.oldVersion < 1) {
      opening.result.createObjectStore('docs', { keyPath: 'projectId' });
      opening.result.createObjectStore('summaries', { keyPath: 'projectId' });
    }
    opening.result.createObjectStore('links', { keyPath: 'projectId' });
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
    links: () => asPromise(db.transaction('links').objectStore('links').getAll()) as Promise<CloudLink[]>,
    editLink: async (projectId, edit) => {
      const tx = db.transaction('links', 'readwrite');
      const done = whenDone(tx);
      const store = tx.objectStore('links');
      const next = edit(((await asPromise(store.get(projectId))) as CloudLink | undefined) ?? null);
      if (next) store.put(next);
      else store.delete(projectId);
      await done;
    },
  };
}

/** Usado quando o navegador bloqueia IndexedDB; a interface avisa que nada fica salvo. */
export function createMemoryRepository(): ProjectRepository {
  const docs = new Map<string, LacorProjectV2>();
  const links = new Map<string, CloudLink>();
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
    links: async () => [...links.values()],
    editLink: async (id, edit) => {
      const next = edit(links.get(id) ?? null);
      if (next) links.set(id, next);
      else links.delete(id);
    },
  };
}
