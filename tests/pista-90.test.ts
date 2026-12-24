import { expect, it } from 'vitest';
import { CODE, drive } from './helpers/pista.js';

it('o código de exemplo atravessa as curvas de 90° e as falhas da linha', async () => {
  const run = await drive(CODE, 25, { track: 'obr_90' });
  expect(run.end).toMatchObject({ lapCount: 1, invalidLaps: 0 });
  expect(run.onLine).toBeGreaterThan(0.75);
}, 60_000);
