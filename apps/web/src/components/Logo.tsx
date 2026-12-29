import { LOGO_ACCENT, LOGO_BOX, LOGO_CYAN, LOGO_INK, LOGO_TRACES, TRACE } from './logoPaths.js';

/** Logo da LACOR (kit oficial, versões para fundo escuro e claro). Não esticar nem mudar as cores. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox={LOGO_BOX} role="img" aria-label="LACOR" className={className}>
      <g fill="var(--logo-ink)">
        {LOGO_INK.map((d) => (
          <path key={d} fillRule="evenodd" d={d} />
        ))}
      </g>
      <g fill={LOGO_CYAN}>
        {LOGO_ACCENT.map((d) => (
          <path key={d} fillRule="evenodd" d={d} />
        ))}
      </g>
      <g fill="none" stroke={LOGO_CYAN} strokeLinecap="round">
        {LOGO_TRACES.map(({ cx, cy, line: [x1, y1, x2, y2] }) => (
          <g key={cx}>
            <circle cx={cx} cy={cy} r={TRACE.r} strokeWidth={TRACE.ring} />
            <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={TRACE.line} />
          </g>
        ))}
      </g>
    </svg>
  );
}
