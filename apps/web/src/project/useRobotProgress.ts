import { useEffect, useState } from 'react';
import type { AssemblyPartNode, LacorProjectV2 } from '@lacor/schema';
import { captureFromStudios } from './studioRegistry.js';

type CadFeature = LacorProjectV2['cad']['documents'][number]['features'][number];

/** O que o aluno já desenhou e montou. */
export interface RobotProgress {
  features: CadFeature[];
  parts: AssemblyPartNode[];
  gaugeId: string;
  gaugePassed: boolean;
  collisions: number;
}

/** Olha o CAD e a montagem de tempos em tempos, só nas missões que usam os dois. */
export function useRobotProgress(enabled: boolean): RobotProgress | null {
  const [progress, setProgress] = useState<RobotProgress | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    let last = '';
    const look = async () => {
      const { analyzeRobotAssembly } = await import('@lacor/cad-kernel');
      const project = captureFromStudios();
      if (!alive || !project) return;
      const { assembly, cad } = project;
      const features = cad.documents.find((d) => d.id === cad.activeDocumentId)?.features ?? [];
      const key = JSON.stringify([features.map((f) => ({ ...f, params: { ...f.params, stlPositions: 0, stlIndices: 0 } })), assembly.parts, assembly.gaugeId]);
      if (key === last) return;
      last = key;
      const report = analyzeRobotAssembly({
        schemaVersion: '1.0',
        id: 'missao',
        name: assembly.name || 'missao',
        description: '',
        gaugeId: assembly.gaugeId,
        parts: assembly.parts,
        mates: assembly.mates,
      });
      setProgress({
        features,
        parts: assembly.parts,
        gaugeId: assembly.gaugeId,
        gaugePassed: report.gaugeCheck.passed,
        collisions: report.collisions.length,
      });
    };
    void look();
    const timer = setInterval(() => void look(), 700);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [enabled]);
  return progress;
}
