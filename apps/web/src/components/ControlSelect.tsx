import { CONTROL_TEXT, type SumoControl } from '../sumo/controls.js';

export function ControlSelect({ label, value, onChange, testId }: { label: string; value: SumoControl; onChange: (c: SumoControl) => void; testId?: string }) {
  return (
    <label className="block space-y-1">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as SumoControl)} className="w-full h-9 px-2.5 rounded bg-input border border-line text-[13px]" data-testid={testId}>
        {(Object.keys(CONTROL_TEXT) as SumoControl[]).map((id) => (
          <option key={id} value={id}>
            {CONTROL_TEXT[id].name}
          </option>
        ))}
      </select>
      <span className="block text-[12px] text-ink-2">{CONTROL_TEXT[value].hint}</span>
    </label>
  );
}
