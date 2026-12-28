import { ARM_MM, FLAG_MM, SUMO_FRONTS, SUMO_FRONT_IDS, SUMO_FRONT_KINDS, type SumoFront, type SumoFrontId, type SumoFrontKind } from '@lacor/physics-arena';

const KINDS = Object.keys(SUMO_FRONT_KINDS) as SumoFrontKind[];
const STEEL = '#cbd5e1';
const ACCENT = '#f59e0b';

/** Contorno da garra visto de cima, com a frente para cima. */
export function frontPath(id: SumoFrontId, halfX: number, noseZ: number, depth: number): string {
  const points = SUMO_FRONTS[id].outline.map(([k, back]) => `${k * halfX} ${noseZ + back}`);
  return `M${points.join('L')}L${halfX} ${noseZ + depth}L${-halfX} ${noseZ + depth}Z`;
}

/** O que muda no desenho quando o contorno é o mesmo. */
function Detail({ id }: { id: SumoFrontId }) {
  const across = (y: number, extra = {}) => <path d={`M-46 ${y}H46`} stroke={ACCENT} strokeWidth={2} fill="none" {...extra} />;
  switch (id) {
    case 'articulada':
      return across(20, { strokeWidth: 5, strokeDasharray: '12 8' });
    case 'mola':
      return <path d="M-30 28L-34 25L-26 22L-34 19L-26 16L-30 13M30 28L26 25L34 22L26 19L34 16L30 13" stroke={ACCENT} strokeWidth={2} fill="none" />;
    case 'degrau':
      return across(10);
    case 'cacamba':
      return <path d="M-47 3V24M47 3V24M-40 17H40" stroke={ACCENT} strokeWidth={2.4} />;
    case 'escudo':
      return across(1.5, { strokeWidth: 5 });
    case 'parachoque':
      return <rect x={-50} y={0} width={100} height={11} rx={5.5} fill={ACCENT} />;
    case 'rolete':
      return <>{[-38, -19, 0, 19, 38].map((x) => <circle key={x} cx={x} cy={5} r={5} fill={ACCENT} />)}</>;
    case 'bracos':
      return <>{[-1, 1].map((s) => <rect key={s} x={s > 0 ? 50 : -50 - ARM_MM.reach} y={0} width={ARM_MM.reach} height={6} fill={ACCENT} />)}</>;
    case 'bandeiras':
      return <>{[-1, 1].map((s) => <rect key={s} x={s > 0 ? 50 + FLAG_MM.from : -50 - FLAG_MM.from - FLAG_MM.width} y={FLAG_MM.backMm - 1.5} width={FLAG_MM.width} height={3} fill={ACCENT} />)}</>;
    default:
      return null;
  }
}

function Thumb({ id }: { id: SumoFrontId }) {
  const wide = id === 'bandeiras' ? 108 : id === 'bracos' ? 84 : 54;
  return (
    <svg viewBox={`${-wide} -4 ${wide * 2} 40`} aria-hidden="true" className="w-full h-12">
      <rect x={-50} y={26} width={100} height={12} fill="#475569" />
      <path d={frontPath(id, 50, 0, 27)} fill={STEEL} />
      <Detail id={id} />
    </svg>
  );
}

/** Medidas de 0 a 1 tiradas dos mesmos números que a luta usa. */
const METERS: { name: string; of: (f: SumoFront) => number }[] = [
  { name: 'Levanta o outro', of: (f) => f.lift / 1.12 },
  { name: 'Entra rápido', of: (f) => (f.lift > 0 ? f.rate / 1.5 : 0) },
  { name: 'Cola no chão', of: (f) => Math.max(0.05, Math.min(1, 0.35 + f.follow * 0.75 - f.upMm * 0.45)) },
  { name: 'Segura no empurrão', of: (f) => Math.min(1, 0.1 + f.friction * 0.8 + (f.kind === 'segura' ? 0.25 : 0)) },
];

export function SumoFronts({ value, onChange }: { value: SumoFrontId | null; onChange: (id: SumoFrontId) => void }) {
  const chosen = value && SUMO_FRONTS[value];
  return (
    <fieldset className="space-y-3" data-testid="sumo-fronts">
      <legend className="font-medium">Formato da garra</legend>
      {chosen && (
        <div className="p-3 rounded bg-panel grid sm:grid-cols-2 gap-x-6 gap-y-3" aria-live="polite" data-testid="sumo-front-info">
          <div className="space-y-1">
            <p className="text-[14px] font-medium">{chosen.name}</p>
            <p>{chosen.hint}</p>
            <p className="text-ink-2">Ponto fraco: {chosen.weak[0].toLowerCase() + chosen.weak.slice(1)}</p>
          </div>
          <dl className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5 self-center">
            {METERS.map((m) => {
              const pct = Math.round(m.of(chosen) * 100);
              return (
                <div key={m.name} className="contents">
                  <dt className="text-ink-2">{m.name}</dt>
                  <dd className="h-1.5 rounded-full bg-raised overflow-hidden">
                    <span className="sr-only">{pct}%</span>
                    <span className="block h-full bg-accent" style={{ width: `${pct}%` }} />
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
      )}
      {KINDS.map((kind) => (
        <div key={kind}>
          <p className="mb-1.5 text-ink-2">{SUMO_FRONT_KINDS[kind]}</p>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-1.5">
            {SUMO_FRONT_IDS.filter((id) => SUMO_FRONTS[id].kind === kind).map((id) => (
              <label
                key={id}
                data-testid={`sumo-front-${id}`}
                title={SUMO_FRONTS[id].hint}
                className={`p-2 rounded cursor-pointer text-center has-focus-visible:ring-2 ring-accent ${value === id ? 'bg-accent/20 ring-1' : 'bg-raised hover:bg-raised/70'}`}
              >
                <input type="radio" className="sr-only" name="Formato da garra" checked={value === id} onChange={() => onChange(id)} />
                <Thumb id={id} />
                <span className="block mt-1">{SUMO_FRONTS[id].name}</span>
              </label>
            ))}
          </div>
        </div>
      ))}
    </fieldset>
  );
}
