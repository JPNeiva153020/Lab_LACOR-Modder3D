import type { LabSnapshot } from '../ai/context.js';
import type { RobotLayout } from '../lego/parts.js';
import type { Pick } from '../lego/freeBuild.js';

export type AgentId = 'montagem' | 'programacao' | 'eletronica' | 'estrategia' | 'equipe' | 'duvidas';

/** O que o assistente enxerga na hora: nada disso sai do navegador. */
export interface GuideContext {
  snap: LabSnapshot;
  layout: RobotLayout;
  /** Peça escolhida na montagem livre. */
  pick: Pick | null;
  building: boolean;
  /** Passo aberto no manual. */
  manual: string | null;
}

/** Uma dúvida que o assistente sabe responder. */
export interface Topic {
  id: string;
  agent: AgentId;
  ask: string;
  /** Outras palavras que levam a esta dúvida. */
  words?: string;
  /** Quanto ela combina com o que está na tela: 0 não oferece, mas a busca ainda acha. */
  when?: (c: GuideContext) => number;
  /** Da primeira pista até o como fazer. */
  tips: string[] | ((c: GuideContext) => string[]);
}
