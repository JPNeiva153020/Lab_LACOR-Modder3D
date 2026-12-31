import { describe, expect, it } from 'vitest';
import { CATALOG_BY_ID } from '@lacor/catalog';
import { LegoSectionSchema } from '@lacor/schema';
import { runErc } from '@lacor/circuit-core';
import { MISSIONS, findMission, type MissionContext } from '../apps/web/src/project/missions.js';
import { MISSION_GOALS, MISSION_ROBOTS, projectPreview, templatePreview } from '../apps/web/src/project/previews.js';
import { PROJECT_TEMPLATES } from '../apps/web/src/project/templates.js';
import { defaultLego } from '../apps/web/src/lego/config.js';

describe('prévia dos cartões', () => {
  it.each([...PROJECT_TEMPLATES, ...MISSIONS].map((t) => [t.id, t] as const))('%s mostra um circuito ou um robô', (id, template) => {
    const preview = templatePreview(template);
    if (id === 'blank') return expect(preview).toBeNull();
    expect(preview).not.toBeNull();
    if ('parts' in preview!) expect(preview.parts.length).toBeGreaterThan(1);
  });

  it.each(Object.entries(MISSION_GOALS))('%s: a prévia mostra a montagem certa, que cumpre os passos', (missionId, goal) => {
    const { parts, wires } = goal();
    const erc = runErc(parts, wires, CATALOG_BY_ID);
    expect(erc.summary.critical).toBe(0);
    const ctx = { parts, erc, simTimeMs: 900, code: 'long t = pulseIn(3, HIGH);', track: { leftLine: false, laps: 0, bestLapSec: null } };
    expect(findMission(missionId)!.steps.map((s) => s.done(ctx))).not.toContain(false);
  });

  it('cada missão LEGO mostra um robô diferente, com o que ela pede para montar', () => {
    const lego = MISSIONS.filter((m) => m.lego).map((m) => m.missionId);
    expect(Object.keys(MISSION_ROBOTS).sort()).toEqual([...lego].sort());
    expect(new Set(lego.map((id) => JSON.stringify(MISSION_ROBOTS[id]()))).size).toBe(lego.length);
    for (const id of lego) {
      expect(LegoSectionSchema.safeParse(MISSION_ROBOTS[id]()).success).toBe(true);
    }
    // O primeiro passo de cada uma é montar: o robô da prévia já o cumpre
    const built = (id: string) => ({ parts: [], simTimeMs: 0, code: '', lego: { config: MISSION_ROBOTS[id](), used: ['camera'] } }) as unknown as MissionContext;
    for (const id of ['lego-moves', 'lego-line', 'lego-vision', 'lego-rescue']) expect(findMission(id)!.steps[0].done(built(id)), id).toBe(true);
  });

  it('projeto salvo mostra o circuito; sem peças, o robô LEGO; vazio, nada', () => {
    const lego = defaultLego('ev3');
    const empty = { parts: [], wires: [] };
    const circuit = MISSION_GOALS.sonar();
    expect(projectPreview({ electronics: empty, lego })).toEqual({ lego });
    expect(projectPreview({ electronics: circuit, lego })).toBe(circuit);
    expect(projectPreview({ electronics: empty, lego: null })).toBe(empty);
    expect(projectPreview(null)).toBeNull();
  });
});
