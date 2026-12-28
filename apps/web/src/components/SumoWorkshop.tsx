import { Suspense, lazy, useMemo, useState } from 'react';
import {
  SUMO_BATTERIES,
  SUMO_BLADES,
  SUMO_CHASSIS,
  SUMO_EYES,
  SUMO_LIMITS,
  SUMO_MAX_GRAMS,
  SUMO_MOTORS,
  SUMO_SHELLS,
  SUMO_TIRES,
  sumoAdvice,
  sumoFrontId,
  sumoProblems,
  sumoSpec,
  type SumoBuild,
  type SumoEyeId,
} from '@lacor/physics-arena';
import { compileArduinoSubsetToAvr } from '@lacor/sim-kernel';
import type { SumoRobot } from '../sumo/robots.js';
import { STRATEGY_TEXT, strategyCode, type SumoStrategy } from '../sumo/strategy.js';
import { SumoAssembly } from './SumoAssembly.js';
import { SumoFronts } from './SumoFronts.js';
import { SumoPreview } from './SumoPreview.js';

const SumoCode = lazy(() => import('./SumoCode.js'));

const PLAIN = 'min-h-9 px-3 rounded bg-raised hover:bg-raised/70 disabled:opacity-60';
const PRIMARY = 'min-h-9 px-4 rounded bg-accent-solid text-white font-medium disabled:opacity-60';
const TABS = [
  { id: 'assembly', label: 'Montar' },
  { id: 'body', label: 'Chassi e peso' },
  { id: 'drive', label: 'Motores e rodas' },
  { id: 'blade', label: 'Garra' },
  { id: 'sensors', label: 'Sensores' },
  { id: 'look', label: 'Visual' },
  { id: 'program', label: 'Programa' },
] as const;
const PAINTS = [
  { name: 'Amarelo', hex: '#f2b705' },
  { name: 'Verde', hex: '#1f9d55' },
  { name: 'Laranja', hex: '#e8590c' },
  { name: 'Roxo', hex: '#6f42c1' },
  { name: 'Turquesa', hex: '#0fa3a3' },
  { name: 'Rosa', hex: '#d6336c' },
  { name: 'Branco', hex: '#e9ecef' },
  { name: 'Preto', hex: '#22262b' },
];
type TabId = (typeof TABS)[number]['id'];

const dec = (v: number, digits = 0) => v.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits });

function Choice<T extends string>({ label, options, value, onChange }: {
  label: string;
  options: Readonly<Record<T, { name: string; hint: string }>>;
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 font-medium">{label}</legend>
      <div className="grid sm:grid-cols-2 gap-1.5">
        {(Object.keys(options) as T[]).map((id) => (
          <label
            key={id}
            className={`px-3 py-2 rounded cursor-pointer has-focus-visible:ring-2 ring-accent ${value === id ? 'bg-accent/20 ring-1' : 'bg-raised hover:bg-raised/70'}`}
          >
            <input type="radio" className="sr-only" name={label} checked={value === id} onChange={() => onChange(id)} />
            <span className="block">{options[id].name}</span>
            <span className="block text-[12px] text-ink-2">{options[id].hint}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Range({ label, value, limits, step = 1, unit, digits = 0, hint, onChange }: {
  label: string;
  value: number;
  limits: readonly [number, number];
  step?: number;
  unit: string;
  digits?: number;
  hint?: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block">
      <span className="flex justify-between gap-3">
        <span>{label}</span>
        <span className="tabular-nums whitespace-nowrap">
          {dec(value, digits)} {unit}
        </span>
      </span>
      <input type="range" min={limits[0]} max={limits[1]} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-accent" />
      {hint && <span className="block text-[12px] text-ink-2">{hint}</span>}
    </label>
  );
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex gap-2.5 items-start py-1 cursor-pointer">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 w-4 h-4 accent-accent" />
      <span>
        {label}
        {hint && <span className="block text-[12px] text-ink-2">{hint}</span>}
      </span>
    </label>
  );
}

interface Props {
  start: SumoRobot;
  color: string;
  onSave: (robot: SumoRobot) => void;
  onCancel: () => void;
}

/** Oficina: escolher as peças, a estratégia e o programa de um mini-sumô. */
export function SumoWorkshop({ start, color, onSave, onCancel }: Props) {
  const [robot, setRobot] = useState(start);
  const [tab, setTab] = useState<TabId>('assembly');
  const { build, strategy } = robot;
  const spec = useMemo(() => sumoSpec(build), [build]);
  const problems = sumoProblems(build, spec);
  const advice = sumoAdvice(build, spec);
  const generated = useMemo(() => strategyCode(strategy, build), [strategy, build]);
  const codeError = useMemo(() => {
    if (robot.code === null) return null;
    const result = compileArduinoSubsetToAvr(robot.code);
    return result.ok ? null : result.error;
  }, [robot.code]);
  const set = (part: Partial<SumoBuild>) => setRobot((r) => ({ ...r, build: { ...r.build, ...part } }));
  const plan = (part: Partial<SumoStrategy>) => setRobot((r) => ({ ...r, strategy: { ...r.strategy, ...part } }));
  const over = spec.massG > SUMO_MAX_GRAMS;
  const changed = JSON.stringify(robot) !== JSON.stringify(start);
  /** O que a pessoa escreveu, para não se perder ao olhar a estratégia pronta. */
  const [draft, setDraft] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

  const facts = [
    { label: 'Velocidade máxima', value: `${dec(spec.topSpeedMs, 2)} m/s` },
    { label: 'Força dos motores', value: `${dec(spec.motorN, 1)} N` },
    { label: 'Força que o pneu segura', value: `${dec(spec.gripN, 1)} N` },
    { label: 'Peso sobre as rodas', value: `${dec(spec.wheelShare * 100)}%` },
    { label: 'Ponta da garra', value: build.blade === 'nenhuma' ? 'sem garra' : `${dec(spec.frontMm, 1)} mm do chão` },
  ];

  return (
    <div className="flex-1 min-h-0 flex flex-col lg:flex-row" data-testid="sumo-workshop">
      <div className="lg:w-[42%] shrink-0 flex flex-col border-b lg:border-b-0 lg:border-r border-line">
        <div className="h-44 lg:h-auto lg:flex-1 min-h-0">
          <SumoPreview build={build} color={color} />
        </div>
        <div className="p-4 space-y-3 max-lg:hidden">
          <div>
            <div className="flex justify-between">
              <span>Peso</span>
              <strong className={`tabular-nums ${over ? 'text-warn-ink' : ''}`} data-testid="sumo-mass">
                {dec(spec.massG)} de {SUMO_MAX_GRAMS} g
              </strong>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-raised overflow-hidden">
              <div className={`h-full ${over ? 'bg-warn' : 'bg-accent'}`} style={{ width: `${Math.min(100, (spec.massG / SUMO_MAX_GRAMS) * 100)}%` }} />
            </div>
          </div>
          <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1">
            {facts.map((f) => (
              <div key={f.label} className="contents">
                <dt className="text-ink-2">{f.label}</dt>
                <dd className="tabular-nums text-right">{f.value}</dd>
              </div>
            ))}
          </dl>
          {problems.length === 0 && advice.length > 0 && <p className="text-ink-2">{advice[0]}</p>}
        </div>
      </div>

      <div className="flex-1 min-h-0 flex flex-col">
        <div className="px-4 pt-3 flex flex-wrap items-end gap-3">
          <label className="flex-1 min-w-48 space-y-1">
            <span>Nome do robô</span>
            <input
              value={robot.name}
              maxLength={60}
              onChange={(e) => setRobot({ ...robot, name: e.target.value })}
              className="w-full h-9 px-2.5 rounded bg-input border border-line"
            />
          </label>
          <span className={`lg:hidden tabular-nums pb-2 ${over ? 'text-warn-ink' : ''}`}>
            {dec(spec.massG)} de {SUMO_MAX_GRAMS} g
          </span>
        </div>
        <nav aria-label="Partes do robô" className="px-2 mt-2 flex gap-1 border-b border-line overflow-x-auto [scrollbar-width:none]! shrink-0">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              data-testid={`sumo-tab-${t.id}`}
              aria-current={tab === t.id ? 'page' : undefined}
              onClick={() => setTab(t.id)}
              className={`h-10 px-3 whitespace-nowrap border-b-2 ${tab === t.id ? 'border-accent font-medium' : 'border-transparent text-ink-2 hover:text-ink'}`}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-5">
          {tab === 'assembly' && <SumoAssembly build={build} spec={spec} onChange={set} />}
          {tab === 'body' && (
            <>
              <Choice label="Chassi" options={SUMO_CHASSIS} value={build.chassis} onChange={(chassis) => set({ chassis })} />
              <Choice label="Bateria" options={SUMO_BATTERIES} value={build.battery} onChange={(battery) => set({ battery })} />
              <div className="grid sm:grid-cols-2 gap-4">
                <Range label="Largura" value={build.widthMm} limits={SUMO_LIMITS.widthMm} unit="mm" onChange={(widthMm) => set({ widthMm })} />
                <Range label="Comprimento" value={build.lengthMm} limits={SUMO_LIMITS.lengthMm} unit="mm" onChange={(lengthMm) => set({ lengthMm })} />
                {!build.mounts && (
                  <>
                <Range label="Lastro" value={build.ballastG} limits={SUMO_LIMITS.ballastG} step={5} unit="g" hint="Peso extra para agarrar mais no chão." onChange={(ballastG) => set({ ballastG })} />
                <Range
                  label="Posição do lastro"
                  value={build.ballastMm}
                  limits={SUMO_LIMITS.ballastMm}
                  unit="mm"
                  hint="Negativo fica na frente. Perto do eixo, o peso vai para as rodas."
                  onChange={(ballastMm) => set({ ballastMm })}
                />
                  </>
                )}
              </div>
              <details>
                <summary className="cursor-pointer">De onde vem o peso</summary>
                <ul className="mt-2 max-w-xs">
                  {spec.parts.map((p) => (
                    <li key={p.name} className="flex justify-between py-0.5">
                      <span className="text-ink-2">{p.name}</span>
                      <span className="tabular-nums">{dec(p.grams)} g</span>
                    </li>
                  ))}
                </ul>
              </details>
            </>
          )}
          {tab === 'drive' && (
            <>
              <Choice label="Motor" options={SUMO_MOTORS} value={build.motor} onChange={(motor) => set({ motor })} />
              <Choice label="Pneu" options={SUMO_TIRES} value={build.tire} onChange={(tire) => set({ tire })} />
              <Toggle
                label="Quatro motores e quatro rodas"
                hint="Todo o peso fica nas rodas, mas a garra sobe um pouco e o robô vira com mais dificuldade."
                checked={build.motorCount === 4}
                onChange={(four) => set({ motorCount: four ? 4 : 2 })}
              />
              <div className="grid sm:grid-cols-2 gap-4">
                <Range label="Diâmetro da roda" value={build.wheelMm} limits={SUMO_LIMITS.wheelMm} unit="mm" hint="Maior corre mais e empurra menos." onChange={(wheelMm) => set({ wheelMm })} />
                {build.motorCount === 2 && (
                  <Range label="Posição do eixo" value={build.axleMm} limits={SUMO_LIMITS.axleMm} unit="mm" hint="Positivo fica atrás do centro." onChange={(axleMm) => set({ axleMm })} />
                )}
              </div>
            </>
          )}
          {tab === 'blade' && (
            <>
              <p className="text-ink-2">
                A garra é onde os dois robôs se encontram. Quando ela entra por baixo, o outro perde peso nas rodas e não consegue mais empurrar. O formato
                muda a luta: uns levantam, outros seguram, desviam ou protegem.
              </p>
              <SumoFronts value={build.blade === 'nenhuma' ? null : sumoFrontId(build)} onChange={(front) => set({ front, ...(build.blade === 'nenhuma' ? { blade: 'aco' as const } : {}) })} />
              <Choice label="Material" options={SUMO_BLADES} value={build.blade} onChange={(blade) => set({ blade })} />
              {build.blade !== 'nenhuma' && (
                <div className="grid sm:grid-cols-2 gap-4">
                  <Range label="Ângulo" value={build.bladeDeg} limits={SUMO_LIMITS.bladeDeg} unit="°" hint="Quanto mais deitada, mais ela levanta." onChange={(bladeDeg) => set({ bladeDeg })} />
                  <Range label="Folga até o chão" value={build.bladeGapMm} limits={SUMO_LIMITS.bladeGapMm} step={0.1} digits={1} unit="mm" onChange={(bladeGapMm) => set({ bladeGapMm })} />
                </div>
              )}
              <div>
                {build.blade !== 'nenhuma' && (
                  <Toggle label="Rampa atrás também" hint="Protege as costas e empurra de ré." checked={build.rearBlade} onChange={(rearBlade) => set({ rearBlade })} />
                )}
                <Toggle label="Chapas nas laterais" hint="Quase no chão: dificultam a entrada de lado." checked={build.skirts} onChange={(skirts) => set({ skirts })} />
              </div>
            </>
          )}
          {tab === 'sensors' && (
            <>
              {build.mounts ? (
                <p>Você pôs os sensores à mão. Para mudar o lugar ou a direção deles, use a aba Montar.</p>
              ) : (
              <fieldset>
                <legend className="mb-1 font-medium">Sensores de adversário</legend>
                {(Object.keys(SUMO_EYES) as SumoEyeId[]).map((id) => (
                  <Toggle
                    key={id}
                    label={`${SUMO_EYES[id].name} (${SUMO_EYES[id].count})`}
                    checked={build.eyes[id]}
                    onChange={(on) => set({ eyes: { ...build.eyes, [id]: on } })}
                  />
                ))}
              </fieldset>
              )}
              <Range label="Alcance" value={build.eyeRangeCm} limits={SUMO_LIMITS.eyeRangeCm} step={5} unit="cm" hint="O dojô tem 77 cm de diâmetro." onChange={(eyeRangeCm) => set({ eyeRangeCm })} />
              <Toggle
                label="Sensores de borda também atrás"
                hint="Evitam sair de ré. Na frente sempre há dois."
                checked={build.edges === 4}
                onChange={(four) => set({ edges: four ? 4 : 2 })}
              />
              <p className="text-ink-2">Mudar os sensores muda também o código da estratégia. Se você escreveu o seu, confira os pinos nele.</p>
            </>
          )}
          {tab === 'look' && (
            <>
              <Choice
                label="Carenagem"
                options={SUMO_SHELLS}
                value={build.look?.shell ?? 'aberto'}
                onChange={(shell) => set({ look: { shell, color: build.look?.color ?? PAINTS[0].hex } })}
              />
              {build.look && build.look.shell !== 'aberto' && (
                <fieldset>
                  <legend className="mb-1.5 font-medium">Cor da carenagem</legend>
                  <div className="flex flex-wrap gap-2">
                    {PAINTS.map((p) => (
                      <button
                        key={p.hex}
                        type="button"
                        aria-label={p.name}
                        title={p.name}
                        aria-pressed={build.look?.color === p.hex}
                        onClick={() => set({ look: { shell: build.look!.shell, color: p.hex } })}
                        className={`w-10 h-10 rounded border border-line ${build.look?.color === p.hex ? 'ring-2 ring-accent' : ''}`}
                        style={{ background: p.hex }}
                      />
                    ))}
                  </div>
                </fieldset>
              )}
              <p className="text-ink-2">A cor mostra o lado na luta: azul ou vermelho. A carenagem entra no peso.</p>
            </>
          )}
          {tab === 'program' && (
            <div className="space-y-5">
              <div className="flex flex-wrap gap-2" role="group" aria-label="Tipo de programa">
                <button type="button" aria-pressed={robot.code === null} className={robot.code === null ? PRIMARY : PLAIN} onClick={() => {
                    if (robot.code !== null) setDraft(robot.code);
                    setRobot({ ...robot, code: null });
                  }}
                >
                  Estratégia pronta
                </button>
                <button
                  type="button"
                  data-testid="sumo-own-code"
                  aria-pressed={robot.code !== null}
                  className={robot.code !== null ? PRIMARY : PLAIN}
                  onClick={() => setRobot({ ...robot, code: robot.code ?? draft ?? generated })}
                >
                  Meu código
                </button>
              </div>
              {robot.code === null && (
                <>
                  <Choice label="Na largada" options={STRATEGY_TEXT.opening} value={strategy.opening} onChange={(opening) => plan({ opening })} />
                  <Choice label="Para procurar" options={STRATEGY_TEXT.search} value={strategy.search} onChange={(search) => plan({ search })} />
                  <Choice label="No ataque" options={STRATEGY_TEXT.attack} value={strategy.attack} onChange={(attack) => plan({ attack })} />
                  <Toggle label="Mudar de lado quando travar" hint="Recua torto e volta pela lateral." checked={strategy.unstick} onChange={(unstick) => plan({ unstick })} />
                  <div className="grid sm:grid-cols-3 gap-4">
                    <Range label="Potência no ataque" value={strategy.attackPct} limits={[20, 100]} step={5} unit="%" onChange={(attackPct) => plan({ attackPct })} />
                    <Range label="Potência na procura" value={strategy.searchPct} limits={[20, 100]} step={5} unit="%" onChange={(searchPct) => plan({ searchPct })} />
                    <Range label="Ré na borda" value={strategy.escapeMs} limits={[60, 800]} step={20} unit="ms" onChange={(escapeMs) => plan({ escapeMs })} />
                  </div>
                </>
              )}
              <div className="space-y-2">
                <p className="text-ink-2">
                  {robot.code === null
                    ? 'Este é o código que a estratégia gera. Para mudar, escolha Meu código.'
                    : 'Código Arduino de verdade: roda num ATmega328 simulado. Se você salvar com a estratégia pronta, este código não é guardado.'}
                </p>
                {codeError && (
                  <p role="alert" className="text-warn-ink">
                    {codeError}
                  </p>
                )}
                <div className="h-[420px]">
                  <Suspense fallback={<p className="text-ink-2">Abrindo o editor…</p>}>
                    <SumoCode code={robot.code ?? generated} readOnly={robot.code === null} onChange={(code) => setRobot((r) => (r.code === null ? r : { ...r, code }))} />
                  </Suspense>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="p-3 border-t border-line flex flex-wrap items-center gap-2 shrink-0">
          <p role="status" className={`flex-1 min-w-48 ${problems.length || codeError ? 'text-warn-ink' : 'text-ink-2'}`}>
            {problems[0] ?? (codeError ? 'O código tem um erro.' : leaving ? 'Sair sem salvar as mudanças?' : 'Passa na inspeção.')}
          </p>
          <button type="button" className={PLAIN} onClick={() => (changed && !leaving ? setLeaving(true) : onCancel())}>
            {leaving ? 'Sair sem salvar' : 'Cancelar'}
          </button>
          <button
            type="button"
            data-testid="sumo-save"
            disabled={problems.length > 0 || codeError !== null || !robot.name.trim()}
            className={PRIMARY}
            onClick={() => onSave({ ...robot, name: robot.name.trim() })}
          >
            Salvar robô
          </button>
        </div>
      </div>
    </div>
  );
}
