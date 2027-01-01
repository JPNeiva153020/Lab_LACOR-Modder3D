/** O assistente desenhado em traço, no mesmo peso dos outros ícones da barra. */
export function AgentIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <path d="M12 6V3.5" />
      <rect x="5" y="6" width="14" height="11" rx="4" />
      <path d="M9.5 10.5v1.5M14.5 10.5v1.5" />
      <path d="M2.5 10v3M21.5 10v3" />
      <path d="M8 21c1-1.3 2.4-2 4-2s3 .7 4 2" />
    </svg>
  );
}
