import { useState } from 'react';

const PLAIN = 'min-h-9 px-3 rounded bg-raised hover:bg-raised/70 disabled:opacity-60';
const DANGER = 'min-h-9 px-3 rounded text-danger-ink bg-danger/15 hover:bg-danger/25 disabled:opacity-60';

/** Botão que pede um segundo clique antes de apagar. */
export function ConfirmButton({ label, confirm, onConfirm }: { label: string; confirm: string; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" className={PLAIN} onClick={() => setAsking(true)}>
        {label}
      </button>
    );
  }
  return (
    <span className="inline-flex gap-2">
      <button type="button" className={DANGER} onClick={onConfirm}>
        {confirm}
      </button>
      <button type="button" autoFocus className={PLAIN} onClick={() => setAsking(false)}>
        Manter
      </button>
    </span>
  );
}
