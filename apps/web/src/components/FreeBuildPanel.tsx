import { useEffect, useMemo, useState } from 'react';
import { Copy, Redo2, Trash2, Undo2 } from 'lucide-react';
import { MAX_LEGO_EXTRAS, type LegoColor, type LegoExtra, type LegoSection } from '@lacor/schema';
import { SLOT_NAME, addTurn, clampMove, restingY, slotLimits, type Pick } from '../lego/freeBuild.js';
import { newExtra } from '../lego/joints.js';
import { PIECES, bodiesOf, layoutRobot } from '../lego/parts.js';
import { FRAME_COLOR } from '../scene/legoParts.js';
import { isTyping } from '../scene/directEdit.js';
import { useLegoStore } from '../store/useLegoStore.js';
import { PiecePicker } from './PiecePicker.js';
import { Swatches } from './RobotSetup.js';

type Vec = [number, number, number];
const AXES = [
  ['Lado', 1],
  ['Altura', 1],
  ['Frente', -1],
] as const;
const STEPS = [8, 4, 1] as const;

function Mm({ id, label, value, disabled, onChange }: { id: string; label: string; value: number; disabled?: boolean; onChange: (v: number) => void }) {
  const shown = String(Math.round(value * 10) / 10).replace('.', ',');
  const [text, setText] = useState(shown);
  useEffect(() => setText(shown), [shown]);
  const save = () => {
    const typed = Number(text.replace(',', '.'));
    if (text.trim() && Number.isFinite(typed) && Math.abs(typed - value) > 0.04) onChange(Math.min(400, Math.max(-400, typed)));
    else setText(shown);
  };
  return (
    <label className="block text-ink-2">
      {label}
      <input
        data-testid={id}
        inputMode="decimal"
        disabled={disabled}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => e.key === 'Enter' && save()}
        className="mt-0.5 w-full h-7 bg-input border border-line rounded px-1.5 text-ink text-right tabular-nums disabled:text-ink-3"
      />
    </label>
  );
}

/** Montagem livre: pôr peças soltas e mudar as do robô de lugar, na tela ou por medida. */
export function FreeBuildPanel({
  config,
  building,
  pick,
  step,
  magnet,
  onMagnet,
  onBuilding,
  onPick,
  onStep,
}: {
  config: LegoSection;
  building: boolean;
  pick: Pick | null;
  step: number;
  /** Ao soltar, a peça para no furo mais perto. */
  magnet: boolean;
  onMagnet: (on: boolean) => void;
  onBuilding: (on: boolean) => void;
  onPick: (pick: Pick | null) => void;
  onStep: (mm: number) => void;
}) {
  const { adjust, undoBuild, redoBuild, movePick, snapPick, fastenHubs } = useLegoStore.getState();
  const past = useLegoStore((s) => s.past.length);
  const future = useLegoStore((s) => s.future.length);
  const layout = useMemo(() => layoutRobot(config), [config]);
  const extras = config.build?.extras ?? [];
  const moves = config.build?.moves ?? {};
  const part = pick === null ? undefined : layout.parts.find((p) => (typeof pick === 'number' ? p.extra === pick : p.slot === pick));
  const extra = typeof pick === 'number' ? extras[pick] : undefined;

  const [noHole, setNoHole] = useState(false);
  useEffect(() => setNoHole(false), [pick, extras]);
  const { hub2Held } = layout;

  const change = (index: number, patch: Partial<LegoExtra>) => adjust({ extras: extras.map((e, i) => (i === index ? { ...e, ...patch } : e)) });
  const put = (made: LegoExtra) => {
    adjust({ extras: [...extras, made] });
    onPick(extras.length);
  };
  const remove = () => {
    if (typeof pick !== 'number') return;
    adjust({ extras: extras.filter((_, i) => i !== pick) });
    onPick(null);
  };

  useEffect(() => {
    if (!building) return;
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return;
      const key = e.key.toLowerCase();
      const arrow = { arrowleft: [-1, 0, 0], arrowright: [1, 0, 0], arrowup: [0, 0, -1], arrowdown: [0, 0, 1], pageup: [0, 1, 0], pagedown: [0, -1, 0] }[key];
      if ((e.ctrlKey || e.metaKey) && key === 'z') (e.shiftKey ? redoBuild : undoBuild)();
      else if ((e.ctrlKey || e.metaKey) && key === 'y') redoBuild();
      else if (arrow && pick !== null) movePick(pick, arrow.map((v) => v * step) as Vec);
      else if ((key === 'delete' || key === 'backspace') && typeof pick === 'number') remove();
      else if (key === 'escape') onPick(null);
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    // Antes dos atalhos das outras abas
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });
  // Desfazer pode ter tirado a peça que estava escolhida
  useEffect(() => {
    if (pick !== null && !part) onPick(null);
  }, [pick, part, onPick]);

  const small = 'h-7 px-2 rounded bg-raised text-ink hover:bg-raised/70 disabled:text-ink-3';
  return (
    <fieldset data-testid="free-build" className="min-w-0 space-y-2">
      <legend className="mb-1.5 text-ink">Montagem livre</legend>
      <button
        type="button"
        data-testid="free-build-toggle"
        aria-pressed={building}
        onClick={() => onBuilding(!building)}
        className={`w-full min-h-8 rounded ${building ? 'bg-accent/15 text-accent-ink' : 'bg-raised text-ink'}`}
      >
        {building ? 'Terminar a montagem' : 'Montar peça por peça'}
      </button>

      {building && (
        <>
          <button
            type="button"
            data-testid="free-bare"
            title={config.build?.bare ? 'Põe de volta as vigas de fábrica; suas peças continuam' : 'Tira as vigas de fábrica. Dá para desfazer'}
            onClick={() => {
              onPick(null);
              adjust(config.build?.bare ? { bare: false } : { bare: true, extras: [], moves: {} });
            }}
            className="w-full min-h-8 px-2 rounded bg-raised text-ink"
          >
            {config.build?.bare ? 'Usar a estrutura pronta' : 'Começar a estrutura do zero'}
          </button>
          {config.build?.bare && <p className="text-[11px] text-ink-2 leading-snug">Ligue tudo com vigas: os motores um no outro, o hub, a esfera e cada sensor. Os avisos mostram o que ainda falta prender.</p>}
          <p className="text-[11px] text-ink-2 leading-snug">{part ? 'A próxima peça já chega encaixada na que está escolhida.' : 'Escolha uma peça do robô para a próxima já chegar encaixada nela.'}</p>
          <PiecePicker hub={config.hub} full={extras.length >= MAX_LEGO_EXTRAS} onPut={(piece) => put(newExtra(piece, bodiesOf(layout, config), part))} />

          <label className="flex items-center gap-2 min-h-7 cursor-pointer text-ink">
            <input type="checkbox" data-testid="free-magnet" checked={magnet} onChange={(e) => onMagnet(e.target.checked)} />
            Encaixar nos furos ao soltar
          </label>
          <div className="flex items-center gap-1">
            <span className="flex-1 text-ink-2">Passo (mm)</span>
            {STEPS.map((mm) => (
              <button key={mm} type="button" aria-label={`Passo de ${mm} mm`} aria-pressed={step === mm} onClick={() => onStep(mm)} className={`h-7 px-2 rounded ${step === mm ? 'bg-raised text-ink' : 'text-ink-2 hover:text-ink'}`}>
                {mm}
              </button>
            ))}
            <button type="button" data-testid="free-undo" aria-label="Desfazer montagem" title="Desfazer (Ctrl+Z)" disabled={past === 0} onClick={undoBuild} className={small}>
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button type="button" data-testid="free-redo" aria-label="Refazer montagem" title="Refazer (Ctrl+Y)" disabled={future === 0} onClick={redoBuild} className={small}>
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {part && pick !== null ? (
            <div data-testid="free-selected" className="space-y-2 rounded border border-line p-2">
              <p className="text-ink">{typeof pick === 'number' ? `${part.spec.name} (${pick + 1})` : SLOT_NAME[pick]}</p>
              <div className="grid grid-cols-3 gap-1.5">
                {AXES.map(([label, sign], k) => (
                  <Mm
                    key={label}
                    id={`free-at-${k}`}
                    label={label}
                    value={sign * part.at[k]}
                    disabled={typeof pick !== 'number' && slotLimits(pick)[k][0] === slotLimits(pick)[k][1]}
                    onChange={(v) => movePick(pick, [0, 1, 2].map((i) => (i === k ? sign * v - part.at[k] : 0)) as Vec)}
                  />
                ))}
              </div>
              {extra && typeof pick === 'number' ? (
                <>
                  <div className="flex flex-wrap gap-1">
                    {(
                      [
                        ['Girar', 1],
                        ['Levantar', 0],
                        ['Rolar', 2],
                      ] as const
                    ).map(([label, axis]) => (
                      <button key={label} type="button" data-testid={`free-turn-${axis}`} onClick={() => change(pick, { turn: addTurn(extra.turn ?? [0, 0, 0], axis) })} className={small}>
                        {label}
                      </button>
                    ))}
                    <button
                      type="button"
                      data-testid="free-rest"
                      title="Desce até encostar no que estiver embaixo"
                      onClick={() => change(pick, { at: [part.at[0], restingY(part, bodiesOf(layout, config, pick).flatMap((b) => b.boxes)), part.at[2]] })}
                      className={small}
                    >
                      Encostar
                    </button>
                    <button type="button" data-testid="free-snap" title="Leva até o furo mais perto" onClick={() => setNoHole(!snapPick(pick))} className={small}>
                      Encaixar
                    </button>
                    <button
                      type="button"
                      data-testid="free-copy"
                      aria-label="Duplicar peça"
                      title="Duplicar"
                      disabled={extras.length >= MAX_LEGO_EXTRAS}
                      onClick={() => put({ ...extra, at: [part.at[0], part.at[1] + part.size[1], part.at[2]] })}
                      className={small}
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" data-testid="free-remove" aria-label="Tirar peça" title="Tirar (Delete)" onClick={remove} className={small}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {noHole && <p role="status" className="text-[11px] text-warn-ink leading-snug">Nenhum furo livre a menos de 6 cm, com a peça virada assim. Gire ou chegue mais perto.</p>}
                  <Swatches id="free-color" label="Cor" value={extra.color ?? FRAME_COLOR[config.hub][0]} onChange={(color: LegoColor) => change(pick, { color })} />
                </>
              ) : (
                typeof pick === 'string' &&
                clampMove(pick, moves[pick] ?? [0, 0, 0], config.build?.bare).some((v) => v !== 0) && (
                  <button
                    type="button"
                    data-testid="free-home"
                    onClick={() => adjust({ moves: Object.fromEntries(Object.entries(moves).filter(([slot]) => slot !== pick)) })}
                    className={small}
                  >
                    Voltar ao lugar
                  </button>
                )
              )}
            </div>
          ) : (
            <p className="text-[11px] text-ink-2 leading-snug">
              Clique em uma peça do robô e puxe as setas. O hub, os sensores e a esfera de trás também saem do lugar.
            </p>
          )}

          {extras.length > 0 && (
            <ul data-testid="free-list" className="max-h-32 overflow-y-auto">
              {extras.map((e, i) => (
                <li key={i}>
                  <button type="button" aria-pressed={pick === i} onClick={() => onPick(i)} className={`w-full px-1.5 h-6 rounded text-left truncate ${pick === i ? 'bg-raised text-ink' : 'text-ink-2 hover:text-ink'}`}>
                    {i + 1}. {PIECES[e.piece].name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {hub2Held !== null && hub2Held > 0 && (
        <p data-testid="hubs-held" className="text-[11px] text-ink-2 leading-snug">
          Centrais unidas: {hub2Held} {hub2Held === 1 ? 'peça prende' : 'peças prendem'} a segunda ao robô.
        </p>
      )}
      {hub2Held === 0 && (
        <button type="button" data-testid="hubs-fasten" onClick={fastenHubs} className="w-full min-h-8 px-2 rounded bg-accent-solid hover:bg-accent-solid/85 text-white">
          Prender a segunda central
        </button>
      )}
      {layout.issues.length > 0 && (
        <ul data-testid="free-issues" className="space-y-1 text-[11px] text-warn-ink leading-snug">
          {layout.issues.slice(0, 4).map((issue) => (
            <li key={issue}>{issue}</li>
          ))}
          {layout.issues.length > 4 && <li>E mais {layout.issues.length - 4}.</li>}
        </ul>
      )}
    </fieldset>
  );
}
