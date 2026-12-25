import { expect } from 'vitest';
import { buildProjectFromTemplate, PROJECT_TEMPLATES } from '../../apps/web/src/project/templates.js';
import { drive, codeOf } from './pista.js';

/** O modelo de resgate completa a pista cheia. Um arquivo por ruído, para rodarem ao mesmo tempo. */
export async function rescueLap(noisePct: number): Promise<void> {
  const template = PROJECT_TEMPLATES.find((t) => t.id === 'obr-rescue')!;
  const { electronics } = await buildProjectFromTemplate(template, { projectId: 'p', now: '2026-12-24T00:00:00.000Z' });
  let nearestCm = 400;
  const run = await drive(codeOf(template.firmwareId!), 20, {
    track: 'obr_completa',
    parts: electronics.parts,
    wires: electronics.wires,
    noisePct,
    onStep: (t) => (nearestCm = Math.min(nearestCm, t.frontObstacleDistCm)),
  });
  expect(run.end).toMatchObject({ lapCount: 1, invalidLaps: 0 });
  expect(nearestCm).toBeLessThan(15);
}
