import { expect, it } from 'vitest';
import { buildProjectFromTemplate, PROJECT_TEMPLATES } from '../apps/web/src/project/templates.js';
import { drive, codeOf } from './helpers/pista.js';

it.each([4, 25])('o modelo de resgate passa por falhas, cruzamento e obstáculo com %i%% de ruído', async (noisePct) => {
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
}, 60_000);
