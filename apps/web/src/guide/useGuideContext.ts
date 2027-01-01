import { useEffect, useState } from 'react';
import { snapshot } from '../ai/snapshot.js';
import { layoutRobot } from '../lego/parts.js';
import { useLabStore } from '../store/useLabStore.js';
import { useLegoStore } from '../store/useLegoStore.js';
import { useUiStore } from '../store/useUiStore.js';
import type { AgentId, GuideContext } from './types.js';

export function guideContext(): GuideContext {
  const snap = snapshot(false);
  const { bench } = useLegoStore.getState();
  return { snap, layout: layoutRobot(snap.lego), ...bench, manual: useUiStore.getState().manualStep };
}

/** O que, mudando, muda a conversa. O relógio da simulação fica de fora. */
function marks(): unknown[] {
  const lab = useLabStore.getState();
  const lego = useLegoStore.getState();
  return [lab.workspaceTab, lab.project.circuit, lab.ercReport, lab.firmwareCode, lego.config, lego.lastRun.error, lego.bench.building, lego.bench.pick, useUiStore.getState().manualStep];
}

/** Lê o projeto de novo quando a pessoa para de mexer. */
export function useGuideContext(calmMs: number): GuideContext {
  const [context, setContext] = useState(guideContext);
  useEffect(() => {
    let seen = marks();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = () => {
      const now = marks();
      if (now.every((v, i) => v === seen[i])) return;
      seen = now;
      clearTimeout(timer);
      timer = setTimeout(() => setContext(guideContext()), calmMs);
    };
    const stop = [useLabStore.subscribe(check), useLegoStore.subscribe(check), useUiStore.subscribe(check)];
    return () => {
      clearTimeout(timer);
      for (const off of stop) off();
    };
  }, [calmMs]);
  return context;
}

/** O assistente que mais ajuda agora. */
export function agentNow({ snap, manual }: GuideContext): AgentId {
  if (snap.tab === 'lego') return !manual && snap.legoRun.error ? 'programacao' : 'montagem';
  if (snap.tab === 'electronics') return snap.firmwareError ? 'programacao' : 'eletronica';
  return snap.tab === 'arena' ? 'estrategia' : 'montagem';
}
