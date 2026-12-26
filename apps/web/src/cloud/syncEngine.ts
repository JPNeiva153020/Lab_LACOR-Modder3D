import { LacorProjectV2Schema, type LacorProjectV2 } from '@lacor/schema';
import type { CloudLink, ProjectRepository, TeamRole } from '../project/projectDb.js';
import { fingerprint, mergeProjects } from './mergeProjects.js';

export type RemoteErrorKind = 'offline' | 'auth' | 'no_profile' | 'guardian_pending' | 'too_large' | 'full' | 'other';

export class RemoteError extends Error {
  constructor(readonly kind: RemoteErrorKind, message: string = kind) {
    super(message);
  }
}

/** A nuvem vista pelo sincronizador. `put` com revisão 0 cria; null = outro aparelho gravou antes. */
export interface RemoteProjects {
  list: () => Promise<Array<{ projectId: string; rev: number; team?: TeamRole | null }>>;
  get: (projectId: string) => Promise<{ rev: number; doc: unknown } | null>;
  put: (project: LacorProjectV2, expectedRev: number) => Promise<number | null>;
  remove: (projectId: string, expectedRev: number) => Promise<boolean>;
}

export interface SyncResult {
  /** Trocados aqui pela versão da nuvem. */
  pulled: string[];
  /** Mudaram nos dois lados: id original → id da cópia com o que foi feito aqui. */
  moved: Record<string, string>;
  /** Excluídos em outro aparelho. */
  removed: string[];
  /** Não subiram ou não abriram; os demais seguem normalmente. */
  failed: Array<{ projectId: string; kind: RemoteErrorKind }>;
}

const COPY_SUFFIX = ' (cópia deste aparelho)';
/** Erros que valem para todos os projetos: não adianta tentar o próximo. */
const FATAL: RemoteErrorKind[] = ['offline', 'auth', 'no_profile', 'guardian_pending'];

/**
 * Deixa este navegador e a nuvem iguais. Regra única: nada do que a pessoa fez some sem ela
 * pedir. Se o projeto mudou nos dois lados em partes diferentes, as duas se juntam; na mesma
 * parte, a nuvem fica com o id e o daqui vira uma cópia.
 */
export async function syncProjects(
  repo: ProjectRepository,
  remote: RemoteProjects,
  userId: string,
  newId: () => string = () => `prj_${crypto.randomUUID()}`,
  /** Não trocar agora: a pessoa está com uma simulação rodando nele. */
  hold: string | null = null,
): Promise<SyncResult> {
  const result: SyncResult = { pulled: [], moved: {}, removed: [], failed: [] };
  const rows = await remote.list();
  const revs = new Map(rows.map((r) => [r.projectId, r.rev]));
  const teams = new Map(rows.map((r) => [r.projectId, r.team ?? null]));
  const allLinks = await repo.links();
  const foreign = new Set(allLinks.filter((l) => l.userId !== userId).map((l) => l.projectId));
  const mine = allLinks.filter((l) => l.userId === userId).map((l) => l.projectId);
  const queue = [...new Set([...mine, ...revs.keys()])].filter((id) => !foreign.has(id));

  const linkOf = async (id: string) => (await repo.links()).find((l) => l.projectId === id) ?? null;

  const synced = (doc: LacorProjectV2, rev: number): CloudLink => ({
    projectId: doc.projectId,
    userId,
    rev,
    syncedAt: doc.metadata.updatedAt,
    base: fingerprint(doc),
    team: teams.get(doc.projectId) ?? null,
  });

  const push = async (doc: LacorProjectV2, link: CloudLink) => {
    const { projectId } = doc;
    const { updatedAt } = doc.metadata;
    await repo.editLink(projectId, (l) => l && { ...l, sending: updatedAt });
    const rev = await remote.put(doc, link.rev);
    // null: outro aparelho gravou neste instante; a próxima passada resolve como conflito.
    if (rev === null) return;
    await repo.editLink(projectId, (l) => ({
      ...synced(doc, rev),
      // Excluído enquanto subia: a nuvem ainda precisa saber.
      ...((!l || l.deleted) && { deleted: true }),
    }));
  };

  /** Guarda o que foi feito aqui com outro id, ligado à conta, e põe na fila para subir. */
  const fork = async (doc: LacorProjectV2) => {
    const projectId = newId();
    await repo.put(
      {
        ...doc,
        projectId,
        metadata: { ...doc.metadata, name: doc.metadata.name.slice(0, 120 - COPY_SUFFIX.length) + COPY_SUFFIX },
      },
      null,
    );
    await repo.editLink(projectId, () => ({ projectId, userId, rev: 0, syncedAt: null }));
    result.moved[doc.projectId] = projectId;
    queue.push(projectId);
  };

  const step = async (id: string): Promise<void> => {
    const rev = revs.get(id);
    const link = await linkOf(id);

    if (link?.deleted) {
      if (rev === undefined || (await remote.remove(id, link.rev))) {
        await repo.editLink(id, () => null);
        return;
      }
      // Alguém continuou o projeto em outro aparelho depois: ele volta em vez de sumir.
      await repo.editLink(id, () => null);
      return step(id);
    }

    const local = await repo.get(id);
    const updatedAt = local?.metadata.updatedAt ?? null;

    if (rev === undefined) {
      if (!link) return;
      if (!local) return repo.editLink(id, () => null);
      if (link.rev === 0) return push(local, link);
      if (updatedAt !== link.syncedAt) await fork(local);
      await repo.remove(id);
      await repo.editLink(id, () => null);
      result.removed.push(id);
      return;
    }

    if (link && link.rev === rev && local) {
      const team = teams.get(id) ?? null;
      if ((link.team ?? null) !== team) await repo.editLink(id, (l) => l && { ...l, team });
      if (updatedAt !== link.syncedAt) await push(local, link);
      return;
    }

    if (id === hold && local) return;
    const found = await remote.get(id);
    if (!found) return;
    const parsed = LacorProjectV2Schema.safeParse(found.doc);
    // Feito por uma versão mais nova do sistema: não mexe no que está aqui.
    if (!parsed.success || parsed.data.projectId !== id) throw new RemoteError('other', 'documento não reconhecido');
    const remoteAt = parsed.data.metadata.updatedAt;
    const known = synced(parsed.data, found.rev);
    if ((await linkOf(id))?.deleted) return;

    if (local && link?.sending === remoteAt && updatedAt !== remoteAt) {
      // A nuvem tem o nosso envio anterior, cuja resposta se perdeu. Falta só o resto.
      await repo.editLink(id, () => known);
      return push(local, known);
    }
    if (updatedAt !== remoteAt) {
      if (local && updatedAt !== link?.syncedAt) {
        const merged = link?.base && mergeProjects(local, parsed.data, link.base, new Date().toISOString());
        if (merged && LacorProjectV2Schema.safeParse(merged).success) {
          await repo.put(merged, updatedAt);
          await repo.editLink(id, () => known);
          result.pulled.push(id);
          return push(merged, known);
        }
        await fork(local);
      }
      await repo.put(parsed.data, updatedAt);
      result.pulled.push(id);
    }
    await repo.editLink(id, () => known);
  };

  // A fila cresce quando nasce uma cópia.
  for (let i = 0; i < queue.length; i += 1) {
    try {
      await step(queue[i]);
    } catch (err) {
      if (err instanceof RemoteError && FATAL.includes(err.kind)) throw err;
      result.failed.push({ projectId: queue[i], kind: err instanceof RemoteError ? err.kind : 'other' });
    }
  }
  return result;
}
