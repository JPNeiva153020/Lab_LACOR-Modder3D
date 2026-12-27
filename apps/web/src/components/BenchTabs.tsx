import { useEffect } from 'react';
import { Box, Code2, LayoutGrid, SlidersHorizontal } from 'lucide-react';
import { useLabStore } from '../store/useLabStore.js';
import { useSmallScreen } from '../store/smallScreen.js';

const PANELS = ['leftOpen', 'rightOpen', 'drawerOpen'] as const;
type Panel = (typeof PANELS)[number];

const only = (panel: Panel | null) =>
  useLabStore.setState({ leftOpen: panel === 'leftOpen', rightOpen: panel === 'rightOpen', drawerOpen: panel === 'drawerOpen' });

/** No celular a bancada fica em cima e um painel por vez embaixo. Abrir um fecha os outros. */
export function BenchTabs({ projectId, guided }: { projectId: string; guided: boolean }) {
  const small = useSmallScreen();
  const leftOpen = useLabStore((s) => s.leftOpen);
  const rightOpen = useLabStore((s) => s.rightOpen);
  const drawerOpen = useLabStore((s) => s.drawerOpen);

  useEffect(() => {
    if (!small) return;
    only(guided ? 'rightOpen' : null);
    const stop = useLabStore.subscribe((now, before) => {
      const opened = PANELS.find((p) => now[p] && !before[p]);
      if (opened && PANELS.some((p) => p !== opened && now[p])) only(opened);
    });
    return () => {
      stop();
      useLabStore.setState({ leftOpen: true, rightOpen: true });
    };
  }, [small, projectId, guided]);

  if (!small) return null;
  const open: Panel | null = leftOpen ? 'leftOpen' : rightOpen ? 'rightOpen' : drawerOpen ? 'drawerOpen' : null;
  const tabs = [
    [null, 'Bancada', Box],
    ['leftOpen', 'Peças', LayoutGrid],
    ['rightOpen', guided ? 'Guia' : 'Detalhes', SlidersHorizontal],
    ['drawerOpen', 'Código', Code2],
  ] as const;

  return (
    <nav aria-label="Painéis da bancada" className="shrink-0 grid grid-cols-4 bg-panel border-t border-line select-none">
      {tabs.map(([panel, label, Icon]) => (
        <button
          key={label}
          type="button"
          data-testid={`bench-${panel ?? 'only'}`}
          aria-pressed={open === panel}
          onClick={() => only(panel)}
          className={`h-12 flex flex-col items-center justify-center gap-0.5 text-[11px] ${open === panel ? 'text-accent-ink' : 'text-ink-2'}`}
        >
          <Icon className="w-[18px] h-[18px]" />
          {label}
        </button>
      ))}
    </nav>
  );
}
