import { expect, it } from 'vitest';
import { codeOf, drive } from './helpers/pista.js';

it.each(['chicane_s', 'mnr_challenge'] as const)('o PID com float completa a volta na pista %s', async (track) => {
  const run = await drive(codeOf('fw-line-pid'), 20, { track });
  expect(run.end.lapCount).toBe(1);
  expect(run.onLine).toBeGreaterThan(0.9);
  expect(run.end.bestLapSec).toBeLessThan(9);
}, 60_000);
