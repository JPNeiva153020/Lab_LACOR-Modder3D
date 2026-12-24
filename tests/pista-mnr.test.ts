import { expect, it } from 'vitest';
import { CODE, drive } from './helpers/pista.js';

it('o código de exemplo completa a volta na pista mnr_challenge', async () => {
  const run = await drive(CODE, 25, { track: 'mnr_challenge' });
  expect(run.end.lapCount).toBe(1);
  expect(run.onLine).toBeGreaterThan(0.9);
  expect(run.end.bestLapSec).toBeLessThan(9);
}, 60_000);
