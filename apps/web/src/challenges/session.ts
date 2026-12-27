import type { FirmwareLanguage } from '@lacor/schema';
import { newStamp, useProjectStore } from '../project/useProjectStore.js';
import { programOf } from '../sim/program.js';
import { isSmallScreen } from '../store/smallScreen.js';
import { useLabStore } from '../store/useLabStore.js';
import { useUiStore } from '../store/useUiStore.js';
import { benchFor, buildChallengeProject, sensorId, toWires } from './bench.js';
import { startTrial, type TrialStart } from './trial.js';
import type { Challenge, Pick } from './types.js';

/** Cria o projeto com as escolhas feitas na casa e abre a bancada com o código à vista. No celular, abre no guia. */
export async function beginChallenge(challenge: Challenge, picks: Pick[], language: FirmwareLanguage): Promise<void> {
  await useProjectStore.getState().createFromDoc(buildChallengeProject(challenge, picks, language, newStamp()), challenge.title);
  if (useProjectStore.getState().homeOpen) return;
  if (!isSmallScreen()) useLabStore.getState().setDrawerOpen(true);
  useUiStore.getState().setStage(null);
}

/** Mudou de ideia na casa: troca só a peça que mudou. O resto da bancada e o código ficam. */
export function changePicks(challenge: Challenge, before: Pick[], after: Pick[]): void {
  const { parts, links } = benchFor(challenge, after);
  after.forEach((pick, i) => {
    if (pick.part === before[i]?.part) return;
    const id = sensorId(i);
    const wires = toWires(links.filter((l) => l.from[0] === id && !l.signal)).map((w) => ({ ...w, id: `${id}_${w.id}` }));
    useLabStore.getState().swapPart(parts.find((p) => p.instanceId === id)!, challenge.level === 'inicial' ? wires : []);
  });
  useProjectStore.getState().setChallengePicks(after);
}

/** Leva o circuito e o código que estão na bancada para a casa. */
export function tryAtHome(challenge: Challenge, picks: Pick[]): TrialStart {
  const { project, firmwareCode, firmwareByPartId, activeMcuPartId, stopSimulation } = useLabStore.getState();
  stopSimulation();
  const program = programOf({ ...(activeMcuPartId ? firmwareByPartId[activeMcuPartId] : undefined), code: firmwareCode });
  if (!program.ok) return { ok: false, where: 'code', error: program.error };
  return startTrial(challenge, picks, project.circuit, program.code);
}
