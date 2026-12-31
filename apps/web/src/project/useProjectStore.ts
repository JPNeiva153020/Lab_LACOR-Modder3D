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
  type CloudLink,
  type ProjectRepository,
  type ProjectSummary,
  type TeamRole,
} from './projectDb.js';
import {
  captureFromStudios,
  closeCurrentProject,
  getCurrentProject,
  loadIntoStudios,
  setDirtyListener,
  updateCurrentProject,
} from './studioRegistry.js';
import { projectPreview } from './previews.js';
import type { ThumbSource } from '../scene/thumbnails.js';
import { buildProjectFromTemplate, type ProjectTemplate } from './templates.js';
import { fingerprint, mergeProjects } from '../cloud/mergeProjects.js';
import type { SyncResult } from '../cloud/syncEngine.js';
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
  /** Projetos sem conta e os da conta que entrou; os de outra conta ficam de fora. */
  projects: ProjectSummary[];
  /** Situação na nuvem dos projetos da conta que entrou. */
  cloud: Record<string, 'synced' | 'pending'>;
  /** Projetos em equipe da conta que entrou. */
  teams: Record<string, TeamRole>;
  /** Olhando um projeto que não é seu (link ou entrega): nada é salvo. */
  viewing: string | null;
  /** Guardados aqui por uma conta que não é a que entrou. */
  hiddenCount: number;
  currentId: string | null;
  currentName: string;
  currentMissionId: string | null;
  /** Projeto de cenário aberto, com as escolhas feitas nele. */
  currentChallenge: ChallengeChoice | null;
  saveStatus: SaveStatus;
  notice: string | null;

  init: () => Promise<void>;
  openHome: () => Promise<void>;
  closeHome: () => void;
  dismissNotice: () => void;
  openProject: (projectId: string) => Promise<void>;
  /** Peças e fios de um projeto salvo, para a miniatura. */
  /** O que a miniatura do projeto mostra. */
  loadPreview: (projectId: string) => Promise<ThumbSource | null>;
  createFromTemplate: (template: ProjectTemplate) => Promise<void>;
  renameCurrent: (name: string) => void;
  setChallengePicks: (picks: ChallengeChoice['picks']) => void;
  duplicateProject: (projectId: string) => Promise<void>;
  deleteProject: (projectId: string) => Promise<void>;
  importText: (text: string) => Promise<void>;
  exportCurrent: () => void;
  flush: () => Promise<void>;
  refresh: () => Promise<void>;
  /** Projetos novos passam a nascer ligados a esta conta. */
  setAccount: (userId: string | null, keepOpen?: boolean) => Promise<void>;
  /** Abre só para olhar. */
  viewProject: (doc: unknown, label: string) => Promise<void>;
  /** Guarda em "Meus projetos" o que está sendo olhado, com o que a pessoa mexeu. */
  keepViewed: () => Promise<void>;
  closeViewed: () => void;
  /** Cria um projeto a partir de um documento recebido (ponto de partida de atividade). */
  createFromDoc: (doc: unknown, name: string) => Promise<void>;
  /** Mostra o que a sincronização trocou, inclusive no projeto aberto. */
  applySync: (result: SyncResult) => Promise<void>;
}

type ChallengeChoice = NonNullable<LacorProjectV2['metadata']['challenge']>;

let repo: ProjectRepository = createMemoryRepository();
let accountId: string | null = null;
let onLocalChange: () => void = () => undefined;

/** Antes do init: assim o projeto que estava aberto volta ao recarregar. */
export function presetAccount(userId: string | null): void {
  accountId = userId;
}

export const projectRepository = (): ProjectRepository => repo;
/** Avisado quando um projeto da conta foi gravado, criado ou excluído neste navegador. */
export function setLocalChangeListener(listener: () => void): void {
  onLocalChange = listener;
}

/** Liga à conta que entrou; o envio acontece na próxima sincronização. */
export async function linkToAccount(projectId: string): Promise<void> {
  const userId = accountId;
  if (!userId) return;
  await repo.editLink(projectId, (prev) => prev ?? { projectId, userId, rev: 0, syncedAt: null });
  onLocalChange();
}
let initializing: Promise<void> | null = null;
let dirty = false;
let timer: ReturnType<typeof setTimeout> | null = null;
let saveChain: Promise<void> = Promise.resolve();
/** Versão que esta aba leu ou gravou por último, usada para detectar outra aba. */
let baseUpdatedAt: string | null = null;
/** O projeto como estava nessa versão, para juntar com o que chegar de fora. */
let baseProject: LacorProjectV2 | null = null;

export const newStamp = () => ({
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
  const refresh = async () => {
    const [all, links] = await Promise.all([repo.list(), repo.links()]);
    const linkOf = new Map<string, CloudLink>(links.map((l) => [l.projectId, l]));
    const cloud: ProjectState['cloud'] = {};
    const teams: ProjectState['teams'] = {};
    const projects = all.filter((p) => {
      const link = linkOf.get(p.projectId);
      if (!link) return true;
      if (link.userId !== accountId) return false;
      if (link.team) teams[p.projectId] = link.team;
      cloud[p.projectId] = link.syncedAt === p.updatedAt ? 'synced' : 'pending';
      return true;
    });
    set({ projects, cloud, teams, hiddenCount: all.length - projects.length });
  };

  const closeCurrent = () => {
    if (timer) clearTimeout(timer);
    dirty = false;
    closeCurrentProject();
    rememberOpen(null);
    set({ currentId: null, currentName: '', currentMissionId: null, currentChallenge: null, homeOpen: true, saveStatus: 'saved', viewing: null });
  };

  /** A nuvem ou outra aba gravou por baixo: junta as partes. false quando os dois mudaram a mesma. */
  const mergeIntoStored = async (mine: LacorProjectV2): Promise<boolean> => {
    const stored = await repo.get(mine.projectId);
    if (!stored || !baseProject) return false;
    const merged = mergeProjects(mine, stored, fingerprint(baseProject), new Date().toISOString());
    if (!merged || !LacorProjectV2Schema.safeParse(merged).success) return false;
    try {
      await repo.put(merged, stored.metadata.updatedAt);
    } catch (err) {
      if (err instanceof ProjectConflictError) return mergeIntoStored(mine); // mudou de novo no meio
      throw err;
    }
    // Daqui até trocar o conteúdo não há espera: nada que a pessoa fez durante a gravação se perde.
    if (dirty) {
      const latest = captureFromStudios();
      const result = latest && mergeProjects(latest, merged, fingerprint(mine), merged.metadata.updatedAt);
      if (!result) return false;
      activateKeepingHome(result);
      baseProject = merged; // o que está gravado, sem o que ainda falta gravar
      markDirty();
    } else activateKeepingHome(merged);
    onLocalChange();
    return true;
  };

  const saveNow = async (): Promise<void> => {
    if (!dirty || get().viewing) return;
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
        if (await mergeIntoStored(next)) return;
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
        await linkToAccount(copy.projectId);
        updateCurrentProject({ projectId: copy.projectId, metadata: copy.metadata });
        rememberOpen(copy.projectId);
        set({
          currentId: copy.projectId,
          currentName: copy.metadata.name,
          notice:
            'Outra aba ou alguém da equipe mudou a mesma parte deste projeto. Suas mudanças foram salvas em uma cópia separada.',
        });
      }
      baseUpdatedAt = now;
      baseProject = next;
      const latest = getCurrentProject();
      if (latest) updateCurrentProject({ metadata: { ...latest.metadata, updatedAt: now } });
      set({ saveStatus: dirty ? 'dirty' : 'saved' });
      onLocalChange();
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
    if (get().viewing) return;
    dirty = true;
    if (get().saveStatus !== 'dirty') set({ saveStatus: 'dirty' });
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void flush(), AUTOSAVE_DELAY_MS);
  };
  setDirtyListener(markDirty);

  const activate = (project: LacorProjectV2) => {
    baseUpdatedAt = project.metadata.updatedAt;
    baseProject = project;
    loadIntoStudios(project);
    useLabStore.getState().setWorkspaceTab(initialStudio(project));
    dirty = false;
    rememberOpen(project.projectId);
    set({
      currentId: project.projectId,
      currentName: project.metadata.name,
      currentMissionId: project.metadata.missionId ?? null,
      currentChallenge: project.metadata.challenge ?? null,
      saveStatus: 'saved',
      homeOpen: false,
      viewing: null,
    });
  };

  /** Troca o conteúdo sem tirar a pessoa da aba ou da tela inicial em que ela está. */
  const activateKeepingHome = (project: LacorProjectV2) => {
    const { homeOpen } = get();
    const tab = useLabStore.getState().workspaceTab;
    activate(project);
    useLabStore.getState().setWorkspaceTab(tab);
    set({ homeOpen });
  };

  /** Trocar de projeto só é permitido quando o atual está gravado. */
  const leaveCurrent = async (): Promise<boolean> => {
    if (get().viewing) return true;
    await flush();
    return !dirty;
  };

  const saveAsNew = async (source: LacorProjectV2, name: string) => {
    const { projectId, now } = newStamp();
    const project: LacorProjectV2 = {
      ...source,
      projectId,
      metadata: { ...source.metadata, name: name.slice(0, 120), createdAt: now, updatedAt: now },
    };
    await repo.put(project, null);
    await linkToAccount(projectId);
    activate(project);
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
    cloud: {},
    teams: {},
    viewing: null,
    hiddenCount: 0,
    currentId: null,
    currentName: '',
    currentMissionId: null,
    currentChallenge: null,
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
        if (projectId === get().currentId && !get().viewing) {
          set({ homeOpen: false });
          return;
        }
        if (!(await leaveCurrent())) return;
        activate(await readProject(projectId));
      }),

    loadPreview: async (projectId) => projectPreview(await repo.get(projectId)),

    createFromTemplate: (template) =>
      run(async () => {
        if (!(await leaveCurrent())) return;
        const project = await buildProjectFromTemplate(template, newStamp());
        await repo.put(project, null);
        await linkToAccount(project.projectId);
        activate(project);
      }),

    renameCurrent: (name) => {
      const clean = name.trim().slice(0, 120);
      const project = getCurrentProject();
      if (!project || !clean || clean === project.metadata.name || get().viewing) return;
      updateCurrentProject({ metadata: { ...project.metadata, name: clean } });
      set({ currentName: clean });
      markDirty();
    },

    setChallengePicks: (picks) => {
      const project = getCurrentProject();
      const challenge = project?.metadata.challenge;
      if (!project || !challenge) return;
      const next = { ...challenge, picks };
      updateCurrentProject({ metadata: { ...project.metadata, challenge: next } });
      set({ currentChallenge: next });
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
        await linkToAccount(stamp.projectId);
        await refresh();
      }),

    deleteProject: (projectId) =>
      run(async () => {
        if (projectId === get().currentId) {
          if (timer) clearTimeout(timer);
          await saveChain;
          closeCurrent();
        }
        // A marca vem antes: se a aba fechar no meio, a exclusão continua depois.
        await repo.editLink(projectId, (link) => link && { ...link, deleted: true });
        await repo.remove(projectId);
        onLocalChange();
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
        await linkToAccount(project.projectId);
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
    refresh,

    setAccount: async (userId, keepOpen = false) => {
      accountId = userId;
      await refresh();
      const { currentId, projects } = get();
      if (!keepOpen && !get().viewing && currentId && !projects.some((p) => p.projectId === currentId)) closeCurrent();
    },

    viewProject: (doc, label) =>
      run(async () => {
        const parsed = LacorProjectV2Schema.safeParse(doc);
        if (!parsed.success) throw new Error('Este projeto não pôde ser aberto. Ele pode ser de uma versão mais nova.');
        if (!(await leaveCurrent())) return;
        activate(parsed.data);
        rememberOpen(null);
        set({ viewing: label });
      }),

    keepViewed: () =>
      run(async () => {
        const project = captureFromStudios();
        if (!project || !get().viewing) return;
        await saveAsNew(project, project.metadata.name);
      }),

    closeViewed: () => {
      if (!get().viewing) return;
      closeCurrent();
    },

    createFromDoc: (doc, name) =>
      run(async () => {
        const parsed = LacorProjectV2Schema.safeParse(doc);
        if (!parsed.success) throw new Error('O projeto de partida não pôde ser aberto. Ele pode ser de uma versão mais nova.');
        if (!(await leaveCurrent())) return;
        await saveAsNew(parsed.data, name);
      }),

    applySync: async (result) => {
      await saveChain; // uma gravação no meio ainda conta como "sem mudanças"
      const id = get().viewing ? null : get().currentId;
      // Com mudança ainda não gravada, a própria gravação detecta a troca e salva uma cópia.
      const swap = async (nextId: string, notice: string) => {
        const next = await readProject(nextId);
        if (get().currentId !== id || dirty) return;
        activateKeepingHome(next);
        // Na tela inicial a lista já mostra a novidade; a cópia separada é avisada sempre.
        if (!get().homeOpen || nextId !== id) set({ notice });
      };
      if (id && !dirty) {
        const copyId = result.moved[id];
        if (copyId) {
          await swap(
            copyId,
            'A mesma parte deste projeto mudou em outro lugar. O que você fez aqui ficou em uma cópia separada.',
          );
        } else if (result.pulled.includes(id)) {
          await swap(id, get().teams[id] ? 'Alguém da equipe atualizou o projeto.' : 'Projeto atualizado com o que foi feito em outro aparelho.');
        } else if (result.removed.includes(id)) {
          closeCurrent();
          set({ notice: 'Este projeto não está mais na sua conta. Ele foi excluído ou você saiu da equipe.' });
        }
      }
      await refresh();
    },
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
