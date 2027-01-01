import { atHome } from '../seal/seal.js';
import { create } from 'zustand';
import {
  linkToAccount,
  presetAccount,
  projectRepository,
  setLocalChangeListener,
  useProjectStore,
} from '../project/useProjectStore.js';
import type { CloudClient, CloudInvite, CloudProfile } from './client.js';
import { CLOUD_KEY, CLOUD_URL, TERMS_VERSION, cloudAvailable } from './config.js';
import { clearSession, loadUser, saveUser, setRemember, type CloudUser } from './session.js';
import { RemoteError, syncProjects } from './syncEngine.js';
import { syncRobots } from './syncGarage.js';
import { setGarageListener } from '../project/garage.js';
import { useLegoGarage } from '../lego/useLegoGarage.js';
import { useGarage } from '../sumo/useGarage.js';
import { downloadJson } from '../project/downloadJson.js';
import { useLabStore } from '../store/useLabStore.js';

const PUSH_DELAY_MS = 4000;
const RETRY_MS = 60_000;
/** Com projeto de equipe, procura novidades dos colegas nesse intervalo. */
const TEAM_POLL_MS = 15_000;
/** Sem equipe ainda: serve para notar o primeiro colega e o que veio de outro aparelho. */
const IDLE_POLL_MS = 60_000;

export type CloudPhase = 'signed_out' | 'code' | 'terms' | 'waiting' | 'ready';
export type SyncState = 'synced' | 'syncing' | 'offline' | 'problem';

interface CloudState {
  phase: CloudPhase;
  /** Já se sabe se havia uma entrada guardada neste navegador. */
  checked: boolean;
  email: string;
  userId: string | null;
  name: string;
  canTeach: boolean;
  /** null sem internet: instituições e dependentes só aparecem depois da resposta. */
  profile: CloudProfile | null;
  /** Carregado na tela de aceite; null enquanto não chega. */
  invite: CloudInvite | null;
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
  /** Também serve para trocar o nome. */
  acceptTerms: (name: string) => Promise<void>;
  /** Confere se o responsável já autorizou. */
  recheck: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  syncNow: () => Promise<void>;
  uploadLocal: (projectIds: string[]) => Promise<void>;
  /** Devolve quantas mudanças não subiram; com `force`, sai mesmo assim e os projetos ficam aqui. */
  signOut: (force?: boolean) => Promise<number>;
  exportData: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

/** Os robôs de sumô e os EV3 e SPIKE acompanham a conta do mesmo jeito. */
const GARAGES = [useGarage, useLegoGarage] as const;
const setOwner = (id: string | null) => GARAGES.forEach((g) => g.getState().setOwner(id));
const unsent = () => GARAGES.reduce((n, g) => n + (g.getState().entries as Array<{ dirty: boolean }>).filter((e) => e.dirty).length, 0);

let user: CloudUser | null = null;
let client: Promise<CloudClient> | null = null;
/** Baixado só por quem usa conta; a condição direta tira o arquivo do build sem nuvem. */
export const cloud = () =>
  (client ??= import.meta.env.VITE_CLOUD_URL && atHome()
    ? import('./client.js').then((m) => m.createCloudClient(CLOUD_URL, CLOUD_KEY))
    : Promise.reject(new Error('Este site não tem contas.')));

let timer: ReturnType<typeof setTimeout> | null = null;
let running: Promise<void> | null = null;
let again = false;
let lastSync = 0;
let starting: Promise<void> | null = null;

const textOf = (err: unknown) => (err instanceof Error ? err.message : String(err));

/** Trocar o projeto no meio de uma simulação ou volta na pista faria a pessoa recomeçar. */
function simulatingId(): string | null {
  const { currentId, homeOpen, viewing } = useProjectStore.getState();
  const { simRunning, workspaceTab } = useLabStore.getState();
  return !homeOpen && !viewing && (simRunning || workspaceTab === 'arena') ? currentId : null;
}

/** Endereço de um link de leitura. Depois do # nada vai para o servidor do site. */
export const viewLink = (token: string) => `${location.origin}${location.pathname}#ver=${token}`;

async function openViewLink(): Promise<void> {
  const token = /^#ver=([0-9a-f]{32})$/.exec(location.hash)?.[1];
  if (!token) return;
  history.replaceState(history.state, '', location.pathname + location.search);
  try {
    const doc = await (await cloud()).view(token);
    if (doc) await useProjectStore.getState().viewProject(doc, 'um projeto compartilhado');
    else useProjectStore.setState({ notice: 'Este link foi desligado por quem compartilhou.' });
  } catch {
    useProjectStore.setState({ notice: 'Não foi possível abrir o link. Confira a internet e tente de novo.' });
  }
}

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
    lastSync = Date.now();
    set({ sync: 'syncing' });
    try {
      const { projects, robots, legoRobots } = await cloud();
      await oneTab(async () => {
        const result = await syncProjects(projectRepository(), projects, userId, undefined, simulatingId());
        await useProjectStore.getState().applySync(result);
        const kinds = result.failed.map((f) => f.kind);
        // Mudou enquanto subia, aqui ou em outro aparelho: mais uma passada.
        if (!kinds.length && Object.values(useProjectStore.getState().cloud).includes('pending')) {
          schedule(PUSH_DELAY_MS);
        }
        const refused = (which: string) => (err: unknown) => {
          if (err instanceof RemoteError && ['offline', 'auth', 'no_profile', 'guardian_pending'].includes(err.kind)) throw err;
          return `Os robôs ${which} não subiram para a conta. Eles continuam salvos neste computador.`;
        };
        const sumo = await syncRobots(robots, userId, useGarage).then(() => null, refused('da oficina de sumô'));
        const lego = await syncRobots(legoRobots, userId, useLegoGarage).then(() => null, refused('EV3 e SPIKE'));
        const garage = sumo ?? lego;
        if (!garage && unsent() > 0) schedule(PUSH_DELAY_MS);
        set({
          sync: kinds.length || garage ? 'problem' : 'synced',
          message: kinds.includes('full')
            ? 'A conta está cheia (200 projetos ou 50 MB). Exclua algum projeto para enviar os outros.'
            : kinds.includes('too_large')
              ? 'Um projeto passa de 5 MB e ficou só neste computador. Peças STL grandes costumam ser a causa.'
              : kinds.length
                ? 'Alguns projetos não puderam ser sincronizados. Eles continuam salvos neste computador.'
                : garage,
        });
      });
    } catch (err) {
      const kind = err instanceof RemoteError ? err.kind : 'other';
      if (kind === 'auth') return leave('Sua entrada venceu. Entre de novo para continuar sincronizando.', true);
      if (kind === 'no_profile') return askTerms();
      if (kind === 'guardian_pending') return waitGuardian();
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
    // A tela do laboratório fecha junto: grava antes o que está aberto
    if (keepOpen) await useProjectStore.getState().flush().catch(() => undefined);
    user = null;
    clearSession();
    client = null;
    setOwner(null);
    await useProjectStore.getState().setAccount(null, keepOpen);
    set({ phase: 'signed_out', email: '', userId: null, name: '', canTeach: false, profile: null, invite: null, sync: 'synced', message });
  };

  /** O convite pode ter virado de professor depois da última entrada. */
  const refreshProfile = async () => {
    const profile = await cloud().then((c) => c.profile()).catch(() => null);
    if (!user || !profile) return;
    user = { ...user, name: profile.name, canTeach: profile.canTeach };
    saveUser(user);
    set({ name: user.name, canTeach: user.canTeach, profile });
  };

  const askTerms = async () => {
    set({ phase: 'terms', sync: 'synced', name: user?.name ?? '', email: user?.email ?? '', invite: null });
    try {
      set({ invite: await (await cloud()).call<CloudInvite | null>('my_invite') });
    } catch {
      set({ message: 'Não foi possível ler o convite. Confira a internet e abra esta janela de novo.' });
    }
  };

  /** Os projetos continuam neste computador; só a nuvem espera. */
  const waitGuardian = async () => {
    set({ phase: 'waiting', sync: 'synced', email: user?.email ?? '', name: user?.name ?? '' });
    await refreshProfile();
  };

  const enter = async () => {
    if (!user) return;
    await useProjectStore.getState().setAccount(user.id);
    setOwner(user.id);
    set({ phase: 'ready', email: user.email, userId: user.id, name: user.name, canTeach: user.canTeach, message: null });
    void openViewLink();
    await get().syncNow();
    void refreshProfile();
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
    checked: false,
    email: '',
    userId: null,
    name: '',
    canTeach: false,
    profile: null,
    invite: null,
    sync: 'synced',
    message: null,
    busy: false,
    dialogOpen: false,
    refreshProfile,
    recheck: () =>
      run(async () => {
        const profile = await (await cloud()).profile();
        if (profile?.state === 'ok') await enter();
        else if (profile?.state === 'no_profile') await askTerms();
        else set({ profile, message: 'O responsável ainda não autorizou.' });
      }),
    setDialogOpen: (dialogOpen) => {
      set({ dialogOpen });
      const { phase, invite } = get();
      if (dialogOpen && phase === 'terms' && !invite) void askTerms();
      if (dialogOpen && phase === 'ready') void refreshProfile();
    },

    start: () =>
      (starting ??= (async () => {
        user = cloudAvailable ? loadUser() : null;
        if (user?.terms === TERMS_VERSION) {
          presetAccount(user.id);
          setOwner(user.id);
        }
        await useProjectStore.getState().init();
        if (!cloudAvailable) return;
        setLocalChangeListener(() => schedule(PUSH_DELAY_MS));
        setGarageListener(() => schedule(PUSH_DELAY_MS));
        window.addEventListener('online', () => schedule(0));
        window.addEventListener('hashchange', () => get().phase === 'ready' && void openViewLink());
        setInterval(() => {
          const { phase, sync } = get();
          const wait = Object.keys(useProjectStore.getState().teams).length > 0 ? TEAM_POLL_MS : IDLE_POLL_MS;
          if (phase !== 'ready' || sync === 'syncing' || document.visibilityState !== 'visible') return;
          if (Date.now() - lastSync >= wait - 1000) schedule(0);
        }, TEAM_POLL_MS);
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState !== 'visible') return;
          if (get().phase === 'waiting') void get().recheck();
          else schedule(0);
        });
        if (user?.terms === TERMS_VERSION) await enter();
        else if (user) await askTerms();
      })().finally(() => set({ checked: true }))),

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
        user = { ...found, terms: profile?.termsVersion ?? '', name: profile?.name ?? '', canTeach: profile?.canTeach ?? false };
        saveUser(user);
        if (user.terms === TERMS_VERSION) await enter();
        else await askTerms();
      }),

    restart: () => {
      if (user) void leave(null);
      else set({ phase: 'signed_out', message: null });
    },

    acceptTerms: (name) =>
      run(async () => {
        if (!user) return;
        const guardian = get().phase === 'ready' ? get().profile?.guardian : get().invite?.guardian;
        const profile = await (await cloud()).acceptTerms(TERMS_VERSION, name, !guardian);
        user = { ...user, terms: TERMS_VERSION, name: profile.name, canTeach: profile.canTeach };
        saveUser(user);
        set({ profile });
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
        left = pending.size + links.filter((l) => l.deleted).length + unsent();
        if (left > 0 && !force) return;
        GARAGES.forEach((g) => g.getState().release(false));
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
        const data = { exportedAt: new Date().toISOString(), email: get().email, profile: await api.profile(), ...(await api.call<object>('export_my_data')), projects };
        downloadJson(data, 'meus-dados-lacor.json');
      }),

    deleteAccount: () =>
      run(async () => {
        if (!user) return;
        const { id } = user;
        if (running) await running;
        await (await cloud()).deleteAccount();
        GARAGES.forEach((g) => g.getState().release(true));
        const repo = projectRepository();
        for (const link of await repo.links()) {
          if (link.userId === id) await repo.editLink(link.projectId, () => null);
        }
        await leave('Conta apagada. Os projetos que estavam neste computador continuam aqui.');
      }),
  };
});
