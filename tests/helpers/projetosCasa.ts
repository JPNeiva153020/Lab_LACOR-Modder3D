import { describe, expect, it } from 'vitest';
import { CATALOG_BY_ID } from '@lacor/catalog';
import { runErc } from '@lacor/circuit-core';
import { pythonToArduino } from '@lacor/sim-kernel';
import { LacorProjectV2Schema } from '@lacor/schema';
import { benchFor, buildChallengeProject, starterCode, toWires } from '../../apps/web/src/challenges/bench.js';
import { SCENES, sceneOf } from '../../apps/web/src/challenges/scenes.js';
import { pickProblems, startTrial } from '../../apps/web/src/challenges/trial.js';
import { spotsIn, type SceneId } from '../../apps/web/src/challenges/places.js';
import type { Challenge, Level, Pick } from '../../apps/web/src/challenges/types.js';

const right = (c: Challenge): Pick[] => c.sensors.map((s) => ({ part: s.part, spot: s.spots[0] }));
/** Para no primeiro erro quando só interessa saber se passa. */
const live = (c: Challenge, picks: Pick[], code: string, { wired = true, stopEarly = false } = {}) => {
  const { parts, links } = benchFor(c, picks);
  const start = startTrial(c, picks, { parts, wires: wired ? toWires(links) : [] }, code);
  if (!start.ok) throw new Error(start.error);
  while (!start.trial.done && !(stopEarly && start.trial.frame.results.some((r) => !r.ok))) start.trial.advance(200);
  return start.trial.frame.results;
};
const passes = (c: Challenge, picks: Pick[], code: string, wired = true) => live(c, picks, code, { wired, stopEarly: true }).every((r) => r.ok);
const python = (source: string) => {
  const made = pythonToArduino(source);
  if (!made.ok) throw new Error(`linha ${made.line}: ${made.error}`);
  return made.code;
};

/** Nos projetos novos só o Python está escrito; o C++ sai dele. */
const cpp = (c: Challenge) => c.solution.cpp ?? python(c.solution.python);

/** Testes completos dos projetos de um nível, repartidos em arquivos que rodam ao mesmo tempo. */
export const testLevel = (level: Level, part = 0, parts = 1, scene: SceneId = 'casa') =>
  describe(`${SCENES[scene].name}: ${level}`, () => {
  for (const c of SCENES[scene].challenges.filter((x) => x.level === level).filter((_, i) => i % parts === part)) {
    describe(c.title, () => {
      it.runIf(c.solution.cpp)('a solução em C++ passa em todas as situações', { timeout: 20_000 }, () => {
        for (const spot of c.sensors[0].spots) {
          const picks = right(c);
          picks[0].spot = spot;
          expect(live(c, picks, cpp(c)).flatMap((r) => r.problems)).toEqual([]);
        }
      });

      it('a solução em Python passa em todas as situações', { timeout: 20_000 }, () => {
        expect(live(c, right(c), python(c.solution.python)).flatMap((r) => r.problems)).toEqual([]);
      });

      it('não passa com o código inicial, sem fios, com a peça errada nem no lugar errado', { timeout: 40_000 }, () => {
        for (const language of ['cpp', 'python', 'blocks'] as const) {
          expect(passes(c, right(c), starterCode(c, right(c), language).code), language).toBe(false);
        }
        expect(passes(c, right(c), cpp(c), false)).toBe(false);
        c.sensors.forEach((s, i) => {
          for (const wrong of s.options.filter((o) => o !== s.part)) {
            const picks = right(c);
            picks[i].part = wrong;
            expect(passes(c, picks, cpp(c)), wrong).toBe(false);
            expect(pickProblems(c, picks)).toHaveLength(1);
          }
          const picks = right(c);
          picks[i].spot = spotsIn(sceneOf(c)).find((spot) => !s.spots.includes(spot))!;
          expect(passes(c, picks, cpp(c)), picks[i].spot).toBe(false);
          expect(pickProblems(c, picks)).toHaveLength(1);
        });
        expect(pickProblems(c, right(c))).toEqual([]);
      });

      it('abre na bancada sem erro e sem peças encostadas', () => {
        for (const s of c.sensors[0].options) {
          const picks = right(c);
          picks[0].part = s;
          const project = buildChallengeProject(c, picks, 'python', { projectId: 'p', now: '2026-12-27T00:00:00.000Z' });
          expect(LacorProjectV2Schema.safeParse(project).success).toBe(true);
          const { parts, links } = benchFor(c, picks);
          expect(runErc(parts, toWires(links), CATALOG_BY_ID).summary.critical).toBe(0);
          for (const a of parts) {
            for (const b of parts) {
              if (a.instanceId >= b.instanceId) continue;
              const [sa, sb] = [a, b].map((p) => CATALOG_BY_ID[p.componentId].physical.dimensionsMm);
              const apart = Math.abs(a.positionMm[0] - b.positionMm[0]) >= (sa.width + sb.width) / 2 || Math.abs(a.positionMm[1] - b.positionMm[1]) >= (sa.depth + sb.depth) / 2;
              expect(apart, `${c.id}: ${a.instanceId} e ${b.instanceId}`).toBe(true);
            }
          }
        }
      });
    });
  }
  });
