import { useEffect, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Lightbulb } from 'lucide-react';
import { MIN_SIM_MS, MISSIONS, findMission, markMissionCompleted } from '../project/missions.js';
import { useRobotProgress } from '../project/useRobotProgress.js';
import { useProjectStore } from '../project/useProjectStore.js';
import { useArenaStore } from '../store/useArenaStore.js';
import { useLegoStore } from '../store/useLegoStore.js';
import { useLabStore } from '../store/useLabStore.js';

export function MissionPanel() {
  const missionId = useProjectStore((s) => s.currentMissionId);
  const mission = findMission(missionId);
  const parts = useLabStore((s) => s.project.circuit.parts);
  const erc = useLabStore((s) => s.ercReport);
  const ran = useLabStore((s) => s.simTimeMs >= MIN_SIM_MS);
  const code = useLabStore((s) => s.firmwareCode);
  const track = useArenaStore((s) => s.progress);
  const robot = useRobotProgress(Boolean(mission?.usesStudios));
  const ownRobotInArena = useArenaStore((s) => Boolean(s.config.compiledAssembly));
  const legoConfig = useLegoStore((s) => s.config);
  const legoProgress = useLegoStore((s) => s.progress);
  const lego = { ...legoProgress, config: legoConfig };
  const [open, setOpen] = useState(true);
  const [hintFor, setHintFor] = useState<string | null>(null);

  const ctx = { parts, erc, simTimeMs: ran ? MIN_SIM_MS : 0, code, track, robot, ownRobotInArena, lego };
  const done = mission ? mission.steps.map((step) => step.done(ctx)) : [];
  const current = done.indexOf(false);
  const finished = mission !== undefined && current === -1;

  useEffect(() => {
    if (finished && missionId) markMissionCompleted(missionId);
  }, [finished, missionId]);

  if (!mission) return null;
  const next = MISSIONS[MISSIONS.indexOf(mission) + 1];

  return (
    <section
      aria-label="Missão"
      data-testid="mission-panel"
      className="w-full max-h-[60%] shrink-0 overflow-y-auto bg-panel border-l border-b border-line text-[12px]"
    >
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="w-full min-h-10 px-3 py-2 flex items-center gap-2 text-left hover:bg-raised"
      >
        <span className="flex-1 text-[13px] font-medium">{mission.name}</span>
        <span className="text-ink-2 tabular-nums">
          {done.filter(Boolean).length} de {done.length}
        </span>
        {open ? <ChevronUp className="w-4 h-4 text-ink-2" /> : <ChevronDown className="w-4 h-4 text-ink-2" />}
      </button>

      {open && (
        <div className="px-3 pb-3">
          <p className="text-ink-2 leading-snug">{mission.goal}</p>
          <ol className="mt-3 space-y-2.5">
            {mission.steps.map((step, i) => (
              <li key={step.id} className="flex gap-2.5">
                <span
                  className={`mt-px w-[18px] h-[18px] shrink-0 rounded-full grid place-items-center text-[11px] tabular-nums ${
                    done[i]
                      ? 'bg-ok/20 text-ok-ink'
                      : i === current
                        ? 'bg-accent-solid text-white'
                        : 'bg-raised text-ink-2'
                  }`}
                >
                  {done[i] ? <Check aria-label="Feito" className="w-3 h-3" /> : i + 1}
                </span>
                <div className="flex-1 leading-snug">
                  <span className={i === current ? 'text-ink' : 'text-ink-2'}>{step.title}</span>
                  {i === current &&
                    (hintFor === step.id ? (
                      <p className="mt-1.5 text-ink-2">{step.hint}</p>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setHintFor(step.id)}
                        className="mt-1 h-7 -ml-1.5 px-1.5 rounded flex items-center gap-1 text-accent-ink hover:bg-raised"
                      >
                        <Lightbulb className="w-3.5 h-3.5" />
                        Ver dica
                      </button>
                    ))}
                </div>
              </li>
            ))}
          </ol>
          {finished && (
            <div role="status" className="mt-3 pt-3 border-t border-line">
              <p className="text-ok-ink font-medium">Missão concluída</p>
              <button
                type="button"
                data-testid="mission-next"
                onClick={() => {
                  const project = useProjectStore.getState();
                  if (next) void project.createFromTemplate(next);
                  else void project.openHome();
                }}
                className="mt-2 w-full min-h-9 px-3 py-1.5 rounded bg-accent-solid hover:bg-accent-solid/85 text-white font-medium"
              >
                {next ? `Próxima: ${next.name}` : 'Ver projetos'}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
