import { compileArduinoSubsetToAvr } from '@lacor/sim-kernel';
import { captureFromStudios } from '../project/studioRegistry.js';
import { useLabStore } from '../store/useLabStore.js';
import { useLegoStore } from '../store/useLegoStore.js';
import type { LabSnapshot } from './context.js';

/** O projeto aberto, como os assistentes o leem. Só leitura: nada aqui muda o projeto. */
export function snapshot(withSection = true): LabSnapshot {
  const lab = useLabStore.getState();
  const { config, lastRun } = useLegoStore.getState();
  const { parts, wires } = lab.project.circuit;
  const compiled = lab.workspaceTab === 'electronics' || lab.workspaceTab === 'arena' ? compileArduinoSubsetToAvr(lab.firmwareCode) : null;
  return {
    tab: lab.workspaceTab,
    parts,
    wires,
    issues: lab.ercReport.issues,
    firmware: lab.firmwareCode,
    firmwareError: compiled && !compiled.ok ? compiled.error : undefined,
    lego: config,
    legoRun: lastRun,
    section: withSection ? (captureFromStudios()?.[lab.workspaceTab] ?? null) : null,
  };
}
