import { create } from 'zustand';
import {
  linkToAccount,
  presetAccount,
  projectRepository,
  setLocalChangeListener,
  useProjectStore,
} from '../project/useProjectStore.js';
import type { CloudClient } from './client.js';
import { CLOUD_KEY, CLOUD_URL, TERMS_VERSION, cloudAvailable } from './config.js';
import { clearSession, loadUser, saveUser, setRemember, type CloudUser } from './session.js';
import { RemoteError, syncProjects } from './syncEngine.js';

const PUSH_DELAY_MS = 4000;
const RETRY_MS = 60_000;

export type CloudPhase = 'signed_out' | 'code' | 'terms' | 'ready';
export type SyncState = 'synced' | 'syncing' | 'offline' | 'problem';

interface CloudState {
  phase: CloudPhase;
  email: string;
  sync: SyncState;
  /** O que não deu certo, em palavras para a pessoa. */
  message: string | null;
  busy: boolean;
  dialogOpen: boolean;
  setDialogOpen: (open: boolean) => void;
  start: () => Promise<void>;
  sendCode: (email: string, ownComputer: boolean) => Promise<void>;
  verifyCode: (code: string) => Promise<void>;
  restart: () => void;
  acceptTerms: () => Promise<void>;
  syncNow: () => Promise<void>;
  uploadLocal: (projectIds: string[]) => Promise<void>;
  /** Devolve quantas mudanças não subiram; com `force`, sai mesmo assim e os projetos ficam aqui. */
  signOut: (force?: boolean) => Promise<number>;
  exportData: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

let user: CloudUser | null = null;
let client: Promise<CloudClient> | null = null;
/** Baixado só por quem usa conta; a condição direta tira o arquivo do build sem nuvem. */
const cloud = () =>
  (client ??= import.meta.env.VITE_CLOUD_URL
    ? import('./client.js').then((m) => m.createCloudClient(CLOUD_URL, CLOUD_KEY))
    : Promise.reject(new Error('Este site não tem contas.')));

let timer: ReturnType<typeof setTimeout> | null = null;
let running: Promise<void> | null = null;
let again = false;
let starting: Promise<void> | null = null;

const textOf = (err: unknown) => (err instanceof Error ? err.message : String(err));

/** Uma aba por vez sincroniza; as outras leem o mesmo banco local. */
const oneTab = (task: () => Promise<void>): Promise<void> =>
  navigator.locks ? navigator.locks.request('lacor-cloud-sync', task) : task();

export const useCloudStore = create<CloudState>((set, get) => {
  const schedule = (delay: number) => {
    if (get().phase !== 'ready') return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void get().syncNow(), delay);
  };

  const runSync = async () => {
    const userId = user?.id;
    if (!userId) return;
    set({ sync: 'syncing' });
    try {
      const { projects } = await cloud();
      await oneTab(async () => {
        const result = await syncProjects(projectRepository(), projects, userId);
        await useProjectStore.getState().applySync(result);
        const kinds = result.failed.map((f) => f.kind);
        // Mudou enquanto subia, aqui ou em outro aparelho: mais uma passada.
        if (!kinds.length && Object.values(useProjectStore.getState().cloud).includes('pending')) {
          schedule(PUSH_DELAY_MS);
        }
        set({
          sync: kinds.length ? 'problem' : 'synced',
          message: kinds.includes('full')
            ? 'A conta está cheia (200 projetos ou 50 MB). Exclua algum projeto para enviar os outros.'
            : kinds.includes('too_large')
              ? 'Um projeto passa de 5 MB e ficou só neste computador. Peças STL grandes costumam ser a causa.'
              : kinds.length
                ? 'Alguns projetos não puderam ser sincronizados. Eles continuam salvos neste computador.'
                : null,
        });
      });
    } catch (err) {
      const kind = err instanceof RemoteError ? err.kind : 'other';
      if (kind === 'auth') return leave('Sua entrada venceu. Entre de novo para continuar sincronizando.', true);
      if (kind === 'no_profile') return set({ phase: 'terms', sync: 'synced' });
      set({
        sync: kind === 'offline' ? 'offline' : 'problem',
        message:
          kind === 'offline'
            ? 'Sem conexão com a nuvem. O trabalho está salvo neste computador e sobe depois.'
            : `A sincronização falhou (${textOf(err)}). O trabalho está salvo neste computador.`,
      });
      schedule(RETRY_MS);
    }
  };

  const leave = async (message: string | null, keepOpen = false) => {
    if (timer) clearTimeout(timer);
    user = null;
    clearSession();
    client = null;
    await useProjectStore.getState().setAccount(null, keepOpen);
    set({ phase: 'signed_out', email: '', sync: 'synced', message });
  };

  const enter = async () => {
    if (!user) return;
    await useProjectStore.getState().setAccount(user.id);
    set({ phase: 'ready', email: user.email, message: null });
    await get().syncNow();
  };

  const run = async (task: () => Promise<void>) => {
    if (get().busy) return;
    set({ busy: true, message: null });
    try {
      await task();
    } catch (err) {
      set({ message: err instanceof RemoteError ? 'A nuvem não respondeu como esperado. Tente de novo.' : textOf(err) });
    } finally {
      set({ busy: false });
    }
  };

  /** Projetos da conta que têm algo que a nuvem ainda não recebeu. */
  const pendingIds = async (userId: string) => {
    const repo = projectRepository();
    const at = new Map((await repo.list()).map((p) => [p.projectId, p.updatedAt]));
    const links = (await repo.links()).filter((l) => l.userId === userId);
    return {
      links,
      pending: new Set(links.filter((l) => at.has(l.projectId) && at.get(l.projectId) !== l.syncedAt).map((l) => l.projectId)),
    };
  };

  return {
    phase: 'signed_out',
    email: '',
    sync: 'synced',
    message: null,
    busy: false,
    dialogOpen: false,
    setDialogOpen: (dialogOpen) => set({ dialogOpen }),

    start: () =>
      (starting ??= (async () => {
        user = cloudAvailable ? loadUser() : null;
        if (user?.terms === TERMS_VERSION) presetAccount(user.id);
        await useProjectStore.getState().init();
        if (!cloudAvailable) return;
        setLocalChangeListener(() => schedule(PUSH_DELAY_MS));
        window.addEventListener('online', () => schedule(0));
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') schedule(0);
        });
        if (!user) return;
        if (user.terms === TERMS_VERSION) await enter();
        else set({ phase: 'terms', email: user.email });
      })()),

    sendCode: (email, ownComputer) =>
      run(async () => {
        const clean = email.trim().toLowerCase();
        setRemember(ownComputer);
        await (await cloud()).sendCode(clean);
        set({ phase: 'code', email: clean });
      }),

    verifyCode: (code) =>
      run(async () => {
        const api = await cloud();
        const found = await api.verifyCode(get().email, code.replace(/\D/g, ''));
        const profile = await api.profile();
        user = { ...found, terms: profile?.termsVersion ?? '' };
        saveUser(user);
        if (user.terms === TERMS_VERSION) await enter();
        else set({ phase: 'terms' });
      }),

    restart: () => {
      if (user) void leave(null);
      else set({ phase: 'signed_out', message: null });
    },

    acceptTerms: () =>
      run(async () => {
        if (!user) return;
        await (await cloud()).acceptTerms(TERMS_VERSION);
        user = { ...user, terms: TERMS_VERSION };
        saveUser(user);
        await enter();
      }),

    syncNow: async () => {
      if (get().phase !== 'ready') return;
      if (running) {
        again = true;
        return running;
      }
      running = (async () => {
        do {
          again = false;
          await runSync();
        } while (again && get().sync === 'synced');
      })().finally(() => {
        running = null;
      });
      return running;
    },

    uploadLocal: (projectIds) =>
      run(async () => {
        for (const id of projectIds) await linkToAccount(id);
        await get().syncNow();
      }),

    signOut: async (force = false) => {
      let left = 0;
      await run(async () => {
        if (!user) return;
        const { id } = user;
        await useProjectStore.getState().flush();
        await get().syncNow();
        if (!user) return;
        const { links, pending } = await pendingIds(id);
        left = pending.size + links.filter((l) => l.deleted).length;
        if (left > 0 && !force) return;
        const repo = projectRepository();
        for (const { projectId } of links) {
          // O que já está na nuvem sai do computador; o que não subiu fica, sem dono.
          if (!pending.has(projectId)) await repo.remove(projectId);
          await repo.editLink(projectId, () => null);
        }
        await (await cloud()).signOut().catch(() => undefined);
        left = 0;
        await leave(null);
      });
      return left;
    },

    exportData: () =>
      run(async () => {
        const api = await cloud();
        const projects = [];
        for (const { projectId } of await api.projects.list()) {
          const found = await api.projects.get(projectId);
          if (found) projects.push(found.doc);
        }
        const data = { exportedAt: new Date().toISOString(), email: get().email, profile: await api.profile(), projects };
        const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = 'meus-dados-lacor.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }),

    deleteAccount: () =>
      run(async () => {
        if (!user) return;
        const { id } = user;
        if (running) await running;
        await (await cloud()).deleteAccount();
        const repo = projectRepository();
        for (const link of await repo.links()) {
          if (link.userId === id) await repo.editLink(link.projectId, () => null);
        }
        await leave('Conta apagada. Os projetos que estavam neste computador continuam aqui.');
      }),
  };
});
