import { describe, expect, it } from 'vitest';
import { LACOR_PRESETS } from '@lacor/catalog';
import { codeOf, drive, wiringOf } from './helpers/pista.js';

const { parts, wires } = LACOR_PRESETS.find((p) => p.id === 'preset-line-follower-camera')!.circuit;

describe('câmera no robô com Arduino', () => {
  it('só fala com o código quando está bem ligada', () => {
    const missing = (kept: typeof wires) => wiringOf(parts, kept).camera?.missing;
    expect(missing(wires)).toBeNull();
    expect(missing(wires.filter((w) => w.to.pinId !== 'TX'))).toMatch(/D0/);
    expect(missing(wires.filter((w) => w.id !== 'wl_cam_vcc'))).toMatch(/5V/);
    expect(wiringOf().camera).toBeNull();
    expect(wiringOf(parts, wires).missing).toEqual([]);
  });

  it('aceita um ajuste estranho do projeto sem quebrar', () => {
    const odd = parts.map((p) => (p.instanceId === 'cam_1' ? { ...p, attrs: { heightMm: 1e9, tiltDeg: 'x', fovDeg: -4 } } : p));
    expect(wiringOf(odd as typeof parts, wires).camera?.view).toEqual({ heightMm: 300, tiltDeg: 55, fovDeg: 30, threshold: 45 });
  });

  it('sem o fio do TX o robô não sai do lugar', async () => {
    const { start, end } = await drive(codeOf('fw-line-camera'), 2, { parts, wires: wires.filter((w) => w.to.pinId !== 'TX') });
    expect(Math.hypot(end.posMm[0] - start.posMm[0], end.posMm[2] - start.posMm[2])).toBeLessThan(5);
  }, 60_000);
});

it.each(['oval_fast', 'chicane_s', 'mnr_challenge'] as const)('o seguidor com câmera completa a volta em %s', async (track) => {
  const run = await drive(codeOf('fw-line-camera'), 30, { parts, wires, track });
  expect(run.end).toMatchObject({ lapCount: 1, invalidLaps: 0 });
}, 60_000);
