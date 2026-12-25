import { create } from 'zustand';
import {
  LacorProjectV2Schema,
  parseProjectFile,
  type LacorProjectV2,
} from '@lacor/schema';
import {
  ProjectConflictError,
  createMemoryRepository,
  openIndexedDbRepository,
  type ProjectRepository,
  type ProjectSummary,
} from './projectDb.js';
import {
  captureFromStudios,
  closeCurrentProject,
  getCurrentProject,
  loadIntoStudios,
  setDirtyListener,
  updateCurrentProject,
} from './studioRegistry.js';
import { buildProjectFromTemplate, type ProjectTemplate } from './templates.js';
import { useLabStore, type WorkspaceTab } from '../store/useLabStore.js';

const LEGACY_AUTOSAVE_KEY = 'lacor_modder3d_autosave_v1';
const LEGACY_IMPORTED_KEY = 'lacor_modder3d_autosave_v1_imported';
const SESSION_KEY = 'lacor_modder3d_open_project';
const AUTOSAVE_DELAY_MS = 600;

export type SaveStatus = 'saved' | 'dirty' | 'saving' | 'error';

interface ProjectState {
  ready: boolean;
  /** false quando o navegador bloqueia o banco local e nada sobrevive ao fechar a aba. */
  persistent: boolean;
  homeOpen: boolean;
  busy: boolean;
  projects: ProjectSummary[];
  currentId: string | null;
  currentName: string;
  currentMissionId: string | null;
  saveStatus: SaveStatus;
  notice: string | null;

  init: () => Promise<void>;
  openHome: () => Promise<void>;
  closeHome: () => void;
  dismissNotice: () => void;
  openProject: (projectId: string) => Promise<void>;
  /** Peças e fios de um projeto salvo, para a miniatura. */
  loadCircuit: (projectId: string) => Promise<LacorProjectV2['electronics'] | null>;
  createFromTemplate: (template: ProjectTemplate) => Promise<void>;
  renameCurrent: (name: string) => void;
  duplicateProject: (projectId: string) => Promise<void>;
  deleteProject: (projectId: string) => Promise<void>;
  importText: (text: string) => Promise<void>;
  exportCurrent: () => void;
  flush: () => Promise<void>;
}

let repo: ProjectRepository = createMemoryRepository();
let initializing: Promise<void> | null = null;
let dirty = false;
let timer: ReturnType<typeof setTimeout> | null = null;
let saveChain: Promise<void> = Promise.resolve();
/** Versão que esta aba leu ou gravou por último, usada para detectar outra aba. */
let baseUpdatedAt: string | null = null;

const newStamp = () => ({
  projectId: `prj_${crypto.randomUUID()}`,
  now: new Date().toISOString(),
});

const errorText = (err: unknown) => (err instanceof Error ? err.message : String(err));

/** Abre no primeiro estúdio com conteúdo, para nunca herdar a aba do projeto anterior. */
export function initialStudio(project: LacorProjectV2): WorkspaceTab {
  if (project.electronics.parts.length > 0) return 'electronics';
  if (project.lego) return 'lego';
  if (project.cad.documents.length > 0) return 'cad';
  if (project.assembly.parts.length > 0) return 'assembly';
  return 'electronics';
}

function withSuffix(name: string, suffix: string): string {
  return `${name.slice(0, 120 - suffix.length)}${suffix}`;
}

function rememberOpen(projectId: string | null): void {
  try {
    if (projectId) sessionStorage.setItem(SESSION_KEY, projectId);
    else sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Sem sessionStorage, recarregar a página volta para a tela inicial.
  }
}

export const useProjectStore = create<ProjectState>((set, get) => {
  const refresh = async () => set({ projects: await repo.list() });

  const saveNow = async (): Promise<void> => {
    if (!dirty) return;
    const project = captureFromStudios();
    if (!project) return;
    dirty = false;
    set({ saveStatus: 'saving' });
    const now = new Date().toISOString();
    const next: LacorProjectV2 = {
      ...project,
      metadata: { ...project.metadata, updatedAt: now },
    };
    try {
      try {
        await repo.put(next, baseUpdatedAt);
      } catch (err) {
        if (!(err instanceof ProjectConflictError)) throw err;
        const copy: LacorProjectV2 = {
          ...next,
          projectId: newStamp().projectId,
          metadata: {
            ...next.metadata,
            createdAt: now,
            name: withSuffix(next.metadata.name, ' (cópia desta aba)'),
          },
        };
        await repo.put(copy, null);
        updateCurrentProject({ projectId: copy.projectId, metadata: copy.metadata });
        rememberOpen(copy.projectId);
        set({
          currentId: copy.projectId,
          currentName: copy.metadata.name,
          notice:
            'Este projeto foi alterado em outra aba. Suas mudanças foram salvas em uma cópia separada.',
        });
      }
      baseUpdatedAt = now;
      const latest = getCurrentProject();
      if (latest) updateCurrentProject({ metadata: { ...latest.metadata, updatedAt: now } });
      set({ saveStatus: dirty ? 'dirty' : 'saved' });
    } catch (err) {
      dirty = true;
      set({
        saveStatus: 'error',
        notice: `Não foi possível salvar no navegador (${errorText(err)}). Exporte o arquivo para não perder o trabalho.`,
      });
    }
  };

  const flush = (): Promise<void> => {
    if (timer) clearTimeout(timer);
    timer = null;
    saveChain = saveChain.then(saveNow);
    return saveChain;
  };

  const markDirty = () => {
    dirty = true;
    if (get().saveStatus !== 'dirty') set({ saveStatus: 'dirty' });
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void flush(), AUTOSAVE_DELAY_MS);
  };
  setDirtyListener(markDirty);

  const activate = (project: LacorProjectV2) => {
    baseUpdatedAt = project.metadata.updatedAt;
    loadIntoStudios(project);
    useLabStore.getState().setWorkspaceTab(initialStudio(project));
    dirty = false;
    rememberOpen(project.projectId);
    set({
      currentId: project.projectId,
      currentName: project.metadata.name,
      currentMissionId: project.metadata.missionId ?? null,
      saveStatus: 'saved',
      homeOpen: false,
    });
  };

  /** Trocar de projeto só é permitido quando o atual está gravado. */
  const leaveCurrent = async (): Promise<boolean> => {
    await flush();
    return !dirty;
  };

  const run = async (task: () => Promise<void>) => {
    if (get().busy) return;
    set({ busy: true });
    try {
      await task();
    } catch (err) {
      set({ notice: errorText(err) });
    } finally {
      set({ busy: false });
    }
  };

  const readProject = async (projectId: string): Promise<LacorProjectV2> => {
    const stored = await repo.get(projectId);
    if (!stored) throw new Error('Projeto não encontrado neste navegador.');
    const parsed = LacorProjectV2Schema.safeParse(stored);
    if (!parsed.success) throw new Error('O projeto salvo está corrompido e não pôde ser aberto.');
    return parsed.data;
  };

  const importLegacyAutosave = async () => {
    try {
      const raw = localStorage.getItem(LEGACY_AUTOSAVE_KEY);
      if (!raw || localStorage.getItem(LEGACY_IMPORTED_KEY)) return;
      const parsed = parseProjectFile(raw, newStamp());
      // A chave antiga fica no navegador: serve de cópia se algo der errado na migração.
      if (parsed.ok) await repo.put(parsed.project, null);
      localStorage.setItem(LEGACY_IMPORTED_KEY, '1');
    } catch {
      // Sem localStorage não existe rascunho antigo para trazer.
    }
  };

  return {
    ready: false,
    persistent: true,
    homeOpen: true,
    busy: false,
    projects: [],
    currentId: null,
    currentName: '',
    currentMissionId: null,
    saveStatus: 'saved',
    notice: null,

    init: () => {
      initializing ??= (async () => {
        try {
          repo = await openIndexedDbRepository(indexedDB);
        } catch {
          set({ persistent: false });
        }
        await importLegacyAutosave();
        await refresh();
        let resumeId: string | null = null;
        try {
          resumeId = sessionStorage.getItem(SESSION_KEY);
        } catch {
          resumeId = null;
        }
        if (resumeId && get().projects.some((p) => p.projectId === resumeId)) {
          const id = resumeId;
          await run(async () => activate(await readProject(id)));
        }
        set({ ready: true });
      })();
      return initializing;
    },

    openHome: async () => {
      await flush();
      await refresh();
      set({ homeOpen: true });
    },
    closeHome: () => {
      if (get().currentId) set({ homeOpen: false });
    },
    dismissNotice: () => set({ notice: null }),

    openProject: (projectId) =>
      run(async () => {
        if (projectId === get().currentId) {
          set({ homeOpen: false });
          return;
        }
        if (!(await leaveCurrent())) return;
        activate(await readProject(projectId));
      }),

    loadCircuit: async (projectId) => (await repo.get(projectId))?.electronics ?? null,

    createFromTemplate: (template) =>
      run(async () => {
        if (!(await leaveCurrent())) return;
        const project = await buildProjectFromTemplate(template, newStamp());
        await repo.put(project, null);
        activate(project);
      }),

    renameCurrent: (name) => {
      const clean = name.trim().slice(0, 120);
      const project = getCurrentProject();
      if (!project || !clean || clean === project.metadata.name) return;
      updateCurrentProject({ metadata: { ...project.metadata, name: clean } });
      set({ currentName: clean });
      markDirty();
    },

    duplicateProject: (projectId) =>
      run(async () => {
        await flush();
        const source = await readProject(projectId);
        const stamp = newStamp();
        await repo.put(
          {
            ...source,
            projectId: stamp.projectId,
            metadata: {
              ...source.metadata,
              name: withSuffix(source.metadata.name, ' (cópia)'),
              createdAt: stamp.now,
              updatedAt: stamp.now,
            },
          },
          null,
        );
        await refresh();
      }),

    deleteProject: (projectId) =>
      run(async () => {
        if (projectId === get().currentId) {
          if (timer) clearTimeout(timer);
          await saveChain;
          dirty = false;
          closeCurrentProject();
          rememberOpen(null);
          set({ currentId: null, currentName: '', currentMissionId: null, homeOpen: true, saveStatus: 'saved' });
        }
        await repo.remove(projectId);
        await refresh();
      }),

    importText: (text) =>
      run(async () => {
        const stamp = newStamp();
        const parsed = parseProjectFile(text, stamp);
        if (!parsed.ok) throw new Error(parsed.error);
        if (!(await leaveCurrent())) return;
        // Id novo sempre: importar nunca sobrescreve um projeto já salvo.
        const project = { ...parsed.project, projectId: stamp.projectId };
        await repo.put(project, null);
        activate(project);
        if (parsed.migratedFrom) {
          set({ notice: 'Arquivo antigo convertido para o formato v2.' });
        }
      }),

    exportCurrent: () => {
      const project = captureFromStudios();
      if (!project) return;
      const slug =
        project.metadata.name
          .normalize('NFD')
          .replace(/[^\w\s-]/g, '')
          .trim()
          .replace(/\s+/g, '-')
          .toLowerCase() || 'projeto-lacor';
      const blob = new Blob([JSON.stringify(project)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${slug}.lacorproj.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },

    flush,
  };
});

if (typeof window !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void useProjectStore.getState().flush();
  });
  window.addEventListener('beforeunload', (event) => {
    if (dirty) {
      void useProjectStore.getState().flush();
      event.preventDefault();
    }
  });
}
