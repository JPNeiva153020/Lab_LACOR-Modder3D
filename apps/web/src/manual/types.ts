import type { LegoPiece } from '@lacor/schema';

/** De onde a peça vem: do kit deste robô, de outro lugar ou feita pela equipe. */
export type Source = 'kit' | 'buy' | 'team';

/** Linha da caixa de peças de um passo ou da lista do começo. */
export interface PieceRow {
  key: string;
  name: string;
  count: number;
  source: Source;
  note?: string;
  /** Foto: peça da caixa ou, sem ela, um item do próprio desenho. */
  piece?: LegoPiece;
  sample?: string;
}

/** Ligação para fazer: cabo do robô ou fio do circuito. */
export interface Link {
  from: string;
  to: string;
  color?: string;
  colorName?: string;
}

export interface ManualStep {
  title: string;
  /** O que fazer, em frases curtas. */
  text: string;
  /** Dica do mascote. */
  say: string;
  rows: PieceRow[];
  links: Link[];
  /** Itens do desenho que entram neste passo. */
  show: string[];
}

export interface Manual {
  kind: 'lego' | 'circuit';
  title: string;
  /** Antes de começar. */
  before: string[];
  steps: ManualStep[];
  pieces: PieceRow[];
  /** Conferência do fim. */
  checks: string[];
  /** O que impede o manual de sair completo. */
  warnings: string[];
}

/** Junta as linhas iguais. */
export function total(rows: PieceRow[]): PieceRow[] {
  const sum = new Map<string, PieceRow>();
  for (const row of rows) {
    const known = sum.get(row.key);
    if (known) known.count += row.count;
    else sum.set(row.key, { ...row });
  }
  return [...sum.values()];
}
