import { expect, it } from 'vitest';
import { sampleLineBar, sampleSonarCm } from '@lacor/physics-arena';
import { CODE, drive } from './helpers/pista.js';

const spread = (values: number[]) => Math.max(...values) - Math.min(...values);
const seeds = Array.from({ length: 2000 }, (_, i) => i);

it('sem ruído a leitura não muda; com ruído, muda e continua entre 0 e 1', () => {
  const s3 = (noise: number) => seeds.map((seed) => sampleLineBar(-620, 100, 0, noise, seed)[2]);
  expect(spread(s3(0))).toBe(0);
  const noisy = s3(40);
  expect(spread(noisy)).toBeGreaterThan(0.15);
  expect(Math.min(...noisy)).toBeGreaterThanOrEqual(0);
  expect(Math.max(...noisy)).toBeLessThanOrEqual(1);
});

it('o ultrassom treme pouco no padrão e perde ecos só com muito ruído', () => {
  const read = (noise: number) => seeds.map((seed) => sampleSonarCm(50, noise, seed));
  expect(read(0).every((cm) => cm === 50)).toBe(true);
  expect(spread(read(4))).toBeLessThan(1);
  const lost = read(50).filter((cm) => cm > 400).length;
  expect(lost).toBeGreaterThan(10);
  expect(lost).toBeLessThan(200);
});

it('o seguidor de exemplo aguenta 20% de ruído', async () => {
  const run = await drive(CODE, 20, { noisePct: 20 });
  expect(run.end.lapCount).toBe(1);
}, 60_000);
