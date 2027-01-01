import { RemoteError } from './syncEngine.js';
import type { GarageEntry, GarageStore, Kept } from '../project/garage.js';
import { useGarage } from '../sumo/useGarage.js';
import type { SumoRobot } from '../sumo/robots.js';

/** A oficina vista pelo sincronizador, com as mesmas regras de revisão dos projetos. */
export interface RemoteRobots<T extends Kept = SumoRobot> {
  list: () => Promise<Array<{ id: string; rev: number }>>;
  get: (id: string) => Promise<{ rev: number; doc: unknown } | null>;
  put: (robot: T, expectedRev: number) => Promise<number | null>;
  remove: (id: string, expectedRev: number) => Promise<boolean>;
}

const COPY_SUFFIX = ' (deste aparelho)';

export const syncGarage = (remote: RemoteRobots, owner: string): Promise<void> => syncRobots(remote, owner, useGarage);

/** Deixa os robôs deste navegador iguais aos da conta. Mudou nos dois lados: ficam os dois. */
export async function syncRobots<T extends Kept>(remote: RemoteRobots<T>, owner: string, store: GarageStore<T>): Promise<void> {
  const revs = new Map((await remote.list()).map((r) => [r.id, r.rev]));
  const garage = store.getState;
  const active = () => garage().owner === owner;
  /** Robô de uma versão mais nova do site não abre aqui; continua na nuvem. */
  const pull = async (id: string): Promise<GarageEntry<T> | null> => {
    const found = await remote.get(id);
    const robot = store.parse(found?.doc);
    return found && robot ? { robot, rev: found.rev, dirty: false, deleted: false } : null;
  };

  // Apagar vem antes: com a conta cheia, é o que abre lugar para os novos
  const entries = active() ? [...garage().entries].sort((a, b) => Number(b.deleted) - Number(a.deleted)) : [];
  let refused: unknown = null;
  for (const entry of entries) {
    const { robot } = entry;
    const rev = revs.get(robot.id);
    revs.delete(robot.id);
    if (entry.deleted) {
      // Mudou em outro aparelho depois: a versão nova volta, em vez de sumir sem a pessoa ver
      const gone = rev === undefined || (await remote.remove(robot.id, entry.rev || rev));
      const back = gone ? null : await pull(robot.id);
      if (active() && (gone || back)) garage().settle(entry, back);
    } else if (!entry.dirty) {
      if (rev === entry.rev) continue;
      const next = rev === undefined ? null : await pull(robot.id);
      if (active() && (next || rev === undefined)) garage().settle(entry, next);
    } else {
      const saved = await remote.put(robot, rev === undefined ? 0 : entry.rev).catch((err: unknown) => {
        if (!(err instanceof RemoteError) || !['full', 'too_large', 'other'].includes(err.kind)) throw err;
        refused ??= err;
        return undefined;
      });
      // Um robô recusado não segura os outros
      if (saved === undefined) continue;
      if (!active()) return;
      if (saved !== null) {
        const done = garage().settle(entry, { ...entry, rev: saved, dirty: false });
        // Mexeu de novo enquanto subia: guarda a revisão, e o próximo envio leva o resto
        const now = done ? undefined : garage().entries.find((e) => e.robot.id === robot.id);
        if (now) garage().settle(now, { ...now, rev: saved });
        continue;
      }
      const theirs = await pull(robot.id);
      if (!active() || !theirs) continue;
      if (JSON.stringify(theirs.robot) === JSON.stringify(robot)) garage().settle(entry, theirs);
      else if (garage().settle(entry, theirs)) {
        garage().put({ ...robot, id: crypto.randomUUID(), name: robot.name.slice(0, 60 - COPY_SUFFIX.length) + COPY_SUFFIX });
      }
    }
  }
  for (const id of revs.keys()) {
    const next = await pull(id);
    if (active() && next) garage().settle(null, next);
  }
  if (refused) throw refused;
}
